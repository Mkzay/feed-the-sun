import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEALS, benchHero, hero, legal, newBoard, oddsAt, play, resting, searchable, sunNeeds, type BAction, type BState } from '../src/engine/board.ts';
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
test('a ring whose easy gems are gone can still be searched, for one gem on a 6', () => {
  const s = go(newBoard(7, ['R']), { type: 'setOut' }); s.gems[1] = 0; const id = '1:9', o = oddsAt(s, id); assert.equal(searchable(s, id), true); assert.equal(o.gems, 6); assert.equal(o.finds, 1);
});

test('morning plans account for carried and chest gems accurately', () => {
  // Use real sunNeeds(s) so carried + chest = need + 3 debts + 1 saved.
  let s = go(newBoard(7, ['R', 'B', 'L'], '', true), { type: 'setOut' });
  const need = sunNeeds(s);
  for (const k of ['R', 'B', 'L'] as HeroId[]) {
    hero(s, k).at = MARKET;
    hero(s, k).home = true;
    hero(s, k).gems = 0;
    hero(s, k).debt = 1;
  }
  const carried = need + 1;
  const chestStart = 3; // total = need + 4 -> need sun + 3 debts + 1 saved
  hero(s, 'R').gems = carried;
  s.chapter!.chest = { gems: chestStart, sold: [], mood: null };
  s = go(s, { type: 'endRound' });
  assert.equal(s.phase, 'choose');
  assert.equal(s.choosing!.pool, carried);
  const plans = plansFor(s);
  const sun = plans.find(p => p.id === 'sun')!;
  assert.ok(sun);
  assert.equal(sun.carried, carried);
  assert.equal(sun.chestBefore, chestStart);
  assert.equal(sun.sunSpent, need);
  assert.equal(sun.debtSpent, 3);
  assert.equal(sun.owed, 0);
  assert.equal(sun.saved, 1);
  assert.equal(sun.lost, 0);
  let after = s;
  for (const a of sun.moves) after = go(after, a);
  assert.equal(after.fed, sun.fed);
  assert.equal((['R', 'B', 'L'] as HeroId[]).reduce((n, k) => n + hero(after, k).debt, 0), 0);
  after = go(after, { type: 'finish' });
  assert.equal(after.chapter!.chest!.gems, 1);

  // When chest gems are needed to finish paying debts after bright sun, sun plan fetches from chest too.
  let s2 = go(newBoard(11, ['R', 'B', 'L'], '', true), { type: 'setOut' });
  const need2 = sunNeeds(s2);
  for (const k of ['R', 'B', 'L'] as HeroId[]) {
    hero(s2, k).at = MARKET;
    hero(s2, k).home = true;
    hero(s2, k).gems = 0;
    hero(s2, k).debt = 1;
  }
  const carried2 = Math.max(0, need2 - 1);
  const chest2 = 4; // total = need2 + 3 -> 0 owed, 0 saved, fetches all 4
  hero(s2, 'R').gems = carried2;
  s2.chapter!.chest = { gems: chest2, sold: [], mood: null };
  s2 = go(s2, { type: 'endRound' });
  const sun2 = plansFor(s2).find(p => p.id === 'sun')!;
  assert.ok(sun2);
  assert.equal(sun2.sunSpent, need2);
  assert.equal(sun2.debtSpent, 3);
  assert.equal(sun2.owed, 0);
  assert.equal(sun2.fetched, chest2);
  assert.equal(sun2.saved, 0);
});

test('benchHero cleanly benches a disconnected/skipped hero during bargain while keeping rank and shards', () => {
  const s = newBoard(17, ['R', 'B', 'L'], '', true);
  hero(s, 'B').rank = 1;
  hero(s, 'B').shards = ['health'];
  hero(s, 'B').god = 'A';
  hero(s, 'B').gift = 'A';
  hero(s, 'B').shield = 2;
  const baseMax = hero(s, 'B').max;
  hero(s, 'B').meal = true;
  hero(s, 'B').max = baseMax + DEALS.meal;
  hero(s, 'B').hp = hero(s, 'B').max;
  s.away = ['B'];
  const b = benchHero(s, 'B');
  assert.deepEqual(b.crew, ['R', 'L']);
  assert.ok(resting(b).includes('B'));
  assert.equal(hero(b, 'B').rank, 1);
  assert.deepEqual(hero(b, 'B').shards, ['health']);
  assert.equal(hero(b, 'B').god, null);
  assert.equal(hero(b, 'B').gift, null);
  assert.equal(hero(b, 'B').shield, 0);
  assert.equal(hero(b, 'B').meal, false);
  assert.equal(hero(b, 'B').max, baseMax);
  assert.ok(!b.away?.includes('B'));
  // Original state stays unmutated.
  assert.deepEqual(s.crew, ['R', 'B', 'L']);
});
