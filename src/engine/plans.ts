import { chestMax, hero, legal, play, roster, safeSun, sunNeeds, tomorrow, type BAction, type BState, type Sun } from './board.ts';
import { LONG } from './rules.ts';
import type { HeroId } from './types.ts';

/** Ways to spend what came home. A crew votes for one of these, instead of everybody reaching into the same pile. */
export type PlanId = 'sun' | 'debts' | 'save';
export const PLANS: PlanId[] = ['sun', 'debts', 'save'];
export interface Plan {
  id: PlanId;
  /** Every move the plan makes. The morning still has to be finished afterwards. */
  moves: BAction[];
  /** How it leaves things: the sun, what everyone still owes, and what is over for the chest. */
  sun: Sun; fed: number; owed: number; left: number;
  /** Gems it takes out of the chest. */
  fetched: number;
  /** Exact morning arithmetic: carried pool + chest gems before spending, spent on sun/debts, and final saved/lost totals. */
  carried: number;
  chestBefore: number;
  sunSpent: number;
  debtSpent: number;
  saved: number;
  lost: number;
}

/** What a plan would do this morning. Whatever the plan, the sun never goes out while there is a gem to feed it. */
export function planOf(from: BState, id: PlanId): Plan {
  let s = from; const moves: BAction[] = [];
  const carried = from.choosing!.pool, chestBefore = from.chapter?.chest?.gems ?? 0, fedBefore = from.fed;
  const does = (a: BAction) => { if (!legal(s).some(x => x.type === a.type && (!('hero' in a) || ('hero' in x && x.hero === a.hero)))) return false; s = play(s, a).state; moves.push(a); return true; };
  const feed = (to: number, chest: boolean) => { while (s.fed < to) { if (!s.choosing!.pool && !(chest && does({ type: 'fetch' }))) return; if (!does({ type: 'burn' })) return; } };
  /** The deepest debt first: that is the one the gods act on. */
  const worst = (): HeroId | undefined => roster(s).filter(k => hero(s, k).debt > 0).sort((a, b) => hero(s, b).debt - hero(s, a).debt)[0];
  const settle = (chestAll: boolean) => { for (let k = worst(); k; k = worst()) { const danger = hero(s, k).debt >= LONG.takenAt; if (!s.choosing!.pool && !s.choosing!.credit && !((chestAll || danger) && does({ type: 'fetch' }))) return; if (!does({ type: 'pay', hero: k })) return; } };
  while (s.choosing!.credit && worst()) if (!does({ type: 'pay', hero: worst()! })) break;
  if (id === 'debts') { feed(1, true); settle(true); feed(sunNeeds(s), true); }
  else if (id === 'sun') { feed(safeSun(s), true); feed(sunNeeds(s), true); settle(true); }
  else { feed(safeSun(s), true); settle(false); }
  const left = s.choosing!.pool, fetched = moves.filter(a => a.type === 'fetch').length, sunSpent = s.fed - fedBefore;
  const creditSpent = (from.choosing!.credit) - (s.choosing!.credit), debtSpent = Math.max(0, moves.filter(a => a.type === 'pay').length - creditSpent);
  const hasChest = !!from.chapter?.chest, chestAfter = s.chapter?.chest?.gems ?? 0, cap = hasChest ? chestMax(from) : 0;
  const saved = hasChest ? Math.min(cap, chestAfter + left) : 0;
  const lost = hasChest ? Math.max(0, chestAfter + left - cap) : left;
  return { id, moves, sun: tomorrow(s), fed: s.fed, owed: roster(s).reduce((n, k) => n + hero(s, k).debt, 0), left, fetched, carried, chestBefore, sunSpent, debtSpent, saved, lost };
}

/** The plans worth voting on this morning. Two that end the same way are one plan. */
export function plansFor(s: BState): Plan[] {
  if (s.phase !== 'choose' || !s.choosing) return [];
  const out: Plan[] = [];
  for (const id of PLANS) { if (id === 'save' && !s.chapter?.chest) continue; const p = planOf(s, id); if (!out.some(q => q.fed === p.fed && q.owed === p.owed && q.left === p.left && q.fetched === p.fetched)) out.push(p); }
  return out;
}
