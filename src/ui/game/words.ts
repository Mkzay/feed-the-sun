import { HERO, GOD, GIFTS, FOE, NOTHING, PLACES, RANKS, RELICS } from '../../content/text.ts';
import { plural } from '../dom.ts';
import type { Event, FirstHero as HeroId } from '../../engine/types.ts';
import type { Coming } from '../../engine/engine.ts';
export const name = (k: HeroId) => HERO[k].name; export const inline = (k: HeroId) => HERO[k].name.replace('The ', 'the ');
/** What the sea did to one hero, in one sentence. */
export function washedUp(k: HeroId, what: Event[]) {
  const has = (t: Event['type']) => what.some(e => e.type === t), hit = what.find(e => e.type === 'wound'), swept = what.find(e => e.type === 'swept');
  if (has('lost')) return `${name(k)} is lost to the sea.`; if (has('maskWake')) return `${name(k)} wakes in the Market with everything. Ilien kept their word.`;
  const where = swept?.type === 'swept' && swept.to ? `on Terrace ${swept.to}` : 'at home', cost = [hit?.type === 'wound' ? plural(hit.count, 'wound') : what.some(e => e.type === 'blocked' && e.by === 'swallow') ? 'unhurt. The Ravener swallowed it' : 'unhurt, thanks to Ansel', swept?.type === 'swept' && swept.dropped ? 'nothing left to carry' : ''].filter(Boolean).join(', ');
  return `${name(k)} washes up ${where}${has('fell') ? ', fallen' : ''}: ${cost}.`;
}
let quietLine = 0;
/** One plain sentence for each thing that can happen. */
export function describe(e: Event): string | null {
  switch (e.type) {
    case 'bought': return `${name(e.hero)} takes ${GIFTS[e.gift].name.replace(/^(Her|His|Their)/, GOD[e.god].name + '’s')} and pays with ${e.pay === 'year' ? 'a year of life' : 'every memory of ' + inline(e.forget!)}${e.owes ? `, and owes ${e.owes} more` : ''}.`;
    case 'walkedPast': return `${name(e.hero)} walks past.`;
    case 'moved': return e.to === 0 ? `${name(e.hero)} is home.` : `${name(e.hero)} ${e.fled ? 'slips away to' : 'reaches'} ${PLACES[e.to].name.replace('The', 'the')}.`;
    case 'enemy': return `${FOE[e.depth]!.name} finds ${inline(e.hero)}.`;
    case 'nothing': return NOTHING[quietLine++ % NOTHING.length];
    case 'gems': return e.reason === 'found' ? `${name(e.hero)} takes ${plural(e.count, 'gem')}.` : e.reason === 'none-left' ? 'It had no gems. There are none left here.' : `${name(e.hero)} can’t carry any more.`;
    case 'relic': return `A relic: ${RELICS[e.relic].name}.`;
    case 'fightWon': return e.ate ? 'The Ravener eats a gem and tears it apart.' : `${name(e.hero)} wins.`;
    case 'devoured': return 'Devour: +1 to later fights.';
    case 'strikes': return `${FOE[e.depth]!.name} is done waiting for ${inline(e.hero)}.`;
    case 'wound': return e.cause === 'pain' ? `The Bearer takes the pain: ${plural(e.count, 'wound')}.` : `${name(e.hero)} takes ${plural(e.count, 'wound')}.`;
    case 'blocked': return e.by === 'shield' ? `Ansel’s gift protects ${inline(e.hero)}.` : 'The Ravener swallows the wound.';
    case 'reread': return 'Ilien’s gift: you have searched here before. Look again.';
    case 'stood': return `${name(e.hero)} falls, and Ansel stitches them back up.`;
    case 'fell': return `${name(e.hero)} falls.`;
    case 'healed': return `${name(e.hero)} heals ${e.count}.`;
    case 'slipped': return e.how === 'forgetMe' ? 'It forgets the Lacuna was ever there.' : e.how === 'glove' ? 'The Bearer hands over the pain. It crumbles.' : 'The Bearer holds its hand until it lets go.';
    case 'dragged': return `${name(e.hero)} drags ${inline(e.friend)} up${e.to ? '' : ' and home'}.`;
    case 'light': return e.free ? `Ansel’s lantern lights Terrace ${e.depth}.` : `${name(e.hero)} burns a gem for light on Terrace ${e.depth}.`;
    case 'dark': return `Nobody on Terrace ${e.depth} has a light.`;
    case 'seaRises': return `The sea takes ${PLACES[e.depth].name.replace('The', 'the')}.`;
    case 'seaWaits': return 'The sea waits.';
    case 'swept': return `${name(e.hero)} is swept up${e.to ? ` to Terrace ${e.to}` : ' and home'}${e.dropped ? ', and loses everything they carried' : ''}.`;
    case 'maskWake': return `${name(e.hero)} wakes in the Market with everything. Ilien kept their word.`;
    case 'lost': return `${name(e.hero)} is lost to the sea.`;
    case 'abandoned': return 'Nobody is left standing to carry the fallen home.';
    case 'restored': return `${name(e.hero)} takes back ${e.what === 'year' ? 'the year they sold' : `every memory of ${inline(e.what)}`}, and keeps the gift.`;
    case 'dawns': return e.sun > 0 ? `Morning. The sun is at ${e.sun}.` : 'The sun goes out.';
    case 'toll': return `The gods take a year from ${inline(e.hero)}, for the debt.`;
    case 'taken': return `The gods take ${inline(e.hero)}. The debt was too large.`;
    case 'rose': return `${name(e.hero)} rises: ${RANKS[e.hero][e.rank - 1].name}.`;
    case 'nightfall': return `Night ${e.night} begins.`;
    case 'ebbEnds': return 'The Ebb is over.';
    default: return null;
  }
}
/** What will certainly happen when the round ends, in plain sentences. */
export const warn = (c: Coming): { bad: boolean; text: string } => c.type === 'light' ? { bad: false, text: c.free ? `Ansel’s lantern lights Terrace ${c.depth} for free.` : `${name(c.hero)} burns 1 gem for light.` } : c.type === 'dark' ? { bad: c.heroes.length > 0, text: !c.heroes.length ? `No light on Terrace ${c.depth}, but Ansel’s gift holds.` : `No light on Terrace ${c.depth}: ${c.heroes.length > 1 ? plural(c.wounds, 'wound') + ' each' : `${plural(c.wounds, 'wound')} for ${inline(c.heroes[0])}`}.` } : c.wounds ? { bad: true, text: `${FOE[c.depth]!.name} hits ${inline(c.hero)}: ${plural(c.wounds, 'wound')}.` } : { bad: false, text: `${c.by === 'shield' ? 'Ansel’s gift stops' : 'The Ravener swallows the blow from'} ${FOE[c.depth]!.name.replace('The', 'the')}.` };
