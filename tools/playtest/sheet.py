"""Puts screenshots on one page for review: python tools/playtest/sheet.py out.jpg columns width shot1.jpg shot2.jpg ..."""
import sys
from PIL import Image, ImageDraw
from pathlib import Path
out, cols, w, *files = sys.argv[1:]; cols, w = int(cols), int(w)
ims = [(Path(f).stem, Image.open(f).convert('RGB')) for f in files]; ims = [(n, i.resize((w, round(i.height * w / i.width)))) for n, i in ims]
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]; H = sum(max(i.height for _, i in r) + 16 for r in rows)
page = Image.new('RGB', (cols * (w + 6), H), (70, 20, 60)); d = ImageDraw.Draw(page); y = 0
for r in rows:
    for c, (n, i) in enumerate(r): d.text((c * (w + 6) + 3, y + 2), n, fill=(255, 255, 255)); page.paste(i, (c * (w + 6), y + 15))
    y += max(i.height for _, i in r) + 16
page.save(out, quality=88)
