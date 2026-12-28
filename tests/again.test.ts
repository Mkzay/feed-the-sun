import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hero, legal, newBoard, play, searchable, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, NEXT } from '../src/engine/board-map.ts';
import { plansFor } from '../src/engine/plans.ts';
import type { HeroId } from '../src/engine/types.ts';
const go = (s: BState, a: BAction) => play(s, a).state, OUT = NEXT[MARKET][0];
/** One place out and straight home, with something in the bag. */
function home(crew: HeroId[] = ['R'], gems = 4, trip?: BState['trip']): BState {
  let s = go(newBoard(7, crew), { type: 'setOut' }); if (trip) s.trip = trip;
  for (const k of crew) { s = go(s, { type: 'walk', hero: k, to: OUT }); hero(s, k).gems = gems; }
  s.awake = []; for (const k of crew) { hero(s, k).actions = 2; s = go(s, { type: 'walk', hero: k, to: MARKET }); }
  assert.equal(s.phase, 'choose'); return s;
}
test('after a raid the crew spends its gems and goes straight to the Market', () => {
  let s = home(['R', 'B']); assert.ok(!legal(s).some(a => (a.type as string) === 'backOut')); for (const a of plansFor(s)[0].moves) s = go(s, a);
  s = go(s, { type: 'finish' }); assert.equal(s.phase, 'dawn'); assert.deepEqual([...new Set(legal(s).map(a => a.type))].filter(t => t !== 'rise' && t !== 'stop'), ['nextNight']);
  s = go(s, { type: 'nextNight' }); assert.equal(s.phase, 'bargain'); assert.equal(s.night, 2);
});
test('a game saved while the crew was out a second time still finishes, with the gems they had left behind', () => {
  let s = home(['R'], 2, { pool: 3, credit: 0, settled: true }); assert.equal(s.choosing!.pool, 5); s.fed = 9; s = go(s, { type: 'finish' }); s = go(s, { type: 'nextNight' }); assert.equal(s.trip, null); assert.equal(s.night, 2);
});
test('the plans do what they say', () => {
  for (const crew of [['R'], ['R', 'B', 'L']] as HeroId[][]) for (let gems = 0; gems <= 8; gems++) for (const debt of [0, 2, 5]) {
    const s = home(crew, gems); for (const k of crew) hero(s, k).debt = debt; const plans = plansFor(s); assert.ok(plans.length);
    for (const p of plans) { let t = s; for (const a of p.moves) t = go(t, a); assert.equal(t.fed, p.fed); assert.equal(crew.reduce((n, k) => n + hero(t, k).debt, 0), p.owed); t = go(t, { type: 'finish' }); assert.equal(t.sun, p.sun, `${p.id} ${gems} ${debt}`); if (gems) assert.notEqual(p.sun, 'out'); }
    const sun = plans.find(p => p.id === 'sun')!, debts = plans.find(p => p.id === 'debts'); if (debts) { assert.ok(debts.owed < sun.owed); assert.ok(debts.fed < sun.fed); }
  }
});
test('an enemy with nothing on it says so, instead of blaming a full bag', () => {
  let s = go(newBoard(7, ['R']), { type: 'setOut' }); s = go(s, { type: 'walk', hero: 'R', to: OUT }); s.awake = [OUT]; s.bare = [OUT]; hero(s, 'R').actions = 3; hero(s, 'R').hp = 9; hero(s, 'R').max = 9;
  for (let i = 0; i < 60; i++) { const r = play({ ...structuredClone(s), seed: i * 77 }, { type: 'fight', hero: 'R' }); if (!r.events.some(e => e.type === 'fightWon')) continue; const g = r.events.find(e => e.type === 'gems'); assert.ok(!g || g.reason === 'nothing'); return; } assert.fail('never won');
});
test('a ring with no gems can be searched while there are enemies to beat there', () => {
  const s = go(newBoard(7, ['R']), { type: 'setOut' }); s.gems[1] = 0; s.tasks = s.tasks.filter(t => t.id !== 'beat'); const id = '1:9'; s.chapter!.found = true; const plain = searchable(s, id);
  s.tasks.push({ id: 'beat', ring: 1, have: 0, need: 1, at: [] }); assert.equal(plain, false); assert.equal(searchable(s, id), true); s.tasks.at(-1)!.have = 1; assert.equal(searchable(s, id), false);
});
