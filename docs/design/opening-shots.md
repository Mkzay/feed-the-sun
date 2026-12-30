# The new opening: the shots

*29 December 2026. The words are in [the script](opening-script.md), which you agreed. This page says what the camera sees.*

**Two pictures for each line, and one more to end on: twenty-one in all.** One shows the place, the other goes close. Gemini turns each picture into its own short clip, and I cut between them on the narrator's words. A clip that goes wrong at the end is simply cut earlier.

| Line | Wide shot | Close shot | The cut |
|---|---|---|---|
| **1.** Always a dark, but we had the sun | **1a.** A golden land from high up, one city in the middle, a thin black line all round. *The camera glides forward* | **1b.** The last field in the world. A child sits on the fence with their back to a still wall of black, eating an apple. *Only the grass moves* | Calm, slow |
| **2.** The sun went out | **2a.** A busy street in morning sun. *People move, the light is warm* | **2b.** Faces turned up, the light gone from them, a black disc in the sky. *A ball rolls away over the stones* | Hard, on "went out" |
| **3.** The dark began to move | **3a.** The land of 1a under a black sky. *The dark rolls in, village lights go out* | **3b.** One farmhouse window with a candle. *The dark slides over the glass, and the candle is gone* | Slow, then quiet |
| **4.** Each god built a ring | **4a.** The gods, tall as mountains, round the dead sun. *A last glow fades in their hands* | **4b.** From above, over the city. *Ring after ring rises out of the ground* | On "So" |
| **5.** Safe, until one wanted to rule | **5a.** The street of 2a by lamplight, the wall behind the roofs. *Children play again* | **5b.** One god far off, dark against the sky. *It lifts a crown, and the other heads turn* | On "Then" |
| **6.** War, and the farthest wall | **6a.** Two huge shapes behind the horizon. *White flashes, and the ground shakes* | **6b.** From the city wall, over thousands of lamps. *One far gap, then ring after ring goes black* | Three quick flashes, then one long shot |
| **7.** We built a sun | **7a.** Tired faces by candlelight, hands on a chain, the side of a great bronze ball. *They pull* | **7b.** The roofs of the city, all dark. *The bronze ball rises above them* | On "So" |
| **8.** It burns gemstones | **8a.** Two hands over an opening in the bronze. *Gems fall in, and light bursts out* | **8b.** The city from above. *The light spreads over the near rings, then shrinks back* | The burst, then wide |
| **9.** Tonight, that's you | **9a.** Black street stones, very close. *One gem glints, then another* | **9b.** Three hooded people with torches, from behind. *The gate opens on the street of 2a, dark and empty* | A pause before "Tonight" |
| **10.** Be home before the dark is | **10a.** A child in a lit doorway. *They lift a hand* | **10b.** From outside the gate. *It closes, and the light narrows to a line, then nothing* | Slow, then black |
| **The end.** No words | **10c.** All the rings from straight above, the city in the middle and the sun shining over it. *We rise up and away from the city until every ring is in view* | | Out of the black, and the title comes in over it |

## The words that go with every picture

> Rough hand-carved woodcut print, coarse uneven black outlines, visible gouge marks, flat inks with paper grain. A film still: one clear subject, strong depth from near to far, light from one side. The dark is thick and black like ink, never water. No text, no letters, no numbers, no signs, no border, no frame.

- **Sunlight** (1a, 1b, 2a) is the only time the whole picture is bright. After that, warm gold only comes from lamps, candles, torches, gems and our own sun
- **10c is a picture we already have:** [the rings from above](../../art/source/full/opening-06-rings.png). You chose it for the ending, 29 December. 8b is made from it, so the light in line 8 and the last shot are the same place
- **1a is the parent** of 3a and 4b. **2a is the parent** of 2b, 5a and 9b. Each is made from its parent, so the place stays the same

## Where we are

- [x] **1a** and **2a**, painted 29 December: [both together](../art/previews/film-first-two.jpg). *You liked them*
- [x] Both animated by Gemini as a test, 29 December: `1a-land.mp4`, `2a-street.mp4` and the two cut together, in `art/source/film/`. *You look at them before anything more is painted*
- [x] Thirteen more, painted 29 December: 1b, 2b, 3a, 3b, 4b, 5a, 6b, 7b, 8b, 9a, 9b, 10a, 10b. [All of them side by side](../art/previews/film-all.jpg)
- [x] The last five, painted in the night of 29 December: 4a, 5b, 6a, 7a, 8a
- [x] The ending, 10c, was already painted
- [ ] The same pictures for a phone held upright
- [x] Six clips by Gemini: 1a, 2a, 3a, 5b, 6b and 8a, in `art/source/film/`. *Then its limit for the day was reached, 30 December*
- [x] The other fifteen move without Gemini: the camera, the light and the dark are drawn over the picture by `tools/film/cut.py`
- [x] The first whole film, with sound and words, 30 December. *You like the pictures and want nothing changed there*
- [x] New music instead of the made hum, 30 December: `art/source/film/music.mp3`, by Gemini
- [x] The narrator's voice, 30 December: Enceladus, low and breathy. *You chose it.* Ten lines in `art/source/film/voice/`, and every shot is as long as its words need
- [ ] Your word on the film with the voice
- [ ] If you want them: Gemini clips of the shots with people, where real movement helps most: 9b, 7a, 10a, 6a, 4a, 1b, 2b, 5a

## What the first two clips taught us

- **It works.** In both clips the houses, the city and the people keep their shapes for all ten seconds
- **Small movements only.** In the first try of the street the children turned round, the girl became a boy, and a second baker walked in. In the second try everybody stayed in their own place, and it was right
- **Say what stays the same,** person by person, and that the number of people never changes
- **A still camera** for shots with people. The camera moves in shots of places
- **Two pictures in one clip:** the street goes from morning to dark in one shot. So 2b can go close on one face
- **A quick clip is ready in about two minutes.** One that takes longer than five is stuck: send it again in a new chat
- **The middle is often the best part.** 3a rolls back at the end, 5b lets go of the crown, 8a needs its last seconds. The list `CLIP` in `tools/film/cut.py` says where each one starts
- **Gemini barely lifted the bronze ball** (7b), so ours stays
- **The sound comes from us.** Gemini adds its own, but it didn't go silent when it was told to
