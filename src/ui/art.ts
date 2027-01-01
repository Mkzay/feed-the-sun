import type { Stage } from '../stage/stage.ts';
/** Always a full address: a relative one inside a CSS variable is looked up next to the style sheet, which is in another folder once the game is built. */
const url = (name: string) => new URL(`${import.meta.env.BASE_URL}art/${name}.webp`, document.baseURI).href;
export const artUrl = url;
/** Close-up of a hero, god or enemy. */
export const faceUrl = (name: string) => url('face-' + name);
/** Climbing a rank changes a hero for good, and their picture with them. */
export const grownArt = (art: string, rank: number) => rank && GROWN.includes(art) ? art + '-grown' : art;
export const iconUrl = (card: string) => url(card.replace('card-', 'icon-'));
export const SCENES = ['title', 'title-tall', 'market', 'terrace-1', 'terrace-2', 'terrace-3', 'city', 'map-0', 'map-0-sea', 'map-0-tall', 'map-0-tall-sea', 'map-1', 'map-1-sea', 'map-2', 'map-2-sea', 'map-2-ward', 'map-2-ward-sea', 'map-3', 'map-3-sea'];
const FIGURES = ['ravener', 'bearer', 'lacuna', 'vessa', 'ansel', 'ilien', 'enemy-1', 'enemy-2', 'enemy-3', 'enemy-1b', 'enemy-1c', 'guest-1', 'guest-2', 'guest-3', 'turned-1', 'turned-2', 'turned-3', 'boss-1', 'boss-1-1', 'boss-1-2', 'boss-1-3', 'key-1', ...['lamplighter', 'baker', 'porter', 'canal', 'stage', 'watch'].map(n => 'find-' + n), 'hall', 'hall-tall', 'card-famine-spoon', 'card-plague-doctors-glove', 'card-marrows-blank-page', ...['cold-lens', 'master-key', 'six-sided-bone', 'brass-tally', 'stopped-watch', 'plumb-crown'].flatMap(n => ['card-' + n, 'icon-' + n]), 'board', 'face-ravener', 'face-bearer', 'face-lacuna', 'prism', 'warden', 'gambit', 'surety', 'lull', 'heir', 'face-prism', 'face-warden', 'face-gambit', 'face-surety', 'face-lull', 'face-heir', 'face-vessa', 'face-ansel', 'face-ilien', ...['maren', 'bram', 'tamsin', 'oswin', 'nora', 'simeon'].map(n => 'face-' + n), 'face-enemy-1', 'face-enemy-2', 'face-enemy-3', 'face-enemy-1b', 'face-enemy-1c', 'face-guest-1', 'face-guest-2', 'face-guest-3', 'face-turned-1', 'face-turned-2', 'face-turned-3', 'face-boss-1', 'icon-famine-spoon', 'icon-plague-doctors-glove', 'icon-marrows-blank-page'];
const GROWN = ['ravener', 'bearer', 'lacuna', 'prism', 'warden', 'gambit', 'surety', 'lull', 'heir'];
const kept: HTMLImageElement[] = [];
/** A picture that is drawn on the stage: opened away from the page's own work, so the page can go on. Revokes the blob URL after upload to avoid leaking CPU RAM. */
async function drawn(stage: Stage, name: string, img: HTMLImageElement) {
  const got = await fetch(url(name)); if (!got.ok) throw new Error(name); const file = await got.blob(), blobUrl = URL.createObjectURL(file); img.src = blobUrl;
  try { if (!stage.draws) return void await img.decode(); await stage.take(name, img, await createImageBitmap(file, { premultiplyAlpha: 'none' })); }
  finally { URL.revokeObjectURL(blobUrl); }
}
/** What lives in Ring 2. It is fetched once the gate to it is open, so nobody waits for it before. */
const WARD_ART = ['ward-bearers', 'ward-nurse', 'ward-roller', 'ward-boss', 'ward-boss-1', 'ward-boss-2', 'ward-boss-3', ...['ringer', 'laundry', 'driver', 'chute', 'back', 'ladder'].map(n => 'find-' + n), ...['edda', 'joss', 'pip', 'wren', 'hob', 'cass', 'dunn', 'greta', 'nell'].map(n => 'bed-' + n)]; let warding: Promise<void> | null = null;
export const loadWard = (stage: Stage) => warding ??= (async () => { for (const name of WARD_ART) { const img = new Image(); kept.push(img); try { await drawn(stage, name, img); } catch { console.error('Missing picture: ' + name); } } })();
/** What lives in Ring 3 (the Blank Archives). Lazy-loaded only once Ring 2's gate is open so phones keep low memory. */
const ARCHIVE_ART = ['archive-ruler', 'face-archive-ruler', 'archive-bookmark', 'face-archive-bookmark', 'archive-redacted', 'face-archive-redacted', 'archive-boss', 'face-archive-boss']; let archiving: Promise<void> | null = null;
export const loadArchive = (stage: Stage) => archiving ??= (async () => { for (const name of ARCHIVE_ART) { const img = new Image(); kept.push(img); try { await drawn(stage, name, img); } catch { console.error('Missing picture: ' + name); } } })();
/** Loads every picture before play starts, so nothing pops in later. */
export async function loadArt(stage: Stage, progress: (share: number) => void) {
  const all = [...SCENES, ...FIGURES, ...GROWN.flatMap(n => [n + '-grown', `face-${n}-grown`])]; let done = 0;
  await Promise.all(all.map(async name => {
    const img = new Image(); kept.push(img);
    try { await (SCENES.includes(name) || /^(enemy|guest|turned|boss)-/.test(name) ? drawn(stage, name, img) : (img.src = url(name), img.decode())); } catch { console.error('Missing picture: ' + name); }
    progress(++done / all.length);
  }));
  await stage.warm();
}
