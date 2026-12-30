import { h, svg } from './dom.ts';
import { sound } from '../audio/audio.ts';
import { closeScope, openScope, type Scope } from '../platform/input.ts';

/**
 * "Buy me a Coke Zero": the maker's own tip page, opened from the home screen only.
 * The script's own floating button is switched off, because it would lie over the game. Without the script there is no button.
 */
const SCRIPT = 'https://buy-me-coke-zero.vercel.app/widget.js', LABEL = 'Buy me a Coke Zero';
const CAN = '<svg viewBox="0 0 24 40"><path d="M4 5h16l2 5v22q-1 5-10 5T2 32V10z" fill="#17191d" stroke="#e2d9bf" stroke-width="1.6"/><path d="M2.8 17h18.4v12H2.800z" fill="#d0604a"/><path d="M5 5q7-3.500 14 0-7 2.600-14 0z" fill="#e2d9bf"/></svg>';
type Widget = { open(): void; close(): void };
const widget = () => (window as unknown as { CokeZero?: Widget }).CokeZero;

let asked: Promise<boolean> | null = null;
const load = () => asked ??= new Promise<boolean>(done => {
  const s = document.createElement('script'); s.src = SCRIPT; s.async = true; s.dataset.creator = 'mkzay'; s.dataset.label = LABEL; s.dataset.button = 'none';
  s.onload = () => done(!!widget()); s.onerror = () => { asked = null; s.remove(); done(false); }; document.head.append(s);
});

/** The keys, the remote and the controller work the game, so while the tip page is open they have to know how to close it. */
function open() {
  const w = widget(); if (!w) return; sound('step'); w.open();
  const box = [...document.body.children].map(e => e.shadowRoot?.querySelector('dialog')).find(d => d?.open); if (!box) return;
  const scope: Scope = { el: document.createElement('div'), on: { ok: () => w.close(), back: () => w.close() } }; openScope(scope); box.addEventListener('close', () => closeScope(scope), { once: true });
}

export function supportButton() {
  const b = h('button', { class: 'support', 'data-f': true, hidden: true, 'aria-haspopup': 'dialog', onclick: open }, svg(CAN, 'can'), h('span', {}, LABEL));
  void load().then(ok => { b.hidden = !ok; }); return b;
}
