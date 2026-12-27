import { h, plural, svg } from '../dom.ts';
import { HEART, MARK, goBack, openLayer, promptBar } from '../shell.ts';
import { artUrl, faceUrl, iconUrl } from '../art.ts';
import { sound } from '../../audio/audio.ts';
import { forgets } from '../../engine/engine.ts';
import { FIRST_HEROES as HEROES, LONG, RELIC } from '../../engine/rules.ts';
import type { FirstGod as GodId, FirstHero as HeroId, State } from '../../engine/types.ts';
import { GIFTS, GOD, HERO, RANKS, RELICS } from '../../content/text.ts';
import { inline } from './words.ts';

/** Which god each hero already owes. */
export const OWES: Record<HeroId, GodId> = { R: 'V', B: 'A', L: 'I' };

/** Everything about one hero right now: what they can do, what they carry, what they sold. Opens when you choose a hero who is already chosen. */
export function openHero(k: HeroId, state: State) {
  let now = k; const picture = h('div', { class: 'big-art' }), words = h('div', { class: 'words', tabindex: 0, 'data-f': true });
  const draw = () => {
    const me = HERO[now], x = state.heroes[now], fact = (ico: Node, title: string, text: string) => h('li', {}, ico, h('span', {}, h('b', {}, title), h('small', {}, text))), face = (id: HeroId, cls = '') => h('i', { class: 'mini ' + cls, style: `background-image:url(${faceUrl(HERO[id].art)})` }), mark = (g: GodId) => { const s = svg(MARK[{ V: 'R', A: 'B', I: 'L' }[g]]); s.style.color = GOD[g].colour; return s; };
    picture.replaceChildren(h('img', { src: artUrl(me.art), alt: me.name }));
    words.replaceChildren(h('p', { class: 'tag', style: `color:${me.colour}` }, 'Path of ' + me.path), h('h2', {}, me.name), h('p', { class: 'quote' }, me.line), ...me.powers.map(p => h('p', { html: `<b>${p.name}.</b> ${p.text}` })),
      state.mode === 'three' ? h('ol', { class: 'path' }, RANKS[now].map((q, i) => h('li', { class: i < x.rank ? 'on' : '' }, h('b', {}, `${i + 1}. ${q.name}`), h('small', {}, q.text), i < x.rank ? h('small', { class: 'price-line show' }, q.price) : null))) : '',
      h('ul', { class: 'facts-list' }, fact(svg(HEART, 'red'), `${x.hp} of ${x.max} health`, x.hp <= 0 ? 'Fallen. A crewmate can drag them home.' : 'At 0 they fall, and someone must drag them home.'),
        fact(mark(OWES[now]), x.debt ? `Owes ${GOD[OWES[now]].name} ${plural(x.debt, 'gem')}` : `${GOD[OWES[now]].name} is paid`, x.debt ? state.mode === 'three' ? `Unpaid at dawn, it costs a year. At ${LONG.takenAt}, the god takes them.` : 'A debt left unpaid costs a year of life.' : 'Nothing left to collect.'),
        x.god ? fact(mark(x.god), `${GOD[x.god].name}’s gift`, GIFTS[x.gift ?? x.god].text) : null, ...forgets(x).map(q => fact(face(q, 'gone'), `Has forgotten ${inline(q)}`, state.mode === 'three' ? 'They can’t help each other any more.' : 'They can’t help each other this Ebb.')),
        ...x.relics.map(r => fact(h('img', { class: 'mini', src: iconUrl(RELICS[r].art), alt: '' }), RELICS[r].name, `${RELIC[r].match === now ? RELICS[r].match : RELICS[r].other} Or sell it at home to clear up to ${RELIC[r].size} debt.`))));
    words.scrollTop = 0;
  };
  const turn = (d: number) => { now = HEROES[(HEROES.indexOf(now) + d + 3) % 3]; sound('hero' + now); draw(); }, close = goBack(() => void layer.close()); draw(); sound('hero' + now);
  const layer = openLayer('page characters hero-sheet', [picture, h('div', { class: 'beside' }, words), promptBar([{ key: 'prev', label: 'Last hero', run: () => turn(-1) }, { key: 'next', label: 'Next hero', run: () => turn(1) }, { key: 'back', label: 'Back', run: close }])], { back: close, menu: close, info: close, prev: () => turn(-1), next: () => turn(1) });
}
/** Three faces and three plain sentences, before anyone is asked to give one of them up. */
export const crewIntro = () => h('ul', { class: 'meet' }, HEROES.map(k => h('li', { style: `--c:${HERO[k].colour}` }, h('span', { class: 'portrait', style: `background-image:url(${faceUrl(HERO[k].art)})` }), h('span', {}, h('b', {}, HERO[k].name), h('small', {}, HERO[k].brief)))));
