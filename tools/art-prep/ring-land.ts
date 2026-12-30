/** Finds room for every house and tree of Rings 1, 2 and 3 and keeps the answer, so the game doesn't have to. Run it after changing a place, a road or `layLand`:
 *  node tools/art-prep/ring-land.ts */
import { writeFileSync } from 'node:fs';
import { layLand } from '../../src/stage/carved/ring-plan.ts';
import { layLand as layWard } from '../../src/stage/carved/ward-plan.ts';
import { layLand as layArchive } from '../../src/stage/carved/archive-plan.ts';
const kept = (land: ReturnType<typeof layLand>) => Object.fromEntries(Object.entries(land).map(([n, all]) => [n, all.map(b => [b.x, b.z, b.w, b.f].map(v => Math.round(v * 1000) / 1000))]));
export const pack = () => kept(layLand()), packWard = () => kept(layWard()), packArchive = () => kept(layArchive());
if (process.argv[1]?.endsWith('ring-land.ts')) for (const [file, land] of [['ring-land', pack()], ['ward-land', packWard()], ['archive-land', packArchive()]] as const) { writeFileSync(`src/stage/carved/art/${file}.json`, JSON.stringify(land) + '\n'); console.log(file, Object.entries(land).map(([n, a]) => `${n} ${a.length}`).join(', ')); }
