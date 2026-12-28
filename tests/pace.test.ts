import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../src/stage/pace.ts';
const run = (p: Pace, dt: number, frames: number) => { let n = 0; for (let i = 0; i < frames; i++) if (p.frame(dt)) n++; return n; };
test('a slow device loses extras first, and never much sharpness', () => {
  const p = new Pace(); run(p, .03, 120); assert.deepEqual([p.less, p.sharp], [1, 1]); run(p, .04, 20000); assert.ok(p.sharp >= .8);
});
test('the picture comes back once the device keeps up', () => {
  const p = new Pace(); run(p, .04, 1200); assert.ok(p.sharp < 1); run(p, .016, 120 * 40); assert.deepEqual([p.less, p.sharp], [0, 1]);
});
test('a device that is only just too slow does not keep changing', () => {
  const p = new Pace(); let changes = 0; for (let i = 0; i < 600; i++) changes += run(p, p.less ? .016 : .03, 120); assert.ok(changes < 20, `${changes} changes in twenty minutes`);
});
