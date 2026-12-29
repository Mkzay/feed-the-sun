import type { Cam, Look, Stage } from '../stage/stage.ts';
import { INTRO } from '../content/board-text.ts';
import { hold, music, openingScene, recording, say, sound } from '../audio/audio.ts';
import { dropOpening, loadOpening } from './art.ts';
import { h, wait } from './dom.ts';
import { openLayer, promptBar } from './shell.ts';
/** The opening: moving pictures, with the narrator's lines over them. It plays once by itself, and again whenever it is asked for. */
const KEY = 'godmarket.intro.3'; // a new number shows the opening again to people who only saw an older one
/** The narrator: public/voice has one recording for each line in INTRO (intro-1.mp3 to intro-10.mp3). A line without one stays long enough to read. */
const spoken = (i: number) => `${import.meta.env.BASE_URL}voice/intro-${i + 1}.mp3`;
export const introSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
export const markIntroSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* play it again next time */ } };
type At = [x: number, y: number, zoom: number];
interface Shot {
  art: string; from: At; to: At; look?: Partial<Look>;
  /** The same move for a screen held upright, where only a slice of the picture fits. A zoom below 1 shows more of it. */
  tall: [At, At];
  /** `stay` keeps the last picture, `smash` cuts to a new one with a jolt. Everything else melts through ink. */
  join?: 'stay' | 'smash'; cue?: string; flare?: number; sun?: [after: number, level: number];
  /** On the rings from above: the light moves to these distances, after so many seconds of the narrator's line. */
  light?: [after: number, reach: number][];
}
/** How far the light reaches: only the city, then to the wall of Ring 1, Ring 2 and Ring 4. Measured on the picture. */
const CITY = .08, RING_1 = .118, RING_2 = .18, RING_4 = .293;
const SHOTS: Shot[] = [
  { art: 'opening-01-bread', from: [.5, .32, 1.5], to: [.44, .5, 1.08], tall: [[.5, .4, 1.25], [.4, .5, 1]], flare: 3.4, cue: 'dark' },
  { art: 'opening-02-walls', from: [.5, .2, 1.6], to: [.5, .5, 1.04], tall: [[.24, .5, 1], [.6, .5, .9]], cue: 'open' },
  { art: 'opening-03-war', from: [.5, .5, 1.04], to: [.64, .46, 1.3], tall: [[.6, .5, .9], [.66, .5, 1.05]], join: 'smash', cue: 'swept' },
  { art: 'opening-04-edge', from: [.3, .46, 1.5], to: [.58, .42, 1.3], tall: [[.26, .5, 1], [.61, .46, 1.08]], look: { embers: 0, warm: .8 } },
  { art: 'city', from: [.5, .5, 1.05], to: [.72, .3, 1.35], tall: [[.74, .5, 1], [.74, .36, 1.2]], look: { sun: .15 }, sun: [1.2, 1] },
  { art: 'opening-06-rings', from: [.503, .5, 2.4], to: [.503, .5, 1.05], tall: [[.503, .5, 1.3], [.503, .5, .46]], look: { light: CITY, embers: 0, silt: .1, warm: .35 }, light: [[1.7, RING_1], [2.6, RING_2], [3.5, RING_4]] },
  { art: 'opening-06-rings', from: [.503, .5, 1.05], to: [.503, .49, 1.5], tall: [[.503, .5, .46], [.503, .5, .8]], join: 'stay', light: [[2.4, RING_2], [4.9, RING_1], [7.2, CITY]] },
  { art: 'opening-08-gate', from: [.5, .5, 1.02], to: [.5, .71, 1.75], tall: [[.5, .5, .9], [.5, .62, 1.35]], cue: 'open' },
  { art: 'map-0', from: [.35, .3, 2.3], to: [.66, .3, 2.3], tall: [[.35, .24, 2.1], [.66, .24, 2.1]], look: { embers: .5 } },
  { art: 'opening-10-home', from: [.36, .62, 1.5], to: [.65, .66, 1.55], tall: [[.36, .5, 1.05], [.67, .54, 1.2]], look: { embers: .1 } },
];
/** Long enough to read a line twice, without hurrying. */
const reading = (line: string) => 2000 + line.length * 52;
let forget: ReturnType<typeof setTimeout>;
/** `shared` is the big screen of a shared game: nothing here skips it, because the players do that on their phones. It hands over the way to stop it early. */
export async function playIntro(stage: Stage, shared?: (stop: () => void) => void) {
  clearTimeout(forget);
  let next: () => void = () => {}, done = false, hush: (() => void) | null = null; const files = INTRO.map((_, i) => recording(spoken(i)));
  const words = h('p', { class: 'story', 'aria-live': 'polite' }), step = () => { stage.hurry(); next(); }, end = () => { done = true; hush?.(); openingScene(null); stage.hurry(); next(); };
  const l = openLayer('prologue intro', [h('i', { class: 'bar top' }), h('i', { class: 'bar low' }), words, promptBar(shared ? [] : [{ key: 'ok', label: 'Next', run: step }, { key: 'back', label: 'Skip', run: end }])], shared ? { ok: () => {}, back: () => {}, menu: () => {} } : { ok: step, back: end, menu: end }); shared?.(end); if (!shared) l.el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('.prompt')) step(); });
  await loadOpening(stage); music({ deep: .22, sea: .14, depth: 2 }); stage.setLamps([]);
  const cam = ([x, y, zoom]: At): Cam => ({ x, y, zoom: zoom < 1 ? Math.min(1, zoom * stage.span / .26) : zoom });
  for (const [i, s] of SHOTS.entries()) {
    if (done) break; words.classList.remove('show'); const timers: ReturnType<typeof setTimeout>[] = [], [from, to] = (stage.upright ? s.tall : [s.from, s.to]).map(cam);
    openingScene(i);
    if (i === 0) music({ deep: .2, sea: .12, depth: 1 }); if (i === 2) music({ deep: .28, sea: .18, threat: .06, depth: 2 }); if (i === 3) music({ deep: .24, sea: .16, depth: 2 }); if (i === 4) music({ city: .32, deep: .12, sea: .08 }); if (i === 5) music({ city: .38, theme: .18, deep: .08, sea: .06 }); if (i === 6) music({ deep: .26, sea: .18, depth: 3 }); if (i === 7) music({ deep: .22, sea: .16, depth: 1 }); if (i === 8) music({ market: .18, city: .22, sea: .08 }); if (i === 9) music({ deep: .2, theme: .24, depth: 1 });
    if (s.join) { await wait(s.join === 'smash' ? 120 : 350); if (done) break; if (s.join === 'smash') { stage.swap(s.art); stage.shakeBy(1.3); } }
    else await stage.travel({ art: s.art, dark: .1, warm: 1, silt: .25, embers: .25, sea: 0, ...s.look }, 'cut', { cam: from, mid: () => { if (s.flare) stage.flare(s.flare); } });
    const file = await Promise.race([files[i], wait(1500).then(() => null)]); if (done) break; const after = i === INTRO.length - 1 ? 1700 : 550; let heard: () => void = () => {}; const line = INTRO[i], said = new Promise<void>(r => { heard = r; });
    hush = file && say(file, () => timers.push(setTimeout(heard, after))); const ms = hush ? file!.duration * 1000 + after : reading(line), pace = hush ? 1 : .68; if (!hush) timers.push(setTimeout(heard, ms)); if (s.cue) sound(s.cue); words.textContent = line; words.classList.add('show'); hold(.28, ms);
    void stage.fly(to, ms + 1200); if (s.sun) { const [at, level] = s.sun; timers.push(setTimeout(() => { stage.look_({ sun: level }); sound('ignite'); }, at * 1000 * pace)); } for (const [at, reach] of s.light ?? []) timers.push(setTimeout(() => { stage.look_({ light: reach }); if (s.join) sound('dark'); }, at * 1000 * pace));
    await Promise.race([said, new Promise<void>(r => { next = r; })]); timers.forEach(clearTimeout); hush?.(); hush = null; stage.settle();
  }
  openingScene(null); markIntroSeen(); hold(1, 1); await l.close(); forget = setTimeout(() => dropOpening(stage), 1500);
}
