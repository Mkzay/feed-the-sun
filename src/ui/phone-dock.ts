import { h, svg } from './dom.ts';
import { isPhone } from '../platform/phone.ts';
import { sound } from '../audio/audio.ts';
/** The five signs along the bottom of a phone. One tap goes anywhere, so nobody has to go back first. */
export type Tab = 'home' | 'friends' | 'heroes' | 'rules' | 'settings';
const SIGN: Record<Tab, [string, string]> = {
  home: ['Play', '<path d="M12 2.500 13.500 6 12 7.200 10.500 6zM21.500 12 18 13.500 16.800 12 18 10.500zM12 21.500 10.500 18 12 16.800 13.500 18zM2.500 12 6 10.500 7.200 12 6 13.500zM18.700 5.300 17.300 8.800 15.200 6.700zM18.700 18.700 15.200 17.300 17.300 15.200zM5.300 18.700 6.700 15.200 8.800 17.300zM5.300 5.300 8.800 6.700 6.700 8.800z"/><circle cx="12" cy="12" r="3.700"/>'],
  friends: ['Friends', '<path d="M9.500 1.800h5v2.400h-5zM8.200 5h7.600l1.700 3.200-.6 9.600H7.100L6.500 8.200zm2 3-.4 7.200h1.200V8zm2.900 0v7.200h1.200L13.900 8zM6.300 19h11.400l.9 3H5.400z" fill-rule="evenodd"/>'],
  heroes: ['Heroes', '<path d="M12 1.500 15.400 5l-.5 4.600L12 12 9.100 9.600 8.600 5zM4 22l1.700-7.300L10 12.400l2 1.700 2-1.700 4.300 2.300L20 22z"/>'],
  rules: ['Rules', '<path fill-rule="evenodd" d="M4.500 3.200 10.800 2 12 3.200 13.200 2l6.300 1.200v16.600L13 21.500l-1-1-1 1-6.500-1.700zm2.300 2.200v12.500l4 1V4.700zm10.400 0-4-.7v14.200l4-1z"/>'],
  settings: ['Settings', '<path d="M4 6.500h7.500V3.800h4.300v2.700H20v2.700h-4.200v2.700h-4.300V9.200H4zM4 15.200h2.500v-2.700h4.300v2.700H20v2.700h-9.200v2.700H6.500v-2.700H4z"/>'],
};
let go: ((to: Tab) => void) | null = null;
/** The home page says what the signs do. Inside a game there are none. */
export const setDock = (f: typeof go) => { go = f; };
export const hasDock = () => isPhone() && !!go;
export function dock(now: Tab): HTMLElement | null {
  if (!hasDock()) return null;
  return h('nav', { class: 'ph-dock', 'aria-label': 'Main menu', 'data-zone': 'dock', 'data-exit': 'up' }, (Object.keys(SIGN) as Tab[]).map(t => h('button', { class: 'ph-tab', 'data-f': true, 'data-key': 'tab-' + t, 'data-menu': { home: 'Home', friends: 'Multiplayer', heroes: 'Characters', rules: 'Rules', settings: 'Settings' }[t], 'aria-current': t === now ? 'page' : undefined, onclick: () => { if (t === now && t !== 'home') return; sound('step'); go?.(t); } }, svg(`<svg viewBox="0 0 24 24"><g fill="currentColor">${SIGN[t][1]}</g></svg>`), h('span', {}, SIGN[t][0]))));
}
