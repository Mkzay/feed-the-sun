/** The opening in a shared game, and the first lessons after it, on real screens.
 *  Usage: node tools/playtest/opening-together.mjs <folder for pictures> <big screen, or none> <player screens, like phone,laptop>
 *  WATCH=1: nobody skips it, so it has to end by itself.
 *  Needs the game (GAME_URL) and the server (ROOM_PORT) running. The first player has never seen the opening; the others have, unless NEW=all. */
import puppeteer from 'puppeteer-core';
import { CHROME, SCREENS, layout, wait } from './browser.mjs';
const [shots, big = 'tv', players = 'phone'] = process.argv.slice(2), url = process.env.GAME_URL ?? 'http://localhost:5178/', port = process.env.ROOM_PORT ?? '8787', NAMES = ['Ada', 'Bo', 'Cleo'], errors = [], bad = [];
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'BAD ', what); if (!ok) bad.push(what); };
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
async function person(name, screen, at, fresh) {
  const [width, height, sharp, touch] = SCREENS[screen], deviceScaleFactor = Math.min(sharp, 2), page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width, height, deviceScaleFactor, isMobile: touch, hasTouch: touch }); page.on('pageerror', e => errors.push(`${name}: ${e.stack ?? e}`));
  await page.evaluateOnNewDocument((n, p, f) => { localStorage.setItem('godmarket.tutorial', '1'); if (!f) localStorage.setItem('godmarket.intro.3', '1'); localStorage.setItem('godmarket.port', p); localStorage.setItem('godmarket.name', JSON.stringify(n)); localStorage.setItem('godmarket.settings', JSON.stringify({ speed: 'quick', motion: false })); }, name, port, fresh);
  await page.goto(at, { waitUntil: 'load' }); await page.waitForSelector('.title', { timeout: 30000 }); if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); return { name, screen, page };
}
const press = (p, sel) => p.page.evaluate(s => { const e = [...document.querySelectorAll('.layer:not(.leaving) ' + s)].pop(); if (!e || e.disabled) return false; e.focus(); e.click(); return true; }, sel);
const has = (p, sel) => p.page.evaluate(s => !!document.querySelector('.layer:not(.leaving)' + s), sel), till = (p, sel, ms = 20000) => p.page.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
const line = p => p.page.evaluate(() => { const e = [...document.querySelectorAll('.board-game:not(.leaving) .bd-hint.on')].pop(); return e ? `${e.classList.contains('lesson') ? 'lesson' : e.classList.contains('todo') ? 'line' : 'tip'}: ${e.innerText.replace(/\s+/g, ' ')}` : 'nothing'; });
const photo = async (p, name) => { for (const f of await layout(p.page)) if (!/prompt/.test(f)) console.log('     layout', p.name, name, f); await p.page.screenshot({ path: `${shots}/${p.name}-${name}.jpg`, type: 'jpeg', quality: 78 }); };
try {
  const table = big !== 'none', list = players.split(','), host = await person(table ? 'TV' : NAMES[0], table ? big : list[0], url, true);
  await host.page.waitForSelector('.menu', { timeout: 9000 }); await wait(400); await host.page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(b => /Multiplayer/.test(b.dataset.menu ?? b.innerText)).click()); await till(host, '.together-pick'); await wait(300); await press(host, `.together-pick[data-key=${table ? 'table' : 'remote'}]`); await till(host, '.lobby-page');
  const code = await host.page.evaluate(() => document.querySelector('.lobby-code > b').innerText.replace(/\s/g, '')), crew = table ? [] : [host];
  for (let i = crew.length; i < list.length; i++) { const p = await person(NAMES[i], list[i], `${url}?join=${code}`, i === 0 || process.env.NEW === 'all'); await till(p, '.lobby-page'); crew.push(p); }
  await wait(600); if (crew.length < 2) throw Error('two players are needed'); await press(crew[0], '[data-key=start]');
  if (table) {
    if (process.env.WATCH) { const from = Date.now(); check(await till(host, '.board-game', 150000), `the opening ends by itself on the big screen, after ${Math.round((Date.now() - from) / 1000)} seconds`); for (const p of crew) check(await till(p, '.board-game', 5000) && !await has(p, '.look-up'), `${p.name} is in the Market`); throw 0; }
    check(await till(host, '.intro'), 'the big screen plays the opening'); for (const p of crew) check(await till(p, '.look-up'), `${p.name} is told to look up`); await wait(2500); await photo(host, 'film'); await photo(crew[0], 'look-up');
    await press(crew[1], '[data-key=skip-film]'); check(await till(crew[1], '.board-game'), `${crew[1].name} skipped it and is in the Market`); await wait(2500); check(await has(host, '.intro'), 'and the big screen still plays it'); console.log('    ', crew[1].name, '|', await line(crew[1])); await press(crew[1], '.bd-end'); await wait(1200); check(/to finish the story/.test(await line(crew[1])), `${crew[1].name} is ready, and reads: ${await line(crew[1])}`); await photo(crew[1], 'market-waiting');
    await press(crew[0], '[data-key=skip-film]'); check(await till(host, '.board-game'), 'when everybody has skipped it, the big screen stops');
  } else {
    for (const p of crew) check(await till(p, '.intro'), `${p.name} sees the opening`); await wait(1500); await photo(crew[0], 'film'); await crew[1].page.keyboard.press('Escape'); check(await till(crew[1], '.board-game'), `${crew[1].name} skipped it and is in the Market`); await wait(2000);
    check(await has(crew[0], '.intro'), `${crew[0].name} still watches`); console.log('    ', crew[1].name, '|', await line(crew[1])); await press(crew[1], '.bd-end'); await wait(1200); check(/to finish the story/.test(await line(crew[1])), `${crew[1].name} is ready, and reads: ${await line(crew[1])}`); await photo(crew[1], 'market-waiting'); await crew[0].page.evaluate(() => [...document.querySelectorAll('.intro .prompt')].pop().click()); check(await till(crew[0], '.board-game'), `${crew[0].name} arrives too`);
  }
  await wait(3000); const all = table ? [host, ...crew] : crew; for (const p of all) { console.log('    ', p.name, '|', await line(p)); await photo(p, 'market'); }
  await press(crew[0], '.bd-end'); await wait(500); for (const p of crew) await p.page.waitForFunction(() => document.querySelector('.board-game[data-phase=dive]:not(.busy)'), { timeout: 20000 }).catch(() => bad.push(`${p.name} never set out`)); await wait(1500);
  const night = Date.now(), seen = {}; for (let i = 0; i < 26 && Date.now() - night < 30000; i++) { for (const p of all) { const l = await line(p); if (seen[p.name] !== l) { console.log('    ', p.name, '|', l); seen[p.name] = l; } if ([0, 5].includes(i)) await photo(p, 'night-' + i); }
    for (const p of crew) await p.page.evaluate(n => { const b = [...document.querySelectorAll('.board-game:not(.leaving)')].pop(); if (!b || b.classList.contains('busy')) return; const panel = b.querySelector('.bd-panel.open [data-f]'); if (panel) return panel.click(); const a = [...b.querySelectorAll('.bd-acts [data-f]')], go = a.find(e => /^(fight|search|walk)$/.test(e.dataset.key)); if (go) return go.click(); const near = [...b.querySelectorAll('.bd-pin.near:not(.here, .market, .gate)')].filter(e => !e.hidden); if (near.length) { near[n % near.length].focus(); near[n % near.length].click(); } }, i); await wait(700); }
} catch (e) { if (e) { bad.push(String(e)); console.log(e); } }
console.log(bad.length ? `${bad.length} wrong` : 'all right', errors.slice(0, 4).join('\n')); await browser.close(); process.exit(bad.length || errors.length ? 1 : 0);
