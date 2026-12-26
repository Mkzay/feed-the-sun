/** Presses the buttons a hurried player would, and checks the game never acts on the wrong hero or the wrong moment.
 *  GAME_URL=http://localhost:5178/ node tools/playtest/controls.mjs [part of a check's name] */
import { open, wait } from './browser.mjs'; import { MOMENTS } from './moments.mjs';
const only = process.argv[2] ?? '', fails = [], ok = (name, good, saw = '') => { console.log((good ? '  ok    ' : '  FAIL  ') + name + (good ? '' : '   saw: ' + saw)); if (!good) fails.push(name); };
async function start(keep, screen, moment, change = x => x) {
  const g = keep(await open(screen, { settings: { speed: 'normal', music: 0, effects: 0 }, save: change(structuredClone(MOMENTS[moment])) })), p = g.page;
  g.touch ? await p.touchscreen.tap(60, 60) : await p.keyboard.press('Enter'); await p.waitForSelector('.item'); await wait(900);
  await p.evaluate(() => [...document.querySelectorAll('.item')].find(i => i.innerText.startsWith('Continue')).click()); await wait(3500);
  const focus = () => p.evaluate(() => document.activeElement?.innerText?.replace(/\s+/g, ' ').trim() ?? ''), text = q => p.evaluate(q => [...document.querySelectorAll(q)].pop()?.innerText.replace(/\s+/g, ' ').trim() ?? '', q);
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('godmarket.save') ?? 'null')), click = q => p.evaluate(q => { const e = document.querySelector(q); e?.click(); return !!e; }, q), has = q => p.evaluate(q => !!document.querySelector(q), q);
  return { p, focus, text, save, click, has };
}
/** Always closes its browser, even when a check breaks half way. */
async function run(name, f) { if (!name.includes(only)) return; let g; const keep = x => (g = x); try { await f(keep); if (g.errors.length) ok(name + ': no errors', false, g.errors.join(' ')); } catch (e) { ok(name + ' ran to the end', false, e.message); } finally { await g?.browser.close(); } }
await Promise.all([
  run('switching heroes', async keep => { const g = await start(keep, 'small', 'night2'), before = (await g.save()).state.heroes;
    const tap = async q => { const b = await (await g.p.$(q)).boundingBox(); await g.p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(700); };
    await tap('.pin[data-key=down]'); const first = await g.text('.card'); ok('touch: the card offers the way down', /Down to/.test(first), first);
    await tap('.crew > :nth-child(2)'); const card = await g.text('.card'); await g.click('.card .do'); await wait(2500); const now = (await g.save()).state.heroes;
    ok('touch: the first hero never moves on the second hero’s turn', now.R.at === before.R.at, `R ${before.R.at} to ${now.R.at}, card "${card}"`); }),
  run('hurried mornings', async keep => { const g = await start(keep, 'desktop', 'dawn'), t = Date.now(); let omen = 0;
    while (Date.now() - t < 20000 && !omen) { await g.p.keyboard.press('Enter'); await wait(220); if (await g.has('.panel.omen.open')) omen = Date.now(); }
    await g.p.keyboard.press('Enter'); await wait(220); await g.p.keyboard.press('Enter'); await wait(150); ok('keys: the omen stays up for hurried presses', !!omen && await g.has('.panel.omen.open'), omen ? 'it closed' : 'no omen seen'); }),
  run('a new turn', async keep => { const g = await start(keep, 'desktop', 'market2'); for (let i = 0; i < 3; i++) { const f = await g.focus(); ok(`keys: hero ${i + 1} starts on a god, not on Walk past`, f && !/Walk past/.test(f), f || 'nothing'); await g.click('.end[data-key=end]'); await wait(i === 2 ? 4500 : 1500); }
    const f = await g.focus(); ok('keys: the dive does not start on End round', f && !/End round/.test(f), f || 'nothing'); }),
]);
await Promise.all([
  run('choosing', async keep => { const g = await start(keep, 'desktop', 'choose2'); await g.p.focus('.give[data-key^=pay]:not(.done):not([disabled])'); let wrong = '';
    for (let i = 0; i < 8; i++) { const f = await g.p.evaluate(() => { const e = document.activeElement; return { key: e.dataset.key, done: e.classList.contains('done'), t: e.innerText.replace(/\s+/g, ' ') }; }); if (f.key === 'done') break; if (f.done) { wrong = f.t; break; } await g.p.keyboard.press('Enter'); await wait(350); }
    ok('keys: the highlight never lands on something already done', !wrong, wrong); const held = async () => JSON.stringify((await g.save()).state.choosing), before = await held();
    await g.click('[data-key=undo]'); await wait(200); ok('one press on “Take it all back” changes nothing', await held() === before); await g.click('[data-key=undo]'); await wait(300); ok('a second press does it', await held() !== before); }),
  run('coming back', async keep => { const g = await start(keep, 'desktop', 'market2', s => ({ ...s, read: undefined })); ok('an unread omen is shown when you come back', await g.has('.panel.omen.open')); await g.click('.panel.omen .option'); await wait(2500); ok('and it is only shown once', (await g.save()).read === 2 && !(await g.has('.panel.omen.open'))); }),
  run('skipping', async keep => { const g = await start(keep, 'desktop', 'last'); await g.click('[data-key=done]'); await wait(150); await g.click('[data-key=done]'); await wait(1500);
    const hint = await g.p.evaluate(() => [...document.querySelectorAll('.game .prompts .prompt')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.innerText.trim()).join(' ')); ok('the sunrise says Skip', /Skip/.test(hint), hint);
    const t = Date.now(); await g.p.keyboard.press('Enter'); await g.p.waitForFunction(() => !document.querySelector('.morning.show'), { timeout: 8000 }); ok('one press ends the sunrise', Date.now() - t < 1500, `${Date.now() - t} ms`); }),
]);
console.log(fails.length ? `${fails.length} failed` : 'All good.'); process.exit(fails.length ? 1 : 0);
