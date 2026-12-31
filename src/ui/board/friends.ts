import { sound } from '../../audio/audio.ts';
import { isPhone } from '../../platform/phone.ts';
import { h, plural } from '../dom.ts';
import { makeChat } from './chat.ts';
import { few } from './deeds.ts';
import { clearNotice, keepWaiting, setOutWithout, type Net } from './net.ts';

/** Threshold where the persistent countdown switches to urgent amber/red styling. */
const HURRY = 20;

const fmtSec = (sec: number) => sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `${sec}s`;

/** What only a shared game shows over the board: persistent countdown, setup wait actions, return notice, chat, and on the big screen, what just happened. */
export function makeFriends(net: Net) {
  const me = net.room.you.seatId, chat = makeChat(net.client, !net.watching), heard = chat.heard;
  const text = h('b', {}), extNote = h('small', { class: 'ext', hidden: true });
  const more = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'more-time', onclick: () => { sound('good'); net.client.moreTime(); } }, h('b', {}, 'More time'));
  const clock = h('div', { class: 'bd-clock', role: 'timer', hidden: true }, text, extNote, more);

  const waitText = h('b', {});
  let confirmingSkip = false, lastWaitKey = '';
  const keepBtn = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'keep-waiting', onclick: () => { sound('step'); confirmingSkip = false; keepWaiting(net); tick(); } }, h('b', {}, 'Wait'));
  const skipBtn = h('button', { class: 'bd-act main', 'data-f': true, 'data-key': 'set-out-without', onclick: () => { if (!confirmingSkip) { confirmingSkip = true; sound('locked'); tick(); return; } confirmingSkip = false; sound('good'); setOutWithout(net); tick(); } }, h('b', {}, 'Go ahead without them'));
  const waitActs = h('span', { class: 'wait-acts', hidden: true }, keepBtn, skipBtn);
  const setupBar = h('div', { class: 'bd-setup-wait', role: 'status', hidden: true }, waitText, waitActs);

  const noticeText = h('b', {});
  const noticeClose = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'dismiss-notice', onclick: () => { sound('step'); noticeBar.hidden = true; clearNotice(net); } }, h('b', {}, 'Got it'));
  const noticeBar = h('div', { class: 'bd-return-notice', role: 'status', hidden: true }, noticeText, noticeClose);

  const deed = h('p', { class: 'bd-deed', role: 'status', hidden: true });
  const nick = (id: string) => net.room.players.find(p => p.seatId === id)?.nickname ?? '';

  function tick() {
    const notice = net.room.you.returnNotice ?? null;
    if (notice && !net.watching) {
      if (noticeText.textContent !== notice) noticeText.textContent = notice;
      noticeBar.hidden = false;
    } else {
      noticeBar.hidden = true;
    }

    const c = net.clock, left = c ? Math.max(0, Math.ceil((c.until - performance.now()) / 1000)) : 0;
    const w = net.setupWait;
    const phase = net.room.state?.phase;

    if (c && left >= 0) {
      confirmingSkip = false;
      const was = clock.hidden;
      const mine = !!me && c.seats.includes(me);
      const urgent = left <= HURRY;
      clock.hidden = false;
      setupBar.hidden = true;
      const mineNow = mine && c.kind === 'turn';
      more.hidden = !mineNow;
      clock.classList.toggle('mine', mine);
      clock.classList.toggle('urgent', urgent);
      if (was && mineNow && urgent) sound('focus');
      const names = few(c.seats.map(nick).filter(Boolean));
      const line = mine
        ? c.kind === 'vote' ? `${plural(left, 'second')} to choose` : `Your turn · ${fmtSec(left)}`
        : `Waiting for ${names || 'friends'} · ${fmtSec(left)}`;
      if (text.textContent !== line) text.textContent = line;
      const extSec = c.extendedMs ? Math.round(c.extendedMs / 1000) : 0;
      extNote.hidden = !extSec;
      if (extSec) {
        const ext = `+${extSec}s chat`;
        if (extNote.textContent !== ext) extNote.textContent = ext;
      }
      return;
    }

    clock.hidden = true;
    if (w && (phase === 'bargain' || phase === 'dawn') && w.waitingSeats.length > 0 && w.readySeats.length > 0) {
      const names = few(w.waitingSeats.map(nick).filter(Boolean)) || 'friends';
      const waitKey = `${phase}:${w.waitingSeats.join(',')}`;
      if (waitKey !== lastWaitKey) { lastWaitKey = waitKey; confirmingSkip = false; }
      const isReady = !!me && w.readySeats.includes(me);
      const showChoices = !net.watching && isReady && w.canSkip;
      setupBar.hidden = false;
      setupBar.classList.toggle('warned', w.warned || confirmingSkip);
      setupBar.classList.toggle('can-skip', showChoices);
      const warnLeft = Math.max(0, Math.ceil((w.warnUntil - performance.now()) / 1000));
      const label = confirmingSkip
        ? `Go ahead without ${names}? Their hero sits out tonight.`
        : w.warned
          ? (w.warningText || `Still waiting for ${names}.`)
          : `Waiting for ${names}${warnLeft > 0 ? ` · ${fmtSec(warnLeft)}` : ''}`;
      if (waitText.textContent !== label) waitText.textContent = label;
      const keepLabel = confirmingSkip ? 'Keep waiting' : `Wait for ${names}`;
      const skipLabel = confirmingSkip ? 'Yes, go ahead' : 'Go ahead without them';
      if (keepBtn.firstChild!.textContent !== keepLabel) keepBtn.firstChild!.textContent = keepLabel;
      if (skipBtn.firstChild!.textContent !== skipLabel) skipBtn.firstChild!.textContent = skipLabel;
      skipBtn.classList.toggle('risk', confirmingSkip);
      waitActs.hidden = !showChoices;
    } else {
      confirmingSkip = false;
      lastWaitKey = '';
      setupBar.hidden = true;
    }
  }
  const timer = setInterval(tick, 200); let deedGone = 0; tick();
  return {
    els: [clock, setupBar, noticeBar, deed, heard, chat.button] as (HTMLElement | null)[],
    refresh: tick,
    dismissChat() { chat.dismiss(); },
    /** What somebody just did, on the big screen. It stays until the next thing, or for a while. */
    did(what: string | null) { if (!net.watching || !what) return; deed.textContent = what; deed.hidden = false; deed.classList.remove('new'); void deed.offsetWidth; deed.classList.add('new'); clearTimeout(deedGone); deedGone = window.setTimeout(() => { deed.hidden = true; }, 14000); },
    /** What a friend just did, beside this player's own game. There is no room for it on a phone. */
    saw(what: string | null) { if (!what || isPhone()) return; heard.querySelectorAll('.did').forEach(e => e.remove()); const el = h('p', { class: 'did' }, what); heard.append(el); while (heard.children.length > 3) heard.firstElementChild!.remove(); setTimeout(() => el.remove(), 4500); },
    stop() { chat.stop(); clearInterval(timer); clearTimeout(deedGone); },
  };
}
