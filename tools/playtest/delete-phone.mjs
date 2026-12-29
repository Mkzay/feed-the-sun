/** On a phone: two saved games, delete both, then start a new one. It must begin with choosing heroes.
 *  node tools/playtest/delete-phone.mjs [folder for pictures] */
import { open, wait } from './browser.mjs'; import { newBoard, play } from '../../src/engine/board.ts';
const [out] = process.argv.slice(2), { page, browser, errors } = await open('phone', { settings: { motion: false } }), save = JSON.stringify(play(newBoard(7, ['R', 'B']), { type: 'setOut' }).state); let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what); }, top = '.layer:not(.leaving):not([inert]) ', menu = () => page.evaluate(() => [...document.querySelectorAll('.menu:not(.leaving) [data-menu]')].map(e => `${e.dataset.menu}: ${e.innerText.replace(/\s+/g, ' ')}`).join(' / '));
const press = async (sel, word) => { await page.waitForFunction((s, w) => [...document.querySelectorAll(s)].some(e => !w || e.innerText.includes(w)), { timeout: 12000 }, top + sel, word); await page.evaluate((s, w) => [...document.querySelectorAll(s)].find(e => !w || e.innerText.includes(w)).click(), top + sel, word); await wait(800); };
try {
  await page.evaluate(s => { localStorage.setItem('godmarket.board', s); localStorage.setItem('godmarket.board.2', s); localStorage.setItem('godmarket.board.crew', '["R","B"]'); }, save);
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title .press:not([hidden])', { timeout: 60000 }); await page.touchscreen.tap(150, 300); await page.waitForSelector('.menu [data-menu]'); await wait(900); console.log('menu:', await menu());
  await press('[data-menu]', 'games'); check((await page.$$('.games-page .game-card')).length === 2, 'the list has two games');
  for (const n of [1, 2]) { await press(`[data-key=bin-${n}]`); await press('.item, button', 'Delete it'); } await wait(700);
  check(await page.evaluate(() => !localStorage.getItem('godmarket.board') && !localStorage.getItem('godmarket.board.2')), 'both are gone'); console.log('menu:', await menu());
  await press('[data-menu]', 'Start your first night'); await page.waitForSelector('.crew-page', { timeout: 8000 }); check(await page.evaluate(() => !localStorage.getItem('godmarket.board')), 'a new game starts with choosing heroes'); if (out) await page.screenshot({ path: `${out}/delete-phone.jpg`, type: 'jpeg', quality: 80 });
} catch (e) { bad++; console.log('STOPPED', String(e).slice(0, 200), await menu()); if (out) await page.screenshot({ path: `${out}/delete-phone.jpg`, type: 'jpeg', quality: 80 }); }
console.log(errors.length ? errors : 'no errors'); await browser.close(); process.exit(bad + errors.length ? 1 : 0);
