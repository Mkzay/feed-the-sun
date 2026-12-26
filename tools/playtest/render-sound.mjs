/** Plays the game's sound into files, without speakers, so it can be measured: node tools/playtest/render-sound.mjs <folder> music|effects [names…]. Then: python tools/playtest/loudness.py <folder> */
import { writeFileSync } from 'node:fs'; import { open } from './browser.mjs';
const [dir, kind, ...only] = process.argv.slice(2); const { browser, page } = await open('laptop');
const MOODS = { menu: { city: .35, sea: .2, theme: .6 }, bargain: { market: .75, city: .25 }, terrace1: { market: .1, deep: .57, sea: .163, depth: 1 }, terrace2: { deep: .69, sea: .206, depth: 2 }, terrace3: { deep: .81, sea: .25, depth: 3 }, late: { market: .1, deep: .57, sea: .66, threat: .25, depth: 1 }, fight: { deep: .69, sea: .3, threat: .5, depth: 2 }, choose: { city: .45, deep: .22, sea: .12, depth: 1 } };
const names = await page.evaluate(async () => { const m = await import('/src/audio/synth.js'); return m.makeAudio(new OfflineAudioContext(2, 100, 24000)).names; });
const jobs = kind === 'music' ? Object.entries(MOODS).map(([name, scene]) => ({ name: 'music-' + name, sec: 16, scene })) : names.map(name => ({ name: 'fx-' + name, sec: 5, play: name }));
for (const o of jobs) { if (only.length && !only.some(n => o.name.endsWith('-' + n))) continue;
  const b = await page.evaluate(async o => { const m = await import('/src/audio/synth.js'), sr = 24000, c = new OfflineAudioContext(2, o.sec * sr, sr); c.offline = true; const s = m.makeAudio(c); s.volume(.686, .896);
    if (o.scene) { for (const k in s.L) s.L[k].gain.value = o.scene[k] || 0; s.scene(o.scene); for (let t = .512; t < o.sec - 1; t += .512) c.suspend(t).then(() => { s.schedule(c.currentTime + .02, c.currentTime + .6); c.resume(); }); s.schedule(.02, .6); } else s.play(o.play, .2);
    const r = await c.startRendering(), L = r.getChannelData(0), R = r.getChannelData(1), x = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { x[2 * i] = L[i]; x[2 * i + 1] = R[i]; } const u = new Uint8Array(x.buffer); let q = ''; for (let i = 0; i < u.length; i += 32766) q += btoa(String.fromCharCode(...u.subarray(i, i + 32766))); return q; }, o);
  writeFileSync(`${dir}/${o.name}.f32`, Buffer.from(b, 'base64')); }
await browser.close();
