import test from 'node:test';
import assert from 'node:assert/strict';
const box: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; }, removeItem: (k: string) => { delete box[k]; } };
const { writeBest, loadBest } = await import('../src/platform/save.ts');

test('only a better ending replaces the best one', () => { assert.ok(writeBest({ marks: 1, nights: 3 })); assert.ok(!writeBest({ marks: 0, nights: 3 })); assert.ok(writeBest({ marks: 3, nights: 3 })); assert.equal(loadBest()!.marks, 3); });
