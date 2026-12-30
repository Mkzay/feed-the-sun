import { MARKET, inRing, steps } from './board-map.ts';
/**
 * Ring 1's hidden key. Each clue is true of some places and rules out the rest. What it says is in content/clues.ts.
 * Where a place could honestly be counted either way, it is in both lists, so a clue never rules out the right one unfairly.
 */
const on = (...n: number[]) => n.map(i => `1:${i}`);
export const CLUES: Record<string, string[]> = {
  left: on(0, 2, 5, 6, 8, 9, 10, 13, 17, 18, 19, 26),
  right: on(7, 11, 12, 14, 15, 16, 22, 23, 24, 25),
  middle: on(3, 5, 20, 21),
  upper: on(0, 2, 5, 9, 12, 13, 14, 16, 17, 19, 23, 24),
  lower: on(3, 6, 7, 8, 10, 11, 15, 18, 19, 20, 21, 22, 23, 25, 26),
  far: inRing(1).map(s => s.id).filter(id => steps(MARKET, id) >= 4),
  near: inRing(1).map(s => s.id).filter(id => steps(MARKET, id) <= 4),
  wet: on(0, 3, 5, 8, 15, 18, 19, 20, 21, 23),
  dry: on(2, 6, 7, 9, 10, 11, 12, 13, 14, 16, 17, 22, 24, 25, 26),
  roof: on(2, 6, 7, 9, 13, 14, 15, 16, 17, 18, 23, 24, 25, 26),
  sky: on(0, 3, 5, 8, 10, 11, 12, 15, 18, 19, 20, 21, 22),
  food: on(10, 11, 13, 18, 25, 26),
  hands: on(3, 6, 8, 13, 16, 20, 21, 24, 26),
  tall: on(9, 12, 13, 14, 17, 21),
  children: on(0, 6, 7, 19, 22),
  crowd: on(7, 10, 12, 18, 19, 22, 23),
  sound: on(7, 9, 13, 22, 24),
  words: on(7, 14, 16),
  home: on(2, 6),
  glass: on(14, 17, 25),
  stone: on(0, 5, 9, 12, 15, 17, 19, 22, 23),
  boats: on(3, 8, 18, 20),
  sailed: on(3, 8, 18),
  frame: on(20, 21, 25),
};
/** The key is never beside either gate. */
export const HIDING = inRing(1).map(s => s.id).filter(id => id !== '1:1' && id !== '1:4');
/** Small jobs that take somebody's belongings from one place to another. What they are is in content/clues.ts. */
export const ERRANDS: [from: string, to: string][] = [['1:6', '1:2'], ['1:26', '1:18'], ['1:3', '1:8'], ['1:16', '1:15'], ['1:24', '1:12'], ['1:22', '1:23'], ['1:9', '1:0'], ['1:25', '1:7']];
/** Somebody hiding, who has to be led back to the city's wall. */
export const RESCUES = on(14, 13, 20, 16, 22);
/** A trail to follow. Each stop shows where the next one is. */
export const TRAILS = [on(0, 13, 17), on(23, 25, 11), on(5, 20, 22), on(3, 8, 19), on(24, 15, 14)];
/** Two people calling for help at once, far apart. There is only time for one. */
export const CALLS = [on(13, 23), on(21, 9), on(15, 18), on(7, 2)];
/** Which places wake which enemy. Every other place in Ring 1 wakes the Unnamed. People ate or gathered at the first list, and worked or waited at the second. */
export const GUESTS = on(2, 5, 10, 13, 18, 19, 20, 22, 23, 25, 26);
/** Tables still laid for dinner. Relics lie on them, one on each. */
export const TABLES = on(10, 18, 2, 20);
export const TURNED = on(3, 6, 7, 8, 12, 14, 16, 24);
/** The nine people in the bread queue, and the place where each left something behind. It is there in every game, costs nothing to look at, and changes no rule. */
export type NameId = 'greta' | 'edda' | 'joss' | 'pip' | 'wren' | 'hob' | 'cass' | 'dunn' | 'stranger';
export const KEEPSAKES: Record<NameId, string> = { greta: '1:2', edda: '1:16', joss: '1:22', pip: '1:7', wren: '1:6', hob: '1:3', cass: '1:24', dunn: '1:17', stranger: '1:26' };
