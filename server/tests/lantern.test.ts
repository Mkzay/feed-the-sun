import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, isSecret, legal, lit, type BAction, type BState } from '../../src/engine/board.ts';
import { MARKET } from '../../src/engine/board-map.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { HEROES } from '../../src/engine/rules.ts';
import { LANTERN_IDLE_MS } from '../../src/online/protocol.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  chooseSeat,
  createRoomRecord,
  heardIn,
  disconnectSeat,
  joinRoomSeat,
  moveLantern,
  startRoomGame,
  type RoomRecord,
} from '../src/room-logic.ts';

/** A game for two or three, already outside the gate. */
function outside(players = 2, seed = 11): RoomRecord {
  const room = createRoomRecord({ code: 'K7M4P', mode: 'table', now: 0 });
  for (let i = 1; i <= players; i++) joinRoomSeat(room, { playerId: `p${i}`, nickname: `P${i}`, role: 'player', now: 0 });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed, now: 0 }).ok, true);
  for (let i = 1; i <= players; i++) act(room, i, { type: 'setOut' });
  assert.equal(room.state!.phase, 'dive');
  return room;
}
const holder = (room: RoomRecord) => room.lantern?.hero ?? null;
const act = (room: RoomRecord, i: number, action: BAction, now = 1) => applyRoomMove(room, { playerId: `p${i}`, action, now });
const see = (room: RoomRecord, i: number, now = 1) => buildSnapshotFor(room, { role: 'player', playerId: `p${i}`, now });
const walkOf = (room: RoomRecord, k: 'R' | 'B' | 'L') => legal(room.state!).find((a) => a.type === 'walk' && a.hero === k)!;

test('the first hero to move picks up the lantern, and then nobody else can move', () => {
  const room = outside();
  assert.equal(holder(room), null);
  assert.ok(see(room, 1).yourActions.some((a) => a.type === 'walk') && see(room, 2).yourActions.some((a) => a.type === 'walk'));
  assert.equal(act(room, 1, walkOf(room, 'R')).ok, true);
  assert.equal(holder(room), 'R');
  assert.equal(act(room, 2, walkOf(room, 'B')).ok, false);
  assert.deepEqual(see(room, 2).yourActions.filter((a) => 'hero' in a && !isSecret(a)), []);
});

test('the lantern can be passed early, taken again later, or left for anybody', () => {
  const room = outside(3);
  act(room, 1, walkOf(room, 'R'));
  assert.equal(moveLantern(room, 'p2', { do: 'pass', hero: 'L' }, 1).ok, false, 'only the holder passes it');
  assert.equal(moveLantern(room, 'p1', { do: 'pass', hero: 'L' }, 1).ok, true);
  assert.deepEqual([room.lantern?.hero, room.lantern?.seatId], ['L', 's3']);
  assert.equal(act(room, 1, walkOf(room, 'R')).ok, false);
  assert.equal(moveLantern(room, 'p3', { do: 'free' }, 1).ok, true);
  assert.equal(act(room, 1, walkOf(room, 'R')).ok, true, 'it comes back to somebody who still has actions');
});

test('a holder with no actions left, or who has gone quiet, does not keep the lantern', () => {
  const room = outside();
  act(room, 1, walkOf(room, 'R'));
  assert.deepEqual(see(room, 2, 2).you.canTake, []);
  assert.deepEqual(see(room, 2, LANTERN_IDLE_MS + 1).you.canTake, ['B']);
  hero(room.state!, 'R').actions = 0;
  assert.deepEqual(see(room, 2, 2).you.canTake, ['B']);
});

test('being ready lasts while friends finish their turns, and only waits for heroes still standing', () => {
  const room = outside();
  act(room, 1, { type: 'endRound' });
  assert.equal(act(room, 2, walkOf(room, 'B')).ok, true);
  assert.deepEqual(room.ready.map((r) => r.seats), [['s1']], 'the first player does not have to say it again');
  act(room, 2, { type: 'endRound' });
  assert.equal(room.state!.round, 2);
  hero(room.state!, 'R').hp = 0;
  act(room, 2, { type: 'endRound' });
  assert.equal(room.state!.round, 3, 'a fallen friend holds nobody up');
});

test('the round ends by itself when the last friend it was waiting for goes home', () => {
  const room = outside(), s = room.state!;
  hero(s, 'R').at = '1:5';
  act(room, 1, { type: 'endRound' });
  hero(s, 'B').at = '1:12';
  hero(room.state!, 'B').at = legalStart(room);
  const home = legal(room.state!).find((a) => a.type === 'walk' && a.hero === 'B' && a.to === MARKET)!;
  assert.equal(act(room, 2, home).ok, true);
  assert.equal(hero(room.state!, 'B').home, true);
  assert.equal(room.state!.round, 2);
});

test('the crew can move a friend who is away, and gives the hero back when they return', () => {
  const room = outside();
  disconnectSeat(room, 'p2', 1);
  assert.ok(see(room, 1).you.canTake.includes('B'));
  assert.equal(moveLantern(room, 'p1', { do: 'take', hero: 'B' }, 1).ok, true);
  assert.equal(act(room, 1, walkOf(room, 'B')).ok, true);
  joinRoomSeat(room, { playerId: 'p2', role: 'player', now: 2 });
  assert.equal(see(room, 2, 2).you.hero, 'B');
  moveLantern(room, 'p1', { do: 'free' }, 2);
  assert.equal(moveLantern(room, 'p1', { do: 'take', hero: 'B' }, 2).ok, false);
});

/** A place one step from the Market. */
function legalStart(room: RoomRecord): string {
  const s = structuredClone(room.state!);
  hero(s, 'B').at = MARKET;
  const out = legal(s).find((a) => a.type === 'walk' && a.hero === 'B');
  return out && 'to' in out ? (out.to as string) : '1:1';
}

/** Plays rounds until the dark has taken Ring 1, with everybody standing still. */
function untilDark(room: RoomRecord, voters: number[]) {
  const s = room.state!; s.sun = 'guttering'; s.round = 20;
  for (let i = 0; i < 12 && room.state!.phase === 'dive'; i++) for (const v of voters) act(room, v, { type: 'endRound' });
}

test('the dark never takes a hero whose player is away', () => {
  for (const hp of [0, 3]) {
    const room = outside(2, 5), s = room.state as BState;
    Object.assign(hero(s, 'B'), { at: '1:12', hp, gems: 2 });
    hero(s, 'R').at = MARKET; hero(s, 'R').hp = hero(s, 'R').max;
    disconnectSeat(room, 'p2', 1);
    s.sun = 'out'; assert.equal(lit(s), 0);
    untilDark(room, [1]);
    const b = hero(room.state!, 'B');
    assert.equal(b.lost, false, `lost with ${hp} health`);
    assert.equal(room.state!.gone.length, 0);
  }
});

/** The next evening, with heroes lost on the way. */
function evening(players: number, lost: HeroId[], gone: HeroId[] = []): RoomRecord {
  const room = outside(players), s = room.state!;
  for (const k of s.crew) Object.assign(hero(s, k), lost.includes(k) ? { lost: true, hp: 0 } : { home: true, at: MARKET });
  s.gone.push(...gone);
  Object.assign(s, { phase: 'dawn', sun: 'dimming', dawn: { toll: [], taken: [], rose: null } });
  for (let i = 1; i <= players; i++) act(room, i, { type: 'nextNight' });
  assert.equal(room.state!.phase, 'bargain');
  return room;
}

test('a player whose hero is lost picks any hero nobody plays', () => {
  const room = evening(2, ['B']);
  const you = see(room, 2).you;
  assert.equal(you.lost, true);
  assert.deepEqual(you.canPlay, HEROES.filter((k) => k !== 'R' && k !== 'B'));
  assert.equal(chooseSeat(room, 'p2', { hero: 'R' }).ok, false, 'never a friend’s hero');
  assert.equal(chooseSeat(room, 'p2', { hero: 'L' }).ok, true);
  assert.deepEqual(room.state!.crew, ['R', 'L']);
  assert.equal(see(room, 2).you.lost, false);
});

test('with no heroes left, two friends share one', () => {
  const room = evening(3, ['L'], ['P', 'W', 'D', 'U', 'Q', 'H']);
  assert.equal(room.players[2].hero, 'R');
  for (let i = 1; i <= 3; i++) act(room, i, { type: 'setOut' });
  assert.equal(act(room, 3, walkOf(room, 'R')).ok, true);
});

test('heroes can be changed in the Market, but not after buying something', () => {
  const room = evening(2, []);
  assert.deepEqual(see(room, 1).you.canPlay, HEROES.filter((k) => k !== 'R' && k !== 'B'));
  assert.equal(act(room, 1, { type: 'stay', hero: 'B' }).ok, false, 'nobody sends a friend home');
  assert.equal(chooseSeat(room, 'p1', { hero: 'L' }).ok, true);
  assert.deepEqual([room.state!.crew, room.state!.bench], [['B', 'L'], ['R']]);
  assert.equal(act(room, 1, legal(room.state!).find((a) => a.type === 'buy' && a.hero === 'L')!).ok, true);
  assert.deepEqual(see(room, 1).you.canPlay, []);
});

test('friends can only give, never take', () => {
  const room = outside(), s = room.state!;
  for (const k of ['R', 'B'] as const) Object.assign(hero(s, k), { at: '1:12', gems: 2 });
  const give = legal(s).filter((a) => a.type === 'give');
  assert.ok(give.some((a) => a.hero === 'R') && give.some((a) => a.hero === 'B'));
  assert.equal(act(room, 1, give.find((a) => a.hero === 'B')!).ok, false);
  assert.equal(act(room, 1, give.find((a) => a.hero === 'R')!).ok, true);
});

test('a secret reaches its own player, and leaves no trace for anybody else', () => {
  const room = outside(3), s = room.state!;
  hero(s, 'R').gems = 3;
  assert.equal(act(room, 2, walkOf(room, 'B')).ok, true);
  const res = act(room, 1, { type: 'keep', hero: 'R', gems: 2 });
  assert.ok(res.ok && res.applied);
  assert.equal(holder(room), 'B', 'keeping a gem back never touches the lantern');
  if (res.ok) {
    assert.deepEqual(heardIn(res.happened, 'B'), { action: null, events: [], bySeatId: null });
    assert.deepEqual(heardIn(res.happened, null).events, []);
    assert.equal(heardIn(res.happened, 'R').events.length, 1);
  }
  assert.equal(act(room, 2, { type: 'keep', hero: 'R', gems: 0 }).ok, false);
  assert.equal(see(room, 1).state!.hidden!.R!.keep, 2);
  for (const other of [see(room, 2), see(room, 3), buildSnapshotFor(room, { role: 'display', playerId: null })]) {
    assert.equal(other.state!.hidden!.R, undefined);
    assert.ok(!other.yourActions.some((a) => (a.type === 'keep' || a.type === 'pocket') && a.hero === 'R'));
  }
  disconnectSeat(room, 'p1', 2);
  assert.ok(!see(room, 2, 3).yourActions.some((a) => a.type === 'keep' && a.hero === 'R'), 'not even while they are away');
});

test('going back out needs everybody, and the same night goes on for the whole crew', () => {
  const room = outside(), s = room.state!; s.round = 3;
  for (const k of ['R', 'B'] as HeroId[]) { const h = hero(s, k); h.at = '1:0'; h.gems = 2; h.actions = 2; }
  assert.equal(act(room, 1, { type: 'walk', hero: 'R', to: MARKET }).ok, true);
  moveLantern(room, 'p1', { do: 'free' }, 1);
  assert.equal(act(room, 2, { type: 'walk', hero: 'B', to: MARKET }).ok, true);
  assert.equal(room.state!.phase, 'choose');
  const night = room.state!.night, round = room.state!.round;
  assert.equal(act(room, 1, { type: 'backOut' }).ok, true);
  assert.equal(room.state!.phase, 'choose', 'one voice is not enough');
  assert.equal(act(room, 2, { type: 'backOut' }).ok, true);
  assert.equal(room.state!.phase, 'dive'); assert.equal(room.state!.night, night); assert.ok(room.state!.round > round);
  assert.ok(see(room, 1).yourActions.some((a) => a.type === 'walk') && see(room, 2).yourActions.some((a) => a.type === 'walk'));
});
