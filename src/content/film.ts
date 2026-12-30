/** The opening film. Written by `python tools/film/cut.py game`: change the words and times there. */
export const FILM_LENGTH = 119.18;
/** What the narrator says, from which second, and for how long. */
export const FILM_LINES: { text: string; at: number; long: number }[] = [
  { at: 1.00, long: 8.97, text: 'There was always a dark beyond the edge of the world. It never troubled us, because we had the sun.' },
  { at: 11.27, long: 6.72, text: 'Then one day, in the middle of an ordinary morning, the sun went out.' },
  { at: 20.79, long: 8.35, text: 'And the dark began to move. It came in like a tide, and everyone it covered was gone.' },
  { at: 30.84, long: 10.71, text: 'Not even the gods could light the sun again. So each of them built a ring around our city, to hold the dark back, and ruled it as their own.' },
  { at: 42.75, long: 7.67, text: 'For a while, we were safe. Then one of the gods wanted to rule them all.' },
  { at: 52.02, long: 11.92, text: 'So they went to war. They broke each other, and they broke the farthest wall. The dark poured in, and took ring after ring.' },
  { at: 66.24, long: 8.58, text: 'Only the city was left, with no sun, and no gods to save it. So we built a sun of our own.' },
  { at: 76.52, long: 9.91, text: 'It burns gemstones. Feed it, and the dark backs away. Let it go hungry, and the dark comes for us too.' },
  { at: 88.03, long: 11.17, text: 'But the gems are out there, in the rings we lost. When the dark draws back, someone has to go and find them. Tonight, that’s you.' },
  { at: 101.80, long: 5.28, text: 'Be home before the dark is. And try to remember who you’re going home to.' },
];
/** When each shot begins. */
export const FILM_SHOTS = { '1a': 0.00, '1b': 5.70, '2a': 11.27, '2b': 18.17, '3a': 20.79, '3b': 26.29, '4a': 30.84, '4b': 34.34, '5a': 42.75, '5b': 46.75, '6a': 51.62, '6b': 56.12, '7a': 65.74, '7b': 71.94, '8a': 76.52, '8b': 79.52, '9a': 87.73, '9b': 93.93, '10a': 100.60, '10b': 104.30, '10c': 110.18 };
