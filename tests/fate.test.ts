import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHIVE,
  BOARD,
  FATE,
  WARD,
  coming,
  legal,
  newBoard,
  play,
  type Archive,
  type BState,
  type Ward,
} from '../src/engine/board.ts';
import { pathTo, ringOf } from '../src/engine/board-map.ts';
import { NAME_CARDS, type CardId } from '../src/engine/archive.ts';
import { SLEEPERS, type SleeperId } from '../src/engine/ward.ts';
import { KEEPSAKES, type NameId } from '../src/engine/clues.ts';
import { outcome } from '../src/ui/board/outcome.ts';
import { deedOf } from '../src/ui/board/deeds.ts';

function setDive(s: BState) {
  return play(s, { type: 'setOut' }).state;
}

const mkWard = (extra: Partial<Ward> = {}): Ward => ({
  route: ['2:1'],
  start: 0,
  known: [],
  met: false,
  opened: null,
  lamps: [],
  landed: 0,
  ...extra,
});

const mkArchive = (extra: Partial<Archive> = {}): Archive => ({
  vaults: ['3:1', '3:15', '3:30'],
  keyAt: '3:1',
  locked: '',
  known: [],
  checked: [],
  pins: [],
  ruled: [],
  counts: [0, 0, 0],
  lamps: [],
  freeUsed: 0,
  fading: [],
  found: false,
  landed: 0,
  opened: null,
  slips: [],
  filed: [],
  readRound: 0,
  steady: null,
  steadied: [],
  ...extra,
});

function findSpotAtDist(from: string, dist: number, ring: number): string {
  for (let i = 0; i < 45; i++) {
    const id = `${ring}:${i}`;
    const p = pathTo(from, id, undefined, x => ringOf(x) === ring, 1);
    if (p && p.length === dist) return id;
  }
  throw new Error(`No spot at distance ${dist} from ${from} on ring ${ring}`);
}

test('4+ player action economy keeps 1–3 unchanged and raises 4–9 to 3', () => {
  assert.equal(BOARD.size[1].actions, 4);
  assert.equal(BOARD.size[2].actions, 3);
  assert.equal(BOARD.size[3].actions, 2);
  for (let n = 4; n <= 9; n++) assert.equal(BOARD.size[n].actions, 3);

  const s4 = setDive(newBoard(42, ['R', 'B', 'L', 'P']));
  for (const k of s4.crew) assert.equal(s4.heroes[k]!.actions, 3);

  const s9 = setDive(newBoard(42, ['R', 'B', 'L', 'P', 'W', 'D', 'U', 'Q', 'H']));
  for (const k of s9.crew) assert.equal(s9.heroes[k]!.actions, 3);
});

test('Blessed rolls 2d6 keep high and Cursed rolls 2d6 keep low with fate metadata', () => {
  let sawBlessedSplit = false;
  for (let seed = 1; seed <= 40; seed++) {
    const s = setDive(newBoard(seed, ['R']));
    s.heroes.R!.at = '1:2';
    s.heroes.R!.bless = 2;
    s.kinds['1:2'] = 'plain';
    s.awake = [];
    const { events } = play(s, { type: 'search', hero: 'R' });
    const r = events.find(e => e.type === 'roll' && e.why === 'search');
    assert.ok(r && r.type === 'roll');
    assert.equal(r.fate, 'blessed');
    assert.equal(typeof r.other, 'number');
    assert.ok(r.value >= r.other!);
    if (r.value > r.other!) sawBlessedSplit = true;
  }
  assert.equal(sawBlessedSplit, true);

  let sawCursedSplit = false;
  for (let seed = 1; seed <= 40; seed++) {
    const s = setDive(newBoard(seed, ['R']));
    s.heroes.R!.at = '1:2';
    s.heroes.R!.curse = 2;
    s.kinds['1:2'] = 'plain';
    s.awake = [];
    const { events } = play(s, { type: 'search', hero: 'R' });
    const r = events.find(e => e.type === 'roll' && e.why === 'search');
    assert.ok(r && r.type === 'roll');
    assert.equal(r.fate, 'cursed');
    assert.equal(typeof r.other, 'number');
    assert.ok(r.value <= r.other!);
    if (r.value < r.other!) sawCursedSplit = true;
  }
  assert.equal(sawCursedSplit, true);
});

test('fate metadata is emitted on fight and dig rolls too', () => {
  const s = setDive(newBoard(7, ['R']));
  s.heroes.R!.at = '1:2';
  s.heroes.R!.bless = 2;
  s.awake = ['1:2'];
  const fightEv = play(s, { type: 'fight', hero: 'R' }).events;
  const fr = fightEv.find(e => e.type === 'roll' && e.why === 'fight');
  assert.ok(fr && fr.type === 'roll');
  assert.equal(fr.fate, 'blessed');
  assert.equal(typeof fr.other, 'number');

  const d = setDive(newBoard(7, ['R']));
  d.heroes.R!.at = '1:2';
  d.heroes.R!.curse = 2;
  d.searched = ['1:2'];
  d.empty = ['1:2'];
  d.awake = [];
  const digEv = play(d, { type: 'dig', hero: 'R' }).events;
  const dr = digEv.find(e => e.type === 'roll' && e.why === 'search');
  assert.ok(dr && dr.type === 'roll');
  assert.equal(dr.fate, 'cursed');
  assert.equal(typeof dr.other, 'number');
});

test('curse and bless tick down at endRound, delete at 0, clear on nextNight, and are mutually exclusive', () => {
  let s = setDive(newBoard(11, ['R']));
  s.heroes.R!.at = '1:2';
  s.heroes.R!.bless = 2;
  s.awake = [];
  s = play(s, { type: 'endRound' }).state;
  assert.equal(s.heroes.R!.bless, 1);
  s = play(s, { type: 'endRound' }).state;
  assert.equal(s.heroes.R!.bless, undefined);
  assert.equal('bless' in s.heroes.R!, false);

  s.heroes.R!.curse = 2;
  s.phase = 'dawn';
  s.dawn = { toll: [], taken: [], rose: null };
  s = play(s, { type: 'nextNight' }).state;
  assert.equal('curse' in s.heroes.R!, false);
  assert.equal('bless' in s.heroes.R!, false);

  // Mutual exclusion: blessing clears curse
  const m = setDive(newBoard(12, ['R']));
  m.heroes.R!.at = '1:2';
  m.heroes.R!.curse = 2;
  m.heroes.R!.gems = 2;
  m.tasks = [{ id: 'lamp', ring: 1, need: 1, have: 0, at: ['1:2'] }];
  const out = play(m, { type: 'light', hero: 'R' }).state;
  assert.equal(out.heroes.R!.bless, FATE.rounds);
  assert.equal('curse' in out.heroes.R!, false);
});

test('curse triggers: dark wound (unless shielded), ambush, blank trap (unless sheet), failed gambit bets, Bookmark tag, Empty Ruler strike', () => {
  // Dark wound
  const s = setDive(newBoard(3, ['R']));
  s.chapter = null;
  s.sun = 'guttering';
  s.heroes.R!.at = '2:2';
  s.heroes.R!.gems = 0;
  s.heroes.R!.shield = 0;
  s.awake = [];
  const rDark = play(s, { type: 'endRound' });
  assert.equal(rDark.events.some(e => e.type === 'wound' && e.cause === 'dark'), true);
  assert.equal(rDark.state.heroes.R!.curse, FATE.rounds);

  // Shielded dark wound does not curse
  const sh = setDive(newBoard(3, ['R']));
  sh.chapter = null;
  sh.sun = 'guttering';
  sh.heroes.R!.at = '2:2';
  sh.heroes.R!.gems = 0;
  sh.heroes.R!.shield = 1;
  sh.awake = [];
  assert.equal(play(sh, { type: 'endRound' }).state.heroes.R!.curse, undefined);

  // Ambush trap (walk 2 places: adjacent spot is always seen, step 2 springs)
  const sa = setDive(newBoard(5, ['R']));
  sa.heroes.R!.at = '1:2';
  const far1 = findSpotAtDist('1:2', 2, 1);
  const p1 = pathTo('1:2', far1, undefined, x => ringOf(x) === 1, 1)!;
  sa.snares = { [p1[1]]: 'ambush' };
  sa.shut = [];
  sa.trod = [];
  sa.awake = [];
  const ra = play(sa, { type: 'walk', hero: 'R', to: far1 });
  assert.equal(ra.events.some(e => e.type === 'sprung' && e.what === 'ambush'), true);
  assert.equal(ra.state.heroes.R!.curse, FATE.rounds);

  // Blank trap (and clean sheet prevents curse)
  const sb = setDive(newBoard(5, ['R']));
  sb.heroes.R!.at = '3:2';
  sb.open = 3;
  sb.chapter!.opened = 1;
  sb.ward = mkWard({ met: true, opened: 1 });
  sb.archive = mkArchive();
  const far3 = findSpotAtDist('3:2', 2, 3);
  const p3 = pathTo('3:2', far3, undefined, x => ringOf(x) === 3, 1)!;
  sb.snares = { [p3[1]]: 'blank' };
  sb.shut = [];
  sb.trod = [];
  sb.awake = [];
  const rb = play(sb, { type: 'walk', hero: 'R', to: far3 });
  assert.equal(rb.events.some(e => e.type === 'sprung' && e.what === 'blank'), true);
  assert.equal(rb.state.heroes.R!.curse, FATE.rounds);
  sb.heroes.R!.sheet = true;
  assert.equal(play(sb, { type: 'walk', hero: 'R', to: far3 }).state.heroes.R!.curse, undefined);

  // Failed search bet
  let testedSearch = false;
  for (let seed = 1; seed <= 50; seed++) {
    const ss = setDive(newBoard(seed, ['D']));
    ss.heroes.D!.at = '1:2';
    ss.heroes.D!.bets = 1;
    ss.heroes.D!.streak = 0;
    ss.kinds['1:2'] = 'plain';
    ss.awake = [];
    const rs = play(ss, { type: 'search', hero: 'D', bet: true });
    if (rs.events.some(e => e.type === 'enemy' || e.type === 'stirs' || e.type === 'drawn')) {
      assert.equal(rs.state.heroes.D!.curse, FATE.rounds);
      testedSearch = true;
      break;
    }
  }
  assert.equal(testedSearch, true);

  // Failed fight bet
  let testedFight = false;
  for (let seed = 1; seed <= 50; seed++) {
    const sf = setDive(newBoard(seed, ['D']));
    sf.heroes.D!.at = '1:2';
    sf.heroes.D!.bets = 1;
    sf.heroes.D!.streak = 0;
    sf.awake = ['1:2'];
    let rf = play(sf, { type: 'fight', hero: 'D', bet: true });
    if (rf.state.phase === 'fight') rf = play(rf.state, { type: 'takeWounds' });
    if (rf.events.some(e => e.type === 'wound' && e.cause === 'fight')) {
      assert.equal(rf.state.heroes.D!.curse, FATE.rounds);
      testedFight = true;
      break;
    }
  }
  assert.equal(testedFight, true);

  // Bookmark tag
  const sbm = setDive(newBoard(8, ['R']));
  sbm.open = 3;
  sbm.chapter!.opened = 1;
  sbm.ward = mkWard({ met: true, opened: 1 });
  sbm.archive = mkArchive({ lamps: ['3:5'] });
  sbm.heroes.R!.at = '3:5';
  sbm.heroes.R!.gems = 2;
  sbm.awake = ['3:5'];
  sbm.still = { '3:5': { kind: 'bookmark', took: 0 } };
  const rbm = play(sbm, { type: 'endRound' });
  assert.equal(rbm.events.some(e => e.type === 'ribbonTag'), true);
  assert.equal(rbm.state.heroes.R!.curse, FATE.rounds);

  // Empty Ruler strike
  const sru = setDive(newBoard(8, ['R']));
  sru.open = 3;
  sru.chapter!.opened = 1;
  sru.ward = mkWard({ met: true, opened: 1 });
  sru.archive = mkArchive({ lamps: ['3:5'] });
  sru.heroes.R!.at = '3:5';
  sru.heroes.R!.gems = 2;
  sru.heroes.R!.shield = 0;
  sru.awake = ['3:5'];
  sru.still = {};
  sru.who = {};
  const rru = play(sru, { type: 'endRound' });
  assert.equal(rru.events.some(e => e.type === 'strikes' && e.spot === '3:5'), true);
  assert.equal(rru.state.heroes.R!.curse, FATE.rounds);
});

test('bless triggers: lamps, Name Card, Sleeper wake, Keepsake, and helping friends', () => {
  // Ring 1 light
  const s1 = setDive(newBoard(2, ['R']));
  s1.heroes.R!.at = '1:2';
  s1.heroes.R!.gems = 1;
  s1.tasks = [{ id: 'lamp', ring: 1, need: 1, have: 0, at: ['1:2'] }];
  assert.equal(play(s1, { type: 'light', hero: 'R' }).state.heroes.R!.bless, FATE.rounds);

  // Ring 2 kindle
  const s2 = setDive(newBoard(2, ['R']));
  s2.open = 2;
  s2.chapter!.opened = 1;
  s2.ward = mkWard();
  s2.heroes.R!.at = WARD.lamps[0];
  s2.heroes.R!.gems = WARD.lamp;
  assert.equal(play(s2, { type: 'kindle', hero: 'R' }).state.heroes.R!.bless, FATE.rounds);

  // Ring 3 kindle
  const s3 = setDive(newBoard(2, ['R']));
  s3.open = 3;
  s3.chapter!.opened = 1;
  s3.ward = mkWard({ met: true, opened: 1 });
  s3.archive = mkArchive();
  s3.heroes.R!.at = ARCHIVE.lamps[0];
  s3.heroes.R!.gems = ARCHIVE.lamp;
  assert.equal(play(s3, { type: 'kindle', hero: 'R' }).state.heroes.R!.bless, FATE.rounds);

  // Lost Name Card
  const cardId = Object.keys(NAME_CARDS)[0] as CardId;
  const sc = setDive(newBoard(2, ['R']));
  sc.open = 3;
  sc.chapter!.opened = 1;
  sc.ward = mkWard({ met: true, opened: 1 });
  sc.archive = mkArchive({ cards: [] });
  sc.heroes.R!.at = NAME_CARDS[cardId].at;
  assert.equal(play(sc, { type: 'nameCard', hero: 'R' }).state.heroes.R!.bless, FATE.rounds);

  // Sleeper wake
  const sleeperId = Object.keys(SLEEPERS)[0] as SleeperId;
  const sw = setDive(newBoard(2, ['R']));
  sw.open = 2;
  sw.chapter!.opened = 1;
  sw.ward = mkWard({ woken: [], wrong: [] });
  sw.heroes.R!.at = SLEEPERS[sleeperId].at;
  assert.equal(play(sw, { type: 'rouse', hero: 'R', name: sleeperId }).state.heroes.R!.bless, FATE.rounds);

  // Keepsake
  const nameId = Object.keys(KEEPSAKES)[0] as NameId;
  const sk = setDive(newBoard(2, ['R']));
  sk.heroes.R!.at = KEEPSAKES[nameId];
  sk.chapter!.names = [];
  assert.equal(play(sk, { type: 'keepsake', hero: 'R' }).state.heroes.R!.bless, FATE.rounds);

  // Unwrap friend
  const su = setDive(newBoard(4, ['R', 'B']));
  su.heroes.R!.at = '1:2';
  su.heroes.B!.at = '1:2';
  su.heroes.B!.wrapped = true;
  assert.equal(play(su, { type: 'unwrap', hero: 'R', friend: 'B' }).state.heroes.R!.bless, FATE.rounds);

  // Lift
  const sl = setDive(newBoard(4, ['R', 'B']));
  sl.heroes.R!.at = '1:2';
  sl.heroes.B!.at = '1:2';
  sl.heroes.B!.hp = 0;
  assert.equal(play(sl, { type: 'lift', hero: 'R', friend: 'B' }).state.heroes.R!.bless, FATE.rounds);

  // takePain
  const sp = setDive(newBoard(4, ['R', 'B']));
  sp.heroes.R!.at = '1:2';
  sp.heroes.R!.hp = 3;
  sp.heroes.B!.at = '1:2';
  sp.heroes.B!.hp = 6;
  sp.phase = 'pain';
  assert.equal(play(sp, { type: 'takePain', from: 'R', wounds: 1 }).state.heroes.B!.bless, FATE.rounds);

  // sharedBreath
  const sb = setDive(newBoard(4, ['R', 'B']));
  sb.heroes.R!.at = '1:2';
  sb.heroes.B!.at = '1:2';
  sb.awake = ['1:2'];
  sb.phase = 'fight';
  sb.fight = { hero: 'R', target: 'R' };
  assert.equal(play(sb, { type: 'sharedBreath' }).state.heroes.B!.bless, FATE.rounds);
});

test('enemies smell Cursed heroes from 5 places and prioritize them over closer uncursed heroes', () => {
  const s = setDive(newBoard(9, ['R', 'B']));
  s.awake = ['1:2'];
  s.still = {};
  s.heroes.R!.at = findSpotAtDist('1:2', BOARD.hunts + FATE.huntBonus, 1);
  s.heroes.R!.curse = 2;
  s.heroes.B!.at = findSpotAtDist('1:2', 2, 1);

  const h = coming(s).find(x => x.type === 'hunt');
  assert.ok(h && h.type === 'hunt');
  assert.equal(h.hero, 'R');

  // Uncursed hero at 4 places is ignored
  const s2 = setDive(newBoard(9, ['R']));
  s2.awake = ['1:2'];
  s2.still = {};
  s2.heroes.R!.at = findSpotAtDist('1:2', BOARD.hunts + 1, 1);
  assert.equal(coming(s2).some(x => x.type === 'hunt'), false);
});

test('cleanse works co-op (free + bless helper), self in light (free), self in dark (1 gem), and rest clears curse', () => {
  const s = setDive(newBoard(15, ['R', 'B']));
  s.heroes.R!.at = '1:2';
  s.heroes.B!.at = '1:2';
  s.heroes.B!.curse = 2;
  s.heroes.R!.gems = 0;

  assert.equal(legal(s).some(a => a.type === 'cleanse' && a.hero === 'R' && a.target === 'B'), true);
  const res = play(s, { type: 'cleanse', hero: 'R', target: 'B' });
  assert.equal('curse' in res.state.heroes.B!, false);
  assert.equal(res.state.heroes.R!.bless, FATE.rounds);
  assert.equal(res.state.heroes.R!.gems, 0);
  assert.equal(res.state.heroes.R!.actions, 2);
  assert.equal(res.events.some(e => e.type === 'cleansed' && e.cost === 'free'), true);

  // Forgotten friend cannot be cleansed
  const sForg = setDive(newBoard(15, ['R', 'B']));
  sForg.heroes.R!.at = '1:2';
  sForg.heroes.B!.at = '1:2';
  sForg.heroes.B!.curse = 2;
  sForg.heroes.R!.sold = ['B'];
  assert.equal(legal(sForg).some(a => a.type === 'cleanse' && a.hero === 'R' && a.target === 'B'), false);

  // Self cleanse: unlit 0 gems disallowed, 1 gem costs gem, lit free
  const dark0 = setDive(newBoard(16, ['R']));
  dark0.open = 2;
  dark0.sun = 'dimming';
  dark0.chapter!.opened = 1;
  dark0.ward = mkWard();
  dark0.heroes.R!.at = '2:5';
  dark0.heroes.R!.curse = 2;
  dark0.heroes.R!.gems = 0;
  assert.equal(legal(dark0).some(a => a.type === 'cleanse' && a.hero === 'R' && a.target === 'R'), false);

  dark0.heroes.R!.gems = 1;
  const rGem = play(dark0, { type: 'cleanse', hero: 'R', target: 'R' });
  assert.equal('curse' in rGem.state.heroes.R!, false);
  assert.equal(rGem.state.heroes.R!.gems, 0);
  assert.equal(rGem.events.some(e => e.type === 'cleansed' && e.cost === 'gem'), true);

  dark0.ward!.lamps = ['2:5'];
  dark0.heroes.R!.gems = 0;
  const rLit = play(dark0, { type: 'cleanse', hero: 'R', target: 'R' });
  assert.equal('curse' in rLit.state.heroes.R!, false);
  assert.equal(rLit.events.some(e => e.type === 'cleansed' && e.cost === 'free'), true);

  // Rest clears curse
  const sr = setDive(newBoard(16, ['R']));
  sr.heroes.R!.at = '1:2';
  sr.heroes.R!.hp = 4;
  sr.heroes.R!.curse = 2;
  sr.rests = ['1:2'];
  assert.equal('curse' in play(sr, { type: 'rest', hero: 'R' }).state.heroes.R!, false);
});

test('outcome() displays both fate dice and deedOf() formats cleanse', () => {
  const s = setDive(newBoard(20, ['R', 'B']));
  const say = {
    hero: (k: string) => k === 'R' ? 'The Ravener' : 'The Bearer',
    foe: () => 'The Unnamed',
    relic: (r: string) => r,
    ring: (r: number) => `Ring ${r}`,
    look: () => 'Quiet',
  };
  const blessedLine = outcome([{ type: 'roll', why: 'search', value: 5, bonus: 0, need: 4, hero: 'R', fate: 'blessed', other: 2, found: 'glow' }], s, say);
  assert.ok(blessedLine.includes('Blessed: 2 & 5 → 5'), blessedLine);

  const cursedLine = outcome([{ type: 'roll', why: 'fight', value: 2, bonus: 0, need: 5, hero: 'R', fate: 'cursed', other: 6 }], s, say);
  assert.ok(cursedLine.includes('Cursed: 2 & 6 → 2'), cursedLine);

  assert.ok(deedOf({ type: 'cleanse', hero: 'R', target: 'B' }, [], 'Sam', '1:2')?.includes('cleansed the Bearer'));
  assert.ok(deedOf({ type: 'cleanse', hero: 'R', target: 'R' }, [], 'Sam', '1:2')?.includes('broke their curse'));
});
