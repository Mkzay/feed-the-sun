import {
  CHAPTER,
  COST,
  DEALS,
  GIFT,
  POWER as HERO_DOES,
  RANK,
  RELICS_DO,
  SHARDS,
  actionsOf,
  alone,
  borrowed,
  carry,
  fits,
  has,
  isFriend,
  keen,
  load,
  own,
  rankOf,
  regains,
  resting,
  sizeOf,
  sockets,
  strength,
  swornTo,
  type BAction,
  type BHero,
  type BState,
  type Regain,
} from '../../engine/board.ts';
import { LONG, RELIC, RULES } from '../../engine/rules.ts';
import type { HeroId, Price, RelicId } from '../../engine/types.ts';
import { FAVOURS, GIFTS, GOD, HERO, PRICES, RANKS, RELICS, SHARD, TEAM } from '../../content/text.ts';
import { POWER } from '../../content/board-text.ts';
import { h, plural, svg } from '../dom.ts';
import { GEM, HEART, LOCK, MARK } from '../shell.ts';

/** Which power entry in `HERO[k].powers` is lost when a hero sells their past. */
const PAST_POWER_INDEX: Record<HeroId, number> = {
  R: 1,
  B: 0,
  L: 0,
  P: 1,
  W: 1,
  D: 1,
  U: 1,
  Q: 1,
  H: 1,
};

const EMPTY_HERO = { rank: 0 } as BHero;

const heroName = (k: HeroId) => HERO[k].name;
const shortName = (k: HeroId) => HERO[k].name.replace(/^The /, '');
const lowerHero = (k: HeroId) => HERO[k].name.replace(/^The/, 'the');
const gemBadge = (n: number | string) => h('span', { class: 'bd-gems' }, svg(GEM, 'gem'), String(n));
const thirdPerson = (t: string) =>
  t
    .replace(/\byourself\b/gi, 'themselves')
    .replace(/\byour\b/gi, m => (m[0] === 'Y' ? 'Their' : 'their'))
    .replace(/\byou\b/gi, 'them');

const heartRow = (hp: number, max: number) =>
  h(
    'span',
    { class: 'hearts', role: 'img', 'aria-label': `${hp} of ${max} health` },
    Array.from({ length: max }, (_, i) => svg(HEART, 'heart' + (i < hp ? '' : ' gone'))),
  );

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

export interface SheetContext {
  legal: BAction[];
  action: BAction | undefined;
  actionLabel: string;
  canShard: boolean;
  isGone: boolean;
  inCrew: boolean;
  faceOf: (k: HeroId) => string;
  portraitOf: (k: HeroId) => string;
  onMove: (a: BAction, k: HeroId) => void;
  onShard: (k: HeroId) => void;
  onRegain: (a: BAction, k: HeroId, label: string) => void;
  onOpenSheet: (k: HeroId) => void;
  onCloseSheet: (k: HeroId) => void;
}

interface StatBreakdown {
  healthNotes: string[];
  fightNotes: string[];
  carryNotes: string[];
  actionNotes: string[];
  debtNotes: string[];
  fightValue: number;
  carryValue: number;
  actionValue: number;
  debtValue: number;
  hp: number;
  maxHp: number;
  rank: number;
  rankSteps: number;
  totalSockets: number;
  filledShards: number;
}

function statusLabel(G: BState, k: HeroId, isGone: boolean, inCrew: boolean): { text: string; kind: 'crew' | 'resting' | 'new' | 'lost' } {
  if (isGone) return { text: 'Lost to the dark', kind: 'lost' };
  if (inCrew) return { text: 'Going out tonight', kind: 'crew' };
  if (resting(G).includes(k) || G.heroes[k]) return { text: 'Resting in the hall', kind: 'resting' };
  return { text: 'Available to join', kind: 'new' };
}

function statsOf(G: BState, k: HeroId): StatBreakdown {
  const x = G.heroes[k];
  const size = sizeOf(G);
  const crewStrength = strength(G);

  if (!x) {
    return {
      healthNotes: [`Base ${RULES.health}`],
      fightNotes: crewStrength ? [`Crew +${crewStrength} when out`] : ['Before crew help'],
      carryNotes: [`Base ${size.carry}`],
      actionNotes: [`Base ${size.actions} per round`],
      debtNotes: [`Taken at ${LONG.takenAt}`],
      fightValue: 0,
      carryValue: size.carry,
      actionValue: size.actions,
      debtValue: RULES.debt,
      hp: RULES.health,
      maxHp: RULES.health,
      rank: rankOf(EMPTY_HERO),
      rankSteps: 0,
      totalSockets: sockets(EMPTY_HERO),
      filledShards: 0,
    };
  }

  const healthShards = x.shards?.filter(y => y === 'health').length ?? 0;
  const carryShards = x.shards?.filter(y => y === 'carry').length ?? 0;
  const fightShards = keen(x);
  const yearsSold = x.sold.filter(p => p === 'year').length;
  const scars = x.scars ?? 0;

  const healthNotes: string[] = [];
  if (x.meal) healthNotes.push(`Meal +${DEALS.meal}`);
  if (x.brawn) healthNotes.push(`Stone heart +${GIFT.brawn}`);
  if (k === 'B' && x.rank >= 2) healthNotes.push(`Wide Shoulders +${RANK.health}`);
  if (healthShards) healthNotes.push(`Shards +${healthShards}`);
  if (x.lent) healthNotes.push('Shared year −1');
  if (yearsSold) healthNotes.push(`Sold ${plural(yearsSold, 'year')}`);
  if (scars) healthNotes.push(`Debt ${plural(scars, 'scar')}`);
  if (!healthNotes.length) healthNotes.push(`Base ${RULES.health}`);

  const fightNotes: string[] = [];
  if (has(G, k, 'V')) fightNotes.push(`Vessa +${RULES.vessaBonus}`);
  if (x.favours?.includes('V')) fightNotes.push(`Favour +${DEALS.fight}`);
  if (x.devour) fightNotes.push(`Devour +${x.devour}`);
  if (crewStrength) fightNotes.push(`Crew +${crewStrength}`);
  if (borrowed(G, k)) fightNotes.push(`Borrowed Past +${RANK.fight}`);
  if (fightShards) fightNotes.push(`1st-fight shard +${fightShards}`);
  if (x.gift === 'S') fightNotes.push(`Crown +${GIFT.crown}`);
  if (!x.fought && x.sold.includes('nerve')) fightNotes.push(`No nerve −${COST.nerve}`);
  if (!x.fought && x.relics.includes('C')) fightNotes.push(`Plumb-Crown +${RELICS_DO.crown}`);
  if (k === 'H' && alone(G)) fightNotes.push(`Alone +${x.rank > 1 ? RANK.tall : HERO_DOES.tall}`);
  if (k === 'D' && x.rank > 1) fightNotes.push(`Nothing to Lose +${RANK.bold}`);
  if (!fightNotes.length) fightNotes.push('Before crew help');

  const carryNotes: string[] = [];
  if (x.gift === 'V2') carryNotes.push(`Gift +${GIFT.carry}`);
  if (x.gift === 'S2') carryNotes.push(`Gift +${GIFT.back}`);
  if (x.favours?.includes('S')) carryNotes.push(`Favour +${DEALS.carry}`);
  if (carryShards) carryNotes.push(`Shards +${carryShards}`);
  if (k === 'H' && x.rank > 0) carryNotes.push(`Born to It +${RANK.carry}`);
  if (x.sold.includes('strength')) carryNotes.push(`No strength −${COST.strength}`);
  if (!carryNotes.length) carryNotes.push(`Base ${size.carry}`);

  const actionNotes: string[] = [];
  if (x.gift === 'I3') actionNotes.push(`Gift +${GIFT.actions}`);
  if (x.favours?.includes('I')) actionNotes.push(`Rd 1 +${DEALS.actions}`);
  if (x.sold.includes('hour')) actionNotes.push(`Rd 1 −${COST.hour}`);
  if (k === 'Q') actionNotes.push(`Keeps ${x.rank > 0 ? RANK.bank : HERO_DOES.bank}`);
  if (!actionNotes.length) actionNotes.push('Per round');

  const bondPal = swornTo(G);
  const debtNotes: string[] = [];
  if (!x.debt) debtNotes.push('Owes nothing');
  else if (x.debt >= LONG.takenAt) debtNotes.push('Taken at dawn');
  else debtNotes.push(`Taken at ${LONG.takenAt}`);
  if (bondPal && (k === 'U' || k === bondPal)) {
    debtNotes.push(bondPal === 'U' ? 'Owes 1 free alone' : `Shared with ${shortName(k === 'U' ? bondPal : 'U')}`);
  } else if (x.max <= CHAPTER.least && x.debt) {
    debtNotes.push('Gods wait on health');
  }

  return {
    healthNotes,
    fightNotes,
    carryNotes,
    actionNotes,
    debtNotes,
    fightValue: own(G, k),
    carryValue: carry(G, k),
    actionValue: actionsOf(G, k),
    debtValue: x.debt,
    hp: x.hp,
    maxHp: x.max,
    rank: rankOf(x),
    rankSteps: x.rank,
    totalSockets: sockets(x),
    filledShards: x.shards?.length ?? 0,
  };
}

function rankTrack(k: HeroId, rankSteps: number, compact = false) {
  const baseRank = rankOf(EMPTY_HERO);
  const steps = RANKS[k];
  const nodes: HTMLElement[] = [
    h(
      'li',
      { class: 'hs-step done' },
      h('i', { class: 'hs-pip', 'aria-hidden': 'true' }),
      h('b', {}, `Rank ${baseRank}`),
      compact ? null : h('small', {}, 'Base'),
    ),
    ...steps.map((s, i) =>
      h(
        'li',
        { class: 'hs-step' + (i < rankSteps ? ' done' : ' locked') },
        h('i', { class: 'hs-pip', 'aria-hidden': 'true' }),
        h('b', {}, `Rank ${baseRank - i - 1}`),
        compact ? null : h('small', {}, s.name),
      ),
    ),
    h(
      'li',
      { class: 'hs-step locked future' },
      h('i', { class: 'hs-pip', 'aria-hidden': 'true' }),
      h('b', {}, `Rank ${baseRank - steps.length - 1}`),
      compact ? null : h('small', {}, 'Beyond Ring 3'),
    ),
  ];
  return h(
    'ol',
    {
      class: 'hs-track' + (compact ? ' compact' : ''),
      'aria-label': `Rank ${baseRank - rankSteps}. ${rankSteps} of ${steps.length} path steps unlocked. Step ${steps.length + 1} waits beyond Ring 3.`,
    },
    nodes,
  );
}

function socketGems(filled: number, total: number) {
  return h(
    'span',
    { class: 'sockets', 'aria-label': `${filled} of ${plural(total, 'shard socket')} filled` },
    Array.from({ length: total }, (_, i) => svg(GEM, 'gem' + (i < filled ? '' : ' empty'))),
  );
}

function soldSummary(k: HeroId, x: BHero | undefined): string {
  if (!x) return `${HERO[k].brief.replace(/\.$/, '')}. Starts at Rank ${rankOf(EMPTY_HERO)}, owing ${RULES.debt}.`;
  const parts: string[] = [x.nights ? `Lived ${plural(x.nights, 'night')}` : 'Has not been out yet'];
  if (x.relics.length) parts.push(`${plural(x.relics.length, 'relic')}`);
  if (x.gift) parts.push(GIFTS[x.gift].name);
  if (x.sold.length) parts.push(`${plural(x.sold.length, 'price')} paid`);
  if (x.rank) parts.push(RANKS[k].slice(0, x.rank).map(r => r.name).join(', '));
  return parts.join(' · ');
}

function statTile(label: string, value: string | Node, note: string, tone = '', extra?: Node | null) {
  return h(
    'div',
    { class: 'hs-stat' + (tone ? ' ' + tone : '') },
    h('span', { class: 'hs-stat-k' }, label),
    h('b', { class: 'hs-stat-v' }, value),
    extra ?? null,
    h('small', { class: 'hs-stat-n' }, note),
  );
}

/** Compact RPG quick strip shown in the Guild Hall room view beneath the 9 alcoves. */
export function renderQuickStrip(G: BState, k: HeroId, ctx: SheetContext): HTMLElement {
  const x = G.heroes[k];
  const st = statusLabel(G, k, ctx.isGone, ctx.inCrew);
  const info = statsOf(G, k);
  const debtTone = info.debtValue >= LONG.takenAt ? 'bad' : info.debtValue >= LONG.takenAt - 1 ? 'warn' : '';

  return h(
    'article',
    { class: `hs-quick ${st.kind}`, style: `--c:${HERO[k].colour}` },
    h('i', { class: 'hs-q-face', style: `background-image:url(${ctx.faceOf(k)})` }),
    h(
      'div',
      { class: 'hs-q-main' },
      h(
        'div',
        { class: 'hs-q-top' },
        h('span', { class: 'hs-badge ' + st.kind }, st.text),
        h('span', { class: 'hs-path' }, `Path of ${HERO[k].path}`),
        h('span', { class: 'hs-rank-pill' }, `Rank ${info.rank}`),
        x?.curse ? h('span', { class: 'bd-fate cursed' }, `Cursed ${x.curse}r`) : x?.bless ? h('span', { class: 'bd-fate blessed' }, `Blessed ${x.bless}r`) : null,
      ),
      h('h3', { class: 'hs-q-name' }, svg(MARK[k], 'mark'), heroName(k)),
      h(
        'div',
        { class: 'hs-q-stats' },
        h('span', { class: 'hs-pill' }, svg(HEART, 'heart'), h('b', {}, `${info.hp}/${info.maxHp}`)),
        h('span', { class: 'hs-pill' }, 'Fight ', h('b', {}, signed(info.fightValue))),
        h('span', { class: 'hs-pill' }, 'Carry ', h('b', {}, String(info.carryValue))),
        h('span', { class: 'hs-pill' }, 'Act ', h('b', {}, String(info.actionValue))),
        h('span', { class: 'hs-pill ' + debtTone }, 'Debt ', h('b', {}, `${info.debtValue}/${LONG.takenAt}`)),
        h('span', { class: 'hs-pill hs-pill-sock' }, socketGems(info.filledShards, info.totalSockets)),
      ),
      h('p', { class: 'hs-q-line' }, ctx.isGone ? 'The dark has them. Their record stays in the hall.' : soldSummary(k, x)),
    ),
    h(
      'div',
      { class: 'hs-q-acts' },
      h(
        'button',
        {
          class: 'bd-act main',
          'data-f': true,
          'data-key': 'sheet-open',
          onclick: () => ctx.onOpenSheet(k),
        },
        h('b', {}, 'Character sheet'),
        h('small', {}, `Rank ${info.rank} · powers & gear`),
      ),
      h(
        'button',
        {
          class: 'bd-act',
          'data-f': !!ctx.action || undefined,
          disabled: !ctx.action,
          'data-key': 'hall-' + k,
          onclick: () => { if (ctx.action) ctx.onMove(ctx.action, k); },
        },
        h('b', {}, ctx.actionLabel),
      ),
      ctx.canShard
        ? h(
            'button',
            {
              class: 'bd-act shard',
              'data-f': true,
              'data-key': 'shard-' + k,
              onclick: () => ctx.onShard(k),
            },
            h('b', {}, 'Give a shard', gemBadge(DEALS.shard)),
          )
        : null,
    ),
  );
}

/** Full RPG-style Character Dossier inside the Guild Hall. */
export function renderCharacterSheet(G: BState, k: HeroId, ctx: SheetContext): HTMLElement {
  const x = G.heroes[k];
  const st = statusLabel(G, k, ctx.isGone, ctx.inCrew);
  const info = statsOf(G, k);
  const pastSold = !!x?.sold.includes('past');
  const pastRestored = pastSold && k === 'L' && (x?.rank ?? 0) > 0;
  const pastIdx = PAST_POWER_INDEX[k];
  const debtTone = info.debtValue >= LONG.takenAt ? 'bad' : info.debtValue >= LONG.takenAt - 1 ? 'warn' : '';
  const legalRegains = x ? regains(G, k) : [];
  const canRegain = (what: Regain) => ctx.legal.find(a => a.type === 'regain' && a.hero === k && a.what === what);

  const regainLabel = (what: Regain) =>
    what === 'year'
      ? 'A year of life'
      : what === 'past'
        ? 'Their own past'
        : isFriend(what)
          ? `Memory of ${lowerHero(what)}`
          : PRICES[what].name;

  /* 1. Identity & Rank Header */
  const header = h(
    'header',
    { class: 'hs-head' },
    h('div', { class: 'hs-portrait' }, h('i', { style: `background-image:url(${ctx.portraitOf(k)})` })),
    h(
      'div',
      { class: 'hs-id' },
      h(
        'div',
        { class: 'hs-badges' },
        h('span', { class: 'hs-badge ' + st.kind }, st.text),
        h('span', { class: 'hs-path' }, `Path of ${HERO[k].path}`),
        x?.curse ? h('span', { class: 'bd-fate cursed' }, `Cursed ${x.curse}r`) : x?.bless ? h('span', { class: 'bd-fate blessed' }, `Blessed ${x.bless}r`) : null,
        h(
          'span',
          { class: 'hs-nights' },
          x ? (x.nights ? `Lived ${plural(x.nights, 'night')}` : 'Has not been out yet') : 'New recruit',
        ),
      ),
      h('h3', { class: 'hs-name' }, svg(MARK[k], 'mark'), heroName(k)),
      h('p', { class: 'hs-brief' }, HERO[k].brief),
      h(
        'div',
        { class: 'hs-rank-box' },
        h('div', { class: 'hs-rank-lead' }, h('b', { class: 'hs-rank-num' }, `Rank ${info.rank}`), h('small', {}, `${info.rankSteps} of ${RANKS[k].length} steps unlocked · Step ${RANKS[k].length + 1} waits beyond Ring 3`)),
        rankTrack(k, info.rankSteps, false),
      ),
    ),
    h(
      'div',
      { class: 'hs-head-acts' },
      h(
        'button',
        {
          class: 'bd-act',
          'data-f': !!ctx.action || undefined,
          disabled: !ctx.action,
          'data-key': 'hall-' + k,
          onclick: () => { if (ctx.action) ctx.onMove(ctx.action, k); },
        },
        h('b', {}, ctx.actionLabel),
      ),
      ctx.canShard
        ? h(
            'button',
            {
              class: 'bd-act shard',
              'data-f': true,
              'data-key': 'shard-' + k,
              onclick: () => ctx.onShard(k),
            },
            h('b', {}, 'Give a shard', gemBadge(DEALS.shard)),
          )
        : null,
      h(
        'button',
        {
          class: 'bd-act hs-close',
          'data-f': true,
          'data-key': 'sheet-close',
          onclick: () => ctx.onCloseSheet(k),
        },
        h('b', {}, 'Room view'),
      ),
    ),
  );

  /* 2. RPG Core Stats Bar */
  const debtPips = h(
    'span',
    { class: 'hs-debt-pips', role: 'img', 'aria-label': `${info.debtValue} of ${LONG.takenAt} debt` },
    Array.from({ length: LONG.takenAt }, (_, i) => h('i', { class: i < info.debtValue ? 'on' : '' })),
  );

  const statsBar = h(
    'section',
    { class: 'hs-stats', 'aria-label': 'Core stats' },
    statTile('Health', `${info.hp} / ${info.maxHp}`, info.healthNotes.join(' · '), info.hp <= 2 && !ctx.isGone ? 'bad' : '', heartRow(info.hp, info.maxHp)),
    statTile('Base fight bonus', signed(info.fightValue), info.fightNotes.join(' · '), info.fightValue > 0 ? 'good' : ''),
    statTile('Carry limit', String(info.carryValue), info.carryNotes.join(' · ')),
    statTile('Actions / round', String(info.actionValue), info.actionNotes.join(' · ')),
    statTile('Current debt', `${info.debtValue} / ${LONG.takenAt}`, info.debtNotes.join(' · '), debtTone, debtPips),
  );

  /* 3. Base Powers & Team Specialty */
  const powersSection = h(
    'section',
    { class: 'hs-card' },
    h('h4', {}, 'Base powers & team specialty'),
    h(
      'ul',
      { class: 'hs-power-list' },
      HERO[k].powers.map((p, i) => {
        const lost = pastSold && i === pastIdx && !pastRestored;
        const restored = pastRestored && i === pastIdx;
        return h(
          'li',
          { class: lost ? 'lost' : restored ? 'restored' : 'active' },
          h(
            'div',
            { class: 'hs-item-top' },
            h('b', {}, p.name),
            h(
              'span',
              { class: 'hs-tag ' + (lost ? 'bad' : restored ? 'good' : 'ok') },
              lost ? 'Lost · past sold' : restored ? `Restored · Rank ${rankOf(EMPTY_HERO) - 1}` : 'Active',
            ),
          ),
          h('p', {}, p.text),
          lost ? h('small', { class: 'hs-warn' }, `Buy back from Ilien for ${DEALS.back} gems to regain it.`) : null,
        );
      }),
      h(
        'li',
        { class: 'team' },
        h('div', { class: 'hs-item-top' }, h('b', {}, `Team: ${TEAM[k].name}`), h('span', { class: 'hs-tag team' }, 'Specialty')),
        h('p', {}, TEAM[k].text),
      ),
    ),
  );

  /* 4. Path / Rank Abilities */
  const ranksSection = h(
    'section',
    { class: 'hs-card' },
    h('h4', {}, `Path of ${HERO[k].path} · ranks`),
    h(
      'ul',
      { class: 'hs-rank-list' },
      RANKS[k].map((step, i) => {
        const unlocked = i < info.rankSteps;
        const targetRank = rankOf(EMPTY_HERO) - i - 1;
        return h(
          'li',
          { class: unlocked ? 'unlocked' : 'locked' },
          h(
            'div',
            { class: 'hs-item-top' },
            h('b', {}, unlocked ? step.name : [svg(LOCK, 'lock'), ' ', step.name]),
            h('span', { class: 'hs-tag ' + (unlocked ? 'good' : 'dim') }, unlocked ? `Rank ${targetRank} · Unlocked` : `Rank ${targetRank} · Locked`),
          ),
          h('p', {}, step.text),
          unlocked
            ? h('small', { class: 'hs-cost' }, `Quiet cost: ${step.price}`)
            : h('small', {}, 'Unlocks after opening a gate.'),
        );
      }),
      h(
        'li',
        { class: 'locked future' },
        h(
          'div',
          { class: 'hs-item-top' },
          h('b', {}, svg(LOCK, 'lock'), ' Step 3'),
          h('span', { class: 'hs-tag dim' }, `Rank ${rankOf(EMPTY_HERO) - RANKS[k].length - 1} · Beyond Ring 3`),
        ),
        h('p', {}, 'Waits beyond the Blank Archives. Not yet open in Ring 3.'),
      ),
    ),
  );

  /* 5. Shard Sockets */
  const shardList: (typeof SHARDS[number] | null)[] = Array.from(
    { length: info.totalSockets },
    (_, i) => x?.shards?.[i] ?? null,
  );
  const shardsSection = h(
    'section',
    { class: 'hs-card' },
    h(
      'div',
      { class: 'hs-card-head' },
      h('h4', {}, 'Shard sockets'),
      h('span', { class: 'hs-sub' }, `${info.filledShards} of ${info.totalSockets} filled`),
    ),
    h(
      'ul',
      { class: 'hs-socket-list' },
      shardList.map(sh =>
        sh
          ? h(
              'li',
              { class: 'filled' },
              svg(GEM, 'gem'),
              h('div', {}, h('b', {}, SHARD[sh].name), h('small', {}, `${SHARD[sh].text} · permanent`)),
            )
          : h(
              'li',
              { class: 'empty' },
              svg(GEM, 'gem empty'),
              h('div', {}, h('b', {}, 'Empty socket'), h('small', {}, `Costs ${DEALS.shard} gems from the chest`)),
            ),
      ),
    ),
    ctx.canShard
      ? h(
          'button',
          {
            class: 'bd-act shard hs-inline-btn',
            'data-f': true,
            'data-key': 'shard-inline-' + k,
            onclick: () => ctx.onShard(k),
          },
          h('b', {}, 'Socket a shard', gemBadge(DEALS.shard)),
          h('small', {}, 'Permanent upgrade from the chest'),
        )
      : null,
  );

  /* 6. Carried Relics */
  const relicsSection = h(
    'section',
    { class: 'hs-card' },
    h(
      'div',
      { class: 'hs-card-head' },
      h('h4', {}, 'Carried relics'),
      x?.relics.length ? h('span', { class: 'hs-sub' }, `${load(x)} / ${RULES.capacity} weight`) : null,
    ),
    x?.relics.length
      ? h(
          'ul',
          { class: 'hs-relic-list' },
          x.relics.map((r: RelicId) => {
            const matched = fits(G, k, r);
            const crownMatch = matched && RELIC[r].match !== k && k === 'H';
            return h(
              'li',
              { class: matched ? 'matched' : '' },
              h(
                'div',
                { class: 'hs-item-top' },
                h('b', {}, RELICS[r].name),
                h(
                  'span',
                  { class: 'hs-tag ' + (matched ? 'good' : 'dim') },
                  crownMatch ? 'Matched · Crown' : matched ? 'Matched' : `Size ${RELIC[r].size}`,
                ),
              ),
              h('p', {}, matched ? RELICS[r].match : RELICS[r].other),
            );
          }),
        )
      : h('p', { class: 'hs-empty' }, x ? 'Carrying no relics.' : 'Starts with no relics.'),
  );

  /* 7. Tonight's Deals & What Was Sold */
  const soldItems: { key: string; what: Regain; title: string; detail: string; count: number }[] = [];
  if (x) {
    const years = x.sold.filter(p => p === 'year').length;
    if (years) soldItems.push({ key: 'year', what: 'year', title: years > 1 ? `${years} years of life` : 'A year of life', detail: `Lost ${plural(years, 'health')} for good`, count: years });
    if (x.sold.includes('past')) soldItems.push({ key: 'past', what: 'past', title: 'Their own past', detail: pastRestored ? 'Forget Me restored at Rank 8' : POWER[k], count: 1 });
    const seenPrices = new Set<Price>();
    for (const p of x.sold) {
      if (p === 'year' || p === 'past' || isFriend(p) || seenPrices.has(p)) continue;
      seenPrices.add(p);
      const count = x.sold.filter(y => y === p).length;
      soldItems.push({ key: p, what: p, title: count > 1 ? `${PRICES[p].name} ×${count}` : PRICES[p].name, detail: thirdPerson(PRICES[p].text), count });
    }
    const seenFriends = new Set<HeroId>();
    for (const p of x.sold) {
      if (!isFriend(p) || seenFriends.has(p)) continue;
      seenFriends.add(p);
      soldItems.push({ key: p, what: p, title: `Memory of ${lowerHero(p)}`, detail: 'Cannot help, guard, trade, or share debt with them', count: 1 });
    }
  }

  const dealsSection = h(
    'section',
    { class: 'hs-card hs-deals' },
    h('h4', {}, 'Tonight’s deals & what was sold'),
    h(
      'div',
      { class: 'hs-deals-grid' },
      h(
        'div',
        { class: 'hs-deal-col' },
        h('span', { class: 'hs-mini-head' }, 'Active god gift'),
        x?.gift
          ? h(
              'div',
              { class: 'hs-deal-item active', style: x.god ? `--gc:${GOD[x.god].colour}` : '' },
              h('b', {}, GIFTS[x.gift].name, x.god ? h('small', {}, ` · ${GOD[x.god].name}`) : null),
              h('p', {}, GIFTS[x.gift].text),
              x.lent ? h('small', {}, 'Friends share tonight’s year price.') : null,
            )
          : h('p', { class: 'hs-empty' }, ctx.inCrew ? 'No gift bought tonight.' : 'Not out tonight.'),
        h('span', { class: 'hs-mini-head' }, 'Bought favours'),
        x?.favours?.length
          ? h(
              'ul',
              { class: 'hs-favour-list' },
              x.favours.map(g =>
                h('li', {}, h('b', {}, FAVOURS[g].name, h('small', {}, ` · ${GOD[g].name}`)), h('p', {}, FAVOURS[g].text)),
              ),
            )
          : h('p', { class: 'hs-empty' }, 'No favours bought tonight.'),
      ),
      h(
        'div',
        { class: 'hs-deal-col' },
        h('span', { class: 'hs-mini-head' }, 'Sold to the gods'),
        soldItems.length
          ? h(
              'ul',
              { class: 'hs-sold-list' },
              soldItems.map(item => {
                const act = canRegain(item.what);
                const infoRegain = legalRegains.find(r => r.what === item.what);
                return h(
                  'li',
                  {},
                  h('div', {}, h('b', {}, item.title), h('p', {}, item.detail), infoRegain ? h('small', {}, `Buy back from ${GOD[infoRegain.god].name} for ${plural(DEALS.back, 'gem')}`) : null),
                  act
                    ? h(
                        'button',
                        {
                          class: 'bd-act favour hs-regain',
                          'data-f': true,
                          'data-key': 'regain-' + item.key,
                          onclick: () => ctx.onRegain(act, k, regainLabel(item.what)),
                        },
                        h('b', {}, 'Buy back', gemBadge(DEALS.back)),
                      )
                    : null,
                );
              }),
            )
          : h('p', { class: 'hs-empty' }, 'Nothing sold to the gods.'),
        x?.scars ? h('p', { class: 'hs-scar-note' }, `${plural(x.scars, 'debt scar')} (−${x.scars} max health). A bright morning heals one when debt is 0.`) : null,
      ),
    ),
  );

  return h(
    'div',
    { class: `hs-sheet ${st.kind}`, style: `--c:${HERO[k].colour}`, role: 'region', 'aria-label': `${heroName(k)} character sheet` },
    header,
    statsBar,
    h('div', { class: 'hs-grid' }, powersSection, ranksSection, shardsSection, relicsSection),
    dealsSection,
  );
}
