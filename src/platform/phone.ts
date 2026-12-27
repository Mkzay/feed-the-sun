/** A phone held upright gets its own screens. Everything else keeps the big layout. */
const upright = matchMedia('(max-width: 600px) and (max-aspect-ratio: 4/5)');
export const isPhone = () => upright.matches;
const mark = () => { document.documentElement.classList.toggle('phone', upright.matches); };
mark();
const listeners = new Set<() => void>();
upright.addEventListener('change', () => { mark(); for (const f of [...listeners]) f(); });
/** Runs `f` when the phone is turned. Returns a function that stops it. */
export const onTurn = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** A sideways swipe. Vertical movement stays with whatever scrolls. */
export function onSwipe(el: HTMLElement, go: (way: 1 | -1) => void) {
  let from: { x: number; y: number; t: number } | null = null;
  el.addEventListener('pointerdown', e => { from = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
  el.addEventListener('pointerup', e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y, quick = performance.now() - from.t < 700; from = null; if (quick && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1); });
  el.addEventListener('pointercancel', () => { from = null; });
}

/** The phone's own back button goes back one step in the game, and only leaves it from the home page.
 *  One extra page is kept in the browser's history for it to use up. */
export function phoneBack(back: () => boolean) {
  let armed = false; const arm = () => { if (!armed) { armed = true; history.pushState({ godmarket: 1 }, ''); } };
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') arm(); }, { passive: true });
  addEventListener('popstate', () => { if (!armed) return; armed = false; if (back()) arm(); else history.back(); });
}
