/** Changes between the new look and the legacy look in Settings, in the menu and in the middle of a game, and photographs both.
 *  Usage: node tools/playtest/two-looks.mjs <picture folder> <screen,screen> */
import { newBoard, play } from '../../src/engine/board.ts';
import { open, wait, layout } from './browser.mjs';
const [dir = '.', screens = 'laptop,phone'] = process.argv.slice(2); let bad = 0;
const state = () => { const s = play(newBoard(11, ['R', 'B']), { type: 'setOut' }).state; s.awake = ['1:16']; s.heroes.R.at = '1:14'; s.heroes.B.at = '1:12'; s.scouted = ['1:14', '1:12', '1:16']; return s; };
for (const screen of screens.split(',')) {
  const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick' } }), check = (what, ok) => { console.log(ok ? '  ok ' : '  BAD', what); if (!ok) bad++; };
  const press = (sel, text) => page.evaluate((sel, text) => { const e = [...document.querySelectorAll(sel)].filter(x => x.offsetParent && !x.closest('[inert]') && (!text || new RegExp(text).test(x.dataset.menu ?? x.innerText))).pop(); e?.focus(); e?.click(); return !!e; }, sel, text);
  const choose = async what => { const ok = await press('.settings [aria-label="Map look"] .chip', what); await wait(300); return ok; }, back = async () => { await page.keyboard.press('Escape'); await wait(600); };
  /* the game says on the page which one it is showing */ const deep = () => page.evaluate(() => document.querySelector('.board-game')?.dataset.look === 'new'), till = async want => { for (let i = 0; i < 90; i++) { if (await deep() === want && await page.evaluate(() => !document.querySelector('.board-game.busy'))) return true; await wait(300); } return false; };
  const shot = async what => { await wait(what === "new" ? 5000 : 1200); await page.screenshot({ path: `${dir}/look-${screen}-${what}.jpg`, type: 'jpeg', quality: 80 }); for (const f of await layout(page)) check(what + ': ' + f, false); };
  const start = async () => { if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(600); };
  await page.evaluate(s => { localStorage.setItem('godmarket.board', JSON.stringify(s)); localStorage.setItem('godmarket.board.hints', JSON.stringify(['walk', 'search', 'next', 'end', 'enemy', 'help'])); }, state()); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title'); await start();
  await press('.menu .item, .menu [data-menu]', 'Settings'); await wait(700); check('the choice is in Settings', await choose('Legacy')); await shot('settings'); await back();
  await press('.menu .item, .menu [data-menu]', 'Continue'); await page.waitForSelector('.board-game:not(.busy)', { timeout: 45000 }); check('the game opens in the legacy look', await till(false)); await shot('legacy');
  const inGame = async what => { await page.keyboard.press('Escape'); await wait(700); if (!await page.$('.pause-menu')) { await press('.board-game [data-key=pause]'); await wait(700); } const a = await press('.pause-menu .item, .pause-menu button', 'Settings'); await wait(700); const b = await choose(what); await back(); if (await page.$('.pause-menu:not(.leaving)')) await press('.pause-menu .item, .pause-menu button', 'Keep playing'); await wait(500); return a && b; };
  check('it can be changed during a game', await inGame('New')); check('and the 3D board comes', await till(true)); await shot('new');
  check('and back again', await inGame('Legacy')); check('and the flat map comes', await till(false)); await shot('legacy2');
  check('the game can still be played', await page.evaluate(() => [...document.querySelectorAll('.board-game .acts [data-f], .board-game [data-key=search]')].some(b => !b.disabled)));
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title, .board-game', { timeout: 30000 }); check('it is remembered', await page.evaluate(() => JSON.parse(localStorage.getItem('godmarket.settings')).look === 'legacy'));
  check('no errors ' + errors.join(' | ').slice(0, 300), !errors.length); await browser.close(); console.log(screen, 'done');
}
console.log(bad ? `${bad} wrong` : 'both looks: all right'); process.exit(bad ? 1 : 0);
