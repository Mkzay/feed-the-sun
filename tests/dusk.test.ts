/** The dark takes Ring 1 street by street while its gate is shut, and there is a way back after a bad morning. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atRisk, bossOf, canAge, CHAPTER, coming, depthOf, hero, legal, mend, newBoard, play, route, seaNeeds, searchable, sunk, tolls, tomorrow, unlit, washed, type BState } from '../src/engine/board.ts';
import { inRing, MARKET, NEXT, ringOf } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
const all = inRing(1).map(x => x.id), out = (crew: HeroId[] = ['R', 'B']): BState => { const s = play(newBoard(11, crew), { type: 'setOut' }).state; s.awake = []; s.snares = null as never; s.shut = null as never; s.tasks = []; for (const k of crew) hero(s, k).at = '1:4'; return s; };
/** Ends rounds until the dark has come in once more. Everybody has plenty of health, and nothing else is awake. */
const rise = (s: BState) => { s = structuredClone(s); s.round = 30; return play(s, { type: 'endRound' }); };

test('every place in Ring 1 belongs to one part, and each part that is left is still one piece', () => {
  const s = out(); assert.equal(new Set([...CHAPTER.wall, ...CHAPTER.middle]).size, CHAPTER.wall.length + CHAPTER.middle.length); assert.ok([...CHAPTER.wall, ...CHAPTER.middle].every(id => all.includes(id)));
  for (const deepest of [3, 2, 1]) { const left = all.filter(id => depthOf(s, id) <= deepest), seen = new Set<string>(); const go = (id: string) => { if (seen.has(id)) return; seen.add(id); for (const n of NEXT[id]) if (left.includes(n)) go(n); }; go(NEXT[MARKET][0]); assert.equal(seen.size, left.length, `part ${deepest}`); }
});
test('the dark takes the streets by the wall first, and nobody can walk or search there after', () => {
  const s = out(), at = CHAPTER.wall[1]; assert.ok(atRisk(s, at)); assert.ok(!atRisk(s, '1:4')); s.awake = [CHAPTER.wall[2]]; const r = rise(s), n = r.state;
  assert.ok(r.events.some(e => e.type === 'seaRises' && e.streets)); assert.equal(n.phase, 'dive'); assert.equal(n.awake.length, 0); assert.ok(CHAPTER.wall.every(id => sunk(n, id) && !searchable(n, id) && !route(n, 'R', id))); assert.ok(CHAPTER.middle.every(id => !sunk(n, id) && atRisk(n, id)));
});
test('whoever stands there loses a gem to find the way, or gets hurt, and lands in the next streets', () => {
  const s = out(), at = CHAPTER.wall[1]; Object.assign(hero(s, 'R'), { at, gems: 2, hp: 6 }); Object.assign(hero(s, 'B'), { at, gems: 0, hp: 6 }); const n = rise(s).state;
  assert.equal(hero(n, 'R').gems, 1); assert.equal(hero(n, 'R').hp, 6); assert.ok(hero(n, 'B').hp < 6); for (const k of ['R', 'B'] as const) { assert.equal(hero(n, k).at, washed(s, at)); assert.equal(ringOf(hero(n, k).at), 1); assert.ok(!sunk(n, hero(n, k).at)); }
});
test('somebody who fell there is dragged along with empty hands, and never lost to a few streets', () => {
  const s = out(), at = CHAPTER.wall[1]; Object.assign(hero(s, 'B'), { at, gems: 3, hp: 0 }); hero(s, 'R').at = '1:4'; const n = rise(s).state; assert.ok(!hero(n, 'B').lost); assert.equal(hero(n, 'B').gems, 0); assert.ok(!sunk(n, hero(n, 'B').at));
});
test('a bright sun keeps the middle streets, a dim one the streets close by, and a low one nothing', () => {
  for (const [sun, left] of [['bright', 2], ['dimming', 1], ['guttering', 0]] as const) { let s = out(); s.sun = sun; for (const k of s.crew) Object.assign(hero(s, k), { at: '1:4', gems: 5 }); for (let i = 0; i < 3 && s.phase === 'dive'; i++) s = rise(s).state; assert.equal(s.edge, left, sun); assert.equal(s.phase, 'choose', 'the third time, the night is over'); }
});
test('under a low sun the streets close to the city need no light, and the rest do', () => {
  const s = out(); s.sun = 'guttering'; hero(s, 'R').at = '1:4'; hero(s, 'B').at = '1:0'; assert.ok(!unlit(s, '1:4')); assert.ok(!coming(s).some(x => x.type === 'dark' || x.type === 'light')); hero(s, 'B').at = '1:3'; assert.ok(unlit(s, '1:3')); assert.ok(coming(s).some(x => x.type === 'dark' && x.heroes.includes('B') && x.heroes.length === 1));
});
test('once the gate is open, the dark takes whole rings again', () => {
  const s = out(); s.chapter!.opened = 1; s.open = 2; assert.equal(depthOf(s, CHAPTER.wall[0]), 1); const r = rise(s); assert.ok(r.events.some(e => e.type === 'seaRises' && !e.streets)); assert.ok(all.every(id => !sunk(r.state, id)));
});
test('the sun is never out after one bad night, only after two', () => {
  const s = out(); s.fed = 0; for (const sun of ['bright', 'dimming'] as const) { s.sun = sun; assert.equal(tomorrow(s), 'guttering'); } s.sun = 'guttering'; assert.equal(tomorrow(s), 'out'); s.fed = 1; assert.equal(tomorrow(s), 'guttering');
});
test('under a low sun the gods wait: no health for a debt, and no new debt', () => {
  let s = out(); for (const k of s.crew) Object.assign(hero(s, k), { at: '1:4', gems: 0, debt: 2 }); for (let i = 0; i < 3 && s.phase === 'dive'; i++) s = rise(s).state; assert.equal(s.phase, 'choose'); const max = hero(s, 'R').max, owed = hero(s, 'R').debt; assert.deepEqual([...tolls(s).wait].sort(), ['B', 'R']);
  s = play(s, { type: 'finish' }).state; assert.equal(s.sun, 'guttering'); assert.equal(hero(s, 'R').max, max); s = play(s, { type: 'nextNight' }).state; assert.equal(hero(s, 'R').debt, owed); assert.ok(seaNeeds(s) > 6);
});
test('debts and sold years never leave a hero with less than 3 health for good', () => {
  const s = newBoard(11, ['R', 'B']); hero(s, 'R').max = CHAPTER.least; assert.ok(!canAge(s, 'R')); assert.ok(!legal(s).some(a => a.type === 'buy' && a.hero === 'R' && a.pay === 'year')); assert.ok(legal(s).some(a => a.type === 'buy' && a.hero === 'B' && a.pay === 'year'));
  s.fed = 99; s.phase = 'choose'; for (const k of s.crew) hero(s, k).debt = 1; const t = tolls(s); assert.deepEqual(t.wait, ['R']); assert.deepEqual(t.toll, ['B']);
});
test('the Hollow Guest only takes gems a hero already had when the round began', () => {
  const s = out(['R']); s.awake = ['1:4']; s.still = { '1:4': { kind: 'guest', took: 0 } } as BState['still']; Object.assign(hero(s, 'R'), { at: '1:4', gems: 1, fresh: 1 }); assert.ok(!coming(s).some(x => x.type === 'steal')); hero(s, 'R').gems = 2; assert.ok(coming(s).some(x => x.type === 'steal'));
  const n = play(s, { type: 'endRound' }).state; assert.equal(hero(n, 'R').gems, 1); assert.equal(hero(n, 'R').fresh, 0);
});
test('a boss fight takes about two visits for every size of crew', () => { let last = 0; for (let n = 1; n <= 9; n++) { const { hits } = CHAPTER.boss[n]; assert.ok(hits > last && hits <= 3.5 * n + 3, `${n}: ${hits}`); last = hits; } assert.equal(bossOf(out()).hits, CHAPTER.boss[2].hits); });
test('a night saved before the dark came street by street still opens', () => { const s = out(); s.edge = 1; s.rises = 2; hero(s, 'R').at = CHAPTER.wall[0]; const n = mend(JSON.parse(JSON.stringify(s)))!; assert.ok(n); assert.ok(!sunk(n, hero(n, 'R').at), 'nobody opens a game inside the dark'); });
