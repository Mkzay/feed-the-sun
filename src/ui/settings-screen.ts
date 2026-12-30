import { h } from './dom.ts';
import { goBack, openLayer, promptBar } from './shell.ts';
import { change, resetSettings, settings, type Settings } from '../platform/settings.ts';
import { sound } from '../audio/audio.ts';
import { dock } from './phone-dock.ts';
import { isPhone } from '../platform/phone.ts';
import { rumble } from '../platform/input.ts';
import type { Stage } from '../stage/stage.ts';
export function openSettings(stage: Stage) {
  const slider = (label: string, k: 'music' | 'effects' | 'edge', max: number, step: number, note: string) => { const fill = () => input.style.setProperty('--v', settings[k] / max * 100 + '%'), show = () => k === 'edge' ? settings.edge + '%' : Math.round(settings[k] * 100) + '%'; const out = h('output', {}, show());
    const input = h('input', { type: 'range', min: 0, max, step, value: settings[k], 'data-f': true, 'aria-label': label, oninput: (e: Event) => { change(k, +(e.target as HTMLInputElement).value); out.textContent = show(); fill(); if (k === 'effects') sound('gem'); } }); fill(); return h('label', { class: 'row' }, h('span', {}, label, h('small', {}, note)), input, out); };
  function pick<K extends keyof Settings>(label: string, k: K, options: [Settings[K], string][], note: string, after?: () => void) {
    const btns = options.map(([v, t]) => h('button', { class: 'chip', 'data-f': true, 'aria-pressed': settings[k] === v, onclick: () => { change(k, v); btns.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === v))); sound('tap'); after?.(); } }, t));
    return h('div', { class: 'row', role: 'group', 'aria-label': label }, h('span', {}, label, h('small', {}, note)), h('div', { class: 'chips' }, btns)); }
  const close = goBack(() => void layer.close());
  const full = h('button', { class: 'chip', 'data-f': true, onclick: () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {}); } }, 'Switch');
  const body = () => [
    h('section', { class: 'part' }, h('h3', {}, 'Sound'), slider('Music', 'music', 1, .05, 'Brass, cello and wind'), slider('Effects', 'effects', 1, .05, 'Dice, wounds and the narrator')),
    h('section', { class: 'part' }, h('h3', {}, 'Picture'), pick('Text size', 'text', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['tv', 'TV']], 'TV is for reading from a sofa'), isPhone() ? null : slider('Screen edges', 'edge', 8, 1, 'Raise this if your TV cuts off the sides'),
    pick('Map look', 'look', [['new', 'New'], ['legacy', 'Legacy']], 'New is the 3D board. Legacy is the flat painted map', () => stage.onLook?.()),
    pick('Map detail', 'detail', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], 'Lower is smoother on older devices', () => stage.refresh()), document.fullscreenEnabled ? h('div', { class: 'row' }, h('span', {}, 'Full screen'), h('div', { class: 'chips' }, full)) : null),
    h('section', { class: 'part' }, h('h3', {}, 'Play'), pick('Pace', 'speed', [['calm', 'Calm'], ['normal', 'Normal'], ['quick', 'Quick']], 'How fast heroes walk, and how long each moment stays'),
    pick('Motion', 'motion', [[true, 'On'], [false, 'Reduced']], 'Camera moves, tumbling dice and shake'), pick('Vibration', 'vibration', [[true, 'On'], [false, 'Off']], 'Controllers and phones', () => rumble(120)),
    h('div', { class: 'row' }, h('span', {}, 'Start over', h('small', {}, 'Put every setting back')), h('div', { class: 'chips' }, h('button', { class: 'chip', 'data-f': true, onclick: () => { resetSettings(); stage.onLook?.(); sound('back'); list.replaceChildren(...body().filter(Boolean) as Node[]); (list.querySelector('[data-f]') as HTMLElement).focus(); } }, 'Reset')))) ];
  const list = h('div', { class: 'scroll settings' }, body());
  const layer = openLayer('page', [h('header', {}, h('h2', {}, 'Settings')), list, promptBar([{ key: 'back', label: 'Back', run: close }]), dock('settings')], { back: close, menu: close });
}
