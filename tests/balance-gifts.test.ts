import test from 'node:test';
import assert from 'node:assert/strict';
import { deepPlan } from './deep-plan.ts';

test('balance: the simplest plan, always rushing to the bottom, stays beatable with gifts', () => {
  const N = 6000; let won = 0;
  for (let i = 0; i < N; i++) won += +deepPlan(i * 7919 + 13, true).won;
  assert.ok(won / N > 0.25 && won / N < 0.32, 'won ' + won / N);
});
