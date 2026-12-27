# Where we stopped

*27 December 2026, 10:10. Written so a new chat can carry on. Delete this page when the job is done.*

## Where things stand

The user's limit was running out, so work stopped here on 27 December, just after 12:25. Everything is saved and pushed.

- **Live:** the finished Market (all nine temples, street goods), and boards that load late now change over by themselves.
- **Painted, not cut out yet:** the Bearer in twelve pieces, `art/source/full/stage/bearer-parts.png`. The pin places still need measuring, like `BODY` in `tools/art-prep/carved_stage.py`.
- **Not painted yet:** Lacuna, the Warden, the Surety, the Gambit, the Prism, the Lull and the Heir.

## Remind the user first: old look or new look?

On 27 December the user watched a multiplayer game on the TV with the **old flat painted maps**, and said they "actually looked pretty good". Nothing is decided. The choices they named:

- **A mix** (what they lean towards): keep the new boards, and add the things they liked in the old maps.
- **Make the two look more alike.**
- **Go back to the old maps.** They think this may not be a good idea after all these changes.

They will test the new boards a lot first, then give their full feedback. **When they are back, remind them of this and ask what they liked in the old maps.** Don't remove the old maps or their paintings before they decide. The old maps are still in the game: set the `localStorage` key `godmarket.flat` to 1 to see them, so both can be compared side by side.

### What the user said about the two pictures (27 December)

Pictures: [the old map](design/look/old-map.webp) and [the new board](design/look/new-board.webp).

- **New:** "nice in the sense that it's more 3D", "actually looks very nice", takes the whole screen, "the buildings are more real". But it has fewer details.
- **Old:** "looks more alive". Better details, but not high quality. They can't name what it is: maybe the colour, or how different the buildings look.

Claude's reading of why the old map feels alive (not yet agreed by the user):

1. **The sun and the city are in view.** The old map has one bright thing to look at, with the Market's doors behind the wall. The new camera looks down, so neither shows.
2. **Light falls away into black.** The new board is one even sandy tone, so nothing stands out.
3. **The ground is full.** Clusters of small houses, courtyards, walls, wells and boats touch and overlap. On the new board single buildings stand apart on empty ground.
4. **The roads are quiet.** The new roads are bright, thick and yellow, and pull the eye from the buildings.
5. **The wall goes all the way round**, so it reads as one city. The new one shows it only in two corners.
6. **Colour:** cool grey-green stone, with red roofs and warm lamps as the only bright spots.

**Suggested mix:** keep the new board, its sharp buildings and the full screen, and bring those six things over. Try it on Ring 1 first and show the user one picture before touching the Market.

Also seen in the new picture: the School's name sits behind the ring buttons on the right.

## Next jobs, in this order, no approval needed

1. **Paint the other seven heroes in pieces.** Attach one picture with the hero's portrait on the left and `ravener-parts.png` on the right. The prompt that worked is under "The Bearer in pieces" in `docs/art/prompts.md`; change only the hero's own details. If Gemini says it hit a limit on tools, ask again in the same chat with one short sentence.
2. **Find out why the user's TV game showed the old maps.** On 27 December the user watched a multiplayer game on a TV and the new boards were not there. Multiplayer opens the same board as single player (`startBoard` in `src/ui/board/board.ts`), and nothing in the code gives a TV or a watcher the old maps on purpose, so suspect the loading: a board that took over 20 seconds left the whole game flat. That is fixed since 12:17, but **not yet proven on a TV game**. An old page left open is the other suspect.
3. **Make the heroes walk on the boards, in single player and multiplayer.** `src/stage/carved/ravener.ts` is the pattern.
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
- `SHOTS=<folder> node tools/playtest/corner.mjs laptop "~,=name" "market.html"` takes a photo of a board.
