# Online play — connection only (Job 4)

Branch: `gemini/online` (started from `main`)

## 1. What I made, and which files changed

Built the online room server, client helper, on-device QR code maker, and a plain 3-panel test page (1 big screen + 2 phones). No game screens or engine files were changed.

- **One hero per player:** each seated player gets exactly one hero. A display screen (TV or laptop) watches without taking a hero seat.
- **Rooms:** 5-character codes made from 25 unambiguous characters (`ACDEFGHJKMNPQRTUVWXY34679` — no `0/O`, `1/I/L`, `2/Z`, `5/S`, `8/B`). QR codes are drawn as SVG right on the device with no outside website.
- **Two ways to play:** `table` (TV/laptop shows board, phones act as controllers) and `remote` (everyone on their own screen).
- **Authoritative rules:** the server imports `newBoard`, `legal`, and `play` straight from `src/engine/board.ts` (never copied). It checks every move against `legal`, checks hero ownership, and rejects stale simultaneous moves safely.
- **Ready-gate for crew actions:** `endRound`, `setOut`, `nextNight`, `finish`, and `stop` wait until every currently connected player says they are ready. Snapshots include `ready` so everyone sees who is ready, and any player can take their ready vote back (`unready`).
- **Host/display start & server seeds:** only the host player or the big screen can start the game. Client `start` messages containing `seed` are rejected — the server always chooses its own seed. (Optional `seed` remains only in the pure unit-test helper `startRoomGame`.)
- **Silent phone detection & timeouts:** clients send a regular heartbeat ping every 10 seconds. The room Durable Object marks any player away after 30 seconds without a ping/frame, closes the stale socket, and immediately re-checks ready votes so nobody waits on an away player.
- **Lobby cleanup:** in the lobby, a player who stays away for 60 seconds loses their seat, freeing their hero, and the next player becomes host. In-game away seats are preserved so friends can reconnect to the same hero.
- **No peeking:** `seed`, `chapter.key`, `keys`, unknown `finds.spoon`, future `omens`, `relicDeck` order, future god `offers`, and **`kinds` for any place not in `seen`** are never sent to any device.
- **Room lifetime, rate limit, & note cap:** inactive rooms are deleted after 7 days via Durable Object alarms (SQLite rows wiped and alarm cleared). A separate SQLite `DeviceQuota` Durable Object limits each device to 5 new rooms per hour (`HTTP 429` after that). Private notes are capped at 2,000 characters (`message_too_long`).
- **Safer auto-reconnect:** failed automatic reconnects in `src/online/client.ts` emit `network_error` and schedule retry without any unhandled Promise rejection.
- **Private message channel:** persisted per recipient in SQLite and replayed on reconnect; never sent to other players or displays.
- **Ready to grow past 3 heroes:** the room protocol, roster, and seats accept any list of hero IDs (tested with 9 players).

**Files added/updated:**
- `src/online/protocol.ts` — shared constants, message types, `ReadyVote`, `unready`, safe `PublicBoardState`
- `src/online/identity.ts` — swappable device token provider (`crypto.getRandomValues`, works on HTTP LAN)
- `src/online/qr.ts` — self-contained ISO/IEC 18004 QR encoder (Byte mode, ECC M, versions 1–10)
- `src/online/client.ts` — `createOnlineClient` (heartbeat ping, `unready`, server-seed `startGame()`, `x-device-token` quota header, safe auto-reconnect)
- `src/online/index.ts` — barrel exports
- `server/package.json`, `server/.gitignore`, `server/tsconfig.json`, `server/tsconfig.client.json`, `server/wrangler.jsonc`
- `server/src/auth.ts` — swappable token-to-playerId module and nickname cleaner
- `server/src/room-logic.ts` — pure room rules, ready-gate, ownership checks, timeouts/eviction/expiry, `kinds` filtering, 2,000-char note cap, quota helper
- `server/src/room-do.ts` — SQLite Durable Object (`GameRoom`) with WebSocket Hibernation and alarm sweeps
- `server/src/quota-do.ts` — SQLite Durable Object (`DeviceQuota`) limiting rooms per device per hour
- `server/src/index.ts` — Worker router (`/api/rooms` with quota check, `/api/rooms/:code`, `/ws/:code`, static assets)
- `server/src/test-app.ts`, `server/public/index.html`, `server/public/style.css` — plain test bench showing ready status, undo-ready buttons, host badge, 2,000-char note limit, QR code, and single-phone view (`/?join=CODE`)
- `server/tests/room-logic.test.ts` — 15 unit tests covering every rule and all 7 fixes
- `server/tests/live-wrangler.mjs` — live WebSocket integration test including all fixes and a 3+ night 2-player game with multiple dropouts
- `antigravity/reports/online.md` — this report

## 2. How to try it, step by step

Everything runs locally with `wrangler dev`. No Cloudflare login is needed.

1. The local server is running on port `8787`. To start it again later:
   ```powershell
   cd "c:\Users\USER\Documents\Github\Shipped Projects\Godmarket-gemini\server"
   npm run dev
   ```
2. **Test bench (1 big screen + 2 phones on one screen):** open `http://localhost:8787/`
   - Choose **Table: TV + phones** or **Remote: own screens**, then click **Create room**.
   - Click **Join** on **Phone 1** (becomes host) and **Phone 2**.
   - Click **Start game** on the Big Screen or on the host phone.
   - Click **Set out into Ring 1** on Phone 1 — notice it waits and shows **Ready — Set out into Ring 1: Ada (1/2)**, and Phone 1 can tap it again to take it back. Click it on Phone 2 to enter Ring 1 together.
   - Click **Drop signal** on Phone 2, keep making moves (and send a **Private note**) on Phone 1, then click **Reconnect** on Phone 2 to reclaim the same hero and see the note arrive.
3. **Real phone on the same Wi-Fi:** open `http://192.168.1.9:8787/?join=CODE` (or scan the QR code when the big screen is opened at `http://192.168.1.9:8787/`). If Windows Firewall blocks port `8787`, allow Node.js on Private networks.

## 3. What I tested, and what I couldn't

**Tested:**
- `server/` unit tests (`npm test`): **15/15 passed**, including dedicated tests for every fix:
  1. Ready-gate waiting, showing who is ready, taking it back (`unready`), firing when all connected agree, and firing immediately when another player goes away (`setOut`, `endRound`, `finish`, `nextNight`).
  2. Non-host `start` rejected (`not_host`); host phone and display start with server-chosen seed.
  3. Silent phone timeout after 30 s without a ping marks the player away and unblocks ready votes.
  4. Lobby 60 s away eviction removes the seat, frees the hero, and promotes the next player to host.
  5. `sanitizeState` never sends `kinds` for any place outside `seen`.
  6. 7-day room expiry deletes expired rooms; per-device room limit allows 5/hour and rejects the 6th; private notes allow 2,000 characters and reject 2,001 (`message_too_long`).
  7. Failed automatic reconnect in `OnlineClient` emits `network_error` with zero `unhandledRejection` events.
  Plus room codes, 9-hero scaling, full room, disallowed moves, someone else's hero, simultaneous conflicts, secret leaks, QR matrix/SVG, and a full 2-player game.
- `server/` typecheck (`npm run typecheck`): passed both Worker and browser client tsconfigs.
- Live `wrangler dev` WebSocket test (`node tests/live-wrangler.mjs`): **passed** against real local SQLite Durable Objects (`GameRoom` + `DeviceQuota`):
  - Per-device quota blocked the 6th room with `429`.
  - Non-host start rejected (`not_host`), raw WebSocket `start` with `seed` rejected (`bad_message`).
  - 2,001-char private note rejected (`message_too_long`), 2,000-char note delivered.
  - Ready/unready/all-ready verified on `setOut`; `kinds` strictly subset of `seen` throughout.
  - **Live 2-player game reached Night 3** (`roomCode: NRU99`, **3 dropouts and 3 reconnects** across Nights 1, 2, and 3, server-chosen seed, 64 steps, zero leaks).
- Headless Chromium check on `http://localhost:8787/`: verified QR code, host tag, ready bar, undo-ready label, and both-ready transition into Ring 1 with zero console/page/network errors.
- Root repo checks: `npx tsc --noEmit`, `npm test` (148/148), and `npm run build` all passed.

**Could not test:**
- Scanning the generated SVG QR code with a physical phone camera.
- Waiting a real 7 days in wall-clock time for DO alarm expiry (verified with simulated timestamps in `sweepRoomTimeouts` and `nextDeadlineForRoom`).
- Real Cloudflare production deployment, multi-hour DO hibernation wake-ups, or real-world mobile latency.
- Connecting from a physical phone over local Wi-Fi (depends on firewall settings).

## 4. Anything weak, unfinished, or needing a decision

**Small limits to know about:**
- If a player drops out during a blocking prompt (`fight` or `pain`), any connected player is allowed to answer it so the room never stalls. Ordinary `dive` moves stay tied to the away player's hero.
- While the room server accepts any roster size (tested with 9 heroes), the game rules in `src/engine/board.ts` currently support only `R`, `B`, and `L`, so starting a game checks for those IDs.
- Room creation rate-limiting uses the device token (`X-Device-Token`) with fallback to `CF-Connecting-IP`; behind a shared NAT or without a token, players could share an IP quota.
- The test bench is intentionally plain and does not hook into the real game board screens.

### Choices for you

| Question | Options and trade-offs |
|---|---|
| **Simultaneous vs taking turns** | `src/engine/board.ts` already lets heroes act in any order during a round, and this server supports acting at the same time safely (conflicts are rejected cleanly, and crew phase switches now wait for every connected player to be ready). **Simultaneous** feels faster and lively at a table. **Strict turns** feels calmer for new players at the cost of waiting while one person thinks. I'd recommend simultaneous during `dive` with an optional "pass the lantern" prompt during `bargain`. |
| **Invite code only vs sign-in too** | **Invite code only (built now):** zero build/hosting cost, no personal data, instant join by QR code; downside is players lose match history if they clear browser storage. **Adding sign-in later:** adds ~1–2 weeks of auth UI work plus a small user database (e.g. D1, free at small scale). Identity is isolated in `src/online/identity.ts` and `server/src/auth.ts`, so sign-in can be swapped in later without rewriting the room server. |
| **Estimated monthly Cloudflare cost** | Using SQLite Durable Objects + WebSocket Hibernation (idle open sockets pay \$0 duration). Estimate assumes ~30–60 min games, ~100–200 moves per game:<br>• **10 players/mo:** **\$0** (Workers Free plan covers 100k DO requests/day and 13k GB-s/day).<br>• **100 players/mo:** **\$0–\$5** (still fits easily in Free limits if spread out; **\$5/mo** Workers Paid base plan gives headroom and removes daily caps).<br>• **1,000 players/mo:** **~\$5/mo** (Workers Paid includes 1M DO requests/mo and 400k GB-s/mo; overages are \$0.15/M requests and \$12.50/M GB-s). |

## 5. Anything needed from a file I wasn't allowed to change

Nothing needed to finish this job. Later, when connecting online play to the real game:
- `src/ui/board/` and lobby screens will call `createOnlineClient` from `src/online/`.
- To go past 3 players in real games, `src/engine/` will need more hero IDs and rules beyond `R`, `B`, and `L`.
