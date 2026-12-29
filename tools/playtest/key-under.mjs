import { CLUES, HIDING } from '../../src/engine/clues.ts';
import { searchable } from '../../src/engine/board.ts';
/** Hides the key at a place close to the city, gives the crew the clues that point there, and says where it is. */
export function keyUnder(s) {
  const key = HIDING.find(id => searchable(s, id) && Object.values(CLUES).filter(c => c.includes(id)).length > 2); if (!key) throw new Error('no place for the key');
  s.chapter.key = key; s.chapter.clues = Object.keys(CLUES).filter(id => CLUES[id].includes(key)).slice(0, 3).map(id => ({ id, at: '1:9' })); s.empty = s.empty.filter(x => x !== key); return key;
}
