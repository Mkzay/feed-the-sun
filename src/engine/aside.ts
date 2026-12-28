import { enemyAt, hero, legal, play, type BAction, type BEvent, type BState } from './board.ts';

/** The board as everybody else sees it while one hero decides how their fight ends. */
export const without = (s: BState): BState => ({ ...s, phase: 'dive', fight: null });
/** What the rest of the crew can do in the meantime: anything that leaves that fight alone. */
export function asideLegal(s: BState): BAction[] {
  if (s.phase !== 'fight' || !s.fight) return []; const who = s.fight.hero, at = hero(s, who).at;
  return legal(without(s)).filter(a => 'hero' in a && a.hero !== who && a.type !== 'fight' && hero(s, a.hero).at !== at && !('spot' in a && a.spot === at) && !('to' in a && a.to === who) && !('friend' in a && a.friend === who));
}
/** Plays one of those moves, and puts the fight back as it was. Nothing, if the move would need an answer of its own first. */
export function playAside(s: BState, a: BAction): { state: BState; events: BEvent[] } | null {
  const r = play(without(s), a), who = s.fight!.hero; return r.state.phase === 'dive' && r.state.round === s.round && hero(r.state, who).hp > 0 && enemyAt(r.state, hero(s, who).at) ? { ...r, state: { ...r.state, phase: 'fight', fight: s.fight } } : null;
}
