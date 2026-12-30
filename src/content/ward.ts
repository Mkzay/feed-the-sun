import { WARD } from '../engine/board.ts';
/** Everything Ring 2 says. The Pale Ward is a district whose trade was medicine, and everybody in it was told to sleep until morning. */
export const MATRON = {
  name: 'The Matron', line: 'The Matron never stopped doing the rounds. Every key in the Ward hangs on their belt.',
  /** What the bell tells you after a search that found nothing, by part of the map: 1 is the upper town, 3 the lower. */
  rings: { 1: 'Nothing here. A small bell rings somewhere in the upper town.', 2: 'Nothing here. A small bell rings somewhere in the middle town.', 3: 'Nothing here. A small bell rings down in the lower town.' } as Record<number, string>,
  tucked: (who: string) => `The Matron finds ${who} still up, and puts them to bed. It’s kind, and it makes you sleepy.`,
  dozes: (who: string) => `${who} stayed in one place too long, and falls asleep. 1 less action this round.`,
  gives: '“You should be asleep.” The Matron looks at you for a while, and then unhooks a key.',
  key: 'It’s small, and worn smooth. The tag on it says “Visiting hours”.',
};
/** The boss of Ring 2. A stand-in with a stand-in picture, until its own design is chosen. */
export const WARD_BOSS = {
  name: 'The Last Visitor', art: 'enemy-2', line: 'Visiting hours ended years ago. Nobody could bring themselves to say goodbye.',
  wakes: 'Something at the last gate has heard the key. The visitors are standing up.', hit: ['Somebody puts down their flowers, and goes home.', 'Somebody straightens the blanket, and lets go of it.', 'Somebody says goodnight, and means it.', 'Two of them leave together, holding hands.', 'Somebody kisses the pillow, and goes.', 'Somebody picks up their coat at last.'],
  steps: '', asks: '', falls: 'The last visitor bends down, says “goodnight”, and walks out through the gate. Far away, a bell rings for morning.',
};
/** What an enemy in Ring 2 says when a hero listens to it. */
export const WARD_TELLS = ['“We carried them here. We only wanted to help.” You say they did. They put the empty stretcher down, and go.', '“Which of us was the sick one?” You don’t know. They don’t mind. They go home together.', '“Hush, people are sleeping.” So you whisper. They nod, and tiptoe away.'];
export const WARD_DAY = 'The gate stands open. On the step outside, somebody has left a folded blanket.';
const line = (d: string, w = 2.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`, solid = (d: string) => `<path d="${d}" fill="currentColor"/>`, cut = (d: string, w = 1.8) => `<path class="cut" d="${d}" stroke-width="${w}"/>`;
const sign = (inner: string) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/><g transform="translate(20 20) scale(.8) translate(-20 -20)">${inner}</g></svg>`;
const bed = 'M6 13h3v9h22v-4h3v14h-3v-4H9v4H6z';
/** In the order of the places on Ring 2: see content/world.ts for where each one stands. */
export const WARD_PLACES: { name: string; look: string; icon: string }[] = ([
  ['The Waiting Hall', 'Every seat has a number. The last one called was 41.', solid('M7 9h26v4H7zM9 15h4v18H9zM18 15h4v18h-4zM27 15h4v18h-4z')],
  ['The Doctor’s House', 'No name on the door. A worn leather bag waits in the hall.', solid('M6 17h28v16H6z') + line('M14 17v-5h12v5', 3) + cut('M6 23h28M20 21v5', 2)],
  ['The Flower Stall', 'The flowers are paper. Somebody still changes the water.', line('M20 33V19M20 27q-7 0-8-6M20 27q7 0 8-6', 2.4) + solid('M20 6a6 6 0 1 1-.1 0zM11 12a4 4 0 1 1-.1 0zM29 12a4 4 0 1 1-.1 0z')],
  ['Nurses’ Row', 'Every pair of shoes is by the door, still laced.', solid('M5 33V17l7-7 7 7 7-7 9 7v16z') + cut('M12 33v-8M26 33v-8M19 17v16', 2)],
  ['The Front Desk', 'The visitors’ book is open at today. Your name is in it.', solid('M7 12q7-4 13 1 6-5 13-1v19q-7-4-13 1-6-5-13-1z') + cut('M20 13v19M11 18h5M24 18h5M11 23h5', 1.8)],
  ['The Cart Yard', 'The carts are parked in a line. The straps are undone.', line('M6 14h22v12H6zM28 20h7', 3) + line('M12 27a4 4 0 1 1-.1 0M24 27a4 4 0 1 1-.1 0', 2.4)],
  ['The Lamp Room', 'A hundred lamps on hooks, all put out by hand.', solid('M14 15h12l3 16H11z') + line('M15 14q5-10 10 0', 2.6) + cut('M20 19v8', 3)],
  ['The First Ward', 'The curtains are drawn. Somebody is breathing behind each one.', line('M6 8h28', 3) + solid('M8 11h9l-2 22H8zM32 11h-9l2 22h7z')],
  ['The Curtain Hall', 'You part one curtain, and there is another.', line('M6 8h28', 3) + solid('M8 11h5v22H8zM15 11h4v18h-4zM21 11h4v22h-4zM27 11h5v18h-5z')],
  ['The East Ward', 'The beds here face the wall where the sun came up.', solid(bed) + line('M12 12a8 8 0 0 1 16 0', 2.6)],
  ['The Empty Beds', 'They are made, and still warm.', solid(bed) + solid('M11 17h7v4h-7z')],
  ['Bell-Pull Row', 'Pull a cord, and a bell answers in another building.', line('M13 6v17M27 6v12', 2.4) + solid('M9 31q2-8 4-8t4 8zM23 26q2-8 4-8t4 8z')],
  ['The Children’s Ward', 'The rocking horse is moving, a little.', line('M7 29q13 8 26 0', 3) + solid('M11 27V17l5-6 4 1-2 5h10l2 10h-4l-2-5h-6l-2 5z')],
  ['The Glass Porch', 'Chairs in a row, blankets folded, waiting for some sun.', line('M7 33V15L20 7l13 8v18zM7 21h26M16 10v23M25 10v23', 2.2)],
  ['The Stone Garden', 'The lines in the gravel are fresh.', line('M20 14a6 6 0 1 1-.1 0M20 9a11 11 0 1 1-.1 0', 2.2) + solid('M20 18a2.500 2.500 0 1 1-.1 0z')],
  ['The Open Hand', 'The rest of the statue has never been found.', solid('M11 33V20l2-9 3 1v8l1-12 3 0 1 12 2-11 3 1-1 12 4-6 3 2-5 11-2 4z')],
  ['The Black Garden', 'Every herb here was for sleeping. They picked it bare.', line('M20 34V16M20 24l-8-8M20 21l8-9M12 16V9M28 12V7M20 16l-3-8', 2.6)],
  ['The Crutch Tree', 'Everyone who walked home left a crutch on it.', line('M20 34V10M20 18 9 12M20 18l11-6', 3) + line('M10 14v12M7 14h6M30 14v12M27 14h6', 2.2)],
  ['The Quiet Bench', 'Two people have worn it down, one at each end.', solid('M6 19h28v4H6zM6 12h28v4H6zM9 23h4v10H9zM27 23h4v10h-4z')],
  ['The Hedge Maze', 'Walking it was the cure. The way out has grown shut.', line('M20 6a14 14 0 1 0 13 9M20 12a8 8 0 1 0 8 8M20 18v2', 3)],
  ['The Laundry', 'Clean sheets, still wet. No one has washed them.', line('M4 10q16 5 32 0', 2.2) + solid('M8 13h9v16l-4-2-5 2zM22 13h10v13l-5 3-5-3z')],
  ['The Kitchen', 'The soup was made for four hundred.', solid('M8 18h24l-2 14H10z') + line('M6 17h28M14 12q-2-3 0-6M20 12q-2-3 0-6M26 12q-2-3 0-6', 2.4)],
  ['The Apothecary', 'All the jars have the same label: “Until morning”.', solid('M13 7h14v5H13zM11 14h18v19H11z') + cut('M15 20h10M20 16v8', 2.2)],
  ['The Covered Walk', 'Your steps come back a moment late.', line('M6 33V20a6 6 0 0 1 9 0v13M15 33V20a6 6 0 0 1 10 0v13M25 33V20a6 6 0 0 1 9 0v13M4 11h32', 2.6)],
  ['The Bandage Loft', 'One long bandage, rolled and rolled again.', solid('M14 10a10 10 0 1 1-.1 0z') + line('M14 30h21v-6H24', 3) + cut('M14 16a4 4 0 1 1-.1 0', 2)],
  ['The Shut Ward', 'It’s bolted from both sides.', solid('M9 8h22v26H9z') + cut('M20 8v26M12 17h16M12 25h16', 2.4)],
  ['The Glassblower’s', 'Rows of new jars, all very small.', line('M8 10l16 12', 3) + solid('M27 19a7 7 0 1 1-.1 0zM6 7l5 2-3 4-4-2z')],
  ['The Fever Huts', 'The chalk on the doors says who is still inside.', solid('M4 21 13 11l9 10v12H4zM20 23l9-9 8 9v10H20z') + cut('M13 33v-8M29 33v-7', 2.4)],
  ['The Mask Rack', 'One hook is empty. It was not empty a moment ago.', solid('M13 11q9-5 16 1l-1 8q-3 6-9 5-6 0-14 8 1-11 7-15z') + cut('M19 14a2 2 0 1 1-.1 0', 2)],
  ['The Visiting Gate', 'The chairs outside are all turned towards one bed.', line('M9 33V17a11 11 0 0 1 22 0v16', 3.4) + line('M20 33V8M14 33V13M26 33V13', 2)],
  ['The Smoke Pits', 'They burned the bedding here. It still smells of soap.', solid('M7 29h26l-3 5H10z') + line('M15 26q-5-5 0-9t0-9M25 26q-5-5 0-9t0-9', 2.6)],
  ['The Morning Bell', 'It’s tied up with a bandage. Nobody was meant to wake.', solid('M10 27q2-3 2-9a8 8 0 0 1 16 0q0 6 2 9zM17 29h6v3h-6z') + cut('M9 21l22-5M10 25l21-5', 2)],
  ['The White Stones', 'No names, only times of day.', solid('M7 33V20a4 4 0 0 1 8 0v13zM17 33V13a4 4 0 0 1 7 0v20zM26 33V21a4 4 0 0 1 7 0v12z')],
  ['The Healers’ School', 'The last lesson is still on the board: “Let them rest.”', solid('M5 17 20 7l15 10v3H5zM8 22h4v9H8zM18 22h4v9h-4zM28 22h4v9h-4zM5 32h30v3H5z')],
] as [string, string, string][]).map(([name, look, icon]) => ({ name, look, icon: sign(icon) }));
/** What each place sounds like. */
export const WARD_VOICE = ['stone', 'page', 'wind', 'creak', 'page', 'creak', 'glass', 'wind', 'wind', 'wind', 'creak', 'toll', 'creak', 'glass', 'stone', 'stone', 'creak', 'creak', 'wind', 'wind', 'water', 'fire', 'glass', 'stone', 'wind', 'creak', 'glass', 'creak', 'wind', 'stone', 'fire', 'toll', 'stone', 'page'];
/** The marks on the map: where the Matron is, where they go next, a stop the crew knows, and the ward lamps. */
export const WARD_MARK = {
  matron: '<svg viewBox="0 0 40 40"><path d="M8 29q3-4 3-12a9 9 0 0 1 18 0q0 8 3 12zM16 31h8l-4 5z"/><path class="ln" d="M20 8V4"/></svg>',
  next: '<svg viewBox="0 0 40 40"><path d="M8 29q3-4 3-12a9 9 0 0 1 18 0q0 8 3 12zM16 31h8l-4 5z"/></svg>',
  stop: '<svg viewBox="0 0 40 40"><path d="M20 10a10 10 0 1 1-.1 0z"/></svg>',
  unlit: '<svg viewBox="0 0 40 40"><path d="M12 15h16l3 18H9z"/><path class="ln" d="M13 14q7-13 14 0"/></svg>',
  shining: '<svg viewBox="0 0 40 40"><path d="M12 15h16l3 18H9z"/><path class="ln" d="M13 14q7-13 14 0"/><path class="fl" d="M20 18q6 6 0 12-6-6 0-12z"/></svg>',
};
export type WardMark = keyof typeof WARD_MARK;
export const WARD_SAYS: Record<WardMark, string> = { matron: 'The Matron is here now', next: 'The Matron comes here next', stop: 'The Matron stops here on their rounds', unlit: `Light the ward lamp for ${WARD.lamp} gem, and it stays bright here all night`, shining: 'The ward lamp shines here until morning' };
