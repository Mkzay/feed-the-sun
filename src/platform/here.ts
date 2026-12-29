/** Remembers where this tab is, so loading the page again brings you back there instead of to the first screen. A new tab still starts at the beginning. */
export type Here = { slot: number } | { room: string; role: 'display' | 'player' } | { tutorial: true };
interface Shelf { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const KEY = 'godmarket.here', /** If coming back fails this often in a row, the first screen is the way out. */ TRIES = 2;
const shelf = (): Shelf | null => { try { return sessionStorage; } catch { return null; } };
/** Call it when a game stands on the screen, and with null when the player leaves it. */
export function stay(at: Here | null, on = shelf()) { try { if (at) on?.setItem(KEY, JSON.stringify(at)); else on?.removeItem(KEY); } catch { /* storage is off: the page starts at the first screen */ } }
/** Where to go back to, or null. Every time it is asked without arriving counts as a try. */
export function comeBack(on = shelf()): Here | null {
  try {
    const { tries = 0, ...at } = JSON.parse(on?.getItem(KEY) ?? 'null') ?? {} as { tries?: number }, good = Number.isInteger(at.slot) && at.slot > 0 || typeof at.room === 'string' && (at.role === 'display' || at.role === 'player') || at.tutorial === true;
    if (!good || tries >= TRIES) { stay(null, on); return null; } on?.setItem(KEY, JSON.stringify({ ...at, tries: tries + 1 })); return at as Here;
  } catch { stay(null, on); return null; }
}
/** Leaves one kind of place, and only that one: the tutorial can be open on top of a waiting room. */
export const inside = (on = shelf()): Here | null => { try { const { tries: _, ...at } = JSON.parse(on?.getItem(KEY) ?? 'null') ?? {}; return Object.keys(at).length ? at as Here : null; } catch { return null; } };
