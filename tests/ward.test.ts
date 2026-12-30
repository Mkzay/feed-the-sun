/** Ring 2, the Pale Ward: the Matron's rounds, the Soft Sleep, the ward lamps, and its own dangers. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, CHAPTER, WARD, bossAt, bossOf, clearing, closed, dozing, endanger, enemyAt, glows, hero, legal, lit, matronAt, matronSeen, mend, newBoard, nextClue, play, quest, resting, told, unlit, waysOf, type BState, type Snare } from '../src/engine/board.ts';
import { LENGTH, LINKS, MARKET, WAYS, endsOf, inRing, ringOf, roadOf, steps } from '../src/engine/board-map.ts';
import { distances, fair, wayIn, worthShutting, WORTH } from '../src/engine/roads.ts';
import { lengthOf, road } from '../src/content/world.ts';
import { PLACE } from '../src/content/board-text.ts';
import type { HeroId } from '../src/engine/types.ts';
import { playWard, wardStart } from './ward-plan.ts';
/** A quiet night in Ring 2, with everybody at its first place. */
function out(crew: HeroId[] = ['R'], at: string = WARD.in, f: (s: BState) => void = () => {}): BState { const s = play(wardStart(5, crew), { type: 'setOut' }).state; Object.assign(s, { snares: {}, shut: [], awake: [], still: {}, trod: [], scouted: [] }); for (const k of crew) Object.assign(hero(s, k), { at, actions: 4, hp: 5, gems: 3 }); f(s); return s; }
const end = (s: BState) => { let x = play(s, { type: 'endRound' }); if (x.state.phase === 'pain') { const y = play(x.state, { type: 'skipPain' }); x = { state: y.state, events: [...x.events, ...y.events] }; } return x; };
const can = (s: BState, t: string) => legal(s).filter(a => a.type === t);

test('Ring 2 is bigger than Ring 1, every place has its own name, and every road is as long as it looks', () => {
  const all = inRing(2); assert.equal(all.length, 34); assert.ok(all.length > inRing(1).length); assert.equal(new Set(all.map(x => PLACE[x.id].name)).size, 34); for (const x of all) assert.ok(PLACE[x.id].look.length > 10 && PLACE[x.id].icon.includes('<svg'), x.id);
  for (const l of LINKS) if (l.kind === 'path' && ringOf(l.a) === 2) assert.ok(Math.abs(LENGTH[`${l.a}>${l.b}`] - lengthOf(road(l.a, l.b)) * 1000) < 2, l.a + ' to ' + l.b); assert.equal(wayIn(2), WARD.in); assert.equal(steps(WARD.gate, '3:0'), 1);
  for (const w of ['chute', 'back', 'ladder'] as const) { const { near, far } = WAYS[w]; assert.ok(steps(near, far) >= 3, w); assert.equal(steps(near, far, [w]), 1); }
});
test('the promises hold in Ring 2: a way back at most 3 places longer, and every place in reach', () => {
  const { all } = worthShutting(2); assert.ok(all.filter(r => fair(2, [r])).length >= 20); for (const r of all) assert.ok(endsOf(r).every(id => ringOf(id) === 2));
  for (let seed = 1; seed <= 200; seed++) { const s = wardStart(seed, ['R', 'B']); s.shut = []; endanger(s, 2, { trap: 0, ambush: 0, awake: 0, road: 1 + seed % 5 }); const cut = s.shut!.map(x => x.road), was = distances(WARD.in, 2, []), now = distances(WARD.in, 2, cut); for (const { id } of inRing(2)) assert.ok(now[id] - was[id] <= WORTH.farther, `${id} on ${seed}`); }
});
test('opening Ring 1’s gate starts the story of Ring 2, also in games saved before it had one', () => {
  const s = wardStart(3, ['R']); assert.equal(told(s), 2); assert.equal(quest(s), 'rounds'); assert.equal(s.ward!.route.length, WARD.stops); assert.equal(new Set(s.ward!.route).size, WARD.stops); assert.equal(told(newBoard(1, ['R'])), 1);
  const old = structuredClone(s); delete old.ward; old.phase = 'dawn'; const back = mend(old)!; assert.equal(told(back), 0); const n = play(back, { type: 'nextNight' }).state; assert.equal(told(n), 2); old.open = 3; const past = play(mend(old)!, { type: 'nextNight' }).state; assert.equal(told(past), 3, 'a gate that is already open stays open'); assert.ok(past.open >= 3 && past.ward!.opened && past.archive);
});
test('the Matron’s round is never far to walk, and always ends where it began', () => { for (let g = 1; g <= 80; g++) { const r = wardStart(g, ['R']).ward!.route; for (let i = 0; i < r.length; i++) { const d = steps(r[i], r[(i + 1) % r.length]); assert.ok(d >= 1 && d <= 4, `${r} on ${g}`); assert.notEqual(r[i], WARD.gate); } } });
test('every fourth place shows a stop, two a night, and three stops show where the Matron is', () => {
  let s = out(); const ids = inRing(2).map(x => x.id).filter(id => !s.ward!.route.includes(id)); assert.equal(nextClue(s), CHAPTER.clueEvery); assert.equal(matronSeen(s), null); let told_ = 0;
  for (const id of ids.slice(0, 12)) { Object.assign(hero(s, 'R'), { at: id, actions: 3, gems: 0, hp: 5 }); s.awake = []; const a = can(s, 'search')[0]; if (!a) continue; const x = play(s, a); told_ += x.events.filter(e => e.type === 'stopKnown').length; s = x.state; s.phase = 'dive'; s.fight = null; } assert.equal(told_, 2); assert.equal(s.ward!.known.length, 2); assert.equal(nextClue(s), 0);
  s.ward!.known = s.ward!.route.slice(0, 3); assert.equal(quest(s), 'matron'); assert.equal(matronSeen(s)!.at, matronAt(s)); assert.equal(matronSeen(s)!.next, matronAt(s, 1));
});
test('the Matron walks on every round, and always gives the key to whoever asks', () => {
  const s = out(['R', 'B'], WARD.in, s => { s.ward!.known = s.ward!.route.slice(0, 3); }), next = matronAt(s, 1)!; hero(s, 'R').at = next; const x = end(s); assert.equal(matronAt(x.state), next); assert.ok(x.events.some(e => e.type === 'rounds' && e.at === next)); assert.ok(!x.events.some(e => e.type === 'tucked'), 'nobody who knows the rounds is put to bed');
  const ask = can(x.state, 'askKey'); assert.deepEqual(ask.map(a => 'hero' in a && a.hero), ['R']); const y = play(x.state, ask[0]); assert.ok(y.state.ward!.met); assert.equal(bossAt(y.state), WARD.gate); assert.equal(quest(y.state), 'boss'); assert.equal(matronAt(y.state), null); assert.equal(hero(y.state, 'R').actions, hero(x.state, 'R').actions - 1);
});
test('before you know the rounds, being found means being put to bed', () => { const s = out(); hero(s, 'R').at = matronAt(s, 1)!; hero(s, 'R').hp = 3; const full = hero(end(out()).state, 'R').actions, x = end(s); assert.ok(x.events.some(e => e.type === 'tucked')); assert.equal(hero(x.state, 'R').hp, 3 + WARD.tuck); assert.equal(x.state.ward!.known.length, 1); const y = end(x.state); assert.equal(hero(y.state, 'R').actions, full - 1); });
test('the same place twice and you fall asleep, unless a friend is beside you or an enemy is', () => {
  const at = '2:10', s = out(['R', 'B'], at); s.ward!.route = s.ward!.route.map(x => x === at ? '2:33' : x); s.sun = 'bright'; hero(s, 'B').at = '2:7'; let a = end(s).state; assert.deepEqual(dozing(a).sort(), ['B', 'R'].sort()); const x = end(a); assert.equal(x.events.filter(e => e.type === 'dozes').length, 2);
  hero(a, 'B').at = at; assert.deepEqual(dozing(a), []); hero(a, 'B').at = '2:9'; assert.deepEqual(dozing(a), ['R']); a = structuredClone(a); a.awake = [at]; assert.deepEqual(dozing(a), []); const one = out(['R'], '1:4'); assert.deepEqual(dozing(end(one).state), [], 'Ring 1 never puts anybody to sleep');
});
test('resting heals more here', () => { const s = out(['R'], '2:3'); s.rests = ['2:3']; hero(s, 'R').hp = 1; assert.equal(hero(play(s, { type: 'rest', hero: 'R' }).state, 'R').hp, Math.min(hero(s, 'R').max, 1 + BOARD.rest + WARD.rest)); });
test('a ward lamp lights its own place and the ones beside it, for everyone, until morning', () => {
  const at = WARD.lamps[0], s = out(['R'], at); s.sun = 'dimming'; assert.ok(lit(s) < 2); assert.ok(unlit(s, at)); const a = can(s, 'kindle')[0]; assert.ok(a); const x = play(s, a).state; assert.equal(hero(x, 'R').gems, 3 - WARD.lamp); for (const { id } of inRing(2)) assert.equal(glows(x, id), id === WARD.in || steps(at, id) <= 1, id); assert.ok(!end(x).events.some(e => e.type === 'light' || e.type === 'dark')); assert.equal(can(x, 'kindle').length, 0);
  const n = structuredClone(x); n.phase = 'dawn'; assert.deepEqual(play(n, { type: 'nextNight' }).state.ward!.lamps, []); const b = out(['R'], at); b.sun = 'bright'; assert.equal(can(b, 'kindle').length, 0, 'nobody needs one when the sun is bright');
});
test('each trap does what it says', () => {
  const step = (what: Snare, f: (s: BState) => void = () => {}) => { const s = out(['R'], WARD.in, s => { s.snares = { '2:8': what }; hero(s, 'R').hp = 3; f(s); }); return play(s, { type: 'walk', hero: 'R', to: '2:8' }); };
  assert.equal(hero(step('jar').state, 'R').hp, 2); const bed = step('bed').state; assert.equal(hero(bed, 'R').hp, 3 + WARD.tuck); assert.ok(hero(bed, 'R').slow); const cord = step('cord', s => { s.awake = ['2:33']; }); const h = cord.events.find(e => e.type === 'hunts'); assert.ok(h?.type === 'hunts' && h.path.length === 2); assert.ok(steps(h.to, '2:8') < steps('2:33', '2:8')); assert.ok(!step('cord').events.some(e => e.type === 'hunts'));
});
test('clearing a road costs more here, and pays more', () => { const r = worthShutting(2).all[0], [a] = endsOf(r), s = out(['R'], a, s => { s.shut = [{ road: r, what: 'beds', found: true }]; hero(s, 'R').gems = 0; }); assert.deepEqual(clearing(s.shut![0]), { cost: 2, pays: 2 }); const x = play(s, can(s, 'dismantle')[0]).state; assert.equal(hero(x, 'R').actions, 2); assert.equal(hero(x, 'R').gems, 2); assert.deepEqual(x.shut, []); void roadOf; });
test('a night can start at the open gate whatever the sun does, but not before it is open', () => { const s = wardStart(4, ['R']); s.sun = 'guttering'; const far = legal(s).find(a => a.type === 'setOut' && 'far' in a)!; assert.ok(far); assert.equal(hero(play(s, far).state, 'R').at, CHAPTER.gate); assert.ok(!legal(newBoard(2, ['R'])).some(a => a.type === 'setOut' && 'far' in a)); });
test('hits on the last gate count from night to night, and then it is open for good', () => {
  for (const crew of [['R'], ['R', 'B', 'L'], ['P', 'W', 'D', 'U', 'Q', 'H']] as HeroId[][]) { let s = out(crew, WARD.gate, s => { s.ward!.met = true; s.ward!.landed = bossOf(s).hits - 1; }); s.sun = 'bright'; hero(s, crew[0]).devour = 9; assert.ok(enemyAt(s, WARD.gate)); const x = play(s, { type: 'fight', hero: crew[0] }); assert.ok(x.events.some(e => e.type === 'opened' && e.ring === 3)); s = x.state; assert.ok(s.ward!.opened); assert.ok(s.archive); assert.equal(told(s), 3); assert.equal(quest(s), 'vaults'); assert.equal(s.open, 3); assert.ok(closed(s)); assert.deepEqual(s.chapter!.owed.sort(), [...crew].sort()); }
});
test('practice games of Ring 2 can always be finished, and most crews get through', () => { let open = 0; const all = [[1, ['R']], [2, ['R', 'B']], [3, ['R', 'B', 'L']], [4, ['R', 'P']], [5, ['R']], [6, ['W', 'B']]] as [number, HeroId[]][]; for (const [g, crew] of all) { const x = playWard(g, crew); assert.ok(!x.stuck); if (x.opened) open++; } assert.ok(open >= 4, `${open} of ${all.length}`); void waysOf; void resting; void MARKET; });
