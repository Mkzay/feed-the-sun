import type { BAction, BEvent } from '../../src/engine/board.ts';
import {
  MAX_PRIVATE_NOTE_CHARS,
  READY_GATED_ACTION_TYPES,
  createMemoryIdentity,
  createOnlineClient,
  defaultIdentity,
  type ConnectionState,
  type IdentityProvider,
  type OnlineClient,
  type PrivateMessage,
  type RoomMode,
  type RoomSnapshot,
} from '../../src/online/index.ts';

const HERO_NAMES: Record<string, string> = { R: 'Ravener', B: 'Bearer', L: 'Lacuna' };
const GOD_NAMES: Record<string, string> = { V: 'Vessa', A: 'Ansel', I: 'Ilien' };

const heroName = (id: string | null) => (id ? HERO_NAMES[id] ?? id : '—');
const godName = (id: string) => GOD_NAMES[id] ?? id;

const READY_GATED_SET = new Set<string>(READY_GATED_ACTION_TYPES);

const SHARED_TYPES = new Set([
  'setOut',
  'endRound',
  'burn',
  'pay',
  'sell',
  'resetChoice',
  'finish',
  'nextNight',
  'stop',
  'restore',
]);

function actionKey(a: BAction): string {
  if (a.type === 'setOut' && 'far' in a) return 'setOut:far';
  return a.type;
}

function formatAction(a: BAction): string {
  switch (a.type) {
    case 'buy': {
      const price = a.pay === 'memory' ? `forget ${heroName(a.forget)}` : a.pay;
      return `Buy ${godName(a.god)} (${price})`;
    }
    case 'setOut':
      return 'far' in a ? 'Set out from outer gate' : 'Set out into Ring 1';
    case 'walk':
      return `Walk to ${a.to}`;
    case 'search':
      return 'Search here';
    case 'dig':
      return 'Dig deeper';
    case 'listen':
      return 'Listen to enemy';
    case 'spend':
      return 'Burn gem for +1 action';
    case 'fight':
      return 'gem' in a ? 'Fight (+1 gem)' : 'Fight';
    case 'forgetMe':
      return 'Forget Me';
    case 'glove':
      return 'Use glove';
    case 'kindness':
      return 'Last Kindness';
    case 'lift':
      return `Lift ${heroName(a.friend)}`;
    case 'light':
      return 'Light great lamp';
    case 'rest':
      return 'Rest';
    case 'pick':
      return 'Pick up errand';
    case 'deliver':
      return 'Deliver errand';
    case 'lead':
      return 'Lead survivor';
    case 'help':
      return 'Help survivor';
    case 'ask':
      return `Ask about ${a.about}`;
    case 'loaf':
      return 'Buy loaf';
    case 'eat':
      return 'Eat loaf';
    case 'send':
      return `Send ${a.gems} gem(s) home`;
    case 'take':
      return 'Take Famine Spoon';
    case 'open':
      return `Open shortcut (${a.way})`;
    case 'call':
      return `Call enemy at ${a.spot}`;
    case 'guard':
      return 'Guard friends';
    case 'give':
      return `Give ${a.gems} gem(s) to ${heroName(a.to)}`;
    case 'pass':
      return `Pass relic ${a.relic} to ${heroName(a.to)}`;
    case 'endRound':
      return 'End round';
    case 'sharedBreath':
      return 'Shared Breath';
    case 'neverFull':
      return 'Never Full';
    case 'takeWounds':
      return 'Take wounds';
    case 'takePain':
      return `Take ${a.wounds} wound from ${heroName(a.from)}`;
    case 'skipPain':
      return 'Skip pain';
    case 'restore':
      return `Restore ${heroName(a.hero)}`;
    case 'burn':
      return 'Burn gem for sun';
    case 'pay':
      return `Pay debt (${heroName(a.hero)})`;
    case 'sell':
      return `Sell relic ${a.relic}`;
    case 'resetChoice':
      return 'Reset choices';
    case 'finish':
      return 'Finish dawn choices';
    case 'rise':
      return `Rise (${heroName(a.hero)})`;
    case 'nextNight':
      return 'Next night';
    case 'stop':
      return 'Stop here';
  }
}

function formatEvent(e: BEvent): string {
  switch (e.type) {
    case 'bought':
      return `${heroName(e.hero)} bought from ${godName(e.god)}`;
    case 'setOut':
      return 'Crew set out into the dark';
    case 'walked':
      return `${heroName(e.hero)} walked to ${e.path[e.path.length - 1] ?? '?'}`;
    case 'roll':
      return `Roll (${e.why}): ${e.value}+${e.bonus} vs ${e.need}`;
    case 'gems':
      return `${heroName(e.hero)} gems: +${e.count} (${e.reason})`;
    case 'enemy':
      return `${heroName(e.hero)} woke an enemy at ${e.spot}`;
    case 'wound':
      return `${heroName(e.hero)} took ${e.count} wound (${e.cause})`;
    case 'round':
      return `— Round ${e.round} —`;
    case 'dawns':
      return `Dawn breaks · sun is ${e.sun}`;
    case 'night':
      return `— Night ${e.night} —`;
    case 'finished':
      return 'GAME ENDED';
    case 'seaRises':
      return `Darkness rose on Ring ${e.ring}`;
    case 'lightHolds':
      return `Light held Ring ${e.ring}`;
    default:
      return e.type;
  }
}

function renderReadySummary(snap: RoomSnapshot): string {
  if (!snap.ready.length) return '';
  const connectedCount = snap.players.filter((p) => p.connected).length;
  return snap.ready
    .map((r) => {
      const names = r.seats
        .map((id) => snap.players.find((p) => p.seatId === id)?.nickname ?? id)
        .join(', ');
      return `${formatAction(r.action)}: ${names} (${r.seats.length}/${connectedCount})`;
    })
    .join(' · ');
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) node.append(c);
  return node;
}

interface PhoneHandle {
  setCode(code: string): void;
  getClient(): OnlineClient;
}

function mountPhonePanel(
  container: HTMLElement,
  opts: {
    title: string;
    defaultNickname: string;
    identity: IdentityProvider;
    initialCode?: string;
    autoJoin?: boolean;
  },
): PhoneHandle {
  const client = createOnlineClient({ identity: opts.identity });
  const card = el('section', { class: 'card' });
  const head = el('div', { class: 'card-head' });
  const titleEl = el('h2', {}, [opts.title]);
  const statusPill = el('span', { class: 'pill' }, ['idle']);
  head.append(titleEl, statusPill);

  const codeIn = el('input', {
    class: 'code-in',
    placeholder: 'CODE',
    maxlength: '8',
    value: opts.initialCode ?? '',
  });
  const nickIn = el('input', {
    class: 'nick-in',
    placeholder: 'Nickname',
    maxlength: '20',
    value: opts.defaultNickname,
  });
  const joinBtn = el('button', { class: 'primary', type: 'button' }, ['Join']);
  const startBtn = el('button', { type: 'button' }, ['Start game']);
  startBtn.hidden = true;
  const joinRow = el('div', { class: 'row' }, [codeIn, nickIn, joinBtn, startBtn]);

  const infoBox = el('div', { class: 'muted' }, ['Not joined yet.']);
  const readyBar = el('div', { class: 'ready-bar' });
  readyBar.hidden = true;
  const errBox = el('div', { class: 'err-bar' });
  errBox.hidden = true;

  const dropBtn = el('button', { class: 'danger', type: 'button' }, ['Drop signal']);
  const reconnBtn = el('button', { type: 'button' }, ['Reconnect']);
  const leaveBtn = el('button', { type: 'button' }, ['Leave']);
  dropBtn.disabled = true;
  reconnBtn.disabled = true;
  leaveBtn.disabled = true;
  const connRow = el('div', { class: 'row' }, [dropBtn, reconnBtn, leaveBtn]);

  const actionsLabel = el('p', { class: 'section-label' }, ['Your moves']);
  const actionsList = el('div', { class: 'actions-list' }, [
    el('span', { class: 'muted' }, ['Waiting for game…']),
  ]);

  const privLabel = el('p', { class: 'section-label' }, [`Private notes (max ${MAX_PRIVATE_NOTE_CHARS})`]);
  const toSel = el('select');
  const noteIn = el('input', {
    class: 'note-in',
    maxlength: String(MAX_PRIVATE_NOTE_CHARS),
    placeholder: 'Secret note to a friend…',
  });
  const sendNoteBtn = el('button', { type: 'button' }, ['Send']);
  const privRow = el('div', { class: 'row' }, [toSel, noteIn, sendNoteBtn]);
  const inboxBox = el('div', { class: 'inbox-box' }, [
    el('div', { class: 'muted' }, ['Inbox empty.']),
  ]);

  card.append(
    head,
    joinRow,
    infoBox,
    readyBar,
    errBox,
    connRow,
    actionsLabel,
    actionsList,
    privLabel,
    privRow,
    inboxBox,
  );
  container.append(card);

  let joinedOnce = false;

  const showErr = (text: string | null) => {
    if (!text) {
      errBox.hidden = true;
      errBox.textContent = '';
    } else {
      errBox.hidden = false;
      errBox.textContent = text;
    }
  };

  const renderStatus = (st: ConnectionState) => {
    statusPill.textContent = st;
    statusPill.className =
      'pill ' + (st === 'open' ? 'ok' : st === 'closed' ? 'bad' : st === 'reconnecting' ? 'amber' : '');
    dropBtn.disabled = st !== 'open';
    reconnBtn.disabled = !joinedOnce || st === 'open' || st === 'connecting';
    leaveBtn.disabled = !joinedOnce;
  };

  const renderInbox = (items: PrivateMessage[]) => {
    inboxBox.innerHTML = '';
    if (!items.length) {
      inboxBox.append(el('div', { class: 'muted' }, ['Inbox empty.']));
      return;
    }
    for (const m of items.slice(-12)) {
      const text = typeof m.payload === 'string' ? m.payload : JSON.stringify(m.payload);
      inboxBox.append(el('div', {}, [`${m.fromNickname}: ${text}`]));
    }
  };

  const renderSnapshot = (snap: RoomSnapshot) => {
    joinedOnce = true;
    const youHero = heroName(snap.you.hero);
    const st = snap.state;
    const heroState = snap.you.hero && st ? st.heroes[snap.you.hero as 'R' | 'B' | 'L'] : null;
    const hostTag = snap.you.isHost ? ' · HOST' : '';
    infoBox.textContent =
      `Room ${snap.code} · ${snap.status} · seat ${snap.you.seatId ?? '—'}${hostTag} · hero: ${youHero}` +
      (heroState
        ? ` (HP ${heroState.hp}/${heroState.max}, ${heroState.gems} gems, at ${heroState.at}, ${heroState.actions} act)`
        : '');

    startBtn.hidden = !(snap.status === 'lobby' && snap.you.isHost);

    const readySummary = renderReadySummary(snap);
    readyBar.hidden = !readySummary;
    readyBar.textContent = readySummary ? `Ready — ${readySummary}` : '';

    // Update recipient dropdown for private messages
    const others = snap.players.filter((p) => p.seatId !== snap.you.seatId);
    const prevTo = toSel.value;
    toSel.innerHTML = '';
    if (!others.length) {
      toSel.append(el('option', { value: '' }, ['No friends yet']));
      sendNoteBtn.disabled = true;
    } else {
      sendNoteBtn.disabled = false;
      for (const p of others) {
        const opt = el('option', { value: p.seatId }, [`${p.nickname} (${heroName(p.hero)})`]);
        if (p.seatId === prevTo) opt.selected = true;
        toSel.append(opt);
      }
    }

    // Render legal move buttons straight from server snapshot.yourActions
    actionsList.innerHTML = '';
    if (snap.status === 'lobby') {
      actionsList.append(
        el('span', { class: 'muted' }, [
          snap.you.isHost ? 'You are host — click Start game when ready.' : 'Waiting for host or big screen to start.',
        ]),
      );
    } else if (snap.status === 'ended') {
      actionsList.append(el('span', { class: 'muted' }, ['Game ended.']));
    } else if (!snap.yourActions.length) {
      actionsList.append(el('span', { class: 'muted' }, ['No moves right now.']));
    } else {
      const connectedCount = snap.players.filter((p) => p.connected).length;
      for (const action of snap.yourActions) {
        const gated = READY_GATED_SET.has(action.type);
        const key = actionKey(action);
        const vote = gated ? snap.ready.find((r) => r.key === key) : undefined;
        const iVoted = !!(vote && snap.you.seatId && vote.seats.includes(snap.you.seatId));
        const label = gated
          ? iVoted
            ? `✓ Ready: ${formatAction(action)} (${vote!.seats.length}/${connectedCount}) — tap to undo`
            : vote
              ? `${formatAction(action)} (${vote.seats.length}/${connectedCount} ready)`
              : formatAction(action)
          : formatAction(action);
        const btn = el('button', {
          type: 'button',
          class: [SHARED_TYPES.has(action.type) ? 'shared' : '', iVoted ? 'ready-on' : '']
            .filter(Boolean)
            .join(' '),
        }, [label]);
        btn.onclick = () => {
          showErr(null);
          if (iVoted) {
            client.unready(key);
          } else {
            client.sendMove(action);
          }
        };
        actionsList.append(btn);
      }
    }

    renderStatus(client.getStatus());
    renderInbox(client.getPrivateInbox());
  };

  client.onStatus(renderStatus);
  client.onChange(renderSnapshot);
  client.onPrivate(() => renderInbox(client.getPrivateInbox()));
  client.onError((err) => showErr(`${err.code}: ${err.message}`));

  const doJoin = async () => {
    showErr(null);
    const code = codeIn.value.trim();
    if (!code) {
      showErr('Enter a room code.');
      return;
    }
    try {
      await client.joinRoom(code, {
        role: 'player',
        nickname: nickIn.value.trim() || opts.defaultNickname,
      });
    } catch (e) {
      showErr(e instanceof Error ? e.message : String(e));
    }
  };

  joinBtn.onclick = () => void doJoin();
  startBtn.onclick = () => {
    showErr(null);
    client.startGame();
  };
  dropBtn.onclick = () => client.disconnect();
  reconnBtn.onclick = () => client.reconnect();
  leaveBtn.onclick = () => {
    client.leave();
    joinedOnce = false;
    startBtn.hidden = true;
    readyBar.hidden = true;
    infoBox.textContent = 'Left room.';
    actionsList.innerHTML = '';
    renderStatus('closed');
  };
  sendNoteBtn.onclick = () => {
    if (!toSel.value || !noteIn.value.trim()) return;
    client.sendPrivate(toSel.value, 'note', noteIn.value.trim());
    noteIn.value = '';
  };

  if (opts.autoJoin && opts.initialCode) {
    void doJoin();
  }

  return {
    setCode(code: string) {
      codeIn.value = code;
    },
    getClient: () => client,
  };
}

function mountBigScreen(container: HTMLElement, onRoomCreated: (code: string) => void): void {
  const client = createOnlineClient({ identity: createMemoryIdentity() });
  const card = el('section', { class: 'card' });
  const head = el('div', { class: 'card-head' });
  const statusPill = el('span', { class: 'pill' }, ['idle']);
  head.append(el('h2', {}, ['Big Screen (TV / Laptop)']), statusPill);

  const modeSel = el('select', {}, [
    el('option', { value: 'table' }, ['Table: TV + phones']),
    el('option', { value: 'remote' }, ['Remote: own screens']),
  ]);
  const createBtn = el('button', { class: 'primary', type: 'button' }, ['Create room']);
  const startBtn = el('button', { type: 'button' }, ['Start game']);
  startBtn.disabled = true;
  const ctrlRow = el('div', { class: 'row' }, [modeSel, createBtn, startBtn]);

  const errBox = el('div', { class: 'err-bar' });
  errBox.hidden = true;
  const readyBar = el('div', { class: 'ready-bar' });
  readyBar.hidden = true;

  const banner = el('div', { class: 'room-banner' });
  banner.hidden = true;
  const qrBox = el('div', { class: 'qr-box' });
  const codeText = el('div', { class: 'big-code' });
  const linkText = el('div', { class: 'join-link' });
  const metaText = el('div', { class: 'muted' });
  banner.append(qrBox, el('div', {}, [codeText, linkText, metaText]));

  const seatsLabel = el('p', { class: 'section-label' }, ['Players (1 hero each)']);
  const seatList = el('div', { class: 'seat-list' }, [el('div', { class: 'muted' }, ['No room yet.'])]);

  const boardLabel = el('p', { class: 'section-label' }, ['Board']);
  const statsGrid = el('div', { class: 'stats-grid' });
  const heroGrid = el('div', { class: 'hero-grid' });

  const logLabel = el('p', { class: 'section-label' }, ['Event log']);
  const logBox = el('div', { class: 'log-box' }, [el('div', { class: 'muted' }, ['Events appear here.'])]);

  card.append(
    head,
    ctrlRow,
    errBox,
    banner,
    readyBar,
    seatsLabel,
    seatList,
    boardLabel,
    statsGrid,
    heroGrid,
    logLabel,
    logBox,
  );
  container.append(card);

  const logs: string[] = [];
  const pushLog = (line: string) => {
    logs.push(line);
    if (logs.length > 60) logs.shift();
    logBox.innerHTML = '';
    for (const l of [...logs].reverse()) {
      logBox.append(el('div', {}, [l]));
    }
  };

  client.onStatus((st) => {
    statusPill.textContent = st;
    statusPill.className = 'pill ' + (st === 'open' ? 'ok' : st === 'closed' ? 'bad' : 'amber');
  });

  client.onError((err) => {
    errBox.hidden = false;
    errBox.textContent = `${err.code}: ${err.message}`;
  });

  client.onEvents((info) => {
    for (const ev of info.events) pushLog(`#${info.seq} ${formatEvent(ev)}`);
  });

  client.onChange((snap) => {
    startBtn.disabled = !(snap.status === 'lobby' && snap.players.length >= 1);
    metaText.textContent = `Mode: ${snap.mode} · Status: ${snap.status} · Displays: ${snap.displayCount} · Seq: ${snap.seq}`;

    const readySummary = renderReadySummary(snap);
    readyBar.hidden = !readySummary;
    readyBar.textContent = readySummary ? `Ready — ${readySummary}` : '';

    seatList.innerHTML = '';
    if (!snap.players.length) {
      seatList.append(el('div', { class: 'muted' }, ['Waiting for players to join…']));
    } else {
      for (const p of snap.players) {
        const badge = el('span', { class: `pill ${p.connected ? 'ok' : 'bad'}` }, [
          p.connected ? 'online' : 'away',
        ]);
        const label = `${p.nickname}${p.isHost ? ' (host)' : ''} → ${heroName(p.hero)}`;
        seatList.append(el('div', { class: 'seat-item' }, [el('span', {}, [label]), badge]));
      }
    }

    statsGrid.innerHTML = '';
    heroGrid.innerHTML = '';
    const st = snap.state;
    if (!st) return;

    const cells: [string, string][] = [
      ['Phase', st.phase],
      ['Night / Round', `${st.night} / ${st.round}`],
      ['Sun / Edge', `${st.sun} / R${st.edge}`],
    ];
    for (const [label, val] of cells) {
      statsGrid.append(el('div', { class: 'stat-box' }, [label, el('strong', {}, [val])]));
    }

    for (const hId of st.crew) {
      const h = st.heroes[hId];
      if (!h) continue;
      heroGrid.append(
        el('div', { class: 'hero-card' }, [
          el('strong', {}, [`${heroName(hId)} (${h.lost ? 'lost' : h.home ? 'home' : h.at})`]),
          el('span', { class: 'muted' }, [
            `HP ${h.hp}/${h.max} · Gems ${h.gems} · Debt ${h.debt} · Act ${h.actions}`,
          ]),
        ]),
      );
    }
  });

  createBtn.onclick = async () => {
    errBox.hidden = true;
    try {
      const mode = (modeSel.value === 'remote' ? 'remote' : 'table') as RoomMode;
      const created = await client.createRoom({ mode });
      banner.hidden = false;
      qrBox.innerHTML = created.qrSvg;
      codeText.textContent = created.code;
      linkText.textContent = created.joinUrl;
      logs.length = 0;
      pushLog(`Created room ${created.code}`);
      await client.joinRoom(created.code, { role: 'display' });
      onRoomCreated(created.code);
    } catch (e) {
      errBox.hidden = false;
      errBox.textContent = e instanceof Error ? e.message : String(e);
    }
  };

  startBtn.onclick = () => {
    errBox.hidden = true;
    client.startGame();
  };
}

const app = document.getElementById('app')!;
const switchLink = document.getElementById('switch-mode-link') as HTMLAnchorElement;
const params = new URLSearchParams(location.search);
const joinCode = params.get('join');

if (joinCode) {
  app.classList.add('single');
  switchLink.textContent = 'Open 3-screen test bench';
  switchLink.href = './';
  mountPhonePanel(app, {
    title: 'Your Phone',
    defaultNickname: 'Traveller',
    identity: defaultIdentity,
    initialCode: joinCode,
    autoJoin: true,
  });
} else {
  switchLink.textContent = 'Single phone view';
  switchLink.href = './?join=';
  let phone1: PhoneHandle | null = null;
  let phone2: PhoneHandle | null = null;
  mountBigScreen(app, (code) => {
    phone1?.setCode(code);
    phone2?.setCode(code);
    switchLink.href = `./?join=${code}`;
  });
  phone1 = mountPhonePanel(app, {
    title: 'Phone 1',
    defaultNickname: 'Ada',
    identity: createMemoryIdentity(),
  });
  phone2 = mountPhonePanel(app, {
    title: 'Phone 2',
    defaultNickname: 'Tobi',
    identity: createMemoryIdentity(),
  });
}
