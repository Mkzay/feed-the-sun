"""Puts the pieces of an enemy together on one flat picture, from the same numbers the game uses, to check its joints without opening the game.
Run from the project folder: python tools/art-prep/pose.py OUT.png ward-bearers ward-nurse=1 ...   (=1 shows it while it hits)
"""
import json, math, subprocess, sys
from PIL import Image, ImageDraw
def load():
    js = "import {readFileSync} from 'node:fs';import {FOES,LINES} from './src/stage/carved/foe-builds.ts';const m=readFileSync('src/stage/carved/figures.ts','utf8').match(/SHEET[^=]*= ({[^}]*})/)[1];console.log(JSON.stringify({FOES,LINES,SHEET:eval('('+m+')')}))"
    r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True); assert r.returncode == 0, r.stderr; return json.loads(r.stdout)
D = load(); PX = 190; W, H = 820, 620
def puppet(out, a, im, body, tall, limbs, X, Z, act):
    P = a['parts']; K = tall / P[body]['h']; foot = P[body]['at']['foot']; by = {body: (X, 0, 0, foot)}; out.append((Z, body, X, 0, 0, foot, K))
    for l in limbs:
        x, y, t, pin = by[l.get('on', body)]; at = P[l.get('on', body)]['at'][l['at']]; dx, dy = (at[0] - pin[0]) * K, (pin[1] - at[1]) * K; z0 = Z + (next((q['z'] for q in limbs if q['part'] == l.get('on')), 0))
        x, y = x + dx * math.cos(t) - dy * math.sin(t), y + dx * math.sin(t) + dy * math.cos(t); t += l.get('turn', 0) + l.get('act', 0) * act; p = P[l['part']]['at']['pin']; by[l['part']] = (x, y, t, p); out.append((z0 + l['z'], l['part'], x, y, t, p, K * l.get('size', 1)))
def draw(name, act):
    sheet = D['SHEET'][name]; a = json.load(open(f'src/stage/carved/art/foes/{sheet}.json'))[sheet]; im = Image.open(f'src/stage/carved/art/foes/{sheet}.webp').convert('RGBA'); out = []
    if name in D['LINES']:
        for w in D['LINES'][name]: puppet(out, a, im, w['part'], w['tall'], w.get('limbs', []), w['x'], w['z'], act)
    else: b = D['FOES'][name]; puppet(out, a, im, b['body'], b['tall'], b['limbs'], 0, 0, act)
    pic = Image.new('RGBA', (W, H), (120, 112, 96, 255))
    for z, part, x, y, t, pin, K in sorted(out, key=lambda o: o[0]):
        p = a['parts'][part]; s = K * PX; q = im.crop((p['x'], p['y'], p['x'] + p['w'], p['y'] + p['h'])).resize((max(1, round(p['w'] * s)), max(1, round(p['h'] * s))), Image.LANCZOS); R = int(math.hypot(max(pin[0], p['w']), max(pin[1], p['h'])) * s) + 4; big = Image.new('RGBA', (R * 2, R * 2)); big.paste(q, (round(R - pin[0] * s), round(R - pin[1] * s))); big = big.rotate(math.degrees(t), Image.BICUBIC)
        pic.alpha_composite(Image.new('RGBA', (W, H))); layer = Image.new('RGBA', (W, H)); layer.paste(big, (round(W / 2 + x * PX - R), round(H - 60 - y * PX + z * 40 - R))); pic.alpha_composite(layer)
    d = ImageDraw.Draw(pic); d.line((0, H - 60, W, H - 60), fill=(60, 50, 40, 255)); d.line((20, H - 60, 20, H - 60 - 1.95 * PX), fill=(200, 60, 40, 255), width=4); return pic  # the red line is as tall as a hero
names = sys.argv[2:]; n = min(2, len(names)); o = Image.new('RGB', (W * n, H * -(-len(names) // n)))
for i, x in enumerate(names): name, _, act = x.partition('='); o.paste(draw(name, float(act or 0)).convert('RGB'), (i % n * W, i // n * H))
o.save(sys.argv[1])
