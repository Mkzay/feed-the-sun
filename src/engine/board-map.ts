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
  ...walk(1, [[4, 0], [4, 5], [4, 23], [0, 5], [5, 3], [3, 20], [3, 21], [20, 21], [20, 1], [21, 1], [21, 22], [22, 1]]),
  // west, over the canal
  ...walk(1, [[0, 2], [2, 13], [2, 9], [13, 9], [2, 18], [9, 17], [9, 19], [17, 6], [19, 6], [19, 18], [19, 26], [6, 26], [26, 10], [10, 18], [18, 8], [8, 10], [10, 1]]),
  // east, over the canal
  ...walk(1, [[23, 24], [24, 16], [16, 14], [16, 12], [14, 12], [24, 25], [12, 15], [12, 7], [15, 7], [15, 25], [15, 11], [7, 11], [21, 25]]),
  stairs('1:1', '2:0'),
  ...walk(2, [[0, 1], [1, 2], [2, 3], [2, 4], [3, 4]]),
  stairs('2:4', '3:0'),
  ...walk(3, [[0, 1], [1, 2], [2, 3], [3, 4]]),
];
export const NEXT: Record<string, string[]> = Object.fromEntries(SPOTS.map(s => [s.id, LINKS.flatMap(l => l.a === s.id ? [l.b] : l.b === s.id ? [l.a] : [])]));
export const ringOf = (id: string): Ring => SPOT[id].ring;
export const inRing = (depth: number) => SPOTS.filter(s => s.ring === depth);

/** Shortest walk from one place to another. `shut` places can be the end of a walk but never the middle. */
export function pathTo(from: string, to: string, shut: (id: string) => boolean = () => false, open: (id: string) => boolean = () => true): string[] | null {
  if (from === to) return [];
  const came: Record<string, string> = { [from]: '' }; let line = [from];
  while (line.length) {
    const then: string[] = [];
    for (const at of line) { if (at !== from && shut(at)) continue; for (const n of NEXT[at]) if (!(n in came) && open(n)) { came[n] = at; if (n === to) { const out = [n]; for (let p = at; p !== from; p = came[p]) out.unshift(p); return out; } then.push(n); } }
    line = then;
  }
  return null;
}
/** Everywhere within this many steps. */
export function reach(from: string, max: number, shut: (id: string) => boolean, open: (id: string) => boolean): string[] {
  const seen = new Set([from]); let line = [from];
  for (let n = 0; n < max && line.length; n++) line = line.flatMap(at => at !== from && shut(at) ? [] : NEXT[at].filter(x => !seen.has(x) && open(x) && seen.add(x)));
  seen.delete(from); return [...seen];
}
const far: Record<string, number> = {};
/** How many steps apart two places are. */
export const steps = (a: string, b: string) => far[a + b] ??= pathTo(a, b)?.length ?? 99;
/** Where the sea throws a hero: the closest place on the terrace above. */
export function inward(id: string): string { const r = ringOf(id); return r <= 1 ? MARKET : inRing(r - 1).sort((a, b) => steps(id, a.id) - steps(id, b.id))[0].id; }
