"""The end of Ring 2: "The morning bell". Uses everything in ending.py, with its own pictures, times and noises.

    python tools/film/ending_2.py shot  <work folder> <visit|bell|ward|bridge|nell>   draws one shot (they can be drawn at the same time)
    python tools/film/ending_2.py sheet <work folder>                                 moments of every shot in one picture, to look at
    python tools/film/ending_2.py look  <work folder> 12.4 25.0                       full pictures of single moments
    python tools/film/ending_2.py game  <work folder>                                 the film, the voice and the music in public/film, and the times in src/content/ending-2.ts

The narrator's lines are art/source/film/voice/end2-1.wav to end2-4.wav. A shot takes a clip from art/source/film/end2-<shot>.mp4 when there is one."""
import sys, os, math, subprocess
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import cut, ending as E
from cut import W, H, FPS, PW, PH, FULL, CLIPS, ROOT, ramp, flicker, camera, warm, noise

E.NAME, E.VOICE = 'ending-2', 'end2'
if os.environ.get('DRAFT'): FULL = E.FULL = os.environ['DRAFT'] + '/'  # other pictures, to try something out
E.LINES = [('They came for one hour. Nobody ever told them the hour was over.', 1.4), ('Then the morning bell rang, for the first time since the sun went out.', 13.2),
           ('All along the ward, people sat up, and asked what day it was.', 20.4), ('And Greta was there when Nell woke up.', 42.2)]
E.SHOTS = {'visit': (0, 11.4), 'bell': (11.4, 19.4), 'ward': (19.4, 34.2), 'bridge': (34.2, 40.8), 'nell': (40.8, 49.5)}
E.TOTAL = 49.5
E.MELT = {'bell': .5, 'ward': 1.1, 'bridge': 1.3, 'nell': 1.4}
E.MUSIC = [(0, 1.0), (93.4, 19.0)]
STRIKES = [11.75, 14.4, 16.9] + [19.3 + 2.5 * k for k in range(7)]  # the bell, each time it is all the way to the right in the clip; it goes on, farther and farther away, over the ward and the bridge
#        whose lamp, from the nearest bed to the farthest: the lamp, the person, how far its light reaches (on the painting, 838 wide)
LAMPS = [((98, 165), (105, 270), 175), ((740, 165), (735, 290), 175), ((217, 160), (205, 225), 120), ((630, 160), (630, 220), 120), ((288, 165), (290, 222), 84), ((563, 168), (552, 225), 84), ((345, 185), (338, 208), 62)]
E.LIT = [25.4 + k * 1.0 for k in range(7)]
K = PW / 838
WAKES, OPEN = 8.2, 1.8  # in Nell's clip the child falls asleep. So it runs backwards from WAKES to OPEN, and then forwards again: Nell wakes up and stays awake
yy, xx = cut.yy, cut.xx


def picture(name): return np.asarray(Image.open(FULL + name + '.png').convert('RGB').resize((PW, PH), Image.LANCZOS), np.float32) / 255


def moved(img, dx, dy): at = [np.clip(yy + dy, 0, PH - 1), np.clip(xx + dx, 0, PW - 1)]; return np.stack([map_coordinates(img[..., c], at, order=1) for c in range(3)], -1)


def clip(name, S):
    """A clip by Gemini, one frame after the other, if there is one."""
    f = f'{CLIPS}end2-{name}.mp4'
    if 'clip' not in S:
        S['clip'] = None
        if os.path.exists(f):
            raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-an', '-t', '9.9', '-vf', f'fps={FPS},scale={PW}:{PH}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); S['clip'] = np.frombuffer(raw, np.uint8).reshape(-1, PH, PW, 3)
    return S['clip']


# ------------------------------------------------------------------ the visitors, as in ending.py: one sheet, and each one's people

GONE = [(2.9, 4.7), (5.0, 6.8), (7.1, 8.9)]


def visit(t, d, S={}):
    """The light finds a bed, and hands, and then the ones they belong to. One group after another lets go."""
    if not S:
        s = 1.0; CW, CH = E.CW, E.CH; floor = np.zeros((CH, CW, 3), np.float32); S['f'] = []
        for name in ('ward-boss', 'ward-boss-1', 'ward-boss-2', 'ward-boss-3'):
            im = np.asarray(Image.open(FULL + name + '.png').convert('RGB').resize((CW, CH), Image.LANCZOS), np.float32) / 255; S['f'].append(E.shiver(np.clip(im - .025, 0, 1) * 1.03))
        S['n'] = np.asarray(Image.fromarray((noise(5, 9) * 255).astype(np.uint8)).resize((CW, CH), Image.BICUBIC), np.float32)[..., None] / 255
    k = int(t * 5) % 3; fr = S['f'][0][k]
    for (a, b), nxt in zip(GONE, S['f'][1:]):
        q = np.clip((t - a) / (b - a), 0, 1)
        if q <= 0: break
        side = np.abs(E.X / E.CW - .5)[..., None]; go = np.clip((q * 1.5 - S['n'] * .5 - (.5 - side) * .3) / .55, 0, 1); go = go * go * (3 - 2 * go); part = np.clip(np.abs(fr - nxt[k]).max(-1, keepdims=True) * 6, 0, 1)
        fr = fr * (1 - go) * (1 + part * math.sin(math.pi * min(1, q * 1.25)) * (E.WARM * 1.4 - .9) if q < .8 else 1) + nxt[k] * go
    lamp = E.light(896, 640 - 90 * ramp(t, .8, 3), 420 + 620 * ramp(t, .5, 3.2) - 330 * ramp(t, 7, 11)) * ramp(t, .1, 1.6) * flicker(t, 1, .10); p = ramp(t, 0, d + .5)
    return fr * lamp * (E.WARM * .5 + .5) * 1.3 * (1 - .75 * ramp(t, d - 1.3, d + .3)), (.5 - .015 * p, .5 + .03 * p, 1.02 + .24 * p)


# ------------------------------------------------------------------ the four paintings

def rung(now): return [now - a for a in STRIKES if now >= a]


def bell(t, d, S={}):
    """It is dark. Then the bell swings, and every stroke throws a little more light."""
    c = clip('bell', S)
    if 'f' not in S and c is None: S['f'] = E.paint('film-2-bell'); S['w'] = np.exp(-(((xx - 476 * K) / (122 * K)) ** 4 + ((yy - 196 * K) / (140 * K)) ** 4))
    since = rung(t + E.SHOTS['bell'][0]); hit = math.exp(-since[-1] * 2.4) if since else 0; up = ramp(t, .2, 1.1)
    if c is not None: fr = c[min(len(c) - 1, int(t * FPS))].astype(np.float32) / 255
    else:
        turn = .050 * math.sin(2 * math.pi * (t - .6) / 2.55) * ramp(t, .1, .8); rx, ry = xx - 425 * K, yy - 72 * K; fr = moved(S['f'][int(t * 5) % 3], turn * ry * S['w'], -turn * rx * S['w'])
    glow = np.exp(-(((xx - 500 * K) / 420) ** 2 + ((yy - 260 * K) / 330) ** 2))[..., None]; p = min(1, t / (d + 1))
    return fr * (.10 + .74 * up + .16 * ramp(t, 1, 6)) * (1 + glow * hit * np.array([.55, .38, .18], np.float32)), (.50 + .02 * p + .0022 * hit * math.sin(t * 70), .50 + .0022 * hit * math.cos(t * 61), 1.12 + .16 * p)


def ward(t, d, S={}):
    """One lamp after another, and somebody sitting up beside each. Then the whole hall is light, and the door stands open."""
    c = clip('ward', S)
    if 'on' not in S:
        im = picture('film-2-ward'); grey = im.mean(-1, keepdims=True); S['on'] = cut.boil(im); S['off'] = cut.boil(np.clip(grey - .05, 0, 1) ** 1.25 * np.array([.30, .40, .42], np.float32))
        reach = []
        for (lx, ly), (px, py), r in LAMPS: u = np.hypot(xx - (lx * .35 + px * .65) * K, (yy - (ly * .35 + py * .65) * K) * .82) / (r * K); reach.append((np.exp(-u ** 2 * 1.25) * 1.12).clip(0, 1)[..., None])
        S['reach'] = reach; S['door'] = np.exp(-(((xx - 418 * K) / (46 * K)) ** 2 + ((yy - 200 * K) / (70 * K)) ** 2))[..., None]; S['halo'] = [np.exp(-(np.hypot(xx - lx * K, yy - ly * K) / (30 * K * r / 120)) ** 2)[..., None] for (lx, ly), _, r in LAMPS]
    k = int(t * 5) % 3; now = t + E.SHOTS['ward'][0]; on, off = S['on'][k], S['off'][k]; miss = np.ones((PH, PW, 1), np.float32); air = 0
    for j, a in enumerate(E.LIT):
        if now < a: continue
        s = now - a; up = (1 - math.exp(-s * 3.2)) * flicker(t, j * 1.7, .05); miss = miss * (1 - S['reach'][j] * min(1, up)); air = air + S['halo'][j] * (.05 * up + .34 * math.exp(-s * 2.0) * min(1, s * 9))
    all_ = ramp(now, E.LIT[-1] + .2, E.LIT[-1] + 2.6); much = 1 - miss * (1 - .92 * all_) * (1 - S['door'] * .55); start = ramp(t, 0, 2.4)
    if c is not None and all_ > 0: on = on * (1 - all_) + c[min(len(c) - 1, int(max(0, now - E.LIT[-1]) * FPS))].astype(np.float32) / 255 * all_
    p = ramp(t, .4, d + 1.2); return (off * (.45 + .55 * start) + (on - off) * much + air * np.array([1.0, .66, .28], np.float32) * (.2 + on)), (.5, .52 - .03 * p, 1.04 + .30 * p)


def bridge(t, d, S={}):
    """They walk home. The lamps shake in the river."""
    c = clip('bridge', S); p = min(1, t / (d + 1.2)); at = (.60 - .17 * p, .50, 1.20 - .05 * p)
    if c is not None: return c[min(len(c) - 1, int(t * FPS))].astype(np.float32) / 255, at
    if 'f' not in S:
        S['f'] = E.paint('film-2-bridge'); x, y = xx / K, yy / K; S['river'] = gaussian_filter(np.clip((y - 345) / 40, 0, 1), 6); path = np.interp(x, [170, 250, 330, 420, 520, 610], [262, 246, 236, 228, 226, 232])
        S['folk'] = gaussian_filter(((y < path) & (y > path - 88) & (x > 172) & (x < 604)).astype(np.float32), 5)
    walk = S['folk'] * np.abs(np.sin(t * 3.1 + np.floor(xx / K / 46) * 1.9)) * 1.9; fr = moved(S['f'][int(t * 5) % 3], S['river'] * np.sin(yy / 7 + t * 2.6) * 2.4, walk + S['river'] * np.sin(xx / 60 + t * 1.7) * 1.2)
    w = warm(fr)[..., None]; return fr * (1 + w * (flicker(t, 4, .16) - 1)) * 1.06, at


def nell(t, d, S={}):
    """Very quiet. The window grows light."""
    c = clip('nell', S); p = ramp(t, 0, d + 1); at = (.40 + .03 * p, .44 - .02 * p, 1.12 + .22 * p)
    if c is None and 'f' not in S: S['f'] = E.paint('film-2-nell')
    fr = c[int((OPEN + abs(WAKES - OPEN - t)) * FPS)].astype(np.float32) / 255 if c is not None else S['f'][int(t * 5) % 3]
    if 'win' not in S: S['win'] = np.exp(-(((xx - 440 * K) / (330 * K)) ** 2 + ((yy - 90 * K) / (260 * K)) ** 2))[..., None]
    w = warm(fr)[..., None]; return fr * (1 + w * (flicker(t, 6, .10) - 1)) * (.62 + .22 * ramp(t, 0, 3) + S['win'] * .34 * ramp(t, 1.5, 7.5) * np.array([1.12, 1.0, .82], np.float32)), at


E.ACT = {'visit': visit, 'bell': bell, 'ward': ward, 'bridge': bridge, 'nell': nell}


# ------------------------------------------------------------------ the bell and the rest of the sounds

def toll(sr, long=6.5, low=196.0):
    """A big old bronze bell: its hum an octave below, a sad small third, and a bright clang that is gone at once."""
    u = np.arange(int(long * sr)) / sr; out = np.zeros_like(u)
    for ratio, much, dies in ((.5, .50, .42), (1.0, .85, .75), (1.004, .35, .70), (1.19, .62, 1.0), (1.5, .28, 1.5), (2.0, .72, 1.4), (2.51, .30, 2.4), (2.66, .24, 2.8), (3.01, .26, 3.0), (4.17, .20, 4.4), (5.43, .13, 6.0), (6.8, .08, 8.5)): out += much * np.sin(2 * np.pi * low * ratio * u + ratio) * np.exp(-u * dies)
    out *= np.minimum(1, u * 260); out[:int(.05 * sr)] += np.random.default_rng(3).standard_normal(int(.05 * sr)) * np.exp(-np.arange(int(.05 * sr)) / sr * 90) * .35; return out / np.abs(out).max()


def noises(sr, n, T, r, env, band):
    made = band(240, 850, 1) * env([(0, 0), (1.0, .34), (9, .30), (11.6, .42), (18.5, .34), (20, .12), (34, .16), (36, .30), (40, .22), (42, .08), (E.TOTAL, 0)]) * (1 + .4 * np.sin(T * .7)); one = toll(sr)
    for j, a in enumerate(STRIKES):  # near in the tower, then heard through the walls, and at last across the water
        loud = 2.1 if a < 19.2 else .74 * .86 ** (a - 19.2); i = int(a * sr); far = one if a < 19.2 else np.convolve(one, np.ones(40) / 40, 'same'); m = min(n - i, len(far)); made[i:i + m] += far[:m] * loud
    for a in E.LIT: i = int(a * sr); m = min(n - i, sr); u = np.arange(m) / sr; made[i:i + m] += .45 * np.convolve(r.standard_normal(m), np.ones(28) / 28, 'same') * np.minimum(1, u * 30) * np.exp(-u * 7) * 2.2
    water = band(500, 2400, 5) * env([(34, 0), (35.6, .26), (40, .22), (42, 0)]) * (1 + .5 * np.sin(T * 2.3)); return made + water


E.noises = noises
E.LOUD = .42  # the bell is the loudest thing in this film
E.SWELL = [(0, 1), (12, .8), (19, .8), (24, 1), (32, 1), (35, .62), (41, .62), (46, .8)]


def times(long):
    with open(ROOT + '/src/content/ending-2.ts', 'w', encoding='utf-8', newline='\n') as f:
        f.write('/** The end of Ring 2, "The morning bell". Written by `python tools/film/ending_2.py game`: change the words and times there. */\nexport const MORNING_LENGTH = %.2f;\nexport const MORNING_LINES: { text: string; at: number; long: number }[] = [\n' % E.TOTAL)
        f.writelines("  { at: %.2f, long: %.2f, text: '%s' },\n" % (a, d, w) for (w, a), d in zip(E.LINES, long)); f.write('];\n/** When each shot begins. */\nexport const MORNING_SHOTS = { ' + ', '.join(f"'{s}': {a:.2f}" for s, (a, _) in E.SHOTS.items()) + ' };\n/** When each of the seven lamps lights up. */\nexport const LAMPS_LIT = [' + ', '.join(f'{a:.2f}' for a in E.LIT) + '];\n')


E.times = times

if __name__ == '__main__': E.main()
