/**
 * Photographs every important screen on every kind of device and lists anything that looks broken.
 *   node tools/playtest/screens.mjs <folder> [screen…]      (all nine if you name none)
 */
import { open, wait, layout, SCREENS } from './browser.mjs';
import { MOMENTS } from './moments.mjs';
import { mkdirSync } from 'node:fs';
const [dir = 'shots', ...only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const names = Object.keys(MOMENTS), parts = ['menus', names.slice(0, 4), names.slice(4, 8), names.slice(8, 12), names.slice(12, 16), names.slice(16)];
const queue = (only.length ? only : Object.keys(SCREENS)).flatMap(s => parts.map(p => [s, p])), found = {};
const note = (s, where, t) => { ((found[s] ??= {})[t] ??= []).push(where); };
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = queue.shift());) await run(...j); }));
for (const s of Object.keys(SCREENS)) if (found[s]) console.log(`\n${s}\n` + Object.entries(found[s]).map(([t, w]) => `  ${t}   [${[...new Set(w)].join(', ')}]`).join('\n')); console.log('\nDone.');

async function run(s, part) {
  const g = await open(s, { settings: { speed: 'quick', motion: false, music: 0, effects: 0, ...(s === 'tv' ? { text: 'tv', edge: 5 } : {}) } }), { page, touch } = g;
  const shot = async n => { for (const x of await layout(page)) note(s, n, x); await page.screenshot({ path: `${dir}/${s}-${n}.jpg`, type: 'jpeg', quality: 84 }); };
  const click = async (sel, ms = 250) => { const ok = await page.evaluate(q => { const e = [...document.querySelectorAll(q)].filter(x => !x.closest('[inert]')).pop(); e?.focus({ preventScroll: true }); e?.click(); return !!e; }, sel); if (!ok) note(s, 'script', 'MISSING ' + sel); await wait(ms); };
  const item = async (t, ms = 500) => { if (!await page.evaluate(t => { const e = [...document.querySelectorAll('.item')].filter(x => !x.closest('[inert]') && x.innerText.trim().startsWith(t))[0]; e?.focus(); e?.click(); return !!e; }, t)) note(s, 'script', 'MISSING item ' + t); await wait(ms); };
  const start = async () => { await wait(250); touch ? await page.touchscreen.tap(60, 60) : await page.keyboard.press('Enter'); await wait(900); };
  const back = async () => { touch ? await page.evaluate(() => [...document.querySelectorAll('button.prompt')].filter(b => !b.closest('[inert]')).find(b => /Back|Resume/.test(b.innerText))?.click()) : await page.keyboard.press('Escape'); await wait(250); };
  const ready = async () => { await page.waitForFunction(() => { const e = document.querySelector('.game'); return e && !e.classList.contains('busy') && !document.querySelector('.pins.hide:not([inert])') || document.querySelector('.choose.open, .dawn.open'); }, { timeout: 15000 }); await wait(700); };
  try {
    if (part === 'menus') {
      await shot('01-title'); await start(); await shot('02-menu'); await item('Rules'); for (let i = 1; i <= 11; i++) { await click(`.tab:nth-child(${i})`, 150); await shot('03-rules-' + String(i).padStart(2, '0')); } await back();
      await item('Characters'); await shot('04-hero'); await click('.thumb:nth-of-type(4)'); await shot('04-god'); await click('.thumb:nth-of-type(11)'); await shot('04-relic'); await back(); await item('Settings'); await shot('05-settings'); await back(); await item('Single', 700); await shot('06-length'); await click('.length', 1500); await shot('06-prologue'); await back(); await page.evaluate(() => document.querySelector('.prompt:last-child')?.click()); await page.waitForSelector('.panel.task.open', { timeout: 15000 }); await wait(400); await shot('07-goal'); await click('.panel .option', 500); await shot('08-crew'); await click('.panel .option', 700); await click('.hero', 500); await shot('09-hero');
    } else for (const [i, m] of part.entries()) {
      await page.evaluate(v => localStorage.setItem('godmarket.save', JSON.stringify(v)), MOMENTS[m]); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.title'); await start(); await item('Continue', 300); await ready(); await wait(300); await shot('1' + m);
      if (m === 'bargain') { await page.evaluate(() => document.querySelector('.pin.god').click()); await wait(600); if (!await page.$('.panel.god.open')) { await page.evaluate(() => document.querySelector('.pin.god').click()); await wait(600); } await shot('1god'); }
      if (m === 'market') { touch ? await click('.pause') : await page.keyboard.press('p'); await wait(300); await shot('1pause'); await back(); }
      if (m === 'night2') { if (!touch) await page.keyboard.press('p'); else await click('.pause'); await wait(300); await item('Tonight', 500); await shot('1omenpage'); }
      if (m === 'market2') { await page.evaluate(() => document.querySelector('.pin.god').click()); await wait(600); if (!await page.$('.panel.god.open')) { await page.evaluate(() => document.querySelector('.pin.god').click()); await wait(600); } await shot('1god2'); }
      if (m === 'dawn') { await click('.dawn .option', 1300); await shot('1rising'); await page.waitForFunction(() => /Let night/.test(document.querySelector('.panel .option')?.innerText ?? ''), { timeout: 15000 }); await wait(400); await shot('1dawnrest'); await click('.dawn .option', 300); await page.waitForSelector('.panel.omen.open', { timeout: 15000 }); await wait(1200); await shot('1omen'); await click('.omen .option', 300); await ready(); await shot('1night3'); }
      if (m === 'choose2') { await click('.panel [data-key=done]', 300); await click('.panel [data-key=done]', 300); await page.waitForSelector('.panel.reckon.open, .panel.end-screen.open', { timeout: 15000 }).catch(() => {}); await wait(700); await shot('1collect'); }
      if (m === 'last') { await click('.panel [data-key=done]', 400); if (!await page.$('.panel.end-screen.open')) await click('.panel [data-key=done]', 400).catch(() => {}); await page.waitForSelector('.panel.end-screen.open', { timeout: 25000 }); await wait(1800); await shot('1ending'); }
      if (m === 'choose') { await click('.panel [data-key=done]', 400); await click('.panel [data-key=done]', 1200); await wait(700); await shot('1end'); }
    }
  } catch (e) { note(s, String(part), 'STOPPED: ' + e.message.split('\n')[0]); }
  for (const e of g.errors) note(s, String(part), 'ERROR ' + e); await g.browser.close();
}
