import { mend, type BState } from '../engine/board.ts';
/** Every saved game has a place of its own, so playing or deleting one can never harm another. The first place keeps the name it had when there was only one. */
const FIRST = 'godmarket.board', SAVED = /^godmarket\.board(?:\.(\d+))?$/;
export interface Game { slot: number; state: BState; /** When it was last played, or 0 for a game from before this was kept. */ saved: number }
const place = (slot: number) => slot === 1 ? FIRST : `${FIRST}.${slot}`;
const raw = (slot: number) => { try { return localStorage.getItem(place(slot)); } catch { return null; } };
export function loadGame(slot: number): Game | null {
  try { const { saved = 0, ...old } = JSON.parse(raw(slot) ?? 'null') as { saved?: number }, state = mend(old); return state && { slot, state, saved }; } catch { return null; }
}
/** A finished game leaves the list: save it as null. */
export function saveGame(slot: number, state: BState | null) {
  try { if (state) localStorage.setItem(place(slot), JSON.stringify({ ...state, saved: Date.now() })); else localStorage.removeItem(place(slot)); } catch { /* storage is full or off: play on without saving */ }
}
/** Every game that can still be played, the last one played first. */
export function savedGames(): Game[] {
  const slots: number[] = []; try { for (let i = 0; i < localStorage.length; i++) { const m = SAVED.exec(localStorage.key(i) ?? ''); if (m) slots.push(+(m[1] ?? 1)); } } catch { /* storage is off */ }
  return slots.map(loadGame).filter(g => g !== null).sort((a, b) => b.saved - a.saved || a.slot - b.slot);
}
/** An empty place for a new game. A save that can't be read still counts as taken, so it is never written over. */
export function freeSlot() { let n = 1; while (raw(n) !== null) n++; return n; }
