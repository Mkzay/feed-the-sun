import { legal, newBoard, play, type BAction, type BEvent, type BState } from '../../src/engine/board.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { GiftId, GodId, HeroId } from '../../src/engine/types.ts';
import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  type ClientRole,
  type PrivateMessage,
  type PublicBoardState,
  type PublicChapter,
  type PublicPlayer,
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
}

export interface RoomRecord {
  code: string;
  mode: RoomMode;
  status: RoomStatus;
  seq: number;
  maxPlayers: number;
  roster: string[];
  players: SeatRecord[];
  state: BState | null;
  createdAt: number;
  nextSeatNum: number;
  nextMsgNum: number;
}

export type LogicError = { ok: false; code: RoomErrorCode; message: string };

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
}): RoomRecord {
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
    state: null,
    createdAt: Date.now(),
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

export function joinRoomSeat(
  room: RoomRecord,
  opts: { playerId: string; nickname?: string; role: ClientRole; preferredHero?: string },
):
  | { ok: true; role: ClientRole; seat: SeatRecord | null; reconnected: boolean }
  | LogicError {
  if (opts.role === 'display') {
    return { ok: true, role: 'display', seat: null, reconnected: false };
  }

  // Reconnect existing player straight back to their exact same hero
  const existing = findSeat(room, opts.playerId);
  if (existing) {
    existing.connected = true;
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
  };
  room.players.push(seat);
  return { ok: true, role: 'player', seat, reconnected: false };
}

export function disconnectSeat(room: RoomRecord, playerId: string): boolean {
  const seat = findSeat(room, playerId);
  if (!seat || !seat.connected) return false;
  seat.connected = false;
  return true;
}

export function leaveRoomSeat(room: RoomRecord, playerId: string): boolean {
  const idx = room.players.findIndex((p) => p.playerId === playerId);
  if (idx === -1) return false;
  if (room.status === 'lobby') {
    const [removed] = room.players.splice(idx, 1);
    if (removed.isHost && room.players.length > 0) {
      room.players[0].isHost = true;
    }
    return true;
  }
  // During a game, keep the hero in the crew so others can finish without losing the seat.
  room.players[idx].connected = false;
  return true;
}

export function startRoomGame(
  room: RoomRecord,
  opts: { playerId: string; isDisplay: boolean; seed?: number },
): { ok: true; state: BState } | LogicError {
  if (room.status !== 'lobby') {
    return { ok: false, code: 'already_started', message: 'This game has already started.' };
  }
  if (room.players.length < 1) {
    return { ok: false, code: 'not_allowed', message: 'At least one player must join first.' };
  }
  if (!opts.isDisplay && !findSeat(room, opts.playerId)) {
    return { ok: false, code: 'not_seated', message: 'Join the room before starting.' };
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
  room.seq++;
  return { ok: true, state: room.state };
}

function sameAction(a: BAction, b: BAction): boolean {
  if (a.type !== b.type) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keysX = Object.keys(x);
  if (keysX.length !== Object.keys(y).length) return false;
  return keysX.every((k) => x[k] === y[k]);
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
  opts: { playerId: string; action: BAction; expectedSeq?: number },
): { ok: true; events: BEvent[]; bySeatId: string | null } | LogicError {
  if (room.status !== 'playing' || !room.state) {
    return { ok: false, code: 'not_started', message: 'The game has not started yet.' };
  }
  if (!opts.action || typeof opts.action !== 'object' || typeof opts.action.type !== 'string') {
    return { ok: false, code: 'bad_message', message: 'Malformed move.' };
  }

  const own = checkOwnership(room, opts.playerId, opts.action);
  if (!own.ok) return own;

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

  const { state: next, events } = play(room.state, opts.action);
  room.state = next;
  room.seq++;
  if (next.phase === 'end') {
    room.status = 'ended';
  }
  const seat = findSeat(room, opts.playerId);
  return { ok: true, events, bySeatId: seat?.seatId ?? null };
}

export function sanitizeState(state: BState): PublicBoardState {
  const { seed: _seed, keys: _keys, omens, relicDeck, offers, chapter, ...rest } = state;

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

  const tonightOffers = {} as Record<GodId, GiftId>;
  for (const g of Object.keys(offers) as GodId[]) {
    const list = offers[g];
    tonightOffers[g] = list[state.night - 1] ?? list[0];
  }

  return {
    ...rest,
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
  opts: { fromPlayerId: string; toSeatId: string; kind: string; payload: unknown },
): { ok: true; recipientPlayerId: string; message: PrivateMessage } | LogicError {
  const sender = findSeat(room, opts.fromPlayerId);
  if (!sender) {
    return { ok: false, code: 'not_seated', message: 'Join the room before sending messages.' };
  }
  const recipient = room.players.find((p) => p.seatId === opts.toSeatId);
  if (!recipient) {
    return { ok: false, code: 'bad_message', message: 'That player is not in this room.' };
  }
  const kind = typeof opts.kind === 'string' && opts.kind.trim() ? opts.kind.trim().slice(0, 32) : 'note';
  const message: PrivateMessage = {
    id: `m${room.nextMsgNum++}`,
    fromSeatId: sender.seatId,
    fromNickname: sender.nickname,
    kind,
    payload: opts.payload,
    ts: Date.now(),
  };
  return { ok: true, recipientPlayerId: recipient.playerId, message };
}
