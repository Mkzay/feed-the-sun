/** Crews of four to nine: the numbers, the boss, the dark, and whole games. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, CHAPTER, bonus, bossOf, coming, foeNeeds, helping, hero, law, legal, newBoard, openGods, play, seaNeeds, sizeOf, type BState } from '../src/engine/board.ts';
import { HEROES } from '../src/engine/rules.ts';
import { playHeroes } from './heroes-plan.ts';
const crew = (n: number) => HEROES.slice(0, n), sizes = [4, 5, 6, 7, 8, 9];
const night = (n: number, at = CHAPTER.gate): BState => { const s = play(newBoard(3, crew(n), '', true), { type: 'setOut' }).state; for (const k of s.crew) hero(s, k).at = at; return s; };
test('every crew size has its own numbers, and bigger crews never get less', () => {
  for (const n of sizes) { const a = BOARD.size[n], b = BOARD.size[n - 1], x = CHAPTER.boss[n], y = CHAPTER.boss[n - 1]; assert.ok(a && x && CHAPTER.gems[n]); assert.ok(a.burns >= b.burns && CHAPTER.gems[n] > CHAPTER.gems[n - 1] && x.hits > y.hits && x.need >= y.need); assert.ok(CHAPTER.gems[n] + n * 2 >= a.burns + n * CHAPTER.debt, 'enough gems for a bright sun'); }
});
test('only two friends can help in one fight', () => {
  for (const n of [2, 3, ...sizes]) { const s = night(n); assert.equal(helping(s, 'R'), Math.min(2, n - 1) * BOARD.help); }
  const s = night(9); s.chapter!.found = true; assert.ok(foeNeeds(s, CHAPTER.gate) - bonus(s, 'B') <= 6, 'a hit is possible');
});
test('the boss hits two or three different heroes in a big crew, and a guard goes first', () => {
  for (const n of [3, ...sizes]) { const s = night(n); s.chapter!.found = true; hero(s, 'B').guard = true; const hit = coming(s).flatMap(x => x.type === 'strike' && x.spot === CHAPTER.gate ? [x.hero] : []); assert.equal(hit.length, bossOf(s).many ?? 1); assert.equal(new Set(hit).size, hit.length); assert.equal(hit[0], 'B'); const e = play(s, { type: 'endRound' }).events.flatMap(x => x.type === 'strikes' && x.spot === CHAPTER.gate ? [x.hero] : []); assert.deepEqual(e, hit); }
  const s = night(9); s.chapter!.found = true; for (const k of s.crew) if (k !== 'R') hero(s, k).at = '1:4'; assert.equal(coming(s).filter(x => x.type === 'strike').length, 1, 'nobody is hit twice');
});
test('the dark comes sooner for a big crew, and at the usual time for a small one', () => {
  for (const n of [1, 2, 3]) assert.equal(law(newBoard(1, crew(n))).darkAt, BOARD.seaRisesAt - CHAPTER.sooner[0]);
  for (const n of sizes) { const s = newBoard(1, crew(n)); assert.equal(law(s).darkAt, CHAPTER.calm); assert.ok(seaNeeds(s) > 6, 'never in the first round'); s.round = 2; assert.ok(seaNeeds(s) > 6, 'or the second'); s.chapter!.opened = 1; assert.equal(law(s).darkAt, BOARD.seaRisesAt - sizeOf(s).soon!); }
});
test('enough shrines open for everyone, and nobody shares a secret goal', () => {
  for (const n of sizes) { const { hidden } = newBoard(5, crew(n), '', true); assert.equal(new Set(Object.values(hidden!).map(x => x.aim)).size, n); }
  let s = newBoard(5, crew(9), '', true); for (let i = 0; i < 4000 && s.night < 2; i++) { const all = legal(s); s = play(s, all.find(a => a.type === 'finish' || a.type === 'again' || a.type === 'endRound' || a.type === 'setOut') ?? all[0]).state; if (s.phase === 'end') break; }
  if (s.night === 2) { assert.equal(new Set(openGods(s)).size, Math.max(3, s.crew.length)); }
});
test('a hero can only join while there is room in the crew', () => {
  const s = newBoard(2, crew(5)); assert.equal(s.most, 5); s.night = 2; assert.ok(!legal(s).some(a => a.type === 'join')); const t = play(s, { type: 'stay', hero: 'R' }).state; assert.ok(legal(t).some(a => a.type === 'join'));
  const small = newBoard(2, crew(3)); assert.equal(small.most, undefined);
});
test('whole games with four to nine heroes always finish', () => { for (const n of sizes) for (const seed of [1, 2]) playHeroes(seed, crew(n)); });
