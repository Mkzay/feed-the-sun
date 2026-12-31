import { sound } from '../../audio/audio.ts';
import { HERO } from '../../content/text.ts';
import type { HeroId } from '../../engine/types.ts';
import type { OnlineClient } from '../../online/client.ts';
import { CALLS, MAX_SAY_CHARS, type CallId, type TalkLine } from '../../online/protocol.ts';
import { h, plural, svg } from '../dom.ts';
import { goBack, openLayer, type Layer } from '../shell.ts';

const BUBBLE = '<svg viewBox="0 0 24 24"><path d="M3 4.500 20.500 3.500 21 16 12.500 16.500 7 21.500 7.200 16.800 3.500 16.500Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M7.500 8.500h9M7.500 12h6" stroke="currentColor" stroke-width="2"/></svg>';
/** The chat of a shared game: one button with its name on it, always in the same corner, and the last few messages beside it. It works in the waiting room, on the map, in the Market, over every question, and while others finish their turn. `talks` is false on the big screen, which only shows what is said. */
export function makeChat(client: OnlineClient, talks: boolean) {
  const me = client.getSnapshot()?.you.seatId ?? null; let seen = client.getTalk().at(-1)?.id ?? 0, unread = 0, page: Layer | null = null, list: HTMLElement | null = null, lastTyped = 0;
  const heard = h('div', { class: 'bd-heard', role: 'log', 'aria-live': 'polite' }), count = h('i', { hidden: true });
  const button = talks ? h('button', { class: 'bd-talk', 'data-f': true, 'data-key': 'talk', 'aria-label': 'Chat with your friends', onclick: () => open() }, svg(BUBBLE), h('b', {}, 'Chat'), count) : null;
  const mark = (n: number) => { unread = n; count.hidden = !n; count.textContent = String(n); button?.classList.toggle('new', !!n); button?.setAttribute('aria-label', n ? `Chat. ${plural(n, 'new message')}` : 'Chat with your friends'); };
  const line = (l: TalkLine) => h('p', { style: `--c:${HERO[l.hero as HeroId]?.colour ?? '#c9c0a6'}` }, h('b', {}, l.seatId === me ? 'You' : l.nickname), ' ', l.text);
  /** What you wrote last, until it shows up in the chat. */ let going: string[] = [], late = 0;
  function pingTyping() { const now = performance.now(); if (now - lastTyped < 4000) return; lastTyped = now; client.typing(); }
  function onTalk(l: TalkLine) {
    if (l.id <= seen) return; seen = l.id; if (l.seatId === me) { going = going.filter(t => t !== l.text); if (!going.length) clearTimeout(late); }
    if (list) { list.querySelector('.none')?.remove(); list.append(line(l)); list.scrollTop = list.scrollHeight; if (l.seatId !== me) sound('step'); return; }
    if (l.seatId !== me) { sound(l.call === 'help' ? 'danger' : 'open'); if (talks) mark(unread + 1); }
    const el = line(l); heard.append(el); while (heard.children.length > 3) heard.firstElementChild!.remove(); setTimeout(() => el.remove(), talks ? 9000 : 14000);
  }
  function open() {
    if (page) return; sound('open'); mark(0); heard.replaceChildren(); const old = client.getTalk(); seen = old.at(-1)?.id ?? seen;
    const close = goBack(() => shut()), field = h('input', { class: 'lobby-name', type: 'text', maxlength: MAX_SAY_CHARS, autocomplete: 'off', 'data-f': true, 'data-key': 'say', 'aria-label': 'Write to your friends', placeholder: 'Write to your friends', enterkeyhint: 'send', oninput: () => { tally(); if (field.value.trim()) pingTyping(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); send(); } } }) as HTMLInputElement;
    /** How much room is left, once it matters. Nothing is ever cut off in silence. */
    const room = h('small', { class: 'talk-room', role: 'status', hidden: true }), tally = () => { const n = MAX_SAY_CHARS - field.value.length; room.hidden = n > 60; room.classList.toggle('full', n <= 0); room.textContent = n > 0 ? `${plural(n, 'letter')} left` : 'That is as long as a message can be. Send it, then write the rest.'; };
    const send = () => {
      const t = field.value.trim(); if (!t) return; lastTyped = 0; field.value = ''; tally(); client.say({ text: t }); clearTimeout(late); going.push(t);
      /* a message that never arrives comes back to you, so nothing you wrote is lost */
      late = window.setTimeout(() => { const lost = going.join(' ').slice(0, MAX_SAY_CHARS); going = []; if (!lost || !field.isConnected) return; if (!field.value) field.value = lost; room.hidden = false; room.classList.add('full'); room.textContent = 'That message didn’t go through. Wait a moment, then press Send again.'; }, 4000);
      if (matchMedia('(pointer: fine)').matches) field.focus({ preventScroll: true });
    };
    list = h('div', { class: 'talk-list', role: 'log' }, old.length ? old.map(line) : [h('p', { class: 'none' }, 'Nobody has said anything yet.')]);
    page = openLayer('talk-page', [h('div', { class: 'talk-box' }, h('header', {}, h('h2', {}, 'Chat'), h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'talk-close', onclick: close }, h('b', {}, 'Close'))), list, h('div', { class: 'talk-calls' }, (Object.keys(CALLS) as CallId[]).map(c => h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'call-' + c, onclick: () => { client.say({ call: c }); shut(); } }, h('b', {}, CALLS[c])))), room, h('div', { class: 'talk-write' }, field, h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'send', onpointerdown: (e: PointerEvent) => { e.preventDefault(); }, onclick: send }, h('b', {}, 'Send'))))], { back: close, menu: close }, () => page?.el.querySelector<HTMLElement>(matchMedia('(pointer: fine)').matches ? '[data-key=say]' : '[data-key=call-help]') ?? null);
    page.el.addEventListener('click', e => { if (e.target === page?.el) close(); }); list.scrollTop = list.scrollHeight;
  }
  function shut() { const p = page; page = list = null; void p?.close(); }
  const off = client.onTalk(onTalk);
  return { button, heard, dismiss: shut, stop() { off(); shut(); } };
}
