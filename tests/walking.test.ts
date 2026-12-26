import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LENGTH, LINKS, MARKET, inRing, pathTo, steps } from '../src/engine/board-map.ts';
import { ground, journey, lengthOf, road, span } from '../src/content/world.ts';
import { BOARD, blocked, legal, threeNights, play, route } from '../src/engine/board.ts';

const ids = inRing(1).map(s => s.id), trip = (from: string, path: string[]) => { let n = 0, at = from; for (const to of path) { n += LENGTH[`${at}>${to}`] ?? LENGTH[`${to}>${at}`]; at = to; } return n; };
const out = (crew: ('R' | 'B' | 'L')[] = ['R']) => { const s = play(threeNights(7, crew), { type: 'setOut' }).state; s.edge = 3; s.awake = []; return s; };

test('the rules know how long every painted road is', () => {
  for (const l of LINKS) if (l.kind === 'path') { const real = lengthOf(road(l.a, l.b)) * 1000, said = LENGTH[`${l.a}>${l.b}`]; assert.ok(said && Math.abs(said - real) <= 1, `${l.a}>${l.b} is ${Math.round(real)}, not ${said}`); }
});
test('a walk costs as few actions as it can, and takes the shortest road for that price', () => {
  for (const a of ids) for (const b of ids) if (a !== b) {
    const stride = BOARD.stride, path = pathTo(a, b, () => false, x => x !== MARKET, stride)!, price = Math.ceil(steps(a, b) / stride); assert.equal(Math.ceil(path.length / stride), price, `${a} to ${b}`);
    assert.ok(trip(a, path) <= trip(a, pathTo(a, b, () => false, x => x !== MARKET)!), `${a} to ${b} is longer than it has to be`); assert.equal(new Set([a, ...path]).size, path.length + 1);
  }
});
test('the Toymaker’s to the Leaning Bell no longer goes by the lighthouse', () => { assert.deepEqual(pathTo('1:6', '1:9', () => false, () => true, 2), ['1:19', '1:9']); });
test('a drawn walk starts and ends at the right doors, and is never longer than its roads', () => {
  for (const a of ids) for (const b of ids) if (a !== b) { const path = pathTo(a, b, () => false, x => x !== MARKET, 2)!, [line, more] = journey(a, path); assert.equal(more, undefined); assert.ok(span(line.pts[0], ground(a, 1)) < .001 && span(line.pts[line.pts.length - 1], ground(b, 1)) < .001); assert.ok(lengthOf(line.pts) * 1000 <= trip(a, path) + 2, `${a} to ${b}`); }
});
test('walking through a gate is one line on each map', () => { assert.deepEqual(journey('1:20', ['1:1', '2:0', '2:1']).map(x => x.on), [1, 2]); });
test('an enemy on the short way sends you round it, and the game says so', () => {
  const s = out(); s.heroes.R!.at = '1:6'; assert.equal(blocked(s, 'R', '1:9'), false); s.awake = ['1:19']; assert.ok(!route(s, 'R', '1:9')!.path.includes('1:19')); s.awake = ['1:4']; s.heroes.R!.at = '1:23'; assert.equal(blocked(s, 'R', '1:0'), true);
});
test('a full bag never stops you exploring, and the gems wait', () => {
  let tried = 0; for (let seed = 1; seed < 40; seed++) {
    const s = threeNights(seed, ['R', 'B']); s.phase = 'dive'; const h = s.heroes.R!; h.at = '1:8'; h.gems = BOARD.size[2].carry; s.tasks = []; s.awake = []; s.kinds['1:8'] = 'quiet'; assert.ok(legal(s).some(a => a.type === 'search' && a.hero === 'R'));
    const r = play(s, { type: 'search', hero: 'R' }), full = r.events.find(e => e.type === 'gems'); if (!full) continue; tried++; assert.equal(full.type === 'gems' && full.reason, 'hands-full'); assert.ok(!r.state.empty.includes('1:8')); assert.equal(r.state.gems[1], s.gems[1]);
  } assert.ok(tried > 5);
});
