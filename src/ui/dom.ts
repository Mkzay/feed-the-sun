type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & { class?: string; html?: string };
/** Small helper that makes an element. on* values become listeners. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'class') el.className = String(v); else if (k === 'html') el.innerHTML = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'style') el.style.cssText = String(v);
    else el.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : String(v));
  }
  add(el, children); return el;
}
export function add(el: Node, children: Child) { for (const c of [children].flat(9) as Child[]) if (c !== null && c !== undefined && c !== false) el.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); }
export const svg = (markup: string, cls = '') => { const s = document.createElement('span'); s.className = cls; s.setAttribute('aria-hidden', 'true'); s.innerHTML = markup; return s; };
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const plural = (n: number, w: string, many = w + 's') => `${n} ${n === 1 ? w : many}`;
