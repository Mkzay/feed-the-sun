/** The rings that stand as carved boards. One board code draws all of them, and everything that differs between them is here. */
import * as one from './ring-plan.ts'; import * as two from './ward-plan.ts'; import * as three from './archive-plan.ts';
import { ARCHIVE, WARD } from '../../engine/board.ts'; import { BUILD } from './builds.ts'; import { WARD_BUILD } from './ward-builds.ts'; import { ARCHIVE_BUILD } from './archive-builds.ts';
import LAND from './art/ring-land.json'; import WARD_LAND from './art/ward-land.json'; import ARCHIVE_LAND from './art/archive-land.json';
type XZ = one.XZ; type Round = { x: number; z: number; r: number };
export interface Plan {
  ids: string[]; spot: Record<string, XZ>; city: Round; ring: Round; /** The edge of the light on a calm night. */ outside: number;
  main: XZ[]; roads: XZ[][]; canals: XZ[][]; stands: typeof one.STANDS; build: typeof BUILD; farOut(p: XZ): number; land: Record<string, [number, number, number, number][]>;
  /** Every painting this board needs. */ art: Record<string, string>;
  /** Patches of grass: x, z and how wide. */ grass: [number, number, number][];
  /** The middle and the size of the painted ground, in metres. */ ground: { mid: number; size: number };
  /** Pieces in the inner and the outer wall. */ walls: [number, number]; /** Metres across the screen for the whole board: wide, and upright. */ full: [number, number]; /** Metres it needs from top to bottom, for very wide screens. */ tall: number;
  /** Where the sun hangs behind the inner wall, and how large. */ sun: { z: number; size: number }; /** How fast the sunlight fades with the distance. Below 1 is slower. */ fade: number;
  /** Places with a ward lamp the heroes can light. */ lanterns: string[];
  /** The beds hold water, and roads cross them on bridges. */ water: boolean; /** The dividing ways are wide, flat iron-railed Book-Cart Ways (no water, no ditches, no bridges). */ rails?: boolean; /** Temporary stand-in art names used only when a custom cutout isn't painted yet. */ alias?: Record<string, string>; /** The colour the paintings are lit with. */ light: [number, number, number];
}
const pictures = (all: Record<string, unknown>) => all as Record<string, string>;
export const RING_ONE: Plan = { ids: one.IDS, spot: one.SPOT, city: one.CITY, ring: one.RING, outside: one.OUTSIDE, main: one.MAIN, roads: one.roads, canals: one.canals, stands: one.STANDS, build: BUILD, farOut: one.farOut, land: LAND as unknown as Plan['land'],
  art: pictures(import.meta.glob(['./art/*.webp', './art/market/{home1,home2,home3,home4,A,I,K,N,T,V,crates,barrels,banner}.webp'], { eager: true, query: '?url', import: 'default' })),
  grass: [[-90, 6, 44], [-76, 56, 30], [86, 10, 44], [80, 60, 34], [-54, -22, 24], [60, -22, 24], [-78, -62, 58], [78, -62, 58], [0, -104, 40], [-44, 80, 18], [48, 84, 20], [-34, 26, 13], [30, 34, 15], [58, 38, 12], [-60, 34, 12], [16, 62, 11], [-18, 56, 10]],
  ground: { mid: 14, size: 272 }, walls: [14, 50], full: [226, 196], tall: 92, sun: { z: 0, size: 1.33 }, fade: 1, lanterns: [], water: false, light: [1.62, 1.5, 1.3] };
export const WARD_TWO: Plan = { ids: two.IDS, spot: two.SPOT, city: two.CITY, ring: two.RING, outside: two.OUTSIDE, main: two.MAIN, roads: two.roads, canals: two.canals, stands: two.STANDS, build: WARD_BUILD, farOut: two.farOut, land: WARD_LAND as unknown as Plan['land'],
  art: pictures(import.meta.glob(['./art/ward/*.webp', './art/{ground,wall,sun,city,lamp,fence,oak,birch,pine,tree,willow,hedge,rocks,rubble,house,ravener,guest}.webp', './art/market/{home1,home2,home3,home4}.webp'], { eager: true, query: '?url', import: 'default' })),
  grass: [[-52, -4, 22], [-34, 30, 16], [40, 2, 20], [30, 26, 14], [66, -30, 30], [-70, -34, 26], [-92, 6, 30], [-64, 44, 26], [-30, 62, 18], [26, 56, 18], [58, 40, 24], [92, -8, 30], [-116, 12, 28], [-84, 70, 26], [-28, 96, 16], [38, 94, 18], [84, 66, 26], [118, 8, 30], [-100, -60, 60], [100, -60, 60], [0, -150, 60]],
  ground: { mid: 6, size: 316 }, walls: [22, 62], full: [364, 246], tall: 196, sun: { z: -34, size: 1.62 }, fade: .8, lanterns: WARD.lamps, water: true, light: [1.5, 1.52, 1.4] };
/** Ring 3, the Blank Archives. Only loads shared props it actually uses (no hero/guest atlases) to keep phone VRAM lean. */
export const ARCHIVE_THREE: Plan = { ids: three.IDS, spot: three.SPOT, city: three.CITY, ring: three.RING, outside: three.OUTSIDE, main: three.MAIN, roads: three.roads, canals: three.canals, stands: three.STANDS, build: ARCHIVE_BUILD, farOut: three.farOut, land: ARCHIVE_LAND as unknown as Plan['land'],
  art: pictures(import.meta.glob(['./art/archive/*.webp', './art/{ground,wall,sun,city,lamp,fence,birch,pine,tree,hedge,rocks,rubble,cart,hay}.webp', './art/ward/{wardhome,wardhut,wardrow}.webp'], { eager: true, query: '?url', import: 'default' })),
  alias: {
    // Temporary woodcut stand-ins for archive-11..23 (image-gen quota hit). Replaced automatically as soon as each custom PNG is cut by carved_stage.py.
    echobooth: 'papermill', copyistsinn: 'printersrow', cardhouse: 'papermill', bindingloft: 'raghouse', tornhall: 'dryingyard',
    maphouse: 'silentlibrary', watchmanslodge: 'papermill', binderscottages: 'clerkscottages', clerksschool: 'stampoffice',
    deedcellars: 'glueboiler', waxhouse: 'pressbakery', sortingbarn: 'cartdepot', recordhouse: 'stampoffice', ledgerhall: 'proofhouse',
    registervault: 'gatehouse', archivisthouse: 'bookshop', oldoffice: 'threadshop', doortonothing: 'gatehouse',
    namestones: 'indexrotunda', lanternshed: 'broadsheethall', archivegate: 'readinggarden',
    archrow: 'wardrow', archhome: 'wardhome', archhut: 'wardhut', bookcart: 'cart', paperstack: 'hay', ironpost: 'lamp',
  },
  grass: [[-60, -8, 22], [58, -10, 22], [-96, 16, 26], [96, 12, 26], [-116, 62, 22], [116, 60, 22], [-50, 92, 18], [52, 92, 18], [-104, -64, 58], [104, -64, 58], [0, -158, 56]],
  ground: { mid: 8, size: 344 }, walls: [24, 68], full: [394, 268], tall: 212, sun: { z: -38, size: 1.68 }, fade: .74, lanterns: ARCHIVE.lamps, water: false, rails: true, light: [1.46, 1.44, 1.52] };
