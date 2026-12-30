/** Seeded dice: the same seed and choices always replay the same game. Needed for saves, bug reports and online play. */
function random(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const d6 = (s: { seed: number }) => 1 + Math.floor(random(s) * 6);
export function shuffle<T>(s: { seed: number }, list: T[]): T[] { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random(s) * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; }
