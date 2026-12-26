import { h, wait } from './dom.ts';
import { settings, beat } from '../platform/settings.ts';
import { sound } from '../audio/audio.ts';
import { rumble } from '../platform/input.ts';
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CUTS = '<path d="M6 13q9 1.500 14-.5M22 29q8-1.500 12 .5M5 25.500q5 1 9 .2M27 15q5 .8 8-.4M12 34q7-1 11 .3" stroke="#8d8570" stroke-width=".7" fill="none"/>';
export const face = (n: number, carved = false) => `<svg viewBox="0 0 40 40"><path d="${carved ? 'M0 0H40V40H0Z' : 'M1.5 1 38.5 2 39 38.5 1 39Z'}" fill="#e2d9bf"/>${carved ? CUTS : ''}<path d="M4 5l2-1M34 36l3-1M5 35l1 2" stroke="#050505" stroke-width=".8"/>${PIPS[n].map(p => `<circle cx="${10 + p % 3 * 10}" cy="${10 + Math.floor(p / 3) * 10}" r="3.9" fill="#050505"/>`).join('')}</svg>`;
/** Six little dice. The lit ones are the rolls that matter, so nobody has to do odds in their head. */
export function odds(good: (n: number) => string | false, label: string) {
  return h('span', { class: 'odds', role: 'img', 'aria-label': label }, [1, 2, 3, 4, 5, 6].map(n => { const c = good(n); return h('i', { class: c ? 'on ' + c : '', html: face(n) }); }));
}
const TURN: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
/** A real tumbling die. Returns when it has landed. */
export async function rollDie(parent: HTMLElement, value: number, fast = false, onSkip?: (f: () => void) => void) {
  const T = 'rotateX(-15deg) rotateY(19deg)'; // it comes to rest at an angle, so you see it is a real cube
  parent.replaceChildren(); const cube = h('div', { class: 'cube' }, [1, 2, 3, 4, 5, 6].map(n => h('div', { class: 'side s' + n, html: face(n, true) })));
  parent.append(h('div', { class: 'die', role: 'img', 'aria-label': 'Rolled ' + value }, cube)); const [x, y] = TURN[value], ms = settings.motion ? beat(fast ? 700 : 1050) : 1; sound('dice', 0, ms / 1050); rumble(60, .3);
  if (settings.motion) {
    const sx = 360 * (1 + Math.floor(Math.random() * 2)), sy = 360 * (1 + Math.floor(Math.random() * 2)), z = Math.random() * 16 - 8;
    // The fade must stay off the cube itself: fading a 3D object makes browsers flatten it, and every roll then looks like a 1.
    (cube.parentElement as HTMLElement).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    cube.animate([{ transform: `translate3d(-7em,-4em,3em) ${T} rotateX(${x - sx - 200}deg) rotateY(${y - sy - 140}deg) rotateZ(60deg)` }, { transform: `translate3d(.6em,0,0) ${T} rotateX(${x - 80}deg) rotateY(${y - 50}deg) rotateZ(${z - 14}deg)`, offset: .62, easing: 'ease-out' }, { transform: `translate3d(.2em,-.9em,1em) ${T} rotateX(${x - 26}deg) rotateY(${y - 14}deg) rotateZ(${z}deg)`, offset: .78 }, { transform: `translate3d(0,0,0) ${T} rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)` }], { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  } else cube.style.transform = `${T} rotateX(${x}deg) rotateY(${y}deg)`;
  let hurry = () => {}; const early = new Promise<void>(r => { hurry = r; }); onSkip?.(() => { cube.getAnimations().forEach(a => a.finish()); hurry(); }); await Promise.race([wait(ms), early]); (cube.parentElement as HTMLElement).classList.add('landed'); cube.querySelector('.s' + value)!.classList.add('up'); rumble(40, .7); await wait(settings.motion ? 60 : 0);
}
