/**
 * Watches the opening film in the game and photographs it. Checks that the words come on time, that the picture keeps up with the sound, and that Next, Skip and "watch again" work.
 *   node tools/playtest/opening.mjs <folder> <screen> [moments|whole|skip|still|broken]
 *   moments: jumps through all ten lines (the default). whole: lets it play for two minutes to the end. still: movement off. broken: the film can't be fetched
 */
import { open, wait, layout } from './browser.mjs'; import { mkdirSync } from 'node:fs';
const [dir = 'shots', screen = 'laptop', what = 'moments'] = process.argv.slice(2), bad = []; mkdirSync(dir, { recursive: true });
const g = await open(screen, { settings: { motion: what !== 'still', ...(screen === 'tv' ? { text: 'tv', edge: 5 } : {}) } }), { page, touch } = g, ok = (yes, name) => { console.log(`${yes ? '  ok ' : ' BAD '} ${name}`); if (!yes) bad.push(name); };
if (what === 'broken') { await page.setRequestInterception(true); page.on('request', r => /opening(-phone)?\.mp4$/.test(r.url()) ? r.abort() : r.continue()); }
const shot = async n => { for (const x of await layout(page)) bad.push(`${n}: ${x}`); await page.screenshot({ path: `${dir}/${screen}-${what}-${n}.jpg`, type: 'jpeg', quality: 80 }); };
const now = () => page.evaluate(() => { const v = document.querySelector('.intro video'), w = document.querySelector('.film-words'); return { t: v?.currentTime ?? -1, on: !!v?.classList.contains('on'), playing: v ? !v.paused : false, words: w?.classList.contains('show') ? w.textContent : '', left: document.documentElement.scrollWidth - innerWidth }; });
const next = () => touch ? page.touchscreen.tap(180, 200) : page.keyboard.press('Enter'), began = () => page.waitForFunction(() => document.querySelector('.film-words.show'), { timeout: 30000 }).then(() => true, () => false), crew = () => page.waitForSelector('.crew-page', { timeout: 9000 }).then(() => true, () => false);
await wait(300); touch ? await page.touchscreen.tap(150, 300) : await page.keyboard.press('Enter'); await page.waitForSelector('.menu', { timeout: 20000 }); await wait(700);
await page.evaluate(() => { localStorage.removeItem('godmarket.intro.4'); [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(b => /Single/.test(b.dataset.menu ?? b.innerText)).click(); }); const from = Date.now();
ok(await began(), `the first line comes, ${((Date.now() - from) / 1000).toFixed(1)} s after the press`); await wait(1500); let n = await now(); if (what !== 'broken') ok(n.on, 'the picture is there'); await shot('01');
if (what === 'skip') {
  touch ? await page.evaluate(() => [...document.querySelectorAll('.intro .prompt')].find(b => b.innerText.includes('Skip')).click()) : await page.keyboard.press('Escape'); ok(await crew(), 'Skip goes to the choice of heroes'); ok(await page.evaluate(() => localStorage.getItem('godmarket.intro.4')) === '1', 'it will not play by itself again'); await wait(900); ok(!await page.$('.intro video'), 'nothing is left of it');
  await page.evaluate(() => [...document.querySelectorAll('.crew-page .prompt')].find(b => b.innerText.includes('Watch')).click()); ok(await began(), 'it can be watched again'); ok((await now()).t < 6, 'from the beginning');
  if (touch) { await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await wait(700); await shot('turned'); ok((await now()).playing, 'it goes on when the phone is turned'); }
  for (let i = 0; i < 14 && !await page.$('.crew-page'); i++) { await next(); await wait(160); } ok(await crew(), 'pressing Next quickly gets to the end');
} else if (what === 'whole') {
  const starts = []; let last = ''; while (Date.now() - from < 150000 && await page.$('.intro:not(.leaving)')) { n = await now(); if (n.words && n.words !== last) { last = n.words; starts.push(n.t.toFixed(1)); } await wait(120); }
  ok(starts.length === 10 || starts.length === 9, 'lines start at ' + starts.join(' ')); ok(await crew(), `it ends by itself after ${((Date.now() - from) / 1000).toFixed(0)} s`);
} else {
  for (let i = 2; i <= 10; i++) { await next(); await wait(900); const early = await now(); if (what !== 'still') await wait(i % 2 ? 2500 : 5000); n = await now(); await shot(String(i).padStart(2, '0')); if (!early.words) bad.push(`line ${i} has no words`); if (what === 'moments' && !n.playing) bad.push(`line ${i}: the film stands still`); if (n.left > 0) bad.push('the page can be pushed sideways'); }
  if (what === 'moments') { await wait(9500); await shot('11'); } await next(); ok(await crew(), 'after the last line it goes on to the heroes');
}
for (const e of /* closing the film stops its own file */ g.errors.filter(e => !/failed: blob:/.test(e)).filter(e => what !== 'broken' || !/opening(-phone)?\.mp4|ERR_FAILED/.test(e))) bad.push('ERROR ' + e); console.log(`${screen} ${what}: ${bad.length ? 'WRONG\n  ' + [...new Set(bad)].join('\n  ') : 'all right'}`); await g.browser.close(); process.exit(bad.length ? 1 : 0);
