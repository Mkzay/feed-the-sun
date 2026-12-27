/** Presses each of the nine gods' houses in the Market and prints what the game answers. Usage: node tools/playtest/gods.mjs phone [night] [folder for a picture] */
import { open, wait } from './browser.mjs';
import { newBoard, openGods } from '../../src/engine/board.ts';
const [screen = 'phone', nights = '1', out] = process.argv.slice(2), night = +nights, s = newBoard(7, ['R']); if (night > 1) { s.night = night; s.sun = 'bright'; s.shrines = ['T', 'G', 'S']; }
const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: false } });
try {
  await page.evaluate(v => localStorage.setItem('godmarket.board', JSON.stringify(v)), s); await page.reload({ waitUntil: 'networkidle2' }); await page.waitForSelector('.title'); await wait(500); if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter');
  const go = () => [...document.querySelectorAll('.layer:not(.leaving) button')].find(b => b.offsetParent && /^\s*Continue/i.test(b.innerText)); /* the phone and the desktop have different home screens */
  await page.waitForFunction(go, { timeout: 12000 }); await wait(700); await page.evaluate(`(${go})().click()`); await page.waitForFunction(() => document.querySelector('.board-game:not(.leaving):not(.busy)'), { timeout: 15000 }); await wait(1200);
  console.log(screen, 'night', night, 'open:', openGods(s).join(' '), '| cards:', await page.evaluate(() => [...document.querySelectorAll('.ph-stall')].map(e => e.dataset.stall).join(' ')) || 'none, this is not the phone view');
  for (const g of 'VAIGKTONS') {
    const p = await page.evaluate(k => { const r = document.querySelector(`[data-key="god-${k}"]`)?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, g); if (!p) { console.log(g, 'has no sign'); continue; }
    if (touch) await page.touchscreen.tap(...p); else await page.mouse.click(...p); await wait(900);
    console.log(g, p.map(Math.round).join(), await page.evaluate(() => { const t = e => e?.innerText.replace(/\n+/g, ' | ').slice(0, 150); return document.querySelector('.bd-panel.open') ? 'WENT IN: ' + t(document.querySelector('.bd-panel.open')) : 'OUTSIDE: ' + t(document.querySelector('.ph-stall.on') ?? document.querySelector('.bd-side')); }));
    if (await page.$('.bd-panel.open')) { await page.keyboard.press('Escape'); await wait(700); }
  }
  if (out) await page.screenshot({ path: `${out}/gods-${screen}-${night}.jpg`, type: 'jpeg', quality: 80 });
} catch (e) { console.log(screen, 'FAILED', String(e).slice(0, 200)); if (out) await page.screenshot({ path: `${out}/gods-${screen}-failed.jpg`, type: 'jpeg' }); }
console.log(screen, 'problems:', errors.slice(0, 2)); await browser.close();
