import test from 'node:test';
import assert from 'node:assert/strict';
import { active, actionsOf, strands, burnsTonight, capacityUsed, carries, coming, goal, law, legal, newGame, offer, play, result } from '../src/engine/engine.ts';
import { GODS, FIRST_HEROES as HEROES, LONG, OMENS, RULES, STOCK } from '../src/engine/rules.ts';
import type { Action, FirstHero as HeroId, OmenId, State } from '../src/engine/types.ts';

const rng = (n: number) => () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
/** Jumps to the choosing at the end of a night. */
function home(s: State, pool: number, debts: Partial<Record<HeroId, number>> = {}) { s = structuredClone(s); for (const k of HEROES) { Object.assign(s.heroes[k], { home: true, at: 0, debt: debts[k] ?? s.heroes[k].debt }); } s.phase = 'choose'; s.sun -= burnsTonight(s); s.choosing = { pool, credit: 0, relics: [], sold: [], startPool: pool, startRelics: [], startSun: s.sun, startDebt: { R: s.heroes.R.debt, B: s.heroes.B.debt, L: s.heroes.L.debt } }; return s; }
const many = (s: State, a: Action, n: number) => { for (let i = 0; i < n; i++) s = play(s, a).state; return s; };
const clear = (s: State) => { for (const k of HEROES) s = many(s, { type: 'pay', hero: k }, s.heroes[k].debt); return s; };

test('3,000 random three-night games always finish and never break a rule', () => {
  for (let g = 0; g < 3000; g++) {
    const r = rng(g + 1); let s = newGame(g, 'three'), steps = 0;
    while (s.phase !== 'end') {
      let a = legal(s); assert.ok(a.length, 'no dead ends in ' + s.phase);
      if (s.phase === 'choose') { const spend = a.filter(x => x.type !== 'resetChoice' && x.type !== 'finish'); a = spend.length ? spend : a.filter(x => x.type === 'finish'); }
      if (s.phase === 'dive') { const up = a.filter(x => x.type === 'move' && x.to < s.heroes[x.hero].at), acts = a.filter(x => x.type !== 'endRound'); a = s.round > 3 && up.length && r() < .6 ? up : acts.length && r() < .85 ? acts : a.slice(-1); }
      s = play(s, a[Math.floor(r() * a.length)]).state; assert.ok(++steps < 1500, 'stuck');
      for (const k of HEROES) { const h = s.heroes[k]; assert.ok(h.hp >= 0 && h.hp <= h.max, 'health in range'); assert.ok(h.gems >= 0 && h.gems <= carries(h), 'gems in range'); assert.ok(h.actions >= 0 && h.actions <= actionsOf(h), 'actions in range'); assert.ok(capacityUsed(h) <= RULES.capacity); assert.ok(h.rank <= LONG.ranks); if (s.phase === 'dive' && active(s, k)) assert.ok(h.at <= s.edge, 'nobody stands under water'); if (h.lost) assert.ok(!h.gems && !h.relics.length); }
      assert.ok(s.night >= 1 && s.night <= LONG.nights); const held = HEROES.flatMap(k => s.heroes[k].relics); assert.equal(new Set(held).size, held.length, 'no relic exists twice');
    }
  }
});
test('the one-night game is untouched: no omens, no dawn', () => { const s = newGame(5); assert.equal(s.mode, 'one'); assert.equal(s.omens.length, 0); assert.equal(goal(s).need, 11); assert.equal(play(home(s, 0), { type: 'finish' }).state.phase, 'end'); });
test('unpaid debt costs a year for good, and follows you into the next night', () => {
  let s = home(newGame(3, 'three'), 5); s = many(s, { type: 'burn' }, 5); const r = play(s, { type: 'finish' }); assert.deepEqual(r.state.dawn!.toll, HEROES); assert.equal(r.state.heroes.R.max, RULES.health - 1);
  s = play(r.state, { type: 'rise', hero: 'R' }).state; s = play(s, { type: 'nightfall' }).state; assert.equal(s.night, 2); assert.equal(s.heroes.R.debt, 2 + law(s).debt); assert.equal(s.heroes.R.hp, RULES.health - 1); assert.equal(s.heroes.R.devour, LONG.oldAppetite);
});
test('a hero who owes too much is taken, and the others go on', () => {
  const s = play(many(home(newGame(3, 'three'), 5, { R: LONG.takenAt, B: 0, L: 1 }), { type: 'burn' }, 5), { type: 'finish' }).state; assert.deepEqual(s.dawn!.taken, ['R']); assert.ok(s.heroes.R.lost); assert.ok(!legal(s).some(a => a.type === 'rise' && a.hero === 'R'));
  const n = play(play(s, { type: 'rise', hero: 'B' }).state, { type: 'nightfall' }).state; assert.equal(HEROES[n.bargainIndex], 'B'); assert.ok(!legal(n).some(a => a.type === 'buy' && a.pay === 'memory' && a.forget === 'R'), 'the gods don’t buy the dead');
});
test('nobody rises under a dim sun, and the city falls when it goes out', () => {
  const dim = play(many(home(newGame(3, 'three'), 3), { type: 'burn' }, 3), { type: 'finish' }).state; assert.deepEqual(legal(dim), [{ type: 'nightfall' }]);
  const s = home(newGame(3, 'three'), 0); s.sun = 0; const over = play(s, { type: 'finish' }).state; assert.equal(over.phase, 'end'); assert.ok(!result(over).won); assert.equal(result(over).marks, 0);
});
test('a gift lasts one night; its price does not', () => {
  let s = play(newGame(3, 'three'), { type: 'buy', god: 'V', pay: 'year' }).state; s = play(s, { type: 'buy', god: 'A', pay: 'memory', forget: 'R' }).state; s = play(s, { type: 'walkPast' }).state;
  s = clear(home(s, 11)); s = many(s, { type: 'burn' }, 5); s = play(s, { type: 'finish' }).state; s = play(s, { type: 'rise', hero: 'L' }).state; s = play(s, { type: 'nightfall' }).state;
  assert.equal(s.heroes.R.gift, null); assert.equal(s.heroes.R.max, 5); assert.deepEqual(s.heroes.B.sold, ['R']); assert.ok(!legal(s).some(a => a.type === 'buy' && a.pay === 'memory' && a.forget === 'B'));
});
test('no god sells the same gift twice, and no omen comes twice', () => { for (let i = 0; i < 50; i++) { const s = newGame(i, 'three'); for (const g of GODS) { assert.equal(offer(s, g), g); assert.deepEqual([...s.offers[g]].sort(), [...STOCK[g]].sort()); } assert.equal(new Set(s.omens).size, 2); } });
test('winning means the light holds after the third night; the marks count what else was saved', () => {
  const end = (f: (s: State) => void, pool: number, burn: number) => { const s = newGame(3, 'three'); s.night = 3; f(s); let c = home(s, pool); c = many(c, { type: 'burn' }, burn); return result(play(c, { type: 'finish' }).state); };
  const all = end(s => { for (const k of HEROES) s.heroes[k].debt = 0; }, 5, 5); assert.ok(all.won); assert.equal(all.marks, 3); const some = end(s => { s.heroes.R.lost = true; s.heroes.B.debt = 1; }, 5, 5); assert.ok(some.won); assert.equal(some.marks, 1); assert.ok(!end(() => {}, 4, 4).won);
});
test('every omen bends the rule it names, for one night', () => { for (const o of Object.keys(OMENS) as OmenId[]) { const s = newGame(3, 'three'); s.omens = [o, o === 'slow' ? 'tide' : 'slow']; const n = play(play(many(home(s, 5), { type: 'burn' }, 5), { type: 'finish' }).state, { type: 'rise', hero: 'B' }).state, t = play(n, { type: 'nightfall' }).state; assert.equal(t.omen, o); for (const [k, v] of Object.entries(OMENS[o])) assert.deepEqual(law(t)[k as 'debt'], v); if (o === 'jealous') assert.ok(!legal(t).some(a => a.type === 'buy' && a.pay === 'year')); } });
test('the Bearer can lay a crewmate’s enemy to rest, and Ansel’s lantern lights a terrace for free', () => {
  const s = newGame(3, 'three'); s.phase = 'dive'; s.left = true; Object.assign(s.heroes.R, { at: 2, enemy: true }); Object.assign(s.heroes.B, { at: 2, kindness: 1, gift: 'A3', god: 'A' }); const r = play(s, { type: 'kindness', hero: 'R' }).state; assert.ok(!r.heroes.R.enemy); assert.equal(r.heroes.R.gems, 3); assert.equal(r.heroes.B.actions, 1); assert.equal(r.heroes.B.kindness, 0);
  const w = coming(r)[0]; assert.ok(w.type === 'light' && w.free); assert.equal(play(r, { type: 'endRound' }).state.heroes.R.gems, 3);
});
test('after a dim morning the gods ask for less, and on the last night a gift adds a debt', () => {
  const s = newGame(5, 'three'); s.phase = 'dawn'; s.dawn = { toll: [], taken: [], rose: null, sun: 3 }; s.sun = 3; for (const k of HEROES) { s.heroes[k].debt = 0; s.heroes[k].home = true; }
  s.omens = ['slow', 'dark']; const n = play(s, { type: 'nightfall' }).state; assert.equal(n.heroes.R.debt, LONG.dimDebt);
  const last = structuredClone(n); last.night = 3; const god = GODS[0], b = play(last, { type: 'buy', god, pay: 'year' }).state; assert.equal(b.heroes.R.debt, n.heroes.R.debt + LONG.lastDebt); assert.equal(play(n, { type: 'buy', god, pay: 'year' }).state.heroes.R.debt, n.heroes.R.debt);
});
test('going home warns when a fallen hero has nobody left to bring them up', () => {
  const s = newGame(5, 'three'); s.phase = 'dive'; s.left = true; Object.assign(s.heroes.R, { at: 1 }); Object.assign(s.heroes.B, { at: 1, hp: 0 }); Object.assign(s.heroes.L, { home: true });
  assert.deepEqual(strands(s, ['R']), ['B']); assert.ok(play(s, { type: 'move', hero: 'R', to: 0 }).state.heroes.B.lost, 'the warning tells the truth'); assert.deepEqual(strands(s, ['R'], 'B'), []);
  s.heroes.L.home = false; s.heroes.L.at = 2; assert.deepEqual(strands(s, ['R']), [], 'the Lacuna can still fetch them');
});
test('Last Kindness counts as a win for whoever is freed', () => {
  const s = newGame(5, 'three'); s.phase = 'dive'; s.night = 2; Object.assign(s.heroes.R, { at: 1, enemy: true }); Object.assign(s.heroes.B, { at: 1, kindness: 1 }); assert.equal(play(s, { type: 'kindness', hero: 'R' }).state.heroes.R.devour, 1);
});
