# Power System, Progression (Rings 1–9), & 3D Optimization Review

*30 December 2026. Grounded in `src/engine/board.ts`, `src/engine/rules.ts`, `src/engine/board-map.ts`, `src/content/text.ts`, `src/stage/stage.ts`, `src/stage/carved/*`, `src/ui/art.ts`, `docs/later.md`, `docs/art/art-bible.md`, `docs/design/ring-2-plan.md`, and `docs/design/ring-3-plan.md`. Aligned with [tactical-choices-review.md](tactical-choices-review.md).*

**Safe to share.** Contains zero story secrets and respects all art bible and naming rules.

---

## Executive Summary

1. **Power System & Hero Balance:** All 5 power layers work well together in Ring 1–2, but by Ring 3 a sharp split opens between solo fighters and solo support heroes. In 6-game solo Ring 3 practice runs (Rank 7, 10-night cap), every hero with `own() >= +2` (**Ravener 67%**, **Lacuna 50%**, **Heir 33%**) clears the Archive Gate with zero deaths, while every `own() === 0` hero (**Bearer 17%**, **Prism 17%**, **Warden 0%**, **Surety 0%**, **Lull 0%**) finds the key reliably (4–5/6 games) but stalls or dies against `need 5` fights and the 6-hit boss.
2. **Rank 9 → Rank 1 Roadmap:** The engine's `rank 0..8` (`rankOf(h) = 9 - h.rank`) maps cleanly onto **Rings 1–9** by keeping Ring 3 as a consolidation breather (**Kept Name + Chest 10 → 14**) and unlocking **Ranks 6 → 1** across **Rings 4 → 9**. To stop 1d6 math from breaking (`need 3–7`), Ranks 6–1 should shift from flat `+X` combat stacks into **active tactical signatures**, **3-tier Shard sockets (Pale / Blazing / Sun-Heart)**, and **Awakened Relics**.
3. **Rings 4–9 Blueprint (Hard 50-Location Cap):** Instead of growing to 80–100 spots, Rings 4–9 taper gently from **42 → 50 locations max** (hard cap at 50), each paired with one of the six later gods' domains, a completely distinct roof palette and street divider, a signature district rule, and an escalating grotesque monster ladder starting with **Ring 4's First Giant Boss** fought by the whole crew together.
4. **3D & Asset VRAM Audit:** With Market (40 MB) + Ring 1 (134 MB) + Ring 2 (111 MB) + Foes/Gods (86 MB) + 2D startup `SCENES` (~200+ MB) + 2048px ground masks (22 MB/ring) all resident at once, opening Ring 3 at Ring 2's cutout resolution pushes total GPU VRAM past **~550–700 MB** — a guaranteed `webglcontextlost` crash on phones. Six immediate Ring 3 fixes (already shared with `@stage-3d`) cut Ring 3 VRAM by **~3x** and fix a **5-lamp shader limit bug** affecting Ring 3's 7 Reading Lamps; adding an **Active + 1 Warm Ring LRU disposal policy** keeps total VRAM under **~180–220 MB** across all 9 rings.

---

## Part 1: Power System & Progression Audit (Rings 1–9)

### 1.1 Audit of All Five Power Layers + Ring 3 Rewards

| Layer | Current Engine Rule (`board.ts` / `rules.ts`) | What Works Great | Weaknesses & Risks by Ring 3–9 |
|---|---|---|---|
| **1. Base Powers + Team Specialty** | 9 heroes (`R, B, L, P, W, D, U, Q, H`). Each has 2 base powers (except Lacuna's 1, `Forget Me`) + 1 `TEAM[k]` co-op specialty. | Distinct silhouettes & playstyles; strong co-op identities (`TEAM`). | Huge solo combat gap (`R`/`L`/`H` vs `P`/`W`/`U`/`Q`/`B`). Several powers do nothing on bosses (`W`'s `Not Tonight`, `U`'s `Mark`, `B`'s `Take the Pain` solo). |
| **2. Ranks 9 → 1** | `rankOf(h) = 9 - h.rank`. Currently `RANK.steps = 2` (Ring 1 gate → Rank 8, Ring 2 gate → Rank 7). Each step adds a power + quiet narrative cost. | Unlocking steps at gate-open paces growth cleanly; quiet costs give dark flavour. | Only 2 of 8 steps exist. Step 2 already gives fighters massive flat bonuses (`R` Devour 2→4 + 2 shields; `L` +2 every fight + 3 auto-wins), threatening 1d6 math if Steps 3–8 keep adding flat `+1/+2`. |
| **3. Shard Sockets** | `sockets(h) = 10 - rankOf(h)` (1 at Rank 9 up to **9 at Rank 1**). Costs `DEALS.shard = 6` from Market Chest. Types: `health` (+1 max HP), `carry` (+1 gem), `fight` (+1 **first fight only** via `keen(h)`). | Permanent, clean gem sink shared with resting heroes; clear RPG socket feel. | **Two flaws:** (a) `'fight'` (`In the teeth`) is far weaker than `'health'`/`'carry'` because `h.fought = true` kills it after 1 roll, even in multi-roll boss fights; (b) 9 uncapped sockets at Rank 1 would allow degenerate `+9 HP` or `+9 carry` stacking. |
| **4. Relics** | 9 hero-matched relics (`RELIC`), bag capacity `RULES.capacity = 5`. Stronger on matched owner (`fits`), smaller effect on others; can be sold for debt credit. | Strong story tie-in and genuine bag-space / sell-vs-keep tension. | All 9 relics appear in Ring 1 tables (`TABLES`) or `relicDeck`. By Ring 4+, early relics like `S` (1 HP heal) or `E` (shows Ring 1 spots — note `lens()` in `board.ts:869` is **hardcoded to `inRing(1)`!**) fall off completely! |
| **5. God Bargains & Favours** | 9 gods × 3 rotating gifts (27 total) paid with permanent prices (`year`, `past`, `memory`, `shadow`, `nerve`, `luck`, `word`, `hour`, `strength`). Favours cost `3` gems (`2` in good mood, `+1` if rival bought). Buyback costs `6` gems. | Best risk/reward hook in the game; rival pricing and mood rotation make every Market night feel alive. | `G` favour (`Three windows`, `board.ts:1079`) and `E` relic (`Keld's Cold Lens`) are both **hardcoded to `inRing(1)`**, making them useless in Rings 2–9! |
| **+ Ring 3 Reward** | **Kept Name** (1 sold price returned free, or +1 max HP if unsold) + **Market Chest 10 → 14**. | Smart consolidation breather before Ring 4's Giant Boss; rewards bold earlier bargains. | Needs a clear visible bridge to Rank 6 / Step 3 in Ring 4 so players know why Ring 3 didn't add a Rank step (the new Guild Hall sheet now signals this cleanly!). |

> **Two Live Code Bugs Caught During This Audit (Easy Ring 3/4 Fixes):**
> 1. **`Surety` cannot mark bosses (`board.ts:793`):** `powers()` checks `if (s.awake.includes(spot))` instead of `enemyAt(s, spot)` (or `s.awake.includes(spot) || bossAt(s) === spot`). Marking a boss to gain +1 gem / −1 debt / +1 ally heal on boss hits or kill should work (or trigger once on the next boss hit).
> 2. **Maren's Favour & Keld's Cold Lens are hardcoded to Ring 1 (`board.ts:869, 1079`):** Both call `inRing(1)` instead of `inRing(told(s) || 1)`. By Ring 2 and Ring 3, both reveal Ring 1 streets nobody is visiting!

---

### 1.2 Solo vs. Crew Hero Balance Audit (Empirical Ring 3 Data)

To measure why non-fighters fall behind by Ring 3, we ran a 6-game benchmark per solo hero in Ring 3 (`archiveStart` at Rank 7, `archivePlan` AI, 10-night cap — same careful policy for all 9 heroes):

| Hero | Path | Rank 7 `own()` | Solo Open (10 nights) | Deaths | Keys Found | Avg Open Night | Avg Boss Hits | Root Cause |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Ravener (`R`)** | Hunger | **+2** *(up to +4)* | **67%** (4/6) | 0 | 6/6 | 4.5 | 4.2 | Starts +2, climbs to +4 Devour, 2 free shields/night, `Never Full` gem auto-win. |
| **Lacuna (`L`)** | Memory | **+2** | **50%** (3/6) | 0 | 6/6 | 4.0 | 4.3 | `Borrowed Past` (+2 every roll) + 3 free boss/foe auto-hits via `Forget Me` + prize gems. |
| **Heir (`H`)** | Pride | **+2** *(solo)* | **33%** (2/6) | 0 | 4/6 | 8.5 | 3.3 | `Tall as a Tower` gives +2 solo (`need 5 → 3+`), survives well, slower key hunt. |
| **Bearer (`B`)** | Mercy | **0** | **17%** (1/6) | 2 | 5/6 | 8.0 | 3.0 | 1 `Last Kindness` auto-hit + 8 HP + `Shared Breath` reroll, then bleeds out rolling raw `5+`. |
| **Prism (`P`)** | Truth | **0** | **17%** (1/6) | 2 | 5/6 | 6.0 | 3.3 | `Bare Light` excels at exploration, `See the Crack` cuts need `5→3` (67%), but 0 shields/healing = dies to 2-wound misses. |
| **Gambit (`D`)** | Chance | **+1** *(+2 bet)* | **17%** (1/6) | 1 | 4/6 | 10.0 | 1.2 | `Double or Nothing` is too punishing on Ring 3 (`3` wounds on miss); 1 reroll/night isn't enough for 6 boss hits. |
| **Warden (`W`)** | Fear | **0** | **0%** (0/6) | 0 | 4/6 | — | 1.3 | Never dies (`Nobody Home` + `Shut the Way`), but `Not Tonight` doesn't work on boss and raw `need 5` (33%) stalls forever. |
| **Surety (`U`)** | Promise | **0** | **0%** (0/6) | 0 | 5/6 | — | 0.7 | `Paid in Full` keeps debt at 0, but `Sworn Bond` counter-weaken never triggers solo and `Mark` can't target boss. |
| **Lull (`Q`)** | Stillness | **0** | **0%** (0/6) | 2 | 5/6 | — | 1.0 | 2 `Hold Still` + banked actions stall damage well, but gives zero way to push past `need 5` without burning all gems. |

**Why this happens (three structural causes):**
1. **Exploration is balanced; boss combat is not.** Almost every solo hero finds the Ring 3 key (`4/6` to `6/6`). The bottleneck is landing **6 hits on a `need 5`, `strike 2`, `fightWounds 2` boss** (and clearing Ring 3 `need 5` roamers).
2. **`own()` separates the roster into two tiers.** On 1d6, `need 5` with `own = 0` is a **33% hit rate** (average 1.5 wounds taken *per hit landed!*). With `own = +2`, it jumps to **67%** (double the hits, half the wounds). With Ravener's `+4` Devour, it hits **100%** (auto-hit on 1+).
3. **Debt, Scars, & Action Pacing:**
   - **Debt/Scars (`CHAPTER.debt = 1`, `LONG.takenAt = 4`, `CHAPTER.least = 3`):** In Rings 1–2, debt pacing feels tense and fair because a bright morning heals 1 scar (`mended`). In Ring 3, however, because solo non-fighters spend 7–10 nights chipping the boss while feeding a hungrier sun (`+1` after `CHAPTER.patience = 3` nights), gems get drained by light + sun + `fight(gem: true)`, leaving no Chest surplus for Shards (`6` gems) or Favours (`3` gems).
   - **Crews flip the dynamic:** In 2–9 player crews, `helping()` adds `+2` per friend (up to `+4`), so **Prism (`-2` crack)**, **Warden (`Shut` + `Shove` `-2` + off-balance)**, **Bearer (`Guard -2` + `Take the Pain`)**, **Lull (`Hold Still` whole board)**, and **Surety (`Sworn Bond` debt shield + `-2` bounce)** become S-tier force multipliers! The fix must lift **solo non-fighters** without breaking their already awesome crew synergy.

---

### 1.3 Fixing Solo Non-Fighter Viability (Without Breaking Crew Synergy)

Four clean, surgical rules keep solo non-fighters viable from Ring 3 through Ring 9 without inflating 3–9 player crew power:

1. **Solo Parity Clauses on Non-Fighter Powers (Mirroring Heir's `Stand Tall` & Surety's `Sworn Bond`):**
   - **Surety (`U`):** Allow `Mark` on bosses (triggers on the next landed hit: +1 gem, −1 debt). When **alone**, if an enemy hits the Surety, `Sworn Bond` applies its `-2` weakness counter-window to that enemy next round (just as it does when a bonded friend is hit!).
   - **Prism (`P`):** When `See the Crack` targets an enemy, also grant **+1 shield against that enemy's fight counter-wound** (they saw the strike coming) — or let `See the Crack` stack with `Read Aloud` cleanly.
   - **Warden (`W`):** Allow `Shut the Way` on a boss to also leave the boss **off-balance / exposed (`-1` need this round)** — rewarding the Warden for locking the gate's rhythm.
   - **Lull (`Q`):** Spending a **banked action** (`Hold the Breath`) adds **`+1` to that roll** (fight or search) because the Lull waited for the exact still moment. Works cleanly solo and rewards careful setup in crews without breaking `need 7`.
   - **Bearer (`B`):** When **alone**, `Shared Breath` reroll grants `+1` on the second roll (or `Take the Pain` converts into a solo **Endure**: shrug off 1 wound from a lost fight once per round).
2. **Non-Combat Boss Progress (Expanded from Ring 3's `File Slip` / `Read Aloud`):**
   - Aligned with [tactical-choices-review.md](tactical-choices-review.md): adding **Press or Brace on miss-by-1** (so rolling a `4` on `need 5` lets a solo Prism/Warden/Lull either *Press Through* for 1 wound/1 gem or *Brace & Expose* for `-1` wound + `-2` next roll) raises solo non-fighter boss hit rates from **33% → ~60%** without adding a single permanent `+1` stat!
3. **Fix `'fight'` Shard (`In the teeth`):**
   - Change `keen(h)` so `'fight'` shards add `+1` to your **first fight each night AND `+1` on your first roll against a Boss/Giant each night** (or refresh once per night on a win). That makes `'fight'` shards actually worth 6 Chest gems for non-fighters preparing for a boss!
4. **Fix `lens()` & Maren's Favour (`board.ts:869, 1079`):**
   - Target the active chapter ring (`inRing(told(s) || 1)`) instead of hardcoded `inRing(1)`.

---

### 1.4 Rank 9 → Rank 1 Progression Curve (Rings 1–9)

The engine already defines `rankOf(h) = 9 - h.rank` (`rank 0` = Rank 9, `rank 8` = Rank 1 — 8 steps total). That fits **9 Rings** with surgical precision when Ring 3 acts as the **Consolidation Gate** before Ring 4's Giant Boss leap:

| Ring Cleared | Rank Reached | `h.rank` | Shard Sockets | Unlocks & Major Power Milestone | Design Role (Anti-Power-Creep Rule) |
|---|---:|---:|---:|---|---|
| **Start** | **Rank 9** | 0 | 1 *(Pale)* | Base powers (2) + Team specialty | Learn core movement, light, bargains. |
| **Ring 1** *(Bread Harbour)* | **Rank 8** | 1 | 2 *(Pale)* | **Path Step 1** *(existing)* | Strengthens hero's core verb. |
| **Ring 2** *(Pale Ward)* | **Rank 7** | 2 | 3 *(Pale)* | **Path Step 2** *(existing)* + Grown portrait | First major combat/control spike. |
| **Ring 3** *(Blank Archives)* | **Rank 7** *(holds)* | 2 | 3 *(Pale)* | **Kept Name** (1 sold price back / +1 HP) + **Chest 10 → 14** | Consolidation breather; prepares economy for Giants. |
| **Ring 4** *(Hanging Yards — 1st Giant)* | **Rank 6** | 3 | 4 *(+1 Blazing)* | **Path Step 3: Active Tactical Signature** *(aligned with `tactical-choices-review.md`)* + **Blazing Gems & Tier 2 Shards unlock** | Adds a *new decision*, NOT flat `+1` attack. Sun can now reach **Blazing** (lights Rings 1–4!). |
| **Ring 5** *(The Glassworks)* | **Rank 5** | 4 | 5 *(+2 Blazing)* | **Path Step 4: Rule-Bender** + **Relic Awakening** (upgrade matched relics at shrines) | Heroes bend 1 core board rule (light, sight, traps, tolls). |
| **Ring 6** *(The Toll Streets)* | **Rank 4** | 5 | 6 *(+3 Blazing)* | **Path Step 5: Mythic Threshold** + **High-Rank Portrait & Warning Halo** *(per Art Bible §5)* | First "not quite human" rank; major utility / survivability leap. |
| **Ring 7** *(The Bolted Quarter)* | **Rank 3** | 6 | 7 *(+1 Sun-Heart)* | **Path Step 6: District Authority** + **Tier 3 Sun-Heart Shards unlock** | Powers operate at multi-spot / whole-third range. |
| **Ring 8** *(The Stopped Quarter)* | **Rank 2** | 7 | 8 *(+2 Sun-Heart)* | **Path Step 7: Sovereign Co-op Aura** | Passive aura that transforms allies on the same third (and amplifies solo). |
| **Ring 9** *(The Crown Ring)* | **Rank 1** | 8 | 9 *(+3 Sun-Heart)* | **Path Step 8: Apotheosis** | Endgame mastery for the outermost rim / Ring 10 finale. |

#### Controlling 1d6 Power Creep Across 9 Rings
In a 1d6 game, **flat `+X` bonuses hit a mathematical wall around `+4`** (where rolling a 2 beats `need 6` and rolling a 1 beats `need 5`). To keep tension razor-sharp from Ring 4 to Ring 9:
- **Hard soft-cap on permanent flat fight bonuses:** No hero's permanent passive `own()` should exceed **`+3`** before temporary setups (tactical Expose, helpers, gems, god gifts). Even Ravener's Devour maxes at `+4` and only after winning fights that night.
- **Scale enemy & Giant mechanics, not just target numbers:** Keep ordinary fights in the **`need 5–6`** solo / **`need 6–8`** crew band across Rings 4–9 (never `need 11`!) and scale difficulty through **multi-part Giants, district hazards, dual-threat enemies, and action economy pressure**.

#### Three-Tier Shard Socket Architecture (Fixing the 9-Socket Bloat Problem)
Instead of 9 identical sockets that let a hero stack `+9 HP`, the 9 sockets (`sockets(h) = 10 - rankOf(h)`) divide into **3 natural tiers**:

| Socket Band | Unlocked At | Currency & Cost | Allowed Shards (Max 2 of any one stat) |
|---|---|---|---|
| **Sockets 1–3: Pale Sockets** | Ranks 9–7 (Rings 1–3) | Pale Gems (`6` from Chest) | **In the heart** (+1 max HP), **In the hands** (+1 carry), **In the teeth** (+1 first fight *and* first Boss roll/night). |
| **Sockets 4–6: Blazing Sockets** | Ranks 6–4 (Rings 4–6) | **1 Blazing Gem + 4 Pale** (or `8` Chest value) | **In the lungs** (+1 action on Round 1), **In the eyes** (auto-peek 1 adjacent spot when you enter a third / +1 search safety), **In the bone** (reduce first strike/trap wound each night by 1). |
| **Sockets 7–9: Sun-Heart Sockets** | Ranks 3–1 (Rings 7–9) | **2 Blazing Gems + 4 Pale** (or `10` Chest value) | **Capstone Resonance:** either *temper* an existing Pale/Blazing shard (+1 extra trigger) OR slot a **Path Capstone Shard** (e.g., Hunger heals 1 on first kill; Truth holds 1 spot lit/pinned passively; Stillness banks +1 action for a friend within 1 step). |

#### Relics in Ring 4+: Awakening Instead of Inventory Bloat
`RULES.capacity = 5` is clean and readable on phones. Don't flood the bag with 30 new permanent relics:
- **Keep the 9 iconic hero relics as the permanent core.**
- **Ring 5+ Awakened Relics:** Once a hero holds their matched relic at Rank 5+, they can **Awaken** it at their pathway's shrine (cost: 1 Blazing Gem + 1 quiet price) to unlock a second tactical line (e.g., *Keld's Cold Lens* reveals 3 spots on *any* active ring + cracks 1 enemy from 2 steps away; *Holst's Master Key* opens shortcuts *and* unbolts sealed Ring 7 bulkheads for free).
- **Chapter Tools (Temporary):** Rings 4–9 can include 1–2 district-bound items (like Ring 1's Baker Loaf or Ring 2's Clean Sheet) that live outside the permanent relic bag and clear when the chapter ends.

---

## Part 2: Rings 4–9 Blueprint (Hard 50-Location Cap, Visual Identity, & Grotesque Escalation)

### 2.1 Hard Location Cap (No 100-Location Bloat!)

| Ring | District Name | Pathway Domain | Places | Step Change | Why This Size Works |
|---:|---|---|---:|---:|---|
| 1 | The Bread Harbour | Hunger *(Vessa)* | **27** | — | Built. Tight introductory circle. |
| 2 | The Pale Ward | Mercy *(Ansel)* | **34** | +7 | Built. 3 river bands, clean phone readability. |
| 3 | The Blank Archives | Memory *(Ilien)* | **41** | +7 | Built. 3 book-cart thirds; upper bound of quick tap density. |
| 4 | **The Hanging Yards** | Chance / Venture *(Tamsin)* | **42** | +1 | Holds Ring 3 density while introducing chasm crossings & 1st Giant. |
| 5 | **The Glassworks** | Truth *(Maren)* | **44** | +2 | Long mirror sightlines need clear spacing, not crammed nodes. |
| 6 | **The Toll Streets** | Promise / Debt *(Oswin)* | **46** | +2 | Room for dual gated toll avenues + counting plazas. |
| 7 | **The Bolted Quarter** | Fear *(Bram)* | **48** | +2 | Interlocking courtyard blocks for shutter/herding tactics. |
| 8 | **The Stopped Quarter** | Stillness *(Nora)* | **49** | +1 | Wide silent courts where frozen zones stay visually unmistakable. |
| 9 | **The Crown Ring** | Pride *(Simeon)* | **50** *(CAP)* | +1 | **Hard cap at 50.** Max budget for mobile GPU VRAM (~40–50 cutouts) and phone touch accuracy. |

**Three hard reasons never to exceed 50 locations:**
1. **Phone thumb readability:** Above ~50 icons on a 390px phone screen, place signs collide even with the `PULL` spacing solver (`ring-plan.ts` / `ward-plan.ts`).
2. **Action economy (`2–4` actions/round):** Walking 7+ hops across an 80-node map turns whole nights into dull commuting ("less of the same" in `docs/later.md`).
3. **3D VRAM budget:** At 512px max cutout size, 50 buildings = ~40–48 MB GPU VRAM. Doubling to 100 buildings would double texture memory and draw calls for zero extra gameplay depth.

---

### 2.2 Six Dramatically Distinct Districts (Rings 4–9)

Every ring keeps the **hand-carved woodcut style** (`docs/art/art-bible.md`) and strictly avoids every banned motif (**no** water/waves/drowning, **no** Gothic castles, **no** pyramids/pharaohs, **no** kimonos, **no** Greco-Roman togas/spiked crowns, **no** crosses/wings/evenly fanned arms, **no** trench coats/top hats/gaslight, **no** gore or borrowed IP). No two rings share a roof palette, divider, or core rule:

| Ring | Visual Palette & Roofs | Architecture & Landmarks | What Divides It in Three | Signature District Rule |
|---|---|---|---|---|
| **Ring 1** *(ref)* | Dark red roofs, warm ochre stone | Bakeries, docks, dry mud canals | Dry canals | Clues → hidden key |
| **Ring 2** *(ref)* | Teal-slate roofs, cool damp stone | Hospitals, herb gardens, cottages | Two slow dark rivers + bridges | Soft Sleep + moving Matron |
| **Ring 3** *(ref)* | Muted violet-slate roofs, pale bone stone | Print shops, binderies, vaults | Two flat iron-railed Book-Cart Ways | Fading Map + 3 shifting Vaults |
| **Ring 4: The Hanging Yards** *(42)* | **Rusted ochre-iron & tarred dark timber** over bleached rope-rigged planks | Dry-dock cargo hulls resting in stone cradles, massive timber counterweight cranes, signal-mast yards, rope-walks, pulley lofts, wind-anchor plazas *(all dry silt & open air — zero water!)* | **Two dry Abyssal Chasm Gaps** crossed by swaying **counterweight timber catwalks** | **High Stakes & First Blazing Gems:** Risky spots pay double or drop **Blazing Gems** (first fuel able to push the Sun to *Blazing*, lighting Rings 1–4!). Crossing a swaying catwalk costs 1 extra step unless anchored by a counterweight lever; cutting a rope sends a pursuing foe back across the gap. |
| **Ring 5: The Glassworks** *(44)* | **Cold frost-cyan & smoked silver-glass roofs** with stark bone-white caustic glare | Beehive glass-kiln domes, roofless lens-towers, sand-sifting yards, curved mirror-courts, prism-cutting sheds, blackened soot-alleys | **Two broad Mirror Sightlines** (polished silver-glass avenues cutting cleanly across the district) | **Harsh Glare:** Stepping onto a Mirror Sightline **automatically reveals** every hidden trap, vault, and gem down the whole avenue — *and* lets any monster on that sightline spot and rush you from twice as far! Heroes weave between blind soot-alleys and blazing glass sightlines. |
| **Ring 6: The Toll Streets** *(46)* | **Deep oxblood-wax & verdigris-brass roofs** on stepped ochre-grey stone causeways | Arched toll-houses, notched tally-pillars, stepped counting courts, wax-seal foundries, elevated narrow stone viaducts with iron turnstiles | **Two Gated Toll Barriers** (broad customs avenues lined with silent balance-scales) | **The Ledger Toll:** Every hero crossing a Toll Barrier marks **1 Ring Toll** (or pays 1 gem on the spot). Unpaid Ring Tolls don't kill you — they act as a beacon drawing the district's Collector monsters and strengthening the Gate Giant until settled at a Counting House or paid by an ally. |
| **Ring 7: The Bolted Quarter** *(48)* | **Charred iron-grey & pale ash-lime roofs** on tight bunker-like courtyard blocks | Heavy wooden storm-shutters, concentric domestic courtyard walls with iron deadbolt arches, watch-slit towers, sunken cellar hatches, freestanding iron doorframes | **Two Iron Bulkhead Lanes** (wide sliding-shutter barricades across the town) | **Shuttered Streets:** Whenever the dark rises, unlocked doors slam shut behind you. Heroes can spend 1 action to **Bolt** or **Wedge** a courtyard archway — actively reshaping the street graph to **trap grotesque stalkers inside sealed blocks** instead of fighting them head-on! |
| **Ring 8: The Stopped Quarter** *(49)* | **Chalk-bone stone & faded sage-slate roofs** under a frost-still sky of frozen drifting ash | Colossal silent pendulum towers, stepped stone chime-courts, snapped sundials, stone rest-pavilions, low wind-banner terraces *(Tibetan-spirit ritual stillness mood, zero real religious icons)* | **Two Chalk-Ringed Stillness Bands** (wide quiet belts where loose dust hangs motionless in mid-air) | **Stolen Seconds:** Inside a Stillness Band, time stops at round's end — enemies inside don't move or strike unless a hero acts beside them, and heroes can **borrow +1 action immediately** by advancing the dark clock (`seaNeeds`) by 1 step! |
| **Ring 9: The Crown Ring** *(50 — CAP)* | **Pitch-black carved basalt & raw sun-bleached bone-gold stone** *(the unfinished outer rim)* | Half-carved colossal plinths, monumental stairways cut straight into raw black rock, giant stone plumb-bobs hung from timber scaffolds, cracked bedrock fissures leaking cold star-void | **Two Monolithic Plinth Steps** (broad raw-stone terraced rims framing the final gate) | **The Weight of the Rim:** The dark presses in not only from the outer wall, but from **cracks opening beneath unanchored plazas**. Heroes haul and drop giant **Stone Plumb-Beacons** together to hold ground solid long enough to survive and fell the Sovereign Giant at the 9th Gate. |

---

### 2.3 Grotesque Monster & Giant Boss Escalation Ladder (Rings 1 → 9)

Following the creator's exact rule (`docs/later.md` & `docs/design/ring-2-plan.md`): **sad first, frightening second, zero gore, and steadily less human every ring outward** — channeling original Cthulhu-mythos cosmic scale, *Lord of the Mysteries* eerie rules, *Shadow Slave* bleak dread, and Tibetan-spirit ritual stillness:

| Ring | Monster Transformation Stage | Signature Ordinary Foes (1-Sentence Hook) | Gate Boss / Giant Encounter | Rare Unfightable Horror *(Avoid Only)* |
|---|---|---|---|---|
| **1** | **Almost human** *(worn faces, ordinary coats)* | Unnamed, Hollow Guest, Turned Away | **The Last in Line** *(queue shrinking person by person)* | *The Long Table* (already planned in `later.md`) |
| **2** | **Human shape + monster traits** *(6 arms, merged cloaks)* | Procession, Night Nurse, Bandage Roller | **The Visiting Hour** *(7 merged visitors round Nell's bed)* | *The Still Ward* (moving blackout curtain of silent beds) |
| **3** | **More monster than person** *(1 small human trace: cuff, coat, hands)* | Empty Ruler, Bookmark, Redacted | **The Unread Index** *(crooked tower of card drawers)* | *The Blank Margin* (drifting ribbon of white void that erases a road for 2 rounds) |
| **4** | **Grotesque + First Giant** *(warped anatomy, fused gear, impossible scale)* | **The Chain-Crew** *(four hunched silhouettes fused along one heavy iron anchor-cable; drags struck hero 2 spots toward the chasm)*; **The Signal-Nest** *(a tall hollow timber mast sprouted with crooked joint-arms waving dead lanterns; pulls heroes onto Risky spots)*; **The Counterweight** *(an upside-down stone-and-cloth pendulum hanging from nothing, dropping onto whoever steps under it)* | **FIRST GIANT — The Tethered Hull:** A colossal, dry-docked keel-ribs-and-rigging leviathan whose timber ribs breathe like lungs, chained across the 4th Gate by **three anchor pylons**. All heroes fight it **at the same time** from the gate and adjacent anchor spots (see §2.4!). | **The Dry Squall:** A silent rolling wall of black rigging and drifting silt-dust that sweeps across 1 third — step into shelter or lose everything carried. |
| **5** | **Surreal & Fractured** *(impossible reflections, wrong angles)* | **The Split Reflection** *(a bone-pale glass-jointed double that mirrors your exact move on the opposite side of the sightline)*; **The Kiln-Eye** *(a crawling tripod furnace with a single blinding lens-head that burns anyone in unshaded glass)*; **The Prism-Choir** *(three fused silhouettes bent like refracted light; splits into 2 weak shades if hit without being Exposed first)* | **GIANT — The Unblinking Lens:** A tower-sized domed brass-and-bone observatory ring that swivels across the 5th Gate, locking a **Blinding Beam** onto 1–2 spots each round while heroes crack its mirrors from shadow angles. | **The White Noon:** A sudden lens-flare sweep across one entire Mirror Sightline — duck into a soot-alley before round's end. |
| **6** | **Ritualistic & Monstrous** *(wax, iron, fused ledgers, inhuman limbs)* | **The Bailiff** *(a towering seven-jointed wax-draped figure with blank brass pans for hands; ignores debt-free heroes, relentlessly hunts whoever owes most)*; **The Stamp-Hound** *(a low four-legged press-block that brands the ground behind it, making tiles cost 1 gem to leave)*; **The Co-Signer** *(a pair of fused silhouettes linked by a glowing wax ribbon; damage to one shifts to a random hero unless severed)* | **GIANT — The Grand Scale:** A colossal two-pan stone-and-wax balance spanning the 6th Gate, tipping toward whichever side carries more unpaid Ring Tolls; heroes must balance both pans simultaneously (combat + settling tolls + anchoring weights). | **The Audit Procession:** An endless silent column of wax-sealed palanquins marching along a Toll Barrier; anyone caught in its path is stamped with +2 debt. |
| **7** | **Claustrophobic & Cosmic-Wrong** *(hinged limbs, doors where faces should be)* | **The Hinge-Walker** *(a tall bent frame of four wooden doors on spider-thin black legs; steps out of any unbolted doorway)*; **The Peephole** *(a motionless wall-slab studded with dozens of pale blinking apertures; drains 1 action from anyone who walks past without breaking sight)*; **The Bolt-Eater** *(a bloated iron-shelled crawler that unlatches sealed Bulkheads if ignored)* | **GIANT — The Hundred-Door Keep:** A shifting mountain of fused house-fronts and slamming iron thresholds blocking the 7th Gate; heroes must **wedge/bolt its outer doors** shut while fighters strike its open core before it slams closed. | **The Knocking:** A thunderous unseen presence pounding along the outer wall; every unbolted spot adjacent to the wall loses all light for 1 round. |
| **8** | **Alien Stillness & Time-Distortion** *(Tibetan-spirit dread + Cthulhu stillness)* | **The Pendulum-Monk** *(a towering armless figure wrapped in petrified wind-banners whose torso swings like a slow brass weight; freezes adjacent heroes for 1 round unless sidestepped)*; **The Borrowed Hour** *(a thin double-headed silhouette walking backward along your last trail, undoing 1 search/pin behind you)*; **The Chime-Cage** *(a floating ribbed bone-lantern that rings once and summons darkness 1 step closer if struck recklessly)* | **GIANT — The Stopped Bell:** A mountain-sized cracked stone bell suspended over the 8th Gate on motionless black chains, surrounded by 3 frozen chime-anchors; heroes alternate between **Frozen** and **Moving** rounds to crack its silence without waking a tidal pulse of darkness. | **The Long Second:** A zone of absolute frost-black stillness that slowly drifts across 4–5 places; anything inside stops existing for a round. |
| **9** | **Cosmic Monumental** *(barely comprehensible geometry, ancient pride)* | **The Unfinished** *(a half-carved 12-foot basalt figure dragging raw stone blocks from its own missing half; crushes unanchored tiles)*; **The Plumb-Drop** *(a hanging black spire-figure descending vertically onto whoever carries the most gems)*; **The Measure** *(a colossal rotating stone compass-limb striding 3 spots at a time, testing heroes' Rank & Shards)* | **SOVEREIGN GIANT — The First Plinth:** A titanic, headless, half-carved stone sovereign rising from the 9th Gate itself, holding up the broken sky-arch of the city's rim. Fought across 3 escalating phases using **every system in the game** (Blazing light, Plumb-Beacons, all 4 co-op Giant roles, and Rank 2–1 powers). | **The Rim-Crack:** A yawning line of pure outer darkness splitting the basalt floor along a predictable fault line each round. |

---

### 2.4 How Ring 4+ Giant Bosses Work (Solo AND 2–9 Players Together!)

Directly aligned with `@choices-designer`'s **4-Role Giant Blueprint** so every hero — fighters and non-fighters alike — fights the Giant *together on the same round* without turning into 40 identical `fight` rolls:

- **Shared Footprint:** A Giant occupies the Gate **plus 2 adjacent Anchor/Flank spots** (3 connected spots total). Heroes standing on *any* of those 3 spots are "in the Giant fight" together — solving the crowding problem for 6–9 player crews!
- **Four Clear Roles (1 action each, visible on the Giant's card):**
  1. **Strike (Fighters — Ravener, Lacuna, Heir, Gambit):** Roll against the Giant's active part (`need 5` solo / `need 7` crew) to deal **1–2 hits** (2 hits if the part is Exposed!).
  2. **Expose / Crack (Scouts — Prism, Surety, Gambit):** Reveal or pry open a weak joint (**1 action, guaranteed**, capped 1/round) — lowers `need` by 2 *and* lets the next Strike land a **double hit** (solo: works on your own next action that same round!).
  3. **Anchor / Brace (Protectors — Bearer, Warden, Heir):** Hold a chain, counterweight, or bulkhead (**1 action, guaranteed**, capped 1/round) — cancels the Giant's area sweep/pushback for everyone on that flank and protects hurt allies.
  4. **Disrupt / Break Part (Controllers — Lull, Warden, Lacuna, Surety):** Spend a chapter item / banked momentum / power to **disable one of the Giant's 3 parts** (e.g., severing an Anchor Pylon on *The Tethered Hull*), permanently stripping one of the Giant's attacks and dealing **2 guaranteed hits**!
- **Solo Scaling:** Solo heroes still get **4 actions/round** and lower Giant HP (`8–12` hits across nights, never resetting). A solo Prism or Lull can **Expose → Strike** or **Disrupt a Pylon → Brace** in the exact same round — making Giant fights tactical puzzles rather than stat checks!

### 2.5 Difficulty & Economy Scaling Table (Rings 1–9)

| Ring | Solo / Crew Fight Need | Fight / Strike Wounds | Danger Pts | Solo / 3p / 9p Gem Pool | Sun Light Notes |
|---:|---|---|---:|---|---|
| 1 | 3 / 4–5 | 1 / 1 | 10 | 9 / 12 / 30 | Lit by Dimming+ |
| 2 | 4 / 5–6 | 2 / 1–2 | 15 | 12 / 15 / 36 | Lit by Bright+; 5 Ward Lamps |
| 3 | 5 / 6–7 | 2 / 2 | 18 | 15 / 20 / 46 | Beyond Bright; 7 Reading Lamps (0–2 free) |
| 4 | 5 / 6–7 | 2 / 2 *(Giant: 3)* | 20 | 16 / 22 / 50 *(+Blazing)* | **Blazing Sun unlocks** (lights Rings 1–4!) |
| 5 | 5 / 6–8 | 2 / 2 *(Giant: 3)* | 22 | 18 / 25 / 54 *(+Blazing)* | Beyond Blazing; Mirror Sightlines give risky free light |
| 6 | 6 / 7–8 | 2–3 / 2–3 | 24 | 20 / 28 / 58 *(+Blazing)* | Toll Barriers tax gems; Blazing keeps Rings 1–4 clear |
| 7 | 6 / 7–8 | 3 / 3 | 26 | 22 / 30 / 62 *(+Blazing)* | Sealed Bulkheads preserve lit pockets |
| 8 | 6 / 7–8 | 3 / 3 | 28 | 24 / 32 / 66 *(+Blazing)* | Stillness Bands freeze light-burn while motionless |
| 9 | 6 / 7–9 | 3 / 3 *(Giant: 4)* | 30 | 26 / 36 / 72 *(+Blazing)* | Plumb-Beacons anchor lit islands at the outer rim |

---

## Part 3: 3D View & Asset Optimization Audit (`src/stage/`, `src/stage/carved/`, `src/ui/art.ts`)

### 3.1 Exact Measured Asset & GPU VRAM Inventory

Measured directly from the current `Godmarket-ring-3` workspace (calculating decoded GPU VRAM as `width × height × 4 bytes × 1.333` for RGBA8 + mipmaps):

| Asset Group | Location | Files | Disk (WebP) | Est. GPU VRAM (RGBA8+mip) | Largest Single Textures |
|---|---|---:|---:|---:|---|
| **3D Ring 1 + Shared + Heroes** | `src/stage/carved/art/*.webp` | 56 | 6.04 MB | **134.2 MB** | `bakery.webp` (1134×1244, 7.2 MB), `city.webp` (1841×582, 5.5 MB), `ground.webp` (1024², 5.3 MB), 9 hero sheets (~4.8 MB each = **~43 MB!**) |
| **3D Ring 2 (Pale Ward)** | `src/stage/carved/art/ward/*.webp` | 41 | 5.07 MB | **111.3 MB** | `laundry.webp` (903×836, 3.8 MB), `wardrow.webp` (967×754, 3.7 MB), `waiting.webp` (849×820, 3.5 MB) — avg **2.7 MB/building** |
| **3D Market** | `src/stage/carved/art/market/*.webp` | 40 | 2.34 MB | **40.2 MB** | Temples ~600×715 (~2.2 MB each) |
| **3D Foes** | `src/stage/carved/art/foes/*.webp` | 8 | 1.35 MB | **38.0 MB** | `guests.webp` (1024×1176, 6.1 MB), `unnamed.webp` (1024×1096, 5.7 MB) |
| **3D Gods** | `src/stage/carved/art/gods/*.webp` | 9 | 1.88 MB | **48.5 MB** *(lazy per god)* | `bram.webp` (1024×1602, 8.3 MB), `tamsin.webp` (1024×1431, 7.5 MB) |
| **2D Stage & Maps (`SCENES` + art)** | `public/art/*.webp` | 170 | 18.84 MB | **679.3 MB** *(all files)*; **~240 MB** loaded at boot in `SCENES` | `map-0-tall` (3285×1848, **30.9 MB**), `title-tall` (**25.5 MB**), `map-2-ward` (**22.4 MB**), `map-1` (**22.4 MB**), `map-0` (**22.4 MB**), `map-2` & `map-3` (**14.4 MB** each) |
| **Procedural Ground Masks** | `board-world.ts:32` (`MASK = 2048`) | 1/ring | 0 MB | **22.3 MB / ring** (**67 MB** for 3 rings) | 2048×2048 `CanvasTexture` with mipmaps per ring |
| **Framebuffers & Shadow Maps** | `deep.ts:22`, `board-world.ts:19` | — | 0 MB | **~55–85 MB** | 4× MSAA `WebGLRenderTarget` (up to 2560×1440) + 2048² shadow map per active ring |

**The Mobile RAM Danger:** Today, with **zero disposal on ring switch**, a phone player who opens Rings 1, 2, and 3 in one session accumulates:
- `SCENES` (2D startup textures): **~220–240 MB**
- Market + Ring 1 + Ring 2 + Ring 3 (if unoptimized at Ring 2's size): **40 + 134 + 111 + 125 = 410 MB**
- 3 × Ground Masks + RenderTarget + Shadow Maps + Foes + Gods: **~150–190 MB**
- **Total resident GPU VRAM: ~780+ MB** — far past iOS Safari (~250–380 MB) and mid-range Android Chrome WebGL limits, causing `webglcontextlost` and forcing fallback to flat maps (or tab reloads)!

---

### 3.2 Seven Concrete 3D & Asset Bottlenecks Found in Code

1. **Bug/Limit — 5-Lamp Shader Ceiling Breaks Ring 3's 7 Reading Lamps (`paper.ts:8, 25` & `board-world.ts:90`):**
   - `shared` only defines 5 lamp slots (`uLitX`/`uLitZ`/`uLitR` vec4 for lamps 0–3, plus `uLit5` vec3 for lamp 4). `board-world.ts:90` routes every `i > 3` into `uLit5`, so Ring 3 lamps #5 and #6 overwrite lamp #4!
   - **Fix (shared with `@stage-3d`):** Replace `uLit5` with a second unrolled `vec4` triplet (`uLit2X`, `uLit2Z`, `uLit2R`) supporting up to **8 lamps** with zero shader loops (preserving fast compile times).
2. **Oversized Ring 2/3 Building Cutouts (`tools/art-prep/carved_stage.py`):**
   - Ring 2 cutouts average ~850×800px (2.7–3.8 MB VRAM each; 111 MB total), even though on screen a building spans only ~150–320px at normal zoom (~512px max fully zoomed).
   - **Fix:** Cap Ring 3 `archive()` cutouts to **max 512px longest edge** (640px for major landmarks, 384px for filler houses/carts/paper-stacks) → cuts Ring 3 from **~125 MB → ~35–42 MB VRAM** (~3x reduction) and shrinks downloads ~2.5x. Later, run the same 512px cap pass on Ring 1 & Ring 2 cutouts to reclaim another **~140 MB VRAM**!
3. **2048×2048 Ground Masks (`board-world.ts:32`):**
   - Every ring allocates a 2048×2048 RGBA8 `CanvasTexture` with mipmaps (**22.3 MB VRAM per ring**) purely to store smooth R/G/B weights for roads, grass, and canals — which the fragment shader immediately perturbs with procedural `noise()` anyway!
   - **Fix:** Drop `MASK` to `1024`, set `mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter;` → cuts each ring's mask from **22.3 MB → 4.0 MB** (**~55 MB saved** across 3 rings).
4. **Wasted Hero/Demo Textures on Every Ring Board (`plans.ts:18` & `board-world.ts:102`):**
   - `RING_ONE.art` uses `import.meta.glob('./art/*.webp')`, which eagerly loads **all 9 hero puppet sheets (~43 MB VRAM!)** into Ring 1's texture table even though `people.ts` loads only the active crew's hero sheets on demand!
   - `board-world.ts:102` unconditionally constructs `new Ravener(T.ravener, ...)` and `new Guest(T.guest, ...)` even when `host` is passed (live game), then immediately hides them (`if (host) man.visible = foe.visible = false`).
   - **Fix:** Use explicit globs per ring (never `./art/*.webp`), omit `ravener`/`guest` when running under `host`, and guard demo puppet instantiation behind `if (!host)`.
5. **Startup 2D `SCENES` Bloat & Blob-URL Memory Leaks (`src/ui/art.ts` & `src/stage/stage.ts`):**
   - `loadArt()` (`art.ts:24`) eagerly fetches, decodes, and uploads ALL 19 `SCENES` to WebGL at startup — including `map-0-tall` (30.9 MB) on landscape desktops, `map-2-ward` (22.4 MB) before Ring 2 is open, and every flat map + `-sea` mask even when the player is using 3D carved boards!
   - `drawn()` (`art.ts:17`) calls `URL.createObjectURL(file)` without ever revoking it, and `kept.push(img)` pins every decoded `HTMLImageElement` in CPU RAM forever!
   - **Fix:** (a) Keep `map-3-archive` / `map-3-archive-sea` + Ring 3 sprites strictly in lazy `ARCHIVE_ART` (never startup `SCENES`); (b) Skip loading `*-tall` scenes on landscape screens (and vice versa); (c) Defer uploading flat `map-1`/`map-2-ward`/`map-3-*` to WebGL until Legacy look or fallback is active; (d) Call `URL.revokeObjectURL(img.src)` after `img.decode()` / `stage.take()` and stop pinning offscreen stage-only images in `kept`.
6. **Zero Disposal on Ring Switch (`deep.ts` & `host.ts`):**
   - `deep.ts` keeps `market`, `ring`, `ward`, and soon `archive` permanently live in memory, and `host.ts`'s `had` texture cache never calls `.dispose()`. With Rings 4–9 coming, keeping all rings live is impossible on phones.
   - **Fix (Ring 4+ Architecture — Active + 1 Warm Ring LRU):**
     - Always keep **Market** warm (only 40 MB, visited every night) + **1 Active Ring** (current ring) + optionally **1 Warm Ring** on desktop (`deviceMemory >= 8` or non-coarse pointer).
     - On mobile/phone (`pointer: coarse`), when entering Ring N, **dispose the previous ring's `THREE.Scene` geometries, materials, `mask` CanvasTexture, shadow map, and ring-exclusive textures** (ref-counting shared textures like `ground`, `wall`, `sun`, `lamp`, `oak` in `host.ts` so shared textures are never evicted!).
     - Result: even with **9 full rings built**, mobile GPU VRAM stays bounded at **~160–220 MB** forever!
7. **Draw Calls, Per-Frame Uploads, & Mobile Shader Cost (`board-world.ts`, `people.ts`, `host.ts`):**
   - **Lantern duplication (`board-world.ts:87`):** `plan.lanterns.map(...)` creates a new 64×64 `<canvas>`, `CanvasTexture`, and `PlaneGeometry` per lantern. Share **1 texture + 1 geometry** across all 7 lanterns.
   - **Idle walk-line GPU uploads (`board-world.ts:126`):** `along(line, ...)` + `inkLine.instanceMatrix.needsUpdate = true` + `dashes.instanceMatrix.needsUpdate = true` run **every single frame even when `line.length === 0`**. Guard with a dirty flag / `if (line.length || inkLine.count)`.
   - **Hero puppet draw-call explosion (`people.ts:18`):** `edge()` adds an 8-instance outline `InstancedMesh` + a hidden-hatch `Mesh` to **each of the 12 limbs** = **36 draw calls per hero** (324 draw calls for a 9-hero crew!). Medium-term win: merge static/outline passes or render the 12-limb hero into a small cached/batched pass or skip the 8-instance rim on `level === 0` low-detail mobile.
   - **Anisotropy & MSAA on mobile (`host.ts:7`, `deep.ts:22, 53`):** `host.ts` hardcodes `x.anisotropy = 8` on every texture; cap to `Math.min(4, maxAniso)` on coarse/mobile devices. On phones (`level <= 1`), dropping `WebGLRenderTarget` `samples` from `4` to `2` (or `0` at `level === 0`, already done) cuts framebuffer bandwidth by ~50%.

---

### 3.3 Prioritized 3D Optimization Roadmap

| Priority | Action | File(s) | VRAM / Perf Impact | When |
|---|---|---|---|---|
| **P0 (Done in Step 4)** | Expand `paper.ts` `uLit*` from 5 → 8 unrolled lamp slots | `paper.ts`, `board-world.ts` | Fixes Ring 3's 7 Reading Lamps bug | **Applied by `@stage-3d`** |
| **P0 (Done in Step 4)** | Cap Ring 3 `archive()` cutouts to 512px (640px landmarks, 384px filler) | `tools/art-prep/carved_stage.py` | **−75 MB VRAM** (20 new cutouts = 24.3 MB; projected full 41 = ~49.8 MB vs 111 MB Ring 2) | **Applied by `@stage-3d`** |
| **P0 (Done in Step 4)** | Drop `MASK` 2048 → 1024 + disable mipmaps | `board-world.ts` | **−55 MB VRAM** across 3 rings | **Applied by `@stage-3d`** |
| **P0 (Done in Step 4)** | Explicit `ARCHIVE_THREE` glob + `if (!host)` demo guard + lazy `ARCHIVE_ART` + `three?.setLevel(n)` | `plans.ts`, `board-world.ts`, `art.ts`, `deep.ts`, `stage.ts` | **−60+ MB startup VRAM**; avoids loading unused hero/flat sheets | **Applied by `@stage-3d`** |
| **P0 (Done in Step 4)** | Share 1 lantern glow texture/geo + skip empty `line` matrix uploads | `board-world.ts` | Cleaner frame loop, fewer GPU uploads | **Applied by `@stage-3d`** |
| **P1 (Next)** | Guard demo `Ravener`/`Guest` behind `if (!host)` + trim `RING_ONE.art` glob | `plans.ts`, `board-world.ts` | **−43 MB VRAM** (stops loading all 9 hero sheets on Ring 1!) | **Ring 3 Polish** |
| **P1 (Next)** | Lazy-load flat `map-*` textures only on Legacy/fallback + revoke blob URLs | `src/ui/art.ts`, `stage.ts` | **−140–180 MB VRAM** on 3D devices | **Ring 3 Polish** |
| **P1 (Next)** | Downscale Ring 1 & Ring 2 cutouts to 512px cap | `carved_stage.py` | **−120–140 MB VRAM** | **Before Ring 4** |
| **P2 (Ring 4)** | Ref-counted texture cache + **Active + 1 Warm Ring LRU disposal** | `deep.ts`, `host.ts`, `board-world.ts` | Caps mobile VRAM at **<220 MB** even across all 9 rings! | **Ring 4 Prep** |
| **P2 (Ring 4)** | Reduce hero puppet outline draw calls (`36/hero` → `<=12/hero` on 6–9p crews) | `people.ts` | Smooth 60 FPS for 6–9 player Giant Boss fights | **Ring 4 Prep** |
