import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, MOVES, actionsOf, bonus, digOdds, diggable, hero, learned, legal, newBoard, nextClue, oddsAt, play, type BAction, type BState } from '../src/engine/board.ts';
import type { HeroId } from '../src/engine/types.ts';
const out = (crew: HeroId[] = ['R'], seed = 7) => play(newBoard(seed, crew), { type: 'setOut' }).state, can = (s: BState, a: BAction) => legal(s).some(x => JSON.stringify(x) === JSON.stringify(a));
const beside = (crew: HeroId[] = ['R'], at = '1:0') => { const s = out(crew); s.awake = [at]; for (const k of crew) hero(s, k).at = at; return s; };
/** Plays one action with every die in turn. */
const each = (make: () => BState, a: BAction) => { const seen = new Map<number, ReturnType<typeof play>>(); for (let i = 1; seen.size < 6 && i < 4000; i++) { const s = make(); s.seed = i * 7919; const r = play(s, a), roll = r.events.find(e => e.type === 'roll') as { value: number }; if (!seen.has(roll.value)) seen.set(roll.value, r); } return seen; };

test('digging: once at each place, only where gems were found, and never beside an enemy', () => {
  const s = out(); hero(s, 'R').at = '1:9'; assert.ok(!can(s, { type: 'dig', hero: 'R' })); s.empty = ['1:9']; assert.ok(can(s, { type: 'dig', hero: 'R' })); assert.ok(diggable(s, '1:9'));
  const after = play(s, { type: 'dig', hero: 'R' }).state; assert.equal(hero(after, 'R').actions, hero(s, 'R').actions - 1); assert.ok(!diggable(after, '1:9'));
  s.awake = ['1:9']; assert.ok(!can(s, { type: 'dig', hero: 'R' })); s.awake = []; s.gems[1] = 0; assert.ok(can(s, { type: 'dig', hero: 'R' }));
});
test('digging does what its dice say, and wakes more easily than searching', () => {
  const make = () => { const s = out(); hero(s, 'R').at = '1:9'; s.empty = ['1:9']; s.kinds['1:9'] = 'plain'; return s; }, o = digOdds(make(), 'R'); assert.equal(o.enemy, oddsAt(make(), '1:9', 'R').enemy + MOVES.dig.wakes);
  for (const [v, r] of each(make, { type: 'dig', hero: 'R' })) { assert.equal(r.state.awake.length, v <= o.enemy ? 1 : 0, 'rolled ' + v); assert.equal(hero(r.state, 'R').gems, v >= o.gems ? o.finds : 0); }
});
test('in an older saved game, what digging woke carries nothing, even after it has moved', () => {
  let s = beside(['R'], '1:0'); s.bare = ['1:0']; hero(s, 'R').devour = 9; const won = play(s, { type: 'fight', hero: 'R' }).state; assert.equal(hero(won, 'R').gems, 0); assert.deepEqual(won.bare, []);
  s = out(); s.awake = ['1:9']; s.bare = ['1:9']; hero(s, 'R').at = '1:2'; hero(s, 'R').devour = 9; for (let i = 0; i < 4 && s.awake[0] !== hero(s, 'R').at; i++) s = play(s, { type: 'endRound' }).state; assert.deepEqual(s.bare, s.awake);
  const plain = beside(); hero(plain, 'R').devour = 9; assert.equal(hero(play(plain, { type: 'fight', hero: 'R' }).state, 'R').gems, CHAPTER.prize);
});
test('listening: no dice, no prize, the enemy goes, and it gives back what it took', () => {
  const s = beside(['R'], '1:2'); s.still = { '1:2': { kind: 'guest', took: 2 } }; const { state, events } = play(s, { type: 'listen', hero: 'R' });
  assert.ok(!events.some(e => e.type === 'roll' || e.type === 'fightWon')); assert.deepEqual(state.awake, []); assert.equal(hero(state, 'R').gems, 2); assert.equal(hero(state, 'R').hp, hero(s, 'R').hp); assert.equal(hero(state, 'R').actions, hero(s, 'R').actions - MOVES.listen.cost);
  hero(s, 'R').actions = MOVES.listen.cost - 1; assert.ok(!can(s, { type: 'listen', hero: 'R' }));
});
test('listening counts towards the next clue, but not as beating an enemy', () => {
  const s = beside(); s.tasks = [{ id: 'beat', ring: 1, need: 1, have: 0, at: [], by: null } as never]; const was = nextClue(s), one = play(s, { type: 'listen', hero: 'R' }).state; assert.equal(nextClue(one), was - MOVES.listen.places); assert.equal(one.tasks[0].have, 0);
  one.awake = ['1:0']; hero(one, 'R').actions = 4; const two = play(one, { type: 'listen', hero: 'R' }); assert.ok(two.events.some(e => e.type === 'clue')); assert.equal(two.state.chapter!.clues.length, 1); assert.equal(learned(two.state), CHAPTER.clueEvery);
});
test('nobody can listen to the boss', () => { const s = out(); s.chapter!.found = true; hero(s, 'R').at = CHAPTER.gate; assert.ok(!legal(s).some(a => a.type === 'listen')); assert.ok(legal(s).some(a => a.type === 'fight')); });
test('a gem buys one more action, once a round, and only when the hero has none left', () => {
  let s = out(); hero(s, 'R').at = '1:0'; hero(s, 'R').gems = 3; assert.ok(!legal(s).some(a => a.type === 'spend')); hero(s, 'R').actions = 0; s = play(s, { type: 'spend', hero: 'R' }).state; assert.equal(hero(s, 'R').actions, 1); assert.equal(hero(s, 'R').gems, 2);
  hero(s, 'R').actions = 0; assert.ok(!legal(s).some(a => a.type === 'spend')); s = play(s, { type: 'endRound' }).state; assert.equal(hero(s, 'R').actions, actionsOf(s, 'R')); hero(s, 'R').actions = 0; assert.ok(legal(s).some(a => a.type === 'spend')); hero(s, 'R').gems = 0; assert.ok(!legal(s).some(a => a.type === 'spend'));
});
test('a gem makes one fight easier, and shares the once a round with the extra action', () => {
  const make = () => { const s = beside(['B']); hero(s, 'B').gems = 2; return s; }, plain = each(make, { type: 'fight', hero: 'B' }), gem = each(make, { type: 'fight', hero: 'B', gem: true }); let helped = 0;
  for (const [v, r] of gem) { const roll = r.events.find(e => e.type === 'roll') as { bonus: number }; assert.equal(roll.bonus, bonus(make(), 'B') + MOVES.gem.hit); if (r.events.some(e => e.type === 'fightWon') && !plain.get(v)!.events.some(e => e.type === 'fightWon')) helped++; } assert.equal(helped, MOVES.gem.hit);
  const s = [...gem.values()][0].state; hero(s, 'B').actions = 0; s.phase = 'dive'; assert.ok(!legal(s).some(a => a.type === 'spend')); const sure = make(); hero(sure, 'B').devour = 9; assert.ok(!legal(sure).some(a => 'gem' in a), 'never offered when you can’t miss');
});
test('digging and listening belong to Ring 1', () => { const s = out(); s.open = 3; hero(s, 'R').at = '2:0'; s.empty = ['2:0']; assert.ok(!legal(s).some(a => a.type === 'dig')); s.awake = ['2:0']; assert.ok(!legal(s).some(a => a.type === 'listen')); });
