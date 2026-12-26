/** Plays whole games through the real screens with random choices, to catch crashes and dead ends: node tools/playtest/bot.mjs [seconds] [players] [one|three|both|late] — late starts from saved games near the end of a night */
import { open, wait } from './browser.mjs';
import { MOMENTS } from './moments.mjs';
const [secs = 50, players = 4, mode = 'both'] = process.argv.slice(2).map((x, i) => i < 2 ? +x : x), sizes = ['laptop', 'phone', 'tabletWide', 'phoneWide'], out = { games: 0, won: 0, mornings: 0, endings: {}, nights: {}, presses: 0, stuck: [], covered: new Set(), errors: new Set() };
await Promise.all(Array.from({ length: players }, async (_, n) => {
  const g = await open(sizes[n % 4], { settings: { speed: 'quick', motion: false, music: 0, effects: 0 } }), { page, touch } = g; try {
  touch ? await page.touchscreen.tap(60, 60) : await page.keyboard.press('Enter'); await wait(1000); const pick = t => page.evaluate(t => [...document.querySelectorAll('.item')].find(i => i.innerText.startsWith(t)).click(), t);
  if (mode === 'late') { await page.evaluate(v => localStorage.setItem('godmarket.save', JSON.stringify(v)), MOMENTS[['last', 'dawn', 'choose2', 'foe2', 'dim', 'night2'][n % 6]]); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.title'); await wait(400); touch ? await page.touchscreen.tap(60, 60) : await page.keyboard.press('Enter'); await page.waitForSelector('.item'); await wait(700); await pick('Continue'); await wait(1500); }
  else { await pick('Single'); await wait(500); const long = mode === 'three' || (mode === 'both' && n % 2 === 0); await page.evaluate(i => document.querySelectorAll('.length')[i].click(), long ? 0 : 1); await wait(700); await page.keyboard.press('Escape'); }
  let idle = 0, last = ''; const end = Date.now() + secs * 1000;
  while (Date.now() < end) {
    const r = await page.evaluate(() => {
      const top = [...document.querySelectorAll('.layer:not(.leaving)')].pop(), game = document.querySelector('.game'); if (!game || game.classList.contains('busy')) { game?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return { busy: true }; }
      const night = document.querySelector('.omen-chip > span:last-child')?.textContent; const over = document.querySelector('.end-screen.open'); if (over) { const won = over.classList.contains('won'); [...over.querySelectorAll('.option')][0].click(); return { over: true, won, title: over.querySelector('h2').innerText }; }
      let list = [...top.querySelectorAll('[data-f]')].filter(b => !b.disabled && !b.closest('[inert]') && getComputedStyle(b).visibility !== 'hidden' && !b.matches('.pause,.depth,.spent,.hero')); if (!list.length) return { none: true };
      const home = list.find(b => b.dataset.key === 'up'), gems = document.querySelectorAll('.hero.chosen .bag .gem').length; let b = list[Math.floor(Math.random() * list.length)]; if (home && gems >= 3) b = home; if (b.classList.contains('end') && list.length > 1 && Math.random() < .7) b = list[0]; if (b.dataset.key === 'undo') b = list[0];
      const box = b.getBoundingClientRect(), px = box.x + box.width / 2, py = box.y + box.height / 2, over2 = document.elementFromPoint(px, py), covered = px > 0 && py > 0 && px < innerWidth && py < innerHeight && over2 && !b.contains(over2) && !over2.contains(b) && !b.closest('.pins') ? (b.dataset.key || b.innerText.slice(0, 20)) + ' under ' + over2.className : null;
      b.focus(); b.click(); if (b.classList.contains('pin') && !b.classList.contains('god') && document.documentElement.dataset.device === 'touch') document.querySelector('.card .do')?.click(); return { covered, night, dawn: !!document.querySelector('.dawn.open'), hit: b.dataset.key + ':' + b.innerText.slice(0, 20) };
    });
    if (r.over) { out.games++; if (r.won) out.won++; out.endings[r.title] = (out.endings[r.title] ?? 0) + 1; await wait(900); idle = 0; continue; }
    if (r.dawn) out.mornings++; if (r.night) out.nights[r.night] = (out.nights[r.night] ?? 0) + 1; if (r.covered) out.covered.add(sizes[n % 4] + ': ' + r.covered); if (r.hit) { out.presses++; last = r.hit; idle = 0; } else if (++idle > 160) { out.stuck.push(`${sizes[n % 4]} after "${last}": ${JSON.stringify(r)}`); await page.screenshot({ path: `stuck-${n}.jpg` }); break; }
    await wait(r.busy ? 60 : 40);
  }
  } catch (e) { out.errors.add(sizes[n % 4] + ' STOPPED: ' + e.message.split('\n')[0]); } finally { g.errors.forEach(e => out.errors.add(e)); await g.browser.close().catch(() => {}); }
}));
console.log({ ...out, covered: [...out.covered], errors: [...out.errors] });
