/** Which heroes and enemies are painted in pieces, so the game can show them as figures. This file stays free of the 3D code: the game needs the answer before a board has loaded. */
export const ART = import.meta.glob('./art/{ravener,bearer,lacuna,prism,warden,gambit,surety,lull,heir}.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** The sheet each enemy's pieces are on. The names are the ones of their paintings. */
export const SHEET: Record<string, string> = { 'enemy-1': 'unnamed', 'enemy-1b': 'unnamed', 'enemy-1c': 'unnamed', 'guest-1': 'guest', 'guest-2': 'guests', 'guest-3': 'guests', 'turned-1': 'turned', 'turned-2': 'turned', 'turned-3': 'turned', 'boss-1': 'queue', 'ward-bearers': 'bearers', 'ward-nurse': 'nurse', 'ward-roller': 'roller', 'ward-boss': 'visiting', /* Ring 3 stand-in silhouettes until custom enemy sheets paint */ 'enemy-3': 'unnamed', ruler: 'unnamed', bookmark: 'turned', redacted: 'unnamed' };
export const FOE_ART = import.meta.glob('./art/{guest,foes/*}.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const foeSheet = (id: string) => FOE_ART[`./art/foes/${SHEET[id]}.webp`] ?? FOE_ART[`./art/${SHEET[id]}.webp`];
export const inPieces = (id: string) => `./art/${id}.webp` in ART || !!foeSheet(id);
