/**
 * A remote control for play-testing. Starts one hidden browser and listens for simple commands.
 *   node tools/playtest/play.mjs <port> <screen> [normal|quick|calm] [moment]     (leave it running)
 *   curl "localhost:<port>/see"               words and buttons on screen, and which one is highlighted
 *   curl "localhost:<port>/shot?f=C:/x.jpg"   a picture
 *   curl "localhost:<port>/film?f=C:/x&n=8&gap=120&key=Enter"   n pictures in a row, after an optional key, to judge movement
 *   curl "localhost:<port>/key?k=ArrowDown"   any key: Enter Escape Arrow… q e r i p
 *   curl "localhost:<port>/tap?x=100&y=200"   tap or click a point (in the page's own pixels)
 *   curl "localhost:<port>/press?t=Search"    tap the button whose words contain this
 *   curl "localhost:<port>/pad?b=0"           press a game controller button (0 A/✕, 1 B/○, 2 X/□, 3 Y/△, 4 L1, 5 R1, 9 Options, 12–15 D-pad)
 *   curl "localhost:<port>/wait?ms=2000"      curl "localhost:<port>/errors"      curl "localhost:<port>/quit"
 */
import http from 'node:http';
import { open, wait } from './browser.mjs';
import { MOMENTS } from './moments.mjs';
const [port, screen = 'desktop', speed = 'normal', moment] = process.argv.slice(2);
const { browser, page, errors, touch } = await open(screen, { settings: { speed, ...(screen === 'tv' ? { text: 'tv', edge: 5 } : {}) }, save: moment ? MOMENTS[moment] : null });
await page.evaluateOnNewDocument(() => {}); await page.evaluate(() => { const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = null; navigator.getGamepads = () => [window.__pad]; window.__press = async i => { window.__pad = { id: 'DualSense Wireless Controller 054c', connected: true, axes: [0, 0, 0, 0], buttons: b }; b[i].pressed = true; await new Promise(r => setTimeout(r, 90)); b[i].pressed = false; await new Promise(r => setTimeout(r, 60)); }; });
const see = () => page.evaluate(() => {
  const layer = [...document.querySelectorAll('.layer:not(.leaving)')].pop(); if (!layer) return 'nothing on screen'; const vis = e => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); o *= +s.opacity; if (s.visibility === 'hidden' || s.display === 'none') return false; } return o > .3; };
  const text = []; const walk = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT); let n; while ((n = walk.nextNode())) { const t = n.textContent.trim(); if (t && vis(n.parentElement)) text.push(t); }
  const f = document.activeElement, b = [...layer.querySelectorAll('[data-f],.do,button.prompt')].filter(e => !e.disabled && !e.closest('[inert]') && vis(e)).map(e => { const r = (e.querySelector('.ring') ?? e).getBoundingClientRect(); return `${e === f ? '>> ' : '   '}${(e.getAttribute('aria-label') || e.innerText || e.className).replace(/\s+/g, ' ').trim()}  @${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)}`; });
  return `SCREEN: ${layer.className}${layer.dataset.phase ? ' phase=' + layer.dataset.phase : ''} size=${innerWidth}x${innerHeight}\nTEXT: ${text.join(' | ')}\nBUTTONS (>> is highlighted):\n${b.join('\n')}`;
});
const point = (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), a = Object.fromEntries(u.searchParams); let out = 'ok';
  try {
    switch (u.pathname) {
      case '/see': out = await see(); break; case '/shot': await page.screenshot({ path: a.f, type: 'jpeg', quality: 85 }); break;
      case '/film': if (a.key) void page.keyboard.press(a.key); for (let i = 0; i < +(a.n ?? 6); i++) { await page.screenshot({ path: `${a.f}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 75 }); await wait(+(a.gap ?? 100)); } break;
      case '/key': await page.keyboard.press(a.k); await wait(350); out = await see(); break; case '/tap': await point(+a.x, +a.y); await wait(400); out = await see(); break; case '/pad': await page.evaluate(i => window.__press(i), +a.b); await wait(300); out = await see(); break;
      case '/press': { const p = await page.evaluate(t => { const l = [...document.querySelectorAll('.layer:not(.leaving)')].pop(), b = [...l.querySelectorAll('[data-f],.do,button.prompt')].filter(e => !e.disabled && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden').find(e => ((e.getAttribute('aria-label') ?? '') + ' ' + e.innerText).toLowerCase().includes(t.toLowerCase())); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const c = (b.querySelector('.ring') ?? b).getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; }, a.t); if (p) { await point(...p); await wait(500); out = await see(); } else out = 'no such button\n' + await see(); break; }
      case '/wait': await wait(+(a.ms ?? 1000)); out = await see(); break; case '/errors': out = errors.join('\n') || 'none'; break; case '/quit': r.end('bye'); await browser.close(); process.exit(0); break; default: out = 'unknown command';
    }
  } catch (e) { out = 'failed: ' + e.message; }
  r.setHeader('content-type', 'text/plain; charset=utf-8'); r.end(out + '\n');
}).listen(+port, '127.0.0.1', () => console.log(`ready on ${port} (${screen})`));
