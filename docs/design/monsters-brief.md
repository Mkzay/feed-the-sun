# Your job: monsters for Rings 1 to 6, and a better campaign

*27 December 2026. For Antigravity. Read all of this before you design anything.*

The game is called **Feed the Sun**. You have two jobs:

1. **Design the monsters** the heroes meet in Rings 1 to 6.
2. **Study other board games,** and find ways to make each ring more fun, with more to do.

Claude is working on the game's graphics at the same time. You design, write and paint. **You don't change the game's code.** The person picks what they like, then Claude builds it.

## The order, and where to stop

| Step | What you make | Then |
|---|---|---|
| **1. Research** | `antigravity/monsters/research.md` | Carry on |
| **2. Ideas in words** | Every monster for all six rings, and the campaign ideas. No finished paintings yet, only one rough picture for each ring to show its mood | **Stop. The person picks** |
| **3. Paintings** | The monsters they picked, one ring at a time, starting with Ring 1 | **Stop after each ring** |

Stopping after step 2 matters most. Nobody should paint 28 monsters that get thrown away.

---

## 1. The world

- The sun went out one morning while people were buying bread. The dark came in slowly after it.
- **Anyone the dark covers is gone. Sometimes a thing walks back out wearing their face.** That is where monsters come from.
- One city is still lit, by a sun its people built. It eats gemstones. Heroes go out at night to find gems, feed the sun and pay their debts.
- Around the city are ten rings, one outside the next, each with a wall. They used to be neighbourhoods. The heroes are searching the homes of people they knew.
- Outside the light is a **sea of darkness**. Some nights it draws back, and the heroes go out.
- Nine gods sell help at a night market, **the Godmarket**. They take memories, names and years of life, never money. That is a place in the game. It is no longer the game's name.

**Words to use:** Ring 1, outward, farther out, the dark, the sea of darkness.

**Words never to use:** terrace, deeper, underground, flood, wave, tide, drowned. **The sea is not water.** No boats at sea, no barnacles, no fish, no wet clothes.

### When two files disagree

Some older files were written before these decisions. This order wins:

1. This file
2. `docs/rules/big-board.md` (how the game plays today) and `docs/design/opening-script.md`
3. `docs/art/art-bible.md` for the look
4. `private/story/gemini-brainstorm-story.md` and `private/story/brainstorm.md` (not on GitHub). They hold good ideas, but still talk about water, drowning and terraces. Turn those into darkness. Don't edit either file

### Secrets a monster must never give away

The full story is in `private/story/gemini-brainstorm-story.md`, which isn’t on GitHub. Read it, so your monsters fit it. But no name, line, picture, picture prompt or file name may reveal or hint at:

- why the dark draws back on some nights
- what the gems really are
- who the gods were before, or how they became gods
- how far the sun can ever shine
- what happened to some of the people in it
- how the story ends

If a monster only works because of a secret, put it under "Later" in your report. Don't put it in the monster's own words.

---

## 2. What makes a monster ours

**Sad first, frightening second, and never bloody.** Each one was a person, a family, a job or a habit. Ask three things:

1. **Who were they?** Something ordinary that anyone understands in one line.
2. **What are they still trying to do?** They don't hunt because they are evil. They are stuck.
3. **What does that do to the players?** The rule must come from the story. A dinner guest nobody joined takes your gems because it wants company.

If you could swap the rule onto another monster without anyone noticing, it isn't finished.

**The mood,** in this order: the Cthulhu mythos most of all (too big, too old, not quite possible to look at), then *Lord of the Mysteries*, *Shadow Slave* and Tibetan spirits. **Take the feeling only.** No names, creatures, terms, symbols, outfits or powers from them, or from Dungeons & Dragons. Never copy a real religion's figures or sacred objects.

**Not allowed:** zombies, skeletons, vampires, werewolves, demons with horns, dragons, goblins, tentacle monsters, evil clowns, spiders made bigger. No blood, wounds, torture, or hurt children.

### The ones we already have

Don't repeat these. They show the level to reach.

| Monster | Who they were | What it does | Picture in `public/art/` |
|---|---|---|---|
| **The Unnamed** *(Ring 1)* | Someone whose name was sold | Follows you, and hits you if it is beside you when the round ends | `enemy-1`, `enemy-1b`, `enemy-1c` |
| **The Hollow Guest** *(Ring 1)* | Invited to dinner. Nobody else came | Never moves. Takes 1 gem a round from the richest hero within 2 places. Beat it to get them back | `guest-1` to `-3` |
| **The Turned Away** *(Ring 1)* | Sent away from the bread queue, too ashamed to turn round | Never moves. Heroes within 1 place have 1 less action next round | `turned-1` to `-3` |
| **The Last in Line** *(Ring 1's boss)* | The bread queue from the morning the sun went out. It is still waiting | Each hit sends one person home, and you see the queue get shorter. Then somebody steps out of it. Then it asks you for food | `boss-1`, `boss-1-1` to `-3` |
| **The Procession** *(Ring 2, old version)* | Five people who forgot where one ends and the next begins | Same as the Unnamed today. Needs its own rule | `enemy-2` |
| **The Empty Ruler** *(Ring 3, old version)* | A robe still standing with nobody inside | Same as the Unnamed today. Needs its own rule | `enemy-3` |

---

## 3. The six rings

"Rank 1 to 6" in the person's words means **Ring 1 to Ring 6**. Hero ranks are something else: they count down from 9.

Each ring belongs to a god, and its monsters show that god's idea gone wrong. **Don't put the god in the monster.**

| Ring | Its idea | What it used to be | What is special about it | An early idea, yours to keep or beat |
|---|---|---|---|---|
| **1. The Bread Harbour** | Hunger | Bakeries, docks, a fish market, a theatre, a school, houses laid for dinner. 27 places | The gentle start. Lit unless the sun is almost out | Has three monsters and a boss already |
| **2. The Pale Ward** | Mercy | Hospitals, sickrooms, stone gardens | Dark unless the sun is bright. Resting heals more, but stay too long and you fall asleep | The Procession, gently carrying hurt heroes towards the dark. Boss: *the Visiting Hour*, who came to sit with someone sick and never left |
| **3. The Blank Archives** | Memory | Libraries, print houses, rows of empty chairs | Places you aren't watching change | The Empty Ruler, and *the Redacted*, a figure of torn pages that copies the nearest hero |
| **4. The Outer Shipyards** | Venture, or daring | Dry docks, hanging bridges, signal towers | Broken bridges you must jump. Risky places pay double | A crew tied to one anchor chain, dragging heroes towards the dark. **It needs a new name:** its old one had "drowned" in it |
| **5. The Glassworks** | Truth | Glass furnaces, mirror courts, roofless star towers | Harsh light that shows hidden things, and shows you to them | *The Split Reflection*, a glass twin that does what you do |
| **6. The Toll Streets** | Promises and debt | Counting houses, wax-sealed bridges, guild towers | Bridges charge a toll. Leaving a friend behind costs you | *The Bailiff*, who ignores anyone who owes nothing, and follows whoever owes most |

**Each ring must feel different to play,** not just harder. If you covered the names, a player should still know which ring they are in from what the monsters make them do.

Rings 2 and 3 are small and old today, and will be made again. Rings 4 to 6 don't exist yet. So you may suggest places for their maps.

### How many to design

| | Ordinary monsters | Boss | Rare and huge |
|---|---|---|---|
| **Ring 1** | 2 new ones | None. It has one | 1 |
| **Rings 2 to 6, each** | 3 | 1 | 1 |

**Rare and huge** means something you can't fight, only see coming and avoid. It turns up perhaps once in a whole chapter. The person asked for these.

In every ring, the ordinary monsters should ask **different questions**: one about moving, one about what you carry, one about staying together, for example.

---

## 4. How the game plays

Read `docs/rules/big-board.md` for all of it. This is what you need for monsters.

- **One to three heroes alone, or up to nine friends** with one hero each. There are nine heroes, each with two powers. A monster must be fair to one hero, three and nine.
- **A night** is a trip out. **A chapter** is one ring, usually 3 to 5 nights or more. It ends when its gate opens.
- **Each round** a hero has 2 to 4 actions: walk up to 2 places, search, fight, rest, or help a friend. With friends, whoever holds the lantern acts.
- **Searching is a die roll.** Low numbers wake a monster, high numbers find gems. Every place says beforehand which monster it might wake.
- **Fighting is one roll of a six-sided die.** You need 3 or more in Ring 1, 4 in Ring 2 and 5 in Ring 3, and 1 more in a crew. Each friend beside you adds 2. **One win beats an ordinary monster.** A loss costs health.
- **Only one monster is awake in an area.** Noise close to an awake one brings that one over.
- **When a round ends,** every awake monster does its thing. The game always warns you first, in one line.
- **You can always choose something other than fighting:** walk away, spend 2 actions to listen to it and let it go in peace, or use a power.
- **A boss** needs several hits in one night, and changes as it loses them. It waits by the gate and never leaves it, so players choose when to go.
- **The dark** comes in later in the night, and takes the outermost ring first.

### What a monster can do

| Works in the game today | Would need new code, which is fine if it's worth it |
|---|---|
| Follow a hero | Copy a hero's last action |
| Stand still and affect heroes within 1 or 2 places | Move only when nobody looks at it, or only when a hero acts |
| Take gems, and give them back when beaten | Swap two heroes, or carry one away |
| Take away an action next round | Close a road or a place |
| Hurt a hero, push them back a place | Want something: a gem, a memory, a promise |
| Wake on certain places only | Change the place it stands on |
| Say something when a hero listens | Join with another monster, or split in two |

### Rules for a good monster

1. **One rule each,** which a tired person understands in one short sentence.
2. **It gives a choice with no perfect answer.** "Is it worth going back for my gems?"
3. **You see it coming.** No surprise that takes a hero without a warning.
4. **There is always a second way out** besides fighting.
5. **It never takes a whole turn away,** never removes a player, and never makes friends sit and watch.
6. **Nothing to write down or remember.** The game can show it on the board.
7. **It works on a small phone:** its card has a name, one line of story and one line of rules.
8. **The nine heroes' powers still work on it.** If one can't, say why.
9. **Don't make it harder with bigger numbers.** Say easy, medium or hard. Claude tests and sets the numbers.

**For bosses:** give it a goal, at least two changes as it loses, and something every hero can do besides rolling to hit. This is our weakest spot: today a crew of three rolls the same fight up to 26 times, and nine friends up to 82.

---

## 5. How it looks

Read `docs/art/art-bible.md`, then Art tests 14, 18 and 19 in `docs/art/prompts.md`, which hold the prompts that made today's monsters. Attach `art/source/full/enemies.png`, `guests.png` and `turned-away.png` as the style.

- **A rough hand-carved woodcut,** with chunky gouge marks and heavy black shadows. No smooth shading, gradients, 3D look or clean digital lines.
- **Three flat inks: black, bone white and deep sea-green.** One small amber glow is allowed, only for a gem or stolen light. No brown, wood colour, brass, grey metal, or natural skin colour.
- **About half the picture is solid black.** The figure comes out of the dark.
- **You can tell it from its shadow alone.** Make every outline different.
- **Faces** are worn smooth, hidden, turned away or missing. Not snarling.
- **Hems and feet melt into long thin fingers of darkness.**
- Avoid Egypt, Rome, kimonos, gothic castles, top hats, and arms stretched out like a crucifix. Never put chains or a sewn mouth on a dark-skinned person.

**Words that worked.** Start with this, then describe one monster:

> Create an image in exactly the same style as the attached pictures: a rough hand-carved woodcut with visible gouge marks, heavy black shadows and flat inks. Wide 16:9, with THREE SEPARATE figures side by side, well apart, with plain solid black between them, all the same height and each one whole from head to toe. All three are the same kind of creature: …

> End with: Sad, silent and eerie, not gory, no blood, no teeth. Only black, bone white and deep sea-green, no brown, no grey metal. No room, no background, no text, no letters, no numbers, no border, no frame.

**So they can move later.** Claude plans to make monsters breathe, walk and fall apart. So, unless the design needs something else:

- the whole body is in the picture, with nothing cut off
- arms, head and anything it holds are clear of the body, not folded across it
- plain solid black behind, with space all round
- an ordinary monster needs **three** different figures. A boss needs one picture for **each stage**, in the same pose and place

**Never put the game's name or a secret in a picture prompt.** Never let the picture tool draw words.

---

## 6. The research job

**The question:** how do we give players more to do in each ring, so a night is full of choices and stories, and night 5 is as fun as night 1?

### What players can do today

Search 27 places for gems and clues, hunt for a hidden key, fight three kinds of monster, listen to them, dig for more, burn gems for strength, do small jobs (light the lighthouse, bring belongings home, lead somebody home, follow a trail, choose who to help), find a relic, meet one of three people a night, open shortcuts, avoid ambushes and traps, help friends in six ways, keep secrets from friends, buy from gods, change heroes, and share out the gems in the morning.

### Where we think it's weak

- The boss fight is the same roll again and again.
- Search is the answer to most turns.
- With many friends, you wait for your turn with little to do.
- Later nights in a ring can feel like earlier ones.
- Rings 2 to 6 need their own things to do, not Ring 1's again.

### Games to look at

Start with these, and add your own: *Spirit Island*, *Arkham Horror: The Card Game*, *Mansions of Madness*, *Nemesis*, *Robinson Crusoe*, *Sleeping Gods*, *The 7th Continent*, *Gloomhaven*, *Pandemic Legacy*, *Kingdom Death: Monster*, *Dead of Winter*, *Betrayal at House on the Hill*, *Aeon's End*, *Tainted Grail*, *Descent: Legends of the Dark*. For video games with a board game heart: *For the King*, *Darkest Dungeon*, *Inscryption*, *Wildermyth*.

For each one, write: what players **do** in it that people love, what people complain about, and the one principle we could use. Read real reviews and designer talks, and **give the link for every claim**. If you couldn't check something, say so.

**Take principles, never content.** No names, card text, rules wording, art or characters from another game.

### What makes an idea good for us

- You can say it in one sentence, and learn it by doing it.
- It works for one player, and gets better with friends.
- It gives waiting friends something to do or decide.
- It fits this world. It isn't a puzzle game stuck on top.
- It works with a thumb on a phone, and from a sofa on a TV.
- It isn't needed to win, unless it replaces something.
- Players never have to keep notes.

### What to hand over

- **The best 3 activities for each ring,** and **the best 5 for the whole game,** in order.
- **2 ideas to make boss fights better** for one hero, three and nine.
- For each: what you do, why it's fun, which principle it uses and from where, how it works alone and with friends, what it shows on a phone, and whether it's small, medium or big to build.
- **What to remove** to make room. Every new thing makes the game harder to learn.

A few strong ideas beat a long list.

---

## 7. What to hand over for each monster

One file for each ring, `antigravity/monsters/ring-1.md` to `ring-6.md`. Use this for every monster:

| Part | What to write |
|---|---|
| **Name** | Plain words, like the Hollow Guest. Never two made-up words |
| **Who they were** | One sentence |
| **What it does** | One sentence, the way a player will read it |
| **The choice it gives you** | One question, in the player's head |
| **Ways out** | Fighting, and at least one other |
| **What it says** | Three short things a hero hears when they listen, each with an ending where it leaves in peace. See `tells` in `src/content/text.ts` for the style |
| **Where it wakes** | Three or more kinds of place in that ring |
| **Alone, three heroes, nine heroes** | What changes, if anything |
| **How it looks** | The outline first, then the details |
| **How it moves** | Standing still, moving, being beaten |
| **How it sounds** | One line |
| **Easy, medium or hard** | And whether it needs new code |
| **Its picture prompt** | Ready to use |

A boss also needs: each stage and what triggers it, what the crew can do besides hitting, and what happens when it's over. Beating one should feel like **relief**, not victory.

Then make **one page to look through everything,** `antigravity/monsters/index.html`: each ring, its rough mood picture, and a card for each monster. Plain words, and it must open by double-clicking it. The person will choose from this page.

Last, write `antigravity/reports/monsters.md`: what you made, your favourite in each ring and why, what looks weak, and what you couldn't check.

---

## 8. House rules

1. **Use your own copy.** Never work in the main `Godmarket` folder, where Claude is working:

   ```
   cd "../Godmarket-gemini"
   git status
   git switch -c gemini/monsters main
   ```

   If `git status` shows unsaved work, stop and tell the person first.
2. **You may only add files in** `antigravity/monsters/`, `antigravity/reports/monsters.md`, and, in step 3, new pictures in `art/source/full/monsters/`. Read everything else, change nothing else.
3. **Never push, and never merge into `main`.** Pushing `main` publishes the live game. Commit on your own branch.
4. **Commit as the person's own git identity.** Don't add any AI as an author or co-author.
5. **Never overwrite or delete an older picture.** Save full-size PNG files, with names such as `ring-2-visiting-hour-stage-1.png`.
6. **Don't spend money, create accounts, sign in anywhere new, or accept terms.** Stop and ask.
7. **Never print or save a password, token or key.**
8. **Leave ports 5178 and 5179 alone.** Claude uses them.
9. **Plain, short words** in everything the person or a player will read.
10. **Be honest.** Say what looks weak. If you copied an idea too closely, say that too, and change it.

## Before you say you're finished

- [ ] Every monster has one rule, and you can say it in one sentence
- [ ] No two monsters in all six rings ask the same question
- [ ] No water, drowning, terraces or "deeper" anywhere
- [ ] No secret given away, in words, prompts or file names
- [ ] Nothing that a fan would recognise from another game, book or religion
- [ ] Every claim about another game has a link
- [ ] The page opens by double-clicking, and shows every monster

---

## The prompt to paste into Antigravity

> Read `docs/design/monsters-brief.md` in this project from start to finish, then the files it names. You are designing the monsters for Rings 1 to 6 of my game, Feed the Sun, and studying other board games to give players more to do in each ring. Set up your own copy as part 8 says. Do step 1 and step 2 only: the research, every monster in words, one rough mood picture for each ring, the campaign ideas, and the page I can look through. Then stop and tell me in plain words what to open and what I need to choose. Don't paint the finished monsters until I've picked.
