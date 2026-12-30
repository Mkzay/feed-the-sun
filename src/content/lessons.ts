import type { BAction } from '../engine/board.ts';
import type { HintId } from './board-text.ts';
/** Every lesson and tip stays under 16 words, because nobody reads more in the middle of a game. */
/** The first night, taught by doing. One lesson at a time: each one is finished by doing it, and brings in one new part of the screen. Somebody who has played before never sees them. */
export type LessonId = 'market' | 'walk' | 'search' | 'bag' | 'round' | 'way';
export const LESSONS: { id: LessonId; text: string; /** Said when the first way isn't possible just now. */ other?: string; glow: string }[] = [
  { id: 'market', text: 'The gods sell gifts, for a price. You don’t need one tonight. Set out.', glow: '.bd-end' },
  { id: 'walk', text: 'Walk to Lantern Row. Somebody lit the lamps, so nothing can wake there.', other: 'Choose a place to walk to. The bright ones are close enough.', glow: '.bd-pin.near.lamps' },
  { id: 'search', text: 'Now search it. A die rolls, and the glowing numbers find gems.', other: 'Walk to a new place, then search it.', glow: '[data-key=search]' },
  { id: 'bag', text: 'The city needs this many gems by morning. Walk on, and find more.', glow: '.bd-goal' },
  { id: 'round', text: 'Most things cost an action. When they’re all used, the dark takes its turn.', glow: '.bd-now' },
  { id: 'way', text: 'The way out of here is locked. Press this to see how to open it.', glow: '.bd-quest' },
];
export const TAUGHT = 'That’s all you need for now. New things are explained when you meet them.';
/** What can be done while the first lessons are on. Everything else waits a few minutes. */
export const EARLY = ['walk', 'search', 'fight', 'listen', 'forgetMe', 'kindness', 'glove', 'guard', 'call', 'lift', 'rest'];
/** With friends, a hero's player may be waited for, so staying, trading and moving a friend's hero can't wait. */
export const EARLY_TOGETHER = [...EARLY, 'wait', 'trade'];
/** Tips about something that can hurt you now. They may always speak. Of the others, only one new one comes in a round. */
export const DANGER: readonly HintId[] = ['enemy', 'guest', 'turned', 'bearers', 'nurse', 'roller', 'wrapped', 'fallen', 'dark', 'sea', 'follow', 'help', 'call', 'guard'];
/** Whoever has done it doesn't need to be told about it. */
export const DID: Partial<Record<BAction['type'], HintId[]>> = { walk: ['walk'], search: ['search'], fight: ['enemy'], dig: ['dig'], listen: ['listen'], spend: ['gem'], guard: ['guard'], call: ['call', 'lure', 'taunt'], lift: ['fallen'], open: ['open'], dismantle: ['shut'], take: ['spoon'], ask: ['meet', 'folk'], give: ['trade'], pass: ['trade'] };
