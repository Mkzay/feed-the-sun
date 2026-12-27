import { h } from './dom.ts';
import { goBack, openLayer, promptBar } from './shell.ts';
import { artUrl, faceUrl, iconUrl, grownArt } from './art.ts';
import { relicCard } from './relic-card.ts';
import type { GodId, HeroId, RelicId } from '../engine/types.ts';
import { STOCK } from '../engine/rules.ts';
import { PRICE } from '../engine/board.ts';
import { FOE, GIFTS, GOD, HERO, PRICES, RANKS, RELICS, TEAM } from '../content/text.ts';
import { sound } from '../audio/audio.ts';
import { dock } from './phone-dock.ts';
import { onSwipe } from '../platform/phone.ts';
export function openCharacters() {
  const all = [
    ...(Object.entries(HERO) as [HeroId, typeof HERO[HeroId]][]).map(([id, x]) => ({ group: 'Heroes', name: x.name, tag: 'Path of ' + x.path, art: x.art, colour: x.colour, body: [x.line, ...x.powers.map(p => `<b>${p.name}.</b> ${p.text}`), `<b>${TEAM[id].name}.</b> ${TEAM[id].text}`, ...RANKS[id].map((p, i) => `<b>Rank ${8 - i}, ${p.name}.</b> ${p.text}`)] })),
    ...(Object.entries(GOD) as [GodId, typeof GOD[GodId]][]).map(([id, x]) => ({ group: 'Gods', name: x.name, tag: x.title, art: x.art, colour: x.colour, body: [x.empty ? GIFTS[id].greet : `“${GIFTS[id].greet}”`, ...STOCK[id].map(g => `<b>${GIFTS[g].name}.</b> ${GIFTS[g].text}`), PRICE[id] ? `The price is a year of your life, or <b>${PRICES[PRICE[id]!].name.toLowerCase()}</b>. ${PRICES[PRICE[id]!].text}.` : 'The price is a year of your life, or every memory of someone.'] })),
    ...FOE.slice(1).map((x, i) => ({ group: 'The forgotten', name: x!.name, tag: 'Ring ' + (i + 1), art: x!.art, colour: '#a79f8a', body: [x!.line] })),
    ...(Object.entries(RELICS) as [RelicId, typeof RELICS[RelicId]][]).map(([id, x]) => ({ id, group: 'Relics', name: x.name, tag: 'Relic', art: x.art, colour: '#d29b55', body: ['<b>For its true owner.</b> ' + x.match, '<b>For anyone else.</b> ' + x.other] })) ];
  const layer_ = () => picture.closest<HTMLElement>('.layer'), groups_ = () => layer_()?.querySelectorAll('.ph-chip');
  const picture = h('div', { class: 'big-art' }), words = h('div', { class: 'words' });
  const show = (i: number) => { const c = all[i]; layer_()?.style.setProperty('--c', c.colour); groups_()?.forEach((b, j) => b.setAttribute('aria-pressed', String([...new Set(all.map(x => x.group))][j] === c.group))); words.scrollTop = 0; picture.replaceChildren('id' in c ? relicCard(c.id as RelicId) : h('img', { src: artUrl(c.art), alt: c.name })); const looks = c.group === 'Heroes' && grownArt(c.art, 1) !== c.art ? h('div', { class: 'chips looks' }, [0, 1].map(r => h('button', { class: 'chip', 'data-f': true, 'aria-pressed': String(!r), onclick: (e: Event) => { sound('tap'); picture.querySelector('img')!.src = artUrl(grownArt(c.art, r)); (e.currentTarget as HTMLElement).parentElement!.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === r))); } }, r ? 'After the gate' : 'At the start'))) : ''; words.replaceChildren(h('p', { class: 'tag', style: `color:${c.colour}` }, c.tag), h('h2', {}, c.name), looks, ...c.body.map(b => h('p', { html: b }))); grid.querySelectorAll('.thumb').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); };
  const grid = h('div', { class: 'thumbs' }); let group = '';
  all.forEach((c, i) => { if (c.group !== group) { group = c.group; grid.append(h('h3', {}, group)); } grid.append(h('button', { class: 'thumb', 'data-f': true, 'aria-label': c.name, style: `--c:${c.colour};background-image:url(${c.group === 'Relics' ? iconUrl(c.art) : faceUrl(c.art)})`, onfocus: () => show(i), onclick: () => { sound('tap'); show(i); } })); });
  /* on a phone: swipe the picture for the next one, or jump to a group */
  const thumbs = () => [...grid.querySelectorAll<HTMLElement>('.thumb')], now = () => thumbs().findIndex(b => b.getAttribute('aria-pressed') === 'true'), to = (i: number) => { const b = thumbs()[(i + all.length) % all.length]; show((i + all.length) % all.length); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); };
  onSwipe(picture, way => { sound('tap'); to(now() + way); });
  const names = [...new Set(all.map(c => c.group))], groups = h('div', { class: 'ph-groups' }, names.map(g => h('button', { class: 'ph-chip', 'data-f': true, onclick: () => { sound('tap'); to(all.findIndex(c => c.group === g)); } }, g === 'The forgotten' ? 'Enemies' : g)));
  const close = goBack(() => void layer.close()); show(0);
  const layer = openLayer('page characters', [picture, h('div', { class: 'beside' }, words, groups, grid), promptBar([{ key: 'back', label: 'Back', run: close }]), dock('heroes')], { back: close, menu: close }); show(0);
}
