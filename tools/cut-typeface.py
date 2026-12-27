"""Cuts the game's own display typeface, "Godmarket Carved", and its logo.

Every letter is a path walked by one slanted knife nib, so thick and thin fall where a real blade
would leave them. Curves are facets, not circles. The edges are then chipped a little.
Run:  python tools/cut-typeface.py
Makes: src/styles/fonts/godmarket-carved.woff2 and public/logo.svg
"""
import math, os, random
from shapely.geometry import Polygon, MultiPoint, MultiPolygon, LineString, box
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

H = 700
NIB = [(-66, -4), (46, -31), (66, 6), (-44, 31)]

def nib(p, s=1.0, thin=1.0):
    return [(p[0] + x * s, p[1] + y * s * thin) for x, y in NIB]

def walk(pts, ends=(1.16, 1.16), mid=.93):
    """One cut of the knife. It presses harder where it enters and leaves the wood."""
    out, n = [], len(pts)
    if n == 2:  # give straight cuts a waist
        (x0, y0), (x1, y1) = pts
        pts = [pts[0], ((x0 + x1) / 2, (y0 + y1) / 2), pts[1]]; n = 3
    size = [ends[0] if i == 0 else ends[1] if i == n - 1 else mid for i in range(n)]
    for i in range(n - 1):
        out.append(MultiPoint(nib(pts[i], size[i]) + nib(pts[i + 1], size[i + 1])).convex_hull)
    return unary_union(out)

def arc(cx, cy, rx, ry, a0, a1, n):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

T, B = H - 26, 26            # where the middle of the nib sits at the top and bottom
S = lambda *p, **k: walk(list(p), **k)
def spur(x, y, d):           # the flick left when the blade leaves a stem
    return Polygon([(x - 62 * d, y - 22), (x + 104 * d, y - 26 if d > 0 else y - 30), (x + 40 * d, y + 34), (x - 50 * d, y + 28)]) if d else Polygon()
def stem(x, y0=B, y1=T):
    return unary_union([S((x, y0), (x, y1)), Polygon([(x - 104, y1 - 2), (x - 40, y1 + 34), (x + 20, y1 + 30), (x - 30, y1 - 62)]), Polygon([(x + 104, y0 + 6), (x + 42, y0 - 32), (x - 20, y0 - 28), (x + 30, y0 + 62)])])

def glyphs():
    g = {}
    g['A'] = (unary_union([S((70, B), (318, T), ends=(1, .8), mid=.62), S((300, T), (560, B), mid=1.02), S((190, 232), (440, 246), mid=.8, ends=(.9, .8))]), 630)
    g['B'] = (unary_union([stem(110), S((110, T), (300, T - 4), (408, 590), (396, 462), (300, 384), (130, 372), mid=.92, ends=(.8, .7)), S((290, 380), (420, 322), (462, 208), (404, 74), (290, B), (110, B), ends=(.7, .8))]), 545)
    g['C'] = (S((520, 566), (440, T - 6), (318, T), (178, 616), (96, 470), (84, 310), (140, 138), (262, 38), (398, B + 4), (528, 128), ends=(1.18, .8)), 580)
    g['D'] = (unary_union([stem(110), S((110, T), (320, T - 6), (470, 588), (546, 430), (540, 262), (456, 104), (312, 30), (110, B), ends=(.8, .8))]), 640)
    g['E'] = (unary_union([stem(110), S((110, T), (440, T + 4), ends=(.8, 1.12)), S((110, 366), (376, 376), ends=(.7, 1), mid=.85), S((110, B), (462, B - 2), ends=(.8, 1.22))]), 520)
    g['F'] = (unary_union([stem(110), S((110, T), (438, T + 4), ends=(.8, 1.16)), S((110, 350), (374, 362), ends=(.7, 1.02), mid=.85)]), 485)
    g['G'] = (unary_union([S((528, 570), (444, T - 6), (320, T), (178, 616), (96, 470), (84, 310), (140, 138), (262, 38), (400, B + 2), (516, 70), ends=(1.18, .9)), S((516, 36), (516, 306), ends=(1.02, 1.1)), S((362, 312), (560, 318), mid=.8, ends=(.9, .8))]), 632)
    g['H'] = (unary_union([stem(110), stem(490), S((110, 352), (490, 366), mid=.85, ends=(.7, .7))]), 602)
    g['I'] = (stem(118), 236)
    g['J'] = (unary_union([S((286, T), (286, 190), (232, 66), (120, 8), (40, 34), ends=(1.16, 1)), Polygon([(182, T), (246, T + 34), (306, T + 30), (256, T - 62)])]), 400)
    g['K'] = (unary_union([stem(110), S((480, T), (150, 330), mid=.66, ends=(1.06, .6)), S((236, 416), (366, 230), (530, B), ends=(.7, 1.2))]), 590)
    g['L'] = (unary_union([stem(110), S((110, B), (448, B - 2), ends=(.8, 1.24))]), 490)
    g['M'] = (unary_union([S((92, B), (134, T), ends=(1.02, .7), mid=.72), S((134, T), (374, 128), ends=(1.06, .7)), S((374, 128), (608, T), ends=(.6, .8), mid=.62), S((608, T), (648, B), ends=(1.06, 1.16))]), 756)
    g['N'] = (unary_union([S((104, B), (104, T), ends=(1.02, .8), mid=.7), S((104, T), (516, 40), ends=(1.12, .8)), S((522, 40), (522, T), ends=(.7, 1.06), mid=.7)]), 626)
    ring = arc(326, 350, 244, 324, 98, 458, 11)
    g['O'] = (S(*ring, ends=(.93, .93)), 652)
    g['P'] = (unary_union([stem(110), S((110, T), (320, T - 4), (438, 584), (436, 434), (330, 330), (120, 312), ends=(.8, .7))]), 522)
    g['Q'] = (unary_union([S(*ring, ends=(.93, .93)), S((318, 176), (440, 58), (610, -84), ends=(.7, 1.1))]), 660)
    g['R'] = (unary_union([stem(110), S((110, T), (316, T - 4), (430, 590), (426, 452), (324, 360), (120, 344), ends=(.8, .7)), S((276, 348), (384, 200), (544, B), ends=(.7, 1.22))]), 590)
    g['S'] = (S((420, 560), (350, T - 8), (236, T), (120, 610), (104, 486), (190, 398), (330, 330), (420, 240), (404, 104), (296, 28), (164, 30), (70, 132), ends=(1.1, 1.16), mid=.95), 500)
    g['T'] = (unary_union([S((300, B), (300, T), ends=(1.18, 1)), S((56, T - 6), (546, T + 6), ends=(1.28, 1.24), mid=.95), Polygon([(12, 700), (36, 588), (96, 660)]), Polygon([(588, 712), (578, 594), (512, 668)])]), 602)
    g['U'] = (unary_union([S((108, T), (108, 230), (168, 84), (296, 26), (420, 84), (474, 220), ends=(1.18, .8)), S((478, 200), (478, T), ends=(.7, 1.1), mid=.74)]), 588)
    g['V'] = (unary_union([S((74, T), (322, 34), ends=(1.2, .9)), S((326, 34), (556, T), ends=(.7, 1.04), mid=.64)]), 618)
    g['W'] = (unary_union([S((70, T), (246, 36), ends=(1.18, .9)), S((250, 36), (424, 580), ends=(.7, .7), mid=.64), S((420, 580), (606, 36), ends=(.96, .9)), S((610, 36), (786, T), ends=(.7, 1.04), mid=.64)]), 850)
    g['X'] = (unary_union([S((92, T), (508, B), ends=(1.2, 1.2)), S((490, T), (86, B), ends=(1.02, 1.02), mid=.64)]), 594)
    g['Y'] = (unary_union([S((72, T), (300, 340), ends=(1.2, .9)), S((536, T), (304, 340), ends=(1.02, .7), mid=.64), S((302, 340), (302, B), ends=(.9, 1.2))]), 600)
    g['Z'] = (unary_union([S((92, T - 4), (470, T + 2), ends=(1.2, .9)), S((468, T), (84, B), ends=(.8, .8), mid=.78), S((84, B), (490, B - 2), ends=(.9, 1.26))]), 550)
    # numbers
    g['0'] = (S(*arc(258, 350, 184, 322, 98, 458, 10), ends=(.93, .93)), 516)
    g['1'] = (unary_union([stem(200), S((66, 552), (196, T), ends=(1, .7), mid=.7)]), 350)
    g['2'] = (unary_union([S((84, 540), (150, 646), (264, T), (384, 604), (404, 480), (320, 330), (82, 40), ends=(1.14, .8)), S((82, B), (448, B), ends=(.9, 1.24))]), 500)
    g['3'] = (unary_union([S((92, 590), (176, T - 6), (300, T - 8), (384, 584), (360, 450), (222, 376), ends=(1.14, .7)), S((222, 376), (380, 320), (420, 190), (340, 60), (204, B), (70, 110), ends=(.7, 1.16))]), 498)
    g['4'] = (unary_union([S((330, T), (56, 226), ends=(.9, .8), mid=.62), S((52, 218), (490, 218), ends=(.9, 1.1), mid=.85), S((342, B - 6), (342, T), ends=(1.18, .96))]), 520)
    g['5'] = (unary_union([S((404, T), (128, T - 4), ends=(1.18, .8)), S((124, T), (104, 392), ends=(.8, .7), mid=.76), S((104, 392), (250, 424), (384, 350), (418, 208), (344, 70), (208, B), (72, 106), ends=(.7, 1.16))]), 492)
    g['6'] = (S((410, 612), (300, T - 4), (168, 590), (92, 420), (88, 230), (154, 78), (272, B), (390, 92), (424, 224), (356, 366), (238, 404), (106, 300), ends=(1.1, .7)), 510)
    g['7'] = (unary_union([S((66, T - 4), (430, T), ends=(1.24, .9)), S((430, T), (300, 380), (212, B), ends=(.8, 1.2))]), 474)
    g['8'] = (unary_union([S(*arc(250, 524, 148, 148, 90, 450, 8), ends=(.9, .9), mid=.9), S(*arc(252, 206, 176, 178, 90, 450, 9), ends=(.92, .92), mid=.92)]), 504)
    g['9'] = (affinity.rotate(g['6'][0], 180, origin=(255, 350)), 510)
    # marks
    dot = lambda x, y, s=1: Polygon([(x - 62 * s, y + 6 * s), (x - 4 * s, y + 66 * s), (x + 64 * s, y + 2 * s), (x + 2 * s, y - 60 * s)])
    tick = lambda x, y: Polygon([(x - 46, y + 50), (x + 46, y + 74), (x + 58, y - 10), (x - 30, y - 142), (x - 4, y - 24)])
    g['.'] = (dot(110, 44), 216); g[','] = (tick(110, 46), 220); g[':'] = (unary_union([dot(112, 44), dot(112, 420)]), 220); g[';'] = (unary_union([tick(112, 46), dot(112, 420)]), 224)
    g['’'] = (tick(96, 640), 190); g['‘'] = (affinity.rotate(tick(96, 600), 180, origin=(96, 600)), 190); g["'"] = g['’']
    g['“'] = (unary_union([affinity.rotate(tick(96, 600), 180, origin=(96, 600)), affinity.rotate(tick(246, 600), 180, origin=(246, 600))]), 340); g['”'] = (unary_union([tick(96, 640), tick(246, 640)]), 340); g['"'] = g['”']
    g['!'] = (unary_union([Polygon([(54, 716), (182, 690), (140, 214), (102, 210)]), dot(118, 44)]), 236)
    g['?'] = (unary_union([S((66, 560), (140, 660), (258, T), (372, 600), (380, 480), (284, 370), (226, 220), ends=(1.14, .8)), dot(226, 44)]), 450)
    g['-'] = (S((66, 300), (260, 310), ends=(1.05, 1.05), mid=.9), 326); g['–'] = (S((66, 300), (420, 312), ends=(1.05, 1.05), mid=.9), 486); g['—'] = (S((66, 300), (640, 312), ends=(1.05, 1.05), mid=.9), 706)
    g['+'] = (unary_union([S((66, 330), (424, 340), ends=(1, 1), mid=.9), S((245, 160), (245, 512), ends=(.8, .8), mid=.7)]), 490); g['/'] = (S((60, -40), (330, 740), ends=(1, 1), mid=.7), 390)
    g['&'] = (unary_union([S((560, B), (420, 170), (210, 440), (160, 560), (232, T - 10), (346, 640), (352, 530), (250, 420), (120, 300), (84, 170), (160, 50), (300, 26), (440, 120), (524, 320), ends=(1.18, .9), mid=.86)]), 620)
    g['%'] = (unary_union([S((90, 0), (500, 700), ends=(.7, .7), mid=.6), S(*arc(140, 548, 80, 106, 90, 450, 7), ends=(.6, .6), mid=.6), S(*arc(452, 152, 80, 106, 90, 450, 7), ends=(.6, .6), mid=.6)]), 594)
    g['('] = (S((260, 760), (130, 560), (96, 350), (130, 130), (260, -70), ends=(.7, .7), mid=.9), 300); g[')'] = (affinity.scale(g['('][0], -1, 1, origin=(150, 350)), 300)
    return g

def chip(shape, rnd, amount=1.0):
    """Wobble the edge like wood does, then lift out a few splinters."""
    def ring(r):
        pts, out = list(r.coords)[:-1], []
        for i, (x, y) in enumerate(pts):
            x2, y2 = pts[(i + 1) % len(pts)]; d = math.hypot(x2 - x, y2 - y); out.append((x + rnd.uniform(-4, 4) * amount, y + rnd.uniform(-4, 4) * amount))
            n = int(d // 135)
            for j in range(1, n + 1):
                k = j / (n + 1) + rnd.uniform(-.06, .06); m = rnd.uniform(-5.5, 5.5) * amount; out.append((x + (x2 - x) * k - (y2 - y) / d * m, y + (y2 - y) * k + (x2 - x) / d * m))
        return out
    shape = shape.simplify(3); polys = shape.geoms if isinstance(shape, MultiPolygon) else [shape]
    out = unary_union([Polygon(ring(p.exterior), [ring(i) for i in p.interiors]).buffer(0) for p in polys]); cuts = []
    for p in polys:
        L = p.exterior.length
        for _ in range(int(L / 800 * amount + rnd.random())):
            a = rnd.uniform(0, L); q, z = p.exterior.interpolate(a), p.exterior.interpolate(a + rnd.uniform(14, 30)); dx, dy = z.x - q.x, z.y - q.y; d = math.hypot(dx, dy) or 1; deep = rnd.uniform(12, 24)
            cuts.append(Polygon([(q.x - dy / d * 4, q.y + dx / d * 4), (z.x - dy / d * 4, z.y + dx / d * 4), (q.x + dx * .6 + dy / d * deep, q.y + dy * .6 - dx / d * deep), (q.x + dx * .6 - dy / d * deep, q.y + dy * .6 + dx / d * deep)]).convex_hull.intersection(p.buffer(6)))
    out = out.difference(unary_union(cuts)) if cuts else out
    keep = [p for p in (out.geoms if hasattr(out, 'geoms') else [out]) if p.area > 900]
    return unary_union(keep)

def draw(shape, pen):
    for p in (shape.geoms if isinstance(shape, MultiPolygon) else [shape]):
        if p.is_empty: continue
        for r, cw in [(p.exterior, True)] + [(i, False) for i in p.interiors]:
            c = [(round(x), round(y)) for x, y in list(r.coords)[:-1]]
            if r.is_ccw == cw: c.reverse()
            pen.moveTo(c[0]); [pen.lineTo(q) for q in c[1:]]; pen.closePath()

NAMES = {'.': 'period', ',': 'comma', ':': 'colon', ';': 'semicolon', '’': 'quoteright', '‘': 'quoteleft', "'": 'quotesingle', '“': 'quotedblleft', '”': 'quotedblright', '"': 'quotedbl', '!': 'exclam', '?': 'question', '-': 'hyphen', '–': 'endash', '—': 'emdash', '+': 'plus', '/': 'slash', '&': 'ampersand', '%': 'percent', '(': 'parenleft', ')': 'parenright'}
KERN = {('A', 'V'): -80, ('V', 'A'): -80, ('A', 'T'): -70, ('T', 'A'): -70, ('A', 'Y'): -80, ('Y', 'A'): -80, ('A', 'W'): -56, ('W', 'A'): -56, ('L', 'T'): -76, ('L', 'Y'): -76, ('L', 'V'): -70, ('F', 'A'): -56, ('P', 'A'): -64, ('R', 'T'): -26, ('R', 'V'): -30, ('R', 'Y'): -30, ('T', 'O'): -30, ('O', 'T'): -26, ('K', 'O'): -30, ('Y', 'O'): -40, ('A', 'C'): -22, ('A', 'G'): -22, ('A', 'O'): -22, ('D', 'A'): -30, ('O', 'A'): -30, ('O', 'V'): -26, ('R', 'K'): 4, ('K', 'E'): -10, ('T', 'R'): -6}

def font(src, path):
    rnd = random.Random(7); order, cmap, shapes, metrics = ['.notdef', 'space'], {32: 'space', 160: 'space'}, {}, {'.notdef': (500, 0), 'space': (230, 0)}
    def put(name, shape, adv, code):
        order.append(name); cmap[code] = name; shapes[name] = shape; metrics[name] = (round(adv), round(shape.bounds[0]))
    for ch, (s, adv) in src.items():
        put(NAMES.get(ch) or ({'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine'}.get(ch, ch)), chip(s, rnd), adv, ord(ch))
    k = .80   # lowercase letters are small capitals, cut again so no two shapes are identical
    for ch in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
        s, adv = src[ch]; small = affinity.scale(s, k, k, origin=(0, 0)).buffer(5.5, join_style=2); put(ch.lower(), chip(small, rnd), adv * k + 4, ord(ch.lower()))
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); gl = {}
    for n in order:
        pen = TTGlyphPen(None)
        if n in shapes: draw(shapes[n], pen)
        gl[n] = pen.glyph()
    fb.setupGlyf(gl); fb.setupHorizontalMetrics({n: (metrics[n][0], getattr(gl[n], 'xMin', 0) if n in shapes else 0) for n in order}); fb.setupHorizontalHeader(ascent=860, descent=-200)
    fb.setupNameTable({'familyName': 'Godmarket Carved', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=860, sTypoDescender=-200, usWinAscent=900, usWinDescent=240, sCapHeight=H, sxHeight=int(H * k)); fb.setupPost()
    pairs = ''.join(f'pos {a} {b} {v};\npos {a.lower()} {b.lower()} {round(v * k)};\npos {a} {b.lower()} {round(v * .7)};\n' for (a, b), v in KERN.items())
    fb.addOpenTypeFeatures(f'feature kern {{\n{pairs}}} kern;')
    os.makedirs(os.path.dirname(path), exist_ok=True); fb.font.flavor = 'woff2'; fb.save(path)

def logo(src, path):
    """The name, cut larger, with gouge marks shading the right-hand side of every stroke."""
    rnd = random.Random(23)
    def word(text, size, x, y, gouge):
        out = []; k = size / H
        for i, ch in enumerate(text):
            if ch == ' ': x += 260 * k; continue
            s, adv = src[ch]; s = chip(s, rnd, 1.25)
            if gouge:
                shade = s.difference(affinity.translate(s, -34, 26)); cuts = []; yy = -30
                while yy < H + 40:
                    x0 = rnd.uniform(-20, 10); w = rnd.uniform(5, 9)
                    cuts.append(Polygon([(x0, yy), (adv + 40, yy + 74), (adv + 40, yy + 74 + w), (x0, yy + w * .4)])); yy += rnd.uniform(24, 32)
                s = s.difference(shade.buffer(2).intersection(unary_union(cuts)))
            s = affinity.scale(s, k, k, origin=(0, 0)); s = affinity.rotate(s, rnd.uniform(-.7, .7)); out.append(affinity.translate(s, x, y + rnd.uniform(-3, 3))); nxt = text[i + 1] if i + 1 < len(text) else ''
            x += (adv + KERN.get((ch, nxt), 0) - 8) * k
        return unary_union(out), x
    sun, end = word('SUN', 430, 0, 0, True)
    _, w = word('FEED THE', 100, 0, 0, False); feed, _ = word('FEED THE', 100 * (end - 14) / w, 0, 478, False)
    # a gem drops into the open U, like food into a mouth
    s_adv = (src['S'][1] + KERN.get(('S', 'U'), 0) - 8) * 430 / H; u_x0, _, u_x1, _ = src['U'][0].bounds; cx = s_adv + (u_x0 + u_x1) / 2 * 430 / H; gy, gh = 446, 208
    gem = lambda pts: Polygon([(cx + (x - 12) * gh / 24, gy - y * gh / 24) for x, y in pts])
    outer, inner = gem([(12, 0), (19.6, 8.5), (12, 24), (4.4, 8.5)]), gem([(12, 0), (14.6, 8.5), (12, 24), (9.4, 8.5)])
    sun = sun.difference(outer.buffer(9, join_style=2)); feed = feed.difference(outer.buffer(9, join_style=2))
    all_ = unary_union([sun, feed, outer]); x0, y0, x1, y1 = all_.bounds
    def d(shape):
        o = ''
        for p in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
            if p.area < 14: continue
            for r in [p.exterior, *p.interiors]: o += 'M' + 'L'.join(f'{x - x0 + 6:.1f} {y1 - y + 6:.1f}' for x, y in list(r.coords)[:-1]) + 'Z'
        return o
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {x1 - x0 + 12:.0f} {y1 - y0 + 12:.0f}" role="img" aria-label="Feed the Sun"><path fill="#d29b55" fill-rule="evenodd" d="{d(feed)}"/><path fill="#e2d9bf" fill-rule="evenodd" d="{d(sun)}"/><path fill="#d29b55" d="{d(outer)}"/><path fill="#fcdcab" d="{d(inner)}"/></svg>')

if __name__ == '__main__':
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); g = glyphs()
    font(g, os.path.join(here, 'src/styles/fonts/godmarket-carved.woff2')); logo(g, os.path.join(here, 'public/logo.svg'))
    print('cut', len(g), 'shapes')
