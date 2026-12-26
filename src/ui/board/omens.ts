import { seal } from '../place-icons.ts';
import type { OmenId } from '../../engine/types.ts';
/** The picture behind each omen. */
export const OMEN_ART: Record<OmenId, string> = { slow: 'opening-04-edge', restless: 'enemy-2', dark: 'opening-08-gate', tide: 'opening-01-bread', singing: 'enemy-3', jealous: 'market' };
/** A carved sign for each omen, on the same 40 by 40 grid as the places. */
const SIGN: Record<OmenId, string> = {
  slow: '<path d="M4 31c5-1 8-5 9-11C14.500 11 21 6.500 27.500 8.500c5 1.600 7.500 6 6 10-1.300 3.300-5.500 4.300-7.800 2 2.600.4 4.400-1 4.200-3.200-.3-2.600-3.600-4-6.700-2.600C18.500 16.800 18 24 23 28.500c3 2.500 7.500 3 13 2.500v4H4z" fill="currentColor"/>',
  restless: '<path d="M20 7c8 0 12 5.500 11.500 12.500-.3 4-2.500 5.500-4.500 6.500l-.6 6.500H13.600L13 26c-2-1-4.200-2.500-4.500-6.500C8 12.500 12 7 20 7z" fill="currentColor"/><path class="cut" d="M13 18.500l5 1.500M27 18.500l-5 1.500M17 32v-4M20 32.500V28M23 32v-4" stroke-width="2.600"/>',
  dark: '<path d="M14.500 11.500q0-6.500 5.500-6.500t5.500 6.500" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M11.500 11h17l2 4h-21zM10 31h20l1.500 4h-23z" fill="currentColor"/><path d="M12 15v16M28 15v16" stroke="currentColor" stroke-width="2.600"/><path d="M20 30v-5.500" stroke="currentColor" stroke-width="2.200"/><path d="M20 23.500c3-2.500-3-4 0-7" fill="none" stroke="currentColor" stroke-width="1.500"/>',
  tide: '<path d="M6 32c0-13 6-21 16-21 7 0 11 5 9.500 10.500-1 3.500-6 4.200-7 1 .8-3-3-4.500-5.500-1.500C16 25 18 29 24 32z" fill="currentColor"/><path d="M31 27l3 3.500-3 5-3-5z" fill="#fcdcab"/>',
  singing: '<path d="M20 8c-6 1.500-7 8-7.500 14L9.500 27h21l-3-5C27 16 26 9.500 20 8zM17.500 28.500h5L20 33z" fill="currentColor"/><path d="M7 11q-3 6 0 12M33 11q3 6 0 12" fill="none" stroke="currentColor" stroke-width="2.200"/>',
  jealous: '<path d="M8 9q12-4 24 0 1.500 14-12 24Q6.500 23 8 9z" fill="currentColor"/><path class="cut" d="M12 15.500l5.500 2.500M28 15.500l-5.500 2.500M15 25.500q5-3.500 10 0" stroke-width="2.200"/>',
};
export const omenSign = (o: OmenId) => seal(`<g transform="translate(-9.800 -9.800) scale(1.09) translate(9 9) scale(.92) translate(-9 -9)">${SIGN[o]}</g>`);
