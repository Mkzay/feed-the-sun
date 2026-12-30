/**
 * Drives the real game in a hidden browser, so people and scripts can test any screen size.
 * Needs the dev server running (npm run dev) and Edge or Chrome installed.
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
export const SCREENS = { phone: [390, 844, 3, true], phoneBig: [430, 932, 3, true], phoneTiny: [320, 568, 2, true], phoneWide: [844, 390, 3, true], small: [360, 640, 2, true], tablet: [820, 1180, 2, true], tabletWide: [1180, 820, 2, true], laptop: [1366, 768, 1, false], low: [1098, 602, 1.25, false], square: [957, 922, 1.25, false], muse: [780, 602, 1, false], phoneSe: [375, 667, 2, true], foldOpen: [673, 841, 2.5, true], ipadMini: [744, 1133, 2, true], ipadMiniWide: [1133, 744, 2, true], ipadPro: [1024, 1366, 2, true], ipadProWide: [1366, 1024, 2, true], phoneSmallWide: [667, 375, 2, true], phoneBigWide: [932, 430, 3, true], split: [507, 1024, 2, true], tv4k: [3840, 2160, 1, false], broad: [1520, 770, 1.25, false], desktop: [1600, 900, 1, false], tv: [1920, 1080, 1, false], wide: [2560, 1080, 1, false] };
export const CHROME = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
export async function open(screen = 'desktop', { url = process.env.GAME_URL ?? 'http://localhost:5178/', settings = {}, save = null, userAgent = '', back = false /* true: a reload goes back into the game, as it does for players */ } = {}) {
  const [width, height, deviceScaleFactor, touch] = SCREENS[screen];
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width, height, deviceScaleFactor, isMobile: touch, hasTouch: touch }); if (userAgent) await page.setUserAgent(userAgent);
  const errors = []; page.on('pageerror', e => errors.push(String(e.stack ?? e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('requestfailed', r => errors.push('failed: ' + r.url()));
  if (process.env.FLAT) await page.evaluateOnNewDocument(() => localStorage.setItem('godmarket.flat', '1')); await page.evaluateOnNewDocument((s, v) => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem('godmarket.intro.4', '1'); localStorage.setItem('godmarket.tutorial', '1'); localStorage.setItem('godmarket.settings', JSON.stringify(s)); if (v) localStorage.setItem('godmarket.save', JSON.stringify(v)); } }, settings, save);
  if (!back) await page.evaluateOnNewDocument(() => { try { sessionStorage.removeItem('godmarket.here'); } catch {} });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 }); await page.waitForSelector('.title', { timeout: 60000 }); /* a hot computer can be very slow */
  return { browser, page, errors, touch };
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const idle = page => page.waitForFunction(() => { const g = document.querySelector('.game'); return g && !g.classList.contains('busy') && !document.querySelector('.pins.hide:not(.x)') || document.querySelector('.panel.open'); }, { timeout: 25000 });
/** Everything a player can press right now. */
export const buttons = page => page.evaluate(() => { const top = [...document.querySelectorAll('.layer:not(.leaving)')].pop(); return [...top.querySelectorAll('[data-f]')].filter(b => !b.disabled && !b.closest('[inert]') && b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => ({ key: b.dataset.key ?? '', cls: b.className, text: (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim() })); });
/** Things that would look broken: text cut off, controls off screen or on top of each other, tiny touch targets. */
export const layout = page => page.evaluate(() => {
  const out = [], W = innerWidth, H = innerHeight, top = [...document.querySelectorAll('.layer:not(.leaving)')].pop(), seen = e => { const s = getComputedStyle(e); let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) o *= +getComputedStyle(n).opacity; return s.visibility !== 'hidden' && o > .2 && e.offsetParent; }, label = e => (e.className?.baseVal ?? e.className) + ' “' + (e.innerText ?? '').slice(0, 28).replace(/\s+/g, ' ') + '”';
  for (const e of top.querySelectorAll('b,small,p,h1,h2,h3,h4,button,span,li,em')) { if (!seen(e) || e.closest('.bd-map')) continue; const r = e.getBoundingClientRect(); if (!r.width || e.closest('.ph-rest,.ph-stalls,.thumbs,.scroll,.chapter,.tabs,.panel-body,.words,.tokens,.pins') ) { if (!e.closest('.pins')) continue; } if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) out.push('off screen: ' + label(e)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && e.clientWidth && getComputedStyle(e).overflow === 'hidden') out.push('cut off: ' + label(e)); }
  /* a map that has quietly scrolled leaves every sign beside its place */ for (const e of top.querySelectorAll('.bd-map')) if (e.scrollLeft || e.scrollTop) out.push(`the map has slid by ${e.scrollLeft}, ${e.scrollTop}`); if (top.scrollLeft) out.push(`the page has slid by ${top.scrollLeft}`);
  const b = [...top.querySelectorAll('[data-f],.do')].filter(e => seen(e) && !e.closest('[inert], .bd-map')).map(e => [e, (e.querySelector('.ring') ?? e).getBoundingClientRect()]);
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const [p, r] = b[i], [q, s] = b[j]; if (p.contains(q) || q.contains(p) || p.closest('.scroll,.chapter') || [p, q].some(e => getComputedStyle(e).position === 'sticky' || getComputedStyle(e.parentElement).position === 'sticky')) continue; const x = Math.min(r.right, s.right) - Math.max(r.left, s.left), y = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if (x > 6 && y > 6) out.push(`overlap: ${label(p)} / ${label(q)}`); }
  if (matchMedia('(pointer:coarse)').matches) for (const [e, r] of b) if (Math.min(r.width, r.height) < 40 && !e.classList.contains('pin')) out.push(`small target ${Math.round(r.width)}x${Math.round(r.height)}: ${label(e)}`);
  return [...new Set(out)];
});
