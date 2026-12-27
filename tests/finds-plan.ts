import { movesPlan, type Moves } from './moves-plan.ts';
import { FINDS, PEOPLE, doorsteps, moment, taskDone, bossAt, bossOf, enemyAt, foeNeeds, bonus, glintAt, goal, hero, legal, newBoard, personAt, play, quest, result, route, up, waysOf, type BAction, type BState } from '../src/engine/board.ts';
import { WAYS, WAY_IDS, steps } from '../src/engine/board-map.ts';
import type { HeroId, RelicId } from '../src/engine/types.ts';
/** How a computer player uses what Ring 1 hides. A find is a real choice when using it wisely beats leaving it alone, and beats using it every time. */
export interface FindUse { spoon: 'never' | 'keep' | 'vessa' | 'debt'; people: 'never' | 'always' | 'wise'; ways: 'never' | 'always' | 'wise'; /** Which people to deal with, for testing one at a time. */ only?: string; /** Always eat the loaf, or always save it for the boss. */ loaf?: 'eat' | 'save'; /** The small jobs that take a walk: never, only when close, or always. */ jobs?: 'never' | 'near' | 'always'; /** Calling an enemy over, and standing guard. */ call?: 'never' | 'wise' | 'always'; guard?: 'never' | 'wise' | 'always' }
/** Calls and guards when the game itself says it is a good moment, or every time it can. */
function teamPlan(s: BState, base: BAction, use: FindUse): BAction {
  if (s.phase !== 'dive' || s.crew.length < 2) return base; const all = legal(s); if ((base.type === 'call' && use.call === 'never') || (base.type === 'guard' && use.guard === 'never')) return all.find(a => a.type === 'endRound')!;
  for (const t of ['call', 'guard'] as const) { if (use[t] === 'always') { const a = all.find(x => x.type === t); if (a) return a; } if (use[t] === 'wise') for (const k of s.crew) { const m = moment(s, k); if (m?.move === t) return all.find(x => x.type === t && x.hero === k && (x.type !== 'call' || (m.move === 'call' && x.spot === m.spot))) ?? base; } }
  return base;
}
export function findsPlan(s: BState, moves: Moves, use: FindUse): BAction { return teamPlan(s, soloPlan(s, moves, use), use); }
function soloPlan(s: BState, moves: Moves, use: FindUse): BAction {
  const all = legal(s), base = movesPlan(s, moves), f = s.chapter?.finds; if (!f) return base;
  if (s.phase === 'bargain' && use.spoon === 'vessa' && quest(s) === 'boss') return all.find(a => a.type === 'buy' && a.pay === 'spoon') ?? base;
  if (s.phase === 'choose' && base.type === 'sell' && base.relic === 'S' && use.spoon !== 'debt') return (s.choosing!.credit ? all.find(a => a.type === 'pay') : undefined) ?? (goal(s).sun ? all.find(a => a.type === 'burn') : undefined) ?? all.find(a => a.type === 'pay') ?? all.find(a => a.type === 'finish')!;
  if (s.phase === 'bargain' && base.type === 'buy' && base.pay === 'spoon') return all.find(a => a.type === 'setOut')!;
  if (s.phase !== 'dive') return base;
  const crew = s.crew.filter(k => up(s, k)), boss = bossAt(s), person = f.person && (!use.only || use.only.includes(f.person)) && use.people !== 'never' ? f.person : null;
  for (const k of crew) {
    const h = hero(s, k), mine = all.filter(a => 'hero' in a && a.hero === k), of = (t: string) => mine.find(a => a.type === t), foe = enemyAt(s, h.at);
    const eat = of('eat'); if (eat && (use.loaf === 'eat' ? h.max - h.hp >= FINDS.loaf.heals : h.hp <= 1 || (use.loaf !== 'save' && !boss && h.hp <= 2))) return eat;
    if (foe) continue;
    if (use.jobs && use.jobs !== 'never' && h.actions && !h.back && h.at !== boss) {
      const help = of('help') ?? of('lead'); if (help) return help; const far = use.jobs === 'always' ? 9 : 3, ripe = !boss || use.jobs === 'always';
      const to = h.leads ? doorsteps(s)[0] : ripe ? s.tasks.filter(t => !taskDone(t) && (t.id === 'trail' || t.id === 'choose' || (t.id === 'rescue' && !t.by && s.round < 6))).flatMap(t => t.at).sort((a, b) => steps(h.at, a, waysOf(s)) - steps(h.at, b, waysOf(s)))[0] : undefined;
      if (to && to !== h.at && (h.leads || steps(h.at, to, waysOf(s)) <= far)) { const r = route(s, k, to); if (r) for (let i = r.path.length - 1; i >= 0; i--) { const a = mine.find(x => x.type === 'walk' && x.to === r.path[i]); if (a) return a; } }
    }
    if (use.ways !== 'never') { const a = of('open'); if (a && (use.ways === 'always' || h.actions > 1 || s.round < 3 || quest(s) !== 'boss')) return a; }
    if (use.spoon !== 'never') { const a = of('take'); if (a && h.hp > 2 && h.actions > 1 && foeNeeds(s, h.at) - bonus(s, k) <= 5) return a; }
    if (person && personAt(s, h.at) === person && !f.done) {
      const ask = mine.filter(a => a.type === 'ask'), loaf = of('loaf'), send = mine.filter(a => a.type === 'send').pop();
      if (ask.length) return ask.find(a => a.type === 'ask' && a.about === 'relic' && use.spoon !== 'never') ?? ask[0];
      if (loaf) return loaf; if (send && (use.people === 'always' || (send.type === 'send' && send.gems === FINDS.porter.most && (h.hp <= 3 || !!boss || s.round >= 5)))) return send;
    }
    if (!h.actions || h.back) continue; const go = (to: string, most: number): BAction | undefined => { const r = route(s, k, to); if (!r || r.path.length > most) return; if (r.cost <= h.actions) return { type: 'walk', hero: k, to }; for (let i = r.path.length - 1; i >= 0; i--) { const a = mine.find(x => x.type === 'walk' && x.to === r.path[i]); if (a) return a; } };
    const busy = boss && crew.some(q => hero(s, q).at === boss), nearest = (to: string) => [...crew].sort((a, b) => steps(hero(s, a).at, to, waysOf(s)) - steps(hero(s, b).at, to, waysOf(s)))[0] === k; if (busy) continue; const reach = use.people === 'always' ? 9 : 3;
    if (person && !f.done && nearest(PEOPLE[person]) && (person === 'lamplighter' ? s.round < 3 : person === 'baker' ? h.gems > 0 && !h.loaf : h.gems >= FINDS.porter.most && (use.people === 'always' || !!boss))) { const a = go(PEOPLE[person], reach); if (a) return a; }
    if (use.spoon !== 'never') for (const [r, at] of Object.entries(f.hid) as [RelicId, string][]) if (f.known.includes(r) && glintAt(s, at) && h.hp > 3 && nearest(at) && s.round < 7) { const a = go(at, 4); if (a) return a; }
    if (use.ways === 'always') for (const w of WAY_IDS) if (f.known.includes(w) && !f.ways.includes(w) && nearest(WAYS[w].far)) { const a = go(WAYS[w].far, 4); if (a) return a; }
  }
  void bossOf; return base;
}
export function playFinds(seed: number, crew: HeroId[], use: FindUse, moves: Moves = { dig: 'wise', listen: 'wise', gem: 'wise' }) {
  let s = newBoard(seed, crew), n = 0, turns = 0, rich = 0; const used: Record<string, number> = {}, seen = new Set<string>();
  while (s.phase !== 'end' && n++ < 20000) {
    const a = findsPlan(s, moves, use); used[a.type] = (used[a.type] ?? 0) + 1; if (a.type === 'buy' && a.pay === 'spoon') used.vessa = (used.vessa ?? 0) + 1;
    if (s.phase === 'dive' && 'hero' in a && up(s, a.hero as HeroId) && hero(s, a.hero as HeroId).actions) { turns++; if (new Set(legal(s).filter(x => 'hero' in x && x.hero === a.hero && !['walk', 'give', 'pass'].includes(x.type)).map(x => x.type)).size > 1) rich++; }
    const r = play(s, a); for (const e of r.events) { if (['bossFed', 'glint', 'saved', 'stop', 'helped'].includes(e.type)) used[e.type] = (used[e.type] ?? 0) + 1; if (e.type === 'task' && e.task.have >= e.task.need) used.jobs = (used.jobs ?? 0) + 1; } s = r.state; for (const k of s.crew) seen.add(hero(s, k).at);
  }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { ...result(s), jobs: used.jobs ?? 0, opened: s.chapter!.opened, used, turns, rich, seen: seen.size - 1 };
}
