import type { Settings } from '../../platform/settings.ts';
/** How a hero crosses the board: always at a walk, whatever the way is. */
/** Body lengths a second. Faster than this looks like running. */
export const PACE: Record<Settings['speed'], number> = { calm: 1.8, normal: 2.2, quick: 2.3 };
/** The seconds of a walk that you watch. On a longer way you see the first steps and the last ones. */
const WATCHED: Record<Settings['speed'], number> = { calm: 6, normal: 4.4, quick: 2.4 };
/** `cut` is the part of the way that is not shown, as two shares of it. */
export interface Stride { ms: number; cut: [number, number] | null }
/** `size` is the height of the figure, in the same measure as `far`. */
export function stride(far: number, size: number, speed: Settings['speed']): Stride {
  const all = far / (size * PACE[speed]), most = WATCHED[speed]; if (all <= most * 1.3) return { ms: Math.max(500, all * 1000), cut: null };
  const half = most / 2 / all; return { ms: most * 1000, cut: [half, 1 - half] };
}
/** Turns a share of the way into a place on the line, so the pace stays the same however far apart its points are. The answer counts in points: 2.5 is halfway from the third to the fourth. */
export function steady(at: readonly (readonly [number, number])[]): (share: number) => number {
  const upTo = [0]; for (let i = 1; i < at.length; i++) upTo.push(upTo[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1])); const all = upTo[upTo.length - 1];
  return share => { if (!all || share >= 1) return at.length - 1; const want = Math.max(0, share) * all; let i = 1; while (i < at.length - 1 && upTo[i] < want) i++; return i - 1 + (want - upTo[i - 1]) / (upTo[i] - upTo[i - 1] || 1); };
}
