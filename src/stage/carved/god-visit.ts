/** The gods in the Market. Each one is only loaded when somebody first walks up to their temple. */
import * as THREE from 'three';
import type { GodId } from '../../engine/types.ts';
import { texture } from './host.ts';
import type { Atlas } from './paper.ts';
import { God, GODS } from './god.ts';
import atlas from './art/gods/gods.json';
const urls = import.meta.glob('./art/gods/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const NAME: Record<GodId, string> = { V: 'vessa', A: 'ansel', I: 'ilien', G: 'maren', K: 'bram', T: 'tamsin', O: 'oswin', N: 'nora', S: 'simeon' };
export function makeGods(scene: THREE.Scene, at: (g: GodId) => [number, number]) {
  const all = new Map<GodId, God>(), art = document.createElement('canvas'); art.width = art.height = 64; { const c = art.getContext('2d')!, r = c.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.6, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  const shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(art), transparent: true, depthWrite: false }), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  let now: GodId | null = null, gone = 0; const fetched = new Set<string>();
  const come = async (g: GodId) => {
    const n = NAME[g], t = await texture(urls[`./art/gods/${n}.webp`]); if (all.has(g)) return; const god = new God(t, (atlas as unknown as Record<string, Atlas>)[n], GODS[n]), [x, z] = at(g), under = new THREE.Mesh(flat, shade); god.position.set(x, 0, z + 5); god.scale.setScalar(1.26); under.scale.set(god.high * 1.15, 1, god.high * .42); under.position.y = .12; under.renderOrder = 1; god.add(under); scene.add(god); all.set(g, god); if (now === g) god.here = 1;
  };
  return {
    call(g: GodId | null, paid = false, lost?: () => void) {
      const was = now && all.get(now); if (g === now) return !!g; if (was) { if (paid) { was.take(); gone = 1.3; } else was.here = 0; } now = g; if (!g || !GODS[NAME[g]] || !urls[`./art/gods/${NAME[g]}.webp`]) { now = null; return false; }
      for (const [k, v] of all) v.here = k === g ? 1 : 0; void come(g).catch(() => { if (now === g) { now = null; lost?.(); } }); return true;
    },
    /** Fetches the pictures of tonight's gods one after the other, quietly, so nobody opens a temple and waits in the dark. */
    async near(list: GodId[]) { for (const g of list) { const u = urls[`./art/gods/${NAME[g]}.webp`]; if (!u || all.has(g) || fetched.has(u)) continue; fetched.add(u); try { await (await fetch(u)).blob(); } catch { fetched.delete(u); } } },
    /** How far this god has risen, from 0 to 1. */ up: (g: GodId) => all.get(g)?.risen ?? 0,
    update(dt: number, visitor?: number) { if (gone > 0 && (gone -= dt) <= 0) for (const [k, v] of all) if (k !== now) v.here = 0; for (const v of all.values()) { if (visitor !== undefined) v.side = Math.max(-1, Math.min(1, (visitor - v.position.x) / 9)); v.update(dt); } },
  };
}
