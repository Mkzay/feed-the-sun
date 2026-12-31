import type { BAction, BEvent } from '../../engine/board.ts';
import type { HeroId } from '../../engine/types.ts';
import { MARKET } from '../../engine/board-map.ts';
import { PLACE, QUARTERS, RING, STEPS, STREETS } from '../../content/board-text.ts';
import { QUEUE } from '../../content/queue.ts';
import { GOD, HERO, RELICS } from '../../content/text.ts';
import { plural } from '../dom.ts';
import { joined } from './net.ts';

/** What the dark took: a part of a ring, or a whole ring. */
export const taken = (e: { ring: number; streets?: boolean; steps?: boolean; quarter?: boolean }) => e.streets ? (e.quarter ? QUARTERS : e.steps ? STEPS : STREETS)[e.ring] : RING[e.ring];
const the = (s: string) => s.replace(/^The /, 'the ');
/** What just happened, in one line for the big screen: who did it, and how it went. Nothing, if it was small or private. */
export function deedOf(a: BAction | null, events: BEvent[], who: string | undefined, at: string | null): string | null {
  const find = <T extends BEvent['type']>(type: T) => events.find((e): e is Extract<BEvent, { type: T }> => e.type === type);
  const place = !at || at === MARKET ? 'the Market' : the(PLACE[at]?.name ?? 'a dark place'), hurt = (k: HeroId) => the(HERO[k].name);
  const after = () => { const out: string[] = []; for (const e of events) { if (e.type === 'clue') out.push('They found a clue.'); if (e.type === 'keepsake') out.push(`They learned a name: ${QUEUE[e.who].name}.`); if (e.type === 'keyFound' || e.type === 'gotKey') out.push('They have the key!'); if (e.type === 'stopKnown') out.push('They know one more of the Matron’s stops.'); if (e.type === 'fell') out.push(`${HERO[e.hero].name} has fallen.`); if (e.type === 'bossFalls') out.push('The gate is free!'); if (e.type === 'opened') out.push(`The way to ${RING[e.ring]} is open!`); } return out.length ? ' ' + [...new Set(out)].join(' ') : ''; };
  const lost = () => { const sum = new Map<HeroId, number>(); for (const e of events) if (e.type === 'wound') sum.set(e.hero, (sum.get(e.hero) ?? 0) + e.count); return [...sum].map(([k, n]) => `${HERO[k].name} lost ${n} health.`).join(' '); };
  if (!a || a.type === 'endRound') {
    if (!events.length || !(find('round') || find('ebbEnds') || find('seaRises'))) return null;
    const rose = find('seaRises'), held = find('lightHolds'); return [rose ? `The dark took ${taken(rose)}.` : held ? 'The dark came, and the light held it back.' : find('ebbEnds') ? 'The night is over.' : 'A new round begins.', lost()].filter(Boolean).join(' ') + after();
  }
  if (a.type === 'setOut') return 'The crew sets out.';
  if (a.type === 'pressFight') { const p = find('pressed'); return who && p ? `${who}, ${hurt(p.hero)}, pressed through a close fight at ${place}.` : null; }
  if (a.type === 'braceFight') { const b = find('braced'); return who && b ? `${who}, ${hurt(b.hero)}, braced and exposed the enemy at ${place}.` : null; }
  if (!who || !('hero' in a)) return null;
  const me = `${who}, ${the(HERO[a.hero].name)},`, said = (() => { switch (a.type) {
    case 'walk': return a.to === MARKET ? 'is back in the Market.' : `walked to ${the(PLACE[a.to]?.name ?? 'a dark place')}.`;
    case 'search': case 'dig': { const g = find('gems'), r = find('relic'), did = a.type === 'dig' ? 'dug deeper at' : 'searched'; return r ? `${did} ${place} and found ${the(RELICS[r.relic].name)}.` : find('enemy') || find('stirs') ? `${did} ${place} and woke an enemy.` : g?.count ? `${did} ${place} and found ${plural(g.count, 'gem')}.` : g?.reason === 'hands-full' ? `found gems at ${place}, but can’t carry more.` : `${did} ${place} and found nothing.`; }
    case 'fight': return find('fightWon') || find('bossFalls') ? `won a fight at ${place}.` : find('bossHit') ? `hit the enemy at the gate.` : `missed in a fight at ${place}.`;
    case 'snapRibbon': return 'snapped the Bookmark’s ribbon.';
    case 'give': return `gave ${plural(a.gems, 'gem')} to ${hurt(a.to)}.`; case 'pass': return `gave ${the(RELICS[a.relic].name)} to ${hurt(a.to)}.`;
    case 'lift': return `is carrying ${hurt(a.friend)}.`; case 'guard': return 'stands guard.'; case 'light': return 'lit the way.'; case 'rest': return `rested at ${place}.`; case 'take': return `took something from ${place}.`;
    case 'keepsake': return `found something small at ${place}.`; case 'help': case 'deliver': case 'lead': return `is helping somebody at ${place}.`; case 'listen': return 'listened to the enemy.'; case 'kindle': return `lit a lamp at ${place}.`; case 'pin': return `pinned ${place} in place.`; case 'checkVault': return find('keyFound') ? `found the key at ${place}!` : `checked the vault at ${place}.`; case 'fileSlip': return 'filed a Lost Slip at the gate.'; case 'readAloud': return 'read aloud at the gate.'; case 'nameCard': return `recovered a Lost Name Card at ${place}.`; case 'setter': return 'had the Type-Setter pin two places.'; case 'binder': return 'had the Book-Binder mend everyone here.'; case 'watch': return 'asked the Night Watchman about the Archives.'; case 'echo': return 'listened inside the Echo Booth.'; case 'tidy': return 'tidied the spilled card tray.'; case 'askKey': return 'asked the Matron for the key.'; case 'rouse': return find('woken') ? `woke somebody at ${place}.` : `tried to wake somebody at ${place}.`; case 'ride': return 'got a ride to Ring 1.'; case 'unwrap': return a.hero === a.friend ? 'got free of the bandages.' : `freed ${hurt(a.friend)}.`; case 'cleanse': return a.hero === a.target ? 'broke their curse.' : `cleansed ${hurt(a.target)}.`;
    case 'buy': return `took a gift from ${GOD[a.god].name}.`; case 'favour': return `bought a favour from ${GOD[a.god].name}.`; case 'rise': return 'grew stronger.';
    default: return null; } })();
  const dark = find('seaRises'), night = dark ? `Then the dark took ${taken(dark)}.` : find('ebbEnds') ? 'The night is over.' : '';
  if (!said) return null; const more = [lost(), after().trim(), night].filter(Boolean).join(' '); return `${me} ${said}${more ? ` ${more}` : ''}`;
}
/** Everybody a line is about, by name. Long lists become a number. */
export const few = (list: string[]) => list.length > 3 ? `${list.length} players` : joined(list);
