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
/** Background soundscape for one scene of the opening (0..9), or null to fade it out. */
export const openingScene = (index: number | null) => { synth?.opening?.(index); };
/** A recording, ready to play, or null if it can't be had. It goes through the game's own sound, because phones block separate players that don't start on a press. */
export const recording = (url: string): Promise<AudioBuffer | null> => { const c = ctx; return c ? fetch(url).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).catch(() => null) : Promise.resolve(null); };
/** Plays a recording and gives back a way to stop it, or null if there is no sound now. `ended` is only called when it is heard to the end. It waits with the rest of the sound while the player is in another app. */
export function say(what: AudioBuffer, ended: () => void): (() => void) | null {
  if (!ctx || ctx.state !== 'running') return null;
  const from = ctx.createBufferSource(), level = ctx.createGain(), at = ctx; from.buffer = what; level.gain.value = Math.min(1, settings.effects * 1.15); from.connect(level).connect(ctx.destination); from.onended = ended; from.start();
  return () => { from.onended = null; level.gain.setTargetAtTime(0, at.currentTime, .03); from.stop(at.currentTime + .2); };
}
