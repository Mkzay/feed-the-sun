/** The houses and trees of Ring 1 are placed once and kept in a file. This makes sure the file still belongs to today's map. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack } from '../tools/art-prep/ring-land.ts';
test('the kept places match the map. If not, run: node tools/art-prep/ring-land.ts', () => { assert.deepEqual(JSON.parse(readFileSync(new URL('../src/stage/carved/art/ring-land.json', import.meta.url), 'utf8')), pack()); });
