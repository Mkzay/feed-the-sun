/** Ring 2's people: who still sleeps there, who is up at night, tonight's small jobs, and what the darkness made of the ones who worked there. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, CHAPTER, WARD, asleep, bossOf, carriesTo, coming, endanger, foeAt, hero, kindTo, legal, marks, matronAt, nameKnown, newBoard, personAt, play, roams, rumours, stride, taskDone, wakesAt, type BState, type Foe, type PersonId, type Task, PEOPLE } from '../src/engine/board.ts';
import { inRing, ringOf, steps } from '../src/engine/board-map.ts';
import { BELLS, CARTS, CURTAINS, FLOWERS, NURSES, ROLLERS, SLEEPERS, SLEEPER_IDS, YARD, guesses } from '../src/engine/ward.ts';
import { FOES } from '../src/content/text.ts';
import { PERSON } from '../src/content/finds.ts';
import { SLEEPER } from '../src/content/ward.ts';
import { QUEUE } from '../src/content/queue.ts';
import type { HeroId } from '../src/engine/types.ts';
import { wardStart } from './ward-plan.ts';
function out(crew: HeroId[] = ['R'], at: string = WARD.in, f: (s: BState) => void = () => {}): BState { const s = play(wardStart(5, crew), { type: 'setOut' }).state; Object.assign(s, { snares: {}, shut: [], awake: [], still: {}, who: {}, trod: [], scouted: [], tasks: [], sun: 'bright' }); s.ward!.known = s.ward!.route.slice(0, 3); s.ward!.asked = true; if (s.chapter!.finds) s.chapter!.finds.person = null; for (const k of crew) Object.assign(hero(s, k), { at, actions: 4, hp: 5, max: 5, gems: 3 }); f(s); return s; }
const end = (s: BState) => { let x = play(s, { type: 'endRound' }); if (x.state.phase === 'pain') { const y = play(x.state, { type: 'skipPain' }); x = { state: y.state, events: [...x.events, ...y.events] }; } return x; };
const can = (s: BState, t: string) => legal(s).filter(a => a.type === t), rise = (s: BState, at: string, f: Foe) => { s.awake.push(at); if (f === 'roller') (s.who ??= {})[at] = f; if (f === 'nurse') (s.still ??= {})[at] = { kind: f, took: 0 }; };

test('every place in Ring 2 wakes one of its own three enemies, and all three have words', () => {
  const s = out(), kinds = new Set(inRing(2).map(x => wakesAt(s, x.id))); assert.deepEqual([...kinds].sort(), ['bearers', 'nurse', 'roller']); assert.ok(!NURSES.some(x => ROLLERS.includes(x)));
  for (const f of ['bearers', 'nurse', 'roller'] as const) { assert.ok(FOES[f].name && FOES[f].tells.length === 3 && FOES[f].art.length); assert.equal(roams(f), f !== 'nurse'); } assert.equal(wakesAt(s, '1:5') === 'bearers', false);
});
test('what waits in the dark is never a nurse, and the rollers among them stay rollers', () => { for (let g = 1; g < 60; g++) { const s = out(); endanger(s, 2, { trap: 0, ambush: 2, awake: 3, road: 0 }); for (const id of s.awake) { assert.ok(roams(foeAt(s, id))); assert.equal(foeAt(s, id), wakesAt(s, id)); } } });
test('the Procession hits for less, and carries whoever it hits one place farther out', () => {
  const at = '2:7', s = out(['R'], at, s => rise(s, at, 'bearers')), to = carriesTo(s, at)!; assert.ok(to && steps(WARD.in, to) > steps(WARD.in, at)); const told = coming(s).find(x => x.type === 'strike'); assert.ok(told?.type === 'strike' && told.to === to && told.wounds === WARD.bearers);
  const x = end(s); assert.equal(hero(x.state, 'R').at, to); assert.equal(hero(x.state, 'R').hp, 5 - WARD.bearers); assert.deepEqual(x.state.awake, [to], 'it comes along'); assert.equal(foeAt(x.state, to), 'bearers');
  const both = out(['R', 'B'], at, s => rise(s, at, 'bearers')), g = play(both, can(both, 'guard').find(a => 'hero' in a && a.hero === 'R')!).state, y = end(g); assert.equal(hero(y.state, 'R').at, at, 'nobody who stands guard is lifted');
});
test('the Procession goes for whoever is hurt the most, not whoever is nearest', () => { const s = out(['R', 'B'], '2:8', s => { hero(s, 'B').at = '2:7'; hero(s, 'B').hp = 5; }); const from = inRing(2).map(x => x.id).find(id => steps(id, '2:8') === 1 && steps(id, '2:7') === 2)!; assert.ok(from); hero(s, 'B').hp = 2; rise(s, from, 'bearers'); const h = coming(s).find(x => x.type === 'hunt'); assert.ok(h?.type === 'hunt' && h.hero === 'B'); hero(s, 'B').hp = 5; hero(s, 'R').hp = 2; const h2 = coming(s).find(x => x.type === 'hunt'); assert.ok(h2?.type === 'hunt' && h2.hero === 'R'); });
test('the Night Nurse slows only the hurt, never moves and never hits', () => {
  const s = out(['R', 'B'], '2:8', s => rise(s, '2:7', 'nurse')); hero(s, 'B').hp = 3; const slow = coming(s).filter(x => x.type === 'slow'); assert.deepEqual(slow.map(x => x.type === 'slow' && x.hero), ['B']); const x = end(s); assert.deepEqual(x.state.awake, ['2:7']); assert.equal(hero(x.state, 'B').hp, 3); assert.ok(x.events.some(e => e.type === 'slows' && e.hero === 'B')); assert.ok(!x.events.some(e => e.type === 'slows' && e.hero === 'R'));
});
test('the Bandage Roller wraps first, and only hits somebody it has wrapped', () => {
  const at = '2:14', s = out(['R', 'B'], at, s => rise(s, at, 'roller')); hero(s, 'B').at = '2:4'; assert.equal(coming(s).find(x => x.type === 'wrap')?.type, 'wrap'); const x = end(s).state, was = stride(hero(s, 'R')); assert.ok(hero(x, 'R').wrapped); assert.equal(hero(x, 'R').hp, 5); assert.equal(stride(hero(x, 'R')), BOARD.burden); assert.ok(was > BOARD.burden);
  const y = end(x).state; assert.equal(hero(y, 'R').hp, 5 - WARD.roller);
  const self = can(x, 'unwrap'); assert.equal(self.length, 1); const f = play(x, self[0]).state; assert.ok(!hero(f, 'R').wrapped); assert.equal(hero(f, 'R').actions, hero(x, 'R').actions - 1);
  hero(x, 'B').at = at; const by = can(x, 'unwrap').find(a => 'hero' in a && a.hero === 'B')!; const h = play(x, by).state; assert.ok(!hero(h, 'R').wrapped); assert.equal(hero(h, 'B').actions, hero(x, 'B').actions, 'a friend does it for nothing');
});
test('a roller that follows somebody is still a roller', () => { const s = out(['R'], '2:8', s => rise(s, inRing(2).map(x => x.id).find(id => steps(id, '2:8') === 3)!, 'roller')); const x = end(s).state; assert.equal(Object.keys(x.who!).length, 1); assert.equal(foeAt(x, x.awake[0]), 'roller'); });
test('seven sleepers, each with a visitor from the bread queue and a clue that fits one of them', () => {
  assert.equal(SLEEPER_IDS.length, 7); assert.equal(new Set(SLEEPER_IDS.map(x => SLEEPERS[x].at)).size, 7); for (const x of SLEEPER_IDS) { assert.equal(ringOf(SLEEPERS[x].at), 2); assert.ok(QUEUE[x] && SLEEPER[x].bed.includes(SLEEPER[x].name)); assert.ok(!SLEEPER[x].bed.includes(QUEUE[x].name), 'the bed never says the name'); const g = guesses(x); assert.equal(new Set(g).size, 3); assert.ok(g.includes(x)); } assert.ok(!SLEEPER_IDS.some(x => SLEEPERS[x].at === WARD.gate));
});
test('the right name wakes them for good, a wrong one means tomorrow night', () => {
  const s = out(['R'], SLEEPERS.joss.at), all = can(s, 'rouse'); assert.equal(all.length, 3); s.chapter!.names = ['joss']; assert.ok(nameKnown(s, 'joss')); assert.equal(can(s, 'rouse').length, 1); s.chapter!.names = []; const wrong = play(s, all.find(a => a.type === 'rouse' && a.name !== 'joss')!); assert.ok(wrong.events.some(e => e.type === 'sleepsOn')); assert.equal(can(wrong.state, 'rouse').length, 0); assert.ok(asleep(wrong.state).includes('joss'));
  const x = play(s, { type: 'rouse', hero: 'R', name: 'joss' }); assert.deepEqual(x.state.ward!.woken, ['joss']); assert.equal(hero(x.state, 'R').gems, 3 + WARD.wakes.gems); assert.equal(hero(x.state, 'R').actions, 3); assert.equal(can(x.state, 'rouse').length, 0); const n = structuredClone(wrong.state); n.phase = 'dawn'; const m = play(n, { type: 'nextNight' }).state; assert.deepEqual(m.ward!.wrong, []);
});
test('a sleeper who knows a stop tells it, and one who can heal heals everyone there', () => {
  const s = out(['R'], SLEEPERS.edda.at, s => { s.ward!.known = []; }); const x = play(s, { type: 'rouse', hero: 'R', name: 'edda' }); assert.equal(x.state.ward!.known.length, 1); const h = out(['R', 'B'], SLEEPERS.pip.at); hero(h, 'R').hp = 2; hero(h, 'B').hp = 1; const y = play(h, { type: 'rouse', hero: 'R', name: 'pip' }).state; assert.equal(hero(y, 'R').hp, 2 + WARD.wakes.heal); assert.equal(hero(y, 'B').hp, 1 + WARD.wakes.heal);
});
test('Greta asks once, as soon as somebody is at the gate', () => { const s = out(['R'], '1:5'); delete s.ward!.asked; const a = play(s, { type: 'walk', hero: 'R', to: '1:6' }); assert.ok(!a.events.some(e => e.type === 'greta') || hero(a.state, 'R').at === CHAPTER.gate); hero(s, 'R').at = WARD.in; const x = play(s, can(s, 'search')[0]); assert.equal(x.events.filter(e => e.type === 'greta').length, 1); assert.ok(x.state.ward!.asked); });
test('three people are up at night in Ring 2, and each can be asked once a night', () => {
  for (const p of ['ringer', 'laundry', 'driver'] as PersonId[]) { assert.equal(ringOf(PEOPLE[p]), 2); assert.ok(PERSON[p].says && PERSON[p].offer && PERSON[p].after); }
  const met = (p: PersonId, crew: HeroId[] = ['R']) => out(crew, PEOPLE[p], s => { s.chapter!.finds!.person = p; s.chapter!.finds!.done = false; s.ward!.known = []; });
  const r = met('ringer'); assert.equal(personAt(r, PEOPLE.ringer), 'ringer'); assert.deepEqual(rumours(r), ['stop', 'sleeper']); const a = play(r, { type: 'ask', hero: 'R', about: 'stop' }).state; assert.equal(a.ward!.known.length, 1); assert.equal(can(a, 'ask').length, 0); const b = play(r, { type: 'ask', hero: 'R', about: 'sleeper' }).state; assert.equal(b.ward!.told!.length, 1); assert.ok(nameKnown(b, b.ward!.told![0]));
  const l = play(met('laundry'), { type: 'sheet', hero: 'R' }).state; assert.ok(hero(l, 'R').sheet); l.snares = { '2:8': 'jar' }; hero(l, 'R').at = WARD.in; const t = play(l, { type: 'walk', hero: 'R', to: '2:8' }); assert.ok(t.events.some(e => e.type === 'covered')); assert.equal(hero(t.state, 'R').hp, 5); assert.ok(!hero(t.state, 'R').sheet);
  const d = met('driver', ['R', 'B']); hero(d, 'B').hp = 0; hero(d, 'R').back = 'B'; const x = play(d, { type: 'ride', hero: 'R' }).state; assert.equal(hero(x, 'R').at, CHAPTER.gate); assert.equal(hero(x, 'B').at, CHAPTER.gate);
});
test('two small jobs a night, never the same two twice, and none of them opens anything or makes anyone stronger', () => {
  let s = wardStart(9, ['R']); let was: string[] = []; for (let i = 0; i < 8; i++) { const all = s.tasks.filter(t => t.ring === 2); assert.equal(all.length, WARD.jobs); assert.ok(!all.some(t => was.includes(t.id))); was = all.map(t => t.id); s = structuredClone(s); s.phase = 'dawn'; s = play(s, { type: 'nextNight' }).state; }
  const job = (t: Partial<Task> & { id: Task['id']; at: string[] }, at: string) => out(['R'], at, s => { hero(s, 'R').hp = 2; s.tasks = [{ ring: 2, have: 0, need: 1, by: null, ...t } as Task]; });
  let f = play(job({ id: 'flowers', at: [FLOWERS, '2:10'] }, FLOWERS), { type: 'pick', hero: 'R' }).state; hero(f, 'R').at = '2:10'; f = play(f, { type: 'deliver', hero: 'R' }).state; assert.ok(taskDone(f.tasks[0])); assert.equal(hero(f, 'R').gems, 3 + WARD.pays.flowers); assert.equal(f.open, 2);
  let c = play(job({ id: 'cart', at: [CARTS[0], YARD] }, CARTS[0]), { type: 'pick', hero: 'R' }).state; assert.equal(stride(hero(c, 'R')), BOARD.burden); hero(c, 'R').at = YARD; c = play(c, { type: 'deliver', hero: 'R' }).state; assert.ok(!hero(c, 'R').cart && taskDone(c.tasks[0]));
  let d = job({ id: 'doctor', at: [BELLS[0]], all: [...BELLS], need: 3 }, WARD.in); for (const b of BELLS) { hero(d, 'R').actions = 9; if (hero(d, 'R').at === b) hero(d, 'R').at = '2:7'; d = play(d, { type: 'walk', hero: 'R', to: b }).state; } assert.ok(taskDone(d.tasks[0])); assert.equal(hero(d, 'R').hp, 2 + WARD.pays.doctor);
  let a = job({ id: 'air', at: [...CURTAINS], all: [...CURTAINS], need: 3 }, WARD.in); for (const b of [...CURTAINS].reverse()) { hero(a, 'R').actions = 9; if (hero(a, 'R').at !== b) a = play(a, { type: 'walk', hero: 'R', to: b }).state; } assert.ok(taskDone(a.tasks[0])); assert.equal(hero(a, 'R').gems, 3 + WARD.pays.air);
});
test('the Visiting Hour sends for a nurse, and asks who you are here for', () => {
  const start = (landed: number, crew: HeroId[] = ['R']) => out(crew, WARD.gate, s => { s.ward!.met = true; s.ward!.landed = landed; for (const k of crew) hero(s, k).devour = 9; }), m = marks(start(0)), hits = bossOf(start(0)).hits; assert.ok(m.steps > m.asks && m.asks > 0, JSON.stringify(m));
  const n = play(start(hits - m.steps - 1), { type: 'fight', hero: 'R' }); const st = n.events.find(e => e.type === 'bossSteps'); assert.ok(st?.type === 'bossSteps' && foeAt(n.state, st.spot) === 'nurse' && steps(st.spot, WARD.gate) === 1);
  const q = play(start(hits - m.asks - 1), { type: 'fight', hero: 'R' }); const as = q.events.find(e => e.type === 'bossAsks'); assert.ok(as?.type === 'bossAsks' && as.gave.includes('R')); const poor = start(hits - m.asks - 1); hero(poor, 'R').gems = 0; const p = play(poor, { type: 'fight', hero: 'R' }).state; assert.notEqual(hero(p, 'R').at, WARD.gate); assert.equal(ringOf(hero(p, 'R').at), 2);
  const w = start(hits - m.asks - 1); w.ward!.woken = ['hob']; const x = play(w, { type: 'fight', hero: 'R' }); assert.ok(x.events.some(e => e.type === 'bossMet' && e.who === 'hob')); assert.ok(!x.events.some(e => e.type === 'bossAsks')); assert.equal(x.state.ward!.landed, hits - m.asks + 1);
});
test('a game saved before any of this goes on as it was', () => { const s = out(['R'], '2:7', s => { s.awake = ['2:7']; }); delete s.who; const w = s.ward!; delete w.beds; delete w.woken; delete w.wrong; delete w.told; delete w.last; assert.equal(foeAt(s, '2:7'), 'bearers'); assert.doesNotThrow(() => end(s)); assert.equal(newBoard(1, ['R']).ward, undefined); void kindTo; void matronAt; });
