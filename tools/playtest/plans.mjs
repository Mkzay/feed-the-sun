/** A player that follows a plan, for comparing plans: node tools/playtest/plans.mjs [games]. Written by a play-tester in round 2.
 * `site`: which kind of place to search on each terrace. `from`: first terrace to search. `last`: the round to turn back in. */
import * as E from '../../src/engine/engine.ts';
import * as Ru from '../../src/engine/rules.ts';
export const {RULES,HEROES}=Ru; export const {newGame,legal,goal,result,fightBonus,active,friends,carries,winGems,offer}=E;
export const play=E.play;
export const free=(s,d)=>[0,1,2,3,4].filter(i=>!(s.empty||[]).includes(d+':'+i));
// policy params: gifts:[{god,pay,forget}|null x3], site:{1,2,3}, last: round from which to climb, deep: heroes allowed on T3, extra
export function act(s,p){
  const L=legal(s),H=s.heroes; const has=f=>L.find(f);
  if(s.phase==='bargain'){const g=p.bargain?p.bargain(s,HEROES[s.bargainIndex]):p.gifts[s.bargainIndex];return (g&&L.find(a=>a.type==='buy'&&a.god===g.god&&a.pay===g.pay&&(g.pay==='year'||a.forget===g.forget)))||L.find(a=>a.type==='walkPast')}
  if(s.phase==='fight'){const f=s.fight,w=RULES.fightWounds[H[f.hero].at];
    const nf=has(a=>a.type==='neverFull'),sb=has(a=>a.type==='sharedBreath');
    if(sb&&H.B.hp>w)return sb; if(nf)return nf; return sb&&H[f.hero].hp<=w?sb:has(a=>a.type==='takeWounds')}
  if(s.phase==='page')return L[0];
  if(s.phase==='pain'){const c=L.filter(a=>a.type==='takePain'&&H[a.from].hp<=2&&H.B.hp-a.wounds>=3);return c[c.length-1]||has(a=>a.type==='skipPain')}
  if(s.phase==='dawn')return p.rise&&p.rise.map(k=>has(a=>a.type==='rise'&&a.hero===k)).find(Boolean)||L[0];
  if(s.phase==='choose'&&s.mode==='three')return spend(s,L,p);
  if(s.phase==='choose'){const c=s.choosing;const owe=HEROES.reduce((n,k)=>n+(H[k].lost?0:H[k].debt),0);
    if(owe&&c.relics.length&&c.credit===0)return has(a=>a.type==='sell')||L.at(-1);
    if(c.credit&&has(a=>a.type==='pay'))return has(a=>a.type==='pay');
    if(s.sun<6&&has(a=>a.type==='burn'))return has(a=>a.type==='burn'); if(has(a=>a.type==='pay'))return has(a=>a.type==='pay'); return has(a=>a.type==='finish')}
  // dive
  if(s.omen&&p.mode==='three')p={...p,...({slow:{last:p.last+1},tide:{last:p.last-1,from:2},dark:{from:1}})[s.omen]};
  const g=goal(s); const below=HEROES.filter(k=>active(s,k)); const maxd=Math.max(...below.map(k=>H[k].at));
  const lightCost=Math.max(0,Math.ceil((maxd-1)/2)); const enough=g.have-lightCost>=g.need;
  const fallen=HEROES.filter(k=>H[k].hp<=0&&!H[k].lost&&!H[k].home);
  const drag=has(a=>a.type==='drag');
  for(const k of p.order||['R','L','B']){const h=H[k];if(!active(s,k)||!h.actions)continue;
    if(drag&&drag.hero===k&&(enough||s.round>=p.last||true))return drag;
    const f=fallen.find(q=>H[q].at===h.at&&friends(s,k,q)); if(f&&h.actions<2)continue;
    const mv=d=>L.find(a=>a.type==='move'&&a.hero===k&&a.to===d);
    const last=p.last+(h.mask?p.maskExtra||0:0);
    const full=h.gems>=carries(h); const danger=h.hp<=(p.minHp??1);
    const canDeeper=h.at<s.edge&&s.edge>=1;
    const left=[1,2,3].filter(d=>d<=s.edge&&s.gems[d]!==0&&free(s,d).length);
    const goHome=enough||full||s.round>=last||danger||!left.length;
    const w=RULES.fightWounds[h.at];
    if(h.enemy){const pw=(7-Math.max(1,RULES.fightNeeds[h.at]-fightBonus(s,k)))/6; const room=E.takeable(s,h,winGems(s,h));
      const kind=has(a=>a.type==='kindness'&&a.hero===k); if(kind&&room>0&&!enough&&pw<.99)return kind; if(k==='L'&&h.rank>=1&&room>0&&!enough){const f=has(a=>a.type==='forgetMe');if(f)return f;}
      const safe=h.hp>w||pw>=1||(k==='R'&&h.gems>0)||(k!=='B'&&!s.breathUsed&&H.B.at===h.at&&active(s,'B')&&friends(s,k,'B')&&H.B.hp>w);
      if(room>0&&safe&&!enough&&pw>=p.fightAt)return L.find(a=>a.type==='fight'&&a.hero===k);
      if(!goHome&&k==='L'&&h.forgetMe&&s.gems[h.at]!==0&&h.actions===2)return L.find(a=>a.type==='forgetMe');
      if(!goHome&&canDeeper&&h.at+1<=p.maxDepth[k]&&s.round<last-1)return mv(h.at+1);
      return mv(h.at-1);}
    if(goHome){ if(h.at===0)continue; if(h.at===1&&p.wait&&!enough){} return mv(h.at-1);}
    // want to search: target depth
    let tgt=h.at; if(h.at<p.from)tgt=p.from; if(s.gems[tgt]===0||tgt===0||!free(s,tgt).length)tgt=left.find(d=>d>=tgt)??left.at(-1);
    if(tgt===undefined||tgt===0)tgt=left[0]; tgt=Math.min(tgt,s.edge);
    if(tgt>p.maxDepth[k]){ if(h.at===0)continue; return mv(h.at-1);}
    if(tgt>h.at){ if(p.hold2&&h.at===1&&tgt===2&&h.actions===1&&g.have===0&&s.round===1)continue; return mv(h.at+1);} if(tgt<h.at)return mv(h.at-1);
    const kind=(p.lastSite&&h.actions===1&&p.lastSite[k]?.[h.at])||(p.hurtSite&&h.hp<=3&&p.hurtSite)||(p.site[k]?.[h.at]??p.site[h.at]); const sr=L.find(a=>a.type==='search'&&a.hero===k&&a.site===best(s,h.at,kind)); if(sr)return sr; return mv(h.at-1);
  }
  return {type:'endRound'};
}
export function run(seed,p){let s=newGame(seed,p.mode),n=0;while(s.phase!=='end'&&n++<1500)s=play(s,act(s,p)).state;const r=result(s);const got=s.choosing;return{won:r.won,home:r.home,lost:r.lost.length,pool:(got?.startPool??0)+(got?.startRelics.reduce((n,x)=>n+({S:1,G:2,P:4})[x],0)??0),round:s.round,sun:r.sun,stuck:n>=1500,rel:got?.startRelics.length??0,n}}
export function stat(p,N=3000,s0=1){let w=0,l=0,g=0,r=0,wr=0,st=0,near=0,n=0;for(let i=0;i<N;i++){const x=run(s0+i*7919,p);w+=x.won;l+=x.lost>0;g+=x.pool;r+=x.round;st+=x.stuck;near+=(!x.won&&x.pool>=8);n+=x.n}return{win:+(100*w/N).toFixed(1),lostHero:+(100*l/N).toFixed(1),gems:+(g/N).toFixed(1),rounds:+(r/N).toFixed(1),near:+(100*near/N).toFixed(1),acts:+(n/N).toFixed(0),stuck:st}}
export const Y=g=>({god:g,pay:'year'}),M=(g,f)=>({god:g,pay:'memory',forget:f});
export const base={gifts:[M('V','L'),Y('A'),Y('I')],site:{1:'risky',2:'risky',3:'risky'},from:1,maxDepth:{R:3,B:3,L:3},last:5,maskExtra:1,fightAt:.49,minHp:1};

export const best=(s,d,kind)=>{const f=free(s,d);for(const k of [kind,'risky','plain','quiet']){const i=f.find(x=>s.sites[d][x]===k);if(i!==undefined)return i}return 0};


/** At home, in the longer game: keep the sun alive, then keep the heroes, then reach 6, then clear debts. Whatever is left goes to the sun. */
function spend(s,L,p){const c=s.choosing,has=f=>L.find(f),H=s.heroes,alive=HEROES.filter(k=>!H[k].lost),pay=k=>has(a=>a.type==='pay'&&a.hero===k),last=s.night===3,burn=has(a=>a.type==='burn');
  const owed=alive.reduce((n,k)=>n+H[k].debt,0),worst=[...alive].sort((a,b)=>H[b].debt-H[a].debt)[0];
  if(c.credit&&owed)return pay(worst); if(owed&&c.relics.length&&(last||c.pool<owed+Math.max(0,6-s.sun))){return has(a=>a.type==='sell')}
  if(s.sun<=0&&burn)return burn; if(p.heroesFirst!==false&&H[worst]?.debt>=4&&pay(worst))return pay(worst);
  const finish=[...alive].filter(k=>H[k].debt).sort((a,b)=>H[a].debt-H[b].debt)[0]; if(p.debtFirst&&finish&&pay(finish))return pay(finish);
  if(s.sun<6&&burn&&(last||c.pool>=6-s.sun||!owed))return burn; if(H[worst]?.debt>=4&&pay(worst))return pay(worst); if(finish&&pay(finish))return pay(finish); return burn||has(a=>a.type==='finish')}
const main = import.meta.url.endsWith(process.argv[1]?.replaceAll('\\', '/').split('/').pop() ?? '-');
const N = Number(process.argv[2] ?? 1500), all = k => ({ 1: k, 2: k, 3: k }), mixed = { 1: 'risky', 2: 'risky', 3: 'quiet' }, none = [null, null, null];
export const usual = { ...base, last: 6, fightAt: .3 };
const plans = { 'always risky': { site: all('risky') }, 'always plain': { site: all('plain') }, 'always quiet': { site: all('quiet') }, 'risky up high, quiet below': { site: mixed }, 'start on Terrace 2': { site: mixed, from: 2 }, 'straight to Terrace 3': { site: mixed, from: 3 } };

/* ---- three nights ---- */
/** Whom each hero gives up first, and what they'd rather have. */
const wants = { V: 'R', V2: 'R', V3: 'L', A: 'B', A2: 'L', A3: 'B', I: 'L', I2: 'R', I3: 'L' };
export const bargains = {
  'buy nothing': () => null,
  'always pay in years': (s, k) => pickGod(s, k, () => ({ pay: 'year' })),
  'always sell memories': (s, k) => pickGod(s, k, () => memory(s, k)),
  'years, but stop at 4 health': (s, k) => s.heroes[k].max > 4 ? pickGod(s, k, () => ({ pay: 'year' })) : null,
  'one memory, then years': (s, k) => pickGod(s, k, () => (s.night === 1 && k === 'R' ? memory(s, k, 'L') : { pay: 'year' })),
  'only the last night': (s, k) => s.night === 3 ? pickGod(s, k, () => ({ pay: 'year' })) : null,
};
/** One gift only, each night it is on sale, to see what it is worth. */
export const only = g => (s, k) => wants[g] === k && offer(s, g[0]) === g ? { god: g[0], pay: 'year' } : null;
const memory = (s, k, who) => { const q = who ?? HEROES.find(x => x !== k && !s.heroes[x].lost && friends(s, k, x)); return q ? { pay: 'memory', forget: q } : null; };
function pickGod(s, k, price) { const free = ['V', 'A', 'I'].filter(g => !HEROES.some(q => s.heroes[q].god === g)), g = free.find(x => wants[offer(s, x)] === k) ?? free[0], p = price(); return g && p ? { god: g, ...p } : null; }
export const long = { ...usual, site: mixed, from: 3, mode: 'three', rise: ['L', 'R', 'B'] };
export function stat3(p, N = 1500, s0 = 1) { const o = { won: 0, marks: [0, 0, 0, 0], full: 0, nights: 0, lost: 0, fell: 0, stuck: 0, acts: 0 }, got = [[], [], []]; for (let i = 0; i < N; i++) { let s = newGame(s0 + i * 7919, 'three'), n = 0; while (s.phase !== 'end' && n++ < 1500) { const was = s.phase; s = play(s, act(s, p)).state; if (s.phase === 'choose' && was !== 'choose') got[s.night - 1].push(s.choosing.pool + s.choosing.relics.reduce((a, r) => a + { S: 1, G: 2, P: 4 }[r], 0)); } const r = result(s); o.won += r.won; o.marks[r.marks]++; o.full += r.marks === 3; o.nights += r.nights; o.lost += r.lost.length; o.fell += s.sun <= 0; o.stuck += n >= 1500; o.acts += n; } const pc = x => +(100 * x / N).toFixed(0); return { won: pc(o.won), everything: pc(o.full), cityFell: pc(o.fell), nights: +(o.nights / N).toFixed(2), heroesLost: +(o.lost / N).toFixed(2), acts: Math.round(o.acts / N), stuck: o.stuck, home: got.map(g => +(g.reduce((a, b) => a + b, 0) / Math.max(1, g.length)).toFixed(1)).join(' '), poor: got.map(g => pc(g.filter(x => x < 5).length * N / Math.max(1, g.length))).join(' ') }; }
if (main) {
  const { crowd } = await import('./crowd.mjs'), one = Object.entries(plans), three = Object.keys(bargains);
  const out = await crowd([...one.flatMap(([, plan]) => [{ kind: 'one', plan }, { kind: 'one', plan: { ...plan, gifts: none } }]), ...three.map(bargain => ({ kind: 'three', bargain }))], N);
  console.log('One night'); one.forEach(([name], i) => console.log(name.padEnd(28), `wins ${out[i * 2].win}% with gifts, ${out[i * 2 + 1].win}% without. A hero is lost in ${out[i * 2].lostHero}%`));
  console.log('\nThree nights'); three.forEach((name, i) => console.log(name.padEnd(30), JSON.stringify(out[one.length * 2 + i])));
}
