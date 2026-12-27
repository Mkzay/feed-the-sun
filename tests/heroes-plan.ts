import { findsPlan, type FindUse } from './finds-plan.ts';
import type { Moves } from './moves-plan.ts';
import { bonus, claimable, coming, enemyAt, foeNeeds, foretold, hero, legal, newBoard, oddsAt, play, result, searchable, shoveTo, up, type BAction, type BState } from '../src/engine/board.ts';
import { ringOf, steps } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
/** How a computer player uses the six later heroes. `not` leaves some of their moves alone, to see what each is worth. */
export interface PowerUse { not?: string[]; /** Bet when it is likely to pay, or every time. */ bets?: 'wise' | 'always' }
export function heroesPlan(s: BState, moves: Moves, use: FindUse, powers: PowerUse = {}): BAction {
  const all = legal(s).filter(a => !powers.not?.includes('bet' in a ? 'bet' : a.type)), find = (t: string, yes: (a: BAction) => boolean = () => true) => all.find(a => a.type === t && yes(a));
  if (s.phase === 'bargain' || s.phase === 'dive') { const bond = all.filter(a => a.type === 'bond').sort((a, b) => a.type === 'bond' && b.type === 'bond' ? hero(s, b.friend).debt - hero(s, a.friend).debt : 0)[0]; if (bond) return bond; }
  const base = findsPlan(s, moves, use); if (s.phase !== 'dive') return base;
  const last = base.type === 'endRound', next = coming(s), hits = next.reduce((n, x) => n + (x.type === 'strike' ? x.wounds : 0), 0), dying = next.some(x => x.type === 'strike' && x.wounds >= hero(s, x.hero).hp);
  if (last) { const shove = find('shove'), shut = find('shut'); if (shove && hits) return shove; if (shut) return shut; const calm = find('calm', () => dying || hits > 1 || (s.round > 8 && s.crew.some(k => up(s, k) && hero(s, k).gems > 2))); if (calm) return calm; }
  /* Push it off its place, then go after it while it is off balance. */
  const near = (spot: string, spare: number) => s.crew.find(k => up(s, k) && !hero(s, k).back && hero(s, k).hp > 1 && hero(s, k).at !== spot && steps(hero(s, k).at, spot) <= 2 && hero(s, k).actions > spare), prey = s.weak?.find(w => w.who === 'W' && s.awake.includes(w.at) && near(w.at, 1));
  if (prey) { const go = find('walk', a => a.type === 'walk' && a.hero === near(prey.at, 1) && a.to === prey.at); if (go) return go; }
  const shove = find('shove', a => a.type === 'shove' && !!near(shoveTo(s, a.spot)!, 1) && foeNeeds(s, a.spot) - bonus(s, near(shoveTo(s, a.spot)!, 1)!) > 3); if (shove) return shove;
  if (base.type === 'fight') { const at = hero(s, base.hero).at, need = foeNeeds(s, at) - bonus(s, base.hero), mark = find('mark', a => a.type === 'mark' && a.spot === at) ?? (need > 1 ? find('crack', a => a.type === 'crack' && a.spot === at) : undefined); if (mark) return mark; const bet = find('fight', a => 'bet' in a && a.type === 'fight' && a.hero === base.hero); if (bet && (powers.bets === 'always' || (need <= 3 && hero(s, base.hero).hp > 2))) return bet; }
  if (base.type === 'search') { const at = hero(s, base.hero).at, peek = find('peek', a => a.type === 'peek' && a.spot === at), o = oddsAt(s, at, base.hero); if (peek && o.enemy) return peek; const bet = find('search', a => 'bet' in a && a.type === 'search' && a.hero === base.hero); if (bet && (powers.bets === 'always' || o.gems <= 3)) return bet; if (foretold(s, at, base.hero) === 'enemy') { const go = all.filter(a => a.type === 'walk' && a.hero === base.hero && ringOf(a.to) === ringOf(at) && searchable(s, a.to) && !enemyAt(s, a.to)).sort((a, b) => a.type === 'walk' && b.type === 'walk' ? steps(at, a.to) - steps(at, b.to) : 0)[0]; if (go) return go; } }
  const claim = find('claim', a => a.type === 'claim' && !!claimable(s).find(t => t.id === a.job && t.id !== 'choose')); if (claim) return claim;
  return base;
}
export function playHeroes(seed: number, crew: HeroId[], use: FindUse = { spoon: 'keep', people: 'wise', ways: 'wise' }, powers: PowerUse = {}, moves: Moves = { dig: 'wise', listen: 'wise', gem: 'wise' }) {
  let s = newBoard(seed, crew), n = 0; const used: Record<string, number> = {};
  while (s.phase !== 'end' && n++ < 20000) { const a = heroesPlan(s, moves, use, powers), r = play(s, a); used['bet' in a ? 'bet' : a.type] = (used['bet' in a ? 'bet' : a.type] ?? 0) + 1; for (const e of r.events) if (['relic', 'took', 'tally', 'bone', 'rewound', 'free', 'taken', 'lost', 'banked', 'bounced', 'collected', 'streak'].includes(e.type)) used['>' + e.type] = (used['>' + e.type] ?? 0) + 1; s = r.state; }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { ...result(s), opened: s.chapter!.opened, used, night: s.night };
}
