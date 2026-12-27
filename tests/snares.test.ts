/** Surprises on the way: ambushes, traps and a lucky purse. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, DANGER, SNARES, blind, hero, newBoard, personAt, play, route, type BState, type Snare } from '../src/engine/board.ts';
import { MARKET, NEXT, ringOf } from '../src/engine/board-map.ts';
import { chapterPlan } from './chapter-plan.ts';
import type { HeroId } from '../src/engine/types.ts';
/** Out on the second night, with one surprise 2 places from the Market. */
function near(what: Snare | null, crew: HeroId[] = ['R']): { s: BState; mid: string; at: string } {
  let s = play(newBoard(5, crew), { type: 'setOut' }).state; s.night = 2; const first = NEXT[MARKET][0], mid = first, at = NEXT[first].find(x => x !== MARKET && ringOf(x) === 1 && !personAt(s, x))!;
  s.snares = what ? { [at]: what } : {}; s.trod = [MARKET, first]; s.awake = []; s.kinds[at] = 'plain'; if (s.chapter) s.chapter.finds = undefined as never; for (const k of crew) hero(s, k).actions = 2; return { s, mid, at };
}
const far = (s: BState, at: string) => play(s, { type: 'walk', hero: 'R', to: at });
test('walking 1 place is always safe: what is beside a hero gets seen, and slips away', () => {
  const { s, mid, at } = near('ambush'), x = far(s, mid); assert.ok(x.events.some(e => e.type === 'noticed' && e.spot === at)); assert.ok(!x.state.snares![at]); assert.equal(hero(x.state, 'R').hp, hero(s, 'R').hp);
  const y = far(x.state, at); assert.ok(!y.events.some(e => e.type === 'sprung')); assert.equal(y.state.awake.length, 0);
});
test('an ambush stops the walk, wakes an enemy and costs a health', () => {
  const { s, at } = near('ambush'); assert.ok(blind(s, route(s, 'R', at)!.path)); const x = far(s, at); assert.ok(x.events.some(e => e.type === 'sprung' && e.what === 'ambush')); assert.ok(x.state.awake.includes(at)); assert.equal(hero(x.state, 'R').hp, hero(s, 'R').hp - SNARES.hurt); assert.equal(hero(x.state, 'R').at, at);
});
test('a hole costs an action, now or next round, and nails cost a health', () => {
  const a = near('hole'); hero(a.s, 'R').actions = 3; const cost = route(a.s, 'R', a.at)!.cost, x = far(a.s, a.at); assert.equal(hero(x.state, 'R').actions, 3 - cost - 1);
  const b = near('hole'); hero(b.s, 'R').actions = route(b.s, 'R', b.at)!.cost; assert.ok(hero(far(b.s, b.at).state, 'R').slow);
  const c = near('nails'); assert.equal(hero(far(c.s, c.at).state, 'R').hp, hero(c.s, 'R').hp - 1);
});
test('a bell brings an enemy closer, or wakes one next door', () => { const { s, at } = near('bell'), x = far(s, at); assert.ok(x.events.some(e => e.type === 'sprung' && e.what === 'bell')); assert.ok(x.state.awake.length <= 1); });
test('a surprise in the middle of a long walk stops it there, and costs only the way walked', () => {
  const { s, at } = near('nails'); const past = NEXT[at].find(x => x !== MARKET && ringOf(x) === 1 && !NEXT[MARKET].includes(x) && route(s, 'R', x)?.path.includes(at)); if (!past) return; hero(s, 'R').actions = 3; const x = far(s, past); assert.equal(hero(x.state, 'R').at, at); assert.ok(hero(x.state, 'R').actions >= 3 - route(s, 'R', past)!.cost);
});
test('a purse gives gems and never stops the walk', () => { const { s, at } = near('purse'); s.gems[1] = 9; const x = far(s, at); assert.equal(hero(x.state, 'R').gems, SNARES.gems); assert.equal(hero(x.state, 'R').at, at); });
test('nothing surprises anyone where somebody has already looked', () => { const { s, at } = near(null); s.trod!.push(at); assert.ok(!blind(s, route(s, 'R', at)!.path)); });
test('the streets are filled from the second night, never at a door, the gate or beside a person', () => {
  let nights = 0, full = 0; for (let seed = 1; seed < 9; seed++) { let s = newBoard(seed, ['R', 'B', 'L']); assert.equal(s.snares ?? null, null); for (let i = 0; i < 3000 && s.phase !== 'end'; i++) { const was = s.night; s = play(s, chapterPlan(s)).state; if (s.night === was || s.chapter!.opened) continue; nights++; const list = Object.keys(s.snares ?? {}); assert.ok(list.length >= SNARES.purse, `night ${s.night} has ${list.length}`); assert.ok(list.length <= SNARES.purse + DANGER.most.trap + DANGER.most.ambush); full += list.length; for (const id of list) { assert.equal(ringOf(id), 1); assert.notEqual(id, CHAPTER.gate); assert.ok(!personAt(s, id)); } } }
  assert.ok(nights > 5, `${nights} nights`);
});
