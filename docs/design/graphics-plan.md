# The graphics plan

*Built, and in the game. The test pages it speaks of were removed on 30 December 2026.*

*27 December 2026. **You said yes to B, the carved stage. You liked how the first corner looked, but it stopped being a board game. Then you approved the board of all of Ring 1.** Now built, on test pages: [Ring 1](https://godmarket.pages.dev/corner/) and [the Market](https://godmarket.pages.dev/corner/market.html). The heroes, gods and enemies come next.*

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

It's a page of its own, now at `/corner/street.html`. The game never links to it, and it saves nothing.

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

The code is in `src/stage/carved/`, the paintings in `art/source/full/stage/`, and `tools/art-prep/carved_stage.py` cuts them out. It's built separately from the game, so the game's own files are the same as before.

## Step 1b: the rough board

**Why:** in the corner you could only see the street and walk to the next place. A board game needs the whole map in front of you, and the choice to go anywhere on it.

It's at `/corner/`. It saves nothing, and the game doesn't link to it.

- **The whole of Ring 1 at once,** seen from above at a slant: 27 places, every road, the dry canals, both walls, the city and the sun. The places and roads come from the game's own map.
- **Press any place, near or far.** The way there is drawn on the ground, with what it costs in actions. If it's too far for this round, he walks part of the way.
- **The Ravener walks there himself.** There is no card holder.
- **Zoom in and it stays sharp,** because these are real pieces and not one big picture. Wheel, pinch, buttons, keys and remote all work.
- **Short scenes:** the view comes down to the street for a search or a fight, then goes back up. **Scenes: off** keeps you on the board.
- **The dark closes in on the whole ring,** round by round, and covers places as it comes.

**What is rough:** only a few buildings are painted. The rest are simple shapes made from the stone, wood and roofs we already had. The city is three rows of one painting. Only the Ravener and the Hollow Guest are there. The rounds are a short, simple version of the game's rules, so the balance means nothing yet.

| Checked on this computer | Pictures a second |
|---|---|
| Laptop and TV size, best picture | about 60 |
| Phone size, with the computer's processor slowed to a quarter | about 40 on the whole board, 60 up close |

It was played to the end on 11 screen sizes. On some he got home, and on others the dark took him. Every place could be tapped. A real phone and a real TV still have to try it.

**Both boards are in the main game since 27 December.** `src/stage/carved/deep.ts` joins them to the game’s stage. The code is in `src/stage/carved/`: `board-world.ts` (the board), `board-main.ts` (the rounds and controls), `pieces.ts` (the 27 stand-ins), `guest.ts` and `board.css`.

## Step 2: Ring 1, refined and painted

*27 December. The same test page: https://godmarket.pages.dev/corner/*

- **Space:** the places stand much farther apart, on about three times the land. Crowded ones are pushed away from each other, and the roads and canals bend with them.
- **Roads:** they curve now, with cart ruts and pebbles. The main road from the city gate is twice as wide. Lamps stand beside the roads, never on them.
- **Walking:** the camera comes down and travels with him, looking a little ahead. The words say where he's going and what he's passing. Long walks are a bit faster, and a Hurry button makes them much faster.
- **Buildings:** all 27 are painted. They stand on a soft dark patch, so they don't float.
- **Countryside:** the nearer the sun, the greener the land. Out by the wall most trees are dead. Willows only grow beside the canals. Trees never cover a place's sign or the front of its building.
- **Speed:** 17 to 21 milliseconds a picture on every screen tried, even with the whole board showing.
- **Known weak spot:** on the smallest phone with large text, some words run off the edge. That waits for the full phone redesign, which is the very last job.

To paint and cut more: put a sheet in `art/source/full/stage/`, then run `python tools/art-prep/carved_stage.py places` or `country`. The list of which painting stands where is in `src/stage/carved/builds.ts`.

## Step 3: the Market

*27 December. https://godmarket.pages.dev/corner/market.html*

- **One round city inside the walls:** nine temples in a ring, the sun over its castle in the middle, the guild hall, home, stalls, lamps on strings, houses and a crowd that walks about.
- **Every god has a temple, not a box.** Each keeps the god's own sign: a mouth, a hand, a mirror, a bolted door.
- **You can go up to every temple, open or shut.** An open one glows in its god's colour. A shut one is darker and says that different gods open each night. "Next night" lights three others.
- **The words come from the game.** Nothing is bought or saved here, because this is only the look.
- **The two boards are joined:** the city gate leads to the Market in the first round, and the Market's gate leads back.
- **Checked** on nine screen sizes: every sign can be pressed, and no words or buttons cover each other.
- **Still to paint:** the temples of debts and of the stopped hour, and the goods in the streets.

The code is in `market-world.ts` (the city) and `market-main.ts` (the visits). To cut a new sheet: `python tools/art-prep/carved_stage.py market:<sheet>`.

## What I need from you

**Walk round the Market on your computer, phone and TV. Do the temples feel right?** Heroes, gods and enemies come next.
