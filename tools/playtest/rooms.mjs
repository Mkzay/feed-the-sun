/** The list of games with friends: three of them, then one, on a test browser of its own.
 *  node tools/playtest/rooms.mjs [screen] [folder] */
import { layout, open, wait } from './browser.mjs';
const [screen = 'phone', out] = process.argv.slice(2), now = Date.now(), room = (code, ago, more) => ({ code, role: 'player', at: now - ago, ...more });
let bad = 0;
const three = [
  room('K7M4P', 6e4, { hero: 'R', crew: ['R', 'B'], friends: ['Bo'], night: 3, round: 4, phase: 'dive' }),
  room('ACDEF', 864e5, { hero: 'L', crew: ['B', 'L', 'R'], friends: ['Ada', 'Cleo'], night: 1, round: 1, phase: 'bargain' }),
  room('MNPQR', 2 * 864e5, { role: 'display', crew: ['R', 'L'], friends: ['Bo', 'Ada'] }),
];
const { page, browser, errors, touch } = await open(screen, { settings: { motion: false } }), top = '.layer:not(.leaving):not([inert]) ';
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what); };
const shot = async n => { if (out) await page.screenshot({ path: `${out}/rooms-${screen}-${n}.jpg`, type: 'jpeg', quality: 80 }); };
const words = sel => page.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ') ?? '', sel);
const press = async (sel, word) => {
  await page.waitForFunction((s, w) => [...document.querySelectorAll(s)].some(e => !w || e.innerText.includes(w)), { timeout: 15000 }, top + sel, word);
  await page.evaluate((s, w) => { const e = [...document.querySelectorAll(s)].find(x => !w || x.innerText.includes(w)); e.focus(); e.click(); }, top + sel, word);
  await wait(700);
};
await page.evaluate(r => localStorage.setItem('godmarket.rooms', JSON.stringify(r)), three);
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.title .press:not([hidden])', { timeout: 60000 });
if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter');
await page.waitForSelector('.menu'); await wait(900); await shot('0menu');
if (screen === 'phone') await press('[data-menu=Room]'); else await press('.item', 'Multiplayer');
check(/Saved games 3 games/i.test(await words('[data-key=again]')), 'three games are one button: ' + await words('[data-key=again]')); await shot('1pick');
await press('[data-key=again]'); check((await page.$$('.games-page .game-card')).length === 3, 'the list has three: ' + await words('.games-page'));
for (const f of await layout(page)) check(false, f);
await shot('2list');
await press('[data-key=bin-K7M4P]'); await shot('3ask'); await press('.item', 'Delete it');
await press('[data-key=bin-MNPQR]'); await press('.item', 'Delete it');
check((await page.$$('.games-page .game-card')).length === 1, 'one is left');
await page.keyboard.press('Escape'); await wait(700);
check(/Go back to game ACDEF/i.test(await words('[data-key=again]')), 'one game is shown the old way: ' + await words('[data-key=again]')); await shot('4one');
check(await page.evaluate(() => JSON.parse(localStorage.getItem('godmarket.rooms')).length) === 1, 'the others are really gone');
console.log(screen, errors.length ? errors : 'no errors'); await browser.close(); process.exit(bad + errors.length ? 1 : 0);
