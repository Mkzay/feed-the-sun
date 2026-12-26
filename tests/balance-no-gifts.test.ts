import test from 'node:test';
import assert from 'node:assert/strict';
import { deepPlan } from './deep-plan.ts';

test('balance: diving deep without gifts wins as often as on paper', () => {
  const N = 6000; let won = 0;
  for (let i = 0; i < N; i++) won += +deepPlan(i * 7919 + 13, false).won;
  assert.ok(won / N > 0.21 && won / N < 0.29, 'won ' + won / N);
});
