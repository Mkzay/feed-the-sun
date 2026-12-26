import { h, plural, svg } from '../dom.ts';
import { HEART } from '../shell.ts';
import { faceUrl } from '../art.ts';
import { SCAR, seal } from '../place-icons.ts';
import { forgets, goal, result } from '../../engine/engine.ts';
import { HEROES, LONG, RULES } from '../../engine/rules.ts';
import type { HeroId, OmenId, State } from '../../engine/types.ts';
import { GOD, HERO, MORNING, NIGHTS, OMEN } from '../../content/text.ts';
import type { Cam } from '../../stage/stage.ts';
import { inline, name } from './words.ts';
import { OWES } from './hero-sheet.ts';

/** Everything the longer game shows between one Ebb and the next. */
export const when = (s: State) => s.mode === 'three' ? `Night ${s.night}, round ${s.round}` : `Round ${s.round}`;
export const morningLine = (s: State) => { const m = MORNING.find(([least]) => s.sun >= least)!; return m[s.night % 2 ? 1 : 2]; };

/** A carved sign for each omen, on the same 40 by 40 grid as the places. */
const SIGN: Record<OmenId, string> = {
  slow: '<path d="M4 31c5-1 8-5 9-11C14.500 11 21 6.500 27.500 8.500c5 1.600 7.500 6 6 10-1.300 3.300-5.500 4.300-7.800 2 2.600.4 4.400-1 4.200-3.200-.3-2.600-3.600-4-6.700-2.600C18.500 16.800 18 24 23 28.500c3 2.500 7.500 3 13 2.500v4H4z" fill="currentColor"/>',
  restless: '<path d="M20 7c8 0 12 5.500 11.500 12.500-.3 4-2.500 5.500-4.500 6.500l-.6 6.500H13.600L13 26c-2-1-4.200-2.500-4.500-6.500C8 12.500 12 7 20 7z" fill="currentColor"/><path class="cut" d="M13 18.500l5 1.500M27 18.500l-5 1.500M17 32v-4M20 32.500V28M23 32v-4" stroke-width="2.600"/>',
  dark: '<path d="M14.500 11.500q0-6.500 5.500-6.500t5.500 6.500" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M11.500 11h17l2 4h-21zM10 31h20l1.500 4h-23z" fill="currentColor"/><path d="M12 15v16M28 15v16" stroke="currentColor" stroke-width="2.600"/><path d="M20 30v-5.500" stroke="currentColor" stroke-width="2.200"/><path d="M20 23.500c3-2.500-3-4 0-7" fill="none" stroke="currentColor" stroke-width="1.500"/>',
  tide: '<path d="M6 32c0-13 6-21 16-21 7 0 11 5 9.500 10.500-1 3.500-6 4.200-7 1 .8-3-3-4.500-5.500-1.500C16 25 18 29 24 32z" fill="currentColor"/><path d="M31 27l3 3.500-3 5-3-5z" fill="#fcdcab"/>',
  singing: '<path d="M20 8c-6 1.500-7 8-7.500 14L9.500 27h21l-3-5C27 16 26 9.500 20 8zM17.500 28.500h5L20 33z" fill="currentColor"/><path d="M7 11q-3 6 0 12M33 11q3 6 0 12" fill="none" stroke="currentColor" stroke-width="2.200"/>',
  jealous: '<path d="M8 9q12-4 24 0 1.500 14-12 24Q6.500 23 8 9z" fill="currentColor"/><path class="cut" d="M12 15.500l5.500 2.500M28 15.500l-5.500 2.500M15 25.500q5-3.500 10 0" stroke-width="2.200"/>',
};
export const omenSign = (o: OmenId) => seal(`<g transform="translate(-9.800 -9.800) scale(1.09) translate(9 9) scale(.92) translate(-9 -9)">${SIGN[o]}</g>`);
/** Each omen is told in the place it changes. */
export const OMEN_SCENE: Record<OmenId, { art: string; cam: Cam; sea: number }> = {
  slow: { art: 'title', cam: { x: .72, y: .42, zoom: 1.35 }, sea: 0 }, restless: { art: 'terrace-2', cam: { x: .62, y: .5, zoom: 1.2 }, sea: .1 }, dark: { art: 'terrace-1', cam: { x: .6, y: .45, zoom: 1.2 }, sea: 0 },
  tide: { art: 'terrace-1', cam: { x: .55, y: .6, zoom: 1.3 }, sea: .34 }, singing: { art: 'terrace-3', cam: { x: .6, y: .55, zoom: 1.25 }, sea: 0 }, jealous: { art: 'market', cam: { x: .6, y: .5, zoom: 1.2 }, sea: 0 },
};
/** A cut that points up for good news and, turned over, down for bad. */
const NOTCH = '<svg viewBox="0 0 24 24"><path d="M12 2.500 21.500 20 12 15.500 2.500 20z" fill="currentColor"/></svg>';
/** Debts are counted the way prisoners count days. */
const TALLY = '<svg viewBox="0 0 40 40"><g fill="currentColor"><path d="M6 5l4.500-1 .5 32-4 .5zM14 4.500l4-.8.8 32-4.200.8zM22 4l4.300-.5.2 32.500-4 .3zM29.700 4.300l4-.6.8 32-4.200.6z"/><path d="M1.500 28.500 37.500 9l1.200 4L3 32.800z"/></g></svg>';
/** The crew this morning, marked where the gods have been. */
export function scars(s: State) {
  const d = s.dawn!; return h('ul', { class: 'scars' }, HEROES.filter(k => !s.heroes[k].lost || d.taken.includes(k)).map(k => { const x = s.heroes[k], taken = d.taken.includes(k), hit = d.toll.includes(k);
    return h('li', { class: taken ? 'gone' : hit ? 'hit' : '' }, h('i', { class: 'mini', style: `background-image:url(${faceUrl(HERO[k].art)})`, html: taken ? '<svg viewBox="0 0 42 50" preserveAspectRatio="none"><path d="M3 9 39 42M38 5 5 46M2 27 40 20" fill="none" stroke="currentColor" stroke-width="3.400"/></svg>' : hit ? SCAR[OWES[k]] : '' }), h('b', {}, HERO[k].name.replace('The ', '')), h('small', {}, taken ? `Taken by ${GOD[OWES[k]].name}` : hit ? `Owes ${x.debt}. 1 less health` : 'Owes nothing')); }));
}
const deal = (o: OmenId) => h('ul', { class: 'deal' }, h('li', { class: 'boon' }, svg(NOTCH), h('span', {}, OMEN[o].gives)), h('li', { class: 'bane' }, svg(NOTCH), h('span', {}, OMEN[o].takes)));
export const omenBody = (s: State) => { const o = s.omen!, w = OMEN[o], alive = HEROES.filter(k => !s.heroes[k].lost), w2 = goal(s); return [h('p', { class: 'kicker' }, NIGHTS[s.night - 1]), h('h2', {}, w.name), h('p', { class: 'quote' }, w.line), deal(o), h('p', { class: 'tonight' }, `Tonight: ${w2.sun ? `${plural(w2.sun, 'gem')} for a bright sun` : 'the sun is safe'}, ${w2.debts} to pay ${alive.length > 1 ? 'every god' : 'the god'}.${s.sun < RULES.sunNeeds ? ' After a dim morning, the gods asked for less.' : ''}`), h('p', { class: 'look' }, `${s.night === LONG.nights ? 'This is the last night.' : 'Everyone has rested, and the ruins have shifted.'}`)]; };

const row = (k: HeroId, text: string, cls = '') => h('li', { class: cls }, h('i', { class: 'mini', style: `background-image:url(${faceUrl(HERO[k].art)})`, html: SCAR[OWES[k]] }), h('span', {}, text));
/** What the gods took this morning. */
export function reckoning(s: State) {
  const d = s.dawn; if (!d || !(d.toll.length + d.taken.length)) return null;
  return h('ul', { class: 'toll' }, d.taken.map(k => row(k, `${GOD[OWES[k]].name} took ${inline(k)}. They owed ${s.heroes[k].debt}.`, 'taken')), d.toll.map(k => row(k, `${name(k)} owes ${s.heroes[k].debt}. ${GOD[OWES[k]].name} took a year.`)));
}
/** Three carved marks: the light, the crew, the debts. */
export function marks(s: State) {
  const r = result(s), through = r.marks > 0 || s.night === LONG.nights, on = (y: boolean) => through && y && s.sun > 0;
  const one = (y: boolean, sign: string, title: string, sub: string) => h('li', { class: on(y) ? 'won' : '' }, svg(sign), h('b', {}, title), h('small', {}, sub));
  return h('ul', { class: 'marks', 'aria-label': `${r.marks} of 3 saved` },
    one(r.sun, SUN, 'The light', s.sun <= 0 ? 'Gone out' : `At ${s.sun} of ${RULES.sunNeeds}`), one(r.home, HEART, 'The crew', r.home ? 'All three' : `${3 - r.lost.length} of 3`), one(r.debts && r.lost.length < HEROES.length, TALLY, 'The debts', r.lost.length === HEROES.length ? 'Nobody left to pay' : r.debts ? 'All paid' : r.owing.length ? `${r.owing.reduce((n, k) => n + s.heroes[k].debt, 0)} unpaid` : 'Paid in lives'));
}
export const SUN = '<svg viewBox="0 0 40 40"><g fill="currentColor">' + Array.from({ length: 12 }, (_, i) => `<path d="M20 1l2.500 8h-5z" transform="rotate(${i * 30} 20 20)"/>`).join('') + '<circle cx="20" cy="20" r="9.500"/></g></svg>';
/** One line of what it all cost. */
export function cost(s: State) {
  const sold = HEROES.flatMap(k => s.heroes[k].sold), years = sold.filter(x => x === 'year').length, memories = HEROES.reduce((n, k) => n + forgets(s.heroes[k]).length, 0), bits = [`${plural(s.tally.fed, 'gem')} burned for the city`, `${s.tally.paid} paid to the gods`, years ? `${plural(years, 'year')} sold` : '', memories ? `${plural(memories, 'memory', 'memories')} sold` : ''].filter(Boolean);
  return bits.slice(0, -1).join(', ') + ' and ' + bits.at(-1) + '.';
}
