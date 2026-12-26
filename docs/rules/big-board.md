# The Godmarket: the rules

*Rules v5, 26 December 2026. This is the one game, under "Single player" on the main menu: three nights, for one to three heroes. Rings 2 and 3 still use their older, smaller maps.*

**Goal:** after three nights, have **everyone home**, **a bright sun** and **every debt paid**. All three is a full win.

## The sun

Each morning you share out the gems. What the sun gets decides how far it shines **the next night**.

| Fed in the morning | The sun is | Rings it lights |
|---|---|---|
| All it asks for | Bright | 1 and 2 |
| Half or more | Dimming | 1 |
| Less than half | Guttering | None |
| Nothing | Out | The city falls, and the game ends |

A ring in the light:
- burns no gems for light
- can't be taken by the dark
- keeps its gate open for the next night

The first night starts with a **dimming** sun. It asks for **7 gems**, or 8 for a crew of three, and 1 more every night. A stronger, **blazing** sun that lights four rings is planned, once there are rings far enough out to hold the gems for it.

## The Market

Every night starts here, and nothing hurries you. Drag and zoom the map, and point at a place to see what it is.

| Place | What it does |
|---|---|
| **The Open Mouth, the Soft Hand, the Empty Mask** | See tonight's gift, then go in to hear the price. Any hero can visit any god, in any order. Each god sells once, and each hero holds one gift |
| **The six closed shrines** | Six more gods are coming. You can look at their shrines, but nobody is trading yet |
| **The lodge** | Change your heroes, on the first night only |
| **Home** | Back to the main menu. The game is saved |
| **The sun** | How many gems it needs tonight |
| **The gate** | Set out for Ring 1. You can go without any gift |

## The rings

Each ring is its own full-screen map. The sea of darkness is outside them all. It takes the outermost ring first, and stops where the sun's light begins.

| | Ring 1 | Ring 2 | Ring 3 |
|---|---|---|---|
| Name | The Bread Harbour | The Pale Ward | The Blank Archives |
| Places | 27 | 5 | 5 |

Quiet places never wake an enemy. Risky places pay 1 more gem and wake more. Both move every night.

## Tasks, gates and danger

- Each ring sets **three tasks**, different each night: light the great lamp, find the gate key, beat enemies, or search four places.
- **Two tasks open the gate** to the next ring. **All three** give everyone +1 in fights for the night.
- At an open gate, the game works out your real chances and says **ready**, **dangerous** or **deadly**. Staying is always the first choice, and going is always allowed.

## How many heroes

| | One | Two | Three |
|---|---|---|---|
| Actions each round, per hero | 4 | 3 | 2 |
| Gems a hero can carry | 11 | 8 | 7 |
| Gems in Ring 1 | 7 | 8 | 10 |
| Gems in Ring 2 | 6 | 7 | 8 |
| Gems in Ring 3 | No limit | No limit | No limit |
| Gems for a bright sun, first night | 7 | 7 | 8 |
| Roll needed to win a fight, by ring | 3, 4, 5 | 4, 5, 6 | 4, 5, 6 |
| Special | Enemies wake 1 less often | Teamwork | Teamwork |

The numbers are set in `src/engine/board.ts`.

## What one action does

- **Walk** up to 2 places. You can't walk past an awake enemy. Carrying a fallen friend, you walk 1. Heroes always take the way that costs the fewest actions, and the shortest road for that price.
- **Search.** Roll a die:

| Place | Wakes an enemy | Finds gems |
|---|---|---|
| Quiet | Never | 3 or more |
| Plain | 1 or 2 | 4 or more |
| Risky | 1 to 3 | 4 or more, and 1 more gem |

  You find as many gems as the ring's number. On Ring 3, a 6 finds a relic.
  **A full bag never stops you.** You can still search, for tasks, relics or just to look. Any gems you find stay there for later.
- **Fight.** You need 3, 4 or 5, by ring, and 1 more in a crew. A miss costs 1, 2 or 3 health.
- **Rest**, once, at the few places that allow it. It heals 2.

## Working together

A crew faces tougher enemies than a lone hero: hard to beat alone, fair with a friend beside you.

| Move | Cost | What it does | Best at it |
|---|---|---|---|
| **Fight side by side** | Free | Each friend on your place adds 2 to your fight roll | |
| **Call it here** | 1 action | An awake enemy up to 3 places away comes to you, off a friend, and is **off balance** | **Lacuna:** up to 6 places away |
| **Off balance** | Free | After a call or a miss, the next friend to fight that enemy this round adds 1 | **Ravener:** adds 2 |
| **Stand guard** | 1 action | When the round ends, the enemy here hits you and nobody else, for 1 less. Walking away ends it | **Bearer:** 2 less |
| **Keep watch** | Free | With a friend here or on the next place, your search wakes an enemy 1 less often | |
| **Trade** | Free | On the same place, pass gems and relics. You can also empty a fallen friend's bag | |

**One enemy at a time.** If a search would wake an enemy within 3 places of one that is already awake, it is the same one, and it comes to you. This is also true for a lone hero.

Two heroes can't do any of this for each other once one has sold their memory of the other.

## When the round ends

1. An awake enemy beside a hero hits for 1, 2 or 3, by ring.
2. Enemies near a hero move up to 2 places towards them.
3. Each ring **beyond the sun's light** with heroes on it burns 1 gem they carry. With no gem, they lose 2 health.
4. The dark rolls a die and adds the round number. On 12 or more, it comes in and takes the outermost ring. Anyone there loses 2 health, drops everything and is swept back one ring. If the sun lights that ring, the light holds instead.
5. **The third time the dark comes in, the night is over.** Everyone standing in the light walks home with what they carry. A hero who fell in the light is found, with empty hands. A hero who fell beyond it is lost.

## The morning

- Each hero owes **2 more gems every night**.
- A hero who still owes anything loses 1 health for good. One who owes **4 or more** is taken by the gods.
- Kept for the next night: the sun, debts, sold years and memories, relics, and open gates inside the light. Health, gifts, tasks and the places in each ring start fresh.

- After a **bright** morning, one hero may take a step on their path (see below).

## Omens

The first night is always the same. On the second and third nights you wake up to an omen, never the same one twice. Its name stays in the corner of the screen, and pressing it shows what it does. **No omen can make a lit ring unsafe.**

| Omen | Gives | Takes |
|---|---|---|
| **The Patient Dark** | The dark needs 13 to come in, not 12 | The sun asks for 1 more gem |
| **The Restless Dead** | Every win pays 1 more gem | Plain places wake an enemy on 1 to 3 |
| **The Thick Dark** | Ring 1 holds 4 more gems | Beyond the sun, light costs 2 gems a round. Without enough, everyone there loses 2 health |
| **The Generous Dark** | Rings 1 and 2 hold 3 more gems each | Every win pays 1 gem less |
| **The Singing** | A 6 finds a relic on Ring 2, and a 5 or 6 on Ring 3 | Enemies move 3 places a round, not 2 |
| **The Jealous Gods** | Each hero owes 1 more tonight, not 2 | Gifts can't be paid for with a year, and the sun asks for 1 more gem |

## Steps on a path

After a bright morning, one hero may take a step. It is for good, each hero has two, and nobody has to take one.

| Hero | First step | Second step |
|---|---|---|
| **Ravener** | **Old Appetite:** Devour starts every night at 2, and can reach 4 | **Swallow the Wound:** the first 2 hits every night do nothing |
| **Bearer** | **Last Kindness:** once a night, for 1 action, lay an enemy to rest, here or on the next place. It counts as a win | **Wide Shoulders:** 2 more health |
| **Lacuna** | **Light Fingers:** Forget Me works 3 times a night, and takes the enemy's gems | **Borrowed Past:** adds 2 to every fight roll |

## Gifts

Each god sells their usual gift on the first night, then the other two in either order. A gift lasts one night.

| God | First night | Later nights |
|---|---|---|
| **Vessa** | Add 2 to every fight roll | Carry 3 more gems, and every find is 1 bigger · Every win pays 2 more gems and heals 1 |
| **Ansel** | The first 2 hits do nothing | The first time you fall, you stand up at full health · Heroes in your ring burn no gems for light, and you wake fewer enemies |
| **Ilien** | If the dark takes you, you wake in the Market | Once a round, a search that finds nothing good is rolled again · 1 more action every round |

The price is a year, every memory of a crewmate, or, for a hero alone, one of their own powers. That last one can only be sold once.

**A year** is 1 less health. In a crew, friends share the price, so it comes back in the morning. For a hero alone, or one whose friends have all been forgotten, it is for good.

## Fairness

A careful computer player, 80 to 150 games for each crew. A person will win less often. The number is how often everything is saved.

| Crew | Every hero for themself | Working together | Working together, with a year sold for a gift every night |
|---|---|---|---|
| One hero | 66 to 77% | | 76 to 83% |
| Ravener and Bearer | 54% | 65% | 75% |
| Ravener and Lacuna | 76% | 78% | 88% |
| Bearer and Lacuna | 60% | 79% | 63% |
| All three | 47% | 70% | 69% |

*Measured again on 26 December, after the new roads on Ring 1.*

Working together helps every crew. Before rules v5, buying gifts every night cost a crew 18 to 25 points. Now it is about even, except for the Bearer and the Lacuna.

**Known limits**
- The computer player rarely calls or guards with only two heroes. People should find better uses for both.
- The Ravener and the Lacuna are the easiest pair.

Check again with `node tools/playtest/board-odds.ts`. Put `APART=1` in front to see a crew that never helps each other.
