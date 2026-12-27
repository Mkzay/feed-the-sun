import type { BAction, BEvent, BState } from '../engine/board.ts';
import type { HeroId } from '../engine/types.ts';

/** 25 unambiguous characters: excludes 0/O, 1/I/L, 2/Z, 5/S, 8/B. */
export const ROOM_CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679';
export const ROOM_CODE_LENGTH = 5;

export const MAX_PRIVATE_NOTE_CHARS = 2000;
export const HEARTBEAT_INTERVAL_MS = 10_000;
export const HEARTBEAT_TIMEOUT_MS = 30_000;
/** Sent and answered as plain words, so Cloudflare can answer without waking the room. */
export const PING = 'ping';
export const PONG = 'pong';
/** After this long without a move, somebody else may pick up the lantern. */
export const LANTERN_IDLE_MS = 45_000;
/** The longest message the room will read. */
export const MAX_MESSAGE_CHARS = 6000;
export const LOBBY_EVICT_MS = 60_000;
export const ROOM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ROOMS_PER_DEVICE_PER_HOUR = 5;
/** A whole household, or a school, can share one internet address. */
export const MAX_ROOMS_PER_ADDRESS_PER_HOUR = 20;

export const READY_GATED_ACTION_TYPES = ['endRound', 'setOut', 'nextNight', 'backOut', 'finish', 'stop'] as const;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[\s\-_]+/g, '').trim();
}

export function isValidRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < code.length; i++) {
    if (!ROOM_CODE_ALPHABET.includes(code[i])) return false;
  }
  return true;
}

export type RoomMode = 'table' | 'remote';
export type ClientRole = 'player' | 'display';
export type RoomStatus = 'lobby' | 'playing' | 'ended';

export type RoomErrorCode =
  | 'room_not_found'
  | 'room_full'
  | 'already_started'
  | 'not_started'
  | 'not_host'
  | 'not_your_hero'
  | 'not_allowed'
  | 'stale_state'
  | 'bad_message'
  | 'not_seated'
  | 'hero_taken'
  | 'message_too_long'
  | 'rate_limited';

export interface PublicPlayer {
  seatId: string;
  nickname: string;
  hero: string;
  connected: boolean;
  isHost: boolean;
}

export interface ReadyVote {
  key: string;
  action: BAction;
  seats: string[];
  /** Everyone it is waiting for, whether or not they have said yes. */
  needs?: string[];
}

/** Only the hero holding the lantern can act. `seatId` is the player moving them, who may be helping out a friend who is away. */
export interface Lantern {
  hero: HeroId;
  seatId: string;
  at: number;
}

/** What devices are sent: the same shape the game uses alone, with every secret blanked out. The seed is 0, and the key's place, the gate keys, coming omens, the order of the relics, tomorrow's gifts, the tables with relics on them, the traps in the streets, the shut roads nobody has found and unseen places are empty. */
export type PublicBoardState = BState;

export interface PrivateMessage {
  id: string;
  fromSeatId: string | null;
  fromNickname: string;
  kind: string;
  payload: unknown;
  ts: number;
}

export interface RoomSnapshot {
  code: string;
  mode: RoomMode;
  status: RoomStatus;
  seq: number;
  maxPlayers: number;
  roster: string[];
  players: PublicPlayer[];
  ready: ReadyVote[];
  lantern: Lantern | null;
  displayCount: number;
  you: {
    role: ClientRole;
    seatId: string | null;
    hero: string | null;
    isHost: boolean;
    /** Heroes you could pick the lantern up for now: your own, or one whose player is away. */
    canTake: HeroId[];
    /** Heroes you could play instead, while everyone is in the Market. */
    canPlay: HeroId[];
    /** Your hero was lost, and you have not chosen another. */
    lost: boolean;
  };
  state: PublicBoardState | null;
  yourActions: BAction[];
}

export interface Happened {
  action: BAction | null;
  events: BEvent[];
  bySeatId: string | null;
}

export type ClientMsg =
  | {
      type: 'hello';
      token: string;
      role: ClientRole;
      nickname?: string;
      hero?: string;
    }
  | { type: 'start' }
  | { type: 'move'; action: BAction; expectedSeq?: number }
  | { type: 'unready'; key?: string }
  /** In the lobby: choose a hero or a name. In the Market: play another hero. */
  | { type: 'seat'; hero?: string; nickname?: string }
  | { type: 'lantern'; do: 'take'; hero: HeroId }
  | { type: 'lantern'; do: 'pass'; hero: HeroId }
  | { type: 'lantern'; do: 'free' }
  | { type: 'leave' }
  | { type: 'private'; to: string; kind: string; payload: unknown };

export type ServerMsg =
  | { type: 'welcome'; snapshot: RoomSnapshot; privateInbox: PrivateMessage[] }
  /** `happened` is the move that led here, when there was one. */
  | { type: 'state'; snapshot: RoomSnapshot; happened?: Happened }
  | { type: 'private'; message: PrivateMessage }
  | { type: 'error'; code: RoomErrorCode; message: string; seq?: number };
