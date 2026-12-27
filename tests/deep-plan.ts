import { active, legal, newGame, play, result } from '../src/engine/engine.ts';
import { FIRST_HEROES as HEROES } from '../src/engine/rules.ts';
import type { Action } from '../src/engine/types.ts';

/** The same "go deep, leave in round 5" plan the paper balance test used. */
export function deepPlan(seed: number, gifts: boolean) {
  let s = newGame(seed); const want = { R: 'V', B: 'A', L: 'I' } as const;
  for (let n = 0; s.phase !== 'end' && n < 500; n++) {
    const L = legal(s), find = (f: (a: Action) => boolean) => L.find(f); let a: Action | undefined;
    if (s.phase === 'bargain') a = gifts ? find(x => x.type === 'buy' && x.god === want[HEROES[s.bargainIndex]] && x.pay === 'year') : find(x => x.type === 'walkPast');
    else if (s.phase === 'pain') { const w = (['R', 'L'] as const).find(q => s.heroes[q].hp <= 2); a = (s.heroes.B.hp > 3 && (find(x => x.type === 'takePain' && x.from === w && x.wounds === 2) || find(x => x.type === 'takePain' && x.from === w))) || find(x => x.type === 'skipPain'); }
    else if (s.phase === 'fight') a = (s.heroes.B.hp > 2 && find(x => x.type === 'sharedBreath')) || (s.heroes.R.hp <= 3 && find(x => x.type === 'neverFull')) || find(x => x.type === 'takeWounds');
    else if (s.phase === 'page') a = L[0];
    else if (s.phase === 'choose') a = (s.sun < 6 && find(x => x.type === 'burn')) || find(x => x.type === 'pay') || find(x => x.type === 'sell') || find(x => x.type === 'finish');
    else for (const k of HEROES) {
      const h = s.heroes[k]; if (!active(s, k) || !h.actions) continue; const mine = (f: (x: any) => boolean) => find(x => 'hero' in x && x.hero === k && f(x));
      const home = s.round >= 5 + (h.mask ? 1 : 0) || h.hp <= 2 || h.gems >= 5; if (home && h.at === 0 && s.left) continue;
      a = (home && mine(x => x.type === 'drag')) || (home ? mine(x => x.type === 'move' && x.to < h.at) : h.enemy ? mine(x => x.type === 'forgetMe') || mine(x => x.type === 'glove') || mine(x => x.type === 'fight') : mine(x => x.type === 'move' && x.to > h.at) || (h.at === 3 ? mine(x => x.type === 'search') : mine(x => x.type === 'move' && x.to < h.at)));
      if (a) break;
    }
    s = play(s, a ?? { type: 'endRound' }).state;
  }
  return result(s);
}
