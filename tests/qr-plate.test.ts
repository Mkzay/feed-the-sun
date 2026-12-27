import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrPlate } from '../src/ui/qr-plate.ts';
import { encodeQr } from '../src/online/qr.ts';

test('the carved code keeps the quiet edge a camera needs, and hides very little behind the sun', () => {
  const url = 'https://godmarket.pages.dev/?join=K7M4P', n = encodeQr(url).length, svg = qrPlate(url);
  assert.match(svg, /^<svg .*<\/svg>$/s);
  const [, W] = svg.match(/viewBox="0 0 ([\d.]+) /)!.map(Number); assert.ok(W >= n + 8, 'four blocks of quiet on each side');
  let hidden = 0; const mid = Math.floor(n / 2); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (Math.hypot(r - mid, c - mid) < 2.9) hidden++;
  assert.ok(hidden / (n * n) < .05, `the sun covers ${hidden} blocks`);
  assert.equal(qrPlate(url), svg, 'the same picture every time');
});
