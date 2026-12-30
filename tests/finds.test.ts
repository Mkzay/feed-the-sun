import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, FINDS, PEOPLE, bossOf, coming, foeAt, goal, hero, legal, marks, mend, newBoard, oddsAt, play, route, secrets, spoonWith, threeNights, waysOf, type BAction, type BState } from '../src/engine/board.ts';
import { LENGTH, MARKET, WAYS, wayRing, WAY_IDS, pathTo, steps } from '../src/engine/board-map.ts';
import { CLUES, GUESTS, TABLES } from '../src/engine/clues.ts';
import { lengthOf, road } from '../src/content/world.ts';
import type { HeroId, RelicId } from '../src/engine/types.ts';
import { RELIC, RELIC_IDS } from '../src/engine/rules.ts';
import { playFinds } from './finds-plan.ts';

const out = (crew: HeroId[] = ['R'], seed = 7) => { const s = play(newBoard(seed, crew), { type: 'setOut' }).state; s.awake = []; return s; };
const F = (s: BState) => s.chapter!.finds!, has = (s: BState, type: string, k?: HeroId) => legal(s).filter(a => a.type === type && (!k || ('hero' in a && a.hero === k)));
const put = (s: BState, k: HeroId, at: string, more = {}) => Object.assign(hero(s, k), { at, actions: 3 }, more);

test('a crew finds its own relics on the tables, and one that belongs to a stranger', () => {
  const met = new Set<RelicId>(); for (let i = 1; i < 60; i++) for (const crew of [['R'], ['P', 'Q'], ['B', 'W', 'H']] as HeroId[][]) { const s = newBoard(i, crew), hid = F(s).hid, ids = Object.keys(hid) as RelicId[], at = Object.values(hid); ids.forEach(r => met.add(r)); assert.equal(ids.length, crew.length + 1); assert.equal(new Set(at).size, at.length); for (const t of at) assert.ok(TABLES.includes(t) && GUESTS.includes(t)); for (const k of crew) assert.ok(ids.some(r => RELIC[r].match === k)); assert.ok(!s.relicDeck.some(r => ids.includes(r))); assert.equal(s.relicDeck.length + ids.length, RELIC_IDS.length); }
  assert.equal(met.size, RELIC_IDS.length); assert.ok(!TABLES.includes(PEOPLE.baker));
});
test('it glints from the next place, and is never given away before that', () => {
  const s = out(); F(s).hid = { S: '1:18' }; put(s, 'R', '1:0'); const a = play(s, { type: 'walk', hero: 'R', to: '1:2' }); assert.ok(a.events.some(e => e.type === 'glint' && e.what === 'S' && e.spot === '1:18')); assert.ok(F(a.state).known.includes('S'));
  const b = play(out(), { type: 'walk', hero: 'R', to: '1:4' }); assert.ok(!F(b.state).known.some(x => x in RELIC));
});
test('taking the Spoon wakes a Hollow Guest, and needs no dice', () => { const s = out(); F(s).hid = { S: '1:10' }; put(s, 'R', '1:10'); const r = play(s, { type: 'take', hero: 'R' }); assert.deepEqual(hero(r.state, 'R').relics, ['S']); assert.equal(F(r.state).hid.S, undefined); assert.ok(r.state.awake.includes('1:10')); assert.equal(foeAt(r.state, '1:10'), 'guest'); assert.equal(hero(r.state, 'R').actions, 2); });
test('it feeds the Ravener after every win, and anyone else once a night', () => {
  for (const k of ['R', 'B'] as HeroId[]) { const s = out([k]); put(s, k, '1:0', { hp: 2, relics: ['S'], devour: 9, actions: 4 }); s.awake = ['1:0']; if (k === 'B') hero(s, k).devour = 9; const a = play(s, { type: 'fight', hero: k }).state; assert.equal(hero(a, k).hp, 3); a.awake = ['1:0']; assert.equal(hero(play(a, { type: 'fight', hero: k }).state, k).hp, k === 'R' ? 4 : 3); }
});
test('if its hero falls, the Spoon goes back to a table', () => { const s = out(['R']); put(s, 'R', '1:0', { hp: 1, relics: ['S'], gems: 3 }); F(s).hid = {}; s.awake = ['1:0']; const r = play(s, { type: 'endRound' }); assert.ok(TABLES.includes(F(r.state).hid.S!)); assert.equal(spoonWith(r.state), undefined); assert.ok(r.events.some(e => e.type === 'relicBack' && e.relic === 'S')); });
test('Vessa takes the Spoon instead of a year, once', () => {
  const s = newBoard(3, ['R', 'B']); F(s).hid = {}; hero(s, 'B').relics = ['S']; const a = has(s, 'buy', 'R').filter(x => x.type === 'buy' && x.pay === 'spoon'); assert.equal(a.length, 1); assert.ok(a[0].type === 'buy' && a[0].god === 'V');
  const r = play(s, a[0]).state; assert.equal(hero(r, 'R').max, hero(s, 'R').max); assert.equal(hero(r, 'R').gift, 'V'); assert.deepEqual(hero(r, 'R').sold, []); assert.equal(spoonWith(r), undefined); assert.deepEqual(F(r).hid, {}); assert.ok(!secrets(r).includes('S'));
});
test('the Spoon still pays a debt, but the goal never counts on it', () => { const s = out(); hero(s, 'R').gems = 0; const was = goal(s).have; hero(s, 'R').relics = ['S']; assert.equal(goal(s).have, was); });

test('one person is out each night, never twice in a row, and nobody when Ring 1 is dark', () => {
  for (let i = 1; i < 25; i++) { let s = newBoard(i, ['R']); assert.equal(F(s).person, 'lamplighter'); let last = F(s).person; for (let n = 0; n < 3; n++) { s = { ...s, phase: 'dawn', sun: 'dimming', dawn: { toll: [], taken: [], rose: null } }; s = play(s, { type: 'nextNight' }).state; assert.ok(F(s).person && F(s).person !== last); last = F(s).person; } s = play({ ...s, phase: 'dawn', sun: 'guttering' }, { type: 'nextNight' }).state; assert.equal(F(s).person, null); }
});
test('nothing wakes where somebody is living', () => { const s = out(); F(s).person = 'baker'; s.kinds['1:26'] = 'risky'; assert.equal(oddsAt(s, '1:26', 'R').enemy, 0); F(s).person = 'porter'; assert.ok(oddsAt(s, '1:26', 'R').enemy > 0); });
test('the Lamplighter answers one question a night, and tells the truth', () => {
  const s = out(); put(s, 'R', '1:4'); assert.equal(has(s, 'ask').length, 2); const a = play(s, { type: 'ask', hero: 'R', about: 'relic' }), t = a.events.find(e => e.type === 'told'); assert.ok(t?.type === 'told' && t.spot === F(s).hid[t.what as RelicId]); assert.equal(has(a.state, 'ask').length, 0);
  const b = play(s, { type: 'ask', hero: 'R', about: 'way' }).events.find(e => e.type === 'told'); assert.ok(b?.type === 'told' && b.spot === WAYS[b.what as 'canal'].far);
  const q = structuredClone(s); F(q).known = [...RELIC_IDS, 'canal', 'stage', 'watch']; assert.equal(has(q, 'ask').length, 0);
});
test('a loaf costs a gem, heals 2, and keeps for another night', () => {
  const s = out(); F(s).person = 'baker'; put(s, 'R', '1:26', { gems: 1, hp: 3 }); const a = play(s, { type: 'loaf', hero: 'R' }).state; assert.equal(hero(a, 'R').gems, 0); assert.ok(hero(a, 'R').loaf); assert.equal(hero(a, 'R').actions, 3); const b = play(a, { type: 'eat', hero: 'R' }).state; assert.equal(hero(b, 'R').hp, 5); assert.equal(has(b, 'eat').length, 0);
  const n = play({ ...a, phase: 'dawn', sun: 'dimming' }, { type: 'nextNight' }).state; assert.ok(hero(n, 'R').loaf);
});
test('a loaf answers the boss for everyone, and one more of them goes home', () => {
  for (const crew of [['R'], ['R', 'B', 'L']] as HeroId[][]) { const s = out(crew); s.chapter!.found = true; const m = marks(s), n = bossOf(s).hits; s.chapter!.landed = n - m.asks - 1; for (const k of crew) put(s, k, CHAPTER.gate, { gems: 0, hp: 6 }); hero(s, 'R').devour = 9; hero(s, 'R').loaf = true; const r = play(s, { type: 'fight', hero: 'R' }), fed = r.events.find(e => e.type === 'bossFed'); assert.ok(fed?.type === 'bossFed' && fed.left === m.asks - FINDS.loaf.hits); assert.ok(!r.events.some(e => e.type === 'bossAsks')); assert.ok(!hero(r.state, 'R').loaf); assert.equal(!!r.state.chapter!.opened, fed.left === 0); for (const k of crew) assert.equal(hero(r.state, k).at, CHAPTER.gate); }
});
test('the Porter keeps one gem, and the rest are safe even if you fall', () => {
  const s = out(); F(s).person = 'porter'; put(s, 'R', '1:8', { gems: 6, hp: 1 }); assert.deepEqual(has(s, 'send').map(a => a.type === 'send' && a.gems), [2, 3, 4]); const a = play(s, { type: 'send', hero: 'R', gems: 4 }).state; assert.equal(hero(a, 'R').gems, 2); assert.equal(F(a).sent, 3); assert.equal(goal(a).have, goal(s).have - 1); assert.equal(has(a, 'send').length, 0);
  a.awake = ['1:8']; const b = play(a, { type: 'endRound' }).state; assert.equal(b.phase, 'choose'); assert.equal(b.choosing!.pool, 3);
});

test('a shortcut opens only from its far side, and stays open', () => {
  for (const w of WAY_IDS) { if (wayRing(w) > 1) continue; const { near, far } = WAYS[w]; if (near !== MARKET) { const n = out(); put(n, 'R', near); assert.equal(has(n, 'open').length, 0); } const s = out(); put(s, 'R', far); const was = steps(near, far); assert.ok(was >= 3); const a = play(s, { type: 'open', hero: 'R', way: w }).state; assert.deepEqual(waysOf(a), [w]); assert.equal(steps(near, far, waysOf(a)), 1); assert.equal(steps(near, far), was); assert.equal(route(a, 'R', near)!.path.length, 1); assert.equal(has(a, 'open').length, 0); const n = play({ ...a, phase: 'dawn', sun: 'dimming' }, { type: 'nextNight' }).state; assert.deepEqual(waysOf(n), [w]); }
});
test('enemies use open shortcuts too', () => { const s = out(); put(s, 'R', '1:5'); s.awake = ['1:9']; assert.ok(coming(s).some(x => x.type === 'hunt')); const far = coming(s).find(x => x.type === 'hunt'); F(s).ways = ['canal']; const near = coming(s).find(x => x.type === 'hunt'); assert.ok(near?.type === 'hunt' && near.path.length === 1 && near.to === '1:5'); assert.ok(far?.type === 'hunt' && far.to !== '1:5'); });
test('a shortcut never makes a clue wrong', () => { for (const [id, sign] of [['far', 1], ['near', -1]] as const) for (const p of CLUES[id]) assert.ok((steps(MARKET, p) - 4) * sign >= 0); });
test('the rules know how long the shortcuts are, and only use open ones', () => { for (const w of WAY_IDS) { const { near, far } = WAYS[w], real = lengthOf(road(near, far)) * 1000; assert.ok(Math.abs(real - LENGTH[`${near}>${far}`]) <= 1, `${w} is ${Math.round(real)}`); assert.ok(pathTo(near, far)!.length > 1); } });

test('older saves open with a Spoon to find, and three-night games stay as they were', () => {
  const s = newBoard(5, ['R']); delete s.chapter!.finds; s.relicDeck = ['S', 'G', 'P']; const m = mend(structuredClone(s))!; assert.ok(TABLES.includes(F(m).hid.S!)); assert.ok(!m.relicDeck.includes('S')); assert.equal(F(m).person, null); legal(m);
  const held = structuredClone(s); held.relicDeck = ['G']; assert.deepEqual(F(mend(held)!).hid, {}); const before = newBoard(5, ['R']) as BState; before.chapter!.finds = { spoon: '1:18', known: ['spoon'], ways: ['canal'], person: 'baker', done: false, sent: 2 } as never; const now = F(mend(before)!); assert.deepEqual([now.hid, now.known, now.ways, now.sent], [{ S: '1:18' }, ['S'], ['canal'], 2]); const old = threeNights(5, ['R']); assert.equal(mend(old)!.chapter, null); assert.ok(old.relicDeck.includes('S'));
});
test('whole games with everything in use always finish', () => { for (let i = 1; i <= 4; i++) for (const crew of [['R'], ['B', 'L'], ['R', 'B', 'L']] as HeroId[][]) for (const people of ['wise', 'always'] as const) playFinds(i, crew, { spoon: i % 2 ? 'keep' : 'vessa', people, ways: 'always' }); });
void ({} as BAction);
