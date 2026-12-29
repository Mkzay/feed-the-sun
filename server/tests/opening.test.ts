import assert from 'node:assert/strict';
import test from 'node:test';
import { FILM_MS, QUIET_MS } from '../../src/online/protocol.ts';
import { applyRoomMove, buildSnapshotFor, createRoomRecord, disconnectSeat, filmLost, filmSeen, joinRoomSeat, nextDeadlineForRoom, startRoomGame, sweepRoomTimeouts, type RoomRecord } from '../src/room-logic.ts';

/** Friends at the start of a game. `fresh` says who has never seen the opening. */
function gather(fresh: (boolean | undefined)[], bigScreen = false): RoomRecord {
  const room = createRoomRecord({ code: 'K7M4P', mode: bigScreen ? 'table' : 'remote', now: 0 });
  fresh.forEach((f, i) => joinRoomSeat(room, { playerId: `p${i + 1}`, nickname: `P${i + 1}`, role: 'player', fresh: f, now: 0 }));
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, bigScreen, seed: 11, now: 0 }).ok, true); return room;
}
const film = (room: RoomRecord) => buildSnapshotFor(room, { role: 'player', playerId: 'p1', now: 1 }).film;
const skip = (room: RoomRecord, i: number, now = 1) => filmSeen(room, { playerId: `p${i}`, isDisplay: false, now });
const setOut = (room: RoomRecord, i: number, now = 1) => assert.equal(applyRoomMove(room, { playerId: `p${i}`, action: { type: 'setOut' }, now }).ok, true);
const ring = (room: RoomRecord, now: number) => { for (const p of room.players) if (p.connected) p.lastSeenAt = now; return sweepRoomTimeouts(room, now); };

test('it plays for everybody when one of them has never seen it, and for nobody when all have', () => {
  assert.deepEqual(film(gather([false, true, false])), { seats: ['s1', 's2', 's3'], big: false });
  assert.equal(film(gather([false, false])), null);
  assert.equal(film(gather([undefined, undefined])), null, 'a page from before this never sees it');
  assert.deepEqual(film(gather([undefined, true])), { seats: ['s2'], big: false }, 'and nobody waits for one');
});

test('skipping it only skips it for you', () => {
  const room = gather([true, true]); assert.equal(skip(room, 1), true); assert.deepEqual(film(room)!.seats, ['s2']);
  assert.equal(skip(room, 1), false, 'once is enough'); setOut(room, 1); assert.equal(room.state!.phase, 'bargain', 'nobody sets out without a friend who still watches');
  skip(room, 2); assert.equal(film(room), null); setOut(room, 2); assert.equal(room.state!.phase, 'dive');
});

test('nobody is hurried while a friend watches, and then the time starts from the beginning', () => {
  const room = gather([true, true, true]); for (const i of [1, 2, 3]) setOut(room, i); assert.equal(room.state!.phase, 'dive');
  applyRoomMove(room, { playerId: 'p1', action: { type: 'wait', hero: room.players[0].hero as 'R' }, now: 10 }); skip(room, 1, 10); skip(room, 2, 20);
  assert.equal(buildSnapshotFor(room, { role: 'player', playerId: 'p1', now: 30 }).clock, null); assert.equal(ring(room, QUIET_MS * 2).changed, false); assert.equal(room.state!.round, 1);
  skip(room, 3, QUIET_MS * 2); assert.equal(buildSnapshotFor(room, { role: 'player', playerId: 'p1', now: QUIET_MS * 2 }).clock!.left, QUIET_MS);
});

test('on the big screen it ends for everybody when it is over, when all have skipped it, or when the screen goes away', () => {
  const room = gather([true, false], true); assert.equal(film(room)!.big, true); assert.equal(filmSeen(room, { playerId: null, isDisplay: true, now: 5 }), true); assert.equal(film(room), null);
  const all = gather([true, false], true); skip(all, 1); assert.ok(film(all)); skip(all, 2); assert.equal(film(all), null);
  const gone = gather([true, false], true); assert.equal(filmLost(gone, 5), true); assert.equal(film(gone), null);
  const own = gather([true, false]); assert.equal(filmLost(own, 5), false); assert.equal(filmSeen(own, { playerId: null, isDisplay: true, now: 5 }), false, 'a screen that is not playing it cannot end it');
});

test('a phone that goes dark while everybody looks at the big screen does not stop it', () => {
  const room = gather([true, false], true); disconnectSeat(room, 'p1', 50); disconnectSeat(room, 'p2', 60); assert.ok(film(room)); assert.equal(filmSeen(room, { playerId: null, isDisplay: true, now: 100 }), true); assert.equal(film(room), null);
});

test('a closed page or a forgotten phone never holds the crew up', () => {
  const room = gather([true, true]); skip(room, 1); disconnectSeat(room, 'p2', 50); assert.equal(film(room), null); assert.equal(room.turnAt, 50);
  const left = gather([true, true]); assert.equal(nextDeadlineForRoom(left, { heartbeatTimeoutMs: 1e9 }), FILM_MS); assert.equal(ring(left, FILM_MS).changed, true); assert.equal(film(left), null); assert.equal(room.state!.round, 1);
});
