/** Where everything stands on the Ring 2 board, the Pale Ward: three parts of a town, with a winding river between each two. Nothing here is drawn, so the tests can run it too.
 *  Finding room for the houses and trees takes seconds, so `node tools/art-prep/ring-land.ts` does it once and keeps the answer in `art/ward-land.json`. */
import { ground as groundOf, MAPS, road } from '../../content/world.ts';
import { LINKS } from '../../engine/board-map.ts';
import { WARD } from '../../engine/board.ts';
import { clamp, ease, off, round, SLIM, type Bit, type XZ } from './ring-plan.ts';
import { WARD_BUILD } from './ward-builds.ts';
export const IDS = Array.from({ length: 34 }, (_, i) => `2:${i}`);
/** Ring 1's wall, and Ring 2's own. The board is bigger than Ring 1's. */
export const CITY = { x: 0, z: -60, r: 60 }, RING = { x: 0, z: -30, r: 146 }, OUTSIDE = 162;
/** How far out the two rivers run. The dark comes from outside and stops at one, then at the other. */
export const RIVERS = [80, 114] as const;
/** Each river winds a little. */
export const bend = (n: 0 | 1, a: number) => RIVERS[n] + (n ? 1.9 * Math.sin(a * 9 + 1) + 1.1 * Math.sin(a * 21) : 1.7 * Math.sin(a * 8 + 4) + 1 * Math.sin(a * 19 + 2));
const curve = (...p: XZ[]) => (x: number) => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };
/** Four lines across the flat map, in its own dots: Ring 1's wall, the upper river, the lower river and the outer wall. */
const LINES = [curve([0, 300], [205, 225], [340, 190], [495, 150], [620, 180], [760, 208], [840, 212], [920, 208], [1060, 180], [1185, 150], [1340, 190], [1475, 225], [1680, 300]), curve([0, 170], [205, 278], [290, 330], [380, 375], [475, 405], [600, 425], [720, 440], [840, 447], [960, 440], [1080, 425], [1190, 395], [1300, 355], [1400, 310], [1470, 280], [1680, 180]), curve([0, 335], [60, 380], [130, 435], [215, 490], [320, 545], [430, 590], [540, 612], [680, 630], [840, 640], [960, 635], [1100, 612], [1240, 580], [1380, 535], [1500, 480], [1620, 400], [1680, 360]), curve([0, 560], [130, 640], [300, 700], [480, 735], [840, 775], [1200, 735], [1400, 700], [1560, 625], [1680, 560])];
/** The town opens like a fan, wider the farther out you go. */
const FAN = 1.46, HALF = [480, 640, 790, 850];
const inner = (a: number) => { const c = Math.cos(a), k = RING.z - CITY.z; return -k * c + Math.sqrt(k * k * c * c - k * k + CITY.r * CITY.r); };
/** The flat map was drawn leaning back. This lays it out on the table again, so every point keeps its side of each river. 1 unit is about 1 metre. */
const plain = (px: number, py: number): XZ => {
  const y = LINES.map(l => l(px)), i = py < y[1] ? 0 : py < y[2] ? 1 : 2, t = (py - y[i]) / (y[i + 1] - y[i]), a = (px - 840) / (HALF[i] + (HALF[i + 1] - HALF[i]) * clamp(t)) * FAN, r = [inner(a), ...RIVERS, RING.r], d = r[i] + (r[i + 1] - r[i]) * t;
  return [RING.x + Math.sin(a) * d, RING.z + Math.cos(a) * d];
};
export const farOut = ([x, z]: XZ) => Math.hypot(x - RING.x, z - RING.z);
/** 0 is the upper town, 1 the middle and 2 the lower. */
export const partOf = (id: string) => WARD.wall.includes(id) ? 2 : WARD.middle.includes(id) ? 1 : 0;
const APART = 21;
/** Places that are crowded on the flat map are pushed apart, but never across a river, and never onto the straight road. */
const PULL = (() => {
  const from = IDS.map(id => { const [x, y] = groundOf(id, 2); return plain(x * 1680, y * 944); }), to = from.map(p => [...p] as XZ);
  for (let n = 0; n < 500; n++) for (let i = 0; i < to.length; i++) {
    for (let j = 0; j < i; j++) { const dx = to[i][0] - to[j][0], dz = to[i][1] - to[j][1], d = Math.hypot(dx, dz * .72) || 1; /* seen from above at a slant, depth looks shorter than width */ if (d < APART) { const m = (APART - d) / d * .5; to[i][0] += dx * m; to[i][1] += dz * m; to[j][0] -= dx * m; to[j][1] -= dz * m; }
      /* one straight below another: a hero there would cover the sign above, so they slide sideways */ if (Math.abs(dx) < 10 && Math.abs(dz) < 36) { const m = (10 - Math.abs(dx)) * .06 * (dx < 0 ? -1 : 1); to[i][0] += m; to[j][0] -= m; } }
    to[i][0] += (from[i][0] - to[i][0]) * .012; to[i][1] += (from[i][1] - to[i][1]) * .012;
    const p = to[i], side = Math.sign(from[i][0]) || 1; if (IDS[i] !== WARD.gate && Math.abs(p[0]) < 7.5) p[0] = side * 7.5;
    let a = Math.atan2(p[0] - RING.x, p[1] - RING.z); const part = partOf(IDS[i]), side_ = part ? 1.5 : 1.3; /* the ends of the upper town stay low enough to clear the box with the goal */ a = clamp(a, -side_, side_); const [least, most] = [[inner(a) + 11, RIVERS[0] - 9], [RIVERS[0] + 12, RIVERS[1] - 9], [RIVERS[1] + 12, RING.r - 11]][part], r = clamp(farOut(p), least, most); p[0] = RING.x + Math.sin(a) * r; p[1] = RING.z + Math.cos(a) * r;
  }
  return [...from.map((p, i) => ({ x: p[0], z: p[1], dx: to[i][0] - p[0], dz: to[i][1] - p[1] })), ...Array.from({ length: 12 }, (_, i) => ({ x: 0, z: i * 10, dx: 0, dz: 0 }))];
})();
/** Where the roads cross each river, as angles from the middle of the ring. The shortcuts have no bridge: they jump over. */
export const BRIDGES: [number[], number[]] = [[-.8, 0, .811], [-1.135, -.787, 0, 1.169]];
/** Every road meets its bridge straight on, and keeps to the bank everywhere else. */
const banks = ([x, z]: XZ): XZ => {
  let a = Math.atan2(x - RING.x, z - RING.z), r = farOut([x, z]);
  for (const n of [0, 1] as const) {
    let d = r - bend(n, a); if (Math.abs(d) > 13) continue;
    const near = BRIDGES[n].reduce((p, q) => Math.abs(q - a) < Math.abs(p - a) ? q : p), wide = Math.abs(near - a) * RIVERS[n], on = 1 - ease(clamp((wide - 5) / 6)), close = 1 - ease(clamp((Math.abs(d) - 5) / 7));
    a += (near - a) * on * close; const least = Math.sign(d) * Math.sqrt(d * d + 49 * (1 - Math.abs(d) / 13)); d += (least - d) * (1 - on); r = bend(n, a) + d;
  }
  return [RING.x + Math.sin(a) * r, RING.z + Math.cos(a) * r];
};
const lay = (px: number, py: number): XZ => { const [x, z] = plain(px, py); let sx = 0, sz = 0, all = 0; for (const q of PULL) { const w = 1 / ((x - q.x) ** 2 + (z - q.z) ** 2 + .05) ** 1.5; sx += q.dx * w; sz += q.dz * w; all += w; } return banks([x + sx / all, z + sz / all]); }, at = (p: readonly [number, number]): XZ => lay(p[0] * 1680, p[1] * 944);
export const SPOT = Object.fromEntries(IDS.map(id => [id, at(groundOf(id, 2))])) as Record<string, XZ>;
const GATES: [readonly [number, number], XZ][] = [[MAPS[2].inn!.sign, [0, .4]], [MAPS[2].inn!.ground, [0, 2]], [MAPS[2].out!.sign, [0, RING.z + RING.r]], [MAPS[2].out!.ground, [0, RING.z + RING.r - 6]]];
export const layOut = (x: number, y: number): XZ => GATES.find(([g]) => g[0] === x && g[1] === y)?.[1] ?? at([x, y]);
export const MAIN: XZ[] = [[0, 0], [0, RING.z + RING.r + 1]], roads: XZ[][] = LINKS.filter(l => l.a[0] === '2' && l.b[0] === '2').map(l => round(road(l.a, l.b).map(at)));
export const canals: XZ[][] = ([0, 1] as const).map(n => Array.from({ length: 121 }, (_, i) => { const a = (i / 60 - 1) * 1.98, r = bend(n, a); return [RING.x + Math.sin(a) * r, RING.z + Math.cos(a) * r] as XZ; }));
/** Fine-tuning, so no building hides a road or another place. */
const NUDGE: Record<number, XZ> = { 29: [-11, -5] };
/** Where each painted building stands, just behind its place. */
export const STANDS = WARD_BUILD.map((b, i) => { const [x, z] = SPOT['2:' + i], [dx, dz] = NUDGE[i] ?? [i % 2 ? .8 : -.8, -3.2]; return { id: '2:' + i, x: x + dx, z: z + dz, half: b.wide / 2, from: .5 + farOut([x, z]) * .01 }; });
/** Finds a spot for every lamp, house, tree and reed. The healers put out the lamps, so only those by the open gate still burn. Always the same ones, because the dice are fixed. */
export function layLand(): Record<string, Bit[]> {
  let seed = 11; const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, free: XZ[] = [], land: Record<string, Bit[]> = {}, put = (n: string, x: number, z: number, w: number, f = 1) => { free.push([x, z]); (land[n] ??= []).push({ x, z, w, f }); }, all = [...roads, MAIN], flip = () => dice() < .5 ? -1 : 1;
  const polar = (a: number, r: number): XZ => [RING.x + Math.sin(a) * r, RING.z + Math.cos(a) * r], fits = (x: number, z: number, w: number, bank: number, room: number, tall = false) => { const p: XZ = [x, z]; return farOut(p) < RING.r - 6 && Math.hypot(x - CITY.x, z - CITY.z) > CITY.r + 5 && off(p, all) > w * .5 + 1.9 && off(p, canals) > bank && !free.some(q => Math.hypot(q[0] - x, (q[1] - z) * 1.2) < room) && !IDS.some(id => { const dx = Math.abs(SPOT[id][0] - x), dz = z - SPOT[id][1]; return Math.hypot(dx, dz) < 6.5 || (dx < w * .6 + 4 && dz > -1 && dz < (tall ? 14 : 12)); }) && !STANDS.some(q => Math.abs(q.x - x) < q.half * 1.42 + w * .5 - .6 && z - q.z > -7 && z - q.z < 13); };
  for (let i = 1; i < 10; i++) for (const q of [-1, 1]) if ((i + (q > 0 ? 1 : 0)) % 2 && off([q * 5.4, i * 11.5], roads) > 2.4 && off([q * 5.4, i * 11.5], canals) > 4.6) put(i < 4 ? 'lamp' : 'lampout', q * 5.4, i * 11.5, 1.9, q);
  for (const r of roads) { const m = Math.floor(r.length * .5), [x, z] = r[m], [u, v] = r[m - 1], L = Math.hypot(x - u, z - v) || 1, p: XZ = [x + (z - v) / L * 3.4, z - (x - u) / L * 3.4]; if (off(p, all) > 2.9 && off(p, canals) > 5 && !STANDS.some(q => Math.abs(q.x - p[0]) < q.half + 1.2 && p[1] - q.z > -9 && p[1] - q.z < 1.5) && IDS.every(id => Math.hypot(SPOT[id][0] - p[0], SPOT[id][1] - p[1]) > 7) && !free.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 11)) { const lamp = dice() < .6; put(lamp ? 'lampout' : 'fence', p[0], p[1], lamp ? 1.9 : 4.6, flip()); } }
  // reeds and willows follow the water
  for (const line of canals) for (let i = 2; i < line.length - 2; i++) for (const side of [-1, 1]) { if (dice() < .42) continue; const a = Math.atan2(line[i][0] - RING.x, line[i][1] - RING.z) + (dice() - .5) * .03, r = farOut(line[i]) + side * (3.5 + dice() * 1.1), [x, z] = polar(a, r); if (off([x, z], all) > 3.4) put('reeds', x, z, 2.1 + dice() * 1.5, flip()); }
  for (let got = 0, tries = 0; got < 17 && tries < 900; tries++) { const line = canals[dice() < .45 ? 0 : 1], i = 4 + Math.floor(dice() * (line.length - 8)), a = Math.atan2(line[i][0] - RING.x, line[i][1] - RING.z), [x, z] = polar(a, farOut(line[i]) + flip() * (7 + dice() * 2)); if (!fits(x, z, 6, 6, 5, true) || free.some(q => land.willow?.some(t => t.x === q[0] && Math.hypot(q[0] - x, q[1] - z) < 14))) continue; got++; put('willow', x, z, 6.2 + dice() * 2.2, flip()); }
  // homes stand close together in short rows, like streets round a hospital
  const HOMES: [string, number][] = [['wardrow', 8.6], ['wardhome', 4.4], ['wardhut', 5], ['wardhome', 4.2], ['wardrow', 8]];
  const towns: XZ[] = []; for (let got = 0, tries = 0; got < 74 && tries < 9000; tries++) { const [cx, cz] = polar((dice() - .5) * 4.6, 34 + Math.sqrt(dice()) * (RING.r - 40)); if (!fits(cx, cz, 5, 7, 5.4) || towns.some(q => Math.hypot(q[0] - cx, q[1] - cz) < (cz < -40 ? 21 : 11))) continue; got++; towns.push([cx, cz]); const many = 1 + Math.floor(dice() * 4); for (let i = 0; i < many; i++) { const [n, w] = HOMES[Math.floor(dice() * HOMES.length)], x = cx + (i % 3 - 1) * 7.4 + (dice() - .5) * 1.4, z = cz + Math.floor(i / 3) * 6 + (dice() - .5) * 2.4; if (fits(x, z, w, 6.4, 5.6)) put(n, x, z, w * (.92 + dice() * .18), flip()); } }
  // Ring 1's red roofs behind the wall
  for (let z = -110, row = 0; z < -8; z += 8.6, row++) for (let x = -52 + (row % 2) * 3.6; x <= 54; x += 7.2) { const X = x + (dice() - .5) * 2.6, Z = z + (dice() - .5) * 4; if (Math.hypot(X, Z - CITY.z) > CITY.r - 5 || (Math.abs(X) < 5 && Z > -34)) continue; const [n, w] = ([['home1', 4.1], ['home2', 3], ['home3', 4.2], ['home4', 4.6], ['house', 3.9]] as [string, number][])[Math.floor(dice() * 5)]; put(n, X, Z, w * 1.12, flip()); }
  // and between the houses: what a town of healers leaves outside. The lower town is barer
  const KINDS: [string, number, number, number, number][] = [['oak', 7, 9, 34, 84], ['birch', 5, 15, 40, 125], ['pine', 5, 12, 70, 146], ['tree', 6.2, 16, 95, 146], ['washing', 7.6, 11, 40, 146], ['bed', 3.2, 16, 40, 146], ['hedge', 5, 13, 34, 112], ['stretcher', 3.8, 10, 34, 146], ['rocks', 4, 11, 60, 146], ['fence', 4.8, 10, 34, 146], ['rubble', 3.6, 7, 90, 146]];
  for (const [n, w, many, from, until] of KINDS) for (let got = 0, tries = 0; got < many && tries < 1500; tries++) { const [x, z] = polar((dice() - .5) * 4.4, from + Math.sqrt(dice()) * (until - from)); if (!fits(x, z, w, 6 + w * .3, SLIM.has(n) ? 5 : 6.5, SLIM.has(n))) continue; put(n, x, z, w * (.85 + dice() * .35), flip()); got++; }
  return land;
}
