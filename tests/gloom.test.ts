import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, bossAt, coming, hero, legal, newBoard, oddsAt, play, route, sunk, type BState } from '../src/engine/board.ts';
import { inRing } from '../src/engine/board-map.ts';

/** Ring 1 with the streets by the wall already gone, and nothing else going on. */
const dusk = (gems: number, at = CHAPTER.middle[0]): BState => { const s = play(newBoard(5, ['R', 'B']), { type: 'setOut' }).state; s.edge = 2; s.sun = 'dimming'; s.awake = []; s.snares = {}; s.trod = []; s.shut = []; s.round = 1; for (const k of s.crew) Object.assign(hero(s, k), { at, gems, actions: 6 }); return s; };
const near = inRing(1).map(x => x.id).find(id => !CHAPTER.wall.includes(id) && !CHAPTER.middle.includes(id))!;
const way = (s: BState) => CHAPTER.wall.find(id => id !== CHAPTER.gate && route(s, 'R', id))!;

test('without a gem nobody can walk into a street the dark has taken', () => {
  const s = dusk(0); assert.ok(CHAPTER.wall.every(id => sunk(s, id))); assert.equal(way(s), undefined);
  assert.ok(!legal(s).some(a => a.type === 'walk' && a.hero === 'R' && sunk(s, a.to)));
});

test('with a gem they can, and a search there wakes things more easily', () => {
  const s = dusk(2), to = way(s); assert.ok(to); const go = legal(s).find(a => a.type === 'walk' && a.hero === 'R' && sunk(s, a.to)); assert.ok(go && go.type === 'walk');
  const there = play(s, go).state; assert.equal(hero(there, 'R').at, go.to); assert.ok(legal(there).some(a => a.type === 'search' && a.hero === 'R'));
  const lit_ = structuredClone(there); lit_.edge = 3; assert.equal(oddsAt(there, go.to, 'R').enemy, oddsAt(lit_, go.to, 'R').enemy + CHAPTER.gloom);
});

test('each hero in the dark burns 1 gem a round, and is swept out without one', () => {
  let s = dusk(2); const to = way(s); hero(s, 'R').at = to; hero(s, 'R').gems = 1; hero(s, 'B').at = CHAPTER.middle[0]; const hp = hero(s, 'R').hp;
  assert.ok(coming(s).some(c => c.type === 'darkToll' && c.hero === 'R' && c.pays)); assert.ok(!coming(s).some(c => c.type === 'darkToll' && c.hero === 'B'));
  let r = play(s, { type: 'endRound' }); assert.equal(r.events.filter(e => e.type === 'darkToll').length, 1); assert.equal(hero(r.state, 'R').gems, 0);
  s = r.state; s.awake = []; hero(s, 'R').at = to; s.edge = 2; assert.ok(coming(s).some(c => c.type === 'darkToll' && !c.pays));
  assert.ok(legal(s).some(a => a.type === 'walk' && a.hero === 'R'), 'they can still walk out'); r = play(s, { type: 'endRound' }); assert.ok(r.events.some(e => e.type === 'swept' && e.hero === 'R')); assert.ok(!sunk({ ...r.state, edge: 2 }, hero(r.state, 'R').at)); assert.ok(hero(r.state, 'R').hp < hp);
});

test('the gate is lost in the dark, even with gems', () => {
  const s = dusk(5); s.chapter!.found = true; assert.equal(bossAt(s), CHAPTER.gate); assert.ok(sunk(s, CHAPTER.gate)); assert.equal(route(s, 'R', CHAPTER.gate), null);
});

test('when the dark takes everything, nobody is left standing in it', () => {
  const s = dusk(9); s.edge = 1; s.round = 30; s.rises = 1; s.sun = 'out'; hero(s, 'R').at = CHAPTER.wall[0]; hero(s, 'B').at = CHAPTER.middle[0]; const r = play(s, { type: 'endRound' }).state;
  assert.notEqual(r.phase, 'dive'); for (const k of r.crew) assert.ok(r.heroes[k]!.lost || r.heroes[k]!.at === 'M');
});

test('a hero who was brought home while their player was away can set out again', () => {
  const s = dusk(0); s.round = 30; hero(s, 'B').at = near; hero(s, 'R').at = CHAPTER.middle[0]; const r = play({ ...s, away: ['R'] }, { type: 'endRound' }).state;
  assert.equal(r.phase, 'dive'); assert.ok(hero(r, 'R').home && hero(r, 'R').sheltered); const back = play(r, { type: 'comeBack', hero: 'R' }).state; assert.ok(!back.heroes.R!.home && back.heroes.R!.actions > 0); assert.ok(!legal(back).some(a => a.type === 'comeBack'));
  assert.ok(legal(back).some(a => a.type === 'walk' && a.hero === 'R'));
});
