/** The gods as huge jointed paper puppets, seen from the front. They rise out of the paving before their own temple, breathe, and lean down to look at whoever has come. */
import * as THREE from 'three';
import { ink, limb, type Atlas } from './paper.ts';
/** One piece: what it hangs from and where, how far forward it lies, and how it moves while the god waits. */
export interface Limb {
  part: string; /** The piece it hangs from, and the name of the pin there. */ on?: string; at?: string; z: number; /** Its resting angle. */ turn?: number;
  /** How far, how fast and how late it swings. */ sway?: [number, number, number]; /** How much it turns to the visitor. */ look?: number; /** How much it lifts when the god takes a price. */ take?: number;
  /** Turned over, for a left hand made from a right one. */ flip?: boolean; /** Bends like cloth instead of staying stiff: how far its loose end moves. */ soft?: number; /** Goes round and round, this many turns a minute. */ spin?: number; /** Floats up and down, this far in metres. */ float?: number; size?: number;
}
export interface GodBuild { /** How tall the body is, in metres. */ tall: number; limbs: Limb[]; /** How far the whole god bends towards the visitor. */ bow?: number; /** Hangs in the air, this far off the ground. */ hover?: number; still?: boolean }
interface Joint { g: THREE.Group; l: Limb; zero: THREE.Vector3; cloth?: { m: THREE.Mesh; was: Float32Array; tall: number } }
const near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k)), ease = (t: number) => t * t * (3 - 2 * t);
export class God extends THREE.Group {
  /** 1 to call the god up, 0 to send them away. */ here = 0; /** 1 if they are in tonight. */ awake = 1; /** Which side the visitor stands on, from -1 to 1. */ side = 0; risen = 0; private woke = 1; private turned = 0; private took = 0; private t = Math.random() * 9; private joints: Joint[] = []; private glow = { value: 1 }; private paint: THREE.MeshLambertMaterial; private rest: Float32Array; private body: THREE.Mesh; readonly high: number; private build: GodBuild;
  constructor(tex: THREE.Texture, a: Atlas, build: GodBuild) {
    super(); this.build = build; const P = a.parts, K = build.tall / P.body.h, mat = this.paint = ink(new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide }), this.glow, .55), by: Record<string, THREE.Group> = {};
    this.high = build.tall; const root = new THREE.Group(), foot: [number, number] = P.body.at.foot; this.body = limb(P.body, a, mat, K, foot, [8, 14]); this.body.castShadow = false; this.rest = Float32Array.from(this.body.geometry.attributes.position.array); root.add(this.body); by.body = root; this.add(root);
    for (const [i, l] of build.limbs.entries()) {
      const from = P[l.on ?? 'body'], pin: [number, number] = (l.on ?? 'body') === 'body' ? foot : from.at.pin, at = from.at[l.at ?? 'neck'], g = new THREE.Group(), m = limb(P[l.part], a, mat, K, undefined, l.soft ? [4, 14] : [1, 1]); m.castShadow = false; g.position.set((at[0] - pin[0]) * K, (pin[1] - at[1]) * K, l.z); if (l.flip) m.scale.x = -1; if (l.size) g.scale.setScalar(l.size); g.add(m); by[l.on ?? 'body'].add(g); by[l.part] ??= g; by[l.part + i] = g;
      this.joints.push({ g, l, zero: g.position.clone(), cloth: l.soft ? { m, was: Float32Array.from(m.geometry.attributes.position.array), tall: P[l.part].h * K } : undefined });
    }
    this.visible = false;
  }
  /** The god takes what was offered. */
  take() { this.took = 1; }
  update(dt: number) {
    this.t += dt; const t = this.t, w = this.woke = near(this.woke, this.awake, dt * 2), still = this.build.still ? 0 : 1; this.risen = near(this.risen, this.here, dt * (this.here ? 2.1 : 4.5)); this.visible = this.risen > .012; if (!this.visible) return; this.turned = near(this.turned, this.here * this.side, dt * 1.1); this.took = near(this.took, 0, dt * 1.1);
    const k = ease(Math.min(1, this.risen * 1.02)), breath = Math.sin(t * .95) * still * (.35 + .65 * w), take = Math.sin(Math.min(1, this.took) * Math.PI); this.children[0].position.y = -this.high * 1.35 * (1 - k) + (this.build.hover ?? 0) * k * (1 + .35 * Math.sin(t * .8)); this.children[0].rotation.z = (-this.turned * .045 * (this.build.bow ?? 1) + Math.sin(t * .31) * .008) * still; this.children[0].rotation.x = .05 * w * still + take * .05;
    this.glow.value = .25 + .75 * w * (.9 + .1 * Math.sin(t * 2.3)) + take * 1.2; this.paint.color.setScalar(.5 + .5 * w);
    // the chest fills, and the hem drags a little behind
    const p = this.body.geometry.attributes.position, r = this.rest, H = this.high; if (still) { for (let i = 0; i < p.count; i++) { const x = r[i * 3], y = r[i * 3 + 1], u = y / H, chest = Math.exp(-(((u - .72) / .22) ** 2)); p.setXY(i, x * (1 + breath * .014 * chest) + Math.sin(t * .8 - u * 3) * .05 * (1 - u) ** 2, y + breath * .07 * Math.max(0, u - .3)); } p.needsUpdate = true; }
    for (const { g, l, zero, cloth } of this.joints) {
      const [amp, speed, late] = l.sway ?? [0, 1, 0], s = Math.sin(t * speed + late) * amp * still * (.4 + .6 * w); g.rotation.z = (l.turn ?? 0) + s - (l.look ?? 0) * this.turned * w + (l.take ?? 0) * take + (l.spin ? t * l.spin * .10472 * still : 0);
      g.position.set(zero.x + (l.look ?? 0) * this.turned * w * .5, zero.y + ((l.on ?? 'body') === 'body' ? breath * .06 : 0) + (l.float ? Math.sin(t * .7 + late) * l.float * still : 0), zero.z);
      if (cloth && still) { const q = cloth.m.geometry.attributes.position, o = cloth.was; for (let i = 0; i < q.count; i++) { const x = o[i * 3], y = o[i * 3 + 1], d = Math.max(0, -y / cloth.tall); q.setX(i, x + Math.sin(t * 1.1 - d * 4 + late) * l.soft! * d * d); } q.needsUpdate = true; }
    }
  }
}
/** How each god is put together. The names are the pieces cut by `tools/art-prep/carved_stage.py gods`. */
export const GODS: Record<string, GodBuild> = {
  vessa: { tall: 12, limbs: [
    { part: 'halo', at: 'neck', z: -.5, sway: [.035, .5, 0], look: -.1, take: .3 }, { part: 'tongue', at: 'mouth', z: .3, soft: .5, sway: [.02, .6, 1] },
    { part: 'armA', at: 'inLeft', z: .5, sway: [.09, .7, 0], look: .1, take: -.5 }, { part: 'armD', at: 'inRight', z: .5, sway: [.09, .75, 2], look: .1, take: .5 }, { part: 'armB', at: 'lowLeft', z: .6, sway: [.07, .9, 4], look: .16, take: -.25 }, { part: 'armC', at: 'lowRight', z: .6, sway: [.07, .85, 1], look: .16, take: .25 },
    { part: 'sleeveLeft', at: 'left', z: .75, sway: [.05, .6, 1], take: -.25 }, { part: 'sleeveRight', at: 'right', z: .75, sway: [.05, .6, 3], take: .25 }, { part: 'head', at: 'neck', z: .9, sway: [.03, .4, 0], look: .16 },
  ] },
  ansel: { tall: 12.4, bow: 1.5, limbs: [
    { part: 'halo', at: 'neck', z: -.6, sway: [.05, .35, 0], look: -.08, take: .2 }, { part: 'bag', at: 'belt', z: .3, sway: [.05, 1.1, 0] }, { part: 'cradle', at: 'fold', z: .45, sway: [.045, .95, 2], look: .04 },
    { part: 'sleeveLeft', at: 'left', z: .6, sway: [.04, .7, 1], take: -.25 }, { part: 'open', on: 'sleeveLeft', at: 'elbow', z: .06, flip: true, sway: [.06, .8, 2], take: -.35 },
    { part: 'sleeveRight', at: 'right', z: .6, sway: [.04, .65, 3], take: .15 }, { part: 'match', on: 'sleeveRight', at: 'elbow', z: .06, sway: [.05, .9, 0], look: .1, take: .3 }, { part: 'head', at: 'neck', z: .9, sway: [.035, .45, 0], look: .14, take: -.06 },
  ] },
  ilien: { tall: 10, bow: .6, limbs: [
    { part: 'throne', at: 'seat', z: -.8, size: 1.22 }, { part: 'maskA', at: 'm1', z: -.4, float: .3, sway: [.09, .5, 0], look: .1 }, { part: 'maskB', at: 'm2', z: -.35, float: .35, sway: [.09, .45, 2], look: .1 }, { part: 'maskC', at: 'm3', z: 1, float: .25, sway: [.09, .55, 4], look: .1 },
    { part: 'pageA', at: 'p1', z: 1, float: .4, sway: [.22, .6, 1], take: 1 }, { part: 'pageB', at: 'p2', z: -.4, float: .4, sway: [.2, .5, 3], take: -1 }, { part: 'pageC', at: 'p3', z: .9, float: .45, sway: [.22, .65, 5], take: 1 },
    { part: 'sleeveLeft', at: 'left', z: .6, soft: .16, sway: [.05, .55, 1], take: -.4 }, { part: 'sleeveRight', at: 'right', z: .6, soft: .16, sway: [.05, .5, 3], take: .4 }, { part: 'head', at: 'neck', z: .5, float: .14, sway: [.05, .4, 0], look: .3 },
  ] },
  bram: { tall: 11.5, bow: .7, limbs: [
    { part: 'halo', at: 'halo', z: -.8, size: 1.5, sway: [.03, .4, 0], look: -.06, take: .15 }, { part: 'cloak', at: 'cloak', z: -.4, size: 1.38, sway: [.008, .95, 0] }, { part: 'door', at: 'door', z: .7 }, { part: 'lamp', at: 'lamp', z: .75, size: 1.2 },
    { part: 'armLeft', at: 'left', z: .3, turn: .78, sway: [.025, .7, 0], take: -.12 }, { part: 'handLeft', on: 'armLeft', at: 'elbow', z: .6, turn: -1.14, sway: [.04, .7, 1], look: .05, take: .3 },
    { part: 'armRight', at: 'right', z: .3, turn: -.2, sway: [.02, .6, 2], take: .1 }, { part: 'handRight', on: 'armRight', at: 'elbow', z: .6, turn: .12, sway: [.045, .8, 3], take: -.3 },
    { part: 'mantle', at: 'cloak', z: .55, size: 1.38, sway: [.008, .95, 0] }, { part: 'head', at: 'neck', z: 1.2, size: 1.12, sway: [.03, .5, 0], look: .13, take: .05 },
  ] },
  maren: { tall: 12.2, bow: .5, limbs: [
    { part: 'halo', at: 'halo', z: -.8, size: 1.1, spin: .5 }, { part: 'head', at: 'neck', z: -.2, sway: [.02, .4, 0], look: .1 },
    { part: 'maskLeft', on: 'head', at: 'openLeft', z: .35, size: .86, sway: [.025, .5, 0], take: .4 }, { part: 'maskRight', on: 'head', at: 'openRight', z: .35, size: .86, sway: [-.025, .5, 0], take: -.4 },
    { part: 'sleeveLeft', at: 'left', z: .4, sway: [.03, .6, 0], take: -.35 }, { part: 'chain', on: 'sleeveLeft', at: 'hand', z: -.06, sway: [.12, 1.5, 0] }, { part: 'sleeveRight', at: 'right', z: .4, sway: [.03, .55, 2], take: .35 },
  ] },
  tamsin: { tall: 12.5, bow: 1.8, hover: .9, limbs: [
    { part: 'halo', at: 'halo', z: -.9, size: 1.05, spin: 1.6, sway: [.1, .4, 0] }, { part: 'wingBig', at: 'wing', z: -.5, turn: -.62, size: 1.08, sway: [.09, 1, 0], take: -.35 }, { part: 'wingLow', at: 'low', z: -.4, turn: -.12, sway: [.08, 1, .6], take: -.25 },
    { part: 'ropeB', at: 'waist', z: -.3, sway: [.07, .7, 1] }, { part: 'ropeA', at: 'hem', z: -.35, sway: [.06, .6, 3] }, { part: 'armDie', at: 'right', z: -.1, sway: [.05, .8, 0], take: .3 }, { part: 'anchor', at: 'anchor', z: .3, float: .35, sway: [.13, .6, 2] },
    { part: 'armKnife', at: 'left', z: .5, sway: [.05, .7, 2], take: .3 }, { part: 'head', at: 'neck', z: .7, sway: [.04, .5, 0], look: .1 },
  ] },
  oswin: { tall: 11.4, bow: .6, limbs: [
    { part: 'halo', at: 'halo', z: -.9, size: 1.1, spin: .35 }, { part: 'beam', at: 'beam', z: -.4, size: 1.32, sway: [.035, .55, 0], take: .16 }, { part: 'panLeft', on: 'beam', at: 'hookLeft', z: .1, sway: [-.06, .55, .25], take: -.16 }, { part: 'panRight', on: 'beam', at: 'hookRight', z: .1, sway: [-.06, .55, .25], take: -.16 },
    { part: 'armPen', at: 'left', z: .6, turn: .14, sway: [.035, 1.1, 0], take: .2 }, { part: 'armPaper', at: 'right', z: .5, turn: .3, sway: [.03, .6, 2], take: -.12 }, { part: 'head', at: 'neck', z: .8, size: 1.05, sway: [.03, .4, 0], look: .13, take: .05 },
  ] },
  // Nora and Simeon are gone. Nothing here moves, and nothing looks at anybody.
  nora: { tall: 9.4, still: true, limbs: [{ part: 'clock', at: 'clock', z: -.7, size: 1.3, turn: .06 }, { part: 'watch', at: 'cuff', z: .3, size: .42 }] },
  simeon: { tall: 9.2, still: true, limbs: [
    { part: 'arch', at: 'arch', z: -.8, size: 1.55 }, { part: 'stoneA', at: 'stone', z: .4, size: .95 }, { part: 'crown', at: 'crown', z: .5, size: .85, turn: -.07 }, { part: 'stoneB', at: 'by', z: .3, size: .85 }, { part: 'stoneC', at: 'small', z: .7, size: .55 }, { part: 'stoneD', at: 'low', z: .9, size: .55 },
  ] },
};
