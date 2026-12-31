import assert from 'node:assert/strict';
import test from 'node:test';
import { legal, matronAt, matronSeen, play } from '../../src/engine/board.ts';
import type { HeroId } from '../../src/engine/types.ts';
import {
  HEARTBEAT_TIMEOUT_MS,
  LOBBY_EVICT_MS,
  MAX_PRIVATE_NOTE_CHARS,
  MAX_ROOMS_PER_DEVICE_PER_HOUR,
  ROOM_CODE_ALPHABET,
  ROOM_TTL_MS,
  createMemoryIdentity,
  createOnlineClient,
  encodeQr,
  isValidRoomCode,
  normalizeRoomCode,
  qrToSvg,
} from '../../src/online/index.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  checkRoomCreationQuota,
  createRoomRecord,
  disconnectSeat,
  generateRoomCode,
  joinRoomSeat,
  nextDeadlineForRoom,
  recordPrivateMessage,
  startRoomGame,
  sweepRoomTimeouts,
  touchSeat,
  unreadySeat,
  votePlan,
} from '../src/room-logic.ts';

function pickAction(room: ReturnType<typeof createRoomRecord>, hero?: string) {
  const all = legal(room.state!);
  if (hero) {
    const owned = all.find((a) => 'hero' in a && a.hero === hero);
    if (owned) return owned;
  }
  return all[0];
}

test('room codes avoid look-alike characters and normalize cleanly', () => {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    assert.equal(code.length, 5);
    assert.equal(isValidRoomCode(code), true);
    for (const bad of ['0', 'O', '1', 'I', 'L', '2', 'Z', '5', 'S', '8', 'B']) {
      assert.equal(code.includes(bad), false, `found look-alike ${bad} in ${code}`);
    }
    for (const ch of code) {
      assert.equal(ROOM_CODE_ALPHABET.includes(ch), true);
    }
  }
  assert.equal(normalizeRoomCode(' k7-m4 p '), 'K7M4P');
});

test('joining enforces one hero per player and scales beyond three heroes', () => {
  const room = createRoomRecord({ code: 'K7M4P', mode: 'table' });
  const p1 = joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  const p2 = joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(p1.ok && p1.seat?.hero, 'R');
  assert.equal(p2.ok && p2.seat?.hero, 'B');
  const disp = joinRoomSeat(room, { playerId: '', role: 'display' });
  assert.equal(disp.ok && disp.seat, null);
  assert.equal(room.players.length, 2);

  const big = createRoomRecord({
    code: 'M4N6Q',
    mode: 'remote',
    roster: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9'],
  });
  for (let i = 1; i <= 9; i++) {
    const res = joinRoomSeat(big, { playerId: `u${i}`, role: 'player' });
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.seat?.hero, `H${i}`);
  }
  const tenth = joinRoomSeat(big, { playerId: 'u10', role: 'player' });
  assert.equal(tenth.ok, false);
  if (!tenth.ok) assert.equal(tenth.code, 'room_full');
});

test('full room rejects newcomers while allowing displays and reconnects', () => {
  const room = createRoomRecord({ code: 'C3D4E', mode: 'table', maxPlayers: 2 });
  assert.equal(joinRoomSeat(room, { playerId: 'p1', role: 'player' }).ok, true);
  assert.equal(joinRoomSeat(room, { playerId: 'p2', role: 'player' }).ok, true);

  const p3 = joinRoomSeat(room, { playerId: 'p3', role: 'player' });
  assert.equal(p3.ok, false);
  if (!p3.ok) assert.equal(p3.code, 'room_full');

  assert.equal(joinRoomSeat(room, { playerId: '', role: 'display' }).ok, true);
  disconnectSeat(room, 'p2');
  const back = joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(back.ok && back.reconnected && back.seat?.hero === 'B', true);
});

test('Fix 1: ready-gate waits for every connected player, shows who is ready, and lets them undo', () => {
  const room = createRoomRecord({ code: 'R3ADY', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 11 }).ok, true);

  // setOut waits for both players
  const s1 = applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' } });
  assert.equal(s1.ok && s1.applied, false);
  assert.equal(room.state?.phase, 'bargain');
  assert.deepEqual(
    buildSnapshotFor(room, { role: 'display', playerId: null }).ready.map((r) => [r.key, r.seats]),
    [['setOut', ['s1']]],
  );

  // Player 1 takes back ready vote
  const u1 = unreadySeat(room, 'p1', 'setOut');
  assert.equal(u1.ok && u1.changed, true);
  assert.equal(room.ready.length, 0);

  // Both ready up -> setOut fires
  assert.equal(applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' } }).ok, true);
  const s2 = applyRoomMove(room, { playerId: 'p2', action: { type: 'setOut' } });
  assert.equal(s2.ok && s2.applied, true);
  assert.equal(room.state?.phase, 'dive');
  assert.equal(room.ready.length, 0);

  // The round waits for the other player's moves, and ends at once if they disconnect
  const e1 = applyRoomMove(room, { playerId: 'p1', action: { type: 'wait', hero: room.players[0].hero as HeroId } });
  assert.equal(e1.ok && e1.applied, true);
  assert.equal(room.state?.round, 1);

  const drop = disconnectSeat(room, 'p2');
  assert.equal(drop.happened.events.length > 0, true);
  assert.equal(room.state?.round, 2);

  // Reconnect p2 and finish night -> finish, then nextNight both gated too
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  while (room.state?.phase === 'dive') {
    applyRoomMove(room, { playerId: 'p1', action: { type: 'wait', hero: room.players[0].hero as HeroId } });
    if (room.state?.phase === 'dive') {
      applyRoomMove(room, { playerId: 'p2', action: { type: 'wait', hero: room.players[1].hero as HeroId } });
    }
  }
  assert.equal(room.state?.phase, 'choose');
  const f1 = votePlan(room, { playerId: 'p1', plan: 'sun' });
  assert.equal(f1.ok && f1.applied, false);
  assert.equal(room.state?.phase, 'choose');
  const f2 = votePlan(room, { playerId: 'p2', plan: 'sun' });
  assert.equal(f2.ok && f2.applied, true);
  assert.ok(room.state?.phase === 'dawn' || room.state?.phase === 'end');

  // If still in dawn (nextNight), verify gate holds for nextNight as well
  if (room.state?.phase === 'dawn') {
    const n1 = applyRoomMove(room, { playerId: 'p1', action: { type: 'nextNight' } });
    assert.equal(n1.ok && n1.applied, false);
    assert.equal(room.state?.phase, 'dawn');
    const n2 = applyRoomMove(room, { playerId: 'p2', action: { type: 'nextNight' } });
    assert.equal(n2.ok && n2.applied, true);
    assert.equal(room.state?.night, 2);
  }
});

test('Fix 2: only host or big screen can start, and server picks seed when omitted', () => {
  const room = createRoomRecord({ code: 'H4T6Y', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });

  // Non-host phone rejected
  const denied = startRoomGame(room, { playerId: 'p2', isDisplay: false });
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.code, 'not_host');

  // Host phone succeeds with server-generated seed
  const started = startRoomGame(room, { playerId: 'p1', isDisplay: false });
  assert.equal(started.ok, true);
  assert.equal(room.status, 'playing');

  // Big screen (display) can also start a fresh lobby
  const tableRoom = createRoomRecord({ code: 'T6Y7U', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(tableRoom, { playerId: 'p1', role: 'player' });
  assert.equal(startRoomGame(tableRoom, { playerId: '', isDisplay: true }).ok, true);
});

test('Fix 3: silent phone times out after 30s without a ping and unblocks ready votes', () => {
  const t0 = 1_000_000;
  const room = createRoomRecord({ code: 'P1N6T', mode: 'table', maxPlayers: 2, now: t0 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player', now: t0 });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player', now: t0 });
  startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 22, now: t0 });
  applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' }, now: t0 });
  applyRoomMove(room, { playerId: 'p2', action: { type: 'setOut' }, now: t0 });

  // p1 has no more moves at t0+25s, p2 has sent NO ping since t0
  touchSeat(room, 'p1', t0 + 25_000);
  const vote = applyRoomMove(room, { playerId: 'p1', action: { type: 'wait', hero: room.players[0].hero as HeroId }, now: t0 + 25_000 });
  assert.equal(vote.ok && vote.applied, true);
  assert.equal(room.state?.round, 1);

  const sweep = sweepRoomTimeouts(room, t0 + HEARTBEAT_TIMEOUT_MS + 100);
  assert.equal(sweep.expired, false);
  assert.deepEqual(sweep.timedOutSeats, ['s2']);
  assert.equal(room.players[1].connected, false);
  // The round ended by itself once p2 timed out!
  assert.equal(room.state?.round, 2);
  assert.ok(sweep.happened.events.length > 0);
});

test('Fix 4: lobby evicts away player after 60s and passes host to the next player', () => {
  const t0 = 2_000_000;
  const room = createRoomRecord({ code: 'L0BBY', mode: 'remote', maxPlayers: 3, now: t0 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player', now: t0 });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player', now: t0 });
  assert.equal(room.players[0].isHost, true);

  disconnectSeat(room, 'p1', t0);
  // At 59s, p1 still holds seat
  const early = sweepRoomTimeouts(room, t0 + LOBBY_EVICT_MS - 1000);
  assert.equal(early.evictedSeats.length, 0);
  assert.equal(room.players.length, 2);

  // At 60s, p1 is evicted and p2 becomes host (and keep p2 alive with touchSeat)
  touchSeat(room, 'p2', t0 + LOBBY_EVICT_MS);
  const evicted = sweepRoomTimeouts(room, t0 + LOBBY_EVICT_MS);
  assert.deepEqual(evicted.evictedSeats, ['s1']);
  assert.equal(room.players.length, 1);
  assert.equal(room.players[0].seatId, 's2');
  assert.equal(room.players[0].isHost, true);
});

test('Fix 5: sanitizeState never sends kinds for places outside seen', () => {
  const room = createRoomRecord({ code: 'K1ND5', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 303 }).ok, true);

  const unseenIds = Object.keys(room.state!.kinds).filter((id) => !room.state!.seen.includes(id));
  assert.ok(unseenIds.length > 0, 'expected Ring 2/3 spots outside seen');

  const snap = buildSnapshotFor(room, { role: 'player', playerId: 'p1' });
  const publicKindIds = Object.keys(snap.state!.kinds);
  assert.ok(publicKindIds.length > 0);
  for (const id of publicKindIds) {
    assert.equal(snap.state!.seen.includes(id), true, `leaked unseen kind for ${id}`);
  }
  for (const hidden of unseenIds) {
    assert.equal(hidden in snap.state!.kinds, false);
  }
});

test('Fix 6: 7-day room expiry, per-device room limit, and 2,000-char private note limit', () => {
  const t0 = 5_000_000;
  const room = createRoomRecord({ code: 'T7DAY', mode: 'table', maxPlayers: 2, now: t0 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player', now: t0 });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player', now: t0 });

  // Deadline is computed cleanly
  assert.ok(nextDeadlineForRoom(room) <= t0 + ROOM_TTL_MS);

  // Room expires after 7 days without use
  const notYet = sweepRoomTimeouts(room, t0 + ROOM_TTL_MS - 1000);
  assert.equal(notYet.expired, false);
  const expired = sweepRoomTimeouts(room, t0 + ROOM_TTL_MS);
  assert.equal(expired.expired, true);

  // Per-device room creation quota (5 per hour)
  const history: number[] = [];
  for (let i = 0; i < MAX_ROOMS_PER_DEVICE_PER_HOUR; i++) {
    const q = checkRoomCreationQuota(history, t0 + i * 1000);
    assert.equal(q.allowed, true);
    history.push(t0 + i * 1000);
  }
  const blocked = checkRoomCreationQuota(history, t0 + 10_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);
  const later = checkRoomCreationQuota(history, t0 + 3_600_001);
  assert.equal(later.allowed, true);

  // Private note length limit (2,000 allowed, 2,001 rejected)
  const okNote = recordPrivateMessage(room, {
    fromPlayerId: 'p1',
    toSeatId: 's2',
    kind: 'note',
    payload: 'a'.repeat(MAX_PRIVATE_NOTE_CHARS),
  });
  assert.equal(okNote.ok, true);

  const longNote = recordPrivateMessage(room, {
    fromPlayerId: 'p1',
    toSeatId: 's2',
    kind: 'note',
    payload: 'a'.repeat(MAX_PRIVATE_NOTE_CHARS + 1),
  });
  assert.equal(longNote.ok, false);
  if (!longNote.ok) assert.equal(longNote.code, 'message_too_long');
});

test('Fix 7: failed automatic reconnect in OnlineClient emits error with no unhandled rejection', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (err: unknown) => unhandled.push(err);
  process.on('unhandledRejection', onUnhandled);

  let calls = 0;
  class FakeWebSocket {
    readyState = 0;
    onopen: ((ev: unknown) => void) | null = null;
    onmessage: ((ev: { data: unknown }) => void) | null = null;
    onclose: ((ev: { code?: number; reason?: string }) => void) | null = null;
    onerror: ((ev: unknown) => void) | null = null;
    constructor() {
      calls++;
      if (calls === 1) {
        setTimeout(() => {
          this.readyState = 1;
          this.onopen?.({});
          const snap = {
            code: 'ABCDE',
            mode: 'table',
            status: 'lobby',
            seq: 0,
            maxPlayers: 2,
            roster: ['R', 'B', 'L'],
            players: [],
            ready: [],
            displayCount: 0,
            you: { role: 'player', seatId: 's1', hero: 'R', isHost: true },
            state: null,
            yourActions: [],
          };
          this.onmessage?.({ data: JSON.stringify({ type: 'welcome', snapshot: snap, privateInbox: [] }) });
          // Drop unexpectedly to trigger automatic reconnect
          setTimeout(() => {
            this.readyState = 3;
            this.onclose?.({ code: 1006, reason: 'lost' });
          }, 10);
        }, 5);
      } else {
        // Subsequent reconnect attempts throw synchronously!
        throw new Error('offline');
      }
    }
    send() {}
    close() {
      this.readyState = 3;
    }
  }

  const errors: string[] = [];
  const client = createOnlineClient({
    serverUrl: 'http://localhost:9999',
    identity: createMemoryIdentity(),
    WebSocketImpl: FakeWebSocket,
    pingIntervalMs: 0,
    reconnectBaseDelayMs: 15,
  });
  client.onError((e) => errors.push(e.code));

  try {
    await client.joinRoom('ABCDE', { role: 'player', nickname: 'Ada' });
    await new Promise((r) => setTimeout(r, 140));
    client.leave();
    assert.ok(calls >= 2, 'expected auto-reconnect attempt');
    assert.ok(errors.includes('network_error'));
    assert.equal(unhandled.length, 0, `unexpected unhandledRejection: ${String(unhandled[0])}`);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
});

test('disallowed moves and somebody else hero moves are rejected without changing state', () => {
  const room = createRoomRecord({ code: 'F6G7H', mode: 'remote', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 42 }).ok, true);

  const seqBefore = room.seq;
  const bad = applyRoomMove(room, { playerId: 'p1', action: { type: 'search', hero: 'R' } });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.code, 'not_allowed');
  assert.equal(room.seq, seqBefore);

  const steal = applyRoomMove(room, {
    playerId: 'p1',
    action: { type: 'buy', hero: 'B', god: 'V', pay: 'year' },
  });
  assert.equal(steal.ok, false);
  if (!steal.ok) assert.equal(steal.code, 'not_your_hero');
  assert.equal(room.seq, seqBefore);
});

test('two moves at the same moment resolve safely with no double-apply', () => {
  const room = createRoomRecord({ code: 'N4P6Q', mode: 'remote', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 7 }).ok, true);

  const seq0 = room.seq;
  const r1 = applyRoomMove(room, {
    playerId: 'p1',
    action: { type: 'buy', hero: 'R', god: 'V', pay: 'year' },
    expectedSeq: seq0,
  });
  const r2 = applyRoomMove(room, {
    playerId: 'p2',
    action: { type: 'buy', hero: 'B', god: 'V', pay: 'year' },
    expectedSeq: seq0,
  });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.code, 'not_allowed');

  // Move to dive (both players ready for setOut)
  assert.equal(applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' } }).ok, true);
  assert.equal(applyRoomMove(room, { playerId: 'p2', action: { type: 'setOut' } }).ok, true);
  const diveSeq = room.seq;
  const e1 = applyRoomMove(room, { playerId: 'p1', action: { type: 'wait', hero: room.players[0].hero as HeroId }, expectedSeq: diveSeq });
  const e2 = applyRoomMove(room, { playerId: 'p2', action: { type: 'wait', hero: room.players[1].hero as HeroId }, expectedSeq: diveSeq });
  assert.equal(e1.ok && e1.applied, true);
  assert.equal(e2.ok && e2.applied, true);
  assert.equal(room.state?.round, 2);
});

test('no peeking: seed, key, keys, unknown spoon, deck order and future omens never leak', () => {
  const room = createRoomRecord({ code: 'R7T9U', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 9876543 }).ok, true);

  for (const recipient of [
    { role: 'display' as const, playerId: null },
    { role: 'player' as const, playerId: 'p1' },
    { role: 'player' as const, playerId: 'p2' },
  ]) {
    const snap = buildSnapshotFor(room, recipient);
    const json = JSON.stringify(snap), s = snap.state!;
    assert.equal(json.includes('9876543'), false);
    assert.equal(s.seed, 0);
    assert.deepEqual(s.keys, []);
    assert.deepEqual(s.omens, []);
    assert.equal(new Set(s.relicDeck).size <= 1, true, 'the order of the relics shows');
    assert.equal(s.chapter?.key, '');
    assert.deepEqual(s.chapter?.finds?.hid, {});
    assert.deepEqual(s.chapter?.finds?.laid, []);
    for (const god of ['V', 'A', 'I'] as const) assert.deepEqual(s.offers[god], [room.state!.offers[god]![0]]);
    if (recipient.role === 'display') {
      assert.equal(snap.yourActions.length, 0);
    }
  }
});

test('QR generator builds valid matrix and SVG locally', () => {
  const url = 'http://192.168.1.9:8787/?join=K7M4P';
  const m = encodeQr(url);
  assert.equal(m.length, m[0].length);
  assert.equal((m.length - 17) % 4, 0);
  assert.equal(m[0][0], true);
  assert.equal(m[0][6], true);
  assert.equal(m[1][1], false);
  assert.equal(m[3][3], true);
  assert.equal(m[m.length - 8][8], true);

  const svg = qrToSvg(url, { size: 192 });
  assert.equal(svg.startsWith('<svg '), true);
  assert.equal(svg.endsWith('</svg>'), true);
});

test('full two-player game runs from lobby to end with ready-gates and disconnect', () => {
  const room = createRoomRecord({ code: 'Y6A7C', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 55 }).ok, true);

  let steps = 0;
  while (room.status === 'playing' && steps < 400) {
    steps++;
    if (steps === 5) disconnectSeat(room, 'p2');
    if (steps === 12) joinRoomSeat(room, { playerId: 'p2', role: 'player' });

    const s = room.state!;
    const a1 = buildSnapshotFor(room, { role: 'player', playerId: 'p1' }).yourActions;
    const a2 = buildSnapshotFor(room, { role: 'player', playerId: 'p2' }).yourActions;
    const connected = room.players.filter((p) => p.connected);
    const pick = (list: typeof a1) =>
      s.phase === 'bargain'
        ? list.find((a) => a.type === 'setOut')
        : s.phase === 'dive'
          ? list.find((a) => a.type === 'wait') ?? list[0]
            : s.phase === 'dawn'
              ? list.find((a) => a.type === 'nextNight') ?? list[0]
              : list[0] ?? pickAction(room);

    for (const p of connected) {
      if (room.state!.phase === 'choose') { votePlan(room, { playerId: p.playerId, plan: 'sun' }); continue; }
      const choice = pick(p.playerId === 'p1' ? a1 : a2);
      if (choice) applyRoomMove(room, { playerId: p.playerId, action: choice });
    }
  }
  assert.equal(room.status, 'ended');
  assert.equal(room.state?.phase, 'end');
});

test('nobody is sent the traps in the streets, or a shut road nobody has found', () => {
  const room = createRoomRecord({ code: 'TR4PS', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 303 }).ok, true);
  room.state!.snares = { '1:5': 'nails', '1:9': 'purse' };
  room.state!.shut = [
    { road: '1:0|1:4', what: 'net', found: false },
    { road: '1:0|1:2', what: 'wall', found: true },
  ];
  for (const viewer of [{ role: 'player', playerId: 'p1' }, { role: 'display', playerId: null }] as const) {
    const { state } = buildSnapshotFor(room, viewer);
    // The device still learns that there is something to watch for, but not where.
    assert.deepEqual(state!.snares, {});
    assert.deepEqual(state!.shut, [{ road: '1:0|1:2', what: 'wall', found: true }]);
  }
  assert.equal(Object.keys(room.state!.snares!).length, 2);
  assert.equal(room.state!.shut!.length, 2);
});

test('nobody is sent the Matron’s round before the crew has learned it', () => {
  const room = createRoomRecord({ code: 'WARD2', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 77 }).ok, true);
  const s = room.state!;
  s.phase = 'dawn'; s.open = 2; s.night = 5; Object.assign(s.chapter!, { found: true, opened: 5 });
  room.state = play(play(s, { type: 'nextNight' }).state, { type: 'setOut' }).state;
  const ward = room.state.ward!, seen = (role: 'player' | 'display') => buildSnapshotFor(room, { role, playerId: role === 'player' ? 'p1' : null }).state!;
  for (const role of ['player', 'display'] as const) {
    ward.known = [];
    assert.deepEqual(seen(role).ward!.route, ward.route.map(() => ''));
    ward.known = ward.route.slice(0, 2);
    assert.deepEqual(seen(role).ward!.route.filter(Boolean), ward.known);
    // Three stops are enough to see where they are, and where they go next, but no more than that.
    ward.known = ward.route.slice(0, 3);
    assert.deepEqual(matronSeen(seen(role) as never), matronSeen(room.state!));
    const told = new Set(seen(role).ward!.route.filter(Boolean));
    assert.deepEqual(told, new Set([...ward.known, matronAt(room.state!), matronAt(room.state!, 1)]));
  }
  assert.equal(ward.route.filter(Boolean).length, 6);
});

test('cleanse action enforces hero ownership in shared rooms', () => {
  const room = createRoomRecord({ code: 'CLNS1', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 99 }).ok, true);
  const s = play(room.state!, { type: 'setOut' }).state;
  const [h1, h2] = s.crew;
  s.heroes[h1]!.at = '1:2';
  s.heroes[h2]!.at = '1:2';
  s.heroes[h2]!.curse = 2;
  room.state = s;

  // Player 2 cannot issue a cleanse acting as Player 1's hero.
  const denied = applyRoomMove(room, { playerId: 'p2', action: { type: 'cleanse', hero: h1, target: h2 } });
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.code, 'not_your_hero');

  // Player 1 CAN cleanse Player 2's cursed hero for free and gain Blessed.
  const ok = applyRoomMove(room, { playerId: 'p1', action: { type: 'cleanse', hero: h1, target: h2 } });
  assert.equal(ok.ok, true);
  assert.equal('curse' in room.state!.heroes[h2]!, false);
  assert.equal(room.state!.heroes[h1]!.bless, 2);
});
