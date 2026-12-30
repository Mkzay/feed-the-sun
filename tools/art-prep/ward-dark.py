"""How the dark takes Ring 2 on the painted map: the lowest step first, then the middle one, then the top. Red is land, green never goes dark, and blue is how late a spot is taken."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, scipy.ndimage as nd
W, H = 1000, 562; K = W / 1680; F = 4
def poly(pts, blur=5):
    im = Image.new('L', (W * F, H * F)); ImageDraw.Draw(im).polygon([(x * K * F, y * K * F) for x, y in pts], fill=255); return np.asarray(im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255
# the feet of the two inner walls, from left to right, in the painting's own 1680 dots
UP = [(-20, 300), (200, 262), (262, 318), (330, 362), (470, 420), (560, 432), (700, 455), (800, 470), (905, 470), (1000, 458), (1130, 440), (1215, 420), (1330, 385), (1430, 340), (1520, 268), (1700, 200)]
MID = [(-20, 400), (60, 360), (120, 402), (205, 520), (262, 492), (330, 545), (405, 600), (455, 580), (560, 632), (700, 655), (800, 668), (905, 668), (1050, 660), (1200, 628), (1330, 585), (1440, 545), (1510, 505), (1560, 440), (1640, 400), (1700, 380)]
top, upto = poly(UP + [(1700, -20), (-20, -20)]), poly(MID + [(1700, -20), (-20, -20)])
low = np.clip(1 - upto, 0, 1); d = nd.distance_transform_edt(low > .5); late = low * (.08 + .40 * np.clip(1 - d / 150, 0, 1)) + (upto - top).clip(0, 1) * .69 + top * 1.0
light = np.zeros((H, W), np.float32); yy, xx = np.mgrid[0:H, 0:W]; light = np.clip(1 - np.hypot((xx - 840 * K) / 90, (yy - 215 * K) / 75), 0, 1) ** .7
Image.fromarray(np.stack([np.full((H, W), 255.), light * 255, late.clip(0, 1) * 255], 2).astype(np.uint8)).save('public/art/map-2-ward-sea.webp', quality=92, method=4)
