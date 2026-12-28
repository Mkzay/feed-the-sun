import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GODS } from '../src/stage/carved/god.ts';
type Parts = Record<string, { x: number; y: number; w: number; h: number; at: Record<string, [number, number]> }>;
const atlas = JSON.parse(readFileSync(new URL('../src/stage/carved/art/gods/gods.json', import.meta.url), 'utf8')) as Record<string, { w: number; h: number; parts: Parts }>;
test('all nine gods have a figure, and every joint has its piece and its pin', () => {
  assert.equal(Object.keys(GODS).length, 9);
  for (const [god, build] of Object.entries(GODS)) {
    const a = atlas[god]; assert.ok(a, `${god} is not cut out`); assert.ok(a.parts.body.at.foot, `${god} has nowhere to stand`); const hung = new Set(['body']);
    for (const l of build.limbs) { const from = l.on ?? 'body'; assert.ok(a.parts[l.part]?.at.pin, `${god}: no pin on ${l.part}`); assert.ok(hung.has(from), `${god}: ${l.part} hangs from ${from}, which comes later`); assert.ok(a.parts[from].at[l.at ?? 'neck'], `${god}: ${from} has no ${l.at}`); hung.add(l.part); }
    for (const [n, p] of Object.entries(a.parts)) assert.ok(p.x + p.w <= a.w && p.y + p.h <= a.h, `${god}: ${n} lies outside the picture`);
  }
});
test('the gods who are gone never move or look at anybody', () => { for (const g of ['nora', 'simeon']) { assert.ok(GODS[g].still); for (const l of GODS[g].limbs) assert.ok(!l.look && !l.sway && !l.take && !l.spin && !l.float); } });
