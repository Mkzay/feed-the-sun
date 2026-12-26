# Gemini's jobs: sound, pictures, living pictures and online play

*26 December 2026. Someone else (Claude) is changing the rules and the board screen at the same time. These four jobs were chosen because they don't need those files.*

Do them in this order. Finish one, tell the person, and wait for their yes before the next.

| Job | Branch | What it is |
|---|---|---|
| **1. Sound** *(done, and the person likes it)* | `gemini/sound` | Better music, action sounds and cinematic sounds |
| **2. Pictures** | `gemini/pictures` | Paint the water out of two maps, and paint the scene where the gate opens |
| **3. Living pictures** | `gemini/living` | A small test: Ring 1 with depth, light and fog, and one hero who moves |
| **4. Online play** | `gemini/online` | Rooms that friends join with a code. The connection only, no game screens |

## Set up your own copy

Run these from the project folder. Never switch branches inside the main folder: Claude is working there.

```
git worktree add "../Godmarket-gemini" -b gemini/sound main
cd "../Godmarket-gemini"
npm install
npx vite --port 5180
```

Then open http://localhost:5180. Leave ports 5178 and 5179 alone, because Claude uses them. For each later job, start its branch from `main` inside your own copy: `git switch -c gemini/pictures main`.

## House rules

1. **Never push, and never merge into `main`.** Pushing `main` publishes the live game, and pushing another branch may put a preview online. Commit on your own branch only. Claude checks the work and merges it when the person says so.
2. **Only change the files your job lists.** You may read everything else.
3. **Never change these:** `src/engine/`, `src/ui/board/`, `src/content/`, `src/styles/`, `tests/`, `index.html`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `docs/checklist.md`. If a job seems to need one, write down what you need and carry on without it.
4. **Commit as the person's own git identity.** Don't add any AI as an author or co-author.
5. **Don't spend money, create accounts, sign in anywhere new, or accept terms.** Stop and ask first.
6. **Never print or save a password, token or key.**
7. **Use plain, short words** in anything a player or the person will read.
8. **Be honest in your report.** Say what you tested, what you didn't, and what sounds or looks weak.

Before you call a job done, `npx tsc --noEmit`, `npm test` and `npm run build` must all pass in your copy.

## The world, in short

- It's a dark, hand-carved world. One city is still lit, by a sun that eats gemstones.
- Around it is a **sea of darkness. It is not water.** Never write or draw waves, foam, boats at sea or drowned people as if it were.
- The places outside the city are **Ring 1, Ring 2** and so on, and they go **outward**. Never say terrace, deeper or underground.
- Enemies are **sad first, frightening second, with no gore**. They used to be neighbours.
- `docs/world/opening-story.md` is safe to use. `docs/world/brief.md` holds the story's secret: never put it in game words, picture prompts, file names or sounds.

---

## Job 1: Sound

**You may change:** `src/audio/`, a new folder `public/sound/`, a new page `tools/sound-room.html`, and your report. In `src/ui/intro.ts` you may change sound and music calls only.

**How it works today:** every sound is made in code, in `src/audio/synth.js`. The game asks for one with `sound('name')`, and sets the music with `music({ market, deep, city, sea, threat, theme, depth })`. **Keep every existing name and these calls working exactly as they are.** Then a better sound is heard at once, with no other file changed.

### What to make

1. **Music.** Today it repeats every 47 seconds. Make it last at least three minutes before it repeats, for the title, the Market, Ring 1 and danger. It must still blend between those moods while people play.
2. **The sounds heard most,** in 3 to 5 versions each, so they don't get tiring. The game should pick a different one each time: `step`, `dice`, `tap`, `gem`, `win`, `hurt`, `enemy`, `nothing`.
3. **New sounds** for moments that borrow another sound today. Use exactly these names, and Claude will connect them:

| Name | The moment |
|---|---|
| `clue` | The crew finds a clue about the key |
| `key` | The gate key is found |
| `bossWake` | The boss stands at the gate: a silent queue of people who all turn round |
| `bossHit` | One of the queue is set free. Relief, not violence |
| `bossSteps` | Somebody steps out of the line towards you |
| `bossAsks` | It asks for something to eat, and pushes the hero back |
| `bossFalls` | The last one goes home. Quiet and sad |
| `gateOpen` | A huge gate opens for good. The biggest moment in Ring 1, 5 to 7 seconds |
| `guestTakes` | The Hollow Guest takes a gem from you |
| `turnedSlows` | The Turned Away slows you down |
| `dig` | A hero digs under a floor for more gems |
| `listen` | A hero listens to an enemy, and it leaves in peace |
| `spendGem` | A hero burns a gem for strength |

4. **Cinematic sound for the opening.** Ten painted scenes with a narrator. Give each scene its own background sound. The narrator must always be easy to hear.

### Rules for sound

- Made in code, or recordings you are sure can be used in a **game that is sold**. For each recording, list where it came from and its licence. If you aren't sure, don't use it.
- No sound may start before the player has pressed something, because phones block it.
- The Music and Effects volume settings must still work.
- Keep all new recordings under 4 MB together. Use a format that also plays on iPhones.
- Nothing may be much louder than the rest, and nothing may clip.

**Also make `tools/sound-room.html`:** a simple page with a button for each sound and each music mood, so the person can listen without playing the game.

**Done when:** every old name still plays, every new name plays, the sound room works, and the report lists what changed.

---

## Job 2: Pictures

**You may change:** `art/source/full/` (new files only), `public/art/map-0.webp`, `map-0-tall.webp`, `map-1.webp` and their `-sea` files, `tools/art-prep/levels.py`, and your report.

Read `docs/art/art-bible.md` and Art tests 16 and 17 in `docs/art/prompts.md` first. They hold the style, and the prompts that worked.

### What to make

1. **Ring 1 without water.** Edit `art/source/full/map-ring-1.png`. The waves outside the wall become a sea of darkness, like the one in `opening-04-edge.png` and `title-dark.png`. The canals and puddles inside the wall become dry stone channels, with darkness lying in them. The boats can stay, stranded and dry.
2. **The Market without water,** wide and tall: `map-market.png` and `map-market-tall.png`. The flooded houses outside the wall now stand in darkness.
3. **The gate opens.** A new picture, 16:9, and a tall one for phones: Ring 1's great outer gate standing open for the first time, seen from behind three small travellers, with a dark road going outward. Hope and dread together. This is the end of the chapter.

### Rules for pictures

- **Nothing on the maps may move.** Every building, road, bridge, gate, shrine and wall stays in the same spot at the same size, because the game puts its buttons on top of them. Lay the new map over the old one to check.
- Save new masters as **new files** (`map-ring-1-dark.png`, `map-market-dark.png`, `map-market-tall-dark.png`, `gate-opens.png`, `gate-opens-tall.png`). Never overwrite or delete an old one.
- `levels.py` makes the game's maps and the `-sea` files, which tell the game where the dark may creep in. Point it at the new masters, and keep the output sizes the same.
- Never put the game's name or the story's secret in a prompt, and never let the picture tool draw words.
- One of the gods, Ilien, never has a face. Another, Vessa, never has a mouth.
- Show the person each picture and get their yes **before** putting it in the game.

**Done when:** the person has approved each picture, and both maps look right in your copy at phone, laptop and TV size, with every button still on its building.

---

## Job 3: Living pictures, a small test

The person feels that still paintings may not be enough. This job answers one question: **does the game feel more alive if the paintings move?** It is a test page, not a change to the game.

**You may change:** a new folder `prototypes/living-ring/`, with its own page, code and pictures, and your report. **Nothing else.** Start from the Job 2 branch, so you have the new map: `git switch -c gemini/living gemini/pictures`.

### What to make

1. **Ring 1 in layers.** Take the approved map from Job 2 and cut it into 4 to 6 layers, such as the sky and sun, the city, the far houses, the near houses, the outer wall, and the darkness. Paint in what was hidden behind each one. The layers slide a little against each other as the camera moves, so the ring has depth.
2. **Light and weather.** The sun flickers and throws light. Lamps glow. Low fog drifts between the layers. The dark outside the wall moves slowly, like something breathing. It isn't water.
3. **One moving hero:** the Ravener, from `art/source/full/ravener.png`. Cut the painting into parts and bring it to life: standing and breathing, walking, one attack, and being hurt.
4. **A switch between "still" and "living"** on the same page, so the person can compare them.

### Rules for this test

- **Keep the painted, hand-carved look.** It must still look like the same game. No smooth 3D, and no new art style.
- Use code and free tools only. Some animation tools need an account or money, so don't use them. If you think one is worth it, explain why in your report.
- It must run smoothly on an ordinary phone, with less than 6 MB of pictures. If the player's device asks for less motion, keep everything still.
- Stop at one ring and one hero, even if it goes well.

**Done when:** the person can open the page on a computer and a phone, switch between still and living, and decide. In your report, say how much work one more ring and one more hero would be, how large the files are, and what looked wrong.

---

## Job 4: Online play, the connection only

**You may change:** a new folder `server/` with its own `package.json`, a new folder `src/online/`, and your report. **Nothing else.** Connecting it to the real game screens comes later, and Claude will do it.

### What to make

1. **Rooms.** One person starts a room and gets a short code. Leave out letters and numbers that look alike. Friends join with the code, or with a QR code made on the device, not by an outside website.
2. **Two ways to play:** everyone in one room, with a TV or laptop showing the board and phones as controllers; and friends far away, each on their own screen.
3. **The server runs the game.** Build it for Cloudflare Workers, with one Durable Object for each room, using WebSockets. **Import** the rules from `src/engine/board.ts`. Never copy or change them. They are `newBoard`, `legal` and `play`: a state and an action go in, and a new state and a list of events come out. They will keep changing, so don't rely on small details.
4. **The server checks every move.** You can only move your own hero, and only make a move that `legal` allows.
5. **No peeking.** Never send the dice seed or the key's hiding place to any device. Leave room for private messages to one player, because secret deals come later.
6. **Dropped connections.** A player who loses signal comes back to the same hero. If a friend is away, the others can carry on.
7. **A small part for the game to use,** in `src/online/`: start a room, join, leave, send a move, and hear about changes. No screens.
8. **A plain test page** inside `server/`, with one big screen and two phones, to prove it works.

### Rules for online play

- **Run it on this computer only,** with `npx wrangler dev`. Don't sign in to Cloudflare and don't put anything online.
- **No accounts yet.** The person hasn't decided. A player is only a random code saved on their device. Keep that in one place, so sign-in can be added later.
- The game has three heroes today and may have nine players later, so don't fix the number at three.
- Don't collect names, email addresses or anything else about players. A nickname is enough.
- Write tests: joining, a full room, a move that isn't allowed, somebody else's hero, losing the connection and coming back, and two moves at the same moment.

### Choices to bring to the person, not make yourself

| Question | What to explain |
|---|---|
| Does everyone act at the same time, or take turns? | How each would feel, and which is safer. The rules already let heroes act in any order within a round |
| Invite code only, or a sign-in too? | What each one costs to build and to run |
| What would it cost each month? | With 10, 100 and 1,000 people playing |

**Done when:** a full game can be played on the test page with one big screen and two phones, one phone can drop out and come back, and all the tests pass.

---

## Your report

Write `antigravity/reports/sound.md`, `pictures.md`, `living.md` or `online.md` for each job, and commit it on that branch. Keep it short:

1. What you made, and which files changed.
2. How to try it, step by step.
3. What you tested, and what you couldn't.
4. Anything weak, unfinished or needing a decision.
5. Anything you need from a file you weren't allowed to change.

Then tell the person the branch name, and stop.
