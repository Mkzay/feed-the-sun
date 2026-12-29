/** Does the map survive a covered window, and a graphics card that lets go? Plays on in one real browser.
 *  Usage: node tools/playtest/black-map.mjs [folder for pictures] */
import { wait } from './browser.mjs';
import { SCENES, serve, enter } from './scene.mjs';
const [out] = process.argv.slice(2); let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what); };
const game = await serve(SCENES.night, 2), p = await enter('low', game.tokens[0]), { page } = p, shot = async n => { if (out) await page.screenshot({ path: `${out}/black-${n}.jpg`, type: 'jpeg', quality: 80 }); };
/** How many different places the signs stand at. All in one corner means nothing was placed. */
const spread = () => page.evaluate(() => new Set([...document.querySelectorAll('.bd-pin:not([hidden])')].map(e => e.style.transform)).size);
const light = () => page.evaluate(() => { const s = globalThis.stage, c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); s.frame(performance.now(), true); g.drawImage(s.canvas, 0, 0, 64, 36); return g.getImageData(0, 0, 64, 36).data.reduce((n, v, i) => n + (i % 4 === 3 ? 0 : v), 0) / (64 * 36 * 3); });
await shot('0'); console.log('to begin with: signs at', await spread(), 'places, brightness', (await light()).toFixed(1));
/* a covered window: the browser stops asking for pictures */
await page.evaluate(() => { globalThis.requestAnimationFrame = () => 0; for (const e of document.querySelectorAll('.bd-pin')) e.style.transform = ''; }); await wait(3000);
check(await spread() > 5, 'covered: the signs still find their places: ' + await spread()); check(await light() > 4, 'covered: the map is drawn: ' + (await light()).toFixed(1));
/* the graphics card lets go, and comes back */
await page.evaluate(() => { const e = stage.gl.getExtension('WEBGL_lose_context'); globalThis.__lose = e; e.loseContext(); }); await wait(1500); await shot('1lost'); await page.evaluate(() => __lose.restoreContext()); await wait(4000); await shot('2back');
check(await light() > 4, 'after a reset: the map is drawn: ' + (await light()).toFixed(1)); check(await spread() > 5, 'after a reset: the signs have places: ' + await spread()); await wait(15000); await shot('3later');
console.log('carved again:', await page.evaluate(() => !!stage.world), ', brightness', (await light()).toFixed(1));
/* the carved board fails at every picture */
if (await page.evaluate(() => !!stage.world)) { await page.evaluate(() => { stage.world.update = () => { throw new Error('test'); }; }); await wait(9000); check(await light() > 4, 'a failing board: a map is still drawn: ' + (await light()).toFixed(1)); await shot('4fail'); }
console.log(p.errors.length ? p.errors.slice(0, 5) : 'no errors'); await p.browser.close(); game.stop(); process.exit(bad ? 1 : 0);
