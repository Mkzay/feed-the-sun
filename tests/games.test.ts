import test from 'node:test';
import assert from 'node:assert/strict';
import { newBoard, play } from '../src/engine/board.ts';
const box = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { get length() { return box.size; }, key: (i: number) => [...box.keys()][i] ?? null, getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
const { freeSlot, loadGame, saveGame, savedGames } = await import('../src/platform/games.ts');
const at = (t: number, f: () => void) => { const was = Date.now; Date.now = () => t; try { f(); } finally { Date.now = was; } };

test('the one game saved before there was a list is still there, unchanged, and comes first in the list', () => {
  box.clear(); const old = play(newBoard(7, ['R', 'B']), { type: 'setOut' }).state; box.set('godmarket.board', JSON.stringify(old));
  const [g, ...more] = savedGames(); assert.equal(more.length, 0); assert.equal(g.slot, 1); assert.equal(g.saved, 0); assert.deepEqual(JSON.parse(JSON.stringify(g.state)), JSON.parse(JSON.stringify(old)));
});
test('games never touch each other', () => {
  box.clear(); const a = newBoard(1, ['R']), b = newBoard(2, ['B', 'L']); at(10, () => saveGame(freeSlot(), a)); at(20, () => saveGame(freeSlot(), b));
  assert.deepEqual(savedGames().map(g => g.state.crew), [['B', 'L'], ['R']]);
  at(30, () => saveGame(1, play(loadGame(1)!.state, { type: 'setOut' }).state)); assert.equal(loadGame(1)!.state.phase, 'dive'); assert.equal(loadGame(2)!.state.phase, 'bargain'); assert.deepEqual(savedGames().map(g => g.slot), [1, 2], 'the last one played comes first');
  saveGame(1, null); assert.deepEqual(savedGames().map(g => g.slot), [2]); assert.equal(freeSlot(), 1);
});
test('a loaded game plays on exactly as if it had never been put away', () => {
  box.clear(); const s = newBoard(5, ['R', 'L']); saveGame(3, s); assert.ok(!('saved' in loadGame(3)!.state)); assert.deepEqual(play(loadGame(3)!.state, { type: 'setOut' }), play(s, { type: 'setOut' }));
});
test('a finished game leaves the list, and a save that can’t be read is never written over', () => {
  box.clear(); saveGame(1, { ...newBoard(1, ['R']), phase: 'end' }); assert.equal(savedGames().length, 0); box.set('godmarket.board', '{broken'); assert.equal(savedGames().length, 0); assert.equal(freeSlot(), 2);
});
test('other things the game remembers are not mistaken for games', () => {
  box.clear(); for (const k of ['hints', 'crew', 'hid', 'lesson']) box.set('godmarket.board.' + k, '["R"]'); assert.equal(savedGames().length, 0); assert.equal(freeSlot(), 1);
});
