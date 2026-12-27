# The graphics plan

*27 December 2026. **You said yes to B, the carved stage. Step 1 is built and waits for you to judge it:** [open the corner](https://godmarket.pages.dev/corner/). Nothing else here is built.*

## In short

**Turn each ring from one flat painting into a carved stage with real depth.** Every building becomes its own painted piece, standing up on the ground like a scene in a pop-up book. The camera moves through it. Heroes walk between the buildings as whole figures, and enemies move.

It keeps our hand-carved look, and it should still run on a phone. I'd build **one small corner of Ring 1 first**, so you can judge it before we do the rest.

## What's wrong today

![Today's Ring 1, and Gemini's moving test](graphics-now.jpg)

*Left: the game today. Right: Gemini's moving test.*

| Today | Why it feels flat |
|---|---|
| **Ring 1 is one painting** | Lamps flicker and the dark moves, but no building is ever nearer than another |
| **It was painted small,** then stretched | 1680 dots wide, stretched to 2800. It goes soft when you zoom in, most of all on a TV |
| **Heroes are badges** | You see a small portrait slide along a road, not a person walking |
| **Enemies are one picture each** | They breathe and fall apart, but can't lift an arm |

## What Gemini's test taught us

It cut the finished Ring 1 painting into six layers, and the Ravener into ten parts.

- **Good:** the Ravener moving is a big step up, and it kept the carved look. It ran at 60 pictures a second on this computer, dropping to 44 during an attack.
- **Not enough:** the layers can only slide 16 dots before gaps show. You can hardly see it.
- **Not known:** nobody has tried it on a real phone.

**So cutting up the old painting won't get us there.** The pieces have to be painted separately from the start. That changes what I suggested before.

## The ways we could go

| | What you'd see | The catch |
|---|---|---|
| **A. Slice today's paintings** | A little depth, more light and fog | Cheapest, but you'd hardly notice |
| **B. A carved stage** *(my pick)* | Real depth, a moving camera, people walking behind buildings, sharp close-ups | New paintings for every place. The camera can lean and fly, but not turn all the way round, because the pieces are flat |
| **C. Full 3D** | Turn the camera anywhere, like a PS5 game | Every building and hero modelled again. The hardest to keep hand-carved, and the heaviest for phones |

*Don't Starve* and *Paper Mario* put flat drawn pieces in a world with depth, like B. It looks like a choice, not a shortcut, and it suits a game about carved wood blocks.

**B doesn't close the door on C.** Big simple things, such as the walls and the gate, can be real 3D shapes inside the stage from the start.

## How it would work

1. **The ground** is painted on its own, with roads and dry canals but no buildings.
2. **Each building** is painted alone, large, on black. I cut it out and stand it in its place. That fixes the softness too.
3. **The walls and the gate** are real shapes with carved stone on them, so the gate can truly swing open.
4. **Light is real.** Each hero carries a lamp. Buildings catch it on one side and throw long shadows. Fog drifts between them. When the dark comes in, it pours down the streets.
5. **The camera** glides after whoever is moving, leans in when you search, and drops to street level for a fight.
6. **Heroes and enemies** are painted in parts, with joints. They stand, walk, search, attack, get hurt and fall.
7. **The rules, buttons and saved games don't change.** Only what you see behind them.

**Tools:** three.js for the stage, which is free, even in a game you sell. I'd write the character movement myself, as Gemini did, so there's nothing to buy. The paintings come from your Gemini Pro account, as before.

## The order

| Step | What you get | Then |
|---|---|---|
| **1. One corner of Ring 1** | The gate to the city, the Long Table and the Bakery. The Ravener walks between them, wakes a Hollow Guest and fights it. On its own page, not in the live game | **You judge it** on your computer, phone and TV |
| **2. All of Ring 1** | All 27 places, the walls, the dark coming in, and the gate opening | You play it, then it goes live |
| **3. The nine heroes** | Each one walks and fights in their own way | Live as each is finished |
| **4. Enemies and the boss** | Ring 1's enemies move. The queue shuffles forward. Then the ones you pick from Antigravity's list | Live as each is finished |
| **5. The Market and the gods** | Shrines you walk up to, and gods who breathe and turn to look at you | Live when finished |

Rings 2 and up are then made this way from the start, so nothing is painted twice.

## How we'll know step 1 worked

- You can see the difference at once, without being told what changed.
- It still looks carved by hand.
- It stays smooth on your phone: 30 pictures a second or better, and it doesn't get hot.
- Buttons are as easy to read and press as they are today.
- If it fails any of these, we stop and try another way. We'd have lost one corner, not a whole ring.

## What could go wrong

| Risk | What I'd do |
|---|---|
| Buildings painted separately don't match | Paint several on one sheet, from the same angle, with today's map attached as the guide |
| Too heavy for older phones | Fewer lights and less fog on the Low setting. Today's flat map stays as a backup |
| Flat pieces look thin from the side | Limit how far the camera turns |
| A bigger download | Load each ring only when you reach it |
| It takes many paintings | Step 1 needs only a few sheets. We decide on the rest after seeing it |

## Step 1: what was built

It's a page of its own, at `/corner/`. The game never links to it, and it saves nothing.

- **The place:** a real stone wall with a gate that opens, the city and the sun behind it, the Long Table, the Bakery, and the street between them. The page opens like a pop-up book.
- **The Ravener** is a paper puppet with 12 jointed pieces. He walks, runs, searches and swings his hook, and the light in his chest falls on whatever is near.
- **The Hollow Guest** sits up beside him, holds out its hand and takes a gem every round. It has the same words as in the game, 2 health, and takes a 4 or more to hit.
- **The first three rolls are always 5, 2 and 6,** so everyone sees a hit, a miss and a win. After that they're random.
- **The dark** pours over the ground, and he runs for the gate.
- **Buttons, letters, dice, sounds and controls** are the game's own. It works with touch, mouse, arrow keys, a TV remote and a controller.
- **Watch it play** plays it for you. **Picture** changes how much detail it draws. On auto, it drops a level by itself if it isn't smooth.

| Checked on this computer | Pictures a second |
|---|---|
| Laptop size, best picture | about 55 |
| TV size, best picture | about 55 |
| Phone size, with the computer's processor slowed to a quarter | about 45 to 50 |

A real phone and a real TV still have to try it. Only they can show whether it gets hot.

The code is in `prototypes/carved-stage/`, the paintings in `art/source/full/stage/`, and `tools/art-prep/carved_stage.py` cuts them out. It's built separately from the game, so the game's own files are the same as before.

## What I need from you

**Try the corner on your computer, phone and TV, and say yes or no.** Yes means I build all of Ring 1 this way.
