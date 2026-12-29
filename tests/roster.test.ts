import test from 'node:test';
import assert from 'node:assert/strict';
import { DEALS, hero, legal, lit, mend, newBoard, play, resting, result, roster, strangers, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, ringOf } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
import { HEROES } from '../src/engine/rules.ts';
const go = (s: BState, ...a: BAction[]) => a.reduce((x, y) => play(x, y).state, s), can = (s: BState, t: string, k: HeroId) => legal(s).some(a => a.type === t && 'hero' in a && a.hero === k), burn = { type: 'burn' } as const;
/** The second night of a game, with everybody's debts paid and a sun fed this much. */
function second(crew: HeroId[], fed = 4, f: (s: BState) => void = () => {}) { let s = play(newBoard(3, crew), { type: 'setOut' }).state; for (const k of crew) Object.assign(hero(s, k), { at: MARKET, home: true, debt: 0 }); hero(s, crew[0]).gems = fed; f(s); s.rises = 2; s.edge = 1; s.round = 20; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state; while (s.phase === 'choose' && s.choosing!.pool && s.fed < fed) s = play(s, burn).state; s = go(s, { type: 'finish' }); return s.phase === 'end' ? s : go(s, { type: 'nextNight' }); }

test('a newcomer owes two, starts at the bottom, and the crew never passes three', () => {
  const s = second(['R', 'B']); assert.deepEqual(strangers(s), HEROES.filter(k => k !== 'R' && k !== 'B')); const n = go(s, { type: 'join', hero: 'L' }); assert.deepEqual(n.crew, ['R', 'B', 'L']); assert.equal(hero(n, 'L').debt, 2); assert.equal(hero(n, 'L').rank, 0); assert.ok(n.gems[1] > s.gems[1], 'more hands, more gems out there'); assert.equal(hero(n, 'R').actions, 2); assert.ok(!legal(n).some(a => a.type === 'join'));
});
test('a hero can stay home, still owes, and comes back as they were', () => {
  let s = second(['R', 'B']); hero(s, 'R').scars = 0; hero(s, 'R').rank = 1; s = go(s, { type: 'stay', hero: 'R' }); assert.deepEqual(s.crew, ['B']); assert.deepEqual(resting(s), ['R']); assert.equal(hero(s, 'B').actions, 4); assert.ok(!can(s, 'stay', 'B'), 'somebody has to go'); const owed = hero(s, 'R').debt;
  s = go(s, { type: 'setOut' }); hero(s, 'B').gems = 9; Object.assign(hero(s, 'B'), { at: MARKET, home: true }); s.round = 20; s.rises = 2; s.edge = 1; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state;
  assert.ok(can(s, 'pay', 'R'), 'the crew can pay for whoever stayed'); while (can(s, 'pay', 'R')) s = go(s, { type: 'pay', hero: 'R' }); while (can(s, 'pay', 'B')) s = go(s, { type: 'pay', hero: 'B' }); while (s.fed < 4) s = go(s, burn); s = go(s, { type: 'finish' }, { type: 'nextNight' }); assert.equal(hero(s, 'R').debt, 1, `owed ${owed}, all paid, and one more night`);
  s = go(s, { type: 'join', hero: 'R' }); assert.deepEqual(s.crew, ['R', 'B']); assert.equal(hero(s, 'R').rank, 1); assert.equal(hero(s, 'R').devour, 2, 'steps on a path work the same night');
});
test('nobody changes on the first night, or after buying a gift', () => { const one = newBoard(3, ['R', 'B']); assert.ok(!legal(one).some(a => a.type === 'join' || a.type === 'stay')); const two = second(['R', 'B']); delete two.shrines; const s = go(two, { type: 'buy', hero: 'R', god: 'V', pay: 'year' }); assert.ok(!can(s, 'stay', 'R')); assert.ok(can(s, 'stay', 'B')); });
test('the gods still collect from a hero who stays home', () => {
  let s = go(second(['R', 'B'], 7), { type: 'stay', hero: 'R' }); hero(s, 'R').debt = 3; const max = hero(s, 'R').max - (hero(s, 'R').meal ? DEALS.meal : 0); s = go(s, { type: 'setOut' }); Object.assign(hero(s, 'B'), { at: MARKET, home: true, gems: 7, debt: 0 }); s.round = 20; s.rises = 2; s.edge = 1; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state;
  while (s.fed < 4) s = go(s, burn); const poor = go(s, { type: 'finish' }); assert.equal(hero(poor, 'R').max, max - 1); const night = go(poor, { type: 'nextNight' }); assert.equal(hero(night, 'R').debt, 4); hero(s, 'R').debt = 4; const taken = go(s, { type: 'finish' }, { type: 'nextNight' }); assert.deepEqual(taken.gone, ['R']); assert.deepEqual(resting(taken), []);
});
test('resting without debts gives back a lost year, whatever the sun', () => {
  let s = go(second(['R', 'B']), { type: 'stay', hero: 'R' }); Object.assign(hero(s, 'R'), { scars: 2, debt: 0 }); const max = hero(s, 'R').max; s = go(s, { type: 'setOut' }); Object.assign(hero(s, 'B'), { at: MARKET, home: true, gems: 4, debt: 0 }); s.round = 20; s.rises = 2; s.edge = 1; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state; while (s.fed < 4) s = go(s, burn); s = go(s, { type: 'finish' }); assert.equal(s.sun, 'dimming'); assert.equal(hero(s, 'R').max, max + 1);
});
test('losing the whole crew is not the end while somebody is left to go', () => {
  let s = second(['R'], 4); s.chapter!.chest!.gems = 6; s = go(s, { type: 'setOut' }); hero(s, 'R').lost = true; hero(s, 'R').home = false; s.round = 20; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state;
  assert.equal(s.phase, 'choose'); const dark = go(s, { type: 'finish' }); assert.equal(dark.sun, 'guttering', 'one bad night leaves an ember'); s.sun = 'guttering'; assert.equal(go(s, { type: 'finish' }).phase, 'end', 'nothing for a low sun, and the city falls'); s = go(s, ...Array.from({ length: 4 }, () => ({ type: 'fetch' }) as const), burn, burn, burn, burn, { type: 'finish' }); assert.equal(s.phase, 'dawn'); s = go(s, { type: 'nextNight' }); assert.deepEqual(s.gone, ['R']); assert.equal(s.crew.length, 1); assert.equal(hero(s, s.crew[0]).debt, 2); assert.ok(result(s).lost.includes('R')); assert.ok(!roster(s).includes('R')); assert.ok(!strangers(s).includes('R'), 'the lost never come back');
});
test('the campaign ends with the last hero', () => { let s = second(['R'], 4); s.gone = HEROES.filter(k => k !== 'R'); s.chapter!.chest!.gems = 6; s = go(s, { type: 'setOut' }); hero(s, 'R').lost = true; s.round = 20; for (let i = 0; i < 40 && s.phase === 'dive'; i++) s = play(s, { type: 'endRound' }).state; s = go(s, { type: 'fetch' }, burn, { type: 'finish' }); assert.equal(s.phase, 'end'); });
/** The dark comes for Ring 1 while the sun lights nothing. */
function dark(f: (s: BState) => void) { let s = play(newBoard(9, ['R', 'B']), { type: 'setOut' }).state; s.sun = 'guttering'; s.edge = 2; s.rises = 1; s.chapter!.opened = 1; s.open = 2; for (const k of s.crew) Object.assign(hero(s, k), { at: '2:1' }); f(s); s.round = 20; s.awake = []; return play(s, { type: 'endRound' }); }
test('a gem lights the way out of a ring the dark takes', () => {
  const { state, events } = dark(s => { hero(s, 'R').gems = 5; hero(s, 'B').gems = 0; }); assert.ok(lit(state) < 1); const kept = events.find(e => e.type === 'gemLight'); assert.ok(kept && kept.type === 'gemLight' && kept.hero === 'R'); assert.equal(ringOf(hero(state, 'R').at), 1); assert.ok(hero(state, 'R').gems > 0); assert.ok(events.some(e => e.type === 'swept' && e.hero === 'B')); 
});
test('a fallen hero nobody carries is gone for good, and a carried one is safe', () => {
  const left = dark(s => { hero(s, 'R').gems = 4; Object.assign(hero(s, 'B'), { hp: 0 }); }).state; assert.ok(hero(left, 'B').lost); const held = dark(s => { hero(s, 'R').gems = 4; hero(s, 'B').hp = 0; hero(s, 'R').back = 'B'; }).state; assert.ok(!hero(held, 'B').lost); assert.equal(ringOf(hero(held, 'B').at), 1);
});
test('older saved games open with nobody resting', () => { const s = newBoard(4, ['R']), old = structuredClone(s); assert.deepEqual(resting(mend(old)!), []); });
