import { FINDS, type PersonId } from '../engine/board.ts';
import type { WayId } from '../engine/board-map.ts';
import type { RelicId } from '../engine/types.ts';
/** The people who never left Ring 1. `home` is what you see from afar, `says` is how they greet you, `offer` is the trade, `done` is what they say once it is made, and `after` is what they say when the line at the gate has gone home. */
export const PERSON: Record<PersonId, { name: string; home: string; says: string; offer: string; done: string; after?: string }> = {
  lamplighter: { name: 'The Lamplighter', home: 'One lantern is lit. Somebody is out here tonight.', says: '“I light them every evening. Somebody might be walking home.”', offer: 'They know every street. They have time for one question.', done: '“Mind the step. I’ll leave this one lit.”', after: '“Nine windows were lit tonight, and I only lit one of them.”' },
  baker: { name: 'The Baker', home: 'The oven is lit. Somebody is baking.', says: '“I still bake for the queue. They were always so polite about waiting.”', offer: `Eat a warm loaf to heal ${FINDS.loaf.heals}. Or save it: something at the gate has been hungry for years, and one loaf answers for everyone.`, done: '“Eat it while it’s warm. Or give it to somebody who needs it more.”', after: '“I put the bread out this morning, and nobody was waiting. I think that’s good news.”' },
  porter: { name: 'The Porter', home: 'A lamp swings on the dock. Somebody is waiting for travellers.', says: '“Bags, traveller? I’ve carried heavier, and farther.”', offer: `Hand over up to ${FINDS.porter.most} gems. They keep ${FINDS.porter.keeps}, and take the rest home now. Those are safe, even if you fall.`, done: '“They’ll be home before you are.”', after: '“No bags from the queue today. They all went home by themselves.”' },
};
/** The three shortcuts. `name` follows "Open", `shut` is what you see before it is open, and `joins` is what it changes. */
export const WAY: Record<WayId, { name: string; shut: string; tells: string; opens: string; joins: string }> = {
  canal: { name: 'the canal steps', shut: 'A rusted gate hides some steps, down to the old canal path.', tells: '“There are steps by the canal. The gate only opens from the Leaning Bell.”', opens: 'The rust gives, and the steps are clear.', joins: 'The Leaning Bell and the Broken Bridge are 1 place apart now.' },
  stage: { name: 'the way under the stage', shut: 'A trapdoor in the flowerbeds. It is bolted on this side.', tells: '“The actors had their own way out. It comes up in the Dry Garden.”', opens: 'The bolt slides back. There is still music at the other end.', joins: 'The Dry Garden and the Theatre are 1 place apart now.' },
  watch: { name: 'the watch door', shut: 'A small door in the wall, with a bar across it.', tells: '“The night watch had a door behind the Clockmaker’s. It goes straight to the city wall.”', opens: 'You lift the bar. The door swings open without a sound.', joins: 'The Clockmaker’s and the city are 1 place apart now.' },
};
/** The relics on the tables. `shut` is what you see before somebody takes one, `tells` is how the Lamplighter puts it, and `takes` is said as you pick it up. Something always wants it back. */
export const TABLE: Record<RelicId, { shut: string; tells: (place: string) => string; takes: string }> = {
  S: { shut: 'A spoon with teeth lies beside a clean plate.', tells: place => `“A spoon with teeth? Somebody laid a place with it, at ${place}. They haven’t come back.”`, takes: 'You pick up the spoon. A chair scrapes back.' },
  G: { shut: 'One long glove lies where the napkin should be.', tells: place => `“The doctor left a glove at ${place}. Only the one. Nobody liked to ask.”`, takes: 'The glove is still warm. A chair scrapes back.' },
  P: { shut: 'A blank page is folded on the plate, like a menu.', tells: place => `“There’s a page on a table at ${place}. I read it once. I can’t tell you what it said.”`, takes: 'You fold the page away. A chair scrapes back.' },
  E: { shut: 'A round glass stands on the table. It’s cold, and it’s looking at you.', tells: place => `“There’s a glass eye on a table at ${place}. I walk past quickly.”`, takes: 'The glass is cold enough to hurt. A chair scrapes back.' },
  K: { shut: 'A heavy key lies across two plates.', tells: place => `“The old locksmith ate at ${place}. He left his key there, so he’d have to come back.”`, takes: 'The key is heavier than it looks. A chair scrapes back.' },
  B: { shut: 'A single die sits in an empty bowl. It’s showing a one.', tells: place => `“Somebody left a die at ${place}. I rolled it once. I don’t do that any more.”`, takes: 'You scoop up the die. A chair scrapes back.' },
  T: { shut: 'A split tally lies on the bill. Every line on it is crossed out but one.', tells: place => `“There’s a brass tally at ${place}. It has my name on it. It might have yours.”`, takes: 'The last line crosses itself out. A chair scrapes back.' },
  W: { shut: 'A watch lies face down beside a full cup. The tea is still warm.', tells: place => `“There’s a watch at ${place} that stopped at dinner time. Dinner hasn’t ended.”`, takes: 'You pick up the watch. It misses a beat. A chair scrapes back.' },
  C: { shut: 'A plain crown sits on the best chair, waiting to be served.', tells: place => `“Somebody left a crown on a chair at ${place}. I didn’t sit down.”`, takes: 'You lift the crown. A chair scrapes back.' },
};
export const relicBack = (name: string) => `${name.replace(/^The /, 'the ')} is back on a table, somewhere in Ring 1.`;
