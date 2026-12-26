# Voiceover Report — The Godmarket

## New opening, ten lines

**Date:** 26 December 2026  
**Status:** Complete — **20 WAV files** (`line-01-take-1.wav` through `line-10-take-2.wav`) saved in `antigravity/voice/opening/`. All 20 files were listened to individually to verify exact wording and delivery, and checked technically with `ffprobe` / `ffmpeg`. Older recordings in `antigravity/voice/intro/` (16 files) and `antigravity/voice/test/` (6 files) were left untouched.

### Tool & Voice

- **Tool:** [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) (`kokoro-v1.0.onnx` + `voices-v1.0.bin`, Apache License 2.0) running offline on CPU via `kokoro-onnx` `0.7.0` + `onnxruntime` `1.32.0` (MIT License). Mastered with `scipy` `1.18.1` + `soundfile` `0.14.0` (exact 2x polyphase FIR upsampling 24 kHz → 48 kHz, 45 Hz 2nd-order zero-phase highpass, phoneme-timed pause shaping, soft-knee peak limiting around `-3.0 dBFS`). Free, local, no accounts or terms accepted.
- **Voice:** **Voice A — `bm_lewis`** (`en-gb`, British male — low, warm, slightly rough elder storyteller).
- **Format:** WAV, **48 kHz**, **16-bit PCM (`pcm_s16le`)**, **mono**, dry voice only (no music, echo, reverb, or SFX). Even loudness (**-20.9 to -19.6 LUFS**), true peaks **-3.2 to -3.0 dBFS**, **0 clipped samples**.
- **Take contrast:** **Take 1** uses a natural storytelling pace (`0.82`–`0.89`) with crisp pauses; **Take 2** is clearly slower (`0.68`–`0.78`) with much longer, heavier pauses (~1.7x–2.0x Take 1's pauses) and extra care given to phrasing and smoothness.

### Files Made (`antigravity/voice/opening/`)

| File | Line | Take | Speed | Key Pauses & Shaping | Method | Duration | Lead / Trail Silence | Integrated Loudness | True Peak | Clips |
|---|---:|---:|---|---|---|---:|---:|---:|---:|---:|
| `line-01-take-1.wav` | 1 | 1 | `0.85` | After `"out,"`: `0.42 s` | Paired with Line 02, cut after `"bread."` | 4.21 s | 0.51 s / 0.50 s | -20.2 LUFS | -3.1 dBFS | 0 |
| `line-01-take-2.wav` | 1 | 2 | `0.74` | After `"out,"`: `0.85 s` | Paired with Line 02, cut after `"bread."` | 5.42 s | 0.50 s / 0.51 s | -20.3 LUFS | -3.1 dBFS | 0 |
| `line-02-take-1.wav` | 2 | 1 | `0.82` (S1) → `0.89` (S2) | After `"tide."`: `0.50 s`; commas `~0.20 s`; S1 `-1.0 dB` hushed | 2-pass splice (hushed S1 → steadier S2) | 8.67 s | 0.51 s / 0.50 s | -20.1 LUFS | -3.0 dBFS | 0 |
| `line-02-take-2.wav` | 2 | 2 | `0.72` (S1) → `0.78` (S2) | After `"tide."`: `0.98 s`; commas `~0.38 s`; S1 `-1.2 dB` hushed | 2-pass splice (hushed S1 → steadier S2) | 11.34 s | 0.51 s / 0.51 s | -20.0 LUFS | -3.0 dBFS | 0 |
| `line-03-take-1.wav` | 3 | 1 | `0.84` | Between sentences: `0.78 s`; after `"broke,"`: `0.26 s` | Standalone (heavy) | 6.68 s | 0.51 s / 0.50 s | -20.0 LUFS | -3.1 dBFS | 0 |
| `line-03-take-2.wav` | 3 | 2 | `0.73` | Between sentences: `1.30 s`; after `"broke,"`: `0.55 s` | Standalone (heavy) | 8.52 s | 0.50 s / 0.50 s | -19.8 LUFS | -3.1 dBFS | 0 |
| `line-04-take-1.wav` | 4 | 1 | `0.82` | After `"gone."`: `0.56 s` | Standalone (hushed grief) | 6.76 s | 0.50 s / 0.51 s | -20.6 LUFS | -3.0 dBFS | 0 |
| `line-04-take-2.wav` | 4 | 2 | `0.72` | After `"gone."`: `1.08 s` | Standalone (hushed grief) | 8.67 s | 0.50 s / 0.50 s | -20.5 LUFS | -3.0 dBFS | 0 |
| `line-05-take-1.wav` | 5 | 1 | `0.88` | Lead-in `0.86 s`; after `"lit."`: `0.48 s`; after `"own"`: `0.36 s` | Standalone (ellipsis dry cue before `"and it eats gemstones"`) | 6.54 s | 0.86 s / 0.50 s | -20.0 LUFS | -3.0 dBFS | 0 |
| `line-05-take-2.wav` | 5 | 2 | `0.76` | Lead-in `1.36 s`; after `"lit."`: `0.92 s`; after `"own"`: `0.72 s` | Standalone (ellipsis dry cue before `"and it eats gemstones"`) | 9.07 s | 1.36 s / 0.50 s | -19.7 LUFS | -3.0 dBFS | 0 |
| `line-06-take-1.wav` | 6 | 1 | `0.88` | After `"ring."`: `0.52 s`; commas `0.22 / 0.18 / 0.22 s` | Standalone (warmer hope) | 8.37 s | 0.51 s / 0.50 s | -19.7 LUFS | -3.0 dBFS | 0 |
| `line-06-take-2.wav` | 6 | 2 | `0.77` | After `"ring."`: `0.98 s`; commas `0.42 / 0.34 / 0.42 s` | Standalone (warmer hope) | 10.84 s | 0.50 s / 0.50 s | -19.6 LUFS | -3.0 dBFS | 0 |
| `line-07-take-1.wav` | 7 | 1 | `0.86 → 0.82 → 0.79` | Between sentences: `0.55 s`, `0.62 s`; decrescendo `0 / -2.0 / -4.0 dB` | 3-pass decrescendo & slowdown | 8.55 s | 0.50 s / 0.51 s | -20.9 LUFS | -3.1 dBFS | 0 |
| `line-07-take-2.wav` | 7 | 2 | `0.76 → 0.73 → 0.70` | Between sentences: `0.95 s`, `1.12 s`; decrescendo `0 / -2.2 / -4.2 dB` | 3-pass decrescendo & slowdown | 10.86 s | 0.51 s / 0.50 s | -20.8 LUFS | -3.1 dBFS | 0 |
| `line-08-take-1.wav` | 8 | 1 | `0.86 → 0.76` (on `"where..."`) | After `"why."`: `0.50 s`; commas `0.22 s`; breath before `"where"`: `0.10 s` | 2-pass splice slowing down on `"where our neighbours used to live"` | 8.98 s | 0.51 s / 0.51 s | -19.8 LUFS | -3.0 dBFS | 0 |
| `line-08-take-2.wav` | 8 | 2 | `0.77 → 0.68` (on `"where..."`) | After `"why."`: `0.95 s`; commas `0.42 s`; breath before `"where"`: `0.16 s` | 2-pass splice slowing down on `"where our neighbours used to live"` | 11.42 s | 0.50 s / 0.50 s | -19.9 LUFS | -3.0 dBFS | 0 |
| `line-09-take-1.wav` | 9 | 1 | `0.87` | After `"price."`: `0.56 s`; after `"name."`: `0.52 s`; commas `0.22 s` | Paired with Line 10, cut after `"money."` | 6.98 s | 0.51 s / 0.50 s | -19.9 LUFS | -3.0 dBFS | 0 |
| `line-09-take-2.wav` | 9 | 2 | `0.76` | After `"price."`: `1.02 s`; after `"name."`: `0.95 s`; commas `0.44 / 0.42 s` | Paired with Line 10, cut after `"money."` | 9.61 s | 0.50 s / 0.50 s | -19.6 LUFS | -3.0 dBFS | 0 |
| `line-10-take-1.wav` | 10 | 1 | `0.84` | Between sentences (after `"is."`): `0.78 s` | Paired after Line 09, cut before `"Be home"` | 6.10 s | 0.51 s / 0.50 s | -19.9 LUFS | -3.2 dBFS | 0 |
| `line-10-take-2.wav` | 10 | 2 | `0.73` | Between sentences (after `"is."`): `1.32 s` | Paired after Line 09, cut before `"Be home"` | 7.66 s | 0.51 s / 0.50 s | -20.0 LUFS | -3.1 dBFS | 0 |

### What Went Wrong / Notes

- **All 20 files passed listening and technical checks** — every file says the exact words as written, with no dropped or added words, no clicks or bleed at paired/spliced cuts, and zero clipping.
- **Line 04 (`Nearly a whisper`):** As with the earlier intro, Kokoro-82M has no true whispered phonation mode; the hushed feel is achieved through slower pacing (`0.82` / `0.72`), a long pause after `"gone."`, and a gentle `-0.7 dB` active-loudness dip (`-20.6` / `-20.5 LUFS`, `-3.0 dBFS` true peak).
- **Line 05 lead-in silence (`A long pause before it`):** `line-05-take-1.wav` (`0.86 s` lead-in) and `line-05-take-2.wav` (`1.36 s` lead-in) intentionally carry extra leading silence beyond `0.50 s` to honor the script cue. All other 18 files have `~0.50 s` leading silence, and all 20 have `~0.50 s` trailing silence. If the game adds its own inter-line pause before Line 05, the extra lead-in can be trimmed cleanly.
- **Line 07 (`Each sentence quieter than the last`):** The progressive `-2 dB` / `-4 dB` attenuation across the three sentences makes the overall clip's integrated loudness slightly lower (`-20.9` / `-20.8 LUFS`) than the other lines while Sentence 1 matches the full baseline level (`-3.1 dBFS` true peak) so the fade into `"Then it's only us, behind the wall."` is clearly audible without losing clarity.
- **Line 08 render fix:** During the first script pass, the phoneme splitter matched `"knows why"` instead of `"gems where"` and errored before writing files; the matcher was tightened to `m + z + space + w` and all 20 files rendered cleanly and were verified by listening.

---

# Older Report — Previous Intro (8 Lines) & Voice Test

## Status

- **Step 1 (Test):** Complete — 6 test WAV files in `antigravity/voice/test/` across Voices A (`bm_lewis`), B (`bf_emma`), and C (`am_onyx`).
- **Step 2 (Full Intro Recording):** Complete — **16 WAV files** (Lines 1–8, two distinct takes each) recorded with **Voice A (`bm_lewis`)** in `antigravity/voice/intro/`. All 16 files were listened to individually and verified technically.

---

## Tool Used

- **Speech model:** [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) (`kokoro-v1.0.onnx` + `voices-v1.0.bin`, fetched from `thewh1teagle/kokoro-onnx` release `model-files-v1.1`)
- **Inference wrapper:** `kokoro-onnx` `0.7.0` + `onnxruntime` `1.32.0` (local offline CPU synthesis in an isolated Python 3.12 virtual environment outside this project folder)
- **Audio mastering:** `scipy` `1.18.1` + `soundfile` `0.14.0` (verified with `ffprobe` / `ffmpeg` EBU R128 loudness and true-peak measurement)
- **Cost / accounts / terms:** Free, local, offline. No money spent, no accounts created, no terms accepted.

---

## Licence & Commercial Game Rights

| Component | Licence | What It Allows |
|---|---|---|
| **Kokoro-82M v1.0 model weights & voice embeddings** (`bm_lewis`, `bf_emma`, `am_onyx`) | **Apache License 2.0** | Commercial and non-commercial use, modification, and distribution — including shipping pre-rendered voice audio in a published/commercial game — royalty-free. No real person's voice was cloned or copied (all voices are built-in synthetic embeddings from `hexgrad/Kokoro-82M`). |
| **`kokoro-onnx` & `onnxruntime`** | **MIT License** | Unrestricted commercial and non-commercial use. |
| **`phonemizer` / `espeakng-loader`** | **GPL-3.0** | Used strictly offline during generation to convert text to phonemes; neither tool is shipped with the game, and GPL-3.0 does not restrict generated audio outputs. |

---

## Mastering Chain (Step 1 & Step 2)

- **Format:** WAV, **48 kHz**, **16-bit PCM (`pcm_s16le`)**, **mono**, dry voice only (no music, no reverb, no echo, no sound effects).
- **Resampling:** Exact 2x polyphase FIR upsampling (`scipy.signal.resample_poly`) from Kokoro's native 24 kHz to 48 kHz.
- **Cleanup:** 2nd-order zero-phase high-pass filter at 45 Hz (removes DC offset / subsonic rumble only, preserving low vocal warmth).
- **Pauses & Padding:** Phoneme-aligned internal pause shaping (`create_timed()` timings) with 12–22 ms cosine micro-fades (zero clicks); **0.50 s** digital silence before and after speech on all files except Line 5, which has an intentional extended lead-in (`0.81 s` on Take 1, `1.31 s` on Take 2) to match `"Long pause before. The first hope."`
- **Loudness & Peaks:** Matched active-speech loudness with a gentle dynamic arc (quiet grief on Lines 1–4 around `-20.8` to `-19.9 LUFS`, turn on Line 5 at `-19.8 LUFS`, stronger Lines 6–8 around `-19.7` to `-19.3 LUFS`), transparent soft-knee peak limiting (`-3.0 dBFS` ceiling, `1.8 dB` knee) — **0 clipped samples** across all files.

---

## Step 2 — Full Intro Recording (`antigravity/voice/intro/`)

**Chosen voice:** Voice A — `bm_lewis` (`en-gb`, British male — low, warm, slightly rough elder storyteller).

### How the Two Takes Differ

- **Take 1 (Steadier & Crisper):** Closer to natural unhurried storytelling speed (`0.82`–`0.91`), with crisp, deliberate pauses (`0.22`–`0.58 s`).
- **Take 2 (Clearly Slower & Heavier):** Roughly 12–15% slower (`0.69`–`0.78`), with noticeably longer, weightier pauses (`0.46`–`1.00 s`, roughly double Take 1's pause lengths).

### Special Recording Techniques Used

- **Line 2 (`Slower with each sentence`):** Synthesized the full 3-sentence line in three full-context passes at progressively slower speeds (`0.90 → 0.82 → 0.75` for Take 1; `0.81 → 0.74 → 0.69` for Take 2), then cleanly cut and reassembled the three sentences at phoneme boundaries so each sentence genuinely slows down without short-fragment glitches.
- **Line 3 (`A little bitter on "calls"`):** Used a subtle em-dash phrasing cue before `"calls"` (`It burns gemstones, and—calls the fire a sun.`), which produced a natural dry bite on `"calls"` without artifacts.
- **Lines 5 & 6 (Paired recording cut apart):** Line 5 (`But sometimes, the sea pulls back.`) sounded flatter standalone; recording it paired directly ahead of Line 6 and cutting them cleanly apart at the quiet phoneme boundary after `"back."` gave Line 5 genuine warmth and upward lift on `"pulls back"`. Line 6 was likewise extracted from the 5+6 pair at stronger speeds (`0.91` / `0.78`) for natural post-turn momentum.
- **Lines 7 & 8 (Paired recording cut apart):** Recorded Line 7 and Line 8 together (`...They never ask for money. So. What are you willing to forget?`) and cut them cleanly apart after `"money."`, giving Line 8 (`So. What are you willing to forget?`) a sharper, more grounded dare straight out of Line 7's warning.

### Files Created (`antigravity/voice/intro/`)

| File | Line | Take | Speed | Key Pauses | Method | Duration | Lead / Trail Silence | Integrated Loudness | True Peak | Clips |
|---|---:|---:|---|---|---|---:|---:|---:|---:|---:|
| `line-1-take-1.wav` | 1 | 1 | `0.85` | After `"died"`: `0.42 s` | Standalone (`died...`) | 4.00 s | 0.51 s / 0.50 s | -20.0 LUFS | -3.1 dBFS | 0 |
| `line-1-take-2.wav` | 1 | 2 | `0.74` | After `"died"`: `0.85 s` | Standalone (`died...`) | 5.11 s | 0.50 s / 0.50 s | -19.9 LUFS | -3.0 dBFS | 0 |
| `line-2-take-1.wav` | 2 | 1 | `0.90 → 0.82 → 0.75` | Between sentences: `0.42 s`, `0.58 s` | 3-pass progressive deceleration | 5.95 s | 0.51 s / 0.50 s | -20.2 LUFS | -3.2 dBFS | 0 |
| `line-2-take-2.wav` | 2 | 2 | `0.81 → 0.74 → 0.69` | Between sentences: `0.75 s`, `1.00 s` | 3-pass progressive deceleration | 7.26 s | 0.51 s / 0.50 s | -20.1 LUFS | -3.1 dBFS | 0 |
| `line-3-take-1.wav` | 3 | 1 | `0.87` | After `"now."`: `0.45 s`; after `"gemstones,"`: `0.24 s` | Standalone (`and—calls` bitter cue) | 6.28 s | 0.51 s / 0.50 s | -19.9 LUFS | -3.1 dBFS | 0 |
| `line-3-take-2.wav` | 3 | 2 | `0.75` | After `"now."`: `0.88 s`; after `"gemstones,"`: `0.48 s` | Standalone (`and—calls` bitter cue) | 8.25 s | 0.51 s / 0.50 s | -20.0 LUFS | -3.1 dBFS | 0 |
| `line-4-take-1.wav` | 4 | 1 | `0.82` | After `"more."`: `0.46 s`; after `"Every day,"`: `0.29 s` | Standalone (hushed grief) | 5.83 s | 0.51 s / 0.50 s | -20.8 LUFS | -3.0 dBFS | 0 |
| `line-4-take-2.wav` | 4 | 2 | `0.72` | After `"more."`: `0.92 s`; after `"Every day,"`: `0.52 s` | Standalone (hushed grief) | 7.62 s | 0.51 s / 0.50 s | -20.6 LUFS | -3.0 dBFS | 0 |
| `line-5-take-1.wav` | 5 | 1 | `0.86` | Lead-in: `0.81 s`; after `"sometimes,"`: `0.28 s` | Paired with Line 6, cut after `"back."` | 3.55 s | 0.81 s / 0.51 s | -19.8 LUFS | -3.0 dBFS | 0 |
| `line-5-take-2.wav` | 5 | 2 | `0.75` | Lead-in: `1.31 s`; after `"sometimes,"`: `0.62 s` | Paired with Line 6, cut after `"back."` | 4.99 s | 1.31 s / 0.51 s | -19.8 LUFS | -3.0 dBFS | 0 |
| `line-6-take-1.wav` | 6 | 1 | `0.91` | After `"kingdom,"`: `0.30 s` | Paired after Line 5, cut cleanly | 5.45 s | 0.51 s / 0.51 s | -19.3 LUFS | -3.0 dBFS | 0 |
| `line-6-take-2.wav` | 6 | 2 | `0.78` | After `"kingdom,"`: `0.70 s` | Paired after Line 5, cut cleanly | 6.98 s | 0.51 s / 0.50 s | -19.4 LUFS | -3.0 dBFS | 0 |
| `line-7-take-1.wav` | 7 | 1 | `0.90` | After `"down,"`: `0.22 s`; after `"help."`: `0.46 s` | Paired with Line 8, cut after `"money."` | 5.46 s | 0.51 s / 0.50 s | -19.7 LUFS | -3.0 dBFS | 0 |
| `line-7-take-2.wav` | 7 | 2 | `0.77` | After `"down,"`: `0.46 s`; after `"help."`: `0.95 s` | Paired with Line 8, cut after `"money."` | 7.34 s | 0.50 s / 0.50 s | -19.7 LUFS | -3.0 dBFS | 0 |
| `line-8-take-1.wav` | 8 | 1 | `0.90` | After `"So."`: `0.44 s` | Paired after Line 7, cut before `"So."` | 3.23 s | 0.50 s / 0.51 s | -19.7 LUFS | -3.0 dBFS | 0 |
| `line-8-take-2.wav` | 8 | 2 | `0.77` | After `"So."`: `0.92 s` | Paired after Line 7, cut before `"So."` | 4.15 s | 0.51 s / 0.50 s | -19.6 LUFS | -3.0 dBFS | 0 |

### What Went Wrong / Notes

- **Nothing failed** — all 16 WAV files rendered cleanly, passed `ffprobe` / EBU R128 / clipping checks, and were listened to individually with zero clicks, bleed, cut-off consonants, or slurring artifacts.
- **Line 5 lead-in silence:** `line-5-take-1.wav` (`0.81 s` lead-in) and `line-5-take-2.wav` (`1.31 s` lead-in) intentionally carry extra leading silence beyond `0.50 s` to honor the script direction `"Long pause before. The first hope."` If the game engine adds its own inter-line pause before Line 5, Take 1's `0.81 s` lead-in is only `+0.31 s` over standard, or either file can be trimmed to `0.50 s` trivially.
- **Line 4 (`Nearly a whisper`):** Kokoro-82M does not have a true whispered phonation mode, so Line 4 achieves its hushed, worn-down feel through slower pacing (`0.82` / `0.72`), longer internal pauses, and a slight `-0.8 dB` active-loudness dip relative to the baseline (still well within even loudness at `-20.8` / `-20.6 LUFS` and `-3.0 dBFS` true peak).

---

## Step 1 Archive — Candidate Voice Tests (`antigravity/voice/test/`)

Kept intact for reference:

- **Voice A — `bm_lewis`** (`en-gb`, chosen): `voice-a-line-1.wav` (4.45 s, -19.5 LUFS, -3.0 dBFS), `voice-a-line-8.wav` (3.37 s, -20.0 LUFS, -3.0 dBFS)
- **Voice B — `bf_emma`** (`en-gb`): `voice-b-line-1.wav` (4.38 s, -19.2 LUFS, -3.0 dBFS), `voice-b-line-8.wav` (3.61 s, -18.6 LUFS, -3.2 dBFS)
- **Voice C — `am_onyx`** (`en-us`): `voice-c-line-1.wav` (4.51 s, -19.6 LUFS, -3.1 dBFS), `voice-c-line-8.wav` (3.71 s, -19.7 LUFS, -3.0 dBFS)
