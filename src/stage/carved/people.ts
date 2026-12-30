/** The heroes and the enemies on the carved boards: each one a jointed figure that stands, breathes, and walks along the road. One who isn't cut into pieces yet simply has no figure. */
import * as THREE from 'three';
import { texture } from './host.ts';
import type { Atlas } from './paper.ts';
import { ART, foeSheet, SHEET } from './figures.ts';
import { Foe, Line, type Figure } from './foes.ts'; import { FOES, LINES } from './foe-builds.ts';
import { BUILDS, Ravener } from './ravener.ts';
const maps = import.meta.glob('./art/{ravener,bearer,lacuna,prism,warden,gambit,surety,lull,heir}.json', { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>, foeMaps = import.meta.glob('./art/{guest,foes/*}.json', { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>;
/** `x`, `z`: where the figure stands. `rx`, `rz`: the same without the space left for friends, to tell walking from making room. */
export interface Standing { id: string; x: number; z: number; rx: number; rz: number; size: number; chosen: boolean; down: boolean; colour: string; foe?: { key: string; acts: number; face?: 1 | -1; left?: number } }
/** A pale paper edge around the whole figure, always the same few dots wide, so a dark figure shows on any ground. What a house hides is drawn as thin slanted lines, so nobody is ever lost behind a roof. */
const PALE = 0xb9ad8c, INK = 0x0b0703, /** Enemies have a red edge, so you never take one for a friend. */ RED = 0xc2452f, size = { value: new THREE.Vector2(1, 1) };
const EDGE = `uniform vec2 uSize; uniform float uWide; varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); float a = float(gl_InstanceID) * .785398; gl_Position.xy += vec2(cos(a), sin(a)) * uWide * 2. / uSize * gl_Position.w; }`;
const paint = (map: THREE.Texture, colour: { value: THREE.Color }, wide: { value: number }, hidden: boolean) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, depthFunc: hidden ? THREE.GreaterDepth : THREE.LessEqualDepth, uniforms: { map: { value: map }, uColour: colour, uWide: wide, uSize: size }, vertexShader: EDGE,
  fragmentShader: `uniform sampler2D map; uniform vec3 uColour; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < .5) discard;${hidden ? ' if (mod(gl_FragCoord.x + gl_FragCoord.y, 5.) > 2.) discard;' : ''} gl_FragColor = vec4(uColour, 1.); }` });
function edge(hero: Figure, map: THREE.Texture, pale: { value: THREE.Color }, wide: { value: number }, own: { value: THREE.Color }) {
  const rim = paint(map, pale, wide, false), lost = paint(map, own, { value: 0 }, true), limbs: THREE.Mesh[] = []; hero.traverse(o => { if (o instanceof THREE.Mesh) limbs.push(o); });
  for (const l of limbs) { const r = new THREE.InstancedMesh(l.geometry, rim, 8), q = new THREE.Mesh(l.geometry, lost); r.frustumCulled = q.frustumCulled = false; r.renderOrder = 6; q.renderOrder = 6.5; l.renderOrder = 7; l.castShadow = false; l.add(r, q); }
}
/** `bright`: the ground is pale stone in full sun, so the heroes get a dark edge and a darker patch under them. */
export function makePeople(scene: THREE.Scene, gl: THREE.WebGLRenderer, bright = false) {
  interface One { g: THREE.Group; hero: Figure | null; foe: boolean; acts: number; ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; rx: number; rz: number; quick: number; fall: number; size: number; seen: boolean; pale: { value: THREE.Color }; wide: { value: number } }
  const all = new Map<string, One>(), round = new THREE.CircleGeometry(.5, 24).rotateX(-Math.PI / 2), hoop = new THREE.RingGeometry(.52, .66, 32).rotateX(-Math.PI / 2);
  const make = (p: Standing): One => {
    const g = new THREE.Group(), blot = new THREE.Mesh(round, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .5, depthWrite: false })), ring = new THREE.Mesh(hoop, new THREE.MeshBasicMaterial({ color: p.colour, transparent: true, depthWrite: false })); blot.scale.z = ring.scale.z = .55; if (bright) { blot.scale.set(1.75, 1, 1); blot.material.opacity = .62; } blot.position.y = .05; ring.position.y = .07; blot.renderOrder = 4; ring.renderOrder = 5; g.add(blot, ring); scene.add(g);
    const one: One = { g, hero: null, foe: !!p.foe, acts: p.foe?.acts ?? 0, ring, rx: p.rx, rz: p.rz, quick: 0, fall: 0, size: p.size, seen: false, pale: { value: new THREE.Color(PALE) }, wide: { value: 1.5 } }; g.visible = false;
    if (p.foe) { const sheet = SHEET[p.id]; void texture(foeSheet(p.id)).then(t => { const a = (foeMaps[`./art/foes/${sheet}.json`] ?? foeMaps[`./art/${sheet}.json`])[sheet] as Atlas; one.hero = p.id in FOES ? new Foe(t, a, FOES[p.id]) : new Line(t, a, LINES[p.id]); edge(one.hero, t, one.pale, one.wide, { value: new THREE.Color(RED) }); g.add(one.hero); }); return one; }
    void texture(ART[`./art/${p.id}.webp`]).then(t => { one.hero = new Ravener(t, maps[`./art/${p.id}.json`][p.id] as Atlas, BUILDS[p.id]) as Ravener & Figure; edge(one.hero, t, one.pale, one.wide, { value: new THREE.Color(p.colour) }); g.add(one.hero); }); return one;
  };
  return (list: Standing[], lean: number, dt: number) => { const on = gl.domElement, dots = on.width / (on.clientWidth || on.width); size.value.set(on.width, on.height);
    for (const [id, one] of all) if (!list.some(p => (p.foe?.key ?? p.id) === id)) {
      if (!one.foe) { one.g.visible = false; one.seen = false; continue; }
      // an enemy that is gone folds away first, and then its pieces are thrown out
      const f = one.hero as Foe | Line | null; if (f) { f.here = 0; f.speed = 0; f.update(dt); } if (!f || f.gone) { scene.remove(one.g); all.delete(id); one.g.traverse(o => { if (o instanceof THREE.Mesh && o.geometry !== round && o.geometry !== hoop) o.geometry.dispose(); }); }
    }
    for (const p of list) { const key = p.foe?.key ?? p.id; let one = all.get(key); if (!one) all.set(key, one = make(p)); const { g, hero } = one;
      if (!one.seen) { one.rx = p.rx; one.rz = p.rz; one.quick = 0; one.size = p.size; one.seen = true; }
      const dx = p.rx - one.rx, dz = p.rz - one.rz, far = Math.hypot(dx, dz); one.rx = p.rx; one.rz = p.rz; one.size += (p.size - one.size) * (1 - Math.exp(-dt * 9));
      // the legs move at the pace the feet really cover, for a figure of this size, but never break into a run
      const pace = far > 9 || dt < .001 ? 0 : Math.min(2.6, far / dt / one.size); one.quick += (pace - one.quick) * (1 - Math.exp(-dt * (pace > one.quick ? 12 : 7)));
      g.position.set(p.x, 0, p.z); g.scale.setScalar(one.size * (p.chosen ? 1.12 : 1)); one.ring.visible = p.chosen; one.wide.value = (bright ? 2.6 : p.chosen ? 2 : 1.3) * dots; one.pale.value.set(p.foe ? RED : bright ? INK : p.chosen ? 0xfff0c8 : PALE); g.visible = !!hero; if (!hero) continue;
      if (p.foe) { const f = hero as Foe | Line; f.here = 1; if (Math.abs(dx) > .012 * one.size && far <= 9) f.face = Math.sign(dx); else if (p.foe.face) f.face = p.foe.face; if (p.foe.acts !== one.acts) { one.acts = p.foe.acts; f.act(); } if (f instanceof Line) f.left = p.foe.left ?? 1; f.speed = one.quick < .08 ? 0 : one.quick; f.rotation.x = lean; f.update(dt); continue; }
      if (Math.abs(dx) > .012 * one.size && far <= 9) hero.face = Math.sign(dx); one.fall += ((p.down ? 1 : 0) - one.fall) * (1 - Math.exp(-dt * 6)); hero.speed = p.down || one.quick < .08 ? 0 : one.quick; hero.rotation.set(lean, 0, -1.42 * one.fall * hero.face); hero.position.y = .16 * one.fall; hero.update(dt);
    }
  };
}
