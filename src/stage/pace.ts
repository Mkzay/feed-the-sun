/** How far the picture is turned down when a device can't keep up. The extras go first, and the map always stays sharp enough to read. */
const STEPS = [{ less: 0, sharp: 1 }, { less: 1, sharp: 1 }, { less: 2, sharp: .9 }, { less: 3, sharp: .8 }];
/** One look at how it is going, in frames. */
const LOOK = 120;
/** Good looks in a row before the picture comes back up. It doubles each time that turns out to be too soon. */
const PATIENCE = 4, MOST = 128;
export class Pace {
  private step = 0; private frames = 0; private slow = 0; private good = 0; private wait = PATIENCE; private tried = false;
  get less() { return STEPS[this.step].less; }
  get sharp() { return STEPS[this.step].sharp; }
  /** The player chose another setting, so everything starts at its best again. */
  reset() { this.step = this.frames = this.slow = this.good = 0; this.wait = PATIENCE; this.tried = false; }
  /** Hears how long one frame took, in seconds. Says yes when the picture has to be set up again. */
  frame(dt: number): boolean {
    this.frames++; if (dt > .023) this.slow++; if (this.frames < LOOK) return false;
    const bad = this.slow / this.frames; this.frames = this.slow = 0;
    if (bad > .58) { this.good = 0; if (this.tried) { this.wait = Math.min(MOST, this.wait * 2); this.tried = false; } if (this.step >= STEPS.length - 1) return false; this.step++; return true; }
    if (bad > .15) { this.good = 0; return false; }
    if (++this.good < this.wait) return false; this.good = 0; this.tried = this.step > 0; if (!this.step) { this.wait = PATIENCE; return false; } this.step--; return true;
  }
}
