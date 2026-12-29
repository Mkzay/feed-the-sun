import { BOARD, foeNeeds, fightNeeds, law, carry, lit, bonus, own, callable, danger, floor, lampHere, taskDone, tasksOn, coming, enemyAt, goal, hero, legal, threeNights, oddsAt, play, result, ringOf, route, untried, sizeOf, up, down, type BAction, type BState } from './board-tools.ts';
import { RULES } from '../src/engine/rules.ts';
import { MARKET, SPOTS, steps } from '../src/engine/board-map.ts';
import type { GodId, HeroId } from '../src/engine/types.ts';
export type Gifts = 'none' | 'year' | 'other' | 'first' | 'last';
/** Plays like a careful person: clear the near ring, go deeper while the sea is slow, and turn back in time. */
export function boardPlan(s: BState, gifts: Gifts | GodId = 'none', deepest = 3, team = true): BAction {
  const all = legal(s), of = <T extends BAction['type']>(t: T) => all.filter(a => a.type === t) as Extract<BAction, { type: T }>[];
  if (s.phase === 'bargain') { if ((gifts === 'first' && s.night > 1) || (gifts === 'last' && s.night < BOARD.nights)) return of('setOut')[0]; const want = gifts.length === 1 ? gifts : 'V', buys = of('buy').filter(a => gifts === 'other' ? a.pay !== 'year' : a.pay === 'year' || !law(s).years); return gifts === 'none' ? of('setOut')[0] : buys.find(a => a.god === want) ?? buys[0] ?? of('setOut')[0]; }
  if (s.phase === 'fight') { const f = s.fight!, h = hero(s, f.hero); return h.hp <= RULES.fightWounds[ringOf(h.at)] && of('neverFull')[0] || of('sharedBreath')[0] || of('neverFull')[0] || all[0]; }
  if (s.phase === 'page') return all[0];
  if (s.phase === 'pain') { const b = hero(s, 'B').hp, p = of('takePain').filter(a => b - a.wounds >= 2 && hero(s, a.from).hp <= 2).sort((x, y) => y.wounds - x.wounds)[0]; return p ?? of('skipPain')[0]; }
  if (s.phase === 'choose') { const g = goal(s).sun ? of('burn')[0] : undefined; return of('sell')[0] ?? (s.choosing!.credit ? of('pay')[0] : undefined) ?? g ?? of('pay')[0] ?? of('finish')[0]; }
  if (s.phase === 'dawn') return of('rise').sort((a, b) => hero(s, a.hero).rank - hero(s, b.hero).rank)[0] ?? of('nextNight')[0];
  const g = goal(s), enough = g.have >= g.need, fallen = s.crew.filter(k => down(s, k));
  for (const k of s.crew) {
    const h = hero(s, k); if (!up(s, k)) continue; const mine = all.filter(a => 'hero' in a && a.hero === k); if (!mine.length) continue;
    const slip = mine.find(a => a.type === 'forgetMe'), fight = mine.find(a => a.type === 'fight'), search = mine.find(a => a.type === 'search'), lift = mine.find(a => a.type === 'lift');
    const walkTo = (to: string): BAction | undefined => { const r = route(s, k, to); if (!r) return; if (r.cost <= h.actions) return { type: 'walk', hero: k, to }; for (let i = r.path.length - 1; i >= 0; i--) { const a = mine.find(x => x.type === 'walk' && x.to === r.path[i]); if (a) return a; } };
    const ring = ringOf(h.at), away = Math.ceil(steps(h.at, MARKET) / (h.back ? BOARD.burden : BOARD.stride)), rounds = Math.ceil((away - h.actions) / sizeOf(s).actions), risk = ring > lit(s) && s.edge <= Math.max(1, ring) && s.round + rounds >= law(s).darkAt - 5, full = h.gems >= carry(s, k);
    if (slip) return slip; const kind = mine.find(a => a.type === 'kindness'); if (kind && fight) return kind;
    const chance = (q: HeroId, r: number, more = 0) => Math.min(6, Math.max(0, 7 - fightNeeds(s, r) + own(s, q) + more)) / 6;
    if (team) {
      /* hand gems to a friend with room, always the same way round, so nobody passes them back and forth */
      const gift = full ? mine.filter(a => a.type === 'give' && s.crew.indexOf(a.to) < s.crew.indexOf(k)).pop() : undefined; if (gift) return gift;
      /* pull an enemy off a friend who can't beat it, or go and help them; and if help can come, wait for it */
      const helps = (q: HeroId, who: HeroId): BAction | undefined => {
        const a = hero(s, who), b = hero(s, q), rr = ringOf(b.at); if (who === q || !up(s, who) || !up(s, q) || enemyAt(s, a.at) || !enemyAt(s, b.at) || a.back || b.guard || a.actions < 2 || a.hp <= RULES.fightWounds[rr] || (b.actions && chance(q, rr) > .5 && b.hp > RULES.fightWounds[rr])) return;
        const r = route(s, who, b.at); if (r && r.cost < a.actions && chance(who, rr, BOARD.help) >= .66) return { type: 'walk', hero: who, to: b.at }; if (callable(s, who).includes(b.at) && chance(who, rr) >= .5) return { type: 'call', hero: who, spot: b.at };
      };
      for (const q of s.crew) { const a = helps(q, k); if (a) return a; } if (fight && s.crew.some(q => helps(k, q))) continue;
      /* stand in front of someone weaker when there is only time for one thing */
      const guard = mine.find(a => a.type === 'guard'); if (guard && h.actions === 1 && bonus(s, k) + 7 - fightNeeds(s, ring) < 4 && h.hp > BOARD.strikes[ring]) return guard;
    }
    if (fight) { const odds = Math.min(6, Math.max(0, 7 - foeNeeds(s, h.at) + bonus(s, k))) / 6; if (h.hp > RULES.fightWounds[ring] ? odds >= .5 : odds >= .84 || (k === 'R' && h.gems)) return fight; const out = walkTo(MARKET); if (out) return out; return fight; }
    if (lift) return lift; const friend = fallen.find(q => !s.crew.some(c => hero(s, c).back === q)); if (friend && !h.back && s.crew.filter(q => up(s, q)).sort((a, b) => steps(hero(s, a).at, hero(s, friend).at) - steps(hero(s, b).at, hero(s, friend).at))[0] === k) { const a = walkTo(hero(s, friend).at); if (a) return a; }
    if (h.back || enough || full || risk || h.hp <= 1 + (ring > 1 ? 1 : 0)) { if (h.at === MARKET) continue; if (!h.back && !enough && fallen.length) continue; const a = walkTo(MARKET); if (a) return a; }
    const rest = mine.find(a => a.type === 'rest'), lamp = mine.find(a => a.type === 'light'); if (rest && h.max - h.hp >= 2) return rest; if (lamp) return lamp; if (search && untried(s, h.at)) return search;
    const late = law(s).darkAt - 6 - s.round, wary = [1, 2, 3].filter(r => danger(s, r).level !== 'deadly' || r === 1 || s.crew.length < 1).pop()!, deep = Math.min(deepest, floor(s), Math.max(lit(s), late >= 0 ? 3 : late >= -1 ? 2 : 1), Math.max(1, wary)), tasks = tasksOn(s, ring || 1).filter(t => !taskDone(t)), wantTask = s.gems[1] < 2 || ring > 1 || tasks.length < 3, spots = SPOTS.filter(x => x.ring >= 1 && x.ring <= deep && x.id !== h.at && untried(s, x.id) && !enemyAt(s, x.id) && !s.crew.some(q => q !== k && up(s, q) && hero(s, q).at === x.id)).map(x => { const o = oddsAt(s, x.id, k), r = route(s, k, x.id); return r ? { id: x.id, v: (s.gems[x.ring] && !s.empty.includes(x.id) ? o.finds * (7 - o.gems) / 6 : 0) + (wantTask && tasks.some(t => t.ring === x.ring && (t.at.includes(x.id) || (t.id === 'search' && !s.searched.includes(x.id)))) ? .5 : 0) - o.enemy * .12 - r.cost * .45 - (x.ring - 1) * .4 } : null; }).filter(x => x !== null).sort((a, b) => b.v - a.v);
    const lampTask = tasks.find(t => t.id === 'lamp'); if (lampTask && h.gems && lampHere(s, lampTask.at[0]) && (!spots[0] || spots[0].v < .1)) { const a = walkTo(lampTask.at[0]); if (a) return a; }
    if (spots[0]) { const a = walkTo(spots[0].id); if (a) return a; }
    /* nothing new close by, so look again where they stand */ if (search) return search;
    if (h.at !== MARKET) { const a = walkTo(MARKET); if (a) return a; }
  }
  return of('endRound')[0];
}
export function playOut(seed: number, crew: HeroId[], gifts: Gifts | GodId, deepest = 3, team = true) {
  let s = threeNights(seed, crew), n = 0; const used: Record<string, number> = {}; const nights: { sun: string; omen: string; rounds: number; have: number; fed: number; lost: number }[] = [];
  while (s.phase !== 'end' && n++ < 2000) { const a = boardPlan(s, gifts, deepest, team); used[a.type] = (used[a.type] ?? 0) + 1; if (a.type === 'finish') nights.push({ sun: s.sun, omen: s.omen ?? '', rounds: s.round, have: s.choosing!.start.pool, fed: s.fed, lost: s.crew.filter(k => hero(s, k).lost).length }); s = play(s, a).state; }
  if (s.phase !== 'end') throw new Error('never finished: ' + seed); return { ...result(s), night: s.night, sunEnd: s.sun, nights, turns: n, used };
}
void coming; void ringOf;
