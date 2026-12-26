import { findsPlan, type FindUse } from './finds-plan.ts';
import type { Moves } from './moves-plan.ts';
import { DEALS, chestOf, favourCost, goal, hero, legal, newBoard, play, quest, regains, safeSun, tomorrow, type BAction, type BState } from '../src/engine/board.ts';
import type { GodId, HeroId } from '../src/engine/types.ts';
/** How a computer player shares out gems. `sun` fills the sun first, `safe` only keeps Ring 1 lit, and `wise` fills it when there is plenty. `buy` is which favours it wants, `back` whether it saves up to buy back what it sold. */
export interface MarketUse { morning: 'sun' | 'safe' | 'wise'; buy: 'never' | 'always' | 'boss' | 'shard' | GodId; back: boolean }
export const WISE = { finds: { spoon: 'keep', people: 'wise', ways: 'wise', jobs: 'near', call: 'wise', guard: 'wise' } as FindUse, moves: { dig: 'wise', listen: 'wise', gem: 'wise' } as Moves };
const CARELESS = { finds: { spoon: 'never', people: 'never', ways: 'never', call: 'never', guard: 'never' } as FindUse, moves: { dig: 'never', listen: 'never', gem: 'never' } as Moves };
export function marketPlan(s: BState, use: MarketUse, finds = WISE.finds, moves = WISE.moves): BAction {
  const all = legal(s), of = (t: BAction['type']) => all.find(a => a.type === t), base = findsPlan(s, moves, finds);
  if (s.phase === 'bargain' && s.chapter?.chest && base.type === 'setOut') {
    const owes = s.crew.flatMap(k => regains(s, k)); if (use.back && owes.length) { const a = of('regain'); if (a) return a; }
    if (use.buy === 'shard') { const list = all.filter(a => a.type === 'shard' && a.what === 'health').sort((a, b) => a.type === 'shard' && b.type === 'shard' ? (hero(s, a.hero).shards?.length ?? 0) - (hero(s, b.hero).shards?.length ?? 0) : 0); if (list[0]) return list[0]; }
    const wants = use.buy === 'always' || (use.buy === 'boss' && quest(s) === 'boss') || ['V', 'A', 'I'].includes(use.buy), keep = use.back && owes.length && use.buy !== 'always' ? DEALS.back : 0;
    if (wants && chestOf(s) - DEALS.favour >= keep) { const list = all.filter(a => a.type === 'favour' && (!'VAI'.includes(use.buy) || a.god === use.buy)).sort((a, b) => a.type === 'favour' && b.type === 'favour' ? favourCost(s, a.god) - favourCost(s, b.god) || (hero(s, a.hero).favours?.length ?? 0) - (hero(s, b.hero).favours?.length ?? 0) : 0); if (list[0]) return list[0]; }
  }
  if (s.phase === 'choose' && s.chapter?.chest) {
    const c = s.choosing!, next = tomorrow(s), g = goal(s), low = next === 'out' || next === 'guttering', debts = s.crew.reduce((n, k) => n + (hero(s, k).lost ? 0 : hero(s, k).debt), 0);
    if (low) { const a = of('burn') ?? of('fetch'); if (a) return a; } if (use.morning === 'sun' && g.sun) { const a = of('burn'); if (a) return a; }
    if (debts) { const a = c.credit || c.pool ? of('pay') : of('fetch'); if (a) return a; }
    if (use.morning === 'wise' && g.sun && c.pool + chestOf(s) >= g.sun + (s.crew.length === 1 ? DEALS.favour : 0)) { const a = of('burn') ?? of('fetch'); if (a) return a; }
    return of('finish')!;
  }
  return base;
}
export function playMarket(seed: number, crew: HeroId[], use: MarketUse, careless = false) {
  const { finds, moves } = careless ? CARELESS : WISE; let s = newBoard(seed, crew), n = 0, bright = 0, mornings = 0; const used: Record<string, number> = {};
  while (s.phase !== 'end' && n++ < 20000) { const a = marketPlan(s, use, finds, moves); if (a.type === 'favour' || a.type === 'regain') used[a.type] = (used[a.type] ?? 0) + 1; const was = s.phase, r = play(s, a); s = r.state; if (was === 'choose' && s.phase !== 'choose') { mornings++; if (s.sun === 'bright') bright++; for (const e of r.events) if (e.type === 'stored') used.over = (used.over ?? 0) + e.over; } }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { opened: s.chapter!.opened, mornings, bright, used, safe: safeSun(s) };
}
