import type { Depth, FirstGod, FirstHero, GiftId, GodId, HeroId, OmenId, RelicId } from './types.ts';
/** Every number in the game lives here. The Rules page reads them too, so it can never be out of date. */
export const FIRST_HEROES: FirstHero[] = ['R', 'B', 'L'];
export const HEROES: HeroId[] = [...FIRST_HEROES, 'P', 'W', 'D', 'U', 'Q', 'H'];
export const GODS: FirstGod[] = ['V', 'A', 'I'];
export const ALL_GODS: GodId[] = [...GODS, 'G', 'K', 'T', 'O', 'N', 'S'];
export const RULES = {
  health: 6, debt: 2, actions: 2, carry: 5, capacity: 5, startSun: 6, sunBurns: 5, sunNeeds: 6,
  terraceGems: [0, 3, 6, -1] as [number, number, number, number],
  fightNeeds: [0, 3, 4, 5], fightWounds: [0, 1, 2, 3], fightGems: 3,
  /** An enemy still beside a hero when the round ends hits them. All zeros gives the first test rules back (with fightGems at 2). */
  strikeWounds: [0, 1, 1, 1],
  seaRisesAt: 9, seaWounds: 2, darkWounds: 1, lightFrom: 2,
  vessaBonus: 2, anselHits: 2, devourMax: 2, forgetMe: 2,
  /** A place that has given gems or a relic is empty for the rest of the Ebb. False gives the earlier rule back (with quiet gems at 5). */
  placePaysOnce: true,
  /** What Forget Me costs. The first test rules said 1 action. */
  forgetMeCost: 0,
};
/** The longer game: three Ebbs in a row. What you sell is gone for good; what you get for it lasts one night. */
export const LONG = {
  nights: 3,
  /** A hero who still owes this much at dawn is taken by their god. */
  takenAt: 4,
  /** How far a hero can rise on their path. */
  ranks: 2,
  extraCarry: 3, extraFind: 1, extraWinGems: 2, winHeals: 1, kindness: 1, swallow: 3, shoulders: 1, oldAppetite: 3, devourMax: 5, extraForget: 1,
  /** After a dim morning the gods wait: each hero owes only this much more. */
  dimDebt: 1,
  /** On the last night a year is cheap to give, so each gift also adds this much debt. */
  lastDebt: 1,
  /** What Borrowed Past adds on its own, before the Ravener's Devour. */
  borrowed: 1,
};
/** Places are not all the same. `enemy`: this roll or less finds one. `gems`: this roll or more finds gems. `extra`: gems on top of the terrace number. */
export const SITE = { plain: { enemy: 2, gems: 4, extra: 0 }, quiet: { enemy: 0, gems: 4, extra: 0 }, risky: { enemy: 3, gems: 4, extra: 1 } };
export type SiteKind = keyof typeof SITE;
/** One quiet and one risky place on each terrace, in the order of the places on the map. In the longer game they move every night. */
export const SITES: SiteKind[][] = [[], ['quiet', 'plain', 'plain', 'risky', 'plain'], ['plain', 'quiet', 'plain', 'plain', 'risky'], ['plain', 'quiet', 'risky', 'plain', 'plain']];
export const RELIC: Record<RelicId, { size: number; match: HeroId }> = { S: { size: 1, match: 'R' }, G: { size: 2, match: 'B' }, P: { size: 4, match: 'L' }, E: { size: 1, match: 'P' }, K: { size: 2, match: 'W' }, B: { size: 1, match: 'D' }, T: { size: 1, match: 'U' }, W: { size: 2, match: 'Q' }, C: { size: 3, match: 'H' } };
export const RELIC_IDS = Object.keys(RELIC) as RelicId[];
export const up = (d: Depth): Depth => (d - 1) as Depth;
/** Each god's stock. The first is what they sell on the first night, and in the one-night game. */
export const STOCK = Object.fromEntries(ALL_GODS.map(g => [g, [g, `${g}2`, `${g}3`]])) as Record<GodId, GiftId[]>;
/** The numbers an omen is allowed to bend for one night. */
export interface Law { seaRisesAt: number; lightFrom: number; fightGems: number; strikeWounds: number[]; terraceGems: [number, number, number, number]; plainEnemy: number; relicFrom: number; extraBurn: number; years: boolean; debt: number }
export const LAW: Law = { seaRisesAt: RULES.seaRisesAt, lightFrom: RULES.lightFrom, fightGems: RULES.fightGems, strikeWounds: RULES.strikeWounds, terraceGems: RULES.terraceGems, plainEnemy: SITE.plain.enemy, relicFrom: 6, extraBurn: 0, years: true, debt: RULES.debt };
/** Every omen gives something and takes something. */
export const OMENS: Record<OmenId, Partial<Law>> = {
  slow: { seaRisesAt: 10, extraBurn: 1 },
  restless: { plainEnemy: 3, fightGems: 4 },
  dark: { lightFrom: 1, terraceGems: [0, 9, 6, -1] },
  tide: { terraceGems: [0, 6, 9, -1], fightGems: 2 },
  singing: { relicFrom: 5, strikeWounds: [0, 1, 1, 2] },
  jealous: { years: false, debt: 1, extraBurn: 1 },
};
