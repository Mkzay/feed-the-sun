# Where we stopped

*28 December 2026. Written so a new chat can carry on. Delete this page when the job is done.*

## Where things stand

- **The look is decided** (28 December): the new boards stay, with the life of the old maps in them. The six things that do it: the sun and city in view, light that falls into black, full ground, quiet roads, the wall all round, and cool stone with red roofs. Every new ring gets the same six.
- **The new look is published**, 28 December, on `main` and on godmarket.pages.dev.
- **The order after that** is on [the checklist](checklist.md): heroes, gods, enemies and the boss, then the user's testing feedback. Everything else waits in [To be done later](later.md).
- **The heroes are on the branch `heroes`**, not published yet. The Ravener and the Bearer are cut out, and they stand and walk on both boards as figures, with a pale paper edge. A hero without a figure keeps the old round picture.
- **Not painted yet:** Lacuna, the Prism, the Warden, the Gambit, the Surety, the Lull and the Heir.

## Next jobs, in this order, no approval needed

1. **Paint the other seven heroes in pieces.** All seven prompts are ready in `docs/art/prompts.md`, under “The other seven heroes in pieces”. Attach one picture with the hero’s portrait on the left and `ravener-parts.png` on the right. Then measure the pieces and pins for `tools/art-prep/carved_stage.py`, and add the hero to `BUILDS` in `src/stage/carved/ravener.ts`. `prototypes/carved-stage/heroes.html` shows them all. The game picks a new figure up by itself.
2. **Find out why the user's TV game showed the old maps.** On 27 December the user watched a multiplayer game on a TV and the new boards were not there. Multiplayer opens the same board as single player (`startBoard` in `src/ui/board/board.ts`), and nothing in the code gives a TV or a watcher the old maps on purpose, so suspect the loading: a board that took over 20 seconds left the whole game flat. That is fixed since 12:17, but **not yet proven on a TV game**. An old page left open is the other suspect.
3. **Publish the heroes**, then go through [the checklist](checklist.md) with the user **before any gameplay testing**. They asked for this on 28 December, and for no shared test games until then.
4. The gods, the enemies and the boss, as in [the checklist](checklist.md).
5. **Work through the user's feedback** as a spectator on the TV. They have it written down and will send it. The AI players' reports may come too.

Paint only with the user’s own Gemini account, never "another account".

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
