import { AIMS, ASKS, HIDE, type AimId, type AskId } from '../engine/board.ts';
import type { FirstGod } from '../engine/types.ts';

/** Hidden goals. Some are selfish and some are kind, so a friend who acts strangely may only be generous. */
export const AIM: Record<AimId, { name: string; text: string }> = {
  hunter: { name: 'The hunter', text: `Win ${AIMS.hunter} fights yourself.` },
  finder: { name: 'The one who knows', text: `Find ${AIMS.finder} clues yourself.` },
  digger: { name: 'Dirty hands', text: `Dig ${AIMS.digger} times.` },
  giver: { name: 'Open hands', text: `Give your friends ${AIMS.giver} gems. Gems you get back don’t count.` },
  burner: { name: 'The bright burner', text: `Burn ${AIMS.burner} gems on yourself, for more actions or harder hits.` },
  early: { name: 'A warm bed', text: `Be the first one home on ${AIMS.early} nights.` },
  loner: { name: 'Better alone', text: `End ${AIMS.loner} rounds outside with nobody near you.` },
  final: { name: 'The last word', text: 'Land the last hit on the boss.' },
  proud: { name: 'Never carried', text: 'Never fall, not even once.' },
  rich: { name: 'A full pocket', text: `Still have ${AIMS.rich} kept gems the morning after the gate opens.` },
  clear: { name: 'Free of them', text: 'Owe the gods nothing the morning after the gate opens.' },
};
/** Goals that are counted. The others are only checked at the end. */
export const COUNTS = (x: AimId) => !['final', 'proud', 'rich', 'clear'].includes(x);
/** What a god says when they ask, only to one player. */
export const WHISPER: Record<FirstGod, string> = {
  V: 'Two gems. Not for the sun. For you. I only want to know that you can.',
  A: 'You carry everyone. Stand still for once, and let them wonder why.',
  I: 'Come home last tonight. I want to see who waits for you.',
};
export const ASK: Record<AskId, { want: string; did: string }> = {
  keep: { want: `Keep ${ASKS.keep} gems back tonight.`, did: 'to keep gems back' },
  idle: { want: `Be outside the city when a round ends, with ${ASKS.idle} actions you didn’t use. “Stay here” keeps them.`, did: 'to stand still' },
  last: { want: 'Be the last one home tonight.', did: 'to come home last' },
};
/** Players looked for this in the morning, when it is too late. */
export const KEEP_HOW = `While you’re out tonight, open this page and choose “Keep ${ASKS.keep}”.`;
export const BREAK = `If you say yes and don’t do it, you owe ${HIDE.broken} more.`;
