import test from 'node:test';
import assert from 'node:assert/strict';
import { hero, legal, lit, roundOver, wakesAt, type BAction } from '../src/engine/board.ts';
import { allowed, LEARNER, PARTS, practiceNight, practise, STEP, stepOf, WELL, type StepId } from '../src/ui/board/practice.ts';

/** Plays it the only way it can go. */
function through() {
  let s = practiceNight(); const steps: StepId[] = [], events: string[] = [];
  while (s.phase === 'dive') { const step = stepOf(s), can = legal(s).filter(a => allowed(s, a)); steps.push(step); assert.equal(can.length, 1, `one thing to do in ${step}, not ${JSON.stringify(can)}`); const r = practise(s, can[0]); s = r.state; events.push(...r.events.map(e => e.type)); }
  return { s, steps, events };
}
test('the tutorial always goes the same way, one step at a time', () => {
  const { s, steps, events } = through(); assert.deepEqual(steps, ['walk', 'search', 'next', 'wake', 'fight', 'back', 'dark']);
  for (const e of ['gems', 'enemy', 'fightWon', 'seaRises', 'gemLight', 'home']) assert.ok(events.includes(e), `${e} happens`); for (const e of ['fightLost', 'wound', 'lost', 'relic', 'clue', 'sprung', 'shutRoad']) assert.ok(!events.includes(e), `${e} never happens`);
  assert.equal(s.phase, 'choose'); assert.equal(s.edge, 0); assert.equal(hero(s, LEARNER).hp, hero(s, LEARNER).max);
});
test('the round is over exactly when the last action is used', () => {
  let s = practiceNight(); while (stepOf(s) !== 'dark') { assert.ok(!roundOver(s)); s = practise(s, legal(s).find(a => allowed(s, a))!).state; } assert.ok(roundOver(s));
});
test('the gems that come home make the sun bright, and Ring 1 is lit again', () => {
  let { s } = through(); assert.equal(lit(s), 0); while (s.choosing!.pool) s = practise(s, { type: 'burn' }).state; s = practise(s, { type: 'finish' }).state;
  assert.equal(s.sun, 'bright'); assert.ok(lit(s) >= 1); assert.equal(s.phase, 'dawn'); assert.equal(stepOf(s), 'end');
});
test('what wakes is an ordinary enemy, and every line is short', () => {
  let s = practiceNight(); assert.equal(wakesAt(s, WELL), 'unnamed');
  for (const x of Object.values(STEP)) { assert.ok(x.part <= PARTS); const t = x.text(s); assert.ok(t.split(' ').length <= 15, t); assert.doesNotMatch(t, /go home/i); }
});
test('nothing else can be done', () => { const s = practiceNight(); for (const a of [{ type: 'endRound' }, { type: 'walk', hero: LEARNER, to: '1:5' }, { type: 'wait', hero: LEARNER }] as BAction[]) assert.ok(!allowed(s, a)); });
