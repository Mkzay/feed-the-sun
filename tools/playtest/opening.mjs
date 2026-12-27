/**
 * Watches the title screen and the opening, photographs every line early and late, and checks that nothing breaks.
 *   node tools/playtest/opening.mjs <folder> <screen> [1|2] [still]      (1: lines 1 to 5, 2: presses Next to line 6 and watches to the end; still: motion off)
 */
import { open, wait, layout } from './browser.mjs';
import { mkdirSync } from 'node:fs';
const [dir = 'shots', screen = 'desktop', half = '1', still] = process.argv.slice(2), first = half === '1'; mkdirSync(dir, { recursive: true });
const g = await open(screen, { settings: { motion: !still, ...(screen === 'tv' ? { text: 'tv', edge: 5 } : {}) } }), { page, touch } = g, bad = [];
const shot = async n => { for (const x of await layout(page)) bad.push(`${n}: ${x}`); await page.screenshot({ path: `${dir}/${screen}-${n}.jpg`, type: 'jpeg', quality: 82 }); };
const words = () => page.evaluate(() => { const e = document.querySelector('.intro .story.show'); return e ? e.textContent : ''; }), next = () => touch ? page.touchscreen.tap(200, 180) : page.keyboard.press('Enter');
if (first) { await wait(2000); await shot('title'); } touch ? await page.touchscreen.tap(150, 300) : await page.keyboard.press('Enter'); await wait(first ? 2300 : 900); if (first) await shot('menu');
await page.evaluate(() => { localStorage.removeItem('godmarket.intro.3'); [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(b => /Continue|Single/.test(b.dataset.menu ?? b.innerText)).click(); });
let last = '', since = Date.now(); const lasts = [];
for (let i = 1; i <= (first ? 5 : 10); i++) {
  const from = Date.now(); let now = ''; while ((now = await words()) === '' || now === last) { if (Date.now() - from > 20000) { bad.push(`line ${i} never came`); break; } await wait(40); }
  last = now; if (i > 1) lasts.push(((Date.now() - since) / 1000).toFixed(1)); since = Date.now(); if (!first && i < 6) { await wait(150); await next(); continue; }
  const n = String(i).padStart(2, '0'); await wait(700); await shot(n + 'a'); await wait(Math.max(100, 2000 + now.length * 52 - (Date.now() - since) - 900)); await shot(n + 'b');
}
if (!first) { await page.waitForSelector('.crew-page', { timeout: 20000 }).catch(() => bad.push('the choice of heroes never came')); await wait(1200); await shot('crew'); if (await page.evaluate(() => localStorage.getItem('godmarket.intro.3')) !== '1') bad.push('the opening would play again next time'); }
console.log(`${screen} ${half}${still ? ' still' : ''}: each line lasts ${lasts.join(' ')} s`); for (const b of [...new Set(bad)]) console.log('  BAD ' + b); for (const e of g.errors) console.log('  ERROR ' + e); await g.browser.close();
