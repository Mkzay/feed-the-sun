import type { BEvent, BState } from '../../engine/board.ts';
import type { HeroId } from '../../engine/types.ts';

/** What the screen calls things: a hero, an enemy at a place, a relic. */
export interface Words { hero: (k: HeroId) => string; foe: (spot: string) => string; relic: (r: string) => string; /** A part of Ring 1, or a whole ring. */ ring: (r: number, streets?: boolean) => string; /** What a look ahead showed at a place. */ look: (spot: string) => string }
const plural = (n: number, w: string) => `${n} ${n === 1 ? w : w + 's'}`, cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** One short line about what just happened, and why. It stays on the card until the next move, so a result is never missed. */
export function outcome(events: BEvent[], before: BState, say: Words): string {
  const of = <T extends BEvent['type']>(t: T) => events.filter((e): e is Extract<BEvent, { type: T }> => e.type === t), out: string[] = [];
  const roll = of('roll').filter(e => e.why !== 'sea').at(-1), gems = of('gems').at(-1), relic = of('relic').at(-1), lost = (cause: string) => of('wound').filter(e => e.cause === cause).map(e => `${say.hero(e.hero)} lost ${e.count} health`);
  const ahead = events.find((e): e is Extract<BEvent, { spot: string }> => e.type === 'peeked');
  const got = relic ? `found ${say.relic(relic.relic)}` : !gems ? '' : gems.count ? `${plural(gems.count, 'gem')}` : gems.reason === 'hands-full' ? 'your bag is full, so the gems stay here' : gems.reason === 'nothing' ? 'it carried no gems' : 'no gems this time';
  const fate = (r: Extract<BEvent, { type: 'roll' }>) => r.fate && r.other != null ? `${r.fate === 'blessed' ? 'Blessed' : 'Cursed'}: ${r.fate === 'blessed' ? `${r.other} & ${r.value}` : `${r.value} & ${r.other}`} → ${r.value}` : '';
  if (roll?.why === 'search') {
    const woke = of('enemy').at(-1), f = fate(roll), target = roll.need > 0 ? ` (needed ${roll.need}${roll.need < 6 ? '+' : ''})` : '';
    out.push(`${f ? `${f} — ` : `Rolled ${roll.value}`}${target}: ${roll.found === 'nothing' ? 'you found nothing' : roll.found === 'enemy' ? woke ? `${say.foe(woke.spot).replace(/^The /, 'the ')} woke up` : 'nothing new woke up' : got || 'you found something'}`);
  } else if (roll?.why === 'fight') {
    /* the same words as the button: what the die itself had to show */ const least = Math.max(1, roll.need - roll.bonus), won = roll.value >= least, hurt = lost('fight'), f = fate(roll);
    out.push(`${f ? `${f}, ` : `Rolled ${roll.value}, `}and ${won ? 'you won' : `needed ${least} or more`}${won && got ? `: ${got}` : ''}`); if (!won) out.push(...hurt);
  } else if (ahead) out.push(say.look(ahead.spot)); else if (of('listens').length) out.push('You listened, and it left in peace');
  for (const e of of('cleansed')) out.push(e.hero === e.target ? `${say.hero(e.target)} broke their curse` : `${say.hero(e.hero)} cleansed ${say.hero(e.target)}`);
  for (const e of of('cursed')) out.push(`${say.hero(e.hero)} is cursed (${e.rounds}r)`);
  for (const e of of('blessed')) out.push(`${say.hero(e.hero)} is blessed (${e.rounds}r)`);
  const woke_ = of('woken').at(-1), off = of('carries').map(e => `the Procession carried ${say.hero(e.hero).replace(/^The /, 'the ')} farther out`), tied = of('wraps').map(e => `${say.hero(e.hero)} is wrapped up`); if (woke_) out.push('They are awake, and on the way home'); else if (of('sleepsOn').length) out.push('That was the wrong name');
  if (events.some(e => e.type === 'round' || e.type === 'steals' || e.type === 'seaRises')) {
    const took = of('steals'), guest = before.awake.some(id => before.still?.[id]?.kind === 'guest');
    if (took.length) out.push(`The Hollow Guest took ${plural(took.length, 'gem')} from ${[...new Set(took.map(e => say.hero(e.hero)))].join(' and ')}`); else if (guest && !before.calm) out.push('The Hollow Guest found nobody close by with gems');
    out.push(...off, ...tied, ...lost('strike'), ...of('guarded').map(e => `${say.hero(e.hero)}’s guard held`), ...lost('dark').slice(0, 1).map(t => `${t} without light`)); const paid = of('light').reduce((n, e) => n + (e.free ? 0 : e.cost), 0) + of('darkToll').length; if (paid) out.push(`−${plural(paid, 'gem')} burned for light in the dark`); for (const e of of('seaRises')) out.push(`The dark took ${say.ring(e.ring, e.streets)}`);
  }
  return out.slice(0, 2).map(cap).join('. ');
}
