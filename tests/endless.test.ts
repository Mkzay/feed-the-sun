import test from 'node:test';
import assert from 'node:assert/strict';
import { SHARE, THIN, carry, hero, isBehind, legal, mend, newBoard, oddsAt, play, searchable, untried, type BAction, type BState } from '../src/engine/board.ts';
import { inRing } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
/** A crew out in Ring 1, with the first hero at one plain place. */
function out(crew: HeroId[] = ['R', 'B', 'L'], at = '1:9') { const s = play(newBoard(7, crew), { type: 'setOut' }).state; hero(s, crew[0]).at = at; hero(s, crew[0]).actions = 3; s.kinds[at] = 'plain'; return s; }
/** The same move with every number the dice can show. */
function each(make: () => BState, a: BAction) { const seen = new Map<number, ReturnType<typeof play>>(); for (let i = 0; i < 400 && seen.size < 6; i++) { const r = play({ ...make(), seed: i * 77 }, a), e = r.events.find(x => x.type === 'roll'); if (e?.type === 'roll' && !seen.has(e.value)) seen.set(e.value, r); } assert.equal(seen.size, 6); return seen; }
const search: BAction = { type: 'search', hero: 'R' };

test('gems never run out: a searched place, in a ring with no easy gems, still pays', () => {
  const make = () => { const s = out(); s.empty = inRing(1).map(x => x.id); s.gems[1] = 0; return s; };
  for (const x of inRing(1)) assert.ok(searchable(make(), x.id)); assert.ok(legal(make()).some(a => a.type === 'search' && a.hero === 'R'));
  for (const [v, r] of each(make, search)) { assert.equal(hero(r.state, 'R').gems, v >= THIN.gems ? THIN.finds : 0, 'rolled ' + v); assert.equal(r.state.gems[1], 0); assert.equal(r.state.empty.filter(x => x === '1:9').length, 1); }
});
test('searching the same place again is harder than going somewhere new', () => { const s = out(), was = oddsAt(s, '1:9', 'R'); assert.ok(untried(s, '1:9')); s.empty = ['1:9']; s.searched = ['1:9']; const now = oddsAt(s, '1:9', 'R'); assert.ok(now.gems > was.gems); s.chapter!.found = true; assert.ok(!untried(s, '1:9')); assert.ok(searchable(s, '1:9')); });
test('a place where something was beaten wakes nothing more tonight, and its gems are easy to find', () => {
  let s = out(); s.awake = ['1:9']; hero(s, 'R').devour = 9; s = play(s, { type: 'fight', hero: 'R' }).state; assert.deepEqual(s.beaten, ['1:9']); hero(s, 'R').actions = 3; assert.equal(oddsAt(s, '1:9', 'R').enemy, 0);
  const n = hero(s, 'R').gems; for (const [v, r] of each(() => structuredClone(s), search)) { assert.deepEqual(r.state.awake, [], 'rolled ' + v); assert.ok(hero(r.state, 'R').gems > n || n >= carry(s, 'R')); }
  s.empty = ['1:9']; for (const [, r] of each(() => structuredClone(s), search)) assert.deepEqual(r.state.awake, []);
});
test('a hero far behind a friend finds more, and more easily, until they catch up', () => {
  const s = out(), even = oddsAt(s, '1:9', 'R'); assert.ok(!isBehind(s, 'R')); hero(s, 'B').gems = SHARE.behind; const late = oddsAt(s, '1:9', 'R'); assert.ok(isBehind(s, 'R')); assert.equal(late.finds, even.finds + SHARE.finds); assert.equal(late.gems, even.gems - SHARE.luck);
  const ahead = oddsAt(s, '1:9', 'B'); assert.deepEqual([ahead.gems, ahead.finds], [even.gems, even.finds]); hero(s, 'R').gems = 1; assert.ok(!isBehind(s, 'R')); hero(s, 'R').gems = 0; hero(s, 'B').lost = true; assert.ok(!isBehind(s, 'R')); const one = out(['R']); assert.ok(!isBehind(one, 'R'));
});
test('a game saved before this rule opens, and plays on', () => { const s = out(); delete s.beaten; const r = mend(structuredClone(s)); assert.ok(r); assert.equal(oddsAt(r!, '1:9', 'R').enemy, oddsAt(s, '1:9', 'R').enemy); play(r!, search); });
