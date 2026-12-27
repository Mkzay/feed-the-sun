import { LINKS, MARKET, inRing, nextTo, ringOf, roadOf, type Change, type RoadId, type Ring } from './board-map.ts';

/** Which roads are worth shutting, and whether a night with some of them shut is still fair. Every ring uses the same rules. */
export const WORTH = {
  /** Shutting a road only matters if at least this many trips get longer. */
  trips: 12,
  /** A busy road is one that puts at least this many places farther from the way in. */
  places: 3,
  /** Nobody ever has to walk more than this many places farther to get home. */
  farther: 3,
};
/** Streets that share a painted road with a neighbour all the way. A sign on one would seem to block both, so these are never shut. A test compares this list with the picture. */
export const SHARED: readonly RoadId[] = ['1:0|1:4', '1:1|1:10', '1:1|1:21', '1:12|1:15', '1:13|1:2', '1:14|1:16', '1:15|1:7', '1:2|1:9', '1:20|1:8'];
/** Where heroes come in: the city for Ring 1, and the foot of the stairs for the others. */
export const wayIn = (ring: Ring): string => ring === 1 ? MARKET : LINKS.filter(l => l.kind === 'stairs').flatMap(l => ringOf(l.a) === ring - 1 && ringOf(l.b) === ring ? [l.b] : [])[0];
/** How far every place on a ring is from one of them. Places that can't be reached are missing. */
export function distances(from: string, ring: Ring, changes: readonly Change[] = []): Record<string, number> {
  const far: Record<string, number> = { [from]: 0 }; let line = [from];
  /* the city is where a walk ends, so no way round may go through it */
  while (line.length) line = line.flatMap(at => at === MARKET && at !== from ? [] : nextTo(at, changes).filter(x => (ringOf(x) === ring || x === MARKET) && !(x in far) && (far[x] = far[at] + 1)));
  return far;
}
const known: Partial<Record<Ring, { all: RoadId[]; busy: RoadId[] }>> = {};
/** The roads on a ring worth shutting, and the busy ones among them. The road from the city gate is never one of them, because it joins two rings. */
export function worthShutting(ring: Ring): { all: RoadId[]; busy: RoadId[] } {
  const had = known[ring]; if (had) return had; const inn = wayIn(ring), ids = [...new Set([inn, ...inRing(ring).map(x => x.id)])], from = (shut: RoadId[]) => Object.fromEntries(ids.map(a => [a, distances(a, ring, shut)])), plain = from([]), all: RoadId[] = [], busy: RoadId[] = [];
  for (const l of LINKS) {
    if (l.kind !== 'path' || ringOf(l.a) !== ring) continue; const road = roadOf(l.a, l.b); if (SHARED.includes(road)) continue; const now = from([road]);
    if (ids.some(a => ids.some(b => now[a][b] === undefined))) continue; let trips = 0; for (const a of ids) for (const b of ids) if (a < b && now[a][b] > plain[a][b]) trips++;
    if (trips < WORTH.trips) continue; all.push(road); if (ids.filter(a => now[inn][a] > plain[inn][a]).length >= WORTH.places) busy.push(road);
  }
  return known[ring] = { all, busy };
}
/** The promises: every place can be reached, without going through the city, and the way home is never much longer. They hold with the shortcuts, and without them. */
export function fair(ring: Ring, shut: readonly RoadId[], ways: readonly Change[] = []): boolean {
  const inn = wayIn(ring), ids = inRing(ring).map(x => x.id), all = distances(ids[0], ring, shut); if (ids.some(id => all[id] === undefined)) return false;
  return [[], ways].every(open => { const was = distances(inn, ring, open), now = distances(inn, ring, [...open, ...shut]); return ids.every(id => now[id] !== undefined && now[id] - was[id] <= WORTH.farther); });
}
