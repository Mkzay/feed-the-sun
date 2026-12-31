/** Ring 3, the Blank Archives: 41 places, Fading Vaults, Fading Map, Reading Lamps, sun rules, limited gems, boss actions, Kept Name reward, and practice games. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE, DEALS, PEOPLE, WARD, atRisk, bossAt, bossOf, cardAt, chestMax, clearing, closed, darkFloor, endanger, enemyAt, fadingVaults, glows, heldStill, hero, lampCost, lampOut, law, legal, marks, mend, play, quest, sunk, thirdOf, thirdSteady, told, unlit, type BState, type Snare } from '../src/engine/board.ts';
import { CARD_IDS, ECHO_SPOT, NAME_CARDS, PROOF_FROM, PROOF_TO, SLIP_FROM, SLIP_TO, TRAY_SPOT } from '../src/engine/archive.ts';
import { NAME_CARD, BRYN, ARCHIVE_JOBS } from '../src/content/archive.ts';
import { PERSON } from '../src/content/finds.ts';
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
  const b = out(['R'], ARCHIVE.lamps[0]); b.sun = 'bright'; b.tasks = [];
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

test('Bryn asks once at Ring 2’s open gate or on entering Ring 3, and persists across nights', () => {
  assert.ok(BRYN.says.length > 20);
  const s = play(archiveStart(11, ['R']), { type: 'setOut', far: true }).state;
  Object.assign(s, { snares: {}, shut: [], awake: [], still: {}, trod: [], scouted: [] });
  s.archive!.asked = false;
  hero(s, 'R').at = WARD.gate;
  const r1 = play(s, { type: 'wait', hero: 'R' });
  assert.ok(r1.events.some(e => e.type === 'bryn'));
  assert.equal(r1.state.archive!.asked, true);
  const r2 = end(r1.state);
  assert.ok(!r2.events.some(e => e.type === 'bryn'));
  r2.state.phase = 'dawn';
  const next = play(r2.state, { type: 'nextNight' }).state;
  assert.equal(next.archive!.asked, true);
});

test('8 Lost Name Cards sit on distinct valid spots, help once, persist, and land a free boss hit at 2/3', () => {
  assert.equal(CARD_IDS.length, 8);
  const spots = CARD_IDS.map(c => NAME_CARDS[c].at);
  assert.equal(new Set(spots).size, 8);
  for (const c of CARD_IDS) {
    assert.ok(NAME_CARD[c].name && NAME_CARD[c].story.length > 10);
    assert.notEqual(NAME_CARDS[c].at, ARCHIVE.in);
    assert.notEqual(NAME_CARDS[c].at, ARCHIVE.gate);
    assert.ok(![PEOPLE.setter, PEOPLE.binder, PEOPLE.watchman].includes(NAME_CARDS[c].at));
  }
  const s = out(['R'], NAME_CARDS.toma.at, st => { hero(st, 'R').gems = 1; });
  assert.equal(cardAt(s, NAME_CARDS.toma.at), 'toma');
  const rGems = play(s, { type: 'nameCard', hero: 'R' });
  assert.equal(hero(rGems.state, 'R').gems, 1 + ARCHIVE.cardHelp.gems);
  assert.ok(rGems.state.archive!.cards!.includes('toma'));
  assert.equal(cardAt(rGems.state, NAME_CARDS.toma.at), null);

  /* heal card */
  hero(rGems.state, 'R').at = NAME_CARDS.fenn.at; hero(rGems.state, 'R').hp = 2;
  const rHeal = play(rGems.state, { type: 'nameCard', hero: 'R' });
  assert.equal(hero(rHeal.state, 'R').hp, 2 + ARCHIVE.cardHelp.heal);

  /* free lamp card */
  hero(rHeal.state, 'R').at = NAME_CARDS.mira.at;
  const rLamp = play(rHeal.state, { type: 'nameCard', hero: 'R' });
  assert.equal(rLamp.state.archive!.lamps.length, 1, 'mira lit a nearby Reading Lamp free');
  assert.equal(hero(rLamp.state, 'R').gems, 1 + ARCHIVE.cardHelp.gems);

  /* persists across nights */
  rLamp.state.phase = 'dawn';
  const next = play(rLamp.state, { type: 'nextNight' }).state;
  assert.deepEqual(next.archive!.cards, ['toma', 'fenn', 'mira']);

  /* boss 2/3 milestone lands free hit via bossCard instead of taxing gems */
  const b = out(['R', 'B'], ARCHIVE.gate, st => {
    st.archive!.found = true; st.archive!.slips = ['R']; st.archive!.cards = ['toma'];
    st.archive!.landed = bossOf(st).hits - marks(st).asks - 1;
    hero(st, 'R').gems = 2; hero(st, 'B').gems = 2;
  });
  const br = play(b, { type: 'fileSlip', hero: 'R' });
  assert.ok(br.events.some(e => e.type === 'bossCard' && e.who === 'toma'));
  assert.ok(!br.events.some(e => e.type === 'bossAsks'));
  assert.equal(hero(br.state, 'R').gems, 2);
});

test('3 Ring 3 locals (setter, binder, watchman) work cleanly', () => {
  for (const id of ['setter', 'binder', 'watchman'] as const) assert.ok(PERSON[id].name && PERSON[id].offer.length > 10);
  /* Type-Setter pins 2 places for free */
  const s1 = out(['R'], PEOPLE.setter, st => { st.chapter!.finds!.person = 'setter'; st.chapter!.finds!.done = false; st.archive!.known = [st.archive!.vaults[0]]; });
  const r1 = play(s1, { type: 'setter', hero: 'R' });
  assert.equal(r1.state.archive!.pins.length, 2);
  assert.ok(r1.state.archive!.pins.includes(s1.archive!.vaults[0]));
  assert.equal(hero(r1.state, 'R').actions, 4, 'setter is free');

  /* Book-Binder heals 2 and clears slow/wrapped */
  const s2 = out(['R'], PEOPLE.binder, st => { st.chapter!.finds!.person = 'binder'; st.chapter!.finds!.done = false; hero(st, 'R').hp = 2; hero(st, 'R').slow = true; hero(st, 'R').wrapped = true; });
  const r2 = play(s2, { type: 'binder', hero: 'R' });
  assert.equal(hero(r2.state, 'R').hp, 4);
  assert.equal(hero(r2.state, 'R').slow, false);
  assert.equal(hero(r2.state, 'R').wrapped, false);

  /* Night Watchman reveals an unfound vault, or a shortcut when all 3 vaults are known */
  const s3 = out(['R'], PEOPLE.watchman, st => { st.chapter!.finds!.person = 'watchman'; st.chapter!.finds!.done = false; });
  const r3 = play(s3, { type: 'watch', hero: 'R' });
  assert.equal(r3.state.archive!.known.length, 1);
  const s4 = out(['R'], PEOPLE.watchman, st => { st.chapter!.finds!.person = 'watchman'; st.chapter!.finds!.done = false; st.archive!.known = [...st.archive!.vaults]; });
  const r4 = play(s4, { type: 'watch', hero: 'R' });
  assert.ok(r4.events.some(e => e.type === 'watched' && !!e.way));
});

test('5 Ring 3 small jobs rotate 2 per night, never repeat, and tray steadies non-vault courts + grants slip', () => {
  for (const id of ['lamps3', 'proof', 'echo', 'tray', 'slip'] as const) assert.ok(ARCHIVE_JOBS[id].length > 10);
  const s1 = archiveStart(19, ['R']);
  const j1 = s1.tasks.filter(t => t.ring === 3).map(t => t.id);
  assert.equal(j1.length, 2);
  s1.phase = 'dawn';
  const s2 = play(s1, { type: 'nextNight' }).state;
  const j2 = s2.tasks.filter(t => t.ring === 3).map(t => t.id);
  assert.equal(j2.length, 2);
  assert.ok(j2.every(id => !j1.includes(id)), 'no repeat jobs on consecutive nights');

  /* proof & slip carry cleanly */
  const sp = out(['R'], PROOF_FROM, st => { st.tasks = [{ id: 'proof', ring: 3, have: 0, need: 1, at: [PROOF_FROM, PROOF_TO], by: null }]; hero(st, 'R').gems = 0; });
  let rp = play(sp, { type: 'pick', hero: 'R' }).state;
  hero(rp, 'R').at = PROOF_TO;
  rp = play(rp, { type: 'deliver', hero: 'R' }).state;
  assert.equal(hero(rp, 'R').gems, ARCHIVE.pays.proof);

  const ss = out(['R'], SLIP_FROM, st => { st.tasks = [{ id: 'slip', ring: 3, have: 0, need: 1, at: [SLIP_FROM, SLIP_TO], by: null }]; hero(st, 'R').gems = 0; });
  let rs = play(ss, { type: 'pick', hero: 'R' }).state;
  hero(rs, 'R').at = SLIP_TO;
  rs = play(rs, { type: 'deliver', hero: 'R' }).state;
  assert.equal(hero(rs, 'R').gems, ARCHIVE.pays.slip);

  /* echo reveals vault + pays 2 gems */
  const se = out(['R'], ECHO_SPOT, st => { st.tasks = [{ id: 'echo', ring: 3, have: 0, need: 1, at: [ECHO_SPOT], by: null }]; hero(st, 'R').gems = 0; });
  const re = play(se, { type: 'echo', hero: 'R' });
  assert.equal(re.state.archive!.known.length, 1);
  assert.equal(hero(re.state, 'R').gems, ARCHIVE.pays.echo);

  /* tray steadies middle non-vault spots for 2 rounds and grants Lost Slip */
  const st = out(['R'], TRAY_SPOT, st_ => { st_.tasks = [{ id: 'tray', ring: 3, have: 0, need: 1, at: [TRAY_SPOT], by: null }]; });
  const rt = play(st, { type: 'tidy', hero: 'R' }).state;
  assert.ok(rt.archive!.slips.includes('R'));
  hero(rt, 'R').at = ARCHIVE.in; /* move away so the hero isn't personally holding the vault */
  const nonVault = ARCHIVE.middle.find(id => !rt.archive!.vaults.includes(id))!;
  assert.ok(thirdSteady(rt, nonVault));
  assert.ok(heldStill(rt, nonVault), 'non-vault middle spot held steady');
  assert.ok(!heldStill(rt, rt.archive!.vaults[1]), 'vault itself is NOT auto-held by tray');

  /* old Ring 3 save missing optional Step 5 fields loads cleanly via mend */
  const old = archiveStart(21, ['R']);
  delete old.archive!.cards; delete old.archive!.asked; delete old.archive!.last; delete old.archive!.steady;
  assert.ok(mend(old));
});
