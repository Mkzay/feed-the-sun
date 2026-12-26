/* Evolving procedural music engine for The Godmarket.
 * Every main mood spans over 3 minutes before repeating:
 *   - Title (`theme`):   ~224s (3:44), 8 movements
 *   - Market (`market`): ~241s (4:01), 160 bars of uneven 7/8 (3+2+2), 8 chapters
 *   - Ring 1+ (`deep`):  ~252s (4:12), 12 evolving chapters (depth 1, 2, 3)
 *   - Danger (`threat`): ~208s (3:28), 10 tension chapters
 *
 * The sea of darkness is NOT water: no waves, surf, or splashes anywhere.
 */

const THREAT_BOOST = 3.2;

export function createMusic(eng) {
  const { c, isOffline, L, side, tone, noise, plucked, cello, viola, horn, bell, gemChime, wood, frameDrum, deepDrum, breath, note, pink } = eng;

  // --- Steady atmospheric beds (dark sea + lit city sun) ---
  // Dark sea bed: vast, dry, hollow low sub-pressure and faint ash-air movement. NOT water.
  const darkSrc = c.createBufferSource();
  darkSrc.buffer = pink;
  darkSrc.loop = true;
  const darkLp = c.createBiquadFilter();
  darkLp.type = 'lowpass';
  darkLp.frequency.value = 185;
  darkLp.Q.value = 0.8;
  const darkAir = c.createBiquadFilter();
  darkAir.type = 'bandpass';
  darkAir.frequency.value = 310;
  darkAir.Q.value = 1.6;
  const darkGain = c.createGain();
  darkGain.gain.value = 0.34;
  const darkAirGain = c.createGain();
  darkAirGain.gain.value = 0.11;

  // Very slow breathing LFOs (multi-minute drift so the bed never sounds looped).
  const lfo1 = c.createOscillator();
  const lfo1G = c.createGain();
  lfo1.frequency.value = 0.043;
  lfo1G.gain.value = 0.11;
  lfo1.connect(lfo1G);
  lfo1G.connect(darkGain.gain);

  const lfo2 = c.createOscillator();
  const lfo2G = c.createGain();
  lfo2.frequency.value = 0.017;
  lfo2G.gain.value = 75;
  lfo2.connect(lfo2G);
  lfo2G.connect(darkAir.frequency);

  const darkSub = c.createOscillator();
  darkSub.type = 'sine';
  darkSub.frequency.value = 36.71; // D1
  const darkSubG = c.createGain();
  darkSubG.gain.value = 0.09;
  const lfo3 = c.createOscillator();
  const lfo3G = c.createGain();
  lfo3.frequency.value = 0.029;
  lfo3G.gain.value = 0.04;
  lfo3.connect(lfo3G);
  lfo3G.connect(darkSubG.gain);

  darkSrc.connect(darkLp);
  darkLp.connect(darkGain);
  darkGain.connect(L.sea);
  darkSrc.connect(darkAir);
  darkAir.connect(darkAirGain);
  darkAirGain.connect(L.sea);
  darkSub.connect(darkSubG);
  darkSubG.connect(L.sea);

  darkSrc.start();
  darkSub.start();
  lfo1.start();
  lfo2.start();
  lfo3.start();

  // Lit city sun chord: warm harmonic organ/brass glow with slow shimmer drift.
  const cityVoices = [
    [55.0, 0.055, 'sine', 0.019],
    [73.42, 0.068, 'triangle', 0.023],
    [110.12, 0.048, 'sine', 0.031],
    [146.83, 0.036, 'sine', 0.027],
    [220.25, 0.026, 'sine', 0.041],
    [293.8, 0.018, 'triangle', 0.014],
    [440.5, 0.01, 'sine', 0.037],
  ];
  const cityLp = c.createBiquadFilter();
  cityLp.type = 'lowpass';
  cityLp.frequency.value = 620;
  cityLp.connect(L.city);
  const cityLfo = c.createOscillator();
  const cityLfoG = c.createGain();
  cityLfo.frequency.value = 0.021;
  cityLfoG.gain.value = 180;
  cityLfo.connect(cityLfoG);
  cityLfoG.connect(cityLp.frequency);
  cityLfo.start();

  for (const [freq, gainVal, type, rate] of cityVoices) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = gainVal;
    const m = c.createOscillator();
    const mg = c.createGain();
    m.frequency.value = rate;
    mg.gain.value = gainVal * 0.35;
    m.connect(mg);
    mg.connect(g.gain);
    o.connect(g);
    g.connect(cityLp);
    o.start();
    m.start();
  }

  // --- Shared melodic material (D Phrygian) ---
  const MOTIF_A = [[0, 0, 3], [3, 4, 2], [5, 3, 2], [7, 1, 4], [14, 0, 2], [16, 3, 2], [19, 4, 2], [21, 5, 3], [24, 4, 4]];
  const MOTIF_B = [[0, 7, 3], [3, 5, 2], [5, 4, 2], [7, 5, 4], [14, 3, 2], [16, 4, 2], [19, 1, 2], [21, 3, 3], [24, 0, 4], [30, 1, 2], [32, 3, 3], [35, 4, 6]];
  const MOTIF_C = [[0, 4, 4], [4, 6, 3], [7, 7, 5], [14, 5, 3], [17, 4, 3], [21, 3, 4], [26, 2, 2], [28, 4, 6]];
  const MOTIF_D = [[0, 0, 5], [5, 1, 3], [8, 0, 4], [14, -1, 4], [18, 0, 3], [21, 3, 5], [27, 1, 3], [30, 0, 6]];
  const MOTIF_HOPE = [[0, 0, 3], [3, 2, 2], [5, 4, 3], [8, 6, 2], [10, 7, 4], [16, 8, 3], [19, 7, 3], [22, 4, 6]];

  // =========================================================================
  // 1. TITLE THEME (8 movements, 224s = 3:44 cycle)
  // =========================================================================
  const THEME_UNIT = 0.5;
  const THEME_MOVEMENTS = [
    { name: 'Lantern in the Dark', bars: 12, bass: [0, 0, 4, 0], motif: MOTIF_A, lute: 1, cello: 1, viola: 0, bell: 0.5, horn: 0 },
    { name: 'The Walled City', bars: 12, bass: [0, -1, 3, 0], motif: MOTIF_B, lute: 1, cello: 1, viola: 0.7, bell: 0.6, horn: 0 },
    { name: 'Bread Before Dawn', bars: 14, bass: [3, 1, 0, 4], motif: MOTIF_C, lute: 1, cello: 0.8, viola: 1, bell: 0.4, horn: 0 },
    { name: 'Solo Lute Bridge', bars: 10, bass: [0, 0, 1, 0], motif: MOTIF_D, lute: 1, cello: 0.25, viola: 0, bell: 0.2, horn: 0 },
    { name: 'Light to Ring Four', bars: 14, bass: [0, 2, 4, 7], motif: MOTIF_HOPE, lute: 1, cello: 1, viola: 1, bell: 1, horn: 0.8 },
    { name: 'The Price of Memory', bars: 12, bass: [4, 3, 1, 0], motif: MOTIF_B, lute: 0.7, cello: 1, viola: 0.8, bell: 0.65, horn: 0.6 },
    { name: 'Empty Streets', bars: 12, bass: [0, 1, 0, -1], motif: MOTIF_D, lute: 0.85, cello: 1, viola: 0.5, bell: 0.45, horn: 0 },
    { name: 'Hushed Return', bars: 12, bass: [0, 0, 0, 0], motif: MOTIF_A, lute: 0.8, cello: 0.9, viola: 0, bell: 0.8, horn: 0.35 },
  ];
  const THEME_TOTAL_SEC = THEME_MOVEMENTS.reduce((s, m) => s + m.bars * 4 * THEME_UNIT + 2.8, 0); // ~224s

  // =========================================================================
  // 2. MARKET (160 bars of 7/8, 240.8s = 4:01 cycle, 8 chapters of 20 bars)
  // =========================================================================
  const Q = 0.215; // eighth-note duration -> 7 * 0.215 = 1.505s per bar
  const MARKET_CHAPTERS = [
    { name: 'Lanterns Lit', drum: 0.85, wood: 0.7, lute: 0.9, horn: 0, shaker: 0.25, motif: MOTIF_A, sparse: true },
    { name: 'First Bargains', drum: 1.0, wood: 0.9, lute: 1.0, horn: 0.5, shaker: 0.6, motif: MOTIF_A, sparse: false },
    { name: 'Brass & Scales', drum: 1.0, wood: 1.0, lute: 1.0, horn: 0.9, shaker: 0.85, motif: MOTIF_B, sparse: false },
    { name: 'Market Bustle', drum: 1.05, wood: 1.0, lute: 1.0, horn: 0.85, shaker: 1.0, motif: MOTIF_C, sparse: false },
    { name: 'Hushed Shrine', drum: 0.35, wood: 0.25, lute: 0.75, horn: 0, shaker: 0, motif: MOTIF_D, sparse: true },
    { name: 'The Price', drum: 0.75, wood: 0.65, lute: 0.9, horn: 0.75, shaker: 0.45, motif: MOTIF_B, sparse: false },
    { name: 'Warm Hearth', drum: 0.9, wood: 0.85, lute: 1.0, horn: 0.65, shaker: 0.7, motif: MOTIF_HOPE, sparse: false },
    { name: 'Before the Gate', drum: 0.55, wood: 0.5, lute: 0.7, horn: 0.4, shaker: 0.2, motif: MOTIF_A, sparse: true },
  ];
  const MARKET_BARS_PER_CH = 20;
  const MARKET_TOTAL_BARS = MARKET_CHAPTERS.length * MARKET_BARS_PER_CH; // 160 bars
  const MARKET_TOTAL_SEC = MARKET_TOTAL_BARS * 7 * Q; // 240.8s (4:01)

  // =========================================================================
  // 3. DEEP / RING 1+ (12 chapters, 252s = 4:12 cycle)
  // =========================================================================
  const DEEP_CHAPTERS = [
    { name: 'Beyond the Wall', dur: 21, root: 0, melody: [0, 4, 3, 1], lute: 0.5, bell: 0.5, knock: 0.6, pulse: 0 },
    { name: 'Closed Doors', dur: 20, root: 0, melody: [1, 0, -1, 0], lute: 0.25, bell: 0.35, knock: 0.75, pulse: 0 },
    { name: 'Stranded Boats', dur: 22, root: 3, melody: [3, 4, 1, 0], lute: 0.4, bell: 0.55, knock: 0.4, pulse: 0.2 },
    { name: 'Still Lanterns', dur: 20, root: 4, melody: [4, 5, 3, 4], lute: 0.6, bell: 0.7, knock: 0.3, pulse: 0 },
    { name: 'Names on Desks', dur: 22, root: 1, melody: [1, 3, 0, -1], lute: 0.35, bell: 0.45, knock: 0.55, pulse: 0.3 },
    { name: 'Long Table', dur: 20, root: 0, melody: [0, 1, 4, 3], lute: 0.15, bell: 0.6, knock: 0.8, pulse: 0 },
    { name: 'Dry Channels', dur: 21, root: -1, melody: [0, -1, -3, 0], lute: 0.2, bell: 0.3, knock: 0.6, pulse: 0.45 },
    { name: 'Distant Echo', dur: 22, root: 3, melody: [7, 5, 4, 3], lute: 0.7, bell: 0.5, knock: 0.25, pulse: 0 },
    { name: 'Stopped Clocks', dur: 20, root: 4, melody: [4, 3, 1, 1], lute: 0.3, bell: 0.65, knock: 0.9, pulse: 0.25 },
    { name: 'Pale Mist', dur: 22, root: 1, melody: [1, 0, 1, 3], lute: 0.1, bell: 0.4, knock: 0.35, pulse: 0.4 },
    { name: 'Old Neighbours', dur: 22, root: 0, melody: [4, 3, 0, -1], lute: 0.45, bell: 0.55, knock: 0.4, pulse: 0.15 },
    { name: 'Breath of Ash', dur: 20, root: 0, melody: [0, 1, 0, 0], lute: 0.2, bell: 0.35, knock: 0.5, pulse: 0 },
  ];
  const DEEP_TOTAL_SEC = DEEP_CHAPTERS.reduce((s, ch) => s + ch.dur, 0); // 252s (4:12)

  // =========================================================================
  // 4. DANGER / THREAT (10 chapters, 208s = 3:28 cycle)
  // =========================================================================
  const THREAT_CHAPTERS = [
    { name: 'Someone Watching', dur: 20, step: 1.45, pattern: [1, 0, 0, 1, 0, 0], horn: 0.25, scrape: 0.3, gap: 0.1 },
    { name: 'Rising Unease', dur: 21, step: 1.25, pattern: [1, 0, 1, 0, 1, 0], horn: 0.4, scrape: 0.5, gap: 0.05 },
    { name: 'Breath Held', dur: 18, step: 1.6, pattern: [1, 0, 0, 0, 1, 0], horn: 0.15, scrape: 0.6, gap: 0.25 },
    { name: 'Closer Steps', dur: 22, step: 1.05, pattern: [1, 1, 0, 1, 0, 1], horn: 0.55, scrape: 0.55, gap: 0 },
    { name: 'Broken Line', dur: 21, step: 0.92, pattern: [1, 0, 1, 1, 0, 1], horn: 0.65, scrape: 0.7, gap: 0.05 },
    { name: 'Low Horn Call', dur: 22, step: 1.18, pattern: [1, 0, 0, 1, 1, 0], horn: 0.85, scrape: 0.4, gap: 0.1 },
    { name: 'Hollow Stillness', dur: 19, step: 1.55, pattern: [1, 0, 0, 0, 0, 1], horn: 0.2, scrape: 0.75, gap: 0.3 },
    { name: 'Encircling Dark', dur: 23, step: 0.96, pattern: [1, 1, 0, 1, 1, 0], horn: 0.75, scrape: 0.65, gap: 0 },
    { name: 'Last Warning', dur: 22, step: 0.86, pattern: [1, 0, 1, 1, 1, 0], horn: 0.9, scrape: 0.8, gap: 0 },
    { name: 'Long Shadow', dur: 20, step: 1.38, pattern: [1, 0, 0, 1, 0, 0], horn: 0.35, scrape: 0.45, gap: 0.2 },
  ];
  const THREAT_TOTAL_SEC = THREAT_CHAPTERS.reduce((s, ch) => s + ch.dur, 0); // 208s (3:28)

  // --- Scheduler state ---
  let depth = 1;
  let lastMix = {};
  let thTime = null, thMv = 0, thIdx = 0, thSub = 0, thElapsed = 0;
  let mkTime = null, mkBeat = 0;
  let dpTime = null, dpCh = 0, dpSub = 0, dpElapsed = 0, dpCrk = null;
  let trTime = null, trCh = 0, trSub = 0, trElapsed = 0;

  function active(key) {
    return isOffline || L[key].gain.value > 0.008;
  }

  function schedule(t0, t1) {
    if (mkTime === null || mkTime < t0 - 1.5) mkTime = t0;
    if (dpTime === null || dpTime < t0 - 1.5) { dpTime = t0 + 0.1; dpCrk = t0 + 3.2; }
    if (trTime === null || trTime < t0 - 1.5) trTime = t0;
    if (thTime === null || thTime < t0 - 1.5 || (!isOffline && L.theme.gain.value <= 0.008)) {
      thTime = t0 + 0.8;
    }

    // 1. Title Theme scheduling
    while (thTime < t1) {
      const mv = THEME_MOVEMENTS[thMv % THEME_MOVEMENTS.length];
      if (active('theme')) {
        const beatInMv = thIdx;
        if (beatInMv === 0) {
          // Bass pad anchor for movement.
          const root = mv.bass[0];
          cello(side(L.theme, -0.3), thTime, note(root, 0), 0.19, mv.bars * THEME_UNIT * 1.4, { attack: 1.0 });
        }
        // Check melody events.
        for (const [at, deg, len] of mv.motif) {
          if (at === beatInMv) {
            const dur = len * THEME_UNIT + 0.9;
            if (mv.lute > 0) {
              plucked(side(L.theme, 0.24), thTime, note(deg, 2), 0.19 * mv.lute, dur, 0.45 + mv.lute * 0.2);
            }
            if (mv.bell > 0 && (len >= 3 || beatInMv % 7 === 0)) {
              bell(side(L.theme, -0.38), thTime, note(deg, 3), 0.042 * mv.bell, 2.7);
            }
            if (mv.cello > 0 && len >= 3) {
              cello(side(L.theme, -0.22), thTime, note(deg, 1), 0.14 * mv.cello, dur + 0.4);
            }
            if (mv.viola > 0 && len <= 3) {
              viola(side(L.theme, 0.36), thTime + THEME_UNIT * 0.5, note(deg + 2, 2), 0.095 * mv.viola, len * THEME_UNIT + 0.5);
            }
            if (mv.horn > 0 && at === 0) {
              horn(side(L.theme, 0.0), thTime, note(deg, 1), 0.12 * mv.horn, 2.8);
            }
          }
        }
        // Gentle bass progression every 12 units.
        if (beatInMv % 12 === 0 && beatInMv > 0) {
          const bDeg = mv.bass[Math.floor(beatInMv / 12) % mv.bass.length];
          cello(side(L.theme, -0.15), thTime, note(bDeg, 0), 0.16, 4.6, { attack: 0.9 });
        }
      }
      thIdx++;
      thElapsed += THEME_UNIT;
      const mvSteps = mv.bars * 4;
      if (thIdx >= mvSteps) {
        thIdx = 0;
        thMv = (thMv + 1) % THEME_MOVEMENTS.length;
        if (thMv === 0) thElapsed = 0;
        thTime += 2.8;
        thElapsed += 2.8;
      } else {
        thTime += THEME_UNIT;
      }
      thSub = (thSub + 1) | 0;
    }

    // 2. Market (uneven 7/8 pulse across 8 evolving chapters)
    while (mkTime < t1) {
      const bar = Math.floor(mkBeat / 7) % MARKET_TOTAL_BARS;
      const chIdx = Math.floor(bar / MARKET_BARS_PER_CH);
      const ch = MARKET_CHAPTERS[chIdx];
      const b = mkBeat % 7;
      const phraseBeat = mkBeat % 42; // 6-bar melodic phrases inside each 20-bar chapter

      if (active('market')) {
        // 7/8 groove (3 + 2 + 2)
        if (b === 0) frameDrum(L.market, mkTime, 70, 0.25 * ch.drum, 0.34);
        if (b === 3 && !ch.sparse) frameDrum(L.market, mkTime, 92, 0.17 * ch.drum, 0.28);
        if (b === 2) wood(side(L.market, -0.45), mkTime, 880, 0.14 * ch.wood);
        if (b === 5) wood(side(L.market, 0.52), mkTime, 1280, 0.14 * ch.wood);
        if (b === 6 && bar % 2 === 1 && !ch.sparse) wood(side(L.market, -0.2), mkTime, 760, 0.1 * ch.wood);
        if (b === 4 && ch.shaker > 0 && bar % 2 === 0) {
          noise(L.market, mkTime, { f: 5200, q: 2.2, d: 0.065, v: 0.048 * ch.shaker });
        }
        // Subtle low string drone on chapter openings.
        if (bar % MARKET_BARS_PER_CH === 0 && b === 0) {
          cello(side(L.market, -0.35), mkTime, note(chIdx % 2 ? 4 : 0, 0), 0.15, 6.2, { attack: 1.1 });
        }
        // Melody events from the chapter's motif.
        for (const [at, deg, len] of ch.motif) {
          if (at === phraseBeat) {
            const dur = len * Q + 0.35;
            const octShift = chIdx === 4 ? 1 : 0;
            plucked(side(L.market, 0.32), mkTime, note(deg, 2 + octShift), 0.17 * ch.lute, dur + 0.2, 0.58);
            if (!ch.sparse && len >= 3) {
              plucked(side(L.market, 0.55), mkTime + Q, note(deg + 2, 2), 0.095 * ch.lute, 0.38, 0.45);
            }
            if (ch.horn > 0 && (len >= 3 || bar % 4 === 0)) {
              horn(side(L.market, -0.24), mkTime, note(deg, 1), 0.15 * ch.horn, len * Q + 0.22);
            }
            if (chIdx === 4 && len >= 3) {
              bell(side(L.market, -0.5), mkTime, note(deg, 3), 0.036, 2.2);
            }
          }
        }
      }
      mkTime += Q;
      mkBeat = (mkBeat + 1) % (MARKET_TOTAL_BARS * 7);
    }

    // 3. Deep / Ring 1+ (12 evolving chapters, depth 1 / 2 / 3)
    while (dpTime < t1) {
      const ch = DEEP_CHAPTERS[dpCh % DEEP_CHAPTERS.length];
      const degBase = ch.melody[dpSub % ch.melody.length];
      const deg = degBase - (depth >= 3 ? 2 : 0);
      const segDur = depth >= 3 ? 5.6 : depth === 2 ? 4.8 : 4.2;
      if (active('deep')) {
        // Primary mournful cello voice.
        cello(side(L.deep, -0.28), dpTime, note(deg, 1), 0.24, segDur + 1.0, { attack: 1.05 });
        // Occasional viola harmony counterline.
        if (dpSub % 2 === 1) {
          const harm = deg + (depth >= 3 ? 1 : 4);
          viola(side(L.deep, 0.36), dpTime + segDur * 0.32, note(harm, 1), 0.13, segDur * 0.85, { attack: 0.9 });
        }
        // Distant Karplus-Strong lute echo in Ring 1 (fades farther out).
        const luteAmt = ch.lute * (depth === 1 ? 1 : depth === 2 ? 0.45 : 0.12);
        if (luteAmt > 0.15 && dpSub % 2 === 0) {
          plucked(side(L.deep, 0.48), dpTime + 0.8, note(deg + 4, 2), 0.09 * luteAmt, 2.0, 0.32);
        }
        // Fragile gemstone bell pings.
        if (ch.bell > 0 && dpSub % 3 === 0) {
          gemChime(side(L.deep, dpSub % 2 ? -0.6 : 0.6), dpTime + segDur * 0.48, note(deg + 4, 3), 0.04 * ch.bell, 2.8);
        }
        // Depth 1: distant dry wooden knocks & creaks (abandoned houses).
        if (depth === 1 && ch.knock > 0.4 && dpSub % 2 === 1) {
          wood(side(L.deep, 0.65), dpTime + segDur * 0.55, 720 + (dpSub % 3) * 140, 0.045 * ch.knock);
          wood(side(L.deep, 0.68), dpTime + segDur * 0.55 + 0.24, 650, 0.036 * ch.knock);
        }
        // Depth 2: slow distant footsteps/heartbeat pulse.
        if (depth === 2 && ch.pulse > 0.2) {
          for (let k = 0; k < 3; k++) {
            deepDrum(side(L.deep, -0.5 + k * 0.2), dpTime + 1.0 + k * 0.95, 50, 0.1 * ch.pulse * (1 - k * 0.15), 0.45);
          }
        }
        // Depth 3: stark hollow air harmonic.
        if (depth >= 3 && dpSub === 0) {
          breath(side(L.deep, 0.2), dpTime, 180, 340, 0.08, segDur * 1.4, 3.0);
          tone(side(L.deep, 0.4), dpTime, note(1, 1) * 1.003, { type: 'triangle', a: 1.8, d: segDur, v: 0.06, cut: 780 });
        }
      }
      dpTime += segDur;
      dpElapsed += segDur;
      dpSub++;
      if (dpSub * segDur >= ch.dur) {
        dpSub = 0;
        dpCh = (dpCh + 1) % DEEP_CHAPTERS.length;
        if (dpCh === 0) dpElapsed = 0;
      }
    }

    // Occasional distant wood/stone settling crack in deep mood.
    while (dpCrk < t1) {
      if (active('deep')) {
        const f = 140 + ((dpCh * 29) % 80);
        for (let i = 0; i < 4; i++) {
          noise(side(L.deep, i % 2 ? 0.45 : -0.45), dpCrk + i * 0.045, { f: f * (3 + i * 0.25), q: 12, d: 0.035, v: 0.095 });
        }
      }
      dpCrk += 8.5 + (dpCh % 5) * 2.1;
    }

    // 4. Threat / Danger (10 evolving tension chapters, ~208s = 3:28)
    while (trTime < t1) {
      const ch = THREAT_CHAPTERS[trCh % THREAT_CHAPTERS.length];
      const level = isOffline ? 0.75 : Math.min(1, L.threat.gain.value / THREAT_BOOST * 1.8);
      const hit = ch.pattern[trSub % ch.pattern.length];
      if (active('threat')) {
        if (hit) {
          deepDrum(L.threat, trTime, 56, 0.34 * (0.6 + level * 0.4), 0.46);
          if (trSub % 3 === 0) {
            deepDrum(L.threat, trTime + 0.23, 50, 0.22 * (0.6 + level * 0.4), 0.36);
          }
          noise(L.threat, trTime, { f: 380, q: 1.8, d: 0.09, v: 0.24 });
        }
        if (trSub === 0 && ch.horn > 0) {
          horn(side(L.threat, -0.35), trTime + 0.15, note(trCh % 2 ? 1 : 0, 0), 0.11 * ch.horn, 2.2);
          horn(side(L.threat, 0.35), trTime + 0.22, note(trCh % 2 ? 0 : 1, 0), 0.09 * ch.horn, 2.2);
        }
        if (trSub % 3 === 2 && ch.scrape > 0) {
          viola(side(L.threat, trSub % 2 ? 0.55 : -0.55), trTime, note(7 + (trSub % 2), 1), 0.068 * ch.scrape, 1.8, { attack: 0.75, rosin: 0.09 });
        }
      }
      const stepDur = Math.max(0.68, ch.step - Math.min(0.22, level * 0.18));
      trTime += stepDur;
      trElapsed += stepDur;
      trSub++;
      if (trSub * ch.step >= ch.dur) {
        trSub = 0;
        trCh = (trCh + 1) % THREAT_CHAPTERS.length;
        if (trCh === 0) trElapsed = 0;
        if (ch.gap > 0) {
          const pause = ch.gap * 3.0;
          trTime += pause;
          trElapsed += pause;
        }
      }
    }
  }

  function scene(s = {}) {
    lastMix = { ...s };
    depth = s.depth || 1;
    const t = c.currentTime;
    const set = (k, v) => L[k].gain.setTargetAtTime(Math.max(0, v || 0), t, 1.1);
    set('market', s.market);
    set('deep', s.deep);
    set('city', s.city);
    set('sea', s.sea);
    set('theme', s.theme);
    // Danger has to be heard over the ring's own music.
    set('threat', (s.threat || 0) * THREAT_BOOST);
  }

  function status() {
    const mkBar = Math.floor(mkBeat / 7) % MARKET_TOTAL_BARS;
    const mkCh = Math.floor(mkBar / MARKET_BARS_PER_CH);
    return {
      mix: lastMix,
      depth,
      theme: { chapter: THEME_MOVEMENTS[thMv].name, index: thMv + 1, total: THEME_MOVEMENTS.length, cycleSec: Math.round(THEME_TOTAL_SEC), elapsedSec: Math.round(thElapsed) },
      market: { chapter: MARKET_CHAPTERS[mkCh].name, index: mkCh + 1, total: MARKET_CHAPTERS.length, cycleSec: Math.round(MARKET_TOTAL_SEC), elapsedSec: Math.round(mkBar * 7 * Q) },
      deep: { chapter: DEEP_CHAPTERS[dpCh].name, index: dpCh + 1, total: DEEP_CHAPTERS.length, cycleSec: Math.round(DEEP_TOTAL_SEC), elapsedSec: Math.round(dpElapsed) },
      threat: { chapter: THREAT_CHAPTERS[trCh].name, index: trCh + 1, total: THREAT_CHAPTERS.length, cycleSec: Math.round(THREAT_TOTAL_SEC), elapsedSec: Math.round(trElapsed) },
    };
  }

  return { scene, schedule, status };
}
