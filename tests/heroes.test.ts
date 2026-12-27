import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, CHAPTER, POWER, RANK, bonus, carry, coming, fits, foeNeeds, foretold, goal, helpers, hero, legal, led, newBoard, oddsAt, play, relicAt, route, shoveTo, swornTo, tasksOn, taskDone, tolls, waysFor, waysOf, type BAction, type BEvent, type BState } from '../src/engine/board.ts';
import { MARKET, NEXT, WAYS, WAY_IDS, steps } from '../src/engine/board-map.ts';
import { HEROES, LONG, RELIC, RELIC_IDS, RULES } from '../src/engine/rules.ts';
import type { HeroId, RelicId } from '../src/engine/types.ts';
import { HERO, RANKS, RELICS, TEAM } from '../src/content/text.ts';
import { TABLE } from '../src/content/finds.ts';
import { POWER as LOST } from '../src/content/board-text.ts';
import { playHeroes } from './heroes-plan.ts';

const out = (crew: HeroId[], change: (s: BState) => void = () => {}, seed = 7) => { const s = newBoard(seed, crew); s.chapter!.finds!.hid = {}; const t = play(s, { type: 'setOut' }).state; t.awake = []; change(t); return t; };
const put = (s: BState, k: HeroId, at: string, more = {}) => Object.assign(hero(s, k), { at }, more);
const acts = (s: BState, type: string, k?: HeroId) => legal(s).filter(a => a.type === type && !('bet' in a) && (!k || ('hero' in a && a.hero === k))), bets = (s: BState) => legal(s).filter(a => 'bet' in a);
const until = (s: BState, a: BAction, yes: (r: { state: BState; events: BEvent[] }) => boolean) => { for (let i = 1; i < 900; i++) { const r = play({ ...structuredClone(s), seed: i * 7919 } as BState, a); if (yes(r)) return r; } throw new Error('never happened'); };
const had = (type: string) => (r: { events: BEvent[] }) => r.events.some(e => e.type === type), end: BAction = { type: 'endRound' };
const night = (s: BState) => { s = structuredClone(s); s.phase = 'dawn'; s.sun = 'bright'; s.dawn = { rose: null, toll: [], taken: [] }; return play(s, { type: 'nextNight' }).state; };
/** A morning with these debts, and nothing paid. */
const morning = (s: BState, debts: Partial<Record<HeroId, number>>) => { s = structuredClone(s); for (const k of s.crew) Object.assign(hero(s, k), { home: true, at: MARKET, debt: debts[k] ?? 0 }); s.phase = 'choose'; s.fed = 9; s.choosing = { pool: 0, credit: 0, relics: [], sold: [], start: { pool: 0, relics: [], debt: {} } }; return play(s, { type: 'finish' }); };

test('all nine heroes and relics have everything they need to be shown', () => {
  assert.equal(HEROES.length, 9); assert.equal(RELIC_IDS.length, 9); assert.deepEqual([...new Set(RELIC_IDS.map(r => RELIC[r].match))].sort(), [...HEROES].sort());
  for (const k of HEROES) { assert.ok(HERO[k].powers.length); assert.equal(RANKS[k].length, LONG.ranks); assert.ok(TEAM[k].text && LOST[k]); } for (const r of RELIC_IDS) { assert.ok(RELICS[r].match && RELICS[r].other && TABLE[r].shut); assert.ok(RELIC[r].size <= RULES.capacity); }
});

/* the Prism */
test('nobody beside the Prism needs light, and everyone else still does', () => {
  const s = out(['P', 'B', 'R'], s => { s.sun = 'out'; put(s, 'P', '1:4', { gems: 0 }); put(s, 'B', NEXT['1:4'].find(x => x.startsWith('1:'))!, { gems: 0 }); put(s, 'R', '1:7', { gems: 0, hp: 5 }); }); const dark = coming(s).find(x => x.type === 'dark'); assert.ok(dark?.type === 'dark'); assert.deepEqual(dark.heroes, ['R']);
  put(s, 'R', '1:4'); assert.ok(!coming(s).some(x => x.type === 'dark')); assert.ok(coming(s).some(x => x.type === 'light' && x.free)); const r = play(s, end).state; for (const k of s.crew) assert.equal(hero(r, k).hp, hero(s, k).hp);
});
test('the Prism sees what a search will find, and it comes true', () => {
  for (let seed = 1; seed < 30; seed++) { const s = out(['P', 'B'], s => { put(s, 'P', '1:14'); put(s, 'B', '1:4'); s.kinds['1:14'] = 'plain'; s.gems[1] = 20; }, seed); const a = play(s, { type: 'peek', hero: 'P', spot: '1:14' }).state, told = foretold(a, '1:14', 'P'); assert.ok(told); assert.equal(hero(a, 'P').actions, hero(s, 'P').actions); assert.equal(acts(a, 'peek').length, 0); const r = play(a, { type: 'search', hero: 'P' }); assert.equal(told, r.events.some(e => e.type === 'enemy' || e.type === 'stirs') ? 'enemy' : r.events.some(e => e.type === 'gems') ? 'gems' : 'nothing'); }
});
test('the Prism finds a weak spot, for everyone, until the round ends', () => {
  const s = out(['P', 'B'], s => { put(s, 'P', '1:14'); put(s, 'B', '1:16', { actions: 0 }); s.awake = ['1:16']; }), was = foeNeeds(s, '1:16'), a = play(s, { type: 'crack', hero: 'P', spot: '1:16' }).state; assert.equal(foeNeeds(a, '1:16'), was - POWER.crack); const b = play(a, end).state; assert.ok(!b.weak?.length); assert.equal(hero(b, 'P').looks, 1);
  hero(s, 'P').rank = 2; assert.equal(foeNeeds(play(s, { type: 'crack', hero: 'P', spot: '1:16' }).state, '1:16'), was - RANK.crack); assert.equal(hero(play(s, end).state, 'P').looks, RANK.looks);
});
test('the Prism keeps watch better than anyone', () => { const w = (k: HeroId) => { const s = out([k, 'B'], s => { put(s, k, '1:14'); put(s, 'B', '1:16'); s.kinds['1:16'] = 'risky'; }); return oddsAt(s, '1:16', 'B').enemy; }; assert.equal(w('P'), w('R') - 1); });

/* the Warden */
test('the Warden shuts an enemy out, and it follows nobody that round', () => {
  const s = out(['W', 'B'], s => { put(s, 'W', '1:14'); put(s, 'B', '1:16'); s.awake = ['1:12']; }); assert.ok(coming(s).some(x => x.type === 'hunt' && x.from === '1:12')); const a = play(s, { type: 'shut', hero: 'W', spot: '1:12' }).state; assert.ok(!coming(a).some(x => x.type === 'hunt')); const b = play(a, end).state; assert.ok(b.awake.includes('1:12')); assert.equal(b.held?.length, 0); assert.equal(hero(b, 'W').shuts, 1);
});
test('the Warden pushes back what has just woken, and keeps what it was', () => {
  const s = out(['W', 'B'], s => { put(s, 'W', '1:16', { actions: 3 }); put(s, 'B', '1:16'); s.awake = ['1:16']; s.woke = ['1:16']; s.still = { '1:16': { kind: 'turned', took: 0 } }; s.marked = null; }), to = shoveTo(s, '1:16')!; assert.ok(NEXT['1:16'].includes(to)); const a = play(s, { type: 'shove', hero: 'W', spot: '1:16' }).state; assert.deepEqual(a.awake, [to]); assert.equal(a.still![to].kind, 'turned'); assert.ok(!a.still!['1:16']); assert.ok(a.off.some(o => o.at === to)); assert.equal(hero(a, 'W').actions, 3); assert.equal(acts(a, 'shove').length, 0);
  s.woke = []; assert.equal(acts(s, 'shove').length, 0); hero(s, 'W').rank = 1; assert.equal(acts(s, 'shove').length, 1); hero(s, 'W').sold.push('past'); assert.equal(acts(s, 'shove').length, 0);
});
test('no enemy follows a Warden of Rank 7', () => { const s = out(['W'], s => { put(s, 'W', '1:16'); s.awake = ['1:12']; }); assert.ok(coming(s).some(x => x.type === 'hunt')); hero(s, 'W').rank = 2; assert.ok(!coming(s).some(x => x.type === 'hunt')); });

test('an enemy that is shut out can’t hit either, and a boss can be shut out once a night', () => { const s = out(['W'], s => { put(s, 'W', '1:14', { hp: 5 }); s.awake = ['1:14']; }); assert.ok(coming(s).some(x => x.type === 'strike')); const r = play(play(s, { type: 'shut', hero: 'W', spot: '1:14' }).state, end).state; assert.equal(hero(r, 'W').hp, 5); assert.ok(coming(r).some(x => x.type === 'strike')); const b = out(['W'], s => { s.chapter!.found = true; put(s, 'W', CHAPTER.gate, { hp: 5 }); }); assert.ok(coming(b).some(x => x.type === 'strike')); assert.equal(acts(b, 'shut').length, 1); const c = play(play(b, acts(b, 'shut')[0]).state, end).state; assert.equal(hero(c, 'W').hp, 5); assert.equal(hero(c, 'W').shuts, 1); assert.equal(acts(c, 'shut').length, 0); assert.ok(!hero(night(c), 'W').barred); });

/* the Gambit */
test('the Gambit goes farther, and through shortcuts nobody has opened', () => {
  const s = out(['D', 'B']); assert.deepEqual([...waysFor(s, 'D')], WAY_IDS); assert.deepEqual([...waysFor(s, 'B')], []); put(s, 'D', WAYS.canal.near); put(s, 'B', WAYS.canal.near); assert.equal(route(s, 'D', WAYS.canal.far)!.path.length, 1); assert.ok(route(s, 'B', WAYS.canal.far)!.path.length > 1); assert.deepEqual(waysOf(play(s, { type: 'walk', hero: 'D', to: WAYS.canal.far }).state), []);
  for (const k of s.crew) put(s, k, '1:14', { actions: 1 }); const far = (k: HeroId) => acts(s, 'walk', k).length; assert.ok(far('D') > far('B'));
});
test('a bet pays 2 more gems, or wakes something', () => {
  const s = out(['D'], s => { put(s, 'D', '1:14', { gems: 0 }); s.kinds['1:14'] = 'plain'; s.gems[1] = 30; }), o = oddsAt(s, '1:14', 'D'), bet = { type: 'search', hero: 'D', bet: true } as const; assert.equal(bets(s).length, 1);
  const won = until(s, bet, r => r.events.some(e => e.type === 'gems')); assert.equal(hero(won.state, 'D').gems, o.finds + POWER.bet.gems); for (let i = 1; i < 60; i++) { const r = play({ ...structuredClone(s), seed: i * 31 }, bet), v = r.events.find(e => e.type === 'roll'); assert.ok(v?.type === 'roll'); assert.equal(v.value >= o.gems, r.events.some(e => e.type === 'gems' && e.count > 0)); if (v.value < o.gems) assert.ok(r.state.awake.includes('1:14')); assert.equal(bets(r.state).length, 0); }
});
test('a bet on a fight pays more, or hurts more', () => {
  const s = out(['D'], s => { put(s, 'D', '1:14', { gems: 0, hp: 5 }); s.awake = ['1:14']; s.gems[1] = 30; }), bet = { type: 'fight', hero: 'D', bet: true } as const, plain = until(s, { type: 'fight', hero: 'D' }, had('fightWon')), won = until(s, bet, had('fightWon')); assert.equal(hero(won.state, 'D').gems, hero(plain.state, 'D').gems + POWER.bet.gems);
  let lost = until(s, bet, had('fightLost')); if (lost.state.phase === 'fight') lost = play(lost.state, { type: 'takeWounds' }); assert.equal(hero(lost.state, 'D').hp, 5 - RULES.fightWounds[1] - POWER.bet.hurt);
  Object.assign(hero(s, 'D'), { rank: 1, streak: 1 }); const again = until(s, bet, had('streak')); assert.equal(again.events.filter(e => e.type === 'roll').length, 2); hero(s, 'D').rank = 2; assert.equal(bonus(s, 'D'), RANK.bold);
});
test('the Gambit trades from one place away', () => { const s = out(['D', 'B', 'R'], s => { put(s, 'D', '1:14', { gems: 2 }); put(s, 'B', '1:16', { gems: 1 }); put(s, 'R', '1:4', { gems: 1 }); }); assert.ok(acts(s, 'give', 'D').some(a => a.type === 'give' && a.to === 'B')); assert.ok(acts(s, 'give', 'B').some(a => a.type === 'give' && a.to === 'D')); assert.ok(!acts(s, 'give').some(a => a.type === 'give' && (a.to === 'R' || a.hero === 'R'))); });

/* the Surety */
test('the Surety and their friend owe together', () => {
  const s = out(['U', 'B', 'R']); assert.equal(swornTo(s), null); const t = play(s, { type: 'bond', hero: 'U', friend: 'B' }).state; assert.equal(swornTo(t), 'B'); assert.equal(acts(t, 'bond').length, 0);
  const r = morning(t, { U: 3, B: 3, R: 1 }).state; assert.deepEqual(r.dawn!.taken, []); assert.equal(r.dawn!.toll.filter(k => k !== 'R').length, 1); assert.ok(r.dawn!.toll.includes('R'));
  const both = LONG.takenAt; hero(t, 'U').debt = both; hero(t, 'B').debt = both - 1; assert.equal(tolls(t).taken.length, 0); hero(t, 'B').debt = both; assert.deepEqual(tolls(t).taken.sort(), ['B', 'U']);
});
test('with one friend there is nothing to choose, and alone the first debt is free', () => {
  const s = out(['U', 'B']); assert.equal(swornTo(s), 'B'); assert.equal(acts(s, 'bond').length, 0); const one = out(['U']); assert.equal(swornTo(one), 'U'); const r = morning(one, { U: 1 }); assert.deepEqual(r.state.dawn!.toll, []); assert.equal(hero(r.state, 'U').debt, 1); assert.deepEqual(morning(one, { U: 2 }).state.dawn!.toll, ['U']);
});
test('whatever hits the friend is easier to beat in the next round only', () => {
  const s = out(['U', 'B'], s => { put(s, 'U', '1:4'); put(s, 'B', '1:14', { hp: 5 }); s.awake = ['1:14']; }), was = foeNeeds(s, '1:14'), a = play(s, end).state; assert.equal(foeNeeds(a, '1:14'), was - POWER.bounce); a.awake = []; a.awake.push('1:14'); hero(a, 'B').shield = 9; hero(a, 'B').guard = false; const b = play({ ...a, awake: ['1:14'], calm: 'Q' as HeroId }, end).state; assert.equal(foeNeeds(b, '1:14'), was);
});
test('a marked enemy pays whoever beats it, and follows its mark', () => {
  const s = out(['U', 'B'], s => { put(s, 'U', '1:16', { debt: 2 }); put(s, 'B', '1:14', { gems: 0, debt: 2, devour: 9, hp: 3 }); s.awake = ['1:14']; s.gems[1] = 30; }), plain = play(s, { type: 'fight', hero: 'B' }).state, a = play(s, { type: 'mark', hero: 'U', spot: '1:14' }).state; assert.equal(acts(a, 'mark').length, 0); const r = play(a, { type: 'fight', hero: 'B' }).state; assert.equal(hero(r, 'B').gems, hero(plain, 'B').gems + 1); assert.equal(hero(r, 'B').debt, 1); assert.equal(hero(r, 'B').hp, hero(plain, 'B').hp + 1); assert.equal(r.marked, null);
  hero(s, 'U').rank = 2; const n = night(s); assert.equal(hero(n, 'U').debt, 2); assert.equal(hero(n, 'B').debt, 3); assert.equal(hero(n, 'U').marks, RANK.marks);
});

/* the Lull */
test('the Lull keeps an action, and so does a friend beside them', () => {
  const s = out(['Q', 'B', 'R'], s => { put(s, 'Q', '1:14', { actions: 2 }); put(s, 'B', '1:14', { actions: 1 }); put(s, 'R', '1:4', { actions: 1 }); }), a = play(s, end).state, n = BOARD.size[3].actions; assert.deepEqual([hero(a, 'Q').actions, hero(a, 'B').actions, hero(a, 'R').actions], [n + 1, n + 1, n]); hero(s, 'Q').rank = 1; assert.equal(hero(play(s, end).state, 'Q').actions, n + 2); hero(s, 'Q').actions = 0; assert.equal(hero(play(s, end).state, 'Q').actions, n);
});
test('when the Lull holds still, nothing moves', () => {
  const s = out(['Q', 'B'], s => { put(s, 'Q', '1:14', { hp: 5 }); put(s, 'B', '1:4', { hp: 5, gems: 3 }); s.awake = ['1:14', '1:12']; s.sun = 'out'; s.edge = 1; s.round = 30; }), a = play(s, { type: 'calm', hero: 'Q' }).state; assert.deepEqual(coming(a), []); assert.equal(acts(a, 'calm').length, 0); const r = play(a, end), b = r.state; assert.equal(b.phase, 'dive'); assert.deepEqual(b.awake, a.awake); assert.equal(hero(b, 'Q').hp, 5); assert.equal(hero(b, 'B').gems, 3); assert.equal(b.edge, 1); assert.equal(b.rises, a.rises); assert.ok(!r.events.some(e => e.type === 'roll')); assert.equal(b.round, 31); assert.ok(!b.calm); assert.equal(acts(b, 'calm').length, 0); hero(s, 'Q').rank = 2; assert.equal(hero(night(s), 'Q').calms, RANK.calms);
});

/* the Heir */
test('friends beside the Heir hit harder, and the Heir does when alone', () => {
  const s = out(['H', 'B', 'R'], s => { for (const k of s.crew) put(s, k, '1:14'); s.awake = ['1:14']; }); assert.equal(led(s, 'B'), POWER.tall); assert.equal(bonus(s, 'B'), 2 * BOARD.help + POWER.tall); assert.equal(bonus(s, 'H'), 2 * BOARD.help); hero(s, 'H').rank = 2; assert.equal(bonus(s, 'B'), 2 * BOARD.help + RANK.tall); put(s, 'H', '1:4'); assert.equal(bonus(s, 'B'), BOARD.help); assert.equal(bonus(out(['H'], s => { put(s, 'H', '1:14'); s.awake = ['1:14']; }), 'H'), POWER.tall);
});
test('the Heir finishes any small job at once, for one action', () => {
  const met = new Set<string>(); for (let seed = 1; seed < 80; seed++) { const s = out(['H', 'B'], () => {}, seed); for (const t of tasksOn(s, 1)) { const u = structuredClone(s); put(u, 'H', t.id === 'beat' ? '1:0' : t.at[0], { gems: 0, hp: 3 }); const a = legal(u).find(x => x.type === 'claim' && x.job === t.id); assert.ok(a, t.id); met.add(t.id); const r = play(u, a).state, done = tasksOn(r, 1).find(x => x.id === t.id)!; assert.ok(taskDone(done), t.id); assert.equal(hero(r, 'H').actions, hero(u, 'H').actions - 1); assert.equal(hero(r, 'H').claims, 0); assert.ok(!hero(r, 'H').leads); if (t.id === 'choose') assert.ok(!r.chapter!.alone?.length); if (t.id === 'rescue') assert.equal(goal(r).have, goal(u).have + CHAPTER.rescue); play(r, end); } }
  assert.deepEqual([...met].sort(), ['beat', 'choose', 'errand', 'lamp', 'rescue', 'trail']);
});
test('the Heir carries more, and is not slowed by a friend', () => { const s = out(['H', 'B']), was = carry(s, 'H'); hero(s, 'H').rank = 1; assert.equal(carry(s, 'H'), was + RANK.carry); put(s, 'B', '1:14', { hp: 0 }); put(s, 'H', '1:14'); const a = play(s, { type: 'lift', hero: 'H', friend: 'B' }).state; assert.ok(acts(a, 'walk', 'H').some(x => x.type === 'walk' && route(a, 'H', x.to)!.path.length === BOARD.stride)); });

/* relics */
const holding = (k: HeroId, r: RelicId, crew: HeroId[] = [k], change: (s: BState) => void = () => {}) => { const s = newBoard(7, crew); s.chapter!.finds!.hid = {}; hero(s, k).relics = [r]; const t = play(s, { type: 'setOut' }).state; t.awake = []; change(t); return t; };
test('the Cold Lens shows places near the city', () => { assert.equal(Object.keys(holding('P', 'E').shown!).length, 3); assert.equal(Object.keys(holding('R', 'E').shown!).length, 1); assert.ok(Object.keys(holding('P', 'E').shown!).every(id => steps(MARKET, id) <= 4)); });
test('the Master Key opens every shortcut, for the crew if the Warden has it', () => { assert.equal(waysFor(holding('W', 'K', ['W', 'B']), 'B').length, 3); const s = holding('R', 'K', ['R', 'B']); assert.equal(waysFor(s, 'R').length, 3); assert.equal(waysFor(s, 'B').length, 0); });
test('the Six-Sided Bone turns a 1 into a 6, once a night', () => {
  for (const k of ['D', 'R'] as HeroId[]) { const s = holding(k, 'B', [k], s => { put(s, k, '1:14', { debt: 1 }); s.kinds['1:14'] = 'risky'; }), r = until(s, { type: 'search', hero: k }, had('bone')), v = r.events.find(e => e.type === 'roll'); assert.ok(v?.type === 'roll' && v.value === 6); assert.equal(hero(r.state, k).debt, k === 'D' ? 1 : 2); assert.ok(hero(r.state, k).boned); assert.ok(!hero(night(r.state), k).boned); }
  const s = holding('R', 'B', ['R'], s => { put(s, 'R', '1:14', { debt: LONG.takenAt - 1 }); }), r = until(s, { type: 'search', hero: 'R' }, had('bone')); assert.equal(hero(r.state, 'R').debt, LONG.takenAt - 1, 'never the debt that gets them taken');
});
test('the Split Tally pays a debt every morning, if it is owed one', () => {
  const home = (k: HeroId, gems: number) => { let s = holding(k, 'T', [k], s => { put(s, k, MARKET, { home: true, gems, debt: 2 }); s.rises = 2; s.edge = 1; s.round = 40; }); for (let i = 0; i < 60 && s.phase === 'dive'; i++) s = play(s, end).state; return s; }; assert.equal(home('U', 0).choosing!.credit, 1); assert.equal(home('R', 0).choosing!.credit, 0); assert.equal(home('R', 3).choosing!.credit, 1); const s = home('U', 0), a = play(s, { type: 'pay', hero: 'U' }).state; assert.equal(hero(a, 'U').debt, 1); assert.equal(play(a, { type: 'resetChoice' }).state.choosing!.credit, 1);
});
test('the Stopped Watch takes back a failed search, and a failed fight for the Lull', () => {
  for (const k of ['Q', 'R'] as HeroId[]) { const s = holding(k, 'W', [k], s => { put(s, k, '1:14', { gems: 0, actions: 4 }); s.kinds['1:14'] = 'risky'; s.gems[1] = 20; }); const r = until(s, { type: 'search', hero: k }, had('rewound')); assert.equal(r.events.filter(e => e.type === 'roll').length, 2); s.awake = ['1:14']; let saw = false; for (let i = 1; i < 60; i++) saw ||= had('rewound')(play({ ...structuredClone(s), seed: i * 7919 }, { type: 'fight', hero: k })); assert.equal(saw, k === 'Q'); }
});
test('the Plumb-Crown makes every relic the Heir carries their own', () => {
  const s = holding('H', 'C', ['H']); hero(s, 'H').relics.push('W'); assert.ok(fits(s, 'H', 'W')); assert.ok(!fits(holding('R', 'C'), 'R', 'W')); assert.equal(bonus(s, 'H'), POWER.tall + 1); hero(s, 'H').fought = true; assert.equal(bonus(s, 'H'), POWER.tall); assert.equal(bonus(holding('R', 'C'), 'R'), 1);
});
test('a relic is taken from its table, and goes back when its hero falls', () => {
  const s = out(['B'], s => { s.chapter!.finds!.hid = { K: '1:20' }; put(s, 'B', '1:20'); }); assert.equal(relicAt(s, '1:20'), 'K'); const a = play(s, { type: 'take', hero: 'B' }).state; assert.deepEqual(hero(a, 'B').relics, ['K']); assert.equal(relicAt(a, '1:20'), null); Object.assign(hero(a, 'B'), { hp: 1, at: '1:0' }); a.awake = ['1:0']; const r = play(a, end); assert.ok(r.events.some(e => e.type === 'relicBack' && e.relic === 'K')); assert.ok(r.state.chapter!.finds!.hid.K); assert.deepEqual(hero(r.state, 'B').relics, []);
});
test('no relic is ever in two places', () => { for (let i = 1; i < 12; i++) { const s = newBoard(i, HEROES.slice(i % 7, i % 7 + 3)); const all = [...Object.keys(s.chapter!.finds!.hid), ...s.relicDeck, ...s.crew.flatMap(k => hero(s, k).relics)]; assert.equal(new Set(all).size, all.length); assert.equal(all.length, 9); } });

test('selling the past costs each hero their second power', () => { for (const [k, type] of [['P', 'peek'], ['Q', 'calm'], ['H', 'claim']] as [HeroId, string][]) { const s = out([k], s => { put(s, k, k === 'H' ? '1:0' : '1:14'); s.tasks = [{ id: 'beat', ring: 1, need: 1, have: 0, at: [] }]; }); assert.ok(acts(s, type).length, k); hero(s, k).sold.push('past'); assert.equal(acts(s, type).length, 0, k); } });
test('whole games with every hero always finish', () => { const crews: HeroId[][] = [...HEROES.map(k => [k]), ['P', 'W'], ['D', 'U'], ['Q', 'H'], ['P', 'D', 'Q'], ['W', 'U', 'H'], ['R', 'U', 'H'], ['L', 'W', 'D']]; for (const [i, crew] of crews.entries()) for (const bets of ['wise', 'always'] as const) playHeroes(i + 3, crew, { spoon: 'keep', people: 'wise', ways: 'wise', jobs: 'near' }, { bets }); });
void helpers;
