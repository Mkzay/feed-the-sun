import type { BAction, BEvent, BState } from '../engine/board.ts';
import type { PlanId } from '../engine/plans.ts';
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
/** Everybody plays at once. When the rest have used their moves, the crew waits this long for whoever is quiet, and then the round ends without them. */
export const QUIET_MS = 45_000;
/** A vote closes this long after the first voice. */
export const VOTE_MS = 45_000;
/** Setup wait (Market / dawn): warn slow players after this long once at least one player is ready. */
export const SETUP_WARN_MS = 60_000;
/** Setup wait: unlock keepWaiting / setOutWithout after this long. */
export const SETUP_SKIP_MS = 120_000;
/** keepWaiting extends skipAt by this much. */
export const SETUP_EXTEND_MS = 60_000;
/** Active chat cushion: sending a chat message boosts remaining clock time by this much. */
export const CHAT_EXTEND_MS = 25_000;
/** Floor for remaining clock time after a chat boost (subject to the per-round cap). */
export const CHAT_FLOOR_MS = 30_000;
/** Maximum cumulative extra time granted by chat per round/vote. */
export const CHAT_CAP_MS = 90_000;
/** Minimum interval between typing-triggered clock cushions per seat. */
export const TYPING_COOLDOWN_MS = 15_000;
/** The opening plays when a game starts and somebody has never seen it. Nobody is hurried while a friend watches, but never for longer than this. */
export const FILM_MS = 4 * 60_000;
/** Something said to the crew. */
export const MAX_SAY_CHARS = 300;
export const TALK_KEPT = 30;
/** Nobody can fill everyone's screen: this many lines in this long. */
export const TALK_BURST = 5;
export const TALK_BURST_MS = 10_000;
/** Quick calls: one press, and everybody knows. */
export const CALLS = { help: 'Help me', gate: 'Come to the gate', home: 'Let’s go back', wait: 'Wait for me', yes: 'Yes', no: 'No' } as const;
export type CallId = keyof typeof CALLS;
/** The longest message the room will read. */
export const MAX_MESSAGE_CHARS = 6000;
export const LOBBY_EVICT_MS = 60_000;
export const ROOM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ROOMS_PER_DEVICE_PER_HOUR = 5;
/** A whole household, or a school, can share one internet address. */
export const MAX_ROOMS_PER_ADDRESS_PER_HOUR = 20;

export const READY_GATED_ACTION_TYPES = ['setOut', 'nextNight', 'stop'] as const;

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
  /** They said goodbye, and did not just lose the connection. They can still come back. */
  left?: boolean;
  /** They have not moved for a while, so nobody waits for them. */
  idle?: boolean;
  /** The crew set out without them; their hero is shielded from the dark until they return. */
  away?: boolean;
  /** In Market/dawn: true once this player has chosen / readied up. */
  ready?: boolean;
}

/** Server-driven wait status when at least 1 connected player is ready in bargain/dawn and others are not. */
export interface SetupWait {
  phase: 'bargain' | 'dawn';
  /** Connected seat IDs that have already readied up. */
  readySeats: string[];
  /** Connected non-away seat IDs we are still waiting on. */
  waitingSeats: string[];
  /** Epoch ms when the wait started. */
  waitStartedAt: number;
  /** Epoch ms when slow players receive the 60s warning. */
  warnAt: number;
  /** Epoch ms when ready players unlock keepWaiting / setOutWithout. */
  skipAt: number;
  /** Milliseconds remaining until warnAt when snapshot was built. */
  warnIn: number;
  /** Milliseconds remaining until skipAt when snapshot was built. */
  skipIn: number;
  /** True once the 60s warning threshold has been reached. */
  warned: boolean;
  /** True once the 120s skip threshold has been reached. */
  canSkip: boolean;
  /** Warning text for slow player(s) once warned. */
  warningText?: string;
}

/** What everybody is waiting for, and how long it will wait. */
export interface Clock {
  kind: 'turn' | 'vote';
  /** Milliseconds left when this was sent, so a phone with the wrong time still counts right. */
  left: number;
  /** Who it is waiting for. */
  seats: string[];
  /** Cumulative extra ms added by chat/typing in this round or vote. */
  extendedMs?: number;
  /** Maximum extra ms allowed by chat/typing in this round or vote. */
  extendCapMs?: number;
}

export interface TalkLine {
  id: number;
  seatId: string;
  nickname: string;
  hero: string;
  call?: CallId;
  text: string;
}

export interface ReadyVote {
  key: string;
  action: BAction;
  seats: string[];
  /** Everyone it is waiting for, whether or not they have said yes. */
  needs?: string[];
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
  clock?: Clock | null;
  setupWait?: SetupWait | null;
  /** The opening is playing: who is still watching, and whether it is on the big screen instead of their own. */
  film?: { seats: string[]; big: boolean } | null;
  displayCount: number;
  you: {
    role: ClientRole;
    seatId: string | null;
    hero: string | null;
    isHost: boolean;
    /** Heroes you could play instead, while everyone is in the Market. */
    canPlay: HeroId[];
    /** Your hero was lost, and you have not chosen another. */
    lost: boolean;
    /** Friendly return notice when an away player comes back after the crew went ahead. */
    returnNotice?: string | null;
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
      /** True when the opening has never played on this device. */
      fresh?: boolean;
    }
  | { type: 'start' }
  /** The opening is over, or skipped, on this device. */
  | { type: 'seen' }
  | { type: 'move'; action: BAction; expectedSeq?: number }
  | { type: 'unready'; key?: string }
  /** In the lobby: choose a hero or a name. In the Market: play another hero. */
  | { type: 'seat'; hero?: string; nickname?: string }
  /** Still thinking: the clock starts again. */
  | { type: 'more' }
  /** Setup wait: ready player extends skipAt by +60s and clears stale skip prompt. */
  | { type: 'keepWaiting' }
  /** Setup wait: ready player marks unready player(s) away, locks in ready gate choice, and starts the night. */
  | { type: 'setOutWithout' }
  /** Lightweight typing signal to cushion the active round/vote countdown. */
  | { type: 'typing' }
  /** Dismisses the player's returnNotice after they've seen it. */
  | { type: 'clearNotice' }
  /** A vote for how to spend what came home. */
  | { type: 'plan'; plan: PlanId }
  | { type: 'say'; text?: string; call?: CallId }
  | { type: 'leave' }
  | { type: 'private'; to: string; kind: string; payload: unknown };

export type ServerMsg =
  | { type: 'welcome'; snapshot: RoomSnapshot; privateInbox: PrivateMessage[]; talk?: TalkLine[] }
  /** `happened` is the move that led here, when there was one. */
  | { type: 'state'; snapshot: RoomSnapshot; happened?: Happened }
  | { type: 'private'; message: PrivateMessage }
  | { type: 'talk'; line: TalkLine }
  | { type: 'error'; code: RoomErrorCode; message: string; seq?: number };
