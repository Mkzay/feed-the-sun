import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { forgets, legal, play } from '../src/engine/engine.ts';
import { FIRST_HEROES as HEROES } from '../src/engine/rules.ts';
const box: Record<string, string> = {};
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; }, removeItem: (k: string) => { delete box[k]; } };
const { loadSave, writeBest, loadBest } = await import('../src/platform/save.ts');

test('games saved before the three-night update still open, keep their bargains and can be finished', () => {
  const olds = JSON.parse(readFileSync(new URL('./fixtures/old-saves.json', import.meta.url), 'utf8')) as Record<string, any>[]; assert.ok(olds.length > 5);
  for (const old of olds) {
    box['godmarket.save'] = JSON.stringify({ state: old, log: [], spots: {} }); let s = loadSave()!.state; assert.equal(s.mode, 'one');
    for (const k of HEROES) { const was = old.heroes[k], now = s.heroes[k]; assert.equal(now.gift, was.god); assert.equal(now.hp, was.hp); assert.equal(forgets(now)[0] ?? null, was.forgot ?? null); }
    let n = 0; while (s.phase !== 'end') { const a = legal(s).filter(x => x.type !== 'resetChoice'); assert.ok(a.length); const end = a.find(x => x.type === 'finish'); s = play(s, end ?? a[(n * 7) % a.length]).state; assert.ok(++n < 2000); }
  }
});
test('only a better ending replaces the best one', () => { assert.ok(writeBest({ marks: 1, nights: 3 })); assert.ok(!writeBest({ marks: 0, nights: 3 })); assert.ok(writeBest({ marks: 3, nights: 3 })); assert.equal(loadBest()!.marks, 3); });
