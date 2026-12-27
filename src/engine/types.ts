/** The rules engine knows nothing about screens, sound or input. It can move to any other engine unchanged in shape. */
export type FirstHero = 'R' | 'B' | 'L';
/** The Prism, the Warden, the Gambit (D, for their dice), the Surety (U), the Lull (Q, for quiet) and the Heir came later. The parked game only knows the first three. */
export type HeroId = FirstHero | 'P' | 'W' | 'D' | 'U' | 'Q' | 'H';
/** The three gods whose shrines are open on the first night. The parked game only knows these. */
export type FirstGod = 'V' | 'A' | 'I';
/** Maren (G, for her glass), Bram (K, for his keys), Tamsin, Oswin, Nora and Simeon. */
export type GodId = FirstGod | 'G' | 'K' | 'T' | 'O' | 'N' | 'S';
/** What the later gods take instead of a year. */
export type Price = 'shadow' | 'nerve' | 'luck' | 'word' | 'hour' | 'strength';
export type FirstRelic = 'S' | 'G' | 'P';
/** Keld's Cold Lens (E, for eye), Holst's Master Key, Orlo's Six-Sided Bone, Rell's Split Tally, Senn's Stopped Watch and Varr's Plumb-Crown came later. */
export type RelicId = FirstRelic | 'E' | 'K' | 'B' | 'T' | 'W' | 'C';
export type GiftId = GodId | `${GodId}2` | `${GodId}3`;
export type OmenId = 'slow' | 'restless' | 'dark' | 'tide' | 'singing' | 'jealous';
/** One night is the quick game. Three nights is the full one. */
export type Mode = 'one' | 'three';
/** 0 is the Godmarket, 1 to 3 are the terraces. */
export type Depth = 0 | 1 | 2 | 3;
export type Phase = 'bargain' | 'dive' | 'fight' | 'page' | 'pain' | 'choose' | 'dawn' | 'end';
export type Kind = 'plain' | 'quiet' | 'risky';

export interface Hero {
  hp: number; max: number; at: Depth; gems: number; relics: FirstRelic[]; debt: number; actions: number;
  /** `god` and `gift` last one night. `sold` is every price paid so far, in order: a year, or the crewmate who was forgotten. */
  enemy: boolean; god: FirstGod | null; gift: GiftId | null; sold: ('year' | FirstHero)[];
  /** Hits that will do nothing: from Ansel, and from the Ravener's own second rank. */
  shield: number; swallow: number;
  mask: boolean; stand: boolean; reread: boolean; devour: number; forgetMe: number; kindness: number; home: boolean; lost: boolean;
  /** Steps climbed on their path. */
  rank: number;
}

export interface Choosing { pool: number; credit: number; relics: FirstRelic[]; sold: FirstRelic[]; startPool: number; startRelics: FirstRelic[]; startDebt: Record<FirstHero, number>; startSun: number }
/** What the gods did at dawn, kept so the morning can be shown again after a reload. */
export interface Dawn { toll: FirstHero[]; taken: FirstHero[]; rose: FirstHero | null; sun: number }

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
  relicDeck: FirstRelic[];
  bargainIndex: number;
  left: boolean;
  breathUsed: boolean;
  gloveUsed: boolean;
  fight: { hero: FirstHero; target: FirstHero } | null;
  choosing: Choosing | null;
  dawn: Dawn | null;
  heroes: Record<FirstHero, Hero>;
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
  | { type: 'buy'; god: FirstGod; pay: 'memory'; forget: FirstHero }
  | { type: 'walkPast' }
  | { type: 'move'; hero: FirstHero; to: Depth }
  | { type: 'search'; hero: FirstHero; site: number }
  | { type: 'fight'; hero: FirstHero }
  | { type: 'forgetMe'; hero: FirstHero }
  | { type: 'glove'; hero: FirstHero }
  | { type: 'kindness'; hero: FirstHero }
  | { type: 'drag'; hero: FirstHero; friend: FirstHero }
  | { type: 'endRound' }
  | { type: 'sharedBreath' } | { type: 'neverFull' } | { type: 'takeWounds' }
  | { type: 'takePain'; from: FirstHero; wounds: 1 | 2 } | { type: 'skipPain' }
  | { type: 'restore'; hero: FirstHero }
  | { type: 'burn' } | { type: 'pay'; hero: FirstHero } | { type: 'sell'; relic: FirstRelic } | { type: 'resetChoice' } | { type: 'finish' }
  | { type: 'rise'; hero: FirstHero } | { type: 'nightfall' };

/** What just happened, in order. The screen, sound and log all play from this list. */
export type Event =
  | { type: 'bought'; hero: FirstHero; god: FirstGod; gift: GiftId; pay: 'year' | 'memory'; forget: FirstHero | null; owes: number }
  | { type: 'walkedPast'; hero: FirstHero }
  | { type: 'moved'; hero: FirstHero; from: Depth; to: Depth; fled: boolean }
  | { type: 'roll'; why: 'search' | 'fight' | 'sea'; value: number; bonus: number; need: number; hero: FirstHero | null; found?: 'enemy' | 'nothing' | 'glow' }
  | { type: 'reread'; hero: FirstHero }
  | { type: 'enemy'; hero: FirstHero; depth: Depth }
  | { type: 'nothing'; hero: FirstHero }
  | { type: 'gems'; hero: FirstHero; count: number; reason: 'found' | 'none-left' | 'hands-full' }
  | { type: 'relic'; hero: FirstHero; relic: FirstRelic }
  | { type: 'fightWon'; hero: FirstHero; ate: boolean }
  | { type: 'fightLost'; hero: FirstHero }
  | { type: 'devoured'; hero: FirstHero }
  | { type: 'strikes'; hero: FirstHero; depth: Depth }
  | { type: 'wound'; hero: FirstHero; count: number; cause: 'fight' | 'dark' | 'sea' | 'pain' }
  | { type: 'blocked'; hero: FirstHero; by: 'shield' | 'swallow' }
  | { type: 'fell'; hero: FirstHero }
  | { type: 'stood'; hero: FirstHero; hp: number }
  | { type: 'healed'; hero: FirstHero; count: number }
  | { type: 'slipped'; hero: FirstHero; how: 'forgetMe' | 'glove' | 'kindness' }
  | { type: 'dragged'; hero: FirstHero; friend: FirstHero; to: Depth }
  | { type: 'light'; hero: FirstHero; depth: Depth; free: boolean }
  | { type: 'dark'; depth: Depth }
  | { type: 'seaRises'; depth: Depth }
  | { type: 'seaWaits' }
  | { type: 'swept'; hero: FirstHero; to: Depth; dropped: boolean }
  | { type: 'maskWake'; hero: FirstHero }
  | { type: 'lost'; hero: FirstHero }
  | { type: 'abandoned' }
  | { type: 'round'; round: number }
  | { type: 'restored'; hero: FirstHero; what: 'year' | FirstHero }
  | { type: 'ebbEnds'; gems: number }
  | { type: 'burned' } | { type: 'paid'; hero: FirstHero } | { type: 'sold'; relic: FirstRelic }
  | { type: 'toll'; hero: FirstHero } | { type: 'taken'; hero: FirstHero } | { type: 'dawns'; sun: number } | { type: 'rose'; hero: FirstHero; rank: number } | { type: 'nightfall'; night: number }
  | { type: 'finished' };

/** `nights` counts the nights the city lived through. */
export interface Result { home: boolean; sun: boolean; debts: boolean; won: boolean; lost: FirstHero[]; owing: FirstHero[]; marks: number; nights: number }
