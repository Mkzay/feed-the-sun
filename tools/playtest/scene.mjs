/** Opens a shared game at any moment you like, on real screens, with a small server of its own. Nothing is saved.
 *  Usage: node tools/playtest/scene.mjs <scene> <player screens> <big screen, or none> <picture folder>. Scenes are at the bottom of this file.
 *  MODE=remote is a game between friends who are far apart. PRESS=1:2 makes the first player press that, or a list of things, and takes a second picture of every screen while it happens. */
import { keyUnder } from './key-under.mjs';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { HEROES } from '../../src/engine/rules.ts';
import { WHISPERS, legal, play } from '../../src/engine/board.ts';
import { generateDeviceToken } from '../../src/online/identity.ts';
import { resolveIdentity } from '../../server/src/auth.ts';
import { applyRoomMove, buildSnapshotFor, chooseSeat, createRoomRecord, disconnectSeat, heardIn, joinRoomSeat, moreTime, say, startRoomGame, sweepRoomTimeouts, unreadySeat, votePlan } from '../../server/src/room-logic.ts';
import { open, wait, layout } from './browser.mjs';

const NAMES = ['Ada', 'Bo', 'Cleo', 'Dev', 'Esi', 'Finn', 'Gia', 'Hal', 'Ivo'], CODE = 'K7M4P', PORT = 8799;
export async function serve(scene, count) {
  const room = createRoomRecord({ code: CODE, mode: process.env.MODE ?? 'table', maxPlayers: count }), tokens = []; for (let i = 0; i < count; i++) { const token = generateDeviceToken(); tokens.push(token); const r = joinRoomSeat(room, { playerId: (await resolveIdentity(token)).playerId, nickname: NAMES[i], role: 'player' }); if (r.ok === false) throw new Error(r.message); }
  startRoomGame(room, { playerId: room.players[0].playerId, isDisplay: false, seed: 11 }); room.state = scene(structuredClone(room.state)); if (room.state.phase === 'end') room.status = 'ended';
  const http = createServer((q, r) => { r.setHeader('access-control-allow-origin', '*'); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ code: CODE, mode: room.mode, status: room.status, maxPlayers: room.maxPlayers, roster: room.roster, playerCount: count, displayCount: 1 })); }), wss = new WebSocketServer({ server: http }), who = new Map();
  const see = m => buildSnapshotFor(room, { ...m, displayCount: [...who.values()].filter(x => x.role === 'display').length }), all = happened => { for (const [ws, m] of who) { const snapshot = see(m), heard = happened && heardIn(happened, m.role === 'player' ? snapshot.you.hero : null); ws.send(JSON.stringify({ type: 'state', snapshot, ...(heard && (heard.action || heard.events.length) ? { happened: heard } : {}) })); } };
  wss.on('connection', ws => {
    ws.on('message', async raw => {
      if (String(raw) === 'ping') return ws.send('pong'); const msg = JSON.parse(String(raw)); if (msg.type === 'hello') { const playerId = msg.role === 'player' ? (await resolveIdentity(msg.token)).playerId : null, m = { role: msg.role, playerId }; if (playerId) joinRoomSeat(room, { playerId, role: 'player', nickname: msg.nickname }); who.set(ws, m); ws.send(JSON.stringify({ type: 'welcome', snapshot: see(m), privateInbox: [], talk: room.talk ?? [] })); return all(); }
      const m = who.get(ws); if (!m?.playerId) return; const playerId = m.playerId; let r;
      if (msg.type === 'move') r = applyRoomMove(room, { playerId, action: msg.action, expectedSeq: msg.expectedSeq }); else if (msg.type === 'plan') r = votePlan(room, { playerId, plan: msg.plan }); else if (msg.type === 'say') { const t = say(room, { playerId, text: msg.text, call: msg.call }); if (t.ok) for (const [c] of who) c.send(JSON.stringify({ type: 'talk', line: t.line })); return; } else if (msg.type === 'unready') r = unreadySeat(room, playerId, msg.key); else if (msg.type === 'seat') r = chooseSeat(room, playerId, msg); else if (msg.type === 'more') r = moreTime(room, playerId); if (r && r.ok === false) return ws.send(JSON.stringify({ type: 'error', code: r.code, message: r.message })); all(r?.happened);
    });
    ws.on('close', () => { const m = who.get(ws); who.delete(ws); if (m?.playerId) { disconnectSeat(room, m.playerId); all(); } });
  });
  const ring = setInterval(() => { for (const p of room.players) if (p.connected) p.lastSeenAt = Date.now(); const r = sweepRoomTimeouts(room, Date.now()); if (r.changed) all(r.happened); }, 400);
  await new Promise(r => http.listen(PORT, r)); return { room, tokens, push: happened => all(happened), stop: () => { clearInterval(ring); wss.close(); http.close(); for (const c of wss.clients) c.terminate(); } };
}
/** One screen, already back in the game. */
export async function enter(screen, token) {
  const p = await open(screen, { settings: { speed: 'quick', motion: false } }); await p.page.evaluate((t, c, port) => { if (t) localStorage.setItem('godmarket.playerToken', t); localStorage.setItem('godmarket.port', port); localStorage.setItem('godmarket.room', JSON.stringify({ code: c, role: t ? 'player' : 'display', at: Date.now() })); }, token ?? '', CODE, String(PORT)); await p.page.reload({ waitUntil: 'load' }); await p.page.waitForSelector('.title');
  if (p.touch) await p.page.touchscreen.tap(150, 300); else await p.page.keyboard.press('Enter'); await p.page.waitForSelector('.menu'); await wait(500); await p.page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Multiplayer/.test(x.dataset.menu ?? x.innerText)).click()); await wait(500); await p.page.evaluate(() => document.querySelector('[data-key=again]').click()); await p.page.waitForSelector('.board-game:not(.busy)', { timeout: 40000 }); await wait(900); return p;
}
const out = s => play(s, { type: 'setOut' }).state, home = s => { for (const k of s.crew) Object.assign(s.heroes[k], { at: 'M', home: true }); return play(s, { type: 'endRound' }).state; }, feed = s => { for (let i = 0; i < 12; i++) { const a = legal(s).find(x => x.type === 'burn'); if (!a) break; s = play(s, a).state; } return play(s, { type: 'finish' }).state; };
export const SCENES = {
  /** A long page of secrets: a whisper, a goal, and gems in a pocket. */
  secrets: s => { const k = s.crew[0]; s.hidden[k].deals = [{ god: 'V', ...WHISPERS.V, night: s.night, said: null, done: false }]; s.hidden[k].pocket = 2; return s; },
  /** A god whispers to the first player. */
  whisper: s => { const k = s.crew[0]; s.hidden[k].deals = [{ god: 'V', ...WHISPERS.V, night: s.night, said: null, done: false }]; return s; },
  /** The first player gave their word, and has a pocket. */
  word: s => { const k = s.crew[0]; s.hidden[k].deals = [{ god: 'V', ...WHISPERS.V, night: s.night, said: true, done: false }]; s.hidden[k].pocket = 2; return out(s); },
  /** Out on the road, with some of the crew ready. */
  night: s => { s = out(s); const at = ['1:4', '1:4', '1:4', '1:4', '1:9', '1:9', '1:13', '1:20', '1:26']; s.crew.forEach((k, i) => { s.heroes[k].at = at[i]; s.heroes[k].gems = i % 4; if (i % 3 === 2) s.heroes[k].hp -= 3; }); return s; },
  /** Streets that are shut: two the crew has found, and one nobody has. */
  shut: s => { s = out(s); s.night = 2; s.snares = {}; s.awake = []; s.scouted = ['1:4']; s.trod = ['1:4', '1:0', '1:5', '1:23', '1:3']; s.shut = [['1:3|1:4', 'net', true], ['1:23|1:4', 'wall', true], ['1:0|1:2', 'carts', false]].map(([road, what, found]) => ({ road, what, found })); for (const k of s.crew) s.heroes[k].at = '1:4'; return s; },
  /** The dark has the streets by the wall, and wants the middle next. */
  foes: s => { s = out(s); s.night = 3; s.round = 2; s.chapter.found = true; s.chapter.landed = 1; const at = ['1:1', '1:14', '1:4', '1:0']; s.crew.forEach((k, i) => { s.heroes[k].at = at[i % 4]; }); s.awake = ['1:14', '1:22', '1:11']; s.still = { '1:22': { kind: 'guest', took: 0 }, '1:11': { kind: 'turned', took: 0 } }; s.scouted = ['1:1', '1:14', '1:4', '1:0', '1:22', '1:11']; return s; },
  /** The dark has the streets by the wall. One hero stands in it with gems, one has none, one is in the light, and one has gone home because their player was away. */
  gloom: s => { s = out(s); s.night = 2; s.edge = 2; s.rises = 1; s.round = 4; s.snares = {}; s.trod = []; s.awake = []; const at = ['1:11', '1:4', '1:9', 'M']; s.crew.forEach((k, i) => Object.assign(s.heroes[k], { at: at[i % 4], gems: [3, 0, 2, 0][i % 4], ...(at[i % 4] === 'M' ? { home: true, sheltered: true } : {}) })); s.seen = [...new Set([...s.seen, ...at])]; return s; },
  dusk: s => { s = out(s); s.edge = 2; s.rises = 1; s.round = 5; const at = ['1:4', '1:9', '1:14', '1:0']; s.crew.forEach((k, i) => { s.heroes[k].at = at[i % 4]; s.heroes[k].gems = i % 3; }); return s; },
  /** The key is under the first player's feet, and their last action ends the night. */
  lastkey: s => { s.night = 3; s.sun = 'guttering'; s.edge = 1; s.rises = 2; s.round = 11; s.snares = {}; s.trod = []; s.awake = []; const at = keyUnder(s); s.chapter.finds.hid = {}; const [a, b] = s.crew; Object.assign(s.heroes[a], { at, actions: 1, gems: 2 }); Object.assign(s.heroes[b], { at: 'M', home: true, gems: 3 }); return s; },
  /** The Market, before anybody leaves. */
  market: s => s,
  /** Everyone owes, and somebody has the Spoon. */
  morning: s => { s = out(s); s.hidden[s.crew[0]].pocket = 2; for (const k of s.crew) Object.assign(s.heroes[k], { gems: 4, debt: 2 }); s.heroes[s.crew[0]].relics = ['S']; delete s.chapter.finds.hid.S; return home(s); },
  /** The gate is open, and everything comes out. */
  bared: s => { s = out(s); const all = Object.values(s.hidden); s.chapter.opened = 1; s.chapter.found = true; s.open = 2; all[0].pocket = all[0].kept = 4; all[0].deals = [{ god: 'V', ...WHISPERS.V, night: 2, said: true, done: true }, { god: 'I', ...WHISPERS.I, night: 4, said: true, done: false }]; all[1].deals = [{ god: 'A', ...WHISPERS.A, night: 3, said: false, done: false }]; all[1].aim = 'hunter'; all[1].have = 6; for (const k of s.crew) s.heroes[k].gems = 6; return feed(home(s)); },
};
if (process.argv[1]?.endsWith('scene.mjs')) {
  const [name = 'whisper', screens = 'phone,laptop', big = 'none', dir = '.'] = process.argv.slice(2), list = screens.split(','), game = await serve(process.env.LATE ? out : SCENES[name], Math.max(list.length, +(process.env.PLAYERS ?? 0))); let bad = 0;
  const seen = await Promise.all([...list.map((sc, i) => enter(sc, game.tokens[i])), ...(big === 'none' ? [] : [enter(big)])]);
  /* LATE=1 changes the game only when everybody is there, for moments that would pass while the pages open */ if (process.env.LATE) { game.room.state = SCENES[name](structuredClone(game.room.state)); game.room.turnAt = Date.now(); game.push(); await wait(2500); }
  for (const [i, p] of seen.entries()) { const sc = list[i] ?? big; if (['whisper', 'word', 'secrets'].includes(name) && i < list.length) { await p.page.evaluate(() => document.querySelector('.bd-secret-tag')?.click()); await wait(700); } await p.page.screenshot({ path: `${dir}/${name}-${i}-${sc}.jpg`, type: 'jpeg', quality: 80 }); const l = await layout(p.page); if (l.length || p.errors.length) { bad++; console.log(sc, l, p.errors); } }
  for (const [n, key] of (process.env.PRESS?.split(',') ?? []).entries()) { const ok = await seen[0].page.evaluate(k => { const e = [...document.querySelectorAll(`:is(.board-game, .talk-page) [data-key="${k}"]`)].find(x => !x.disabled); e?.focus(); e?.click(); return !!e; }, key); if (!ok) { bad++; console.log('nothing to press:', key); } await wait(+(process.env.WAIT ?? 1100)); await Promise.all(seen.map((p, i) => p.page.screenshot({ path: `${dir}/${name}-${i}-${list[i] ?? big}-press${n + 1}.jpg`, type: 'jpeg', quality: 80 }))); }
  await Promise.all(seen.map(p => p.browser.close())); game.stop(); console.log(name, bad ? 'has problems' : 'looks right'); process.exit(bad ? 1 : 0);
}
