/** Rough stand-ins for the buildings that are not painted yet: simple shapes cut from our stone, wood and roof tiles, with a black carved outline. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { card, ink, layStone, type Card } from './paper.ts';
export type Stuff = 'stone' | 'pale' | 'wood' | 'tiles' | 'glass' | 'black' | 'bone' | 'lamp';
const rough = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
/** A small carved pattern, drawn by code so nothing new has to be painted. */
function pattern(base: string, dark: string, light: string, draw: (c: CanvasRenderingContext2D, line: (x1: number, y1: number, x2: number, y2: number, w: number, col: string) => void) => void) {
  const e = document.createElement('canvas'); e.width = e.height = 512; const c = e.getContext('2d')!; c.fillStyle = base; c.fillRect(0, 0, 512, 512); let n = 1;
  const line = (x1: number, y1: number, x2: number, y2: number, w: number, col: string) => { c.fillStyle = col; const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; c.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8, k = w * (.35 + Math.sin(t * Math.PI) * .5 + rough(n++) * .35); c.lineTo(x1 + ux * L * t - uy * k, y1 + uy * L * t + ux * k); } for (let i = 8; i >= 0; i--) { const t = i / 8, k = w * (.35 + Math.sin(t * Math.PI) * .5 + rough(n++) * .35); c.lineTo(x1 + ux * L * t + uy * k, y1 + uy * L * t - ux * k); } c.fill(); };
  draw(c, line); for (let i = 0; i < 90; i++) { const x = rough(i) * 512, y = rough(i + 300) * 512; line(x, y, x + 14 + rough(i + 9) * 30, y + 3, 1.3, i % 3 ? dark : light); }
  const t = new THREE.CanvasTexture(e); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function makeStuff(wall: THREE.Texture) {
  const INK = '#0b0a08', tiles = pattern('#8d3f2f', '#4c1d15', '#b5614a', (_, l) => { for (let y = 0; y < 512; y += 64) { l(0, y + 60, 512, y + 60, 7, INK); for (let x = (y / 64 % 2) * 32; x < 520; x += 64) { l(x, y, x, y + 60, 4, INK); l(x + 18, y + 8, x + 18, y + 40, 2, '#5e281d'); } } });
  const wood = pattern('#7a5638', '#3f2a1a', '#a27a50', (_, l) => { for (let y = 0; y < 512; y += 64) { l(0, y + 62, 512, y + 62, 6, INK); for (let i = 0; i < 5; i++) { const x = rough(y + i) * 400; l(x, y + 12 + i * 9, x + 60 + rough(i + y * 3) * 120, y + 14 + i * 9, 2, '#46301e'); } } });
  const glass = pattern('#8fa39a', '#5d7069', '#dce6dc', (c, l) => { for (let i = 0; i <= 512; i += 128) { l(i, 0, i, 512, 8, INK); l(0, i, 512, i, 8, INK); } c.fillStyle = '#131a18'; c.beginPath(); c.moveTo(150, 20); c.lineTo(230, 60); c.lineTo(190, 110); c.lineTo(140, 80); c.fill(); });
  const bone = pattern('#cdc3a6', '#8d8468', '#efe7cd', () => {}), lit = { value: 1.5 }, own = (m: THREE.MeshLambertMaterialParameters, glow?: { value: number }) => ink(new THREE.MeshLambertMaterial(m), glow, .22);
  return { stone: own({ map: wall, color: new THREE.Color(1.25, 1.25, 1.2) }), pale: own({ map: wall, color: new THREE.Color(2.5, 2.25, 1.85) }), wood: own({ map: wood }), tiles: own({ map: tiles }), glass: own({ map: glass }), black: own({ color: 0x0b0d0c }), bone: own({ map: bone }), lamp: own({ color: 0xffc061 }, lit) } satisfies Record<Stuff, THREE.Material>;
}
export type AllStuff = ReturnType<typeof makeStuff>;
const LINE = ink(new THREE.MeshBasicMaterial({ color: 0x050504, side: THREE.BackSide })), clean = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); return n; };
/** Collects the shapes of one place, then glues them into as few pieces as possible, so a phone can draw them all. */
export class Kit {
  cards: Card[] = []; group = new THREE.Group(); half = 3; private bag = new Map<Stuff, THREE.BufferGeometry[]>(); private lines: THREE.BufferGeometry[] = []; private T: Record<string, THREE.Texture>; private S: AllStuff;
  constructor(T: Record<string, THREE.Texture>, S: AllStuff) { this.T = T; this.S = S; }
  shape(m: Stuff, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0, line = .07) {
    const put = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), n = clean(g); n.computeBoundingBox(); const b = n.boundingBox!, size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
    if (line && m !== 'lamp') { const o = n.clone(); o.translate(-mid.x, -mid.y, -mid.z).scale(1 + line * 2 / size.x, 1 + line * 2 / size.y, 1 + line * 2 / size.z).translate(mid.x, mid.y, mid.z).applyMatrix4(put); this.lines.push(o); }
    layStone(n, m === 'stone' || m === 'pale' ? 5.5 : 2.6, m === 'stone' || m === 'pale' ? 3.5 : 2.6); n.applyMatrix4(put); (this.bag.get(m) ?? this.bag.set(m, []).get(m)!).push(n); this.half = Math.max(this.half, Math.abs(x) + size.x / 2); return this;
  }
  box(m: Stuff, w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rz = 0) { return this.shape(m, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, y, z, ry, rz); }
  cyl(m: Stuff, top: number, bottom: number, h: number, x = 0, y = 0, z = 0, sides = 14, rz = 0) { return this.shape(m, new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), x, y, z, 0, rz); }
  dome(m: Stuff, r: number, x = 0, y = 0, z = 0, squash = 1) { return this.shape(m, new THREE.SphereGeometry(r, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1), x, y, z); }
  /** A roof with two slopes. */
  roof(m: Stuff, w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) { const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); return this.shape(m, new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), x, y, z, ry); }
  home(w: number, h: number, d: number, x = 0, z = 0, walls: Stuff = 'bone', top: Stuff = 'tiles', ry = 0) { this.box(walls, w, h, d, x, 0, z, ry).roof(top, w + .7, h * .62, d + .8, x, h, z, ry); const f = (a: number, y: number, ww: number, hh: number) => this.shape('black', new THREE.BoxGeometry(ww, hh, .12), x + a * Math.cos(ry) + (d / 2) * Math.sin(ry), y, z + (d / 2) * Math.cos(ry) - a * Math.sin(ry), ry, 0, 0, 0); f(0, h * .28, w * .16, h * .56); f(-w * .31, h * .6, w * .14, h * .26); f(w * .31, h * .6, w * .14, h * .26); return this; }
  /** The lower half of a boat. */
  hull(l: number, h: number, w: number, x: number, y: number, z: number, ry: number, rz: number) { return this.shape('wood', new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(l / 2, h, w / 2), x, y + h, z, ry, rz).shape('black', new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2).scale(l / 2 * .95, 1, w / 2 * .9), x, y + h + .02, z, ry, rz, 0, 0); }
  card(n: string, w: number, x = 0, z = 0, o: Parameters<typeof card>[2] & { flip?: boolean } = {}) { const c = card(this.T[n], w, { thick: false, bump: 0, ...o }); if (o.flip) c.scale.x = -1; c.position.set(x, 0, z); this.cards.push(c); this.group.add(c); this.half = Math.max(this.half, Math.abs(x) + w / 2); return this; }
  done() { const solid = new THREE.Group(); for (const [m, list] of this.bag) { const g = new THREE.Mesh(mergeGeometries(list), this.S[m]); g.castShadow = g.receiveShadow = true; solid.add(g); } if (this.lines.length) solid.add(new THREE.Mesh(mergeGeometries(this.lines), LINE)); this.group.add(solid); return { group: this.group, solid, cards: this.cards, half: this.half }; }
}
/** What stands at each of the 27 places. The hero stops just in front. Order follows the game's own list. */
export const BUILD: ((k: Kit) => unknown)[] = [
  k => k.card('well', 3.6),
  k => k.card('house', 4.4, -2.6, 0, { glow: .5 }).card('house', 4.2, 2.6, -1.2, { flip: true }),
  k => k.card('house', 4, -5.2, -2).card('house', 4.2, -1.4, -.4, { flip: true }).card('house', 3.9, 2.6, -2.4).card('house', 3.6, 5.6, 0, { flip: true }),
  k => k.hull(6.6, 1.5, 2.6, 0, .1, 0, .25, .16).box('wood', .22, 5.4, .22, .1, 1.2, 0, 0, .16).box('wood', 2.8, .16, .16, -.7, 4.7, 0, 0, .16),
  k => k.card('house', 4.2, -1.6, -1, { glow: 1.2 }).card('lamp', 1.5, 2.2, .4, { glow: 1.9 }).card('lamp', 1.4, 4.6, -.6, { glow: 0 }),
  k => { for (const s of [-1, 1]) k.box('stone', 1.6, 2.3, 2.6, s * 3.1).box('stone', 2.2, .8, 2.6, s * 1.9, 2.1, 0, 0, s * -.34); k.card('rubble', 2.6, .4, .9); },
  k => k.card('house', 4.6, 0, 0, { glow: .9 }).box('wood', 1.1, 1.1, 1.1, 3.1, 0, .6, .4).box('wood', .8, .8, .8, 3.2, 1.1, .6, .1),
  k => k.home(7.2, 3.6, 4, 0, -1).box('bone', 1.7, 4, 1.7, 0, 4.1, -1).cyl('tiles', .1, 1.6, 2, 0, 8.1, -1, 4).shape('black', new THREE.BoxGeometry(.9, 1.3, .1), 0, 6.9, -.1, 0, 0, 0, 0),
  k => { for (const x of [-3, 0, 3]) for (const z of [-1.6, 1.2]) k.box('wood', .3, 3, .3, x, 0, z); k.roof('wood', 7.6, 1.6, 4.4, 0, 3, -.2).box('wood', 1.2, 1.2, 1.2, -1.6, 0, -.6, .3).box('wood', 1, 1, 1, 1.4, 0, -.8, .1).cyl('wood', .5, .5, 1.2, 2.5, 0, .4, 10); },
  k => { k.box('pale', 3.1, 11, 3.1, 0, 0, -.6, 0, .09).cyl('tiles', .1, 2.7, 2.8, -1, 10.9, -.6, 4, .09); for (const y of [3, 5.8, 8.6]) for (const x of [-.65, .65]) k.shape('black', new THREE.BoxGeometry(.7, 1.5, .12), x - y * .09, y, 1, 0, .09, 0, 0); },
  k => k.card('table', 9, 0, 0, { foot: .05 }),
  k => { k.box('stone', 8, 1.1, .5, 0, 0, -2.6).box('stone', .5, 1.1, 5, -4, 0, 0).box('stone', .5, 1.1, 5, 4, 0, 0).box('stone', 2.6, 1.1, .5, -2.7, 0, 2.4).box('stone', 2.6, 1.1, .5, 2.7, 0, 2.4).card('tree', 5, 1.2, -1.2); for (let i = 0; i < 5; i++) k.cyl('black', .02, .16, .9, -2.8 + i * .7, 0, -1 + i % 2, 5, .2); },
  k => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .3; k.cyl('pale', .42, .7, 2 + rough(i) * 1.7, Math.sin(a) * 3.4, 0, Math.cos(a) * 2.6 - .8, 5, (rough(i + 7) - .5) * .3); } },
  k => { k.cyl('pale', 1.6, 2.5, 6.6, 0, 0, -.6, 12).cyl('tiles', .1, 2, 2, 0, 6.6, -.6, 12).shape('black', new THREE.BoxGeometry(1, 1.9, .3), 0, .95, 1.75, 0, 0, 0, 0); },
  k => { k.cyl('pale', 2.1, 2.5, 8.6, 0, 0, -.8, 14).cyl('stone', 2.5, 2.5, .5, 0, 8.6, -.8, 14).dome('glass', 2.3, 0, 9.1, -.8).cyl('wood', .45, .6, 3.6, .8, 10.2, -.2, 8, -.9); k.shape('black', new THREE.BoxGeometry(1.1, 2, .3), 0, 1, 1.6, 0, 0, 0, 0); for (const y of [4, 6.4]) k.shape('black', new THREE.BoxGeometry(.6, 1.1, .3), -.5, y, 1.35, 0, 0, 0, 0); },
  k => k.cyl('stone', 2.7, 2.9, 4.6, 0, 0, -.8, 14).cyl('stone', 3, 3, .5, 0, 4.6, -.8, 14).shape('black', new THREE.CircleGeometry(2.4, 14).rotateX(-Math.PI / 2), 0, 5.13, -.8, 0, 0, 0, 0).shape('black', new THREE.BoxGeometry(1.2, 2.1, .3), 0, 1.05, 2.05, 0, 0, 0, 0),
  k => k.home(7.4, 4.4, 4.2, 0, -1).box('stone', 1, 3, 1, 2.6, 5.2, -1.6),
  k => { k.cyl('stone', 3.2, 4.2, 1.6, 0, 0, -1, 9).cyl('bone', 1.5, 2.2, 11, 0, 1.6, -1, 14).cyl('wood', 2.2, 2.2, .4, 0, 12.6, -1, 14).cyl('lamp', 1.1, 1.1, 1.7, 0, 13, -1, 10).cyl('tiles', .1, 1.7, 1.5, 0, 14.7, -1, 12); for (const y of [4, 7, 10]) k.shape('black', new THREE.BoxGeometry(.55, 1, .3), 0, y, .95 - y * .05, 0, 0, 0, 0); },
  k => { for (const x of [-3.2, 0, 3.2]) for (const z of [-1.8, 1.2]) k.box('wood', .3, 3, .3, x, 0, z); k.roof('tiles', 8.2, 1.9, 4.6, 0, 3, -.3); for (const x of [-1.7, 1.6]) k.box('wood', 2.3, 1, 1.3, x, 0, -.4); },
  k => k.cyl('stone', 3.4, 3.6, .8, 0, 0, -.4, 14).shape('black', new THREE.CircleGeometry(3, 14).rotateX(-Math.PI / 2), 0, .83, -.4, 0, 0, 0, 0).cyl('pale', .4, .6, 2.6, 0, .8, -.4, 8).cyl('pale', 1.5, .5, .5, 0, 2.6, -.4, 12).cyl('pale', .3, .55, 1.4, 0, 3.1, -.4, 6).cyl('pale', .4, .6, 2.6, 4.4, .4, .8, 7, 1.45),
  k => { k.hull(12, 3, 4.4, 0, .5, 0, -.12, 0); for (let i = -4; i <= 4; i++) { const w = Math.sqrt(1 - (i / 5) ** 2) * 2.1; for (const s of [-1, 1]) k.box('wood', .24, 1.7, .24, i * 1.15 * Math.cos(-.12) + s * w * Math.sin(-.12), 3.3, s * w - i * 1.15 * Math.sin(-.12), -.12); } for (const x of [-3.4, 0, 3.4]) k.box('wood', .25, 2.6, .25, x, 0, 2.2, 0, .18); },
  k => k.box('wood', 2.4, .4, 2.4, 0, 0, -.4).box('wood', .3, 8, .3, -.9, .3, .3, 0, -.07).box('wood', .3, 8, .3, .9, .3, .3, 0, .07).box('wood', .3, 8, .3, -.9, .3, -1.2, 0, -.07).box('wood', .3, 8, .3, .9, .3, -1.2, 0, .07).box('wood', 1.9, 1.3, 1.9, 0, 7.6, -.4).box('wood', .45, 8, .45, 0, 8.4, -.4, 0, .95).box('black', .08, 5, .08, -6.2, 8, -.4).box('wood', 1.5, 1.4, 1.5, -6.2, 6.6, -.4).box('wood', 1.3, 1.3, 1.3, 2.8, 0, .4, .3),
  k => { for (let t = 0; t < 4; t++) for (let i = 0; i < 9; i++) { const a = (-86 + i * 21.500) * Math.PI / 180, r = 2.6 + t * 1.05; k.box(t % 2 ? 'pale' : 'stone', r * .4, .6 + t * .75, 1.05, Math.sin(a) * r, 0, -Math.cos(a) * r + .8, -a); } },
  k => { k.cyl('stone', 3.6, 3.7, 3, 0, 0, -1, 8).cyl('pale', 3.9, 3.9, .4, 0, 3, -1, 8).dome('glass', 3.1, 0, 3.4, -1, .85); for (const x of [-1.6, 1.6]) k.cyl('pale', .3, .34, 2.8, x, 0, 2.7, 8); k.box('stone', 4.4, .6, 1.2, 0, 2.8, 2.6).shape('black', new THREE.BoxGeometry(1.7, 2.2, .3), 0, 1.1, 2.45, 0, 0, 0, 0); },
  k => { k.home(5.6, 5.2, 4.4, -.4, -1).card('house', 3.6, 4.2, -.4, { glow: .5 }); k.shape('bone', new THREE.CylinderGeometry(1.1, 1.1, .2, 16).rotateX(Math.PI / 2), -.4, 4.4, 1.35).shape('black', new THREE.BoxGeometry(.13, .8, .1), -.4, 4.75, 1.5, 0, 0, 0, 0).shape('black', new THREE.BoxGeometry(.6, .13, .1), -.15, 4.4, 1.5, 0, 0, 0, 0); },
  k => k.box('glass', 7.4, 3, 4.2, 0, 0, -1).roof('glass', 7.6, 2, 4.4, 0, 3, -1).box('glass', 2.4, 2.6, 1.6, -1, 0, 1.4).roof('glass', 1.8, 1.1, 2.6, -1, 2.6, 1.4, Math.PI / 2),
  k => k.card('bakery', 10.5, 0, 0, { glow: .5 }),
];
