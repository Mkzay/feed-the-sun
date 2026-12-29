/** Shared games stay on a list until they end or are a week old. */
import test from 'node:test';
import assert from 'node:assert/strict';
const box = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
const { dropRoom, keepRoom, savedRooms } = await import('../src/platform/rooms.ts');
const now = Date.now(), day = 864e5, room = (code: string, ago = 0) => ({ code, role: 'player' as const, at: now - ago }), codes = () => savedRooms().map(r => r.code);
test('the one game kept before there was a list is still there', () => { box.clear(); box.set('godmarket.room', JSON.stringify(room('K7M4P', 5))); assert.deepEqual(codes(), ['K7M4P']); });
test('a second game does not push the first one out, and the last played comes first', () => { box.clear(); box.set('godmarket.room', JSON.stringify(room('K7M4P', 50))); keepRoom(room('ACDEF')); assert.deepEqual(codes(), ['ACDEF', 'K7M4P']); keepRoom({ ...room('K7M4P'), at: now + 1, night: 3 }); assert.deepEqual(codes(), ['K7M4P', 'ACDEF']); assert.equal(savedRooms()[0].night, 3); assert.equal(JSON.parse(box.get('godmarket.room')!).code, 'K7M4P'); });
test('a deleted game does not come back, not even the last one', () => { box.clear(); keepRoom(room('ACDEF', 9)); keepRoom(room('K7M4P')); dropRoom('K7M4P'); assert.deepEqual(codes(), ['ACDEF']); dropRoom('ACDEF'); assert.deepEqual(codes(), []); assert.equal(box.size, 0); });
test('after a week the place is gone', () => { box.clear(); keepRoom(room('K7M4P', 8 * day)); keepRoom(room('ACDEF', 6 * day)); assert.deepEqual(codes(), ['ACDEF']); });
test('a list that can’t be read is an empty list', () => { for (const bad of ['{', '{}', '[1,null,{"code":"x"}]', '"a"']) { box.clear(); box.set('godmarket.rooms', bad); assert.deepEqual(codes(), []); } });
