import { h, plural } from './dom.ts';
import { goBack, openLayer, promptBar } from './shell.ts';
import { faceUrl } from './art.ts';
import { sound } from '../audio/audio.ts';
import { refocus } from '../platform/input.ts';
import { saveGame, savedGames, type Game } from '../platform/games.ts';
import { BOARD, CHAPTER, WARD, quest, told, type BState } from '../engine/board.ts';
import { HERO } from '../content/text.ts';
import { BOSS } from '../content/clues.ts';
import { WARD_BOSS } from '../content/ward.ts';
import { ARCHIVE_BOSS } from '../content/archive.ts';

/** "The Ravener", "Ravener and Bearer", "Ravener, Bearer and Lacuna". */
export const crewOf = (s: BState) => { const all = s.crew.map(k => HERO[k].name); if (all.length === 1) return all[0]; const n = all.map(x => x.replace('The ', '')); return `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };
export const nightOf = (s: BState) => `Night ${s.night}${s.chapter ? '' : ` of ${BOARD.nights}`}`;
export const whereOf = (s: BState) => s.phase === 'bargain' ? 'in the Market' : s.phase === 'choose' || s.phase === 'dawn' ? 'the morning after' : `round ${s.round}`;
/** How far the story has got, in one line. */
export function storyOf(s: BState) {
  const q = quest(s); if (!q) return 'An older game, played over three nights';
  return q === 'vaults' ? `In Ring 3. ${s.archive!.known.length} of 3 Fading Vaults found` : q === 'vaultKey' ? 'In Ring 3. Trap the key between the vaults' : q === 'rounds' ? `In Ring 2. ${s.ward!.known.length} of ${WARD.enough} of the Matron’s stops` : q === 'matron' ? 'In Ring 2. You know the Matron’s rounds' : q === 'gate' ? s.archive?.opened ? 'The gate to Ring 3 is open' : `The gate to Ring ${s.ward?.opened ? 3 : 2} is open` : q === 'boss' ? `You have the key. ${(told(s) === 3 ? ARCHIVE_BOSS : told(s) === 2 ? WARD_BOSS : BOSS).name} guards the gate` : q === 'key' ? 'You know what the key looks like. Find it' : `${s.chapter!.clues.length} of ${CHAPTER.enough} clues to the key`;
}
/** Days are counted by the calendar, so last night is "yesterday" even if it was an hour ago. */
export function agoOf(saved: number, now = new Date()) {
  if (!saved) return ''; const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5, n = day(now) - day(new Date(saved));
  return n <= 0 ? 'Played today' : n === 1 ? 'Played yesterday' : n < 30 ? `Played ${plural(n, 'day')} ago` : `Played on ${new Date(saved).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

/** The faces of a crew, with anyone who was lost greyed out. */
export const facesOf = (s: BState) => h('span', { class: 'faces' }, [...s.crew, ...s.gone].map(k => h('i', { class: s.gone.includes(k) ? 'gone' : '', style: `--c:${HERO[k].colour};background-image:url(${faceUrl(HERO[k].art)})` })));
/** The list of saved games. `closed` is told whether anything was deleted. */
export function openGames(play: (slot: number) => void, anew: () => void, closed: (changed: boolean) => void) {
  let changed = false; const list = h('ul', { class: 'games-list' }), count = h('small', {});
  const leave = goBack(() => { void layer.close(); closed(changed); });
  const card = (g: Game) => { const s = g.state; return h('li', { class: 'game-row' },
    h('button', { class: 'game-card', 'data-f': true, 'data-key': 'game-' + g.slot, onclick: () => { sound('step'); void layer.close(); play(g.slot); } },
      facesOf(s),
      h('span', { class: 'say' }, h('b', {}, crewOf(s)), h('span', { class: 'when' }, `${nightOf(s)}, ${whereOf(s)}`), h('span', {}, storyOf(s)), s.gone.length ? h('span', { class: 'lost' }, `Lost: ${s.gone.map(k => HERO[k].name.replace('The', 'the')).join(' and ')}`) : null, g.saved ? h('small', {}, agoOf(g.saved)) : null)),
    h('button', { class: 'chip bin', 'data-f': true, 'data-key': 'bin-' + g.slot, 'aria-label': `Delete the game with ${crewOf(s)}, ${nightOf(s)}`, onclick: () => ask(g) }, 'Delete')); };
  function draw() { const all = savedGames(); count.textContent = plural(all.length, 'saved game'); list.replaceChildren(...all.map(card)); return all.length; }
  /** Deleting can't be undone, so ask first. The safe choice comes first. */
  function ask(g: Game) {
    sound('step'); const at = [...list.children].findIndex(e => e.querySelector(`[data-key=game-${g.slot}]`)), close = goBack(() => void l.close());
    const item = (t: string, run: () => void) => h('button', { class: 'item', 'data-f': true, onclick: () => { void l.close(); run(); } }, h('span', {}, t));
    const l = openLayer('pause-menu', [h('h2', {}, 'Delete this game?'), h('nav', {}, item('Keep it', () => sound('back')), item('Delete it', () => { sound('hurt'); saveGame(g.slot, null); changed = true; if (!draw()) { void layer.close(); closed(true); } else refocus(list.children[Math.min(at, list.children.length - 1)].querySelector<HTMLElement>('.game-card')); })), h('p', { class: 'about' }, `${crewOf(g.state)}. ${nightOf(g.state)}, ${whereOf(g.state)}. You can’t get it back.`), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close });
  }
  draw();
  const layer = openLayer('page games-page', [h('header', {}, h('h2', {}, 'Your games', count), h('button', { class: 'bd-act new', 'data-f': true, 'data-key': 'new', onclick: () => { sound('step'); void layer.close(); anew(); } }, 'Start a new game')), h('div', { class: 'scroll' }, list), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'back', label: 'Back', run: leave }])], { back: leave }, () => list.querySelector<HTMLElement>('.game-card'));
}
