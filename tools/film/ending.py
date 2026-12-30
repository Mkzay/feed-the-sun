"""The end of Ring 1: "The line goes home". Uses the drawing tools of cut.py.

    python tools/film/ending.py shot  <work folder> <queue|leave|door|street|gate>   draws one shot (they can be drawn at the same time)
    python tools/film/ending.py sheet <work folder>                                  moments of every shot in one picture, to look at
    python tools/film/ending.py game  <work folder>                                  the film, the voice and the music in public/film, and the times in src/content/ending.ts

The narrator's lines are art/source/film/voice/end-1.wav to end-4.wav. The music is the opening's, from its quiet beginning and its last rise."""
import sys, os, math, subprocess, wave
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_fill_holes, binary_closing, binary_dilation
import cut
from cut import W, H, FPS, PW, PH, FULL, CLIPS, ROOT, ease, ramp, flicker, camera, writer, boil, warm, noise, warp

LINES = [('They had been waiting since the morning the sun went out. Nobody ever told them they could stop.', 1.3), ('One by one, they remembered there was somewhere they had to be.', 10.6),
         ('Tonight, there are nine windows lit in the Bread Harbour.', 32.2), ('And the gate they were waiting for is open.', 38.6)]
SHOTS = {'queue': (0, 10.4), 'leave': (10.4, 18.3), 'door': (18.3, 22.4), 'street': (22.4, 37.6), 'gate': (37.6, 46.5)}
TOTAL = 46.5
MELT = {'leave': .02, 'door': 1.0, 'street': 1.1, 'gate': 1.2}  # how long each shot melts out of the one before it
#        where on the painting, in the order they light up; the first to leave the queue is the first one home
WINDOWS = [(396, 342), (560, 398), (286, 532), (653, 400), (906, 602), (852, 322), (1091, 355), (60, 322), (1303, 400)]
LIT = [23.3 + k * 1.0 for k in range(9)]
MUSIC = [(0, 2.5), (93.4, 17.1)]  # second in the music, second in the film
NAME, VOICE = 'ending', 'end'  # what the finished files and the narrator's recordings are called. ending_2.py uses this tool with its own names, shots and noises

# ------------------------------------------------------------------ the queue, on a bigger sheet

CW, CH = 1792, 1008
Y, X = np.mgrid[0:CH, 0:CW].astype(np.float32)


def queue_parts():
    """The four pictures of the queue on one sheet, with the ground they stand on, and where each one's people are."""
    s = .93; out = []; ground = np.asarray(Image.open(FULL + 'film-10a-doorway.png').convert('RGB').crop((0, 470, 640, 756)).resize((CW // 2, 381), Image.LANCZOS), np.float32) / 255; ground = np.concatenate([ground, ground[:, ::-1]], 1)
    grey = ground.mean(-1, keepdims=True); ground = grey * np.array([.80, .95, .90], np.float32) * np.clip((np.arange(381) - 30) / 160, 0, 1)[:, None, None]
    floor = np.zeros((CH, CW, 3), np.float32); floor[CH - 381:] = ground * .62
    for k, name in enumerate(('boss-1', 'boss-1-1', 'boss-1-2', 'boss-1-3')):
        im = Image.open(FULL + name + '.png').convert('RGB'); im = im.crop((0, 180, 1080, 1360)) if k == 0 else im; im = im.resize((round(1080 * s), round(1180 * s)), Image.LANCZOS)
        a = np.zeros((CH, CW, 3), np.float32); p = np.asarray(im, np.float32) / 255; y0 = -28; x0 = 330; top = max(0, -y0); h = min(p.shape[0] - top, CH); a[:h, x0:x0 + p.shape[1]] = p[top:top + h]
        who = binary_fill_holes(binary_closing(a.max(-1) > .075, iterations=5)); who = gaussian_filter(who.astype(np.float32), 1.6)[..., None]
        out.append((a, who))
    return floor, out


def light(cx, cy, r): return np.clip(1.12 - np.sqrt((X - cx) ** 2 + ((Y - cy) * 1.15) ** 2) / r, 0, 1)[..., None] ** 1.5


WARM = np.array([1.22, 1.0, .74], np.float32)


def shiver(img):
    out = []
    from scipy.ndimage import map_coordinates
    r = np.random.default_rng(5)
    for k in range(3):
        d = [gaussian_filter(r.standard_normal((CH, CW)).astype(np.float32), 7) for _ in range(2)]; d = [q / np.abs(q).max() * .6 for q in d]
        out.append(np.stack([map_coordinates(img[..., c], [np.clip(Y + d[0], 0, CH - 1), np.clip(X + d[1], 0, CW - 1)], order=1) for c in range(3)], -1))
    return out


def queue(t, d, S={}):
    """Somebody's lantern finds the first face, and then the whole line behind her."""
    if not S: floor, parts = queue_parts(); a, w = parts[0]; S['f'] = shiver(floor * (1 - w) + a)
    lamp = light(560 + 330 * ramp(t, 2.4, 8.6), 520, 430 + 520 * ramp(t, .2, 6.5)) * ramp(t, .1, 2.6) * flicker(t, 1, .10)
    p = ramp(t, 1.6, d + .6)
    return S['f'][int(t * 5) % 3] * lamp * (WARM * .55 + .45) * 1.35, (.36 + .115 * p, .33 + .17 * p, 1.90 - .84 * p)


GONE = [(.3, 1.9), (2.0, 3.7), (4.0, 5.7), (6.2, 7.7)]  # when each group leaves the line


def leave(t, d, S={}):
    """They leave from the back to the front. Each one is warm for a moment, and then the place where they stood is empty."""
    if not S:
        floor, parts = queue_parts(); S['f'] = [shiver(floor * (1 - w) + a) for a, w in parts] + [shiver(floor)]; S['n'] = noise(5, 9)
        S['n'] = np.asarray(Image.fromarray((S['n'] * 255).astype(np.uint8)).resize((CW, CH), Image.BICUBIC), np.float32)[..., None] / 255
    k = int(t * 5) % 3; fr = S['f'][0][k]
    for (a, b), nxt in zip(GONE, S['f'][1:]):
        q = np.clip((t - a) / (b - a), 0, 1)
        if q <= 0: break
        go = np.clip((q * 1.5 - S['n'] * .5 - (1 - X / CW)[..., None] * .12) / .55, 0, 1); go = go * go * (3 - 2 * go); part = np.clip(np.abs(fr - nxt[k]).max(-1, keepdims=True) * 6, 0, 1)
        fr = fr * (1 - go) * (1 + part * math.sin(math.pi * min(1, q * 1.25)) * (WARM * 1.5 - .9) if q < .8 else 1) + nxt[k] * go
    lamp = light(890 - 330 * ramp(t, .5, 6), 520, 950 - 330 * ramp(t, 2, 7)) * flicker(t + 10, 1, .10); p = ramp(t, 0, 7.4)
    return fr * lamp * (WARM * .55 + .45) * 1.35 * (1 - .55 * ramp(t, 6.6, 7.9)), (.475 - .10 * p, .50 - .13 * p, 1.06 + .54 * p)


# ------------------------------------------------------------------ the three paintings

def paint(name): return boil(np.asarray(Image.open(FULL + name + '.png').convert('RGB').resize((PW, PH), Image.LANCZOS), np.float32) / 255)


def door(t, d, S={}):
    """Somebody was waiting for them, too."""
    if not S: S['f'] = paint('film-10a-doorway')
    fr = S['f'][int(t * 5) % 3]; w = warm(fr)[..., None]; r = np.sqrt((cut.xx - 1075) ** 2 + ((cut.yy - 560) * 1.3) ** 2)[..., None]; q = ramp(t, .1, 2.4)
    p = min(1, t / (d + 1)); return fr * np.clip((160 + 900 * q - r) / 260, 0, 1) * (1 + w * (flicker(t, 3, .14) - 1)) * (.35 + .65 * q), (.70 + .09 * p, .54 + .06 * p, 1.12 + .22 * p)


def street_parts():
    im = np.asarray(Image.open(FULL + 'end-street.png').convert('RGB').resize((PW, PH), Image.LANCZOS), np.float32) / 255
    amber = np.clip((im[..., 1] - im[..., 2] - .035) * 7, 0, 1) * np.clip((im[..., 0] - im[..., 2]) * 6 - .25, 0, 1); far = np.stack([np.hypot(cut.xx - x, (cut.yy - y) * .9) for x, y in WINDOWS]); near = far.min(0)
    amber *= np.clip((230 - near) / 90, 0, 1); amber = np.clip(gaussian_filter(amber, .7) * 1.25, 0, 1)[..., None]
    glass = gaussian_filter(np.clip((im[..., 1] - im[..., 2] - .16) * 9, 0, 1) * np.clip((im[..., 0] - .5) * 6, 0, 1) * (near < 40), .8)[..., None]; pane = gaussian_filter(binary_dilation(binary_closing(glass[..., 0] > .35, iterations=4), iterations=2).astype(np.float32), .8)[..., None]; amber = np.maximum(amber, pane)  # the panes themselves turn black, the stone only loses its colour
    grey = im.mean(-1, keepdims=True); cold = np.array([.70, .86, .84], np.float32) * (grey * .60 * (1 - pane) + pane * (.045 + .20 * np.clip(.62 - grey, 0, 1)))
    share = np.exp(-(far - near) / 26); share /= share.sum(0); halo = np.exp(-(far / 74) ** 2)
    return im, im * (1 - amber) * .90 + cold * amber, share[..., None], halo[..., None]


def street(t, d, S={}):
    """One window after another. Every light flares a little when it catches, and then burns quietly."""
    if not S:
        im, dark, S['share'], S['halo'] = street_parts(); S['on'], S['off'] = boil(im), boil(dark)
    k = int(t * 5) % 3; now = t + SHOTS['street'][0]; on, off = S['on'][k], S['off'][k]; much = np.zeros((PH, PW, 1), np.float32); air = np.zeros((PH, PW, 1), np.float32)
    for j, a in enumerate(LIT):
        if now < a: continue
        s = now - a; up = 1 - math.exp(-s * 5.5); flare = math.exp(-s * 2.1) * min(1, s * 9); v = up * flicker(t, j * 1.7, .05); much += S['share'][j] * v; air += S['halo'][j] * (.10 * up + .30 * flare)
    p = ramp(t, .2, LIT[-1] - SHOTS['street'][0] + 1.4); fr = off + (on - off) * much + air * np.array([1.0, .62, .22], np.float32) * (.25 + on)
    return fr, (.41 + .09 * p, .60 - .10 * p, 1.42 - .42 * p + .02 * ramp(t, 10, d + 1))


def gate(t, d, S={}):
    """A line of light, and then the whole road behind it."""
    if not S: S['f'] = paint('gate-opens')
    fr = S['f'][int(t * 5) % 3]; w = warm(fr)[..., None]; q = ramp(t, 1.0, 5.4); wide = 6 + 760 * q ** 1.7; off = np.abs(cut.xx - 672)[..., None]
    see = np.clip((wide - off) / (18 + 60 * q), 0, 1) * ramp(t, .5, 1.3); edge = np.exp(-((off - wide) / 7) ** 2) * (1 - q) * ramp(t, .6, 1.4) * np.clip(1 - np.abs(cut.yy - 400) / 330, 0, 1)[..., None]
    p = min(1, t / d); return fr * see * (1 + w * (flicker(t, 6, .22) - 1)) + edge * np.array([.95, .60, .26], np.float32) * .55, (.5, .52, 1.0 + .16 * p * p)


# ------------------------------------------------------------------ putting it together

ACT = {'queue': queue, 'leave': leave, 'door': door, 'street': street, 'gate': gate}


def draw(work, name):
    a, b = SHOTS[name]; d = b - a; w = writer(f'{work}/{name}.mp4')
    for i in range(round((d + 1.3) * FPS)):
        t = i / FPS; fr, at = ACT[name](t, d); w.stdin.write(camera(fr, at, at, 0, 0, t).tobytes())
    w.stdin.close(); w.wait(); print(name, 'drawn', flush=True)


def sheet(work):
    rows = []
    for name, (a, b) in SHOTS.items():
        row = []
        for f in (.08, .3, .52, .74, .97):
            t = (b - a) * f; fr, at = ACT[name](t, b - a); row.append(np.asarray(camera(fr, at, at, 0, 0, t).resize((480, 270), Image.LANCZOS)))
        rows.append(np.concatenate(row, 1))
    Image.fromarray(np.concatenate(rows)).save(f'{work}/sheet.jpg', quality=88)


def film(work):
    def reader(n): return subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f'{work}/{n}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', f'{work}/bare.mp4'], stdin=subprocess.PIPE)
    names = list(SHOTS); size = W * H * 3; k = 0; now = reader(names[0]); old = None; keep = None
    def one(r): raw = r.stdout.read(size); return np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32) if len(raw) == size else None
    for i in range(round(TOTAL * FPS)):
        t = i / FPS
        if k + 1 < len(names) and t >= SHOTS[names[k + 1]][0]: k += 1; old, now = now, reader(names[k])
        fr = one(now); fr = keep if fr is None else fr; keep = fr; since = t - SHOTS[names[k]][0]
        if old:
            prev = one(old) if since < MELT[names[k]] else None
            if prev is None: old.kill(); old = None
            else: q = ease(since / MELT[names[k]]); fr = prev * (1 - q) + fr * q
        enc.stdin.write(np.clip(fr * (1 - .9 * ramp(t, TOTAL - 1.0, TOTAL)), 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()
    for name, more in ((NAME, []), (NAME + '-phone', ['-vf', 'scale=1024:576:flags=lanczos'])):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/bare.mp4', '-an', *more, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '27', '-g', '48', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{ROOT}/public/film/{name}.mp4'], check=True)


def noises(sr, n, T, r, env, band):
    """The sounds that belong to the pictures: wind, a soft breath for every window, and the heavy gate."""
    made = band(250, 900, 1) * env([(0, 0), (1.2, .5), (10, .42), (17.5, .30), (22, .16), (38, .14), (41, .5), (45.5, .3), (TOTAL, 0)]) * (1 + .4 * np.sin(T * .7))
    for a in LIT:  # a soft breath of flame for every window
        i = int(a * sr); m = min(n - i, sr); u = np.arange(m) / sr; made[i:i + m] += .55 * np.convolve(r.standard_normal(m), np.ones(28) / 28, 'same') * np.minimum(1, u * 30) * np.exp(-u * 7) * 2.2
    i = int((SHOTS['gate'][0] + .9) * sr); m = n - i; u = np.arange(m) / sr; made[i:] += band(34, 95, 3)[i:] * 1.0 * np.clip(u / 1.2, 0, 1) * np.exp(-np.maximum(0, u - 2.4) * .9)  # the gate is heavy
    return made


def times(long):
    """Tells the game when everything happens."""
    with open(ROOT + '/src/content/ending.ts', 'w', encoding='utf-8', newline='\n') as f:
        f.write('/** The end of Ring 1, "The line goes home". Written by `python tools/film/ending.py game`: change the words and times there. */\nexport const ENDING_LENGTH = %.2f;\nexport const ENDING_LINES: { text: string; at: number; long: number }[] = [\n' % TOTAL)
        f.writelines("  { at: %.2f, long: %.2f, text: '%s' },\n" % (a, d, w) for (w, a), d in zip(LINES, long)); f.write('];\n/** When each shot begins. */\nexport const ENDING_SHOTS = { ' + ', '.join(f"'{s}': {a:.2f}" for s, (a, _) in SHOTS.items()) + ' };\n/** When each of the nine windows lights up. */\nexport const WINDOWS_LIT = [' + ', '.join(f'{a:.2f}' for a in LIT) + '];\n')


LOUD, SWELL = .12, [(0, 1)]  # how loud the made noises are, and where the music steps back


def sound(work):
    sr = 48000; n = int(TOTAL * sr); T = np.arange(n) / sr; r = np.random.default_rng(4); long = []
    def env(points): return np.interp(T, [p[0] for p in points], [p[1] for p in points])
    def load(f, ch): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-vn', '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-']), np.float32)
    def band(lo, hi, seed): x = np.fft.rfft(np.random.default_rng(seed).standard_normal(n)); f = np.fft.rfftfreq(n, 1 / sr); x *= np.exp(-((np.log(np.maximum(f, 1)) - math.log(math.sqrt(lo * hi))) / (math.log(hi / lo) / 2)) ** 2); y = np.fft.irfft(x, n); return y / np.abs(y).max()
    made = noises(sr, n, T, r, env, band)
    score = warp(load(f'{CLIPS}music.mp3', 2).reshape(-1, 2), sr, n, MUSIC); score = score * (10 ** (-19 / 20) / np.sqrt((score ** 2).mean() + 1e-9)); bed = score * env(SWELL)[:, None] + (LOUD * made / np.abs(made).max())[:, None]
    talk = np.zeros(n); power = lambda x: math.sqrt(float((x ** 2).mean()) + 1e-12); points = [(0, 1)]
    for k, (_, a) in enumerate(LINES, 1):
        v = load(f'{CLIPS}voice/{VOICE}-{k}.wav', 1); d = len(v) / sr; long.append(d); i = int(a * sr); talk[i:i + len(v)] += v[:n - i]
    level = power(np.concatenate([load(f'{CLIPS}voice/line-{k}.wav', 1) for k in (1, 5, 10)])) / power(talk[np.abs(talk) > 0]); talk *= level  # as loud as in the opening
    for (_, a), d in zip(LINES, long):
        i, j = int(a * sr), int((a + d) * sr); far = min(.95, power(talk[i:j]) * 10 ** (-11 / 20) / power(bed[i:j])); points += [(a - .4, 1), (a, far), (a + d - .3, far), (a + d + .8, 1)]
    out = np.clip((TOTAL - T) / 1.0, 0, 1); bed = bed * env(sorted(points))[:, None] * out[:, None]; talk = talk * 1.15 * out; top = .8 / max(np.abs(bed.mean(1) + talk).max(), .8)
    for name, x, how in ((NAME + '-music', bed, ['-b:a', '128k']), (NAME + '-voice', np.stack([talk, talk], 1), ['-ac', '1', '-b:a', '80k'])):
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', *how, f'{ROOT}/public/film/{name}.mp3'], stdin=subprocess.PIPE); p.communicate((np.tanh(x * 1.42) * top).astype(np.float32).tobytes())
    times(long)


def main():
    what, work = sys.argv[1], sys.argv[2].replace('\\', '/'); os.makedirs(work, exist_ok=True)
    if what == 'shot': draw(work, sys.argv[3])
    elif what == 'sheet': sheet(work)
    elif what == 'look':  # full pictures of single moments: look <work folder> 12.4 25.0
        for s in map(float, sys.argv[3:]):
            name = [n for n, (a, _) in SHOTS.items() if s >= a][-1]; a, b = SHOTS[name]; fr, at = ACT[name](s - a, b - a); camera(fr, at, at, 0, 0, s).save(f'{work}/look-{s:.1f}.jpg', quality=90)
    elif what == 'game': sound(work); film(work)
    elif what == 'sound': sound(work)


if __name__ == '__main__': main()
