import type { BAction, BState } from '../../engine/board.ts';
import type { HeroId } from '../../engine/types.ts';
import type { OnlineClient } from '../../online/client.ts';
import type { Happened, PublicPlayer, RoomSnapshot } from '../../online/protocol.ts';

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
  /** Called when there is something to take. */
  onNews: (() => void) | null; onTrouble: ((text: string) => void) | null; onLine: ((there: boolean) => void) | null;
  stop(): void;
}
export function makeNet(client: OnlineClient): Net {
  const queue: Update[] = [], off = [
    client.onChange((room, happened) => { queue.push({ room, happened }); net.onNews?.(); }),
    client.onError(e => { if (e.code !== 'network_error') net.onTrouble?.(e.code === 'stale_state' ? '' : e.message); }),
    client.onStatus(s => net.onLine?.(s === 'open')),
  ];
  const net: Net = { client, room: client.getSnapshot()!, watching: client.getSnapshot()!.you.role === 'display', onNews: null, onTrouble: null, onLine: null,
    take() { const u = queue.shift(); if (u) net.room = u.room; return u; }, stop() { for (const f of off) f(); client.disconnect(); } };
  return net;
}

export const boardOf = (net: Net) => net.room.state as BState;
export const mineIn = (net: Net) => net.room.you.hero as HeroId | null;
/** Who plays this hero now. Two friends can share one. */
export const playersOf = (net: Net, k: HeroId): PublicPlayer[] => net.room.players.filter(p => p.hero === k);
/** Nobody is at the controls of this hero, so the crew can move them. */
export const isAway = (net: Net, k: HeroId) => !playersOf(net, k).some(p => p.connected);
export const namesOf = (net: Net, k: HeroId) => { const all = playersOf(net, k), here = all.filter(p => p.connected); return joined((here.length ? here : all).map(p => p.nickname)); };
export const joined = (list: string[]) => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
export const holder = (net: Net) => { const l = net.room.lantern; return l ? net.room.players.find(p => p.seatId === l.seatId) ?? null : null; };
/** Things the whole crew has to agree on. */
const TOGETHER = ['endRound', 'setOut', 'nextNight', 'backOut', 'finish', 'stop'];
export const isShared = (a: BAction) => TOGETHER.includes(a.type);
export const keyOf = (a: BAction) => a.type === 'setOut' && 'far' in a ? 'setOut:far' : a.type;
/** What this player has already said yes to, if anything. */
export const saidYes = (net: Net, key: string) => { const me = net.room.you.seatId; return !!me && !!net.room.ready.find(r => r.key === key)?.seats.includes(me); };
/** Whether whoever plays this hero is done for the round. */
export const isDone = (net: Net, k: HeroId) => { const yes = net.room.ready.find(r => r.key === 'endRound')?.seats ?? []; return playersOf(net, k).some(p => p.connected && yes.includes(p.seatId)); };
/** Everybody a decision still waits for, by name. */
export function waitingFor(net: Net, key: string): string[] { const r = net.room.ready.find(x => x.key === key); return !r ? [] : (r.needs ?? []).filter(id => !r.seats.includes(id)).map(id => net.room.players.find(p => p.seatId === id)?.nickname ?? ''); }
export const agreed = (net: Net, key: string): string[] => (net.room.ready.find(x => x.key === key)?.seats ?? []).map(id => net.room.players.find(p => p.seatId === id)?.nickname ?? '');
