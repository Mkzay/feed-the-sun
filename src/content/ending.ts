/** The end of Ring 1, "The line goes home". Written by `python tools/film/ending.py game`: change the words and times there. */
export const ENDING_LENGTH = 46.50;
export const ENDING_LINES: { text: string; at: number; long: number }[] = [
  { at: 1.30, long: 7.67, text: 'They had been waiting since the morning the sun went out. Nobody ever told them they could stop.' },
  { at: 10.60, long: 6.17, text: 'One by one, they remembered there was somewhere they had to be.' },
  { at: 32.20, long: 4.74, text: 'Tonight, there are nine windows lit in the Bread Harbour.' },
  { at: 38.60, long: 3.17, text: 'And the gate they were waiting for is open.' },
];
/** When each shot begins. */
export const ENDING_SHOTS = { 'queue': 0.00, 'leave': 10.40, 'door': 18.30, 'street': 22.40, 'gate': 37.60 };
/** When each of the nine windows lights up. */
export const WINDOWS_LIT = [23.30, 24.30, 25.30, 26.30, 27.30, 28.30, 29.30, 30.30, 31.30];
