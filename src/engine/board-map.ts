/**
 * The board: every place, and the paths between them. They follow what is painted on the map: streets, gates and stone bridges.
 * Where each place sits on the picture is in content/world.ts, because the rules never need to know.
 */
export type Ring = 0 | 1 | 2 | 3;
export interface Spot { id: string; ring: Ring; index: number }
export const MARKET = 'M';
const terrace = (depth: Ring, places: number): Spot[] => Array.from({ length: places }, (_, index) => ({ id: `${depth}:${index}`, ring: depth, index }));
/** How many places each ring has. The first has 27, so there is room for nine heroes. The outer ones will grow the same way. */
export const PLACES_ON = [1, 27, 5, 5];
export const SPOTS: Spot[] = [{ id: MARKET, ring: 0, index: 0 }, ...([1, 2, 3] as Ring[]).flatMap(r => terrace(r, PLACES_ON[r]))];
export const SPOT: Record<string, Spot> = Object.fromEntries(SPOTS.map(s => [s.id, s]));
/** `stairs` go between terraces. `path` stays on one. */
export interface Link { a: string; b: string; kind: 'path' | 'stairs' }
const walk = (depth: number, pairs: [number, number][]): Link[] => pairs.map(([a, b]) => ({ a: `${depth}:${a}`, b: `${depth}:${b}`, kind: 'path' }));
const stairs = (a: string, b: string): Link => ({ a, b, kind: 'stairs' });
export const LINKS: Link[] = [
  stairs(MARKET, '1:4'),
  // the road from the city gate to the outer gate, and what stands beside it
  ...walk(1, [[4, 0], [4, 5], [4, 23], [0, 5], [5, 3], [3, 20], [3, 21], [20, 21], [20, 1], [21, 1], [21, 22], [22, 1], [4, 3], [23, 3]]),
  // west, over the canal
  ...walk(1, [[0, 2], [2, 13], [2, 9], [13, 9], [2, 18], [9, 17], [9, 19], [17, 6], [19, 6], [19, 18], [19, 26], [6, 26], [26, 10], [10, 18], [18, 8], [8, 10], [10, 1], [8, 1], [8, 20]]),
  // east, over the canal
  ...walk(1, [[23, 24], [24, 16], [16, 14], [16, 12], [14, 12], [24, 25], [12, 15], [12, 7], [15, 7], [15, 25], [15, 11], [7, 11], [21, 25], [16, 15]]),
  stairs('1:1', '2:0'),
  ...walk(2, [[0, 1], [1, 2], [2, 3], [2, 4], [3, 4]]),
  stairs('2:4', '3:0'),
  ...walk(3, [[0, 1], [1, 2], [2, 3], [3, 4]]),
];
export const NEXT: Record<string, string[]> = Object.fromEntries(SPOTS.map(s => [s.id, LINKS.flatMap(l => l.a === s.id ? [l.b] : l.b === s.id ? [l.a] : [])]));
/** Ring 1's shortcuts. Each is opened once, from its far side, and then stays open for that game. Clues about how far the key is never count them. */
export type WayId = 'canal' | 'stage' | 'watch';
export const WAYS: Record<WayId, { near: string; far: string }> = { canal: { near: '1:5', far: '1:9' }, stage: { near: '1:22', far: '1:11' }, watch: { near: MARKET, far: '1:24' } };
export const WAY_IDS = Object.keys(WAYS) as WayId[];
/** A road between two places on the same ring, named after both its ends. */
export type RoadId = `${string}|${string}`;
export const roadOf = (a: string, b: string): RoadId => a < b ? `${a}|${b}` : `${b}|${a}`;
export const endsOf = (road: RoadId) => road.split('|') as [string, string];
/** How tonight's map differs from the painted one: shortcuts that are open, and roads that are shut. */
export type Change = WayId | RoadId;
const isWay = (x: Change): x is WayId => x in WAYS;
/** The streets as they are after some changes. Worked out once for each set of changes, because walks ask for it thousands of times. */
interface Streets { next: Record<string, string[]>; far: Record<string, number> }
const streets = new Map<string, Streets>(), painted: Streets = { next: NEXT, far: {} };
function streetsOf(changes: readonly Change[]): Streets {
  if (!changes.length) return painted; const key = changes.join(), had = streets.get(key); if (had) return had;
  const ways = changes.filter(isWay), shut = new Set<string>(changes.filter(x => !isWay(x))), next: Streets['next'] = {};
  for (const id of Object.keys(NEXT)) next[id] = [...NEXT[id], ...ways.flatMap(w => WAYS[w].near === id ? [WAYS[w].far] : WAYS[w].far === id ? [WAYS[w].near] : [])].filter(x => !shut.has(roadOf(id, x)));
  /* a server runs for weeks, and every night is different */
  if (streets.size > 300) streets.clear(); const made = { next, far: {} }; streets.set(key, made); return made;
}
/** Every place one step away, counting the shortcuts that are open and leaving out the roads that are shut. */
export const nextTo = (id: string, changes: readonly Change[] = []): string[] => streetsOf(changes).next[id];
export const ringOf = (id: string): Ring => SPOT[id].ring;
export const inRing = (depth: number) => SPOTS.filter(s => s.ring === depth);

/** How long each painted road is, in thousandths of the map's width. The test checks these against the picture. */
export const LENGTH: Record<string, number> = {
  '1:4>1:0': 77, '1:4>1:5': 98, '1:4>1:23': 122, '1:0>1:5': 40, '1:5>1:3': 135, '1:3>1:20': 71, '1:3>1:21': 63, '1:20>1:21': 38, '1:20>1:1': 39,
  '1:21>1:1': 84, '1:21>1:22': 104, '1:22>1:1': 137, '1:4>1:3': 162, '1:23>1:3': 129, '1:0>1:2': 59, '1:2>1:13': 167, '1:2>1:9': 191, '1:13>1:9': 119,
  '1:2>1:18': 110, '1:9>1:17': 140, '1:9>1:19': 68, '1:17>1:6': 208, '1:19>1:6': 70, '1:19>1:18': 121, '1:19>1:26': 161, '1:6>1:26': 118, '1:26>1:10': 117,
  '1:10>1:18': 48, '1:18>1:8': 63, '1:8>1:10': 68, '1:10>1:1': 161, '1:8>1:1': 192, '1:8>1:20': 232, '1:23>1:24': 119, '1:24>1:16': 91, '1:16>1:14': 56,
  '1:16>1:12': 115, '1:14>1:12': 102, '1:24>1:25': 132, '1:12>1:15': 116, '1:12>1:7': 92, '1:15>1:7': 112, '1:15>1:25': 67, '1:15>1:11': 112, '1:7>1:11': 132,
  '1:21>1:25': 254, '1:16>1:15': 170, '2:0>2:1': 103, '2:1>2:2': 158, '2:2>2:3': 185, '2:2>2:4': 366, '2:3>2:4': 237, '3:0>3:1': 112, '3:1>3:2': 191,
  '3:2>3:3': 121, '3:3>3:4': 144,
  '1:5>1:9': 290, '1:22>1:11': 281, 'M>1:24': 297,
};
const long = (a: string, b: string) => LENGTH[`${a}>${b}`] ?? LENGTH[`${b}>${a}`] ?? 100;
/**
 * The best walk from one place to another: fewest actions first, then the shortest road. One action walks `stride` places.
 * `shut` places can be the end of a walk but never the middle.
 */
export function pathTo(from: string, to: string, shut: (id: string) => boolean = () => false, open: (id: string) => boolean = () => true, stride = 1, changes: readonly Change[] = []): string[] | null {
  if (from === to) return []; const { next } = streetsOf(changes);
  type Way = { len: number; path: string[] }; let line = new Map<string, Way>([[from, { len: 0, path: [] }]]), best: Way | null = null, last = SPOTS.length;
  const seen = new Set([from]);
  for (let n = 1; n <= last && line.size; n++) {
    const then = new Map<string, Way>(); let fresh = false;
    for (const [at, way] of line) { if (at === to || (at !== from && shut(at))) continue; for (const x of next[at]) { if (!open(x) || x === from) continue; const len = way.len + long(at, x), had = then.get(x); if (!had || len < had.len) then.set(x, { len, path: [...way.path, x] }); if (!seen.has(x)) { seen.add(x); fresh = true; } } }
    const here = then.get(to); if (here && (!best || here.len < best.len)) { if (!best) last = Math.ceil(n / stride) * stride; best = here; }
    if (!best && !fresh) return null; line = then;
  }
  return best && best.path;
}
/** Everywhere within this many steps. */
export function reach(from: string, max: number, shut: (id: string) => boolean, open: (id: string) => boolean, changes: readonly Change[] = []): string[] {
  const { next } = streetsOf(changes), seen = new Set([from]); let line = [from];
  for (let n = 0; n < max && line.length; n++) line = line.flatMap(at => at !== from && shut(at) ? [] : next[at].filter(x => !seen.has(x) && open(x) && seen.add(x)));
  seen.delete(from); return [...seen];
}
/** How many steps apart two places are. */
export const steps = (a: string, b: string, changes: readonly Change[] = []) => { const { far } = streetsOf(changes); return far[a + b] ??= pathTo(a, b, undefined, undefined, 1, changes)?.length ?? 99; };
/** Where the sea throws a hero: the closest place on the terrace above. */
export function inward(id: string): string { const r = ringOf(id); return r <= 1 ? MARKET : inRing(r - 1).sort((a, b) => steps(id, a.id) - steps(id, b.id))[0].id; }
