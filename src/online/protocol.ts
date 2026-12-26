import type { BAction, BEvent, BState, Chapter, Finds } from '../engine/board.ts';
import type { GiftId, GodId } from '../engine/types.ts';

/** 25 unambiguous characters: excludes 0/O, 1/I/L, 2/Z, 5/S, 8/B. */
export const ROOM_CODE_ALPHABET = 'ACDEFGHJKMNPQRTUVWXY34679';
export const ROOM_CODE_LENGTH = 5;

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
  | 'not_your_hero'
  | 'not_allowed'
  | 'stale_state'
  | 'bad_message'
  | 'not_seated'
  | 'hero_taken';

export interface PublicPlayer {
  seatId: string;
  nickname: string;
  hero: string;
  connected: boolean;
  isHost: boolean;
}

export type PublicFinds = Omit<Finds, 'spoon'> & {
  spoon: string | null;
  spoonHidden: boolean;
};

export type PublicChapter = Omit<Chapter, 'key' | 'finds'> & {
  finds?: PublicFinds;
};

/** Safe subset of BState sent to devices. Never contains seed, chapter.key, keys, deck order, or future omens/offers. */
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
  | { type: 'start'; seed?: number }
  | { type: 'move'; action: BAction; expectedSeq?: number }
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
