/** Ring 3, the Blank Archives: 41 places, Fading Vaults, Fading Map, Reading Lamps, sun rules, limited gems, boss actions, Kept Name reward, and practice games. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE, DEALS, atRisk, bossAt, bossOf, chestMax, clearing, closed, darkFloor, endanger, enemyAt, fadingVaults, glows, heldStill, hero, lampCost, lampOut, law, legal, marks, play, quest, sunk, thirdOf, told, unlit, type BState, type Snare } from '../src/engine/board.ts';
import { LENGTH, LINKS, WAYS, endsOf, inRing, nextTo, ringOf, steps } from '../src/engine/board-map.ts';
import { distances, fair, wayIn, worthShutting, WORTH } from '../src/engine/roads.ts';
import { lengthOf, road } from '../src/content/world.ts';
import { PLACE } from '../src/content/board-text.ts';
import type { HeroId } from '../src/engine/types.ts';
import { archiveStart, playArchive } from './archive-plan.ts';

function out(crew: HeroId[] = ['R'], at: string = ARCHIVE.in, f: (s: BState) => void = () => {}): BState {
  const s = play(archiveStart(7, crew), { type: 'setOut', far: true }).state;
  Object.assign(s, { snares: {}, shut: [], awake: [], still: {}, trod: [], scouted: [] });
  for (const k of crew) Object.assign(hero(s, k), { at, actions: 4, hp: 6, gems: 4, shield: 0 });
  f(s); return s;
}
const end = (s: BState) => { let x = play(s, { type: 'endRound' }); if (x.state.phase === 'pain') { const y = play(x.state, { type: 'skipPain' }); x = { state: y.state, events: [...x.events, ...y.events] }; } return x; };
const can = (s: BState, t: string) => legal(s).filter(a => a.type === t);

test('Ring 3 has 41 distinct places, exact road lengths, and 3 shortcuts', () => {
  const all = inRing(3); assert.equal(all.length, 41);
  assert.equal(new Set(all.map(x => PLACE[x.id].name)).size, 41);
  for (const x of all) assert.ok(PLACE[x.id].look.length > 10 && PLACE[x.id].icon.includes('<svg'), x.id);
  for (const l of LINKS) if (l.kind === 'path' && ringOf(l.a) === 3) assert.ok(Math.abs(LENGTH[`${l.a}>${l.b}`] - lengthOf(road(l.a, l.b)) * 1000) < 2, `${l.a}>${l.b}`);
  assert.equal(wayIn(3), ARCHIVE.in);
  for (const w of ['paper', 'passage', 'lane'] as const) { const { near, far } = WAYS[w]; assert.ok(steps(near, far) >= 3, w); assert.equal(steps(near, far, [w]), 1); }
});

test('the promises hold in Ring 3: way back at most 3 steps longer and every place in reach', () => {
  const { all } = worthShutting(3); assert.ok(all.filter(r => fair(3, [r])).length >= 25);
  for (let seed = 1; seed <= 200; seed++) {
    const s = archiveStart(seed, ['R', 'B']); s.shut = []; endanger(s, 3, { trap: 0, ambush: 0, awake: 0, road: 1 + seed % 5 });
    const cut = s.shut!.map(x => x.road), was = distances(ARCHIVE.in, 3, []), now = distances(ARCHIVE.in, 3, cut);
    for (const { id } of inRing(3)) assert.ok(now[id] - was[id] <= WORTH.farther, `${id} on ${seed}`);
  }
});

test('lighting a Reading Lamp shows that third’s vault, and 2 searches in any third do too with no per-night limit', () => {
  let s = out(['R'], ARCHIVE.lamps[0]);
  assert.equal(thirdOf(ARCHIVE.lamps[0]), 0);
  const k = play(s, { type: 'kindle', hero: 'R' });
  assert.ok(k.events.some(e => e.type === 'vaultFound' && e.spot === k.state.archive!.vaults[0]));
  s = k.state;
  for (const t of [1, 2] as const) {
    const list = (t === 1 ? ARCHIVE.middle : ARCHIVE.wall).filter(id => id !== ARCHIVE.gate && !ARCHIVE.lamps.includes(id));
    for (let i = 0; i < 2; i++) { hero(s, 'R').at = list[i]; hero(s, 'R').actions = 3; s.awake = []; const r = play(s, { type: 'search', hero: 'R' }); s = r.state; s.phase = 'dive'; s.fight = null; }
    assert.ok(s.archive!.known.includes(s.archive!.vaults[t]), `vault ${t} found in the same night`);
  }
  assert.equal(s.archive!.known.length, 3);
  assert.equal(quest(s), 'vaultKey');
});

test('known vaults and pinned-empty vaults persist across nights, and unheld vaults show the exact same warning', () => {
  const s = out(['R'], ARCHIVE.in, st => { st.archive!.known = [...st.archive!.vaults]; });
  const [v0, v1, v2] = s.archive!.vaults; s.archive!.keyAt = v2;
  /* before pinning anything, ALL 3 known unheld vaults show the exact same shimmer */
  assert.deepEqual(fadingVaults(s).sort(), [v0, v1, v2].sort());
  hero(s, 'R').at = v0;
  let r = play(s, { type: 'pin', hero: 'R' }).state;
  r = play(r, { type: 'checkVault', hero: 'R' }).state;
  assert.ok(r.archive!.ruled.includes(v0));
  /* next night: v0 stays ruled out and held, all 3 stay known */
  r.phase = 'dawn';
  const next = play(r, { type: 'nextNight' }).state;
  assert.deepEqual(next.archive!.known, [v0, v1, v2]);
  assert.ok(next.archive!.ruled.includes(v0));
  assert.ok(heldStill(next, v0));
  /* pin & check v1 empty -> key locks in v2! */
  const n2 = play(next, { type: 'setOut', far: true }).state;
  Object.assign(hero(n2, 'R'), { at: v1, actions: 4 }); n2.awake = [];
  let lk = play(n2, { type: 'pin', hero: 'R' }).state;
  const lk2 = play(lk, { type: 'checkVault', hero: 'R' });
  assert.ok(lk2.events.some(e => e.type === 'vaultLocked' && e.spot === v2));
  assert.equal(lk2.state.archive!.locked, v2);
  assert.deepEqual(fadingVaults(lk2.state), []);
});

test('sun rules control free lamps, Gatehouse glow, dark edge and guttering speed, and gems are limited', () => {
  for (const [sun, free, gateLit, floor] of [['bright', 2, true, 1], ['dimming', 1, true, 0], ['guttering', 0, false, 0]] as const) {
    const s = out(['R'], ARCHIVE.in); s.sun = sun;
    assert.equal(ARCHIVE.freeLamps[sun], free);
    assert.equal(glows(s, ARCHIVE.in), gateLit, sun + ' gatehouse');
    assert.equal(darkFloor(s), floor, sun + ' floor');
    assert.equal(lampCost(s, ARCHIVE.lamps[0]), free > 0 ? 0 : 1, sun + ' cost');
  }
  const b = out(['R'], ARCHIVE.lamps[0]); b.sun = 'bright';
  let x = play(b, { type: 'kindle', hero: 'R' }).state;
  assert.equal(hero(x, 'R').gems, 4, 'first bright lamp is free');
  hero(x, 'R').at = ARCHIVE.lamps[1]; x = play(x, { type: 'kindle', hero: 'R' }).state;
  assert.equal(hero(x, 'R').gems, 4, 'second bright lamp is free');
  hero(x, 'R').at = ARCHIVE.lamps[2]; x = play(x, { type: 'kindle', hero: 'R' }).state;
  assert.equal(hero(x, 'R').gems, 3, 'third lamp costs 1 gem');
  const g = out(['R'], ARCHIVE.in); g.sun = 'guttering';
  const d = out(['R'], ARCHIVE.in); d.sun = 'dimming';
  assert.equal(law(g).darkAt, law(d).darkAt - 1, 'guttering dark comes 1 round sooner');
  assert.ok(archiveStart(1, ['R']).gems[3] > 0 && archiveStart(1, ['R']).gems[3] <= 20, 'gems are limited');
  assert.equal(lampOut(x, ARCHIVE.lamps[3]), true);
  assert.equal(atRisk(b, '3:30'), true);
  assert.equal(unlit(b, ARCHIVE.lamps[0]), true);
  assert.equal(sunk(b, ARCHIVE.in), false);
});

test('places near heroes warn and fade, forgetting their kind and searched state', () => {
  const s = out(['R'], '3:19');
  const r1 = end(s);
  assert.ok(r1.state.archive!.fading.length > 0 && r1.state.archive!.fading.length <= ARCHIVE.fadeCount);
  const target = r1.state.archive!.fading[0];
  assert.ok(steps('3:19', target) <= 3, 'fades happen near the heroes');
  const wasKind = r1.state.kinds[target];
  r1.state.empty.push(target); r1.state.searched.push(target); if (!r1.state.seen.includes(target)) r1.state.seen.push(target);
  const r2 = end(r1.state);
  assert.ok(!r2.state.seen.includes(target), 'faded spot is forgotten from seen');
  assert.ok(!r2.state.empty.includes(target));
  assert.ok(!r2.state.searched.includes(target));
  assert.notEqual(r2.state.kinds[target], wasKind);
});

test('traps and road clearing work on Ring 3', () => {
  const step = (what: Snare) => { const s = out(['R'], ARCHIVE.in, st => { st.snares = { '3:19': what }; hero(st, 'R').hp = 4; }); return play(s, { type: 'walk', hero: 'R', to: '3:19' }); };
  assert.equal(hero(step('type').state, 'R').hp, 3);
  const bl = step('blank'); assert.ok(hero(bl.state, 'R').slow); assert.ok(bl.events.some(e => e.type === 'faded'));
  const r = worthShutting(3).all[0], [a] = endsOf(r), cs = out(['R'], a, st => { st.shut = [{ road: r, what: 'crates', found: true }]; hero(st, 'R').gems = 0; });
  assert.deepEqual(clearing(cs.shut![0]), { cost: 2, pays: 2 });
  const cx = play(cs, can(cs, 'dismantle')[0]).state;
  assert.equal(hero(cx, 'R').actions, 2); assert.equal(hero(cx, 'R').gems, 2);
});

test('boss sure hits require a slip and cap at once per hero per night; Read Aloud does not stack', () => {
  const s = out(['R', 'B'], ARCHIVE.gate, st => { st.archive!.found = true; st.archive!.landed = 0; });
  assert.equal(can(s, 'fileSlip').length, 0, 'cannot file without finding a slip');
  s.archive!.slips.push('R');
  assert.equal(can(s, 'fileSlip').length, 1);
  const r1 = play(s, { type: 'fileSlip', hero: 'R' });
  assert.equal(r1.state.archive!.landed, 1);
  r1.state.archive!.slips.push('R'); /* even if another slip appeared, capped at 1 per hero per night */
  assert.equal(can(r1.state, 'fileSlip').length, 0);
  const ra1 = play(r1.state, { type: 'readAloud', hero: 'R' });
  assert.equal(can(ra1.state, 'readAloud').length, 0, 'Read Aloud does not stack');
  assert.equal(ra1.state.weak?.[0]?.by, ARCHIVE.readBonus);
});

test('boss milestones fade adjacent spots, wake a stand-in, and demand a gem or push back', () => {
  const s = out(['R', 'B'], ARCHIVE.gate, st => { st.archive!.found = true; st.archive!.slips = ['R', 'B']; });
  const m = marks(s), hits = bossOf(s).hits;
  const beside = nextTo(ARCHIVE.gate).filter(id => ringOf(id) === 3);
  s.archive!.landed = hits - m.steps - 1;
  for (const id of beside) { s.empty.push(id); s.searched.push(id); if (!s.seen.includes(id)) s.seen.push(id); }
  const r1 = play(s, { type: 'fileSlip', hero: 'R' });
  assert.ok(r1.events.some(e => e.type === 'bossSteps' && beside.includes(e.spot)));
  assert.ok(r1.events.some(e => e.type === 'faded' && e.spots.length > 0));
  assert.ok(r1.state.awake.some(id => beside.includes(id)), 'stand-in enemy woke beside gate');
  const s2 = out(['R', 'B'], ARCHIVE.gate, st => { st.archive!.found = true; st.archive!.slips = ['R']; st.archive!.landed = hits - m.asks - 1; hero(st, 'R').gems = 1; hero(st, 'B').gems = 0; });
  const r2 = play(s2, { type: 'fileSlip', hero: 'R' });
  const asks = r2.events.find(e => e.type === 'bossAsks');
  assert.ok(asks && asks.type === 'bossAsks');
  assert.deepEqual(asks.gave, ['R']);
  assert.deepEqual(asks.pushed, ['B']);
  assert.equal(hero(r2.state, 'R').gems, 0);
  assert.notEqual(hero(r2.state, 'B').at, ARCHIVE.gate);
});

test('opening Ring 3’s gate grants Kept Name (sold item back or +1 health) and grows chest to 14, without Rank 3', () => {
  const s = out(['R', 'B'], ARCHIVE.gate, st => { st.archive!.found = true; st.archive!.landed = bossOf(st).hits - 1; });
  hero(s, 'R').sold = ['shadow']; hero(s, 'R').devour = 9;
  const maxB = hero(s, 'B').max;
  assert.ok(enemyAt(s, ARCHIVE.gate)); assert.equal(bossAt(s), ARCHIVE.gate);
  const x = play(s, { type: 'fight', hero: 'R' });
  assert.ok(x.events.some(e => e.type === 'bossFalls'));
  assert.ok(x.events.some(e => e.type === 'opened' && e.ring === 3));
  assert.equal(x.state.archive!.opened, x.state.night);
  assert.equal(told(x.state), 0);
  assert.ok(!closed(x.state));
  assert.equal(hero(x.state, 'R').sold.length, 0, 'sold shadow returned free');
  assert.equal(hero(x.state, 'B').max, maxB + 1, 'unsold hero gets +1 max health');
  assert.equal(chestMax(x.state), DEALS.chest + ARCHIVE.chestBonus);
  assert.equal(hero(x.state, 'R').rank, 2, 'Rank 3 is saved for Ring 4');
});

test('practice games of Ring 3 finish cleanly and most crews open the gate', () => {
  let open = 0; const all = [[1, ['R']], [2, ['R', 'B']], [3, ['R', 'B', 'L']], [4, ['R', 'B', 'L', 'P']]] as [number, HeroId[]][];
  for (const [g, crew] of all) { const x = playArchive(g, crew); assert.ok(!x.stuck); if (x.opened) open++; }
  assert.ok(open >= 3, `${open} of ${all.length}`);
});
