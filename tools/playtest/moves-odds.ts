/** Is each of the three moves with a price a real choice? Shares the games between processor cores.
 *  node tools/playtest/moves-odds.ts 200 "RB wise wise wise" "L never never never dig.wakes=1,gem.hit=1"
 *  Each line is: crew, then how to use dig, listen and gem (never, always or wise), then other numbers to try. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { playMoves, type Use } from '../../tests/moves-plan.ts';
import { MOVES } from '../../src/engine/board.ts';
type Sum = { n: number; opened: number; nights: number; rich: number; turns: number; used: Record<string, number> };
if (process.send) process.on('message', ({ line, from, n }: { line: string; from: number; n: number }) => {
  const [crew, dig, listen, gem, set = ''] = line.split(' '); for (const x of set.split(',').filter(Boolean)) { const [k, v] = x.split('='), [a, b] = k.split('.'); (MOVES as unknown as Record<string, Record<string, number>>)[a][b] = +v; }
  const s: Sum = { n, opened: 0, nights: 0, rich: 0, turns: 0, used: {} }; for (let i = from; i < from + n; i++) { const r = playMoves(i, crew.split('') as never, { dig: dig as Use, listen: listen as Use, gem: gem as Use }); if (r.opened) { s.opened++; s.nights += r.opened; } s.rich += r.rich; s.turns += r.turns; for (const [k, v] of Object.entries(r.used)) s.used[k] = (s.used[k] ?? 0) + v; }
  process.send!(s, () => process.exit(0));
}); else {
  const [, , games, ...lines] = process.argv, N = +games, step = 10, jobs = lines.flatMap((line, l) => Array.from({ length: Math.ceil(N / step) }, (_, i) => ({ l, line, from: i * step + 1, n: Math.min(step, N - i * step) }))), sums: Sum[] = lines.map(() => ({ n: 0, opened: 0, nights: 0, rich: 0, turns: 0, used: {} })), begun = Date.now();
  const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; await new Promise<void>((ok, no) => { const c = fork(fileURLToPath(import.meta.url)); let got = false; c.on('message', (m: Sum) => { got = true; const s = sums[job.l]; s.n += m.n; s.opened += m.opened; s.nights += m.nights; s.rich += m.rich; s.turns += m.turns; for (const [k, v] of Object.entries(m.used)) s.used[k] = (s.used[k] ?? 0) + v; }); c.on('exit', () => got ? ok() : no(new Error('stopped: ' + job.line))); c.send(job); }); } };
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, work));
  lines.forEach((line, i) => { const s = sums[i]; console.log(line.padEnd(44), 'opened', String(Math.round(s.opened / s.n * 100)).padStart(3) + '%', 'night', (s.nights / Math.max(1, s.opened)).toFixed(2), 'two or more', String(Math.round(s.rich / s.turns * 100)).padStart(2) + '%', '|', ['search', 'dig', 'fight', 'harder', 'listen', 'spend'].map(k => k + ' ' + ((s.used[k] ?? 0) / s.n).toFixed(1)).join(', ')); });
  console.log(`${N} games each, ${Math.round((Date.now() - begun) / 1000)} s`);
}
