import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE_LAMPS_LIT, ARCHIVE_LENGTH, ARCHIVE_LINES, ARCHIVE_SHOTS } from '../src/content/ending-3.ts';
import { CARD_IDS } from '../src/engine/archive.ts';
import { ARCHIVE_BOSS, NAME_CARD } from '../src/content/archive.ts';
import { FOES } from '../src/content/text.ts';

test('Ring 3 ending film metadata matches specification', () => {
  assert.ok(ARCHIVE_LENGTH >= 50 && ARCHIVE_LENGTH <= 60, `Expected 50–60s, got ${ARCHIVE_LENGTH}`);
  assert.equal(ARCHIVE_LINES.length, 4);
  for (const line of ARCHIVE_LINES) {
    assert.ok(line.at >= 0 && line.at + line.long <= ARCHIVE_LENGTH);
    assert.ok(line.text.length > 0);
  }
  assert.ok(ARCHIVE_LINES.some(l => l.text.includes('Bryn')));

  assert.equal(ARCHIVE_LAMPS_LIT.length, CARD_IDS.length);
  assert.equal(ARCHIVE_LAMPS_LIT.length, 8);
  for (let i = 1; i < ARCHIVE_LAMPS_LIT.length; i++) {
    assert.ok(ARCHIVE_LAMPS_LIT[i] > ARCHIVE_LAMPS_LIT[i - 1], 'Lamp timestamps must be strictly increasing');
  }
  const lampStart = ARCHIVE_SHOTS.lamps;
  const lampEnd = ARCHIVE_SHOTS.card;
  for (const t of ARCHIVE_LAMPS_LIT) {
    assert.ok(t >= lampStart && t < lampEnd, `Lamp timestamp ${t} outside lamps shot [${lampStart}, ${lampEnd})`);
  }

  for (const id of CARD_IDS) {
    assert.ok(NAME_CARD[id].name.length > 0);
  }
});

test('Ring 3 monster and boss art keys are wired cleanly', () => {
  assert.deepEqual(FOES.ruler.art, ['archive-ruler']);
  assert.deepEqual(FOES.bookmark.art, ['archive-bookmark']);
  assert.deepEqual(FOES.redacted.art, ['archive-redacted']);
  assert.equal(ARCHIVE_BOSS.art, 'archive-boss');
});
