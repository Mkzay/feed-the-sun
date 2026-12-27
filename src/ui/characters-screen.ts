import { h } from './dom.ts';
import { goBack, openLayer, promptBar } from './shell.ts';
import { artUrl, faceUrl, iconUrl } from './art.ts';
import { relicCard } from './relic-card.ts';
import type { GodId, HeroId, RelicId } from '../engine/types.ts';
import { STOCK } from '../engine/rules.ts';
import { PRICE } from '../engine/board.ts';
import { FOE, GIFTS, GOD, HERO, PRICES, RANKS, RELICS, TEAM } from '../content/text.ts';
import { sound } from '../audio/audio.ts';
export function openCharacters() {
  const all = [
    ...(Object.entries(HERO) as [HeroId, typeof HERO[HeroId]][]).map(([id, x]) => ({ group: 'Heroes', name: x.name, tag: 'Path of ' + x.path, art: x.art, colour: x.colour, body: [x.line, ...x.powers.map(p => `<b>${p.name}.</b> ${p.text}`), `<b>${TEAM[id].name}.</b> ${TEAM[id].text}`, ...RANKS[id].map((p, i) => `<b>Rank ${8 - i}, ${p.name}.</b> ${p.text}`)] })),
    ...(Object.entries(GOD) as [GodId, typeof GOD[GodId]][]).map(([id, x]) => ({ group: 'Gods', name: x.name, tag: x.title, art: x.art, colour: x.colour, body: [x.empty ? GIFTS[id].greet : `“${GIFTS[id].greet}”`, ...STOCK[id].map(g => `<b>${GIFTS[g].name}.</b> ${GIFTS[g].text}`), PRICE[id] ? `The price is a year of your life, or <b>${PRICES[PRICE[id]!].name.toLowerCase()}</b>. ${PRICES[PRICE[id]!].text}.` : 'The price is a year of your life, or every memory of someone.'] })),
    ...FOE.slice(1).map((x, i) => ({ group: 'The forgotten', name: x!.name, tag: 'Ring ' + (i + 1), art: x!.art, colour: '#a79f8a', body: [x!.line] })),
    ...(Object.entries(RELICS) as [RelicId, typeof RELICS[RelicId]][]).map(([id, x]) => ({ id, group: 'Relics', name: x.name, tag: 'Relic', art: x.art, colour: '#d29b55', body: ['<b>For its true owner.</b> ' + x.match, '<b>For anyone else.</b> ' + x.other] })) ];
  const picture = h('div', { class: 'big-art' }), words = h('div', { class: 'words' });
  const show = (i: number) => { const c = all[i]; picture.replaceChildren('id' in c ? relicCard(c.id as RelicId) : h('img', { src: artUrl(c.art), alt: c.name })); words.replaceChildren(h('p', { class: 'tag', style: `color:${c.colour}` }, c.tag), h('h2', {}, c.name), ...c.body.map(b => h('p', { html: b }))); grid.querySelectorAll('.thumb').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); };
  const grid = h('div', { class: 'thumbs' }); let group = '';
  all.forEach((c, i) => { if (c.group !== group) { group = c.group; grid.append(h('h3', {}, group)); } grid.append(h('button', { class: 'thumb', 'data-f': true, 'aria-label': c.name, style: `--c:${c.colour};background-image:url(${c.group === 'Relics' ? iconUrl(c.art) : faceUrl(c.art)})`, onfocus: () => show(i), onclick: () => { sound('tap'); show(i); } })); });
  const close = goBack(() => void layer.close()); show(0);
  const layer = openLayer('page characters', [picture, h('div', { class: 'beside' }, words, grid), promptBar([{ key: 'back', label: 'Back', run: close }])], { back: close, menu: close });
}
