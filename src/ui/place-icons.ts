/** A carved sign for every place on the maps, drawn on a 40 by 40 grid. Order matches PLACES in content/text.ts. */
const line = (d: string, w = 2.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`, solid = (d: string) => `<path d="${d}" fill="currentColor"/>`, cut = (d: string, w = 1.6) => `<path class="cut" d="${d}" stroke-width="${w}"/>`;
const SIGNS: string[][] = [[],
  [ solid('M20 8c-5.500 1.500-6.500 8-7.300 14.500L10 26.500l20-.7-2.800-3.600C26.500 15.500 25.500 9.300 20 8zM17.500 28h5l-2.300 4z') + cut('M16 22q.5-7 3-10'),
    solid('M8 24.500 32 24l-4.500 7.500H12.300zM18.300 16h3.400l.8 8h-5z') + line('M20 14.500q-8-6-10 6M20 14.500q8-6 10 6', 2),
    solid('M7.500 20.500 15 11.500l7.500 9-.3 11H8zM23.500 23l5-5.500 5 6-.2 8H23.700z') + cut('M15 31.500v-6', 3) + cut('M28.600 31.500v-4', 2.200),
    solid('M6 14.500 34 14v5.500c-3.300.6-4.500 5-4.800 11.500h-3.700c0-10-11-10-11 0h-3.700C10.500 24.500 9.300 20 6 19.500z') + cut('M13 17h4M23 17h5'),
    solid('M8.500 15 20 7l11.500 7.700zM9.500 24l21-.4-.8 8.400H10.300z') + line('M12.500 14v11M27.500 14v11M20 14v7', 2.200) ],
  [ solid('M13.500 32.500 8.500 21l2.600-1.200 4 5.200-.6-14 2.700-.3 1.500 11L19.300 8h2.800l.6 13.500 2-11.500 2.700.5-.8 13 3.600-4.800 2.300 1.500-5.500 12.300z'),
    solid('M8.500 10h6v21.500h-6zM16 13h4.500v18.500H16zM22.500 11.500l5-1.500 5.500 20-5 1.500z') + cut('M8.500 14.500h6M16 27.500h4.500M24 16.500l5-1.500'),
    solid('M12 8.500 20 6l8 2.500V22h4v10h-4v-4H12v4H8V22h4z') + cut('M15 21h10M20 10v8'),
    solid('M6.500 24.500 34 22l-5.500 9-17 1zM20.500 8l8.500 12-8.500 1.200zM18 11v10.500l-7.500.8z') ,
    line('M20 33V19M20 25l-8-7M20 21l8-8M12.500 18.500 11 12M27 14l.5-6M20 19l-3-11M28 13l6 1M12 18l-5 1', 2.600) ],
  [ solid('M20 7.500c7 0 10 5.500 9.500 12.500S25 32.500 20 32.500 11 27 10.500 20 13 7.500 20 7.500z') + cut('M13.500 18q2.500 2.500 5 0M21.500 18q2.500 2.500 5 0M17 26.500h6M20 18.500v4', 1.900),
    line('M20 8v24M20 12q-10 0-10 10M20 12q10 0 10 10M20 18q-7 0-7 10M20 18q7 0 7 10', 2.300),
    solid('M23 6 13 18l5.500 3L12 34l15.500-16-6-3z'),
    solid('M11 32.500V13q9-9 18 0v19.500z') + cut('M20 9.500v23M17 21v2.500M23 21v2.500', 1.700),
    solid('M8.500 9h3v12h8v11h-2.600v-7.800h-5.600V32H8.500zM22.500 9h3v12h8v11h-2.600v-7.800h-5.600V32h-2.800z') ],
];
export const placeIcon = (depth: number, site: number) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/><g transform="translate(20 20) scale(.8) translate(-20 -20)">${SIGNS[depth]?.[site] ?? ''}</g></svg>`;
export const seal = (inner: string) => `<svg viewBox="0 0 40 40"><path class="seal" d="M20.500.8 32.800 5.700 39 18.600 34.500 32 21.200 39.200 7.300 35 .9 21.500 5.600 7.200z"/><g transform="translate(9 9) scale(.92)">${inner.replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
/** What a god's price leaves on a hero's portrait. */
export const SCAR: Record<string, string> = {
  V: '<svg viewBox="0 0 42 50" preserveAspectRatio="none"><path d="M0 50V36l4 8 4-10 5 11 4-12 5 12 4-11 5 10 4-10 4 9 3-8v15zM0 0h42v8l-4-7-4 9-5-9-5 10-4-10-5 9-4-9-5 8-3-8-3 7z" fill="currentColor"/></svg>',
  A: '<svg viewBox="0 0 42 50" preserveAspectRatio="none"><path d="M0 33q7-7 14 0t14 0 14 0M0 39.500q7-7 14 0t14 0 14 0M0 46q7-7 14 0t14 0 14 0" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>',
  I: '<svg viewBox="0 0 42 50"><path d="M33 12a17 19 0 1 0 3 21M29 17a11.500 13 0 1 0 1.500 14" fill="none" stroke="currentColor" stroke-width="2.600"/></svg>',
};
