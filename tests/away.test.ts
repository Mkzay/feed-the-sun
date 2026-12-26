import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, newBoard, play, type BState } from '../src/engine/board.ts';
import { MARKET } from '../src/engine/board-map.ts';

/** A dark night with one hero fallen in it. */
function dark(over: Partial<BState>): BState { const s = play(newBoard(7, ['R', 'B']), { type: 'setOut' }).state; Object.assign(s, { sun: 'guttering', round: 9 }, over); Object.assign(hero(s, 'B'), { at: '1:12', gems: 3, hp: 0 }); return s; }
function untilOver(s: BState) { const seen = []; for (let i = 0; i < 20 && s.phase === 'dive'; i++) { const r = play(s, { type: 'endRound' }); s = r.state; seen.push(...r.events); } return { s, seen }; }

test('a hero whose player lost the connection gets home, with empty hands', () => {
  const { s, seen } = untilOver(dark({ away: ['B'] })); const b = hero(s, 'B');
  assert.deepEqual([b.lost, b.at, b.gems], [false, MARKET, 0]); assert.ok(seen.some(e => e.type === 'sheltered' && e.hero === 'B' && e.dropped));
});
test('a hero whose player is there is not saved from the dark', () => { assert.equal(hero(untilOver(dark({ away: [] })).s, 'B').lost, true); assert.equal(hero(untilOver(dark({})).s, 'B').lost, true); });
test('an away hero brings home the friend on their back', () => {
  const s = dark({ away: ['B'] }); Object.assign(hero(s, 'R'), { at: '1:12', hp: 0 }); Object.assign(hero(s, 'B'), { hp: 3, back: 'R' }); const end = untilOver(s).s;
  assert.deepEqual([hero(end, 'B').lost, hero(end, 'R').lost], [false, false]);
});
