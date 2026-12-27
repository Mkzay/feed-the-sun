import { add, h, svg } from './dom.ts';
import { glyph, onDevice, openScope, type Key, type Scope } from '../platform/input.ts';
import { sound } from '../audio/audio.ts';
import { settings } from '../platform/settings.ts';
export const root = document.getElementById('app')!;
export interface Prompt { key: Key; label: string; run?: () => void }
/** The strip of button hints along the bottom, as on a console. */
export function promptBar(list: Prompt[]) {
  const bar = h('div', { class: 'prompts' });
  const draw = () => bar.replaceChildren(...list.map(p => { const kids = [svg(glyph(p.key), 'glyph'), p.label]; return p.run ? h('button', { class: 'prompt', tabindex: -1, onclick: p.run }, kids) : h('span', { class: 'prompt' }, kids); }));
  onDevice(draw); return bar;
}
export interface Layer { el: HTMLElement; scope: Scope; close(): Promise<void> }
/** Opens a full-screen layer. The one on top gets all input; the ones below wait. */
export function openLayer(cls: string, content: (Node | null)[], on: Scope['on'] = {}, first?: () => HTMLElement | null): Layer {
  const el = h('section', { class: 'layer ' + cls }); add(el, content); for (const l of root.querySelectorAll('.layer')) (l as HTMLElement).inert = true; root.append(el);
  const scope: Scope = { el, on, first }; const shut = openScope(scope); let closed = false;
  return { el, scope, async close() {
    if (closed) return; closed = true; el.inert = true; const below = [...root.querySelectorAll<HTMLElement>('.layer')].filter(l => l !== el && !l.classList.contains('leaving')).pop(); if (below) below.inert = false; shut(); el.classList.add('leaving');
    await new Promise(r => setTimeout(r, settings.motion ? 260 : 0)); el.remove();
  } };
}
export const goBack = (f: () => void) => () => { if (!hush.on) sound('back'); f(); };
/** On while one page makes way for another, so closing it makes no sound. */
export const hush = { on: false };
export const LOCK = '<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M4.200 10.800 6.800 10.300 6.600 6.400 9 3 12.600 1.800 16 3.400 17.700 6.800 17.400 10.400 20.100 11 19.500 21.300 12 22.300 4.700 21.500ZM9.300 10.300 14.900 10.200 15.100 7.300 13.800 5.100 12.200 4.500 10.200 5.400 9.200 7.500ZM12.200 13.400 10.600 14.800 11.300 16.600 10.700 19.300 13.700 19.200 13.100 16.500 13.900 14.700Z"/></svg>';
export const GEM = '<svg viewBox="0 0 24 24"><path d="M12 1.5 20 9l-8 13.500L4 9z" fill="#d29b55"/><path d="M12 1.5 15 9l-3 13.500L9 9z" fill="#fcdcab"/><path d="M4 9h16" stroke="#050505" stroke-width="1.1"/></svg>';
export const HEART = '<svg viewBox="0 0 20 20"><path d="M10 18.3 1.6 9.2 1.9 4.4 5.2 1.9 8.4 2.6 10 5.2 12 2.4 15.3 1.8 18.4 4.8 18.2 9.4z" fill="currentColor"/></svg>';
export const MARK: Record<string, string> = {
  R: '<svg viewBox="0 0 24 24"><path d="M12 4 21 20H3z" fill="currentColor"/></svg>',
  B: '<svg viewBox="0 0 24 24"><path d="M3 8q4.5-5 9 0t9 0M3 13.500q4.5-5 9 0t9 0M3 19q4.5-5 9 0t9 0" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
  P: '<svg viewBox="0 0 24 24"><path d="M2.500 12Q12 1.500 21.500 12 12 22.500 2.500 12z" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 7.500 15.500 12 12 16.500 8.500 12z" fill="currentColor"/></svg>',
  W: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4.500" fill="none" stroke="currentColor" stroke-width="3"/><path d="m11.300 11.300 9 9M20.500 15l-4 4M17 11.700l-3.600 3.600" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  D: '<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="m11.700 1.500 10.200 9.900L12.300 22.500 2 12.700ZM12 5.400a1.700 1.700 0 1 0 .1 3.400 1.700 1.700 0 0 0-.1-3.400ZM7.300 10.500a1.700 1.700 0 1 0 .1 3.400 1.700 1.700 0 0 0-.1-3.400ZM16.700 10.200a1.700 1.700 0 1 0 .1 3.400 1.700 1.700 0 0 0-.1-3.400ZM12 15.200a1.700 1.700 0 1 0 .1 3.400 1.700 1.700 0 0 0-.1-3.400Z"/></svg>',
  U: '<svg viewBox="0 0 24 24"><path d="M8.500 5.500a6.500 6.500 0 1 0 0 13M15.500 5.500a6.500 6.500 0 1 1 0 13M7.500 12h9" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  Q: '<svg viewBox="0 0 24 24"><path d="M3 12h18" stroke="currentColor" stroke-width="3.400"/><path d="M8 6.500h8M8 17.500h8" stroke="currentColor" stroke-width="2.200"/></svg>',
  H: '<svg viewBox="0 0 24 24"><path d="M3 19.500 2.500 7l5.300 4.800L12 3l4.200 8.800L21.500 7 21 19.500z" fill="currentColor"/></svg>',
  L: '<svg viewBox="0 0 24 24"><path d="M18 6a8.5 8.5 0 1 0 0 12" fill="none" stroke="currentColor" stroke-width="3.4"/></svg>',
};
