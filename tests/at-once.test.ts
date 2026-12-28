import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hero, legal, newBoard, play, roundDone, roundOver, type BAction, type BState } from '../src/engine/board.ts';
import { asideLegal, playAside, without } from '../src/engine/aside.ts';
import { MARKET, NEXT } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
const go = (s: BState, a: BAction) => play(s, a).state, OUT = NEXT[MARKET][0], can = (s: BState, type: BAction['type'], k: HeroId) => legal(s).some(a => a.type === type && 'hero' in a && a.hero === k);
function night(crew: HeroId[]): BState { const s = go(newBoard(7, crew), { type: 'setOut' }); s.awake = []; for (const k of crew) hero(s, k).at = OUT; return s; }

test('the round is over when everybody has used their actions, and not before', () => {
  const s = night(['R', 'B']); assert.ok(!roundOver(s)); hero(s, 'R').actions = 0; assert.ok(roundDone(s, 'R')); assert.ok(!roundOver(s)); hero(s, 'B').actions = 0; assert.ok(roundOver(s));
  const next = go(s, { type: 'endRound' }); assert.equal(next.round, 2); assert.ok(!roundOver(next));
});
test('staying here uses up the round for one hero only, and can be taken back by moving', () => {
  let s = night(['R', 'B']); assert.ok(can(s, 'wait', 'R')); s = go(s, { type: 'wait', hero: 'R' }); assert.ok(roundDone(s, 'R')); assert.ok(!roundDone(s, 'B')); assert.ok(!can(s, 'wait', 'R')); assert.ok(can(s, 'walk', 'R'));
  const walk = legal(s).find(a => a.type === 'walk' && a.hero === 'R' && a.to !== MARKET)!, moved = go(s, walk); assert.ok(!roundDone(moved, 'R'));
  s = go(s, { type: 'wait', hero: 'B' }); assert.ok(roundOver(s)); s = go(s, { type: 'endRound' }); if (s.phase === 'dive') for (const k of s.crew) assert.ok(!roundDone(s, k));
});
test('a gem can be burned from the last action on, and only helps the hero who burned it', () => {
  const s = night(['R', 'B']); for (const k of s.crew) hero(s, k).gems = 2; hero(s, 'R').actions = 2; assert.ok(!can(s, 'spend', 'R')); hero(s, 'R').actions = 1; assert.ok(can(s, 'spend', 'R')); const friend = hero(s, 'B').actions, t = go(s, { type: 'spend', hero: 'R' });
  assert.equal(hero(t, 'R').actions, 2); assert.equal(hero(t, 'R').gems, 1); assert.equal(hero(t, 'B').actions, friend); assert.ok(can(t, 'walk', 'B')); assert.ok(!can(t, 'spend', 'R'));
});
test('while one hero decides how a fight ends, the others play on, and the fight stays as it was', () => {
  const s = night(['R', 'B', 'L']); hero(s, 'B').at = NEXT[OUT].find(p => p !== MARKET)!; hero(s, 'L').at = OUT; s.awake = [OUT]; s.phase = 'fight'; s.fight = { hero: 'R', target: 'R' } as unknown as BState['fight'];
  const L = asideLegal(s); assert.ok(L.length); assert.ok(L.every(a => 'hero' in a && a.hero === 'B')); assert.ok(L.every(a => a.type !== 'fight' && !('to' in a && a.to === OUT && a.type !== 'walk'))); assert.equal(without(s).phase, 'dive'); assert.equal(s.phase, 'fight');
  const r = playAside(s, L.find(a => a.type === 'wait')!)!; assert.equal(r.state.phase, 'fight'); assert.deepEqual(r.state.fight, s.fight); assert.ok(roundDone(r.state, 'B')); assert.deepEqual(asideLegal(night(['R', 'B'])), []);
});
