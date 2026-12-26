# Job 1 Report: Sound

Branch: `gemini/sound` (worktree at `../Godmarket-gemini`, started from `main` at `5ca08e5`).

All sound is made in code with Web Audio. No outside recordings were added, so there are zero licensing questions and `public/sound/` is empty (0 bytes).

## 1. What was made and which files changed

**New files**
- `src/audio/instruments.js` — shared mastering chain (warm glue compressor + safety limiter), carved-stone hall reverb, speech-notched buses for the opening narrator, and acoustic instruments (plucked wooden lute, bowed cello and viola, dark horn, bronze bell, gem chime, woodblock, frame drum, deep drum, bone dice, stone scrape, and dry dark air).
- `src/audio/music.js` — evolving music engine where every main mood lasts over 3 minutes before repeating:
  - **Title (`theme`)**: 8 movements, **3:38** (`218s`).
  - **The Market (`market`)**: uneven 7/8 pulse across 8 chapters, **4:01** (`241s`).
  - **Ring 1+ (`deep`, depths 1–3)**: 12 chapters, **4:12** (`252s`).
  - **Danger (`threat`)**: 10 chapters, **3:28** (`208s`).
  - Blends smoothly between moods. The sea of darkness is dry sub-bass and faint ash air — no water, waves, or surf.
- `src/audio/sfx.js` — keeps all **61** old sound names and adds all **13** new names (**74** total):
  - **Most-heard sounds (never repeat twice in a row):** `step` (5), `dice` (5), `tap` (4), `gem` (5), `win` (4), `hurt` (4), `enemy` (4), `nothing` (4).
  - **New sounds:** `clue`, `key`, `bossWake`, `bossHit`, `bossSteps`, `bossAsks`, `bossFalls`, `gateOpen` (~6.6s active), `guestTakes`, `turnedSlows`, `dig`, `listen`, `spendGem`.
- `src/audio/opening.js` — ten quiet background soundscapes for the ten painted opening scenes, filtered around the voice band so the narrator stays easy to hear, with clean fade-outs and cleanup on skip or end.
- `tools/sound-room.html` — standalone page with buttons for every music mood, all ten opening scenes (background only or with the narrator recording), all multi-version sounds (showing which version just played), all 13 new sounds, and all existing sounds, plus Music/Effects sliders, live level bar, and Stop all.
- `antigravity/reports/sound.md` — this report.

**Changed files**
- `src/audio/synth.js` — wires `instruments.js`, `music.js`, `sfx.js`, and `opening.js` together while keeping every old call working.
- `src/audio/synth.d.ts` — keeps `Mix`, `Synth`, and `makeAudio` compatible and types the new helpers.
- `src/audio/audio.ts` — adds `openingScene(index)` while keeping `wakeAudio`, `sound`, `hold`, `music`, `recording`, and `say` working as before.
- `src/ui/intro.ts` — **sound and music calls only**: starts/stops `openingScene(i)` per scene, softens the music blend underneath the narrator (`hold(.28, ms)`), and fades everything out cleanly on skip or finish.

## 2. How to try it

From a terminal in the Gemini worktree:

```powershell
cd "c:\Users\USER\Documents\Github\Shipped Projects\Godmarket-gemini"
npx vite --port 5180
```

(Ports 5178 and 5179 were left alone.)

1. **Sound Room (no need to play the game):** open <http://localhost:5180/tools/sound-room.html>.
   - Nothing plays until your first click.
   - Try the **Music Moods** buttons and watch the chapter/cycle readout (`4:01` for Market, `4:12` for Ring 1, `3:38` for Title, `3:28` for Danger).
   - Try **Opening Scenes (1–10)** with **Background only** and **With narrator**.
   - Click `step`, `dice`, `tap`, `gem`, `win`, `hurt`, `enemy`, and `nothing` several times to hear different versions and watch the version badge change.
   - Click the **13 New Sounds** (`gateOpen` takes about 6.6 seconds).
   - Move **Music** and **Effects** sliders to check balance.
2. **In the real game:** open <http://localhost:5180>, click into the game, and watch the opening with the narrator.

## 3. What was tested, and what couldn't be

**Tested**
- `npx tsc --noEmit` — passed.
- `npm test` — **108 / 108** passed.
- `npm run build` — passed.
- Automated `OfflineAudioContext` audit in headless Chromium:
  - All `74 / 74` sound names exist (`0` missing old, `0` missing new).
  - Consecutive plays of all 8 multi-version sounds never repeated (`0` failures across 20 plays each).
  - Rendered all `101` sound versions (74 names + extra versions): none silent, none clipping after final tuning (loudest peaks: `enough` `-1.13 dB`, `I` `-1.35 dB`, `dice#5` `-1.36 dB`; `gateOpen` active `6.58s`, peak `-3.35 dB`).
  - Verified Music slider at `0` silences music/ambient/opening-music buses (`0.000081` tail from ramp) and Effects slider at `0` silences effects/reverb/opening-fx buses (`0`).
  - Verified all 4 music mood cycles are over 3 minutes (`title` `218s`, `market` `241s`, `ring1` `252s`, `danger` `208s`) and render cleanly without clipping (`-6.25 dB` to `-7.56 dB` peak).
  - Verified all 10 opening scene beds render cleanly beneath voice level (`-6.88 dB` to `-17.77 dB` peak).
- Automated Sound Room & main game page check at `http://localhost:5180`:
  - Confirmed audio waits for the first click (`Waiting for your first click`).
  - Confirmed clicking moods, opening scenes (background + narrator), and multi-version sounds works with `0` page errors and `0` failed requests (`BAD_URLS: []`).

**Couldn't be tested**
- I can't hear audio with human ears. Please listen on real speakers/headphones and on an iPhone to judge musical feel, narrator-to-background balance, and whether any sound feels harsh or too quiet.
- The 13 new sounds aren't triggered inside gameplay yet, only in the Sound Room.
- Because the main game's `water` and `ripple` map-hover names are legacy names, I kept them working (slightly gentler) so existing callers don't break.

## 4. Anything weak, unfinished, or needing a decision

- Synthesized bowed strings and horns still sound warmer and more organic than before, but they are still made in code rather than played by real musicians. If any sound feels thin on your speakers, tell me which button in the Sound Room and I can reshape it or add a licensed recording.
- `wind` (`-28.75 dB` peak) and `calm` (`-22.59 dB` peak) are intentionally soft hover/transition beds; let me know if you want them louder.
- `gateOpen` plays at about `6.6s` active length, near the top of the 5–7s range. If the gate animation is shorter, we can tighten it.
- Legacy sound names `water`, `ripple`, and `gull` still exist only so older map-hover code doesn't break. Once Job 2 removes the water from the maps, we may want to retire or remap those hovers.

## 5. Anything needed from files I wasn't allowed to change

- In `src/ui/board/`, Claude can connect the 13 new sound names when ready:
  `clue`, `key`, `bossWake`, `bossHit`, `bossSteps`, `bossAsks`, `bossFalls`, `gateOpen`, `guestTakes`, `turnedSlows`, `dig`, `listen`, `spendGem`.
- No changes were needed in `src/engine/`, `src/content/`, `src/styles/`, `tests/`, `index.html`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, or `docs/checklist.md`.
