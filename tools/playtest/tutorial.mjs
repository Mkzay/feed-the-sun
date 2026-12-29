/** Plays the tutorial like a person would, photographs every step, and times it.
 *  Usage: node tools/playtest/tutorial.mjs <screen, like phone> <folder> <new|menu|skip> [seconds to read each step, default 0]
 *  new: a first-time player, from the question after the story. menu: from the main menu, with a saved game that must not change. skip: leaves half-way. */
import { layout, open, wait } from './browser.mjs'; import { newBoard } from '../../src/engine/board.ts';
const [screen = 'phone', dir = '.', way = 'new', read = '0'] = process.argv.slice(2), pause = +read * 1000, { page, browser, errors, touch } = await open(screen, { settings: { motion: true } });
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what); }, shot = n => page.screenshot({ path: `${dir}/${screen}-${way}-${n}.jpg`, type: 'jpeg', quality: 78 });
if (way !== 'new') { await page.evaluate(s => localStorage.setItem('godmarket.board', JSON.stringify(s)), newBoard(11, ['R', 'B'])); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title'); }
const storage = () => page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => /godmarket\.(board|save|best|intro)/.test(k))))), before = await storage();
const press = async sel => { const el = await page.waitForSelector(sel, { timeout: 20000 }), b = await el.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
const ready = () => page.waitForFunction(() => { const g = document.querySelector('.board-game'); return g && !g.classList.contains('busy') && !g.classList.contains('moving'); }, { timeout: 25000 }).catch(async () => { await shot('stuck'); console.log('BAD  stuck:', await page.evaluate(() => [...document.querySelectorAll('.layer')].map(l => l.className).join(' / ')), errors); await browser.close(); process.exit(1); });
if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(700); await shot('0-menu');
const menu = t => page.evaluate(t => { const b = [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => (x.dataset.menu ?? x.innerText).trim() === t); b?.click(); return !!b; }, t);
if (way === 'new') { await page.evaluate(() => localStorage.removeItem('godmarket.tutorial')); check(await menu('Single player'), 'the menu starts a game'); await page.waitForSelector('.offer'); await wait(900); await shot('0-question'); console.log('    ', (await layout(page)).join('; ')); await press('[data-key=tutorial-yes]'); } else check(await menu('Tutorial'), 'the menu has a tutorial');
await ready(); const start = Date.now(); let step = '', n = 0;
for (let i = 0; i < 60; i++) {
  await ready(); await wait(500); const now = await page.evaluate(() => { const p = document.querySelector('.bd-panel.open'), h = document.querySelector('.bd-hint.on'); return { step: p ? p.querySelector('h2').innerText : h?.dataset.step ?? '', text: (p ?? h)?.innerText.replace(/\s+/g, ' ') ?? '', acts: [...document.querySelectorAll('.bd-acts [data-key]')].map(b => b.dataset.key).join() }; });
  if (now.step !== step) { step = now.step; n++; console.log(((Date.now() - start) / 1000).toFixed(0).padStart(4) + 's', step, '|', now.text, '|', now.acts, '|', (await layout(page)).filter(x => !/prompt/.test(x)).join('; ')); await shot(`${n}-${step.replace(/\W+/g, '-').slice(0, 14)}`); await wait(pause); }
  if (way === 'skip' && step === 'next') { await press('[data-key=skip-lessons]'); break; }
  if (/whole game/.test(step)) { await press('[data-key=leave]'); break; }
  if (step === 'dark') { for (let j = 1; j < 30 && !(await page.evaluate(() => !!document.querySelector('.bd-panel.open'))); j++) { await wait(900); if (j % 2) await shot(`${n}-dark-${j}`); } continue; }
  if (/morning/i.test(step)) { await press('[data-key=feed]'); for (let j = 0; j < 4; j++) { await wait(1300); await shot(`${n}-sun-${j}`); } continue; }
  if (now.acts) await press('.bd-acts [data-key].hinted'); else await press('.bd-pin.hinted .sign');
}
console.log(`     ${((Date.now() - start) / 1000).toFixed(0)} seconds from the first line to the last button`); await wait(2500); await shot('9-after'); const after = await storage(), a = JSON.parse(after), b = JSON.parse(before);
if (way === 'new') { check(await page.evaluate(() => !!document.querySelector('.crew-page')), 'it goes on to the game they were starting'); check(!('godmarket.board' in a), 'nothing is saved'); check(a['godmarket.board.lesson'], 'the first lessons are known now'); }
else { check(await page.evaluate(() => !!document.querySelector('.menu')), 'it goes back to the menu'); check(a['godmarket.board'] === b['godmarket.board'], 'the saved game is unchanged'); if (way === 'skip') check(before === after, 'skipping changes nothing'); }
check(!errors.length, 'no errors ' + errors.slice(0, 3).join(' | ')); await browser.close(); process.exit(bad ? 1 : 0);
