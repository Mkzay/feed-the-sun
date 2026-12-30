/** The houses and trees of Rings 1 and 2 are placed once and kept in files. This makes sure the files still belong to today's map. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack, packWard } from '../tools/art-prep/ring-land.ts';
const kept = (n: string) => JSON.parse(readFileSync(new URL(`../src/stage/carved/art/${n}.json`, import.meta.url), 'utf8'));
test('the kept places match the map. If not, run: node tools/art-prep/ring-land.ts', () => { assert.deepEqual(kept('ring-land'), pack()); });
test('the kept places of Ring 2 match its map, too', () => { assert.deepEqual(kept('ward-land'), packWard()); });
