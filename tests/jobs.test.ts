import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER, doorsteps, foeAt, goal, hero, jobOf, legal, lit, newBoard, play, stride, taskDone, wakesAt, type BState, type Task } from '../src/engine/board.ts';
import { MARKET, NEXT, steps } from '../src/engine/board-map.ts';
import { CALLS, ERRANDS, RESCUES, TRAILS } from '../src/engine/clues.ts';
import { CALL, RESCUE, TRAIL } from '../src/content/jobs.ts';
import type { HeroId } from '../src/engine/types.ts';
import { playFinds } from './finds-plan.ts';

const out = (task: Partial<Task> & Pick<Task, 'id' | 'at'>, crew: HeroId[] = ['R']) => { const s = play(newBoard(7, crew), { type: 'setOut' }).state; s.awake = []; s.tasks = [{ ring: 1, need: task.id === 'trail' ? 3 : 1, have: 0, by: null, all: task.at, ...task }]; return s; };
const put = (s: BState, k: HeroId, at: string, more = {}) => Object.assign(hero(s, k), { at, actions: 4 }, more), has = (s: BState, type: string) => legal(s).filter(a => a.type === type);

test('every place in a small job has its words, and is really worth the walk', () => {
  for (const id of RESCUES) { assert.ok(RESCUE[id]); assert.ok(steps(MARKET, id) >= 3 && steps(MARKET, id) <= 5); } for (const t of TRAILS) { assert.equal(TRAIL[t[0]].stops.length, t.length); for (let i = 1; i < t.length; i++) assert.ok(steps(t[i - 1], t[i]) <= 3); }
  for (const c of CALLS) { for (const id of c) assert.ok(CALL[id]); assert.ok(steps(c[0], c[1]) >= 3, c.join()); } const doors = NEXT[MARKET]; for (const id of [...RESCUES, ...TRAILS.flat(), ...CALLS.flat(), ...ERRANDS.flat()]) assert.ok(id !== CHAPTER.gate && !doors.includes(id));
});
test('two different jobs a night, and never the same as the night before', () => { const seen = new Set<string>(); for (let i = 1; i < 60; i++) { const s = newBoard(i, ['R']), a = s.tasks.filter(t => t.ring === 1).map(t => t.id); assert.equal(new Set(a).size, 2); a.forEach(x => seen.add(x)); const n = play({ ...s, phase: 'dawn', sun: 'dimming' }, { type: 'nextNight' }).state.tasks.filter(t => t.ring === 1).map(t => t.id); assert.ok(n.length === 2 && !n.some(x => a.includes(x))); } assert.equal(seen.size, 6); });
test('leading somebody home is slow, and their gems go straight to the city', () => {
  const s = out({ id: 'rescue', at: ['1:20'] }); put(s, 'R', '1:20'); const a = play(s, { type: 'lead', hero: 'R' }).state; assert.ok(hero(a, 'R').leads); assert.equal(stride(hero(a, 'R')), 1); assert.deepEqual(jobOf(a, 'rescue')!.at, doorsteps(a));
  const b = play(a, { type: 'walk', hero: 'R', to: '1:4' }), saved = b.events.find(x => x.type === 'saved'); assert.ok(saved); assert.ok(!hero(b.state, 'R').leads); assert.ok(taskDone(b.state.tasks[0])); assert.equal(goal(b.state).have, goal(s).have + CHAPTER.rescue); assert.equal(hero(b.state, 'R').gems, 0);
});
test('if their hero falls, they go back to hide, and somebody else can lead them', () => {
  const s = out({ id: 'rescue', at: ['1:20'] }, ['R', 'B']); put(s, 'R', '1:5', { leads: true, hp: 1 }); put(s, 'B', '1:20'); Object.assign(s.tasks[0], { by: 'R', at: ['1:4'] }); s.awake = ['1:5']; assert.equal(legal(s).filter(a => a.type === 'lead').length, 0);
  const r = play(s, { type: 'endRound' }); assert.ok(r.events.some(e => e.type === 'hides' && e.spot === '1:20')); assert.equal(r.state.tasks[0].by, null); assert.ok(!hero(r.state, 'R').leads); assert.ok(legal(r.state).some(a => a.type === 'lead' && a.hero === 'B'));
});
test('they are safe when the night ends in the light, too', () => { const s = out({ id: 'rescue', at: ['1:20'] }); put(s, 'R', '1:3', { leads: true, gems: 2, actions: 0 }); Object.assign(s.tasks[0], { by: 'R', at: ['1:4'] }); s.round = 12; s.rises = 9; assert.ok(lit(s) >= 1); const r = play(s, { type: 'endRound' }); assert.equal(r.state.phase, 'choose'); assert.equal(r.state.choosing!.pool, 2 + CHAPTER.rescue); });
test('a trail shows one stop at a time, and pays at the last', () => {
  for (const t of TRAILS) { const s = out({ id: 'trail', at: [t[0]], all: [...t] }); let n = s; for (const [i, id] of t.entries()) { assert.deepEqual(n.tasks[0].at, [id]); const by = NEXT[id].find(x => x !== MARKET && x !== t[i + 1])!; put(n, 'R', by); n.awake = []; const r = play(n, { type: 'walk', hero: 'R', to: id }), stop = r.events.find(e => e.type === 'stop'); assert.ok(stop?.type === 'stop' && stop.step === i + 1 && stop.next === (t[i + 1] ?? null)); n = r.state; } assert.ok(taskDone(n.tasks[0])); assert.equal(hero(n, 'R').gems, CHAPTER.trail); }
});
test('there is only time to help one of two people, and nobody else ever comes for the other', () => {
  for (const first of [true, false]) { const all = [...CALLS[0]], s = out({ id: 'choose', at: [...all], all }, ['R', 'B']), here = all[first ? 0 : 1], there = all[first ? 1 : 0]; put(s, 'R', here, { hp: 2 }); put(s, 'B', there, { hp: 3 }); assert.equal(has(s, 'help').length, 2); const clues = s.chapter!.clues.length, r = play(s, { type: 'help', hero: 'R' }).state;
    assert.equal(has(r, 'help').length, 0); assert.equal(r.chapter!.clues.length, clues + (first ? 1 : 0)); assert.equal(hero(r, 'R').hp, first ? 2 : 2 + CHAPTER.help); assert.equal(hero(r, 'B').hp, first ? 3 : 3 + CHAPTER.help); assert.deepEqual(r.chapter!.alone, [there]); assert.equal(wakesAt(r, there), 'turned'); void foeAt; }
});
test('after the key is found, helping pays gems instead of a clue', () => { const all = [...CALLS[1]], s = out({ id: 'choose', at: [...all], all }); s.chapter!.found = true; put(s, 'R', all[0]); const r = play(s, { type: 'help', hero: 'R' }).state; assert.equal(hero(r, 'R').gems, CHAPTER.thanks); });
test('once everyone has been helped or lost, nobody else calls', () => { const s = newBoard(4, ['R']); s.chapter!.alone = CALLS.map(x => x[0]); let n: BState = s; for (let i = 0; i < 30; i++) { n = play({ ...n, phase: 'dawn', sun: 'dimming' }, { type: 'nextNight' }).state; assert.ok(!n.tasks.some(t => t.id === 'choose')); assert.equal(n.tasks.filter(t => t.ring === 1).length, 2); } });
test('whole games that always chase small jobs still finish', () => { for (let i = 1; i <= 4; i++) for (const crew of [['R'], ['L'], ['R', 'B', 'L']] as HeroId[][]) playFinds(i, crew, { spoon: 'never', people: 'never', ways: 'never', jobs: 'always' }); });
