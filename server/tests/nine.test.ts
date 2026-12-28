/** Four to nine players in one room, for whole games: people drop out, come back, lose their heroes, and choose others. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { legal, type BAction } from '../../src/engine/board.ts';
import { plansFor } from '../../src/engine/plans.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { heroesPlan } from '../../tests/heroes-plan.ts';
import { applyRoomMove, buildSnapshotFor, chooseSeat, createRoomRecord, disconnectSeat, heroesToPlay, joinRoomSeat, startRoomGame, votePlan } from '../src/room-logic.ts';

function game(players: number, seed: number) {
  const room = createRoomRecord({ code: 'N1N3P', mode: 'remote' });
  const ids = Array.from({ length: players }, (_, i) => `p${i}`);
  for (const playerId of ids) assert.equal(joinRoomSeat(room, { playerId, role: 'player' }).ok, true);
  assert.equal(startRoomGame(room, { playerId: 'p0', isDisplay: false, seed }).ok, true);
  assert.equal(room.state!.crew.length, players);
  let steps = 0, stuck = 0, swaps = 0, biggest = 0, night = 1;
  while (room.status === 'playing' && steps++ < 6000 && room.state!.night < 9) {
    if (steps % 97 === 0) disconnectSeat(room, ids[steps % players]);
    if (steps % 97 === 40) for (const playerId of ids) joinRoomSeat(room, { playerId, role: 'player' });
    if (room.state!.night !== night) {
      night = room.state!.night;
      for (const seat of room.players) if (seat.connected && !room.state!.crew.includes(seat.hero as never)) {
        const free = heroesToPlay(room, seat);
        if (free.length) { assert.equal(chooseSeat(room, seat.playerId, { hero: free[0] }).ok, true); swaps++; }
      }
      // Everybody plays somebody who is really here.
      for (const seat of room.players) if (seat.connected) assert.ok(room.state!.crew.includes(seat.hero as never), `${seat.playerId} plays nobody`);
    }
    if (room.state!.phase === 'choose') { const s = room.state!, sold = legal(s).find((x) => x.type === 'sell'); if (sold && steps % 5 === 0) for (const p of room.players) if (legal(room.state!).some((x) => x.type === 'sell' && x.relic === sold.relic)) applyRoomMove(room, { playerId: p.playerId, action: sold }); for (const [i, p] of room.players.entries()) if (p.connected && room.state!.phase === 'choose') { const list = plansFor(room.state!); votePlan(room, { playerId: p.playerId, plan: list[(i + steps) % list.length].id }); } assert.notEqual(room.state!.phase, 'choose', 'a full vote always settles it'); continue; }
    const seq = room.seq, a: BAction = heroesPlan(room.state!, { dig: 'wise', listen: 'wise', gem: 'wise' }, { spoon: 'keep', people: 'wise', ways: 'wise' });
    const here = room.players.filter((p) => p.connected);
    if (a.type === 'endRound') for (const k of room.state!.crew) if (room.seq === seq && !room.players.some((p) => p.connected && p.hero === k)) applyRoomMove(room, { playerId: here[0].playerId, action: { type: 'wait', hero: k } });
    const own = 'hero' in a ? here.filter((p) => p.hero === a.hero) : here;
    for (const p of [...own, ...here]) if (room.seq === seq) applyRoomMove(room, { playerId: p.playerId, action: a });
    if (room.seq === seq) for (const p of here) if (room.seq === seq) applyRoomMove(room, { playerId: p.playerId, action: { type: 'wait', hero: p.hero as HeroId } });
    if (room.seq === seq) stuck++; else stuck = 0;
    assert.ok(stuck < 60, `stuck on ${JSON.stringify(a)} in ${room.state!.phase}`);
    if (steps % 50 === 0) biggest = Math.max(biggest, JSON.stringify(buildSnapshotFor(room, { role: 'player', playerId: 'p1' })).length);
  }
  return { swaps, biggest, steps, night: room.state!.night };
}

for (const n of [4, 6, 9]) test(`${n} players finish whole games together`, () => {
  for (const seed of [3, 4, 5, 6]) {
    const g = game(n, seed);
    assert.ok(g.night > 1, 'more than one night');
    assert.ok(g.biggest < 64_000, `a message stays small: ${g.biggest}`);
  }
});

test('with nobody left to choose, players share the heroes that have the fewest players', () => {
  const room = createRoomRecord({ code: 'N1N3Q', mode: 'remote' });
  for (let i = 0; i < 9; i++) joinRoomSeat(room, { playerId: `p${i}`, role: 'player' });
  startRoomGame(room, { playerId: 'p0', isDisplay: false, seed: 8 });
  const s = room.state!;
  for (const k of ['Q', 'H'] as const) Object.assign(s.heroes[k]!, { lost: true });
  s.phase = 'dawn'; s.sun = 'dimming'; s.dawn = { toll: [], taken: [], rose: null };
  for (const p of room.players) applyRoomMove(room, { playerId: p.playerId, action: { type: 'nextNight' } as BAction });
  assert.equal(room.state!.night, 2);
  assert.equal(room.state!.crew.length, 7);
  const count = room.state!.crew.map((k) => room.players.filter((p) => p.hero === k).length);
  assert.equal(Math.max(...count), 2);
  assert.equal(count.reduce((a, b) => a + b, 0), 9);
});
