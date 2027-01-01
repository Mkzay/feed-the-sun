/** Everything Ring 3 says. The Blank Archives is a district whose trade was books, printing, names and records. */
import type { CardId } from '../engine/archive.ts';

export const ARCHIVE_BOSS = {
  name: 'The Unread Index', art: 'archive-boss', line: 'A bowed head archivist whose back has grown into a crooked tower of card drawers, breathing out swirling ribbons of blank paper.',
  wakes: 'At the Archive Gate, the drawers rattle open. Something has heard the key.',
  hit: ['A top drawer slams shut, and the drifting paper slows.', 'A row of cards settles flat and quiet.', 'Another drawer clicks home, flush with the wood.', 'One side of the swirling paper drops to the cobbles.'],
  steps: 'The top drawers rattle shut. Nearby unpinned streets shimmer, and The Redacted unfolds beside the gate.',
  asks: '“Who is missing?” Every hero at the gate gives a gem, or is pushed back a place.',
  met: (who: string) => `“Who is missing?” ${who}’s name card glows warm beside the gate. A drawer clicks shut on its own.`,
  falls: 'The last drawer clicks shut. Only one warm card lies in the centre, with a name written on it at last.',
};
/** The stranger from the back of Ring 1's bread queue, waiting at Ring 2's open gate. */
export const BRYN = {
  kicker: 'At the gate to Ring 3',
  title: 'The stranger has a question',
  says: '“You found everybody’s name in the queue. You woke everybody in the Ward. Mine is still out there, in the Blank Archives — filed in a drawer nobody opened. Would you look?”',
  how: 'Edda adds one warning: out there, if you don’t pin a street down or light it, it forgets what it was right beside you.',
};
/** The eight Lost Name Cards hidden across Ring 3. */
export const NAME_CARD: Record<CardId, { name: string; role: string; story: string; helpText: string }> = {
  toma: { name: 'Toma', role: 'Press baker', story: '“Left the rolls in the brick oven so the printers could eat on the night shift.”', helpText: 'You find 2 gems tucked under the card.' },
  mira: { name: 'Mira', role: 'Sheet hanger', story: '“Pinned clean pages out before dawn, so the whole yard stayed bright.”', helpText: 'A nearby Reading Lamp catches flame for free.' },
  otto: { name: 'Otto', role: 'Stamp clerk', story: '“Pressed the wax seal so gently it never broke on the walk home.”', helpText: 'You find 2 gems sealed inside the fold.' },
  fenn: { name: 'Fenn', role: 'Garden reader', story: '“Read the paper aloud on the stone benches when nobody else wanted to sit alone.”', helpText: 'Everyone here breathes easier and heals 2.' },
  sara: { name: 'Sara', role: 'Tally keeper', story: '“Kept a lantern lit for whoever came in late along the flat rails.”', helpText: 'A nearby Reading Lamp catches flame for free.' },
  corin: { name: 'Corin', role: 'Rafter mender', story: '“Tied every loose sheet down against the wind before the light went.”', helpText: 'You mend up and heal 2 health.' },
  nessa: { name: 'Nessa', role: 'School clerk', story: '“Taught every apprentice to write their own name first, before anyone else’s.”', helpText: 'You find 2 gems inside the chalk box.' },
  jules: { name: 'Jules', role: 'Ledger hand', story: '“Left the lamp trimmed beside the last drawer, ready for whoever looked next.”', helpText: 'A nearby Reading Lamp catches flame for free.' },
};
/** Tonight's small jobs in Ring 3, once they are done. */
export const ARCHIVE_JOBS = {
  lamps3: 'Three Reading Lamps glow along the rails. The district remembers its shape.',
  proof: 'You lay the damp galley proof on the reading table. The lead type holds fast.',
  echo: 'You listen inside the Echo Booth. A soft voice reads back one street that had slipped.',
  tray: 'You slide the spilled tray back into its slot. The Reading Courts stay steady for two rounds, and a Lost Slip lies inside.',
  slip: 'You bring the stray name slip back to the Gatehouse. One clerk is home on the list again.',
};
/** Marks drawn beside Ring 3 places. */
export const ARCHIVE_MARK = {
  card: '<svg viewBox="0 0 40 40"><rect x="7" y="10" width="26" height="20" rx="2"/><path class="ln" d="M12 17h16M12 23h10"/></svg>',
  vault: '<svg viewBox="0 0 40 40"><rect x="9" y="8" width="22" height="24" rx="2"/><path class="ln" d="M15 20h10M20 15v10"/></svg>',
  pinned: '<svg viewBox="0 0 40 40"><path d="M20 5l6 10h-4v14l-2 6-2-6V15h-4z"/></svg>',
  unlit: '<svg viewBox="0 0 40 40"><path d="M12 15h16l3 18H9z"/><path class="ln" d="M13 14q7-13 14 0"/></svg>',
  shining: '<svg viewBox="0 0 40 40"><path d="M12 15h16l3 18H9z"/><path class="ln" d="M13 14q7-13 14 0"/><path class="fl" d="M20 18q6 6 0 12-6-6 0-12z"/></svg>',
};
export type ArchiveMark = keyof typeof ARCHIVE_MARK;
export const ARCHIVE_SAYS: Record<ArchiveMark, string> = {
  card: 'A Lost Name Card lies here',
  vault: 'A Fading Vault stands here',
  pinned: 'Pinned still for the night',
  unlit: 'Light the Reading Lamp to hold this street still and reveal this third’s vault',
  shining: 'A Reading Lamp shines on this place tonight',
};
const line = (d: string, w = 2.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`, solid = (d: string) => `<path d="${d}" fill="currentColor"/>`, cut = (d: string, w = 1.8) => `<path class="cut" d="${d}" stroke-width="${w}"/>`;
const sign = (inner: string) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/><g transform="translate(20 20) scale(.8) translate(-20 -20)">${inner}</g></svg>`;
/** In the order of the 41 places on Ring 3: see content/world.ts for where each one stands. */
export const ARCHIVE_PLACES: { name: string; look: string; icon: string }[] = ([
  ['The Gatehouse', 'The outer glow still reaches the threshold stones here.', solid('M8 33V16l12-8 12 8v17z') + cut('M15 33V21a5 5 0 0 1 10 0v12', 2.2)],
  ['Printers’ Row', 'Narrow homes leaned together, ink still dried on every doorstep.', solid('M5 33V15l5-5 5 5v18zM15 33V13l5-5 5 5v20zM25 33V16l5-5 5 5v17z') + cut('M10 33v-6M20 33v-6M30 33v-6', 1.8)],
  ['The Press Bakery', 'The brick oven is cold, with a tray of small rolls left inside.', solid('M8 32V20c0-10 24-10 24 0v12z') + cut('M15 32v-6q5-5 10 0v6', 2)],
  ['The Ink Mill', 'Three wide wooden vats, dried smooth to a mirror of black.', line('M12 22a6 4 0 1 1-.1 0M28 22a6 4 0 1 1-.1 0M20 13a6 4 0 1 1-.1 0', 2.4) + line('M6 22v7q6 5 12 0v-7M22 22v7q6 5 12 0v-7', 2.2)],
  ['The Type Foundry', 'Rows of lead letters cast blank, with no faces cut on them.', solid('M5 33V17l8-5v5l8-5v5l8-5v21z') + solid('M29 7h4v12h-4z')],
  ['The Paper Mill', 'Its louvered vents still rattle softly in the dry air.', solid('M13 33V12l7-5 7 5v21z') + cut('M16 16h8M16 20h8M16 24h8', 2)],
  ['The Drying Yard', 'Clean white sheets hang in neat rows, and not one holds a word.', line('M8 8v26M20 8v26M32 8v26', 2.2) + solid('M10 11h8v14h-8zM22 13h8v14h-8z')],
  ['The Rag House', 'Giant bales of white cloth wait under the timber hoist.', solid('M8 20h12v12H8zM21 22h11v10H21z') + line('M6 15l14-8 14 8M20 15v5', 2.4)],
  ['The Glue Boiler', 'Three round vents sit quiet over a cold stone kettle.', solid('M9 19h22v14H9z') + solid('M12 10h4v9h-4zM18 8h4v11h-4zM24 11h4v8h-4z')],
  ['The Proof House', 'Galley trays still lie clamped in the press, waiting for ink.', solid('M6 18h28v15H6zM13 12h14v6H13z') + cut('M11 24h18', 2)],
  ['The Broadsheet Hall', 'A curved glass roof over long empty sorting tables.', line('M6 32V20a14 12 0 0 1 28 0v12zM13 11v21M20 8v24M27 11v21M6 22h28', 2.2)],
  ['The Stamp Office', 'A round stone seal over the door, worn completely smooth.', solid('M7 18h26v3H7zM9 21h4v11H9zM18 21h4v11h-4zM27 21h4v11h-4zM7 31h26v3H7z') + line('M16 12a4 4 0 1 1-.1 0', 2.4)],
  ['The Cart Depot', 'Empty book-carts parked side by side along the iron spur.', line('M5 13h30v5H5zM8 18v14M32 18v14', 2.4) + solid('M12 24h16v6H12z') + line('M15 31a3 3 0 1 1-.1 0M25 31a3 3 0 1 1-.1 0', 2)],
  ['The Reading Garden', 'Stone benches in an open ring, dusted with blank paper.', line('M20 12a12 10 0 1 1-.1 0', 2.2) + solid('M11 20h18v4H11z') + line('M20 18v-8M20 14l-5-4M20 14l5-4', 2.2)],
  ['Clerks’ Cottages', 'Low whitewashed homes with small fenced yards and quiet doors.', solid('M6 32V19l8-6 8 6v13zM21 32V21l7-5 6 5v11z') + cut('M14 32v-6M28 32v-5', 2)],
  ['The Bookshop', 'Wooden bins outside still hold clean empty notebooks.', solid('M7 14h26v19H7z') + line('M5 14h30l-2-5H7z', 2.4) + cut('M12 22h16M20 22v11', 2)],
  ['The Thread & Leather Shop', 'Spools of binding twine line the shelf beside folded hides.', solid('M9 11h22v4H9zM12 15h16v13H12zM9 28h22v4H9z') + cut('M12 19h16M12 24h16', 1.8)],
  ['The Tally House', 'Its stepped stone roof faces the flat rails in silence.', solid('M12 17h16l5 6H7zM16 11h8l4 6H12zM10 23h20v10H10z') + cut('M15 33v-6M25 33v-6', 2)],
  ['The Silent Library', 'The books are blank now. They were not blank before.', solid('M8 21a12 11 0 0 1 24 0zM9 21h22v12H9z') + cut('M20 10v11M15 33v-7h10v7', 2)],
  ['The Index Rotunda', 'Broken concentric rings are carved right into the open stone floor.', line('M8 16h24M10 16v17M17 16v17M23 16v17M30 16v17', 2.4) + line('M8 16q12-10 24 0', 2.6)],
  ['The Echo Booth', 'One narrow wooden booth, with room enough for a single voice.', solid('M13 13l7-5 7 5v20H13z') + cut('M17 19h6v9h-6z', 1.8)],
  ['The Copyists’ Inn', 'A lantern still hangs crooked beside the courtyard porch.', solid('M5 15h10v18H5zM25 15h10v18H25zM15 21h10v12H15z') + cut('M9 22h2M29 22h2M20 33v-6', 2)],
  ['The Card House', 'Tall, narrow, and lined floor to ceiling with empty drawers.', solid('M13 7h14v27H13z') + cut('M16 12h8M16 18h8M16 24h8M16 30h8', 2)],
  ['The Binding Loft', 'Outside stairs climb past a pulley hung with loose thread.', solid('M9 12h22v14H9z') + line('M12 26v8M20 26v8M28 26v8M31 14l4 8', 2.4)],
  ['The Torn Hall', 'Only the timber ribs remain, catching drifting white sheets.', line('M8 33V17l12-9 12 9v16M8 17h24M20 8v25M14 13v20M26 13v20', 2.4)],
  ['The Map House', 'A glass lantern tops its stone walls, looking over the rail lines.', solid('M9 20l11-7 11 7v13H9z') + line('M15 13v-5h10v5', 2.4) + cut('M14 24h12', 2)],
  ['The Watchman’s Lodge', 'An open belfry stands above the crossing of the lower rails.', solid('M13 17h14v17H13z') + line('M13 17l7-8 7 8M20 12v4', 2.6)],
  ['Binders’ Cottages', 'Warm wooden porches face the rails where carts used to roll.', solid('M6 32V20l10-8 10 8v12zM22 21h12v11H22z') + cut('M11 26h10M16 26v6', 2)],
  ['The Clerks’ School', 'The bell hangs still above desks wiped completely clean.', solid('M6 19 20 11l14 8v14H6z') + solid('M17 6h6v5h-6z') + cut('M12 25h4M24 25h4M20 33v-6', 2)],
  ['The Deed Cellars', 'Two arched doors set deep inside a low mound of earth.', solid('M5 32q15-20 30 0z') + cut('M14 32v-6a3 3 0 0 1 6 0v6M23 32v-5a2.5 2.5 0 0 1 5 0v5', 2)],
  ['The Wax House', 'A faint sweet smell hangs around its narrow roof hood.', solid('M8 23l12-10 12 10zM12 23h16v10H12z') + line('M20 13V7', 2.8)],
  ['The Sorting Barn', 'Wide double doors stand open over rows of empty crates.', solid('M6 33V20l5-8 9-5 9 5 5 8v13z') + cut('M15 33V22h10v11M20 22v11', 2)],
  ['The Record House', 'Tall stone columns guard a hall filled with blank ledgers.', solid('M5 13h30v5H5zM7 18h4v12H7zM14 18h4v12h-4zM22 18h4v12h-4zM29 18h4v12h-4zM5 30h30v4H5z')],
  ['The Ledger Hall', 'Stepped gables rise high above an arched attic hoist.', solid('M10 33V16h4v-4h4V8h4v4h4v4h4v17z') + cut('M20 13v5M16 25h8v8h-8z', 2)],
  ['The Register Vault', 'Thick stone corners braced round one small iron door.', solid('M8 10h24v23H8z') + cut('M16 33v-10a4 4 0 0 1 8 0v10M11 15h18', 2.2)],
  ['The Archivist’s House', 'A quiet fenced cottage with a single tree in the garden.', solid('M8 32V19l11-7 11 7v13zM6 21h5v11H6z') + cut('M19 32v-6', 2)],
  ['The Old Office', 'A crooked chimney leans above a tiny sagging roof.', solid('M9 21l20-4 2 16H9z') + line('M16 18l-2-8', 3) + cut('M18 25h6v8h-6z', 2)],
  ['The Door to Nothing', 'It stands completely alone, locked from the other side.', line('M11 34V11a9 5 0 0 1 18 0v23', 3) + solid('M14 12h12v22H14z') + cut('M23 23a1.5 1.5 0 1 1-.1 0', 1.8)],
  ['The Name Stones', 'Tall stones stand in a ring. Every face is scraped blank.', solid('M7 32V20l3-4 3 4v12zM16 33V13l4-4 4 4v20zM27 32V19l3-4 3 4v13z')],
  ['The Lantern Shed', 'Dozens of brass lamps crowd inside the glass gazebo.', line('M8 18l12-8 12 8zM10 18v15M30 18v15M8 33h24', 2.2) + solid('M17 20h6l1 8h-8z')],
  ['The Archive Gate', 'Three stone lecterns face the shut gate, holding blank sheets.', line('M9 33V17a11 11 0 0 1 22 0v16', 3.4) + line('M20 33V8M14 33V13M26 33V13', 2)],
] as [string, string, string][]).map(([name, look, icon]) => ({ name, look, icon: sign(icon) }));
/** Ambient sound tags for all 41 Ring 3 places. */
export const ARCHIVE_VOICE = ['stone', 'wind', 'fire', 'water', 'stone', 'creak', 'page', 'wind', 'fire', 'page', 'glass', 'stone', 'creak', 'wind', 'creak', 'page', 'creak', 'stone', 'page', 'stone', 'page', 'creak', 'page', 'creak', 'wind', 'glass', 'toll', 'creak', 'toll', 'stone', 'fire', 'creak', 'stone', 'page', 'stone', 'wind', 'creak', 'stone', 'stone', 'glass', 'toll'];
