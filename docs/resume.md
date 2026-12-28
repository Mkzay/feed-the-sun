# Where we stopped

*28 December 2026. Written so a new chat can carry on. Delete this page when the job is done.*

## Where things stand

- **The look is decided** (28 December): the new boards stay, with the life of the old maps in them. The six things that do it: the sun and city in view, light that falls into black, full ground, quiet roads, the wall all round, and cool stone with red roofs. Every new ring gets the same six.
- **The new look is published**, 28 December, on `main` and on godmarket.pages.dev.
- **The order after that** is on [the checklist](checklist.md): heroes, gods, enemies and the boss, then the user's testing feedback. Everything else waits in [To be done later](later.md).
- **All nine heroes are painted in pieces and published**, 28 December. They stand and walk on both boards as figures, with a pale paper edge. `prototypes/carved-stage/heroes.html` shows them all.
- **All nine gods are painted in pieces**, 28 December. They rise in front of their temples when somebody visits. `src/stage/carved/god.ts` says how each one is put together, `god-visit.ts` calls them up, and `prototypes/carved-stage/gods.html` shows them all (`?only=vessa&take`). `python tools/art-prep/carved_stage.py gods:vessa` cuts one again. A god who is closed tonight, and the old flat map, still use the portrait in the box.

## Next jobs, in this order, no approval needed

**Not published yet** (28 December, evening): all of this is saved on the branch `feedback`. The usage limit was reached before the last checks. Still to do, in order: run `node tools/playtest/board-controls.mjs keys`, then `thumbs`, then `pad`, one at a time (two lines failed while the computer was very slow: “the Walk button walks there” and “a round ends by itself”); look at the new walking speed (`walkTime` in `src/ui/board/board.ts`; the user said heroes must not run); run `tools/playtest/together-bot.mjs phone,phone none 1` and `lost-hero.mjs`; `npm run build`; merge into `main` and push; `npx wrangler deploy` in `server/` **at the same time**, because the old server and the new game don’t understand each other; check both live.

Groups 1 and 2 of [the feedback](playtests/round-5.md) are done: broken things, playing at once, votes, chat and the big screen’s line. What is left, in the order the user agreed:

1. Show the opening in shared games, and teach first-time players while they play (notes on [the checklist](checklist.md)). Tell the user the plan first.
2. The left side, place cards and Market signs (points 16, 17, 19 to 27).
3. The boss, bad mornings, and making the dark matter more (points 28 to 33), tested over thousands of quick games.
4. The enemies and the boss in moving pieces.
5. Heroes smaller than the buildings, on TV and desktop only, once all of this is live.
6. The new address: build the move for saved games, then tell the user it is time for part 2 of `antigravity/NEW-ADDRESS.md`.

No shared test games with the user’s people until the user says so.

Paint only with the user’s own Gemini account, never "another account".

The browser pane changes its size by itself, so read `innerWidth * devicePixelRatio` first and choose the parts to fit. When Gemini says it is overloaded, press Redo and then “Try again”.

**How to collect a picture without the Download button:** in a 984 by 675 window, show the picture at its real size (divide by `devicePixelRatio`, which is often 1.25) in four parts, at (0,0), (360,0), (0,81) and (360,81). Zoom into each one so the browser saves it, then join them: `TILES=<the session's tool-results folder> python tools/art-prep/gemini/join-tiles.py market-goods 1344 756 0,0,<tail> 360,0,<tail> 0,81,<tail> 360,81,<tail>`. The tail is the last 6 letters of each saved file.

## Still to check, after the last paintings

The user asked on 27 December to publish first and check these later: a full shared night with a TV and two phones on the new boards (`SHOTS=<folder> node tools/playtest/together-bot.mjs phone,phone tv 1`, with `npx wrangler dev --port 8787` running in `server/`), and the dark coming right up to the wall.

## Good to know

- Ring 1 and the Market are carved boards in the main game (`src/stage/carved/`). `localStorage` key `godmarket.flat` set to 1 shows the old flat maps. `tools/playtest/carved-walk.mjs` plays a few real steps with photographs, and `load-time.mjs` measures loading.

- This computer slows down a lot when it’s hot (a 1-second test can take 15). Check with one browser at a time before blaming the game. `late-board.mjs` tests a board that loads too late.
- After adding new picture files, save `src/stage/carved/market-world.ts` again, or the running dev server won’t notice them.
- The game runs on this computer with `npm run dev`. The test boards are at `/prototypes/carved-stage/index.html` and `market.html`.
- `node tools/playtest/look.mjs <screen> <folder> [ring|market]` photographs a board at every closeness, and times it. Other programs on this computer can make it several times slower.
- `SHOTS=<folder> node tools/playtest/corner.mjs laptop "~,=name" "market.html"` takes a photo of a board.
