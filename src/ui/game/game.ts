import { h, plural, svg, wait } from '../dom.ts';
import { GEM, HEART, MARK, goBack, openLayer, promptBar, type Layer } from '../shell.ts';
import { odds, rollDie } from '../dice.ts';
import { artUrl, faceUrl, iconUrl } from '../art.ts';
import { relicCard } from '../relic-card.ts';
import type { Cam, Lamp, Look, Stage } from '../../stage/stage.ts';
import { active, actionsOf, anyPlaceLeft, burnsTonight, canSearch, carries, coming, fightBonus, findGems, forgets, goal, law, legal, lightHome, newGame, offer, placeEmpty, play, result, seaNeeds, siteRules, strands, takeable, winGems, debtAsked } from '../../engine/engine.ts';
import { FIRST_HEROES as HEROES, LONG, RELIC, RULES } from '../../engine/rules.ts';
import type { Action, Depth, Event, FirstGod as GodId, FirstHero as HeroId, Mode, State } from '../../engine/types.ts';
import { FOE, GIFTS, GOD, HERO, MORNINGS, OMEN, PLACES, PROLOGUE, RANKS, RELICS } from '../../content/text.ts';
import { beat, settings } from '../../platform/settings.ts';
import { device, leanFromStick, onDevice, refocus, rumble } from '../../platform/input.ts';
import { hold, music, sound } from '../../audio/audio.ts';
import { writeBest, writeSave, type Save } from '../../platform/save.ts';
import { openRules } from '../rules-screen.ts';
const NIGHTS_CHAPTER = 0;
import { openSettings } from '../settings-screen.ts';
import { describe, inline, name, warn, washedUp } from './words.ts';
import { crewIntro, openHero, OWES } from './hero-sheet.ts';
import { cost, marks, morningLine, OMEN_SCENE, omenBody, omenSign, reckoning, scars, SUN as SUN_SIGN, when } from './nights.ts';
import { placeIcon, SCAR, seal } from '../place-icons.ts';

const LOOKS: Look[] = [
  { art: 'market', dark: .14, warm: .55, silt: .05, embers: .55, sea: 0 },
  { art: 'terrace-1', dark: .34, warm: 1, silt: .35, embers: 0, sea: 0 },
  { art: 'terrace-2', dark: .52, warm: 1, silt: .6, embers: 0, sea: 0 },
  { art: 'terrace-3', dark: .55, warm: 1.25, silt: .75, embers: .25, sea: 0 },
];
const GOD_SPOT: Record<GodId, { x: number; y: number }> = { V: { x: .165, y: .55 }, A: { x: .5, y: .61 }, I: { x: .845, y: .55 } };
interface Token { el: HTMLElement; x: number; y: number; tx: number; ty: number; hop: number }
interface Pin { key: string; x: number; y: number; kind: 'site' | 'stairs' | 'god' | 'friend'; label: string; spent?: string; card: () => (Node | string | null)[]; run: () => void; action: string; colour?: string; party?: HeroId[]; kindOf?: string; bare?: boolean }
interface Option { off?: string; face?: HeroId; label: string; note?: string; odds?: HTMLElement; quiet?: boolean; run: () => void }

export async function startGame(stage: Stage, save: Save | null, exit: () => void, mode: Mode = 'one', again = false) {
  let G: State = save?.state ?? newGame((Date.now() ^ (Math.random() * 1e9)) | 0, mode); const three = G.mode === 'three';
  const log: string[] = save?.log ?? []; const spots: Record<string, number> = save?.spots ?? {};
  let selected: HeroId = 'R', at: Depth = 0, busy = true, skip: (() => void) | null = null, armed = '', lastPhase = '', ended = false;
  const inCity = (p: string) => p === 'choose' || p === 'dawn' || p === 'end';
  if (!save && !again) await prologue(stage);

  /** What the crew cards show. It runs a little behind the real state, so wounds land when the story says so. */
  let view: State = G; const seen = new Set<Depth>(); let gemsFrom: { x: number; y: number } | null = null;
  const tokens = {} as Record<HeroId, Token>;
  /* ---- the frame around the map ---- */
  const pinsEl = h('div', { class: 'pins', 'data-zone': 'map', 'data-exit': 'right down' }), tokensEl = h('div', { class: 'tokens', 'aria-hidden': 'true' }), roundEl = h('div', { class: 'round' }), omenEl = h('button', { class: 'omen-chip', tabindex: -1, onclick: () => { if (!busy) readOmen(); } }), sunEl = h('div', { class: 'sun-meter' }), goalEl = h('div', { class: 'goal', role: 'img' }), railEl = h('nav', { class: 'rail', 'aria-label': 'Depth', 'data-zone': 'rail', 'data-exit': 'left up down' }), crewEl = h('div', { class: 'crew', role: 'group', 'aria-label': 'Your crew' });
  const cardEl = h('div', { class: 'card' }), endEl = h('div', { class: 'end-slot' }), capEl = h('p', { class: 'caption', 'aria-live': 'polite' }), dieEl = h('div', { class: 'die-stage', 'aria-live': 'polite' }), panelEl = h('div', { class: 'panel' }), placeEl = h('div', { class: 'place', 'aria-hidden': 'true' });
  /* on phones the map is wider than the screen: arrows show that there is more */
  const beyond = (d: number) => [...pinsEl.querySelectorAll<HTMLElement>('.pin:not(.party)')].map(e => ({ e, x: stage.project(+e.dataset.x!, 0).x })).filter(o => d < 0 ? o.x < 24 : o.x > innerWidth - 24).sort((a, b) => d * (a.x - b.x))[0]?.e;
  const sideways = [-1, 1].map(d => h('button', { class: 'sideways ' + (d < 0 ? 'left' : 'right'), tabindex: -1, 'aria-label': d < 0 ? 'More to the left' : 'More to the right', html: `<svg viewBox="0 0 24 40"><path d="${d < 0 ? 'M19 5 6 20l13 15' : 'M5 5l13 15L5 35'}" fill="none" stroke="currentColor" stroke-width="4"/></svg>`, onclick: () => { const e = beyond(d); if (busy || !e) return void skip?.(); sound('focus'); e.focus({ preventScroll: true }); } }));
  const pauseBtn = h('button', { class: 'pause', 'data-f': true, 'aria-label': 'Pause', html: '<svg viewBox="0 0 24 24"><path d="M7 5v14M17 5v14" stroke="currentColor" stroke-width="4"/></svg>', onclick: (e: MouseEvent) => { if (busy && !e.detail) return void skip?.(); pause(); } }); // a button press while the story runs skips it; only a real click pauses
  const layer: Layer = openLayer('game', [tokensEl, pinsEl, h('div', { class: 'shade' }), roundEl, omenEl, h('div', { class: 'corner' }, goalEl, sunEl, pauseBtn), railEl, h('div', { class: 'deck', 'data-zone': 'deck', 'data-exit': 'up' }, crewEl, cardEl, endEl), panelEl, placeEl, dieEl, capEl, ...sideways, promptBar([{ key: 'ok', label: 'Choose' }, { key: 'prev', label: '' }, { key: 'next', label: 'Change hero' }, { key: 'alt', label: 'End round' }, { key: 'info', label: 'Rules' }, { key: 'menu', label: 'Pause' }, { key: 'back', label: 'Back' }, { key: 'ok', label: 'Skip' }])],
    { ok: () => skip ? skip() : refocus(), menu: () => pause(), back: () => { if (panelBack) return panelBack(); if (!busy && (G.phase === 'dive' || G.phase === 'bargain') && at !== G.heroes[selected].at) { sound('back'); return void settleOn(selected); } pause(); }, prev: () => cycle(-1), next: () => cycle(1), alt: () => { if (busy || G.phase !== 'dive') return void skip?.(); const b = endEl.querySelector<HTMLElement>('[data-f]'); if (b && armed !== 'end') { if (panelEl.classList.contains('open')) { closePanel(); panelBack = () => { panelBack = null; draw(); }; } sound('tap'); refocus(b); armSoon(b); } else endRound(); }, info: () => openRules(three && (inCity(G.phase) || layer.el.dataset.phase === 'omen') ? NIGHTS_CHAPTER : G.phase === 'fight' || G.heroes[selected].enemy ? 3 : G.phase === 'bargain' ? 6 : G.phase === 'choose' ? 0 : at === 0 ? 1 : 2) },
    () => (panelEl.classList.contains('open') ? panelEl.querySelector<HTMLElement>('[data-f]:not([disabled])') : null) ?? nearestPin() ?? endEl.querySelector<HTMLElement>('[data-f]') ?? pinsEl.querySelector<HTMLElement>('[data-f]'));
  const turnEl = h('div', { class: 'turn-card', role: 'status' }); layer.el.append(turnEl); let turnOf = '', turnGone = 0;
  /** Whenever a different hero is up, say so in big letters. It never blocks a press. */
  function announceTurn() {
    const now = (G.phase === 'bargain' ? 'b' : 'd') + G.night + selected, x = G.heroes[selected]; if ((G.phase !== 'bargain' && G.phase !== 'dive') || !layer.el.isConnected || now === turnOf || panelEl.classList.contains('open') || (G.phase === 'dive' && !active(G, selected))) return; turnOf = now;
    turnEl.style.setProperty('--c', HERO[selected].colour); turnEl.replaceChildren(h('i', { style: `background-image:url(${faceUrl(HERO[selected].art)})` }), h('b', {}, `${name(selected)}’s turn`), h('span', {}, G.phase === 'bargain' ? 'Choose a god, or walk past' : `${plural(x.actions, 'action')} left`)); turnEl.classList.remove('on'); void turnEl.offsetWidth; turnEl.classList.add('on'); clearTimeout(turnGone); turnGone = window.setTimeout(() => turnEl.classList.remove('on'), 1700);
  }
  let panelBack: (() => void) | null = null, arrived = true, lastTurn = '';
  /** Where to start on this terrace: the closest place you can still search, or the stairs if there is nothing to find. */
  function nearestPin() {
    const free = [...pinsEl.querySelectorAll<HTMLElement>('[data-f]:not(.spent)')], t = tokens[selected], gap = (e: HTMLElement) => Math.hypot(+e.dataset.x! - t.tx, +e.dataset.y! - t.ty) + (e.classList.contains('seen') ? .3 : 0);
    const sites = free.filter(e => e.classList.contains('site')).sort((a, b) => gap(a) - gap(b)), way = (k: string) => free.find(e => e.dataset.key === k), whole = HEROES.filter(k => active(G, k)).every(k => G.heroes[k].at === at && G.heroes[k].actions), glows = ([1, 2, 3] as Depth[]).some(d => d > at && d <= G.edge && anyPlaceLeft(G, d)), down = glows ? (whole ? way('downAll') : null) ?? way('down') : null;
    if (!G.heroes[selected].actions && HEROES.some(k => active(G, k) && G.heroes[k].actions)) return crewEl.querySelector<HTMLElement>(`[data-hero="${selected}"]`);
    return sites[0] ?? (G.heroes[selected].gems < 3 && spots[selected] !== -2 ? down : null) ?? way('up') ?? down ?? free[0] ?? null;
  }
  layer.el.addEventListener('pointerdown', () => skip?.());
  leanFromStick.fn = (x, y) => stage.leanTo(x * 1.6, y * 1.6);
  onDevice(() => { layer.el.dataset.device = device; });

  /* drag to look around on touch screens */
  let drag: { x: number; y: number } | null = null;
  layer.el.addEventListener('pointerdown', e => { if (!(e.target as HTMLElement).closest('button,.panel')) drag = { x: e.clientX, y: e.clientY }; });
  const dragMove = (e: PointerEvent) => { if (!drag) return; stage.pan(e.clientX - drag.x, 0); drag = { x: e.clientX, y: e.clientY }; }, dragEnd = () => { drag = null; };
  const refit = () => { if (panelEl.classList.contains('foe') && panelEl.classList.contains('open')) placeFoe(FOE[G.heroes[selected].at]!.art); }; addEventListener('resize', refit);
  addEventListener('pointermove', dragMove); addEventListener('pointerup', dragEnd); addEventListener('pointercancel', dragEnd);

  /* ---- pieces on the board ---- */
  for (const k of HEROES) { const el = h('div', { class: 'token', style: `--c:${HERO[k].colour}` }, h('span', { class: 'base' }), h('span', { class: 'coin', style: `--face:url(${faceUrl(HERO[k].art)})` }), svg(MARK[k], 'mark'), h('span', { class: 'warn' }, '!')); tokensEl.append(el); tokens[k] = { el, x: .5, y: .7, tx: .5, ty: .7, hop: 0 }; }
  const home = (k: HeroId): { x: number; y: number } => {
    const n = HEROES.indexOf(k) - 1, hero = G.heroes[k], p = PLACES[hero.at], s = spots[k] ?? -1;
    if (hero.at === 0) return { x: .5 + n * .048, y: (G.phase === 'bargain' ? .835 : .765) + Math.abs(n) * .012 };
    const base = s >= 0 ? p.sites[s] : s === -2 && p.down ? { x: p.down.x + .04, y: p.down.y - .13 } : { x: p.up.x - .07, y: p.up.y + .17 };
    return { x: base.x + n * .047, y: base.y + (s >= 0 ? .1 : .02) + Math.abs(n) * .012 };
  };
  const placeTokens = (snap = false) => { for (const k of HEROES) { const t = tokens[k], p = home(k), hero = G.heroes[k]; if (!snap && (Math.abs(t.tx - p.x) > .002 || Math.abs(t.ty - p.y) > .002)) t.hop = 1; t.tx = p.x; t.ty = p.y; if (snap) { t.x = p.x; t.y = p.y; }
    t.el.classList.toggle('here', hero.at === at && !hero.lost && !inCity(G.phase) && !(hero.home && at !== 0)); t.el.classList.toggle('chosen', k === selected); t.el.classList.toggle('fallen', hero.hp <= 0); t.el.classList.toggle('danger', hero.enemy && hero.hp > 0); } };
  const lampFor = (k: HeroId): Lamp => { const t = tokens[k], hero = G.heroes[k], lit = hero.gems > 0 || at < law(G).lightFrom || hero.gift === 'A3'; return { x: t.tx, y: t.ty - .03, r: lit ? .25 : .13, s: hero.at === at && hero.hp > 0 && !hero.lost && at > 0 ? (lit ? .72 : .3) : 0 }; };
  const lamps = (focus?: { x: number; y: number }) => stage.setLamps([...HEROES.map(lampFor), focus ? { ...focus, r: .16, s: at ? .5 : .12 } : { x: .5, y: .5, r: .16, s: 0 }]);
  let pinned = 0;
  stage.onFrame = () => {
    if (performance.now() > pinned) for (const k of HEROES) { const t = tokens[k]; t.x += (t.tx - t.x) * .09; t.y += (t.ty - t.y) * .09; t.hop = Math.max(0, t.hop - .022); if (!t.el.classList.contains('here')) continue; const p = stage.project(t.x, t.y), up = settings.motion ? Math.abs(Math.sin(t.hop * Math.PI * 3)) * t.hop * 1.3 : 0; t.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; t.el.style.setProperty('--hop', up.toFixed(3)); }
    for (const el of pinsEl.children as HTMLCollectionOf<HTMLElement>) { const p = stage.project(+el.dataset.x!, +el.dataset.y!); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; el.classList.toggle('flip', p.x > innerWidth - 130); }
    if (stage.narrow) sideways.forEach((b, i) => { const on = !busy && !pinsEl.inert && !!beyond(i ? 1 : -1); b.classList.toggle('on', on); if (!on) return;
      // step aside for a place that sits at the same edge
      const near = [...pinsEl.querySelectorAll<HTMLElement>('.pin')].map(e => stage.project(+e.dataset.x!, +e.dataset.y!)).filter(q => i ? q.x > innerWidth - 76 && q.x < innerWidth + 30 : q.x < 76 && q.x > -30);
      const spot = [.36, .27, .46, .52].find(t => near.every(q => Math.abs(q.y - innerHeight * t - b.offsetHeight / 2) > b.offsetHeight / 2 + 30)) ?? .36; b.style.top = spot * 100 + '%'; });
  };

  /* ---- moving between places ---- */
  /** Keeps both staircases clear of the controls, on any shape of screen. */
  const cam = (): Cam => {
    if (!stage.narrow) return innerHeight < 480 ? { x: .5, y: at ? .56 : .64, zoom: .78 } : { x: .5, y: .597, zoom: .88 };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), H = innerHeight, top = 9.4 * rem, zoom = Math.max(.42, Math.min(.64, (H - top - (H <= 720 ? 16.8 : 15.5) * rem) / (.66 * H))); return { x: tokens[selected].tx, y: .14 + (.5 - top / H) / zoom, zoom };
  };
  stage.pad = .34;
  const lookAt = (d: Depth): Look => { const flooded = d > G.edge, brink = d === G.edge && d > 0; return { ...LOOKS[d], dark: LOOKS[d].dark + (G.omen === 'dark' && d === 1 ? .22 : 0), sea: flooded ? .93 : brink ? (d === 3 ? .1 : .13) + Math.min(.13, (G.round - 1) * .018) : 0 }; };
  let travelling = false; let signs: ReturnType<typeof setTimeout>[] = [];
  async function go(d: Depth, how?: 'down' | 'up' | 'cut') {
    arrived = true; signs.forEach(clearTimeout); placeEl.classList.remove('show');
    const first = !seen.has(d); seen.add(d); const from = at, way = how ?? (d > from ? 'down' : d < from ? 'up' : 'cut'); hidePins(true); tokensEl.classList.add('hide'); pinned = performance.now() + 330; at = d; placeTokens(true); lamps();
    const a = PLACES[from], b = PLACES[d], step = Math.abs(d - from) === 1; if (way !== 'cut' && travelling) sound(way === 'up' ? 'ascend' : 'descend'); mood();
    const arriving = stage.travel(lookAt(d), step ? way : 'cut', { from: way === 'down' && a.down ? { ...a.down, zoom: 2.7 } : { ...a.up, zoom: 2.4 }, to: way === 'down' ? { x: b.up.x, y: b.up.y + .06, zoom: 2.1 } : b.down ? { ...b.down, y: b.down.y - .05, zoom: 2.1 } : { ...b.up, zoom: 2.1 }, lamps: [...HEROES.map(lampFor)], cam: cam() });
    signs = [setTimeout(() => { if (!first) { tokensEl.classList.remove('hide'); return; } placeEl.replaceChildren(h('b', {}, b.name), h('span', {}, d > G.edge ? 'Under the sea.' : b.arrive)); placeEl.classList.add('show'); }, settings.motion ? 800 : 200)];
    skip = () => stage.hurry(); drawRail(); await arriving; skip = null; if (first) { await pauseFor(1500); placeEl.classList.remove('show'); } tokensEl.classList.remove('hide'); hidePins(false);
  }
  const hidePins = (y: boolean) => pinsEl.classList.toggle('hide', y);
  const mood = () => { const q = Math.min(1, G.round / 7); if (G.phase === 'bargain') music({ market: .75, city: .25 }); else if (inCity(G.phase)) music({ city: Math.min(.8, Math.max(.06, G.sun * .09)), theme: G.sun >= RULES.sunNeeds ? .5 : 0, deep: .22, sea: .12, depth: G.sun < RULES.sunNeeds ? 3 : 1 }); else music({ threat: Math.max(G.phase === 'fight' || (G.heroes[selected].enemy && G.heroes[selected].at === at) ? .5 : 0, at && G.heroes[selected].hp <= 2 ? .3 : 0, at && seaNeeds(G) <= 3 ? .25 : 0), market: at === 0 ? .55 : at === 1 ? .1 : 0, deep: at ? .45 + at * .12 : .08, sea: .12 + q * .3 + (3 - G.edge) * .12, city: at ? 0 : .2, depth: at }); };

  /* ---- telling the story of what just happened ---- */
  /** Waits for one beat of the story. The clock stops while the pause menu, Rules or Settings are open. */
  /** Waits, unless the player pauses or skips. Says whether it was skipped. */
  async function pauseFor(ms: number) { let left = beat(ms), was = performance.now(), cut = false; skip = () => { left = 0; cut = true; }; while (!ended && (left > 0 || layer.el.inert)) { await wait(Math.min(40, Math.max(4, left))); const now = performance.now(); if (!layer.el.inert) left -= now - was; was = now; } skip = null; return cut; }
  async function say(text: string, ms = 1300) { capEl.textContent = text; capEl.classList.add('show'); await pauseFor(ms + text.length * 14); }
  const hush = () => { capEl.classList.remove('show'); dieEl.replaceChildren(); dieEl.classList.remove('show'); layer.el.classList.remove('rolling'); };
  const patch = (k: HeroId, f: (x: State['heroes'][HeroId]) => Partial<State['heroes'][HeroId]>) => { const x = view.heroes[k]; view = { ...view, heroes: { ...view.heroes, [k]: { ...x, ...f(x) } } }; drawCrew(); };
  const art = () => panelEl.querySelector<HTMLElement>('.panel-art');
  /** The enemy in the picture reacts. */
  const foeDoes = (what: 'strike' | 'slain') => { if (panelEl.classList.contains('foe')) stage.blow(what); const p = art(); if (!p || !panelEl.classList.contains('held')) return; p.classList.remove('strike', 'slain'); void p.offsetWidth; p.classList.add(what); };
  const heroCard = (k: HeroId) => crewEl.querySelector<HTMLElement>(`[data-hero="${k}"]`);
  const pop = (k: HeroId, cls: string) => { const c = heroCard(k); if (!c) return; c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); };
  async function flyGems(k: HeroId, count: number) { const p = gemsFrom ?? stage.project(tokens[k].tx, tokens[k].ty), r = heroCard(k)?.getBoundingClientRect(); if (!r || !settings.motion) return; await Promise.all(Array.from({ length: count }, async (_, i) => { const g = svg(GEM, 'flying'); layer.el.append(g); await g.animate([{ transform: `translate(${p.x}px,${p.y - 20}px) scale(.3)`, opacity: 0 }, { transform: `translate(${p.x + (i - (count - 1) / 2) * 46}px,${p.y - 110}px) scale(1.5)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${r.x + r.width / 2}px,${r.y + 16}px) scale(.8)`, opacity: 1 }], { duration: beat(820), delay: i * 110, easing: 'ease-out', fill: 'both' }).finished; g.remove(); sound('gem', 0, i + 1); })); }
  async function tell(e: Event, before: State) {
    const text = describe(e); if (text) log.push(`${when(before)}: ${text}`);
    switch (e.type) {
      case 'roll': {
        const total = e.value + e.bonus; capEl.classList.remove('show'); dieEl.classList.add('show'); layer.el.classList.add('rolling'); const well = h('div', { class: 'die-well' }), sum = h('div', { class: 'sum' });
        const title = e.why === 'sea' ? 'The sea' : e.why === 'fight' ? `${name(e.hero!)} fights` : PLACES[G.heroes[e.hero!].at].sites[spots[e.hero!]]?.name ?? 'Searching';
        dieEl.replaceChildren(h('b', {}, title), well, sum); if (e.why === 'sea') log.push(`${when(before)}: The sea rolls ${e.value} + round ${e.bonus} = ${total}.`); else log.push(`${when(before)}: ${name(e.hero!)} rolls ${e.bonus ? `${e.value} + ${e.bonus} = ` : ''}${total}.`);
        if (e.why !== 'search') hold(.12, beat(2150));
        await rollDie(well, e.value, false, f => { skip = f; }); skip = null; const ok = total >= e.need;
        if (e.why === 'sea') sum.textContent = `${e.value} + round ${e.bonus} = ${total}. It needed ${e.need}.`; else if (e.why === 'fight') sum.textContent = `${e.bonus ? `${e.value} + ${e.bonus} = ${total}. ` : ''}${ok ? 'It falls.' : `Not enough. It needed ${e.need}.`}`; else sum.textContent = e.found === 'enemy' ? 'Something is here.' : e.found === 'nothing' ? 'Quiet.' : 'A glow.';
        sum.className = 'sum ' + (e.why === 'search' ? (e.found === 'enemy' ? 'bad' : e.found === 'glow' ? 'good' : '') : (ok === (e.why === 'fight')) ? 'good' : 'bad'); if (!sum.classList.contains('bad')) { if (sum.classList.contains('good')) sound('good'); } else sound('bad'); await pauseFor(e.why === 'search' ? 500 : 1000); break; }
      case 'enemy': hold(.05, 900); sound(e.depth === 1 ? 'enemy' : 'enemy' + e.depth); rumble(260, .8); stage.shakeBy(.8); hush(); placeTokens(); if (!G.heroes[e.hero].actions && !can(a => a.type === 'forgetMe')) { openPanel('foe rise held', FOE[e.depth]!.art, [], []); panelEl.inert = true; await say(`${text} ${name(e.hero)} has no actions left to answer.`, 1700); closePanel(); } break;
      case 'gems': if (e.count) { capEl.textContent = text! + (ate ? ' Devour: +1 to later fights.' : ''); capEl.classList.add('show'); await flyGems(e.hero, e.count); if (!settings.motion) sound('gem'); patch(e.hero, x => ({ gems: x.gems + e.count })); await pauseFor(400); } else await say(text!); break;
      case 'relic': sound('relic'); rumble(200); dieEl.replaceChildren(relicCard(e.relic)); dieEl.classList.add('show'); layer.el.classList.add('rolling'); patch(e.hero, () => ({ relics: G.heroes[e.hero].relics })); await say(`${text} ${RELIC[e.relic].match === e.hero ? RELICS[e.relic].match : RELICS[e.relic].other}`, 3000); break;
      case 'fightWon': { sound('win'); rumble(150); stage.shakeBy(.5); foeDoes('slain'); gemsFrom = stage.figureAt(); if (e.ate) { patch(e.hero, x => ({ gems: x.gems - 1 })); await say(text!, 900); } else await pauseFor(620); break; }
      case 'reread': sound('I'); await say(text!, 700); break;
      case 'stood': sound('wake'); rumble(300, .6); patch(e.hero, () => ({ hp: e.hp, stand: false })); pop(e.hero, 'mend'); placeTokens(); await say(text!, 1300); break;
      case 'strikes': if (at !== e.depth) await go(e.depth, 'cut'); striking = true; sound(e.depth === 1 ? 'enemy' : 'enemy' + e.depth); rumble(200, .7); openPanel('foe rise held', FOE[e.depth]!.art, [], []); panelEl.inert = true; await say(text!, 900); break;
      case 'wound': if (e.cause === 'fight') { foeDoes('strike'); await pauseFor(110); } sound('hurt'); rumble(220, 1); stage.flash(); stage.shakeBy(.9); patch(e.hero, x => ({ hp: Math.max(0, x.hp - e.count) })); pop(e.hero, 'hit'); await say(text!, 900); break;
      case 'fell': case 'lost': sound('fall'); rumble(500, 1); if (e.type === 'lost') { sound('lost'); patch(e.hero, () => ({ lost: true })); } placeTokens(); await say(text!, 1600); break;
      case 'blocked': foeDoes('strike'); sound('block'); patch(e.hero, x => e.by === 'shield' ? { shield: x.shield - 1 } : { swallow: x.swallow - 1 }); await say(text!, 900); break;
      case 'bought': await sealBargain(e.hero, e.god, e.forget); break;
      case 'healed': sound('mend'); patch(e.hero, x => ({ hp: x.hp + e.count })); pop(e.hero, 'mend'); await say(text!, 700); break;
      case 'slipped': sound(e.how === 'kindness' ? 'A' : 'I'); if (e.how === 'kindness') foeDoes('slain'); await say(text!, 1000); break;
      case 'light': sound('burn'); if (!e.free) patch(e.hero, x => ({ gems: x.gems - 1 })); lamps(); await say(text!, 700); break;
      case 'dark': sound('dark'); stage.look_({ dark: .85 }); await say(text!, 900); stage.look_({ dark: lookAt(at).dark }); break;
      case 'seaWaits': sound('calm'); await say(text!, 700); break;
      case 'moved': case 'dragged': sound(G.heroes[e.hero].home ? 'home' : 'step'); await wait(90); break;
      case 'round': arrived = true; hush(); drawTop(); sound('round'); break;
      case 'nothing': sound('nothing'); await say(text!, 700); break;
      case 'devoured': sound('devour'); pop(e.hero, 'mend'); break;
      case 'restored': sound('wake'); await say(text!, 1200); break;
      case 'walkedPast': sound('pass'); await say(text!, 700); break;
      case 'ebbEnds': sound('ebb'); hold(.05, 2200); await say('The Ebb is over.', 1200); break;
      case 'dawns': { hush(); closePanel(); layer.el.dataset.phase = 'dawn'; hold(.05, beat(4600)); await sunrise(); placeEl.classList.remove('show'); await pauseFor(350); placeEl.classList.remove('morning'); break; }
      case 'toll': case 'taken': await collect(e.hero, e.type === 'taken'); break;
      case 'rose': await risen(e.hero, e.rank); break;
      case 'nightfall': closePanel(); await fallNight(); break;
      case 'finished': case 'burned': case 'paid': case 'sold': break;
      default: if (text) await say(text, 1200);
    }
  }
  /** The sea takes a terrace. Everyone there floats, then is carried up the stairs one by one. */
  async function flood(e: Event & { type: 'seaRises' }, after: Event[], before: State) {
    const text = describe(e)!; log.push(`${when(before)}: ${text}`); hush(); if (at !== e.depth) await go(e.depth, 'cut'); hidePins(true); hold(.08, beat(1300));
    const there = HEROES.filter(k => before.heroes[k].at === e.depth && !before.heroes[k].lost && !before.heroes[k].home), stairs = PLACES[e.depth].up; for (const k of HEROES) tokens[k].el.classList.toggle('here', there.includes(k));
    sound('sea'); rumble(900, 1); stage.shakeBy(1.4); stage.look_({ sea: .82 }); setTimeout(() => there.forEach(k => tokens[k].el.classList.add('afloat')), beat(900)); await say(text, 2100);
    for (const k of there) {
      const mine = after.filter(x => 'hero' in x && x.hero === k), t = tokens[k], gone = mine.some(x => x.type === 'lost'), hit = mine.find(x => x.type === 'wound'), words = washedUp(k, mine); log.push(`${when(before)}: ${words}`);
      if (gone) { sound('lost'); rumble(500, 1); t.el.classList.add('sunk'); } else { t.tx = stairs.x; t.ty = stairs.y; t.hop = 1; sound(mine.some(x => x.type === 'maskWake') ? 'wake' : 'swept'); if (hit) sound('hurt', .3); setTimeout(() => t.el.classList.remove('here'), beat(800)); }
      if (hit) { stage.flash(); stage.shakeBy(.7); rumble(220, 1); } patch(k, () => G.heroes[k]); if (hit) pop(k, 'hit'); await say(words, gone ? 1700 : 1000);
    }
    for (const k of HEROES) tokens[k].el.classList.remove('afloat', 'sunk');
  }
  /** A torn heart for a year, or a scratched-out face for a memory. */
  const priceTag = (forget: HeroId | null) => forget ? h('div', { class: 'price memory', style: `background-image:url(${faceUrl(HERO[forget].art)})`, html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none">' + ['M4 18 96 30', 'M97 12 6 44', 'M2 52 98 40', 'M95 60 3 74', 'M8 92 97 78', 'M30 2 60 99', 'M80 4 38 98'].map((d, i) => `<path d="${d}" pathLength="1" style="animation-delay:${.35 + i * .09}s"/>`).join('') + '</svg>' }) : h('div', { class: 'price year' }, svg(HEART, 'half left'), svg(HEART, 'half right'));
  /** Selling something to a god. The price is taken where you can see it, and leaves a mark. */
  async function sealBargain(k: HeroId, g: GodId, forget: HeroId | null) {
    const t = GOD[g], gave = GIFTS[G.heroes[k].gift!] ?? GIFTS[g], body = panelEl.querySelector('.panel-body'); if (!body) return;
    const price = priceTag(forget);
    const words = h('p', { class: 'taken' }, forget ? `${name(k)} forgets ${inline(forget)}.` : `${name(k)} gives a year of life.`), gift = h('p', { class: 'stamp', style: `color:${t.colour}` }, gave.text);
    panelEl.classList.add('sealing'); body.replaceChildren(price, words, gift); hold(.15, beat(1700)); sound(forget ? 'scratch' : 'crack', beat(forget ? 350 : 550) / 1000); rumble(180, .6); await pauseFor(1150); stage.flash(); stage.shakeBy(.6); sound(g); patch(k, () => G.heroes[k]); gift.classList.add('show'); art()?.classList.add('lean'); rumble(260, 1); await pauseFor(2100);
  }
  /** A press that arrives late, for a move that is no longer possible, does nothing. */
  const allowed = (a: Action) => { try { play(G, a); return true; } catch { return false; } };
  let striking = false, sure = '', freeAt = 0, ate = false;
  /** `also` are crewmates taking the same stairs in the same breath. */
  async function act(a: Action, also: HeroId[] = []) {
    if (busy) { skip?.(); return; } if (performance.now() < freeAt) return; /* a press meant to skip the last story must not start the next one */ if (!allowed(a)) { draw(); return; } busy = true; armed = ''; layer.el.classList.add('busy'); const held = a.type === 'buy' || (panelEl.classList.contains('foe') && ['fight', 'sharedBreath', 'neverFull', 'takeWounds', 'forgetMe', 'glove', 'kindness'].includes(a.type)); if (held) { panelEl.classList.add('held'); panelEl.inert = true; } else closePanel(); gemsFrom = null; cardEl.replaceChildren(); cardEl.classList.remove('on');
    const before = G; const next = play(G, a); G = next.state; for (const k of also) { const m: Action = { type: 'move', hero: k, to: (a as { to: Depth }).to }; if (!allowed(m)) continue; const r = play(G, m); G = r.state; next.events.push(...r.events); } view = before; ate = next.events.some(e => e.type === 'devoured'); if (G.phase !== 'end') writeSave({ state: G, log, spots }); if ('hero' in a) patch(a.hero, () => ({ actions: G.heroes[a.hero].actions }));
    if (a.type === 'search') { spots[a.hero] = a.site; placeTokens(); lamps(); sound('step'); await pauseFor(420); }
    if (a.type === 'move') { selected = a.hero; for (const e of next.events) await tell(e, before); for (const k of [a.hero, ...also]) spots[k] = a.to > before.heroes[k].at ? -1 : -2; view = G; drawCrew(); travelling = true; await go(a.to); travelling = false; }
    else if (a.type === 'drag') { for (const e of next.events) await tell(e, before); spots[a.hero] = spots[a.friend] = -2; await say(`${name(a.hero)} drags ${inline(a.friend)} up${G.heroes[a.hero].at ? '' : ' and home'}.`, 700); travelling = true; await go(G.heroes[a.hero].at, 'up'); travelling = false; }
    else for (let i = 0; i < next.events.length; i++) { const e = next.events[i];
      if (e.type !== 'seaRises') { await tell(e, before); if (striking && !['wound', 'fell', 'blocked'].includes(next.events[i + 1]?.type)) { striking = false; closePanel(); await wait(beat(260)); } continue; } let j = i + 1; while (j < next.events.length && ['wound', 'fell', 'blocked', 'swept', 'maskWake', 'lost'].includes(next.events[j].type)) j++;
      const after = next.events.slice(i + 1, j); await flood(e, after, before); for (const x of after) if (x.type === 'swept' || x.type === 'maskWake') spots[x.hero] = -1; i = j - 1; }
    hush(); view = G; gemsFrom = null; if (held && G.phase !== 'fight') { closePanel(); if (a.type === 'buy') stage.aim(cam()); } writeSave(G.phase === 'end' ? null : { state: G, log, spots }); busy = false; await settle(); freeAt = performance.now() + 380; layer.el.classList.toggle('busy', busy);
  }
  /** After anything happens: pick who is next and show the right place. */
  async function settle() {
    if (ended) return;
    if (G.phase === 'bargain') selected = HEROES[G.bargainIndex];
    if (G.phase === 'dive') { const h0 = G.heroes[selected]; if (!active(G, selected) || !h0.actions) selected = HEROES.find(k => active(G, k) && G.heroes[k].actions > 0) ?? (active(G, selected) ? selected : HEROES.find(k => active(G, k)) ?? selected); }
    if (G.phase === 'fight') selected = G.fight!.hero;
    const want = G.phase === 'bargain' ? 0 : G.heroes[selected].at;
    if (inCity(G.phase)) { if (!inCity(lastPhase)) { busy = true; hidePins(true); at = 0; stage.setLamps([]); music({ city: .5, sea: .1 }); await stage.travel(cityLook(), 'cut', { cam: cityCam() }); busy = false; } }
    else if (want !== at) { busy = true; if (lastPhase === 'dive') { drawCrew(); await pauseFor(1100); } draw(); await go(want); busy = false; }
    else if (G.phase !== 'bargain') { const l = lookAt(at); stage.look_({ sea: l.sea, dark: l.dark }); }
    lastPhase = G.phase; draw(); if (G.phase === 'dive') await turning();
  }
  /** Twice an Ebb the story changes: when there is enough, and when there never will be. */
  let told = '', mourned: HeroId[] = three ? HEROES.filter(k => G.heroes[k].lost) : [];
  async function turning() {
    const w = goal(G), gone = HEROES.filter(k => G.heroes[k].lost && !mourned.includes(k)), left = ([1, 2, 3] as const).reduce((n, d) => n + (d <= G.edge && anyPlaceLeft(G, d) ? (G.gems[d] < 0 ? 99 : G.gems[d]) : 0), 0) + HEROES.filter(k => G.heroes[k].enemy).length * law(G).fightGems, now = gone.length ? 'lost' : w.have - lightHome(G) >= w.need ? 'enough' : w.have + left < w.need ? 'never' : ''; if (!now || told === now || told === 'never' || told === 'lost') return; told = now; busy = true; layer.el.classList.add('busy'); cardEl.classList.remove('on');
    if (now === 'enough') { sound('enough'); await say('That is enough for everyone. Now get them home.', 1700); } else { sound('never'); await say(gone.length ? three ? `${name(gone[0])} is gone. The rest of the way is without them.` : `Without ${inline(gone[0])}, this Ebb can’t be won. Save who you can.` : 'There is not enough down here for everyone now. Who will you save?', 2400); if (three && gone.length) { mourned = [...mourned, ...gone]; told = ''; } } hush(); busy = false; layer.el.classList.remove('busy'); draw();
  }
  const cityLook = (): Look => { const n = Math.max(0, G.sun); return { art: 'city', dark: .1 + (G.sun < 0 ? .12 : 0), warm: Math.min(1.5, .2 + n * (n < 6 ? .12 : .17)), silt: .1, embers: Math.min(1, n * .14), sea: 0, bright: Math.min(1.12, (n < 6 ? .6 : .7) + n * .06), sun: Math.min(1.5, n < 6 ? (n / 6) ** 1.7 : n / 6) }; };
  const SUN = { x: .737, y: .28 };
  /** A gem leaves the pile and lands where it was spent. */
  async function spendGem(to: { x: number; y: number }, land: () => void) { const from = [...panelEl.querySelectorAll('.tray .gem')].pop()?.getBoundingClientRect(); if (!from || !settings.motion) return land(); const g = svg(GEM, 'flying'); layer.el.append(g); await g.animate([{ transform: `translate(${from.x + from.width / 2}px,${from.y + from.height / 2}px) scale(.8)` }, { transform: `translate(${(from.x + to.x) / 2}px,${Math.min(from.y, to.y) - 40}px) scale(1.5)`, offset: .5, easing: 'ease-in' }, { transform: `translate(${to.x}px,${to.y}px) scale(.5)` }], { duration: beat(560), easing: 'ease-out', fill: 'both' }).finished; g.remove(); land(); }
  const cityCam = (): Cam => stage.narrow ? { x: .62, y: .66, zoom: .72 } : { x: .5, y: .5, zoom: 1 };

  /* ---- drawing ---- */
  const can = (f: (a: Action) => boolean) => legal(G).find(f);
  function draw() { view = G; const key = (document.activeElement as HTMLElement)?.dataset?.key; layer.el.dataset.phase = G.phase; layer.el.dataset.nights = G.mode; layer.el.dataset.sun = G.sun > 0 ? 'lit' : 'out'; layer.el.style.setProperty('--hero', HERO[selected].colour); drawTop(); drawCrew(); drawRail(); placeTokens(); lamps(); drawPins(); drawEnd(); drawPanel(); if (stage.narrow && G.phase === 'dive') stage.aim(cam()); mood();
    const again = key ? layer.el.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]:not([inert] *)`) : null; const first = layer.scope.first!(); const turn = G.phase + G.night + (G.phase === 'bargain' ? G.bargainIndex : G.round), next = turn !== lastTurn && (G.phase === 'bargain' || G.phase === 'dive'); lastTurn = turn; const fresh = arrived; arrived = false; if (!layer.el.inert) refocus(panelEl.classList.contains('open') || (fresh && G.phase === 'dive') || next ? first : again?.offsetParent && !again.classList.contains('spent') ? again : first); if (!busy) announceTurn(); }
  function drawTop() {
    const need = seaNeeds(G), diving = G.phase !== 'bargain' && !inCity(G.phase);
    omenEl.hidden = !three || inCity(G.phase); omenEl.classList.toggle('plain', !G.omen); omenEl.replaceChildren(...(G.omen ? [svg(omenSign(G.omen)), h('span', {}, `Night ${G.night}: ${OMEN[G.omen].name}`)] : [h('span', {}, `Night ${G.night} of ${LONG.nights}`)])); omenEl.setAttribute('aria-label', G.omen ? `Night ${G.night}. ${OMEN[G.omen].name}. ${OMEN[G.omen].gives} ${OMEN[G.omen].takes}` : `Night ${G.night} of ${LONG.nights}`);
    roundEl.replaceChildren(...(G.phase === 'bargain' && at ? [h('b', {}, PLACES[at].name), h('span', {}, 'Just looking. Nobody has gone down yet.')] : G.phase === 'bargain' ? [h('b', {}, 'The Godmarket'), h('span', {}, `What does ${inline(selected)} want?`)] : diving ? [h('b', {}, `Round ${G.round}`), h('span', {}, G.edge === 0 ? '' : need > 6 ? 'The sea is still far out' : need <= 1 ? 'The sea will rise this round' : `The sea rises on ${need}${need < 6 ? ' or more' : ''}`)] : [h('b', {}, 'The city'), h('span', {}, 'The Ebb is over')]));
    sunEl.replaceChildren(svg('<svg viewBox="0 0 40 40"><g fill="#d29b55">' + Array.from({ length: 12 }, (_, i) => `<path d="M20 1l2.5 8h-5z" transform="rotate(${i * 30} 20 20)"/>`).join('') + '</g><circle cx="20" cy="20" r="9.5" fill="#fcdcab"/></svg>', 'ico'), h('b', {}, String(Math.max(0, G.sun)))); sunEl.setAttribute('aria-label', `Sun ${G.sun}`); sunEl.title = `The sun is at ${G.sun}. It burns ${burnsTonight(G)} when the Ebb ends.`;
    const w = goal(G); goalEl.hidden = inCity(G.phase); const first = three && w.sun > 0 && w.have < w.sun; goalEl.classList.toggle('met', w.have >= w.need); goalEl.replaceChildren(svg(GEM, 'gem'), h('b', {}, String(w.have)), !three && HEROES.some(k => G.heroes[k].lost) ? null! : h('span', {}, `of ${first ? w.sun : w.need}`), ...(first ? [svg(SUN_SIGN, 'for')] : [])); goalEl.title = `Bring home ${w.need} gems: ${w.sun} for the sun, ${w.debts} for the gods. Relics count towards debts.`; goalEl.setAttribute('aria-label', first ? `${w.have} of the ${w.sun} gems the sun needs, or ${w.need} to pay every god as well` : `${w.have} of the ${w.need} gems you need`);
  }
  function drawCrew() {
    crewEl.replaceChildren(...HEROES.map(k => { const x = view.heroes[k], me = HERO[k], adds = fightBonus(view, k), lostTo = forgets(x), turn = view.phase === 'dive' && active(view, k); const state = x.lost ? 'Lost' : x.home ? 'Home' : x.hp <= 0 ? 'Fallen' : G.phase === 'bargain' ? (stage.narrow ? '' : 'Path of ') + me.path : PLACES[x.at].short;
      return h('button', { class: `hero${k === selected ? ' chosen' : ''}${x.lost || x.home ? ' away' : ''}${x.hp <= 0 ? ' down' : ''}`, 'data-f': true, 'data-hero': k, 'data-key': 'hero' + k, style: `--c:${me.colour}`, 'aria-pressed': k === selected, 'aria-label': `${me.name}. ${state}. ${x.hp} of ${x.max} health. ${plural(x.gems, 'gem')}. Owes ${x.debt}.${adds ? ` Adds ${adds} to fights.` : ''}${lostTo.length ? ` Has forgotten ${lostTo.map(inline).join(' and ')}.` : ''}${x.rank ? ` Has risen ${x.rank === 1 ? 'once' : 'twice'}.` : ''}${turn ? ` ${plural(x.actions, 'action')} left.` : ''}`, onclick: () => choose(k) },
        h('span', { class: 'face', style: `background-image:url(${faceUrl(me.art)})` }, x.enemy && x.hp > 0 ? h('i', { class: 'alarm' }, '!') : null, x.god ? h('i', { class: 'scar', style: `color:${GOD[x.god].colour}`, html: SCAR[x.god] }) : null, ...lostTo.map((q, i) => h('i', { class: 'forgot', title: `Has forgotten ${inline(q)}`, style: `background-image:url(${faceUrl(HERO[q].art)});--i:${i}`, html: '<svg viewBox="0 0 20 20"><path d="M1 4 19 16M18 2 3 18M1 11 19 8"/></svg>' })), x.rank ? h('i', { class: 'rank', title: RANKS[k].slice(0, x.rank).map(q => q.name).join(', '), html: Array.from({ length: x.rank }, () => '<svg viewBox="0 0 20 10"><path d="M1 9 10 1.500 19 9l-3 .6L10 5 4 9.600z"/></svg>').join('') }) : null, adds ? h('i', { class: 'bonus', title: `Adds ${adds} to fight rolls` }, '+' + adds) : null), h('span', { class: 'facts' }, h('span', { class: 'who' }, svg(MARK[k], 'mark'), h('b', {}, me.name.replace('The ', '')), h('small', {}, state, turn ? h('span', { class: 'acts' }, Array.from({ length: actionsOf(x) }, (_, i) => h('i', { class: i < x.actions ? 'on' : '' }))) : null), k === selected && (G.phase === 'bargain' || turn) ? h('em', { class: 'acting' }, 'Now playing') : turn && !x.actions ? h('em', { class: 'acting spent' }, 'Done') : null), h('span', { class: 'hearts' }, Array.from({ length: x.max }, (_, i) => svg(HEART, i < x.hp ? 'heart' : 'heart gone'))),
          h('span', { class: 'bag' + (carries(x) > RULES.carry ? ' full' : '') }, x.lost || x.home || inCity(G.phase) ? null : Array.from({ length: carries(x) }, (_, i) => svg(GEM, i < x.gems ? 'gem' : 'gem slot')), x.relics.map(r => h('img', { src: iconUrl(RELICS[r].art), alt: RELICS[r].name })), x.god ? h('i', { class: 'gift', style: `--g:${GOD[x.god].colour}` }, GOD[x.god].name + (x.gift === 'A' ? ` ${x.shield}` : (x.gift === 'I' && !x.mask) || (x.gift === 'A2' && !x.stand) ? ' used' : '')) : null))); }));
  }
  function drawRail() {
    railEl.replaceChildren(...([0, 1, 2, 3] as Depth[]).map(d => { const gone = d > G.edge, here = HEROES.filter(k => G.heroes[k].at === d && !G.heroes[k].lost), n = G.gems[d];
      return h('button', { class: `depth${d === at ? ' now' : ''}${gone ? ' gone' : ''}`, 'data-f': true, 'data-key': 'depth' + d, 'aria-label': `Look at ${PLACES[d].name}${gone ? ', under the sea' : ''}`, onclick: () => { if (busy) return void skip?.(); if (d !== at) void peek(d); } }, h('b', {}, d ? String(d) : svg(LANTERN, 'lantern')), h('span', { class: 'who-here' }, here.map(k => h('i', { style: `color:${HERO[k].colour}`, html: MARK[k] }))), d ? h('small', {}, gone ? 'Sea' : n < 0 ? 'Endless' : svg(GEM, 'gem'), !gone && n >= 0 ? String(n) : '') : h('small', {}, 'Market')); }));
  }
  const LANTERN = '<svg viewBox="0 0 24 24"><path d="M8 6h8l3 6-3 7H8l-3-7zM10 3h4v3h-4zM9.500 20.500h5L12 23z" fill="currentColor"/><path d="M12 8.500 14.500 12 12 16.500 9.500 12z" fill="#050505"/></svg>';
  async function peek(d: Depth) { busy = true; closePanel(); await go(d, 'cut'); busy = false; const s = selected, there = HEROES.find(k => G.heroes[k].at === d && active(G, k)); if (there) selected = there; draw(); if (!there) selected = s; }
  const spend = 'Costs 1 action.';
  const found = (x: State['heroes'][HeroId], n: number) => { const t = takeable(G, x, n); return t === n ? plural(n, 'gem') : t ? `${plural(t, 'gem')} (${carries(x) - x.gems === t ? 'hands nearly full' : 'the last'})` : 'nothing you can carry'; };
  /** Going home is for good, so leaving with nothing asks twice. */
  /** Leaving now would cost someone their life: say so, and ask twice. */
  const farewell = (ks: HeroId[], dragged?: HeroId) => { const left = strands(G, ks, dragged); return left.length ? `${left.map((k, i) => i ? inline(k) : name(k)).join(' and ')} will be lost to the sea. Nobody is left to bring them up.` : ''; };
  const leaving = (ks: HeroId[], run: () => void) => () => { const key = ks.join('') + G.round, last = at === 1 ? farewell(ks) : ''; if (last && sure !== key + '!') { sure = key + '!'; sound('locked'); cardEl.querySelector('.spent-why')?.remove(); cardEl.querySelector('p')?.after(h('p', { class: 'spent-why' }, `Choose again to go home anyway.`)); return; } if (last || at !== 1 || sure === key || ks.some(k => { const x = G.heroes[k]; return x.gems || x.relics.length || x.hp <= 2; })) return run(); sure = key; sound('locked'); cardEl.querySelector('.spent-why')?.remove(); cardEl.querySelector('p')?.after(h('p', { class: 'spent-why' }, `${ks.length > 1 ? 'They have' : name(ks[0]) + ' has'} no gems. Choose again to go home anyway.`)); };
  function pins(): Pin[] {
    const out: Pin[] = [], x = G.heroes[selected], p = PLACES[at], above = PLACES[Math.max(0, at - 1)].name.replace('The', 'the'), atTop = at === 1;
    if (G.phase === 'bargain') { if (at) return out; for (const g of ['V', 'A', 'I'] as GodId[]) { const sold = HEROES.find(k => G.heroes[k].god === g), t = GOD[g]; out.push({ key: 'god' + g, ...GOD_SPOT[g], kind: 'god', label: t.shrine, colour: t.colour, spent: sold ? `${t.name} has already sold a gift to ${inline(sold)}.` : undefined, action: 'Visit', card: () => [h('b', {}, `${t.name}, ${t.title}`), h('p', {}, GIFTS[offer(G, g)].text)], run: () => visit(g) }); } return out; }
    if (G.phase !== 'dive' || x.at !== at || !active(G, selected)) return out;
    const crew = HEROES.filter(k => active(G, k) && G.heroes[k].at === at && G.heroes[k].actions > 0), list = (ks: HeroId[]) => ks.map((k, i) => i ? inline(k) : name(k)).join(' and ');
    const tired = x.actions ? undefined : `${name(selected)} has no actions left this round.`;
    if (at > 0) { const ok = canSearch(G, x), why = tired ?? (ok ? undefined : x.enemy ? 'Deal with the enemy first.' : !anyPlaceLeft(G, at) ? `Nothing glows here any more. ${at < G.edge ? 'Go deeper, or go home.' : 'Time to climb.'}` : 'Your hands are full. Time to climb.');
      p.sites.forEach((s, i) => { const r = siteRules(G, at, i), kind = G.sites[at][i], worth = findGems(G, x, i), first = law(G).relicFrom, bare = placeEmpty(G, at, i), span = (a: number, b: number) => a === b ? `${a}` : `${a}\u2060–\u2060${b}`, deep = at === 3 && G.relicDeck.length > 0; out.push({ kindOf: kind, key: 'site' + i, x: s.x, y: s.y, kind: 'site', label: s.name, bare, spent: why ?? (bare ? 'Empty. This place has already given what it had.' : undefined), action: 'Search', card: () => [h('b', {}, s.name), h('p', { class: 'look' }, s.look), odds(n => n <= r.enemy ? 'bad' : n < r.gems ? false : 'good', `${r.enemy ? `${span(1, r.enemy)}: an enemy. ` : ''}${r.gems} to 6: gems.`), h('p', {}, r.enemy ? h('em', { class: 'bad' }, `${span(1, r.enemy)}: enemy.`) : null, r.enemy ? ' ' : null, r.gems - r.enemy > 1 ? `${span(r.enemy + 1, r.gems - 1)}: nothing. ` : null, h('em', { class: 'good' }, deep ? `${span(r.gems, first - 1)}: ${found(x, worth)}. ${span(first, 6)}: a relic` : `${r.gems}\u2060–\u20606: ${found(x, worth)}`), `. ${spend}`)], run: () => void act({ type: 'search', hero: selected, site: i }) }); }); }
    const down = can(a => a.type === 'move' && a.hero === selected && a.to === at + 1), up = can(a => a.type === 'move' && a.hero === selected && a.to === at - 1);
    if (p.down && at < 3) { const d = (at + 1) as Depth, gone = d > G.edge; out.push({ key: 'down', ...p.down, kind: 'stairs', label: gone ? 'Under the sea' : at ? 'Go deeper' : 'Go down', spent: gone ? 'The sea has taken the way down.' : tired, action: 'Go down', card: () => [h('b', {}, 'Down to ' + PLACES[d].name.replace('The', 'the')), h('p', {}, `${anyPlaceLeft(G, d) ? `Each find is worth ${plural(d, 'gem')}.` : 'Nothing glows there any more.'} ${d < law(G).lightFrom ? '' : x.gift === 'A3' || HEROES.some(k => active(G, k) && G.heroes[k].at === d && G.heroes[k].gift === 'A3') ? 'It is dark, but Ansel’s lantern lights it for free. ' : 'It is dark: the group burns 1 gem for light each round. '}${spend}`)], run: () => { if (down) void act(down); } }); if (down && crew.length > 1) out.push({ key: 'downAll', x: p.down.x - .085, y: p.down.y, kind: 'stairs', party: crew, label: crew.length > 2 ? 'All together' : 'Both together', action: 'Go down together', card: () => [h('b', {}, `${crew.length > 2 ? 'Everyone' : list(crew)} down to ${PLACES[d].name.replace('The', 'the')}`), h('p', {}, 'Costs each of them 1 action.')], run: () => void act(down, crew.filter(k => k !== selected)) }); }
    if (at > 0) out.push({ key: 'up', ...p.up, kind: 'stairs', label: at === 1 ? 'Go home' : 'Climb', spent: tired, action: at === 1 ? 'Go home' : 'Climb', card: () => [h('b', {}, atTop ? 'Home to the Market' : 'Up to ' + above), h('p', {}, atTop ? farewell([selected]) || `Safe, with everything you carry. You can’t dive again ${three ? 'tonight' : 'this Ebb'}. ${spend}` : spend)], run: leaving([selected], () => { if (up) void act(up); }) });
    if (up && crew.length > 1) out.push({ key: 'upAll', x: p.up.x - .085, y: p.up.y, kind: 'stairs', party: crew, label: crew.length > 2 ? 'All together' : 'Both together', action: 'Go up together', card: () => [h('b', {}, `${crew.length > 2 ? 'Everyone' : list(crew)} ${atTop ? 'home to the Market' : 'up to ' + above}`), h('p', {}, atTop ? 'Safe, and home for good. Costs each of them 1 action.' : 'Costs each of them 1 action.')], run: leaving(crew, () => void act(up, crew.filter(k => k !== selected))) });
    for (const a of legal(G)) if (a.type === 'drag' && a.hero === selected) { const q = home(a.friend); out.push({ key: 'drag' + a.friend, x: q.x, y: q.y - .012, kind: 'friend', label: 'Drag ' + inline(a.friend), action: 'Drag up', card: () => [h('b', {}, `Drag ${inline(a.friend)} up`), h('p', {}, (at === 1 && farewell([a.hero], a.friend)) || 'Costs both actions. You both move up one level.')], run: () => { const last = at === 1 ? farewell([a.hero], a.friend) : '', key = 'drag' + a.friend + G.round; if (last && sure !== key) { sure = key; sound('locked'); cardEl.querySelector('.spent-why')?.remove(); cardEl.querySelector('p')?.after(h('p', { class: 'spent-why' }, 'Choose again to go home anyway.')); return; } void act(a); } }); }
    return out;
  }
  let shown: Pin | null = null, shownFor: HeroId = selected;
  function drawPins() {
    pinsEl.replaceChildren(...pins().map(p => { const b = h('button', { class: `pin ${p.kind}${p.party ? ' party' : ''}${p.kindOf ? ' ' + p.kindOf : ''}${p.spent ? ' spent' : ''}${p.bare ? ' bare' : ''}${p.kind === 'site' && G.searched.includes(at + ':' + p.key.slice(4)) ? ' seen' : ''}`, 'data-f': true, 'data-key': p.key, 'data-x': p.x, 'data-y': p.y, style: p.colour ? `--c:${p.colour}` : '', 'aria-label': p.label + '. ' + (p.spent ?? p.card().map(c => typeof c === 'string' ? c : c instanceof HTMLElement ? c.getAttribute('aria-label') ?? c.textContent : '').slice(1).join(' ')), onfocus: () => show(p), onclick: () => { if (busy) return void skip?.(); if (p.spent) { sound('back'); show(p); return; } if (device === 'touch' && p.kind !== 'god') { show(p); const go = cardEl.querySelector('.do'); go?.classList.remove('nudge'); void (go as HTMLElement)?.offsetWidth; go?.classList.add('nudge'); return; } /* on touch, looking is always free: only the big button acts */ p.run(); } },
      h('i', { class: 'ring', html: p.party ? `<svg viewBox="0 0 40 40"><path d="${p.key === 'upAll' ? 'M8 17 20 5l12 12' : 'M8 23l12 12 12-12'}" fill="none" stroke="currentColor" stroke-width="4"/>${p.party.map((k, i, l) => `<circle cx="${20 + (i - (l.length - 1) / 2) * 11}" cy="${p.key === 'upAll' ? 28 : 12}" r="4.600" fill="${HERO[k].colour}" stroke="#050505" stroke-width="1.5"/>`).join('')}</svg>` : p.kind === 'stairs' ? `<svg viewBox="0 0 40 40"><path d="${p.key === 'up' ? 'M8 25 20 12l12 13M8 33 20 20l12 13' : 'M8 8l12 13L32 8M8 16l12 13 12-13'}" fill="none" stroke="currentColor" stroke-width="4"/></svg>` : p.kind === 'friend' ? '<svg viewBox="0 0 40 40"><path d="M20 5v24M10 15 20 5l10 10M8 35h24" fill="none" stroke="currentColor" stroke-width="4"/></svg>' : p.kind === 'god' ? seal(MARK[{ V: 'R', A: 'B', I: 'L' }[p.key.slice(3)]!]) : placeIcon(at, +p.key.slice(4)) }), h('span', {}, p.label)); return b; }));
    /* a card left over from another hero, or for a place that has gone, must never act */ if (!pinsEl.children.length || shownFor !== selected || (shown && !pinsEl.querySelector(`[data-key="${shown.key}"]`))) { shown = null; cardEl.replaceChildren(); cardEl.classList.remove('on'); }
  }
  function show(p: Pin) {
    shown = p; shownFor = selected; cardEl.classList.add('on'); cardEl.replaceChildren(...[...p.card(), p.spent ? h('p', { class: 'spent-why' }, p.spent) : h('button', { class: 'do', tabindex: -1, onclick: () => { if (!busy && shown === p && shownFor === selected) p.run(); } }, p.action)].filter((x): x is Node | string => !!x)); lamps({ x: p.x, y: p.y }); if (stage.narrow) stage.aim({ x: p.x });
  }
  function drawEnd() {
    endEl.replaceChildren(); if (G.phase === 'bargain' && at) endEl.append(h('button', { class: 'end', 'data-f': true, 'data-key': 'end', onclick: () => { if (!busy) void settleOn(selected); } }, h('b', {}, 'Back'), h('small', {}, 'To the Market'))); else if (G.phase === 'bargain') endEl.append(h('button', { class: 'end quiet', 'data-f': true, 'data-key': 'end', onclick: () => void act({ type: 'walkPast' }) }, h('b', {}, 'Walk past'), h('small', {}, 'Buy nothing')));
    if (G.phase !== 'dive') return; const need = seaNeeds(G), left = unused(), soon = coming(G), dark = soon.some(c => c.type === 'dark' && c.heroes.length), foes = soon.some(c => c.type === 'strike' && c.wounds), why = dark === foes ? '' : dark ? ': no light' : ': enemy', hurt = soon.reduce((n, c) => n + (c.type === 'strike' ? c.wounds : c.type === 'dark' ? c.wounds * c.heroes.length : 0), 0);
    endEl.append(h('button', { class: 'end' + (left ? ' quiet' : ' ready'), 'data-f': true, 'data-key': 'end', onfocus: () => showEnd(), onblur: (e: FocusEvent) => { if (armed !== 'end') return; armed = ''; const b = e.currentTarget as HTMLElement, s = b.querySelector('small'); b.classList.remove('armed'); if (s?.dataset.was) s.textContent = s.dataset.was; }, onclick: (e: MouseEvent) => { if (busy) return void skip?.(); if (armed !== 'end' && careful()) { sound('tap'); showEnd(); armSoon(e.currentTarget as HTMLElement); return; } endRound(); } }, h('b', {}, 'End round'), h('small', { class: hurt ? 'bad' : '' }, hurt ? `${plural(hurt, 'wound')} coming${why}` : left ? `${plural(left, 'action')} unused` : 'Then the sea rolls'), odds(n => n >= need && 'bad', `The sea rises on ${need} or more`)));
  }
  const unused = () => HEROES.reduce((n, k) => n + (active(G, k) ? G.heroes[k].actions : 0), 0), drowning = () => seaNeeds(G) > 6 ? [] : HEROES.filter(k => G.heroes[k].at === G.edge && G.edge > 0 && G.heroes[k].hp <= 0 && !G.heroes[k].lost), careful = () => unused() > 0 || drowning().length > 0 || coming(G).some(c => warn(c).bad);
  /** Ending a round can't be undone, so with anything still at stake it takes two presses. */
  const armSoon = (b: HTMLElement) => { armed = 'end'; const s = b.querySelector('small'); if (s) s.dataset.was ??= s.textContent ?? ''; if (s) s.textContent = device === 'touch' ? 'Tap again to end it' : 'Press again to end it'; b.classList.add('armed'); };
  /** Before the round ends, say plainly what is about to happen. */
  function showEnd() {
    const need = seaNeeds(G), left = unused(); shown = { key: 'end', x: .5, y: .5, kind: 'site', label: '', action: 'End round', card: () => [], run: endRound }; shownFor = selected; cardEl.classList.add('on');
    cardEl.replaceChildren(h('b', {}, 'When the round ends'), ...coming(G).map(warn).map(w => h('p', { class: w.bad ? 'spent-why' : '' }, w.text)), h('p', {}, need > 6 ? 'The sea can’t rise yet.' : `The sea takes Terrace ${G.edge} on ${need <= 1 ? 'any roll' : need + (need < 6 ? ' or more' : '')}.${HEROES.some(k => active(G, k) && G.heroes[k].at === G.edge) ? '' : ' Nobody is there.'}`), need <= 6 && HEROES.some(k => active(G, k) && G.heroes[k].at === G.edge) ? h('p', { class: 'spent-why' }, `Anyone there drops everything and takes ${RULES.seaWounds} wounds.`) : '', ...drowning().map(k => h('p', { class: 'spent-why' }, `If it does, ${inline(k)} is lost for good.`)), left ? h('p', { class: 'look' }, `${plural(left, 'action')} still unused.`) : '');
  }
  const endRound = () => { if (busy) return void skip?.(); void act({ type: 'endRound' }); };
  function choose(k: HeroId) { if (busy) return void skip?.(); if (G.heroes[k].lost) { sound('back'); return; } if (G.phase === 'bargain' || (G.phase === 'dive' && k === selected && G.heroes[k].at === at) || G.phase === 'dive' && G.heroes[k].home) return openHero(k, G); if (G.phase !== 'dive') { sound('back'); return; } selected = k; sound('hero' + k); void settleOn(k); }
  async function settleOn(k: HeroId) { if (G.heroes[k].at !== at) { busy = true; closePanel(); drawCrew(); await go(G.heroes[k].at); busy = false; } draw(); }
  function cycle(d: number) { if (busy || G.phase !== 'dive') return; const up = HEROES.filter(k => active(G, k)), fresh = up.filter(k => G.heroes[k].actions || k === selected), live = fresh.length > 1 ? fresh : up; if (live.length < 2) return; choose(live[(live.indexOf(selected) + d + live.length) % live.length]); }

  /* ---- big moments ---- */
  /** Moments worth reading. For a breath after they open, a press meant for the screen before does nothing. */
  const CALM: Record<string, number> = { dawn: 800, omen: 900, god: 550, 'end-screen': 900 }; let calm = 0;
  function openPanel(cls: string, art: string | null, body: (Node | null)[], options: Option[], back: (() => void) | null = null) {
    const kind = cls.split(' ')[0], again = panelEl.classList.contains('open') && panelEl.classList.contains(kind); if (!again) calm = performance.now() + (CALM[kind] ?? 0);
    panelBack = back; panelEl.inert = false; panelEl.className = 'panel open ' + cls + (again ? '' : ' carved'); pinsEl.inert = railEl.inert = true; endEl.inert = true; cardEl.classList.remove('on'); layer.el.classList.add('has-panel');
    panelEl.replaceChildren(...[art ? h('img', { class: 'panel-art', src: artUrl(art), alt: '' }) : null, h('div', { class: 'panel-body' }, body, h('div', { class: 'options' }, options.map((o, i) => h('button', { class: 'option' + (o.quiet ? ' quiet' : '') + (o.face ? ' faced' : ''), 'data-f': true, 'data-key': 'opt' + i, 'aria-disabled': o.off ? 'true' : null, onclick: () => { if (busy) return void skip?.(); if (performance.now() < calm) return; if (o.off) return void sound('locked'); o.run(); } }, o.face ? h('i', { class: 'mini', style: `background-image:url(${faceUrl(HERO[o.face].art)});--c:${HERO[o.face].colour}` }) : null, h('b', {}, o.label), o.off || o.note ? h('small', {}, o.off || o.note) : null, o.odds ?? null))))].filter(x => !!x) as Node[]); if (kind === 'foe' && art) meet(art, cls.includes('rise'));
  }
  /** Where an enemy stands: the free space beside the words, or above them on a tall screen. The pictures have empty borders, so each has its own size. */
  const FRAME: Record<string, [number, number, number, number]> = { 'enemy-1': [530, 920, 100, 888], 'enemy-2': [510, 920, 236, 881], 'enemy-3': [585, 920, 23, 881] };
  let stand = { x: 0, y: 0, w: 1, h: 1 };
  function placeFoe(name: string) {
    const [w, h0, top, foot] = FRAME[name], body = panelEl.querySelector('.panel-body')?.getBoundingClientRect(), W = innerWidth, H = innerHeight, tall = W <= H || W <= 760, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const L = tall ? 0 : rem, R = tall ? W : Math.max(W * .42, (body?.width ? body.left : W * .52) - rem), T = tall ? (H <= 720 ? 4.6 : 7) * rem : 4.4 * rem, B = tall ? (body?.height ? body.top + rem : H * .52) : H - (H < 480 ? 1 : 5.2) * rem;
    const k = Math.min((B - T) / (foot - top), (R - L) * 1.02 / (w * .86)); stand = { x: (L + R) / 2 - w * k / 2, y: B - foot * k, w: w * k, h: h0 * k };
  }
  function meet(name: string, fresh: boolean) {
    placeFoe(name); stage.show(name, () => stand, fresh); const t = tokens[selected], z = stage.narrow ? .9 : 1.5; stage.aim({ x: t.tx + (stage.narrow ? 0 : .22 / z), y: t.ty - .02, zoom: z });
  }
  function closePanel() { if (panelEl.classList.contains('foe') && panelEl.classList.contains('open')) { stage.leaveFigure(); stage.aim(cam()); } panelBack = null; panelEl.inert = true; panelEl.classList.remove('open', 'held'); pinsEl.inert = railEl.inert = endEl.inert = false; layer.el.classList.remove('has-panel'); }
  function visit(g: GodId) {
    const t = GOD[g], sells = GIFTS[offer(G, g)], others = HEROES.filter(k => k !== selected && !G.heroes[k].lost), years = legal(G).some(a => a.type === 'buy' && a.god === g && a.pay === 'year'); sound(g); hold(.3, 1800); stage.aim({ x: GOD_SPOT[g].x, y: .4, zoom: stage.narrow ? 1 : 1.9 });
    const leave = () => { stage.aim(cam()); closePanel(); sound('back'); draw(); };
    openPanel('god', t.art, [h('p', { class: 'kicker', style: `color:${t.colour}` }, t.title), h('h2', {}, t.name), h('p', { class: 'quote' }, `“${sells.greet}”`), three ? h('p', { class: 'gift-name' }, `${G.night > 1 ? 'New tonight: ' : ''}${sells.name}, until morning`) : null, h('p', { class: 'gift-line' }, sells.text), h('p', { class: 'ask' }, `What will ${inline(selected)} pay${three ? ', for good' : ''}?${debtAsked(G) ? ` Tonight a gift also adds ${debtAsked(G)} to their debt.` : ''}`)], [
      { label: 'A year of life', note: three ? '1 less health, every night from now on' : '1 less health for this Ebb', off: years ? undefined : G.omen === 'jealous' ? 'Not tonight. Only memories' : 'There are no years left to give', run: () => { void act({ type: 'buy', god: g, pay: 'year' }); } },
      ...others.map(k => ({ label: 'Every memory of ' + inline(k), note: k === 'B' ? 'No more dragging, and no help from the Bearer' : selected === 'B' ? `You can’t drag, heal or share breath with ${inline(k)}` : 'You can’t drag each other up', off: forgets(G.heroes[selected]).includes(k) ? 'Already sold' : forgets(G.heroes[k]).includes(selected) ? `${name(k)} already sold it. It is worth nothing now` : undefined, run: () => { void act({ type: 'buy', god: g, pay: 'memory' as const, forget: k }); } })), { label: 'Step back', quiet: true, run: leave }], leave); refocus(panelEl.querySelector<HTMLElement>('.option:not([aria-disabled])'));
  }
  let metEnemy = '';
  function drawPanel() {
    const x = G.heroes[selected];
    if ((G.phase === 'dive' && x.enemy && active(G, selected) && x.at === at) || G.phase === 'fight') {
      const foe = FOE[x.at]!, bonus = fightBonus(G, selected), prize = winGems(G, x), need = Math.max(1, RULES.fightNeeds[x.at] - bonus), wounds = RULES.fightWounds[x.at], o: Option[] = [], fresh = metEnemy !== selected + G.round + x.actions; const dice = () => odds(n => n >= need && 'good', `You win on ${need} or more`);
      if (G.phase === 'fight') { for (const a of legal(G)) { if (a.type === 'sharedBreath') o.push({ label: 'Shared Breath: roll again', note: 'If it fails too, the Bearer takes the wounds', odds: dice(), run: () => void act(a) }); if (a.type === 'neverFull') o.push({ label: 'Never Full: eat a gem and win', note: takeable(G, { ...x, gems: x.gems - 1 }, prize) ? `Costs 1 gem, then the win pays ${takeable(G, { ...x, gems: x.gems - 1 }, prize)}` : 'The city never gets that gem', run: () => void act(a) }); if (a.type === 'takeWounds') o.push({ label: `Take ${plural(wounds, 'wound')}`, note: name(G.fight!.target), quiet: true, run: () => void act(a) }); } }
      else { for (const a of legal(G)) { if (!('hero' in a) || a.hero !== selected) continue; if (a.type === 'fight') o.unshift({ label: 'Fight', note: `Costs 1 action. Win ${takeable(G, x, prize) ? plural(takeable(G, x, prize), 'gem') + (takeable(G, x, prize) < prize ? carries(x) - x.gems === takeable(G, x, prize) ? ', all you can carry' : ', all that is left here' : '') : 'and it is gone'}. Lose and take ${plural(wounds, 'wound')}`, odds: dice(), run: () => void act(a) }); if (a.type === 'forgetMe') o.push({ label: 'Forget Me', note: x.rank && takeable(G, x, prize) ? `Free. Take ${plural(takeable(G, x, prize), 'gem')} as it leaves. ${x.forgetMe} left` : `Free. It leaves, with no gems. ${x.forgetMe} left`, run: () => void act(a) }); if (a.type === 'kindness') o.push({ label: 'Last Kindness', note: `The Bearer lays it to rest, for 1 action. ${takeable(G, x, prize) ? `Take ${plural(takeable(G, x, prize), 'gem')}` : 'It is gone'}`, run: () => void act(a) }); if (a.type === 'glove') o.push({ label: 'Plague Doctor’s Glove', note: 'Give it 2 of your wounds. It dies', run: () => void act(a) }); if (a.type === 'move') o.push({ label: a.to > x.at ? 'Slip away, deeper' : x.at === 1 ? 'Slip away, home' : 'Slip away, up', note: a.to === 0 ? farewell([a.hero]) || 'Costs 1 action. Home for good: no more diving' : 'Costs 1 action. Leaves the enemy behind', quiet: true, run: () => { const key = 'slip' + a.hero + G.round; if (a.to === 0 && farewell([a.hero]) && sure !== key) { sure = key; sound('locked'); const b = [...panelEl.querySelectorAll('.option')].find(b => b.textContent?.startsWith('Slip away, home'))?.querySelector('small'); if (b) b.textContent = farewell([a.hero]) + ' Choose again to go anyway.'; return; } void act(a); } }); }
        if (!x.actions) o.push({ label: 'End round', note: `No actions left. ${x.shield ? 'It will strike, but Ansel’s gift holds' : x.swallow ? 'It will strike, but the Ravener swallows it' : `It will hit for ${plural(law(G).strikeWounds[x.at], 'wound')}`}${x.at === G.edge && seaNeeds(G) <= 6 ? `. The sea may also take this terrace, on ${seaNeeds(G) <= 1 ? 'any roll' : seaNeeds(G) + (seaNeeds(G) < 6 ? ' or more' : '')}` : ''}`, quiet: true, run: () => { const n = unused(), b = panelEl.querySelector('.option:last-child small'); if (n && b && armed !== 'foe-end') { armed = 'foe-end'; sound('tap'); b.textContent = `${plural(n, 'action')} still unused by the others. ${device === 'touch' ? 'Tap' : 'Press'} again to end the round`; return; } endRound(); } }); }
      metEnemy = selected + G.round + x.actions; openPanel('foe' + (fresh ? ' rise' : ''), foe.art, [h('p', { class: 'kicker' }, G.phase === 'fight' ? 'The roll failed' : 'It has found ' + inline(selected)), h('h2', {}, foe.name), h('p', { class: 'quote' }, foe.line)], o); return;
    }
    if (G.phase === 'pain') { if (!(panelEl.classList.contains('open') && panelEl.classList.contains('pain'))) { hold(.3, 1500); sound('pain'); } openPanel('pain', 'bearer', [h('p', { class: 'kicker', style: `color:${HERO.B.colour}` }, 'The round is ending'), h('h2', {}, 'Take the Pain?'), h('p', {}, `The Bearer has ${G.heroes.B.hp} health. They can carry a crewmate’s wounds.`), ...coming(G).map(warn).filter(w => w.bad).map(w => h('p', { class: 'spent-why' }, 'Next: ' + w.text))], legal(G).sort((a, b) => HEROES.some(k => k !== 'B' && !G.heroes[k].home && !G.heroes[k].lost && G.heroes[k].hp <= 2) ? 0 : +(b.type === 'skipPain') - +(a.type === 'skipPain')).map(a => a.type === 'takePain' ? { label: `${plural(a.wounds, 'wound')} from ${inline(a.from)}`, note: G.heroes.B.hp <= a.wounds ? 'The Bearer will fall' : `Leaves the Bearer at ${G.heroes.B.hp - a.wounds}`, run: () => void act(a) } : { label: 'Not this time', quiet: true, run: () => void act(a) })); return; }
    if (G.phase === 'page') { openPanel('pageback', 'card-marrows-blank-page', [h('p', { class: 'kicker', style: `color:${HERO.L.colour}` }, 'Marrow’s Blank Page'), h('h2', {}, 'The Page remembers'), h('p', {}, 'One hero takes back what they sold, and keeps the gift.')], legal(G).map(a => ({ label: a.type === 'restore' ? name(a.hero) : '', note: a.type === 'restore' ? (last => last === 'year' ? 'Gets a year back: +1 health' : 'Remembers ' + inline(last))(G.heroes[a.hero].sold.at(-1)!) : '', run: () => void act(a) }))); return; }
    if (G.phase === 'choose') return drawChoose(); if (G.phase === 'dawn') return drawDawn(); if (G.phase === 'end') return drawEndScreen(); closePanel();
  }
  function drawChoose(later = false) {
    const c = G.choosing!, owing = HEROES.filter(k => !G.heroes[k].lost), low = G.sun < RULES.sunNeeds, again = panelEl.classList.contains('choose') && panelEl.classList.contains('open'); if (!later) stage.look_(cityLook());
    const go1 = (a: Action, snd: string) => { if (busy) return; sure = ''; const key = (document.activeElement as HTMLElement)?.dataset.key, seat = key ? panelEl.querySelector(`[data-key="${key}"]`)?.getBoundingClientRect() : null; if (a.type === 'burn') void spendGem(stage.project(SUN.x, SUN.y), () => { stage.look_(cityLook()); stage.flare(); sound(snd, 0, G.sun); if (G.sun === RULES.sunNeeds) { stage.flare(1.5); hold(.2, 1800); sound('enough', .35); } mood(); rumble(90, .5); }); else if (a.type === 'pay' && seat) void spendGem({ x: seat.right - 40, y: seat.y + seat.height / 2 }, () => sound(snd)); else sound(snd); G = play(G, a).state; rumble(40); writeSave({ state: G, log, spots }); drawTop(); drawChoose(a.type === 'burn'); if (a.type !== 'burn') stage.look_(cityLook()); const now = key ? panelEl.querySelector<HTMLElement>(`[data-key="${key}"]:not([disabled])`) : null; refocus(now && !now.classList.contains('done') ? now : panelEl.querySelector<HTMLElement>('.give[data-key^=pay]:not(.done):not([disabled])') ?? panelEl.querySelector<HTMLElement>('.give:not(.done):not([disabled])') ?? panelEl.querySelector<HTMLElement>('[data-key=done]')); };
    panelBack = null; panelEl.inert = false; panelEl.className = 'panel open choose' + (again ? '' : ' carved'); layer.el.classList.add('has-panel'); pinsEl.inert = railEl.inert = endEl.inert = true;
    const row = (key: string, colour: string, title: string, sub: string, done: boolean, a: Action | undefined, verb: string, snd: string) => h('button', { class: 'give' + (done ? ' done' : ''), 'data-f': true, 'data-key': key, disabled: !a || (done && !three), style: `--c:${colour}`, onclick: () => a && go1(a, snd) }, h('b', {}, title), h('small', {}, sub), h('em', {}, done ? a && three ? `${verb} more` : 'Done' : a ? verb : ''));
    panelEl.replaceChildren(h('div', { class: 'panel-body' }, h('p', { class: 'kicker' }, `The sun burned ${burnsTonight(G)}`), h('h2', {}, 'Now choose'), h('div', { class: 'tray' }, h('b', {}, c.pool ? plural(c.pool, 'gem') + ' left' : 'No gems left'), h('span', { class: 'gems' }, Array.from({ length: c.pool }, () => svg(GEM, 'gem'))), c.credit ? h('small', {}, `and ${c.credit} from relics, for debts only`) : null),
      h('div', { class: 'gives' }, row('burn', '#d29b55', 'The sun', G.sun <= 0 ? `Out. ${plural(1 - G.sun, 'more gem', 'more gems')} to light it, ${RULES.sunNeeds - G.sun} to make it bright` : !low && three && G.night < LONG.nights ? `At ${G.sun}. Bright: a hero will rise. Extra light lasts into tomorrow` : three && G.night < LONG.nights ? `At ${G.sun}. The city lives. At ${RULES.sunNeeds}, a hero rises too` : three ? `At ${G.sun}. You need ${RULES.sunNeeds} to win` : `At ${G.sun}. The city needs ${RULES.sunNeeds}`, !low, can(a => a.type === 'burn'), 'Feed 1', 'burn'), owing.map(k => row('pay' + k, HERO[k].colour, `${name(k)}’s debt`, G.heroes[k].debt ? `Owes ${G.heroes[k].debt}${three ? G.heroes[k].debt >= LONG.takenAt ? `. Unless you pay ${G.heroes[k].debt - LONG.takenAt + 1}, ${GOD[OWES[k]].name} takes them` : '. Unpaid: 1 less health, for good' : ''}` : 'Paid', !G.heroes[k].debt, can(a => a.type === 'pay' && a.hero === k), 'Pay 1', 'pay')), c.relics.map(r => row('sell' + r, '#a79f8a', 'Sell ' + RELICS[r].name, `Clears up to ${RELIC[r].size} debt`, false, can(a => a.type === 'sell' && a.relic === r), 'Sell', 'pay'))),
      h('div', { class: 'options' }, h('button', { class: 'option', 'data-f': true, 'data-key': 'done', onclick: (ev: MouseEvent) => { const r = result(G); if (c.pool && (three || !(r.sun && r.debts)) && legal(G).some(x => x.type === 'burn' || x.type === 'pay') && sure !== 'finish') { sure = 'finish'; sound('locked'); (ev.currentTarget as HTMLElement).replaceChildren(h('b', {}, `Leave ${plural(c.pool, 'gem')} unspent?`), h('small', {}, 'Choose again to finish')); return; } log.push(`${three ? `Night ${G.night}` : 'The Ebb'} ended with the sun at ${Math.max(0, G.sun)}.`); void act({ type: 'finish' }); } }, h('b', {}, three ? 'Let the sun rise' : 'Finish the Ebb'), h('small', {}, c.pool ? plural(c.pool, 'gem') + ' unspent' : 'It is done')), h('button', { class: 'option quiet', 'data-f': true, 'data-key': 'undo', onclick: (ev: MouseEvent) => { if (sure !== 'undo') { sure = 'undo'; sound('locked'); (ev.currentTarget as HTMLElement).replaceChildren(h('b', {}, 'Take every gem back?'), h('small', {}, 'Choose again to do it')); return; } go1({ type: 'resetChoice' }, 'back'); } }, h('b', {}, 'Take it all back')))));
  }
  function drawEndScreen() {
    if (ended) return; ended = true; const r = result(G); if (three) return endNights(); hold(0, r.won ? 5200 : 6500); sound(r.won ? 'victory' : 'defeat'); rumble(400); stage.look_(cityLook()); if (r.sun) stage.flare(1.2);
    const stageOf = G.sun >= 7 ? 'The streets are bright.' : G.sun >= RULES.sunNeeds ? 'The light holds.' : G.sun >= 4 ? 'The outer streets go dim.' : G.sun >= 1 ? 'Someone you know is missing tonight.' : 'The city goes dark.'; const line = (ok: boolean, t: string) => h('p', { class: ok ? 'yes' : 'not' }, t);
    openPanel('end-screen ' + (r.won ? 'won' : 'failed'), null, [h('p', { class: 'kicker' }, `${r.won ? 'You won' : 'Not a win this time'}, in ${plural(G.round, 'round')}`), h('h2', {}, r.won ? 'Even the gods are quiet' : r.lost.length ? 'You came home without everyone' : r.sun ? 'The light holds, but the gods are waiting' : 'The city grows darker'), line(r.home, r.home ? 'Everyone is home.' : r.lost.map((k, i) => i ? inline(k) : name(k)).join(' and ') + (r.lost.length > 1 ? ' are' : ' is') + ' lost to the sea.'), line(r.sun, `The sun is at ${G.sun}. ${stageOf}`), line(r.debts, r.debts ? 'Every god is paid.' : 'The gods collect what is owed.'), r.owing.length ? h('ul', { class: 'toll' }, r.owing.map(k => h('li', {}, h('i', { class: 'mini', style: `background-image:url(${faceUrl(HERO[k].art)})`, html: SCAR[OWES[k]] }), h('span', {}, `${name(k)} still owed ${G.heroes[k].debt}. ${GOD[OWES[k]].name} takes a year of their life.`)))) : null], [
      ...after('Dive again')]);
  }
  const after = (again: string): Option[] => [{ label: again, run: () => { leave(); void startGame(stage, null, exit, G.mode, true); } }, { label: 'What happened', quiet: true, run: () => openLog() }, { label: 'Main menu', quiet: true, run: () => { leave(); exit(); } }];

  /* ---- between the nights ---- */
  /** Every light goes out, and then the sun climbs only as far as you paid for. */
  async function sunrise() {
    const to = cityLook(), up = G.sun > 0, steps = 14; let cut = false; const rest = async (ms: number) => { if (!cut) cut = await pauseFor(ms); }; stage.look_({ dark: .93, bright: .16, sun: 0, warm: .05, embers: 0 }); sound('dark'); await rest(1100); if (cut) return stage.look_(to);
    placeEl.replaceChildren(h('b', {}, up ? MORNINGS[G.night - 1] : 'Dark'), h('span', {}, morningLine(G))); placeEl.classList.add('morning', 'show'); if (!up) { sound('never'); await rest(2600); return stage.look_(to); }
    for (let i = 1; i <= steps && !cut; i++) { const p = (i / steps) ** 1.4, mix = (a: number, b: number) => a + (b - a) * p; stage.look_({ dark: mix(.93, to.dark), bright: mix(.16, to.bright ?? 1), sun: (to.sun ?? 1) * p, warm: mix(.05, to.warm), embers: to.embers * p }); if (i === 5) sound(G.sun >= RULES.sunNeeds ? 'enough' : 'burn'); await rest(165); }
    if (cut) return stage.look_(to);
    if (G.sun >= RULES.sunNeeds) { stage.flare(1.1); rumble(260, .5); } await rest(1500);
  }
  /** A god comes for what is owed: a year, or the hero. */
  async function collect(k: HeroId, all: boolean) {
    const g = OWES[k], t = GOD[g]; openPanel('reckon', t.art, [h('p', { class: 'kicker', style: `color:${t.colour}` }, t.title), all ? priceTag(k) : priceTag(null), h('h2', {}, all ? `${t.name} takes ${inline(k)}` : `${t.name} takes a year`), h('p', { class: 'look' }, all ? `${name(k)} owed ${G.heroes[k].debt}. There was nothing else left to take.` : `${name(k)} still owes ${G.heroes[k].debt}. 1 less health, for good.`)], []); panelEl.inert = true;
    hold(all ? .05 : .2, beat(all ? 3000 : 1500)); sound(all ? 'scratch' : 'crack', beat(all ? 350 : 550) / 1000); await pauseFor(700); sound(g); if (all) sound('lost', .5); stage.flash(); stage.shakeBy(all ? 1 : .5); rumble(all ? 700 : 260, 1); art()?.classList.add('lean'); await pauseFor(all ? 3200 : 1700);
  }
  /** Morning: what it cost, and who climbs. */
  function drawDawn() {
    const d = G.dawn!, ups = legal(G).filter(a => a.type === 'rise'), bright = G.sun >= RULES.sunNeeds; stage.look_(cityLook());
    const why = ups.length ? 'The sun is bright. One of you rises on their path.' : d.rose ? `${name(d.rose)} has risen.` : bright ? 'The sun is bright, and nobody has further to climb.' : `The sun is at ${G.sun}. At ${RULES.sunNeeds}, one of you would have gained a power.`;
    openPanel('dawn', null, [h('p', { class: 'kicker' }, MORNINGS[G.night - 1]), h('h2', {}, ups.length ? 'Who rises?' : d.rose ? 'Rest while it lasts' : bright ? 'A bright day' : 'The day is short'), scars(G), h('p', { class: 'ask' }, why)], ups.length ? ups.map(a => { const k = (a as { hero: HeroId }).hero, up = RANKS[k][G.heroes[k].rank]; return { face: k, label: `${name(k)}: ${up.name}`, note: up.text, run: () => void act(a) }; }) : [{ label: 'Let night fall', note: G.night + 1 === LONG.nights ? 'The last one' : 'The sea is pulling back again', run: () => void act({ type: 'nightfall' }) }]);
  }
  /** Someone takes a step on their path. It gives a power, and quietly takes something. */
  async function risen(k: HeroId, rank: number) {
    const me = HERO[k], up = RANKS[k][rank - 1], takes = h('p', { class: 'price-line', style: `color:${me.colour}` }, up.price), carved = h('span', { class: 'steps', html: Array.from({ length: LONG.ranks }, (_, i) => `<svg viewBox="0 0 40 20" class="${i < rank ? 'on' : ''}${i === rank - 1 ? ' new' : ''}"><path d="M2 18 20 3 38 18l-6 1.200L20 10 8 19.200z"/></svg>`).join('') }); openPanel('rising', me.art, [h('p', { class: 'kicker', style: `color:${me.colour}` }, `Path of ${me.path}, ${rank === 1 ? 'first' : 'second'} step`), carved, h('h2', {}, up.name), h('p', { class: 'gift-line' }, up.text), takes], []); panelEl.inert = true; hold(.2, beat(2200)); sound('hero' + k); sound('relic', .25); rumble(400, .8); stage.flare(1.3); await pauseFor(2300); takes.classList.add('show'); sound('nothing'); await pauseFor(2400);
  }
  /** The light goes, and the omen shows what is different tonight. */
  async function fallNight() {
    told = ''; mourned = HEROES.filter(k => G.heroes[k].lost); seen.clear(); striking = false; sure = ''; for (const k of HEROES) delete spots[k]; selected = HEROES[G.bargainIndex]; view = G;
    sound('dark'); stage.look_({ dark: .9, bright: .6 }); await pauseFor(900); await showOmen();
  }
  async function showOmen() {
    const o = G.omen!, s = OMEN_SCENE[o]; music({ deep: .55, sea: .35, depth: 2 }); sound(o === 'jealous' ? 'I' : o === 'restless' || o === 'dark' ? 'enemy2' : o === 'singing' ? 'relic' : 'sea');
    const cam = stage.narrow ? { ...s.cam, zoom: 1 } : s.cam; await stage.travel({ art: s.art, dark: o === 'dark' ? .8 : .42, warm: .7, silt: .5, embers: .3, sea: s.sea }, 'cut', { cam }); void stage.fly({ ...cam, zoom: cam.zoom * 1.12 }, 14000);
    layer.el.dataset.phase = 'omen'; await new Promise<void>(done => { openPanel('omen', null, [svg(omenSign(o), 'omen-sign'), ...omenBody(G)], [{ label: 'Enter the Godmarket', run: () => { sound('step'); closePanel(); done(); } }]); busy = false; layer.el.classList.remove('busy'); refocus(panelEl.querySelector<HTMLElement>('.option:not([aria-disabled])')); }); busy = true; layer.el.classList.add('busy'); writeSave({ state: G, log, spots, read: G.night }); lastPhase = 'bargain'; layer.el.dataset.phase = 'bargain'; drawTop(); drawCrew(); await go(0, 'cut');
  }
  function readOmen() { if (!G.omen) return; sound('tap'); const close = goBack(() => void l.close()); const l = openLayer('page omen-page', [h('div', { class: 'panel-body' }, svg(omenSign(G.omen), 'omen-sign'), ...omenBody(G)), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close, ok: close }); }
  function endNights() {
    const r = result(G), out = G.sun <= 0, none = r.lost.length === HEROES.length, best = writeBest({ marks: r.marks, nights: r.nights }); hold(0, r.won ? 5200 : 6500); sound(r.won ? 'victory' : 'defeat'); rumble(400); stage.look_(cityLook()); if (r.sun) stage.flare(1.2);
    const title = none ? 'Nobody came home' : out ? 'The city goes dark' : !r.sun ? 'The city lives, in the half-dark' : r.marks === 3 ? 'Three mornings, and everyone saw them' : !r.home ? 'The light holds. Not for everyone' : 'The light holds, and the gods are waiting';
    openPanel('end-screen nights ' + (r.won ? 'won' : 'failed'), null, [h('p', { class: 'kicker' }, r.won ? r.marks === 3 ? 'You won, and saved everything' : `You won. ${r.marks} of 3 saved` : `Not a win this time. ${r.nights ? `The city lived ${plural(r.nights, 'night')}` : 'The city fell on the first night'}`), h('h2', {}, title), marks(G), reckoning(G), h('p', { class: 'look' }, cost(G)), best ? h('p', { class: 'best' }, 'Your best so far') : null], after('Play again'));
  }
  function openLog() { const close = goBack(() => void l.close()); const l = openLayer('page', [h('header', {}, h('h2', {}, 'What happened')), h('ol', { class: 'scroll log', tabindex: 0, 'data-f': true }, log.map(x => h('li', {}, x))), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close }); const list = l.el.querySelector('.log')!; list.scrollTop = list.scrollHeight; }
  function pause() {
    if (layer.el.inert) return; sound('tap'); const close = goBack(() => void l.close()); const item = (t: string, run: () => void) => h('button', { class: 'item', 'data-f': true, onclick: () => { sound('step'); run(); } }, h('span', {}, t));
    const l = openLayer('pause-menu', [h('h2', {}, 'Paused'), h('nav', {}, item('Resume', () => void l.close()), item('Rules', () => three && inCity(G.phase) ? openRules(NIGHTS_CHAPTER) : openRules()), G.omen && !inCity(G.phase) ? item('Tonight’s omen', () => readOmen()) : null, item('What happened', openLog), item('Settings', () => openSettings(stage)), item('Save and leave', () => { void l.close(); leave(); exit(); })), h('p', { class: 'about' }, 'Your game saves itself after every move.'), promptBar([{ key: 'back', label: 'Resume', run: close }])], { back: close, menu: close });
  }
  function leave() { ended = true; stage.onFrame = null; stage.pad = 0; leanFromStick.fn = null; stage.leaveFigure(); removeEventListener('resize', refit); removeEventListener('pointermove', dragMove); removeEventListener('pointerup', dragEnd); removeEventListener('pointercancel', dragEnd); stage.setLamps([]); void layer.close(); }

  /** Before the first bargain, say what this is all for. */
  function task() {
    const w = goal(G), row = (ico: string, a: string, b: string, cls = '') => h('li', {}, svg(ico, cls), h('span', {}, h('b', {}, a), h('small', {}, b)));
    return new Promise<void>(done => { openPanel('task', null, [h('p', { class: 'kicker' }, three ? 'Three nights. Three heroes. You lead them all' : 'You lead all three heroes'), h('h2', {}, three ? `Tonight, bring home ${w.need} gems` : `Bring home ${w.need} gems`), h('ul', { class: 'needs' }, row(GEM, `${w.sun} for the sun`, three ? `It burns ${burnsTonight(G)} tonight. Above 0, the city lives. At ${RULES.sunNeeds}, a hero gains a power` : `It is at ${G.sun} now, and burns ${burnsTonight(G)} tonight`), row(MARK.R, `${w.debts} for the gods`, three ? 'Every hero owes 2, and 2 more each night' : `Every hero already owes ${RULES.debt}`), row(HEART, 'And nobody left behind', 'The sea is coming back'))], [{ label: 'Who is going?', run: () => { sound('step'); closePanel(); meetCrew(done); } }]); layer.el.classList.remove('busy'); refocus(panelEl.querySelector<HTMLElement>('.option:not([aria-disabled])')); });
  }
  /** Then say who is going. A price only hurts if you know who you are losing. */
  function meetCrew(done: () => void) {
    openPanel('task crew', null, [h('p', { class: 'kicker' }, 'Your crew'), h('h2', {}, 'These three go down'), crewIntro(), h('p', { class: 'look' }, 'Choose a hero’s card at any time to read more about them.')], [{ label: 'Enter the Godmarket', run: () => { sound('step'); closePanel(); drawPins(); done(); } }]); refocus(panelEl.querySelector<HTMLElement>('.option:not([aria-disabled])'));
  }
  /* ---- begin ---- */
  selected = G.phase === 'bargain' ? HEROES[G.bargainIndex] : HEROES.find(k => active(G, k) && G.heroes[k].actions) ?? 'R'; at = G.phase === 'bargain' ? 0 : G.heroes[selected].at;
  layer.el.classList.add('busy'); drawTop(); drawCrew(); drawRail();
  if (save && G.omen && save.read !== G.night && G.phase === 'bargain' && G.bargainIndex === HEROES.findIndex(k => !G.heroes[k].lost)) await showOmen(); else if (!inCity(G.phase)) { await go(at, 'cut'); lastPhase = G.phase; } busy = false; if (!save) await task(); await settle(); layer.el.classList.remove('busy');
}

async function prologue(stage: Stage) {
  let next: () => void = () => {}, done = false; const words = h('p', { class: 'story', 'aria-live': 'polite' }); const step = () => { stage.hurry(); next(); }, end = () => { done = true; stage.hurry(); next(); };
  const l = openLayer('prologue', [words, promptBar([{ key: 'ok', label: 'Next', run: step }, { key: 'back', label: 'Skip', run: end }])], { ok: step, back: end, menu: end }); l.el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('.prompt')) step(); });
  music({ deep: .5, city: .35, sea: .25, depth: 2 });
  for (const [i, s] of PROLOGUE.entries()) {
    if (done) break; words.classList.remove('show'); const cam: Cam = [{ x: .62, y: .5, zoom: 1.1 }, { x: .5, y: .45, zoom: 1.15 }, { x: .5, y: .5, zoom: 1.05 }, { x: .5, y: .45, zoom: 1.05 }][i];
    await stage.travel({ art: s.art, dark: .15, warm: s.art === 'terrace-1' ? 1 : .5, silt: .4, embers: .4, sea: 0 }, 'cut', { cam }); if (done) break; void stage.fly({ ...cam, zoom: cam.zoom * 1.16 }, 9000); words.textContent = s.text; words.classList.add('show'); sound('page');
    await new Promise<void>(r => { next = r; setTimeout(r, beat(7500)); });
  }
  void l.close();
}
