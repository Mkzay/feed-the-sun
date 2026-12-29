import { LINKS, MARKET, ringOf, type Ring } from '../engine/board-map.ts';
import type { GodId } from '../engine/types.ts';
import type { Look } from '../stage/stage.ts';
/**
 * Where everything sits on the painted maps. All points are fractions of the picture.
 * `sign` is the building itself, `ground` is where a hero stands in front of it.
 */
export type Point = [number, number];
export interface Where { sign: Point; ground: Point }
export interface GameMap { art: string; ring: Ring; spot: Record<string, Where>; /** The way back towards the city. */ inn: Where | null; /** The gate to the next ring. */ out: Where | null; look: Omit<Look, 'art'> }
/** Turns points measured on a painting into fractions of the finished map. */
const from = (w: number, h: number, x0: number, y0: number, k: number) => (x: number, y: number): Point => [(x * k + x0) / w, (y * k + y0) / h];
/** The new paintings are 1680 by 944; the tall one stands in the middle of a wide black picture. */
const one = from(1680, 944, 0, 0, 1), upright = from(2986, 1680, 1021, 0, 1), two = from(2240, 1260, 90, 20, 1.226), three = from(2240, 1260, 90, 60, 1.226), small = from(996, 560, 0, 0, 1);
const spots = (ring: number, list: Where[]) => Object.fromEntries(list.map((w, i) => [`${ring}:${i}`, w]));
const w = (at: (x: number, y: number) => Point) => (a: number, b: number, c: number, d: number): Where => ({ sign: at(a, b), ground: at(c, d) });
const a = w(one), b = w(two), c = w(three), s = w(small), u = w(upright);
export const MAPS: Record<Ring, GameMap> = {
  0: { art: 'map-0', ring: 0, spot: {}, inn: null, out: a(840, 850, 840, 750), look: { dark: .04, warm: .8, silt: .12, embers: .3, sea: 0 } },
  1: { art: 'map-1', ring: 1, inn: a(840, 330, 842, 446), out: a(840, 850, 840, 745), look: { dark: .16, warm: .7, silt: .3, embers: .1, sea: 0 }, spot: spots(1, [
    a(631, 405, 645, 458), a(665, 725, 740, 712), a(515, 350, 560, 420), a(720, 560, 770, 602), a(700, 370, 755, 394), a(700, 490, 712, 468), a(175, 480, 205, 545), a(1505, 495, 1480, 545), a(625, 560, 588, 568),
    a(270, 330, 255, 418), a(455, 580, 490, 625), a(1460, 590, 1425, 636), a(1465, 370, 1450, 420), a(378, 255, 400, 325), a(1345, 250, 1330, 330), a(1352, 465, 1335, 528), a(1260, 330, 1268, 388), a(147, 205, 190, 300),
    a(548, 520, 488, 562), a(295, 445, 300, 490), a(720, 655, 800, 690), a(925, 620, 850, 650), a(1035, 660, 965, 715), a(1005, 400, 940, 480), a(1150, 365, 1130, 440), a(1165, 520, 1235, 578), a(300, 560, 305, 632)]) },
  2: { art: 'map-2', ring: 2, inn: s(500, 60, 420, 135), out: s(588, 458, 655, 395), look: { dark: .5, warm: 1, silt: .5, embers: .12, sea: 0 }, spot: spots(2, [b(218, 500, 280, 605), b(554, 642, 450, 525), b(857, 425, 739, 515), b(1159, 283, 1053, 392), b(1378, 566, 1390, 665)]) },
  3: { art: 'map-3', ring: 3, inn: s(488, 92, 432, 158), out: null, look: { dark: .6, warm: 1.1, silt: .6, embers: .6, sea: 0 }, spot: spots(3, [c(218, 444, 310, 566), c(588, 491, 490, 664), c(890, 623, 830, 586), c(1100, 396, 1050, 561), c(1420, 543, 1310, 596)]) },
};
/** The places you can visit in the Market. Three of the nine shrines are open each night. */
export type StallId = GodId | 'sun' | 'home' | 'crew' | 'out';
/** The Market is painted twice: once for wide screens and once for phones held upright. `wait` is where the crew stands, `gap` how far apart. */
export interface Square { art: string; stall: Record<StallId, Where>; wait: Point; gap: number }
export const SQUARE: Record<'wide' | 'tall', Square> = {
  wide: { art: 'map-0', wait: one(840, 640), gap: .034, stall: {
    V: a(590, 215, 612, 318), A: a(838, 145, 758, 262), I: a(1095, 205, 1050, 312), sun: a(840, 290, 840, 290), home: a(840, 440, 840, 452), crew: a(300, 465, 300, 474), out: a(840, 850, 840, 765),
    G: a(1275, 335, 1190, 432), K: a(1255, 550, 1165, 648), T: a(1055, 660, 962, 652), O: a(655, 665, 748, 640), N: a(430, 555, 528, 625), S: a(400, 350, 505, 440) } },
  tall: { art: 'map-0-tall', wait: upright(472, 1085), gap: .0175, stall: {
    V: u(280, 475, 332, 602), A: u(472, 415, 472, 552), I: u(668, 475, 612, 602), sun: u(472, 645, 472, 645), home: u(472, 820, 472, 838), crew: u(125, 862, 125, 862), out: u(472, 1345, 472, 1262),
    G: u(783, 700, 706, 805), K: u(768, 965, 690, 1075), T: u(632, 1165, 556, 1118), O: u(330, 1165, 400, 1120), N: u(185, 965, 256, 1075), S: u(165, 720, 246, 812) } },
};
/** The Market as a carved city, in metres from the sun in the middle. Nine temples and the gate share one circle: the first is at the back, and they go round like a clock. */
export const CITY_PLAN = (() => {
  const gods: GodId[] = ['A', 'I', 'G', 'K', 'T', 'O', 'N', 'S', 'V'], wall = 80, turn = Math.PI / 5, far = 57, at = { crew: [-27, 5], home: [27, 9], sun: [0, 3], out: [0, wall] } as Record<StallId, [number, number]>;
  gods.forEach((g, i) => { const a = (i < 5 ? i : i + 1) * turn; at[g] = [Math.sin(a) * far, -Math.cos(a) * far]; }); return { gods, wall, turn, at };
})();
/** The same places as the painted Market, for the carved one. A point is a share of 200 metres, with the sun near the middle. */
const metre = (x: number, z: number): Point => [.5 + x / 200, .5 + z / 200];
export const metres = ([x, y]: Point): [number, number] => [(x - .5) * 200, (y - .5) * 200];
export const CARVED: Square = { art: 'map-0', wait: metre(0, 45), gap: 0, stall: Object.fromEntries(Object.entries(CITY_PLAN.at).map(([id, [x, z]]) => [id, { sign: metre(x, z), ground: metre(x, z + (id === 'out' ? -13 : id === 'sun' ? 4 : 5)) }])) as Record<StallId, Where> };
/** The turns each road takes, in the painting's own pixels, so heroes walk along the painted roads and over the bridges. */
const TURNS: Record<string, [number, number][]> = {
  '1:4>1:0': [[712, 412], [680, 440]], '1:4>1:5': [[705, 405], [676, 435], [670, 460]], '1:4>1:23': [[830, 420], [880, 446], [925, 466]], '1:0>1:5': [[672, 464]], '1:5>1:3': [[766, 483], [810, 505], [818, 545], [800, 585]],
  '1:4>1:3': [[809, 408], [808, 496], [812, 555], [795, 588]], '1:23>1:3': [[913, 498], [850, 520], [815, 560], [795, 588]], '1:8>1:1': [[545, 600], [524, 620], [565, 632], [612, 658], [650, 688], [700, 702]], '1:8>1:20': [[545, 600], [524, 620], [565, 632], [612, 658], [650, 690], [715, 708], [775, 706]],
  '1:16>1:15': [[1300, 386], [1320, 378], [1352, 379], [1386, 398], [1392, 440], [1385, 490], [1364, 518]],
  '1:3>1:20': [[806, 614], [814, 650]], '1:3>1:21': [[835, 614]], '1:20>1:21': [[826, 674]], '1:20>1:1': [[775, 706]], '1:21>1:1': [[826, 694], [780, 714]], '1:21>1:22': [[854, 704], [900, 728]], '1:22>1:1': [[905, 735], [840, 728], [785, 718]],
  '1:0>1:2': [[602, 455], [576, 440]], '1:2>1:13': [[505, 433], [450, 413], [405, 392], [370, 380], [362, 352], [384, 335]], '1:2>1:9': [[505, 433], [450, 413], [405, 394], [368, 388], [335, 400], [308, 410], [280, 418]], '1:13>1:9': [[384, 335], [362, 352], [370, 380], [350, 392], [330, 402], [292, 414]],
  '1:2>1:18': [[565, 440], [545, 458], [515, 470], [490, 495], [484, 535]], '1:9>1:17': [[215, 425], [168, 402], [172, 350], [215, 322]], '1:17>1:6': [[215, 322], [172, 350], [162, 405], [130, 460], [126, 505], [155, 540]], '1:9>1:19': [[248, 438], [244, 465], [268, 486]], '1:19>1:6': [[264, 508], [232, 545]],
  '1:19>1:18': [[350, 500], [410, 528], [455, 546]], '1:19>1:26': [[350, 500], [396, 530], [402, 574], [366, 610], [330, 628]], '1:6>1:26': [[186, 582], [202, 625], [252, 643]], '1:26>1:10': [[335, 620], [368, 610], [412, 632], [445, 634]], '1:10>1:18': [[512, 604], [505, 582]], '1:18>1:8': [[538, 580]], '1:8>1:10': [[545, 600], [520, 616]],
  '1:10>1:1': [[520, 628], [565, 632], [612, 658], [650, 688], [700, 702]],
  '1:23>1:24': [[985, 490], [1050, 474], [1092, 455]], '1:24>1:16': [[1172, 438], [1215, 424], [1245, 412]], '1:16>1:14': [[1310, 374], [1325, 350]], '1:16>1:12': [[1300, 386], [1320, 378], [1352, 379], [1386, 396], [1418, 412]], '1:14>1:12': [[1324, 358], [1350, 378], [1386, 396], [1418, 412]],
  '1:24>1:25': [[1162, 448], [1200, 452], [1232, 478], [1248, 510], [1250, 550]], '1:12>1:15': [[1466, 442], [1442, 478], [1400, 500], [1374, 524]], '1:12>1:7': [[1468, 442], [1448, 475], [1452, 525]], '1:15>1:7': [[1378, 518], [1408, 494], [1444, 492], [1454, 526]], '1:15>1:25': [[1300, 546], [1266, 564]],
  '1:15>1:11': [[1306, 556], [1324, 578], [1362, 600], [1404, 616]], '1:7>1:11': [[1538, 550], [1530, 588], [1490, 624], [1452, 638]], '1:21>1:25': [[880, 592], [960, 602], [1050, 598], [1105, 585], [1165, 592]],
};
/* the shortcuts: down along the dry canal, under the stage, and through a small door in the city wall */
Object.assign(TURNS, { '1:5>1:9': [[690, 490], [640, 492], [560, 486], [500, 470], [430, 436], [370, 408], [330, 402], [292, 414]], '1:22>1:11': [[1040, 692], [1100, 664], [1180, 652], [1290, 642], [1360, 640]], 'M>1:24': [[842, 340], [940, 318], [1036, 320], [1050, 362], [1062, 420], [1092, 452]] });
const points: Record<string, Point[]> = {};
/** Every point of a walk between two neighbours on the same map, smooth enough to walk and to draw. */
export function road(x: string, y: string): Point[] {
  const key = `${x}>${y}`, had = points[key]; if (had) return had; const back = TURNS[`${y}>${x}`], /* the Market stands on every map, so its place is the one on the map of the other end */ g = (id: string) => ground(id, ringOf(id !== MARKET ? id : x === MARKET ? y : x));
  const via = (TURNS[key] ?? (back ? [...back].reverse() : [])).map(p => one(...p)); return points[key] = smooth([g(x), ...via, g(y)]);
}
const signs: Record<string, Point> = {};
/** Where the sign for a shut street stands. Some streets share part of their way, so it goes where this one runs alone, clear of the places, and as near to the middle as it can. */
export function signOn(x: string, y: string): Point {
  const key = `${x}>${y}`; if (signs[key]) return signs[key]; const mine = road(x, y), ring = Math.max(ringOf(x), ringOf(y)) as Ring, far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]), whole = lengthOf(mine);
  const others = LINKS.filter(l => l.kind === 'path' && Math.max(ringOf(l.a), ringOf(l.b)) === ring && !(l.a === x && l.b === y) && !(l.a === y && l.b === x)).map(l => road(l.a, l.b)), places = Object.values(MAPS[ring].spot).map(s => s.ground);
  let best = mine[0], top = -1, gone = 0; for (let i = 1; i < mine.length; i++) { const [a, b] = [mine[i - 1], mine[i]], n = far(a, b); for (let j = 0; j < 8; j++) { const u = j / 8, p: Point = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], at = (gone + n * u) / whole, alone = Math.min(.03, ...others.flatMap(o => o.map(q => far(p, q)))), clear = Math.min(.03, ...places.map(q => far(p, q))), score = Math.min(alone / .6, clear) + alone * .2 - Math.abs(at - .5) * .012; if (score > top) { top = score; best = p; } } gone += n; }
  return signs[key] = best;
}
/** The city's gate is drawn on whichever map you are looking at. */
export const ground = (id: string, ring: Ring): Point => id === MARKET ? (MAPS[ring].inn ?? MAPS[ring].out!).ground : MAPS[ringOf(id)].spot[id].ground;
/** The two halves of a walk through a gate: up to it on one map, away from it on the next. */
export function gateRoad(x: string, y: string): { leave: Point[]; arrive: Point[] } { const out = ringOf(y) > ringOf(x), m = MAPS[ringOf(x)], n = MAPS[ringOf(y)]; return { leave: smooth([ground(x, m.ring), (out ? m.out : m.inn)!.ground]), arrive: smooth([(out ? n.inn : n.out)!.ground, ground(y, n.ring)]) }; }
export function smooth(p: Point[]): Point[] {
  if (p.length < 3) { const [m, n] = p; return Array.from({ length: 9 }, (_, i) => [m[0] + (n[0] - m[0]) * i / 8, m[1] + (n[1] - m[1]) * i / 8]); }
  const out: Point[] = []; for (let i = 0; i < p.length - 1; i++) { const q0 = p[Math.max(0, i - 1)], q1 = p[i], q2 = p[i + 1], q3 = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < 8; j++) { const t = j / 8, f = (k: 0 | 1) => .5 * (2 * q1[k] + (q2[k] - q0[k]) * t + (2 * q0[k] - 5 * q1[k] + 4 * q2[k] - q3[k]) * t * t + (3 * q1[k] - q0[k] - 3 * q2[k] + q3[k]) * t * t * t); out.push([f(0), f(1)]); } } out.push(p[p.length - 1]); return out;
}
/** How long a line looks on a wide screen. */
export const span = (p: Point, q: Point) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * .5625);
export const lengthOf = (pts: Point[]) => pts.slice(1).reduce((n, p, i) => n + span(p, pts[i]), 0);
/** The same line with its points evenly spaced, so a hero keeps one steady pace. */
function even(pts: Point[], gap = .004): Point[] {
  const all = lengthOf(pts), n = Math.max(2, Math.ceil(all / gap)), out: Point[] = [pts[0]]; let i = 0, gone = 0;
  for (let k = 1; k < n; k++) { const want = all * k / n; while (i < pts.length - 2 && gone + span(pts[i], pts[i + 1]) < want) gone += span(pts[i], pts[++i]); const u = Math.min(1, (want - gone) / (span(pts[i], pts[i + 1]) || 1)); out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]); }
  out.push(pts[pts.length - 1]); return out;
}
/** Nobody walks up to every door they pass. Wherever the line comes back close to itself, the loop is cut out. Narrower than any canal. */
function direct(pts: Point[], close = .013): Point[] {
  const p = even(pts), out: Point[] = []; for (let i = 0; i < p.length; i++) { out.push(p[i]); for (let j = p.length - 1; j > i + 4; j--) if (span(p[i], p[j]) < close && (j - i) * .004 > close * 2) { i = j - 1; break; } }
  let q = even(out); for (let n = 0; n < 4; n++) q = q.map((c, i) => i && i < q.length - 1 ? [(q[i - 1][0] + 2 * c[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * c[1] + q[i + 1][1]) / 4] : c); return q;
}
/** A whole walk as one smooth line on each map it crosses. */
export function journey(from: string, path: string[]): { on: Ring; pts: Point[] }[] {
  const on = (id: string) => Math.max(1, ringOf(id)) as Ring, out: { on: Ring; pts: Point[] }[] = []; let at = from;
  const add = (ring: Ring, pts: Point[]) => { const last = out[out.length - 1]; if (last?.on === ring) last.pts.push(...pts.slice(1)); else out.push({ on: ring, pts: [...pts] }); };
  for (const to of path) { if (on(at) === on(to)) add(on(at), road(at, to)); else { const g = gateRoad(at, to); add(on(at), g.leave); add(on(to), g.arrive); } at = to; }
  return out.map(x => ({ on: x.on, pts: direct(x.pts) }));
}
/** The gate each ring's place opens on to, if it has one. */
export const GATE = Object.fromEntries(LINKS.filter(l => l.kind === 'stairs' && l.a !== MARKET).map(l => [ringOf(l.a), { from: l.a, to: l.b }])) as Record<number, { from: string; to: string }>;
