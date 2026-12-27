import type { FirstHero as HeroId, State } from '../engine/types.ts';
import { LONG, RULES, SITES } from '../engine/rules.ts';
export interface Save { state: State; log: string[]; spots: Record<string, number>; /** the night whose omen has been read */ read?: number }
const KEY = 'godmarket.save', BEST = 'godmarket.best';
/** Games saved by an older version keep working: fill in what did not exist yet. */
function mend(s: State) {
  s.empty ??= []; s.mode ??= 'one'; s.night ??= 1; s.sites ??= SITES.map(x => [...x]); s.omen ??= null; s.omens ??= []; s.offers ??= { V: ['V'], A: ['A'], I: ['I'] }; s.tally ??= { fed: 0, paid: 0 }; s.dawn ??= null; if (s.choosing) s.choosing.startSun ??= RULES.startSun - RULES.sunBurns;
  for (const x of Object.values(s.heroes) as (State['heroes'][HeroId] & { paid?: string | null; forgot?: HeroId | null })[]) { x.gift ??= x.god; x.sold ??= x.forgot ? [x.forgot] : x.paid === 'year' ? ['year'] : []; x.swallow ??= 0; x.stand ??= false; x.reread ??= false; x.kindness ??= 0; x.rank ??= 0; }
}
export function loadSave(): Save | null { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null; if (s?.state) mend(s.state); return s?.state?.version === 1 && s.state.phase !== 'end' ? s : null; } catch { return null; } }
export function writeSave(s: Save | null) { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* storage is full or off: play on without saving */ } }
/** The best end to three nights so far: how many nights the city lived, and how many of the three marks were saved. */
export interface Best { marks: number; nights: number }
export function loadBest(): Best | null { try { return JSON.parse(localStorage.getItem(BEST) ?? 'null') as Best | null; } catch { return null; } }
/** Returns true if this beats the last best. */
export function writeBest(b: Best) { const was = loadBest(), better = !was || b.marks > was.marks || (b.marks === was.marks && b.nights > was.nights); if (better) try { localStorage.setItem(BEST, JSON.stringify(b)); } catch { /* not saved */ } return better && (b.marks > 0 || b.nights >= LONG.nights - 1); }
