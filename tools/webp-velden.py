import sys,glob,os
from PIL import Image
v,l,o=sys.argv[1:4]
for f in glob.glob(v+'/*.png'):
  n=os.path.basename(f)[:-4]
  if n=='all': continue
  a=Image.open(f); (a if a.mode=='RGBA' and a.getextrema()[3][0]<255 else a.convert('RGB')).save(f'{o}/veld-{n}.webp',quality=82,method=5)
for f in glob.glob(l+'/*.png'): Image.open(f).save(f'{o}/los-{os.path.basename(f)}'[:-4]+'.webp',quality=86,method=5)
