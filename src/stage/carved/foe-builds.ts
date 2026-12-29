/** How the pieces of each enemy go together. The names are the ones of their paintings. */
import type { FoeBuild, FoeLimb, Waiter } from './foes.ts';
/** The Unnamed: a cape over two arms, and a head that never quite looks at you. The hand in front reaches out. */
const unnamed = (n: 'a' | 'b' | 'c', tall: number, left: number, right: number): FoeBuild => ({ body: `${n}Body`, tall, looks: 1, cloth: 1.25, lunge: .16, limbs: [
  { part: `${n}Left`, at: 'left', z: .012, sway: [.07, 1.1, 0], act: left }, { part: `${n}Right`, at: 'right', z: .016, sway: [.09, .9, 1.4], act: right },
  { part: `${n}Cape`, at: 'neck', z: .03 }, { part: `${n}Head`, at: 'neck', z: .045, sway: [.05, .7, .6], act: -.12 }] });
/** The Turned Away: always with their backs to us, their shoulders shaking. */
const turned = (n: 'a' | 'b' | 'c', tall: number, sway: number, z: number): FoeBuild => ({ body: `${n}Body`, tall, looks: 0, cloth: .55, sobs: 1.6, lunge: 0, limbs: [
  { part: `${n}Left`, at: 'left', z: -.014, sway: [sway, 1.2, 0], act: -.16 }, { part: `${n}Right`, at: 'right', z, sway: [sway, 1.1, 2], act: .16 }, { part: `${n}Head`, at: 'neck', z: -.01, sway: [.045, .8, .5], act: .1 }] });
export const FOES: Record<string, FoeBuild> = {
  'turned-1': turned('a', 1.72, .035, .014), 'turned-2': turned('b', 1.6, .03, -.014), 'turned-3': turned('c', 1.72, .035, .014),
  'enemy-1': unnamed('a', 1.52, .5, .75), 'enemy-1b': unnamed('b', 1.68, .45, .7), 'enemy-1c': unnamed('c', 1.66, -.4, .9),
  // the Hollow Guest never gets up: it sits, and only its hand moves
  'guest-1': { body: 'suit', tall: 1.72, looks: -1, cloth: .22, lunge: .1, limbs: [{ part: 'arm', at: 'near', z: .03, sway: [.05, .8, 0], act: -.42 }, { part: 'plate', on: 'arm', at: 'palm', z: .012, sway: [.04, .8, .5] }] },
  'guest-2': { body: 'dBody', tall: 1.78, looks: 1, cloth: .2, lunge: .08, limbs: [{ part: 'dRight', at: 'right', z: .014, sway: [.04, .9, 1], act: .5 }, { part: 'dLeft', at: 'left', z: .02, sway: [.02, .8, 0], act: .08 }, { part: 'dShawl', at: 'collar', z: .03 }, { part: 'bowl', on: 'dLeft', at: 'palm', z: .03 }] },
  'guest-3': { body: 'eBody', tall: 1.78, looks: -1, cloth: .2, lunge: .08, limbs: [{ part: 'eFork', at: 'elbow', z: -.014, sway: [.05, .9, 1], act: .4 }, { part: 'eHand', at: 'right', z: .02, sway: [.03, .8, 0], act: -.3 }, { part: 'plate', on: 'eHand', at: 'palm', z: .012, sway: [.03, .8, .5] }] },
};
const basket: FoeLimb = { part: 'arms', at: 'arm', z: .03, sway: [.025, 1, 0], act: -.16 };
/** The Last in Line, from the first to the last. The one at the back is always the first to go home. */
export const QUEUE: Waiter[] = ([['first', 1.98, [basket]], ['second', 1.9], ['boy', 1.32], ['young', 1.92], ['girl', 1.28], ['old', 1.94], ['hood', 1.72], ['bent', 1.56], ['thin', 2.02]] as [string, number, FoeLimb[]?][]).map(([part, tall, limbs], i) => ({ part, tall, limbs, x: -.8 + i * .37, z: .55 - (i % 2 ? .62 : 0) - i * .05 }));
