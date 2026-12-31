import {
  benchHero,
  heardBy,
  isSecret,
  legal,
  matronSeen,
  newBoard,
  play,
  resting,
  roundDone,
  strangers,
  offer,
  openGods,
  unseen,
  up,
  type BAction,
  type BEvent,
  type BState,
} from '../../src/engine/board.ts';
import { asideLegal, playAside } from '../../src/engine/aside.ts';
import { plansFor, type PlanId } from '../../src/engine/plans.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { GiftId, GodId, HeroId, Kind, RelicId } from '../../src/engine/types.ts';
import {
  CALLS,
  CHAT_CAP_MS,
  CHAT_EXTEND_MS,
  CHAT_FLOOR_MS,
  FILM_MS,
  HEARTBEAT_TIMEOUT_MS,
  QUIET_MS,
  LOBBY_EVICT_MS,
  MAX_PRIVATE_NOTE_CHARS,
  MAX_ROOMS_PER_DEVICE_PER_HOUR,
  MAX_SAY_CHARS,
  READY_GATED_ACTION_TYPES,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_TTL_MS,
  SETUP_EXTEND_MS,
  SETUP_WARN_MS,
  TALK_BURST,
  TALK_BURST_MS,
  TALK_KEPT,
  TYPING_COOLDOWN_MS,
  VOTE_MS,
  type CallId,
  type Clock,
  type SetupWait,
  type TalkLine,
  type ClientRole,
  type Happened,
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
  /** They chose to leave, and have not come back yet. */
  left?: boolean;
  /** The opening has never played on their device. Unknown for a page from before friends could see it. */
  fresh?: boolean;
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
  /** When the wait for whoever is next began, who has gone quiet, and when the first voice of a vote was heard. */
  turnAt?: number;
  idle?: string[];
  /** Seats the crew set out without; protected from the dark until they return. */
  away?: string[];
  /** Friendly return notices keyed by seatId when an away player comes back. */
  returnNotice?: Record<string, string>;
  /** Setup wait state when >=1 connected player has readied in bargain/dawn and others have not. */
  setupWait?: {
    phase: 'bargain' | 'dawn';
    waitStartedAt: number;
    warnAt: number;
    skipAt: number;
    warned?: boolean;
    canSkipNotified?: boolean;
  } | null;
  /** Chat-aware turn/vote extension tracking, capped per round/vote. */
  chatExtend?: { key: string; extra: number } | null;
  /** Last time each seat triggered a typing-based clock extension. */
  typingAt?: Record<string, number>;
  voteAt?: number | null;
  /** The opening, while somebody still watches it. */
  film?: { seats: string[]; big: boolean; until: number } | null;
  talk?: TalkLine[];
  talkAt?: Record<string, number[]>;
  nextTalkNum?: number;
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
  'burn',
  'fetch',
  'pay',
  'sell',
  'resetChoice',
  'finish',
  'nextNight',
  'stop',
  'restore',
]);

/** Crew choices that change the numbers everybody is looking at, so they must be made on the newest board. */
const COUNTED = new Set<BAction['type']>(['burn', 'fetch', 'pay', 'sell', 'resetChoice', 'restore']);

/** How to spend the gems is the whole crew's choice, so it is voted on. Nobody can reach into the pile alone. */
const VOTED = new Set<BAction['type']>(['burn', 'fetch', 'resetChoice', 'finish']);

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

function ensureHost(room: RoomRecord): void {
  if (room.players.length === 0) return;
  if (room.players.some((p) => p.isHost)) return;
  const next = room.players.find((p) => p.connected) ?? room.players[0];
  next.isHost = true;
}

function returnNoticeFor(room: RoomRecord, seat: SeatRecord): string {
  const s = room.state;
  const k = seat.hero as HeroId;
  if (s && resting(s).includes(k) && !s.crew.includes(k)) {
    return 'Your crew went ahead without you. Rejoin their party at the next Market!';
  }
  if (s && s.phase === 'dive') {
    const h = s.heroes[k];
    if (h?.sheltered && h.home && !h.lost && h.hp > 0) {
      return 'Your crew went ahead and sheltered you. Come back out when you’re ready.';
    }
    if (h && up(s, k)) {
      return 'Your crew went ahead. You’re back in control!';
    }
  }
  return 'Your crew went ahead. Jump back in next round.';
}

function clearAwayForSeat(room: RoomRecord, seat: SeatRecord, withNotice = true): boolean {
  if (!room.away?.includes(seat.seatId)) return false;
  room.away = room.away.filter((id) => id !== seat.seatId);
  if (room.idle?.includes(seat.seatId)) room.idle = room.idle.filter((id) => id !== seat.seatId);
  if (withNotice) {
    (room.returnNotice ??= {})[seat.seatId] = returnNoticeFor(room, seat);
  }
  return true;
}

export function clearReturnNotice(room: RoomRecord, playerId: string): boolean {
  const seat = findSeat(room, playerId);
  if (!seat || !room.returnNotice?.[seat.seatId]) return false;
  delete room.returnNotice[seat.seatId];
  return true;
}

export function touchSeat(room: RoomRecord, playerId: string | null, now = Date.now()): void {
  room.lastActivityAt = now;
  if (!playerId) return;
  const seat = findSeat(room, playerId);
  if (seat) {
    seat.lastSeenAt = now;
    if (room.idle?.includes(seat.seatId)) room.idle = room.idle.filter((id) => id !== seat.seatId);
    clearAwayForSeat(room, seat, true);
    if (seat.connected) seat.disconnectedAt = null;
  }
}

export function joinRoomSeat(
  room: RoomRecord,
  opts: { playerId: string; nickname?: string; role: ClientRole; preferredHero?: string; fresh?: boolean; now?: number },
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
    delete existing.left;
    if (room.idle?.includes(existing.seatId)) room.idle = room.idle.filter((id) => id !== existing.seatId);
    clearAwayForSeat(room, existing, true);
    if (opts.fresh !== undefined) existing.fresh = opts.fresh;
    if (opts.nickname) {
      existing.nickname = sanitizeNickname(opts.nickname, existing.nickname);
    }
    syncSetupWait(room, now);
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
    ...(opts.fresh !== undefined ? { fresh: opts.fresh } : {}),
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

/** Who really plays a hero right now. Two friends can share one hero after a loss. */
export function playerOf(room: RoomRecord, hero: string): SeatRecord | undefined {
  return room.players.find((p) => p.hero === hero && p.connected);
}

/** Whoever is here and plays this hero. Two friends can share one. */
const seatsOf = (room: RoomRecord, k: string) => room.players.filter((p) => p.connected && p.hero === k);

/** Heroes in the crew with nobody at the controls, or only somebody who has gone quiet or away. The dark never takes them. */
export function awayHeroes(room: RoomRecord): HeroId[] {
  return room.state
    ? room.state.crew.filter(
        (k) => !playerOf(room, k) || seatsOf(room, k).every((p) => room.idle?.includes(p.seatId) || room.away?.includes(p.seatId)),
      )
    : [];
}

/** Somebody whose hero was lost for good, and who has not chosen another. Resting/benched heroes are not lost. */
function isLost(room: RoomRecord, seat: SeatRecord): boolean {
  const s = room.state;
  return !!s && s.phase === 'bargain' && !s.crew.includes(seat.hero as HeroId) && !resting(s).includes(seat.hero as HeroId);
}

/** Everyone a crew decision has to wait for. */
const needsFor = (room: RoomRecord): string[] =>
  room.players.filter((p) => p.connected && !room.away?.includes(p.seatId)).map((p) => p.seatId);

/** Heroes who keep the round going: they have moves left, and somebody here to use them. A friend who is quiet or away holds nobody up, unless nobody else is still standing. */
function holding(room: RoomRecord): HeroId[] {
  const s = room.state;
  if (!s) return [];
  const played = (k: HeroId) =>
    seatsOf(room, k).some((p) => !room.idle?.includes(p.seatId) && !room.away?.includes(p.seatId));
  const left = s.crew.filter((k) => !roundDone(s, k));
  return s.crew.some((k) => up(s, k) && played(k)) ? left.filter(played) : left;
}

/** The dark takes its turn as soon as nobody has moves left. */
function endRounds(room: RoomRecord, now: number): { fired: boolean; happened: Happened } {
  let happened = NOTHING_HAPPENED, fired = false;
  // A night always ends, but a mistake here must never hang the server.
  for (let i = 0; i < 40 && room.status === 'playing' && room.state?.phase === 'dive' && !holding(room).length; i++) {
    const next = advance(room, { type: 'endRound' }, null, now);
    happened = { ...next, events: [...happened.events, ...next.events] };
    fired = true;
  }
  return { fired, happened };
}

const NOTHING_HAPPENED: Happened = { action: null, events: [], bySeatId: null };

/** Plays one move on the board, and tidies up everything around it. */
function advance(room: RoomRecord, action: BAction, bySeatId: string | null, now: number, ready?: ReturnType<typeof playAside>): Happened {
  const before = room.state!;
  const away = awayHeroes(room);
  const { state: next, events } = ready ?? play({ ...before, away }, action);
  room.state = next;
  room.seq++;
  room.lastActivityAt = now;
  if (next.phase === 'end') room.status = 'ended';
  if (next.night !== before.night) settleSeats(room);
  if (before.phase !== 'bargain' && next.phase === 'bargain') {
    benchDisconnectedAtMarket(room, now);
  }
  if (next.phase !== before.phase) {
    room.voteAt = null;
    room.setupWait = null;
  }
  if (next.phase !== before.phase || next.round !== before.round || next.night !== before.night) {
    room.chatExtend = null;
  }
  if (!isSecret(action)) room.turnAt = now;
  syncSetupWait(room, now);
  return { action, events, bySeatId };
}

/** Benches a disconnected or skipped player's hero during bargain if at least one other hero remains in the active crew. */
function benchHeroIfPossible(room: RoomRecord, seat: SeatRecord): BEvent[] {
  const s = room.state;
  if (!s || s.crew.length <= 1) return [];
  const k = seat.hero as HeroId;
  if (!s.crew.includes(k)) return [];
  // Do not bench a hero actively played by another connected, non-away teammate.
  if (room.players.some((p) => p !== seat && p.connected && !room.away?.includes(p.seatId) && p.hero === k)) {
    return [];
  }
  const next = benchHero({ ...s, away: awayHeroes(room) }, k);
  room.state = next;
  room.seq++;
  return [{ type: 'stayed', hero: k }];
}

/** Automatically benches heroes of disconnected or away players in the Market so present players play at true crew size. */
function benchDisconnectedAtMarket(room: RoomRecord, now: number): BEvent[] {
  const s = room.state;
  if (!s || s.phase !== 'bargain') return [];
  const events: BEvent[] = [];
  for (const seat of room.players) {
    if (!seat.connected || room.away?.includes(seat.seatId)) {
      if (!seat.connected) {
        room.away = [...new Set([...(room.away ?? []), seat.seatId])];
      }
      events.push(...benchHeroIfPossible(room, seat));
    }
  }
  if (events.length) room.lastActivityAt = now;
  return events;
}

/** After a night: whoever lost their hero can choose another. With none left to choose, two friends share one. Resting heroes stay assigned to their player. */
function settleSeats(room: RoomRecord): void {
  const s = room.state!;
  for (const seat of room.players) {
    if (s.crew.includes(seat.hero as HeroId) || resting(s).includes(seat.hero as HeroId)) continue;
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
  return [...s.crew, ...resting(s), ...strangers(s)].filter(
    (k) => (k !== seat.hero || !s.crew.includes(seat.hero as HeroId)) && !taken.has(k),
  );
}

/** In the lobby: another hero or name. In the Market: go out as somebody else (or rejoin your own benched hero), and leave this hero to rest. */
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
  const rejoiningOwn =
    hero !== undefined &&
    hero === seat.hero &&
    room.status === 'playing' &&
    room.state?.phase === 'bargain' &&
    !room.state.crew.includes(hero as HeroId) &&
    resting(room.state).includes(hero as HeroId);
  if (hero === undefined || (hero === seat.hero && !rejoiningOwn)) return { ok: true, happened: NOTHING_HAPPENED };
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
  syncSetupWait(room, now);
  return { ok: true, happened: { action: null, events, bySeatId: seat.seatId } };
}

/** Choices a crew can split on. Most votes win. With as many on both sides, the first one here wins. */
const SPLITS: Partial<Record<BState['phase'], { is: (key: string) => boolean; tie: string; timed: boolean }>> = {
  choose: { is: (key) => key.startsWith('plan:'), tie: 'plan:sun', timed: true },
  bargain: { is: (key) => key.startsWith('setOut'), tie: 'setOut', timed: false },
  dawn: { is: (key) => key === 'nextNight' || key === 'stop', tie: 'nextNight', timed: true },
};
/** A vote that closes by itself. Nobody is hurried past growing stronger. */
const splitNow = (room: RoomRecord) => {
  const s = room.state, split = s && SPLITS[s.phase];
  return !split ? null : { ...split, timed: split.timed && !(s.phase === 'dawn' && legal(s).some((a) => a.type === 'rise')) };
};

function hasReadyForPhase(room: RoomRecord, seatId: string, phase: 'bargain' | 'dawn'): boolean {
  const split = SPLITS[phase];
  if (!split) return false;
  return room.ready.some((r) => split.is(r.key) && r.seats.includes(seatId));
}

function readySeatsForPhase(room: RoomRecord, phase: 'bargain' | 'dawn'): string[] {
  return room.players.filter((p) => p.connected && hasReadyForPhase(room, p.seatId, phase)).map((p) => p.seatId);
}

function waitingSeatsForPhase(room: RoomRecord, phase: 'bargain' | 'dawn'): string[] {
  return room.players
    .filter((p) => p.connected && !room.away?.includes(p.seatId) && !hasReadyForPhase(room, p.seatId, phase))
    .map((p) => p.seatId);
}

function syncSetupWait(room: RoomRecord, now: number): void {
  if (room.film || room.status !== 'playing' || !room.state) {
    room.setupWait = null;
    return;
  }
  const phase = room.state.phase;
  if (phase !== 'bargain' && phase !== 'dawn') {
    room.setupWait = null;
    return;
  }
  const readySeats = readySeatsForPhase(room, phase);
  const waitingSeats = waitingSeatsForPhase(room, phase);
  if (readySeats.length >= 1 && waitingSeats.length >= 1) {
    if (!room.setupWait || room.setupWait.phase !== phase) {
      room.setupWait = {
        phase,
        waitStartedAt: now,
        warnAt: now + SETUP_WARN_MS,
        // Immediate choice: ready players can go ahead without waiting 120s.
        skipAt: now,
        warned: false,
        canSkipNotified: true,
      };
    }
  } else {
    room.setupWait = null;
  }
}

function setupWaitView(room: RoomRecord, now: number): SetupWait | null {
  if (room.film || room.status !== 'playing' || !room.state || !room.setupWait) return null;
  const phase = room.state.phase;
  if (phase !== 'bargain' && phase !== 'dawn') return null;
  const readySeats = readySeatsForPhase(room, phase);
  const waitingSeats = waitingSeatsForPhase(room, phase);
  if (!readySeats.length || !waitingSeats.length) return null;
  const { waitStartedAt, warnAt, skipAt } = room.setupWait;
  const warned = now >= warnAt;
  const canSkip = now >= skipAt;
  const warningText = warned
    ? phase === 'bargain'
      ? 'Still there? Your crew sets out without you in 60 seconds.'
      : 'Still there? Your crew moves on without you in 60 seconds.'
    : undefined;
  return {
    phase,
    readySeats,
    waitingSeats,
    waitStartedAt,
    warnAt,
    skipAt,
    warnIn: Math.max(0, warnAt - now),
    skipIn: Math.max(0, skipAt - now),
    warned,
    canSkip,
    ...(warningText ? { warningText } : {}),
  };
}

/** Ready player chooses to keep waiting (+60s) and clears the prompt until the snooze expires. */
export function keepWaiting(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { ok: true } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat || !seat.connected) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  syncSetupWait(room, now);
  if (room.status !== 'playing' || !room.state || !room.setupWait) {
    return { ok: false, code: 'not_allowed', message: 'Nobody is holding up setup right now.' };
  }
  const phase = room.state.phase;
  if (phase !== 'bargain' && phase !== 'dawn') {
    return { ok: false, code: 'not_allowed', message: 'Nobody is holding up setup right now.' };
  }
  if (!readySeatsForPhase(room, phase).includes(seat.seatId)) {
    return { ok: false, code: 'not_allowed', message: 'Ready up first to decide.' };
  }
  room.setupWait.skipAt = Math.max(room.setupWait.skipAt, now) + SETUP_EXTEND_MS;
  room.setupWait.canSkipNotified = false;
  room.lastActivityAt = now;
  seat.lastSeenAt = now;
  return { ok: true };
}

/** Ready player locks in the ready crew's gate/phase choice, benches/marks unready player(s) away, and starts immediately. */
export function setOutWithout(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { ok: true; happened: Happened } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat || !seat.connected) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  syncSetupWait(room, now);
  if (room.status !== 'playing' || !room.state || !room.setupWait) {
    return { ok: false, code: 'not_allowed', message: 'Nobody is holding up setup right now.' };
  }
  const phase = room.state.phase;
  if (phase !== 'bargain' && phase !== 'dawn') {
    return { ok: false, code: 'not_allowed', message: 'Nobody is holding up setup right now.' };
  }
  const readySeats = readySeatsForPhase(room, phase);
  if (!readySeats.includes(seat.seatId)) {
    return { ok: false, code: 'not_allowed', message: 'Ready up first to set out without them.' };
  }
  const waitingSeats = waitingSeatsForPhase(room, phase);
  const split = SPLITS[phase]!;
  const said = room.ready
    .filter((r) => split.is(r.key))
    .map((r) => ({ r, n: r.seats.filter((id) => readySeats.includes(id)).length }))
    .filter((x) => x.n > 0);
  if (!said.length) {
    return { ok: false, code: 'not_allowed', message: 'No ready choice to lock in.' };
  }
  const most = Math.max(...said.map((x) => x.n));
  const top = said.filter((x) => x.n === most);
  const chosen = top.length === 1 ? top[0].r : said.find((x) => x.r.key === split.tie)?.r ?? top[0].r;
  const allowed = legal(room.state);
  const target = allowed.some((a) => sameAction(a, chosen.action))
    ? chosen.action
    : said.find((x) => allowed.some((a) => sameAction(a, x.r.action)))?.r.action;
  if (!target) {
    return { ok: false, code: 'not_allowed', message: 'That move is not allowed right now.' };
  }
  room.away = [...new Set([...(room.away ?? []), ...waitingSeats])];
  room.idle = [...new Set([...(room.idle ?? []), ...waitingSeats])];
  const benchEvents = phase === 'bargain' ? benchDisconnectedAtMarket(room, now) : [];
  room.ready = [];
  room.voteAt = null;
  room.setupWait = null;
  seat.lastSeenAt = now;
  const happened = advance(room, target, seat.seatId, now);
  return {
    ok: true,
    happened: benchEvents.length ? { ...happened, events: [...benchEvents, ...happened.events] } : happened,
  };
}

/** The vote that won, once everyone has spoken or the time is up. */
function winner(room: RoomRecord, now: number): ReadyVote | null {
  const split = splitNow(room);
  if (!split) return null;
  const here = room.players.filter((p) => p.connected && !room.away?.includes(p.seatId)).map((p) => p.seatId);
  const said = room.ready.filter((r) => split.is(r.key)).map((r) => ({ r, n: r.seats.filter((id) => here.includes(id)).length })).filter((x) => x.n);
  if (!said.length) return null;
  const voices = said.reduce((n, x) => n + x.n, 0), late = split.timed && room.voteAt != null && now >= room.voteAt + VOTE_MS;
  if (voices < here.length && !late) return null;
  const most = Math.max(...said.map((x) => x.n)), top = said.filter((x) => x.n === most);
  if (top.length === 1) return top[0].r;
  // A draw goes to the usual choice, even if nobody asked for it.
  const usual = said.find((x) => x.r.key === split.tie)?.r;
  return usual ?? (split.tie.startsWith('plan:') ? { key: split.tie, action: { type: 'finish' }, seats: [] } : top[0].r);
}

/** Who the crew is waiting for in the middle of a night. */
function waitedFor(room: RoomRecord): string[] {
  const s = room.state;
  if (room.status !== 'playing' || !s) return [];
  const here = room.players.filter((p) => p.connected && !room.idle?.includes(p.seatId) && !room.away?.includes(p.seatId));
  if (s.phase === 'dive') {
    const left = holding(room), seats = room.players.filter((p) => p.connected && left.includes(p.hero as HeroId)).map((p) => p.seatId);
    // Only heroes whose players are away: anybody can move them.
    if (left.length && !seats.length) return here.map((p) => p.seatId);
    // Nobody is hurried while nobody is waiting.
    return here.some((p) => !seats.includes(p.seatId)) ? seats : [];
  }
  if (s.phase !== 'fight' && s.phase !== 'pain' && s.phase !== 'page') return [];
  const asked = legal(s).filter((a) => !isSecret(a));
  return here.filter((p) => asked.some((a) => checkOwnership(room, p.playerId, a).ok)).map((p) => p.seatId);
}

/** Who is still watching the opening. On the big screen a phone may go dark meanwhile: its player is still looking up. */
const watchers = (room: RoomRecord): string[] => room.players.filter((p) => (p.connected || room.film?.big) && room.film?.seats.includes(p.seatId)).map((p) => p.seatId);

/** Ends the opening once nobody watches it any more. Whatever was waiting starts counting from now. */
function endFilm(room: RoomRecord, now: number): boolean {
  if (!room.film || (watchers(room).length && now < room.film.until)) return false;
  room.film = null;
  room.turnAt = now;
  if (room.voteAt != null) room.voteAt = now;
  syncSetupWait(room, now);
  return true;
}

/** The opening is over, or skipped, for one player. When it ends on the big screen, it is over for everybody. */
export function filmSeen(room: RoomRecord, opts: { playerId: string | null; isDisplay: boolean; now?: number }): boolean {
  if (!room.film) return false;
  const now = opts.now ?? Date.now(), seat = opts.playerId ? findSeat(room, opts.playerId) : undefined;
  if (opts.isDisplay ? !room.film.big : !seat || !room.film.seats.includes(seat.seatId)) return false;
  for (const p of room.players) if (opts.isDisplay || p === seat) p.fresh = false;
  room.film.seats = opts.isDisplay ? [] : room.film.seats.filter((id) => id !== seat!.seatId);
  if (seat) touchSeat(room, seat.playerId, now);
  endFilm(room, now);
  return true;
}

/** The big screen went away, so there is nothing left to look up at. */
export function filmLost(room: RoomRecord, now = Date.now()): boolean {
  if (!room.film?.big) return false;
  room.film.seats = [];
  return endFilm(room, now);
}

function clockKeyFor(room: RoomRecord, kind: Clock['kind']): string | null {
  if (!room.state) return null;
  return kind === 'turn'
    ? `${room.state.night}:${room.state.round}:${room.state.phase}`
    : `${room.state.night}:${room.state.phase}:vote`;
}

/** Cushions the active turn/vote clock when players are actively chatting or typing (capped per round/vote). */
function extendClockForChat(room: RoomRecord, now: number): boolean {
  const clock = clockOf(room);
  if (!clock || !room.state) return false;
  const key = clockKeyFor(room, clock.kind);
  if (!key) return false;
  const prev = room.chatExtend && room.chatExtend.key === key ? room.chatExtend.extra : 0;
  const budget = Math.max(0, CHAT_CAP_MS - prev);
  if (budget <= 0) return false;
  const remaining = Math.max(0, clock.until - now);
  const desired = Math.max(remaining + CHAT_EXTEND_MS, CHAT_FLOOR_MS);
  const boost = Math.min(Math.max(0, desired - remaining), budget);
  if (boost <= 0) return false;
  if (clock.kind === 'turn') {
    room.turnAt = clock.until + boost - QUIET_MS;
  } else {
    room.voteAt = clock.until + boost - VOTE_MS;
  }
  room.chatExtend = { key, extra: prev + boost };
  return true;
}

/** Optional lightweight typing signal that gently cushions an active countdown with per-seat cooldown. */
export function noteTyping(
  room: RoomRecord,
  playerId: string,
  now = Date.now(),
): { ok: true; extended: boolean } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  seat.lastSeenAt = now;
  room.lastActivityAt = now;
  const last = room.typingAt?.[seat.seatId] ?? -Infinity;
  if (now - last < TYPING_COOLDOWN_MS) return { ok: true, extended: false };
  const extended = extendClockForChat(room, now);
  if (extended) (room.typingAt ??= {})[seat.seatId] = now;
  return { ok: true, extended };
}

/** What everybody is waiting for, and until when. */
function clockOf(room: RoomRecord): { kind: Clock['kind']; until: number; seats: string[] } | null {
  if (room.film) return null;
  const split = splitNow(room);
  if (room.status === 'playing' && split?.timed && room.voteAt != null) {
    const said = room.ready.filter((r) => split.is(r.key)).flatMap((r) => r.seats);
    if (said.length) return { kind: 'vote', until: room.voteAt + VOTE_MS, seats: room.players.filter((p) => p.connected && !room.away?.includes(p.seatId) && !said.includes(p.seatId)).map((p) => p.seatId) };
  }
  const seats = waitedFor(room);
  // Alone at the table, nobody is waiting.
  if (!seats.length || room.players.filter((p) => p.connected && !room.away?.includes(p.seatId)).length < 2) return null;
  return { kind: 'turn', until: (room.turnAt ?? room.lastActivityAt) + QUIET_MS, seats };
}

/** Time is up: the crew stops waiting for whoever was quiet. Their hero stays put, or takes the hit they were asked about. */
function passOn(room: RoomRecord, now: number): Happened {
  const s = room.state!;
  room.idle = [...new Set([...(room.idle ?? []), ...waitedFor(room)])];
  room.turnAt = now;
  if (s.phase === 'fight') return advance(room, { type: 'takeWounds' }, null, now);
  if (s.phase === 'pain') return advance(room, { type: 'skipPain' }, null, now);
  if (s.phase === 'dive') for (const k of s.crew) if (!roundDone(s, k)) s.heroes[k]!.passed = true;
  return NOTHING_HAPPENED;
}

/** Still thinking: the clock starts again for whoever it waits for. */
export function moreTime(room: RoomRecord, playerId: string, now = Date.now()): { ok: true } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  if (!waitedFor(room).includes(seat.seatId)) return { ok: false, code: 'not_allowed', message: 'Nobody is waiting for you.' };
  touchSeat(room, playerId, now);
  room.turnAt = now;
  return { ok: true };
}

function tryFireReady(room: RoomRecord, now = Date.now()): { fired: boolean; happened: Happened } {
  const no = { fired: false, happened: NOTHING_HAPPENED };
  if (room.status !== 'playing' || !room.state) return no;
  if (!room.players.some((p) => p.connected)) return no;
  if (room.state.phase === 'dive') return endRounds(room, now);
  if (room.ready.length === 0) return no;

  if (splitNow(room)) {
    const won = winner(room, now);
    if (!won) return no;
    room.ready = [];
    room.voteAt = null;
    if (!won.key.startsWith('plan:')) {
      const benchEvents = room.state.phase === 'bargain' ? benchDisconnectedAtMarket(room, now) : [];
      const res = advance(room, won.action, null, now);
      return {
        fired: true,
        happened: benchEvents.length ? { ...res, events: [...benchEvents, ...res.events] } : res,
      };
    }
    const plans = plansFor(room.state), plan = plans.find((p) => `plan:${p.id}` === won.key) ?? plans[0], events: BEvent[] = [];
    for (const step of plan.moves) events.push(...advance(room, step, null, now).events);
    const end = advance(room, won.action, null, now);
    return { fired: true, happened: { ...end, events: [...events, ...end.events] } };
  }
  const allowed = legal(room.state);
  for (const entry of room.ready) {
    if (!needsFor(room).every((id) => entry.seats.includes(id))) continue;
    if (!allowed.some((a) => sameAction(a, entry.action))) continue;
    room.ready = [];
    return { fired: true, happened: advance(room, entry.action, null, now) };
  }
  return no;
}

/** A move changes the board, but not everybody's mind: a friend who is done for the round stays done. */
function trimReady(room: RoomRecord, seatId: string): void {
  removeSeatFromReady(room, seatId);
  const allowed = room.state ? legal(room.state) : [];
  room.ready = room.ready.filter((r) => allowed.some((a) => sameAction(a, r.action)));
  // Selling a relic can leave a plan with nothing of its own to do. A voice for it has to choose again.
  if (room.ready.some((r) => r.key.startsWith('plan:'))) {
    const plans = plansFor(room.state!).map((p) => `plan:${p.id}`);
    room.ready = room.ready.filter((r) => plans.includes(r.key));
  }
  if (!room.ready.length) room.voteAt = null;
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
  if (!room.ready.length) room.voteAt = null;
  endFilm(room, now);
  const res = tryFireReady(room, now).happened;
  syncSetupWait(room, now);
  return { changed: true, happened: res };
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
  seat.left = true;
  seat.disconnectedAt = now;
  removeSeatFromReady(room, seat.seatId);
  endFilm(room, now);
  const res = tryFireReady(room, now).happened;
  syncSetupWait(room, now);
  return { changed: true, happened: res };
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
  if (!room.ready.length) room.voteAt = null;
  syncSetupWait(room, now);
  return { ok: true, changed };
}

/**
 * Starts the game.
 * Only the host player or the big screen (display) may start.
 * @param opts.seed Internal for unit tests only; live server always generates its own seed.
 */
export function startRoomGame(
  room: RoomRecord,
  opts: { playerId: string; isDisplay: boolean; bigScreen?: boolean; seed?: number; now?: number },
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
  room.turnAt = now;
  const here = room.players.filter((p) => p.connected && p.fresh !== undefined);
  room.film = here.some((p) => p.fresh) ? { seats: here.map((p) => p.seatId), big: !!opts.bigScreen, until: now + FILM_MS } : null;
  room.seq++;
  room.lastActivityAt = now;
  return { ok: true, state: room.state };
}

function checkOwnership(
  room: RoomRecord,
  playerId: string,
  action: BAction,
): { ok: true } | LogicError {
  const seat = findSeat(room, playerId);
  if (!seat) {
    return { ok: false, code: 'not_seated', message: 'You are not seated in this room.' };
  }

  if (room.state?.phase === 'choose' && (VOTED.has(action.type) || action.type === 'pay')) {
    return { ok: false, code: 'not_allowed', message: 'The crew votes on the gems together.' };
  }
  // A relic is only sold by whoever carries it, or by anybody when its carrier is away.
  if (action.type === 'sell' && room.state) {
    const owner = room.state.crew.find((k) => room.state!.heroes[k]!.relics.includes(action.relic));
    return !owner || owner === seat.hero || !playerOf(room, owner) ? { ok: true } : { ok: false, code: 'not_your_hero', message: 'A friend carries that relic.' };
  }
  if (action.type === 'endRound') return { ok: false, code: 'not_allowed', message: 'The round ends by itself, when everybody has moved.' };
  if (SHARED_ACTIONS.has(action.type)) {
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
    !hero || seat.hero === hero || !playerOf(room, hero) || room.idle?.includes(playerOf(room, hero)!.seatId) ? { ok: true } : notYours;

  if (action.type === 'sharedBreath' || action.type === 'takePain' || action.type === 'skipPain') return answers('B');
  if (action.type === 'neverFull' || action.type === 'again' || action.type === 'takeWounds' || action.type === 'pressFight' || action.type === 'braceFight') return answers(state.fight?.hero);

  // Changing heroes goes through chooseSeat, so nobody can send a friend's hero home.
  // Allow a returning player to rejoin their own benched hero in the Market.
  if (action.type === 'join') {
    return action.hero === seat.hero && resting(state).includes(action.hero) ? { ok: true } : notYours;
  }
  if (action.type === 'stay') return notYours;

  if ('hero' in action) {
    // Only the player can take a hero back out, not somebody who moves it for them.
    if (action.type === 'comeBack') return action.hero === seat.hero ? { ok: true } : notYours;
    // Everybody moves their own hero whenever they like, and anybody can move one whose player is away.
    if (state.phase === 'dive' || state.phase === 'fight') return action.hero === seat.hero || !playerOf(room, action.hero) ? { ok: true } : notYours;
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

  const own = checkOwnership(room, opts.playerId, opts.action);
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

  // While one hero decides how a fight ends, the others play on.
  const beside = asideLegal(room.state).some((a) => sameAction(a, opts.action)) ? playAside({ ...room.state, away: awayHeroes(room) }, opts.action) : undefined;
  if (beside === null) return { ok: false, code: 'not_allowed', message: 'A friend’s fight has to end first. Try again in a moment.' };
  if (!beside && !legal(room.state).some((a) => sameAction(a, opts.action))) {
    return {
      ok: false,
      code: 'not_allowed',
      message: 'That move is not allowed right now.',
    };
  }

  const seat = findSeat(room, opts.playerId)!;

  // A secret changes nothing anybody else can see, not even who is ready.
  if (isSecret(opts.action)) {
    return { ok: true, applied: true, happened: advance(room, opts.action, seat.seatId, now, beside) };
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
    room.turnAt = now;
    if (splitNow(room)) room.voteAt ??= now;
    if (!entry.seats.includes(seat.seatId)) {
      entry.seats.push(seat.seatId);
    }
    const res = tryFireReady(room, now);
    syncSetupWait(room, now);
    return {
      ok: true,
      applied: res.fired,
      happened: res.happened,
    };
  }

  const happened = advance(room, opts.action, seat.seatId, now, beside);
  trimReady(room, seat.seatId);
  // The last move of all ends the round, as part of the same move.
  const then = tryFireReady(room, now);
  return { ok: true, applied: true, happened: then.fired ? { ...happened, events: [...happened.events, ...then.happened.events] } : happened };
}

/** One voice for how to spend what came home. */
export function votePlan(
  room: RoomRecord,
  opts: { playerId: string; plan: PlanId; now?: number },
): { ok: true; applied: boolean; happened: Happened } | LogicError {
  const now = opts.now ?? Date.now(), seat = findSeat(room, opts.playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  if (room.status !== 'playing' || room.state?.phase !== 'choose') return { ok: false, code: 'not_allowed', message: 'The gems are already spent.' };
  if (!plansFor(room.state).some((p) => p.id === opts.plan)) return { ok: false, code: 'not_allowed', message: 'That can’t be done with these gems.' };
  touchSeat(room, opts.playerId, now);
  removeSeatFromReady(room, seat.seatId);
  const key = `plan:${opts.plan}`, entry = room.ready.find((r) => r.key === key);
  if (entry) entry.seats.push(seat.seatId);
  else room.ready.push({ key, action: { type: 'finish' }, seats: [seat.seatId] });
  room.voteAt ??= now;
  const res = tryFireReady(room, now);
  return { ok: true, applied: res.fired, happened: res.happened };
}

/** Something a player says to the whole crew: a quick call, or a few words of their own. */
export function say(
  room: RoomRecord,
  opts: { playerId: string; text?: unknown; call?: unknown; now?: number },
): { ok: true; line: TalkLine; extended: boolean } | LogicError {
  const now = opts.now ?? Date.now(), seat = findSeat(room, opts.playerId);
  if (!seat) return { ok: false, code: 'not_seated', message: 'You are not in this game.' };
  const call = typeof opts.call === 'string' && Object.hasOwn(CALLS, opts.call) ? (opts.call as CallId) : undefined;
  // Control marks and text that runs backwards can break a friend's screen.
  const text = call ? CALLS[call] : typeof opts.text === 'string' ? [...opts.text.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()].slice(0, MAX_SAY_CHARS).join('') : '';
  if (!text) return { ok: false, code: 'bad_message', message: 'There is nothing to say yet.' };
  const lately = (room.talkAt?.[seat.seatId] ?? []).filter((t) => now - t < TALK_BURST_MS);
  if (lately.length >= TALK_BURST) return { ok: false, code: 'rate_limited', message: 'Wait a moment before you say more.' };
  (room.talkAt ??= {})[seat.seatId] = [...lately, now];
  seat.lastSeenAt = now;
  room.lastActivityAt = now;
  const line: TalkLine = { id: (room.nextTalkNum = (room.nextTalkNum ?? 0) + 1), seatId: seat.seatId, nickname: seat.nickname, hero: seat.hero, ...(call ? { call } : {}), text };
  room.talk = [...(room.talk ?? []), line].slice(-TALK_KEPT);
  const extended = extendClockForChat(room, now);
  return { ok: true, line, extended };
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

  if (endFilm(room, now)) changed = true;

  let happened = NOTHING_HAPPENED;
  const clock = clockOf(room), rang = !!clock && now >= clock.until;
  const passed = rang && clock.kind === 'turn' ? passOn(room, now) : NOTHING_HAPPENED;
  if (rang) changed = true;
  if (room.status === 'playing' && (timedOutSeats.length > 0 || rang)) {
    const res = tryFireReady(room, now);
    happened = res.fired ? { ...res.happened, events: [...passed.events, ...res.happened.events] } : passed;
  }

  syncSetupWait(room, now);
  if (room.setupWait) {
    if (!room.setupWait.warned && now >= room.setupWait.warnAt) {
      room.setupWait.warned = true;
      changed = true;
    }
    if (!room.setupWait.canSkipNotified && now >= room.setupWait.skipAt) {
      room.setupWait.canSkipNotified = true;
      changed = true;
    }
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
  if (room.film) return Math.min(next, room.film.until);
  if (room.setupWait) {
    if (!room.setupWait.warned) next = Math.min(next, room.setupWait.warnAt);
    else if (!room.setupWait.canSkipNotified) next = Math.min(next, room.setupWait.skipAt);
  }
  const clock = clockOf(room);
  return clock ? Math.min(next, clock.until) : next;
}

/** The board with every secret blanked out. It keeps its shape, so the same screens can draw it. */
export function sanitizeState(state: BState, mine: HeroId | null = null): PublicBoardState {
  const seen = new Set(state.seen), { chapter } = state, finds = chapter?.finds, matron = matronSeen(state), shown = new Set([...(state.ward?.known ?? []), matron?.at, matron?.next]);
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
    // The Matron's round is for the crew to learn. A device is sent the stops they know, and where the Matron is once that is enough to tell.
    ...(state.ward ? { ward: { ...state.ward, route: state.ward.route.map(at => shown.has(at) ? at : '') } } : {}),
    // Ring 3: hide unfound Fading Vaults and ALWAYS hide which vault currently holds the key.
    ...(state.archive ? { archive: { ...state.archive, vaults: state.archive.vaults.map(v => state.archive!.known.includes(v) ? v : '') as [string, string, string], keyAt: '' } } : {}),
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
): BAction[] {
  if (role !== 'player' || !playerId || room.status !== 'playing' || !room.state) return [];
  const all = [...legal(room.state), ...asideLegal(room.state)];
  return all.filter((action) => checkOwnership(room, playerId, action).ok);
}

export function buildSnapshotFor(
  room: RoomRecord,
  opts: { role: ClientRole; playerId: string | null; displayCount?: number; now?: number },
): RoomSnapshot {
  const now = opts.now ?? Date.now();
  const seat = opts.playerId ? findSeat(room, opts.playerId) : undefined;
  const phase = room.state?.phase;
  const readySet = new Set(
    phase === 'bargain' || phase === 'dawn' ? readySeatsForPhase(room, phase) : [],
  );
  const players: PublicPlayer[] = room.players.map((p) => ({
    seatId: p.seatId,
    nickname: p.nickname,
    hero: p.hero,
    connected: p.connected,
    isHost: p.isHost,
    ...(p.left && !p.connected ? { left: true } : {}),
    ...(room.idle?.includes(p.seatId) ? { idle: true } : {}),
    ...(room.away?.includes(p.seatId) ? { away: true } : {}),
    ...(readySet.has(p.seatId) ? { ready: true } : {}),
  }));
  const clock = clockOf(room);
  const cKey = clock ? clockKeyFor(room, clock.kind) : null;
  const extendedMs = cKey && room.chatExtend?.key === cKey ? room.chatExtend.extra : 0;
  const setupWait = setupWaitView(room, now);
  const returnNotice = seat ? (room.returnNotice?.[seat.seatId] ?? null) : null;

  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    seq: room.seq,
    maxPlayers: room.maxPlayers,
    roster: [...room.roster],
    players,
    ready: room.ready.map((r) => ({ key: r.key, action: r.action, seats: [...r.seats], needs: needsFor(room) })),
    clock:
      clock && {
        kind: clock.kind,
        left: Math.max(0, clock.until - now),
        seats: clock.seats,
        ...(extendedMs > 0 ? { extendedMs, extendCapMs: CHAT_CAP_MS } : {}),
      },
    setupWait,
    film: room.film ? { seats: watchers(room), big: room.film.big } : null,
    displayCount: opts.displayCount ?? 0,
    you: {
      role: opts.role,
      seatId: seat?.seatId ?? null,
      hero: seat?.hero ?? null,
      isHost: seat?.isHost ?? false,
      canPlay: seat && room.status === 'playing' ? heroesToPlay(room, seat) : [],
      lost: !!seat && isLost(room, seat),
      ...(returnNotice ? { returnNotice } : {}),
    },
    state: room.state ? sanitizeState(room.state, (opts.role === 'player' && seat?.hero as HeroId) || null) : null,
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
