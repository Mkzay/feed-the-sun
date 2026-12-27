/** Is any gift much better or much worse than the others? A computer crew gets the same gift on sale every night, and plays until the gate opens or everyone is gone.
 *  node tools/playtest/gods-odds.ts 200 R year        every gift, one hero, paid with a year
 *  node tools/playtest/gods-odds.ts 200 RB own        paid with the god's own price (the first three gods still take a year) */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { marketPlan, WISE } from '../../tests/market-plan.ts';
import { PRICE, coming, enemyAt, hero, legal, newBoard, play, type BAction, type BState } from '../../src/engine/board.ts';
import { ALL_GODS, STOCK } from '../../src/engine/rules.ts';
import type { GiftId, GodId, HeroId } from '../../src/engine/types.ts';
const use = { morning: 'wise', buy: 'never', back: false } as const;
/** The few things a gift lets you press. */
function press(s: BState): BAction | undefined {
  const L = legal(s), of = (t: string) => L.find(a => a.type === t); if (s.phase === 'fight') return of('again'); if (s.phase !== 'dive') return;
  const spare = L.find(a => a.type === 'spare' && !hero(s, a.hero).actions && (enemyAt(s, hero(s, a.hero).at) || s.round > 3)); if (spare) return spare;
  const post = L.find(a => a.type === 'post' && hero(s, a.hero).gems >= 3); if (post) return post; const bolt = L.find(a => a.type === 'bolt' && !hero(s, a.hero).actions && coming(s).some(x => x.type === 'hunt' && x.to === hero(s, a.hero).at)); return bolt;
}
function game(seed: number, crew: HeroId[], gift: string, own: boolean) {
  let s = newBoard(seed, crew), n = 0, bright = 0, mornings = 0; const god = gift[0] as GodId;
  while (s.phase !== 'end' && !s.chapter!.opened && s.night < 16 && n++ < 20000) {
    if (s.phase === 'bargain' && gift !== '-' && !hero(s, s.crew[0]).god) { s.shrines = [god]; s.offers[god] = Array.from({ length: s.night }, () => gift as GiftId); const L = legal(s).filter(a => a.type === 'buy' && a.hero === s.crew[0]), a = (own && L.find(a => a.type === 'buy' && a.pay === PRICE[god])) || L.find(a => a.type === 'buy' && a.pay === 'year' && (!own || !PRICE[god] || !hero(s, s.crew[0]).sold.includes(PRICE[god]!))); s = play(s, a ?? { type: 'setOut' }).state; continue; }
    if (s.phase === 'bargain') { s = play(s, { type: 'setOut' }).state; continue; } const was = s.phase; s = play(s, press(s) ?? marketPlan(s, use, WISE.finds, WISE.moves)).state; if (was === 'choose' && s.phase !== 'choose') { mornings++; if (s.sun === 'bright') bright++; }
  }
  return { n: 1, opened: s.chapter!.opened ? 1 : 0, nights: s.chapter!.opened ?? 0, mornings, bright, gone: s.gone.length };
}
type Sum = Record<string, number>; const add = (a: Sum, b: Sum) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; return a; };
if (process.send) process.on('message', ({ gift, crew, own, from, n }: { gift: string; crew: string; own: boolean; from: number; n: number }) => { const s: Sum = {}; for (let i = from; i < from + n; i++) add(s, game(i, crew.split('') as HeroId[], gift, own)); process.send!(s); });
else {
  const [, , games = '100', crew = 'R', pay = 'year'] = process.argv, N = +games, list = (process.env.GIFTS?.split(',') ?? ['-', ...ALL_GODS.flatMap(g => STOCK[g])]) as string[], jobs = list.flatMap(gift => Array.from({ length: Math.ceil(N / 20) }, (_, i) => ({ gift, crew, own: pay === 'own', from: i * 20 + 1, n: Math.min(20, N - i * 20) }))), sums: Record<string, Sum> = Object.fromEntries(list.map(g => [g, {}]));
  await Promise.all(Array.from({ length: +(process.env.CORES ?? Math.max(1, availableParallelism() - 4)) }, async () => { const c = fork(fileURLToPath(import.meta.url)); for (let j = jobs.shift(); j; j = jobs.shift()) { const job = j; add(sums[job.gift], await new Promise<Sum>((ok, no) => { c.once('message', m => ok(m as Sum)); c.once('error', no); c.send(job); })); c.removeAllListeners('error'); } c.kill(); }));
  console.log(`${crew}, paid with ${pay}`); for (const g of list) { const s = sums[g]; console.log(g.padEnd(3), `opened ${String(Math.round(s.opened / s.n * 100)).padStart(3)}%  on night ${(s.nights / Math.max(1, s.opened)).toFixed(1)}  bright ${String(Math.round(s.bright / s.mornings * 100)).padStart(3)}%  heroes gone ${(s.gone / s.n).toFixed(2)}`); }
}
