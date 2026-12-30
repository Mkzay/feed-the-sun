/** Plays Ring 2 through the real screens: the practice player chooses, and this presses the buttons a person would press.
 *  Usage: node tools/playtest/ward-bot.mjs [screen,screen] [crew] [seed] [seconds]. SHOTS=folder keeps one picture of each kind of moment. */
import { open, wait, layout } from './browser.mjs';
import { wardPlan, wardStart } from '../../tests/ward-plan.ts';
import { quest } from '../../src/engine/board.ts';
const [screens = 'laptop', crew = 'RB', seed = '5', seconds = '80'] = process.argv.slice(2); let bad = 0;
await Promise.all(screens.split(',').map(async (screen, n) => {
  const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: false } }), start = wardStart(+seed + n, crew.split('')), faults = new Map(), shots = new Set(), pressed = {}, missing = {}; let stuck = 0, last = '', same = 0, moves = 0;
  await page.evaluate(s => localStorage.setItem('godmarket.board', JSON.stringify(s)), start); if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(500);
  await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Continue/.test(x.dataset.menu ?? x.innerText)).click()); await page.waitForSelector('.board-game'); const until = Date.now() + seconds * 1000;
  const snap = async name => { if (process.env.SHOTS && !shots.has(name) && shots.size < 40) { shots.add(name); await page.screenshot({ path: `${process.env.SHOTS}/play-${screen}-${name}.jpg`, type: 'jpeg', quality: 80 }); } };
  const reasons = {}, why = w => { reasons[w] = (reasons[w] ?? 0) + 1; };
  const press = (key, focusOnly = false) => page.evaluate((key, focusOnly) => { const e = [...document.querySelectorAll(`.board-game:not(.leaving) [data-key="${key}"]`)].find(x => !x.disabled && x.getClientRects().length); if (!e) return false; e.focus(); if (!focusOnly) e.click(); return true; }, key, focusOnly);
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('godmarket.board') ?? 'null'));
  while (Date.now() < until) {
    if (!await page.waitForFunction(() => { const b = document.querySelector('.board-game:not(.leaving)'); return b && !b.classList.contains('busy'); }, { timeout: 45000 }).then(() => true, () => false)) { stuck++; await snap('stuck'); break; }
    /* a card on top is read first */ const card = await page.evaluate(() => { const p = document.querySelector('.board-game:not(.leaving) .bd-panel.open, .board-game:not(.leaving) .bd-over.open, .board-game:not(.leaving) .bd-clue'); if (!p || !p.getClientRects().length) return null; const b = [...p.querySelectorAll('button')].filter(x => !x.disabled); return { title: p.querySelector('h2')?.innerText ?? '', keys: b.map(x => x.dataset.key) }; });
    const s = await state(); if (!s || s.phase === 'end' || s.ward?.opened) { await wait(1500); await snap('gate-open'); break; }
    const at = JSON.stringify(s) + JSON.stringify(card); same = at === last ? same + 1 : 0; last = at; if (same > 8) { stuck++; console.log(screen, 'nothing moves:', s.phase, JSON.stringify(card), JSON.stringify(wardPlan(s))); await snap('stuck'); break; }
    if (moves++ % 6 === 0) for (const f of await layout(page)) if (!faults.has(f)) faults.set(f, `${s.phase}, round ${s.round}`);
    if (card && s.phase === 'dive') { await snap('card-' + card.title.toLowerCase().replace(/[^a-z]+/g, '-').slice(0, 30)); const key = card.keys.find(k => k === 'read') ?? card.keys.find(k => /^(close|back|go|on)$/.test(k ?? '')) ?? card.keys.at(-1); await press(key); await wait(250); continue; }
    if (card?.keys.includes('from-far')) { await snap('where'); await press(wardPlan(s).far ? 'from-far' : 'from-city'); await wait(400); continue; }
    const a = wardPlan(s); let ok = false; await snap(`${s.phase}-${quest(s)}`);
    if ('hero' in a && s.phase === 'dive') await press('hero-' + a.hero).then(() => wait(120));
    if (a.type === 'walk') { ok = await press(a.to, true); if (!ok) { /* the place is on another ring's map */ await press('ring-' + (a.to === 'M' ? 1 : a.to[0])); await wait(900); ok = await press(a.to, true); } if (!ok) why('no pin ' + a.to); for (let i = 0; i < 8 && ok; i++) { await wait(150); if (await press('walk') || await press('home')) break; if (i === 7) { ok = false; why('no walk to ' + a.to + ' from ' + s.heroes[a.hero].at + ': ' + await page.evaluate(() => [...document.querySelectorAll('.bd-acts [data-f]')].map(e => e.dataset.key).join(',') + ' | focus ' + document.activeElement?.dataset.key)); } } }
    else if (a.type === 'endRound') { /* a round ends by itself when nobody has anything left to do */ for (const k of s.crew) { await press('hero-' + k); await wait(150); ok = await press('wait') || ok; await wait(150); } ok ||= await press('end'); } else if (a.type === 'fight' && 'gem' in a) ok = await press('harder'); else if (a.type === 'nextNight') ok = await press('night');
    else ok = await press(a.type) || await press(a.type + '-' + (a.hero ?? '')) || await press(a.type === 'dismantle' ? 'clear' : a.type === 'wait' ? 'wait' : a.type);
    if (!ok) { missing[a.type] = (missing[a.type] ?? 0) + 1; ok = await page.evaluate(i => { const b = document.querySelector('.board-game:not(.leaving)'), live = [...b.querySelectorAll('.bd-over [data-f], .bd-panel [data-f], .bd-morning [data-f], .bd-acts [data-f], .bd-end, [data-key=out]')].filter(e => !e.disabled && e.getClientRects().length && e.dataset.key !== 'pause'); if (!live.length) return false; const e = live.find(x => /setOut|out|next|end|finish|burn|pay|skip/.test(x.dataset.key ?? '')) ?? live[i % live.length]; e.focus(); e.click(); return true; }, moves); }
    pressed[a.type] = (pressed[a.type] ?? 0) + 1; await wait(120);
  }
  const s = await state(); await browser.close(); bad += stuck + errors.length + faults.size;
  console.log(`${screen}: night ${s?.night}, round ${s?.round}, ${s ? quest(s) : ''}, known ${s?.ward?.known.length}, met ${s?.ward?.met}, landed ${s?.ward?.landed}, ${moves} moves, ${stuck} stuck, ${errors.length} errors${errors.length ? ' ' + errors[0].slice(0, 400) : ''}\n  pressed ${JSON.stringify(pressed)}\n  no such button ${JSON.stringify(missing)} ${JSON.stringify(reasons).slice(0, 700)}`); for (const [f, where] of faults) console.log('  ', f, '|', where);
}));
process.exit(bad ? 1 : 0);
