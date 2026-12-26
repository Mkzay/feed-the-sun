import type { BAction, BEvent, BState, Chapter, Finds } from '../engine/board.ts';
import type { GiftId, GodId } from '../engine/types.ts';

/** 25 unambiguous characters: excludes 0/O, 1/I/L, 2/Z, 5/S, 8/B. */
export const ROOM_CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679';
export const ROOM_CODE_LENGTH = 5;

export const MAX_PRIVATE_NOTE_CHARS = 2000;
export const HEARTBEAT_INTERVAL_MS = 10_000;
export const HEARTBEAT_TIMEOUT_MS = 30_000;
export const LOBBY_EVICT_MS = 60_000;
export const ROOM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ROOMS_PER_DEVICE_PER_HOUR = 5;

export const READY_GATED_ACTION_TYPES = ['endRound', 'setOut', 'nextNight', 'finish', 'stop'] as const;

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
}

export type PublicFinds = Omit<Finds, 'spoon'> & {
  spoon: string | null;
  spoonHidden: boolean;
};

export type PublicChapter = Omit<Chapter, 'key' | 'finds'> & {
  finds?: PublicFinds;
};

/** Safe subset of BState sent to devices. Never contains seed, chapter.key, keys, unseen kinds, deck order, or future omens/offers. */
export type PublicBoardState = Omit<
  BState,
  'seed' | 'keys' | 'omens' | 'relicDeck' | 'offers' | 'chapter'
> & {
  chapter: PublicChapter | null;
  omensLeft: number;
  relicsLeft: number;
  tonightOffers: Record<GodId, GiftId>;
};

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
  displayCount: number;
  you: {
    role: ClientRole;
    seatId: string | null;
    hero: string | null;
    isHost: boolean;
  };
  state: PublicBoardState | null;
  yourActions: BAction[];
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
  | { type: 'leave' }
  | { type: 'private'; to: string; kind: string; payload: unknown }
  | { type: 'ping'; t?: number };

export type ServerMsg =
  | { type: 'welcome'; snapshot: RoomSnapshot; privateInbox: PrivateMessage[] }
  | { type: 'state'; snapshot: RoomSnapshot }
  | { type: 'events'; seq: number; events: BEvent[]; bySeatId: string | null }
  | { type: 'private'; message: PrivateMessage }
  | { type: 'error'; code: RoomErrorCode; message: string; seq?: number }
  | { type: 'pong'; t?: number };
