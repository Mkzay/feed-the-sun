import test from 'node:test';
import assert from 'node:assert/strict';
import { active, capacityUsed, coming, goal, legal, newGame, play } from '../src/engine/engine.ts';
import { FIRST_HEROES as HEROES, RULES } from '../src/engine/rules.ts';
import type { State } from '../src/engine/types.ts';
import { deepPlan } from './deep-plan.ts';

const rng = (n: number) => () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
function check(s: State) {
  for (const k of HEROES) { const h = s.heroes[k];
    assert.ok(h.hp >= 0 && h.hp <= h.max, 'health in range'); assert.ok(h.gems >= 0 && h.gems <= RULES.carry, 'gems in range');
    assert.ok(h.actions >= 0 && h.actions <= 2); assert.ok(h.debt >= 0); assert.ok(capacityUsed(h) <= RULES.capacity);
    if (s.phase === 'dive' && active(s, k)) assert.ok(h.at <= s.edge, 'nobody stands under water'); }
  assert.ok(s.gems[1] >= 0 && s.gems[2] >= 0 && s.round <= 10);
}
test('5,000 random games always finish and never break a rule', () => {
  for (let g = 0; g < 5000; g++) {
    const r = rng(g + 1); let s = newGame(g), steps = 0;
    while (s.phase !== 'end') {
      let a = legal(s); assert.ok(a.length, 'no dead ends in ' + s.phase);
      if (s.phase === 'choose') a = a.filter(x => x.type !== 'resetChoice');
      if (s.phase === 'dive') { const acts = a.filter(x => x.type !== 'endRound'); a = acts.length && r() < .85 ? acts : a.slice(-1); }
      s = play(s, a[Math.floor(r() * a.length)]).state; check(s); assert.ok(++steps < 500, 'stuck');
    }
  }
});
test('the same seed and choices replay the same game', () => { assert.deepEqual(deepPlan(42, true), deepPlan(42, true)); });
test('an enemy left alone hits when the round ends, and the warning says so first', () => {
  const s = newGame(1); s.phase = 'dive'; s.left = true; Object.assign(s.heroes.R, { at: 2, enemy: true, gems: 1 }); const w = coming(s);
  assert.deepEqual(w.map(x => x.type), ['strike', 'light']); const r = play(s, { type: 'endRound' }); assert.ok(r.events.some(e => e.type === 'strikes' && e.hero === 'R')); assert.equal(r.events.find(e => e.type === 'wound')?.count, RULES.strikeWounds[2]);
});
test('a place that has paid is empty, and the others are not', () => {
  for (let seed = 1; seed < 40; seed++) { const s = newGame(seed); s.phase = 'dive'; s.left = true; Object.assign(s.heroes.R, { at: 3 }); const r = play(s, { type: 'search', hero: 'R', site: 1 }), h = r.state.heroes.R, paid = h.gems + h.relics.length > 0; h.enemy = false; r.state.phase = 'dive';
    assert.equal(legal(r.state).some(a => a.type === 'search' && a.site === 1), !paid); assert.ok(legal(r.state).some(a => a.type === 'search' && a.site === 0)); }
});
test('Ansel’s gift is counted in the warning about the dark', () => { const s = newGame(1); s.phase = 'dive'; s.left = true; Object.assign(s.heroes.B, { at: 2, shield: 1 }); const w = coming(s)[0]; assert.ok(w.type === 'dark' && !w.heroes.length); assert.equal(play(s, { type: 'endRound' }).state.heroes.B.hp, RULES.health); });
test('the goal counts gems, and relics only towards debts', () => { const s = newGame(1); assert.equal(goal(s).need, 11); s.heroes.R.gems = 3; s.heroes.L.relics = ['P']; assert.equal(goal(s).have, 7); });
test('a memory that is already gone can’t be sold again', () => { const s = play(newGame(1), { type: 'buy', god: 'V', pay: 'memory', forget: 'B' }).state; assert.ok(!legal(s).some(a => a.type === 'buy' && a.pay === 'memory' && a.forget === 'R')); });
test('an illegal action is refused and changes nothing', () => { const s = newGame(1), c = structuredClone(s); assert.throws(() => play(s, { type: 'endRound' })); assert.deepEqual(s, c); });
