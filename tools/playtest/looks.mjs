/** Photographs every menu and the main moments of a night on one screen, and lists anything cut off, overlapping or too small.
 *  node tools/playtest/looks.mjs <screen> <folder for pictures> <folder with saved moments, name.json> [menus|moments|both] */
import { open, wait, layout } from './browser.mjs';
import { readdirSync, readFileSync } from 'node:fs';
const [screen, dir, states, what = 'both'] = process.argv.slice(2), { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick' } }), found = new Map(); let n = 0;
const shot = async name => { await page.screenshot({ path: `${dir}/${screen}-${String(n++).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 80 }); for (const f of await layout(page)) { if (!found.has(f)) { found.set(f, []); console.log(`${screen}, ${name}: ${f}`); } found.get(f).push(name); } };
const start = async () => { await page.waitForSelector('.title', { timeout: 60000 }); if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu', { timeout: 60000 }); await wait(900); };
const item = async (re, ms = 1200) => { const ok = await page.evaluate(re => { const e = [...document.querySelectorAll('.menu .item, .menu [data-menu], .dock button, .layer button')].filter(x => !x.closest('[inert]')).find(x => new RegExp(re).test(x.dataset.menu ?? '') || new RegExp(re).test(x.innerText)); e?.click(); return !!e; }, re); if (!ok) console.log(screen, 'could not find', re); await wait(ms); return ok; };
const back = async () => { await page.keyboard.press('Escape'); await wait(900); };
try {
  if (what !== 'moments') {
    await shot('title'); await start(); await shot('menu');
    for (const [name, re] of [['characters', '^Characters|^Heroes'], ['rules', '^Rules'], ['settings', '^Settings'], ['multiplayer', '^Multiplayer|^Friends']]) if (await item(re)) { await shot(name); await back(); }
    if (await item('^Single player|Start your first night', 2500)) await shot('choose-heroes'); await page.reload({ waitUntil: 'load' }); await start(); if (await item('^Tutorial', 5000)) await shot('tutorial');
  }
  if (what !== 'menus') for (const f of readdirSync(states).filter(f => f.endsWith('.json'))) {
    const raw = readFileSync(`${states}/${f}`, 'utf8'), name = f.replace('.json', ''); await page.evaluate(s => { localStorage.setItem('godmarket.board', s); localStorage.setItem('godmarket.board.hints', JSON.stringify(['walk', 'search', 'next', 'end', 'clues', 'sea', 'follow', 'help', 'guard', 'call', 'full', 'gem', 'enemy', 'folk', 'jobs', 'glint', 'meet', 'trade', 'dig', 'dark', 'lit', 'shut'])); }, raw);
    await page.reload({ waitUntil: 'load' }); await start(); await item('^Continue', 300); await page.waitForSelector('.board-game:not(.busy)', { timeout: 60000 }); await wait(2600); await shot(name);
  }
} catch (e) { console.log(screen, 'STOPPED:', e.message.split('\n')[0]); }
for (const [f, w] of found) if (new Set(w).size > 1) console.log(`${screen}, also in ${[...new Set(w)].slice(1).join(', ')}: ${f}`); console.log(screen, errors.length ? ['errors', ...errors.slice(0, 5)] : 'no errors'); await browser.close();
