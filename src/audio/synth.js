/* All music and sound is made here in code: no recordings, nothing to license. */
import { createEngine } from './instruments.js';
import { createMusic } from './music.js';
import { createSfx } from './sfx.js';
import { createOpening, OPENING_SCENES } from './opening.js';

export { OPENING_SCENES };

export function makeAudio(c) {
  const eng = createEngine(c);
  const musicEngine = createMusic(eng);
  const sfxEngine = createSfx(eng);
  const openingEngine = createOpening(eng);

  return {
    c: eng.c,
    out: eng.out,
    scene: musicEngine.scene,
    schedule: musicEngine.schedule,
    musicStatus: musicEngine.status,
    volume: eng.volume,
    duck: eng.duck,
    L: eng.L,
    play: sfxEngine.play,
    names: sfxEngine.names,
    variants: sfxEngine.variants,
    lastVariant: sfxEngine.lastVariant,
    opening: openingEngine.start,
    openingStop: openingEngine.stop,
    openingScenes: OPENING_SCENES,
    buses: {
      music: eng.music,
      effects: eng.effects,
      amb: eng.amb,
      wetM: eng.wetM,
      wetE: eng.wetE,
      openingMusic: eng.openingMusic,
      openingFx: eng.openingFx,
    },
  };
}
