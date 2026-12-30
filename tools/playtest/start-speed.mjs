/** How fast the game loads, and how long the first click takes to do something.
 *  node tools/playtest/start-speed.mjs [screen] [seconds after the title, 0,1,3] [how many times slower the computer] [address, or the live game]
 *  It prints which address it measured. */
import puppeteer from 'puppeteer-core';
import { CHROME, SCREENS, wait } from './browser.mjs';
const [screen = 'laptop', offs = '0,1,3', slow = '1', url = process.env.GAME_URL ?? 'https://feedthesun.pages.dev/'] = process.argv.slice(2), [width, height, deviceScaleFactor, touch] = SCREENS[screen];
console.log(url); const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage();
await p.setViewport({ width, height, deviceScaleFactor, isMobile: touch, hasTouch: touch }); if (+slow > 1) await p.emulateCPUThrottling(+slow);
await p.evaluateOnNewDocument(() => { localStorage.setItem('godmarket.intro.4', '1'); localStorage.setItem('godmarket.tutorial', '1'); const o = window.probe = { title: 0, menu: 0, down: 0, late: 0, frozen: [] };
  new PerformanceObserver(l => { for (const e of l.getEntries()) o.frozen.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
  addEventListener('pointerdown', e => { o.down ||= performance.now(); o.late ||= performance.now() - e.timeStamp; }, true);
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => { if (!o.title && document.querySelector('.title .press:not([hidden])')) o.title = performance.now(); if (!o.menu && document.querySelector('.layer.menu')) o.menu = performance.now(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })); });
for (const off of offs.split(',')) {
  await p.goto(url, { waitUntil: 'commit', timeout: 60000 }).catch(() => p.goto(url, { waitUntil: 'domcontentloaded' })); await p.waitForFunction(() => window.probe?.title, { timeout: 60000, polling: 50 }); await wait(+off * 1000);
  const sent = Date.now(); await (touch ? p.touchscreen.tap(width / 2, height / 2) : p.mouse.click(width / 2, height / 2)); const gone = await p.waitForFunction(() => window.probe.menu, { timeout: 15000, polling: 50 }).then(() => true, () => false), took = Date.now() - sent; await wait(4000);
  const o = await p.evaluate(() => window.probe); console.log(`${screen} x${slow}, click ${off}s after the title: title at ${Math.round(o.title)}ms, ${gone ? `menu ${took}ms after the click` : 'NOTHING HAPPENED'}, click waited ${Math.round(o.late)}ms; frozen: ${o.frozen.filter(f => f[1] > 150).map(f => `${f[0]}+${f[1]}`).join(' ') || 'never over 150ms'}`);
}
await b.close();
