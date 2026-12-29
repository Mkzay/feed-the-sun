import type { Stage } from '../stage/stage.ts';
import { music, sound } from '../audio/audio.ts';
import { LESSONS } from '../content/lessons.ts';
import { savedGames } from '../platform/games.ts';
import { inside, stay } from '../platform/here.ts';
import { practiceNight, type Practice } from './board/practice.ts';
import { startBoard } from './board/board.ts';
import { h } from './dom.ts';
import { openLayer, root } from './shell.ts';

const ASKED = 'godmarket.tutorial', LESSON = 'godmarket.board.lesson', TIPS = 'godmarket.board.hints';
const get = (key: string) => { try { return localStorage.getItem(key); } catch { return '1'; } }, put = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* storage is off: ask again next time */ } };
/** The question comes only once. */
export const markAsked = () => put(ASKED, '1');
/** Somebody who has never played here, and was never asked. */
export const newcomer = () => ![ASKED, LESSON, TIPS, 'godmarket.board.crew'].some(get) && !savedGames().length;
/** Whoever finished it knows the first lessons already. Everything else is still explained when it comes up. */
function learned() { if (get(LESSON) === null) put(LESSON, String(LESSONS.length)); let told: string[] = []; try { told = JSON.parse(get(TIPS) ?? '[]') ?? []; } catch { /* start a new list */ } put(TIPS, JSON.stringify([...new Set([...told, 'walk', 'search', 'enemy', 'sea'])])); }

/** Plays the practice night on top of whatever is open. `after` is what its last button says. `stop` closes it at once. */
export function playTutorial(stage: Stage, after: string): { over: Promise<void>; stop: () => void } {
  markAsked(); /* in a waiting room, that room is what a reload goes back to */ const at = inside(), alone = !at || 'tutorial' in at; if (alone) stay({ tutorial: true }); const under = [...root.querySelectorAll<HTMLElement>('.layer')]; for (const l of under) l.classList.add('waiting-under'); let finish = () => {};
  const over = new Promise<void>(done => { finish = () => { if (alone) stay(null); for (const l of under) l.classList.remove('waiting-under'); done(); }; }), practice: Practice = { after, done: false, stop: () => {} };
  void startBoard(stage, 0, practiceNight(), () => { if (practice.done) learned(); title(stage); finish(); }, false, null, practice);
  return { over, stop: () => { practice.stop(); finish(); } };
}
/** The picture behind the menu and the waiting room. */
function title(stage: Stage) { void stage.travel({ art: 'title', dark: .1, warm: .5, silt: .3, embers: .5, sea: 0, sun: 1 }, 'cut'); stage.setLamps([]); music({ city: .35, sea: .2, theme: .6 }); }

/** Asked once, after the story. Null means the player went back. */
export function offerTutorial(stage: Stage): Promise<boolean | null> {
  title(stage); return new Promise(done => {
    const answer = (yes: boolean | null) => { if (yes !== null) markAsked(); sound(yes === null ? 'back' : 'step'); void l.close(); done(yes); };
    const l = openLayer('prologue look-up offer', [h('div', {}, h('h2', {}, 'Do you want to play the tutorial?'), h('p', {}, 'It takes about two minutes, and you can’t lose.'),
      h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'tutorial-yes', onclick: () => answer(true) }, h('b', {}, 'Yes, show me')), h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'tutorial-no', onclick: () => answer(false) }, h('b', {}, 'No, start the game'), h('small', {}, 'It’s always in the main menu')))], { back: () => answer(null) }, () => root.querySelector<HTMLElement>('.offer [data-key=tutorial-yes]'));
  });
}
