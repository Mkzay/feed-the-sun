/* Shared acoustic synthesis engine and mastering chain for The Godmarket.
 * Everything is synthesized in code: no external recordings, nothing to license.
 * Tuning: D Phrygian / Dorian-Phrygian centered on D2 = 73.42 Hz.
 */

export const D = 73.42;
export const SCALE = [0, 1, 3, 5, 7, 8, 10]; // D Phrygian: D Eb F G A Bb C
export const note = (i, o = 0) => {
  const step = ((i % 7) + 7) % 7;
  const oct = Math.floor(i / 7) + o;
  return D * Math.pow(2, (SCALE[step] + 12 * oct) / 12);
};

// Small deterministic PRNG so reverb tails and plucked strings are consistent across runs.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeHallIR(c, seconds = 2.85) {
  const sr = c.sampleRate;
  const len = Math.max(1, (sr * seconds) | 0);
  const ir = c.createBuffer(2, len, sr);
  const rand = mulberry32(0x474f444d);
  // Early reflections resembling a tall, dark carved-stone hall.
  const taps = [
    [0.017, 0.34, 0.16],
    [0.029, 0.2, 0.32],
    [0.043, 0.26, 0.18],
    [0.061, 0.14, 0.24],
    [0.083, 0.19, 0.13],
  ];
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const white = rand() * 2 - 1;
      // Progressive high-frequency damping over the decay tail.
      const damp = 0.08 + 0.34 * (1 - p);
      lp += damp * (white - lp);
      const decay = Math.pow(1 - p, 2.75) * (0.9 + 0.1 * Math.sin(p * 19 + ch));
      d[i] = lp * decay * 0.85;
    }
    for (const [sec, lGain, rGain] of taps) {
      const idx = (sec * sr + (ch ? 19 : 0)) | 0;
      if (idx < len) {
        const g = ch === 0 ? lGain : rGain;
        d[idx] += g;
        if (idx + 1 < len) d[idx + 1] -= g * 0.35;
      }
    }
  }
  return ir;
}

function makeNoiseBuffer(c, seconds = 5.5, seed = 0x1a2b3c4d) {
  const sr = c.sampleRate;
  const len = Math.max(1, (sr * seconds) | 0);
  const buf = c.createBuffer(2, len, sr);
  const rand = mulberry32(seed);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = rand() * 2 - 1;
  }
  return buf;
}

function makeSoftPinkBuffer(c, seconds = 8.5, seed = 0x51a7c93e) {
  const sr = c.sampleRate;
  const len = Math.max(1, (sr * seconds) | 0);
  const buf = c.createBuffer(2, len, sr);
  const rand = mulberry32(seed);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
    for (let i = 0; i < len; i++) {
      const w = rand() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.095;
    }
  }
  return buf;
}

export function createEngine(c) {
  const isOffline = Boolean(c.offline) || (typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext);

  // Master chain: warm glue compressor -> brickwall safety limiter -> destination.
  const out = c.createGain();
  out.gain.value = 0.82;

  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 12;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.008;
  comp.release.value = 0.18;

  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 1.5;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.06;

  out.connect(comp);
  comp.connect(limiter);
  limiter.connect(c.destination);

  // Stereo stone-hall reverb.
  const wet = c.createConvolver();
  wet.buffer = makeHallIR(c, 2.85);
  const wetG = c.createGain();
  wetG.gain.value = 0.48;
  const wetHp = c.createBiquadFilter();
  wetHp.type = 'highpass';
  wetHp.frequency.value = 140;
  wet.connect(wetHp);
  wetHp.connect(wetG);
  wetG.connect(out);

  const wetM = c.createGain();
  const wetE = c.createGain();
  wetM.connect(wet);
  wetE.connect(wet);

  // Shared noise buffers.
  const nb = makeNoiseBuffer(c, 5.5, 0x1a2b3c4d);
  const pink = makeSoftPinkBuffer(c, 8.5, 0x51a7c93e);

  // Core buses.
  const music = c.createGain();
  const effects = c.createGain();
  const hold = c.createGain();
  const amb = c.createGain();

  const mHp = c.createBiquadFilter();
  mHp.type = 'highpass';
  mHp.frequency.value = 42;
  const mWarm = c.createBiquadFilter();
  mWarm.type = 'peaking';
  mWarm.frequency.value = 240;
  mWarm.Q.value = 0.8;
  mWarm.gain.value = 2.0;
  const mPresence = c.createBiquadFilter();
  mPresence.type = 'peaking';
  mPresence.frequency.value = 1150;
  mPresence.Q.value = 0.7;
  mPresence.gain.value = 2.2;
  const mMakeup = c.createGain();
  mMakeup.gain.value = 1.25;

  music.connect(mHp);
  music.head = mHp;
  mHp.connect(mWarm);
  mWarm.connect(mPresence);
  mPresence.connect(mMakeup);
  mMakeup.connect(hold);
  hold.connect(out);

  amb.connect(mHp);
  effects.connect(out);

  // Speech-clarity buses for the opening scenes: carve a gentle dip around 1.8 kHz
  // so the narrator is always easy to hear without losing warmth or weight.
  const openingMusic = c.createGain();
  const openingNotchM = c.createBiquadFilter();
  openingNotchM.type = 'peaking';
  openingNotchM.frequency.value = 1800;
  openingNotchM.Q.value = 0.85;
  openingNotchM.gain.value = -5.0;
  const openingLpM = c.createBiquadFilter();
  openingLpM.type = 'lowpass';
  openingLpM.frequency.value = 3400;
  openingMusic.connect(openingNotchM);
  openingNotchM.connect(openingLpM);
  openingLpM.connect(hold);

  const openingFx = c.createGain();
  const openingNotchE = c.createBiquadFilter();
  openingNotchE.type = 'peaking';
  openingNotchE.frequency.value = 1800;
  openingNotchE.Q.value = 0.85;
  openingNotchE.gain.value = -5.0;
  const openingLpE = c.createBiquadFilter();
  openingLpE.type = 'lowpass';
  openingLpE.frequency.value = 3600;
  openingFx.connect(openingNotchE);
  openingNotchE.connect(openingLpE);
  openingLpE.connect(effects);

  const bus = (v, w, to = music) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(to);
    if (w) {
      const s = c.createGain();
      s.gain.value = w;
      g.connect(s);
      s.connect(to === music || to === openingMusic || to === amb ? wetM : wetE);
    }
    return g;
  };

  const fx = bus(0.92, 0.34, effects);
  const L = {
    market: bus(0, 0.36, music),
    deep: bus(0, 0.62, music),
    city: bus(0, 0.28, music),
    sea: bus(0, 0.14, amb),
    threat: bus(0, 0.4, music),
    theme: bus(0, 0.54, music),
  };

  // Safe stereo panning helper.
  const side = (to, p) => {
    const clamped = Math.max(-0.95, Math.min(0.95, p));
    if (typeof c.createStereoPanner === 'function') {
      const s = c.createStereoPanner();
      s.pan.value = clamped;
      s.connect(to);
      return s;
    }
    return to;
  };

  const env = (g, t, a, p, d) => {
    const att = Math.max(0.0005, a);
    const dec = Math.max(0.005, d);
    const peak = Math.max(0.0002, p);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
  };

  const tone = (to, t, f, o = {}) => {
    const {
      type = 'sine',
      a = 0.005,
      d = 0.4,
      v = 0.2,
      cut,
      q = 1,
      slide,
      vib,
      vibRate = 5.1,
      vibDepth = 0.0055,
      vibDelay = 0.45,
    } = o;
    const freq = Math.max(18, f);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, slide), t + Math.max(0.005, a + d));
    }
    if (vib) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = vibRate;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(freq * vibDepth, t + a + vibDelay);
      l.connect(lg);
      lg.connect(osc.frequency);
      l.start(t);
      l.stop(t + a + d + 0.08);
    }
    env(g, t, a, v, d);
    if (cut) {
      const b = c.createBiquadFilter();
      b.type = 'lowpass';
      b.Q.value = q;
      const c0 = Math.max(60, cut * 0.48);
      const c1 = Math.max(80, cut);
      const c2 = Math.max(60, cut * 0.42);
      b.frequency.setValueAtTime(c0, t);
      b.frequency.linearRampToValueAtTime(c1, t + a);
      b.frequency.linearRampToValueAtTime(c2, t + a + d);
      osc.connect(b);
      b.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(to);
    osc.start(t);
    osc.stop(t + a + d + 0.08);
    return osc;
  };

  const noise = (to, t, o = {}) => {
    const {
      a = 0.002,
      d = 0.1,
      v = 0.25,
      type = 'bandpass',
      f = 1500,
      to: f2,
      q = 1,
      soft = false,
      offset,
    } = o;
    const src = c.createBufferSource();
    const b = c.createBiquadFilter();
    const g = c.createGain();
    src.buffer = soft ? pink : nb;
    src.loop = true;
    b.type = type;
    b.Q.value = q;
    const fStart = Math.max(30, f);
    b.frequency.setValueAtTime(fStart, t);
    if (f2) {
      b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + Math.max(0.005, a + d));
    }
    env(g, t, a, v, d);
    src.connect(b);
    b.connect(g);
    g.connect(to);
    const dur = src.buffer.duration;
    const startOff = offset !== undefined ? offset % dur : Math.random() * (dur * 0.65);
    src.start(t, startOff);
    src.stop(t + a + d + 0.08);
    return src;
  };

  // Karplus-Strong plucked wooden lute/oud buffer cache for crisp, woody plucks.
  const ksCache = new Map();
  function getPluckBuffer(f, bright = 0.5, seconds = 2.4) {
    const fq = Math.round(Math.max(55, Math.min(1800, f)) * 2) / 2;
    const bq = Math.round(Math.max(0.1, Math.min(1, bright)) * 4) / 4;
    const dq = Math.round(Math.max(0.6, Math.min(3.5, seconds)) * 2) / 2;
    const key = `${fq}|${bq}|${dq}`;
    if (ksCache.has(key)) return ksCache.get(key);
    if (ksCache.size > 140) ksCache.clear();

    const sr = c.sampleRate;
    const len = (sr * dq) | 0;
    const buf = c.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const period = Math.max(4, Math.round(sr / fq));
    const rand = mulberry32((fq * 100 + bq * 997) | 0);
    // Initial excitation: filtered pick burst for warm wooden tone.
    const line = new Float32Array(period);
    let lp = 0;
    const pickLp = 0.25 + bq * 0.55;
    for (let i = 0; i < period; i++) {
      const w = rand() * 2 - 1;
      lp += pickLp * (w - lp);
      line[i] = lp;
    }
    const decay = Math.min(0.9982, 0.9915 + 0.0055 * (1 - fq / 2400) + bq * 0.0012);
    let idx = 0;
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const cur = line[idx];
      d[i] = cur;
      const next = (cur + prev) * 0.5 * decay;
      prev = cur;
      line[idx] = next;
      idx++;
      if (idx >= period) idx = 0;
    }
    // Gentle body normalization.
    let peak = 0;
    for (let i = 0; i < len; i++) {
      const av = Math.abs(d[i]);
      if (av > peak) peak = av;
    }
    if (peak > 0.001) {
      const s = 0.85 / peak;
      for (let i = 0; i < len; i++) d[i] *= s;
    }
    ksCache.set(key, buf);
    return buf;
  }

  function plucked(to, t, f, v = 0.16, d = 0.7, bright = 0.5) {
    const dur = Math.max(0.18, d);
    const buf = getPluckBuffer(f, bright, Math.min(3.2, dur + 0.5));
    const src = c.createBufferSource();
    src.buffer = buf;

    const body = c.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = Math.min(520, Math.max(180, f * 1.1));
    body.Q.value = 1.1;
    body.gain.value = 3.5;

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5200, f * (5 + bright * 6)), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 2.2), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, v), t + 0.004);
    g.gain.setValueAtTime(Math.max(0.0002, v), t + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);

    src.connect(body);
    body.connect(lp);
    lp.connect(g);
    g.connect(to);
    src.start(t);
    src.stop(t + dur + 0.22);
    // Tiny wood pick touch.
    noise(to, t, { f: Math.min(4800, f * 4.5), q: 2.2, d: 0.018, v: v * 0.16 });
  }

  function bowed(to, t, f, v, d, opts = {}) {
    const {
      attack = Math.min(0.85, d * 0.32),
      bodyLow = 195,
      bodyHigh = 475,
      cutMax = Math.min(1250, f * 5.8),
      sub = true,
      rosin = 0.045,
      vibRate = 5.0,
      detunes = [-5, 3.5],
      slide,
    } = opts;
    const sum = c.createGain();
    sum.gain.setValueAtTime(0.0001, t);
    sum.gain.linearRampToValueAtTime(Math.max(0.0002, v), t + Math.max(0.02, attack));
    sum.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, d + attack * 0.35));

    const b1 = c.createBiquadFilter();
    b1.type = 'peaking';
    b1.frequency.value = bodyLow;
    b1.Q.value = 1.6;
    b1.gain.value = 3.2;

    const b2 = c.createBiquadFilter();
    b2.type = 'peaking';
    b2.frequency.value = bodyHigh;
    b2.Q.value = 1.8;
    b2.gain.value = 2.0;

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(Math.max(120, cutMax * 0.5), t);
    lp.frequency.linearRampToValueAtTime(Math.max(160, cutMax), t + attack);
    lp.frequency.linearRampToValueAtTime(Math.max(120, cutMax * 0.55), t + d + attack * 0.3);

    sum.connect(b1);
    b1.connect(b2);
    b2.connect(lp);
    lp.connect(to);

    for (const cents of detunes) {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      const f0 = f * Math.pow(2, cents / 1200);
      osc.frequency.setValueAtTime(f0, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide * Math.pow(2, cents / 1200)), t + d);

      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = vibRate + cents * 0.03;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f0 * 0.005, t + attack + 0.55);
      lfo.connect(lg);
      lg.connect(osc.frequency);

      const og = c.createGain();
      og.gain.value = 0.42;
      osc.connect(og);
      og.connect(sum);
      osc.start(t);
      lfo.start(t);
      const stopAt = t + d + attack * 0.45 + 0.08;
      osc.stop(stopAt);
      lfo.stop(stopAt);
    }
    if (sub) {
      const s = c.createOscillator();
      s.type = 'triangle';
      s.frequency.setValueAtTime(f * 0.5, t);
      if (slide) s.frequency.exponentialRampToValueAtTime(Math.max(18, slide * 0.5), t + d);
      const sg = c.createGain();
      sg.gain.value = 0.32;
      s.connect(sg);
      sg.connect(sum);
      s.start(t);
      s.stop(t + d + attack * 0.45 + 0.08);
    }
    if (rosin > 0) {
      noise(sum, t, { soft: true, f: Math.min(2800, f * 3.8), q: 1.4, a: attack, d: d * 0.9, v: rosin });
    }
  }

  const cello = (to, t, f, v = 0.22, d = 2.4, opts = {}) =>
    bowed(to, t, f, v, d, { bodyLow: 185, bodyHigh: 455, cutMax: Math.min(1080, f * 5.2), vibRate: 4.9, ...opts });

  const viola = (to, t, f, v = 0.16, d = 1.9, opts = {}) =>
    bowed(to, t, f, v, d, { bodyLow: 290, bodyHigh: 690, cutMax: Math.min(1850, f * 4.8), sub: false, vibRate: 5.4, rosin: 0.055, ...opts });

  function horn(to, t, f, v = 0.2, d = 1.1) {
    const a = Math.min(0.18, d * 0.28);
    for (const x of [-6.5, 5.5]) {
      tone(to, t, f * Math.pow(2, x / 1200), {
        type: 'sawtooth',
        a,
        d,
        v: v * 0.44,
        cut: Math.min(2200, f * 4.8),
        q: 1.7,
      });
    }
    tone(to, t, f, { type: 'triangle', a: a * 0.8, d: d * 0.95, v: v * 0.28 });
    noise(to, t, { f: Math.min(1200, f * 2.2), q: 1.8, a: 0.02, d: 0.09, v: v * 0.22 });
  }

  function bell(to, t, f, v = 0.11, d = 2.2) {
    const partials = [
      [1, 1.0, 1.0],
      [2.003, 0.44, 0.72],
      [2.756, 0.3, 0.52],
      [4.07, 0.16, 0.38],
      [5.404, 0.1, 0.28],
    ];
    for (const [m, k, dk] of partials) {
      tone(to, t, f * m, { type: 'sine', a: 0.002, d: d * dk, v: v * k });
    }
  }

  function gemChime(to, t, f, v = 0.11, d = 1.8) {
    const partials = [
      [1, 1.0, 1.0],
      [2.001, 0.38, 0.78],
      [3.004, 0.2, 0.55],
      [4.18, 0.1, 0.35],
      [5.95, 0.06, 0.24],
    ];
    for (const [m, k, dk] of partials) {
      tone(to, t, f * m, { type: 'sine', a: 0.0015, d: d * dk, v: v * k });
    }
    noise(to, t, { type: 'highpass', f: 3800, a: 0.001, d: 0.016, v: v * 0.25 });
  }

  function wood(to, t, f = 880, v = 0.26, d = 0.085) {
    noise(to, t, { f, q: 4.5, a: 0.001, d: d * 0.75, v: v * 1.6 });
    tone(to, t, f * 0.52, { type: 'triangle', a: 0.001, d: d * 1.05, v: v * 0.72 });
    tone(to, t, f * 1.18, { type: 'sine', a: 0.001, d: d * 0.55, v: v * 0.38 });
    if (f < 650) tone(to, t, f * 1.86, { type: 'triangle', a: 0.001, d: d * 0.5, v: v * 0.42 });
  }

  function frameDrum(to, t, f = 78, v = 0.42, d = 0.36) {
    tone(to, t, f * 1.72, { slide: f, a: 0.002, d, v: v * 0.85 });
    tone(to, t, f * 2.45, { type: 'triangle', slide: f * 1.9, a: 0.002, d: d * 0.42, v: v * 0.28 });
    noise(to, t, { f: Math.min(900, f * 5.2), q: 1.4, a: 0.001, d: 0.048, v: v * 0.42 });
  }

  function deepDrum(to, t, f = 54, v = 0.52, d = 0.65) {
    tone(to, t, f * 1.9, { slide: f * 0.78, a: 0.003, d, v: v * 0.92 });
    tone(to, t, f * 0.95, { slide: f * 0.62, a: 0.008, d: d * 1.25, v: v * 0.52 });
    noise(to, t, { type: 'lowpass', f: 340, a: 0.002, d: 0.14, v: v * 0.55 });
  }

  function bone(to, t, v = 0.28, pitch = 1) {
    noise(to, t, { type: 'highpass', f: 3200 * pitch, a: 0.0006, d: 0.014, v: v * 0.9 });
    for (const [h, k, d] of [[1860, 0.75, 0.042], [3090, 0.55, 0.029], [4680, 0.32, 0.019]]) {
      tone(to, t, h * pitch, { a: 0.0006, d, v: v * k });
    }
    noise(to, t, { type: 'lowpass', f: 620, a: 0.0015, d: 0.045, v: v * 1.1 });
    tone(to, t, 235 * pitch, { a: 0.0015, d: 0.075, v: v * 0.36 });
  }

  function stoneScrape(to, t, f1 = 220, f2 = 640, v = 0.25, d = 0.8) {
    noise(to, t, { soft: true, f: f1, to: f2, q: 2.4, a: Math.min(0.18, d * 0.2), d, v: v * 1.35 });
    noise(to, t, { f: f1 * 2.1, to: f2 * 1.8, q: 4.5, a: Math.min(0.2, d * 0.22), d: d * 0.9, v: v * 0.45 });
  }

  function breath(to, t, f1 = 240, f2 = 520, v = 0.16, d = 1.6, q = 2.6) {
    noise(to, t, { soft: true, f: f1, to: f2, q, a: d * 0.32, d: d * 0.68, v });
  }

  const volume = (m, e) => {
    const t = c.currentTime;
    const mClamped = Math.max(0, m);
    const eClamped = Math.max(0, e);
    amb.gain.setTargetAtTime(mClamped * 0.85, t, 0.05);
    music.gain.setTargetAtTime(mClamped, t, 0.05);
    openingMusic.gain.setTargetAtTime(mClamped, t, 0.05);
    wetM.gain.setTargetAtTime(mClamped, t, 0.05);
    effects.gain.setTargetAtTime(eClamped, t, 0.05);
    openingFx.gain.setTargetAtTime(eClamped, t, 0.05);
    wetE.gain.setTargetAtTime(eClamped, t, 0.05);
  };

  const duck = (level, ms) => {
    const t = c.currentTime;
    const g = hold.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(Math.max(0, Math.min(1, level)), t, 0.09);
    g.setTargetAtTime(1, t + Math.max(0.05, ms / 1000), 0.55);
  };

  return {
    c,
    isOffline,
    out,
    limiter,
    comp,
    wetM,
    wetE,
    music,
    effects,
    hold,
    amb,
    fx,
    openingMusic,
    openingFx,
    L,
    side,
    env,
    tone,
    noise,
    plucked,
    pluck: plucked, // backwards-compatible alias
    cello,
    viola,
    horn,
    brass: horn, // backwards-compatible alias
    bell,
    gemChime,
    wood,
    frameDrum,
    deepDrum,
    drum: frameDrum, // backwards-compatible alias
    bone,
    stoneScrape,
    breath,
    note,
    volume,
    duck,
    nb,
    pink,
  };
}
