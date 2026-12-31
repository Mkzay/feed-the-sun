"""Cuts the painted sheets in art/source/full/stage into the pieces the carved stage stands up.
Run from the project folder: python tools/art-prep/carved_stage.py
Makes src/stage/carved/art/*.webp, and .json files with the size of each piece and where its joints are.
"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
_s = importlib.util.spec_from_file_location('cut', os.path.join(os.path.dirname(__file__), 'cut-magenta.py')); cut = importlib.util.module_from_spec(_s); _s.loader.exec_module(cut)
SRC, OUT = 'art/source/full/stage/', 'src/stage/carved/art/'; info = {}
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

# The painted places. Each sheet holds a few buildings side by side, with clear magenta between them.
PLACES = {'gates': ['gates', 'lanterns'], 'ships': ['boat', 'ship'], 'docks': ['bridge', 'docks'], 'shops': ['toys', 'clocks'], 'school': ['school', 'print'], 'towers': ['bell', 'light', 'mill', 'stars'], 'garden': ['garden', 'stones'], 'cistern': ['cistern', 'fountain'], 'fish': ['fish', 'baths'], 'crane': ['crane', 'theatre'], 'glass': ['glass', 'empty']}
RIDGES = [[(272, 158), (393, 163), (393, 191), (272, 181)], [(97, 330), (155, 330), (155, 350), (97, 354)], [(537, 310), (577, 310), (577, 328), (537, 329)]]  # iron flowers on the glasshouse roof that look like small crosses from far away
def places():
    for src, names in PLACES.items():
        if not os.path.exists(f'{SRC}build-{src}.png'): print('not painted yet:', src); continue
        im = sheet('build-' + src)
        if src == 'glass':
            for r in RIDGES: ImageDraw.Draw(im).polygon(r, (255, 0, 255))
        a = cut.key(im); lab, n = nd.label(a[..., 3] > .5); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; a[..., 3] *= (size > 25)[lab] | (lab == 0)
        if src in ('towers', 'cistern', 'glass'):  # these reach past each other, so they are told apart by shape, and loose bits go to the nearest
            lab, n = nd.label(a[..., 3] > .5); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; big = np.argsort(size)[::-1][:len(names)]
            big = sorted(big, key=lambda i: np.where(lab == i)[1].mean()); far = np.stack([nd.distance_transform_edt(lab != i) for i in big]); own = far.argmin(0) + 1
            for i, name in enumerate(names):
                ys, xs = np.where((own == i + 1) & (a[..., 3] > .5)); piece(a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i + 1), name, 1, own)
            continue
        full = np.where((a[..., 3] > .5).any(0))[0]; gaps = sorted(np.argsort(np.diff(full))[::-1][:len(names) - 1]); cuts = [0, *[(full[g] + full[g + 1]) // 2 for g in gaps], a.shape[1]]
        for x0, x1, name in zip(cuts[:-1], cuts[1:], names, strict=True):
            on = a[:, x0:x1, 3] > .5; ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]; piece(a, (x0 + xs[0], ys[0], x0 + xs[-1] + 1, ys[-1] + 1), name, 1)
        print(src, 'cut at', [int(c) for c in cuts])

COUNTRY = [['oak', 'pine', 'birch', 'willow'], ['hedge', 'cart', 'hay', 'rocks']]
def country():
    """Eight small pieces of countryside, in two rows. Each loose leaf goes with the nearest piece."""
    a = cut.key(sheet('country')); lab, n = nd.label(a[..., 3] > .5); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; a[..., 3] *= (size > 110)[lab] | (lab == 0)
    near = (nd.distance_transform_edt(a[..., 3] > .9) < 4)[..., None]; r, g, b = a[..., 0], a[..., 1], a[..., 2]; clean = np.stack([np.minimum(r, g * 1.3 + .02), g, np.minimum(b, g * .92)], -1); a[..., :3] = np.where(near, clean, a[..., :3])  # no pink left between the thin leaves
    big = np.argsort(size)[::-1][:8]; mid = {i: nd.center_of_mass(lab == i) for i in big}; rows = sorted(big, key=lambda i: mid[i][0]); order = [*sorted(rows[:4], key=lambda i: mid[i][1]), *sorted(rows[4:], key=lambda i: mid[i][1])]
    own = np.stack([nd.distance_transform_edt(lab != i) for i in order]).argmin(0) + 1
    for i, name in enumerate(COUNTRY[0] + COUNTRY[1]):
        ys, xs = np.where((own == i + 1) & (a[..., 3] > .5)); piece(a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i + 1), name, 1, own)

# The Market: sheets of pieces in one or two rows, saved in their own folder so the Ring 1 board doesn't load them.
MARKET = {'mask': ['', 'G'], 'door': ['', 'T'], 'temple1': ['V', 'A'], 'temple2': ['I', 'K'], 'temple3': ['O', 'N'], 'crown': ['S', 'hall'], 'sun': ['tower', 'tree'],
    'stalls': ['bread', 'jars', 'masks', 'lamps', 'keys', 'ropes', 'wax', 'clocks'], 'homes': ['home1', 'home2', 'home3', 'home4'], 'goods': ['post', 'banner', 'crates', 'barrels', 'fruit', 'bench', 'flowers', 'brazier'], 'crowd': ['folk1', 'folk2', 'folk3', 'folk4', 'folk5', 'folk6', 'folk7', 'folk8']}
def market(only=''):
    """market cuts every sheet; market:crown cuts only that one, so several can run side by side."""
    global OUT
    was, OUT = OUT, OUT + 'market/'; os.makedirs(OUT, exist_ok=True)
    for src, names in MARKET.items():
        if only and src != only: continue
        if not os.path.exists(f'{SRC}market-{src}.png'): print('not painted yet:', src); continue
        im = sheet('market-' + src)
        a = cut.key(im); near = (nd.distance_transform_edt(a[..., 3] > .9) < 3)[..., None]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
        pink = ((r > g * 1.5) & (b > g * 1.5) & (np.abs(r - b) < .25))[..., None]; a[..., :3] = np.where(near & pink & (nd.distance_transform_edt(a[..., 3] > .5) < 3)[..., None], np.stack([g, g, g], -1), a[..., :3])
        lab, n = nd.label(a[..., 3] > .5); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; a[..., 3] *= (size > 60)[lab] | (lab == 0)
        big = list(np.argsort(size)[::-1][:len(names)]); mid = {i: nd.center_of_mass(lab == i) for i in big}
        if len(names) == 8: rows = sorted(big, key=lambda i: mid[i][0]); big = [*sorted(rows[:4], key=lambda i: mid[i][1]), *sorted(rows[4:], key=lambda i: mid[i][1])]
        else: big = sorted(big, key=lambda i: mid[i][1])
        own = np.stack([nd.distance_transform_edt(lab != i) for i in big]).argmin(0) + 1
        for i, name in enumerate(names):
            if not name: continue  # an older painting that was drawn again on a later sheet
            ys, xs = np.where((own == i + 1) & (a[..., 3] > .5)); piece(a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i + 1), name, 1, own)
    print('market', only, {k: (v['w'], v['h']) for k, v in info.items()}); info.clear(); OUT = was

# Ring 2, the Pale Ward: two or more pieces on each sheet, from left to right. They have their own folder, so Ring 1 never loads them.
WARD = {'01': ['waiting', 'doctor'], '02': ['flowers', 'nurses'], '03': ['desk', 'carts'], '04': ['lampwork', 'ward'], '05': ['curtains', 'eastward'], '06': ['beds', 'bells'], '07': ['children', 'porch'], '08': ['gravel', 'hand'],
    '09': ['herbs', 'crutches'], '10': ['bench', 'maze'], '11': ['laundry', 'kitchen'], '12': ['apothecary', 'walkway'], '13': ['bandages', 'shut'], '14': ['glassworks', 'huts'], '15': ['masks', 'chairs'], '16': ['pits', 'morning'], '17': ['stones2', 'healers'],
    '18': ['wardrow', 'wardhome'], '19': ['wardhut', 'washing'], '20': ['reeds', 'bed', 'stretcher']}
def ward(only=''):
    """ward cuts every sheet; ward:07 cuts only that one, so several can run side by side."""
    global OUT
    was, OUT = OUT, OUT + 'ward/'; os.makedirs(OUT, exist_ok=True)
    for src, names in WARD.items():
        if only and src != only: continue
        if not os.path.exists(f'{SRC}ward-{src}.png'): print('not painted yet:', src); continue
        a = cut.key(sheet('ward-' + src)); near = (nd.distance_transform_edt(a[..., 3] > .9) < 3)[..., None]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
        pink = ((r > g * 1.5) & (b > g * 1.5) & (np.abs(r - b) < .25))[..., None]; a[..., :3] = np.where(near & pink & (nd.distance_transform_edt(a[..., 3] > .5) < 3)[..., None], np.stack([g, g, g], -1), a[..., :3])
        solid = nd.binary_dilation(a[..., 3] > .5, iterations=3); lab, n = nd.label(solid); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; a[..., 3] *= (size > 160)[lab] | (lab == 0)
        big = sorted(np.argsort(size)[::-1][:len(names)], key=lambda i: nd.center_of_mass(lab == i)[1]); own = np.stack([nd.distance_transform_edt(lab != i) for i in big]).argmin(0) + 1
        for i, name in enumerate(names): ys, xs = np.where((own == i + 1) & (a[..., 3] > .5)); piece(a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i + 1), name, 1, own)
    print('ward', only, {k: (v['w'], v['h']) for k, v in info.items()}); info.clear(); OUT = was

# Ring 3, the Blank Archives: two pieces per sheet (three on archive-23). Max edge capped for phone VRAM budget.
ARCHIVE = {'01': ['gatehouse', 'printersrow'], '02': ['pressbakery', 'inkmill'], '03': ['typefoundry', 'papermill'], '04': ['dryingyard', 'raghouse'],
    '05': ['glueboiler', 'proofhouse'], '06': ['broadsheethall', 'stampoffice'], '07': ['cartdepot', 'readinggarden'], '08': ['clerkscottages', 'bookshop'],
    '09': ['threadshop', 'tallyhouse'], '10': ['silentlibrary', 'indexrotunda'], '11': ['echobooth', 'copyistsinn'], '12': ['cardhouse', 'bindingloft'],
    '13': ['tornhall', 'maphouse'], '14': ['watchmanslodge', 'binderscottages'], '15': ['clerksschool', 'deedcellars'], '16': ['waxhouse', 'sortingbarn'],
    '17': ['recordhouse', 'ledgerhall'], '18': ['registervault', 'archivisthouse'], '19': ['oldoffice', 'doortonothing'], '20': ['namestones', 'lanternshed'],
    '21': ['archivegate', 'archrow'], '22': ['archhome', 'archhut'], '23': ['bookcart', 'paperstack', 'ironpost']}
ARCHIVE_LARGE = {'silentlibrary', 'indexrotunda', 'copyistsinn', 'broadsheethall', 'readinggarden', 'recordhouse', 'ledgerhall', 'registervault', 'namestones', 'lanternshed', 'doortonothing', 'archivegate'}
ARCHIVE_SMALL = {'archrow', 'archhome', 'archhut', 'bookcart', 'paperstack', 'ironpost'}
ARCHIVE_GAP_SPLIT = {'20'}  # namestones has gaps between standing stones, so split by widest vertical empty column
def archive(only=''):
    """archive cuts every sheet; archive:07 cuts only that one. Caps longest edge (640 major, 512 standard, 384 filler/prop) for phone VRAM."""
    global OUT
    was, OUT = OUT, OUT + 'archive/'; os.makedirs(OUT, exist_ok=True)
    for src, names in ARCHIVE.items():
        if only and src != only: continue
        if not os.path.exists(f'{SRC}archive-{src}.png'): print('not painted yet:', src); continue
        a = cut.key(sheet('archive-' + src)); near = (nd.distance_transform_edt(a[..., 3] > .9) < 3)[..., None]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
        pink = ((r > g * 1.5) & (b > g * 1.5) & (np.abs(r - b) < .25))[..., None]; a[..., :3] = np.where(near & pink & (nd.distance_transform_edt(a[..., 3] > .5) < 3)[..., None], np.stack([g, g, g], -1), a[..., :3])
        solid = nd.binary_dilation(a[..., 3] > .5, iterations=3); lab, n = nd.label(solid); size = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); size[0] = 0; a[..., 3] *= (size > 160)[lab] | (lab == 0)
        if src in ARCHIVE_GAP_SPLIT:
            cols = (a[..., 3] > .5).any(0); mid = a.shape[1] // 2
            runs, start = [], None
            for x, v in enumerate(cols):
                if not v and start is None: start = x
                elif v and start is not None:
                    if start > 0 and x < len(cols) and x - start >= 12: runs.append((abs((start + x) // 2 - mid), (start + x) // 2))
                    start = None
            cuts = [0, *sorted(c for _, c in sorted(runs)[:len(names) - 1]), a.shape[1]]
            regions = []
            for x0, x1 in zip(cuts[:-1], cuts[1:]):
                on = a[:, x0:x1, 3] > .5; ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
                regions.append((a[:, x0:x1], (xs[0], ys[0], xs[-1] + 1, ys[-1] + 1), None))
        else:
            big = sorted(np.argsort(size)[::-1][:len(names)], key=lambda i: nd.center_of_mass(lab == i)[1]); own = np.stack([nd.distance_transform_edt(lab != i) for i in big]).argmin(0) + 1
            regions = []
            for i in range(len(names)):
                ys, xs = np.where((own == i + 1) & (a[..., 3] > .5))
                regions.append((a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, i + 1), own))
        for name, (arr, box, lbl) in zip(names, regions):
            p = cut.cut(arr, box, lbl)
            cap = 640 if name in ARCHIVE_LARGE else 384 if name in ARCHIVE_SMALL else 512
            if max(p.width, p.height) > cap:
                k = cap / max(p.width, p.height)
                rgb = p.convert('RGB').resize((round(p.width * k), round(p.height * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.1, 60, 2))
                rgb.putalpha(p.getchannel('A').resize(rgb.size, Image.LANCZOS)); p = rgb
            save(name, p, 84); info[name] = {'w': p.width, 'h': p.height}
    print('archive', only, {k: (v['w'], v['h']) for k, v in info.items()}); info.clear(); OUT = was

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
    'bootNear': ((304, 502, 422, 724), [[(329, 541), (326, 495), (386, 495), (382, 541), (362, 548), (345, 546)]], {'pin': (354, 542), 'end': (350, 716)}),
    'bootFar': ((779, 507, 920, 721), [[(802, 546), (799, 500), (859, 500), (855, 546), (835, 553), (818, 551)]], {'pin': (827, 547), 'end': (823, 716)}),
    'cloak': ((833, 57, 1110, 488), [[(828, 52), (880, 52), (880, 84), (876, 104), (828, 108)]], {'pin': (872, 92)}),
    'hook': ((1072, 35, 1242, 731), [], {'pin': (1150, 330), 'tip': (1228, 610)}),
}
# The Bearer. The fourth entry holds places to darken: pale tabs that show through the open skirt become its lining.
BEARER = {
    'head': ((55, 44, 299, 234), [[(204, 199), (232, 196), (252, 204), (264, 204), (268, 240), (200, 240)]], {'on': (226, 196), 'pin': (232, 180)}),
    'body': ((386, 45, 612, 501), [[(411, 477), (466, 480), (466, 506), (411, 506)], [(539, 478), (567, 478), (594, 470), (594, 506), (539, 506)]], {'neck': (503, 132), 'near': (424, 152), 'far': (572, 162), 'hipNear': (437, 474), 'hipFar': (566, 474), 'gem': (490, 160), 'cloak': (500, 118)},
        [[(413, 452), (433, 438), (460, 417), (489, 413), (477, 450), (466, 482), (413, 480)], [(519, 392), (546, 390), (560, 410), (575, 421), (591, 432), (593, 480), (541, 482)]]),
    'armNear': ((104, 261, 226, 424), [[(196, 276), (232, 276), (232, 318), (192, 318), (194, 300)]], {'pin': (170, 292), 'end': (126, 402)}),
    'foreNear': ((277, 224, 372, 462), [], {'pin': (331, 244), 'end': (340, 424)}),
    'armFar': ((604, 226, 715, 389), [], {'pin': (640, 256), 'end': (689, 368)}),
    'foreFar': ((728, 264, 809, 460), [], {'pin': (781, 284), 'end': (764, 426)}),
    'thighNear': ((137, 443, 248, 678), [], {'pin': (213, 467), 'end': (161, 656)}),
    'thighFar': ((622, 454, 724, 687), [], {'pin': (657, 478), 'end': (698, 666)}),
    'bootNear': ((316, 504, 417, 722), [[(324, 500), (384, 500), (381, 548), (352, 548), (328, 543)]], {'pin': (354, 543), 'end': (350, 716)}),
    'bootFar': ((791, 510, 914, 720), [[(799, 500), (858, 500), (855, 552), (826, 554), (801, 549)]], {'pin': (827, 548), 'end': (823, 716)}),
    'cloak': ((834, 59, 1109, 540), [[(828, 52), (880, 52), (880, 84), (876, 104), (828, 108)]], {'pin': (872, 92)}),
    'hook': ((1130, 47, 1243, 702), [[(1166, 40), (1206, 40), (1206, 84), (1198, 94), (1174, 94), (1166, 84)]], {'pin': (1186, 84), 'tip': (1186, 530)}),
}
# The Lacuna. She carries a blank mask on a loop of thread, held at the knot.
LACUNA = {
    'head': ((77, 44, 319, 237), [[(212, 201), (238, 203), (250, 201), (264, 199), (268, 240), (205, 240)]], {'on': (236, 196), 'pin': (238, 180)}),
    'body': ((380, 44, 627, 502), [[(408, 470), (474, 472), (474, 506), (408, 506)], [(534, 470), (602, 472), (602, 506), (534, 506)]], {'neck': (507, 134), 'near': (424, 150), 'far': (579, 150), 'hipNear': (438, 474), 'hipFar': (568, 474), 'gem': (490, 160), 'cloak': (503, 118)},
        [[(413, 462), (432, 452), (456, 452), (478, 420), (494, 420), (478, 482), (413, 482)], [(530, 462), (545, 452), (575, 462), (594, 462), (594, 482), (536, 482)]]),
    'armNear': ((102, 264, 228, 425), [[(194, 270), (232, 270), (232, 324), (190, 324), (194, 300)]], {'pin': (170, 294), 'end': (127, 403)}),
    'foreNear': ((278, 224, 358, 461), [], {'pin': (333, 244), 'end': (328, 434)}),
    'armFar': ((606, 230, 722, 390), [], {'pin': (660, 256), 'end': (691, 368)}),
    'foreFar': ((750, 263, 812, 468), [], {'pin': (783, 284), 'end': (778, 432)}),
    'thighNear': ((134, 443, 251, 679), [], {'pin': (214, 467), 'end': (162, 656)}),
    'thighFar': ((624, 454, 735, 688), [], {'pin': (658, 478), 'end': (700, 666)}),
    'bootNear': ((306, 504, 424, 725), [[(326, 498), (386, 498), (383, 543), (356, 550), (330, 543)]], {'pin': (356, 543), 'end': (352, 716)}),
    'bootFar': ((782, 509, 922, 721), [[(800, 503), (860, 503), (857, 547), (830, 552), (803, 546)]], {'pin': (829, 546), 'end': (825, 716)}),
    'cloak': ((836, 59, 1130, 527), [[(828, 52), (880, 52), (880, 86), (864, 90), (882, 104), (872, 114), (828, 108)]], {'pin': (874, 92)}),
    'hook': ((1148, 38, 1254, 714), [], {'pin': (1200, 92), 'tip': (1198, 560)}),
}
# The Prism. They carry a large round glass by its handle, and it hangs beside the leg.
PRISM = {
    'head': ((150, 44, 315, 235), [[(205, 198), (214, 200), (222, 206), (240, 202), (258, 202), (263, 196), (268, 240), (200, 240)]], {'on': (234, 194), 'pin': (236, 178)}),
    'body': ((385, 44, 616, 525), [[(398, 463), (413, 460), (418, 448), (429, 461), (446, 446), (453, 481), (465, 466), (470, 502), (398, 502)], [(537, 502), (543, 474), (555, 450), (575, 471), (588, 451), (601, 452), (601, 502)]], {'neck': (506, 134), 'near': (421, 150), 'far': (576, 150), 'hipNear': (437, 474), 'hipFar': (567, 474), 'gem': (508, 150), 'cloak': (503, 118)}),
    'armNear': ((88, 264, 226, 425), [[(195, 270), (232, 270), (232, 324), (187, 324), (195, 304)]], {'pin': (168, 292), 'end': (124, 403)}),
    'foreNear': ((255, 223, 357, 461), [], {'pin': (331, 243), 'end': (322, 432)}),
    'armFar': ((605, 230, 728, 390), [], {'pin': (662, 256), 'end': (690, 368)}),
    'foreFar': ((743, 263, 827, 469), [], {'pin': (783, 284), 'end': (778, 432)}),
    'thighNear': ((132, 443, 249, 678), [], {'pin': (212, 467), 'end': (161, 656)}),
    'thighFar': ((623, 454, 735, 687), [], {'pin': (657, 478), 'end': (700, 665)}),
    'bootNear': ((305, 504, 423, 724), [[(324, 498), (384, 498), (381, 543), (354, 550), (328, 543)]], {'pin': (354, 543), 'end': (350, 716)}),
    'bootFar': ((781, 509, 921, 721), [[(800, 503), (860, 503), (857, 547), (830, 552), (803, 546)]], {'pin': (829, 546), 'end': (825, 716)}),
    'cloak': ((836, 59, 1111, 489), [[(828, 52), (880, 52), (880, 84), (876, 104), (828, 108)]], {'pin': (874, 92)}),
    'hook': ((1086, 37, 1280, 714), [], {'pin': (1156, 170), 'tip': (1182, 616)}),
}
# The Warden. He carries a small heavy door by the handle on its top.
WARDEN = {
    'head': ((48, 40, 302, 235), [[(150, 182), (178, 184), (205, 191), (236, 194), (246, 201), (262, 194), (292, 184), (296, 240), (150, 240)]], {'on': (234, 192), 'pin': (236, 176)}),
    'body': ((385, 44, 612, 518), [[(404, 472), (414, 456), (440, 452), (462, 458), (472, 462), (470, 503), (404, 503)], [(541, 503), (543, 477), (560, 467), (575, 463), (588, 457), (594, 503)]], {'neck': (504, 130), 'near': (420, 150), 'far': (572, 150), 'hipNear': (435, 474), 'hipFar': (565, 474), 'gem': (490, 165), 'cloak': (501, 118)}),
    'armNear': ((103, 264, 226, 425), [[(190, 270), (232, 270), (232, 324), (184, 324), (190, 312)]], {'pin': (168, 292), 'end': (125, 403)}),
    'foreNear': ((275, 224, 355, 461), [], {'pin': (330, 244), 'end': (324, 434)}),
    'armFar': ((601, 230, 708, 390), [], {'pin': (654, 256), 'end': (686, 368)}),
    'foreFar': ((737, 263, 799, 468), [], {'pin': (770, 284), 'end': (764, 432)}),
    'thighNear': ((132, 443, 248, 679), [], {'pin': (212, 467), 'end': (161, 656)}),
    'thighFar': ((620, 455, 731, 688), [], {'pin': (654, 478), 'end': (696, 666)}),
    'bootNear': ((304, 504, 421, 724), [[(323, 498), (383, 498), (380, 543), (353, 550), (327, 543)]], {'pin': (353, 543), 'end': (349, 716)}),
    'bootFar': ((778, 510, 917, 721), [[(797, 504), (857, 504), (854, 548), (827, 553), (800, 547)]], {'pin': (826, 547), 'end': (822, 716)}),
    'cloak': ((806, 59, 1060, 484), [[(798, 52), (880, 52), (868, 74), (850, 92), (848, 112), (798, 116)]], {'pin': (842, 92)}),
    'hook': ((1065, 175, 1304, 713), [], {'pin': (1194, 186), 'tip': (1160, 450)}),
}
# The Gambit. Bare legs and feet, and a bunch of dice on a loop of rope.
GAMBIT = {
    'head': ((82, 39, 305, 235), [[(168, 180), (186, 187), (208, 194), (238, 196), (250, 200), (262, 194), (284, 187), (290, 240), (168, 240)]], {'on': (236, 192), 'pin': (238, 176)}),
    'body': ((395, 44, 610, 502), [[(410, 502), (412, 460), (420, 446), (440, 434), (466, 420), (482, 414), (476, 470), (470, 502)], [(530, 408), (548, 414), (572, 430), (590, 446), (598, 462), (598, 502), (536, 502), (532, 462)]], {'neck': (507, 132), 'near': (423, 150), 'far': (578, 150), 'hipNear': (438, 464), 'hipFar': (569, 464), 'gem': (500, 160), 'cloak': (504, 118)}),
    'armNear': ((104, 264, 227, 425), [[(193, 270), (234, 270), (234, 324), (186, 324), (192, 312)]], {'pin': (170, 292), 'end': (126, 403)}),
    'foreNear': ((278, 224, 362, 475), [], {'pin': (332, 244), 'end': (326, 436)}),
    'armFar': ((607, 230, 715, 390), [], {'pin': (660, 256), 'end': (692, 368)}),
    'foreFar': ((751, 263, 813, 468), [], {'pin': (785, 284), 'end': (779, 432)}),
    'thighNear': ((137, 443, 250, 679), [], {'pin': (213, 467), 'end': (161, 656)}),
    'thighFar': ((624, 454, 728, 688), [], {'pin': (659, 478), 'end': (701, 666)}),
    'bootNear': ((310, 504, 421, 721), [], {'pin': (356, 526), 'end': (352, 712)}),
    'bootFar': ((791, 510, 917, 719), [], {'pin': (831, 531), 'end': (827, 712)}),
    'cloak': ((838, 59, 1113, 488), [[(828, 52), (912, 52), (906, 78), (892, 100), (888, 116), (828, 116)]], {'pin': (882, 92)}),
    'hook': ((1139, 77, 1238, 689), [], {'pin': (1187, 100), 'tip': (1190, 640)}),
}
# The Surety. He walks with his notched staff upright, his hand at the height of his waist.
SURETY = {
    'head': ((119, 50, 314, 235), [[(212, 206), (224, 196), (238, 199), (258, 196), (264, 240), (204, 240)]], {'on': (234, 194), 'pin': (236, 178)}),
    'body': ((388, 45, 611, 555), [[(414, 486), (414, 458), (424, 446), (446, 434), (474, 418), (470, 452), (456, 490), (456, 503), (410, 503)], [(561, 420), (580, 428), (590, 440), (594, 462), (594, 503), (561, 503)]], {'neck': (505, 132), 'near': (422, 150), 'far': (572, 150), 'hipNear': (437, 474), 'hipFar': (567, 474), 'gem': (524, 175), 'cloak': (502, 118)}),
    'armNear': ((104, 264, 226, 425), [[(192, 270), (234, 270), (234, 324), (186, 324), (191, 312)]], {'pin': (169, 292), 'end': (125, 403)}),
    'foreNear': ((276, 224, 356, 461), [], {'pin': (331, 244), 'end': (324, 434)}),
    'armFar': ((604, 230, 712, 390), [], {'pin': (658, 256), 'end': (689, 368)}),
    'foreFar': ((748, 264, 810, 468), [], {'pin': (781, 284), 'end': (775, 432)}),
    'thighNear': ((132, 443, 249, 679), [], {'pin': (213, 467), 'end': (161, 656)}),
    'thighFar': ((622, 455, 733, 688), [], {'pin': (656, 478), 'end': (698, 666)}),
    'bootNear': ((305, 504, 422, 724), [[(324, 498), (384, 498), (381, 543), (354, 550), (328, 543)]], {'pin': (354, 543), 'end': (350, 716)}),
    'bootFar': ((780, 510, 919, 721), [[(798, 504), (858, 504), (855, 548), (828, 553), (801, 547)]], {'pin': (827, 547), 'end': (823, 716)}),
    'cloak': ((834, 59, 1132, 523), [[(826, 52), (940, 52), (930, 72), (880, 80), (860, 112), (826, 112)]], {'pin': (876, 92)}),
    'hook': ((1134, 37, 1204, 722), [], {'pin': (1167, 296), 'tip': (1188, 712)}),
}
# The Lull. Both her arms are the same two pieces: the other upper arm was painted without its sleeve. She holds a clock's pendulum by its ring.
SLEEVE = ((614, 234, 728, 409), [[(608, 228), (650, 228), (654, 262), (658, 280), (652, 292), (608, 292)]], {'pin': (674, 260), 'end': (699, 368)}); PALM = ((769, 263, 876, 473), [], {'pin': (791, 284), 'end': (842, 428)})
LULL = {
    'head': ((100, 42, 319, 235), [[(214, 204), (222, 198), (240, 204), (256, 200), (264, 194), (274, 198), (274, 240), (210, 240)]], {'on': (242, 194), 'pin': (244, 176)}),
    'body': ((389, 44, 624, 502), [[(422, 503), (422, 454), (434, 444), (450, 436), (468, 432), (482, 420), (490, 416), (480, 468), (470, 503)], [(532, 412), (548, 408), (560, 420), (572, 430), (588, 438), (603, 446), (603, 503), (542, 503), (538, 450)]], {'neck': (515, 130), 'near': (430, 149), 'far': (576, 149), 'hipNear': (446, 466), 'hipFar': (576, 466), 'gem': (531, 160), 'cloak': (510, 118)}),
    'armNear': SLEEVE, 'foreNear': PALM, 'armFar': SLEEVE, 'foreFar': PALM,
    'thighNear': ((139, 442, 259, 678), [], {'pin': (222, 466), 'end': (170, 656)}),
    'thighFar': ((629, 454, 745, 687), [], {'pin': (666, 478), 'end': (709, 665)}),
    'bootNear': ((325, 503, 435, 724), [], {'pin': (363, 526), 'end': (358, 712)}),
    'bootFar': ((803, 509, 924, 720), [], {'pin': (838, 530), 'end': (833, 712)}),
    'cloak': ((845, 58, 1127, 510), [[(838, 50), (914, 50), (912, 84), (908, 102), (890, 116), (838, 116)]], {'pin': (888, 86)}),
    'hook': ((1113, 36, 1275, 718), [], {'pin': (1160, 58), 'tip': (1194, 638)}),
}
# The Heir. She carries her stone hammer on her shoulder.
HEIR = {
    'head': ((79, 27, 310, 256), [[(210, 200), (222, 192), (236, 200), (250, 206), (260, 194), (266, 240), (208, 240)]], {'on': (234, 192), 'pin': (236, 176)}),
    'body': ((387, 44, 629, 509), [[(410, 503), (410, 466), (424, 450), (450, 434), (474, 418), (481, 430), (466, 476), (466, 503)], [(528, 503), (546, 485), (566, 474), (584, 462), (596, 456), (596, 503)]], {'neck': (506, 130), 'near': (421, 149), 'far': (572, 149), 'hipNear': (437, 468), 'hipFar': (567, 468), 'gem': (504, 170), 'cloak': (503, 118)}),
    'armNear': ((104, 264, 226, 424), [[(192, 270), (234, 270), (234, 324), (186, 324), (191, 312)]], {'pin': (169, 292), 'end': (126, 403)}),
    'foreNear': ((276, 224, 356, 460), [], {'pin': (331, 244), 'end': (324, 434)}),
    'armFar': ((605, 230, 712, 390), [], {'pin': (658, 256), 'end': (689, 368)}),
    'foreFar': ((749, 264, 810, 468), [], {'pin': (781, 284), 'end': (775, 432)}),
    'thighNear': ((137, 443, 249, 678), [], {'pin': (212, 467), 'end': (161, 656)}),
    'thighFar': ((623, 455, 725, 687), [], {'pin': (657, 477), 'end': (698, 666)}),
    'bootNear': ((305, 504, 422, 724), [[(324, 498), (384, 498), (381, 543), (354, 550), (328, 543)]], {'pin': (354, 543), 'end': (350, 716)}),
    'bootFar': ((780, 510, 920, 721), [[(799, 504), (859, 504), (856, 548), (829, 553), (802, 547)]], {'pin': (828, 547), 'end': (824, 716)}),
    'cloak': ((835, 59, 1110, 489), [[(826, 52), (892, 52), (886, 78), (876, 106), (866, 114), (826, 114)]], {'pin': (876, 92)}),
    'hook': ((1087, 63, 1272, 708), [], {'pin': (1156, 200), 'tip': (1184, 648)}),
}
def fill_pins(a, pins=None):
    """Closes the painted pin holes with the colour around them. With `pins`, only the holes at those points."""
    pink = (a[..., 0] - a[..., 1] > .22) & (a[..., 2] - a[..., 1] > .2); lab, n = nd.label((a[..., 3] < .5) | pink); wide = 7.5 if pins is None else 8.5
    for i, s in enumerate(nd.find_objects(lab)):
        size = (lab[s] == i + 1).sum()
        if not (12 < size < 130 if pins is None else 5 < size < 200): continue
        cy, cx = nd.center_of_mass(lab == i + 1); y, x = np.mgrid[:a.shape[0], :a.shape[1]]; r = np.hypot(y - cy, x - cx); ring = (r > wide) & (r < wide + 3.5) & (a[..., 3] > .9); inside = r < wide
        if ring.sum() < 60 or pins is not None and not any(np.hypot(cx - px, cy - py) < 9 for px, py in pins): continue
        near = nd.distance_transform_edt(~ring, return_distances=False, return_indices=True); soft = nd.gaussian_filter(a[..., :3][near[0], near[1]], (1.4, 1.4, 0)); a[inside, :3] = soft[inside]; a[inside, 3] = 1
    return a
LOOSE = {'gods/maren', 'gods/simeon'}  # these halos have loose splinters that belong to them
def puppet(name, src, parts, width=1024):
    im = sheet(src); a = cut.key(im); _, lab = cut.pieces(a, least=.0005, grow=2); out = []
    if name == 'gods/ilien':  # violet is close to the pink sheet, so only the edges are cleaned and the inside keeps its own colour
        raw = np.asarray(im, np.float32) / 255; much = np.minimum(raw[..., 0], raw[..., 2]) - raw[..., 1]; k = np.clip((nd.distance_transform_edt(a[..., 3] > .75) - 2.5) / 2, 0, 1)[..., None] * (much < .3)[..., None]; a[..., :3] = a[..., :3] * (1 - k) + raw * k; a[..., 3] = np.maximum(a[..., 3], k[..., 0])
    for n, (box, off, at, *dark) in parts.items():
        x0, y0, x1, y1 = box; ids = lab[y0:y1, x0:x1]; big = np.bincount(ids[ids > 0]).argmax(); p = a.copy(); p[..., 3] *= (lab > 0) if n in ('halo', 'arch') and name in LOOSE else lab == big; pad = 4; x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad; p = fill_pins(p[y0:y1, x0:x1].copy(), [(x - x0, y - y0) for x, y in at.values()] if name.startswith(('gods/', 'foes/')) else None)
        if len(dark) > 1:  # a joint that comes out of the dark: black at the pin, and clear this many dots away
            yy, xx = np.mgrid[:p.shape[0], :p.shape[1]]; px, py = at['pin']; k = np.clip((np.hypot(xx - px + x0, yy - py + y0) - 20) / dark[1], 0, 1)[..., None]; p[..., :3] = p[..., :3] * k + np.array(dark[2] if len(dark) > 2 else [.045, .035, .035]) * (1 - k)
        for poly in dark[0] if dark else []:
            m = Image.new('L', (p.shape[1], p.shape[0]), 0); ImageDraw.Draw(m).polygon([(x - x0, y - y0) for x, y in poly], fill=255); k = (np.asarray(m, np.float32) / 255)[..., None]; p[..., :3] *= 1 - k * (1 - np.array([.16, .2, .22]))
        if off:
            m = Image.new('L', (p.shape[1] * 4, p.shape[0] * 4), 255); d = ImageDraw.Draw(m)
            for poly in off: d.polygon([((x - x0) * 4, (y - y0) * 4) for x, y in poly], fill=0)
            cutout = np.asarray(m.resize((p.shape[1], p.shape[0]), Image.LANCZOS), np.float32) / 255; p[..., 3] *= cutout
            if n == 'mantle': far = np.clip((nd.distance_transform_edt(np.asarray(m) > 127) / 4 - 1.4) / 1.2, .06, 1).astype(np.float32); p[..., :3] *= np.asarray(Image.fromarray(far).resize((p.shape[1], p.shape[0]), Image.BOX))[..., None]  # a new edge gets its own ink line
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
# The gods, seen from the front. Each entry is a piece: its box on the sheet, what to cut away, and its pins. `foot` is where the body stands.
GODS = {
    'vessa': {
        'body': ((122, 52, 482, 719), [], {'foot': (298, 712), 'neck': (298, 71), 'left': (213, 146), 'right': (384, 146), 'inLeft': (240, 290), 'inRight': (357, 290), 'lowLeft': (252, 336), 'lowRight': (345, 336), 'mouth': (298, 352)}),
        'head': ((428, 56, 706, 342), [[(543, 208), (556, 218), (568, 221), (580, 218), (593, 208), (593, 232), (543, 232)]], {'pin': (568, 213)}),
        'halo': ((682, 41, 949, 285), [], {'pin': (814, 270)}),
        'sleeveLeft': ((946, 59, 1073, 393), [], {'pin': (1055, 80)}), 'sleeveRight': ((1096, 58, 1223, 393), [], {'pin': (1113, 80)}),
        'armA': ((521, 346, 631, 689), [], {'pin': (606, 368)}, [], 46), 'armB': ((622, 363, 719, 714), [], {'pin': (693, 385)}, [], 46), 'armC': ((749, 362, 864, 713), [], {'pin': (772, 385)}, [], 46), 'armD': ((842, 347, 956, 687), [], {'pin': (865, 369)}, [], 46),
        'tongue': ((974, 297, 1211, 713), [], {'pin': (1085, 313)}, [], 46),
    },
    'ansel': {
        'body': ((22, 47, 561, 729), [], {'foot': (300, 700), 'neck': (317, 112), 'left': (204, 162), 'right': (401, 170), 'fold': (258, 256), 'belt': (416, 372)}),
        'head': ((545, 40, 770, 383), [], {'pin': (694, 206)}),
        'halo': ((884, 24, 1320, 487), [], {'pin': (1098, 268)}),
        'sleeveLeft': ((453, 159, 580, 515), [], {'pin': (549, 183), 'elbow': (552, 329)}), 'sleeveRight': ((768, 212, 886, 514), [], {'pin': (796, 238), 'elbow': (852, 369)}),
        'open': ((543, 543, 733, 715), [], {'pin': (565, 566)}), 'match': ((914, 492, 1066, 716), [], {'pin': (935, 693)}),
        'cradle': ((667, 425, 944, 646), [], {'pin': (724, 448), 'end': (921, 535)}), 'bag': ((1122, 489, 1258, 730), [], {'pin': (1178, 508)}),
    },
    'ilien': {
        'body': ((20, 80, 541, 716), [], {'foot': (280, 700), 'seat': (280, 704), 'neck': (278, 82), 'left': (176, 178), 'right': (375, 178), 'm1': (92, 10), 'm2': (452, -40), 'm3': (440, 88), 'p1': (30, 100), 'p2': (150, -92), 'p3': (530, 20)}),
        'head': ((451, 39, 569, 257), [[(455, 185), (472, 186), (484, 199), (497, 207), (508, 210), (520, 207), (533, 199), (546, 186), (562, 185), (566, 258), (450, 258)]], {'pin': (508, 208)}),
        'throne': ((702, 72, 1140, 712), [], {'pin': (921, 704)}),
        'sleeveLeft': ((512, 295, 712, 721), [], {'pin': (679, 322)}), 'sleeveRight': ((1128, 295, 1322, 730), [], {'pin': (1159, 322)}),
        'maskA': ((661, 55, 731, 153), [], {'pin': (695, 104)}), 'maskB': ((1099, 46, 1165, 139), [], {'pin': (1131, 92)}), 'maskC': ((1207, 94, 1273, 187), [], {'pin': (1239, 140)}),
        'pageA': ((582, 192, 685, 289), [], {'pin': (633, 240)}), 'pageB': ((1104, 175, 1197, 261), [], {'pin': (1150, 218)}), 'pageC': ((1200, 224, 1302, 331), [], {'pin': (1250, 277)}),
    },
    'bram': {
        'body': ((33, 46, 391, 720), [], {'foot': (212, 712), 'neck': (215, 124), 'halo': (215, 20), 'cloak': (215, 104), 'left': (84, 196), 'right': (334, 192), 'door': (232, 714), 'lamp': (322, 716)}),
        'head': ((391, 29, 565, 251), [[(462, 221), (500, 221), (504, 252), (456, 252)]], {'pin': (482, 208)}),
        'cloak': ((413, 218, 900, 739), [], {'pin': (670, 290)}),
        # the cloak once more, without its dark inside, to lie over the shoulders
        'mantle': ((413, 218, 900, 739), [[(635, 348), (560, 384), (505, 425), (480, 480), (482, 540), (505, 605), (540, 652), (585, 700), (642, 750), (698, 750), (735, 688), (778, 640), (815, 590), (838, 530), (838, 470), (806, 402), (770, 368), (706, 352), (706, 334), (718, 300), (722, 262), (700, 238), (660, 235), (625, 240), (616, 262), (640, 300), (636, 330)]], {'pin': (670, 290)}),
        'armLeft': ((613, 40, 854, 175), [], {'pin': (835, 72), 'elbow': (634, 145)}), 'armRight': ((783, 171, 951, 386), [], {'pin': (800, 190), 'elbow': (927, 361)}),
        'handLeft': ((1014, 293, 1326, 519), [], {'pin': (1034, 317)}), 'handRight': ((912, 472, 1173, 700), [], {'pin': (1151, 497)}),
        'halo': ((929, 41, 1324, 280), [], {'pin': (1128, 200)}), 'door': ((1129, 590, 1223, 710), [], {'pin': (1175, 706)}), 'lamp': ((1245, 635, 1284, 712), [], {'pin': (1264, 708)}),
    },
    'maren': {
        'body': ((83, 36, 416, 723), [], {'foot': (249, 712), 'neck': (249, 84), 'halo': (249, -30), 'left': (149, 147), 'right': (349, 147), 'top': (249, 54)}),
        'head': ((484, 398, 579, 629), [[(470, 578), (590, 578), (590, 640), (470, 640)]], {'pin': (531, 574), 'openLeft': (520, 560), 'openRight': (542, 560)}),
        'maskLeft': ((437, 103, 508, 334), [[(455, 279), (470, 285), (485, 294), (509, 304), (512, 340), (455, 340)]], {'pin': (504, 298)}), 'maskRight': ((557, 103, 626, 334), [[(610, 279), (594, 285), (579, 294), (555, 304), (551, 340), (610, 340)]], {'pin': (560, 298)}),
        'halo': ((689, 37, 1032, 380), [[(1022, 292), (1044, 292), (1044, 392), (1022, 392)], [(841, 345), (879, 345), (879, 384), (841, 384)]], {'pin': (860, 200)}),
        'sleeveLeft': ((956, 298, 1092, 723), [], {'pin': (1067, 321), 'hand': (976, 664)}), 'sleeveRight': ((1131, 298, 1258, 723), [], {'pin': (1156, 321)}), 'chain': ((749, 490, 788, 676), [], {'pin': (767, 507)}),
    },
    'tamsin': {
        'body': ((16, 37, 514, 737), [], {'foot': (300, 735), 'neck': (375, 70), 'halo': (420, -20), 'left': (313, 121), 'right': (414, 112), 'wing': (340, 132), 'low': (330, 170), 'anchor': (508, 418), 'waist': (410, 320), 'hem': (236, 640), 'top': (375, 55)}),
        'head': ((443, 51, 682, 231), [[(568, 199), (580, 203), (598, 205), (614, 203), (628, 196), (628, 224), (568, 224)]], {'pin': (596, 198)}), 'halo': ((1028, 42, 1306, 319), [], {'pin': (1165, 180)}),
        'wingBig': ((670, 33, 1015, 409), [], {'pin': (989, 264)}), 'wingLow': ((452, 284, 779, 624), [], {'pin': (753, 487)}),
        'armDie': ((972, 347, 1184, 497), [], {'pin': (995, 374)}), 'armKnife': ((873, 350, 1135, 686), [], {'pin': (914, 376)}),
        'anchor': ((1168, 368, 1309, 612), [], {'pin': (1282, 384)}), 'ropeA': ((647, 559, 991, 729), [], {'pin': (985, 722)}), 'ropeB': ((990, 621, 1306, 724), [], {'pin': (996, 694)}),
    },
    'oswin': {
        'body': ((17, 103, 624, 736), [], {'foot': (318, 722), 'neck': (318, 132), 'halo': (318, 62), 'left': (218, 215), 'right': (419, 215), 'beam': (318, 172), 'top': (318, 124)}),
        'head': ((452, 33, 621, 237), [[(506, 198), (520, 204), (536, 206), (552, 204), (566, 198), (566, 226), (506, 226)]], {'pin': (536, 200)}), 'halo': ((622, 82, 981, 437), [], {'pin': (802, 260)}),
        'beam': ((813, 24, 1323, 75), [], {'pin': (1068, 48), 'hookLeft': (840, 68), 'hookRight': (1296, 68)}), 'panLeft': ((867, 434, 1011, 729), [], {'pin': (938, 445)}), 'panRight': ((1022, 150, 1166, 445), [], {'pin': (1093, 161)}),
        'armPen': ((588, 402, 826, 713), [], {'pin': (640, 432)}), 'armPaper': ((1052, 412, 1305, 723), [], {'pin': (1247, 442)}),
    },
    # nobody is there any more, only what they left
    'nora': {
        'body': ((80, 393, 304, 714), [], {'foot': (190, 706), 'clock': (194, 432), 'cuff': (284, 592)}), 'clock': ((48, 57, 340, 348), [], {'pin': (194, 203)}), 'watch': ((386, 55, 474, 348), [], {'pin': (429, 62)}),
    },
    'simeon': {
        'body': ((1046, 50, 1297, 379), [], {'foot': (1172, 372), 'arch': (1172, 150), 'stone': (1322, 384), 'crown': (1318, 290), 'by': (1016, 380), 'small': (946, 394), 'low': (1140, 400)}), 'arch': ((524, 55, 824, 350), [], {'pin': (674, 208)}), 'crown': ((875, 137, 1032, 266), [], {'pin': (953, 260)}),
        'stoneA': ((367, 494, 542, 631), [], {'pin': (454, 624)}), 'stoneB': ((618, 500, 788, 628), [], {'pin': (703, 620)}), 'stoneC': ((868, 502, 1013, 625), [], {'pin': (940, 618)}), 'stoneD': ((1086, 509, 1272, 619), [], {'pin': (1178, 612)}),
    },
}
def gods(only=''):
    """python tools/art-prep/carved_stage.py gods:vessa cuts one god and keeps the others. gods.json says where every piece is."""
    os.makedirs(OUT + 'gods', exist_ok=True); path = OUT + 'gods/gods.json'; all_ = json.load(open(path)) if os.path.exists(path) else {}
    for n in [only] if only else GODS:
        puppet('gods/' + n, 'god-' + ('gone' if n in ('nora', 'simeon') else n), GODS[n]); all_[n] = info.pop('gods/' + n); print(n, all_[n]['w'], all_[n]['h'])
    json.dump(all_, open(path, 'w'), indent=1)

# The enemies of Ring 1 and the boss's queue. Each one's cape is cut a second time, so it can lie over the arms.
FOES = {
    'unnamed': {
        'aBody': ((75, 280, 312, 718), [], {'foot': (195, 700), 'neck': (225, 298), 'left': (160, 334), 'right': (272, 332)}),
        'aCape': ((75, 280, 312, 440), [[(60, 396), (130, 398), (222, 423), (262, 421), (302, 410), (330, 400), (330, 720), (60, 720)]], {'pin': (225, 298)}),
        'aHead': ((125, 20, 290, 268), [], {'pin': (223, 250)}), 'aLeft': ((30, 320, 115, 558), [], {'pin': (93, 340)}), 'aRight': ((298, 326, 466, 510), [], {'pin': (320, 346)}),
        'bBody': ((470, 235, 752, 722), [], {'foot': (640, 700), 'neck': (668, 254), 'left': (598, 296), 'right': (732, 300)}),
        'bCape': ((470, 235, 752, 390), [[(460, 352), (560, 356), (672, 379), (718, 375), (756, 354), (760, 730), (460, 730)]], {'pin': (668, 254)}),
        'bHead': ((590, 55, 740, 232), [], {'pin': (650, 178)}), 'bLeft': ((394, 208, 558, 400), [], {'pin': (452, 229)}), 'bRight': ((756, 286, 922, 490), [], {'pin': (779, 306)}),
        'cBody': ((922, 235, 1310, 718), [], {'foot': (1160, 690), 'neck': (1132, 254), 'left': (1082, 286), 'right': (1192, 290)}),
        'cCape': ((1030, 235, 1240, 380), [[(1020, 350), (1050, 349), (1116, 318), (1136, 318), (1228, 362), (1250, 362), (1250, 400), (1020, 400)]], {'pin': (1132, 254)}),
        'cHead': ((1050, 84, 1186, 224), [], {'pin': (1134, 207)}), 'cLeft': ((908, 258, 1050, 372), [], {'pin': (1030, 279)}), 'cRight': ((1250, 258, 1318, 456), [], {'pin': (1269, 279)}),
    },
    'turned': {
        'aBody': ((86, 172, 368, 732), [], {'foot': (228, 690), 'neck': (220, 207), 'left': (174, 236), 'right': (284, 252)}), 'aHead': ((182, 34, 306, 186), [], {'pin': (226, 142)}), 'aLeft': ((48, 210, 142, 646), [], {'pin': (117, 236)}), 'aRight': ((308, 222, 390, 504), [], {'pin': (333, 247)}),
        'bBody': ((480, 216, 808, 732), [], {'foot': (645, 690), 'neck': (660, 241), 'left': (606, 272), 'right': (716, 276)}), 'bHead': ((608, 58, 736, 204), [], {'pin': (671, 181)}), 'bLeft': ((468, 122, 577, 298), [], {'pin': (553, 254)}), 'bRight': ((750, 122, 868, 302), [], {'pin': (774, 256)}),
        'cBody': ((1003, 172, 1192, 720), [], {'foot': (1105, 692), 'neck': (1096, 207), 'left': (1040, 238), 'right': (1162, 252)}), 'cHead': ((1076, 36, 1178, 166), [], {'pin': (1105, 142)}), 'cLeft': ((932, 214, 1010, 482), [], {'pin': (984, 240)}), 'cRight': ((1190, 214, 1266, 490), [], {'pin': (1214, 244)}),
    },
    # the shawl is cut a second time, and the round tabs at the shoulders are hidden under it or cut away
    'guests': {
        'dBody': ((222, 92, 660, 736), [], {'foot': (420, 676), 'collar': (372, 116), 'left': (297, 184), 'right': (441, 180)}), 'dShawl': ((222, 92, 500, 330), [[(215, 292), (262, 296), (330, 300), (440, 290), (505, 286), (505, 740), (215, 740)]], {'pin': (372, 116)}),
        'dLeft': ((52, 134, 230, 396), [], {'pin': (120, 177), 'palm': (196, 366)}), 'dRight': ((484, 142, 668, 378), [], {'pin': (540, 174)}), 'bowl': ((54, 416, 210, 548), [], {'pin': (131, 528)}),
        'eBody': ((686, 74, 1132, 720), [], {'foot': (930, 676), 'elbow': (836, 296), 'right': (1046, 218)}), 'eFork': ((674, 58, 800, 312), [], {'pin': (768, 262)}), 'eHand': ((1076, 138, 1304, 390), [[(1150, 130), (1212, 130), (1208, 216), (1150, 216)]], {'pin': (1226, 184), 'palm': (1118, 352)}), 'plate': ((1140, 444, 1312, 510), [], {'pin': (1225, 494)}),
    },
    'queue': {
        'first': ((185, 28, 375, 424), [], {'foot': (262, 405), 'arm': (302, 120)}), 'arms': ((92, 482, 268, 634), [], {'pin': (246, 490)}),
        'second': ((418, 34, 612, 424), [], {'foot': (530, 405)}), 'young': ((690, 32, 866, 424), [], {'foot': (808, 405)}), 'old': ((964, 30, 1140, 424), [], {'foot': (1065, 405)}),
        'boy': ((308, 470, 432, 736), [], {'foot': (382, 718)}), 'girl': ((505, 478, 600, 738), [], {'foot': (548, 720)}), 'hood': ((655, 424, 806, 738), [], {'foot': (748, 715)}),
        'thin': ((908, 405, 1010, 736), [], {'foot': (950, 715)}), 'bent': ((1098, 446, 1232, 738), [], {'foot': (1168, 715)}),
    },
    # Ring 2. The ones who carried the sick have grown together under one cloak, and still hold the stretcher up.
    'bearers': {
        'cloak': ((51, 230, 703, 630), [], {'foot': (377, 704), 'a': (162, 350), 'b': (326, 350), 'c': (506, 350), 'd': (430, 330), 'load': (372, 176), 'k': (190, 474), 'l': (300, 470), 'm': (440, 470), 'n': (560, 468)}),
        'litter': ((665, 48, 1294, 176), [], {'pin': (980, 112)}), 'armA': ((793, 197, 860, 437), [], {'pin': (842, 416)}), 'armB': ((899, 201, 971, 437), [], {'pin': (953, 417)}), 'armC': ((1010, 194, 1073, 437), [], {'pin': (1055, 417)}), 'armD': ((1114, 194, 1196, 437), [], {'pin': (1131, 417)}),
        'legA': ((751, 456, 852, 715), [], {'pin': (829, 477)}), 'legB': ((900, 458, 970, 714), [], {'pin': (926, 479)}), 'legC': ((998, 460, 1091, 716), [], {'pin': (1054, 481)}), 'legD': ((1110, 462, 1269, 714), [], {'pin': (1131, 484)}),
    },
    'nurse': {
        'dress': ((163, 34, 425, 723), [], {'foot': (294, 712), 'neck': (295, 84), 'left': (236, 120), 'right': (354, 120), 'left2': (240, 152), 'right2': (350, 152), 'left3': (246, 186), 'right3': (344, 186)}), 'cap': ((765, 60, 921, 245), [], {'pin': (842, 224)}),
        'hush': ((554, 105, 738, 329), [], {'pin': (716, 230)}), 'lamp': ((947, 149, 1171, 323), [], {'pin': (968, 220)}), 'spoon': ((500, 334, 751, 554), [], {'pin': (729, 355)}), 'towel': ((766, 351, 926, 638), [], {'pin': (828, 371)}),
        'hangL': ((986, 363, 1055, 708), [], {'pin': (1032, 383)}), 'hangR': ((1101, 363, 1180, 707), [], {'pin': (1122, 384)}),
    },
    'roller': {
        'trunk': ((119, 204, 401, 561), [], {'foot': (290, 764), 'neck': (178, 302), 'arm': (306, 262), 'far': (270, 250), 'hipL': (238, 502), 'hipR': (346, 508), 'back': (372, 262), 'low': (388, 350)}), 'face': ((792, 54, 899, 227), [], {'pin': (860, 206)}),
        'give': ((465, 193, 763, 359), [], {'pin': (740, 220)}), 'grab': ((852, 148, 1197, 320), [], {'pin': (1169, 174), 'palm': (880, 290)}), 'legL': ((503, 356, 682, 700), [], {'pin': (654, 380)}), 'legR': ((699, 357, 806, 713), [], {'pin': (773, 380)}),
        'roll': ((925, 357, 1138, 480), [], {'pin': (978, 382)}), 'endA': ((835, 502, 1223, 567), [], {'pin': (855, 530)}), 'endB': ((894, 587, 1239, 655), [], {'pin': (915, 606)}),
    },
    # its boss: a bed, and the visitors who never left it
    'visiting': {
        'bed': ((134, 481, 573, 725), [], {'foot': (353, 720)}), 'hood': ((549, 36, 795, 462), [], {'foot': (672, 452), 'left': (621, 154), 'right': (722, 154)}),
        'brim': ((64, 56, 352, 463), [], {'foot': (230, 450), 'arm': (221, 158)}), 'bonnet': ((363, 65, 533, 457), [], {'foot': (450, 446), 'arm': (431, 156)}), 'scarf': ((811, 64, 1008, 457), [], {'foot': (900, 446), 'arm': (910, 154)}), 'felt': ((1015, 39, 1293, 459), [], {'foot': (1130, 448), 'arm': (1145, 149)}),
        'flowers': ((634, 481, 890, 589), [], {'pin': (652, 503)}), 'watch': ((687, 569, 908, 666), [], {'pin': (706, 607)}), 'reachR': ((628, 633, 873, 728), [], {'pin': (646, 650)}),
        'reachL': ((943, 490, 1210, 571), [], {'pin': (1191, 507)}), 'reachL2': ((941, 566, 1207, 651), [], {'pin': (1188, 583)}), 'reachL3': ((959, 632, 1217, 725), [], {'pin': (1197, 650)}),
    },
}
def foes(only=''):
    """python tools/art-prep/carved_stage.py foes:queue cuts one sheet."""
    os.makedirs(OUT + 'foes', exist_ok=True)
    for n in [only] if only else FOES: puppet('foes/' + n, 'foe-' + n, FOES[n]); json.dump({n: info.pop('foes/' + n)}, open(OUT + 'foes/' + n + '.json', 'w'), separators=(',', ':')); print(n)
GROUPS = {'foes': foes, 'props': props, 'places': places, 'country': country, 'market': market, 'ward': ward, 'archive': archive, 'flat': flat, 'ravener': lambda: puppet('ravener', 'ravener-parts', BODY), 'bearer': lambda: puppet('bearer', 'bearer-parts', BEARER), 'lacuna': lambda: puppet('lacuna', 'lacuna-parts', LACUNA), 'prism': lambda: puppet('prism', 'prism-parts', PRISM), 'warden': lambda: puppet('warden', 'warden-parts', WARDEN), 'gambit': lambda: puppet('gambit', 'gambit-parts', GAMBIT), 'surety': lambda: puppet('surety', 'surety-parts', SURETY), 'lull': lambda: puppet('lull', 'lull-parts', LULL), 'heir': lambda: puppet('heir', 'heir-parts', HEIR), 'gods': gods, 'guest': lambda: puppet('guest', 'guest-parts', GUEST)}
if __name__ == '__main__':
    # each group can run by itself: python tools/art-prep/carved_stage.py ravener
    os.makedirs(OUT, exist_ok=True); names = sys.argv[1:] or list(GROUPS)
    for g in names:
        info.clear(); g, _, one = g.partition(':'); GROUPS[g](*([one] if one else []))
        if info: json.dump(info, open(OUT + g + '.json', 'w'), indent=1); print(g, {k: (v['w'], v['h']) for k, v in info.items()})
