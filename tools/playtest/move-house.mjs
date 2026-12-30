/** Checks that saved games travel from the old address to the new one. Both addresses are answered from `dist`, so run `npm run build` first. Nothing here touches the real websites.
 *  node tools/playtest/move-house.mjs */
import puppeteer from 'puppeteer-core';
import { existsSync, readFileSync } from 'node:fs';
import { CHROME, wait } from './browser.mjs';
const OLD = 'https://godmarket.pages.dev/', NEW = 'https://feedthesun.pages.dev/', TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', json: 'application/json' };
let bad = 0; const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'BAD ', what, yes ? '' : more); };
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage(); let newIsUp = true; const asked = [], errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', r => { const u = new URL(r.url()); if (!/^https:$/.test(u.protocol)) return r.continue(); /* what the website itself gets to see: a browser never sends the part after the # */ asked.push(u.origin + u.pathname + u.search + ' from ' + (r.headers().referer ?? ''));
  if (u.host === new URL(NEW).host && !newIsUp) return r.abort(); if (![OLD, NEW].some(a => new URL(a).host === u.host)) return r.abort();
  const file = 'dist' + (u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname)); if (!existsSync(file)) return r.respond({ status: 404, body: '' });
  r.respond({ status: 200, contentType: TYPES[file.split('.').pop()] ?? 'application/octet-stream', headers: { 'Access-Control-Allow-Origin': '*' }, body: readFileSync(file) }); });
const saved = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('godmarket.')).map(k => [k, localStorage.getItem(k)])));
const put = bag => page.evaluate(b => { for (const [k, v] of Object.entries(b)) localStorage.setItem(k, v); }, bag);
/** Opens an address and waits until a title page stands still somewhere. */
const go = async url => { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {}); for (let n = 0; n < 60; n++) { await wait(500); if (await page.evaluate(() => !!document.querySelector('.title, .bd-room, .board-game, .intro')).catch(() => false)) break; } await wait(600); return new URL(page.url()); };
const GAMES = { 'godmarket.board': JSON.stringify({ probe: 'first game', night: 2 }), 'godmarket.board.2': JSON.stringify({ probe: 'second game', night: 3 }), 'godmarket.settings': JSON.stringify({ text: 'large' }), 'godmarket.intro.4': '1', 'godmarket.tutorial': '1', 'godmarket.playerToken': 'a-secret-name', 'godmarket.flat': '1' };

newIsUp = false; let at = await go(OLD); ok('the new address is down: the old one opens the game and stays', at.href === OLD, at.href);
await put(GAMES); newIsUp = true;
at = await go(OLD); let now = await saved();
ok('the old address sends you to the new one', at.origin + '/' === NEW, at.href); ok('nothing is left in the address bar', !at.hash && !at.search, at.href);
for (const k of Object.keys(GAMES)) ok(`${k} came across`, k === 'godmarket.settings' ? JSON.parse(now[k] ?? '{}').text === 'large' : now[k] === GAMES[k], now[k]);
ok('no website is sent a saved game', asked.length > 5 && !asked.some(u => u.includes('saves=')), asked.find(u => u.includes('saves=')));
await go(NEW); await put({ 'godmarket.board': JSON.stringify({ probe: 'first game', night: 5 }) }); await page.evaluate(() => localStorage.removeItem('godmarket.board.2'));
at = await go(OLD); now = await saved(); ok('the old link again: a game played further here is not replaced', JSON.parse(now['godmarket.board']).night === 5, now['godmarket.board']);
ok('the old link again: a finished game does not come back, and nothing is doubled', !Object.keys(now).some(k => /board\.\d/.test(k)), Object.keys(now).join());
at = await go(OLD + '?join=ABCDE'); ok('a friend’s code comes along', at.origin + '/' === NEW && at.search === '?join=ABCDE' && !at.hash, at.href);
at = await go(NEW + '#saves=zbroken'); ok('a broken link still opens the game', at.origin + '/' === NEW && !at.hash, at.href);
ok('no errors on any page', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close(); console.log(bad ? `${bad} things are wrong` : 'the move looks right'); process.exit(bad ? 1 : 0);
