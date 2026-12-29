import test from 'node:test';
import assert from 'node:assert/strict';
import { DEALS, actionsOf, bonus, chestOf, favourCost, goal, hero, legal, mend, newBoard, play, regains, safeSun, sunNeeds, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
import { playMarket } from './market-plan.ts';
/** A morning with this many gems to share. */
function morning(gems: number, crew: HeroId[] = ['R', 'B'], chest = 0) { let s = play(newBoard(3, crew), { type: 'setOut' }).state; s.chapter!.chest!.gems = chest; hero(s, crew[0]).gems = gems; for (const k of crew) Object.assign(hero(s, k), { at: MARKET }); s.rises = 2; s.edge = 1; s.round = 20; for (let i = 0; i < 30 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state; assert.equal(s.phase, 'choose'); return s; }
const go = (s: BState, ...a: BAction[]) => a.reduce((x, y) => play(x, y).state, s), times = (n: number, a: BAction) => Array.from({ length: n }, () => a), burn = { type: 'burn' } as const, night = { type: 'nextNight' } as const, finish = { type: 'finish' } as const;
const shop = (gems: number, crew: HeroId[] = ['R', 'B']) => { const s = newBoard(3, crew); s.chapter!.chest!.gems = gems; return s; };

test('gems nobody spent go in the chest, up to the limit, and the rest are lost', () => {
  let s = go(morning(8), ...times(4, burn)); let r = play(s, finish); assert.equal(chestOf(r.state), 4); assert.deepEqual(r.events.find(e => e.type === 'stored'), { type: 'stored', count: 4, over: 0 });
  s = go(morning(8, ['R', 'B'], DEALS.chest - 2), ...times(4, burn)); r = play(s, finish); assert.equal(chestOf(r.state), DEALS.chest); assert.deepEqual(r.events.find(e => e.type === 'stored'), { type: 'stored', count: 2, over: 2 }); assert.equal(chestOf(go(r.state, night)), DEALS.chest);
});
test('gems can come back out of the chest in the morning, and starting again puts them back', () => {
  const s = morning(2, ['R', 'B'], 3), out = go(s, { type: 'fetch' }, { type: 'fetch' }); assert.equal(out.choosing!.pool, 4); assert.equal(chestOf(out), 1); const back = go(out, burn, { type: 'resetChoice' }); assert.equal(back.choosing!.pool, 2); assert.equal(chestOf(back), 3); assert.equal(back.fed, 0);
  assert.ok(!legal(morning(2)).some(a => a.type === 'fetch'), 'nothing to take from an empty chest');
});
test('gems at home count towards what the crew needs', () => { assert.equal(goal(shop(5)).have, 5); assert.equal(goal(shop(0)).have, 0); });
test('each god sells one favour a night, to anyone, for gems', () => {
  let s = shop(6); assert.equal(favourCost(s, 'A'), 3); s.chapter!.chest!.mood = 'A'; assert.equal(favourCost(s, 'A'), 2); assert.equal(favourCost(s, 'V'), 3);
  s = go(s, { type: 'favour', hero: 'B', god: 'A' }); assert.equal(chestOf(s), 4); assert.equal(hero(s, 'B').shield, 1); assert.ok(!legal(s).some(a => a.type === 'favour' && a.god === 'A')); const was = bonus(s, 'R'); s = go(s, { type: 'favour', hero: 'R', god: 'V' }); assert.equal(bonus(s, 'R'), was + 1); assert.equal(chestOf(s), 1); assert.ok(!legal(s).some(a => a.type === 'favour'), 'too few gems left');
  assert.ok(!legal(shop(0)).some(a => a.type === 'favour'), 'nothing to spend on the first night');
});
test('Ilien’s favour is one more action, in the first round only, before or after a gift', () => {
  const base = actionsOf(shop(6), 'R'); let s = go(shop(6), { type: 'favour', hero: 'R', god: 'I' }); assert.equal(hero(s, 'R').actions, base + 1); s = go(s, { type: 'buy', hero: 'R', god: 'V', pay: 'year' }, { type: 'setOut' }); assert.equal(hero(s, 'R').actions, base + 1); s = go(s, { type: 'endRound' }); assert.equal(hero(s, 'R').actions, base);
});
test('a favour lasts one night, and every god sells again the next', () => {
  let s = go(shop(3), { type: 'favour', hero: 'R', god: 'V' }); const m = morning(9); m.chapter!.chest = s.chapter!.chest; hero(m, 'R').favours = ['V']; s = go(m, ...times(4, burn), finish, night); assert.deepEqual(hero(s, 'R').favours, []); assert.deepEqual(s.chapter!.chest!.sold, []); assert.ok(s.chapter!.chest!.mood);
});
test('a full chest buys back what was sold for good: a memory from Ilien, a year from Ansel', () => {
  let s = go(shop(6), { type: 'buy', hero: 'R', god: 'V', pay: 'memory', forget: 'B' }); assert.deepEqual(regains(s, 'R'), [{ what: 'B', god: 'I' }]); s = go(s, { type: 'regain', hero: 'R', what: 'B' }); assert.deepEqual(hero(s, 'R').sold, []); assert.equal(chestOf(s), 0); assert.equal(hero(s, 'R').gift, 'V', 'tonight’s gift stays');
  let one = go(shop(6, ['L']), { type: 'buy', hero: 'L', god: 'V', pay: 'year' }); const max = hero(one, 'L').max; assert.deepEqual(regains(one, 'L'), [{ what: 'year', god: 'A' }]); one = go(one, { type: 'regain', hero: 'L', what: 'year' }); assert.equal(hero(one, 'L').max, max + 1);
  assert.deepEqual(regains(go(shop(6), { type: 'buy', hero: 'R', god: 'V', pay: 'year' }), 'R'), [], 'a shared year comes back by itself'); const poor = go(shop(5), { type: 'buy', hero: 'R', god: 'V', pay: 'memory', forget: 'B' }); assert.ok(!legal(poor).some(a => a.type === 'regain'));
});
test('a memory of somebody who is lost can’t be bought back', () => { const s = go(shop(6), { type: 'buy', hero: 'R', god: 'V', pay: 'memory', forget: 'B' }); s.crew = ['R']; s.gone = ['B']; assert.deepEqual(regains(s, 'R'), []); });
test('a bright sun gives everyone more health, until the next morning', () => {
  let s = morning(20), need = sunNeeds(s); const max = hero(s, 'R').max; for (const k of s.crew) hero(s, k).debt = 0; s = go(s, ...times(need, burn), finish, night); assert.equal(s.sun, 'bright'); for (const k of s.crew) { assert.equal(hero(s, k).hp, max + DEALS.meal); assert.equal(hero(s, k).max, max + DEALS.meal); }
  s = go(s, { type: 'setOut' }); for (const k of s.crew) hero(s, k).debt = 0; s.rises = 2; s.edge = 1; s.round = 20; for (let i = 0; i < 30 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state; s = go(s, { type: 'finish' }); assert.equal(hero(s, 'R').max, max);
  let dim = morning(20); need = safeSun(dim); for (const k of dim.crew) hero(dim, k).debt = 0; dim = go(dim, ...times(need, burn), finish, night); assert.equal(dim.sun, 'dimming'); assert.equal(hero(dim, 'R').max, max);
});
test('a game saved before there was a chest gets an empty one, and nothing else changes', () => {
  const s = newBoard(5, ['R']), old = structuredClone(s); delete old.chapter!.chest; const now = mend(old)!; assert.equal(chestOf(now), 0); assert.deepEqual(now, s); const m = morning(5); delete m.chapter!.chest; delete m.choosing!.start.chest; assert.equal(go(mend(m)!, burn, { type: 'resetChoice' }).choosing!.pool, 5);
});
test('whole games can be played with every habit, for every crew', () => { for (const crew of ['R', 'BL', 'RBL']) for (const use of [{ morning: 'sun', buy: 'never', back: false }, { morning: 'safe', buy: 'always', back: true }, { morning: 'wise', buy: 'boss', back: true }] as const) for (const seed of [1, 2]) playMarket(seed, crew.split('') as HeroId[], use); });
