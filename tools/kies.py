# Ronde keuzeplaatjes voor het sprookje, geknipt uit de decors en figuren. Gebruik: python kies.py <map met decors> <map met figuren> <uitmap>
import sys, os
from PIL import Image, ImageDraw
D, L, O = sys.argv[1:4]; N = 400
def lucht():
    a = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(a)
    for y in range(N): t = y/N; d.line((0, y, N, y), fill=(int(27+50*t), int(34+38*t), int(92+76*t), 255))
    for x, y in ((70, 90), (120, 50), (200, 36), (290, 70), (330, 120), (170, 110), (250, 130)): d.ellipse((x-3, y-3, x+3, y+3), fill=(255, 255, 255, 230))
    return a
def maak(naam, veld=None, vak=None, fig=None, h=0, plek=(200, 200)):
    a = lucht()
    if veld:
        q = Image.open(f'{D}/{veld}.png').convert('RGBA'); k = q.width/1600; x, y, w = vak; q = q.crop([round(v*k) for v in (x, y, x+w, y+w)]).resize((N, N), Image.LANCZOS); a.alpha_composite(q)
    if fig: q = Image.open(f'{L}/{fig}.png').convert('RGBA'); q = q.resize((round(q.width*h/q.height), h), Image.LANCZOS); lg = Image.new('RGBA', (N, N)); lg.paste(q, (plek[0]-q.width//2, plek[1]-h//2)); a.alpha_composite(lg)
    m = Image.new('L', (N*4, N*4)); ImageDraw.Draw(m).ellipse((8, 8, N*4-8, N*4-8), fill=255); a.putalpha(m.resize((N, N), Image.LANCZOS)); a.save(f'{O}/kies-{naam}.webp', quality=86, method=5)
maak('bos', 'bos', (560, 330, 480))
maak('brug', 'brug', (480, 255, 640))
maak('kasteel', 'kruis', (60, 160, 470))
maak('uil', 'uilboom', (830, 210, 500), 'uil', 235, (200, 225))
maak('wolf', 'bos', (900, 440, 400), 'wolly-happy', 320, (215, 215))
maak('vleermuis', 'brug', (560, 330, 480), 'vleer-wakker', 165, (200, 190))
maak('sneeuw', 'winterbos', (500, 380, 470), 'sneeuwhoop', 125, (200, 315))
maak('vijver', 'ijsvijver', (520, 400, 480), 'vleer-wakker', 110, (200, 190))
maak('vampier', 'kasteel', (560, 400, 480), 'tandje', 330, (200, 225))
