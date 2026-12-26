/** What each clue says. `says` is the fact, in plain words. `story` is what the hero found, and who left it. Which places fit is in engine/clues.ts. */
export const CLUE: Record<string, { says: string; story: string }> = {
  left: { says: 'The key is on the left side of the map.', story: 'A gatekeeper’s coat, still on its peg. The left pocket has been turned out in a hurry.' },
  right: { says: 'The key is on the right side of the map.', story: 'Chalk on a wall, at a child’s height: “They went that way with it.” The arrow points right.' },
  middle: { says: 'The key is in the middle, straight out from the city.', story: 'A note under a door. “I didn’t go far to either side. My knees aren’t what they were.”' },
  upper: { says: 'The key is in the upper half of the map.', story: 'Someone planned to climb and look back at the city. They packed one apple and two cups.' },
  lower: { says: 'The key is in the lower half of the map.', story: 'A set of wet footprints goes down the hill. They have been wet for years.' },
  far: { says: 'The key is a long walk from the city: 4 places or more.', story: 'Boots by a doorstep, worn through at the heel. The note inside says “Not again. It’s too far.”' },
  near: { says: 'The key is not far from the city: 4 places or fewer.', story: 'A pot left on the stove, with the lid on. Whoever hid the key meant to be back for supper.' },
  wet: { says: 'The key is close to water.', story: 'The gatekeeper’s logbook. The last pages are stuck together, and they smell of the tide.' },
  dry: { says: 'The key is nowhere near water.', story: '“It rusts,” somebody wrote, and underlined it twice. “Keep it dry for whoever comes.”' },
  roof: { says: 'The key is under a roof.', story: 'A bucket under a leak, and a list of every roof on the ring that still holds.' },
  sky: { says: 'The key is out under the open sky.', story: 'A letter to a sister. “I hid it where I could still see the sun. I thought that would help.”' },
  food: { says: 'The key is where food was grown, made or sold.', story: 'Two shopping lists in the same hand. The second one says only “key”, between the flour and the salt.' },
  hands: { says: 'The key is where somebody worked with their hands.', story: 'A thumbprint in dried glue, on the back of the gatekeeper’s photograph.' },
  tall: { says: 'The key is somewhere tall. You could see it from the wall.', story: 'A drawing of the ring from the top of the wall. One tall thing has been circled until the paper tore.' },
  children: { says: 'The key is where children used to play.', story: 'A skipping rhyme about a key, scratched on a step. Nobody has rubbed it out.' },
  crowd: { says: 'The key is where people gathered.', story: 'A lost glove, pinned up where anyone might see it. Then another. Then forty.' },
  sound: { says: 'The key is somewhere you could hear from the street.', story: '“Follow the noise,” the note says. It has been quiet out here for a long time.' },
  words: { says: 'The key is where things were read or written down.', story: 'Ink on the door handle, on the cup, on the edge of the bed. They wrote until the end.' },
  home: { says: 'The key is somewhere people slept.', story: 'A small blanket, folded in four. The gatekeeper stitched a name on it, then unpicked the name.' },
  glass: { says: 'The key is where there is a lot of glass.', story: 'A bandaged hand left red marks along the wall. There is glass in every one of them.' },
  stone: { says: 'The key is in a place built of stone.', story: '“Wood burns. Paper rots,” the gatekeeper wrote. “I gave it to something that will stay.”' },
  boats: { says: 'The key is where there were boats.', story: 'A ticket for a boat, bought and never used. The date on it is the morning the sun went out.' },
  sailed: { says: 'The key is where boats came home.', story: 'A lamp in a window, turned to face the harbour. Someone filled it every night until the oil was gone.' },
  frame: { says: 'The key is in a tall frame of wood or metal, not a house.', story: 'A builder’s pencil, and a sketch of something all ribs and no walls.' },
};
/** Each errand, in the order of ERRANDS in engine/clues.ts. */
export const ERRAND: { what: string; take: string; done: string }[] = [
  { what: 'a doll with a mended arm', take: 'The name of a house is sewn inside its dress.', done: 'It goes back on the smallest bed. The door closes by itself, gently.' },
  { what: 'a loaf with a name on it', take: 'It was baked to order. It is still warm in the middle.', done: 'You leave it on the slab with the name showing. By the time you look back, it’s gone.' },
  { what: 'a captain’s ring', take: 'It was tied to the wheel so it wouldn’t be lost.', done: 'You hang it on the mooring post. Somewhere out in the black, a rope goes tight.' },
  { what: 'a letter nobody posted', take: 'It is addressed to “whoever keeps the water”.', done: 'You read it aloud, down into the Cistern. After a while, it says thank you.' },
  { what: 'a watch that still ticks', take: 'The label says who it was mended for.', done: 'You lay it at the foot of the smallest stone. It stops, as if it can rest now.' },
  { what: 'a stage crown made of paper', take: 'Someone wore it home after every show, and always brought it back.', done: 'You set it on the edge of the bath. Steam curls round it like hair.' },
  { what: 'a bell-ringer’s lucky coin', take: 'It was promised to the well.', done: 'You drop it in. It is a long time before you hear the splash, and then you hear a laugh.' },
  { what: 'a seedling in a cup', take: 'A child’s name is written on the cup.', done: 'You put it on the right desk, by the window. One leaf turns to face the city.' },
];
/** The boss of Ring 1. */
export const BOSS = {
  name: 'The Last in Line', art: 'boss-1', line: 'The bread queue never went home. It has been waiting at the gate since the morning the sun went out.',
  wakes: 'Something at the gate has heard you. The queue is moving.', hit: ['Someone at the back goes home.', 'A woman with a basket goes home.', 'Two children let go of each other’s hands, and go.', 'An old neighbour nods to you, and goes.', 'Somebody says “excuse me”, and steps out of the line.', 'One of them remembers their own front door.'],
  /** Its two moves. */ steps: 'Somebody steps out of the line, and turns to look at you.', asks: '“Have you anything to eat?”',
  falls: 'The last one in the line looks at the empty street, says “thank you”, and goes home.',
};
