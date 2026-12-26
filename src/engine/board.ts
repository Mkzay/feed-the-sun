import { MARKET, NEXT, inRing, inward, pathTo, reach, ringOf, steps, type Ring } from './board-map.ts';
import { d6, shuffle } from './engine.ts';
import { LONG, RELIC, RULES, STOCK } from './rules.ts';
import type { GiftId, GodId, HeroId, Kind, OmenId, RelicId } from './types.ts';

/** The game: three nights, one to three heroes, walking from place to place. Every number is here.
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
/** What the gods' later gifts do, and what each step on a hero's path does. */
export const GIFT = { carry: 3, find: 1, prize: 2, heals: 1, hush: 1, actions: 1 };
export const RANK = { steps: 2, /** Old Appetite */ devour: 2, devourMax: 4, /** Swallow the Wound */ swallow: 2, /** Last Kindness: how often in a night */ kindness: 1, /** Wide Shoulders */ health: 2, /** Light Fingers */ forgetMe: 3, /** Borrowed Past */ fight: 2 };
/** The numbers an omen may bend for one night. `burns` is gems on top of what the sun already asks for. */
export interface Law { darkAt: number; burns: number; prize: number; plain: number; light: number; gems: [number, number]; relic: [ring2: number, ring3: number]; pace: number; debt: number; years: boolean }
const LAW: Law = { darkAt: BOARD.seaRisesAt, burns: 0, prize: BOARD.prize, plain: BOARD.site.plain.enemy, light: 1, gems: [0, 0], relic: [7, 6], pace: BOARD.pace, debt: RULES.debt, years: true };
/** Every omen gives something and takes something. None of them may touch the promise that a lit ring is safe. */
export const OMENS: Record<OmenId, Partial<Law>> = {
  slow: { darkAt: 13, burns: 1 }, restless: { prize: 3, plain: 3 }, dark: { gems: [4, 0], light: 2 }, tide: { gems: [3, 3], prize: 1 }, singing: { relic: [6, 5], pace: 3 }, jealous: { debt: 1, years: false, burns: 1 },
};
export const law = (s: { omen: OmenId | null }): Law => ({ ...LAW, ...(s.omen ? OMENS[s.omen] : {}) });
/** How bright the sun is tonight. The number is the farthest ring it lights. A lit ring needs no gems for light, and the dark can't take it.
 *  No sun can ever light more than four rings. Blazing needs the stronger gems of rings that are not on the map yet. */
export type Sun = 'out' | 'guttering' | 'dimming' | 'bright' | 'blazing';
export const REACH: Record<Sun, number> = { out: 0, guttering: 0, dimming: 1, bright: 2, blazing: 4 };
export interface BHero { hp: number; max: number; at: string; gems: number; relics: RelicId[]; debt: number; actions: number; /** Who sold them tonight's gift, and which one it was. */ god: GodId | null; gift: GiftId | null; sold: ('year' | 'past' | HeroId)[]; shield: number; mask: boolean; /** Ansel's last stitch and Ilien's second look, still unused. */ stand: boolean; reread: boolean; devour: number; forgetMe: number; kindness: number; /** Standing in front of friends until the round ends. */ guard: boolean; /** Friends shared the price of tonight's gift, so the health comes back in the morning. */ lent: boolean; /** Steps taken on their path. */ rank: number; /** The fallen friend on their back. */ back: HeroId | null; home: boolean; lost: boolean }
/** Something to do on a ring. `at` is where it can be done, if it needs a place. */
export type TaskId = 'lamp' | 'key' | 'beat' | 'search';
export interface Task { id: TaskId; ring: Ring; need: number; have: number; at: string[] }
export type BPhase = 'bargain' | 'dive' | 'fight' | 'page' | 'pain' | 'choose' | 'dawn' | 'end';
export interface BState {
  version: 5; seed: number; phase: BPhase; night: number; round: number;
  /** Tonight's sun, and the gems fed to it this morning. */
  sun: Sun; fed: number; crew: HeroId[]; heroes: Partial<Record<HeroId, BHero>>;
  /** Heroes lost on an earlier night. */
  gone: HeroId[]; /** What the gods took this morning. */ dawn: { toll: HeroId[]; taken: HeroId[]; rose: HeroId | null } | null;
  /** What bends the rules tonight, and what is still to come. */ omen: OmenId | null; omens: OmenId[]; /** What each god sells tonight, and on the nights after. */ offers: Record<GodId, GiftId[]>;
  /** The farthest ring the dark has not taken tonight, and how many times it has come in. */
  edge: Ring; rises: number; gems: number[]; relicDeck: RelicId[]; breathUsed: boolean; gloveUsed: boolean;
  kinds: Record<string, Kind>; /** Places with an enemy awake on them. */ awake: string[]; /** Enemies caught off balance this round, and who did it. The next friend to fight one hits harder. */ off: { at: string; by: HeroId }[]; searched: string[]; empty: string[]; /** Dark places someone has been close enough to see. */ seen: string[];
  fight: { hero: HeroId; target: HeroId } | null;
  tasks: Task[]; /** The farthest ring whose gate is open. */ open: Ring; /** Where the gate keys really are. Never shown. */ keys: string[]; /** Places where a hero can still rest. */ rests: string[];
  choosing: { pool: number; credit: number; relics: RelicId[]; sold: RelicId[]; start: { pool: number; relics: RelicId[]; debt: Partial<Record<HeroId, number>> } } | null;
}
export type BAction =
  | { type: 'buy'; hero: HeroId; god: GodId; pay: 'year' | 'past' } | { type: 'buy'; hero: HeroId; god: GodId; pay: 'memory'; forget: HeroId } | { type: 'setOut' }
  | { type: 'walk'; hero: HeroId; to: string } | { type: 'search'; hero: HeroId } | { type: 'fight'; hero: HeroId } | { type: 'forgetMe'; hero: HeroId } | { type: 'glove'; hero: HeroId } | { type: 'kindness'; hero: HeroId } | { type: 'lift'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId } | { type: 'rest'; hero: HeroId } | { type: 'call'; hero: HeroId; spot: string } | { type: 'guard'; hero: HeroId } | { type: 'give'; hero: HeroId; to: HeroId; gems: number } | { type: 'pass'; hero: HeroId; to: HeroId; relic: RelicId } | { type: 'endRound' }
  | { type: 'sharedBreath' } | { type: 'neverFull' } | { type: 'takeWounds' } | { type: 'takePain'; from: HeroId; wounds: 1 | 2 } | { type: 'skipPain' } | { type: 'restore'; hero: HeroId }
  | { type: 'burn' } | { type: 'pay'; hero: HeroId } | { type: 'sell'; relic: RelicId } | { type: 'resetChoice' } | { type: 'finish' } | { type: 'rise'; hero: HeroId } | { type: 'nextNight' };
export type BEvent =
  | { type: 'bought'; hero: HeroId; god: GodId; gift: GiftId; pay: 'year' | 'past' | HeroId } | { type: 'setOut' }
  | { type: 'walked'; hero: HeroId; path: string[]; fled: boolean; friend: HeroId | null } | { type: 'home'; hero: HeroId } | { type: 'seen'; spots: string[] }
  | { type: 'roll'; why: 'search' | 'fight' | 'sea'; value: number; bonus: number; need: number; hero: HeroId | null; found?: 'enemy' | 'nothing' | 'glow' }
  | { type: 'enemy'; hero: HeroId; spot: string } | { type: 'nothing'; hero: HeroId } | { type: 'gems'; hero: HeroId; count: number; reason: 'found' | 'none-left' | 'hands-full' } | { type: 'relic'; hero: HeroId; relic: RelicId }
  | { type: 'fightWon'; hero: HeroId; ate: boolean } | { type: 'fightLost'; hero: HeroId } | { type: 'devoured'; hero: HeroId } | { type: 'slipped'; hero: HeroId; how: 'forgetMe' | 'glove' | 'kindness'; spot: string } | { type: 'reread'; hero: HeroId } | { type: 'stood'; hero: HeroId } | { type: 'rose'; hero: HeroId; rank: number }
  | { type: 'called' | 'drawn'; hero: HeroId; from: string; to: string; path: string[] } | { type: 'guards'; hero: HeroId } | { type: 'guarded'; hero: HeroId; off: number } | { type: 'gave'; hero: HeroId; to: HeroId; gems: number; relic: RelicId | null }
  | { type: 'strikes'; hero: HeroId; spot: string } | { type: 'wound'; hero: HeroId; count: number; cause: 'fight' | 'strike' | 'dark' | 'sea' | 'pain' } | { type: 'blocked'; hero: HeroId } | { type: 'fell'; hero: HeroId } | { type: 'healed'; hero: HeroId; count: number }
  | { type: 'lifted'; hero: HeroId; friend: HeroId } | { type: 'light'; hero: HeroId; ring: Ring; free: boolean; cost: number } | { type: 'dark'; ring: Ring } | { type: 'hunts'; from: string; to: string; path: string[]; hero: HeroId }
  | { type: 'seaRises'; ring: Ring } | { type: 'lightHolds'; ring: Ring; last: boolean } | { type: 'found'; hero: HeroId; dropped: boolean } | { type: 'seaWaits' } | { type: 'swept'; hero: HeroId; to: string; dropped: boolean } | { type: 'maskWake'; hero: HeroId } | { type: 'lost'; hero: HeroId } | { type: 'abandoned' }
  | { type: 'task'; task: Task; hero: HeroId } | { type: 'opened'; ring: Ring } | { type: 'stronger'; ring: Ring } | { type: 'lit'; hero: HeroId; spot: string } | { type: 'rested'; hero: HeroId }
  | { type: 'round'; round: number } | { type: 'restored'; hero: HeroId } | { type: 'ebbEnds'; gems: number } | { type: 'burned' } | { type: 'paid'; hero: HeroId } | { type: 'sold'; relic: RelicId } | { type: 'dawns'; sun: Sun } | { type: 'toll'; hero: HeroId } | { type: 'taken'; hero: HeroId } | { type: 'night'; night: number; omen: OmenId | null } | { type: 'finished' };

const GODS: GodId[] = ['V', 'A', 'I'];
export const sizeOf = (s: BState): Size => BOARD.size[s.crew.length];
export function newBoard(seed: number, crew: HeroId[]): BState {
  const size = BOARD.size[crew.length], s: BState = { off: [], version: 5, omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] }, seed: seed | 0, phase: 'bargain', night: 1, round: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 0, crew: [...crew], heroes: {}, edge: 3, gems: [...size.gems], relicDeck: ['S', 'G', 'P'], breathUsed: false, gloveUsed: false, kinds: {}, awake: [], searched: [], empty: [], seen: inRing(1).map(x => x.id), fight: null, choosing: null, tasks: [], open: 1, keys: [], rests: [] };
  for (const k of crew) s.heroes[k] = { hp: RULES.health, max: RULES.health, at: MARKET, gems: 0, relics: [], debt: RULES.debt, actions: size.actions, ...FRESH, rank: 0, sold: [], back: null, home: false, lost: false };
  shuffle(s, s.relicDeck); lay(s); fate(s); return s;
}
/** What every hero wakes up with, before their rank and tonight's gift. */
const FRESH = { god: null, gift: null, shield: 0, mask: false, stand: false, reread: false, devour: 0, forgetMe: RULES.forgetMe, kindness: 0, guard: false, lent: false };
/** Decides, once a game, which omens will come and what each god sells after their usual gift. */
function fate(s: BState) { s.omens = shuffle(s, Object.keys(OMENS) as OmenId[]).slice(0, BOARD.nights - 1); for (const g of GODS) s.offers[g] = [STOCK[g][0], ...shuffle(s, STOCK[g].slice(1))]; }
/** What a god sells tonight. */
export const offer = (s: BState, g: GodId): GiftId => s.offers[g][s.night - 1] ?? s.offers[g][0];
/** Lays out tonight's ruins: which places are quiet or risky, the tasks, and where to rest. */
function lay(s: BState) {
  const crew = s.crew; s.tasks = []; s.keys = []; s.rests = []; s.kinds = {}; s.seen = inRing(1).concat(REACH[s.sun] > 1 ? inRing(2) : []).map(x => x.id);
  for (const ring of [1, 2, 3]) shuffle(s, inRing(ring).map(x => x.id)).forEach((id, i) => { s.kinds[id] = i < BOARD.quiet[ring] ? 'quiet' : i < BOARD.quiet[ring] + BOARD.risky[ring] ? 'risky' : 'plain'; });
  for (const ring of [1, 2] as Ring[]) {
    const spots = shuffle(s, inRing(ring).map(x => x.id)), ids = shuffle(s, ['lamp', 'key', 'beat', 'search'] as TaskId[]).slice(0, BOARD.tasks.set), doors = ringDoors(ring), away = spots.filter(id => !doors.includes(id));
    const make = (id: TaskId): Task => ({ id, ring, have: 0, need: id === 'search' ? BOARD.tasks.searches : id === 'beat' ? Math.min(2, crew.length) : 1, at: id === 'lamp' ? [LAMP[ring]] : id === 'key' ? away.filter(x => x !== LAMP[ring]).slice(0, 3) : [] });
    for (const t of ids.map(make)) { s.tasks.push(t); if (t.id === 'key') s.keys.push(t.at[0]), t.at.sort((a, b) => +a.slice(2) - +b.slice(2)); }
    s.rests.push(...away.slice(-BOARD.rests[ring]));
  }
}
/** The place on each ring with a great lamp to light. */
export const LAMP: Record<number, string> = { 1: '1:17', 2: '2:3' };
/** Where the gates come out: nothing is hidden there. */
const ringDoors = (ring: Ring) => NEXT_DOORS[ring] ??= inRing(ring).map(x => x.id).filter(id => NEXT[id].some(n => ringOf(n) !== ring)), NEXT_DOORS: Record<number, string[]> = {};

/* questions about the state */
/** The farthest ring the sun lights tonight. */
export const lit = (s: BState) => REACH[s.sun];
/** What a sun fed this many gems will be tonight. All it needs makes it bright, half keeps it dimming, and any at all keeps it alive. */
export const sunFrom = (fed: number, needs: number): Sun => fed >= needs ? 'bright' : fed >= Math.ceil(needs / 2) ? 'dimming' : fed > 0 ? 'guttering' : 'out';
/** The gems for a bright sun tonight. The fire is hungrier every night. */
export const sunNeeds = (s: BState) => sizeOf(s).burns + sizeOf(s).grows * (s.night - 1) + law(s).burns;
export const tomorrow = (s: BState): Sun => sunFrom(s.fed, sunNeeds(s));
export const hero = (s: BState, k: HeroId) => s.heroes[k]!;
export const up = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp > 0 && !h.lost && !h.home; };
export const down = (s: BState, k: HeroId) => { const h = s.heroes[k]; return !!h && h.hp <= 0 && !h.lost && !h.home; };
export const know = (s: BState, a: HeroId, b: HeroId) => !hero(s, a).sold.includes(b) && !hero(s, b).sold.includes(a);
export const alone = (s: BState) => s.crew.length === 1;
export const load = (h: BHero) => h.relics.reduce((n, r) => n + RELIC[r].size, 0);
export const enemyAt = (s: BState, id: string) => s.awake.includes(id);
const forgot = (h: BHero) => h.sold.includes('past');
/** Friends standing on the same place who still know this hero. */
export const helpers = (s: BState, k: HeroId) => s.crew.filter(q => q !== k && up(s, q) && hero(s, q).at === hero(s, k).at && know(s, k, q));
/** This or more beats an enemy on this ring. */
export const fightNeeds = (s: BState, ring: number) => RULES.fightNeeds[ring] + sizeOf(s).tough;
/** What a hero adds to a fight without any help. */
export const own = (s: BState, k: HeroId) => { const h = hero(s, k); return (h.gift === 'V' ? RULES.vessaBonus : 0) + h.devour + strength(s) + borrowed(s, k); };
export const borrowed = (s: BState, k: HeroId) => k === 'L' && hero(s, k).rank > 1 ? RANK.fight : 0;
export const bonus = (s: BState, k: HeroId) => own(s, k) + helpers(s, k).length * BOARD.help + opening(s, k);
/** What a hero gains from an enemy here that a friend has thrown off balance. */
export const opening = (s: BState, k: HeroId) => s.off.some(o => o.at === hero(s, k).at && o.by !== k && know(s, k, o.by)) ? k === 'R' ? BOARD.team.offBest : BOARD.team.off : 0;
/** A friend on this place or the next one, who keeps watch while this hero searches. */
export const watcher = (s: BState, k: HeroId, at = hero(s, k).at) => s.crew.find(q => q !== k && up(s, q) && know(s, k, q) && ringOf(hero(s, q).at) === ringOf(at) && steps(hero(s, q).at, at) <= 1);
const roam = (from: string, to: string) => ringOf(from) === ringOf(to) ? pathTo(from, to, undefined, x => ringOf(x) === ringOf(from)) : null;
/** Enemies this hero could call over: first the ones beside a friend, then the nearest. */
export function callable(s: BState, k: HeroId): string[] {
  const at = hero(s, k).at, far = k === 'L' ? BOARD.team.callFar : BOARD.team.call; if (alone(s) || at === MARKET || enemyAt(s, at)) return []; const threat = (id: string) => s.crew.some(q => q !== k && up(s, q) && hero(s, q).at === id) ? 0 : 10;
  return s.awake.map(id => ({ id, n: roam(id, at)?.length ?? 99 })).filter(x => x.n > 0 && x.n <= far).sort((a, b) => threat(a.id) + a.n - threat(b.id) - b.n).map(x => x.id);
}
/** What a guard takes off every hit. */
export const guards = (k: HeroId) => k === 'B' ? BOARD.team.guardBest : BOARD.team.guard;
/** Friends this hero can trade with: standing here, and still known to each other. A fallen friend's bag can be emptied. */
export const partners = (s: BState, k: HeroId) => up(s, k) && hero(s, k).at !== MARKET ? s.crew.filter(q => q !== k && (up(s, q) || down(s, q)) && hero(s, q).at === hero(s, k).at && know(s, k, q)) : [];
/** How many gems could change hands. */
export const givable = (s: BState, from: HeroId, to: HeroId) => up(s, to) ? Math.max(0, Math.min(hero(s, from).gems, carry(s, to) - hero(s, to).gems)) : 0;
/** Friends share the price of a year, so it only lasts the night. */
export const shares = (s: BState, k: HeroId) => s.crew.some(q => q !== k && !hero(s, q).lost && know(s, k, q));
/** How many gems a hero can hold tonight, how many actions they get, and what a win pays them. */
export const carry = (s: BState, k: HeroId) => sizeOf(s).carry + (hero(s, k).gift === 'V2' ? GIFT.carry : 0);
export const actionsOf = (s: BState, k: HeroId) => sizeOf(s).actions + (hero(s, k).gift === 'I3' ? GIFT.actions : 0);
export const prize = (s: BState, k: HeroId) => law(s).prize + (hero(s, k).gift === 'V3' ? GIFT.prize : 0);
/** The enemy Last Kindness would lay to rest: the one here, or the one beside the Bearer that threatens a friend. */
export function kindTo(s: BState): string | null { const at = hero(s, 'B').at; if (enemyAt(s, at)) return at; const by = NEXT[at].filter(id => ringOf(id) === ringOf(at) && enemyAt(s, id)); return by.find(id => s.crew.some(q => up(s, q) && hero(s, q).at === id)) ?? by[0] ?? null; }
/** Heroes who can take a step this morning. The sun has to be bright, and only one hero rises. */
export const risers = (s: BState): HeroId[] => s.phase === 'dawn' && (s.sun === 'bright' || s.sun === 'blazing') && !s.dawn?.rose ? s.crew.filter(k => !hero(s, k).lost && hero(s, k).rank < RANK.steps) : [];
export const taskDone = (t: Task) => t.have >= t.need;
export const tasksOn = (s: BState, ring: number) => s.tasks.filter(t => t.ring === ring);
/** What the crew has gained by finishing every task on a ring. */
export const strength = (s: BState) => ([1, 2] as Ring[]).filter(r => tasksOn(s, r).length && tasksOn(s, r).every(taskDone)).length * BOARD.tasks.strength;
/** The farthest ring a hero may walk to. */
export const floor = (s: BState) => Math.min(s.edge, s.open);
export interface Danger { level: 'ready' | 'dangerous' | 'deadly'; /** This or more beats an enemy there. */ roll: number; wounds: number; /** How many hits the weakest hero can take. */ hits: number; weakest: HeroId; light: boolean }
/** How a ring would treat this crew right now. It uses the real odds, so the warning is never a bluff. */
export function danger(s: BState, ring: number): Danger {
  const live = s.crew.filter(k => up(s, k));
  const best = Math.max(0, ...live.map(k => own(s, k))), roll = Math.max(1, fightNeeds(s, ring) - best), wounds = BOARD.strikes[ring], weakest = [...live].sort((a, b) => hero(s, a).hp - hero(s, b).hp)[0] ?? s.crew[0], hits = Math.max(1, Math.ceil(hero(s, weakest).hp / wounds)), light = ring <= lit(s) || live.some(k => hero(s, k).gift === 'A3') || live.reduce((n, k) => n + hero(s, k).gems, 0) >= law(s).light;
  const score = Math.max(0, 7 - roll) / 6 * hits - (light ? 0 : .5); return { level: score >= 2 ? 'ready' : score >= 1 ? 'dangerous' : 'deadly', roll, wounds, hits, weakest, light };
}
export const stride = (h: BHero) => h.back ? BOARD.burden : BOARD.stride;
export const seaNeeds = (s: BState) => Math.max(1, law(s).darkAt - s.round);
/** The rolls that matter at this place: this or less wakes an enemy, this or more finds gems. */
export const oddsAt = (s: BState, id: string, k?: HeroId) => { const kind = s.kinds[id] ?? 'plain', x = BOARD.site[kind], gift = k && hero(s, k).gift, left = s.gems[ringOf(id)] ?? 0, finds = ringOf(id) + x.extra + (gift === 'V2' ? GIFT.find : 0), wakes = kind === 'plain' ? law(s).plain : x.enemy; return { relic: s.relicDeck.length ? law(s).relic[ringOf(id) - 2] ?? 7 : 7, enemy: Math.max(0, wakes - sizeOf(s).hush - (gift === 'A3' ? GIFT.hush : 0) - (k && watcher(s, k, id) ? BOARD.team.watch : 0)), gems: x.gems, finds: left < 0 ? finds : Math.min(left, finds) }; };
/** A walk within this round: the places on the way, and what it costs. Nobody walks past an enemy. */
export function route(s: BState, k: HeroId, to: string): { path: string[]; cost: number } | null {
  const h = hero(s, k), path = to === h.at ? null : pathTo(h.at, to, id => enemyAt(s, id) || id === MARKET, id => ringOf(id) <= floor(s), stride(h));
  return path ? { path, cost: Math.ceil(path.length / stride(h)) } : null;
}
/** An awake enemy stands on the short way, so this walk goes round it. */
export function blocked(s: BState, k: HeroId, to: string): boolean { if (!s.awake.length) return false; const h = hero(s, k), r = route(s, k, to), free = pathTo(h.at, to, id => id === MARKET, id => ringOf(id) <= floor(s), stride(h)); return !!free && (!r || r.path.length > free.length); }
/** An unfinished task that a search here could move on. */
const sought = (s: BState, id: string) => s.tasks.some(t => t.ring === ringOf(id) && !taskDone(t) && (t.id === 'key' ? t.at.includes(id) : t.id === 'search' && !s.searched.includes(id)));
export const searchable = (s: BState, id: string) => id !== MARKET && ringOf(id) <= floor(s) && ((s.gems[ringOf(id)] !== 0 && !s.empty.includes(id)) || sought(s, id));
/** A great lamp that this place still needs lit. */
export const lampHere = (s: BState, id: string) => s.tasks.some(t => t.id === 'lamp' && !taskDone(t) && t.at[0] === id);
/** Heroes who would be left to the dark if this one goes home. Nobody is lost inside the light. */
export const strands = (s: BState, k: HeroId): HeroId[] => s.crew.some(q => q !== k && up(s, q)) ? [] : s.crew.filter(q => q !== k && down(s, q) && hero(s, k).back !== q && ringOf(hero(s, q).at) > lit(s));
export function goal(s: BState) {
  const here = s.crew.map(k => hero(s, k)).filter(h => !h.lost), sun = Math.max(0, sunNeeds(s) - s.fed), debts = here.reduce((n, h) => n + h.debt, 0);
  return { sun, debts, need: sun + debts, have: here.reduce((n, h) => n + h.gems, 0) + Math.min(debts, here.reduce((n, h) => n + load(h), 0)) };
}
/** The most the crew could still bring home: what they hold, and what is left in the rings the dark has not taken. Ring 3 never runs out. */
export const possible = (s: BState) => s.edge === 3 ? Infinity : goal(s).have + [1, 2].reduce((n, r) => n + (r <= s.edge ? s.gems[r] : 0), 0);
/** Who an enemy hits: whoever stands guard, or the healthiest hero beside it. */
const struck = (s: BState, id: string, hp: (k: HeroId) => number) => s.crew.filter(k => up(s, k) && hero(s, k).at === id && hp(k) > 0).sort((a, b) => +hero(s, b).guard - +hero(s, a).guard || hp(b) - hp(a))[0] as HeroId | undefined;
/** What that hit costs, before Ansel's gift. */
const blow = (s: BState, k: HeroId, id: string) => Math.max(0, BOARD.strikes[ringOf(id)] - (hero(s, k).guard ? guards(k) : 0));
/** Where an awake enemy goes when the round ends, if anyone is close. */
function hunt(s: BState, id: string, taken: string[], hp: (k: HeroId) => number): { to: string; path: string[]; hero: HeroId } | null {
  const prey = s.crew.filter(k => up(s, k) && hp(k) > 0 && ringOf(hero(s, k).at) === ringOf(id)).map(k => ({ k, path: pathTo(id, hero(s, k).at, undefined, x => ringOf(x) === ringOf(id)) })).filter(x => x.path && x.path.length <= BOARD.hunts && x.path.length > 0).sort((a, b) => a.path!.length - b.path!.length)[0];
  if (!prey) return null; let n = Math.min(law(s).pace, prey.path!.length); while (n && taken.includes(prey.path![n - 1])) n--; return n ? { to: prey.path![n - 1], path: prey.path!.slice(0, n), hero: prey.k } : null;
}
export type BComing = { type: 'strike'; hero: HeroId; spot: string; wounds: number } | { type: 'hunt'; from: string; to: string; path: string[]; hero: HeroId } | { type: 'light'; hero: HeroId; ring: number; free: boolean; cost: number } | { type: 'dark'; heroes: HeroId[]; ring: number };
/** Who lights the way for heroes on an unlit ring: Ansel's lantern, or gems from whoever holds the most. */
function lightFrom(s: BState, here: HeroId[]): { hero: HeroId; free: boolean; cost: number } | null {
  const lamp = here.find(k => hero(s, k).gift === 'A3'), cost = law(s).light, rich = [...here].sort((a, b) => hero(s, b).gems - hero(s, a).gems)[0];
  return lamp ? { hero: lamp, free: true, cost: 0 } : here.reduce((n, k) => n + hero(s, k).gems, 0) >= cost ? { hero: rich, free: false, cost } : null;
}
/** Everything certain to happen if the round ends now. Only the dark coming in is left to the dice. */
export function coming(s: BState): BComing[] {
  const out: BComing[] = [], hp = Object.fromEntries(s.crew.map(k => [k, hero(s, k).hp])) as Record<HeroId, number>, safe = Object.fromEntries(s.crew.map(k => [k, hero(s, k).shield])) as Record<HeroId, number>, now = [...s.awake], stands = new Set(s.crew.filter(k => hero(s, k).stand)), fall = (k: HeroId) => { if (hp[k] <= 0 && stands.delete(k)) hp[k] = hero(s, k).max; };
  for (const spot of s.awake) { const k = struck(s, spot, q => hp[q]); if (k) { const hit = blow(s, k, spot), wounds = safe[k] ? 0 : hit; if (hit && safe[k]) safe[k]--; hp[k] -= wounds; fall(k); out.push({ type: 'strike', hero: k, spot, wounds }); } else { const h = hunt(s, spot, now, q => hp[q]); if (h) { now[now.indexOf(spot)] = h.to; out.push({ type: 'hunt', from: spot, ...h }); } } }
  for (const ring of [1, 2, 3]) { if (ring <= lit(s)) continue; const here = s.crew.filter(k => up(s, k) && hp[k] > 0 && ringOf(hero(s, k).at) === ring); if (!here.length) continue; const pay = lightFrom(s, here); out.push(pay ? { type: 'light', ring, ...pay } : { type: 'dark', heroes: here.filter(k => !safe[k]), ring }); }
  return out;
}
/** An enemy already awake close to here. Noise brings that one, never a second. */
export const trail = (s: BState, at: string) => s.awake.map(id => ({ id, n: roam(id, at)?.length ?? 99 })).filter(x => x.n <= BOARD.hunts).sort((a, b) => a.n - b.n)[0]?.id;
const near = (s: BState, k: HeroId) => k !== 'B' && up(s, 'B') && know(s, k, 'B') && steps(hero(s, k).at, hero(s, 'B').at) <= 1;
/** Selling your past costs you Forget Me. The first step on the path finds it again. */
export const canSlip = (s: BState) => { const h = s.heroes.L; return !!h && h.forgetMe > 0 && (!forgot(h) || h.rank > 0); };
/** Alone, the Bearer breathes for themself. */
const canBreathe = (s: BState, k: HeroId) => !s.breathUsed && (near(s, k) || (k === 'B' && alone(s) && !forgot(hero(s, 'B'))));
const canTakePain = (s: BState, k: HeroId) => { const h = hero(s, k); return k !== 'B' && s.crew.includes('B') && up(s, 'B') && know(s, k, 'B') && !h.lost && !h.home && h.at !== MARKET && steps(h.at, hero(s, 'B').at) <= 1 && h.hp < h.max; };

export function legal(s: BState): BAction[] {
  const a: BAction[] = [];
  if (s.phase === 'bargain') {
    for (const k of s.crew) if (!hero(s, k).god) for (const god of GODS) if (!s.crew.some(q => hero(s, q).god === god)) { if (law(s).years) a.push({ type: 'buy', hero: k, god, pay: 'year' }); if (alone(s) && !forgot(hero(s, k))) a.push({ type: 'buy', hero: k, god, pay: 'past' }); for (const q of s.crew) if (q !== k && know(s, k, q)) a.push({ type: 'buy', hero: k, god, pay: 'memory', forget: q }); }
    a.push({ type: 'setOut' });
  } else if (s.phase === 'dive') {
    for (const k of s.crew) {
      const h = hero(s, k), foe = enemyAt(s, h.at); if (!up(s, k)) continue;
      if (k === 'L' && foe && canSlip(s)) a.push({ type: 'forgetMe', hero: k });
      if (!h.actions) continue;
      if (k === 'B' && h.kindness && !h.back && kindTo(s)) a.push({ type: 'kindness', hero: k });
      if (foe) { a.push({ type: 'fight', hero: k }); if (k === 'B' && h.relics.includes('G') && !s.gloveUsed && h.max - h.hp >= 2) a.push({ type: 'glove', hero: k }); }
      else if (!h.back && searchable(s, h.at)) a.push({ type: 'search', hero: k });
      if (!foe && !h.back && h.gems && lampHere(s, h.at)) a.push({ type: 'light', hero: k });
      if (!foe && !h.back && h.hp < h.max && s.rests.includes(h.at)) a.push({ type: 'rest', hero: k });
      if (!h.back && h.at !== MARKET) for (const q of s.crew) if (q !== k && down(s, q) && hero(s, q).at === h.at && know(s, k, q) && !s.crew.some(c => hero(s, c).back === q)) a.push({ type: 'lift', hero: k, friend: q });
      for (const spot of callable(s, k)) a.push({ type: 'call', hero: k, spot });
      if (foe && !h.guard && !h.back && helpers(s, k).length) a.push({ type: 'guard', hero: k });
      for (const to of reach(h.at, h.actions * stride(h), id => enemyAt(s, id) || id === MARKET, id => ringOf(id) <= floor(s))) a.push({ type: 'walk', hero: k, to });
    }
    for (const k of s.crew) for (const q of partners(s, k)) { for (let n = 1; n <= givable(s, q, k); n++) a.push({ type: 'give', hero: q, to: k, gems: n }); for (const relic of hero(s, q).relics) if (load(hero(s, k)) + RELIC[relic].size <= RULES.capacity) a.push({ type: 'pass', hero: q, to: k, relic }); }
    a.push({ type: 'endRound' });
  } else if (s.phase === 'fight' && s.fight) {
    const k = s.fight.hero; if (canBreathe(s, k)) a.push({ type: 'sharedBreath' }); if (k === 'R' && hero(s, k).gems && !forgot(hero(s, k))) a.push({ type: 'neverFull' }); a.push({ type: 'takeWounds' });
  } else if (s.phase === 'page') { for (const k of s.crew) if (hero(s, k).sold.length && !hero(s, k).lost) a.push({ type: 'restore', hero: k }); }
  else if (s.phase === 'pain') { for (const k of s.crew) if (canTakePain(s, k)) for (const wounds of [1, 2] as const) if (hero(s, k).max - hero(s, k).hp >= wounds) a.push({ type: 'takePain', from: k, wounds }); a.push({ type: 'skipPain' }); }
  else if (s.phase === 'choose' && s.choosing) {
    const c = s.choosing, owing = s.crew.filter(k => !hero(s, k).lost && hero(s, k).debt > 0);
    if (c.pool) a.push({ type: 'burn' }); if (c.pool || c.credit) for (const k of owing) a.push({ type: 'pay', hero: k }); if (owing.length) for (const relic of c.relics) a.push({ type: 'sell', relic });
    a.push({ type: 'resetChoice' }, { type: 'finish' });
  }
  else if (s.phase === 'dawn') { for (const k of risers(s)) a.push({ type: 'rise', hero: k }); a.push({ type: 'nextNight' }); }
  return a;
}
const same = (a: BAction, b: BAction) => { if (a.type !== b.type) return false; const x = a as Record<string, unknown>, y = b as Record<string, unknown>; return Object.keys(x).length === Object.keys(y).length && Object.keys(x).every(k => x[k] === y[k]); };

export function play(old: BState, action: BAction): { state: BState; events: BEvent[] } {
  if (!legal(old).some(a => same(a, action))) throw new Error('Not allowed now: ' + JSON.stringify(action));
  const s = structuredClone(old), e: BEvent[] = [], H = s.heroes as Record<HeroId, BHero>, crew = s.crew, rules = law(s);
  const free = (k: HeroId) => { for (const q of crew) if (H[q].back === k) H[q].back = null; };
  const collapse = (k: HeroId) => { const h = H[k]; if (h.hp) return; if (h.stand) { h.stand = false; h.hp = h.max; e.push({ type: 'stood', hero: k }); return; } h.back = null; e.push({ type: 'fell', hero: k }); };
  const hurt = (k: HeroId, n: number, cause: 'fight' | 'strike' | 'dark' | 'sea') => { const h = H[k]; if (n <= 0 || h.hp <= 0) return; if (h.shield) { h.shield--; e.push({ type: 'blocked', hero: k }); return; } h.hp = Math.max(0, h.hp - n); e.push({ type: 'wound', hero: k, count: n, cause }); collapse(k); };
  const heal = (k: HeroId, n: number) => { const h = H[k], was = h.hp; h.hp = Math.min(h.max, h.hp + n); if (h.hp > was) e.push({ type: 'healed', hero: k, count: h.hp - was }); };
  const take = (k: HeroId, n: number) => { const h = H[k], ring = ringOf(h.at), left = s.gems[ring]; if (!left) { e.push({ type: 'gems', hero: k, count: 0, reason: 'none-left' }); return 0; } const t = Math.min(n, carry(s, k) - h.gems, left < 0 ? n : left); if (t <= 0) { e.push({ type: 'gems', hero: k, count: 0, reason: 'hands-full' }); return 0; } h.gems += t; if (left > 0) s.gems[ring] -= t; e.push({ type: 'gems', hero: k, count: t, reason: 'found' }); return t; };
  const lose = (k: HeroId) => { Object.assign(H[k], { lost: true, gems: 0, relics: [], hp: 0, back: null }); free(k); e.push({ type: 'lost', hero: k }); };
  const look = () => { const fresh = crew.filter(k => up(s, k)).flatMap(k => [H[k].at, ...NEXT[H[k].at]]).filter((id, i, all) => id !== MARKET && !s.seen.includes(id) && all.indexOf(id) === i); if (fresh.length) { s.seen.push(...fresh); e.push({ type: 'seen', spots: fresh }); } };
  /** Moves a task on, opens the gate when enough are done, and makes everyone stronger when all are. */
  const did = (id: TaskId, k: HeroId, spot = H[k].at) => {
    const ring = ringOf(spot), t = s.tasks.find(x => x.id === id && x.ring === ring); if (!t || taskDone(t)) return; const before = strength(s); t.have++; e.push({ type: 'task', task: { ...t, at: [...t.at] }, hero: k });
    if (s.open === ring && tasksOn(s, ring).filter(taskDone).length >= BOARD.tasks.open) { s.open = (ring + 1) as Ring; e.push({ type: 'opened', ring: s.open }); } if (strength(s) > before) e.push({ type: 'stronger', ring });
  };
  const endEbb = () => {
    /* whoever fell inside the light is found in the morning, but not what they were carrying */
    for (const k of crew) { const h = H[k]; if (h.lost || h.home || h.hp > 0 || h.at === MARKET || crew.some(q => H[q].back === k && up(s, q))) continue; const dropped = h.gems + h.relics.length > 0; h.gems = 0; h.relics = []; e.push({ type: 'found', hero: k, dropped }); }
    for (const k of crew) if (!H[k].lost) Object.assign(H[k], { home: true, at: MARKET, back: null });
    const pool = crew.reduce((n, k) => n + H[k].gems, 0), relics = crew.flatMap(k => H[k].relics); s.phase = 'choose'; s.fed = 0; s.awake = [];
    s.choosing = { pool, credit: 0, relics, sold: [], start: { pool, relics: [...relics], debt: Object.fromEntries(crew.map(k => [k, H[k].debt])) } }; e.push({ type: 'ebbEnds', gems: pool });
  };
  const abandon = () => { e.push({ type: 'abandoned' }); for (const k of crew) if (!H[k].home && !H[k].lost && ringOf(H[k].at) > lit(s)) lose(k); endEbb(); };
  /** The gods collect, and then there is another night, or there isn't. */
  const dawn = () => {
    const c = s.choosing!, d = s.dawn = { toll: [], taken: [], rose: null } as NonNullable<BState['dawn']>; for (const k of crew) if (H[k].lent) { H[k].lent = false; H[k].max++; } s.sun = tomorrow(s); e.push({ type: 'dawns', sun: s.sun });
    for (const k of crew) { const h = H[k]; h.relics = h.relics.filter(r => c.relics.includes(r)); if (h.lost || !h.debt) continue; h.max--; h.hp = Math.min(h.hp, h.max); if (h.debt >= LONG.takenAt || h.max < 1) { d.taken.push(k); h.lost = true; e.push({ type: 'taken', hero: k }); } else { d.toll.push(k); e.push({ type: 'toll', hero: k }); } }
    s.phase = s.sun === 'out' || s.night >= BOARD.nights || crew.every(k => H[k].lost) ? 'end' : 'dawn'; if (s.phase === 'end') e.push({ type: 'finished' });
  };
  /** Everyone has slept. The gates inside the light are still open, and the ruins have shifted. */
  const nextNight = () => {
    s.gone.push(...crew.filter(k => H[k].lost)); s.crew = crew.filter(k => !H[k].lost); s.night++; s.omen = s.omens.shift() ?? null; const now = sizeOf(s), reach_ = lit(s), bent = law(s);
    Object.assign(s, { phase: 'bargain', round: 1, fed: 0, dawn: null, choosing: null, fight: null, edge: 3, rises: 0, gems: [0, now.gems[1] + bent.gems[0], now.gems[2] + bent.gems[1], -1], breathUsed: false, gloveUsed: false, awake: [], off: [], searched: [], empty: [], open: Math.max(1, Math.min(s.open, reach_)) });
    for (const k of s.crew) { const h = H[k]; Object.assign(h, { hp: h.max, at: MARKET, gems: 0, debt: h.debt + bent.debt, actions: now.actions, ...FRESH, back: null, home: false }); if (k === 'R' && h.rank > 0) h.devour = RANK.devour; if (k === 'R' && h.rank > 1) h.shield = RANK.swallow; if (k === 'B' && h.rank > 0) h.kindness = RANK.kindness; if (k === 'L' && h.rank > 0) h.forgetMe = RANK.forgetMe; }
    lay(s); e.push({ type: 'night', night: s.night, omen: s.omen });
  };
  /** An enemy is off balance: the next friend to fight it hits harder. */
  const trip = (at: string, by: HeroId) => { if (!alone(s)) s.off = [...s.off.filter(o => o.at !== at), { at, by }]; };
  /** An awake enemy comes straight to a hero. */
  const come = (from: string, k: HeroId, type: 'called' | 'drawn') => { const to = H[k].at, path = roam(from, to)!; s.awake[s.awake.indexOf(from)] = to; s.off = s.off.filter(o => o.at !== from); e.push({ type, hero: k, from, to, path }); };
  const settle = () => { if (crew.every(k => H[k].home || H[k].lost)) endEbb(); else if (!crew.some(k => up(s, k))) abandon(); };
  const arrive = (k: HeroId) => { H[k].home = true; e.push({ type: 'home', hero: k }); };
  const rollFight = () => { const f = s.fight!, h = H[f.hero], value = d6(s), plus = bonus(s, f.hero), need = fightNeeds(s, ringOf(h.at)); e.push({ type: 'roll', why: 'fight', value, bonus: plus, need, hero: f.hero }); if (value + plus >= need) return win(false); e.push({ type: 'fightLost', hero: f.hero }); s.phase = 'fight'; if (legal(s).length === 1) lost(); };
  const win = (ate: boolean) => { const k = s.fight!.hero, h = H[k]; s.awake = s.awake.filter(x => x !== h.at); s.off = s.off.filter(o => o.at !== h.at); s.fight = null; s.phase = 'dive'; e.push({ type: 'fightWon', hero: k, ate }); take(k, prize(s, k)); did('beat', k); if (h.gift === 'V3') heal(k, GIFT.heals); if (k === 'R') { if (h.devour < (h.rank ? RANK.devourMax : RULES.devourMax)) { h.devour++; e.push({ type: 'devoured', hero: k }); } if (h.relics.includes('S')) heal(k, 1); } settle(); };
  const lost = () => { const f = s.fight!; trip(H[f.hero].at, f.hero); s.fight = null; s.phase = 'dive'; hurt(f.target, RULES.fightWounds[ringOf(H[f.hero].at)], 'fight'); settle(); };
  const endRound = () => {
    s.phase = 'dive';
    for (const spot of [...s.awake]) { const k = struck(s, spot, q => H[q].hp); if (k) { const n = blow(s, k, spot); e.push({ type: 'strikes', hero: k, spot }); if (H[k].guard) e.push({ type: 'guarded', hero: k, off: BOARD.strikes[ringOf(spot)] - n }); hurt(k, n, 'strike'); } else { const h = hunt(s, spot, s.awake, q => H[q].hp); if (h) { s.awake[s.awake.indexOf(spot)] = h.to; e.push({ type: 'hunts', from: spot, ...h }); } } }
    for (const ring of [1, 2, 3] as Ring[]) { const here = crew.filter(k => up(s, k) && ringOf(H[k].at) === ring); if (!here.length || ring <= lit(s)) continue; const pay = lightFrom(s, here); if (pay) { for (let i = 0; i < pay.cost; i++) H[[...here].sort((a, b) => H[b].gems - H[a].gems)[0]].gems--; e.push({ type: 'light', ring, ...pay }); } else { e.push({ type: 'dark', ring }); for (const k of here) hurt(k, BOARD.dark, 'dark'); } }
    const value = d6(s); e.push({ type: 'roll', why: 'sea', value, bonus: s.round, need: rules.darkAt, hero: null });
    if (value + s.round >= rules.darkAt && s.edge <= lit(s)) { s.rises++; e.push({ type: 'lightHolds', ring: s.edge, last: s.rises >= BOARD.rises }); }
    else if (value + s.round >= rules.darkAt) {
      s.rises++; const ring = s.edge; e.push({ type: 'seaRises', ring }); s.awake = s.awake.filter(x => ringOf(x) !== ring);
      for (const k of crew) { const h = H[k]; if (h.lost || h.home || ringOf(h.at) !== ring) continue; const held = crew.some(q => H[q].back === k && up(s, q)); if (h.hp <= 0 && !held) { lose(k); continue; } if (h.mask && h.hp > 0) { h.mask = false; h.at = MARKET; const f = h.back; arrive(k); e.push({ type: 'maskWake', hero: k }); if (f) { H[f].at = MARKET; arrive(f); } continue; }
        const dropped = h.gems > 0 || h.relics.length > 0; h.gems = 0; h.relics = []; h.at = inward(h.at); e.push({ type: 'swept', hero: k, to: h.at, dropped }); if (h.hp > 0) hurt(k, RULES.seaWounds, 'sea'); if (h.at === MARKET) arrive(k); }
      s.edge = (ring - 1) as Ring; look();
    } else e.push({ type: 'seaWaits' });
    const waiting = crew.every(k => H[k].home || H[k].lost || H[k].at === MARKET); if (!s.edge || s.rises >= BOARD.rises || crew.every(k => H[k].home || H[k].lost) || (waiting && s.round > 2)) return endEbb(); if (!crew.some(k => up(s, k))) return abandon();
    s.round++; s.off = []; s.breathUsed = s.gloveUsed = false; for (const k of crew) { H[k].guard = false; H[k].actions = up(s, k) ? actionsOf(s, k) : 0; H[k].reread = H[k].gift === 'I2'; } e.push({ type: 'round', round: s.round });
  };
  switch (action.type) {
    case 'buy': { const k = action.hero, h = H[k], price = action.pay === 'memory' ? action.forget : action.pay; h.god = action.god; const gift = h.gift = offer(s, action.god); h.sold.push(price); if (gift === 'A') h.shield += RULES.anselHits; if (gift === 'I') h.mask = true; if (gift === 'A2') h.stand = true; if (gift === 'I2') h.reread = true; h.actions = actionsOf(s, k); if (price === 'year') { h.lent = shares(s, k); if (h.lent) h.sold.pop(); h.max--; h.hp = h.max; } e.push({ type: 'bought', hero: k, god: action.god, gift, pay: price }); break; }
    case 'setOut': s.phase = 'dive'; e.push({ type: 'setOut' }); break;
    case 'walk': { const k = action.hero, h = H[k], r = route(s, k, action.to)!, fled = enemyAt(s, h.at); h.actions -= r.cost; h.guard = false; h.at = action.to; if (h.back) H[h.back].at = action.to; e.push({ type: 'walked', hero: k, path: r.path, fled, friend: h.back }); if (action.to === MARKET) { const f = h.back; arrive(k); if (f) arrive(f); h.back = null; } look(); settle(); break; }
    case 'search': {
      const k = action.hero, h = H[k], at = h.at, odds = oddsAt(s, at, k), first = !s.searched.includes(at), dry = !s.gems[ringOf(at)] || s.empty.includes(at); h.actions--; if (first) s.searched.push(at);
      const after = () => { if (first) did('search', k, at); const key = s.tasks.find(t => t.id === 'key' && t.at.includes(at) && !taskDone(t)); if (key) { if (s.keys.includes(at)) did('key', k, at); else key.at = key.at.filter(x => x !== at); } };
      if (dry) { e.push({ type: 'nothing', hero: k }); after(); break; }
      const roll = () => { const v = d6(s); e.push({ type: 'roll', why: 'search', value: v, bonus: 0, need: 0, hero: k, found: v <= odds.enemy ? 'enemy' : v < odds.gems ? 'nothing' : 'glow' }); return v; };
      let value = roll(); if (h.reread && value < odds.gems) { h.reread = false; e.push({ type: 'reread', hero: k }); value = roll(); } const relic = s.relicDeck[s.relicDeck.length - 1] as RelicId | undefined;
      if (value <= odds.enemy) { const same = trail(s, at); if (same) come(same, k, 'drawn'); else { s.awake.push(at); e.push({ type: 'enemy', hero: k, spot: at }); } } else if (value < odds.gems) e.push({ type: 'nothing', hero: k });
      else if (value >= odds.relic && relic && load(h) + RELIC[relic].size <= RULES.capacity) { s.empty.push(at); s.relicDeck.pop(); h.relics.push(relic); e.push({ type: 'relic', hero: k, relic }); if (relic !== 'P' && RELIC[relic].match !== k) heal(k, 1); if (relic === 'P' && k === 'L' && crew.some(q => H[q].sold.length && !H[q].lost)) s.phase = 'page'; }
      else if (take(k, odds.finds)) s.empty.push(at);
      after(); break;
    }
    case 'fight': H[action.hero].actions--; s.fight = { hero: action.hero, target: action.hero }; rollFight(); break;
    case 'sharedBreath': s.breathUsed = true; s.fight!.target = 'B'; rollFight(); break;
    case 'neverFull': H.R.gems--; win(true); break;
    case 'takeWounds': lost(); break;
    case 'forgetMe': H.L.forgetMe--; s.awake = s.awake.filter(x => x !== H.L.at); e.push({ type: 'slipped', hero: 'L', how: 'forgetMe', spot: H.L.at }); if (H.L.rank) take('L', prize(s, 'L')); break;
    case 'glove': s.gloveUsed = true; H.B.actions--; s.awake = s.awake.filter(x => x !== H.B.at); e.push({ type: 'slipped', hero: 'B', how: 'glove', spot: H.B.at }); heal('B', 2); break;
    case 'kindness': { const spot = kindTo(s)!; H.B.kindness--; H.B.actions--; s.awake = s.awake.filter(x => x !== spot); e.push({ type: 'slipped', hero: 'B', how: 'kindness', spot }); take('B', prize(s, 'B')); did('beat', 'B', spot); break; }
    case 'lift': H[action.hero].actions--; H[action.hero].back = action.friend; e.push({ type: 'lifted', hero: action.hero, friend: action.friend }); break;
    case 'light': { const h = H[action.hero]; h.actions--; h.gems -= BOARD.tasks.gem; e.push({ type: 'lit', hero: action.hero, spot: h.at }); did('lamp', action.hero); break; }
    case 'rest': { const h = H[action.hero]; h.actions--; s.rests = s.rests.filter(x => x !== h.at); e.push({ type: 'rested', hero: action.hero }); heal(action.hero, BOARD.rest); break; }
    case 'call': H[action.hero].actions--; come(action.spot, action.hero, 'called'); trip(H[action.hero].at, action.hero); break;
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
    case 'resetChoice': { const c = s.choosing!; Object.assign(c, { pool: c.start.pool, credit: 0, relics: [...c.start.relics], sold: [] }); s.fed = 0; for (const k of crew) H[k].debt = c.start.debt[k]!; break; }
    case 'finish': dawn(); break;
    case 'rise': { const h = H[action.hero]; h.rank++; s.dawn!.rose = action.hero; if (action.hero === 'B' && h.rank === 2) h.max += RANK.health; e.push({ type: 'rose', hero: action.hero, rank: h.rank }); break; }
    case 'nextNight': nextNight(); break;
  }
  s.off = s.off.filter(o => s.awake.includes(o.at)); return { state: s, events: e };
}
/** How it stands. `won` is all three marks after the last night. `lives` is a city that still has a sun, and someone to carry gems to it. */
export function result(s: BState) {
  const all = [...s.gone, ...s.crew], lost = all.filter(k => hero(s, k).lost), owing = s.crew.filter(k => !hero(s, k).lost && hero(s, k).debt > 0), lives = s.sun !== 'out' && lost.length < all.length, sun = s.sun === 'bright' || s.sun === 'blazing', home = !lost.length, debts = !owing.length && !lost.length, through = lives && s.night >= BOARD.nights;
  return { lost, owing, sun, home, debts, lives, through, marks: through ? [sun, home, debts].filter(Boolean).length : 0, won: through && sun && home && debts };
}
/** Opens a game saved by an earlier version: one night before the sun had stages, three nights without omens, or a crew that could not work together yet. */
export function mend(old: unknown): BState | null {
  let s = old as (Omit<BState, 'version'> & { version: number }) | null; if (!s || s.phase === 'end' || (s.version === 2 && s.phase === 'choose')) return null; if (s.version === 5) return s as BState; if (![2, 3, 4].includes(s.version)) return null;
  const was = s.version; if (was === 2) s = { ...s, night: 1, sun: 'dimming', fed: 0, gone: [], dawn: null, rises: 3 - s.edge }; const n = { ...structuredClone(s), version: 5, off: [] } as BState; if (was < 4) Object.assign(n, { omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] } });
  for (const k of [...n.gone, ...n.crew]) n.heroes[k] = Object.assign({ ...FRESH, rank: 0 }, n.heroes[k], was < 4 ? { gift: n.heroes[k]!.god } : {}); if (was < 4) { if (n.dawn) n.dawn.rose = null; fate(n); n.omens = n.omens.slice(n.night - 1); } return n;
}
