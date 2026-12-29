/** Photographs the line that says what to do now, in five moments of a single-player night.
 *  Usage: node tools/playtest/next-line.mjs <screen, like phone> <folder for pictures> */
import { layout, open, wait } from './browser.mjs'; import { newBoard, play } from '../../src/engine/board.ts'; import { HINT } from '../../src/content/board-text.ts';
const [screen = 'phone', dir = '.'] = process.argv.slice(2), { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: false } });
const market = newBoard(11, ['R', 'B']); market.chapter.finds.hid = {}; const night = play(market, { type: 'setOut' }).state; night.awake = []; night.heroes.R.at = '1:4';
const change = f => { const s = structuredClone(night); f(s); return s; }, moments = { market, gems: night, enemy: change(s => { s.awake = ['1:4']; }), used: change(s => { s.heroes.R.actions = 0; }), enough: change(s => { s.fed = 99; s.heroes.R.gems = 6; s.heroes.B.gems = 6; }) };
for (const [name, s] of Object.entries(moments)) {
  await page.evaluate((s, told) => { localStorage.setItem('godmarket.board', JSON.stringify(s)); localStorage.setItem('godmarket.board.lesson', '6'); localStorage.setItem('godmarket.board.hints', JSON.stringify(told)); }, s, Object.keys(HINT)); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title');
  if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(300); await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Continue/.test(x.dataset.menu ?? x.innerText)).click());
  await page.waitForFunction(() => { const g = document.querySelector('.board-game'); return g && !g.classList.contains('busy'); }, { timeout: 45000 }); await wait(1200);
  console.log(name.padEnd(7), await page.evaluate(() => `${document.querySelector('.bd-hint.on')?.className ?? 'nothing'}: ${document.querySelector('.bd-hint')?.innerText} | ${document.querySelector('.bd-now')?.innerText.replace(/\s+/g, ' ')}`), (await layout(page)).filter(x => !/prompt/.test(x)).join('; ')); await page.screenshot({ path: `${dir}/${screen}-${name}.jpg`, type: 'jpeg', quality: 78 });
}
console.log(errors.length ? errors : 'no errors'); await browser.close();
