import type { Stage } from '../../stage/stage.ts';
import { settings } from '../../platform/settings.ts';
import { h, svg } from '../dom.ts';
/** Small things that live on the map: gulls, a lantern boat, and something long in the water. None of them can be pressed. */
const GULL = '<svg viewBox="0 0 40 20"><path class="l" d="M20 12Q12 1 2 6q10 1 15 9z"/><path class="r" d="M20 12Q28 1 38 6q-10 1-15 9z"/></svg>';
const BOAT = '<svg viewBox="0 0 60 50"><path d="M4 34h50l-8 12H13z" fill="#0b0f0e" stroke="#b9ab86" stroke-width="2"/><path d="M29 34V8" stroke="#b9ab86" stroke-width="2.500"/><path d="M31 10l14 19H31z" fill="#46605a" stroke="#0b0f0e" stroke-width="1.500"/><path d="M11 22h7v9h-7z" fill="#fcdcab"/><path d="M14.500 22v-5" stroke="#b9ab86" stroke-width="2"/></svg>';
const BACK = '<svg viewBox="0 0 120 40"><path d="M4 40q14-34 30 0zM42 40Q60-8 80 40zM88 40q10-24 22 0z" fill="#0d1a1a" stroke="#6f9489" stroke-width="2"/><path d="M52 24l3-7 4 5 3-8 4 7 4-4 2 9" fill="none" stroke="#6f9489" stroke-width="2"/></svg>';
export function makeLife(parent: HTMLElement, stage: Stage) {
  const gulls = [0, 1, 2, 3].map(() => h('i', { class: 'bd-gull' }, svg(GULL))), boat = h('i', { class: 'bd-boat' }, svg(BOAT)), back = h('i', { class: 'bd-serpent' }, svg(BACK)); parent.append(boat, back, ...gulls);
  const put = (el: HTMLElement, x: number, y: number, flip: boolean, k: number) => { const p = stage.project(x, y); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(flip ? -k : k).toFixed(3)},${k.toFixed(3)})`; };
  return (ring: number) => {
    const t = performance.now() / 1000, on = settings.motion && ring < 2, k = Math.max(.55, Math.min(1.6, stage.zoom)); gulls.forEach((el, i) => { el.hidden = !on; if (!on) return; const s = t * (.013 + i * .003) + i * .27, x = (s % 1.3) - .15, flip = i % 2 === 1; put(el, flip ? 1 - x : x, .14 + i * .2 + Math.sin(t * .4 + i * 2) * .03, flip, k * (.75 + i * .1)); });
    boat.hidden = back.hidden = !on || ring !== 1 || !!stage.world /* the carved land has no water */; if (boat.hidden) return; const b = Math.sin(t * .021); put(boat, .925 + b * .055, .268 + Math.sin(t * .7) * .0015, Math.cos(t * .021) < 0, k * .5);
    const c = (t % 34) / 7; back.hidden = c > 1; if (c <= 1) { put(back, .3 + c * .03, .965, false, k); back.style.clipPath = `inset(${(100 - Math.sin(c * Math.PI) * 100).toFixed(0)}% 0 0 0)`; back.firstElementChild!.setAttribute('style', `transform:translateY(${(100 - Math.sin(c * Math.PI) * 100).toFixed(0)}%)`); }
  };
}
