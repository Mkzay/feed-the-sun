# Handover: everything you need to work on Feed the Sun

*Written 30 December 2026, for any AI model or person who takes over: Gemini, ChatGPT, Claude or somebody new. Your job is **Ring 3**. This page tells you what the game is, how the person who owns it works, what has been built, how, and what to do next.*

*This page can be shared. The story's secrets are not in it: see [part 5](#5-the-world-and-what-is-secret).*

**Contents**

1. [Start here](#1-start-here)
2. [The game in one minute](#2-the-game-in-one-minute)
3. [The person you work for](#3-the-person-you-work-for)
4. [Where things stand, and how we got here](#4-where-things-stand-and-how-we-got-here)
5. [The world, and what is secret](#5-the-world-and-what-is-secret)
6. [How the game plays](#6-how-the-game-plays)
7. [Rings 1 and 2: the finished examples](#7-rings-1-and-2-the-finished-examples)
8. [How it looks and sounds, and how that is made](#8-how-it-looks-and-sounds-and-how-that-is-made)
9. [The code](#9-the-code)
10. [Playing together](#10-playing-together)
11. [Screens and phones](#11-screens-and-phones)
12. [Running and testing](#12-running-and-testing)
13. [Git and publishing](#13-git-and-publishing)
14. [**Ring 3: your job**](#14-ring-3-your-job)
15. [After Ring 3](#15-after-ring-3)
16. [Traps we fell into](#16-traps-we-fell-into)
17. [Pages that are out of date](#17-pages-that-are-out-of-date)
18. [Every document, and what it is for](#18-every-document-and-what-it-is-for)

---

## 1. Start here

### If you can open files on the person's computer

Gemini in Antigravity, Claude Code, Codex and the like. Paste this:

> You are taking over my game, Feed the Sun. Read `docs/HANDOVER.md` from start to finish. Then read `private/story/ring-3-story-notes.md`, which is secret: never copy anything from it into a file that goes to GitHub, a picture prompt or a file name. Then read `docs/design/ring-2-plan.md`, because Ring 3 is built the same way. Your job is part 14 of the handover. Do step 0 and step 1 only: set up your own copy, and write the plan for Ring 3. Then stop, tell me in short plain words what you suggest, and wait for my answer.

### If you can only read what is pasted or attached

ChatGPT, Gemini or Claude in a browser. The person attaches these, in this order:

1. `docs/HANDOVER.md` (this page)
2. `docs/design/ring-2-plan.md`, the model to follow
3. `docs/rules/big-board.md`, the rules in full
4. `docs/art/art-bible.md`, the look
5. Pictures: `docs/pictures/ring-1.jpg`, `docs/pictures/ring-2.jpg`, `docs/design/look/ring-2-names.webp`
6. Only if the person is happy to share the story's secrets with that service: `private/story/ring-3-story-notes.md`

A model like that can write the plan, the words, the monsters and the picture prompts, and can review ideas. It can't build or test. It must say so, and never claim that something runs.

### Ten things you must not get wrong

1. **Never push to `main`.** That publishes the live game within minutes. Work on your own branch.
2. **Never put a story secret** in a public file, a picture prompt, a file name or a commit message.
3. **Ask before you build.** The person approves the plan, then the map, before anything is built on them.
4. **There is one game.** Never a second mode, a demo copy or a rewrite beside it.
5. **Ring 1, Ring 2 and the Market must keep working exactly as they do.** They are finished and live.
6. **No walls inside a ring,** and a ring is never one single building.
7. **Never tell a player to go home,** never force a choice on them, and never make one player wait for another.
8. **Every new thing works** alone and with friends, on a phone and on a TV, in both looks (New and Legacy).
9. **No AI is named as author or co-author** in commits, pull requests or the README.
10. **Be honest.** Say what you tested, what you didn't, and what looks weak.

---

## 2. The game in one minute

**Feed the Sun** is a story-driven digital board game in the browser. It's free, at **[feedthesun.pages.dev](https://feedthesun.pages.dev)**.

The real sun is gone. One city is left, and it burns gemstones to make a sun of its own. Around the city lie rings of ruined districts, and the dark covers them. You lead heroes out past the light, find gems, and try to be back before the dark comes in. In the middle is **the Godmarket**, where nine gods sell gifts. They never ask for money: they ask for a memory, a year of your life, or your word.

- **Alone:** one, two or three heroes. **With friends:** two to nine players, one hero each, everybody at the same time. A TV can show the shared board while everyone plays on a phone
- **A ring is a chapter.** Find its key, beat its boss, and its gate stays open for good
- **A night is one outing.** Set out, search, fight, come home, feed the sun, pay your debts
- **It must feel** like a high-end console game, sad and beautiful rather than bloody

**The names.** The game is *Feed the Sun*. *The Godmarket* is only the market in the middle. The project folder, the private repository and the saved games still say `godmarket`, and that must stay: renaming the save keys would delete people's games.

---

## 3. The person you work for

They own the game and make every important decision. They're a creative director, not a programmer. Use "they".

### How to talk to them

- **Plain, simple words and short sentences.** No code words without an explanation. They often dictate, so a word can come out wrong ("M3" was "Ring 3"). Read for the meaning
- **Answer first, then details.** At most one question at the end, about one decision
- **Show, don't describe.** They judge pictures, films and the running game. They have said more than once that they wished they had seen something before it was built
- **Don't ask about small things.** Choose, say what you chose, and go on
- **Say it when something isn't tested,** or went wrong. They value that more than good news

### What needs their yes

| Always ask first | Just do it |
|---|---|
| The plan for a ring | Names of places, small numbers, wording |
| A ring's map, **before** building on it | Which monsters live there and what they do: they handed that over for every ring |
| Publishing to the live game | Fixing something you broke |
| Anything that costs money, a new account, accepting terms | Tests, on your own copy |
| Deleting anything you didn't make | |
| Changing a finished painting, film or voice they liked | |

They want to be asked **between the big steps**, not inside them. Part 14 says where to stop.

### What they care about, in their own order

1. **How it looks.** "The visual is very important to me."
2. **That it's fun, and never a chore.** They want free will: no forced choices, no "End round" button, no limit on nights
3. **That every ring feels like a different place.** Same style, new district, new trade, new rule
4. **That people understand it without reading rules.** Many players won't read
5. **That it works on whatever screen somebody has**

### Rules they have set

| Rule | Since |
|---|---|
| Rings spread **outward** around the city. Say "Ring" and "farther out". Never "deeper", "underground", "terrace", "level" | 26 Dec |
| The sea is a **sea of darkness**, not water. Never "flood", "drowned", "wash away" for the dark | 26 Dec |
| One single game, always updated, never a second mode | 26 Dec |
| A gate is earned, and then open **for good** | 26 Dec |
| Everyone plays at once. A round ends by itself when everybody has used their moves. A burned gem helps only whoever burned it | 28 Dec |
| The new look stays, with the six things in [part 8](#8-how-it-looks-and-sounds-and-how-that-is-made). The old flat look is a choice in Settings, and must keep working | 28 and 30 Dec |
| **Each ring is a district with its own trade,** like the districts in the Hunger Games. Not one building | 30 Dec |
| **No walls inside a ring.** Only its two big ones, towards the city and outward | 30 Dec |
| **The farther out, the more the darkness has changed the monsters.** Ring 4 brings the first giant, fought by everybody at once | 30 Dec |
| Whoever builds a ring chooses and designs its monsters, by that rule, without asking | 30 Dec |
| Every new hero picture matches the first three heroes | 27 Dec |
| No AI credited in commits | always |

### Their testers

The person tests with AI agents: Gemini, Muse and Claude. **Muse's reports count most**, because Muse is the one who stops playing when it isn't fun. Muse plays in a small window, 780 by 602. The person said not to worry about full gameplay testing: they do that and send you the reports. You still run every code test and look at every new screen yourself.

---

## 4. Where things stand, and how we got here

### Today, 30 December 2026

| Part | State |
|---|---|
| Opening film, tutorial, menus, settings | Live |
| The Market with nine gods | Live, 3D board |
| Nine heroes, 27 gifts, 9 relics | Live |
| **Ring 1, the Bread Harbour** | Live, a full chapter with a film at the end |
| **Ring 2, the Pale Ward** | Live since 30 December, a full chapter with a film. The person's agents are testing it. **Their feedback comes next and goes before new work** |
| **Ring 3, the Blank Archives** | Only the small old map: 5 places, no chapter. **This is your job** |
| Rings 4 to 10 | Not in the game. First designs exist for 4 to 6 |
| Playing together | Live, on Cloudflare's free plan |
| Tests | 375 for the rules and 56 for the server, all passing |

### The short history

The whole game was made in about a week, so expect decisions to be recent and firm.

| When | What happened |
|---|---|
| **25 Dec** | The look: hand-carved woodcut, few colours, half of it black. The first gods and heroes. A first game of one night |
| **26 Dec** | The person played it and set the direction: the whole board in view, one to nine players, everything more alive. Rings go outward. One game only. Ring 1 became a chapter: clues, a key, a boss, a gate. Three kinds of enemies. Playing together began |
| **27 Dec** | Heroes grow by ranks. Six more gods and heroes. Traps, ambushes and shut roads. The phone got its own layout. The name became *Feed the Sun* |
| **28 Dec** | Flat maps became **3D boards of standing painted pieces**. Heroes and gods were painted in jointed parts, so they move. First big round of play reports |
| **29 Dec** | Everybody plays at once. The new web address. Enemies in moving parts. A tutorial. Two more rounds of feedback, worked through completely |
| **30 Dec** | The opening film with its narrator. Ring 1's ending. The old look as a setting. **Ring 2, from idea to live.** The project was cleaned up, and a public copy was put on GitHub |

### What was tried and thrown away

Don't bring these back:

- A flat, icon-style board. "It breaks the entire experience"
- Turns with a lantern that is passed around, and an "End round" button: players had to wait
- Going back out the same night after the morning: it became a forced choice
- A limit of three nights
- Walls or terraces that divide a ring: they looked like more rings
- A ring that is one huge hospital
- The narrator voice Kokoro, and made hum as film music
- Heroes with natural skin colours and brown clothes
- A slow, safe search that never wakes anything: worse in every test
- A boss that heals between nights

---

## 5. The world, and what is secret

### What everybody may know

- The real sun went out. Nobody in the city can say why
- The city keeps a made sun burning with gems. It lights only the nearest rings, and only when it's well fed
- Without light, **people and things slowly forget what they are.** That is where the enemies come from: people nobody remembers
- **Ten rings** lie around the city, each inside its own great wall, each once a district with a trade
- **Nine gods** trade in the Market. They're gentle, not evil. Each really believes they are helping. Two shrines, Nora's and Simeon's, are empty, and the game never says why
- Each hero follows one god's idea, and every step up makes them stronger and a little less human

| Ring | Name | Its trade | Its idea | The story |
|---|---|---|---|---|
| **1** | The Bread Harbour | Bread, fish, boats, a theatre | Hunger | A queue still waits for bread. Greta stands at the front |
| **2** | The Pale Ward | Medicine | Mercy | Everybody was told to sleep until morning. Nell lies in the last bed |
| **3** | The Blank Archives | Books, printing, names, records | Memory | **Yours to write** |
| **4** | The Outer Yards | First ideas only | Daring | The first giant |

### The secret

The larger story, and how it ends, is only on the person's own computer, in `private/story/`. Git ignores that folder. For Ring 3 read **`private/story/ring-3-story-notes.md`** first; the full story is `gemini-brainstorm-story.md` beside it. Don't edit that second file.

- **Never** put anything from there into `docs/`, the code, the game's words, picture prompts, file names, commits or a web service, unless the person says so
- If you can't open the folder, ask the person. Don't guess, and don't invent answers to big questions such as why the sun went out or what the gods once were
- Ring 3 may hold **one quiet hint** of the larger story, as Ring 2 has a doctor's empty house with a worn leather bag. It explains nothing. The private notes say which hint
- `src/content/text.ts` starts with the same warning. A player can read the code

### How the game writes

Look at `src/content/ward.ts` and `src/content/queue.ts`. That is the voice:

- Short sentences and ordinary words. Nobody explains the horror: *"The soup was made for four hundred."*
- Small human things: a coat, a shoe, a folded newspaper
- **Sad first, frightening second.** Beating something should feel like **relief**. An enemy you listen to goes home
- Curly quotes and apostrophes (“ ” ’). Tips are 15 words or fewer
- "They" for people whose gender hasn't been said

---

## 6. How the game plays

The rules in full are in [big-board.md](rules/big-board.md) and in the game under Rules. **When words and code disagree, the code is right:** `src/engine/board.ts`. This is what you need in your head.

### A night

1. **The Market.** Look around, take one gift from a god for a price, spend gems from the chest, set out
2. **Out in the rings.** Each round every hero has a few actions
3. **The round ends** by itself when everybody has used theirs. Enemies hit and move, light burns gems, and the dark may come in
4. **The third time the dark comes in,** the night is over
5. **The morning.** Feed the sun, pay debts, climb a rank if a gate opened. With friends, the crew votes on the gems

### The numbers that matter

| | One hero | Two | Three | Four to nine |
|---|---|---|---|---|
| Actions each round, per hero | 4 | 3 | 2 | 2 |
| Gems one hero can carry | 11 | 8 | 7 | 7 |
| Gems for a bright sun, first night | 7 | 7 | 8 | 9 to 13 |

| By ring | Ring 1 | Ring 2 | Ring 3 today |
|---|---|---|---|
| Places | 27 | 34 | 5 |
| Roll to win a fight, alone (a crew needs 1 more, big crews 2) | 3 | 4 | 5 |
| Health lost to an ordinary enemy | 1 | 1 to 2 | 3 |
| Gems in one good search | 1 | 2 | 3 |
| Points of danger a night | 10 | 15 | 18, a guess |
| Lit when the sun is | dimming or better | bright | **never** |

### What a hero can do

- **Walk:** 2 places for 1 action. **Search:** one die; quiet, plain and risky places have different odds. **Fight:** one die; each friend beside you adds 2, up to two friends
- **Rest, dig, listen** (2 actions, no dice, the enemy leaves in peace), **burn a gem** for an action or a better roll
- **Teamwork:** call an enemy over, stand guard, keep watch, trade, carry a fallen friend
- A hero has 6 health. A hero is lost for good only if they have fallen where the dark comes in and nobody carries them out

### The light

- **Out:** nothing is lit. **Dimming:** Ring 1. **Bright:** Rings 1 and 2. That's as far as today's game goes. A **blazing** sun, which would reach farther, is on the later list
- In a ring that isn't lit, every hero burns 1 gem a round, or loses 2 health
- While a ring's gate is shut, **the dark takes that ring in three parts,** the part by the outer wall first

### Sun, gems and gods

- Every gem can feed the city, strengthen you or pay a god, but never all three. That is the heart of the game
- Debts grow by 1 a night. Whoever owes 4 in the morning is taken by the gods
- A gate gives everyone one step up a rank, with a new power and a price. **Only two steps exist so far**

### Playing with friends

Secret goals, gems you can keep back, and a god's whisper with an offer. Betrayal is always possible, and nobody can attack a friend.

---

## 7. Rings 1 and 2: the finished examples

Ring 3 needs everything in this table. It's also your list of what "a full chapter" means.

| | Ring 1, the Bread Harbour | Ring 2, the Pale Ward |
|---|---|---|
| **Places** | 27, in three belts | 34, in three parts, cut by two rivers with bridges |
| **Goal 1** | Find 3 clues. Each rules places out | Learn 3 stops of the Matron's round |
| **Goal 2** | Find the hidden key | Meet the Matron and ask for the key |
| **Goal 3** | Beat the Last in Line | Beat the Visiting Hour |
| **Its own rules** | None, it teaches the basics | The Soft Sleep, and lamps that make light |
| **Enemies** | The Unnamed follows. The Hollow Guest steals gems. The Turned Away slows you | The Procession carries you off. The Night Nurse slows the hurt. The Bandage Roller wraps you |
| **The boss changes as it loses** | Someone steps out of the line, then it asks for food | It calls a nurse, then asks who you're here for |
| **A friend of the story helps in the fight** | A loaf from the Baker | A sleeper you woke |
| **Something to collect** | Nine names of the people in the queue | Seven sleepers. Ring 1's names wake them |
| **One person out each night** | Lamplighter, Baker, Porter | Bell-Ringer, Laundry Hand, Cart Driver |
| **Small jobs, two a night** | Six kinds | Five kinds |
| **Three shortcuts** | Canal steps, under the stage, the watch door | Laundry chute, gardener's bridge, ringer's boat |
| **Traps and shut roads** | Holes, nails, a bell; nets and carts | Made beds, jars, bell-cords; beds and curtains |
| **Film at the end** | "The line goes home", 46 seconds | "The morning bell", 50 seconds |
| **Gets through, in practice games** | 83 to 100% of crews | 88 to 100% of crews |

**How the story joins up.** Greta leaves the bread queue at the end of Ring 1, goes home and finds an empty bed. So she stands at the open gate and asks for Nell. Ring 2 ends when Nell wakes up and Greta is there. **Ring 3 needs a reason like that,** given at Ring 2's open gate by somebody we already know.

---

## 8. How it looks and sounds, and how that is made

Read [the art bible](art/art-bible.md). In one line: **a hand-carved woodcut world, almost swallowed by black, where the brightest thing is always the thing somebody wants.**

### The inks

| Ink | Colour | For |
|---|---|---|
| Black | `#050505` | About half of every picture |
| Sea-green | `#415953` | Stone, cloth, heroes |
| Bone | `#E2D9BF` | Faces, hands, pages |
| Amber | `#D29B55` | Gems, light, power. Never decoration |
| Vermilion / Violet | `#AB4335` / `#53445A` | Hunger's things / **Memory's things** |

**Memory's own pattern is broken concentric circles,** its material is torn paper, and its power floats and comes apart. Ring 3 is where that belongs.

### Six things every ring's board needs

The person liked the old flat maps because they felt alive, and the new boards because they were real places. These six join the two:

1. The sun and the city in view, small, behind the inner wall
2. Light that falls off into black
3. Full ground: grass, stones, fences, no empty floor
4. Quiet roads that don't shout
5. The great wall all the way round
6. Cool stone, with one roof colour of its own (Ring 1 dark red, Ring 2 teal slate)

### Never

Gothic castles and knights, pyramids and bandaged mummies, kimono collars, crosses, evenly fanned arms on gods, comedy and tragedy masks, top hats and gaslight, blood, skulls, letters or numbers inside a painting. Nothing a fan would recognise from another game, book, film or religion. The mood the person likes: the Cthulhu mythos most of all, then Lord of the Mysteries, Shadow Slave and Tibetan spirits. **Take the feeling, never the content.**

### Two looks

| Look | What it shows | Where |
|---|---|---|
| **New** | 3D boards of painted pieces that stand up like a pop-up book. Heroes, gods and enemies are jointed paper figures | `src/stage/carved/` |
| **Legacy** | One flat painting per ring, with light, dark and silt drawn over it | `src/stage/shader.ts` and `public/art/map-*.webp` |

The flat map also shows while the 3D board loads, and on devices that can't show 3D. So every ring needs both.

### Painting with Gemini

All pictures were made in the person's own Google account, in Gemini. Check that **their own** account is signed in before you start, and ask if you aren't sure. Prompts that worked are in [prompts.md](art/prompts.md); Ring 2's are at the end of that page.

- **Attach a finished picture** for the style and say "in exactly the same hand-carved woodcut style". Stay in the same chat
- **Buildings and figures** are painted on flat magenta `#FF00FF`, which our tools cut away. **Two buildings on a sheet** come out much finer than four
- **For figures,** say "drawings of mine for jointed paper puppets", and list every loose piece with a round pin hole
- **For a change,** say what must stay exactly the same first, and then the one thing that changes. That is how Ring 2's walls became rivers without anything moving
- Look which way people face before you write where they walk
- A download opens a Windows save window that only the person can answer
- Keep the game's name and anything secret out of prompts
- Save every master as a full-size PNG in `art/source/full/`. **Never overwrite or delete an older one**
- Video clips have a daily limit. When it's used up, our film tool can move a still picture instead

### Films, voice and sound

| What | How |
|---|---|
| **Films** | Python tools draw each shot from a painting or a clip: `tools/film/cut.py` (opening), `ending.py` (Ring 1), `ending_2.py` (Ring 2). The top of each file says how. They write the words and times into `src/content/` themselves |
| **The narrator** | Google AI Studio, "Generate speech", voice **Enceladus**. Each line gets its feeling in words, and `<short pause>` or `<long pause>` where needed. The person chose this voice |
| **Film music** | Made by Gemini, `art/source/film/music.mp3`. The ends of the rings use parts of it |
| **Sound in play** | Made in code, `src/audio/`. The person is happy with it |

---

## 9. The code

TypeScript, Vite and three.js, with no interface framework. The server is a Cloudflare Worker with Durable Objects. More in [architecture.md](tech/architecture.md).

### The one rule

**The rules know nothing about the screen.** `src/engine/` takes a game and one action, and gives back the new game and a list of what happened. Screens, sound and the server all work from that list. Never put a rule or a number in a screen.

```
press → src/platform/input → src/ui/board → src/engine (game + action → new game + events)
                                   ↓
                 ui, stage and audio play the events in order
```

### Where things are

| File | What it holds |
|---|---|
| `src/engine/board.ts` | **The game.** State, every action, every number. `BOARD`, `CHAPTER` (Ring 1), `WARD` (Ring 2), `DANGER` |
| `src/engine/board-map.ts` | Places, roads, shortcuts, road lengths |
| `src/engine/clues.ts`, `ward.ts`, `roads.ts` | Ring 1's clues and enemies by place; Ring 2's sleepers, jobs and enemies by place; which roads may be shut |
| `src/content/` | **Every word in the game.** `board-text.ts` (places, tips, tasks), `text.ts` (heroes, gods, enemies), `ward.ts` (all of Ring 2), `finds.ts`, `jobs.ts`, `roads.ts`, `queue.ts` |
| `src/content/world.ts` | Where every place sits on the flat paintings |
| `src/ui/board/board.ts` | The board's screens and buttons, and how each event is shown. The biggest file |
| `src/ui/board/todo.ts` | The line that says what to do now |
| `src/ui/rules-screen.ts` | The Rules pages. They read the numbers from the engine |
| `src/ui/intro.ts` | Plays the films |
| `src/ui/art.ts` | Loads pictures. `WARD_ART` loads only when Ring 2 is open |
| `src/stage/stage.ts` | Shows either the flat map or a 3D board |
| `src/stage/carved/` | The 3D boards. `plans.ts` holds what differs between rings, `ward-plan.ts` where things stand, `ward-builds.ts` which painting goes where, `foe-builds.ts` how each enemy is put together |
| `src/platform/` | Input, saved games, settings, phones. `try-ring.ts` opens a ring directly while developing |
| `src/online/protocol.ts` | Every message between game and server |
| `server/src/room-logic.ts` | Who may do what in a shared game, and **what each device may know** |

### How a ring's chapter works inside

- `told(s)` says which ring's chapter is on: 1, 2, or 0 when there is none
- Ring 1's chapter lives in `s.chapter`, Ring 2's in `s.ward`. The second starts when the first gate opens, in `through()`
- `gateOf`, `depthOf`, `bossAt`, `bossOf`, `landedOn`, `strikeAt`, `foeAt`, `wakesAt`, `quest`, `nextClue`, `promising`, `endanger` and `land` all ask which chapter is on. **Most were written for two rings, so they often say "if 2, else Ring 1"**
- An **omen**, a gift or a rank changes numbers through a few functions: `law`, `carry`, `actionsOf`, `prize`, `oddsAt`. Ask those, never the raw constant
- **Old saves:** `mend()` repairs a game when it's loaded, and `nextNight` starts Ring 2's story in a game from before it had one. Never change what an old field means

### House style

The code is dense: long lines, short names, and comments in plain English that say **why**. Follow what you find, and don't reformat files. Files are run directly by Node, so use `.ts` in imports, and no enums or other TypeScript that needs compiling.

---

## 10. Playing together

More in [online.md](tech/online.md).

- The server plays every move with **the same engine files**, so nobody can cheat
- **`sanitizeState()` in `server/src/room-logic.ts` blanks everything a player shouldn't know:** where the key is, the Matron's route, traps nobody has found. **Whatever Ring 3 hides must be blanked there too, with a test**
- An old server and a new game don't understand each other. When `server/`, `src/engine/` or `src/online/protocol.ts` changes, both go live at the same time
- The live server is `https://godmarket-online.mkzay.workers.dev`, on the free plan only. Rooms last 7 days, so a shared game that began before your change will still be running after it
- The TV has no hero of its own. It speaks to everybody
- Phones see secrets for one player only: their goal, their whisper, their kept gems

---

## 11. Screens and phones

Read [screens.md](design/screens.md) and [phone-plan.md](design/phone-plan.md). The rules that matter for you:

- The map and the buttons never share a spot
- The button you press most is always in the same place, in amber
- Buttons are at least 44 dots high with 8 between them. Words are at least 12 on the smallest phones, and 23 on a TV
- A press is never lost, and shows at once
- A place you can't see can't be chosen
- **Phones have their own layout:** the map on top is for looking, and everything you press is in one tray by the thumb. A new card needs a phone version in `src/styles/phone.css`
- Everything works with touch, mouse, arrow keys, a TV remote and a controller

---

## 12. Running and testing

Everything was built on a Windows laptop that gets slow when it's hot. It needs Node 22.18 or newer, because Node runs the TypeScript files directly. The art and film tools need Python with Pillow, NumPy and SciPy, and the film tools need ffmpeg as well.

```
npm install
npm run dev
```

Then open `http://localhost:5178`. To go straight to Ring 2, open `http://localhost:5178/?ring=2&crew=RBL` and press Continue. It adds one saved game and touches no other. For shared games, also run `npm install` and `npm run dev` inside `server/`.

**Hero letters:** R Ravener, B Bearer, L Lacuna, P Prism, W Warden, D Gambit, U Surety, Q Lull, H Heir.

### Before you say something is done

| Check | Command |
|---|---|
| Types, game | `npx tsc --noEmit -p .` |
| Types, server | `npm run typecheck` in `server/` |
| Rules, 375 tests | `npm test`. `tests/chapter.test.ts` alone takes a few minutes |
| Server, 56 tests | `npm test` in `server/` |
| The finished build | `npm run build` |

### Tools that play the real game

They're all in `tools/playtest/`, and the top of each file says how to use it. They need Edge or Chrome, and `npm run dev` running. Run **one browser at a time**.

| Tool | What it does |
|---|---|
| `ward-odds.ts RB 20` | Plays 20 whole chapters of Ring 2 by computer and says how often the gate opens. **You'll write one like it** |
| `ward-bot.mjs laptop RB` | Presses the real buttons in Ring 2, and reports anything cut off or missing |
| `ward-look.mjs <folder> laptop ward` | Photographs Ring 2's board and lists signs that something covers. `LOOK=legacy` for the flat map |
| `solo-scene.mjs <scene> phone,laptop <folder>` | Opens the game at any moment and photographs it |
| `ending.mjs <folder> laptop watch` | Beats the boss and watches the film. `RING=2` for Ring 2 |
| `ending-together.mjs`, `together-bot.mjs phone,muse tv 1` | Shared games. The second needs the local server |
| `fit.mjs`, `press.mjs`, `looks.mjs` | Can every button be pressed, is a press ever lost, is any text cut off |
| `two-looks.mjs` | Changes between the New and the Legacy look during a game |
| `load-time.mjs`, `freezes.mjs`, `walk-smooth.mjs` | Speed |
| `road-odds.ts` | How often streets are shut or trapped |

The screens they know are in `SCREENS` in `browser.mjs`. Always try `phone`, `phoneTiny`, `tablet`, `muse`, `laptop` and `tv`. Set `GAME_URL` to test a copy on another port.

---

## 13. Git and publishing

### Two repositories with the same `main`

| Name here | Address | What it is |
|---|---|---|
| `origin` | `Mkzay/godmarket` | **Private.** Cloudflare builds the live game from its `main`. **A push to `main` publishes** |
| `public` | `Mkzay/feed-the-sun` | **Public.** Only `main`. It publishes nothing |

### Your rules

1. **Make your own copy,** next to the main folder, from today's `main`:

   ```
   git worktree add ../Godmarket-ring-3 -b ring-3 main
   ```

   Run `npm install` in it, and again in its `server/` folder. Start the game on another port, because the main folder uses 5178: `npx vite --port 5180`. For the test tools, set `GAME_URL` to `http://localhost:5180/`
2. **`private/` isn't in your copy,** because Git ignores it. Read it in the main folder: `../Godmarket/private/story/`
3. **Commit often, on `ring-3` only.** Small commits that say in plain words what a player gets. No AI as author or co-author, and the Git identity that is already set
4. **Don't push, don't merge, don't touch `main`.** The person decides, after the check in part 14. If they ask you to push your branch, push it to `origin` only. Cloudflare may put a branch online at an address of its own, so ask first
5. **Don't use the older branches** `gemini/monsters` and `gemini/living`, or the folder `../Godmarket-gemini`, as a starting point. They hang on an old history that still holds the story files. Copy single files out of that folder if you need them
6. **Never make `godmarket` public.** Its old builds can be opened from its activity page. That is why the public copy is a separate repository

### How publishing works, when the person says so

**The live game builds from the private repository, `godmarket`, and it stays that way.** The person decided this on 30 December 2026. Moving it to the public one would probably mean setting the site up again and moving the address over, and players' saved games are tied to that address. Both repositories hold the same game, so players would notice nothing.

**One command updates both:** `git publish` pushes `main` to `origin` and then to `public`. Nobody has to push twice.

- It's a shortcut that exists **only on the person's computer**. On another one, add the `public` remote and the shortcut once:

  ```
  git remote add public https://github.com/Mkzay/feed-the-sun.git
  git config alias.publish '!git push origin main && git push public main'
  ```

- If somebody pushes only to `origin`, the live game still updates, and the public copy falls behind until the next `git publish`
- If somebody pushes only to `public`, the live game doesn't change

After a push, Cloudflare needs a few minutes. If `server/`, `src/engine/` or the protocol changed, run `npx wrangler deploy` in `server/` straight after, and then this in the same folder, to check it:

```
ROOM_SERVER=https://godmarket-online.mkzay.workers.dev node tests/live-wrangler.mjs
```

---

## 14. Ring 3: your job

Build **Ring 3, the Blank Archives**, as a full chapter, like Ring 2: story, map, rules, dangers, enemies, boss, extras and a film. In small steps, each shown to the person before the next.

### What exists today

- **Five old places,** `3:0` to `3:4`: the Sleeping Face, the Rib Shrine, the Burning Crack, the Door to Nothing, the Waiting Chairs. One line of road, entered from Ring 2's gate `2:29`
- **A flat painting,** `public/art/map-3.webp`, and no 3D board
- **The Empty Ruler,** one painting (`public/art/enemy-3.webp`). It behaves like the Unnamed
- **Old leftovers of the rules:** gems never run out there, a search that rolls 6 finds a relic, and enemies hit for 3
- **No chapter.** When Ring 2's gate opens, `told(s)` becomes 0, and Ring 3 is a place to search and nothing more
- **Gemini's designs for it,** from 27 December, in `../Godmarket-gemini/antigravity/monsters/`: `ring-3.md`, the picture `mood-ring-3.png` and ideas for things to do in `research.md`. They are summed up below
- **Two names Ring 2 no longer uses,** in `PLACES` in `src/content/text.ts`: *The Silent Library, "The books are blank now. They were not blank before."* and *The Empty Throne, "The seat is still warm."*

### What is already decided

| | |
|---|---|
| **Name and idea** | The Blank Archives. **Memory** |
| **The district's trade** | Books, printing, names and records: libraries, print shops, binders, card drawers, schools for clerks, and the homes of the people who worked there. A whole town, never one library |
| **Its own rule** | **The Fading Map.** Places nobody is watching forget what they were, and change |
| **Its enemies** | Among them the Empty Ruler, a robe still standing with nobody inside. The rest is up to you |
| **How changed they are** | **More monster than person.** Something human is left: a voice, a coat, a gesture. Clearly worse than Ring 2, not yet a giant |
| **Size** | Bigger than Ring 2's 34 places. About 40 to 44 is a good aim |
| **Must have** | Everything in the table of [part 7](#7-rings-1-and-2-the-finished-examples) |

### What you decide, and show in the plan

1. **Who sends us there, and what for.** Greta asked for Nell. Who stands at Ring 2's open gate, and what do they want?
2. **How the key is found.** Ring 1 was working out a place from clues. Ring 2 was following somebody. Ring 3 needs **a third way** that belongs to Memory. Testers were tired of searching the same way over and over
3. **What divides the ring into three parts.** No walls, and rivers were Ring 2. Something this district would really have
4. **How the light works.** *This is the hardest one.* Today no sun reaches Ring 3, so every hero burns a gem each round, or loses 2 health. A whole chapter like that would be a punishment. Ring 2 solved it with five lamps the crew lights together. Ring 3 needs its own answer
5. **The boss,** and what happens to it as it loses
6. **What the film shows**

### Ideas to start from

*Suggestions, not decisions. Use them, change them or do better.*

- **The stranger.** In Ring 1's bread queue, eight people had names. The ninth is only "the stranger at the back", and Greta took them home. A stranger without a name, and a ring full of records, belong together: *"You found everybody's name but mine."* The film could end with a name written on a blank card
- **Edda,** who set the front page a day early, worked at a printing press. She would know somebody here
- **The key is filed under the wrong name.** You collect cards, and each one says something true about where it is, but only while somebody stands watch over it. Or: the key is in a room that only stays put while the crew looks at it from two sides
- **Three parts,** split by two wide lanes for book carts with crossings, or by two dry ink channels with little footbridges. Not tall shelves in a row: from above they look like walls
- **Light:** reading lamps that stay lit while somebody is near, or pages that burn. It could be the same act that holds a place still: *you light it, so it's watched, so it doesn't change*. One action, one idea, and it teaches the rule
- **Pin a place.** Spend an action, and it won't change tonight. A crew can build a safe road (Gemini's idea)
- **Things to do:** bring somebody's lost name card back to Ring 1, or step into the Echo Booth and hear a line from a past night (both Gemini's)

**The Fading Map must be fair.** People will hate it if it feels like cheating:

- "Watched" needs one simple meaning, such as a hero there or beside it
- Show **before** the round ends which places are about to change, and show the change itself
- Quiet and risky places changing places is enough. **Never move the player, the roads or the goal without a warning**
- Nobody should have to take notes. The map remembers for them
- With friends it should be a reason to spread out **and** to stay together

### Gemini's designs for Ring 3, in short

You don't have to use them. If you do, **make them more monstrous**: they were drawn before the person set the rule about distance.

| Who | What they do | Worth keeping? |
|---|---|---|
| **The Empty Ruler** | Heroes on its place or beside it can't use their first power | A clear, new problem. Already promised in the game |
| **The Redacted** | At the end of a round it copies the last thing the nearest hero did | Very fitting, and a real choice. The most work |
| **The Borrowed Name** | Swaps two heroes' places at the end of a round | Funny with friends. Can feel unfair |
| **The Bookmark** | Ties a ribbon to you and pulls you back one place a round | Good tension with a gate to reach |
| **The Misprint** | Near it, a 6 counts as a 1, and a 1 as a 6 | Simple and surprising. Check it with the dice on screen |
| **The Unread Index** (boss) | A tower of card drawers that shuffles the places beside it. Bringing back lost slips calms it without dice | The drawers closing one by one shows its health well. But it's furniture: it needs something human |
| **The Turning Page** (rare, huge) | Sweeps over half the ring once. You can't fight it, only move away | Beautiful. Keep it for later if time is short |

Ring 2 has **three** ordinary enemies and one boss. That's the right amount. Choose the ones that belong to your story.

**A boss must:** change as it loses hits, give every hero something useful to do besides rolling, keep its lost hits from night to night, work for one hero and for nine, and end in relief.

### Where the code needs you

Work the way Ring 2 was added. To see exactly how, read these four commits with `git show`: `65e6559` (rules and map), `b729b51` (walls to rivers), `75a0cb3` (3D board), `f4c0fb0` (story, enemies, boss, film).

**First, make room for a third chapter.** The code asks `told(s) === 2 ? WARD : CHAPTER` in many places, so a 3 would quietly be treated as Ring 1. Before adding anything, change those into one small table by ring (gate, first place, parts, boss, gems), with no change to how the game plays, and run every test. Commit that by itself.

| Part | Where |
|---|---|
| **Places and roads** | `board-map.ts`: `PLACES_ON`, `LINKS`, `LENGTH`, `WAYS`, `WayId`. Keep `3:0` as the way in |
| **Numbers and state** | `board.ts`: a block like `WARD`, an interface like `Ward`, a new field such as `s.archive`, and `told()` that can say 3 |
| **Everything that asks for the ring** | `board.ts`: `gateOf`, `depthOf`, `unlit`, `glows`, `closed`, `bossAt`, `bossOf`, `landedOn`, `strikeAt`, `foeAt`, `wakesAt`, `roams`, `quest`, `nextClue`, `promising`, `diggable`, `carriesTo`, `endanger`, `clearing`, `rumours`, `through`, `land`, and the actions `setOut`, `search`, `rest`, `ask` |
| **People, jobs, dangers** | `PersonId`, `PEOPLE`, `TaskId`, `Snare`, `BlockId`, `DANGER.points[3]` |
| **Old saves** | A crew may already have opened Ring 2's gate, or be standing in the old Ring 3. Start your chapter for them in `nextNight`, as Ring 2 does (`s.ward ??=`), and test it |
| **Ranks** | A gate gives a step up, but `RANK.steps` is 2 and both are used. Either design a third step for nine heroes, or let this gate give something else. **Ask the person** |
| **After the gate** | The type `Ring` stops at 3 and there is no Ring 4. Opening this gate must still feel like an ending, and the game must go on afterwards |
| **Words** | A new `src/content/archive.ts` like `ward.ts`; also `board-text.ts`, `finds.ts`, `jobs.ts`, `roads.ts`, `text.ts` (enemies, `tells`) and the Rules pages |
| **Flat map** | `world.ts` (a sign and a ground point for each place), `public/art/map-3-….webp` and its `-sea` twin that says where the dark comes first (`tools/art-prep/ward-dark.py`), `SCENES` in `art.ts` |
| **3D board** | A plan and a build file like `ward-plan.ts` and `ward-builds.ts`, a new entry in `plans.ts`, then `deep.ts`, `stage.ts` (`carveWard`, `worldOf`, `world`), `tools/art-prep/ring-land.ts` |
| **Enemies** | `foe-builds.ts`, `figures.ts`, `foes.ts`, `people.ts`, and `carved_stage.py` to cut the sheets |
| **Screens** | `ui/board/board.ts`, `todo.ts`, `deeds.ts`, `outcome.ts`, `intro.ts` for the film |
| **Server** | `sanitizeState()`. The engine already sends no `kinds` for places a crew hasn't seen. **When a watched place fades, a device must forget what it was,** so decide what happens to `s.seen` |
| **Loading** | Ring 3's pictures and board load only when its gate is open, like `WARD_ART` and `carveWard`. Phones have little memory: check with Rings 1, 2 and 3 all open |
| **Trying it** | `try-ring.ts`: let `?ring=3` work, for development only |

### The steps

**Stop where it says stop.** Tell the person in a few plain sentences what you made, show pictures, and ask one question.

**Step 0. Set up.** Your own copy, as in [part 13](#13-git-and-publishing). Run all the tests **before** changing anything, so you know they pass. Play Ring 2 yourself. Ask whether feedback on Ring 2 has come in: that goes first.

**Step 1. The plan.** Write `docs/design/ring-3-plan.md` with the same parts as [Ring 2's plan](design/ring-2-plan.md): in short, story, chapter, map, its own rules, dangers, enemies and boss, extras, less of the same, the order. Safe to share, no secrets. Anything secret goes into `private/story/`.
**→ Stop. The person approves the story, the key and the light.**

**Step 2. The map.** Paint the whole district from above, like `art/source/full/map-ring-2.png` (2688 by 1512). Attach Ring 2's map for the style. Then draw the names and roads on a copy, like `docs/design/look/ring-2-names.webp`. Check: no inner walls, no single giant building, the inner wall with the city's glow at the top, the last gate at the bottom, about 40 clear landmarks, every one standing apart.
**→ Stop. Show both pictures. Build nothing on a map they haven't seen.**

**Step 3. The rules.** First the clean table for three chapters. Then places and roads, then the key, the Fading Map, the light, the dangers, with simple stand-ins for enemies and boss. A test for every rule. A computer player like `tests/ward-plan.ts`, and a tool like `ward-odds.ts`. Set the numbers with hundreds of practice games.
**Aim:** one hero opens the gate in 80 to 90% of games, bigger crews in 93% or more, usually on night 4 to 6. Also count how many turns had only one sensible thing to do.
**→ Tell them the numbers. No need to wait.**

**Step 4. The 3D board.** Every place painted as its own building, two on a sheet, plus small houses and things for the ground. Then the plan, the light and the edge of the dark. Signs must not cover each other on any screen. The flat map works as well.
**→ Stop. Show the board on a phone, a laptop and a TV, and in both looks.**

**Step 5. The story.** The person at Ring 2's gate, a line for every place, something to collect, three people out at night, the small jobs, three shortcuts, and all the words.

**Step 6. Enemies and boss.** First one picture with all of them together, to choose the look. Then each one in pieces, moving. Then their real rules, and the practice games again.
**→ Stop. Show the pictures and the numbers.**

**Step 7. The film.** Forty to sixty seconds, four lines by the narrator, played when the gate opens, alone, with friends and on the TV. It can be skipped, and watched again at the gate.
**→ Stop. Show the film before it goes into the game.**

**Step 8. The check.** Everything in [part 12](#12-running-and-testing), on six screens, both looks, alone and shared, with an old saved game and a new one. Update the Rules pages, `docs/rules/big-board.md`, `docs/later.md`, `docs/checklist.md`, `docs/resume.md` and the README. Write a short report: what you built, what you tested, what you couldn't, and what looks weak.
**→ Stop. Another model (Claude, if the person agrees) reviews your branch. The person decides when it goes live.**

### When is Ring 3 finished?

- [ ] It feels like a different place from Rings 1 and 2, with a new way to find the key
- [ ] Everything in the table of part 7 is there
- [ ] A player who reads nothing knows what to do next, from the line on screen
- [ ] No turn where nothing useful can be done
- [ ] Alone, with three heroes and with nine players, it's fair and doesn't drag
- [ ] New and Legacy look, phone to TV, touch to controller
- [ ] Nothing secret reaches a friend's device, or a public file
- [ ] Games saved before your change go on without trouble
- [ ] Rings 1 and 2 and the Market play exactly as before, and all the old tests pass
- [ ] The person has seen and liked the map, the board, the monsters and the film

### Two prompts to begin with

*Adapted from the ones that worked for Ring 2. Not tried yet. Fill in what your plan says.*

**The map,** with `map-ring-2.png` attached:

> The attached picture is the map of Ring 2 of my game, a walled district around a city with a small man-made sun. Create an image, wide 16:9: the map of RING 3, the next district farther out, in exactly the same rough hand-carved woodcut style, line weight, high bird's-eye three-quarter view, scale of buildings and dark empty surroundings, but a completely different place. It is a whole town that lived from books: print shops, paper makers, binders, small libraries, record houses, reading gardens and the homes of clerks, abandoned and silent. At the top centre, small and far away, stands the outside of the inner city wall with one open arched gate and a low warm glow behind it. The town lies on one gentle open slope. *(What divides it in three parts.)* At the bottom a tall outer wall with towers curves across the whole picture, with one shut gate at the bottom centre. The only walls are these two big ones. Spread about forty clearly separate landmarks evenly over the town, with pale worn paths between them and open ground around each one: *(your list)*. Loose blank pages lie about and drift in the air. No water, no people, no crosses, no text, no letters, no numbers, no border.

**A sheet with two buildings,** in the same chat, with a finished sheet such as `art/source/full/stage/ward-07.png` attached:

> Create the next sheet for the same town, wide 16:9, in exactly the same woodcut style, inks, line thickness, viewing angle and light from the upper right as the attached sheet, on a flat solid magenta #FF00FF background. *(The colour of stone and roofs.)* Only TWO SEPARATE pieces side by side, large and full of fine detail, filling the height, well apart, not touching each other or the edge. LEFT: *(piece)*. RIGHT: *(piece)*. Each one is complete from roof to doorstep, no ground, no grass, no shadow under it. No crosses, no people, no text, no letters, no numbers, no border.

---

## 15. After Ring 3

The full list is [later.md](later.md). None of it starts without the person's word.

| What | What is known |
|---|---|
| **Feedback on Ring 2** | Comes from the person's agents. It goes before anything new |
| **More for Ring 1** | Gemini designed the Table Setter, the Scrap Collector and the Long Table (huge, can't be fought), and three things to do: light the cold oven, deliver lost letters, ring the watchman's bell |
| **Ring 4** | The first giant, one huge monster that all heroes fight at the same time. A first design exists: `ring-4.md` beside Ring 3's |
| **Rings 5 to 10** | Each bigger, stranger and worse than the last. Designs exist for 5 and 6 |
| **The larger story** | One story across all rings, and its endings. The outline is in the private folder |
| **The blazing sun** | Lights farther than a bright one. Needs stronger gems from farther rings |
| **The view of the whole world** | All the rings at once |
| **Accounts and save slots** | Signed in: 3 single-player and 5 shared games. Not signed in: 1 and 2. Cloudflare's own database, D1, and probably "Sign in with Google". **Talk it through before building** |
| **Voices for the gods** | Google AI Studio, like the narrator |
| **A small known fault** | In a window 780 wide, the Pause button is partly off screen on the last page of a shared game |

---

## 16. Traps we fell into

**Working with the person**

- Building on a map before they saw it. It had to be painted again
- Making something new look worse for a while, "just as a placeholder". Never swap a look they like for a placeholder
- Long technical answers. They skip them

**The game**

- A number that seems fair on paper often isn't. Only hundreds of practice games show it
- Searching is the dull part. A bad roll must still give something: a clue, a sound, a step
- Bosses with too many hits drag. Things that happen as it loses are more fun than more health
- Boss moves tied to the end of a round were mostly skipped, because fights are short. Tie them to hits
- A rule that makes a lone hero wait or lose a turn hurts far more than it does in a crew

**The code**

- `ring === 2 ? … : …` hides Ring 1 behind the "else". See part 14
- After changing `ring-plan.ts` or `ward-plan.ts`, run `node tools/art-prep/ring-land.ts`. A test fails if you forget
- Road lengths in `LENGTH` are checked against the painting. Work them out with `lengthOf(road(a, b))` from `world.ts`
- After adding new picture files, the running dev server may not see them. Save a file that imports them, or start it again
- Tools that start a new game must set `godmarket.tutorial`, or they meet the question about the tutorial. `browser.mjs` does it for you
- `look.mjs` works only on the dev server. For the live game use `first-board.mjs <screen> <address>`
- A hidden browser tab stops drawing. That isn't a fault in the game
- The computer can be ten times slower when hot. Test again before you blame the code
- Some files have Windows line endings. Keep what a file has, or every line shows as changed

**Pictures and films**

- Gemini drifts towards Egypt with giant statues, and towards kimonos with a red robe and a white face
- A new chat can lose the attached picture. If nothing comes after three minutes, start again
- "Animate" under a picture makes only a small GIF. "Create video" makes a real clip
- In a clip, people can turn round, double or walk the wrong way. Look at every second before you use it

---

## 17. Pages that are out of date

These are kept for their reasons, not their facts:

| Page | What to know |
|---|---|
| [big-board.md](rules/big-board.md) | Ring 1's chapter in full, and what holds everywhere. Ring 2 is in [its own plan](design/ring-2-plan.md). Some numbers may lag behind the code |
| [art-bible.md](art/art-bible.md) | The look is right. Words such as "terrace", "deeper" and "the sea closes in" are from before 26 December. The table of enemies is only the first three |
| [monsters-brief.md](design/monsters-brief.md) | Written before the rules about districts and distance |
| [graphics-plan.md](design/graphics-plan.md), [gates-plan.md](design/gates-plan.md) and the other plans | Each says at the top that it's built. The code is what counts |
| [creative-direction.md](design/creative-direction.md) | Good for the feeling. Some details are older than the 3D boards |
| `../Godmarket-gemini/antigravity/` | Gemini's old jobs and designs. The brief there is finished |

---

## 18. Every document, and what it is for

| Read | For |
|---|---|
| **[This page](HANDOVER.md)** | Everything at once |
| [design/ring-2-plan.md](design/ring-2-plan.md) | **The model for your plan** |
| [resume.md](resume.md) | The builder's diary: what was done last, with file names |
| [later.md](later.md) | What comes next, in order |
| [checklist.md](checklist.md) | What is finished |
| [rules/big-board.md](rules/big-board.md) | The rules in full |
| [tech/architecture.md](tech/architecture.md) | How the code is put together, and why |
| [tech/online.md](tech/online.md) | Shared games and the server |
| [art/art-bible.md](art/art-bible.md) | How it looks |
| [art/prompts.md](art/prompts.md) | Every picture prompt that worked, and what we learned |
| [design/creative-direction.md](design/creative-direction.md) | How it should feel |
| [design/screens.md](design/screens.md), [design/phone-plan.md](design/phone-plan.md) | Buttons and layouts |
| [design/enemies-plan.md](design/enemies-plan.md), [traps-plan.md](design/traps-plan.md), [finds-plan.md](design/finds-plan.md), [choices-plan.md](design/choices-plan.md), [market-plan.md](design/market-plan.md) | Why the rules are as they are, with test results |
| [playtests/how-to-test.md](playtests/how-to-test.md) | Playing the game by command |
| [playtests/round-5.md](playtests/round-5.md), [round-6.md](playtests/round-6.md), [round-7.md](playtests/round-7.md) | What testers said, and what was done |
| [design/opening-script.md](design/opening-script.md), [opening-shots.md](design/opening-shots.md) | The opening film |
| `private/story/` | **Secret.** Only on the person's computer |
