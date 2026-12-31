import type { BAction } from '../../engine/board.ts';
import type { HeroId } from '../../engine/types.ts';
import type { OnlineClient } from '../../online/client.ts';
import type { Clock, Happened, PublicPlayer, RoomSnapshot, SetupWait } from '../../online/protocol.ts';

/** Setup wait anchored to this device's monotonic clock so skewed clocks still count down accurately. */
export interface NetSetupWait extends SetupWait {
  warnUntil: number;
  skipUntil: number;
}

/** One change to a shared game: how the room is now, and the move that led there, if there was one. */
export interface Update { room: RoomSnapshot; happened?: Happened }
/** A shared game, as the board screen sees it. The server decides everything; this only keeps changes in order until the board has shown them. */
export interface Net {
  client: OnlineClient;
  /** The room as it was at the last change the board took. */
  room: RoomSnapshot;
  /** The big screen: it shows everything, and plays nobody. */
  watching: boolean;
  take(): Update | undefined;
  /** How many changes are still waiting to be shown. */
  behind(): number;
  /** What the crew is waiting for right now, whatever the board is still showing. `until` is on this device's own clock. */
  clock: { kind: Clock['kind']; until: number; seats: string[]; extendedMs?: number; extendCapMs?: number } | null;
  /** Setup wait status in Market/dawn, anchored to this device's own clock. */
  setupWait: NetSetupWait | null;
  /** Called when there is something to take. */
  onNews: (() => void) | null; onTrouble: ((text: string) => void) | null; onLine: ((there: boolean) => void) | null;
  /** This player goes for good, so the others hear it. */ goodbye(): void; stop(): void;
}
const timed = (room: RoomSnapshot) => room.clock ? { kind: room.clock.kind, seats: room.clock.seats, until: performance.now() + room.clock.left, ...(room.clock.extendedMs !== undefined ? { extendedMs: room.clock.extendedMs } : {}), ...(room.clock.extendCapMs !== undefined ? { extendCapMs: room.clock.extendCapMs } : {}) } : null;
const waitTimed = (room: RoomSnapshot): NetSetupWait | null => room.setupWait ? { ...room.setupWait, warnUntil: performance.now() + room.setupWait.warnIn, skipUntil: performance.now() + room.setupWait.skipIn } : null;
export function makeNet(client: OnlineClient): Net {
  let left = false;
  const queue: Update[] = [], off = [
    client.onChange((room, happened) => { net.clock = timed(room); net.setupWait = waitTimed(room); queue.push({ room, happened }); net.onNews?.(); }),
    client.onError(e => { if (e.code !== 'network_error') net.onTrouble?.(e.code === 'stale_state' ? '' : e.message); }),
    client.onStatus(s => net.onLine?.(s === 'open')),
  ];
  const net: Net = { client, room: client.getSnapshot()!, watching: client.getSnapshot()!.you.role === 'display', clock: timed(client.getSnapshot()!), setupWait: waitTimed(client.getSnapshot()!), onNews: null, onTrouble: null, onLine: null,
    take() { const u = queue.shift(); if (u) net.room = u.room; return u; }, behind: () => queue.length, goodbye() { left = true; }, stop() { for (const f of off) f(); if (left && !net.watching) client.leave(); else client.disconnect(); } };
  return net;
}

export const mineIn = (net: Net) => net.room.you.hero as HeroId | null;
/** Who plays this hero now. Two friends can share one. */
export const playersOf = (net: Net, k: HeroId): PublicPlayer[] => net.room.players.filter(p => p.hero === k);
/** Nobody is actively at the controls of this hero (disconnected or set out without), so the crew can move them. */
export const isAway = (net: Net, k: HeroId) => !playersOf(net, k).some(p => p.connected && !p.away);
/** True when a seat has readied up in bargain/dawn. */
export const isSeatReady = (net: Net, seatId: string) => {
  const p = net.room.players.find(x => x.seatId === seatId);
  if (p?.ready) return true;
  const phase = net.room.state?.phase;
  if (phase === 'bargain') return net.room.ready.some(r => r.key.startsWith('setOut') && r.seats.includes(seatId));
  if (phase === 'dawn') return net.room.ready.some(r => (r.key === 'nextNight' || r.key === 'stop') && r.seats.includes(seatId));
  return false;
};
/** True when all connected non-away players of a hero have readied up in bargain/dawn. */
export const isHeroReady = (net: Net, k: HeroId) => {
  const active = playersOf(net, k).filter(p => p.connected && !p.away);
  return active.length > 0 && active.every(p => isSeatReady(net, p.seatId));
};
export const keepWaiting = (net: Net) => net.client.keepWaiting();
export const setOutWithout = (net: Net) => net.client.setOutWithout();
export const clearNotice = (net: Net) => net.client.clearNotice();
export const namesOf = (net: Net, k: HeroId) => { const all = playersOf(net, k), here = all.filter(p => p.connected); return joined((here.length ? here : all).map(p => p.nickname)); };
export const joined = (list: string[]) => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
/** Things the whole crew has to agree on. */
const TOGETHER = ['setOut', 'nextNight', 'stop'];
export const isShared = (a: BAction) => TOGETHER.includes(a.type);
export const keyOf = (a: BAction) => a.type === 'setOut' && 'far' in a ? 'setOut:far' : a.type;
/** What this player has already said yes to, if anything. */
export const saidYes = (net: Net, key: string) => { const me = net.room.you.seatId; return !!me && !!net.room.ready.find(r => r.key === key)?.seats.includes(me); };
/** Choices the crew can split on belong together: a voice for one of them has spoken. */
const about = (key: string) => key.startsWith('plan:') ? 'plan' : key.startsWith('setOut') ? 'setOut' : key === 'nextNight' || key === 'stop' ? 'dawn' : key;
/** Everybody a decision still waits for, by name. */
export function waitingFor(net: Net, key: string): string[] { const r = net.room.ready.find(x => x.key === key), said = net.room.ready.filter(x => about(x.key) === about(key)).flatMap(x => x.seats); return !r ? [] : (r.needs ?? []).filter(id => !said.includes(id)).map(id => net.room.players.find(p => p.seatId === id)?.nickname ?? ''); }
export const agreed = (net: Net, key: string): string[] => (net.room.ready.find(x => x.key === key)?.seats ?? []).map(id => net.room.players.find(p => p.seatId === id)?.nickname ?? '');
