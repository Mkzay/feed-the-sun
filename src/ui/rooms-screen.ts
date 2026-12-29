import { h, plural } from './dom.ts';
import { goBack, openLayer, promptBar } from './shell.ts';
import { faceUrl } from './art.ts';
import { sound } from '../audio/audio.ts';
import { refocus } from '../platform/input.ts';
import { dropRoom, savedRooms, type Room } from '../platform/rooms.ts';
import { HERO } from '../content/text.ts';
import type { HeroId } from '../engine/types.ts';
import { agoOf } from './games-screen.ts';

const low = (k: string) => HERO[k as HeroId].name.replace('The', 'the'), and = (all: string[]) => all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
/** Who is in it, seen from this device. */
export const partyOf = (r: Room) => { const who = and(r.friends ?? []); return r.role === 'display' ? who ? `The big screen, for ${who}` : 'The big screen' : `${r.hero ? `You are ${low(r.hero)}` : 'No hero yet'}${who ? `, with ${who}` : ''}`; };
export const stageOf = (r: Room) => !r.night ? 'Waiting to start' : `Night ${r.night}, ${r.phase === 'bargain' ? 'in the Market' : r.phase === 'choose' || r.phase === 'dawn' ? 'the morning after' : `round ${r.round}`}`;
/** The list of shared games, made like the list of your own games. `closed` is told whether anything was deleted. */
export function openRooms(play: (r: Room) => void, closed: (changed: boolean) => void) {
  let changed = false; const list = h('ul', { class: 'games-list' }), count = h('small', {}), leave = goBack(() => { void layer.close(); closed(changed); });
  const card = (r: Room) => h('li', { class: 'game-row' },
    h('button', { class: 'game-card', 'data-f': true, 'data-key': 'room-' + r.code, onclick: () => { sound('step'); void layer.close(); play(r); } },
      h('span', { class: 'faces' }, (r.crew ?? []).slice(0, 3).map(k => h('i', { style: `--c:${HERO[k as HeroId].colour};background-image:url(${faceUrl(HERO[k as HeroId].art)})` }))),
      h('span', { class: 'say' }, h('b', {}, `Game ${r.code}`), h('span', { class: 'when' }, stageOf(r)), h('span', {}, partyOf(r)), h('small', {}, agoOf(r.at)))),
    h('button', { class: 'chip bin', 'data-f': true, 'data-key': 'bin-' + r.code, 'aria-label': `Delete game ${r.code}`, onclick: () => ask(r) }, 'Delete'));
  function draw() { const all = savedRooms(); count.textContent = `${plural(all.length, 'game')} with friends. Places are kept for a week.`; list.replaceChildren(...all.map(card)); return all.length; }
  /** The friends keep their game, so only this place is lost. The safe choice comes first. */
  function ask(r: Room) {
    sound('step'); const at = [...list.children].findIndex(e => e.querySelector(`[data-key=room-${r.code}]`)), close = goBack(() => void l.close()), item = (t: string, run: () => void) => h('button', { class: 'item', 'data-f': true, onclick: () => { void l.close(); run(); } }, h('span', {}, t));
    const l = openLayer('pause-menu', [h('h2', {}, 'Delete this game?'), h('nav', {}, item('Keep it', () => sound('back')), item('Delete it', () => { sound('hurt'); dropRoom(r.code); changed = true; if (!draw()) { void layer.close(); closed(true); } else refocus(list.children[Math.min(at, list.children.length - 1)].querySelector<HTMLElement>('.game-card')); })), h('p', { class: 'about' }, `Game ${r.code}. ${stageOf(r)}. It leaves this list only. Your friends can play on.`), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close });
  }
  draw();
  const layer = openLayer('page games-page', [h('header', {}, h('h2', {}, 'Saved games', count)), h('div', { class: 'scroll' }, list), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'back', label: 'Back', run: leave }])], { back: leave }, () => list.querySelector<HTMLElement>('.game-card'));
}
