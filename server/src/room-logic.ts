import {
  heardBy,
  isSecret,
  legal,
  newBoard,
  play,
  resting,
  strangers,
  offer,
  openGods,
  unseen,
  up,
  type BAction,
  type BEvent,
  type BState,
} from '../../src/engine/board.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { GiftId, GodId, HeroId, Kind, RelicId } from '../../src/engine/types.ts';
import {
  HEARTBEAT_TIMEOUT_MS,
  LANTERN_IDLE_MS,
  LOBBY_EVICT_MS,
  MAX_PRIVATE_NOTE_CHARS,
  MAX_ROOMS_PER_DEVICE_PER_HOUR,
  READY_GATED_ACTION_TYPES,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_TTL_MS,
  type ClientRole,
  type Happened,
  type Lantern,
  type PrivateMessage,
  type PublicBoardState,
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
  /** Missing in rooms made before there was a lantern. */
  lantern?: Lantern | null;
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
  'fetch',
  'pay',
  'sell',
  'resetChoice',
  'finish',
  'backOut',
  'nextNight',
  'stop',
  'restore',
]);

/** Crew choices that change the numbers everybody is looking at, so they must be made on the newest board. */
const COUNTED = new Set<BAction['type']>(['burn', 'fetch', 'pay', 'sell', 'resetChoice', 'restore', 'finish', 'backOut']);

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
    lantern: null,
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
    if (!taken.has(opts.preferredHero)) hero = opts.preferredHero;
  }
  hero ??= room.roster.find((h) => !taken.has(h));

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

const seatById = (room: RoomRecord, seatId: string) => room.players.find((p) => p.seatId === seatId);

/** Who really plays a hero right now. Two friends can share one hero after a loss. */
export function playerOf(room: RoomRecord, hero: string): SeatRecord | undefined {
  return room.players.find((p) => p.hero === hero && p.connected);
}

/** Heroes in the crew with nobody at the controls. Their friends can move them, and the dark never takes them. */
export function awayHeroes(room: RoomRecord): HeroId[] {
  return room.state ? room.state.crew.filter((k) => !playerOf(room, k)) : [];
}

/** Somebody whose hero was lost for good, and who has not chosen another. */
function isLost(room: RoomRecord, seat: SeatRecord): boolean {
  const s = room.state;
  return !!s && s.phase === 'bargain' && !s.crew.includes(seat.hero as HeroId);
}

/** Everyone a crew decision has to wait for. Only a round's end is quicker: it does not wait for anyone who is home, lost or fallen. */
function needsFor(room: RoomRecord, action: BAction): string[] {
  const here = room.players.filter((p) => p.connected);
  if (action.type !== 'endRound' || !room.state) return here.map((p) => p.seatId);
  const standing = here.filter((p) => up(room.state!, p.hero as HeroId));
  return (standing.length ? standing : here).map((p) => p.seatId);
}

const NOTHING_HAPPENED: Happened = { action: null, events: [], bySeatId: null };

/** Plays one move on the board, and tidies up everything around it. */
function advance(room: RoomRecord, action: BAction, bySeatId: string | null, now: number): Happened {
  const before = room.state!;
  const away = awayHeroes(room);
  const { state: next, events } = play({ ...before, away }, action);
  room.state = next;
  room.seq++;
  room.lastActivityAt = now;
  if (next.phase === 'end') room.status = 'ended';
  const over = next.phase === 'bargain' || next.phase === 'choose' || next.phase === 'dawn' || next.phase === 'end';
  const lit = room.lantern;
  if (over || next.round !== before.round || (lit && !up(next, lit.hero))) room.lantern = null;
  if (next.night !== before.night) settleSeats(room);
  return { action, events, bySeatId };
}

/** After a night: whoever lost their hero can choose another. With none left to choose, two friends share one. */
function settleSeats(room: RoomRecord): void {
  const s = room.state!;
  for (const seat of room.players) {
    if (s.crew.includes(seat.hero as HeroId)) continue;
    // The hero with the fewest players, so a big crew shares fairly.
    const players = (k: HeroId) => room.players.filter((p) => p !== seat && p.hero === k).length;
    if (heroesToPlay(room, seat).length === 0) seat.hero = [...s.crew].sort((a, b) => players(a) - players(b))[0];
  }
}

/** Heroes this player could play instead of their own, while everyone is in the Market. */
export function heroesToPlay(room: RoomRecord, seat: SeatRecord): HeroId[] {
  const s = room.state;
  if (!s || s.phase !== 'bargain' || s.night < 2) return [];
  const taken = new Set(room.players.filter((p) => p !== seat).map((p) => p.hero));
  if (s.crew.includes(seat.hero as HeroId) && !taken.has(seat.hero)) {
    // Someone who has already bought something tonight has to go out.
    const own = s.heroes[seat.hero as HeroId]!;
    if (own.god || own.favours?.length) return [];
  }
  return [...s.crew, ...resting(s), ...strangers(s)].filter((k) => k !== seat.hero && !taken.has(k));
}

/** In the lobby: another hero or name. In the Market: go out as somebody else, and leave this hero to rest. */
export function chooseSeat(
  room: RoomRecord,
  playerId: string,
  choice: { hero?: string; nickname?: string },
  now = Date.now(),
): { ok: true; happened: Happened } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  touchSeat(room, playerId, now);
  if (choice.nickname !== undefined) seat.nickname = sanitizeNickname(choice.nickname, seat.nickname);
  const hero = choice.hero;
  if (hero === undefined || hero === seat.hero) return { ok: true, happened: NOTHING_HAPPENED };
  if (room.status === 'lobby') {
    if (!room.roster.includes(hero)) return { ok: false, code: 'bad_message', message: 'That hero is not in this game.' };
    if (room.players.some((p) => p.hero === hero)) return { ok: false, code: 'hero_taken', message: 'A friend already has that hero.' };
    seat.hero = hero;
    return { ok: true, happened: NOTHING_HAPPENED };
  }
  if (!heroesToPlay(room, seat).includes(hero as HeroId)) {
    return { ok: false, code: 'not_allowed', message: 'You can’t play that hero tonight.' };
  }
  const old = seat.hero as HeroId, next = hero as HeroId, s = room.state!;
  const shared = room.players.some((p) => p !== seat && p.hero === old);
  const leaves = s.crew.includes(old) && !shared, joins = !s.crew.includes(next);
  const steps: BAction[] = [];
  if (leaves && s.crew.length > 1) steps.push({ type: 'stay', hero: old });
  if (joins) steps.push({ type: 'join', hero: next });
  if (leaves && s.crew.length === 1 && joins) steps.push({ type: 'stay', hero: old });
  const saved = { state: room.state, seq: room.seq, activity: room.lastActivityAt };
  const events: BEvent[] = [];
  for (const step of steps) {
    if (!legal(room.state!).some((a) => sameAction(a, step))) {
      room.state = saved.state;
      room.seq = saved.seq;
      return { ok: false, code: 'not_allowed', message: 'You can’t play that hero tonight.' };
    }
    events.push(...advance(room, step, seat.seatId, now).events);
  }
  seat.hero = next;
  // That may have been the last free hero, and somebody else may still need one.
  settleSeats(room);
  removeSeatFromReady(room, seat.seatId);
  return { ok: true, happened: { action: null, events, bySeatId: seat.seatId } };
}

/** Whether the lantern can be picked up. A holder who went away, ran out of actions or fell asleep does not keep it. */
function lanternIsFree(room: RoomRecord, now: number): boolean {
  const l = room.lantern, s = room.state;
  if (!l || !s) return true;
  const holder = seatById(room, l.seatId);
  if (!holder?.connected) return true;
  if (s.phase !== 'dive') return false;
  return !s.heroes[l.hero]?.actions || now - l.at >= LANTERN_IDLE_MS;
}

/** Heroes this player could pick the lantern up for. */
export function lanternFor(room: RoomRecord, seat: SeatRecord, now = Date.now()): HeroId[] {
  const s = room.state;
  if (!s || s.phase !== 'dive' || !seat.connected) return [];
  const mine = room.lantern?.seatId === seat.seatId;
  if (!mine && !lanternIsFree(room, now)) return [];
  return s.crew.filter((k) => up(s, k) && k !== (mine ? room.lantern!.hero : null) && (k === seat.hero || !playerOf(room, k)));
}

export function moveLantern(
  room: RoomRecord,
  playerId: string,
  what: { do: 'take' | 'pass' | 'free'; hero?: string },
  now = Date.now(),
): { ok: true } | LogicError {
  const seat = findSeat(room, playerId), s = room.state;
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  if (!s || s.phase !== 'dive') return { ok: false, code: 'not_allowed', message: 'Nobody needs the lantern now.' };
  touchSeat(room, playerId, now);
  if (what.do === 'take') {
    if (!lanternFor(room, seat, now).includes(what.hero as HeroId)) {
      return { ok: false, code: 'not_allowed', message: 'Somebody else has the lantern.' };
    }
    room.lantern = { hero: what.hero as HeroId, seatId: seat.seatId, at: now };
    removeSeatFromReady(room, seat.seatId);
    return { ok: true };
  }
  if (room.lantern?.seatId !== seat.seatId) {
    return { ok: false, code: 'not_allowed', message: 'You don’t have the lantern.' };
  }
  if (what.do === 'free') {
    room.lantern = null;
    return { ok: true };
  }
  const hero = what.hero as HeroId;
  if (!s.crew.includes(hero) || !up(s, hero) || hero === room.lantern.hero) {
    return { ok: false, code: 'not_allowed', message: 'That hero can’t take the lantern.' };
  }
  const to = playerOf(room, hero) ?? seat;
  room.lantern = { hero, seatId: to.seatId, at: now };
  removeSeatFromReady(room, to.seatId);
  return { ok: true };
}

function tryFireReady(room: RoomRecord, now = Date.now()): { fired: boolean; happened: Happened } {
  const no = { fired: false, happened: NOTHING_HAPPENED };
  if (room.status !== 'playing' || !room.state || room.ready.length === 0) return no;
  if (!room.players.some((p) => p.connected)) return no;

  const allowed = legal(room.state);
  for (const entry of room.ready) {
    if (!needsFor(room, entry.action).every((id) => entry.seats.includes(id))) continue;
    if (!allowed.some((a) => sameAction(a, entry.action))) continue;
    room.ready = [];
    return { fired: true, happened: advance(room, entry.action, null, now) };
  }
  return no;
}

/** A move changes the board, but not everybody's mind: a friend who is done for the round stays done. */
function trimReady(room: RoomRecord, action: BAction, seatId: string): void {
  removeSeatFromReady(room, seatId);
  if (COUNTED.has(action.type)) room.ready = [];
  const allowed = room.state ? legal(room.state) : [];
  room.ready = room.ready.filter((r) => allowed.some((a) => sameAction(a, r.action)));
}

export function disconnectSeat(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { changed: boolean; happened: Happened } {
  const seat = findSeat(room, playerId);
  if (!seat || !seat.connected) {
    return { changed: false, happened: NOTHING_HAPPENED };
  }
  seat.connected = false;
  seat.disconnectedAt = now;
  removeSeatFromReady(room, seat.seatId);
  return { changed: true, happened: tryFireReady(room, now).happened };
}

export function leaveRoomSeat(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { changed: boolean; happened: Happened } {
  const idx = room.players.findIndex((p) => p.playerId === playerId);
  if (idx === -1) return { changed: false, happened: NOTHING_HAPPENED };
  room.lastActivityAt = now;

  if (room.status === 'lobby') {
    const [removed] = room.players.splice(idx, 1);
    removeSeatFromReady(room, removed.seatId);
    ensureHost(room);
    return { changed: true, happened: NOTHING_HAPPENED };
  }

  // During a game, keep the hero in the crew so others can finish without losing the seat.
  const seat = room.players[idx];
  seat.connected = false;
  seat.disconnectedAt = now;
  removeSeatFromReady(room, seat.seatId);
  return { changed: true, happened: tryFireReady(room, now).happened };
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
      message: 'That hero can’t be played yet.',
    };
  }

  const seed =
    typeof opts.seed === 'number' && Number.isFinite(opts.seed)
      ? opts.seed | 0
      : crypto.getRandomValues(new Int32Array(1))[0];
  room.state = newBoard(seed, crew as HeroId[], '', crew.length > 1);
  room.status = 'playing';
  room.ready = [];
  room.lantern = null;
  room.seq++;
  room.lastActivityAt = now;
  return { ok: true, state: room.state };
}

function checkOwnership(
  room: RoomRecord,
  playerId: string,
  action: BAction,
  now: number,
): { ok: true } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) {
    return { ok: false, code: 'not_seated', message: 'You are not seated in this room.' };
  }

  if (SHARED_ACTIONS.has(action.type) || (action.type === 'pay' && room.state?.phase === 'choose')) {
    return { ok: true };
  }

  const state = room.state;
  if (!state) {
    return { ok: false, code: 'not_started', message: 'The game has not started yet.' };
  }

  // A secret stays with whoever plays that hero, even when they are away.
  if (isSecret(action)) {
    return 'hero' in action && action.hero === seat.hero
      ? { ok: true }
      : { ok: false, code: 'not_your_hero', message: 'That is not yours to know.' };
  }

  const notYours: LogicError = { ok: false, code: 'not_your_hero', message: 'A friend plays that hero.' };
  /** Whoever plays the hero answers. If they are away, anybody can, so a question never stops the game. */
  const answers = (hero: string | undefined): { ok: true } | LogicError =>
    !hero || seat.hero === hero || !playerOf(room, hero) ? { ok: true } : notYours;

  if (action.type === 'sharedBreath' || action.type === 'takePain' || action.type === 'skipPain') return answers('B');
  if (action.type === 'neverFull' || action.type === 'again' || action.type === 'takeWounds') return answers(state.fight?.hero);

  // Changing heroes goes through chooseSeat, so nobody can send a friend's hero home.
  if (action.type === 'join' || action.type === 'stay') return notYours;

  if ('hero' in action) {
    if (state.phase === 'dive') {
      const l = room.lantern;
      if (l?.seatId === seat.seatId) return l.hero === action.hero ? { ok: true } : notYours;
      if (action.hero !== seat.hero) return notYours;
      // Nobody holds it: the first to move picks it up.
      return lanternFor(room, seat, now).includes(seat.hero as HeroId)
        ? { ok: true }
        : { ok: false, code: 'not_allowed', message: 'Somebody else has the lantern.' };
    }
    return answers(action.hero);
  }

  return { ok: true };
}

export function applyRoomMove(
  room: RoomRecord,
  opts: { playerId: string; action: BAction; expectedSeq?: number; now?: number },
): { ok: true; applied: boolean; happened: Happened } | LogicError {
  const now = opts.now ?? Date.now();
  if (room.status !== 'playing' || !room.state) {
    return { ok: false, code: 'not_started', message: 'The game has not started yet.' };
  }
  if (!opts.action || typeof opts.action !== 'object' || typeof opts.action.type !== 'string') {
    return { ok: false, code: 'bad_message', message: 'Malformed move.' };
  }

  const own = checkOwnership(room, opts.playerId, opts.action, now);
  if (!own.ok) return own;

  touchSeat(room, opts.playerId, now);

  // Two people counting the same gems must be looking at the same pile.
  if (COUNTED.has(opts.action.type) && opts.expectedSeq !== undefined && opts.expectedSeq !== room.seq) {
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

  // A secret changes nothing anybody else can see: not the lantern, and not who is ready.
  if (isSecret(opts.action)) {
    return { ok: true, applied: true, happened: advance(room, opts.action, seat.seatId, now) };
  }

  // Ready-gated actions wait until every currently connected player agrees.
  if (isReadyGatedAction(opts.action)) {
    const key = actionKey(opts.action);
    removeSeatFromReady(room, seat.seatId);
    let entry = room.ready.find((r) => r.key === key);
    if (!entry) {
      entry = { key, action: opts.action, seats: [] };
      room.ready.push(entry);
    }
    if (room.lantern?.seatId === seat.seatId) room.lantern = null;
    if (!entry.seats.includes(seat.seatId)) {
      entry.seats.push(seat.seatId);
    }
    const res = tryFireReady(room, now);
    return {
      ok: true,
      applied: res.fired,
      happened: res.happened,
    };
  }

  if (room.state.phase === 'dive' && 'hero' in opts.action) {
    room.lantern = { hero: opts.action.hero, seatId: seat.seatId, at: now };
  }
  const happened = advance(room, opts.action, seat.seatId, now);
  trimReady(room, opts.action, seat.seatId);
  // Walking home, or falling, can leave nobody to wait for. Then the round ends as part of the same move.
  const then = tryFireReady(room, now);
  return { ok: true, applied: true, happened: then.fired ? { ...happened, events: [...happened.events, ...then.happened.events] } : happened };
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
  happened: Happened;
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
      happened: NOTHING_HAPPENED,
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

  let happened = NOTHING_HAPPENED;
  if (room.status === 'playing' && timedOutSeats.length > 0) {
    const res = tryFireReady(room, now);
    happened = res.happened;
  }

  return { expired: false, changed, timedOutSeats, evictedSeats, happened };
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

/** The board with every secret blanked out. It keeps its shape, so the same screens can draw it. */
export function sanitizeState(state: BState, mine: HeroId | null = null): PublicBoardState {
  const seen = new Set(state.seen), { chapter } = state, finds = chapter?.finds;
  const kinds: Record<string, Kind> = {};
  for (const [spot, kind] of Object.entries(state.kinds)) if (seen.has(spot)) kinds[spot] = kind;
  // Only tonight's gifts, in tonight's place in the list.
  const offers: Partial<Record<GodId, GiftId[]>> = {};
  for (const god of openGods(state)) {
    const tonight = offer(state, god);
    offers[god] = Array.from({ length: state.night }, () => tonight);
  }
  return {
    ...state,
    ...unseen(state, mine),
    seed: 0,
    keys: [],
    omens: [],
    relicDeck: state.relicDeck.map(() => 'G' as const),
    kinds,
    offers,
    // What waits in the streets stays a secret. An empty list still tells a device that there is something to watch for.
    snares: state.snares && {},
    shut: state.shut && state.shut.filter(x => x.found),
    chapter: chapter && {
      ...chapter,
      key: '',
      ...(finds ? { finds: { ...finds, hid: Object.fromEntries(Object.entries(finds.hid ?? {}).filter(([r]) => finds.known.includes(r as RelicId))), laid: [] } } : {}),
    },
  };
}

/** What just happened, as one player may hear it. A friend's secret leaves no trace. */
export function heardIn(happened: Happened, mine: string | null): Happened {
  const { action } = happened;
  if (action && isSecret(action) && 'hero' in action && action.hero !== mine) return NOTHING_HAPPENED;
  return { ...happened, events: happened.events.filter((x) => { const who = heardBy(x); return !who || who === mine; }) };
}

export function actionsForRecipient(
  room: RoomRecord,
  role: ClientRole,
  playerId: string | null,
  now = Date.now(),
): BAction[] {
  if (role !== 'player' || !playerId || room.status !== 'playing' || !room.state) return [];
  const all = legal(room.state);
  return all.filter((action) => checkOwnership(room, playerId, action, now).ok);
}

export function buildSnapshotFor(
  room: RoomRecord,
  opts: { role: ClientRole; playerId: string | null; displayCount?: number; now?: number },
): RoomSnapshot {
  const now = opts.now ?? Date.now();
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
    ready: room.ready.map((r) => ({ key: r.key, action: r.action, seats: [...r.seats], needs: needsFor(room, r.action) })),
    lantern: room.lantern ?? null,
    displayCount: opts.displayCount ?? 0,
    you: {
      role: opts.role,
      seatId: seat?.seatId ?? null,
      hero: seat?.hero ?? null,
      isHost: seat?.isHost ?? false,
      canTake: seat && room.status === 'playing' ? lanternFor(room, seat, now) : [],
      canPlay: seat && room.status === 'playing' ? heroesToPlay(room, seat) : [],
      lost: !!seat && isLost(room, seat),
    },
    state: room.state ? sanitizeState(room.state, (opts.role === 'player' && seat?.hero as HeroId) || null) : null,
    yourActions: actionsForRecipient(room, opts.role, opts.playerId, now),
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
