import { hero, newBoard, play } from '../engine/board.ts';
import type { HeroId } from '../engine/types.ts';
import { freeSlot, saveGame } from './games.ts';
/** Only on the computer the game is built on: `?ring=2` puts a new saved game in the list, on the night after Ring 1's gate opened. `&crew=RBL` chooses the heroes. No other save is touched. */
export function tryRing() {
  const asked = new URLSearchParams(location.search); if (asked.get('ring') !== '2') return;
  const crew = [...new Set((asked.get('crew') ?? 'RB').toUpperCase())].filter(k => 'RBLPWDUQH'.includes(k)) as HeroId[], s = newBoard(Date.now() % 1e9, crew.length ? crew : ['R', 'B']);
  s.phase = 'dawn'; s.sun = 'bright'; s.night = 7; s.open = 2; Object.assign(s.chapter!, { found: true, opened: 7, since: 7 }); for (const k of s.crew) Object.assign(hero(s, k), { rank: 1, debt: 1 });
  saveGame(freeSlot(), play(s, { type: 'nextNight' }).state); asked.delete('ring'); asked.delete('crew'); history.replaceState(null, '', location.pathname + (asked.size ? '?' + asked : ''));
}
