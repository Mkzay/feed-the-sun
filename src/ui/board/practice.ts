import { bonus, enemyAt, foeNeeds, hero, newBoard, PEOPLE, play, type BAction, type BEvent, type BState } from '../../engine/board.ts';
import { MARKET } from '../../engine/board-map.ts';
import type { HeroId } from '../../engine/types.ts';
import { PLACE } from '../../content/board-text.ts';

/** The tutorial: one small night in the real Ring 1, by the real rules. Only the dice are fixed, so it always goes the same way. Nothing in it is ever saved. */
export const LEARNER: HeroId = 'B', LAMPS = PEOPLE.lamplighter, WELL = '1:0';
/** What a running tutorial and whoever started it know about each other. */
export interface Practice { /** What the last button says, because something else may come next. */ after: string; /** The player reached the end. */ done: boolean; /** Closes it at once, for a shared game that starts. Set by the board. */ stop: () => void }

/** Late in a night: the sun is almost out, the dark already has the far rings, and it comes in for this one when the round ends. */
export function practiceNight(): BState {
  const s = play(newBoard(1, [LEARNER]), { type: 'setOut' }).state, h = hero(s, LEARNER), c = s.chapter!;
  Object.assign(s, { sun: 'guttering', edge: 1, round: 11, omen: null, tasks: [], rests: [], snares: null, shut: null, relicDeck: [], awake: [], still: {} } satisfies Partial<BState>);
  s.kinds[LAMPS] = 'quiet'; s.kinds[WELL] = 'risky'; s.seen = [LAMPS, WELL];
  /* the light and the way out cost a gem each. What is left makes the sun bright */
  Object.assign(h, { actions: 6, gems: 7, debt: 0 }); Object.assign(c.finds!, { hid: {}, ways: [], person: null }); return s;
}

export type StepId = 'walk' | 'search' | 'next' | 'wake' | 'fight' | 'back' | 'dark' | 'sun' | 'end';
interface Step { /** Which of the five parts this is. */ part: number; does: BAction['type'] | null; to?: string; text: (s: BState) => string }
const the = (id: string) => PLACE[id].name.replace(/^The /, 'the '), roll = (s: BState) => Math.max(1, foeNeeds(s, WELL) - bonus(s, LEARNER));
export const PARTS = 5;
export const STEP: Record<StepId, Step> = {
  walk: { part: 1, does: 'walk', to: LAMPS, text: () => `Walk to ${the(LAMPS)}. Walking costs one action.` },
  search: { part: 2, does: 'search', text: () => 'Now search it. The glowing numbers on the die find gems.' },
  next: { part: 3, does: 'walk', to: WELL, text: () => `You found a gem. Now walk to ${the(WELL)}.` },
  wake: { part: 3, does: 'search', text: () => 'Search here too. But look: the red numbers wake something.' },
  fight: { part: 3, does: 'fight', text: s => `It’s awake, and you can beat it. Fight! You need ${roll(s)} or more.` },
  back: { part: 4, does: 'walk', to: LAMPS, text: () => `You won a gem. Use your last action: walk back to ${the(LAMPS)}.` },
  dark: { part: 4, does: 'endRound', text: () => 'No actions left. The round ends by itself, and the dark moves.' },
  sun: { part: 5, does: 'finish', text: () => '' }, end: { part: 5, does: null, text: () => '' },
};
/** Where the player is. It is read from the night itself, so it can never be out of step with the board. */
export function stepOf(s: BState): StepId {
  if (s.phase === 'choose') return 'sun'; if (s.phase !== 'dive') return 'end'; const h = hero(s, LEARNER), been = (id: string) => s.searched.includes(id);
  if (h.at === MARKET) return 'walk'; if (h.at === WELL) return enemyAt(s, WELL) ? 'fight' : been(WELL) ? 'back' : 'wake';
  return !been(LAMPS) ? 'search' : !been(WELL) ? 'next' : 'dark';
}
/** One thing at a time, so nobody can get lost. */
export const allowed = (s: BState, a: BAction) => { const x = STEP[stepOf(s)]; return a.type === x.does && !('gem' in a) && (a.type !== 'walk' || a.to === x.to); };

/** Whether the dice fell the way this step needs. */
const right = (step: StepId, events: BEvent[]) => {
  const rolls = events.filter(e => e.type === 'roll'), first = rolls[0]; if (step === 'search') return first?.found === 'glow'; if (step === 'wake') return first?.found === 'enemy';
  return step === 'fight' ? events.some(e => e.type === 'fightWon') : step === 'dark' ? events.some(e => e.type === 'seaRises') : true;
};
/** The real rules, with dice that were picked beforehand. */
export function practise(s: BState, a: BAction): { state: BState; events: BEvent[] } {
  const step = stepOf(s); for (let seed = 1; seed < 500; seed++) { const r = play({ ...s, seed }, a); if (right(step, r.events)) return r; }
  return play(s, a);
}
