import type { BAction, BEvent } from '../engine/board.ts';
import { defaultIdentity, type IdentityProvider } from './identity.ts';
import {
  normalizeRoomCode,
  type ClientMsg,
  type ClientRole,
  type PrivateMessage,
  type RoomErrorCode,
  type RoomMode,
  type RoomSnapshot,
  type ServerMsg,
} from './protocol.ts';
import { qrToSvg } from './qr.ts';

export type ConnectionState = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface OnlineError {
  code: RoomErrorCode | 'network_error';
  message: string;
  seq?: number;
}

export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev: { code?: number; reason?: string }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export interface OnlineClientOptions {
  /** Base HTTP origin of the worker, e.g. http://localhost:8787 */
  serverUrl?: string;
  /** Optional custom identity provider (defaults to localStorage device token). */
  identity?: IdentityProvider;
  /** Optional fetch override for tests. */
  fetchImpl?: typeof fetch;
  /** Optional WebSocket constructor override for tests. */
  WebSocketImpl?: new (url: string) => WebSocketLike;
  /** Optional base URL for QR join links. Defaults to serverUrl. */
  joinBaseUrl?: string;
}

export interface CreateRoomResult {
  code: string;
  mode: RoomMode;
  maxPlayers: number;
  roster: string[];
  joinUrl: string;
  qrSvg: string;
}

export interface OnlineClient {
  createRoom(opts: {
    mode: RoomMode;
    maxPlayers?: number;
    nickname?: string;
    roster?: string[];
  }): Promise<CreateRoomResult>;
  joinRoom(
    rawCode: string,
    opts?: { role?: ClientRole; nickname?: string; hero?: string },
  ): Promise<RoomSnapshot>;
  startGame(opts?: { seed?: number }): void;
  sendMove(action: BAction, expectedSeq?: number): void;
  sendPrivate(toSeatId: string, kind: string, payload: unknown): void;
  leave(): void;
  /** Drops the socket WITHOUT releasing your hero seat so reconnect() can reclaim it. */
  disconnect(): void;
  reconnect(): void;
  getSnapshot(): RoomSnapshot | null;
  getPrivateInbox(): PrivateMessage[];
  getStatus(): ConnectionState;
  onChange(fn: (snapshot: RoomSnapshot) => void): () => void;
  onEvents(fn: (info: { seq: number; events: BEvent[]; bySeatId: string | null }) => void): () => void;
  onPrivate(fn: (message: PrivateMessage) => void): () => void;
  onError(fn: (err: OnlineError) => void): () => void;
  onStatus(fn: (status: ConnectionState) => void): () => void;
}

function defaultServerUrl(): string {
  if (typeof location !== 'undefined' && location.origin && location.origin !== 'null') {
    return location.origin;
  }
  return 'http://localhost:8787';
}

function toWsUrl(httpUrl: string, path: string): string {
  const base = httpUrl.replace(/\/+$/, '');
  const wsBase = base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
  return `${wsBase}${path}`;
}

const WS_OPEN = 1;

export function createOnlineClient(options: OnlineClientOptions = {}): OnlineClient {
  const serverUrl = (options.serverUrl ?? defaultServerUrl()).replace(/\/+$/, '');
  const joinBaseUrl = (options.joinBaseUrl ?? serverUrl).replace(/\/+$/, '');
  const identity = options.identity ?? defaultIdentity;
  const fetchFn = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const WsCtor =
    options.WebSocketImpl ??
    (typeof WebSocket !== 'undefined'
      ? (WebSocket as unknown as new (url: string) => WebSocketLike)
      : undefined);

  let ws: WebSocketLike | null = null;
  let status: ConnectionState = 'idle';
  let snapshot: RoomSnapshot | null = null;
  let privateInbox: PrivateMessage[] = [];
  let activeJoin: { code: string; role: ClientRole; nickname?: string; hero?: string } | null = null;
  let shouldReconnect = false;
  let reconnectAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const changeListeners = new Set<(s: RoomSnapshot) => void>();
  const eventListeners = new Set<(info: { seq: number; events: BEvent[]; bySeatId: string | null }) => void>();
  const privateListeners = new Set<(m: PrivateMessage) => void>();
  const errorListeners = new Set<(e: OnlineError) => void>();
  const statusListeners = new Set<(st: ConnectionState) => void>();

  const setStatus = (next: ConnectionState) => {
    if (status === next) return;
    status = next;
    for (const fn of statusListeners) fn(status);
  };

  const emitError = (err: OnlineError) => {
    for (const fn of errorListeners) fn(err);
  };

  const sendRaw = (msg: ClientMsg): boolean => {
    if (!ws || ws.readyState !== WS_OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  };

  const clearTimer = () => {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const scheduleReconnect = () => {
    if (!shouldReconnect || !activeJoin || reconnectTimer !== null) return;
    const delay = Math.min(8000, 400 * Math.pow(2, reconnectAttempt));
    reconnectAttempt = Math.min(reconnectAttempt + 1, 6);
    setStatus('reconnecting');
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (shouldReconnect && activeJoin) {
        void openSocket(activeJoin, false);
      }
    }, delay);
  };

  const openSocket = async (
    join: { code: string; role: ClientRole; nickname?: string; hero?: string },
    isInitial: boolean,
  ): Promise<RoomSnapshot> => {
    if (!WsCtor) throw new Error('WebSocket is not available in this environment.');
    clearTimer();
    if (ws) {
      const old = ws;
      ws = null;
      old.onopen = null;
      old.onmessage = null;
      old.onclose = null;
      old.onerror = null;
      try {
        old.close(1000, 'replacing');
      } catch {
        // ignore
      }
    }

    const token = await identity.getToken();
    const url = toWsUrl(serverUrl, `/ws/${encodeURIComponent(join.code)}`);
    setStatus(isInitial ? 'connecting' : 'reconnecting');

    return new Promise<RoomSnapshot>((resolve, reject) => {
      let settled = false;
      const socket = new WsCtor(url);
      ws = socket;

      const failOnce = (err: OnlineError) => {
        if (settled) return;
        settled = true;
        reject(new Error(`${err.code}: ${err.message}`));
      };

      socket.onopen = () => {
        if (ws !== socket) return;
        reconnectAttempt = 0;
        setStatus('open');
        const hello: ClientMsg = {
          type: 'hello',
          token,
          role: join.role,
          ...(join.nickname ? { nickname: join.nickname } : {}),
          ...(join.hero ? { hero: join.hero } : {}),
        };
        socket.send(JSON.stringify(hello));
      };

      socket.onmessage = (ev) => {
        if (ws !== socket) return;
        let msg: ServerMsg;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMsg;
        } catch {
          return;
        }
        if (msg.type === 'welcome') {
          snapshot = msg.snapshot;
          privateInbox = [...msg.privateInbox];
          for (const fn of changeListeners) fn(snapshot);
          if (!settled) {
            settled = true;
            resolve(snapshot);
          }
        } else if (msg.type === 'state') {
          snapshot = msg.snapshot;
          for (const fn of changeListeners) fn(snapshot);
        } else if (msg.type === 'events') {
          for (const fn of eventListeners) {
            fn({ seq: msg.seq, events: msg.events, bySeatId: msg.bySeatId });
          }
        } else if (msg.type === 'private') {
          privateInbox.push(msg.message);
          for (const fn of privateListeners) fn(msg.message);
        } else if (msg.type === 'error') {
          const err: OnlineError = { code: msg.code, message: msg.message, seq: msg.seq };
          emitError(err);
          if (
            !settled &&
            (msg.code === 'room_not_found' ||
              msg.code === 'room_full' ||
              msg.code === 'already_started' ||
              msg.code === 'hero_taken')
          ) {
            shouldReconnect = false;
            failOnce(err);
          }
        }
      };

      socket.onerror = () => {
        if (ws !== socket) return;
        const err: OnlineError = { code: 'network_error', message: 'Connection error.' };
        emitError(err);
      };

      socket.onclose = () => {
        if (ws !== socket) return;
        ws = null;
        if (!settled) {
          failOnce({ code: 'network_error', message: 'Connection closed before joining.' });
        }
        if (shouldReconnect) {
          scheduleReconnect();
        } else {
          setStatus('closed');
        }
      };
    });
  };

  return {
    async createRoom(opts) {
      const res = await fetchFn(`${serverUrl}/api/rooms`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: opts.mode,
          ...(opts.maxPlayers !== undefined ? { maxPlayers: opts.maxPlayers } : {}),
          ...(opts.roster ? { roster: opts.roster } : {}),
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Could not create room (${res.status}): ${text}`);
      }
      const data = (await res.json()) as {
        code: string;
        mode: RoomMode;
        maxPlayers: number;
        roster: string[];
        joinPath: string;
      };
      const joinUrl = `${joinBaseUrl}${data.joinPath}`;
      const qrSvg = qrToSvg(joinUrl, { size: 196, margin: 4 });
      return {
        code: data.code,
        mode: data.mode,
        maxPlayers: data.maxPlayers,
        roster: data.roster,
        joinUrl,
        qrSvg,
      };
    },

    async joinRoom(rawCode, opts = {}) {
      const code = normalizeRoomCode(rawCode);
      const role: ClientRole = opts.role ?? 'player';
      activeJoin = {
        code,
        role,
        nickname: opts.nickname,
        hero: opts.hero,
      };
      shouldReconnect = true;
      return openSocket(activeJoin, true);
    },

    startGame(opts = {}) {
      sendRaw({
        type: 'start',
        ...(opts.seed !== undefined ? { seed: opts.seed } : {}),
      });
    },

    sendMove(action, expectedSeq) {
      sendRaw({
        type: 'move',
        action,
        expectedSeq: expectedSeq ?? snapshot?.seq,
      });
    },

    sendPrivate(toSeatId, kind, payload) {
      sendRaw({ type: 'private', to: toSeatId, kind, payload });
    },

    leave() {
      shouldReconnect = false;
      clearTimer();
      sendRaw({ type: 'leave' });
      const old = ws;
      ws = null;
      if (old) {
        try {
          old.close(1000, 'leave');
        } catch {
          // ignore
        }
      }
      activeJoin = null;
      snapshot = null;
      privateInbox = [];
      setStatus('closed');
    },

    disconnect() {
      shouldReconnect = false;
      clearTimer();
      const old = ws;
      ws = null;
      if (old) {
        try {
          old.close(4000, 'signal_drop');
        } catch {
          // ignore
        }
      }
      setStatus('closed');
    },

    reconnect() {
      if (!activeJoin) return;
      shouldReconnect = true;
      void openSocket(activeJoin, false).catch(() => {
        scheduleReconnect();
      });
    },

    getSnapshot: () => snapshot,
    getPrivateInbox: () => [...privateInbox],
    getStatus: () => status,

    onChange(fn) {
      changeListeners.add(fn);
      return () => changeListeners.delete(fn);
    },
    onEvents(fn) {
      eventListeners.add(fn);
      return () => eventListeners.delete(fn);
    },
    onPrivate(fn) {
      privateListeners.add(fn);
      return () => privateListeners.delete(fn);
    },
    onError(fn) {
      errorListeners.add(fn);
      return () => errorListeners.delete(fn);
    },
    onStatus(fn) {
      statusListeners.add(fn);
      return () => statusListeners.delete(fn);
    },
  };
}
