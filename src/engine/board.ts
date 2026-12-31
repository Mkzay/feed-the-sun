import { MARKET, NEXT, WAYS, WAY_IDS, endsOf, inRing, inward, nextTo, pathTo, reach, ringOf, roadOf, steps, wayRing, type Change, type Ring, type RoadId, type WayId } from './board-map.ts';
import { fair, wayIn, worthShutting } from './roads.ts';
import { CALLS, CLUES, ERRANDS, GUESTS, HIDING, KEEPSAKES, RESCUES, TABLES, TRAILS, TURNED, type NameId } from './clues.ts';
import { BELLS, CARTS, CURTAINS, FLOWERS, NURSES, ROLLERS, SLEEPERS, SLEEPER_IDS, YARD, guesses, type SleeperId } from './ward.ts';
import { BOOKMARKS, CARD_IDS, ECHO_SPOT, NAME_CARDS, PROOF_FROM, PROOF_TO, REDACTEDS, SLIP_FROM, SLIP_TO, TRAY_SPOT, type CardId } from './archive.ts';
import { d6, shuffle } from './random.ts';
import { ALL_GODS, GODS, HEROES, LONG, RELIC, RELIC_IDS, RULES, STOCK } from './rules.ts';
import type { FirstGod, GiftId, GodId, HeroId, Kind, OmenId, Price, RelicId } from './types.ts';

/** The game: one to three heroes, walking from place to place, for as many nights as it takes to open a ring's gate. Every number is here.
 *  "The sea" in this code is the sea of darkness around the city. It is not water. */
export interface Size { actions: number; carry: number; /** Gems for a bright sun on the first night, and how many more each night after. */ burns: number; grows: number; gems: [number, number, number, number]; /** How much better a lone hero hides: taken off the rolls that wake an enemy. */ hush: number; /** How much harder an enemy is to beat for a crew. */ tough: number; /** How many rounds sooner the dark comes for a big crew: they get more done in each. */ soon?: number }
export const BOARD = {
  /** How far one action walks, and how far with a fallen friend on your back. */
  stride: 2, burden: 1,
  /** What each friend standing with you adds to a fight roll. */
  help: 2, /** Friends who can help in one fight. */ helpers: 2,
  /** Teamwork. How far away a hero can call an enemy from, how much a guard takes off a hit, what an enemy caught off balance adds to a friend's roll, and how much safer a search is with a friend close by. Each hero is best at one of them. */
  team: { call: 3, callFar: 6, guard: 1, guardBest: 2, off: 1, offBest: 2, watch: 1, watchBest: 2 },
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
  rests: [0, 3, 4, 5], rest: 2,
  /** Quiet and risky places on each ring. The rest are plain. They move every game. */
  quiet: [0, 6, 7, 9], risky: [0, 7, 9, 11],
  size: {
    1: { actions: 4, carry: 11, burns: 7, grows: 1, gems: [0, 7, 6, -1], hush: 1, tough: 0 },
    2: { actions: 3, carry: 8, burns: 7, grows: 1, gems: [0, 8, 7, -1], hush: 0, tough: 1 },
    3: { actions: 2, carry: 7, burns: 8, grows: 1, gems: [0, 10, 8, -1], hush: 0, tough: 1 },
    4: { actions: 3, carry: 7, burns: 9, grows: 1, gems: [0, 12, 10, -1], hush: 0, tough: 1, soon: 1 },
    5: { actions: 3, carry: 7, burns: 10, grows: 1, gems: [0, 14, 12, -1], hush: 0, tough: 1, soon: 2 },
    6: { actions: 3, carry: 7, burns: 10, grows: 1, gems: [0, 16, 14, -1], hush: 0, tough: 2, soon: 2 },
    7: { actions: 3, carry: 7, burns: 11, grows: 1, gems: [0, 18, 16, -1], hush: 0, tough: 2, soon: 3 },
    8: { actions: 3, carry: 7, burns: 12, grows: 1, gems: [0, 20, 18, -1], hush: 0, tough: 2, soon: 3 },
    9: { actions: 3, carry: 7, burns: 13, grows: 1, gems: [0, 22, 20, -1], hush: 0, tough: 2, soon: 3 },
  } as Record<number, Size>,
};
/** Cursed & Blessed round-based fate rules. */
export const FATE = { rounds: 2, huntBonus: 2 };
/** A ring told as a chapter: clues, a hidden key, a boss at the gate, and a gate that then stays open for good. Only Ring 1 has one so far. */
export const CHAPTER = {
  /** Every so many places searched in a night, there is a clue, whatever the dice say. The dark leaves only so many behind each night, and nobody knows what to look for until they have enough of them. */
  clueEvery: 4, perNight: 2, enough: 3,
  /** How much more easily a search wakes something in a street the dark has taken. */ gloom: 1,
  /** How much of what is left a clue should leave standing. A new game hides the key at least this far from the last one. */
  keeps: .6, apart: 3,
  /** Where the boss waits. */
  gate: '1:1',
  /** For each size of crew: the roll that lands a hit, how many hits it takes, over as many nights as they like, and what the boss does to one hero beside it when the round ends. */
  boss: { 1: { need: 4, hits: 4, strike: 2 }, 2: { need: 6, hits: 6, strike: 2 }, 3: { need: 6, hits: 12, strike: 2 }, 4: { need: 7, hits: 16, strike: 2, many: 2 }, 5: { need: 7, hits: 18, strike: 2, many: 2 }, 6: { need: 7, hits: 20, strike: 2, many: 2 }, 7: { need: 7, hits: 22, strike: 2, many: 3 }, 8: { need: 7, hits: 24, strike: 2, many: 3 }, 9: { need: 7, hits: 26, strike: 2, many: 3 } } as Record<number, { need: number; hits: number; strike: number; /** How many heroes it hits each round, if not one. */ many?: number }>,
  gems: { 1: 9, 2: 10, 3: 12, 4: 15, 5: 18, 6: 21, 7: 24, 8: 27, 9: 30 } as Record<number, number>,
  /** New debt each night. The sun asks for this many gems more once the crew has spent this many nights in a ring. */
  debt: 1, patience: 3, hunger: 1,
  /** The two enemies that never move. How close a hero has to be for one to take a gem, and for the other to cost them an action. */
  guest: 2, turned: 1,
  /** How much of the boss's line has gone home when somebody steps out of it, and when it asks for something to eat. */
  steps: 1 / 3, asks: 2 / 3,
  /** While the gate is shut, the dark takes Ring 1 street by street: first the places by the wall, then the middle ones, and last the ones close to the city. A bright sun stops it at the middle, and a dim one close to the city. */
  wall: ['1:1', '1:6', '1:7', '1:10', '1:11', '1:20', '1:22', '1:26'], middle: ['1:3', '1:8', '1:9', '1:12', '1:14', '1:15', '1:17', '1:18', '1:19', '1:21', '1:25'],
  /** How many rounds earlier it comes in for each of them than it would for a whole ring. */
  sooner: [3, 1, 0], /** Never before round 3, however big the crew is. */ calm: 9,
  /** The sun is never out after one bad night, and the gods lend nothing new while it is low. */
  ember: 1, mercy: 1,
  /** An unpaid debt, or a year sold to a god, takes a health for good, but never leaves a hero with less than this. */
  least: 3,
  /** Small jobs on offer each night, and what they pay. */
  jobs: 2, hush: 1, thanks: 2, rescue: 2, trail: 2, help: 2,
  /** What a beaten enemy was carrying. Less than a good search finds, so nobody is glad to wake one. */
  prize: 1,
};
/** Ring 2, the Pale Ward: a whole district whose trade was medicine. Nobody hid its key. The Matron carries it on their rounds, so the crew learns where they stop, and meets them there. */
export const WARD = {
  gate: '2:29', in: '2:0',
  /** How many places are on the Matron's round, one for each round of the night, and how many of them the crew has to know before they can ask for the key. */
  stops: 6, enough: 3,
  /** Being put to bed: what it heals, and how much more a rest heals here. */
  tuck: 1, rest: 1,
  /** Lamps that can be lit for a gem. Each lights its own place and the ones beside it, for everybody, until morning. */
  lamps: ['2:5', '2:11', '2:17', '2:26', '2:31'], lamp: 1,
  /** Two rivers cut the town in three. While the gate is shut, the dark takes the lower town first. */
  wall: ['2:25', '2:26', '2:27', '2:28', '2:29', '2:30', '2:31', '2:32', '2:33'], middle: ['2:14', '2:15', '2:16', '2:17', '2:18', '2:19', '2:20', '2:21', '2:22', '2:23', '2:24'],
  /** The Procession hits for this much and carries whoever it hits 1 place farther out. The Bandage Roller wraps first, and only hits somebody who is wrapped already. The Night Nurse makes hurt heroes this close lose an action. */
  bearers: 1, roller: 2, nurse: 2,
  /** What a sleeper who wakes gives: gems, or health for everyone beside the bed. And what each small job pays. */
  wakes: { gems: 2, heal: 2 }, pays: { lamps: 3, flowers: 2, cart: 3, doctor: 2, air: 2 }, jobs: 2,
  /** The boss, for each size of crew. */
  boss: { 1: { need: 5, hits: 5, strike: 2 }, 2: { need: 7, hits: 9, strike: 2 }, 3: { need: 7, hits: 15, strike: 2 }, 4: { need: 7, hits: 20, strike: 2, many: 2 }, 5: { need: 7, hits: 23, strike: 2, many: 2 }, 6: { need: 7, hits: 26, strike: 2, many: 2 }, 7: { need: 7, hits: 28, strike: 2, many: 3 }, 8: { need: 7, hits: 31, strike: 2, many: 3 }, 9: { need: 7, hits: 34, strike: 2, many: 3 } } as Record<number, { need: number; hits: number; strike: number; many?: number }>,
  gems: { 1: 12, 2: 13, 3: 15, 4: 18, 5: 22, 6: 25, 7: 29, 8: 32, 9: 36 } as Record<number, number>,
  /** What clearing a shut road costs here, and pays. */
  clear: 2,
};
/** Ring 3, the Blank Archives: a district whose trade was books, printing, names and records. Three matching Fading Vaults hide the key, and the key shifts between unheld ones until two are pinned empty. */
export const ARCHIVE = {
  gate: '3:40', in: '3:0',
  upper: Array.from({ length: 13 }, (_, i) => `3:${i}`),
  middle: Array.from({ length: 14 }, (_, i) => `3:${i + 13}`),
  wall: Array.from({ length: 14 }, (_, i) => `3:${i + 27}`),
  /** Seven Reading Lamps (2 upper, 3 middle, 2 lower). Lighting one lights its spot and neighbours, holds them still, and reveals that third's vault. */
  lamps: ['3:5', '3:9', '3:15', '3:19', '3:23', '3:30', '3:35'], lamp: 1,
  /** Free Reading Lamps granted each night by how bright the sun is in the morning. */
  freeLamps: { out: 0, guttering: 0, dimming: 1, bright: 2, blazing: 2 } as Record<Sun, number>,
  /** Any 2 searches in a third reveal its vault, whatever the dice say, with no per-night limit. */
  searchesPerThird: 2, fadeCount: 3, readBonus: 2, clear: 2, chestBonus: 4, strike: 2, fightWounds: 2,
  /** What a recovered Lost Name Card gives once, what each Ring 3 small job pays, how many jobs per night, and how long a tidied card tray steadies its third. */
  cardHelp: { gems: 2, heal: 2 },
  pays: { lamps3: 3, proof: 2, echo: 2, tray: 1, slip: 2 },
  jobs: 2, trayRounds: 2,
  boss: { 1: { need: 5, hits: 6, strike: 2 }, 2: { need: 7, hits: 10, strike: 2 }, 3: { need: 7, hits: 11, strike: 2 }, 4: { need: 7, hits: 16, strike: 2, many: 2 }, 5: { need: 7, hits: 22, strike: 2, many: 2 }, 6: { need: 7, hits: 28, strike: 2, many: 2 }, 7: { need: 7, hits: 34, strike: 2, many: 3 }, 8: { need: 7, hits: 40, strike: 2, many: 3 }, 9: { need: 7, hits: 46, strike: 2, many: 3 } } as Record<number, { need: number; hits: number; strike: number; many?: number }>,
  gems: { 1: 15, 2: 16, 3: 20, 4: 24, 5: 29, 6: 34, 7: 38, 8: 42, 9: 46 } as Record<number, number>,
};
/** `vaults` holds one Fading Vault per third; `keyAt` is where the key sits now and is never sent to any device. Pinned empty vaults (`ruled`) stay held across nights until someone takes the key. */
export interface Archive { vaults: [string, string, string]; known: string[]; keyAt: string; found: boolean; ruled: string[]; locked: string; counts: [number, number, number]; checked: string[]; lamps: string[]; freeUsed: number; pins: string[]; fading: string[]; slips: HeroId[]; filed: HeroId[]; readRound: number; landed: number; struck?: Partial<Record<HeroId, number>>; opened: number | null; /** Bryn asked the crew at Ring 2's open gate. */ asked?: boolean; /** Lost Name Cards recovered so far (persist across nights). */ cards?: CardId[]; /** Last night's small jobs. */ last?: TaskId[]; /** Spilled card tray steadied this third's non-vault spots until `until`. */ steady?: { third: 0 | 1 | 2; until: number } | null; /** Spots steadied for the rest of the round by reading an empty street. */ steadied?: string[] }
/** `route` is the Matron's round, and `start` is where on it they begin tonight. Neither is shown until the crew knows enough. `known` are the stops the crew has learned. */
export interface Ward { route: string[]; start: number; known: string[]; met: boolean; landed: number; struck?: Partial<Record<HeroId, number>>; opened: number | null; lamps: string[]; /** Sleepers the crew has found, the ones who are awake, and the ones who heard a wrong name tonight. */ beds?: SleeperId[]; woken?: SleeperId[]; wrong?: SleeperId[]; /** Sleepers whose name the Bell-Ringer has told. */ told?: SleeperId[]; /** Greta has asked the crew to look for Nell. */ asked?: boolean; /** Last night's small jobs. */ last?: TaskId[] }
/** The kinds of enemy. In Ring 1 the Unnamed follows and hits, the Hollow Guest never moves and takes gems, and the Turned Away never moves and slows people down.
 *  In Ring 2 the Procession follows the most hurt hero and carries them farther out, the Bandage Roller follows and wraps, and the Night Nurse never moves and puts hurt heroes to sleep.
 *  In Ring 3 the Empty Ruler follows, hits and silences the first hero power; the Bookmark tags a hero with its ribbon and pulls them back; the Redacted copies the nearest hero's last basic action. */
export type Foe = 'unnamed' | 'guest' | 'turned' | 'bearers' | 'roller' | 'nurse' | 'ruler' | 'bookmark' | 'redacted';
/** The ones that follow. */
export const roams = (f: Foe) => f === 'unnamed' || f === 'bearers' || f === 'roller' || f === 'ruler' || f === 'redacted';
/** `key` is where it is hidden, and is never shown. `hunted` holds every place searched for it since the crew knew what to look for. `given` is tonight's clues, and `landed` is every hit on the boss so far. It never heals. */
export interface Chapter { key: string; hunted: string[]; clues: { id: string; at: string }[]; found: boolean; given: number; landed: number; /** Who landed them. Missing in older saved games. */ struck?: Partial<Record<HeroId, number>>; /** The night the gate was opened. */ opened: number | null; /** The first night in this ring, and how much hungrier the sun was by then. */ since: number; hunger: number; /** Heroes who have a step on their path to take. */ owed: HeroId[]; /** Missing in games saved before there was anything to find. */ finds?: Finds; /** Last night's small jobs, so tonight's are different. */ last?: TaskId[]; /** Where nobody came. They are Turned Away now. */ alone?: string[]; /** Missing in games saved before there was a chest. */ chest?: Chest; /** Who the crew has found out about, from the bread queue. Missing until they find the first. */ names?: NameId[] }
/** The people who never left, and where each can be found: three in Ring 1, three in Ring 2, and three in Ring 3. */
export type PersonId = 'lamplighter' | 'baker' | 'porter' | 'ringer' | 'laundry' | 'driver' | 'setter' | 'binder' | 'watchman';
export const PEOPLE: Record<PersonId, string> = { lamplighter: '1:4', baker: '1:26', porter: '1:8', ringer: '2:31', laundry: '2:20', driver: '2:32', setter: '3:4', binder: '3:23', watchman: '3:26' };
/** What Ring 1 hides besides gems and clues. `hid` is where each relic lies. None of them is shown until it is `known`. `ways` are the shortcuts open for good. `person` is who is out tonight, `done` is whether they have made their trade, and `sent` is what the Porter has taken home. */
export interface Finds { /** Only in games saved when the Famine Spoon was the only relic here. */ spoon?: string | null; /** Which relic lies on which table. */ hid: Partial<Record<RelicId, string>>; /** Every relic this game has already put on a table. */ laid: RelicId[]; known: (RelicId | WayId)[]; ways: WayId[]; person: PersonId | null; done: boolean; sent: number }
/** The crew's gems at home, and what the gods sell for gems. `mood` is the god who is cheaper tonight, and `sold` is who has sold a favour already. */
export interface Chest { gems: number; mood: GodId | null; sold: GodId[] }
/** How much the chest holds, what a favour costs, how much a good mood takes off, what buying back costs, and the extra health after a bright sun. Ansel gives back years, and Ilien gives back everything that was remembered. */
export const DEALS = { chest: 10, favour: 3, mood: 1, /** A favour costs this much more once somebody has bought from that god's rival. */ rival: 1, /** What Simeon's favour lets a hero carry, and how many extra actions Nora's gives. */ carry: 2, spare: 1, /** How many places Maren's favour shows, and how far from the city they can be. */ shows: 3, close: 3, back: 6, shard: 6, meal: 2, fight: 1, shield: 1, actions: 1 };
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
/** `keep` is how many gems this hero means to keep back tonight. `pocket` is what they have kept, `kept` is all they ever kept, `returned` is what they put back on the crew pile, and `paidSelf` is what they used on their own debt. */
export interface Hidden { aim: AimId; have: number; won: boolean; keep: number; pocket: number; kept: number; returned?: number; paidSelf?: number; deals: Deal[] }
/** Three moves with a price. Digging again where you just found gems pays more than a second search, once, but wakes something more easily. Listening to an enemy costs actions but no risk, and counts as places searched towards the next clue. A gem, once a round, is worth one more action or a harder hit. */
export const MOVES = { dig: { wakes: 1, gems: 4 }, listen: { cost: 2, places: 2 }, gem: { hit: 2, act: 1 } };
/** What can happen on the way. A hero sees what is beside them, so walking 1 place is always safe, and going farther in one go is a gamble. */
export const SNARES = { purse: 1, hurt: 1, gems: 2 };
/** The four kinds of danger a night can hold: a small trap, a shut road, an ambush, and an enemy that is already walking about. */
export type DangerId = 'trap' | 'road' | 'ambush' | 'awake';
/** One system for every ring. Each night gets a number of points, and spends them on a mix that changes every time. So the total never surprises anybody, and what it is made of always does. */
export const DANGER = {
  /** The first night that has any. */
  from: 2,
  /** A new ring only needs its own number here. Rings 2 and 3 are a first guess, until their maps exist. */
  points: { 1: 10, 2: 15, 3: 18 } as Record<number, number>,
  /** Bigger crews get this many more, and room for one more trap and ambush, for every so many heroes after the first. */
  more: 3, each: 3,
  cost: { trap: 1, road: 1, ambush: 2, awake: 2 } as Record<DangerId, number>,
  most: { trap: 4, road: 5, ambush: 3, awake: 2 } as Record<DangerId, number>,
  /** How likely each kind is to be picked next, against the others. */
  often: { trap: 2, road: 4, ambush: 2, awake: 1 } as Record<DangerId, number>,
  /** Enemies only walk about from this ring on, so new players can learn first, and never this close to the way in. */
  roams: 2, away: 4,
};
/** Shut roads. How many of them are on the busy roads, how big a part of them can be taken apart, and what that costs. It always works. */
export const SHUT = { busy: 2, soft: .5, cost: 1, /** Gems lying under whatever was in the way. */ pays: 1 };
/** What is in the way. The first two on each ring can be taken apart, and the other two can't. */
export type BlockId = 'net' | 'carts' | 'wall' | 'hole' | 'beds' | 'curtain' | 'roof' | 'door' | 'crates' | 'cart' | 'loft' | 'grill';
export const BLOCKS: Record<'soft' | 'hard', BlockId[]> = { soft: ['net', 'carts'], hard: ['wall', 'hole'] }, WARD_BLOCKS: typeof BLOCKS = { soft: ['beds', 'curtain'], hard: ['roof', 'door'] }, ARCHIVE_BLOCKS: typeof BLOCKS = { soft: ['crates', 'cart'], hard: ['loft', 'grill'] };
export const isSoft = (what: BlockId) => BLOCKS.soft.includes(what) || WARD_BLOCKS.soft.includes(what) || ARCHIVE_BLOCKS.soft.includes(what);
/** What differs between rings told as chapters: gates, parts the dark takes, boss stats, gems, shut roads, traps and clearing cost. */
export interface RingSpec { gate: string; in: string; wall: string[]; middle: string[]; boss: typeof CHAPTER.boss; gems: Record<number, number>; blocks: typeof BLOCKS; traps: Snare[]; clear: { cost: number; pays: number } }
export const RINGS: Partial<Record<Ring, RingSpec>> = {
  1: { gate: CHAPTER.gate, in: MARKET, wall: CHAPTER.wall, middle: CHAPTER.middle, boss: CHAPTER.boss, gems: CHAPTER.gems, blocks: BLOCKS, traps: ['hole', 'nails', 'bell'], clear: { cost: SHUT.cost, pays: SHUT.pays } },
  2: { gate: WARD.gate, in: WARD.in, wall: WARD.wall, middle: WARD.middle, boss: WARD.boss, gems: WARD.gems, blocks: WARD_BLOCKS, traps: ['bed', 'jar', 'cord'], clear: { cost: WARD.clear, pays: WARD.clear } },
  3: { gate: ARCHIVE.gate, in: ARCHIVE.in, wall: ARCHIVE.wall, middle: ARCHIVE.middle, boss: ARCHIVE.boss, gems: ARCHIVE.gems, blocks: ARCHIVE_BLOCKS, traps: ['type', 'ribbon', 'blank'], clear: { cost: ARCHIVE.clear, pays: ARCHIVE.clear } },
};
/** How many actions it takes to clear a road, and how many gems lie under it. */
export const clearing = (x: Block) => RINGS[ringOf(endsOf(x.road)[0])]?.clear ?? { cost: SHUT.cost, pays: SHUT.pays };
/** A road nobody can walk through tonight, not even an enemy. The crew finds out when somebody stands at either end of it. */
export interface Block { road: RoadId; what: BlockId; found: boolean }
/** An enemy that jumps out, a hole that costs an action, nails that cost a health, a wire that rings a bell, or a purse somebody dropped.
 *  In Ring 2: a made bed that heals but costs an action next round, a broken jar, and a bell-cord that brings the nearest enemy closer.
 *  In Ring 3: spilled lead type, a trip-ribbon, and a blank doorway that slows you and fades the place. */
export type Snare = 'ambush' | 'hole' | 'nails' | 'bell' | 'purse' | 'bed' | 'jar' | 'cord' | 'type' | 'ribbon' | 'blank';
/** What the gods' later gifts do, and what each step on a hero's path does. */
export const GIFT = { carry: 3, find: 1, prize: 2, heals: 1, hush: 1, actions: 1, /** Bram's shut door */ latch: 2, /** Tamsin's tailwind */ stride: 1, /** Oswin pays one debt a win, adds gems to a good bag, or sends some home */ debt: 1, bag: 3, adds: 2, post: 3, /** Nora's second chances, and her spare hour */ again: 2, spare: 2, /** Simeon's crown, his back and his heart */ crown: 1, back: 2, brawn: 3 };
/** What the six later heroes can do. Every one of these is once a round or once a night, unless it says so.
 *  The Prism makes an enemy easier. The Gambit wins more gems on a bet, or takes one more hit. The Surety's mark pays a gem and a debt, and whoever hits their friend is easier to beat next round. The Lull saves actions. The Heir makes everyone beside them stronger. */
export const POWER = { looks: 1, crack: 1, reach: 3, bet: { gems: 2, hurt: 1 }, stride: 1, marks: 1, seal: { gems: 1, debt: 1 }, bounce: 2, shoved: 2, bank: 1, calms: 1, claims: 1, tall: 1 };
/** What each relic is worth to its true owner, and to anyone else. */
export const RELICS_DO = { lens: { match: 3, other: 1, close: 4 }, tally: 1, bag: 3, crown: 1 };
export const RANK = { steps: 2, /** Wide Eye, Fair Price, Deep Breath, Dead Calm */ looks: 2, marks: 2, bank: 2, calms: 2, /** Nothing Hidden */ crack: 2, /** Lucky Streak and Nothing to Lose */ streak: 1, bold: 1, bolder: 2, /** Born to It and Tall as a Tower */ carry: 2, tall: 2, /** Old Appetite */ devour: 2, devourMax: 4, /** Swallow the Wound */ swallow: 2, /** Last Kindness: how often in a night */ kindness: 1, /** Wide Shoulders */ health: 2, /** Light Fingers */ forgetMe: 3, /** Borrowed Past */ fight: 2 };
/** The numbers an omen may bend for one night. `burns` is gems on top of what the sun already asks for. */
export interface Law { darkAt: number; burns: number; prize: number; plain: number; light: number; gems: [number, number]; relic: [ring2: number, ring3: number]; pace: number; debt: number; years: boolean }
const LAW: Law = { darkAt: BOARD.seaRisesAt, burns: 0, prize: BOARD.prize, plain: BOARD.site.plain.enemy, light: 1, gems: [0, 0], relic: [7, 6], pace: BOARD.pace, debt: RULES.debt, years: true };
/** Every omen gives something and takes something. None of them may touch how far the sun holds the dark back. */
export const OMENS: Record<OmenId, Partial<Law>> = {
  slow: { darkAt: 13, burns: 1 }, restless: { prize: 3, plain: 3 }, dark: { gems: [4, 0], light: 2 }, tide: { gems: [3, 3], prize: 1 }, singing: { relic: [6, 5], pace: 3 }, jealous: { debt: 1, years: false, burns: 1 },
};
export const law = (s: { omen: OmenId | null; chapter?: Chapter | null; ward?: Ward | null; archive?: Archive | null; crew?: HeroId[]; rises?: number }): Law => { const x = { ...LAW, ...(s.omen ? OMENS[s.omen] : {}) }; if (s.chapter) { x.debt = Math.max(0, x.debt - LAW.debt + CHAPTER.debt); x.prize = Math.max(0, x.prize - LAW.prize + CHAPTER.prize); } x.darkAt -= BOARD.size[s.crew?.length ?? 0]?.soon ?? 0; if (closed(s)) x.darkAt = Math.max(CHAPTER.calm, x.darkAt - (CHAPTER.sooner[s.rises ?? 0] ?? 0)); if (told(s) === 3 && (s as BState).sun === 'guttering') x.darkAt = Math.max(CHAPTER.calm - 1, x.darkAt - 1); return x; };
/** The ring whose chapter the crew is in: 1 until its gate opens, then 2, then 3. 0 when every gate with a chapter is open, or in games from before there were chapters. */
export const told = (s: { chapter?: Chapter | null; ward?: Ward | null; archive?: Archive | null }): Ring => !s.chapter ? 0 : !s.chapter.opened ? 1 : s.ward && !s.ward.opened ? 2 : s.archive && !s.archive.opened ? 3 : 0;
/** A ring while its gate is still shut: then the dark takes it part by part. */
export const closed = (s: { chapter?: Chapter | null; ward?: Ward | null; archive?: Archive | null }) => told(s) > 0;
/** The gate of a ring told as a chapter. */
export const gateOf = (ring: Ring) => RINGS[ring]?.gate ?? CHAPTER.gate;
/** How far out a place is, for the dark: 3 goes first. Once the gate is open, that is simply its ring. */
export const depthOf = (s: BState, id: string): number => { const t = told(s), r = RINGS[t]; return !t || !r || ringOf(id) !== t ? ringOf(id) : r.wall.includes(id) ? 3 : r.middle.includes(id) ? 2 : 1; };
/** The dark has this place tonight. */
export const sunk = (s: BState, id: string) => id !== MARKET && depthOf(s, id) > s.edge;
/** How far in the dark is held back: in Ring 3, a bright sun still keeps the upper Press Quarter safe. */
export const darkFloor = (s: BState) => told(s) === 3 ? (s.sun === 'bright' || s.sun === 'blazing' ? 1 : 0) : lit(s);
/** The dark takes this place the next time it comes in. */
export const atRisk = (s: BState, id: string) => id !== MARKET && s.edge > darkFloor(s) && depthOf(s, id) === s.edge && ringOf(id) <= s.open;
/** A hero here needs a light every round, and somebody who falls here is lost if everyone leaves. The streets close to the city always have a little light. */
export const unlit = (s: BState, id: string) => ringOf(id) > lit(s) && !(told(s) === 1 && depthOf(s, id) === 1) && !glows(s, id);
/** A ward lamp or Reading Lamp shines here tonight, or the glow spilling through the gate behind you. */
export const glows = (s: BState, id: string) => (!!s.ward && ringOf(id) === 2 && (id === WARD.in || s.ward.lamps.some(l => l === id || NEXT[l].includes(id)))) || (!!s.archive && ringOf(id) === 3 && ((id === ARCHIVE.in && s.sun !== 'guttering' && s.sun !== 'out') || s.archive.lamps.some(l => l === id || NEXT[l].includes(id))));
/** Somewhere a hero could stand. */
const dry = (s: BState) => (id: string) => ringOf(id) <= floor(s) && !sunk(s, id);
/** Where this hero can walk. With a gem to burn, that is also the streets the dark has taken, but never its gate, which is lost until morning. */
const tread = (s: BState, k: HeroId) => { const h = hero(s, k), free = dry(s), lamp = !!s.chapter && (h.gems > 0 || sunk(s, h.at)); return (id: string) => free(id) || (lamp && ringOf(id) <= s.open && sunk(s, id) && id !== bossAt(s)); };
/** The closest place the dark has not taken. */
const refuge = (s: BState, id: string): string => { if (!s.edge) return MARKET; if (closed(s)) return inRing(told(s)).map(x => x.id).filter(x => !sunk(s, x)).sort((a, b) => steps(id, a) - steps(id, b))[0] ?? MARKET; let at = id; while (at !== MARKET && sunk(s, at)) at = inward(at); return at; };
/** Where somebody ends up when the dark takes the place they are at. */
export const washed = (s: BState, id: string): string => { const d = depthOf(s, id); return !closed(s) || d < 2 || ringOf(id) !== told(s) ? inward(id) : inRing(told(s)).map(x => x.id).filter(x => depthOf(s, x) < d).sort((a, b) => steps(id, a) - steps(id, b))[0]; };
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
export interface BHero { /** The dark sent them home while their player was away. They can still set out again tonight. */ sheltered?: boolean; /** Gems found this round. The Hollow Guest hasn't seen them yet. */ fresh?: number; /** Stays put for the rest of the round. What they have left is not used. */ passed?: boolean; /** Gems put into this hero. They never come out. */ shards?: Shard[]; /** Has already fought tonight. */ fought?: boolean;  hp: number; max: number; at: string; gems: number; relics: RelicId[]; debt: number; actions: number; /** Who sold them tonight's gift, and which one it was. */ god: GodId | null; gift: GiftId | null; sold: ('year' | 'past' | Price | HeroId)[]; /** Enemies Bram will still keep out. */ latch?: number; /** Fights Nora will still let them try again. */ again?: number; /** Actions they can take whenever they want. */ spare?: number; /** Nora's gift, still unused: the dark waits once. */ waits?: boolean; /** Somebody who sold their luck has already lost a 6 tonight. */ unlucky?: boolean; /** The next walk costs one action less. */ swift?: boolean; /** Oswin's runner is still waiting. */ post?: boolean; /** Simeon's extra health, until morning. */ brawn?: boolean; shield: number; mask: boolean; /** Ansel's last stitch and Ilien's second look, still unused. */ stand: boolean; reread: boolean; devour: number; forgetMe: number; kindness: number; /** Standing in front of friends until the round ends. */ guard: boolean; /** Wrapped by a Bandage Roller: they walk 1 place for an action until somebody frees them. */ wrapped?: boolean; /** Rounds left Cursed (2d6 keep lowest, hunted farther) or Blessed (2d6 keep highest). Mutually exclusive. */ curse?: number; bless?: number; /** Tagged by a Bookmark's ribbon at this place. */ ribbon?: string | null; /** Last basic action taken this round (copied by The Redacted). */ lastAct?: 'walk' | 'search' | 'fight' | 'other'; /** Pushing a cart, which is slow too. */ cart?: boolean; /** A clean sheet: the next trap does nothing. */ sheet?: boolean; /** Too close to the Turned Away when the round ended, or asleep on their feet. */ slow?: boolean; /** Where this hero was in Ring 2 when the last round ended. The same place twice, and they fall asleep. */ lay?: string | null; /** Already burned a gem for strength this round. */ spent?: boolean; /** Carries a loaf from the Baker. It keeps until it is eaten or given. */ loaf?: boolean; /** The Famine Spoon has already fed them tonight. */ tasted?: boolean; /** The Prism: looks left this round. */ looks?: number; /** The Warden: paths they can still shut, and enemies they can still push back, this round. */ /** The Warden has already shut a boss out tonight. */ barred?: boolean; shuts?: number; pushes?: number; /** The Gambit: bets left this round, and bad ones that can still be rolled again tonight. */ bets?: number; streak?: number; /** The Surety: marks left tonight, and the friend they are sworn to. */ marks?: number; bond?: HeroId | null; /** The Lull: how often they can still hold everything still tonight. */ calms?: number; /** The Heir: jobs they can still claim tonight. */ claims?: number; /** The Six-Sided Bone has already turned over tonight, and what the Stopped Watch has already taken back. */ boned?: boolean; rewound?: ('search' | 'fight')[]; /** Favours bought for gems tonight. */ favours?: GodId[]; /** Ate well after a bright sun: more health until morning. */ meal?: boolean; /** Nights this hero has lived through. */ nights?: number; /** Friends shared the price of tonight's gift, so the health comes back in the morning. */ lent: boolean; /** Steps taken on their path. */ rank: number; /** Health lost for good to unpaid debts, that a bright morning can still give back. */ scars?: number; /** Somebody they found is walking with them, slowly. */ leads?: boolean; /** The fallen friend on their back. */ back: HeroId | null; home: boolean; lost: boolean }
/** Something to do on a ring. `at` is where it can be done, if it needs a place. */
export type TaskId = 'lamp' | 'key' | 'beat' | 'search' | 'errand' | 'rescue' | 'trail' | 'choose' | 'lamps' | 'flowers' | 'cart' | 'doctor' | 'air' | 'lamps3' | 'proof' | 'echo' | 'tray' | 'slip';
export interface Task { id: TaskId; ring: Ring; need: number; have: number; at: string[]; /** Who is carrying the belongings, for an errand, or leading somebody to the city. */ by?: HeroId | null; /** Where a rescue began, every stop of a trail, or both people who need help: the first one knows something, and the second one heals. */ all?: string[] }
export type BPhase = 'bargain' | 'dive' | 'fight' | 'page' | 'pain' | 'choose' | 'dawn' | 'end';
export interface BState {
  version: 6; /** Null in a three-night game from before there were chapters: it finishes by its old rules. */ chapter: Chapter | null; /** Ring 2, from the moment Ring 1's gate opens. */ ward?: Ward | null; /** Ring 3, from the moment Ring 2's gate opens. */ archive?: Archive | null; seed: number; phase: BPhase; night: number; round: number;
  /** Tonight's sun, and the gems fed to it this morning. */
  sun: Sun; fed: number; crew: HeroId[]; heroes: Partial<Record<HeroId, BHero>>;
  /** Heroes lost on an earlier night. */
  /** How many heroes can go out together, when it is more than three. */ most?: number; gone: HeroId[]; /** Heroes staying in the guild hall tonight. */ bench?: HeroId[]; /** Heroes whose player has lost the connection. The dark never takes them. Only used when playing together. */ away?: HeroId[]; /** What the gods took this morning. */ dawn: { /** They owe, but the gods wait. */ wait?: HeroId[]; toll: HeroId[]; taken: HeroId[]; rose: HeroId | null; /** Who won back a health they had lost for good. */ mended?: HeroId[] } | null;
  /** What bends the rules tonight, and what is still to come. */ omen: OmenId | null; omens: OmenId[]; /** What each god sells tonight, and on the nights after. */ offers: Partial<Record<GodId, GiftId[]>>; /** The shrines open tonight. Missing on the first night, and in games saved before there were nine. */ shrines?: GodId[]; /** Places Bram's bolt holds shut until the round ends. */ bolts?: string[]; /** Rolls already seen: what the next search at a place will turn up. */ shown?: Record<string, number>;
  /** The farthest ring the dark has not taken tonight, and how many times it has come in. */
  edge: Ring; rises: number; gems: number[]; relicDeck: RelicId[]; breathUsed: boolean; gloveUsed: boolean;
  kinds: Record<string, Kind>; /** Places with an enemy awake on them. */ awake: string[]; /** Which of them never move, and how many gems each has taken. */ still?: Record<string, { kind: 'guest' | 'turned' | 'nurse' | 'bookmark'; took: number }>; /** Which of the ones that follow are Bandage Rollers or Redacteds. */ who?: Record<string, 'roller' | 'redacted'>; /** Enemies caught off balance this round, and who did it. The next friend to fight one hits harder. */ off: { at: string; by: HeroId }[]; searched: string[]; empty: string[]; /** Dark places someone has been close enough to see. */ seen: string[];
  fight: { hero: HeroId; target: HeroId; /** A gem was burned to hit harder. */ gem?: boolean; /** The Gambit has bet on it. */ bet?: boolean; /** Missed by exactly 1: Press Through or Brace & Expose available. */ close?: boolean } | null;
  /** Enemies that are easier to beat, by how much, and until which round. The enemy the Surety has marked. Enemies that woke this round, and ones whose path is shut. Everything stands still when this round ends. */ weak?: { at: string; by: number; until: number; who: HeroId }[]; marked?: string | null; woke?: string[]; held?: string[]; calm?: HeroId | null;
  /** Places where an enemy was beaten or left in peace tonight. */ beaten?: string[]; /** Places dug tonight, enemies that were woken by digging and carry nothing, and how many places' worth of clues the crew has heard from enemies. */ dug?: string[]; bare?: string[]; heard?: number;
  tasks: Task[]; /** The farthest ring whose gate is open. */ open: Ring; /** Where the gate keys really are. Never shown. */ keys: string[]; /** Places where a hero can still rest. */ rests: string[];
  /** What each hero keeps from the others. Missing in a game played alone. `bared` is when everybody has seen it. */ hidden?: Partial<Record<HeroId, Hidden>>; bared?: boolean;
  /** What the streets hide tonight. Never shown. And the places somebody has been beside, where nothing can surprise anyone. */ snares?: Record<string, Snare> | null; trod?: string[];
  /** Roads that are shut tonight. The ones nobody has found are never shown. And the places whose roads have all been looked at. */ shut?: Block[] | null; scouted?: string[];
  /** Only in a game saved while a crew could still go out twice in one night: the gems they had left on the table, and whether the gods had already collected. */ trip?: { pool: number; credit: number; settled: boolean } | null;
  choosing: { pool: number; credit: number; relics: RelicId[]; sold: RelicId[]; start: { pool: number; /** What the sun already had. */ fed?: number; /** Missing in a morning saved before there was a chest. */ chest?: number; /** What the Brass Tally pays. */ credit?: number; relics: RelicId[]; debt: Partial<Record<HeroId, number>> } } | null;
}
export type BAction =
  | { type: 'buy'; hero: HeroId; god: GodId; pay: 'year' | 'past' | 'spoon' | Price } | { type: 'bolt'; hero: HeroId } | { type: 'spare'; hero: HeroId } | { type: 'post'; hero: HeroId } | { type: 'again' } | { type: 'peek' | 'crack' | 'shut' | 'shove' | 'mark'; hero: HeroId; spot: string } | { type: 'bond'; hero: HeroId; friend: HeroId } | { type: 'calm'; hero: HeroId } | { type: 'claim'; hero: HeroId; job: TaskId } | { type: 'buy'; hero: HeroId; god: GodId; pay: 'memory'; forget: HeroId } | { type: 'setOut' } | { type: 'setOut'; far: true }
  | { type: 'walk'; hero: HeroId; to: string } | { type: 'wait'; hero: HeroId } | { type: 'search'; hero: HeroId } | { type: 'search'; hero: HeroId; bet: true } | { type: 'fight'; hero: HeroId } | { type: 'fight'; hero: HeroId; bet: true } | { type: 'fight'; hero: HeroId; gem: true } | { type: 'dig'; hero: HeroId } | { type: 'listen'; hero: HeroId } | { type: 'spend'; hero: HeroId } | { type: 'forgetMe'; hero: HeroId } | { type: 'glove'; hero: HeroId } | { type: 'kindness'; hero: HeroId } | { type: 'lift'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId } | { type: 'rest'; hero: HeroId } | { type: 'pick'; hero: HeroId } | { type: 'deliver'; hero: HeroId } | { type: 'lead'; hero: HeroId } | { type: 'help'; hero: HeroId } | { type: 'ask'; hero: HeroId; about: 'relic' | 'way' | 'stop' | 'sleeper' } | { type: 'sheet'; hero: HeroId } | { type: 'ride'; hero: HeroId } | { type: 'rouse'; hero: HeroId; name: SleeperId } | { type: 'unwrap'; hero: HeroId; friend: HeroId } | { type: 'loaf'; hero: HeroId } | { type: 'eat'; hero: HeroId } | { type: 'keepsake'; hero: HeroId } | { type: 'askKey'; hero: HeroId } | { type: 'kindle'; hero: HeroId } | { type: 'pin' | 'checkVault' | 'fileSlip' | 'readAloud' | 'nameCard' | 'setter' | 'binder' | 'watch' | 'echo' | 'tidy'; hero: HeroId } | { type: 'send'; hero: HeroId; gems: number } | { type: 'take'; hero: HeroId } | { type: 'open'; hero: HeroId; way: WayId } | { type: 'dismantle'; hero: HeroId; road: RoadId } | { type: 'call'; hero: HeroId; spot: string } | { type: 'guard'; hero: HeroId } | { type: 'give'; hero: HeroId; to: HeroId; gems: number } | { type: 'pass'; hero: HeroId; to: HeroId; relic: RelicId } | { type: 'endRound' }
  | { type: 'sharedBreath' } | { type: 'neverFull' } | { type: 'pressFight' } | { type: 'braceFight' } | { type: 'snapRibbon'; hero: HeroId } | { type: 'cleanse'; hero: HeroId; target: HeroId } | { type: 'takeWounds' } | { type: 'takePain'; from: HeroId; wounds: 1 | 2 } | { type: 'skipPain' } | { type: 'restore'; hero: HeroId }
  | { type: 'join'; hero: HeroId } | { type: 'stay'; hero: HeroId } | { type: 'favour'; hero: HeroId; god: GodId } | { type: 'regain'; hero: HeroId; what: Regain } | { type: 'shard'; hero: HeroId; what: Shard } | { type: 'fetch' } | /** The dark sent this hero home while their player was away, and now the player is back. */ { type: 'comeBack'; hero: HeroId }
  | { type: 'deal'; hero: HeroId; yes: boolean } | { type: 'keep'; hero: HeroId; gems: number } | { type: 'pocket'; hero: HeroId; on: 'debt' | 'pile' }
  | { type: 'burn' } | { type: 'pay'; hero: HeroId } | { type: 'sell'; relic: RelicId } | { type: 'resetChoice' } | { type: 'finish' } | { type: 'rise'; hero: HeroId } | { type: 'nextNight' } | { type: 'stop' };
export type BEvent =
  | { type: 'clue'; hero: HeroId; id: string; out: string[]; left: number } | { type: 'keyFound'; hero: HeroId } | { type: 'bossWakes' } | { type: 'bossHit'; hero: HeroId; left: number } | { type: 'bossFalls'; hero: HeroId } | { type: 'bossSteps'; spot: string } | { type: 'bossAsks'; gave: HeroId[]; pushed: HeroId[]; to: string | null } | { type: 'stirs'; hero: HeroId; spot: string } | { type: 'steals'; hero: HeroId; spot: string } | { type: 'slows'; hero: HeroId; spot: string } | { type: 'returned'; hero: HeroId; count: number } | { type: 'digs'; hero: HeroId } | { type: 'listens'; hero: HeroId; spot: string } | { type: 'spends'; hero: HeroId; on: 'act' | 'hit' } | { type: 'taunted'; hero: HeroId } | { type: 'picked'; hero: HeroId } | { type: 'leads'; hero: HeroId; spot: string } | { type: 'hides'; spot: string } | { type: 'saved'; hero: HeroId; spot: string; count: number } | { type: 'stop'; hero: HeroId; spot: string; step: number; next: string | null } | { type: 'helped'; hero: HeroId; spot: string; other: string; heals: boolean } | { type: 'hushed' } | { type: 'mended'; hero: HeroId }
  /* only the hero's own player hears these */ | { type: 'dealt'; hero: HeroId; god: GodId; yes: boolean } | { type: 'keeps' | 'pocketed'; hero: HeroId; gems: number } | { type: 'word'; hero: HeroId; god: GodId; kept: boolean }
  | { type: 'bared' }
  /* what happened on the way */ | { type: 'sprung'; hero: HeroId; what: Snare; spot: string } | { type: 'noticed'; what: Snare; spot: string } | { type: 'shutRoad'; hero: HeroId; road: RoadId; what: BlockId; /** They were about to walk through it. */ stopped: boolean } | { type: 'dismantled'; hero: HeroId; road: RoadId; what: BlockId }
  | { type: 'bought'; hero: HeroId; god: GodId; gift: GiftId; pay: 'year' | 'past' | 'spoon' | Price | HeroId } | { type: 'setOut' }
  | { type: 'foretold'; spots: string[] } | { type: 'bolted'; hero: HeroId; spot: string } | { type: 'latched' | 'again' | 'eased' | 'spared' | 'unlucky'; hero: HeroId } | { type: 'extra'; hero: HeroId; count: number } | { type: 'posted'; hero: HeroId; count: number } | { type: 'added'; hero: HeroId; count: number } | { type: 'seaHeld'; hero: HeroId }
  | { type: 'glint'; what: RelicId | WayId; spot: string } | { type: 'told'; hero: HeroId; what: RelicId | WayId; spot: string } | { type: 'loaf' | 'ate'; hero: HeroId } | { type: 'sent'; hero: HeroId; count: number; home: number } | { type: 'took'; hero: HeroId; spot: string; relic: RelicId } | { type: 'wayOpen'; hero: HeroId; way: WayId } | { type: 'bossFed'; hero: HeroId; left: number } | { type: 'relicBack'; relic: RelicId } | { type: 'keepsake'; hero: HeroId; who: NameId }
  /* Ring 2: one more of the Matron's stops is known, their bell rings somewhere, they put somebody to bed, or give up the key. Somebody falls asleep, or lights a ward lamp */ | { type: 'stopKnown'; hero: HeroId; spot: string; have: number } | { type: 'rings'; part: number } | { type: 'rounds'; at: string; next: string } | { type: 'tucked'; hero: HeroId; spot: string } | { type: 'gotKey'; hero: HeroId; spot: string } | { type: 'dozes'; hero: HeroId; spot: string } | { type: 'kindled'; hero: HeroId; spot: string }
  /* Ring 3: vaults, fading map, pinning, slips, read aloud, Bryn, Lost Name Cards, locals, small jobs, enemies, and the Kept Name gate reward */ | { type: 'vaultFound'; hero: HeroId; spot: string } | { type: 'vaultEmpty'; hero: HeroId; spot: string; ruled: boolean } | { type: 'vaultLocked'; spot: string } | { type: 'vaultsShift'; spots: string[] } | { type: 'pinned'; hero: HeroId; spot: string } | { type: 'faded'; spots: string[] } | { type: 'fading'; spots: string[] } | { type: 'slipFound'; hero: HeroId; spot: string } | { type: 'slipFiled'; hero: HeroId } | { type: 'readAloud'; hero: HeroId } | { type: 'keptName'; hero: HeroId; what: Regain | 'health' } | { type: 'bryn' } | { type: 'nameCard'; hero: HeroId; who: CardId; help: 'gems' | 'heal' | 'lamp'; spot: string; lamp?: string } | { type: 'bossCard'; hero: HeroId; who: CardId; left: number } | { type: 'pinnedTwo'; hero: HeroId; spots: string[] } | { type: 'bound'; hero: HeroId; count: number } | { type: 'watched'; hero: HeroId; spot?: string; way?: WayId } | { type: 'echoed'; hero: HeroId; spot?: string } | { type: 'tidied'; hero: HeroId; third: 0 | 1 | 2; slip: boolean } | { type: 'ribbonTag'; hero: HeroId; spot: string } | { type: 'ribbonPull'; hero: HeroId; from: string; to: string } | { type: 'ribbonSnap'; hero: HeroId; spot: string; how: 'far' | 'gem' | 'beat' | 'listen' | 'binder' } | { type: 'redactedCopy'; hero: HeroId; spot: string; does: 'hunt' | 'fade' | 'strike' | 'nothing' } | { type: 'pressed'; hero: HeroId; paid: 'gem' | 'hp' } | { type: 'braced'; hero: HeroId; spot: string; off: number }
  /* the Procession carries somebody off, the Bandage Roller wraps them, and they are free again. The crew finds a sleeper, and says a name. Greta asks for Nell */ | { type: 'greta' } | { type: 'carries'; hero: HeroId; from: string; to: string } | { type: 'wraps'; hero: HeroId; spot: string } | { type: 'freed'; hero: HeroId; by: HeroId } | { type: 'bed'; who: SleeperId; spot: string } | { type: 'woken'; hero: HeroId; who: SleeperId } | { type: 'sleepsOn'; hero: HeroId; who: SleeperId; name: SleeperId } | { type: 'named'; hero: HeroId; who: SleeperId } | { type: 'sheet' | 'covered'; hero: HeroId } | { type: 'rode'; hero: HeroId; friend: HeroId | null } | { type: 'bossMet'; hero: HeroId; who: SleeperId; left: number }
  /* the six later heroes, and their relics */ | { type: 'peeked' | 'cracked' | 'shut' | 'marked' | 'collected' | 'bounced'; hero: HeroId; spot: string } | { type: 'shoved'; hero: HeroId; from: string; to: string } | { type: 'bets' | 'streak' | 'calmed' | 'stills' | 'tally' | 'free'; hero: HeroId } | { type: 'bonded'; hero: HeroId; friend: HeroId } | { type: 'banked'; hero: HeroId; count: number } | { type: 'claimed'; hero: HeroId; job: TaskId } | { type: 'rewound'; hero: HeroId; what: 'search' | 'fight' } | { type: 'bone'; hero: HeroId; owes: boolean }
  | { type: 'walked'; hero: HeroId; path: string[]; fled: boolean; friend: HeroId | null } | { type: 'home'; hero: HeroId } | { type: 'seen'; spots: string[] }
  | { type: 'roll'; why: 'search' | 'fight' | 'sea'; value: number; bonus: number; need: number; hero: HeroId | null; found?: 'enemy' | 'nothing' | 'glow'; fate?: 'blessed' | 'cursed'; other?: number }
  | { type: 'cursed'; hero: HeroId; rounds: number } | { type: 'blessed'; hero: HeroId; rounds: number } | { type: 'cleansed'; hero: HeroId; target: HeroId; cost: 'free' | 'gem' }
  | { type: 'enemy'; hero: HeroId; spot: string } | { type: 'nothing'; hero: HeroId } | { type: 'gems'; hero: HeroId; count: number; reason: 'found' | 'none-left' | 'hands-full' | 'nothing' } | { type: 'relic'; hero: HeroId; relic: RelicId }
  | { type: 'fightWon'; hero: HeroId; ate: boolean } | { type: 'fightLost'; hero: HeroId } | { type: 'devoured'; hero: HeroId } | { type: 'slipped'; hero: HeroId; how: 'forgetMe' | 'glove' | 'kindness'; spot: string } | { type: 'reread'; hero: HeroId } | { type: 'stood'; hero: HeroId } | { type: 'rose'; hero: HeroId; rank: number }
  | { type: 'called' | 'drawn'; hero: HeroId; from: string; to: string; path: string[] } | { type: 'guards'; hero: HeroId } | { type: 'guarded'; hero: HeroId; off: number } | { type: 'gave'; hero: HeroId; to: HeroId; gems: number; relic: RelicId | null }
  | { type: 'strikes'; hero: HeroId; spot: string } | { type: 'wound'; hero: HeroId; count: number; cause: 'fight' | 'strike' | 'dark' | 'sea' | 'pain' | 'trap' } | { type: 'blocked'; hero: HeroId } | { type: 'fell'; hero: HeroId } | { type: 'healed'; hero: HeroId; count: number }
  | { type: 'lifted'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId; ring: Ring; free: boolean; cost: number } | { type: 'dark'; ring: Ring } | { type: 'hunts'; from: string; to: string; path: string[]; hero: HeroId }
  | { type: 'seaRises'; ring: Ring; /** Only the streets of Ring 1 that far out, not a whole ring. */ streets?: boolean; /** Those are the parts of Ring 2. */ steps?: boolean } | { type: 'lightHolds'; ring: Ring; last: boolean } | { type: 'found'; hero: HeroId; dropped: boolean } | { type: 'seaWaits' } | { type: 'swept'; hero: HeroId; to: string; dropped: boolean } | { type: 'maskWake'; hero: HeroId } | { type: 'sheltered'; hero: HeroId; dropped: boolean } | { type: 'lost'; hero: HeroId } | { type: 'abandoned' }
  | { type: 'task'; task: Task; hero: HeroId } | { type: 'opened'; ring: Ring } | { type: 'stronger'; ring: Ring } | { type: 'lit'; hero: HeroId; spot: string } | { type: 'rested'; hero: HeroId }
  | { type: 'round'; round: number } | { type: 'darkToll'; hero: HeroId } | { type: 'cameBack'; hero: HeroId } | { type: 'restored'; hero: HeroId } | { type: 'ebbEnds'; gems: number } | { type: 'burned' } | { type: 'paid'; hero: HeroId } | { type: 'sold'; relic: RelicId } | { type: 'dawns'; sun: Sun } | { type: 'toll'; hero: HeroId } | { type: 'taken'; hero: HeroId } | { type: 'night'; night: number; omen: OmenId | null } | { type: 'finished' } | { type: 'favour'; hero: HeroId; god: GodId } | { type: 'regained'; hero: HeroId; what: Regain } | { type: 'stored'; count: number; over: number } | { type: 'fetched' } | { type: 'meal' } | { type: 'joined'; hero: HeroId; fresh: boolean } | { type: 'stayed'; hero: HeroId } | { type: 'sharded'; hero: HeroId; what: Shard } | { type: 'gemLight'; hero: HeroId; to: string };

/** The shrines open tonight: three, or one for each hero in a bigger crew. The first night is always the same three. */
export const openGods = (s: BState): GodId[] => s.shrines ?? GODS;
/** Other gods first, so every night is different and nobody waits long for a favourite. */
function unlock(s: BState) { /* gifts planned for nights that never came were never seen */ if (!s.shrines) for (const g of GODS) s.offers[g] = s.offers[g]?.slice(0, s.night - 1); const last = openGods(s), n = Math.max(3, s.crew.length); s.shrines = [...shuffle(s, ALL_GODS.filter(g => !last.includes(g))), ...shuffle(s, [...last])].slice(0, n); }
export const sizeOf = (s: BState): Size => { const x = BOARD.size[s.crew.length]; return s.chapter ? { ...x, grows: 0, gems: [0, RINGS[1]!.gems[s.crew.length], RINGS[2]!.gems[s.crew.length], RINGS[3]?.gems[s.crew.length] ?? x.gems[3]] } : x; };
/** A new game. `last` is where the key was the time before, so it is never close to there. `shared` is a game with friends, where everyone has something to hide. */
export function newBoard(seed: number, crew: HeroId[], last = '', shared = false): BState {
  const s = threeNights(seed, crew); if (crew.length > 3) s.most = crew.length; const far = HIDING.filter(id => !last || steps(id, last) >= CHAPTER.apart);
  s.chapter = { key: shuffle(s, [...far])[0], hunted: [], clues: [], found: false, given: 0, landed: 0, opened: null, since: 1, hunger: 0, owed: [] }; s.gems = [...sizeOf(s).gems]; lay(s);
  s.chapter.finds = { hid: {}, laid: [], known: [], ways: [], person: null, done: false, sent: 0 }; hideRelics(s, true); s.chapter.chest = emptyChest(); meet(s); if (shared) { s.hidden = {}; for (const k of crew) aim(s, k); } return s;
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
  const size = BOARD.size[crew.length], s: BState = { off: [], version: 6, chapter: null, omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] }, seed: seed | 0, phase: 'bargain', night: 1, round: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 0, crew: [...crew], heroes: {}, edge: 3, gems: [...size.gems], relicDeck: ['S', 'G', 'P'] as RelicId[], breathUsed: false, gloveUsed: false, kinds: {}, awake: [], searched: [], empty: [], seen: inRing(1).map(x => x.id), fight: null, choosing: null, tasks: [], open: 1, keys: [], rests: [] };
  for (const k of crew) { s.heroes[k] = recruit(size.actions); wakeUp(s, k); }
  shuffle(s, s.relicDeck); lay(s); fate(s); return s;
}
/** Puts relics on tables: the ones that belong to this crew, and on the first night one that belongs to a stranger. Somebody who joins later has theirs put out the night after. The rest are farther out. */
function hideRelics(s: BState, first = false) {
  const f = s.chapter?.finds; if (!f) return; const mine = shuffle(s, RELIC_IDS.filter(r => [...s.crew, ...resting(s)].includes(RELIC[r].match) && !f.laid.includes(r))), odd = first ? shuffle(s, RELIC_IDS.filter(r => !s.crew.includes(RELIC[r].match))).slice(0, 1) : [], taken = Object.values(f.hid), free = shuffle(s, TABLES.filter(t => !taken.includes(t)));
  for (const r of [...mine.slice(0, TABLES.length - odd.length), ...odd]) { const at = free.pop(); if (!at) break; f.hid[r] = at; f.laid.push(r); } if (first) s.relicDeck = RELIC_IDS.slice(); s.relicDeck = s.relicDeck.filter(r => !f.laid.includes(r)); if (first) shuffle(s, s.relicDeck);
}
/** Somebody new, at the bottom of their path and already in debt. */
const recruit = (actions: number): BHero => ({ hp: RULES.health, max: RULES.health, at: MARKET, gems: 0, relics: [], debt: RULES.debt, actions, ...FRESH, rank: 0, sold: [], back: null, home: false, lost: false });
/** What a night needs once the crew has changed: the gems out there, everyone's actions, and the jobs that count heads. */
function regroup(s: BState) { const now = sizeOf(s), bent = law(s); s.gems = [0, now.gems[1] + bent.gems[0], now.gems[2] + bent.gems[1], now.gems[3]]; for (const k of s.crew) hero(s, k).actions = actionsOf(s, k); for (const t of s.tasks) if (t.id === 'beat') t.need = Math.min(2, s.crew.length); }
/** Moves a disconnected or skipped hero to the Guild Hall bench during the Market so active players scale down cleanly. Keeps Rank, Shards, relics, and permanent history intact. */
export function benchHero(from: BState, k: HeroId): BState {
  if (from.phase !== 'bargain' || from.crew.length <= 1 || !from.crew.includes(k)) return from;
  const s = structuredClone(from), h = hero(s, k);
  if (h.meal) { h.meal = false; h.max = Math.max(1, h.max - DEALS.meal); h.hp = Math.min(h.hp, h.max); }
  if (h.brawn) { h.brawn = false; h.max = Math.max(1, h.max - GIFT.brawn); h.hp = Math.min(h.hp, h.max); }
  if (h.lent) { h.lent = false; h.max++; h.hp = h.max; }
  h.god = null; h.gift = null; h.favours = undefined; h.shield = 0; h.mask = false; h.stand = false; h.reread = false; h.latch = 0; h.again = 0; h.spare = 0; h.swift = false; h.post = false; h.waits = false;
  s.crew = s.crew.filter(q => q !== k);
  s.bench = [...resting(s).filter(q => q !== k), k];
  if (s.away) s.away = s.away.filter(q => q !== k);
  regroup(s);
  return s;
}
/** What a hero's steps on their path give them each night. */
function wakeUp(s: BState, k: HeroId) { const h = hero(s, k); if (k === 'R' && h.rank > 0) h.devour = RANK.devour; if (k === 'R' && h.rank > 1) h.shield = RANK.swallow; if (k === 'B' && h.rank > 0) h.kindness = RANK.kindness; if (k === 'L' && h.rank > 0) h.forgetMe = RANK.forgetMe;
  if (k === 'D' && h.rank > 0) h.streak = RANK.streak; if (k === 'U') h.marks = h.rank > 0 ? RANK.marks : POWER.marks; if (k === 'Q') h.calms = h.rank > 1 ? RANK.calms : POWER.calms; if (k === 'H') h.claims = POWER.claims; ready(s, k); }
/** What a hero can do again every round. */
function ready(s: BState, k: HeroId) { const h = hero(s, k); if (k === 'P') h.looks = h.rank > 0 ? RANK.looks : POWER.looks; if (k === 'W') h.shuts = h.pushes = 1; if (k === 'D') h.bets = 1; }
/** What every hero wakes up with, before their rank and tonight's gift. */
const FRESH = { passed: false, fresh: 0, god: null, gift: null, shield: 0, mask: false, stand: false, reread: false, devour: 0, forgetMe: RULES.forgetMe, kindness: 0, fought: false, guard: false, slow: false, spent: false, tasted: false, lent: false, leads: false, latch: 0, again: 0, spare: 0, wrapped: false, ribbon: null as string | null, cart: false, sheet: false, waits: false, unlucky: false, swift: false, post: false, brawn: false, lay: null, looks: 0, shuts: 0, pushes: 0, bets: 0, streak: 0, marks: 0, bond: null, calms: 0, claims: 0, boned: false, barred: false, rewound: [] };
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
    if (s.chapter) { s.rests.push(...shuffle(s, inRing(2).map(x => x.id).filter(id => !ringDoors(2).includes(id))).slice(0, BOARD.rests[2])); if (told(s) === 2) wardJobs(s); continue; }
    const spots = shuffle(s, inRing(ring).map(x => x.id)), ids = shuffle(s, ['lamp', 'key', 'beat', 'search'] as TaskId[]).slice(0, BOARD.tasks.set), doors = ringDoors(ring), away = spots.filter(id => !doors.includes(id));
    const make = (id: TaskId): Task => ({ id, ring, have: 0, need: id === 'search' ? BOARD.tasks.searches : id === 'beat' ? Math.min(2, crew.length) : 1, at: id === 'lamp' ? [LAMP[ring]] : id === 'key' ? away.filter(x => x !== LAMP[ring]).slice(0, 3) : [] });
    for (const t of ids.map(make)) { s.tasks.push(t); if (t.id === 'key') s.keys.push(t.at[0]), t.at.sort((a, b) => +a.slice(2) - +b.slice(2)); }
    s.rests.push(...away.slice(-BOARD.rests[ring]));
  }
  if (s.chapter) { s.rests.push(...shuffle(s, inRing(3).map(x => x.id).filter(id => !ringDoors(3).includes(id) && id !== ARCHIVE.gate)).slice(0, BOARD.rests[3])); if (told(s) === 3) archiveJobs(s); }
}
/** Tonight's small jobs on a ring told as a chapter. Nobody has to do them. */
function jobs(s: BState) {
  const c = s.chapter!, doors = ringDoors(1), away = shuffle(s, inRing(1).map(x => x.id)).filter(id => !doors.includes(id)), one = <T,>(list: readonly T[]) => shuffle(s, [...list])[0], calls = CALLS.filter(x => !x.some(p => c.alone?.includes(p))), ids = shuffle(s, (['lamp', 'beat', 'errand', 'rescue', 'trail', 'choose'] as TaskId[]).filter(x => !c.last?.includes(x) && (x !== 'choose' || calls.length))).slice(0, CHAPTER.jobs); c.last = ids;
  for (const id of ids) { const all = id === 'rescue' ? [one(RESCUES)] : id === 'trail' ? [...one(TRAILS)] : id === 'choose' ? shuffle(s, [...one(calls)]) : undefined; s.tasks.push({ id, ring: 1, have: 0, need: id === 'beat' ? Math.min(2, s.crew.length) : id === 'trail' ? all!.length : 1, at: id === 'lamp' ? [LAMP[1]] : id === 'errand' ? [...one(ERRANDS)] : id === 'trail' ? [all![0]] : [...all ?? []], by: null, ...(all ? { all } : {}) }); } s.rests.push(...away.slice(-BOARD.rests[1]));
}
/** Tonight's small jobs in Ring 2. Nobody has to do them either. */
function wardJobs(s: BState) {
  const w = s.ward!, one = <T,>(list: readonly T[]) => shuffle(s, [...list])[0], ids = shuffle(s, (['lamps', 'flowers', 'cart', 'doctor', 'air'] as TaskId[]).filter(x => !w.last?.includes(x) && (x !== 'lamps' || lit(s) < 2))).slice(0, WARD.jobs); w.last = ids;
  const beds = asleep(s).map(x => SLEEPERS[x].at).filter(at => steps(at, FLOWERS) > 1);
  for (const id of ids) { const at = id === 'lamps' ? [...WARD.lamps] : id === 'flowers' ? [FLOWERS, one(beds.length ? beds : ['2:10'])] : id === 'cart' ? [one(CARTS), YARD] : id === 'doctor' ? [BELLS[0]] : [...CURTAINS]; s.tasks.push({ id, ring: 2, have: 0, need: id === 'lamps' || id === 'doctor' || id === 'air' ? 3 : 1, at, by: null, ...(id === 'doctor' ? { all: [...BELLS] } : id === 'air' ? { all: [...CURTAINS] } : {}) }); }
}
/** Tonight's small jobs in Ring 3. Two each night, never the same two twice in a row. */
function archiveJobs(s: BState) {
  const a = s.archive!;
  const pool = (['lamps3', 'proof', 'echo', 'tray', 'slip'] as TaskId[]).filter(x => !a.last?.includes(x));
  const ids = shuffle(s, pool).slice(0, ARCHIVE.jobs);
  a.last = ids;
  for (const id of ids) {
    const at = id === 'lamps3' ? [...ARCHIVE.lamps] : id === 'proof' ? [PROOF_FROM, PROOF_TO] : id === 'echo' ? [ECHO_SPOT] : id === 'tray' ? [TRAY_SPOT] : [SLIP_FROM, SLIP_TO];
    s.tasks.push({ id, ring: 3, have: 0, need: id === 'lamps3' ? 3 : 1, at, by: null });
  }
}
/** The Lost Name Card still waiting on this Ring 3 place, if any. */
export const cardAt = (s: BState, id: string): CardId | null => told(s) === 3 && s.archive ? CARD_IDS.find(c => NAME_CARDS[c].at === id && !s.archive!.cards?.includes(c)) ?? null : null;
/** Unfound Fading Vault indices (0, 1, 2). */
export const unfoundVaults = (s: BState): (0 | 1 | 2)[] => s.archive ? ([0, 1, 2] as const).filter(i => !s.archive!.known.includes(s.archive!.vaults[i])) : [];
/** Unopened, unknown Ring 3 shortcuts. */
const archiveWaysHidden = (s: BState): WayId[] => { const f = s.chapter?.finds; return !f ? [] : WAY_IDS.filter(w => wayRing(w) === 3 && !f.ways.includes(w) && !f.known.includes(w)); };
/** True while the tidied card tray is holding this non-vault Ring 3 place steady. */
export const thirdSteady = (s: BState, id: string): boolean => { const st = s.archive?.steady; return !!st && ringOf(id) === 3 && thirdOf(id) === st.third && s.round <= st.until; };
/** The sleepers who are still asleep, and the one in the bed at this place. */
export const asleep = (s: BState): SleeperId[] => told(s) === 2 ? SLEEPER_IDS.filter(x => !s.ward!.woken?.includes(x)) : [];
export const sleeperAt = (s: BState, id: string): SleeperId | null => asleep(s).find(x => SLEEPERS[x].at === id) ?? null;
/** Whether the crew knows who is waiting for this sleeper: from the bread queue in Ring 1, or from the Bell-Ringer. */
export const nameKnown = (s: BState, who: SleeperId) => !!s.chapter?.names?.includes(who) || !!s.ward?.told?.includes(who);
/** Decides the Matron's round, once a game: six places, never far apart, and in all three parts. */
function rounds(s: BState): string[] {
  const all = inRing(2).map(x => x.id).filter(id => id !== WARD.gate && id !== WARD.in), step = (id: string) => WARD.wall.includes(id) ? 3 : WARD.middle.includes(id) ? 2 : 1;
  for (let tries = 0; tries < 400; tries++) {
    const out = [shuffle(s, [...all])[0]]; while (out.length < WARD.stops) { const last = out[out.length - 1], next = shuffle(s, all.filter(id => !out.includes(id) && steps(last, id) >= 2 && steps(last, id) <= 3))[0]; if (!next) break; out.push(next); }
    const count = (n: number) => out.filter(id => step(id) === n).length; if (out.length === WARD.stops && steps(out[out.length - 1], out[0]) <= 4 && count(1) >= 2 && count(2) >= 2 && count(3) === 1) return out;
  }
  return ['2:2', '2:6', '2:16', '2:28', '2:19', '2:8'];
}
const newWard = (s: BState): Ward => { const route = rounds(s); return { route, start: d6(s) - 1, known: [], met: false, landed: 0, opened: null, lamps: [] }; };
/** Where the Matron is in this round, or in a later one. The crew is only told once they know enough. */
export const matronAt = (s: BState, later = 0): string | null => told(s) !== 2 || s.ward!.met ? null : s.ward!.route[(s.ward!.start + s.round - 1 + later) % WARD.stops];
/** What the crew can see of them: where they are, and where they go next. */
export const matronSeen = (s: BState): { at: string; next: string } | null => { const at = matronAt(s); return at && s.ward!.known.length >= WARD.enough ? { at, next: matronAt(s, 1)! } : null; };
/** Heroes who fall asleep if the round ends now: alone in Ring 2, in the same place as when the last one ended. Nobody sleeps beside an enemy. */
export const dozing = (s: BState): HeroId[] => told(s) !== 2 ? [] : s.crew.filter(k => up(s, k) && ringOf(hero(s, k).at) === 2 && hero(s, k).lay === hero(s, k).at && !enemyAt(s, hero(s, k).at) && !s.crew.some(q => q !== k && up(s, q) && hero(s, q).at === hero(s, k).at));
/** Which third of Ring 3 a place is in: 0 upper Press Quarter, 1 middle Reading Courts, 2 lower Vault Grounds. */
export const thirdOf = (id: string): 0 | 1 | 2 | -1 => ARCHIVE.upper.includes(id) ? 0 : ARCHIVE.middle.includes(id) ? 1 : ARCHIVE.wall.includes(id) ? 2 : -1;
/** Picks one Fading Vault in each third of Ring 3, never at the entry, gate or a Reading Lamp, and puts the key in one of them. */
function newArchive(s: BState): Archive {
  const pick = (list: string[]) => shuffle(s, list.filter(id => id !== ARCHIVE.in && id !== ARCHIVE.gate && !ARCHIVE.lamps.includes(id)))[0];
  const vaults: [string, string, string] = [pick(ARCHIVE.upper), pick(ARCHIVE.middle), pick(ARCHIVE.wall)];
  return { vaults, known: [], keyAt: shuffle(s, [...vaults])[0], found: false, ruled: [], locked: '', counts: [0, 0, 0], checked: [], lamps: [], freeUsed: 0, pins: [], fading: [], slips: [], filed: [], readRound: 0, landed: 0, opened: null };
}
/** A place in Ring 3 that stays real right now: a hero stands on it, a lamp lights it, it is pinned for the night, it is a pinned-empty vault, or a tidied card tray holds non-vault spots steady. */
export const heldStill = (s: BState, id: string): boolean => s.crew.some(k => up(s, k) && hero(s, k).at === id) || glows(s, id) || !!s.archive?.pins.includes(id) || !!s.archive?.ruled.includes(id) || ((thirdSteady(s, id) || !!s.archive?.steadied?.includes(id)) && !s.archive!.vaults.includes(id));
/** Known unheld vaults that shimmer before shifting at round's end. Identical on every unheld vault so it never reveals the key. */
export const fadingVaults = (s: BState): string[] => { const a = s.archive; if (told(s) !== 3 || !a || a.found || a.locked) return []; const unheld = a.vaults.filter(v => !heldStill(s, v)); return unheld.length >= 2 ? a.known.filter(v => unheld.includes(v)) : []; };
/** Cost of lighting the lamp here: free lamps in Ring 3 come from how bright the sun is in the morning. */
export const lampCost = (s: BState, at?: string): number => (at ? ringOf(at) === 3 : told(s) === 3) && s.archive ? (s.archive.freeUsed < ARCHIVE.freeLamps[s.sun] ? 0 : ARCHIVE.lamp) : WARD.lamp;
/** How many gems the crew's chest can hold: grows from 10 to 14 once Ring 3's gate opens. */
export const chestMax = (s: BState) => DEALS.chest + (s.archive?.opened ? ARCHIVE.chestBonus : 0);
/** Picks up to three unlit, unpinned places near active Ring 3 heroes to shimmer and fade next round. */
function pickFading(s: BState): string[] {
  const a = s.archive; if (told(s) !== 3 || !a) return [];
  const active = s.crew.filter(k => up(s, k) && ringOf(hero(s, k).at) === 3); if (!active.length) return [];
  const list = inRing(3).map(x => x.id).filter(id => !heldStill(s, id) && !sunk(s, id) && id !== ARCHIVE.in && id !== ARCHIVE.gate && !ARCHIVE.lamps.includes(id));
  const dist = (id: string) => Math.min(...active.map(k => steps(hero(s, k).at, id, roadsOf(s))));
  const near = list.filter(id => dist(id) <= 3);
  return shuffle(s, near.length >= ARCHIVE.fadeCount ? near : list.sort((x, y) => dist(x) - dist(y)).slice(0, 8)).slice(0, ARCHIVE.fadeCount);
}
/** A ward lamp or Reading Lamp that is still out. */
export const lampOut = (s: BState, id: string) => (!!s.ward && WARD.lamps.includes(id) && !s.ward.lamps.includes(id) && lit(s) < 2) || (!!s.archive && !s.archive.opened && ARCHIVE.lamps.includes(id) && !s.archive.lamps.includes(id));
/** Spends a night's points on a mix of dangers. It only needs to know the ring and how many heroes there are. */
export function mix(s: { seed: number }, ring: Ring, heroes: number): Record<DangerId, number> {
  const more_ = Math.floor((heroes - 1) / DANGER.each), out: Record<DangerId, number> = { trap: 0, road: 0, ambush: 0, awake: 0 }; let left = DANGER.points[ring] + more_ * DANGER.more;
  const most = (x: DangerId) => x === 'awake' && ring < DANGER.roams ? 0 : DANGER.most[x] + (x === 'trap' || x === 'ambush' ? more_ : 0);
  for (;;) { const bag = (Object.keys(out) as DangerId[]).filter(x => DANGER.cost[x] <= left && out[x] < most(x)).flatMap(x => Array<DangerId>(DANGER.often[x]).fill(x)); if (!bag.length) return out; const x = shuffle(s, bag)[0]; out[x]++; left -= DANGER.cost[x]; }
}
/** Shuts some roads, and keeps the promises: there is always a way home that is not much longer, and every place can be reached. If this many can't be shut fairly, it shuts fewer. */
function shutRoads(s: BState, ring: Ring, n: number): Block[] {
  const { all, busy } = worthShutting(ring);
  for (; n > 0; n--) for (let tries = 0; tries < 20; tries++) {
    const first = shuffle(s, [...busy]).slice(0, SHUT.busy), pick = [...first, ...shuffle(s, all.filter(r => !first.includes(r)))].slice(0, n); if (!fair(ring, pick, waysOf(s))) continue;
    const one = (list: BlockId[]) => shuffle(s, [...list])[0], kinds = RINGS[ring]?.blocks ?? BLOCKS; return shuffle(s, pick).map((road, i) => ({ road, what: one(i < Math.round(n * SHUT.soft) ? kinds.soft : kinds.hard), found: false }));
  }
  return [];
}
/** Hides tonight's dangers on a ring told as a chapter. Nothing is ever hidden at a gate, or where somebody lives. */
export function endanger(s: BState, ring: Ring, tonight?: Record<DangerId, number>) {
  s.snares = null; s.shut = null; s.trod = []; s.scouted = []; if (told(s) !== ring || s.night < DANGER.from) return; const n = tonight ?? mix(s, ring, s.crew.length), doors = ringDoors(ring);
  s.shut = shutRoads(s, ring, n.road);
  const spots = shuffle(s, inRing(ring).map(x => x.id).filter(id => !doors.includes(id) && id !== gateOf(ring) && !personAt(s, id))), traps = shuffle(s, [...(RINGS[ring]?.traps ?? ['hole', 'nails', 'bell'])] as Snare[]), plain = (id: string) => roams(wakesAt(s, id));
  const spot = (fits: (id: string) => boolean = () => true) => { const at = spots.findIndex(fits); return at < 0 ? undefined : spots.splice(at, 1)[0]; }, put = (what: Snare, fits?: (id: string) => boolean) => { const at = spot(fits); if (at) s.snares![at] = what; };
  s.snares = {}; for (let i = 0; i < n.ambush; i++) put('ambush', plain); for (let i = 0; i < n.trap; i++) put(traps[i % traps.length]); for (let i = 0; i < SNARES.purse; i++) put('purse');
  for (let i = 0; i < n.awake; i++) { const at = spot(id => plain(id) && steps(wayIn(ring), id, roadsOf(s)) >= DANGER.away); if (at) rouse(s, at); }
}
/** Something is awake at this place now. */
function rouse(s: BState, id: string, kind = wakesAt(s, id)) { s.awake.push(id); if (!roams(kind)) (s.still ??= {})[id] = { kind: kind as 'guest' | 'turned' | 'nurse' | 'bookmark', took: 0 }; else if (kind === 'roller' || kind === 'redacted') (s.who ??= {})[id] = kind; }
/** Whether this walk goes past somewhere nobody has looked, or down a road that could still turn out to be shut. */
export const blind = (s: BState, path: string[]) => !!s.snares && path.some((id, i) => i > 0 && id !== MARKET && ringOf(id) === told(s) && (!s.trod?.includes(id) || (!!s.scouted && !s.scouted.includes(id) && !s.scouted.includes(path[i - 1]))));
/** Decides who is out tonight: never the same person twice in a row, and nobody when the sun doesn't reach Ring 1. The first night it is always the Lamplighter, who is close to the city. */
function meet(s: BState) {
  const f = s.chapter?.finds; if (!f) return; const last = f.person; f.done = false; f.sent = 0; f.person = null; if (lit(s) < 1) return;
  const near_ = (Object.keys(PEOPLE) as PersonId[]).filter(p => ringOf(PEOPLE[p]) === 1), far = (Object.keys(PEOPLE) as PersonId[]).filter(p => ringOf(PEOPLE[p]) === 2), deep = (Object.keys(PEOPLE) as PersonId[]).filter(p => ringOf(PEOPLE[p]) === 3), free = (list: PersonId[]) => shuffle(s, list.filter(p => p !== last && (p !== 'lamplighter' || gossip(s).length) && (p !== 'ringer' || rumours(s).length) && (p !== 'watchman' || unfoundVaults(s).length || archiveWaysHidden(s).length)))[0];
  /* in Ring 2 it is mostly Ring 2 locals; in Ring 3 it is mostly Ring 3 locals */
  if (s.night === 1) f.person = 'lamplighter';
  else if (told(s) === 3) f.person = free(deep) ?? free(near_) ?? free(far) ?? null;
  else if (told(s) === 2) f.person = shuffle(s, [...far.filter(p => p !== last && (p !== 'ringer' || rumours(s).length)), free(near_)].filter((x): x is PersonId => !!x))[0] ?? null;
  else f.person = free(s.ward?.opened ? [...near_, ...far.filter(p => p !== 'ringer')] : near_) ?? null;
}
/** The place on each ring with a great lamp to light. */
export const LAMP: Record<number, string> = { 1: '1:17', 2: '2:3' };
/** Where the gates come out: nothing is hidden there. */
const ringDoors = (ring: Ring) => NEXT_DOORS[ring] ??= inRing(ring).map(x => x.id).filter(id => NEXT[id].some(n => ringOf(n) !== ring)), NEXT_DOORS: Record<number, string[]> = {};

/* questions about the state */
/** The shortcuts that are open. */
export const waysOf = (s: BState): readonly WayId[] => s.chapter?.finds?.ways ?? [];
/** The shut roads the crew has found, or the one between two places. */
export const shutKnown = (s: BState): Block[] => s.shut?.filter(x => x.found) ?? [];
export const blockAt = (s: BState, a: string, b: string): Block | null => { const road = roadOf(a, b); return shutKnown(s).find(x => x.road === road) ?? null; };
const shutFor = (s: BState, ways: readonly WayId[], all = false): readonly Change[] => s.shut?.length ? [...ways, ...(all ? s.shut : shutKnown(s)).map(x => x.road)] : ways;
/** The streets as the crew knows them, and as they really are. Enemies live here, so they always know. */
export const roadsOf = (s: BState) => shutFor(s, waysOf(s));
const realRoads = (s: BState) => shutFor(s, waysOf(s), true);
/** Who is at this place tonight. Nothing wakes where somebody is living. */
export const personAt = (s: BState, id: string): PersonId | null => { const p = s.chapter?.finds?.person; return p && PEOPLE[p] === id && !sunk(s, id) ? p : null; };
/** Relics still lying on a table somewhere in Ring 1. */
export const hiddenRelics = (s: BState): RelicId[] => Object.keys(s.chapter?.finds?.hid ?? {}) as RelicId[];
export const isRelic = (x: string): x is RelicId => x in RELIC;
/** Whose keepsake lies here, if nobody has looked at it yet. */
export const keepsakeAt = (s: BState, id: string): NameId | null => { const c = s.chapter; return c ? (Object.keys(KEEPSAKES) as NameId[]).find(n => KEEPSAKES[n] === id && !c.names?.includes(n)) ?? null : null; };
/** The relic on the table at this place. */
export const relicAt = (s: BState, id: string): RelicId | null => hiddenRelics(s).find(r => s.chapter!.finds!.hid[r] === id) ?? null;
/** Whether a relic works its best for this hero. The Plumb-Crown makes every relic the Heir carries their own. */
export const fits = (s: BState, k: HeroId, r: RelicId) => RELIC[r].match === k || (k === 'H' && hero(s, k).relics.includes('C'));
/** The shortcuts this hero can use. The Gambit crosses all of them, open or not, and so does whoever holds the Master Key. The Warden holds it open for everyone. */
export const waysFor = (s: BState, k: HeroId): readonly WayId[] => (k === 'D' && !silenced(s, 'D')) || hero(s, k).relics.includes('K') || s.crew.some(q => up(s, q) && hero(s, q).relics.includes('K') && fits(s, q, 'K')) ? WAY_IDS : waysOf(s);
/** The streets as this hero can walk them. */
export const roadsFor = (s: BState, k: HeroId) => shutFor(s, waysFor(s, k));
/** Hidden things the crew hasn't noticed yet, as far out as the gates are open. */
export const secrets = (s: BState): (RelicId | WayId)[] => { const f = s.chapter?.finds; return !f ? [] : [...hiddenRelics(s), ...WAY_IDS.filter(w => !f.ways.includes(w) && wayRing(w) <= s.open)].filter(x => !f.known.includes(x)); };
/** The part of it the Lamplighter knows: everything in Ring 1. */
export const gossip = (s: BState) => secrets(s).filter(x => isRelic(x) || wayRing(x) === 1);
/** What the Bell-Ringer can tell: one of the Matron's stops, or who is waiting for a sleeper. */
export const rumours = (s: BState): ('stop' | 'sleeper')[] => told(s) !== 2 ? [] : [...(!s.ward!.met && s.ward!.known.length < WARD.enough ? ['stop' as const] : []), ...(asleep(s).some(x => !nameKnown(s, x)) ? ['sleeper' as const] : [])];
/** What the crew knows is waiting at this place. */
export const glintAt = (s: BState, id: string): RelicId | WayId | null => { const f = s.chapter?.finds; return !f ? null : f.known.find(x => isRelic(x) ? f.hid[x] === id : !f.ways.includes(x) && WAYS[x].far === id) ?? null; };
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
export const tomorrow = (s: BState): Sun => { const t = sunFrom(s.fed, sunNeeds(s)); return t === 'out' && s.chapter && CHAPTER.ember && s.sun !== 'guttering' ? 'guttering' : t; };
export const hero = (s: BState, k: HeroId) => s.heroes[k]!;
export const up = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp > 0 && !h.lost && !h.home; };
/** Nothing left to wait for: no actions, or they are staying put. */
export const roundDone = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !up(s, k) || !!h!.passed || !(h!.actions || h!.spare); };
/** Everybody has used their actions, so the dark takes its turn. Nobody has to ask for it. */
export const roundOver = (s: BState) => s.phase === 'dive' && s.crew.every(k => roundDone(s, k));
export const down = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp <= 0 && !h.lost && !h.home; };
export const know = (s: BState, a: HeroId, b: HeroId) => !hero(s, a).sold.includes(b) && !hero(s, b).sold.includes(a);
export const alone = (s: BState) => s.crew.length === 1;
export const load = (h: BHero) => h.relics.reduce((n, r) => n + RELIC[r].size, 0);
export const enemyAt = (s: BState, id: string) => s.awake.includes(id) || bossAt(s) === id;
/** What is awake at this place. */
export const foeAt = (s: BState, id: string): Foe => s.still?.[id]?.kind ?? s.who?.[id] ?? (s.chapter && ringOf(id) === 3 ? 'ruler' : s.chapter && ringOf(id) === 2 ? 'bearers' : 'unnamed');
/** What a search at this place could wake. Each place always wakes the same kind. */
export const wakesAt = (s: BState, id: string): Foe => !s.chapter ? 'unnamed' : ringOf(id) === 3 ? BOOKMARKS.includes(id) ? 'bookmark' : REDACTEDS.includes(id) ? 'redacted' : 'ruler' : ringOf(id) === 2 ? NURSES.includes(id) ? 'nurse' : ROLLERS.includes(id) ? 'roller' : 'bearers' : s.chapter.alone?.includes(id) ? 'turned' : GUESTS.includes(id) ? 'guest' : TURNED.includes(id) ? 'turned' : 'unnamed';
/** True when an awake Empty Ruler stands on or beside this hero, silencing their first base power. */
export const silenced = (s: BState, k: HeroId): boolean => { const h = s.heroes[k]; if (!h || !up(s, k) || h.at === MARKET) return false; return s.awake.some(id => foeAt(s, id) === 'ruler' && ringOf(id) === ringOf(h.at) && steps(h.at, id, roadsOf(s)) <= 1); };
/** Listening costs 1 action with a friend on your spot, 2 actions solo. */
export const listenCost = (s: BState, k: HeroId): number => helpers(s, k).length > 0 ? 1 : MOVES.listen.cost;
/** How many hits are left when each of the boss's two moves happens. */
export const marks = (s: BState) => { const n = bossOf(s).hits; return { steps: Math.floor(n * (1 - CHAPTER.steps) + .001), asks: Math.floor(n * (1 - CHAPTER.asks) + .001) }; };
/** Where the boss is, if it is awake: finding the key wakes it, and it never leaves the gate. */
export const bossAt = (s: BState): string | null => { const t = told(s); return t === 3 ? s.archive!.found ? ARCHIVE.gate : null : t === 2 ? s.ward!.met ? WARD.gate : null : t && s.chapter!.found ? CHAPTER.gate : null; };
export const bossOf = (s: BState) => (RINGS[told(s)] ?? RINGS[1]!).boss[s.crew.length];
/** Hits on this ring's boss so far. */
export const landedOn = (s: BState) => (told(s) === 3 ? s.archive!.landed : told(s) === 2 ? s.ward!.landed : s.chapter?.landed) ?? 0;
/** What an enemy at this place takes from one hero beside it when the round ends. A Bandage Roller only hits somebody it has wrapped. */
export const strikeAt = (s: BState, id: string, k?: HeroId) => { const f = foeAt(s, id); return bossAt(s) === id ? bossOf(s).strike : s.still?.[id] ? 0 : f === 'bearers' ? WARD.bearers : f === 'roller' ? k && !hero(s, k).wrapped ? 0 : WARD.roller : s.chapter && ringOf(id) === 3 ? ARCHIVE.strike : BOARD.strikes[ringOf(id)]; };
/** This or more wins a fight at this place, or lands a hit on the boss. */
export const foeNeeds = (s: BState, id: string) => (bossAt(s) === id ? bossOf(s).need : fightNeeds(s, ringOf(id))) - weakness(s, id);
/** How much easier the Prism and the Surety have made this enemy. */
export const weakness = (s: BState, id: string) => (s.weak ?? []).reduce((n, w) => n + (w.at === id ? w.by : 0), 0);
/** The places the key could still be in, going by the clues and by where people have looked. */
export const maybe = (s: BState): string[] => { const c = s.chapter; return !c || c.found ? [] : HIDING.filter(id => !c.hunted.includes(id) && c.clues.every(x => CLUES[x.id].includes(id))); };
/** What the chapter asks for now. */
export type Quest = 'clues' | 'key' | 'boss' | 'gate' | 'rounds' | 'matron' | 'vaults' | 'vaultKey';
export const quest = (s: BState): Quest | null => { const c = s.chapter; return !c ? null : told(s) === 3 ? s.archive!.found ? 'boss' : s.archive!.known.length >= 3 ? 'vaultKey' : 'vaults' : told(s) === 2 ? s.ward!.met ? 'boss' : s.ward!.known.length >= WARD.enough ? 'matron' : 'rounds' : c.opened ? 'gate' : c.found ? 'boss' : knows(s) ? 'key' : 'clues'; };
/** The crew has enough clues to know the key when they see it. */
export const knows = (s: BState) => (s.chapter?.clues.length ?? 0) >= CHAPTER.enough;
/** Places searched tonight in the ring the crew is working on, and what enemies have told them. Every few of these leave a clue. */
export const learned = (s: BState) => s.searched.filter(id => ringOf(id) === (told(s) || 1)).length + (s.heard ?? 0);
/** How many more places until tonight's next clue. 0 when the dark has left no more. */
export const nextClue = (s: BState) => { const c = s.chapter; if (told(s) === 3) { const a = s.archive!, left = [0, 1, 2].filter(i => !a.known.includes(a.vaults[i])).map(i => Math.max(0, ARCHIVE.searchesPerThird - a.counts[i])); return a.found || !left.length ? 0 : Math.min(...left); } if (told(s) === 2) return s.ward!.met || s.ward!.known.length >= WARD.enough || c!.given >= CHAPTER.perNight ? 0 : CHAPTER.clueEvery - learned(s) % CHAPTER.clueEvery; return !c || c.found || c.given >= CHAPTER.perNight || maybe(s).length < 2 ? 0 : CHAPTER.clueEvery - learned(s) % CHAPTER.clueEvery; };
/** Somewhere a search could still turn up a clue, or the key itself. */
export const promising = (s: BState, id: string) => { if (told(s) === 3) { const a = s.archive!, t = thirdOf(id); return ringOf(id) === 3 && !a.found && ((t !== -1 && !a.known.includes(a.vaults[t]) && !s.searched.includes(id)) || (a.known.includes(id) && !a.ruled.includes(id))); } return told(s) === 2 ? ringOf(id) === 2 && nextClue(s) > 0 && !s.searched.includes(id) : !!s.chapter && !s.chapter.found && ringOf(id) === 1 && ((knows(s) && maybe(s).includes(id)) || (nextClue(s) > 0 && !s.searched.includes(id))); };
export const jobOf = (s: BState, id: TaskId) => s.tasks.find(t => t.id === id && (t.ring === 1 || s.chapter) && !taskDone(t));
/** Jobs that carry something from one place to another. */
export const carried = (s: BState) => s.tasks.filter(t => (t.id === 'errand' || t.id === 'flowers' || t.id === 'cart' || t.id === 'proof' || t.id === 'slip') && !taskDone(t));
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
export const own = (s: BState, k: HeroId) => { const h = hero(s, k); return (has(s, k, 'V') ? RULES.vessaBonus : 0) + (h.favours?.includes('V') ? DEALS.fight : 0) + (!silenced(s, k) ? h.devour : 0) + strength(s) + borrowed(s, k) + keen(h) + (h.gift === 'S' ? GIFT.crown : 0) - (!h.fought && h.sold.includes('nerve') ? COST.nerve : 0) + (!h.fought && h.relics.includes('C') ? RELICS_DO.crown : 0) + (k === 'H' && alone(s) && !silenced(s, 'H') ? tall(h) : 0) + (k === 'D' && h.rank > 1 ? s.fight?.bet && s.fight.hero === k ? RANK.bolder : RANK.bold : 0) + (s.fight?.gem && s.fight.hero === k ? MOVES.gem.hit : 0); };
export const borrowed = (s: BState, k: HeroId) => k === 'L' && hero(s, k).rank > 1 ? RANK.fight : 0;
/** What friends beside a hero add. There is only room for so many round one enemy. */
export const helping = (s: BState, k: HeroId) => Math.min(BOARD.helpers, helpers(s, k).length) * BOARD.help;
export const bonus = (s: BState, k: HeroId) => own(s, k) + helping(s, k) + crowned(s, k) + led(s, k) + opening(s, k);
const tall = (h: BHero) => h.rank > 1 ? RANK.tall : POWER.tall;
/** What standing with the Heir adds. */
export const led = (s: BState, k: HeroId) => helpers(s, k).includes('H') && !silenced(s, 'H') ? tall(hero(s, 'H')) : 0;
/** Simeon's gift reaches friends standing on the same place. */
export const crowned = (s: BState, k: HeroId) => helpers(s, k).some(q => hero(s, q).gift === 'S') ? GIFT.crown : 0;
/** What a hero gains from an enemy here that a friend has thrown off balance. */
export const opening = (s: BState, k: HeroId) => s.off.some(o => o.at === hero(s, k).at && o.by !== k && know(s, k, o.by)) ? k === 'R' ? BOARD.team.offBest : BOARD.team.off : 0;
/** A friend on this place or the next one, who keeps watch while this hero searches. */
export const watcher = (s: BState, k: HeroId, at = hero(s, k).at) => s.crew.find(q => q !== k && up(s, q) && know(s, k, q) && ringOf(hero(s, q).at) === ringOf(at) && steps(hero(s, q).at, at, roadsOf(s)) <= 1);
/** How much safer a search is with somebody keeping watch. The Prism sees more. */
const watched = (s: BState, k: HeroId, at: string) => { const q = watcher(s, k, at); return !q ? 0 : up(s, 'P') && k !== 'P' && know(s, k, 'P') && steps(hero(s, 'P').at, at, roadsOf(s)) <= 1 ? BOARD.team.watchBest : BOARD.team.watch; };
/** The way an enemy walks. How far off the crew thinks it is may be less, if there is a shut road they haven't found. */
const roam = (s: BState, from: string, to: string, roads = realRoads(s)) => ringOf(from) === ringOf(to) ? pathTo(from, to, undefined, x => ringOf(x) === ringOf(from) && !sunk(s, x), 1, roads) : null;
/** Enemies this hero could call over: first the ones beside a friend, then the nearest. */
export function callable(s: BState, k: HeroId): string[] {
  const at = hero(s, k).at, far = k === 'L' ? BOARD.team.callFar : BOARD.team.call; if (alone(s) || at === MARKET || enemyAt(s, at)) return []; const threat = (id: string) => s.crew.some(q => q !== k && up(s, q) && hero(s, q).at === id) ? 0 : 10;
  /* the boss can't be moved, but it can be made to look the wrong way */
  const boss = bossAt(s), mates = boss && s.crew.some(q => q !== k && up(s, q) && know(s, k, q) && hero(s, q).at === boss);
  return [...s.awake.filter(x => !s.still?.[x]), ...(boss && mates ? [boss] : [])].map(id => ({ id, n: roam(s, id, at, roadsOf(s))?.length ?? 99 })).filter(x => x.n > 0 && x.n <= far && !s.off.some(o => o.at === x.id && o.at === boss)).sort((a, b) => threat(a.id) + a.n - threat(b.id) - b.n).map(x => x.id);
}
/** Who the Surety is sworn to tonight: the friend they chose, or the only one they have. Alone, it is themselves. */
export const swornTo = (s: BState): HeroId | null => { const h = s.heroes.U; if (!h || h.lost || !s.crew.includes('U') || silenced(s, 'U')) return null; if (alone(s)) return 'U'; const pals = s.crew.filter(q => q !== 'U' && !hero(s, q).lost && know(s, 'U', q)); return h.bond && pals.includes(h.bond) ? h.bond : pals.length === 1 ? pals[0] : null; };
/** Who loses health for what they owe if the morning ended now, and who the gods take. The Surety and their friend owe together: only one of them loses health, and nobody is taken until they both owe too much. */
export function tolls(s: BState): { toll: HeroId[]; taken: HeroId[]; free: HeroId[]; /** They owe, but the gods wait: the sun is low, or there is too little left to take. */ wait: HeroId[] } {
  const out = { toll: [] as HeroId[], taken: [] as HeroId[], free: [] as HeroId[], wait: [] as HeroId[] }, waits = (k: HeroId) => !!s.chapter && (hero(s, k).max <= CHAPTER.least || !!CHAPTER.mercy && tomorrow(s) === 'guttering'), all = [...s.crew, ...resting(s)].filter(k => !hero(s, k).lost), pal = swornTo(s), pair = pal && !hero(s, pal).lost ? pal === 'U' ? ['U' as const] : ['U' as const, pal] : [], both = pair.reduce((n, k) => n + hero(s, k).debt, 0), shared = pair.length > 1 && both < LONG.takenAt * 2 && both > 0, pays = shared ? [...pair].sort((a, b) => hero(s, b).max - hero(s, a).max)[0] : null;
  for (const k of all) { const h = hero(s, k); if (shared && pair.includes(k as 'U')) { if (k === pays) out[waits(k) ? 'wait' : h.favours?.includes('O') ? 'free' : h.max > 1 ? 'toll' : 'taken'].push(k); else if (h.debt) out.free.push(k); continue; } if (!h.debt) continue; if (h.debt >= LONG.takenAt || (h.max <= 1 && !waits(k) && !h.favours?.includes('O') && !(k === 'U' && pal === 'U' && h.debt === 1))) out.taken.push(k); else if (h.favours?.includes('O') || (k === 'U' && pal === 'U' && h.debt === 1)) out.free.push(k); else out[waits(k) ? 'wait' : 'toll'].push(k); }
  return out;
}
/** The Warden can push an enemy back from their own place or the next one, if there is somewhere to push it: as far from everybody as possible. */
export function shoveTo(s: BState, spot: string): string | null {
  const crew = s.crew.filter(k => up(s, k)).map(k => hero(s, k).at), free = nextTo(spot, realRoads(s)).filter(id => id !== MARKET && ringOf(id) === ringOf(spot) && !sunk(s, id) && !enemyAt(s, id) && !crew.includes(id) && !personAt(s, id)), far = (id: string) => Math.min(...crew.map(at => steps(at, id, realRoads(s)))); return free.sort((a, b) => far(b) - far(a))[0] ?? null;
}
/** An enemy the Warden can push back now. At first, only one that has just woken. */
export const shovable = (s: BState, spot: string) => s.awake.includes(spot) && (hero(s, 'W').rank > 0 || !!s.woke?.includes(spot)) && !!shoveTo(s, spot);
/** Enemies about to follow somebody, that the Warden is close enough to shut out. */
export const shuttable = (s: BState): { spot: string; hero: HeroId; hits: boolean }[] => coming(s).flatMap(x => { const spot = x.type === 'hunt' ? x.from : x.type === 'strike' && (x.spot !== bossAt(s) || !hero(s, 'W').barred) ? x.spot : ''; return spot && (x.type === 'hunt' || x.type === 'strike') && steps(hero(s, 'W').at, spot, roadsOf(s)) <= POWER.reach ? [{ spot, hero: x.hero, hits: x.type === 'strike' }] : []; }).filter((x, i, all) => all.findIndex(y => y.spot === x.spot) === i);
/** A small job the Heir could finish from here. */
export const claimable = (s: BState): Task[] => { const h = hero(s, 'H'); return h.at === MARKET ? [] : tasksOn(s, ringOf(h.at)).filter(t => !taskDone(t) && (!t.by || t.by === 'H') && (t.at.includes(h.at) || t.id === 'beat' || t.id === 'search')); };
/** The Prism's own light: heroes who need nobody else's. */
export const shone = (s: BState, k: HeroId) => up(s, 'P') && !silenced(s, 'P') && steps(hero(s, k).at, hero(s, 'P').at, roadsOf(s)) <= 1;
/** What the crew is paid for by the Split Tally every morning. */
export const tallied = (s: BState): HeroId | undefined => s.crew.find(k => !hero(s, k).lost && hero(s, k).relics.includes('T') && (fits(s, k, 'T') || hero(s, k).gems >= RELICS_DO.bag));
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
export const partners = (s: BState, k: HeroId) => up(s, k) && hero(s, k).at !== MARKET ? s.crew.filter(q => q !== k && (up(s, q) || down(s, q)) && hero(s, q).at !== MARKET && steps(hero(s, q).at, hero(s, k).at, roadsOf(s)) <= (up(s, q) && (k === 'D' || q === 'D') ? 1 : 0) && know(s, k, q)) : [];
/** How many gems could change hands. */
export const givable = (s: BState, from: HeroId, to: HeroId) => up(s, to) ? Math.max(0, Math.min(hero(s, from).gems, carry(s, to) - hero(s, to).gems)) : 0;
/** Friends share the price of a year, so it only lasts the night. */
export const shares = (s: BState, k: HeroId) => s.crew.some(q => q !== k && !hero(s, q).lost && know(s, k, q));
/** How many gems a hero can hold tonight, how many actions they get, and what a win pays them. */
export const carry = (s: BState, k: HeroId) => { const h = hero(s, k); return Math.max(1, sizeOf(s).carry + (h.gift === 'V2' ? GIFT.carry : h.gift === 'S2' ? GIFT.back : 0) + (h.favours?.includes('S') ? DEALS.carry : 0) + held(h, 'carry') + (k === 'H' && h.rank > 0 ? RANK.carry : 0) - (h.sold.includes('strength') ? COST.strength : 0)); };
export const actionsOf = (s: BState, k: HeroId) => Math.max(1, sizeOf(s).actions + (hero(s, k).gift === 'I3' ? GIFT.actions : 0) + (s.round === 1 && hero(s, k).favours?.includes('I') ? DEALS.actions : 0) - (s.round === 1 && hero(s, k).sold.includes('hour') ? COST.hour : 0));
/** The gems at home. */
export const chestOf = (s: BState) => s.chapter?.chest?.gems ?? 0;
/** What a favour costs from this god tonight. */
export const favourCost = (s: BState, g: GodId) => DEALS.favour - (s.chapter?.chest?.mood === g ? DEALS.mood : 0) + (spited(s, g) ? DEALS.rival : 0);
/** Somebody has bought from this god's rival tonight. */
export const spited = (s: BState, g: GodId) => !!RIVAL[g] && s.crew.some(k => hero(s, k).god === RIVAL[g]);
/** What this hero sold for good, and which god could give it back. */
/** Nobody can sell a year when there is too little left to live on. */
export const canAge = (s: BState, k: HeroId) => !s.chapter || hero(s, k).max > CHAPTER.least;
export const regains = (s: BState, k: HeroId): { what: Regain; god: GodId }[] => !s.chapter?.chest ? [] : [...new Set(hero(s, k).sold)].filter(x => !isFriend(x) || s.crew.includes(x)).map(what => ({ what, god: what === 'year' ? 'A' : what === 'past' || isFriend(what) ? 'I' : ALL_GODS.find(g => PRICE[g] === what)! }));
/** What the sun needs to keep lighting Ring 1. */
export const safeSun = (s: BState) => Math.ceil(sunNeeds(s) / 2);
export const prize = (s: BState, k: HeroId) => law(s).prize + (hero(s, k).gift === 'V3' ? GIFT.prize : 0);
/** The enemy Last Kindness would lay to rest: the one here, or the one beside the Bearer that threatens a friend. */
export function kindTo(s: BState): string | null { const at = hero(s, 'B').at; if (enemyAt(s, at)) return at; const by = nextTo(at, roadsOf(s)).filter(id => ringOf(id) === ringOf(at) && enemyAt(s, id)); return by.find(id => s.crew.some(q => up(s, q) && hero(s, q).at === id)) ?? by[0] ?? null; }
/** Heroes who can take a step this morning. The sun has to be bright, and only one hero rises. */
export const risers = (s: BState): HeroId[] => s.chapter ? s.phase === 'dawn' ? s.crew.filter(k => s.chapter!.owed.includes(k) && !hero(s, k).lost && hero(s, k).rank < RANK.steps) : [] : s.phase === 'dawn' && (s.sun === 'bright' || s.sun === 'blazing') && !s.dawn?.rose ? s.crew.filter(k => !hero(s, k).lost && hero(s, k).rank < RANK.steps) : [];
export const taskDone = (t: Task) => t.have >= t.need;
export const tasksOn = (s: BState, ring: number) => s.tasks.filter(t => t.ring === ring);
/** What the crew has gained by finishing every task on a ring. */
export const strength = (s: BState) => ([1, 2] as Ring[]).filter(r => s.chapter ? s.tasks.some(t => t.id === 'beat' && t.ring === r && taskDone(t)) : tasksOn(s, r).length && tasksOn(s, r).every(taskDone)).length * BOARD.tasks.strength;
/** The farthest ring a hero may walk to. */
export const floor = (s: BState) => closed(s) ? s.edge ? s.open : 0 : Math.min(s.edge, s.open);
export interface Danger { level: 'ready' | 'dangerous' | 'deadly'; /** This or more beats an enemy there. */ roll: number; wounds: number; /** How many hits the weakest hero can take. */ hits: number; weakest: HeroId; light: boolean }
/** How a ring would treat this crew right now. It uses the real odds, so the warning is never a bluff. */
export function danger(s: BState, ring: number): Danger {
  const live = s.crew.filter(k => up(s, k));
  const best = Math.max(0, ...live.map(k => own(s, k))), roll = Math.max(1, fightNeeds(s, ring) - best), wounds = s.chapter && ring === 3 ? ARCHIVE.strike : BOARD.strikes[ring], weakest = [...live].sort((a, b) => hero(s, a).hp - hero(s, b).hp)[0] ?? s.crew[0], hits = Math.max(1, Math.ceil(hero(s, weakest).hp / wounds)), light = ring <= lit(s) || live.some(k => hero(s, k).gift === 'A3') || live.includes('P') || live.reduce((n, k) => n + hero(s, k).gems, 0) >= law(s).light;
  const score = Math.max(0, 7 - roll) / 6 * hits - (light ? 0 : .5); return { level: score >= 2 ? 'ready' : score >= 1 ? 'dangerous' : 'deadly', roll, wounds, hits, weakest, light };
}
export const stride = (h: BHero, k?: HeroId, quiet = false) => ((h.back && k !== 'H' || h.leads || h.cart) && h.gift !== 'S2' || h.wrapped ? BOARD.burden : BOARD.stride) + (h.gift === 'T' ? GIFT.stride : 0) + (k === 'D' && !quiet ? POWER.stride : 0);
export const seaNeeds = (s: BState) => Math.max(1, law(s).darkAt - s.round);
/** Gems never run out. A place that already gave its gems, or a ring whose easy ones are gone, still gives this many, on this or more. */
export const THIN = { gems: 6, finds: 1 };
/** A hero this many gems behind a friend finds this many more, and finds them this much more easily, so nobody ends a night with nothing while the others are full. */
export const SHARE = { behind: 3, finds: 1, luck: 1 };
export const isThin = (s: BState, id: string) => s.empty.includes(id) || s.gems[ringOf(id)] === 0;
/** What woke here is gone, so nothing else wakes here tonight, and what it sat on is easy to find. */
export const cleared = (s: BState, id: string) => !!s.beaten?.includes(id);
export const isBehind = (s: BState, k: HeroId) => s.crew.some(q => q !== k && !hero(s, q).lost && hero(s, q).gems - hero(s, k).gems >= SHARE.behind);
/** The rolls that matter at this place: this or less wakes an enemy, this or more finds gems. */
export const oddsAt = (s: BState, id: string, k?: HeroId) => { const kind = s.kinds[id] ?? 'plain', x = BOARD.site[kind], gift = k && hero(s, k).gift, left = s.gems[ringOf(id)] ?? 0, thin = isThin(s, id), late = !!k && isBehind(s, k), finds = (thin ? THIN.finds : ringOf(id) + x.extra) + (gift === 'V2' ? GIFT.find : 0) + (late ? SHARE.finds : 0), wakes = kind === 'plain' ? law(s).plain : x.enemy; const enemy = personAt(s, id) || cleared(s, id) ? 0 : Math.max(0, wakes - sizeOf(s).hush - (gift === 'A3' ? GIFT.hush : 0) - (k ? watched(s, k, id) : 0) - (calmed(s, id) ? CHAPTER.hush : 0) + (wakes && k && hero(s, k).sold.includes('shadow') ? COST.shadow : 0)) + (s.chapter && sunk(s, id) ? CHAPTER.gloom : 0); return { relic: s.relicDeck.length && !s.empty.includes(id) ? law(s).relic[ringOf(id) - 2] ?? 7 : 7, enemy, gems: Math.max(thin ? THIN.gems - (late ? SHARE.luck : 0) : cleared(s, id) ? 1 : x.gems - (late ? SHARE.luck : 0), enemy + 1), finds: left < 0 ? finds : Math.min(Math.max(left, THIN.finds), finds) }; };
/** Digging at the place a hero stands on. */
export const digOdds = (s: BState, k: HeroId) => { const at = hero(s, k).at, o = oddsAt(s, at, k), enemy = personAt(s, at) ? 0 : Math.min(5, o.enemy + MOVES.dig.wakes); return { enemy, gems: Math.max(MOVES.dig.gems, enemy + 1), finds: o.finds }; };
/** Where a hero can dig: gems were found here, and nobody has dug yet. */
export const diggable = (s: BState, id: string) => !!s.chapter && (ringOf(id) === 1 || ringOf(id) === told(s)) && s.empty.includes(id) && !s.dug?.includes(id);
/** The great lamp is lit, so this ring sleeps more soundly tonight. */
const calmed = (s: BState, id: string) => !!s.chapter && ringOf(id) === 1 && s.tasks.some(t => t.id === 'lamp' && t.ring === 1 && taskDone(t));
/** A walk within this round: the places on the way, and what it costs. Nobody walks past an enemy. */
export function route(s: BState, k: HeroId, to: string): { path: string[]; cost: number } | null {
  const h = hero(s, k), step_ = stride(h, k, silenced(s, k)), path = to === h.at ? null : pathTo(h.at, to, id => bars(s, h, id), tread(s, k), step_, /* the harbour light shows the whole way home, round every shut road */ to === MARKET && h.gift === 'G2' ? shutFor(s, waysFor(s, k), true) : roadsFor(s, k));
  return path ? { path, cost: Math.max(0, (to === MARKET && h.gift === 'G2' ? 1 : Math.ceil(path.length / step_)) - (h.swift ? 1 : 0)) } : null;
}
/** What stops a walk: the city, and enemies, unless Tamsin showed the way past them. */
const bars = (s: BState, h: BHero, id: string) => id === MARKET || (h.gift !== 'T2' && enemyAt(s, id));
/** Everywhere a hero could walk to with the actions they have. Maren's harbour light brings them home from anywhere. */
const walks = (s: BState, k: HeroId): string[] => { const h = hero(s, k), n = h.actions + (h.swift ? 1 : 0); if (!n) return []; const list = reach(h.at, n * stride(h, k, silenced(s, k)), id => bars(s, h, id), tread(s, k), roadsFor(s, k)); if (h.gift === 'G2' && h.at !== MARKET && !list.includes(MARKET) && route(s, k, MARKET)) list.push(MARKET); return list; };
/** What the next search here will turn up, when somebody has already seen it. */
export const foretold = (s: BState, id: string, k?: HeroId): 'enemy' | 'nothing' | 'gems' | 'relic' | null => { const v = s.shown?.[id]; if (!v || s.empty.includes(id)) return null; const o = oddsAt(s, id, k); return v <= o.enemy ? 'enemy' : v < o.gems ? 'nothing' : v >= o.relic ? 'relic' : 'gems'; };
export const boltedAt = (s: BState, id: string) => !!s.bolts?.includes(id);
/** An awake enemy stands on the short way, so this walk goes round it. */
export function blocked(s: BState, k: HeroId, to: string): boolean { if (hero(s, k).gift === 'T2' || (!s.awake.length && !bossAt(s))) return false; const h = hero(s, k), r = route(s, k, to), free = pathTo(h.at, to, id => id === MARKET, tread(s, k), stride(h, k), roadsFor(s, k)); return !!free && (!r || r.path.length > free.length); }
/** A road the crew knows is shut makes this walk longer than it would be on another night. */
export function detour(s: BState, k: HeroId, to: string): boolean { if (!shutKnown(s).length) return false; const h = hero(s, k), r = route(s, k, to), usual = pathTo(h.at, to, id => bars(s, h, id), tread(s, k), stride(h, k), waysFor(s, k)); return !!r && !!usual && r.path.length > usual.length; }
/** Shut roads this hero stands beside, and could take apart. */
export const dismantlable = (s: BState, k: HeroId): Block[] => { const h = hero(s, k); return enemyAt(s, h.at) ? [] : shutKnown(s).filter(x => isSoft(x.what) && h.actions >= clearing(x).cost && endsOf(x.road).includes(h.at)); };
/** Any street the dark hasn’t taken can be searched, as often as anybody likes. */
export const searchable = (s: BState, id: string) => id !== MARKET && (dry(s)(id) || (!!s.chapter && sunk(s, id) && s.crew.some(k => up(s, k) && hero(s, k).at === id)));
/** A place worth the walk: nobody found its gems yet, or a clue, the key or a task may still be there. */
export const untried = (s: BState, id: string) => searchable(s, id) && (!s.empty.includes(id) || promising(s, id) || s.tasks.some(t => t.ring === ringOf(id) && !taskDone(t) && (t.id === 'key' ? t.at.includes(id) : t.id === 'search' && !s.searched.includes(id))));
/** A great lamp that this place still needs lit. */
export const lampHere = (s: BState, id: string) => s.tasks.some(t => t.id === 'lamp' && !taskDone(t) && t.at[0] === id);
/** Heroes who would be left to the dark if this one goes home. Nobody is lost inside the light. */
export const strands = (s: BState, k: HeroId): HeroId[] => s.crew.some(q => q !== k && up(s, q)) ? [] : s.crew.filter(q => q !== k && down(s, q) && hero(s, k).back !== q && unlit(s, hero(s, q).at));
export function goal(s: BState) {
  const here = s.crew.map(k => hero(s, k)).filter(h => !h.lost), sun = Math.max(0, sunNeeds(s) - s.fed), debts = here.concat(resting(s).map(k => hero(s, k))).reduce((n, h) => n + h.debt, 0);
  /* in the morning the bags are empty, and everything is on the table */
  const bags = s.phase === 'choose' ? s.choosing!.pool : s.phase === 'dawn' ? 0 : here.reduce((n, h) => n + h.gems, (s.chapter?.finds?.sent ?? 0) + (s.trip?.pool ?? 0));
  return { sun, debts, need: sun + debts, have: bags + chestOf(s) + Math.min(debts, here.reduce((n, h) => n + load(h) - (s.chapter?.finds ? load(h) : 0), 0)) };
}
/** The most the crew could still bring home. Gems never run out, only the streets do. */
export const possible = (s: BState) => s.edge > 0 ? Infinity : goal(s).have;
/** Who an enemy hits: whoever stands guard, or the healthiest hero beside it. */
const struck = (s: BState, id: string, hp: (k: HeroId) => number, but: HeroId[] = []) => s.held?.includes(id) ? undefined : s.crew.filter(k => !but.includes(k) && up(s, k) && hero(s, k).at === id && hp(k) > 0).sort((a, b) => +hero(s, b).guard - +hero(s, a).guard || hp(b) - hp(a))[0] as HeroId | undefined;
/** What that hit costs, before Ansel's gift. */
const blow = (s: BState, k: HeroId, id: string) => Math.max(0, strikeAt(s, id, k) - (hero(s, k).guard ? guards(k) : 0));
/** Where the Procession takes whoever it hits: 1 place farther from the way in, if there is room. */
export function carriesTo(s: BState, from: string, taken: string[] = s.awake): string | null { const real = realRoads(s), far = (id: string) => steps(WARD.in, id); return nextTo(from, real).filter(id => ringOf(id) === 2 && far(id) > far(from) && !sunk(s, id) && !taken.includes(id) && bossAt(s) !== id && id !== WARD.gate && !personAt(s, id)).sort((a, b) => far(b) - far(a) || +a.slice(2) - +b.slice(2))[0] ?? null; }
/** Where an awake enemy goes when the round ends, if anyone is close. The Procession goes for whoever is hurt the most. */
function hunt(s: BState, id: string, taken: string[], hp: (k: HeroId) => number): { to: string; path: string[]; hero: HeroId } | null {
  if (s.held?.includes(id)) return null; const maxDist = (k: HeroId) => BOARD.hunts + (hero(s, k).curse ? FATE.huntBonus : 0); const prey = s.crew.filter(k => up(s, k) && hp(k) > 0 && hero(s, k).gift !== 'G3' && !(k === 'W' && hero(s, k).rank > 1) && ringOf(hero(s, k).at) === ringOf(id)).map(k => ({ k, path: pathTo(id, hero(s, k).at, undefined, x => ringOf(x) === ringOf(id) && !sunk(s, x) && !boltedAt(s, x), 1, realRoads(s)) })).filter(x => x.path && x.path.length <= maxDist(x.k) && x.path.length > 0).sort((a, b) => (+!!hero(s, b.k).curse - +!!hero(s, a.k).curse) || (foeAt(s, id) === 'bearers' ? hp(a.k) - hp(b.k) : 0) || a.path!.length - b.path!.length)[0];
  if (!prey) return null; let n = Math.min(law(s).pace, prey.path!.length); while (n && taken.includes(prey.path![n - 1])) n--; return n ? { to: prey.path![n - 1], path: prey.path!.slice(0, n), hero: prey.k } : null;
}
export type BComing = { type: 'steal' | 'slow'; hero: HeroId; spot: string } | { type: 'strike'; hero: HeroId; spot: string; wounds: number; /** The Procession takes them with it. */ to?: string } | { type: 'wrap'; hero: HeroId; spot: string } | { type: 'ribbonTag'; hero: HeroId; spot: string } | { type: 'ribbonPull'; hero: HeroId; spot: string; to: string } | { type: 'copy'; hero: HeroId; spot: string; does: 'hunt' | 'fade' | 'strike' | 'nothing' } | { type: 'hunt'; from: string; to: string; path: string[]; hero: HeroId } | { type: 'light'; hero: HeroId; ring: number; free: boolean; cost: number } | { type: 'dark'; heroes: HeroId[]; ring: number } | { type: 'darkToll'; hero: HeroId; /** They have a gem for it. */ pays: boolean };
/** Who lights the way for heroes on an unlit ring: Ansel's lantern, or gems from whoever holds the most. */
function lightFrom(s: BState, here: HeroId[], gems = (k: HeroId) => hero(s, k).gems): { hero: HeroId; free: boolean; cost: number } | null {
  const lamp = here.find(k => hero(s, k).gift === 'A3'), cost = law(s).light, rich = [...here].sort((a, b) => gems(b) - gems(a))[0];
  return lamp ? { hero: lamp, free: true, cost: 0 } : here.reduce((n, k) => n + gems(k), 0) >= cost ? { hero: rich, free: false, cost } : null;
}
/** Everything awake that can hit: the boss strikes first, and never moves. */
const foes = (s: BState) => { const b = bossAt(s), a = s.awake.filter(x => !s.still?.[x]); return b ? [...Array.from({ length: bossOf(s).many ?? 1 }, () => b), ...a] : a; };
/** One place closer from `from` toward `target`, along open roads. */
const pullToward = (s: BState, from: string, target: string): string | null => { const p = roam(s, from, target); return p?.length ? p[0] : null; };
/** What a Redacted at `spot` will copy from the nearest hero within 2 places. */
export function copyOf(s: BState, spot: string): { hero: HeroId; does: 'hunt' | 'fade' | 'strike' | 'nothing' } | null {
  const near_ = s.crew.filter(k => up(s, k) && ringOf(hero(s, k).at) === ringOf(spot)).map(k => ({ k, d: roam(s, spot, hero(s, k).at)?.length ?? 99 })).filter(x => x.d <= 2).sort((a, b) => a.d - b.d)[0];
  if (!near_) return null;
  const act = hero(s, near_.k).lastAct ?? 'other';
  return { hero: near_.k, does: act === 'walk' ? 'hunt' : act === 'search' ? 'fade' : act === 'fight' ? 'strike' : 'nothing' };
}
/** What the ones that never move do when the round ends, before anyone is hit. */
function quietly(s: BState): ({ type: 'steal' | 'slow'; hero: HeroId; spot: string } | { type: 'ribbonTag'; hero: HeroId; spot: string } | { type: 'ribbonPull'; hero: HeroId; spot: string; to: string })[] {
  const out: ReturnType<typeof quietly> = [], left = /* never a gem somebody only just found */ Object.fromEntries(s.crew.map(k => [k, hero(s, k).gems - (hero(s, k).fresh ?? 0)])) as Record<HeroId, number>, slow = new Set<HeroId>();
  for (const spot of s.awake) {
    const x = s.still?.[spot]; if (!x) continue;
    if (x.kind === 'bookmark') {
      const tagged = s.crew.find(k => up(s, k) && hero(s, k).ribbon === spot);
      if (tagged) {
        if (!hero(s, tagged).guard && steps(hero(s, tagged).at, spot, realRoads(s)) > 0) {
          const to = pullToward(s, hero(s, tagged).at, spot);
          if (to) out.push({ type: 'ribbonPull', hero: tagged, spot, to });
        }
      } else {
        const prey = s.crew.find(k => up(s, k) && !hero(s, k).ribbon && (roam(s, spot, hero(s, k).at)?.length ?? 99) <= 1);
        if (prey) out.push({ type: 'ribbonTag', hero: prey, spot });
      }
      continue;
    }
    const close = s.crew.filter(k => up(s, k) && (x.kind !== 'guest' || hero(s, k).gift !== 'K3') && (roam(s, spot, hero(s, k).at)?.length ?? 99) <= (x.kind === 'guest' ? CHAPTER.guest : x.kind === 'nurse' ? WARD.nurse : CHAPTER.turned) && (x.kind !== 'nurse' || hero(s, k).hp < hero(s, k).max));
    if (x.kind === 'guest') { const k = close.filter(q => left[q] > 0).sort((a, b) => left[b] - left[a])[0]; if (k) { left[k]--; out.push({ type: 'steal', hero: k, spot }); } } else for (const k of close) if (!slow.has(k)) { slow.add(k); out.push({ type: 'slow', hero: k, spot }); }
  }
  return out;
}
/** Everything certain to happen if the round ends now. Only the dark coming in is left to the dice. */
export function coming(s: BState): BComing[] {
  if (s.calm) return []; const boss = bossAt(s), first = quietly(s), out: BComing[] = [...first], purse = (k: HeroId) => hero(s, k).gems - first.filter(x => x.type === 'steal' && x.hero === k).length, hp = Object.fromEntries(s.crew.map(k => [k, hero(s, k).hp])) as Record<HeroId, number>, safe = Object.fromEntries(s.crew.map(k => [k, hero(s, k).shield])) as Record<HeroId, number>, now = [...s.awake, ...(boss ? [boss] : [])], stands = new Set(s.crew.filter(k => hero(s, k).stand)), fall = (k: HeroId) => { if (hp[k] <= 0 && stands.delete(k)) hp[k] = hero(s, k).max; };
  const line: HeroId[] = []; for (const spot of foes(s)) { if (spot !== boss && foeAt(s, spot) === 'redacted') { const c = copyOf(s, spot); if (c) out.push({ type: 'copy', hero: c.hero, spot, does: c.does }); continue; } const k = struck(s, spot, q => hp[q], spot === boss ? line : []); if (k && spot === boss) line.push(k); if (k && spot !== boss && foeAt(s, spot) === 'roller' && !hero(s, k).wrapped && !hero(s, k).guard) out.push({ type: 'wrap', hero: k, spot }); else if (k) { const hit = blow(s, k, spot), wounds = safe[k] ? 0 : hit; if (hit && safe[k]) safe[k]--; hp[k] -= wounds; fall(k); const to = spot !== boss && foeAt(s, spot) === 'bearers' && !hero(s, k).guard && hp[k] > 0 ? carriesTo(s, spot, now) : null; if (to) now[now.indexOf(spot)] = to; out.push({ type: 'strike', hero: k, spot, wounds, ...(to ? { to } : {}) }); } else if (spot !== boss) { const h = hunt(s, spot, now, q => hp[q]); if (h) { now[now.indexOf(spot)] = h.to; out.push({ type: 'hunt', from: spot, ...h }); } } }
  for (const ring of [1, 2, 3]) { if (ring <= lit(s)) continue; const here = s.crew.filter(k => up(s, k) && hp[k] > 0 && ringOf(hero(s, k).at) === ring && unlit(s, hero(s, k).at) && !sunk(s, hero(s, k).at)); if (!here.length) continue; if (here.every(k => shone(s, k))) { out.push({ type: 'light', ring, hero: 'P', free: true, cost: 0 }); continue; } const pay = lightFrom(s, here.filter(k => !shone(s, k)), purse); out.push(pay ? { type: 'light', ring, ...pay } : { type: 'dark', heroes: here.filter(k => !safe[k] && !shone(s, k)), ring }); } for (const k of s.crew) if (up(s, k) && hp[k] > 0 && sunk(s, hero(s, k).at) && !shone(s, k)) out.push({ type: 'darkToll', hero: k, pays: purse(k) > 0 });
  return out;
}
/** An enemy already awake close to here. Noise brings that one, never a second. */
export const trail = (s: BState, at: string) => s.awake.filter(id => !s.still?.[id]).map(id => ({ id, n: roam(s, id, at)?.length ?? 99 })).filter(x => x.n <= BOARD.hunts).sort((a, b) => a.n - b.n)[0]?.id;
/** One that never moves, close enough that nothing else wakes here. */
const hushedBy = (s: BState, at: string) => s.awake.find(id => s.still?.[id] && (roam(s, id, at)?.length ?? 99) <= BOARD.hunts);
/** What a bad roll at this place does: wakes something new, brings one that is already awake, or only makes one that never moves look up. */
export function stirs(s: BState, at: string): { how: 'wakes' | 'comes' | 'stays'; foe: Foe } { const near_ = trail(s, at); if (near_) return { how: 'comes', foe: foeAt(s, near_) }; const by = hushedBy(s, at); return by ? { how: 'stays', foe: foeAt(s, by) } : { how: 'wakes', foe: wakesAt(s, at) }; }
const near = (s: BState, k: HeroId) => k !== 'B' && up(s, 'B') && know(s, k, 'B') && steps(hero(s, k).at, hero(s, 'B').at, roadsOf(s)) <= 1;
/** Selling your past costs you Forget Me. The first step on the path finds it again. */
export const canSlip = (s: BState) => { const h = s.heroes.L; return !!h && h.forgetMe > 0 && !silenced(s, 'L') && (!forgot(h) || h.rank > 0); };
/** Alone, the Bearer breathes for themself. */
const canBreathe = (s: BState, k: HeroId) => !s.breathUsed && !silenced(s, 'B') && (near(s, k) || (k === 'B' && alone(s) && !forgot(hero(s, 'B'))));
const canTakePain = (s: BState, k: HeroId) => { const h = hero(s, k); return k !== 'B' && s.crew.includes('B') && up(s, 'B') && know(s, k, 'B') && !h.lost && !h.home && h.at !== MARKET && steps(h.at, hero(s, 'B').at, roadsOf(s)) <= 1 && h.hp < h.max; };

/** The Surety can swear to a friend once a night. With only one friend, there is nothing to choose. */
function bonds(s: BState, a: BAction[]) { const h = s.heroes.U; if (!h || !s.crew.includes('U') || h.lost || h.bond) return; const pals = s.crew.filter(q => q !== 'U' && !hero(s, q).lost && know(s, 'U', q)); if (pals.length > 1) for (const friend of pals) a.push({ type: 'bond', hero: 'U', friend }); }
/** The moves only the six later heroes have. Selling your past costs you the second of your two powers. */
function powers(s: BState, k: HeroId, a: BAction[]) {
  const h = hero(s, k), foe = enemyAt(s, h.at), by = [h.at, ...nextTo(h.at, roadsOf(s))].filter(id => id !== MARKET); if (h.at === MARKET && k !== 'P') return;
  if (k === 'P' && h.looks && !forgot(h)) for (const spot of by) { if (enemyAt(s, spot)) { if (!s.weak?.some(w => w.at === spot && w.who === 'P')) a.push({ type: 'crack', hero: k, spot }); } else if (peekable(s, spot)) a.push({ type: 'peek', hero: k, spot }); }
  if (k === 'W') { if (h.shuts && !silenced(s, 'W')) for (const x of shuttable(s)) a.push({ type: 'shut', hero: k, spot: x.spot }); if (h.pushes && !forgot(h)) for (const spot of by) if (shovable(s, spot)) a.push({ type: 'shove', hero: k, spot }); }
  if (k === 'U' && h.marks && !s.marked && !forgot(h)) for (const spot of by) if (enemyAt(s, spot)) a.push({ type: 'mark', hero: k, spot });
  if (k === 'Q' && h.calms && !s.calm && !forgot(h)) a.push({ type: 'calm', hero: k });
  if (k === 'H' && h.claims && h.actions && !h.back && !forgot(h)) for (const t of claimable(s)) if (!foe || t.id === 'beat') a.push({ type: 'claim', hero: k, job: t.id });
}
/** A search here would be decided by the dice, and nobody knows how yet. */
const peekable = (s: BState, id: string, seen = false) => id !== MARKET && dry(s)(id) && !s.empty.includes(id) && !personAt(s, id) && (seen || !s.shown?.[id]);
export function legal(s: BState): BAction[] {
  const a: BAction[] = [];
  if (s.hidden && !s.bared) for (const k of s.crew) { const x = s.hidden[k], h = hero(s, k); if (!x || h.lost) continue; if (s.phase === 'bargain' && dealOf(s, k)?.said === null) a.push({ type: 'deal', hero: k, yes: true }, { type: 'deal', hero: k, yes: false }); if (s.phase === 'dive') for (let n = 0; n <= HIDE.keep; n++) if (n !== x.keep) a.push({ type: 'keep', hero: k, gems: n }); }
  if (s.hidden) for (const k of s.crew) { const x = s.hidden[k]; if (!x?.pocket || hero(s, k).lost) continue; if ((s.phase === 'bargain' || s.phase === 'choose') && hero(s, k).debt) a.push({ type: 'pocket', hero: k, on: 'debt' }); if (s.phase === 'choose') a.push({ type: 'pocket', hero: k, on: 'pile' }); }
  if (s.phase === 'bargain') {
    for (const k of s.crew) if (!hero(s, k).god) for (const god of openGods(s)) if (!s.crew.some(q => hero(s, q).god === god)) { const own_ = PRICE[god]; if (own_ && (own_ === 'word' || !hero(s, k).sold.includes(own_))) a.push({ type: 'buy', hero: k, god, pay: own_ }); if (law(s).years && canAge(s, k)) a.push({ type: 'buy', hero: k, god, pay: 'year' }); if (own_) continue; if (alone(s) && !forgot(hero(s, k))) a.push({ type: 'buy', hero: k, god, pay: 'past' }); if (god === 'V' && s.chapter?.finds && spoonWith(s)) a.push({ type: 'buy', hero: k, god, pay: 'spoon' }); for (const q of s.crew) if (q !== k && know(s, k, q)) a.push({ type: 'buy', hero: k, god, pay: 'memory', forget: q }); }
    const chest = s.chapter?.chest; if (chest) for (const k of s.crew) { for (const god of openGods(s)) if (!chest.sold.includes(god) && chest.gems >= favourCost(s, god)) a.push({ type: 'favour', hero: k, god }); if (chest.gems >= DEALS.back) for (const x of regains(s, k)) a.push({ type: 'regain', hero: k, what: x.what }); }
    if (chest && chest.gems >= DEALS.shard) for (const k of roster(s)) if ((hero(s, k).shards?.length ?? 0) < sockets(hero(s, k))) for (const what of SHARDS) a.push({ type: 'shard', hero: k, what });
    if (s.chapter && s.night > 1) { if (s.crew.length < (s.most ?? 3)) for (const k of [...resting(s), ...strangers(s)]) a.push({ type: 'join', hero: k }); if (s.crew.length > 1) for (const k of s.crew) if (!hero(s, k).god && !hero(s, k).favours?.length) a.push({ type: 'stay', hero: k }); }
    bonds(s, a); a.push({ type: 'setOut' }); if (s.chapter?.opened) a.push({ type: 'setOut', far: true });
  } else if (s.phase === 'dive') {
    bonds(s, a); for (const k of s.crew) {
      const h = hero(s, k), foe = enemyAt(s, h.at); if (h.sheltered && h.home && !h.lost && h.hp > 0) a.push({ type: 'comeBack', hero: k }); if (!up(s, k)) continue;
      if (k === 'L' && foe && canSlip(s)) a.push({ type: 'forgetMe', hero: k });
      if (h.actions <= 1 && h.gems && !h.spent && h.at !== MARKET) a.push({ type: 'spend', hero: k }); if (!roundDone(s, k)) a.push({ type: 'wait', hero: k });
      if (h.loaf && h.hp < h.max) a.push({ type: 'eat', hero: k });
      const f = s.chapter?.finds, met = f && !f.done && !foe && !h.back ? personAt(s, h.at) : null;
      if (met === 'baker' && h.gems >= FINDS.loaf.cost && !h.loaf) a.push({ type: 'loaf', hero: k });
      if (met === 'laundry' && !h.sheet) a.push({ type: 'sheet', hero: k });
      if (met === 'setter') a.push({ type: 'setter', hero: k });
      if (met === 'binder') a.push({ type: 'binder', hero: k });
      if (!foe && !h.back && cardAt(s, h.at)) a.push({ type: 'nameCard', hero: k });
      if (h.ribbon && h.gems > 0) a.push({ type: 'snapRibbon', hero: k });
      for (const q of [k, ...helpers(s, k)]) if (hero(s, q).wrapped && (q !== k || h.actions)) a.push({ type: 'unwrap', hero: k, friend: q });
      if (h.actions && h.at !== MARKET) { for (const q of helpers(s, k)) if (hero(s, q).curse) a.push({ type: 'cleanse', hero: k, target: q }); if (h.curse && (glows(s, h.at) || h.gems > 0)) a.push({ type: 'cleanse', hero: k, target: k }); }
      if (met === 'porter') for (let n = FINDS.porter.keeps + 1; n <= Math.min(FINDS.porter.most, h.gems); n++) a.push({ type: 'send', hero: k, gems: n });
      if (!foe && !h.back && keepsakeAt(s, h.at)) a.push({ type: 'keepsake', hero: k });
      if (h.gift === 'K' && !foe && h.at !== MARKET && !s.bolts?.length) a.push({ type: 'bolt', hero: k });
      powers(s, k, a);
      if (h.spare) a.push({ type: 'spare', hero: k });
      if (h.post && f && h.gems && h.at !== MARKET) a.push({ type: 'post', hero: k });
      for (const to of walks(s, k)) a.push({ type: 'walk', hero: k, to });
      if (!h.actions) continue;
      for (const x of dismantlable(s, k)) a.push({ type: 'dismantle', hero: k, road: x.road });
      if (met === 'lamplighter') { const x = gossip(s); if (x.some(isRelic)) a.push({ type: 'ask', hero: k, about: 'relic' }); if (x.some(w => !isRelic(w))) a.push({ type: 'ask', hero: k, about: 'way' }); }
      if (met === 'ringer') for (const about of rumours(s)) a.push({ type: 'ask', hero: k, about });
      if (f && !f.done && !foe && personAt(s, h.at) === 'driver') a.push({ type: 'ride', hero: k });
      const bed = !foe && !h.back ? sleeperAt(s, h.at) : null; if (bed && !s.ward!.wrong?.includes(bed)) for (const name of nameKnown(s, bed) ? [bed] : guesses(bed)) a.push({ type: 'rouse', hero: k, name });
      if (f && !foe && !h.back) { const relic = relicAt(s, h.at); if (relic && load(h) + RELIC[relic].size <= RULES.capacity) a.push({ type: 'take', hero: k }); for (const w of WAY_IDS) if (WAYS[w].far === h.at && !f.ways.includes(w)) a.push({ type: 'open', hero: k, way: w }); }
      if (k === 'B' && h.kindness && !h.back && kindTo(s)) a.push({ type: 'kindness', hero: k });
      if (foe) { a.push({ type: 'fight', hero: k }); if (h.gems && !h.spent && foeNeeds(s, h.at) - bonus(s, k) > 1) a.push({ type: 'fight', hero: k, gem: true }); if (s.chapter && (ringOf(h.at) === 1 || ringOf(h.at) === told(s)) && h.at !== bossAt(s) && h.actions >= listenCost(s, k)) a.push({ type: 'listen', hero: k }); if (h.relics.includes('G') && fits(s, k, 'G') && !s.gloveUsed && h.max - h.hp >= 2) a.push({ type: 'glove', hero: k }); }
      else if (!h.back && searchable(s, h.at)) a.push({ type: 'search', hero: k });
      if (!foe && !h.back && diggable(s, h.at)) a.push({ type: 'dig', hero: k });
      if (!foe && !h.back && h.gems && lampHere(s, h.at)) a.push({ type: 'light', hero: k });
      if (!foe && !h.back && h.gems >= lampCost(s, h.at) && lampOut(s, h.at)) a.push({ type: 'kindle', hero: k });
      if (told(s) === 3 && !foe && !h.back && ringOf(h.at) === 3 && !s.archive!.pins.includes(h.at) && !s.archive!.ruled.includes(h.at)) a.push({ type: 'pin', hero: k });
      if (told(s) === 3 && !foe && !h.back && !s.archive!.found && s.archive!.known.includes(h.at) && !s.archive!.ruled.includes(h.at) && !s.archive!.checked.includes(h.at)) a.push({ type: 'checkVault', hero: k });
      if (told(s) === 3 && bossAt(s) === h.at && s.archive!.slips.includes(k) && !s.archive!.filed.includes(k)) a.push({ type: 'fileSlip', hero: k });
      if (told(s) === 3 && bossAt(s) === h.at && s.archive!.readRound !== s.round) a.push({ type: 'readAloud', hero: k });
      if (met === 'watchman' && (unfoundVaults(s).length || archiveWaysHidden(s).length)) a.push({ type: 'watch', hero: k });
      if (told(s) === 3 && !foe && !h.back && jobOf(s, 'echo')?.at[0] === h.at) a.push({ type: 'echo', hero: k });
      if (told(s) === 3 && !foe && !h.back && jobOf(s, 'tray')?.at[0] === h.at) a.push({ type: 'tidy', hero: k });
      if (!foe && matronSeen(s)?.at === h.at) a.push({ type: 'askKey', hero: k });
      if (!foe && !h.back) { if (carried(s).some(t => !t.by && t.at[0] === h.at)) a.push({ type: 'pick', hero: k }); if (carried(s).some(t => t.by === k && t.at[1] === h.at)) a.push({ type: 'deliver', hero: k }); }
      if (!foe && !h.back && h.hp < h.max && s.rests.includes(h.at)) a.push({ type: 'rest', hero: k });
      if (s.chapter && !foe && !h.back && !h.leads) { if (jobOf(s, 'rescue')?.all?.[0] === h.at && !jobOf(s, 'rescue')!.by) a.push({ type: 'lead', hero: k }); if (jobOf(s, 'choose')?.at.includes(h.at)) a.push({ type: 'help', hero: k }); }
      if (!h.back && !h.leads && h.at !== MARKET) for (const q of s.crew) if (q !== k && down(s, q) && hero(s, q).at === h.at && know(s, k, q) && !s.crew.some(c => hero(s, c).back === q)) a.push({ type: 'lift', hero: k, friend: q });
      for (const spot of callable(s, k)) a.push({ type: 'call', hero: k, spot });
      if (foe && !h.guard && !h.back) a.push({ type: 'guard', hero: k });
      if (k === 'D' && h.bets && !forgot(h)) { if (foe) a.push({ type: 'fight', hero: k, bet: true }); else if (!h.back && searchable(s, h.at) && peekable(s, h.at, true)) a.push({ type: 'search', hero: k, bet: true }); }
    }
    for (const k of s.crew) for (const q of partners(s, k)) { for (let n = 1; n <= givable(s, q, k); n++) a.push({ type: 'give', hero: q, to: k, gems: n }); for (const relic of hero(s, q).relics) if (load(hero(s, k)) + RELIC[relic].size <= RULES.capacity) a.push({ type: 'pass', hero: q, to: k, relic }); }
    a.push({ type: 'endRound' });
  } else if (s.phase === 'fight' && s.fight) {
    const k = s.fight.hero, h = hero(s, k); if (canBreathe(s, k)) a.push({ type: 'sharedBreath' }); /* there is nothing on the boss to eat */ if (k === 'R' && h.gems && !forgot(h) && bossAt(s) !== h.at) a.push({ type: 'neverFull' }); if (h.again) a.push({ type: 'again' }); if (s.fight.close) { if (h.gems > 0 || h.hp > 1) a.push({ type: 'pressFight' }); a.push({ type: 'braceFight' }); } a.push({ type: 'takeWounds' });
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
  const collapse = (k: HeroId) => { const h = H[k]; if (h.hp) return; if (h.stand) { h.stand = false; h.hp = h.max; e.push({ type: 'stood', hero: k }); return; } h.back = null; for (const job of carried(s)) if (job.by === k) { job.by = null; if (job.id === 'cart') job.at = [h.at, YARD]; } h.cart = false; h.wrapped = false; e.push({ type: 'fell', hero: k }); hide(k); };
  const freshFate = new Set<HeroId>(); let lastFate: { fate: 'blessed' | 'cursed'; other: number } | null = null;
  const curse = (k: HeroId, n = FATE.rounds) => { const h = H[k]; if (!h || h.lost) return; if (h.bless) delete h.bless; h.curse = Math.max(h.curse ?? 0, n); freshFate.add(k); e.push({ type: 'cursed', hero: k, rounds: h.curse }); };
  const bless = (k: HeroId, n = FATE.rounds) => { const h = H[k]; if (!h || h.lost) return; if (h.curse) delete h.curse; h.bless = Math.max(h.bless ?? 0, n); freshFate.add(k); e.push({ type: 'blessed', hero: k, rounds: h.bless }); };
  const hurt = (k: HeroId, n: number, cause: 'fight' | 'strike' | 'dark' | 'sea' | 'trap'): boolean => { const h = H[k]; if (n <= 0 || h.hp <= 0) return false; if (h.shield) { h.shield--; e.push({ type: 'blocked', hero: k }); return false; } h.hp = Math.max(0, h.hp - n); e.push({ type: 'wound', hero: k, count: n, cause }); if (cause === 'dark') curse(k); collapse(k); return true; };
  const heal = (k: HeroId, n: number) => { const h = H[k], was = h.hp; h.hp = Math.min(h.max, h.hp + n); if (h.hp > was) e.push({ type: 'healed', hero: k, count: h.hp - was }); };
  const take = (k: HeroId, n: number, at = H[k].at) => { const h = H[k], ring = ringOf(at), left = s.gems[ring]; if (n <= 0) { e.push({ type: 'gems', hero: k, count: 0, reason: 'nothing' }); return 0; } const t = Math.min(n, carry(s, k) - h.gems, left < 0 ? n : Math.max(left, THIN.finds)); if (t <= 0) { e.push({ type: 'gems', hero: k, count: 0, reason: 'hands-full' }); return 0; } h.gems += t; h.fresh = (h.fresh ?? 0) + t; if (left > 0) s.gems[ring] -= Math.min(left, t); e.push({ type: 'gems', hero: k, count: t, reason: 'found' }); return t; };
  /** Empties a hero's bag. Relics go back to one of the tables. */
  const empty = (k: HeroId) => { const h = H[k], f = s.chapter?.finds; if (f) for (const r of h.relics) { const at = shuffle(s, TABLES.filter(t => !relicAt(s, t)))[0]; if (at) f.hid[r] = at; else f.laid = f.laid.filter(x => x !== r); f.known = f.known.filter(x => x !== r); e.push({ type: 'relicBack', relic: r }); } h.gems = 0; h.relics = []; h.loaf = false; };
  /** Bram's strongbox keeps everything when its owner falls or is thrown back by the dark. */
  const spill = (k: HeroId): boolean => { const h = H[k]; if (h.gift === 'K3') return false; const had = h.gems + h.relics.length > 0; empty(k); return had; };
  /** A roll for one hero. Blessed rolls 2d6 keep high, Cursed rolls 2d6 keep low. Somebody who sold their luck loses the first 6 of the night. */
  const die = (k: HeroId) => { lastFate = null; const h = H[k]; let v: number; if (h.bless) { const a = d6(s), b = d6(s); v = Math.max(a, b); lastFate = { fate: 'blessed', other: Math.min(a, b) }; } else if (h.curse) { const a = d6(s), b = d6(s); v = Math.min(a, b); lastFate = { fate: 'cursed', other: Math.max(a, b) }; } else v = d6(s); if (v === 1 && h.relics.includes('B') && !h.boned) { const owes = !fits(s, k, 'B'); h.boned = true; /* never so much that the gods take them for it */ if (owes) h.debt = Math.max(h.debt, Math.min(h.debt + 1, LONG.takenAt - 1)); e.push({ type: 'bone', hero: k, owes }); return 6; } if (v < 6 || h.unlucky || !h.sold.includes('luck')) return v; h.unlucky = true; e.push({ type: 'unlucky', hero: k }); return 5; };
  /** Oswin takes something off what a hero owes for every enemy they beat. */
  const ease = (k: HeroId) => { const h = H[k]; if (h.gift !== 'O' || !h.debt) return; h.debt -= GIFT.debt; e.push({ type: 'eased', hero: k }); };
  /** Maren shows what a search would turn up. The roll is made now, and waits there. */
  const show = (ids: string[]) => { const fresh = [...new Set(ids)].filter(id => id !== MARKET && dry(s)(id) && !s.shown?.[id] && !s.empty.includes(id) && !enemyAt(s, id)); if (!fresh.length) return; for (const id of fresh) (s.shown ??= {})[id] = d6(s); e.push({ type: 'foretold', spots: fresh }); };
  /** An enemy is easier to beat for a while. */
  const weaken = (at: string, by: number, until: number, who: HeroId) => { s.weak = [...(s.weak ?? []).filter(w => w.at !== at || w.who !== who), { at, by, until, who }]; };
  /** Whoever beats the enemy the Surety marked gets a gem, and owes one less. A friend is thanked as well. */
  const collect = (k: HeroId, spot: string) => { if (s.marked !== spot) return; s.marked = null; e.push({ type: 'collected', hero: k, spot }); take(k, POWER.seal.gems); if (H[k].debt) H[k].debt -= POWER.seal.debt; if (k !== 'U' && s.heroes.U && know(s, 'U', k)) heal(k, 1); };
  /** Keld's lens shows what waits near the city, as soon as somebody goes out with it. */
  const lens = (k: HeroId) => { if (!H[k].relics.includes('E')) return; const near_ = shuffle(s, inRing(1).map(x => x.id).filter(id => steps(MARKET, id, waysOf(s)) <= RELICS_DO.lens.close && !personAt(s, id) && !s.shown?.[id])); show(near_.slice(0, fits(s, k, 'E') ? RELICS_DO.lens.match : RELICS_DO.lens.other)); };
  /** Somebody has found a relic. Some of them do something at once. */
  const gain = (k: HeroId, r: RelicId) => { H[k].relics.push(r); if (r === 'G' && !fits(s, k, r)) heal(k, 1); if (r === 'E') lens(k); if (r === 'P' && fits(s, k, r) && crew.some(q => H[q].sold.length && !H[q].lost)) s.phase = 'page'; };
  /** The Stopped Watch takes back one failed search a night, and for its true owner one failed fight too. */
  const rewind = (k: HeroId, what: 'search' | 'fight') => { const h = H[k]; if (!h.relics.includes('W') || h.rewound?.includes(what) || (what === 'fight' && !fits(s, k, 'W'))) return false; h.rewound = [...h.rewound ?? [], what]; e.push({ type: 'rewound', hero: k, what }); return true; };
  /** The Famine Spoon feeds the Ravener after every win, and anyone else once a night. */
  const relish = (k: HeroId) => { const h = H[k]; if (!h.relics.includes('S') || h.hp >= h.max || (!fits(s, k, 'S') && h.tasted)) return; h.tasted = true; heal(k, FINDS.spoon); };
  const lose = (k: HeroId) => { empty(k); Object.assign(H[k], { lost: true, hp: 0, back: null }); free(k); e.push({ type: 'lost', hero: k }); hide(k); };
  const look = () => { const fresh = crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...nextTo(H[k].at, roadsOf(s))]).filter((id, i, all) => id !== MARKET && !s.seen.includes(id) && all.indexOf(id) === i); if (fresh.length) { s.seen.push(...fresh); e.push({ type: 'seen', spots: fresh }); } notice(); };
  /** Things worth finding catch the light when somebody is there or on the next place. */
  const notice = () => { const f = s.chapter?.finds; if (!f) return; const near_ = new Set(crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...NEXT[H[k].at].filter(x => !blockAt(s, H[k].at, x))])); for (const x of secrets(s)) { const spot = isRelic(x) ? f.hid[x]! : WAYS[x].far; if (near_.has(spot)) { f.known.push(x); e.push({ type: 'glint', what: x, spot }); } } };
  /** Beds with somebody in them are seen from the next place. */
  const beds = () => { if (told(s) !== 2) return; const near_ = new Set(crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...nextTo(H[k].at, roadsOf(s))])); for (const who of asleep(s)) if (!s.ward!.beds?.includes(who) && near_.has(SLEEPERS[who].at)) { (s.ward!.beds ??= []).push(who); e.push({ type: 'bed', who, spot: SLEEPERS[who].at }); } };
  /** Moves a task on, opens the gate when enough are done, and makes everyone stronger when all are. */
  const did = (id: TaskId, k: HeroId, spot = H[k].at) => {
    const ring = ringOf(spot), t = s.tasks.find(x => x.id === id && x.ring === ring); if (!t || taskDone(t)) return; const before = strength(s); t.have++; t.by = null; if ((id === 'trail' || id === 'doctor') && t.all?.[t.have]) t.at = [t.all[t.have]]; if (id === 'air' || id === 'lamps' || id === 'lamps3') t.at = t.at.filter(x => x !== spot); e.push({ type: 'task', task: { ...t, at: [...t.at] }, hero: k });
    if (s.chapter && ring === 1) { if (id === 'lamp') e.push({ type: 'hushed' }); if (id === 'errand' && !clue(k)) take(k, CHAPTER.thanks); if (strength(s) > before) e.push({ type: 'stronger', ring }); return; }
    if (s.chapter && ring === 3) {
      if (!taskDone(t)) return;
      if (id === 'lamps3' || id === 'proof' || id === 'slip') take(k, ARCHIVE.pays[id]);
      if (id === 'echo') {
        const left = unfoundVaults(s);
        let hinted: string | undefined;
        if (left.length) { const idx = shuffle(s, left)[0]; revealVault(k, idx); hinted = s.archive!.vaults[idx]; }
        else { const quiet = inRing(3).map(x => x.id).filter(x => s.kinds[x] === 'quiet' && !s.empty.includes(x) && !s.shown?.[x]); if (quiet.length) { hinted = shuffle(s, quiet)[0]; show([hinted]); } }
        e.push({ type: 'echoed', hero: k, ...(hinted ? { spot: hinted } : {}) });
        take(k, ARCHIVE.pays.echo);
      }
      if (id === 'tray') {
        const a = s.archive!;
        a.steady = { third: 1, until: s.round + ARCHIVE.trayRounds };
        a.fading = a.fading.filter(x => thirdOf(x) !== 1 || a.vaults.includes(x));
        const gotSlip = !a.slips.includes(k) && !a.filed.includes(k);
        if (gotSlip) { a.slips.push(k); e.push({ type: 'slipFound', hero: k, spot }); }
        e.push({ type: 'tidied', hero: k, third: 1, slip: gotSlip });
      }
      return;
    }
    if (s.chapter) { if (!taskDone(t)) return; const pays = WARD.pays; if (id === 'flowers' && !hint(k)) take(k, pays.flowers); if (id === 'lamps' || id === 'cart' || id === 'air') take(k, pays[id]); if (id === 'doctor') for (const q of crew) if (up(s, q)) heal(q, pays.doctor); return; }
    if (s.open === ring && tasksOn(s, ring).filter(taskDone).length >= BOARD.tasks.open) { s.open = (ring + 1) as Ring; e.push({ type: 'opened', ring: s.open }); } if (strength(s) > before) e.push({ type: 'stronger', ring });
  };
  /** Somebody who was lost is back at the wall. Their thanks go straight home. */
  const save = (k: HeroId) => { const h = H[k], t = jobOf(s, 'rescue'); if (!h.leads || !t) return; h.leads = false; const f = s.chapter!.finds; if (f) f.sent += CHAPTER.rescue; e.push({ type: 'saved', hero: k, spot: t.all![0], count: CHAPTER.rescue }); did('rescue', k, t.all![0]); };
  /** Passing a bell rings it, and passing a ward opens its curtains. */
  const tend = (k: HeroId, path: string[]) => { for (const at of path) for (const id of ['doctor', 'air'] as const) if (jobOf(s, id)?.at.includes(at)) did(id, k, at); };
  /** Passing a stop on the trail shows the next one. The last one has something hidden at it. */
  const track = (k: HeroId, path: string[]) => { for (const id of path) { const t = jobOf(s, 'trail'); if (!t || t.at[0] !== id) continue; const step = t.have + 1; did('trail', k, id); e.push({ type: 'stop', hero: k, spot: id, step, next: t.all![step] ?? null }); if (taskDone(t)) take(k, CHAPTER.trail, id); } };
  /** A new clue: one that rules out a good part of what is left. False when there is nothing more to learn. */
  const clue = (k: HeroId): boolean => {
    const c = s.chapter!, was = maybe(s); if (c.found || c.given >= CHAPTER.perNight || was.length < 2) return false;
    const fits = Object.keys(CLUES).filter(id => CLUES[id].includes(c.key) && !c.clues.some(x => x.id === id)).map(id => ({ id, n: was.filter(p => CLUES[id].includes(p)).length })).filter(x => x.n < was.length).sort((a, b) => Math.abs(a.n - was.length * CHAPTER.keeps) - Math.abs(b.n - was.length * CHAPTER.keeps)); if (!fits.length) return false;
    const id = shuffle(s, fits.slice(0, 3))[0].id; c.given++; c.clues.push({ id, at: H[k].at }); const now = maybe(s); e.push({ type: 'clue', hero: k, id, out: was.filter(p => !now.includes(p)), left: now.length }); return true;
  };
  /** One more of the Matron's stops. */
  const stopSeen = (k: HeroId, spot: string) => { const w = s.ward!; if (w.known.includes(spot)) return; w.known.push(spot); e.push({ type: 'stopKnown', hero: k, spot, have: w.known.length }); if (w.known.length === WARD.enough) e.push({ type: 'rounds', at: matronAt(s)!, next: matronAt(s, 1)! }); };
  /** Somebody who knows the Ward tells one more stop, however many clues tonight already gave. */
  const hint = (k: HeroId): boolean => { const w = s.ward!, left = w.route.filter(x => !w.known.includes(x)); if (told(s) !== 2 || w.met || w.known.length >= WARD.enough || !left.length) return false; stopSeen(k, shuffle(s, left)[0]); return true; };
  /** What the crew learns from places they search, in whichever ring they are working on. */
  const learn = (k: HeroId): boolean => { if (told(s) !== 2) return clue(k); const w = s.ward!, left = w.route.filter(x => !w.known.includes(x)); if (w.met || w.known.length >= WARD.enough || s.chapter!.given >= CHAPTER.perNight || !left.length) return false; s.chapter!.given++; stopSeen(k, shuffle(s, left)[0]); return true; };
  /** Looks for the key. It never depends on the dice. */
  const seek = (k: HeroId, at: string, first: boolean) => {
    if (told(s) === 2) { if (first && ringOf(at) === 2 && learned(s) % CHAPTER.clueEvery === 0) learn(k); return; }
    const c = s.chapter; if (!c || c.found || ringOf(at) !== 1) return; const ready = knows(s); if (ready && !c.hunted.includes(at)) c.hunted.push(at);
    if (ready && at === c.key) { c.found = true; c.landed = 0; c.struck = {}; s.awake = s.awake.filter(x => x !== CHAPTER.gate); if (s.still) delete s.still[CHAPTER.gate]; e.push({ type: 'keyFound', hero: k }, { type: 'bossWakes' }); } else if (first && c.given < CHAPTER.perNight && learned(s) % CHAPTER.clueEvery === 0) clue(k);
  };
  /** A gate is open for good. Everybody has a step to take, and the sun gets used to the new ring. */
  const through = (ring: Ring) => { const c = s.chapter!; c.hunger = hunger(s); c.since = s.night; if (ring === 2) c.opened = s.night; else if (ring === 3) s.ward!.opened = s.night; c.owed = crew.filter(q => !H[q].lost); s.open = Math.max(s.open, ring) as Ring; if (ring === 2) s.ward = newWard(s); if (ring === 3) s.archive = newArchive(s); e.push({ type: 'opened', ring }); };
  /** Reveals the Fading Vault in this third of Ring 3. Known vaults stay on the map for good. */
  const revealVault = (k: HeroId, third: 0 | 1 | 2 | -1) => { const a = s.archive; if (told(s) !== 3 || !a || third === -1) return; const spot = a.vaults[third]; if (a.known.includes(spot)) return; a.known.push(spot); e.push({ type: 'vaultFound', hero: k, spot }); };
  /** Once two vaults are both held still and known empty, the key is trapped in the remaining third. */
  const checkLock = () => { const a = s.archive; if (!a || a.found || a.locked) return; const emptyHeld = a.vaults.filter(v => heldStill(s, v) && (a.ruled.includes(v) || a.checked.includes(v))); if (emptyHeld.length >= 2) { a.locked = a.keyAt; e.push({ type: 'vaultLocked', spot: a.locked }); } };
  /** A hit on the boss. Enough of them, over as many nights as it takes, and the gate is open for good. */
  const land = (k: HeroId) => {
    if (told(s) === 3) {
      const a = s.archive!; let left = Math.max(0, bossOf(s).hits - ++a.landed); (a.struck ??= {})[k] = (a.struck[k] ?? 0) + 1; s.off = s.off.filter(o => o.at !== ARCHIVE.gate); e.push({ type: 'bossHit', hero: k, left });
      const m = marks(s), real = realRoads(s), roads = nextTo(ARCHIVE.gate, real).filter(id => ringOf(id) === 3 && !s.awake.includes(id)).sort((x, y) => steps(ARCHIVE.in, x, real) - steps(ARCHIVE.in, y, real));
      /* 1/3 hits: unheld spots beside the gate fade, and a stand-in enemy wakes on the farthest open road from the entry */
      if (left && left === m.steps) {
        const fadedNow = nextTo(ARCHIVE.gate, real).filter(id => ringOf(id) === 3 && !heldStill(s, id) && !sunk(s, id));
        if (fadedNow.length) {
          for (const id of fadedNow) {
            s.kinds[id] = s.kinds[id] === 'quiet' ? 'risky' : s.kinds[id] === 'risky' ? 'quiet' : (s.round + +id.slice(2)) % 2 ? 'risky' : 'quiet';
            s.empty = s.empty.filter(x => x !== id); s.searched = s.searched.filter(x => x !== id); s.seen = s.seen.filter(x => x !== id);
          }
          e.push({ type: 'faded', spots: fadedNow });
        }
        if (roads.length) { const spot = roads.pop()!; rouse(s, spot, 'redacted'); e.push({ type: 'bossSteps', spot }); }
      }
      /* 2/3 hits: a recovered Lost Name Card steps forward for a free hit; otherwise heroes at the gate pay 1 gem or are pushed 1 place back */
      const savedCard = a.cards?.at(-1);
      if (left && left === m.asks && savedCard) {
        a.landed++; left = Math.max(0, bossOf(s).hits - a.landed);
        e.push({ type: 'bossCard', hero: k, who: savedCard, left });
      } else if (left && left === m.asks) {
        const here = crew.filter(q => up(s, q) && H[q].at === ARCHIVE.gate), gave = here.filter(q => H[q].gems > 0), pushed = here.filter(q => !gave.includes(q) && !H[q].guard), to = roads[0] ?? null;
        for (const q of gave) H[q].gems--;
        if (to) for (const q of pushed) { H[q].at = to; H[q].guard = false; if (H[q].back) H[H[q].back!].at = to; }
        if (here.length) e.push({ type: 'bossAsks', gave, pushed: to ? pushed : [], to });
      }
      if (left) return;
      a.opened = s.night; e.push({ type: 'bossFalls', hero: k }, { type: 'opened', ring: 3 });
      /* Saving the third power for Ring 4: opening Ring 3 gives every surviving hero back one thing sold to a god (or +1 max health), and grows the Market Chest to 14. */
      for (const q of crew) { const h = H[q]; if (h.lost) continue; if (h.sold.length) { const what = h.sold.pop()!; if (what === 'year') { h.max++; h.hp++; } e.push({ type: 'keptName', hero: q, what }); } else { h.max++; h.hp++; e.push({ type: 'keptName', hero: q, what: 'health' }); } }
      return;
    }
    if (told(s) === 2) {
      const w = s.ward!; let left = Math.max(0, bossOf(s).hits - ++w.landed); (w.struck ??= {})[k] = (w.struck[k] ?? 0) + 1; s.off = s.off.filter(o => o.at !== WARD.gate); e.push({ type: 'bossHit', hero: k, left }); const m = marks(s), real = realRoads(s), roads = nextTo(WARD.gate, real).filter(id => ringOf(id) === 2 && !s.awake.includes(id)).sort((a, b) => steps(WARD.in, a, real) - steps(WARD.in, b, real));
      /* one of the visitors goes to fetch a nurse, who stands on the road farthest from the way back */
      if (left && left === m.steps && roads.length) { const spot = roads.pop()!; rouse(s, spot, 'nurse'); e.push({ type: 'bossSteps', spot }); }
      /* the bed asks who is here to see it. Somebody the crew woke can answer for everyone. If nobody can, a gem each, or a place back */
      const awake_ = w.woken?.at(-1); if (left && left === m.asks && awake_) { w.landed += 1; left = Math.max(0, bossOf(s).hits - w.landed); e.push({ type: 'bossMet', hero: k, who: awake_, left }); }
      else if (left && left === m.asks) { const here = crew.filter(q => up(s, q) && H[q].at === WARD.gate), gave = here.filter(q => H[q].gems > 0), pushed = here.filter(q => !gave.includes(q)), to = roads[0] ?? null; for (const q of gave) H[q].gems--; if (to) for (const q of pushed) { H[q].at = to; H[q].guard = false; if (H[q].back) H[H[q].back!].at = to; } if (here.length) e.push({ type: 'bossAsks', gave, pushed: to ? pushed : [], to }); }
      if (left) return;
      e.push({ type: 'bossFalls', hero: k }); through(3); return;
    }
    const c = s.chapter!; let left = Math.max(0, bossOf(s).hits - ++c.landed); (c.struck ??= {})[k] = (c.struck[k] ?? 0) + 1; s.off = s.off.filter(o => o.at !== CHAPTER.gate); e.push({ type: 'bossHit', hero: k, left }); const m = marks(s), real = realRoads(s), roads = nextTo(CHAPTER.gate, real).filter(id => ringOf(id) === 1 && !s.awake.includes(id)).sort((a, b) => steps(MARKET, a, real) - steps(MARKET, b, real));
    /* somebody steps out of the line, on the road farthest from the way home, so nobody is trapped */
    if (left === m.steps && roads.length) { const spot = roads.pop()!; s.awake.push(spot); e.push({ type: 'bossSteps', spot }); }
    /* it is hungry. Whoever has nothing to give is moved along */
    const baked = left && left === m.asks ? crew.find(q => up(s, q) && H[q].at === CHAPTER.gate && H[q].loaf) : undefined;
    if (baked) { H[baked].loaf = false; c.landed += FINDS.loaf.hits; c.struck![baked] = (c.struck![baked] ?? 0) + FINDS.loaf.hits; left = Math.max(0, bossOf(s).hits - c.landed); e.push({ type: 'bossFed', hero: baked, left }); }
    else if (left && left === m.asks) { const here = crew.filter(q => up(s, q) && H[q].at === CHAPTER.gate), gave = here.filter(q => H[q].gems > 0), pushed = here.filter(q => !gave.includes(q)), to = roads[0] ?? null; for (const q of gave) H[q].gems--; if (to) for (const q of pushed) { H[q].at = to; H[q].guard = false; if (H[q].back) H[H[q].back!].at = to; } if (here.length) e.push({ type: 'bossAsks', gave, pushed: to ? pushed : [], to }); }
    if (left) return;
    e.push({ type: 'bossFalls', hero: k }); through(2);
  };
  const endEbb = () => {
    const out = crew.filter(k => !H[k].home && !H[k].lost);
    /* whoever fell inside the light is found in the morning, but not what they were carrying */
    for (const k of crew) { const h = H[k]; if (h.lost || h.home || h.hp > 0 || h.at === MARKET || crew.some(q => H[q].back === k && up(s, q))) continue; e.push({ type: 'found', hero: k, dropped: spill(k) }); }
    const trip = s.trip; for (const k of crew) if (!H[k].lost) { if (!trip) H[k].nights = (H[k].nights ?? 0) + 1; save(k); delete H[k].sheltered; Object.assign(H[k], { home: true, at: MARKET, back: null }); }
    /* somebody may keep a few back, and a god may be waiting for an answer */
    let held = 0; if (s.hidden && !s.bared) for (const k of crew) { const x = s.hidden[k], d = dealOf(s, k); if (!x || H[k].lost) continue; const n = Math.min(x.keep, H[k].gems); x.keep = 0; if (n) { held += n; x.pocket += n; x.kept += n; e.push({ type: 'pocketed', hero: k, gems: n }); } if (d?.said && !trip) { if (d.ask === 'keep') d.done = n >= ASKS.keep; if (d.ask === 'last' && out.length === 1 && out[0] === k) d.done = true; /* never so much that the gods take them for it */ if (!d.done) H[k].debt = Math.max(H[k].debt, Math.min(H[k].debt + HIDE.broken, LONG.takenAt - 1)); e.push({ type: 'word', hero: k, god: d.god, kept: d.done }); } }
    let extra = 0; for (const k of crew) if (!trip && H[k].gift === 'O2' && !H[k].lost && H[k].gems >= GIFT.bag) { extra += GIFT.adds; e.push({ type: 'added', hero: k, count: GIFT.adds }); }
    const pool = crew.reduce((n, k) => n + H[k].gems, s.chapter?.finds?.sent ?? 0) + extra - held + (trip?.pool ?? 0), relics = crew.flatMap(k => H[k].relics); s.phase = 'choose'; if (!trip) s.fed = 0; s.awake = []; s.still = {}; s.who = {};
    const counts = !trip && tallied(s), credit = (counts ? RELICS_DO.tally : 0) + (trip?.credit ?? 0); if (counts) e.push({ type: 'tally', hero: tallied(s)! });
    s.choosing = { pool, credit, relics, sold: [], start: { pool, credit, fed: s.fed, chest: chestOf(s), relics: [...relics], debt: Object.fromEntries([...crew, ...resting(s)].map(k => [k, H[k].debt])) } }; e.push({ type: 'ebbEnds', gems: pool });
  };
  const abandon = () => { e.push({ type: 'abandoned' }); for (const k of crew) if (!H[k].home && !H[k].lost && unlit(s, H[k].at)) { if (s.away?.includes(k)) shelter(k); else lose(k); } endEbb(); };
  /** Somebody whose player is away gets home when the dark comes, and so does whoever they carry. What they had with them is left behind. */
  const shelter = (k: HeroId) => { const h = H[k], f = h.back, dropped = (hide(k), spill(k)); h.back = null; h.hp = Math.max(1, h.hp); h.at = MARKET; e.push({ type: 'sheltered', hero: k, dropped }); arrive(k); h.sheltered = true; if (f) { H[f].at = MARKET; arrive(f); } };
  /** The gods collect, and then there is another night, or there isn't. */
  const dawn = () => {
    const c = s.choosing!, d = s.dawn = { toll: [], taken: [], wait: [], rose: null } as NonNullable<BState['dawn']>, chest = s.chapter?.chest; if (chest && c.pool) { const count = Math.min(c.pool, chestMax(s) - chest.gems); chest.gems += count; e.push({ type: 'stored', count, over: c.pool - count }); c.pool = 0; }
    for (const k of crew) { const h = H[k]; if (h.lent) { h.lent = false; h.max++; } if (h.brawn) { h.brawn = false; h.max -= GIFT.brawn; h.hp = Math.min(h.hp, h.max); } if (h.meal) { h.meal = false; h.max -= DEALS.meal; h.hp = Math.min(h.hp, h.max); } } const owed = tolls(s); s.sun = tomorrow(s); e.push({ type: 'dawns', sun: s.sun });
    for (const k of [...crew, ...resting(s)]) { const h = H[k]; if (crew.includes(k)) h.relics = h.relics.filter(r => c.relics.includes(r)); if (h.lost || s.trip?.settled) continue; if (owed.free.includes(k)) { e.push({ type: h.favours?.includes('O') ? 'spared' : 'free', hero: k }); continue; } if (owed.wait.includes(k)) d.wait!.push(k); if (!owed.toll.includes(k) && !owed.taken.includes(k)) continue; h.max--; h.scars = (h.scars ?? 0) + 1; h.hp = Math.min(h.hp, h.max); if (owed.taken.includes(k)) { d.taken.push(k); empty(k); h.lost = true; e.push({ type: 'taken', hero: k }); } else { d.toll.push(k); e.push({ type: 'toll', hero: k }); } }
    /* the gate is open, or the city is gone: nothing is secret any more */
    if (s.chapter?.opened) bare();
    if (s.chapter && !s.trip?.settled) for (const k of [...(s.sun === 'bright' ? crew : []), ...resting(s)]) { const h = H[k]; if (h.lost || h.debt || !h.scars) continue; h.scars--; h.max++; (d.mended ??= []).push(k); e.push({ type: 'mended', hero: k }); }
    s.phase = s.sun === 'out' || (!s.chapter && s.night >= BOARD.nights) || (!roster(s).some(k => !H[k].lost) && !(s.chapter && strangers(s).length)) ? 'end' : 'dawn'; if (s.phase === 'end') { bare(); e.push({ type: 'finished' }); }
  };
  const bare = () => { if (!s.hidden || s.bared) return; for (const k of Object.keys(s.hidden) as HeroId[]) if (aimed(s, k)) { s.hidden[k]!.won = true; H[k].max += HIDE.health; } s.bared = true; e.push({ type: 'bared' }); };
  /** Everyone has slept. The gates inside the light are still open, and the ruins have shifted. */
  const nextNight = () => {
    s.gone.push(...[...crew, ...resting(s)].filter(k => H[k].lost)); s.crew = crew.filter(k => !H[k].lost); if (s.bench) s.bench = s.bench.filter(k => !H[k].lost);
    /* nobody who went out came back, so somebody who stayed behind has to go */
    let newcomer: HeroId | null = null; if (!s.crew.length) { const next = resting(s)[0] ?? strangers(s)[0]; if (s.bench) s.bench = s.bench.filter(k => k !== next); if (!H[next]) { H[next] = recruit(0); newcomer = next; aim(s, next); } s.crew = [next]; }
    s.night++; if (s.chapter) { unlock(s); more(s); hideRelics(s); } s.omen = s.omens.shift() ?? null; const now = sizeOf(s), reach_ = lit(s), bent = law(s);
    Object.assign(s, { phase: 'bargain', round: 1, fed: 0, dawn: null, choosing: null, trip: null, fight: null, edge: 3, rises: 0, gems: [0, now.gems[1] + bent.gems[0], now.gems[2] + bent.gems[1], now.gems[3]], breathUsed: false, gloveUsed: false, awake: [], still: {}, who: {}, bolts: [], shown: {}, weak: [], marked: null, woke: [], held: [], calm: null, dug: [], bare: [], beaten: [], heard: 0, off: [], searched: [], empty: [], open: s.chapter ? s.open : Math.max(1, Math.min(s.open, reach_)) }); if (s.chapter) s.chapter.given = 0; if (s.chapter?.opened) { /* a game saved before Ring 2 had a story starts it now, unless its gate is open already */ s.ward ??= { ...newWard(s), ...(s.open > 2 ? { met: true, opened: s.night } : {}) }; s.ward.start = d6(s) - 1; s.ward.lamps = []; s.ward.wrong = []; } if (s.ward?.opened) { /* a game saved before Ring 3 had a chapter starts it now; pinned empty vaults, known vaults, Bryn's greeting, and recovered Name Cards persist across nights */ s.archive ??= newArchive(s); Object.assign(s.archive, { lamps: [], freeUsed: 0, pins: [], checked: [], fading: [], slips: [], filed: [], readRound: 0, steady: null, steadied: [] }); } /* whoever went home from the boss's line stays home */
    /* a Surety far enough along their path never owes anything new */
    const grown = (k: HeroId) => k === 'U' && H[k].rank > 1 || s.chapter && CHAPTER.mercy && s.sun === 'guttering' ? 0 : bent.debt;
    for (const k of resting(s)) { const h = H[k]; Object.assign(h, { hp: h.max, at: MARKET, gems: 0, debt: h.debt + grown(k), ...FRESH, favours: [], back: null, home: false }); delete h.curse; delete h.bless; }
    for (const k of s.crew) { const h = H[k]; Object.assign(h, { hp: h.max, at: MARKET, gems: 0, debt: h.debt + grown(k), actions: now.actions, ...FRESH, favours: [], back: null, home: false }); delete h.curse; delete h.bless; if (s.chapter && s.sun === 'bright') { h.meal = true; h.max += DEALS.meal; h.hp = h.max; } h.actions = actionsOf(s, k); wakeUp(s, k); }
    if (newcomer) H[newcomer].debt = RULES.debt;
    const chest = s.chapter?.chest; if (chest) { chest.sold = []; chest.mood = shuffle(s, openGods(s).filter(g => g !== chest.mood))[0]; }
    lay(s); meet(s); endanger(s, told(s) || 1); whisper(s); e.push({ type: 'night', night: s.night, omen: s.omen }); if (s.chapter && s.sun === 'bright') e.push({ type: 'meal' });
  };
  /** The dark closes over a hero, who ends up at `to`. */
  const swallow = (k: HeroId, to: string, held = false) => {
    const h = H[k]; if (!held && s.away?.includes(k) && !(h.mask && h.hp > 0)) return shelter(k);
    if (h.mask && h.hp > 0) { h.mask = false; h.at = MARKET; const f = h.back; arrive(k); e.push({ type: 'maskWake', hero: k }); if (f) { H[f].at = MARKET; arrive(f); } return; }
    /* a gem lights the way out */
    if (s.chapter && h.hp > 0 && h.gems) { h.gems--; h.at = to; e.push({ type: 'gemLight', hero: k, to }); if (to === MARKET) arrive(k); return; }
    const dropped = spill(k); h.at = to; e.push({ type: 'swept', hero: k, to, dropped }); if (h.hp > 0) hurt(k, RULES.seaWounds, 'sea'); if (to === MARKET) arrive(k);
  };
  /** An enemy is gone. Whatever it took goes to whoever sent it away. */
  const gone = (spot: string, k: HeroId, how: 'beat' | 'listen' = 'beat') => { /* a Bandage Roller lets go of everybody beside it */ if (s.who?.[spot]) { const was = s.who[spot]; delete s.who[spot]; if (was === 'roller') for (const q of crew) if (H[q].wrapped && H[q].at === spot) { H[q].wrapped = false; e.push({ type: 'freed', hero: q, by: k }); } } for (const q of crew) if (H[q].ribbon === spot) { H[q].ribbon = null; e.push({ type: 'ribbonSnap', hero: q, spot, how }); } const took = s.still?.[spot]?.took ?? 0; if (!s.beaten?.includes(spot)) (s.beaten ??= []).push(spot); s.awake = s.awake.filter(x => x !== spot); s.bare = s.bare?.filter(x => x !== spot); s.weak = s.weak?.filter(w => w.at !== spot); s.woke = s.woke?.filter(x => x !== spot); s.held = s.held?.filter(x => x !== spot); if (s.marked === spot) s.marked = null; if (s.still) delete s.still[spot]; if (!took) return; const n = Math.min(took, carry(s, k) - H[k].gems), ring = ringOf(spot); if (n > 0) { H[k].gems += n; e.push({ type: 'returned', hero: k, count: n }); } if (took > n && s.gems[ring] >= 0) s.gems[ring] += took - Math.max(0, n); };
  /** An enemy is off balance: the next friend to fight it hits harder. */
  const trip = (at: string, by: HeroId) => { if (!alone(s)) s.off = [...s.off.filter(o => o.at !== at), { at, by }]; };
  const moved = (from: string, to: string) => { if (s.bare?.includes(from)) s.bare = [...s.bare.filter(x => x !== from), to]; if (s.marked === from) s.marked = to; s.weak = s.weak?.map(w => w.at === from ? { ...w, at: to } : w); s.woke = s.woke?.map(x => x === from ? to : x); s.held = s.held?.filter(x => x !== from); if (s.who?.[from]) { s.who[to] = s.who[from]; delete s.who[from]; } if (s.still?.[from]) { s.still[to] = s.still[from]; delete s.still[from]; } };
  /** Something was waiting on the way. */
  const spring = (k: HeroId, spot: string) => {
    const what = s.snares![spot], h = H[k]; delete s.snares![spot]; if (what === 'ambush' && (boltedAt(s, spot) || calmed(s, spot))) return; if (what === 'ambush' && h.latch) { h.latch--; e.push({ type: 'latched', hero: k }); return; }
    if (h.sheet && what !== 'ambush') { h.sheet = false; e.push({ type: 'covered', hero: k }); return; }
    e.push({ type: 'sprung', hero: k, what, spot });
    if (what === 'hole') { if (h.actions) h.actions--; else h.slow = true; } if (what === 'nails' || what === 'jar' || what === 'type') hurt(k, SNARES.hurt, 'trap');
    if (what === 'blank') { h.slow = true; s.kinds[spot] = s.kinds[spot] === 'quiet' ? 'risky' : 'quiet'; s.empty = s.empty.filter(x => x !== spot); s.searched = s.searched.filter(x => x !== spot); s.seen = s.seen.filter(x => x !== spot); e.push({ type: 'faded', spots: [spot] }); curse(k); }
    if (what === 'bed') { h.slow = true; heal(k, WARD.tuck); }
    if (what === 'cord' || what === 'ribbon') { const path = s.awake.filter(x => x !== spot && !s.still?.[x]).map(x => ({ x, path: roam(s, x, spot) })).filter(x => x.path?.length).sort((a, b) => a.path!.length - b.path!.length)[0]; if (path) { let n = Math.min(2, path.path!.length); while (n && s.awake.includes(path.path![n - 1])) n--; if (n) { const to = path.path![n - 1]; s.awake[s.awake.indexOf(path.x)] = to; moved(path.x, to); s.off = s.off.filter(o => o.at !== path.x); e.push({ type: 'hunts', from: path.x, to, path: path.path!.slice(0, n), hero: k }); } } }
    if (what === 'bell') { const near = s.awake.filter(x => x !== spot && !hushedBy(s, x) && foeAt(s, x) === 'unnamed' && roam(s, x, spot)).sort((a, b) => steps(a, spot, realRoads(s)) - steps(b, spot, realRoads(s)))[0]; if (near && !enemyAt(s, spot)) come(near, k, 'drawn'); else { const at = nextTo(spot, realRoads(s)).find(x => x !== MARKET && ringOf(x) === ringOf(spot) && !sunk(s, x) && !enemyAt(s, x) && !personAt(s, x) && wakesAt(s, x) === 'unnamed'); if (at) { s.awake.push(at); (s.woke ??= []).push(at); e.push({ type: 'enemy', hero: k, spot: at }); } } }
    if (what === 'ambush') { rouse(s, spot); (s.woke ??= []).push(spot); e.push({ type: 'enemy', hero: k, spot }); hurt(k, SNARES.hurt, 'trap'); curse(k); }
  };
  /** Standing at either end of a shut road is enough to find it, and then everybody knows. Maren's light shows the roads of the next streets too. `next` is where the hero was about to go. */
  const scout = (k: HeroId, at = H[k].at, next?: string) => {
    if (!s.shut || at === MARKET) return; const ends = H[k].gift === 'G' ? [at, ...nextTo(at, realRoads(s))] : [at]; for (const id of ends) if (id !== MARKET && !s.scouted?.includes(id)) (s.scouted ??= []).push(id);
    for (const x of s.shut) if (!x.found && endsOf(x.road).some(id => ends.includes(id))) { x.found = true; e.push({ type: 'shutRoad', hero: k, road: x.road, what: x.what, stopped: !!next && x.road === roadOf(at, next) }); }
  };
  /** Heroes look around them. What they have seen can't surprise anyone. Maren's light reaches one street farther. */
  const pace = () => { if (!s.snares) return; for (const k of crew) { if (!up(s, k)) continue; const by = [H[k].at, ...nextTo(H[k].at, roadsOf(s))], seen = H[k].gift === 'G' ? by.flatMap(x => [x, ...nextTo(x, roadsOf(s))]) : by; for (const id of seen) { if (!s.trod!.includes(id)) s.trod!.push(id); const what = s.snares[id]; if (what && what !== 'purse') { delete s.snares[id]; e.push({ type: 'noticed', what, spot: id }); } } } };
  /** An awake enemy comes straight to a hero. */
  const come = (from: string, k: HeroId, type: 'called' | 'drawn') => { const to = H[k].at, path = roam(s, from, to)!; s.awake[s.awake.indexOf(from)] = to; moved(from, to); s.off = s.off.filter(o => o.at !== from); e.push({ type, hero: k, from, to, path }); };
  /** A bad roll: something wakes here, or one that is already awake comes, or one that never moves only looks up. */
  const wake = (k: HeroId) => { if (H[k].latch) { H[k].latch!--; e.push({ type: 'latched', hero: k }); return false; } const at = H[k].at, same = trail(s, at), still = hushedBy(s, at), kind = wakesAt(s, at); if (same && boltedAt(s, at)) { e.push({ type: 'latched', hero: k }); return false; } if (same) { come(same, k, 'drawn'); return false; } if (still) { e.push({ type: 'stirs', hero: k, spot: still }); return false; } rouse(s, at, kind); (s.woke ??= []).push(at); e.push({ type: 'enemy', hero: k, spot: at }); return true; };
  const settle = () => { if (crew.every(k => H[k].home || H[k].lost)) endEbb(); else if (!crew.some(k => up(s, k))) abandon(); };
  const arrive = (k: HeroId) => { H[k].home = true; const d = dealOf(s, k); if (d?.ask === 'last' && d.said && crew.every(q => H[q].home || H[q].lost)) d.done = true; e.push({ type: 'home', hero: k }); };
  const rollFight = (): void => { const f = s.fight!, h = H[f.hero], value = die(f.hero), fate_ = lastFate, plus = bonus(s, f.hero), need = foeNeeds(s, h.at); f.close = need - (value + plus) === 1; e.push({ type: 'roll', why: 'fight', value, bonus: plus, need, hero: f.hero, ...(fate_ ?? {}) }); if (value + plus >= need) return win(false); if (f.bet && h.streak) { h.streak--; e.push({ type: 'streak', hero: f.hero }); return rollFight(); } if (rewind(f.hero, 'fight')) return rollFight(); e.push({ type: 'fightLost', hero: f.hero }); s.phase = 'fight'; if (legal(s).length === 1) lost(); };
  const win = (ate: boolean) => { const k = s.fight!.hero, h = H[k], bet = s.fight!.bet; h.fought = true; if (bossAt(s) === h.at) { s.fight = null; s.phase = 'dive'; e.push({ type: 'fightWon', hero: k, ate }); collect(k, h.at); if (bet) take(k, POWER.bet.gems); if (h.gift === 'V3') heal(k, GIFT.heals); relish(k); land(k); settle(); return; } s.off = s.off.filter(o => o.at !== h.at); s.fight = null; s.phase = 'dive'; e.push({ type: 'fightWon', hero: k, ate }); const bare = s.bare?.includes(h.at); collect(k, h.at); gone(h.at, k); ease(k); if (!bare) take(k, prize(s, k)); if (bet) take(k, POWER.bet.gems); did('beat', k); if (h.gift === 'V3') heal(k, GIFT.heals); if (k === 'R') { if (h.devour < (h.rank ? RANK.devourMax : RULES.devourMax)) { h.devour++; e.push({ type: 'devoured', hero: k }); } } relish(k); settle(); };
  const lost = () => { const f = s.fight!; H[f.hero].fought = true; trip(H[f.hero].at, f.hero); s.fight = null; s.phase = 'dive'; hurt(f.target, (s.chapter && ringOf(H[f.hero].at) === 3 ? ARCHIVE.fightWounds : RULES.fightWounds[ringOf(H[f.hero].at)]) + (f.bet ? POWER.bet.hurt : 0), 'fight'); if (f.bet) curse(f.hero); settle(); };
  const endRound = () => {
    s.phase = 'dive'; if (s.hidden) for (const k of crew) { const d = dealOf(s, k), x = s.hidden[k]; if (!up(s, k) || H[k].at === MARKET) continue; if (d?.ask === 'idle' && d.said && H[k].actions >= ASKS.idle) d.done = true; if (x?.aim === 'loner' && crew.every(q => q === k || !up(s, q) || steps(H[q].at, H[k].at, roadsOf(s)) > 1)) x.have++; }
    /* the Lull saves actions for the next round, and so does a friend standing with them */
    const kept: Partial<Record<HeroId, number>> = {}; if (s.crew.includes('Q') && up(s, 'Q') && H.Q.at !== MARKET && !silenced(s, 'Q')) for (const k of ['Q' as const, ...helpers(s, 'Q')]) { const n = Math.min(k === 'Q' && H.Q.rank > 0 ? RANK.bank : POWER.bank, H[k].actions); if (n > 0) kept[k] = n; }
    const calm = s.calm; if (calm) e.push({ type: 'stills', hero: calm });
    if (!calm) for (const x of quietly(s)) {
      if (x.type === 'steal') { H[x.hero].gems--; s.still![x.spot].took++; e.push({ type: 'steals', hero: x.hero, spot: x.spot }); }
      else if (x.type === 'slow') { H[x.hero].slow = true; e.push({ type: 'slows', hero: x.hero, spot: x.spot }); }
      else if (x.type === 'ribbonTag') { H[x.hero].ribbon = x.spot; e.push({ type: 'ribbonTag', hero: x.hero, spot: x.spot }); curse(x.hero); }
      else if (x.type === 'ribbonPull' && !H[x.hero].guard) { const from = H[x.hero].at; H[x.hero].at = x.to; if (H[x.hero].back) H[H[x.hero].back!].at = x.to; e.push({ type: 'ribbonPull', hero: x.hero, from, to: x.to }); }
    }
    const boss = bossAt(s), held: { at: string; by: HeroId }[] = []; const line: HeroId[] = [];
    for (const spot of calm ? [] : foes(s)) {
      if (spot !== boss && foeAt(s, spot) === 'redacted') {
        const c = copyOf(s, spot); if (!c) continue;
        e.push({ type: 'redactedCopy', hero: c.hero, spot, does: c.does });
        if (c.does === 'hunt') {
          const path = roam(s, spot, H[c.hero].at);
          if (path?.length) {
            const taken = boss ? [...s.awake, boss] : s.awake;
            let n = Math.min(2, path.length); while (n && taken.includes(path[n - 1])) n--;
            if (n) { const to = path[n - 1]; s.awake[s.awake.indexOf(spot)] = to; moved(spot, to); e.push({ type: 'hunts', from: spot, to, path: path.slice(0, n), hero: c.hero }); }
          }
        } else if (c.does === 'fade') {
          const target = !heldStill(s, spot) ? spot : inRing(3).map(x => x.id).filter(id => !heldStill(s, id) && !sunk(s, id) && id !== ARCHIVE.gate).sort((a, b) => steps(spot, a) - steps(spot, b))[0];
          if (target) {
            s.kinds[target] = s.kinds[target] === 'quiet' ? 'risky' : 'quiet';
            s.empty = s.empty.filter(x => x !== target); s.searched = s.searched.filter(x => x !== target); s.seen = s.seen.filter(x => x !== target);
            e.push({ type: 'faded', spots: [target] });
          }
        } else if (c.does === 'strike') {
          const k = struck(s, spot, q => H[q].hp);
          if (k) {
            const n = blow(s, k, spot); e.push({ type: 'strikes', hero: k, spot });
            if (H[k].guard) { held.push({ at: spot, by: k }); weaken(spot, 2, s.round + 1, k); e.push({ type: 'guarded', hero: k, off: strikeAt(s, spot, k) - n }); }
            hurt(k, n, 'strike');
          }
        }
        continue;
      }
      const k = struck(s, spot, q => H[q].hp, spot === boss ? line : []); if (k && spot === boss) line.push(k);
      if (k && spot !== boss && foeAt(s, spot) === 'roller' && !H[k].wrapped && !H[k].guard) { H[k].wrapped = true; e.push({ type: 'wraps', hero: k, spot }); }
      else if (k) { const n = blow(s, k, spot); e.push({ type: 'strikes', hero: k, spot }); if (H[k].guard) { held.push({ at: spot, by: k }); weaken(spot, 2, s.round + 1, k); e.push({ type: 'guarded', hero: k, off: strikeAt(s, spot, k) - n }); } const hitLanded = hurt(k, n, 'strike'); if (hitLanded && spot !== boss && foeAt(s, spot) === 'ruler') curse(k); if (n && s.crew.includes('U') && up(s, 'U') && swornTo(s) === k) { weaken(spot, POWER.bounce, s.round + 1, 'U'); e.push({ type: 'bounced', hero: k, spot }); } /* the stretcher is empty, so they lift whoever they hit */ const to = spot !== boss && foeAt(s, spot) === 'bearers' && !H[k].guard && up(s, k) ? carriesTo(s, spot) : null; if (to) { s.awake[s.awake.indexOf(spot)] = to; moved(spot, to); H[k].at = to; if (H[k].back) H[H[k].back!].at = to; e.push({ type: 'carries', hero: k, from: spot, to }); } }
      else if (spot !== boss) { const h = hunt(s, spot, boss ? [...s.awake, boss] : s.awake, q => H[q].hp); if (h) { s.awake[s.awake.indexOf(spot)] = h.to; moved(spot, h.to); e.push({ type: 'hunts', from: spot, ...h }); } }
    }
    for (const ring of calm ? [] : [1, 2, 3] as Ring[]) { const all = crew.filter(k => up(s, k) && ringOf(H[k].at) === ring && unlit(s, H[k].at) && !sunk(s, H[k].at)), here = all.filter(k => !shone(s, k)); if (!all.length || ring <= lit(s)) continue; if (!here.length) { e.push({ type: 'light', ring, hero: 'P', free: true, cost: 0 }); continue; } const pay = lightFrom(s, here); if (pay) { for (let i = 0; i < pay.cost; i++) H[[...here].sort((a, b) => H[b].gems - H[a].gems)[0]].gems--; e.push({ type: 'light', ring, ...pay }); } else { e.push({ type: 'dark', ring }); for (const k of here) hurt(k, BOARD.dark, 'dark'); } }
    /* a street the dark has taken: a gem each keeps it off for one more round, and nobody stays without one */
    if (!calm) for (const k of crew) { const h = H[k]; if (h.lost || h.home || h.at === MARKET || !sunk(s, h.at) || crew.some(q => H[q].back === k && up(s, q)) || (up(s, k) && shone(s, k))) continue; if (h.hp > 0 && h.gems) { h.gems--; e.push({ type: 'darkToll', hero: k }); } else if (h.hp <= 0 && ringOf(h.at) > Math.max(1, told(s)) && !s.away?.includes(k)) lose(k); else swallow(k, refuge(s, h.at)); }
    const value = calm ? 0 : d6(s); if (!calm) e.push({ type: 'roll', why: 'sea', value, bonus: s.round, need: rules.darkAt, hero: null });
    const holds = calm ? undefined : value + s.round >= rules.darkAt ? crew.find(k => H[k].waits && !H[k].lost) : undefined;
    if (calm) { /* nothing moves, not even the dark */ }
    else if (holds) { H[holds].waits = false; e.push({ type: 'seaHeld', hero: holds }); }
    else if (value + s.round >= rules.darkAt && s.edge <= darkFloor(s)) { s.rises++; e.push({ type: 'lightHolds', ring: s.edge, last: s.rises >= BOARD.rises }); }
    else if (value + s.round >= rules.darkAt) {
      s.rises++; const ring = s.edge, part = closed(s) && ring > 1; e.push({ type: 'seaRises', ring, ...(part ? { streets: true, ...(told(s) === 2 ? { steps: true } : {}) } : {}) }); s.awake = s.awake.filter(x => depthOf(s, x) !== ring); for (const x of Object.keys(s.still ?? {})) if (depthOf(s, x) === ring) delete s.still![x]; for (const x of Object.keys(s.who ?? {})) if (depthOf(s, x) === ring) delete s.who![x]; const out = Object.fromEntries(crew.map(k => [k, washed(s, H[k].at)]));
      for (const k of crew) { const h = H[k]; if (h.lost || h.home || depthOf(s, h.at) !== ring || h.at === MARKET) continue; const held = crew.some(q => H[q].back === k && up(s, q)); if (h.hp <= 0 && !held && !part && !s.away?.includes(k)) { lose(k); continue; } swallow(k, out[k]!, held); }
      s.edge = (ring - 1) as Ring; /* nothing is left to stand on, not even for somebody with a gem */ if (!s.edge) for (const k of crew) if (!H[k].lost && !H[k].home && H[k].at !== MARKET && !crew.some(q => H[q].back === k && up(s, q))) swallow(k, MARKET); look();
    } else e.push({ type: 'seaWaits' });
    const waiting = crew.every(k => H[k].home || H[k].lost || H[k].at === MARKET); if (!s.edge || s.rises >= BOARD.rises || crew.every(k => H[k].home || H[k].lost) || (waiting && s.round > 2)) return endEbb(); if (!crew.some(k => up(s, k))) return abandon();
    if (!calm) for (const k of dozing(s)) { H[k].slow = true; e.push({ type: 'dozes', hero: k, spot: H[k].at }); }
    for (const k of crew) H[k].lay = told(s) === 2 && up(s, k) && ringOf(H[k].at) === 2 ? H[k].at : null;
    s.bolts = []; s.round++; /* whoever hit a guard is still off balance when the next round starts */ s.off = held.filter(o => up(s, o.by) && H[o.by].at === o.at); s.breathUsed = s.gloveUsed = false; for (const k of crew) { H[k].guard = false; H[k].passed = false; H[k].fresh = 0; delete H[k].lastAct; if (!freshFate.has(k)) { if (H[k].curse) { H[k].curse!--; if (H[k].curse! <= 0) delete H[k].curse; } if (H[k].bless) { H[k].bless!--; if (H[k].bless! <= 0) delete H[k].bless; } } H[k].actions = up(s, k) ? Math.max(1, actionsOf(s, k) - (H[k].slow ? 1 : 0)) : 0; H[k].slow = false; H[k].spent = false; H[k].swift = H[k].gift === 'T3'; H[k].reread = H[k].gift === 'I2'; ready(s, k); const n = up(s, k) && kept[k]; if (n) { H[k].actions += n; e.push({ type: 'banked', hero: k, count: n }); } } s.weak = s.weak?.filter(w => w.until >= s.round); s.woke = []; s.held = []; s.calm = null; if (s.archive) s.archive.steadied = []; e.push({ type: 'round', round: s.round });
    /* Ring 3: unheld vaults shift (same warning shimmer on all unheld known vaults), warned places near heroes fade and are forgotten, then pick next round's warnings. */
    if (!calm && told(s) === 3) {
      const a = s.archive!;
      if (!a.found && !a.locked) {
        const unheld = a.vaults.filter(v => !heldStill(s, v));
        if (unheld.includes(a.keyAt) && unheld.length >= 2) {
          a.keyAt = shuffle(s, unheld.filter(v => v !== a.keyAt))[0];
          a.checked = a.checked.filter(v => !unheld.includes(v));
          const shown = a.known.filter(v => unheld.includes(v)); if (shown.length) e.push({ type: 'vaultsShift', spots: shown });
        }
      }
      const goneSpots = a.fading.filter(id => !heldStill(s, id) && !sunk(s, id));
      if (goneSpots.length) {
        for (const id of goneSpots) {
          s.kinds[id] = s.kinds[id] === 'quiet' ? 'risky' : s.kinds[id] === 'risky' ? 'quiet' : (s.round + +id.slice(2)) % 2 ? 'risky' : 'quiet';
          s.empty = s.empty.filter(x => x !== id); s.searched = s.searched.filter(x => x !== id); s.seen = s.seen.filter(x => x !== id);
        }
        e.push({ type: 'faded', spots: goneSpots });
      }
      a.fading = pickFading(s); if (a.fading.length) e.push({ type: 'fading', spots: [...a.fading] });
    }
    /* the Matron walks on to the next stop. Whoever is there is put to bed, unless the crew knows their rounds already */
    const here = matronAt(s); if (here) { const seen = matronSeen(s); if (seen) e.push({ type: 'rounds', ...seen }); else for (const k of crew) if (up(s, k) && H[k].at === here && !enemyAt(s, here)) { H[k].slow = true; e.push({ type: 'tucked', hero: k, spot: here }); heal(k, WARD.tuck); stopSeen(k, here); } }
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
    case 'pocket': { const c = s.choosing, k = action.hero, hid = s.hidden![k]!; hid.pocket--; if (action.on === 'debt') { H[k].debt--; hid.paidSelf = (hid.paidSelf ?? 0) + 1; if (c && c.start.debt[k]) c.start.debt[k]!--; } else { c!.pool++; c!.start.pool++; hid.returned = (hid.returned ?? 0) + 1; } break; }
    case 'comeBack': { const h = H[action.hero]; delete h.sheltered; h.home = false; h.passed = false; h.actions = actionsOf(s, action.hero); e.push({ type: 'cameBack', hero: action.hero }); break; }
    case 'setOut': s.phase = 'dive'; if ('far' in action) for (const k of crew) H[k].at = s.ward?.opened ? WARD.gate : CHAPTER.gate; e.push({ type: 'setOut' }); if (s.chapter) for (const k of crew) lens(k); break;
    case 'walk': { const k = action.hero, h = H[k], r = route(s, k, action.to)!, fled = enemyAt(s, h.at), trip_ = r.path.findIndex((id, i) => i > 0 && s.snares?.[id] && s.snares[id] !== 'purse'), wall = s.shut?.length ? r.path.findIndex((id, i) => i > 0 && s.shut!.some(x => x.road === roadOf(r.path[i - 1], id))) : -1;
      /* a trap stops the walk where it is, and a shut road stops it one place before */
      const stop = Math.min(trip_ < 0 ? r.path.length : trip_ + 1, wall < 0 ? r.path.length : wall), beyond = r.path[stop], sprung = trip_ >= 0 && trip_ + 1 === stop, to = r.path[stop - 1]; if (stop < r.path.length || sprung) { r.path = r.path.slice(0, stop); r.cost = Math.min(r.cost, Math.max(0, Math.ceil(stop / stride(h, k, silenced(s, k))) - (h.swift ? 1 : 0))); } h.actions -= r.cost; h.swift = false; h.guard = false; h.lastAct = 'walk'; h.at = to; if (h.back) H[h.back].at = to; e.push({ type: 'walked', hero: k, path: r.path, fled, friend: h.back }); if (h.ribbon && steps(to, h.ribbon, realRoads(s)) >= 4) { const was = h.ribbon; h.ribbon = null; e.push({ type: 'ribbonSnap', hero: k, spot: was, how: 'far' }); } if (h.leads && r.path.some(id => id === MARKET || doorsteps(s).includes(id))) save(k); track(k, r.path); tend(k, r.path); const purse = r.path.find(id => s.snares?.[id] === 'purse'); if (purse) { delete s.snares![purse]; e.push({ type: 'sprung', hero: k, what: 'purse', spot: purse }); take(k, SNARES.gems, purse); } r.path.forEach((id, i) => scout(k, id, sprung ? undefined : r.path[i + 1] ?? beyond)); if (sprung) spring(k, to); if (to === MARKET) { const f = h.back; arrive(k); if (f) arrive(f); h.back = null; } look(); settle(); break; }
    case 'search': {
      const k = action.hero, h = H[k], at = h.at, odds = oddsAt(s, at, k), bet = 'bet' in action, first = !s.searched.includes(at); h.actions--; h.lastAct = 'search'; if (bet) { h.bets!--; e.push({ type: 'bets', hero: k }); } if (first) s.searched.push(at);
      const spent = (id: string) => { if (!s.empty.includes(id)) s.empty.push(id); };
      const after = () => { if (told(s) === 3 && first && ringOf(at) === 3) { const a = s.archive!, t = thirdOf(at); if (t !== -1) { a.counts[t]++; if (a.counts[t] >= ARCHIVE.searchesPerThird) revealVault(k, t); } } seek(k, at, first); if (first) did('search', k, at); const key = s.tasks.find(t => t.id === 'key' && t.at.includes(at) && !taskDone(t)); if (key) { if (s.keys.includes(at)) did('key', k, at); else key.at = key.at.filter(x => x !== at); } };
      let seen_ = s.shown?.[at]; if (seen_) delete s.shown![at];
      const roll = () => { lastFate = null; const v = seen_ ?? die(k); const fate_ = seen_ ? null : lastFate; seen_ = undefined; e.push({ type: 'roll', why: 'search', value: v, bonus: 0, need: odds.gems, hero: k, found: v <= odds.enemy || (bet && v < odds.gems) ? 'enemy' : v < odds.gems ? 'nothing' : 'glow', ...(fate_ ?? {}) }); return v; };
      let value = roll(); if (h.reread && value < odds.gems) { h.reread = false; e.push({ type: 'reread', hero: k }); value = roll(); } if (bet && value < odds.gems && h.streak) { h.streak--; e.push({ type: 'streak', hero: k }); value = roll(); } if (value < odds.gems && rewind(k, 'search')) value = roll(); const relic = s.relicDeck[s.relicDeck.length - 1] as RelicId | undefined;
      if (value <= odds.enemy || (bet && value < odds.gems)) { wake(k); if (bet) curse(k); }
      else if (value < odds.gems) {
        e.push({ type: 'nothing', hero: k });
        /* Read the Street: a "nothing" search peeks 1 adjacent unrevealed unsearched spot, or steadies this Ring 3 spot for the round. */
        const adj = nextTo(at, roadsOf(s)).find(id => id !== MARKET && dry(s)(id) && !s.empty.includes(id) && !enemyAt(s, id) && !personAt(s, id) && !s.shown?.[id]);
        if (adj) show([adj]);
        else if (told(s) === 3 && ringOf(at) === 3 && s.archive && !s.archive.vaults.includes(at)) {
          s.archive.steadied = [...(s.archive.steadied ?? []).filter(x => x !== at), at];
          s.archive.fading = s.archive.fading.filter(x => x !== at);
        }
      }
      else if (value >= odds.relic && relic && load(h) + RELIC[relic].size <= RULES.capacity) { spent(at); s.relicDeck.pop(); e.push({ type: 'relic', hero: k, relic }); gain(k, relic); }
      else if (take(k, odds.finds + (bet ? POWER.bet.gems : 0))) { spent(at); if (told(s) === 3 && ringOf(at) === 3 && at !== ARCHIVE.gate && !s.archive!.slips.includes(k) && !s.archive!.filed.includes(k)) { s.archive!.slips.push(k); e.push({ type: 'slipFound', hero: k, spot: at }); } }
      after(); /* nothing here, but a bell somewhere */ const bell = value > odds.enemy && value < odds.gems && ringOf(at) === 2 && !matronSeen(s) ? matronAt(s) : null; if (bell) e.push({ type: 'rings', part: depthOf(s, bell) }); break;
    }
    case 'dig': { const k = action.hero, h = H[k], at = h.at, o = digOdds(s, k), value = (h.actions--, h.lastAct = 'search', (s.dug ??= []).push(at), die(k)), fate_ = lastFate; e.push({ type: 'digs', hero: k }, { type: 'roll', why: 'search', value, bonus: 0, need: o.gems, hero: k, found: value <= o.enemy ? 'enemy' : value < o.gems ? 'nothing' : 'glow', ...(fate_ ?? {}) }); if (value <= o.enemy) wake(k); else if (value < o.gems) e.push({ type: 'nothing', hero: k }); else take(k, o.finds); break; }
    case 'listen': {
      const k = action.hero, h = H[k], spot = h.at, was = learned(s), cost = listenCost(s, k);
      h.actions -= cost; h.lastAct = 'other';
      e.push({ type: 'listens', hero: k, spot });
      s.off = s.off.filter(o => o.at !== spot);
      gone(spot, k, 'listen');
      s.heard = (s.heard ?? 0) + MOVES.listen.places;
      if (told(s) === 3 && ringOf(spot) === 3 && s.archive) {
        const a = s.archive, t = thirdOf(spot);
        if (t !== -1) { a.counts[t] += MOVES.listen.places; if (a.counts[t] >= ARCHIVE.searchesPerThird) revealVault(k, t); }
        if (!a.slips.includes(k) && !a.filed.includes(k)) { a.slips.push(k); e.push({ type: 'slipFound', hero: k, spot }); }
      } else if (Math.floor(learned(s) / CHAPTER.clueEvery) > Math.floor(was / CHAPTER.clueEvery)) learn(k);
      break;
    }
    case 'wait': H[action.hero].passed = true; break;
    case 'spend': { const h = H[action.hero]; h.gems--; h.spent = true; h.actions += MOVES.gem.act; e.push({ type: 'spends', hero: action.hero, on: 'act' }); break; }
    case 'fight': { const h = H[action.hero], gem = 'gem' in action; h.actions--; h.lastAct = 'fight'; if (gem) { h.gems--; h.spent = true; e.push({ type: 'spends', hero: action.hero, on: 'hit' }); } const bet = 'bet' in action; if (bet) { h.bets!--; e.push({ type: 'bets', hero: action.hero }); } s.fight = { hero: action.hero, target: action.hero, ...(gem ? { gem } : {}), ...(bet ? { bet } : {}) }; rollFight(); break; }
    case 'sharedBreath': s.breathUsed = true; s.fight!.target = 'B'; if (s.fight!.hero !== 'B') bless('B'); rollFight(); break;
    case 'again': { const k = s.fight!.hero; H[k].again!--; e.push({ type: 'again', hero: k }); rollFight(); break; }
    case 'bolt': (s.bolts ??= []).push(H[action.hero].at); e.push({ type: 'bolted', hero: action.hero, spot: H[action.hero].at }); break;
    case 'spare': { const h = H[action.hero], count = h.spare!; h.spare = 0; h.actions += count; e.push({ type: 'extra', hero: action.hero, count }); break; }
    case 'post': { const h = H[action.hero], count = Math.min(GIFT.post, h.gems); h.post = false; h.gems -= count; s.chapter!.finds!.sent += count; e.push({ type: 'posted', hero: action.hero, count }); break; }
    case 'neverFull': H.R.gems--; win(true); break;
    case 'pressFight': { const f = s.fight!, h = H[f.hero]; const paid: 'gem' | 'hp' = h.gems > 0 ? 'gem' : 'hp'; if (paid === 'gem') h.gems--; else hurt(f.hero, 1, 'fight'); e.push({ type: 'pressed', hero: f.hero, paid }); win(false); break; }
    case 'braceFight': { const f = s.fight!, k = f.hero, at = H[k].at, base = (s.chapter && ringOf(at) === 3 ? ARCHIVE.fightWounds : RULES.fightWounds[ringOf(at)]) + (f.bet ? POWER.bet.hurt : 0), w = Math.max(base > 1 ? 1 : 0, base - 1); H[k].fought = true; s.fight = null; s.phase = 'dive'; weaken(at, 2, s.round + 1, k); e.push({ type: 'braced', hero: k, spot: at, off: 2 }); hurt(f.target, w, 'fight'); settle(); break; }
    case 'snapRibbon': { const h = H[action.hero], was = h.ribbon!; h.gems--; h.ribbon = null; e.push({ type: 'ribbonSnap', hero: action.hero, spot: was, how: 'gem' }); break; }
    case 'takeWounds': lost(); break;
    case 'forgetMe': H.L.forgetMe--; if (bossAt(s) === H.L.at) { e.push({ type: 'slipped', hero: 'L', how: 'forgetMe', spot: H.L.at }); land('L'); break; } e.push({ type: 'slipped', hero: 'L', how: 'forgetMe', spot: H.L.at }); gone(H.L.at, 'L'); if (H.L.rank) take('L', prize(s, 'L')); break;
    case 'glove': { const k = action.hero, at = H[k].at; s.gloveUsed = true; H[k].actions--; e.push({ type: 'slipped', hero: k, how: 'glove', spot: at }); if (bossAt(s) === at) { heal(k, 2); land(k); break; } gone(at, k); heal(k, 2); break; }
    case 'peek': H[action.hero].looks!--; e.push({ type: 'peeked', hero: action.hero, spot: action.spot }); show([action.spot]); break;
    case 'crack': { const h = H[action.hero]; h.looks!--; weaken(action.spot, h.rank > 1 ? RANK.crack : POWER.crack, s.round, action.hero); e.push({ type: 'cracked', hero: action.hero, spot: action.spot }); break; }
    case 'shut': H[action.hero].shuts!--; if (action.spot === bossAt(s)) H[action.hero].barred = true; (s.held ??= []).push(action.spot); e.push({ type: 'shut', hero: action.hero, spot: action.spot }); break;
    case 'shove': { const to = shoveTo(s, action.spot)!; H[action.hero].pushes!--; s.awake[s.awake.indexOf(action.spot)] = to; moved(action.spot, to); s.off = s.off.filter(o => o.at !== action.spot); trip(to, action.hero); (s.weak ??= []).push({ at: to, by: POWER.shoved, until: s.round, who: action.hero }); e.push({ type: 'shoved', hero: action.hero, from: action.spot, to }); break; }
    case 'bond': H[action.hero].bond = action.friend; e.push({ type: 'bonded', hero: action.hero, friend: action.friend }); break;
    case 'mark': H[action.hero].marks!--; s.marked = action.spot; e.push({ type: 'marked', hero: action.hero, spot: action.spot }); break;
    case 'calm': H[action.hero].calms!--; s.calm = action.hero; e.push({ type: 'calmed', hero: action.hero }); break;
    case 'claim': { const k = action.hero, h = H[k], t = claimable(s).find(x => x.id === action.job)!; h.actions--; h.claims!--; e.push({ type: 'claimed', hero: k, job: t.id }); h.cart = false; if (!s.chapter || t.ring !== 1) { while (!taskDone(t)) did(t.id, k); break; }
      if (t.id === 'rescue') { if (h.leads) { h.leads = false; t.by = null; } const f = s.chapter.finds; if (f) f.sent += CHAPTER.rescue; e.push({ type: 'saved', hero: k, spot: t.all![0], count: CHAPTER.rescue }); did('rescue', k, t.all![0]); break; }
      if (t.id === 'trail') { while (!taskDone(t)) did('trail', k); take(k, CHAPTER.trail); break; }
      if (t.id === 'choose') { const heals = t.all![1] === h.at; t.at = [h.at]; did('choose', k); if (heals) { for (const q of crew) if (up(s, q)) heal(q, CHAPTER.help); } else if (!clue(k)) take(k, CHAPTER.thanks); break; }
      if (t.id === 'lamp') e.push({ type: 'lit', hero: k, spot: h.at }); while (!taskDone(t)) did(t.id, k); break; }
    case 'kindness': { const spot = kindTo(s)!; H.B.kindness--; H.B.actions--; if (spot === bossAt(s)) { e.push({ type: 'slipped', hero: 'B', how: 'kindness', spot }); land('B'); break; } e.push({ type: 'slipped', hero: 'B', how: 'kindness', spot }); collect('B', spot); gone(spot, 'B'); ease('B'); take('B', prize(s, 'B')); did('beat', 'B', spot); break; }
    case 'lift': H[action.hero].actions--; H[action.hero].back = action.friend; e.push({ type: 'lifted', hero: action.hero, friend: action.friend }); bless(action.hero); break;
    case 'light': { const h = H[action.hero]; h.actions--; h.lastAct = 'other'; h.gems -= BOARD.tasks.gem; e.push({ type: 'lit', hero: action.hero, spot: h.at }); bless(action.hero); did('lamp', action.hero); break; }
    case 'rest': { const h = H[action.hero]; h.actions--; h.lastAct = 'other'; delete h.curse; s.rests = s.rests.filter(x => x !== h.at); e.push({ type: 'rested', hero: action.hero }); heal(action.hero, BOARD.rest + (ringOf(h.at) === 2 && s.ward ? WARD.rest : 0)); break; }
    case 'kindle': { const h = H[action.hero], at = h.at; h.actions--; h.lastAct = 'other'; if (ringOf(at) === 3 && s.archive) { const cost = lampCost(s, at); if (cost) h.gems -= cost; else s.archive.freeUsed++; s.archive.lamps.push(at); const litNow = new Set([at, ...NEXT[at]]); s.archive.fading = s.archive.fading.filter(x => !litNow.has(x)); e.push({ type: 'kindled', hero: action.hero, spot: at }); bless(action.hero); revealVault(action.hero, thirdOf(at)); checkLock(); did('lamps3', action.hero, at); } else { h.gems -= WARD.lamp; s.ward!.lamps.push(at); e.push({ type: 'kindled', hero: action.hero, spot: at }); bless(action.hero); did('lamps', action.hero); } break; }
    case 'pin': { const h = H[action.hero], at = h.at, a = s.archive!; h.actions--; h.lastAct = 'other'; a.pins.push(at); a.fading = a.fading.filter(x => x !== at); e.push({ type: 'pinned', hero: action.hero, spot: at }); if (a.checked.includes(at) && !a.ruled.includes(at)) a.ruled.push(at); checkLock(); break; }
    case 'nameCard': {
      const k = action.hero, h = H[k], at = h.at, a = s.archive!, who = cardAt(s, at)!;
      (a.cards ??= []).push(who);
      const { help } = NAME_CARDS[who];
      let lamp: string | undefined;
      if (help === 'gems') take(k, ARCHIVE.cardHelp.gems, at);
      else if (help === 'heal') { for (const q of crew) if (up(s, q) && H[q].at === at) heal(q, ARCHIVE.cardHelp.heal); }
      else {
        const unlitLamps = ARCHIVE.lamps.filter(l => !a.lamps.includes(l)).sort((x, y) => steps(at, x, roadsOf(s)) - steps(at, y, roadsOf(s)));
        lamp = unlitLamps[0];
        if (lamp) {
          a.lamps.push(lamp);
          const litNow = new Set([lamp, ...NEXT[lamp]]);
          a.fading = a.fading.filter(x => !litNow.has(x));
          e.push({ type: 'kindled', hero: k, spot: lamp });
          revealVault(k, thirdOf(lamp)); checkLock(); did('lamps3', k, lamp);
        } else take(k, ARCHIVE.cardHelp.gems, at);
      }
      e.push({ type: 'nameCard', hero: k, who, help: help === 'lamp' && !lamp ? 'gems' : help, spot: at, ...(lamp ? { lamp } : {}) }); bless(k);
      break;
    }
    case 'setter': {
      const k = action.hero, a = s.archive!;
      s.chapter!.finds!.done = true;
      const order = [
        ...a.vaults.filter(v => a.known.includes(v) && !a.pins.includes(v) && !a.ruled.includes(v)),
        ...a.fading.filter(x => !a.pins.includes(x)),
        ...inRing(3).map(x => x.id).filter(x => !a.pins.includes(x) && !sunk(s, x)),
      ].filter((id, i, all) => all.indexOf(id) === i).slice(0, 2);
      for (const spot of order) { a.pins.push(spot); a.fading = a.fading.filter(x => x !== spot); if (a.checked.includes(spot) && !a.ruled.includes(spot)) a.ruled.push(spot); }
      checkLock(); e.push({ type: 'pinnedTwo', hero: k, spots: order });
      break;
    }
    case 'binder': {
      const k = action.hero, at = H[k].at;
      s.chapter!.finds!.done = true;
      let count = 0;
      for (const q of crew) if (up(s, q) && H[q].at === at) { heal(q, ARCHIVE.cardHelp.heal); H[q].slow = false; H[q].wrapped = false; if (H[q].ribbon) { const was = H[q].ribbon!; H[q].ribbon = null; e.push({ type: 'ribbonSnap', hero: q, spot: was, how: 'binder' }); } count++; }
      e.push({ type: 'bound', hero: k, count });
      break;
    }
    case 'watch': {
      const k = action.hero, h = H[k], f = s.chapter!.finds!;
      h.actions--; f.done = true;
      const left = unfoundVaults(s);
      if (left.length) {
        const idx = shuffle(s, left)[0], spot = s.archive!.vaults[idx];
        revealVault(k, idx); e.push({ type: 'watched', hero: k, spot });
      } else {
        const way = shuffle(s, archiveWaysHidden(s))[0];
        if (way) { f.known.push(way); e.push({ type: 'watched', hero: k, way }); }
        else e.push({ type: 'watched', hero: k });
      }
      break;
    }
    case 'echo': H[action.hero].actions--; H[action.hero].lastAct = 'other'; did('echo', action.hero, H[action.hero].at); break;
    case 'tidy': H[action.hero].actions--; H[action.hero].lastAct = 'other'; did('tray', action.hero, H[action.hero].at); break;
    case 'checkVault': { const k = action.hero, h = H[k], at = h.at, a = s.archive!; h.actions--; h.lastAct = 'other'; if (at === a.keyAt || at === a.locked) { a.found = true; a.keyAt = ''; a.locked = ''; a.ruled = []; a.checked = []; a.landed = 0; a.struck = {}; s.awake = s.awake.filter(x => x !== ARCHIVE.gate); if (s.still) delete s.still[ARCHIVE.gate]; e.push({ type: 'keyFound', hero: k }, { type: 'bossWakes' }); } else { if (!a.checked.includes(at)) a.checked.push(at); const ruled = a.pins.includes(at) || glows(s, at); if (a.pins.includes(at) && !a.ruled.includes(at)) a.ruled.push(at); e.push({ type: 'vaultEmpty', hero: k, spot: at, ruled }); checkLock(); } break; }
    case 'fileSlip': { const k = action.hero, h = H[k], a = s.archive!; h.actions--; h.lastAct = 'other'; a.slips = a.slips.filter(q => q !== k); a.filed.push(k); e.push({ type: 'slipFiled', hero: k }); land(k); break; }
    case 'readAloud': { const k = action.hero, h = H[k], a = s.archive!; h.actions--; h.lastAct = 'other'; a.readRound = s.round; weaken(ARCHIVE.gate, ARCHIVE.readBonus, s.round, k); const beside = new Set(nextTo(ARCHIVE.gate, roadsOf(s))); a.fading = a.fading.filter(x => !beside.has(x)); e.push({ type: 'readAloud', hero: k }); break; }
    case 'askKey': { const w = s.ward!, h = H[action.hero]; h.actions--; w.met = true; w.landed = 0; w.struck = {}; s.awake = s.awake.filter(x => x !== WARD.gate); if (s.still) delete s.still[WARD.gate]; e.push({ type: 'gotKey', hero: action.hero, spot: h.at }, { type: 'bossWakes' }); break; }
    case 'pick': { const h = H[action.hero], t = carried(s).find(x => !x.by && x.at[0] === h.at)!; h.actions--; h.lastAct = 'other'; t.by = action.hero; if (t.id === 'cart') h.cart = true; e.push({ type: 'picked', hero: action.hero }); break; }
    case 'deliver': { const h = H[action.hero], t = carried(s).find(x => x.by === action.hero && x.at[1] === h.at)!; h.actions--; h.lastAct = 'other'; if (t.id === 'cart') h.cart = false; did(t.id, action.hero); break; }
    case 'unwrap': { if (action.hero === action.friend) H[action.hero].actions--; H[action.friend].wrapped = false; e.push({ type: 'freed', hero: action.friend, by: action.hero }); if (action.hero !== action.friend) bless(action.hero); break; }
    case 'cleanse': { const k = action.hero, q = action.target, h = H[k]; h.actions--; h.lastAct = 'other'; const self = k === q, cost: 'free' | 'gem' = !self || glows(s, h.at) ? 'free' : 'gem'; if (cost === 'gem') h.gems--; delete H[q].curse; e.push({ type: 'cleansed', hero: k, target: q, cost }); if (!self) bless(k); break; }
    case 'sheet': H[action.hero].sheet = true; s.chapter!.finds!.done = true; e.push({ type: 'sheet', hero: action.hero }); break;
    case 'ride': { const h = H[action.hero]; h.actions--; h.at = CHAPTER.gate; if (h.back) H[h.back].at = h.at; s.chapter!.finds!.done = true; e.push({ type: 'rode', hero: action.hero, friend: h.back }); look(); break; }
    case 'rouse': { const k = action.hero, h = H[k], who = sleeperAt(s, h.at)!, w = s.ward!; h.actions--; if (action.name !== who) { (w.wrong ??= []).push(who); e.push({ type: 'sleepsOn', hero: k, who, name: action.name }); break; }
      (w.woken ??= []).push(who); e.push({ type: 'woken', hero: k, who }); bless(k); const { help } = SLEEPERS[who], hurt_ = crew.filter(q => up(s, q) && H[q].at === h.at && H[q].hp < H[q].max); if (help === 'heal' && hurt_.length) for (const q of hurt_) heal(q, WARD.wakes.heal); else if (help !== 'stop' || !hint(k)) take(k, WARD.wakes.gems); break; }
    case 'lead': { const t = jobOf(s, 'rescue')!, h = H[action.hero]; h.actions--; h.lastAct = 'other'; h.leads = true; t.by = action.hero; t.at = doorsteps(s); e.push({ type: 'leads', hero: action.hero, spot: h.at }); break; }
    case 'help': { const t = jobOf(s, 'choose')!, h = H[action.hero], other = t.all!.find(x => x !== h.at)!, heals = t.all![1] === h.at; h.actions--; h.lastAct = 'other'; (s.chapter!.alone ??= []).push(other); t.at = [h.at]; e.push({ type: 'helped', hero: action.hero, spot: h.at, other, heals }); did('choose', action.hero); if (heals) { for (const k of crew) if (up(s, k)) heal(k, CHAPTER.help); } else if (!clue(action.hero)) take(action.hero, CHAPTER.thanks); break; }
    case 'ask': { if (action.about === 'stop' || action.about === 'sleeper') { const k = action.hero, w = s.ward!; H[k].actions--; s.chapter!.finds!.done = true; if (action.about === 'stop') hint(k); else { const who = shuffle(s, asleep(s).filter(x => !nameKnown(s, x)))[0]; (w.told ??= []).push(who); e.push({ type: 'named', hero: k, who }); } break; } const f = s.chapter!.finds!, x = gossip(s), what = shuffle(s, x.filter(w => isRelic(w) === (action.about === 'relic')))[0]; H[action.hero].actions--; f.done = true; f.known.push(what); e.push({ type: 'told', hero: action.hero, what, spot: isRelic(what) ? f.hid[what]! : WAYS[what].far }); break; }
    case 'loaf': { const h = H[action.hero]; h.gems -= FINDS.loaf.cost; h.loaf = true; s.chapter!.finds!.done = true; e.push({ type: 'loaf', hero: action.hero }); break; }
    case 'eat': H[action.hero].loaf = false; e.push({ type: 'ate', hero: action.hero }); heal(action.hero, FINDS.loaf.heals); break;
    case 'send': { const f = s.chapter!.finds!, home = action.gems - FINDS.porter.keeps; H[action.hero].gems -= action.gems; f.sent += home; f.done = true; e.push({ type: 'sent', hero: action.hero, count: action.gems, home }); break; }
    case 'take': { const f = s.chapter!.finds!, h = H[action.hero], at = h.at, relic = relicAt(s, at)!; h.actions--; delete f.hid[relic]; f.known = f.known.filter(x => x !== relic); rouse(s, at, 'guest'); (s.woke ??= []).push(at); e.push({ type: 'took', hero: action.hero, spot: at, relic }, { type: 'enemy', hero: action.hero, spot: at }); gain(action.hero, relic); break; }
    case 'keepsake': { const who = keepsakeAt(s, H[action.hero].at)!; (s.chapter!.names ??= []).push(who); e.push({ type: 'keepsake', hero: action.hero, who }); bless(action.hero); break; }
    case 'open': H[action.hero].actions--; H[action.hero].lastAct = 'other'; s.chapter!.finds!.ways.push(action.way); e.push({ type: 'wayOpen', hero: action.hero, way: action.way }); look(); break;
    case 'dismantle': { const x = s.shut!.find(q => q.road === action.road)!; const { cost, pays } = clearing(x); H[action.hero].actions -= cost; H[action.hero].lastAct = 'other'; s.shut = s.shut!.filter(q => q !== x); e.push({ type: 'dismantled', hero: action.hero, road: x.road, what: x.what }); take(action.hero, pays, H[action.hero].at); look(); break; }
    case 'call': H[action.hero].actions--; if (action.spot === bossAt(s)) { trip(action.spot, action.hero); e.push({ type: 'taunted', hero: action.hero }); break; } come(action.spot, action.hero, 'called'); trip(H[action.hero].at, action.hero); break;
    case 'guard': H[action.hero].actions--; H[action.hero].lastAct = 'other'; H[action.hero].guard = true; e.push({ type: 'guards', hero: action.hero }); break;
    case 'give': H[action.hero].gems -= action.gems; H[action.to].gems += action.gems; e.push({ type: 'gave', hero: action.hero, to: action.to, gems: action.gems, relic: null }); break;
    case 'pass': { const a = H[action.hero].relics, b = H[action.to].relics; a.splice(a.indexOf(action.relic), 1); b.push(action.relic); e.push({ type: 'gave', hero: action.hero, to: action.to, gems: 0, relic: action.relic }); break; }
    case 'endRound': if (crew.some(k => canTakePain(s, k))) s.phase = 'pain'; else endRound(); break;
    case 'takePain': { heal(action.from, action.wounds); free(action.from); const b = H.B; b.hp = Math.max(0, b.hp - action.wounds); e.push({ type: 'wound', hero: 'B', count: action.wounds, cause: 'pain' }); bless('B'); collapse('B'); endRound(); break; }
    case 'skipPain': endRound(); break;
    case 'restore': { const h = H[action.hero]; if (h.sold.pop() === 'year') { h.max++; if (h.hp > 0) h.hp++; } s.phase = 'dive'; e.push({ type: 'restored', hero: action.hero }); break; }
    case 'burn': s.choosing!.pool--; s.fed++; e.push({ type: 'burned' }); break;
    case 'pay': if (s.choosing!.credit) s.choosing!.credit--; else s.choosing!.pool--; H[action.hero].debt--; e.push({ type: 'paid', hero: action.hero }); break;
    case 'sell': { const c = s.choosing!; c.relics.splice(c.relics.indexOf(action.relic), 1); c.sold.push(action.relic); c.credit += RELIC[action.relic].size; e.push({ type: 'sold', relic: action.relic }); break; }
    case 'resetChoice': { const c = s.choosing!; Object.assign(c, { pool: c.start.pool, credit: c.start.credit ?? 0, relics: [...c.start.relics], sold: [] }); if (s.chapter?.chest) s.chapter.chest.gems = c.start.chest ?? s.chapter.chest.gems; s.fed = c.start.fed ?? 0; for (const k of crew) H[k].debt = c.start.debt[k]!; for (const k of resting(s)) H[k].debt = c.start.debt[k] ?? H[k].debt; break; }
    case 'fetch': s.chapter!.chest!.gems--; s.choosing!.pool++; e.push({ type: 'fetched' }); break;
    case 'finish': dawn(); break;
    case 'rise': { const h = H[action.hero]; h.rank++; s.dawn!.rose = action.hero; if (s.chapter) s.chapter.owed = s.chapter.owed.filter(k => k !== action.hero); if (action.hero === 'B' && h.rank === 2) h.max += RANK.health; e.push({ type: 'rose', hero: action.hero, rank: h.rank }); break; }
    case 'nextNight': nextNight(); break;
    case 'stop': s.phase = 'end'; e.push({ type: 'finished' }); break;
  }
  /* whoever does something after all is not staying put */ if (s.round === old.round) for (const k of crew) if (H[k].passed && old.heroes[k]?.passed && (H[k].actions !== old.heroes[k]!.actions || H[k].at !== old.heroes[k]!.at)) H[k].passed = false;
  if (s.phase === 'dive') { for (const k of crew) if (up(s, k)) scout(k); pace(); beds(); if (told(s) === 2 && !s.ward!.asked && crew.some(k => up(s, k) && (H[k].at === CHAPTER.gate || ringOf(H[k].at) === 2))) { s.ward!.asked = true; e.push({ type: 'greta' }); } if (told(s) === 3 && s.archive && !s.archive.asked && crew.some(k => up(s, k) && (H[k].at === WARD.gate || ringOf(H[k].at) === 3))) { s.archive.asked = true; e.push({ type: 'bryn' }); } if (told(s) === 3 && !s.archive!.fading.length && crew.some(k => up(s, k) && ringOf(H[k].at) === 3)) { s.archive!.fading = pickFading(s); if (s.archive!.fading.length) e.push({ type: 'fading', spots: [...s.archive!.fading] }); } }
  if (s.phase === 'dive') show(crew.filter(k => up(s, k) && H[k].gift === 'G').flatMap(k => nextTo(H[k].at, roadsOf(s))));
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
function furnish(old: BState): BState { if (!old.chapter) return old; const s = old.chapter.chest ? old : { ...old, chapter: { ...old.chapter, chest: emptyChest() } }; if (s.chapter!.finds?.hid) return s;
  const n = structuredClone(s), f = n.chapter!.finds, spoon = f ? f.spoon : n.relicDeck.includes('S') ? TABLES[Math.abs(n.seed) % 3] : null, taken = [...n.crew, ...resting(n)].flatMap(k => hero(n, k).relics);
  n.chapter!.finds = { known: [], ways: [], person: null, done: false, sent: 0, ...f, hid: spoon ? { S: spoon } : {}, laid: ['S'] }; const g = n.chapter!.finds; delete g.spoon; g.known = (g.known as string[]).map(x => x === 'spoon' ? 'S' : x) as Finds['known']; n.relicDeck = RELIC_IDS.filter(r => r !== 'S' && !taken.includes(r)); return n; }
/** A night saved before the dark came street by street: it waits behind whoever is farthest out. */
function ashore(s: BState): BState { const far = closed(s) && s.edge ? Math.max(s.edge, ...s.crew.filter(k => !hero(s, k).home && !hero(s, k).lost).map(k => depthOf(s, hero(s, k).at))) : s.edge; return far === s.edge ? s : { ...s, edge: far as Ring }; }
/** Opens a game saved by an earlier version: one night before the sun had stages, three nights without omens, a crew that could not work together yet, or three nights without a chapter. */
export function mend(old: unknown): BState | null {
  let s = old as (Omit<BState, 'version'> & { version: number }) | null; if (!s || s.phase === 'end' || (s.version === 2 && s.phase === 'choose')) return null; if (s.version === 6) return ashore(furnish(s as BState)); if (s.version === 5) return { ...s, version: 6, chapter: null } as BState; if (![2, 3, 4].includes(s.version)) return null;
  const was = s.version; if (was === 2) s = { ...s, night: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 3 - s.edge }; const n = { ...structuredClone(s), version: 6, chapter: null, off: [] } as BState; if (was < 4) Object.assign(n, { omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] } });
  for (const k of [...n.gone, ...n.crew]) n.heroes[k] = Object.assign({ ...FRESH, rank: 0 }, n.heroes[k], was < 4 ? { gift: n.heroes[k]!.god } : {}); if (was < 4) { if (n.dawn) n.dawn.rose = null; fate(n); n.omens = n.omens.slice(n.night - 1); } return n;
}
