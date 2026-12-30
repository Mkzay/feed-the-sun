import { settings } from '../platform/settings.ts';
import { h, svg, wait } from './dom.ts';
import { goBack, hush, LOCK, openLayer, promptBar, type Layer } from './shell.ts';
import { dock, setDock, type Tab } from './phone-dock.ts';
import { isPhone, onTurn } from '../platform/phone.ts';
import { anyKey, device, onDevice, stepBack } from '../platform/input.ts';
import { music, sound, wakeAudio } from '../audio/audio.ts';
import { TIPS } from '../content/text.ts';
import type { Stage } from '../stage/stage.ts';
import { openSettings } from './settings-screen.ts';
import { openRules } from './rules-screen.ts';
import { openCharacters } from './characters-screen.ts';
import { openGame } from './board/board.ts';
import { loadGame, savedGames } from '../platform/games.ts';
import { crewOf, facesOf, nightOf, openGames, storyOf, whereOf } from './games-screen.ts';
import { loadArt, loadOpening } from './art.ts';
import { introSeen } from './intro.ts';
import { comeBack, stay } from '../platform/here.ts';
import { playTutorial } from './tutorial.ts';
import { invitedTo, openTogether } from './online-screen.ts';
import { savedRooms } from '../platform/rooms.ts';
import { serverUrl } from '../online/server.ts';
import { supportButton } from './support.ts';

const logo = () => h('h1', { class: 'logo' }, h('img', { src: import.meta.env.BASE_URL + 'logo.svg', alt: 'Feed the Sun' }));
export async function boot(stage: Stage) {
  const wedges = Array.from({ length: 24 }, (_, i) => `<path class="w" d="M50 ${i % 2 ? 9 : 5} L${i % 2 ? 53 : 54.5} 24 L${i % 2 ? 47 : 45.5} 24Z" transform="rotate(${i * 15} 50 50)"/>`).join('');
  const sun = svg(`<svg viewBox="0 0 100 100">${wedges}<circle class="core" cx="50" cy="50" r="20"/></svg>`, 'sun'); const tip = h('p', { class: 'tip' }, TIPS[Math.floor(Math.random() * TIPS.length)]);
  /* whoever is quick may click before the first screen is there. That click counts */ let eager = false; const early = () => { eager = true; }; anyKey.add(early);
  const layer = openLayer('loading', [sun, h('p', { class: 'loading-word' }, 'Lighting the sun'), tip]); const paths = sun.querySelectorAll('.w');
  let shown = 0, goal = 0; const tick = setInterval(() => { if (shown < goal) paths[shown++]?.classList.add('lit'); }, 45);
  await Promise.all([loadArt(stage, p => { goal = Math.round(p * 24); }), document.fonts.ready, wait(settings.motion ? 1300 : 0)]); while (shown < 24) await wait(30); clearInterval(tick); sun.classList.add('full'); await wait(350);
  /* loading the page again leads back to the game that was open. The board is unfolded behind the loading picture */
  const at = new URLSearchParams(location.search).has('join') ? null : comeBack();
  if (at && !('slot' in at && !loadGame(at.slot))) {
    anyKey.delete(early); for (const e of ['pointerdown', 'keydown']) addEventListener(e, wakeAudio, { once: true }); if (eager) wakeAudio();
    const menu = () => mainMenu(stage); if ('room' in at) { await layer.close(); void stage.travel(TITLE, 'cut'); stage.setLamps([]); mainMenu(stage, false, at.room, at.role); void stage.carve(); return; }
    await Promise.race([stage.carve(), wait(25000)]); await layer.close(); if ('slot' in at) return openGame(stage, menu, at.slot); await playTutorial(stage, 'Main menu').over; return menu();
  }
  await layer.close(); await title(stage, () => { anyKey.delete(early); return eager; });
}
const TITLE = { sun: 1, art: 'title', dark: .1, warm: .45, silt: .35, embers: .5, sea: 0 };
async function title(stage: Stage, clicked: () => boolean) {
  const seen = stage.travel(TITLE, 'cut', { cam: stage.upright ? { x: .5, y: .41, zoom: 1 } : stage.narrow ? { x: .74, y: .5, zoom: 1 } : { x: .5, y: .5, zoom: 1.04 } }); stage.setLamps([]); if (!introSeen()) void loadOpening(stage);
  const hint = h('p', { class: 'press', hidden: true }); onDevice(() => { hint.textContent = device === 'touch' ? 'Tap to begin' : device === 'mouse' ? 'Click or press any key' : 'Press any button'; });
  const layer = openLayer('title', [logo(), hint]);
  /* the picture first, then the invitation. The boards are built after that, in small steps, so a click is always heard */
  void seen.then(() => { hint.hidden = false; void stage.carve(); });
  if (clicked()) await seen; else await new Promise<void>(r => { const f = () => { anyKey.delete(f); r(); }; anyKey.add(f); });
  wakeAudio(); sound('ignite'); stage.flash(); layer.el.classList.add('go'); await wait(450); void layer.close(); mainMenu(stage, false, invitedTo());
}
/** `list` opens the saved games on top, for coming back from a new game that was not started. `invited` is the code from a friend's link. */
export function mainMenu(stage: Stage, list = false, invited: string | null = null, as: 'player' | 'display' = 'player') {
  if (!invited) stay(null); music({ city: .35, sea: .2, theme: .6 }); stage.look_({ ...TITLE, warm: .6 }); stage.aim(isPhone() && stage.upright ? { x: .5, y: .48, zoom: 1 } : stage.upright ? { x: .5, y: .66, zoom: 1 } : stage.narrow ? { x: .74, y: .42, zoom: 1 } : { x: .54, y: .46, zoom: 1.05 });
  let layer: Layer; const about = h('p', { class: 'about', 'aria-live': 'polite' }); const saves = savedGames(), last = saves[0], rooms = savedRooms();
  const items: { label: string; about: string; run: () => void; locked?: boolean; look: { x: number; y: number; zoom: number } }[] = [
    ...(last ? [{ label: 'Continue', about: `${crewOf(last.state)}. ${nightOf(last.state)}, ${whereOf(last.state)}.`, look: { x: .56, y: .5, zoom: 1.12 }, run: () => void begin(last.slot) }] : []),
    { label: 'Single player', about: saves.length ? `Start a new game, or choose from your ${saves.length === 1 ? 'saved game' : `${saves.length} saved games`}.` : 'One to three heroes. Find the key to the next ring, feed the sun, and bring everyone home.', look: { x: .6, y: .56, zoom: 1.2 }, run: () => saves.length ? games() : void begin(null) },
    { label: 'Multiplayer', about: serverUrl() ? rooms.length ? `An early test. Go back to ${rooms.length > 1 ? `one of your ${rooms.length} games` : `game ${rooms[0].code}`}, or start another.` : 'An early test. Two to nine friends, one hero each, in one room or far apart.' : 'Not open yet. One crew, private debts, and secret deals from the gods.', locked: !serverUrl(), look: { x: .5, y: .62, zoom: 1.25 }, run: () => together() },
    { label: 'Tutorial', about: 'Learn the game in about two minutes. You can’t lose, and it changes nothing in your games.', look: { x: .55, y: .44, zoom: 1.22 }, run: () => void learn() },
    { label: 'Rules', about: 'Learn by trying. Roll the dice, fight, and hold back the dark.', look: { x: .52, y: .4, zoom: 1.2 }, run: () => { stage.aim({ x: .5, y: .4, zoom: 1.35 }); openRules(); } },
    { label: 'Characters', about: 'Heroes, gods and the forgotten dead.', look: { x: .62, y: .5, zoom: 1.28 }, run: () => openCharacters() },
    { label: 'Settings', about: 'Sound, text size, motion and screen edges.', look: { x: .56, y: .5, zoom: 1.08 }, run: () => openSettings(stage) },
  ];
  const games = () => openGames(slot => void begin(slot), () => void begin(null), changed => { if (changed) { void layer.close(); mainMenu(stage); } });
  const together = (code: string | null = null) => openTogether(stage, () => { layer.el.classList.add('go'); void layer.close(); }, () => mainMenu(stage), code, code ? as : undefined);
  let begun = false;
  async function begin(slot: number | null) { if (begun) return; begun = true; /* a double click must not start two games */ offTurn(); setDock(null); layer.el.classList.add('go'); await wait(200); void layer.close(); await openGame(stage, () => mainMenu(stage), slot, () => mainMenu(stage, savedGames().length > 0)); }
  async function learn() { if (begun) return; begun = true; offTurn(); setDock(null); layer.el.classList.add('go'); await wait(200); void layer.close(); await playTutorial(stage, 'Main menu').over; mainMenu(stage); }
  const buttons = items.map(it => h('button', { class: 'item' + (it.locked ? ' locked' : ''), 'data-f': true, 'aria-disabled': it.locked, onfocus: () => { about.textContent = it.about; if (!stage.narrow) stage.aim({ x: it.look.x, y: Math.min(.5, it.look.y), zoom: 1 + (it.look.zoom - 1) * .5 }); }, onclick: (e: MouseEvent) => {
    if (it.locked) { sound('locked'); const b = e.currentTarget as HTMLElement; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } sound('step'); it.run(); } }, h('span', {}, it.label), it.locked ? svg(LOCK, 'lock') : null));
  const item = (label: string) => items.find(x => x.label === label)!, tabs: Partial<Record<Tab, string>> = { friends: 'Multiplayer', heroes: 'Characters', rules: 'Rules', settings: 'Settings' };
  /** Turning the phone changes the whole page, but never under a page that is open on top. */
  const offTurn = onTurn(() => { const swap = () => { if (begun || layer.el.inert || layer.el.classList.contains('phone-home') === isPhone()) return; watch.disconnect(); offTurn(); void layer.close(); mainMenu(stage); }, watch = new MutationObserver(swap); watch.observe(layer.el, { attributes: true, attributeFilter: ['inert'] }); swap(); });
  if (isPhone()) {
    setDock(to => { hush.on = true; if (layer.el.inert) stepBack(); hush.on = false; if (to !== 'home') item(tabs[to]!).run(); });
    const card = last ? h('button', { class: 'ph-card', 'data-f': true, 'data-menu': 'Continue', onclick: () => { sound('step'); item('Continue').run(); } }, facesOf(last.state), h('span', { class: 'say' }, h('b', {}, 'Continue'), h('span', {}, crewOf(last.state)), h('small', {}, `${nightOf(last.state)}, ${whereOf(last.state)}`), h('small', {}, storyOf(last.state))))
      : h('button', { class: 'ph-card first', 'data-f': true, 'data-menu': 'Single player', onclick: () => { sound('step'); void begin(null); } }, h('span', { class: 'say' }, h('b', {}, 'Start your first night'), h('small', {}, 'One to three heroes. Find the key to the next ring, feed the sun, and bring everyone home.')));
    const more = h('div', { class: 'ph-more' }, last ? h('button', { class: 'ph-small', 'data-f': true, 'data-menu': 'New game', onclick: () => { sound('step'); void begin(null); } }, 'New game') : null, last ? h('button', { class: 'ph-small', 'data-f': true, 'data-menu': 'Single player', onclick: () => { sound('step'); games(); } }, saves.length > 1 ? `All ${saves.length} games` : 'Saved games') : null, rooms.length && serverUrl() ? h('button', { class: 'ph-small', 'data-f': true, 'data-menu': 'Room', onclick: () => { sound('step'); together(); } }, rooms.length > 1 ? `Friends: ${rooms.length} games` : `Friends: ${rooms[0].code}`) : null, h('button', { class: 'ph-small', 'data-f': true, 'data-menu': 'Tutorial', onclick: () => { sound('step'); item('Tutorial').run(); } }, 'Tutorial'));
    layer = openLayer('menu phone-home', [logo(), h('div', { class: 'ph-play' }, supportButton(), card, more), dock('home')], {}, () => card); if (list) games(); if (invited) together(invited); return;
  }
  setDock(null); layer = openLayer('menu', [logo(), h('nav', { 'aria-label': 'Main menu' }, buttons), about, supportButton(), promptBar([{ key: 'ok', label: 'Choose' }])], {}, () => buttons[0]); if (list) games(); if (invited) together(invited);
}
export { goBack };
