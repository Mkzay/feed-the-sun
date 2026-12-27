/** The Hollow Guest: an empty suit in a chair that unfolds like a page, holds out its hand, and folds away again. */
import * as THREE from 'three';
import { ink, limb, type Atlas } from './paper.ts';
const K = 1.62 / 565, back = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2, near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k));
export class Guest extends THREE.Group {
  sit = 0; reach = 0; flash = 0; bow = 0; private now = 0; private out = 0; private t = 0; private hinge = new THREE.Group(); private arm: THREE.Mesh; private suit: THREE.Mesh; readonly plate: THREE.Mesh; private rest: Float32Array; private glow = { value: 1 };
  constructor(tex: THREE.Texture, a: Atlas) {
    super(); const m = ink(new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide }), this.glow, .4), P = a.parts, s = P.suit.at;
    this.suit = limb(P.suit, a, m, K, s.seat, [6, 10]); this.arm = limb(P.arm, a, m, K); this.plate = limb(P.plate, a, m, K * .55); this.rest = Float32Array.from(this.suit.geometry.attributes.position.array);
    this.arm.position.set((s.near[0] - s.seat[0]) * K, (s.seat[1] - s.near[1]) * K, .03); this.plate.position.set(-.78, .93, .05); this.plate.visible = false; this.hinge.add(this.suit, this.arm, this.plate); this.add(this.hinge); this.visible = false;
  }
  update(dt: number) {
    this.t += dt; const t = this.t; this.now = near(this.now, this.sit, dt * 3.4); this.out = near(this.out, this.reach, dt * 4); this.flash = near(this.flash, 0, dt * 2.4); this.bow = near(this.bow, 0, dt * 5); this.visible = this.now > .02; if (!this.visible) return;
    this.hinge.rotation.x = -Math.PI / 2 * (1 - back(Math.min(1, this.now * 1.03))); this.arm.rotation.z = -.12 + this.out * .34 + Math.sin(t * 1.3) * .025; this.glow.value = .9 + this.flash * 1.5;
    const p = this.suit.geometry.attributes.position, r = this.rest; for (let i = 0; i < p.count; i++) { const x = r[i * 3], y = r[i * 3 + 1], u = Math.max(0, y - .55); p.setXY(i, x + u * u * (this.bow * .5 - this.out * .1 + Math.sin(t * 1.3) * .012), y + u * Math.sin(t * 1.3) * .012); } p.needsUpdate = true;
  }
}
