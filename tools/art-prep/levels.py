"""Makes one wide map for each level: the Godmarket and every ring fill the whole screen on their own.
   python tools/art-prep/levels.py [pictures folder] [output folder] [level, or all] [preview folder]
The Market and Ring 1 are painted whole. Rings 2 and 3 are still cut out of the older paintings.
Every map comes with a second small picture: red is land, green never floods, blue is how far a spot is from the sea, so it can creep in."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
args = sys.argv[1:] + ['art/source/full', 'public/art', 'all', ''][len(sys.argv) - 1:]
SRC, OUT, ONLY, PREVIEW = args[:4]
PW, PH = 1680, 944
CAVE1 = [(.03,.42),(.09,.22),(.17,.10),(.25,.13),(.33,.06),(.42,-.05),(.66,-.05),(.72,.14),(.80,.30),(.90,.36),(.965,.5),(.985,.72),(.93,.92),(.80,1),(.10,1),(.02,.8)]
CAVE2 = [(.03,.42),(.10,.30),(.20,.20),(.33,.10),(.42,-.05),(.64,-.05),(.70,.08),(.80,.16),(.86,.33),(.95,.42),(.985,.6),(.97,.82),(.86,.95),(.70,1),(.12,1),(.02,.8)]
CAVE3 = [(.04,.40),(.10,.30),(.20,.24),(.27,.10),(.40,.02),(.62,.0),(.56,.18),(.56,.30),(.70,.26),(.78,.36),(.90,.40),(.99,.55),(1,.8),(1,1),(0,1),(0,.6)]
# name, left, top, how many times bigger, mirrored, outline to keep (None: the painting is already an island on black). content/world.ts has the same numbers.
LEVELS = {
  'map-2': dict(size=(2240, 1260), parts=[('terrace-2', 90, 20, 1.226, False, CAVE2)]),
  'map-3': dict(size=(2240, 1260), parts=[('terrace-3', 90, 60, 1.226, False, CAVE3)]),
}
# Paintings that are already a whole map. `k`: how many times bigger. `pad`: black added left and right. Shapes are points on the painting.
CITY = [(455,155),(455,275),(570,340),(750,375),(930,375),(1080,350),(1220,275),(1232,170),(1232,0),(455,0)]
WHOLE = {
  'map-0': dict(pic='map-market-dark', k=5/3, fade=95, dry=[[(180,430),(200,325),(285,215),(450,135),(645,85),(780,60),(840,48),(900,60),(1035,85),(1230,135),(1390,215),(1478,305),(1502,430),(1502,555),(1400,730),(1180,840),(935,882),(948,944),(732,944),(745,882),(500,838),(285,732),(180,560)]]),
  'map-0-tall': dict(pic='map-market-tall-dark', k=1.1, pad=1021, fade=240, dry=[[(33,690),(90,535),(190,415),(335,336),(420,318),(472,304),(530,318),(608,336),(752,415),(852,535),(908,690),(912,865),(842,1130),(705,1300),(548,1400),(642,1680),(300,1680),(396,1400),(230,1300),(98,1130),(33,865)]]),
  'map-1': dict(pic='map-ring-1-dark', k=5/3, never=[CITY, [(0,0),(1680,0),(1680,221),(0,221)]],
    sea=[[(0,221),(300,221),(255,285),(200,285),(170,275),(110,275),(80,305),(150,330),(240,322),(120,352),(60,372),(0,374)], [(1370,221),(1680,221),(1680,314),(1600,305),(1588,262),(1505,262),(1490,296),(1455,308),(1430,300),(1430,280),(1375,258)],
         [(0,600),(95,700),(270,790),(500,852),(735,905),(810,905),(820,944),(0,944)], [(945,905),(1170,862),(1360,775),(1550,700),(1680,610),(1680,944),(862,944),(870,905)]],
    water=[[(290,328),(320,335),(345,378),(330,398),(300,360)], [(352,405),(395,405),(505,450),(495,482),(440,465),(370,432)], [(535,478),(560,464),(660,490),(690,480),(745,510),(700,575),(655,625),(615,652),(560,610),(610,560),(652,510)], [(505,650),(575,650),(560,695),(505,742),(425,728),(470,690)], [(715,455),(745,410),(798,410),(762,470)],
           [(1345,352),(1430,305),(1475,308),(1440,335),(1400,355),(1385,378)], [(1220,460),(1300,395),(1360,392),(1300,440),(1232,476)], [(895,512),(1090,484),(1160,466),(1200,470),(1105,500),(1066,512),(1045,545),(1095,580),(1060,600),(1010,532),(920,545)], [(1100,608),(1150,602),(1260,728),(1190,742),(1105,650)]],
    pools=[(385,340,440,372),(1190,380,1260,412),(1385,412,1460,460),(860,460,920,490),(875,405,930,430),(755,515,815,545),(780,555,840,600),(950,540,1045,590),(975,740,1050,770)]),
}
rng = np.random.default_rng(4)
def load(name, scale=1., flip=False):
    im = Image.open(f'{SRC}/{name}.png').convert('RGB').resize((round(PW * scale), round(PH * scale)), Image.LANCZOS)
    if scale > 1.05: im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
    a = np.asarray(im, np.float32); return a[:, ::-1] if flip else a
def waves(H, W):
    """The waves painted under the third terrace, repeated and kept dark."""
    t3 = load('terrace-3'); strip = t3[int(PH * .89):int(PH * .985)]; warm = np.clip((strip[..., 0] - strip[..., 2] - 14) / 30, 0, 1)[..., None]; grey = strip.mean(2, keepdims=True); strip = strip * (1 - warm) + grey * np.array([.55, .75, .72]) * .5 * warm
    sh = strip.shape[0]; v = np.sin(np.linspace(0, np.pi, sh))[:, None, None] ** .7; sea = np.zeros((H, W, 3), np.float32); row = -30
    while row < H:
        s = strip[:, ::-1] if rng.random() < .5 else strip; s = np.roll(np.concatenate([s, s[:, ::-1], s], 1), int(rng.integers(0, 1600)), 1)[:, :W]; s = np.pad(s, ((0, 0), (0, max(0, W - s.shape[1])), (0, 0)), 'wrap') * v
        y0, y1 = max(0, row), min(H, row + sh); sea[y0:y1] = np.maximum(sea[y0:y1], s[y0 - row:y1 - row]); row += int(sh * .62)
    swell = nd.zoom(rng.random((9, 14)), (H / 9, W / 14), order=3)[:H, :W]; swell = np.clip((swell - .3) / .6, 0, 1); tint = np.array([.50, .74, .72], np.float32); lum = sea.mean(2, keepdims=True) / 255
    return (lum ** 1.25) * 255 * tint * (.20 + .34 * swell[..., None]) + np.array([3, 9, 11]) * (.4 + swell[..., None])
def build(name, size, parts):
    W, H = size; out = np.zeros((H, W, 3), np.float32); land = np.zeros((H, W), np.float32)
    for pic, x, y, scale, flip, edge in parts:
        a = load(pic, scale, flip); ph, pw = a.shape[:2]
        if True:                                                                         # cut the cave walls away
            big = Image.new('L', (pw + 400, ph + 400)); ImageDraw.Draw(big).polygon([(200 + u * pw, 200 + v * ph) for u, v in edge], fill=255)
            m = np.asarray(big.filter(ImageFilter.GaussianBlur(26)).crop((200, 200, 200 + pw, 200 + ph)), np.float32) / 255; m = np.clip((m - .35) / .5, 0, 1)
            e = np.clip(np.arange(pw) / 40, 0, 1); f = np.clip((ph - np.arange(ph)) / 40, 0, 1); m = m * e * e[::-1] * f[:, None]
            if y > 0: m = m * np.clip(np.arange(ph) / 70, 0, 1)[:, None]
            if pic == 'terrace-3': m = m * np.clip((ph - np.arange(ph) - 20) / 90, 0, 1)[:, None]
            shape = nd.binary_closing(np.pad(nd.binary_opening((a.max(2) * m) > 26, iterations=1), 60), iterations=26)[60:-60, 60:-60]; shape = nd.binary_opening(nd.binary_fill_holes(shape), iterations=12)
            if pic == 'terrace-3': shape[int(ph * .875):] = False
        x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + pw), min(H, y + ph); cut = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)); k = nd.gaussian_filter(shape.astype(np.float32), 5)[cut]
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1] * (1 - np.clip(k * 1.3, 0, 1)[..., None]), a[cut] * m[cut][..., None]); land[y0:y1, x0:x1] = np.maximum(land[y0:y1, x0:x1], k)
    small = lambda f: np.asarray(Image.fromarray(nd.distance_transform_edt(f[::2, ::2]).astype(np.float32) * 2).resize((W, H), Image.BILINEAR)).copy()
    inside = small(land > .5); shore = np.clip(small(land < .5) / 46, 0, 1); shore[land >= .5] = 0
    out = np.maximum(out, waves(H, W) * (1 - np.clip(land * 1.2, 0, 1))[..., None] * np.maximum(shore, .15)[..., None]).astype(np.float32)
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)); img.save(f'{OUT}/{name}.webp', quality=84, method=4)
    mask = np.stack([np.clip(land, 0, 1) * 255, land * 0, np.clip(inside / 330, 0, 1) * 255], 2).astype(np.uint8); Image.fromarray(mask).resize((W // 4, H // 4), Image.BILINEAR).save(f'{OUT}/{name}-sea.webp', quality=92, method=4)
    if PREVIEW: img.resize((1992, 1120), Image.LANCZOS).save(f'{PREVIEW}/{name}.jpg', quality=88); Image.fromarray(mask).resize((996, 560)).save(f'{PREVIEW}/{name}-mask.jpg')
    print(name, img.size)
def whole(name, pic, k, dry=(), sea=(), never=(), water=(), pools=(), pad=0, fade=0):
    im = Image.open(f'{SRC}/{pic}.png').convert('RGB'); pw, ph = im.size; a = np.asarray(im, np.float32); lum = nd.gaussian_filter(a.mean(2), 1.5); f = lambda shapes: np.asarray(poly((pw, ph), shapes)) > 0
    blue = nd.gaussian_filter(a[..., 2] - a[..., 0], 2); land = np.ones((ph, pw), bool); inside = np.full((ph, pw), 1.); solid = lambda m, n: nd.binary_dilation(nd.binary_opening(nd.binary_closing(m, iterations=4), iterations=3), iterations=n)
    if dry: land = f(dry) | solid(lum > 62, 3)                                        # the city, and the drowned houses that still stand out of the water
    if sea:
        out = f(sea) & ~solid(lum > 78, 2); canal = f(water) | f([[(x0, y0), (x1, y0), (x1, y1), (x0, y1)] for x0, y0, x1, y1 in pools]); canal &= nd.binary_opening(nd.binary_closing((blue > 9) | (lum < 26), iterations=3), iterations=1); land = ~(out | canal)
        d = nd.distance_transform_edt(~f(sea)); inside = np.clip(d / 470, 0, .97)
    mask = np.stack([land * 255., f(never) * 255., inside * 255.], 2).astype(np.uint8)
    im = Image.fromarray((np.maximum(a - 5, 0) * 1.02).clip(0, 255).astype(np.uint8)).resize((round(pw * k), round(ph * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.8, 85, 2)); m = Image.fromarray(mask).filter(ImageFilter.GaussianBlur(1))
    if fade: im = Image.fromarray((np.asarray(im, np.float32) * np.clip((im.height - np.arange(im.height)) / (fade * k), 0, 1)[:, None, None] ** 1.2).astype(np.uint8))      # the road runs out into the dark
    if pad:                                                                          # a tall painting stands in the middle of a wide black one, and its sides melt into the dark
        e = np.clip(np.arange(pw) / 60, 0, 1); e = np.clip(e * e[::-1], 0, 1)[None, :, None]; t = np.asarray(im.resize((round(pw * k), round(ph * k)))) * np.asarray(Image.fromarray((e[0, :, 0] * 255).astype(np.uint8)[None]).resize((round(pw * k), 1)), np.float32)[0][None, :, None] / 255
        W = round((pw + pad * 2) * k); wide = Image.new('RGB', (W, im.height)); wide.paste(Image.fromarray(t.astype(np.uint8)), (round(pad * k), 0)); im = wide; mm = Image.new('RGB', (pw + pad * 2, ph)); mm.paste(m, (pad, 0)); m = mm
    im.save(f'{OUT}/{name}.webp', quality=82, method=5); m.resize((1000, round(1000 * m.height / m.width)), Image.BILINEAR).save(f'{OUT}/{name}-sea.webp', quality=92, method=4)
    if PREVIEW: im.resize((1680, round(1680 * im.height / im.width))).save(f'{PREVIEW}/{name}.jpg', quality=88); Image.blend(Image.open(f'{SRC}/{pic}.png').convert('RGB'), Image.fromarray(mask), .45).save(f'{PREVIEW}/{name}-mask.jpg')
    print(name, im.size)
def poly(size, shapes):
    im = Image.new('L', size); d = ImageDraw.Draw(im)
    for s in shapes: d.polygon(s, fill=255)
    return im
for name, spec in WHOLE.items():
    if ONLY in ('all', name): whole(name, **spec)
for name, spec in LEVELS.items():
    if ONLY in ('all', name): build(name, **spec)
