import assert from 'node:assert/strict';
import { createMemoryIdentity, createOnlineClient } from '../../src/online/index.ts';

const SERVER = 'http://localhost:8787';

async function waitFor(fn, label, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error(`Timed out waiting for: ${label}`);
}

async function run() {
  const display = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity() });
  const p1 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity() });
  const p2 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity() });
  const p3 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity() });

  const p1Errors = [];
  const p2Errors = [];
  const p2Priv = [];
  const displayPriv = [];
  const displayRaw = [];
  p1.onError((e) => p1Errors.push(e));
  p2.onError((e) => p2Errors.push(e));
  p2.onPrivate((m) => p2Priv.push(m));
  display.onPrivate((m) => displayPriv.push(m));
  display.onChange((s) => displayRaw.push(JSON.stringify(s)));

  // 1. Create room (maxPlayers: 2)
  const created = await display.createRoom({ mode: 'table', maxPlayers: 2 });
  assert.equal(created.code.length, 5);
  assert.equal(created.qrSvg.startsWith('<svg '), true);

  // 2. Join display + Phone 1 + Phone 2
  const dSnap = await display.joinRoom(created.code, { role: 'display' });
  assert.equal(dSnap.you.role, 'display');
  const s1 = await p1.joinRoom(created.code, { role: 'player', nickname: 'Ada' });
  const s2 = await p2.joinRoom(created.code, { role: 'player', nickname: 'Tobi' });
  assert.equal(s1.you.hero, 'R');
  assert.equal(s2.you.hero, 'B');

  // 3. Full room rejects Phone 3
  await assert.rejects(
    () => p3.joinRoom(created.code, { role: 'player', nickname: 'Extra' }),
    /room_full/,
  );

  // 4. Start game
  display.startGame({ seed: 2026 });
  await waitFor(() => p1.getSnapshot()?.status === 'playing', 'game start');

  // 5. No peeking over the wire
  for (const raw of displayRaw) {
    assert.equal(raw.includes('"seed"'), false);
    assert.equal(raw.includes('"keys"'), false);
    assert.equal(raw.includes('"key":'), false);
    assert.equal(raw.includes('"relicDeck"'), false);
    assert.equal(raw.includes('"omens":'), false);
  }

  // 6. Unauthorized move (Phone 1 tries to move Bearer)
  p1.sendMove({ type: 'buy', hero: 'B', god: 'V', pay: 'year' });
  await waitFor(() => p1Errors.some((e) => e.code === 'not_your_hero'), 'not_your_hero');

  // 7. Two simultaneous moves: both try to buy from Vessa at the exact same moment
  const beforeSeq = p1.getSnapshot().seq;
  p1Errors.length = 0;
  p2Errors.length = 0;
  p1.sendMove({ type: 'buy', hero: 'R', god: 'V', pay: 'year' }, beforeSeq);
  p2.sendMove({ type: 'buy', hero: 'B', god: 'V', pay: 'year' }, beforeSeq);
  await waitFor(
    () =>
      p1Errors.some((e) => e.code === 'not_allowed') ||
      p2Errors.some((e) => e.code === 'not_allowed'),
    'simultaneous buy conflict',
  );
  const buysSucceeded = [p1, p2].filter((c) => {
    const h = c.getSnapshot()?.you.hero;
    return h && c.getSnapshot()?.state?.heroes[h]?.god === 'V';
  }).length;
  const buysRejected =
    p1Errors.filter((e) => e.code === 'not_allowed').length +
    p2Errors.filter((e) => e.code === 'not_allowed').length;
  assert.equal(buysSucceeded, 1);
  assert.equal(buysRejected, 1);

  // 8. Private message reaches ONLY Phone 2, never Display
  p1.sendPrivate(s2.you.seatId, 'deal', 'Save your gem for me');
  await waitFor(() => p2Priv.length === 1, 'private message delivery');
  assert.equal(p2Priv[0].payload, 'Save your gem for me');
  assert.equal(displayPriv.length, 0);

  // 9. Drop Phone 2's signal, keep playing on Phone 1, reconnect Phone 2 to same hero + private inbox
  p2.disconnect();
  await waitFor(
    () => p1.getSnapshot()?.players.find((p) => p.seatId === s2.you.seatId)?.connected === false,
    'Phone 2 marked away',
  );
  p1.sendMove({ type: 'setOut' });
  await waitFor(() => p1.getSnapshot()?.state?.phase === 'dive', 'phase dive');
  p1.sendMove({ type: 'endRound' });
  await waitFor(() => p1.getSnapshot()?.state?.round === 2, 'round 2');

  p2.reconnect();
  await waitFor(() => p2.getSnapshot()?.state?.round === 2, 'Phone 2 reconnect');
  assert.equal(p2.getSnapshot()?.you.hero, 'B');
  assert.equal(p2.getPrivateInbox().length, 1);
  const privateReplayed = p2.getPrivateInbox().length;

  // 10. Play rest of game to ended
  let guard = 0;
  while (p1.getSnapshot()?.status === 'playing' && guard < 120) {
    guard++;
    const sn1 = p1.getSnapshot();
    const sn2 = p2.getSnapshot();
    const pick = (sn) => {
      const a = sn?.yourActions ?? [];
      if (!a.length) return null;
      return (
        a.find((x) => x.type === 'endRound') ??
        a.find((x) => x.type === 'finish') ??
        a.find((x) => x.type === 'nextNight') ??
        a[0]
      );
    };
    const m1 = pick(sn1);
    const m2 = pick(sn2);
    const prevSeq = sn1.seq;
    if (m1) p1.sendMove(m1);
    else if (m2) p2.sendMove(m2);
    await waitFor(
      () => p1.getSnapshot()?.seq !== prevSeq || p1.getSnapshot()?.status === 'ended',
      `step ${guard}`,
    );
  }
  assert.equal(p1.getSnapshot()?.status, 'ended');

  display.leave();
  p1.leave();
  p2.leave();
  console.log('LIVE_WRANGLER_OK:', {
    roomCode: created.code,
    stepsToEnd: guard,
    buysSucceeded,
    buysRejected,
    privateReplayed,
  });
  process.exit(0);
}

run().catch((err) => {
  console.error('LIVE_WRANGLER_FAIL:', err);
  process.exit(1);
});
