/** One player's hero is lost to the dark. Can they choose another, on their own screen? Usage: node tools/playtest/lost-hero.mjs [screen] [picture folder] */
import { createMemoryIdentity, createOnlineClient } from '../../src/online/index.ts';
import { generateDeviceToken } from '../../src/online/identity.ts';
import { open, wait, layout } from './browser.mjs';
const [screen = 'phone', dir = '.'] = process.argv.slice(2), port = process.env.ROOM_PORT ?? '8787', token = generateDeviceToken(), mk = t => createOnlineClient({ serverUrl: `http://localhost:${port}`, identity: createMemoryIdentity(t) });
const a = mk(), b = mk(token), until = async (f, what) => { for (let i = 0; i < 400; i++) { if (f()) return; await wait(20); } throw new Error('waited too long: ' + what); };
const { code } = await a.createRoom({ mode: 'remote' }); await a.joinRoom(code, { nickname: 'Ada' }); await b.joinRoom(code, { nickname: 'Bo' }); a.startGame(); const s = () => a.getSnapshot(); await until(() => s().status === 'playing' && b.getSnapshot().status === 'playing', 'start');
const both = async (type, done) => { a.sendMove({ type }); b.sendMove({ type }); await until(done, type); }; await both('setOut', () => s().state.phase === 'dive');
const step = async (c, x) => { const n = c.getSnapshot().seq; c.sendMove(x); await until(() => c.getSnapshot().seq > n, x.type); }, any = l => l[Math.floor(Math.random() * l.length)];
/** Ada fills her bag close to home. Bo fights until he can't stand. */
async function turn(c, k, bold) {
  for (let i = 0; i < 14; i++) {
    const r = c.getSnapshot(), g = r.state, me = g.heroes[k]; if (g.phase === 'dive' && g.crew.some(x => x !== k) && r.lantern && r.lantern.seatId !== r.you.seatId) (r.you.seatId === s().you.seatId ? b : a).freeLantern(), await wait(40); const L = c.getSnapshot().yourActions, f = t => L.find(x => x.type === t && !('gem' in x));
    if (g.phase === 'fight') { const x = f('takeWounds') ?? L[0]; if (!x) return; await step(c, x); continue; } if (g.phase === 'pain') { const x = f('skipPain'); if (!x) return; await step(c, x); continue; } if (g.phase !== 'dive' || me.hp < 1 || !me.actions) return;
    const home = L.find(x => x.type === 'walk' && x.to === 'M'), out = L.filter(x => x.type === 'walk' && x.to !== 'M'); let x = f('fight') ?? f('search'); if (!bold && (me.gems > 2 || me.hp < 3 || (g.round > 4 && me.gems))) { if (me.at === 'M') return; x = home ?? any(out); } x ??= f('dig') ?? any(out.filter(o => bold || !g.awake.includes(o.to))); if (!x) return; await step(c, x);
  }
}
/** On the first morning the sun only gets 1 gem, so the second night is dark all the way to the city. */
for (let night = 1; night < 5 && !s().state.gone.includes('B'); night++) {
  if (night > 1) await both('setOut', () => s().state.phase === 'dive');
  for (let i = 0; i < 90 && !/choose|dawn|end/.test(s().state.phase); i++) { await turn(a, 'R', false); await turn(b, 'B', night > 1 || s().state.round < 4); if (s().state.phase === 'fight' || s().state.phase === 'pain') { await wait(30); continue; } if (s().state.phase !== 'dive') break; const r = s().state.round; await both('endRound', () => s().state.phase !== 'dive' || s().state.round > r); }
  console.log(`night ${night}, round ${s().state.round}:`, s().state.crew.map(k => `${k} ${s().state.heroes[k].hp} health, ${s().state.heroes[k].gems} gems${s().state.heroes[k].lost ? ', lost' : ''}`).join('; ')); if (s().state.phase === 'choose') { for (let x, n = 0; n < (night > 1 ? 4 : 1) && (x = a.getSnapshot().yourActions.find(q => q.type === 'burn')); n++) await step(a, x); await both('finish', () => s().state.phase !== 'choose'); }
  if (s().state.phase === 'end') { console.log('the game ended'); process.exit(2); } await both('nextNight', () => s().state.night === night + 1 && b.getSnapshot().state.night === night + 1);
}
console.log('gone for good:', s().state.gone.join() || 'nobody');
console.log('Bo can now play', b.getSnapshot().you.canPlay.join(), '| lost:', b.getSnapshot().you.lost); b.disconnect(); await wait(300);
const { page, browser, errors, touch } = await open(screen, { settings: { motion: false } }); await page.evaluate((t, c, p) => { localStorage.setItem('godmarket.playerToken', t); localStorage.setItem('godmarket.port', p); localStorage.setItem('godmarket.room', JSON.stringify({ code: c, role: 'player', at: Date.now() })); }, token, code, port); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title');
if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(500); await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Multiplayer/.test(x.dataset.menu ?? x.innerText)).click()); await wait(500); await page.evaluate(() => document.querySelector('[data-key=again]').click()); await page.waitForSelector('.board-game:not(.busy)', { timeout: 15000 }); await wait(700);
const says = () => page.evaluate(() => document.querySelector('.layer:not(.leaving) .bd-panel.open')?.innerText.replace(/\s+/g, ' ') ?? 'no panel'); console.log('on screen:', (await says()).slice(0, 420)); await page.screenshot({ path: `${dir}/lost-1.jpg`, type: 'jpeg', quality: 80 }); console.log(await layout(page));
const chose = await page.evaluate(() => { document.querySelector('.hall-tile:not(.on):not(.gone)')?.click(); const x = [...document.querySelectorAll('.hall-card .bd-act')].find(e => /Play as/.test(e.innerText)); x?.click(); return x?.innerText ?? 'nothing to choose'; }); await wait(2500); await page.screenshot({ path: `${dir}/lost-2.jpg`, type: 'jpeg', quality: 80 });
console.log('chose:', chose.replace(/\s+/g, ' '), '| the crew is now', s().state.crew.join(), '| Bo plays', s().players.find(p => p.nickname === 'Bo').hero, '| errors:', errors); await browser.close(); a.disconnect(); process.exit(errors.length || !s().state.crew.includes('L') ? 1 : 0);
