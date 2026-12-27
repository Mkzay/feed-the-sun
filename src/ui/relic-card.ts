import { h } from './dom.ts';
import { artUrl } from './art.ts';
import { RELICS } from '../content/text.ts';
import type { RelicId } from '../engine/types.ts';
/** A relic card with its words printed on the blank panels of the art. */
export const relicCard = (id: RelicId) => { const r = RELICS[id]; return h('figure', { class: 'relic-card' + ((r.match + r.other).length > 150 ? ' wordy' : ''), style: `background-image:url(${artUrl(r.art)})` }, h('b', {}, r.name), h('figcaption', {}, r.match, h('small', {}, 'For anyone else: ' + r.other.charAt(0).toLowerCase() + r.other.slice(1)))); };
