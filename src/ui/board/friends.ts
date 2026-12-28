import { sound } from '../../audio/audio.ts';
import { HERO } from '../../content/text.ts';
import type { HeroId } from '../../engine/types.ts';
import { CALLS, MAX_SAY_CHARS, type CallId, type TalkLine } from '../../online/protocol.ts';
import { isPhone } from '../../platform/phone.ts';
import { h, plural, svg } from '../dom.ts';
import { goBack, openLayer, type Layer } from '../shell.ts';
import { few } from './deeds.ts';
import type { Net } from './net.ts';

const BUBBLE = '<svg viewBox="0 0 24 24"><path d="M3 4.500 20.500 3.500 21 16 12.500 16.500 7 21.500 7.200 16.800 3.500 16.500Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M7.500 8.500h9M7.500 12h6" stroke="currentColor" stroke-width="2"/></svg>';
/** A turn only counts down near its end, so nobody feels rushed. */
const HURRY = 20;

/** What only a shared game shows over the board: the time left, what friends say, and on the big screen, what just happened. */
export function makeFriends(net: Net) {
  const me = net.room.you.seatId, talks = net.room.mode === 'remote' && !net.watching; let seen = net.client.getTalk().at(-1)?.id ?? 0, page: Layer | null = null, list: HTMLElement | null = null;
  const text = h('b', {}), more = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'more-time', onclick: () => { sound('good'); net.client.moreTime(); } }, h('b', {}, 'More time')), clock = h('div', { class: 'bd-clock', role: 'timer', hidden: true }, text, more);
  const deed = h('p', { class: 'bd-deed', role: 'status', hidden: true }), heard = h('div', { class: 'bd-heard', role: 'log', 'aria-live': 'polite' }), dot = h('i', { hidden: true });
  const button = talks ? h('button', { class: 'bd-pause bd-talk', 'data-f': true, 'data-key': 'talk', 'aria-label': 'Talk to your friends', title: 'Talk', onclick: () => open() }, svg(BUBBLE), dot) : null;
  const nick = (id: string) => net.room.players.find(p => p.seatId === id)?.nickname ?? '';
  function tick() {
    const c = net.clock, left = c ? Math.max(0, Math.ceil((c.until - performance.now()) / 1000)) : 0, on = !!c && (c.kind === 'vote' || left <= HURRY), mine = !!c && !!me && c.seats.includes(me), was = clock.hidden;
    clock.hidden = !on; if (!on || !c) return; const mineNow = mine && c.kind === 'turn'; more.hidden = !mineNow; clock.classList.toggle('mine', mine); if (was && mineNow) sound('focus');
    const names = few(c.seats.map(nick).filter(Boolean)), line = mine ? c.kind === 'vote' ? `${plural(left, 'second')} to choose` : `Everyone is waiting for you. ${left}` : `Waiting for ${names}${left ? `. ${left}` : ''}`; if (text.textContent !== line) text.textContent = line;
  }
  const line = (l: TalkLine) => h('p', { style: `--c:${HERO[l.hero as HeroId]?.colour ?? '#c9c0a6'}` }, h('b', {}, l.seatId === me ? 'You' : l.nickname), ' ', l.text);
  function onTalk(l: TalkLine) {
    if (list) { list.querySelector('.none')?.remove(); list.append(line(l)); list.scrollTop = list.scrollHeight; seen = l.id; if (l.seatId !== me) sound('step'); return; }
    if (l.seatId !== me) { sound(l.call === 'help' ? 'danger' : 'open'); dot.hidden = false; }
    const el = line(l); heard.append(el); while (heard.children.length > 3) heard.firstElementChild!.remove(); setTimeout(() => el.remove(), 7000);
  }
  function open() {
    if (page) return; sound('open'); dot.hidden = true; heard.replaceChildren(); const old = net.client.getTalk(); seen = old.at(-1)?.id ?? seen;
    const close = goBack(() => shut()), field = h('input', { class: 'lobby-name', type: 'text', maxlength: MAX_SAY_CHARS, autocomplete: 'off', 'data-f': true, 'data-key': 'say', 'aria-label': 'Write to your friends', placeholder: 'Write to your friends', enterkeyhint: 'send', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); send(); } } }) as HTMLInputElement;
    const send = () => { const t = field.value.trim(); if (!t) return; net.client.say({ text: t }); field.value = ''; };
    list = h('div', { class: 'talk-list', role: 'log' }, old.length ? old.map(line) : [h('p', { class: 'none' }, 'Nobody has said anything yet.')]);
    page = openLayer('talk-page', [h('div', { class: 'talk-box' }, h('header', {}, h('h2', {}, 'Talk'), h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'talk-close', onclick: close }, h('b', {}, 'Close'))), list, h('div', { class: 'talk-calls' }, (Object.keys(CALLS) as CallId[]).map(c => h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'call-' + c, onclick: () => { net.client.say({ call: c }); shut(); } }, h('b', {}, CALLS[c])))), h('div', { class: 'talk-write' }, field, h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'send', onclick: send }, h('b', {}, 'Send'))))], { back: close, menu: close }, () => page?.el.querySelector<HTMLElement>('[data-key=call-help]') ?? null);
    page.el.addEventListener('click', e => { if (e.target === page?.el) close(); }); list.scrollTop = list.scrollHeight;
  }
  function shut() { const p = page; page = list = null; void p?.close(); }
  const off = net.client.onTalk(onTalk), timer = setInterval(tick, 200); let deedGone = 0; tick();
  return {
    els: [clock, deed, heard, button] as (HTMLElement | null)[],
    /** What somebody just did, on the big screen. It stays until the next thing, or for a while. */
    did(what: string | null) { if (!net.watching || !what) return; deed.textContent = what; deed.hidden = false; deed.classList.remove('new'); void deed.offsetWidth; deed.classList.add('new'); clearTimeout(deedGone); deedGone = window.setTimeout(() => { deed.hidden = true; }, 14000); },
    /** What a friend just did, beside this player's own game. There is no room for it on a phone. */
    saw(what: string | null) { if (!what || isPhone()) return; heard.querySelectorAll('.did').forEach(e => e.remove()); const el = h('p', { class: 'did' }, what); heard.append(el); while (heard.children.length > 3) heard.firstElementChild!.remove(); setTimeout(() => el.remove(), 4500); },
    stop() { off(); clearInterval(timer); clearTimeout(deedGone); shut(); },
  };
}
