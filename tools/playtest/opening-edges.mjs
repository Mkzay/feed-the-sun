/** The awkward cases of the opening: skipping it, watching it again, turning the phone in the middle, and a picture that fails to load. */
import { open, wait } from './browser.mjs';
let bad = 0; const ok = (name, yes) => { if (!yes) bad++; console.log(`${yes ? '  ok ' : ' BAD '} ${name}`); };
const line = p => p.evaluate(() => document.querySelector('.intro .story.show')?.textContent ?? ''), start = async (g, seen) => { const { page, touch } = g; touch ? await page.touchscreen.tap(150, 300) : await page.keyboard.press('Enter'); await wait(1000); await page.evaluate(s => { if (!s) localStorage.removeItem('godmarket.intro.3'); [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(b => /Continue|Single/.test(b.dataset.menu ?? b.innerText)).click(); }, seen); };
const said = (p, t = 12000) => p.waitForFunction(() => document.querySelector('.intro .story.show'), { timeout: t }).then(() => true, () => false), crew = p => p.waitForSelector('.crew-page', { timeout: 9000 }).then(() => true, () => false);
const skipping = async () => {
  const g = await open('laptop'), { page } = g; await start(g); ok('the opening starts', await said(page)); await page.keyboard.press('Escape'); ok('Escape skips it', await crew(page)); await wait(2500);
  await page.evaluate(() => [...document.querySelectorAll('.crew-page .prompt')].find(b => b.innerText.includes('Watch')).click()); ok('it can be watched again', await said(page)); ok('from the first line', /buying bread/.test(await line(page))); await wait(1200); await page.screenshot({ path: process.argv[2] + '/again.jpg', type: 'jpeg' });
  for (let i = 0; i < 40 && !await page.$('.crew-page'); i++) { await page.keyboard.press('Enter'); await wait(120); } ok('pressing Next quickly gets through all ten', await crew(page));
  await page.reload({ waitUntil: 'networkidle2' }); await page.waitForSelector('.title'); await start(g, true); await wait(1500); ok('it does not play again by itself', !!await page.$('.crew-page') && !await page.$('.intro')); ok('no errors', !g.errors.length); g.errors.slice(0, 3).forEach(e => console.log(e)); await g.browser.close();
};
const turning = async () => {
  const g = await open('phone'), { page } = g; await start(g); await said(page); await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await wait(1200); ok('turning the phone keeps the line', !!await line(page)); await page.screenshot({ path: process.argv[2] + '/turned.jpg', type: 'jpeg' });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await page.evaluate(() => [...document.querySelectorAll('.intro .prompt')].find(b => b.innerText.includes('Skip')).click()); ok('the Skip button works by touch', await crew(page)); ok('no errors after turning', !g.errors.length); g.errors.slice(0, 3).forEach(e => console.log(e)); await g.browser.close();
};
const missing = async () => {
  const g = await open('tablet'), { page } = g; await page.setRequestInterception(true); page.on('request', r => r.url().includes('opening-03') ? r.abort() : r.continue()); await start(g); ok('a missing picture does not stop it', await said(page)); for (let i = 0; i < 40 && !await page.$('.crew-page'); i++) { await page.touchscreen.tap(200, 180); await wait(150); } ok('and it still reaches the end', await crew(page)); await g.browser.close();
};
await Promise.all([skipping(), turning(), missing()]); console.log(bad ? `${bad} bad` : 'all good');
