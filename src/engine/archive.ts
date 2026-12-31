/** What lives in Ring 3 (the Blank Archives), by place. The rules live in board.ts, and the words live in content/archive.ts. */

/** The eight clerks and craftspeople whose Lost Name Cards lie in Ring 3 (never at 3:0, 3:40, or a local's spot 3:4/3:23/3:26). */
export type CardId = 'toma' | 'mira' | 'otto' | 'fenn' | 'sara' | 'corin' | 'nessa' | 'jules';

export const NAME_CARDS: Record<CardId, { at: string; help: 'gems' | 'heal' | 'lamp' }> = {
  toma: { at: '3:2', help: 'gems' },   // The Press Bakery
  mira: { at: '3:6', help: 'lamp' },   // The Drying Yard
  otto: { at: '3:11', help: 'gems' },  // The Stamp Office
  fenn: { at: '3:13', help: 'heal' },  // The Reading Garden
  sara: { at: '3:17', help: 'lamp' },  // The Tally House
  corin: { at: '3:24', help: 'heal' }, // The Torn Hall
  nessa: { at: '3:28', help: 'gems' }, // The Clerks' School
  jules: { at: '3:33', help: 'lamp' }, // The Ledger Hall
};

export const CARD_IDS = Object.keys(NAME_CARDS) as CardId[];

/** Ring 3 enemy homes (never 3:0, 3:40, locals 3:4/3:23/3:26, or Reading Lamps). All other Ring 3 places wake The Empty Ruler. */
export const BOOKMARKS = ['3:18', '3:22', '3:28', '3:34']; // Silent Library, Card House, Clerks' School, Register Vault
export const REDACTEDS = ['3:7', '3:10', '3:24', '3:32', '3:33']; // Rag House, Broadsheet Hall, Torn Hall, Record House, Ledger Hall

/** Ring 3 small job places (matching exact indices in content/archive.ts). */
export const PROOF_FROM = '3:9';  // The Proof House
export const PROOF_TO = '3:18';   // The Silent Library
export const ECHO_SPOT = '3:20';  // The Echo Booth
export const TRAY_SPOT = '3:22';  // The Card House
export const SLIP_FROM = '3:32';  // The Record House
export const SLIP_TO = '3:0';     // The Gatehouse
