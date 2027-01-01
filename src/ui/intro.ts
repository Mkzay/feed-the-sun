import type { Stage } from '../stage/stage.ts';
import { ENDING_LENGTH, ENDING_LINES, ENDING_SHOTS, WINDOWS_LIT } from '../content/ending.ts';
import { LAMPS_LIT, MORNING_LENGTH, MORNING_LINES, MORNING_SHOTS } from '../content/ending-2.ts';
import { ARCHIVE_LAMPS_LIT, ARCHIVE_LENGTH, ARCHIVE_LINES, ARCHIVE_SHOTS } from '../content/ending-3.ts';
import { FILM_LENGTH, FILM_LINES, FILM_SHOTS } from '../content/film.ts';
import { filmSound, music, recording } from '../audio/audio.ts';
import { settings } from '../platform/settings.ts';
import { h, wait } from './dom.ts';
import { openLayer, promptBar } from './shell.ts';
/**
 * The game's films. The opening plays once by itself, and again whenever it is asked for. The others are the ends of Rings 1 and 2. Made with tools/film/cut.py, ending.py and ending_2.py.
 * The picture is silent. The voice and the music go through the game's own sound, because phones block a player that doesn't start on a press,
 * and because each has its own volume in the settings. The film is fetched whole first: the site can't send it in pieces, and iPhones won't play it otherwise.
 */
const KEY = 'godmarket.intro.4'; // a new number shows the opening again to people who only saw an older one
export const introSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
export const markIntroSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* play it again next time */ } };

/** Held upright, only a slice of a film fits. For each shot: where that slice begins and ends, and how much of the width must stay in view when a slice is not enough. */
type Slice = [from: number, to: number, show?: [number, number]];
interface Film { /** The files begin with this. */ name: string; voice: string; score: string; length: number; lines: { text: string; at: number; long: number }[]; shots: { id: string; at: number; end: number; tall: Slice }[]; /** While it is being fetched. */ wait: string; /** The shot in which names come up, one by one, and when. */ calls?: { shot: string; at: number[] }; /** For a phone beside the big screen. */ above?: string }
const shotsOf = (at: Record<string, number>, tall: Record<string, Slice>, length: number) => Object.entries(at).map(([id, from], i, all) => ({ id, at: from, end: all[i + 1]?.[1] ?? length, tall: tall[id] }));
const OPENING: Film = { name: 'opening', voice: 'voice', score: 'music', length: FILM_LENGTH, lines: FILM_LINES, wait: 'Lighting the sun', shots: shotsOf(FILM_SHOTS, {
  '1a': [.3, .6], '1b': [.36, .42], '2a': [.2, .4], '2b': [.36, .72], '3a': [.34, .59], '3b': [.86, .82], '4a': [.18, .5], '4b': [.5, .5, [.42, .74]], '5a': [.26, .5], '5b': [.5, .5], '6a': [.5, .5], '6b': [.7, .42],
  '7a': [.2, .5], '7b': [.6, .67], '8a': [.5, .5], '8b': [.5, .5, [.8, .5]], '9a': [.62, .55], '9b': [.5, .5], '10a': [.8, .84], '10b': [.5, .5], '10c': [.5, .5, [.62, .66]],
}, FILM_LENGTH) };
const ENDING: Film = { name: 'ending', voice: 'ending-voice', score: 'ending-music', length: ENDING_LENGTH, lines: ENDING_LINES, wait: 'The queue is moving', shots: shotsOf(ENDING_SHOTS, {
  queue: [.44, .44, [.4, .62]], leave: [.44, .36, [.6, .4]], door: [.62, .66], street: [.4, .5, [.42, .98]], gate: [.5, .5, [.34, .72]],
}, ENDING_LENGTH), calls: { shot: 'street', at: WINDOWS_LIT }, above: 'The line at the gate is going home.' };
const MORNING: Film = { name: 'ending-2', voice: 'ending-2-voice', score: 'ending-2-music', length: MORNING_LENGTH, lines: MORNING_LINES, wait: 'It’s nearly morning', shots: shotsOf(MORNING_SHOTS, {
  visit: [.5, .47, [.62, .42]], bell: [.36, .55, [.5, .62]], ward: [.14, .5, [.34, .96]], bridge: [.66, .34, [.5, .72]], nell: [.36, .42, [.62, .66]],
}, MORNING_LENGTH), calls: { shot: 'ward', at: LAMPS_LIT }, above: 'Somebody is ringing the morning bell.' };
const ARCHIVE_END: Film = { name: 'ending-3', voice: 'ending-3-voice', score: 'ending-3-music', length: ARCHIVE_LENGTH, lines: ARCHIVE_LINES, wait: 'Turning the last page', shots: shotsOf(ARCHIVE_SHOTS, {
  drawers: [.5, .48, [.62, .44]], snow: [.44, .54, [.5, .68]], lamps: [.16, .52, [.36, .96]], card: [.5, .5, [.6, .5]], beyond: [.5, .5, [.7, .42]],
}, ARCHIVE_LENGTH), calls: { shot: 'lamps', at: ARCHIVE_LAMPS_LIT }, above: 'A name is written on the last card.' };
const endOf = (ring: 1 | 2 | 3) => ring === 3 ? ARCHIVE_END : ring === 2 ? MORNING : ENDING;
const cutAt = (f: Film, t: number) => f.shots.find(c => t < c.end) ?? f.shots[f.shots.length - 1];
const file = (name: string) => `${import.meta.env.BASE_URL}film/${name}`;

const fetched = new Map<string, Promise<Blob | null>>(); let part = 0;
/** Phones get a lighter file. On a screen that small it looks the same. */
const small = () => Math.min(innerWidth, innerHeight) < 600 && matchMedia('(pointer: coarse)').matches;
/** Begins to fetch the film, so that it is there when it's needed. `part` is how much of it has come, from 0 to 1. */
const load = (f: Film) => { let got = fetched.get(f.name); if (!got) fetched.set(f.name, got = (async () => {
  try {
    const r = await fetch(file(`${f.name}${small() ? '-phone' : ''}.mp4`)); if (!r.ok || !r.body) throw r.status; const all = Number(r.headers.get('content-length')) || 0, bits: BlobPart[] = [], reader = r.body.getReader(); let n = 0; part = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; bits.push(value); n += value.length; if (all) part = Math.min(1, n / all); } return new Blob(bits, { type: 'video/mp4' });
  } catch { fetched.delete(f.name); return null; }
})()); return got; };
export const loadFilm = () => load(OPENING), loadEnding = (ring: 1 | 2 | 3 = 1) => load(endOf(ring));

/** Lays the film over the screen: filled to the edges on wide screens, a slice that follows the picture on upright ones. */
function frame(film: HTMLVideoElement, f: Film, t: number) {
  const W = innerWidth, H = innerHeight, wide = 16 / 9; let high: number, x = .5;
  if (W / H >= 1.25) high = Math.max(H, Math.min(W / wide, H / .84)); // very wide screens lose a little at the top and bottom, and never more
  else {
    const c = cutAt(f, t), [from, to, show] = c.tall, p = Math.min(1, Math.max(0, (t - c.at) / (c.end - c.at))), q = p * p * (3 - 2 * p); x = from + (to - from) * q;
    high = show ? Math.min(H, W / wide / (show[0] + (show[1] - show[0]) * q)) : H;
  }
  const w = high * wide, left = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, W / 2 - x * w));
  film.style.cssText = `width:${w.toFixed(1)}px;height:${high.toFixed(1)}px;transform:translate3d(${left.toFixed(1)}px,${((H - high) * .44).toFixed(1)}px,0)${high < H - 1 ? ';mask-image:linear-gradient(transparent, #000 9%, #000 91%, transparent)' : ''}`;
}

/** `shared` is the big screen of a shared game: nothing here skips it, because the players do that on their phones. It hands over the way to stop it early. */
export const playIntro = async (stage: Stage, shared?: (stop: () => void) => void) => { await play(stage, OPENING, shared); markIntroSeen(); };
/** The end of a ring. `names` are the ones who go home. Each name comes with its own window, or its own lamp. */
export function playEnding(stage: Stage, ring: 1 | 2 | 3, names: string[], shared?: (stop: () => void) => void) {
  const film = endOf(ring), lit = film.calls!.at;
  const row = h('p', { class: 'film-words film-names', 'aria-live': 'polite' }, names.map((n, i) => h('span', {}, n + (i < names.length - 1 ? ', ' : '.')))), spans = [...row.children];
  return play(stage, film, shared, { el: row, at: t => { const over = t > lit[lit.length - 1] + (ring === 1 ? .7 : 1.6) || t < lit[0]; row.classList.toggle('show', !over); spans.forEach((s, i) => s.classList.toggle('on', t >= lit[i])); } });
}
/** The end of a ring for a phone beside the big screen, which shows it to everybody. */
export function endingAbove(ring: 1 | 2 | 3 = 1): Promise<void> {
  return new Promise(done => { const l = openLayer('prologue look-up', [h('div', {}, h('h2', {}, 'Look at the big screen'), h('p', {}, endOf(ring).above!), h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'skip-film', onclick: () => end() }, h('b', {}, 'Go on'), h('small', {}, 'Only for you')))], { back: () => {}, menu: () => {} }); let over = false; const end = () => { if (over) return; over = true; clearTimeout(late); void l.close(); done(); }, late = setTimeout(end, (endOf(ring).length + 3) * 1000); });
}
async function play(stage: Stage, f: Film, shared?: (stop: () => void) => void, more?: { el: HTMLElement; at(t: number): void }) {
  let done = false, over: () => void = () => {}, jump: (to: number) => void = () => {}; const ended = new Promise<void>(r => { over = () => { done = true; r(); }; });
  const film = h('video', { class: 'film', muted: true, playsinline: true, 'aria-hidden': 'true' }) as HTMLVideoElement; film.muted = true; film.playsInline = true; film.disablePictureInPicture = true;
  const words = h('p', { class: 'film-words', 'aria-live': 'polite' }), waiting = h('p', { class: 'film-wait' }, f.wait), next = () => jump(1);
  const l = openLayer('intro', [film, h('i', { class: 'shade' }), words, ...(more ? [more.el] : []), waiting, promptBar(shared ? [] : [{ key: 'ok', label: 'Next', run: next }, { key: 'back', label: 'Skip', run: over }])], shared ? { ok: () => {}, back: () => {}, menu: () => {} } : { ok: next, back: over, menu: over });
  shared?.(over); if (!shared) l.el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('.prompt')) next(); });
  music({}); const later = setTimeout(() => waiting.classList.add('on'), 700), told = setInterval(() => { if (part > 0 && part < 1) waiting.textContent = `${f.wait}: ${Math.round(part * 100)}%`; }, 300);
  /* On a very slow connection the voice and the words tell it without the picture, instead of keeping anyone waiting for a minute. */
  const got = Promise.all([Promise.race([load(f), wait(45000).then(() => null)]), recording(file(f.voice + '.mp3')).catch(() => null), recording(file(f.score + '.mp3')).catch(() => null)]), all = await Promise.race([got, ended]); clearTimeout(later); clearInterval(told); let address = '';
  if (all && !done) {
    const [picture, voice, score] = all; let ready = false;
    if (picture) { address = URL.createObjectURL(picture); film.src = address; ready = await Promise.race([new Promise<boolean>(r => { film.oncanplay = () => r(true); film.onerror = () => r(false); film.load(); }), wait(9000).then(() => false), ended.then(() => false)]); }
    waiting.remove(); stage.rest = true; if (ready) film.classList.add('on');
    /* One clock for all of it: the sound's own when there is sound, so the words, the picture and the voice can't drift apart. */
    let track = done ? null : filmSound(voice, score, 0), from = performance.now(), shown = -1, asleep = 0; const still = !settings.motion;
    const now = () => track ? track.at() : (asleep || performance.now()) / 1000 - from / 1000;
    const place = (t: number) => { if (!ready) return; film.currentTime = Math.min(t, f.length - .1); };
    /** With movement off, the film is a row of still pictures: the middle of each shot. */
    const hold = (t: number) => { const c = cutAt(f, t), calls = !!more && c.id === f.calls?.shot, at = c.end === f.length ? f.length - 2 : calls ? Math.max(c.at + .5, t) : (c.at + c.end) / 2; if (Math.abs(film.currentTime - at) > (calls ? .9 : .05) && !film.seeking) place(at); return at; };
    const go = (t: number) => { track?.stop(); track = filmSound(voice, score, t); from = performance.now() - t * 1000; place(t); if (ready && !still) void film.play().catch(() => {}); };
    jump = () => { const t = now(), to = f.lines.find(x => x.at > t + .4)?.at; if (to === undefined) over(); else go(Math.max(0, to - .25)); };
    const away = () => { if (document.hidden) { asleep = performance.now(); film.pause(); } else { if (asleep) from += performance.now() - asleep; asleep = 0; if (!still) void film.play().catch(() => {}); } }; document.addEventListener('visibilitychange', away);
    if (!done && ready && !still) void film.play().catch(() => {});
    let checked = 0; const tick = () => {
      if (done) return; const t = now(); if (t >= f.length - .04) return over(); requestAnimationFrame(tick);
      if (ready) { frame(film, f, still ? hold(t) : film.currentTime); if (!still && !film.seeking && performance.now() - checked > 400) { checked = performance.now(); const off = film.currentTime - t; if (Math.abs(off) > .7) place(t); else film.playbackRate = off > .06 ? .94 : off < -.06 ? 1.06 : 1; if (film.paused && !asleep) void film.play().catch(() => {}); } }
      more?.at(t); const i = f.lines.findIndex(x => t >= x.at - .1 && t < x.at + x.long + .4); if (i !== shown) { shown = i; if (i >= 0) words.textContent = f.lines[i].text; words.classList.toggle('show', i >= 0); }
    };
    tick(); await ended; track?.stop(); document.removeEventListener('visibilitychange', away);
  }
  words.classList.remove('show'); more?.el.classList.remove('show'); fetched.delete(f.name); stage.rest = false; await l.close(); film.removeAttribute('src'); film.load(); if (address) URL.revokeObjectURL(address);
}
