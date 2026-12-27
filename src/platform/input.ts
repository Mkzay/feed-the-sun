import { settings } from './settings.ts';
/**
 * One input system for mouse, touch, keyboard, game controller and TV remote.
 * A screen opens a scope; only buttons marked data-f inside the newest scope can be reached.
 */
export type Key = 'ok' | 'back' | 'menu' | 'prev' | 'next' | 'alt' | 'info';
type Dir = 'up' | 'down' | 'left' | 'right';
export interface Scope { el: HTMLElement; first?: () => HTMLElement | null; on?: Partial<Record<Key, () => void>>; last?: HTMLElement | null }
export type Device = 'mouse' | 'touch' | 'keys' | 'xbox' | 'playstation';

const scopes: Scope[] = [];
export let device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
const deviceListeners = new Set<() => void>();
export const onDevice = (f: () => void) => { deviceListeners.add(f); f(); };
export const anyKey = new Set<() => void>();
export let onFocusSound: () => void = () => {};
export const setFocusSound = (f: () => void) => { onFocusSound = f; };
export const leanFromStick: { fn: ((x: number, y: number) => void) | null } = { fn: null };

function using(d: Device) { if (d === device) return; device = d; document.documentElement.dataset.device = d; deviceListeners.forEach(f => f()); }
document.documentElement.dataset.device = device;

const top = () => scopes[scopes.length - 1];
export function openScope(s: Scope) { const t = top(); if (t) t.last = document.activeElement as HTMLElement; scopes.push(s); refocus(); return () => closeScope(s); }
export function closeScope(s: Scope) { const i = scopes.indexOf(s); if (i < 0) return; const was = i === scopes.length - 1; scopes.splice(i, 1); if (was) refocus(); }
const items = () => { const t = top(); return t ? [...t.el.querySelectorAll<HTMLElement>('[data-f]')].filter(e => !e.hasAttribute('disabled') && !e.closest('[inert]') && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden') : []; };
/** Puts focus somewhere sensible: where it was, or the screen's first choice. */
export function refocus(force?: HTMLElement | null) {
  const t = top(); if (!t) return; const all = items(); const now = document.activeElement as HTMLElement;
  const el = force ?? (all.includes(now) ? now : t.last && all.includes(t.last) ? t.last : t.first?.() ?? all.find(e => !e.classList.contains('pause')) ?? all[0]); el?.focus({ preventScroll: true });
}
let quiet = 0;
document.addEventListener('focusin', e => { const el = e.target as HTMLElement; if (el.matches?.('[data-f]') && performance.now() > quiet) { onFocusSound(); quiet = performance.now() + 40; } });

const SCROLLS = '.scroll,.chapter,.panel-body,.words';
function step(dir: Dir) {
  const all = items(); if (!all.length) return; const from = document.activeElement as HTMLElement;
  if (!all.includes(from)) return refocus(all[0]);
  if (from instanceof HTMLInputElement && from.type === 'range' && (dir === 'left' || dir === 'right')) { dir === 'left' ? from.stepDown() : from.stepUp(); from.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const a = from.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; 
  if (dir === 'down' && from.matches('.has-panel .pause')) return refocus(top().first?.()); if ((dir === 'left' || dir === 'right') && from.closest('.pause-menu nav')) return;
  // A zone is a part of the screen, like the map or a list. Look inside it first, and only leave it where it says you may.
  const zone = from.closest<HTMLElement>('[data-zone]'), upright = dir === 'up' || dir === 'down', sides = zone?.dataset.exit?.split(' ');
  const nearest = (list: HTMLElement[]) => { let best: HTMLElement | null = null, score = Infinity;
  for (const e of list) {
    if (e === from) continue; const b = e.getBoundingClientRect(), dx = b.x + b.width / 2 - ax, dy = b.y + b.height / 2 - ay;
    const gapX = Math.max(0, Math.max(b.left - a.right, a.left - b.right)), gapY = Math.max(0, Math.max(b.top - a.bottom, a.top - b.bottom));
    const flat = dir === 'left' || dir === 'right', main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (main < 12) continue; const cross = flat ? gapY : gapX, c = main + cross * (zone?.dataset.zone === 'map' ? 1.8 : 2.6) + (flat ? Math.abs(dy) : Math.abs(dx)) * .25; if (c < score) { score = c; best = e; }
  } return best; };
  const text = from.closest<HTMLElement>(SCROLLS) ?? (zone?.dataset.zone === 'tabs' ? null : top().el.querySelector<HTMLElement>(SCROLLS));
  const room = text && upright ? (dir === 'up' ? text.scrollTop : text.scrollHeight - text.clientHeight - text.scrollTop) > 4 : false, scroll = () => text!.scrollBy({ top: (dir === 'up' ? -.45 : .45) * text!.clientHeight, behavior: settings.motion ? 'smooth' : 'auto' });
  if (room && from === text) return scroll();
  const told = from.dataset[dir], sent = told ? all.find(e => e.dataset.key === told) : undefined; // a screen can say where a direction leads, when the nearest thing is always something else
  let best = sent ?? nearest(zone ? all.filter(e => zone.contains(e)) : all);
  if (!best && room) return scroll();
  if (!best && zone && (!sides || sides.includes(dir))) { best = nearest(all.filter(e => !zone.contains(e))); const into = best?.closest<HTMLElement>('[data-enter]'); if (into) best = into.querySelector<HTMLElement>(into.dataset.enter!) ?? best; }
  const group = best?.closest('.chips'); if (group && upright && !group.contains(from)) best = group.querySelector<HTMLElement>('[aria-pressed=true]') ?? best; // land on the choice that is already made
  if (best) { best.focus({ preventScroll: true }); if (best.closest(SCROLLS + ',.tabs,.thumbs')) best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: settings.motion ? 'smooth' : 'auto' }); }
}
/** Goes back one step if the screen on top knows how. */
export function stepBack() { const f = top()?.on?.back; f?.(); return !!f; }
export function press(k: Key) {
  if (anyKey.size) { [...anyKey].forEach(f => f()); return; }
  const t = top(); if (k === 'ok') { const el = document.activeElement as HTMLElement; if (items().includes(el)) el.click(); else if (t?.on?.ok) t.on.ok(); else refocus(); return; }
  t?.on?.[k]?.();
}
addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || (e.ctrlKey && e.key !== 'Control')) return;
  /* while somebody types a name, letters are only letters */
  if (e.target instanceof HTMLInputElement && e.target.type === 'text' && !['Enter', 'Escape', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const dir: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const key: Record<string, Key> = { Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', GoBack: 'back', BrowserBack: 'back', XF86Back: 'back', p: 'menu', ContextMenu: 'menu', q: 'prev', e: 'next', '[': 'prev', ']': 'next', PageUp: 'prev', PageDown: 'next', r: 'alt', i: 'info' };
  const code = e.keyCode === 461 || e.keyCode === 10009 ? 'back' : null; // LG and Samsung remotes
  const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (dir[name]) { e.preventDefault(); using('keys'); if (anyKey.size) press('ok'); else step(dir[name]); }
  else if (code || key[name]) { e.preventDefault(); using('keys'); if (!e.repeat) press(code ?? key[name]); }
});
addEventListener('pointerdown', e => { using(e.pointerType === 'mouse' ? 'mouse' : 'touch'); if (anyKey.size) { e.preventDefault(); press('ok'); } });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) using('mouse'); });
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || device !== 'mouse') return; const el = (e.target as HTMLElement).closest?.<HTMLElement>('[data-f]'); if (el && !el.classList.contains('tab') && !el.classList.contains('bd-pin') && el !== document.activeElement && items().includes(el)) el.focus({ preventScroll: true }); });

/* game controllers */
const held = new Map<string, number>(); let padIndex = -1;
/** The controller being used: whichever was touched last, so a second one lying idle never blocks the first. */
function currentPad() { const all = [...(navigator.getGamepads?.() ?? [])].filter(p => !!p?.connected) as Gamepad[], busy = all.find(p => p.buttons.some(b => b.pressed) || p.axes.slice(0, 2).some(a => Math.abs(a) > .55)); if (busy && busy.index !== padIndex) { padIndex = busy.index; held.clear(); } return all.find(p => p.index === padIndex) ?? all[0]; }
const MAP: [number, Key][] = [[0, 'ok'], [1, 'back'], [2, 'alt'], [3, 'info'], [4, 'prev'], [5, 'next'], [9, 'menu']];
function poll() {
  requestAnimationFrame(poll); const pad = currentPad(); if (!pad) return; const now = performance.now();
  const kind: Device = /054c|playstation|dualsense|dualshock|wireless controller/i.test(pad.id) ? 'playstation' : 'xbox';
  const hit = (id: string, down: boolean, f: () => void, repeat: boolean) => { if (!down) { held.delete(id); return; } using(kind); const n = held.get(id); if (n === undefined) { held.set(id, now + 380); f(); } else if (repeat && now > n) { held.set(id, now + 120); f(); } };
  for (const [i, k] of MAP) hit('b' + i, !!pad.buttons[i]?.pressed, () => press(k), false);
  const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0, big = .55, flat = Math.abs(x) > Math.abs(y); const go = (d: Dir) => anyKey.size ? press('ok') : step(d);
  hit('up', !!pad.buttons[12]?.pressed || (!flat && y < -big), () => go('up'), true); hit('down', !!pad.buttons[13]?.pressed || (!flat && y > big), () => go('down'), true);
  hit('left', !!pad.buttons[14]?.pressed || (flat && x < -big), () => go('left'), true); hit('right', !!pad.buttons[15]?.pressed || (flat && x > big), () => go('right'), true);
  if (kind === device) leanFromStick.fn?.(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
}
requestAnimationFrame(poll);
export function rumble(ms: number, strong = .6) {
  if (!settings.vibration) return; const pad = currentPad() as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } }) | undefined;
  if (pad?.vibrationActuator?.playEffect) void pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .6 }).catch(() => {}); else if (device === 'touch') navigator.vibrate?.(ms);
}
/** The right picture for a button on whatever the player is holding. */
export function glyph(k: Key): string {
  const round = (inner: string) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#050505" stroke="currentColor" stroke-width="1.6"/>${inner}</svg>`;
  const letter = (t: string, wide = false) => wide ? `<svg viewBox="0 0 40 24"><rect x="1" y="2" width="38" height="20" rx="4" fill="#050505" stroke="currentColor" stroke-width="1.6"/><text x="20" y="16.6" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${t}</text></svg>` : round(`<text x="12" y="16.6" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">${t}</text>`);
  const line = (d: string) => round(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/>`);
  if (device === 'playstation') return { ok: line('M8 8l8 8M16 8l-8 8'), back: round('<circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="2"/>'), alt: line('M8 8h8v8H8z'), info: line('M12 7l5 9H7z'), prev: letter('L1', true), next: letter('R1', true), menu: line('M7 8.5h10M7 12h10M7 15.500h10') }[k];
  if (device === 'xbox') return { ok: letter('A'), back: letter('B'), alt: letter('X'), info: letter('Y'), prev: letter('LB', true), next: letter('RB', true), menu: line('M7 8.5h10M7 12h10M7 15.500h10') }[k];
  return { ok: letter('Enter', true).replace('font-size="12"', 'font-size="11"'), back: letter('Esc', true), alt: letter('R'), info: letter('I'), prev: letter('Q'), next: letter('E'), menu: letter('P') }[k];
}
