# Round 1: 25–26 December 2026

Five AI testers, each with a different job, each in their own browser. They are useful for finding faults. They are not a substitute for real people, above all on the question "is it fun?".

| Tester | Scores out of 10 |
|---|---|
| **Art and interface** | Art 9, type 8, consistency 7, console feel 6.5, layout 6, motion 5 |
| **Sound** (measured from recordings) | Effects 5, atmosphere 5, music 4, reaction 4, mix 3 |
| **Board game expert** (won both games) | Tension 7, clarity 6, depth 5, replay 4 |
| **Brand-new player** (lost both, wanted another go) | First impression 9, fun 7, replay 8, clear without the Rules 4, clear after the Rules 8 |
| **Controls** (controller, keys, touch, TV) | Readability 8, controller 6, keyboard 6, clarity 6, pacing 5, touch 4 |

**Loved, so keep:** the art, Vessa, the writing, the dice that show your odds, the ending where there isn't enough for everyone.

## What changed

| They said | Now |
|---|---|
| A new player can't tell what they need | "Bring home 11 gems" before the first bargain, and a counter in the corner all game |
| Buttons didn't work on phones | An invisible layer was catching taps. Fixed, and checked place by place |
| Mashing a button ends rounds by accident | Ending a round lists what will happen, then asks for a second press |
| Every search place is the same | Each terrace has a quiet place (no enemies, fewer finds) and a risky one (more enemies, bigger finds) |
| Fighting isn't worth it, and enemies can be ignored | A win pays up to 3 gems, and an enemy left alone hits for 1 wound |
| Moving three heroes is slow | "All together" on the stairs |
| Travel, dice and stories can't be skipped | One press skips them |
| Arrow keys jump to odd places; long text can't be scrolled | The map, lists and pages are now separate areas, and text scrolls |
| Half the map is hidden on phones | Arrows at the edges, and dragging works |
| Finishing buttons were off screen on small phones | Always in view |
| Starting a new game wiped the old one | It asks first |
| Sound was thin, uneven and quiet on small speakers | Rebuilt: each terrace has its own music layers, danger adds a layer, and each hero and enemy has a sound |
| Places had plain dots | A small woodcut picture for each place |

## The rule changes

All of them are numbers in `src/engine/rules.ts`. To get the first version back, set `fightGems: 2`, `strikeWounds: [0, 0, 0, 0]`, and give the quiet and risky places the same numbers as the plain one.

A simple computer plan, over thousands of games, wins this often:

| | With gifts | Without gifts |
|---|---|---|
| First rules | 41% | 27% |
| New rules | 35% | 27% |
| New rules, always the quiet place on Terrace 3 | 28% | 25% |
| New rules, always the risky place on Terrace 3 | 30% | 26% |

No place is the right answer every time, which is the point.

## Not changed

Two bigger ideas from the expert need a decision first. They are in the [roadmap](../roadmap.md).
