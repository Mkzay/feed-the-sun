import { BOARD, blocked, callable, fightNeeds, givable, guards, opening, partners, shares, watcher, actionsOf, alone, bonus, carry, kindTo, law, offer, prize, risers, coming, danger, down, enemyAt, goal, helpers, hero, legal, lit, mend, newBoard, oddsAt, play, possible, result, route, seaNeeds, searchable, strands, strength, sunNeeds, taskDone, tasksOn, tomorrow, up, type BAction, type BEvent, type BState, type Sun } from '../../engine/board.ts';
import { MARKET, SPOTS, ringOf, type Ring } from '../../engine/board-map.ts';
import { HEROES, RELIC, RULES } from '../../engine/rules.ts';
import type { GodId, HeroId, RelicId } from '../../engine/types.ts';
import { FOE, GIFTS, GOD, HERO, NOTHING, OMEN, RANKS, RELICS } from '../../content/text.ts';
import { CLOSED, CREW, HINT, PLACE, POWER, RING, RING_NAME, SUNS, TASK, VOICE, type HintId } from '../../content/board-text.ts';
import { GATE, MAPS, SQUARE, ground, type ClosedId, type Point, type StallId, journey, lengthOf } from '../../content/world.ts';
import { hold, music, sound } from '../../audio/audio.ts';
import { device, glyph, leanFromStick, onDevice, refocus, rumble } from '../../platform/input.ts';
import { beat, settings } from '../../platform/settings.ts';
import type { Cam, Lamp, Look, Stage } from '../../stage/stage.ts';
import { artUrl, faceUrl } from '../art.ts';
import { h, plural, svg, wait } from '../dom.ts';
import { odds, rollDie } from '../dice.ts';
import { GEM, HEART, LOCK, MARK, goBack, openLayer, promptBar, type Layer } from '../shell.ts';
import { openSettings } from '../settings-screen.ts';
import { openRules } from '../rules-screen.ts';
import { loadBest, writeBest } from '../../platform/save.ts';
import { introSeen, playIntro } from '../intro.ts';
import { makeLife } from './life.ts';
import { OMEN_ART, omenSign } from './omens.ts';

const KEY = 'godmarket.board', SEEN = 'godmarket.board.hints', LAST = 'godmarket.board.crew';
const read = <T>(key: string, or: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T ?? or; } catch { return or; } };
const write = (key: string, v: unknown) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage is full or off: play on without saving */ } };
export const boardSave = (): BState | null => mend(read<unknown>(KEY, null));
const gems = (n: number | string) => h('span', { class: 'bd-gems' }, svg(GEM, 'gem'), String(n)), hearts = (hp: number, max: number) => h('span', { class: 'hearts', role: 'img', 'aria-label': `${hp} of ${max} health` }, Array.from({ length: max }, (_, i) => svg(HEART, 'heart' + (i < hp ? '' : ' gone'))));
/** The sun, and the dark: a black disc with a thin cold rim. */
const SUN = '<svg viewBox="0 0 40 40"><g fill="currentColor">' + Array.from({ length: 12 }, (_, i) => `<path d="M20 1l2.500 8h-5z" transform="rotate(${i * 30} 20 20)"/>`).join('') + '<circle cx="20" cy="20" r="9.500"/></g></svg>', DARK = '<svg viewBox="0 0 40 40"><path d="M20 3 24 8l6-2 1 6 6 2-2 6 3 5-6 3v6l-6-1-4 5-5-4-6 2-1-6-6-3 3-5-3-6 6-2 1-6 6 2z" fill="#020303" stroke="#8fa8a0" stroke-width="1.500"/><path d="M12 20q8-7 16 0-8 7-16 0z" fill="none" stroke="#8fa8a0" stroke-width="1.500"/></svg>';
const name = (k: HeroId) => HERO[k].name, short = (k: HeroId) => HERO[k].name.replace('The ', '');
const needs = (n: number) => BOARD.size[n].burns + RULES.debt * n;

/** Straight into the Market: the opening and the choice of heroes only come first the very first time. */
/** `anew` leaves any saved game behind. */
export async function openGame(stage: Stage, back: () => void, anew = false) {
  if (anew) write(KEY, null); if (!introSeen()) await playIntro(stage); const save = boardSave(), last = read<HeroId[] | null>(LAST, null);
  if (save) return startBoard(stage, save, back); if (last?.length) return startBoard(stage, fresh(last), back); openCrew(stage, back, back);
}
const fresh = (crew: HeroId[]) => newBoard(Date.now() & 0x7fffffff, crew);
/** Choose one, two or three heroes. The words change with the choice, so the difference is clear before you start. */
/** `back` leaves the game; `cancel` is where Back goes from here. */
export function openCrew(stage: Stage, back: () => void, cancel: () => void, last: HeroId[] = ['R', 'B']) {
  void stage.travel({ art: 'title', dark: .1, warm: .5, silt: .3, embers: .5, sea: 0 }, 'cut'); stage.setLamps([]); music({ city: .35, sea: .2, theme: .6 });
  let crew: HeroId[] = [...last]; let layer: Layer; const crewTitle = h('span', {}, 'Choose your main heroes'), crewNote = h('small', {}, 'One, two or three. Each choice plays differently.');
  const about = h('div', { class: 'crew-about', 'aria-live': 'polite' });
  const cards = HEROES.map(k => h('button', { class: 'crew-card', 'data-f': true, 'data-key': k, style: `--c:${HERO[k].colour}`, onclick: () => { if (crew.includes(k)) { if (crew.length === 1) { sound('locked'); return; } crew = crew.filter(x => x !== k); } else crew = HEROES.filter(x => x === k || crew.includes(x)); sound('step'); draw(); } },
    h('i', { class: 'view', style: `background-image:url(${artUrl(HERO[k].art)})` }), h('span', { class: 'tick' }), h('span', { class: 'say' }, h('b', {}, name(k)), h('small', {}, HERO[k].brief))));
  const go = h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'go', onclick: () => { sound('descend'); void layer.close(); write(LAST, crew); void startBoard(stage, fresh(crew), back); } });
  function draw() {
    const c = CREW[crew.length]; cards.forEach((el, i) => { const on = crew.includes(HEROES[i]); el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); });
    about.replaceChildren(h('h3', {}, c.title), h('ul', {}, c.good.map(t => h('li', { class: 'plus' }, t)), c.bad.map(t => h('li', { class: 'minus' }, t))), h('p', {}, 'On the first night, bring home ', gems(needs(crew.length)), `: ${needs(crew.length) - RULES.debt * crew.length} for a bright sun, ${RULES.debt} for ${crew.length === 1 ? 'your debt' : 'each hero’s debt'}`));
    go.replaceChildren(crew.length === 1 ? `Play as ${name(crew[0]).replace('The', 'the')}` : `Play with ${crew.length} heroes`);
  }
  const again = () => { void layer.close(); void playIntro(stage).then(() => openCrew(stage, back, cancel, crew)); };
  draw(); const leave = goBack(() => { void layer.close(); cancel(); });
  layer = openLayer('page crew-page', [h('header', {}, h('h2', {}, crewTitle), crewNote), h('div', { class: 'crew-cards' }, cards), h('div', { class: 'crew-foot' }, about, h('div', { class: 'crew-go' }, go)), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'info', label: 'Watch the opening', run: () => again() }, { key: 'back', label: 'Back', run: leave }])], { back: leave, info: () => again() }, () => go);
}

/** `waking` is the start of a new night: tonight's omen is shown before anything else. */
export async function startBoard(stage: Stage, first: BState, leave: () => void, waking = false) {
  let G = first, sel: HeroId = G.crew.find(k => up(G, k) && hero(G, k).actions) ?? G.crew[0], aim: string | null = null, busy = true, gone = false, hurry: (() => void) | null = null, sure = '', turnOf = '', ready = false, sureEnd = false, warned = false, ring: Ring = 0;
  const market = () => G.phase === 'bargain', over_ = () => G.phase === 'choose' || G.phase === 'dawn' || G.phase === 'end'; let stood: StallId | null = null, inside: GodId | null = null;
  const told = new Set<string>(read<string[]>(SEEN, [])); let hintNow: HintId | null = null;
  const ringFor = (k: HeroId) => Math.max(1, ringOf(hero(G, k).at)) as Ring, wanted = (): Ring => G.phase === 'bargain' || over_() ? 0 : ringFor(sel);

  /* the pieces of the screen */
  const pin: Record<string, HTMLElement> = {}, gate = h('button', { class: 'bd-pin gate', 'data-f': true, 'data-key': 'gate', onfocus: () => { const g = GATE[ring]; if (g) lookAt(g.to); }, onclick: (e: MouseEvent) => { if (!e.detail && GATE[ring]) press(GATE[ring].to); } }, svg('<svg viewBox="0 0 40 40"><path class="seal" d="M4 37V18Q5 3 20 3t16 15v19z"/><path d="M11 37V20q0-9 9-9t9 9v17" fill="none" stroke="currentColor" stroke-width="2.6"/><path class="bars" d="M16 37V12M20 37V11M24 37V12M11 25h18" stroke="currentColor" stroke-width="2"/></svg>', 'sign'), h('b', { class: 'label' }));
  const pins = h('div', { class: 'bd-pins', 'data-zone': 'map' }), pieces = h('div', { class: 'bd-pieces', 'aria-hidden': 'true' }), way = svg('<svg><g><path class="under"/><path class="lit"/></g></svg>', 'bd-way'), map = h('div', { class: 'bd-map' }, way, pieces, pins);
  const omenBtn = h('button', { class: 'bd-omen-tag', 'data-f': true, 'data-key': 'omen-tag', hidden: true, 'aria-label': 'Tonight’s omen', onclick: () => { if (!busy) omenCard(false); } });
  const round = h('div', { class: 'bd-round' }), tasksEl = h('div', { class: 'bd-tasks' }), need = h('div', { class: 'bd-goal' }), pauseBtn = h('button', { class: 'bd-pause', 'data-f': true, 'aria-label': 'Pause', onclick: () => pause() }), hint = h('p', { class: 'bd-hint', role: 'status' }), crewEl = h('div', { class: 'bd-crew' }), card = h('div', { class: 'bd-card', 'aria-live': 'polite' }), acts = h('div', { class: 'bd-acts' }), now = h('div', { class: 'bd-now', role: 'status' }), endBtn = h('button', { class: 'bd-end', 'data-f': true, 'data-key': 'end', onclick: () => endRound(), onfocus: () => look(null) });
  const zoomBtn = (key: string, label: string, mark: string, run: () => void) => h('button', { class: 'bd-tool', 'data-f': true, 'data-key': key, 'aria-label': label, title: label, onclick: () => { if (!busy) run(); } }, svg(`<svg viewBox="0 0 24 24"><path d="${mark}" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>`));
  const rail = h('div', { class: 'bd-rings' }), tools = h('div', { class: 'bd-tools' }, zoomBtn('zoom-in', 'Closer', 'M12 4v16M4 12h16', () => stage.zoomAt(1.5, innerWidth / 2, innerHeight / 2)), zoomBtn('zoom-out', 'Farther', 'M4 12h16', () => stage.zoomAt(1 / 1.5, innerWidth / 2, innerHeight / 2)), zoomBtn('names', 'Show every name', 'M4 7h16M4 12h11M4 17h14', () => names())), side = h('div', { class: 'bd-right' }, rail, tools);
  const rollEl = h('div', { class: 'bd-roll', role: 'status' }), says = h('p', { class: 'bd-says', role: 'status' }), turnEl = h('div', { class: 'bd-turn', role: 'status' }), panel = h('div', { class: 'bd-panel' }), dread = h('div', { class: 'bd-dread', 'aria-hidden': 'true' });
  const spin = (d: 1 | -1) => () => { if (busy || (G.phase !== 'dive' && !market())) return; const live = G.crew.filter(k => up(G, k)); if (live.length < 2) return; choose(live[(live.indexOf(sel) + d + live.length) % live.length]); };
  const left = h('div', { class: 'bd-top' }, round, omenBtn, tasksEl), right = h('div', { class: 'bd-need' }, need, pauseBtn), place_ = h('div', { class: 'bd-side' }, hint, card, now, acts), dock = h('div', { class: 'bd-dock', 'data-zone': 'dock', 'data-exit': 'up' }, crewEl, place_, endBtn), hud = [left, right, side, dock];
  const layer = openLayer('board-game busy', [map, dread, left, right, side, dock, rollEl, says, turnEl, panel, promptBar([{ key: 'ok', label: 'Choose' }, { key: 'next', label: 'Change hero' }, { key: 'alt', label: 'End round' }, { key: 'info', label: 'Names' }, { key: 'menu', label: 'Pause' }])], { back: () => { if (backTo) backTo(); else pause(); }, menu: () => pause(), prev: spin(-1), next: spin(1), info: () => names(), alt: () => { if (!busy && (G.phase === 'dive' || market()) && !panel.classList.contains('open')) endRound(); } }, () => panel.classList.contains('open') ? panel.querySelector<HTMLElement>('[data-f]') : start());
  let backTo: (() => void) | null = null;
  onDevice(() => { pauseBtn.innerHTML = device === 'mouse' || device === 'touch' ? '<i></i><i></i>' : glyph('menu'); });
  layer.el.addEventListener('click', e => { if (busy) { e.stopPropagation(); hurry?.(); if (moving) stage.hurry(); } }, true);
  const names = () => { layer.el.classList.toggle('names'); sound('step'); };

  /* places on the map */
  for (const s of SPOTS) pin[s.id] = h('button', { class: 'bd-pin' + (s.id === MARKET ? ' market' : ''), 'data-f': true, 'data-key': s.id, onfocus: () => lookAt(s.id), onclick: (e: MouseEvent) => { if (!busy && !e.detail) press(s.id); } }, s.id === MARKET ? svg('<svg viewBox="0 0 40 40"><path class="seal" d="M20 1 37 14v24H3V14z"/><path d="M15 37V25q5-7 10 0v12zM20 9l1.500 4 4-1-2.500 3.500 2.500 3.500-4-1L20 22l-1.500-4-4 1 2.500-3.500-2.500-3.500 4 1z" fill="currentColor"/></svg>', 'sign') : svg(PLACE[s.id].icon, 'sign'), h('em', {}, '?'), h('b', { class: 'label' }, s.id === MARKET ? 'Home' : PLACE[s.id].name));
  const mark = (inner: string) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/>${inner}</svg>`, STALLS = {
    V: { label: GOD.V.shrine, icon: mark('<path d="M9 15q11-7 22 0-2 12-11 14Q11 27 9 15z" fill="currentColor"/><path class="cut" d="M12 14.500l2.500 5 2.500-6 3 6.500 3-6.500 2.500 6 2.500-5" stroke-width="2"/>') }, A: { label: GOD.A.shrine, icon: mark('<path d="M13 31V17M17.500 29V10M22 29V9M26.500 30V13M13 24q-5-1-5-6M13 31h13.500" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>') }, I: { label: GOD.I.shrine, icon: mark('<path d="M20 8c7 0 9 6 9 12s-4 12-9 12-9-6-9-12 2-12 9-12z" fill="currentColor"/>') },
    crew: { label: 'The lodge', icon: mark('<circle cx="15" cy="15" r="4" fill="currentColor"/><circle cx="26" cy="15" r="4" fill="currentColor"/><path d="M8.500 30q0-9 6.500-9 4 0 5.500 3.500Q22 21 26 21q6 0 6 9z" fill="currentColor"/>') },
    sun: { label: 'The sun', icon: mark('<circle cx="20" cy="20" r="6" fill="currentColor"/><path d="M20 7v4M20 29v4M7 20h4M29 20h4M11 11l3 3M26 26l3 3M29 11l-3 3M14 26l-3 3" stroke="currentColor" stroke-width="2.600"/>') }, home: { label: 'Home', icon: mark('<path d="M8 21 20 9l12 12h-3v10H11V21z" fill="currentColor"/><path class="cut" d="M20 31v-6" stroke-width="4"/>') }, out: { label: 'To Ring 1', icon: mark('<path d="M11 31V18q0-9 9-9t9 9v13" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 15v11M15.500 22l4.500 5 4.500-5" fill="none" stroke="currentColor" stroke-width="2.600"/>') } } as Record<StallId, { label: string; icon: string }>;
  const stallKey = (g: StallId) => g === 'V' || g === 'A' || g === 'I' ? 'god-' + g : g, IDS = [...Object.keys(STALLS), ...Object.keys(CLOSED)] as StallId[], shutUp = (g: StallId): g is ClosedId => g in CLOSED;
  for (const g of Object.keys(CLOSED) as ClosedId[]) STALLS[g] = { label: CLOSED[g].name, icon: mark('<path d="M12 19h16v13H12z" fill="currentColor"/><path d="M15 19v-4a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="3"/><path class="cut" d="M20 23.500v4" stroke-width="2.600"/>') };
  /** The Market is painted for wide screens and again for phones held upright. */
  const upright = () => innerWidth < innerHeight * .9, square = () => SQUARE[upright() ? 'tall' : 'wide'];
  const stall = Object.fromEntries(IDS.map(g => [g, h('button', { class: 'bd-pin stall' + (g in GOD ? ' god' : shutUp(g) ? ' shut' : ''), 'data-f': true, 'data-key': stallKey(g), 'aria-label': STALLS[g].label, style: g in GOD ? `--c:${GOD[g as GodId].colour}` : shutUp(g) ? `--c:${CLOSED[g].colour}` : '', onfocus: () => lookStall(g, true), onclick: (e: MouseEvent) => { if (!busy && !e.detail) enter(g); } }, h('i', { class: 'halo' }), svg(STALLS[g].icon, 'sign'), h('b', { class: 'label' }, STALLS[g].label))])) as unknown as Record<StallId, HTMLElement>;
  pins.append(...SPOTS.map(s => pin[s.id]), gate, ...IDS.map(g => stall[g]));
  const token = Object.fromEntries(G.crew.map(k => [k, h('div', { class: 'bd-token', style: `--c:${HERO[k].colour};--face:url(${faceUrl(HERO[k].art)})` }, h('span', { class: 'body' }, h('i'), svg(MARK[k], 'mark')))])) as unknown as Record<HeroId, HTMLElement>; pieces.append(...G.crew.map(k => token[k])); const foes = new Map<string, HTMLElement>(), life = makeLife(pieces, stage);
  const where = {} as Record<HeroId, string>; for (const k of G.crew) where[k] = hero(G, k).at; let awake = [...G.awake];
  /** Where each piece stands: a point on the picture, and a nudge in pixels so pieces side by side never hide each other. */
  interface Stand { on: Ring; p: Point; dx: number }
  const stand = new Map<HTMLElement, Stand>();
  const spotOf = (id: string): { on: Ring; p: Point } => { const on = Math.max(1, ringOf(id)) as Ring; return { on, p: ground(id, on) }; };
  function place() {
    if (market()) { const { wait: [x, y], gap } = square(); G.crew.forEach((k, i) => stand.set(token[k], { on: 0, p: [x + (i - (G.crew.length - 1) / 2) * gap, y], dx: 0 })); lights(); return; }
    const by: Record<string, HeroId[]> = {}; for (const k of G.crew) (by[where[k]] ??= []).push(k);
    for (const [id, list] of Object.entries(by)) list.forEach((k, i) => stand.set(token[k], { ...spotOf(id), dx: (i - (list.length - 1) / 2) * 44 - (awake.includes(id) ? 30 : 0) }));
    for (const [id, el] of foes) if (!awake.includes(id)) { foes.delete(id); el.classList.add('gone'); setTimeout(() => { el.remove(); stand.delete(el); }, 400); }
    for (const id of awake) { let el = foes.get(id); if (!el) { el = h('div', { class: 'bd-foe', style: `--face:url(${faceUrl(FOE[ringOf(id) as 1 | 2 | 3].art)})` }, h('span', { class: 'body' }, h('i'))); pieces.append(el); foes.set(id, el); } stand.set(el, { ...spotOf(id), dx: Object.values(where).includes(id) ? 34 : 0 }); }
    lights();
  }
  /** Heroes carry the light. The one being played shines brightest. */
  function lamps(): Lamp[] { const r = ring === 1 ? .062 : .14; return G.crew.filter(k => stand.get(token[k])?.on === ring && !hero(G, k).lost && !hero(G, k).home).slice(0, 4).map(k => { const p = stand.get(token[k])!.p; return { x: p[0], y: p[1] - .012, r: k === sel ? r * 1.25 : r, s: ring === 1 ? k === sel ? .5 : .25 : k === sel ? .95 : .65 }; }); }
  const lights = () => stage.setLamps(ring ? lamps() : []);
  /** The dark creeps over the outermost ring as it gets ready to come in, but never over a ring the sun is lighting. A lit ring is brighter, too. */
  function lookOf(r: Ring): Look { const m = MAPS[r], safe = r <= lit(G), late = r && r === G.edge && !safe && !over_() ? Math.max(0, Math.min(1, (G.round - (law(G).darkAt - 7)) / 6)) : 0; return { art: r ? m.art : square().art, ...m.look, ...(r === 0 ? { sun: GLOW[G.sun] } : { dark: r === 1 ? safe ? .1 : .46 : safe ? m.look.dark * .45 : m.look.dark }), tide: late * .42 }; }
  const GLOW = { out: 0, guttering: .38, dimming: .7, bright: 1, blazing: 1 };
  let k0 = 0, tick = 0;
  const frame = () => {
    if (gone) return; const m = MAPS[ring], k = Math.max(.78, Math.min(1.45, Math.sqrt(stage.scale / .42))), put = (el: HTMLElement, p: Point, dx = 0) => { const q = stage.project(p[0], p[1]); el.style.transform = `translate(${(q.x + dx * k).toFixed(1)}px,${q.y.toFixed(1)}px)`; }; if (Math.abs(k - k0) > .01) map.style.setProperty('--k', (k0 = k).toFixed(3));
    for (const s of SPOTS) if (s.ring === ring && s.id !== MARKET) put(pin[s.id], m.spot[s.id].ground); if (ring) { if (m.inn) put(pin[MARKET], m.inn.sign); if (m.out) put(gate, m.out.sign); }
    if (market()) { const at = square().stall; for (const g of IDS) put(stall[g], at[g].ground); }
    for (const [el, s] of stand) { el.hidden = s.on !== ring || (!ring && !market()); if (!el.hidden) put(el, s.p, s.dx); }
    const o = stage.project(0, 0), e = stage.project(1, 1); way.querySelector('g')!.setAttribute('transform', `matrix(${(e.x - o.x) / 1000} 0 0 ${(e.y - o.y) / 1000} ${o.x} ${o.y})`); if (!(++tick % 2)) life(ring);
  };

  /* the camera */
  let moving = false; const W = () => innerWidth, tall = () => stage.narrow;
  const close = (r: Ring = ring) => tall() ? r === 1 ? 1.25 : 1.05 : r === 1 ? 1.14 : 1.02;
  const camOf = (r: Ring): Cam => { const k = r && r === ringFor(sel) && up(G, sel) ? ground(hero(G, sel).at, r) : null; return r === 0 ? stage.fit(square().art) : k ? { x: k[0], y: k[1], zoom: close(r) } : { x: .5, y: .5, zoom: tall() ? close(r) : 1 }; };
  /** Tells the camera which parts of the screen the controls cover, so no place can hide behind them for good. */
  function room() { const H = innerHeight, dive = market() || G.phase === 'dive' || G.phase === 'fight' || G.phase === 'pain' || G.phase === 'page', d = dock.getBoundingClientRect(); stage.cover = dive && d.height ? { top: tall() ? Math.min(.3, left.getBoundingClientRect().bottom / H) : .03, bottom: Math.min(.5, (H - d.top) / H) } : { top: 0, bottom: 0 }; }
  /** The screen changed size, or the phone was turned: use the painting that fits, and show all of it. */
  function turned() { room(); if (ring || !ready || gone) return; stage.look_({ art: square().art }); place(); if (inside) step_(); else stage.jump(camOf(0)); }
  /** Shows another ring. Going out, you pass through the gate; coming back, you climb home. */
  async function view(r: Ring, plain = false) {
    if (r === ring && ready) return; const out = r > ring, was = MAPS[ring], next = MAPS[r], go = out ? ring ? was.out : square().stall.out : was.inn, come = out ? next.inn : r ? next.out : square().stall.out, near = (x: { sign: Point } | null, zoom: number): Cam | undefined => x ? { x: x.sign[0], y: x.sign[1], zoom } : undefined; moving = true; layer.el.classList.add('moving'); if (ready) sound(out ? 'descend' : 'step'); mood(r);
    await stage.travel(lookOf(r), plain || !ready ? 'cut' : out ? 'down' : 'up', { from: near(go, 2.6), to: near(come, 2.4), cam: camOf(r), mid: () => { ring = r; layer.el.dataset.ring = String(r); place(); drawPins(); drawWay(); drawRail(); drawTasks(); stage.setLamps(lamps(), true); } }); moving = false; layer.el.classList.remove('moving'); if (!gone) { room(); stage.aim(camOf(r)); }
  }
  const mood = (r: Ring) => music(r === 0 ? { market: .5, city: .3, sea: .15 } : { deep: r === 1 ? .35 : .6, sea: .3 + (G.round > BOARD.seaRisesAt - 6 ? .3 : 0), theme: r === 1 ? .4 : 0, threat: awake.some(id => ringOf(id) === r) ? .35 : 0, depth: r });
  const follow = (p: Point, zoom?: number) => { const v = stage.aimed; stage.aim({ x: p[0], y: p[1], zoom: zoom ?? Math.max(v.zoom, stage.whole) }); };
  /** Keyboard and controller: keep the chosen place on screen, moving the map no more than needed. */
  function reveal(p: Point) { const q = stage.project(p[0], p[1]), mx = W() * .16, top = innerHeight * stage.cover.top + 70, low = innerHeight * (1 - stage.cover.bottom) - 60; if (q.x < mx || q.x > W() - mx || q.y < top || q.y > low) follow(p); }
  leanFromStick.fn = (x, y) => { if (!busy && (ring || market()) && Math.hypot(x, y) > .18) stage.drag(-x * 16, -y * 16); };

  /* fingers and mouse: drag, pinch, wheel, point and choose */
  /** The place nearest a point on the screen. Both the building and the road in front of it count. */
  function nearest(x: number, y: number): string | null {
    const m = MAPS[ring]; let best: string | null = null, d = device === 'touch' ? 52 : 58 * k0; const test = (id: string, ps: Point[]) => { for (const p of ps) { const q = stage.project(p[0], p[1]), n = Math.hypot(q.x - x, q.y - y); if (n < d) { d = n; best = id; } } };
    if (market()) { const at = square().stall; for (const g of IDS) { const big = g in GOD || shutUp(g) ? 1.5 : 1.1, q = stage.project(at[g].sign[0], at[g].sign[1]), n = Math.hypot(q.x - x, (q.y - y) * .8) / big / Math.max(.8, k0); if (n < d) { d = n; best = g; } } for (const g of IDS) test(g, [at[g].ground]); return best; }
    if (!ring) return null; for (const [id, s] of Object.entries(m.spot)) test(id, [s.ground, s.sign]); if (m.inn) test(MARKET, [m.inn.sign, m.inn.ground]); if (m.out) test('gate', [m.out.sign, m.out.ground]); return best;
  }
  const touches = new Map<number, { x: number; y: number }>(); let dragged = false, from = { x: 0, y: 0, t: 0 }, speed = { x: 0, y: 0 }, over: string | null = null, gap = 0;
  map.addEventListener('pointerdown', e => { if (e.button > 0) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 1) { dragged = false; from = { x: e.clientX, y: e.clientY, t: performance.now() }; speed = { x: 0, y: 0 }; } else { const [a, b] = [...touches.values()]; gap = Math.hypot(a.x - b.x, a.y - b.y); dragged = true; } });
  map.addEventListener('mousedown', e => e.preventDefault());
  addEventListener('pointermove', drag); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  function drag(e: PointerEvent) {
    const was = touches.get(e.pointerId); if (!was) { if (e.pointerType === 'mouse' && !busy) hover(e); return; } const dx = e.clientX - was.x, dy = e.clientY - was.y; if (!dragged && Math.hypot(e.clientX - from.x, e.clientY - from.y) > (e.pointerType === 'mouse' ? 5 : 10)) { dragged = true; layer.el.classList.add('dragging'); }
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!dragged || busy || !(ring || market())) return;
    if (touches.size > 1) { const [a, b] = [...touches.values()], now = Math.hypot(a.x - b.x, a.y - b.y); if (gap) stage.zoomAt(now / gap, (a.x + b.x) / 2, (a.y + b.y) / 2, true); gap = now; stage.drag(dx / 2, dy / 2); return; }
    stage.drag(dx, dy); const t = performance.now(), ms = Math.max(8, t - from.t); from.t = t; speed = { x: speed.x * .6 + dx / ms * 400, y: speed.y * .6 + dy / ms * 400 };
  }
  function drop(e: PointerEvent) { if (!touches.delete(e.pointerId)) return; layer.el.classList.remove('dragging'); if (dragged && !touches.size && !busy && (ring || market()) && performance.now() - from.t < 70) stage.glide(speed.x, speed.y); }
  function hover(e: PointerEvent) { const id = (e.target as HTMLElement).closest?.('.bd-map') && !panel.classList.contains('open') ? nearest(e.clientX, e.clientY) : null; if (id === over) return; if (over) (stall[over as StallId] ?? pin[over] ?? gate).classList.remove('over'); over = id; layer.el.classList.toggle('pointing', !!id); if (market()) { lookStall(id as StallId | null); if (id) sound({ V: 'fire', A: 'water', I: 'glass', sun: 'toll', home: 'tick', crew: 'tick', out: 'stone', verity: 'glass', dread: 'stone', venture: 'creak', oath: 'tick', stillness: 'wind', pride: 'stone' }[id as StallId]); return; } if (id) { (pin[id] ?? gate).classList.add('over'); const seen = G.seen.includes(id); sound(id === 'gate' ? 'stone' : id === MARKET ? 'toll' : seen ? VOICE[id] : 'wind'); } }
  map.addEventListener('wheel', e => { e.preventDefault(); if (!busy && (ring || market())) stage.zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX, e.clientY); }, { passive: false });
  map.addEventListener('click', e => {
    if (busy || !e.detail) return; if (dragged) { dragged = false; return; } const id = nearest(e.clientX, e.clientY), drop_ = h('i', { class: 'bd-ripple' + (id ? ' hit' : ''), style: `left:${e.clientX}px;top:${e.clientY}px` }); map.append(drop_); setTimeout(() => drop_.remove(), 900);
    if (market()) { if (!id) { sound('ripple'); lookStall(null); return; } const g = id as StallId; if (device !== 'touch' || stood === g) return enter(g); stall[g].focus({ preventScroll: true }); lookStall(g); sound('tap'); return; }
    if (!id) { sound('ripple'); look(null); return; } const goal_ = id === 'gate' ? GATE[ring].to : id; if (aim === goal_ || goal_ === here()) return press(goal_); sound(device === 'touch' ? VOICE[id] ?? 'stone' : 'tap'); (pin[id] ?? gate).focus({ preventScroll: true }); look(goal_);
  });

  /* what the player is looking at */
  const here = () => hero(G, sel).at, can = (a: BAction) => legal(G).some(b => JSON.stringify(b) === JSON.stringify(a));
  function lookAt(id: string) { if (sureEnd && ready) { sureEnd = false; endBtn.firstElementChild!.textContent = 'End round'; } look(id); if (device !== 'mouse' && device !== 'touch' && !busy && ready) { const m = MAPS[ring], g = id === GATE[ring]?.to ? m.out!.sign : id === MARKET ? m.inn?.sign : m.spot[id]?.ground; if (g) reveal(g); } }
  function look(id: string | null) { if (!ready) return; if (market()) return; aim = id === here() ? null : id; if (sure && sure !== id) sure = ''; for (const s of SPOTS) pin[s.id].classList.toggle('aim', aim === s.id); gate.classList.toggle('aim', !!aim && aim === GATE[ring]?.to); drawWay(); drawCard(); drawActs(); }
  function drawWay() {
    const r = aim && G.phase === 'dive' && up(G, sel) ? route(G, sel, aim) : null, [under, lit] = way.querySelectorAll('path'); let d = ''; if (r) d = journey(here(), r.path).filter(x => x.on === ring).map(x => 'M' + x.pts.map(p => `${(p[0] * 1000).toFixed(1)} ${(p[1] * 1000).toFixed(1)}`).join('L')).join('');
    under.setAttribute('d', d); lit.setAttribute('d', d); lit.classList.toggle('long', !!r && r.cost > hero(G, sel).actions);
  }
  /** The farthest a hero can get towards a place this round. */
  function towards(id: string): string | null { const r = route(G, sel, id); if (!r) return null; if (r.cost <= hero(G, sel).actions) return id; for (let i = r.path.length - 1; i >= 0; i--) if (can({ type: 'walk', hero: sel, to: r.path[i] })) return r.path[i]; return null; }
  function press(id: string) {
    if (busy || G.phase !== 'dive' || !up(G, sel)) return; if (ringOf(id) > G.open) { sound('locked'); look(id); tell(sealed(ringOf(id))); return; } if (id === here()) { const first = acts.querySelector<HTMLElement>('[data-f]'); first ? first.click() : sound('locked'); return; }
    const to = towards(id); if (!to) { sound('locked'); look(id); tell(hero(G, sel).actions ? 'There is no way there from here.' : `${name(sel)} has no actions left this round.`); return; }
    if (to === MARKET && warnHome() && sure !== id) { sure = id; sound('locked'); drawCard(); drawActs(); return; } sure = ''; if (ringOf(to) > Math.max(1, ringOf(here())) && danger(G, ringOf(to)).level !== 'ready') return beware(to); void act({ type: 'walk', hero: sel, to });
  }
  /** What walking home now would cost. Asked twice. */
  function warnHome(): string | null { const left = strands(G, sel), last = !G.crew.some(k => k !== sel && up(G, k)), found = G.crew.filter(k => k !== sel && down(G, k) && hero(G, sel).back !== k && ringOf(hero(G, k).at) <= lit(G) && hero(G, k).gems + hero(G, k).relics.length > 0), g = goal(G); return left.length ? `${left.map(name).join(' and ')} will be lost to the dark if you go home now.` : last && found.length ? `${found.map(name).join(' and ')} will be found in the morning, but not the gems they carry.` : last && g.have < g.need ? `You still need ${plural(g.need - g.have, 'more gem')}. Going home ends the night.` : null; }
  const left_ = (r: number) => Math.max(0, BOARD.tasks.open - tasksOn(G, r).filter(taskDone).length), sealed = (r: number) => r > G.open + 1 ? `${RING[r]} is sealed. Open the gates before it first.` : `The gate to ${RING[r]} is shut. Finish ${plural(left_(r - 1), 'more task')} in ${RING[r - 1]} to open it.`;
  function drawCard() {
    if (G.phase !== 'dive') { card.replaceChildren(); return; } const id = aim ?? here(), ring = ringOf(id), x = hero(G, sel); if (ring > Math.max(1, ringOf(here())) && id === GATE[ring - 1]?.to) return gateCard(ring); if (id === MARKET) { const w = warnHome(); card.replaceChildren(h('b', {}, aim ? 'Go home' : 'The Godmarket'), h('p', { class: aim && w ? 'bad' : '' }, aim ? w ?? 'Safe. This hero is done for the night.' : 'The gate is behind you. Choose a place on the map.')); return; }
    const seen = G.seen.includes(id), foe = enemyAt(G, id), o = oddsAt(G, id, sel), kind = G.kinds[id], r = aim ? route(G, sel, aim) : null, spent = G.empty.includes(id), dry = G.gems[ring] === 0;
    const line = !seen ? 'Too dark to see from here.' : foe ? `${FOE[ring as 1 | 2 | 3].name} is awake here. Roll ${fightNeeds(G, ring)} or more to win${G.gems[ring] ? ` ${plural(G.gems[ring] < 0 ? prize(G, sel) : Math.min(prize(G, sel), G.gems[ring]), 'gem')}` : ''}. Miss, and lose ${RULES.fightWounds[ring]} health.` : spent ? 'Empty. Nothing is left here.' : dry ? `No gems are left in ${RING[ring]}.` : `${kind === 'quiet' ? 'A quiet place. No enemies. ' : kind === 'risky' ? 'A risky place, but it pays more. ' : ''}${x.gems >= carry(G, sel) ? 'Your bag is full, so its gems stay here.' : `Finds ${plural(o.finds, 'gem')}.`}${G.gems[ring] > 0 ? ` ${G.gems[ring]} left in ${RING[ring]}.` : ''}${o.relic < 7 ? ` A ${o.relic < 6 ? `${o.relic} or 6` : 6} finds a relic.` : ''}`;
    const eyes = seen && !foe && !spent && !dry && o.enemy + BOARD.team.watch > 0 ? watcher(G, sel, id) : undefined; const todo = tasksOn(G, ring).filter(t => !taskDone(t) && (t.at.includes(id) || (t.id === 'search' && !G.searched.includes(id) && seen))).map(t => t.id === 'lamp' ? 'The great lamp waits for a gem' : t.id === 'key' ? 'The gate key may be here' : 'Not searched yet'), can_ = searchable(G, id);
    card.replaceChildren(h('b', {}, seen ? PLACE[id].name : 'A dark place'), h('p', {}, line), todo.length || G.rests.includes(id) ? h('p', { class: 'todo' }, [...todo, ...(G.rests.includes(id) && seen ? [`Rest here to heal ${BOARD.rest}`] : [])].join('. ')) : '', seen && !foe && !spent && !dry && can_ ? odds(n => n <= o.enemy ? 'bad' : n >= o.gems ? 'good' : false, `${o.enemy ? `Enemy on ${o.enemy} or less` : 'No enemy'}, gems on ${o.gems} or more${eyes ? `. ${name(eyes)} keeps watch` : ''}`) : foe && !aim ? odds(n => n + bonus(G, sel) >= fightNeeds(G, ring) ? 'good' : false, 'Rolls that win') : seen ? h('i', { class: 'look' }, PLACE[id].look) : '', aim ? h('small', {}, r ? r.cost > x.actions ? `${plural(r.cost, 'action')} away. You have ${x.actions}.` : `${plural(r.cost, 'action')} to walk there${blocked(G, sel, id) ? '. It goes round an enemy' : ''}` : blocked(G, sel, id) ? 'An enemy blocks the way' : 'No way there from here') : '');
  }
  const LEVEL = { ready: 'You are ready', dangerous: 'Dangerous for you', deadly: 'Deadly for you' };
  function gateCard(r: Ring) {
    const shut_ = r > G.open, d = danger(G, r); if (shut_) { card.replaceChildren(h('b', {}, `The gate to ${RING[r]}`), h('p', {}, sealed(r))); return; }
    card.replaceChildren(h('b', {}, `${RING[r]}: ${RING_NAME[r]}`), h('p', { class: 'level ' + d.level }, LEVEL[d.level]), h('p', {}, `A hit costs ${d.wounds} health. ${short(d.weakest)} can take ${d.hits}.`), odds(n => n >= d.roll ? 'good' : false, `Win a fight on ${d.roll} or more`));
  }
  /** The warning before a gate. It uses the real odds, and staying is always the first choice. */
  function beware(to: string) {
    const r = ringOf(to) as Ring, d = danger(G, r), left3 = tasksOn(G, r - 1).filter(t => !taskDone(t)), wins = Math.max(0, 7 - d.roll); layer.el.classList.add('dread', d.level); hold(.15, 60000); sound('dark'); let n = 0; const beatOn = () => { if (!layer.el.classList.contains('dread') || gone) return; sound('heart'); rumble(90, d.level === 'deadly' ? .9 : .5); if (n++ < 60) setTimeout(beatOn, d.level === 'deadly' ? 780 : 1150); }; setTimeout(beatOn, 350);
    const calm = () => { layer.el.classList.remove('dread', 'dangerous', 'deadly'); hold(1, 1); backTo = null; shut(); }; backTo = () => { sound('back'); calm(); refocus(start()); };
    open('bd-danger ' + d.level, h('p', { class: 'kicker' }, r <= lit(G) ? `${RING[r]}, inside the sun’s light` : `${RING[r]}, beyond the sun’s light`), h('h2', {}, d.level === 'deadly' ? 'You are not strong enough' : 'This will hurt'), h('div', { class: 'bd-facts' },
      h('div', {}, h('b', {}, wins ? `${wins} in 6` : 'No chance'), odds(x => x >= d.roll ? 'good' : false, `Win on ${d.roll} or more`), h('small', {}, 'to win a fight out there')), h('div', {}, h('b', {}, plural(d.hits, 'hit')), h('span', { class: 'hearts' }, Array.from({ length: hero(G, d.weakest).hp }, (_, i) => svg(HEART, 'heart' + (i < d.wounds ? ' gone' : '')))), h('small', {}, `and ${name(d.weakest).replace('The', 'the')} falls`)), r <= lit(G) ? h('div', {}, h('b', {}, 'Lit'), svg(SUN, 'gem big'), h('small', {}, 'no gems burned for light')) : h('div', {}, h('b', {}, d.light ? plural(law(G).light, 'gem') : 'No light'), svg(GEM, 'gem big'), h('small', {}, d.light ? 'burned for light every round' : 'and 2 health lost every round'))),
      left3.length ? h('p', { class: 'grow' }, `Finish the last task here and everyone fights better: +${BOARD.tasks.strength} for the rest of the night.`) : null,
      h('div', { class: 'bd-row' }, pick('stay', 'Stay and grow stronger', '', () => { calm(); refocus(start()); }, true, 'go'), pick('goAnyway', 'Go anyway', d.level === 'deadly' ? 'You may not come back' : 'Stay close together', () => { calm(); void act({ type: 'walk', hero: sel, to }); })));
  }
  const button = (key: string, label: string, note: string, run: () => void, main = false) => h('button', { class: 'bd-act' + (main ? ' main' : ''), 'data-f': true, 'data-key': key, onclick: () => { if (!busy && performance.now() > settled) run(); }, onfocus: () => { if (key !== 'walk') look(null); } }, h('b', {}, label), note ? h('small', {}, note) : null);
  /** How many actions this hero has left, and what they could do with them. Always on screen. */
  function drawNow() {
    if (G.phase !== 'dive' || !up(G, sel)) { now.replaceChildren(); return; } const x = hero(G, sel), n = x.actions, at = here(), L = legal(G).filter(a => 'hero' in a && a.hero === sel), has = (t: string) => L.some(a => a.type === t), idle = G.crew.filter(k => k !== sel && up(G, k) && hero(G, k).actions), r = aim ? route(G, sel, aim) : null;
    const next = !n ? idle.length ? `Now choose ${idle.map(short).join(' or ')}` : 'End the round to get them back' : aim ? !r ? '' : r.cost > n ? 'Too far for one round' : `Walking there leaves ${n - r.cost || 'none'}` : has('fight') ? 'Fight, or walk away' : at === MARKET ? 'Choose a place to walk to' : has('light') ? 'Light the lamp, or walk on' : has('search') ? 'Search here, or walk on' : has('rest') ? 'Rest here, or walk on' : 'Choose a place to walk to';
    now.classList.toggle('none', !n); now.replaceChildren(h('span', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: Math.max(n, actionsOf(G, sel)) }, (_, i) => h('i', { class: i < n ? 'on' : '' }))), h('b', {}, n ? plural(n, 'action') + ' left' : 'No actions left'), next ? h('small', {}, next) : '');
  }
  let shownActs = '', /** After the game moves on to another hero, a tap meant for the last one does nothing. */ settled = 0;
  function drawActs() {
    drawNow(); if (G.phase !== 'dive') { shownActs = ''; acts.replaceChildren(); return; } const list: [string, string, string, () => void, boolean][] = [], x = hero(G, sel), at = here(), foe = enemyAt(G, at), L = legal(G).filter(a => 'hero' in a && a.hero === sel), has = (t: string) => L.find(a => a.type === t);
    if (aim && aim !== at) { const to = towards(aim); if (to) list.push(['walk', sure === aim ? 'Go home anyway' : aim === MARKET && to === MARKET ? 'Go home' : to === aim ? ringOf(to) > ringOf(at) && ringOf(at) ? 'Go through the gate' : 'Walk here' : 'Walk towards it', plural(route(G, sel, to)!.cost, 'action'), () => press(aim!), true]); }
    else {
      const fight = has('fight'), search = has('search'), slip = has('forgetMe'), glove = has('glove'), kind = has('kindness');
      if (fight) list.push(['fight', 'Fight', bonus(G, sel) ? `Adds ${bonus(G, sel)}${opening(G, sel) ? '. It is off balance' : ''}` : '1 action', () => void act(fight), true]); if (search) list.push(['search', 'Search', x.gems >= carry(G, sel) ? '1 action. Bag full' : '1 action', () => void act(search), true]);
      const guard = has('guard'), call = L.find(a => a.type === 'call' && a.spot === callable(G, sel)[0]), far = partners(G, sel), swap = far.find(q => G.crew.some(k => (k === sel || k === q) && (hero(G, k).gems || hero(G, k).relics.length)));
      if (guard) list.push(['guard', 'Stand guard', `1 action. You take the hit, minus ${guards(sel)}`, () => void act(guard), false]); if (call?.type === 'call') { const who = G.crew.find(q => q !== sel && up(G, q) && hero(G, q).at === call.spot); list.push(['call', 'Call it here', who ? `1 action. It leaves ${short(who)}` : '1 action. It comes to you', () => void act(call), false]); }
      const lamp = has('light'), rest = has('rest'); if (lamp) list.push(['light', 'Light the great lamp', '1 gem, 1 action', () => void act(lamp), !fight && !search]); if (rest) list.push(['rest', 'Rest', `1 action, heals ${Math.min(BOARD.rest, x.max - x.hp)}`, () => void act(rest), false]); if (slip) list.push(['forgetMe', 'Forget Me', `Free, ${x.forgetMe} left`, () => void act(slip), !fight]); if (kind) list.push(['kindness', 'Last Kindness', kindTo(G) === at ? '1 action. It rests, and you win' : '1 action, on the enemy next to here', () => void act(kind), false]); if (glove) list.push(['glove', 'Use the Glove', '1 action', () => void act(glove), false]);
      if (swap) list.push(['trade', 'Trade', 'Free', () => trade(swap), false]);
      for (const a of L) if (a.type === 'lift') list.push(['lift', `Carry ${short(a.friend)}`, '1 action', () => void act(a), !foe]);
    }
    const sig = JSON.stringify(list.map(x => x.slice(0, 3))) + sel; if (sig === shownActs) return; shownActs = sig; acts.replaceChildren(...list.map(a => button(...a)));
  }
  /** Where to begin: what can be done here, or the nearest place worth going to. */
  function start(): HTMLElement | null {
    if (!ready) return endBtn; if (market()) return stall[stood ?? 'A'];
    if (gone || !ready || !up(G, sel)) return endBtn; const x = hero(G, sel), first = acts.querySelector<HTMLElement>('.main'); if (first && !aim) return first; if (!x.actions) return endBtn;
    const best = SPOTS.filter(s => s.ring === ring && s.id !== MARKET && s.id !== here() && searchable(G, s.id) && !enemyAt(G, s.id)).map(s => ({ s, r: route(G, sel, s.id) })).filter(q => q.r).sort((a, b) => a.r!.path.length - b.r!.path.length)[0]; return best ? pin[best.s.id] : GATE[ring] && G.open > ring && G.edge > ring ? gate : here() !== MARKET && MAPS[ring].inn ? pin[MARKET] : endBtn;
  }

  /** The gift a hero holds, and what it cost them. */
  function bargained(k: HeroId) { const x = hero(G, k), lost = x.sold.filter((p): p is HeroId => p !== 'year' && p !== 'past'); return x.god ? `${GIFTS[x.gift ?? x.god].name}.${lost.length ? ` Forgot ${lost.map(q => name(q).replace('The', 'the')).join(' and ')}.` : x.sold.includes('past') ? ' Forgot their own power.' : x.lent ? ' The crew shares the price.' : x.sold.includes('year') ? ' Paid a year.' : ''}${carries(x)}` : `No gift.${carries(x)}`; }
  const carries = (x: { relics: RelicId[] }) => x.relics.length ? ` Carries ${x.relics.map(r => RELICS[r].name).join(' and ')}.` : '';

  /* everything on screen */
  function draw() {
    const g = goal(G), sea = seaNeeds(G), dive = G.phase === 'dive'; layer.el.dataset.phase = G.phase; layer.el.dataset.edge = String(G.edge); layer.el.classList.toggle('rich', g.have >= g.need);
    const over = over_(), safe = G.edge <= lit(G); need.hidden = over; round.replaceChildren(h('b', {}, over ? 'Morning' : market() ? 'The Godmarket' : `Round ${G.round}`), h('span', { class: 'night' }, `Night ${G.night} of ${BOARD.nights}`), h('span', { class: 'sunlight' }, svg(SUN), SUNS[G.sun].short), over || market() ? '' : h('span', { class: 'come' }, sea > 6 ? 'The dark is far out' : safe && G.rises >= BOARD.rises - 1 ? sea <= 1 ? 'Morning comes this round' : `Morning comes on ${sea}${sea < 6 ? ' or more' : ''}` : sea <= 1 ? 'The dark will come in' : `The dark comes in on ${sea}${sea < 6 ? ' or more' : ''}`));
    need.replaceChildren(h('b', {}, gems(`${g.have} of ${g.need}`)), h('span', { class: possible(G) < g.need && !over ? 'bad' : '' }, possible(G) < g.need && !over ? possible(G) >= g.sun ? `Only the sun can be paid: ${g.sun}` : 'Not enough for a bright sun' : `${g.sun} for a bright sun, ${g.debts} for debts`), h('i', { class: 'bar', style: `--k:${Math.min(1, g.have / Math.max(1, g.need))}` }));
    crewEl.replaceChildren(...G.crew.map(k => { const x = hero(G, k), on = k === sel && (dive || market()) && up(G, k), state = x.lost ? 'Lost' : x.home ? 'Home' : x.hp <= 0 ? 'Fallen' : market() ? x.god ? `${GOD[x.god].name}’s gift` : 'No gift' : x.at === MARKET ? 'In the Market' : RING[ringOf(x.at)];
      return h('button', { class: `bd-hero${on ? ' chosen' : ''}${up(G, k) ? '' : x.home ? ' safe' : ' out'}`, 'data-f': up(G, k) || undefined, 'data-key': 'hero-' + k, 'aria-pressed': String(on), style: `--c:${HERO[k].colour}`, onclick: () => { if (!busy) choose(k); }, onfocus: () => look(null) }, on ? h('em', {}, market() ? 'Choosing' : 'Now playing') : x.home || x.lost || x.hp <= 0 ? h('em', {}, state) : null, h('i', { class: 'face', style: `background-image:url(${faceUrl(HERO[k].art)})` }, x.rank ? h('em', { class: 'steps', role: 'img', 'aria-label': `${plural(x.rank, 'step')} on their path` }, 'I'.repeat(x.rank)) : null), h('span', { class: 'who' }, h('b', {}, svg(MARK[k], 'mark'), short(k)), h('small', {}, state), hearts(x.hp, x.max), h('span', { class: 'bag' }, gems(`${x.gems}/${carry(G, k)}`), x.relics.length ? h('span', { class: 'relics' }, plural(x.relics.length, 'relic')) : null), on && x.god ? h('small', { class: 'gift' }, bargained(k)) : null), dive && up(G, k) ? h('span', { class: 'dots', role: 'img', 'aria-label': plural(x.actions, 'action') + ' left' }, Array.from({ length: Math.max(x.actions, actionsOf(G, k)) }, (_, i) => h('i', { class: i < x.actions ? 'on' : '' }))) : null); }));
    omenBtn.hidden = !G.omen || over; if (G.omen) omenBtn.replaceChildren(svg(omenSign(G.omen)), h('span', {}, OMEN[G.omen].name));
    drawPins(); drawRail(); drawTasks();
    for (const k of G.crew) { const x = hero(G, k); token[k].classList.toggle('chosen', k === sel && (dive || market()) && up(G, k)); token[k].classList.toggle('down', down(G, k)); token[k].classList.toggle('lost', x.lost); token[k].classList.toggle('home', x.home); token[k].classList.toggle('guard', x.guard); where[k] = x.at; } awake = [...G.awake]; place(); stage.look_({ tide: lookOf(ring).tide });
    const c = dive ? coming(G) : [], hits = c.filter(x => x.type === 'strike' && x.wounds), held = c.some(x => x.type === 'strike' && !x.wounds && hero(G, x.hero).guard), light = c.reduce((n, x) => n + (x.type === 'light' ? x.cost : 0), 0), dark = c.some(x => x.type === 'dark' && x.heroes.length), idle = G.crew.some(k => up(G, k) && hero(G, k).actions), low = G.crew.filter(k => { const x = hero(G, k); return !x.lost && !x.home && !x.mask && x.at !== MARKET && ringOf(x.at) === G.edge; }), wet = dive && !safe && sea <= 6 && low.length > 0, prey = c.find(x => x.type === 'hunt' && x.to === hero(G, x.hero).at), warn = [wet ? `${sea <= 1 ? 'The dark hits' : `On ${sea}${sea < 6 ? ' or more' : ''}, the dark hits`} ${low.map(short).join(' and ')}: 2 health${low.some(k => hero(G, k).gems || hero(G, k).relics.length) ? ' and everything they carry' : ''}` : '', hits.length ? hits.map(x => x.type === 'strike' ? `${short(x.hero)} loses ${x.wounds} health` : '').join('. ') : '', prey?.type === 'hunt' ? `An enemy reaches ${short(prey.hero)}` : '', dark ? 'No light: 2 health lost' : '', light ? `Burns ${plural(light, 'gem')} for light` : '', held && !hits.length ? 'The guard holds' : ''].filter(Boolean);
    endBtn.hidden = !dive && !market(); endBtn.classList.toggle('ready', !idle && dive); if (market()) endBtn.replaceChildren(h('b', {}, 'Set out'), h('small', {}, 'Through the gate, to Ring 1')); else endBtn.replaceChildren(h('b', {}, sureEnd ? 'Press again to end' : 'End round'), h('small', { class: hits.length || dark || wet ? 'bad' : '' }, warn.join('. ') || (sea > 6 ? 'The dark can’t come in yet' : safe && G.rises >= BOARD.rises - 1 ? 'The light holds. Morning is close' : 'Then the dark rolls a die')));
    look(aim && aim !== here() ? aim : null); drawHint(); write(KEY, G.phase === 'end' ? null : G);
    room(); if (dive && !busy) announce();
  }
  function drawPins() {
    const dive = G.phase === 'dive'; for (const g of IDS) { stall[g].hidden = !market(); if (g in GOD) stall[g].classList.toggle('sold', G.crew.some(k => hero(G, k).god === g)); } gate.hidden = !ring; if (market()) { pins.classList.remove('off'); for (const s of SPOTS) pin[s.id].hidden = true; gate.hidden = true; lookStall(stood); return; }
    pins.classList.toggle('off', !ring || !['dive', 'fight', 'pain', 'page'].includes(G.phase));
    for (const s of SPOTS) {
      const el = pin[s.id], home = s.id === MARKET, there = home ? ring > 0 && !!MAPS[ring].inn : s.ring === ring, r = there && dive && up(G, sel) ? route(G, sel, s.id) : null, seen = home || G.seen.includes(s.id), jobs = there && !home ? tasksOn(G, s.ring).filter(t => !taskDone(t) && t.at.includes(s.id)) : [];
      el.hidden = !there; if (!there) continue; el.classList.toggle('near', !!r && r.cost <= hero(G, sel).actions); el.classList.toggle('here', s.id === here()); el.classList.toggle('spent', !home && seen && !searchable(G, s.id)); el.classList.toggle('dark', !seen); el.classList.toggle('job', jobs.length > 0); el.classList.toggle('rest', seen && G.rests.includes(s.id)); for (const kind of ['quiet', 'risky']) el.classList.toggle(kind, seen && G.kinds[s.id] === kind);
      if (!home) el.querySelector('.label')!.textContent = seen ? PLACE[s.id].name : 'A dark place'; el.setAttribute('aria-label', home ? 'Home, the Godmarket' : (seen ? PLACE[s.id].name : 'A dark place') + (jobs.length ? ', part of a task' : ''));
    }
    const g = GATE[ring], open_ = g && G.open > ring, lvl = g ? danger(G, ring + 1).level : 'ready'; gate.hidden = !g || G.edge <= ring; if (g) { gate.className = `bd-pin gate ${open_ ? 'open ' + lvl : 'shut'}${aim === g.to ? ' aim' : ''}${over === 'gate' ? ' over' : ''}`; gate.querySelector('.label')!.textContent = open_ ? `${RING[ring + 1]}: ${lvl}` : `Gate: ${plural(left_(ring), 'task')} to go`; gate.setAttribute('aria-label', gate.querySelector('.label')!.textContent!); }
  }
  /** One button for each ring, so you can look at any of them. */
  function drawRail() {
    const dive = G.phase === 'dive'; rail.hidden = !dive; if (!dive) return;
    rail.replaceChildren(...([3, 2, 1] as Ring[]).map(r => { const shut_ = r > G.open, sunk = r > G.edge, shines = r <= lit(G), who = G.crew.filter(k => up(G, k) && ringFor(k) === r), lvl = r > 1 ? danger(G, r).level : 'ready'; return h('button', { class: `bd-ring${r === ring ? ' on' : ''}${shut_ ? ' shut' : ' ' + lvl}${sunk ? ' sunk' : ''}${shines ? ' lit' : ''}`, 'data-f': true, 'data-key': 'ring-' + r, 'aria-label': `${RING[r]}${sunk ? ', taken by the dark' : shut_ ? ', shut' : ''}${shines ? ', lit by the sun' : ''}`, onclick: () => { if (busy) return; if (sunk || shut_) { sound('locked'); tell(sunk ? `The dark has taken ${RING[r]}.` : sealed(r)); return; } if (r === ring) { follow(ground(here(), ring), close()); return; } void (async () => { busy = true; layer.el.classList.add('busy'); aim = null; await view(r, true); if (gone) return; busy = false; layer.el.classList.remove('busy'); look(null); refocus(rail.querySelector<HTMLElement>(`[data-key=ring-${r}]`)); })(); } }, h('b', {}, String(r)), sunk ? h('small', {}, 'Dark') : shut_ ? svg(LOCK, 'lock') : h('span', { class: 'who' }, who.map(k => h('i', { style: `background:${HERO[k].colour}` })))); }));
  }
  function drawTasks() {
    const r = Math.max(1, ring), list = tasksOn(G, r), n = list.filter(taskDone).length; tasksEl.hidden = !ring || !['dive', 'fight', 'pain', 'page'].includes(G.phase); if (tasksEl.hidden) return;
    tasksEl.replaceChildren(h('h3', {}, `${RING[r]}: ${RING_NAME[r]}`), list.length && n >= list.length ? '' : list.length ? h('ul', {}, list.map(t => h('li', { class: taskDone(t) ? 'done' : '' }, h('i', { class: 'tick' }), h('span', {}, TASK[t.id](t.need, r)), t.need > 1 && !taskDone(t) ? h('b', {}, `${t.have}/${t.need}`) : null))) : h('p', {}, 'No gate beyond this one. Not yet.'), list.length ? h('p', { class: 'reward' }, n >= list.length ? `Everyone is stronger: +${strength(G)} in fights` : n >= BOARD.tasks.open || G.open > r ? 'The gate is open. Finish every task to grow stronger' : `Finish ${plural(BOARD.tasks.open - n, n ? 'more' : 'task', n ? 'more' : 'tasks')} to open the gate`) : '');
  }
  function choose(k: HeroId) {
    if (market()) { if (k !== sel) sound('hero' + k); sel = k; draw(); if (inside) visit(inside); else refocus(crewEl.querySelector<HTMLElement>(`[data-key=hero-${k}]`)); return; }
    if (!up(G, k) || k === sel) { if (k === sel) { if (ring !== ringFor(k)) void turnTo(k); else { follow(ground(here(), ring), close()); refocus(start()); } } return; } sound('hero' + k); void turnTo(k);
  }
  /** Moves the camera, and the whole map if needed, to a hero. */
  async function turnTo(k: HeroId) { sel = k; aim = null; sureEnd = false; busy = true; layer.el.classList.add('busy'); if (ringFor(k) !== ring) await view(ringFor(k), true); else follow(ground(here(), ring)); if (gone) return; busy = false; layer.el.classList.remove('busy'); draw(); refocus(start()); }
  let turnGone = 0;
  let lastSel: HeroId | null = null;
  function announce() {
    if (!up(G, sel)) return; const n = hero(G, sel).actions, spent = !G.crew.some(k => up(G, k) && hero(G, k).actions), now_ = `${G.round}${spent ? 'spent' : sel}`; if (now_ === turnOf || (G.crew.length < 2 && !spent)) { lastSel = sel; return; }
    const was = lastSel && lastSel !== sel && up(G, lastSel) && !hero(G, lastSel).actions && turnOf.startsWith(String(G.round)) ? lastSel : null; turnOf = now_; lastSel = sel; turnEl.style.setProperty('--c', HERO[sel].colour);
    turnEl.replaceChildren(h('i', { style: `background-image:url(${faceUrl(HERO[sel].art)})` }), h('b', {}, spent ? 'No actions left' : `${name(sel)}’s turn`), h('span', {}, spent ? 'End the round to get them back' : `${was ? `${short(was)} is done. ` : ''}${plural(n, 'action')} left`)); turnEl.classList.remove('on'); void turnEl.offsetWidth; turnEl.classList.add('on'); clearTimeout(turnGone); turnGone = window.setTimeout(() => turnEl.classList.remove('on'), spent ? 1900 : 1600);
  }

  /* learning by playing: one line, the first time it matters */
  function wants(): HintId | null {
    if (G.phase !== 'dive') return null; const x = hero(G, sel), g = goal(G), on = (id: HintId, yes: boolean) => yes && !told.has(id), at = here(), ring = ringOf(at), idle = G.crew.filter(k => up(G, k) && hero(G, k).actions);
    /* with nothing left to do, only the way forward matters */ if (!idle.length) return on('end', true) ? 'end' : null; if (!x.actions) return on('next', !enemyAt(G, at)) ? 'next' : null;
    if (on('fallen', G.crew.some(k => down(G, k)) && !alone(G))) return 'fallen'; if (on('enemy', enemyAt(G, at) && x.actions > 0)) return 'enemy'; if (on('help', enemyAt(G, at) && helpers(G, sel).length > 0)) return 'help'; if (on('call', callable(G, sel).some(id => G.crew.some(q => q !== sel && up(G, q) && hero(G, q).at === id)) && x.actions > 0)) return 'call'; if (on('trade', partners(G, sel).length > 0 && partners(G, sel).some(q => hero(G, q).gems + x.gems > 0))) return 'trade'; if (on('enough', g.have >= g.need)) return 'enough'; if (on('full', at !== MARKET && x.gems >= carry(G, sel))) return 'full'; if (on('dark', ring > lit(G))) return 'dark'; if (on('lit', ring > 1 && ring <= lit(G))) return 'lit'; if (on('gate', ring <= 1 && G.open > 1)) return 'gate'; if (on('tasks', at !== MARKET && G.searched.length > 0)) return 'tasks';
    if (on('walk', at === MARKET && x.actions > 0)) return 'walk'; if (on('search', can({ type: 'search', hero: sel }))) return 'search'; if (on('sea', seaNeeds(G) <= 6)) return 'sea'; if (on('follow', G.awake.length > 0 && !enemyAt(G, at))) return 'follow'; if (on('deeper', G.gems[1] === 0 && ring <= 1 && G.edge > 1 && G.open > 1)) return 'deeper'; return null;
  }
  function drawHint() { hintNow = wants(); hint.classList.toggle('on', !!hintNow); layer.el.classList.toggle('teaching', !!hintNow); hint.textContent = hintNow ? HINT[hintNow].text : ''; layer.el.querySelectorAll('.hinted').forEach(e => e.classList.remove('hinted')); if (hintNow && HINT[hintNow].glow) layer.el.querySelectorAll(HINT[hintNow].glow).forEach(e => e.classList.add('hinted')); }
  function learned() { if (hintNow) { told.add(hintNow); write(SEEN, [...told]); hintNow = null; } }

  /* showing what happened */
  const pauseFor = (ms: number) => new Promise<void>(r => { const t = setTimeout(done, beat(ms)); function done() { clearTimeout(t); hurry = null; r(); } hurry = done; });
  let sayGone = 0; function tell(text: string, ms = 2200) { says.textContent = text; says.classList.add('on'); clearTimeout(sayGone); sayGone = window.setTimeout(() => says.classList.remove('on'), beat(ms)); }
  async function say(text: string, ms = 1100) { tell(text, ms + 500); await pauseFor(ms); }
  function pop(k: HeroId, text: string, cls = '') { const el = h('span', { class: 'bd-pop ' + cls }, text); token[k].append(el); setTimeout(() => el.remove(), 1500); }
  /** The camera goes down into a place, and back up again. */
  let before_: Cam | null = null;
  function zoom(id: string | null) { if (!id || id === MARKET) { if (before_) { void stage.fly(before_, beat(700)); before_ = null; } layer.el.classList.remove('close'); return; } const w = MAPS[ringOf(id)].spot[id]; before_ ??= { ...stage.aimed }; layer.el.classList.add('close'); void stage.fly({ x: (w.sign[0] + w.ground[0]) / 2, y: (w.sign[1] + w.ground[1]) / 2 + .01, zoom: tall() ? ring === 1 ? 2.6 : 1.7 : ring === 1 ? 2.9 : 1.9 }, beat(750)); }
  /** Whoever you are facing stands up inside the scene. */
  const facing = (r: 1 | 2 | 3) => stage.show(FOE[r].art, () => { const W = innerWidth, H = innerHeight; if (tall()) { const w = Math.min(W * .86, H * .5 * .75); return { x: (W - w) / 2, y: H * .07, w, h: w / .75 }; } const hh = H * .84; return { x: W * .34 - hh * .375, y: H * .1, w: hh * .75, h: hh }; });
  /** Brings the right ring on screen before something happens there. */
  async function see(id: string) { const r = Math.max(1, ringOf(id)) as Ring; if (r !== ring) await view(r, true); }
  function run(el: HTMLElement[], pts: Point[], ms: number, cam: boolean) {
    return new Promise<void>(done => { const t0 = performance.now(); let over_ = false; const end = () => { if (over_) return; over_ = true; hurry = null; for (const e of el) { const s = stand.get(e); if (s) s.p = pts[pts.length - 1]; } lights(); done(); }; hurry = end; if (!settings.motion) return void setTimeout(end, 30);
      const go = () => { if (over_ || gone) return end(); const q = Math.min(1, (performance.now() - t0) / ms), f = q * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, p: Point = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; for (const e of el) { const s = stand.get(e); if (s) { s.p = p; s.dx *= .9; } } if (cam && stage.zoom > stage.whole * 1.08) stage.aim({ x: p[0], y: p[1] }); lights(); if (q >= 1) end(); else requestAnimationFrame(go); }; go(); });
  }
  /** A walk is one steady movement, with a footstep for every place passed. */
  async function glide(els: HTMLElement[], path: string[], from: string, cam = true) {
    for (const e of els) e.classList.add('walking');
    const parts = journey(from, path), feet = Math.max(1, Math.round(path.length / parts.length));
    for (const part of parts) {
      if (part.on !== ring) { for (const e of els) { const s = stand.get(e); if (s) { s.on = part.on; s.p = part.pts[0]; } } await view(part.on); for (const e of els) stand.set(e, { on: part.on, p: part.pts[0], dx: 0 }); }
      const ms = beat(Math.max(420, Math.min(2600, lengthOf(part.pts) * (part.on === 1 ? 5200 : 2600)))); let walking = true; void (async () => { for (let n = 0; n < feet && walking && !gone; n++) { sound('step'); await wait(ms / feet); } })(); await run(els, part.pts, ms, cam); walking = false;
    }
    for (const e of els) e.classList.remove('walking');
  }
  async function showRoll(e: Extract<BEvent, { type: 'roll' }>, verdict: string, good: boolean | null) {
    const at = e.hero ? where[e.hero] : null, ring = at ? ringOf(at) as 1 | 2 | 3 : 1, sea = e.why === 'sea', fight = e.why === 'fight', plus = e.bonus ? ` + ${e.bonus}` : '', box = h('div', { class: 'dice' });
    rollEl.replaceChildren(...[fight ? null! : svg(at ? PLACE[at].icon : DARK, 'big'), h('h3', {}, sea ? 'The dark rolls' : fight ? FOE[ring].name : PLACE[at!].name), h('p', {}, sea ? e.need - e.bonus > 6 ? 'It is too early to come in' : e.need - e.bonus <= 1 ? 'Nothing keeps it out there now' : `It comes in on ${Math.max(1, e.need - e.bonus)}${e.need - e.bonus < 6 ? ' or more' : ''}` : fight ? `${name(e.hero!)} needs ${e.need} or more${e.bonus ? `, and adds ${e.bonus}` : ''}` : `${name(e.hero!)} searches`), box, h('b', { class: 'verdict' })].filter(Boolean)); if (fight) facing(ring); rollEl.className = 'bd-roll on ' + e.why;
    await rollDie(box, e.value, false, f => { hurry = f; }); hurry = null; const v = rollEl.querySelector('.verdict')!; v.textContent = (plus && fight ? `${e.value}${plus} = ${e.value + e.bonus}. ` : '') + verdict; v.classList.add('on', good === null ? 'flat' : good ? 'good' : 'bad'); sound(good === null ? 'nothing' : good ? 'good' : sea ? 'sea' : 'hurt'); if (fight) stage.blow(good ? 'slain' : 'strike'); await pauseFor(1150); rollEl.className = 'bd-roll'; if (fight) stage.leaveFigure(); await wait(settings.motion ? 120 : 0);
  }
  async function show(events: BEvent[], before: BState) {
    for (const [i, e] of events.entries()) { if (gone) return; const next = events[i + 1];
      if ('hero' in e && e.hero && e.type !== 'walked' && e.type !== 'home' && e.type !== 'lost' && e.type !== 'swept' && e.type !== 'maskWake' && e.type !== 'hunts' && where[e.hero] !== MARKET && G.phase !== 'choose') await see(where[e.hero]);
      switch (e.type) {
        case 'walked': { const els = [token[e.hero], ...(e.friend ? [token[e.friend]] : [])]; const from = where[e.hero]; await see(from); await glide(els, e.path, from); where[e.hero] = e.path[e.path.length - 1]; if (e.friend) where[e.friend] = where[e.hero]; place(); if (e.fled && before.awake.includes(from)) await say(`${FOE[ringOf(from) as 1 | 2 | 3].name} is still there.`, 700); break; }
        case 'seen': for (const id of e.spots) { pin[id].classList.remove('dark'); pin[id].classList.add('fresh'); setTimeout(() => pin[id].classList.remove('fresh'), 900); } sound('focus'); break;
        case 'roll': if (e.why === 'search') { zoom(where[e.hero!]); await showRoll(e, next?.type === 'reread' ? 'Not this time.' : e.found === 'enemy' ? 'Something wakes.' : e.found === 'nothing' ? NOTHING[(e.value + G.round) % NOTHING.length] : next?.type === 'relic' ? 'A relic!' : 'Gems!', next?.type === 'reread' ? null : e.found === 'enemy' ? false : e.found === 'glow' ? true : null); } else if (e.why === 'fight') { zoom(where[e.hero!]); const won = e.value + e.bonus >= e.need; await showRoll(e, won ? 'It falls.' : 'You miss.', won); } else { zoom(null); const up_ = e.value + e.bonus >= e.need; await showRoll(e, up_ ? 'It comes in!' : 'It waits.', !up_); } break;
        case 'enemy': awake.push(e.spot); place(); sound('enemy'); rumble(140, .8); facing(ringOf(e.spot) as 1 | 2 | 3); await say(`${FOE[ringOf(e.spot) as 1 | 2 | 3].name} wakes up beside ${name(e.hero).replace('The', 'the')}.`, 1500); stage.leaveFigure(); mood(ring); break;
        case 'drawn': case 'called': { const el = foes.get(e.from); if (el) { foes.delete(e.from); foes.set(e.to, el); } awake = awake.map(x => x === e.from ? e.to : x); if (e.type === 'called') sound('hero' + e.hero); zoom(null); if (el) await glide([el], e.path, e.from, false); place(); sound('enemy'); rumble(140, .8); await say(e.type === 'called' ? `It turns, and comes for ${name(e.hero).replace('The', 'the')}. It is off balance.` : `The noise brings ${FOE[ringOf(e.to) as 1 | 2 | 3].name.replace('The', 'the')} back to ${name(e.hero).replace('The', 'the')}.`, 1500); mood(ring); break; }
        case 'guards': sound('block'); pop(e.hero, 'On guard', 'gold'); token[e.hero].classList.add('guard'); await pauseFor(600); break;
        case 'guarded': sound('block'); pop(e.hero, `Guard: −${e.off}`, 'gold'); await pauseFor(600); break;
        case 'fightLost': if (G.off.some(o => o.at === where[e.hero]) && G.crew.some(k => k !== e.hero && up(G, k) && hero(G, k).actions)) tell('It is off balance. The next friend hits harder.', 2200); break;
        case 'gems': if (e.count) { sound('gem'); pop(e.hero, `+${plural(e.count, 'gem')}`, 'gold'); await pauseFor(600); const ring = ringOf(where[e.hero]); if (G.gems[ring] === 0 && before.gems[ring]) await say(`That was the last gem in ${RING[ring]}.`, 1300); } else await say(e.reason === 'hands-full' ? 'Your bag is full. The gems stay here.' : 'No gems are left here.'); break;
        case 'relic': sound('win'); await say(`${name(e.hero)} finds ${RELICS[e.relic].name}. Bring it home: it can pay up to ${plural(RELIC[e.relic].size, 'debt')}.`, 2300); break;
        case 'fightWon': awake = awake.filter(x => x !== where[e.hero]); place(); sound('win'); if (e.ate) await say(`${name(e.hero)} eats a gem, and wins anyway.`); break;
        case 'devoured': pop(e.hero, 'Stronger: +1 in fights', 'gold'); await pauseFor(500); break;
        case 'reread': sound('I'); await say('Ilien turns the hour back. Search again.', 1200); break;
        case 'stood': sound('ignite'); stage.flash(); pop(e.hero, 'Back to full health', 'gold'); await say(`Ansel’s last stitch holds. ${name(e.hero)} stands up again.`, 1600); break;
        case 'slipped': awake = awake.filter(x => x !== e.spot); place(); sound('calm'); await say(e.how === 'kindness' ? 'The Bearer lays it to rest. It looks grateful.' : e.how === 'forgetMe' ? 'It forgets the Lacuna was ever there, and goes.' : 'The Bearer gives it 2 wounds. It dies.'); break;
        case 'strikes': sound('enemy'); await say(`${FOE[ringOf(e.spot) as 1 | 2 | 3].name} hits ${name(e.hero).replace('The', 'the')}.`, 700); break;
        case 'wound': sound(e.cause === 'pain' ? 'pain' : 'hurt'); rumble(120, .7); pop(e.hero, `−${e.count} health`, 'red'); token[e.hero].classList.add('shake'); setTimeout(() => token[e.hero].classList.remove('shake'), 400); await pauseFor(700); break;
        case 'blocked': sound('block'); pop(e.hero, hero(before, e.hero).gift === 'A' ? 'Ansel takes the hit' : 'It does nothing'); await pauseFor(700); break;
        case 'fell': sound('fall'); token[e.hero].classList.add('down'); await say(`${name(e.hero)} falls.`, 1200); break;
        case 'healed': sound('good'); pop(e.hero, `+${e.count} health`, 'gold'); await pauseFor(400); break;
        case 'lifted': sound('step'); await say(`${name(e.hero)} lifts ${name(e.friend).replace('The', 'the')}. Each action now walks 1 place.`, 1300); break;
        case 'light': pop(e.hero, e.free ? 'Ansel’s lantern lights the way' : `${plural(e.cost, 'gem')} burned for light`, 'gold'); sound('ignite'); await pauseFor(800); break;
        case 'dark': await say(`There is no light in ${RING[e.ring]}.`, 900); break;
        case 'hunts': { const el = foes.get(e.from); if (el) { foes.delete(e.from); foes.set(e.to, el); awake = awake.map(x => x === e.from ? e.to : x); await see(e.to); await glide([el], e.path, e.from, false); place(); await say(`${FOE[ringOf(e.to) as 1 | 2 | 3].name} follows ${name(e.hero).replace('The', 'the')}.`, 700); } break; }
        case 'task': { const t = tasksEl.querySelectorAll('li')[tasksOn(G, e.task.ring).findIndex(x => x.id === e.task.id)]; drawTasks(); drawPins(); const li = tasksEl.querySelectorAll('li')[tasksOn(G, e.task.ring).findIndex(x => x.id === e.task.id)] ?? t; li?.classList.add('fresh'); sound(taskDone(e.task) ? 'good' : 'gem'); if (taskDone(e.task)) await say(e.task.id === 'key' ? `${name(e.hero)} finds the gate key!` : e.task.id === 'lamp' ? 'The great lamp burns again.' : e.task.id === 'beat' ? 'Task done: the streets are quieter.' : 'Task done: you know this ring now.', 1500); break; }
        case 'opened': { zoom(null); const g = MAPS[(e.ring - 1) as Ring].out; if (g && ring === e.ring - 1) { const was = { ...stage.aimed }; await stage.fly({ x: g.sign[0], y: g.sign[1], zoom: tall() ? 2.2 : 2.3 }, beat(900)); drawPins(); sound('open'); rumble(400, .8); stage.shakeBy(.5); await say(`The gate to ${RING[e.ring]} opens.`, 2000); void stage.fly(was, beat(800)); } else await say(`The gate to ${RING[e.ring]} opens.`, 1500); drawRail(); break; }
        case 'stronger': sound('enough'); stage.flash(); for (const k of G.crew) if (up(G, k)) pop(k, '+1 in every fight', 'gold'); await say('Every task here is done. The whole crew grows stronger.', 2100); break;
        case 'lit': zoom(e.spot); sound('ignite'); stage.look_({ bright: 1.35 }); pop(e.hero, 'The lamp takes the gem', 'gold'); await pauseFor(1500); stage.look_({ bright: 1 }); break;
        case 'rested': sound('calm'); await say(`${name(e.hero)} rests a while.`, 800); break;
        case 'nothing': break;
        case 'seaRises': sound('sea'); rumble(500, .9); if (G.crew.some(k => ringOf(where[k]) === e.ring)) await see(`${e.ring}:0`); if (ring === e.ring) { void stage.fly({ x: .5, y: .5, zoom: stage.whole }, beat(1200)); stage.look_({ tide: 1.25 }); stage.shakeBy(.6); await pauseFor(1500); } layer.el.dataset.edge = String(e.ring - 1); awake = awake.filter(x => ringOf(x) !== e.ring); place(); await say(`The dark takes ${RING[e.ring]}.`, 1500); break;
        case 'lightHolds': { sound('ignite'); stage.flash(); if (G.crew.some(k => !hero(before, k).home && !hero(before, k).lost)) await see(`${Math.max(1, lit(before))}:0`); stage.look_({ bright: 1.4 }); await say(e.last ? 'The light holds, and the night is over.' : `The light holds. ${RING[e.ring]} is safe.`, 1700); stage.look_({ bright: 1 }); break; }
        case 'found': await say(`${name(e.hero)} is found in the morning${e.dropped ? ', with empty hands' : ''}.`, 1500); break;
        case 'rose': sound('enough'); stage.flash(); await pauseFor(500); break;
        case 'dawns': sound(e.sun === 'out' ? 'defeat' : e.sun === 'bright' ? 'enough' : 'toll'); stage.look_({ sun: GLOW[e.sun] }); if (e.sun !== 'out') stage.flash(); await pauseFor(900); break;
        case 'swept': sound('swept'); where[e.hero] = e.to; await say(`${name(e.hero)} is swept back towards the city${e.dropped ? ' and drops everything' : ''}.`, 1300); place(); break;
        case 'maskWake': where[e.hero] = MARKET; place(); sound('calm'); await say(`${name(e.hero)} wakes in the Market. Nobody remembers how.`, 1400); break;
        case 'home': sound('home'); token[e.hero].classList.add('home'); await say(`${name(e.hero)} is home.`, 700); break;
        case 'lost': sound('defeat'); token[e.hero].classList.add('lost'); await say(`${name(e.hero)} is lost.`, 1400); break;
        case 'round': sound('round'); break; case 'burned': sound('gem'); break; case 'paid': sound('pay'); break; case 'sold': sound('pay'); break; default: break;
      } }
    zoom(null);
  }
  async function act(a: BAction) {
    if (busy) return; learned(); sureEnd = false; busy = true; layer.el.classList.add('busy'); says.classList.remove('on'); hint.classList.remove('on'); aim = null; drawWay(); panel.className = 'bd-panel'; const before = G, r = play(G, a); G = r.state; write(KEY, G.phase === 'end' ? null : G); if (a.type !== 'burn' && a.type !== 'pay' && a.type !== 'sell') await show(r.events, before); else sound(a.type === 'burn' ? 'gem' : 'pay');
    if (gone) return; const was = hero(G, sel); /* move on to the next hero who can still act */ if (G.phase === 'dive' && (!up(G, sel) || (!was.actions && !(enemyAt(G, was.at) && legal(G).some(q => q.type === 'forgetMe'))))) { const free = G.crew.find(k => up(G, k) && hero(G, k).actions); if (free) { if (free !== sel) settled = performance.now() + 650; sel = free; } else if (!up(G, sel)) sel = G.crew.find(k => up(G, k)) ?? sel; }
    if (a.type === 'setOut') { sel = up(G, sel) ? sel : G.crew[0]; const p0 = square().stall.out.ground, gate_ = square().stall.out.sign; void stage.fly({ x: p0[0], y: p0[1], zoom: 2 }, beat(900)); await Promise.all(G.crew.map(k => run([token[k]], [stand.get(token[k])!.p, p0, gate_], beat(1000), false))); } if (wanted() !== ring) await view(wanted(), a.type !== 'setOut' && (ring === 0 || wanted() === 0)); if (gone) return; busy = false; layer.el.classList.remove('busy'); step();
  }
  /** After anything happens: the next question, or back to the map. */
  function step() {
    draw(); const p = G.phase; if (p === 'dive' && !warned && possible(G) < goal(G).need) { warned = true; const g = goal(G), half = Math.ceil(sunNeeds(G) / 2); tell(possible(G) >= g.sun ? `There aren’t enough gems left for everything. ${plural(g.sun, 'gem')} still ${g.sun === 1 ? 'makes' : 'make'} the sun bright.` : possible(G) >= half ? `There aren’t enough gems left for a bright sun. ${half} would keep Ring 1 lit.` : 'There are hardly any gems left. Even one keeps the sun alive.', 5200); }
    if (p === 'bargain') { shut(); void stage.aim(camOf(0)); refocus(start()); if (waking) { waking = false; omenCard(true); } } else if (p === 'fight') failed(); else if (p === 'pain') painful(); else if (p === 'page') page(); else if (p === 'choose') { if (!G.choosing!.pool && !G.choosing!.relics.length && !G.choosing!.credit) void act({ type: 'finish' }); else morning(); } else if (p === 'dawn') daybreak(); else if (p === 'end') finish(); else { shut(); if (up(G, sel) && ring) { const p = ground(here(), ring), q = stage.project(p[0], p[1]); if (q.x < W() * .12 || q.x > W() * .88 || q.y < innerHeight * .14 || q.y > innerHeight * (1 - stage.cover.bottom)) follow(p); } refocus(start()); }
  }
  function endRound() { if (busy) return; if (market()) return enter('out'); const idle = G.crew.filter(k => up(G, k) && hero(G, k).actions > 0 && hero(G, k).at !== MARKET); if (idle.length && !sureEnd) { sureEnd = true; sound('locked'); draw(); tell(`${idle.map(name).join(' and ')} can still act.`, 2600); return; } sureEnd = false; void act({ type: 'endRound' }); }

  /* questions */
  function open(cls: string, ...kids: (Node | null)[]) { panel.className = 'bd-panel open ' + cls; panel.replaceChildren(...kids.filter(x => x !== null)); map.inert = true; for (const e of hud) e.inert = true; layer.el.classList.add('asking'); refocus(panel.querySelector<HTMLElement>('[data-first]') ?? panel.querySelector<HTMLElement>('[data-f]')); }
  function shut() { panel.className = 'bd-panel'; panel.replaceChildren(); map.inert = false; for (const e of hud) e.inert = false; layer.el.classList.remove('asking'); }
  const pick = (key: string, label: string, note: string, run: () => void, first = false, cls = '') => h('button', { class: 'bd-act ' + cls, 'data-f': true, 'data-key': key, 'data-first': first || undefined, onclick: () => { if (!busy) run(); } }, h('b', {}, label), note ? h('small', {}, note) : null);
  /** What you are looking at in the Market. Looking costs nothing, and nothing opens by itself. */
  function lookStall(g: StallId | null, keys = false) {
    if (!ready || !market() || inside) return; stood = g; for (const x of IDS) stall[x].classList.toggle('aim', x === g); const k = sel, x = hero(G, k), t = g && g in GOD ? GOD[g as GodId] : null, owner = t && G.crew.find(q => hero(G, q).god === g), go = goal(G);
    const say: [string, string, string] = !g ? ['', '', ''] : shutUp(g) ? [CLOSED[g].name, `${CLOSED[g].look} This shrine is closed.`, ''] : t ? [`${t.name}, ${t.title}`, owner ? `Has already sold a gift to ${name(owner).replace('The', 'the')}.` : giftOf(g as GodId), owner ? '' : 'Visit'] : g === 'sun' ? ['The sun', `${SUNS[G.sun].now} Bring ${go.sun} gems for a bright sun tomorrow. The gods are owed ${go.debts}.`, ''] : g === 'home' ? ['Home', 'Back to the main menu. Your night waits for you here.', 'Go home'] : g === 'crew' && G.night > 1 ? ['The lodge', 'Your heroes slept here. Everyone is rested.', ''] : g === 'crew' ? ['The lodge', G.crew.some(q => hero(G, q).god) ? 'Change your heroes. Gifts already bought stay behind.' : 'Your heroes rest here. Change who goes with you.', 'Change heroes'] : ['The gate', G.crew.every(q => !hero(G, q).god) ? 'Nobody has a gift. You can go without one.' : 'Ring 1 is on the other side.', '']; endBtn.classList.toggle('ready', g === 'out');
    card.replaceChildren(...(g ? [h('b', {}, say[0]), h('p', {}, say[1])] : [h('p', {}, x.god ? `${name(k)} has ${GOD[x.god].name}’s gift.` : 'Point at anything to see what it is.')])); shownActs = ''; acts.replaceChildren(...(g && say[2] ? [button('enter', say[2], '', () => enter(g), true)] : []));
    if (g && keys && device !== 'mouse' && device !== 'touch' && !busy) { const p = square().stall[g].sign; reveal(p); }
  }
  const giftOf = (g: GodId) => GIFTS[offer(G, g)].text;
  function enter(g: StallId) {
    if (busy || !market()) return; if (g === 'out') { sound('step'); void act({ type: 'setOut' }); return; } if (g === 'home') { sound('step'); quit(leave); return; } if (g === 'crew' && G.night > 1) { sound('locked'); lookStall(g); return; } if (g === 'crew') { sound('step'); const now = G; quit(() => openCrew(stage, leave, () => void startBoard(stage, now, leave), G.crew)); return; } if (g === 'sun') { sound('toll'); stage.flash(); lookStall(g); return; }
    if (shutUp(g) || G.crew.some(q => hero(G, q).god === g)) { sound('locked'); lookStall(g); return; } visit(g as GodId);
  }
  /** Walk up to one god. The heroes stay at the bottom, so anyone can step forward, and leaving is always there. */
  function visit(g: GodId) {
    const t = GOD[g], first = inside !== g, k = sel, x = hero(G, k), L = legal(G).filter(a => a.type === 'buy' && a.hero === k && a.god === g); inside = g; stood = g; const p = square().stall[g].sign;
    if (first) { sound(g); hold(.35, 1600); stage.aim({ x: p[0] + (upright() ? 0 : .115), y: p[1] + (upright() ? .1 : .06), zoom: upright() ? 2.2 : 2 }); }
    const away = () => { sound('back'); step_(); }; backTo = away; layer.el.classList.add('shrine');
    open('bd-shrine', h('i', { class: 'view', style: `background-image:url(${artUrl(t.art)})` }), h('p', { class: 'kicker', style: `color:${t.colour}` }, t.title), h('h2', {}, t.name), h('p', { class: 'quote' }, `“${GIFTS[offer(G, g)].greet}”`), h('p', { class: 'gift-line' }, giftOf(g)), x.god ? h('p', { class: 'ask' }, `${name(k)} already has a gift tonight. Another hero can step forward.`) : h('p', { class: 'ask' }, `What will ${name(k).replace('The', 'the')} pay?`),
      h('div', { class: 'bd-list' }, L.map(a => a.type !== 'buy' ? null : pick('pay-' + (a.pay === 'memory' ? a.forget : a.pay), a.pay === 'year' ? shares(G, k) ? 'A year, shared' : 'A year of life' : a.pay !== 'memory' ? 'A piece of the past' : `The memory of ${name(a.forget).replace('The', 'the')}`, a.pay === 'year' ? shares(G, k) ? '1 less health until morning' : '1 less health, for good' : a.pay === 'past' ? POWER[k] : 'You can’t help each other any more', () => { leaveShrine(); void act(a); }))), pick('back', 'Step back', 'Buy nothing', away, true));
    dock.inert = false;
  }
  function leaveShrine() { inside = null; backTo = null; layer.el.classList.remove('shrine'); }
  function step_() { const g = stood; leaveShrine(); shut(); stage.aim(camOf(0)); draw(); if (g) refocus(stall[g]); }
  function failed() { facing(ringOf(hero(G, G.fight!.hero).at) as 1 | 2 | 3); const k = G.fight!.hero, ring = ringOf(hero(G, k).at), L = legal(G), w = RULES.fightWounds[ring]; open('bd-ask', h('h2', {}, 'The fight is going badly'), h('div', { class: 'bd-list' }, L.map(a => a.type === 'sharedBreath' ? pick('sharedBreath', 'Shared Breath', k === 'B' ? 'Roll once more' : `Roll again. If it fails, the Bearer loses ${w} health`, () => void act(a), true) : a.type === 'neverFull' ? pick('neverFull', 'Never Full', 'Eat 1 gem and win anyway', () => void act(a)) : pick('takeWounds', 'Take the hit', `${name(k)} loses ${w} health`, () => void act(a))))); }
  function painful() { open('bd-ask', h('h2', {}, 'Take the Pain?'), h('p', {}, 'The Bearer can carry wounds for a friend who is close.'), h('div', { class: 'bd-list' }, legal(G).map(a => a.type === 'takePain' ? pick(`pain-${a.from}-${a.wounds}`, `Take ${a.wounds} from ${name(a.from).replace('The', 'the')}`, `The Bearer would have ${Math.max(0, hero(G, 'B').hp - a.wounds)} health left`, () => void act(a)) : pick('skipPain', 'Not now', '', () => void act(a), true)))); }
  /** Two heroes side by side. Everything passes for free, and nothing is final until you walk away. */
  function trade(q: HeroId) {
    const k = sel, others = partners(G, k), done = () => { backTo = null; sound('back'); shut(); draw(); refocus(start()); }; backTo = done;
    const give = (a: BAction, key: string) => { const x = play(G, a); G = x.state; write(KEY, G); sound(a.type === 'pass' ? 'pay' : 'gem'); draw(); if (partners(G, k).includes(q)) trade(q); else return done(); refocus(panel.querySelector<HTMLElement>(`[data-key="${key}"]:not([disabled])`) ?? panel.querySelector<HTMLElement>('[data-key=trade-done]')); };
    const side_ = (from: HeroId, to: HeroId) => { const x = hero(G, from), n = givable(G, from, to), way_ = from === k ? 'right' : 'left', able = (a: BAction) => can(a);
      const b = (key: string, label: string, a: BAction) => h('button', { class: 'bd-act', 'data-f': able(a) || undefined, disabled: !able(a), 'data-key': key, onclick: () => { if (!busy) give(a, key); } }, h('b', {}, label));
      return h('div', { class: 'trade-side ' + way_, style: `--c:${HERO[from].colour}` }, h('i', { class: 'face', style: `background-image:url(${faceUrl(HERO[from].art)})` }), h('b', {}, short(from)), gems(`${x.gems}/${carry(G, from)}`), h('div', { class: 'bd-list' }, x.gems ? [b(`one-${from}`, 'Give 1', { type: 'give', hero: from, to, gems: 1 }), n > 1 ? b(`all-${from}`, n < x.gems ? `Give ${n}` : `Give all ${n}`, { type: 'give', hero: from, to, gems: n }) : null] : [h('small', {}, x.relics.length ? '' : 'Nothing to give')], x.relics.map(id => b(`relic-${id}`, `Give ${RELICS[id].name}`, { type: 'pass', hero: from, to, relic: id })))); };
    open('bd-trade', h('h2', {}, 'Trade'), others.length > 1 ? h('div', { class: 'trade-who' }, others.map(o => h('button', { class: 'bd-act' + (o === q ? ' main' : ''), 'data-f': true, 'data-key': 'with-' + o, 'aria-pressed': String(o === q), onclick: () => { sound('step'); trade(o); refocus(panel.querySelector<HTMLElement>(`[data-key=with-${o}]`)); } }, h('b', {}, `With ${short(o)}`)))) : null, h('div', { class: 'trade' }, side_(k, q), side_(q, k)), h('div', { class: 'bd-row' }, pick('trade-done', 'Done', '', done, true, 'go')));
  }
  function page() { open('bd-ask', h('h2', {}, 'Marrow’s Blank Page'), h('p', {}, 'One hero can take back what they sold.'), h('div', { class: 'bd-list' }, legal(G).map((a, i) => a.type === 'restore' ? pick('restore-' + a.hero, name(a.hero), 'Takes back their last price', () => void act(a), i === 0) : null))); }
  function morning() {
    const c = G.choosing!, sun = goal(G).sun, next = tomorrow(G), full = sunNeeds(G), owe = G.crew.filter(k => !hero(G, k).lost && hero(G, k).debt > 0), debts = owe.reduce((n, k) => n + hero(G, k).debt, 0), credit = c.credit + c.relics.reduce((n, r) => n + RELIC[r].size, 0), rich = c.pool >= sun + Math.max(0, debts - credit), done = !sun && !debts, L = legal(G);
    const all = async () => { for (let n = 0; n < 60 && !gone; n++) { const now = legal(G), of = (t: string) => now.find(a => a.type === t), a = of('sell') ?? (G.choosing!.credit ? of('pay') : undefined) ?? (goal(G).sun ? of('burn') : undefined) ?? of('pay'); if (!a) break; G = play(G, a).state; } sound('good'); draw(); morning(); };
    const row = (key: string, label: string, state: string, a: BAction | undefined, colour: string) => h('button', { class: 'bd-pay' + (a ? '' : ' full'), 'data-f': !!a || undefined, disabled: !a, 'data-key': key, style: `--c:${colour}`, onclick: () => { if (a && !busy) { G = play(G, a).state; sound(a.type === 'burn' ? 'gem' : 'pay'); draw(); morning(); refocus(panel.querySelector<HTMLElement>(`[data-key="${key}"]:not([disabled])`)); } } }, h('b', {}, label), h('small', {}, state), a ? svg(GEM, 'gem') : null);
    const steps: [Sun, number][] = [['guttering', 1], ['dimming', Math.ceil(full / 2)], ['bright', full]], out = next === 'out' && c.pool > 0;
    open('bd-morning', h('h2', {}, 'Who gets the gems?'), h('ol', { class: 'bd-ladder', 'aria-label': `The sun has ${G.fed} of ${full}` }, steps.map(([s, n]) => h('li', { class: (G.fed >= n ? 'on' : '') + (s === next ? ' now' : '') }, svg(SUN), h('b', {}, SUNS[s].name), h('small', {}, SUNS[s].lights), h('em', {}, svg(GEM, 'gem'), String(n))))), h('p', { class: 'pool' }, gems(c.pool), c.credit ? ` and ${c.credit} more for debts` : ' to give'), h('div', { class: 'bd-list' }, row('burn', 'The sun', sun ? `Has ${G.fed} of ${full}` : 'Bright', sun ? L.find(a => a.type === 'burn') : undefined, '#d29b55'), G.crew.filter(k => !hero(G, k).lost).map(k => row('pay-' + k, `${name(k)}’s debt`, hero(G, k).debt ? `Owes ${hero(G, k).debt}` : 'Paid', L.find(a => a.type === 'pay' && a.hero === k), HERO[k].colour)), L.flatMap(a => a.type === 'sell' ? [row('sell-' + a.relic, `Sell ${RELICS[a.relic].name}`, `Pays ${plural(RELIC[a.relic].size, 'debt')}`, a, '#e2d9bf')] : [])),
      h('div', { class: 'bd-row' }, rich && !done ? pick('all', 'Pay for everything', 'You have enough', () => void all(), true) : null, pick('finish', done ? 'Watch the sun rise' : 'That’s all', done ? '' : next === 'out' ? sure === 'out' ? 'Press again. The city will fall' : 'The sun goes out' : debts ? 'Leave the rest unpaid' : SUNS[next].short, () => { if (out && sure !== 'out') { sure = 'out'; sound('locked'); morning(); refocus(panel.querySelector<HTMLElement>('[data-key=finish]')); return; } sure = ''; void act({ type: 'finish' }); }, done || (!c.pool && !c.credit), out ? 'risk' : ''), c.pool !== c.start.pool || c.sold.length ? pick('reset', 'Start again', '', () => { G = play(G, { type: 'resetChoice' }).state; draw(); morning(); }) : null));
  }
  /** What the gods took this morning. */
  function tolls() { const d = G.dawn; if (!d) return []; return [...d.taken.map(k => h('li', { class: 'minus' }, `${name(k)} owed ${hero(G, k).debt}. The gods took them.`)), ...d.toll.map(k => h('li', { class: 'minus' }, `${name(k)} still owes ${hero(G, k).debt}. The gods took a year: 1 less health for good.`))]; }
  /** The sun comes up, as far as it can. Then everyone sleeps, and there is another night. */
  function daybreak() {
    const s = SUNS[G.sun], list = tolls(), rose = G.dawn?.rose, up_ = risers(G).length > 0; if (rose) list.push(h('li', { class: 'plus' }, `${name(rose)} took a step: ${RANKS[rose][hero(G, rose).rank - 1].name}.`));
    open('bd-over bd-dawn ' + G.sun, h('p', { class: 'kicker' }, `Morning ${G.night} of ${BOARD.nights}`), h('h2', {}, s.title), h('p', { class: 'city-says' }, s.says), h('p', { class: 'lights' }, s.next), list.length ? h('ul', { class: 'bd-marks' }, list) : null, h('div', { class: 'bd-row' }, up_ ? pick('rising', 'Go on', 'One hero can grow stronger', rising, true) : sleep(true)));
  }
  const sleep = (first: boolean, note = 'The gods will want paying again') => pick('night', BOARD.nights - G.night > 1 ? 'Sleep until night' : 'Sleep until the last night', note, () => { const n = play(G, { type: 'nextNight' }).state; write(KEY, n); sound('calm'); quit(() => void startBoard(stage, n, leave, true)); }, first);
  /** After a bright morning, one hero may take a step on their path. Every step costs something small, and nobody has to take one. */
  function rising() {
    sound('toll'); backTo = () => { backTo = null; sound('back'); daybreak(); };
    open('bd-over bd-rise', h('p', { class: 'kicker' }, 'The sun is bright, and someone feels it'), h('h2', {}, 'Who takes a step?'), h('div', { class: 'rise-cards' }, risers(G).map(k => { const n = hero(G, k).rank, x = RANKS[k][n]; return h('button', { class: 'rise-card', 'data-f': true, 'data-key': 'rise-' + k, style: `--c:${HERO[k].colour}`, onclick: () => { if (busy) return; backTo = null; void act({ type: 'rise', hero: k }); } }, h('i', { class: 'face', style: `background-image:url(${faceUrl(HERO[k].art)})` }), h('span', { class: 'say' }, h('small', { class: 'who' }, `${name(k)}, step ${n + 1} of ${RANKS[k].length}`), h('b', {}, x.name), h('span', {}, x.text, k === 'L' && !n && hero(G, k).sold.includes('past') ? ' It brings Forget Me back.' : ''), h('i', { class: 'cost' }, x.price))); })), h('div', { class: 'bd-row' }, sleep(false, 'Nobody takes a step')));
  }
  /** Tonight's omen: what it gives, and what it takes. */
  function omenCard(waking_: boolean) {
    const o = G.omen; if (!o) return; const w = OMEN[o], g = goal(G), go = () => { backTo = null; sound('step'); shut(); refocus(waking_ ? start() : omenBtn); }; backTo = go; sound(waking_ ? 'toll' : 'focus');
    open('bd-over bd-omen', h('i', { class: 'view', style: `background-image:url(${artUrl(OMEN_ART[o])})` }), h('p', { class: 'kicker' }, G.night === BOARD.nights ? 'The last night' : `Night ${G.night} of ${BOARD.nights}`), h('h2', {}, svg(omenSign(o)), w.name), h('p', { class: 'city-says' }, w.line), h('ul', { class: 'bd-marks' }, h('li', { class: 'plus' }, w.gives), h('li', { class: 'minus' }, w.takes)), waking_ ? h('p', { class: 'lights' }, `Tonight: ${plural(g.sun, 'gem')} for a bright sun, ${g.debts} for debts. Every god has a new gift.`) : null, h('div', { class: 'bd-row' }, pick('omen', waking_ ? 'Get up' : 'Go back', '', go, true)));
  }
  function finish() {
    const r = result(G), best = loadBest(), marks: [boolean, string, string][] = [[r.home, 'Everyone came home', `${r.lost.map(name).join(' and ')} did not make it`], [r.sun, 'The sun is bright', SUNS[G.sun].title], [r.debts, 'Every debt is paid', r.owing.length ? `${r.owing.map(name).join(' and ')} still ${r.owing.length > 1 ? 'owe' : 'owes'} the gods` : 'The gods keep the ones who are lost']]; sound(r.won ? 'victory' : r.through ? 'toll' : 'defeat'); const better = writeBest({ marks: r.marks, nights: r.through ? BOARD.nights : G.night - 1 });
    const title_ = r.won ? 'The city wakes up' : r.through ? 'The city lives, for now' : G.sun === 'out' ? 'The sun is out' : 'Nobody is left to go out', says_ = r.through ? r.won ? SUNS.bright.says : SUNS[G.sun].says : G.sun === 'out' ? SUNS.out.says : 'There is no one to carry gems home.';
    open('bd-over bd-dawn ' + G.sun + (r.won ? ' won' : ''), h('p', { class: 'kicker' }, r.through ? 'You lived through all three nights' : `The city fell after night ${G.night}`), h('h2', {}, title_), h('p', { class: 'city-says' }, says_), h('ul', { class: 'bd-marks' }, r.through ? marks.map(([ok, yes, no]) => h('li', { class: ok ? 'plus' : 'minus' }, ok ? yes : no)) : []), better && best ? h('p', { class: 'lights' }, 'Your best game yet.') : null, h('div', { class: 'bd-row' }, pick('again', 'Play again', '', () => quit(() => void startBoard(stage, fresh(read<HeroId[] | null>(LAST, null) ?? G.crew), leave)), true), pick('leave', 'Main menu', '', () => quit(leave))));
  }
  function quit(then: () => void) { gone = true; stage.onFrame = null; stage.cover = { top: 0, bottom: 0 }; stage.leaveFigure(); leanFromStick.fn = null; removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('resize', turned); clearTimeout(turnGone); void layer.close(); then(); }
  function pause() {
    if (busy) { hurry?.(); return; } const item = (t: string, run: () => void) => h('button', { class: 'item', 'data-f': true, onclick: () => { sound('step'); run(); } }, h('span', {}, t)), close = goBack(() => void l.close());
    const l = openLayer('pause-menu', [h('h2', {}, 'Paused'), h('nav', {}, item('Keep playing', () => void l.close()), item('Show the tips again', () => { told.clear(); write(SEEN, null); void l.close(); draw(); }), item('Rules', () => openRules()), item('Settings', () => openSettings(stage)), item('Main menu', () => { void l.close(); quit(leave); })), h('ul', { class: 'bd-gifts' }, G.crew.map(k => h('li', {}, h('b', {}, name(k)), ' ', bargained(k), hero(G, k).gift ? ` ${GIFTS[hero(G, k).gift!].text}` : '', RANKS[k].slice(0, hero(G, k).rank).map(x => h('span', { class: 'step-line' }, `${x.name}. ${x.text}`))))), h('p', { class: 'about' }, 'Your game is saved after every move.')], { back: close, menu: close });
  }
  stage.onFrame = frame; addEventListener('resize', turned); layer.el.dataset.phase = G.phase; room();
  await view(wanted(), true); if (gone) return; ready = true; busy = false; layer.el.classList.remove('busy'); step();
}
