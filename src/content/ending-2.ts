/** The end of Ring 2, "The morning bell". Written by `python tools/film/ending_2.py game`: change the words and times there. */
export const MORNING_LENGTH = 49.50;
export const MORNING_LINES: { text: string; at: number; long: number }[] = [
  { at: 1.40, long: 5.23, text: 'They came for one hour. Nobody ever told them the hour was over.' },
  { at: 13.20, long: 4.09, text: 'Then the morning bell rang, for the first time since the sun went out.' },
  { at: 20.40, long: 4.65, text: 'All along the ward, people sat up, and asked what day it was.' },
  { at: 42.20, long: 2.52, text: 'And Greta was there when Nell woke up.' },
];
/** When each shot begins. */
export const MORNING_SHOTS = { 'visit': 0.00, 'bell': 11.40, 'ward': 19.40, 'bridge': 34.20, 'nell': 40.80 };
/** When each of the seven lamps lights up. */
export const LAMPS_LIT = [25.40, 26.40, 27.40, 28.40, 29.40, 30.40, 31.40];
