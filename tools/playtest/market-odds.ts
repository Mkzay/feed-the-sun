/** Does it pay to spend gems at the Market, and is no single habit always best? Shares the games between processor cores.
 *  node tools/playtest/market-odds.ts 100 "R sun never" "R safe always" "RB wise boss back"
 *  Add "careless" to a line for a crew that ignores jobs, finds, calls, guards and hard choices.
 *  Each line is: crew, the morning (sun, safe or wise), favours (never, always, boss, or one god), and "back" to save up and buy back what was sold. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { playMarket } from '../../tests/market-plan.ts';
import { CHAPTER } from '../../src/engine/board.ts';
/* BOSS=5,9,17 tries the boss with that many hits for one, two and three heroes */
process.env.BOSS?.split(',').forEach((n, i) => { CHAPTER.boss[i + 1].hits = +n; });
type Sum = Record<string, number>; const add = (a: Sum, b: Sum) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; return a; };
if (process.send) process.on('message', ({ line, from, n }: { line: string; from: number; n: number }) => { const [crew, morning, buy, ...more] = line.split(' '), s: Sum = {}; for (let i = from; i < from + n; i++) { const r = playMarket(i, crew.split('') as never, { morning, buy, back: more.includes('back') } as never, more.includes('careless')); add(s, { n: 1, opened: r.opened ? 1 : 0, nights: r.opened ?? 0, mornings: r.mornings, bright: r.bright, ...r.used }); } process.send!(s, () => process.exit(0)); });
else {
  const [, , games, ...lines] = process.argv, N = +games, step = 10, jobs = lines.flatMap((line, l) => Array.from({ length: Math.ceil(N / step) }, (_, i) => ({ l, line, from: i * step + 1, n: Math.min(step, N - i * step) }))), sums: Sum[] = lines.map(() => ({})), begun = Date.now();
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; await new Promise<void>((ok, no) => { const c = fork(fileURLToPath(import.meta.url)); let got = false; c.on('message', (m: Sum) => { got = true; add(sums[job.l], m); }); c.on('exit', () => got ? ok() : no(new Error('stopped: ' + job.line))); c.send(job); }); } }));
  lines.forEach((line, i) => { const s = sums[i], per = (k: string) => ((s[k] ?? 0) / s.n).toFixed(1); console.log(line.padEnd(24), `opened ${String(Math.round(s.opened / s.n * 100)).padStart(3)}%  night ${(s.nights / Math.max(1, s.opened)).toFixed(2)}  bright ${String(Math.round(s.bright / s.mornings * 100)).padStart(3)}%  favours ${per('favour')}  bought back ${per('regain')}  wasted ${per('over')}`); }); console.log(`${N} games each, ${Math.round((Date.now() - begun) / 1000)} s`);
}
