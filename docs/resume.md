# Where we stopped

*27 December 2026, 10:10. Written so a new chat can carry on. Delete this page when both jobs are done.*

## Waiting for the user

**[The trap plan](design/traps-plan.md) and its three picks.** Build nothing until they say yes. When they do:

- The trial is in `tools/playtest/trap-trial/`: `engine.patch` (rough changes to `src/engine`, not fit for the real game), `odds.ts.txt` (the practice games) and `results.txt`. To run it, copy the project somewhere else, apply the patch there and rename the `.txt` files.
- Two things the trial showed: enemies must also find their way round shut roads, and roads are best picked from those that make at least 12 trips longer, with 2 of the 4 from those that put 3 or more places farther from the gate.
- Still to check: crews of three with the points system, crews of four to nine, and the other heroes.
- The server uses the same rules, so it must be deployed after the engine changes.

## Next job, no approval needed: two temples and the street goods

The picture limit on the user's own Gemini account resets at 10:49 on 27 December. Never use the "another account" account.

| Chat | What to ask for again | Save as | Then run |
|---|---|---|---|
| [Paper Theatre Ships](https://gemini.google.com/u/1/app/f320c4cfa514c920) | The last message there: the temple of debts (left) and the temple of the stopped hour (right) | `art/source/full/stage/market-temple3.png` | `python tools/art-prep/carved_stage.py market:temple3` |
| [Paper Theatre Buildings](https://gemini.google.com/u/1/app/a9585631251544aa) | The last message there: eight street goods | `art/source/full/stage/market-goods.png` | `python tools/art-prep/carved_stage.py market:goods` |

Both prompts are already in the chats, so copy and send them again. If a chat is gone, the temple prompt is: a grand ancient temple of deep oxblood red stone with giant brass scales between its pillars, and one of pale grey broken stone with a cracked clock face, side by side on flat magenta #FF00FF.

**How to collect a picture without the Download button:** in a 984 by 675 window, show the picture at its real size in four parts, at (0,0), (360,0), (0,81) and (360,81). Zoom into each one so the browser saves it, then join them: `TILES=<the session's tool-results folder> python tools/art-prep/gemini/join-tiles.py market-goods 1344 756 0,0,<tail> 360,0,<tail> 0,81,<tail> 360,81,<tail>`. The tail is the last 6 letters of each saved file.

Afterwards: look at the Market, run `node tools/playtest/market-board.mjs <screen> <0 to 3>` on a few screens, remove `market-scales.png`, tick the item in the checklist, and save to GitHub.

## After that

The nine heroes, then the gods, the enemies and the boss, as in [the checklist](checklist.md).

## Good to know

- The game runs on this computer with `npm run dev`. The test boards are at `/prototypes/carved-stage/index.html` and `market.html`.
- `SHOTS=<folder> node tools/playtest/corner.mjs laptop "~,=name" "market.html"` takes a photo of a board.
