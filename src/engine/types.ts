/** The rules engine knows nothing about screens, sound or input. It can move to any other engine unchanged in shape. */
export type HeroId = 'R' | 'B' | 'L';
/** The three gods whose shrines are open on the first night. The parked game only knows these. */
export type FirstGod = 'V' | 'A' | 'I';
/** Maren (G, for her glass), Bram (K, for his keys), Tamsin, Oswin, Nora and Simeon. */
export type GodId = FirstGod | 'G' | 'K' | 'T' | 'O' | 'N' | 'S';
/** What the later gods take instead of a year. */
export type Price = 'shadow' | 'nerve' | 'luck' | 'word' | 'hour' | 'strength';
export type RelicId = 'S' | 'G' | 'P';
export type GiftId = GodId | `${GodId}2` | `${GodId}3`;
export type OmenId = 'slow' | 'restless' | 'dark' | 'tide' | 'singing' | 'jealous';
/** One night is the quick game. Three nights is the full one. */
export type Mode = 'one' | 'three';
/** 0 is the Godmarket, 1 to 3 are the terraces. */
export type Depth = 0 | 1 | 2 | 3;
export type Phase = 'bargain' | 'dive' | 'fight' | 'page' | 'pain' | 'choose' | 'dawn' | 'end';
export type Kind = 'plain' | 'quiet' | 'risky';

export interface Hero {
  hp: number; max: number; at: Depth; gems: number; relics: RelicId[]; debt: number; actions: number;
  /** `god` and `gift` last one night. `sold` is every price paid so far, in order: a year, or the crewmate who was forgotten. */
  enemy: boolean; god: FirstGod | null; gift: GiftId | null; sold: ('year' | HeroId)[];
  /** Hits that will do nothing: from Ansel, and from the Ravener's own second rank. */
  shield: number; swallow: number;
  mask: boolean; stand: boolean; reread: boolean; devour: number; forgetMe: number; kindness: number; home: boolean; lost: boolean;
  /** Steps climbed on their path. */
  rank: number;
}

export interface Choosing { pool: number; credit: number; relics: RelicId[]; sold: RelicId[]; startPool: number; startRelics: RelicId[]; startDebt: Record<HeroId, number>; startSun: number }
/** What the gods did at dawn, kept so the morning can be shown again after a reload. */
export interface Dawn { toll: HeroId[]; taken: HeroId[]; rose: HeroId | null; sun: number }

export interface State {
  version: 1;
  mode: Mode;
  night: number;
  seed: number;
  phase: Phase;
  round: number;
  sun: number;
  /** The deepest terrace still above water. */
  edge: Depth;
  /** Gems left on each terrace. -1 means endless. */
  gems: [number, number, number, number];
  relicDeck: RelicId[];
  bargainIndex: number;
  left: boolean;
  breathUsed: boolean;
  gloveUsed: boolean;
  fight: { hero: HeroId; target: HeroId } | null;
  choosing: Choosing | null;
  dawn: Dawn | null;
  heroes: Record<HeroId, Hero>;
  /** Places already searched, as "depth:site". They look different on the map. */
  searched: string[];
  /** Places that have already paid, in the same form. Nothing is left there. */
  empty: string[];
  /** Which places are quiet or risky tonight. */
  sites: Kind[][];
  /** What bends the rules tonight, and what is still to come. */
  omen: OmenId | null; omens: OmenId[];
  /** What each god sells tonight, and on the nights after. */
  offers: Record<FirstGod, GiftId[]>;
  /** For the ending: gems burned for the city, and gems paid to the gods. */
  tally: { fed: number; paid: number };
}

export type Action =
  | { type: 'buy'; god: FirstGod; pay: 'year' }
  | { type: 'buy'; god: FirstGod; pay: 'memory'; forget: HeroId }
  | { type: 'walkPast' }
  | { type: 'move'; hero: HeroId; to: Depth }
  | { type: 'search'; hero: HeroId; site: number }
  | { type: 'fight'; hero: HeroId }
  | { type: 'forgetMe'; hero: HeroId }
  | { type: 'glove'; hero: HeroId }
  | { type: 'kindness'; hero: HeroId }
  | { type: 'drag'; hero: HeroId; friend: HeroId }
  | { type: 'endRound' }
  | { type: 'sharedBreath' } | { type: 'neverFull' } | { type: 'takeWounds' }
  | { type: 'takePain'; from: HeroId; wounds: 1 | 2 } | { type: 'skipPain' }
  | { type: 'restore'; hero: HeroId }
  | { type: 'burn' } | { type: 'pay'; hero: HeroId } | { type: 'sell'; relic: RelicId } | { type: 'resetChoice' } | { type: 'finish' }
  | { type: 'rise'; hero: HeroId } | { type: 'nightfall' };

/** What just happened, in order. The screen, sound and log all play from this list. */
export type Event =
  | { type: 'bought'; hero: HeroId; god: FirstGod; gift: GiftId; pay: 'year' | 'memory'; forget: HeroId | null; owes: number }
  | { type: 'walkedPast'; hero: HeroId }
  | { type: 'moved'; hero: HeroId; from: Depth; to: Depth; fled: boolean }
  | { type: 'roll'; why: 'search' | 'fight' | 'sea'; value: number; bonus: number; need: number; hero: HeroId | null; found?: 'enemy' | 'nothing' | 'glow' }
  | { type: 'reread'; hero: HeroId }
  | { type: 'enemy'; hero: HeroId; depth: Depth }
  | { type: 'nothing'; hero: HeroId }
  | { type: 'gems'; hero: HeroId; count: number; reason: 'found' | 'none-left' | 'hands-full' }
  | { type: 'relic'; hero: HeroId; relic: RelicId }
  | { type: 'fightWon'; hero: HeroId; ate: boolean }
  | { type: 'fightLost'; hero: HeroId }
  | { type: 'devoured'; hero: HeroId }
  | { type: 'strikes'; hero: HeroId; depth: Depth }
  | { type: 'wound'; hero: HeroId; count: number; cause: 'fight' | 'dark' | 'sea' | 'pain' }
  | { type: 'blocked'; hero: HeroId; by: 'shield' | 'swallow' }
  | { type: 'fell'; hero: HeroId }
  | { type: 'stood'; hero: HeroId; hp: number }
  | { type: 'healed'; hero: HeroId; count: number }
  | { type: 'slipped'; hero: HeroId; how: 'forgetMe' | 'glove' | 'kindness' }
  | { type: 'dragged'; hero: HeroId; friend: HeroId; to: Depth }
  | { type: 'light'; hero: HeroId; depth: Depth; free: boolean }
  | { type: 'dark'; depth: Depth }
  | { type: 'seaRises'; depth: Depth }
  | { type: 'seaWaits' }
  | { type: 'swept'; hero: HeroId; to: Depth; dropped: boolean }
  | { type: 'maskWake'; hero: HeroId }
  | { type: 'lost'; hero: HeroId }
  | { type: 'abandoned' }
  | { type: 'round'; round: number }
  | { type: 'restored'; hero: HeroId; what: 'year' | HeroId }
  | { type: 'ebbEnds'; gems: number }
  | { type: 'burned' } | { type: 'paid'; hero: HeroId } | { type: 'sold'; relic: RelicId }
  | { type: 'toll'; hero: HeroId } | { type: 'taken'; hero: HeroId } | { type: 'dawns'; sun: number } | { type: 'rose'; hero: HeroId; rank: number } | { type: 'nightfall'; night: number }
  | { type: 'finished' };

/** `nights` counts the nights the city lived through. */
export interface Result { home: boolean; sun: boolean; debts: boolean; won: boolean; lost: HeroId[]; owing: HeroId[]; marks: number; nights: number }
