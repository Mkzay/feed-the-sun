/** Where everything stands on the Ring 1 board: the places, the roads, the canals, and every house and tree between them. Nothing here is drawn, so the tests can run it too.
 *  Finding room for the houses and trees takes seconds, so `node tools/art-prep/ring-land.ts` does it once and keeps the answer in `art/ring-land.json`. */
import { ground as groundOf, journey, MAPS, road } from '../../content/world.ts';
import { LINKS, MARKET } from '../../engine/board-map.ts';
import { BUILD } from './builds.ts';
export type XZ = [number, number];
export const IDS = [MARKET, ...Array.from({ length: 27 }, (_, i) => `1:${i}`)];
/** How much wider than the flat map this board is, and the least open ground there is between any two places. */
const WIDE = 1.72, APART = 21;
/** The flat map was drawn leaning back. This lays it out on the table again: 1 unit is about 1 metre. */
const plain = (px: number, py: number): XZ => [(px - 840) * .07 * WIDE, (py - 372) * .133 * WIDE];
/** Places that are crowded on the flat map are pushed apart, and the land between them stretches along with them, so every road still fits. */
const PULL = (() => {
  const from = IDS.map(id => { const [x, y] = groundOf(id, 1); return plain(x * 1680, y * 944); }), to = from.map(p => [...p] as XZ);
  for (let n = 0; n < 400; n++) for (let i = 0; i < to.length; i++) {
    for (let j = 0; j < i; j++) { const dx = to[i][0] - to[j][0], dz = to[i][1] - to[j][1], d = Math.hypot(dx, dz) || 1; if (d < APART) { const m = (APART - d) / d * .5, hold = j === 0; to[i][0] += dx * m * (hold ? 2 : 1); to[i][1] += dz * m * (hold ? 2 : 1); if (!hold) { to[j][0] -= dx * m; to[j][1] -= dz * m; } } }
    if (i) { to[i][0] += (from[i][0] - to[i][0]) * .012; to[i][1] += (from[i][1] - to[i][1]) * .012; const far = Math.hypot(to[i][0], to[i][1] + 18); if (far > 101) { to[i][0] *= 101 / far; to[i][1] = (to[i][1] + 18) * 101 / far - 18; } to[i][1] = Math.max(-12, to[i][1]); }
  }
  return from.map((p, i) => ({ x: p[0], z: p[1], dx: to[i][0] - p[0], dz: to[i][1] - p[1] }));
})();
const lay = (px: number, py: number): XZ => { const [x, z] = plain(px, py); let sx = 0, sz = 0, all = 0; for (const q of PULL) { const w = 1 / ((x - q.x) ** 2 + (z - q.z) ** 2 + .05) ** 1.5; sx += q.dx * w; sz += q.dz * w; all += w; } return [x + sx / all, z + sz / all]; }, at = (p: readonly [number, number]): XZ => lay(p[0] * 1680, p[1] * 944);
export const CITY = { x: 0, z: -36, r: 36 }, RING = { x: 0, z: -18, r: 116 };
/** The edge of the light on a calm night, and how far the view may wander. */
export const OUTSIDE = 131;
export const SPOT = Object.fromEntries(IDS.map(id => [id, at(groundOf(id, 1))])) as Record<string, XZ>;
/** How far a place is from the middle of the ring. The dark comes from outside. */
export const farOut = ([x, z]: XZ) => Math.hypot(x - RING.x, z - RING.z);
/** The way as it is really walked: every corner is rounded off, so he never turns on the spot. */
export const round = (pts: XZ[], times = 2) => { for (let n = 0; n < times; n++) pts = [pts[0], ...pts.slice(1).flatMap((b, i) => { const a = pts[i]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] as XZ[]; }), pts[pts.length - 1]]; return pts; };
export const walkLine = (from: string, path: string[]) => round(journey(from, path).flatMap(j => j.pts.map(at)));
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a)));
/** The dry canals, in the flat map's own dots. */
const CANALS: [number, number][][] = [[[300, 346], [352, 398], [391, 424], [522, 456], [554, 486], [658, 500], [704, 476], [782, 424]], [[685, 505], [639, 554], [561, 626], [495, 704], [456, 724]], [[1441, 313], [1350, 378], [1271, 430], [1193, 463], [1076, 508], [906, 528]], [[1043, 512], [1069, 567], [1102, 600], [1160, 658], [1239, 724]]];

/** The two gates of Ring 1 stand where the walls put them. Every other point of the flat map is laid out like the places are. */
const GATES: [readonly [number, number], XZ][] = [[MAPS[1].inn!.sign, [0, .4]], [MAPS[1].out!.sign, [0, RING.z + RING.r]], [MAPS[1].out!.ground, [0, RING.z + RING.r - 6]]];
export const layOut = (x: number, y: number): XZ => GATES.find(([g]) => g[0] === x && g[1] === y)?.[1] ?? at([x, y]);

/** The straight road from gate to gate, all the others, and the canals. */
export const MAIN: XZ[] = [[0, 0], [0, RING.z + RING.r + 1]], roads: XZ[][] = LINKS.filter(l => (l.a === MARKET || l.a[0] === '1') && l.b[0] === '1').map(l => round(road(l.a, l.b).map(at))), canals: XZ[][] = CANALS.map(l => l.map(p => lay(...p)));
const NUDGE: Record<number, XZ> = { 0: [-1.4, -3.4], 1: [-6.5, -1], 2: [-4, -3.4], 3: [-3.4, -3.2], 4: [-11.2, 3.2], 5: [2, 2.4], 8: [2.4, -3], 10: [-2, -2.6], 13: [-1.4, -3.4], 17: [-2.6, -3.2], 18: [-.4, -3.4], 20: [-5.2, -3.4], 21: [5.4, -3.2], 22: [5, -4], 23: [4.6, -4], 25: [-4.2, -3.4] };
/** Where each painted building stands, just behind its place. */
export const STANDS = BUILD.map((b, i) => { const [x, z] = SPOT['1:' + i], [dx, dz] = NUDGE[i] ?? [i % 2 ? .8 : -.8, -3.2]; return { id: '1:' + i, x: x + dx, z: z + dz, half: b.wide / 2, from: .5 + farOut([x, z]) * .012 }; });
/** How far a point is from the nearest of these lines. */
const seg = (p: XZ, q: XZ, r: XZ) => { const dx = r[0] - q[0], dz = r[1] - q[1], t = clamp(((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dz * t); };
export const off = (p: XZ, lines: XZ[][]) => { let least = Infinity; for (const l of lines) for (let i = 1; i < l.length; i++) { const d = seg(p, l[i - 1], l[i]); if (d < least) least = d; } return least; };
export const SLIM = new Set(['tree', 'oak', 'pine', 'birch', 'willow']);
export interface Bit { x: number; z: number; w: number; f: number }
/** Finds a spot for every lamp, house, tree and temple. Always the same ones, because the dice are fixed. */
export function layLand(): Record<string, Bit[]> {
  const places = STANDS;
  let seed = 7; const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, free: XZ[] = [], land: Record<string, Bit[]> = {}, put = (n: string, x: number, z: number, w: number, f = 1) => { free.push([x, z]); (land[n] ??= []).push({ x, z, w, f }); };
  for (let i = 1; i < 8; i++) for (const q of [-1, 1]) if ((i + (q > 0 ? 1 : 0)) % 2 && off([q * 5.4, i * 12.5], roads) > 2.6) put('lamp', q * 5.4, i * 12.5, 1.9, q);
  for (const r of roads) { const m = Math.floor(r.length * .5), [x, z] = r[m], [u, v] = r[m - 1], L = Math.hypot(x - u, z - v) || 1, p: XZ = [x + (z - v) / L * 3.4, z - (x - u) / L * 3.4]; if (off(p, [...roads, MAIN]) > 2.9 && off(p, canals) > 4 && IDS.every(id => Math.hypot(SPOT[id][0] - p[0], SPOT[id][1] - p[1]) > 7)) put(dice() < .5 ? 'lamp' : 'fence', p[0], p[1], 0, dice() < .5 ? 1 : -1); }
  for (const l of land.lamp ?? []) l.w = 1.9; for (const l of land.fence ?? []) l.w = 4.6;
  // small homes stand close together in little groups, like a town. They never stand in front of a place or on a road
  const HOMES: [string, number][] = [['home1', 4.1], ['home2', 3], ['home3', 4.2], ['home4', 4.6], ['house', 3.9], ['ruin', 6], ['home3', 4], ['ruin', 5.4]];
  const homeFits = (x: number, z: number, w: number) => { const p: XZ = [x, z], r = Math.hypot(x - RING.x, z - RING.z); return r < RING.r - 6 && Math.hypot(x - CITY.x, z - CITY.z) > CITY.r + 6 && off(p, [...roads, MAIN]) > w * .5 + 2.2 && off(p, canals) > w * .45 + 3.2 && !free.some(q => Math.hypot(q[0] - x, (q[1] - z) * 1.25) < 4.1) && !IDS.some(id => { const dx = Math.abs(SPOT[id][0] - x), dz = z - SPOT[id][1]; return (dx < w * .7 + 4.2 && dz > -1 && dz < 14) || Math.hypot(dx, dz) < 6; }) && !places.some(q => Math.abs(q.x - x) < q.half * 1.42 + w * .5 - .6 && z - q.z > -8 && z - q.z < 13) && !(Math.abs(x) < 23 && z < 28) && !(Math.abs(x) < 12 && z < 60); };
  const towns: XZ[] = []; for (let got = 0, tries = 0; got < 64 && tries < 7000; tries++) { const a = (dice() - .5) * 5.1, r = Math.sqrt(dice()) * (RING.r - 8), cx = RING.x + Math.sin(a) * r, cz = RING.z + Math.cos(a) * r; if (!homeFits(cx, cz, 4) || towns.some(q => Math.hypot(q[0] - cx, q[1] - cz) < (cz < -30 ? 20 : 9.5))) continue; got++; towns.push([cx, cz]); const many = 2 + Math.floor(dice() * 4); for (let i = 0; i < many; i++) { const [n, w] = HOMES[Math.floor(dice() * HOMES.length)], x = cx + (i % 3 - 1) * 5.4 + (dice() - .5) * 1.4, z = cz + Math.floor(i / 3) * 5 + (dice() - .5) * 2.2; if (homeFits(x, z, w)) put(n, x, z, w * (.9 + dice() * .22), dice() < .5 ? -1 : 1); } }
  // the Market behind its wall: the gods' temples in their own colours, with roofs packed close around them
  for (const [n, x, z, w] of [['V', -25, -25, 11], ['A', -14.5, -37, 11.5], ['I', -25, -47, 11], ['N', 14.5, -37, 11], ['T', 25, -47, 11], ['K', 25, -25, 11]] as [string, number, number, number][]) put(n, x, z, w);
  for (let z = -57; z < -11; z += 5.4) for (let x = -30; x <= 30; x += 4.7) { const X = x + (dice() - .5) * 1.8, Z = z + (dice() - .5) * 1.6; if (Math.hypot(X, Z - CITY.z) > CITY.r - 5 || free.some(q => Math.abs(q[0] - X) < 7.4 && Z - q[1] > -4 && Z - q[1] < 9 && land.V?.concat(land.A, land.I, land.N, land.T, land.K).some(t => t.x === q[0] && t.z === q[1]))) continue; const [n, w] = HOMES[Math.floor(dice() * 5)]; put(n, X, Z, w * .95, dice() < .5 ? -1 : 1); }
  // the nearer the sun, the greener the land. Out by the wall most of the trees are dead. Willows only grow beside the canals.
  const kinds: [string, number, number, number, number][] = [['oak', 7.4, 13, 0, .62], ['willow', 7.6, 8, 0, .9], ['pine', 5, 15, .3, 1], ['birch', 5, 11, .2, .85], ['tree', 6.4, 24, .55, 1], ['ruin', 6.6, 9, .3, 1], ['hedge', 5, 10, 0, .75], ['hay', 4, 7, 0, .7], ['cart', 4.6, 4, .1, .9], ['rocks', 4.2, 13, .3, 1], ['fence', 4.8, 9, 0, 1], ['rubble', 3.8, 9, .3, 1]];
  for (const [n, w, many, from, until] of kinds) for (let got = 0, tries = 0; got < many && tries < 1400; tries++) { const a = (dice() - .5) * 5, r = Math.sqrt(dice()) * (RING.r - 7), x = RING.x + Math.sin(a) * r, z = RING.z + Math.cos(a) * r, p: XZ = [x, z], out = (Math.hypot(x - CITY.x, z - CITY.z) - CITY.r) / 98, water = off(p, canals); if (out < Math.max(from, .07) || out > until || (n === 'willow' && water > 11) || off(p, [...roads, MAIN]) < w * .5 + 2 || water < 5.5 || free.some(q => Math.hypot(q[0] - x, q[1] - z) < (SLIM.has(n) ? 5.4 : 8)) || IDS.some(id => Math.hypot(SPOT[id][0] - x, (SPOT[id][1] - 3 - z) * 1.1) < 10.5 || (SLIM.has(n) && Math.abs(SPOT[id][0] - x) < 7 && z > SPOT[id][1] && z - SPOT[id][1] < 15)) || places.some(q => z > q.z && z - q.z < 11 && Math.abs(q.x - x) < q.half * 1.3 + w * .6)) continue; put(n, x, z, w * (.8 + dice() * .45), dice() < .5 ? -1 : 1); got++; }
  return land;
}
