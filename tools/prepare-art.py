"""Turns the master pictures in art/source/full into the web pictures the game loads (public/art).
Run:  python tools/prepare-art.py
"""
import os, glob
from PIL import Image
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = os.path.join(here, 'art/source/full'); out = os.path.join(here, 'public/art'); os.makedirs(out, exist_ok=True)
save = lambda im, name, q=88: im.convert('RGB').save(os.path.join(out, name + '.webp'), quality=q, method=6)
pic = {os.path.basename(f)[:-4]: Image.open(f) for f in glob.glob(src + '/*.png')}
for n in ['city', 'market', 'terrace-1', 'terrace-2', 'terrace-3', 'ravener', 'bearer', 'lacuna', 'vessa', 'ansel', 'ilien', 'board', 'card-famine-spoon', 'card-plague-doctors-glove', 'card-marrows-blank-page']: save(pic[n], n)
# The title screen, wide and tall, and the opening. The tall one stands in the middle of a wide black picture, and its sides melt into the dark.
save(pic['title-dark'], 'title')
t = pic['title-dark-tall'].convert('RGB'); w, h = t.size; edge = Image.new('L', (w, 1)); edge.putdata([min(255, 5 * min(x, w - 1 - x)) for x in range(w)]); W = round(h * 16 / 9); wide = Image.new('RGB', (W, h)); wide.paste(t, ((W - w) // 2, 0), edge.resize((w, h))); save(wide, 'title-tall')
for n in sorted(pic):
    if n.startswith('opening-'): save(pic[n], n)
for i, (a, b) in enumerate([(50, 580), (590, 1100), (1085, 1670)]): save(pic['enemies'].crop((a, 20, b, 940)), f'enemy-{i + 1}')
# Ring 1's boss, with fewer people in the queue each time, and the gate key
for i in range(4): save(pic[f'boss-1-{i}'].resize((824, 900), Image.LANCZOS), 'boss-1' + (f'-{i}' if i else ''))
save(pic['boss-1'].crop((130, 280, 460, 610)).resize((256, 256), Image.LANCZOS), 'face-boss-1', 90); save(pic['key-1'], 'key-1', 90)
# close-ups for board pieces, portraits and small buttons: centre x, centre y, width
for n, (x, y, w) in {'ravener': (492, 300, 330), 'bearer': (488, 290, 330), 'lacuna': (490, 370, 330), 'vessa': (485, 290, 330), 'ansel': (540, 330, 380), 'ilien': (508, 280, 330)}.items(): save(pic[n].crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
for n, (x, y, w) in {'enemy-1': (310, 330, 330), 'enemy-2': (840, 340, 400), 'enemy-3': (1373, 220, 420)}.items(): save(pic['enemies'].crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
for n in ['famine-spoon', 'plague-doctors-glove', 'marrows-blank-page']: save(pic['card-' + n].crop((245, 262, 721, 738)).resize((256, 256), Image.LANCZOS), 'icon-' + n, 90)
print(len(os.listdir(out)), 'pictures,', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
