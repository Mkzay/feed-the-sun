/** Loading the page again brings you back to where you were. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { comeBack, inside, stay } from '../src/platform/here.ts';
const shelf = (first?: string) => { const m = new Map<string, string>(first ? [['godmarket.here', first]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
test('a new tab starts at the first screen', () => { assert.equal(comeBack(shelf()), null); });
test('a game, a shared game and the tutorial are all remembered', () => { for (const at of [{ slot: 3 }, { room: 'K7M4P', role: 'display' as const }, { tutorial: true as const }]) { const on = shelf(); stay(at, on); assert.deepEqual(comeBack(on), at); assert.deepEqual(inside(on), at); } });
test('whoever leaves for the menu stays at the menu', () => { const on = shelf(); stay({ slot: 1 }, on); stay(null, on); assert.equal(comeBack(on), null); });
test('a game that never opens lets you out after two tries', () => { const on = shelf(); stay({ slot: 1 }, on); assert.ok(comeBack(on)); assert.ok(comeBack(on)); assert.equal(comeBack(on), null); assert.equal(comeBack(on), null); });
test('arriving counts from the start again', () => { const on = shelf(); stay({ slot: 1 }, on); for (let i = 0; i < 6; i++) { assert.deepEqual(comeBack(on), { slot: 1 }); stay({ slot: 1 }, on); } });
test('anything unreadable means the first screen', () => { for (const bad of ['{', '{"slot":-1}', '{"slot":"x"}', '{"room":"K7M4P"}', '[]', '7', 'null']) assert.equal(comeBack(shelf(bad)), null, bad); });
