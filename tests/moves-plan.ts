import { chapterPlan } from './chapter-plan.ts';
import type { Gifts } from './board-plan.ts';
import { bonus, bossAt, bossOf, carry, digOdds, enemyAt, foeNeeds, goal, hero, legal, newBoard, play, result, up, type BAction, type BState } from '../src/engine/board.ts';
import type { HeroId } from '../src/engine/types.ts';
/** How a computer player uses the three moves with a price: digging, listening and spending a gem. A move is a real choice when using it wisely beats both never and always. */
export type Use = 'never' | 'always' | 'wise'; export interface Moves { dig: Use; listen: Use; gem: Use }
export function movesPlan(s: BState, use: Moves, gifts: Gifts = 'none'): BAction {
  const base = chapterPlan(s, gifts); if (s.phase !== 'dive') return base; /* a gem burned at the boss is worth it only when the crew can spare it, or when a hit or two will end it */ const spare = (left: number) => g.have > g.need || left <= 2; const all = legal(s), of = (type: string, k: HeroId, gem = false) => all.find(a => a.type === type && 'hero' in a && a.hero === k && 'gem' in a === gem), g = goal(s), boss = bossAt(s), odds = (k: HeroId) => Math.min(6, Math.max(0, 7 - foeNeeds(s, hero(s, k).at) + bonus(s, k))) / 6;
  if (use.dig !== 'never') for (const k of s.crew) { const a = of('dig', k); if (!a) continue; const h = hero(s, k), o = digOdds(s, k); if (use.dig === 'always' || (g.have < g.need && h.gems + o.finds <= carry(s, k) && h.hp >= 4 && (o.enemy <= 2 || (o.finds > 1 && o.enemy <= 3)) && (s.crew.length < 3 || (h.actions === 1 && g.need - g.have <= 3)))) return a; }
  if ('hero' in base) { const k = base.hero as HeroId, h = hero(s, k);
    if (enemyAt(s, h.at) && (base.type === 'fight' || base.type === 'walk')) { const a = of('listen', k); if (a && (use.listen === 'always' || (use.listen === 'wise' && (h.hp <= 2 ? odds(k) < .84 : odds(k) < .34)))) return a; }
    if (base.type === 'fight') { const a = of('fight', k, true); if (a && (use.gem === 'always' || (use.gem === 'wise' && odds(k) < .7 && (h.at === boss ? spare(bossOf(s).hits - s.chapter!.landed) : h.hp <= 2)))) return a; } }
  if (base.type === 'endRound' && use.gem !== 'never') for (const k of s.crew) { const a = of('spend', k); if (!a) continue; const h = hero(s, k), left = boss ? bossOf(s).hits - s.chapter!.landed : 0; if (use.gem === 'always' || (h.at === boss ? h.hp > 1 && odds(k) >= .5 && spare(left) : (enemyAt(s, h.at) && h.hp <= 2) || g.have > g.need)) return a; }
  return base;
}
export function playMoves(seed: number, crew: HeroId[], use: Moves, gifts: Gifts = 'none') {
  let s = newBoard(seed, crew), n = 0, turns = 0, rich = 0; const used: Record<string, number> = {};
  while (s.phase !== 'end' && n++ < 20000) { const a = movesPlan(s, use, gifts), name = 'gem' in a ? 'harder' : a.type; used[name] = (used[name] ?? 0) + 1;
    if (s.phase === 'dive' && 'hero' in a && up(s, a.hero as HeroId) && hero(s, a.hero as HeroId).actions) { turns++; if (new Set(legal(s).filter(x => 'hero' in x && x.hero === a.hero && !['walk', 'give', 'pass'].includes(x.type)).map(x => x.type + ('gem' in x ? '+' : ''))).size > 1) rich++; }
    s = play(s, a).state; }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { ...result(s), opened: s.chapter!.opened, out: s.sun === 'out', used, turns, rich };
}
