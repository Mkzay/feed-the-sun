import type { NameId } from './clues.ts';
/** What lives in Ring 2, by place. The rules for it are in board.ts, and the words are in content/ward.ts. */
const on = (...n: number[]) => n.map(i => `2:${i}`);
/** Where a Night Nurse wakes: wherever people sleep. */
export const NURSES = on(3, 7, 8, 9, 10, 11, 12, 13, 18, 25, 27);
/** Where a Bandage Roller wakes: wherever something was washed, mixed or wrapped. Everywhere else, it is the Procession. */
export const ROLLERS = on(14, 20, 22, 23, 24, 26, 28, 30, 33);
/** The seven people still asleep, each named after whoever is waiting for them at home. A name is all it takes to wake one. Each helps once. */
export type SleeperId = Exclude<NameId, 'greta' | 'stranger'>;
export const SLEEPERS: Record<SleeperId, { at: string; help: 'stop' | 'heal' | 'gems' }> = {
  edda: { at: '2:10', help: 'stop' }, joss: { at: '2:8', help: 'gems' }, pip: { at: '2:12', help: 'heal' }, wren: { at: '2:3', help: 'gems' }, hob: { at: '2:9', help: 'stop' }, cass: { at: '2:13', help: 'heal' }, dunn: { at: '2:27', help: 'stop' },
};
export const SLEEPER_IDS = Object.keys(SLEEPERS) as SleeperId[];
/** The three names to choose from, when the crew never found the right one: the right one and two others, always the same ones. */
export const guesses = (who: SleeperId): SleeperId[] => { const i = SLEEPER_IDS.indexOf(who), n = SLEEPER_IDS.length; return SLEEPER_IDS.filter((_, j) => j === i || j === (i + 2) % n || j === (i + 5) % n); };
/** Small jobs. Flowers go to somebody's bed, a cart goes back to the Cart Yard, three bells call the doctor, and three wards need their curtains opened. */
export const FLOWERS = '2:2', CARTS = on(16, 21, 23, 30), YARD = '2:5', BELLS = on(11, 4, 1), CURTAINS = on(7, 8, 9);
