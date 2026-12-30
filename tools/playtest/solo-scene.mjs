/** Opens a game for one player at any moment you like, and photographs it. Nothing is saved outside the test browser.
 *  Usage: node tools/playtest/solo-scene.mjs <scene> <screen,screen> <picture folder>. Scenes are at the bottom of this file. */
import { CLUE } from '../../src/content/clues.ts';
import { keyUnder } from './key-under.mjs';
import { matronAt, newBoard, play } from '../../src/engine/board.ts';
import { open, wait, layout } from './browser.mjs';
const shrines = (open_, crew = ['R', 'B']) => { let s = newBoard(11, crew); s.phase = 'dawn'; s.sun = 'bright'; s.dawn = { rose: null }; s = play(s, { type: 'nextNight' }).state; s.omen = 'slow'; s.shrines = [...open_]; for (const g of open_) s.offers[g] = [null, g]; s.chapter.chest.gems = 5; s.chapter.chest.mood = open_[1]; for (const k of s.crew) s.heroes[k].debt = 2; return s; };
/** The first hero has this gift, and is out in Ring 1. */
const out = (gift, change = () => {}) => { let s = shrines([gift[0], 'V', 'A']); s.offers[gift[0]] = [null, gift]; s = play(s, { type: 'buy', hero: 'R', god: gift[0], pay: 'year' }).state; s = play(s, { type: 'setOut' }).state; change(s, s.heroes.R); return s; };
/** This crew, out in Ring 1 with no enemies about. */
const crewOut = (crew, change = () => {}) => { let s = newBoard(11, crew); s.chapter.finds.hid = {}; s = play(s, { type: 'setOut' }).state; s.awake = []; change(s, s.heroes); return s; };
/** This crew in Ring 2, on a night with nothing in the way yet. */
const ward = (crew, change = () => {}) => { let s = newBoard(5, crew); s.phase = 'dawn'; s.sun = 'dimming'; s.night = 7; s.open = 2; Object.assign(s.chapter, { found: true, opened: 7, since: 7 }); s = play(play(s, { type: 'nextNight' }).state, { type: 'setOut' }).state; s.sun = 'bright'; Object.assign(s, { snares: {}, shut: [], awake: [], still: {}, trod: [], scouted: [], omen: null }); s.seen.push(...SPOTS_2); for (const k of crew) Object.assign(s.heroes[k], { at: '2:0', actions: 4, hp: 5, gems: 3 }); change(s, s.heroes); return s; };
const SPOTS_2 = Array.from({ length: 34 }, (_, i) => `2:${i}`);
/** The same moment, just after a fight has gone badly. */
const badFight = s => { for (let i = 1; ; i++) { const t = play({ ...structuredClone(s), seed: i * 77 }, { type: 'fight', hero: 'R' }).state; if (t.phase === 'fight') return t; } };
const SPOTS_1 = Array.from({ length: 27 }, (_, i) => `1:${i}`);
/** Each scene is a state, and the things to press one after the other, with a picture after each. */
export const SCENES = {
  /* everything gems can buy, with enough in the chest, and with nothing in it */
  spend: { state: () => { const s = shrines(['G', 'K', 'T'], ['R', 'B', 'L']); s.chapter.chest.gems = 7; s.heroes.B.sold.push('shadow'); return s; }, press: ['chest!', 'for-B!', 'buy-shard!', 'into-carry!', 'back', 'home!'] },
  /** The key is found on the night's last action. The card has to wait to be read, before the morning. */
  lastkey: { state: () => crewOut(['R'], (s, h) => { s.night = 3; s.sun = 'out'; s.fed = 0; s.edge = 1; s.rises = 2; s.round = 14; s.chapter.finds.hid = {}; h.R.at = keyUnder(s); h.R.actions = 1; h.R.gems = 2; }), press: ['search!', 'read!'] },
  poor: { state: () => newBoard(11, ['R', 'B']), press: ['chest!'] },
  /* a place that was searched, a place that was made safe, and a hero who is behind the others */
  thin: { state: () => crewOut(['R', 'B'], (s, h) => { h.R.at = '1:14'; h.B.at = '1:12'; h.B.gems = 4; s.empty = ['1:14', '1:16']; s.searched = ['1:14', '1:16']; s.dug = ['1:14']; s.beaten = ['1:20']; s.seen.push('1:20', '1:16'); }), press: ['1:14', '1:16', '1:20', '1:12'] },
  hall: { state: () => shrines(['G', 'K', 'T']), press: ['crew!'] },
  hall3: { state: () => { const s = shrines(['G', 'K', 'T'], ['R', 'B', 'P']); s.gone = ['L']; return s; }, press: ['crew!'] },
  ...Object.fromEntries(['ambush', 'hole', 'nails', 'bell', 'purse'].map(what => [what, { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = h.B.at = '1:4'; s.trod = ['1:4', '1:0', '1:5', '1:23', '1:3']; s.snares = { '1:20': what }; s.kinds['1:20'] = 'plain'; }), press: ['1:20', 'walk!'] }])),
  shut: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = '1:4'; h.B.at = '1:2'; s.scouted = ['1:4', '1:2']; s.trod = ['1:4', '1:0', '1:5', '1:23', '1:3', '1:2']; s.snares = {}; s.shut = [['1:3|1:4', 'net'], ['1:23|1:4', 'wall'], ['1:0|1:2', 'carts'], ['1:21|1:3', 'hole']].map(([r, what]) => ({ road: r.split('|').sort().join('|'), what, found: true })); }), press: ['1:3', '1:23', 'dismantle-1:3!'] },
  /* the dark at the wall of Ring 1, the gate to Ring 2 standing open, and Ring 2 itself, which is still a flat painting */
  dusk: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = h.B.at = '1:0'; s.sun = 'out'; s.fed = 0; s.edge = 1; s.round = 12; }), press: ['1:2'] },
  /* the dark takes Ring 1 street by street: about to come, just come, and the gate already gone */
  streets: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = '1:20'; h.B.at = '1:9'; h.R.gems = 2; s.round = 9; h.R.actions = 1; h.B.actions = 1; s.sun = 'bright'; }), press: ['1:7', 'hero-R!', 'wait!', 'hero-B!', 'wait!', 'hero-R!', 'hero-B!'] },
  taken: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; s.edge = 2; s.rises = 1; s.round = 9; h.R.at = h.B.at = '1:14'; s.chapter.found = true; s.chapter.landed = 2; h.R.gems = 3; }), press: ['1:1', 'quest!'] },
  last: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; s.sun = 'guttering'; s.edge = 1; s.rises = 2; s.round = 11; h.R.at = '1:4'; h.B.at = '1:0'; h.B.hp = 0; h.R.gems = 1; }), press: ['1:0'] },
  lowdawn: { state: () => { let s = crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = h.B.at = '1:4'; h.R.debt = 2; s.round = 3; }); for (const hero of ['R', 'B']) s = play(s, { type: 'walk', hero, to: 'M' }).state; return s; }, press: ['finish!'] },
  gate: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; s.open = 2; s.chapter.opened = 2; h.R.at = h.B.at = '1:20'; }), press: ['gate', 'gate!'] },
  shutwalk: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = h.B.at = '1:4'; s.trod = ['1:4', '1:0', '1:5', '1:23', '1:3']; s.scouted = ['1:4']; s.snares = {}; s.shut = [{ road: '1:0|1:2', what: 'carts', found: false }]; }), press: ['1:2', 'walk!'] },
  /* every enemy of Ring 1 as a figure, the queue at the gate, and the same queue with half of it gone home */
  foes: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; h.R.at = '1:14'; h.B.at = '1:4'; s.trod = SPOTS_1; s.scouted = SPOTS_1; s.awake = ['1:14', '1:12', '1:16', '1:3', '1:22', '1:23', '1:9', '1:10', '1:11']; s.still = Object.fromEntries([['1:3', 'guest'], ['1:22', 'guest'], ['1:23', 'guest'], ['1:9', 'turned'], ['1:10', 'turned'], ['1:11', 'turned']].map(([id, kind]) => [id, { kind, took: 0 }])); }), press: ['1:12', '1:22', '1:10'] },
  /* one enemy that never moves, with a hero beside it */
  ...Object.fromEntries(['3-guest', '22-guest', '23-guest', '9-turned', '10-turned', '11-turned'].map(x => { const [n, kind] = x.split('-'), at = '1:' + n; return ['beside-' + n, { state: () => crewOut(['R'], (s, h) => { s.night = 3; h.R.at = at; s.scouted = SPOTS_1; s.awake = [at]; s.still = { [at]: { kind, took: 0 } }; }), press: [] }]; })),
  queue: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; h.R.at = h.B.at = '1:1'; s.scouted = SPOTS_1; s.chapter.found = true; }), press: [] },
  queue2: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; h.R.at = '1:4'; h.B.at = '1:4'; s.scouted = SPOTS_1; s.chapter.found = true; s.chapter.landed = 3; }), press: ['1:1'] },
  /* a hit on the boss that lands: people at the back go home, and the last hit sends everybody home */
  ...Object.fromEntries([['queuehit', 2], ['queueend', 5]].map(([name, landed]) => [name, { state: () => { const s = crewOut(['R', 'B'], (s, h) => { s.night = 3; h.R.at = h.B.at = '1:1'; s.scouted = SPOTS_1; s.chapter.found = true; s.chapter.landed = landed; }); for (let i = 1; ; i++) { const t = { ...structuredClone(s), seed: i * 77 }, was = t.chapter.landed, after = play(structuredClone(t), { type: 'fight', hero: 'R' }).state; if (after.chapter.opened || after.chapter.landed > was) return t; } }, press: ['fight!'] }])),
  /* what the people of the queue left behind, the page with all nine, and the same page from the boss and from the clues */
  keepsake: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = '1:2'; h.B.at = '1:7'; s.chapter.names = ['joss', 'edda', 'cass']; }), press: ['keepsake!', 'in-line!', 'read!'] },
  /* the longest of the nine stories */ stranger: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = '1:26'; h.B.at = '1:7'; s.chapter.names = ['joss']; }), press: ['keepsake!'] },
  nine: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = '1:2'; h.B.at = '1:7'; s.chapter.clues = [{ id: Object.keys(CLUE)[0], at: '1:4' }]; s.chapter.names = ['edda', 'joss', 'pip', 'wren', 'hob', 'cass', 'dunn', 'stranger']; }), press: ['keepsake!', 'in-line!', 'read!', 'quest!', 'in-line!'] },
  bossnames: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 3; h.R.at = h.B.at = '1:20'; s.chapter.found = true; s.chapter.names = ['greta']; }), press: ['quest!', 'in-line!'] },
  gatenames: { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 4; s.open = 2; s.chapter.opened = 3; s.chapter.found = true; h.R.at = h.B.at = '1:20'; s.chapter.names = ['greta', 'pip']; }), press: ['quest!', 'in-line!'] },
  /* an enemy that comes after you when the round ends */
  follow: { state: () => crewOut(['R'], (s, h) => { s.night = 3; h.R.at = '1:14'; h.R.actions = 1; s.scouted = SPOTS_1; s.awake = ['1:16']; }), press: ['wait!'] },
  /* what a search did stays on the card, and what moves between two heroes when one of them has fallen */
  result: { state: () => crewOut(['R', 'B', 'P'], (s, h) => { h.R.at = '1:14'; h.B.at = '1:12'; h.P.at = '1:16'; }), press: ['search!', '1:12'] },
  swap: { state: () => crewOut(['R', 'B'], (s, h) => { h.R.at = h.B.at = '1:14'; h.B.hp = 0; h.B.gems = 3; h.R.gems = 2; }), press: ['trade!'] },
  prism: { state: () => crewOut(['P', 'B'], (s, h) => { h.P.at = '1:14'; h.B.at = '1:16'; s.awake = ['1:16']; }), press: ['1:14', 'peek!'] },
  crack: { state: () => crewOut(['P', 'B'], (s, h) => { h.P.at = '1:14'; h.B.at = '1:16'; s.awake = ['1:16']; }), press: ['1:16', 'crack!'] },
  warden: { state: () => crewOut(['W', 'B'], (s, h) => { h.W.at = '1:14'; h.B.at = '1:14'; s.awake = ['1:14', '1:12']; s.woke = ['1:14']; }), press: ['shove!', 'shut!', 'end!'] },
  gambit: { state: () => crewOut(['D'], (s, h) => { h.D.at = '1:14'; }), press: ['bet!'] },
  surety: { state: () => crewOut(['U', 'B', 'R'], (s, h) => { h.U.at = '1:14'; h.B.at = '1:14'; s.awake = ['1:14']; }), press: ['bond!', 'bond-B!', 'mark!'] },
  lull: { state: () => crewOut(['Q', 'B'], (s, h) => { h.Q.at = '1:14'; h.B.at = '1:14'; s.awake = ['1:14']; }), press: ['calm!', 'end!'] },
  heir: { state: () => { for (let i = 1; ; i++) { let s = newBoard(i, ['H']); s = play(s, { type: 'setOut' }).state; s.awake = []; s.chapter.finds.hid = {}; s.heroes.H.at = '1:0'; if (s.tasks.some(t => t.id === 'beat' && t.ring === 1)) return s; } }, press: ['claim-beat!'] },
  relic: { state: () => crewOut(['W', 'B'], (s, h) => { h.B.at = '1:20'; h.W.at = '1:14'; s.chapter.finds.hid = { K: '1:20' }; s.chapter.finds.known = ['K']; }), press: ['hero-B!', 'take!', 'read!'] },
  new1: { state: () => shrines(['G', 'K', 'T']), press: ['god-G', 'god-G!', 'back', 'god-K', 'god-K!', 'back', 'god-T!', 'back', 'god-V'] },
  new2: { state: () => shrines(['O', 'N', 'S']), press: ['god-O!', 'back', 'god-N', 'god-N!', 'back', 'god-S!'] },
  rival: { state: () => { const s = shrines(['K', 'T', 'A']); const t = play(s, { type: 'buy', hero: 'R', god: 'K', pay: 'nerve' }).state; t.heroes.R.sold.push('shadow'); t.chapter.chest.gems = 6; return t; }, press: ['god-T', 'god-T!', 'back', 'god-G', 'god-G!', 'back', 'crew!'] },
  light: { state: () => out('G', (s, h) => { h.at = '1:4'; Object.assign(s, play(s, { type: 'walk', hero: 'R', to: '1:23' }).state); }), press: ['1:3', '1:24'] },
  bolt: { state: () => out('K', (s, h) => { h.at = '1:4'; s.awake = ['1:3']; s.round = 3; }), press: ['bolt!'] },
  spare: { state: () => out('N3', (s, h) => { h.at = '1:4'; h.actions = 0; }), press: ['hero-R!', 'spare!'] },
  post: { state: () => out('O3', (s, h) => { h.at = '1:4'; h.gems = 4; }), press: ['post!'] },
  full: { state: () => badFight(crewOut(['R'], (s, h) => { h.R.at = '1:14'; h.R.gems = 3; s.awake = ['1:14']; })), press: ['neverFull!'] },
  hit: { state: () => badFight(crewOut(['R'], (s, h) => { h.R.at = '1:14'; h.R.gems = 3; s.awake = ['1:14']; })), press: ['takeWounds!'] },
  backout: { state: () => { let s = crewOut(['R', 'B'], (s, h) => { h.R.at = h.B.at = '1:0'; h.R.gems = 4; h.B.gems = 2; s.awake = ['1:14']; s.round = 3; h.R.hp = 4; }); for (const hero of ['R', 'B']) s = play(s, { type: 'walk', hero, to: 'M' }).state; return s; }, press: ['burn!', 'backout!'] },
  dawnout: { state: () => { const s = SCENES.backout.state(); s.fed = 5; return play(s, { type: 'finish' }).state; }, press: ['backout!'] },
  ...Object.fromEntries(Object.entries({ lamplighter: '1:4', baker: '1:26', porter: '1:8' }).map(([who, at]) => [who, { state: () => crewOut(['R', 'B'], (s, h) => { s.night = 2; h.R.at = h.B.at = at; h.R.gems = 3; s.seen.push(at); Object.assign(s.chapter.finds, { person: who, done: false }); }), press: ['meet!'] }])),
  ...Object.fromEntries(Object.entries({ canal: '1:9', stage: '1:11', watch: '1:24' }).map(([way, at]) => ['way-' + way, { state: () => crewOut(['R', 'B'], (s, h) => { h.R.at = h.B.at = at; s.seen.push(at); }), press: ['open!'], after: true }])),
  rise: { state: () => { const s = shrines(['G', 'K', 'T'], ['R', 'B', 'L']); s.phase = 'dawn'; s.dawn = { toll: [], taken: [], rose: null }; s.open = 2; s.chapter.opened = 2; s.chapter.owed = ['R', 'B', 'L']; return s; }, press: ['rising!', 'rise-R!'] },
  grown: { state: () => crewOut(['R', 'B'], (s, h) => { h.R.rank = 1; h.R.at = '1:14'; h.B.at = '1:14'; }), press: ['hero-R!', 'crew!'] },
  /* Ring 2: the first steps in, the rounds half known, the Matron in reach, the key asked for, the lamps, the dark on the lower town, traps and shut roads, and the gate */
  ward: { state: () => ward(['R', 'B']), press: ['2:8', '2:5'] },
  rounds: { state: () => ward(['R', 'B'], (s, h) => { s.ward.known = s.ward.route.slice(0, 2); h.R.at = '2:10'; h.B.at = '2:15'; s.searched = ['2:10', '2:7', '2:8']; }), press: ['quest!', 'read!', '2:10'] },
  matron: { state: () => ward(['R', 'B'], (s, h) => { s.ward.known = s.ward.route.slice(0, 3); h.R.at = matronAt(s); h.B.at = '2:18'; }), press: ['quest!', 'read!', 'askKey!'] },
  wardlamp: { state: () => ward(['R', 'B'], (s, h) => { s.sun = 'dimming'; h.R.at = '2:5'; h.B.at = '2:17'; s.ward.lamps = ['2:17']; }), press: ['2:17', '2:5', 'kindle!'] },
  warddark: { state: () => ward(['R', 'B'], (s, h) => { s.sun = 'dimming'; s.edge = 2; s.rises = 1; s.round = 8; h.R.at = '2:17'; h.B.at = '2:21'; }), press: ['2:29'] },
  wardroads: { state: () => ward(['R', 'B'], (s, h) => { h.R.at = '2:7'; h.B.at = '2:21'; s.scouted = ['2:7', '2:21']; s.shut = [['2:7|2:8', 'beds'], ['2:18|2:7', 'curtain'], ['2:20|2:21', 'roof'], ['2:21|2:23', 'door']].map(([road, what]) => ({ road, what, found: true })); }), press: ['2:8', '2:21'] },
  /* somebody asleep, the right name, and a person who is up at night */
  wardbed: { state: () => ward(['R', 'B'], (s, h) => { h.R.at = '2:10'; h.B.at = '2:31'; s.chapter.finds.person = 'ringer'; s.chapter.finds.done = false; }), press: ['bed!', 'say-edda!', 'read!'] },
  wardfolk: { state: () => ward(['R', 'B'], (s, h) => { h.R.at = '2:20'; h.B.at = '2:8'; s.chapter.finds.person = 'laundry'; s.chapter.finds.done = false; }), press: ['meet!', 'sheet!'] },
  /* the boss, one hit before it asks who they are here for, with somebody awake who can answer */
  wardboss: { state: () => ward(['R', 'B'], (s, h) => { s.ward.met = true; s.ward.landed = 0; s.ward.woken = ['hob']; h.R.at = h.B.at = '2:29'; h.R.devour = 9; }), press: ['fight!'] },
  /* the first time through the gate, and all three enemies */
  wardgreta: { state: () => ward(['R', 'B'], (s, h) => { delete s.ward.asked; h.R.at = '1:6'; h.R.gems = 0; s.searched = []; }), press: ['search!', 'read!'] },
  wardgate: { state: () => ward(['R', 'B'], (s, h) => { s.ward.met = true; s.ward.landed = 4; s.sun = 'bright'; h.R.at = '2:29'; h.B.at = '2:28'; }), press: ['quest!', 'read!', '2:28'] },
  again: { state: () => { let s = out('N2', (s, h) => { h.at = '1:4'; s.awake = ['1:4']; }); for (let i = 1; ; i++) { const t = play({ ...structuredClone(s), seed: i * 77 }, { type: 'fight', hero: 'R' }).state; if (t.phase === 'fight') return t; } }, press: ['again!'] },
};
const [name = 'new1', screens = 'phone,laptop', dir = '.'] = process.argv.slice(2), scene = SCENES[name], peeked = []; let bad = 0;
await Promise.all(screens.split(',').map(async screen => {
  const { page, browser, errors, touch } = await open(screen, { settings: { speed: 'quick', motion: false } }); await page.evaluate(s => { localStorage.setItem('godmarket.board', JSON.stringify(s)); localStorage.setItem('godmarket.board.hints', JSON.stringify(['walk', 'search', 'next', 'end', 'clues', 'sea', 'follow', 'help', 'guard', 'call', 'full', 'gem', 'enemy', 'folk', 'jobs', 'glint', 'meet', 'trade', 'dig', 'dark', 'lit'])); }, scene.state()); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.title');
  if (touch) await page.touchscreen.tap(150, 300); else await page.keyboard.press('Enter'); await page.waitForSelector('.menu'); await wait(500); await page.evaluate(() => [...document.querySelectorAll('.menu .item, .menu [data-menu]')].find(x => /Continue/.test(x.dataset.menu ?? x.innerText)).click()); await page.waitForSelector('.board-game:not(.busy)', { timeout: 45000 }); await wait(900);
  const still = async what => { await page.waitForFunction(() => !document.querySelector('.board-game.busy'), { timeout: 15000 }); await wait(900); /* PEEK="a selector" says where those things are and how they look */ if (process.env.PEEK) peeked.push(screen + ' ' + what + ' ' + await page.evaluate(q => JSON.stringify([...document.querySelectorAll(q)].filter(e => e.offsetParent || e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.closest('[data-key]')?.dataset.key, e.className?.baseVal ?? e.className, e.dataset.kind, ...[r.x, r.y, r.width, r.height].map(Math.round), c.fontSize, c.opacity].join(' '); })), process.env.PEEK)); await page.screenshot({ path: `${dir}/${name}-${screen}-${what}.jpg`, type: 'jpeg', quality: 80 }); for (const f of await layout(page)) { bad++; console.log(screen, what, f); } };
  await still('0'); for (const [i, p] of scene.press.entries()) { const go = p.endsWith('!'), key = p.replace('!', ''), ok = await page.evaluate((key, go) => { const e = [...document.querySelectorAll(`.board-game [data-key="${key}"]`)].find(x => !x.disabled); if (!e) return false; e.focus(); if (go || key === 'back') e.click(); return true; }, key, go); if (!ok) { bad++; console.log(screen, 'nothing to press:', p); } if (/^rise-/.test(key)) for (const t of [700, 1900]) { await wait(t); await page.screenshot({ path: `${dir}/${name}-${screen}-grow${t}.jpg`, type: 'jpeg', quality: 80 }); } if (scene.after) { await page.waitForSelector('.bd-way-pic', { timeout: 6000 }).catch(() => { bad++; console.log(screen, 'no picture'); }); await wait(500); await page.screenshot({ path: `${dir}/${name}-${screen}-opens.jpg`, type: 'jpeg', quality: 80 }); } await still(`${i + 1}-${key.replace(':', '')}${go ? '-in' : ''}`); }
  if (errors.length) { bad++; console.log(screen, errors); } await browser.close();
}));
if (process.env.PEEK) console.log(peeked.join('\n')); console.log(name, bad ? 'has problems' : 'looks right'); process.exit(bad ? 1 : 0);
