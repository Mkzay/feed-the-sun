/** The stone used for the walls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ink, layStone } from './paper.ts';
import { breath } from './host.ts';
export function makeStuff(wall: THREE.Texture) {
  const own = (r: number, g: number, b: number) => ink(new THREE.MeshLambertMaterial({ map: wall, color: new THREE.Color(r, g, b) }), undefined, .22);
  return { stone: own(1.25, 1.25, 1.2), pale: own(2.5, 2.25, 1.85), black: ink(new THREE.MeshLambertMaterial({ color: 0x0b0d0c }), undefined, .22) };
}
/** A piece of wall that can sink out of the way when it stands between you and the street. */
export interface Sinker { it: THREE.Object3D; x: number; z: number; half: number; tall: number; hide: number; from: number }
/** Builds round stone walls with towers and a gate at the front, in pieces. */
export function makeWalls(scene: THREE.Scene, stone: THREE.Material, sinkers: Sinker[]) {
  const block = (list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, ry: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); layStone(g, 6, 3.8); g.translate(0, y + h / 2, 0).rotateY(ry).translate(x, 0, z); list.push(g); };
  const wallRing = async (o: { x: number; z: number; r: number }, tall: number, gate: number, parts: number, from: number, to: number, deep: number) => {
    for (let i = 0; i < parts; i++) { if (i % 8 === 7) await breath(); const a = from + (to - from) * i / parts, b = from + (to - from) * (i + 1) / parts, m = (a + b) / 2, list: THREE.BufferGeometry[] = [], steps = Math.max(2, Math.round((b - a) * o.r / 5));
      for (let j = 0; j < steps; j++) { const u = a + (b - a) * (j + .5) / steps, x = o.x + Math.sin(u) * o.r, z = o.z + Math.cos(u) * o.r, w = (b - a) * o.r / steps + .35; if (Math.abs(Math.atan2(Math.sin(u), Math.cos(u))) * o.r < gate + 1.5) continue; block(list, w, tall, deep, x, 0, z, u); for (let q = -1; q <= 1; q++) block(list, w / 5, .85, .6, x + Math.cos(u) * q * w / 3 + Math.sin(u) * (deep / 2 - .3), tall, z - Math.sin(u) * q * w / 3 + Math.cos(u) * (deep / 2 - .3), u); }
      { const x = o.x + Math.sin(a) * o.r, z = o.z + Math.cos(a) * o.r; if (Math.abs(a) * o.r > gate + 6) { block(list, 4, tall + 2.2, 4, x, 0, z, a); block(list, 4.6, .6, 4.6, x, tall + 2.2, z, a); for (const p of [-1.7, 0, 1.7]) for (const q of [-1.9, 1.9]) block(list, 1, .9, .7, x + Math.cos(a) * p + Math.sin(a) * q, tall + 2.8, z - Math.sin(a) * p + Math.cos(a) * q, a); } }
      if (!list.length) continue; const g = new THREE.Mesh(mergeGeometries(list), stone); g.castShadow = g.receiveShadow = true; scene.add(g); sinkers.push({ it: g, x: o.x + Math.sin(m) * o.r, z: o.z + Math.cos(m) * o.r, half: (b - a) * o.r / 2 + 2, tall: tall + 5, hide: 0, from: .1 + Math.abs(m) * .12 }); }
    const list: THREE.BufferGeometry[] = [], z = o.z + o.r; for (const s of [-1, 1]) { block(list, 4.6, tall + 3.4, 4.6, s * (gate + 2.3), 0, z, 0); block(list, 5.2, .7, 5.2, s * (gate + 2.3), tall + 3.4, z, 0); for (const p of [-2, 0, 2]) for (const q of [-2.2, 2.2]) block(list, 1.1, 1, .8, s * (gate + 2.3) + p, tall + 4.1, z + q, 0); } block(list, gate * 2 + .4, 1.9, 2.8, 0, tall - .7, z, 0); for (const p of [-2, 0, 2]) block(list, .9, .8, .6, p, tall + 1.2, z + 1.1, 0); for (const s of [-1, 1]) block(list, 1.2, 1.4, 2.6, s * (gate - .4), tall - 1.6, z, 0);
    const g = new THREE.Mesh(mergeGeometries(list), stone); g.castShadow = g.receiveShadow = true; scene.add(g); sinkers.push({ it: g, x: 0, z, half: gate + 5, tall: tall + 6, hide: 0, from: 0 }); return g; };
  return { block, wallRing };
}
