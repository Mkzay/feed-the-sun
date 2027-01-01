import type { Foe } from '../engine/board.ts';
import type { GiftId, GodId, HeroId, OmenId, Price, RelicId } from '../engine/types.ts';
/** Words shared by the whole game. The parts only the parked version uses (PROLOGUE, NIGHTS, MORNING, and `arrive`) still speak of water and terraces: rewrite them when they move over.
 *  All words live here, ready for translation later. Never put the draft story secret in this file. */
export const HERO: Record<HeroId, { name: string; path: string; art: string; colour: string; line: string; brief: string; powers: { name: string; text: string }[] }> = {
  R: { name: 'The Ravener', path: 'Hunger', art: 'ravener', colour: '#c4553f', line: 'Eats what tries to eat the others.', brief: 'The fighter. Every win makes the next one easier.', powers: [
    { name: 'Devour', text: 'Every enemy the Ravener beats adds 1 to later fight rolls, up to 2.' },
    { name: 'Never Full', text: 'After a failed roll, eat one gem to win anyway. The city never gets that gem.' }] },
  B: { name: 'The Bearer', path: 'Mercy', art: 'bearer', colour: '#6f9489', line: 'Pain does not leave. It only changes hands.', brief: 'The protector. Takes wounds that were meant for the others.', powers: [
    { name: 'Shared Breath', text: 'Once a round, let a crewmate close by roll a failed fight again. If that fails too, the Bearer takes the wounds.' },
    { name: 'Take the Pain', text: 'As a round ends, move 1 or 2 wounds from a crewmate close by to the Bearer.' }] },
  L: { name: 'The Lacuna', path: 'Memory', art: 'lacuna', colour: '#9a7fa6', line: 'You have met before. You will not remember.', brief: 'The ghost. Enemies forget they ever saw them.', powers: [
    { name: 'Forget Me', text: 'Twice each night, an enemy forgets the Lacuna was ever there. It leaves at once, costs no action, and drops nothing.' }] },
  P: { name: 'The Prism', path: 'Truth', art: 'prism', colour: '#5b9cc4', line: 'They see what is there. They can’t stop.', brief: 'The eyes. Looks before anyone else has to.', powers: [
    { name: 'Bare Light', text: 'Beyond the sun, nobody on the Prism’s place or the next one needs a gem for light.' },
    { name: 'See the Crack', text: 'Once a round, for free: look at a place to see what a search will find, or make an enemy close by 1 easier to beat until the round ends.' }] },
  W: { name: 'The Warden', path: 'Fear', art: 'warden', colour: '#84905a', line: 'Checks every lock twice. So far, it has been worth it.', brief: 'The keeper. Decides what may come near.', powers: [
    { name: 'Shut the Way', text: 'Once a round, for free: shut an enemy out, up to 3 places away. When this round ends, it can’t hit or follow anyone. Once a night, that can be a boss.' },
    { name: 'Not Tonight', text: 'Once a round, for free: when an enemy wakes on the Warden’s place or the next one, push it 1 place back. It is 2 easier to beat until the round ends.' }] },
  D: { name: 'The Gambit', path: 'Chance', art: 'gambit', colour: '#d08a80', line: 'Has never once looked down.', brief: 'The runner. Goes farther, and bets on it.', powers: [
    { name: 'Cut the Line', text: 'Every action walks 1 place farther, and the Gambit can use all three shortcuts, open or not.' },
    { name: 'Double or Nothing', text: 'Once a round, bet before you roll. Win, and get 2 more gems. Search badly, and something always wakes. Lose a fight, and it hurts 1 more.' }] },
  U: { name: 'The Surety', path: 'Promise', art: 'surety', colour: '#a84d57', line: 'Never broke a promise. Kept a few they shouldn’t have.', brief: 'The one who signs. Shares what a friend owes.', powers: [
    { name: 'Sworn Bond', text: 'Choose a friend each night. You owe together, so only one of you loses health for it. An enemy that hits that friend is 2 easier to beat in the next round. Alone, owing 1 costs you nothing.' },
    { name: 'Seal the Debt', text: 'Once a night, for free: mark an enemy close by. Whoever beats it gets 1 more gem, and owes 1 less.' }] },
  Q: { name: 'The Lull', path: 'Stillness', art: 'lull', colour: '#a3a79f', line: 'Sit with them. It gets quieter.', brief: 'The pause. Makes time for everyone.', powers: [
    { name: 'Hold the Breath', text: 'An action you don’t use is kept for the next round.' },
    { name: 'Hold Still', text: 'Once a night, for free: when this round ends, nothing moves. No enemy hits or follows, and the dark doesn’t come in.' }] },
  H: { name: 'The Heir', path: 'Pride', art: 'heir', colour: '#7b75bd', line: 'Waiting for somebody to say it out loud.', brief: 'The leader. Everyone stands taller beside them.', powers: [
    { name: 'Stand Tall', text: 'Friends on the Heir’s place add 1 to fight rolls. Alone, the Heir adds it themself.' },
    { name: 'Claim the Work', text: 'Once a night, finish a small job at once, for 1 action. No gem, no carrying, and nobody left waiting.' }] },
};
/** What each hero does best for the others. */
export const TEAM: Record<HeroId, { name: string; text: string }> = {
  R: { name: 'The finisher', text: 'Adds 2, not 1, against an enemy a friend has thrown off balance.' },
  B: { name: 'The wall', text: 'Standing guard takes 2 off a hit, not 1.' },
  L: { name: 'The lure', text: 'Calls an enemy from twice as far away.' },
  P: { name: 'The lookout', text: 'Keeping watch makes a friend’s search safer by 2, not 1.' },
  W: { name: 'The door', text: 'An enemy the Warden pushes back is off balance for the next friend who fights it.' },
  D: { name: 'The go-between', text: 'Trades with friends one place away, not only on the same place.' },
  U: { name: 'The witness', text: 'A friend who beats the enemy they marked also heals 1.' },
  Q: { name: 'The quiet one', text: 'A friend on the Lull’s place can keep an unused action too.' },
  H: { name: 'The strong arm', text: 'Carrying a fallen friend doesn’t slow the Heir down.' },
};
/** `empty` shrines have nobody in them. The gift lies on the step, and the price is left in its place. Never explain why. */
export const GOD: Record<GodId, { name: string; title: string; art: string; colour: string; shrine: string; shut: string; empty?: true }> = {
  V: { name: 'Vessa', title: 'the Open Mouth', art: 'vessa', colour: '#c4553f', shrine: 'The Open Mouth', shut: 'The mouth is shut tight.' },
  A: { name: 'Ansel', title: 'the Soft Hand', art: 'ansel', colour: '#6f9489', shrine: 'The Soft Hand', shut: 'The hand is folded. He is resting.' },
  I: { name: 'Ilien', title: 'the Empty Mask', art: 'ilien', colour: '#9a7fa6', shrine: 'The Empty Mask', shut: 'The mask is turned to the wall.' },
  G: { name: 'Maren', title: 'the Bare Lamp', art: 'maren', colour: '#5b9cc4', shrine: 'The Bare Lamp', shut: 'The light is on. Nobody answers.' },
  K: { name: 'Bram', title: 'the Shut Door', art: 'bram', colour: '#84905a', shrine: 'The Shut Door', shut: 'Bolted from the inside.' },
  T: { name: 'Tamsin', title: 'the Loose Rope', art: 'tamsin', colour: '#d08a80', shrine: 'The Loose Rope', shut: 'The rope still swings. She has just left.' },
  O: { name: 'Oswin', title: 'the Wax Seal', art: 'oswin', colour: '#a84d57', shrine: 'The Wax Seal', shut: 'The scales are still. No trade tonight.' },
  N: { name: 'Nora', title: 'the Held Breath', art: 'nora', colour: '#a3a79f', shrine: 'The Held Breath', shut: 'The clock has stopped. There is nothing on the step.', empty: true },
  S: { name: 'Simeon', title: 'the First Crown', art: 'simeon', colour: '#7b75bd', shrine: 'The First Crown', shut: 'Nobody has climbed these steps in years.', empty: true },
};
/** The small thing each god sells for gems. It lasts one night. */
export const FAVOURS: Record<GodId, { name: string; text: string; short: string }> = {
  V: { name: 'A mouthful', text: 'Adds 1 to fight rolls tonight', short: '1 more in fights' },
  A: { name: 'One stitch', text: 'The first hit tonight does nothing', short: 'The first hit does nothing' },
  I: { name: 'The road remembered', text: '1 more action in the first round', short: '1 more action first' },
  G: { name: 'Three windows', text: 'Shows what waits in 3 places near the city', short: '3 places shown' },
  K: { name: 'One latch', text: 'The first enemy you would wake tonight stays asleep', short: 'The first enemy sleeps on' },
  T: { name: 'A push', text: 'Your first walk tonight costs 1 action less', short: 'The first walk costs less' },
  O: { name: 'More time to pay', text: 'If you can’t pay your debt tomorrow, you lose no health', short: 'No health lost for debt' },
  N: { name: 'A spare minute', text: '1 extra action, to take whenever you want', short: '1 spare action' },
  S: { name: 'A strong hand', text: 'Carry 2 more gems tonight', short: 'Carry 2 more' },
};
/** Everything the gods sell. The first of each is their usual gift; the others come on later nights, in either order. */
export const GIFTS: Record<GiftId, { god: GodId; name: string; text: string; greet: string }> = {
  V: { god: 'V', name: 'Her appetite', text: 'Add 2 to every fight roll.', greet: 'You came hungry. Good. I can work with hungry.' },
  V2: { god: 'V', name: 'Her second stomach', text: 'Carry 3 more gems, and every find is 1 gem bigger.', greet: 'There is always room. I have checked.' },
  V3: { god: 'V', name: 'Her teeth', text: 'Every fight you win pays 2 more gems and heals you 1.', greet: 'Chew slowly. They were someone once.' },
  A: { god: 'A', name: 'His gentleness', text: 'The first 2 hits you take do nothing.', greet: 'Hold still. This part never hurts.' },
  A2: { god: 'A', name: 'His last stitch', text: 'The first time you fall, you stand up again at full health.', greet: 'If it stops, I will start it again. I always do.' },
  A3: { god: 'A', name: 'His lantern', text: 'Heroes in your ring burn no gems for light, and you wake fewer enemies.', greet: 'Nobody should have to be afraid of the dark.' },
  I: { god: 'I', name: 'Their forgetting', text: 'Once, if the dark takes your ring, you wake in the Market with everything you carry.', greet: 'We have done this before. You asked me not to tell you.' },
  I2: { god: 'I', name: 'Their second look', text: 'Once a round, a search that finds nothing good is rolled again.', greet: 'You searched there already. You searched badly.' },
  I3: { god: 'I', name: 'Their lost hour', text: 'You get 1 more action every round.', greet: 'An hour is missing from your childhood. I kept it for you.' },
  G: { god: 'G', name: 'Her bare light', text: 'You always see what waits in the places next to you: an enemy, gems, or nothing.', greet: 'I put the lamp where you hoped I wouldn’t.' },
  G2: { god: 'G', name: 'Her way home', text: 'Walking home costs 1 action, from anywhere.', greet: 'You can see home from everywhere. You just don’t like to look.' },
  G3: { god: 'G', name: 'Her clear glass', text: 'No enemy ever follows you.', greet: 'They follow what you hide. So hide nothing.' },
  K: { god: 'K', name: 'His bolt', text: 'Once a round, for free, bolt the place you stand on. No enemy can come in until the round ends.', greet: 'Nobody gets in. I checked. Then I checked again.' },
  K2: { god: 'K', name: 'His long watch', text: 'The first 2 enemies you would wake tonight stay asleep.', greet: 'Walk softly. I will hold the handle.' },
  K3: { god: 'K', name: 'His strongbox', text: 'You keep what you carry when you fall or the dark hits you, and the Hollow Guest can’t take it.', greet: 'Put it in here. I sleep on top of it.' },
  T: { god: 'T', name: 'Her long stride', text: 'Every action walks 1 place farther.', greet: 'Sit down? Why would you sit down?' },
  T2: { god: 'T', name: 'Her narrow gap', text: 'Enemies don’t block your way. Walk right past them.', greet: 'There is always a way round. Sometimes it goes through.' },
  T3: { god: 'T', name: 'Her running start', text: 'Your first walk each round costs 1 action less.', greet: 'Go now. Think about it when you get there.' },
  O: { god: 'O', name: 'His red pen', text: 'Every enemy you beat takes 1 off your debt.', greet: 'Nothing is free. But some things are fair.' },
  O2: { god: 'O', name: 'His thumb on the scales', text: 'Come home with 3 gems or more, and he adds 2.', greet: 'I round up. For the right people.' },
  O3: { god: 'O', name: 'His runner', text: 'Once tonight, send up to 3 gems home from anywhere.', greet: 'Sign here. And here. The runner is quick.' },
  N: { god: 'N', name: 'A held breath', text: 'The first time the dark would come in tonight, it waits a round.', greet: 'Nobody is here. A small clock lies on the step. It has stopped, and it is still warm.' },
  N2: { god: 'N', name: 'A second chance', text: 'Twice tonight, roll a failed fight again.', greet: 'Nobody is here. A cup lies on the step. It has been broken twice, and mended twice.' },
  N3: { god: 'N', name: 'A spare hour', text: '2 extra actions, to take whenever you want.', greet: 'Nobody is here. Somebody has left an hour on the step, folded like a letter.' },
  S: { god: 'S', name: 'A borrowed crown', text: 'You, and friends on your place, add 1 to every fight roll.', greet: 'Nobody is here. A plain stone crown sits on the top step. It is your size.' },
  S2: { god: 'S', name: 'A strong back', text: 'Carry 2 more gems. Carrying a friend doesn’t slow you down.', greet: 'Nobody is here. One block of stone hangs in the air, waiting to be put down.' },
  S3: { god: 'S', name: 'A stone heart', text: '3 more health until morning.', greet: 'Nobody is here. Under the steps, something beats, slow and very strong.' },
};
/** What the later gods take instead of a year, and what losing it does. */
export const PRICES: Record<Price, { name: string; their: string; text: string }> = {
  shadow: { name: 'Your shadow', their: 'their shadow', text: 'Enemies notice you a little more easily' },
  nerve: { name: 'Your nerve', their: 'their nerve', text: '1 less on your first fight each night' },
  luck: { name: 'Your luck', their: 'their luck', text: 'Your first 6 each night counts as 5' },
  word: { name: 'Your word', their: 'their word', text: 'Owe 2 more, at once' },
  hour: { name: 'Your hour', their: 'their hour', text: '1 action less in the first round each night' },
  strength: { name: 'Your strength', their: 'their strength', text: 'Carry 1 gem less' },
};
/** What a shard does. A hero keeps it for good. */
export const SHARD: Record<'health' | 'carry' | 'fight', { name: string; text: string }> = { health: { name: 'In the heart', text: '1 more health' }, carry: { name: 'In the hands', text: 'Carry 1 more gem' }, fight: { name: 'In the teeth', text: 'Add 1 to the first fight each night' } };
/** Steps on each path. Every step gives a power and quietly takes something. */
export const RANKS: Record<HeroId, { name: string; text: string; price: string }[]> = {
  R: [{ name: 'Old Appetite', text: 'Devour starts every night at 2, and can reach 4.', price: 'Bread tastes of nothing now.' },
    { name: 'Swallow the Wound', text: 'The first 2 hits every night do nothing.', price: 'Music has stopped working, too.' }],
  B: [{ name: 'Last Kindness', text: 'Once a night, for 1 action, lay an enemy to rest, here or on the next place. It counts as a win.', price: 'You remember the last thing it remembered.' },
    { name: 'Wide Shoulders', text: '2 more health, for good.', price: 'You can’t always tell healing someone from letting them go.' }],
  L: [{ name: 'Light Fingers', text: 'Forget Me works 3 times a night, and takes the enemy’s gems too.', price: 'You found a stranger’s birthday in your head.' },
    { name: 'Borrowed Past', text: 'Add 2 to every fight roll. The skill belongs to someone else.', price: 'You answered to someone else’s name today.' }],
  P: [{ name: 'Wide Eye', text: 'See the Crack works twice a round.', price: 'You can’t shut your eyes to sleep any more.' },
    { name: 'Nothing Hidden', text: 'An enemy you look at is 2 easier to beat, not 1.', price: 'You hear every small lie your friends tell themselves.' }],
  W: [{ name: 'Cold Stare', text: 'Push back any enemy, not only one that has just woken.', price: 'You take a moment too long to open the door for a friend.' },
    { name: 'Nobody Home', text: 'No enemy ever follows you.', price: 'You know exactly how each of them could ruin you.' }],
  D: [{ name: 'Lucky Streak', text: 'Once a night, a bet that goes wrong is rolled again.', price: 'Your hands shake in quiet rooms.' },
    { name: 'Nothing to Lose', text: 'Add 1 to every fight roll, or 2 when you bet on it.', price: 'Coming home has stopped feeling good.' }],
  U: [{ name: 'Fair Price', text: 'Mark 2 enemies a night, one after the other.', price: 'You have stopped saying please. You say agreed.' },
    { name: 'Paid in Full', text: 'You owe nothing new each night.', price: 'You keep a list of every favour anyone owes you.' }],
  Q: [{ name: 'Deep Breath', text: 'Keep 2 unused actions, not 1.', price: 'Your feet don’t move the dust any more.' },
    { name: 'Dead Calm', text: 'Hold Still works twice a night.', price: 'Friends lean in, to check that you’re breathing.' }],
  H: [{ name: 'Born to It', text: 'Carry 2 more gems.', price: 'You won’t let anyone help you up.' },
    { name: 'Tall as a Tower', text: 'Stand Tall adds 2, not 1.', price: 'You look at the sun, and see bad work you could do better.' }],
};
/** What bends the rules on the second and third night. */
export const OMEN: Record<OmenId, { name: string; line: string; gives: string; takes: string }> = {
  slow: { name: 'The Patient Dark', line: 'It is in no hurry. It knows you will come back out.', gives: 'The dark comes in one round later.', takes: 'The sun asks for 1 more gem.' },
  restless: { name: 'The Restless Dead', line: 'They heard you last night. They have been waiting up.', gives: 'Every win pays 1 more gem.', takes: 'More places hide an enemy.' },
  dark: { name: 'The Thick Dark', line: 'Your lamp works. There is just less of the world for it to reach.', gives: 'Ring 1 holds 4 more gems.', takes: 'Beyond the sun, light costs 2 gems a round, not 1.' },
  tide: { name: 'The Generous Dark', line: 'It left presents. The dead have already been through them.', gives: 'Rings 1 and 2 hold 3 more gems each.', takes: 'Beaten enemies carry nothing.' },
  singing: { name: 'The Singing', line: 'Something far out is humming a tune you almost know.', gives: 'Relics are easier to find, and Ring 2 hides them too.', takes: 'Enemies move 1 place farther every round.' },
  jealous: { name: 'The Jealous Gods', line: 'They have been talking about you.', gives: 'Each hero’s new debt is 1 gem smaller tonight.', takes: 'The gods won’t take years for their gifts, and the sun asks for 1 more gem.' },
};
/** What the city looks like when the sun comes up. Brightest first: the lowest sun each line needs, then two ways to say it. */
export const MORNING: [number, string, string][] = [
  [9, 'Children are playing in the street. Nobody calls them in.', 'Someone has hung washing out. It might even dry.'],
  [6, 'The lamps go out one by one. Nobody needs them.', 'The bells ring on time.'],
  [4, 'The market opens late, and bread costs double.', 'People stand where the light is and don’t talk.'],
  [1, 'Two streets didn’t wake up. People walk around them.', 'Someone you know is not at their window.'],
  [-99, 'There is no morning.', 'There is no morning.'],
];
export const RELICS: Record<RelicId, { name: string; art: string; match: string; other: string }> = {
  S: { name: 'Famine Spoon', art: 'card-famine-spoon', match: 'Heals the Ravener by 1 after every win.', other: 'Heals anyone else by 1 after their first win each night.' },
  G: { name: "Plague Doctor's Glove", art: 'card-plague-doctors-glove', match: 'Once a round, the Bearer can give 2 wounds to an enemy. The enemy dies.', other: 'Heals its finder by 1.' },
  P: { name: "Marrow's Blank Page", art: 'card-marrows-blank-page', match: 'If the Lacuna finds it, one hero takes back what they sold to a god.', other: 'Does nothing in the ruins, but a god will pay well for it.' },
  E: { name: 'Keld’s Cold Lens', art: 'card-cold-lens', match: 'Every night, it shows the Prism what waits in 3 places near the city.', other: 'Shows anyone else 1 place each night.' },
  K: { name: 'Holst’s Master Key', art: 'card-master-key', match: 'While the Warden holds it, the whole crew can use all three shortcuts.', other: 'Whoever holds it can use all three shortcuts.' },
  B: { name: 'Orlo’s Six-Sided Bone', art: 'card-six-sided-bone', match: 'The Gambit’s first 1 each night counts as a 6.', other: 'It does the same for anyone else, but they owe 1 more.' },
  T: { name: 'Rell’s Split Tally', art: 'card-brass-tally', match: 'Every morning, it pays 1 debt for somebody in the crew.', other: 'It only pays if its holder comes home with 3 gems or more.' },
  W: { name: 'Senn’s Stopped Watch', art: 'card-stopped-watch', match: 'Each night, the Lull’s first failed search and first failed fight are rolled again.', other: 'Only the first failed search is rolled again.' },
  C: { name: 'Varr’s Plumb-Crown', art: 'card-plumb-crown', match: 'Every relic the Heir carries works as if it was made for them. It also adds 1 to their first fight each night.', other: 'Adds 1 to anyone else’s first fight each night.' },
};
/** The enemies of Rings 1 and 2. In Ring 1, each has three pictures. `wakes` follows the hero's name, `falls` is what you see when it is beaten, and `here` is what it does, said in one line. */
export const FOES: Record<Foe, { name: string; art: string[]; line: string; wakes: (who: string) => string; falls: string; does: string; /** What it says when a hero listens instead of fighting. */ tells: string[] }> = {
  unnamed: { name: 'The Unnamed', art: ['enemy-1', 'enemy-1b', 'enemy-1c'], line: 'It holds out a hand. It wants you to say who it was.', wakes: who => `The Unnamed wakes up beside ${who}.`, falls: 'It falls.', does: 'It follows you, and hits you if it is beside you when the round ends.',
    tells: ['“I had a shop. My name was over the door.” You read it the name. It nods, and goes in.', '“I only went back for the dog.” It stops to listen. Somewhere, a dog barks. It goes.', '“Everyone calls me Neighbour. I had another name.” You ask. It remembers, and goes home.'] },
  guest: { name: 'The Hollow Guest', art: ['guest-1', 'guest-2', 'guest-3'], line: 'It was invited to dinner. Nobody else came.', wakes: who => `The Hollow Guest sits up beside ${who}. It never moves or hits. It takes your gems.`, falls: 'It folds its napkin, and goes.', does: 'It never moves or hits. Every round it takes 1 gem from somebody within 2 places. Beat it to get them back.',
    tells: ['“They’ll be here soon. I made enough for six.” You sit until the soup is cold. It thanks you, and goes to bed.', '“I only took things so somebody would come and ask for them.” You ask. It gives them back.', '“Is it still my birthday?” You tell it yes. It blows out a candle that isn’t there.'] },
  turned: { name: 'The Turned Away', art: ['turned-1', 'turned-2', 'turned-3'], line: 'It was sent away from the bread queue. It is too ashamed to turn round.', wakes: who => `The Turned Away is standing beside ${who}, facing the wall. Staying close costs actions.`, falls: 'It walks away, and doesn’t look back.', does: 'It never moves or hits. Heroes within 1 place have 1 less action next round.',
    tells: ['“I let my sister go in first. There wasn’t room for two.” You say she got home. It turns round at last.', '“I shouted at them. They were only hungry.” You say they forgave it. Its shoulders drop, and it goes.', '“Don’t look at me.” So you stand beside it, facing the wall. After a while, it isn’t there.'] },
  bearers: { name: 'The Procession', art: ['ward-bearers'], line: 'They carried people to the Ward all night. Now nobody can tell where one of them ends and the next begins.', wakes: who => `The Procession stops beside ${who}, and puts the empty stretcher down.`, falls: 'They put the stretcher down, and let go of each other.', does: 'It follows whoever is hurt the most. It hits for 1 health, and carries them 1 place farther out. Stand guard, and it can’t lift you.',
    tells: ['“We carried them here. We only wanted to help.” You say they did. They put the empty stretcher down, and go.', '“Which of us was the sick one?” You don’t know. They don’t mind. They go home together.', '“It’s so light tonight. Did we drop somebody?” You look under the blanket. Nobody is missing. They go.'] },
  nurse: { name: 'The Night Nurse', art: ['ward-nurse'], line: 'There were too many beds for two hands. So the darkness gave the nurse more.', wakes: who => `The Night Nurse turns round and looks at ${who}, with no face to look with. Stay healthy, or get away.`, falls: 'All the hands let go, one by one.', does: 'It never moves or hits. Heroes within 2 places who have lost health have 1 less action next round. It ignores healthy ones.',
    tells: ['“Hush, people are sleeping.” So you whisper. The nurse nods, and tiptoes away.', '“I only sat down for a minute.” You say it was a long shift. Six hands take off one apron.', '“Has everybody been fed?” You say yes, everybody. The lamp goes down, and the nurse goes home.'] },
  roller: { name: 'The Bandage Roller', art: ['ward-roller'], line: 'It wrapped everyone who came in. Then it wrapped itself. There is nobody in there now.', wakes: who => `The Bandage Roller holds out an end to ${who}. It thinks you’re hurt.`, falls: 'The bandages fall in a heap. There was nobody inside.', does: 'It follows you. First it wraps you up, and you walk 1 place for an action. If it reaches you again, it hits for 2 health. Get free for 1 action, or let a friend beside you do it for free.',
    tells: ['“Hold still. This won’t hurt.” You hold still. It ties a small, neat bow, and leaves you alone.', '“Who did this to you?” You say nobody did. It rolls itself up, and goes.', '“I can’t find where it starts.” You find the end for it. It takes a long time, and then it’s free.'] },
  ruler: { name: 'The Empty Ruler', art: ['archive-ruler'], line: 'A towering, hollow stone-and-cloth robe split down the front into black, a broken stone ring where its head should be, and one pale hand resting on an empty badge.', wakes: who => `The Empty Ruler glides upright beside ${who}. Your first power goes quiet in its shadow.`, falls: 'The empty robe folds softly down onto the stone.', does: 'It follows you, and hits for 2 health. Heroes on its place or beside it cannot use their first hero power (second power, relics and teamwork still work).',
    tells: ['“Who signed this?” You say nobody has to any more. Its pale hand lets go of the badge.', '“Order must be kept.” You say the ink is dry and everyone is home. The broken ring stops turning.', '“Stand straight.” You tell it you are already standing beside it. It bows, and steps aside.'] },
  bookmark: { name: 'The Bookmark', art: ['archive-bookmark'], line: 'A hunched rib-cage of stitched leather spines trailing an impossibly long pale silk ribbon, with a frayed wool cuff and a quiet voice counting pages.', wakes: who => `The Bookmark settles beside ${who}, pale ribbon trailing across the floor.`, falls: 'The silk ribbon loosens, and the empty spines close with a sigh.', does: 'It never moves or hits. The first hero who ends a round beside it is tagged by its ribbon and pulled 1 place closer each round. Snap it by moving 4 places away, burning 1 gem, beating it, listening, or visiting the Book-Binder.',
    tells: ['“Don’t lose my place.” You promise you remember the page. It tucks the ribbon in, and goes.', '“Chapter four, line twelve…” You tell it the story is over. It folds flat between two stones.', '“Is anybody still reading?” You say you are. It lets go of the thread, and rests.'] },
  redacted: { name: 'The Redacted', art: ['archive-redacted'], line: 'A wing-shouldered swarm of torn blank pages and ink-blots with too many folded joints, a blank slip for a face, and a buttoned clerk’s coat off one shoulder.', wakes: who => `The Redacted unfolds beside ${who}, copying the shape of your last step.`, falls: 'The pages settle like quiet snow on the cobbles.', does: 'At round’s end, it copies the last basic action of the nearest hero within 2 places: walk → chases 2; search → fades its spot; fight → hits beside it for 2; anything else → does nothing harmful.',
    tells: ['“Cross this line out.” You hand it a clean blank sheet instead. It folds itself neat, and leaves.', '“What was written here?” You say somebody loved the city. It lowers its wings, and goes.', '“Copy me.” You sit down and breathe quietly. It sits down too, and turns to dust.'] },
};
export const FOE = [null,
  { name: 'The Unnamed', art: 'enemy-1', line: 'It holds out a hand. It wants you to say who it was.' },
  { name: 'The Procession', art: 'enemy-2', line: 'Five people who forgot where one ends and the next begins.' },
  { name: 'The Empty Ruler', art: 'enemy-3', line: 'The robe still stands. Nobody remembers who wore it.' }] as const;

/** The five places on each ring that the first maps already had. */
export const PLACES: { name: string; look: string }[][] = [[],
  [{ name: 'The Leaning Bell', look: 'It rings whenever the dark comes back. Nobody rings it.' },
   { name: 'Fountain Square', look: 'The statues fell facing the same way: towards the stairs.' },
   { name: 'The Empty Houses', look: 'Every table is laid for dinner.' },
   { name: 'The Broken Bridge', look: 'Something under the arch is still holding on.' },
   { name: 'The Wish Well', look: 'People threw in more than coins.' }],
  [{ name: 'The Open Hand', look: 'The rest of the statue has never been found.' },
   { name: 'The Silent Library', look: 'The books are blank now. They were not blank before.' },
   { name: 'The Empty Throne', look: 'The seat is still warm.' },
   { name: 'The Stranded Ship', look: 'It sailed into a city and stopped.' },
   { name: 'The Black Garden', look: 'The trees turned to stone while reaching up.' }],
  [{ name: 'The Sleeping Face', look: 'The eyes were open last time.' },
   { name: 'The Rib Shrine', look: 'Someone still sweeps the floor.' },
   { name: 'The Burning Crack', look: 'It glows like something looking up.' },
   { name: 'The Door to Nothing', look: 'It is locked from the other side.' },
   { name: 'The Waiting Chairs', look: 'All of them face the dark.' }]];
export const NOTHING = ['Nothing but dust.', 'Someone was here first.', 'Only cold stone.', 'A glow, then nothing. Just a reflection.'];
export const TIPS = ['An enemy you leave alone hits you when the round ends.', 'Every gem can feed the sun or pay a god. It can’t do both.', 'Past the sun’s light, every round burns a gem.', 'Feed the sun well, and tomorrow the dark can’t take the nearest rings.', 'A fallen hero isn’t lost yet. Someone can carry them home.', 'The dark is more likely to come in every round.', 'The third ring never runs out of gems. That should worry you.'];
