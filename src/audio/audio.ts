import { makeAudio, type Mix, type Synth } from './synth.js';
import { onSettings, settings } from '../platform/settings.ts';
let synth: Synth | null = null, ctx: AudioContext | null = null, mix: Mix = {};
/** Browsers only allow sound after the player has pressed something. */
export function wakeAudio() {
  if (!ctx) { try { ctx = new AudioContext(); } catch { return; } synth = makeAudio(ctx); onSettings(() => synth!.volume(settings.music ** 2 * 1.4, settings.effects ** 2 * 1.4)); synth.scene(mix); setInterval(() => { if (ctx!.state === 'running') synth!.schedule(ctx!.currentTime + .02, ctx!.currentTime + .6); }, 200); }
  if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
}
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()); });
/* Phones stop the sound for a call or another app, and only a new press may start it again. */
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (ctx && ctx.state !== 'running') wakeAudio(); });
export const sound = (name: string, delay = 0, stretch = 1) => synth?.play(name, delay, stretch);
/** A moment of near silence in the music. */
export const hold = (level: number, ms: number) => synth?.duck(level, ms);
export const music = (m: Mix) => { mix = m; synth?.scene(m); };
/** A recording, ready to play, or null if it can't be had. It goes through the game's own sound, because phones block separate players that don't start on a press. */
export const recording = (url: string): Promise<AudioBuffer | null> => { const c = ctx; return c ? fetch(url).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).catch(() => null) : Promise.resolve(null); };
/** The sound of the opening film: the voice and the music, started together `from` so many seconds into it. `at` says where the sound is now, and stands still while the player is in another app. Null if there is no sound now. */
export function filmSound(voice: AudioBuffer | null, score: AudioBuffer | null, from: number): { at(): number; stop(): void } | null {
  if (!ctx || ctx.state !== 'running' || !(voice || score)) return null; const c = ctx, out = c.createGain(), start = c.currentTime + .06; out.connect(c.destination);
  /* at the settings the game begins with, the two are as loud as in the film the maker approved */
  const parts = ([[voice, settings.effects / .8], [score, settings.music / .7]] as const).flatMap(([what, loud]) => { if (!what || from >= what.duration) return []; const s = c.createBufferSource(), g = c.createGain(); s.buffer = what; g.gain.value = Math.min(1.15, loud) * .95; s.connect(g).connect(out); s.start(start, from); return [s]; });
  out.gain.setValueAtTime(from ? 0 : 1, start); out.gain.linearRampToValueAtTime(1, start + .12);
  return { at: () => Math.max(from, from + c.currentTime - start), stop() { out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, .06); for (const s of parts) s.stop(c.currentTime + .4); } };
}
