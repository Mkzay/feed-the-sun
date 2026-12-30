"""Turns the master pictures in art/source/full into the web pictures the game loads (public/art).
Run:  python tools/prepare-art.py
"""
import os, glob
from PIL import Image
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); src = os.path.join(here, 'art/source/full'); out = os.path.join(here, 'public/art'); os.makedirs(out, exist_ok=True)
save = lambda im, name, q=88: im.convert('RGB').save(os.path.join(out, name + '.webp'), quality=q, method=6)
pic = {os.path.basename(f)[:-4]: Image.open(f) for f in glob.glob(src + '/*.png')}
for n in ['city', 'market', 'terrace-1', 'terrace-2', 'terrace-3', 'ravener', 'bearer', 'lacuna', 'vessa', 'ansel', 'ilien', 'maren', 'bram', 'tamsin', 'oswin', 'nora', 'simeon', 'prism', 'warden', 'gambit', 'surety', 'lull', 'heir', 'board', 'card-famine-spoon', 'card-plague-doctors-glove', 'card-marrows-blank-page']: save(pic[n], n)
# The title screen, wide and tall, and the opening. The tall one stands in the middle of a wide black picture, and its sides melt into the dark.
save(pic['title-dark'], 'title')
t = pic['title-dark-tall'].convert('RGB'); w, h = t.size; edge = Image.new('L', (w, 1)); edge.putdata([min(255, 5 * min(x, w - 1 - x)) for x in range(w)]); W = round(h * 16 / 9); wide = Image.new('RGB', (W, h)); wide.paste(t, ((W - w) // 2, 0), edge.resize((w, h))); save(wide, 'title-tall')
for n in sorted(pic):
    if n.startswith('opening-'): save(pic[n], n)
# Ring 1's gate, open for the first time, wide and tall
for n in ['gate-opens', 'gate-opens-tall', *(n for n in ('hall', 'hall-tall') if n in pic)]: save(pic[n], n)
for i, (a, b) in enumerate([(50, 580), (590, 1100), (1085, 1670)]): save(pic['enemies'].crop((a, 20, b, 940)), f'enemy-{i + 1}')
# Ring 1's other enemies: the left and right edge of each figure, then its close-up (centre x, centre y, width). Each stands in the middle of the same tall black shape.
for sheet, figures in {'unnamed-more': {'enemy-1b': (60, 535, 325, 135, 240), 'enemy-1c': (816, 1281, 1053, 130, 230)},
                       'guests': {'guest-1': (55, 480, 235, 245, 270), 'guest-2': (490, 890, 657, 260, 270), 'guest-3': (911, 1291, 1125, 250, 290)},
                       'turned-away': {'turned-1': (65, 415, 245, 190, 250), 'turned-2': (485, 856, 690, 215, 270), 'turned-3': (896, 1295, 1135, 190, 260)}}.items():
    s = pic[sheet].convert('RGB')
    for n, (a, b, x, y, w) in figures.items():
        h = max(s.height, round((b - a) / .59)); tall = Image.new('RGB', (round(h * .59), h)); tall.paste(s.crop((a, 0, b, s.height)), ((tall.width - (b - a)) // 2, (h - s.height) // 2)); save(tall.resize((543, 920), Image.LANCZOS), n)
        save(s.crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
# Ring 1's boss, with fewer people in the queue each time, and the gate key
for i in range(4): save(pic[f'boss-1-{i}'].resize((824, 900), Image.LANCZOS), 'boss-1' + (f'-{i}' if i else ''))
save(pic['boss-1'].crop((130, 280, 460, 610)).resize((256, 256), Image.LANCZOS), 'face-boss-1', 90); save(pic['key-1'], 'key-1', 90)
# close-ups for board pieces, portraits and small buttons: centre x, centre y, width
for n, (x, y, w) in {'ravener': (492, 300, 330), 'bearer': (488, 290, 330), 'lacuna': (490, 370, 330), 'vessa': (485, 290, 330), 'ansel': (540, 330, 380), 'ilien': (508, 280, 330),
             'maren': (432, 250, 300), 'bram': (520, 345, 350), 'tamsin': (610, 285, 330), 'oswin': (455, 305, 330), 'nora': (385, 305, 330), 'simeon': (455, 285, 320), 'prism': (432, 285, 250), 'warden': (436, 315, 230), 'gambit': (456, 265, 230), 'surety': (435, 305, 220), 'lull': (432, 280, 230), 'heir': (448, 295, 250)}.items(): save(pic[n].crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
for n, (x, y, w) in {'enemy-1': (310, 330, 330), 'enemy-2': (840, 340, 400), 'enemy-3': (1373, 220, 420)}.items(): save(pic['enemies'].crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
for n in ['famine-spoon', 'plague-doctors-glove', 'marrows-blank-page']: save(pic['card-' + n].crop((245, 262, 721, 738)).resize((256, 256), Image.LANCZOS), 'icon-' + n, 90)
# The newer relic cards are a little larger than the first three
for n in ['cold-lens', 'master-key', 'six-sided-bone', 'brass-tally', 'stopped-watch', 'plumb-crown']:
    if 'card-' + n in pic: save(pic['card-' + n], 'card-' + n); save(pic['card-' + n].crop((258, 276, 759, 777)).resize((256, 256), Image.LANCZOS), 'icon-' + n, 90)
# Heroes after the first gate, and their close-ups
for n, (x, y, w) in {'ravener': (512, 325, 320), 'bearer': (478, 385, 350), 'lacuna': (505, 390, 340), 'prism': (508, 325, 300), 'gambit': (455, 290, 250), 'warden': (508, 350, 300), 'lull': (511, 325, 320), 'heir': (508, 335, 330), 'surety': (512, 350, 330)}.items():
    save(pic[n + '-grown'], n + '-grown'); save(pic[n + '-grown'].crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), f'face-{n}-grown', 90)
# Ring 1's people and shortcuts: six scenes on one sheet, three across and two down
for i, n in enumerate(['lamplighter', 'baker', 'porter', 'canal', 'stage', 'watch']):
    x, y = 556 - 502 + i % 3 * 502, 54 + i // 3 * 493; save(pic['finds'].crop((x, y, x + 447, y + 437)).resize((760, 743), Image.LANCZOS), 'find-' + n)
# What the nine in the bread queue left behind: nine scenes on one sheet, from the front of the queue to the back
for i, n in enumerate(['greta', 'edda', 'joss', 'pip', 'wren', 'hob', 'cass', 'dunn', 'stranger']):
    x, y = 54 + i % 3 * 668, 54 + i // 3 * 668; save(pic['left-behind'].crop((x, y, x + 604, y + 604)).resize((640, 640), Image.LANCZOS), 'left-' + n, 84)
# Ring 2: its three enemies on one wide sheet (left and right edge, then the close-up: centre x, centre y, width), and its boss, with fewer visitors each time
s = pic['enemies-2'].convert('RGB')
for n, (a, b, x, y, w) in {'ward-bearers': (60, 1000, 880, 830, 400), 'ward-nurse': (1080, 1776, 1345, 330, 420), 'ward-roller': (1810, 2618, 2050, 440, 420)}.items():
    y0, y1 = 100, 1412; h = max(y1 - y0, round((b - a) / .72)); tall = Image.new('RGB', (round(h * .72), h)); tall.paste(s.crop((a, y0, b, y1)), ((tall.width - (b - a)) // 2, (h - (y1 - y0)) // 2)); save(tall.resize((720, 1000), Image.LANCZOS), n)
    save(s.crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)).resize((256, 256), Image.LANCZOS), 'face-' + n, 90)
for i in range(4):
    if f'ward-boss-{i}' in pic or not i: save(pic[f'ward-boss-{i}' if i else 'ward-boss'].convert('RGB').resize((2688, 1512), Image.LANCZOS).crop((180, 80, 2568, 1440)).resize((1264, 720), Image.LANCZOS), 'ward-boss' + (f'-{i}' if i else ''))
save(pic['ward-boss'].crop((1080, 90, 1600, 610)).resize((256, 256), Image.LANCZOS), 'face-ward-boss', 90)
# Who still sleeps in Ring 2, Greta at the gate, and Nell's bed: nine scenes on one sheet, in the order of the bread queue
for i, n in enumerate(['edda', 'joss', 'pip', 'wren', 'hob', 'cass', 'dunn', 'greta', 'nell']):
    x, y = 51 + i % 3 * 664, 51 + i // 3 * 664; save(pic['beds'].crop((x, y, x + 616, y + 616)).resize((640, 640), Image.LANCZOS), 'bed-' + n, 84)
# Ring 2's people and shortcuts: six scenes, three across and two down
for i, n in enumerate(['ringer', 'laundry', 'driver', 'chute', 'back', 'ladder']):
    x, y = 41 + i % 3 * 817, 43 + i // 3 * 808; save(pic['finds-2'].crop((x + 3, y + 3, x + 775, y + 768)).resize((760, 753), Image.LANCZOS), 'find-' + n)
print(len(os.listdir(out)), 'pictures,', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
