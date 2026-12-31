import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, newBoard, play, type BState } from '../src/engine/board.ts';
import { MARKET } from '../src/engine/board-map.ts';
import { HINT } from '../src/content/board-text.ts';
import { DANGER, DID, LESSONS, TAUGHT } from '../src/content/lessons.ts';
import { todo, type Looking } from '../src/ui/board/todo.ts';
import type { HeroId } from '../src/engine/types.ts';

const night = (crew: HeroId[] = ['R', 'B']): BState => play(newBoard(11, crew, '', false), { type: 'setOut' }).state;
const alone: Looking = { who: k => ({ R: 'Reader', B: 'Bearer' } as Record<string, string>)[k] ?? k, waiting: null, mine: true }, friends = (waiting: string[] = [], more: Partial<Looking> = {}): Looking => ({ who: k => k === 'R' ? 'You' : 'Ada', waiting, mine: true, ...more });
const say = (s: BState, at = alone, k: HeroId = 'R') => todo(s, k, at) ?? '';
/** Puts enough gems in the bags for the morning. */
const rich = (s: BState) => { for (const k of s.crew) hero(s, k).gems = 1; const g = () => s.crew.reduce((n, k) => n + hero(s, k).gems, 0); s.fed = 99; for (const k of s.crew) hero(s, k).debt = 0; assert.ok(g()); return s; };

test('it counts the gems that are missing, and then names the next thing', () => {
  const s = night(); assert.match(say(s), /^Find \d+ more gems for the sun and your debts$/);
  assert.match(say(rich(s)), /^You have enough gems\. Search \d more places? for a clue$/);
  s.chapter!.found = true; assert.equal(say(s), 'Go to The Gate Houses first, before the dark takes it'); s.round = 3; assert.match(say(s), /^You have enough gems\. Beat .+ at The Gate Houses, or rest first$/);
  s.edge = 2; assert.equal(say(s), 'You have enough gems. The dark has The Gate Houses. Go there early tomorrow');
});
test('danger comes before gems, and friends before both of them', () => {
  const s = night(); hero(s, 'R').at = '1:3'; s.awake = ['1:3']; assert.equal(say(s), 'Fight it, or walk away');
  s.awake = []; hero(s, 'B').hp = 0; assert.equal(say(s, friends()), 'Ada has fallen. Go and carry them'); assert.equal(say(s, friends(['Ada']), 'B'), 'You have fallen. A friend can carry you');
});
test('with no actions left it says who the round waits for', () => {
  const s = night(); hero(s, 'R').actions = 0; assert.equal(say(s), 'Now choose Bearer'); assert.equal(say(s, friends(['Ada', 'Bo'])), 'Waiting for Ada and Bo to finish'); assert.equal(todo(s, 'R', friends([])), null);
  hero(s, 'B').actions = 0; assert.equal(say(s), 'The dark takes its turn');
});
test('the Market has a line too', () => {
  const s = newBoard(11, ['R', 'B'], '', true); assert.equal(say(s, friends()), 'Visit a god for a gift, or set out'); assert.equal(say(s, friends([], { film: ['Ada'] })), 'Waiting for Ada to finish the story'); assert.equal(todo(s, 'R', friends([], { ready: true })), null, 'the button already says who it waits for');
  assert.equal(hero(s, 'R').at, MARKET);
});
test('the big screen speaks to everybody, not to one player', () => { const s = night(); hero(s, 'R').actions = 0; assert.match(say(s, friends(['Ada'], { big: true, mine: false })), /^Find \d+ more gems/); });
test('no tip and no lesson is longer than 15 words', () => {
  for (const t of [...Object.values(HINT).map(x => x.text), ...LESSONS.flatMap(l => [l.text, l.other ?? '']), TAUGHT]) assert.ok(t.split(/\s+/).length <= 15, `${t.split(/\s+/).length}: ${t}`);
  for (const id of [...DANGER, ...Object.values(DID).flat()]) assert.ok(id in HINT, id);
});
