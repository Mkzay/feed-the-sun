import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, legal, type BAction, type BState } from '../../src/engine/board.ts';
import { MARKET } from '../../src/engine/board-map.ts';
import { plansFor } from '../../src/engine/plans.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { QUIET_MS, MAX_SAY_CHARS, TALK_BURST, TALK_BURST_MS, TALK_KEPT, VOTE_MS } from '../../src/online/protocol.ts';
import { applyRoomMove, buildSnapshotFor, createRoomRecord, disconnectSeat, joinRoomSeat, moreTime, nextDeadlineForRoom, say, startRoomGame, sweepRoomTimeouts, votePlan, type RoomRecord } from '../src/room-logic.ts';

const act = (room: RoomRecord, i: number, action: BAction, now = 1) => applyRoomMove(room, { playerId: `p${i}`, action, now });
const see = (room: RoomRecord, i: number, now = 1) => buildSnapshotFor(room, { role: 'player', playerId: `p${i}`, now });
const walkOf = (room: RoomRecord, k: HeroId) => legal(room.state!).find((a) => a.type === 'walk' && a.hero === k)!;
/** The alarm, with every phone still answering. */
const ring = (room: RoomRecord, now: number) => { for (const p of room.players) if (p.connected) p.lastSeenAt = now; return sweepRoomTimeouts(room, now); };
function gather(players = 2, seed = 11): RoomRecord {
  const room = createRoomRecord({ code: 'K7M4P', mode: 'remote', now: 0 });
  for (let i = 1; i <= players; i++) joinRoomSeat(room, { playerId: `p${i}`, nickname: `P${i}`, role: 'player', now: 0 });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed, now: 0 }).ok, true); return room;
}
function outside(players = 2): RoomRecord { const room = gather(players); for (let i = 1; i <= players; i++) act(room, i, { type: 'setOut' }); assert.equal(room.state!.phase, 'dive'); return room; }
/** Everyone is home with these gems. */
function morning(players: number, each: number): RoomRecord {
  const room = outside(players), s = room.state!; s.awake = [];
  for (const k of s.crew) { const h = hero(s, k); h.at = '1:0'; h.gems = each; h.actions = 2; }
  for (let i = 1; i <= players; i++) { const k = room.players[i - 1].hero as HeroId; assert.equal(act(room, i, { type: 'walk', hero: k, to: MARKET }).ok, true); }
  assert.equal(room.state!.phase, 'choose'); return room;
}

const stay = (room: RoomRecord, i: number, k: HeroId, now = 1) => act(room, i, { type: 'wait', hero: k }, now);

test('nobody is hurried until somebody waits for them, and then everybody sees the time left', () => {
  const room = outside(3); act(room, 1, walkOf(room, 'R'), 100); assert.equal(see(room, 2, 1100).clock, null, 'all three still have moves');
  stay(room, 1, 'R', 200); const c = see(room, 2, 1200).clock!; assert.equal(c.kind, 'turn'); assert.deepEqual(c.seats, ['s2', 's3']); assert.equal(c.left, QUIET_MS - 1000);
  assert.equal(nextDeadlineForRoom(room, { heartbeatTimeoutMs: 1e9 }), 200 + QUIET_MS);
  act(room, 2, walkOf(room, 'B'), 5000); assert.equal(see(room, 3, 5000).clock!.left, QUIET_MS, 'every move starts it again');
});

test('a quiet player cannot hold the others up, and plays on as soon as they are back', () => {
  const room = outside(2); stay(room, 1, 'R', 0);
  assert.equal(ring(room, QUIET_MS - 1).changed, false); const r = ring(room, QUIET_MS); assert.ok(r.changed && r.happened.events.some((e) => e.type === 'round')); assert.equal(room.state!.round, 2);
  assert.equal(see(room, 1).players[1].idle, true); assert.equal(see(room, 1, QUIET_MS).clock, null);
  stay(room, 1, 'R', 60_000); assert.equal(room.state!.round, 3, 'the next round does not wait for them at all');
  assert.equal(act(room, 2, walkOf(room, 'B'), 60_001).ok, true); assert.ok(!see(room, 2).players[1].idle); stay(room, 1, 'R', 60_002); assert.equal(room.state!.round, 3, 'and now it waits for them again');
});

test('more time starts the clock again', () => {
  const room = outside(2); stay(room, 1, 'R', 0);
  assert.equal(moreTime(room, 'p1', 10).ok, false, 'only for whoever it waits for'); assert.equal(moreTime(room, 'p2', 40_000).ok, true);
  assert.equal(ring(room, 50_000).changed, false); assert.equal(room.state!.round, 1); ring(room, 40_000 + QUIET_MS); assert.equal(room.state!.round, 2);
});

test('with everybody quiet, the game just waits', () => {
  const still = outside(2); act(still, 1, walkOf(still, 'R'), 0); for (let i = 1; i < 6; i++) ring(still, i * QUIET_MS); assert.equal(still.state!.round, 1);
  const home = outside(2); stay(home, 1, 'R', 0); for (let i = 1; i < 9; i++) ring(home, i * QUIET_MS); assert.equal(home.state!.round, 2, 'one round goes on without the quiet player, and then it is the other one’s move');
});

test('the dark never takes a hero whose player has gone quiet', () => {
  const room = outside(2), s = room.state!; Object.assign(hero(s, 'R'), { home: true, at: MARKET }); Object.assign(hero(s, 'B'), { at: '1:12', hp: 0 }); hero(s, 'B').hp = 2; s.sun = 'out'; s.round = 20;
  for (let i = 1; i < 30 && room.state!.phase === 'dive'; i++) ring(room, i * QUIET_MS); assert.notEqual(room.state!.phase, 'dive', 'the night still ends'); assert.equal(hero(room.state!, 'B').lost, false);
});

test('a question nobody answers is answered with the usual thing', () => {
  for (let seed = 1; seed < 400; seed++) {
    const room = gather(2, seed); for (const i of [1, 2]) act(room, i, { type: 'setOut' }, 0); const s = room.state!; s.awake = ['1:12']; Object.assign(hero(s, 'R'), { at: '1:12', gems: 2 }); hero(s, 'B').at = '1:5';
    const f = legal(s).find((a) => a.type === 'fight' && a.hero === 'R'); if (!f || !act(room, 1, f, 0).ok || room.state!.phase !== 'fight') continue;
    const hp = hero(room.state!, 'R').hp; ring(room, QUIET_MS); assert.equal(room.state!.phase, 'dive'); assert.ok(hero(room.state!, 'R').hp < hp); return;
  }
  assert.fail('no fight was lost');
});

test('nobody is hurried alone, or in the Market', () => {
  const room = outside(2); act(room, 1, walkOf(room, 'R'), 0); disconnectSeat(room, 'p2', 1); assert.equal(see(room, 1).clock, null);
  const shop = gather(2); act(shop, 1, { type: 'setOut' }, 0); assert.equal(see(shop, 1).clock, null); ring(shop, 600_000); assert.equal(shop.state!.phase, 'bargain');
});

test('nobody reaches into the pile alone: the crew votes, and most votes win', () => {
  const room = morning(3, 2);
  for (const a of [{ type: 'burn' }, { type: 'finish' }, { type: 'pay', hero: 'R' }] as BAction[]) assert.equal(act(room, 1, a).ok, false);
  assert.deepEqual(plansFor(room.state!).map((p) => p.id).slice(0, 2), ['sun', 'debts']); const debts = plansFor(room.state!).find((p) => p.id === 'debts')!;
  assert.equal(votePlan(room, { playerId: 'p1', plan: 'sun', now: 10 }).ok, true); votePlan(room, { playerId: 'p2', plan: 'debts', now: 11 }); assert.equal(room.state!.phase, 'choose');
  const last = votePlan(room, { playerId: 'p3', plan: 'debts', now: 12 }); assert.ok(last.ok && last.applied && last.happened.events.some((e) => e.type === 'paid'));
  assert.equal(room.state!.phase, 'dawn'); assert.equal(room.state!.fed, debts.fed);
});

test('a draw feeds the sun, and a mind can be changed', () => {
  const room = morning(2, 2), sun = plansFor(room.state!)[0];
  votePlan(room, { playerId: 'p1', plan: 'sun', now: 1 }); votePlan(room, { playerId: 'p1', plan: 'debts', now: 2 }); assert.deepEqual(room.ready.map((r) => r.key), ['plan:debts']);
  votePlan(room, { playerId: 'p2', plan: 'sun', now: 3 }); assert.equal(room.state!.phase, 'dawn'); assert.equal(room.state!.fed, sun.fed);
});

test('a vote closes by itself, with the voices it has', () => {
  const room = morning(3, 2); votePlan(room, { playerId: 'p1', plan: 'debts', now: 1000 });
  const c = see(room, 2, 2000).clock!; assert.equal(c.kind, 'vote'); assert.equal(c.left, VOTE_MS - 1000); assert.deepEqual(c.seats, ['s2', 's3']);
  ring(room, 999 + VOTE_MS); assert.equal(room.state!.phase, 'choose'); const r = ring(room, 1000 + VOTE_MS); assert.equal(room.state!.phase, 'dawn'); assert.ok(r.changed && r.happened.events.length);
  act(room, 2, { type: 'nextNight' }, 40_000); assert.equal(room.state!.phase, legal(room.state!).some((a) => a.type === 'rise') ? 'dawn' : 'dawn'); ring(room, 40_000 + VOTE_MS); assert.equal(room.state!.phase, 'bargain', 'the crew walks into the Market together'); assert.equal(room.state!.night, 2);
});

test('gates: once everyone has chosen, most votes win, and a draw takes the near one', () => {
  const far = (room: RoomRecord) => { room.state!.sun = 'bright'; room.state!.open = 2; room.state!.chapter!.opened = 1; return legal(room.state!).find((a) => a.type === 'setOut' && 'far' in a); };
  for (const [votes, wants] of [[['far', 'far', 'near'], 2], [['far', 'near', 'near'], 1]] as const) {
    const room = gather(3), a = far(room); assert.ok(a, 'both gates are open'); votes.forEach((v, i) => assert.equal(act(room, i + 1, v === 'far' ? a : { type: 'setOut' }).ok, true));
    assert.equal(room.state!.phase, 'dive'); const at = hero(room.state!, 'R').at; assert.equal(at === MARKET ? 1 : 2, wants, at);
  }
  const two = gather(2), a = far(two)!; act(two, 1, a); act(two, 2, { type: 'setOut' }); assert.equal(two.state!.phase, 'dive'); assert.equal(hero(two.state!, 'R').at, MARKET);
});

test('whatever the plan, the sun never goes out while there is a gem', () => {
  for (let gems = 1; gems <= 8; gems++) { const s: BState = morning(2, gems).state!; for (const p of plansFor(s)) { assert.notEqual(p.sun, 'out'); assert.ok(p.owed >= 0 && p.left >= 0); } }
});

test('friends can talk: quick calls and their own words, never too much at once', () => {
  const room = gather(2), one = say(room, { playerId: 'p1', call: 'gate', now: 0 }); assert.ok(one.ok && one.line.text === 'Come to the gate' && one.line.nickname === 'P1');
  const odd = say(room, { playerId: 'p2', text: '  hi\u202e\u0000 \n there  ', now: 0 }); assert.ok(odd.ok); assert.equal(odd.line.text, 'hi there');
  const long = say(room, { playerId: 'p2', text: 'x'.repeat(900), now: 0 }); assert.ok(long.ok && long.line.text.length === MAX_SAY_CHARS);
  for (const bad of ['', '   ', 7, null, { a: 1 }]) assert.equal(say(room, { playerId: 'p1', text: bad, now: 0 }).ok, false); assert.equal(say(room, { playerId: 'p1', call: 'constructor', now: 0 }).ok, false); assert.equal(say(room, { playerId: 'nobody', text: 'hi', now: 0 }).ok, false);
  for (let i = 1; i < TALK_BURST; i++) assert.equal(say(room, { playerId: 'p1', text: 'a', now: 1 }).ok, true); assert.equal(say(room, { playerId: 'p1', text: 'a', now: 2 }).ok, false); assert.equal(say(room, { playerId: 'p1', text: 'a', now: 2 + TALK_BURST_MS }).ok, true);
  for (let i = 0; i < 60; i++) say(room, { playerId: 'p1', text: `${i}`, now: 1e6 + i * TALK_BURST_MS }); assert.equal(room.talk!.length, TALK_KEPT); assert.equal(room.talk!.at(-1)!.text, '59');
});
