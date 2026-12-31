import assert from 'node:assert/strict';
import test from 'node:test';
import { newBoard, play, type BEvent, type BState } from '../src/engine/board.ts';
import { outcome, type Words } from '../src/ui/board/outcome.ts';

const words: Words = { hero: k => ({ R: 'Ravener', B: 'Bearer' } as Record<string, string>)[k] ?? k, foe: () => 'The Hollow Guest', relic: () => 'the Famine Spoon', ring: r => `Ring ${r}`, look: () => 'The Windmill: a search there will find gems' };
const night = (): BState => play(newBoard(11, ['R', 'B'], '', false), { type: 'setOut' }).state, say = (events: BEvent[], s = night()) => outcome(events, s, words);
const search = (value: number, found: 'enemy' | 'nothing' | 'glow'): BEvent => ({ type: 'roll', why: 'search', value, bonus: 0, need: 4, hero: 'R', found }), fight = (value: number, bonus = 0): BEvent => ({ type: 'roll', why: 'fight', value, bonus, need: 4, hero: 'R' });

test('a search says what it found, also when that is nothing', () => {
  assert.equal(say([search(3, 'nothing'), { type: 'nothing', hero: 'R' }]), 'Rolled 3 (needed 4+): you found nothing');
  assert.equal(say([search(1, 'enemy'), { type: 'enemy', hero: 'R', spot: '1:4' }]), 'Rolled 1 (needed 4+): the Hollow Guest woke up');
  assert.equal(say([search(5, 'glow'), { type: 'gems', hero: 'R', count: 1, reason: 'found' }]), 'Rolled 5 (needed 4+): 1 gem');
  assert.equal(say([search(5, 'glow'), { type: 'gems', hero: 'R', count: 0, reason: 'hands-full' }]), 'Rolled 5 (needed 4+): your bag is full, so the gems stay here');
  assert.equal(say([search(6, 'glow'), { type: 'relic', hero: 'R', relic: 'S' }]), 'Rolled 6 (needed 4+): found the Famine Spoon');
});
test('a fight says what the die showed and what it had to show, in the same numbers as the button', () => {
  assert.equal(say([fight(3, 2), { type: 'fightWon', hero: 'R', ate: false }, { type: 'gems', hero: 'R', count: 2, reason: 'found' }]), 'Rolled 3, and you won: 2 gems');
  assert.equal(say([fight(2), { type: 'fightLost', hero: 'R' }, { type: 'wound', hero: 'R', count: 1, cause: 'fight' }]), 'Rolled 2, and needed 4 or more. Ravener lost 1 health');
});
test('the end of a round says why a gem was lost, or why it was not', () => {
  const s = night(); s.awake = ['1:4']; s.still = { '1:4': { kind: 'guest', took: 0 } } as BState['still']; const round = { type: 'round' } as BEvent;
  assert.equal(say([{ type: 'steals', hero: 'B', spot: '1:4' }, round], s), 'The Hollow Guest took 1 gem from Bearer');
  assert.equal(say([round], s), 'The Hollow Guest found nobody close by with gems');
  assert.equal(say([round]), '');
});
test('walking says nothing, and never more than two things are said at once', () => {
  assert.equal(say([{ type: 'walked', hero: 'R', path: ['1:4'], fled: false, friend: null }]), '');
  const s = night(), many = say([{ type: 'steals', hero: 'B', spot: '1:4' }, { type: 'wound', hero: 'R', count: 2, cause: 'strike' }, { type: 'light', hero: 'R', ring: 1, free: false, cost: 1 }, { type: 'round' } as BEvent], s); assert.equal(many.split('. ').length, 2);
});
