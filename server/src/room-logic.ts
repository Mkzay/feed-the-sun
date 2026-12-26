import { legal, newBoard, play, type BAction, type BEvent, type BState } from '../../src/engine/board.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { GiftId, GodId, HeroId, Kind } from '../../src/engine/types.ts';
import {
  HEARTBEAT_TIMEOUT_MS,
  LOBBY_EVICT_MS,
  MAX_PRIVATE_NOTE_CHARS,
  MAX_ROOMS_PER_DEVICE_PER_HOUR,
  READY_GATED_ACTION_TYPES,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_TTL_MS,
  type ClientRole,
  type PrivateMessage,
  type PublicBoardState,
  type PublicChapter,
  type PublicPlayer,
  type ReadyVote,
  type RoomErrorCode,
  type RoomMode,
  type RoomSnapshot,
  type RoomStatus,
} from '../../src/online/protocol.ts';
import { sanitizeNickname } from './auth.ts';

export interface SeatRecord {
  seatId: string;
  playerId: string;
  nickname: string;
  hero: string;
  connected: boolean;
  isHost: boolean;
  lastSeenAt: number;
  disconnectedAt: number | null;
}

export interface RoomRecord {
  code: string;
  mode: RoomMode;
  status: RoomStatus;
  seq: number;
  maxPlayers: number;
  roster: string[];
  players: SeatRecord[];
  ready: ReadyVote[];
  state: BState | null;
  createdAt: number;
  lastActivityAt: number;
  nextSeatNum: number;
  nextMsgNum: number;
}

export interface TimeoutOptions {
  heartbeatTimeoutMs?: number;
  lobbyEvictMs?: number;
  roomTtlMs?: number;
}

export type LogicError = { ok: false; code: RoomErrorCode; message: string };

const READY_GATED_SET = new Set<string>(READY_GATED_ACTION_TYPES);

const SHARED_ACTIONS = new Set<BAction['type']>([
  'setOut',
  'endRound',
  'burn',
  'pay',
  'sell',
  'resetChoice',
  'finish',
  'nextNight',
  'stop',
  'restore',
]);

const ENGINE_HERO_SET = new Set<string>(HEROES);

export function actionKey(action: BAction): string {
  if (action.type === 'setOut' && 'far' in action) return 'setOut:far';
  return action.type;
}

export function isReadyGatedAction(action: BAction): boolean {
  return READY_GATED_SET.has(action.type);
}

export function generateRoomCode(randBytes?: Uint8Array): string {
  const bytes = randBytes ?? crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH));
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function createRoomRecord(opts: {
  code: string;
  mode: RoomMode;
  maxPlayers?: number;
  roster?: string[];
  now?: number;
}): RoomRecord {
  const now = opts.now ?? Date.now();
  const cleanRoster =
    Array.isArray(opts.roster) && opts.roster.length > 0
      ? [...new Set(opts.roster.filter((h) => typeof h === 'string' && h.trim().length > 0))]
      : [...HEROES];
  const requestedMax =
    typeof opts.maxPlayers === 'number' && Number.isFinite(opts.maxPlayers)
      ? Math.floor(opts.maxPlayers)
      : cleanRoster.length;
  const maxPlayers = Math.max(1, Math.min(cleanRoster.length, requestedMax));

  return {
    code: opts.code,
    mode: opts.mode === 'remote' ? 'remote' : 'table',
    status: 'lobby',
    seq: 0,
    maxPlayers,
    roster: cleanRoster,
    players: [],
    ready: [],
    state: null,
    createdAt: now,
    lastActivityAt: now,
    nextSeatNum: 1,
    nextMsgNum: 1,
  };
}

export function findSeat(room: RoomRecord, playerId: string): SeatRecord | undefined {
  return room.players.find((p) => p.playerId === playerId);
}

export function findSeatByHero(room: RoomRecord, heroId: string): SeatRecord | undefined {
  return room.players.find((p) => p.hero === heroId);
}

function ensureHost(room: RoomRecord): void {
  if (room.players.length === 0) return;
  if (room.players.some((p) => p.isHost)) return;
  const next = room.players.find((p) => p.connected) ?? room.players[0];
  next.isHost = true;
}

export function touchSeat(room: RoomRecord, playerId: string | null, now = Date.now()): void {
  room.lastActivityAt = now;
  if (!playerId) return;
  const seat = findSeat(room, playerId);
  if (seat) {
    seat.lastSeenAt = now;
    if (seat.connected) seat.disconnectedAt = null;
  }
}

export function joinRoomSeat(
  room: RoomRecord,
  opts: { playerId: string; nickname?: string; role: ClientRole; preferredHero?: string; now?: number },
):
  | { ok: true; role: ClientRole; seat: SeatRecord | null; reconnected: boolean }
  | LogicError {
  const now = opts.now ?? Date.now();
  room.lastActivityAt = now;

  if (opts.role === 'display') {
    return { ok: true, role: 'display', seat: null, reconnected: false };
  }

  // Reconnect existing player straight back to their exact same hero
  const existing = findSeat(room, opts.playerId);
  if (existing) {
    existing.connected = true;
    existing.lastSeenAt = now;
    existing.disconnectedAt = null;
    if (opts.nickname) {
      existing.nickname = sanitizeNickname(opts.nickname, existing.nickname);
    }
    return { ok: true, role: 'player', seat: existing, reconnected: true };
  }

  if (room.players.length >= room.maxPlayers) {
    return { ok: false, code: 'room_full', message: 'This room is full.' };
  }
  if (room.status !== 'lobby') {
    return { ok: false, code: 'already_started', message: 'This game has already started.' };
  }

  const taken = new Set(room.players.map((p) => p.hero));
  let hero: string | undefined;
  if (opts.preferredHero) {
    if (!room.roster.includes(opts.preferredHero)) {
      return { ok: false, code: 'bad_message', message: 'That hero is not in this room.' };
    }
    if (taken.has(opts.preferredHero)) {
      return { ok: false, code: 'hero_taken', message: 'Another player already has that hero.' };
    }
    hero = opts.preferredHero;
  } else {
    hero = room.roster.find((h) => !taken.has(h));
  }

  if (!hero) {
    return { ok: false, code: 'room_full', message: 'No heroes are left.' };
  }

  const seatNum = room.nextSeatNum++;
  const seat: SeatRecord = {
    seatId: `s${seatNum}`,
    playerId: opts.playerId,
    nickname: sanitizeNickname(opts.nickname, `Player ${seatNum}`),
    hero,
    connected: true,
    isHost: room.players.length === 0,
    lastSeenAt: now,
    disconnectedAt: null,
  };
  room.players.push(seat);
  return { ok: true, role: 'player', seat, reconnected: false };
}

function sameAction(a: BAction, b: BAction): boolean {
  if (a.type !== b.type) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keysX = Object.keys(x);
  if (keysX.length !== Object.keys(y).length) return false;
  return keysX.every((k) => x[k] === y[k]);
}

function removeSeatFromReady(room: RoomRecord, seatId: string, onlyKey?: string): boolean {
  let changed = false;
  const kept: ReadyVote[] = [];
  for (const entry of room.ready) {
    if (onlyKey && entry.key !== onlyKey) {
      kept.push(entry);
      continue;
    }
    const nextSeats = entry.seats.filter((id) => id !== seatId);
    if (nextSeats.length !== entry.seats.length) changed = true;
    if (nextSeats.length > 0) kept.push({ ...entry, seats: nextSeats });
  }
  room.ready = kept;
  return changed;
}

function tryFireReady(room: RoomRecord, now = Date.now()): { fired: boolean; events: BEvent[] } {
  if (room.status !== 'playing' || !room.state || room.ready.length === 0) {
    return { fired: false, events: [] };
  }
  const connectedIds = room.players.filter((p) => p.connected).map((p) => p.seatId);
  if (connectedIds.length === 0) return { fired: false, events: [] };

  const allowed = legal(room.state);
  for (const entry of room.ready) {
    const allReady = connectedIds.every((id) => entry.seats.includes(id));
    if (!allReady) continue;
    if (!allowed.some((a) => sameAction(a, entry.action))) continue;
    const { state: next, events } = play(room.state, entry.action);
    room.state = next;
    room.seq++;
    room.ready = [];
    room.lastActivityAt = now;
    if (next.phase === 'end') room.status = 'ended';
    return { fired: true, events };
  }
  return { fired: false, events: [] };
}

export function disconnectSeat(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { changed: boolean; firedEvents: BEvent[]; bySeatId: string | null } {
  const seat = findSeat(room, playerId);
  if (!seat || !seat.connected) {
    return { changed: false, firedEvents: [], bySeatId: null };
  }
  seat.connected = false;
  seat.disconnectedAt = now;
  removeSeatFromReady(room, seat.seatId);
  const res = tryFireReady(room, now);
  return {
    changed: true,
    firedEvents: res.events,
    bySeatId: res.fired ? seat.seatId : null,
  };
}

export function leaveRoomSeat(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { changed: boolean; firedEvents: BEvent[] } {
  const idx = room.players.findIndex((p) => p.playerId === playerId);
  if (idx === -1) return { changed: false, firedEvents: [] };
  room.lastActivityAt = now;

  if (room.status === 'lobby') {
    const [removed] = room.players.splice(idx, 1);
    removeSeatFromReady(room, removed.seatId);
    ensureHost(room);
    return { changed: true, firedEvents: [] };
  }

  // During a game, keep the hero in the crew so others can finish without losing the seat.
  const seat = room.players[idx];
  seat.connected = false;
  seat.disconnectedAt = now;
  removeSeatFromReady(room, seat.seatId);
  const res = tryFireReady(room, now);
  return { changed: true, firedEvents: res.events };
}

export function unreadySeat(
  room: RoomRecord,
  playerId: string,
  key?: string,
  now = Date.now(),
): { ok: true; changed: boolean } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not seated in this room.' };
  touchSeat(room, playerId, now);
  const changed = removeSeatFromReady(room, seat.seatId, key);
  return { ok: true, changed };
}

/**
 * Starts the game.
 * Only the host player or the big screen (display) may start.
 * @param opts.seed Internal for unit tests only; live server always generates its own seed.
 */
export function startRoomGame(
  room: RoomRecord,
  opts: { playerId: string; isDisplay: boolean; seed?: number; now?: number },
): { ok: true; state: BState } | LogicError {
  const now = opts.now ?? Date.now();
  if (room.status !== 'lobby') {
    return { ok: false, code: 'already_started', message: 'This game has already started.' };
  }
  if (room.players.length < 1) {
    return { ok: false, code: 'not_allowed', message: 'At least one player must join first.' };
  }
  if (!opts.isDisplay) {
    const seat = findSeat(room, opts.playerId);
    if (!seat) {
      return { ok: false, code: 'not_seated', message: 'Join the room before starting.' };
    }
    if (!seat.isHost) {
      return {
        ok: false,
        code: 'not_host',
        message: 'Only the host or the big screen can start the game.',
      };
    }
  }

  const crew = room.players.map((p) => p.hero);
  if (!crew.every((h) => ENGINE_HERO_SET.has(h))) {
    return {
      ok: false,
      code: 'not_allowed',
      message: 'The rules engine currently supports R, B and L only.',
    };
  }

  const seed =
    typeof opts.seed === 'number' && Number.isFinite(opts.seed)
      ? opts.seed | 0
      : crypto.getRandomValues(new Int32Array(1))[0];
  room.state = newBoard(seed, crew as HeroId[]);
  room.status = 'playing';
  room.ready = [];
  room.seq++;
  room.lastActivityAt = now;
  return { ok: true, state: room.state };
}

function checkOwnership(
  room: RoomRecord,
  playerId: string,
  action: BAction,
): { ok: true; isShared: boolean } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) {
    return { ok: false, code: 'not_seated', message: 'You are not seated in this room.' };
  }

  if (SHARED_ACTIONS.has(action.type)) {
    return { ok: true, isShared: true };
  }

  const state = room.state;
  if (!state) {
    return { ok: false, code: 'not_started', message: 'The game has not started yet.' };
  }

  // Blocking fight prompt: owner is the fighting hero (or Bearer for sharedBreath if present & online).
  if (action.type === 'sharedBreath' || action.type === 'neverFull' || action.type === 'takeWounds') {
    const fightHero = state.fight?.hero;
    const owner =
      action.type === 'sharedBreath'
        ? (() => {
            const bSeat = findSeatByHero(room, 'B');
            if (bSeat && bSeat.connected) return bSeat;
            return fightHero ? findSeatByHero(room, fightHero) : undefined;
          })()
        : fightHero
          ? findSeatByHero(room, fightHero)
          : undefined;
    if (!owner || !owner.connected || owner.playerId === playerId) {
      return { ok: true, isShared: !owner || !owner.connected };
    }
    return {
      ok: false,
      code: 'not_your_hero',
      message: 'Another player controls that hero.',
    };
  }

  // Blocking pain prompt: owner is Bearer (or anyone online if Bearer disconnected).
  if (action.type === 'takePain' || action.type === 'skipPain') {
    const owner = findSeatByHero(room, 'B');
    if (!owner || !owner.connected || owner.playerId === playerId) {
      return { ok: true, isShared: !owner || !owner.connected };
    }
    return {
      ok: false,
      code: 'not_your_hero',
      message: 'Only the Bearer can answer this.',
    };
  }

  // Standard hero-owned move: strictly enforce 1-hero-per-player ownership.
  if ('hero' in action && typeof action.hero === 'string') {
    if (action.hero !== seat.hero) {
      return {
        ok: false,
        code: 'not_your_hero',
        message: 'You can only move your own hero.',
      };
    }
    return { ok: true, isShared: false };
  }

  return { ok: true, isShared: true };
}

export function applyRoomMove(
  room: RoomRecord,
  opts: { playerId: string; action: BAction; expectedSeq?: number; now?: number },
): { ok: true; applied: boolean; events: BEvent[]; bySeatId: string | null } | LogicError {
  const now = opts.now ?? Date.now();
  if (room.status !== 'playing' || !room.state) {
    return { ok: false, code: 'not_started', message: 'The game has not started yet.' };
  }
  if (!opts.action || typeof opts.action !== 'object' || typeof opts.action.type !== 'string') {
    return { ok: false, code: 'bad_message', message: 'Malformed move.' };
  }

  const own = checkOwnership(room, opts.playerId, opts.action);
  if (!own.ok) return own;

  touchSeat(room, opts.playerId, now);

  // Shared actions arriving simultaneously must match the latest sequence number.
  if (own.isShared && opts.expectedSeq !== undefined && opts.expectedSeq !== room.seq) {
    return {
      ok: false,
      code: 'stale_state',
      message: 'The board just changed. Please check the new state and try again.',
    };
  }

  const allowed = legal(room.state);
  if (!allowed.some((a) => sameAction(a, opts.action))) {
    return {
      ok: false,
      code: 'not_allowed',
      message: 'That move is not allowed right now.',
    };
  }

  const seat = findSeat(room, opts.playerId)!;

  // Ready-gated actions wait until every currently connected player agrees.
  if (isReadyGatedAction(opts.action)) {
    const key = actionKey(opts.action);
    removeSeatFromReady(room, seat.seatId);
    let entry = room.ready.find((r) => r.key === key);
    if (!entry) {
      entry = { key, action: opts.action, seats: [] };
      room.ready.push(entry);
    }
    if (!entry.seats.includes(seat.seatId)) {
      entry.seats.push(seat.seatId);
    }
    const res = tryFireReady(room, now);
    return {
      ok: true,
      applied: res.fired,
      events: res.events,
      bySeatId: seat.seatId,
    };
  }

  // Non-gated move changes the board, so clear any stale ready votes.
  const { state: next, events } = play(room.state, opts.action);
  room.state = next;
  room.ready = [];
  room.seq++;
  room.lastActivityAt = now;
  if (next.phase === 'end') {
    room.status = 'ended';
  }
  return { ok: true, applied: true, events, bySeatId: seat.seatId };
}

export function sweepRoomTimeouts(
  room: RoomRecord,
  now: number,
  opts: TimeoutOptions = {},
): {
  expired: boolean;
  changed: boolean;
  timedOutSeats: string[];
  evictedSeats: string[];
  firedEvents: BEvent[];
} {
  const heartbeatTimeoutMs = opts.heartbeatTimeoutMs ?? HEARTBEAT_TIMEOUT_MS;
  const lobbyEvictMs = opts.lobbyEvictMs ?? LOBBY_EVICT_MS;
  const roomTtlMs = opts.roomTtlMs ?? ROOM_TTL_MS;

  if (now - room.lastActivityAt >= roomTtlMs) {
    return {
      expired: true,
      changed: true,
      timedOutSeats: [],
      evictedSeats: [],
      firedEvents: [],
    };
  }

  let changed = false;
  const timedOutSeats: string[] = [];
  const evictedSeats: string[] = [];

  for (const seat of room.players) {
    if (seat.connected && now - seat.lastSeenAt >= heartbeatTimeoutMs) {
      seat.connected = false;
      seat.disconnectedAt = now;
      removeSeatFromReady(room, seat.seatId);
      timedOutSeats.push(seat.seatId);
      changed = true;
    }
  }

  if (room.status === 'lobby') {
    const remaining: SeatRecord[] = [];
    for (const seat of room.players) {
      if (
        !seat.connected &&
        seat.disconnectedAt !== null &&
        now - seat.disconnectedAt >= lobbyEvictMs
      ) {
        removeSeatFromReady(room, seat.seatId);
        evictedSeats.push(seat.seatId);
        changed = true;
      } else {
        remaining.push(seat);
      }
    }
    if (evictedSeats.length > 0) {
      room.players = remaining;
      ensureHost(room);
    }
  }

  let firedEvents: BEvent[] = [];
  if (room.status === 'playing' && timedOutSeats.length > 0) {
    const res = tryFireReady(room, now);
    firedEvents = res.events;
    if (res.fired) changed = true;
  }

  return { expired: false, changed, timedOutSeats, evictedSeats, firedEvents };
}

export function nextDeadlineForRoom(room: RoomRecord, opts: TimeoutOptions = {}): number {
  const heartbeatTimeoutMs = opts.heartbeatTimeoutMs ?? HEARTBEAT_TIMEOUT_MS;
  const lobbyEvictMs = opts.lobbyEvictMs ?? LOBBY_EVICT_MS;
  const roomTtlMs = opts.roomTtlMs ?? ROOM_TTL_MS;

  let next = room.lastActivityAt + roomTtlMs;
  for (const seat of room.players) {
    if (seat.connected) {
      next = Math.min(next, seat.lastSeenAt + heartbeatTimeoutMs);
    } else if (room.status === 'lobby' && seat.disconnectedAt !== null) {
      next = Math.min(next, seat.disconnectedAt + lobbyEvictMs);
    }
  }
  return next;
}

export function sanitizeState(state: BState): PublicBoardState {
  const { seed: _seed, keys: _keys, omens, relicDeck, offers, chapter, kinds, ...rest } = state;

  let publicChapter: PublicChapter | null = null;
  if (chapter) {
    const { key: _key, finds, ...chRest } = chapter;
    publicChapter = { ...chRest };
    if (finds) {
      const spoonKnown = finds.known.includes('spoon');
      publicChapter.finds = {
        ...finds,
        spoon: spoonKnown ? finds.spoon : null,
        spoonHidden: !spoonKnown && finds.spoon !== null,
      };
    }
  }

  const seenSet = new Set(state.seen);
  const publicKinds: Record<string, Kind> = {};
  for (const [spotId, kind] of Object.entries(kinds)) {
    if (seenSet.has(spotId)) {
      publicKinds[spotId] = kind;
    }
  }

  const tonightOffers = {} as Record<GodId, GiftId>;
  for (const g of Object.keys(offers) as GodId[]) {
    const list = offers[g];
    tonightOffers[g] = list[state.night - 1] ?? list[0];
  }

  return {
    ...rest,
    kinds: publicKinds,
    chapter: publicChapter,
    omensLeft: omens.length,
    relicsLeft: relicDeck.length,
    tonightOffers,
  };
}

export function actionsForRecipient(
  room: RoomRecord,
  role: ClientRole,
  playerId: string | null,
): BAction[] {
  if (role !== 'player' || !playerId || room.status !== 'playing' || !room.state) return [];
  const all = legal(room.state);
  return all.filter((action) => checkOwnership(room, playerId, action).ok);
}

export function buildSnapshotFor(
  room: RoomRecord,
  opts: { role: ClientRole; playerId: string | null; displayCount?: number },
): RoomSnapshot {
  const seat = opts.playerId ? findSeat(room, opts.playerId) : undefined;
  const players: PublicPlayer[] = room.players.map((p) => ({
    seatId: p.seatId,
    nickname: p.nickname,
    hero: p.hero,
    connected: p.connected,
    isHost: p.isHost,
  }));

  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    seq: room.seq,
    maxPlayers: room.maxPlayers,
    roster: [...room.roster],
    players,
    ready: room.ready.map((r) => ({ key: r.key, action: r.action, seats: [...r.seats] })),
    displayCount: opts.displayCount ?? 0,
    you: {
      role: opts.role,
      seatId: seat?.seatId ?? null,
      hero: seat?.hero ?? null,
      isHost: seat?.isHost ?? false,
    },
    state: room.state ? sanitizeState(room.state) : null,
    yourActions: actionsForRecipient(room, opts.role, opts.playerId),
  };
}

export function recordPrivateMessage(
  room: RoomRecord,
  opts: { fromPlayerId: string; toSeatId: string; kind: string; payload: unknown; now?: number },
): { ok: true; recipientPlayerId: string; message: PrivateMessage } | LogicError {
  const now = opts.now ?? Date.now();
  const sender = findSeat(room, opts.fromPlayerId);
  if (!sender) {
    return { ok: false, code: 'not_seated', message: 'Join the room before sending messages.' };
  }
  const recipient = room.players.find((p) => p.seatId === opts.toSeatId);
  if (!recipient) {
    return { ok: false, code: 'bad_message', message: 'That player is not in this room.' };
  }

  const size =
    typeof opts.payload === 'string'
      ? opts.payload.length
      : JSON.stringify(opts.payload ?? '').length;
  if (size > MAX_PRIVATE_NOTE_CHARS) {
    return {
      ok: false,
      code: 'message_too_long',
      message: `Private notes can be at most ${MAX_PRIVATE_NOTE_CHARS} characters.`,
    };
  }

  touchSeat(room, opts.fromPlayerId, now);
  const kind =
    typeof opts.kind === 'string' && opts.kind.trim() ? opts.kind.trim().slice(0, 32) : 'note';
  const message: PrivateMessage = {
    id: `m${room.nextMsgNum++}`,
    fromSeatId: sender.seatId,
    fromNickname: sender.nickname,
    kind,
    payload: opts.payload,
    ts: now,
  };
  return { ok: true, recipientPlayerId: recipient.playerId, message };
}

export function checkRoomCreationQuota(
  timestamps: number[],
  now: number,
  limit = MAX_ROOMS_PER_DEVICE_PER_HOUR,
  windowMs = 3_600_000,
): { allowed: boolean; kept: number[]; retryAfterSec: number } {
  const cutoff = now - windowMs;
  const kept = timestamps.filter((t) => t > cutoff).sort((a, b) => a - b);
  if (kept.length >= limit) {
    const oldest = kept[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { allowed: false, kept, retryAfterSec };
  }
  return { allowed: true, kept: [...kept, now], retryAfterSec: 0 };
}
