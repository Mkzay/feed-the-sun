import { hero, newBoard, play } from '../engine/board.ts';
import type { HeroId } from '../engine/types.ts';
import { freeSlot, saveGame } from './games.ts';
/** Only on the computer the game is built on: `?ring=2` or `?ring=3` puts a new saved game in the list on the night after the previous gate opened. `&crew=RBL` chooses the heroes. No other save is touched. */
export function tryRing() {
  const asked = new URLSearchParams(location.search), want = asked.get('ring'); if (want !== '2' && want !== '3') return;
  const crew = [...new Set((asked.get('crew') ?? 'RB').toUpperCase())].filter(k => 'RBLPWDUQH'.includes(k)) as HeroId[], s = newBoard(Date.now() % 1e9, crew.length ? crew : ['R', 'B']);
  s.phase = 'dawn'; s.sun = 'bright'; s.night = 7; s.open = 2; Object.assign(s.chapter!, { found: true, opened: 7, since: 7 }); for (const k of s.crew) Object.assign(hero(s, k), { rank: 1, debt: 1 });
  let next = play(s, { type: 'nextNight' }).state;
  if (want === '3') { next.phase = 'dawn'; next.sun = 'bright'; next.night = 12; next.open = 3; Object.assign(next.ward!, { met: true, opened: 12 }); for (const k of next.crew) Object.assign(hero(next, k), { rank: 2, debt: 1 }); next = play(next, { type: 'nextNight' }).state; }
  saveGame(freeSlot(), next); asked.delete('ring'); asked.delete('crew'); history.replaceState(null, '', location.pathname + (asked.size ? '?' + asked : ''));
}
