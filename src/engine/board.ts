import { MARKET, NEXT, WAYS, WAY_IDS, inRing, inward, nextTo, pathTo, reach, ringOf, steps, type Ring, type WayId } from './board-map.ts';
import { CALLS, CLUES, ERRANDS, GUESTS, HIDING, RESCUES, TABLES, TRAILS, TURNED } from './clues.ts';
import { d6, shuffle } from './engine.ts';
import { ALL_GODS, GODS, HEROES, LONG, RELIC, RULES, STOCK } from './rules.ts';
import type { FirstGod, GiftId, GodId, HeroId, Kind, OmenId, Price, RelicId } from './types.ts';

/** The game: one to three heroes, walking from place to place, for as many nights as it takes to open a ring's gate. Every number is here.
 *  "The sea" in this code is the sea of darkness around the city. It is not water. */
export interface Size { actions: number; carry: number; /** Gems for a bright sun on the first night, and how many more each night after. */ burns: number; grows: number; gems: [number, number, number, number]; /** How much better a lone hero hides: taken off the rolls that wake an enemy. */ hush: number; /** How much harder an enemy is to beat for a crew. */ tough: number }
export const BOARD = {
  /** How far one action walks, and how far with a fallen friend on your back. */
  stride: 2, burden: 1,
  /** What each friend standing with you adds to a fight roll. */
  help: 2,
  /** Teamwork. How far away a hero can call an enemy from, how much a guard takes off a hit, what an enemy caught off balance adds to a friend's roll, and how much safer a search is with a friend close by. Each hero is best at one of them. */
  team: { call: 3, callFar: 6, guard: 1, guardBest: 2, off: 1, offBest: 2, watch: 1 },
  /** An awake enemy follows a hero who is this close, and moves this many places a round. */
  hunts: 3, pace: 2,
  /** This or less wakes an enemy, this or more finds gems, and how many more than the ring's number. */
  site: { quiet: { enemy: 0, gems: 3, extra: 0 }, plain: { enemy: 2, gems: 4, extra: 0 }, risky: { enemy: 3, gems: 4, extra: 1 } } as Record<Kind, { enemy: number; gems: number; extra: number }>,
  /** What a beaten enemy was carrying. */
  prize: 2,
  /** What an awake enemy does to a hero beside it when the round ends, and what a night without light does. */
  strikes: [0, 1, 2, 3], dark: 2,
  seaRisesAt: 12,
  /** The night is over the third time the dark comes in, whether it took a ring or was stopped by the light. */
  rises: 3,
  nights: 3,
  /** Rings 1 and 2 set three tasks each. This many open the gate outwards. All three make the whole crew stronger for the rest of the night. */
  tasks: { set: 3, open: 2, strength: 1, searches: 4, gem: 1 },
  /** Places where a hero can rest once, and what it heals. */
  rests: [0, 3, 1, 0], rest: 2,
  /** Quiet and risky places on each ring. The rest are plain. They move every game. */
  quiet: [0, 6, 1, 1], risky: [0, 7, 1, 1],
  size: {
    1: { actions: 4, carry: 11, burns: 7, grows: 1, gems: [0, 7, 6, -1], hush: 1, tough: 0 },
    2: { actions: 3, carry: 8, burns: 7, grows: 1, gems: [0, 8, 7, -1], hush: 0, tough: 1 },
    3: { actions: 2, carry: 7, burns: 8, grows: 1, gems: [0, 10, 8, -1], hush: 0, tough: 1 },
  } as Record<number, Size>,
};
/** A ring told as a chapter: clues, a hidden key, a boss at the gate, and a gate that then stays open for good. Only Ring 1 has one so far. */
export const CHAPTER = {
  /** Every so many places searched in a night, there is a clue, whatever the dice say. The dark leaves only so many behind each night, and nobody knows what to look for until they have enough of them. */
  clueEvery: 4, perNight: 2, enough: 3,
  /** How much of what is left a clue should leave standing. A new game hides the key at least this far from the last one. */
  keeps: .6, apart: 3,
  /** Where the boss waits. */
  gate: '1:1',
  /** For one, two and three heroes: the roll that lands a hit, how many hits it takes, and what the boss does to one hero beside it when the round ends. */
  boss: { 1: { need: 4, hits: 5, strike: 2 }, 2: { need: 6, hits: 9, strike: 2 }, 3: { need: 6, hits: 26, strike: 2 } } as Record<number, { need: number; hits: number; strike: number }>,
  gems: { 1: 9, 2: 10, 3: 12 } as Record<number, number>,
  /** New debt each night. The sun asks for this many gems more once the crew has spent this many nights in a ring. */
  debt: 1, patience: 3, hunger: 1,
  /** The two enemies that never move. How close a hero has to be for one to take a gem, and for the other to cost them an action. */
  guest: 2, turned: 1,
  /** How much of the boss's line has gone home when somebody steps out of it, and when it asks for something to eat. */
  steps: 1 / 3, asks: 2 / 3,
  /** Small jobs on offer each night, and what they pay. */
  jobs: 2, hush: 1, thanks: 2, rescue: 2, trail: 2, help: 2,
};
/** The kinds of enemy in Ring 1. The Unnamed follows and hits. The other two never move: the Hollow Guest takes gems, and the Turned Away slows people down. */
export type Foe = 'unnamed' | 'guest' | 'turned';
/** `key` is where it is hidden, and is never shown. `hunted` holds every place searched for it since the crew knew what to look for. `given` is tonight's clues, and `landed` is tonight's hits on the boss. */
export interface Chapter { key: string; hunted: string[]; clues: { id: string; at: string }[]; found: boolean; given: number; landed: number; /** The night the gate was opened. */ opened: number | null; /** The first night in this ring, and how much hungrier the sun was by then. */ since: number; hunger: number; /** Heroes who have a step on their path to take. */ owed: HeroId[]; /** Missing in games saved before there was anything to find. */ finds?: Finds; /** Last night's small jobs, so tonight's are different. */ last?: TaskId[]; /** Where nobody came. They are Turned Away now. */ alone?: string[]; /** Missing in games saved before there was a chest. */ chest?: Chest }
/** The people who never left Ring 1, and where each can be found. */
export type PersonId = 'lamplighter' | 'baker' | 'porter';
export const PEOPLE: Record<PersonId, string> = { lamplighter: '1:4', baker: '1:26', porter: '1:8' };
/** What Ring 1 hides besides gems and clues. `spoon` is the table the Famine Spoon lies on, or null when somebody has it or it is gone. It is never shown until it is `known`. `ways` are the shortcuts open for good. `person` is who is out tonight, `done` is whether they have made their trade, and `sent` is what the Porter has taken home. */
export interface Finds { spoon: string | null; known: ('spoon' | WayId)[]; ways: WayId[]; person: PersonId | null; done: boolean; sent: number }
/** The crew's gems at home, and what the gods sell for gems. `mood` is the god who is cheaper tonight, and `sold` is who has sold a favour already. */
export interface Chest { gems: number; mood: GodId | null; sold: GodId[] }
/** How much the chest holds, what a favour costs, how much a good mood takes off, what buying back costs, and the extra health after a bright sun. Ansel gives back years, and Ilien gives back everything that was remembered. */
export const DEALS = { chest: 6, favour: 3, mood: 1, /** A favour costs this much more once somebody has bought from that god's rival. */ rival: 1, /** What Simeon's favour lets a hero carry, and how many extra actions Nora's gives. */ carry: 2, spare: 1, /** How many places Maren's favour shows, and how far from the city they can be. */ shows: 3, close: 3, back: 6, shard: 6, meal: 2, fight: 1, shield: 1, actions: 1 };
/** What a god can give back to a hero: a year, their own past, or the memory of a friend. */
export type Regain = 'year' | 'past' | Price | HeroId;
/** What the later gods take instead of a year. All of these stay sold until they are bought back, except Oswin's: a word is only more debt. */
export const PRICE: Partial<Record<GodId, Price>> = { G: 'shadow', K: 'nerve', T: 'luck', O: 'word', N: 'hour', S: 'strength' };
export const COST = { word: 2, nerve: 1, hour: 1, strength: 1, shadow: 1 };
/** Gods who can't stand each other. Nora hates nobody. */
export const RIVAL: Partial<Record<GodId, GodId>> = { V: 'A', A: 'V', G: 'I', I: 'G', K: 'T', T: 'K', O: 'S', S: 'O' };
/** Something a hero sold can also be the memory of a friend. */
export const isFriend = (p: string): p is HeroId => (HEROES as string[]).includes(p);
/** What a find gives and costs. A loaf heals, or answers the boss for everyone and sends one more of them home. The Porter carries this many gems at most, and keeps one. */
export const FINDS = { spoon: 1, loaf: { cost: 1, heals: 2, hits: 1 }, porter: { most: 4, keeps: 1 } };
/** What friends can keep from each other. Only in shared games, and only until the chapter ends: then everybody sees everything.
 *  Gems kept back in a night, the debt for breaking a god's word, and the first night a god whispers. */
export const HIDE = { keep: 2, broken: 2, from: 2, health: 1 };
/** One small goal for each hero, for the length of a chapter. Some of them help the crew, so nobody can be sure what a friend is up to. The number is how much of it is enough. */
export const AIMS = { hunter: 5, finder: 3, digger: 4, giver: 5, burner: 4, early: 3, loner: 6, final: 1, proud: 1, rich: 3, clear: 1 } as const;
export type AimId = keyof typeof AIMS;
/** What a god asks for in secret. It always costs the crew a little, and never a person: keep gems back, stand still while others work, or be the last one home. */
export type AskId = 'keep' | 'idle' | 'last';
/** What each god asks for, and the gift they pay with. None of these gifts shows until it is used. */
export const WHISPERS: Record<FirstGod, { ask: AskId; gift: GiftId }> = { V: { ask: 'keep', gift: 'V' }, A: { ask: 'idle', gift: 'A2' }, I: { ask: 'last', gift: 'I' } };
export const ASKS: Record<AskId, number> = { keep: 2, idle: 2, last: 1 };
export interface Deal { god: FirstGod; ask: AskId; gift: GiftId; night: number; said: boolean | null; done: boolean }
/** `keep` is how many gems this hero means to keep back tonight. `pocket` is what they have kept, and `kept` is all they ever kept. */
export interface Hidden { aim: AimId; have: number; won: boolean; keep: number; pocket: number; kept: number; deals: Deal[] }
/** Three moves with a price. Digging again where you just found gems wakes something more easily, and what it wakes carries nothing. Listening to an enemy costs actions but no risk, and counts as places searched towards the next clue. A gem, once a round, is worth one more action or a harder hit. */
export const MOVES = { dig: { wakes: 1, gems: 4 }, listen: { cost: 2, places: 2 }, gem: { hit: 2, act: 1 } };
/** What the gods' later gifts do, and what each step on a hero's path does. */
export const GIFT = { carry: 3, find: 1, prize: 2, heals: 1, hush: 1, actions: 1, /** Bram's shut door */ latch: 2, /** Tamsin's tailwind */ stride: 1, /** Oswin pays one debt a win, adds gems to a good bag, or sends some home */ debt: 1, bag: 3, adds: 2, post: 3, /** Nora's second chances, and her spare hour */ again: 2, spare: 2, /** Simeon's crown, his back and his heart */ crown: 1, back: 2, brawn: 3 };
export const RANK = { steps: 2, /** Old Appetite */ devour: 2, devourMax: 4, /** Swallow the Wound */ swallow: 2, /** Last Kindness: how often in a night */ kindness: 1, /** Wide Shoulders */ health: 2, /** Light Fingers */ forgetMe: 3, /** Borrowed Past */ fight: 2 };
/** The numbers an omen may bend for one night. `burns` is gems on top of what the sun already asks for. */
export interface Law { darkAt: number; burns: number; prize: number; plain: number; light: number; gems: [number, number]; relic: [ring2: number, ring3: number]; pace: number; debt: number; years: boolean }
const LAW: Law = { darkAt: BOARD.seaRisesAt, burns: 0, prize: BOARD.prize, plain: BOARD.site.plain.enemy, light: 1, gems: [0, 0], relic: [7, 6], pace: BOARD.pace, debt: RULES.debt, years: true };
/** Every omen gives something and takes something. None of them may touch the promise that a lit ring is safe. */
export const OMENS: Record<OmenId, Partial<Law>> = {
  slow: { darkAt: 13, burns: 1 }, restless: { prize: 3, plain: 3 }, dark: { gems: [4, 0], light: 2 }, tide: { gems: [3, 3], prize: 1 }, singing: { relic: [6, 5], pace: 3 }, jealous: { debt: 1, years: false, burns: 1 },
};
export const law = (s: { omen: OmenId | null; chapter?: Chapter | null }): Law => { const x = { ...LAW, ...(s.omen ? OMENS[s.omen] : {}) }; if (s.chapter) x.debt = Math.max(0, x.debt - LAW.debt + CHAPTER.debt); return x; };
/** How bright the sun is tonight. The number is the farthest ring it lights. A lit ring needs no gems for light, and the dark can't take it.
 *  No sun can ever light more than four rings. Blazing needs the stronger gems of rings that are not on the map yet. */
export type Sun = 'out' | 'guttering' | 'dimming' | 'bright' | 'blazing';
export const REACH: Record<Sun, number> = { out: 0, guttering: 0, dimming: 1, bright: 2, blazing: 4 };
/** What a gem does inside a hero, for good: more health, more gems carried, or a stronger first fight each night. */
export type Shard = 'health' | 'carry' | 'fight';
export const SHARDS: Shard[] = ['health', 'carry', 'fight'];
/** Heroes start at Rank 9 and climb one for each gate the crew opens. */
export const rankOf = (h: BHero) => 9 - h.rank;
/** One shard fits at Rank 9, and one more at each rank after it. */
export const sockets = (h: BHero) => 10 - rankOf(h);
const held = (h: BHero, x: Shard) => h.shards?.filter(y => y === x).length ?? 0;
/** What shards add to a hero's first fight of the night. */
export const keen = (h: BHero) => h.fought ? 0 : held(h, 'fight');
export interface BHero { /** Gems put into this hero. They never come out. */ shards?: Shard[]; /** Has already fought tonight. */ fought?: boolean;  hp: number; max: number; at: string; gems: number; relics: RelicId[]; debt: number; actions: number; /** Who sold them tonight's gift, and which one it was. */ god: GodId | null; gift: GiftId | null; sold: ('year' | 'past' | Price | HeroId)[]; /** Enemies Bram will still keep out. */ latch?: number; /** Fights Nora will still let them try again. */ again?: number; /** Actions they can take whenever they want. */ spare?: number; /** Nora's gift, still unused: the dark waits once. */ waits?: boolean; /** Somebody who sold their luck has already lost a 6 tonight. */ unlucky?: boolean; /** The next walk costs one action less. */ swift?: boolean; /** Oswin's runner is still waiting. */ post?: boolean; /** Simeon's extra health, until morning. */ brawn?: boolean; shield: number; mask: boolean; /** Ansel's last stitch and Ilien's second look, still unused. */ stand: boolean; reread: boolean; devour: number; forgetMe: number; kindness: number; /** Standing in front of friends until the round ends. */ guard: boolean; /** Too close to the Turned Away when the round ended. */ slow?: boolean; /** Already burned a gem for strength this round. */ spent?: boolean; /** Carries a loaf from the Baker. It keeps until it is eaten or given. */ loaf?: boolean; /** The Famine Spoon has already fed them tonight. */ tasted?: boolean; /** Favours bought for gems tonight. */ favours?: GodId[]; /** Ate well after a bright sun: more health until morning. */ meal?: boolean; /** Nights this hero has lived through. */ nights?: number; /** Friends shared the price of tonight's gift, so the health comes back in the morning. */ lent: boolean; /** Steps taken on their path. */ rank: number; /** Health lost for good to unpaid debts, that a bright morning can still give back. */ scars?: number; /** Somebody they found is walking with them, slowly. */ leads?: boolean; /** The fallen friend on their back. */ back: HeroId | null; home: boolean; lost: boolean }
/** Something to do on a ring. `at` is where it can be done, if it needs a place. */
export type TaskId = 'lamp' | 'key' | 'beat' | 'search' | 'errand' | 'rescue' | 'trail' | 'choose';
export interface Task { id: TaskId; ring: Ring; need: number; have: number; at: string[]; /** Who is carrying the belongings, for an errand, or leading somebody to the city. */ by?: HeroId | null; /** Where a rescue began, every stop of a trail, or both people who need help: the first one knows something, and the second one heals. */ all?: string[] }
export type BPhase = 'bargain' | 'dive' | 'fight' | 'page' | 'pain' | 'choose' | 'dawn' | 'end';
export interface BState {
  version: 6; /** Null in a three-night game from before there were chapters: it finishes by its old rules. */ chapter: Chapter | null; seed: number; phase: BPhase; night: number; round: number;
  /** Tonight's sun, and the gems fed to it this morning. */
  sun: Sun; fed: number; crew: HeroId[]; heroes: Partial<Record<HeroId, BHero>>;
  /** Heroes lost on an earlier night. */
  gone: HeroId[]; /** Heroes staying in the guild hall tonight. */ bench?: HeroId[]; /** Heroes whose player has lost the connection. The dark never takes them. Only used when playing together. */ away?: HeroId[]; /** What the gods took this morning. */ dawn: { toll: HeroId[]; taken: HeroId[]; rose: HeroId | null; /** Who won back a health they had lost for good. */ mended?: HeroId[] } | null;
  /** What bends the rules tonight, and what is still to come. */ omen: OmenId | null; omens: OmenId[]; /** What each god sells tonight, and on the nights after. */ offers: Partial<Record<GodId, GiftId[]>>; /** The shrines open tonight. Missing on the first night, and in games saved before there were nine. */ shrines?: GodId[]; /** Places Bram's bolt holds shut until the round ends. */ bolts?: string[]; /** Rolls already seen: what the next search at a place will turn up. */ shown?: Record<string, number>;
  /** The farthest ring the dark has not taken tonight, and how many times it has come in. */
  edge: Ring; rises: number; gems: number[]; relicDeck: RelicId[]; breathUsed: boolean; gloveUsed: boolean;
  kinds: Record<string, Kind>; /** Places with an enemy awake on them. */ awake: string[]; /** Which of them never move, and how many gems each has taken. */ still?: Record<string, { kind: 'guest' | 'turned'; took: number }>; /** Enemies caught off balance this round, and who did it. The next friend to fight one hits harder. */ off: { at: string; by: HeroId }[]; searched: string[]; empty: string[]; /** Dark places someone has been close enough to see. */ seen: string[];
  fight: { hero: HeroId; target: HeroId; /** A gem was burned to hit harder. */ gem?: boolean } | null;
  /** Places dug tonight, enemies that were woken by digging and carry nothing, and how many places' worth of clues the crew has heard from enemies. */ dug?: string[]; bare?: string[]; heard?: number;
  tasks: Task[]; /** The farthest ring whose gate is open. */ open: Ring; /** Where the gate keys really are. Never shown. */ keys: string[]; /** Places where a hero can still rest. */ rests: string[];
  /** What each hero keeps from the others. Missing in a game played alone. `bared` is when everybody has seen it. */ hidden?: Partial<Record<HeroId, Hidden>>; bared?: boolean;
  choosing: { pool: number; credit: number; relics: RelicId[]; sold: RelicId[]; start: { pool: number; /** Missing in a morning saved before there was a chest. */ chest?: number; relics: RelicId[]; debt: Partial<Record<HeroId, number>> } } | null;
}
export type BAction =
  | { type: 'buy'; hero: HeroId; god: GodId; pay: 'year' | 'past' | 'spoon' | Price } | { type: 'bolt'; hero: HeroId } | { type: 'spare'; hero: HeroId } | { type: 'post'; hero: HeroId } | { type: 'again' } | { type: 'buy'; hero: HeroId; god: GodId; pay: 'memory'; forget: HeroId } | { type: 'setOut' } | { type: 'setOut'; far: true }
  | { type: 'walk'; hero: HeroId; to: string } | { type: 'search'; hero: HeroId } | { type: 'fight'; hero: HeroId } | { type: 'fight'; hero: HeroId; gem: true } | { type: 'dig'; hero: HeroId } | { type: 'listen'; hero: HeroId } | { type: 'spend'; hero: HeroId } | { type: 'forgetMe'; hero: HeroId } | { type: 'glove'; hero: HeroId } | { type: 'kindness'; hero: HeroId } | { type: 'lift'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId } | { type: 'rest'; hero: HeroId } | { type: 'pick'; hero: HeroId } | { type: 'deliver'; hero: HeroId } | { type: 'lead'; hero: HeroId } | { type: 'help'; hero: HeroId } | { type: 'ask'; hero: HeroId; about: 'spoon' | 'way' } | { type: 'loaf'; hero: HeroId } | { type: 'eat'; hero: HeroId } | { type: 'send'; hero: HeroId; gems: number } | { type: 'take'; hero: HeroId } | { type: 'open'; hero: HeroId; way: WayId } | { type: 'call'; hero: HeroId; spot: string } | { type: 'guard'; hero: HeroId } | { type: 'give'; hero: HeroId; to: HeroId; gems: number } | { type: 'pass'; hero: HeroId; to: HeroId; relic: RelicId } | { type: 'endRound' }
  | { type: 'sharedBreath' } | { type: 'neverFull' } | { type: 'takeWounds' } | { type: 'takePain'; from: HeroId; wounds: 1 | 2 } | { type: 'skipPain' } | { type: 'restore'; hero: HeroId }
  | { type: 'join'; hero: HeroId } | { type: 'stay'; hero: HeroId } | { type: 'favour'; hero: HeroId; god: GodId } | { type: 'regain'; hero: HeroId; what: Regain } | { type: 'shard'; hero: HeroId; what: Shard } | { type: 'fetch' }
  | { type: 'deal'; hero: HeroId; yes: boolean } | { type: 'keep'; hero: HeroId; gems: number } | { type: 'pocket'; hero: HeroId; on: 'debt' | 'pile' }
  | { type: 'burn' } | { type: 'pay'; hero: HeroId } | { type: 'sell'; relic: RelicId } | { type: 'resetChoice' } | { type: 'finish' } | { type: 'rise'; hero: HeroId } | { type: 'nextNight' } | { type: 'stop' };
export type BEvent =
  | { type: 'clue'; hero: HeroId; id: string; out: string[]; left: number } | { type: 'keyFound'; hero: HeroId } | { type: 'bossWakes' } | { type: 'bossHit'; hero: HeroId; left: number } | { type: 'bossFalls'; hero: HeroId } | { type: 'bossSteps'; spot: string } | { type: 'bossAsks'; gave: HeroId[]; pushed: HeroId[]; to: string | null } | { type: 'stirs'; hero: HeroId; spot: string } | { type: 'steals'; hero: HeroId; spot: string } | { type: 'slows'; hero: HeroId; spot: string } | { type: 'returned'; hero: HeroId; count: number } | { type: 'digs'; hero: HeroId } | { type: 'listens'; hero: HeroId; spot: string } | { type: 'spends'; hero: HeroId; on: 'act' | 'hit' } | { type: 'taunted'; hero: HeroId } | { type: 'picked'; hero: HeroId } | { type: 'leads'; hero: HeroId; spot: string } | { type: 'hides'; spot: string } | { type: 'saved'; hero: HeroId; spot: string; count: number } | { type: 'stop'; hero: HeroId; spot: string; step: number; next: string | null } | { type: 'helped'; hero: HeroId; spot: string; other: string; heals: boolean } | { type: 'hushed' } | { type: 'mended'; hero: HeroId }
  /* only the hero's own player hears these */ | { type: 'dealt'; hero: HeroId; god: GodId; yes: boolean } | { type: 'keeps' | 'pocketed'; hero: HeroId; gems: number } | { type: 'word'; hero: HeroId; god: GodId; kept: boolean }
  | { type: 'bared' }
  | { type: 'bought'; hero: HeroId; god: GodId; gift: GiftId; pay: 'year' | 'past' | 'spoon' | Price | HeroId } | { type: 'setOut' }
  | { type: 'foretold'; spots: string[] } | { type: 'bolted'; hero: HeroId; spot: string } | { type: 'latched' | 'again' | 'eased' | 'spared' | 'unlucky'; hero: HeroId } | { type: 'extra'; hero: HeroId; count: number } | { type: 'posted'; hero: HeroId; count: number } | { type: 'added'; hero: HeroId; count: number } | { type: 'seaHeld'; hero: HeroId }
  | { type: 'glint'; what: 'spoon' | WayId; spot: string } | { type: 'told'; hero: HeroId; what: 'spoon' | WayId; spot: string } | { type: 'loaf' | 'ate'; hero: HeroId } | { type: 'sent'; hero: HeroId; count: number; home: number } | { type: 'took'; hero: HeroId; spot: string } | { type: 'wayOpen'; hero: HeroId; way: WayId } | { type: 'bossFed'; hero: HeroId; left: number } | { type: 'spoonBack' }
  | { type: 'walked'; hero: HeroId; path: string[]; fled: boolean; friend: HeroId | null } | { type: 'home'; hero: HeroId } | { type: 'seen'; spots: string[] }
  | { type: 'roll'; why: 'search' | 'fight' | 'sea'; value: number; bonus: number; need: number; hero: HeroId | null; found?: 'enemy' | 'nothing' | 'glow' }
  | { type: 'enemy'; hero: HeroId; spot: string } | { type: 'nothing'; hero: HeroId } | { type: 'gems'; hero: HeroId; count: number; reason: 'found' | 'none-left' | 'hands-full' } | { type: 'relic'; hero: HeroId; relic: RelicId }
  | { type: 'fightWon'; hero: HeroId; ate: boolean } | { type: 'fightLost'; hero: HeroId } | { type: 'devoured'; hero: HeroId } | { type: 'slipped'; hero: HeroId; how: 'forgetMe' | 'glove' | 'kindness'; spot: string } | { type: 'reread'; hero: HeroId } | { type: 'stood'; hero: HeroId } | { type: 'rose'; hero: HeroId; rank: number }
  | { type: 'called' | 'drawn'; hero: HeroId; from: string; to: string; path: string[] } | { type: 'guards'; hero: HeroId } | { type: 'guarded'; hero: HeroId; off: number } | { type: 'gave'; hero: HeroId; to: HeroId; gems: number; relic: RelicId | null }
  | { type: 'strikes'; hero: HeroId; spot: string } | { type: 'wound'; hero: HeroId; count: number; cause: 'fight' | 'strike' | 'dark' | 'sea' | 'pain' } | { type: 'blocked'; hero: HeroId } | { type: 'fell'; hero: HeroId } | { type: 'healed'; hero: HeroId; count: number }
  | { type: 'lifted'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId; ring: Ring; free: boolean; cost: number } | { type: 'dark'; ring: Ring } | { type: 'hunts'; from: string; to: string; path: string[]; hero: HeroId }
  | { type: 'seaRises'; ring: Ring } | { type: 'lightHolds'; ring: Ring; last: boolean } | { type: 'found'; hero: HeroId; dropped: boolean } | { type: 'seaWaits' } | { type: 'swept'; hero: HeroId; to: string; dropped: boolean } | { type: 'maskWake'; hero: HeroId } | { type: 'sheltered'; hero: HeroId; dropped: boolean } | { type: 'lost'; hero: HeroId } | { type: 'abandoned' }
  | { type: 'task'; task: Task; hero: HeroId } | { type: 'opened'; ring: Ring } | { type: 'stronger'; ring: Ring } | { type: 'lit'; hero: HeroId; spot: string } | { type: 'rested'; hero: HeroId }
  | { type: 'round'; round: number } | { type: 'restored'; hero: HeroId } | { type: 'ebbEnds'; gems: number } | { type: 'burned' } | { type: 'paid'; hero: HeroId } | { type: 'sold'; relic: RelicId } | { type: 'dawns'; sun: Sun } | { type: 'toll'; hero: HeroId } | { type: 'taken'; hero: HeroId } | { type: 'night'; night: number; omen: OmenId | null } | { type: 'finished' } | { type: 'favour'; hero: HeroId; god: GodId } | { type: 'regained'; hero: HeroId; what: Regain } | { type: 'stored'; count: number; over: number } | { type: 'fetched' } | { type: 'meal' } | { type: 'joined'; hero: HeroId; fresh: boolean } | { type: 'stayed'; hero: HeroId } | { type: 'sharded'; hero: HeroId; what: Shard } | { type: 'gemLight'; hero: HeroId; to: string };

/** The shrines open tonight: three, or one for each hero in a bigger crew. The first night is always the same three. */
export const openGods = (s: BState): GodId[] => s.shrines ?? GODS;
/** Other gods first, so every night is different and nobody waits long for a favourite. */
function unlock(s: BState) { /* gifts planned for nights that never came were never seen */ if (!s.shrines) for (const g of GODS) s.offers[g] = s.offers[g]?.slice(0, s.night - 1); const last = openGods(s), n = Math.max(3, s.crew.length); s.shrines = [...shuffle(s, ALL_GODS.filter(g => !last.includes(g))), ...shuffle(s, [...last])].slice(0, n); }
export const sizeOf = (s: BState): Size => { const x = BOARD.size[s.crew.length]; return s.chapter ? { ...x, grows: 0, gems: [0, CHAPTER.gems[s.crew.length], x.gems[2], x.gems[3]] } : x; };
/** A new game. `last` is where the key was the time before, so it is never close to there. `shared` is a game with friends, where everyone has something to hide. */
export function newBoard(seed: number, crew: HeroId[], last = '', shared = false): BState {
  const s = threeNights(seed, crew), far = HIDING.filter(id => !last || steps(id, last) >= CHAPTER.apart);
  s.chapter = { key: shuffle(s, [...far])[0], hunted: [], clues: [], found: false, given: 0, landed: 0, opened: null, since: 1, hunger: 0, owed: [] }; s.gems = [...sizeOf(s).gems]; lay(s);
  s.relicDeck = s.relicDeck.filter(r => r !== 'S'); s.chapter.finds = { spoon: shuffle(s, [...TABLES])[0], known: [], ways: [], person: null, done: false, sent: 0 }; s.chapter.chest = emptyChest(); meet(s); if (shared) { s.hidden = {}; for (const k of crew) aim(s, k); } return s;
}
/** Gives a hero a goal nobody else has. */
function aim(s: BState, k: HeroId) { if (!s.hidden || s.bared || s.hidden[k]) return; const used = Object.values(s.hidden).map(x => x.aim), id = shuffle(s, (Object.keys(AIMS) as AimId[]).filter(x => !used.includes(x)))[0]; s.hidden[k] = { aim: id, have: id === 'proud' ? 1 : 0, won: false, keep: 0, pocket: 0, kept: 0, deals: [] }; }
/** A god whispers to one hero, and never to the same one twice running. They only offer what nobody could buy tonight. */
function whisper(s: BState) {
  if (!s.hidden || s.bared || s.night < HIDE.from) return; const last = s.crew.find(k => s.hidden![k]?.deals.some(d => d.night === s.night - 1)), who = shuffle(s, s.crew.filter(k => !s.away?.includes(k) && (s.crew.length < 2 || k !== last)))[0], god = shuffle(s, GODS.filter(g => !openGods(s).includes(g) || offer(s, g) !== WHISPERS[g].gift))[0];
  if (who && god && s.hidden[who]) s.hidden[who]!.deals.push({ god, ...WHISPERS[god], night: s.night, said: null, done: false });
}
/** Tonight's whisper to this hero, if there was one. */
export const dealOf = (s: BState, k: HeroId): Deal | undefined => s.hidden?.[k]?.deals.find(d => d.night === s.night);
/** Whether a hero has this gift tonight, bought or whispered. */
export const has = (s: BState, k: HeroId, gift: GiftId) => { const d = dealOf(s, k); return hero(s, k).gift === gift || (!!d?.said && d.gift === gift); };
/** Whether a hidden goal is reached, as things stand. */
export const aimed = (s: BState, k: HeroId) => { const x = s.hidden?.[k], h = s.heroes[k]; return !!x && !!h && !h.lost && (x.aim === 'rich' ? x.pocket >= AIMS.rich : x.aim === 'clear' ? !h.debt : x.have >= AIMS[x.aim]); };
/** Moves only the hero's own player may make, or know about. */
export const isSecret = (a: BAction) => a.type === 'deal' || a.type === 'keep' || a.type === 'pocket';
/** What only this hero's player may hear. */
export const heardBy = (x: BEvent): HeroId | null => x.type === 'dealt' || x.type === 'keeps' || x.type === 'pocketed' || x.type === 'word' ? x.hero : null;
/** The board as one player may see it: their own secrets, and nobody else's. */
export function unseen(s: BState, mine: HeroId | null): Pick<BState, 'hidden' | 'heroes'> {
  if (!s.hidden || s.bared) return { hidden: s.hidden, heroes: s.heroes }; const heroes = { ...s.heroes };
  for (const k of Object.keys(s.hidden) as HeroId[]) { const d = dealOf(s, k), h = heroes[k]; if (k === mine || !h || !d?.said || h.gift === d.gift) continue; heroes[k] = { ...h, ...(d.gift === 'A2' ? { stand: false } : d.gift === 'I' ? { mask: false } : {}) }; }
  return { hidden: mine && s.hidden[mine] ? { [mine]: s.hidden[mine] } : {}, heroes };
}
const emptyChest = (): Chest => ({ gems: 0, mood: null, sold: [] });
/** The game as it was before chapters. Only old saved games still use it. */
export function threeNights(seed: number, crew: HeroId[]): BState {
  const size = BOARD.size[crew.length], s: BState = { off: [], version: 6, chapter: null, omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] }, seed: seed | 0, phase: 'bargain', night: 1, round: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 0, crew: [...crew], heroes: {}, edge: 3, gems: [...size.gems], relicDeck: ['S', 'G', 'P'], breathUsed: false, gloveUsed: false, kinds: {}, awake: [], searched: [], empty: [], seen: inRing(1).map(x => x.id), fight: null, choosing: null, tasks: [], open: 1, keys: [], rests: [] };
  for (const k of crew) s.heroes[k] = recruit(size.actions);
  shuffle(s, s.relicDeck); lay(s); fate(s); return s;
}
/** Somebody new, at the bottom of their path and already in debt. */
const recruit = (actions: number): BHero => ({ hp: RULES.health, max: RULES.health, at: MARKET, gems: 0, relics: [], debt: RULES.debt, actions, ...FRESH, rank: 0, sold: [], back: null, home: false, lost: false });
/** What a night needs once the crew has changed: the gems out there, everyone's actions, and the jobs that count heads. */
function regroup(s: BState) { const now = sizeOf(s), bent = law(s); s.gems = [0, now.gems[1] + bent.gems[0], now.gems[2] + bent.gems[1], -1]; for (const k of s.crew) hero(s, k).actions = actionsOf(s, k); for (const t of s.tasks) if (t.id === 'beat') t.need = Math.min(2, s.crew.length); }
/** What a hero's steps on their path give them each night. */
function wakeUp(s: BState, k: HeroId) { const h = hero(s, k); if (k === 'R' && h.rank > 0) h.devour = RANK.devour; if (k === 'R' && h.rank > 1) h.shield = RANK.swallow; if (k === 'B' && h.rank > 0) h.kindness = RANK.kindness; if (k === 'L' && h.rank > 0) h.forgetMe = RANK.forgetMe; }
/** What every hero wakes up with, before their rank and tonight's gift. */
const FRESH = { god: null, gift: null, shield: 0, mask: false, stand: false, reread: false, devour: 0, forgetMe: RULES.forgetMe, kindness: 0, fought: false, guard: false, slow: false, spent: false, tasted: false, lent: false, leads: false, latch: 0, again: 0, spare: 0, waits: false, unlucky: false, swift: false, post: false, brawn: false };
/** Decides, once a game, which omens will come and what each god sells after their usual gift. */
function fate(s: BState) { s.omens = shuffle(s, Object.keys(OMENS) as OmenId[]).slice(0, BOARD.nights - 1); for (const g of GODS) s.offers[g] = [STOCK[g][0], ...shuffle(s, STOCK[g].slice(1))]; }
/** A game with no last night never runs out: the omens are shuffled again, and each god changes their gift every night. */
function more(s: BState) {
  if (!s.omens.length) { s.omens = shuffle(s, Object.keys(OMENS) as OmenId[]); if (s.omens[0] === s.omen) s.omens.push(s.omens.shift()!); }
  /* a god who opens for the first time sells their usual gift */
  for (const g of openGods(s)) { const list = s.offers[g] ??= [], last = [...list].reverse().find(Boolean); if (!list[s.night - 1]) list[s.night - 1] = last ? shuffle(s, STOCK[g].filter(x => x !== last))[0] : STOCK[g][0]; }
}
/** What a god sells tonight. */
export const offer = (s: BState, g: GodId): GiftId => s.offers[g]?.[s.night - 1] ?? STOCK[g][0];
/** Lays out tonight's ruins: which places are quiet or risky, the tasks, and where to rest. */
function lay(s: BState) {
  const crew = s.crew; s.tasks = []; s.keys = []; s.rests = []; s.kinds = {}; s.seen = inRing(1).concat(REACH[s.sun] > 1 ? inRing(2) : []).map(x => x.id);
  for (const ring of [1, 2, 3]) shuffle(s, inRing(ring).map(x => x.id)).forEach((id, i) => { s.kinds[id] = i < BOARD.quiet[ring] ? 'quiet' : i < BOARD.quiet[ring] + BOARD.risky[ring] ? 'risky' : 'plain'; });
  for (const ring of [1, 2] as Ring[]) {
    if (ring === 1 && s.chapter) { jobs(s); continue; }
    const spots = shuffle(s, inRing(ring).map(x => x.id)), ids = shuffle(s, ['lamp', 'key', 'beat', 'search'] as TaskId[]).slice(0, BOARD.tasks.set), doors = ringDoors(ring), away = spots.filter(id => !doors.includes(id));
    const make = (id: TaskId): Task => ({ id, ring, have: 0, need: id === 'search' ? BOARD.tasks.searches : id === 'beat' ? Math.min(2, crew.length) : 1, at: id === 'lamp' ? [LAMP[ring]] : id === 'key' ? away.filter(x => x !== LAMP[ring]).slice(0, 3) : [] });
    for (const t of ids.map(make)) { s.tasks.push(t); if (t.id === 'key') s.keys.push(t.at[0]), t.at.sort((a, b) => +a.slice(2) - +b.slice(2)); }
    s.rests.push(...away.slice(-BOARD.rests[ring]));
  }
}
/** Tonight's small jobs on a ring told as a chapter. Nobody has to do them. */
function jobs(s: BState) {
  const c = s.chapter!, doors = ringDoors(1), away = shuffle(s, inRing(1).map(x => x.id)).filter(id => !doors.includes(id)), one = <T,>(list: readonly T[]) => shuffle(s, [...list])[0], calls = CALLS.filter(x => !x.some(p => c.alone?.includes(p))), ids = shuffle(s, (['lamp', 'beat', 'errand', 'rescue', 'trail', 'choose'] as TaskId[]).filter(x => !c.last?.includes(x) && (x !== 'choose' || calls.length))).slice(0, CHAPTER.jobs); c.last = ids;
  for (const id of ids) { const all = id === 'rescue' ? [one(RESCUES)] : id === 'trail' ? [...one(TRAILS)] : id === 'choose' ? shuffle(s, [...one(calls)]) : undefined; s.tasks.push({ id, ring: 1, have: 0, need: id === 'beat' ? Math.min(2, s.crew.length) : id === 'trail' ? all!.length : 1, at: id === 'lamp' ? [LAMP[1]] : id === 'errand' ? [...one(ERRANDS)] : id === 'trail' ? [all![0]] : [...all ?? []], by: null, ...(all ? { all } : {}) }); } s.rests.push(...away.slice(-BOARD.rests[1]));
}
/** Decides who is out tonight: never the same person twice in a row, and nobody when the sun doesn't reach Ring 1. The first night it is always the Lamplighter, who is close to the city. */
function meet(s: BState) {
  const f = s.chapter?.finds; if (!f) return; const last = f.person; f.done = false; f.sent = 0; f.person = null; if (lit(s) < 1) return;
  f.person = s.night === 1 ? 'lamplighter' : shuffle(s, (Object.keys(PEOPLE) as PersonId[]).filter(p => p !== last && (p !== 'lamplighter' || secrets(s).length)))[0];
}
/** The place on each ring with a great lamp to light. */
export const LAMP: Record<number, string> = { 1: '1:17', 2: '2:3' };
/** Where the gates come out: nothing is hidden there. */
const ringDoors = (ring: Ring) => NEXT_DOORS[ring] ??= inRing(ring).map(x => x.id).filter(id => NEXT[id].some(n => ringOf(n) !== ring)), NEXT_DOORS: Record<number, string[]> = {};

/* questions about the state */
/** The shortcuts that are open. */
export const waysOf = (s: BState): readonly WayId[] => s.chapter?.finds?.ways ?? [];
/** Who is at this place tonight. Nothing wakes where somebody is living. */
export const personAt = (s: BState, id: string): PersonId | null => { const p = s.chapter?.finds?.person; return p && PEOPLE[p] === id ? p : null; };
/** What the Lamplighter could still tell the crew. */
export const secrets = (s: BState): ('spoon' | WayId)[] => { const f = s.chapter?.finds; return !f ? [] : [...(f.spoon ? ['spoon' as const] : []), ...WAY_IDS.filter(w => !f.ways.includes(w))].filter(x => !f.known.includes(x)); };
/** What the crew knows is waiting at this place. */
export const glintAt = (s: BState, id: string): 'spoon' | WayId | null => { const f = s.chapter?.finds; return !f ? null : f.known.find(x => x === 'spoon' ? f.spoon === id : !f.ways.includes(x) && WAYS[x].far === id) ?? null; };
/** Who holds the Famine Spoon. */
export const spoonWith = (s: BState) => s.crew.find(k => hero(s, k).relics.includes('S'));
/** The farthest ring the sun lights tonight. */
export const lit = (s: BState) => REACH[s.sun];
/** What a sun fed this many gems will be tonight. All it needs makes it bright, half keeps it dimming, and any at all keeps it alive. */
export const sunFrom = (fed: number, needs: number): Sun => fed >= needs ? 'bright' : fed >= Math.ceil(needs / 2) ? 'dimming' : fed > 0 ? 'guttering' : 'out';
/** The gems for a bright sun tonight. The fire is hungrier every night. */
export const sunNeeds = (s: BState) => sizeOf(s).burns + (s.chapter ? hunger(s) : sizeOf(s).grows * (s.night - 1)) + law(s).burns;
/** In a chapter, the sun only grows hungrier after a few nights in the same ring. */
const hunger = (s: BState) => s.chapter!.hunger + (s.night - s.chapter!.since >= CHAPTER.patience ? CHAPTER.hunger : 0);
export const tomorrow = (s: BState): Sun => sunFrom(s.fed, sunNeeds(s));
export const hero = (s: BState, k: HeroId) => s.heroes[k]!;
export const up = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp > 0 && !h.lost && !h.home; };
export const down = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp <= 0 && !h.lost && !h.home; };
export const know = (s: BState, a: HeroId, b: HeroId) => !hero(s, a).sold.includes(b) && !hero(s, b).sold.includes(a);
export const alone = (s: BState) => s.crew.length === 1;
export const load = (h: BHero) => h.relics.reduce((n, r) => n + RELIC[r].size, 0);
export const enemyAt = (s: BState, id: string) => s.awake.includes(id) || bossAt(s) === id;
/** What is awake at this place. */
export const foeAt = (s: BState, id: string): Foe => s.still?.[id]?.kind ?? 'unnamed';
/** What a search at this place could wake. Each place always wakes the same kind. */
export const wakesAt = (s: BState, id: string): Foe => !s.chapter ? 'unnamed' : s.chapter.alone?.includes(id) ? 'turned' : GUESTS.includes(id) ? 'guest' : TURNED.includes(id) ? 'turned' : 'unnamed';
/** How many hits are left when each of the boss's two moves happens. */
export const marks = (s: BState) => { const n = bossOf(s).hits; return { steps: Math.floor(n * (1 - CHAPTER.steps) + .001), asks: Math.floor(n * (1 - CHAPTER.asks) + .001) }; };
/** Where the boss is, if it is awake: finding the key wakes it, and it never leaves the gate. */
export const bossAt = (s: BState): string | null => s.chapter?.found && !s.chapter.opened ? CHAPTER.gate : null;
export const bossOf = (s: BState) => CHAPTER.boss[s.crew.length];
/** What an enemy at this place takes from one hero beside it when the round ends. */
export const strikeAt = (s: BState, id: string) => bossAt(s) === id ? bossOf(s).strike : s.still?.[id] ? 0 : BOARD.strikes[ringOf(id)];
/** This or more wins a fight at this place, or lands a hit on the boss. */
export const foeNeeds = (s: BState, id: string) => bossAt(s) === id ? bossOf(s).need : fightNeeds(s, ringOf(id));
/** The places the key could still be in, going by the clues and by where people have looked. */
export const maybe = (s: BState): string[] => { const c = s.chapter; return !c || c.found ? [] : HIDING.filter(id => !c.hunted.includes(id) && c.clues.every(x => CLUES[x.id].includes(id))); };
/** What the chapter asks for now. */
export type Quest = 'clues' | 'key' | 'boss' | 'gate';
export const quest = (s: BState): Quest | null => { const c = s.chapter; return !c ? null : c.opened ? 'gate' : c.found ? 'boss' : knows(s) ? 'key' : 'clues'; };
/** The crew has enough clues to know the key when they see it. */
export const knows = (s: BState) => (s.chapter?.clues.length ?? 0) >= CHAPTER.enough;
/** Places searched in Ring 1 tonight, and what enemies have told the crew. Every few of these leave a clue. */
export const learned = (s: BState) => s.searched.filter(id => ringOf(id) === 1).length + (s.heard ?? 0);
/** How many more places until tonight's next clue. 0 when the dark has left no more. */
export const nextClue = (s: BState) => { const c = s.chapter; return !c || c.found || c.given >= CHAPTER.perNight || maybe(s).length < 2 ? 0 : CHAPTER.clueEvery - learned(s) % CHAPTER.clueEvery; };
/** Somewhere a search could still turn up a clue, or the key itself. */
export const promising = (s: BState, id: string) => !!s.chapter && !s.chapter.found && ringOf(id) === 1 && ((knows(s) && maybe(s).includes(id)) || (nextClue(s) > 0 && !s.searched.includes(id)));
export const jobOf = (s: BState, id: TaskId) => s.tasks.find(t => t.id === id && t.ring === 1 && !taskDone(t));
const errandOf = (s: BState) => jobOf(s, 'errand');
/** The places in Ring 1 right outside the city, where somebody you lead is safe. */
export const doorsteps = (s: BState) => nextTo(MARKET, waysOf(s)).filter(id => ringOf(id) === 1);
const forgot = (h: BHero) => h.sold.includes('past');
/** Friends standing on the same place who still know this hero. */
export const helpers = (s: BState, k: HeroId) => s.crew.filter(q => q !== k && up(s, q) && hero(s, q).at === hero(s, k).at && know(s, k, q));
/** This or more beats an enemy on this ring. */
export const fightNeeds = (s: BState, ring: number) => RULES.fightNeeds[ring] + sizeOf(s).tough;
/** Heroes who stay in the guild hall tonight. They rest, but they still owe. */
export const resting = (s: BState): HeroId[] => s.bench ?? [];
/** Everybody who has ever come along and is still alive. */
export const roster = (s: BState): HeroId[] => [...s.crew.filter(k => !hero(s, k).lost), ...resting(s)];
/** Heroes nobody has asked yet. They start at the bottom of their path. */
export const strangers = (s: BState): HeroId[] => HEROES.filter(k => !s.crew.includes(k) && !s.gone.includes(k) && !resting(s).includes(k));
/** What a hero adds to a fight without any help. */
export const own = (s: BState, k: HeroId) => { const h = hero(s, k); return (has(s, k, 'V') ? RULES.vessaBonus : 0) + (h.favours?.includes('V') ? DEALS.fight : 0) + h.devour + strength(s) + borrowed(s, k) + keen(h) + (h.gift === 'S' ? GIFT.crown : 0) - (!h.fought && h.sold.includes('nerve') ? COST.nerve : 0) + (s.fight?.gem && s.fight.hero === k ? MOVES.gem.hit : 0); };
export const borrowed = (s: BState, k: HeroId) => k === 'L' && hero(s, k).rank > 1 ? RANK.fight : 0;
export const bonus = (s: BState, k: HeroId) => own(s, k) + helpers(s, k).length * BOARD.help + crowned(s, k) + opening(s, k);
/** Simeon's gift reaches friends standing on the same place. */
export const crowned = (s: BState, k: HeroId) => helpers(s, k).some(q => hero(s, q).gift === 'S') ? GIFT.crown : 0;
/** What a hero gains from an enemy here that a friend has thrown off balance. */
export const opening = (s: BState, k: HeroId) => s.off.some(o => o.at === hero(s, k).at && o.by !== k && know(s, k, o.by)) ? k === 'R' ? BOARD.team.offBest : BOARD.team.off : 0;
/** A friend on this place or the next one, who keeps watch while this hero searches. */
export const watcher = (s: BState, k: HeroId, at = hero(s, k).at) => s.crew.find(q => q !== k && up(s, q) && know(s, k, q) && ringOf(hero(s, q).at) === ringOf(at) && steps(hero(s, q).at, at, waysOf(s)) <= 1);
const roam = (s: BState, from: string, to: string) => ringOf(from) === ringOf(to) ? pathTo(from, to, undefined, x => ringOf(x) === ringOf(from), 1, waysOf(s)) : null;
/** Enemies this hero could call over: first the ones beside a friend, then the nearest. */
export function callable(s: BState, k: HeroId): string[] {
  const at = hero(s, k).at, far = k === 'L' ? BOARD.team.callFar : BOARD.team.call; if (alone(s) || at === MARKET || enemyAt(s, at)) return []; const threat = (id: string) => s.crew.some(q => q !== k && up(s, q) && hero(s, q).at === id) ? 0 : 10;
  /* the boss can't be moved, but it can be made to look the wrong way */
  const boss = bossAt(s), mates = boss && s.crew.some(q => q !== k && up(s, q) && know(s, k, q) && hero(s, q).at === boss);
  return [...s.awake.filter(x => !s.still?.[x]), ...(boss && mates ? [boss] : [])].map(id => ({ id, n: roam(s, id, at)?.length ?? 99 })).filter(x => x.n > 0 && x.n <= far && !s.off.some(o => o.at === x.id && o.at === boss)).sort((a, b) => threat(a.id) + a.n - threat(b.id) - b.n).map(x => x.id);
}
/** What a guard takes off every hit. */
export const guards = (k: HeroId) => k === 'B' ? BOARD.team.guardBest : BOARD.team.guard;
/** Now is a good time to call an enemy over or to stand guard, and why. Both are easy to forget, so the game points them out. 'pair': a friend beside you is ready to fight it. 'rescue': it leaves a friend in trouble. 'boss': you are hurt, but a friend can use the opening. 'guard': there is time for one more thing, and somebody is about to be hit. */
export function moment(s: BState, k: HeroId): { move: 'call'; spot: string; why: 'pair' | 'rescue' | 'boss'; friend: HeroId } | { move: 'guard'; friend: HeroId } | null {
  const h = hero(s, k); if (s.phase !== 'dive' || alone(s) || !up(s, k) || !h.actions || h.back || h.leads) return null; const boss = bossAt(s), spot = callable(s, k)[0], ready = (id: string) => s.crew.find(q => q !== k && up(s, q) && know(s, k, q) && hero(s, q).at === id && hero(s, q).actions);
  if (spot) { if (spot === boss) { const friend = ready(boss); if (friend && h.hp <= 3) return { move: 'call', spot, why: 'boss', friend }; } else { const pal = ready(h.at), stuck = s.crew.find(q => q !== k && hero(s, q).at === spot && !hero(s, q).lost && hero(s, q).hp <= 2); if (pal && h.hp > 1) return { move: 'call', spot, why: 'pair', friend: pal }; if (stuck && h.hp > 2 && h.actions > 1) return { move: 'call', spot, why: 'rescue', friend: stuck }; } }
  const pals = helpers(s, k), hit = pals.length && !h.guard && h.actions === 1 && h.hp > 1 && enemyAt(s, h.at) && !ready(h.at) ? coming(s).find(x => x.type === 'strike' && hero(s, x.hero).at === h.at) : undefined; if (hit?.type !== 'strike' || !hit.wounds) return null;
  const odds = 7 - foeNeeds(s, h.at) + bonus(s, k), weak = pals.find(q => q === hit.hero && hero(s, q).hp <= hit.wounds + 1); return odds < 3 || (h.at === boss ? weak || h.hp <= 3 : weak && odds < 4) ? { move: 'guard', friend: weak ?? pals[0] } : null;
}
/** Friends this hero can trade with: standing here, and still known to each other. A fallen friend's bag can be emptied. */
export const partners = (s: BState, k: HeroId) => up(s, k) && hero(s, k).at !== MARKET ? s.crew.filter(q => q !== k && (up(s, q) || down(s, q)) && hero(s, q).at === hero(s, k).at && know(s, k, q)) : [];
/** How many gems could change hands. */
export const givable = (s: BState, from: HeroId, to: HeroId) => up(s, to) ? Math.max(0, Math.min(hero(s, from).gems, carry(s, to) - hero(s, to).gems)) : 0;
/** Friends share the price of a year, so it only lasts the night. */
export const shares = (s: BState, k: HeroId) => s.crew.some(q => q !== k && !hero(s, q).lost && know(s, k, q));
/** How many gems a hero can hold tonight, how many actions they get, and what a win pays them. */
export const carry = (s: BState, k: HeroId) => { const h = hero(s, k); return Math.max(1, sizeOf(s).carry + (h.gift === 'V2' ? GIFT.carry : h.gift === 'S2' ? GIFT.back : 0) + (h.favours?.includes('S') ? DEALS.carry : 0) + held(h, 'carry') - (h.sold.includes('strength') ? COST.strength : 0)); };
export const actionsOf = (s: BState, k: HeroId) => Math.max(1, sizeOf(s).actions + (hero(s, k).gift === 'I3' ? GIFT.actions : 0) + (s.round === 1 && hero(s, k).favours?.includes('I') ? DEALS.actions : 0) - (s.round === 1 && hero(s, k).sold.includes('hour') ? COST.hour : 0));
/** The gems at home. */
export const chestOf = (s: BState) => s.chapter?.chest?.gems ?? 0;
/** What a favour costs from this god tonight. */
export const favourCost = (s: BState, g: GodId) => DEALS.favour - (s.chapter?.chest?.mood === g ? DEALS.mood : 0) + (spited(s, g) ? DEALS.rival : 0);
/** Somebody has bought from this god's rival tonight. */
export const spited = (s: BState, g: GodId) => !!RIVAL[g] && s.crew.some(k => hero(s, k).god === RIVAL[g]);
/** What this hero sold for good, and which god could give it back. */
export const regains = (s: BState, k: HeroId): { what: Regain; god: GodId }[] => !s.chapter?.chest ? [] : [...new Set(hero(s, k).sold)].filter(x => !isFriend(x) || s.crew.includes(x)).map(what => ({ what, god: what === 'year' ? 'A' : what === 'past' || isFriend(what) ? 'I' : ALL_GODS.find(g => PRICE[g] === what)! }));
/** What the sun needs to keep lighting Ring 1. */
export const safeSun = (s: BState) => Math.ceil(sunNeeds(s) / 2);
export const prize = (s: BState, k: HeroId) => law(s).prize + (hero(s, k).gift === 'V3' ? GIFT.prize : 0);
/** The enemy Last Kindness would lay to rest: the one here, or the one beside the Bearer that threatens a friend. */
export function kindTo(s: BState): string | null { const at = hero(s, 'B').at; if (enemyAt(s, at)) return at; const by = nextTo(at, waysOf(s)).filter(id => ringOf(id) === ringOf(at) && enemyAt(s, id)); return by.find(id => s.crew.some(q => up(s, q) && hero(s, q).at === id)) ?? by[0] ?? null; }
/** Heroes who can take a step this morning. The sun has to be bright, and only one hero rises. */
export const risers = (s: BState): HeroId[] => s.chapter ? s.phase === 'dawn' ? s.crew.filter(k => s.chapter!.owed.includes(k) && !hero(s, k).lost && hero(s, k).rank < RANK.steps) : [] : s.phase === 'dawn' && (s.sun === 'bright' || s.sun === 'blazing') && !s.dawn?.rose ? s.crew.filter(k => !hero(s, k).lost && hero(s, k).rank < RANK.steps) : [];
export const taskDone = (t: Task) => t.have >= t.need;
export const tasksOn = (s: BState, ring: number) => s.tasks.filter(t => t.ring === ring);
/** What the crew has gained by finishing every task on a ring. */
export const strength = (s: BState) => ([1, 2] as Ring[]).filter(r => s.chapter && r === 1 ? s.tasks.some(t => t.id === 'beat' && t.ring === 1 && taskDone(t)) : tasksOn(s, r).length && tasksOn(s, r).every(taskDone)).length * BOARD.tasks.strength;
/** The farthest ring a hero may walk to. */
export const floor = (s: BState) => Math.min(s.edge, s.open);
export interface Danger { level: 'ready' | 'dangerous' | 'deadly'; /** This or more beats an enemy there. */ roll: number; wounds: number; /** How many hits the weakest hero can take. */ hits: number; weakest: HeroId; light: boolean }
/** How a ring would treat this crew right now. It uses the real odds, so the warning is never a bluff. */
export function danger(s: BState, ring: number): Danger {
  const live = s.crew.filter(k => up(s, k));
  const best = Math.max(0, ...live.map(k => own(s, k))), roll = Math.max(1, fightNeeds(s, ring) - best), wounds = BOARD.strikes[ring], weakest = [...live].sort((a, b) => hero(s, a).hp - hero(s, b).hp)[0] ?? s.crew[0], hits = Math.max(1, Math.ceil(hero(s, weakest).hp / wounds)), light = ring <= lit(s) || live.some(k => hero(s, k).gift === 'A3') || live.reduce((n, k) => n + hero(s, k).gems, 0) >= law(s).light;
  const score = Math.max(0, 7 - roll) / 6 * hits - (light ? 0 : .5); return { level: score >= 2 ? 'ready' : score >= 1 ? 'dangerous' : 'deadly', roll, wounds, hits, weakest, light };
}
export const stride = (h: BHero) => ((h.back || h.leads) && h.gift !== 'S2' ? BOARD.burden : BOARD.stride) + (h.gift === 'T' ? GIFT.stride : 0);
export const seaNeeds = (s: BState) => Math.max(1, law(s).darkAt - s.round);
/** The rolls that matter at this place: this or less wakes an enemy, this or more finds gems. */
export const oddsAt = (s: BState, id: string, k?: HeroId) => { const kind = s.kinds[id] ?? 'plain', x = BOARD.site[kind], gift = k && hero(s, k).gift, left = s.gems[ringOf(id)] ?? 0, finds = ringOf(id) + x.extra + (gift === 'V2' ? GIFT.find : 0), wakes = kind === 'plain' ? law(s).plain : x.enemy; const enemy = personAt(s, id) ? 0 : Math.max(0, wakes - sizeOf(s).hush - (gift === 'A3' ? GIFT.hush : 0) - (k && watcher(s, k, id) ? BOARD.team.watch : 0) - (calmed(s, id) ? CHAPTER.hush : 0) + (wakes && k && hero(s, k).sold.includes('shadow') ? COST.shadow : 0)); return { relic: s.relicDeck.length ? law(s).relic[ringOf(id) - 2] ?? 7 : 7, enemy, gems: Math.max(x.gems, enemy + 1), finds: left < 0 ? finds : Math.min(left, finds) }; };
/** Digging at the place a hero stands on. */
export const digOdds = (s: BState, k: HeroId) => { const at = hero(s, k).at, o = oddsAt(s, at, k), enemy = personAt(s, at) ? 0 : Math.min(5, o.enemy + MOVES.dig.wakes); return { enemy, gems: Math.max(MOVES.dig.gems, enemy + 1), finds: o.finds }; };
/** Where a hero can dig: gems were found here, and nobody has dug yet. */
export const diggable = (s: BState, id: string) => !!s.chapter && ringOf(id) === 1 && s.empty.includes(id) && !s.dug?.includes(id) && s.gems[1] !== 0;
/** The great lamp is lit, so this ring sleeps more soundly tonight. */
const calmed = (s: BState, id: string) => !!s.chapter && ringOf(id) === 1 && s.tasks.some(t => t.id === 'lamp' && t.ring === 1 && taskDone(t));
/** A walk within this round: the places on the way, and what it costs. Nobody walks past an enemy. */
export function route(s: BState, k: HeroId, to: string): { path: string[]; cost: number } | null {
  const h = hero(s, k), path = to === h.at ? null : pathTo(h.at, to, id => bars(s, h, id), id => ringOf(id) <= floor(s), stride(h), waysOf(s));
  return path ? { path, cost: Math.max(0, (to === MARKET && h.gift === 'G2' ? 1 : Math.ceil(path.length / stride(h))) - (h.swift ? 1 : 0)) } : null;
}
/** What stops a walk: the city, and enemies, unless Tamsin showed the way past them. */
const bars = (s: BState, h: BHero, id: string) => id === MARKET || (h.gift !== 'T2' && enemyAt(s, id));
/** Everywhere a hero could walk to with the actions they have. Maren's harbour light brings them home from anywhere. */
const walks = (s: BState, k: HeroId): string[] => { const h = hero(s, k), n = h.actions + (h.swift ? 1 : 0); if (!n) return []; const list = reach(h.at, n * stride(h), id => bars(s, h, id), id => ringOf(id) <= floor(s), waysOf(s)); if (h.gift === 'G2' && h.at !== MARKET && !list.includes(MARKET) && route(s, k, MARKET)) list.push(MARKET); return list; };
/** What the next search here will turn up, when somebody has already seen it. */
export const foretold = (s: BState, id: string, k?: HeroId): 'enemy' | 'nothing' | 'gems' | 'relic' | null => { const v = s.shown?.[id]; if (!v || s.empty.includes(id) || !s.gems[ringOf(id)]) return null; const o = oddsAt(s, id, k); return v <= o.enemy ? 'enemy' : v < o.gems ? 'nothing' : v >= o.relic ? 'relic' : 'gems'; };
export const boltedAt = (s: BState, id: string) => !!s.bolts?.includes(id);
/** An awake enemy stands on the short way, so this walk goes round it. */
export function blocked(s: BState, k: HeroId, to: string): boolean { if (hero(s, k).gift === 'T2' || (!s.awake.length && !bossAt(s))) return false; const h = hero(s, k), r = route(s, k, to), free = pathTo(h.at, to, id => id === MARKET, id => ringOf(id) <= floor(s), stride(h), waysOf(s)); return !!free && (!r || r.path.length > free.length); }
/** An unfinished task that a search here could move on. */
const sought = (s: BState, id: string) => s.tasks.some(t => t.ring === ringOf(id) && !taskDone(t) && (t.id === 'key' ? t.at.includes(id) : t.id === 'search' && !s.searched.includes(id)));
export const searchable = (s: BState, id: string) => id !== MARKET && ringOf(id) <= floor(s) && ((s.gems[ringOf(id)] !== 0 && !s.empty.includes(id)) || sought(s, id) || promising(s, id));
/** A great lamp that this place still needs lit. */
export const lampHere = (s: BState, id: string) => s.tasks.some(t => t.id === 'lamp' && !taskDone(t) && t.at[0] === id);
/** Heroes who would be left to the dark if this one goes home. Nobody is lost inside the light. */
export const strands = (s: BState, k: HeroId): HeroId[] => s.crew.some(q => q !== k && up(s, q)) ? [] : s.crew.filter(q => q !== k && down(s, q) && hero(s, k).back !== q && ringOf(hero(s, q).at) > lit(s));
export function goal(s: BState) {
  const here = s.crew.map(k => hero(s, k)).filter(h => !h.lost), sun = Math.max(0, sunNeeds(s) - s.fed), debts = here.concat(resting(s).map(k => hero(s, k))).reduce((n, h) => n + h.debt, 0);
  return { sun, debts, need: sun + debts, have: here.reduce((n, h) => n + h.gems, (s.chapter?.finds?.sent ?? 0) + chestOf(s)) + Math.min(debts, here.reduce((n, h) => n + load(h) - (s.chapter?.finds && h.relics.includes('S') ? RELIC.S.size : 0), 0)) };
}
/** The most the crew could still bring home: what they hold, and what is left in the rings the dark has not taken. Ring 3 never runs out. */
export const possible = (s: BState) => s.edge === 3 ? Infinity : goal(s).have + [1, 2].reduce((n, r) => n + (r <= s.edge ? s.gems[r] : 0), 0);
/** Who an enemy hits: whoever stands guard, or the healthiest hero beside it. */
const struck = (s: BState, id: string, hp: (k: HeroId) => number) => s.crew.filter(k => up(s, k) && hero(s, k).at === id && hp(k) > 0).sort((a, b) => +hero(s, b).guard - +hero(s, a).guard || hp(b) - hp(a))[0] as HeroId | undefined;
/** What that hit costs, before Ansel's gift. */
const blow = (s: BState, k: HeroId, id: string) => Math.max(0, strikeAt(s, id) - (hero(s, k).guard ? guards(k) : 0));
/** Where an awake enemy goes when the round ends, if anyone is close. */
function hunt(s: BState, id: string, taken: string[], hp: (k: HeroId) => number): { to: string; path: string[]; hero: HeroId } | null {
  const prey = s.crew.filter(k => up(s, k) && hp(k) > 0 && hero(s, k).gift !== 'G3' && ringOf(hero(s, k).at) === ringOf(id)).map(k => ({ k, path: pathTo(id, hero(s, k).at, undefined, x => ringOf(x) === ringOf(id) && !boltedAt(s, x), 1, waysOf(s)) })).filter(x => x.path && x.path.length <= BOARD.hunts && x.path.length > 0).sort((a, b) => a.path!.length - b.path!.length)[0];
  if (!prey) return null; let n = Math.min(law(s).pace, prey.path!.length); while (n && taken.includes(prey.path![n - 1])) n--; return n ? { to: prey.path![n - 1], path: prey.path!.slice(0, n), hero: prey.k } : null;
}
export type BComing = { type: 'steal' | 'slow'; hero: HeroId; spot: string } | { type: 'strike'; hero: HeroId; spot: string; wounds: number } | { type: 'hunt'; from: string; to: string; path: string[]; hero: HeroId } | { type: 'light'; hero: HeroId; ring: number; free: boolean; cost: number } | { type: 'dark'; heroes: HeroId[]; ring: number };
/** Who lights the way for heroes on an unlit ring: Ansel's lantern, or gems from whoever holds the most. */
function lightFrom(s: BState, here: HeroId[], gems = (k: HeroId) => hero(s, k).gems): { hero: HeroId; free: boolean; cost: number } | null {
  const lamp = here.find(k => hero(s, k).gift === 'A3'), cost = law(s).light, rich = [...here].sort((a, b) => gems(b) - gems(a))[0];
  return lamp ? { hero: lamp, free: true, cost: 0 } : here.reduce((n, k) => n + gems(k), 0) >= cost ? { hero: rich, free: false, cost } : null;
}
/** Everything awake that can hit: the boss strikes first, and never moves. */
const foes = (s: BState) => { const b = bossAt(s), a = s.awake.filter(x => !s.still?.[x]); return b ? [b, ...a] : a; };
/** What the ones that never move do when the round ends, before anyone is hit. */
function quietly(s: BState): { type: 'steal' | 'slow'; hero: HeroId; spot: string }[] {
  const out: ReturnType<typeof quietly> = [], left = Object.fromEntries(s.crew.map(k => [k, hero(s, k).gems])) as Record<HeroId, number>, slow = new Set<HeroId>();
  for (const spot of s.awake) { const x = s.still?.[spot]; if (!x) continue; const close = s.crew.filter(k => up(s, k) && (x.kind !== 'guest' || hero(s, k).gift !== 'K3') && (roam(s, spot, hero(s, k).at)?.length ?? 99) <= (x.kind === 'guest' ? CHAPTER.guest : CHAPTER.turned));
    if (x.kind === 'guest') { const k = close.filter(q => left[q] > 0).sort((a, b) => left[b] - left[a])[0]; if (k) { left[k]--; out.push({ type: 'steal', hero: k, spot }); } } else for (const k of close) if (!slow.has(k)) { slow.add(k); out.push({ type: 'slow', hero: k, spot }); } }
  return out;
}
/** Everything certain to happen if the round ends now. Only the dark coming in is left to the dice. */
export function coming(s: BState): BComing[] {
  const boss = bossAt(s), first = quietly(s), out: BComing[] = [...first], purse = (k: HeroId) => hero(s, k).gems - first.filter(x => x.type === 'steal' && x.hero === k).length, hp = Object.fromEntries(s.crew.map(k => [k, hero(s, k).hp])) as Record<HeroId, number>, safe = Object.fromEntries(s.crew.map(k => [k, hero(s, k).shield])) as Record<HeroId, number>, now = [...s.awake, ...(boss ? [boss] : [])], stands = new Set(s.crew.filter(k => hero(s, k).stand)), fall = (k: HeroId) => { if (hp[k] <= 0 && stands.delete(k)) hp[k] = hero(s, k).max; };
  for (const spot of foes(s)) { const k = struck(s, spot, q => hp[q]); if (k) { const hit = blow(s, k, spot), wounds = safe[k] ? 0 : hit; if (hit && safe[k]) safe[k]--; hp[k] -= wounds; fall(k); out.push({ type: 'strike', hero: k, spot, wounds }); } else if (spot !== boss) { const h = hunt(s, spot, now, q => hp[q]); if (h) { now[now.indexOf(spot)] = h.to; out.push({ type: 'hunt', from: spot, ...h }); } } }
  for (const ring of [1, 2, 3]) { if (ring <= lit(s)) continue; const here = s.crew.filter(k => up(s, k) && hp[k] > 0 && ringOf(hero(s, k).at) === ring); if (!here.length) continue; const pay = lightFrom(s, here, purse); out.push(pay ? { type: 'light', ring, ...pay } : { type: 'dark', heroes: here.filter(k => !safe[k]), ring }); }
  return out;
}
/** An enemy already awake close to here. Noise brings that one, never a second. */
export const trail = (s: BState, at: string) => s.awake.filter(id => !s.still?.[id]).map(id => ({ id, n: roam(s, id, at)?.length ?? 99 })).filter(x => x.n <= BOARD.hunts).sort((a, b) => a.n - b.n)[0]?.id;
/** One that never moves, close enough that nothing else wakes here. */
const hushedBy = (s: BState, at: string) => s.awake.find(id => s.still?.[id] && (roam(s, id, at)?.length ?? 99) <= BOARD.hunts);
/** What a bad roll at this place does: wakes something new, brings one that is already awake, or only makes one that never moves look up. */
export function stirs(s: BState, at: string): { how: 'wakes' | 'comes' | 'stays'; foe: Foe } { if (trail(s, at)) return { how: 'comes', foe: 'unnamed' }; const by = hushedBy(s, at); return by ? { how: 'stays', foe: foeAt(s, by) } : { how: 'wakes', foe: wakesAt(s, at) }; }
const near = (s: BState, k: HeroId) => k !== 'B' && up(s, 'B') && know(s, k, 'B') && steps(hero(s, k).at, hero(s, 'B').at, waysOf(s)) <= 1;
/** Selling your past costs you Forget Me. The first step on the path finds it again. */
export const canSlip = (s: BState) => { const h = s.heroes.L; return !!h && h.forgetMe > 0 && (!forgot(h) || h.rank > 0); };
/** Alone, the Bearer breathes for themself. */
const canBreathe = (s: BState, k: HeroId) => !s.breathUsed && (near(s, k) || (k === 'B' && alone(s) && !forgot(hero(s, 'B'))));
const canTakePain = (s: BState, k: HeroId) => { const h = hero(s, k); return k !== 'B' && s.crew.includes('B') && up(s, 'B') && know(s, k, 'B') && !h.lost && !h.home && h.at !== MARKET && steps(h.at, hero(s, 'B').at, waysOf(s)) <= 1 && h.hp < h.max; };

export function legal(s: BState): BAction[] {
  const a: BAction[] = [];
  if (s.hidden && !s.bared) for (const k of s.crew) { const x = s.hidden[k], h = hero(s, k); if (!x || h.lost) continue; if (s.phase === 'bargain' && dealOf(s, k)?.said === null) a.push({ type: 'deal', hero: k, yes: true }, { type: 'deal', hero: k, yes: false }); if (s.phase === 'dive') for (let n = 0; n <= HIDE.keep; n++) if (n !== x.keep) a.push({ type: 'keep', hero: k, gems: n }); }
  if (s.hidden) for (const k of s.crew) { const x = s.hidden[k]; if (!x?.pocket || hero(s, k).lost) continue; if ((s.phase === 'bargain' || s.phase === 'choose') && hero(s, k).debt) a.push({ type: 'pocket', hero: k, on: 'debt' }); if (s.phase === 'choose') a.push({ type: 'pocket', hero: k, on: 'pile' }); }
  if (s.phase === 'bargain') {
    for (const k of s.crew) if (!hero(s, k).god) for (const god of openGods(s)) if (!s.crew.some(q => hero(s, q).god === god)) { const own_ = PRICE[god]; if (own_ && (own_ === 'word' || !hero(s, k).sold.includes(own_))) a.push({ type: 'buy', hero: k, god, pay: own_ }); if (law(s).years) a.push({ type: 'buy', hero: k, god, pay: 'year' }); if (own_) continue; if (alone(s) && !forgot(hero(s, k))) a.push({ type: 'buy', hero: k, god, pay: 'past' }); if (god === 'V' && s.chapter?.finds && spoonWith(s)) a.push({ type: 'buy', hero: k, god, pay: 'spoon' }); for (const q of s.crew) if (q !== k && know(s, k, q)) a.push({ type: 'buy', hero: k, god, pay: 'memory', forget: q }); }
    const chest = s.chapter?.chest; if (chest) for (const k of s.crew) { for (const god of openGods(s)) if (!chest.sold.includes(god) && chest.gems >= favourCost(s, god)) a.push({ type: 'favour', hero: k, god }); if (chest.gems >= DEALS.back) for (const x of regains(s, k)) a.push({ type: 'regain', hero: k, what: x.what }); }
    if (chest && chest.gems >= DEALS.shard) for (const k of roster(s)) if ((hero(s, k).shards?.length ?? 0) < sockets(hero(s, k))) for (const what of SHARDS) a.push({ type: 'shard', hero: k, what });
    if (s.chapter && s.night > 1) { if (s.crew.length < 3) for (const k of [...resting(s), ...strangers(s)]) a.push({ type: 'join', hero: k }); if (s.crew.length > 1) for (const k of s.crew) if (!hero(s, k).god && !hero(s, k).favours?.length) a.push({ type: 'stay', hero: k }); }
    a.push({ type: 'setOut' }); if (s.chapter?.opened && lit(s) >= 1) a.push({ type: 'setOut', far: true });
  } else if (s.phase === 'dive') {
    for (const k of s.crew) {
      const h = hero(s, k), foe = enemyAt(s, h.at); if (!up(s, k)) continue;
      if (k === 'L' && foe && canSlip(s)) a.push({ type: 'forgetMe', hero: k });
      if (!h.actions && h.gems && !h.spent && h.at !== MARKET) a.push({ type: 'spend', hero: k });
      if (h.loaf && h.hp < h.max) a.push({ type: 'eat', hero: k });
      const f = s.chapter?.finds, met = f && !f.done && !foe && !h.back ? personAt(s, h.at) : null;
      if (met === 'baker' && h.gems >= FINDS.loaf.cost && !h.loaf) a.push({ type: 'loaf', hero: k });
      if (met === 'porter') for (let n = FINDS.porter.keeps + 1; n <= Math.min(FINDS.porter.most, h.gems); n++) a.push({ type: 'send', hero: k, gems: n });
      if (h.gift === 'K' && !foe && h.at !== MARKET && !s.bolts?.length) a.push({ type: 'bolt', hero: k });
      if (h.spare) a.push({ type: 'spare', hero: k });
      if (h.post && f && h.gems && h.at !== MARKET) a.push({ type: 'post', hero: k });
      for (const to of walks(s, k)) a.push({ type: 'walk', hero: k, to });
      if (!h.actions) continue;
      if (met === 'lamplighter') { const x = secrets(s); if (x.includes('spoon')) a.push({ type: 'ask', hero: k, about: 'spoon' }); if (x.some(w => w !== 'spoon')) a.push({ type: 'ask', hero: k, about: 'way' }); }
      if (f && !foe && !h.back) { if (f.spoon === h.at && load(h) + RELIC.S.size <= RULES.capacity) a.push({ type: 'take', hero: k }); for (const w of WAY_IDS) if (WAYS[w].far === h.at && !f.ways.includes(w)) a.push({ type: 'open', hero: k, way: w }); }
      if (k === 'B' && h.kindness && !h.back && kindTo(s)) a.push({ type: 'kindness', hero: k });
      if (foe) { a.push({ type: 'fight', hero: k }); if (h.gems && !h.spent && foeNeeds(s, h.at) - bonus(s, k) > 1) a.push({ type: 'fight', hero: k, gem: true }); if (s.chapter && ringOf(h.at) === 1 && h.at !== bossAt(s) && h.actions >= MOVES.listen.cost) a.push({ type: 'listen', hero: k }); if (k === 'B' && h.relics.includes('G') && !s.gloveUsed && h.max - h.hp >= 2) a.push({ type: 'glove', hero: k }); }
      else if (!h.back && searchable(s, h.at)) a.push({ type: 'search', hero: k });
      if (!foe && !h.back && diggable(s, h.at)) a.push({ type: 'dig', hero: k });
      if (!foe && !h.back && h.gems && lampHere(s, h.at)) a.push({ type: 'light', hero: k });
      const job = errandOf(s); if (job && !foe && !h.back) { if (!job.by && job.at[0] === h.at) a.push({ type: 'pick', hero: k }); if (job.by === k && job.at[1] === h.at) a.push({ type: 'deliver', hero: k }); }
      if (!foe && !h.back && h.hp < h.max && s.rests.includes(h.at)) a.push({ type: 'rest', hero: k });
      if (s.chapter && !foe && !h.back && !h.leads) { if (jobOf(s, 'rescue')?.all?.[0] === h.at && !jobOf(s, 'rescue')!.by) a.push({ type: 'lead', hero: k }); if (jobOf(s, 'choose')?.at.includes(h.at)) a.push({ type: 'help', hero: k }); }
      if (!h.back && !h.leads && h.at !== MARKET) for (const q of s.crew) if (q !== k && down(s, q) && hero(s, q).at === h.at && know(s, k, q) && !s.crew.some(c => hero(s, c).back === q)) a.push({ type: 'lift', hero: k, friend: q });
      for (const spot of callable(s, k)) a.push({ type: 'call', hero: k, spot });
      if (foe && !h.guard && !h.back && helpers(s, k).length) a.push({ type: 'guard', hero: k });
    }
    for (const k of s.crew) for (const q of partners(s, k)) { for (let n = 1; n <= givable(s, q, k); n++) a.push({ type: 'give', hero: q, to: k, gems: n }); for (const relic of hero(s, q).relics) if (load(hero(s, k)) + RELIC[relic].size <= RULES.capacity) a.push({ type: 'pass', hero: q, to: k, relic }); }
    a.push({ type: 'endRound' });
  } else if (s.phase === 'fight' && s.fight) {
    const k = s.fight.hero; if (canBreathe(s, k)) a.push({ type: 'sharedBreath' }); /* there is nothing on the boss to eat */ if (k === 'R' && hero(s, k).gems && !forgot(hero(s, k)) && bossAt(s) !== hero(s, k).at) a.push({ type: 'neverFull' }); if (hero(s, k).again) a.push({ type: 'again' }); a.push({ type: 'takeWounds' });
  } else if (s.phase === 'page') { for (const k of s.crew) if (hero(s, k).sold.length && !hero(s, k).lost) a.push({ type: 'restore', hero: k }); }
  else if (s.phase === 'pain') { for (const k of s.crew) if (canTakePain(s, k)) for (const wounds of [1, 2] as const) if (hero(s, k).max - hero(s, k).hp >= wounds) a.push({ type: 'takePain', from: k, wounds }); a.push({ type: 'skipPain' }); }
  else if (s.phase === 'choose' && s.choosing) {
    const c = s.choosing, owing = roster(s).filter(k => hero(s, k).debt > 0);
    if (c.pool) a.push({ type: 'burn' }); if (c.pool || c.credit) for (const k of owing) a.push({ type: 'pay', hero: k }); if (owing.length) for (const relic of c.relics) a.push({ type: 'sell', relic });
    if (chestOf(s)) a.push({ type: 'fetch' }); a.push({ type: 'resetChoice' }, { type: 'finish' });
  }
  else if (s.phase === 'dawn') { for (const k of risers(s)) a.push({ type: 'rise', hero: k }); a.push({ type: 'nextNight' }); if (s.chapter?.opened) a.push({ type: 'stop' }); }
  return a;
}
const same = (a: BAction, b: BAction) => { if (a.type !== b.type) return false; const x = a as Record<string, unknown>, y = b as Record<string, unknown>; return Object.keys(x).length === Object.keys(y).length && Object.keys(x).every(k => x[k] === y[k]); };

export function play(old: BState, action: BAction): { state: BState; events: BEvent[] } {
  if (!legal(old).some(a => same(a, action))) throw new Error('Not allowed now: ' + JSON.stringify(action));
  const s = structuredClone(old), e: BEvent[] = [], H = s.heroes as Record<HeroId, BHero>, crew = s.crew, rules = law(s);
  const free = (k: HeroId) => { for (const q of crew) if (H[q].back === k) H[q].back = null; };
  /** Whoever a hero was leading runs back to hide, and can be found again. */
  const hide = (k: HeroId) => { const led = jobOf(s, 'rescue'); if (!H[k].leads) return; H[k].leads = false; if (led) { led.by = null; led.at = [...led.all!]; e.push({ type: 'hides', spot: led.all![0] }); } };
  const collapse = (k: HeroId) => { const h = H[k]; if (h.hp) return; if (h.stand) { h.stand = false; h.hp = h.max; e.push({ type: 'stood', hero: k }); return; } h.back = null; const job = errandOf(s); if (job?.by === k) job.by = null; e.push({ type: 'fell', hero: k }); hide(k); };
  const hurt = (k: HeroId, n: number, cause: 'fight' | 'strike' | 'dark' | 'sea') => { const h = H[k]; if (n <= 0 || h.hp <= 0) return; if (h.shield) { h.shield--; e.push({ type: 'blocked', hero: k }); return; } h.hp = Math.max(0, h.hp - n); e.push({ type: 'wound', hero: k, count: n, cause }); collapse(k); };
  const heal = (k: HeroId, n: number) => { const h = H[k], was = h.hp; h.hp = Math.min(h.max, h.hp + n); if (h.hp > was) e.push({ type: 'healed', hero: k, count: h.hp - was }); };
  const take = (k: HeroId, n: number, at = H[k].at) => { const h = H[k], ring = ringOf(at), left = s.gems[ring]; if (!left) { e.push({ type: 'gems', hero: k, count: 0, reason: 'none-left' }); return 0; } const t = Math.min(n, carry(s, k) - h.gems, left < 0 ? n : left); if (t <= 0) { e.push({ type: 'gems', hero: k, count: 0, reason: 'hands-full' }); return 0; } h.gems += t; if (left > 0) s.gems[ring] -= t; e.push({ type: 'gems', hero: k, count: t, reason: 'found' }); return t; };
  /** Empties a hero's bag. The Famine Spoon goes back to one of the tables. */
  const empty = (k: HeroId) => { const h = H[k], f = s.chapter?.finds; if (f && h.relics.includes('S')) { f.spoon = shuffle(s, [...TABLES])[0]; f.known = f.known.filter(x => x !== 'spoon'); e.push({ type: 'spoonBack' }); } h.gems = 0; h.relics = []; h.loaf = false; };
  /** Bram's strongbox keeps everything when its owner falls or is thrown back by the dark. */
  const spill = (k: HeroId): boolean => { const h = H[k]; if (h.gift === 'K3') return false; const had = h.gems + h.relics.length > 0; empty(k); return had; };
  /** A roll for one hero. Somebody who sold their luck loses the first 6 of the night. */
  const die = (k: HeroId) => { const v = d6(s); if (v < 6 || H[k].unlucky || !H[k].sold.includes('luck')) return v; H[k].unlucky = true; e.push({ type: 'unlucky', hero: k }); return 5; };
  /** Oswin takes something off what a hero owes for every enemy they beat. */
  const ease = (k: HeroId) => { const h = H[k]; if (h.gift !== 'O' || !h.debt) return; h.debt -= GIFT.debt; e.push({ type: 'eased', hero: k }); };
  /** Maren shows what a search would turn up. The roll is made now, and waits there. */
  const show = (ids: string[]) => { const fresh = [...new Set(ids)].filter(id => id !== MARKET && ringOf(id) <= floor(s) && !s.shown?.[id] && !s.empty.includes(id) && s.gems[ringOf(id)] !== 0 && !enemyAt(s, id)); if (!fresh.length) return; for (const id of fresh) (s.shown ??= {})[id] = d6(s); e.push({ type: 'foretold', spots: fresh }); };
  /** The Famine Spoon feeds the Ravener after every win, and anyone else once a night. */
  const relish = (k: HeroId) => { const h = H[k]; if (!h.relics.includes('S') || h.hp >= h.max || (k !== 'R' && h.tasted)) return; h.tasted = true; heal(k, FINDS.spoon); };
  const lose = (k: HeroId) => { empty(k); Object.assign(H[k], { lost: true, hp: 0, back: null }); free(k); e.push({ type: 'lost', hero: k }); hide(k); };
  const look = () => { const fresh = crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...nextTo(H[k].at, waysOf(s))]).filter((id, i, all) => id !== MARKET && !s.seen.includes(id) && all.indexOf(id) === i); if (fresh.length) { s.seen.push(...fresh); e.push({ type: 'seen', spots: fresh }); } notice(); };
  /** Things worth finding catch the light when somebody is there or on the next place. */
  const notice = () => { const f = s.chapter?.finds; if (!f) return; const near_ = new Set(crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...NEXT[H[k].at]])); for (const x of secrets(s)) { const spot = x === 'spoon' ? f.spoon! : WAYS[x].far; if (near_.has(spot)) { f.known.push(x); e.push({ type: 'glint', what: x, spot }); } } };
  /** Moves a task on, opens the gate when enough are done, and makes everyone stronger when all are. */
  const did = (id: TaskId, k: HeroId, spot = H[k].at) => {
    const ring = ringOf(spot), t = s.tasks.find(x => x.id === id && x.ring === ring); if (!t || taskDone(t)) return; const before = strength(s); t.have++; t.by = null; if (id === 'trail' && t.all?.[t.have]) t.at = [t.all[t.have]]; e.push({ type: 'task', task: { ...t, at: [...t.at] }, hero: k });
    if (s.chapter && ring === 1) { if (id === 'lamp') e.push({ type: 'hushed' }); if (id === 'errand' && !clue(k)) take(k, CHAPTER.thanks); if (strength(s) > before) e.push({ type: 'stronger', ring }); return; }
    if (s.open === ring && tasksOn(s, ring).filter(taskDone).length >= BOARD.tasks.open) { s.open = (ring + 1) as Ring; if (s.chapter) s.chapter.owed = crew.filter(q => !H[q].lost); e.push({ type: 'opened', ring: s.open }); } if (strength(s) > before) e.push({ type: 'stronger', ring });
  };
  /** Somebody who was lost is back at the wall. Their thanks go straight home. */
  const save = (k: HeroId) => { const h = H[k], t = jobOf(s, 'rescue'); if (!h.leads || !t) return; h.leads = false; const f = s.chapter!.finds; if (f) f.sent += CHAPTER.rescue; e.push({ type: 'saved', hero: k, spot: t.all![0], count: CHAPTER.rescue }); did('rescue', k, t.all![0]); };
  /** Passing a stop on the trail shows the next one. The last one has something hidden at it. */
  const track = (k: HeroId, path: string[]) => { for (const id of path) { const t = jobOf(s, 'trail'); if (!t || t.at[0] !== id) continue; const step = t.have + 1; did('trail', k, id); e.push({ type: 'stop', hero: k, spot: id, step, next: t.all![step] ?? null }); if (taskDone(t)) take(k, CHAPTER.trail, id); } };
  /** A new clue: one that rules out a good part of what is left. False when there is nothing more to learn. */
  const clue = (k: HeroId): boolean => {
    const c = s.chapter!, was = maybe(s); if (c.found || c.given >= CHAPTER.perNight || was.length < 2) return false;
    const fits = Object.keys(CLUES).filter(id => CLUES[id].includes(c.key) && !c.clues.some(x => x.id === id)).map(id => ({ id, n: was.filter(p => CLUES[id].includes(p)).length })).filter(x => x.n < was.length).sort((a, b) => Math.abs(a.n - was.length * CHAPTER.keeps) - Math.abs(b.n - was.length * CHAPTER.keeps)); if (!fits.length) return false;
    const id = shuffle(s, fits.slice(0, 3))[0].id; c.given++; c.clues.push({ id, at: H[k].at }); const now = maybe(s); e.push({ type: 'clue', hero: k, id, out: was.filter(p => !now.includes(p)), left: now.length }); return true;
  };
  /** Looks for the key. It never depends on the dice. */
  const seek = (k: HeroId, at: string, first: boolean) => {
    const c = s.chapter; if (!c || c.found || ringOf(at) !== 1) return; const ready = knows(s); if (ready && !c.hunted.includes(at)) c.hunted.push(at);
    if (ready && at === c.key) { c.found = true; c.landed = 0; s.awake = s.awake.filter(x => x !== CHAPTER.gate); if (s.still) delete s.still[CHAPTER.gate]; e.push({ type: 'keyFound', hero: k }, { type: 'bossWakes' }); } else if (first && c.given < CHAPTER.perNight && learned(s) % CHAPTER.clueEvery === 0) clue(k);
  };
  /** A hit on the boss. Enough of them in one night, and the gate is open for good. */
  const land = (k: HeroId) => {
    const c = s.chapter!; let left = Math.max(0, bossOf(s).hits - ++c.landed); s.off = s.off.filter(o => o.at !== CHAPTER.gate); e.push({ type: 'bossHit', hero: k, left }); const m = marks(s), roads = NEXT[CHAPTER.gate].filter(id => ringOf(id) === 1 && !s.awake.includes(id)).sort((a, b) => steps(MARKET, a) - steps(MARKET, b));
    /* somebody steps out of the line, on the road farthest from the way home, so nobody is trapped */
    if (left === m.steps && roads.length) { const spot = roads.pop()!; s.awake.push(spot); e.push({ type: 'bossSteps', spot }); }
    /* it is hungry. Whoever has nothing to give is moved along */
    const baked = left && left === m.asks ? crew.find(q => up(s, q) && H[q].at === CHAPTER.gate && H[q].loaf) : undefined;
    if (baked) { H[baked].loaf = false; c.landed += FINDS.loaf.hits; left = Math.max(0, bossOf(s).hits - c.landed); e.push({ type: 'bossFed', hero: baked, left }); }
    else if (left && left === m.asks) { const here = crew.filter(q => up(s, q) && H[q].at === CHAPTER.gate), gave = here.filter(q => H[q].gems > 0), pushed = here.filter(q => !gave.includes(q)), to = roads[0] ?? null; for (const q of gave) H[q].gems--; if (to) for (const q of pushed) { H[q].at = to; H[q].guard = false; if (H[q].back) H[H[q].back!].at = to; } if (here.length) e.push({ type: 'bossAsks', gave, pushed: to ? pushed : [], to }); }
    if (left) return;
    e.push({ type: 'bossFalls', hero: k }); c.hunger = hunger(s); c.since = s.night; c.opened = s.night; c.owed = crew.filter(q => !H[q].lost); s.open = Math.max(s.open, 2) as Ring; e.push({ type: 'opened', ring: 2 });
  };
  const endEbb = () => {
    const out = crew.filter(k => !H[k].home && !H[k].lost);
    /* whoever fell inside the light is found in the morning, but not what they were carrying */
    for (const k of crew) { const h = H[k]; if (h.lost || h.home || h.hp > 0 || h.at === MARKET || crew.some(q => H[q].back === k && up(s, q))) continue; e.push({ type: 'found', hero: k, dropped: spill(k) }); }
    for (const k of crew) if (!H[k].lost) { H[k].nights = (H[k].nights ?? 0) + 1; save(k); Object.assign(H[k], { home: true, at: MARKET, back: null }); }
    /* somebody may keep a few back, and a god may be waiting for an answer */
    let held = 0; if (s.hidden && !s.bared) for (const k of crew) { const x = s.hidden[k], d = dealOf(s, k); if (!x || H[k].lost) continue; const n = Math.min(x.keep, H[k].gems); x.keep = 0; if (n) { held += n; x.pocket += n; x.kept += n; e.push({ type: 'pocketed', hero: k, gems: n }); } if (d?.said) { if (d.ask === 'keep') d.done = n >= ASKS.keep; if (d.ask === 'last' && out.length === 1 && out[0] === k) d.done = true; /* never so much that the gods take them for it */ if (!d.done) H[k].debt = Math.max(H[k].debt, Math.min(H[k].debt + HIDE.broken, LONG.takenAt - 1)); e.push({ type: 'word', hero: k, god: d.god, kept: d.done }); } }
    let extra = 0; for (const k of crew) if (H[k].gift === 'O2' && !H[k].lost && H[k].gems >= GIFT.bag) { extra += GIFT.adds; e.push({ type: 'added', hero: k, count: GIFT.adds }); }
    const pool = crew.reduce((n, k) => n + H[k].gems, s.chapter?.finds?.sent ?? 0) + extra - held, relics = crew.flatMap(k => H[k].relics); s.phase = 'choose'; s.fed = 0; s.awake = []; s.still = {};
    s.choosing = { pool, credit: 0, relics, sold: [], start: { pool, chest: chestOf(s), relics: [...relics], debt: Object.fromEntries([...crew, ...resting(s)].map(k => [k, H[k].debt])) } }; e.push({ type: 'ebbEnds', gems: pool });
  };
  const abandon = () => { e.push({ type: 'abandoned' }); for (const k of crew) if (!H[k].home && !H[k].lost && ringOf(H[k].at) > lit(s)) { if (s.away?.includes(k)) shelter(k); else lose(k); } endEbb(); };
  /** Somebody whose player is away gets home when the dark comes, and so does whoever they carry. What they had with them is left behind. */
  const shelter = (k: HeroId) => { const h = H[k], f = h.back, dropped = (hide(k), spill(k)); h.back = null; h.hp = Math.max(1, h.hp); h.at = MARKET; e.push({ type: 'sheltered', hero: k, dropped }); arrive(k); if (f) { H[f].at = MARKET; arrive(f); } };
  /** The gods collect, and then there is another night, or there isn't. */
  const dawn = () => {
    const c = s.choosing!, d = s.dawn = { toll: [], taken: [], rose: null } as NonNullable<BState['dawn']>, chest = s.chapter?.chest; if (chest && c.pool) { const count = Math.min(c.pool, DEALS.chest - chest.gems); chest.gems += count; e.push({ type: 'stored', count, over: c.pool - count }); c.pool = 0; }
    for (const k of crew) { const h = H[k]; if (h.lent) { h.lent = false; h.max++; } if (h.brawn) { h.brawn = false; h.max -= GIFT.brawn; h.hp = Math.min(h.hp, h.max); } if (h.meal) { h.meal = false; h.max -= DEALS.meal; h.hp = Math.min(h.hp, h.max); } } s.sun = tomorrow(s); e.push({ type: 'dawns', sun: s.sun });
    for (const k of [...crew, ...resting(s)]) { const h = H[k]; if (crew.includes(k)) h.relics = h.relics.filter(r => c.relics.includes(r)); if (h.lost || !h.debt) continue; if (h.debt < LONG.takenAt && h.favours?.includes('O')) { e.push({ type: 'spared', hero: k }); continue; } h.max--; h.scars = (h.scars ?? 0) + 1; h.hp = Math.min(h.hp, h.max); if (h.debt >= LONG.takenAt || h.max < 1) { d.taken.push(k); empty(k); h.lost = true; e.push({ type: 'taken', hero: k }); } else { d.toll.push(k); e.push({ type: 'toll', hero: k }); } }
    /* the gate is open, or the city is gone: nothing is secret any more */
    if (s.chapter?.opened) bare();
    if (s.chapter) for (const k of [...(s.sun === 'bright' ? crew : []), ...resting(s)]) { const h = H[k]; if (h.lost || h.debt || !h.scars) continue; h.scars--; h.max++; (d.mended ??= []).push(k); e.push({ type: 'mended', hero: k }); }
    s.phase = s.sun === 'out' || (!s.chapter && s.night >= BOARD.nights) || (!roster(s).some(k => !H[k].lost) && !(s.chapter && strangers(s).length)) ? 'end' : 'dawn'; if (s.phase === 'end') { bare(); e.push({ type: 'finished' }); }
  };
  const bare = () => { if (!s.hidden || s.bared) return; for (const k of Object.keys(s.hidden) as HeroId[]) if (aimed(s, k)) { s.hidden[k]!.won = true; H[k].max += HIDE.health; } s.bared = true; e.push({ type: 'bared' }); };
  /** Everyone has slept. The gates inside the light are still open, and the ruins have shifted. */
  const nextNight = () => {
    s.gone.push(...[...crew, ...resting(s)].filter(k => H[k].lost)); s.crew = crew.filter(k => !H[k].lost); if (s.bench) s.bench = s.bench.filter(k => !H[k].lost);
    /* nobody who went out came back, so somebody who stayed behind has to go */
    let newcomer: HeroId | null = null; if (!s.crew.length) { const next = resting(s)[0] ?? strangers(s)[0]; if (s.bench) s.bench = s.bench.filter(k => k !== next); if (!H[next]) { H[next] = recruit(0); newcomer = next; aim(s, next); } s.crew = [next]; }
    s.night++; if (s.chapter) { unlock(s); more(s); } s.omen = s.omens.shift() ?? null; const now = sizeOf(s), reach_ = lit(s), bent = law(s);
    Object.assign(s, { phase: 'bargain', round: 1, fed: 0, dawn: null, choosing: null, fight: null, edge: 3, rises: 0, gems: [0, now.gems[1] + bent.gems[0], now.gems[2] + bent.gems[1], -1], breathUsed: false, gloveUsed: false, awake: [], still: {}, bolts: [], shown: {}, dug: [], bare: [], heard: 0, off: [], searched: [], empty: [], open: s.chapter ? s.open : Math.max(1, Math.min(s.open, reach_)) }); if (s.chapter) { s.chapter.given = 0; if (!s.chapter.opened) s.chapter.landed = 0; }
    for (const k of resting(s)) { const h = H[k]; Object.assign(h, { hp: h.max, at: MARKET, gems: 0, debt: h.debt + bent.debt, ...FRESH, favours: [], back: null, home: false }); }
    for (const k of s.crew) { const h = H[k]; Object.assign(h, { hp: h.max, at: MARKET, gems: 0, debt: h.debt + bent.debt, actions: now.actions, ...FRESH, favours: [], back: null, home: false }); if (s.chapter && s.sun === 'bright') { h.meal = true; h.max += DEALS.meal; h.hp = h.max; } h.actions = actionsOf(s, k); wakeUp(s, k); }
    if (newcomer) H[newcomer].debt = RULES.debt;
    const chest = s.chapter?.chest; if (chest) { chest.sold = []; chest.mood = shuffle(s, openGods(s).filter(g => g !== chest.mood))[0]; }
    lay(s); meet(s); whisper(s); e.push({ type: 'night', night: s.night, omen: s.omen }); if (s.chapter && s.sun === 'bright') e.push({ type: 'meal' });
  };
  /** An enemy is gone. Whatever it took goes to whoever sent it away. */
  const gone = (spot: string, k: HeroId) => { const took = s.still?.[spot]?.took ?? 0; s.awake = s.awake.filter(x => x !== spot); s.bare = s.bare?.filter(x => x !== spot); if (s.still) delete s.still[spot]; if (!took) return; const n = Math.min(took, carry(s, k) - H[k].gems), ring = ringOf(spot); if (n > 0) { H[k].gems += n; e.push({ type: 'returned', hero: k, count: n }); } if (took > n && s.gems[ring] >= 0) s.gems[ring] += took - Math.max(0, n); };
  /** An enemy is off balance: the next friend to fight it hits harder. */
  const trip = (at: string, by: HeroId) => { if (!alone(s)) s.off = [...s.off.filter(o => o.at !== at), { at, by }]; };
  const moved = (from: string, to: string) => { if (s.bare?.includes(from)) s.bare = [...s.bare.filter(x => x !== from), to]; };
  /** An awake enemy comes straight to a hero. */
  const come = (from: string, k: HeroId, type: 'called' | 'drawn') => { const to = H[k].at, path = roam(s, from, to)!; s.awake[s.awake.indexOf(from)] = to; moved(from, to); s.off = s.off.filter(o => o.at !== from); e.push({ type, hero: k, from, to, path }); };
  /** A bad roll: something wakes here, or one that is already awake comes, or one that never moves only looks up. */
  const wake = (k: HeroId) => { if (H[k].latch) { H[k].latch!--; e.push({ type: 'latched', hero: k }); return false; } const at = H[k].at, same = trail(s, at), still = hushedBy(s, at), kind = wakesAt(s, at); if (same && boltedAt(s, at)) { e.push({ type: 'latched', hero: k }); return false; } if (same) { come(same, k, 'drawn'); return false; } if (still) { e.push({ type: 'stirs', hero: k, spot: still }); return false; } s.awake.push(at); if (kind !== 'unnamed') (s.still ??= {})[at] = { kind, took: 0 }; e.push({ type: 'enemy', hero: k, spot: at }); return true; };
  const settle = () => { if (crew.every(k => H[k].home || H[k].lost)) endEbb(); else if (!crew.some(k => up(s, k))) abandon(); };
  const arrive = (k: HeroId) => { H[k].home = true; const d = dealOf(s, k); if (d?.ask === 'last' && d.said && crew.every(q => H[q].home || H[q].lost)) d.done = true; e.push({ type: 'home', hero: k }); };
  const rollFight = () => { const f = s.fight!, h = H[f.hero], value = die(f.hero), plus = bonus(s, f.hero), need = foeNeeds(s, h.at); e.push({ type: 'roll', why: 'fight', value, bonus: plus, need, hero: f.hero }); if (value + plus >= need) return win(false); e.push({ type: 'fightLost', hero: f.hero }); s.phase = 'fight'; if (legal(s).length === 1) lost(); };
  const win = (ate: boolean) => { const k = s.fight!.hero, h = H[k]; h.fought = true; if (bossAt(s) === h.at) { s.fight = null; s.phase = 'dive'; e.push({ type: 'fightWon', hero: k, ate }); if (h.gift === 'V3') heal(k, GIFT.heals); relish(k); land(k); settle(); return; } s.off = s.off.filter(o => o.at !== h.at); s.fight = null; s.phase = 'dive'; e.push({ type: 'fightWon', hero: k, ate }); const bare = s.bare?.includes(h.at); gone(h.at, k); ease(k); if (!bare) take(k, prize(s, k)); did('beat', k); if (h.gift === 'V3') heal(k, GIFT.heals); if (k === 'R') { if (h.devour < (h.rank ? RANK.devourMax : RULES.devourMax)) { h.devour++; e.push({ type: 'devoured', hero: k }); } } relish(k); settle(); };
  const lost = () => { const f = s.fight!; H[f.hero].fought = true; trip(H[f.hero].at, f.hero); s.fight = null; s.phase = 'dive'; hurt(f.target, RULES.fightWounds[ringOf(H[f.hero].at)], 'fight'); settle(); };
  const endRound = () => {
    s.phase = 'dive'; if (s.hidden) for (const k of crew) { const d = dealOf(s, k), x = s.hidden[k]; if (!up(s, k) || H[k].at === MARKET) continue; if (d?.ask === 'idle' && d.said && H[k].actions >= ASKS.idle) d.done = true; if (x?.aim === 'loner' && crew.every(q => q === k || !up(s, q) || steps(H[q].at, H[k].at, waysOf(s)) > 1)) x.have++; }
    for (const x of quietly(s)) if (x.type === 'steal') { H[x.hero].gems--; s.still![x.spot].took++; e.push({ type: 'steals', hero: x.hero, spot: x.spot }); } else { H[x.hero].slow = true; e.push({ type: 'slows', hero: x.hero, spot: x.spot }); }
    const boss = bossAt(s), held: { at: string; by: HeroId }[] = []; for (const spot of foes(s)) { const k = struck(s, spot, q => H[q].hp); if (k) { const n = blow(s, k, spot); e.push({ type: 'strikes', hero: k, spot }); if (H[k].guard) { held.push({ at: spot, by: k }); e.push({ type: 'guarded', hero: k, off: strikeAt(s, spot) - n }); } hurt(k, n, 'strike'); } else if (spot !== boss) { const h = hunt(s, spot, boss ? [...s.awake, boss] : s.awake, q => H[q].hp); if (h) { s.awake[s.awake.indexOf(spot)] = h.to; moved(spot, h.to); e.push({ type: 'hunts', from: spot, ...h }); } } }
    for (const ring of [1, 2, 3] as Ring[]) { const here = crew.filter(k => up(s, k) && ringOf(H[k].at) === ring); if (!here.length || ring <= lit(s)) continue; const pay = lightFrom(s, here); if (pay) { for (let i = 0; i < pay.cost; i++) H[[...here].sort((a, b) => H[b].gems - H[a].gems)[0]].gems--; e.push({ type: 'light', ring, ...pay }); } else { e.push({ type: 'dark', ring }); for (const k of here) hurt(k, BOARD.dark, 'dark'); } }
    const value = d6(s); e.push({ type: 'roll', why: 'sea', value, bonus: s.round, need: rules.darkAt, hero: null });
    const holds = value + s.round >= rules.darkAt ? crew.find(k => H[k].waits && !H[k].lost) : undefined;
    if (holds) { H[holds].waits = false; e.push({ type: 'seaHeld', hero: holds }); }
    else if (value + s.round >= rules.darkAt && s.edge <= lit(s)) { s.rises++; e.push({ type: 'lightHolds', ring: s.edge, last: s.rises >= BOARD.rises }); }
    else if (value + s.round >= rules.darkAt) {
      s.rises++; const ring = s.edge; e.push({ type: 'seaRises', ring }); s.awake = s.awake.filter(x => ringOf(x) !== ring); for (const x of Object.keys(s.still ?? {})) if (ringOf(x) === ring) delete s.still![x];
      for (const k of crew) { const h = H[k]; if (h.lost || h.home || ringOf(h.at) !== ring) continue; const held = crew.some(q => H[q].back === k && up(s, q)); if (!held && s.away?.includes(k) && !(h.mask && h.hp > 0)) { shelter(k); continue; } if (h.hp <= 0 && !held) { lose(k); continue; } if (h.mask && h.hp > 0) { h.mask = false; h.at = MARKET; const f = h.back; arrive(k); e.push({ type: 'maskWake', hero: k }); if (f) { H[f].at = MARKET; arrive(f); } continue; }
        /* a gem lights the way out */
        if (s.chapter && h.hp > 0 && h.gems) { h.gems--; h.at = inward(h.at); e.push({ type: 'gemLight', hero: k, to: h.at }); if (h.at === MARKET) arrive(k); continue; }
        const dropped = spill(k); h.at = inward(h.at); e.push({ type: 'swept', hero: k, to: h.at, dropped }); if (h.hp > 0) hurt(k, RULES.seaWounds, 'sea'); if (h.at === MARKET) arrive(k); }
      s.edge = (ring - 1) as Ring; look();
    } else e.push({ type: 'seaWaits' });
    const waiting = crew.every(k => H[k].home || H[k].lost || H[k].at === MARKET); if (!s.edge || s.rises >= BOARD.rises || crew.every(k => H[k].home || H[k].lost) || (waiting && s.round > 2)) return endEbb(); if (!crew.some(k => up(s, k))) return abandon();
    s.bolts = []; s.round++; /* whoever hit a guard is still off balance when the next round starts */ s.off = held.filter(o => up(s, o.by) && H[o.by].at === o.at); s.breathUsed = s.gloveUsed = false; for (const k of crew) { H[k].guard = false; H[k].actions = up(s, k) ? Math.max(1, actionsOf(s, k) - (H[k].slow ? 1 : 0)) : 0; H[k].slow = false; H[k].spent = false; H[k].swift = H[k].gift === 'T3'; H[k].reread = H[k].gift === 'I2'; } e.push({ type: 'round', round: s.round });
  };
  switch (action.type) {
    case 'buy': { const k = action.hero, h = H[k], price = action.pay === 'memory' ? action.forget : action.pay; h.god = action.god; const gift = h.gift = offer(s, action.god); if (price === 'spoon') { const q = H[spoonWith(s)!]; q.relics = q.relics.filter(r => r !== 'S'); } else if (price === 'word') h.debt += COST.word; else h.sold.push(price); if (gift === 'A') h.shield += RULES.anselHits; if (gift === 'I') h.mask = true; if (gift === 'A2') h.stand = true; if (gift === 'I2') h.reread = true; if (gift === 'K2') h.latch = (h.latch ?? 0) + GIFT.latch; if (gift === 'T3') h.swift = true; if (gift === 'O3') h.post = true; if (gift === 'N') h.waits = true; if (gift === 'N2') h.again = GIFT.again; if (gift === 'N3') h.spare = (h.spare ?? 0) + GIFT.spare; if (gift === 'S3') { h.brawn = true; h.max += GIFT.brawn; h.hp = h.max; } h.actions = actionsOf(s, k); if (price === 'year') { h.lent = shares(s, k); if (h.lent) h.sold.pop(); h.max--; h.hp = h.max; } e.push({ type: 'bought', hero: k, god: action.god, gift, pay: price }); break; }
    case 'join': { const k = action.hero, fresh = !H[k]; if (fresh) H[k] = recruit(0); s.bench = resting(s).filter(q => q !== k); s.crew = HEROES.filter(q => q === k || crew.includes(q)); regroup(s); if (s.sun === 'bright') { H[k].meal = true; H[k].max += DEALS.meal; H[k].hp = H[k].max; } wakeUp(s, k); aim(s, k); e.push({ type: 'joined', hero: k, fresh }); break; }
    case 'stay': { const k = action.hero, h = H[k]; if (h.meal) { h.meal = false; h.max -= DEALS.meal; h.hp = h.max; } s.crew = crew.filter(q => q !== k); s.bench = [...resting(s), k]; regroup(s); e.push({ type: 'stayed', hero: k }); break; }
    case 'favour': { const h = H[action.hero], chest = s.chapter!.chest!; chest.gems -= favourCost(s, action.god); chest.sold.push(action.god); (h.favours ??= []).push(action.god); if (action.god === 'A') h.shield += DEALS.shield; if (action.god === 'K') h.latch = (h.latch ?? 0) + 1; if (action.god === 'T') h.swift = true; if (action.god === 'N') h.spare = (h.spare ?? 0) + DEALS.spare; if (action.god === 'G') show(shuffle(s, inRing(1).map(x => x.id).filter(id => steps(MARKET, id, waysOf(s)) <= DEALS.close && !personAt(s, id))).slice(0, DEALS.shows)); h.actions = actionsOf(s, action.hero); e.push({ type: 'favour', hero: action.hero, god: action.god }); break; }
    case 'shard': { const h = H[action.hero]; s.chapter!.chest!.gems -= DEALS.shard; (h.shards ??= []).push(action.what); if (action.what === 'health') { h.max++; h.hp = h.max; } e.push({ type: 'sharded', hero: action.hero, what: action.what }); break; }
    case 'regain': { const h = H[action.hero]; s.chapter!.chest!.gems -= DEALS.back; h.sold.splice(h.sold.lastIndexOf(action.what), 1); if (action.what === 'year') { h.max++; h.hp = h.max; } e.push({ type: 'regained', hero: action.hero, what: action.what }); break; }
    case 'deal': { const d = dealOf(s, action.hero)!; d.said = action.yes; if (action.yes) { if (d.gift === 'A2') H[action.hero].stand = true; if (d.gift === 'I') H[action.hero].mask = true; } e.push({ type: 'dealt', hero: action.hero, god: d.god, yes: action.yes }); break; }
    case 'keep': s.hidden![action.hero]!.keep = action.gems; e.push({ type: 'keeps', hero: action.hero, gems: action.gems }); break;
    case 'pocket': { const c = s.choosing, k = action.hero; s.hidden![k]!.pocket--; if (action.on === 'debt') { H[k].debt--; if (c && c.start.debt[k]) c.start.debt[k]!--; } else { c!.pool++; c!.start.pool++; } break; }
    case 'setOut': s.phase = 'dive'; if ('far' in action) for (const k of crew) H[k].at = CHAPTER.gate; e.push({ type: 'setOut' }); break;
    case 'walk': { const k = action.hero, h = H[k], r = route(s, k, action.to)!, fled = enemyAt(s, h.at); h.actions -= r.cost; h.swift = false; h.guard = false; h.at = action.to; if (h.back) H[h.back].at = action.to; e.push({ type: 'walked', hero: k, path: r.path, fled, friend: h.back }); if (h.leads && r.path.some(id => id === MARKET || doorsteps(s).includes(id))) save(k); track(k, r.path); if (action.to === MARKET) { const f = h.back; arrive(k); if (f) arrive(f); h.back = null; } look(); settle(); break; }
    case 'search': {
      const k = action.hero, h = H[k], at = h.at, odds = oddsAt(s, at, k), first = !s.searched.includes(at), dry = !s.gems[ringOf(at)] || s.empty.includes(at); h.actions--; if (first) s.searched.push(at);
      const after = () => { seek(k, at, first); if (first) did('search', k, at); const key = s.tasks.find(t => t.id === 'key' && t.at.includes(at) && !taskDone(t)); if (key) { if (s.keys.includes(at)) did('key', k, at); else key.at = key.at.filter(x => x !== at); } };
      if (dry) { e.push({ type: 'nothing', hero: k }); after(); break; }
      let seen_ = s.shown?.[at]; if (seen_) delete s.shown![at];
      const roll = () => { const v = seen_ ?? die(k); seen_ = undefined; e.push({ type: 'roll', why: 'search', value: v, bonus: 0, need: 0, hero: k, found: v <= odds.enemy ? 'enemy' : v < odds.gems ? 'nothing' : 'glow' }); return v; };
      let value = roll(); if (h.reread && value < odds.gems) { h.reread = false; e.push({ type: 'reread', hero: k }); value = roll(); } const relic = s.relicDeck[s.relicDeck.length - 1] as RelicId | undefined;
      if (value <= odds.enemy) wake(k); else if (value < odds.gems) e.push({ type: 'nothing', hero: k });
      else if (value >= odds.relic && relic && load(h) + RELIC[relic].size <= RULES.capacity) { s.empty.push(at); s.relicDeck.pop(); h.relics.push(relic); e.push({ type: 'relic', hero: k, relic }); if (relic !== 'P' && RELIC[relic].match !== k) heal(k, 1); if (relic === 'P' && k === 'L' && crew.some(q => H[q].sold.length && !H[q].lost)) s.phase = 'page'; }
      else if (take(k, odds.finds)) s.empty.push(at);
      after(); break;
    }
    case 'dig': { const k = action.hero, h = H[k], at = h.at, o = digOdds(s, k), value = (h.actions--, (s.dug ??= []).push(at), die(k)); e.push({ type: 'digs', hero: k }, { type: 'roll', why: 'search', value, bonus: 0, need: 0, hero: k, found: value <= o.enemy ? 'enemy' : value < o.gems ? 'nothing' : 'glow' }); if (value <= o.enemy) { if (wake(k)) (s.bare ??= []).push(at); } else if (value < o.gems) e.push({ type: 'nothing', hero: k }); else take(k, o.finds); break; }
    case 'listen': { const k = action.hero, h = H[k], spot = h.at, was = learned(s); h.actions -= MOVES.listen.cost; e.push({ type: 'listens', hero: k, spot }); s.off = s.off.filter(o => o.at !== spot); gone(spot, k); s.heard = (s.heard ?? 0) + MOVES.listen.places; if (Math.floor(learned(s) / CHAPTER.clueEvery) > Math.floor(was / CHAPTER.clueEvery)) clue(k); break; }
    case 'spend': { const h = H[action.hero]; h.gems--; h.spent = true; h.actions += MOVES.gem.act; e.push({ type: 'spends', hero: action.hero, on: 'act' }); break; }
    case 'fight': { const h = H[action.hero], gem = 'gem' in action; h.actions--; if (gem) { h.gems--; h.spent = true; e.push({ type: 'spends', hero: action.hero, on: 'hit' }); } s.fight = { hero: action.hero, target: action.hero, ...(gem ? { gem } : {}) }; rollFight(); break; }
    case 'sharedBreath': s.breathUsed = true; s.fight!.target = 'B'; rollFight(); break;
    case 'again': { const k = s.fight!.hero; H[k].again!--; e.push({ type: 'again', hero: k }); rollFight(); break; }
    case 'bolt': (s.bolts ??= []).push(H[action.hero].at); e.push({ type: 'bolted', hero: action.hero, spot: H[action.hero].at }); break;
    case 'spare': { const h = H[action.hero], count = h.spare!; h.spare = 0; h.actions += count; e.push({ type: 'extra', hero: action.hero, count }); break; }
    case 'post': { const h = H[action.hero], count = Math.min(GIFT.post, h.gems); h.post = false; h.gems -= count; s.chapter!.finds!.sent += count; e.push({ type: 'posted', hero: action.hero, count }); break; }
    case 'neverFull': H.R.gems--; win(true); break;
    case 'takeWounds': lost(); break;
    case 'forgetMe': H.L.forgetMe--; if (bossAt(s) === H.L.at) { e.push({ type: 'slipped', hero: 'L', how: 'forgetMe', spot: H.L.at }); land('L'); break; } e.push({ type: 'slipped', hero: 'L', how: 'forgetMe', spot: H.L.at }); gone(H.L.at, 'L'); if (H.L.rank) take('L', prize(s, 'L')); break;
    case 'glove': s.gloveUsed = true; H.B.actions--; if (bossAt(s) === H.B.at) { e.push({ type: 'slipped', hero: 'B', how: 'glove', spot: H.B.at }); heal('B', 2); land('B'); break; } e.push({ type: 'slipped', hero: 'B', how: 'glove', spot: H.B.at }); gone(H.B.at, 'B'); heal('B', 2); break;
    case 'kindness': { const spot = kindTo(s)!; H.B.kindness--; H.B.actions--; if (spot === bossAt(s)) { e.push({ type: 'slipped', hero: 'B', how: 'kindness', spot }); land('B'); break; } e.push({ type: 'slipped', hero: 'B', how: 'kindness', spot }); gone(spot, 'B'); ease('B'); take('B', prize(s, 'B')); did('beat', 'B', spot); break; }
    case 'lift': H[action.hero].actions--; H[action.hero].back = action.friend; e.push({ type: 'lifted', hero: action.hero, friend: action.friend }); break;
    case 'light': { const h = H[action.hero]; h.actions--; h.gems -= BOARD.tasks.gem; e.push({ type: 'lit', hero: action.hero, spot: h.at }); did('lamp', action.hero); break; }
    case 'rest': { const h = H[action.hero]; h.actions--; s.rests = s.rests.filter(x => x !== h.at); e.push({ type: 'rested', hero: action.hero }); heal(action.hero, BOARD.rest); break; }
    case 'pick': { H[action.hero].actions--; errandOf(s)!.by = action.hero; e.push({ type: 'picked', hero: action.hero }); break; }
    case 'deliver': H[action.hero].actions--; did('errand', action.hero); break;
    case 'lead': { const t = jobOf(s, 'rescue')!, h = H[action.hero]; h.actions--; h.leads = true; t.by = action.hero; t.at = doorsteps(s); e.push({ type: 'leads', hero: action.hero, spot: h.at }); break; }
    case 'help': { const t = jobOf(s, 'choose')!, h = H[action.hero], other = t.all!.find(x => x !== h.at)!, heals = t.all![1] === h.at; h.actions--; (s.chapter!.alone ??= []).push(other); t.at = [h.at]; e.push({ type: 'helped', hero: action.hero, spot: h.at, other, heals }); did('choose', action.hero); if (heals) { for (const k of crew) if (up(s, k)) heal(k, CHAPTER.help); } else if (!clue(action.hero)) take(action.hero, CHAPTER.thanks); break; }
    case 'ask': { const f = s.chapter!.finds!, x = secrets(s), what = action.about === 'spoon' ? 'spoon' as const : shuffle(s, x.filter(w => w !== 'spoon'))[0]; H[action.hero].actions--; f.done = true; f.known.push(what); e.push({ type: 'told', hero: action.hero, what, spot: what === 'spoon' ? f.spoon! : WAYS[what].far }); break; }
    case 'loaf': { const h = H[action.hero]; h.gems -= FINDS.loaf.cost; h.loaf = true; s.chapter!.finds!.done = true; e.push({ type: 'loaf', hero: action.hero }); break; }
    case 'eat': H[action.hero].loaf = false; e.push({ type: 'ate', hero: action.hero }); heal(action.hero, FINDS.loaf.heals); break;
    case 'send': { const f = s.chapter!.finds!, home = action.gems - FINDS.porter.keeps; H[action.hero].gems -= action.gems; f.sent += home; f.done = true; e.push({ type: 'sent', hero: action.hero, count: action.gems, home }); break; }
    case 'take': { const f = s.chapter!.finds!, h = H[action.hero], at = h.at; h.actions--; f.spoon = null; f.known = f.known.filter(x => x !== 'spoon'); h.relics.push('S'); s.awake.push(at); (s.still ??= {})[at] = { kind: 'guest', took: 0 }; e.push({ type: 'took', hero: action.hero, spot: at }, { type: 'enemy', hero: action.hero, spot: at }); break; }
    case 'open': H[action.hero].actions--; s.chapter!.finds!.ways.push(action.way); e.push({ type: 'wayOpen', hero: action.hero, way: action.way }); look(); break;
    case 'call': H[action.hero].actions--; if (action.spot === bossAt(s)) { trip(action.spot, action.hero); e.push({ type: 'taunted', hero: action.hero }); break; } come(action.spot, action.hero, 'called'); trip(H[action.hero].at, action.hero); break;
    case 'guard': H[action.hero].actions--; H[action.hero].guard = true; e.push({ type: 'guards', hero: action.hero }); break;
    case 'give': H[action.hero].gems -= action.gems; H[action.to].gems += action.gems; e.push({ type: 'gave', hero: action.hero, to: action.to, gems: action.gems, relic: null }); break;
    case 'pass': { const a = H[action.hero].relics, b = H[action.to].relics; a.splice(a.indexOf(action.relic), 1); b.push(action.relic); e.push({ type: 'gave', hero: action.hero, to: action.to, gems: 0, relic: action.relic }); break; }
    case 'endRound': if (crew.some(k => canTakePain(s, k))) s.phase = 'pain'; else endRound(); break;
    case 'takePain': { heal(action.from, action.wounds); free(action.from); const b = H.B; b.hp = Math.max(0, b.hp - action.wounds); e.push({ type: 'wound', hero: 'B', count: action.wounds, cause: 'pain' }); collapse('B'); endRound(); break; }
    case 'skipPain': endRound(); break;
    case 'restore': { const h = H[action.hero]; if (h.sold.pop() === 'year') { h.max++; if (h.hp > 0) h.hp++; } s.phase = 'dive'; e.push({ type: 'restored', hero: action.hero }); break; }
    case 'burn': s.choosing!.pool--; s.fed++; e.push({ type: 'burned' }); break;
    case 'pay': if (s.choosing!.credit) s.choosing!.credit--; else s.choosing!.pool--; H[action.hero].debt--; e.push({ type: 'paid', hero: action.hero }); break;
    case 'sell': { const c = s.choosing!; c.relics.splice(c.relics.indexOf(action.relic), 1); c.sold.push(action.relic); c.credit += RELIC[action.relic].size; e.push({ type: 'sold', relic: action.relic }); break; }
    case 'resetChoice': { const c = s.choosing!; Object.assign(c, { pool: c.start.pool, credit: 0, relics: [...c.start.relics], sold: [] }); if (s.chapter?.chest) s.chapter.chest.gems = c.start.chest ?? s.chapter.chest.gems; s.fed = 0; for (const k of crew) H[k].debt = c.start.debt[k]!; for (const k of resting(s)) H[k].debt = c.start.debt[k] ?? H[k].debt; break; }
    case 'fetch': s.chapter!.chest!.gems--; s.choosing!.pool++; e.push({ type: 'fetched' }); break;
    case 'finish': dawn(); break;
    case 'rise': { const h = H[action.hero]; h.rank++; s.dawn!.rose = action.hero; if (s.chapter) s.chapter.owed = s.chapter.owed.filter(k => k !== action.hero); if (action.hero === 'B' && h.rank === 2) h.max += RANK.health; e.push({ type: 'rose', hero: action.hero, rank: h.rank }); break; }
    case 'nextNight': nextNight(); break;
    case 'stop': s.phase = 'end'; e.push({ type: 'finished' }); break;
  }
  if (s.phase === 'dive') show(crew.filter(k => up(s, k) && H[k].gift === 'G').flatMap(k => nextTo(H[k].at, waysOf(s))));
  s.off = s.off.filter(o => enemyAt(s, o.at)); tally(s, e); return { state: s, events: e };
}
/** Everything that just happened counts towards somebody's hidden goal. A gem given back is not a gem given. */
function tally(s: BState, e: BEvent[]) {
  if (!s.hidden || s.bared) return; const add = (k: HeroId, aim: AimId, n = 1) => { const x = s.hidden![k]; if (x?.aim === aim) x.have = Math.max(0, x.have + n); };
  for (const x of e) {
    if (x.type === 'fightWon') add(x.hero, 'hunter'); if (x.type === 'clue') add(x.hero, 'finder'); if (x.type === 'digs') add(x.hero, 'digger'); if (x.type === 'spends') add(x.hero, 'burner'); if (x.type === 'bossFalls') add(x.hero, 'final'); if (x.type === 'fell') add(x.hero, 'proud', -1);
    if (x.type === 'gave' && x.gems) { add(x.hero, 'giver', x.gems); add(x.to, 'giver', -x.gems); } if (x.type === 'home' && s.crew.filter(k => hero(s, k).home).length === 1) add(x.hero, 'early');
  }
}
/** How it stands. `won` is all three marks after the last night. `lives` is a city that still has a sun, and someone to carry gems to it. */
export function result(s: BState) {
  const all = [...s.gone, ...s.crew, ...resting(s)], lost = all.filter(k => hero(s, k).lost), owing = roster(s).filter(k => hero(s, k).debt > 0), lives = s.sun !== 'out' && lost.length < all.length, sun = s.sun === 'bright' || s.sun === 'blazing', home = !lost.length, debts = !owing.length && !lost.length, through = lives && (s.chapter ? !!s.chapter.opened : s.night >= BOARD.nights);
  return { lost, owing, sun, home, debts, lives, through, marks: through ? [sun, home, debts].filter(Boolean).length : 0, won: through && sun && home && debts };
}
/** A chapter saved before there was a chest gets an empty one. A chapter saved before there was anything to find gets a table with the Spoon on it. Somebody will be out from the next night on. */
function furnish(old: BState): BState { if (!old.chapter) return old; const s = old.chapter.chest ? old : { ...old, chapter: { ...old.chapter, chest: emptyChest() } }; if (s.chapter!.finds) return s; const n = structuredClone(s), free = n.relicDeck.includes('S'); n.relicDeck = n.relicDeck.filter(r => r !== 'S'); n.chapter!.finds = { spoon: free ? TABLES[Math.abs(n.seed) % TABLES.length] : null, known: [], ways: [], person: null, done: false, sent: 0 }; return n; }
/** Opens a game saved by an earlier version: one night before the sun had stages, three nights without omens, a crew that could not work together yet, or three nights without a chapter. */
export function mend(old: unknown): BState | null {
  let s = old as (Omit<BState, 'version'> & { version: number }) | null; if (!s || s.phase === 'end' || (s.version === 2 && s.phase === 'choose')) return null; if (s.version === 6) return furnish(s as BState); if (s.version === 5) return { ...s, version: 6, chapter: null } as BState; if (![2, 3, 4].includes(s.version)) return null;
  const was = s.version; if (was === 2) s = { ...s, night: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 3 - s.edge }; const n = { ...structuredClone(s), version: 6, chapter: null, off: [] } as BState; if (was < 4) Object.assign(n, { omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] } });
  for (const k of [...n.gone, ...n.crew]) n.heroes[k] = Object.assign({ ...FRESH, rank: 0 }, n.heroes[k], was < 4 ? { gift: n.heroes[k]!.god } : {}); if (was < 4) { if (n.dawn) n.dawn.rose = null; fate(n); n.omens = n.omens.slice(n.night - 1); } return n;
}
