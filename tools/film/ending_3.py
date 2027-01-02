"""The end of Ring 3: "A name on the card". Uses everything in ending.py, with its own shots, sounds, and eight Reading Lamps.

    python tools/film/ending_3.py shot  <work folder> <drawers|snow|lamps|card|beyond>
    python tools/film/ending_3.py sheet <work folder>
    python tools/film/ending_3.py look  <work folder> 8.0 24.0 39.0 47.0
    python tools/film/ending_3.py game  <work folder>

Composes clean animated woodcut scenes from existing approved Ring 3 art when film-3-*.png stills aren't present:
  - drawers (0.0–11.0s): The Unread Index's card drawers shutting and pages settling.
  - snow    (11.0–19.0s): Blank pages drifting softly across the silent printing district & rails.
  - lamps   (19.0–35.0s): Eight Reading Lamps igniting one by one across the town (synced to the 8 clerks).
  - card    (35.0–43.5s): One warm card at the open Archive Gate reveals the name at last: Bryn.
  - beyond  (43.5–52.0s): Pull back past the third great wall into the vast dark beyond.

Voice clips (optional): art/source/film/voice/end3-1.wav .. end3-4.wav. If missing, writes a clean silent voice track so captions, music and sound effects stay 100% synced."""
import sys, os, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
import cut, ending as E
from cut import W, H, FPS, PW, PH, FULL, CLIPS, ROOT, ramp, flicker, camera, warm, noise, warp

E.NAME, E.VOICE = 'ending-3', 'end3'
E.LINES = [
    ('One by one, the drawers clicked shut, and the drifting paper stopped.', 1.4),
    ('Eight reading lamps lit across the Archives, one for every clerk you remembered.', 19.6),
    ('At the open gate, one warm card lay in the centre drawer: Bryn.', 35.8),
    ('Beyond the third wall, something vast shifted in the dark.', 44.2),
]
E.SHOTS = {
    'drawers': (0.0, 11.0),
    'snow':    (11.0, 19.0),
    'lamps':   (19.0, 35.0),
    'card':    (35.0, 43.5),
    'beyond':  (43.5, 52.0),
}
E.TOTAL = 52.0
E.MELT = {'snow': 1.1, 'lamps': 1.2, 'card': 1.3, 'beyond': 1.4}
E.MUSIC = [(0.0, 1.0), (93.4, 21.0)]
# Eight Reading Lamps across the district (mapped onto 1344x756 map-ring-3.png coords)
LAMPS = [
    (260, 290, 128), (505, 250, 120), (835, 295, 130), (1080, 250, 120),
    (360, 470, 132), (670, 460, 135), (960, 470, 132), (672, 625, 145),
]
E.LIT = [20.4 + k * 1.45 for k in range(8)]
yy, xx = cut.yy, cut.xx

# Deterministic drifting blank pages used by drawers/snow shots
_RNG = np.random.default_rng(31)
PAGES = [(_RNG.uniform(0, PW), _RNG.uniform(-PH, PH), _RNG.uniform(22, 48), _RNG.uniform(10, 20), _RNG.uniform(0, 6.28), _RNG.uniform(0.7, 1.3)) for _ in range(34)]

def _load(path, mode='RGB', size=(PW, PH)):
    return np.asarray(Image.open(path).convert(mode).resize(size, Image.LANCZOS), np.float32) / 255.0

def _has_still(name):
    return os.path.exists(f'{FULL}{name}.png')

def _font(size):
    for cand in [
        'C:/Windows/Fonts/georgia.ttf',
        'C:/Windows/Fonts/times.ttf',
        'C:/Windows/Fonts/arial.ttf',
    ]:
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()

def _stamp_pages(fr, t, fall_scale=1.0, alpha_mul=1.0):
    """Overlays soft falling bone-white blank paper sheets."""
    out = fr.copy()
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGB')
    d = ImageDraw.Draw(im, 'RGBA')
    for x0, y0, spd, sz, ph, rot_s in PAGES:
        px = (x0 + math.sin(t * 0.9 + ph) * 34 + t * 14) % (PW + 60) - 30
        py = (y0 + t * spd * fall_scale) % (PH + 60) - 30
        ang = math.sin(t * 1.4 * rot_s + ph) * 0.6
        ca, sa = math.cos(ang), math.sin(ang)
        hw, hh = sz * 0.52, sz * 0.68
        pts = [(px + ca * dx - sa * dy, py + sa * dx + ca * dy) for dx, dy in [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]]
        al = int(np.clip(185 * alpha_mul, 0, 220))
        d.polygon(pts, fill=(226, 218, 198, al), outline=(28, 24, 30, int(al * 0.7)))
    return np.asarray(im, np.float32) / 255.0

def _vignette(fr, strength=0.55):
    r = np.hypot((xx - PW * 0.5) / (PW * 0.58), (yy - PH * 0.5) / (PH * 0.62))
    v = np.clip(1.0 - np.clip(r - 0.35, 0, 1) ** 1.7 * strength, 0.08, 1.0)[..., None]
    return fr * v

def drawers(t, d, S={}):
    """Shot 1: The Unread Index slows; drawers click shut; warm light finds the centre drawer."""
    if not S:
        if _has_still('film-3-drawers'):
            base = _load(f'{FULL}film-3-drawers.png')
        else:
            boss = Image.open(ROOT + '/src/stage/carved/art/foes/archive-boss.webp').convert('RGBA')
            canvas = Image.new('RGB', (PW, PH), (0, 0, 0))
            bh = int(PH * 0.90)
            bw = int(bh * boss.width / boss.height)
            b2 = boss.resize((bw, bh), Image.LANCZOS)
            canvas.paste(b2.convert('RGB'), ((PW - bw) // 2, (PH - bh) // 2 + 12), b2)
            base = np.asarray(canvas, np.float32) / 255.0
        S['f'] = cut.boil(base)
        S['glow'] = np.exp(-(((xx - PW * 0.49) / 185) ** 2 + ((yy - PH * 0.58) / 160) ** 2))[..., None]
    fr = S['f'][int(t * 5) % 3]
    settle = ramp(t, 1.5, 9.5)
    if not _has_still('film-3-drawers'):
        fr = _stamp_pages(fr, t, fall_scale=1.1 - 0.65 * settle, alpha_mul=0.55 - 0.25 * settle)
    lamp = (0.28 + 0.72 * ramp(t, 0.2, 3.0)) * (1.0 - 0.45 * ramp(t, d - 1.6, d))
    warm_lift = S['glow'] * (0.22 + 0.55 * ramp(t, 3.5, 8.5)) * flicker(t, 2, 0.08) * np.array([1.1, 0.72, 0.28], np.float32)
    p = ramp(t, 0, d)
    return _vignette(fr * lamp + warm_lift, 0.65), (0.50, 0.52 + 0.02 * p, 1.04 + 0.22 * p)

def snow(t, d, S={}):
    """Shot 2: Loose blank pages settle like snow over the silent printing town."""
    if not S:
        base = _load(f'{FULL}film-3-snow.png' if _has_still('film-3-snow') else f'{FULL}map-ring-3.png')
        grey = base.mean(-1, keepdims=True)
        cold = np.clip(grey * np.array([0.46, 0.46, 0.58], np.float32), 0, 1)
        S['f'] = cut.boil(cold)
    fr = S['f'][int(t * 5) % 3]
    if not _has_still('film-3-snow'):
        fr = _stamp_pages(fr, t + 4.0, fall_scale=0.85, alpha_mul=0.78)
    p = ramp(t, 0, d)
    return _vignette(fr * (0.72 + 0.28 * ramp(t, 0, 1.6)), 0.58), (0.48 + 0.05 * p, 0.44 + 0.06 * p, 1.18 - 0.10 * p)

def lamps(t, d, S={}):
    """Shot 3: Eight Reading Lamps ignite one by one across Ring 3 (synced to 8 clerks)."""
    if not S:
        base = _load(f'{FULL}film-3-lamps.png' if _has_still('film-3-lamps') else f'{FULL}map-ring-3.png')
        grey = base.mean(-1, keepdims=True)
        cold = np.clip(grey - 0.03, 0, 1) ** 1.15 * np.array([0.36, 0.36, 0.46], np.float32)
        S['on'] = cut.boil(base * np.array([1.08, 0.98, 0.92], np.float32))
        S['off'] = cut.boil(cold)
        S['reach'] = [np.clip(np.exp(-(np.hypot(xx - lx, (yy - ly) * 0.95) / r) ** 2 * 1.25) * 1.15, 0, 1)[..., None] for lx, ly, r in LAMPS]
        S['halo'] = [np.exp(-(np.hypot(xx - lx, yy - ly) / (r * 0.34)) ** 2)[..., None] for lx, ly, r in LAMPS]
    k = int(t * 5) % 3
    now = t + E.SHOTS['lamps'][0]
    on, off = S['on'][k], S['off'][k]
    miss = np.ones((PH, PW, 1), np.float32)
    air = 0.0
    for j, a in enumerate(E.LIT):
        if now < a:
            continue
        s = now - a
        up = (1.0 - math.exp(-s * 3.4)) * flicker(t, j * 1.9, 0.06)
        miss = miss * (1.0 - S['reach'][j] * min(1.0, up))
        air = air + S['halo'][j] * (0.09 * up + 0.36 * math.exp(-s * 2.0) * min(1.0, s * 10.0))
    all_ = ramp(now, E.LIT[-1] + 0.4, E.LIT[-1] + 2.8)
    much = 1.0 - miss * (1.0 - 0.72 * all_)
    fr = off + (on - off) * much + air * np.array([1.0, 0.66, 0.28], np.float32) * (0.28 + on)
    p = ramp(t, 0, d)
    return _vignette(fr, 0.48), (0.50, 0.48 - 0.02 * p, 1.02 + 0.14 * p)

def card(t, d, S={}):
    """Shot 4: One warm card rests at the open gate — the name appears at last: Bryn."""
    if not S:
        im = Image.new('RGB', (PW, PH), (10, 9, 12))
        # Subtle stone desk/arch backdrop from map-ring-3 blurred dark
        bg = Image.open(f'{FULL}map-ring-3.png').convert('RGB').resize((PW, PH), Image.LANCZOS)
        bg = np.asarray(bg, np.float32) / 255.0
        bg = gaussian_filter(bg, (3.0, 3.0, 0)) * np.array([0.16, 0.15, 0.20], np.float32)
        S['bg'] = bg
        # Hand-carved bone card with brass-corner ink border
        card_im = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
        dr = ImageDraw.Draw(card_im)
        cx, cy, cw, ch = PW // 2, PH // 2 + 10, 560, 330
        dr.rectangle((cx - cw // 2 - 12, cy - ch // 2 - 12, cx + cw // 2 + 12, cy + ch // 2 + 12), fill=(18, 15, 18, 255))
        dr.rectangle((cx - cw // 2, cy - ch // 2, cx + cw // 2, cy + ch // 2), fill=(224, 212, 184, 255), outline=(42, 34, 26, 255), width=6)
        dr.rectangle((cx - cw // 2 + 18, cy - ch // 2 + 18, cx + cw // 2 - 18, cy + ch // 2 - 18), outline=(120, 96, 64, 255), width=2)
        S['card_blank'] = np.asarray(card_im, np.float32) / 255.0
        named = card_im.copy()
        dn = ImageDraw.Draw(named)
        fnt = _font(118)
        txt = 'Bryn'
        bb = dn.textbbox((0, 0), txt, font=fnt)
        dn.text((cx - (bb[2] - bb[0]) // 2, cy - (bb[3] - bb[1]) // 2 - 18), txt, fill=(38, 26, 18, 255), font=fnt)
        S['card_named'] = np.asarray(named, np.float32) / 255.0
        S['pool'] = np.exp(-(((xx - cx) / 420) ** 2 + ((yy - cy) / 290) ** 2))[..., None]
    reveal = ramp(t, 2.2, 5.2)
    c_rgba = S['card_blank'] * (1.0 - reveal) + S['card_named'] * reveal
    ca = c_rgba[..., 3:4]
    fr = S['bg'] * (1.0 - ca) + c_rgba[..., :3] * ca
    warm_glow = S['pool'] * (0.45 + 0.55 * ramp(t, 0.2, 2.0)) * flicker(t, 5, 0.06)
    fr = fr * (0.35 + 0.72 * warm_glow) + S['pool'] * 0.14 * np.array([1.0, 0.68, 0.28], np.float32)
    p = ramp(t, 0, d)
    return _vignette(fr, 0.55), (0.50, 0.51, 1.00 + 0.16 * p)

def beyond(t, d, S={}):
    """Shot 5: Pull back past the third great wall into the vast dark beyond, where something huge shifts."""
    if not S:
        has_still = _has_still('film-3-beyond')
        base = _load(f'{FULL}film-3-beyond.png' if has_still else f'{FULL}map-ring-3.png')
        S['has'] = has_still
        S['base'] = base * np.array([0.82, 0.80, 0.88] if has_still else [0.52, 0.48, 0.62], np.float32)
        S['glow'] = np.exp(-(((xx - PW * 0.50) / 340) ** 2 + ((yy - PH * 0.52) / 260) ** 2))[..., None]
        S['n'] = noise(38, 17)[..., None]
    p = ramp(t, 0, d)
    pull = ramp(t, 0.5, d)
    fade_out = 1.0 - 0.88 * ramp(t, d - 1.8, d)
    if S['has']:
        fr = S['base'] * (1.0 - 0.35 * pull) + S['glow'] * (0.14 * (1.0 - 0.55 * pull)) * np.array([1.0, 0.68, 0.30], np.float32)
        return _vignette(fr * fade_out, 0.56), (0.50, 0.47 + 0.02 * p, 1.18 - 0.16 * p)
    # Fallback silhouette when no dedicated painting exists
    cx = PW * (0.44 + 0.12 * p)
    cy = PH * 0.78
    sil = np.exp(-(((xx - cx) / 360) ** 2 + ((yy - cy) / 210) ** 2))
    sil_edge = np.clip((sil - 0.30) * 6.0, 0, 1)[..., None]
    fr = S['base'] * (1.0 - 0.78 * pull) + S['glow'] * (0.30 * (1.0 - 0.65 * pull)) * np.array([1.0, 0.68, 0.30], np.float32)
    fr = fr * (1.0 - sil_edge * 0.92 * ramp(t, 1.2, 4.5))
    return _vignette(fr * fade_out, 0.72), (0.50, 0.48 + 0.04 * p, 1.32 - 0.32 * p)

E.ACT = {'drawers': drawers, 'snow': snow, 'lamps': lamps, 'card': card, 'beyond': beyond}

def noises(sr, n, T, r, env, band):
    """Wind, quiet drawer clicks, fluttering paper, eight soft reading-lamp chimes, and a deep distant shift."""
    made = band(180, 680, 11) * env([(0, 0), (1.0, .28), (11, .22), (18, .30), (34, .16), (43, .24), (50, .34), (E.TOTAL, 0)])
    # Six wooden drawer clicks during shot 1
    for a in (1.8, 3.3, 4.7, 6.2, 7.8, 9.4):
        i = int(a * sr); m = min(n - i, int(.18 * sr)); u = np.arange(m) / sr
        click = (r.standard_normal(m) * np.exp(-u * 65) * 0.7 + np.sin(2 * np.pi * 165 * u) * np.exp(-u * 28) * 0.55)
        made[i:i + m] += click * 1.4
    # Eight soft lamp-ignition chimes + warm flame breaths
    notes = [293.66, 329.63, 349.23, 392.00, 440.00, 466.16, 523.25, 587.33]
    for a, hz in zip(E.LIT, notes):
        i = int(a * sr); m = min(n - i, int(1.8 * sr)); u = np.arange(m) / sr
        breath = 0.35 * np.convolve(r.standard_normal(m), np.ones(24) / 24, 'same') * np.minimum(1, u * 30) * np.exp(-u * 6)
        chime = 0.42 * (np.sin(2 * np.pi * hz * u) * np.exp(-u * 2.1) + 0.35 * np.sin(4 * np.pi * hz * u) * np.exp(-u * 4.5)) * np.minimum(1, u * 80)
        made[i:i + m] += (breath + chime) * 1.6
    # Deep low distant swell past the third wall
    i = int(45.0 * sr); m = n - i; u = np.arange(m) / sr
    made[i:] += band(32, 78, 19)[i:] * 1.5 * np.clip(u / 1.8, 0, 1) * np.exp(-np.maximum(0, u - 3.6) * 0.8)
    return made

def times(long):
    with open(ROOT + '/src/content/ending-3.ts', 'w', encoding='utf-8', newline='\n') as f:
        f.write('/** The end of Ring 3, "A name on the card". Written by `python tools/film/ending_3.py game`: change the words and times there. */\n')
        f.write('export const ARCHIVE_LENGTH = %.2f;\n' % E.TOTAL)
        f.write('export const ARCHIVE_LINES: { text: string; at: number; long: number }[] = [\n')
        f.writelines("  { at: %.2f, long: %.2f, text: '%s' },\n" % (a, d, w) for (w, a), d in zip(E.LINES, long))
        f.write('];\n/** When each shot begins. */\n')
        f.write('export const ARCHIVE_SHOTS = { ' + ', '.join(f"'{s}': {a:.2f}" for s, (a, _) in E.SHOTS.items()) + ' };\n')
        f.write('/** When each of the eight reading lamps lights up. */\n')
        f.write('export const ARCHIVE_LAMPS_LIT = [' + ', '.join(f'{a:.2f}' for a in E.LIT) + '];\n')

def sound(work):
    """Writes ending-3-music.mp3 + ending-3-voice.mp3 (uses real end3-1..4.wav if present, otherwise clean synced silence)."""
    sr = 48000; n = int(E.TOTAL * sr); T = np.arange(n) / sr; r = np.random.default_rng(7); long = []
    def env(points): return np.interp(T, [p[0] for p in points], [p[1] for p in points])
    def load(f, ch): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-vn', '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-']), np.float32)
    def band(lo, hi, seed):
        x = np.fft.rfft(np.random.default_rng(seed).standard_normal(n)); f = np.fft.rfftfreq(n, 1 / sr)
        x *= np.exp(-((np.log(np.maximum(f, 1)) - math.log(math.sqrt(lo * hi))) / (math.log(hi / lo) / 2)) ** 2)
        y = np.fft.irfft(x, n); return y / np.abs(y).max()
    made = noises(sr, n, T, r, env, band)
    score = warp(load(f'{CLIPS}music.mp3', 2).reshape(-1, 2), sr, n, E.MUSIC)
    score = score * (10 ** (-19 / 20) / np.sqrt((score ** 2).mean() + 1e-9))
    bed = score * env([(0, 1), (12, .82), (20, 1), (34, .92), (43, .72), (49, .9)])[:, None] + (0.28 * made / max(np.abs(made).max(), 1e-6))[:, None]
    talk = np.zeros(n, np.float32)
    has_voice = all(os.path.exists(f'{CLIPS}voice/{E.VOICE}-{k}.wav') for k in range(1, len(E.LINES) + 1))
    points = [(0, 1)]
    if has_voice:
        power = lambda x: math.sqrt(float((x ** 2).mean()) + 1e-12)
        for k, (_, a) in enumerate(E.LINES, 1):
            v = load(f'{CLIPS}voice/{E.VOICE}-{k}.wav', 1); d = len(v) / sr; long.append(d)
            i = int(a * sr); talk[i:i + len(v)] += v[:n - i]
        level = power(np.concatenate([load(f'{CLIPS}voice/line-{k}.wav', 1) for k in (1, 5, 10)])) / power(talk[np.abs(talk) > 0]); talk *= level
        for (_, a), d in zip(E.LINES, long):
            i, j = int(a * sr), int((a + d) * sr); far = min(.95, power(talk[i:j]) * 10 ** (-11 / 20) / power(bed[i:j]))
            points += [(a - .4, 1), (a, far), (a + d - .3, far), (a + d + .8, 1)]
    else:
        for w, _ in E.LINES:
            long.append(round(max(3.2, len(w.split()) * 0.42), 2))
    out = np.clip((E.TOTAL - T) / 1.0, 0, 1)
    bed = bed * env(sorted(points))[:, None] * out[:, None]
    talk = talk * 1.15 * out
    top = .8 / max(np.abs(bed.mean(1) + talk).max(), .8)
    for name, x, how in ((E.NAME + '-music', bed, ['-b:a', '128k']), (E.NAME + '-voice', np.stack([talk, talk], 1), ['-ac', '1', '-b:a', '80k'])):
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', *how, f'{ROOT}/public/film/{name}.mp3'], stdin=subprocess.PIPE)
        p.communicate((np.tanh(x * 1.42) * top).astype(np.float32).tobytes())
    times(long)

E.sound = sound
E.noises = noises
E.times = times

def main():
    what, work = sys.argv[1], sys.argv[2].replace('\\', '/')
    os.makedirs(work, exist_ok=True)
    if what == 'shot': E.draw(work, sys.argv[3])
    elif what == 'sheet': E.sheet(work)
    elif what == 'look':
        for s in map(float, sys.argv[3:]):
            name = [n for n, (a, _) in E.SHOTS.items() if s >= a][-1]; a, b = E.SHOTS[name]
            fr, at = E.ACT[name](s - a, b - a); camera(fr, at, at, 0, 0, s).save(f'{work}/look-{s:.1f}.jpg', quality=90)
    elif what == 'sound': sound(work)
    elif what == 'game':
        sound(work)
        E.film(work)
    elif what == 'all':
        for n in E.SHOTS: E.draw(work, n)
        E.sheet(work)
        sound(work)
        E.film(work)

if __name__ == '__main__':
    main()
