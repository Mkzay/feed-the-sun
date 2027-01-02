# Where we stopped

*Brought up to date 30 December 2026. Written so a new chat, or a new helper, can carry on.*

## Where things stand

- **The look is decided** (28 December): the new boards stay, with the life of the old maps in them. The six things that do it: the sun and city in view, light that falls into black, full ground, quiet roads, the wall all round, and cool stone with red roofs. Every new ring gets the same six.
- **The new look is published**, 28 December, on `main` and on godmarket.pages.dev.
- **The order after that** is on [the checklist](checklist.md): heroes, gods, enemies and the boss, then the user's testing feedback. Everything else waits in [To be done later](later.md).
- **All nine heroes are painted in pieces and published**, 28 December. They stand and walk on both boards as figures, with a pale paper edge.
- **All nine gods are painted in pieces**, 28 December. They rise in front of their temples when somebody visits. `src/stage/carved/god.ts` says how each one is put together, `god-visit.ts` calls them up. `python tools/art-prep/carved_stage.py gods:vessa` cuts one again. A god who is closed tonight, and the old flat map, still use the portrait in the box.

## Next jobs, in this order, no approval needed

**Playing at once is published**, 29 December, the game and its server together. Whenever `server/` or `src/engine/` change, publish both at the same time, because an old server and a new game don’t understand each other.

Groups 1 and 2 of [the feedback](playtests/round-5.md) are done: broken things, playing at once, votes, chat and the big screen’s line. What is left, in the order the user agreed:

1. *Done and live, 29 December:* the left side, place cards and Market signs. `src/ui/board/outcome.ts` writes the line that says what just happened.
2. *Done and live, 29 December:* the boss, bad mornings, and a dark that matters. `CHAPTER` in `src/engine/board.ts` holds the numbers: `wall` and `middle` (the three parts of Ring 1), `sooner`, `ember`, `mercy`, `least` and `boss`. While the gate is shut, `edge` counts those parts, not rings. `tests/dusk.test.ts` checks the rules, and `node tools/playtest/nights-odds.ts <crew> <games> [slip]` measures whole chapters.
3. *Done and live, 29 December:* the enemies and the boss in moving pieces. `src/stage/carved/foe-builds.ts` says how each one is put together, `foes.ts` moves them, and `python tools/art-prep/carved_stage.py foes:turned` cuts a sheet again. They share one list with the heroes in `people.ts`. Look at one with `node tools/playtest/solo-scene.mjs beside-9 phone <folder>`, at all of them with `foes`, and at the boss with `queue`, `queuehit` and `queueend`.
4. *Done and live, 29 December:* heroes and enemies smaller than the houses, on TV and desktop only. The size is in `people:` in `src/stage/carved/deep.ts`, the spacing in `little` and `snug` in `src/ui/board/board.ts`.
5. *Done and live, 29 December:* saved games move to feedthesun.pages.dev by themselves. `src/platform/move.ts`, `tests/move.test.ts` and `node tools/playtest/move-house.mjs` after a build. Gemini tested it in Chrome and Edge, so it’s finished.
6. *Done, 29 December:* the looks and the speed, all eleven fixes of [the plan](design/looks-and-speed-plan.md), plus reloading, deleted games and the list of games with friends. How it works now:
   - The places of Ring 1’s houses and trees are worked out beforehand, in `src/stage/carved/art/ring-land.json`. After a change to `ring-plan.ts`, run `node tools/art-prep/ring-land.ts`; `tests/ring-land.test.ts` fails if you forget
   - `src/ui/board/stride.ts` holds the walking pace, and the blink that skips the middle of a long walk
   - `src/platform/here.ts` remembers where a reload goes back to, and `rooms.ts` beside it keeps the games with friends
   - To measure again: `start-speed.mjs`, `freezes.mjs`, `walk-speed.mjs`, `walk-smooth.mjs`, `reload.mjs`, `reload-together.mjs`, `rooms.mjs`, `games.mjs` and `looks.mjs`, all in `tools/playtest/`
7. *Done and live, 29 December:* the fixes from the last play reports, all in [round 6](playtests/round-6.md). Gems: `THIN`, `SHARE`, `cleared` and `untried` in `src/engine/board.ts`, checked by `tests/endless.test.ts` and measured by `node tools/playtest/gem-share.ts`. Chat: `src/ui/board/chat.ts`, one for the waiting room and the game. Results that wait: `reading` and `readNext` in `src/ui/board/board.ts`. The map in a covered window: `flatten` and the timer in `src/stage/stage.ts`, tested by `node tools/playtest/black-map.mjs`. A key on the last action: `LATE=1 MODE=remote PRESS=search,read node tools/playtest/scene.mjs lastkey low,phone none <folder>`. The user's agents play again now; their feedback comes next.
8. *Done and live, 29 December:* everything from [round 7](playtests/round-7.md), and buttons that can be pressed on every screen. The rules are in [screens.md](design/screens.md), and every new screen must follow them.
   - `node tools/playtest/fit.mjs <screens> <folder> <heroes>` measures the buttons on any of the 25 screens in `SCREENS` in `browser.mjs`. `MARKET=1` does the Market. With six heroes on a phone it calls some cards off screen: that row slides sideways, so it's fine
   - `node tools/playtest/press.mjs <screen>,<screen>` presses every button in a shared game while a friend moves
   - `DROP=1 SHOTS=<folder> node tools/playtest/together-bot.mjs phone,muse tv 1` plays a whole shared night, and one player leaves and comes back
   - Going into the dark with a gem: `darkToll` in `src/engine/board.ts`, tested by `tests/gloom.test.ts`. Coming back: `comeBack` there and `left` in `server/src/room-logic.ts`
9. **Then the new opening.** The user likes [the script](design/opening-script.md). [The shots](design/opening-shots.md): all 21 pictures are ready (`art/source/full/film-*.png` and the rings we already had). The first whole film was cut on 30 December with `tools/film/cut.py` (`shots`, then `join`; the top of the file says how): six Gemini clips from `art/source/film/`, the other fifteen shots moved by the tool. **The user likes the pictures: change nothing there (30 December).** They did not like the made sound or the old Kokoro voice. The new music is `art/source/film/music.mp3`, by Gemini; `cut.py` moves each part of it to its shot by itself (`MEET`), also when the voice changes the timing, and `cut.py sound <work folder> <film>` changes only the sound. The new voice comes from Google AI Studio, `aistudio.google.com/generate-speech` (Gemini 3.8 Flash TTS, free there with no key chosen). Each line gets its own feeling in words, and `<short pause>` and `<long pause>` work. Designing a new voice costs money, so use the ready ones. The user chose Enceladus. The ten lines are `art/source/film/voice/line-1.wav` to `line-10.wav`; `PACE` in `cut.py` sets the quiet round each line and when the second picture comes, and `CLEAR` how far the voice stands above the music. The film with the voice was made on 30 December. Next, once the user has seen it: into the game, alone and with friends: `src/ui/intro.ts`, `INTRO` in `src/content/board-text.ts`, a new `godmarket.intro` key, and an upright version for phones. After the main checklist: `docs/later.md` from the top, first the story of Ring 1 together with the user, then Gemini's monsters for Ring 1, then Rings 2 and 3. The donation button is `src/ui/support.ts`, on the home screen only. On 29 December, late, the user said to finish the pictures and the film together and show them the film, then make a new voiceover. What we learned from the first two clips is at the end of the shots page. The Download button opens a save window that the user must answer. The film has to end on the rings from above, with the sun in the middle.

**New players: steps 1 and 2 of [the plan](design/new-players-plan.md) are live,** 29 December. Step 1: `src/ui/board/todo.ts` writes the line that says what to do now, `room.film` on the server keeps track of who still watches, and `tools/playtest/opening-together.mjs` checks it. Step 2, the tutorial: `src/ui/board/practice.ts` holds the night and its fixed dice, `src/ui/tutorial.ts` opens it and asks once, and `tools/playtest/tutorial.mjs` and `tutorial-together.mjs` play it on every screen. Robots that start a new game set `godmarket.tutorial`, or they meet the question.

No shared test games with the user’s people until the user says so.

The browser pane changes its size by itself, so read `innerWidth * devicePixelRatio` first and choose the parts to fit. When Gemini says it is overloaded, press Redo and then “Try again”.

**How to collect a picture without the Download button:** in a 984 by 675 window, show the picture at its real size (divide by `devicePixelRatio`, which is often 1.25) in four parts, at (0,0), (360,0), (0,81) and (360,81). Zoom into each one so the browser saves it, then join them: `TILES=<the session's tool-results folder> python tools/art-prep/gemini/join-tiles.py market-goods 1344 756 0,0,<tail> 360,0,<tail> 0,81,<tail> 360,81,<tail>`. The tail is the last 6 letters of each saved file.

## Where we are now, 2 January 2027

**Rings 1, 2 and 3 are published live (`e991f21`).**
- **Ring 3 (`ARCHIVE`):** `src/engine/archive.ts`, `src/content/archive.ts`, `src/content/ending-3.ts`, `src/stage/carved/archive-plan.ts`, 41/41 custom buildings + 3 custom filler houses + all 3 custom street props (`archive-23`: `bookcart`, `paperstack`, `ironpost` — zero aliases left). Monsters (`archive-ruler`, `archive-bookmark`, `archive-redacted`, `archive-boss`) are cut directly from the approved `art/source/full/ring-3-enemies-look.png`. Ending film *"A name on the card"* (`ending-3`) now uses custom painted woodcut stills (`film-3-drawers.png`, `film-3-snow.png`, `film-3-beyond.png`) + 8 animated Reading Lamps on `map-ring-3.png`, plays on boss defeat, and replays from the open Archive Gate (`RING=3 node tools/playtest/ending-together.mjs` passes 12/12 on TV + 2 phones). Only the 4 optional Google AI Studio voice lines (`end3-1..4.wav`) remain. Tests: `tests/archive.test.ts`, `tests/ending-3.test.ts`.
- **780×602 shared end-screen fix:** `.bd-need` pins Pause to the right when `.bd-goal` is hidden, and `.bd-bared`/`.bd-dawn` panels leave top-bar space with Chat beside Pause (`board.css`).
- **Balance verified (2 Jan 2027):** Ring 3 `R` 88% (night 6.1), `RBL` 93% (night 7.6), `RBLP` 100% (night 4.5); Ring 2 `R` 98%, `RBL` 100%; 0 stuck across all 200 simulated games.
- **Guild Hall RPG Character Sheet:** `src/ui/board/sheet.ts` renders the full dossier (rank track, core stats, base powers, ranks, shard sockets, relics, active deals & sold prices, Cursed/Blessed status) right inside the Guild Hall.
- **Tier 1 Tactical Choices & Cursed/Blessed:** close-fight Press Through / Brace & Expose, Read the Street, Ring 3 Listen, Boss Distract; round-based `curse`/`bless` (`FATE = { rounds: 2, huntBonus: 2 }`), 2d6 high/low rolls, 5-place Cursed hunting, `cleanse` action (co-op free + helper Blessed, solo free in light / rest / 1 gem), and `BOARD.size[4..9].actions = 3`. Tests: `tests/fate.test.ts`, `tests/playtest-fixes.test.ts`.
- **Design reviews:** [power-rings-and-3d-review.md](design/power-rings-and-3d-review.md) (Rings 4–9) and [tactical-choices-review.md](design/tactical-choices-review.md).
- **Live Worker:** deployed at `fab19ccd-72ae-41d5-9a9e-bcc23a5a43b8` prior to Step 7/8 polish.

**Ring 2 is published,** 30 December, the game and its server together. [The plan](design/ring-2-plan.md) says what it is and why.

- **Ring 2's rules:** `WARD` and `s.ward` in `src/engine/board.ts`; `told(s)` says which ring's chapter is on. The words, signs and marks are in `src/content/ward.ts`. Tests: `tests/ward.test.ts`
- **Ring 2's map:** the full painting is `art/source/full/map-ring-2.png`, the game's is `public/art/map-2-ward.webp`, and `tools/art-prep/ward-dark.py` paints which part of the town goes dark first
- **Ring 2's 3D board:** `src/stage/carved/ward-plan.ts` says where everything stands, `ward-builds.ts` which painting belongs to which place, and `plans.ts` holds what differs from Ring 1. After a change to `ward-plan.ts`, run `node tools/art-prep/ring-land.ts`. It loads after the other two boards and only when Ring 2 is open; until then the painted map shows. `deep.ts` adds it (`addWard`)
- **To play Ring 2 yourself:** `npm run dev`, then http://localhost:5178/?ring=2 (add `&crew=RBL` to choose heroes), and Continue. It adds one saved game and touches no other. `src/platform/try-ring.ts`, never in the published game
- **To play Ring 2 by computer:** `tests/ward-plan.ts` chooses the moves, and `tools/playtest/ward-bot.mjs` presses the real buttons with it. Scenes in `solo-scene.mjs`: `ward`, `rounds`, `matron`, `wardlamp`, `warddark`, `wardroads`, `wardgate`
- **Ring 2's story:** the seven sleepers, the clues, Greta and the people at night are in `src/content/ward.ts` and `finds.ts`, their rules in `src/engine/ward.ts`, tested by `tests/ward-story.test.ts`. Scenes: `wardbed`, `wardfolk`, `wardgreta`, and `foes` and `bed` in `ward-look.mjs`
- **Ring 2's enemies and boss:** `bearers`, `nurse`, `roller` and `visiting` (scene `wardboss`). `tools/playtest/ward-odds.ts` measures whole chapters: 92 % of crews of one open the gate, bigger crews all do
- **Ring 2's film:** `tools/film/ending_2.py` (the top says how); it uses `ending.py` and writes `src/content/ending-2.ts`. The bell and Nell are real clips by Gemini. The bridge is moved by the tool: in its clip half the people walked the wrong way, and the day’s videos were used up. A new clip can go in as `art/source/film/end2-bridge.mp4`, then draw that shot and `game` again. Test: `RING=2 node tools/playtest/ending.mjs` and `ending-together.mjs`
- **Publishing:** the server hides the Matron's route from friends' devices, so the server has to go out together with the game

- **Two films, one player:** `src/ui/intro.ts` plays the opening (`playIntro`) and the end of Ring 1 (`playEnding`). The files are in `public/film/`. The words and times are written into `src/content/film.ts` and `ending.ts` by `tools/film/cut.py game` and `tools/film/ending.py game`; change them there
- **The nine names:** the places are `KEEPSAKES` in `src/engine/clues.ts`, the words are `src/content/queue.ts`, the rules are tested by `tests/names.test.ts`. Names found are kept in `godmarket.queue` on the device
- **The legacy look:** `look` in `src/platform/settings.ts`, and `relook` in `src/ui/board/board.ts` changes over at a quiet moment
- **To test again:** `tools/playtest/ending.mjs`, `ending-together.mjs`, `two-looks.mjs`, and the scenes `keepsake`, `nine`, `bossnames` and `gatenames` in `solo-scene.mjs`

## Good to know

- Ring 1 and the Market are carved boards in the main game (`src/stage/carved/`). `localStorage` key `godmarket.flat` set to 1 shows the old flat maps. `tools/playtest/carved-walk.mjs` plays a few real steps with photographs, and `load-time.mjs` measures loading.

- This computer slows down a lot when it’s hot (a 1-second test can take 15). Check with one browser at a time before blaming the game. `late-board.mjs` tests a board that loads too late.
- After adding new picture files, save `src/stage/carved/market-world.ts` again, or the running dev server won’t notice them.
- The game runs on this computer with `npm run dev`.
- `node tools/playtest/look.mjs <screen> <folder> [ring|market]` photographs a board at every closeness, and times it. Other programs on this computer can make it several times slower.
