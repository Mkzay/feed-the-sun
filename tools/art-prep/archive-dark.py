"""Builds Ring 3's Legacy flat map (public/art/map-3.webp) and its dark-progression mask (public/art/map-3-sea.webp) from art/source/full/map-ring-3.png.
Red is land, green never goes dark (the city's warm glow at the Gatehouse), and blue is how late a spot is taken: lower Vault Grounds first, then Reading Courts, then Press Quarter."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, scipy.ndimage as nd

SRC = 'art/source/full/map-ring-3.png'
W, H = 1000, 562
K = W / 1680
F = 4

def poly(pts, blur=5):
    im = Image.new('L', (W * F, H * F))
    ImageDraw.Draw(im).polygon([(x * K * F, y * K * F) for x, y in pts], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255

# The flat Book-Cart Ways dividing Press Quarter (upper), Reading Courts (middle), and Vault Grounds (lower), in 1680x944 map dots.
RAIL_UP = [(-20, 175), (155, 255), (280, 320), (400, 365), (540, 405), (680, 420), (832, 424), (980, 415), (1120, 392), (1260, 355), (1400, 305), (1520, 255), (1600, 215), (1700, 170)]
RAIL_LOW = [(-20, 378), (80, 430), (220, 495), (380, 558), (540, 598), (700, 624), (832, 626), (980, 616), (1120, 590), (1260, 548), (1400, 495), (1530, 438), (1620, 390), (1700, 355)]

def build():
    im = Image.open(SRC).convert('RGB')
    # Match PLAIN.pixels (2240x1260) for crisp Legacy rendering without bloating VRAM.
    up = im.resize((2240, 1260), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    up.save('public/art/map-3.webp', quality=86, method=4)

    top = poly(RAIL_UP + [(1700, -20), (-20, -20)])
    upto = poly(RAIL_LOW + [(1700, -20), (-20, -20)])
    low = np.clip(1 - upto, 0, 1)
    d = nd.distance_transform_edt(low > .5)
    late = low * (.08 + .40 * np.clip(1 - d / 150, 0, 1)) + (upto - top).clip(0, 1) * .69 + top * 1.0
    yy, xx = np.mgrid[0:H, 0:W]
    light = np.clip(1 - np.hypot((xx - 832 * K) / 96, (yy - 205 * K) / 78), 0, 1) ** .7
    Image.fromarray(np.stack([np.full((H, W), 255.), light * 255, late.clip(0, 1) * 255], 2).astype(np.uint8)).save('public/art/map-3-sea.webp', quality=92, method=4)
    print('Saved public/art/map-3.webp', up.size, 'and public/art/map-3-sea.webp', (W, H))

if __name__ == '__main__':
    build()
