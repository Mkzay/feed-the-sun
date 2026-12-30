import { stay } from '../platform/here.ts';
import { dropRoom, keepRoom, roomOf, savedRooms } from '../platform/rooms.ts';
import { openRooms } from './rooms-screen.ts';
import { h } from './dom.ts';
import { goBack, openLayer, promptBar, root, type Layer } from './shell.ts';
import { artUrl, faceUrl } from './art.ts';
import { sound } from '../audio/audio.ts';
import { refocus } from '../platform/input.ts';
import type { Stage } from '../stage/stage.ts';
import type { HeroId } from '../engine/types.ts';
import { HERO } from '../content/text.ts';
import { createOnlineClient, type OnlineClient } from '../online/client.ts';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, isValidRoomCode, normalizeRoomCode, type ClientRole, type RoomMode } from '../online/protocol.ts';
import { gameUrl, serverUrl } from '../online/server.ts';
import { qrPlate } from './qr-plate.ts';
import { dock } from './phone-dock.ts';
import { isPhone } from '../platform/phone.ts';
import { introSeen, loadFilm, markIntroSeen, playIntro } from './intro.ts';
import { markAsked, newcomer, playTutorial } from './tutorial.ts';
import { startBoard } from './board/board.ts';
import { makeChat } from './board/chat.ts';
import { makeNet } from './board/net.ts';

const NAME = 'godmarket.name';
const read = <T>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T; } catch { return null; } };
const write = (key: string, what: unknown) => { try { if (what === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(what)); } catch { /* storage is off: they can still type the code */ } };
/** The code in the address, when somebody opened a friend's link. It is taken out, so a refresh does not join twice. */
export function invitedTo(): string | null {
  const code = normalizeRoomCode(new URLSearchParams(location.search).get('join') ?? ''); if (!code) return null;
  history.replaceState(null, '', location.pathname); return isValidRoomCode(code) && serverUrl() ? code : null;
}
const makeClient = () => createOnlineClient({ serverUrl: serverUrl() ?? '', joinBaseUrl: gameUrl() });
/** What went wrong, in words that say what to do next. */
function trouble(e: unknown) {
  const t = String(e instanceof Error ? e.message : e);
  return t.startsWith('room_not_found') ? 'There is no game with that code. Check it with your friend.' : t.startsWith('room_full') ? 'That game is full.' : t.startsWith('already_started') ? 'That game has already started.'
    : t.startsWith('rate_limited') ? 'Too many new games were made from here. Try again in an hour.' : 'The game can’t be reached. Check your internet, then try again.';
}

/** Playing with friends: make a game, join one, or go back to one. `invited` is a code from a friend's link. */
export function openTogether(stage: Stage, leaveMenu: () => void, back: () => void, invited: string | null = null, as: ClientRole = 'player') {
  let busy = false; const says = h('p', { class: 'together-says', role: 'status' }), leave = goBack(() => { void layer.close(); });
  const pick = (key: string, title: string, text: string, run: () => void) => h('button', { class: 'together-pick', 'data-f': true, 'data-key': key, onclick: () => { if (busy) return; sound('step'); run(); } }, h('b', {}, title), h('span', {}, text));
  /** One game with friends: a button that goes straight back to it. More than one: a button that opens the list. */
  const again = () => { const all = savedRooms(), [last] = all; return !last ? null : all.length > 1 ? pick('again', 'Saved games', `${all.length} games with friends. Your places are still there.`, () => openRooms(r => void join(r.code, r.role), changed => { if (changed) redo(); })) : pick('again', `Go back to game ${last.code}`, 'Your place is still there.', () => void join(last.code, last.role)); };
  const redo = () => { const now = again(), was = layer.el.querySelector('[data-key=again]'); if (was) if (now) was.replaceWith(now); else was.remove(); refocus(); };
  async function go(code: string | null, text: string, run: (client: OnlineClient) => Promise<ClientRole>, failed?: (why: string) => void) {
    if (busy) return; busy = true; says.textContent = text; const client = makeClient();
    try { const role = await run(client); void layer.close(); lobby(stage, client, role, leaveMenu, back); } catch (e) { client.disconnect(); busy = false; sound('locked'); const why = trouble(e); says.textContent = why; if (code && String(e).includes('room_not_found')) { dropRoom(code); redo(); } failed?.(why); }
  }
  const join = (code: string, role: ClientRole, failed?: (why: string) => void) => go(code, 'Finding the game', async c => { await c.joinRoom(code, { role, nickname: read<string>(NAME) ?? undefined, fresh: !introSeen() }); return role; }, failed);
  const make = (mode: RoomMode) => go(null, 'Making a game', async c => { const role: ClientRole = mode === 'table' ? 'display' : 'player', room = await c.createRoom({ mode }); await c.joinRoom(room.code, { role, nickname: read<string>(NAME) ?? undefined, fresh: !introSeen() }); return role; });
  const layer = openLayer('page together-page', [h('header', {}, h('h2', {}, 'Play together', h('small', {}, 'An early test. Two to nine friends, one hero each.'))), h('div', { class: 'scroll' }, h('div', { class: 'together-picks' },
    again(),
    pick('table', 'In one room', 'This screen shows the board. Everyone plays on their own phone.', () => void make('table')),
    pick('remote', 'Far apart', 'Everyone plays on their own screen, wherever they are.', () => void make('remote')),
    pick('join', 'Join a game', 'Use the code on your friend’s screen.', () => typeCode((code, role, failed) => void join(code, role, failed)))), says), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'back', label: 'Back', run: leave }]), dock('friends')], { back: leave }, () => root.querySelector<HTMLElement>(isPhone() ? '.together-pick[data-key=join]' : '.together-pick'));
  if (invited) void join(invited, as);
}

/** Five letters, on keys that a controller or a TV remote can reach. A real keyboard works too. */
function typeCode(done: (code: string, role: ClientRole, failed: (why: string) => void) => void) {
  let code = ''; const slots = h('div', { class: 'code-slots', role: 'status' }), says = h('p', { class: 'together-says', role: 'status' });
  const shut = () => { removeEventListener('keydown', typed, true); void layer.close(); }, leave = goBack(shut);
  const draw = () => { slots.setAttribute('aria-label', code ? `Code so far: ${code.split('').join(' ')}` : 'No letters yet'); slots.replaceChildren(...Array.from({ length: ROOM_CODE_LENGTH }, (_, i) => h('i', { class: i === code.length ? 'next' : '' }, code[i] ?? ''))); const full = code.length === ROOM_CODE_LENGTH; for (const b of [play, show]) b.disabled = !full; };
  const put = (c: string) => { if (code.length >= ROOM_CODE_LENGTH) { sound('locked'); return; } code += c; says.textContent = ''; sound('step'); draw(); if (code.length === ROOM_CODE_LENGTH) refocus(play); };
  const rub = () => { if (!code) return; code = code.slice(0, -1); sound('back'); draw(); };
  const typed = (e: KeyboardEvent) => { if (layer.el.inert || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.key.toUpperCase(); if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); rub(); } else if (e.key.length === 1 && ROOM_CODE_ALPHABET.includes(c)) { e.preventDefault(); e.stopImmediatePropagation(); put(c); } };
  const send = (role: ClientRole) => { sound('good'); const sent = code; shut(); done(sent, role, () => {}); };
  const play = h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'play', onclick: () => send('player') }, h('b', {}, 'Join and play')), show = h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'show', onclick: () => send('display') }, h('b', {}, 'Show the board here'), h('small', {}, 'For a TV or a big screen'));
  const layer = openLayer('page together-page code-page', [h('header', {}, h('h2', {}, 'Type the code', h('small', {}, 'It is on your friend’s screen.'))), h('div', { class: 'scroll' }, slots, h('div', { class: 'code-keys' }, ROOM_CODE_ALPHABET.split('').map(c => h('button', { class: 'code-key', 'data-f': true, 'data-key': 'k' + c, onclick: () => put(c) }, c)), h('button', { class: 'code-key rub', 'data-f': true, 'data-key': 'rub', onclick: rub }, 'Delete')), h('div', { class: 'bd-row' }, play, show), says), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'back', label: 'Back', run: leave }])], { back: leave }, () => root.querySelector<HTMLElement>('.code-key'));
  addEventListener('keydown', typed, true); draw();
}

/** Everyone gathers here. The hero cards show who plays whom. */
function lobby(stage: Stage, client: OnlineClient, role: ClientRole, leaveMenu: () => void, back: () => void) {
  const code = client.getSnapshot()!.code, big = role === 'display', table = client.getSnapshot()!.mode === 'table', link = `${gameUrl().replace(/\/+$/, '')}/?join=${code}`, where = gameUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
  /* the list of saved games always knows how far this one has come */
  let left = false; const note = () => { const s = client.getSnapshot(); if (left || !s) return; if (s.status === 'ended') dropRoom(code); else keepRoom(roomOf(s, role)); }; note(); client.onChange(note);
  stay({ room: code, role }); let started = false;
  const heroes = h('div', { class: 'lobby-heroes' }), foot = h('div', { class: 'lobby-foot' }), says = h('p', { class: 'together-says', role: 'status' }), copied = h('small', {});
  const field = h('input', { class: 'lobby-name', type: 'text', maxlength: 16, autocomplete: 'off', spellcheck: 'false', 'data-f': true, 'data-key': 'name', 'aria-label': 'Your name', enterkeyhint: 'done', onchange: () => { const t = field.value.trim(); if (t) { write(NAME, t); client.chooseSeat({ nickname: t }); } else field.value = me()?.nickname ?? ''; }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); field.blur(); refocus(layer.el.querySelector<HTMLElement>('.lobby-foot [data-f], .lobby-hero[data-f]')); } } });
  /* the hero being looked at, as a whole painting, with what they can do */
  const figure = h('div', { class: 'lobby-figure' }), about = h('div', { class: 'lobby-about' }); let looking: HeroId | null = null, shown = '';
  const look = (k: HeroId | null) => { looking = k; const at = k ?? me()?.hero as HeroId | undefined ?? room().roster[0] as HeroId; if (big || at === shown) return; shown = at; const x = HERO[at]; for (const el of [figure, about]) el.style.setProperty('--c', x.colour);
    figure.replaceChildren(h('i', { style: `background-image:url(${artUrl(x.art)})`, role: 'img', 'aria-label': x.name }), h('div', {}, h('h3', {}, x.name), h('p', {}, x.brief))); about.replaceChildren(h('ul', {}, x.powers.map(q => h('li', {}, h('b', {}, q.name), ' ', q.text)))); };
  heroes.addEventListener('pointerleave', () => look(null));
  /* somebody new can try the tutorial while the others arrive. It closes when the game starts, so nobody waits for it */
  let practice: ReturnType<typeof playTutorial> | null = null; const learn = async () => { sound('step'); newHere.remove(); practice = playTutorial(stage, 'Back to your friends'); await practice.over; practice = null; if (!started) refocus(); };
  const newHere = h('div', { class: 'lobby-new' }, h('p', {}, h('b', {}, 'Do you want to play the tutorial?'), ' It takes about two minutes, and closes when the game starts.'), h('div', {}, h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'tutorial-yes', onclick: () => void learn() }, h('b', {}, 'Yes, show me')), h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'tutorial-no', onclick: () => { sound('step'); markAsked(); newHere.remove(); refocus(); } }, h('b', {}, 'No'))));
  const room = () => client.getSnapshot()!, me = () => room().players.find(p => p.seatId === room().you.seatId);
  const share = async () => { sound('step'); try { if (navigator.share) { await navigator.share({ url: link }); return; } await navigator.clipboard.writeText(link); copied.textContent = 'Copied. Send it to your friends'; } catch { copied.textContent = link; } };
  const invite = h('div', { class: 'lobby-invite' }, big || !table ? h('div', { class: 'lobby-qr', html: qrPlate(link), role: 'img', 'aria-label': `A picture code that opens the game with code ${code}` }) : null, h('div', { class: 'lobby-code' }, h('small', {}, 'Game code'), h('b', { role: 'img', 'aria-label': code.split('').join(' ') }, code.split('').map((c, i) => h('i', { style: `--i:${i}` }, c))), big ? h('p', {}, `Point a phone’s camera at the picture. Or open ${where}, choose Multiplayer, then Join a game.`) : table ? null : h('button', { class: 'bd-act', 'data-f': true, 'data-key': 'share', onclick: () => void share() }, h('b', {}, 'Share the link'), copied)));
  function draw() {
    const r = room(), here = r.players.filter(p => p.connected), host = r.players.find(p => p.isHost), can = big || r.you.isHost, focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
    heroes.replaceChildren(...r.roster.map(k => { const x = HERO[k as HeroId], who = r.players.find(p => p.hero === k), mine = who?.seatId === r.you.seatId && !big; return h(big ? 'div' : 'button', { class: `lobby-hero${who ? ' taken' : ''}${mine ? ' mine' : ''}`, 'data-f': big ? undefined : true, 'data-key': 'pick-' + k, 'aria-pressed': big ? undefined : String(mine), style: `--c:${x.colour}`, onclick: big ? undefined : () => { look(k as HeroId); if (mine) return; if (who) { sound('locked'); says.textContent = `${who.nickname} already plays ${x.name.replace('The', 'the')}.`; return; } sound('hero' + k); says.textContent = ''; client.chooseSeat({ hero: k }); }, onfocus: () => look(k as HeroId), onpointerenter: (e: PointerEvent) => { if (e.pointerType === 'mouse') look(k as HeroId); } } as Record<string, unknown>,
      h('i', { style: `background-image:url(${(big ? artUrl : faceUrl)(x.art)})` }), h('span', {}, h('b', {}, x.name.replace('The ', '')), h('small', {}, who ? mine ? 'You' : who.connected ? who.nickname : `${who.nickname}, away` : 'Free'))); }));
    look(looking); const enough = here.length > 1;
    foot.replaceChildren(can ? h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'start', disabled: !enough, onclick: () => { sound('good'); client.startGame(); } }, h('b', {}, 'Start the game'), h('small', {}, enough ? `${here.length} players are here` : here.length ? 'Waiting for one more player' : 'Waiting for two players')) : h('p', { class: 'lobby-wait' }, `${host?.nickname ?? 'Your friend'} starts the game when everyone is here.`));
    if (document.activeElement !== field) field.value = me()?.nickname ?? ''; if (focus) { const el = layer?.el.querySelector<HTMLElement>(`[data-key="${focus}"]:not([disabled])`); if (el && el !== document.activeElement) refocus(el); }
  }
  const stop = () => { for (const f of off) f(); chat.stop(); }, out = goBack(() => { stop(); left = true; dropRoom(code); stay(null); if (big) client.disconnect(); else client.leave(); void layer.close(); });
  /* the same chat as in the game, so friends can agree on heroes before it starts */ const chat = makeChat(client, !big);
  let layer!: Layer; const off = [
    client.onChange(() => { if (started) return; if (room().status === 'lobby') return draw(); begin(); }),
    client.onError(e => { if (e.code !== 'network_error') says.textContent = e.message; }),
    client.onStatus(s => { says.textContent = s === 'open' ? '' : 'The connection is lost. Trying again'; }),
  ];
  async function begin() {
    started = true; stop(); practice?.stop(); const awake = stayAwake(client); void layer?.close(); leaveMenu(); await film(stage, client); const net = makeNet(client);
    await startBoard(stage, 0, net.room.state!, () => { awake(); stay(null); note(); back(); }, false, net);
  }
  if (room().status !== 'lobby') { void begin(); return; }
  if (big || !table && !introSeen()) void loadFilm(); // so nobody waits for it when the game starts
  draw(); layer = openLayer(`page together-page lobby-page${big ? ' big' : ''}`, [h('header', {}, h('h2', {}, big ? 'Get your phones' : 'Choose your hero', h('small', {}, big ? 'Each player joins with their own phone.' : table ? 'The board is on the big screen.' : 'Send the code to your friends.'))), chat.button, chat.heard, h('div', { class: 'scroll' }, invite, big ? null : figure, h('div', { class: 'lobby-crew' }, big ? null : h('label', { class: 'lobby-you' }, h('span', {}, 'Your name'), field), heroes, big || !newcomer() ? null : newHere, foot, says, big ? null : about)), promptBar([{ key: 'ok', label: 'Choose' }, { key: 'back', label: 'Leave', run: out }])], { back: out }, () => root.querySelector<HTMLElement>('.lobby-foot [data-f]:not([disabled]), .lobby-hero[data-f]'));
}

/** The opening, for everybody at once. It plays on the big screen if there is one, and on each player's own screen if not. Skipping it skips it for one player only. */
async function film(stage: Stage, client: OnlineClient) {
  const now = () => client.getSnapshot(), f = now()?.film, me = now()?.you; if (!f || !me) return; const big = me.role === 'display';
  if (big ? !f.big : !f.seats.includes(me.seatId ?? '')) return;
  if (!f.big) { await playIntro(stage); client.filmSeen(); return; }
  if (big) { let ended = false, off = () => {}; await playIntro(stage, stop => { const look = () => { if (ended || now()?.film) return; ended = true; stop(); }; off = client.onChange(look); look(); }); off(); if (!ended) client.filmSeen(); return; }
  /* a phone beside the big screen */
  await new Promise<void>(done => {
    const l = openLayer('prologue look-up', [h('div', {}, h('h2', {}, 'Look at the big screen'), h('p', {}, 'The story is starting.'), h('button', { class: 'bd-act go', 'data-f': true, 'data-key': 'skip-film', onclick: () => { sound('step'); client.filmSeen(); end(); } }, h('b', {}, 'Skip it'), h('small', {}, 'Only for you')))], { back: () => {}, menu: () => {} });
    const end = () => { off(); markIntroSeen(); void l.close(); done(); }, off = client.onChange(() => { if (!now()?.film?.seats.includes(me.seatId ?? '')) end(); });
  });
}

/** Keeps the screen on during a shared game, and comes straight back after a phone was in a pocket. */
function stayAwake(client: OnlineClient): () => void {
  let lock: WakeLockSentinel | null = null, over = false;
  const hold = async () => { try { lock = await navigator.wakeLock?.request('screen') ?? null; if (over) void lock?.release(); } catch { /* not allowed here: the screen may sleep */ } };
  const seen = () => { if (document.visibilityState !== 'visible') return; void hold(); if (client.getStatus() === 'reconnecting') client.reconnect(); };
  /** A closed page says goodbye, so friends can move its hero at once. Some browsers bring the same page back later. */
  const bye = () => client.disconnect(), hi = (e: PageTransitionEvent) => { if (e.persisted) client.reconnect(); };
  document.addEventListener('visibilitychange', seen); addEventListener('pagehide', bye); addEventListener('pageshow', hi); void hold();
  return () => { over = true; document.removeEventListener('visibilitychange', seen); removeEventListener('pagehide', bye); removeEventListener('pageshow', hi); void lock?.release(); };
}
