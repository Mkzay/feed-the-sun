import { sound } from '../../audio/audio.ts';
import { isPhone } from '../../platform/phone.ts';
import { h, plural } from '../dom.ts';
import { makeChat } from './chat.ts';
import { few } from './deeds.ts';
import type { Net } from './net.ts';

/** A turn only counts down near its end, so nobody feels rushed. */
const HURRY = 20;

/** What only a shared game shows over the board: the time left, what friends say, and on the big screen, what just happened. */
export function makeFriends(net: Net) {
  const me = net.room.you.seatId, chat = makeChat(net.client, !net.watching), heard = chat.heard;
  const text = h('b', {}), more = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'more-time', onclick: () => { sound('good'); net.client.moreTime(); } }, h('b', {}, 'More time')), clock = h('div', { class: 'bd-clock', role: 'timer', hidden: true }, text, more);
  const deed = h('p', { class: 'bd-deed', role: 'status', hidden: true });
  const nick = (id: string) => net.room.players.find(p => p.seatId === id)?.nickname ?? '';
  function tick() {
    const c = net.clock, left = c ? Math.max(0, Math.ceil((c.until - performance.now()) / 1000)) : 0, on = !!c && (c.kind === 'vote' || left <= HURRY), mine = !!c && !!me && c.seats.includes(me), was = clock.hidden;
    clock.hidden = !on; if (!on || !c) return; const mineNow = mine && c.kind === 'turn'; more.hidden = !mineNow; clock.classList.toggle('mine', mine); if (was && mineNow) sound('focus');
    const names = few(c.seats.map(nick).filter(Boolean)), line = mine ? c.kind === 'vote' ? `${plural(left, 'second')} to choose` : `Everyone is waiting for you. ${left}` : `Waiting for ${names}${left ? `. ${left}` : ''}`; if (text.textContent !== line) text.textContent = line;
  }
  const timer = setInterval(tick, 200); let deedGone = 0; tick();
  return {
    els: [clock, deed, heard, chat.button] as (HTMLElement | null)[],
    /** What somebody just did, on the big screen. It stays until the next thing, or for a while. */
    did(what: string | null) { if (!net.watching || !what) return; deed.textContent = what; deed.hidden = false; deed.classList.remove('new'); void deed.offsetWidth; deed.classList.add('new'); clearTimeout(deedGone); deedGone = window.setTimeout(() => { deed.hidden = true; }, 14000); },
    /** What a friend just did, beside this player's own game. There is no room for it on a phone. */
    saw(what: string | null) { if (!what || isPhone()) return; heard.querySelectorAll('.did').forEach(e => e.remove()); const el = h('p', { class: 'did' }, what); heard.append(el); while (heard.children.length > 3) heard.firstElementChild!.remove(); setTimeout(() => el.remove(), 4500); },
    stop() { chat.stop(); clearInterval(timer); clearTimeout(deedGone); },
  };
}
