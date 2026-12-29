import { boardPlan, type Gifts } from './board-plan.ts';
import { atRisk, BOARD, bonus, bossAt, bossOf, enemyAt, foeNeeds, goal, hero, helpers, legal, lit, maybe, newBoard, nextClue, play, quest, result, route, seaNeeds, searchable, unlit, up, washed, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, inRing, steps } from '../src/engine/board-map.ts';
import { RULES } from '../src/engine/rules.ts';
import type { HeroId } from '../src/engine/types.ts';
/** Plays a chapter like a careful person: gems first, then the key while it is early, and the boss on a fresh night with everyone together. */
export function chapterPlan(s: BState, gifts: Gifts = 'none'): BAction {
  const all = legal(s); if (s.phase === 'dawn') return all.find(a => a.type === 'rise') ?? all.find(a => a.type === 'stop') ?? all.find(a => a.type === 'nextNight')!;
  if (s.phase === 'bargain') return boardPlan(s, quest(s) === 'boss' ? 'year' : gifts, 1); if (s.phase !== 'dive') return boardPlan(s, 'none', 1);
  const q = quest(s), boss = bossAt(s), crew = s.crew.filter(k => up(s, k)), go = (k: HeroId, to: string): BAction | undefined => { const h = hero(s, k), r = route(s, k, to); if (!r) return; if (r.cost <= h.actions) return { type: 'walk', hero: k, to }; for (let i = r.path.length - 1; i >= 0; i--) { const a = all.find(x => x.type === 'walk' && x.hero === k && x.to === r.path[i]); if (a) return a; } };
  /* with one action left, nobody careful stays where the dark comes next */
  if (seaNeeds(s) <= 4) for (const k of crew) { const h = hero(s, k); if (h.actions === 1 && h.gems && atRisk(s, h.at)) { const a = go(k, washed(s, h.at)); if (a) return a; } }
  if (boss) {
    const fit = (k: HeroId) => hero(s, k).hp > 2 && !hero(s, k).back, there = crew.filter(k => hero(s, k).at === boss), ready = crew.filter(k => hero(s, k).hp >= Math.min(5, hero(s, k).max)), fed = s.sun !== 'guttering' && s.round <= 2 || goal(s).have >= Math.ceil(goal(s).sun / 2) || s.round > 4, keen = there.length ? crew.filter(fit) : !fed ? [] : ready.length === crew.length && s.round <= 6 ? crew : [];
    for (const k of crew) { const h = hero(s, k), mine = all.filter(a => 'hero' in a && a.hero === k); if (h.at === boss) { const free = mine.find(a => a.type === 'forgetMe') ?? mine.find(a => a.type === 'kindness') ?? mine.find(a => a.type === 'glove'); if (free) return free; } }
    /* wait for everyone before the first blow, then the one with the best chance goes first */
    const near = keen.filter(k => hero(s, k).at !== boss && hero(s, k).actions && !enemyAt(s, hero(s, k).at)); for (const k of near) { const a = go(k, boss); if (a) return a; }
    for (const k of [...there].sort((a, b) => bonus(s, b) - bonus(s, a))) { const f = all.find(a => a.type === 'fight' && a.hero === k); if (!f || !fit(k)) continue; if (keen.length > 1 && !helpers(s, k).length && near.length) continue; if (foeNeeds(s, boss) - bonus(s, k) <= 6) return f; }
    for (const k of there) if (!fit(k) && hero(s, k).actions) { const a = go(k, '1:20') ?? go(k, MARKET); if (a) return a; }
    if (keen.length && there.length && keen.every(k => !hero(s, k).actions)) return all.find(a => a.type === 'endRound')!;
  }
  for (const k of crew) { const a = all.find(x => (x.type === 'pick' || x.type === 'deliver') && x.hero === k); if (a) return a; const job = s.tasks.find(t => t.id === 'errand' && t.by === k); if (job && hero(s, k).actions && !enemyAt(s, hero(s, k).at) && !hero(s, k).back) { const w = go(k, job.at[1]); if (w) return w; } }
  if ((q === 'clues' && nextClue(s) || q === 'key') && goal(s).have >= Math.min(goal(s).need, 99) && s.round <= 7 || (q === 'key' && goal(s).have >= Math.ceil(goal(s).sun / 2))) { const left = q === 'key' ? maybe(s) : inRing(1).map(x => x.id).filter(id => !s.searched.includes(id)), at = new Set(crew.map(k => hero(s, k).at)); for (const k of crew) { const h = hero(s, k); if (!h.actions || h.hp <= 2 || h.back || enemyAt(s, h.at)) continue; if (left.includes(h.at)) { const a = all.find(x => x.type === 'search' && x.hero === k); if (a) return a; } for (const id of left.filter(x => !at.has(x)).sort((a, b) => steps(h.at, a) - steps(h.at, b))) { const a = go(k, id); if (a) return a; } } }
  const next = boardPlan(s, 'none', 1);
  /* nobody goes back with nothing while the sun is dying: they search the streets close by first */
  if (next.type === 'walk' && s.sun === 'guttering' && (next.to === MARKET ? !goal(s).have : unlit(s, next.to))) { const k = next.hero, h = hero(s, k), here = all.find(a => a.type === 'search' && a.hero === k); if (!h.back && !enemyAt(s, h.at)) { if (here) return here; for (const id of inRing(1).map(x => x.id).filter(id => searchable(s, id) && !enemyAt(s, id) && !unlit(s, id)).sort((a, b) => steps(h.at, a) - steps(h.at, b))) { const a = go(k, id); if (a) return a; } } }
  return next;
}
export function playChapter(seed: number, crew: HeroId[], gifts: Gifts = 'none') {
  let s = newBoard(seed, crew), n = 0, key = 0, tries = 0, last = 0, first = false; const used: Record<string, number> = {}, whole: boolean[] = [], bright: boolean[] = [];
  while (s.phase !== 'end' && n++ < 20000) {
    const a = chapterPlan(s, gifts), r = play(s, a); used[a.type] = (used[a.type] ?? 0) + 1; if (s.chapter!.found && !key) key = s.night;
    if (a.type === 'fight' && 'hero' in a && hero(s, a.hero).at === bossAt(s) && last !== s.night) { last = s.night; tries++; } if (r.events.some(e => e.type === 'bossFalls')) first = tries <= 1; if (a.type === 'finish') { whole[s.night] = [...r.state.crew].every(k => !hero(r.state, k).lost) && !r.state.gone.length; bright[s.night] = r.state.sun === 'bright'; } s = r.state;
  }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { ...result(s), night: s.night, opened: s.chapter!.opened, key, tries, first, used, whole, bright, clues: s.chapter!.clues.length, out: s.sun === 'out' };
}
void BOARD; void bossOf; void lit; void RULES;
