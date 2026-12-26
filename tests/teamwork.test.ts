import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, bonus, callable, coming, enemyAt, givable, hero, legal, mend, moment, opening, threeNights, oddsAt, partners, play, prize, watcher, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, SPOTS, ringOf, steps } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
/** Everyone out on Ring 1, each at a chosen place. */
const out = (at: Partial<Record<HeroId, string>>, seed = 5) => { const crew = (['R', 'B', 'L'] as HeroId[]).filter(k => at[k]); let s = threeNights(seed, crew); s = play(s, { type: 'setOut' }).state; for (const k of crew) Object.assign(hero(s, k), { at: at[k], actions: 3 }); s.awake = []; return s; };
const has = (s: BState, a: Partial<BAction>) => legal(s).some(b => Object.entries(a).every(([k, v]) => (b as Record<string, unknown>)[k] === v));
/** Places on Ring 1 exactly this many steps from another. */
const away = (from: string, n: number) => SPOTS.find(x => ringOf(x.id) === 1 && steps(from, x.id) === n)!.id;
/** Plays the same thing with different dice until it goes the way the test needs. */
const until = (make: () => BState, a: BAction, ok: (r: ReturnType<typeof play>) => boolean) => { for (let i = 1; i < 400; i++) { const s = make(); s.seed = i * 7919; const r = play(s, a); if (ok(r)) return r; } throw new Error('never happened'); };

test('noise near an awake enemy brings that enemy, never a second one', () => {
  const here = '1:5', there = away(here, 2), r = until(() => { const s = out({ R: here }); s.awake = [there]; s.kinds[here] = 'risky'; return s; }, { type: 'search', hero: 'R' }, x => x.events.some(e => e.type === 'drawn' || e.type === 'enemy'));
  assert.deepEqual(r.state.awake, [here]); assert.ok(r.events.some(e => e.type === 'drawn' && e.from === there && e.to === here)); assert.ok(!r.events.some(e => e.type === 'enemy'));
});
test('an enemy far away stays there, and a new one wakes', () => {
  const here = '1:5', there = away(here, BOARD.hunts + 1), r = until(() => { const s = out({ R: here }); s.awake = [there]; s.kinds[here] = 'risky'; return s; }, { type: 'search', hero: 'R' }, x => x.events.some(e => e.type === 'drawn' || e.type === 'enemy')); assert.deepEqual([...r.state.awake].sort(), [here, there].sort());
});
test('calling pulls the enemy off a friend and leaves it off balance for the others', () => {
  const at = '1:5', by = away(at, 1), s = out({ R: at, B: by, L: by }); s.awake = [at]; assert.deepEqual(callable(s, 'B'), [at]); const r = play(s, { type: 'call', hero: 'B', spot: at }).state;
  assert.ok(enemyAt(r, by) && !enemyAt(r, at)); assert.equal(hero(r, 'B').actions, 2); assert.equal(bonus(r, 'L'), BOARD.help + BOARD.team.off); assert.equal(bonus(r, 'B'), BOARD.help, 'not for whoever called it');
  hero(r, 'R').at = by; assert.equal(bonus(r, 'R'), BOARD.help * 2 + BOARD.team.offBest, 'the Ravener finishes best');
});
test('the Lacuna calls from farther away, and nobody calls when alone', () => { const at = '1:5', far = away(at, BOARD.team.call + 1), s = out({ R: at, B: far, L: far }); s.awake = [at]; assert.deepEqual(callable(s, 'B'), []); assert.deepEqual(callable(s, 'L'), [at]); const t = out({ R: far }); t.awake = [at]; assert.deepEqual(callable(t, 'R'), []); });
test('a miss sets up the next friend, and it is over when the round ends', () => {
  const at = '1:5', r = until(() => { const s = out({ R: at, L: at }); s.awake = [at]; return s; }, { type: 'fight', hero: 'L' }, x => x.events.some(e => e.type === 'fightLost')); let s = r.state; if (s.phase === 'fight') s = play(s, { type: 'takeWounds' }).state;
  assert.equal(bonus(s, 'R'), BOARD.help + BOARD.team.offBest); assert.equal(play(s, { type: 'endRound' }).state.off.length, 0);
});
test('a guard takes the hit for the others, and it hurts less', () => {
  for (const [k, ring, lost] of [['R', 1, 0], ['R', 2, 1], ['B', 2, 0], ['B', 3, 1]] as [HeroId, number, number][]) { const at = `${ring}:1`, s = out({ [k]: at, L: at }); s.open = 3; s.awake = [at]; for (const q of s.crew) hero(s, q).gems = 3; hero(s, k).hp = 4; const g = play(s, { type: 'guard', hero: k }).state, said = coming(g).find(x => x.type === 'strike'); assert.ok(said?.type === 'strike' && said.hero === k && said.wounds === lost, k + ring); let e = play(g, { type: 'endRound' }).state; if (e.phase === 'pain') e = play(e, { type: 'skipPain' }).state; assert.equal(hero(e, 'L').hp, 6); assert.equal(hero(e, k).hp, 4 - lost); assert.equal(hero(e, k).guard, false); }
});
test('a hit on a guard leaves the enemy off balance for the next round, but not for the guard', () => { const s = out({ R: '1:5', B: '1:5' }); s.awake = ['1:5']; const n = play(play(s, { type: 'guard', hero: 'B' }).state, { type: 'endRound' }).state; assert.ok(enemyAt(n, '1:5')); assert.equal(opening(n, 'R'), BOARD.team.offBest); assert.equal(opening(n, 'B'), 0); const plain = play(s, { type: 'endRound' }).state; assert.equal(opening(plain, 'R'), 0); });
test('the game points out a good moment to call or to guard, and only then', () => {
  const s = out({ R: '1:5', B: '1:5' }); s.awake = []; assert.equal(moment(s, 'R'), null); s.awake = ['1:4']; const m = moment(s, 'R'); assert.ok(m?.move === 'call' && m.why === 'pair' && m.friend === 'B'); assert.ok(has(s, { type: 'call', hero: 'R', spot: m.spot })); hero(s, 'B').actions = 0; assert.equal(moment(s, 'R'), null);
  const g = out({ R: '1:5', B: '1:5' }); g.awake = ['1:5']; assert.equal(moment(g, 'B'), null); hero(g, 'R').actions = 0; Object.assign(hero(g, 'R'), { hp: 1, max: 9 }); Object.assign(hero(g, 'B'), { actions: 1, hp: 1 }); assert.equal(moment(g, 'B'), null);
  const alone_ = out({ R: '1:5' }); alone_.awake = ['1:4']; assert.equal(moment(alone_, 'R'), null);
});
test('walking away ends the guard, and nobody guards an empty place', () => { const s = out({ R: '1:5', B: '1:5' }); assert.ok(!has(s, { type: 'guard' })); s.awake = ['1:5']; const g = play(s, { type: 'guard', hero: 'R' }).state; assert.equal(hero(play(g, { type: 'walk', hero: 'R', to: away('1:5', 1) }).state, 'R').guard, false); });
test('a friend here or on the next place keeps watch', () => { const at = '1:5', s = out({ R: at, L: away(at, 1) }); s.kinds[at] = 'risky'; assert.equal(watcher(s, 'R'), 'L'); assert.equal(oddsAt(s, at, 'R').enemy, 2); hero(s, 'L').at = away(at, 2); assert.equal(oddsAt(s, at, 'R').enemy, 3); hero(s, 'L').at = at; hero(s, 'R').sold.push('L'); assert.equal(oddsAt(s, at, 'R').enemy, 3, 'not a friend you sold'); });
test('gems and relics change hands for free, and never more than fit', () => {
  let s = out({ R: '1:5', L: '1:5' }); hero(s, 'R').gems = 7; hero(s, 'L').gems = 5; hero(s, 'R').relics = ['P']; assert.equal(givable(s, 'R', 'L'), 3); s = play(s, { type: 'give', hero: 'R', to: 'L', gems: 3 }).state; assert.deepEqual([hero(s, 'R').gems, hero(s, 'L').gems, hero(s, 'R').actions], [4, 8, 3]);
  s = play(s, { type: 'pass', hero: 'R', to: 'L', relic: 'P' }).state; assert.deepEqual(hero(s, 'L').relics, ['P']); hero(s, 'R').relics = ['G']; assert.ok(!has(s, { type: 'pass', hero: 'R' }), 'a full bag takes no more'); hero(s, 'L').at = '1:4'; assert.ok(!has(s, { type: 'give' }));
});
test('a fallen friend’s gems can be taken, but a forgotten friend trades nothing', () => { const s = out({ R: '1:5', L: '1:5' }); Object.assign(hero(s, 'L'), { hp: 0, gems: 4 }); assert.ok(has(s, { type: 'give', hero: 'L', to: 'R', gems: 4 })); assert.ok(!has(s, { type: 'give', hero: 'R' })); hero(s, 'R').sold.push('L'); assert.deepEqual(partners(s, 'R'), []); });
test('friends share the price of a year, so the health comes back in the morning', () => {
  const morning = (crew: HeroId[], sold = false) => { let s = threeNights(3, crew); if (sold) hero(s, 'L').sold.push('R'); s = play(s, { type: 'buy', hero: 'R', god: 'A', pay: 'year' }).state; assert.equal(hero(s, 'R').max, 5); s.phase = 'choose'; for (const k of crew) hero(s, k).debt = 0; s.choosing = { pool: 0, credit: 0, relics: [], sold: [], start: { pool: 0, relics: [], debt: {} } }; s.fed = 4; return hero(play(s, { type: 'finish' }).state, 'R').max; };
  assert.equal(morning(['R', 'L']), 6); assert.equal(morning(['R']), 5, 'alone, it is for good'); assert.equal(morning(['R', 'L'], true), 5, 'so is it with a friend who forgot you');
});
test('only the Lacuna can use Forget Me', () => { const s = out({ R: '1:5', B: '1:5', L: '1:5' }); s.awake = ['1:5']; assert.deepEqual(legal(s).filter(a => a.type === 'forgetMe'), [{ type: 'forgetMe', hero: 'L' }]); });
test('a game saved before teamwork still opens', () => { const s = out({ R: '1:5', B: '1:5' }) as unknown as Record<string, unknown>; s.version = 4; delete s.off; for (const h of Object.values(s.heroes as Record<string, Record<string, unknown>>)) { delete h.guard; delete h.lent; } const m = mend(s)!; assert.equal(m.version, 6); assert.deepEqual(m.off, []); assert.equal(hero(m, 'R').guard, false); assert.equal(hero(m, 'R').at, '1:5'); assert.ok(legal(m).length); });
void prize; void MARKET;
