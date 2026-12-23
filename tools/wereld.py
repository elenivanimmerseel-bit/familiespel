# Voorstel: de spelwereld als één eiland. Gebruik: python wereld.py uit.png samples breedte
import bpy, math, random, sys, os, numpy as np
from mathutils import Vector as V, noise, Matrix
import figuren as F, plaatjes as P
from figuren import mat, lin, ball, tube, lathe, smooth_prof, add, mix, ss
from plaatjes import M, box, cone, poly, star, rr, PI
random.seed(7); rng = np.random.default_rng(7)
out, smp, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
P.setup(('#8fd0ea', '#f1f7ea', '#d3e4ee'), smp, W, W*9//16, cam=(0, -28, 20), look=(0, 2.2, 4.3), lens=34, sun=4.2, suncol=(1, .87, .66), sunrot=(52, 0, -48), amb=.95)
# snelle bouwstenen: materialen en netten worden hergebruikt in plaats van telkens opnieuw gemaakt
import bmesh
_mc, _me, _raw = {}, {}, F.mat
def mat(name, col=None, *a, **k):
    key = (name if k.get('attr') else '', None if col is None else tuple(round(c, 4) for c in col), a, tuple(sorted(k.items())))
    if key not in _mc: _mc[key] = _raw(name, col, *a, **k)
    return _mc[key]
def M(h, rough=.55, **k):
    if len(h) == 4: h = '#'+''.join(c*2 for c in h[1:])
    return mat('m', lin(h), rough, **k)
def _obj(me, m, p, rot, sc=(1, 1, 1)):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = rot; o.scale = sc
    if F.ROOT: o.parent = F.ROOT
    return o
def ball(p, r, m, scale=(1, 1, 1), rot=(0, 0, 0), sub=3):
    key = ('b', sub, m.name if m else random.random())
    if key not in _me:
        me = bpy.data.meshes.new('b'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.materials.append(m); _me[key] = me
    return _obj(_me[key], m, p, rot, [r*x for x in scale])
def box(p, s, m, r=.08, rot=(0, 0, 0)):
    key = ('x', tuple(round(float(q), 3) for q in s), round(r, 3), m.name)
    if key not in _me:
        me = bpy.data.meshes.new('x'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co = V((v.co.x*s[0], v.co.y*s[1], v.co.z*s[2]))
        w = min(r, min(s)*.45); bmesh.ops.bevel(b, geom=b.edges[:], offset=w, segments=2 if w < .04 else 4, profile=.5, affect='EDGES'); b.to_mesh(me); b.free(); me.materials.append(m); _me[key] = me
        if w >= .04: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    return _obj(_me[key], m, p, rot)
def cone(p, r1, r2, h, m, n=48, rot=(0, 0, 0), bev=.06):
    me = bpy.data.meshes.new('k'); b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, .001), depth=h)
    if bev and r2 > .1:
        ed = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .7]; bmesh.ops.bevel(b, geom=ed, offset=min(bev, h*.4), segments=3, profile=.5, affect='EDGES')
    b.to_mesh(me); b.free(); me.materials.append(m)
    for f in me.polygons: f.use_smooth = len(f.vertices) < 8 and n > 9
    return _obj(me, m, p, rot)
for mod in (F, P): mod.ball = ball; mod.mat = mat
P.M = M; P.box = box; P.cone = cone
S = bpy.context.scene; S.cycles.max_bounces = 5

STOPS = [(-9.2, -4.6), (-12.2, 4.2), (-.6, 3.6), (10.2, -2.6), (10.0, 8.6), (-6.2, 12.0)]
PATH = [(1.0, -9.5), (-2.5, -7.4), (-6.2, -7.0), (-6.6, -4.2), (-8.0, -1.0), (-11.0, 1.2), (-10.2, 3.6), (-6.6, 3.0), (-4.0, .8), (-.6, 1.4), (2.6, .8), (5.4, -1.4), (8.2, -1.6), (9.2, .8), (7.0, 3.2), (6.6, 5.6), (8.6, 6.8), (6.2, 8.8), (2.0, 8.0), (-1.4, 9.0), (-4.2, 10.0)]
def spline(p, k=14):
    return [V(q+(0,)) for q in smooth_prof(p, k)]
PP = np.array([(q.x, q.y) for q in spline(PATH)])
RIV = np.array([(q.x, q.y) for q in spline([(-1.5, 12.0), (-3.4, 7.2), (-7.2, 6.0), (-6.4, 1.6), (-2.6, -1.4), (1.6, -2.8), (3.6, -6.0), (5.4, -9.5)])])
def dist(A, x, y): return float(np.sqrt(((A-(x, y))**2).sum(1).min()))
def G(x, y, cx, cy, sx, sy=None): return math.exp(-((x-cx)/sx)**2-((y-cy)/(sy or sx))**2)
PCE = {}
def H(x, y):
    n = noise.noise(V((x*.16, y*.16, 3)))*.9+noise.noise(V((x*.45, y*.45, 7)))*.28
    e = math.hypot(x/17.5, (y-2.5)/13.2)+.10*noise.noise(V((x*.2, y*.2, 1)))+.05*noise.noise(V((x*.7, y*.7, 2)))
    e += .55*G(x, y, 13.5, -6.0, 5.0, 4.2)
    h = 1.35+n*.8
    pk = G(x, y, -7.4, 15.2, 4.6, 3.6)
    h += 8.6*pk*(1+.28*noise.noise(V((x*.6, y*.6, 5))))+4.6*G(x, y, -12.8, 13.6, 3.2)*(1+.3*noise.noise(V((x*.7, y*.7, 9))))+3.2*G(x, y, -1.8, 16.4, 3.0)
    c = ss(4.6, 3.3, math.hypot(x-10.4, (y-10.4)*1.05)+.5*noise.noise(V((x*.8, y*.8, 4)))); h = h*(1-c)+(3.6+.1*n)*c
    for cx, cy, r, z in ((-12.4, 5.4, 3.4, 1.7), (-.4, 4.6, 3.6, 1.7)):
        k = ss(r*1.35, r*.8, math.hypot(x-cx, y-cy)); h = h*(1-k)+z*k
    d = dist(RIV, x, y); k = ss(1.25, .45, d); h = h*(1-k)+min(h, -.35)*k
    q = math.hypot((x+10.6)/2.9, (y+5.4)/1.9)+.12*noise.noise(V((x*.5, y*.5, 8))); k = ss(1.15, .85, q); h = h*(1-k)-.45*k
    land = ss(1.02, .90, e); return h*land-1.3*(1-land)

# ------------------------------------------------------------------ terrein
nx, ny = 460, 380; X0, X1, Y0, Y1 = -20, 20, -12.5, 20
vs, cols = [], []; HZ = np.zeros((ny+1, nx+1)); PD = np.zeros((ny+1, nx+1))
for j in range(ny+1):
    y = Y0+(Y1-Y0)*j/ny
    for i in range(nx+1):
        x = X0+(X1-X0)*i/nx; HZ[j, i] = H(x, y); PD[j, i] = dist(PP, x, y)
gy, gx = np.gradient(HZ, (Y1-Y0)/ny, (X1-X0)/nx); SL = np.hypot(gx, gy)
GR, GR2, SAND, ROCK, ROCK2, SNOW, PTH = [lin(h) for h in ('#4a7f2c', '#7da63c', '#f3dfa2', '#8d8578', '#6d6a68', '#f7fbff', '#ded3bd')]
GRASSM = np.zeros((ny+1, nx+1))
for j in range(ny+1):
    y = Y0+(Y1-Y0)*j/ny
    for i in range(nx+1):
        x = X0+(X1-X0)*i/nx; h = HZ[j, i]; n = noise.noise(V((x*1.3, y*1.3, 2))); n2 = noise.noise(V((x*5, y*5, 4)))
        g = mix(GR, GR2, ss(-.5, .5, n+.3*n2)); r = mix(ROCK2, ROCK, ss(-.4, .4, n2+n))
        st = ss(1.05, 1.7, SL[j, i]+.25*n2); sd = ss(.55, .22, h+.12*n)
        sn = ss(4.5, 5.6, h+.7*n)*ss(5.0, 2.8, SL[j, i]) if y > 9 and x < 2 else 0
        pt = ss(.62, .40, PD[j, i]+.12*n2)*(1 if h > .1 else 0)
        c = mix(g, r, st); c = mix(c, SAND, sd); c = mix(c, PTH, pt); c = mix(c, SNOW, sn); cols.append(c)
        GRASSM[j, i] = (1-st)*(1-sd)*(1-pt)*(1-sn)*(h > .3); vs.append((x, y, h))
fs = [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
def mesh(name, vs, fs, m, cols=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs)
    if cols is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(cols, dtype=np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); me.materials.append(m); return o
mesh('land', vs, fs, mat('land', rough=.95, attr=True, bump=.5, bscale=3.5), cols)
def hz(x, y): 
    i = min(nx, max(0, round((x-X0)/(X1-X0)*nx))); j = min(ny, max(0, round((y-Y0)/(Y1-Y0)*ny))); return HZ[j, i], GRASSM[j, i], PD[j, i], SL[j, i]
# water: turquoise bij de kust, dieper blauw verder weg
wv, wc, wf = [], [], []; N = 170
for j in range(N+1):
    for i in range(N+1):
        x = -75+150*(i/N); y = -24+150*(j/N)**1.5; e = math.hypot(x/17.5, (y-2.5)/13.2); wv.append((x, y, 0)); wc.append(mix(lin('#5fd0c4'), lin('#37a3bd'), ss(.95, 1.55, e)))
for j in range(N):
    for i in range(N): a = j*(N+1)+i; wf.append((a, a+1, a+N+2, a+N+1))
mesh('water', wv, wf, mat('water', rough=.12, attr=True, bump=.22, bscale=.9), wc)
fo = M('#ffffff', .8)
# schuimrand langs de kust
fv, ff = [], []
for j in range(0, ny, 1):
    for i in range(0, nx, 1):
        h = HZ[j, i]
        if -.10 < h < .02 and noise.noise(V((i*.12, j*.12, 1))) > -.15:
            x, y = X0+(X1-X0)*i/nx, Y0+(Y1-Y0)*j/ny; k = len(fv); s = .055; fv += [(x-s, y-s, .025), (x+s, y-s, .025), (x+s, y+s, .025), (x-s, y+s, .025)]; ff.append((k, k+1, k+2, k+3))
mesh('schuim', fv, ff, fo)

# ------------------------------------------------------------------ gras en bloemen, in één net
def blades(P0, L, w, c0, c1, name, lean=.5, dirs=None):
    n = len(P0); a = rng.uniform(0, 2*PI, n); sx, sy = np.cos(a)*w, np.sin(a)*w; up = np.tile([0, 0, 1.], (n, 1)) if dirs is None else dirs
    ln = rng.normal(0, lean, (n, 3)); ln[:, 2] *= .3; tip = P0+(up+ln)*L[:, None]; midp = P0+(up+ln*.35)*L[:, None]*.55; side = np.stack([sx, sy, 0*sx], 1)
    v = np.stack([P0-side, P0+side, midp+side*.75, midp-side*.75, tip], 1).reshape(-1, 3); k = np.arange(n)*5
    f = [t for q in k for t in ((q, q+1, q+2, q+3), (q+3, q+2, q+4))]
    c = np.stack([c0, c0, (c0+c1)/2, (c0+c1)/2, c1], 1).reshape(-1, 4); return mesh(name, v.tolist(), f, mat(name, rough=.75, attr=True), c)
pts, L, c0, c1 = [], [], [], []
while len(pts) < 150000:
    x, y = random.uniform(-18, 18), -11.5+27*random.random()**1.35; h, g, pd, sl = hz(x, y)
    if random.random() > g: continue
    n = noise.noise(V((x*1.3, y*1.3, 2))); pts.append((x, y, h-.02)); L.append(rr(.10, .24)*(1.35 if pd < 1.0 else 1)); t = min(1, max(0, n+.5+rr(-.2, .2))); c0.append(mix(lin('#3a7026'), lin('#5a8c30'), t)); c1.append(mix(lin('#7fae3c'), lin('#c2d468'), t))
blades(np.array(pts), np.array(L), .022, np.array(c0), np.array(c1), 'gras')
fv, ff, fc = [], [], []
for _ in range(260):
    x, y = rr(-17, 17), rr(-11, 11); h, g, pd, sl = hz(x, y)
    if g < .8: continue
    c = lin(random.choice(['#ff6fae', '#ffd63d', '#ffffff', '#b78bff', '#ff8a4d']))
    for _ in range(random.randint(10, 26)):
        a, b = x+random.gauss(0, .35), y+random.gauss(0, .3); q = hz(a, b)
        if q[1] < .6: continue
        z = q[0]+rr(.16, .27); r = rr(.045, .075); k = len(fv); fv.append((a, b, z)); fc.append(lin('#ffc21a'))
        for t in range(10): rad = r*(1.25 if t % 2 == 0 else .7); fv.append((a+rad*math.cos(t*PI/5), b+rad*math.sin(t*PI/5)*.8-.0, z+.035*math.sin(t*PI/5))); fc.append(c)
        ff += [(k, k+1+t, k+1+(t+1) % 10) for t in range(10)]
mesh('bloemen', fv, ff, mat('bloem', rough=.6, attr=True), fc, False)

# ------------------------------------------------------------------ bomen (enkele modellen, vaak herhaald)
def inst(protos, p, s, rot=None):
    for o in random.choice(protos) if isinstance(protos[0], list) else protos:
        q = bpy.data.objects.new('i', o.data); S.collection.objects.link(q); q.location = p; q.scale = (s, s, s*rr(.92, 1.1)); q.rotation_euler = (0, 0, rr(0, 6.28) if rot is None else rot)
def leafy(cd, cl, blobs, nleaf):
    v, f, c = [], [], []
    for _ in range(nleaf):
        bx, by, bz, br = random.choice(blobs); d = V((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); p = V((bx, by, bz))+d*br*rr(.82, 1.08)
        u = d.cross(V((rr(-1, 1), rr(-1, 1), rr(-1, 1)))).normalized(); w = (d.cross(u)+d*rr(-.5, .5)).normalized(); s = rr(.07, .13); k = len(v)
        v += [p-u*s, p-w*s*.55, p+u*s, p+w*s*.55]; f.append((k, k+1, k+2, k+3)); t = min(1, max(0, .5+.45*d.z+.12*(p.z-1.6)+rr(-.22, .22))); c += [mix(lin(cd), lin(cl), t)]*4
    o = mesh('blad', v, f, mat('blad', rough=.6, attr=True), c); o.location = (0, 0, -90)
    v2 = []
    inner = []
    for bx, by, bz, br in blobs:
        q = ball((0, 0, -90), 1, M(cd, .9), sub=2); q.data = q.data.copy()
        for vv in q.data.vertices: vv.co = vv.co*br*.70+V((bx, by, bz))
        inner.append(q)
    t = tube([(0, 0, -.2), (.05, 0, .6), (-.04, 0, 1.2), (0, 0, 1.7)], .15, M('#7a5233', .9, bump=.6, bscale=6), [1.7, 1, .85, .5]); t.location = (0, 0, -90); return [o, t]+inner
B1 = [(0, 0, 2.0, .75), (-.5, .1, 1.65, .55), (.52, -.05, 1.7, .55), (.05, -.42, 1.6, .5), (.1, .4, 1.75, .5), (-.2, 0, 2.45, .42)]
B2 = [(0, 0, 1.9, .6), (0, .05, 2.5, .48), (.32, 0, 1.6, .42), (-.34, -.1, 1.65, .42)]
LEAF = [leafy('#24602c', '#86b044', B1, 2600), leafy('#2f6e30', '#a3c050', B1, 2600), leafy('#1f5c3a', '#6da352', B2, 2000), leafy('#d9731f', '#ffcf5a', B2, 1900)]
def pinep(snow):
    v, f, c = [], [], []
    for k in range(1700):
        t = random.random()**.8; z = .45+2.5*t; r = (1-t)*.85+.04; a = rr(0, 2*PI); lv = (z*3.2) % 1; r *= .62+.45*(1-lv); d = V((math.cos(a), math.sin(a), 0)); p = d*r+V((0, 0, z)); s = rr(.12, .2); u = V((-d.y, d.x, 0))
        k = len(v); v += [p-u*s*.5, p+u*s*.5, p+d*s*1.2-V((0, 0, s*.8))]; f.append((k, k+1, k+2)); q = mix(lin('#1d6a45'), lin('#4fae62'), rr(0, 1)); q = mix(q, SNOW, .95 if snow and rr(0, 1) < .6 else 0); c += [q]*3
    o = mesh('den', v, f, mat('den', rough=.8, attr=True), c); o.location = (0, 0, -90); t = tube([(0, 0, -.2), (0, 0, 1.4), (0, 0, 2.7)], .11, M('#6b4630', .9), [1.3, .8, .2]); t.location = (0, 0, -90); i = cone((0, 0, -90), .5, .02, 2.3, M('#1d5a3c', .9)); 
    for vv in i.data.vertices: vv.co.z += 1.65
    return [o, t, i]
PINE, SPINE = [pinep(False)], [pinep(True)]
rock = []
for k in range(4):
    q = ball((0, 0, -90), 1, None, sub=4); cc = []
    for vv in q.data.vertices:
        d = vv.co.copy(); n = noise.noise(d*1.3+V((k*9, 0, 0)))*.45+noise.noise(d*3.2+V((k, 0, 0)))*.16; vv.co = V((d.x*1.2, d.y, d.z*.75))*(1+n); m_ = ss(.35, .75, d.z+noise.noise(d*4)*.35); cc.append(mix(mix(lin('#8c8880'), lin('#b3aca0'), ss(-.4, .4, noise.noise(d*5))), lin('#74b03a'), m_))
    at = q.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.array(cc, dtype=np.float32).ravel()); q.data.materials.clear(); q.data.materials.append(mat('rots', rough=.9, attr=True, bump=.4, bscale=4)); rock.append([q])
def clear(x, y, r=2.7): return all(math.hypot(x-a, y-b) > r for a, b in STOPS) and math.hypot(x-10.4, y-10.4) > 3.6 and math.hypot(x+10.6, (y+5.4)*1.4) > 3.2
n = 0; placed = []
for _ in range(9000):
    if n >= 235: break
    x, y = rr(-17, 17), rr(-10.5, 15); h, g, pd, sl = hz(x, y); dens = noise.noise(V((x*.28, y*.28, 11)))
    if g < .75 or pd < 1.15 or not clear(x, y) or hz(x, y+1.1)[2] < .8 or any(abs(x-a) < 1.5 and 0 < b-y < 3.6 for a, b in STOPS) or dens < -.22+(.2 if y < -4 else 0) or (y < -6.5 and abs(x) < 9): continue
    if any((x-a)**2+(y-b)**2 < .62 for a, b in placed): continue
    placed.append((x, y)); n += 1; cold = y > 9.5 and x < 0
    if cold: inst(SPINE if h > 2.2 else PINE, (x, y, h), rr(.55, .95))
    elif dens > .28 and y > 0: inst(PINE, (x, y, h), rr(.6, .95))
    else: inst(LEAF[:3] if random.random() < .93 else LEAF[3:], (x, y, h), rr(.55, .92))
for _ in range(400):
    x, y = rr(-18, 18), rr(-11.5, 16); h, g, pd, sl = hz(x, y)
    if h > -.4 and h < 7 and .45 < pd and (abs(h) < .35 or sl > .9 or random.random() < .10) and not (y > 11 and h > 4): inst(rock, (x, y, h), rr(.10, .34))
bush = [leafy('#2f8a2c', '#9bd64a', [(0, 0, .22, .30), (.25, 0, .16, .22), (-.24, .05, .16, .22)], 700)]
[o.data for o in bush[0]]; bush = [[bush[0][0]]+bush[0][2:]]
for _ in range(260):
    x, y = rr(-17, 17), rr(-11, 11); h, g, pd, sl = hz(x, y)
    if g > .8 and pd > .8 and clear(x, y, 1.9): inst(bush, (x, y, h), rr(.6, 1.2))

# ------------------------------------------------------------------ plekken
def group(fn, loc, s=1, rot=0):
    b4 = set(bpy.data.objects); fn(); e = bpy.data.objects.new('plek', None); S.collection.objects.link(e)
    for o in set(bpy.data.objects)-b4-{e}:
        if o.parent is None: o.parent = e
    e.location = loc; e.scale = (s, s, s); e.rotation_euler = (0, 0, rot); return e
def brick(c1, c2, mortar, sc, bump=.6):
    m = bpy.data.materials.new('steen'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexBrick'); g = nt.nodes.new('ShaderNodeTexCoord')
    # stenen lopen rond een toren en langs een muur
    sx = nt.nodes.new('ShaderNodeSeparateXYZ'); cx = nt.nodes.new('ShaderNodeCombineXYZ'); ad = nt.nodes.new('ShaderNodeMath'); nt.links.new(g.outputs['Object'], sx.inputs[0]); nt.links.new(sx.outputs[0], ad.inputs[0]); nt.links.new(sx.outputs[1], ad.inputs[1]); nt.links.new(ad.outputs[0], cx.inputs[0]); nt.links.new(sx.outputs[2], cx.inputs[1])
    nt.links.new(cx.outputs[0], t.inputs['Vector']); t.inputs['Color1'].default_value = lin(c1); t.inputs['Color2'].default_value = lin(c2); t.inputs['Mortar'].default_value = lin(mortar); t.inputs['Scale'].default_value = sc; t.inputs['Mortar Size'].default_value = .025
    nt.links.new(t.outputs[0], b.inputs['Base Color']); bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .04; bp.invert = True; nt.links.new(t.outputs[1], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .85; return m
def roofcone(p, r, h, c, rows=9):
    ms = [M(c, .55), mat('d', lin(c, .78), .55), mat('l', lin(c, 1.2), .55)]
    for k in range(rows):
        t = k/rows; rad = r*(1-t); z = p[2]+h*t; nn = max(6, int(2*PI*rad/.17))
        for i in range(nn):
            a = 2*PI*(i+.5*(k % 2))/nn; ball((p[0]+rad*math.cos(a), p[1]+rad*math.sin(a), z+.02), .13*(.5+.5*(1-t)+.15), random.choice(ms), (.75, .75, 1.15), (0, 0, a), 1)
    cone((p[0], p[1], p[2]+h/2), r*.97, .02, h, ms[1])
glow = M('#ffd976', emit=2.6); gd = M('#ffc93a', .25, coat=.5)
def castle():
    st = brick('#f3e3cf', '#e2cbb8', '#c0a596', 5.5); s2 = brick('#f9ecdc', '#ecd6c6', '#c9afa0', 5.5)
    box((0, 0, 1.0), (4.2, 2.6, 2.4), st, .05)
    for x in np.arange(-1.95, 2, .39): box((x, -1.25, 2.32), (.22, .2, .28), s2, .03)
    TW = [(-2.1, -1.2, 3.0, .58, '#4a7fd0'), (2.1, -1.2, 3.0, .58, '#4a7fd0'), (0, .3, 5.0, .80, '#d8488c'), (-1.1, .2, 3.9, .5, '#8a5cd0'), (1.15, .1, 4.3, .5, '#8a5cd0'), (-2.2, 1.1, 3.5, .5, '#d8488c'), (2.25, 1.1, 3.8, .5, '#4a7fd0'), (.62, -.55, 3.3, .3, '#4a7fd0')]
    for x, y, h, r, c in TW:
        cone((x, y, h/2), r*1.06, r*.95, h, s2, bev=0); cone((x, y, h-.02), r*1.2, r*1.2, .2, s2, bev=.03); roofcone((x, y, h+.08), r*1.32, r*3.0, c); ball((x, y, h+.1+r*3.0), .08, gd, sub=2)
        q = V((x, y, h+.1+r*3)); tube([q, q+V((0, 0, .5))], .02, gd); poly([(0, 0), (.55, .12), (0, .28)], M(random.choice(['#ffd23f', '#ff5a7a', '#ffffff'])), .02, bev=.01).location = q+V((0, 0, .22))
        for z in (h-.65, h-1.6):
            if z > 1.2: box((x, y-r*.98, z), (.17, .08, .36), glow, .07); box((x, y-r*.96, z-.24), (.3, .14, .06), s2, .02)
    box((0, -1.32, .55), (1.15, .2, 1.5), s2, .3); box((0, -1.42, .48), (.82, .12, 1.25), M('#7a4a28', .7, bump=.5), .28); [box((x, -1.49, .5), (.04, .03, 1.0), M('#3d2a20'), .01) for x in (-.25, 0, .25)]
    for x in (-1.1, 1.1): box((x, -1.34, 1.55), (.42, .04, 1.0), M('#c8327c', .8), .02); star((x, -1.38, 1.65), .15, gd, .03); box((x, -1.32, .75), (.24, .1, .45), glow, .1)
    [inst(bush, (x, -1.45, -.15), rr(.7, 1.1)) for x in (-1.7, -1.3, .9, 1.5, 1.9)] if False else None
    for _ in range(120): x = rr(-2.0, -1.0) if random.random() < .5 else rr(1.3, 2.1); ball((x, -1.32, rr(0, 1.9)*rr(.4, 1)), rr(.05, .11), M(random.choice(['#4f9a35', '#6cb93f', '#3b8433'])), sub=1)
def house(x, y, w, d, h, wall, roof, rot=0):
    def f():
        wh = M('#fff3df', .8); box((0, 0, h/2), (w, d, h), wall, .03); box((0, 0, .1), (w+.08, d+.08, .22), M('#9a9288', .9), .03)
        cs = [M(roof, .6), mat('r', lin(roof, .78), .6), mat('r', lin(roof, 1.18), .6)]; rh = w*.62
        g = poly([(-w/2, 0), (w/2, 0), (0, rh)], wall, d-.04, bev=.01); g.location = (0, 0, h)
        sl = math.atan2(rh, w/2); LL = math.hypot(rh, w/2)+.18
        for s in (-1, 1):
            for r_ in range(7):
                t = (r_+.5)/7; cxx = s*(w/2+.13)*(1-t); cz = h-.13+(rh+.16)*t
                for q in range(int(d/.17)+2): box((cxx, -d/2-.1+.17*q, cz), (LL/7*1.3, .16, .055), random.choice(cs), .02, (0, s*sl, 0))
        gl = M('#ffe39a', .2, emit=.7); dr = M(random.choice(['#3f7d58', '#a8433a', '#3d6796']), .5)
        box((-.18*w, -d/2-.02, .42), (.32, .06, .78), dr, .06); ball((-.18*w+.1, -d/2-.07, .42), .025, gd, sub=2)
        for px, pz in ((.24*w, .62), (-.22*w, h-.32), (.22*w, h-.32)):
            box((px, -d/2-.02, pz), (.36, .05, .38), wh, .03); box((px, -d/2-.045, pz), (.27, .04, .29), gl, .02); box((px, -d/2-.07, pz), (.03, .02, .3), wh, .005); box((px, -d/2-.08, pz-.24), (.4, .13, .09), M('#8a5a34'), .02)
            for k in range(5): ball((px-.16+.08*k, -d/2-.1, pz-.17), .05, M(random.choice(['#ff4f7d', '#ffffff', '#ffd23f', '#5aa53a'])), sub=1)
        box((w*.27, .1, h+rh*.72), (.2, .22, .55), M('#a5503a', .9), .02)
    return group(f, (x, y, 0), 1, rot)
def niel():
    b = brick('#b9573f', '#a34a35', '#dcc3ad', 8); b2 = brick('#c9694b', '#b85a40', '#e0c8b2', 8)
    box((.2, .9, 1.7), (1.15, 1.15, 3.6), b, .03); wh = M('#f6e8d2', .8); [box((.2, .9, z), (1.25, 1.25, .1), wh, .02) for z in (1.1, 2.3, 3.45)]
    roofcone((.2, .9, 3.5), .92, 2.0, '#4d5a78', 11); ball((.2, .9, 5.6), .09, gd); tube([(.2, .9, 5.6), (.2, .9, 6.1)], .025, gd); tube([(.05, .9, 5.92), (.35, .9, 5.92)], .025, gd)
    cone((.2, .29, 2.88), .36, .36, .08, wh, rot=(PI/2, 0, 0)); cone((.2, .25, 2.88), .29, .29, .06, M('#fffdf2', emit=.3), rot=(PI/2, 0, 0)); tube([(.2, .2, 3.08), (.2, .2, 2.88), (.34, .2, 2.88)], .02, M('#222'))
    box((.2, .3, 1.7), (.3, .06, .7), glow, .13); box((.2, .3, .45), (.5, .07, .95), M('#6b3f24'), .2)
    box((.2, 2.3, .9), (1.5, 2.2, 1.9), b2, .03); q = poly([(-.9, 0), (.9, 0), (0, .95)], M('#5a6684', .7), 2.3); q.location = (.2, 2.3, 1.85)
    house(-1.9, .1, 1.25, 1.2, 1.25, M('#ffe2a8', .85), '#d0553a', .12); house(-3.0, 1.2, 1.1, 1.1, 1.3, M('#f7efe2', .85), '#4f74a8', .3); house(2.0, .3, 1.3, 1.2, 1.3, b2, '#8c4a3a', -.1); house(3.05, 1.4, 1.1, 1.1, 1.2, M('#cfe6d4', .85), '#c9603c', -.3)
    lampen = [(-.9, -1.3), (1.3, -1.3)]
    for x, y in lampen: tube([(x, y, 0), (x, y, 1.0)], .03, M('#2b3a3a')); ball((x, y, 1.05), .1, glow, sub=2)
def mexico():
    for x, y, c, h, ro in ((-1.8, 1.2, '#ff8f5a', 1.2, .25), (-.3, 1.7, '#ffd04d', 1.45, 0), (1.3, 1.4, '#ff86b4', 1.2, -.15), (2.4, .4, '#58cfc6', 1.1, -.5)):
        def f(c=c, h=h):
            w = M(c, .9, bump=.35, bscale=5); box((0, 0, h/2), (1.3, 1.1, h), w, .08); box((0, 0, h+.03), (1.42, 1.22, .13), M('#fff0d8', .9), .04); box((0, -.56, .4), (.36, .06, .75), M('#8a4f2a', .7), .15); [box((s*.42, -.56, .72), (.26, .05, .3), M('#6fd0ea', .2), .04) for s in (-1, 1)]; [tube([(k*.22-.55, -.5, h-.18), (k*.22-.55, -.72, h-.2)], .035, M('#8a5a34')) for k in range(6)]
        group(f, (x, y, 0), 1, ro)
    g = M('#3fa552', .7)
    for x, y, s in ((-2.6, -.2, .5), (3.1, -.9, .42), (.6, 2.8, .5)):
        tube([(x, y, 0), (x, y, 1.0*s), (x, y, 2.6*s)], .34*s, g); ball((x, y, 2.6*s), .34*s, g); [tube([(x, y, (1+.3*q)*s), (x+q*.75*s, y, (1.0+.3*q)*s), (x+q*.75*s, y, (1.9+.3*q)*s)], .2*s, g) for q in (-1, 1)]; ball((x, y, 2.98*s), .17*s, M('#ff4f9a'))
    co = [M(h, .7) for h in P.PARTY]; tube([(-1.5, -.9, 0), (-1.5, -.9, 2.5)], .05, M('#8a5a34')); tube([(1.5, -.9, 0), (1.5, -.9, 2.5)], .05, M('#8a5a34')); P.bunting((-1.5, -.9, 2.45), (1.5, -.9, 2.45), .22, 12, co, .32); P.bunting((-1.5, -.9, 2.4), (-1.8, .7, 1.6), .1, 6, co, .28); P.bunting((1.5, -.9, 2.4), (2.4, 0, 1.5), .1, 6, co, .28)
    p = V((0, -.9, 1.35))
    for i in range(9):
        for j in range(16): a = 2*PI*j/16+i*.2; c = p+V((-.5+.125*i, .25*math.cos(a), .25*math.sin(a))); tube([c, c+V((.10, .06*math.cos(a), .06*math.sin(a)))], .05, co[i % 6], [1, .5])
    [tube([p+V((x, y, -.15)), p+V((x, y, -.55))], .08, co[k % 6]) for k, (x, y) in enumerate(((-.38, -.13), (-.38, .13), (.38, -.13), (.38, .13)))]
    tube([p+V((.45, 0, .1)), p+V((.72, 0, .45))], .16, co[4]); ball(p+V((.82, 0, .5)), .19, co[1], (1.4, .85, .85)); ball(p+V((1.05, 0, .46)), .13, co[0]); [tube([p+V((.72, s*.08, .6)), p+V((.68, s*.12, .9))], .06, co[3], [1, .3]) for s in (-1, 1)]; ball(p+V((.86, -.16, .56)), .045, M('#111')); tube([p+V((0, 0, .2)), p+V((0, 0, .95))], .02, M('#7a4a28'))
def vuur():
    rd = M('#e8343f', .4, coat=.4); wh = M('#fffaf0', .5)
    for k in range(6): cone((0, 0, .3+.55*k), .55-.05*k, .50-.05*k, .56, rd if k % 2 == 0 else wh, bev=0)
    cone((0, 0, 3.4), .42, .42, .08, M('#444')); cone((0, 0, 3.65), .2, .2, .42, M('#ffe58a', emit=5)); roofcone((0, 0, 3.85), .36, .5, '#c22a38', 5)
def steiger():
    w = M('#a8713f', .85, bump=.5, bscale=4)
    for k in range(16): box((0, -.26*k, .5), (1.0, .23, .08), w, .02)
    for k in range(5): [tube([(s*.45, -.95*k, -.8), (s*.45, -.95*k, .85)], .065, M('#7a4f2c', .9)) for s in (-1, 1)]
    for s in (-1,): tube([(s*.45, 0, .82), (s*.45, -2, .7), (s*.45, -3.8, .82)], .025, M('#e8d3a0'))
    box((.2, -3.4, .68), (.36, .3, .28), M('#c98d4b', .9)); ball((-.15, -2.9, .62), .13, M('#e8343f'))
def boot():
    b4 = set(bpy.data.objects); st = random.getstate(); g0, c0_ = P.ground, P.cloud; P.ground = lambda *a, **k: None; P.cloud = lambda *a, **k: None; P.zee(); P.ground, P.cloud = g0, c0_; random.setstate(st)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects)-b4:
        bb = [o.matrix_world @ V(c) for c in o.bound_box]; y = sum(v.y for v in bb)/8; wx_ = max(v.x for v in bb)-min(v.x for v in bb)
        if y > 1.6 or y < -1.5 or wx_ > 8 or min(v.x for v in bb) > 1.7: bpy.data.objects.remove(o)
def eendje(s):
    def f():
        ye = M('#ffcf2e', .4, sss=.2, coat=.2); ball((0, 0, .12), .5, ye, (1.25, .9, .72)); tube([(-.45, 0, .2), (-.75, 0, .5)], .2, ye, [1, .2]); ball((.38, 0, .68), .34, ye); ball((.72, 0, .64), .14, M('#ff8a1f'), (1.3, 1, .4)); ball((.52, -.28, .76), .065, M('#111', .1, coat=1)); ball((-.05, -.4, .2), .27, M('#f6b91a', .5), (1.2, .4, .7))
    return f
def zet(fn, x, y, s, rot=0, dz=0): return group(fn, (x, y, hz(x, y)[0]+dz), s, rot)
zet(castle, 10.4, 11.0, .98, -.12, -.05); zet(niel, -.6, 4.4, .92, 0, -.05); zet(mexico, -12.4, 5.4, .95, .15, -.05); group(vuur, (15.3, 1.6, max(.2, hz(15.3, 1.6)[0]-.1)), .95); group(steiger, (11.6, -2.6, 0), .95, .15); group(boot, (14.3, -6.2, .1), .52, .25)
for x, y, s, r in ((-10.2, -5.9, .85, .2), (-11.7, -5.3, .42, .4), (-12.3, -5.6, .36, .3), (-11.2, -6.2, .34, .1), (-9.2, -5.0, .4, 2.6)): group(eendje(s), (x, y, 0), s, r)
rt = M('#7a4a24', .9); gr = M('#4f9a38', .8)
for _ in range(46):
    a = rr(0, 2*PI); x, y = -10.6+3.0*math.cos(a), -5.4+1.95*math.sin(a); h = rr(.7, 1.25)
    if math.sin(a) < -.3 and random.random() < .6: continue
    tube([(x, y, -.2), (x+rr(-.08, .08), y, h)], .022, gr); ball((x, y, h), .055, rt, (1, 1, 2.6), sub=2)
for _ in range(14): x, y = -10.6+rr(-2.2, 2.2), -5.4+rr(-1.3, 1.3); cone((x, y, .03), .2, .2, .03, M('#4fa84a', .5), 20); ball((x+.04, y, .1), .07, M('#ffb3d6'), sub=2) if random.random() < .5 else None
# skihut, skiërsvlaggen en sneeuwman
house_e = group(lambda: house(0, 0, 1.3, 1.1, .95, M('#9a6236', .9, bump=.6, bscale=5), '#f2f7ff'), (-5.6, 11.4, hz(-5.6, 11.4)[0]-.1), 1.05, .2)
def sneeuw():
    s = M('#f8fcff', .7, sss=.2); ball((0, 0, .32), .38, s); ball((0, 0, .85), .27, s); cone((0, -.3, .86), .05, .01, .25, M('#ff7a1a'), rot=(PI/2, 0, 0)); [ball((k*.09, -.25, .94), .03, M('#111'), sub=2) for k in (-1, 1)]; tube([(.22*math.cos(a), .22*math.sin(a), .63) for a in [k*PI/6 for k in range(12)]], .06, M('#e8343f'), cyclic=True); cone((0, 0, 1.2), .15, .15, .25, M('#222')); cone((0, 0, 1.08), .26, .26, .03, M('#222'))
zet(sneeuw, -4.0, 10.9, .9)
# brug over de rivier
def brug():
    w = M('#b07a45', .85, bump=.5, bscale=4)
    for k in range(15): t = k/14*2-1; box((t*1.35, 0, .42*(1-t*t)+.05), (.17, 1.0, .08), w, .02, (0, t*.55, 0))
    for s in (-1, 1): tube([((k/10*2-1)*1.35, s*.48, .42*(1-(k/10*2-1)**2)+.45) for k in range(11)], .04, M('#8a5a34')); [tube([(t*1.35, s*.48, .42*(1-t*t)), (t*1.35, s*.48, .42*(1-t*t)+.5)], .04, M('#8a5a34')) for t in (-1, -.5, 0, .5, 1)]
dd = np.abs(PP[:, None]-RIV[None]).sum(2).min(1); used = []
for k in np.argsort(dd)[:60]:
    x, y = PP[k]
    if dd[k] < .35 and all(math.hypot(x-a, y-b) > 2.5 for a, b in used) and 0 < k < len(PP)-1: used.append((x, y)); t = PP[k+1]-PP[k-1]; group(brug, (x, y, .62), .95, math.atan2(t[1], t[0]))
# medaillons: de zes haltes
def halte(c):
    def f():
        s = M('#f1ede4', .8, bump=.6, bscale=3); cone((0, 0, .08), .78, .70, .30, s, 40, bev=.06); cone((0, 0, .27), .62, .56, .16, M('#f39a2a', .6, bump=.4, bscale=4), 40); o = star((0, 0, .37), .38, M('#fff8ea', .6), .08); o.rotation_euler = (0, 0, 0)
        for _ in range(9): a = rr(0, 6.28); ball((.72*math.cos(a), .72*math.sin(a), .1), rr(.07, .14), M('#6fae38', .95), (1, 1, .6), sub=2)
    return f
for (x, y), c in zip([(-6.6, -4.3), (-10.4, 3.0), (-.6, 1.4), (8.3, -1.5), (8.4, 6.8), (-3.6, 9.8)], ['#ffd23f', '#ff5fa2', '#ff5a4d', '#35b6f0', '#a06be8', '#7fd8ff']): group(halte(c), (x, y, hz(x, y)[0]), 1.15)
# bolle stapstenen met een oranje stip, tussen de haltes
for k in range(6, len(PP)-4, 6):
    x, y = PP[k]; h = hz(x, y)[0]
    if h < .3 or any(math.hypot(x-a, y-b) < 1.5 for a, b in [(-6.6, -4.3), (-10.4, 3.0), (-.6, 1.4), (8.3, -1.5), (8.4, 6.8), (-3.6, 9.8)]): continue
    q = cone((x, y, h+.06), rr(.28, .36), .26, .2, M('#f1ede4', .8, bump=.6, bscale=3), 7, (0, 0, rr(0, 6)), bev=.05); [ball((x+.3*math.cos(a), y+.3*math.sin(a), h+.03), rr(.06, .1), M('#5f9a35', .95), (1, 1, .6), sub=2) for a in (rr(0, 6), rr(0, 6))]
# wolken
def wolk(x, y, z, s):
    w = mat('wolk', (1, 1, 1, 1), 1, sss=.0, emit=.18)
    for _ in range(46): a = random.gauss(0, .9); r = max(.18, .62-.26*abs(a))*rr(.65, 1.1); ball((x+a*1.15*s, y+random.gauss(0, .28)*s, z+rr(-.1, .5)*s*(1-.3*abs(a))), r*s, w, sub=3)
for q in ((-19, 24, 9.5, 2.2), (-3, 34, 12.0, 2.4), (12, 32, 11.5, 2.6), (24, 28, 9.0, 2.6), (-30, 34, 8.0, 3.0), (-12.8, 12.2, 5.6, .8), (-3.6, 14.4, 6.6, .75), (15.5, 10.5, 4.4, .75), (5.6, 12.5, 4.6, .6)): wolk(*q)
for q in ((-15.5, 9.0, 2.6, .7), (4.0, 13.5, 2.4, .8), (-4.5, 6.6, 2.0, .38), (14.2, 7.2, 1.6, .55), (-16.6, -1.5, 1.2, .5)): wolk(*q)

# ------------------------------------------------------------------ helden vooraan
def haren(pts, rad, m, radii=None, cyclic=False, flat=None):
    # elke lok bestaat uit losse haren in plaats van een gladde sliert
    if m.name.split('.')[0] not in ('h0', 'h1', 'h2', 'h3') or cyclic: return tube(pts, rad, m, radii, cyclic)
    radii = radii or [1]*len(pts); tube(pts, rad*.72, m, radii)
    cu = bpy.data.curves.new('haar', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .024; cu.bevel_resolution = 1; cu.resolution_u = 4
    for _ in range(26):
        d = V((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()*rr(.7, 1.12); e = V((rr(-.12, .12), rr(-.12, .12), rr(-.10, .04))); sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1); L = len(pts)-1
        for i, p in enumerate(pts): sp.points[i].co = (*(V(p)+d*rad*radii[i]+e*(i/L)**2), 1); sp.points[i].radius = 1 if i < L else .25
        sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    return add(bpy.data.objects.new('haar', cu), m)
def wol(root):
    # pluizige wol op de trui
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for o in [o for o in root.children if o.data and o.data.materials and o.data.materials[0].name.split('.')[0] in ('shirt', 'rib')]:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); np_ = len(me.polygons); ar = np.empty(np_); me.polygons.foreach_get('area', ar); ce = np.empty(np_*3); me.polygons.foreach_get('center', ce); no = np.empty(np_*3); me.polygons.foreach_get('normal', no); ce, no = ce.reshape(-1, 3), no.reshape(-1, 3)
        k = rng.choice(np_, int(ar.sum()*420), p=ar/ar.sum()); P0 = ce[k]+rng.normal(0, 1, (len(k), 3))*np.sqrt(ar[k])[:, None]*.35; ev.to_mesh_clear()
        c = np.array(o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value); c0 = np.tile(c*[.75, .75, .75, 1], (len(k), 1)); c1 = np.clip(np.tile(c*[1.15, 1.15, 1.15, 1], (len(k), 1))+rng.uniform(0, .08, (len(k), 1)), 0, 1)
        q = blades(P0, rng.uniform(.10, .22, len(k)), .013, c0, c1, 'wol', .75, no[k]); q.matrix_local = o.matrix_local.copy(); q.parent = root
def held(cid, p, s, rot, extra, mood='happy'):
    F.tube = haren; F.build(cid, mood); F.tube = tube; r = F.ROOT; wol(r); extra(); r.location = p; r.scale = (s, s, s); r.rotation_euler = (math.radians(-24), 0, rot); F.ROOT = None
def kind1():
    st = M('#8a5a2c', .7, bump=.3); [tube([(s*1.2, -1.0, 3.95), (s*1.35, -1.75, 2.9), (s*1.5, -1.55, 1.2)], .22, st) for s in (-1, 1)]; ball((0, 1.9, 2.3), 1.7, M('#e8b13c', .8, bump=.3), (1.05, .7, 1.1))
    bl = M('#39424f', .3, coat=.6); [cone((s*.38, -2.15, 2.5), .33, .28, .7, bl, rot=(PI/2, 0, 0)) for s in (-1, 1)]; [ball((s*.38, -2.5, 2.5), .24, M('#7fd0ff', .05, coat=1), (1, .3, 1)) for s in (-1, 1)]; tube([(-.6, -1.75, 2.7), (-1.0, -1.1, 3.7), (0, .9, 4.2), (1.0, -1.1, 3.7), (.6, -1.75, 2.7)], .05, st)
    for o in list(S.collection.objects):
        if o.parent is None and o.type != 'EMPTY' and o.name not in keep: o.parent = F.ROOT
def kind2():
    c = M('#d93a4a', .8, sheen=.4); v, f = [], []
    for j in range(13):
        for i in range(21): t = i/20*2-1; z = 4.1-j*.42; w = 1.5+j*.19; v.append((t*w+j*.10, .75+.10*j+.35*(1-t*t)+.12*math.sin(t*9+j*.4)*j/12, z))
    f = [(j*21+i, j*21+i+1, j*21+i+22, j*21+i+21) for j in range(12) for i in range(20)]; o = mesh('cape', v, f, c); o.modifiers.new('s', 'SOLIDIFY').thickness = .1
    tube([(1.5*math.cos(a), 1.2*math.sin(a)-.1, 4.15+.2*math.sin(a)) for a in [k*PI/8 for k in range(16)]], .24, c, cyclic=True); star((0, -1.62, 3.55), .36, gd, .1)
    b = M('#6b4326', .6); tube([(3.12*math.cos(a), 2.95*math.sin(a), 8.0+.35*math.sin(a)*-1) for a in [k*PI/16 for k in range(32)]], .17, b, cyclic=True)
    for s in (-1, 1): q = V((s*.78, -2.78, 8.35)); ball(q, .66, gd, (1, .5, .92)); ball(q+V((0, -.16, 0)), .54, M('#7fdcff', .05, coat=1), (1, .5, .92))
    for o in list(S.collection.objects):
        if o.parent is None and o.type != 'EMPTY' and o.name not in keep: o.parent = F.ROOT
DZ = 7.28
# een rots vooraan, dicht bij de camera
def voor(x, z, r, y=-19.2):
    z += DZ; x *= .74
    o = bpy.data.objects.new('v', random.choice(rock)[0].data); S.collection.objects.link(o); o.location = (x, y, z); o.scale = (r*1.3, r*.8, r*.75); o.rotation_euler = (.2, 0, rr(0, 6))
for x, z, r in ((-3.4, 4.45, .8), (-1.6, 4.35, .95), (.2, 4.3, .95), (1.9, 4.3, 1.0), (3.5, 4.4, .75)): voor(x, z, r)
q = []; 
for _ in range(9000): x = rr(-2.7, 2.7); q.append((x, rr(-20.3, -19.3), DZ+4.72+.16*math.cos(x*.6)-.5*ss(2.0, 2.8, abs(x))+rr(-.3, .05)))
q = np.array(q); n = len(q); t = rng.uniform(0, 1, (n, 1)); a, b = np.array(lin('#3f8f26')), np.array(lin('#5fae33')); c, d = np.array(lin('#86cc3f')), np.array(lin('#cfee6c'))
blades(q, rng.uniform(.14, .36, n), .014, a+(b-a)*t, c+(d-c)*t, 'voorgras', .3)
for _ in range(34):
    x = rr(-2.5, 2.5); p = V((x, -20.35, DZ+4.72+rr(-.05, .28))); m = M(random.choice(['#ff6fae', '#ffd63d', '#ffffff', '#b78bff']), .5, sss=.2); [ball(p+V((.075*math.cos(k*1.257), 0, .075*math.sin(k*1.257))), .055, m, (1, .5, 1), sub=2) for k in range(5)]; ball(p+V((0, -.03, 0)), .04, gd, sub=2)
for x, z, k in ((-2.65, 4.75, .9), (-2.4, 4.65, .6), (2.45, 4.75, .95), (2.7, 4.6, .6), (-2.0, 4.7, .5)):
    p = V((x, -20.1, DZ+z)); tube([p, p+V((.02, 0, .45*k))], .09*k, M('#f6ead2', .8), [1.3, .9]); ball(p+V((.02, 0, .47*k)), .30*k, M('#e2622c', .45, coat=.3, sss=.2), (1, 1, .62)); [ball(p+V((.02+.24*k*math.sin(a), -.22*k*math.cos(a), .47*k+.09*k)), .045*k, M('#fff4e0'), sub=2) for a in (-.7, 0, .75)]
keep = {o.name for o in S.collection.objects}
held('kind1', (-.95, -19.6, DZ+4.9), .185, .22, kind1); keep = {o.name for o in S.collection.objects}
held('kind2', (.85, -19.7, DZ+4.85), .185, -.12, kind2, 'joy'); keep = {o.name for o in S.collection.objects}

# ------------------------------------------------------------------ nevel en gloed
S.view_layers[0].use_pass_mist = True; S.world.mist_settings.start = 24; S.world.mist_settings.depth = 60; S.world.mist_settings.falloff = 'LINEAR'
S.use_nodes = True; nt = S.node_tree; nt.nodes.clear(); r = nt.nodes.new('CompositorNodeRLayers'); mx = nt.nodes.new('CompositorNodeMixRGB'); ml = nt.nodes.new('CompositorNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = .62
nt.links.new(r.outputs['Mist'], ml.inputs[0]); nt.links.new(ml.outputs[0], mx.inputs[0]); nt.links.new(r.outputs['Image'], mx.inputs[1]); mx.inputs[2].default_value = lin('#e6f3ee'); co = nt.nodes.new('CompositorNodeComposite'); nt.links.new(mx.outputs[0], co.inputs[0])
import time; S.render.filepath = os.path.abspath(out); print('objecten', len(S.objects)); bpy.ops.render.render(write_still=True)
