/** Where everything stands on the Ring 3 board, the Blank Archives: 41 places split into three thirds by two wide, flat iron-railed Book-Cart Ways (no walls, no water, no ditches, no bridges).
 *  Run `node tools/art-prep/ring-land.ts` after changing places, roads, or `layLand` to regenerate `src/stage/carved/art/archive-land.json`. */
import { ground as groundOf, MAPS, road } from '../../content/world.ts';
import { LINKS } from '../../engine/board-map.ts';
import { ARCHIVE } from '../../engine/board.ts';
import { clamp, off, round, SLIM, type Bit, type XZ } from './ring-plan.ts';
import { ARCHIVE_BUILD } from './archive-builds.ts';

export const IDS = Array.from({ length: 41 }, (_, i) => `3:${i}`);
/** Ring 2's outer wall stands small at top centre; Ring 3's tall outer wall surrounds the district. */
export const CITY = { x: 0, z: -64, r: 64 }, RING = { x: 0, z: -30, r: 158 }, OUTSIDE = 176;
/** How far out the two wide, flat Book-Cart Ways run. Smooth concentric arcs with iron cart rails — no water, no ditches, no bridges. */
export const WAYS_R = [88, 124] as const;
/** Gentle curve helper (kept flat & smooth for iron rails). */
export const wayR = (n: 0 | 1) => WAYS_R[n];

const curve = (...p: XZ[]) => (x: number) => {
  let i = 1;
  while (i < p.length - 1 && p[i][0] < x) i++;
  const [a, b] = [p[i - 1], p[i]], t = (x - a[0]) / (b[0] - a[0]);
  return a[1] + (b[1] - a[1]) * t;
};

/** Four horizontal lines across the flat 1680x944 map: inner wall, upper Book-Cart Way, lower Book-Cart Way, outer wall. */
const LINES = [
  curve([0, 310], [150, 240], [320, 180], [500, 135], [660, 155], [832, 175], [1000, 155], [1160, 135], [1340, 180], [1520, 240], [1680, 310]),
  curve([0, 175], [155, 255], [280, 320], [400, 365], [540, 405], [680, 420], [832, 424], [980, 415], [1120, 392], [1260, 355], [1400, 305], [1520, 255], [1680, 170]),
  curve([0, 378], [80, 430], [220, 495], [380, 558], [540, 598], [700, 624], [832, 626], [980, 616], [1120, 590], [1260, 548], [1400, 495], [1530, 438], [1680, 355]),
  curve([0, 565], [180, 655], [380, 722], [580, 765], [832, 780], [1080, 765], [1280, 722], [1480, 655], [1680, 565]),
];

const FAN = 1.48, HALF = [480, 650, 800, 855];
const inner = (a: number) => {
  const c = Math.cos(a), k = RING.z - CITY.z;
  return -k * c + Math.sqrt(Math.max(0, k * k * c * c - k * k + CITY.r * CITY.r));
};

/** Unprojects the painted perspective map onto the flat carved board table. */
const plain = (px: number, py: number): XZ => {
  const y = LINES.map(l => l(px));
  const i = py < y[1] ? 0 : py < y[2] ? 1 : 2;
  const t = (py - y[i]) / Math.max(1, y[i + 1] - y[i]);
  const a = (px - 832) / (HALF[i] + (HALF[i + 1] - HALF[i]) * clamp(t)) * FAN;
  const r = [inner(a), ...WAYS_R, RING.r];
  const d = r[i] + (r[i + 1] - r[i]) * t;
  return [RING.x + Math.sin(a) * d, RING.z + Math.cos(a) * d];
};

export const farOut = ([x, z]: XZ) => Math.hypot(x - RING.x, z - RING.z);
/** 0 = Press Quarter (upper), 1 = Reading Courts (middle), 2 = Vault Grounds (lower). */
export const partOf = (id: string) => ARCHIVE.wall.includes(id) ? 2 : ARCHIVE.middle.includes(id) ? 1 : 0;

const APART = 22.5;
/** Spreads crowded places apart so no signs overlap on any screen, while keeping each inside its own third and clear of the Book-Cart Ways. */
const PULL = (() => {
  const from = IDS.map(id => { const [x, y] = groundOf(id, 3); return plain(x * 1680, y * 944); });
  const to = from.map(p => [...p] as XZ);
  for (let n = 0; n < 520; n++) {
    for (let i = 0; i < to.length; i++) {
      for (let j = 0; j < i; j++) {
        const dx = to[i][0] - to[j][0], dz = to[i][1] - to[j][1];
        const d = Math.hypot(dx, dz * .72) || 1;
        if (d < APART) {
          const m = (APART - d) / d * .5;
          to[i][0] += dx * m; to[i][1] += dz * m;
          to[j][0] -= dx * m; to[j][1] -= dz * m;
        }
        if (Math.abs(dx) < 10.5 && Math.abs(dz) < 34) {
          const m = (10.5 - Math.abs(dx)) * .065 * (dx < 0 ? -1 : 1);
          to[i][0] += m; to[j][0] -= m;
        }
      }
      to[i][0] += (from[i][0] - to[i][0]) * .012;
      to[i][1] += (from[i][1] - to[i][1]) * .012;
      const p = to[i], id = IDS[i];
      if (id === ARCHIVE.in) { p[0] = 0; p[1] = 22; continue; }
      if (id === ARCHIVE.gate) { p[0] = 0; p[1] = RING.z + RING.r - 12; continue; }
      const side = Math.sign(from[i][0]) || 1;
      if (Math.abs(p[0]) < 8 && id !== '3:6' && id !== '3:19') p[0] = side * 8;
      let a = Math.atan2(p[0] - RING.x, p[1] - RING.z);
      const part = partOf(id), maxA = part === 0 ? 1.32 : 1.5;
      a = clamp(a, -maxA, maxA);
      const [least, most] = [
        [inner(a) + 12, WAYS_R[0] - 9.5],
        [WAYS_R[0] + 10.5, WAYS_R[1] - 9.5],
        [WAYS_R[1] + 10.5, RING.r - 11.5],
      ][part];
      const r = clamp(farOut(p), least, most);
      p[0] = RING.x + Math.sin(a) * r;
      p[1] = RING.z + Math.cos(a) * r;
    }
  }
  return [...from.map((p, i) => ({ x: p[0], z: p[1], dx: to[i][0] - p[0], dz: to[i][1] - p[1] })), ...Array.from({ length: 12 }, (_, i) => ({ x: 0, z: i * 10, dx: 0, dz: 0 }))];
})();

const lay = (px: number, py: number): XZ => {
  const [x, z] = plain(px, py);
  let sx = 0, sz = 0, all = 0;
  for (const q of PULL) {
    const w = 1 / ((x - q.x) ** 2 + (z - q.z) ** 2 + .05) ** 1.5;
    sx += q.dx * w; sz += q.dz * w; all += w;
  }
  return [x + sx / all, z + sz / all];
};
const at = (p: readonly [number, number]): XZ => lay(p[0] * 1680, p[1] * 944);

export const SPOT = Object.fromEntries(IDS.map(id => [id, at(groundOf(id, 3))])) as Record<string, XZ>;
const GATES: [readonly [number, number], XZ][] = [
  [MAPS[3].inn!.sign, [0, -9]],
  [MAPS[3].inn!.ground, [0, 1.2]],
  [MAPS[3].out!.sign, [0, RING.z + RING.r]],
  [MAPS[3].out!.ground, [0, RING.z + RING.r - 12]],
];
export const layOut = (x: number, y: number): XZ => GATES.find(([g]) => g[0] === x && g[1] === y)?.[1] ?? at([x, y]);

export const MAIN: XZ[] = [[0, 0], [0, RING.z + RING.r + 1]];
export const roads: XZ[][] = LINKS.filter(l => l.a[0] === '3' && l.b[0] === '3').map(l => round(road(l.a, l.b).map(at)));
/** Two wide flat Book-Cart Ways sweeping cleanly across the district. Reused in `canals` slot of `Plan` with `rails: true` (no water, no ditches, no bridges). */
export const canals: XZ[][] = ([0, 1] as const).map(n => Array.from({ length: 121 }, (_, i) => {
  const a = (i / 60 - 1) * 1.98, r = WAYS_R[n];
  return [RING.x + Math.sin(a) * r, RING.z + Math.cos(a) * r] as XZ;
}));

const NUDGE: Record<number, XZ> = { 0: [0, -2.5], 40: [0, -3.5] };
export const STANDS = ARCHIVE_BUILD.map((b, i) => {
  const [x, z] = SPOT['3:' + i];
  const [dx, dz] = NUDGE[i] ?? [i % 2 ? .7 : -.7, -3.2];
  return { id: '3:' + i, x: x + dx, z: z + dz, half: b.wide / 2, from: .5 + farOut([x, z]) * .009 };
});

/** Places filler houses, abandoned book-carts, paper stacks, unlit iron lamps, dead trees, and Ring 2 roofs behind the inner wall. Deterministic seed. */
export function layLand(): Record<string, Bit[]> {
  let seed = 23;
  const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const free: XZ[] = [], land: Record<string, Bit[]> = {};
  const put = (n: string, x: number, z: number, w: number, f = 1) => { free.push([x, z]); (land[n] ??= []).push({ x, z, w, f }); };
  const all = [...roads, MAIN], flip = () => dice() < .5 ? -1 : 1;
  const polar = (a: number, r: number): XZ => [RING.x + Math.sin(a) * r, RING.z + Math.cos(a) * r];
  const fits = (x: number, z: number, w: number, trackGap: number, room: number, tall = false) => {
    const p: XZ = [x, z];
    return farOut(p) < RING.r - 6
      && Math.hypot(x - CITY.x, z - CITY.z) > CITY.r + 5
      && off(p, all) > w * .5 + 1.9
      && off(p, canals) > trackGap
      && !free.some(q => Math.hypot(q[0] - x, (q[1] - z) * 1.2) < room)
      && !IDS.some(id => {
        const dx = Math.abs(SPOT[id][0] - x), dz = z - SPOT[id][1];
        return Math.hypot(dx, dz) < 6.8 || (dx < w * .6 + 4 && dz > -1 && dz < (tall ? 14 : 12));
      })
      && !STANDS.some(q => Math.abs(q.x - x) < q.half * 1.42 + w * .5 - .6 && z - q.z > -7 && z - q.z < 13);
  };

  // Lit lamps near the Gatehouse glow; outer street lamps sit cold until heroes light Reading Lamps.
  for (let i = 1; i < 11; i++) for (const q of [-1, 1]) {
    if ((i + (q > 0 ? 1 : 0)) % 2 && off([q * 5.6, i * 11.2], roads) > 2.4 && off([q * 5.6, i * 11.2], canals) > 5)
      put(i < 4 ? 'lamp' : 'ironpost', q * 5.6, i * 11.2, 2.0, q);
  }

  // Abandoned wooden book-carts lined cleanly beside both flat Book-Cart Ways!
  for (const line of canals) for (let i = 6; i < line.length - 6; i += 7) {
    if (dice() < .35) continue;
    const side = flip(), a = Math.atan2(line[i][0] - RING.x, line[i][1] - RING.z);
    const [x, z] = polar(a, farOut(line[i]) + side * 4.4);
    if (off([x, z], all) > 3.2 && !free.some(q => Math.hypot(q[0] - x, q[1] - z) < 7) && IDS.every(id => Math.hypot(SPOT[id][0] - x, SPOT[id][1] - z) > 7.5))
      put('bookcart', x, z, 3.6 + dice() * .8, flip());
  }

  // Paper stacks and unlit archive lamp posts along side streets.
  for (const r of roads) {
    const m = Math.floor(r.length * .5), [x, z] = r[m], [u, v] = r[m - 1], L = Math.hypot(x - u, z - v) || 1;
    const p: XZ = [x + (z - v) / L * 3.5, z - (x - u) / L * 3.5];
    if (off(p, all) > 2.9 && off(p, canals) > 5 && !STANDS.some(q => Math.abs(q.x - p[0]) < q.half + 1.2 && p[1] - q.z > -9 && p[1] - q.z < 1.5) && IDS.every(id => Math.hypot(SPOT[id][0] - p[0], SPOT[id][1] - p[1]) > 7) && !free.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 10))
      put(dice() < .55 ? 'paperstack' : 'ironpost', p[0], p[1], dice() < .5 ? 2.6 : 2.0, flip());
  }

  // Clusters of pale-stone, muted violet-slate printing-town filler homes.
  const HOMES: [string, number][] = [['archrow', 8.4], ['archhome', 4.4], ['archhut', 4.6], ['archhome', 4.2], ['archrow', 7.8]];
  const towns: XZ[] = [];
  for (let got = 0, tries = 0; got < 68 && tries < 8500; tries++) {
    const [cx, cz] = polar((dice() - .5) * 4.5, 36 + Math.sqrt(dice()) * (RING.r - 44));
    if (!fits(cx, cz, 5, 7.5, 5.6) || towns.some(q => Math.hypot(q[0] - cx, q[1] - cz) < (cz < -40 ? 22 : 12))) continue;
    got++; towns.push([cx, cz]);
    const many = 1 + Math.floor(dice() * 3);
    for (let i = 0; i < many; i++) {
      const [n, w] = HOMES[Math.floor(dice() * HOMES.length)];
      const x = cx + (i % 3 - 1) * 7.6 + (dice() - .5) * 1.4, z = cz + Math.floor(i / 3) * 6.2 + (dice() - .5) * 2.4;
      if (fits(x, z, w, 7, 5.8)) put(n, x, z, w * (.92 + dice() * .16), flip());
    }
  }

  // Ring 2's pale teal roofs showing behind the inner wall.
  for (let z = -118, row = 0; z < -8; z += 9.2, row++) for (let x = -56 + (row % 2) * 3.8; x <= 56; x += 7.6) {
    const X = x + (dice() - .5) * 2.6, Z = z + (dice() - .5) * 4;
    if (Math.hypot(X, Z - CITY.z) > CITY.r - 5 || (Math.abs(X) < 5 && Z > -36)) continue;
    const [n, w] = ([['wardhome', 4.4], ['wardhut', 4.8], ['wardrow', 7.6]] as [string, number][])[Math.floor(dice() * 3)];
    put(n, X, Z, w * 1.08, flip());
  }

  // Sparse trees, scattered paper crates, hedges, fences, rubble — outer ring grows bleaker.
  const KINDS: [string, number, number, number, number][] = [
    ['birch', 5, 14, 38, 128], ['pine', 5, 12, 68, 152], ['tree', 6.2, 20, 96, 156],
    ['hedge', 5, 10, 38, 114], ['paperstack', 2.8, 22, 36, 152], ['bookcart', 3.5, 8, 44, 150],
    ['rocks', 4, 10, 62, 154], ['fence', 4.8, 9, 36, 152], ['rubble', 3.6, 8, 94, 154],
  ];
  for (const [n, w, many, from, until] of KINDS) for (let got = 0, tries = 0; got < many && tries < 1400; tries++) {
    const [x, z] = polar((dice() - .5) * 4.4, from + Math.sqrt(dice()) * (until - from));
    if (!fits(x, z, w, 6.2 + w * .3, SLIM.has(n) ? 5 : 6.4, SLIM.has(n))) continue;
    put(n, x, z, w * (.85 + dice() * .32), flip());
    got++;
  }
  return land;
}
