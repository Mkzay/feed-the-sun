/** The end of Ring 1 in a shared game: on the big screen with phones beside it, or on every screen when friends are far apart.
 *  Usage: node tools/playtest/ending-together.mjs <player screens> <big screen, or none> <picture folder> [watch|skip]. */
import { serve, enter } from './scene.mjs';
import { wait } from './browser.mjs';
import { play } from '../../src/engine/board.ts';
const [screens = 'phone,phone', big = 'tv', dir = '.', how = 'skip'] = process.argv.slice(2), list = screens.split(','); let bad = 0; if (big === 'none') process.env.MODE = 'remote';
const check = (what, ok) => { console.log(ok ? '  ok ' : '  BAD', what); if (!ok) bad++; };
const scene = s => { s = play(s, { type: 'setOut' }).state; s.night = 3; s.awake = []; s.snares = {}; s.trod = []; s.chapter.found = true; s.chapter.names = ['greta', 'pip', 'dunn']; for (const k of s.crew) s.heroes[k].at = '1:1'; s.scouted = ['1:1']; for (let n = 1; n < 40; n++) for (let i = 1; i < 30; i++) { const t = structuredClone(s); t.chapter.landed = n; t.seed = i * 77; if (play(structuredClone(t), { type: 'fight', hero: s.crew[0] }).state.chapter.opened) return t; } throw new Error('no last hit'); };
const game = await serve(scene, list.length), seen = []; for (const [i, sc] of list.entries()) seen.push([sc, await enter(sc, game.tokens[i])]); if (big !== 'none') seen.push([big, await enter(big)]); await wait(800); game.room.turnAt = Date.now();
check('the last hit', await seen[0][1].page.evaluate(() => { const e = document.querySelector('.board-game [data-key=fight]'); e?.click(); return !!e; })); const t0 = Date.now(), since = () => ((Date.now() - t0) / 1000).toFixed(0);
const wants = (sc, i) => i < list.length && big !== 'none' ? '.look-up' : '.intro video';
await Promise.all(seen.map(async ([sc, p], i) => check(`${sc} ${i}: ${wants(sc, i) === '.look-up' ? 'points at the big screen' : 'plays the film'}`, await p.page.waitForSelector(wants(sc, i), { timeout: 25000 }).then(() => true, () => false))));
await wait(6000); await Promise.all(seen.map(([sc, p], i) => p.page.screenshot({ path: `${dir}/end-together-${big}-${i}-${sc}.jpg`, type: 'jpeg', quality: 80 })));
if (how === 'skip') { for (const [sc, p] of seen.slice(0, list.length)) await p.page.evaluate(() => { const b = document.querySelector('.look-up [data-key=skip-film]') ?? [...document.querySelectorAll('.intro button')].find(x => /Skip/i.test(x.innerText)); b?.click(); }); }
await Promise.all(seen.map(async ([sc, p], i) => { const ok = await p.page.waitForSelector('.bd-gate.open', { timeout: 62000 }).then(() => true, () => false); check(`${sc} ${i}: then the gate, ${since()} s after the hit`, ok); await wait(700); await p.page.screenshot({ path: `${dir}/end-together-${big}-${i}-${sc}-gate.jpg`, type: 'jpeg', quality: 80 }); }));
for (const [sc, p] of seen.slice(0, list.length)) { await p.page.evaluate(() => document.querySelector('.bd-gate [data-key=read]')?.click()); await wait(900); check(`${sc}: the game goes on`, await p.page.evaluate(() => !document.querySelector('.bd-gate.open') && !!document.querySelector('.board-game'))); }
for (const [sc, p] of seen) { const e = p.errors.filter(x => !/^failed: blob:/.test(x)); check(`${sc}: no errors ${e.join(' | ').slice(0, 200)}`, !e.length); }
await Promise.all(seen.map(([, p]) => p.browser.close())); game.stop(); console.log(screens, big, how, bad ? `${bad} wrong` : 'all right'); process.exit(bad ? 1 : 0);
