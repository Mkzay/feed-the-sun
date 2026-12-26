/* Background soundscapes for the ten painted scenes of the opening.
 * Routed through the speech-notched `openingMusic` and `openingFx` buses so the
 * narrator's voice is always easy to hear.
 *
 * The sea of darkness is NOT water: no ocean waves, surf, or splashes.
 */

export const OPENING_SCENES = [
  { index: 0, title: 'Buying Bread', line: 'The morning the sun went out, people were buying bread.', duration: 5.42 },
  { index: 1, title: 'The Walls', line: 'The dark came in after it, slowly, like a tide. So the gods built walls, ring after ring, to keep it out.', duration: 11.34 },
  { index: 2, title: 'The War', line: 'Then the gods went to war with each other. The walls broke, and the dark came through.', duration: 8.52 },
  { index: 3, title: 'Edge of the Light', line: 'Anyone it covers is gone. Sometimes a thing walks back out wearing their face.', duration: 8.67 },
  { index: 4, title: 'Our Own Sun', line: 'One city is still lit. We built a sun of our own, and it eats gemstones.', duration: 9.07 },
  { index: 5, title: 'Ring Four', line: 'Feed it well, and its light reaches the fourth ring. With enough gems, people say, it could light the whole world.', duration: 10.84 },
  { index: 6, title: 'Behind the Wall', line: "Feed it less, and the light stops at the second. Then the first. Then it's only us, behind the wall.", duration: 10.86 },
  { index: 7, title: 'The Gate Opens', line: 'Some nights the dark draws back, and nobody knows why. We go out then, to look for gems where our neighbours used to live.', duration: 11.42 },
  { index: 8, title: 'The Godmarket', line: 'The gods will help you, for a price. A memory, or your name. They have no use for money.', duration: 9.61 },
  { index: 9, title: 'Going Home', line: "Be home before the dark is. And try to remember who you're going home to.", duration: 7.66 },
];

export function createOpening(eng) {
  const {
    c,
    openingMusic,
    openingFx,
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
    deepDrum,
    stoneScrape,
    breath,
    note,
    pink,
  } = eng;

  let current = null;

  function stopHandle(handle) {
    if (!handle) return;
    handle.timers.forEach(clearTimeout);
    handle.timers.length = 0;
    const t = c.currentTime;
    try {
      handle.gain.gain.cancelScheduledValues(t);
      handle.gain.gain.setTargetAtTime(0.0001, t, 0.14);
    } catch { /* closed context */ }
    for (const node of handle.sources) {
      try { node.stop(t + 0.55); } catch { /* already stopped */ }
    }
  }

  function makeBed(bus, level = 0.72) {
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + 0.45);
    g.connect(bus);
    const sources = [];
    const timers = [];
    const addLoop = (buf, filterType, freq, q, vol, pan = 0) => {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = filterType;
      f.frequency.value = freq;
      f.Q.value = q;
      const ng = c.createGain();
      ng.gain.value = vol;
      src.connect(f);
      f.connect(ng);
      ng.connect(side(g, pan));
      src.start(t);
      sources.push(src);
      return { src, f, ng };
    };
    const addTone = (type, freq, vol, pan = 0) => {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const ng = c.createGain();
      ng.gain.value = vol;
      osc.connect(ng);
      ng.connect(side(g, pan));
      osc.start(t);
      sources.push(osc);
      return { osc, ng };
    };
    const at = (sec, fn) => {
      const id = setTimeout(() => {
        if (current?.gain === g) fn(c.currentTime);
      }, sec * 1000);
      timers.push(id);
    };
    return { gain: g, sources, timers, addLoop, addTone, at };
  }

  function start(index) {
    stop();
    if (index === null || index === undefined || index < 0 || index >= OPENING_SCENES.length) return;
    const t = c.currentTime;

    let bed;
    switch (index) {
      case 0: {
        // Scene 1: Bread queue before the sun goes out.
        // Warm morning murmur + tiny oven hearth crackle -> chilling hollow drop as light fades.
        bed = makeBed(openingMusic, 0.72);
        bed.addLoop(pink, 'bandpass', 420, 0.9, 0.16, -0.2);
        bed.addTone('sine', note(0, 1), 0.045, 0);
        // Gentle morning oven crackles in the distance.
        for (let k = 0; k < 7; k++) {
          noise(side(openingFx, -0.45 + (k % 3) * 0.35), t + 0.3 + k * 0.62, { f: 1100 + k * 140, q: 3.5, d: 0.025, v: 0.055 });
        }
        // Subtle hollow drop around 2.4s when the sun goes out.
        cello(openingMusic, t + 2.1, note(0, 1), 0.12, 3.6, { attack: 0.6, slide: note(-1, 0) });
        bell(side(openingFx, 0.3), t + 2.5, note(0, 2), 0.042, 3.0);
        break;
      }

      case 1: {
        // Scene 2: The dark tide & giant hands setting walls, ring after ring.
        bed = makeBed(openingMusic, 0.76);
        bed.addLoop(pink, 'lowpass', 180, 0.9, 0.28, 0);
        bed.addTone('sine', 36.71, 0.07, 0);
        // Distant heavy stone blocks being laid ring after ring.
        [2.2, 4.4, 6.6, 8.8].forEach((sec, k) => {
          stoneScrape(side(openingFx, k % 2 ? 0.38 : -0.38), t + sec, 150, 320, 0.12, 0.95);
          deepDrum(side(openingFx, k % 2 ? 0.35 : -0.35), t + sec + 0.55, 50 - k * 2, 0.18, 0.65);
        });
        cello(side(openingMusic, -0.25), t + 4.8, note(0, 0), 0.12, 5.8, { attack: 1.4 });
        break;
      }

      case 2: {
        // Scene 3: The gods' war & walls breaking.
        bed = makeBed(openingMusic, 0.76);
        bed.addLoop(pink, 'lowpass', 300, 0.8, 0.32, 0);
        // Initial wall impact & shattering stone.
        deepDrum(openingFx, t + 0.05, 46, 0.34, 0.8);
        stoneScrape(side(openingFx, -0.45), t + 0.12, 480, 160, 0.22, 1.5);
        stoneScrape(side(openingFx, 0.45), t + 0.35, 360, 140, 0.18, 1.6);
        horn(side(openingMusic, -0.35), t + 0.4, note(1, 0), 0.11, 2.4);
        horn(side(openingMusic, 0.35), t + 1.1, note(0, 0), 0.12, 2.6);
        // Hollow rushing dark air through the broken walls.
        breath(openingFx, t + 3.4, 240, 620, 0.18, 3.8, 1.6);
        deepDrum(side(openingFx, 0.3), t + 4.8, 48, 0.22, 0.7);
        break;
      }

      case 3: {
        // Scene 4: Edge of the light — hushed grief & slow footsteps from the dark.
        bed = makeBed(openingMusic, 0.68);
        bed.addLoop(pink, 'lowpass', 150, 1.1, 0.2, 0);
        bed.addTone('sine', note(1, 0), 0.04, -0.2);
        cello(side(openingMusic, -0.25), t + 0.6, note(1, 1), 0.095, 5.2, { attack: 1.5 });
        // Slow solitary footsteps approaching quietly out of the darkness.
        [3.8, 4.95, 6.1, 7.25].forEach((sec, k) => {
          wood(side(openingFx, 0.42 - k * 0.14), t + sec, 330 + (k % 2) * 35, 0.06 + k * 0.014, 0.09);
        });
        break;
      }

      case 4: {
        // Scene 5: One city is still lit — warm artificial sun blooming to life.
        bed = makeBed(openingMusic, 0.74);
        bed.addTone('sine', 55, 0.045, -0.15);
        bed.addTone('triangle', 73.42, 0.055, 0.15);
        const swell = bed.addTone('sine', 146.83, 0.01, 0);
        swell.ng.gain.linearRampToValueAtTime(0.06, t + 3.0);
        // Gentle gemstone shimmer when the sun glows brighter.
        gemChime(side(openingFx, -0.28), t + 1.4, note(0, 3), 0.05, 2.4);
        gemChime(side(openingFx, 0.28), t + 2.2, note(4, 3), 0.055, 2.8);
        plucked(side(openingMusic, 0.2), t + 3.6, note(0, 2), 0.11, 2.2, 0.65);
        plucked(side(openingMusic, -0.2), t + 4.8, note(4, 2), 0.11, 2.4, 0.65);
        break;
      }

      case 5: {
        // Scene 6: Light reaching Ring 4 — hopeful rising glow.
        bed = makeBed(openingMusic, 0.76);
        bed.addTone('sine', 73.42, 0.05, 0);
        bed.addTone('sine', 110.12, 0.04, 0.2);
        cello(side(openingMusic, -0.3), t + 0.4, note(0, 1), 0.1, 4.5, { attack: 1.2 });
        // Rising harmonic chimes timed to the expanding light.
        [1.7, 2.6, 3.5].forEach((sec, k) => {
          gemChime(side(openingFx, -0.35 + k * 0.35), t + sec, note([0, 4, 7][k], 3), 0.055, 2.6);
        });
        viola(side(openingMusic, 0.3), t + 3.6, note(4, 1), 0.085, 5.2, { attack: 1.5 });
        break;
      }

      case 6: {
        // Scene 7: Feed it less — light receding back to the city wall.
        bed = makeBed(openingMusic, 0.7);
        const warm = bed.addTone('triangle', 146.83, 0.045, 0);
        warm.ng.gain.exponentialRampToValueAtTime(0.004, t + 9.2);
        bed.addLoop(pink, 'lowpass', 175, 1.0, 0.22, 0);
        // Falling muted bells as each ring goes dark.
        [2.4, 4.9, 7.2].forEach((sec, k) => {
          bell(side(openingFx, 0.3 - k * 0.3), t + sec, note([4, 3, 0][k], 2), 0.05 - k * 0.008, 2.8);
          breath(openingFx, t + sec + 0.1, 380, 140, 0.12, 1.8, 1.8);
        });
        cello(openingMusic, t + 5.2, note(0, 0), 0.11, 5.0, { attack: 1.2 });
        break;
      }

      case 7: {
        // Scene 8: Some nights the dark draws back — the gate opens, cautious steps outward.
        bed = makeBed(openingMusic, 0.72);
        bed.addLoop(pink, 'bandpass', 240, 1.4, 0.19, 0);
        stoneScrape(side(openingFx, -0.2), t + 0.4, 160, 320, 0.12, 1.8);
        deepDrum(openingFx, t + 2.1, 52, 0.16, 0.6);
        // Careful receding footsteps & faint lantern clink.
        [4.5, 5.5, 6.5, 7.6].forEach((sec, k) => {
          wood(side(openingFx, -0.25 + k * 0.18), t + sec, 390 - k * 14, 0.068 - k * 0.008, 0.08);
        });
        gemChime(side(openingFx, 0.32), t + 6.9, note(4, 3), 0.036, 2.0);
        break;
      }

      case 8: {
        // Scene 9: The Godmarket — hushed lantern warmth, tiny metallic scale clink, distant 7/8 pulse.
        bed = makeBed(openingMusic, 0.72);
        bed.addLoop(pink, 'bandpass', 520, 1.1, 0.12, 0);
        // Subtle metallic scale clink.
        bell(side(openingFx, -0.35), t + 1.4, 1280, 0.03, 0.9);
        bell(side(openingFx, 0.35), t + 3.8, 980, 0.028, 1.1);
        // Soft distant wood pulses suggesting the 7/8 market rhythm.
        const q = 0.28;
        for (let b = 0; b < 28; b++) {
          if (b % 7 === 0) wood(side(openingMusic, -0.3), t + 1.0 + b * q, 520, 0.055, 0.07);
          if (b % 7 === 3) wood(side(openingMusic, 0.3), t + 1.0 + b * q, 760, 0.04, 0.06);
        }
        plucked(side(openingMusic, 0.2), t + 5.2, note(1, 2), 0.095, 2.2, 0.45);
        break;
      }

      case 9: {
        // Scene 10: A lit doorway home — intimate warmth, solo lute motif, tender fade.
        bed = makeBed(openingMusic, 0.68);
        bed.addTone('sine', 73.42, 0.04, 0);
        // Quiet hearth crackles.
        for (let k = 0; k < 5; k++) {
          noise(side(openingFx, -0.3 + (k % 2) * 0.6), t + 0.5 + k * 1.1, { f: 1100 + k * 110, q: 3.2, d: 0.024, v: 0.042 });
        }
        // Tender solo Karplus-Strong lute farewell.
        [[0.8, 0], [1.9, 4], [3.0, 3], [4.4, 1], [5.7, 0]].forEach(([sec, deg], k) => {
          plucked(side(openingMusic, k % 2 ? 0.16 : -0.16), t + sec, note(deg, 2), 0.115, 2.2, 0.45);
        });
        gemChime(side(openingFx, 0.2), t + 5.8, note(0, 3), 0.04, 2.8);
        break;
      }
    }

    current = bed;
  }

  function stop() {
    if (current) {
      stopHandle(current);
      current = null;
    }
  }

  return { start, stop, scenes: OPENING_SCENES };
}
