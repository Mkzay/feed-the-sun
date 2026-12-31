/** Joins the two carved boards to the game's stage: it says where things are, moves the camera, and draws the board into one picture. */
import * as THREE from 'three';
import { metres } from '../../content/world.ts';
import type { Deep, Look, World } from '../stage.ts';
import { clamp, layOut, makeBoard, OUTSIDE, type XZ } from './board-world.ts';
import { WARD_TWO, ARCHIVE_THREE } from './plans.ts'; import * as ward from './ward-plan.ts'; import * as archive from './archive-plan.ts';
import { makeMarket } from './market-world.ts';
import type { Standing } from './people.ts'; import { inPieces } from './figures.ts';
import { breath, paintings, type Host } from './host.ts';
/** The camera's opening angle, as a share of the distance. */
const V = 2 * Math.tan(Math.PI / 12);
/** How far the light of Ring 2 still reaches, from the wall outside to the open gate. It rests on each river. */
const EDGES: [number, number][] = [[0, ward.OUTSIDE], [.42, 143], [.585, 117], [.685, 110], [.79, 83], [.89, 77], [1.25, 34]];
export const wardDark = (t: number) => { let i = 1; while (i < EDGES.length - 1 && EDGES[i][0] < t) i++; const [a, b] = [EDGES[i - 1], EDGES[i]]; return a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0])); };
/** How far the light of Ring 3 reaches, pausing at each flat Book-Cart Way. */
const ARCHIVE_EDGES: [number, number][] = [[0, archive.OUTSIDE], [.42, 152], [.585, 126], [.685, 118], [.79, 90], [.89, 82], [1.25, 36]];
export const archiveDark = (t: number) => { let i = 1; while (i < ARCHIVE_EDGES.length - 1 && ARCHIVE_EDGES[i][0] < t) i++; const [a, b] = [ARCHIVE_EDGES[i - 1], ARCHIVE_EDGES[i]]; return a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0])); };
/** What the stage needs from either board. */
interface Board {
  size: { w: number; h: number; left: number }; view: { x: number; z: number; zoom: number; up?: number }; to: { x: number; z: number; zoom: number; up?: number };
  state: { lamps: { x: number; z: number; s: number }[]; people: Standing[] }; distAt(z: number): number; resize(w: number, h: number, under: number, left?: number): void; update(dt: number): void; reopen(from?: number): void; still(b: boolean): void;
  onScreen(x: number, y: number, z: number): { x: number; y: number }; floorAt(x: number, y: number): XZ | null; hit(x: number, y: number): string | null;
}
export async function makeDeep(context: WebGL2RenderingContext, canvas: HTMLCanvasElement): Promise<Deep> {
  const gl = new THREE.WebGLRenderer({ canvas, context, antialias: false }), target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false }); target.texture.colorSpace = THREE.SRGBColorSpace; gl.capabilities.getMaxAnisotropy(); /* asked for now, while the card is quiet: later the page would have to wait for the answer */ target.texture.internalFormat = 'RGBA8'; /* the colours are finished here, not later */ (target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  const host: Host = { gl, paint(scene, cam) { gl.resetState(); gl.setRenderTarget(target); gl.render(scene, cam); gl.setRenderTarget(null); } }, [ring, city] = await Promise.all([makeBoard(host), makeMarket(host)]); ring.mark(() => 0x2a332e);
  const world = (b: Board, o: { at(x: number, y: number): XZ; middle(tall: boolean): XZ; reach: XZ; look(l: Look, now: boolean): void; trace?(p: XZ[], far: boolean): void; call?: World['call']; most: number; up: number }): World => {
    /** Points of the screen for each metre, and the size of a figure, at one zoom. */
    const dots = (z: number) => b.size.h / (V * b.distAt(z)), grown = (z: number) => Math.max(1.1, (tall() || b.size.h <= 480 ? clamp(b.size.h * (tall() ? .085 : .1), 58, 118) : clamp(b.size.h * .058, 42, 66)) / 1.95 / dots(z));
    /** How far the whole board is from the camera, and how close it may come. */
    const full = () => b.distAt(0), near = () => b.distAt(1), tall = () => b.size.w < b.size.h, log = (zoom: number) => Math.log(Math.max(1e-6, zoom)) / Math.log(full() / near()), max = () => full() / near() * o.most;
    return {
      at: o.at, look: o.look, call: (g, paid, lost) => o.call?.(g, paid, lost) ?? false, trace: (p, far) => o.trace?.(p.map(q => o.at(...q)), far), get max() { return max(); },
      home: () => { const [x, z] = o.middle(tall()); return { x: .5, y: .5, zoom: 1, at: [x, z] }; },
      across: (upright, wide) => clamp(full() * V * Math.min(1.75, b.size.w / b.size.h) * (1 - Math.abs(b.size.left)) / (tall() ? upright : wide), 1, max()),
      keep: ([x, z], zoom) => { const k = clamp(1 - 1 / Math.max(1, zoom)) ** .6, [mx, mz] = o.middle(tall()); return [clamp(x, mx - o.reach[0] * k, mx + o.reach[0] * k), clamp(z, mz - o.reach[1] * k, mz + o.reach[1] * k)]; },
      size: (w, h, under, left) => b.resize(w, h, under, left), lamps: l => { b.state.lamps = l.filter(x => x.s > .01).map(x => { const [X, Z] = o.at(x.x, x.y); return { x: X, z: Z, s: x.s }; }); },
      people: l => {
        // seen from far away a figure is drawn larger, so it can always be found; close by it has its true size.
        // On a TV or a computer it stays smaller than the houses. Phones, held either way, keep the larger figures
        const near_ = dots(b.view.zoom), size = grown(b.view.zoom);
        b.state.people = l.filter(p => inPieces(p.id)).map(p => { const [rx, rz] = o.at(...p.p), [x, z] = b.floorAt(...p.foot) ?? [rx, rz]; return { ...p, x, z, rx, rz, size }; }); return size * 1.95 * near_;
      },
      enter: motion => { b.still(!motion); b.reopen(motion ? .5 : 9); },
      update: (dt, c) => { for (const v of [b.view, b.to]) { v.x = c.x; v.z = c.y; v.zoom = log(c.zoom); if (o.up) v.up = o.up; } b.update(dt); },
      onScreen: ([x, z]) => b.onScreen(x, 0, z), floorAt: (x, y) => b.floorAt(x, y), hit: (x, y) => b.hit(x, y), perMetre: () => dots(b.view.zoom), figure: zoom => grown(log(zoom)),
    };
  };
  let two: Awaited<ReturnType<typeof makeBoard>> | null = null, three: Awaited<ReturnType<typeof makeBoard>> | null = null, level = 0; const ready = async (b: { scene: THREE.Scene; cam: THREE.Camera }) => { gl.resetState(); gl.setRenderTarget(target); const done = gl.compileAsync(b.scene, b.cam); gl.setRenderTarget(null); await done; }, sent = new Set<THREE.Texture>(), /* each painting goes over once. The game may be drawing in between, so going through all of them again took very long */ send = async () => { for (const t of await paintings()) { if (sent.has(t)) continue; sent.add(t); gl.resetState(); gl.initTexture(t); await breath(); } };
  return {
    ward: null, archive: null,
    addWard: async () => { const b = two = await makeBoard(host, WARD_TWO); b.mark(() => 0x2a332e); b.setLevel(level); await ready(b); await send(); return world(b, { at: ward.layOut, middle: tall => [tall ? 0 : -9, 14], reach: [125, 95], most: 1, up: 0, trace: (p, far) => b.line(p, far), look: (l, now) => { b.state.open = !!l.open; b.state.sun = l.sun ?? 1; b.state.shining = l.shining ?? []; b.state.shut = l.shut ?? []; b.state.dark = wardDark(l.tide ?? 0); if (now) b.dark(b.state.dark); } }); },
    addArchive: async () => { const b = three = await makeBoard(host, ARCHIVE_THREE); b.mark(() => 0x2a2634); b.setLevel(level); await ready(b); await send(); return world(b, { at: archive.layOut, middle: tall => [tall ? 0 : -9, 16], reach: [136, 102], most: 1, up: 0, trace: (p, far) => b.line(p, far), look: (l, now) => { b.state.open = !!l.open; b.state.sun = l.sun ?? 1; b.state.shining = l.shining ?? []; b.state.fading = l.fading ?? []; b.state.shut = l.shut ?? []; b.state.dark = archiveDark(l.tide ?? 0); if (now) b.dark(b.state.dark); } }); },
    ring: world(ring, { at: layOut, middle: tall => [0, tall ? 22 : 28], reach: [98, 74], most: 1, up: 0, trace: (p, far) => ring.line(p, far), look: (l, now) => { const t = l.tide ?? 0; ring.state.open = !!l.open; ring.state.sun = l.sun ?? 1; ring.state.shut = l.shut ?? []; ring.state.dark = t <= .42 ? OUTSIDE - 45 * t : Math.max(12, 112 - (t - .42) * 120); if (now) ring.dark(ring.state.dark); } }),
    market: world(city, { at: (x, y) => metres([x, y]), middle: tall => [0, tall ? 0 : 25], reach: [74, 74], most: 1.2, up: 9, look: l => { city.state.sun = l.sun ?? 1; if (l.gods) city.lightUp(l.gods); }, call: city.call }),
    get picture() { return (gl.properties.get(target.texture) as { __webglTexture: WebGLTexture }).__webglTexture; },
    size: (w, h) => target.setSize(w, h), level: n => { level = n; ring.setLevel(n); city.setLevel(n); two?.setLevel(n); three?.setLevel(n); const s = n >= 2 ? 4 : n === 1 ? 2 : 0; if (target.samples !== s) { target.samples = s; target.dispose(); } },
    warm: async () => { for (const b of [ring, city]) await ready(b); await send(); },
  };
}
