# Vierkante achtergronden voor de uitleg op de gsm, geknipt uit de spelvelden. Gebruik: python uitleg.py <map velden> <map sprookje> <straat.png> <uitmap>
import sys
from PIL import Image, ImageDraw
V, N, S, O = sys.argv[1:5]; M = 600
for spel, f, (x, y, w) in (('pinata', f'{V}/pinata.png', (350, 0, 900)), ('ski', f'{V}/ski.png', (330, 0, 520)), ('eend', f'{V}/eend.png', (270, 0, 900)), ('zee', f'{V}/zee.png', (330, 0, 870)), ('fiets', S, (350, 0, 900)), ('sprookje', f'{N}/dorp.png', (440, 200, 700))):
    a = Image.new('RGBA', (M, M)); d = ImageDraw.Draw(a)
    for q in range(M): t = q/M; d.line((0, q, M, q), fill=(int(27+50*t), int(34+38*t), int(92+76*t), 255))
    q = Image.open(f).convert('RGBA'); k = q.width/1600; a.alpha_composite(q.crop([round(v*k) for v in (x, y, x+w, y+w)]).resize((M, M), Image.LANCZOS)); a.convert('RGB').save(f'{O}/uitleg-{spel}.webp', quality=80, method=5)
