import type { NameId } from '../engine/clues.ts';
/** The nine people in the bread queue, from the front to the back. Each left something small behind in Ring 1. `what` fits after "Look at". `story` is what it says, `hint` stands in for a name nobody has found yet, and `goes` is when that person leaves the line. */
export const QUEUE: Record<NameId, { name: string; what: string; story: string; hint: string; goes: string }> = {
  greta: { name: 'Greta', what: 'the note on the pillow', story: '“Gone for bread. Back before you wake up. Greta.” The bed is still turned down.', hint: 'Somebody who slept in Ring 1, and got up first', goes: 'Greta looks at the empty street, says “thank you”, and goes home.' },
  edda: { name: 'Edda', what: 'the page on the press', story: 'Edda set the front page a day early, to be in the queue on time. The headline says “FINE WEATHER”.', hint: 'Somebody with ink on their fingers', goes: 'Edda remembers there is a page to finish, and goes home.' },
  joss: { name: 'Joss', what: 'the script on the stage', story: 'One part is underlined in red. Joss had a single line in the whole play: “I’ll only be a minute.”', hint: 'Somebody with one line to learn', goes: 'Joss says “I was only a minute”, and goes home.' },
  pip: { name: 'Pip', what: 'the name on the desks', story: 'Pip, on every desk. On the last one it says, “Pip is fetching the bread today. Pip gets to carry it.”', hint: 'Somebody who should have been in school', goes: 'Pip runs all the way home.' },
  wren: { name: 'Wren', what: 'the doll by the window', story: 'The ticket says, “For Wren. Red shoes, please. Paid.” It’s the only doll that isn’t facing the wall.', hint: 'Somebody waiting for red shoes', goes: 'Wren looks for Pip, and runs after them.' },
  hob: { name: 'Hob', what: 'the pipe on the bench', story: 'It’s packed, and was never lit. Somebody scratched into the bench, “Hob sits here. Hob lets everybody go first.”', hint: 'Somebody who mended nets', goes: 'Hob lets everybody go first, and then goes home.' },
  cass: { name: 'Cass', what: 'the watch on the hook', story: 'The tag says, “For Cass. Ready at noon.” Noon never came.', hint: 'Somebody who was always on time', goes: 'Cass looks at a bare wrist, and goes home.' },
  dunn: { name: 'Dunn', what: 'the keeper’s logbook', story: '“Clear sky. Dunn.” Under it, in a hurry: “Gone for bread. Somebody watch the light.”', hint: 'Somebody who kept a light burning', goes: 'Dunn looks for a light, sees the city’s sun, and goes home.' },
  stranger: { name: 'The stranger', what: 'the order book', story: 'Eight names, and eight loaves. Then one more line: “And one for the stranger at the back. Nobody should wait for nothing.”', hint: 'Somebody nobody knew', goes: 'The stranger at the back isn’t sure where to go. Greta says, “Come with us.”' },
};
export const NAMES = Object.keys(QUEUE) as NameId[];
/** The order they go home in: the end of the line first, and Greta last. */
export const LEAVES: NameId[] = ['stranger', 'dunn', 'cass', 'hob', 'pip', 'wren', 'joss', 'edda', 'greta'];
/** When all nine are found. */
export const ALL_NINE = 'Everybody in the queue has a name again.';
