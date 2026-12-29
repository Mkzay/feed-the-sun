/** Who finds the gems, and what is left to spend? Every hero looks after themselves: each goes to the nearest street nobody else is in, searches, fights what wakes, and moves on.
 *  node tools/playtest/gem-share.ts 20          two games for each of the 84 crews of three
 *  SET=gems=6,behind=99 in front tries other numbers from THIN and SHARE */
import { SHARE, THIN, bonus, chestOf, enemyAt, foeNeeds, hero, legal, newBoard, play, roundDone, route, searchable, up, type BAction, type BState } from '../../src/engine/board.ts';
import { MARKET, inRing, steps } from '../../src/engine/board-map.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { marketPlan, WISE } from '../../tests/market-plan.ts';
for (const x of (process.env.SET ?? '').split(',').filter(Boolean)) { const [k, v] = x.split('='); (k in THIN && k !== 'finds' ? THIN : SHARE as any)[k] = +v; }
const N = +(process.argv[2] ?? 40), NIGHTS = 3, crews: HeroId[][] = []; for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) for (let k = j + 1; k < 9; k++) crews.push([HEROES[i], HEROES[j], HEROES[k]]);
const got: Record<string, number> = {}, had: Record<string, number> = {}; let nights = 0, poor = 0, total = 0, chest = 0, bright = 0, rounds = 0, broke = 0, last = 0, spread = 0;
/** One hero's next move, thinking only of themselves. */
function own(s: BState, k: HeroId, all: BAction[]): BAction | undefined {
  const h = hero(s, k), mine = all.filter(a => 'hero' in a && a.hero === k); if (!up(s, k) || !h.actions) return;
  if (enemyAt(s, h.at)) { const need = foeNeeds(s, h.at) - bonus(s, k), f = mine.find(a => a.type === 'fight' && !('bet' in a) && !('gem' in a)); if (f && need <= 5 && h.hp > 2) return f; }
  const go = (to: string) => { const r = route(s, k, to); if (!r) return; for (let i = r.path.length - 1; i >= 0; i--) { const a = mine.find(x => x.type === 'walk' && x.to === r.path[i]); if (a) return a; } };
  if (h.hp <= 2) { const rest = mine.find(a => a.type === 'rest'); if (rest) return rest; return h.at === MARKET ? undefined : go(MARKET); }
  if (!enemyAt(s, h.at) && !s.empty.includes(h.at)) { const a = mine.find(x => x.type === 'search' && !('bet' in x)); if (a) return a; }
  const taken = s.crew.filter(q => q !== k).map(q => hero(s, q).at), to = inRing(1).map(x => x.id).filter(id => searchable(s, id) && !s.empty.includes(id) && !enemyAt(s, id) && !taken.includes(id)).sort((a, b) => steps(h.at, a) - steps(h.at, b));
  for (const id of to) { const a = go(id); if (a) return a; }
  return mine.find(x => x.type === 'search' && !('bet' in x)) ?? go(MARKET);
}
for (const crew of crews) for (let seed = 1; seed <= Math.ceil(N / 10); seed++) {
  let s = newBoard(seed * 77 + crews.indexOf(crew), crew), n = 0, sum: Record<string, number> = {}, turn = seed;
  while (s.phase !== 'end' && s.night <= NIGHTS && n++ < 4000) {
    let a: BAction | undefined; const all = legal(s), was = s;
    if (s.phase === 'dive') { const list = s.crew.filter(k => !roundDone(s, k)); for (let i = 0; i < list.length && !a; i++) a = own(s, list[(turn + i) % list.length], all); turn++; a ??= { type: 'endRound' }; }
    else a = marketPlan(s, { morning: 'wise', buy: 'never', back: false }, WISE.finds, WISE.moves);
    const r = play(s, a); s = r.state; for (const e of r.events) if (e.type === 'gems') sum[e.hero] = (sum[e.hero] ?? 0) + e.count; if (a.type === 'endRound') rounds++;
    if (was.phase === 'dive' && s.phase !== 'dive' && s.phase !== 'fight' && s.phase !== 'pain') { const l = was.crew.map(k => sum[k] ?? 0).sort((x, y) => x - y); nights++; total += l[0] + l[1] + l[2]; spread += l[2] - l[0]; if (l[0] <= 1 && l[1] >= 4) poor++; for (const k of was.crew) { got[k] = (got[k] ?? 0) + (sum[k] ?? 0); had[k] = (had[k] ?? 0) + 1; } sum = {}; }
    if (was.phase === 'choose' && s.phase !== 'choose') { last++; if (s.sun === 'bright') bright++; chest += chestOf(s); if (chestOf(s) < 3) broke++; }
  }
}
const pc = (a: number, b: number) => `${Math.round(a / Math.max(1, b) * 100)}%`;
console.log(`${nights} nights. Gems a night ${(total / nights).toFixed(1)}, rounds ${(rounds / nights).toFixed(1)}. Most minus fewest ${(spread / nights).toFixed(1)}. One hero with 0 or 1 while both others have 4 or more: ${pc(poor, nights)}`);
console.log(`Mornings: bright sun ${pc(bright, last)}, left in the chest ${(chest / last).toFixed(1)}, too little for anything ${pc(broke, last)}`);
console.log('Gems a night, by hero:', HEROES.map(k => `${k} ${(got[k] / had[k]).toFixed(1)}`).join('  '));
