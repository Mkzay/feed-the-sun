/** The first night, taught by doing. One lesson at a time: each one is finished by doing it, and brings in one new part of the screen. Somebody who has played before never sees them. */
export type LessonId = 'market' | 'walk' | 'search' | 'bag' | 'round' | 'way';
export const LESSONS: { id: LessonId; text: string; /** Said when the first way isn't possible just now. */ other?: string; glow: string }[] = [
  { id: 'market', text: 'The gods sell gifts here, and every gift has a price. You don’t need one tonight. When you’re ready, set out.', glow: '.bd-end' },
  { id: 'walk', text: 'Walk to Lantern Row. Somebody has lit the lamps, so nothing can wake there.', other: 'Choose a place to walk to. The bright ones are close enough.', glow: '.bd-pin.near.lamps' },
  { id: 'search', text: 'Now search it. A die rolls, and the glowing numbers find gems.', other: 'Walk to a new place, then search it.', glow: '[data-key=search]' },
  { id: 'bag', text: 'The city needs this many gems by morning, to feed the sun and pay your debts. Walk on, and find more.', glow: '.bd-goal' },
  { id: 'round', text: 'Almost everything costs an action. Keep going until they’re all used. Then end the round to get them back.', glow: '.bd-now' },
  { id: 'way', text: 'The way out of here is locked. Press this to see how to open it.', glow: '.bd-quest' },
];
export const TAUGHT = 'That’s all you need for now. New things are explained when you meet them.';
/** What can be done while the first lessons are on. Everything else waits a few minutes. */
export const EARLY = ['walk', 'search', 'fight', 'listen', 'forgetMe', 'kindness', 'glove', 'guard', 'call', 'lift', 'rest'];
