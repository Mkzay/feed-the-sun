import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, coming, goal, hero, legal, lit, mend, newBoard, oddsAt, play, possible, result, route, sizeOf, sunFrom, sunNeeds, up, type BState, type Sun } from '../src/engine/board.ts';
import { LINKS, MARKET, NEXT, SPOTS, inRing, ringOf, steps } from '../src/engine/board-map.ts';
import { RULES } from '../src/engine/rules.ts';
import type { HeroId } from '../src/engine/types.ts';
export const CREWS: HeroId[][] = [['R'], ['B'], ['L'], ['R', 'B'], ['R', 'L'], ['B', 'L'], ['R', 'B', 'L']];
const rng = (n: number) => () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
const dive = (seed: number, crew: HeroId[]) => { let s = newBoard(seed, crew); while (s.phase === 'bargain') s = play(s, { type: 'setOut' }).state; return s; };
test('the board joins up: 27, 5 and 5 places, and every one can be reached', () => {
  assert.deepEqual([1, 2, 3].map(r => inRing(r).length), [27, 5, 5]);
  for (const s of SPOTS) { assert.ok(NEXT[s.id].length, s.id); assert.ok(steps(MARKET, s.id) <= 15, s.id + ' is ' + steps(MARKET, s.id)); }
  for (const l of LINKS) assert.ok(Math.abs(ringOf(l.a) - ringOf(l.b)) === (l.kind === 'stairs' ? 1 : 0));
});
function check(s: BState) {
  for (const k of s.crew) { const h = hero(s, k); assert.ok(h.hp >= 0 && h.hp <= h.max); assert.ok(h.gems >= 0 && h.gems <= sizeOf(s).carry); assert.ok(h.actions >= 0 && h.actions <= sizeOf(s).actions); assert.ok(h.debt >= 0); if (h.back) { assert.equal(hero(s, h.back).at, h.at); assert.equal(hero(s, h.back).hp, 0); } if (!h.lost && !h.home) assert.ok(ringOf(h.at) <= s.edge, 'nobody stands where the dark has been'); }
  assert.equal(new Set(s.awake).size, s.awake.length, 'one enemy to a place'); assert.ok(!s.awake.includes(MARKET)); assert.ok(s.gems[1] >= 0 && s.gems[2] >= 0 && s.round <= 20); assert.ok(s.night >= 1 && s.night <= BOARD.nights && s.rises <= BOARD.rises); assert.ok(s.edge >= Math.min(lit(s), 3) || s.phase === 'choose' || s.phase === 'dawn' || s.phase === 'end', 'the dark never takes a lit ring');
}
for (const crew of CREWS) test(`700 random games with ${crew.join('')} always finish and never break a rule`, () => {
  for (let g = 0; g < 700; g++) { const r = rng(g + 1); let s = newBoard(g, crew), n = 0; while (s.phase !== 'end') { const a = legal(s); assert.ok(a.length, 'no dead ends in ' + s.phase); s = play(s, a[Math.floor(r() * a.length)]).state; check(s); assert.ok(n++ < 5000); } result(s); }
});
test('the warning before a round ends is always right', () => {
  for (let g = 0; g < 900; g++) { const r = rng(g + 77); let s = newBoard(g, CREWS[g % 7]), n = 0; while (s.phase !== 'end' && n++ < 400) { const a = legal(s), pick = a[Math.floor(r() * a.length)]; if (pick.type === 'endRound') { const said = coming(s), { state, events } = play(s, pick); if (state.phase !== 'pain') { const saw = events.slice(0, events.findIndex(e => e.type === 'roll')); assert.deepEqual(said.filter(x => x.type === 'strike').map(x => x.hero), saw.filter(e => e.type === 'strikes').map(e => e.hero)); assert.deepEqual(said.filter(x => x.type === 'hunt').map(x => x.to), saw.filter(e => e.type === 'hunts').map(e => e.to)); assert.deepEqual(said.filter(x => x.type === 'light').map(x => x.hero), saw.filter(e => e.type === 'light').map(e => e.hero)); } s = state; } else s = play(s, pick).state; } }
});
test('in the Market anyone can buy in any order, once each, and the crew leaves when it wants to', () => {
  let s = newBoard(2, ['R', 'B', 'L']); s = play(s, { type: 'buy', hero: 'L', god: 'A', pay: 'year' }).state; assert.equal(s.phase, 'bargain'); assert.equal(hero(s, 'L').god, 'A'); assert.ok(!legal(s).some(a => a.type === 'buy' && (a.hero === 'L' || a.god === 'A')));
  s = play(s, { type: 'buy', hero: 'R', god: 'V', pay: 'memory', forget: 'B' }).state; assert.equal(s.phase, 'bargain'); s = play(s, { type: 'setOut' }).state; assert.equal(s.phase, 'dive'); assert.equal(hero(s, 'B').god, null);
});
test('one hero gets four actions, two get three, three get two', () => { for (const [crew, n] of [[['R'], 4], [['R', 'B'], 3], [['R', 'B', 'L'], 2]] as [HeroId[], number][]) assert.equal(hero(dive(1, crew), 'R').actions, n); });
test('one action walks two places, and nobody walks past an enemy', () => {
  let s = dive(1, ['R', 'B']); s = play(s, { type: 'walk', hero: 'R', to: '1:0' }).state; assert.equal(hero(s, 'R').actions, 2);
const can = (to: string) => legal(s).some(a => a.type === 'walk' && a.hero === 'R' && a.to === to), cost = (to: string) => route(s, 'R', to)?.cost ?? Infinity;
  s.awake = []; assert.equal(steps('1:0', '1:18'), 2); assert.ok(can('1:18')); assert.equal(cost('1:18'), 1);
  s.awake = ['1:2']; assert.ok(can('1:2'), 'you can walk up to an enemy'); assert.ok(cost('1:18') > 1, 'but not through it');
});
test('an awake enemy follows a hero who is close', () => { let s = dive(3, ['R']); s = play(s, { type: 'walk', hero: 'R', to: '1:0' }).state; s.awake = ['1:2']; s = play(s, { type: 'endRound' }).state; assert.deepEqual(s.awake, ['1:0']); assert.equal(hero(s, 'R').hp, 6); const next = coming(s)[0]; assert.equal(next.type, 'strike'); });
test('a place never promises more gems than its ring has left', () => { const s = dive(4, ['R']); s.gems[1] = 1; for (const x of inRing(1)) assert.equal(oddsAt(s, x.id).finds, 1); });
test('the crew is told when the goal is out of reach', () => { const s = dive(4, ['R']); assert.equal(possible(s), Infinity); s.edge = 1; s.gems[1] = 2; assert.equal(possible(s), 2); });
test('friends on the same place help, unless one was sold', () => {
  let s = dive(5, ['R', 'B']); for (const k of ['R', 'B'] as const) s = play(s, { type: 'walk', hero: k, to: '1:0' }).state; s.awake = ['1:0'];
  const roll = (x: BState) => play(x, { type: 'fight', hero: 'R' }).events.find(e => e.type === 'roll') as { bonus: number }; assert.equal(roll(s).bonus, 1); hero(s, 'R').sold.push('B'); assert.equal(roll(s).bonus, 0);
});
test('a fallen hero can be carried home, slowly', () => {
  let s = dive(6, ['R', 'B']); for (const k of ['R', 'B'] as const) s = play(s, { type: 'walk', hero: k, to: '1:0' }).state; hero(s, 'R').hp = 0; s = play(s, { type: 'lift', hero: 'B', friend: 'R' }).state; assert.ok(!legal(s).some(a => a.type === 'walk' && a.to === MARKET)); s = play(s, { type: 'walk', hero: 'B', to: '1:4' }).state; assert.equal(hero(s, 'R').at, '1:4');
  s = play(s, { type: 'endRound' }).state; if (s.phase === 'pain') s = play(s, { type: 'skipPain' }).state; s = play(s, { type: 'walk', hero: 'B', to: MARKET }).state; assert.ok(hero(s, 'R').home && !hero(s, 'R').lost); assert.equal(s.phase, 'choose');
});
test('the numbers the Rules show are real', () => { assert.equal(RULES.debt, 2); assert.ok(up(dive(1, ['L']), 'L')); });
/** A night with the sun at a chosen stage, one hero standing somewhere, and the dark certain to come in. */
const night = (sun: Sun, at: string, crew: HeroId[] = ['R'], late = true) => { const s = dive(8, crew); s.sun = sun; s.open = 3; s.awake = []; if (late) s.round = 11; for (const k of crew) Object.assign(hero(s, k), { at, gems: 4 }); return s; };
const end = (s: BState) => { let x = play(s, { type: 'endRound' }); if (x.state.phase === 'pain') x = play(x.state, { type: 'skipPain' }); return x; };
test('a lit ring costs no gems for light, and an unlit one does', () => {
  for (const [sun, at, burns] of [['bright', '2:1', 0], ['bright', '3:1', 1], ['dimming', '1:5', 0], ['dimming', '2:1', 1], ['guttering', '1:5', 1]] as [Sun, string, number][]) { const s = night(sun, at, ['R'], false); assert.equal(coming(s).filter(x => x.type === 'light').length, burns, sun + ' ' + at); assert.equal(hero(end(s).state, 'R').gems, 4 - burns, sun + ' ' + at); }
});
test('the dark never takes a ring the sun is lighting', () => {
  let s = night('bright', '2:1'); let x = end(s); assert.equal(x.state.edge, 2); assert.ok(x.events.some(e => e.type === 'seaRises' && e.ring === 3)); x = end(x.state); assert.equal(x.state.edge, 2); assert.ok(x.events.some(e => e.type === 'lightHolds' && !e.last)); assert.equal(hero(x.state, 'R').gems, 4); assert.equal(hero(x.state, 'R').hp, 6);
  s = night('guttering', '1:5'); s.edge = 1; s.rises = 2; x = end(s); assert.ok(x.events.some(e => e.type === 'swept')); assert.equal(x.state.choosing!.pool, 0);
});
test('when the night ends, everyone standing in the light walks home with what they carry', () => { const s = night('dimming', '1:5', ['R', 'L']); s.edge = 1; s.rises = 2; const x = end(s); assert.equal(x.state.phase, 'choose'); assert.equal(x.state.choosing!.pool, 8); });
test('a hero who falls in the light is found in the morning with empty hands; beyond it, they are lost', () => {
  const s = night('dimming', '1:5', ['R', 'L']); s.edge = 1; s.rises = 2; hero(s, 'L').hp = 0; let x = end(s); assert.ok(!hero(x.state, 'L').lost); assert.equal(x.state.choosing!.pool, 4); const t = night('dimming', '2:1', ['R', 'L']); t.edge = 2; t.rises = 1; hero(t, 'L').hp = 0; x = end(t); assert.ok(hero(x.state, 'L').lost);
});
test('what the sun is fed decides how far it lights the next night', () => {
  assert.deepEqual([0, 1, 3, 4, 7, 9].map(n => sunFrom(n, 7)), ['out', 'guttering', 'guttering', 'dimming', 'bright', 'bright']);
  let s = night('dimming', '1:5'); s.edge = 1; s.rises = 2; hero(s, 'R').gems = 9; s = end(s).state; assert.equal(sunNeeds(s), 7); for (let i = 0; i < 7; i++) s = play(s, { type: 'burn' }).state; s = play(s, { type: 'pay', hero: 'R' }).state; s = play(s, { type: 'finish' }).state;
  assert.equal(s.phase, 'dawn'); assert.equal(s.sun, 'bright'); assert.deepEqual(s.dawn!.toll, ['R']); s = play(s, { type: 'nextNight' }).state; assert.equal(s.night, 2); assert.equal(s.open, 2, 'the gate inside the light stays open'); assert.equal(sunNeeds(s), 8); assert.equal(goal(s).debts, 3); assert.equal(hero(s, 'R').max, 5); assert.equal(hero(s, 'R').hp, 5);
});
test('a sun that is fed nothing goes out, and the city falls', () => { let s = night('dimming', '1:5'); s.edge = 1; s.rises = 2; s = play(end(s).state, { type: 'finish' }).state; assert.equal(s.phase, 'end'); assert.ok(!result(s).lives); });
test('a hero who owes four at dawn is taken, and the others go on without them', () => { let s = night('dimming', '1:5', ['R', 'B']); s.edge = 1; s.rises = 2; hero(s, 'B').debt = 4; s = end(s).state; for (let i = 0; i < 6; i++) s = play(s, { type: 'burn' }).state; s = play(s, { type: 'finish' }).state; assert.deepEqual(s.dawn!.taken, ['B']); s = play(s, { type: 'nextNight' }).state; assert.deepEqual(s.crew, ['R']); assert.deepEqual(result(s).lost, ['B']); });
test('a game saved before the sun had stages still opens and can be finished', () => {
  const { sun: _a, fed: _b, gone: _c, dawn: _d, night: _e, rises: _f, ...rest } = dive(3, ['R', 'B']); let s = mend({ ...rest, version: 2, sun: 6 })!, n = 0; assert.equal(s.sun, 'dimming'); const r = rng(5); while (s.phase !== 'end') { const a = legal(s); s = play(s, a[Math.floor(r() * a.length)]).state; check(s); assert.ok(n++ < 5000); } assert.equal(mend({ version: 1 }), null);
});
