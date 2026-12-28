/** Which heroes are painted in pieces, so the game can show them as figures. This file stays free of the 3D code: the game needs the answer before a board has loaded. */
export const ART = import.meta.glob('./art/{ravener,bearer,lacuna,prism,warden,gambit,surety,lull,heir}.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const inPieces = (id: string) => `./art/${id}.webp` in ART;
