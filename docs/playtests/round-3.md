# Round 3: three nights

26 December 2026. Four AI testers played, each with a different background. No real people have tested it yet, and nobody has listened to the sound.

## Scores out of 10

| Tester | Scores |
|---|---|
| Newcomer (phone) | First impression 9, clear without rules 6, fun 8, wanting the next night 8, play again 8 |
| Board gamer (desktop) | Depth 7, tension 8, clarity 7, pacing 6, replay 7, fun 7 |
| Controls tester | Controller 7, touch 6, keyboard 8, pacing between nights 7, reading on a TV 7 |
| Art director | Art 9, type 8, layout 7, motion 6, consistency 7, console feel 8 |

These were given before the fixes below.

## What was fixed

- **The wrong hero could move on touch.** After switching hero, the old hero's button stayed and still worked. This was in the one-night game too.
- **A fallen hero could be lost without warning** when the last hero standing went home. The game now says so and asks twice.
- **Hurried presses** could skip an omen or a god's offer unread. Those screens now ignore presses for a moment.
- **The highlight** no longer waits on "End round", "Walk past" or something already done. "Take it all back" asks twice.
- **The sun's goal** is explained: above 0 the city lives, at 6 a hero rises, and the last night needs 6 to win.
- **The carrying limit, the sea's punishment and shrunken rewards** are all shown before you choose.
- **Mornings** start in the dark, and the sun climbs only as far as you paid for.
- **Last Kindness** now really counts as a win.

## Balance

A careful bot, 900 to 1,200 games each. Trust the gaps, not the exact numbers.

| Way of playing | Wins | Saves everything |
|---|---|---|
| Buys nothing | 51% | 33% |
| Pays years every night | 52% | 27% |
| One memory, then years | 55% | 28% |
| Buys only on the last night | 58% | 31% |

**Tried and dropped:** gifts costing two years on the last night. It cut steady buyers to 34% and still rewarded waiting. A gift on the last night now adds 1 debt instead.

## How it is checked now

- 23 automatic tests, including opening real saved games from the older version.
- `tools/playtest/controls.mjs` presses buttons as a hurried player would: 14 checks.
- Bots play whole games through the real screens.

## Not checked

- Real people, real phones, real controllers and a real TV.
- How anything sounds.
- How long three nights take a person.
