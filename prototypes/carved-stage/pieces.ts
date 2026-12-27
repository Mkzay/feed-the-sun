/** The painted building at each of the 27 places, and the stone used for the walls. */
import * as THREE from 'three';
import { ink } from './paper.ts';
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
