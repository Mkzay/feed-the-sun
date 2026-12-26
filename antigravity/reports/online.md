# Online play — connection only (Job 4)

Branch: `gemini/online` (started from `main`)

## 1. What I made, and which files changed

Built the online room server, client helper, on-device QR code maker, and a plain 3-panel test page (1 big screen + 2 phones). No game screens or engine files were changed.

- **One hero per player:** each seated player gets exactly one hero. A display screen (TV or laptop) watches without taking a hero seat.
- **Rooms:** 5-character codes made from 25 unambiguous characters (`ACDEFGHJKMNPQRTUVWXY34679` — no `0/O`, `1/I/L`, `2/Z`, `5/S`, `8/B`). QR codes are drawn as SVG right on the device with no outside website.
- **Two ways to play:** `table` (TV/laptop shows board, phones act as controllers) and `remote` (everyone on their own screen).
- **Authoritative rules:** the server imports `newBoard`, `legal`, and `play` straight from `src/engine/board.ts` (never copied). It checks every move against `legal`, checks hero ownership, and rejects stale simultaneous crew moves safely.
- **Cloudflare Workers + Durable Objects:** one SQLite-backed `GameRoom` per room using WebSockets with the Hibernation API (idle connections cost zero duration). State is saved to SQLite before broadcasting.
- **No peeking:** `seed`, `chapter.key`, `keys`, unknown `finds.spoon`, future `omens`, `relicDeck` order, and future god `offers` are stripped before sending to any screen.
- **Private message channel:** persisted per recipient in SQLite and replayed on reconnect; never sent to other players or displays.
- **Dropped connections:** each device keeps one random opaque token in storage (`src/online/identity.ts`, hashed with SHA-256 in `server/src/auth.ts`). Losing signal keeps the hero seat; others can keep playing, and reconnecting reclaims the exact same hero. No accounts, emails, or personal info are collected.
- **Ready to grow past 3 heroes:** the room protocol, roster, and seats accept any list of hero IDs (tested with 9 players).

**Files added:**
- `src/online/protocol.ts` — shared message types, room codes, safe `PublicBoardState`
- `src/online/identity.ts` — swappable device token provider (`crypto.getRandomValues`, works on HTTP LAN)
- `src/online/qr.ts` — self-contained ISO/IEC 18004 QR encoder (Byte mode, ECC M, versions 1–10)
- `src/online/client.ts` — `createOnlineClient` (create, join, leave, disconnect, reconnect, move, private notes, listeners)
- `src/online/index.ts` — barrel exports
- `server/package.json`, `server/.gitignore`, `server/tsconfig.json`, `server/tsconfig.client.json`, `server/wrangler.jsonc`
- `server/src/auth.ts` — swappable token-to-playerId module and nickname cleaner
- `server/src/room-logic.ts` — pure room rules, ownership checks, sanitiser, private inbox logic
- `server/src/room-do.ts` — SQLite Durable Object (`GameRoom`) with WebSocket Hibernation
- `server/src/index.ts` — Worker router (`/api/rooms`, `/api/rooms/:code`, `/ws/:code`, static assets)
- `server/src/test-app.ts`, `server/public/index.html`, `server/public/style.css` — plain test bench (Big Screen + Phone 1 + Phone 2) and single-phone view (`/?join=CODE`)
- `server/tests/room-logic.test.ts` — 10 unit tests
- `server/tests/live-wrangler.mjs` — live WebSocket integration test against `wrangler dev`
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
   - Click **Join** on **Phone 1** and **Phone 2** (each uses its own separate token, so they get different heroes).
   - Click **Start game** on the Big Screen.
   - Try clicking **Drop signal** on Phone 2, keep making moves (and send a **Private note**) on Phone 1, then click **Reconnect** on Phone 2 to reclaim the same hero and see the note arrive.
   - Click through legal moves until the game ends (`Status: ended`).
3. **Real phone on the same Wi-Fi:** open `http://192.168.1.9:8787/?join=CODE` (or scan the QR code when the big screen is opened at `http://192.168.1.9:8787/`). If Windows Firewall blocks port `8787`, allow Node.js on Private networks.

## 3. What I tested, and what I couldn't

**Tested:**
- `server/` unit tests (`npm test`): **10/10 passed** — look-alike-free room codes, joining (1 hero per player, display takes no seat, 9-hero roster scaling), full room, disallowed moves, somebody else's hero, dropped player + reconnect to same hero, two moves at the same moment (same-god buy conflict and stale `endRound`), zero secret leaks (`seed`, `chapter.key`, `keys`, unknown `spoon`, future `omens`, `relicDeck`), private messages, QR matrix/SVG structure, and a full 2-player game to `end`.
- `server/` typecheck (`npm run typecheck`): passed both Worker and browser client tsconfigs.
- Live `wrangler dev` WebSocket integration test (`node tests/live-wrangler.mjs`): passed end-to-end against the real local SQLite Durable Object — room creation, display + 2 players, Phone 3 rejected with `room_full`, `not_your_hero` rejection, simultaneous buy conflict (1 won, 1 rejected), private note delivery isolated from display, drop/continue/reconnect with inbox replay, full game to `ended`.
- Headless Chromium on `http://localhost:8787/`: created room with QR code, joined both phones, dropped Phone 2, played Phone 1 and sent a private note while Phone 2 was away, reconnected Phone 2 to Bearer with the note shown, played to `Status: ended`, zero console/page/network errors.
- Root repo checks: `npx tsc --noEmit`, `npm test` (148/148), and `npm run build` all passed.

**Could not test:**
- Scanning the generated SVG QR code with a physical phone camera (verified structure in tests and visually in a screenshot).
- Real Cloudflare production deployment, multi-hour Durable Object hibernation wake-ups, or real-world mobile latency.
- Connecting from a physical phone over local Wi-Fi (depends on firewall settings).

## 4. Anything weak, unfinished, or needing a decision

**Small limits to know about:**
- If a player drops out during a blocking prompt (`fight` or `pain`), any connected player is allowed to answer it so the room never stalls. Ordinary `dive` moves stay tied to the away player's hero.
- While the room server accepts any roster size (tested with 9 heroes), the game rules in `src/engine/board.ts` currently support only `R`, `B`, and `L`, so starting a game checks for those IDs.
- The test bench is intentionally plain and does not hook into the real game board screens.

### Choices for you

| Question | Options and trade-offs |
|---|---|
| **Simultaneous vs taking turns** | `src/engine/board.ts` already lets heroes act in any order during a round, and this server supports acting at the same time safely (conflicts are rejected cleanly with the latest state). **Simultaneous** feels faster and lively at a table, with a tiny chance of two people tapping the same god or `End round` at once (handled safely). **Strict turns** feels calmer and easier to follow for new players, at the cost of waiting while one person thinks. I'd recommend simultaneous during `dive` with an optional "pass the lantern" prompt during `bargain`. |
| **Invite code only vs sign-in too** | **Invite code only (built now):** zero build/hosting cost, no personal data, instant join by QR code; downside is players can't see their match history across devices if they clear browser storage. **Adding sign-in later:** adds ~1–2 weeks of UI/auth work (passkey, email link, or OAuth) plus a small user database (e.g. D1, free at small scale). Because identity is isolated in `src/online/identity.ts` and `server/src/auth.ts`, you can launch with invite codes and swap in sign-in later without rewriting the room server. |
| **Estimated monthly Cloudflare cost** | Using SQLite Durable Objects + WebSocket Hibernation (idle open sockets pay \$0 duration). Estimate assumes ~30–60 min games, ~100–200 moves per game:<br>• **10 players/mo:** **\$0** (Workers Free plan covers 100k DO requests/day and 13k GB-s/day).<br>• **100 players/mo:** **\$0–\$5** (still fits easily in Free limits if spread out; **\$5/mo** Workers Paid base plan gives headroom and removes daily caps).<br>• **1,000 players/mo:** **~\$5/mo** (Workers Paid includes 1M DO requests/mo and 400k GB-s/mo; even several thousand games a month with hibernation stays inside the \$5 base allowance, with overages at \$0.15/M requests and \$12.50/M GB-s). |

## 5. Anything needed from a file I wasn't allowed to change

Nothing needed to finish this job. Later, when connecting online play to the real game:
- `src/ui/board/` and lobby screens will call `createOnlineClient` from `src/online/`.
- To go past 3 players in real games, `src/engine/` will need more hero IDs and rules beyond `R`, `B`, and `L`.
