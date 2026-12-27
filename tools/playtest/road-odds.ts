/** Are the dangers of a night fair, alone and with friends? A computer crew plays until the gate opens or everyone is gone, and nobody buys anything.
 *  node tools/playtest/road-odds.ts 400                          one, two and three heroes
 *  node tools/playtest/road-odds.ts 200 P,W,RBLP                 other crews
 *  node tools/playtest/road-odds.ts 400 R,RBL points=12 road=0   with other numbers: points and more, or how often each danger comes (0 is never)
 *  Every crew plays the same seeds, so two runs can be compared. 400 games are right to within about 5 in 100. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { marketPlan, WISE } from '../../tests/market-plan.ts';
import { heroesPlan } from '../../tests/heroes-plan.ts';
import { roadsPlan } from '../../tests/roads-plan.ts';
import { DANGER, SHUT, hero, newBoard, play, type BState } from '../../src/engine/board.ts';
import type { HeroId } from '../../src/engine/types.ts';
type Sum = Record<string, number>; const add = (a: Sum, b: Sum) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; return a; }, use = { morning: 'wise', buy: 'never', back: false } as const;
const plan = (s: BState) => s.phase === 'dive' || s.phase === 'bargain' && s.night === 1 ? heroesPlan(s, WISE.moves, WISE.finds, { not: [], bets: 'wise' }) : marketPlan(s, use, WISE.finds, WISE.moves);
function set(words: string[]) { for (const w of words) { const [k, v] = w.split('='); if (k === 'points') DANGER.points[1] = +v; else if (k === 'more') DANGER.more = +v; else if (k === 'soft') SHUT.soft = +v; else if (k === 'cost') SHUT.cost = +v; else if (k in DANGER.often) { const x = k as keyof typeof DANGER.often; DANGER.often[x] = +v; if (!+v) DANGER.most[x] = 0; } else throw new Error(`no such number: ${k}`); } }
function game(seed: number, crew: HeroId[]): Sum {
  let s = newBoard(seed, crew), n = 0, here = 0; const c: Sum = { n: 1, nights: 0, quiet: 0, rough: 0, lost: 0, found: 0, stopped: 0, gone: 0, sprung: 0, hurt: 0, walked: 0 };
  while (s.phase !== 'end' && !s.chapter!.opened && s.night < 16 && n++ < 20000) {
    const was = s, r = play(s, roadsPlan(s, plan)); s = r.state;
    for (const e of r.events) { if (e.type === 'shutRoad') { c.found++; here++; if (e.stopped) c.stopped++; } else if (e.type === 'dismantled') c.gone++; else if (e.type === 'sprung' && e.what !== 'purse') { c.sprung++; here++; } else if (e.type === 'wound') c.hurt += e.count; else if (e.type === 'walked') c.walked += e.path.length; }
    if (was.phase === 'dive' && s.phase !== 'dive' && was.night >= DANGER.from) { c.nights++; if (!here) c.quiet++; if (here > 2) c.rough++; if (s.gone.length || s.crew.some(k => hero(s, k).lost)) c.lost++; here = 0; }
  }
  return { ...c, opened: s.chapter!.opened ? 1 : 0, on: s.chapter!.opened ?? 0, end: s.sun === 'out' ? 1 : 0 };
}
if (process.send) process.on('message', ({ crew, from, n, words }: { crew: string; from: number; n: number; words: string[] }) => { set(words); const s: Sum = {}; for (let i = from; i < from + n; i++) add(s, game(i, crew.split('') as HeroId[])); process.send!(s); });
else {
  const [, , games = '100', crews = 'R,RB,RBL', ...words] = process.argv, N = +games, list = crews.split(','), jobs = list.flatMap(crew => Array.from({ length: Math.ceil(N / 10) }, (_, i) => ({ crew, from: i * 10 + 1, n: Math.min(10, N - i * 10), words }))), sums: Record<string, Sum> = Object.fromEntries(list.map(g => [g, {}])); set(words);
  const print = (g: string) => { const s = sums[g], per = (k: string) => (s[k] / s.nights).toFixed(2), pc = (a: number, b: number) => `${String(Math.round(a / b * 100)).padStart(3)}%`; console.log(g.padEnd(10), `gate opened ${pc(s.opened, s.n)} on night ${(s.on / Math.max(1, s.opened)).toFixed(1)}, sun out ${pc(s.end, s.n)} | nights with no surprise ${pc(s.quiet, s.nights)}, with 3 or more ${pc(s.rough, s.nights)}, with a hero lost ${pc(s.lost, s.nights)} | a night: shut roads found ${per('found')} (${per('stopped')} by walking into them), taken apart ${per('gone')}, traps sprung ${per('sprung')}, health lost ${per('hurt')}, places walked ${(s.walked / s.nights).toFixed(1)}`); };
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, async () => { const c = fork(fileURLToPath(import.meta.url)); for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; add(sums[job.crew], await new Promise<Sum>((ok, no) => { c.once('message', m => ok(m as Sum)); c.once('exit', () => no(new Error(`a player stopped: ${job.crew}, from game ${job.from}`))); c.send(job); })); c.removeAllListeners('exit'); if (sums[job.crew].n === N) print(job.crew); } c.kill(); }));
}
