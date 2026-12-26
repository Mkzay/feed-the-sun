import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, CHAPTER, bossAt, bossOf, coming, enemyAt, foeNeeds, hero, knows, law, legal, maybe, mend, newBoard, nextClue, play, quest, result, risers, sunNeeds, threeNights, type BState } from '../src/engine/board.ts';
import { CLUES, ERRANDS, HIDING } from '../src/engine/clues.ts';
import { MARKET, ringOf, steps } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
const CREWS = [['R'], ['B'], ['L'], ['R', 'B'], ['R', 'L'], ['B', 'L'], ['R', 'B', 'L']] as HeroId[][];
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 0) % 100000) / 100000; };
const out = (crew: HeroId[] = ['R'], seed = 7) => play(newBoard(seed, crew), { type: 'setOut' }).state;
/** At the gate with the key, everyone fresh, and nothing else awake. */
const facing = (crew: HeroId[] = ['R'], seed = 7) => { const s = out(crew, seed); s.chapter!.found = true; s.awake = []; for (const k of crew) { hero(s, k).at = CHAPTER.gate; hero(s, k).actions = 9; } return s; };

test('the clues always leave exactly one place, wherever the key is', () => {
  for (const key of HIDING) assert.deepEqual(HIDING.filter(p => Object.values(CLUES).filter(t => t.includes(key)).every(t => t.includes(p))), [key]);
  for (const list of Object.values(CLUES)) for (const id of list) assert.equal(ringOf(id), 1);
  for (const [a, b] of ERRANDS) assert.ok(steps(a, b) >= 1 && steps(a, b) <= 3);
});
test('the key is never beside a gate, and moves well away from last time', () => {
  for (const last of HIDING) for (let i = 0; i < 40; i++) { const k = newBoard(i, ['R'], last).chapter!.key; assert.ok(HIDING.includes(k) && steps(k, last) >= CHAPTER.apart); }
});
for (const crew of CREWS) test(`250 random chapters with ${crew.join('')} always finish and never break a rule`, () => {
  for (let g = 0; g < 250; g++) {
    const r = rng(g + 5); let s = newBoard(g, crew), n = 0, clues = 0;
    while (s.phase !== 'end') {
      const a = legal(s); assert.ok(a.length, 'no dead ends in ' + s.phase); s = play(s, a[Math.floor(r() * a.length)]).state; const c = s.chapter!;
      if (!c.found) { const left = maybe(s); assert.ok(left.includes(c.key), 'a clue never rules out the right place'); assert.ok(c.clues.length >= clues && c.given <= CHAPTER.perNight); clues = c.clues.length; }
      if (c.opened) assert.equal(bossAt(s), null); assert.ok(!(bossAt(s) && s.awake.includes(CHAPTER.gate)), 'one enemy to a place'); assert.ok(c.landed <= bossOf(s).hits);
      for (const k of s.crew) { const h = hero(s, k); assert.ok(h.hp >= 0 && h.hp <= h.max && h.actions >= 0); } assert.ok(n++ < 20000, 'it ends');
    } result(s);
  }
});
test('the warning before a round ends is right with the boss awake', () => {
  let seen = 0;
  for (let g = 0; g < 400; g++) {
    const s = facing(CREWS[g % 7], g), said = coming(s), { state, events } = play(s, { type: 'endRound' }); if (state.phase === 'pain') continue;
    const saw = events.slice(0, events.findIndex(e => e.type === 'roll') >>> 0); assert.deepEqual(said.filter(x => x.type === 'strike').map(x => x.hero), saw.filter(e => e.type === 'strikes').map(e => e.hero)); seen++;
  } assert.ok(seen > 50);
});
test('every fourth place searched gives a clue, twice a night, and three clues are enough to know the key', () => {
  let s = out(); const c = () => s.chapter!; const spots = HIDING.filter(id => id !== c().key); let n = 0;
  for (const id of spots.slice(0, 12)) { s.awake = []; s.round = 1; s.rises = 0; s.phase = 'dive'; const h = hero(s, 'R'); h.at = id; h.actions = 4; h.hp = h.max; h.gems = 0; const act = legal(s).find(a => a.type === 'search'); if (!act) { assert.equal(nextClue(s), 0); continue; } s = play(s, act).state; n++; assert.equal(c().clues.length, Math.min(CHAPTER.perNight, Math.floor(n / CHAPTER.clueEvery))); }
  assert.equal(quest(s), 'clues'); assert.ok(!knows(s));
});
test('the key is only found once the crew knows what to look for, and finding it wakes the boss', () => {
  const at = (clues: number) => { const s = out(); const c = s.chapter!; c.clues = Object.keys(CLUES).filter(id => CLUES[id].includes(c.key)).slice(0, clues).map(id => ({ id, at: '1:0' })); hero(s, 'R').at = c.key; s.awake = []; return s; };
  const early = play(at(2), { type: 'search', hero: 'R' }).state; assert.ok(!early.chapter!.found); assert.ok(!early.chapter!.hunted.length, 'the place is not crossed off');
  const { state, events } = play(at(3), { type: 'search', hero: 'R' }); assert.ok(state.chapter!.found); assert.equal(bossAt(state), CHAPTER.gate); assert.ok(events.some(e => e.type === 'bossWakes')); assert.equal(quest(state), 'boss');
});
test('the boss takes as many hits as it should, then the gate opens for good and everyone has a step to take', () => {
  for (const crew of CREWS) {
    let s = facing(crew), n = 0; const k = crew[0]; assert.equal(foeNeeds(s, CHAPTER.gate), bossOf(s).need);
    while (!s.chapter!.opened && n++ < 500) { hero(s, k).hp = hero(s, k).max; hero(s, k).actions = 5; const a = legal(s).find(x => x.type === 'fight' && 'hero' in x && x.hero === k) ?? legal(s).find(x => x.type !== 'endRound')!; s = play(s, a).state; }
    assert.equal(s.chapter!.landed, bossOf(s).hits); assert.ok(s.open >= 2); assert.deepEqual(s.chapter!.owed, crew); assert.equal(quest(s), 'gate'); assert.ok(!enemyAt(s, CHAPTER.gate));
    s.phase = 'dawn'; assert.deepEqual(risers(s), crew); assert.ok(legal(s).some(a => a.type === 'stop'));
  }
});
test('the boss heals between nights, and the crew keeps the key and the clues', () => {
  const s = facing(); s.chapter!.landed = 3; s.chapter!.clues = [{ id: 'left', at: '1:0' }]; s.phase = 'dawn'; s.dawn = { rose: null } as never; const next = play(s, { type: 'nextNight' }).state;
  assert.equal(next.chapter!.landed, 0); assert.ok(next.chapter!.found); assert.equal(next.chapter!.clues.length, 1); assert.equal(bossAt(next), CHAPTER.gate); assert.equal(next.night, 2);
});
test('no trick makes the boss vanish: each one lands a single hit', () => {
  const l = facing(['L']); hero(l, 'L').forgetMe = 1; const a = play(l, legal(l).find(x => x.type === 'forgetMe')!).state; assert.equal(a.chapter!.landed, 1); assert.equal(bossAt(a), CHAPTER.gate);
  assert.ok(!legal(facing(['R'])).some(x => x.type === 'neverFull'));
});
test('once open, a night can start from the gate, and there is no last night', () => {
  const s = newBoard(3, ['R']); assert.ok(!legal(s).some(a => 'far' in a)); s.chapter!.found = true; s.chapter!.opened = 1; s.open = 2; const far = legal(s).find(a => 'far' in a)!; assert.equal(hero(play(s, far).state, 'R').at, CHAPTER.gate);
  let t = newBoard(4, ['R', 'B']); let before: string | null = null; for (let i = 0; i < 30; i++) { t.phase = 'dawn'; t.sun = 'bright'; t.dawn = { rose: null } as never; t = play(t, { type: 'nextNight' }).state; assert.ok(t.omen && t.omen !== before, 'never the same omen twice running'); before = t.omen; for (const g of ['V', 'A', 'I'] as const) assert.ok(t.offers[g][t.night - 1]); } assert.equal(t.night, 31);
});
test('debt is one a night, and the sun asks one more after three nights, but never more than that', () => {
  const s = newBoard(1, ['R']); assert.equal(law(s).debt, CHAPTER.debt); const at = (night: number) => { s.night = night; s.omen = null; return sunNeeds(s); }; assert.deepEqual([1, 2, 3, 4, 9, 30].map(at), [7, 7, 7, 8, 8, 8]);
});
test('jobs pay: the lamp quiets the ring, and an errand is carried from one door to another for a clue', () => {
  const s = out(); const [from, to] = ERRANDS[0]; s.tasks = [{ id: 'errand', ring: 1, need: 1, have: 0, at: [from, to], by: null }]; s.awake = []; hero(s, 'R').at = from; const a = play(s, { type: 'pick', hero: 'R' }).state; assert.equal(a.tasks[0].by, 'R');
  hero(a, 'R').at = to; a.awake = []; const b = play(a, { type: 'deliver', hero: 'R' }).state; assert.equal(b.chapter!.clues.length, 1); assert.equal(b.tasks[0].have, 1); assert.equal(b.open, 1, 'jobs no longer open the gate');
});
test('an old three-night game still finishes the old way', () => {
  const old = threeNights(8, ['R', 'B']) as unknown as Record<string, unknown>; old.version = 5; delete old.chapter; const s = mend(old as never)!; assert.equal(s.version, 6); assert.equal(s.chapter, null); assert.equal(quest(s), null); const r = rng(3); let t: BState = s, n = 0; while (t.phase !== 'end' && n++ < 5000) { const a = legal(t); t = play(t, a[Math.floor(r() * a.length)]).state; assert.ok(t.night <= BOARD.nights); } assert.equal(t.phase, 'end');
});
void MARKET;
