import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, GIFT, OMENS, RANK, actionsOf, bonus, carry, kindTo, law, offer, own, prize, risers, coming, goal, hero, legal, lit, mend, threeNights, oddsAt, play, possible, result, route, sunFrom, sunNeeds, up, type BState, type Sun } from '../src/engine/board.ts';
import { LINKS, MARKET, NEXT, SPOTS, inRing, ringOf, steps } from '../src/engine/board-map.ts';
import { RULES } from '../src/engine/rules.ts';
import type { GiftId, HeroId, OmenId } from '../src/engine/types.ts';
export const CREWS: HeroId[][] = [['R'], ['B'], ['L'], ['R', 'B'], ['R', 'L'], ['B', 'L'], ['R', 'B', 'L']];
const rng = (n: number) => () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
const dive = (seed: number, crew: HeroId[]) => { let s = threeNights(seed, crew); while (s.phase === 'bargain') s = play(s, { type: 'setOut' }).state; return s; };
test('the board joins up: 27, 34 and 41 places, and every one can be reached', () => {
  assert.deepEqual([1, 2, 3].map(r => inRing(r).length), [27, 34, 41]);
  for (const s of SPOTS) { assert.ok(NEXT[s.id].length, s.id); assert.ok(steps(MARKET, s.id) <= 15, s.id + ' is ' + steps(MARKET, s.id)); }
  for (const l of LINKS) assert.ok(Math.abs(ringOf(l.a) - ringOf(l.b)) === (l.kind === 'stairs' ? 1 : 0));
});
function check(s: BState) {
  for (const k of s.crew) { const h = hero(s, k); assert.ok(h.hp >= 0 && h.hp <= h.max); assert.ok(h.gems >= 0 && h.gems <= carry(s, k)); assert.ok(h.actions >= 0 && h.actions <= actionsOf(s, k)); assert.ok(h.rank >= 0 && h.rank <= RANK.steps); assert.ok(h.debt >= 0); if (h.back) { assert.equal(hero(s, h.back).at, h.at); assert.equal(hero(s, h.back).hp, 0); } if (!h.lost && !h.home) assert.ok(ringOf(h.at) <= s.edge, 'nobody stands where the dark has been'); }
  assert.equal(new Set(s.awake).size, s.awake.length, 'one enemy to a place'); assert.ok(!s.awake.includes(MARKET)); assert.ok(s.gems[1] >= 0 && s.gems[2] >= 0 && s.round <= 20); assert.ok(s.night >= 1 && s.night <= BOARD.nights && s.rises <= BOARD.rises); assert.ok(s.edge >= Math.min(lit(s), 3) || s.phase === 'choose' || s.phase === 'dawn' || s.phase === 'end', 'the dark never takes a lit ring');
}
for (const crew of CREWS) test(`700 random games with ${crew.join('')} always finish and never break a rule`, () => {
  for (let g = 0; g < 700; g++) { const r = rng(g + 1); let s = threeNights(g, crew), n = 0; while (s.phase !== 'end') { const a = legal(s); assert.ok(a.length, 'no dead ends in ' + s.phase); s = play(s, a[Math.floor(r() * a.length)]).state; check(s); assert.ok(n++ < 5000); } result(s); }
});
test('the warning before a round ends is always right', () => {
  for (let g = 0; g < 900; g++) { const r = rng(g + 77); let s = threeNights(g, CREWS[g % 7]), n = 0; while (s.phase !== 'end' && n++ < 400) { const a = legal(s), pick = a[Math.floor(r() * a.length)]; if (pick.type === 'endRound') { const said = coming(s), { state, events } = play(s, pick); if (state.phase !== 'pain') { const saw = events.slice(0, events.findIndex(e => e.type === 'roll')); assert.deepEqual(said.filter(x => x.type === 'strike').map(x => x.hero), saw.filter(e => e.type === 'strikes').map(e => e.hero)); assert.deepEqual(said.filter(x => x.type === 'hunt').map(x => x.to), saw.filter(e => e.type === 'hunts').map(e => e.to)); assert.deepEqual(said.filter(x => x.type === 'light').map(x => x.hero), saw.filter(e => e.type === 'light').map(e => e.hero)); } s = state; } else s = play(s, pick).state; } }
});
test('in the Market anyone can buy in any order, once each, and the crew leaves when it wants to', () => {
  let s = threeNights(2, ['R', 'B', 'L']); s = play(s, { type: 'buy', hero: 'L', god: 'A', pay: 'year' }).state; assert.equal(s.phase, 'bargain'); assert.equal(hero(s, 'L').god, 'A'); assert.ok(!legal(s).some(a => a.type === 'buy' && (a.hero === 'L' || a.god === 'A')));
  s = play(s, { type: 'buy', hero: 'R', god: 'V', pay: 'memory', forget: 'B' }).state; assert.equal(s.phase, 'bargain'); s = play(s, { type: 'setOut' }).state; assert.equal(s.phase, 'dive'); assert.equal(hero(s, 'B').god, null);
});
test('one hero gets four actions, two get three, three get two', () => { for (const [crew, n] of [[['R'], 4], [['R', 'B'], 3], [['R', 'B', 'L'], 2]] as [HeroId[], number][]) assert.equal(hero(dive(1, crew), 'R').actions, n); });
test('one action walks two places, and nobody walks past an enemy', () => {
  let s = dive(1, ['R', 'B']); s = play(s, { type: 'walk', hero: 'R', to: '1:0' }).state; assert.equal(hero(s, 'R').actions, 2);
const can = (to: string) => legal(s).some(a => a.type === 'walk' && a.hero === 'R' && a.to === to), cost = (to: string) => route(s, 'R', to)?.cost ?? Infinity;
  s.awake = []; assert.equal(steps('1:0', '1:18'), 2); assert.ok(can('1:18')); assert.equal(cost('1:18'), 1);
  s.awake = ['1:2']; assert.ok(can('1:2'), 'you can walk up to an enemy'); assert.ok(cost('1:18') > 1, 'but not through it');
});
test('an awake enemy follows a hero who is close', () => { let s = dive(3, ['R']); s = play(s, { type: 'walk', hero: 'R', to: '1:0' }).state; s.awake = ['1:2']; s = play(s, { type: 'endRound' }).state; assert.deepEqual(s.awake, ['1:0']); assert.equal(hero(s, 'R').hp, 6); const next = coming(s)[0]; assert.equal(next.type, 'strike'); });
test('a place never promises more gems than its ring has left', () => { const s = dive(4, ['R']); s.gems[1] = 1; for (const x of inRing(1)) assert.equal(oddsAt(s, x.id).finds, 1); });
test('the crew is told when the goal is out of reach', () => { const s = dive(4, ['R']); assert.equal(possible(s), Infinity); s.edge = 1; s.gems[1] = 0; assert.equal(possible(s), Infinity); s.edge = 0; assert.equal(possible(s), 0); });
test('friends on the same place help, unless one was sold', () => {
  let s = dive(5, ['R', 'B']); for (const k of ['R', 'B'] as const) s = play(s, { type: 'walk', hero: k, to: '1:0' }).state; s.awake = ['1:0'];
  const roll = (x: BState) => play(x, { type: 'fight', hero: 'R' }).events.find(e => e.type === 'roll') as { bonus: number }; assert.equal(roll(s).bonus, BOARD.help); hero(s, 'R').sold.push('B'); assert.equal(roll(s).bonus, 0);
});
test('a fallen hero can be carried home, slowly', () => {
  let s = dive(6, ['R', 'B']); for (const k of ['R', 'B'] as const) s = play(s, { type: 'walk', hero: k, to: '1:0' }).state; hero(s, 'R').hp = 0; s = play(s, { type: 'lift', hero: 'B', friend: 'R' }).state; assert.ok(!legal(s).some(a => a.type === 'walk' && a.to === MARKET)); s = play(s, { type: 'walk', hero: 'B', to: '1:4' }).state; assert.equal(hero(s, 'R').at, '1:4');
  s = play(s, { type: 'endRound' }).state; if (s.phase === 'pain') s = play(s, { type: 'skipPain' }).state; s = play(s, { type: 'walk', hero: 'B', to: MARKET }).state; assert.ok(hero(s, 'R').home && !hero(s, 'R').lost); assert.equal(s.phase, 'choose');
});
test('the numbers the Rules show are real', () => { assert.equal(RULES.debt, 2); assert.ok(up(dive(1, ['L']), 'L')); });
/** A night with the sun at a chosen stage, one hero standing somewhere, and the dark certain to come in. */
const night = (sun: Sun, at: string, crew: HeroId[] = ['R'], late = true) => { const s = dive(8, crew); s.sun = sun; s.open = 3; s.awake = []; if (late) s.round = 11; for (const k of crew) Object.assign(hero(s, k), { at, gems: 4 }); return s; };
const end = (s: BState) => { let x = play(s, { type: 'endRound' }); if (x.state.phase === 'pain') x = play(x.state, { type: 'skipPain' }); return x; };
test('a lit ring costs no gems for light, and an unlit one does', () => {
  for (const [sun, at, burns] of [['bright', '2:1', 0], ['bright', '3:1', 1], ['dimming', '1:5', 0], ['dimming', '2:1', 1], ['guttering', '1:5', 1]] as [Sun, string, number][]) { const s = night(sun, at, ['R'], false); assert.equal(coming(s).filter(x => x.type === 'light').length, burns, sun + ' ' + at); assert.equal(hero(end(s).state, 'R').gems, 4 - burns, sun + ' ' + at); }
});
test('the dark never takes a ring the sun is lighting', () => {
  let s = night('bright', '2:1'); let x = end(s); assert.equal(x.state.edge, 2); assert.ok(x.events.some(e => e.type === 'seaRises' && e.ring === 3)); x = end(x.state); assert.equal(x.state.edge, 2); assert.ok(x.events.some(e => e.type === 'lightHolds' && !e.last)); assert.equal(hero(x.state, 'R').gems, 4); assert.equal(hero(x.state, 'R').hp, 6);
  s = night('guttering', '1:5'); s.edge = 1; s.rises = 2; x = end(s); assert.ok(x.events.some(e => e.type === 'swept')); assert.equal(x.state.choosing!.pool, 0);
});
test('when the night ends, everyone standing in the light walks home with what they carry', () => { const s = night('dimming', '1:5', ['R', 'L']); s.edge = 1; s.rises = 2; const x = end(s); assert.equal(x.state.phase, 'choose'); assert.equal(x.state.choosing!.pool, 8); });
test('a hero who falls in the light is found in the morning with empty hands; beyond it, they are lost', () => {
  const s = night('dimming', '1:5', ['R', 'L']); s.edge = 1; s.rises = 2; hero(s, 'L').hp = 0; let x = end(s); assert.ok(!hero(x.state, 'L').lost); assert.equal(x.state.choosing!.pool, 4); const t = night('dimming', '2:1', ['R', 'L']); t.edge = 2; t.rises = 1; hero(t, 'L').hp = 0; x = end(t); assert.ok(hero(x.state, 'L').lost);
});
test('what the sun is fed decides how far it lights the next night', () => {
  assert.deepEqual([0, 1, 3, 4, 7, 9].map(n => sunFrom(n, 7)), ['out', 'guttering', 'guttering', 'dimming', 'bright', 'bright']);
  let s = night('dimming', '1:5'); s.edge = 1; s.rises = 2; hero(s, 'R').gems = 9; s = end(s).state; assert.equal(sunNeeds(s), 7); for (let i = 0; i < 7; i++) s = play(s, { type: 'burn' }).state; s = play(s, { type: 'pay', hero: 'R' }).state; s = play(s, { type: 'finish' }).state;
  assert.equal(s.phase, 'dawn'); assert.equal(s.sun, 'bright'); assert.deepEqual(s.dawn!.toll, ['R']); s = play(s, { type: 'nextNight' }).state; assert.equal(s.night, 2); assert.equal(s.open, 2, 'the gate inside the light stays open'); assert.equal(sunNeeds(s), 8 + law(s).burns); assert.equal(goal(s).debts, 1 + law(s).debt); assert.equal(hero(s, 'R').max, 5); assert.equal(hero(s, 'R').hp, 5);
});
test('a sun that is fed nothing goes out, and the city falls', () => { let s = night('dimming', '1:5'); s.edge = 1; s.rises = 2; s = play(end(s).state, { type: 'finish' }).state; assert.equal(s.phase, 'end'); assert.ok(!result(s).lives); });
test('a hero who owes four at dawn is taken, and the others go on without them', () => { let s = night('dimming', '1:5', ['R', 'B']); s.edge = 1; s.rises = 2; hero(s, 'B').debt = 4; s = end(s).state; for (let i = 0; i < 6; i++) s = play(s, { type: 'burn' }).state; s = play(s, { type: 'finish' }).state; assert.deepEqual(s.dawn!.taken, ['B']); s = play(s, { type: 'nextNight' }).state; assert.deepEqual(s.crew, ['R']); assert.deepEqual(result(s).lost, ['B']); });
test('a game saved before the sun had stages still opens and can be finished', () => {
  const { sun: _a, fed: _b, gone: _c, dawn: _d, night: _e, rises: _f, ...rest } = dive(3, ['R', 'B']); let s = mend({ ...rest, version: 2, sun: 6 })!, n = 0; assert.equal(s.sun, 'dimming'); const r = rng(5); while (s.phase !== 'end') { const a = legal(s); s = play(s, a[Math.floor(r() * a.length)]).state; check(s); assert.ok(n++ < 5000); } assert.equal(mend({ version: 1 }), null);
});
test('a game saved before the omens still opens, with the rest of its nights ahead', () => { const { omen: _a, omens: _b, offers: _c, ...rest } = structuredClone(dive(3, ['R', 'B'])); for (const k of ['R', 'B'] as const) { const h = rest.heroes[k] as unknown as Record<string, unknown>; for (const x of ['gift', 'rank', 'stand', 'reread', 'kindness']) delete h[x]; } hero(rest as BState, 'R').god = 'V'; const s = mend({ ...rest, night: 2, version: 3 })!; assert.equal(s.omens.length, 1); assert.equal(hero(s, 'R').gift, 'V'); assert.equal(hero(s, 'B').rank, 0); assert.equal(own(s, 'R'), RULES.vessaBonus); });
/* omens */
test('the first night has no omen, and the next two have a different one each', () => { for (let g = 0; g < 60; g++) { const s = threeNights(g, ['R']); assert.equal(s.omen, null); assert.equal(new Set(s.omens).size, 2); s.phase = 'dawn'; s.sun = 'dimming'; const a = play(s, { type: 'nextNight' }).state; assert.equal(a.omen, s.omens[0]); a.phase = 'dawn'; const b = play(a, { type: 'nextNight' }).state; assert.equal(b.omen, s.omens[1]); assert.equal(b.omens.length, 0); } });
test('no omen makes a lit ring burn gems or lets the dark take it', () => { for (const omen of Object.keys(OMENS) as OmenId[]) { const s = night('bright', '2:1'); s.omen = omen; s.edge = 2; s.round = 12; const x = end(s); assert.ok(x.events.some(e => e.type === 'lightHolds'), omen); assert.equal(hero(x.state, 'R').gems, 4, omen); } });
test('each omen changes what it says it does', () => {
  const at = (o: OmenId | null, f = (_: BState) => {}) => { const s = night('dimming', '2:1', ['R'], false); s.omen = o; f(s); return s; }, late = (o: OmenId | null) => play(at(o, s => { s.round = 6; }), { type: 'endRound' }).events.find(e => e.type === 'roll') as { need: number };
  assert.equal(late(null).need, 12); assert.equal(late('slow').need, 13); assert.equal(sunNeeds(at('slow')), 8); assert.equal(prize(at('restless'), 'R'), 3); assert.equal(prize(at('tide'), 'R'), 1);
  const plain = Object.entries(at(null).kinds).find(([id, k]) => k === 'plain' && ringOf(id) === 1)![0]; assert.equal(oddsAt(at(null), plain).enemy, 1); assert.equal(oddsAt(at('restless'), plain).enemy, 2);
  assert.equal(hero(end(at('dark')).state, 'R').gems, 2, 'two gems for light'); assert.equal(hero(end(at('dark', s => { hero(s, 'R').gems = 1; })).state, 'R').hp, 4, 'one is not enough');
  assert.equal(oddsAt(at(null), '3:1').relic, 6); assert.equal(oddsAt(at(null), '2:1').relic, 7); assert.equal(oddsAt(at('singing'), '3:1').relic, 5); assert.equal(oddsAt(at('singing'), '2:1').relic, 6);
  const j = threeNights(1, ['R']); j.omen = 'jealous'; assert.ok(!legal(j).some(a => a.type === 'buy' && a.pay === 'year')); assert.ok(legal(j).some(a => a.type === 'buy' && a.pay === 'past'));
  for (const [omen, gems, debt] of [['tide', [11, 10], 2], ['dark', [12, 7], 2], ['jealous', [8, 7], 1]] as [OmenId, number[], number][]) { const s = threeNights(1, ['R', 'B']); s.omens = [omen]; s.phase = 'dawn'; for (const k of s.crew) hero(s, k).debt = 0; const n = play(s, { type: 'nextNight' }).state; assert.deepEqual(n.gems.slice(1, 3), gems, omen); assert.equal(hero(n, 'R').debt, debt, omen); }
});
/* ranks */
const morning = (sun: Sun, crew: HeroId[] = ['R', 'B', 'L']) => { const s = threeNights(4, crew); s.phase = 'dawn'; s.sun = sun; s.dawn = { toll: [], taken: [], rose: null }; s.omens = ['slow', 'slow']; return s; };
test('after a bright morning one hero may take a step, and only one', () => { assert.deepEqual(risers(morning('dimming')), []); let s = morning('bright'); assert.deepEqual(risers(s), ['R', 'B', 'L']); assert.ok(legal(s).some(a => a.type === 'nextNight'), 'nobody has to'); s = play(s, { type: 'rise', hero: 'B' }).state; assert.equal(hero(s, 'B').rank, 1); assert.deepEqual(risers(s), []); const t = morning('bright'); hero(t, 'R').rank = 2; assert.deepEqual(risers(t), ['B', 'L']); });
const ranked = (k: HeroId, rank: number, crew: HeroId[] = ['R', 'B', 'L']) => { let s = morning('bright', crew); while (hero(s, k).rank < rank) { s.dawn!.rose = null; s = play(s, { type: 'rise', hero: k }).state; } s = play(s, { type: 'nextNight' }).state; s.omen = null; s = play(s, { type: 'setOut' }).state; for (const q of s.crew) Object.assign(hero(s, q), { at: '1:5', gems: 0 }); return s; };
test('the Ravener’s steps: a head start on Devour, then two hits that do nothing', () => { assert.equal(hero(ranked('R', 1), 'R').devour, RANK.devour); const s = ranked('R', 2, ['R']); s.awake = ['1:5']; assert.equal(hero(end(s).state, 'R').hp, 6); assert.equal(hero(s, 'R').shield, RANK.swallow); });
test('the Bearer’s steps: Last Kindness on this place or the next one, then more health', () => {
  const s = ranked('B', 1), by = NEXT['1:5'].find(x => ringOf(x) === 1)!; assert.equal(kindTo(s), null); assert.ok(!legal(s).some(a => a.type === 'kindness')); s.awake = [by]; assert.equal(kindTo(s), by); const x = play(s, { type: 'kindness', hero: 'B' }).state; assert.deepEqual(x.awake, []); assert.equal(hero(x, 'B').gems, BOARD.prize); assert.equal(hero(x, 'B').kindness, 0); assert.equal(hero(x, 'B').actions, hero(s, 'B').actions - 1);
  const t = ranked('B', 2); assert.equal(hero(t, 'B').max, 6 + RANK.health); assert.equal(hero(t, 'B').hp, hero(t, 'B').max);
});
test('the Lacuna’s steps: Forget Me three times and it takes gems, then two more in every fight', () => {
  let s = ranked('L', 1, ['L']); assert.equal(hero(s, 'L').forgetMe, 3); s.awake = ['1:5']; s = play(s, { type: 'forgetMe', hero: 'L' }).state; assert.equal(hero(s, 'L').gems, BOARD.prize); assert.equal(bonus(ranked('L', 2, ['L']), 'L'), RANK.fight);
  const sold = ranked('L', 0, ['L']); hero(sold, 'L').sold.push('past'); sold.awake = ['1:5']; assert.ok(!legal(sold).some(a => a.type === 'forgetMe')); hero(sold, 'L').rank = 1; assert.ok(legal(sold).some(a => a.type === 'forgetMe'), 'the first step finds it again');
});
/* gifts */
test('every god sells their usual gift first, and something new each night after', () => { for (let g = 0; g < 40; g++) { const s = threeNights(g, ['R']); for (const god of ['V', 'A', 'I'] as const) { const sold = [1, 2, 3].map(n => offer({ ...s, night: n }, god)); assert.equal(sold[0], god); assert.equal(new Set(sold).size, 3); } } });
const gifted = (gift: GiftId, crew: HeroId[] = ['R']) => { let s = threeNights(9, crew); const god = gift[0] as 'V' | 'A' | 'I'; s.offers[god] = [gift]; s = play(s, { type: 'buy', hero: 'R', god, pay: 'year' }).state; s = play(s, { type: 'setOut' }).state; for (const k of crew) hero(s, k).at = '1:5'; return s; };
test('each later gift does what it says', () => {
  const plain = (s: BState) => { s.kinds['1:5'] = 'plain'; return s; }, base = plain(gifted('V')), v2 = plain(gifted('V2')); assert.equal(carry(v2, 'R'), carry(base, 'R') + GIFT.carry); assert.equal(oddsAt(v2, '1:5', 'R').finds, 2); assert.equal(oddsAt(base, '1:5', 'R').finds, 1); assert.equal(prize(gifted('V3'), 'R'), BOARD.prize + GIFT.prize);
  const a2 = gifted('A2'); a2.awake = ['1:5']; hero(a2, 'R').hp = 1; assert.deepEqual(coming(a2).map(x => x.type), ['strike']); const up1 = end(a2); assert.equal(hero(up1.state, 'R').hp, 5); assert.ok(up1.events.some(e => e.type === 'stood')); hero(up1.state, 'R').hp = 1; up1.state.awake = ['1:5']; assert.equal(end(up1.state).state.heroes.R!.hp, 0, 'only once');
  const a3 = gifted('A3', ['R', 'L']); a3.open = 3; for (const k of ['R', 'L'] as const) Object.assign(hero(a3, k), { at: '3:1', gems: 2 }); const lamp = end(a3); assert.deepEqual([hero(lamp.state, 'R').gems, hero(lamp.state, 'L').gems], [2, 2]); assert.equal(hero(gifted('I3'), 'R').actions, 5); assert.equal(hero(end(gifted('I3')).state, 'R').actions, 5);
  let again = 0; for (let g = 0; g < 80; g++) { const s = plain(gifted('I2')); s.seed = g; const { state, events } = play(s, { type: 'search', hero: 'R' }), rolls = events.filter(e => e.type === 'roll'); if (rolls.length === 2) { again++; assert.ok(!hero(state, 'R').reread); assert.notEqual((rolls[0] as { found?: string }).found, 'glow'); } else assert.equal((rolls[0] as { found?: string }).found, 'glow'); } assert.ok(again > 10);
});
test('a past can only be sold once', () => { const s = threeNights(1, ['R']); hero(s, 'R').sold.push('past'); assert.ok(!legal(s).some(a => a.type === 'buy' && a.pay === 'past')); });
