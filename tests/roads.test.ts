/** Shut roads, taking them apart, and one system for the dangers of every night. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, DANGER, SHUT, blind, blockAt, coming, detour, dismantlable, doorsteps, endanger, hero, isSoft, legal, mix, newBoard, personAt, play, roadsOf, route, shutKnown, waysOf, type BState, type Block, type BlockId, type DangerId } from '../src/engine/board.ts';
import { LINKS, MARKET, NEXT, WAY_IDS, endsOf, inRing, nextTo, pathTo, ringOf, roadOf, steps, type Ring } from '../src/engine/board-map.ts';
import { SHARED, WORTH, distances, fair, wayIn, worthShutting } from '../src/engine/roads.ts';
import { chapterPlan } from './chapter-plan.ts';
import { roadsPlan } from './roads-plan.ts';
import { ground, road, signOn, type Point } from '../src/content/world.ts';
import type { HeroId } from '../src/engine/types.ts';
const only = (x: Partial<Record<DangerId, number>>) => ({ trap: 0, road: 0, ambush: 0, awake: 0, ...x });
/** Out on the second night with one road shut, and nothing else in the streets. */
function shut(a: string, b: string, what: BlockId = 'net', crew: HeroId[] = ['R'], at = '1:4'): BState {
  const s = play(newBoard(5, crew), { type: 'setOut' }).state; s.night = 2; s.snares = {}; s.trod = []; s.scouted = []; s.awake = []; s.chapter!.finds = undefined as never; s.shut = [{ road: roadOf(a, b), what, found: false }]; for (const k of crew) { hero(s, k).at = at; hero(s, k).actions = 4; } return s;
}
const found = (s: BState) => { s.shut![0].found = true; return s; }, walk = (s: BState, to: string, k: HeroId = 'R') => play(s, { type: 'walk', hero: k, to });

test('every ring has a way in, and only roads worth a longer walk are ever shut', () => {
  assert.equal(wayIn(1), MARKET); assert.equal(wayIn(2), '2:0'); const { all, busy } = worthShutting(1), roads = LINKS.filter(l => l.kind === 'path').map(l => roadOf(l.a, l.b));
  assert.equal(all.length, 16); assert.equal(busy.length, 5); for (const r of all) { assert.ok(roads.includes(r)); assert.ok(!endsOf(r).includes(MARKET), 'the road from the city gate is never shut'); assert.ok(fair(1, [r])); } for (const r of busy) assert.ok(all.includes(r));
});
test('the promises hold on 600 nights: a way home at most 3 places longer, and every place in reach', () => {
  for (let seed = 1; seed <= 600; seed++) {
    const s = newBoard(seed, ['R', 'B']); s.night = 2; const ways = WAY_IDS.filter((_, i) => seed >> i & 1); s.chapter!.finds!.ways = ways; endanger(s, 1, only({ road: 1 + seed % 5 })); const cut = s.shut!.map(x => x.road); assert.equal(cut.length, 1 + seed % 5); assert.equal(new Set(cut).size, cut.length);
    for (const open of [[], ways]) { const was = distances(MARKET, 1, open), now = distances(MARKET, 1, [...open, ...cut]); for (const { id } of inRing(1)) assert.ok(now[id] - was[id] <= WORTH.farther, `${id} on ${seed}`); }
    const inside = distances('1:0', 1, cut); for (const { id } of inRing(1)) assert.ok(id in inside, 'enemies and friends can still meet without going through the city');
    const busy = s.shut!.filter(x => worthShutting(1).busy.includes(x.road)).length; assert.ok(busy >= Math.min(SHUT.busy, cut.length)); assert.equal(s.shut!.filter(x => isSoft(x.what)).length, Math.round(cut.length * SHUT.soft)); assert.ok(s.shut!.every(x => !x.found));
  }
});
test('a shut road is closed both ways, for walks, for distances and for what you can see', () => {
  const road = roadOf('1:0', '1:2'); assert.equal(roadOf('1:2', '1:0'), road); assert.ok(!nextTo('1:0', [road]).includes('1:2') && !nextTo('1:2', [road]).includes('1:0')); assert.equal(steps('1:0', '1:2'), 1); assert.ok(steps('1:0', '1:2', [road]) > 1); assert.ok(NEXT['1:0'].includes('1:2'), 'the painted map never changes');
  assert.ok(nextTo('1:5', ['canal', road]).includes('1:9'), 'shortcuts and shut roads work together'); assert.deepEqual(pathTo('1:0', '1:2'), ['1:2']);
});
test('nobody knows about a shut road until somebody stands at one end of it', () => {
  const s = shut('1:0', '1:2'); assert.deepEqual(shutKnown(s), []); assert.deepEqual([...roadsOf(s)], []); assert.ok(route(s, 'R', '1:2')!.path.includes('1:0')); assert.ok(!detour(s, 'R', '1:2')); assert.ok(blind(s, ['1:0', '1:2']));
  const x = walk(s, '1:0'), e = x.events.find(q => q.type === 'shutRoad'); assert.ok(e?.type === 'shutRoad' && !e.stopped && e.road === roadOf('1:0', '1:2')); assert.ok(blockAt(x.state, '1:2', '1:0')); assert.ok(detour(x.state, 'R', '1:2')); assert.equal(walk(x.state, '1:4').events.filter(q => q.type === 'shutRoad').length, 0, 'only told once');
});
test('walking into one stops you in front of it, and you only pay for the places you walked', () => {
  const s = shut('1:2', '1:13', 'wall'); const r = route(s, 'R', '1:13')!; assert.deepEqual(r.path, ['1:0', '1:2', '1:13']); assert.equal(r.cost, 2); const x = walk(s, '1:13'), e = x.events.find(q => q.type === 'shutRoad');
  assert.equal(hero(x.state, 'R').at, '1:2'); assert.equal(hero(x.state, 'R').actions, 3); assert.ok(e?.type === 'shutRoad' && e.stopped); assert.ok(route(x.state, 'R', '1:13')!.path.length > 1);
});
test('a trap on the way still springs, and stops the walk before the shut road does', () => {
  const s = shut('1:2', '1:13'); s.snares = { '1:2': 'nails' }; const x = walk(s, '1:13'); assert.equal(hero(x.state, 'R').at, '1:2'); assert.ok(x.events.some(q => q.type === 'sprung')); const e = x.events.find(q => q.type === 'shutRoad'); assert.ok(e?.type === 'shutRoad' && !e.stopped);
  const t = shut('1:0', '1:2'); t.snares = { '1:2': 'nails' }; const y = walk(t, '1:2'); assert.equal(hero(y.state, 'R').at, '1:0'); assert.ok(!y.events.some(q => q.type === 'sprung'), 'nothing behind a shut road can be stepped on');
});
test('a friend carried on your back stops there too', () => { const s = shut('1:2', '1:13', 'wall', ['R', 'B']); hero(s, 'B').hp = 0; hero(s, 'R').back = 'B'; const x = walk(s, '1:13'); assert.equal(hero(x.state, 'R').at, '1:2'); assert.equal(hero(x.state, 'B').at, '1:2'); });
test('taking one apart costs an action, pays a gem, always works, and only from beside it', () => {
  const s = found(shut('1:0', '1:2', 'carts')); assert.deepEqual(dismantlable(s, 'R'), []); hero(s, 'R').at = '1:0'; const a = legal(s).find(q => q.type === 'dismantle')!; assert.ok(a); hero(s, 'R').actions = 0; assert.ok(!legal(s).some(q => q.type === 'dismantle')); hero(s, 'R').actions = 1;
  const x = play(s, a); assert.equal(hero(x.state, 'R').actions, 0); assert.deepEqual(x.state.shut, []); assert.ok(x.events.some(q => q.type === 'dismantled')); assert.equal(steps('1:0', '1:2', roadsOf(x.state)), 1);
  for (const what of ['wall', 'hole'] as BlockId[]) { const t = found(shut('1:0', '1:2', what, ['R'], '1:0')); assert.ok(!legal(t).some(q => q.type === 'dismantle'), what); } const foe = found(shut('1:0', '1:2', 'net', ['R'], '1:0')); foe.awake = ['1:0']; assert.ok(!legal(foe).some(q => q.type === 'dismantle'), 'not with an enemy there');
});
test('enemies are stopped too, and the warning before a round ends already knows', () => {
  const s = shut('1:0', '1:2', 'wall', ['R'], '1:0'); s.awake = ['1:2']; const open = structuredClone(s); open.shut = []; assert.ok(coming(open).some(x => x.type === 'hunt' && x.path.length === 1)); const h = coming(s).find(x => x.type === 'hunt'); assert.ok(!h || h.type === 'hunt' && h.path[0] !== '1:0');
  const e = play(s, { type: 'endRound' }).events.find(x => x.type === 'hunts'); assert.equal(!!e, !!h); if (e?.type === 'hunts' && h?.type === 'hunt') assert.deepEqual(e.path, h.path);
});
test('friends on the two sides of a shut road are not beside each other', () => { const s = found(shut('1:0', '1:2', 'wall', ['R', 'B'], '1:0')); hero(s, 'B').at = '1:2'; hero(s, 'R').hp = 2; assert.ok(!legal(play(s, { type: 'endRound' }).state).some(a => a.type === 'takePain')); });
test('Maren’s light shows shut roads from one street farther', () => {
  const plain = shut('1:0', '1:2'); assert.ok(!play(plain, { type: 'walk', hero: 'R', to: '1:5' }).events.some(e => e.type === 'shutRoad')); const s = shut('1:0', '1:2'); hero(s, 'R').gift = 'G'; assert.ok(play(s, { type: 'walk', hero: 'R', to: '1:5' }).events.some(e => e.type === 'shutRoad' && !e.stopped));
});
test('Maren’s harbour light brings a hero home round roads nobody has found', () => { const s = shut('1:0', '1:4', 'wall', ['R'], '1:2'); hero(s, 'R').gift = 'G2'; hero(s, 'R').actions = 1; const x = walk(s, MARKET); assert.equal(hero(x.state, 'R').home, true); });
test('shut roads are hidden from the second night, and never once the gate is open', () => {
  const s = newBoard(9, ['R']); assert.equal(s.shut ?? null, null); endanger(s, 1); assert.equal(s.shut, null); s.night = 2; endanger(s, 1); assert.ok(s.shut); s.chapter!.opened = 2; endanger(s, 1); assert.equal(s.shut, null); assert.equal(s.snares, null);
});
test('a night spends its points, never more, and the mix changes', () => {
  for (const [ring, heroes, points] of [[1, 1, 10], [1, 3, 10], [1, 4, 13], [1, 7, 16], [1, 9, 16], [2, 1, 15], [3, 1, 18]] as [Ring, number, number][]) {
    const kinds = new Set<string>(), s = { seed: 7 + ring * heroes }; let left = 0; for (let i = 0; i < 400; i++) { const n = mix(s, ring, heroes), spent = (Object.keys(n) as DangerId[]).reduce((q, x) => q + n[x] * DANGER.cost[x], 0); assert.ok(spent <= points); left += points - spent; if (ring < DANGER.roams) assert.equal(n.awake, 0, 'nothing walks about in Ring 1 yet'); kinds.add(JSON.stringify(n)); } if (ring < 3) assert.ok(kinds.size > 5, `${kinds.size} mixes`); if (ring < 3) assert.ok(left / 400 < .5, `ring ${ring}, ${heroes} heroes leave ${left / 400}`);
  }
});
test('an enemy that is already walking about starts far from the city, on its own', () => {
  for (let seed = 1; seed < 60; seed++) { const s = newBoard(seed, ['R']); s.night = 2; endanger(s, 1, only({ awake: 1, ambush: 2, trap: 3 })); assert.equal(s.awake.length, 1); const at = s.awake[0]; assert.ok(steps(MARKET, at) >= DANGER.away && at !== CHAPTER.gate && !personAt(s, at) && !s.snares![at]); }
});
test('everybody still knows the way to the city’s doorsteps', () => { const s = found(shut('1:0', '1:4')); assert.deepEqual(doorsteps(s), ['1:4']); assert.deepEqual([...waysOf(s)], []); });
test('games saved before there were shut roads go on as they were', () => { const s = shut('1:0', '1:2'); delete s.shut; delete s.scouted; const x = walk(s, '1:2'); assert.equal(hero(x.state, 'R').at, '1:2'); assert.ok(!blind({ ...s, trod: ['1:2'] }, ['1:0', '1:2'])); });
test('whole chapters with shut roads finish, some roads are found, and some are taken apart', () => {
  let hit = 0, gone = 0, stopped = 0; for (const crew of [['R'], ['R', 'B'], ['R', 'B', 'L']] as HeroId[][]) for (let seed = 1; seed < 9; seed++) { let s = newBoard(seed, crew); for (let i = 0; i < 4000 && s.phase !== 'end'; i++) { const r = play(s, roadsPlan(s, chapterPlan)); for (const e of r.events) { if (e.type === 'shutRoad') { hit++; if (e.stopped) stopped++; } if (e.type === 'dismantled') gone++; } s = r.state; for (const k of s.crew) assert.ok(hero(s, k).actions >= 0); for (const x of (s.shut ?? []) as Block[]) assert.equal(ringOf(endsOf(x.road)[0]), 1); } assert.equal(s.phase, 'end'); }
  assert.ok(hit > 10 && gone > 0 && stopped > 0, `${hit} found, ${stopped} stopped, ${gone} gone`);
});
/** How close the sign on a street comes to its neighbours. */
const sign = (r: string) => { const [a, b] = endsOf(r as never), p = signOn(a, b), far = (q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]); return { p, own: Math.min(...road(a, b).map(far)), street: Math.min(...LINKS.filter(l => l.kind === 'path' && Math.max(ringOf(l.a), ringOf(l.b)) === 1 && roadOf(l.a, l.b) !== r).flatMap(l => road(l.a, l.b).map(far))), place: Math.min(...inRing(1).map(x => far(ground(x.id, 1)))) }; };
const clear = (r: string) => { const s = sign(r); return s.street > .012 && s.place > .02; };
test('the sign for a shut street stands on that street alone, clear of the places', () => {
  for (const r of worthShutting(1).all) { assert.ok(sign(r).own < .02, `${r} is off its street`); assert.ok(clear(r), `the sign on ${r} is too close to something`); }
  for (const r of SHARED) assert.ok(!clear(r), `${r} has room for a sign now, so it can be shut again`);
});
