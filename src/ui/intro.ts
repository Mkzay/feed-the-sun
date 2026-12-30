import type { Stage } from '../stage/stage.ts';
import { FILM_LENGTH, FILM_LINES, FILM_SHOTS } from '../content/film.ts';
import { filmSound, music, recording } from '../audio/audio.ts';
import { settings } from '../platform/settings.ts';
import { h, wait } from './dom.ts';
import { openLayer, promptBar } from './shell.ts';
/**
 * The opening film. It plays once by itself, and again whenever it is asked for. Made with tools/film/cut.py.
 * The picture is silent. The voice and the music go through the game's own sound, because phones block a player that doesn't start on a press,
 * and because each has its own volume in the settings. The film is fetched whole first: the site can't send it in pieces, and iPhones won't play it otherwise.
 */
const KEY = 'godmarket.intro.4'; // a new number shows the opening again to people who only saw an older one
export const introSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
export const markIntroSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* play it again next time */ } };

type Shot = keyof typeof FILM_SHOTS;
/** Held upright, only a slice of the film fits. For each shot: where that slice begins and ends, and for the rings how much of the width must stay in view. */
const TALL: Record<Shot, [from: number, to: number, show?: [number, number]]> = {
  '1a': [.3, .6], '1b': [.36, .42], '2a': [.2, .4], '2b': [.36, .72], '3a': [.34, .59], '3b': [.86, .82], '4a': [.18, .5], '4b': [.5, .5, [.42, .74]], '5a': [.26, .5], '5b': [.5, .5], '6a': [.5, .5], '6b': [.7, .42],
  '7a': [.2, .5], '7b': [.6, .67], '8a': [.5, .5], '8b': [.5, .5, [.8, .5]], '9a': [.62, .55], '9b': [.5, .5], '10a': [.8, .84], '10b': [.5, .5], '10c': [.5, .5, [.62, .66]],
};
const CUTS = (Object.entries(FILM_SHOTS) as [Shot, number][]).map(([id, at], i, all) => ({ id, at, end: all[i + 1]?.[1] ?? FILM_LENGTH }));
const cutAt = (t: number) => CUTS.find(c => t < c.end) ?? CUTS[CUTS.length - 1];
const file = (name: string) => `${import.meta.env.BASE_URL}film/${name}`;

let fetched: Promise<Blob | null> | null = null, part = 0;
/** Phones get a lighter file. On a screen that small it looks the same. */
const small = () => Math.min(innerWidth, innerHeight) < 600 && matchMedia('(pointer: coarse)').matches;
/** Begins to fetch the film, so that it is there when it's needed. `part` is how much of it has come, from 0 to 1. */
export const loadFilm = () => fetched ??= (async () => {
  try {
    const r = await fetch(file(small() ? 'opening-phone.mp4' : 'opening.mp4')); if (!r.ok || !r.body) throw r.status; const all = Number(r.headers.get('content-length')) || 0, bits: BlobPart[] = [], reader = r.body.getReader(); let n = 0; part = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; bits.push(value); n += value.length; if (all) part = Math.min(1, n / all); } return new Blob(bits, { type: 'video/mp4' });
  } catch { fetched = null; return null; }
})();

/** Lays the film over the screen: filled to the edges on wide screens, a slice that follows the picture on upright ones. */
function frame(film: HTMLVideoElement, t: number) {
  const W = innerWidth, H = innerHeight, wide = 16 / 9; let high: number, x = .5;
  if (W / H >= 1.25) high = Math.max(H, Math.min(W / wide, H / .84)); // very wide screens lose a little at the top and bottom, and never more
  else {
    const c = cutAt(t), [from, to, show] = TALL[c.id], p = Math.min(1, Math.max(0, (t - c.at) / (c.end - c.at))), q = p * p * (3 - 2 * p); x = from + (to - from) * q;
    high = show ? Math.min(H, W / wide / (show[0] + (show[1] - show[0]) * q)) : H;
  }
  const w = high * wide, left = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, W / 2 - x * w));
  film.style.cssText = `width:${w.toFixed(1)}px;height:${high.toFixed(1)}px;transform:translate3d(${left.toFixed(1)}px,${((H - high) * .44).toFixed(1)}px,0)${high < H - 1 ? ';mask-image:linear-gradient(transparent, #000 9%, #000 91%, transparent)' : ''}`;
}

/** `shared` is the big screen of a shared game: nothing here skips it, because the players do that on their phones. It hands over the way to stop it early. */
export async function playIntro(stage: Stage, shared?: (stop: () => void) => void) {
  let done = false, over: () => void = () => {}, jump: (to: number) => void = () => {}; const ended = new Promise<void>(r => { over = () => { done = true; r(); }; });
  const film = h('video', { class: 'film', muted: true, playsinline: true, 'aria-hidden': 'true' }) as HTMLVideoElement; film.muted = true; film.playsInline = true; film.disablePictureInPicture = true;
  const words = h('p', { class: 'film-words', 'aria-live': 'polite' }), waiting = h('p', { class: 'film-wait' }, 'Lighting the sun'), next = () => jump(1);
  const l = openLayer('intro', [film, h('i', { class: 'shade' }), words, waiting, promptBar(shared ? [] : [{ key: 'ok', label: 'Next', run: next }, { key: 'back', label: 'Skip', run: over }])], shared ? { ok: () => {}, back: () => {}, menu: () => {} } : { ok: next, back: over, menu: over });
  shared?.(over); if (!shared) l.el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('.prompt')) next(); });
  music({}); const later = setTimeout(() => waiting.classList.add('on'), 700), told = setInterval(() => { if (part > 0 && part < 1) waiting.textContent = `Lighting the sun: ${Math.round(part * 100)}%`; }, 300);
  /* On a very slow connection the voice and the words tell it without the picture, instead of keeping anyone waiting for a minute. */
  const got = Promise.all([Promise.race([loadFilm(), wait(45000).then(() => null)]), recording(file('voice.mp3')), recording(file('music.mp3'))]), all = await Promise.race([got, ended]); clearTimeout(later); clearInterval(told); let address = '';
  if (all && !done) {
    const [picture, voice, score] = all; let ready = false;
    if (picture) { address = URL.createObjectURL(picture); film.src = address; ready = await Promise.race([new Promise<boolean>(r => { film.oncanplay = () => r(true); film.onerror = () => r(false); film.load(); }), wait(9000).then(() => false), ended.then(() => false)]); }
    waiting.remove(); stage.rest = true; if (ready) film.classList.add('on');
    /* One clock for all of it: the sound's own when there is sound, so the words, the picture and the voice can't drift apart. */
    let track = done ? null : filmSound(voice, score, 0), from = performance.now(), shown = -1, asleep = 0; const still = !settings.motion;
    const now = () => track ? track.at() : (asleep || performance.now()) / 1000 - from / 1000;
    const place = (t: number) => { if (!ready) return; film.currentTime = Math.min(t, FILM_LENGTH - .1); };
    /** With movement off, the film is a row of still pictures: the middle of each shot. */
    const hold = (t: number) => { const c = cutAt(t), at = c.id === '10c' ? FILM_LENGTH - 2 : (c.at + c.end) / 2; if (Math.abs(film.currentTime - at) > .05 && !film.seeking) place(at); return at; };
    const go = (t: number) => { track?.stop(); track = filmSound(voice, score, t); from = performance.now() - t * 1000; place(t); if (ready && !still) void film.play().catch(() => {}); };
    jump = () => { const t = now(), to = FILM_LINES.find(x => x.at > t + .4)?.at; if (to === undefined) over(); else go(Math.max(0, to - .25)); };
    const away = () => { if (document.hidden) { asleep = performance.now(); film.pause(); } else { if (asleep) from += performance.now() - asleep; asleep = 0; if (!still) void film.play().catch(() => {}); } }; document.addEventListener('visibilitychange', away);
    if (!done && ready && !still) void film.play().catch(() => {});
    let checked = 0; const tick = () => {
      if (done) return; const t = now(); if (t >= FILM_LENGTH - .04) return over(); requestAnimationFrame(tick);
      if (ready) { frame(film, still ? hold(t) : film.currentTime); if (!still && !film.seeking && performance.now() - checked > 400) { checked = performance.now(); const off = film.currentTime - t; if (Math.abs(off) > .7) place(t); else film.playbackRate = off > .06 ? .94 : off < -.06 ? 1.06 : 1; if (film.paused && !asleep) void film.play().catch(() => {}); } }
      const i = FILM_LINES.findIndex(x => t >= x.at - .1 && t < x.at + x.long + .4); if (i !== shown) { shown = i; if (i >= 0) words.textContent = FILM_LINES[i].text; words.classList.toggle('show', i >= 0); }
    };
    tick(); await ended; track?.stop(); document.removeEventListener('visibilitychange', away);
  }
  words.classList.remove('show'); markIntroSeen(); fetched = null; stage.rest = false; await l.close(); film.removeAttribute('src'); film.load(); if (address) URL.revokeObjectURL(address);
}
