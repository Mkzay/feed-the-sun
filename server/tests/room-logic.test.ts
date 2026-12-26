import assert from 'node:assert/strict';
import test from 'node:test';
import { legal } from '../../src/engine/board.ts';
import {
  ROOM_CODE_ALPHABET,
  encodeQr,
  isValidRoomCode,
  normalizeRoomCode,
  qrToSvg,
} from '../../src/online/index.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  createRoomRecord,
  disconnectSeat,
  generateRoomCode,
  joinRoomSeat,
  recordPrivateMessage,
  startRoomGame,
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
  // Display spectator takes zero hero seats
  const disp = joinRoomSeat(room, { playerId: '', role: 'display' });
  assert.equal(disp.ok && disp.seat, null);
  assert.equal(room.players.length, 2);

  // Scalable 9-hero roster proves nothing is fixed at 3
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

  // Display still attaches
  assert.equal(joinRoomSeat(room, { playerId: '', role: 'display' }).ok, true);
  // Existing player still reconnects to same hero
  disconnectSeat(room, 'p2');
  const back = joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(back.ok && back.reconnected && back.seat?.hero === 'B', true);
});

test('disallowed moves and somebody else hero moves are rejected without changing state', () => {
  const room = createRoomRecord({ code: 'F6G7H', mode: 'remote', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 42 }).ok, true);

  const seqBefore = room.seq;
  // Illegal move in bargain phase
  const bad = applyRoomMove(room, { playerId: 'p1', action: { type: 'search', hero: 'R' } });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.code, 'not_allowed');
  assert.equal(room.seq, seqBefore);

  // Player 1 trying to move Player 2's hero (Bearer)
  const steal = applyRoomMove(room, {
    playerId: 'p1',
    action: { type: 'buy', hero: 'B', god: 'V', pay: 'year' },
  });
  assert.equal(steal.ok, false);
  if (!steal.ok) assert.equal(steal.code, 'not_your_hero');
  assert.equal(room.seq, seqBefore);
});

test('dropped player keeps their hero, others continue, and reconnect reclaims same hero', () => {
  const room = createRoomRecord({ code: 'J9K3M', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 101 }).ok, true);

  disconnectSeat(room, 'p2');
  assert.equal(room.players[1].connected, false);

  // Player 1 continues playing and sets out + ends round while Player 2 is away
  assert.equal(
    applyRoomMove(room, { playerId: 'p1', action: { type: 'buy', hero: 'R', god: 'V', pay: 'year' } }).ok,
    true,
  );
  assert.equal(applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' } }).ok, true);
  assert.equal(applyRoomMove(room, { playerId: 'p1', action: { type: 'endRound' } }).ok, true);
  assert.equal(room.state?.round, 2);

  // Player 2 reconnects with same token -> exact same hero B and latest round
  const back = joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(back.ok && back.reconnected && back.seat?.hero === 'B', true);
  const snap = buildSnapshotFor(room, { role: 'player', playerId: 'p2' });
  assert.equal(snap.you.hero, 'B');
  assert.equal(snap.state?.round, 2);
});

test('two moves at the same moment resolve safely with no double-apply', () => {
  const room = createRoomRecord({ code: 'N4P6Q', mode: 'remote', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 7 }).ok, true);

  // 1) Both players try to buy from the same god Vessa at the exact same moment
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

  // 2) Move to dive, both click End Round with the exact same expectedSeq
  assert.equal(applyRoomMove(room, { playerId: 'p1', action: { type: 'setOut' } }).ok, true);
  const diveSeq = room.seq;
  const e1 = applyRoomMove(room, { playerId: 'p1', action: { type: 'endRound' }, expectedSeq: diveSeq });
  const e2 = applyRoomMove(room, { playerId: 'p2', action: { type: 'endRound' }, expectedSeq: diveSeq });
  assert.equal(e1.ok, true);
  assert.equal(e2.ok, false);
  if (!e2.ok) assert.equal(e2.code, 'stale_state');
  assert.equal(room.state?.round, 2);
});

test('no peeking: seed, key, keys, unknown spoon, deck order and future omens never leak', () => {
  const room = createRoomRecord({ code: 'R7T9U', mode: 'table', maxPlayers: 2 });
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed: 9876543 }).ok, true);

  const secretKey = room.state!.chapter!.key;
  const secretSpoon = room.state!.chapter!.finds!.spoon;
  assert.ok(secretKey);
  assert.ok(secretSpoon);

  for (const recipient of [
    { role: 'display' as const, playerId: null },
    { role: 'player' as const, playerId: 'p1' },
    { role: 'player' as const, playerId: 'p2' },
  ]) {
    const snap = buildSnapshotFor(room, recipient);
    const json = JSON.stringify(snap);
    assert.equal(json.includes('"seed"'), false);
    assert.equal(json.includes('9876543'), false);
    assert.equal(json.includes('"keys"'), false);
    assert.equal(json.includes('"relicDeck"'), false);
    assert.equal(json.includes('"omens":'), false);
    assert.equal(json.includes('"key":'), false);
    assert.equal(snap.state?.chapter?.finds?.spoon, null);
    assert.equal(snap.state?.chapter?.finds?.spoonHidden, true);
    assert.equal(typeof snap.state?.omensLeft, 'number');
    assert.equal(typeof snap.state?.relicsLeft, 'number');
    assert.ok(snap.state?.tonightOffers.V);
    if (recipient.role === 'display') {
      assert.equal(snap.yourActions.length, 0);
    }
  }
});

test('private messages reach only the chosen recipient', () => {
  const room = createRoomRecord({ code: 'V3W4X', mode: 'remote', maxPlayers: 3 });
  joinRoomSeat(room, { playerId: 'p1', nickname: 'Ada', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', nickname: 'Tobi', role: 'player' });
  joinRoomSeat(room, { playerId: 'p3', nickname: 'Kemi', role: 'player' });

  const res = recordPrivateMessage(room, {
    fromPlayerId: 'p1',
    toSeatId: 's2',
    kind: 'deal',
    payload: 'Meet me at the bridge',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.recipientPlayerId, 'p2');
    assert.equal(res.message.fromSeatId, 's1');
    assert.equal(res.message.payload, 'Meet me at the bridge');
  }
});

test('QR generator builds valid matrix and SVG locally', () => {
  const url = 'http://192.168.1.9:8787/?join=K7M4P';
  const m = encodeQr(url);
  assert.equal(m.length, m[0].length);
  assert.equal((m.length - 17) % 4, 0);
  // Check top-left 7x7 finder outer border and center 3x3
  assert.equal(m[0][0], true);
  assert.equal(m[0][6], true);
  assert.equal(m[1][1], false);
  assert.equal(m[3][3], true);
  // Check dark module at (size - 8, 8)
  assert.equal(m[m.length - 8][8], true);

  const svg = qrToSvg(url, { size: 192 });
  assert.equal(svg.startsWith('<svg '), true);
  assert.equal(svg.endsWith('</svg>'), true);
});

test('full two-player game runs from lobby to end with a mid-game disconnect', () => {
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
    const playerId = s.phase === 'dive' ? (steps % 2 === 0 ? 'p1' : 'p2') : 'p1';
    const allowedP1 = buildSnapshotFor(room, { role: 'player', playerId }).yourActions;
    const chosen =
      s.phase === 'dive'
        ? allowedP1.find((a) => a.type === 'endRound') ?? allowedP1[0]
        : s.phase === 'choose'
          ? allowedP1.find((a) => a.type === 'finish') ?? allowedP1[0]
          : s.phase === 'dawn'
            ? allowedP1.find((a) => a.type === 'nextNight') ?? allowedP1[0]
            : allowedP1[0] ?? pickAction(room);
    if (!chosen) break;
    const res = applyRoomMove(room, { playerId, action: chosen, expectedSeq: room.seq });
    if (!res.ok) {
      // Fallback: let the owning player act
      const other = playerId === 'p1' ? 'p2' : 'p1';
      const fallback = buildSnapshotFor(room, { role: 'player', playerId: other }).yourActions[0];
      assert.ok(fallback, `no legal move found in phase ${s.phase}`);
      assert.equal(applyRoomMove(room, { playerId: other, action: fallback }).ok, true);
    }
  }
  assert.equal(room.status, 'ended');
  assert.equal(room.state?.phase, 'end');
});
