/** Beats the boss of Ring 1 in the real game and watches the line go home.
 *  Usage: node tools/playtest/ending.mjs <picture folder> <screen> <watch|skip|still|broken>. NAMES=greta,pip says whose names are known (all nine if left out). */
import { newBoard, play } from '../../src/engine/board.ts';
import { LEAVES } from '../../src/content/queue.ts';
import { open, wait, layout } from './browser.mjs';
const [dir = '.', screen = 'laptop', how = 'watch'] = process.argv.slice(2), names = process.env.NAMES !== undefined ? process.env.NAMES.split(',').filter(Boolean) : [...LEAVES]; let bad = 0;
const check = (what, ok) => { console.log(ok ? '  ok ' : '  BAD', what); if (!ok) bad++; };
/** One hit from the end, with dice that land it. */
const state = () => { let s = newBoard(11, ['R', 'B']); s.chapter.finds.hid = {}; s = play(s, { type: 'setOut' }).state; s.awake = []; s.night = 3; s.heroes.R.at = s.heroes.B.at = '1:1'; s.scouted = Array.from({ length: 27 }, (_, i) => `1:${i}`); s.chapter.found = true; s.chapter.landed = 5; s.chapter.names = names; for (let i = 1; ; i++) { const t = { ...structuredClone(s), seed: i * 77 }; if (play(structuredClone(t), { type: 'fight', hero: 'R' }).state.chapter.opened) return t; } };
const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: how !== 'still' } });
await page.evaluate(s => { localStorage.setItem('godmarket.board', JSON.stringify(s)); localStorage.setItem('godmarket.board.hints', JSON.stringify(['walk', 'search', 'next', 'end', 'enemy', 'help', 'clues', 'sea', 'follow', 'gem', 'dark', 'lit'])); }, state()); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title');
if (how === 'broken') { await page.setRequestInterception(true); page.on('request', r => /ending(-phone)?\.mp4/.test(r.url()) ? r.abort() : r.continue()); }
if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(500); await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Continue/.test(x.dataset.menu ?? x.innerText)).click()); await page.waitForSelector('.board-game:not(.busy)', { timeout: 45000 }); await wait(700);
check('the last fight', await page.evaluate(() => { const e = document.querySelector('.board-game [data-key=fight]'); e?.click(); return !!e; }));
const there = await page.waitForSelector('.intro', { timeout: 25000 }).then(() => true, () => false); check('the ending begins', there); const t0 = Date.now(), now = () => (Date.now() - t0) / 1000;
const see = () => page.evaluate(() => { const v = document.querySelector('.intro video'), r = document.querySelector('.film-names'); return { t: v?.currentTime ?? 0, ready: v?.readyState ?? 0, words: document.querySelector('.film-words.show:not(.film-names)')?.textContent ?? '', lit: r?.classList.contains('show') ? [...r.querySelectorAll('.on')].map(x => x.textContent).join('') : '' }; });
const over = () => page.evaluate(() => !document.querySelector('.intro:not(.leaving)')), gate = () => page.waitForSelector('.bd-gate.open', { timeout: 15000 }).then(() => true, () => false), shot = what => page.screenshot({ path: `${dir}/ending-${screen}-${how}-${what}.jpg`, type: 'jpeg', quality: 80 });
if (there && how === 'skip') { await wait(4000); await shot('early'); for (const f of await layout(page)) check(f, false); check('Skip is there', await page.evaluate(() => { const b = [...document.querySelectorAll('.intro button')].find(x => /Skip/i.test(x.innerText)); b?.click(); return !!b; })); }
else if (there) {
  const heard = new Set(); let most = 0, n = 0; const marks = [3, 8, 14, 20.5, 25, 28.6, 31.7, 35, 43];
  while (!await over() && now() < 75) { const s = await see(); if (s.words) heard.add(s.words); const lit = s.lit ? s.lit.split(',').length : 0; most = Math.max(most, lit); if (how === 'watch' ? s.t >= marks[n] : now() > marks[n]) { await shot(String(marks[n])); n++; for (const f of await layout(page)) check(`${marks[n - 1]} s: ${f}`, false); if (how === 'watch' && marks[n - 1] === 28.6) check(`the picture moves, and names are written (${s.lit})`, s.ready >= 2 && (lit >= 5 || !names.length)); } await wait(200); }
  check(`all four lines are written (${heard.size})`, heard.size === 4); check(`all nine windows have a name (${most})`, most === (names.length ? 9 : 0)); check(`it ends by itself, after ${now().toFixed(0)} s`, now() < 70);
}
check('then the gate is open', await gate()); await wait(900); await shot('gate'); for (const f of await layout(page)) check('gate: ' + f, false);
await page.evaluate(() => document.querySelector('.bd-gate [data-key=read]')?.click()); await wait(1200); check('and the game goes on', await page.evaluate(() => !document.querySelector('.intro') && !!document.querySelector('.board-game:not(.busy)')));
const wrong = errors.filter(e => !/^failed: blob:/.test(e) /* closing the film early */).filter(e => how !== 'broken' || !/ending|ERR_FAILED/.test(e)); check('no errors ' + wrong.join(' | ').slice(0, 300), !wrong.length); await browser.close(); console.log(screen, how, bad ? `${bad} wrong` : 'all right'); process.exit(bad ? 1 : 0);
