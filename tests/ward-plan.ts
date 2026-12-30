import { boardPlan } from './board-plan.ts';
import { roadsPlan } from './roads-plan.ts';
import { atRisk, bonus, bossAt, enemyAt, foeNeeds, goal, hero, helpers, legal, lit, matronSeen, newBoard, nextClue, play, quest, result, route, seaNeeds, up, washed, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, inRing, ringOf, steps } from '../src/engine/board-map.ts';
import { SLEEPERS } from '../src/engine/ward.ts';
import type { HeroId } from '../src/engine/types.ts';
/** The night after Ring 1's gate opened: everybody has taken one step, and owes a little. */
export function wardStart(seed: number, crew: HeroId[]): BState {
  const s = newBoard(seed, crew); s.phase = 'dawn'; s.sun = 'dimming'; s.night = 7; s.open = 2; Object.assign(s.chapter!, { found: true, opened: 7, since: 7 }); for (const k of crew) Object.assign(hero(s, k), { rank: 1, debt: 1 }); return play(s, { type: 'nextNight' }).state;
}
/** Plays Ring 2 like a careful person: learn the rounds, light the way, meet the Matron, then the gate on a fresh night. */
function plan(s: BState): BAction {
  const all = legal(s); if (s.phase === 'dawn') return all.find(a => a.type === 'rise') ?? (s.ward!.opened ? all.find(a => a.type === 'stop') : undefined) ?? all.find(a => a.type === 'nextNight')!;
  if (s.phase === 'bargain') return (s.sun === 'guttering' ? undefined : all.find(a => a.type === 'setOut' && 'far' in a)) ?? all.find(a => a.type === 'setOut')!; /* gems kept in the chest at home feed the sun too */ if (s.phase === 'choose' && !s.choosing!.pool && goal(s).sun) { const f = all.find(a => a.type === 'fetch'); if (f) return f; } if (s.phase !== 'dive') return boardPlan(s, 'none', 2);
  const q = quest(s), boss = bossAt(s), m = matronSeen(s), crew = s.crew.filter(k => up(s, k)), go = (k: HeroId, to: string): BAction | undefined => { const h = hero(s, k), r = route(s, k, to); if (!r) return; if (r.cost <= h.actions) return { type: 'walk', hero: k, to }; for (let i = r.path.length - 1; i >= 0; i--) { const a = all.find(x => x.type === 'walk' && x.hero === k && x.to === r.path[i]); if (a) return a; } };
  const ask = all.find(a => a.type === 'askKey'); if (ask) return ask;
  /* get free of the bandages, wake whoever sleeps here (what lies by the bed says which name is right), and take what costs nothing */
  const helps = all.find(a => a.type === 'unwrap' && a.hero !== a.friend) ?? all.find(a => a.type === 'unwrap' && !enemyAt(s, hero(s, a.hero).at)) ?? all.find(a => a.type === 'rouse' && SLEEPERS[a.name].at === hero(s, a.hero).at) ?? all.find(a => a.type === 'sheet') ?? all.find(a => a.type === 'deliver'); if (helps) return helps;
  if (seaNeeds(s) <= 4) for (const k of crew) { const h = hero(s, k); if (h.actions === 1 && h.gems && atRisk(s, h.at)) { const a = go(k, washed(s, h.at)); if (a) return a; } }
  if (boss) {
    const fit = (k: HeroId) => hero(s, k).hp > 2 && !hero(s, k).back, there = crew.filter(k => hero(s, k).at === boss), ready = crew.filter(k => hero(s, k).hp >= Math.min(5, hero(s, k).max)), fed = s.sun !== 'guttering' && s.round <= 2 || goal(s).have >= Math.ceil(goal(s).sun / 2) || s.round > 4, keen = there.length ? crew.filter(fit) : fed && ready.length === crew.length && s.round <= 6 ? crew : [];
    for (const k of there) { const a = all.find(x => ['forgetMe', 'kindness', 'glove'].includes(x.type) && 'hero' in x && x.hero === k); if (a) return a; }
    const near = keen.filter(k => hero(s, k).at !== boss && hero(s, k).actions && !enemyAt(s, hero(s, k).at)); for (const k of near) { const a = go(k, boss); if (a) return a; }
    for (const k of [...there].sort((a, b) => bonus(s, b) - bonus(s, a))) { const f = all.find(a => a.type === 'fight' && a.hero === k); if (!f || !fit(k) || (keen.length > 1 && !helpers(s, k).length && near.length)) continue; if (foeNeeds(s, boss) - bonus(s, k) <= 6) return f; }
    for (const k of there) if (!fit(k) && hero(s, k).actions) { const a = go(k, MARKET); if (a) return a; }
    if (keen.length && there.length && keen.every(k => !hero(s, k).actions)) return all.find(a => a.type === 'endRound')!;
  }
  const free = crew.filter(k => { const h = hero(s, k); return h.actions && h.hp > 2 && !h.back && !enemyAt(s, h.at); }), early = s.round <= 7 && lit(s) > 0;
  if (lit(s) < 2) for (const k of free) { const a = all.find(x => x.type === 'kindle' && x.hero === k); if (a && hero(s, k).gems > 1 && s.round <= 6) return a; }
  if (m && early) for (const k of [...free].sort((a, b) => steps(hero(s, a).at, m.next) - steps(hero(s, b).at, m.next)).slice(0, 1)) { if (hero(s, k).at !== m.next) { const a = go(k, m.next); if (a) return a; } else { const a = all.find(x => x.type === 'search' && x.hero === k) ?? all.find(x => x.type === 'wait' && x.hero === k); if (a) return a; } }
  if (q === 'rounds' && nextClue(s) && early) { const at = new Set(crew.map(k => hero(s, k).at)), left = inRing(2).map(x => x.id).filter(id => !s.searched.includes(id) && !enemyAt(s, id)); for (const k of free) { const h = hero(s, k); if (left.includes(h.at)) { const a = all.find(x => x.type === 'search' && x.hero === k); if (a) return a; } for (const id of left.filter(x => !at.has(x)).sort((a, b) => steps(h.at, a) - steps(h.at, b))) { const a = go(k, id); if (a) return a; } } }
  return boardPlan(s, 'none', 2);
}
export const wardPlan = (s: BState) => roadsPlan(s, plan);
export function playWard(seed: number, crew: HeroId[]) {
  let s = wardStart(seed, crew), n = 0, key = 0; const from = s.night, used: Record<string, number> = {}, seen: Record<string, number> = {};
  while (s.phase !== 'end' && n++ < 20000 && s.night < from + 40) { const a = wardPlan(s), r = play(s, a); used[a.type] = (used[a.type] ?? 0) + 1; for (const e of r.events) { const t = e.type === 'sprung' ? 'trap:' + e.what : e.type; seen[t] = (seen[t] ?? 0) + 1; } s = r.state; if (s.ward!.met && !key) key = s.night - from + 1; }
  const x = result(s); return { ...x, opened: s.ward!.opened ? s.ward!.opened - from + 1 : null, key, nights: s.night - from + 1, used, seen, stuck: s.phase !== 'end', left: s.crew.length }; void ringOf;
}
