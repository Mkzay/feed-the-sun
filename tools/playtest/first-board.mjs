/** How long a player waits for the map when they press Tutorial right after the first screen, before the background work is done.
 *  node tools/playtest/first-board.mjs [screen] [address] */
import { open, wait } from './browser.mjs';
const [screen = 'desktop', url = process.env.GAME_URL ?? 'http://localhost:4178/'] = process.argv.slice(2), { page, browser, errors, touch } = await open(screen, { url });
await page.evaluate(() => { window.slow = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 150) window.slow.push(`${Math.round(e.startTime)}+${Math.round(e.duration)}`); }).observe({ type: 'longtask', buffered: true }); });
await page.waitForSelector('.title .press:not([hidden])', { timeout: 60000 }); const title = await page.evaluate(() => performance.now()); if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(300);
await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu], .layer button')].find(b => /^Tutorial/.test(b.innerText)).click()); const t = Date.now();
await page.waitForSelector('.board-game', { timeout: 60000 }); await wait(900); /* the word only shows after 400 ms */ await page.waitForFunction(() => !/unfolding/i.test(document.querySelector('.bd-says.on')?.innerText ?? ''), { timeout: 60000, polling: 50 }); const ready = Date.now() - t;
console.log(`${screen}: first screen at ${Math.round(title)} ms, the map ${ready} ms after pressing Tutorial; frozen: ${(await page.evaluate(() => window.slow)).join(' ') || 'never over 150 ms'}`, errors.length ? errors : ''); await browser.close();
