import { carry, down, gateOf, matronSeen, told, enemyAt, goal, hero, legal, maybe, nextClue, possible, quest, roundDone, roundOver, sunk, up, type BState } from '../../engine/board.ts';
import type { HeroId } from '../../engine/types.ts';
import { BOSS } from '../../content/clues.ts';
import { WARD_BOSS } from '../../content/ward.ts';
import { ARCHIVE_BOSS } from '../../content/archive.ts';
import { PLACE } from '../../content/board-text.ts';
import { few } from './deeds.ts';

/** What only the screen knows about whoever is looking. */
export interface Looking {
  /** What to call this hero: a friend's name in a shared game. */
  who: (k: HeroId) => string;
  /** Friends the round still waits for. Null when playing alone. */
  waiting: string[] | null;
  /** This player moves the hero on screen. */
  mine: boolean;
  /** The big screen: it speaks to everybody, not to one player. */
  big?: boolean;
  /** Friends who still watch the opening. */
  film?: string[];
  /** This player is ready to set out. The button says who they wait for. */
  ready?: boolean;
}
/** The one line that always says what to do now. */
export function todo(s: BState, k: HeroId, at: Looking): string | null {
  if (s.phase === 'bargain') return at.film?.length ? `Waiting for ${few(at.film)} to finish the story` : at.ready ? null : at.big ? 'Choose your gifts, then set out' : legal(s).some(a => (a.type === 'favour' || a.type === 'shard') && (!at.waiting || a.hero === k)) ? hero(s, k).god ? 'Spend gems from the chest, or set out' : 'Spend gems, visit a god for a gift, or set out' : hero(s, k).god ? 'Set out when you’re ready' : 'Visit a god for a gift, or set out';
  if (s.phase !== 'dive') return null;
  const wait = at.waiting && (at.waiting.length ? `Waiting for ${few(at.waiting)} to finish` : null);
  if (!at.big) {
    if (at.waiting && down(s, k) && at.mine) return 'You have fallen. A friend can carry you';
    if (!at.mine || !up(s, k) || roundDone(s, k)) return at.waiting ? wait : roundOver(s) ? 'The dark takes its turn' : `Now choose ${s.crew.filter(q => !roundDone(s, q)).map(at.who).join(' or ')}`;
    if (enemyAt(s, hero(s, k).at)) return 'Fight it, or walk away';
  }
  const fallen = s.crew.find(q => q !== k && down(s, q)) ?? (at.big ? s.crew.find(q => down(s, q)) : undefined); if (fallen) return `${at.who(fallen)} has fallen. Go and carry them`;
  /* the gate is one of the first places the dark takes, so the boss comes before the gems */
  const gateName = PLACE[gateOf(told(s))]?.name ?? 'the gate';
  if (quest(s) === 'boss' && !sunk(s, gateOf(told(s))) && s.round <= 2 && s.sun !== 'guttering') return `Go to ${gateName} first, before the dark takes it`;
  const g = goal(s), short = g.need - g.have, left = Math.min(short, possible(s) - g.have), live = s.crew.filter(q => up(s, q)), full = live.length > 0 && live.every(q => hero(s, q).gems >= carry(s, q));
  if (left > 0 && !full) return `Find ${left} more ${left === 1 ? 'gem' : 'gems'} for the sun${g.debts ? ' and your debts' : ''}`;
  const first = short <= 0 ? 'You have enough gems' : full ? `Your ${live.length > 1 ? 'bags are' : 'bag is'} full` : 'The dark has every street', q = quest(s), n = q === 'clues' || q === 'rounds' ? nextClue(s) : maybe(s).length;
  const m = matronSeen(s), then = q === 'vaults' ? n ? `Search ${n} more ${n === 1 ? 'place' : 'places'} or light a lamp in Ring 3` : 'Find the Fading Vaults in Ring 3' : q === 'vaultKey' ? 'Pin and check two Fading Vaults to trap the key' : q === 'rounds' ? n ? `Search ${n} more ${n === 1 ? 'place' : 'places'} in Ring 2 to learn the Matron’s rounds` : 'Stay out for as long as you dare' : q === 'matron' && m ? `Meet the Matron at ${PLACE[m.next].name.replace(/^The /, 'the ')}` : q === 'clues' && n ? `Search ${n} more ${n === 1 ? 'place' : 'places'} for a clue` : q === 'key' ? n === 1 ? 'The key is in the place that glows' : `The key is in one of ${n} places` : q === 'boss' && sunk(s, gateOf(told(s))) ? `The dark has ${gateName}. Go there early tomorrow` : q === 'boss' ? `Beat ${(told(s) === 3 ? ARCHIVE_BOSS : told(s) === 2 ? WARD_BOSS : BOSS).name.replace('The', 'the')} at ${gateName}, or rest first` : q === 'gate' && s.edge > 1 ? `The gate to Ring ${s.ward?.opened ? 3 : 2} is open` : short <= 0 ? 'All heroes home ends the night early' : 'Stay out for as long as you dare';
  return `${first}. ${then}`;
}
