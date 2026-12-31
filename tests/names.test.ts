import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bossOf, hero, keepsakeAt, legal, newBoard, play, roundOver, type BState } from '../src/engine/board.ts';
import { ringOf } from '../src/engine/board-map.ts';
import { KEEPSAKES, type NameId } from '../src/engine/clues.ts';
import { ALL_NINE, LEAVES, NAMES, QUEUE } from '../src/content/queue.ts';
import type { HeroId } from '../src/engine/types.ts';

const out = (crew: HeroId[] = ['R'], seed = 7) => { const s = play(newBoard(seed, crew), { type: 'setOut' }).state; s.awake = []; return s; };
const put = (s: BState, k: HeroId, at: string, more = {}) => Object.assign(hero(s, k), { at, actions: 3 }, more), can = (s: BState, k: HeroId = 'R') => legal(s).find(a => a.type === 'keepsake' && a.hero === k);

test('nine people, nine different places in Ring 1, and everybody goes home once', () => {
  assert.equal(NAMES.length, 9); assert.equal(new Set(Object.values(KEEPSAKES)).size, 9); assert.ok(Object.values(KEEPSAKES).every(id => ringOf(id) === 1));
  assert.deepEqual([...LEAVES].sort(), [...NAMES].sort()); assert.equal(LEAVES.at(-1), 'greta'); assert.deepEqual(Object.keys(KEEPSAKES).sort(), [...NAMES].sort());
});
test('looking is free, works with no actions left, and each is found once for the whole crew', () => {
  const s = out(['R', 'B']); put(s, 'R', KEEPSAKES.greta, { actions: 0 }); put(s, 'B', KEEPSAKES.greta); const before = structuredClone(s), a = can(s)!; assert.ok(a);
  const r = play(s, a); assert.deepEqual(r.events, [{ type: 'keepsake', hero: 'R', who: 'greta' }, { type: 'blessed', hero: 'R', rounds: 2 }]); assert.deepEqual(r.state.chapter!.names, ['greta']); assert.equal(r.state.heroes.R!.bless, 2); assert.equal(can(r.state), undefined); assert.equal(can(r.state, 'B'), undefined); assert.equal(keepsakeAt(r.state, KEEPSAKES.greta), null);
  /* nothing else changes: no action, no gem, no luck */ delete r.state.chapter!.names; delete r.state.heroes.R!.bless; assert.deepEqual({ ...r.state, crew: before.crew }, { ...before, crew: before.crew });
});
test('not beside an enemy, and not while being carried', () => {
  const s = out(['R', 'B']); put(s, 'R', KEEPSAKES.pip); s.awake = [KEEPSAKES.pip]; assert.equal(can(s), undefined); s.awake = []; assert.ok(can(s)); put(s, 'B', KEEPSAKES.pip, { hp: 0 }); hero(s, 'R').back = 'B'; assert.equal(can(s), undefined);
});
test('all nine can be found, and they never change the boss', () => {
  let s = out(); const hits = bossOf(s).hits; for (const who of NAMES) { put(s, 'R', KEEPSAKES[who]); s = play(s, can(s)!).state; } assert.deepEqual(s.chapter!.names, NAMES); assert.equal(bossOf(s).hits, hits);
});
test('a round still ends by itself when only a keepsake is left to look at', () => { const s = out(); put(s, 'R', KEEPSAKES.hob, { actions: 0 }); assert.ok(can(s)); assert.ok(roundOver(s)); });
test('older saved games have no names yet, and work', () => { const s = out(); delete s.chapter!.names; put(s, 'R', KEEPSAKES.cass); assert.deepEqual(play(s, can(s)!).state.chapter!.names, ['cass']); });
test('the words fit the game: short, and with curly quotes', () => {
  for (const who of Object.keys(QUEUE) as NameId[]) { const q = QUEUE[who]; for (const text of [q.name, q.what, q.story, q.hint, q.goes, ALL_NINE]) { assert.ok(!/['"]/.test(text), text); for (const line of text.split(/(?<=[.?!”]) /)) assert.ok(line.split(' ').length <= 20, line); } }
});
