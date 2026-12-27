# Where we stopped

*27 December 2026, 10:10. Written so a new chat can carry on. Delete this page when the job is done.*

## Next job, no approval needed: the nine heroes

The Market is finished: nine temples, stalls, houses and street goods. Next, paint each hero in parts, like the Ravener in `art/source/full/stage/ravener-parts.png`, so they can walk and fight on the boards (`src/stage/carved/ravener.ts`). Then the gods, the enemies and the boss, as in [the checklist](checklist.md).

Paint only with the user’s own Gemini account, never "another account".

**How to collect a picture without the Download button:** in a 984 by 675 window, show the picture at its real size (divide by `devicePixelRatio`, which is often 1.25) in four parts, at (0,0), (360,0), (0,81) and (360,81). Zoom into each one so the browser saves it, then join them: `TILES=<the session's tool-results folder> python tools/art-prep/gemini/join-tiles.py market-goods 1344 756 0,0,<tail> 360,0,<tail> 0,81,<tail> 360,81,<tail>`. The tail is the last 6 letters of each saved file.

## Still to check, after the last paintings

The user asked on 27 December to publish first and check these later: a full shared night with a TV and two phones on the new boards (`SHOTS=<folder> node tools/playtest/together-bot.mjs phone,phone tv 1`, with `npx wrangler dev --port 8787` running in `server/`), and the dark coming right up to the wall.

## Good to know

- Ring 1 and the Market are carved boards in the main game (`src/stage/carved/`). `localStorage` key `godmarket.flat` set to 1 shows the old flat maps. `tools/playtest/carved-walk.mjs` plays a few real steps with photographs, and `load-time.mjs` measures loading.

- This computer slows down a lot when it’s hot (a 1-second test can take 15). Check with one browser at a time before blaming the game. `late-board.mjs` tests a board that loads too late.
- After adding new picture files, save `src/stage/carved/market-world.ts` again, or the running dev server won’t notice them.
- The game runs on this computer with `npm run dev`. The test boards are at `/prototypes/carved-stage/index.html` and `market.html`.
- `SHOTS=<folder> node tools/playtest/corner.mjs laptop "~,=name" "market.html"` takes a photo of a board.
