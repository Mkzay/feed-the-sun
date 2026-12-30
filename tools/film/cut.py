"""Cuts the opening film together from the 21 pictures and Gemini's clips.

    python tools/film/cut.py shots  <work folder> [1a 3b ...]   draws each shot as a short clip (all of them, or only these)
    python tools/film/cut.py sheet  <work folder>               one picture with four moments of every shot, to look at
    python tools/film/cut.py join   <work folder> <out.mp4>     joins them, with the words, the sound and the narrator
    python tools/film/cut.py sound  <work folder> <film.mp4>    only new sound under a film that is already joined: a few seconds
    python tools/film/cut.py times  <work folder>               when every line starts
    python tools/film/cut.py game   <work folder>               the film for the game, in public/film: no words in the picture (the game writes them),
                                                                the voice and the music apart (each has its own volume), and the times in src/content/film.ts

A shot takes a clip from art/source/film/<shot>.mp4 when there is one. Otherwise the picture itself is brought to life here:
the camera moves, the light flickers, the dark creeps over it. The narrator's lines are art/source/film/voice/line-1.wav and so on;
the music is art/source/film/music.mp3 (or .wav, .m4a, .mp4), and then the made sounds stay far behind it; a line without a recording gets as long as it takes to read it aloud."""
import subprocess, sys, os, glob, math, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')).replace('\\', '/')
FULL, CLIPS = ROOT + '/art/source/full/', ROOT + '/art/source/film/'
W, H, FPS = 1280, 720, 24
PW, PH = 1344, 756  # the size of a painted picture; every place below is measured on it

LINES = [
    ('There was always a dark beyond the edge of the world. It never troubled us, because we had the sun.', 9.0),
    ('Then one day, in the middle of an ordinary morning, the sun went out.', 7.6),
    ('And the dark began to move. It came in like a tide, and everyone it covered was gone.', 9.0),
    ('Not even the gods could light the sun again. So each of them built a ring around our city, to hold the dark back, and ruled it as their own.', 13.0),
    ('For a while, we were safe. Then one of the gods wanted to rule them all.', 8.4),
    ('So they went to war. They broke each other, and they broke the farthest wall. The dark poured in, and took ring after ring.', 12.6),
    ('Only the city was left, with no sun, and no gods to save it. So we built a sun of our own.', 10.4),
    ('It burns gemstones. Feed it, and the dark backs away. Let it go hungry, and the dark comes for us too.', 11.2),
    ('But the gems are out there, in the rings we lost. When the dark draws back, someone has to go and find them. Tonight, that’s you.', 13.2),
    ('Be home before the dark is. And try to remember who you’re going home to.', 9.0),
]
LEAD = 1.0  # quiet before the first one
END = 9.0  # the last shot, without words

# ------------------------------------------------------------------ small helpers

rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32)


def noise(size, seed=0):
    n = gaussian_filter(np.random.default_rng(seed).standard_normal((PH, PW)).astype(np.float32), size)
    return (n - n.min()) / (n.max() - n.min())


def ease(p): p = min(1, max(0, p)); return p * p * (3 - 2 * p)
def ramp(t, a, b): return ease((t - a) / (b - a))


def warm(img):
    """How warm each spot is, from 0 to 1: lamps, candles, gems and the sun."""
    return np.clip((img[..., 0] - img[..., 2]) * 2.6 - .12, 0, 1) * np.clip(img[..., 0] * 2.2 - .35, 0, 1)


def flicker(t, seed=0, much=.12): return 1 + much * (math.sin(t * 9.1 + seed) * .5 + math.sin(t * 14.7 + seed * 2.3) * .3 + math.sin(t * 23.3 + seed) * .2)


def dark_over(img, order, p, soft=.035, floor=0.):
    """The dark reaches a spot when p passes its `order`. A thin pale edge runs in front of it, like a cut in the wood."""
    keep = np.clip((order - p) / soft, 0, 1)[..., None]
    return img * (floor + (1 - floor) * keep)


def boil(img):
    """Three hand-cut copies of the picture that take turns, so a still print looks as if it is drawn again and again."""
    out = []
    for k in range(3):
        dx, dy = ((noise(7, 50 + k * 2 + j) - .5) * 1.1 for j in (0, 1))
        at = [np.clip(yy + dy, 0, PH - 1), np.clip(xx + dx, 0, PW - 1)]
        out.append(np.stack([map_coordinates(img[..., c], at, order=1) for c in range(3)], -1))
    return out


def ellipse(cx, cy, rx, ry): return np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)


# ------------------------------------------------------------------ what happens in each picture: f(img, t, d) -> img, or (img, shake)

def field(img, t, d):  # 1b: only the wheat moves
    if not hasattr(field, 'm'):
        m = np.clip((yy - 300) / 60, 0, 1) * np.clip((np.abs(xx - 480) - 330) / 60, 0, 1) + np.clip((yy - 560) / 60, 0, 1) * .6
        field.m = gaussian_filter(np.clip(m, 0, 1), 10)
    sway = field.m * np.sin(xx / 70 + yy / 160 - t * 2.1) * 3.2
    return np.stack([map_coordinates(img[..., c], [yy, np.clip(xx + sway, 0, PW - 1)], order=1) for c in range(3)], -1)


def look_up(img, t, d):  # 2b: the pale ring breathes
    ring = np.exp(-((ellipse(1030, 132, 78, 78) - 1) / .28) ** 2)[..., None]
    return img * (1 + ring * .22 * math.sin(t * 2.2))


def tide(img, t, d):  # 3a: the dark comes over the land, the city stays
    if not hasattr(tide, 'o'):
        far = ellipse(800, 300, 840, 470) + (noise(26, 3) - .5) * .5 + (noise(7, 4) - .5) * .12
        tide.o = np.where(yy < 168 + (noise(20, 9) - .5) * 26, 9, 1.32 - far)
    p = -.12 + 1.0 * (t / d) ** .9
    w = warm(img)[..., None]
    return dark_over(img * (1 + w * (flicker(t) - 1) * 1.5), tide.o, p, .03)


def candle(img, t, d):  # 3b: the dark slides over the glass, and the candle is gone
    if not hasattr(candle, 'o'): candle.o = xx / PW + (noise(30, 5) - .5) * .34 + (noise(6, 6) - .5) * .09
    p = .12 + .74 * (t / d) + .30 * ramp(t, d * .66, d * .9)
    w = warm(img)[..., None]
    return dark_over(img * (1 + w * (flicker(t, 2, .2) - 1)), candle.o, p, .03) * (1 - ramp(t, d * .9, d * .97))


def last_glow(img, t, d):  # 4a: the glow in their hands dies
    w = warm(img)[..., None] * (yy < 420)[..., None]
    return img * (1 + w * (1.1 * flicker(t, 1, .25) - 2.0 * ramp(t, d * .35, d * .95))).clip(0)


def rings_rise(img, t, d):  # 4b: ring after ring rises, from the city outwards
    if not hasattr(rings_rise, 'r'): rings_rise.r = ellipse(672, 330, 545, 372) + (noise(9, 8) - .5) * .03
    steps = [.17, .36, .54, .70, .86, 1.04]; r = rings_rise.r; seen = np.zeros_like(r); edge = np.zeros_like(r)
    for k, s in enumerate(steps):
        a = ramp(t, d * (.03 + k * .135), d * (.03 + k * .135) + .75); inner = steps[k - 1] if k else -1
        band = np.clip((r - inner) / .02, 0, 1) * np.clip((s - r) / .02, 0, 1)
        seen = np.maximum(seen, band * a); edge += np.exp(-((r - s) / .016) ** 2) * a * (1 - ramp(t, d * (.03 + k * .135) + .5, d * (.03 + k * .135) + 1.9))
    out = img * (seen + np.clip((r - 1.04) / .03, 0, 1) * .5 * ramp(t, d * .74, d * .95))[..., None]
    shake = sum(3.0 * math.exp(-max(0, t - d * (.03 + k * .135)) * 4) for k in range(6) if t > d * (.03 + k * .135))
    return out + edge[..., None] * img * np.array([1.5, 1.0, .55], np.float32) + edge[..., None] * np.array([.16, .10, .04], np.float32), shake


def lamps(img, t, d):  # 5a, 7a, 9b, 10a: lamps, candles and torches flicker
    w = warm(img)[..., None]
    return img * (1 + w * (flicker(t, 3, .22) - 1))


def crown(img, t, d):  # 5b: a cold light runs along the crown
    g = np.exp(-(((xx - 672) / 95) ** 2 + ((yy - 105) / 62) ** 2))[..., None]
    lum = img.mean(-1, keepdims=True)
    return img * (.62 + .38 * ramp(t, 0, d * .5)) + g * lum * (1.0 * ramp(t, d * .35, d * .75)) + g * .05 * ramp(t, d * .35, d * .75)


FLASHES = [(.05, 1.0), (.62, .8), (.80, .6), (1.75, 1.0), (2.5, .85), (2.68, .5)]
def war(img, t, d):  # 6a: white flashes, and the ground shakes
    f = sum(a * math.exp(-(t - s) * 7) for s, a in FLASHES if t >= s)
    lum = img.mean(-1, keepdims=True); near = np.exp(-(ellipse(670, 250, 620, 420)) ** 1.5)[..., None]
    out = img * (.34 + 1.15 * min(1.1, f)) + near * lum * f * .7 + near * f * .07
    return out, 9 * min(1, f) + 1.5


def rings_fall(img, t, d):  # 6b: the farthest ring goes black, then the next, towards us
    if not hasattr(rings_fall, 'o'):
        r = ellipse(110, 590, 1190, 415); spread = np.sqrt(((xx - 860) / 1344) ** 2 + ((yy - 190) / 756) ** 2)
        rings_fall.o = np.clip(1.06 - r, 0, 1) * .8 + spread * .34 + (noise(16, 11) - .5) * .12 + (noise(5, 12) - .5) * .05
        m = Image.new('L', (PW, PH), 0); ImageDraw.Draw(m).polygon([(0, 462), (362, 545), (366, 490), (560, 490), (556, 548), (1344, 668), (1344, 756), (0, 756)], fill=255)
        rings_fall.near = gaussian_filter(np.asarray(m, np.float32) / 255, 2)[..., None]
        rings_fall.flash = np.exp(-(((xx - 868) / 120) ** 2 + ((yy - 120) / 130) ** 2))[..., None]
    p = -.05 + .98 * ramp(t, .7, d * 1.02) ; w = warm(img)[..., None]; near = rings_fall.near
    lit = img * (1 + w * (flicker(t, 5, .18) - 1)); stone = lit.mean(-1, keepdims=True) * np.array([.17, .20, .20], np.float32)
    keep = np.clip((rings_fall.o - p) / .035, 0, 1)[..., None]
    out = lit * keep + stone * (1 - keep) * (1 - w)
    f = 1.5 * math.exp(-t * 2.2) * (1 + .5 * math.sin(t * 40)); fl = rings_fall.flash
    out = out * (1 - fl) + fl * img * (.05 + max(0, f))
    out = out * (1 - near) + img * near * (.72 + .28 * (1 - ramp(t, 0, d)))
    return out, 5 * math.exp(-t * 2.5)


def pull(img, t, d):  # 7a: they pull, and pull again
    w = warm(img)[..., None]; tug = sum(ease((t - s) / .55) * (1 - ease((t - s - .7) / .9)) for s in (.5, 2.3, 4.1, 5.9))
    lean = np.clip((yy - 120) / 500, 0, 1) * 9 * tug * np.clip((1250 - xx) / 700, .15, 1)
    moved = np.stack([map_coordinates(img[..., c], [yy, np.clip(xx + lean, 0, PW - 1)], order=1) for c in range(3)], -1)
    ball = np.clip(1.04 - ellipse(1010, 40, 420, 345), 0, .04)[..., None] / .04
    return (moved * (1 - ball) + img * ball) * (1 + w * (flicker(t, 4, .24) - 1))


def ball_rises(img, t, d):  # 7b: the bronze ball comes up over the roofs
    if not hasattr(ball_rises, 'm'):
        m = np.clip((1.012 - ellipse(956, 392, 169, 168)) / .02, 0, 1)
        for x0, x1 in ((818, 836), (843, 864), (907, 922), (1012, 1034), (1085, 1101)): m = np.maximum(m, ((xx >= x0) & (xx <= x1) & (yy > 146) & (yy < 330)).astype(np.float32))
        ball_rises.m = gaussian_filter(m, .7)
        back = img * (1 - ball_rises.m[..., None]); g = gaussian_filter(1 - ball_rises.m, 14); soft = np.stack([gaussian_filter(back[..., c], 14) for c in range(3)], -1) / np.maximum(g, .08)[..., None]
        ball_rises.back = back + soft * ball_rises.m[..., None] * .35
    down = int(round(58 * (1 - ramp(t, .1, d * .93)))); m = ball_rises.m
    top = np.roll(img, down, 0); mm = np.roll(m, down, 0)
    if down:
        top[:down] = 0; mm[:down] = 0
        links = np.zeros_like(m); links[146:146 + down + 2] = m[146:146 + down + 2]
        mm = np.maximum(mm, links); top[146:146 + down + 1] = img[146:146 + down + 1]
    w = warm(ball_rises.back)[..., None]
    return ball_rises.back * (1 + w * (flicker(t, 6, .25) - 1)) * (1 - mm[..., None]) + top * mm[..., None]


def burst(img, t, d):  # 8a: the gems fall in, and light bursts out
    b = ramp(t, d * .28, d * .28 + .22); after = math.exp(-max(0, t - d * .28 - .2) * 1.8) * b
    r = ellipse(676, 480, 700, 470)[..., None]; w = warm(img)[..., None]
    low = img * (.16 + .5 * np.exp(-(r * 3.2) ** 2) * flicker(t, 2, .2))
    high = img * (1 + w * .25 * (flicker(t, 7, .25) - 1 + after * 2.4)) + np.exp(-(r * 1.5) ** 2) * after * np.array([.55, .42, .22], np.float32)
    return low * (1 - b) + high * b, 5 * after


def light_reach(img, r, reach, glow=.05): return img * (.045 + .955 * np.clip((reach - r) / glow, 0, 1))[..., None]


def feed(img, t, d):  # 8b: the light goes out over the rings, then shrinks back to the city
    if not hasattr(feed, 'r'): feed.r = ellipse(672, 385, 700, 440) + (noise(12, 14) - .5) * .05
    reach = .20 + .82 * ramp(t, .2, d * .36) - .80 * ramp(t, d * .40, d * .92)
    sun = np.exp(-(ellipse(670, 185, 120, 120)) ** 2)[..., None]
    out = light_reach(img, feed.r, reach, .09); return out * (1 - sun) + img * sun * (.72 + .28 * ease(reach)) * flicker(t, 1, .06)


GEMS = [(834, 566, 118, .10), (624, 367, 46, .34), (652, 297, 26, .50), (734, 305, 22, .62)]
def glint(img, t, d):  # 9a: one gem glints, then another
    w = warm(img)[..., None]; g = np.zeros((PH, PW, 1), np.float32); add = np.zeros((PH, PW, 1), np.float32)
    for x, y, r, s in GEMS:
        near = np.exp(-(ellipse(x, y, r * 1.5, r * 1.3)) ** 2.4)[..., None]; a = ramp(t, d * s, d * s + .5); spark = math.exp(-max(0, t - d * s - .25) * 2.4) * a
        g = np.maximum(g, near * a); add += near * spark * .55
    out = img * (1 - w * .93 * (1 - g)); return out * (1 + add) + add * w * np.array([.3, .2, .06], np.float32)


def torches(img, t, d):  # 9b: the torches burn, and the street waits
    w = warm(img)[..., None]; return img * (1 + w * (flicker(t, 8, .3) - 1)) * (.35 + .65 * ramp(t, 0, 1.2))


def gate_shuts(img, t, d):  # 10b: the light narrows to a line, then nothing
    wide = 1 - ramp(t, d * .10, d * .74); half = 9 + np.clip((yy - 575) / 181, 0, 1) * 34
    beam = np.clip((half * max(0., wide) - np.abs(xx - 672)) / 2.5 + .5, 0, 1) * (wide > .015); zone = np.clip((half + 6 - np.abs(xx - 672)) / 3, 0, 1) * (yy > 378)
    wood = img.mean(-1, keepdims=True) * np.array([.17, .14, .10], np.float32); near = np.exp(-(ellipse(672, 560, 260, 260)) ** 2)[..., None]; w = warm(img)[..., None] * near
    out = img * (1 - w * (1 - wide) * .85); z = zone[..., None]
    out = out * (1 - z) + (img * beam[..., None] + wood * (1 - beam[..., None])) * z
    return out * (1 - ramp(t, d * .74, d * .97))


def last(img, t, d):  # 10c: up and away, until every ring is in view
    r = ellipse(676, 376, 676 * .80, 676 * .80) if not hasattr(last, 'r') else last.r; last.r = r
    reach = .16 + .52 * ramp(t, d * .1, d * .7)
    return light_reach(img, r, reach, .07) * (1 + warm(img)[..., None] * (flicker(t, 2, .08) - 1)) * ramp(t, 0, 1.4)


# shot: (picture, what happens, camera from, camera to, how it begins). The camera is x, y (0 to 1) and how close.
SHOTS = {
    '1a': ('film-1a-land', None, (.5, .5, 1.05), (.52, .42, 1.16), 'black'),
    '1b': ('film-1b-last-field', field, (.5, .52, 1.05), (.44, .5, 1.14), 'melt'),
    '2a': ('film-2a-street', None, (.5, .5, 1.05), (.5, .5, 1.1), 'melt'),
    '2b': ('film-2b-girl-looks-up', look_up, (.5, .5, 1.05), (.42, .42, 1.2), 'cut'),
    '3a': ('film-3a-dark-comes', tide, (.52, .5, 1.05), (.56, .44, 1.16), 'melt'),
    '3b': ('film-3b-candle', candle, (.6, .5, 1.05), (.68, .52, 1.22), 'melt'),
    '4a': ('film-4a-gods', last_glow, (.5, .56, 1.16), (.5, .5, 1.05), 'black'),
    '4b': ('film-4b-rings-rise', rings_rise, (.5, .46, 1.34), (.5, .5, 1.05), 'melt'),
    '5a': ('film-5a-street-lamplight', lamps, (.5, .5, 1.05), (.5, .47, 1.16), 'melt'),
    '5b': ('film-5b-crown', crown, (.5, .62, 1.2), (.5, .42, 1.1), 'melt'),
    '6a': ('film-6a-war', war, (.5, .5, 1.1), (.5, .44, 1.2), 'cut'),
    '6b': ('film-6b-wall-breaks', rings_fall, (.56, .46, 1.12), (.5, .5, 1.05), 'cut'),
    '7a': ('film-7a-chain', pull, (.46, .5, 1.06), (.54, .48, 1.13), 'black'),
    '7b': ('film-7b-ball', ball_rises, (.56, .56, 1.14), (.6, .46, 1.14), 'melt'),
    '8a': ('film-8a-light', burst, (.5, .54, 1.12), (.5, .58, 1.24), 'cut'),
    '8b': ('film-8b-light-spreads', feed, (.5, .46, 1.22), (.5, .5, 1.05), 'melt'),
    '9a': ('film-9a-gems', glint, (.46, .5, 1.05), (.58, .6, 1.24), 'black'),
    '9b': ('film-9b-gate-opens', torches, (.5, .5, 1.05), (.5, .56, 1.24), 'melt'),
    '10a': ('film-10a-doorway', lamps, (.62, .56, 1.24), (.56, .52, 1.08), 'melt'),
    '10b': ('film-10b-gate-closes', gate_shuts, (.5, .6, 1.2), (.5, .54, 1.05), 'melt'),
    '10c': ('opening-06-rings', last, (.503, .5, 2.6), (.503, .5, 1.02), 'black'),
}
# where inside its line the second picture comes in, from 0 to 1
# line: (quiet before it, when the second picture comes, quiet after it), in seconds; the second one counts from the first word
PACE = {1: (0, 4.7, 1.3), 2: (0, 6.9, 2.8), 3: (0, 5.5, 1.7), 4: (0, 3.5, 1.2), 5: (0, 4.0, 1.2), 6: (.4, 4.1, 1.8), 7: (.5, 5.7, 1.7), 8: (0, 3.0, 1.3), 9: (.3, 5.9, 1.4), 10: (1.2, 2.5, 3.1)}
MELT = .5  # seconds one shot melts into the next


def lamps_out(img, t, d):  # Gemini's 6b leaves some lamps burning behind the dark
    if not hasattr(rings_fall, 'o'): rings_fall(np.zeros((PH, PW, 3), np.float32), 0, 9)
    keep = np.clip((rings_fall.o - (-.05 + .93 * ramp(t, d * .12, d * 1.05))) / .06, 0, 1)[..., None]; return img * (1 - warm(img * 1.6)[..., None] * (1 - keep) * (1 - rings_fall.near) * .97)


# a clip from Gemini: (start inside the clip, speed, what to put right in it)
CLIP = {'1a': (0, 1, None), '2a': (0, .8, None), '3a': (1.7, 1, None), '5b': (.3, 1, None), '6b': (0, .76, lamps_out), '8a': (5.4, 1, None)}
BURST = 1.75  # seconds into 8a when the light bursts out
SUN_OUT = 5 / .8  # seconds into 2a when the sun goes out


def voice(work, k):
    f = f'{CLIPS}voice/line-{k}.wav'
    if not os.path.exists(f): return None
    with wave.open(f) as w: return w.getnframes() / w.getframerate()


def plan(work):
    """Every shot with its start and length, and every line with its start."""
    t, shots, lines = LEAD, [], []
    for k, (words, guess) in enumerate(LINES, 1):
        long = voice(work, k) or guess; before, second, after = PACE[k]; a = t if k > 1 else 0; t += before; b = t + long + after; mid = t + second
        lines.append((t, long)); shots += [(f'{k}a', a, mid - a), (f'{k}b', mid, b - mid)]; t = b
    shots.append(('10c', t, END)); return shots, lines


# ------------------------------------------------------------------ drawing the shots

def writer(path): return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)


def camera(frame, a, b, p, shake, t):
    x, y, z = (u + (v - u) * p for u, v in zip(a, b)); h, w = frame.shape[:2]; vw = w / z; vh = vw * H / W
    if vh > h: vh = h; vw = vh * W / H
    cx = min(w - vw / 2, max(vw / 2, x * w + shake * math.sin(t * 61))); cy = min(h - vh / 2, max(vh / 2, y * h + shake * math.cos(t * 47)))
    im = Image.fromarray((np.clip(frame, 0, 1) * 255 + .5).astype(np.uint8))
    return im.transform((W, H), Image.AFFINE, (vw / W, 0, cx - vw / 2, 0, vh / H, cy - vh / 2), Image.BICUBIC)


def draw(work, sid, dur):
    pic, act, a, b, join = SHOTS[sid]; out = f'{work}/{sid}.mp4'; long = dur + MELT  # a little more, to melt into the next one
    clip = f'{CLIPS}{sid}.mp4'; named = glob.glob(f'{CLIPS}{sid}-*.mp4'); clip = clip if os.path.exists(clip) else named[0] if named else None
    if clip:
        start, speed, mend = CLIP.get(sid, (0, 1, None))
        if mend:
            src = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', clip, '-an', '-vf', f'setpts=PTS/{speed},fps={FPS},scale={PW}:{PH},tpad=stop_mode=clone:stop_duration=12', '-t', f'{long:.3f}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE); w = writer(out); i = 0
            while len(raw := src.stdout.read(PW * PH * 3)) == PW * PH * 3:
                fr = mend(np.frombuffer(raw, np.uint8).reshape(PH, PW, 3).astype(np.float32) / 255, i / FPS, dur); w.stdin.write(camera(fr, (.5, .5, 1), (.5, .5, 1), 0, 0, 0).tobytes()); i += 1
            w.stdin.close(); w.wait(); return 'clip, put right'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-i', clip, '-an', '-vf', f'setpts=PTS/{speed},fps={FPS},scale={W}:{H},tpad=stop_mode=clone:stop_duration=12', '-t', f'{long:.3f}', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', out], check=True); return 'clip'
    img = Image.open(FULL + pic + '.png').convert('RGB'); big = img.size
    if sid != '10c': img = img.resize((PW, PH), Image.LANCZOS) if big != (PW, PH) else img
    else: img = img.resize((PW, PH), Image.LANCZOS)
    base = np.asarray(img, np.float32) / 255; three = boil(base); n = round(long * FPS); w = writer(out)
    for i in range(n):
        t = i / FPS; p = i / max(1, n - 1); p = p * .75 + ease(p) * .25; fr = three[int(t * 5) % 3]; shake = 0
        if act: fr = act(fr, t, dur); fr, shake = fr if isinstance(fr, tuple) else (fr, 0)
        w.stdin.write(camera(fr, a, b, p, shake, t).tobytes())
    w.stdin.close(); w.wait(); return 'picture'


def sheet(work):
    rows = []
    for sid in SHOTS:
        f = f'{work}/{sid}.mp4'
        if not os.path.exists(f): continue
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])); row = Image.new('RGB', (4 * 322, 200), (20, 20, 20))
        for k, q in enumerate((.04, .35, .68, .95)):
            raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', f'{d * q:.2f}', '-i', f, '-frames:v', '1', '-s', '320x180', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); row.paste(Image.frombytes('RGB', (320, 180), raw), (k * 322, 0))
        ImageDraw.Draw(row).text((4, 184), f'{sid}  {d - MELT:.1f} s', fill=(230, 220, 190)); rows.append(row)
    half = math.ceil(len(rows) / 2); o = Image.new('RGB', (4 * 322 * 2 + 10, half * 200))
    for k, r in enumerate(rows): o.paste(r, (k // half * (4 * 322 + 10), k % half * 200))
    o.save(f'{work}/sheet.jpg', quality=85); print(f'{work}/sheet.jpg')


# ------------------------------------------------------------------ the sound: a quiet bed of wind and dark, and a few blows. In the game its own music plays

def sound(work, shots, lines, total, words_only=False):  # words_only gives back the music and the voice apart, unsaved
    sr = 48000; n = int(total * sr); at = {s: a for s, a, _ in shots}; long = {s: d for s, _, d in shots}; T = np.arange(n) / sr; r = np.random.default_rng(3)
    def band(lo, hi, seed):
        x = np.random.default_rng(seed).standard_normal(n); f = np.fft.rfftfreq(n, 1 / sr); s = np.fft.rfft(x); s *= np.exp(-((np.log(np.maximum(f, 1)) - math.log(math.sqrt(lo * hi))) / (math.log(hi / lo) / 2)) ** 2); y = np.fft.irfft(s, n); return y / np.abs(y).max()
    def env(points): return np.interp(T, [p[0] for p in points], [p[1] for p in points])
    wind, low, mid = band(250, 900, 1), band(32, 80, 2), band(90, 220, 4); L = [a for a, _ in lines]
    found = [f for f in glob.glob(CLIPS + 'music.*') if f[-3:] in ('mp3', 'wav', 'm4a', 'mp4')]
    out = wind * env([(0, 0), (1, .10), (L[1], .08), (at['2b'], .02), (at['3a'], .09), (at['4a'], .06), (at['6a'], .12), (at['7a'], .04), (at['9a'], .07), (at['10b'], .09), (total, 0)]) * (1 + .4 * np.sin(T * .7))
    if not found: out += low * env([(0, .05), (at['2a'] + SUN_OUT - .1, .05), (at['2a'] + SUN_OUT + .1, .30), (at['3a'], .42), (at['4a'], .22), (at['5b'], .30), (at['6a'], .55), (at['7a'], .20), (at['8a'], .30), (at['8b'], .22), (at['9a'], .30), (at['10c'], .24), (total - .5, .1), (total, 0)])
    # a slow chord under it all: hollow in the dark, warm where there is light
    def tone(f, a, b, much, rise=1.6):
        if found: return 0  # real music brings its own chords
        e = np.clip((T - a) / rise, 0, 1) * np.clip((b - T) / rise, 0, 1); return much * e * (np.sin(2 * np.pi * f * T) + .35 * np.sin(4 * np.pi * f * T + .4) + .12 * np.sin(6 * np.pi * f * T)) * (1 + .12 * np.sin(2 * np.pi * .23 * T + f))
    for f in (110, 164.8, 220, 277.2): out += tone(f, 0, at['2a'] + SUN_OUT + .5, .030)
    for f in (55, 82.4, 110): out += tone(f, at['3a'], at['7a'], .040)
    for f in (73.4, 110, 146.8, 174.6): out += tone(f, at['7a'], at['8a'] + 1, .026)
    for f in (73.4, 110, 146.8, 185, 220): out += tone(f, at['8a'] + BURST, at['8b'] + long['8b'] * .7, .034, .7)
    for f in (55, 82.4, 98): out += tone(f, at['9a'], at['10a'] + 1, .036)
    for f in (110, 164.8, 220, 277.2, 329.6): out += tone(f, at['10c'] + .3, total, .030, 2.4)
    def blow(a, much, f=46, long=1.8):
        i = int(a * sr); m = min(n - i, int(long * sr))
        if m <= 0: return
        t = np.arange(m) / sr; out[i:i + m] += much * np.exp(-t * 3.2 / long * 1.6) * np.sin(2 * np.pi * (f * t + 26 / 9 * (1 - np.exp(-9 * t)))) + much * .35 * np.exp(-t * 14) * r.standard_normal(m) * .5
    blow(at['2a'] + SUN_OUT, .6, 36, 3); [blow(at['4b'] + long['4b'] * (.03 + k * .135), .32, 52, 1.1) for k in range(6)]; [blow(at['6a'] + s, .7 * a, 38, 1.6) for s, a in FLASHES]; blow(at['6b'], .7, 34, 2.8)
    blow(at['8a'] + BURST, .5, 58, 2.2); blow(at['10b'] + long['10b'] * .74, .75, 40, 2.6)
    for x, y, q, s in GEMS:  # each gem rings once
        i = int((at['9a'] + long['9a'] * s) * sr); m = min(n - i, 2 * sr); t = np.arange(m) / sr; f = {118: 880, 46: 1174, 26: 1318, 22: 1760}[q]; out[i:i + m] += .06 * np.exp(-t * 3) * (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4))
    if found:
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', found[0], '-vn', '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-']); m = np.frombuffer(raw, np.float32).reshape(-1, 2)
        m = warp(m, sr, n, fit(m, sr, shots, total)); hush = EFFECTS * out / np.abs(out).max(); m = m * (10 ** (-19 / 20) / np.sqrt((m ** 2).mean() + 1e-9))
        bed = m + hush[:, None]
    else: bed = np.stack([out, out], 1) * 1.5
    talk = np.zeros(n)
    for k, (a, d) in enumerate(lines, 1):
        f = f'{CLIPS}voice/line-{k}.wav'
        if os.path.exists(f):
            raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-']); v = np.frombuffer(raw, np.float32); i = int(a * sr); talk[i:i + len(v)] += v[:n - i]
    # the music steps back while there is talking, and does not jump up in the short pauses
    power = lambda x: math.sqrt(float((x ** 2).mean()) + 1e-12); duck = np.ones(n)
    if talk.any():
        points = []
        for a, d in lines:
            i, j = int(a * sr), int((a + d) * sr); far = min(.9, power(talk[i:j]) * 10 ** (-CLEAR / 20) / power(bed[i:j])); points += [(a - .5, 1), (a, far), (a + d - .2, far), (a + d + .9, 1)]
        duck = env(points)
    out_ = np.clip((total - T) / 1.2, 0, 1)
    if words_only: return bed * duck[:, None] * out_[:, None], talk * 1.15 * out_
    bed = np.tanh(bed * duck[:, None] + talk[:, None] * 1.15); bed *= out_[:, None]; bed /= max(1, np.abs(bed).max() / .89)
    with wave.open(f'{work}/sound.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((bed * 32767).astype(np.int16).tobytes())


CLEAR = 12  # how many decibels the narrator stands above the music
EFFECTS = .16  # how loud the made wind and blows are behind real music
MEET = [(16.0, '2a', SUN_OUT), (56.0, '6b', 0), (83.0, '8a', BURST), (94.4, '9a', 0), (107.6, '10c', 0), (122.8, 'end', 0)]  # second in music.mp3, the shot it belongs to, seconds into that shot


def fit(m, sr, shots, total):
    """Moves each part of the music to its shot. Where a part must come sooner or later, it cuts at the place where the music sounds most alike before and after."""
    at = {s[0]: s[1] for s in shots}; at['end'] = total; meet = [(a, at[k] + d) for a, k, d in MEET]; hop = sr // 20; size = 4096
    mono = m.mean(1); frames = np.stack([mono[i:i + size] * np.hanning(size) for i in range(0, len(mono) - size, hop)]); power = np.abs(np.fft.rfft(frames, axis=1)); hz = np.fft.rfftfreq(size, 1 / sr)
    good = (hz > 60) & (hz < 4000); note = np.round(12 * np.log2(hz[good] / 440)).astype(int) % 12; look = np.stack([power[:, good][:, note == k].sum(1) for k in range(12)], 1); loud = np.log(power.sum(1) + 1e-3)
    look /= np.linalg.norm(look, axis=1, keepdims=True) + 1e-9; look = np.concatenate([look * 2, loud[:, None] * .5], 1)
    marks = [(max(0, meet[0][0] - meet[0][1]), max(0, meet[0][1] - meet[0][0]))]; now = meet[0][1] - meet[0][0]
    for (a0, f0), (a1, f1) in zip(meet, meet[1:]):
        new = f1 - a1
        if abs(new - now) < .3: continue
        best = None
        for f in np.arange(f0 + 1.5, f1 - .3, .05):
            for nudge in np.arange(-.3, .31, .05):
                i = int(round((f - now) * sr / hop)); j = int(round((f - new - nudge) * sr / hop)); w = 12
                if min(i, j) < w or max(i, j) + w >= len(look): continue
                cost = np.linalg.norm(look[i - w:i + w] - look[j - w:j + w], axis=1).mean() + abs(nudge) * .3
                if best is None or cost < best[0]: best = (cost, f, new + nudge)
        if best: marks.append((best[1] - best[2], best[1])); print(f'music: at {best[1]:.1f}s jumps from {best[1] - now:.1f} to {best[1] - best[2]:.1f} (difference {best[0]:.2f})'); now = best[2]
    return marks


def warp(m, sr, n, marks):
    """Cuts the music at the marks and lays every piece where the film needs it, each one melting into the next."""
    out = np.zeros((n, 2), np.float32); fade = int(1.2 * sr)
    for k, (a, b) in enumerate(marks):
        end = marks[k + 1][1] if k + 1 < len(marks) else n / sr; i = int(b * sr); lead = min(fade, i, int(a * sr)) if k else 0; j = int(a * sr) - lead; want = int((end - b) * sr) + lead
        part = m[j:j + want].copy(); env = np.ones(len(part))
        if lead: env[:lead] = np.sin(np.linspace(0, np.pi / 2, lead))
        if k + 1 < len(marks): f = min(fade, len(part)); env[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))
        s = i - lead; part = part[:n - s]; out[s:s + len(part)] += part * env[:len(part), None]
    return out


def font(work, size, head=False):
    src = ROOT + '/src/styles/fonts/godmarket-carved.woff2' if head else sorted(glob.glob(ROOT + '/node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2'))[0]; ttf = f'{work}/{"head" if head else "body"}.ttf'
    if not os.path.exists(ttf):
        from fontTools.ttLib import TTFont
        f = TTFont(src); f.flavor = None; f.save(ttf)
    return ImageFont.truetype(ttf, size)


def join(work, out, bare=False):
    shots, lines = plan(work); total = shots[-1][1] + shots[-1][2]; sound(work, shots, lines, total) if not bare else None; n = round(total * FPS); ft, title = font(work, 33), font(work, 104, True)
    def reader(sid): return subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f'{work}/{sid}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *(['-c:v', 'libx264', '-preset', 'fast', '-crf', '12'] if bare else ['-i', f'{work}/sound.wav', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-c:a', 'aac', '-b:a', '160k', '-shortest']), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    size = W * H * 3; k = 0; now = reader(shots[0][0]); old = None; begun = 0.; last_old = None
    LOW, TOP, END_ = 520, 470, 650
    # the words: two lines at most, low in the picture, with a soft shadow
    def paint(words):
        im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); w = words.split(); parts = [words]
        if d.textlength(words, font=ft) > 760: parts = min(([' '.join(w[:i]), ' '.join(w[i:])] for i in range(1, len(w))), key=lambda q: max(d.textlength(x, font=ft) for x in q))
        y = H - 58 - 42 * len(parts)
        for p in parts: d.text((W / 2, y), p, font=ft, fill=255, anchor='ma'); y += 42
        m = np.asarray(im, np.float32)[LOW:] / 255; return m[..., None], np.clip(gaussian_filter(m, 4) * 1.5 + gaussian_filter(m, 15) * 3.4, 0, .88)[..., None]
    said = [paint(w) for w, _ in LINES]; im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).text((W / 2, H / 2 + 200), 'Feed the Sun', font=title, fill=255, anchor='mm'); tm = np.asarray(im, np.float32)[TOP:END_, :, None] / 255; ts = np.clip(gaussian_filter(tm[..., 0], 16) * 2.6, 0, .9)[..., None]
    for i in range(n):
        t = i / FPS
        while k + 1 < len(shots) and t >= shots[k + 1][1]: k += 1; old, now, begun = now, reader(shots[k][0]), t
        raw = now.stdout.read(size); fr = np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32) if len(raw) == size else keep; keep = fr; how = SHOTS[shots[k][0]][4]; since = t - begun
        if k and how == 'melt' and since < MELT and old:
            raw = old.stdout.read(size)
            if len(raw) == size: prev = np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32); q = ease(since / MELT); fr = prev * (1 - q) + fr * q
        elif how == 'black': fr = fr * ease(since / .7)
        if old and since >= MELT: old.kill(); old = None
        if k + 1 < len(shots) and SHOTS[shots[k + 1][0]][4] == 'black': fr = fr * ease((shots[k + 1][1] - t) / .35)
        for (a, d), (m, s) in zip(lines, said):
            q = ramp(t, a - .1, a + .3) * (1 - ramp(t, a + d + .25, a + d + .6))
            if q > 0 and not bare: fr = fr.copy(); fr[LOW:] = fr[LOW:] * (1 - s * q) * (1 - m * q) + np.array([247, 226, 190], np.float32) * m * q
        q = ramp(t, total - END + 4.2, total - END + 5.8)
        if q > 0: fr = fr.copy(); fr[TOP:END_] = fr[TOP:END_] * (1 - ts * q) * (1 - tm * q) + np.array([255, 224, 168], np.float32) * tm * q
        fr = fr * (1 - ramp(t, total - .8, total - .1)) if t > total - .9 else fr; enc.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait(); print(out, f'{total:.1f} seconds')


def game_sound(work):
    shots, lines = plan(work); total = shots[-1][1] + shots[-1][2]; music, talk = sound(work, shots, lines, total, True); level = .8 / max(np.abs(music.mean(1) + talk).max(), .8); os.makedirs(ROOT + '/public/film', exist_ok=True)
    for name, x, how in (('music', music, ['-b:a', '128k']), ('voice', np.stack([talk, talk], 1), ['-ac', '1', '-b:a', '80k'])):
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', *how, f'{ROOT}/public/film/{name}.mp3'], stdin=subprocess.PIPE); p.communicate((np.tanh(x) * level).astype(np.float32).tobytes())
    with open(ROOT + '/src/content/film.ts', 'w', encoding='utf-8', newline='\n') as f:
        f.write('/** The opening film. Written by `python tools/film/cut.py game`: change the words and times there. */\nexport const FILM_LENGTH = %.2f;\n/** What the narrator says, from which second, and for how long. */\nexport const FILM_LINES: { text: string; at: number; long: number }[] = [\n' % total)
        f.writelines("  { at: %.2f, long: %.2f, text: '%s' },\n" % (a, d, w) for (w, _), (a, d) in zip(LINES, lines)); f.write('];\n/** When each shot begins. */\nexport const FILM_SHOTS = { ' + ', '.join(f"'{s}': {a:.2f}" for s, a, _ in shots) + ' };\n')


def shrink(work):
    '''The two files the game plays: one for computers and TVs, and a lighter one for phones.'''
    for name, more in (('opening', []), ('opening-phone', ['-vf', 'scale=1024:576:flags=lanczos'])):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/bare.mp4', '-an', *more, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '29', '-g', '48', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{ROOT}/public/film/{name}.mp4'], check=True)


if __name__ == '__main__':
    what, work = sys.argv[1], sys.argv[2].replace('\\', '/'); os.makedirs(work, exist_ok=True)
    if what == 'shots':
        only = sys.argv[3:]
        for sid, a, d in plan(work)[0]:
            if not only or sid in only: print(sid, f'{d:.1f} s', draw(work, sid, d), flush=True)
    elif what == 'sheet': sheet(work)
    elif what == 'join': join(work, sys.argv[3])
    elif what == 'sound':
        shots, lines = plan(work); film = sys.argv[3]; sound(work, shots, lines, shots[-1][1] + shots[-1][2])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', film, '-i', f'{work}/sound.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', film + '.new.mp4'], check=True); os.replace(film + '.new.mp4', film)
    elif what == 'game': game_sound(work); join(work, f'{work}/bare.mp4', True); shrink(work)
    elif what == 'times':
        for s in plan(work)[0]: print(*[x if isinstance(x, str) else round(x, 2) for x in s])
        for l in plan(work)[1]: print('line', *[round(x, 2) for x in l])
