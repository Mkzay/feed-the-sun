import { dismantlable, hero, legal, roadsOf, route, type BAction, type BState } from '../src/engine/board.ts';
import { endsOf, pathTo } from '../src/engine/board-map.ts';
/** How a computer player treats a shut road: it takes it apart when the way round is long and it wants to go that way, and walks round otherwise. */
export function roadsPlan(s: BState, plan: (s: BState) => BAction): BAction {
  const base = plan(s); if (base.type !== 'walk') return base; const at = hero(s, base.hero).at;
  for (const x of dismantlable(s, base.hero)) {
    const [a, b] = endsOf(x.road), over = a === at ? b : a; if ((pathTo(a, b, undefined, undefined, 1, roadsOf(s))?.length ?? 9) < 4) continue;
    const t = structuredClone(s); t.shut = t.shut!.filter(y => y.road !== x.road); const then = plan(t);
    if (then.type === 'walk' && then.hero === base.hero && route(t, base.hero, then.to)?.path[0] === over) return legal(s).find(q => q.type === 'dismantle' && q.hero === base.hero && q.road === x.road)!;
  }
  return base;
}
