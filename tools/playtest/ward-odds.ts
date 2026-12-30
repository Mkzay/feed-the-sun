/** How Ring 2 goes for a careful player: whether and when its gate opens, what the enemies there do, and how much the sleepers and small jobs are used.
 *  Usage: node tools/playtest/ward-odds.ts <crew, like RBP> <games> [first seed]. Put SET=name=value,... in front to try other numbers in WARD, or hits= and need= for the boss. */
import { playWard } from '../../tests/ward-plan.ts';
import { WARD } from '../../src/engine/board.ts';
import type { HeroId } from '../../src/engine/types.ts';
const [, , crew = 'RB', n = '20', from = '1'] = process.argv, N = +n;
for (const x of (process.env.SET ?? '').split(',').filter(Boolean)) { const [k, v] = x.split('='); if (k === 'hits' || k === 'need' || k === 'strike') WARD.boss[crew.length][k] = +v; else (WARD as unknown as Record<string, number>)[k] = +v; }
const seen: Record<string, number> = {}, when: number[] = [], keys: number[] = []; let opened = 0, stuck = 0, lost = 0, nights = 0;
for (let g = 0; g < N; g++) { const x = playWard(+from + g, crew.split('') as HeroId[]); if (x.opened) { opened++; when.push(x.opened); } if (x.key) keys.push(x.key); if (x.stuck) stuck++; lost += x.lost.length; nights += x.nights; for (const [k, v] of Object.entries(x.seen)) seen[k] = (seen[k] ?? 0) + v; }
when.sort((a, b) => a - b); const avg = (l: number[]) => (l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)).toFixed(1), a = (k: string) => ((seen[k] ?? 0) / Math.max(1, nights)).toFixed(2);
console.log(`${crew.padEnd(6)} ${JSON.stringify(WARD.boss[crew.length])} opened ${Math.round(opened / N * 100)}% night ${avg(when)} (${when[0] ?? '-'} to ${when.at(-1) ?? '-'}) key ${avg(keys)} stuck ${stuck} | a night: enemy ${a('enemy')} strikes ${a('strikes')} carries ${a('carries')} wraps ${a('wraps')} freed ${a('freed')} slows ${a('slows')} woken ${a('woken')} jobs ${a('task')} fell ${a('fell')} lost ${a('lost')} | a game: asks ${((seen.bossAsks ?? 0) / N).toFixed(2)} met ${((seen.bossMet ?? 0) / N).toFixed(2)} steps ${((seen.bossSteps ?? 0) / N).toFixed(2)}`);
