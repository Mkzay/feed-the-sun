import { FIRST_HEROES as HEROES, GODS, LAW, LONG, OMENS, RELIC, RULES, SITE, SITES, STOCK, type Law } from './rules.ts';
import type { Action, Depth, Event, GiftId, FirstGod as GodId, Hero, FirstHero as HeroId, Mode, OmenId, FirstRelic as RelicId, Result, State } from './types.ts';

/** Seeded dice: the same seed and choices always replay the same game. Needed for saves, bug reports and, later, online play. */
function random(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const d6 = (s: { seed: number }) => 1 + Math.floor(random(s) * 6);
export function shuffle<T>(s: { seed: number }, list: T[]): T[] { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random(s) * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }

export function newGame(seed: number, mode: Mode = 'one'): State {
  const hero = (): Hero => ({ hp: RULES.health, max: RULES.health, at: 0, gems: 0, relics: [], debt: RULES.debt, actions: RULES.actions, enemy: false, god: null, gift: null, sold: [], shield: 0, swallow: 0, mask: false, stand: false, reread: false, devour: 0, forgetMe: RULES.forgetMe, kindness: 0, home: false, lost: false, rank: 0 });
  const s: State = { version: 1, mode, night: 1, seed: seed | 0, phase: 'bargain', round: 1, sun: RULES.startSun, edge: 3, gems: [...RULES.terraceGems], relicDeck: ['S', 'G', 'P'], bargainIndex: 0, left: false, breathUsed: false, gloveUsed: false, fight: null, choosing: null, dawn: null, heroes: { R: hero(), B: hero(), L: hero() }, searched: [], empty: [], sites: SITES.map(x => [...x]), omen: null, omens: [], offers: { V: ['V'], A: ['A'], I: ['I'] }, tally: { fed: 0, paid: 0 } };
  shuffle(s, s.relicDeck);
  if (mode === 'three') { s.omens = shuffle(s, Object.keys(OMENS) as OmenId[]).slice(0, LONG.nights - 1); for (const g of GODS) s.offers[g] = [STOCK[g][0], ...shuffle(s, STOCK[g].slice(1))]; }
  return s;
}

/* questions about the state */
/** Tonight's numbers: the usual ones, bent by the omen. */
export const law = (s: State): Law => s.omen ? { ...LAW, ...OMENS[s.omen] } : LAW;
export const burnsTonight = (s: State) => RULES.sunBurns + law(s).extraBurn;
export const siteRules = (s: State, depth: number, site: number) => { const kind = s.sites[depth]?.[site] ?? 'plain'; return kind === 'plain' ? { ...SITE.plain, enemy: law(s).plainEnemy } : SITE[kind]; };
export const offer = (s: State, g: GodId): GiftId => s.offers[g][s.night - 1] ?? s.offers[g][0];
export const active = (s: State, k: HeroId) => { const h = s.heroes[k]; return h.hp > 0 && !h.lost && !h.home; };
export const forgets = (h: Hero) => h.sold.filter((x): x is HeroId => x !== 'year');
export const friends = (s: State, a: HeroId, b: HeroId) => !s.heroes[a].sold.includes(b) && !s.heroes[b].sold.includes(a);
export const capacityUsed = (h: Hero) => h.relics.reduce((n, r) => n + RELIC[r].size, 0);
export const carries = (h: Hero) => RULES.carry + (h.gift === 'V2' ? LONG.extraCarry : 0);
/** The debt a gift adds tonight, on top of its price. */
export const debtAsked = (s: State) => s.mode === 'three' && s.night >= LONG.nights ? LONG.lastDebt : 0;
/** Fallen heroes who would be left to the sea if these heroes went home now. One who is dragged home is safe. */
export const strands = (s: State, going: HeroId[], dragged?: HeroId): HeroId[] => HEROES.some(k => active(s, k) && !going.includes(k)) ? [] : HEROES.filter(k => k !== dragged && !going.includes(k) && !s.heroes[k].home && !s.heroes[k].lost);
export const actionsOf = (h: Hero) => RULES.actions + (h.gift === 'I3' ? 1 : 0);
export const devourLimit = (h: Hero) => h.rank >= 1 ? LONG.devourMax : RULES.devourMax;
/** What a hero adds to a fight roll. Risen twice, the Lacuna also borrows the Ravener's. */
export const fightBonus = (s: State, k: HeroId): number => { const h = s.heroes[k]; return (h.gift === 'V' ? RULES.vessaBonus : 0) + h.devour + (k === 'L' && h.rank >= 2 ? LONG.borrowed + (s.heroes.R.lost ? 0 : s.heroes.R.devour) : 0); };
export const winGems = (s: State, h: Hero) => law(s).fightGems + (h.gift === 'V3' ? LONG.extraWinGems : 0);
/** What a find is worth here. */
export const findGems = (s: State, h: Hero, site: number) => h.at + siteRules(s, h.at, site).extra + (h.gift === 'V2' ? LONG.extraFind : 0);
export const armour = (h: Hero) => h.shield + h.swallow;
export const gemsLeft = (s: State, d: Depth) => s.gems[d] !== 0;
export const seaNeeds = (s: State) => Math.max(1, law(s).seaRisesAt - s.round);
/** How many of `n` gems this hero could really take here: hands fill up and terraces run dry. */
export const takeable = (s: State, h: Hero, n: number) => Math.max(0, Math.min(n, carries(h) - h.gems, s.gems[h.at] < 0 ? n : s.gems[h.at]));
/** What the crew must bring home, and how much of it they are holding. Relics count towards debts only. */
export function goal(s: State) {
  const here = HEROES.map(k => s.heroes[k]).filter(h => !h.lost), sun = Math.max(0, RULES.sunNeeds - s.sun + burnsTonight(s)), debts = here.reduce((n, h) => n + h.debt, 0);
  return { sun, debts, need: sun + debts, have: here.reduce((n, h) => n + h.gems, 0) + Math.min(debts, here.reduce((n, h) => n + capacityUsed(h), 0)) };
}
const lampHere = (s: State, here: HeroId[]) => here.find(k => s.heroes[k].gift === 'A3');
const depthsInTheDark = (s: State) => ([1, 2, 3] as Depth[]).filter(d => d >= law(s).lightFrom);
export type Coming = { type: 'strike'; hero: HeroId; depth: Depth; wounds: number; by: 'shield' | 'swallow' } | { type: 'light'; hero: HeroId; depth: Depth; free: boolean } | { type: 'dark'; heroes: HeroId[]; safe: HeroId[]; depth: Depth; wounds: number };
/** Everything that is certain to happen if the round ends now, so the screen can warn first. Only the sea is left to the dice. */
export function coming(s: State): Coming[] {
  const out: Coming[] = [], each = (f: (h: Hero) => number) => Object.fromEntries(HEROES.map(k => [k, f(s.heroes[k])])) as Record<HeroId, number>, left = each(h => h.hp), safe = each(armour), strikes = law(s).strikeWounds;
  for (const k of HEROES) { const h = s.heroes[k]; if (!active(s, k) || !h.enemy || !strikes[h.at]) continue; const wounds = safe[k] ? 0 : strikes[h.at]; if (safe[k]) safe[k]--; left[k] -= wounds; if (left[k] <= 0 && h.stand) left[k] = h.max; out.push({ type: 'strike', hero: k, depth: h.at, wounds, by: h.shield ? 'shield' : 'swallow' }); }
  for (const depth of depthsInTheDark(s)) { const here = HEROES.filter(k => active(s, k) && left[k] > 0 && s.heroes[k].at === depth); if (!here.length) continue; const lamp = lampHere(s, here), payer = lamp ?? here.filter(k => s.heroes[k].gems > 0).sort((a, b) => s.heroes[b].gems - s.heroes[a].gems)[0]; out.push(payer ? { type: 'light', hero: payer, depth, free: !!lamp } : { type: 'dark', heroes: here.filter(k => !safe[k]), safe: here.filter(k => safe[k]), depth, wounds: RULES.darkWounds }); }
  return out;
}
const canTakePain = (s: State, k: HeroId) => { const h = s.heroes[k], b = s.heroes.B; return k !== 'B' && !h.lost && !h.home && h.at === b.at && h.at > 0 && h.hp < h.max && friends(s, k, 'B'); };
/** Gems the crew will burn for light on the way home, if everyone starts climbing now. */
export function lightHome(s: State) { const deep = new Set<number>(), lit = new Set<number>(); for (const k of HEROES) { const h = s.heroes[k], d = h.at - h.actions; if (active(s, k) && d >= law(s).lightFrom) (h.gift === 'A3' ? lit : deep).add(d); } return [...deep].filter(d => !lit.has(d)).length; }
export const placeEmpty = (s: State, depth: number, site: number) => RULES.placePaysOnce && s.empty.includes(depth + ':' + site);
export const anyPlaceLeft = (s: State, depth: Depth) => gemsLeft(s, depth) && [0, 1, 2, 3, 4].some(i => !placeEmpty(s, depth, i));
export const canSearch = (s: State, h: Hero) => h.at > 0 && !h.enemy && anyPlaceLeft(s, h.at) && (h.gems < carries(h) || (h.at === 3 && s.relicDeck.length > 0));
export const canRise = (s: State, k: HeroId) => !s.heroes[k].lost && s.heroes[k].rank < LONG.ranks;

/** Every legal action right now. Screens only ever offer what is in this list. */
export function legal(s: State): Action[] {
  const a: Action[] = [];
  if (s.phase === 'bargain') {
    const k = HEROES[s.bargainIndex];
    for (const god of GODS) if (!HEROES.some(q => s.heroes[q].god === god)) {
      if (law(s).years && s.heroes[k].max > 1) a.push({ type: 'buy', god, pay: 'year' });
      /* a memory that is already gone is worth nothing, and the gods don't buy the dead */
      for (const q of HEROES) if (q !== k && !s.heroes[q].lost && friends(s, k, q)) a.push({ type: 'buy', god, pay: 'memory', forget: q });
    }
    a.push({ type: 'walkPast' });
  } else if (s.phase === 'dive') {
    for (const k of HEROES) {
      const h = s.heroes[k];
      if (active(s, k) && h.enemy && k === 'L' && h.forgetMe && h.actions >= RULES.forgetMeCost) a.push({ type: 'forgetMe', hero: k });
      if (h.enemy && canBeKind(s, k)) a.push({ type: 'kindness', hero: k });
      if (!active(s, k) || !h.actions) continue;
      if (h.enemy) {
        a.push({ type: 'fight', hero: k });
        if (k === 'B' && h.relics.includes('G') && !s.gloveUsed && h.max - h.hp >= 2) a.push({ type: 'glove', hero: k });
      } else if (canSearch(s, h)) for (let site = 0; site < 5; site++) if (!placeEmpty(s, h.at, site)) a.push({ type: 'search', hero: k, site });
      if (h.at < s.edge) a.push({ type: 'move', hero: k, to: (h.at + 1) as Depth });
      if (h.at > 0) a.push({ type: 'move', hero: k, to: (h.at - 1) as Depth });
      if (h.actions >= RULES.actions && h.at > 0) for (const q of HEROES) {
        const f = s.heroes[q];
        if (q !== k && f.hp <= 0 && !f.lost && !f.home && f.at === h.at && friends(s, k, q)) a.push({ type: 'drag', hero: k, friend: q });
      }
    }
    a.push({ type: 'endRound' });
  } else if (s.phase === 'fight' && s.fight) {
    const { hero } = s.fight, h = s.heroes[hero];
    if (canShareBreath(s, hero)) a.push({ type: 'sharedBreath' });
    if (hero === 'R' && h.gems > 0) a.push({ type: 'neverFull' });
    a.push({ type: 'takeWounds' });
  } else if (s.phase === 'page') {
    for (const k of HEROES) if (s.heroes[k].sold.length && !s.heroes[k].lost) a.push({ type: 'restore', hero: k });
  } else if (s.phase === 'pain') {
    for (const k of HEROES) if (canTakePain(s, k)) for (const wounds of [1, 2] as const) if (s.heroes[k].max - s.heroes[k].hp >= wounds) a.push({ type: 'takePain', from: k, wounds });
    a.push({ type: 'skipPain' });
  } else if (s.phase === 'choose' && s.choosing) {
    const c = s.choosing, owing = HEROES.filter(k => !s.heroes[k].lost && s.heroes[k].debt > 0);
    if (c.pool) a.push({ type: 'burn' });
    if (c.pool || c.credit) for (const hero of owing) a.push({ type: 'pay', hero });
    if (owing.length) for (const relic of c.relics) a.push({ type: 'sell', relic });
    a.push({ type: 'resetChoice' }, { type: 'finish' });
  } else if (s.phase === 'dawn' && s.dawn) {
    if (s.sun >= RULES.sunNeeds && !s.dawn.rose) for (const k of HEROES) if (canRise(s, k)) a.push({ type: 'rise', hero: k });
    if (!a.length) a.push({ type: 'nightfall' });
  }
  return a;
}
const canShareBreath = (s: State, k: HeroId) => k !== 'B' && !s.breathUsed && active(s, 'B') && s.heroes.B.at === s.heroes[k].at && friends(s, k, 'B');
/** The Bearer lays an enemy to rest, their own or a crewmate's. */
const canBeKind = (s: State, k: HeroId) => active(s, 'B') && s.heroes.B.actions > 0 && s.heroes.B.kindness > 0 && !s.heroes[k].lost && s.heroes[k].hp > 0 && s.heroes.B.at === s.heroes[k].at && (k === 'B' || friends(s, k, 'B'));
const same = (a: Action, b: Action) => { const x = a as Record<string, unknown>, y = b as Record<string, unknown>; return Object.keys(x).length === Object.keys(y).length && Object.keys(x).every(k => x[k] === y[k]); };

/** Plays one action. Returns a new state and the list of things that happened. The old state is never changed. */
export function play(old: State, action: Action): { state: State; events: Event[] } {
  if (!legal(old).some(a => same(a, action))) throw new Error('Not allowed now: ' + JSON.stringify(action));
  const s = structuredClone(old), e: Event[] = [];
  const H = s.heroes, L = law(s);

  const fall = (k: HeroId) => { const h = H[k]; if (h.hp > 0) return; if (h.stand) { h.stand = false; h.hp = h.max; e.push({ type: 'stood', hero: k, hp: h.hp }); } else e.push({ type: 'fell', hero: k }); };
  const hurt = (k: HeroId, n: number, cause: 'fight' | 'dark' | 'sea') => {
    const h = H[k]; if (n <= 0 || h.hp <= 0) return;
    if (h.shield > 0) { h.shield--; e.push({ type: 'blocked', hero: k, by: 'shield' }); return; }
    if (h.swallow > 0) { h.swallow--; e.push({ type: 'blocked', hero: k, by: 'swallow' }); return; }
    h.hp = Math.max(0, h.hp - n); e.push({ type: 'wound', hero: k, count: n, cause }); fall(k);
  };
  const heal = (k: HeroId, n: number) => { const h = H[k], was = h.hp; h.hp = Math.min(h.max, h.hp + n); if (h.hp > was) e.push({ type: 'healed', hero: k, count: h.hp - was }); };
  const take = (k: HeroId, n: number) => {
    const h = H[k];
    if (h.gems >= carries(h)) { e.push({ type: 'gems', hero: k, count: 0, reason: 'hands-full' }); return; }
    if (!gemsLeft(s, h.at)) { e.push({ type: 'gems', hero: k, count: 0, reason: 'none-left' }); return; }
    const t = takeable(s, h, n);
    h.gems += t; if (s.gems[h.at] > 0) s.gems[h.at] -= t;
    e.push({ type: 'gems', hero: k, count: t, reason: 'found' });
  };
  const lose = (k: HeroId, how: 'lost' | 'taken' = 'lost') => { const h = H[k]; h.lost = true; h.gems = 0; h.relics = []; h.enemy = false; h.hp = 0; e.push({ type: how, hero: k }); };
  const endEbb = () => {
    for (const k of HEROES) if (!H[k].lost) { H[k].home = true; H[k].at = 0; H[k].enemy = false; }
    const pool = HEROES.reduce((n, k) => n + H[k].gems, 0), relics = HEROES.flatMap(k => H[k].relics);
    s.phase = 'choose'; s.sun -= burnsTonight(s);
    s.choosing = { pool, credit: 0, relics, sold: [], startPool: pool, startRelics: [...relics], startDebt: { R: H.R.debt, B: H.B.debt, L: H.L.debt }, startSun: s.sun };
    e.push({ type: 'ebbEnds', gems: pool });
  };
  const abandon = () => { e.push({ type: 'abandoned' }); for (const k of HEROES) if (!H[k].home && !H[k].lost) lose(k); endEbb(); };
  const settle = () => { if (HEROES.every(k => H[k].home || H[k].lost)) endEbb(); else if (!HEROES.some(k => active(s, k))) abandon(); };
  const nextBargain = () => { do s.bargainIndex++; while (s.bargainIndex < HEROES.length && H[HEROES[s.bargainIndex]].lost); if (s.bargainIndex >= HEROES.length) s.phase = 'dive'; };

  /** Morning, in the longer game: the gods collect, and the city lives or doesn't. */
  const dawn = () => {
    const c = s.choosing!, d = s.dawn = { toll: [], taken: [], rose: null, sun: s.sun } as NonNullable<State['dawn']>; s.tally.fed += s.sun - c.startSun; s.tally.paid += HEROES.reduce((n, k) => n + c.startDebt[k] - H[k].debt, 0);
    e.push({ type: 'dawns', sun: s.sun });
    for (const k of HEROES) { const h = H[k]; h.relics = h.relics.filter(r => c.relics.includes(r)); if (h.lost || !h.debt) continue; h.max--; h.hp = Math.min(h.hp, h.max); if (h.debt >= LONG.takenAt || h.max < 1) { d.taken.push(k); lose(k, 'taken'); } else { d.toll.push(k); e.push({ type: 'toll', hero: k }); } }
    /* a relic you kept goes to the hero it fits, if they are still here */
    for (const r of (['S', 'G', 'P'] as RelicId[])) { const has = HEROES.find(k => H[k].relics.includes(r)), right = RELIC[r].match as HeroId; if (has && has !== right && !H[right].lost && capacityUsed(H[right]) + RELIC[r].size <= RULES.capacity) { H[has].relics.splice(H[has].relics.indexOf(r), 1); H[right].relics.push(r); } }
    s.phase = s.sun <= 0 || s.night >= LONG.nights || HEROES.every(k => H[k].lost) ? 'end' : 'dawn'; if (s.phase === 'end') e.push({ type: 'finished' });
  };
  const nightfall = () => {
    s.night++; s.omen = s.omens[s.night - 2] ?? null; const now = law(s), owe = s.sun < RULES.sunNeeds ? Math.min(now.debt, LONG.dimDebt) : now.debt; s.phase = 'bargain'; s.round = 1; s.edge = 3; s.gems = [...now.terraceGems]; s.left = s.breathUsed = s.gloveUsed = false; s.fight = s.choosing = s.dawn = null; s.searched = []; s.empty = [];
    s.sites = SITES.map(x => shuffle(s, [...x])); s.relicDeck = shuffle(s, ((['S', 'G', 'P'] as RelicId[])).filter(r => !HEROES.some(k => H[k].relics.includes(r))));
    for (const k of HEROES) { const h = H[k]; if (h.lost) continue; Object.assign(h, { hp: h.max, at: 0, gems: 0, debt: h.debt + owe, actions: RULES.actions, enemy: false, god: null, gift: null, shield: 0, mask: false, stand: false, reread: false, home: false, forgetMe: RULES.forgetMe + (k === 'L' && h.rank >= 1 ? LONG.extraForget : 0), devour: k === 'R' && h.rank >= 1 ? LONG.oldAppetite : 0, swallow: k === 'R' && h.rank >= 2 ? LONG.swallow : 0, kindness: k === 'B' && h.rank >= 1 ? LONG.kindness : 0 } satisfies Partial<Hero>); }
    s.bargainIndex = HEROES.findIndex(k => !H[k].lost); e.push({ type: 'nightfall', night: s.night });
  };

  const rollFight = () => {
    const f = s.fight!, h = H[f.hero], value = d6(s), bonus = fightBonus(s, f.hero), need = RULES.fightNeeds[h.at];
    e.push({ type: 'roll', why: 'fight', value, bonus, need, hero: f.hero });
    if (value + bonus >= need) return winFight(false);
    e.push({ type: 'fightLost', hero: f.hero }); s.phase = 'fight';
    if (legal(s).length === 1) loseFight();
  };
  /** What a win gives besides gems. */
  const spoils = (k: HeroId) => { const h = H[k]; if (k === 'R') { if (h.devour < devourLimit(h)) { h.devour++; e.push({ type: 'devoured', hero: k }); } if (h.relics.includes('S')) heal(k, 1); } if (h.gift === 'V3') heal(k, LONG.winHeals); };
  const winFight = (ate: boolean) => {
    const k = s.fight!.hero, h = H[k]; h.enemy = false; s.fight = null; s.phase = 'dive';
    e.push({ type: 'fightWon', hero: k, ate }); take(k, winGems(s, h)); spoils(k);
    settle();
  };
  const loseFight = () => { const f = s.fight!; s.fight = null; s.phase = 'dive'; hurt(f.target, RULES.fightWounds[H[f.hero].at], 'fight'); settle(); };

  const finishRound = () => {
    s.phase = 'dive';
    for (const k of HEROES) if (active(s, k) && H[k].enemy && L.strikeWounds[H[k].at]) { e.push({ type: 'strikes', hero: k, depth: H[k].at }); hurt(k, L.strikeWounds[H[k].at], 'fight'); }
    for (const depth of depthsInTheDark(s)) {
      const here = HEROES.filter(k => active(s, k) && H[k].at === depth); if (!here.length) continue;
      const lamp = lampHere(s, here), payer = lamp ?? here.filter(k => H[k].gems > 0).sort((a, b) => H[b].gems - H[a].gems)[0];
      if (payer) { if (!lamp) H[payer].gems--; e.push({ type: 'light', hero: payer, depth, free: !!lamp }); }
      else { e.push({ type: 'dark', depth }); for (const k of here) hurt(k, RULES.darkWounds, 'dark'); }
    }
    const value = d6(s);
    e.push({ type: 'roll', why: 'sea', value, bonus: s.round, need: L.seaRisesAt, hero: null });
    if (value + s.round >= L.seaRisesAt) {
      const depth = s.edge; e.push({ type: 'seaRises', depth });
      for (const k of HEROES) {
        const h = H[k]; if (h.at !== depth || h.lost || h.home) continue;
        if (h.hp <= 0) { lose(k); continue; }
        h.enemy = false;
        if (h.mask) { h.mask = false; h.at = 0; h.home = true; e.push({ type: 'maskWake', hero: k }); continue; }
        const dropped = h.gems > 0 || h.relics.length > 0; h.gems = 0; h.relics = [];
        hurt(k, RULES.seaWounds, 'sea'); h.at = (h.at - 1) as Depth; if (!h.at) h.home = true;
        e.push({ type: 'swept', hero: k, to: h.at, dropped });
      }
      s.edge = (s.edge - 1) as Depth;
    } else e.push({ type: 'seaWaits' });
    const nobodyBelow = !HEROES.some(k => active(s, k) && H[k].at > 0);
    if (s.edge === 0 || HEROES.every(k => H[k].home || H[k].lost || (H[k].at === 0 && s.left && nobodyBelow && s.round > 1))) return endEbb();
    if (!HEROES.some(k => active(s, k))) return abandon();
    s.round++; s.breathUsed = s.gloveUsed = false;
    for (const k of HEROES) { H[k].actions = active(s, k) ? actionsOf(H[k]) : 0; H[k].reread = H[k].gift === 'I2'; }
    e.push({ type: 'round', round: s.round });
  };

  switch (action.type) {
    case 'buy': {
      const k = HEROES[s.bargainIndex], h = H[k], gift = offer(s, action.god), forget = action.pay === 'memory' ? action.forget : null;
      const owes = debtAsked(s); h.god = action.god; h.gift = gift; h.sold.push(forget ?? 'year'); h.debt += owes;
      if (gift === 'A') h.shield = RULES.anselHits; if (gift === 'I') h.mask = true; if (gift === 'A2') h.stand = true; if (gift === 'I2') h.reread = true; if (gift === 'I3') h.actions = actionsOf(h);
      if (action.pay === 'year') { h.max--; h.hp = Math.min(h.hp, h.max); }
      e.push({ type: 'bought', hero: k, god: action.god, gift, pay: action.pay, forget, owes }); nextBargain(); break;
    }
    case 'walkPast': e.push({ type: 'walkedPast', hero: HEROES[s.bargainIndex] }); nextBargain(); break;
    case 'move': {
      const h = H[action.hero], from = h.at, fled = h.enemy; h.enemy = false; h.at = action.to; h.actions--; s.left = true; if (!h.at) h.home = true;
      e.push({ type: 'moved', hero: action.hero, from, to: h.at, fled }); settle(); break;
    }
    case 'search': {
      const k = action.hero, h = H[k], key = h.at + ':' + action.site, site = siteRules(s, h.at, action.site); h.actions--; if (!s.searched.includes(key)) s.searched.push(key);
      const look = () => { const value = d6(s); e.push({ type: 'roll', why: 'search', value, bonus: 0, need: 0, hero: k, found: value <= site.enemy ? 'enemy' : value < site.gems ? 'nothing' : 'glow' }); return value; };
      let value = look(); if (value < site.gems && h.reread) { h.reread = false; e.push({ type: 'reread', hero: k }); value = look(); }
      const relic = s.relicDeck[s.relicDeck.length - 1] as RelicId | undefined;
      if (value <= site.enemy) { h.enemy = true; e.push({ type: 'enemy', hero: k, depth: h.at }); }
      else if (value < site.gems) e.push({ type: 'nothing', hero: k });
      else if (value >= L.relicFrom && h.at === 3 && relic && capacityUsed(h) + RELIC[relic].size <= RULES.capacity) {
        s.empty.push(key); s.relicDeck.pop(); h.relics.push(relic); e.push({ type: 'relic', hero: k, relic });
        if (relic !== 'P' && RELIC[relic].match !== k) heal(k, 1);
        if (relic === 'P' && k === 'L' && HEROES.some(q => H[q].sold.length && !H[q].lost)) s.phase = 'page';
      } else { const had = h.gems; take(k, findGems(s, h, action.site)); if (h.gems > had) s.empty.push(key); }
      break;
    }
    case 'fight': H[action.hero].actions--; s.fight = { hero: action.hero, target: action.hero }; rollFight(); break;
    case 'sharedBreath': s.breathUsed = true; s.fight!.target = 'B'; rollFight(); break;
    case 'neverFull': H.R.gems--; winFight(true); break;
    case 'takeWounds': loseFight(); break;
    case 'forgetMe': { const h = H.L; h.forgetMe--; h.enemy = false; h.actions -= RULES.forgetMeCost; e.push({ type: 'slipped', hero: 'L', how: 'forgetMe' }); if (h.rank >= 1) take('L', winGems(s, h)); break; }
    case 'glove': { const h = H.B; s.gloveUsed = true; h.enemy = false; h.actions--; e.push({ type: 'slipped', hero: 'B', how: 'glove' }); heal('B', 2); break; }
    case 'kindness': { const h = H[action.hero]; H.B.kindness--; H.B.actions--; h.enemy = false; e.push({ type: 'slipped', hero: action.hero, how: 'kindness' }); take(action.hero, winGems(s, h)); spoils(action.hero); break; }
    case 'drag': {
      const h = H[action.hero], f = H[action.friend]; h.enemy = f.enemy = false; h.at = f.at = (h.at - 1) as Depth; h.actions -= RULES.actions; if (!h.at) h.home = f.home = true;
      e.push({ type: 'dragged', hero: action.hero, friend: action.friend, to: h.at }); settle(); break;
    }
    case 'endRound': if (active(s, 'B') && HEROES.some(k => canTakePain(s, k))) s.phase = 'pain'; else finishRound(); break;
    case 'takePain': { heal(action.from, action.wounds); const b = H.B; b.hp = Math.max(0, b.hp - action.wounds); e.push({ type: 'wound', hero: 'B', count: action.wounds, cause: 'pain' }); fall('B'); finishRound(); break; }
    case 'skipPain': finishRound(); break;
    case 'restore': { const h = H[action.hero], what = h.sold.pop()!; if (what === 'year') { h.max++; if (h.hp > 0) h.hp++; } s.phase = 'dive'; e.push({ type: 'restored', hero: action.hero, what }); break; }
    case 'burn': s.choosing!.pool--; s.sun++; e.push({ type: 'burned' }); break;
    case 'pay': if (s.choosing!.credit) s.choosing!.credit--; else s.choosing!.pool--; H[action.hero].debt--; e.push({ type: 'paid', hero: action.hero }); break;
    case 'sell': { const c = s.choosing!; c.relics.splice(c.relics.indexOf(action.relic), 1); c.sold.push(action.relic); c.credit += RELIC[action.relic].size; e.push({ type: 'sold', relic: action.relic }); break; }
    case 'resetChoice': { const c = s.choosing!; Object.assign(c, { pool: c.startPool, credit: 0, relics: [...c.startRelics], sold: [] }); s.sun = c.startSun; for (const k of HEROES) H[k].debt = c.startDebt[k]; break; }
    case 'finish': if (s.mode === 'three') dawn(); else { s.phase = 'end'; e.push({ type: 'finished' }); } break;
    case 'rise': { const h = H[action.hero]; h.rank++; s.dawn!.rose = action.hero; if (action.hero === 'B' && h.rank === 2) h.max += LONG.shoulders; e.push({ type: 'rose', hero: action.hero, rank: h.rank }); break; }
    case 'nightfall': nightfall(); break;
  }
  return { state: s, events: e };
}

/** One night is won only if everything is saved. Three nights are won if the light is, and the marks say what it cost. */
export function result(s: State): Result {
  const lost = HEROES.filter(k => s.heroes[k].lost), owing = HEROES.filter(k => !s.heroes[k].lost && s.heroes[k].debt > 0);
  const home = !lost.length, sun = s.sun >= RULES.sunNeeds, debts = !owing.length && (s.mode === 'one' || !s.dawn?.taken.length), long = s.mode === 'three', through = long && s.night >= LONG.nights && lost.length < HEROES.length;
  return { home, sun, debts, won: long ? through && sun : home && sun && debts, lost, owing, marks: long && !through ? 0 : +sun + +home + +debts, nights: s.sun > 0 ? s.night : s.night - 1 };
}
