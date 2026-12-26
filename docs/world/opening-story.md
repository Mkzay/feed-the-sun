# The opening story

*26 December 2026. **Approved by the creator, and in the game** with its pictures: [the opening](../art/previews/opening-pictures.jpg) and [the title screen](../art/previews/title-screen.jpg). It has no voice yet. The ten lines for the narrator are in [the voice brief](../../antigravity/START-HERE.md).*

The sea is a sea of darkness. It covers the outer rings, and the city's sun can push it back as far as Ring 4, never farther. Some nights it draws back by itself.

This file is safe to share: it doesn't give away the story secret.

## The lines

| | The narrator says | The picture |
|---|---|---|
| 1 | The morning the sun went out, people were buying bread. | New: the bread queue looks up (painted) |
| 2 | The dark came in after it, slowly, like a tide. So the gods built walls, ring after ring, to keep it out. | New: giant hands set the walls (painted) |
| 3 | Then the gods went to war with each other. The walls broke, and the dark came through. | New: the walls break (painted) |
| 4 | Anyone it covers is gone. Sometimes a thing walks back out wearing their face. | New: someone at the edge of the light (painted) |
| 5 | One city is still lit. We built a sun of our own, and it eats gemstones. | The city scene already in the game |
| 6 | Feed it well, and its light reaches the fourth ring. With enough gems, people say, it could light the whole world. | New: the rings from above, lit (painted) |
| 7 | Feed it less, and the light stops at the second. Then the first. Then it's only us, behind the wall. | The same picture, with the light shrinking |
| 8 | Some nights the dark draws back, and nobody knows why. We go out then, to look for gems where our neighbours used to live. | New: the gate opens (painted) |
| 9 | The gods will help you, for a price. A memory, or your name. They have no use for money. | The Market painting already in the game |
| 10 | Be home before the dark is. And try to remember who you're going home to. | New: a lit doorway (painted) |

**Kept back for later in the story:** why the dark draws back, what the gems are, who the gods were, and how far the sun can shine. Line 6 gives the city's hope, so that finding the limit hurts.

## The sun's stages, in the city's words

One line for each stage, for the game to show in the morning. The stages are the locked ones in part 2 of [the brainstorm](../brainstorm.md), which has the story secret in it.

| The sun | Light reaches | What the city says |
|---|---|---|
| **Blazing** | Rings 1 to 4 | You can see all the way to the fourth ring this morning. People came out just to look. |
| **Bright** | Rings 1 and 2 | The light reaches the second ring. Children are playing in the street. |
| **Dimming** | Ring 1 | The light stops at the first ring. Bread costs more today. |
| **Guttering** | The city only | The first ring went dark last night. Some of the neighbours didn't come to breakfast. |
| **Out** | Nowhere | The sun went out at noon. Hold on to someone. |

## How it plays

- It plays once by itself, before the first choice of heroes. "Watch the opening" on that page plays it again. Next and Skip work with a key, a controller or a finger.
- It lasts just under two minutes with the voice. If a recording is missing, that line stays long enough to read twice.
- **Line 1:** the sun fades out while you watch. **Line 3** cuts in hard, with a jolt. **Line 6:** the light spreads out to Ring 4. **Line 7:** it falls back to Ring 2, then Ring 1, then only the city.
- Upright screens have their own camera moves, because only a slice of each picture fits.
- **The voice:** take 2 of all ten lines, chosen by the creator. The files are `public/voice/intro-1.mp3` to `intro-10.mp3`. To change a line, replace its file. The light in lines 6 and 7 is timed to the words, in `SHOTS` in `src/ui/intro.ts`. The Effects slider sets how loud the voice is.
- The eight older lines and their recordings are no longer used. The recordings are kept in `antigravity/voice`.

## Still to match

- **Done:** the game's words speak of the dark, and a well-fed sun keeps the nearest rings safe.
- **The Market and Ring 1 pictures still show water.** Line 9 uses the Market picture too. They were painted before the sea became darkness.
