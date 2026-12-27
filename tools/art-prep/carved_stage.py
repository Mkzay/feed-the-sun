"""Cuts the painted sheets in art/source/full/stage into the pieces the carved stage stands up.
Run from the project folder: python tools/art-prep/carved_stage.py
Makes prototypes/carved-stage/art/*.webp, and .json files with the size of each piece and where its joints are.
"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
_s = importlib.util.spec_from_file_location('cut', os.path.join(os.path.dirname(__file__), 'cut-magenta.py')); cut = importlib.util.module_from_spec(_s); _s.loader.exec_module(cut)
SRC, OUT = 'art/source/full/stage/', 'prototypes/carved-stage/art/'; info = {}
def sheet(n): return Image.open(SRC + n + '.png').convert('RGB')
def save(name, im, q=88): im.save(OUT + name + '.webp', quality=q, method=4, exact=True)
def bigger(im, k):
    """Larger, with the carved lines kept crisp."""
    if k == 1: return im
    a = im.getchannel('A').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); rgb = im.convert('RGB').resize(a.size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 90, 2)); rgb.putalpha(a); return rgb
def piece(a, box, name, k=1, lab=None):
    p = bigger(cut.cut(a, box, lab), k); save(name, p); info[name] = {'w': p.width, 'h': p.height}

CROSSES = [(558, 412, 11, 15), (922, 479, 10, 11)]  # small roof crosses that belong to our world, not to this one
def props():
    a = cut.key(sheet('stage-houses')); boxes, lab = cut.pieces(a, least=.002, grow=2)
    for b, n in zip(boxes, ['bakery', 'house', 'ruin'], strict=True): piece(a, b, n, 2, lab)
    a = cut.key(sheet('stage-props')); boxes, lab = cut.pieces(a, least=.002, grow=2)
    for b, n in zip(boxes, ['table', 'lamp', 'tree', 'rubble', 'fence', 'well'], strict=True): piece(a, b, n, 1.6 if n != 'table' else 2, lab)
    im = sheet('stage-city')
    for x, y, w, h in CROSSES: im.paste((255, 0, 255), (x, y, x + w, y + h))
    a = cut.key(im); boxes, lab = cut.pieces(a, least=.002, grow=2)
    for b, n in zip(boxes, ['city', 'sun', 'door'], strict=True): piece(a, b, n, 1.4 if n != 'door' else 2, lab)

def seamless(im, edge=150):
    """Lets a texture repeat: each edge is melted into the picture shifted by half."""
    a = np.asarray(im, np.float32); h, w = a.shape[:2]; b = np.roll(a, (h // 2, w // 2), (0, 1)); y, x = np.mgrid[:h, :w]
    rng = np.random.default_rng(4); n = nd.gaussian_filter(rng.random((h, w)), 9, mode='wrap'); n = (n - n.min()) / (n.max() - n.min()); d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / edge
    m = np.clip((d - .25 - (n - .5) * .9) * 9, 0, 1)[..., None]; m = np.where((d < .05)[..., None], 0, m); return Image.fromarray((a * m + b * (1 - m)).astype(np.uint8))
def rows(im):
    """The stone wall only repeats sideways; its rows must stay level, so only the left and right edges are melted."""
    a = np.asarray(im, np.float32); w = a.shape[1]; e = 90; f = np.linspace(0, 1, e)[None, :, None]; f = f * f * (3 - 2 * f); out = a[:, :w - e].copy(); out[:, :e] = a[:, :e] * f + a[:, w - e:] * (1 - f); return Image.fromarray(out.astype(np.uint8))
def flat():
    save('ground', seamless(sheet('stage-ground')).resize((1024, 1024), Image.LANCZOS), 82)
    w = sheet('stage-wall'); w = w.crop((0, 128, 1024, 768 + 128 - 126)); save('wall', rows(w).resize((1024, 640), Image.LANCZOS), 84)

# The Ravener's pieces: box on the sheet, the tabs to cut away, and where the pins are.
BODY = {
    'head': ((121, 36, 307, 235), [[(204, 201), (226, 199), (240, 202), (262, 202), (268, 240), (200, 240)]], {'on': (211, 193), 'pin': (236, 178)}),
    'body': ((386, 43, 614, 508), [[(405, 464), (479, 466), (479, 512), (405, 512)], [(541, 488), (561, 478), (580, 467), (592, 460), (602, 455), (620, 512), (541, 512)]], {'neck': (481, 126), 'near': (424, 152), 'far': (572, 162), 'hipNear': (437, 474), 'hipFar': (566, 474), 'gem': (524, 175), 'cloak': (500, 118)}),
    'armNear': ((103, 262, 227, 424), [[(191, 262), (232, 262), (232, 324), (184, 324), (190, 300)]], {'pin': (164, 291), 'end': (126, 402)}),
    'foreNear': ((275, 222, 357, 461), [], {'pin': (331, 243), 'end': (324, 436)}),
    'armFar': ((603, 228, 712, 389), [], {'pin': (640, 254), 'end': (689, 367)}),
    'foreFar': ((747, 262, 810, 468), [], {'pin': (781, 283), 'end': (778, 432)}),
    'thighNear': ((132, 441, 250, 678), [], {'pin': (213, 466), 'end': (161, 656)}),
    'thighFar': ((621, 452, 733, 687), [], {'pin': (657, 477), 'end': (697, 665)}),
    'bootNear': ((304, 502, 422, 724), [[(329, 541), (326, 495), (386, 495), (382, 541), (362, 548), (345, 546)]], {'pin': (354, 525), 'end': (350, 716)}),
    'bootFar': ((779, 507, 920, 721), [[(802, 546), (799, 500), (859, 500), (855, 546), (835, 553), (818, 551)]], {'pin': (827, 530), 'end': (823, 716)}),
    'cloak': ((833, 57, 1110, 488), [], {'pin': (872, 92)}),
    'hook': ((1072, 35, 1242, 731), [], {'pin': (1150, 330), 'tip': (1228, 610)}),
}
def fill_pins(a):
    """Closes the painted pin holes with the colour around them."""
    lab, n = nd.label(a[..., 3] < .5)
    for i, s in enumerate(nd.find_objects(lab)):
        size = (lab[s] == i + 1).sum()
        if not 12 < size < 130: continue
        cy, cx = nd.center_of_mass(lab == i + 1); y, x = np.mgrid[:a.shape[0], :a.shape[1]]; r = np.hypot(y - cy, x - cx); ring = (r > 7.5) & (r < 11) & (a[..., 3] > .9); inside = r < 7.5
        if ring.sum() < 60: continue
        near = nd.distance_transform_edt(~ring, return_distances=False, return_indices=True); soft = nd.gaussian_filter(a[..., :3][near[0], near[1]], (1.4, 1.4, 0)); a[inside, :3] = soft[inside]; a[inside, 3] = 1
    return a
def puppet(name, src, parts, width=1024):
    im = sheet(src); a = cut.key(im); _, lab = cut.pieces(a, least=.0005, grow=2); out = []
    for n, (box, off, at) in parts.items():
        x0, y0, x1, y1 = box; ids = lab[y0:y1, x0:x1]; big = np.bincount(ids[ids > 0]).argmax(); p = a.copy(); p[..., 3] *= lab == big; pad = 4; x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad; p = fill_pins(p[y0:y1, x0:x1].copy())
        if off:
            m = Image.new('L', (p.shape[1] * 4, p.shape[0] * 4), 255); d = ImageDraw.Draw(m)
            for poly in off: d.polygon([((x - x0) * 4, (y - y0) * 4) for x, y in poly], fill=0)
            p[..., 3] *= np.asarray(m.resize((p.shape[1], p.shape[0]), Image.LANCZOS), np.float32) / 255
        out.append((n, Image.fromarray((cut.bleed(p) * 255).round().astype(np.uint8), 'RGBA'), {k: (x - x0, y - y0) for k, (x, y) in at.items()}))
    # one picture holds every piece, tallest first, in rows
    out.sort(key=lambda t: -t[1].height); x = y = row = 0; place = {}; canvas = Image.new('RGBA', (width, 4096))
    for n, p, at in out:
        if x + p.width > width: x, y, row = 0, y + row + 4, 0
        canvas.paste(p, (x, y)); place[n] = {'x': x, 'y': y, 'w': p.width, 'h': p.height, 'at': at}; x += p.width + 4; row = max(row, p.height)
    h = y + row; canvas = canvas.crop((0, 0, width, h)); save(name, canvas, 90); info[name] = {'w': width, 'h': h, 'parts': place}

GUEST = {
    'suit': ((70, 150, 480, 718), [], {'near': (412, 256), 'collar': (322, 178), 'seat': (300, 690)}),
    'arm': ((500, 304, 793, 453), [], {'pin': (757, 341), 'palm': (545, 412)}),
    'plate': ((823, 316, 1057, 440), [], {'pin': (940, 420)}),
    'napkin': ((1094, 328, 1274, 447), [], {'pin': (1186, 440)}),
}
GROUPS = {'props': props, 'flat': flat, 'ravener': lambda: puppet('ravener', 'ravener-parts', BODY), 'guest': lambda: puppet('guest', 'guest-parts', GUEST)}
if __name__ == '__main__':
    # each group can run by itself: python tools/art-prep/carved_stage.py ravener
    os.makedirs(OUT, exist_ok=True); names = sys.argv[1:] or list(GROUPS)
    for g in names:
        info.clear(); GROUPS[g]()
        if info: json.dump(info, open(OUT + g + '.json', 'w'), indent=1); print(g, {k: (v['w'], v['h']) for k, v in info.items()})
