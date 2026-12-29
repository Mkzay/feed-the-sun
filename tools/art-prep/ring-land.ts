/** Finds room for every house and tree of Ring 1 and keeps the answer, so the game doesn't have to. Run it after changing a place, a road or `layLand`:
 *  node tools/art-prep/ring-land.ts */
import { writeFileSync } from 'node:fs';
import { layLand } from '../../src/stage/carved/ring-plan.ts';
export const pack = () => Object.fromEntries(Object.entries(layLand()).map(([n, all]) => [n, all.map(b => [b.x, b.z, b.w, b.f].map(v => Math.round(v * 1000) / 1000))]));
if (process.argv[1]?.endsWith('ring-land.ts')) { const land = pack(); writeFileSync('src/stage/carved/art/ring-land.json', JSON.stringify(land) + '\n'); console.log(Object.entries(land).map(([n, a]) => `${n} ${a.length}`).join(', ')); }
