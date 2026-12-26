/** How often a careful computer player wins. node tools/playtest/board-odds.ts [games] [crews, such as R,RB,RBL] [gifts: none, year, first, last] */
import { playOut } from '../../tests/board-plan.ts';
import type { HeroId } from '../../src/engine/types.ts';
const N = +(process.argv[2] ?? 100);
for (const c of (process.argv[3] ?? 'R,B,L,RB,RL,BL,RBL').split(',')) for (const g of (process.argv[4] ?? 'none,year').split(',') as ('none' | 'year')[]) { const r = Array.from({ length: N }, (_, i) => playOut(i + 1, c.split('') as HeroId[], g)), pc = (f: (x: typeof r[0]) => boolean) => String(Math.round(r.filter(f).length / N * 100)).padStart(3);
  const nt = (i: number) => { const x = r.map(q => q.nights[i]).filter(Boolean); return `n${i + 1}: ${x.length} bright${Math.round(x.filter(q => q.sun === 'bright').length / x.length * 100)} rounds${(x.reduce((a, q) => a + q.rounds, 0) / x.length).toFixed(1)} have${(x.reduce((a, q) => a + q.have, 0) / x.length).toFixed(1)} lost${x.reduce((a, q) => a + q.lost, 0)}`; };
  console.log(c.padEnd(4), g, 'won', pc(x => x.won), 'lives', pc(x => x.through), 'bright', pc(x => x.through && x.sun), 'home', pc(x => x.through && x.home), '|', [0, 1, 2].map(nt).join(' | ')); }
