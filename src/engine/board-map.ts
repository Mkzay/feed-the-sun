/**
 * The board: every place, and the paths between them. They follow what is painted on the map: streets, gates and stone bridges.
 * Where each place sits on the picture is in content/world.ts, because the rules never need to know.
 */
export type Ring = 0 | 1 | 2 | 3;
export interface Spot { id: string; ring: Ring; index: number }
export const MARKET = 'M';
const terrace = (depth: Ring, places: number): Spot[] => Array.from({ length: places }, (_, index) => ({ id: `${depth}:${index}`, ring: depth, index }));
/** How many places each ring has. The first has 27, the second 34, and the third 41. */
export const PLACES_ON = [1, 27, 34, 41];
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
  // the upper step, by Ring 1's wall: west of the main road, and east of it
  ...walk(2, [[0, 1], [0, 6], [1, 2], [2, 3], [2, 5], [3, 4], [5, 6], [0, 7], [7, 8], [7, 10], [8, 9], [8, 10], [9, 10], [9, 11], [11, 12], [11, 13], [12, 13]]),
  // the three painted bridges to the middle town
  ...walk(2, [[5, 15], [6, 15], [0, 17], [7, 18], [11, 21], [11, 22]]),
  // the middle town, from the stone garden to the bandage loft
  ...walk(2, [[14, 15], [15, 16], [16, 17], [17, 18], [17, 19], [18, 19], [19, 20], [20, 21], [21, 23], [21, 22], [22, 23], [22, 24], [23, 24]]),
  // the bridges to the lower town
  ...walk(2, [[14, 25], [15, 25], [16, 27], [17, 28], [19, 30], [23, 33]]),
  // the lower town, along the outer wall
  ...walk(2, [[25, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33]]),
  stairs('2:29', '3:0'),
  // Press Quarter (upper, 13), crossings over the upper flat Book-Cart Way, Reading Courts (middle, 14), crossings over the lower flat Book-Cart Way, Vault Grounds (lower, 14)
  ...walk(3, [[0,4],[0,5],[0,6],[0,7],[0,8],[1,2],[1,4],[2,3],[2,13],[3,4],[3,5],[3,14],[4,5],[5,6],[5,17],[6,7],[6,19],[7,8],[7,9],[7,22],[8,9],[8,10],[9,10],[9,12],[9,23],[10,11],[11,12],[12,25],[13,14],[13,27],[14,15],[14,28],[15,16],[15,17],[16,17],[16,18],[16,30],[17,19],[18,19],[18,20],[18,32],[19,20],[19,21],[20,21],[20,33],[21,22],[21,23],[21,35],[22,23],[23,24],[24,25],[24,26],[24,38],[25,26],[26,39],[27,28],[28,29],[29,30],[29,31],[30,31],[30,32],[31,32],[31,40],[32,33],[32,40],[33,34],[33,40],[34,35],[34,37],[34,40],[35,36],[36,37],[37,38],[38,39]]),
];
export const NEXT: Record<string, string[]> = Object.fromEntries(SPOTS.map(s => [s.id, LINKS.flatMap(l => l.a === s.id ? [l.b] : l.b === s.id ? [l.a] : [])]));
/** The shortcuts, three on each ring told as a chapter. Each is opened once, from its far side, and then stays open for that game. Clues about how far the key is never count them. */
export type WayId = 'canal' | 'stage' | 'watch' | 'chute' | 'back' | 'ladder' | 'paper' | 'passage' | 'lane';
export const WAYS: Record<WayId, { near: string; far: string }> = { canal: { near: '1:5', far: '1:9' }, stage: { near: '1:22', far: '1:11' }, watch: { near: MARKET, far: '1:24' }, chute: { near: '2:10', far: '2:20' }, back: { near: '2:4', far: '2:14' }, ladder: { near: '2:21', far: '2:31' }, paper: { near: '3:1', far: '3:15' }, passage: { near: '3:22', far: '3:36' }, lane: { near: '3:11', far: '3:38' } };
export const WAY_IDS = Object.keys(WAYS) as WayId[];
/** The ring a shortcut is on. */
export const wayRing = (w: WayId): Ring => SPOT[WAYS[w].far].ring;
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
  '1:21>1:25': 254, '1:16>1:15': 170,
  '1:5>1:9': 290, '1:22>1:11': 281, 'M>1:24': 297,
  '2:0>2:1': 104, '2:0>2:6': 129, '2:1>2:2': 67, '2:2>2:3': 102, '2:2>2:5': 74, '2:3>2:4': 47, '2:5>2:6': 98, '2:0>2:7': 47, '2:7>2:8': 77, '2:7>2:10': 93,
  '2:8>2:9': 50, '2:8>2:10': 33, '2:9>2:10': 59, '2:9>2:11': 83, '2:11>2:12': 133, '2:11>2:13': 70, '2:12>2:13': 63, '2:5>2:15': 165, '2:6>2:15': 218, '2:0>2:17': 180,
  '2:7>2:18': 125, '2:11>2:21': 144, '2:11>2:22': 119, '2:14>2:15': 76, '2:15>2:16': 104, '2:16>2:17': 153, '2:17>2:18': 94, '2:17>2:19': 119, '2:18>2:19': 114, '2:19>2:20': 51,
  '2:20>2:21': 112, '2:21>2:23': 137, '2:21>2:22': 115, '2:22>2:23': 95, '2:22>2:24': 93, '2:23>2:24': 51, '2:14>2:25': 112, '2:15>2:25': 136, '2:16>2:27': 168, '2:17>2:28': 166,
  '2:19>2:30': 225, '2:23>2:33': 74, '2:25>2:26': 124, '2:26>2:27': 123, '2:27>2:28': 108, '2:28>2:29': 83, '2:29>2:30': 124, '2:30>2:31': 92, '2:31>2:32': 129, '2:32>2:33': 119,
  '2:10>2:20': 117, '2:4>2:14': 115, '2:21>2:31': 100,
  '3:0>3:4': 150, '3:0>3:5': 107, '3:0>3:6': 77, '3:0>3:7': 120, '3:0>3:8': 153, '3:1>3:2': 110, '3:1>3:4': 111, '3:2>3:3': 127,
  '3:2>3:13': 125, '3:3>3:4': 93, '3:3>3:5': 155, '3:3>3:14': 106, '3:4>3:5': 102, '3:5>3:6': 77, '3:5>3:17': 66, '3:6>3:7': 97,
  '3:6>3:19': 74, '3:7>3:8': 94, '3:7>3:9': 126, '3:7>3:22': 112, '3:8>3:9': 82, '3:8>3:10': 107, '3:9>3:10': 72, '3:9>3:12': 128,
  '3:9>3:23': 119, '3:10>3:11': 70, '3:11>3:12': 52, '3:12>3:25': 85, '3:13>3:14': 122, '3:13>3:27': 71, '3:14>3:15': 89, '3:14>3:28': 115,
  '3:15>3:16': 72, '3:15>3:17': 108, '3:16>3:17': 63, '3:16>3:18': 85, '3:16>3:30': 74, '3:17>3:19': 146, '3:18>3:19': 72, '3:18>3:20': 130,
  '3:18>3:32': 97, '3:19>3:20': 66, '3:19>3:21': 123, '3:20>3:21': 66, '3:20>3:33': 78, '3:21>3:22': 84, '3:21>3:23': 130, '3:21>3:35': 106,
  '3:22>3:23': 66, '3:23>3:24': 80, '3:24>3:25': 97, '3:24>3:26': 93, '3:24>3:38': 98, '3:25>3:26': 75, '3:26>3:39': 38, '3:27>3:28': 90,
  '3:28>3:29': 80, '3:29>3:30': 67, '3:29>3:31': 95, '3:30>3:31': 52, '3:30>3:32': 95, '3:31>3:32': 62, '3:31>3:40': 130, '3:32>3:33': 121,
  '3:32>3:40': 77, '3:33>3:34': 60, '3:33>3:40': 70, '3:34>3:35': 69, '3:34>3:37': 197, '3:34>3:40': 112, '3:35>3:36': 81, '3:36>3:37': 50,
  '3:37>3:38': 65, '3:38>3:39': 103, '3:1>3:15': 176, '3:22>3:36': 132, '3:11>3:38': 224,
};
/* looked up thousands of times a move, so it is kept by place */
const LONG: Record<string, Record<string, number>> = {}; for (const [k, n] of Object.entries(LENGTH)) { const [a, b] = k.split('>'); (LONG[a] ??= {})[b] = n; (LONG[b] ??= {})[a] ??= n; }
const long = (a: string, b: string) => LONG[a]?.[b] ?? 100;
/**
 * The best walk from one place to another: fewest actions first, then the shortest road. One action walks `stride` places.
 * `shut` places can be the end of a walk but never the middle.
 */
export function pathTo(from: string, to: string, shut: (id: string) => boolean = () => false, open: (id: string) => boolean = () => true, stride = 1, changes: readonly Change[] = []): string[] | null {
  if (from === to) return []; const { next } = streetsOf(changes);
  type Way = { len: number; at: string; by: Way | null }; let line = new Map<string, Way>([[from, { len: 0, at: from, by: null }]]), best: Way | null = null, last = SPOTS.length;
  const seen = new Set([from]);
  for (let n = 1; n <= last && line.size; n++) {
    const then = new Map<string, Way>(); let fresh = false;
    for (const [at, way] of line) { if (at === to || (at !== from && shut(at))) continue; for (const x of next[at]) { if (!open(x) || x === from) continue; const len = way.len + long(at, x), had = then.get(x); if (!had || len < had.len) then.set(x, { len, at: x, by: way }); if (!seen.has(x)) { seen.add(x); fresh = true; } } }
    const here = then.get(to); if (here && (!best || here.len < best.len)) { if (!best) last = Math.ceil(n / stride) * stride; best = here; }
    if (!best && !fresh) return null; line = then;
  }
  if (!best) return null; const path: string[] = []; for (let w: Way | null = best; w?.by; w = w.by) path.unshift(w.at); return path;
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
