# How the game is built

*For whoever works on the code next, including future you.*

## The one rule

**The rules of the game know nothing about the screen.** `src/engine/` takes a game state and an action, and returns the new state plus a list of what happened. The screens, sound, vibration and log all play from that list. This is what lets the game move to other technology later.

```
player presses → platform/input → ui/game → engine (state + action → new state + events)
                                      ↓
                    ui, stage and audio play the events in order
```

## Folders

| Folder | What it does |
|---|---|
| `src/engine/` | Rules, numbers and dice. No browser code. Runs anywhere JavaScript runs |
| `src/content/` | All names, story lines and explanations, and where the places sit on each map |
| `src/platform/` | Mouse, touch, keyboard, controller and TV remote; settings; saving |
| `src/stage/` | The living pictures: one WebGL2 shader for light, silt, embers, sea, enemies and the ink wipe |
| `src/audio/` | Music and effects made in code. Hear every sound on its own at `/tools/sound-room.html` while `npm run dev` is running |
| `src/ui/` | Menus, Rules, Characters, Settings, and `game/` for play |
| `src/styles/` | `base` (type, colour, shared parts), `menus`, `rules`, `play`, `board`, `nights` (mornings, omens, endings) |
| `public/` | Finished art, the carved typeface and the logo |
| `art/source/` | Original pictures. `full/` holds the best-quality masters |
| `tools/` | Art preparation, typeface cutting, balance and play-testing |
| `tests/` | Rules tests |
| `src/online/`, `server/` | Playing together: the connection, and the server that runs shared games. See [playing together](online.md) |
| `prototypes/` | The first one-page prototype, kept for reference |

## Useful commands

| To | Run |
|---|---|
| Play | `npm run dev`, then open http://localhost:5178 |
| Check the rules | `npm test` |
| Make the finished version | `npm run build` (goes to `dist/`) |
| Photograph every screen on one device | `node tools/playtest/screens.mjs <folder> phone` |
| See if digging, listening and burning gems are real choices | `node tools/playtest/moves-odds.ts 200 "RB wise wise wise"` |
| Let robots play and look for freezes | `node tools/playtest/bot.mjs` |
| Compare plans, to see if one always wins | `node tools/playtest/plans.mjs` |
| Print the paper rules again | `node tools/rules-pdf.mjs docs/rules/test-rules.pdf` |
| Play-test by hand or with an agent | See [how to test](../playtests/how-to-test.md) |

## Decisions, and why

| Decision | Why |
|---|---|
| Web technology first | One build plays on phones, tablets, computers and TVs. Changes show at once, with no app store |
| No interface framework | The interface is small and hand-made. Fewer parts to break or update |
| One shader for all places | Every scene gets the same light, sea and movement, so new art only needs a flat picture |
| Enemies are drawn by the shader | They stand in the same light and sea as the place, and can be cut apart |
| Story waits go through `pauseFor()` | The clock stops while any other page is open, so Pause really pauses |
| One input system | A screen says what can be pressed. Focus, controller, remote and touch follow for free |
| Focus areas | `data-zone` marks a map or list. Arrow keys stay inside it unless `data-exit` allows that direction, so focus never jumps somewhere odd |
| There is one game | The menu only opens `src/ui/board/`. The older one-night and three-night game (`src/ui/game/`, `src/engine/engine.ts` and its nights) is parked: nothing opens it. `src/engine/board.ts` holds the game's rules and numbers, `board-map.ts` its places and paths, `src/ui/board/` its screens (`omens.ts` has each omen's sign and picture). Everything an omen, step or gift changes goes through a few functions there (`law`, `carry`, `actionsOf`, `prize`, `oddsAt`), so no screen holds a rule number. Teamwork is there too: `callable`, `opening`, `watcher`, `guards`, `partners` and `trail` (the one-enemy rule). Pictures are always loaded from a full address (`src/ui/art.ts`): a relative one inside a CSS variable breaks once the game is built. Walks: `pathTo` in `src/engine/board-map.ts` picks fewest actions, then the shortest road, using `LENGTH`. If you move a road in `src/content/world.ts`, update `LENGTH` too; `tests/walking.test.ts` tells you which one is wrong. `journey` turns a walk into one smooth line. `src/content/world.ts` says where every place sits on its painting (`MAPS` for the rings, `SQUARE` for the Market, with a wide and an upright painting), so a new painting only needs new points there. It has its own save, so it can't harm the main game |
| A chapter is one part of the saved game | `chapter` in `src/engine/board.ts` holds the key's place, clues, boss and gate. Its numbers are in `CHAPTER`, what each clue rules out is in `src/engine/clues.ts`, and the words are in `src/content/clues.ts`. A test proves that every hiding place can be worked out. Games saved before chapters have `chapter: null` and still end after three nights |
| Finds and small jobs are part of the chapter | Where they can be is in `src/engine/clues.ts`, their numbers are in `FINDS` and `CHAPTER`, and their words are in `src/content/finds.ts` and `src/content/jobs.ts`. Clue distances use the old roads only (`board-map.ts`), so an open shortcut never makes a clue wrong |
| The game knows a good moment | `moment()` in `src/engine/board.ts` says when calling or guarding is wise, and why. The gold button and the test players both ask it, so they never disagree |
| Lessons end by doing | `src/content/lessons.ts` holds the six. Each says what finishes it, and `data-lesson` hides whatever hasn't been taught yet. They only start in the Market on a first night, so they can never appear in the middle of a saved game |
| Small screens get a short card | `briefly()` in `src/ui/board/board.ts`. It is used at 560 wide or 480 high and below, and "More" shows the full card |
| Each saved game has its own place | `src/platform/games.ts`. The first is `godmarket.board`, the name from when there was only one, and the rest are `godmarket.board.2`, `.3` and so on. A finished game removes itself. A save that can't be read is left alone, never written over. Lessons, tips and settings belong to the player, not to one game. Check it with `node tools/playtest/games.mjs phone,laptop` |
| A place can say where a direction leads | `data-right="3:0"` and the like, for when the nearest thing is always something else |
| Rule numbers in one file | `src/engine/rules.ts`. Tests check how often a simple plan wins, so a change that breaks the balance shows at once |
| Old saves are repaired on loading | `src/platform/save.ts` fills in whatever an older version did not have. `tests/save.test.ts` opens real old saves to prove it |
| Tonight's numbers come from `law(state)` | An omen changes a few numbers for one night. Ask `law()` instead of reading `RULES` directly, or the omen will be ignored |
| Saved after every action | A closed app or dead battery never loses a game |
| Dice come from a saved seed | Reloading can't change a bad roll, and a bug can be replayed exactly |
| Sound made in code | Nothing to license, and it can react to play. A composer can replace it later behind the same `sound()` and `music()` calls |

## Where it can go

| Goal | Route | Changes needed |
|---|---|---|
| iPhone, iPad, Android | Wrap the finished web build with Capacitor | Icons, store pages, developer accounts |
| Windows, Mac, Steam | Electron or Tauri | A window shell, Steam features |
| Samsung and LG TVs | Tizen and webOS web apps | Packaging, testing on real sets. Remote buttons are already handled |
| PlayStation, Xbox, Switch | Rebuild the screens in Godot or Unity | The rules, numbers, words, art and layout carry over; the interface is rewritten. Console makers must approve you as a developer |
| Online multiplayer | Built as an early test, for two or three. See [playing together](online.md) | Four to nine players, secret deals, and an optional sign-in |

The engine's actions and events are plain data, so they can already be sent over a network or saved as a replay.
