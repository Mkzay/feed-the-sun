import assert from 'node:assert/strict';
import { MAX_PRIVATE_NOTE_CHARS, MAX_ROOMS_PER_DEVICE_PER_HOUR, createMemoryIdentity, createOnlineClient } from '../../src/online/index.ts';

const SERVER = process.env.ROOM_SERVER ?? `http://localhost:${process.env.ROOM_PORT ?? 8787}`;

async function waitFor(fn, label, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error(`Timed out waiting for: ${label}`);
}

function assertNoLeaks(snap) {
  if (!snap?.state) return;
  const st = snap.state;
  assert.equal(st.seed, 0, 'leaked the seed');
  assert.deepEqual([st.keys, st.omens], [[], []]);
  assert.ok(new Set(st.relicDeck).size <= 1, 'leaked the order of the relics');
  if (st.chapter) assert.equal(st.chapter.key, '', 'leaked where the key is');
  if (st.kinds) {
    const seen = new Set(st.seen ?? []);
    for (const spot of Object.keys(st.kinds)) {
      assert.equal(seen.has(spot), true, `leaked unseen kind for ${spot}`);
    }
  }
}

function pickDiveAction(snap) {
  const s = snap.state;
  const heroId = snap.you.hero;
  const h = s.heroes[heroId];
  const actions = snap.yourActions;
  if (!actions.length) return null;

  // Immediate priorities if in fight / safe / injured
  const fight = actions.find((a) => a.type === 'fight' && !('gem' in a));
  if (fight) return fight;
  const search = actions.find((a) => a.type === 'search');
  if (search && h.gems < 4 && s.round <= 6) return search;
  const rest = actions.find((a) => a.type === 'rest');
  if (rest && h.hp <= 2) return rest;

  // Walk home with gems or when round is getting late
  const walkHome = actions.find((a) => a.type === 'walk' && a.to === 'M');
  if (walkHome && (h.gems >= 2 || s.round >= 5)) return walkHome;

  // Walk to an unsearched Ring 1 spot if looking for gems
  if (h.actions > 0 && h.gems < 4 && s.round <= 5) {
    const walks = actions.filter((a) => a.type === 'walk' && a.to.startsWith('1:'));
    const unsearched = walks.filter((a) => !s.empty.includes(a.to) && !s.awake.includes(a.to));
    if (unsearched.length) {
      const quiet = unsearched.find((a) => s.kinds[a.to] === 'quiet');
      return quiet ?? unsearched[Math.floor(Math.random() * unsearched.length)];
    }
    if (walks.length) return walks[0];
  }

  return actions.find((a) => a.type === 'endRound') ?? null;
}

async function runCoreChecks() {
  // Fix 6: per-device room creation limit (5/hr allowed, 6th returns 429)
  const quotaOwner = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity() });
  for (let i = 0; i < MAX_ROOMS_PER_DEVICE_PER_HOUR; i++) {
    const r = await quotaOwner.createRoom({ mode: 'table', maxPlayers: 2 });
    assert.equal(r.code.length, 5);
  }
  await assert.rejects(
    () => quotaOwner.createRoom({ mode: 'table', maxPlayers: 2 }),
    /rate_limited|429/,
  );

  // Core room checks
  const display = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });
  const p1 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });
  const p2 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });
  const p3 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });

  const p1Errors = [];
  const p2Errors = [];
  const p2Priv = [];
  display.onChange((s) => assertNoLeaks(s));
  p1.onError((e) => p1Errors.push(e));
  p2.onError((e) => p2Errors.push(e));
  p2.onPrivate((m) => p2Priv.push(m));

  const created = await display.createRoom({ mode: 'table', maxPlayers: 2 });
  await display.joinRoom(created.code, { role: 'display' });
  const s1 = await p1.joinRoom(created.code, { role: 'player', nickname: 'Ada' });
  const s2 = await p2.joinRoom(created.code, { role: 'player', nickname: 'Tobi' });
  assert.equal(s1.you.hero, 'R');
  assert.equal(s2.you.hero, 'B');

  // Full room
  await assert.rejects(() => p3.joinRoom(created.code, { role: 'player', nickname: 'Extra' }), /room_full/);

  // Fix 2: non-host phone cannot start
  p2.startGame();
  await waitFor(() => p2Errors.some((e) => e.code === 'not_host'), 'not_host start rejection');

  // Fix 2: client sending seed is rejected over raw WebSocket
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`${SERVER.replace("http", "ws")}/ws/${created.code}`);
    const seedTok = 'seed_test_token_1234567890';
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'hello', token: seedTok, role: 'display' }));
    };
    ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.type === 'welcome') {
        ws.send(JSON.stringify({ type: 'start', seed: 12345 }));
      } else if (msg.type === 'error' && msg.code === 'bad_message') {
        ws.close();
        resolve();
      } else if (msg.type === 'state' && msg.snapshot.status === 'playing') {
        ws.close();
        reject(new Error('Server accepted client seed!'));
      }
    };
    ws.onerror = reject;
  });

  // Host starts (server chooses seed)
  p1.startGame();
  await waitFor(() => p1.getSnapshot()?.status === 'playing', 'host start');
  assertNoLeaks(p1.getSnapshot());

  // Fix 6: private note length cap (2001 rejected, 2000 allowed)
  p1Errors.length = 0;
  p1.sendPrivate(s2.you.seatId, 'note', 'x'.repeat(MAX_PRIVATE_NOTE_CHARS + 1));
  await waitFor(() => p1Errors.some((e) => e.code === 'message_too_long'), '2001-char note rejection');
  p1.sendPrivate(s2.you.seatId, 'note', 'o'.repeat(MAX_PRIVATE_NOTE_CHARS));
  await waitFor(() => p2Priv.length === 1, '2000-char note delivered');

  // Ownership check + simultaneous buy conflict
  p1Errors.length = 0;
  p1.sendMove({ type: 'buy', hero: 'B', god: 'V', pay: 'year' });
  await waitFor(() => p1Errors.some((e) => e.code === 'not_your_hero'), 'not_your_hero');

  const beforeSeq = p1.getSnapshot().seq;
  p1Errors.length = 0;
  p2Errors.length = 0;
  p1.sendMove({ type: 'buy', hero: 'R', god: 'V', pay: 'year' }, beforeSeq);
  p2.sendMove({ type: 'buy', hero: 'B', god: 'V', pay: 'year' }, beforeSeq);
  await waitFor(
    () => p1Errors.some((e) => e.code === 'not_allowed') || p2Errors.some((e) => e.code === 'not_allowed'),
    'simultaneous buy conflict',
  );

  // Fix 1: setOut waits for both players, undo works
  p1.sendMove({ type: 'setOut' });
  await waitFor(() => p1.getSnapshot()?.ready?.length === 1, 'p1 ready for setOut');
  assert.equal(p1.getSnapshot()?.state?.phase, 'bargain');
  p1.unready('setOut');
  await waitFor(() => p1.getSnapshot()?.ready?.length === 0, 'p1 unready');
  p1.sendMove({ type: 'setOut' });
  p2.sendMove({ type: 'setOut' });
  await waitFor(() => p1.getSnapshot()?.state?.phase === 'dive', 'both ready setOut');

  display.leave();
  p1.leave();
  p2.leave();
  console.log('CORE_CHECKS_OK:', { roomCode: created.code });
}

async function playThreeNightLiveGame() {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const display = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });
    const p1 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });
    const p2 = createOnlineClient({ serverUrl: SERVER, identity: createMemoryIdentity(), pingIntervalMs: 0 });

    const created = await display.createRoom({ mode: 'table', maxPlayers: 2 });
    await display.joinRoom(created.code, { role: 'display' });
    const s1 = await p1.joinRoom(created.code, { role: 'player', nickname: 'Ada' });
    const s2 = await p2.joinRoom(created.code, { role: 'player', nickname: 'Tobi' });
    display.startGame();
    await waitFor(() => p1.getSnapshot()?.status === 'playing', '3-night start');

    let maxNight = 1;
    let dropouts = 0;
    let reconnects = 0;
    const droppedNights = new Set();

    let steps = 0;
    while (p1.getSnapshot()?.status === 'playing' && steps < 280) {
      steps++;
      // Over a real connection one player can see a move a little later than the other.
      await waitFor(() => p1.getSnapshot()?.seq === p2.getSnapshot()?.seq, `both players to see step ${steps}`);
      const sn1 = p1.getSnapshot();
      const sn2 = p2.getSnapshot();
      if (!sn1?.state) break;
      assertNoLeaks(sn1);
      maxNight = Math.max(maxNight, sn1.state.night);

      // Simulate one dropout & reconnect per night across Nights 1, 2, and 3
      const curNight = sn1.state.night;
      if (sn1.state.phase === 'dive' && !droppedNights.has(curNight) && curNight <= 3) {
        droppedNights.add(curNight);
        const dropWho = curNight % 2 === 1 ? p2 : p1;
        const stayWho = curNight % 2 === 1 ? p1 : p2;
        const dropSeat = curNight % 2 === 1 ? s2.you.seatId : s1.you.seatId;
        const dropHero = curNight % 2 === 1 ? 'B' : 'R';

        dropWho.disconnect();
        dropouts++;
        await waitFor(
          () => stayWho.getSnapshot()?.players.find((p) => p.seatId === dropSeat)?.connected === false,
          `night ${curNight} drop`,
        );

        // Connected player advances round alone without waiting for away player!
        const beforeRound = stayWho.getSnapshot().state.round;
        const beforeSeq = stayWho.getSnapshot().seq;
        const stayAct = stayWho.getSnapshot().yourActions.find((a) => a.type === 'endRound');
        if (stayAct) {
          stayWho.sendMove(stayAct);
          await waitFor(
            () => stayWho.getSnapshot()?.seq !== beforeSeq || stayWho.getSnapshot()?.status === 'ended',
            `night ${curNight} solo advance`,
          );
          assert.ok(
            stayWho.getSnapshot().state.round > beforeRound || stayWho.getSnapshot().state.phase !== 'dive',
          );
        }

        dropWho.reconnect();
        reconnects++;
        await waitFor(() => dropWho.getSnapshot()?.you.hero === dropHero && dropWho.getStatus() === 'open', `night ${curNight} reconnect`);
        continue;
      }

      if (maxNight >= 3 && sn1.state.round >= 2 && dropouts >= 3 && reconnects >= 3) {
        // Already proved 3+ nights and 3+ dropouts/reconnects!
        break;
      }

      const phase = sn1.state.phase;
      const prevSeq = sn1.seq;

      if (phase === 'bargain') {
        // First night: set out cleanly so both heroes start healthy; later nights also set out cleanly.
        p1.sendMove({ type: 'setOut' });
        p2.sendMove({ type: 'setOut' });
      } else if (phase === 'dive') {
        const m1 = pickDiveAction(sn1);
        const m2 = sn2?.state ? pickDiveAction(sn2) : null;
        if (m1 && m1.type !== 'endRound') p1.sendMove(m1);
        else if (m2 && m2.type !== 'endRound') p2.sendMove(m2);
        else {
          if (m1) p1.sendMove(m1);
          if (m2) p2.sendMove(m2);
        }
      } else if (phase === 'fight' || phase === 'pain' || phase === 'page') {
        const a1 = sn1.yourActions[0];
        const a2 = sn2?.yourActions?.[0];
        if (a1) p1.sendMove(a1);
        else if (a2) p2.sendMove(a2);
      } else if (phase === 'choose') {
        const burn = sn1.yourActions.find((a) => a.type === 'burn');
        if (burn) p1.sendMove(burn);
        else {
          p1.sendMove({ type: 'finish' });
          p2.sendMove({ type: 'finish' });
        }
      } else if (phase === 'dawn') {
        const r1 = sn1.yourActions.find((a) => a.type === 'rise');
        if (r1) p1.sendMove(r1);
        else {
          const r2 = sn2?.yourActions?.find((a) => a.type === 'rise');
          if (r2) p2.sendMove(r2);
          else {
            p1.sendMove({ type: 'nextNight' });
            p2.sendMove({ type: 'nextNight' });
          }
        }
      }

      await waitFor(
        () => p1.getSnapshot()?.seq !== prevSeq || p1.getSnapshot()?.status === 'ended',
        `step ${steps} (${phase})`,
      );
    }

    display.leave();
    p1.leave();
    p2.leave();

    if (maxNight >= 3 && dropouts >= 3 && reconnects >= 3) {
      console.log('THREE_NIGHT_LIVE_OK:', { attempt, roomCode: created.code, maxNight, dropouts, reconnects, steps });
      return;
    }
    console.log(`Attempt ${attempt} ended early at night ${maxNight} (sun went out on random seed), retrying…`);
  }
  throw new Error('Could not reach Night 3 across 4 server-seeded attempts.');
}

async function main() {
  await runCoreChecks();
  await playThreeNightLiveGame();
  process.exit(0);
}

main().catch((err) => {
  console.error('LIVE_WRANGLER_FAIL:', err);
  process.exit(1);
});
