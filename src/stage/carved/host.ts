/** The game lends its own drawing surface to the carved boards, so there is only one picture on screen and nothing has to be copied. */
import * as THREE from 'three';
export interface Host { gl: THREE.WebGLRenderer; /** Draws the board into the picture the game then shows. */ paint(scene: THREE.Scene, cam: THREE.Camera): void }
const loader = new THREE.TextureLoader(), had = new Map<string, Promise<THREE.Texture>>();
const aniso = () => matchMedia('(pointer: coarse)').matches ? 4 : 8;
/** Both boards share some paintings, so each file is only loaded once. */
export const texture = (url: string) => { let t = had.get(url); if (!t) had.set(url, t = loader.loadAsync(url).then(x => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = aniso(); return x; })), t.catch(() => had.delete(url)); /* a picture that failed is asked for again next time */ return t; };
/** Every painting that was asked for so far. */
export const paintings = () => Promise.all(had.values());
/** Lets the page do something else for a moment, such as hearing a click. */
export const breath = () => new Promise<void>(r => setTimeout(r, 0));
export const rendererOf = (on: HTMLCanvasElement | Host) => { const gl = 'paint' in on ? on.gl : new THREE.WebGLRenderer({ canvas: on, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false; return gl; };
/** The heroes' own light: one real lamp for the hero being played, and a warm patch on the ground under everybody. */
export function makeLamps(scene: THREE.Scene, lamp: THREE.PointLight, strong: number) {
  const art = document.createElement('canvas'); art.width = art.height = 64; { const c = art.getContext('2d')!, r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.4, '#666'); r.addColorStop(1, '#000'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  const shape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), map = new THREE.CanvasTexture(art), patches = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, color: 0xffa648, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 2; m.visible = false; scene.add(m); return m; });
  return (list: { x: number; z: number; s: number }[], grow: number, t: number) => {
    const first = list[0], beat = .95 + .05 * Math.sin(t * 7.3 + Math.sin(t * 3.1) * 2); lamp.intensity = first ? strong * grow * grow * beat * Math.min(1, first.s * 2) : 0; lamp.distance = 10 * grow; if (first) lamp.position.set(first.x, 1.5 * grow, first.z + .95 * grow);
    patches.forEach((m, i) => { const l = list[i]; m.visible = !!l && l.s > .01; if (!l) return; m.position.set(l.x, .06, l.z); m.scale.set(6.4 * grow, 1, 5.2 * grow); m.material.color.setHex(0xffa648).multiplyScalar(Math.min(.3, l.s * .32) * beat); });
  };
}
