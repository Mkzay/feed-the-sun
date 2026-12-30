# Tactical Choices & Action Diversity Review

*30 December 2026. Grounded in `src/engine/board.ts`, `src/engine/rules.ts`, `src/content/text.ts`, `src/ui/board/deeds.ts`, `src/ui/board/board.ts`, `docs/design/choices-plan.md`, `docs/design/phone-plan.md`, and `docs/design/ring-3-plan.md`. Aligned with `docs/design/power-rings-and-3d-review.md` on Rank Step 3 (Rank 6 in Ring 4) and Ring 4+ Giant Boss scaling.*

**Safe to share.** Contains no story spoilers or private notes.

---

## In short

*Feed the Sun* already has a strong strategic spine (sun vs. debts vs. chest, god bargains, moving dark, district puzzles). Where it still feels flat is **moment-to-moment on a single tile**: too many turns boil down to clicking `Search` or `Fight`, rolling a single `d6`, and getting a binary **hit / miss** or **gems / nothing**.

1. **The problem is real and measurable.** In Ring 1 (`docs/design/choices-plan.md`), even after adding `dig`, `listen`, and `spend`, **76–78% of solo turns** and **69% of 3-hero turns** still have at most one meaningful non-walk choice. In Ring 3 (15,362 simulated solo turns across Ravener, Prism, Bearer, and Warden at Rank 7):
   - **35–42% of all searches** roll `"nothing"` — a completely dead action.
   - **36–42% of fights** for non-fighters (Prism, Bearer, Warden) are misses — and **nearly half of those misses (16–18% of all fights) miss by just 1**, dealing zero progress and costing 2 health.
   - `listen`, `guard`, `call`, and `dig` were used **0 times** in solo Ring 3 (and `listen` has an actual Ring 3 bug where it grants zero vault/slip progress).
2. **The fix is NOT adding 8 new buttons to the dock.** On a phone (`docs/design/phone-plan.md`), players get **one big primary button** + **one short swipeable row (`ph-rest`)**, plus the existing **post-roll decision sheet (`phase === 'fight'`)**.
3. **We propose 5 clean tactical systems** that replace binary "roll and pray" outcomes with fast, readable decisions—without breaking the 1d6 math ceiling (`need 3–7`), without slowing down 9-player co-op, and without bloating the phone tray.

---

## 1. Audit: Current Binary Choke Points

Every choke point below comes straight from `src/engine/board.ts` and `src/ui/board/board.ts`.

### A. Measured Ring 3 Telemetry (Solo, Rank 7, 15 seeds per hero)

| Hero (Solo, Rank 7) | `own()` base fight bonus | Fight Win | Miss by 1 | Miss by 2+ | Search: Gems / Nothing / Enemy | `listen` / `guard` / `call` / `dig` used |
|---|---:|---:|---:|---:|---|---|
| **Ravener** | +2 to +4 (`Devour`) | 82% | **12%** | 7% | 55% / **36%** / 9% | 0 / 0 / 0 / 0 |
| **Prism** | 0 (`crack` −2) | 64% | **16%** | 19% | 53% / **35%** / 11% | 0 / 0 / 0 / 0 |
| **Bearer** | 0 | 58% | **17%** | 25% | 47% / **42%** / 12% | 0 / 0 / 0 / 0 |
| **Warden** | 0 | 58% | **18%** | 25% | 46% / **42%** / 12% | 0 / 0 / 0 / 0 |

*(Note: Raw legal-action counts in Ring 3 look artificially high—67–87% "2+ options"—only because `pin` (`board.ts:832`) is legal on every unpinned Ring 3 tile even when the tile is neither a vault nor shimmering to fade. That is **button noise, not a real choice**.)*

### B. The Six Binary Choke Points in the Real Engine

1. **All-or-Nothing Combat (`rollFight` → `lost`, `board.ts:1074–1076`):**
   - In Ring 3, a solo hero needs **5+** (`RULES.fightNeeds[3] = 5`) and crews need **6–7+** (`+ sizeOf.tough`). A miss deals **2 wounds** (`ARCHIVE.fightWounds = 2`) and yields **zero progress**.
   - Even worse for solo play: `trip()` (`board.ts:1049`) checks `if (!alone(s))`—so a solo hero's missed fight doesn't even leave the enemy off balance for their own next action!
   - Non-fighters (Prism, Bearer, Warden, Lull, Surety) still have `own() === 0` at Rank 7, turning every fight into a coin-flip coin-toss where a 4 on `need 5` feels purely punishing.

2. **Dead "Nothing" Searches & Weak `Dig` (`case 'search'`, `board.ts:1140`; `case 'dig'`, `board.ts:1152`):**
   - Rolling `2–3` on a plain spot (or `3` on a risky spot solo) does literally nothing (`{ type: 'nothing' }`)—35–42% of all Ring 3 searches!
   - Once a spot is `empty` (`isThin`), searching again needs a **6** for 1 gem (`THIN.gems = 6`).
   - `dig` (`board.ts:1152`) only appears *after* you already found gems, and it's just a second binary d6 roll with `+1` enemy wake chance (`MOVES.dig.wakes = 1`)—there is still **no pre-roll choice** when walking onto a fresh building.

3. **Underused / Priced-Out Alternatives (`listen`, `guard`, `call`, `spend`):**
   - **`listen` (`board.ts:1153`):** Costs **2 actions** (`MOVES.listen.cost = 2`), which is an *entire round* for every hero in a 3–9 player game! Worse, in Ring 3 `listen` calls `learn(k)` (`board.ts:932`), which only handles Ring 2 (`told(s) === 2`) or Ring 1's `clue(k)` (already `found === true`). So in Ring 3, **`listen` gives zero vault discovery and zero Lost Slips**—2 actions just to despawn one foe.
   - **`guard` (`board.ts:1206`) & `call` (`board.ts:1205`):** Both are completely unavailable solo (`helpers(s, k).length > 0` and `!alone(s)`). In crews, `guard` costs 1 of your 2 actions just to shave 1 wound off a hit (2 for Bearer), so it's skipped unless someone is about to die.
   - **`spend` (`board.ts:1155`) / `fight { gem: true }` (`board.ts:1156`):** Great economic tension, but paid **upfront before rolling**. Burning a scarce Ring 3 gem to get `+2`, rolling a 1, and still taking 2 wounds feels brutal—and once `h.spent = true`, you have no fallback for the round.

4. **Boss Rounds After `fileSlip` & `readAloud` Are Spent (`board.ts:834–835, 1185–1186`):**
   - On *The Unread Index* (`ARCHIVE.gate = '3:40'`), `fileSlip` is once per hero per night (and requires finding a slip first), while `readAloud` doesn't stack (`a.readRound !== s.round`).
   - Once those two actions are spent, every remaining hero—especially non-fighters in 4–9 player crews (`need 7`, `hits 16–36`, `many: 2`) or solo non-fighters (`need 5`, `hits 6`)—falls straight back to clicking `Fight` and praying for 5s and 6s.

5. **Retreating When Hurt (1–2 HP):**
   - In Ring 3, a missed fight, an enemy strike, and unlit darkness all deal **2 HP**. Once a hero hits 2 HP, fighting is lethal and staying in darkness is lethal. Their turn collapses to a single forced walk back to a lit spot or the Market, with no defensive/tactical way to stay useful while hurt.

6. **UI Friction & "Fake" Choices (`drawActs()`, `board.ts:430`):**
   - On phones, `drawActs()` puts 1 big button on top and shoves everything else into a horizontal swipe row (`ph-rest`). Leaving `pin` visible on every safe, non-fading tile clutters that swipe strip and buries real choices.
   - Meanwhile, the game *already* has a clean, thumb-friendly **post-roll decision sheet** (`failed()` at `board.ts:1049`, `phase === 'fight'`), currently only used by Ravener (`neverFull`), Bearer (`sharedBreath`), and Nora's gift (`again`). That sheet is an untapped goldmine for tactical choices with **zero dock bloat**.

---

## 2. Five Proposed Tactical Choice Systems

All five systems obey *Feed the Sun*'s core constraints:
- **No flat `+X` power creep** (respecting the 1d6 `need 3–7` ceiling).
- **1-action tempo** (honoring `choices-plan.md`'s finding that 2-action slow moves lose games).
- **Works solo (4 actions) AND 2–9 players (2–3 actions)** without letting 9-player crews stack infinite bonuses or stall on extra popups.
- **Phone-first UI:** at most 1 extra swipe option on the tray, or reused inside existing decision sheets.

---

### System 1: "Press or Brace" on Close Misses *(Beyond Hit/Miss in Combat)*

**The idea:** Stop treating a roll that misses by **1** (a glancing blow) the same as a catastrophic miss. Instead, reuse the **existing `phase === 'fight'` sheet (`failed()`, `board.ts:1049`)** whenever a fight roll lands **exactly 1 short** (`need - (value + bonus) === 1`).

**How it works:**
- **Hit (`roll + bonus >= need`):** Clean win / boss hit, zero wounds (unchanged).
- **Close Miss (short by 1 — ~12–18% of all fights, ~45% of non-fighter misses):** Instead of auto-failing into `Take the hit`, the existing fight sheet opens with a fast **2-way tactical choice** (alongside `Shared Breath` / `Never Full` / `Again` if available):
  1. **Press Through *(At a Cost)*:** You force the hit home—the enemy falls (or you land 1 hit on the boss)—**but** you pay a real cost:
     - Take **1 wound** (even though you won), **or** on the boss, **lose 1 gem** (if you have none, take 1 wound).
  2. **Brace & Expose *(Control)*:** You do not defeat it, **but** you cut the miss damage by **1** (minimum 1 wound in Ring 2–3, 0 in Ring 1) **and** leave the enemy **Exposed** (`−2` to beat on the next attack this round or next round — **works solo too!**).
- **Bad Miss (short by 2+):** Auto-resolves immediately into normal `lost()` (no popup delay!), except `trip()` now also applies solo (`−1` to beat on your next action this round) so solo heroes aren't punished twice.

**Why it fits *Feed the Sun*:**
- **Zero new dock buttons.** Uses the exact `bd-ask` sheet players already know from `Shared Breath` and `Never Full`.
- **Zero 9-player stall.** `seenBy()` (`board.ts:104`) already lets the rest of the crew keep playing on the map while one player resolves `phase === 'fight'`.
- **Balances solo non-fighters without stat inflation.** Solo Prism, Bearer, Warden, Lull, and Surety suddenly turn their worst 4-on-`need 5` rolls into heroic, tense decisions: *"Do I take 1 wound to finish this Empty Ruler now, or Brace & Expose so my next action is a 3+?"*
- **Clean deed line (`deeds.ts`):** `"...pressed through a close fight at the Card House."` / `"...braced and exposed the enemy at the Card House."`

---

### System 2: Upgrade `Guard` → `Brace` & Fix/Co-op `Listen` *(Non-Damage Combat Actions)*

Instead of adding 4 brand-new combat stances, fix and sharpen the **two non-attack actions already in `board.ts`** so players actually press them.

#### 2A. `Guard` → `Brace` (1 action, works Solo AND Co-op)
Currently `guard` (`board.ts:843, 1206`) is hidden solo (`helpers.length > 0`) and only shaves 1 wound. Upgrade it to **`Brace`**:
- **Available on any enemy or boss tile, solo or with friends.**
- **Effect (until next round):**
  1. Reduces the next strike on you (or shields friends on your tile first, as `guard` does today) by **1 wound** (**2** for Bearer).
  2. **Anchors you against movement/control:** immune to `Procession` carry, `Bandage Roller` wrap, `Bookmark` ribbon pull, and boss 2/3 pushback!
  3. **Counter-opening:** When the enemy strikes into your `Brace` at round end, it is left **Off Balance (`−2` to beat next round)** — working **solo and for friends**.
- **Tactical payoff:** A wounded 2-HP hero or a non-fighter facing `need 5` now has a smart, non-suicidal turn: *Brace* to survive the round, hold the tile, prevent pushback/ribbon-pull, and line up an easy 3+ kill next round.

#### 2B. Fix & Reprice `Listen` (`board.ts:1153`)
1. **Fix Ring 3 bug (`board.ts:932`):** Listening to a Ring 3 enemy (`Empty Ruler`, `Bookmark`, `Redacted`) now:
   - Counts as **2 searches toward that third's Fading Vault** (matching Ring 1–2 clue progress),
   - Grants a **Lost Slip** if the hero doesn't carry one yet, and
   - **Snaps any active Bookmark ribbon** (already promised in `ring-3-plan.md`!).
2. **Co-op tempo fix (1 action with a friend, 2 actions solo):**
   - Solo heroes have 4 actions/round, so 2 actions for a guaranteed, zero-risk enemy clear + vault progress + Lost Slip is a fair trade.
   - In 3–9 player crews (only 2 actions/round), 2 actions is a whole round and almost never clicked. **Rule:** If a friend stands on the same tile (`helpers(s, k).length > 0`), `Listen` costs **1 action** instead of 2 ("Two voices calm it faster").
3. **Optional Ring 3/4 extension — `Stall / Distract` (1 action solo when hurt):** If we want solo hurt heroes to have a 1-action peaceful option too, let 1 action **Hush** a non-boss enemy for 1 round (it doesn't strike or follow at round end, letting you search or walk past next round)—only if playtests show solo players still skip 2-action `Listen`.

---

### System 3: "Read the Street" & "Search vs. Ransack" *(Beyond Roll-and-Pray Exploration)*

Remember the hard-won lesson from `docs/design/choices-plan.md`: a **2-action** careful search lost too many games (65% vs 79%). Every exploration choice must stay **1 action**.

#### 3A. Turn "Nothing" Rolls into Free Tactical Leverage ("Read the Street")
Currently **35–42% of searches** emit `{ type: 'nothing' }` (`board.ts:1148`)—pure dead air.
- **New rule (zero extra clicks, zero extra buttons):** Whenever a `search` rolls `nothing` (above `odds.enemy`, below `odds.gems`), the hero still **reads the street**:
  - **Automatic Scout:** Reveals the next search outcome (`s.shown[neighbor]`) on **1 unrevealed adjacent unsearched tile** (prioritizing non-empty spots), immediately showing the existing `TOLD` icon (gem / enemy / nothing) on the map (`board.ts:520`)!
  - **In Ring 3 (bonus flavor fit):** If all adjacent tiles are already empty/revealed, reading the empty room instead **steadies your current tile for 1 round** (won't fade at round end without spending an action on `pin`).
- **Why it works:** Zero UI clutter, zero turn slowdown, and a "Nothing" roll stops feeling like a wasted turn—it immediately hands you an **informed next move** (*"Aha, the Bookshop next door has guaranteed gems, and the Card House has an enemy—I'll step to the Bookshop and warn Ravener about the Card House!"*).

#### 3B. Replace Passive `Dig` with Pre-Roll `Search` vs. `Ransack` (1 action)
Right now, walking onto an unsearched Plain or Risky spot gives only **1 button: `Search`**.
- **Keep `Search` (Primary Big Button, 1 action):** Standard odds, quiet, safe on Quiet spots, reveals an adjacent tile on "nothing."
- **Add `Ransack` (Secondary Swipe Button, 1 action — on unsearched Plain or Risky spots):**
  - **Guaranteed 1 gem immediately** (bypasses the "nothing" band completely—life-saving when you have 1 action left and 0 gems in Ring 3 darkness!),
  - **At a real cost:** Rolls only for trouble—wakes an enemy on **`odds.enemy + 2`** (e.g., 1–4 on Plain, 1–5 on Risky), **and** in Ring 3 immediately marks the spot to **fade next round** (`a.fading.push(at)`).
- **Phone tray cleanliness:** `Ransack` only shows on *unsearched* Plain/Risky tiles, while `Dig` only shows on *already-searched* `empty` tiles—so they **never appear at the same time** (zero extra button bloat!).

#### 3C. District Props & Intentional Terrain Play (Ring 3 & Ring 4+)
Use the district's physical landmarks (`ring-3-plan.md`) so the map itself offers choices:
1. **Context-Smart `Pin` (Ring 3 UI cleanup + tactical lever):**
   - Only promote `Pin` on the tray when the tile is **a known Fading Vault**, **currently shimmering (`a.fading`)**, or **adjacent to the Archive Gate**. (Keep pinning arbitrary tiles hidden or secondary so it stops inflating fake choices!)
   - Conversely, make **Intentional Fading** explicit in card hints: letting an already-emptied tile fade resets it to unsearched, turning the Fading Map into a deliberate resource-refresh tool when Ring 3's gem pool is low.
2. **Book-Carts on the Rails (Ring 3 Medium win, reusable as district props in Ring 4+):**
   - On tiles bordering the two **Book-Cart Ways**, allow a 1-action **`Shove Cart`** when no enemy is on your tile: pushes an abandoned cart onto an adjacent road, **temporarily blocking that road for 1 round** (reusing `s.bolts` / `s.shut` pathing!).
   - *Choice:* Spend 1 action to cut off a chasing `Empty Ruler` or `Redacted` (protecting a wounded friend or keeping the Vault Grounds clear) instead of fighting it!

---

### System 4: Meaningful Non-Damage Boss & Giant Roles *(Ring 3 & Ring 4+)*

Aligned with `@systems-reviewer`: non-fighters (`Prism`, `Bearer`, `Warden`, `Surety`, `Lull`) must feel just as decisive in boss fights as Ravener—without adding stackable `+2` bonuses that break the d6 scale in 9-player co-op.

#### 4A. Ring 3 Boss (*The Unread Index*) — Two New Non-Damage Roles
Keep `fileSlip` (once/hero/night sure hit) and `readAloud` (once/round, `−2` need + stops adjacent fade). Add **two capped tactical boss moves** (max 1 of each per round across the whole crew, so 9 players can't stack them):

| Role / Action | Cost & Where | Limit | What It Does | Who Loves It |
|---|---|---|---|---|
| **Jam the Drawers** *(Disrupt)* | 1 action, at the Archive Gate (`3:40`) | Once per round (crew), usable when within 2 hits of a red mark (`m.steps` or `m.asks`) | **Blunts the next boss milestone:** cancels the adjacent fade & delays the stand-in Redacted by 1 round at 1/3 hits, OR halves/cancels the gem/pushback demand at 2/3 hits. | **Warden, Lull, Bearer** |
| **Call a Name** *(Channel)* | 1 action, at the Gate **OR** any adjacent lit Reading Lamp (1 step away!) | Once per round (crew); requires at least 1 recovered Lost Name Card (or a lit adjacent lamp) | **Grants Advantage (roll 2d6, keep highest)** to the next fight roll against the boss this round, **AND** shields 1 hero at the gate from −1 wound at round end. | **Prism, Surety, any hurt hero (1–2 HP)** |

- **Why Advantage (2d6 keep highest) instead of `+3`?** On `need 5`, `+3` turns a fight into an auto-win (2+). **2d6 keep highest** raises a `need 5` win rate from 33% to **56%** (and makes a Close Miss on 4–6 almost guaranteed—89% chance of at least a glancing blow!), keeping dice exciting without shattering the d6 cap.
- **Why allow `Call a Name` from 1 step away?** A wounded 2-HP Prism or Bearer can step off the gate onto an adjacent lit spot, avoid the boss's 2-HP end-of-round strike, and *still* spend their action decisively helping the crew!

#### 4B. Ring 4+ Giant Bosses — The 4-Role Encounter Blueprint
In Ring 4 (the first Giant fought by all heroes together, per `docs/later.md` and `power-rings-and-3d-review.md`), every Giant encounter is built around **four readable, 1-action roles** (each non-damage role capped at 1 active effect per round on the Giant so solo through 9-player scaling stays tight):

1. **Strike (Damage):** Direct attack against the Giant (or a specific exposed limb/zone). Benefits from `Exposed` and `Advantage`, and triggers **Press or Brace** on a close miss.
2. **Expose (Setup — Prism, Lacuna, Gambit):** Target a telegraphed weak spot / glowing joint (1 action, no dice or safe check) → sets `Exposed` (`−2` need on next Strike) or reveals which zone the Giant will sweep next round.
3. **Anchor (Protection — Bearer, Warden, Heir):** Hold ground at a Giant zone (1 action) → absorbs or cancels one of the Giant's multi-hero sweeps (`many: 2–3`) and prevents knockback for everyone on that zone.
4. **Disrupt / Feed (Control — Lull, Surety, anyone with district items):** Interrupt a telegraphed Giant catastrophe (delaying its red-mark trigger by 1 round), or channel a lit lamp/offering into the Giant to score a non-combat milestone hit (like `fileSlip` / warm loaf / awakened sleeper).

**How this scales cleanly Solo (4 actions) vs. 9-Player Co-op (2 actions/hero):**
- **Solo (4 actions):** A solo non-fighter combos roles in one turn—e.g. **Expose (1)** → **Anchor/Brace (1)** → **Strike (1)** → **Strike or step back (1)**—never forced into blind `need 5` spam.
- **9-Player Co-op (2 actions each):** Because `Expose`, `Anchor`, and `Disrupt` cap at **1 active bonus per round (or per zone)**, the crew naturally splits jobs instead of all 9 heroes clicking `Fight` or stacking `+10` bonuses: 2 heroes Anchor/Disrupt, 1–2 Expose/Channel, 3–4 Strike, and 1–2 keep lamps lit / clear adds!

---

### System 5: Hero-Specific Tactical Branches *(Rank Step 3 / Rank 6 in Ring 4+)*

Aligned with `@systems-reviewer` (#13): Ring 3 stays the breather (`Kept Name` + Chest 10→14, staying Rank 7), and **opening Ring 4's gate unlocks Rank 6 / Step 3**.

At Rank 9–7, several heroes already have flat stat upgrades (`Devour +4`, `Borrowed Past +2`, `Wide Shoulders +2 HP`). **Step 3 should NOT be another passive `+1`.** Instead, every hero unlocks a **signature tactical branch**—a distinct *decision* that makes playing that hero feel completely different from clicking `Fight`:

| Hero (Path) | Step 3 Name *(Draft)* | Signature Tactical Choice (Instead of Just Clicking `Fight`) | Quiet Cost *(Tone)* |
|---|---|---|---|
| **The Ravener** *(Hunger)* | **Feast or Share** | On any win or boss hit, choose: **Swallow** (heal 1 or keep +1 Devour, forfeiting gems) **or** **Tear Loose** (drop +1 extra gem onto the tile for a friend's light / chest). | *You measure friends by what they carry.* |
| **The Bearer** *(Mercy)* | **Step Between** | Once a round (free or 1 action), **Intercept** the next trap, dark toll, or enemy/boss strike targeting any hero within 1 step—converting each wound you absorb into **+1 free action or Exposed** for that saved hero. | *Their bruises fade before yours finish forming.* |
| **The Lacuna** *(Memory)* | **Unseen Seam** | When using `Forget Me` (or walking onto a foe), choose: **Erase** (dismiss foe as today) **or** **Slip Through** (walk right past an enemy or shut road without stopping, leaving the foe **Exposed** to the next friend). | *Doors no longer remember whether you opened them.* |
| **The Prism** *(Truth)* | **Split the Beam** | Once a round (free), choose how to aim your light: **Focus** (grant **Advantage: 2d6 keep highest** on the next fight against a foe within 1 step) **or** **Flood** (temporarily light your tile + all neighbors for 1 round, blocking dark tolls & fading). | *Nothing stays soft when you look at it.* |
| **The Warden** *(Fear)* | **Bolt the Street** | When using `Shut the Way`, choose: **Bar the Foe** (can't hit/follow, as today) **or** **Bar the Road** (temporarily seal 1 adjacent street for 1 round; any roaming enemy blocked by it becomes **Exposed**). | *You count exits before you count faces.* |
| **The Gambit** *(Chance)* | **Call the Odds** | On `Double or Nothing`, instead of only betting on a high roll, choose **Hedge Bet** (call "low 1–3" before a search or fight: if you roll low, you take **0 wounds**, wake nothing, and pocket 1 gem—making bad dice playable). | *A sure thing bores you now.* |
| **The Surety** *(Promise)* | **Countersign** | Once a round (free), **Advance Tempo** to your Sworn Bond (within 2 steps): take +1 temporary debt (or spend 1 action) to grant them **+1 immediate action** or a **free Press Through** on a close miss. | *Every kindness now has a due date.* |
| **The Lull** *(Stillness)* | **Lend a Breath** | Spend a banked action (`Hold the Breath`) either to **hand +1 action** to an adjacent friend, **or** to **Delay** a boss/enemy strike or red-mark trigger by 1 round. | *Your pulse only beats when someone asks.* |
| **The Heir** *(Pride)* | **Give the Order** | Once a round (1 action), instead of rolling yourself, **Command** a friend on your spot or 1 step away: they immediately take a free Walk, Search, or Fight with `Stand Tall` (+2). | *You stopped asking whether they wanted to go.* |

*(Note: All 9 Step 3 powers fit into existing buttons/triggers—e.g. a 2-option choice when firing `Shut the Way`, `Forget Me`, `See the Crack`, `Double or Nothing`, or 1 swipe button in `ph-rest`—so none of them bloat the screen.)*

---

## 3. Effort vs. Payoff Ranking & Impact Matrix

### Priority Roadmap

| Priority Tier | Proposal | Effort | Payoff | Single-Choice Turn % Impact | Solo (4 act) vs. 9-Player (2 act) Pacing | Phone UI Clarity |
|---|---|---|---|---|---|---|
| **Tier 1: Small Wins *(Ship in Ring 3 now)*** | **1A. "Press or Brace" on Miss-by-1** (`phase === 'fight'` + solo `trip()`) | **Low** (~60 lines in `board.ts` + 2 buttons in `failed()`) | **Very High** — kills the #1 frustration in 1d6 combat | Converts ~45% of non-fighter misses into real decisions; cuts dead combat turns sharply | **Great for both:** solo non-fighters survive `need 5`; 9-player keeps board open via `seenBy()` | **10/10 — Zero dock bloat.** Reuses existing `failed()` bottom sheet |
| **Tier 1: Small Wins *(Ship in Ring 3 now)*** | **1B. "Read the Street" on "Nothing" Search Rolls** (auto-peek 1 neighbor / steady Ring 3 fade) | **Low** (~30 lines in `case 'search'`) | **High** — eliminates 35–42% dead-air turns | Indirectly drops single-choice next turns by ~15–20% (turns next move into an informed routing choice) | **Zero slowdown** (no modal, no extra clicks); gives 9-player crews shared map info (`TOLD` icons) | **10/10 — Zero new buttons.** Reuses existing `TOLD` map badges |
| **Tier 1: Small Wins *(Ship in Ring 3 now)*** | **1C. Fix `Listen` in Ring 3 + Co-op 1-Action `Listen` + Context-Smart `Pin`** | **Low** (~40 lines in `board.ts` + `drawActs()`) | **High** — revives a dead mechanic & cleans Ring 3 tray clutter | Removes fake `pin` clutter while turning `listen` from 0% use into a genuine peaceful route | Fixes the 2-action penalty in 3–9 player crews (1 action with friend, 2 solo) | **9/10 — Cleaner tray.** Fewer junk `Pin` buttons in `ph-rest` |
| **Tier 1: Small Wins *(Ship in Ring 3 now)*** | **1D. Upgrade `Guard` → `Brace` (works Solo + prevents push/wrap/pull + counter-expose)** | **Low** (~35 lines in `board.ts`) | **High** — gives hurt heroes & non-fighters a smart defensive turn | Cuts forced "walk away or die" turns when at 1–2 HP | Solo gets a defensive stance for the first time; co-op tanks get real value for 1 of 2 actions | **10/10 — Replaces `Guard` in place.** Zero extra buttons |
| **Tier 2: Medium Systems *(Late Ring 3 or Ring 4 prep)*** | **2A. Pre-Roll `Search` vs. `Ransack`** (guaranteed 1 gem at higher wake/fade risk) | **Medium** (~70 lines + balance sim tuning) | **High** — gives every Plain/Risky spot a pre-roll choice | Drops solo single-choice turns from **~76% → ~40–45%** (and crews from **~69% → ~30–35%**) | Fast 1-action choice; prevents late-round "starved of 1 light gem" RNG deaths in solo & crews | **9/10 — 1 swipe button** in `ph-rest`, never overlaps with `Dig` |
| **Tier 2: Medium Systems *(Late Ring 3 or Ring 4 prep)*** | **2B. Ring 3 Boss Roles (`Jam the Drawers` + `Call a Name` from 1 step away)** | **Medium** (~90 lines + boss card text + `deeds.ts`) | **High** — makes Prism/Bearer/Warden/Lull/Surety shine on Unread Index | Eliminates late-boss "spam Fight" turns | Strictly capped 1/round per crew -> impossible for 9 players to cheese; solo combos smoothly | **9/10 — Context-only** at/beside Archive Gate (max 2 swipe options) |
| **Tier 2: Medium Systems *(Late Ring 3 or Ring 4 prep)*** | **2C. Book-Cart Shove (District Prop on Book-Cart Ways)** | **Medium** (~80 lines + visual road-bar marker) | **Medium-High** — makes the map feel physical and alive | Adds positional control choices on ~12–16 rail-adjacent tiles | Fast 1-action move; lets big crews coordinate traps/funnels | **8/10 — Context-only** on rail tiles (1 swipe option) |
| **Tier 3: Big Systems *(Ring 4+ & Giant Bosses)*** | **3A. 4-Role Giant Boss Encounters (Strike / Expose / Anchor / Disrupt)** | **High** (new Ring 4 boss framework + multi-zone UI) | **Very High** — defines Rings 4–9 co-op & solo climax | Keeps boss rounds rich across 6–12 rounds for all 9 hero archetypes | Purpose-built for all heroes fighting together (1–9 players) with per-round role caps | **9/10 — Clean role cards** when standing at a Giant zone |
| **Tier 3: Big Systems *(Ring 4+ & Giant Bosses)*** | **3B. Hero-Specific Rank Step 3 Tactical Branches (Rank 6)** | **High** (9 unique hero rules + tests + Guild Hall sheet text) | **Very High** — makes every hero play uniquely past Ring 4 | Turns hero powers from passive stats into every-round tactical forks | Balanced around 1/round triggers so solo & 9-player economies stay intact | **8–9/10 — Folded into existing hero power triggers** (careful copy keep <= 2 lines) |

---

## 4. Recommended Next Step for Ring 3

If we want maximum player-facing impact **right inside Ring 3** with zero new artwork, zero phone clutter, and minimal balance risk, ship **Tier 1 (1A + 1B + 1C + 1D)** together as one tight Ring 3 polish pass and verify with `tests/archive.test.ts` (200-game practice sweep):

1. **Press or Brace** on miss-by-1 (`failed()` modal + solo `trip()`),
2. **Read the Street** on `"nothing"` searches (auto-peek 1 adjacent tile or steady Ring 3 fade),
3. **Fix `Listen`** in Ring 3 (counts toward vault + grants Lost Slip + 1 action with a friend) and **hide noisy `Pin`** on safe non-fading non-vault tiles,
4. **Upgrade `Guard` → `Brace`** (works solo & co-op, prevents carry/wrap/ribbon/pushback, leaves attacker Off Balance).

Then carry **Tier 2 (`Search` vs. `Ransack` + Ring 3 Boss Roles)** into Ring 3 Step 6/8 if practice games want even more spice, and lock **Tier 3 (4-Role Giant Boss + Rank Step 3 Hero Branches)** directly into the Ring 4 milestone alongside `docs/design/power-rings-and-3d-review.md`.
