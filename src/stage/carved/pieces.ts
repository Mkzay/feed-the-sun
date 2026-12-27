/** The painted building at each of the 27 places, and the stone used for the walls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ink, layStone } from './paper.ts';
/** What stands at each place: the painting, how wide it is in metres, and whether its lamps glow. The hero stops just in front. Order follows the game's own list. */
export const BUILD: { art: string; wide: number; glow?: number; foot?: number }[] = [
  { art: 'well', wide: 3.6 },
  { art: 'gates', wide: 9.6, glow: .3 },
  { art: 'empty', wide: 10.5 },
  { art: 'boat', wide: 8.4 },
  { art: 'lanterns', wide: 8.8, glow: .6 },
  { art: 'bridge', wide: 10 },
  { art: 'toys', wide: 7.8 },
  { art: 'school', wide: 9.6 },
  { art: 'docks', wide: 11.5, foot: .2 },
  { art: 'bell', wide: 5.4 },
  { art: 'table', wide: 9, foot: .05 },
  { art: 'garden', wide: 10 },
  { art: 'stones', wide: 10 },
  { art: 'mill', wide: 8.6 },
  { art: 'stars', wide: 5.4 },
  { art: 'cistern', wide: 8.6 },
  { art: 'print', wide: 8 },
  { art: 'light', wide: 6.8 },
  { art: 'fish', wide: 11 },
  { art: 'fountain', wide: 10.5 },
  { art: 'ship', wide: 12.5 },
  { art: 'crane', wide: 9.6 },
  { art: 'theatre', wide: 11 },
  { art: 'baths', wide: 10 },
  { art: 'clocks', wide: 8.2 },
  { art: 'glass', wide: 11 },
  { art: 'bakery', wide: 10.5, glow: .5 },
];
export function makeStuff(wall: THREE.Texture) {
  const own = (r: number, g: number, b: number) => ink(new THREE.MeshLambertMaterial({ map: wall, color: new THREE.Color(r, g, b) }), undefined, .22);
  return { stone: own(1.25, 1.25, 1.2), pale: own(2.5, 2.25, 1.85), black: ink(new THREE.MeshLambertMaterial({ color: 0x0b0d0c }), undefined, .22) };
}
/** A piece of wall that can sink out of the way when it stands between you and the street. */
export interface Sinker { it: THREE.Object3D; x: number; z: number; half: number; tall: number; hide: number; from: number }
/** Builds round stone walls with towers and a gate at the front, in pieces. */
export function makeWalls(scene: THREE.Scene, stone: THREE.Material, sinkers: Sinker[]) {
  const block = (list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, ry: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); layStone(g, 6, 3.8); g.translate(0, y + h / 2, 0).rotateY(ry).translate(x, 0, z); list.push(g); };
  const wallRing = (o: { x: number; z: number; r: number }, tall: number, gate: number, parts: number, from: number, to: number, deep: number) => {
    for (let i = 0; i < parts; i++) { const a = from + (to - from) * i / parts, b = from + (to - from) * (i + 1) / parts, m = (a + b) / 2, list: THREE.BufferGeometry[] = [], steps = Math.max(2, Math.round((b - a) * o.r / 5));
      for (let j = 0; j < steps; j++) { const u = a + (b - a) * (j + .5) / steps, x = o.x + Math.sin(u) * o.r, z = o.z + Math.cos(u) * o.r, w = (b - a) * o.r / steps + .35; if (Math.abs(Math.atan2(Math.sin(u), Math.cos(u))) * o.r < gate + 1.5) continue; block(list, w, tall, deep, x, 0, z, u); for (let q = -1; q <= 1; q++) block(list, w / 5, .85, .6, x + Math.cos(u) * q * w / 3 + Math.sin(u) * (deep / 2 - .3), tall, z - Math.sin(u) * q * w / 3 + Math.cos(u) * (deep / 2 - .3), u); }
      { const x = o.x + Math.sin(a) * o.r, z = o.z + Math.cos(a) * o.r; if (Math.abs(a) * o.r > gate + 6) { block(list, 4, tall + 2.2, 4, x, 0, z, a); block(list, 4.6, .6, 4.6, x, tall + 2.2, z, a); for (const p of [-1.7, 0, 1.7]) for (const q of [-1.9, 1.9]) block(list, 1, .9, .7, x + Math.cos(a) * p + Math.sin(a) * q, tall + 2.8, z - Math.sin(a) * p + Math.cos(a) * q, a); } }
      if (!list.length) continue; const g = new THREE.Mesh(mergeGeometries(list), stone); g.castShadow = g.receiveShadow = true; scene.add(g); sinkers.push({ it: g, x: o.x + Math.sin(m) * o.r, z: o.z + Math.cos(m) * o.r, half: (b - a) * o.r / 2 + 2, tall: tall + 5, hide: 0, from: .1 + Math.abs(m) * .12 }); }
    const list: THREE.BufferGeometry[] = [], z = o.z + o.r; for (const s of [-1, 1]) { block(list, 4.6, tall + 3.4, 4.6, s * (gate + 2.3), 0, z, 0); block(list, 5.2, .7, 5.2, s * (gate + 2.3), tall + 3.4, z, 0); for (const p of [-2, 0, 2]) for (const q of [-2.2, 2.2]) block(list, 1.1, 1, .8, s * (gate + 2.3) + p, tall + 4.1, z + q, 0); } block(list, gate * 2 + .4, 1.9, 2.8, 0, tall - .7, z, 0); for (const p of [-2, 0, 2]) block(list, .9, .8, .6, p, tall + 1.2, z + 1.1, 0); for (const s of [-1, 1]) block(list, 1.2, 1.4, 2.6, s * (gate - .4), tall - 1.6, z, 0);
    const g = new THREE.Mesh(mergeGeometries(list), stone); g.castShadow = g.receiveShadow = true; scene.add(g); sinkers.push({ it: g, x: 0, z, half: gate + 5, tall: tall + 6, hide: 0, from: 0 }); return g; };
  return { block, wallRing };
}
