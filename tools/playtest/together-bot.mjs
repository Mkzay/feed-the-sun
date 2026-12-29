/** Friends playing one shared game through the real screens, pressing only what a person could press.
 *  Usage: node tools/playtest/together-bot.mjs [player screens, like phone,phone] [big screen, like tv, or none] [nights]
 *  Needs the game (GAME_URL) and the server (ROOM_PORT) running. DROP=1 also closes one player's page for a while. SHOTS=folder keeps pictures. */
import puppeteer from 'puppeteer-core';
import { CHROME, SCREENS, layout, wait } from './browser.mjs';
const [players = 'phone,phone', big = 'tv', nights = '2'] = process.argv.slice(2), url = process.env.GAME_URL ?? 'http://localhost:5178/', port = process.env.ROOM_PORT ?? '8787', shots = process.env.SHOTS, NAMES = ['Ada', 'Bo', 'Cleo', 'Dev', 'Esi', 'Finn', 'Gia', 'Hal', 'Ivo'];
const errors = [], faults = new Map(), done = {}, seenShots = new Set(); let stuck = 0;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
async function person(name, screen, at = url) {
  const [width, height, deviceScaleFactor, touch] = SCREENS[screen], box = await browser.createBrowserContext(), page = await box.newPage(); await page.setViewport({ width, height, deviceScaleFactor, isMobile: touch, hasTouch: touch });
  page.on('pageerror', e => errors.push(`${name}: ${e.stack ?? e}`)); page.on('console', m => { if (m.type() === 'error' && !/WebSocket|status of 404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.evaluateOnNewDocument((n, p) => { localStorage.setItem('godmarket.intro.3', '1'); localStorage.setItem('godmarket.tutorial', '1'); localStorage.setItem('godmarket.port', p); if (n) localStorage.setItem('godmarket.name', JSON.stringify(n)); localStorage.setItem('godmarket.settings', JSON.stringify({ speed: 'quick', motion: false })); }, name === 'big' ? '' : name, port);
  const p = { name, screen, page, touch, box }; await begin(p, at); return p;
}
async function begin(p, at) { await p.page.goto(at, { waitUntil: 'load' }); await p.page.waitForSelector('.title', { timeout: 30000 }); if (p.touch) await p.page.touchscreen.tap(150, 300); else await p.page.keyboard.press('Enter'); await p.page.waitForSelector('.menu', { timeout: 8000 }); await wait(500); }
const press = (p, sel) => p.page.evaluate(s => { const e = [...document.querySelectorAll('.layer:not(.leaving) ' + s)].pop(); if (!e || e.disabled) return false; e.focus(); e.click(); return true; }, sel);
const text = (p, sel) => p.page.evaluate(s => document.querySelector('.layer:not(.leaving) ' + s)?.innerText ?? '', sel);
async function photo(p, name) { for (const f of await layout(p.page)) { const k = `${p.screen}: ${f}`; if (!faults.has(k)) faults.set(k, name); } if (shots && !seenShots.has(p.name + name)) { seenShots.add(p.name + name); await p.page.screenshot({ path: `${shots}/${p.name}-${name}.jpg`, type: 'jpeg', quality: 80 }); } }
async function menu(p, key) { await p.page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(b => /Multiplayer/.test(b.dataset.menu ?? b.innerText)).click()); await p.page.waitForSelector('.together-pick'); await wait(300); if (key) await press(p, `.together-pick[data-key=${key}]`); }

// everyone gathers
const list = players.split(','), host = await person(big === 'none' ? NAMES[0] : 'big', big === 'none' ? list[0] : big); await menu(host); await photo(host, 'start'); await press(host, `.together-pick[data-key=${big === 'none' ? 'remote' : 'table'}]`); await host.page.waitForSelector('.lobby-page', { timeout: 10000 });
const code = (await text(host, '.lobby-code > b')).replace(/\s/g, ''), crew = big === 'none' ? [host] : []; await wait(400); await photo(host, 'lobby-empty');
for (let i = crew.length; i < list.length; i++) {
  if (i === 1) { const p = await person(NAMES[i], list[i]); await menu(p, 'join'); await p.page.waitForSelector('.code-page'); for (const c of code) await press(p, `.code-key[data-key=k${c}]`); await photo(p, 'code'); await press(p, '[data-key=play]'); crew.push(p); }
  else crew.push(await person(NAMES[i], list[i], `${url}?join=${code}`)); await crew.at(-1).page.waitForSelector('.lobby-page', { timeout: 10000 });
}
/* HEROES=PWU chooses who plays whom */ for (const [i, k] of [...(process.env.HEROES ?? '')].entries()) if (crew[i]) { await crew[i].page.evaluate(k => document.querySelector(`.lobby-hero[data-key=pick-${k}]`)?.click(), k); await wait(400); } await wait(500); const all = big === 'none' ? crew : [host, ...crew]; for (const p of all) await photo(p, 'lobby'); console.log('gathered in', code, '|', (await text(crew.at(-1), '.lobby-heroes')).replace(/\n+/g, ' '));
if (!await press(crew[0], '[data-key=start]')) { console.log('the first player could not start'); stuck++; } for (const p of all) await p.page.waitForSelector('.board-game', { timeout: 15000 });

/** One look at one screen: what a person there would press next. */
const choose = (p, i, n) => p.page.evaluate((i, n) => {
  const b = [...document.querySelectorAll('.board-game:not(.leaving)')].pop(); if (!b || b.classList.contains('busy') || !b.dataset.phase || b.inert) return 'wait'; const live = s => [...b.querySelectorAll(s)].filter(e => e.offsetParent && !e.disabled && !e.closest('[inert]')), any = l => l[(i * 7 + 3 + n) % l.length], phase = b.dataset.phase, go = e => { if (!e) return 'wait'; e.scrollIntoView({ block: 'nearest' }); e.focus(); e.click(); return e.dataset.key ?? e.className; }, end = live('.bd-end')[0], ready = !!end && /You’re ready/.test(end.innerText), panel = b.querySelector('.bd-panel.open');
  if (phase === 'end') return 'over'; if (b.querySelector('.bd-omen')) return go(live('.bd-omen [data-f]')[0]);
  if (b.querySelector('.bd-bared')) return go(live('.bd-bared [data-key=bared]')[0]);
  if (b.querySelector('.bd-secrets')) { const l = live('.bd-secrets [data-f]'), k = s => l.find(e => e.dataset.key === s && e.getAttribute('aria-pressed') !== 'true'); return go((k('deal-yes') && (i + n) % 4 === 0 ? k('deal-no') : k('deal-yes')) ?? (i % 3 ? k('keep-2') : null) ?? k('pocket-debt') ?? k('pocket-pile') ?? k('back')); }
  const eye = live('.bd-secret-tag')[0]; if (eye && (eye.classList.contains('new') || i % 41 === n)) return go(eye);
  if (b.querySelector('.bd-hall')) return go(any(live('.hall-card .bd-act:not(.shard)').filter(e => /Play as/.test(e.innerText))) ?? (Math.random() < .7 ? any(live('.hall-tile:not(.on):not(.gone)')) : null) ?? live('.bd-hall [data-key=back]')[0]);
  if (phase === 'bargain') { if (b.querySelector('.bd-shrine')) return go(any(live('.bd-shrine [data-f]'))); const god = live('.bd-pin.stall.god:not(.sold, .shut)'); if (i % 3 === 1 && god.length && !ready) return go(any(god)); return ready ? 'wait' : go(end); }
  if (panel) { const l = live('.bd-panel [data-f]'); if (b.querySelector('.bd-trade')) return go(any(l)); if (phase === 'choose') return l.some(e => e.getAttribute('aria-pressed') === 'true') ? 'wait' : go(any(l.filter(e => /^plan:/.test(e.dataset.key)))); const last = l.find(e => /^night$/.test(e.dataset.key)); if (last) return /take it back/.test(panel.innerText) ? 'wait' : go(any(l.filter(e => /^rise-/.test(e.dataset.key))) ?? last); return go(l.find(e => /^(goAnyway|stop|sharedBreath)$/.test(e.dataset.key)) ?? any(l.filter(e => e.dataset.key !== 'back')) ?? l[0]); }
  const acts = live('.bd-acts [data-f]'), stay = acts.find(e => e.dataset.key === 'wait'), take = acts.find(e => /^take-[A-Z]$/.test(e.dataset.key)); const near = live('.bd-pin.near:not(.here)'), mine = acts.some(e => !/^take-/.test(e.dataset.key)) || near.length;
  if (/No actions left|staying here|plays the/.test(b.querySelector('.bd-now')?.innerText ?? '')) return take && i % 5 === 0 ? go(take) : 'wait'; if (take && !mine) return go(take);
  const round = +(b.dataset.round ?? 0), home = near.find(e => e.matches('.market')); if (home && b.classList.contains('rich')) return go(home); const job = acts.find(e => (/^trade/.test(e.dataset.key) ? i % 12 === 0 : /search|fight|forgetMe|kindness|lift|light|pick|deliver|^(take|open|person|talk|call|guard)/.test(e.dataset.key)) && !/^take-/.test(e.dataset.key) && !/Bag full/.test(e.innerText)); if (job && i % 6) return go(job);
  if (near.length && i % 13) return go(any(near)); return go(stay);
}, i, n);
const stateOf = p => p.page.evaluate(() => { const b = [...document.querySelectorAll('.board-game:not(.leaving)')].pop(); return b ? `${b.dataset.phase} | ${(b.querySelector('.bd-top')?.innerText ?? '').replace(/\s+/g, ' ')} | ${(b.querySelector('.bd-now')?.innerText ?? '').replace(/\s+/g, ' ')} | ${[...b.querySelectorAll('.bd-hero')].map(e => e.innerText.replace(/\s+/g, ' ')).join('; ')} | ${b.querySelector('.bd-panel.open h2')?.innerText ?? ''}` : 'none'; });

let last = '', lastAt = Date.now(), night = 1, phase = '', dropped = null, i = 0, over = false;
for (; i < 6000 && !over && !stuck; i++) {
  for (const [n, p] of crew.entries()) { if (p === dropped) continue; const did = await choose(p, i, n); if (did === 'over') over = true; else if (did !== 'wait') { const k = did.replace(/[\d:].*$/, ''); done[k] = (done[k] ?? 0) + 1; } }
  await wait(60); const now = await stateOf(crew[0]), ph = now.split(' |')[0]; if (now !== last) { last = now; lastAt = Date.now(); } else if (Date.now() - lastAt > 75000) { stuck++; console.log('stuck:'); for (const p of all) { console.log('  ', p.name, await stateOf(p)); await p.page.screenshot({ path: `${shots ?? '.'}/stuck-${p.name}.jpg`, type: 'jpeg' }); } }
  if (ph === 'bargain' && phase && phase !== 'bargain') { night++; if (night > +nights) break; } phase = ph;
  if (i % 12 === 3) for (const p of all) if (p !== dropped) { const what = await p.page.evaluate(() => { const b = [...document.querySelectorAll('.board-game:not(.leaving)')].pop(); if (!b || b.classList.contains('busy')) return ''; const c = b.querySelector('.bd-panel.open')?.className.match(/bd-(?!panel)\w+/)?.[0] ?? ''; return b.dataset.phase + (c ? '-' + c : /action|staying/i.test(b.querySelector('.bd-now')?.innerText ?? '') ? '-mine' : '-watching'); }); if (what) await photo(p, what); }
  if (process.env.DROP && i === 60 && crew.length > 1) { dropped = crew[1]; await dropped.page.goto(url + 'logo.svg'); console.log('the second player closes the page'); }
  if (dropped && i === 260) { const p = dropped; await begin(p, url); await menu(p); await photo(p, 'come-back'); if (!await press(p, '.together-pick[data-key=again]')) { stuck++; console.log('no way back in'); } await p.page.waitForSelector('.board-game', { timeout: 15000 }); dropped = null; console.log('and comes back:', await stateOf(p)); }
  if (process.env.LOG && i % 80 === 0) console.log(i, now); if (dropped && i === 180) { const now_ = await crew[0].page.evaluate(() => [...document.querySelectorAll('.bd-hero')].map(e => e.innerText.replace(/\s+/g, ' ')).join('; ')); console.log('while they are away:', now_); await photo(crew[0], 'friend-away'); }
}
for (const p of all) await photo(p, 'end'); console.log(`${list.length} players${big === 'none' ? '' : ' and a big screen'}: ${night - 1} nights${over ? ', and the game ended' : ''}, ${i} looks, ${stuck} stuck, ${errors.length} errors, ${JSON.stringify(done)}`); for (const e of errors.slice(0, 5)) console.log('  ', e.slice(0, 500)); for (const [f, w] of [...faults].slice(0, 25)) console.log(`   ${w}: ${f}`);
await browser.close(); process.exit(stuck || errors.length ? 1 : 0);
