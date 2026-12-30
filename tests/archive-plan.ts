import { boardPlan } from './board-plan.ts';
import { roadsPlan } from './roads-plan.ts';
import { ARCHIVE, atRisk, bonus, bossAt, enemyAt, foeNeeds, glows, goal, hero, helpers, lampCost, legal, newBoard, oddsAt, play, quest, result, route, seaNeeds, thirdOf, up, washed, type BAction, type BState } from '../src/engine/board.ts';
import { MARKET, inRing, steps } from '../src/engine/board-map.ts';
import type { HeroId } from '../src/engine/types.ts';

/** The night after Ring 2's gate opened: everybody has taken two steps and owes a little. */
export function archiveStart(seed: number, crew: HeroId[]): BState {
  const s = newBoard(seed, crew); s.phase = 'dawn'; s.sun = 'dimming'; s.night = 12; s.open = 3;
  Object.assign(s.chapter!, { found: true, opened: 7, since: 7 });
  for (const k of crew) Object.assign(hero(s, k), { rank: 2, debt: 1 });
  let next = play(s, { type: 'nextNight' }).state;
  next.phase = 'dawn'; next.sun = 'dimming'; next.open = 3;
  Object.assign(next.ward!, { met: true, opened: 12 });
  return play(next, { type: 'nextNight' }).state;
}
/** Plays Ring 3 like a careful player: light free/cheap Reading Lamps, reveal all 3 vaults, pin and check 2 empty vaults to trap the key, gather gems and Lost Slips, then beat the Unread Index with Read Aloud and Lost Slips. */
function plan(s: BState): BAction {
  const all = legal(s);
  if (s.phase === 'dawn') return all.find(a => a.type === 'rise') ?? (s.archive!.opened ? all.find(a => a.type === 'stop') : undefined) ?? all.find(a => a.type === 'nextNight')!;
  if (s.phase === 'bargain') return (s.sun === 'guttering' ? undefined : all.find(a => a.type === 'setOut' && 'far' in a)) ?? all.find(a => a.type === 'setOut')!;
  if (s.phase === 'choose' && !s.choosing!.pool && goal(s).sun) { const f = all.find(a => a.type === 'fetch'); if (f) return f; }
  if (s.phase !== 'dive') return boardPlan(s, 'none', 3);
  /* on a guttering morning, recover in Ring 1 first so the sun never goes out */
  if (s.sun === 'guttering') return boardPlan(s, 'none', 1);

  const a = s.archive!, q = quest(s), boss = bossAt(s), crew = s.crew.filter(k => up(s, k));
  const go = (k: HeroId, to: string): BAction | undefined => {
    const h = hero(s, k), r = route(s, k, to); if (!r) return;
    if (r.cost <= h.actions) return { type: 'walk', hero: k, to };
    for (let i = r.path.length - 1; i >= 0; i--) { const w = all.find(x => x.type === 'walk' && x.hero === k && x.to === r.path[i]); if (w) return w; }
  };
  const litSpots = () => [...a.lamps, ...(s.sun !== 'guttering' && s.sun !== 'out' ? [ARCHIVE.in] : [])];
  const safeSpot = (at: string) => litSpots().sort((x, y) => steps(at, x) - steps(at, y))[0] ?? MARKET;
  const crewHasLight = (k: HeroId) => {
    const h = hero(s, k);
    return crew.includes('P') || h.gems > 0 || crew.some(q2 => hero(s, q2).at === h.at && hero(s, q2).gems > 0);
  };
  const canPass = (to: string) => glows(s, to) || to === MARKET;

  /* immediate safe vault actions: pin an unpinned vault before checking, or take a locked vault! */
  if (!a.found) {
    for (const k of crew) {
      const h = hero(s, k);
      if (a.locked && h.at === a.locked) { const c = all.find(x => x.type === 'checkVault' && x.hero === k); if (c) return c; }
      if (a.known.includes(h.at) && !a.ruled.includes(h.at)) {
        const p = all.find(x => x.type === 'pin' && x.hero === k);
        if (p && h.actions >= 2) return p;
        const c = all.find(x => x.type === 'checkVault' && x.hero === k);
        if (c) return c;
      }
    }
  }
  /* light a Reading Lamp when free (or cheap and unlit in an unfound third or near the gate) */
  for (const k of crew) {
    const h = hero(s, k), cost = lampCost(s, h.at);
    const l = all.find(x => x.type === 'kindle' && x.hero === k);
    if (l && (cost === 0 || (h.gems >= 2 && s.round <= 6))) return l;
  }
  /* heal at a rest spot when hurt */
  for (const k of crew) {
    const h = hero(s, k);
    const rest = all.find(x => x.type === 'rest' && x.hero === k);
    if (rest && h.max - h.hp >= 2) return rest;
  }
  /* avoid ending a round in unlit darkness with 0 gems: step back to a lit spot, or stay put on a lit spot */
  for (const k of crew) {
    const h = hero(s, k);
    if (h.at === MARKET || enemyAt(s, h.at)) continue;
    const riskDark = !glows(s, h.at) && !crewHasLight(k) && !h.passed;
    if (riskDark && h.actions === 1) {
      const sr = all.find(x => x.type === 'search' && x.hero === k);
      const back = safeSpot(h.at);
      if (back !== MARKET && steps(h.at, back) <= 2) { const w = go(k, back); if (w) return w; }
      if (sr && !s.empty.includes(h.at) && oddsAt(s, h.at, k).enemy <= 1) return sr;
      const w = go(k, back); if (w) return w;
    }
    if (h.hp <= 2 && h.actions > 0) {
      if (glows(s, h.at) && !atRisk(s, h.at)) {
        const w = h.gems >= 2 && s.round >= 5 ? go(k, MARKET) : undefined;
        if (w) return w;
        const wt = all.find(x => x.type === 'wait' && x.hero === k);
        if (wt) return wt;
      } else {
        const w = go(k, s.round <= 6 ? safeSpot(h.at) : MARKET);
        if (w) return w;
      }
    }
  }
  /* retreat from the dark edge on the last move */
  if (seaNeeds(s) <= 4) for (const k of crew) {
    const h = hero(s, k);
    if (h.actions === 1 && h.gems && atRisk(s, h.at)) { const w = go(k, washed(s, h.at)); if (w) return w; }
  }
  /* hand a spare gem to a gemless friend standing with you in the dark */
  if (!crew.includes('P')) for (const k of crew) {
    const h = hero(s, k);
    if (h.gems >= 2 && !glows(s, h.at)) {
      const g = all.find(x => x.type === 'give' && x.hero === k && x.gems === 1 && hero(s, x.to).gems === 0);
      if (g) return g;
    }
  }

  if (boss) {
    const fit = (k: HeroId) => hero(s, k).hp > 2 && !hero(s, k).back;
    const there = crew.filter(k => hero(s, k).at === boss);
    const totalGems = crew.reduce((n, k) => n + hero(s, k).gems, 0);
    const hasLight = totalGems >= 2 || crew.includes('P') || (there.length > 0 && glows(s, boss));
    const ready = crew.filter(k => hero(s, k).hp >= Math.min(4, hero(s, k).max));
    const fed = goal(s).have >= Math.ceil(goal(s).sun / 2) || totalGems >= Math.min(4, Math.ceil(goal(s).sun / 2)) || s.round > 4;
    const keen = there.length
      ? crew.filter(k => fit(k) && (hero(s, k).gems >= 1 || crew.includes('P') || glows(s, boss) || there.includes(k)))
      : hasLight && fed && ready.length === crew.length && s.round <= 6 ? crew : [];
    for (const k of there) {
      const slip = all.find(x => x.type === 'fileSlip' && x.hero === k); if (slip) return slip;
      const spec = all.find(x => ['forgetMe', 'kindness', 'glove', 'crack', 'mark', 'calm'].includes(x.type) && 'hero' in x && x.hero === k && (!('spot' in x) || x.spot === boss)); if (spec) return spec;
    }
    const near = keen.filter(k => hero(s, k).at !== boss && hero(s, k).actions && !enemyAt(s, hero(s, k).at));
    for (const k of near) { const w = go(k, boss); if (w) return w; }
    /* solo or crew Read Aloud before fighters roll (never stacks) */
    if (a.readRound !== s.round && there.length >= 1) {
      if (there.length >= 2) {
        const reader = [...there].sort((x, y) => bonus(s, x) - bonus(s, y))[0];
        const ra = all.find(x => x.type === 'readAloud' && x.hero === reader); if (ra && fit(reader)) return ra;
      } else {
        const solo = there[0], h = hero(s, solo);
        const ra = all.find(x => x.type === 'readAloud' && x.hero === solo);
        if (ra && fit(solo) && h.actions >= 2 && foeNeeds(s, boss) - bonus(s, solo) > 2) return ra;
      }
    }
    for (const k of [...there].sort((x, y) => bonus(s, y) - bonus(s, x))) {
      const h = hero(s, k);
      if (!fit(k) || (keen.length > 1 && !helpers(s, k).length && near.length)) continue;
      const gap = foeNeeds(s, boss) - bonus(s, k);
      const fg = all.find(x => x.type === 'fight' && x.hero === k && 'gem' in x);
      if (fg && h.gems >= 2 && gap >= 4 && gap <= 6) return fg;
      const f = all.find(x => x.type === 'fight' && x.hero === k && !('gem' in x));
      if (f && gap <= 5) return f;
      if (fg && h.gems >= 1 && gap <= 7) return fg;
    }
    for (const k of there) if ((!fit(k) || (!hasLight && !glows(s, boss))) && hero(s, k).actions) {
      const w = go(k, glows(s, safeSpot(boss)) ? safeSpot(boss) : MARKET); if (w) return w;
    }
    if (keen.length && there.length && keen.every(k => !hero(s, k).actions)) return all.find(x => x.type === 'endRound')!;
  }

  /* handle enemies immediately before wandering */
  for (const k of crew) {
    const h = hero(s, k);
    if (enemyAt(s, h.at) && h.at !== boss && h.actions) {
      const spec = all.find(x => ['forgetMe', 'kindness', 'glove', 'crack', 'mark'].includes(x.type) && 'hero' in x && x.hero === k && (!('spot' in x) || x.spot === h.at)); if (spec) return spec;
      const f = all.find(x => x.type === 'fight' && x.hero === k && !('gem' in x));
      if (f && h.hp > 2 && foeNeeds(s, h.at) - bonus(s, k) <= 5) return f;
      const w = go(k, safeSpot(h.at)); if (w) return w;
      if (f) return f;
    }
  }

  const free = crew.filter(k => { const h = hero(s, k); return h.actions && h.hp > 2 && !h.back && !enemyAt(s, h.at); }), early = s.round <= 7;
  /* on a crew of 3+, light the free Gatehouse-side Reading Lamp (3:5) right away on round 1! */
  const freeLamp = ARCHIVE.lamps.find(l => !a.lamps.includes(l) && lampCost(s, l) === 0 && steps(ARCHIVE.in, l) <= 2);
  if (freeLamp && early) {
    const picker = [...free].sort((x, y) => steps(hero(s, x).at, freeLamp) - steps(hero(s, y).at, freeLamp))[0];
    if (picker && hero(s, picker).at !== freeLamp) { const w = go(picker, freeLamp); if (w) return w; }
  }
  /* if crew is short on light gems in Ring 3, safely gather gems on GLOWING spots first before entering darkness */
  if (!crew.includes('P') && early && s.gems[3] > 0) {
    const poor = free.filter(k => hero(s, k).gems === 0);
    if (poor.length) {
      const litPool = inRing(3).map(x => x.id).filter(id => glows(s, id) && !s.empty.includes(id) && !enemyAt(s, id) && id !== boss);
      const anyPool = inRing(3).map(x => x.id).filter(id => !s.empty.includes(id) && !enemyAt(s, id) && id !== boss);
      for (const k of poor) {
        const h = hero(s, k);
        if (litPool.includes(h.at)) { const sr = all.find(x => x.type === 'search' && x.hero === k); if (sr) return sr; }
        if (litPool.length) {
          const pick = [...litPool].sort((x, y) => (oddsAt(s, x, k).enemy - oddsAt(s, y, k).enemy) * 2 + (steps(h.at, x) - steps(h.at, y)))[0];
          const w = go(k, pick); if (w) return w;
        }
        /* only step off glowing ground if we can search this same round or land on a lit spot */
        if (h.at === '2:29') { const w = go(k, ARCHIVE.in); if (w) return w; }
        const adj = anyPool.filter(id => steps(h.at, id) <= 1).sort((x, y) => oddsAt(s, x, k).enemy - oddsAt(s, y, k).enemy)[0];
        if (adj && h.actions >= 2) { const w = go(k, adj); if (w) return w; }
        if (anyPool.includes(h.at) && !glows(s, h.at)) { const sr = all.find(x => x.type === 'search' && x.hero === k); if (sr) return sr; }
        if (freeLamp && h.at !== freeLamp && steps(h.at, freeLamp) <= 2) { const w = go(k, freeLamp); if (w) return w; }
        const safe = safeSpot(h.at);
        if (h.at !== safe && safe !== MARKET) { const w = go(k, safe); if (w) return w; }
        const wt = glows(s, h.at) ? all.find(x => x.type === 'wait' && x.hero === k) : undefined;
        if (wt) return wt;
      }
    }
  }
  /* if key is locked in the 3rd vault, rush straight there (with light!) */
  if (a.locked && early) for (const k of free) {
    if (!crewHasLight(k) && !canPass(a.locked)) continue;
    const w = go(k, a.locked); if (w) return w;
  }
  /* if we have a known un-ruled vault, head there to pin and check it */
  const targets = a.known.filter(v => !a.ruled.includes(v) && !a.checked.includes(v));
  if (targets.length && early && (q === 'vaultKey' || s.round <= 5)) {
    for (const k of free) {
      const h = hero(s, k), pick = [...targets].sort((x, y) => steps(h.at, x) - steps(h.at, y))[0];
      if (!crewHasLight(k) && !canPass(pick)) continue;
      const w = go(k, pick); if (w) return w;
    }
  }
  /* head toward unlit Reading Lamps or unsearched spots in thirds whose vault isn't found yet */
  if (q === 'vaults' && early) {
    const missing = [0, 1, 2].filter(i => !a.known.includes(a.vaults[i]));
    const lamps = ARCHIVE.lamps.filter(l => !a.lamps.includes(l) && missing.includes(thirdOf(l)));
    if (lamps.length) for (const k of free) {
      const h = hero(s, k), pick = [...lamps].sort((x, y) => steps(h.at, x) - steps(h.at, y))[0];
      if (lampCost(s, pick) === 0 || h.gems > 1) { const w = go(k, pick); if (w) return w; }
    }
    const left = inRing(3).map(x => x.id).filter(id => !s.searched.includes(id) && !enemyAt(s, id) && missing.includes(thirdOf(id)));
    if (left.length) for (const k of free) {
      const h = hero(s, k);
      if (left.includes(h.at)) { const sr = all.find(x => x.type === 'search' && x.hero === k); if (sr) return sr; }
      const pick = [...left].sort((x, y) => steps(h.at, x) - steps(h.at, y))[0];
      if (crewHasLight(k) || canPass(pick)) { const w = go(k, pick); if (w) return w; }
    }
  }
  /* gather gems & Lost Slips in Ring 3 (quiet/plain first, then risky) before falling back to Ring 1/2 */
  if (early && s.gems[3] > 0 && goal(s).have < goal(s).need + 2) {
    const pool = inRing(3).map(x => x.id).filter(id => !s.empty.includes(id) && !enemyAt(s, id) && id !== boss);
    if (pool.length) for (const k of free) {
      const h = hero(s, k);
      if (pool.includes(h.at)) { const sr = all.find(x => x.type === 'search' && x.hero === k); if (sr) return sr; }
      const pick = [...pool].sort((x, y) => {
        const ox = oddsAt(s, x, k), oy = oddsAt(s, y, k);
        return (ox.enemy - oy.enemy) * 2 + (steps(h.at, x) - steps(h.at, y));
      })[0];
      if (crewHasLight(k) || canPass(pick)) { const w = go(k, pick); if (w) return w; }
    }
  }
  /* if we have enough gems to survive and keep the sun burning, send late heroes toward a lit spot or home */
  if (!early) for (const k of free) {
    const h = hero(s, k);
    if (h.gems >= 2 && h.at !== MARKET) { const w = go(k, MARKET); if (w) return w; }
    if (glows(s, h.at) && !crewHasLight(k) && h.at !== MARKET && s.round < 9) {
      const wt = all.find(x => x.type === 'wait' && x.hero === k); if (wt) return wt;
    }
  }
  return boardPlan(s, 'none', 3);
}

export const archivePlan = (s: BState) => roadsPlan(s, plan);

export function playArchive(seed: number, crew: HeroId[]) {
  let s = archiveStart(seed, crew), n = 0, key = 0, turns = 0, forced = 0;
  const from = s.night, used: Record<string, number> = {}, seen: Record<string, number> = {};
  while (s.phase !== 'end' && n++ < 25000 && s.night < from + 40) {
    if (s.phase === 'dive') {
      const sensible = legal(s).filter(x => x.type !== 'wait' && x.type !== 'endRound' && x.type !== 'keep');
      turns++; if (sensible.length <= 1) forced++;
    }
    const a = archivePlan(s), r = play(s, a);
    used[a.type] = (used[a.type] ?? 0) + 1;
    for (const e of r.events) { const t = e.type === 'sprung' ? 'trap:' + e.what : e.type; seen[t] = (seen[t] ?? 0) + 1; }
    s = r.state;
    if (s.archive!.found && !key) key = s.night - from + 1;
  }
  const x = result(s);
  return { ...x, opened: s.archive!.opened ? s.archive!.opened - from + 1 : null, key, nights: s.night - from + 1, used, seen, turns, forced, stuck: s.phase !== 'end', left: s.crew.length };
}
