import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIMS, HIDE, WHISPERS, aimed, dealOf, has, heardBy, isSecret, legal, newBoard, offer, openGods, play, unseen, type BState } from '../src/engine/board.ts';
import { MARKET, nextTo } from '../src/engine/board-map.ts';
import type { FirstGod as GodId, HeroId } from '../src/engine/types.ts';

const start = (seed = 7, crew: HeroId[] = ['R', 'B', 'L']) => newBoard(seed, crew, '', true);
const out = (change: (s: BState) => void = () => {}, seed = 7, crew?: HeroId[]) => { const s = play(start(seed, crew), { type: 'setOut' }).state; change(s); return s; };
/** Everybody walks in, and the pile is on the table. */
const home = (s: BState) => { const t = structuredClone(s); for (const k of t.crew) Object.assign(t.heroes[k]!, { at: MARKET, home: true }); return play(t, { type: 'endRound' }); };
const offered = (god: GodId, k: HeroId = 'R') => (s: BState) => { s.hidden![k]!.deals = [{ god, ...WHISPERS[god], night: s.night, said: null, done: false }]; };

test('a game alone has no secrets', () => { const s = newBoard(7, ['R', 'B']); assert.equal(s.hidden, undefined); assert.ok(!legal(play(s, { type: 'setOut' }).state).some(isSecret)); });
test('everyone gets a different goal', () => { for (let i = 0; i < 60; i++) { const all = Object.values(start(i).hidden!).map(x => x.aim); assert.equal(new Set(all).size, 3); } });
test('gems kept back never reach the pile, and nobody hears about it', () => {
  let s = out(s => { s.heroes.R!.gems = 4; s.heroes.B!.gems = 3; }); s = play(s, { type: 'keep', hero: 'R', gems: 2 }).state; assert.equal(s.heroes.R!.gems, 4);
  const r = home(s); assert.equal(r.state.choosing!.pool, 5); assert.equal(r.state.hidden!.R!.pocket, 2); assert.equal(r.events.filter(x => heardBy(x) === 'R').length, 1);
});
test('you can only keep what you brought', () => { let s = out(s => { s.heroes.R!.gems = 1; }); s = play(s, { type: 'keep', hero: 'R', gems: 2 }).state; const r = home(s).state; assert.equal(r.hidden!.R!.pocket, 1); assert.equal(r.choosing!.pool, 0); });
test('kept gems pay your own debt, or go back on the pile, and starting again does not undo it', () => {
  let s = home(play(out(s => { s.heroes.R!.gems = 4; s.heroes.R!.debt = 2; }), { type: 'keep', hero: 'R', gems: 2 }).state).state; assert.equal(s.heroes.R!.debt, 2);
  s = play(s, { type: 'pocket', hero: 'R', on: 'debt' }).state; s = play(s, { type: 'pocket', hero: 'R', on: 'pile' }).state; s = play(s, { type: 'resetChoice' }).state;
  assert.deepEqual([s.heroes.R!.debt, s.choosing!.pool, s.hidden!.R!.pocket, s.hidden!.R!.returned, s.hidden!.R!.paidSelf], [1, 3, 0, 1, 1]);
});

test('returning all kept gems to the pile is tracked honestly', () => {
  let s = home(play(out(s => { s.heroes.R!.gems = 4; }), { type: 'keep', hero: 'R', gems: 2 }).state).state;
  s = play(s, { type: 'pocket', hero: 'R', on: 'pile' }).state;
  s = play(s, { type: 'pocket', hero: 'R', on: 'pile' }).state;
  assert.equal(s.hidden!.R!.kept, 2);
  assert.equal(s.hidden!.R!.returned, 2);
  assert.equal(s.hidden!.R!.pocket, 0);
  assert.equal(s.hidden!.R!.paidSelf ?? 0, 0);
});
test('a whisper comes to one hero a night, from the second night, never twice running', () => {
  for (let i = 0; i < 40; i++) { let s = start(i), last: HeroId | undefined; assert.equal(s.crew.filter(k => dealOf(s, k)).length, 0);
    for (let n = 2; n < 7; n++) { s = structuredClone(s); s.phase = 'dawn'; for (const k of s.crew) s.heroes[k]!.debt = 0; s = play(s, { type: 'nextNight' }).state; const who = s.crew.filter(k => dealOf(s, k)); assert.ok(who.length <= 1); if (who[0]) { assert.notEqual(who[0], last); const d = dealOf(s, who[0])!; assert.ok(!openGods(s).includes(d.god) || offer(s, d.god) !== d.gift); } last = who[0]; } }
});
test('saying no costs nothing', () => { let s = start(); offered('V')(s); s = play(s, { type: 'deal', hero: 'R', yes: false }).state; assert.ok(!has(s, 'R', 'V')); assert.ok(!legal(s).some(a => a.type === 'deal')); s = play(s, { type: 'setOut' }).state; const debt = s.heroes.R!.debt; assert.equal(home(s).state.heroes.R!.debt, debt); });
test('Vessa wants two gems kept back. Breaking your word costs debt, but never a hero', () => {
  for (const [gems, debt, after] of [[2, 0, 0], [1, 0, 2], [0, 3, 3]] as const) { let s = start(); offered('V')(s); s = play(s, { type: 'deal', hero: 'R', yes: true }).state; assert.ok(has(s, 'R', 'V')); s = play(s, { type: 'setOut' }).state; Object.assign(s.heroes.R!, { gems, debt }); s = play(s, { type: 'keep', hero: 'R', gems: 2 }).state; const r = home(s).state; assert.equal(r.heroes.R!.debt, after); assert.equal(dealOf(r, 'R')!.done, gems === 2); }
});
test('Ansel wants you to stand still, and Ilien wants you home last', () => {
  let s = start(); offered('A')(s); s = play(s, { type: 'deal', hero: 'R', yes: true }).state; assert.ok(s.heroes.R!.stand); s = play(s, { type: 'setOut' }).state; s.heroes.R!.at = '1:5'; s.heroes.R!.actions = 2; assert.ok(dealOf(play(s, { type: 'endRound' }).state, 'R')!.done);
  s.heroes.R!.actions = 1; assert.ok(!dealOf(play(s, { type: 'endRound' }).state, 'R')!.done);
  s = start(); offered('I')(s); s = play(s, { type: 'deal', hero: 'R', yes: true }).state; assert.ok(s.heroes.R!.mask); s = play(s, { type: 'setOut' }).state; s.awake = []; s.heroes.B!.home = s.heroes.L!.home = true; s.heroes.R!.at = nextTo(MARKET)[0]; s.heroes.R!.actions = 3;
  const walk = legal(s).find(a => a.type === 'walk' && a.hero === 'R' && a.to === MARKET); assert.ok(walk); assert.ok(dealOf(play(s, walk!).state, 'R')!.done);
});
test('nobody else sees any of it, not even through the gift', () => {
  let s = start(); offered('A')(s); s = play(s, { type: 'deal', hero: 'R', yes: true }).state;
  assert.deepEqual(Object.keys(unseen(s, 'B').hidden!), ['B']); assert.deepEqual(unseen(s, null).hidden, {}); assert.equal(unseen(s, 'B').heroes.R!.stand, false); assert.equal(unseen(s, 'R').heroes.R!.stand, true);
});
test('when the gate is open, everybody sees everything, and a goal reached is worth a health', () => {
  let s = home(out(s => { s.chapter!.opened = 1; s.hidden!.R = { aim: 'hunter', have: AIMS.hunter, won: false, keep: 0, pocket: 0, kept: 0, deals: [] }; s.hidden!.B = { aim: 'digger', have: 0, won: false, keep: 0, pocket: 0, kept: 0, deals: [] }; for (const k of s.crew) s.heroes[k]!.debt = 0; s.heroes.R!.gems = 9; })).state;
  const max = s.heroes.R!.max; assert.ok(aimed(s, 'R')); for (let i = 0; i < 7; i++) s = play(s, { type: 'burn' }).state; const r = play(s, { type: 'finish' });
  assert.ok(r.events.some(x => x.type === 'bared')); assert.ok(r.state.bared); assert.equal(r.state.hidden!.R!.won, true); assert.equal(r.state.hidden!.B!.won, false); assert.ok(r.state.heroes.R!.max >= max + HIDE.health - 1); assert.equal(Object.keys(unseen(r.state, 'B').hidden!).length, 3);
  assert.ok(!legal(play(play(r.state, { type: 'nextNight' }).state, { type: 'setOut' }).state).some(a => a.type === 'keep'));
});
test('giving a gem and getting it back is not giving', () => {
  let s = out(s => { s.hidden!.R!.aim = 'giver'; s.hidden!.R!.have = 0; s.hidden!.B!.aim = 'loner'; for (const k of ['R', 'B'] as const) Object.assign(s.heroes[k]!, { at: '1:5', gems: 3 }); });
  s = play(s, { type: 'give', hero: 'R', to: 'B', gems: 2 }).state; assert.equal(s.hidden!.R!.have, 2); s = play(s, { type: 'give', hero: 'B', to: 'R', gems: 2 }).state; assert.equal(s.hidden!.R!.have, 0);
});
