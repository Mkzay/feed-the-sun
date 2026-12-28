import assert from 'node:assert/strict';
import test from 'node:test';
import { hero, isSecret, legal, lit, type BAction, type BState } from '../../src/engine/board.ts';
import { MARKET } from '../../src/engine/board-map.ts';
import type { HeroId } from '../../src/engine/types.ts';
import { HEROES } from '../../src/engine/rules.ts';
import { asideLegal, playAside } from '../../src/engine/aside.ts';
import {
  applyRoomMove,
  buildSnapshotFor,
  chooseSeat,
  createRoomRecord,
  heardIn,
  disconnectSeat,
  joinRoomSeat,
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
const act = (room: RoomRecord, i: number, action: BAction, now = 1) => applyRoomMove(room, { playerId: `p${i}`, action, now });
const see = (room: RoomRecord, i: number, now = 1) => buildSnapshotFor(room, { role: 'player', playerId: `p${i}`, now });
const walkOf = (room: RoomRecord, k: 'R' | 'B' | 'L') => legal(room.state!).find((a) => a.type === 'walk' && a.hero === k)!;

/** Uses up everything a hero has left. */
const stay = (room: RoomRecord, i: number, k: HeroId, now = 1) => act(room, i, { type: 'wait', hero: k }, now);

test('everybody can move at any time, and nobody waits for a turn', () => {
  const room = outside(3);
  for (const [i, k] of [[1, 'R'], [2, 'B'], [3, 'L'], [2, 'B'], [1, 'R']] as const) assert.equal(act(room, i, walkOf(room, k)).ok, true, k);
  assert.equal(act(room, 1, legal(room.state!).find((a) => 'hero' in a && a.hero === 'L' && !isSecret(a))!).ok, false, 'but only their own hero');
});

test('a burned gem gives more moves to whoever burned it, and holds nobody else up', () => {
  const room = outside(), s = room.state!;
  Object.assign(hero(s, 'R'), { at: '1:12', gems: 2, actions: 1 });
  const had = hero(s, 'B').actions;
  assert.equal(act(room, 1, { type: 'spend', hero: 'R' }).ok, true, 'from the last move on');
  assert.equal(hero(room.state!, 'R').actions, 2);
  assert.equal(hero(room.state!, 'B').actions, had);
  assert.equal(act(room, 2, walkOf(room, 'B')).ok, true);
  assert.equal(act(room, 1, { type: 'spend', hero: 'R' }).ok, false, 'once a round');
});

test('the round ends by itself with the last move, and nobody can end it by hand', () => {
  const room = outside();
  assert.equal(act(room, 1, { type: 'endRound' }).ok, false);
  assert.ok(!see(room, 1).yourActions.some((a) => a.type === 'endRound'));
  hero(room.state!, 'R').actions = 1; hero(room.state!, 'B').actions = 1;
  const one = (k: 'R' | 'B') => legal(room.state!).find((a) => a.type === 'walk' && a.hero === k)!;
  assert.equal(act(room, 1, one('R')).ok, true);
  assert.equal(room.state!.round, 1, 'the Bearer still has a move');
  const last = act(room, 2, one('B'));
  assert.equal(room.state!.round, 2);
  assert.ok(last.ok && last.happened.events.some((e) => e.type === 'round') && last.happened.action?.type === 'walk', 'the dark takes its turn as part of the same move');
  assert.ok(hero(room.state!, 'R').actions > 0 && hero(room.state!, 'B').actions > 0);
});

test('staying put uses up what is left, and can be changed while others still move', () => {
  const room = outside();
  assert.equal(stay(room, 1, 'R').ok, true);
  assert.equal(room.state!.round, 1);
  assert.equal(act(room, 1, walkOf(room, 'R')).ok, true, 'they changed their mind');
  assert.equal(stay(room, 2, 'B').ok, true);
  assert.equal(room.state!.round, 1, 'so the round still waits for them');
  stay(room, 1, 'R');
  assert.equal(room.state!.round, 2);
});

test('a fallen friend, or one who goes home, holds nobody up', () => {
  const room = outside();
  hero(room.state!, 'R').hp = 0;
  stay(room, 2, 'B');
  assert.equal(room.state!.round, 2);
  const home = outside(), s = home.state!;
  hero(s, 'R').at = '1:5';
  stay(home, 1, 'R');
  hero(home.state!, 'B').at = legalStart(home);
  assert.equal(act(home, 2, legal(home.state!).find((a) => a.type === 'walk' && a.hero === 'B' && a.to === MARKET)!).ok, true);
  assert.equal(hero(home.state!, 'B').home, true);
  assert.equal(home.state!.round, 2);
});

test('a friend who is away holds nobody up, anybody can move their hero, and they get it back', () => {
  const room = outside();
  disconnectSeat(room, 'p2', 1);
  assert.equal(act(room, 1, walkOf(room, 'B')).ok, true);
  joinRoomSeat(room, { playerId: 'p2', role: 'player', now: 2 });
  assert.equal(see(room, 2, 2).you.hero, 'B');
  assert.equal(act(room, 1, walkOf(room, 'B')).ok, false);
  disconnectSeat(room, 'p2', 3);
  stay(room, 1, 'R');
  assert.equal(room.state!.round, 2);
});

test('the round ends when the only friend with moves left loses the connection', () => {
  const room = outside();
  stay(room, 1, 'R');
  assert.equal(room.state!.round, 1);
  const left = disconnectSeat(room, 'p2', 1);
  assert.equal(room.state!.round, 2);
  assert.ok(left.happened.events.some((e) => e.type === 'round'));
});

/** The Ravener has just missed, and can still eat a gem and win. */
function missed(players = 3): RoomRecord {
  for (let seed = 1; seed < 400; seed++) {
    const room = outside(players, seed), s = room.state!, at = '1:12';
    s.awake = [at]; s.kinds[at] = 'enemy' as never; Object.assign(hero(s, 'R'), { at, gems: 2 });
    for (const k of s.crew) if (k !== 'R') hero(s, k).at = '1:5';
    const fight = legal(s).find((a) => a.type === 'fight' && a.hero === 'R');
    if (fight && act(room, 1, fight).ok && room.state!.phase === 'fight') return room;
  }
  throw new Error('no fight was lost');
}

test('while a friend decides how their fight ends, everybody else plays on', () => {
  const room = missed(), fight = structuredClone(room.state!.fight);
  assert.ok(see(room, 3).yourActions.some((a) => a.type === 'walk'));
  assert.equal(act(room, 3, asideLegal(room.state!).find((a) => a.type === 'walk' && a.hero === 'L')!).ok, true);
  assert.equal(room.state!.phase, 'fight');
  assert.deepEqual(room.state!.fight, fight, 'the fight is as it was');
  assert.ok(!see(room, 3).yourActions.some((a) => a.type === 'fight' || a.type === 'takeWounds'));
  stay(room, 2, 'B'); stay(room, 3, 'L');
  assert.equal(room.state!.round, 1, 'the round waits for the fight');
  assert.equal(act(room, 1, { type: 'takeWounds' }).ok, true);
  assert.equal(room.state!.phase, 'dive');
  assert.equal(act(room, 1, walkOf(room, 'R')).ok, hero(room.state!, 'R').hp > 0 && hero(room.state!, 'R').actions > 0);
});

test('every move the others are offered during a fight leaves it alone', () => {
  const room = missed();
  let n = 0;
  for (const a of asideLegal(room.state!)) {
    const r = playAside(room.state!, a);
    if (!r) continue;
    n++;
    assert.equal(r.state.phase, 'fight');
    assert.deepEqual(r.state.fight, room.state!.fight);
    assert.deepEqual(hero(r.state, 'R'), hero(room.state!, 'R'), JSON.stringify(a));
  }
  assert.ok(n > 3);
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
  for (let i = 0; i < 12 && room.state!.phase === 'dive'; i++) for (const v of voters) stay(room, v, room.players[v - 1].hero as HeroId);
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
