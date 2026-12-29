/** Is every single press answered? Two friends in one game, a slow server, real mouse and finger presses: while a message is up, while a friend moves, and in the middle of a redraw.
 *  Usage: node tools/playtest/press.mjs [screen of the first player] [screen of the friend] */
import { play } from '../../src/engine/board.ts';
import { serve, enter } from './scene.mjs';
import { applyRoomMove } from '../../server/src/room-logic.ts';
import { wait } from './browser.mjs';
const [one = 'muse', two = 'phone'] = process.argv.slice(2);
const game = await serve(s => { s = play(s, { type: 'setOut' }).state; s.snares = {}; s.trod = []; s.shut = []; s.awake = []; s.chapter.finds.hid = {}; s.crew.forEach((k, i) => Object.assign(s.heroes[k], { at: i ? '1:14' : '1:4', gems: 3, actions: 5, hp: 6 })); return s; }, 2);
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'yes ' : 'NO  ', t); };
const [a, b] = await Promise.all([enter(one, game.tokens[0]), enter(two, game.tokens[1])]), me = game.room.players[0].hero, pal = game.room.players[1], H = () => game.room.state.heroes[me];
const box = (p, sel) => p.page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.offsetParent && !x.disabled); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const press = async (p, sel) => { const at = await box(p, sel); if (!at) return false; if (p.touch) await p.page.touchscreen.tap(...at); else await p.page.mouse.click(...at); return true; };
const quiet = async p => { await p.page.waitForFunction(() => !document.querySelector('.board-game.busy') && !document.querySelector('.wanted'), { timeout: 20000 }).catch(() => say(false, 'the screen came to rest')); await wait(250); };
const until = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await wait(60); } return false; };
const friend = () => { const s = game.room.state; for (const k of s.crew) s.heroes[k].actions = Math.max(4, s.heroes[k].actions); const at = s.heroes[pal.hero].at, to = at === '1:14' ? '1:13' : '1:14'; const r = applyRoomMove(game.room, { playerId: pal.playerId, action: { type: 'walk', hero: pal.hero, to }, expectedSeq: game.room.seq }); if (r?.ok === false) console.log('friend:', r.message); game.push(r.happened); };
await quiet(a);
let n = H().actions; say(await press(a, '.bd-acts [data-key=search]') && await a.page.evaluate(() => !!document.querySelector('.wanted, .busy')), 'the button shows at once that it was pressed'); say(await until(() => H().actions < n), 'one press on Search searches');
await wait(500); await press(a, '.bd-talk'); await wait(500); say(await a.page.evaluate(() => !!document.querySelector('.talk-page')), 'Chat opens at the first press, while the dice roll'); await press(a, '[data-key=talk-close]'); await wait(400); await quiet(a);
for (const [i, key] of ['search', 'dig', 'spend', 'search'].entries()) { if (!await box(a, `.bd-acts [data-key=${key}]`)) { console.log('    no button now:', key); continue; } friend(); n = JSON.stringify(H()); await wait([40, 200, 500, 900][i]); await press(a, `.bd-acts [data-key=${key}]`); say(await until(() => JSON.stringify(H()) !== n), `one press on ${key}, ${[40, 200, 500, 900][i]} ms after a friend moves`); await quiet(a); }
/* a second press while the first is being shown */
if (await box(a, '.bd-acts [data-key=spend]')) { await press(a, '.bd-acts [data-key=spend]'); await wait(700); }
const pinAt = async () => a.page.evaluate(() => { for (const id of ['1:0', '1:5', '1:2', '1:23']) { const e = document.querySelector(`.bd-pin[data-key="${id}"] .sign`), r = e?.getBoundingClientRect(); if (r?.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.bd-map')) return [id, r.left + r.width / 2, r.top + r.height / 2]; } return null; });
await quiet(a); const p = await pinAt(); if (p) { if (a.touch) await a.page.touchscreen.tap(p[1], p[2]); else await a.page.mouse.click(p[1], p[2]); await wait(200); const from = H().at; friend(); await wait(60); await press(a, '.bd-acts [data-key=walk]'); say(await until(() => H().at !== from), `one press on the map and one on Walk here: ${from} to ${H().at}`); await quiet(a); } else say(false, 'a place to walk to is in sight');
/* the screen is drawn again with the finger still down */
if (!a.touch) { const at = await box(a, `[data-key=hero-${me}]`); await a.page.evaluate(k => { window.__got = 0; document.querySelector(`[data-key=hero-${k}]`).closest('.board-game').addEventListener('click', e => { if (e.target.closest?.(`[data-key=hero-${k}]`)) window.__got++; }, true); }, me); await a.page.mouse.move(...at); await a.page.mouse.down(); friend(); await wait(900); await a.page.mouse.up(); await wait(300); say(await a.page.evaluate(() => window.__got === 1), 'a press counts, even when a friend’s move draws the button again'); }
if (a.errors.length || b.errors.length) say(false, String([...a.errors, ...b.errors][0]).slice(0, 200));
await Promise.all([a.browser.close(), b.browser.close()]); game.stop(); console.log(bad ? `${bad} presses were lost` : 'every press was answered'); process.exit(bad ? 1 : 0);
