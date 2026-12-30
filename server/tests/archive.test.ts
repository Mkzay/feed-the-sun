/** Two friends play Ring 3 through the server's own rules, verifying keyAt and unfound vaults never leak. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { play, type BAction, type BState } from '../../src/engine/board.ts';
import { plansFor } from '../../src/engine/plans.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { archivePlan } from '../../tests/archive-plan.ts';
import { applyRoomMove, buildSnapshotFor, createRoomRecord, joinRoomSeat, startRoomGame, votePlan } from '../src/room-logic.ts';

function friends(seed: number) {
  const room = createRoomRecord({ code: 'ARCH3', mode: 'table', maxPlayers: 2 }), done: Record<string, number> = {};
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed }).ok, true);
  let s = room.state!;
  s.phase = 'dawn'; s.sun = 'bright'; s.open = 3; s.night = 12;
  for (const k of s.crew) Object.assign(s.heroes[k]!, { rank: 2, debt: 1 });
  Object.assign(s.chapter!, { found: true, opened: 7, since: 7 });
  s = play(s, { type: 'nextNight' }).state;
  s.phase = 'dawn'; s.sun = 'bright'; s.open = 3; Object.assign(s.ward!, { met: true, opened: 12 });
  room.state = play(s, { type: 'nextNight' }).state;
  let moves = 0;
  while (room.status === 'playing' && !room.state!.archive!.opened && moves++ < 1500 && room.state!.night < 40) {
    const now: BState = room.state!, a = now.archive!;
    for (const viewer of [{ role: 'player', playerId: 'p2' }, { role: 'display', playerId: null }] as const) {
      const seen = buildSnapshotFor(room, viewer).state!;
      assert.equal(seen.archive!.keyAt, '', 'keyAt must NEVER reach any device');
      for (const v of seen.archive!.vaults) assert.ok(v === '' || a.known.includes(v), `${v} leaked before found`);
      for (const spot of Object.keys(seen.kinds)) assert.ok(seen.seen.includes(spot), `${spot} kind leaked outside seen`);
    }
    if (now.phase === 'choose') {
      const offered = plansFor(now).map(x => x.id), want = now.sun === 'guttering' ? 'sun' : 'debts', plan = offered.includes(want) ? want : offered[0];
      for (const p of room.players) votePlan(room, { playerId: p.playerId, plan });
      continue;
    }
    const move0: BAction = archivePlan(now);
    let ok = false;
    for (const p of room.players) {
      const move: BAction = move0.type === 'endRound' ? { type: 'wait', hero: p.hero as HeroId } : move0;
      if (move0.type !== 'endRound' && 'hero' in move0 && move0.hero !== p.hero) continue;
      if (applyRoomMove(room, { playerId: p.playerId, action: move }).ok) { ok = true; done[move0.type] = (done[move0.type] ?? 0) + 1; }
      if (room.state !== now && room.state!.phase !== now.phase) break;
    }
    if (!ok) {
      for (const p of room.players) {
        const x = buildSnapshotFor(room, { role: 'player', playerId: p.playerId }).yourActions;
        const w = x.find(q => q.type === 'wait') ?? x[0];
        if (w) applyRoomMove(room, { playerId: p.playerId, action: w });
      }
    }
  }
  assert.ok(moves < 1500, 'room game never finished');
  return { opened: !!room.state!.archive!.opened, found: room.state!.archive!.found, night: room.state!.night };
}

test('two friends play Ring 3 through the server with keyAt and unfound vaults hidden from every device', () => {
  const games = [31, 32, 33, 34].map(friends);
  assert.ok(games.filter(g => g.found).length >= 3, JSON.stringify(games));
  assert.ok(games.filter(g => g.opened).length >= 2, JSON.stringify(games));
});
