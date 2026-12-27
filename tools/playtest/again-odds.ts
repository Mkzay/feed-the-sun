/** What going back out on the same night is worth. A computer crew plays each game three ways: never going back out, going when it is short of gems and still strong, and always going.
 *  node tools/playtest/again-odds.ts 100 R,L,RB,RBL,RBLPW */
import { marketPlan, WISE } from '../../tests/market-plan.ts';
import { goal, hero, legal, newBoard, play } from '../../src/engine/board.ts';
import type { HeroId } from '../../src/engine/types.ts';
const use = { morning: 'wise', buy: 'never', back: false } as const, [, , games = '60', crews = 'R,L,RB,RBL'] = process.argv;
for (const c of crews.split(',')) for (const way of ['never', 'short', 'always'] as const) {
  const crew = c.split('') as HeroId[], t = { opened: 0, nights: 0, bright: 0, mornings: 0, gone: 0, trips: 0, chances: 0, brought: 0, end: 0 };
  for (let seed = 1; seed <= +games; seed++) {
    let s = newBoard(seed, crew), n = 0, offered = 0;
    while (s.phase !== 'end' && !s.chapter!.opened && s.night < 16 && n++ < 20000) {
      const back = legal(s).find(a => a.type === 'backOut'); let a = marketPlan(s, use, WISE.finds, WISE.moves);
      if (back && s.phase === 'choose') { if (offered !== s.night) { offered = s.night; t.chances++; } const g = goal(s), fit = s.crew.filter(k => !hero(s, k).lost && hero(s, k).hp >= 4).length; if (way === 'always' || (way === 'short' && s.choosing!.pool < g.sun + g.debts && fit === s.crew.length && s.round <= 6)) { a = back; t.trips++; } }
      const was = s.phase; s = play(s, a).state; if (was === 'dive' && s.phase === 'choose' && s.trip) t.brought += s.choosing!.pool - s.trip.pool; if (was === 'choose' && (s.phase === 'dawn' || s.phase === 'end')) { t.mornings++; if (s.sun === 'bright') t.bright++; }
    }
    if (s.chapter!.opened) { t.opened++; t.nights += s.chapter!.opened; } t.gone += s.gone.length + s.crew.filter(k => hero(s, k).lost).length; t.end += s.night;
  }
  console.log(c.padEnd(6), way.padEnd(7), `opened ${String(Math.round(t.opened / +games * 100)).padStart(3)}%  on night ${(t.nights / Math.max(1, t.opened)).toFixed(1)}  bright ${String(Math.round(t.bright / t.mornings * 100)).padStart(3)}%  heroes lost ${(t.gone / +games).toFixed(2)}  went back ${(t.trips / Math.max(1, t.chances) * 100).toFixed(0)}% of ${t.chances}, for ${(t.brought / Math.max(1, t.trips)).toFixed(1)} gems`);
}
