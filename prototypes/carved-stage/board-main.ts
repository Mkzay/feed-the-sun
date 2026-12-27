/** All of Ring 1 on one board. A test of the feeling: walking follows the game's own roads and rules, the rest is a short, simple round. It saves nothing. */
import * as THREE from 'three';
import '@fontsource/alegreya-sans/latin-500.css'; import '@fontsource/alegreya-sans/latin-800.css';
import '../../src/styles/base.css'; import './corner.css'; import './board.css';
import { h, plural, svg, wait } from '../../src/ui/dom.ts'; import { rollDie } from '../../src/ui/dice.ts'; import { GEM, HEART } from '../../src/ui/shell.ts';
import { music, sound, wakeAudio } from '../../src/audio/audio.ts'; import { openScope, refocus } from '../../src/platform/input.ts'; import { onSettings, settings } from '../../src/platform/settings.ts';
import { PLACE as TEXT } from '../../src/content/board-text.ts'; import { BOARD } from '../../src/engine/board.ts'; import { MARKET, pathTo, ringOf, steps } from '../../src/engine/board-map.ts';
import { clamp, farOut, IDS, LEVELS, makeBoard, OUTSIDE, SPOT, walkLine, type Board, type XZ } from '../../src/stage/carved/board-world.ts'; import type { Pose } from '../../src/stage/carved/ravener.ts';
const PLACE = { ...TEXT, [MARKET]: { ...TEXT[MARKET], name: 'The city gate' } } as typeof TEXT;
interface Choice { name: string; note?: string; go: () => unknown; quiet?: boolean; stay?: boolean }
const ACTIONS = BOARD.size[1].actions, STRIDE = BOARD.stride, DARK_AT = 8;
const icon = (d: string) => svg(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square">${d}</svg>`), btn = (label: string, go: () => void, ...kids: (Node | string)[]) => h('button', { type: 'button', 'data-f': '', 'aria-label': label, onclick: () => { wakeAudio(); go(); } }, ...kids);
const app = document.getElementById('app')!, canvas = h('canvas', { 'aria-label': 'The board: all of Ring 1' }), pins = h('div', { class: 'pins', 'data-zone': 'map', 'data-exit': 'down up right' }), say = h('div', { class: 'say', 'aria-live': 'polite' }), box = h('div', { class: 'do' }), diceBox = h('div', { class: 'dice' }), low = h('div', { class: 'low' }, say, box), hearts = h('span', { class: 'hearts' }), count = h('b', { class: 'n' }), turn = h('span', { class: 'turn', role: 'img' }), have = h('div', { class: 'have' }, hearts, h('span', {}, svg(GEM, 'gem'), count), turn), clock = h('p', { class: 'clock' }), me = h('div', { class: 'me' }), frames = h('div', { class: 'frames', hidden: true }), cover = h('div', { class: 'wait' }, 'Unfolding the board', h('small', {}, 'One moment.'));
const scenesBtn = btn('', () => { scenes = !scenes; sound('tap'); label(); }), nearer = btn('Closer', () => zoomBy(.34), icon('<path d="M12 4v16M4 12h16"/>')), farther = btn('Farther', () => zoomBy(-.34), icon('<path d="M4 12h16"/>')), whole = btn('See the whole board', () => { B.home(); peek = null; plan(); }, icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')), zoomBar = h('div', { class: 'zoom' }, nearer, farther, whole);
app.append(canvas, h('div', { class: 'edge' }), pins, h('div', { class: 'top' }, h('h1', { class: 'name' }, 'Ring 1', h('small', {}, 'The land around the city')), h('div', {}, have, clock, h('div', { class: 'tools' }, scenesBtn))), zoomBar, diceBox, low, frames, cover);
let B: Board, at = MARKET, gems = 0, health = 3, acts = ACTIONS, round = 1, searched = new Set<string>(), foe: { at: string; hp: number; took: number } | null = null, aim: string | null = null, peek: string | null = null, busy = true, over = false, scenes = true, rolls = 0, inScene = false, radius = OUTSIDE;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), palm = () => B.ravener.palm.getWorldPosition(V(0, 0, 0)), chest = () => B.ravener.gem.getWorldPosition(V(0, 0, 0)), label = () => { scenesBtn.textContent = `Scenes: ${scenes ? 'on' : 'off'}`; scenesBtn.setAttribute('aria-pressed', String(scenes)); };
onSettings(() => { const s = document.documentElement, text = settings.text === 'tv' && innerWidth < 1000 ? 'large' : settings.text; s.dataset.text = text; s.style.setProperty('--ui', String({ small: .88, normal: 1, large: 1.18, tv: 1.2 }[text])); s.style.setProperty('--edge', settings.edge + 'vmin'); });

// ---- the places, as buttons a remote or a keyboard can reach. Touch and mouse go through the board itself
const PIN = Object.fromEntries(IDS.map(id => { const p = PLACE[id], b = h('button', { type: 'button', class: 'pin' + (id === MARKET ? ' market' : ''), 'data-f': '', 'aria-label': p.name, onclick: () => { if (!busy) { choosePlace(id); refocus(box.querySelector('button')); } } }, h('i', { html: p.icon }), h('b', {}, p.name)); b.addEventListener('focus', () => { if (!busy && document.documentElement.dataset.device !== 'mouse') bring(id); }); pins.append(b); return [id, b]; })) as Record<string, HTMLButtonElement>;
pins.append(me);
const lost = (id: string) => farOut(SPOT[id]) > radius - 1, way = (to: string) => pathTo(at, to, id => id === foe?.at, id => ringOf(id) <= 1 && !lost(id), STRIDE), cost = (path: string[]) => Math.ceil(path.length / STRIDE);
/** Moves the view only if the place is out of sight. */
const bring = (id: string) => { if (B.to.zoom < .02 && B.view.zoom < .1) return; const p = B.onScreen(SPOT[id][0], 0, SPOT[id][1]); if (p.x < 60 || p.x > innerWidth - 60 || p.y < 90 || p.y > innerHeight - low.offsetHeight - 40) B.aim({ x: SPOT[id][0], z: SPOT[id][1] }); };
function pinsNow() {
  const reach = new Set(IDS.filter(id => { if (id === at) return false; const w = way(id); return w && cost(w) <= acts; })); for (const id of IDS) { const c = PIN[id].classList; c.toggle('near', reach.has(id) && !over); c.toggle('here', id === at); c.toggle('spent', searched.has(id)); c.toggle('gone', lost(id)); c.toggle('foe', id === foe?.at); c.toggle('aim', id === aim); }
  B.mark(id => lost(id) ? 0x050807 : id === aim ? 0xffd68a : id === at ? 0xf2e6c4 : id === foe?.at ? 0xb0452f : reach.has(id) ? 0xc98a3c : 0x2a332e);
}
function show(bump = false) {
  count.textContent = String(gems); hearts.replaceChildren(...Array.from({ length: 3 }, (_, i) => svg(HEART, i < health ? 'heart' : 'heart gone'))); hearts.setAttribute('role', 'img'); hearts.setAttribute('aria-label', `${health} of 3 health`); turn.replaceChildren(...Array.from({ length: ACTIONS }, (_, i) => svg('<svg viewBox="0 0 20 20"><path d="M10 1 19 10 10 19 1 10z" fill="currentColor"/></svg>', i < acts ? '' : 'off'))); turn.setAttribute('aria-label', plural(acts, 'action') + ' left');
  const left = DARK_AT - round; clock.textContent = over ? 'The night is over' : left > 0 ? `Round ${round}. The dark comes in after ${plural(left, 'more round', 'more rounds')}` : `Round ${round}. The dark is coming in`; clock.className = 'clock' + (left <= 0 ? ' now' : left < 3 ? ' soon' : ''); if (bump) { have.classList.remove('bump'); void have.offsetWidth; have.classList.add('bump'); }
}
const tell = (t: string, head = '') => { say.replaceChildren(...(head ? [h('span', { class: 'where' }, head)] : []), t); say.hidden = !t && !head; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); measure(); };
const measure = () => { const r = low.getBoundingClientRect(); B?.resize(innerWidth, innerHeight, innerWidth < innerHeight ? inScene || peek ? Math.min(.45, r.height / innerHeight * .85) : .2 : inScene || peek ? Math.min(.4, r.height / innerHeight * .7) : 0, innerWidth < innerHeight || inScene || peek ? 0 : Math.min(.31, r.width / innerWidth * .86)); };
const choose = (list: Choice[], focus = true) => { box.replaceChildren(...list.map(c => h('button', { type: 'button', 'data-f': '', class: c.quiet ? 'quiet' : '', onclick: () => press(c) }, c.name, c.note && h('small', {}, c.note)))); app.classList.remove('busy'); busy = false; if (focus) refocus(box.querySelector('button')); measure(); };
const press = (c: Choice) => { if (busy) return; wakeAudio(); sound('tap'); if (!c.stay) { busy = true; app.classList.add('busy'); } void c.go(); };
const spend = (n = 1) => { acts -= n; show(); pinsNow(); };
const zoomBy = (n: number) => { sound('tap'); B.aim({ zoom: B.to.zoom + n, ...(n > 0 && B.to.zoom < .2 ? { x: SPOT[aim ?? at][0], z: SPOT[aim ?? at][1] } : {}) }); };

// ---- planning: pick any place on the board, see the way there, then go
function choosePlace(id: string) { if (over) return; aim = id === at ? null : id; peek = null; sound('focus'); bring(id); plan(); }
function plan(focus = false) {
  if (over) return; pinsNow(); const look = (id: string): Choice => peek === id ? { name: 'Back to the board', stay: true, quiet: true, go: () => { peek = null; B.rest(SPOT[at]); plan(true); } } : { name: 'Look closer', stay: true, quiet: true, go: () => { peek = id; B.aim({ x: SPOT[id][0], z: SPOT[id][1] - 1, zoom: .73 }); plan(true); } };
  if (aim) {
    const p = PLACE[aim], w = way(aim), n = w ? cost(w) : 0; B.line(w ? walkLine(at, w) : []);
    if (!w) { tell(lost(aim) ? 'The dark has this place now.' : 'There is no safe way there.', p.name); return choose([look(aim), { name: 'Stay here', stay: true, quiet: true, go: () => { aim = null; plan(true); } }], focus); }
    const go = (part: string[]) => () => walk(part), short = w.slice(0, acts * STRIDE); tell(p.look, p.name);
    return choose([n <= acts ? { name: 'Walk here', note: plural(n, 'action'), go: go(w) } : acts ? { name: 'Walk towards it', note: `${plural(acts, 'action')} now, ${n - acts} more later`, go: go(short) } : { name: 'End the round', note: 'Get your actions back', go: endRound }, look(aim), { name: 'Never mind', stay: true, quiet: true, go: () => { aim = null; plan(true); } }], focus);
  }
  B.line([]); const p = PLACE[at], list: Choice[] = [];
  if (at === MARKET) { tell(round === 1 && !gems ? 'Press any place on the board, near or far, to see the way there.' : 'The gate to the city is open behind you.', 'The city gate'); if (gems) list.push({ name: 'Go in', note: `Bring ${plural(gems, 'gem')} home`, go: goHome }); else if (round === 1) list.push({ name: 'Visit the Market', note: 'Looking costs nothing', quiet: true, go: toMarket }); }
  else { tell(foe?.at === at ? 'The Hollow Guest is waiting.' : searched.has(at) ? 'You have searched here. Press any place to see the way there.' : p.look, p.name); if (foe?.at === at && acts) list.push({ name: 'Fight the Hollow Guest', note: '1 action a try', go: () => fight(true) }); else if (!searched.has(at) && acts) list.push({ name: 'Search', note: '1 action', go: search }); }
  list.push({ name: 'End the round', note: acts ? `${plural(acts, 'action')} left` : 'Get your actions back', go: endRound, quiet: acts > 0 }, look(at)); choose(list, focus);
}
let hurry = 1;
/** A walk is a small journey: the view comes down beside him, looks a little ahead along the road, and names each place he passes. */
async function walk(path: string[]) {
  const pts = walkLine(at, path), r = B.ravener, seenFrom = B.to.zoom, end = path[path.length - 1], stops = path.slice(0, -1); peek = null; app.classList.add('walking'); B.line(pts); spend(cost(path)); hurry = 1;
  tell('', `To ${PLACE[end].name}`); box.replaceChildren(h('button', { type: 'button', 'data-f': '', class: 'quiet hurry', onclick: () => { hurry = 2.6; box.replaceChildren(); } }, 'Hurry')); refocus(box.querySelector('button'));
  B.aim({ zoom: Math.max(B.walking(), Math.min(seenFrom, .7)) }, 1.9);
  await travel(pts, 6.4, true, (x, z) => { if (stops.length && Math.hypot(x - SPOT[stops[0]][0], z - SPOT[stops[0]][1]) < 7) tell('', `Past ${PLACE[stops.shift()!].name}`); });
  app.classList.remove('walking'); at = end; if (at === aim) aim = null; r.face = 1; B.line([]); sound('land', .02); if (seenFrom < .7) B.rest(SPOT[at], 1.9); plan(true); // what is left of a longer walk stays marked
}
const travel = (pts: XZ[], pace: number, chase: boolean, on?: (x: number, z: number) => void) => {
  const r = B.ravener, way = [0]; for (let i = 1; i < pts.length; i++) way.push(way[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const long = way[way.length - 1], find = (d: number, i = 1): XZ => { while (i < way.length - 1 && way[i] < d) i++; const u = clamp((d - way[i - 1]) / (way[i] - way[i - 1] || 1)), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  let gone = 0, v = 0, foot = 0, side = 0; const wait0 = chase ? .35 : 0; let t = 0;
  return new Promise<void>(done => { B.state.walk = dt => {
    t += dt; if (t < wait0) return; const top = pace * ({ calm: .62, normal: 1, quick: 1.9 })[settings.speed] * (chase ? clamp(long / 75, 1, 1.45) : 1) * hurry; v += (Math.min(top, .9 + (long - gone) * 1.5) - v) * Math.min(1, dt * 2.6); gone = Math.min(long, gone + v * dt);
    const [x, z] = find(gone), a = find(gone + 1.6), s = B.man.scale.x; side += (a[0] - x - side) * Math.min(1, dt * 7); if (Math.abs(side) > .32) r.face = Math.sign(side); B.man.position.set(x, 0, z); r.speed = v / s; foot += v * dt; if (foot > .81 * s) { foot = 0; sound('step'); }
    if (chase) { const f = find(gone + Math.min(9, v * 1.1)); B.aim({ x: f[0], z: f[1] - 1 }, 2.1); } on?.(x, z); if (gone >= long - .02) { B.state.walk = null; r.speed = 0; done(); } }; });
};

// ---- short scenes: the camera comes down into the street, then goes back up to where you left it
let from = { x: 0, z: 0, zoom: 0 };
async function dip() { const tall = innerWidth < innerHeight, zoom = tall ? .76 : .97, dx = tall ? 1.25 : .9; if (!inScene) from = { ...B.to }; inScene = true; app.classList.add('scene'); if (!scenes) { bring(at); return; } B.aim({ x: SPOT[at][0] + dx, z: SPOT[at][1], zoom }, 2.7); await wait(1150); }
async function rise() { inScene = false; app.classList.remove('scene'); if (scenes) { B.aim(from, 2.7); await wait(650); } }
const SEEK: Partial<Pose> = { body: -.5, head: .2, thighNear: .75, bootNear: -1.25, thighFar: .15, bootFar: -.95, armFar: 1.35, foreFar: .35, armNear: -.3, foreNear: .5, hook: .5 }, READY: Partial<Pose> = { body: -.1, head: .08, thighNear: -.32, bootNear: -.12, thighFar: .5, bootFar: -.42, armNear: -.55, foreNear: 1.05, armFar: .55, foreFar: .8, hook: -.75 };
const roll = async (fixed: number[]) => { const n = fixed[rolls++] ?? 1 + Math.floor(Math.random() * 6); diceBox.classList.remove('gone'); await rollDie(diceBox, n); return n; };
async function search() {
  const r = B.ravener; aim = null; spend(); tell('He looks through what is left here.'); await dip(); r.hold(SEEK, 7); sound('dig'); await wait(600); for (let i = 0; i < 2; i++) { r.hold({ ...SEEK, armFar: 1.1 + i * .5, foreFar: .7 - i * .5 }, 9); sound('scratch'); B.burst(palm(), 4); await wait(380); }
  const wakes = at === '1:10' && !foe, n = wakes ? 1 : await roll(rolls ? [] : [5]); searched.add(at); if (!wakes) { await wait(250); diceBox.classList.add('gone'); }
  if (wakes || (n <= 2 && !foe)) { foe = { at, hp: 2, took: 0 }; r.hold({ body: .14, head: -.05, armFar: .5, foreFar: 1.1 }, 9); const s = B.man.scale.x; B.foe.position.set(SPOT[at][0] + 2.65 * s, 0, SPOT[at][1] - .2); sound('wake'); B.jolt(.5); B.guest.sit = 1; tell(wakes ? 'Something sits up beside him.' : `A ${n}. Something sits up beside him.`); await wait(1400); tell('The Hollow Guest. It was invited to dinner. Nobody else came.'); r.hold(READY, 8); await wait(1500); return fight(false); }
  if (n >= 4) { const many = n === 6 ? 2 : 1; r.hold({ armFar: 1.5, foreFar: .5, head: .1, body: .02 }, 6); sound('good'); tell(`A ${n}. ${many === 2 ? 'Two gems' : 'A gem'}, still warm.`); await Promise.all(Array.from({ length: many }, async (_, i) => { await wait(i * 240); await B.gem(palm(), chest, 850); gems++; sound('gem'); show(true); })); } else { sound('never'); tell(`A ${n}. Nothing here but dust.`); r.hold({ head: .16, body: -.04 }, 6); await wait(700); }
  r.hold(null, 7); await wait(700); await rise(); plan(true);
}
async function fight(come: boolean) {
  const r = B.ravener, f = foe!; if (come) { await dip(); r.hold(READY, 8); } const s = B.man.scale.x; r.face = 1; B.foe.position.set(SPOT[at][0] + 2.65 * s, 0, SPOT[at][1] - .2); const back: Choice = { name: 'Leave it', note: f.took ? `It keeps ${plural(f.took, 'gem')}` : 'It stays on the board', quiet: true, go: async () => { r.hold(null, 6); await rise(); plan(true); } };
  tell(acts ? f.hp === 2 ? 'Roll 4 or more to hit it. It never moves or hits. Every round it takes 1 gem from you, if you are within 2 places.' : 'One more hit. Beat it to get your gems back.' : 'You have no actions left this round.'); choose(acts ? [{ name: 'Hit it', note: '1 action. Roll 4 or more', go: strike }, back] : [back]);
}
async function strike() {
  const r = B.ravener, f = foe!, s = B.man.scale.x, x = SPOT[at][0]; spend(); tell(''); const n = await roll([]), good = n >= 4; tell(good ? `A ${n}. That hits.` : `A ${n}. He misses.`); await wait(300); diceBox.classList.add('gone');
  r.hold({ body: .22, head: -.1, thighNear: -.42, bootNear: -.3, thighFar: .3, bootFar: -.25, armNear: 2.5, foreNear: .7, armFar: .9, foreFar: .5, hook: -2.5 }, 11); sound('wind'); await wait(430); r.hold({ body: -.42, head: .2, thighNear: -.62, bootNear: -.1, thighFar: .85, bootFar: -.75, armNear: good ? 1.25 : .5, foreNear: .15, armFar: -.9, foreFar: .4, hook: good ? -4.9 : -5.7 }, 24); await slide(x + (good ? .75 : .3) * s, 110);
  if (good) { sound('crack'); sound('hurt', .02); f.hp--; B.jolt(1); B.guest.bow = 1; B.burst(V(B.foe.position.x - .3 * s, 1.15 * s, B.foe.position.z + .2), 20); freeze = .11; } else { sound('never'); } await wait(420); r.hold(READY, 8); await slide(x, 320); if (f.hp) return fight(false);
  tell('It folds its napkin, and goes.'); await wait(700); B.guest.sit = 0; sound('page'); await wait(700); const many = f.took + 1; foe = null; tell(f.took ? `He takes back ${plural(f.took, 'gem')}, and finds 1 more.` : 'It left 1 gem behind.'); B.guest.plate.visible = false; const p = B.foe.position.clone().setY(.4 * s); await Promise.all(Array.from({ length: many }, async (_, i) => { await wait(i * 220); await B.gem(p, chest, 850); gems++; sound('gem'); show(true); })); sound('victory'); r.hold({ armNear: 1.9, foreNear: .5, hook: -3.4, body: .06, head: -.14 }, 7); await wait(1100); r.hold(null, 6); await rise(); plan(true);
}
const slide = (x: number, ms: number) => { const a = B.man.position.x; let t = 0; return new Promise<void>(done => { B.state.walk = dt => { t += dt * 1000; const k = Math.min(1, t / ms); B.man.position.x = a + (x - a) * k; if (k === 1) { B.state.walk = null; done(); } }; }); };

// ---- the end of a round: the Guest takes its gem, then the dark moves
async function endRound() {
  peek = null; B.line([]); if (round + 1 >= DARK_AT) B.home(); else B.rest(SPOT[at]); await wait(500);
  if (foe && gems && steps(at, foe.at) <= 2) { B.guest.reach = 1; tell('The Hollow Guest holds out its hand. It takes 1 gem.'); sound('listen'); await wait(600); gems--; foe.took++; show(true); await B.gem(chest(), () => B.foe.position.clone().setY(2.4), 950); B.guest.plate.visible = true; B.guest.flash = 1; sound('glass'); B.guest.reach = 0; await wait(700); }
  round++; acts = ACTIONS; const left = DARK_AT - round; if (left > 0) { radius = OUTSIDE - (round - 1) * 1.6; B.state.dark = radius; show(); if (left < 3) { tell(`The dark leans on the wall. It comes in after ${plural(left, 'more round', 'more rounds')}.`); sound('dark'); await wait(1500); } }
  else { radius = left === 0 ? 103 : Math.max(14, radius - 17); B.state.dark = radius; show(); sound(left === 0 ? 'toll' : 'sea'); music({ sea: 1, threat: .8 }); B.jolt(left === 0 ? 1.2 : .4); pinsNow(); tell(left === 0 ? 'The dark comes over the wall. Get back to the city gate.' : 'The dark comes closer.'); if (foe && lost(foe.at)) { B.guest.sit = 0; foe = null; } await wait(1900);
    if (lost(at)) { health--; show(true); sound('hurt'); B.jolt(1.4); tell('The dark is all around him. It takes 1 health.'); await wait(1500); if (!health) return finish('The dark has him. The Ravener is lost.'); } }
  if (aim && lost(aim)) aim = null; plan(true);
}
async function goHome() { tell(''); B.aim({ x: 0, z: 0, zoom: .78 }, 2); await wait(900); hurry = 1; await travel([SPOT[MARKET], [0, -3], [0, -9]], 4, false); sound('home'); sound('victory', .3); B.man.visible = false; music({ city: .8 }); await wait(500); B.home(1.6); return finish(`He is home, with ${plural(gems, 'gem')} for the sun.`); }
function finish(words: string) { over = true; aim = null; show(); pinsNow(); tell(words); choose([{ name: 'Set the board again', go: start }, { name: 'Visit the Market', quiet: true, go: toMarket }]); }
const toMarket = () => { sound('open'); location.href = 'market.html'; };
async function start() {
  at = MARKET; gems = 0; health = 3; acts = ACTIONS; round = 1; searched = new Set(); foe = null; aim = peek = null; over = false; rolls = 0; radius = OUTSIDE; B.state.dark = OUTSIDE; B.guest.sit = 0; B.guest.plate.visible = false; B.man.visible = true; B.man.position.set(SPOT[MARKET][0], 0, SPOT[MARKET][1]); B.ravener.hold(null); show(); tell(''); app.classList.add('scene'); B.reopen(); B.home(9); sound('page'); music({ city: .4, deep: .4 }); await wait(2600); B.rest(SPOT[MARKET], 1.5); await wait(900); app.classList.remove('scene'); sound('open'); plan(true);
}

// ---- hands on the board: drag to move, pinch or wheel to zoom, press a place to choose it
const fingers = new Map<number, [number, number]>(); let moved = 0, gap = 0, tapAt = 0; const free = () => !inScene && !B.state.walk;
const nearest = (x: number, y: number, most: number) => { let best: string | null = null, d = most; for (const id of IDS) { const p = seen[id]; if (!p) continue; const n = Math.hypot(p.x - x, p.y - y); if (p.ahead && n < d) { d = n; best = id; } } return best; }, pick = (x: number, y: number) => nearest(x, y, 24) ?? B.hit(x, y) ?? nearest(x, y, B.view.zoom > .5 ? 90 : 46);
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; gap = 0; });
canvas.addEventListener('pointermove', e => {
  const was = fingers.get(e.pointerId); if (!was) { if (e.pointerType === 'mouse') { const id = busy || over ? null : pick(e.clientX, e.clientY); for (const k of IDS) PIN[k].classList.toggle('over', k === id); canvas.classList.toggle('over', !!id); } return; }
  const now: [number, number] = [e.clientX, e.clientY]; moved += Math.hypot(now[0] - was[0], now[1] - was[1]); if (!free()) { fingers.set(e.pointerId, now); return; }
  if (fingers.size === 1 && moved > 8) { canvas.classList.add('held'); const a = B.floorAt(...was), b = B.floorAt(...now); if (a && b) { const dx = clamp(a[0] - b[0], -26, 26), dz = clamp(a[1] - b[1], -26, 26); B.aim({ x: B.view.x + dx, z: B.view.z + dz }, 60); B.view.x = B.to.x; B.view.z = B.to.z; } }
  fingers.set(e.pointerId, now); if (fingers.size === 2) { const [p, q] = [...fingers.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoomAt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.log(g / gap) / 2.6); gap = g; }
});
const up = (e: PointerEvent) => { const p = fingers.get(e.pointerId), one = fingers.size === 1; fingers.delete(e.pointerId); gap = 0; canvas.classList.remove('held'); if (!p || !one || moved > 12 || busy || over || e.type === 'pointercancel') return; const id = pick(p[0], p[1]), again = performance.now() - tapAt < 320; tapAt = performance.now(); if (id) choosePlace(id); else if (again) zoomAt(p[0], p[1], .4, 4); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
/** Zooms so the spot under the fingers stays under the fingers. */
function zoomAt(x: number, y: number, by: number, speed = 14) { const f = B.floorAt(x, y), z = clamp(B.to.zoom + by), k = z > B.to.zoom ? Math.min(1, (z - B.to.zoom) * 2.6) : 0; B.aim({ zoom: z, ...(f && k ? { x: B.to.x + (f[0] - B.to.x) * k, z: B.to.z + (f[1] - B.to.z) * k } : z < .05 ? { x: 0, z: innerWidth < innerHeight ? 22 : 17 } : {}) }, speed); }
canvas.addEventListener('wheel', e => { e.preventDefault(); if (free()) zoomAt(e.clientX, e.clientY, -clamp(e.deltaY, -120, 120) / 900, 9); }, { passive: false });
openScope({ el: app, first: () => box.querySelector('button'), on: { back: () => { if (busy) return; if (aim) aim = null; peek = null; B.rest(SPOT[at]); plan(true); } } }); addEventListener('keydown', e => { if (e.key === 'f') frames.hidden = !frames.hidden; else if (free() && (e.key === '+' || e.key === '=')) zoomBy(.2); else if (free() && e.key === '-') zoomBy(-.2); }); addEventListener('resize', () => measure());

let rem = 16; const seen: Record<string, ReturnType<Board['onScreen']>> = {}; const sized = () => { rem = parseFloat(getComputedStyle(document.documentElement).fontSize); }; sized(); addEventListener('resize', sized); onSettings(() => requestAnimationFrame(sized));
let freeze = 0, last = 0, avg = 16, slow = 0, fixed = false, ready = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const ms = now - last; last = now; let dt = Math.min(.05, ms / 1000); if (freeze > 0) { freeze -= dt; dt *= .06; } if (ms < 400 && now > ready) { avg += (ms - avg) * .05; slow = avg > 25 ? slow + 1 : 0; if (!fixed && slow > 70 && B.level()) { B.setLevel(B.level() - 1); slow = 0; avg = 16; ready = now + 1500; } }
  B.update(dt); const z = B.view.zoom; app.classList.toggle('names', z > .13 && z < .75); app.classList.toggle('street', z > .75 || (!!peek && z > .4)); app.classList.toggle('plan', !inScene && !peek); nearer.setAttribute('aria-disabled', String(B.to.zoom > .99)); farther.setAttribute('aria-disabled', String(B.to.zoom < .01));
  // signs that would sit on top of each other are pushed a little apart, so a thumb can tell them apart
  const pts = IDS.map(id => B.onScreen(SPOT[id][0], 0, SPOT[id][1])), room = parseFloat(getComputedStyle(PIN['1:0']).getPropertyValue('--s')) * rem * 1.02; for (let k = 0; k < 4; k++) for (let i = 1; i < pts.length; i++) for (let j = 0; j < i; j++) { const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < room) { const m = (room - d) / 2 / d; a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; } }
  for (let i = 0; i < IDS.length; i++) { const id = IDS[i], p = seen[id] = pts[i], e = PIN[id], far = z > .4 && Math.hypot(SPOT[id][0] - B.view.x, SPOT[id][1] - B.view.z) > 62 - z * 52, off = far || !p.ahead || p.x < -80 || p.y < -80 || p.x > innerWidth + 80 || p.y > innerHeight + 80; e.style.visibility = off ? 'hidden' : ''; if (!off) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
  if (foe && B.guest.sit) { const s = B.man.scale.x, k = clamp((s - 1) / 2.1); B.foe.position.x = SPOT[foe.at][0] + 2.65 - 1.45 * k + 1.2 * (s - 1) * k; B.foe.position.z = SPOT[foe.at][1] - .2 + 2 * k; }
  { const m = B.man.position, p = B.onScreen(m.x, 2.05 * B.man.scale.x, m.z); me.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; me.hidden = !B.man.visible || z > .6; }
  if (!frames.hidden && Math.floor(now / 500) !== Math.floor((now - ms) / 500)) frames.textContent = `${Math.round(1000 / avg)} pictures a second, level ${B.level() + 1} of 4, ${B.gl.info.render.calls} pieces drawn`;
}
try { B = await makeBoard(canvas); } catch (e) { cover.replaceChildren('This screen cannot show it', h('small', {}, 'The new look needs a newer browser. Please try it on another device.')); throw e; }
const ask = new URLSearchParams(location.search); fixed = ask.has('level'); frames.hidden = !ask.has('frames'); B.setLevel(fixed ? clamp(+ask.get('level')!, 0, LEVELS.length - 1) : matchMedia('(pointer: coarse)').matches ? 2 : 3); B.still(!settings.motion); label(); show(); app.classList.add('busy'); measure();
(globalThis as Record<string, unknown>).corner = { W: B, B, PLACE, press: (name: string) => [...box.querySelectorAll('button')].find(b => b.textContent!.startsWith(name))?.click(), pick: (name: string) => choosePlace(IDS.find(id => PLACE[id].name === name)!), free: () => !busy, ms: () => avg, now: () => ({ at: PLACE[at].name, gems, acts, round, health, zoom: B.view.zoom }) };
last = performance.now(); ready = last + 5000; B.update(.001); B.gl.compile(B.scene, B.cam); requestAnimationFrame(frame); cover.classList.add('gone'); void start();
