"""Cuts painted pieces off a flat magenta sheet, for the carved stage.
Every piece becomes its own see-through picture, with the magenta taken out of its edges.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def key(im):
    """See-through where the sheet is magenta. Magenta has far more red and blue than green, and no ink of ours does."""
    a = np.asarray(im.convert('RGB'), np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    much = np.minimum(r, b) - g; bg = np.median(np.concatenate([much[:6].ravel(), much[-6:].ravel(), much[:, :6].ravel(), much[:, -6:].ravel()]))
    alpha = 1 - np.clip((much - .10) / (bg * .72 - .10), 0, 1)
    spill = np.clip(much, 0, None); out = np.stack([r - spill, g, b - spill], -1)
    return np.dstack([out.clip(0, 1), alpha])

def pieces(a, least=.004, grow=5):
    """The separate pieces on a sheet, left to right, as boxes."""
    solid = nd.binary_dilation(a[..., 3] > .5, iterations=grow); lab, n = nd.label(solid); out = []
    for i, s in enumerate(nd.find_objects(lab)):
        if (lab[s] == i + 1).sum() >= least * lab.size: out.append((s[1].start, s[0].start, s[1].stop, s[0].stop, i + 1))
    return sorted(out), lab

def bleed(a):
    """Gives the see-through dots next to an edge the colour of the edge, so no dark or pink line shows when the piece is made smaller."""
    solid = a[..., 3] > .6; _, (y, x) = nd.distance_transform_edt(~solid, return_indices=True); c = a[..., :3][y, x]
    return np.dstack([np.where(solid[..., None], a[..., :3], c), a[..., 3]])

def cut(a, box, lab=None, pad=6):
    """One piece as a picture. `a` is the whole sheet after key()."""
    x0, y0, x1, y1 = box[:4]; h, w = a.shape[:2]; x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad); p = a[y0:y1, x0:x1].copy()
    if lab is not None: p[..., 3] *= lab[y0:y1, x0:x1] == box[4]
    p[..., 3] = np.where(p[..., 3] < .04, 0, p[..., 3]); return Image.fromarray((bleed(p) * 255).round().astype(np.uint8), 'RGBA')
