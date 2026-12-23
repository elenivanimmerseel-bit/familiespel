# Decors en figuren van het sprookje. De lucht blijft doorzichtig: sterren, maan en ochtendgloed tekent het spel er zelf achter.
# Gebruik: python sprook.py veld-<dorp|bos|brug|kruis|kasteel|uilboom|winterdorp|winterbos|ijsvijver> uit.png samples breedte
#          python sprook.py los <map> samples [namen]
import os
_v = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'velden.py')).read().split("if __name__ == '__main__'")[0]
_n = (('#141c5c', '#6a56b8', '#6f7be0'), 600, 2.6, 1.9, (.66, .76, 1), (50, 0, 38), .62, .55, '#5a5fb8', 24, 60)
_w = (('#1a2a6c', '#7a7ad0', '#93a8ee'), 600, 2.6, 1.7, (.74, .84, 1), (50, 0, 38), .62, .45, '#7f8fd6', 24, 60)
CFGS = {**{k: _n for k in ('dorp', 'bos', 'brug', 'kruis', 'kasteel', 'uilboom')}, **{k: _w for k in ('winterdorp', 'winterbos', 'ijsvijver')}}
exec(compile(_v.replace(" 'los': (('#ffffff'", " **CFGS, 'los': (('#ffffff'"), 'velden', 'exec'))
G0 = lambda py: CZ*1600/(py-HOR)-16  # diepte van een plek op vlakke grond op pixelrij py
def lamp(p, e, c, r=.2): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p
WARM = (1, .70, .36)
nacht = lambda x, y, h: mix(lin('#2c6a4c'), lin('#4f9a62'), ss(-.6, .6, noise.noise(V((x*1.1, y*1.1, 2)))+.4*noise.noise(V((x*5, y*5, 2)))))
wit = lambda x, y, h: mix(lin('#c3d6f3'), lin('#ffffff'), ss(-.6, .5, noise.noise(V((x*.5, y*.5, 5)))))
def pad(px): return lambda x, y, h: mix(nacht(x, y, h), mix(lin('#a99ad0'), lin('#cbbfe6'), ss(-.5, .5, noise.noise(V((x*2, y*2, 4))))), ss(1.35, 1.0, abs(x-px(y))))
def grond(H, col, winter=False, ok=lambda x, y: 1, n=80000):
    terrain(H, col, -26, 26, -4, 44, 330, .3, 4)
    if not winter: gras(H, ok, (-11, 11, -3, 16), n, .10, .26, ('#1f5a45', '#35795a', '#58ab7c', '#9be0a8')); bloemen(H, ok, (-9, 9, -2, 8), 60, .22, ('#a9b6ff', '#ffffff', '#ff9ede', '#7fe0ff'))
def bos_(H, n, y0, y1, vrij=lambda x, y: True, winter=False, s=(1.1, 1.9)):
    k = 0
    for _ in range(n*8):
        if k >= n: break
        y = rr(y0, y1); x = X(rr(-80, 1680), y)
        if not vrij(PX(x, y), y): continue
        k += 1; inst(random.choice([SPINE, SPINE, PINE] if winter else [PINE, LEAF[1:3]]), (x, y, H(x, y)-.05), rr(*s))
def lant(px, y, H, h=1.7): x = X(px, y); lantaarn((x, y, H(x, y)), h); lamp((x+.4, y-.35, H(x, y)+h-.1), 45, (1, .68, .32), .12)
def vuurvlieg(n, z0=.5, z1=5): [ball((rr(-8, 8), rr(-2, 9), rr(z0, z1)), rr(.016, .034), M('#ffe26a', emit=4), sub=1) for _ in range(n)]
def gloeipad(px, y, s, c, H):
    p = V((X(px, y), y, H(X(px, y), y))); tube([p-V((0, 0, .1)), p+V((.03*s, 0, .5*s))], .09*s, M('#efe6ff', .7, emit=.15), [1.3, .9]); ball(p+V((.03*s, 0, .52*s)), .36*s, M(c, .5, sss=.3, emit=.5), (1, 1, .62)); [ball(p+V((.03*s+.27*s*math.sin(a), -.25*s*math.cos(a), .62*s)), .05*s, M('#ffffff', emit=.8), sub=2) for a in (-.7, 0, .75)]; lamp(p+V((0, -.5, .25*s)), 12*s, lin(c)[:3], .1)
BK = M('#5a4260', .95, bump=1.0, bscale=3)
def oudeboom(px, y, s, sx, H, winter=False):
    x = X(px, y); z = H(x, y); tube([(x+sx*.3, y, z-.3), (x, y, z+1.6*s), (x+sx*.5, y, z+3.6*s), (x-sx*.4, y, z+5.6*s), (x-sx*2.0, y, z+6.9*s)], .72*s, BK, [1.7, 1, .8, .6, .2])
    [tube([(x, y, z+.7*s), (x+1.1*math.cos(a)*s, y+.9*math.sin(a)*s, z+.12), (x+1.9*math.cos(a)*s, y+1.5*math.sin(a)*s, z-.25)], .32*s, BK, [1.2, .9, .2]) for a in [k*1.05 for k in range(6)]]
    for q in range(26): inst(bush, (x-sx*rr(-1.7, 2.7)*s, y+rr(-.9, .7), z+rr(5.3, 7.7)*s), rr(1.9, 2.9)*s)

HUIZEN = ((225, 8.5, 2.7, '#e58a5c', '#5a4a9a'), (470, 11.5, 2.5, '#a48fdc', '#3f5fa8'), (1165, 11.0, 2.7, '#58bdb4', '#8a4a9a'), (1410, 8.0, 2.9, '#f0bd4c', '#4a5aa8'))
def dorp_(winter):
    H = lambda x, y: .10*noise.noise(V((x*.4, y*.4, 1)))+3.4*ss(17, 40, y)*(1+.4*math.sin(x*.25+1))+.5*ss(8, 15, abs(x))
    px = lambda y: .5*math.sin(y*.5); ok = lambda x, y: 1 if abs(x-px(y)) > 1.5 else 0
    grond(H, wit if winter else pad(px), winter, ok)
    for p, y, w, m, d in HUIZEN:
        x = X(p, y); dk = '#f2f7ff' if winter else d
        group(lambda: house(0, 0, w, 2.0, 1.75, M(m, .85, bump=.4), dk), (x, y, H(x, y)-.05), 1.12, -.10 if x > 0 else .10); lamp((x, y-2.6, H(x, y)+1.0), 55, WARM, .5)
        if winter: [ball((x+q*.36, y-1.4+rr(-.2, .2), H(x, y)), rr(.22, .4), M('#ffffff', .9, sss=.2), (1.4, 1, .6)) for q in range(-5, 6)]
    # de toren met de klok
    if not winter:
        def toren():
            s2 = brick('#e6d8ee', '#cfc0e0', '#a596bd', 5.5); cone((0, 0, 2.3), 1.0, .88, 4.6, s2, bev=0); cone((0, 0, 4.6), 1.1, 1.1, .22, s2, bev=.03); roofcone((0, 0, 4.7), 1.2, 2.5, '#6a4fc0'); ball((0, 0, 7.25), .13, gd)
            c = cone((0, -.95, 3.5), .50, .50, .1, M('#fff7d6', .4, emit=1.2), rot=(PI/2, 0, 0)); r = tube([(.5*math.cos(a), -1.0, 3.5+.5*math.sin(a)) for a in [k*PI/12 for k in range(24)]], .06, gd, cyclic=True); [tube([(0, -1.03, 3.5), q], .035, M('#3a2a5a')) for q in ((0, -1.03, 3.85), (.24, -1.03, 3.6))]; box((0, -.98, .6), (.7, .2, 1.2), M('#5a3a2a', .8, bump=.5), .1)
        x, y = X(820, 13), 13; group(toren, (x, y, H(x, y)-.1), 1.15)
    bos_(H, 46, 17, 34, winter=winter); [inst(random.choice([SPINE] if winter else [LEAF[0], LEAF[1]]), (X(p, y), y, H(X(p, y), y)), s) for p, y, s in ((60, 10, 1.7), (345, 13, 1.3), (630, 14.5, 1.3), (1010, 14.5, 1.3), (1290, 13, 1.3), (1555, 10, 1.7))]
    for p, y in ((640, 5.0), (985, 5.0)): lant(p, y, H)
    if winter:
        # de kerstboom: voet op (800, 790), top op (800, 490)
        y = G0(790); x = X(800, y); u = 300/Sc(y); k = u/3.1; [(setattr(o, 'location', (x, y, H(x, y))), setattr(o, 'scale', (k*1.15, k*1.15, k))) for o in kerst()]
        for j in range(46): t = (j+.5)/46; a = j*2.4; q = .97*(1-t)*1.04+.05; ball((x+q*k*math.cos(a), y-abs(q*k*math.sin(a))-.05, H(x, y)+(.55+2.4*t)*k), .085*k, M(random.choice(['#e8323c', '#ffd23f', '#3fa2ff', '#ff6fae', '#4cc35b']), .15, coat=1, emit=.35), sub=3)
        for j in range(70): t = (j+.5)/70; a = j*.42; q = 1.0*(1-t)+.06; ball((x+q*k*math.cos(a), y+q*k*math.sin(a)-.06, H(x, y)+(.6+2.35*t)*k), .032*k, M('#ffe9a0', emit=6), sub=1)
        lamp((x, y-2.2, 2), 60, WARM, .6)
        for dx, c, l in ((-1.25, '#e8323c', '#ffd23f'), (-.75, '#4cc35b', '#ffffff'), (1.1, '#3fa2ff', '#ffffff')): z = H(x+dx, y-.8); box((x+dx, y-.8, z+.25), (.5, .5, .5), M(c, .4, coat=.4), .03); box((x+dx, y-.8, z+.25), (.11, .52, .52), M(l, .4), .02); box((x+dx, y-.8, z+.25), (.52, .11, .52), M(l, .4), .02); [ball((x+dx+s*.1, y-.8, z+.56), .1, M(l, .4), (1.2, .5, .7)) for s in (-1, 1)]
def kerst():
    r = []
    for o in PINE[0]: q = bpy.data.objects.new('i', o.data); S.collection.objects.link(q); r.append(q)
    return r
def veld_dorp(): dorp_(False)
def veld_winterdorp(): dorp_(True)
def veld_bos():
    px = lambda y: 1.2*math.sin(y*.35+.2); ok = lambda x, y: 1 if abs(x-px(y)) > 1.4 else 0
    H = lambda x, y: .14*noise.noise(V((x*.5, y*.5, 1)))+.8*ss(5, 13, abs(x))+1.6*ss(16, 34, y); grond(H, pad(px), False, ok)
    for p, y, s, sx in ((95, 2.0, .92, -1), (1505, 2.4, .92, 1), (330, 7.5, .95, -1), (1290, 8, .95, 1)): oudeboom(p, y, s, sx, H)
    bos_(H, 80, 11, 32, lambda p, y: abs(p-800) > 130 or y > 24, s=(1.4, 2.4))
    for p, y, s, c in ((330, .6, 1.5, '#6fd6ff'), (400, .1, .9, '#6fd6ff'), (1270, .4, 1.3, '#ff8fd6'), (1335, 0, .8, '#ff8fd6'), (610, 7, 1.2, '#ff8fd6')): gloeipad(p, y, s, c, H)
    for p, y, s in ((240, 0, 1.0), (1420, .3, 1.1), (560, 4, .8)): x = X(p, y); paddo((x, y, H(x, y)), s, '#e8323c')
    vuurvlieg(90); lamp((0, 14, 4), 260, (.75, .7, 1), 1.5)
def water_(c1, c2, y0, y1, z, H0=60):
    v = [(-26+52*i/160, y0+(y1-y0)*j/90, z+.03*math.sin((-26+52*i/160)*2+j*.7)+.02*math.sin((-26+52*i/160)*4.1-j)) for j in range(91) for i in range(161)]; mesh('water', v, [(j*161+i, j*161+i+1, (j+1)*161+i+1, (j+1)*161+i) for j in range(90) for i in range(160)], mat('water', rough=.10, attr=True, bump=.25, bscale=1.4), [mix(lin(c1), lin(c2), ss(-1, 14, p[1])) for p in v])
def veld_brug():
    # de brug: oever links bij x 200, rechts bij x 1400, dek op zijn hoogst op pixelrij 570, leuning op 510
    yb = 3.0; pyb = lambda t, a, c: (1-t)**2*a+2*t*(1-t)*c+t*t*a
    H = lambda x, y: .1*noise.noise(V((x*.5, y*.5, 1)))+(-1.1 if y < 14 else 0)*ss(8.2, 6.2, abs(x)*(19/(y+16))**.9)+2.2*ss(17, 34, y)-.05
    grond(H, nacht, False, lambda x, y: 1 if H(x, y) > -.1 else 0); water_('#2f86c8', '#5a6fd0', -4, 15.5, -.42)
    hout = M('#a5713b', .9, bump=.7, bscale=6); dk = M('#7a4a24', .9, bump=.6)
    for i in range(46): t = (i+.5)/46; p = 200+1200*t; box((X(p, yb), yb, Z(pyb(t, 720, 420), yb)), (.25, 1.9, .14), hout, .03, (0, math.atan2(1200*(1-2*t), 1200)*.45*1, 0))
    for y in (yb-.95, yb+.95):
        f = lambda t, a, c: (X(200+1200*t, yb), y, Z(pyb(t, a, c), yb)); tube([f(k/24, 735, 440) for k in range(25)], .11, dk); tube([f(k/24, 670, 350) for k in range(25)], .085, dk)
        for k in range(12): t = (k+.5)/12; a, b = f(t, 720, 420), f(t, 662, 342); tube([a, b], .07, dk); ball(b, .12, dk)
    for t in (.16, .84): p = f(t, 662, 342); lantaarn((p[0], yb-.95, p[2]), 1.0); lamp((p[0]+.3, yb-1.4, p[2]+.9), 45, (1, .68, .32), .12)
    bos_(H, 60, 17, 32); [inst(bush, (X(p, y), y, H(X(p, y), y)), s) for p, y, s in ((60, 2, 2.6), (150, 5, 2.4), (1540, 2, 2.6), (1450, 5, 2.4))]
    for p, y, s in ((230, 1.4, .8), (1385, 1.2, .9), (190, 4.6, .7), (1420, 4.2, .7)): rots((X(p, y), y, -.3), s)
    for p, y, b in ((520, 0, 1), (610, .8, 0), (1060, .3, 1), (930, 6, 1), (700, 7, 0)):
        x = X(p, y); cone((x, y, -.36), .5, .5, .05, M('#3f9a5a', .5, coat=.2), 26)
        if b: [ball((x+.17*math.cos(a), y+.17*math.sin(a), -.2), .13, M('#ffb7e0', .5, sss=.3, emit=.25), (.7, .7, 1.3), sub=2) for a in [k*PI/4 for k in range(8)]]
    gloeipad(90, .5, 1.3, '#ff8fd6', H); gloeipad(1520, .4, 1.3, '#6fd6ff', H); vuurvlieg(60)
def veld_kruis():
    pl = lambda y: -.2-5.6*ss(-1, 13, y); pr_ = lambda y: -.2+4.6*ss(-1, 8, y); d = lambda x, y: min(abs(x-pl(y)), abs(x-pr_(y)))
    H = lambda x, y: .10*noise.noise(V((x*.5, y*.5, 1)))+3.0*math.exp(-((x+7.8)**2+(y-17)**2)/60)+2.4*ss(20, 38, y)
    grond(H, lambda x, y, h: mix(nacht(x, y, h), mix(lin('#a99ad0'), lin('#d6cbee'), ss(-.5, .5, noise.noise(V((x*2, y*2, 4))))), ss(1.15, .85, d(x, y))), False, lambda x, y: 1 if d(x, y) > 1.2 else 0)
    x = X(300, 17); group(castle, (x, 17, H(x, 17)-.2), 1.05, .12); lamp((x, 12.6, 5.5), 420, (1, .75, .5), 1)
    # de boom van de uil, met een tak op (1260, 470)
    y = 6.5; x = X(1300, y); zt = Z(474, y); tube([(x+.3, y, -.3), (x, y, 1.6), (x+.3, y, 3.8), (x+.1, y, 6)], .62, BK, [1.7, 1, .8, .5]); tube([(x+.1, y, zt-.5), (x-.5, y-.7, zt-.13), (X(1160, y), y-.8, zt-.1)], .17, BK, [1.4, 1, .5]); [tube([(x, y, .7), (x+1.1*math.cos(a), y+.9*math.sin(a), .12), (x+1.9*math.cos(a), y+1.5*math.sin(a), -.25)], .28, BK, [1.2, .9, .2]) for a in [k*1.05 for k in range(6)]]
    [inst(bush, (x+rr(-2.2, 2.2), y+rr(-.2, 1), rr(5.2, 7.2)), rr(1.9, 2.9)) for _ in range(30)]
    # wegwijzer
    p = (X(800, 4.5), 4.5); z = H(*p); tube([(*p, z-.1), (*p, z+1.9)], .09, WOOD); [box((p[0]+s*.45, p[1]-.1, z+h), (1.0, .08, .32), M('#c58a4c', .85, bump=.6), .04, (0, s*-.06, s*-.15)) for s, h in ((-1, 1.65), (1, 1.2))]
    bos_(H, 60, 16, 34, lambda q, y: not 90 < q < 530); lant(620, 2.2, H); lant(1010, 3, H)
    for q, y, s, c in ((90, .3, 1.4, '#6fd6ff'), (1500, .4, 1.4, '#ff8fd6'), (1440, -.2, .9, '#ff8fd6')): gloeipad(q, y, s, c, H)
    vuurvlieg(60)
def veld_kasteel():
    # poort van x 620 tot 980, boog vanaf pixelrij 380; fakkels op (500, 420) en (1100, 420)
    y = 3.5; st = brick('#d9c6ea', '#bfa9dc', '#8d7bb5', 3.0, .9); s2 = brick('#ecdff6', '#d2c0e8', '#9a88c0', 3.0, .9); H = lambda x, q: .06*noise.noise(V((x*.6, q*.6, 1)))
    grond(H, pad(lambda q: 0), False, lambda x, q: 1 if abs(x) > 1.5 and q < 2.6 else 0, 60000)
    x0, x1, xl, xr = X(620, y), X(980, y), X(280, y), X(1320, y); zt = Z(170, y); r = (x1-x0)/2; zb = Z(560, y)
    [box(((a+b)/2, y+.8, zt/2), (b-a, 1.6, zt), st, .04) for a, b in ((xl, x0), (x1, xr))]
    from mathutils import Matrix
    for k in range(40):  # muur boven de boog, in smalle stroken met een doorlopend steenpatroon
        a, b = -r+2*r*k/40, -r+2*r*(k+1)/40; m = min(abs(a), abs(b)); lo = zb+math.sqrt(max(0, r*r-m*m)); o = box((0, 0, 0), (b-a+.002, 1.6, zt-lo), st, .001); o.data = o.data.copy(); o.data.transform(Matrix.Translation(((a+b)/2, y+.8, (lo+zt)/2)))
    for k in range(17): a = PI*k/16; box(((r+.18)*math.cos(a), y-.06, zb+(r+.18)*math.sin(a)), (.42, .28, .40), s2, .05, (0, PI/2-a, 0))
    for s in (x0-.18, x1+.18): [box((s, y-.06, .3+k*.55), (.45, .28, .5), s2, .05) for k in range(int(zb/.55)+1)]
    box((0, y+1.3, 2.2), (r*2.2, .2, 7), M('#5a3a26', .85, bump=.8, bscale=4), .02); [tube([(x, y+1.15, 0), (x, y+1.15, 5)], .035, M('#2c1c14')) for x in np.arange(-r, r, .36)]; [box((0, y+1.1, z), (r*2, .08, .2), M('#3a3346', .4, coat=.3), .02) for z in (.9, 2.6)]
    for x in np.arange(xl+.25, xr, .8): box((x, y+.2, zt+.25), (.46, .5, .55), s2, .05)
    for x in (xl-.2, xr+.2): cone((x, y+.6, 3.7), 1.25, 1.12, 7.6, s2, bev=0); cone((x, y+.6, 5.6), 1.32, 1.32, .25, s2, bev=.04); [box((x, y-.6, z), (.34, .14, .7), glow, .14) for z in (2.6, 4.4)]
    for px in (500, 1100): x, z = X(px, y-.4), Z(420, y-.4); tube([(x, y+.1, z-.55), (x, y-.4, z-.25), (x, y-.4, z)], .07, M('#3a3346', .4)); cone((x, y-.4, z+.08), .13, .22, .24, M('#4a4458', .4, coat=.3), 20); [ball((x, y-.4, z+.32+k*.16), .19-.045*k, M(c, emit=e), (1, 1, 1.5)) for k, c, e in ((0, '#ff8a1c', 5), (1, '#ffb52e', 6), (2, '#ffe27a', 7))]; lamp((x, y-1.1, z+.4), 130, (1, .58, .22), .2)
    for p in (560, 1040): x = X(p, y-.12); [box((x, y-.1, Z(250, y)-.65), (.62, .05, 1.5), M('#c2347c', .8, sheen=.4), .02), star((x, y-.16, Z(250, y)-.55), .2, gd, .05)]
    for q, a, s in ((170, 1.2, 2.4), (1430, 1.2, 2.4), (330, 2.2, 1.7), (1270, 2.2, 1.7)): inst(bush, (X(q, a), a, 0), s)
    for q, a, s, c in ((90, .1, 1.3, '#6fd6ff'), (1510, .1, 1.3, '#ff8fd6')): gloeipad(q, a, s, c, H)
    bos_(H, 24, 12, 24, lambda q, y: not 200 < q < 1400, s=(1.8, 2.8))
def veld_uilboom():
    # stam rond x 1080, holte rond (1080, 470)
    H = lambda x, y: .12*noise.noise(V((x*.5, y*.5, 1)))+2.0*ss(16, 34, y)+.5*ss(5, 12, abs(x)); px = lambda y: 1.0*math.sin(y*.4); grond(H, pad(px), False, lambda x, y: 1 if abs(x-px(y)) > 1.4 else 0)
    y = 4.5; x = X(1080, y); u = 1/Sc(y); tube([(x+.1, y, -.3), (x, y, 1.6), (x-.05, y, Z(470, y)), (x+.1, y, 6.6), (x, y, 9)], 1.18, BK, [1.55, 1.05, 1.05, .95, .8])
    [tube([(x, y-.2, .9), (x+1.7*math.cos(a), y+1.4*math.sin(a), .2), (x+3.0*math.cos(a), y+2.2*math.sin(a), -.3)], .45, BK, [1.3, .9, .2]) for a in [k*.9-.3 for k in range(7)]]
    zh = Z(485, y); q = ball((x, y-.98, zh), 1, M('#160d16', 1), (.92, .32, 1.28), sub=4); tube([(x+.95*math.cos(a), y-1.12-.10*abs(math.sin(a)), zh+1.32*math.sin(a)) for a in [k*PI/14 for k in range(28)]], .15, M('#8a6a78', .9, bump=.9, bscale=4), cyclic=True)
    tube([(x-.7, y, Z(300, y)), (x-2.2, y-.3, Z(225, y)), (x-4.2, y-.4, Z(232, y))], .36, BK, [1.3, 1, .3]); tube([(x+.7, y, Z(260, y)), (x+2.2, y-.2, Z(175, y)), (x+4.6, y, Z(188, y))], .36, BK, [1.3, 1, .3])
    for cx, cz, w, n in ((x, 7.6, 2.8, 22), (x-3.2, 6.9, 1.8, 12), (x+3.6, 7.3, 1.8, 12)): [inst(bush, (cx+rr(-w, w), y+rr(-.6, 1.4), cz+rr(-.5, 1.0)), rr(1.9, 2.9)) for _ in range(2*n)]
    p = (X(1235, y-1.5), y-1.5); z = Z(505, y-1.5); tube([(p[0]-.5, y-.7, z+.3), (*p, z+.3)], .06, BK); lantaarn((p[0]-.1, p[1], z-.9), .9); lamp((x+.6, y-2.4, zh+.6), 70, (1, .75, .42), .3)
    bos_(H, 70, 13, 32, s=(1.4, 2.4)); oudeboom(80, 3.5, .9, -1, H)
    for q, a, s, c in ((330, .2, 1.5, '#6fd6ff'), (400, -.2, .9, '#6fd6ff'), (1450, .2, 1.4, '#ff8fd6')): gloeipad(q, a, s, c, H)
    vuurvlieg(80)
def veld_winterbos():
    H = lambda x, y: .16*noise.noise(V((x*.4, y*.4, 1)))+.7*ss(5, 13, abs(x))+2.0*ss(15, 34, y); grond(H, wit, True)
    for p, y, s in ((60, 3.5, 2.2), (250, 6.5, 1.9), (450, 10, 1.9), (1200, 10.5, 1.9), (1370, 6.8, 2.0), (1550, 3.8, 2.2)): x = X(p, y); inst(SPINE, (x, y, H(x, y)-.05), s)
    bos_(H, 70, 13, 32, winter=True, s=(1.4, 2.2)); lant(620, 4.5, H, 1.9); lant(1030, 6, H, 1.9)
    for k in range(18): y = -1.6+k*.62; x = -.8+.5*math.sin(k*.4)+.16*(-1)**k; cone((x, y, H(x, y)+.01), .11, .11, .02, M('#9db6de', 1), 14).scale.y = 1.7
    for p, y, s in ((170, .8, 1), (1450, .6, 1.1), (560, 6, .8)): x = X(p, y); rots((x, y, H(x, y)-.1), s*.7); ball((x, y, H(x, y)+.32*s), .5*s, M('#ffffff', .9, sss=.2), (1.2, 1, .4))
def veld_ijsvijver():
    ye = lambda p, q: math.hypot((p-800)/655, (q-762)/128)
    D = lambda x, y: ye(PX(x, y), PY(y)); H = lambda x, y: (.10+.12*noise.noise(V((x*.4, y*.4, 1)))+.4*ss(8, 15, abs(x))+2.0*ss(17, 34, y))*ss(.98, 1.06, D(x, y))-.10*ss(1.05, .97, D(x, y)); grond(H, wit, True)
    v = [(-14+28*i/80, -3+24*j/60, 0) for j in range(61) for i in range(81)]; mesh('ijs', v, [(j*81+i, j*81+i+1, (j+1)*81+i+1, (j+1)*81+i) for j in range(60) for i in range(80)], mat('ijs', rough=.08, attr=True, bump=.06, bscale=2), [mix(lin('#8fd0f2'), lin('#d3f0ff'), ss(-.5, .6, noise.noise(V((p[0]*.6, p[1]*.4, 3))))) for p in v])
    for _ in range(26):
        x, y, a = rr(-6, 6), rr(-1, 6), rr(0, 6)
        if D(x, y) < .8: tube([(x+rr(.5, 1.2)*k*math.cos(a+.4*k), y+.5*k*math.sin(a+.4*k), .004) for k in range(3)], .012, M('#ffffff', .5, emit=.3))
    bos_(H, 70, 19, 34, winter=True, s=(1.3, 2.2)); [inst(SPINE, (X(p, y), y, H(X(p, y), y)-.05), s) for p, y, s in ((70, 6, 2.1), (215, 11, 1.8), (1400, 11.5, 1.8), (1535, 6, 2.1))]; lant(150, 3.6, H, 1.9); lant(1455, 3.6, H, 1.9)

# ---------------------------------------------------------------- figuren, 1 eenheid = 100 pixels, nulpunt = nulpunt van de oude tekening
INK = M('#1a1016', .1, coat=1); WHT = M('#ffffff', .15, coat=1); BLOS = M('#ff9aa8', .8, sss=.2)
def oog(x, y, z, r, iris='#1a1016'):
    ball((x, y, z), r, WHT, (1, .55, 1)); ball((x*.96, y-r*.40, z-.01), r*.66, M(iris, .15, coat=1), (1, .5, 1)); ball((x*.96, y-r*.58, z-.01), r*.42, INK, (1, .5, 1)); ball((x*.96-r*.18, y-r*.80, z+r*.22), r*.17, M('#ffffff', emit=1.5), sub=2)
def boog(cx, y, z, w, h, m, d=.02): tube([(cx+w*math.cos(a), y+.10*abs(math.cos(a)), z+h*math.sin(a)) for a in [PI+k*PI/10 for k in range(11)]], d, m, [.6]+[1]*9+[.6])
def wolf(st):
    def f():
        v, li, dk = M('#9fabc6', .95, bump=1.0, bscale=13, sheen=.6), M('#f1f4fb', .95, bump=.9, bscale=13, sheen=.5), M('#7f8cab', .95, bump=1.0, bscale=13, sheen=.5)
        ball((0, .1, .60), .84, v, (1, .82, .86)); ball((0, -.38, .55), .54, li, (.95, .55, .98)); tube([(.62, .3, .35), (1.05, .3, .5), (1.32, .25, .95), (1.25, .2, 1.3)], .19, v, [.8, 1.1, 1.2, .3]); ball((1.27, .2, 1.22), .15, li)
        [ball((q*.52, -.45, .10), .27, v, (1, 1.15, .62)) for q in (-1, 1)]; [ball((q*.52+k*.12, -.72, .08), .07, li) for q in (-1, 1) for k in (-1, 0, 1)]
        def kop():
            ball((0, -.1, 0), .70, v, (1.04, .88, .94)); [ball((q*.62, -.02, -.12+.12*k), .17, v if k else li, (1.1, .6, .6), (0, q*(.5-.3*k), 0)) for q in (-1, 1) for k in (0, 1)]
            [(cone((q*.42, 0, .74), .27, .02, .56, v, 24, (0, q*.18, 0), 0), cone((q*.42, -.13, .70), .17, .01, .40, M('#ffb6c9', .8, sss=.2), 24, (.08, q*.18, 0), 0)) for q in (-1, 1)]
            ball((0, -.62, -.22), .34, li, (1.12, .85, .82)); ball((0, -.92, -.08), .12, INK, (1.2, .8, .9)); [ball((q*.45, -.62, -.18), .10, BLOS, (1, .35, .8)) for q in (-1, 1)]
            if st == 'howl': [boog(q*.27, -.70, .22, .11, -.08, INK, .028) for q in (-1, 1)]; ball((0, -.86, -.40), .14, M('#6b2d3a', .5), (.95, .5, 1.25)); ball((0, -.92, -.46), .08, M('#ff8fb0', .4), (1, .5, .8))
            else:
                [oog(q*.27, -.62, .16, .165, '#6a4a2a') for q in (-1, 1)]
                if st == 'sad': [tube([(q*.44, -.66, .34), (q*.17, -.72, .44)], .035, dk) for q in (-1, 1)]; boog(0, -.90, -.44, .13, -.08, INK, .024); ball((-.33, -.78, -.03), .06, M('#7fd0ff', .05, coat=1, emit=.3), (.8, .6, 1.4))
                else: boog(0, -.89, -.24, .17, .14, INK, .024); ball((0, -.90, -.40), .075, M('#ff7f9f', .4), (1, .5, 1)); [tube([(q*.36, -.70, .40), (q*.18, -.74, .43)], .03, dk) for q in (-1, 1)]
        e = group(kop, (0, -.18, 1.50 if st != 'howl' else 1.55)); e.rotation_euler = (-.38, 0, .12) if st == 'howl' else (0, 0, 0)
    return f
def vleermuis(wakker):
    def f():
        p, d = M('#9a7bec', .9, bump=.7, bscale=22, sheen=.6), M('#6d50c4', .7, sheen=.4)
        for q in (-1, 1): o = poly([(q*x, z) for x, z in ((.06, .06), (.20, .20), (.44, .15), (.38, .02), (.40, -.10), (.28, -.03), (.18, -.13), (.06, -.06))][::q], d, .03, bev=.01); o.location = (0, .03, 0)
        ball((0, 0, 0), .165, p, (1, .85, .98)); [cone((q*.09, 0, .17), .06, .005, .15, p, 16, (0, q*.2, 0), 0) for q in (-1, 1)]; ball((0, -.10, -.06), .10, M('#d9c9ff', .9), (1, .5, .8))
        if wakker: [oog(q*.062, -.125, .035, .052, '#2a1a4a') for q in (-1, 1)]; boog(0, -.155, -.05, .035, .03, INK, .008)
        else: [boog(q*.062, -.145, .03, .036, .022, INK, .008) for q in (-1, 1)]
    return f
def tandje():
    z, r = M('#2a2540', .6, sheen=.6), M('#d42a78', .6, sheen=.5); hd = M('#e9e6f6', .6, sss=.3); hr = M('#241d33', .5, coat=.3)
    lathe(smooth_prof([(.82, 0), (.76, .5), (.62, 1.2), (.40, 1.85), (.30, 1.95)]), z, z=0); ball((0, -.18, .85), .58, r, (.86, 1.0, 1.42)); ball((0, -.34, .80), .50, M('#3b3656', .7), (.82, 1.0, 1.55))
    [cone((q*.45, .02, 1.98), .26, .02, .62, z, 4, (0, q*.55, 0), 0) for q in (-1, 1)]; [ball((q*.13, -.72, 1.58), .10, r, (1.3, .6, .9)) for q in (-1, 1)]; ball((0, -.78, 1.58), .06, gd)
    ball((0, -.12, 2.10), .50, hd, (1, .9, .95)); ball((0, .02, 2.26), .50, hr, (1.02, .92, .80)); [ball((q*.25, -.33, 2.42), .24, hr, (1.05, .6, .55), (0, q*.5, 0)) for q in (-1, 1)]; cone((0, -.50, 2.36), .10, .005, .20, hr, 12, (PI-.2, 0, 0), 0); [ball((q*.50, -.1, 2.08), .11, hd, (.6, .8, 1)) for q in (-1, 1)]
    [oog(q*.17, -.545, 2.10, .095, '#5a3a8a') for q in (-1, 1)]; [ball((q*.30, -.50, 1.95), .075, BLOS, (1, .4, .8)) for q in (-1, 1)]; boog(0, -.585, 1.92, .13, .09, M('#7a1f2a'), .02); [cone((q*.075, -.60, 1.855), .024, .002, .07, WHT, 10, (PI, 0, 0), 0) for q in (-1, 1)]
    for q in (-1, 1): tube([(q*.52, -.15, 1.35), (q*.72, -.42, 1.12), (q*.72, -.62, .98)], .13, z, [1.1, 1, .9]); ball((q*.72, -.66, .97), .12, hd)
    lantaarn_ = [cone((.72, -.72, .80), .13, .16, .28, M('#ffe28a', emit=2.2), 6), cone((.72, -.72, .98), .19, .03, .12, gd, 6), cone((.72, -.72, .64), .18, .18, .05, gd, 6)]
def uil(praat):
    def f():
        b, l = M('#a87545', .9, bump=.9, bscale=14, sheen=.4), M('#ecd2a4', .9, bump=.9, bscale=16, sheen=.4); d = M('#80552e', .9, bump=.9, bscale=14)
        ball((0, 0, .58), .64, b, (.95, .85, 1.10)); ball((0, -.26, .42), .44, l, (.88, .75, 1.02))
        [tube([(q*.30, -.05, 1.12), (q*.44, 0, 1.42)], .15, b, [1.1, .15]) for q in (-1, 1)]
        for q in (-1, 1): ball((q*.24, -.42, .93), .27, l, (1, .45, 1)); oog(q*.24, -.52, .93, .20, '#ff9d2a'); ball((q*.62, -.05, .50), .36, d, (.38, .85, 1.25), (0, q*-.18, 0)); [ball((q*.2+k*.08, -.45, -.04), .06, M('#ffb21a', .5), (.8, 1.4, .7)) for k in (-1, 0, 1)]
        o = cone((0, -.68, .77), .09, .005, .22, M('#ffb21a', .4, coat=.3), 16, (PI/1.25, 0, 0), 0)
        if praat: ball((0, -.62, .62), .07, M('#7a1f2a', .5), (1, .5, 1.1))
    return f
def maan(wakker):
    def f():
        m = M('#ffe48a', .8, bump=.35, bscale=3, emit=.42, sss=.2); ball((0, 0, 0), 1, m, (1, .6, 1), sub=5); [ball((x, -.60*math.sqrt(max(0, 1-x*x-z*z))+.02, z), r, M('#f0cf62', .8, emit=.3), (1, .22, 1)) for x, z, r in ((-.45, .52, .14), (.62, .30, .10), (.42, -.62, .12), (-.68, -.40, .08), (.05, .75, .07))]
        [ball((q*.56, -.47, -.20), .14, M('#ff9a8a', .8, emit=.25), (1, .3, .75)) for q in (-1, 1)]
        if wakker: [(ball((q*.32, -.56, .10), .13, INK, (.9, .4, 1.1)), ball((q*.32-.03, -.62, .15), .04, M('#ffffff', emit=2), sub=2)) for q in (-1, 1)]; o = poly([(.34*math.cos(a), .30*math.sin(a)) for a in [PI+k*PI/16 for k in range(17)]], M('#b5303a', .5), .06, bev=.02); o.location = (0, -.62, -.18); ball((0, -.64, -.38), .12, M('#ff8f9c', .4), (1.1, .4, .6))
        else:
            [boog(q*.32, -.60, .10, .14, .10, M('#5a4a1a'), .028) for q in (-1, 1)]; ball((0, -.62, -.30), .10, M('#7a4a1a', .6), (1, .4, .8))
            def muts_():
                b = M('#5b7bd5', .95, bump=.9, bscale=16, sheen=.5); w = M('#ffffff', .95, bump=1, bscale=16)
                ball((0, .02, .62), .84, b, (1, .72, .62)); tube([(.1, 0, 1.0), (.62, -.1, 1.15), (1.02, -.2, .92), (1.12, -.25, .55)], .36, b, [1.4, .95, .6, .2]); ball((1.13, -.25, .46), .17, w); tube([(.86*math.cos(a), .60*math.sin(a), .48) for a in [k*PI/14 for k in range(28)]], .13, w, cyclic=True); [star((x, -.60, z), .10, gd, .03) for x, z in ((-.35, .78), (.12, .88), (.45, .72))]
            group(muts_, (0, 0, .10), 1, 0).rotation_euler = (0, -.25, 0)
    return f
def ster(st):
    def f():
        g = M('#f2df9a' if st == 'sad' else '#ffd63a', .45, emit={'sad': .12, 'happy': .35, 'shine': .8}[st], sss=.3, coat=.3); o = star((0, 0, 0), .68, g, .20); ball((0, -.05, 0), .36, g, (1, .62, 1), sub=4)
        [ball((q*.25, -.245, -.10), .065, M('#ff9a8a', .8, emit=.2), (1, .3, .8)) for q in (-1, 1)]
        if st == 'sad': [boog(q*.13, -.285, .04, .06, .035, INK, .016) for q in (-1, 1)]; boog(0, -.285, -.19, .07, -.05, INK, .015); ball((-.16, -.31, -.08), .04, M('#7fd0ff', .05, coat=1, emit=.4), (.8, .6, 1.5))
        else: [(ball((q*.13, -.265, .03), .065, INK, (.9, .5, 1.1)), ball((q*.13-.02, -.305, .055), .021, M('#ffffff', emit=2), sub=2)) for q in (-1, 1)]; m = poly([(.11*math.cos(a), .12*math.sin(a)) for a in [PI+k*PI/12 for k in range(13)]], M('#b5303a', .5), .03, bev=.01); m.location = (0, -.285, -.10)
    return f
def elf():
    h, hr, j = M('#ffd9bf', .6, sss=.3), M('#ffcf45', .6, sheen=.3, emit=.1), M('#ff8fcf', .7, sheen=.5, emit=.1)
    lathe(smooth_prof([(.165, -.28), (.13, -.17), (.075, -.02), (.05, .02)]), j, z=0); ball((0, 0, .15), .145, h); ball((0, .03, .19), .155, hr, (1.02, .95, .92)); ball((0, .02, .37), .07, hr); [ball((q*.07, -.10, .25), .07, hr, (1, .5, .5), (0, q*.5, 0)) for q in (-1, 1)]
    [(ball((q*.055, -.128, .15), .024, INK, (.9, .5, 1.2)), ball((q*.055-.008, -.142, .16), .008, M('#ffffff', emit=2), sub=1), ball((q*.09, -.115, .11), .02, BLOS, (1, .4, .8)), tube([(q*.06, 0, -.03), (q*.15, -.06, -.06), (q*.21, -.10, .03 if q > 0 else -.12)], .025, h), ball((q*.06, -.04, -.32), .035, M('#d9529e'))) for q in (-1, 1)]; boog(0, -.142, .10, .035, .028, M('#c0392b'), .008)
    tube([(.21, -.10, .03), (.34, -.12, .22)], .012, WHT); star((0, 0, 0), .5, M('#ffd84a', .4, emit=.9), .12); o = [q for q in S.collection.objects][-1]; o.scale = (.2, .2, .2); o.location = (.36, -.12, .25)
def elfvleugel(): v = M('#dff4ff', .15, emit=.08, coat=.6); [ball((-.22, .06, z), r, v, (1.1, .12, .62), (0, a, 0)) for z, r, a in ((.15, .21, .5), (-.06, .15, -.35))]
def wolkje():
    m = M('#e9ecff', .95, sss=.35, emit=.06); random.seed(3)
    for k in range(34): t = rr(-1, 1); ball((t*1.55, rr(-.3, .3), rr(-.18, .05)+.62*(1-t*t)*random.random()), rr(.26, .52)*(1.12-.5*abs(t)), m)
def sneeuwhoop():
    s_ = M('#f6faff', .9, sss=.25, bump=.4, bscale=4)
    [ball((x, y, z), r, s_, (1.2, 1, .8)) for x, y, z, r in ((0, 0, .55, 1.25), (-1.15, 0, .15, .95), (1.2, 0, .3, 1.0), (-1.9, 0, 0, .5), (1.95, 0, .05, .5), (-.5, -.5, .1, .8), (.6, -.6, .2, .8), (.35, .1, .95, .8))]; box((0, -1.5, -1.23), (7, 5, 2), M('#f6faff', .9), .02).hide_render = True
def ijsblok():
    b = M('#e2f6ff', .04, coat=1, emit=.03); m = b.node_tree.nodes['Principled BSDF']; m.inputs['Transmission Weight'].default_value = .93; m.inputs['IOR'].default_value = 1.08
    group(ster('sad'), (0, .1, 0), .95); box((0, 0, .15), (2.6, 1.2, 2.1), b, .22); [tube([(x, -.62, z), (x+.38, -.62, z)], .035, M('#ffffff', emit=.8)) for x, z in ((-1.0, .95), (-1.04, .8))]; [ball((x, -.55, 1.18), .24, M('#f6faff', .9, sss=.2), (1.5, 1, .45)) for x in (-.9, -.45, 0, .5, .95)]
def vleugel(c1, c2, veren):
    def f():
        if veren:
            for k in range(9): a = .15+k*.16; L_ = 2.5-.16*k; m = M(c1 if k % 2 else c2, .9, bump=.8, bscale=10); o = ball((-.35-L_*.5*math.cos(a), .02*k, .75+L_*.5*math.sin(a)*(.75)-.3), 1, m, (L_*.52, .06, .22), (0, a*.8, 0))
            tube([(-.2, 0, .6), (-1.1, -.1, 1.35), (-2.1, -.1, 1.55)], .2, M(c1, .9, bump=.8, bscale=12), [1.2, 1.1, .4])
        else:
            o = poly([(0, 1.5), (-.9, 2.2), (-2.0, 2.15), (-3.0, 1.5), (-2.5, 1.45), (-2.35, .95), (-1.85, 1.2), (-1.5, .75), (-1.1, 1.05), (-.6, .65), (-.3, .9), (0, .6)][::-1], M(c1, .6, sheen=.6), .06, bev=.02)
            for q in ((-3.0, 1.5), (-2.35, .95), (-1.5, .75), (-.6, .65)): tube([(-.1, -.05, 1.45), (q[0]*.6, -.07, max(q[1]*.6+.85, 1.0)), (q[0], -.05, q[1])], .05, M(c2, .6), [1.2, 1, .4])
    return f
NACHT = {**{f'wolly-{k}': (wolf(k), (-1.05, 1.55, -.30, 2.75)) for k in ('sad', 'happy', 'howl')}, 'vleer-wakker': (vleermuis(True), (-.48, .48, -.2, .28)), 'vleer-slaap': (vleermuis(False), (-.48, .48, -.2, .28)), 'tandje': (tandje, (-1.0, 1.0, -.25, 2.8)),
 'uil': (uil(False), (-.85, .85, -.25, 1.55)), 'uil-praat': (uil(True), (-.85, .85, -.25, 1.55)), 'maan-slaap': (maan(False), (-1.3, 1.45, -1.1, 1.65)), 'maan-wakker': (maan(True), (-1.1, 1.1, -1.1, 1.1)), 'ster-sad': (ster('sad'), (-.82, .82, -.74, .86)), 'ster-happy': (ster('happy'), (-.82, .82, -.74, .86)), 'ster-shine': (ster('shine'), (-.82, .82, -.74, .86)),
 'elf': (elf, (-.28, .54, -.40, .48)), 'elfvleugel': (elfvleugel, (-.48, .04, -.24, .38)), 'wolk': (wolkje, (-2.1, 2.1, -.75, 1.05)), 'sneeuwhoop': (sneeuwhoop, (-2.6, 2.6, -.5, 2.0)), 'ijsblok': (ijsblok, (-1.5, 1.5, -1.05, 1.45)), 'vleugel-tandje': (vleugel('#2a2540', '#d42a78', False), (-3.1, .1, .45, 2.35)), 'vleugel-uil': (vleugel('#a87545', '#80552e', True), (-3.1, .2, -.1, 2.5))}
if game == 'los': LOS.update(NACHT); los(sys.argv[4].split(',') if len(sys.argv) > 4 else list(NACHT))
VELD = {k[5:]: v for k, v in list(globals().items()) if k.startswith('veld_')}
if game != 'los':
    VELD[game](); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'
    S.view_layers[0].use_pass_mist = True; ms = S.world.mist_settings; ms.start = m0; ms.depth = md; ms.falloff = 'LINEAR'
    S.use_nodes = True; nt = S.node_tree; nt.nodes.clear(); r = nt.nodes.new('CompositorNodeRLayers'); mx = nt.nodes.new('CompositorNodeMixRGB'); ml = nt.nodes.new('CompositorNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = fog; m2 = nt.nodes.new('CompositorNodeMath'); m2.operation = 'MULTIPLY'
    nt.links.new(r.outputs['Mist'], ml.inputs[0]); nt.links.new(ml.outputs[0], m2.inputs[0]); nt.links.new(r.outputs['Alpha'], m2.inputs[1]); nt.links.new(m2.outputs[0], mx.inputs[0]); nt.links.new(r.outputs['Image'], mx.inputs[1]); mx.inputs[2].default_value = lin(fogc); cp = nt.nodes.new('CompositorNodeComposite'); nt.links.new(mx.outputs[0], cp.inputs[0])
    S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
