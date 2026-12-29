/** Moving saved games from the old address to the new one. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, pack, unpack } from '../src/platform/move.ts';
const game = (seed: number, saved = 1) => JSON.stringify({ seed, saved });
test('the link brings everything unchanged, and only what is ours', async () => { const bag = { 'godmarket.board': game(1), 'godmarket.name': '"Ọlá ☀"', 'godmarket.settings': '{"motion":true}' }; assert.deepEqual(await unpack(await pack({ ...bag, other: 'x', 'godmarket.port': '9' })), bag); });
test('a full set of large games fits in a link', async () => { const big = JSON.stringify({ log: Array.from({ length: 900 }, (_, i) => ({ type: 'walked', hero: 'R', path: ['1:' + i % 27] })) }), s = await pack(Object.fromEntries([1, 2, 3].map(n => ['godmarket.board.' + n, big]))); assert.ok(s.length < 60_000, String(s.length)); assert.match(s, /^[\w-]+$/); });
test('an empty new address gets everything', () => { const came = { 'godmarket.board': game(1), 'godmarket.board.2': game(2), 'godmarket.name': '"A"' }, { 'godmarket.came': _, ...out } = merge({}, came); assert.deepEqual(out, came); });
test('a game is never replaced: a second one gets its own place', () => { const out = merge({ 'godmarket.board': game(1), 'godmarket.board.2': game(2) }, { 'godmarket.board': game(3) }); assert.equal(out['godmarket.board'], undefined); assert.equal(out['godmarket.board.3'], game(3)); });
test('two games from the old address never land in the same place', () => { const out = merge({ 'godmarket.board': game(1) }, { 'godmarket.board': game(3), 'godmarket.board.2': game(4) }), got = Object.entries(out).filter(([k]) => /board/.test(k)).map(([, v]) => v).sort(); assert.deepEqual(got, [game(3), game(4)]); });
test('opening the old link again brings nothing back, not even a finished game', () => { const came = { 'godmarket.board': game(1), 'godmarket.name': '"A"' }, first = merge({}, came), { 'godmarket.board': _, ...finished } = first; assert.deepEqual(merge(first, came), {}); assert.deepEqual(merge(finished, came), {}); });
test('the name already chosen at the new address stays', () => { assert.equal(merge({ 'godmarket.name': '"B"' }, { 'godmarket.name': '"A"' })['godmarket.name'], undefined); });
test('a shared game travels with the secret name of the device', () => {
  const came = { 'godmarket.room': '{"code":"K7M4P","at":50}', 'godmarket.playerToken': 'old-token-old-token' }, first = merge({ 'godmarket.playerToken': 'new' }, came), later = merge({ 'godmarket.playerToken': 'new', 'godmarket.room': '{"at":90}' }, came);
  assert.equal(first['godmarket.room'], came['godmarket.room']); assert.equal(first['godmarket.playerToken'], came['godmarket.playerToken']); assert.equal(later['godmarket.room'], undefined); assert.equal(later['godmarket.playerToken'], undefined);
});
test('a broken link is refused, not half read', async () => { await assert.rejects(unpack('zAAAA')); });
