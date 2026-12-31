import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, legal, resting, type BAction } from '../../src/engine/board.ts';
import { MARKET } from '../../src/engine/board-map.ts';
import type { HeroId } from '../../src/engine/types.ts';
import {
  CHAT_CAP_MS,
  CHAT_EXTEND_MS,
  CHAT_FLOOR_MS,
  QUIET_MS,
  SETUP_EXTEND_MS,
  SETUP_WARN_MS,
  TYPING_COOLDOWN_MS,
  VOTE_MS,
} from '../../src/online/protocol.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  clearReturnNotice,
  createRoomRecord,
  disconnectSeat,
  joinRoomSeat,
  keepWaiting,
  nextDeadlineForRoom,
  noteTyping,
  say,
  setOutWithout,
  startRoomGame,
  sweepRoomTimeouts,
  unreadySeat,
  votePlan,
  type RoomRecord,
} from '../src/room-logic.ts';

const act = (room: RoomRecord, i: number, action: BAction, now = 0) =>
  applyRoomMove(room, { playerId: `p${i}`, action, now });
const see = (room: RoomRecord, i: number, now = 0) =>
  buildSnapshotFor(room, { role: 'player', playerId: `p${i}`, now });
/** Alarm sweep while keeping connected phones alive with background pings. */
const ring = (room: RoomRecord, now: number) => {
  for (const p of room.players) if (p.connected) p.lastSeenAt = now;
  return sweepRoomTimeouts(room, now);
};
const stay = (room: RoomRecord, i: number, k: HeroId, now = 0) =>
  act(room, i, { type: 'wait', hero: k }, now);

function gather(players = 3, seed = 11): RoomRecord {
  const room = createRoomRecord({ code: 'W8T4K', mode: 'remote', now: 0 });
  for (let i = 1; i <= players; i++) {
    joinRoomSeat(room, { playerId: `p${i}`, nickname: `P${i}`, role: 'player', now: 0 });
  }
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed, now: 0 }).ok, true);
  return room;
}

function outside(players = 3, seed = 11): RoomRecord {
  const room = gather(players, seed);
  for (let i = 1; i <= players; i++) act(room, i, { type: 'setOut' }, 0);
  assert.equal(room.state!.phase, 'dive');
  return room;
}

function morning(players = 3, each = 2): RoomRecord {
  const room = outside(players);
  const s = room.state!;
  s.awake = [];
  for (const k of s.crew) {
    const h = hero(s, k);
    h.at = '1:0';
    h.gems = each;
    h.actions = 2;
  }
  for (let i = 1; i <= players; i++) {
    const k = room.players[i - 1].hero as HeroId;
    assert.equal(act(room, i, { type: 'walk', hero: k, to: MARKET }, 0).ok, true);
  }
  assert.equal(room.state!.phase, 'choose');
  return room;
}

test('setup wait gives immediate choice on Set out, warns slow players at 60s, snoozes on keepWaiting, and clears on unready', () => {
  const room = gather(3);
  const t0 = 1_000;

  // Before anyone readies, there is no setupWait
  assert.equal(see(room, 1, t0).setupWait, null);

  // P1 readies up -> setupWait starts immediately with canSkip=true and P1 reports ready=true
  assert.equal(act(room, 1, { type: 'setOut' }, t0).ok, true);
  const s1 = see(room, 1, t0);
  assert.equal(s1.players[0].ready, true);
  assert.equal(s1.players[1].ready, undefined);
  assert.equal(s1.players[2].ready, undefined);

  const w0 = s1.setupWait!;
  assert.equal(w0.phase, 'bargain');
  assert.deepEqual(w0.readySeats, ['s1']);
  assert.deepEqual(w0.waitingSeats, ['s2', 's3']);
  assert.equal(w0.waitStartedAt, t0);
  assert.equal(w0.warnAt, t0 + SETUP_WARN_MS);
  assert.equal(w0.skipAt, t0);
  assert.equal(w0.warned, false);
  assert.equal(w0.canSkip, true);
  assert.equal(nextDeadlineForRoom(room, { heartbeatTimeoutMs: 1e9 }), t0 + SETUP_WARN_MS);

  // Unready player cannot decide
  assert.equal(keepWaiting(room, 'p2', t0).ok, false);
  assert.equal(setOutWithout(room, 'p2', t0).ok, false);

  // At 60s -> warning fires for slow players
  assert.equal(ring(room, t0 + SETUP_WARN_MS - 1).changed, false);
  const warnSweep = ring(room, t0 + SETUP_WARN_MS);
  assert.equal(warnSweep.changed, true);
  const w60 = see(room, 2, t0 + SETUP_WARN_MS).setupWait!;
  assert.equal(w60.warned, true);
  assert.equal(w60.canSkip, true);
  assert.equal(w60.warningText, 'Still there? Your crew sets out without you in 60 seconds.');

  // Ready player clicks keepWaiting -> extends skipAt by +60s and clears stale skip prompt
  assert.equal(keepWaiting(room, 'p1', t0 + SETUP_WARN_MS).ok, true);
  const wExt = see(room, 1, t0 + SETUP_WARN_MS + 1000).setupWait!;
  assert.equal(wExt.skipAt, t0 + SETUP_WARN_MS + SETUP_EXTEND_MS);
  assert.equal(wExt.canSkip, false);
  assert.equal(
    nextDeadlineForRoom(room, { heartbeatTimeoutMs: 1e9 }),
    t0 + SETUP_WARN_MS + SETUP_EXTEND_MS,
  );
  // Changing mind and calling setOutWithout still works anytime for a ready player
  assert.equal(unreadySeat(room, 'p1', 'setOut', t0 + SETUP_WARN_MS + 2000).ok, true);
  assert.equal(see(room, 1, t0 + SETUP_WARN_MS + 2000).setupWait, null);
});

test('setOutWithout works immediately, benches skipped player with rank intact, locks in ready gate choice, and notifies on return', () => {
  const room = gather(3);
  // Give P3's hero (L) a rank and buy a god gift so we verify benchHero strips temp gift while preserving rank
  hero(room.state!, 'L').rank = 1;
  const buy = legal(room.state!).find((a) => a.type === 'buy' && a.hero === 'L');
  if (buy) assert.equal(act(room, 3, buy, 0).ok, true);
  // Open the far gate on the current state so we verify the ready players' gate choice is honored
  const st = room.state!;
  st.sun = 'bright';
  st.open = 2;
  st.chapter!.opened = 1;
  const far = legal(st).find((a) => a.type === 'setOut' && 'far' in a);
  assert.ok(far);

  act(room, 1, far, 0);
  act(room, 2, far, 100);
  // P3 is silent -> P1 goes ahead immediately without waiting 120s
  const res = setOutWithout(room, 'p1', 100);
  assert.equal(res.ok, true);
  assert.equal(room.state!.phase, 'dive');
  assert.equal(room.setupWait, null);

  // Gate choice was honored (heroes started past Ring 1 gate, not at MARKET)
  assert.notEqual(hero(room.state!, 'R').at, MARKET);

  // P3's hero L was benched so crew scaled down to [R, B], with L's rank preserved and temp god/gift stripped
  assert.deepEqual(room.state!.crew, ['R', 'B']);
  assert.ok(resting(room.state!).includes('L'));
  assert.equal(hero(room.state!, 'L').rank, 1);
  assert.equal(hero(room.state!, 'L').god, null);

  // P3 is marked away and idle
  const snap1 = see(room, 1, 100);
  assert.equal(snap1.players[2].away, true);
  assert.equal(snap1.players[2].idle, true);
  assert.equal(snap1.players[0].away, undefined);

  // P1 & P2 finish Round 1 without waiting for P3
  stay(room, 1, 'R', 101);
  stay(room, 2, 'B', 102);
  assert.equal(room.state!.round, 2);

  // When P3 returns (reconnects), away is cleared and a friendly rejoin notice is set
  const back = joinRoomSeat(room, { playerId: 'p3', nickname: 'P3', role: 'player', now: 500 });
  assert.equal(back.ok, true);
  const p3Snap = see(room, 3, 500);
  assert.equal(p3Snap.players[2].away, undefined);
  assert.equal(p3Snap.players[2].idle, undefined);
  assert.equal(p3Snap.you.returnNotice, 'Your crew went ahead without you. Rejoin their party at the next Market!');

  // Dismissing the notice clears it
  assert.equal(clearReturnNotice(room, 'p3'), true);
  assert.equal(see(room, 3, 501).you.returnNotice, undefined);
});

test('disconnected player in bargain is auto-benched when present players set out, and votes never wait on them', () => {
  const room = gather(3);
  disconnectSeat(room, 'p3', 50);

  // P1 and P2 set out -> closes immediately without P3, benches L into bench
  assert.equal(act(room, 1, { type: 'setOut' }, 100).ok, true);
  assert.equal(room.state!.phase, 'bargain');
  const last = act(room, 2, { type: 'setOut' }, 110);
  assert.equal(last.ok && last.applied, true);
  assert.equal(room.state!.phase, 'dive');
  assert.deepEqual(room.state!.crew, ['R', 'B']);
  assert.ok(resting(room.state!).includes('L'));
});

test('player disconnected mid-night is auto-benched on next Market entry', () => {
  const room = morning(3, 2);
  disconnectSeat(room, 'p3', 10);

  // Morning vote closes immediately once P1 & P2 vote (excludes disconnected P3)
  votePlan(room, { playerId: 'p1', plan: 'sun', now: 20 });
  const chosen = votePlan(room, { playerId: 'p2', plan: 'sun', now: 30 });
  assert.equal(chosen.ok && chosen.applied, true);
  assert.equal(room.state!.phase, 'dawn');

  // Dawn closes immediately once P1 & P2 agree to continue -> entering bargain auto-benches L
  act(room, 1, { type: 'nextNight' }, 40);
  const entered = act(room, 2, { type: 'nextNight' }, 50);
  assert.equal(entered.ok && entered.applied, true);
  assert.equal(room.state!.phase, 'bargain');
  assert.deepEqual(room.state!.crew, ['R', 'B']);
  assert.ok(resting(room.state!).includes('L'));
  assert.equal(see(room, 1, 50).players[2].away, true);
});

test('away player returning via an action during dive clears away and sets active-control or rejoin notice', () => {
  const room = gather(2);
  act(room, 1, { type: 'setOut' }, 0);
  assert.equal(setOutWithout(room, 'p1', 10).ok, true);
  assert.equal(see(room, 2, 10).players[1].away, true);
  assert.ok(resting(room.state!).includes('B'));

  // Reconnecting clears away and tells them to rejoin at the next Market
  joinRoomSeat(room, { playerId: 'p2', nickname: 'P2', role: 'player', now: 100 });
  const p2 = see(room, 2, 100);
  assert.equal(p2.players[1].away, undefined);
  assert.equal(p2.you.returnNotice, 'Your crew went ahead without you. Rejoin their party at the next Market!');
});

test('chat-aware turn timer extends remaining time by +25s, enforces 30s floor, and caps at +90s per round', () => {
  const room = outside(2);
  stay(room, 1, 'R', 0);

  // At t=5s, 40s remain on QUIET_MS (45s). Chat boosts by +25s -> 65s left.
  const c0 = see(room, 2, 5_000).clock!;
  assert.equal(c0.left, QUIET_MS - 5_000);
  const s1 = say(room, { playerId: 'p2', text: 'Wait, check the alley!', now: 5_000 });
  assert.equal(s1.ok && s1.extended, true);
  const c1 = see(room, 2, 5_000).clock!;
  assert.equal(c1.left, 40_000 + CHAT_EXTEND_MS);
  assert.equal(c1.extendedMs, CHAT_EXTEND_MS);
  assert.equal(c1.extendCapMs, CHAT_CAP_MS);

  // Next 2 chats add +25s each (total +75s)
  assert.equal(say(room, { playerId: 'p1', text: 'Good idea', now: 16_000 }).ok, true);
  assert.equal(say(room, { playerId: 'p2', text: 'Grabbing the key', now: 17_000 }).ok, true);
  const c3 = see(room, 2, 17_000).clock!;
  assert.equal(c3.extendedMs, 75_000);

  // 4th chat hits the +90s cap (only +15s left in budget)
  const s4 = say(room, { playerId: 'p1', text: 'Omw', now: 18_000 });
  assert.equal(s4.ok && s4.extended, true);
  const c4 = see(room, 2, 18_000).clock!;
  assert.equal(c4.extendedMs, CHAT_CAP_MS);

  // 5th chat cannot exceed +90s cap
  const s5 = say(room, { playerId: 'p2', text: 'Almost there', now: 19_000 });
  assert.equal(s5.ok && !s5.extended, true);
  assert.equal(see(room, 2, 19_000).clock!.extendedMs, CHAT_CAP_MS);

  // Floor check on a fresh round: only 2s left -> chat boosts to 30s remaining (+28s)
  const room2 = outside(2);
  stay(room2, 1, 'R', 0);
  const late = QUIET_MS - 2_000;
  assert.equal(see(room2, 2, late).clock!.left, 2_000);
  const floorSay = say(room2, { playerId: 'p1', text: 'Hold on!', now: late });
  assert.equal(floorSay.ok && floorSay.extended, true);
  assert.equal(see(room2, 2, late).clock!.left, CHAT_FLOOR_MS);
  assert.equal(ring(room2, late + 20_000).changed, false);
  assert.equal(room2.state!.round, 1);

  // Typing signal cushions with per-seat cooldown
  const room3 = outside(2);
  stay(room3, 1, 'R', 0);
  const t1 = noteTyping(room3, 'p2', 1_000);
  assert.equal(t1.ok && t1.extended, true);
  const t2 = noteTyping(room3, 'p2', 2_000);
  assert.equal(t2.ok && !t2.extended, true);
  const t3 = noteTyping(room3, 'p2', 1_000 + TYPING_COOLDOWN_MS);
  assert.equal(t3.ok && t3.extended, true);

  // Morning vote clock also extends on chat
  const room4 = morning(3, 2);
  votePlan(room4, { playerId: 'p1', plan: 'sun', now: 0 });
  const v0 = see(room4, 2, 10_000).clock!;
  assert.equal(v0.kind, 'vote');
  assert.equal(v0.left, VOTE_MS - 10_000);
  const vs = say(room4, { playerId: 'p2', text: 'Should we pay debts?', now: 10_000 });
  assert.equal(vs.ok && vs.extended, true);
  assert.equal(see(room4, 2, 10_000).clock!.left, VOTE_MS - 10_000 + CHAT_EXTEND_MS);
});

test('setup wait also works in dawn with nextNight/stop and setOutWithout', () => {
  const room = morning(2, 2);
  const s = room.state!;
  for (const k of s.crew) Object.assign(hero(s, k), { home: true, at: MARKET });
  Object.assign(s, { phase: 'dawn', sun: 'dimming', dawn: { toll: [], taken: [], rose: null } });
  // Ensure `rise` is available so the dawn vote does NOT auto-close at 45s before setupWait hits 60s/120s.
  s.chapter!.owed = ['R'];

  assert.equal(act(room, 1, { type: 'nextNight' }, 0).ok, true);
  const w0 = see(room, 1, 0).setupWait!;
  assert.equal(w0.phase, 'dawn');
  assert.deepEqual(w0.readySeats, ['s1']);
  assert.deepEqual(w0.waitingSeats, ['s2']);

  assert.equal(ring(room, SETUP_WARN_MS).changed, true);
  const w60 = see(room, 2, SETUP_WARN_MS).setupWait!;
  assert.equal(w60.warned, true);
  assert.equal(w60.warningText, 'Still there? Your crew moves on without you in 60 seconds.');
  assert.equal(w60.canSkip, true);

  const skip = setOutWithout(room, 'p1', SETUP_WARN_MS);
  assert.equal(skip.ok, true);
  assert.equal(room.state!.phase, 'bargain');
  assert.equal(see(room, 1, SETUP_WARN_MS).players[1].away, true);
  assert.ok(resting(room.state!).includes('B'));
});
