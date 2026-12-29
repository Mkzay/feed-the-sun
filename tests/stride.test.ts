/** Heroes walk. They never run, and a long way does not take forever. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PACE, steady, stride } from '../src/ui/board/stride.ts';
const speeds = ['calm', 'normal', 'quick'] as const;
test('what you see is always at a walk', () => { for (const v of speeds) for (const far of [1, 6, 20, 45, 90, 200]) { const { ms, cut } = stride(far, 2, v), seen = far * (cut ? 1 - cut[1] + cut[0] : 1); assert.ok(seen / 2 / (ms / 1000) <= PACE[v] + 1e-9, `${v} ${far}`); } });
test('a long way shows its first and last steps, equally long, and stays short', () => { for (const v of speeds) { const { ms, cut } = stride(300, 2, v); assert.ok(cut && ms <= 6000); assert.ok(Math.abs(cut[0] - (1 - cut[1])) < 1e-9 && cut[0] < cut[1]); } });
test('a short way is shown whole', () => { assert.equal(stride(12, 2, 'normal').cut, null); });
test('the pace is even, however the points are spread', () => {
  const at: [number, number][] = [[0, 0], [1, 0], [1, 9], [1, 10], [4, 14]], go = steady(at), where = (s: number) => { const f = go(s), i = Math.min(at.length - 2, Math.floor(f)), u = f - i; return [at[i][0] + (at[i + 1][0] - at[i][0]) * u, at[i][1] + (at[i + 1][1] - at[i][1]) * u]; };
  let gone = 0; for (let i = 1; i <= 600; i++) { const a = where((i - 1) / 600), b = where(i / 600), d = Math.hypot(a[0] - b[0], a[1] - b[1]); gone += d; assert.ok(d <= 16 / 600 + 1e-9); } assert.ok(gone > 16 * .99); assert.deepEqual(where(0), [0, 0]); assert.deepEqual(where(1), [4, 14]);
});
test('a walk to where you stand ends at once', () => { assert.equal(steady([[2, 2], [2, 2]])(.5), 1); });
