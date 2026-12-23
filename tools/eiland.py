# Het eiland als achtergrond van het startscherm (zonder figuren vooraan). Gebruik: python eiland.py uit.png samples breedte
import os, sys, json
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
s = open(os.path.join(here, 'wereld.py')).read()
a, b = s.index('DZ = 7.28'), s.index('# ------------------------------------------------------------------ nevel en gloed')
s = s[:a] + s[b:]
oud = 'cam=(0, -28, 20), look=(0, 2.2, 4.3), lens=34'
assert oud in s
s = s.replace(oud, 'cam=(0, -28, 20), look=(0, 2.2, 2.5), lens=30.5')
s = s.replace('import time; S.render', '''
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update()
print('PUNT', {n: [round(v, 4) for v in (lambda q: (q.x, 1 - q.y))(wc(S, S.camera, V((x, y, hz(x, y)[0] + .3))))] for n, x, y in (('eend', -6.6, -4.3), ('pinata', -10.4, 3.0), ('fiets', -.6, 1.4), ('zee', 8.3, -1.5), ('sprookje', 8.4, 6.8), ('ski', -3.6, 9.8), ('steiger', 11.6, -3.5))})
import time; S.render''')
s = s.replace('default_value = .62', 'default_value = .40')
exec(compile(s, 'eiland', 'exec'))
