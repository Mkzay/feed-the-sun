import { LONG } from '../engine/rules.ts';
const BEST = 'godmarket.best';
/** The best end to three nights so far: how many nights the city lived, and how many of the three marks were saved. */
export interface Best { marks: number; nights: number }
export function loadBest(): Best | null { try { return JSON.parse(localStorage.getItem(BEST) ?? 'null') as Best | null; } catch { return null; } }
/** Returns true if this beats the last best. */
export function writeBest(b: Best) { const was = loadBest(), better = !was || b.marks > was.marks || (b.marks === was.marks && b.nights > was.nights); if (better) try { localStorage.setItem(BEST, JSON.stringify(b)); } catch { /* not saved */ } return better && (b.marks > 0 || b.nights >= LONG.nights - 1); }
