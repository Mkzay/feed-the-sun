import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE, bossAt, digOdds, hero, newBoard, oddsAt, play, type BState } from '../src/engine/board.ts';
import { nextTo } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';
import { outcome } from '../src/ui/board/outcome.ts';
import { todo } from '../src/ui/board/todo.ts';

const setOut = (seed = 7, crew: HeroId[] = ['R', 'B', 'L']) => play(newBoard(seed, crew, '', true), { type: 'setOut' }).state;

test('search and dig roll.need always matches oddsAt / digOdds across normal, cleared, thin, behind, and faded spots', () => {
  // 1. Normal spot
  let s = setOut(11);
  const spot = '1:5';
  s.kinds[spot] = 'plain';
  hero(s, 'R').at = spot;
  hero(s, 'R').actions = 3;
  const oNormal = oddsAt(s, spot, 'R');
  const rNormal = play(s, { type: 'search', hero: 'R' });
  const rollNormal = rNormal.events.find(e => e.type === 'roll' && e.why === 'search');
  assert.ok(rollNormal && rollNormal.type === 'roll');
  assert.equal(rollNormal.need, oNormal.gems);
  if (rollNormal.value >= oNormal.gems) assert.equal(rollNormal.found, 'glow');
  else assert.notEqual(rollNormal.found, 'glow');

  // 2. Cleared spot (not thin) -> gems on 1 or more, never fails
  let sClear = setOut(13);
  sClear.beaten = [spot];
  sClear.empty = [];
  hero(sClear, 'R').at = spot;
  hero(sClear, 'R').actions = 3;
  const oClear = oddsAt(sClear, spot, 'R');
  assert.equal(oClear.enemy, 0);
  assert.equal(oClear.gems, 1);
  for (let seed = 1; seed <= 12; seed++) {
    const t = structuredClone(sClear) as BState;
    t.seed = seed * 37;
    const r = play(t, { type: 'search', hero: 'R' });
    const roll = r.events.find(e => e.type === 'roll' && e.why === 'search');
    assert.ok(roll && roll.type === 'roll');
    assert.equal(roll.need, 1);
    assert.equal(roll.found, 'glow', `cleared spot should always find gems on roll ${roll.value}`);
  }

  // 3. Behind + thin spot
  let sThin = setOut(19);
  sThin.empty = [spot];
  hero(sThin, 'B').gems = 5;
  hero(sThin, 'R').gems = 0;
  hero(sThin, 'R').at = spot;
  hero(sThin, 'R').actions = 3;
  const oThin = oddsAt(sThin, spot, 'R');
  assert.equal(oThin.gems, 5); // THIN.gems (6) - SHARE.luck (1)
  const rThin = play(sThin, { type: 'search', hero: 'R' });
  const rollThin = rThin.events.find(e => e.type === 'roll' && e.why === 'search');
  assert.ok(rollThin && rollThin.type === 'roll');
  assert.equal(rollThin.need, oThin.gems);

  // 4. Dig spot matches digOdds
  const oDig = digOdds(sThin, 'R');
  const rDig = play(sThin, { type: 'dig', hero: 'R' });
  const rollDig = rDig.events.find(e => e.type === 'roll' && e.why === 'search');
  assert.ok(rollDig && rollDig.type === 'roll');
  assert.equal(rollDig.need, oDig.gems);
  if (rollDig.value >= oDig.gems) assert.equal(rollDig.found, 'glow');
  else assert.notEqual(rollDig.found, 'glow');

  // 5. Ring 3 faded spot (kind flipped) keeps oddsAt and search roll in lockstep
  let sR3 = setOut(29);
  sR3.open = 3;
  sR3.chapter!.opened = 1;
  sR3.chapter!.found = true;
  sR3.ward = { start: 0, route: ['2:1', '2:2', '2:3', '2:4', '2:5', '2:6'], known: [], met: true, opened: 2, lamps: [], woken: [], landed: 0, struck: {} };
  sR3.archive = { vaults: ['3:1', '3:15', '3:30'], keyAt: '3:1', known: ['3:1'], ruled: [], checked: [], locked: '', found: false, lamps: [], freeUsed: 0, pins: [], fading: [], counts: [0, 0, 0], slips: [], filed: [], landed: 0, struck: {}, readRound: 0, opened: null, steady: null };
  const r3Spot = '3:5';
  sR3.kinds[r3Spot] = 'risky';
  hero(sR3, 'R').at = r3Spot;
  hero(sR3, 'R').actions = 3;
  const oR3 = oddsAt(sR3, r3Spot, 'R');
  const rR3 = play(sR3, { type: 'search', hero: 'R' });
  const rollR3 = rR3.events.find(e => e.type === 'roll' && e.why === 'search');
  assert.ok(rollR3 && rollR3.type === 'roll');
  assert.equal(rollR3.need, oR3.gems);
});

test('outcome shows the exact needed threshold on search rolls and calls out dark light burns', () => {
  const s = setOut(7);
  const text = outcome(
    [{ type: 'roll', why: 'search', value: 3, bonus: 0, need: 5, hero: 'R', found: 'nothing' }],
    s,
    { hero: k => k, foe: () => 'Enemy', relic: r => r, ring: r => `Ring ${r}`, look: () => '' },
  );
  assert.match(text, /Rolled 3 \(needed 5\+\): you found nothing/);

  const burnText = outcome(
    [{ type: 'darkToll', hero: 'R' }, { type: 'round', round: 2 }],
    s,
    { hero: k => k, foe: () => 'Enemy', relic: r => r, ring: r => `Ring ${r}`, look: () => '' },
  );
  assert.match(burnText, /−1 gem burned for light in the dark/);
});

test('calling a boss never moves it and emits taunted instead of called', () => {
  const s = setOut(7, ['R', 'B', 'L']);
  s.open = 3;
  s.chapter!.opened = 1;
  s.chapter!.found = true;
  s.ward = { start: 0, route: ['2:1', '2:2', '2:3', '2:4', '2:5', '2:6'], known: [], met: true, opened: 2, lamps: [], woken: [], landed: 0, struck: {} };
  s.archive = { vaults: ['3:1', '3:15', '3:30'], keyAt: '3:1', known: ['3:1'], ruled: [], checked: [], locked: '', found: true, lamps: [], freeUsed: 0, pins: [], fading: [], counts: [0, 0, 0], slips: [], filed: [], landed: 0, struck: {}, readRound: 0, opened: null, steady: null };
  assert.equal(bossAt(s), ARCHIVE.gate);
  const adj = nextTo(ARCHIVE.gate)[0];
  hero(s, 'R').at = ARCHIVE.gate;
  hero(s, 'B').at = adj;
  hero(s, 'B').actions = 2;
  const r = play(s, { type: 'call', hero: 'B', spot: ARCHIVE.gate });
  assert.equal(bossAt(r.state), ARCHIVE.gate);
  assert.ok(r.events.some(e => e.type === 'taunted'));
  assert.ok(!r.events.some(e => e.type === 'called'));
});

test('todo names The Archive Gate when the Ring 3 boss is awake', () => {
  const s = setOut(7, ['R', 'B', 'L']);
  s.open = 3;
  s.chapter!.opened = 1;
  s.chapter!.found = true;
  s.ward = { start: 0, route: ['2:1', '2:2', '2:3', '2:4', '2:5', '2:6'], known: [], met: true, opened: 2, lamps: [], woken: [], landed: 0, struck: {} };
  s.archive = { vaults: ['3:1', '3:15', '3:30'], keyAt: '3:1', known: ['3:1'], ruled: [], checked: [], locked: '', found: true, lamps: [], freeUsed: 0, pins: [], fading: [], counts: [0, 0, 0], slips: [], filed: [], landed: 0, struck: {}, readRound: 0, opened: null, steady: null };
  hero(s, 'R').gems = 12;
  hero(s, 'B').gems = 12;
  const line = todo(s, 'R', { who: k => k, waiting: null, mine: true });
  assert.ok(line && line.includes('The Archive Gate'), `expected The Archive Gate in: ${line}`);
});
