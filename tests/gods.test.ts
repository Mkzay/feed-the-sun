import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, DEALS, GIFT, PRICE, actionsOf, bonus, carry, coming, favourCost, foretold, hero, law, legal, newBoard, oddsAt, offer, openGods, play, regains, route, spited, type BAction, type BEvent, type BState } from '../src/engine/board.ts';
import { MARKET, nextTo, pathTo } from '../src/engine/board-map.ts';
import { ALL_GODS, GODS, HEROES } from '../src/engine/rules.ts';
import type { GiftId, GodId, HeroId, Price } from '../src/engine/types.ts';

/** The Market with these shrines open, and this gift on sale at each of them. */
const market = (gifts: GiftId[], crew: HeroId[] = ['R', 'B'], seed = 7) => { const s = newBoard(seed, crew); s.shrines = gifts.map(g => g[0] as GodId); for (const g of gifts) s.offers[g[0] as GodId] = [g]; return s; };
/** Buys the gift for the first hero and goes out. */
const with_ = (gift: GiftId, change: (s: BState) => void = () => {}, crew: HeroId[] = ['R', 'B'], seed = 7) => { let s = market([gift], crew, seed); s = play(s, { type: 'buy', hero: crew[0], god: gift[0] as GodId, pay: 'year' }).state; s = play(s, { type: 'setOut' }).state; change(s); return s; };
const sold = (price: Price, crew: HeroId[] = ['R', 'B']) => { const s = newBoard(7, crew); s.heroes[crew[0]]!.sold.push(price); return play(s, { type: 'setOut' }).state; };
const acts = (s: BState, type: string, k?: HeroId) => legal(s).filter(a => a.type === type && (!k || ('hero' in a && a.hero === k)));
/** Tries different dice until something is true. */
const until = (s: BState, a: BAction, yes: (r: { state: BState; events: BEvent[] }) => boolean) => { for (let i = 1; i < 600; i++) { const r = play({ ...structuredClone(s), seed: i * 7919 } as BState, a); if (yes(r)) return r; } throw new Error('never happened'); };
const happened = (type: string) => (r: { events: BEvent[] }) => r.events.some(e => e.type === type);
const nextNight = (s: BState) => { s.phase = 'dawn'; s.sun = 'bright'; s.dawn = { rose: null } as never; return play(s, { type: 'nextNight' }).state; };

test('the first night is always the same three shrines, and later nights bring three others', () => {
  let s = newBoard(4, ['R', 'B']); assert.deepEqual(openGods(s), GODS); const met = new Set<GodId>();
  for (let i = 0; i < 12; i++) { const last = openGods(s); s = nextNight(s); const now = openGods(s); assert.equal(now.length, 3); assert.equal(new Set(now).size, 3); assert.ok(now.every(g => !last.includes(g))); now.forEach(g => met.add(g)); const buys = new Set(acts(s, 'buy').map(a => a.type === 'buy' ? a.god : '')); assert.ok([...buys].every(g => now.includes(g as GodId))); }
  assert.equal(met.size, ALL_GODS.length);
});
test('the first time a god opens they sell their usual gift, and never the same one twice running', () => {
  let s = newBoard(9, ['R', 'B']); const had: Partial<Record<GodId, GiftId>> = { V: 'V', A: 'A', I: 'I' };
  for (let i = 0; i < 25; i++) { s = nextNight(s); for (const g of openGods(s)) { const x = offer(s, g); had[g] ? assert.notEqual(x, had[g]) : assert.equal(x, g); had[g] = x; } }
});
test('a game saved before there were nine gods still has its three', () => { const s = newBoard(3, ['R']); delete s.shrines; assert.deepEqual(openGods(s), GODS); assert.ok(acts(s, 'buy').length); assert.equal(openGods(nextNight(s)).length, 3); });
test('the new gods take a year or their own price, and nothing else', () => {
  for (const g of ALL_GODS.filter(g => PRICE[g])) { const s = market([g], ['R']), pays = acts(s, 'buy').map(a => a.type === 'buy' ? a.pay : ''); assert.deepEqual([...pays].sort(), ['year', PRICE[g]].sort()); const t = play(s, { type: 'buy', hero: 'R', god: g, pay: PRICE[g]! }).state; assert.equal(hero(t, 'R').max, hero(s, 'R').max); assert.equal(hero(t, 'R').gift, g); }
});
test('the same thing can’t be sold twice, but a word always can', () => {
  for (const g of ALL_GODS.filter(g => PRICE[g])) { const s = market([g]); s.heroes.R!.sold.push(PRICE[g]!); assert.equal(acts(s, 'buy', 'R').some(a => a.type === 'buy' && a.pay === PRICE[g]), PRICE[g] === 'word'); }
  const s = market(['O']), was = hero(s, 'R').debt, t = play(s, { type: 'buy', hero: 'R', god: 'O', pay: 'word' }).state; assert.equal(hero(t, 'R').debt, was + 2); assert.deepEqual(hero(t, 'R').sold, []);
});
test('what each price does', () => {
  const none = play(newBoard(7, ['R', 'B']), { type: 'setOut' }).state, spot = '1:3', usual = oddsAt(none, spot, 'R');
  const s = oddsAt(sold('shadow'), spot, 'R'); assert.equal(s.enemy, usual.enemy + 1); assert.ok(s.gems > s.enemy);
  const n = sold('nerve'); assert.equal(bonus(n, 'R'), bonus(none, 'R') - 1); hero(n, 'R').fought = true; assert.equal(bonus(n, 'R'), bonus(none, 'R'));
  assert.equal(carry(sold('strength'), 'R'), carry(none, 'R') - 1); const h = play(play(market(['N']), { type: 'buy', hero: 'R', god: 'N', pay: 'hour' }).state, { type: 'setOut' }).state; assert.equal(hero(h, 'R').actions, hero(none, 'R').actions - 1); h.round = 2; assert.equal(actionsOf(h, 'R'), actionsOf(none, 'R'));
});
test('sold luck turns only the first 6 of a night into a 5', () => {
  const s = sold('luck'); hero(s, 'R').at = '1:4'; const r = until(s, { type: 'search', hero: 'R' }, happened('unlucky')); assert.ok(r.events.some(e => e.type === 'roll' && e.value === 5)); assert.ok(hero(r.state, 'R').unlucky);
});
test('a full chest buys any price back from the god who took it, even when that shrine is closed', () => {
  const s = newBoard(7, ['R', 'B']); s.heroes.R!.sold.push('shadow', 'luck', 'strength'); s.chapter!.chest!.gems = DEALS.back; assert.deepEqual(regains(s, 'R').map(r => r.god), ['G', 'T', 'S']); assert.ok(!openGods(s).includes('T'));
  const a = legal(s).find(a => a.type === 'regain' && a.what === 'luck')!; const t = play(s, a).state; assert.deepEqual(hero(t, 'R').sold, ['shadow', 'strength']); assert.equal(t.chapter!.chest!.gems, 0);
});
test('buying from a god makes the rival’s favours dearer tonight, and Nora hates nobody', () => {
  const s = market(['K', 'T', 'N']); s.chapter!.chest!.mood = 'N'; const was = favourCost(s, 'T'), t = play(s, { type: 'buy', hero: 'R', god: 'K', pay: 'year' }).state; assert.equal(favourCost(t, 'T'), was + 1); assert.equal(spited(t, 'N'), false); assert.equal(favourCost(t, 'N'), favourCost(s, 'N'));
});
test('Maren shows what is next to you, and it is what the search finds', () => {
  const s = with_('G'), first = nextTo(MARKET)[0]; assert.ok(foretold(s, first, 'R')); for (let seed = 1; seed < 40; seed++) { let t = with_('G', () => {}, ['R', 'B'], seed); t = play(t, { type: 'walk', hero: 'R', to: first }).state; const said = foretold(t, first, 'R')!, r = play(t, { type: 'search', hero: 'R' }), roll = r.events.find(e => e.type === 'roll'); assert.equal(roll?.type === 'roll' && roll.found, { enemy: 'enemy', nothing: 'nothing', gems: 'glow', relic: 'glow' }[said]); assert.equal(foretold(r.state, first, 'R'), null); }
});
test('Maren’s other gifts: home for 1 action, and nothing follows you', () => {
  const s = with_('G2', s => { hero(s, 'R').at = '1:17'; hero(s, 'R').actions = 1; }); assert.equal(route(s, 'R', MARKET)!.cost, 1); assert.ok(acts(s, 'walk', 'R').some(a => a.type === 'walk' && a.to === MARKET)); assert.ok(play(s, { type: 'walk', hero: 'R', to: MARKET }).state.heroes.R!.at === MARKET);
  const chased = (gift: GiftId) => { const t = with_(gift, s => { hero(s, 'R').at = '1:4'; s.awake = ['1:3']; s.round = 3; }, ['R']); return coming(t).some(x => x.type === 'hunt'); }; assert.ok(chased('V')); assert.ok(!chased('G3'));
});
test('Bram: a bolted place keeps enemies out for one round', () => {
  const s = with_('K', s => { hero(s, 'R').at = '1:4'; s.awake = ['1:3']; s.round = 3; }, ['R']); assert.ok(coming(s).some(x => x.type === 'hunt')); const n = hero(s, 'R').actions, t = play(s, { type: 'bolt', hero: 'R' }).state; assert.equal(hero(t, 'R').actions, n); assert.ok(!coming(t).some(x => x.type === 'hunt' && x.to === '1:4')); assert.ok(!acts(t, 'bolt').length); assert.deepEqual(play(t, { type: 'endRound' }).state.bolts, []);
});
test('Bram: the first 2 enemies stay asleep, and the strongbox never opens', () => {
  const s = with_('K2', s => { hero(s, 'R').at = '1:3'; }), r = until(s, { type: 'search', hero: 'R' }, happened('latched')); assert.deepEqual(r.state.awake, []); assert.equal(hero(r.state, 'R').latch, GIFT.latch - 1);
  const fallen = (gift: GiftId) => play(with_(gift, s => { Object.assign(hero(s, 'R'), { at: '1:4', gems: 3, hp: 0 }); Object.assign(hero(s, 'B'), { at: MARKET, home: true, gems: 1 }); }), { type: 'endRound' }).state;
  for (const [gift, keeps] of [['V', 0], ['K3', 3]] as [GiftId, number][]) { const t = fallen(gift); assert.equal(t.phase, 'choose'); assert.equal(t.choosing!.pool, 1 + keeps); }
});
test('Tamsin: farther, past enemies, and a cheaper first walk', () => {
  const far = pathTo(MARKET, '1:17')!.length; assert.ok(route(with_('T'), 'R', '1:17')!.cost < route(with_('V'), 'R', '1:17')!.cost, `${far} places`);
  const block = (gift: GiftId) => with_(gift, s => { hero(s, 'R').at = '1:4'; s.awake = nextTo('1:4').filter(x => x !== MARKET); }); assert.equal(route(block('V'), 'R', '1:17'), null); assert.ok(route(block('T2'), 'R', '1:17'));
  let s = with_('T3'); const to = nextTo(MARKET)[0], n = hero(s, 'R').actions; s = play(s, { type: 'walk', hero: 'R', to }).state; assert.equal(hero(s, 'R').actions, n); s = play(s, { type: 'walk', hero: 'R', to: MARKET }).state; assert.ok(hero(s, 'R').actions < n || hero(s, 'R').home);
});
test('Oswin: a win pays a debt, and the runner takes gems home once', () => {
  const s = with_('O', s => { hero(s, 'R').at = '1:4'; hero(s, 'R').debt = 3; s.awake = ['1:4']; }), r = until(s, { type: 'fight', hero: 'R' }, happened('fightWon')); assert.equal(hero(r.state, 'R').debt, 2);
  const p = with_('O3', s => { hero(s, 'R').at = '1:4'; hero(s, 'R').gems = 5; }), t = play(p, { type: 'post', hero: 'R' }).state; assert.equal(hero(t, 'R').gems, 2); assert.equal(t.chapter!.finds!.sent, 3); assert.ok(!acts(t, 'post').length);
});
test('Oswin: 2 more gems for a good bag', () => {
  const end = (gift: GiftId, gems: number) => { const s = with_(gift); for (const k of s.crew) Object.assign(hero(s, k), { at: MARKET, home: true, gems: 0 }); hero(s, 'R').gems = gems; return play(s, { type: 'endRound' }).state.choosing!.pool; }; assert.equal(end('O2', 3), 5); assert.equal(end('O2', 2), 2); assert.equal(end('V', 3), 3);
});
test('Nora: the dark waits once', () => {
  const dark = (s: BState) => { s.edge = 1; s.sun = 'out'; s.round = 20; hero(s, 'R').at = '1:4'; return s; }; const s = dark(with_('N', () => {}, ['R'])); assert.ok(hero(s, 'R').waits); const r = play(s, { type: 'endRound' }); assert.ok(happened('seaHeld')(r)); assert.ok(!hero(r.state, 'R').waits); assert.equal(r.state.edge, 1); assert.ok(!happened('seaHeld')(play(r.state, { type: 'endRound' })));
});
test('Nora: two more tries at a failed fight, and spare actions', () => {
  const s = with_('N2', s => { hero(s, 'R').at = '1:4'; s.awake = ['1:4']; }), t = until(s, { type: 'fight', hero: 'R' }, r => r.state.phase === 'fight').state; assert.ok(acts(t, 'again').length); assert.equal(hero(play(t, { type: 'again' }).state, 'R').again, GIFT.again - 1);
  const a = with_('N3'), n = hero(a, 'R').actions, b = play(a, { type: 'spare', hero: 'R' }).state; assert.equal(hero(b, 'R').actions, n + GIFT.spare); assert.ok(!acts(b, 'spare').length); hero(a, 'R').actions = 0; assert.ok(acts(a, 'spare').length, 'also with nothing left');
});
test('Simeon: a crown for two, a strong back, and a heart for one night', () => {
  const side = (gift: GiftId) => with_(gift, s => { hero(s, 'R').at = hero(s, 'B').at = '1:4'; s.awake = ['1:4']; }); assert.equal(bonus(side('S'), 'R'), bonus(side('T'), 'R') + 1); assert.equal(bonus(side('S'), 'B'), bonus(side('T'), 'B') + 1);
  assert.equal(carry(with_('S2'), 'R'), carry(with_('T'), 'R') + GIFT.back);
  const s = market(['S3']), max = hero(s, 'R').max, t = play(s, { type: 'buy', hero: 'R', god: 'S', pay: 'strength' }).state; assert.equal(hero(t, 'R').max, max + GIFT.brawn); assert.equal(hero(t, 'R').hp, max + GIFT.brawn); let u = play(t, { type: 'setOut' }).state; for (const k of u.crew) Object.assign(hero(u, k), { at: MARKET, home: true, gems: 9 }); u = play(u, { type: 'endRound' }).state; while (u.phase === 'choose') u = play(u, legal(u).find(a => a.type === 'pay') ?? { type: 'finish' }).state; assert.equal(hero(u, 'R').max, max - (hero(u, 'R').debt ? 1 : 0));
});
test('every favour does what it says', () => {
  const buy = (god: GodId) => { const s = market([god]); s.chapter!.chest!.gems = 6; return play(s, { type: 'favour', hero: 'R', god }).state; };
  assert.equal(Object.keys(buy('G').shown!).length, DEALS.shows); assert.equal(hero(buy('K'), 'R').latch, 1); assert.ok(hero(buy('T'), 'R').swift); assert.deepEqual(hero(buy('O'), 'R').favours, ['O']); assert.equal(hero(buy('N'), 'R').spare, DEALS.spare); assert.equal(carry(buy('S'), 'R'), carry(newBoard(7, ['R', 'B']), 'R') + DEALS.carry);
});
test('whole nights with every gift, played at random, never break', () => {
  const all = ALL_GODS.flatMap(g => [g, `${g}2`, `${g}3`] as GiftId[]); let seed = 1; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor(seed / 65536) % n; };
  for (const [i, gift] of [...all, ...all, ...all].entries()) { const crew = HEROES.slice(0, 1 + (i % 3)); let s = market([gift], crew, i + 1); for (let n = 0; n < 1500 && s.night < 4 && s.phase !== 'end'; n++) { const L = legal(s); assert.ok(L.length, `${gift} ${s.phase}`); const buys = L.filter(a => a.type === 'buy' || a.type === 'favour' || a.type === 'spare' || a.type === 'bolt' || a.type === 'post' || a.type === 'again'), pickFrom = buys.length && rnd(3) ? buys : L; s = play(s, pickFrom[rnd(pickFrom.length)]).state; for (const k of s.crew) { const h = hero(s, k); assert.ok(h.actions >= 0 && h.gems >= 0 && h.debt >= 0 && h.hp <= h.max, `${gift} ${JSON.stringify(h)}`); } } }
  assert.ok(BOARD.stride && law(newBoard(1, ['R'])));
});
