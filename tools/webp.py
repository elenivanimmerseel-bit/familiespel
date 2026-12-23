# Zet de png's van figuren.py en plaatjes.py om naar webp met de naam die het spel verwacht.
# Gebruik: python webp.py <map met png's> <uitvoermap>
import glob, os, sys
from PIL import Image

SPELLEN = ('pinata', 'fiets', 'ski', 'eend', 'sprookje', 'zee')
PRIJZEN = ('ster', 'beker', 'kroon', 'gsm')

src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
for f in glob.glob(src + '/*.png'):
    n = os.path.basename(f)[:-4]
    im = Image.open(f)
    if n in SPELLEN or n == 'feest': im = im.convert('RGB')
    if n in PRIJZEN: im = im.resize((320, 320), Image.LANCZOS)
    im.save(f"{out}/{'spel-' if n in SPELLEN else ''}{n}.webp", quality=86, method=6)
