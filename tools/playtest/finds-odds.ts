/** Is each find in Ring 1 worth having, and never too strong? Shares the games between processor cores.
 *  node tools/playtest/finds-odds.ts 200 "RB never never never" "R keep wise wise" "L keep wise wise only=baker,loaf=save"
 *  Each line is: crew, the Spoon (never, keep, vessa or debt), the people and the shortcuts (never, always or wise), then anything special. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { playFinds } from '../../tests/finds-plan.ts';
type Sum = { n: number; opened: number; nights: number; rich: number; turns: number; seen: number; used: Record<string, number> };
const none = (): Sum => ({ n: 0, opened: 0, nights: 0, rich: 0, turns: 0, seen: 0, used: {} }), add = (s: Sum, m: Sum) => { for (const k of ['n', 'opened', 'nights', 'rich', 'turns', 'seen'] as const) s[k] += m[k]; for (const [k, v] of Object.entries(m.used)) s.used[k] = (s.used[k] ?? 0) + v; };
if (process.send) process.on('message', ({ line, from, n }: { line: string; from: number; n: number }) => {
  const [crew, spoon, people, ways, more = ''] = line.split(' '), extra = Object.fromEntries(more.split(',').filter(Boolean).map(x => x.split('='))), s = none();
  for (let i = from; i < from + n; i++) { const r = playFinds(i, crew.split('') as never, { spoon, people, ways, ...extra } as never); add(s, { n: 1, opened: r.opened ? 1 : 0, nights: r.opened ?? 0, rich: r.rich, turns: r.turns, seen: r.seen, used: r.used }); }
  process.send!(s, () => process.exit(0));
}); else {
  const [, , games, ...lines] = process.argv, N = +games, step = 10, jobs = Array.from({ length: Math.ceil(N / step) }, (_, i) => lines.map((line, l) => ({ l, line, from: i * step + 1, n: Math.min(step, N - i * step) }))).flat(), sums = lines.map(none), begun = Date.now();
  const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; await new Promise<void>((ok, no) => { const c = fork(fileURLToPath(import.meta.url)); let got = false; c.on('message', (m: Sum) => { got = true; add(sums[job.l], m); }); c.on('exit', () => got ? ok() : no(new Error('stopped: ' + job.line))); c.send(job); }); } };
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, work));
  lines.forEach((line, i) => { const s = sums[i]; console.log(line.padEnd(44), 'opened', String(Math.round(s.opened / s.n * 100)).padStart(3) + '%', 'night', (s.nights / Math.max(1, s.opened)).toFixed(2), 'two or more', String(Math.round(s.rich / s.turns * 100)).padStart(2) + '%', 'places', (s.seen / s.n).toFixed(1), '|', ['ask', 'loaf', 'eat', 'bossFed', 'send', 'take', 'vessa', 'open', 'jobs', 'saved', 'stop', 'helped', 'call', 'guard'].map(k => k + ' ' + ((s.used[k] ?? 0) / s.n).toFixed(1)).join(', ')); });
  console.log(`${N} games each, ${Math.round((Date.now() - begun) / 1000)} s`);
}
