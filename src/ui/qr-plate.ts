import { encodeQr } from '../online/qr.ts';
/** The code friends scan, cut like the rest of the game: rough blocks, a sun in the middle, and a carved gate around it. Any camera still reads it, because the sun covers far less than the code can lose. */
const INK = '#0d0c0a', BONE = '#f2ead7';
/** The same small wobble every time for the same block, like a knife that slips a little. */
const slip = (a: number, b: number) => (((Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1 + 1) % 1 - .5) * .11;
const poly = (pts: [number, number][]) => 'M' + pts.map(p => p.map(n => n.toFixed(2)).join(' ')).join('L') + 'z';
const chip = (x: number, y: number, w: number, d: number, c: number): [number, number][] => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + d - c], [x + w - c, y + d], [x + c, y + d], [x, y + d - c], [x, y + c]];
const ray = (x: number, y: number, r1: number, r2: number, turn: number, w: number): [number, number][] => [[x + Math.cos(turn - w) * r1, y + Math.sin(turn - w) * r1], [x + Math.cos(turn) * r2, y + Math.sin(turn) * r2], [x + Math.cos(turn + w) * r1, y + Math.sin(turn + w) * r1]];
const lantern = (x: number, y: number) => `<path d="M${x} ${y - 5.4}v2.2" stroke="#8d8570" stroke-width=".35"/><path d="${poly([[x - 1.1, y - 2.2], [x, y - 3.4], [x + 1.1, y - 2.2]])}" fill="#d9cba6"/><path d="${poly([[x - 1.2, y - 2], [x + 1.2, y - 2], [x + 1.5, y + 1.6], [x - 1.5, y + 1.6]])}" fill="#ffb95a"/><path d="M${x - .45} ${y - 2}l-.15 3.6M${x + .45} ${y - 2}l.15 3.6" stroke="#2a1a0c" stroke-width=".28"/><path d="${poly([[x - 1.8, y + 1.6], [x + 1.8, y + 1.6], [x + 1.4, y + 2.4], [x - 1.4, y + 2.4]])}" fill="#d9cba6"/>`;
export function qrPlate(text: string): string {
  const m = encodeQr(text), n = m.length, quiet = 4, wall = 2.6, side = 4.2, top = 9, x0 = side + wall + quiet, y0 = top + wall + quiet, plate = n + quiet * 2, W = plate + (wall + side) * 2, H = top + plate + wall * 2 + 1, mid = Math.floor(n / 2);
  const corner = (r: number, c: number) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7), sun = (r: number, c: number) => Math.hypot(r - mid, c - mid) < 2.9;
  let blocks = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!m[r][c] || corner(r, c) || sun(r, c)) continue; let e = c; while (e + 1 < n && m[r][e + 1] && !corner(r, e + 1) && !sun(r, e + 1)) e++; const x = x0 + c, y = y0 + r, w = e - c + 1, j = (k: number) => slip(r * 31 + c, k); blocks += poly([[x + j(1) * .6, y + j(2)], [x + w + j(3) * .6, y + j(4)], [x + w + j(5) * .6, y + 1 + j(6)], [x + j(7) * .6, y + 1 + j(8)]]); c = e; }
  /* three gates in the corners: a wall with cut edges, and a stone inside */
  const gates = [[0, 0], [0, n - 7], [n - 7, 0]].map(([r, c]) => poly(chip(x0 + c, y0 + r, 7, 7, .4)) + poly(chip(x0 + c + 1, y0 + r + 1, 5, 5, .2)) + poly(chip(x0 + c + 2, y0 + r + 2, 3, 3, .3))).join('');
  const cx = x0 + n / 2, cy = y0 + n / 2, up = top + .3, rays = Array.from({ length: 12 }, (_, i) => poly(ray(cx, cy, 1.55, 2.65, i * Math.PI / 6, .2))).join('');
  const dawn = Array.from({ length: 15 }, (_, i) => poly(ray(cx, up, 5, i % 2 ? 7.1 : 8.7, Math.PI + (i + .5) * Math.PI / 15, .07))).join('');
  /* knife marks round the frame */
  const notch: string[] = []; const a = side + .7, b = top + .7, w = plate + wall * 2 - 1.4, step = 1.55; for (let t = 1.4; t < w - 1; t += step) { const d = .75 + slip(t * 9, 4) * 2; for (const [x, y, dx, dy] of [[a + t, b, .5, d], [a + t, b + w, .5, -d], [a, b + t, d, .5], [a + w, b + t, -d, .5]]) notch.push(Math.abs(dx) < Math.abs(dy) ? poly([[x - .3, y], [x + .3, y], [x + dx * .2, y + dy]]) : poly([[x, y - .3], [x, y + .3], [x + dx, y + dy * .2]])); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${dawn}" fill="#e8a24c"/><circle cx="${cx}" cy="${up}" r="4.3" fill="#ffcf7d"/><circle cx="${cx}" cy="${up}" r="3.3" fill="none" stroke="#a45a1c" stroke-width=".3" stroke-dasharray="1.2 .5"/>`
    + `<path d="${poly(chip(side, top, plate + wall * 2, plate + wall * 2, 1.5))}" fill="#241a12"/><path d="${notch.join('')}" fill="#c9a56a"/><path d="${poly(chip(side + wall - .45, top + wall - .45, plate + .9, plate + .9, .9))}" fill="#c9a56a"/><path d="${poly(chip(side + wall, top + wall, plate, plate, .7))}" fill="${BONE}"/>`
    + `<path d="${blocks}" fill="${INK}"/><path d="${gates}" fill="${INK}" fill-rule="evenodd"/><path d="${rays}" fill="#a8481a"/><circle cx="${cx}" cy="${cy}" r="1.25" fill="#a8481a"/>${lantern(side - 2, top + 9)}${lantern(W - side + 2, top + 9)}</svg>`;
}
