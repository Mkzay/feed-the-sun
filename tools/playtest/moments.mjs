/** Saved games that drop you straight into each kind of moment. Made with the real rules engine. */
import { newGame } from '../../src/engine/engine.ts';
const make = f => { const s = newGame(7); s.phase = 'dive'; f(s, s.heroes); return { state: s, log: ['Round 1: a test game.'], spots: {} }; };
const put = (h, o) => Object.assign(h, o);
const long = (night, omen, f) => { const s = newGame(7, 'three'); s.phase = 'dive'; s.night = night; s.omen = omen; if (omen) s.omens[night - 2] = omen; f(s, s.heroes); return { state: s, log: ['Night 1, round 1: a test game.'], spots: {}, read: night }; };
export const MOMENTS = {
  bargain: { state: newGame(7), log: [], spots: {} },
  market: make((s, h) => { put(h.R, { god: 'V', gift: 'V', sold: ['year'], hp: 5, max: 5 }); put(h.B, { god: 'A', gift: 'A', sold: ['L'], shield: 2 }); put(h.L, { god: 'I', gift: 'I', sold: ['year'], hp: 5, max: 5, mask: true }); }),
  terrace1: make((s, h) => { for (const k of 'RBL') put(h[k], { at: 1 }); h.R.gems = 1; s.gems[1] = 2; s.searched = ['1:0']; }),
  terrace2: make((s, h) => { s.round = 4; put(h.R, { at: 2, gems: 3, hp: 4, devour: 1, god: 'V', gift: 'V', sold: ['year'] }); put(h.B, { at: 2, gems: 1, hp: 3 }); put(h.L, { at: 1, gems: 2 }); }),
  terrace3: make((s, h) => { s.round = 5; put(h.R, { at: 3, gems: 4, hp: 3, relics: ['S'], devour: 2, god: 'V', gift: 'V', sold: ['year'] }); put(h.B, { at: 3, gems: 5, hp: 0 }); put(h.L, { at: 2, gems: 2, enemy: true }); }),
  enemy1: make((s, h) => { put(h.R, { at: 1, enemy: true, actions: 1 }); put(h.B, { at: 1 }); put(h.L, { at: 0 }); }),
  enemy2: make((s, h) => { s.round = 3; put(h.R, { at: 2, enemy: true, gems: 2, devour: 1 }); }),
  enemy3: make((s, h) => { s.round = 5; put(h.R, { at: 0, home: true, actions: 0 }); put(h.B, { at: 0, home: true, actions: 0 }); put(h.L, { at: 3, enemy: true, gems: 4, hp: 2 }); }),
  failed: make((s, h) => { s.round = 3; s.phase = 'fight'; s.fight = { hero: 'R', target: 'R' }; put(h.R, { at: 2, enemy: true, gems: 2, actions: 0 }); put(h.B, { at: 2, gems: 1 }); }),
  flood: make((s, h) => { s.round = 7; s.edge = 1; for (const k of 'RBL') put(h[k], { at: 1, gems: 4, hp: 2 }); s.gems[1] = 0; }),
  choose: make((s, h) => { s.phase = 'choose'; s.sun = 1; s.round = 8; for (const k of 'RBL') put(h[k], { at: 0, home: true, gems: 0 }); s.choosing = { pool: 9, credit: 0, relics: ['G'], sold: [], startPool: 9, startRelics: ['G'], startDebt: { R: 2, B: 2, L: 2 }, startSun: 1 }; }),
  market2: long(2, 'jealous', (s, h) => { s.phase = 'bargain'; s.bargainIndex = 0; put(h.B, { sold: ['R'], rank: 1 }); put(h.L, { debt: 3 }); }),
  night2: long(2, 'dark', (s, h) => { s.round = 4; put(h.R, { at: 2, gems: 8, god: 'V', gift: 'V2', sold: ['year', 'year'], hp: 3, max: 4, devour: 2, rank: 2, swallow: 2 }); put(h.B, { at: 2, gems: 2, rank: 1, kindness: 1, sold: ['R', 'L'], actions: 3, god: 'I', gift: 'I3' }); put(h.L, { at: 1, gems: 1, enemy: true, god: 'A', gift: 'A3', sold: ['year'], max: 5, hp: 4 }); }),
  foe2: long(3, 'singing', (s, h) => { s.round = 5; put(h.R, { at: 3, gems: 3, enemy: true, hp: 3, rank: 1, devour: 3 }); put(h.B, { at: 3, gems: 1, rank: 1, kindness: 1 }); put(h.L, { lost: true, at: 0, hp: 0, debt: 0 }); }),
  choose2: long(2, 'tide', (s, h) => { s.phase = 'choose'; s.sun = -1; s.round = 8; for (const k of 'RBL') put(h[k], { at: 0, home: true, debt: k === 'B' ? 5 : 3 }); s.choosing = { pool: 14, credit: 0, relics: ['G'], sold: [], startPool: 14, startRelics: ['G'], startDebt: { R: 3, B: 5, L: 3 }, startSun: -1 }; }),
  dawn: long(2, 'slow', (s, h) => { s.phase = 'dawn'; s.sun = 7; put(h.B, { lost: true, debt: 4, hp: 0 }); put(h.R, { rank: 1, debt: 2, max: 4 }); s.dawn = { toll: ['R'], taken: ['B'], rose: null }; }),
  dim: long(1, null, s => { s.phase = 'dawn'; s.sun = 3; s.dawn = { toll: ['R', 'B', 'L'], taken: [], rose: null }; }),
  last: long(3, 'slow', (s, h) => { s.phase = 'choose'; s.sun = 6; s.round = 9; for (const k of 'RBL') put(h[k], { at: 0, home: true, debt: 0, sold: ['year'] }); h.L.debt = 1; s.tally = { fed: 17, paid: 14 }; s.choosing = { pool: 0, credit: 0, relics: [], sold: [], startPool: 0, startRelics: [], startDebt: { R: 0, B: 0, L: 1 }, startSun: 6 }; }),
};
