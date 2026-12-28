# Playing together: how it works

*An early test, 26 December 2026. For whoever works on it next. The rules for players are in [the rules](../rules/big-board.md#playing-together).*

## The short version

A small server on Cloudflare runs the same rules as the game (`src/engine/board.ts`). Every phone and screen asks it before anything happens, and it tells each one only what that player may know. Nobody can change the dice, peek at the key's place, or move a friend's hero.

```
a press on a phone → src/online/client.ts → server/src/room-do.ts → room-logic.ts → the engine
                                                                           ↓
              every screen shows the move ← a "state" message with what happened
```

## Where things are

| File | What it does |
|---|---|
| `src/online/protocol.ts` | Every message, and the limits. Both sides use it |
| `src/online/client.ts` | One phone's connection. It reconnects by itself |
| `src/online/server.ts` | The server's address. If `LIVE` is empty, the live game shows Multiplayer as "Not open yet" |
| `src/ui/online-screen.ts` | "Play together": making a game, typing a code, the waiting room |
| `src/ui/board/net.ts` | A shared game as the board sees it. It keeps changes in order until the board has shown them |
| `src/ui/board/board.ts` | The one board for everybody. `net` is empty in a game alone |
| `server/src/room-logic.ts` | Who may do what: playing at once, when a round ends, votes, chat, being ready, friends who are away, lost heroes. No Cloudflare code, so it is easy to test |
| `server/src/room-do.ts` | One room on Cloudflare: connections and saving |
| `server/src/quota-do.ts` | How many rooms one device, or one internet address, can make in an hour |

## Decisions, and why

| Decision | Why |
|---|---|
| The server plays every move | A phone can't cheat, and all screens always agree |
| Secrets are blanked, not left out | The board keeps its shape, so the same screens can draw it. The dice seed, the key's place, coming omens, the relics' order, tomorrow's gifts, the traps in the streets and the shut roads nobody has found never leave the server |
| "Still here" is the plain word `ping` | Cloudflare answers it by itself. The room sleeps, nothing is saved, and the free allowance lasts longer |
| Limits count by device and by internet address | A device code can be made up. The address is only kept as a scrambled number |
| A wrong code stores nothing | Guessing codes can't fill the server |
| A room lasts 7 days after the last move | Long enough to finish on another evening |
| Shared games are not in "Your games" | They live on the server. The phone only remembers the code |

## Run it

| To | Run |
|---|---|
| Install the server's tools, once | `npm install` in `server/` |
| Start the server | `npm run dev` in `server/`. The game finds it on port 8787 |
| Test the rules of a room | `npm test` in `server/` |
| Test a running server | `node server/tests/live-wrangler.mjs` |
| Let robots play a shared game | `node tools/playtest/together-bot.mjs phone,laptop tv 2`. Add `DROP=1` and one of them loses the connection |
| See somebody lose a hero and choose another | `node tools/playtest/lost-hero.mjs phone` |

To use another port: set `ROOM_PORT` for the robots, and `localStorage['godmarket.port']` in a browser.

## On the internet

Live since 27 December 2026 at `https://godmarket-online.mkzay.workers.dev`, on Cloudflare's **free plan**. If a day's free allowance runs out, shared games stop until the next day. Nothing is ever charged.

| To | Run, in `server/` |
|---|---|
| Update the server after changing its code, **or the rules in `src/engine/`** | `npx wrangler deploy` |
| Check the live server | `ROOM_SERVER=https://godmarket-online.mkzay.workers.dev node tests/live-wrangler.mjs` |
| Take it down | Empty `LIVE` in `src/online/server.ts` and save to GitHub. Multiplayer then says "Not open yet" |

**Saving to GitHub updates the game, but not the server.** When the rules change, do both, or the phones and the server will disagree.

## Secrets

Hidden goals, kept gems and a god's whisper live in the game state under `hidden`. The server never sends a player anyone else's: `sanitizeState` removes them from the state, and `heardIn` removes secret moves and events from what just happened. The big screen gets none of them. When the chapter ends the engine sets `bared`, and from then on everyone gets everything.

Secret moves never change who is ready.

## Everybody plays at once

There are no turns. Any player can send a move for their own hero at any time, or for a hero whose player is away. The server ends the round itself, in `endRounds`, as soon as `holding(room)` is empty: no connected player has a hero with moves left. Players can't send `endRound`.

- **Somebody goes quiet.** When they are the only thing the round waits for, they have 45 seconds (`QUIET_MS`). The `more` message starts it again. After that the round goes on without them, and any move brings them back.
- **A fight that needs an answer.** Only the hero in it is asked. Everyone else plays on through `src/engine/aside.ts`, which leaves that fight alone.
- **Votes.** In the morning and at dawn most votes win. Once somebody has voted, the others have 20 seconds. A tie feeds the sun.

## Trying one moment

`node tools/playtest/scene.mjs whisper phone,laptop tv pictures` opens a shared game at a chosen moment on real screens, with a small server of its own. The scenes are at the bottom of that file.
