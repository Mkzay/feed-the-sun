# Round 2: 26 December 2026

The same five AI testers' jobs, played on the version that came out of [round 1](round-1.md). They are useful for finding faults. They can't tell you how it feels to a real person.

**These scores are from before the fixes below.** Nobody has scored the version you have now.

| Tester | Round 1 | Round 2 |
|---|---|---|
| **Art director** | Art 9, type 8, layout 6, motion 5, consistency 7, console feel 6.5 | Art 9, type 8, layout 6.5, motion 7, consistency 7.5, console feel 7.5 |
| **Sound** (measured from recordings) | Music 4, effects 5, mix 3, atmosphere 5, reaction 4 | Music 6, effects 7, mix 7, atmosphere 7, reaction 7 |
| **Keen board gamer** (won 1 of 4) | Depth 5, tension 7, clarity 6, replay 4 | Depth 5, tension 8, clarity 8, pacing 7, replay 4, fun 7 |
| **Brand-new player, on a phone** (won 0 of 2) | First impression 9, fun 7, play again 8, clear without the Rules 4, after them 8 | First impression 9, fun 7, play again 8, clear without the Rules 5, after them 8 |
| **Controls** (controller, keys, touch, TV) | Controller 6, keyboard 6, touch 4, pacing 5, readability 8 | Controller 6, keyboard 7, mouse 6, touch 4, feedback 7, pacing 6, readability 7 |

**Loved, so keep:** the art, "The Bearer forgets the Ravener" and the scratched-out face, dice that show your odds, "Take the Pain?", the sea taking a terrace, the sun growing brighter with every gem.

**Weakest:** depth and reasons to play again. Better screens won't fix those. They need the bigger ideas in the [roadmap](../roadmap.md).

## What changed

| They said | Now |
|---|---|
| "Finish the Ebb" ignored most taps on phones, so a game couldn't be finished | Hidden hero cards were catching the taps. Fixed, and the button now responds everywhere on phone, small phone, wide phone and tablet |
| Double-clicking "Single player" started two games on one save | Only the first click counts |
| Pausing didn't pause: the sea could rise behind the menu | The story stops while Pause, Rules or Settings is open, and carries on where it was |
| Bargains come before you know who the heroes are | You meet the three of them first. Choosing a hero's card opens a page with their powers, health, debt, gift and relics |
| Touching a place just to look could spend an action | On touch, looking is always free. Only the big button acts |
| Fights happen in a box over the map | The enemy stands in the terrace itself, takes the cut, and falls apart |
| The sun is a number, not a light | The city is lit by it. A dying sun is small and red, and each gem flies up into it |
| Panels simply fade in | They are carved in, like the woodcuts |
| The same place could be searched again and again | Each place pays once per Ebb, then it is crossed out |
| Forget Me was never worth an action | It is free now, twice per Ebb |
| The enemy panel promised 3 wounds when the hit was 1 | It shows the real number, and says when Ansel's gift will stop it |
| "That is enough for everyone" ignored the gems you still burn for light | It counts them first |
| The highlight suggested pointless trips | It never points down when nothing is left there, and picks "All together" when the whole crew can go |
| The ending didn't say if you had won | It says so in its first line, and shows which god takes a year from whom |
| "1 wound coming", but why? | It names the reason: no light, or an enemy |
| A second controller did nothing | The game follows whichever controller you press |
| Sound: a dull menu, drone out of tune, quiet second enemy | A menu theme, everything in key, and new sounds for good, bad and "enough" |

## The rule changes

All of them are in `src/engine/rules.ts`: `placePaysOnce: true`, `forgetMeCost: 0`, and quiet places now find gems on 4 to 6.

A careful computer player, over thousands of games, wins this often:

| Plan | With gifts | Without gifts |
|---|---|---|
| Always the risky place | 42% | 35% |
| Always a plain place | 37% | 32% |
| Always the quiet place | 40% | 37% |
| Two risky, one quiet | 45% | 39% |
| Start on Terrace 2 | 56% | 45% |
| Straight to Terrace 3 | 53–57% | 40–45% |

Under the old rules the best plan was to search one good place over and over. That is gone. Going deep early is still the strongest plan, though a new player won't find it at once.

## Checked after the fixes

- All 10 rule tests pass.
- Every screen was photographed on 8 device sizes, and the faults in the pictures were fixed.
- Robot players made 2,240 presses over 12 games on phone, tablet and laptop sizes. Nothing froze or broke, and no button was covered.
- Every sound was measured: none is loud enough to distort.

## Not checked

- **Nobody has listened to it.** Play it once on headphones and once on a phone speaker.
- **No real phone, tablet, TV or controller.** They were all imitated on a computer. A phone call in the middle of a game on an iPhone needs a real iPhone.
- **Real people.** Watch two or three play without helping them. Ask where they got bored.
