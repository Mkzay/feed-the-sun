/** Somebody hiding, by the place they hide in. `who` fits after "lead". `found` is when you reach them, and `home` is when they are safe. */
export const RESCUE: Record<string, { who: string; found: string; home: string }> = {
  '1:14': { who: 'a stargazer', found: '“I’ve been counting the ones that are left,” they say. “It doesn’t take long now.”', home: 'They look up at the city’s sun for a long time. “One,” they say.' },
  '1:13': { who: 'a miller’s child', found: 'They’ve kept the mill turning, all alone, so somebody would notice.', home: 'Somebody on the wall shouts a name. The child lets go of your hand, and runs.' },
  '1:20': { who: 'a shipwright', found: '“There’s a cabin for everyone,” they say. “I just need a little longer.”', home: 'They give you the ship’s last nail. “In case somebody wants to finish it.”' },
  '1:16': { who: 'a printer', found: 'They’re setting a page of names. “Somebody should have a list,” they say.', home: 'The list goes up on the wall that same night. People are already reading it.' },
  '1:22': { who: 'an old actor', found: 'They finish the scene before they come down. You are the only one clapping.', home: 'They bow to the guards on the wall. One of them bows back.' },
};
/** A trail to follow, by where it starts. One line for each stop. */
export const TRAIL: Record<string, { what: string; stops: [string, string, string] }> = {
  '1:0': { what: 'a red thread', stops: ['A red thread is tied to the well. It runs off between the houses.', 'It goes twice round the Windmill’s door, and on up the hill.', 'It ends in a sewing box, left for whoever came this far.'] },
  '1:23': { what: 'small wet footprints', stops: ['Small, wet footprints. Whoever made them was in a hurry.', 'They go in one side of the Glasshouse, and out of the other.', 'They stop at a flowerbed. Something is buried here, not very far down.'] },
  '1:5': { what: 'chalk arrows', stops: ['A child’s chalk arrow, on the side of the bridge.', 'Another one, on the ship. “Nearly there,” it says.', 'A big cross on the stage. They were good at this game.'] },
  '1:3': { what: 'brass door handles', stops: ['A door handle has fallen out of the nets. There’s another one farther on.', 'They lead along the dock, one after the other.', 'The last one fits a small box, at the foot of the fountain.'] },
  '1:24': { what: 'the pages of a song', stops: ['The first page is pinned to a clock. The tune stops halfway.', 'The second page is by the Cistern. Something below is humming it.', 'The last page is on the telescope. You sing it all through, and a drawer slides open.'] },
};
/** Two people calling at once, by where they are. `who` fits after "help". `sees` is what you see from there, and `thanks` is when you help. */
export const CALL: Record<string, { who: string; sees: string; thanks: string }> = {
  '1:13': { who: 'a boy on the sails', sees: 'A boy is holding on to a sail of the Windmill', thanks: 'You catch him on the way down. He asks if you can do it again.' },
  '1:23': { who: 'a bather', sees: 'Somebody is knocking on the inside of the Bathhouse door', thanks: 'The door opens, and a cloud of steam says “thank you”. Then a person walks out of it.' },
  '1:21': { who: 'a crane driver', sees: 'A crane driver can’t get down', thanks: 'They come down one step at a time, with their eyes shut, holding your sleeve.' },
  '1:9': { who: 'a bell-ringer', sees: 'A bell-ringer is tangled in the ropes', thanks: 'You cut the rope. The bell rings once, very softly, by itself.' },
  '1:15': { who: 'a well-digger', sees: 'Somebody is calling from inside the Cistern', thanks: 'You pull them up. “There were two of us calling,” they say. “I don’t know the other one.”' },
  '1:18': { who: 'a fish-seller', sees: 'A fish-seller is pinned under a stall', thanks: 'You lift the stall together. They press today’s prices into your hand, for luck.' },
  '1:7': { who: 'a teacher', sees: 'A teacher has shut the door, and something is leaning on it', thanks: 'They count the empty desks before they leave. Then they count you.' },
  '1:2': { who: 'an old neighbour', sees: 'Somebody can’t find which house is theirs', thanks: 'You try every door together. At the ninth one, they start to cry, and then to laugh.' },
};
export const UNHEARD = 'Across the ring, the other voice stops.';
