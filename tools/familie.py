# De familie in de stijl van het eerste wereldbeeld (wereld-voorstel.png): de gezichtjes uit figuren.py, haar in losse haren en een wollige trui.
# Gebruik: python familie.py spel <map> samples 3.4 [namen] [houdingen]  de beelden voor het spel, zelfde kader als figuren.py (130 x 145)
import os, ast, sys, inspect
_argv = sys.argv[:]; sys.argv = [_argv[0], 'los', _argv[2], _argv[3], '1'] if _argv[1] == 'spel' else _argv
_map = os.path.dirname(os.path.abspath(__file__))
_b = open(os.path.join(_map, 'bewoners.py')).read(); _voor, _na = _b.split("BEW = {"); _na = _na[_na.index("if __name__"):]
exec(compile(_voor, 'bewoners', 'exec'))
KIND = list(F.C)[:2]  # de eerste twee van de lijst: hun rugzak, verrekijker, cape en vliegbril staan in wereld.py
for _n in ast.parse(open(os.path.join(_map, 'wereld.py')).read()).body:
    if isinstance(_n, ast.FunctionDef) and _n.name in ('haren', 'wol', *KIND): exec(compile(ast.unparse(_n).replace('rng.uniform(0.1, 0.22, len(k))', 'rng.uniform(0.07, 0.16, len(k))'), 'wereld', 'exec'))
STRO = lambda: M('#e8c776', .95, bump=.7, bscale=10)
def band(z, m, r=2.75, d=.23): tube([(r*math.cos(a), r*math.sin(a), z) for a in [k*PI/12 for k in range(24)]], d, m, cyclic=True)
def hoed(): lathe(smooth_prof([(4.4, .5), (3.9, .25), (2.8, .3), (2.65, .6), (2.45, 1.7), (1.6, 2.3), (.02, 2.35)]), STRO(), z=9.2); band(9.95, M('#3a62c8', .8), 2.72)
def sombrero(): lathe(smooth_prof([(4.7, .9), (4.4, .35), (3.2, .2), (2.7, .5), (2.4, 2.0), (1.4, 3.0), (.02, 3.2)]), M('#e5c07a', .95, bump=.6, bscale=9), z=9.4); band(10.0, M('#e8343f', .7))
def tovenaar(): lathe(smooth_prof([(4.3, .2), (3.6, .25), (2.75, .5), (2.1, 1.7), (1.15, 2.9), (.35, 3.85), (.02, 4.0)]), M('#4a3fb8', .8, sheen=.5), z=9.2); band(9.85, gd); [star((x, -y, z), .42, gd, .08) for x, y, z in ((-.9, 2.3, 10.65), (.7, 1.95, 11.6))]
def zuidwester(): lathe(smooth_prof([(4.0, -.2), (3.6, .1), (2.85, .5), (2.6, 1.6), (1.6, 2.5), (.02, 2.7)]), M('#ffcc33', .45, coat=.35), z=9.0)
def muts():
    hy = 8.2; a, c2 = M('#4a7a4c', .9, sheen=.4), '#e8862c'; lathe(smooth_prof([(2.95, .3), (2.98, .9), (2.75, 1.9), (1.9, 2.9), (.6, 3.4), (.02, 3.45)]), a, z=hy+.2); band(hy+.65, M(c2, .9, sheen=.4), 2.95, .42); ball((0, 0, hy+3.9), .75, M(c2, 1))
    n = 1500; d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; c = np.tile(np.array(lin(c2)), (n, 1)); blades(d*.7+np.array([0, 0, hy+3.9]), rng.uniform(.2, .4, n), .03, c*.8, c, 'pom', .3, d)
def bloem():
    p = V((1.75, -1.75, 9.35)); m = M('#ff6fae', .5, sss=.2); [ball(p+V((.36*math.cos(k*1.257), -.05, .36*math.sin(k*1.257))), .27, m, (1, .55, 1)) for k in range(5)]; ball(p+V((0, -.2, 0)), .2, gd)
_cape = globals()[KIND[1]]
def cape():
    # de cape van het wereldbeeld, maar los van de rug, zodat hij ook van achter klopt
    _cape(); o = [o for o in S.collection.objects if o.name not in keep and o.data and o.data.name.startswith('cape')][0]
    for k, v in enumerate(o.data.vertices): j, t = k//21, k % 21/10-1; v.co = (t*(1.45+j*.17), 1.05+.33*min(j, 4)+.05*max(0, j-4)-.55*t*t+.09*math.sin(t*9+j*.4)*j/12, 4.1-j*.325)
def persoon(cid, mood='happy', extra=None, draai=0):
    def f():
        global keep
        F.tube = haren; F.build(cid, mood); F.tube = tube; r = F.ROOT; F.ROOT = None; wol(r); keep = {o.name for o in S.collection.objects}
        if extra: extra()
        for o in S.collection.objects:
            if o.name not in keep: o.parent = r
        r.rotation_euler = (math.radians(-9), 0, draai)
    return f
sys.argv = _argv
if sys.argv[1] == 'spel':
    # kader, licht en stand precies zoals in figuren.py, zodat elk beeld het oude vervangt zonder iets te verplaatsen
    SPEL = {KIND[0]: globals()[KIND[0]], KIND[1]: cape} | dict(oma=bloem, opa=sombrero, vake=muts, bompa=zuidwester, witse=hoed, neni=tovenaar); F.C['neni']['zonderknot'] = True  # de knot past niet onder de hoed
    out, smp, px = sys.argv[2], int(sys.argv[3]), float(sys.argv[4]); os.makedirs(out, exist_ok=True)
    wie = sys.argv[5].split(',') if len(sys.argv) > 5 else list(F.C); hoe = sys.argv[6].split(',') if len(sys.argv) > 6 else ['happy', 'joy', 'dizzy', 'rug']
    # dezelfde scène, maar zonder Blender leeg te maken, want dan gaan de materialen van hierboven verloren
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    exec(inspect.getsource(F.scene).replace('bpy.ops.wm.read_factory_settings(use_empty=True)', 'pass'), F.__dict__); F.scene(smp, px); S = bpy.context.scene; S.view_settings.exposure = 0; S.view_settings.gamma = 1; S.use_nodes = False; S.render.resolution_percentage = 100; vast = {o.name for o in S.collection.objects}
    for n in wie:
        for m in hoe:
            random.seed(5); rng = np.random.default_rng(5); persoon(n, 'happy' if m == 'rug' else m, SPEL.get(n))()
            r = [o for o in S.collection.objects if o.type == 'EMPTY'][0]; r.rotation_euler = (0, 0, math.radians(180 if m == 'rug' else 9))
            S.render.filepath = os.path.abspath(f'{out}/{n}-{m}.png'); bpy.ops.render.render(write_still=True)
            for o in [o for o in S.collection.objects if o.name not in vast]: bpy.data.objects.remove(o)
