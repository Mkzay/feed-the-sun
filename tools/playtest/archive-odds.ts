/** How Ring 3 goes for a careful player: whether and when its gate opens, key timing, forced turns, and what happens each night.
 *  Usage: node tools/playtest/archive-odds.ts <crew, like RBP> <games> [first seed]. Put SET=name=value,... in front to try other numbers in ARCHIVE, or hits= and need= for the boss. */
import { playArchive } from '../../tests/archive-plan.ts';
import { ARCHIVE } from '../../src/engine/board.ts';
import type { HeroId } from '../../src/engine/types.ts';
const [, , crew = 'RB', n = '20', from = '1'] = process.argv, N = +n;
for (const x of (process.env.SET ?? '').split(',').filter(Boolean)) {
  const [k, v] = x.split('=');
  if (k === 'hits' || k === 'need' || k === 'strike') ARCHIVE.boss[crew.length][k] = +v;
  else (ARCHIVE as unknown as Record<string, number>)[k] = +v;
}
const seen: Record<string, number> = {}, when: number[] = [], keys: number[] = [];
let opened = 0, stuck = 0, lost = 0, nights = 0, turns = 0, forced = 0;
for (let g = 0; g < N; g++) {
  const x = playArchive(+from + g, crew.split('') as HeroId[]);
  if (x.opened) { opened++; when.push(x.opened); }
  if (x.key) keys.push(x.key);
  if (x.stuck) stuck++;
  lost += x.lost.length; nights += x.nights; turns += x.turns; forced += x.forced;
  for (const [k, v] of Object.entries(x.seen)) seen[k] = (seen[k] ?? 0) + v;
}
when.sort((a, b) => a - b);
const avg = (l: number[]) => (l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)).toFixed(1);
const a = (k: string) => ((seen[k] ?? 0) / Math.max(1, nights)).toFixed(2);
console.log(`${crew.padEnd(10)} ${JSON.stringify(ARCHIVE.boss[crew.length])} opened ${Math.round(opened / N * 100)}% night ${avg(when)} (${when[0] ?? '-'} to ${when.at(-1) ?? '-'}) key ${avg(keys)} forced ${(forced / Math.max(1, turns) * 100).toFixed(1)}% stuck ${stuck} | /night: enemy ${a('enemy')} faded ${a('faded')} shift ${a('vaultsShift')} kindled ${a('kindled')} pinned ${a('pinned')} slip ${a('slipFiled')} read ${a('readAloud')} fell ${a('fell')} lost ${a('lost')}`);
