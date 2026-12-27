/** Is any hero much stronger or weaker than the others? A computer crew plays until the gate opens or everyone is gone, and nobody buys anything.
 *  node tools/playtest/heroes-odds.ts 200            every hero alone
 *  node tools/playtest/heroes-odds.ts 200 R          every hero with the Ravener (add more letters for more friends)
 *  NOT=calm,crack node tools/playtest/heroes-odds.ts 200     leaves some powers unused, to see what each is worth */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { marketPlan, WISE } from '../../tests/market-plan.ts';
import { heroesPlan } from '../../tests/heroes-plan.ts';
import { newBoard, play } from '../../src/engine/board.ts';
import { HEROES } from '../../src/engine/rules.ts';
import type { HeroId } from '../../src/engine/types.ts';
const use = { morning: 'wise', buy: 'never', back: false } as const, not = process.env.NOT?.split(',') ?? [], bets = (process.env.BETS ?? 'wise') as 'wise' | 'always';
function game(seed: number, crew: HeroId[]) {
  let s = newBoard(seed, crew), n = 0, bright = 0, mornings = 0, moves = 0, rounds = 0; const used: Record<string, number> = {};
  while (s.phase !== 'end' && !s.chapter!.opened && s.night < 16 && n++ < 20000) {
    const was = s.phase, a = s.phase === 'dive' || s.phase === 'bargain' && s.night === 1 ? heroesPlan(s, WISE.moves, WISE.finds, { not, bets }) : marketPlan(s, use, WISE.finds, WISE.moves), key = 'bet' in a ? 'bet' : a.type;
    if (['peek', 'crack', 'shut', 'shove', 'bet', 'mark', 'calm', 'claim', 'take'].includes(key)) used['_' + key] = (used['_' + key] ?? 0) + 1; if (was === 'dive') { if (a.type === 'endRound') rounds++; else moves++; } s = play(s, a).state; if (was === 'choose' && s.phase !== 'choose') { mornings++; if (s.sun === 'bright') bright++; }
  }
  return { n: 1, opened: s.chapter!.opened ? 1 : 0, nights: s.chapter!.opened ?? 0, mornings, bright, moves, rounds, gone: s.gone.length, all: s.night, ...used };
}
type Sum = Record<string, number>; const add = (a: Sum, b: Sum) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; return a; };
if (process.send) process.on('message', ({ crew, from, n }: { crew: string; from: number; n: number }) => { const s: Sum = {}; for (let i = from; i < from + n; i++) add(s, game(i, crew.split('') as HeroId[])); process.send!(s); });
else {
  const [, , games = '100', mates = ''] = process.argv, N = +games, list = (process.env.CREWS?.split(',') ?? HEROES.filter(k => !mates.includes(k)).map(k => k + mates)), jobs = list.flatMap(crew => Array.from({ length: Math.ceil(N / 20) }, (_, i) => ({ crew, from: i * 20 + 1, n: Math.min(20, N - i * 20) }))), sums: Record<string, Sum> = Object.fromEntries(list.map(g => [g, {}]));
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, async () => { const c = fork(fileURLToPath(import.meta.url)); for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; add(sums[job.crew], await new Promise<Sum>((ok, no) => { c.once('message', m => ok(m as Sum)); c.once('error', no); c.send(job); })); c.removeAllListeners('error'); } c.kill(); }));
  for (const g of list) { const s = sums[g]; console.log(g.padEnd(4), `opened ${String(Math.round(s.opened / s.n * 100)).padStart(3)}%  on night ${(s.nights / Math.max(1, s.opened)).toFixed(1)}  bright ${String(Math.round(s.bright / s.mornings * 100)).padStart(3)}%  heroes gone ${(s.gone / s.n).toFixed(2)}  moves a night ${Math.round(s.moves / s.all)}, rounds ${(s.rounds / s.all).toFixed(1)}  a night: ${Object.keys(s).filter(k => k[0] === '_').map(k => `${k.slice(1)} ${(s[k] / s.all).toFixed(1)}`).join(', ')}`); }
}
