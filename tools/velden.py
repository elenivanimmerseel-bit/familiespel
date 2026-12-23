# Speelvelden en losse beelden voor in de spellen. De plekken kloppen op de pixel met de tekening van 1600 x 900.
# Gebruik: python velden.py <veld-pinata|veld-ski|veld-eend|veld-zee|los> uit samples [breedte of namen]
import sys, ast, os
game, OUT, SMP = sys.argv[1].replace('veld-', ''), sys.argv[2], int(sys.argv[3]); WW = int(sys.argv[4]) if game != 'los' else 400
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
import bpy, bmesh, math, random, numpy as np
from mathutils import Vector as V, noise
import figuren as F, plaatjes as P
from figuren import lin, tube, lathe, smooth_prof, add, mix, ss
from plaatjes import poly, star, rr, PI
random.seed(11); rng = np.random.default_rng(11)
CFG = {  # lucht, horizon (px), hoogte camera, zon, kleur, hoek, omgeving, nevel, kleur nevel, begin en diepte nevel
 'pinata': (('#45bfe8', '#ffe7ae', '#ffe3c4'), 500, 3.2, 4.6, (1, .80, .54), (54, 0, -46), .8, .3, '#ffe2bd', 24, 60),
 'ski': (('#5aaae6', '#dff0fa', '#cfe2ff'), 250, 6.0, 3.3, (1, .90, .76), (56, 0, -50), .85, .5, '#d3e8f8', 38, 50),
 'eend': (('#86cbe6', '#f3f6df', '#d6e8ee'), -225, 9.84, 4.2, (1, .87, .64), (50, 0, -48), .9, .4, '#dff2e2', 34, 30),
 'zee': (('#63bdec', '#f0f8ee', '#d3ecf2'), 335, .37, 4.0, (1, .88, .68), (46, 0, -40), 1.0, .3, '#e6f3ee', 26, 60),
 'los': (('#ffffff', '#ffffff', '#dde8f2'), 450, 0, 3.6, (1, .90, .74), (50, 0, -42), 1.05, 0, '#ffffff', 90, 90)}[game]
sky, HOR, CZ, sun, sc, sr, amb, fog, fogc, m0, md = CFG
P.setup(sky, SMP, WW, WW*9//16, cam=(0, -16, CZ), look=(0, 0, CZ), lens=36, sun=sun, suncol=sc, sunrot=sr, amb=amb)
bpy.context.scene.camera.data.shift_y = (HOR-450)/1600
# de camera kijkt recht vooruit: 1 eenheid = 1600/(y+16) pixels
Sc = lambda y: 1600/(y+16)
X = lambda px, y: (px-800)/Sc(y)
Z = lambda py, y: CZ-(py-HOR)/Sc(y)
PX = lambda x, y: 800+x*Sc(y)
PY = lambda y, z=0: HOR+(CZ-z)*Sc(y)
# bouwstenen uit wereld.py overnemen, zonder het eiland zelf
src = open(os.path.join(here, 'wereld.py')).read(); keepf = {'mat', 'M', '_obj', 'ball', 'box', 'cone', 'mesh', 'blades', 'inst', 'leafy', 'pinep', 'group', 'brick', 'roofcone', 'castle', 'house', 'eendje', 'sneeuw', 'wolk', 'held', 'haren', 'wol', 'kind2', 'kind1', 'halte', 'boot'}
keepv = {'_mc', 'B1', 'B2', 'LEAF', 'rock', 'bush', 'glow', 'gd', 'SNOW', 'GR'}
S = bpy.context.scene; S.cycles.max_bounces = 5; keep = set()
def run(nodes): exec(compile(ast.Module(nodes, []), 'wereld', 'exec'), globals())
for nd in ast.parse(src).body:
    if isinstance(nd, ast.FunctionDef) and nd.name in keepf: run([nd])
    elif isinstance(nd, ast.Assign):
        t = nd.targets[0]; names = {e.id for e in ast.walk(t) if isinstance(e, ast.Name)}
        if names & keepv and not (names & {'PINE'}): run([nd])
        elif 'PINE' in names: run([nd])
    elif isinstance(nd, ast.For) and isinstance(nd.target, ast.Name) and nd.target.id == 'mod': run([nd])
    elif isinstance(nd, ast.For) and isinstance(nd.target, ast.Name) and nd.target.id == 'k' and 'rock.append' in ast.unparse(nd): run([nd])
P.M = M; P.box = box; P.cone = cone

def terrain(H, col, x0, x1, y0, y1, n=300, bump=.4, bs=3.5):
    m = int(n*(y1-y0)/(x1-x0)); v = []; c = []
    for j in range(m+1):
        for i in range(n+1): x, y = x0+(x1-x0)*i/n, y0+(y1-y0)*j/m; h = H(x, y); v.append((x, y, h)); c.append(col(x, y, h))
    f = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(m) for i in range(n)]; return mesh('land', v, f, mat('land', rough=.95, attr=True, bump=bump, bscale=bs), c)
def gras(H, ok, box_, n, lo=.10, hi=.26, cols=('#3a7026', '#5a8c30', '#7fae3c', '#c2d468'), w=.018):
    p, a, b, L = [], [], [], []; tries = 0; c = [lin(q) for q in cols]
    while len(p) < n and tries < n*6:
        tries += 1; x, y = rr(box_[0], box_[1]), box_[2]+(box_[3]-box_[2])*random.random()**1.4
        if random.random() > ok(x, y): continue
        t = min(1, max(0, .5+noise.noise(V((x*.8, y*.8, 2)))+rr(-.25, .25))); p.append((x, y, H(x, y)-.02)); a.append(mix(c[0], c[1], t)); b.append(mix(c[2], c[3], t)); L.append(rr(lo, hi))
    if p: blades(np.array(p), np.array(L), w, np.array(a), np.array(b), 'gras')
def bloemen(H, ok, bx, n, z=.24, hs=('#ff6fae', '#ffd63d', '#ffffff', '#b78bff', '#ff8a4d')):
    k = 0
    for _ in range(n*5):
        if k >= n: break
        x, y = rr(bx[0], bx[1]), rr(bx[2], bx[3])
        if ok(x, y) < .8: continue
        k += 1; m = M(random.choice(hs), .5, sss=.2)
        for _ in range(random.randint(3, 7)):
            p = V((x+random.gauss(0, .3), y+random.gauss(0, .25), 0)); p.z = H(p.x, p.y)+z*rr(.8, 1.3); s = rr(.8, 1.2); tube([(p.x, p.y, p.z-z*1.3), p], .012, M('#4f8a30')); [ball(p+V((.06*s*math.cos(q*1.257), .02, .06*s*math.sin(q*1.257))), .045*s, m, (1, .6, 1), sub=1) for q in range(5)]; ball(p+V((0, -.02, 0)), .035*s, gd, sub=1)
def paddo(p, k, c='#e2622c'):
    p = V(p); tube([p-V((0, 0, .1)), p+V((.02, 0, .45*k))], .09*k, M('#f6ead2', .8), [1.3, .9]); ball(p+V((.02, 0, .47*k)), .30*k, M(c, .45, coat=.3, sss=.2), (1, 1, .62)); [ball(p+V((.02+.24*k*math.sin(a), -.22*k*math.cos(a), .47*k+.09*k)), .045*k, M('#fff4e0'), sub=2) for a in (-.7, 0, .75)]
def fig(cid, p, s, rot=0, mood='happy', extra=None, tilt=-6):
    global keep
    keep = {o.name for o in S.collection.objects}
    def ex():
        if extra: extra()
        for o in list(S.collection.objects):
            if o.parent is None and o.type != 'EMPTY' and o.name not in keep: o.parent = F.ROOT
    held(cid, p, s, rot, ex, mood); r = [o for o in S.collection.objects if o.type == 'EMPTY' and o.name not in keep][0]; r.rotation_euler = (math.radians(tilt), 0, rot); keep = {o.name for o in S.collection.objects}; return r
def rots(p, r, k=None): q = bpy.data.objects.new('r', random.choice(rock)[0].data); S.collection.objects.link(q); q.location = p; q.scale = (r, r, r); q.rotation_euler = (0, 0, rr(0, 6)); return q
def lantaarn(p, h=1.5):
    p = V(p); w = M('#6b4630', .9); tube([p, p+V((0, 0, h)), p+V((.25, 0, h+.25)), p+V((.45, 0, h+.12))], .05, w); q = p+V((.45, 0, h-.12)); box(q, (.2, .2, .28), glow, .04); cone(q+V((0, 0, .2)), .19, .03, .16, M('#3c3a44', .5), 12, bev=0)
def muts(c1, c2, hy=7.55):
    # wollen muts met pompon
    a = M(c1, .9, sheen=.4); prof = smooth_prof([(2.95, .3), (2.98, .9), (2.75, 1.9), (1.9, 2.9), (.6, 3.4), (.02, 3.45)]); lathe(prof, a, z=hy+.2); tube([(2.98*math.cos(q), 2.90*math.sin(q), hy+.65) for q in [2*PI*k/24 for k in range(24)]], .42, M(c2, .9, sheen=.4), cyclic=True); ball((0, 0, hy+3.9), .75, M(c2, 1))
    n = 1500; d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; c = np.tile(np.array(lin(c2)), (n, 1)); blades(d*.7+np.array([0, 0, hy+3.9]), rng.uniform(.2, .4, n), .03, c*.8, c, 'pom', .3, d)
def sjaal(c): tube([(1.5*math.cos(a), 1.25*math.sin(a)-.1, 4.85+.12*math.sin(a)) for a in [k*PI/8 for k in range(16)]], .38, M(c, .9, sheen=.4), cyclic=True); tube([(.7, -1.5, 4.8), (.9, -2.0, 3.9), (.85, -2.2, 2.9)], .38, M(c, .9, sheen=.4))
WOOD = M('#a8713f', .85, bump=.5, bscale=4)

# ezel van papierfranjes
co = [M(h, .8, sheen=.3) for h in P.PARTY]; cl = [np.array(lin(h)) for h in P.PARTY]
def franje(a, b, r0, r1, n, k0=0):
    a, b = V(a), V(b); ax = (b-a).normalized(); u = ax.cross(V((0, 1, .1))).normalized(); w = ax.cross(u); L = (b-a).length/n
    for i in range(n):
        t = i/(n-1); c = a.lerp(b, t); r = r0+(r1-r0)*t; m = 330; P0, D = [], []
        for _ in range(m): an = rr(0, 6.283); d = u*math.cos(an)+w*math.sin(an); P0.append(c+d*r+ax*rr(-.02, .03)); D.append((d*.55-ax*1.0).normalized())
        q = cl[(i+k0) % 6]; blades(np.array(P0), rng.uniform(L*1.5, L*2.1, m), .035, np.tile(q*[.8, .8, .8, 1], (m, 1)), np.clip(np.tile(q*[1.1, 1.1, 1.1, 1], (m, 1)), 0, 1), 'franje', .12, np.array(D))
    tube([a, a.lerp(b, .5), b], min(r0, r1)*.98, co[k0 % 6])

def huis(c, h):
    def f(c=c, h=h):
        w = M(c, .92, bump=.5, bscale=3); box((0, 0, h/2), (3.3, 2.4, h), w, .14); box((0, 0, h+.05), (3.55, 2.65, .26), M('#fff0d8', .9, bump=.3), .08); wd = M('#8a4f2a', .75, bump=.6, bscale=6)
        box((0, -1.2, .85), (.95, .14, 1.7), wd, .35); [box((s*.12, -1.29, .85), (.03, .03, 1.5), M('#4d2a16'), .01) for s in (-2, 0, 2)]; ball((.3, -1.32, .8), .05, gd, sub=2); [tube([(-1.35+.45*k, -1.0, h-.4), (-1.35+.45*k, -1.55, h-.42)], .08, wd) for k in range(7)]
        for s in (-1, 1):
            box((s*1.08, -1.21, 1.55), (.66, .1, .75), M('#fff4e2'), .05); box((s*1.08, -1.25, 1.55), (.5, .1, .58), M('#ffd98c', .3, emit=.5), .03); box((s*1.08, -1.4, 1.08), (.75, .3, .16), wd, .04)
            for _ in range(26): ball((s*1.08+rr(-.36, .36), -1.45+rr(-.12, .1), 1.22+rr(-.18, .14)), rr(.05, .09), M(random.choice(['#ff3d72', '#ff7eb6', '#ffffff', '#4f9a35', '#6cb93f', '#4f9a35'])), sub=1)
        for _ in range(130): t = rr(0, 1); ball((-1.55+rr(-.1, .5)*t, -1.22, h-.1-t*rr(.3, 1.8)), rr(.05, .11), M(random.choice(['#4f9a35', '#3f8a35', '#d9418f', '#f06ab0'])), sub=1)
    return f
def cactus(s=1):
    g = M('#4a9a58', .75, bump=.3, bscale=6)
    def cact(s=s):
        def arm(p, r):
            tube(p, r, g); ball(p[-1], r, g)
            for q in range(len(p)-1):
                a, b = V(p[q]), V(p[q+1])
                for _ in range(26): t = rr(0, 1); an = rr(0, 6.28); c = a.lerp(b, t); ax = (b-a).normalized(); u = ax.cross(V((.3, 1, .2))).normalized(); w = ax.cross(u); d = u*math.cos(an)+w*math.sin(an); tube([c+d*r*.9, c+d*r*1.25], .012, M('#fff4d0'))
        arm([(0, 0, -.1), (0, 0, 1.2), (0, 0, 2.5)], .42); [arm([(0, 0, 1.1+.3*q), (q*.95, 0, 1.0+.3*q), (q*.95, 0, 1.9+.3*q)], .25) for q in (-1, 1)]; [ball((.2*math.cos(k*1.257), .2*math.sin(k*1.257), 2.95), .16, M('#ff4f9a', .5, sss=.2)) for k in range(5)]; ball((0, 0, 3.02), .12, gd); [rots((rr(-.8, .8), rr(-.6, .3), 0), rr(.14, .3)) for _ in range(4)]
    return cact
def hut():
    w = M('#94592f', .9, bump=.6, bscale=5); house(0, 0, 3.0, 2.3, 1.9, w, '#f4f9ff'); [box((0, -1.17, .25+.3*k), (3.05, .06, .05), M('#6b3d20', .9), .01) for k in range(6)]; ball((0, 0, 3.9), .35, sn, (4.0, 3.6, .4)) if False else None; [tube([(-1.75+.5*k, -1.35, 1.72), (-1.75+.5*k, -1.35, 1.72-rr(.15, .4))], .035, M('#dff3ff', .1, coat=1), [1, .2]) for k in range(8)]
def vis(c1, c2, strepen):
    def f():
        m = M(c1, .32, coat=.5, bump=.25, bscale=9); w = M(c2, .5, coat=.3); ball((0, 0, 0), .5, m, (1.3, .55, .9), sub=5)
        if strepen: [tube([(x, -.275*math.sqrt(max(0, 1-(x/.65)**2))*math.cos(a)-.004, .45*math.sqrt(max(0, 1-(x/.65)**2))*math.sin(a)) for a in [PI*j/10-PI/2 for j in range(11)]], .045, w) for x in (-.18, .22)]
        for pt, q in (([(0, 0), (-.5, .42), (-.36, 0), (-.5, -.42)], (-.55, 0, 0)), ([(-.3, 0), (.28, 0), (-.05, .32), (-.35, .34)], (0, 0, .38)), ([(0, 0), (-.3, -.22), (-.05, -.26)], (.1, -.27, -.1))): poly(pt, w if not strepen else m, .05, bev=.03).location = q
        for q in (-1, 1): ball((.38, q*.2, .1), .13, M('#ffffff', .15, coat=1)); ball((.42, q*.29, .11), .075, M('#0c0a12', .1, coat=1)); ball((.44, q*.355, .145), .025, M('#fff', emit=2), sub=2); tube([(.60, q*.12, -.06), (.52, q*.2, -.12), (.42, q*.23, -.10)], .018, M('#7a2f1a'))
    return f
cc = ['#ff7a6b', '#ff9ec4', '#ffb545', '#b48cf0', '#ff6f9f']
def koraal(p, s, c):
    m = M(c, .7, sss=.2, bump=.4, bscale=8)
    def tak(a, d, r, k):
        e = a+d; tube([a, a+d*.5+V((rr(-.06, .06), 0, 0)), e], r, m, [1.1, 1, .9]); ball(e, r*.95, m, sub=2)
        if k: [tak(e, V((d.x*.6+q*rr(.18, .32)*s, d.y+rr(-.1, .1)*s, d.z*rr(.7, .85))), r*.78, k-1) for q in (-1, 1)]
    tak(V(p), V((rr(-.05, .05), 0, .5*s)), .12*s, 3)
def bcast():
    rd, wh = M('#d8323c', .45, coat=.4, bump=.15, bscale=5), M('#fff6e6', .6, bump=.2); v, f_ = [], []; n, K = 40, 12
    for i in range(n+1):
        t = i/n*2-1; w = 1.0*(1-abs(t)**2.6)**.6+.02; kz = .55*abs(t)**2.4
        for j in range(K+1): a = PI*j/K; v.append((t*(2.5-.35*math.sin(a)), w*math.cos(a), 1.15+kz-1.25*max(0, math.sin(a))**.7*(1-.25*abs(t)**3)))
    o = mesh('romp', v, [(i*(K+1)+j, i*(K+1)+j+1, (i+1)*(K+1)+j+1, (i+1)*(K+1)+j) for i in range(n) for j in range(K)], rd); o.modifiers.new('s', 'SOLIDIFY').thickness = .12
    for j in (0, K): tube([V(v[i*(K+1)+j])+V((0, 0, .04)) for i in range(n+1)], .12, WOOD)
    tube([V(v[i*(K+1)+K])+V((0, -.05, -.32)) for i in range(2, n-1)], .05, wh); box((1.3, 0, 1.05), (.5, 1.5, .1), WOOD); tube([(1.35, -.2, 1.0), (1.35, -.2, 3.4)], .06, WOOD); poly([(0, 0), (.9, .2), (0, .5)], M('#f39a2a', .8), .03).location = (1.35, -.2, 2.85); ball((1.9, -.5, 1.55), .3, M('#c98d4b', .9, bump=.6)); [tube([(-1.9+.0*k+.28*math.cos(a), -1.02, .75+.28*math.sin(a)) for a in [q*PI/8 for q in range(16)]], .09, M('#f7f0e2', .8) , cyclic=True) for k in range(1)]
def vt():
    rd, wh = M('#d8323c', .6, bump=.2), M('#fff6e6', .7, bump=.2); [cone((0, 0, .5+k*.9), 1.0-.08*k, .92-.08*k, .92, rd if k % 2 == 0 else wh, bev=0) for k in range(6)]; cone((0, 0, 5.6), .75, .75, .12, M('#444')); cone((0, 0, 6.0), .36, .36, .7, M('#ffe58a', emit=3)); roofcone((0, 0, 6.3), .62, .9, '#b8303a', 6); [rots((1.6*math.cos(a), 1.3*math.sin(a), -.1), rr(.5, .9)) for a in [k*.7 for k in range(9)]]
def eil(cx, cy, r, h):
    G_ = lambda x, y: h*math.exp(-((x-cx)/r)**2-((y-cy)/(r*.5))**2)*(1+.35*noise.noise(V((x*.4, y*.4, 1))))-.35
    terrain(G_, lambda x, y, z: mix(lin('#e8d6a2'), mix(lin('#4a7f2c'), lin('#7da63c'), ss(-.4, .4, noise.noise(V((x, y, 1))))), ss(.1, .4, z)), cx-r*2.2, cx+r*2.2, cy-r*1.2, cy+r*1.2, 120); [inst(LEAF[:3], (x, y, G_(x, y)), rr(.8, 1.4)) for x, y in ((cx+rr(-r, r), cy+rr(-r*.4, r*.4)) for _ in range(46)) if G_(x, y) > .3]

# ---------------------------------------------------------------- speelvelden
def veld_pinata():
    H = lambda x, y: .03*noise.noise(V((x*.5, y*.5, 1)))+2.2*ss(13, 30, y)+.7*ss(14, 24, abs(x))
    def col(x, y, h):
        n = noise.noise(V((x*1.2, y*1.2, 3)))+.4*noise.noise(V((x*5, y*5, 3))); return mix(lin('#d58f56'), lin('#efc088'), ss(-.6, .6, n))
    terrain(H, col, -30, 30, -5, 44, 320)
    for j in range(-6, 14):  # tegels op het hele plein
        for i in range(-24, 25):
            x, y = i*.86+.43*(j % 2)+rr(-.03, .03), j*.72+rr(-.02, .02)
            if abs(PX(x, y)-800) < 900 and (y < 7.4 or random.random() < .6): box((x, y, H(x, y)), (.80, .66, .12), M(random.choice(['#e9c79c', '#dfa877', '#cf8d63', '#f0d7b4', '#e3b585']), .9, bump=.4, bscale=3), .05, (0, 0, rr(-.04, .04)))
    y = 10.6
    for k, (px, c, h) in enumerate(((60, '#ff86b4', 3.0), (300, '#ffd04d', 3.5), (545, '#58cfc6', 3.0), (790, '#ff8f5a', 3.7), (1040, '#a9d64f', 3.1), (1285, '#6fb0f5', 3.6), (1530, '#ff86b4', 3.1))): group(huis(c, h), (X(px, y), y+.35*(k % 2), 0), 1.0, rr(-.03, .03))
    for px, y, s in ((180, 9.0, .55), (420, 9.2, .45), (918, 9.2, .5), (1165, 9.0, .5), (1420, 9.1, .45)):
        cone((X(px, y), y, .3), .42*s*1.6, .3*s*1.6, .6, M('#d9703a', .8, bump=.3)); group(cactus(.8), (X(px, y), y, .5), s, rr(-.3, .3))
    for x0, h, r, y in ((-19, 5.5, 8, 40), (-6, 7.0, 9, 46), (8, 6.0, 9, 44), (21, 7.2, 9, 42)):
        terrain(lambda x, q, x0=x0, h=h, r=r, y=y: -1.0+(h+2)*max(0, 1-math.hypot(x-x0, q-y)/r)**1.1*(1+.3*noise.noise(V((x*.4, q*.4, x0)))), lambda x, q, z: mix(lin('#b06a55'), lin('#e0a574'), ss(-.4, .5, noise.noise(V((x*.6, q*.6, 5))))), x0-r, x0+r, y-r, y+r, 90)
    wolk(-13, 50, 13, 2.6); wolk(14, 52, 14.5, 2.4)

def tilt(prof):
    # veld waarvan de hoogte volgt uit de plek op het scherm: prof(y) geeft de pixelrij
    return lambda x, y: Z(prof(y), y)
def veld_ski():
    pr = lambda y: 960-(960-288)*min(1, max(0, (y+4)/30))**.62 if y < 26 else 288+10*(y-26)
    H = lambda x, y: tilt(pr)(x, y)+.10*noise.noise(V((x*.35, y*.35, 1)))*ss(-4, 2, y)+.35*noise.noise(V((x*.12, 3, 2)))*ss(16, 26, y)
    terrain(H, lambda x, y, h: mix(lin('#d9e9fa'), lin('#ffffff'), ss(-.5, .5, noise.noise(V((x*.45, y*.45, 5))))), -26, 26, -4, 30, 320, .25, 6)
    def B(x, y):
        a = 0
        for cx, cy, r, h in ((-21, 52, 11, 15), (-6, 56, 12, 18), (10, 54, 12, 15.5), (25, 54, 12, 18)): a = max(a, h*max(0, 1-math.hypot(x-cx, (y-cy)*1.1)/r)**1.1)
        return -4+a*(1+.4*noise.noise(V((x*.3, y*.3, 2)))+.16*noise.noise(V((x, y, 4))))+3.5*ss(30, 42, y)
    terrain(B, lambda x, y, h: mix(lin('#7585a6'), lin('#fafdff'), ss(-.15, .25, noise.noise(V((x*.7, y*.7, 7)))+(h-5.5)*.12)), -44, 44, 31, 60, 380, .5, 2)
    for _ in range(110):
        y = rr(25.2, 30); x = X(rr(-60, 1660), y); inst(PINE if random.random() < .12 else SPINE, (x, y, H(x, min(y, 26))-.2), rr(.55, .95))
    for q in ((-24, 62, 19, 2.6), (3, 64, 21, 2.4), (27, 62, 20, 2.8)): wolk(*q)

def veld_eend():
    pd = lambda px, py: math.hypot((px-800)/650, (py-455)/265)
    def D(x, y): return pd(PX(x, y), PY(y))+.03*noise.noise(V((x*.5, y*.5, 3)))
    def H(x, y): k = ss(1.09, 1.0, D(x, y)); return (.12+.10*noise.noise(V((x*.4, y*.4, 1)))+1.6*ss(27, 40, y))*(1-k)-.5*k
    def col(x, y, h): n = noise.noise(V((x*1.0, y*1.0, 2))); return mix(mix(lin('#4a7f2c'), lin('#7da63c'), ss(-.5, .5, n)), lin('#e2cf9c'), ss(.05, -.1, h))
    terrain(H, col, -26, 26, -3.5, 40, 420); ok = lambda x, y: 1 if D(x, y) > 1.075 and abs(PX(x, y)-800) < 880 else 0
    N = 150; v = [(-22+44*i/N, .5+24*j/N, 0) for j in range(N+1) for i in range(N+1)]; c = [mix(lin('#1f8aa0'), lin('#74dccd'), ss(.5, 1.0, D(x, y))) for x, y, _ in v]; mesh('water', v, [(j*(N+1)+i, j*(N+1)+i+1, (j+1)*(N+1)+i+1, (j+1)*(N+1)+i) for j in range(N) for i in range(N)], mat('water', rough=.12, attr=True, bump=.12, bscale=1.4), c)
    gras(H, ok, (-22, 22, -3, 34), 170000, .16, .42, w=.028)
    n = 0
    for _ in range(3000):  # bloemen, niet waar de spelers staan
        y = rr(-1.5, 27); px = rr(0, 1600); x = X(px, y)
        if n > 95 or not ok(x, y) or (PY(y) > 700 and 110 < px < 1500 and random.random() < .7): continue
        n += 1; bloemen(H, lambda *a: 1, (x-.01, x+.01, y-.01, y+.01), 1, .3)
    for k in range(120):
        a = 2*PI*k/120; q = 1.045+rr(-.012, .02); py = 455+265*q*math.sin(a); y = CZ*1600/(py-HOR)-16; rots((X(800+650*q*math.cos(a), y), y, .03), rr(.28, .5))
    P3 = lambda px, py: (lambda y: (X(px, y), y))(CZ*1600/(py-HOR)-16)
    # bos, hek en het huis van Witse achteraan
    for _ in range(120):
        y = rr(29, 39); inst(LEAF[:3] if random.random() < .9 else LEAF[3:], (X(rr(-60, 1660), y), y, 1.0), rr(1.5, 2.4))
    wh = M('#fff6e6', .8, bump=.2)
    for i in range(46): x = -22.5+i; box((x, 26.6, .75), (.26, .1, 1.5), wh, .05); cone((x, 26.6, 1.6), .15, .01, .25, wh, 4, (0, 0, PI/4), bev=0)
    [box((0, 26.7, z), (46, .1, .18), wh, .03) for z in (.5, 1.1)]
    x, y = X(1330, 29), 29; group(lambda: house(0, 0, 3.6, 2.6, 1.9, brick('#c9694b', '#b85a40', '#e0c8b2', 5), '#5a5270'), (x, y, .5), .86, -.05)
    inst(LEAF[:2], (X(480, 25.5), 25.5, 0), 2.0); [inst(bush, (X(px, 25.6), 25.6, 0), rr(1.4, 2.2)) for px in (60, 250, 640, 900, 1110, 1560)]
    rt, gr_ = M('#7a4a24', .9), M('#5b9a3c', .8)
    for px, py in ((165, 470), (1450, 520), (265, 625), (1345, 660), (330, 300)):
        cx, cy = P3(px, py)
        for _ in range(15): x, y, h = cx+random.gauss(0, .4), cy+random.gauss(0, .3), rr(1.2, 2.2); b = rr(-.2, .2); tube([(x, y, -.2), (x+b*.3, y, h*.6), (x+b, y, h)], .035, gr_); tube([(x+b*.86, y, h*.84), (x+b, y, h)], .09, rt) if random.random() < .6 else tube([(x, y, 0), (x+b*2, y-.1, h*.8), (x+b*4, y-.15, h*.9)], .06, gr_, [1, 1, .1])
    for px, py, bl in ((420, 330, 1), (1160, 565, 0), (560, 610, 0), (1050, 292, 1), (380, 560, 1), (1010, 640, 1), (480, 350, 0), (1220, 540, 1), (700, 250, 0)):
        x, y = P3(px, py); cone((x, y, .04), .62, .62, .05, M('#4fa84a', .5, coat=.2), 26)
        if bl: [ball((x+.2*math.cos(a), y+.2*math.sin(a), .24), .16, M('#ffa9d2', .5, sss=.3), (.7, .7, 1.3), sub=2) for a in [k*PI/4 for k in range(8)]]; ball((x, y, .32), .11, gd, sub=2)
    def hk(): [tube([(x, y, -.5), (x, y, .6)], .07, WOOD) for x in (-.6, .6) for y in (-.4, .4)]; box((0, 0, .6), (1.7, 1.3, .1), WOOD, .03); house(0, 0, 1.2, .95, .8, M('#ffd36a', .85, bump=.4), '#d0553a'); [box((0, -.75-.2*k, .55-.1*k), (.5, .16, .06), WOOD, .02) for k in range(5)]
    x, y = P3(1250, 420); group(hk, (x, y, 0), 1.55, -.25)
    for px, py, s in ((60, 800, 1.3), (110, 842, .8), (1530, 770, 1.2), (1490, 812, .7), (40, 330, 1.0), (1555, 340, 1.0)): x, y = P3(px, py); paddo((x, y, H(x, y)), s)
    for px, py, s in ((25, 850, .8), (1575, 830, .8), (20, 520, .7), (1580, 600, .7)): x, y = P3(px, py); rots((x, y, 0), s)

def veld_zee():
    wz = lambda x, y: (.05*math.sin(x*1.5+y*.8)+.03*math.sin(x*2.9-y*1.4)); N = 220
    v = [(-34+68*i/N, .1+70*(j/70)**2, wz(-34+68*i/N, 70*(j/70)**2)*ss(20, 0, 70*(j/70)**2)*ss(0, 1.5, 70*(j/70)**2)) for j in range(71) for i in range(N+1)]; c = [mix(lin('#4fd0cb'), lin('#1f8fbd'), ss(0, 30, y)) for _, y, _ in v]; mesh('zee', v, [(j*(N+1)+i, j*(N+1)+i+1, (j+1)*(N+1)+i+1, (j+1)*(N+1)+i) for j in range(70) for i in range(N)], mat('water', rough=.12, attr=True, bump=.2, bscale=1.2), c)
    m = mat('diep', rough=1, attr=True); b = m.node_tree.nodes['Principled BSDF']; at = [n for n in m.node_tree.nodes if n.type == 'VERTEX_COLOR'][0]; m.node_tree.links.new(at.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .62
    v = [(-26+52*i/80, 7.5, .02-10*j/30) for j in range(31) for i in range(81)]; c = [mix(mix(lin('#3cc3cc'), lin('#0b4c86'), min(1, -z/8)), lin('#a5f0e6'), .30*max(0, math.sin(x*.8+.25*z))**3*max(0, 1+z/7)) for x, _, z in v]; mesh('diep', v, [(j*81+i, j*81+i+1, (j+1)*81+i+1, (j+1)*81+i) for j in range(30) for i in range(80)], m, c)
    B_ = lambda x, y: -4.78+.25*noise.noise(V((x*.35, y*.5, 2)))+.06*math.sin(x*5+3*noise.noise(V((x*.5, y, 1))))+.5*ss(6.5, 9, abs(x))+.10*max(0, y)-.12*max(0, -y)
    terrain(B_, lambda x, y, h: mix(lin('#c9b489'), lin('#f0dfb0'), ss(-.5, .5, noise.noise(V((x*2, y*2, 2))))), -16, 16, -4, 8, 300)
    for p, e in (((-6, -9, -2), 420), ((6, -9, -2), 420), ((0, -9, -4), 260)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = 6; l.color = (.68, .97, 1); o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (math.radians(85), 0, 0)
    for _ in range(34): x, y = rr(-10, 10), rr(1, 6); rots((x, y, B_(x, y)), rr(.3, .8))
    for _ in range(30): x, y = rr(-10, 10), rr(.8, 5); koraal((x, y, B_(x, y)-.05), rr(.55, 1.1), random.choice(cc))
    for _ in range(46):
        x, y, h = rr(-10, 10), rr(.8, 6), rr(.8, 2.0)*(1.5 if random.random() < .2 else 1); z = B_(x, y); ph = rr(0, 6); tube([(x+.18*math.sin(ph+k*.9)*k/5, y, z+h*k/6) for k in range(7)], .085, M(random.choice(['#3f9d5a', '#6bb84a', '#2f8268']), .7, sss=.2), [1.1, 1.3, 1.2, 1.1, .9, .6, .1])
    for _ in range(40): ball((rr(-9, 9), rr(0, 5), rr(-4.6, -.3)), rr(.02, .07), M('#d9fbff', .05, coat=1, emit=.2), sub=2)
    # steiger over de hele breedte, vanaf x = 300
    [box((X(300, 0)+.21+k*.42, 1.0, .40), (.38, 2.0, .12), WOOD, .03, (0, 0, rr(-.02, .02))) for k in range(34)]; box((X(960, 0), .02, .30), (13.4, .1, .12), M('#7a4f2c', .9, bump=.5), .02)
    for k in range(9): x = X(339+k*152, 0); [(tube([(x, y, -5.2), (x, y, .3)], .10, M('#7a4f2c', .95, bump=.8, bscale=5)), tube([(x, y, -.35), (x, y, -.08)], .125, M('#5d8f3a', .95))) for y in (.2,)]
    group(vt, (X(1500, 9), 9, .05), .52); eil(-1.5, 34, 8, 3.0); eil(17, 40, 9, 3.4); eil(-22, 38, 7, 2.4)
    for q in ((-17, 46, 10.5, 2.6), (2, 50, 13, 2.8), (21, 48, 10.5, 2.4)): wolk(*q)

# ---------------------------------------------------------------- losse beelden: 1 eenheid = 100 pixels, nulpunt = nulpunt van de oude tekening
def eendsoort(k):
    def f():
        c, kop, vl, sn = {'wit': ('#fbfbf6', '#ffffff', '#eef0ea', '#ff9a1f'), 'bruin': ('#b58252', '#9a6a3c', '#8a5a30', '#e08a1a'), 'groen': ('#d2cabb', '#1f8a4c', '#7b6a58', '#f2c21a')}[k]
        a, b, w = M(c, .8, sss=.2, bump=.35, bscale=7), M(kop, .55 if k == 'groen' else .8, sss=.15, bump=.25, bscale=7), M(vl, .85, bump=.6, bscale=6)
        ball((-.04, 0, .10), .33, a, (1.36, .95, .72)); tube([(-.34, 0, .15), (-.54, 0, .36)], .15, a, [1, .15]); tube([(.22, 0, .18), (.31, 0, .36), (.33, 0, .5)], .135, a if k != 'groen' else b, [1.25, 1, .9])
        if k == 'groen': tube([(.29+.13*math.cos(q), .13*math.sin(q), .31) for q in [j*PI/8 for j in range(16)]], .03, M('#ffffff'), cyclic=True)
        ball((.34, 0, .56), .175, b); ball((.55, 0, .52), .075, M(sn, .4, coat=.3), (1.7, 1.1, .5)); ball((-.06, -.27, .14), .2, w, (1.35, .4, .75)); ball((-.22, -.27, .17), .13, w, (1.4, .4, .6))
        ball((.41, -.145, .61), .04, M('#111', .1, coat=1)); ball((.425, -.175, .625), .013, M('#fff', emit=2), sub=2); ball((.36, -.15, .52), .04, M('#ff9c9c', .8), (1, .4, .7))
    return f
def kuiken(): ye = M('#ffd63a', .8, sss=.2, bump=.3, bscale=8); ball((-.02, 0, .06), .17, ye, (1.25, .95, .85)); tube([(-.15, 0, .1), (-.24, 0, .2)], .07, ye, [1, .2]); ball((.11, 0, .24), .125, ye); ball((.24, 0, .22), .04, M('#ff8a1f'), (1.6, 1, .5)); ball((.16, -.10, .275), .027, M('#111', .1, coat=1)); ball((-.03, -.14, .08), .09, M('#f5bd22', .8), (1.3, .4, .7))
def emmer():
    m = M('#9fb0bd', .35, coat=.3); cone((0, 0, .28), .24, .33, .56, m, 40, bev=.02); [tube([(r*math.cos(q), r*math.sin(q), z) for q in [j*PI/16 for j in range(32)]], .022, m, cyclic=True) for r, z in ((.33, .56), (.27, .18))]
    tube([(-.33*math.cos(q), -.08*math.sin(q), .56+.24*math.sin(q)) for q in [j*PI/12 for j in range(13)]], .02, M('#5b6872', .4)); [ball((rr(-.27, .27), rr(-.2, .2), rr(.56, .64)), .055, M('#f5c542', .5), sub=2) for _ in range(46)]
def ezel_lijf(): franje((-1.12, 0, -.675), (1.12, 0, -.665), .61, .62, 15); ball((1.12, 0, -.67), .61, co[2], (.55, 1, 1)); ball((-1.12, 0, -.68), .61, co[0], (.55, 1, 1))
def ezel_kop():
    franje((.90, 0, -.35), (1.62, 0, .55), .38, .33, 8, 2); hd = V((1.85, 0, .85)); franje(hd+V((-.3, 0, .06)), hd+V((.55, 0, -.13)), .42, .36, 6, 1); ball(hd+V((-.3, 0, .08)), .43, co[4]); ball(hd+V((.78, 0, -.17)), .38, M('#ffc4dd', .6, sss=.2), (1.05, 1, .95)); [ball(hd+V((1.05, s*.13-.12, -.06)), .055, M('#6b2d5c')) for s in (-1, 1)]
    [tube([hd+V((-.28+.42*(s > 0), s*.2, .3)), hd+V((-.36+.6*(s > 0), s*.3, .75)), hd+V((-.30+.68*(s > 0), s*.32, 1.15))], .18, co[0 if s < 0 else 1], [1, 1.2, .3]) for s in (-1, 1)]; ball(hd+V((.15, -.42, .17)), .19, M('#fff', .1, coat=1)); ball(hd+V((.2, -.56, .18)), .11, M('#1a1010', .1, coat=1)); ball(hd+V((.17, -.66, .23)), .035, M('#fff', emit=2)); tube([hd+V((.62, -.36, -.30)), hd+V((.80, -.42, -.36)), hd+V((.98, -.33, -.30))], .022, M('#9a3a6a'))
    for k in range(9): t = k/8; q = V((.72, 0, .02)).lerp(V((1.5, 0, 1.25)), t); [tube([q+V((0, s*.05, 0)), q+V((-.22, s*.1, .16))], .05, co[k % 6], [1, .3]) for s in (-1, 0, 1)]
def ezel_poot(): franje((0, 0, -2.02), (0, 0, -.98), .19, .22, 7, 1); cone((0, 0, -2.10), .25, .23, .2, M('#6b2d5c'))
def ezel_staart(): [tube([(-1.35, 0, -.35), (-1.6-.05*k, .06*(k-2), -.55), (-1.72-.09*k, .1*(k-2), -1.05-.05*k)], .055, co[k]) for k in range(5)]
def sneeuwpop():
    s = M('#f8fcff', .7, sss=.2, bump=.25, bscale=6); ball((0, 0, .24), .28, s, (1, 1, .95)); ball((0, 0, .64), .20, s); cone((0, -.24, .65), .04, .008, .2, M('#ff7a1a', .6), 14, (PI/2, 0, .7), bev=0); [ball((k*.07, -.185, .71), .024, M('#111', .2), sub=2) for k in (-1, 1)]; [ball((0, -.275+.02*q, .20+.12*q), .025, M('#111', .2), sub=2) for q in (0, 1)]
    [ball((.03*k, -.19+.006*abs(k), .565+.008*abs(k)), .012, M('#111'), sub=2) for k in range(-3, 4)]; tube([(.17*math.cos(a), .17*math.sin(a), .485) for a in [k*PI/8 for k in range(16)]], .05, M('#e8343f', .9, sheen=.4), cyclic=True); tube([(.1, -.18, .47), (.14, -.25, .3)], .045, M('#e8343f', .9, sheen=.4)); [tube([(q*.22, 0, .34), (q*.42, -.03, .5), (q*.52, -.03, .56)], .018, M('#6b4326', .9)) for q in (-1, 1)]
def hoed(): h = M('#2b2b3c', .6, sheen=.3); cone((0, 0, .92), .15, .16, .22, h, 30, bev=.02); cone((0, 0, .815), .24, .24, .03, h, 30, bev=.01); cone((0, 0, .85), .155, .155, .05, M('#e8343f', .7), 30, bev=.005)
def mok():
    r = M('#e2303a', .3, coat=.6); cone((0, 0, .2), .155, .185, .40, r, 40, bev=.03); tube([(.17, 0, .32), (.33, 0, .30), (.33, 0, .14), (.16, 0, .1)], .032, r); cone((0, 0, .185), .176, .178, .05, M('#fff5e6', .5), 40, bev=.005); [ball((.10*math.cos(q), .10*math.sin(q), .42), .085, M('#fffaf0', .8, sss=.3), sub=3) for q in range(0, 7)]; ball((0, -.02, .5), .08, M('#fffaf0', .8, sss=.3)); [ball((rr(-.1, .1), -.13, .47), .02, M('#6b3a1e'), sub=2) for _ in range(4)]
def gondel(): r = M('#e2303a', .35, coat=.5); box((0, 0, -.42), (.56, .4, .42), r, .1); box((0, -.2, -.38), (.42, .04, .2), M('#bfe9ff', .1, emit=.3), .04); tube([(0, 0, 0), (0, 0, -.24)], .02, M('#444c5a')); box((0, 0, -.2), (.4, .3, .04), M('#fff5e6'), .02)
def den(): inst(SPINE, (0, 0, 0), .5)
def berghut(): f = globals()['hut']; f()
def kip():
    w = M('#fffdf6', .85, sss=.2, bump=.5, bscale=7); rd = M('#e8343f', .6); ball((0, 0, .15), .19, w, (1.2, .95, .95)); tube([(-.14, 0, .2), (-.26, 0, .4)], .1, w, [1, .3]); tube([(.1, 0, .2), (.15, 0, .34)], .1, w); ball((.15, 0, .35), .105, w); [ball((.10+.05*k, 0, .47-.012*abs(k-1)), .035, rd, sub=2) for k in range(3)]; cone((.28, 0, .33), .035, .006, .1, M('#ffb21a'), 10, (0, PI/2, 0), bev=0); ball((.23, -.02, .26), .035, rd, (.7, 1, 1.3), sub=2); ball((.19, -.09, .37), .02, M('#111', .1, coat=1), sub=2); ball((-.03, -.16, .16), .11, w, (1.3, .4, .8)); [tube([(k, 0, .02), (k, 0, -.09), (k+.06, -.03, -.1)], .013, M('#ff9a1a')) for k in (-.05, .06)]
def kogelvis():
    y = M('#ffd23f', .5, coat=.3, bump=.2); ball((0, 0, 0), .31, y); ball((.03, -.06, -.08), .27, M('#fff3c2', .6)); [(lambda d: cone(d*.33, .035, .004, .11, M('#f0a92a'), 8, d.to_track_quat('Z', 'Y').to_euler(), bev=0))(V((math.cos(a)*math.cos(e), -abs(math.sin(e))*.8, math.sin(a)*math.cos(e))).normalized()) for e in (.05, .75) for a in [k*PI/6 for k in range(12)] if not (abs(a) < .6 or a > 5.8)]
    poly([(0, 0), (-.2, .15), (-.15, 0), (-.2, -.15)], M('#f39a2a', .5, coat=.3), .05, bev=.02).location = (-.28, 0, 0); ball((.12, -.24, .09), .085, M('#fff', .15, coat=1)); ball((.14, -.31, .09), .05, M('#111', .1, coat=1)); ball((.155, -.352, .11), .016, M('#fff', emit=2), sub=2); ball((.28, -.12, -.05), .05, M('#e2622c', .5), (.7, 1, 1))
def zeester(): q = star((0, 0, 0), .34, M('#ff8a5c', .75, bump=.6, bscale=9), .14); [ball((k*.055, -.13, .04), .032, M('#1a1010', .1, coat=1), sub=2) for k in (-1, 1)]; tube([(-.05, -.13, -.04), (0, -.14, -.07), (.05, -.13, -.04)], .012, M('#7a2f1a')); [ball((.17*math.sin(a), -.09, .17*math.cos(a)), .022, M('#ffd0b8'), sub=2) for a in [k*1.257 for k in range(5)]]
def laars(): b = M('#7a5230', .6, bump=.4, coat=.2); tube([(-.15, 0, .36), (-.15, 0, .1), (-.14, 0, -.06)], .15, b); tube([(-.15, 0, -.07), (.1, 0, -.09), (.28, 0, -.1)], .13, b, [1.1, 1, .85]); tube([(-.15+.165*math.cos(a), .165*math.sin(a), .36) for a in [k*PI/8 for k in range(16)]], .035, M('#a67a4c', .7), cyclic=True); box((.04, 0, -.225), (.62, .28, .06), M('#3e2a16'), .03); [tube([(-.09+.0*k, -.15, .02+.1*k), (.0, -.13, .02+.1*k)], .014, M('#e8c98a')) for k in range(3)]
def krab(): r = M('#e8343f', .4, coat=.4); ball((0, 0, 0), .16, r, (1.05, .8, .7)); [(tube([(q*.13, 0, .03), (q*.24, 0, .12), (q*.2, 0, .24)], .03, r), ball((q*.2, 0, .27), .07, r), tube([(q*.06, -.05, .08), (q*.06, -.06, .18)], .012, r), ball((q*.06, -.07, .2), .042, M('#fff', .2, coat=1), sub=2), ball((q*.06, -.105, .2), .021, M('#111', .1), sub=2)) for q in (-1, 1)]; [tube([(q*.1, 0, -.05), (q*(.2+.03*k), 0, -.04-.03*k), (q*(.22+.02*k), 0, -.13)], .014, r) for q in (-1, 1) for k in range(3)]; tube([(-.05, -.125, -.03), (0, -.13, -.05), (.05, -.125, -.03)], .01, M('#7a1015'))
def bootje(): group(bcast, (.05, 0, -.62), .52, 0)
def walvis():
    b = M('#4a86d6', .45, coat=.3, bump=.15); wit = M('#d9e9ff', .6)
    v, f = [], []; n, K = 44, 24
    for i in range(n+1):
        t = i/n; x = -1.7+3.5*t; r = .72*math.sin(PI*min(1, t*1.05+.06)**.62)**.8 if t < .97 else .1; r = max(.09, r)
        for j in range(K): a = 2*PI*j/K; v.append((x, r*.85*math.cos(a), -.3+r*math.sin(a)*(1 if math.sin(a) > 0 else .82)+.35*max(0, t-.6)**1.5))
    cols = [mix(lin('#d9e9ff'), lin('#4a86d6'), ss(-.62, -.48, q[2]-.25*max(0, q[0]))) for q in v]; mesh('wal', v, [(i*K+j, i*K+(j+1) % K, (i+1)*K+(j+1) % K, (i+1)*K+j) for i in range(n) for j in range(K)], mat('wal', rough=.45, attr=True, bump=.15), cols)
    ball((-1.62, 0, -.32), .3, b, (.6, .9, .9)); [poly([(0, 0), (.35, .45), (.62, .5), (.45, .12), (.1, -.1)], b, .1, bev=.04).__setattr__('location', (1.7, 0, -.15)) for _ in (0,)]; poly([(0, 0), (.45, .0), (.62, -.25), (.35, -.2)], b, .1, bev=.04).location = (1.7, -.05, -.1); poly([(0, 0), (.1, -.42), (.4, -.5), (.35, -.05)], b, .08, bev=.03).location = (-.55, -.58, -.45)
    ball((-1.05, -.55, .05), .11, M('#fff', .15, coat=1)); ball((-1.06, -.64, .05), .065, M('#111', .1, coat=1)); ball((-1.04, -.70, .08), .022, M('#fff', emit=2), sub=2); tube([(-1.62, -.42, -.28), (-1.35, -.58, -.38), (-1.0, -.62, -.28)], .025, M('#2c5fa8')); ball((-.85, -.6, -.12), .09, M('#ff9aa8', .8), (1, .4, .7))
VIS = {'oranje': ('#ff8a1f', '#fff8ea', 1), 'blauw': ('#4a9cf0', '#ffd23f', 0), 'roze': ('#ff6fae', '#ffd0e4', 0), 'groen': ('#4cc35b', '#d6f07a', 0)}
LOS = {'eend-white': (eendsoort('wit'), (-.72, .78, -.22, .80)), 'eend-brown': (eendsoort('bruin'), (-.72, .78, -.22, .80)), 'eend-green': (eendsoort('groen'), (-.72, .78, -.22, .80)), 'eend-chick': (kuiken, (-.32, .36, -.16, .42)), 'emmer': (emmer, (-.42, .42, -.06, .88)),
 'ezel-lijf': (ezel_lijf, (-1.7, 1.7, -1.6, .25)), 'ezel-kop': (ezel_kop, (.4, 3.2, -.95, 2.25)), 'ezel-poot': (ezel_poot, (-.42, .42, -2.3, -.7)), 'ezel-staart': (ezel_staart, (-2.3, -1.2, -1.5, -.2)), 'cactus': (lambda: group(cactus(1), (0, 0, 0), .78), (-1.05, 1.05, -.25, 2.7)),
 'sneeuwpop': (sneeuwpop, (-.6, .6, -.1, .9)), 'sneeuwhoed': (hoed, (-.3, .3, .74, 1.08)), 'mok': (mok, (-.28, .44, -.06, .64)), 'gondel': (gondel, (-.4, .4, -.72, .04)), 'den': (den, (-.75, .75, -.12, 1.75)), 'berghut': (berghut, (-1.95, 1.95, -.2, 3.9)), 'kip': (kip, (-.42, .42, -.16, .56)),
 'vis-puffer': (kogelvis, (-.56, .48, -.46, .46)), 'vis-star': (zeester, (-.52, .52, -.48, .54)), 'vis-boot': (laars, (-.42, .52, -.32, .48)), 'krab': (krab, (-.38, .38, -.3, .44)), 'bootje': (bootje, (-1.6, 1.6, -.75, .55)), 'walvis': (walvis, (-2.0, 2.45, -1.15, .75)),
 **{'vis-'+{'oranje': 'orange', 'blauw': 'blue', 'roze': 'pink', 'groen': 'green'}[k]: ((lambda a=a: group(vis(*a), (0, 0, 0), .64)), (-.76, .58, -.44, .62)) for k, a in VIS.items()}}
def los(namen):
    os.makedirs(OUT, exist_ok=True); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; cam = S.camera; cam.data.type = 'ORTHO'; cam.data.shift_y = 0
    vast = {o.name for o in S.collection.objects}
    for nm in namen:
        f, (x0, x1, z0, z1) = LOS[nm]; random.seed(5); f(); w, h = x1-x0, z1-z0; k = 260 if nm.startswith('uit-') else 200 if w < 1.2 else 170 if w < 2.5 else 130
        S.render.resolution_x, S.render.resolution_y = round(w*k), round(h*k); cam.data.ortho_scale = max(w, h); hk = math.radians(8); cam.rotation_euler = (PI/2-hk, 0, 0); cam.location = ((x0+x1)/2, -20*math.cos(hk), (z0+z1)/2+20*math.sin(hk))
        S.render.filepath = os.path.abspath(f'{OUT}/{nm}.png'); bpy.ops.render.render(write_still=True)
        for o in [o for o in S.collection.objects if o.name not in vast]: bpy.data.objects.remove(o)

if __name__ == '__main__':
    if game == 'los': los(sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] else list(LOS))
    else:
        globals()['veld_'+game]()
        S.view_layers[0].use_pass_mist = True; ms = S.world.mist_settings; ms.start = m0; ms.depth = md; ms.falloff = 'LINEAR'
        S.use_nodes = True; nt = S.node_tree; nt.nodes.clear(); r = nt.nodes.new('CompositorNodeRLayers'); mx = nt.nodes.new('CompositorNodeMixRGB'); ml = nt.nodes.new('CompositorNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = fog
        nt.links.new(r.outputs['Mist'], ml.inputs[0]); nt.links.new(ml.outputs[0], mx.inputs[0]); nt.links.new(r.outputs['Image'], mx.inputs[1]); mx.inputs[2].default_value = lin(fogc); cp = nt.nodes.new('CompositorNodeComposite'); nt.links.new(mx.outputs[0], cp.inputs[0])
        S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
