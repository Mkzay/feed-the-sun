import { DurableObject } from 'cloudflare:workers';
import type { BEvent } from '../../src/engine/board.ts';
import {
  ROOM_TTL_MS,
  type ClientMsg,
  type ClientRole,
  type PrivateMessage,
  type RoomMode,
  type ServerMsg,
} from '../../src/online/protocol.ts';
import { resolveIdentity } from './auth.ts';
import type { DeviceQuota } from './quota-do.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  createRoomRecord,
  disconnectSeat,
  joinRoomSeat,
  leaveRoomSeat,
  nextDeadlineForRoom,
  recordPrivateMessage,
  startRoomGame,
  sweepRoomTimeouts,
  touchSeat,
  unreadySeat,
  type RoomRecord,
} from './room-logic.ts';

export interface Env {
  ROOMS: DurableObjectNamespace<GameRoom>;
  QUOTA: DurableObjectNamespace<DeviceQuota>;
  ASSETS: Fetcher;
}

interface SocketMeta {
  role: ClientRole;
  playerId: string | null;
  seatId: string | null;
}

export class GameRoom extends DurableObject<Env> {
  private room: RoomRecord | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          data TEXT NOT NULL
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS private_inbox (
          id TEXT PRIMARY KEY,
          to_player_id TEXT NOT NULL,
          payload TEXT NOT NULL,
          ts INTEGER NOT NULL
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE INDEX IF NOT EXISTS idx_private_to ON private_inbox (to_player_id, ts)
      `);
      const rows = this.ctx.storage.sql
        .exec<{ data: string }>('SELECT data FROM room_state WHERE id = 1')
        .toArray();
      if (rows.length > 0) {
        this.room = JSON.parse(rows[0].data) as RoomRecord;
      }
    });
  }

  private saveRoom(): void {
    if (!this.room) return;
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO room_state (id, data) VALUES (1, ?)',
      JSON.stringify(this.room),
    );
  }

  private async scheduleNextAlarm(): Promise<void> {
    if (!this.room) return;
    const due = nextDeadlineForRoom(this.room);
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 250, due));
  }

  private async deleteRoomNow(): Promise<void> {
    this.ctx.storage.sql.exec('DELETE FROM room_state');
    this.ctx.storage.sql.exec('DELETE FROM private_inbox');
    await this.ctx.storage.deleteAlarm();
    this.room = null;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, 'room_expired');
      } catch {
        // ignore
      }
    }
  }

  private savePrivate(toPlayerId: string, msg: PrivateMessage): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO private_inbox (id, to_player_id, payload, ts) VALUES (?, ?, ?, ?)',
      msg.id,
      toPlayerId,
      JSON.stringify(msg),
      msg.ts,
    );
  }

  private loadPrivateInbox(toPlayerId: string): PrivateMessage[] {
    const rows = this.ctx.storage.sql
      .exec<{ payload: string }>(
        'SELECT payload FROM private_inbox WHERE to_player_id = ? ORDER BY ts ASC',
        toPlayerId,
      )
      .toArray();
    return rows.map((r) => JSON.parse(r.payload) as PrivateMessage);
  }

  private metaOf(ws: WebSocket): SocketMeta | null {
    const raw = ws.deserializeAttachment() as SocketMeta | null;
    return raw && typeof raw === 'object' ? raw : null;
  }

  private countDisplays(): number {
    let count = 0;
    for (const ws of this.ctx.getWebSockets()) {
      const m = this.metaOf(ws);
      if (m?.role === 'display') count++;
    }
    return count;
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // socket may already be closing
    }
  }

  private broadcastSnapshots(except?: WebSocket): void {
    if (!this.room) return;
    const displayCount = this.countDisplays();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const m = this.metaOf(ws);
      if (!m) continue;
      const snapshot = buildSnapshotFor(this.room, {
        role: m.role,
        playerId: m.playerId,
        displayCount,
      });
      this.send(ws, { type: 'state', snapshot });
    }
  }

  private broadcastEvents(seq: number, events: BEvent[], bySeatId: string | null): void {
    if (!events.length) return;
    const msg: ServerMsg = { type: 'events', seq, events, bySeatId };
    for (const ws of this.ctx.getWebSockets()) {
      if (!this.metaOf(ws)) continue;
      this.send(ws, msg);
    }
  }

  private sendPrivateToPlayer(playerId: string, message: PrivateMessage): void {
    const msg: ServerMsg = { type: 'private', message };
    for (const ws of this.ctx.getWebSockets()) {
      const m = this.metaOf(ws);
      if (m?.role === 'player' && m.playerId === playerId) {
        this.send(ws, msg);
      }
    }
  }

  async alarm(): Promise<void> {
    if (!this.room) return;
    const res = sweepRoomTimeouts(this.room, Date.now());
    if (res.expired) {
      await this.deleteRoomNow();
      return;
    }

    if (res.timedOutSeats.length > 0) {
      const dead = new Set(res.timedOutSeats);
      for (const ws of this.ctx.getWebSockets()) {
        const m = this.metaOf(ws);
        if (m?.seatId && dead.has(m.seatId)) {
          ws.serializeAttachment(null);
          try {
            ws.close(4001, 'ping_timeout');
          } catch {
            // ignore
          }
        }
      }
    }

    if (res.changed) {
      this.saveRoom();
      if (res.firedEvents.length > 0) {
        this.broadcastEvents(this.room.seq, res.firedEvents, null);
      }
      this.broadcastSnapshots();
    }
    await this.scheduleNextAlarm();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const now = Date.now();

    if (this.room && now - this.room.lastActivityAt >= ROOM_TTL_MS) {
      await this.deleteRoomNow();
    }

    if (request.method === 'POST' && url.pathname === '/init') {
      const body = (await request.json().catch(() => ({}))) as {
        code?: string;
        mode?: RoomMode;
        maxPlayers?: number;
        roster?: string[];
      };
      if (this.room) {
        return Response.json({ exists: true, code: this.room.code }, { status: 409 });
      }
      if (!body.code) {
        return Response.json({ error: 'Missing room code' }, { status: 400 });
      }
      this.room = createRoomRecord({
        code: body.code,
        mode: body.mode ?? 'table',
        maxPlayers: body.maxPlayers,
        roster: body.roster,
        now,
      });
      this.saveRoom();
      await this.scheduleNextAlarm();
      return Response.json(
        {
          code: this.room.code,
          mode: this.room.mode,
          maxPlayers: this.room.maxPlayers,
          roster: this.room.roster,
        },
        { status: 201 },
      );
    }

    if (request.method === 'GET' && url.pathname === '/info') {
      if (!this.room) {
        return Response.json({ error: 'Room not found' }, { status: 404 });
      }
      const snap = buildSnapshotFor(this.room, {
        role: 'display',
        playerId: null,
        displayCount: this.countDisplays(),
      });
      return Response.json({
        code: snap.code,
        mode: snap.mode,
        status: snap.status,
        maxPlayers: snap.maxPlayers,
        roster: snap.roster,
        playerCount: snap.players.length,
        displayCount: snap.displayCount,
      });
    }

    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response('Expected WebSocket upgrade', { status: 426 });
      }
      if (!this.room) {
        return Response.json({ error: 'Room not found' }, { status: 404 });
      }
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const now = Date.now();
    if (!this.room) {
      this.send(ws, { type: 'error', code: 'room_not_found', message: 'This room no longer exists.' });
      return;
    }
    if (now - this.room.lastActivityAt >= ROOM_TTL_MS) {
      await this.deleteRoomNow();
      return;
    }

    let msg: ClientMsg;
    try {
      const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
      msg = JSON.parse(text) as ClientMsg;
    } catch {
      this.send(ws, { type: 'error', code: 'bad_message', message: 'Could not read message.' });
      return;
    }

    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
      this.send(ws, { type: 'error', code: 'bad_message', message: 'Invalid message.' });
      return;
    }

    if (msg.type === 'ping') {
      const meta = this.metaOf(ws);
      touchSeat(this.room, meta?.role === 'player' ? meta.playerId : null, now);
      this.saveRoom();
      this.send(ws, { type: 'pong', t: msg.t });
      await this.scheduleNextAlarm();
      return;
    }

    if (msg.type === 'hello') {
      const role: ClientRole = msg.role === 'display' ? 'display' : 'player';
      let playerId: string | null = null;
      if (role === 'player') {
        const resolved = await resolveIdentity(msg.token);
        if (!resolved) {
          this.send(ws, { type: 'error', code: 'bad_message', message: 'Missing or invalid device token.' });
          return;
        }
        playerId = resolved.playerId;
      }

      const joined = joinRoomSeat(this.room, {
        playerId: playerId ?? '',
        nickname: msg.nickname,
        role,
        preferredHero: msg.hero,
        now,
      });
      if (!joined.ok) {
        this.send(ws, { type: 'error', code: joined.code, message: joined.message, seq: this.room.seq });
        return;
      }

      const meta: SocketMeta = {
        role: joined.role,
        playerId: joined.role === 'player' ? playerId : null,
        seatId: joined.seat?.seatId ?? null,
      };
      ws.serializeAttachment(meta);
      this.saveRoom();

      const inbox = meta.playerId ? this.loadPrivateInbox(meta.playerId) : [];
      const snapshot = buildSnapshotFor(this.room, {
        role: meta.role,
        playerId: meta.playerId,
        displayCount: this.countDisplays(),
      });
      this.send(ws, { type: 'welcome', snapshot, privateInbox: inbox });
      this.broadcastSnapshots(ws);
      await this.scheduleNextAlarm();
      return;
    }

    const meta = this.metaOf(ws);
    if (!meta) {
      this.send(ws, { type: 'error', code: 'not_seated', message: 'Send hello first.' });
      return;
    }

    if (msg.type === 'start') {
      // Never accept a seed from any client device; server always chooses its own seed.
      if ('seed' in (msg as Record<string, unknown>)) {
        this.send(ws, {
          type: 'error',
          code: 'bad_message',
          message: 'The server picks the game seed.',
          seq: this.room.seq,
        });
        return;
      }
      const started = startRoomGame(this.room, {
        playerId: meta.playerId ?? '',
        isDisplay: meta.role === 'display',
        now,
      });
      if (!started.ok) {
        this.send(ws, { type: 'error', code: started.code, message: started.message, seq: this.room.seq });
        return;
      }
      touchSeat(this.room, meta.role === 'player' ? meta.playerId : null, now);
      this.saveRoom();
      this.broadcastSnapshots();
      await this.scheduleNextAlarm();
      return;
    }

    if (msg.type === 'unready') {
      if (meta.role !== 'player' || !meta.playerId) {
        this.send(ws, { type: 'error', code: 'not_seated', message: 'Only players can change ready status.' });
        return;
      }
      const res = unreadySeat(this.room, meta.playerId, msg.key, now);
      if (!res.ok) {
        this.send(ws, { type: 'error', code: res.code, message: res.message, seq: this.room.seq });
        return;
      }
      this.saveRoom();
      if (res.changed) this.broadcastSnapshots();
      await this.scheduleNextAlarm();
      return;
    }

    if (msg.type === 'move') {
      if (meta.role !== 'player' || !meta.playerId) {
        this.send(ws, { type: 'error', code: 'not_seated', message: 'A display screen cannot make moves.' });
        return;
      }
      const res = applyRoomMove(this.room, {
        playerId: meta.playerId,
        action: msg.action,
        expectedSeq: msg.expectedSeq,
        now,
      });
      if (!res.ok) {
        this.send(ws, { type: 'error', code: res.code, message: res.message, seq: this.room.seq });
        const latest = buildSnapshotFor(this.room, {
          role: meta.role,
          playerId: meta.playerId,
          displayCount: this.countDisplays(),
        });
        this.send(ws, { type: 'state', snapshot: latest });
        return;
      }
      this.saveRoom();
      if (res.applied) {
        this.broadcastEvents(this.room.seq, res.events, res.bySeatId);
      }
      this.broadcastSnapshots();
      await this.scheduleNextAlarm();
      return;
    }

    if (msg.type === 'private') {
      if (meta.role !== 'player' || !meta.playerId) {
        this.send(ws, { type: 'error', code: 'not_seated', message: 'Only players can send private messages.' });
        return;
      }
      const res = recordPrivateMessage(this.room, {
        fromPlayerId: meta.playerId,
        toSeatId: msg.to,
        kind: msg.kind,
        payload: msg.payload,
        now,
      });
      if (!res.ok) {
        this.send(ws, { type: 'error', code: res.code, message: res.message });
        return;
      }
      this.saveRoom();
      this.savePrivate(res.recipientPlayerId, res.message);
      this.sendPrivateToPlayer(res.recipientPlayerId, res.message);
      await this.scheduleNextAlarm();
      return;
    }

    if (msg.type === 'leave') {
      let firedEvents: BEvent[] = [];
      if (meta.role === 'player' && meta.playerId) {
        const left = leaveRoomSeat(this.room, meta.playerId, now);
        firedEvents = left.firedEvents;
        this.saveRoom();
      }
      ws.serializeAttachment(null);
      try {
        ws.close(1000, 'left');
      } catch {
        // ignore
      }
      if (firedEvents.length > 0) {
        this.broadcastEvents(this.room.seq, firedEvents, meta.seatId);
      }
      this.broadcastSnapshots();
      await this.scheduleNextAlarm();
    }
  }

  private async handleDisconnect(ws: WebSocket): Promise<void> {
    const meta = this.metaOf(ws);
    if (!meta || !this.room) return;
    let firedEvents: BEvent[] = [];
    if (meta.role === 'player' && meta.playerId) {
      const stillOpen = this.ctx
        .getWebSockets()
        .some((other) => other !== ws && this.metaOf(other)?.playerId === meta.playerId);
      if (!stillOpen) {
        const res = disconnectSeat(this.room, meta.playerId, Date.now());
        firedEvents = res.firedEvents;
        if (res.changed) this.saveRoom();
      }
    }
    if (firedEvents.length > 0) {
      this.broadcastEvents(this.room.seq, firedEvents, meta.seatId);
    }
    this.broadcastSnapshots(ws);
    await this.scheduleNextAlarm();
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    try {
      ws.close(code, reason);
    } catch {
      // already closed
    }
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.handleDisconnect(ws);
  }
}
