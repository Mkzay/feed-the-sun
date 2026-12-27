/** Opens a game for one player at any moment you like, and photographs it. Nothing is saved outside the test browser.
 *  Usage: node tools/playtest/solo-scene.mjs <scene> <screen,screen> <picture folder>. Scenes are at the bottom of this file. */
import { newBoard, play } from '../../src/engine/board.ts';
import { open, wait, layout } from './browser.mjs';
const shrines = (open_, crew = ['R', 'B']) => { let s = newBoard(11, crew); s.phase = 'dawn'; s.sun = 'bright'; s.dawn = { rose: null }; s = play(s, { type: 'nextNight' }).state; s.omen = 'slow'; s.shrines = [...open_]; for (const g of open_) s.offers[g] = [null, g]; s.chapter.chest.gems = 5; s.chapter.chest.mood = open_[1]; for (const k of s.crew) s.heroes[k].debt = 2; return s; };
/** The first hero has this gift, and is out in Ring 1. */
const out = (gift, change = () => {}) => { let s = shrines([gift[0], 'V', 'A']); s.offers[gift[0]] = [null, gift]; s = play(s, { type: 'buy', hero: 'R', god: gift[0], pay: 'year' }).state; s = play(s, { type: 'setOut' }).state; change(s, s.heroes.R); return s; };
/** Each scene is a state, and the things to press one after the other, with a picture after each. */
export const SCENES = {
  new1: { state: () => shrines(['G', 'K', 'T']), press: ['god-G', 'god-G!', 'back', 'god-K', 'god-K!', 'back', 'god-T!', 'back', 'god-V'] },
  new2: { state: () => shrines(['O', 'N', 'S']), press: ['god-O!', 'back', 'god-N', 'god-N!', 'back', 'god-S!'] },
  rival: { state: () => { const s = shrines(['K', 'T', 'A']); const t = play(s, { type: 'buy', hero: 'R', god: 'K', pay: 'nerve' }).state; t.heroes.R.sold.push('shadow'); t.chapter.chest.gems = 6; return t; }, press: ['god-T', 'god-T!', 'back', 'god-G', 'god-G!', 'back', 'crew!'] },
  light: { state: () => out('G', (s, h) => { h.at = '1:4'; Object.assign(s, play(s, { type: 'walk', hero: 'R', to: '1:23' }).state); }), press: ['1:3', '1:24'] },
  bolt: { state: () => out('K', (s, h) => { h.at = '1:4'; s.awake = ['1:3']; s.round = 3; }), press: ['bolt!'] },
  spare: { state: () => out('N3', (s, h) => { h.at = '1:4'; h.actions = 0; }), press: ['hero-R!', 'spare!'] },
  post: { state: () => out('O3', (s, h) => { h.at = '1:4'; h.gems = 4; }), press: ['post!'] },
  again: { state: () => { let s = out('N2', (s, h) => { h.at = '1:4'; s.awake = ['1:4']; }); for (let i = 1; ; i++) { const t = play({ ...structuredClone(s), seed: i * 77 }, { type: 'fight', hero: 'R' }).state; if (t.phase === 'fight') return t; } }, press: ['again!'] },
};
const [name = 'new1', screens = 'phone,laptop', dir = '.'] = process.argv.slice(2), scene = SCENES[name]; let bad = 0;
await Promise.all(screens.split(',').map(async screen => {
  const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: false } }); await page.evaluate(s => { localStorage.setItem('godmarket.board', JSON.stringify(s)); localStorage.setItem('godmarket.board.hints', JSON.stringify(['walk', 'search', 'next', 'end', 'clues', 'sea', 'follow', 'help', 'guard', 'call', 'full', 'gem', 'enemy', 'folk', 'jobs', 'glint', 'meet', 'trade', 'dig', 'dark', 'lit'])); }, scene.state()); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title');
  if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(500); await page.evaluate(() => [...document.querySelectorAll('.menu .item')].find(x => /Continue/.test(x.innerText)).click()); await page.waitForSelector('.board-game:not(.busy)', { timeout: 20000 }); await wait(900);
  const still = async what => { await page.waitForFunction(() => !document.querySelector('.board-game.busy'), { timeout: 15000 }); await wait(900); await page.screenshot({ path: `${dir}/${name}-${screen}-${what}.jpg`, type: 'jpeg', quality: 80 }); for (const f of await layout(page)) { bad++; console.log(screen, what, f); } };
  await still('0'); for (const [i, p] of scene.press.entries()) { const go = p.endsWith('!'), key = p.replace('!', ''), ok = await page.evaluate((key, go) => { const e = [...document.querySelectorAll(`.board-game [data-key="${key}"]`)].find(x => !x.disabled); if (!e) return false; e.focus(); if (go || key === 'back') e.click(); return true; }, key, go); if (!ok) { bad++; console.log(screen, 'nothing to press:', p); } await still(`${i + 1}-${key.replace(':', '')}${go ? '-in' : ''}`); }
  if (errors.length) { bad++; console.log(screen, errors); } await browser.close();
}));
console.log(name, bad ? 'has problems' : 'looks right'); process.exit(bad ? 1 : 0);
