# The Godmarket: the rules

*Rules v4, 26 December 2026. This is the one game, under "Single player" on the main menu: three nights, for one to three heroes. Rings 2 and 3 still use their older, smaller maps.*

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

The first night starts with a **dimming** sun. It asks for **7 gems**, and 1 more every night. A stronger, **blazing** sun that lights four rings is planned, once there are rings far enough out to hold the gems for it.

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
| Special | Enemies wake 1 less often | Help each other | Help each other |

The numbers are set in `src/engine/board.ts`.

## What one action does

- **Walk** up to 2 places. You can't walk past an awake enemy. Carrying a fallen friend, you walk 1.
- **Search.** Roll a die:

| Place | Wakes an enemy | Finds gems |
|---|---|---|
| Quiet | Never | 3 or more |
| Plain | 1 or 2 | 4 or more |
| Risky | 1 to 3 | 4 or more, and 1 more gem |

  You find as many gems as the ring's number. On Ring 3, a 6 finds a relic.
- **Fight.** You need 3, 4 or 5, by ring. Each friend beside you adds 1. A miss costs 1, 2 or 3 health.
- **Rest**, once, at the few places that allow it. It heals 2.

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

Each god sells their usual gift on the first night, then the other two in either order. A gift lasts one night. The price is for good.

| God | First night | Later nights |
|---|---|---|
| **Vessa** | Add 2 to every fight roll | Carry 3 more gems, and every find is 1 bigger · Every win pays 2 more gems and heals 1 |
| **Ansel** | The first 2 hits do nothing | The first time you fall, you stand up at full health · Heroes in your ring burn no gems for light, and you wake fewer enemies |
| **Ilien** | If the dark takes you, you wake in the Market | Once a round, a search that finds nothing good is rolled again · 1 more action every round |

The price is a year (1 less health), every memory of a crewmate, or, for a hero alone, one of their own powers. That last one can only be sold once.

## Fairness

A careful computer player, 60 games for each crew. A person will win less often.

| Crew | Everything saved, no gifts | Everything saved, a year sold for a gift every night | City survives |
|---|---|---|---|
| One hero | 62 to 72% | 68 to 75% | 88 to 98% |
| Two heroes | 62 to 75% | 43 to 50% | 90 to 95% |
| Three heroes | 72% | 50% | 97 to 98% |

Every omen brings home about the same number of gems, so none is a bad draw.

**Known weakness:** in a crew, the computer player wins less when every hero sells a year every night. Either it uses the gifts badly, or they cost a crew too much. This belongs with the teamwork work on [the checklist](../checklist.md).

Check again with `node tools/playtest/board-odds.ts`.
