/** The game moved from godmarket.pages.dev to feedthesun.pages.dev on 29 December 2026. A browser keeps saved games for one address only, so the old address hands them over inside the link itself, after the #. That part of a link is never sent to any server. */
export const OLD = 'godmarket.pages.dev', NEW = 'https://feedthesun.pages.dev/', MARK = '#saves=';
type Bag = Record<string, string>;
const OURS = /^godmarket\./, GAME = /^godmarket\.board(?:\.\d+)?$/, ROOM = 'godmarket.room', WHO = 'godmarket.playerToken', /** What has already come across, so that opening the old link again never brings a finished game back. */ CAME = 'godmarket.came', /** Only for testing on this computer. */ STAYS = [CAME, 'godmarket.port'];
const letters = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (b: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
/** Everything the game has saved, small enough to travel in a link. */
export async function pack(bag: Bag): Promise<string> { const b = new TextEncoder().encode(JSON.stringify(bag)); return typeof CompressionStream === 'undefined' ? 'p' + letters(b) : 'z' + letters(await through(b, new CompressionStream('deflate-raw'))); }
export async function unpack(s: string): Promise<Bag> {
  const b = bytes(s.slice(1)), all = JSON.parse(new TextDecoder().decode(s[0] === 'z' ? await through(b, new DecompressionStream('deflate-raw')) : b)) as unknown;
  return !all || typeof all !== 'object' ? {} : Object.fromEntries(Object.entries(all).filter((e): e is [string, string] => OURS.test(e[0]) && !STAYS.includes(e[0]) && typeof e[1] === 'string'));
}
/** A short name for one saved thing, to know it again. */
const known = (k: string, v: string) => { let h = 5381; for (const c of k + v) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36) + v.length.toString(36); };
const read = <T>(v: string | undefined): T | null => { try { return JSON.parse(v ?? 'null') as T; } catch { return null; } };
/** What to write at the new address. Nothing that is already there is ever replaced: a second game in the same place gets a place of its own. */
export function merge(here: Bag, came: Bag): Bag {
  const out: Bag = {}, before = read<string[]>(here[CAME]) ?? [], now = new Set(before), taken = new Set(Object.keys(here).filter(k => GAME.test(k))), mine = new Set([...taken].map(k => here[k]));
  const place = () => { let n = 1; while (taken.has(n === 1 ? 'godmarket.board' : `godmarket.board.${n}`)) n++; return n === 1 ? 'godmarket.board' : `godmarket.board.${n}`; };
  // a shared game only knows a player by the secret name of their device, so the two always travel together
  const room = read<{ at: number }>(came[ROOM]), sits = read<{ at: number }>(here[ROOM]), follow = !!room && !!came[WHO] && !before.includes(known(ROOM, came[ROOM])) && (!sits || room.at > sits.at);
  for (const [k, v] of Object.entries(came)) {
    const id = known(k, v); if (before.includes(id)) continue; now.add(id);
    if (GAME.test(k)) { if (mine.has(v)) continue; const at = taken.has(k) ? place() : k; taken.add(at); out[at] = v; }
    else if (k === ROOM || k === WHO) { if (follow || (k === WHO && !here[WHO])) out[k] = v; }
    else if (!(k in here)) out[k] = v;
  }
  if (now.size > before.length) out[CAME] = JSON.stringify([...now]); return out;
}
const everything = (): Bag => Object.fromEntries(Object.keys(localStorage).filter(k => OURS.test(k)).map(k => [k, localStorage.getItem(k)!]));
/** Runs before the game. True if the page is about to be somebody else's: a new address, or this one again with the games in it. */
export async function moving(): Promise<boolean> {
  try {
    if (location.hash.startsWith(MARK)) {
      const sent = location.hash.slice(MARK.length); history.replaceState(null, '', location.pathname + location.search);
      const add = Object.entries(merge(everything(), await unpack(sent))); for (const [k, v] of add) localStorage.setItem(k, v); if (add.length) { location.reload(); return true; } return false;
    }
    if (location.hostname !== OLD) return false;
    // nobody is sent on until the new address answers; without it the old one simply keeps working
    const up = await fetch(NEW + 'manifest.webmanifest', { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (!up.ok) return false;
    const bag = Object.fromEntries(Object.entries(everything()).filter(([k]) => !STAYS.includes(k))); location.replace(NEW + location.search + (Object.keys(bag).length ? MARK + await pack(bag) : '')); return true;
  } catch { return false; }
}
