import { ROOM_TTL_MS, isValidRoomCode, type ClientRole, type RoomSnapshot } from '../online/protocol.ts';
/** The shared games this device has a place in. A closed page or a flat battery never costs anyone their place, and nobody has to remember a code. */
export interface Room { code: string; role: ClientRole; /** When this device last saw it. */ at: number; hero?: string | null; crew?: string[]; friends?: string[]; night?: number; round?: number; phase?: string }
/** `LAST` was the only one before there was a list. It is still written, so an older page finds it. */
const LIST = 'godmarket.rooms', LAST = 'godmarket.room';
const read = <T>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T; } catch { return null; } };
const write = (key: string, what: unknown) => { try { if (what === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(what)); } catch { /* storage is off: they can still type the code */ } };
/** Every shared game that is still kept, the last one played first. */
export function savedRooms(now = Date.now()): Room[] {
  const list = read<Room[]>(LIST), one = read<Room>(LAST), by = new Map<string, Room>();
  for (const r of [...(Array.isArray(list) ? list : []), one]) if (r && typeof r === 'object' && isValidRoomCode(r.code) && (r.role === 'player' || r.role === 'display') && now - r.at < ROOM_TTL_MS && !((by.get(r.code)?.at ?? -1) >= r.at)) by.set(r.code, { ...by.get(r.code), ...r });
  return [...by.values()].sort((a, b) => b.at - a.at);
}
const put = (all: Room[]) => { write(LIST, all.length ? all : null); write(LAST, all.length ? { code: all[0].code, role: all[0].role, at: all[0].at } : null); };
export function keepRoom(r: Room) { put([r, ...savedRooms().filter(x => x.code !== r.code)].sort((a, b) => b.at - a.at)); }
export function dropRoom(code: string) { put(savedRooms().filter(x => x.code !== code)); }
/** What the list has to know about a shared game. */
export function roomOf(s: RoomSnapshot, role: ClientRole, at = Date.now()): Room {
  const me = s.players.find(p => p.seatId === s.you.seatId), t = s.state;
  return { code: s.code, role, at, hero: me?.hero ?? null, crew: s.players.flatMap(p => p.hero ? [p.hero] : []), friends: s.players.filter(p => p !== me).map(p => p.nickname), ...(t ? { night: t.night, round: t.round, phase: t.phase } : {}) };
}
