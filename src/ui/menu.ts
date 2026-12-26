import { settings } from '../platform/settings.ts';
import { h, svg, wait } from './dom.ts';
import { goBack, LOCK, openLayer, promptBar, type Layer } from './shell.ts';
import { anyKey, device, onDevice } from '../platform/input.ts';
import { music, sound, wakeAudio } from '../audio/audio.ts';
import { TIPS } from '../content/text.ts';
import type { Stage } from '../stage/stage.ts';
import { openSettings } from './settings-screen.ts';
import { openRules } from './rules-screen.ts';
import { openCharacters } from './characters-screen.ts';
import { boardSave, openGame } from './board/board.ts';
import { loadArt, loadOpening } from './art.ts';
import { introSeen } from './intro.ts';
import { BOARD } from '../engine/board.ts';

const logo = () => h('h1', { class: 'logo' }, h('img', { src: import.meta.env.BASE_URL + 'logo.svg', alt: 'The Godmarket' }));
export async function boot(stage: Stage) {
  const wedges = Array.from({ length: 24 }, (_, i) => `<path class="w" d="M50 ${i % 2 ? 9 : 5} L${i % 2 ? 53 : 54.5} 24 L${i % 2 ? 47 : 45.5} 24Z" transform="rotate(${i * 15} 50 50)"/>`).join('');
  const sun = svg(`<svg viewBox="0 0 100 100">${wedges}<circle class="core" cx="50" cy="50" r="20"/></svg>`, 'sun'); const tip = h('p', { class: 'tip' }, TIPS[Math.floor(Math.random() * TIPS.length)]);
  const layer = openLayer('loading', [sun, h('p', { class: 'loading-word' }, 'Lighting the sun'), tip]); const paths = sun.querySelectorAll('.w');
  let shown = 0, goal = 0; const tick = setInterval(() => { if (shown < goal) paths[shown++]?.classList.add('lit'); }, 45);
  await Promise.all([loadArt(stage, p => { goal = Math.round(p * 24); }), document.fonts.ready, wait(settings.motion ? 1300 : 0)]); while (shown < 24) await wait(30); clearInterval(tick); sun.classList.add('full'); await wait(350);
  await layer.close(); await title(stage);
}
const TITLE = { sun: 1, art: 'title', dark: .1, warm: .45, silt: .35, embers: .5, sea: 0 };
async function title(stage: Stage) {
  void stage.travel(TITLE, 'cut', { cam: stage.upright ? { x: .5, y: .5, zoom: 1 } : stage.narrow ? { x: .74, y: .5, zoom: 1 } : { x: .5, y: .5, zoom: 1.04 } }); stage.setLamps([]); if (!introSeen()) void loadOpening(stage);
  const hint = h('p', { class: 'press' }); onDevice(() => { hint.textContent = device === 'touch' ? 'Tap to begin' : device === 'mouse' ? 'Click or press any key' : 'Press any button'; });
  const layer = openLayer('title', [logo(), hint]);
  await new Promise<void>(r => { const f = () => { anyKey.delete(f); r(); }; anyKey.add(f); });
  wakeAudio(); sound('ignite'); stage.flash(); layer.el.classList.add('go'); await wait(450); void layer.close(); mainMenu(stage);
}
export function mainMenu(stage: Stage) {
  music({ city: .35, sea: .2, theme: .6 }); stage.look_({ ...TITLE, warm: .6 }); stage.aim(stage.upright ? { x: .5, y: .66, zoom: 1 } : stage.narrow ? { x: .74, y: .42, zoom: 1 } : { x: .54, y: .46, zoom: 1.05 });
  let layer: Layer; const about = h('p', { class: 'about', 'aria-live': 'polite' }); const save = boardSave(), where = save ? `night ${save.night}${save.chapter ? '' : ` of ${BOARD.nights}`}` : '';
  const items: { label: string; about: string; run: () => void; locked?: boolean; look: { x: number; y: number; zoom: number } }[] = [
    ...(save ? [{ label: 'Continue', about: save.phase === 'bargain' ? `Back to the Market, on ${where}.` : save.phase === 'choose' || save.phase === 'dawn' ? `Back to the morning after ${where}.` : `Back to round ${save.round}, on ${where}.`, look: { x: .56, y: .5, zoom: 1.12 }, run: () => void begin() }] : []),
    { label: 'Single player', about: save ? 'Start a new game. This replaces your saved one.' : 'One to three heroes. Find the key to the next ring, feed the sun, and bring everyone home.', look: { x: .6, y: .56, zoom: 1.2 }, run: () => save ? askNew() : void begin(true) },
    { label: 'Multiplayer', about: 'Not open yet. One crew, private debts, and secret deals from the gods.', locked: true, look: { x: .5, y: .62, zoom: 1.25 }, run: () => {} },
    { label: 'Rules', about: 'Learn by trying. Roll the dice, fight, and hold back the dark.', look: { x: .52, y: .4, zoom: 1.2 }, run: () => { stage.aim({ x: .5, y: .4, zoom: 1.35 }); openRules(); } },
    { label: 'Characters', about: 'Heroes, gods and the forgotten dead.', look: { x: .62, y: .5, zoom: 1.28 }, run: () => openCharacters() },
    { label: 'Settings', about: 'Sound, text size, motion and screen edges.', look: { x: .56, y: .5, zoom: 1.08 }, run: () => openSettings(stage) },
  ];
  /** A new game replaces the saved one, so ask first. The safe choice comes first. */
  function askNew() {
    const close = goBack(() => void l.close()); const item = (t: string, run: () => void) => h('button', { class: 'item', 'data-f': true, onclick: () => { sound('step'); void l.close(); run(); } }, h('span', {}, t));
    const l = openLayer('pause-menu', [h('h2', {}, 'Leave your game?'), h('nav', {}, item('Keep playing it', () => void begin()), item('Start a new one', () => void begin(true)), item('Back', () => {})), h('p', { class: 'about' }, `You are on ${where}. Starting again loses it for good.`), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close });
  }
  let begun = false;
  async function begin(anew = false) { if (begun) return; begun = true; /* a double click must not start two games */ layer.el.classList.add('go'); await wait(200); void layer.close(); await openGame(stage, () => mainMenu(stage), anew); }
  const buttons = items.map(it => h('button', { class: 'item' + (it.locked ? ' locked' : ''), 'data-f': true, 'aria-disabled': it.locked, onfocus: () => { about.textContent = it.about; if (!stage.narrow) stage.aim({ x: it.look.x, y: Math.min(.5, it.look.y), zoom: 1 + (it.look.zoom - 1) * .5 }); }, onclick: (e: MouseEvent) => {
    if (it.locked) { sound('locked'); const b = e.currentTarget as HTMLElement; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } sound('step'); it.run(); } }, h('span', {}, it.label), it.locked ? svg(LOCK, 'lock') : null));
  layer = openLayer('menu', [logo(), h('nav', { 'aria-label': 'Main menu' }, buttons), about, promptBar([{ key: 'ok', label: 'Choose' }])], {}, () => buttons[0]);
}
export { goBack };
