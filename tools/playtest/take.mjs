/** Films one moment: node tools/playtest/take.mjs <folder> <screen> <moment> step step …
 *  steps: a key name (Enter), press:words, wait:ms, shot:name, film:name,count,gap */
import { open, wait, idle } from './browser.mjs'; import { MOMENTS } from './moments.mjs';
const [out, screen, moment, ...steps] = process.argv.slice(2);
const g = await open(screen, { settings: { ...(screen === 'tv' ? { text: 'tv', edge: 5 } : {}) }, save: MOMENTS[moment] ?? null });
const P = g.page, start = () => g.touch ? P.touchscreen.tap(60, 40) : P.keyboard.press('Enter'); await start(); await wait(1300); if (MOMENTS[moment]) { if (g.touch) await P.evaluate(() => document.querySelector('.menu .item, .menu [data-menu]').click()); else await start(); await idle(P).catch(() => {}); await wait(700); }
for (const s of steps) { const [k, v = ''] = s.split(/:(.*)/);
  if (k === 'wait') await wait(+v); else if (k === 'idle') await idle(P).catch(() => {}); else if (k === 'shot') await P.screenshot({ path: `${out}/${v}.jpg`, type: 'jpeg', quality: 82 });
  else if (k === 'film') { const [n, c, gap] = v.split(','); const t = Date.now(); for (let i = 0; i < +c; i++) { await P.screenshot({ path: `${out}/${n}-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70 }); const left = t + (i + 1) * +gap - Date.now(); if (left > 0) await wait(left); } }
  else if (k === 'press') { const ok = await P.evaluate(t => { const b = [...document.querySelectorAll('[data-f]')].filter(e => !e.disabled && !e.closest('[inert]') && e.offsetParent).find(e => ((e.getAttribute('aria-label') ?? '') + e.innerText).toLowerCase().includes(t.toLowerCase())); if (!b) return null; const r = (b.querySelector('.ring') ?? b).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, v); if (ok) await (g.touch ? P.touchscreen.tap(...ok) : P.mouse.click(...ok)); if (!ok) console.log('no button:', v); }
  else await P.keyboard.press(k); }
console.log(screen, moment, g.errors.length ? g.errors : 'no errors'); await g.browser.close();
