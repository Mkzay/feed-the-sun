import type { BAction, BEvent } from '../engine/board.ts';
import type { PlanId } from '../engine/plans.ts';
import { defaultIdentity, type IdentityProvider } from './identity.ts';
import {
  HEARTBEAT_INTERVAL_MS,
  HEARTBEAT_TIMEOUT_MS,
  PING,
  TALK_KEPT,
  normalizeRoomCode,
  type ClientMsg,
  type ClientRole,
  type Happened,
  type PrivateMessage,
  type RoomErrorCode,
  type RoomMode,
  type RoomSnapshot,
  type ServerMsg,
  type CallId,
  type TalkLine,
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
  /** Heartbeat ping interval in ms. Set to 0 to disable pings. */
  pingIntervalMs?: number;
  /** Close and reconnect if no inbound frame arrives within this window. */
  pongTimeoutMs?: number;
  /** Base backoff delay for automatic reconnect attempts (ms). */
  reconnectBaseDelayMs?: number;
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
    opts?: { role?: ClientRole; nickname?: string; hero?: string; fresh?: boolean },
  ): Promise<RoomSnapshot>;
  startGame(): void;
  /** The opening is over, or skipped, on this device. */
  filmSeen(): void;
  sendMove(action: BAction, expectedSeq?: number): void;
  unready(key?: string): void;
  /** Another hero or name: anything in the lobby, and a hero in the Market. */
  chooseSeat(choice: { hero?: string; nickname?: string }): void;
  /** Still thinking: the clock starts again. */
  moreTime(): void;
  /** Setup wait: ready player extends skipAt by +60s. */
  keepWaiting(): void;
  /** Setup wait: ready player marks unready player(s) away and locks in ready gate/phase choice. */
  setOutWithout(): void;
  /** Lightweight typing signal to cushion an active turn/vote countdown. */
  typing(): void;
  /** Dismisses the returning-player notice banner. */
  clearNotice(): void;
  /** One voice for how to spend what came home. */
  votePlan(plan: PlanId): void;
  /** A quick call, or a few words, for the whole crew. */
  say(what: { call: CallId } | { text: string }): void;
  getTalk(): TalkLine[];
  onTalk(fn: (line: TalkLine) => void): () => void;
  sendPrivate(toSeatId: string, kind: string, payload: unknown): void;
  leave(): void;
  /** Drops the socket WITHOUT releasing your hero seat so reconnect() can reclaim it. */
  disconnect(): void;
  reconnect(): void;
  getSnapshot(): RoomSnapshot | null;
  getPrivateInbox(): PrivateMessage[];
  getStatus(): ConnectionState;
  /** `happened` is the move that led to this, when there was one. */
  onChange(fn: (snapshot: RoomSnapshot, happened?: Happened) => void): () => void;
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
  const pingIntervalMs = options.pingIntervalMs ?? HEARTBEAT_INTERVAL_MS;
  const pongTimeoutMs = options.pongTimeoutMs ?? HEARTBEAT_TIMEOUT_MS;
  const reconnectBaseDelayMs = options.reconnectBaseDelayMs ?? 400;

  let ws: WebSocketLike | null = null;
  let status: ConnectionState = 'idle';
  let snapshot: RoomSnapshot | null = null;
  let privateInbox: PrivateMessage[] = [];
  let talk: TalkLine[] = [];
  const talkListeners = new Set<(line: TalkLine) => void>();
  let activeJoin: { code: string; role: ClientRole; nickname?: string; hero?: string; fresh?: boolean } | null = null;
  let shouldReconnect = false;
  let reconnectAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let lastInboundAt = 0;

  const changeListeners = new Set<(s: RoomSnapshot, happened?: Happened) => void>();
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

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const clearPingTimer = () => {
    if (pingTimer !== null) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  };

  const startHeartbeat = (socket: WebSocketLike) => {
    clearPingTimer();
    if (pingIntervalMs <= 0) return;
    lastInboundAt = Date.now();
    pingTimer = setInterval(() => {
      if (ws !== socket || socket.readyState !== WS_OPEN) {
        clearPingTimer();
        return;
      }
      if (Date.now() - lastInboundAt > pongTimeoutMs) {
        clearPingTimer();
        try {
          socket.close(4001, 'ping_timeout');
        } catch {
          // ignore
        }
        return;
      }
      try {
        socket.send(PING);
      } catch {
        // ignore; close handler will trigger reconnect
      }
    }, pingIntervalMs);
  };

  const scheduleReconnect = () => {
    if (!shouldReconnect || !activeJoin || reconnectTimer !== null) return;
    const delay = Math.min(8000, reconnectBaseDelayMs * Math.pow(2, reconnectAttempt));
    reconnectAttempt = Math.min(reconnectAttempt + 1, 6);
    setStatus('reconnecting');
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (!shouldReconnect || !activeJoin) return;
      void openSocket(activeJoin, false).catch((err: unknown) => {
        emitError({
          code: 'network_error',
          message: err instanceof Error ? err.message : 'Reconnect failed.',
        });
        if (shouldReconnect) scheduleReconnect();
      });
    }, delay);
  };

  const openSocket = async (
    join: { code: string; role: ClientRole; nickname?: string; hero?: string; fresh?: boolean },
    isInitial: boolean,
  ): Promise<RoomSnapshot> => {
    if (!WsCtor) throw new Error('WebSocket is not available in this environment.');
    clearReconnectTimer();
    clearPingTimer();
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
      let socket: WebSocketLike;
      try {
        socket = new WsCtor(url);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not open WebSocket.';
        reject(new Error(`network_error: ${message}`));
        return;
      }
      ws = socket;

      const failOnce = (err: OnlineError) => {
        if (settled) return;
        settled = true;
        reject(new Error(`${err.code}: ${err.message}`));
      };

      socket.onopen = () => {
        if (ws !== socket) return;
        reconnectAttempt = 0;
        lastInboundAt = Date.now();
        setStatus('open');
        startHeartbeat(socket);
        const hello: ClientMsg = {
          type: 'hello',
          token,
          role: join.role,
          ...(join.nickname ? { nickname: join.nickname } : {}),
          ...(join.hero ? { hero: join.hero } : {}),
          fresh: !!join.fresh,
        };
        socket.send(JSON.stringify(hello));
      };

      socket.onmessage = (ev) => {
        if (ws !== socket) return;
        lastInboundAt = Date.now();
        let msg: ServerMsg;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMsg;
        } catch {
          return;
        }
        if (msg.type === 'welcome') {
          snapshot = msg.snapshot;
          privateInbox = [...msg.privateInbox];
          talk = [...(msg.talk ?? [])];
          for (const fn of changeListeners) fn(snapshot);
          if (!settled) {
            settled = true;
            resolve(snapshot);
          }
        } else if (msg.type === 'state') {
          snapshot = msg.snapshot;
          for (const fn of changeListeners) fn(snapshot, msg.happened);
          if (msg.happened?.events.length) {
            const { events, bySeatId } = msg.happened;
            for (const fn of eventListeners) fn({ seq: snapshot.seq, events, bySeatId });
          }
        } else if (msg.type === 'talk') {
          talk = [...talk, msg.line].slice(-TALK_KEPT);
          for (const fn of talkListeners) fn(msg.line);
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
              msg.code === 'hero_taken' ||
              msg.code === 'bad_message')
          ) {
            shouldReconnect = false;
            failOnce(err);
          }
        }
      };

      socket.onerror = () => {
        if (ws !== socket) return;
        emitError({ code: 'network_error', message: 'Connection error.' });
      };

      socket.onclose = () => {
        if (ws !== socket) return;
        clearPingTimer();
        ws = null;
        if (!settled) {
          /* a game that isn't there refuses the line without saying why, so ask once more in plain words */
          void fetch(`${serverUrl}/api/rooms/${join.code}`).then(r => r.status === 404, () => false).then(gone => failOnce(gone ? { code: 'room_not_found', message: 'There is no game with that code.' } : { code: 'network_error', message: 'Connection closed before joining.' }));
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
      const token = await identity.getToken();
      const res = await fetchFn(`${serverUrl}/api/rooms`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-device-token': token,
        },
        body: JSON.stringify({
          mode: opts.mode,
          ...(opts.maxPlayers !== undefined ? { maxPlayers: opts.maxPlayers } : {}),
          ...(opts.roster ? { roster: opts.roster } : {}),
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const code: OnlineError['code'] = res.status === 429 ? 'rate_limited' : 'network_error';
        emitError({ code, message: text || `Could not create room (${res.status}).` });
        throw new Error(`${code}: Could not create room (${res.status}): ${text}`);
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
        fresh: opts.fresh,
      };
      shouldReconnect = true;
      return openSocket(activeJoin, true);
    },

    startGame() {
      sendRaw({ type: 'start' });
    },

    filmSeen() {
      if (activeJoin) activeJoin.fresh = false;
      sendRaw({ type: 'seen' });
    },

    sendMove(action, expectedSeq) {
      sendRaw({
        type: 'move',
        action,
        expectedSeq: expectedSeq ?? snapshot?.seq,
      });
    },

    unready(key) {
      sendRaw({
        type: 'unready',
        ...(key ? { key } : {}),
      });
    },

    chooseSeat(choice) {
      if (activeJoin) Object.assign(activeJoin, choice);
      sendRaw({ type: 'seat', ...choice });
    },

    sendPrivate(toSeatId, kind, payload) {
      sendRaw({ type: 'private', to: toSeatId, kind, payload });
    },

    leave() {
      shouldReconnect = false;
      clearReconnectTimer();
      clearPingTimer();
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
      talk = [];
      setStatus('closed');
    },

    disconnect() {
      shouldReconnect = false;
      clearReconnectTimer();
      clearPingTimer();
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
      void openSocket(activeJoin, false).catch((err: unknown) => {
        emitError({
          code: 'network_error',
          message: err instanceof Error ? err.message : 'Reconnect failed.',
        });
        if (shouldReconnect) scheduleReconnect();
      });
    },

    getSnapshot: () => snapshot,
    getPrivateInbox: () => [...privateInbox],
    getStatus: () => status,
    getTalk: () => [...talk],
    moreTime() {
      sendRaw({ type: 'more' });
    },
    keepWaiting() {
      sendRaw({ type: 'keepWaiting' });
    },
    setOutWithout() {
      sendRaw({ type: 'setOutWithout' });
    },
    typing() {
      sendRaw({ type: 'typing' });
    },
    clearNotice() {
      sendRaw({ type: 'clearNotice' });
    },
    votePlan(plan) {
      sendRaw({ type: 'plan', plan });
    },
    say(what) {
      sendRaw({ type: 'say', ...what });
    },
    onTalk(fn) {
      talkListeners.add(fn);
      return () => talkListeners.delete(fn);
    },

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
