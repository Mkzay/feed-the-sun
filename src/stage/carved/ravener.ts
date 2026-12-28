/** A hero as a jointed paper puppet, moved by angles, not by drawn frames, so the feet always touch the ground. */
import * as THREE from 'three';
import { ink, limb, type Atlas } from './paper.ts';
type Joint = 'body' | 'head' | 'armNear' | 'foreNear' | 'armFar' | 'foreFar' | 'thighNear' | 'bootNear' | 'thighFar' | 'bootFar' | 'hook';
export type Pose = Record<Joint, number>;
const TALL = 1.95 / 900; // metres in one dot of the painting
const lean = ([x, y]: [number, number], [u, v]: [number, number]) => -Math.atan2(u - x, v - y); // how far a piece was painted from hanging straight
export const STAND: Pose = { body: 0, head: 0, armNear: -.34, foreNear: .34, armFar: -.1, foreFar: .25, thighNear: -.1, bootNear: -.05, thighFar: .16, bootFar: -.1, hook: -.62 };
/** What sets one hero apart from the next: how they stand, and how large and how loose the thing in their hand is. */
export interface Build { stand?: Partial<Pose>; held?: number; loose?: boolean }
export const BUILDS: Record<string, Build> = { bearer: { stand: { armNear: .5, foreNear: .75, hook: 0, armFar: -.05, foreFar: .15 }, held: .44, loose: true }, lacuna: { stand: { armNear: .42, foreNear: .8, hook: 0, armFar: .15, foreFar: .7 }, held: .5, loose: true }, prism: { stand: { armNear: .1, foreNear: .45, hook: 0, armFar: .1, foreFar: .5 }, held: .62, loose: true }, warden: { stand: { armNear: .05, foreNear: .3, hook: 0, armFar: -.05, foreFar: .3 }, held: .6, loose: true }, gambit: { stand: { armNear: .5, foreNear: .8, hook: 0, armFar: -.15, foreFar: .35 }, held: .5, loose: true }, surety: { stand: { armNear: .3, foreNear: .95, hook: 0, armFar: -.1, foreFar: .3 }, held: 1.1, loose: true }, lull: { stand: { armNear: .5, foreNear: .75, hook: 0, armFar: .1, foreFar: .6 }, held: .52, loose: true }, heir: { stand: { armNear: .1, foreNear: 1.9, hook: -2.3, armFar: -.15, foreFar: .3 }, held: .8, loose: true } };
export class Ravener extends THREE.Group {
  glow = { value: .9 }; speed = 0; face = 1; private turned = 1; private step = 0; private now: Pose; private stand: Pose; private loose: boolean; private held: Partial<Pose> | null = null; private stiff = 14; private t = 0;
  private root = new THREE.Group(); private j = {} as Record<Joint, THREE.Group>; private zero = {} as Record<Joint, number>; private cloak: THREE.Mesh; private cloth: Float32Array; private wind = 0; readonly gem = new THREE.Object3D(); readonly tip = new THREE.Object3D(); readonly palm = new THREE.Object3D(); private leg: Record<'Near' | 'Far', [number, number]>;
  constructor(tex: THREE.Texture, a: Atlas, build: Build = {}) {
    super(); this.loose = !!build.loose; this.stand = { ...STAND, ...build.stand }; this.now = { ...this.stand }; const mat = ink(new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, bumpMap: tex, bumpScale: 1 }), this.glow, .5), P = a.parts, body = P.body, hips: [number, number] = [(body.at.hipNear[0] + body.at.hipFar[0]) / 2, body.at.hipNear[1] - 26];
    const put = (name: Joint, part: string, parent: THREE.Object3D, from: [number, number], at: [number, number], z: number, pin = P[part].at.pin) => { const g = new THREE.Group(), m = limb(P[part], a, mat, TALL, pin); g.position.set((at[0] - from[0]) * TALL, (from[1] - at[1]) * TALL, z); g.add(m); parent.add(g); this.j[name] = g; this.zero[name] = 0; return g; };
    this.add(this.root); const b = put('body', 'body', this.root, [0, 0], [0, 0], 0, hips);
    // the cloak bends, so it is a net of small squares; it was painted trailing the other way, so it is turned over
    this.cloak = limb(P.cloak, a, mat, TALL * 1.42, P.cloak.at.pin, [6, 10]); this.cloak.scale.x = -1; this.cloak.position.set((body.at.cloak[0] + 78 - hips[0]) * TALL, (hips[1] - body.at.cloak[1] + 8) * TALL, -.05); this.cloth = Float32Array.from(this.cloak.geometry.attributes.position.array); b.add(this.cloak);
    const far = put('armFar', 'armFar', b, hips, body.at.far, -.03), farEnd = put('foreFar', 'foreFar', far, P.armFar.at.pin, P.armFar.at.end, .006); this.zero.armFar = lean(P.armFar.at.pin, P.armFar.at.end); this.zero.foreFar = lean(P.foreFar.at.pin, P.foreFar.at.end) - this.zero.armFar; this.palm.position.y = -.34; farEnd.add(this.palm);
    for (const [s, z] of [['Far', -.024], ['Near', -.012]] as const) { const hip = put(`thigh${s}`, 'thigh' + s, this.root, hips, body.at['hip' + s], z), T = P['thigh' + s].at, B = P['boot' + s].at; put(`boot${s}`, 'boot' + s, hip, T.pin, T.end, .004); this.zero[`thigh${s}`] = lean(T.pin, T.end); this.zero[`boot${s}`] = lean(B.pin, B.end) - this.zero[`thigh${s}`]; }
    const len = (p: string) => Math.hypot(P[p].at.end[0] - P[p].at.pin[0], P[p].at.end[1] - P[p].at.pin[1]) * TALL; this.leg = { Near: [len('thighNear'), len('bootNear')], Far: [len('thighFar'), len('bootFar')] };
    const h = P.head.at; put('head', 'head', b, hips, [body.at.neck[0] + h.pin[0] - h.on[0], body.at.neck[1] + h.pin[1] - h.on[1]], .012);
    const near = put('armNear', 'armNear', b, hips, body.at.near, .02), fore = put('foreNear', 'foreNear', near, P.armNear.at.pin, P.armNear.at.end, .012); this.zero.armNear = lean(P.armNear.at.pin, P.armNear.at.end); this.zero.foreNear = lean(P.foreNear.at.pin, P.foreNear.at.end) - this.zero.armNear;
    const hook = put('hook', 'hook', fore, P.foreNear.at.pin, P.foreNear.at.end, -.006), k = P.hook.at; this.tip.position.set((k.tip[0] - k.pin[0]) * TALL, (k.pin[1] - k.tip[1]) * TALL, 0); hook.add(this.tip); hook.scale.setScalar(build.held ?? 1);
    this.gem.position.set((body.at.gem[0] - hips[0]) * TALL, (hips[1] - body.at.gem[1]) * TALL, .1); b.add(this.gem);
  }
  /** Holds a pose until it is let go. Joints that are not named keep to the usual one. The hook's angle is measured from the ground, not from the hand. */
  hold(p: Partial<Pose> | null, stiff = 14) { this.held = p; this.stiff = stiff; }
  shock(joint: Joint, by: number) { this.now[joint] += by; }
  update(dt: number) {
    this.t += dt; const t = this.t, v = Math.min(1, this.speed / 2.3), run = Math.max(0, Math.min(1, (this.speed - 2.4) / 2)); this.step += this.speed * dt / (1.62 + run * .9) * Math.PI * 2; const s = Math.sin(this.step), c = Math.cos(this.step), A = .5 + run * .22, to: Pose = { ...this.stand, ...this.held }, carry = this.loose;
    if (v > .02) { const w = (a: number, b: number) => a + (b - a) * v;
      to.thighNear = w(to.thighNear, A * s + .06); to.thighFar = w(to.thighFar, -A * s + .06); to.bootNear = w(to.bootNear, -.12 - (.85 + run * .5) * Math.max(0, c) ** 1.4); to.bootFar = w(to.bootFar, -.12 - (.85 + run * .5) * Math.max(0, -c) ** 1.4);
      to.armFar = w(to.armFar, (.42 + run * .4) * s); to.foreFar = w(to.foreFar, .4 + run * .8 + .18 * s); if (carry) { to.armNear = w(to.armNear, this.stand.armNear - .08 * s); to.foreNear = w(to.foreNear, this.stand.foreNear + run * .3); } else { to.armNear = w(to.armNear, -.3 - .16 * s); to.foreNear = w(to.foreNear, .5 + run * .5); } to.body = w(to.body, -.07 - run * .16 + .015 * c); to.head = w(to.head, .05 + run * .1); to.hook = w(to.hook, carry ? this.stand.hook - .12 - run * .2 + (this.stand.hook ? .05 : .16) * Math.sin(this.step * 2 - .8) : -.8 - run * .3 + .05 * s); }
    else { const breath = Math.sin(t * 1.7); to.body += breath * .012; to.head += breath * -.018 + Math.sin(t * .43) * .03; to.armNear += breath * .02; to.armFar -= breath * .025; if (carry) to.hook += Math.sin(t * 1.3) * .05; }
    const k = 1 - Math.exp(-dt * (v > .02 ? 22 : this.stiff)); for (const n of Object.keys(to) as Joint[]) this.now[n] += (to[n] - this.now[n]) * k;
    const N = this.now, J = this.j, Z = this.zero; J.body.rotation.z = N.body; for (const n of ['head', 'armNear', 'foreNear', 'armFar', 'foreFar', 'thighNear', 'bootNear', 'thighFar', 'bootFar'] as const) J[n].rotation.z = Z[n] + N[n]; J.hook.rotation.z = N.hook - (N.body + Z.armNear + N.armNear + Z.foreNear + N.foreNear);
    // the lower foot decides how high he stands
    const drop = (s: 'Near' | 'Far') => { const [a, b] = this.leg[s], h = N[`thigh${s}`]; return a * Math.cos(h) + b * Math.cos(h + N[`boot${s}`]) + Math.max(0, Math.sin(h + N[`boot${s}`])) * .06; }; this.root.position.y = Math.max(drop('Near'), drop('Far')) + 26 * TALL + .012;
    this.turned += (this.face - this.turned) * (1 - Math.exp(-dt * 13)); this.scale.x = Math.abs(this.turned) < .06 ? .06 * this.face : this.turned;
    this.wind += (this.speed * .16 - this.wind) * (1 - Math.exp(-dt * 4)); const p = this.cloak.geometry.attributes.position, o = this.cloth, tall = .92;
    for (let i = 0; i < p.count; i++) { const x = o[i * 3], y = o[i * 3 + 1], d = Math.max(0, -y / tall), f = d * d; p.setX(i, x + f * (this.wind * .8 + .05) + Math.sin(t * (2.1 + this.speed) - d * 4.2 + x * 3) * .035 * f * (1 + this.speed * .7)); p.setY(i, y + f * this.wind * .5 * Math.abs(x + .1) + Math.sin(t * 2.6 - d * 3 + x * 5) * .012 * f); } p.needsUpdate = true;
  }
}
