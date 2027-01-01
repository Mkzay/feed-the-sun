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
  // Ring 2. The Procession: seven legs' worth of walking under one cloak, and a stretcher that is always held up
  'ward-bearers': { body: 'cloak', tall: 1.36, looks: 1, cloth: .6, lunge: .1, limbs: [
    { part: 'legB', at: 'l', z: -.03, sway: [.02, 1, 2], step: .42 }, { part: 'legD', at: 'n', z: -.028, sway: [.02, 1, 0], step: -.42 }, { part: 'legA', at: 'k', z: -.016, sway: [.02, .9, 1], step: .45 }, { part: 'legC', at: 'm', z: -.014, sway: [.02, .9, 3], step: -.45 },
    { part: 'armD', at: 'd', z: -.02, sway: [.03, 1.1, 1], act: .2 }, { part: 'litter', at: 'load', z: .012, sway: [.022, 1.1, 0], act: -.12 }, { part: 'armA', at: 'a', z: .02, sway: [.03, 1.1, 0], act: -.25 }, { part: 'armB', at: 'b', z: .024, sway: [.03, 1.1, .4], act: -.3 }, { part: 'armC', at: 'c', z: .028, sway: [.03, 1.1, .8], act: -.35 }] },
  // The Night Nurse: she never leaves her post. One hand is always on her lips
  'ward-nurse': { body: 'dress', tall: 1.92, looks: 0, cloth: .4, lunge: 0, limbs: [
    { part: 'hangL', at: 'left3', z: -.03, turn: -.1, sway: [.05, .8, 0], act: -.3 }, { part: 'hangR', at: 'right3', z: -.028, turn: .1, sway: [.05, .8, 1], act: .3 }, { part: 'spoon', at: 'left2', z: -.016, sway: [.04, .9, 2], act: -.35 }, { part: 'lamp', at: 'right2', z: -.014, sway: [.05, .7, .5], act: .3 },
    { part: 'towel', at: 'left', z: .016, sway: [.02, .9, 1.5], act: .1 }, { part: 'cap', at: 'neck', z: .03, sway: [.05, .6, 0], act: .16 }, { part: 'hush', at: 'right', z: .05, turn: -.62, size: .84, sway: [.02, .8, 0], act: .3 }] },
  // The Bandage Roller: nobody is inside, and the loose ends never hang still
  'ward-roller': { body: 'trunk', tall: 1.24, looks: -1, cloth: .5, lunge: .2, limbs: [
    { part: 'endA', at: 'back', z: -.03, turn: .12, sway: [.16, 1.7, 0], act: .3 }, { part: 'endB', at: 'low', z: -.028, turn: -.1, sway: [.18, 1.5, 2], act: .4 }, { part: 'grab', at: 'far', z: -.02, sway: [.07, 1, 0], act: .45, turn: .2 }, { part: 'roll', on: 'grab', at: 'palm', z: .012, sway: [.1, 1.2, 1] },
    { part: 'legR', at: 'hipR', z: .012, size: .8, sway: [.015, .9, 0], step: .42 }, { part: 'legL', at: 'hipL', z: .016, size: .8, sway: [.015, .9, 3], step: .42 }, { part: 'face', at: 'neck', z: .024, turn: .5, sway: [.08, .8, .4], act: .15 }, { part: 'give', at: 'arm', z: .034, turn: .1, sway: [.08, 1.1, 1.5], act: -.4 }] },
  // Real approved Ring 3 monsters (cut from ring-3-enemies-look.png; untinted true art with subtle cloth sway & lunge).
  'archive-ruler': { body: 'body', tall: 2.22, looks: 1, cloth: 1.05, lunge: .18, limbs: [] },
  ruler: { body: 'body', tall: 2.22, looks: 1, cloth: 1.05, lunge: .18, limbs: [] },
  'enemy-3': { body: 'body', tall: 2.22, looks: 1, cloth: 1.05, lunge: .18, limbs: [] },
  'archive-bookmark': { body: 'body', tall: 1.48, looks: -1, cloth: .75, sobs: 1.6, lunge: 0, limbs: [] },
  bookmark: { body: 'body', tall: 1.48, looks: -1, cloth: .75, sobs: 1.6, lunge: 0, limbs: [] },
  'archive-redacted': { body: 'body', tall: 2.15, looks: 0, cloth: 1.35, lunge: .16, limbs: [] },
  redacted: { body: 'body', tall: 2.15, looks: 0, cloth: 1.35, lunge: .16, limbs: [] },
  'archive-boss': { body: 'body', tall: 2.85, looks: 0, cloth: .45, sobs: .9, lunge: .12, limbs: [] },
};
const basket: FoeLimb = { part: 'arms', at: 'arm', z: .03, sway: [.025, 1, 0], act: -.16 };
/** The Last in Line, from the first to the last. The one at the back is always the first to go home. */
export const QUEUE: Waiter[] = ([['first', 1.98, [basket]], ['second', 1.9], ['boy', 1.32], ['young', 1.92], ['girl', 1.28], ['old', 1.94], ['hood', 1.72], ['bent', 1.56], ['thin', 2.02]] as [string, number, FoeLimb[]?][]).map(([part, tall, limbs], i) => ({ part, tall, limbs, x: -.8 + i * .37, z: .55 - (i % 2 ? .62 : 0) - i * .05 }));
/** An arm of a visitor, far too long, over the bed. The first ones reach right, the others left. */
const over = (part: string, at: string, z: number, turn: number, late: number, size = 1.15): FoeLimb => ({ part, at, z, turn, size, sway: [.05, .8, late], act: turn < 0 ? -.3 : .3 });
/** The Visiting Hour, from the bed itself to the visitors at its ends. They go home from the outside in, and the bed stays. */
const VISIT: Waiter[] = [
  { part: 'bed', tall: 1.02, x: 0, z: .42, cloth: 0 },
  { part: 'hood', tall: 2.3, x: 0, z: -.3, limbs: [over('reachR', 'left', .74, -.7, 0), over('reachL', 'right', .75, .7, 2)] },
  { part: 'bonnet', tall: 1.98, x: -.78, z: -.16, limbs: [over('watch', 'arm', .64, -.35, 1)] },
  { part: 'scarf', tall: 1.98, x: .78, z: -.16, limbs: [over('reachL2', 'arm', .66, .4, 3)] },
  { part: 'brim', tall: 2.02, x: -1.4, z: .06, limbs: [over('flowers', 'arm', .5, -.3, 2.5)] },
  { part: 'felt', tall: 2.08, x: 1.42, z: .06, limbs: [over('reachL3', 'arm', .52, .35, 4)] },
];
/** The bosses that are a whole group of people. */
export const LINES: Record<string, Waiter[]> = { 'boss-1': QUEUE, 'ward-boss': VISIT };
