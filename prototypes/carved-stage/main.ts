/** One corner of Ring 1 as a carved stage. A test of the new look: it borrows the game's words, dice, sounds and buttons, but saves nothing and changes no rules. */
import * as THREE from 'three';
import '@fontsource/alegreya-sans/latin-500.css'; import '@fontsource/alegreya-sans/latin-800.css';
import '../../src/styles/base.css'; import './corner.css';
import { h, svg, wait } from '../../src/ui/dom.ts'; import { rollDie } from '../../src/ui/dice.ts'; import { GEM, HEART } from '../../src/ui/shell.ts';
import { music, sound, wakeAudio } from '../../src/audio/audio.ts';
import { openScope, refocus } from '../../src/platform/input.ts'; import { onSettings, settings } from '../../src/platform/settings.ts';
import { GATE, LEVELS, makeWorld, type Shot, type World } from './world.ts';
import { STAND, type Pose } from '../../src/stage/carved/ravener.ts';
type Spot = 'gate' | 'table' | 'bakery'; interface Choice { name: string; note?: string; go: () => unknown; quiet?: boolean }
const SPOTS: Record<Spot, { name: string; at: [number, number]; look: number }> = { gate: { name: 'the gate', at: [GATE + .2, -4.4], look: GATE + 1.2 }, table: { name: 'the Long Table', at: [.9, -.55], look: 1.3 }, bakery: { name: 'the Bakery', at: [6.6, -2.5], look: 7.6 } };
const app = document.getElementById('app')!, canvas = h('canvas', { 'aria-label': 'A corner of Ring 1' }), say = h('p', { class: 'say', 'aria-live': 'polite' }), box = h('div', { class: 'do' }), diceBox = h('div', { class: 'dice' }), hearts = h('span', { class: 'hearts' }), count = h('b', { class: 'n' }, '0'), have = h('div', { class: 'have' }, hearts, h('span', {}, svg(GEM, 'gem'), count)), low = h('div', { class: 'low' }, say, box), frames = h('div', { class: 'frames', hidden: true }), cover = h('div', { class: 'wait' }, 'Opening the book', h('small', {}, 'One moment.'));
const quality = h('button', { type: 'button', 'data-f': '' }), watch = h('button', { type: 'button', 'data-f': '' }, 'Watch it play'), top = h('div', { class: 'top' }, h('h1', { class: 'name' }, 'One corner of Ring 1', h('small', {}, 'A test of the new look')), h('div', {}, have, h('div', { class: 'tools' }, watch, quality)));
app.append(canvas, h('div', { class: 'edge' }), top, diceBox, low, frames, cover);
let W: World, spot: Spot = 'gate', gems = 3, health = 3, searched = new Set<Spot>(), foe = 0, took = 0, over = false, busy = true, auto = false, run = 0, picked: 'auto' | number = 'auto';
onSettings(() => { const s = document.documentElement, text = settings.text === 'tv' && innerWidth < 1000 ? 'large' : settings.text; s.dataset.text = text; s.style.setProperty('--ui', String({ small: .88, normal: 1, large: 1.18, tv: 1.2 }[text])); s.style.setProperty('--edge', settings.edge + 'vmin'); });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const show = (bump = false) => { count.textContent = String(gems); hearts.replaceChildren(...Array.from({ length: 3 }, (_, i) => svg(HEART, i < health ? 'heart' : 'heart gone'))); hearts.setAttribute('role', 'img'); hearts.setAttribute('aria-label', `${health} of 3 health`); if (bump) { have.classList.remove('bump'); void have.offsetWidth; have.classList.add('bump'); } };
const tell = (t: string) => { say.textContent = t; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); measure(); };
const measure = () => { const r = low.getBoundingClientRect(), tall = innerWidth < innerHeight; W?.resize(innerWidth, innerHeight, Math.min(.5, r.height / innerHeight * (tall ? .7 : innerHeight < 460 ? .95 : .55))); };
/** The normal way of looking at the street: from a low hill, a little ahead of where he is. */
const street = (x: number, extra: Partial<Shot> = {}, speed = 2.2) => W.aim({ look: [Math.max(-6.6, Math.min(8.4, x)), 2.25, -2], pitch: .17, yaw: -.05 + x * .008, wide: innerWidth < innerHeight ? 5.6 : 7.4, tall: 7, ...extra }, speed);

const choose = (list: Choice[]) => { box.replaceChildren(...list.map(c => { const b = h('button', { type: 'button', 'data-f': '', class: c.quiet ? 'quiet' : '', onclick: () => press(c) }, c.name, c.note && h('small', {}, c.note)); return b; })); app.classList.remove('busy'); busy = false; measure(); if (!auto) refocus(box.querySelector('button')); if (auto) { const mine = run; void wait(1500).then(() => { if (auto && mine === run && !busy) press(list[0]); }); } };
const press = (c: Choice) => { if (busy) return; wakeAudio(); sound('tap'); busy = true; run++; app.classList.add('busy'); void c.go(); };

/** What can be done from here. The first choice is the one that carries the story on. */
function options() {
  if (over) return choose([{ name: 'Open the book again', go: restart }]);
  if (foe) return fightOptions();
  const go = (s: Spot, note?: string): Choice => ({ name: `Walk to ${SPOTS[s].name}`, note, go: () => walk(s), quiet: searched.has(s) }), look: Choice = { name: spot === 'bakery' ? 'Search the ovens' : 'Search the table', note: 'There may be gems', go: search }, dark: Choice = { name: 'Let the dark come in', note: 'Then run for the gate', go: flood, quiet: searched.size < 2 }, list: Choice[] = [];
  if (spot === 'gate') list.push(go('bakery'), go('table')); if (spot === 'bakery') list.push(...(searched.has('bakery') ? [] : [look]), go('table'), go('gate')); if (spot === 'table') list.push(...(searched.has('table') ? [] : [look]), go('bakery'), go('gate'));
  list.sort((a, b) => +!!a.quiet - +!!b.quiet); if (searched.size === 2) list.unshift(dark); else if (spot !== 'gate') list.push(dark); choose(list.slice(0, 4));
}

async function travel(path: [number, number][], pace: number, look = true) {
  const r = W.ravener, curve = new THREE.CatmullRomCurve3([V(r.position.x, 0, r.position.z), ...path.map(([x, z]) => V(x, 0, z))], false, 'centripetal'), long = curve.getLength(), p = V(0, 0, 0), d = V(0, 0, 0); let gone = 0, sinceStep = 0;
  await new Promise<void>(done => { moving = dt => { const left = long - gone, want = Math.min(pace, .5 + left * 2.4, .4 + gone * 3 + 1); r.speed += (want - r.speed) * Math.min(1, dt * 7); gone = Math.min(long, gone + r.speed * dt); const u = gone / long; curve.getPointAt(u, p); curve.getTangentAt(Math.min(.999, u), d); r.position.copy(p); if (Math.abs(d.x) > .12) r.face = Math.sign(d.x); sinceStep += r.speed * dt; if (sinceStep > (pace > 3 ? 1.2 : .8)) { sinceStep = 0; sound('step'); } if (look) street(p.x + d.x * 1.6, {}, 2.6); if (gone >= long - .01) { moving = null; r.speed = 0; done(); } }; });
}
let moving: ((dt: number) => void) | null = null;
async function walk(to: Spot, pace = 2.3) {
  const [x, z] = SPOTS[to].at, r = W.ravener; tell(''); if (spot === 'gate' && !over) W.state.gate = 1;
  const lane = .35, near = Math.sign(x - r.position.x); await travel([[r.position.x + near * 1.4, lane - .3], [x - near * 1.6, lane - .2], [x, z]], pace); spot = to; r.face = to === 'gate' ? 1 : 1; if (to !== 'gate') W.state.gate = 0; street(SPOTS[to].look, to === 'table' ? { tall: 6.4 } : {});
  await wait(250); tell(to === 'gate' ? 'The gate to the city. The light behind it is the only light that lasts.' : to === 'table' ? searched.has('table') ? 'The Long Table is quiet now.' : 'The Long Table is laid for dinner. Nobody ever came.' : searched.has('bakery') ? 'The ovens are cold, and you have looked in all of them.' : 'The Bakery. The oven is cold, but somebody left bread.'); options();
}
async function search() {
  const r = W.ravener, at = spot; tell(at === 'bakery' ? 'He reaches into the cold oven.' : 'He lifts the plates, one by one.'); W.aim({ look: [r.position.x + .9, 1.5, r.position.z], pitch: .16, yaw: -.14, wide: 5.2, tall: 4.4 }, 2.4);
  r.hold({ body: -.5, head: .2, thighNear: .75, bootNear: -1.25, thighFar: .15, bootFar: -.95, armFar: 1.35, foreFar: .35, armNear: -.3, foreNear: .5, hook: .5 }, 7); sound('dig'); await wait(700);
  for (let i = 0; i < 3; i++) { r.hold({ body: -.52 - i % 2 * .06, head: .2 + i % 2 * .1, thighNear: .75, bootNear: -1.25, thighFar: .15, bootFar: -.95, armFar: 1.1 + i % 2 * .5, foreFar: .7 - i % 2 * .5, armNear: -.3, foreNear: .5, hook: .5 }, 9); sound('scratch'); W.burst(palm(), 4); await wait(430); }
  searched.add(at);
  if (at === 'bakery') { r.hold({ armFar: 1.5, foreFar: .5, head: .1, body: .02 }, 6); sound('good'); tell('Two gems, baked into the last loaf.'); await Promise.all([0, 1].map(async i => { await wait(i * 260); await W.gem(palm().add(V(.4, 0, 0)), chest, 950, .9); gems++; sound('gem'); show(true); })); r.hold(null, 7); street(SPOTS.bakery.look); options(); }
  else { r.hold({ body: .14, head: -.05, armFar: .5, foreFar: 1.1 }, 9); sound('wake'); W.jolt(.5); W.guest.visible = true; W.state.guest = 1; tell('Something sits up beside him.'); await wait(750); sound('creak'); foe = 2; W.plate.visible = took > 0; fightView(); await wait(900); r.hold(READY, 8); tell('The Hollow Guest. It was invited to dinner. Nobody else came.'); await wait(1500); fightOptions(); }
}
const palm = () => W.ravener.palm.getWorldPosition(V(0, 0, 0)), chest = () => W.ravener.gem.getWorldPosition(V(0, 0, 0));
const READY: Partial<Pose> = { body: -.1, head: .08, thighNear: -.32, bootNear: -.12, thighFar: .5, bootFar: -.42, armNear: -.55, foreNear: 1.05, armFar: .55, foreFar: .8, hook: -.75 };
/** The camera comes down to the street and stands beside them. */
const fightView = (close = 0) => W.aim({ look: [2.25 + close * .5, 1.12 + close * .1, -.8], pitch: .075, yaw: .2 - close * .1, wide: 4.7 - close * .8, tall: 3.5 - close * .5 }, 1.9);
function fightOptions() { if (!busy || foe) { tell(foe === 2 ? `Roll 4 or more to hit it. It takes 1 gem every round, but never moves or hits.` : 'One more hit. Beat it to get your gems back.'); choose([{ name: 'Hit it', note: 'Roll 4 or more', go: strike }, { name: 'Step back', note: took ? `It keeps ${took} of your gems` : 'You can come back', go: leave, quiet: true }]); } }
let rolls = 0;
async function strike() {
  const r = W.ravener, n = rolls++ === 0 ? 5 : rolls === 2 ? 2 : rolls === 3 ? 6 : 1 + Math.floor(Math.random() * 6), good = n >= 4; tell(''); diceBox.classList.remove('gone'); await rollDie(diceBox, n); tell(good ? `A ${n}. That hits.` : `A ${n}. He misses.`); await wait(350); diceBox.classList.add('gone');
  fightView(good ? 1 : .4); r.hold({ body: .22, head: -.1, thighNear: -.42, bootNear: -.3, thighFar: .3, bootFar: -.25, armNear: 2.5, foreNear: .7, armFar: .9, foreFar: .5, hook: -2.5 }, 11); sound('wind'); await wait(430);
  const x = r.position.x, to = good ? x + .75 : x + .3; r.hold({ body: -.42, head: .2, thighNear: -.62, bootNear: -.1, thighFar: .85, bootFar: -.75, armNear: good ? 1.25 : .5, foreNear: .15, armFar: -.9, foreFar: .4, hook: good ? -4.9 : -5.7 }, 24); await slide(to, 110);
  if (good) { sound('crack'); sound('hurt', .02); foe--; W.jolt(1); W.bend(1); W.burst(V(3.3, 1.15, -.9), 20); freeze = .11; } else { sound('never'); W.burst(V(2.6, .15, -.7), 6); }
  await wait(420); r.hold(READY, 8); await slide(x, 320); if (!foe) return beaten();
  await wait(250); fightView(.2); W.state.reach = 1; sound('listen'); tell('It holds out its hand, very politely.'); await wait(750); if (gems) { gems--; took++; show(true); sound('gem'); W.state.take = 1; r.shock('body', .12); W.plate.visible = true; await W.gem(chest(), () => V(2.35, 1.1, -1.5), 900, .5); W.state.plate = 1; sound('glass'); tell(`It takes 1 gem. It has ${took} on its plate.`); } else tell('It waits. You have nothing left to give it.'); W.state.reach = 0; W.state.take = 0; await wait(900); fightView(); fightOptions();
}
async function slide(x: number, ms: number) { const r = W.ravener, from = r.position.x; let t = 0; await new Promise<void>(done => { moving = dt => { t += dt * 1000; const k = Math.min(1, t / ms); r.position.x = from + (x - from) * k; if (k === 1) { moving = null; done(); } }; }); }
async function beaten() {
  tell('It folds its napkin, and goes.'); await wait(700); W.napkin.visible = true; sound('page'); W.state.guest = 0; sound('fall', .2); await wait(900); W.guest.visible = false; W.plate.visible = false; const back = took + 1; tell(took ? `He takes back ${took} ${took === 1 ? 'gem' : 'gems'}, and finds 1 more in the napkin.` : 'It left 1 gem in its napkin.'); W.ravener.hold({ armFar: 1.3, foreFar: .4, head: .1 }, 6);
  await Promise.all(Array.from({ length: back }, async (_, i) => { await wait(i * 240); await W.gem(V(i ? 2.35 : 3.75, i ? 1.1 : .2, -.9), chest, 900, .8); gems++; sound('gem'); show(true); })); took = 0; sound('victory'); W.ravener.hold({ armNear: 1.9, foreNear: .5, hook: -3.4, body: .06, head: -.14 }, 7); await wait(1300); W.ravener.hold(null, 6); W.napkin.visible = false; street(SPOTS.table.look); options();
}
async function leave() { foe = 0; searched.delete('table'); tell(took ? `He steps back. It lies down again, and keeps ${took} of his gems.` : 'He steps back. It lies down again, and waits.'); W.state.guest = 0; W.ravener.hold(null, 6); await wait(700); W.guest.visible = false; W.plate.visible = false; street(SPOTS.table.look); options(); }
/** The dark pours in from the far side, and he runs for the gate. */
async function flood() {
  tell('The dark is coming in.'); sound('toll'); music({ sea: 1, threat: .8 }); W.aim({ look: [W.ravener.position.x, 1.8, 1], pitch: .3, yaw: .35, wide: 9.5, tall: 9 }, 1.6); W.ravener.hold({ body: .05, head: -.12, armFar: .3, foreFar: 1 }, 7); W.state.dark = 3.2; await wait(1900); sound('sea'); W.ravener.hold(null); W.state.gate = 1; tell('Run.');
  W.state.dark = -1.4; const r = W.ravener; await travel([[r.position.x - 1.4, Math.min(-.6, r.position.z + .8)], [GATE + 2.4, -2.2], [GATE + .1, -5], [GATE, -9.6]], 5.2); W.aim({ look: [GATE, 2.6, -6], pitch: .16, yaw: .1, wide: 7.6, tall: 7.4 }, 1.7); W.state.gate = 0; sound('home', .3); await wait(700); W.state.dark = -5.6; await wait(1700); over = true; tell(`The gate is shut, and he is on the right side of it, with ${gems} gems.`); music({ city: .7 }); options();
}
async function restart() { W.state.dark = 8.2; tell(''); await start(); }
/** The page opens like a pop-up book. */
async function start() {
  gems = 3; health = 3; searched = new Set(); foe = 0; took = 0; rolls = 0; over = false; spot = 'gate'; show(); W.state.book = 0; W.state.gate = 0; W.guest.visible = false; W.state.guest = 0; W.napkin.visible = W.plate.visible = false; W.ravener.position.set(GATE, 0, -10); W.ravener.speed = 0; W.ravener.face = 1; W.ravener.hold(null);
  W.aim({ look: [0, 1, -2], pitch: .7, yaw: .35, wide: 14, tall: 13 }, 1, true); W.aim({ look: [-3, 2.9, -3], pitch: .15, yaw: -.1, wide: 9, tall: 8.6 }, .85); sound('page'); music({ city: .5, deep: .35 }); opening = true; await wait(2300); W.state.gate = 1; sound('open'); await wait(900); tell(''); await travel([[GATE + .1, -6], SPOTS.gate.at], 1.8, false); street(SPOTS.gate.look, {}, 1.4); tell('The Ravener comes out of the city. He eats what tries to eat the others.'); options();
}

const now = () => performance.now(); let judgeFrom = now() + 4000, opening = false, freeze = 0, last = 0, slow = 0, quick = 0, avg = 16;
/** Drops the picture a level if it is not smooth, so a phone never has to struggle. */
function judge(ms: number) { avg += (ms - avg) * .05; if (picked !== 'auto' || document.hidden) return; if (now() < judgeFrom) { avg = 16; return; } if (avg > 25) { slow++; quick = 0; } else { slow = 0; quick++; } if (slow > 70 && W.level() > 0) { W.setLevel(W.level() - 1); slow = 0; avg = 16; label(); } }
function frame(now: number) { requestAnimationFrame(frame); const ms = now - last; last = now; let dt = Math.min(.05, ms / 1000); if (ms < 400) judge(ms); if (freeze > 0) { freeze -= dt; dt *= .06; } if (opening && W.state.book < 4) W.state.book += dt * 1.05; moving?.(dt); W.update(dt); if (!frames.hidden && Math.floor(now / 500) !== Math.floor((now - ms) / 500)) frames.textContent = `${Math.round(1000 / avg)} pictures a second, level ${W.level() + 1} of 4, ${W.gl.info.render.calls} pieces drawn`; }
const NAMES = ['Lightest', 'Light', 'Good', 'Best'], label = () => { quality.textContent = `Picture: ${picked === 'auto' ? 'auto' : NAMES[picked]}`; quality.setAttribute('aria-label', `Picture quality: ${picked === 'auto' ? 'automatic, now ' + NAMES[W.level()].toLowerCase() : NAMES[picked]}. Press to change.`); };
quality.onclick = () => { wakeAudio(); sound('tap'); picked = picked === 'auto' ? 3 : picked === 0 ? 'auto' : picked - 1; W.setLevel(picked === 'auto' ? first() : picked); slow = 0; avg = 16; label(); };
watch.onclick = () => { wakeAudio(); auto = !auto; watch.textContent = auto ? 'Stop watching' : 'Watch it play'; watch.setAttribute('aria-pressed', String(auto)); if (auto && !busy) { run++; const b = box.firstElementChild as HTMLButtonElement | null; b?.click(); } };
const first = () => matchMedia('(pointer: coarse)').matches ? 2 : 3;

// pointer, tilt, keys, remote and controller
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { W.nudge.x = e.clientX / innerWidth * 2 - 1; W.nudge.y = e.clientY / innerHeight * 2 - 1; } });
addEventListener('deviceorientation', e => { if (!W || e.gamma === null || e.beta === null) return; const side = innerWidth > innerHeight; W.nudge.x = Math.max(-1, Math.min(1, (side ? e.beta : e.gamma) / 22)); W.nudge.y = Math.max(-1, Math.min(1, ((side ? Math.abs(e.gamma) : e.beta) - 45) / 30)); });
let downAt: [number, number] | null = null; canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; }); canvas.addEventListener('pointerup', e => { if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 14 || busy || foe || over) return; const s = W.hit(e.clientX, e.clientY) as Spot | null; if (s && s !== spot) press({ name: '', go: () => walk(s) }); }); canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const s = !busy && !foe && !over && W.hit(e.clientX, e.clientY); canvas.style.cursor = s && s !== spot ? 'pointer' : ''; } });
openScope({ el: app, first: () => box.querySelector('button') }); addEventListener('keydown', e => { if (e.key === 'f') frames.hidden = !frames.hidden; });
addEventListener('resize', () => measure());

try { W = await makeWorld(canvas); } catch (e) { cover.replaceChildren('This screen cannot show it', h('small', {}, 'The new look needs a newer browser. Please try it on another device.')); throw e; }
const ask = new URLSearchParams(location.search); if (ask.has('level')) picked = Math.max(0, Math.min(LEVELS.length - 1, +ask.get('level')!)); frames.hidden = !ask.has('frames'); W.setLevel(picked === 'auto' ? first() : picked); W.still(!settings.motion); label(); show(); app.classList.add('busy'); measure(); (globalThis as Record<string, unknown>).corner = { W, press: (name: string) => [...box.querySelectorAll('button')].find(b => b.textContent!.startsWith(name))?.click(), free: () => !busy, ms: () => avg, STAND };
last = performance.now(); W.update(.001); W.gl.compile(W.scene, W.cam); requestAnimationFrame(frame); cover.classList.add('gone'); void start();
