/** Two friends play Ring 2 through the server's own rules. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { WARD, matronSeen, play, type BAction, type BState } from '../../src/engine/board.ts';
import { plansFor } from '../../src/engine/plans.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { wardPlan } from '../../tests/ward-plan.ts';
import { applyRoomMove, buildSnapshotFor, createRoomRecord, joinRoomSeat, startRoomGame, votePlan } from '../src/room-logic.ts';

function friends(seed: number) {
  const room = createRoomRecord({ code: 'WARD3', mode: 'table', maxPlayers: 2 }), done: Record<string, number> = {};
  joinRoomSeat(room, { playerId: 'p1', role: 'player' });
  joinRoomSeat(room, { playerId: 'p2', role: 'player' });
  assert.equal(startRoomGame(room, { playerId: 'p1', isDisplay: false, seed }).ok, true);
  const s = room.state!;
  s.phase = 'dawn'; s.sun = 'dimming'; s.open = 2; s.night = 7; for (const k of s.crew) Object.assign(s.heroes[k]!, { rank: 1, debt: 1 }); Object.assign(s.chapter!, { found: true, opened: 7 });
  room.state = play(s, { type: 'nextNight' }).state;
  let moves = 0, refused = 0;
  while (room.status === 'playing' && !room.state!.ward!.opened && moves++ < 1500 && room.state!.night < 40) {
    const now: BState = room.state!, ward = now.ward!;
    for (const viewer of [{ role: 'player', playerId: 'p2' }, { role: 'display', playerId: null }] as const) {
      const seen = buildSnapshotFor(room, viewer).state!.ward!, told = seen.route.filter(Boolean), m = matronSeen(now);
      for (const at of told) assert.ok(ward.known.includes(at) || at === m?.at || at === m?.next, at + ' was told too early');
    }
    if (now.phase === 'choose') { /* only the plans that end differently are on offer */ const offered = plansFor(now).map(x => x.id), want = now.sun === 'guttering' ? 'sun' : 'debts', plan = offered.includes(want) ? want : offered[0]; for (const p of room.players) votePlan(room, { playerId: p.playerId, plan }); continue; }
    const a: BAction = wardPlan(now), mine = (p: (typeof room.players)[number]) => 'hero' in a && a.hero === p.hero;
    let ok = false;
    for (const p of room.players) {
      const move: BAction = a.type === 'endRound' ? { type: 'wait', hero: p.hero as HeroId } : a;
      if (a.type !== 'endRound' && 'hero' in a && !mine(p)) continue;
      if (applyRoomMove(room, { playerId: p.playerId, action: move }).ok) { ok = true; done[a.type] = (done[a.type] ?? 0) + 1; }
      if (room.state !== now && room.state!.phase !== now.phase) break;
    }
    /* anything the practice player can't do as a friend, a friend does by standing still */
    if (!ok) { refused++; for (const p of room.players) { const x = buildSnapshotFor(room, { role: 'player', playerId: p.playerId }).yourActions; const w = x.find(q => q.type === 'wait') ?? x[0]; if (w) applyRoomMove(room, { playerId: p.playerId, action: w }); } }
  }
  const { met, opened, known } = room.state!.ward!;
  assert.ok(moves < 1500, 'the game never moved on');
  return { met, opened: !!opened, known: known.length, asked: done.askKey ?? 0, said: `seed ${seed}: ${JSON.stringify(done)}, ${refused} refused, night ${room.state!.night}, sun ${room.state!.sun}, hits ${room.state!.ward!.landed}, crew ${room.state!.crew.join('') || 'gone'}, room ${room.status}, opened ${opened}` };
}
test('two friends learn the rounds, ask the Matron and open the gate of Ring 2, and no device ever hears more than the crew knows', () => {
  const games = [21, 22, 23, 24, 25, 26].map(friends);
  for (const g of games.filter(x => x.met)) { assert.ok(g.asked); assert.ok(g.known >= WARD.enough); }
  assert.ok(games.filter(x => x.met).length >= 5, games.map(x => x.said).join('\n'));
  assert.ok(games.filter(x => x.opened).length >= 3, games.map(x => x.said).join('\n'));
});
