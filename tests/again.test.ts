import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, canGoBack, goal, hero, legal, newBoard, play, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, NEXT } from '../src/engine/board-map.ts';
import { chapterPlan } from './chapter-plan.ts';
import type { HeroId } from '../src/engine/types.ts';
const FAR = '1:14', can = (s: BState, type: BAction['type']) => legal(s).some(a => a.type === type), go = (s: BState, a: BAction) => play(s, a).state;
/** One place out and straight home, with something in the bag and an enemy awake out there. */
function home(crew: HeroId[] = ['R'], gems = 4): BState {
  let s = go(newBoard(7, crew), { type: 'setOut' }); const out = NEXT[MARKET][0];
  for (const k of crew) { s = go(s, { type: 'walk', hero: k, to: out }); hero(s, k).gems = gems; }
  s.awake = [FAR]; s.empty.push(out); for (const k of crew) { hero(s, k).actions = 2; s = go(s, { type: 'walk', hero: k, to: MARKET }); }
  assert.equal(s.phase, 'choose'); return s;
}
test('a crew that came home can go back out into the same night', () => {
  const s = home(), pool = s.choosing!.pool, back = go(s, { type: 'backOut' });
  assert.equal(back.phase, 'dive'); assert.equal(back.night, s.night); assert.equal(back.round, s.round + BOARD.again); assert.deepEqual(back.empty, s.empty); assert.deepEqual(back.awake, [FAR]);
  assert.equal(hero(back, 'R').gems, 0); assert.equal(hero(back, 'R').hp, hero(s, 'R').hp); assert.ok(hero(back, 'R').actions > 0); assert.equal(back.trip!.pool, pool); assert.equal(goal(back).have, pool);
});
test('gems left on the table are still there, and so is what the sun already had', () => {
  let s = home(); s = go(go(s, { type: 'burn' }), { type: 'pay', hero: 'R' }); const pool = s.choosing!.pool, debt = hero(s, 'R').debt; s = go(s, { type: 'backOut' });
  s = go(s, { type: 'walk', hero: 'R', to: NEXT[MARKET][0] }); hero(s, 'R').gems = 3; hero(s, 'R').actions = 2; s = go(s, { type: 'walk', hero: 'R', to: MARKET });
  assert.equal(s.choosing!.pool, pool + 3); assert.equal(s.fed, 1); assert.equal(hero(s, 'R').debt, debt); assert.equal(go(go(s, { type: 'burn' }), { type: 'resetChoice' }).fed, 1);
});
test('it is once a night, and it counts as one night', () => {
  let s = go(home(), { type: 'backOut' }); s = go(s, { type: 'walk', hero: 'R', to: NEXT[MARKET][0] }); hero(s, 'R').actions = 2; s = go(s, { type: 'walk', hero: 'R', to: MARKET });
  assert.equal(can(s, 'backOut'), false); assert.equal(hero(s, 'R').nights, 1); s.fed = 9; s = go(s, { type: 'finish' }); assert.equal(can(s, 'backOut'), false); s = go(s, { type: 'nextNight' }); assert.equal(s.trip, null); assert.equal(s.night, 2);
});
test('the gods collect only once', () => {
  let s = home(); s.fed = 9; hero(s, 'R').debt = 3; s = go(s, { type: 'finish' }); const max = hero(s, 'R').max; assert.deepEqual(s.dawn!.toll, ['R']);
  s = go(s, { type: 'backOut' }); s = go(s, { type: 'walk', hero: 'R', to: NEXT[MARKET][0] }); hero(s, 'R').actions = 2; s = go(s, { type: 'walk', hero: 'R', to: MARKET }); s = go(s, { type: 'finish' }); assert.equal(hero(s, 'R').max, max); assert.deepEqual(s.dawn!.toll, []); assert.notEqual(s.sun, 'out');
});
test('nobody goes out once the dark has closed in, or with nobody left standing', () => {
  const s = home(); assert.ok(canGoBack(s)); assert.equal(canGoBack({ ...s, rises: BOARD.rises }), false); assert.equal(canGoBack({ ...s, edge: 0 as never }), false); const t = structuredClone(s); hero(t, 'R').hp = 0; assert.equal(canGoBack(t), false);
  const two = home(['R', 'B']); hero(two, 'B').hp = 0; const out = go(two, { type: 'backOut' }); assert.equal(hero(out, 'B').home, true); assert.equal(hero(out, 'R').home, false);
});
test('whole games finish when the crew always goes back out', () => {
  for (const crew of [['R'], ['B', 'W'], ['L', 'D', 'Q', 'H']] as HeroId[][]) for (let seed = 1; seed <= 12; seed++) { let s = newBoard(seed, crew), n = 0, trips = 0; while (s.phase !== 'end' && s.night < 14 && n++ < 9000) { const b = legal(s).find(a => a.type === 'backOut'); if (b) trips++; s = go(s, b ?? chapterPlan(s)); } assert.ok(n < 9000, `${crew} ${seed}`); assert.ok(trips > 0); }
});
