/* Sound effects bank for The Godmarket.
 * - Preserves all 61 existing sound names so nothing in the game breaks.
 * - Adds all 13 new sound names listed in antigravity/GEMINI-JOBS.md.
 * - Gives the 8 most-heard sounds 4 to 5 distinct versions each, never repeating
 *   the same version twice in a row.
 * - Enemies are sad first, frightening second, with no gore.
 * - The sea of darkness is dry darkness, never water or surf.
 */

export function createSfx(eng) {
  const {
    c,
    fx,
    side,
    tone,
    noise,
    plucked,
    cello,
    viola,
    horn,
    bell,
    gemChime,
    wood,
    frameDrum,
    deepDrum,
    bone,
    stoneScrape,
    breath,
    note,
  } = eng;

  // --- Non-repeating variation bank for the 8 most-heard sounds ---
  const MULTI = {
    // 5 variations: dry stone/cobble footsteps with distinct cadence & weight
    step: [
      t => {
        noise(side(fx, -0.18), t, { soft: true, f: 420, to: 210, q: 1.6, a: 0.004, d: 0.075, v: 0.24 });
        wood(side(fx, -0.18), t, 390, 0.16, 0.07);
        noise(side(fx, 0.14), t + 0.135, { soft: true, f: 380, to: 190, q: 1.5, a: 0.004, d: 0.075, v: 0.2 });
        wood(side(fx, 0.14), t + 0.135, 345, 0.14, 0.07);
      },
      t => {
        noise(side(fx, 0.12), t, { soft: true, f: 520, to: 240, q: 1.8, a: 0.003, d: 0.07, v: 0.22 });
        wood(side(fx, 0.12), t, 460, 0.15, 0.065);
        noise(side(fx, -0.15), t + 0.125, { soft: true, f: 440, to: 210, q: 1.7, a: 0.003, d: 0.08, v: 0.21 });
        wood(side(fx, -0.15), t + 0.125, 380, 0.14, 0.072);
      },
      t => {
        // Subtle grit drag under heel.
        noise(side(fx, -0.08), t, { f: 1400, to: 620, q: 2.0, a: 0.006, d: 0.06, v: 0.07 });
        wood(side(fx, -0.08), t, 340, 0.19, 0.085);
        wood(side(fx, 0.16), t + 0.15, 415, 0.14, 0.07);
      },
      t => {
        wood(side(fx, -0.22), t, 495, 0.15, 0.065);
        tone(side(fx, -0.22), t, 145, { slide: 85, d: 0.07, v: 0.12 });
        wood(side(fx, 0.08), t + 0.12, 425, 0.16, 0.068);
        noise(side(fx, 0.08), t + 0.12, { soft: true, f: 650, q: 1.4, d: 0.055, v: 0.14 });
      },
      t => {
        noise(side(fx, 0.2), t, { soft: true, f: 340, to: 170, q: 1.3, d: 0.09, v: 0.24 });
        wood(side(fx, 0.2), t, 365, 0.16, 0.078);
        wood(side(fx, -0.12), t + 0.145, 315, 0.15, 0.082);
        noise(side(fx, -0.12), t + 0.145, { f: 1100, q: 2.6, d: 0.04, v: 0.05 });
      },
    ],

    // 5 variations: carved bone dice tumbling across wood & stone
    dice: [
      (t, m = 1) => {
        const hits = [[0.14, 0.9, -0.32, 0.96], [0.22, 0.48, -0.2, 1.04], [0.39, 0.72, 0.02, 0.94], [0.47, 0.34, 0.08, 1.08], [0.58, 0.42, 0.15, 1.0], [0.66, 0.22, 0.17, 1.12], [0.73, 0.13, 0.18, 1.03]];
        for (const [x, k, p, f] of hits) bone(side(fx, p), t + x * m, 0.28 * k, f);
      },
      (t, m = 1) => {
        const hits = [[0.12, 0.85, 0.3, 1.05], [0.19, 0.55, 0.18, 0.92], [0.29, 0.62, 0.04, 1.08], [0.42, 0.44, -0.1, 0.97], [0.53, 0.28, -0.14, 1.14], [0.65, 0.16, -0.16, 1.02]];
        for (const [x, k, p, f] of hits) bone(side(fx, p), t + x * m, 0.28 * k, f);
      },
      (t, m = 1) => {
        // Short rattle before the first drop.
        noise(side(fx, -0.2), t + 0.04 * m, { f: 2200, q: 3.5, d: 0.03, v: 0.08 });
        const hits = [[0.16, 0.95, -0.22, 0.9], [0.26, 0.64, -0.05, 0.98], [0.34, 0.42, 0.08, 1.06], [0.49, 0.36, 0.16, 0.95], [0.59, 0.24, 0.2, 1.09], [0.69, 0.14, 0.22, 1.01]];
        for (const [x, k, p, f] of hits) bone(side(fx, p), t + x * m, 0.27 * k, f);
      },
      (t, m = 1) => {
        const hits = [[0.11, 0.82, -0.12, 1.1], [0.2, 0.72, 0.12, 0.93], [0.31, 0.5, 0.22, 1.02], [0.41, 0.38, 0.06, 0.89], [0.52, 0.3, -0.04, 1.12], [0.61, 0.19, -0.08, 0.98], [0.7, 0.12, -0.1, 1.05]];
        for (const [x, k, p, f] of hits) bone(side(fx, p), t + x * m, 0.27 * k, f);
      },
      (t, m = 1) => {
        const hits = [[0.15, 0.92, 0.25, 0.95], [0.24, 0.5, 0.1, 1.07], [0.36, 0.68, -0.08, 0.92], [0.46, 0.4, -0.18, 1.03], [0.56, 0.26, -0.22, 1.15], [0.67, 0.15, -0.22, 0.96]];
        for (const [x, k, p, f] of hits) bone(side(fx, p), t + x * m, 0.28 * k, f);
      },
    ],

    // 4 variations: crisp hand-carved wooden clicks
    tap: [
      t => { wood(fx, t, 900, 0.24, 0.07); noise(fx, t, { type: 'highpass', f: 2600, d: 0.012, v: 0.09 }); },
      t => { wood(fx, t, 1040, 0.22, 0.062); noise(fx, t, { type: 'highpass', f: 3000, d: 0.01, v: 0.085 }); },
      t => { wood(fx, t, 810, 0.25, 0.076); noise(fx, t, { type: 'highpass', f: 2200, d: 0.014, v: 0.095 }); },
      t => { wood(fx, t, 975, 0.23, 0.065); tone(fx, t, 1950, { d: 0.025, v: 0.045 }); },
    ],

    // 5 variations: sparkling crystalline amber gem chimes (respects count/pitch arg m)
    gem: [
      (t, m = 1) => {
        const G = [4, 7, 9, 11, 14], k = Math.min(3, Math.max(0, Math.round(m) - 1));
        gemChime(side(fx, -0.15), t, note(G[k], 3), 0.1, 1.7);
        gemChime(side(fx, 0.18), t + 0.085, note(G[k + 1], 3), 0.085, 1.9);
      },
      (t, m = 1) => {
        const G = [2, 4, 7, 9, 11], k = Math.min(3, Math.max(0, Math.round(m) - 1));
        gemChime(side(fx, 0.2), t, note(G[k], 3), 0.095, 1.8);
        gemChime(side(fx, -0.15), t + 0.07, note(G[k + 1], 3), 0.085, 2.0);
        plucked(fx, t + 0.02, note(G[k], 2), 0.08, 0.65, 0.85);
      },
      (t, m = 1) => {
        const G = [0, 4, 7, 11, 14], k = Math.min(3, Math.max(0, Math.round(m) - 1));
        gemChime(fx, t, note(G[k + 1], 3), 0.095, 1.9);
        gemChime(side(fx, 0.25), t + 0.11, note(G[k], 4), 0.055, 1.6);
      },
      (t, m = 1) => {
        const G = [4, 6, 9, 11, 13], k = Math.min(3, Math.max(0, Math.round(m) - 1));
        gemChime(side(fx, -0.22), t, note(G[k], 3), 0.09, 1.65);
        gemChime(side(fx, 0.08), t + 0.075, note(G[k + 1], 3), 0.09, 1.85);
        gemChime(side(fx, 0.3), t + 0.14, note(G[k], 4), 0.048, 1.5);
      },
      (t, m = 1) => {
        const G = [7, 9, 11, 14, 16], k = Math.min(3, Math.max(0, Math.round(m) - 1));
        gemChime(side(fx, 0.12), t, note(G[k], 3), 0.092, 1.8);
        gemChime(side(fx, -0.22), t + 0.095, note(G[k] + 2, 3), 0.082, 2.0);
      },
    ],

    // 4 variations: crisp, gratifying win flourishes
    win: [
      t => {
        noise(fx, t, { f: 2400, to: 360, d: 0.14, v: 0.28 });
        frameDrum(fx, t + 0.04, 62, 0.42, 0.38);
        horn(side(fx, -0.2), t + 0.16, note(0, 2), 0.14, 0.32);
        horn(side(fx, 0.2), t + 0.34, note(4, 2), 0.16, 0.65);
        plucked(fx, t + 0.34, note(4, 3), 0.11, 0.75, 0.72);
      },
      t => {
        frameDrum(fx, t, 68, 0.38, 0.35);
        plucked(side(fx, -0.25), t + 0.08, note(0, 2), 0.16, 0.45, 0.7);
        plucked(side(fx, 0.2), t + 0.2, note(2, 2), 0.15, 0.48, 0.7);
        horn(fx, t + 0.32, note(4, 2), 0.15, 0.62);
        gemChime(side(fx, 0.3), t + 0.36, note(7, 3), 0.055, 1.4);
      },
      t => {
        frameDrum(fx, t + 0.02, 58, 0.42, 0.4);
        horn(side(fx, -0.22), t + 0.14, note(4, 1), 0.15, 0.38);
        horn(side(fx, 0.22), t + 0.3, note(7, 1), 0.17, 0.68);
        bell(fx, t + 0.32, note(7, 2), 0.075, 1.8);
      },
      t => {
        noise(fx, t, { f: 1800, to: 320, d: 0.12, v: 0.24 });
        frameDrum(fx, t + 0.04, 65, 0.4, 0.34);
        plucked(side(fx, -0.18), t + 0.12, note(0, 2), 0.16, 0.4, 0.65);
        horn(fx, t + 0.26, note(3, 2), 0.13, 0.26);
        horn(fx, t + 0.42, note(4, 2), 0.16, 0.62);
      },
    ],

    // 4 variations: weighted impact & tense flinch (no gore)
    hurt: [
      t => {
        deepDrum(fx, t, 60, 0.46, 0.38);
        noise(fx, t, { soft: true, f: 950, to: 220, q: 0.9, d: 0.18, v: 0.42 });
        horn(side(fx, -0.2), t + 0.02, note(1, 1), 0.14, 0.34);
        horn(side(fx, 0.2), t + 0.03, note(0, 1), 0.12, 0.36);
      },
      t => {
        deepDrum(fx, t, 52, 0.48, 0.42);
        noise(fx, t, { soft: true, f: 780, to: 180, q: 1.0, d: 0.2, v: 0.4 });
        cello(side(fx, -0.18), t + 0.02, note(1, 1), 0.18, 0.55, { attack: 0.04, slide: note(0, 1) });
      },
      t => {
        deepDrum(fx, t, 66, 0.44, 0.35);
        wood(fx, t, 280, 0.22, 0.09);
        noise(fx, t, { soft: true, f: 1100, to: 260, q: 1.1, d: 0.16, v: 0.38 });
        horn(fx, t + 0.03, note(0, 1), 0.14, 0.32);
      },
      t => {
        deepDrum(fx, t, 56, 0.46, 0.4);
        stoneScrape(fx, t, 480, 160, 0.18, 0.26);
        viola(side(fx, 0.22), t + 0.02, note(8, 1), 0.12, 0.45, { attack: 0.03, slide: note(7, 1) });
      },
    ],

    // 4 variations: sad first, frightening second (old neighbours)
    enemy: [
      t => {
        cello(side(fx, -0.2), t, note(1, 1), 0.18, 1.8, { attack: 0.32, slide: note(0, 1) });
        breath(side(fx, 0.2), t + 0.08, 420, 180, 0.16, 1.4, 2.2);
        tone(fx, t, 92, { type: 'sawtooth', slide: 54, a: 0.25, d: 1.3, v: 0.13, cut: 360, q: 3.5 });
      },
      t => {
        viola(side(fx, 0.25), t, note(4, 1), 0.12, 1.6, { attack: 0.4, slide: note(3, 1), rosin: 0.08 });
        cello(side(fx, -0.28), t + 0.12, note(0, 1), 0.17, 1.85, { attack: 0.45, slide: note(-1, 1) });
        breath(fx, t + 0.2, 320, 140, 0.14, 1.3, 2.8);
      },
      t => {
        stoneScrape(side(fx, -0.3), t, 280, 140, 0.11, 0.9);
        cello(fx, t + 0.06, note(1, 0), 0.19, 1.9, { attack: 0.38, slide: note(0, 0) });
        bell(side(fx, 0.35), t + 0.45, note(0, 2), 0.045, 2.2);
      },
      t => {
        breath(side(fx, -0.25), t, 520, 210, 0.16, 1.5, 2.4);
        cello(side(fx, 0.15), t + 0.14, note(3, 1), 0.15, 1.7, { attack: 0.36, slide: note(1, 1) });
        tone(fx, t + 0.04, 84, { type: 'triangle', slide: 50, a: 0.3, d: 1.5, v: 0.16 });
      },
    ],

    // 4 variations: quiet, hollow empty-search sighs
    nothing: [
      t => {
        noise(fx, t, { soft: true, f: 680, to: 220, a: 0.1, d: 0.48, v: 0.32, q: 1.4 });
        wood(side(fx, 0.35), t + 0.32, 1520, 0.14, 0.07);
      },
      t => {
        breath(side(fx, -0.2), t, 460, 180, 0.18, 0.65, 2.0);
        wood(side(fx, -0.15), t + 0.24, 620, 0.12, 0.09);
      },
      t => {
        stoneScrape(side(fx, 0.18), t, 420, 240, 0.12, 0.38);
        plucked(side(fx, -0.22), t + 0.22, note(0, 1), 0.08, 0.75, 0.25);
      },
      t => {
        noise(fx, t, { soft: true, f: 560, to: 180, a: 0.08, d: 0.55, v: 0.3, q: 1.6 });
        tone(side(fx, 0.2), t + 0.18, note(1, 1), { type: 'sine', slide: note(0, 1), a: 0.06, d: 0.65, v: 0.055 });
      },
    ],
  };

  // --- Full SFX registry (61 existing + 13 new = 74 names) ---
  const SFX = {
    // 1. Existing core & UI sounds (upgraded)
    good: t => {
      plucked(side(fx, -0.12), t, note(0, 2), 0.18, 0.45, 0.65);
      plucked(side(fx, 0.15), t + 0.09, note(4, 2), 0.21, 0.85, 0.72);
    },
    bad: t => {
      frameDrum(fx, t, 58, 0.34, 0.42);
      horn(side(fx, -0.2), t, note(0, 1), 0.11, 0.52);
      horn(side(fx, 0.2), t + 0.02, note(1, 1), 0.11, 0.52);
    },
    enough: t => {
      [[0, 0], [0.28, 4], [0.56, 3], [0.84, 4], [1.14, 7]].forEach(([x, i], k) => {
        gemChime(side(fx, k * 0.22 - 0.44), t + x, note(i, 2), 0.064, 2.5);
        horn(side(fx, k * 0.22 - 0.44), t + x, note(i, 1), 0.1, k === 4 ? 1.8 : 0.4);
      });
      deepDrum(fx, t + 1.14, 64, 0.3, 0.55);
    },
    never: t => {
      [[0, 0], [0.52, 4], [1.06, 3], [1.6, 1]].forEach(([x, i], k) => {
        cello(side(fx, 0.22 - k * 0.16), t + x, note(i, 1), 0.2, k === 3 ? 2.4 : 0.9);
      });
      tone(fx, t + 1.6, note(0, 0), { a: 0.5, d: 2.2, v: 0.14 });
    },
    pain: t => {
      deepDrum(fx, t, 52, 0.32, 0.5);
      cello(side(fx, -0.22), t, note(0, 1), 0.19, 1.8);
      cello(side(fx, 0.28), t + 0.38, note(1, 1), 0.15, 1.8);
    },
    focus: t => wood(fx, t, 1140, 0.13, 0.06),
    back: t => {
      wood(side(fx, -0.1), t, 690, 0.18, 0.07);
      wood(side(fx, 0.08), t + 0.075, 515, 0.16, 0.08);
    },
    ignite: t => {
      noise(fx, t, { type: 'lowpass', soft: true, f: 140, to: 2200, a: 0.85, d: 1.75, v: 0.28 });
      tone(fx, t + 0.65, 55, { slide: 110, a: 0.28, d: 2.2, v: 0.22 });
      [0, 4, 7, 11].forEach((i, k) => gemChime(side(fx, k * 0.25 - 0.38), t + 0.88 + k * 0.15, note(i, 2), 0.055, 3.2));
    },
    descend: t => {
      breath(fx, t, 760, 120, 0.26, 1.35, 1.3);
      tone(fx, t, 110, { slide: 55, a: 0.14, d: 1.15, v: 0.14 });
      [0, 0.22, 0.44].forEach((x, i) => wood(side(fx, i * 0.28 - 0.28), t + x, 510 - i * 85, 0.17, 0.09));
    },
    ascend: t => {
      breath(fx, t, 260, 1150, 0.24, 1.0, 1.2);
      [0, 0.22, 0.44].forEach((x, i) => wood(side(fx, 0.28 - i * 0.28), t + x, 385 + i * 105, 0.17, 0.085));
      tone(fx, t + 0.1, note(0, 1), { slide: note(4, 1), a: 0.35, d: 0.72, v: 0.09 });
    },
    relic: t => {
      [0, 3, 4, 7, 9].forEach((i, k) => gemChime(side(fx, k * 0.2 - 0.4), t + k * 0.13, note(i, 2), 0.085, 2.8));
      cello(fx, t + 0.12, note(0, 1), 0.12, 2.6, { attack: 0.6 });
    },
    fall: t => {
      deepDrum(fx, t, 46, 0.5, 0.65);
      noise(fx, t, { soft: true, f: 760, to: 180, d: 0.32, v: 0.36 });
      [4, 3, 1, 0].forEach((i, k) => cello(side(fx, 0.28 - k * 0.18), t + k * 0.35, note(i, 1), 0.2, 0.95));
    },
    lost: t => {
      breath(fx, t, 980, 120, 0.26, 2.5, 1.2);
      [7, 5, 4, 1].forEach((i, k) => bell(side(fx, 0.55 - k * 0.36), t + k * 0.48, note(i, 2), 0.082 * (1 - k * 0.15), 2.5));
      cello(fx, t + 1.85, note(0, 1), 0.18, 2.6);
    },
    // Encroaching tide of DRY darkness — NO water, NO waves, NO surf.
    sea: t => {
      for (const p of [-0.75, 0.75]) {
        breath(side(fx, p), t + (p > 0 ? 0.18 : 0), 110, 420, 0.26, 3.2, 1.5);
      }
      stoneScrape(fx, t + 0.9, 140, 320, 0.2, 2.2);
      tone(fx, t + 1.0, 62, { slide: 34, a: 0.6, d: 2.6, v: 0.3 });
      horn(side(fx, -0.35), t + 1.15, note(0, 0), 0.16, 2.6);
      horn(side(fx, 0.35), t + 1.22, note(1, 0), 0.15, 2.6);
    },
    calm: t => breath(fx, t, 360, 140, 0.34, 1.6, 1.3),
    V: t => {
      const x = side(fx, -0.35);
      breath(x, t, 260, 1500, 0.24, 0.78, 2.4);
      horn(x, t + 0.7, note(1, 1), 0.26, 1.1);
      horn(x, t + 0.72, note(0, 1), 0.18, 1.25);
    },
    A: t => [0, 4, 7].forEach((i, k) => cello(side(fx, k * 0.2 - 0.2), t + k * 0.1, note(i, 1), 0.12, 1.85)),
    I: t => [8, 5, 8, 4].forEach((i, k) => gemChime(side(fx, k * 0.2 - 0.3), t + k * 0.19, note(i, 2), 0.056, 2.4)),
    G: t => { [9, 9, 11].forEach((i, k) => gemChime(side(fx, 0.3), t + k * 0.13, note(i, 2), 0.05, 2)); tone(side(fx, 0.2), t, note(4, 2), { a: 0.4, d: 1.6, v: 0.05 }); },
    K: t => { [0, 0.16, 0.5].forEach((d, k) => wood(side(fx, 0.3), t + d, k < 2 ? 210 : 130, k < 2 ? 0.26 : 0.4, k < 2 ? 0.08 : 0.2)); cello(side(fx, 0.3), t + 0.55, note(0, 0), 0.12, 1.4); },
    T: t => [0, 2, 4, 7, 9].forEach((i, k) => plucked(side(fx, -0.3 + k * 0.16), t + k * 0.075, note(i, 1), 0.18, 0.7, 0.6)),
    O: t => { [4, 2].forEach((i, k) => bell(side(fx, k * 0.4 - 0.4), t + k * 0.22, note(i, 1), 0.07, 1.6)); wood(side(fx, -0.2), t + 0.55, 150, 0.4, 0.16); },
    N: t => { [0, 0.3, 0.6].forEach((d, k) => wood(side(fx, k % 2 ? 0.25 : -0.25), t + d, 900, 0.1, 0.03)); bell(side(fx, -0.2), t + 1.15, note(5, 1), 0.05, 3); },
    S: t => { deepDrum(fx, t, 52, 0.36, 0.6); horn(side(fx, -0.3), t + 0.25, note(0, 0), 0.2, 1.7); horn(side(fx, -0.1), t + 0.5, note(4, 0), 0.14, 1.6); },
    dark: t => {
      breath(fx, t, 1400, 140, 0.26, 0.85, 1.6);
      tone(fx, t + 0.1, note(1, 1), { type: 'triangle', slide: note(0, 0), a: 0.05, d: 1.35, v: 0.2 });
    },
    swept: t => {
      breath(side(fx, -0.45), t, 280, 1100, 0.3, 1.0, 1.4);
      deepDrum(fx, t + 0.3, 62, 0.38, 0.45);
      wood(side(fx, 0.38), t + 0.6, 460, 0.17, 0.09);
    },
    wake: t => [8, 7, 5, 4, 8].forEach((i, k) => bell(side(fx, 0.5 - k * 0.25), t + k * 0.16, note(i, 2), 0.085, 2.8)),
    devour: t => {
      breath(fx, t, 220, 1250, 0.24, 0.38, 2.4);
      plucked(fx, t + 0.34, note(0, 1), 0.24, 0.72, 0.4);
    },
    block: t => {
      wood(fx, t, 310, 0.24, 0.09);
      cello(side(fx, -0.2), t + 0.03, note(4, 1), 0.15, 0.75);
      cello(side(fx, 0.2), t + 0.03, note(7, 1), 0.11, 0.9);
    },
    mend: t => [0, 2, 4].forEach((i, k) => plucked(side(fx, k * 0.26 - 0.26), t + k * 0.09, note(i, 2), 0.16, 0.85, 0.72)),
    locked: t => {
      wood(fx, t, 295, 0.22, 0.08);
      wood(fx, t + 0.085, 255, 0.19, 0.085);
    },
    pass: t => {
      wood(side(fx, -0.28), t, 420, 0.16);
      wood(side(fx, 0), t + 0.24, 398, 0.13);
      wood(side(fx, 0.28), t + 0.48, 376, 0.1);
    },
    round: t => {
      deepDrum(fx, t, 58, 0.36, 0.48);
      bell(fx, t + 0.02, note(0, 2), 0.085, 2.5);
    },
    ebb: t => {
      [0, 1.05, 2.1].forEach((x, k) => bell(side(fx, k * 0.28 - 0.28), t + x, note(0, 2), 0.095, 3.0));
      breath(fx, t, 680, 160, 0.2, 2.5, 1.5);
    },
    page: t => {
      noise(fx, t, { soft: true, f: 1650, to: 820, a: 0.04, d: 0.18, v: 0.22, q: 1.2 });
      plucked(fx, t + 0.05, note(4, 1), 0.1, 0.8, 0.45);
    },
    crack: t => {
      noise(fx, t, { soft: true, f: 1350, to: 280, d: 0.14, v: 0.48, q: 0.9 });
      wood(fx, t + 0.02, 240, 0.28, 0.09);
      wood(fx, t + 0.09, 188, 0.22, 0.1);
    },
    scratch: t => {
      for (let i = 0; i < 6; i++) {
        noise(side(fx, i % 2 ? 0.36 : -0.36), t + i * 0.095, { type: 'highpass', f: 1900 + i * 160, a: 0.01, d: 0.065, v: 0.14 });
      }
    },
    heart: t => {
      for (const [x, v] of [[0, 0.44], [0.26, 0.3]]) {
        tone(fx, t + x, 64, { slide: 38, a: 0.012, d: 0.3, v });
        noise(fx, t + x, { type: 'lowpass', f: 130, d: 0.12, v: v * 0.45 });
      }
    },
    open: t => {
      for (let k = 0; k < 5; k++) wood(side(fx, k * 0.2 - 0.4), t + k * 0.11, 295 + k * 24, 0.18, 0.1);
      stoneScrape(fx, t + 0.1, 180, 620, 0.2, 1.3);
      deepDrum(fx, t + 0.78, 48, 0.46, 0.65);
      [0, 4, 7].forEach((i, k) => horn(side(fx, k * 0.35 - 0.35), t + 0.84, note(i, 1), 0.14, 1.45));
    },
    // Legacy map-hover names kept working cleanly.
    water: t => {
      const p = side(fx, Math.random() * 1.0 - 0.5);
      for (let k = 0; k < 3; k++) {
        const f = 580 + Math.random() * 620;
        tone(p, t + k * 0.09, f, { slide: f * 1.8, a: 0.004, d: 0.07, v: 0.055 });
      }
      noise(p, t, { type: 'lowpass', soft: true, f: 650, to: 240, a: 0.05, d: 0.38, v: 0.18 });
    },
    ripple: t => {
      const f = 460 + Math.random() * 200;
      tone(fx, t, f, { slide: f * 1.9, a: 0.004, d: 0.09, v: 0.08 });
      noise(fx, t + 0.02, { type: 'lowpass', soft: true, f: 780, to: 260, a: 0.03, d: 0.45, v: 0.2 });
    },
    creak: t => {
      const p = side(fx, Math.random() * 0.6 - 0.3);
      tone(p, t, 175 + Math.random() * 45, { type: 'sawtooth', slide: 235, a: 0.12, d: 0.36, v: 0.048, cut: 850, q: 7 });
      wood(p, t + 0.34, 370, 0.07);
    },
    wind: t => breath(side(fx, Math.random() * 0.6 - 0.3), t, 420, 880, 0.28, 0.9, 3.0),
    toll: t => {
      bell(fx, t, 196, 0.11, 3.2);
      bell(fx, t + 0.02, 98, 0.065, 3.6);
    },
    glass: t => [0, 2, 5].forEach((i, k) => gemChime(side(fx, k * 0.35 - 0.35), t + k * 0.06, note(i, 4), 0.032, 1.0)),
    tick: t => {
      for (let k = 0; k < 3; k++) wood(fx, t + k * 0.2, k % 2 ? 1680 : 2060, 0.07, 0.045);
    },
    gull: t => {
      const p = side(fx, Math.random() * 1.2 - 0.6);
      [0, 0.28, 0.5].forEach((x, k) => tone(p, t + x, 1180 - k * 65, { type: 'triangle', slide: 860, a: 0.05, d: 0.16, v: 0.028 }));
    },
    stone: t => {
      stoneScrape(fx, t, 280, 170, 0.16, 0.28);
      wood(fx, t + 0.11, 255, 0.12, 0.09);
    },
    fire: t => {
      for (let k = 0; k < 6; k++) {
        noise(fx, t + k * 0.055, { f: 900 + Math.random() * 1400, q: 3.5, d: 0.022, v: 0.13 });
      }
    },
    heroR: t => {
      plucked(side(fx, -0.35), t, note(0, 2), 0.18, 0.5, 0.65);
      plucked(side(fx, -0.35), t + 0.12, note(1, 1), 0.2, 0.9, 0.5);
      plucked(side(fx, -0.35), t + 0.12, note(1, 2), 0.13, 0.7, 0.65);
    },
    heroB: t => {
      plucked(fx, t, note(0, 2), 0.18, 0.7, 0.6);
      plucked(fx, t + 0.12, note(4, 2), 0.16, 0.95, 0.65);
    },
    heroL: t => {
      gemChime(side(fx, 0.35), t, note(8, 2), 0.085, 1.5);
      gemChime(side(fx, 0.35), t + 0.14, note(5, 2), 0.075, 1.85);
    },
    // The six later heroes: glass, a bolted door, a die, two strings as one, one long breath, a small fanfare.
    heroP: t => {
      gemChime(side(fx, -0.2), t, note(7, 3), 0.06, 1.1);
      gemChime(side(fx, 0.25), t + 0.08, note(11, 3), 0.055, 1.6);
    },
    heroW: t => {
      wood(fx, t, 230, 0.26, 0.09);
      wood(fx, t + 0.13, 175, 0.3, 0.12);
      cello(fx, t + 0.14, note(0, 1), 0.12, 0.8);
    },
    heroD: t => {
      bone(side(fx, -0.3), t, 0.22, 1.05);
      bone(side(fx, 0.05), t + 0.09, 0.16, 0.95);
      plucked(side(fx, 0.3), t + 0.18, note(6, 2), 0.16, 0.7, 0.7);
    },
    heroU: t => {
      viola(side(fx, -0.3), t, note(2, 2), 0.11, 0.9);
      viola(side(fx, 0.3), t + 0.14, note(4, 2), 0.11, 0.9);
    },
    heroQ: t => {
      breath(fx, t, 520, 340, 0.13, 1.1, 2.2);
      bell(fx, t + 0.16, note(4, 2), 0.05, 2.6);
    },
    heroH: t => {
      horn(side(fx, -0.15), t, note(0, 2), 0.1, 0.35);
      horn(side(fx, 0.15), t + 0.15, note(4, 2), 0.12, 0.9);
    },
    enemy2: t => {
      for (let k = 0; k < 4; k++) {
        cello(side(fx, k * 0.45 - 0.65), t + k * 0.11, note(k % 2, 1) * (1 + k * 0.005), 0.14, 1.75, { attack: 0.38 });
      }
      breath(fx, t, 360, 720, 0.18, 1.6, 2.5);
      deepDrum(fx, t, 56, 0.32, 0.48);
    },
    enemy3: t => {
      deepDrum(fx, t, 44, 0.48, 0.7);
      horn(side(fx, -0.38), t + 0.1, note(0, 0), 0.2, 2.4);
      horn(side(fx, 0.38), t + 0.12, note(1, 0) * 1.004, 0.19, 2.4);
      bell(fx, t + 0.12, note(0, 2), 0.075, 3.8);
    },
    home: t => {
      gemChime(side(fx, -0.15), t, note(0, 3), 0.08, 1.7);
      gemChime(side(fx, 0.18), t + 0.16, note(4, 3), 0.085, 2.0);
    },
    burn: (t, m = 1) => {
      const i = [0, 2, 4, 7, 9, 11, 14][Math.max(0, Math.min(6, Math.round(m) - 2))];
      noise(fx, t, { soft: true, f: 380, to: 2100 + m * 250, a: 0.12, d: 0.46, v: 0.28, q: 0.9 });
      tone(fx, t, note(i, 0), { slide: note(i, 1), a: 0.1, d: 0.62, v: 0.15 });
      if (m > 1) gemChime(fx, t + 0.14, note(i, 2), 0.082, 1.6 + m * 0.15);
    },
    pay: t => {
      noise(fx, t, { f: 2600, to: 1400, a: 0.05, d: 0.16, v: 0.24, q: 2.8 });
      wood(fx, t + 0.19, 510, 0.21, 0.09);
    },
    victory: t => {
      const q = 0.21;
      for (let b = 0; b < 14; b++) {
        if ([0, 3, 5].includes(b % 7)) frameDrum(fx, t + b * q, b % 7 ? 92 : 65, 0.24 + b * 0.014, 0.36);
      }
      [[0, 0, 3], [3, 3, 2], [5, 4, 2], [7, 4, 3], [10, 5, 2], [12, 6, 2], [14, 7, 14]].forEach(([b, i, l]) => {
        horn(side(fx, -0.32), t + b * q, note(i, 1), 0.15, l * q + 0.15);
        horn(side(fx, 0.32), t + b * q, note(i, 2), 0.1, l * q + 0.15);
        plucked(fx, t + b * q, note(i, 3), 0.09, 0.7, 0.7);
      });
      [0, 2, 4].forEach((i, k) => horn(side(fx, k * 0.45 - 0.45), t + 14 * q, note(i, 1), 0.12, 3.0));
      deepDrum(fx, t + 14 * q, 55, 0.46, 0.75);
      [0, 4, 7, 9, 11].forEach((i, k) => gemChime(side(fx, k * 0.32 - 0.64), t + 14 * q + k * 0.12, note(i, 2), 0.072, 3.6));
    },
    defeat: t => {
      [4, 3, 1, 0].forEach((i, k) => {
        cello(side(fx, -0.3), t + k * 0.7, note(i, 1), 0.2, k === 3 ? 3.5 : 1.3);
        cello(side(fx, 0.3), t + k * 0.7, note(i, 0), 0.14, k === 3 ? 3.5 : 1.3);
      });
      bell(fx, t + 2.2, note(0, 1), 0.11, 4.6);
    },

    // 2. All 13 NEW sounds required by antigravity/GEMINI-JOBS.md
    clue: t => {
      // Quiet discovery chime + warm minor-sixth pluck + soft parchment brush.
      noise(side(fx, -0.2), t, { soft: true, f: 1800, to: 900, a: 0.04, d: 0.2, v: 0.2, q: 1.5 });
      plucked(side(fx, -0.15), t + 0.05, note(0, 2), 0.17, 1.0, 0.62);
      plucked(side(fx, 0.18), t + 0.22, note(5, 2), 0.15, 1.25, 0.58);
      gemChime(side(fx, 0.28), t + 0.24, note(5, 3), 0.068, 2.1);
    },
    key: t => {
      // Heavy cold iron/brass ring + clear golden harmonic chord + grounding thud.
      deepDrum(fx, t, 64, 0.3, 0.42);
      noise(fx, t + 0.02, { type: 'highpass', f: 3400, a: 0.002, d: 0.08, v: 0.13 });
      bell(side(fx, -0.25), t + 0.02, 587.33, 0.095, 2.2);
      bell(side(fx, 0.25), t + 0.08, 880.0, 0.078, 2.5);
      plucked(fx, t + 0.18, note(0, 2), 0.18, 1.4, 0.72);
      gemChime(side(fx, -0.2), t + 0.22, note(4, 3), 0.075, 2.6);
      gemChime(side(fx, 0.22), t + 0.32, note(7, 3), 0.072, 2.8);
    },
    bossWake: t => {
      // Silent queue of people turning round together: tense hush -> synchronized rustle -> hollow choir-like cello cluster.
      breath(side(fx, -0.55), t + 0.18, 900, 320, 0.18, 0.85, 1.6);
      breath(side(fx, 0.55), t + 0.22, 850, 300, 0.18, 0.85, 1.6);
      for (let i = 0; i < 6; i++) {
        wood(side(fx, (i / 5) * 1.4 - 0.7), t + 0.32 + i * 0.04, 320 + i * 28, 0.075, 0.09);
      }
      deepDrum(fx, t + 0.78, 42, 0.46, 1.1);
      cello(side(fx, -0.4), t + 0.7, note(0, 0), 0.18, 3.0, { attack: 0.85 });
      cello(side(fx, 0.35), t + 0.75, note(1, 0), 0.16, 2.9, { attack: 0.9 });
      viola(side(fx, -0.2), t + 0.85, note(4, 1), 0.11, 2.6, { attack: 1.0 });
      viola(side(fx, 0.28), t + 0.9, note(5, 1), 0.095, 2.5, { attack: 1.05 });
      bell(fx, t + 0.85, note(0, 2), 0.068, 3.6);
    },
    bossHit: t => {
      // Relief, not violence: warm sighing release ascending into a pure lifted bell.
      breath(fx, t, 520, 1180, 0.15, 0.75, 2.2);
      cello(side(fx, -0.22), t, note(0, 1), 0.17, 1.35, { attack: 0.14, slide: note(4, 1) });
      viola(side(fx, 0.22), t + 0.1, note(4, 1), 0.12, 1.4, { attack: 0.2, slide: note(7, 1) });
      gemChime(side(fx, -0.15), t + 0.18, note(4, 3), 0.078, 2.2);
      gemChime(side(fx, 0.22), t + 0.34, note(7, 3), 0.072, 2.5);
    },
    bossSteps: t => {
      // Slow, deliberate heavy pair of footsteps leaving the queue.
      deepDrum(side(fx, -0.22), t, 52, 0.38, 0.42);
      stoneScrape(side(fx, -0.22), t, 260, 160, 0.14, 0.24);
      wood(side(fx, -0.22), t, 240, 0.16, 0.1);
      deepDrum(side(fx, 0.16), t + 0.62, 48, 0.42, 0.48);
      stoneScrape(side(fx, 0.16), t + 0.62, 240, 145, 0.15, 0.26);
      wood(side(fx, 0.16), t + 0.62, 220, 0.17, 0.11);
      cello(fx, t + 0.08, note(0, 0), 0.16, 1.7, { attack: 0.55 });
    },
    bossAsks: t => {
      // Hollow yearning plea pushing the hero back gently but firmly.
      cello(side(fx, -0.2), t, note(3, 1), 0.16, 1.45, { attack: 0.35, slide: note(1, 1) });
      breath(fx, t + 0.05, 380, 620, 0.18, 0.9, 3.0);
      deepDrum(fx, t + 0.52, 58, 0.38, 0.36);
      stoneScrape(side(fx, 0.28), t + 0.54, 460, 180, 0.18, 0.52);
    },
    bossFalls: t => {
      // Quiet and sad: the last one goes home.
      breath(fx, t, 460, 180, 0.14, 2.2, 2.0);
      cello(side(fx, -0.25), t, note(4, 1), 0.17, 1.5, { attack: 0.4 });
      cello(side(fx, 0.2), t + 0.72, note(3, 1), 0.15, 1.5, { attack: 0.4 });
      cello(side(fx, -0.15), t + 1.44, note(1, 1), 0.14, 1.6, { attack: 0.4 });
      cello(fx, t + 2.18, note(0, 1), 0.15, 2.1, { attack: 0.45 });
      bell(side(fx, 0.18), t + 2.35, note(0, 2), 0.068, 3.2);
    },
    gateOpen: t => {
      // Ring 1's biggest moment (~6.2 seconds, inside 5–7s).
      // 0.0–0.8s: heavy iron latch & stone bolt lifting.
      wood(side(fx, -0.25), t + 0.02, 260, 0.24, 0.11);
      bell(side(fx, 0.2), t + 0.08, 340, 0.065, 1.1);
      deepDrum(fx, t + 0.38, 54, 0.42, 0.55);
      // 0.6–4.3s: monumental stone-on-stone grinding & groaning hinges.
      stoneScrape(side(fx, -0.4), t + 0.6, 130, 380, 0.34, 3.6);
      stoneScrape(side(fx, 0.4), t + 0.75, 115, 310, 0.3, 3.4);
      tone(side(fx, -0.3), t + 0.85, 86, { type: 'sawtooth', slide: 122, a: 0.8, d: 2.8, v: 0.095, cut: 420, q: 4.5 });
      tone(fx, t + 0.5, 42, { slide: 36, a: 0.7, d: 3.6, v: 0.22 });
      // 4.1s: heavy resonant stone stop.
      deepDrum(fx, t + 4.1, 44, 0.52, 0.95);
      stoneScrape(fx, t + 4.05, 260, 120, 0.2, 0.55);
      // 4.2–6.3s: awed, hopeful-yet-dreadful horn, cello fifths & golden bell bloom.
      horn(side(fx, -0.35), t + 4.2, note(0, 1), 0.17, 1.9);
      horn(side(fx, 0.35), t + 4.25, note(4, 1), 0.15, 1.9);
      cello(side(fx, -0.25), t + 4.18, note(0, 0), 0.2, 2.1, { attack: 0.35 });
      cello(side(fx, 0.25), t + 4.25, note(4, 0), 0.14, 2.0, { attack: 0.4 });
      gemChime(side(fx, -0.3), t + 4.4, note(4, 3), 0.055, 1.9);
      bell(side(fx, 0.28), t + 4.65, note(0, 2), 0.072, 1.8);
    },
    guestTakes: t => {
      // Sneaky dry rustle + gem chime bent downward and snuffed out.
      breath(side(fx, 0.35), t, 1200, 380, 0.16, 0.35, 2.2);
      tone(side(fx, 0.2), t + 0.08, note(7, 3), { type: 'sine', slide: note(3, 2), a: 0.008, d: 0.42, v: 0.14 });
      tone(side(fx, 0.2), t + 0.09, note(4, 3), { type: 'triangle', slide: note(1, 2), a: 0.008, d: 0.36, v: 0.08 });
      wood(side(fx, -0.25), t + 0.38, 410, 0.14, 0.08);
    },
    turnedSlows: t => {
      // Heavy dragging pull + downward pulse + tired muted cello sigh.
      stoneScrape(fx, t, 320, 130, 0.2, 0.95);
      deepDrum(fx, t + 0.05, 58, 0.32, 0.45);
      deepDrum(fx, t + 0.55, 48, 0.24, 0.55);
      cello(side(fx, -0.2), t + 0.06, note(1, 1), 0.16, 1.3, { attack: 0.25, slide: note(-1, 1) });
    },
    dig: t => {
      // Loose floorboard/stone pried up + gritty scrape + hollow cavity thud.
      wood(side(fx, -0.18), t, 340, 0.22, 0.085);
      stoneScrape(fx, t + 0.08, 640, 260, 0.22, 0.32);
      stoneScrape(side(fx, 0.15), t + 0.42, 720, 290, 0.24, 0.34);
      deepDrum(fx, t + 0.72, 68, 0.28, 0.35);
      wood(side(fx, 0.12), t + 0.74, 290, 0.15, 0.09);
    },
    listen: t => {
      // Quiet hush -> gentle consonant resolution -> soft receding steps leaving in peace.
      breath(fx, t, 540, 220, 0.14, 0.7, 2.0);
      plucked(side(fx, -0.2), t + 0.18, note(0, 2), 0.15, 1.25, 0.55);
      plucked(side(fx, 0.16), t + 0.42, note(4, 2), 0.14, 1.4, 0.5);
      cello(fx, t + 0.22, note(0, 1), 0.14, 1.85, { attack: 0.5 });
      wood(side(fx, 0.3), t + 1.05, 400, 0.08, 0.07);
      wood(side(fx, 0.52), t + 1.42, 370, 0.05, 0.07);
    },
    spendGem: t => {
      // Crystalline gem crack -> warm amber flare -> surging strength chord.
      noise(fx, t, { type: 'highpass', f: 3600, a: 0.001, d: 0.03, v: 0.2 });
      gemChime(side(fx, -0.2), t, note(7, 3), 0.09, 0.9);
      noise(fx, t + 0.04, { soft: true, f: 320, to: 2200, a: 0.18, d: 0.65, v: 0.34, q: 0.9 });
      deepDrum(fx, t + 0.16, 60, 0.38, 0.5);
      horn(side(fx, -0.25), t + 0.18, note(0, 1), 0.16, 1.05);
      horn(side(fx, 0.25), t + 0.22, note(4, 1), 0.15, 1.15);
      plucked(fx, t + 0.22, note(7, 2), 0.13, 0.95, 0.78);
    },
  };

  // Register multi-variant sounds into SFX using non-repeating selector.
  const variants = {};
  const lastVariant = {};

  for (const [name, list] of Object.entries(MULTI)) {
    variants[name] = list.length;
    lastVariant[name] = -1;
    SFX[name] = (t, m = 1, forced) => {
      let idx;
      if (typeof forced === 'number' && forced >= 0 && forced < list.length) {
        idx = forced;
      } else {
        const prev = lastVariant[name];
        const next = Math.floor(Math.random() * list.length);
        idx = next === prev ? (next + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length : next;
      }
      lastVariant[name] = idx;
      list[idx](t, m);
    };
  }

  const play = (k, dl = 0, m = 1, forcedVariant) => {
    const fn = SFX[k];
    if (!fn) return;
    fn(c.currentTime + 0.02 + dl, m, forcedVariant);
  };

  return {
    play,
    names: Object.keys(SFX),
    variants,
    lastVariant,
  };
}
