import type { FirstGod, GiftId, GodId, HeroId, RelicId } from './types.ts';
/** The numbers every part of the game shares. The Rules page reads them too, so it can never be out of date. The board's own numbers are in board.ts. */
export const HEROES: HeroId[] = ['R', 'B', 'L', 'P', 'W', 'D', 'U', 'Q', 'H'];
export const GODS: FirstGod[] = ['V', 'A', 'I'];
export const ALL_GODS: GodId[] = [...GODS, 'G', 'K', 'T', 'O', 'N', 'S'];
export const RULES = { health: 6, debt: 2, capacity: 5, fightNeeds: [0, 3, 4, 5], fightWounds: [0, 1, 2, 3], seaWounds: 2, vessaBonus: 2, anselHits: 2, devourMax: 2, forgetMe: 2 };
/** Over three nights. `takenAt`: a hero who still owes this much at dawn is taken by their god. `ranks`: how far a hero can rise on their path. */
export const LONG = { nights: 3, takenAt: 4, ranks: 2 };
export const RELIC: Record<RelicId, { size: number; match: HeroId }> = { S: { size: 1, match: 'R' }, G: { size: 2, match: 'B' }, P: { size: 4, match: 'L' }, E: { size: 1, match: 'P' }, K: { size: 2, match: 'W' }, B: { size: 1, match: 'D' }, T: { size: 1, match: 'U' }, W: { size: 2, match: 'Q' }, C: { size: 3, match: 'H' } };
export const RELIC_IDS = Object.keys(RELIC) as RelicId[];
/** Each god's stock. The first is what they sell on the first night. */
export const STOCK = Object.fromEntries(ALL_GODS.map(g => [g, [g, `${g}2`, `${g}3`]])) as Record<GodId, GiftId[]>;
