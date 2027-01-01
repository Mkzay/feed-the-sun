"""Cuts the 4 approved Ring 3 monsters from art/source/full/ring-3-enemies-look.png into:
  - 2D portraits & face icons in public/art/ (archive-{ruler,bookmark,redacted,boss}.webp + face-archive-*.webp)
  - 3D alpha cutouts & atlas JSONs in src/stage/carved/art/foes/ (capped at 512px for phone VRAM).
Run from project root: python tools/art-prep/archive-enemies.py"""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SRC = 'art/source/full/ring-3-enemies-look.png'
PUB = 'public/art/'
FOES = 'src/stage/carved/art/foes/'
os.makedirs(PUB, exist_ok=True)
os.makedirs(FOES, exist_ok=True)

# (name, body_box, face_box, erase_polys, bg_thresh, max_3d)
MONSTERS = [
    ('archive-ruler',    (24, 128, 326, 700),  (124, 146, 266, 288),
        [[(270, 520), (326, 520), (326, 700), (265, 700)],
         [(24, 672), (326, 672), (326, 700), (24, 700)]], 0.115, 512),
    ('archive-bookmark', (198, 324, 622, 742), (288, 392, 448, 552),
        [[(198, 324), (298, 324), (298, 650), (255, 650), (255, 682), (198, 682)],
         [(598, 600), (622, 600), (622, 742), (598, 742)]], 0.12, 512),
    ('archive-redacted', (468, 130, 966, 728), (682, 178, 842, 338),
        [[(468, 320), (602, 320), (602, 728), (468, 728)],
         [(468, 280), (540, 280), (540, 380), (468, 380)],
         [(892, 300), (966, 300), (966, 728), (892, 728)],
         [(892, 130), (966, 130), (966, 305), (905, 305)],
         [(602, 694), (900, 694), (900, 728), (602, 728)]], 0.115, 512),
    ('archive-boss',     (806, 20, 1340, 744), (945, 250, 1185, 490),
        [[(806, 260), (924, 260), (924, 744), (806, 744)],
         [(806, 170), (942, 170), (942, 268), (875, 268), (875, 220), (806, 220)],
         [(806, 688), (1340, 688), (1340, 744), (806, 744)]], 0.115, 512),
]

def remove_bg(rgb, thresh):
    """Flood-fills dark/slate background & floor connected to the outer border, keeping only the main monster."""
    arr = np.asarray(rgb, np.float32) / 255.0
    lum = arr.max(-1)
    sat = (arr.max(-1) - arr.min(-1)) / np.maximum(lum, 1e-4)
    h, w = lum.shape
    floor_mask = np.zeros_like(lum)
    floor_y = int(h * 0.72)
    floor_mask[floor_y:] = np.linspace(0.0, 0.18, h - floor_y)[:, None]
    # Border-connected dark or low-saturation stone-floor pixels
    bg_cand = (lum < thresh) | ((lum < thresh + floor_mask) & (sat < 0.35))
    seed = np.zeros_like(bg_cand)
    seed[0, :] = bg_cand[0, :]; seed[-1, :] = bg_cand[-1, :]
    seed[:, 0] = bg_cand[:, 0]; seed[:, -1] = bg_cand[:, -1]
    outside = nd.binary_propagation(seed, mask=bg_cand)
    fg = ~outside
    # Keep only the single largest connected monster body (drops floating neighbor scraps)
    lab, n = nd.label(nd.binary_dilation(fg, iterations=3))
    sizes = nd.sum_labels(np.ones_like(lab), lab, np.arange(n + 1)); sizes[0] = 0
    keep = sizes == sizes.max()
    fg &= keep[lab]
    # Clean anti-aliased edge
    alpha = nd.gaussian_filter(fg.astype(np.float32), 0.7)
    alpha = np.clip((alpha - 0.18) / 0.65, 0.0, 1.0)
    ys, xs = np.where(alpha > 0.25)
    pad = 6
    x0, y0 = max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad)
    x1, y1 = min(w, int(xs.max()) + pad + 1), min(h, int(ys.max()) + pad + 1)
    out = np.dstack([arr[y0:y1, x0:x1], alpha[y0:y1, x0:x1]])
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA'), (x0, y0, x1, y1)

def main():
    full = Image.open(SRC).convert('RGB')
    for name, box, fbox, polys, thresh, max_3d in MONSTERS:
        x0, y0, x1, y1 = box
        crop = full.crop(box).copy()
        draw = ImageDraw.Draw(crop)
        for poly in polys:
            draw.polygon([(px - x0, py - y0) for px, py in poly], fill=(4, 5, 5))

        # Clean alpha cutout for 3D board
        rgba, _ = remove_bg(crop, thresh)
        k = min(1.0, max_3d / max(rgba.width, rgba.height))
        if k < 1.0:
            sz = (round(rgba.width * k), round(rgba.height * k))
            rgba3d = rgba.resize(sz, Image.LANCZOS)
        else:
            rgba3d = rgba
        rgba3d.save(f'{FOES}{name}.webp', quality=86, method=4, exact=True)
        # Find visual foot center from bottom 12% opaque pixels
        al = np.asarray(rgba3d.getchannel('A')) > 96
        bot_ys, bot_xs = np.where(al[int(rgba3d.height * 0.86):])
        foot_x = int(np.median(bot_xs)) if len(bot_xs) else rgba3d.width // 2
        atlas = {
            name: {
                'w': rgba3d.width, 'h': rgba3d.height,
                'parts': {
                    'body': {
                        'x': 0, 'y': 0, 'w': rgba3d.width, 'h': rgba3d.height,
                        'at': {'foot': [foot_x, rgba3d.height - 4]},
                    }
                }
            }
        }
        with open(f'{FOES}{name}.json', 'w', encoding='utf-8') as f:
            json.dump(atlas, f, separators=(',', ':'))

        # 2D portrait on pure black (fits existing combat card framing)
        if name == 'archive-boss':
            pw, ph = 1264, 720
        else:
            pw, ph = 720, 900
        port = Image.new('RGB', (pw, ph), (0, 0, 0))
        fit = rgba.copy()
        fit.thumbnail((int(pw * 0.92), int(ph * 0.92)), Image.LANCZOS)
        port.paste(fit.convert('RGB'), ((pw - fit.width) // 2, ph - fit.height - int(ph * 0.04)), fit)
        port.save(f'{PUB}{name}.webp', quality=86, method=4)

        # 2D square face icon (256x256)
        face = full.crop(fbox).resize((256, 256), Image.LANCZOS)
        face.save(f'{PUB}face-{name}.webp', quality=86, method=4)
        print(f'{name}: 3D={rgba3d.size}, 2D={port.size}, face=256x256, foot_x={foot_x}')

if __name__ == '__main__':
    main()
