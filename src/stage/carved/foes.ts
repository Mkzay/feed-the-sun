/** The enemies of Ring 1 and the boss as jointed paper figures. They unfold out of the street like a page, breathe, reach out, and fold away again when they are gone. */
import * as THREE from 'three';
import { ink, limb, type Atlas } from './paper.ts';
/** One piece: what it hangs from and where, how far forward it lies, and how it moves. */
export interface FoeLimb { part: string; /** The piece it hangs from, and the name of the pin there. */ on?: string; at: string; z: number; /** Its resting angle. */ turn?: number; /** How far, how fast and how late it swings. */ sway?: [number, number, number]; /** How much it turns when the enemy hits or takes something. */ act?: number; size?: number; flip?: boolean; /** How far it swings with every step, for legs. */ step?: number }
export interface FoeBuild { body: string; /** How tall the body is. A hero is 1.95. */ tall: number; limbs: FoeLimb[]; /** Which way it looks in the painting: 1 is right, -1 is left, 0 if it never turns. */ looks: number; /** How much the cloth moves. */ cloth?: number; /** Its shoulders shake a little, all the time. */ sobs?: number; /** How far it leans forward when it acts. */ lunge?: number; /** Optional colour tint (e.g. Ring 3 violet-slate stand-in). */ tint?: number }
/** One person in the boss's queue: the piece, and where they stand in it. */
export interface Waiter { part: string; x: number; z: number; tall: number; limbs?: FoeLimb[]; /** How much the cloth moves. */ cloth?: number }
const near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k)), back = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
/** What the board needs from anything that stands on it. */
export interface Figure extends THREE.Group { face: number; speed: number; update(dt: number): void }
interface Joint { g: THREE.Group; l: FoeLimb }
/** One body with everything that hangs on it. Its cloth bends, and the limbs swing. */
class Puppet extends THREE.Group {
  private tall: number; private cloth: number; private sobs: number; private joints: Joint[] = []; private rest: Float32Array; private body: THREE.Mesh; private late = Math.random() * 9;
  constructor(a: Atlas, mat: THREE.Material, body: string, tall: number, limbs: FoeLimb[], cloth = 1, sobs = 0) {
    super(); this.tall = tall; this.cloth = cloth; this.sobs = sobs; const P = a.parts, K = tall / P[body].h, foot = P[body].at.foot ?? P[body].at.seat, by: Record<string, { g: THREE.Object3D; pin: [number, number] }> = { [body]: { g: this, pin: foot } };
    this.body = limb(P[body], a, mat, K, foot, [6, 12]); this.rest = Float32Array.from(this.body.geometry.attributes.position.array); this.add(this.body);
    for (const l of limbs) { const from = by[l.on ?? body], at = P[l.on ?? body].at[l.at], g = new THREE.Group(), m = limb(P[l.part], a, mat, K); g.position.set((at[0] - from.pin[0]) * K, (from.pin[1] - at[1]) * K, l.z); if (l.flip) m.scale.x = -1; if (l.size) g.scale.setScalar(l.size); g.add(m); from.g.add(g); by[l.part] = { g, pin: P[l.part].at.pin }; this.joints.push({ g, l }); }
  }
  /** `go` is how fast it moves, `act` how far it reaches out. */
  pose(t: number, go: number, act: number) {
    t += this.late; const p = this.body.geometry.attributes.position, r = this.rest, sob = this.sobs * Math.max(0, Math.sin(t * .7)) * Math.sin(t * 9) * .012;
    for (let i = 0; i < p.count; i++) { const x = r[i * 3], y = r[i * 3 + 1], u = Math.min(1, Math.max(0, y / this.tall)), hem = (1 - u) ** 2; p.setXY(i, x + (Math.sin(t * 1.3 - u * 3) * .035 * hem - go * .16 * hem + Math.sin(t * .9) * .012 * u * u) * this.cloth, y + Math.sin(t * 1.5) * .012 * u + sob * u); } p.needsUpdate = true;
    for (const { g, l } of this.joints) { const [amp, speed, late] = l.sway ?? [0, 1, 0]; g.rotation.z = (l.turn ?? 0) + Math.sin(t * speed + late) * amp * (1 + go * .6) + (l.step ? Math.sin(t * 6.5 + late) * l.step * Math.min(1, go) : 0) + (l.act ?? 0) * act; }
  }
}
const paper = (tex: THREE.Texture, glow: { value: number }, tint = 0xffffff) => ink(new THREE.MeshLambertMaterial({ map: tex, color: tint, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, bumpMap: tex, bumpScale: 1 }), glow, .5);
/** An enemy that stands alone. */
export class Foe extends THREE.Group implements Figure {
  /** 1 to stand, 0 to fold away. */ here = 1; face = 1; speed = 0; private risen = 0; private turned = 1; private go = 0; private acts = 0; private t = 0; private glow = { value: .9 }; private hinge = new THREE.Group(); private it: Puppet; private build: FoeBuild;
  constructor(tex: THREE.Texture, a: Atlas, build: FoeBuild) { super(); this.build = build; this.it = new Puppet(a, paper(tex, this.glow, build.tint), build.body, build.tall, build.limbs, build.cloth, build.sobs); this.hinge.add(this.it); this.add(this.hinge); }
  /** It hits, or takes something. */ act() { this.acts = 1; }
  get gone() { return this.here < 1 && this.risen < .03; }
  update(dt: number) {
    this.t += dt; this.risen = near(this.risen, this.here, dt * (this.here ? 3.6 : 5)); this.acts = Math.max(0, this.acts - dt * 1.15); this.go = near(this.go, Math.min(1.4, this.speed), dt * 6); const L = this.build.looks; if (L) this.turned = near(this.turned, this.face * L, dt * 9);
    const act = Math.sin(this.acts * Math.PI), lean = this.go * .075 + act * (this.build.lunge ?? .1); this.hinge.rotation.x = -Math.PI / 2 * (1 - back(Math.min(1, this.risen * 1.03))); this.hinge.visible = this.risen > .02;
    this.it.scale.x = L ? Math.abs(this.turned) < .08 ? .08 * Math.sign(this.turned || 1) : this.turned : 1; this.it.rotation.z = -lean * (L || 0) * Math.sign(this.turned || 1); this.it.position.y = this.go * .05 * (1 + Math.sin(this.t * 7)); this.glow.value = .9 + act * 1.4; this.it.pose(this.t, this.go, act);
  }
}
/** A boss that is a whole group: the Last in Line, or the visitors round Nell's bed. Every few hits send one of them home, the last in the list first, until only the first is left. */
export class Line extends THREE.Group implements Figure {
  here = 1; face = 1; speed = 0; /** How much of the queue is still waiting, from 0 to 1. */ left = 1; private t = 0; private acts = 0; private glow = { value: .9 }; private all: { it: Puppet; g: THREE.Group; w: Waiter; in_: number; risen: number; off: number }[];
  constructor(tex: THREE.Texture, a: Atlas, line: Waiter[]) { super(); const mat = paper(tex, this.glow); this.all = line.map((w, i) => { const g = new THREE.Group(), it = new Puppet(a, mat, w.part, w.tall, w.limbs ?? [], w.cloth ?? .7); g.add(it); g.position.set(w.x, 0, w.z); this.add(g); return { it, g, w, in_: i * .12, risen: 0, off: 0 }; }); }
  act() { this.acts = 1; }
  get gone() { return this.here < 1 && this.all.every(p => p.risen < .03); }
  update(dt: number) {
    this.t += dt; this.acts = Math.max(0, this.acts - dt * 1.15); const act = Math.sin(this.acts * Math.PI), many = this.here ? Math.max(1, Math.ceil(this.left * this.all.length - .001)) : 0; this.glow.value = .9 + act;
    this.all.forEach((p, i) => {
      const stays = i < many && this.t > p.in_; if (stays) { p.risen = near(p.risen, 1, dt * 3.4); p.off = near(p.off, 0, dt * 3); }
      // somebody who goes home turns round, walks away from the others, and folds up in the dark
      else if (this.t > p.in_) { p.off = Math.min(1, p.off + dt * .42); if (p.off > .72) p.risen = near(p.risen, 0, dt * 5); }
      p.g.visible = p.risen > .02; if (!p.g.visible) return; const turn = 1 - 2 * Math.min(1, p.off * 5), go = p.off > .15 && p.off < 1 ? 1 : 0;
      p.g.position.set(p.w.x + Math.max(0, p.off - .15) * 2.3, go * .03 * (1 + Math.sin(this.t * 8 + i)), p.w.z - Math.max(0, p.off - .15) * .6); p.g.scale.x = Math.abs(turn) < .08 ? .08 : turn; p.g.rotation.x = -Math.PI / 2 * (1 - back(Math.min(1, p.risen * 1.03))); p.g.rotation.z = act * (i ? .03 : .07) + Math.sin(this.t * .6 + i * 1.3) * .012; p.it.pose(this.t + i * 1.7, go, act);
    });
  }
}
