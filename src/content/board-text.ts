import { BOARD, LAMP, type Sun, type TaskId } from '../engine/board.ts';
import { placeIcon } from '../ui/place-icons.ts';
import { PLACES } from './text.ts';
import type { ClosedId } from './world.ts';
/** Names, one-line looks and signs for every place on the big board, by id. */
export interface Named { name: string; look: string; icon: string }
const line = (d: string, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`, solid = (d: string) => `<path d="${d}" fill="currentColor"/>`, cut = (d: string, w = 1.7) => `<path class="cut" d="${d}" stroke-width="${w}"/>`;
const sign = (inner: string) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/><g transform="translate(20 20) scale(.8) translate(-20 -20)">${inner}</g></svg>`;
const old = (depth: number, i: number): Named => ({ name: PLACES[depth].sites[i].name, look: PLACES[depth].sites[i].look, icon: placeIcon(depth, i) });
/** In the order of the places on Ring 1: see content/world.ts for where each one stands. */
const FIRST: Named[] = [
  old(1, 4),
  { name: 'The Gate Houses', look: 'It was locked to keep something out. It is locked from outside.', icon: sign(line('M9 33V19a11 11 0 0 1 22 0v14', 3.400) + line('M15.500 33V14M20 33V11M24.500 33V14M11 24h18', 2)) },
  { ...old(1, 2), look: 'Every door is open. Every bed is made.' },
  { name: 'The Stranded Boat', look: 'Its nets are full of door handles.', icon: sign(solid('M6 24h28l-5 8H11zM19 7v14H9z') + line('M21.500 6v17', 2.200)) },
  { name: 'Lantern Row', look: 'One lantern is lit. Nobody has been out here to light it.', icon: sign(solid('M13 14h14l2 14H11zM15 30h10v3H15z') + line('M20 14V8M14 8h12') + cut('M20 17.500v7', 3)) },
  old(1, 3),
  { name: "The Toymaker's", look: 'All the dolls have turned to face the wall.', icon: sign(solid('M20 7a5 5 0 1 1-.1 0zM13 18.500h14l3 14H10z') + cut('M20 19v13M15 25h10', 1.8)) },
  { name: 'The School', look: 'The same name is written on every desk.', icon: sign(solid('M7 14 20 8l13 6-13 6zM11 18.500l9 4 9-4V27q-9 6-18 0z') + line('M32 15v10', 2)) },
  { name: 'The Old Docks', look: 'Every rope is cut from the land side.', icon: sign(line('M20 9v23M9 23q2 9 11 9t11-9M14 14h12', 3) + line('M20 9a2.500 2.500 0 1 1 .1 0', 2)) },
  old(1, 0),
  { name: 'The Long Table', look: 'Every place is laid. Everyone waited all day.', icon: sign(solid('M5 17h30v5H5z') + line('M10 22v11M30 22v11', 3) + line('M12 13h5M23 13h5M20 14V9', 2.200)) },
  { name: 'The Dry Garden', look: 'Something keeps the weeds down.', icon: sign(line('M20 33V15M20 24q-9 0-9-9 9 0 9 9M20 20q8 0 8-8-8 0-8 8', 2.4) + solid('M10 31h20v3H10z')) },
  { name: 'The Standing Stones', look: 'There were eight yesterday.', icon: sign(solid('M8 32V17l4-4 3 5v14zM17 32V11l4-3 4 4v20zM27 32V19l3-3 4 4v12z')) },
  { name: 'The Windmill', look: 'It turns against the wind.', icon: sign(solid('M16 20h8l3 13H13z') + line('M9 8l22 20M31 8 9 28', 3.200)) },
  { name: 'The Stargazer’s Tower', look: 'The telescope points at the ground.', icon: sign(solid('M11 21a9 9 0 0 1 18 0zM13 23h14v10H13z') + line('M21 15 33 8', 4)) },
  { name: 'The Cistern', look: 'The city’s water came from here. It still answers when you call.', icon: sign(line('M8 14h24M10 14v17h20V14', 3) + line('M14 21q3-3 6 0t6 0M14 26q3-3 6 0t6 0', 2)) },
  { name: 'The Print House', look: 'Tomorrow’s news is still on the press.', icon: sign(solid('M9 9h22v5H9zM13 26h14v7H13z') + line('M20 14v8M12 22h16M12 9v24M28 9v24', 2.600)) },
  { name: 'The Great Lighthouse', look: 'Nobody has lit it since the last ship did not come.', icon: sign(solid('M15 17h10l3 16H12zM14 10h12v5H14zM20 5l6 4H14z') + line('M27 12l8-3M27 13l8 3M13 12 5 9M13 13l-8 3', 2)) },
  { name: 'The Fish Market', look: 'The prices are chalked up fresh each day.', icon: sign(solid('M6 20q11-12 21 0l7-6-1.500 6L34 26l-7-6q-10 12-21 0z') + cut('M12.500 18.500v2M18 15.500q2.500 4.500 0 9', 2)) },
  { ...old(1, 1), look: 'The statues fell facing the same way: towards the city.' },
  { name: 'The Unfinished Ship', look: 'It was meant to take everyone.', icon: sign(line('M7 14q3 17 13 17t13-17M20 31V12M13.500 28V14M26.500 28V14M7 20h26', 2.600)) },
  { name: 'The Harbour Crane', look: 'It is still holding its last load up.', icon: sign(line('M13 33 17 9M22 33 17 9M10 12l22-4v9', 3) + solid('M28 18h8v8h-8zM9 32h17v3H9z')) },
  { name: 'The Theatre', look: 'The last act never started. The audience stayed.', icon: sign(line('M7 13a13 13 0 0 0 26 0M12 13a8 8 0 0 0 16 0', 3) + solid('M15 28h10v5H15z')) },
  { name: 'The Bathhouse', look: 'The water is warm.', icon: sign(solid('M9 18a11 9 0 0 1 22 0zM10 20h3.500v12H10zM18.200 20h3.600v12h-3.600zM26.500 20H30v12h-3.500z')) },
  { name: 'The Clockmaker’s', look: 'Every clock stopped at a different time.', icon: sign(line('M20 7a13 13 0 1 1-.1 0', 3) + line('M20 12v8l6 4', 2.800)) },
  { name: 'The Glasshouse', look: 'Nothing grows. Something has been watering it.', icon: sign(line('M8 33V18L20 8l12 10v15zM8 18h24M20 8v25M14 13v20M26 13v20', 2.200)) },
  { name: 'The Bakery', look: 'The oven is cold. The bread is still in it.', icon: sign(solid('M7 31V19c0-9 26-9 26 0v12z') + cut('M14 31v-7q6-6 12 0v7M11 17.500h4M25 17.500h4', 2)) },
];
export const PLACE: Record<string, Named> = { M: { name: 'The Godmarket', look: 'Lanterns, brass and bargains.', icon: '' }, ...Object.fromEntries([FIRST, [0, 1, 2, 3, 4].map(i => old(2, i)), [0, 1, 2, 3, 4].map(i => old(3, i))].flatMap((list, n) => list.map((x, i) => [`${n + 1}:${i}`, x]))) };
/** The walled rings around the city, counting outwards. Past the sun's light they lie under the sea of darkness. */
export const RING = ['the Market', 'Ring 1', 'Ring 2', 'Ring 3'], RING_NAME = ['The Godmarket', 'The Bread Harbour', 'The Pale Ward', 'The Blank Archives'];
/** The sun's stages. `short` goes beside the round, `lights` under each step in the morning, and `says` is what the city says. */
export const SUNS: Record<Sun, { name: string; short: string; lights: string; now: string; title: string; says: string; next: string }> = {
  blazing: { name: 'Blazing', short: 'The sun lights Rings 1 to 4', lights: 'Rings 1 to 4', now: 'It is blazing, and lights Rings 1 to 4.', title: 'The sun is blazing', says: 'You can see all the way to the fourth ring this morning. People came out just to look.', next: 'Tonight, Rings 1 to 4 are lit.' },
  bright: { name: 'Bright', short: 'The sun lights Rings 1 and 2', lights: 'Rings 1 and 2', now: 'It is bright, and lights Rings 1 and 2.', title: 'The sun is bright', says: 'The light reaches the second ring. Children are playing in the street.', next: 'Tonight, Rings 1 and 2 are lit. No gems burn there, and the dark can’t take them.' },
  dimming: { name: 'Dimming', short: 'The sun lights Ring 1', lights: 'Ring 1', now: 'It is dimming, and only lights Ring 1.', title: 'The sun is dimming', says: 'The light stops at the first ring. Bread costs more today.', next: 'Tonight, only Ring 1 is lit. No gems burn there, and the dark can’t take it.' },
  guttering: { name: 'Guttering', short: 'The sun lights only the city', lights: 'Only the city', now: 'It is almost out. No ring is lit.', title: 'The sun is almost out', says: 'The first ring went dark last night. Some of the neighbours didn’t come to breakfast.', next: 'Tonight, no ring is lit. You burn gems from your first step, and the dark can take them all.' },
  out: { name: 'Out', short: 'The sun is out', lights: 'Nothing', now: 'It is out.', title: 'The sun is out', says: 'The sun went out at noon. Hold on to someone.', next: '' },
};
/** What each size of crew is like. */
export const CREW: Record<number, { title: string; good: string[]; bad: string[] }> = {
  1: { title: 'Alone', good: ['4 actions a round', `You carry up to ${BOARD.size[1].carry} gems`, 'Enemies notice you less'], bad: ['Nobody can help you or carry you home'] },
  2: { title: 'Two of you', good: ['3 actions each, every round', 'Fight side by side, and carry each other home'], bad: ['Enemies are harder to beat alone', 'Two debts to pay'] },
  3: { title: 'All three', good: ['Every power, working together', 'Someone is always near enough to help'], bad: ['Enemies are harder to beat alone', '2 actions each, and three debts to pay'] },
};
/** One line at the moment it first matters. Each is shown once. `glow` is what it points at. */
export const HINT = {
  walk: { text: 'Find gems and bring them home: they feed the city’s sun, and pay the gods. First, choose a place to walk to.', glow: '.bd-pin.near' },
  search: { text: 'Search here. The glowing dice find gems. The red ones wake something.', glow: '[data-key=search]' },
  enemy: { text: 'Fight it, or walk away. If you stay beside it, it hits you when the round ends.', glow: '[data-key=fight]' },
  follow: { text: 'That enemy is awake. Every round, it comes closer to anyone near it.', glow: '.bd-foe' },
  guest: { text: 'The Hollow Guest takes a gem every round from somebody within 2 places. Beat it to get them back, or move away.', glow: '.bd-foe.guest' },
  turned: { text: 'The Turned Away slows you down. End the round within 1 place of it, and you have 1 less action.', glow: '.bd-foe.turned' },
  next: { text: 'This hero has no actions left. Choose another one.', glow: '.bd-hero:not(.chosen)' },
  end: { text: 'Nobody has actions left. End the round to get them all back. Then the dark takes its turn.', glow: '.bd-end' },
  dark: { text: 'The sun can’t reach this far. Every round burns gems for light. Without enough, you lose 2 health.', glow: '' },
  lit: { text: 'The sun is well fed, so its light reaches here. You burn no gems for light, and the dark can’t take this ring.', glow: '.bd-ring.lit' },
  deeper: { text: 'Ring 1 has no gems left. More wait through the gate.', glow: '' },
  enough: { text: 'That’s enough for tonight’s sun and debts. Keep exploring for as long as you dare.', glow: '' },
  full: { text: 'Your bag is full, so new gems stay where they are. You can still explore, fight and look for clues.', glow: '' },
  fallen: { text: 'A hero has fallen. Walk to them and carry them home.', glow: '.bd-token.down' },
  tasks: { text: 'Two of these tasks open the gate to the next ring. All three make everyone stronger.', glow: '.bd-tasks' },
  clues: { text: 'The gate to Ring 2 is locked, and its key is hidden out here. Every 4 places you search leave a clue. Press this to read them.', glow: '.bd-quest' },
  key: { text: 'You know what the key looks like now. Search the places that glow. It is in one of them.', glow: '.bd-pin.maybe' },
  boss: { text: 'You have the key, and something is waiting at the gate. Go tonight, or rest and go when everyone is strong.', glow: '.bd-quest' },
  jobs: { text: 'These are small jobs. You can skip them, but each one pays.', glow: '.bd-tasks ul' },
  folk: { text: 'A window is lit. Somebody still lives out here, and tonight they are home. Visit them if you like.', glow: '.bd-pin:has([data-kind=person])' },
  meet: { text: 'You found somebody. Talking to them is free.', glow: '[data-key=meet]' },
  glint: { text: 'You saw something out there. It is marked with a star, and it will wait for you.', glow: '.bd-pin:has([data-kind=glint])' },
  open: { text: 'This shortcut only opens from here. It costs 1 action, and stays open for good. Enemies can use it too.', glow: '[data-key=open]' },
  spoon: { text: 'You can take the spoon, but somebody will want it back. Be ready to fight, or walk on.', glow: '[data-key=take]' },
  gate: { text: 'The gate is open. More gems wait out there, and worse things too. It tells you if you are strong enough.', glow: '.bd-pin.gate' },
  sea: { text: 'The dark can come in from now on. It takes the outermost ring first, and every gem carried there. It can’t take a ring the sun is lighting.', glow: '.bd-round' },
  dig: { text: 'You can dig here once for more gems. It wakes things more easily, and what you wake carries nothing.', glow: '[data-key=dig]' },
  listen: { text: 'You don’t have to fight. Listen to it, and it leaves in peace. It costs 2 actions, and you win no gems, but it helps you find a clue.', glow: '[data-key=listen]' },
  gem: { text: 'Out of actions? Once a round, each hero can burn a gem they carry for 1 more. The sun won’t get that gem.', glow: '[data-key=spend]' },
  help: { text: `Each friend standing beside you adds ${BOARD.help} to your fight roll. If one of you misses, the next one hits harder.`, glow: '' },
  call: { text: 'A friend is in trouble. Call the enemy over to you, and it leaves them alone.', glow: '[data-key=call]' },
  lure: { text: 'Your friend is ready. Call that enemy over, and fight it together. It arrives off balance, so they hit it harder.', glow: '[data-key=call]' },
  taunt: { text: 'You’re hurt, but you can still help. Call out from here, and the next friend to fight hits harder.', glow: '[data-key=call]' },
  guard: { text: 'One of you is about to be hit. Stand guard with your last action. It hurts less, and next round a friend hits it harder.', glow: '[data-key=guard]' },
  trade: { text: 'You’re standing together, so you can pass gems and relics for free.', glow: '[data-key=trade]' },
} as const;
/** What a hero gives up when they forget their own past. */
export const POWER: Record<'R' | 'B' | 'L', string> = { R: 'Lose Never Full: eating a gem to win a lost fight', B: 'Lose Shared Breath: rolling a lost fight again', L: 'Lose Forget Me: slipping away from an enemy' };
export type HintId = keyof typeof HINT;
/** How each task reads in the list. `n` is how many are needed. */
export const TASK: Record<TaskId, (n: number, ring: number) => string> = { lamp: (_, r) => `Carry a gem to ${PLACE[LAMP[r]].name.replace(/^The/, 'the')}`, key: () => 'Find the gate key. It is in one of the marked places', errand: () => 'Bring someone’s belongings home', rescue: () => 'Lead somebody home', trail: () => 'Follow a trail', choose: () => 'Help one of two people', beat: n => n === 1 ? 'Beat an enemy' : `Beat ${n} enemies`, search: n => `Search ${n} different places` };
/** What a place sounds like when you point at it. */
export const VOICE: Record<string, string> = Object.fromEntries(['water', 'creak', 'creak', 'creak', 'fire', 'stone', 'tick', 'creak', 'water', 'toll', 'creak', 'wind', 'stone', 'wind', 'glass', 'water', 'page', 'gull', 'gull', 'water', 'creak', 'creak', 'wind', 'water', 'tick', 'glass', 'fire'].map((v, i) => [`1:${i}`, v]).concat(['stone', 'page', 'wind', 'creak', 'wind'].map((v, i) => [`2:${i}`, v]), ['wind', 'stone', 'fire', 'creak', 'wind'].map((v, i) => [`3:${i}`, v])));
/** The narrator's opening, one line for each picture. Not recorded yet. */
export const INTRO = [
  'The morning the sun went out, people were buying bread.',
  'The dark came in after it, slowly, like a tide. So the gods built walls, ring after ring, to keep it out.',
  'Then the gods went to war with each other. The walls broke, and the dark came through.',
  'Anyone it covers is gone. Sometimes a thing walks back out wearing their face.',
  'One city is still lit. We built a sun of our own, and it eats gemstones.',
  'Feed it well, and its light reaches the fourth ring. With enough gems, people say, it could light the whole world.',
  'Feed it less, and the light stops at the second. Then the first. Then it’s only us, behind the wall.',
  'Some nights the dark draws back, and nobody knows why. We go out then, to look for gems where our neighbours used to live.',
  'The gods will help you, for a price. A memory, or your name. They have no use for money.',
  'Be home before the dark is. And try to remember who you’re going home to.',
];
/** Shrines that are still shut. Their gods sell nothing yet. */
export const CLOSED: Record<ClosedId, { name: string; look: string; colour: string }> = {
  verity: { name: 'The Bare Lamp', look: 'The light is on. Nobody answers.', colour: '#5b9cc4' },
  dread: { name: 'The Shut Door', look: 'Bolted from the inside.', colour: '#84905a' },
  venture: { name: 'The Loose Rope', look: 'The sail is up. Nobody is on board.', colour: '#d08a80' },
  oath: { name: 'The Wax Seal', look: 'The scales are still. Nobody is trading.', colour: '#a84d57' },
  stillness: { name: 'The Held Breath', look: 'The clock has stopped. Nobody comes here any more.', colour: '#a3a79f' },
  pride: { name: 'The First Crown', look: 'Nobody has climbed these steps in years.', colour: '#7b75bd' },
};
