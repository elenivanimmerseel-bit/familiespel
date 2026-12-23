# Maakt de 3D-figuurtjes van de familie met Blender (pip install bpy==4.5.18, Python 3.11).
# Gebruik: python figuren.py <uitvoermap> [figuurtjes, met komma's] [stemmingen] [samples]
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

# Uiterlijk volgens de beschrijving van Neni. Zelfde lijst als CHARACTERS in art.js.
C = {
 'kind1': dict(kind='kid', hair='#f7cf78', style='fringe', color='#ff7a1a', skin='#ffd2ae'),
 'kind2': dict(kind='kid', hair='#e2ae5c', style='shortkid', color='#2f8cff', skin='#ffcfa8'),
 'mama': dict(kind='woman', hair='#ecbf6c', style='midpart', color='#ff4fa0', skin='#ffd2b4'),
 'papa': dict(kind='man', hair='#2a1c15', style='sideswept', color='#21b35a', skin='#f6c69c', beard=1.0),
 'oma': dict(kind='woman', hair='#4a2817', style='bob', color='#9b4dde', skin='#ffd6bc', eyeliner=True),
 'opa': dict(kind='man', hair='#b4b4b6', style='short', color='#13b5a8', skin='#f5c6a2', beard=.5),
 'moeke': dict(kind='woman', kort=True, lijntjes=True, hair='#f1dca6', style='tucked', color='#e8323c', skin='#ffd3b8'),
 'vake': dict(kind='man', hair='#a2a2a4', style='tightcurls', color='#f2a20c', skin='#f4c29a', beard=.5, chubby=True),
 'bompa': dict(kind='man', old=True, hair='#dcdcde', style='short', color='#8a5a3c', skin='#f3c098', earring=True),
 'witse': dict(kind='man', hair='#d9a95c', style='buzz', color='#1e4fd6', skin='#ffcfa8', beard=.45, chubby=True, stache='#7a4a24'),
 'neni': dict(kind='woman', hair='#a3734a', style='bunpart', color='#00b8d9', skin='#ffd3b6'),
 'gast1': dict(kind='kid', girl=True, hair='#e0622a', style='pigtails', color='#c6d600', skin='#ffd9bd'),
 'gast2': dict(kind='kid', hair='#241a18', style='curly', color='#7a4dff', skin='#b97a50'),
}

def lin(h, f=1.0):
    r = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
    return tuple(min(1, (c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)*f) for c in r) + (1,)
def mix(a, b, t): return tuple(x+(y-x)*t for x, y in zip(a, b))
def ss(a, b, x):
    t = max(0, min(1, (x-a)/(b-a))); return t*t*(3-2*t)
def dirv(az, el):
    a, e = math.radians(az), math.radians(el)
    return Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))

def mat(name, col=None, rough=.5, sss=0, coat=0, sheen=0, bump=0, bscale=20, attr=False, emit=0, coatr=.1):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs
    if attr:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], I['Base Color'])
    else: I['Base Color'].default_value = col
    I['Roughness'].default_value = rough
    if sss:
        I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (1, .35, .2); I['Subsurface Scale'].default_value = .35
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = coatr
    I['Sheen Weight'].default_value = sheen
    if emit: I['Emission Color'].default_value = col; I['Emission Strength'].default_value = emit
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4
        g = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(g.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .1
        nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], I['Normal'])
    return m

ROOT = None
def add(o, m=None):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    o.parent = ROOT
    return o
def ball(p, r, m, scale=(1, 1, 1), rot=(0, 0, 0), sub=4):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new('b', me); o.location = p; o.scale = [r*s for s in scale]; o.rotation_euler = rot
    return add(o, m)
def tube(pts, rad, m, radii=None, cyclic=False, flat=None):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = rad; cu.bevel_resolution = 4; cu.resolution_u = 8; cu.use_fill_caps = True
    s = cu.splines.new('NURBS'); s.points.add(len(pts)-1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    s.use_endpoint_u = not cyclic; s.use_cyclic_u = cyclic; s.order_u = min(4, len(pts))
    return add(bpy.data.objects.new('c', cu), m)
def lathe(prof, m, sx=1, sy=1, n=96, z=0):
    vs, fs = [], []
    for r, zz in prof:
        for i in range(n):
            a = 2*math.pi*i/n; vs.append((r*sx*math.cos(a), r*sy*math.sin(a), zz+z))
    for j in range(len(prof)-1):
        for i in range(n):
            k = (i+1) % n; fs.append((j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs)
    for f in me.polygons: f.use_smooth = True
    return add(bpy.data.objects.new('l', me), m)
def smooth_prof(p, k=8):
    out = []
    for i in range(len(p)-1):
        p0, p1, p2, p3 = p[max(0, i-1)], p[i], p[i+1], p[min(len(p)-1, i+2)]
        for j in range(k):
            t = j/k
            out.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out+[p[-1]]

def build(cid, mood):
    global ROOT
    c = C[cid]; random.seed(cid)
    kid = c['kind'] == 'kid'; woman = c['kind'] == 'woman' or c.get('girl'); chub = c.get('chubby')
    ROOT = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(ROOT)
    skin, hairc = lin(c['skin']), lin(c['hair'])
    R = 3.05 if kid else 2.72
    H = Vector((0, 0, 6.75 if kid else 7.55))
    M_skin = mat('skin', skin, .48, sss=.25)
    M_head = mat('head', rough=.48, sss=.25, attr=True)
    M_shirt = mat('shirt', lin(c['color']), .8, sheen=.35, bump=.25, bscale=9)
    M_rib = mat('rib', lin(c['color'], .72), .8, sheen=.35)
    M_dark = mat('dark', (.02, .012, .01, 1), .3, coat=.5)
    M_hair = [mat('h%d' % i, tuple(min(1, x*f) for x in hairc[:3])+(1,), .42, coat=.25, coatr=.35, bump=.12, bscale=5) for i, f in enumerate((.72, .88, 1.0, 1.12))]
    wx = 1.0 + (.09 if chub else 0) + 0

    # ---------------------------------------------------------------- hoofd
    def shape(d):
        x, y, z = d
        w = wx*(1+.06*math.exp(-((z+.32)/.38)**2))
        zz = z*(.97 if kid else 1.05)
        return Vector((x*w, y*.95, zz))*R
    def beardmask(d):
        if not c.get('beard') or d.y > .45: return 0
        u, v = abs(d.x), d.z
        jaw = ss(0, .10, (-.30 + 1.0*max(0, u-.60)) - v)
        mouth = ss(.85, 1.15, math.hypot(u/.36, (v+.435)/.12)) if v < -.33 else ss(.1, .0, abs(v+.29)-.05)*1.0 if u < .3 else 1
        mo = ss(.075, .03, abs(v+.275+.10*u*u*3))*ss(.42, .32, u)
        side = ss(.45, .15, d.y)
        return max(jaw*(mouth if v < -.33 else ss(.3, .45, u)), mo)*side
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=7, radius=1)
    lay = bm.loops.layers.float_color.new('Col') if False else None
    cols = []
    blush = lin('#ff6a55')
    for v in bm.verts:
        d = v.co.normalized(); p = shape(d)
        bmk = beardmask(d)
        n = noise.noise(d*26)*.5+noise.noise(d*60)*.35
        thick = c.get('beard', 0)
        p += d*(bmk*((.17+.10*n) if thick == 1 else .03+.03*n))
        col = skin
        for s in (-1, 1):
            cc = Vector((s*.60, -.72, -.30)).normalized()
            col = mix(col, mix(skin, blush, .55), .62*math.exp(-((d-cc).length/.21)**2))
        if bmk > 0:
            hb = tuple(min(1, h*(1+.5*n)) for h in hairc[:3])+(1,)
            col = mix(col, hb, bmk*min(1, thick+.0))
        if c['style'] == 'buzz':
            k = ss(-6, 8, math.degrees(math.asin(d.z))-hairline(c, math.degrees(math.atan2(d.x, -d.y))))
            p += d*k*(.13+.05*n); col = mix(col, tuple(h*(1+.45*n) for h in hairc[:3])+(1,), k*.95)
        v.co = p+H; cols.append(col)
    me = bpy.data.meshes.new('head'); bm.to_mesh(me)
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, col in enumerate(cols): at.data[i].color = col
    for f in me.polygons: f.use_smooth = True
    add(bpy.data.objects.new('head', me), M_head)
    tree = BVHTree.FromBMesh(bm)
    def on(u, v, off=0):  # punt op het gezicht; u,v in delen van R
        hit = tree.ray_cast(Vector((u*R, -10, H.z+v*R)), Vector((0, 1, 0)))
        return hit[0]+hit[1]*off, hit[1]
    def S(az, el, off=0):
        d = dirv(az, el); return shape(d)+H+d*off
    def Sd(d, off=0):
        d = d.normalized(); return shape(d)+H+d*off

    # oren, neus
    for s in (-1, 1):
        ball(H+Vector((s*R*wx*1.02, .05, -.18*R)), .62, M_skin, (.5, .72, 1), (0, s*.18, s*-.35))
        ball(H+Vector((s*R*wx*1.09, -.22, -.18*R)), .34, mat('ear', lin(c['skin'], .72), .6, sss=.2), (.5, .6, 1), (0, s*.18, s*-.35))
    pn, _ = on(0, -.17); ball(pn+Vector((0, -.02, 0)), .36 if kid else .44, mat('nose', mix(skin, blush, .22), .42, sss=.3), (1.05, .8, .85))

    # ogen
    ex, ez = (.36, -.02) if kid else (.35, .03)
    er = .52 if kid else .43
    cam = Vector((.10, -1, .10)).normalized()
    for s in (-1, 1):
        p, nn = on(s*ex, ez)
        if mood == 'joy':
            pts = [on(s*ex+.155*math.cos(t), ez-.05+.17*math.sin(t), .03)[0] for t in [math.pi*k/8 for k in range(9)]]
            tube(pts, .125, M_dark, [.5, .9, 1, 1.1, 1.1, 1.1, 1, .9, .5])
        elif mood == 'dizzy':
            pts = []
            for k in range(26):
                a = k*.62; r = .03+.15*k/25
                pts.append(on(s*ex+r*math.cos(a)*s, ez+r*math.sin(a), .04)[0])
            tube(pts, .062, M_dark)
        else:
            m2 = bmesh.new(); bmesh.ops.create_icosphere(m2, subdivisions=6, radius=1)
            me = bpy.data.meshes.new('eye'); cc = []
            for v in m2.verts:
                q = Vector((v.co.x, v.co.y*.55, v.co.z*1.22)); a = math.hypot(v.co.x-cam.x*.35, (v.co.z-.02)*1.12) if v.co.y < 0 else 9
                iris = mix(lin('#3a2112'), lin('#a5642f'), ss(.25, -.55, v.co.z+.1))
                k = mix((.93, .94, .96, 1), (.03, .015, .01, 1), ss(.80, .74, a)); k = mix(k, iris, ss(.70, .62, a)); k = mix(k, (.004, .003, .003, 1), ss(.44, .38, a))
                cc.append(k); v.co = q*er
            m2.to_mesh(me); m2.free(); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            for i, k in enumerate(cc): at.data[i].color = k
            for f in me.polygons: f.use_smooth = True
            o = add(bpy.data.objects.new('eye', me), mat('eye', rough=.25, attr=True, coat=.35, coatr=.08)); o.location = p+Vector((0, .10, 0)); o.rotation_euler = (0, 0, s*.28)
            W = mat('hl', (1, 1, 1, 1), .2, emit=2.2)
            fy = p.y+.10-er*.55
            ball(Vector((p.x-.15*er/.5, fy-.0, p.z+.24*er/.5)), .125*er/.5, W, (1, .35, 1.1), sub=3)
            ball(Vector((p.x+.15*er/.5, fy+.03, p.z-.20*er/.5)), .06*er/.5, W, (1, .35, 1), sub=3)
            # wimperlijn / eyeliner
            lash = 1.0 if c.get('eyeliner') else .62 if woman else .42
            pts, rr = [], []
            for k in range(11):
                t = math.radians(12+156*k/10); x = math.cos(t)*er*1.03; z = math.sin(t)*er*1.24
                pts.append(Vector((p.x+x, p.y+.10-er*.30*math.sin(t)-.10-.02, p.z+z))); rr.append(.75+.5*math.sin(t))
            tube(pts, .085*lash+.02, M_dark, rr)
            if woman:
                for j, (dx, dz) in enumerate(((.34, .16), (.26, .30))):
                    b0 = pts[1+j] if s > 0 else pts[-2-j]
                    tube([b0, b0+Vector((s*dx*.5, -.03, dz*.45)), b0+Vector((s*dx, -.02, dz))], .06*lash+.025, M_dark, [1, .8, .15])
        # wenkbrauwen
        up = .06 if mood == 'joy' else 0
        brow = mat('brow', tuple(x*f for x,f in zip(hairc[:3],(.45,.36,.30)))+(1,), .6) if not c.get('old') and not c.get('lijntjes') else mat('brow', lin('#c9c9cc' if c.get('old') else '#c2ab84'), .6)
        bz = ez+(er*1.24/R)+.10+up
        pts = [on(s*(ex-.17+.38*t), bz+.055*math.sin(math.pi*min(1, t*1.05))-.03*t, .05)[0] for t in (0, .25, .5, .75, 1)]
        tube(pts, (.10 if woman or kid else .15), brow, [.7, 1.1, 1.1, .9, .3])

    # lachrimpeltjes bij de ogen en naast de mond
    if c.get('lijntjes'):
        M_lijn = mat('lijn', lin(c['skin'], .80), .6, sss=.2)
        for s in (-1, 1):
            for v0, v1 in ((-.01, .03), (-.08, -.10)): tube([on(s*(ex+.215), ez+v0, .015)[0], on(s*(ex+.26), ez+(v0+v1)/2, .02)[0], on(s*(ex+.31), ez+v1, .015)[0]], .030, M_lijn, [.5, 1, .3])
            tube([on(s*.33, -.31, .015)[0], on(s*.355, -.36, .02)[0], on(s*.35, -.42, .015)[0]], .034, M_lijn, [.4, 1, .3])
    # mond
    def patch(outline, m, off, grid=14):
        # outline(x in -1..1) -> (onder, boven); op het gezicht geprojecteerd
        vs, fs = [], []; N = 40
        for i in range(N+1):
            x = -1+2*i/N; u, lo, hi = outline(x)
            for j in range(grid+1): vs.append(on(u, lo+(hi-lo)*j/grid, off)[0])
        for i in range(N):
            for j in range(grid):
                a = i*(grid+1)+j; fs.append((a, a+grid+1, a+grid+2, a+1))
        me = bpy.data.meshes.new('p'); me.from_pydata(vs, [], fs)
        for f in me.polygons: f.use_smooth = True
        return add(bpy.data.objects.new('p', me), m)
    big = mood != 'happy'
    mw, md, mz = (.30, .30, -.37) if big else (.25, .155, -.40)
    top = lambda x: mz+.055*x*x
    bot = lambda x: mz+.055*x*x-md*math.sqrt(max(0, 1-x*x))**1.0
    M_in = mat('mond', lin('#7a1420'), .5); M_t = mat('tong', lin('#ff6f7d'), .35, sss=.3); M_w = mat('tand', (.95, .95, .93, 1), .2, coat=.6)
    patch(lambda x: (x*mw, bot(x), top(x)), M_in, .035)
    if big: patch(lambda x: (x*mw*.62, max(bot(x*.62), mz-md)*1.0+.012, bot(x*.62)+.10*math.sqrt(max(0, 1-x*x))+.012), M_t, .055)
    patch(lambda x: (x*mw*.86, top(x*.86)-(.075 if big else .058)*math.sqrt(max(0, 1-x**4)), top(x*.86)-.004), M_w, .06)
    lip = mat('lip', mix(skin, lin('#c23a45'), .75 if woman and not kid else .45), .4, sss=.2)
    pts = [on(mw*math.cos(t), (top(math.cos(t)) if math.sin(t) >= 0 else bot(math.cos(t))), .045)[0] for t in [2*math.pi*k/36 for k in range(36)]]
    tube(pts, .055, lip, cyclic=True)

    if c.get('stache'):
        M = [mat('st%d' % i, lin(c['stache'], f), .5, bump=.2, bscale=6) for i, f in enumerate((.8, 1, 1.25))]
        for s in (-1, 1):
            for k in range(6):
                o = k/5
                tube([on(s*.02, -.285-.03*o, .10)[0], on(s*.16, -.265-.05*o, .17)[0], on(s*.31, -.315-.05*o, .13)[0], on(s*(.42-.03*o), -.40-.03*o, .05)[0]], .13, M[k % 3], [.8, 1.15, .95, .25])
    if c.get('earring'):
        g = mat('goud', (.95, .62, .12, 1), .18); g.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
        q = H+Vector((R*wx*1.06, -.30, -.42*R)); tube([q+Vector((.05, .0, 0))+Vector((.26*math.cos(a), -.1, .26*math.sin(a))) for a in [2*math.pi*k/12 for k in range(12)]], .075, g, cyclic=True)

    # ----------------------------------------------------------------- haar
    def slerp(a, b, t):
        w = a.angle(b)
        return a if w < 1e-4 else (a*math.sin((1-t)*w)+b*math.sin(t*w))/math.sin(w)
    def lock(d0, d1, w, off0=.1, off1=.1, lift=.12, drop=None, flare=0, tip=.18, n=6, m=None, swirl=0):
        pts = []
        for i in range(n+1):
            t = i/n; d = slerp(d0, d1, t)
            if swirl: d = (d+Vector((swirl*math.sin(math.pi*t), 0, 0))).normalized()
            pts.append(Sd(d, off0+(off1-off0)*t+lift*math.sin(math.pi*t)))
        rad = [.55+.45*math.sin(math.pi*min(1, .2+.75*i/n)) for i in range(n+1)]
        if drop is not None:
            e = pts[-1]; L = e.z-drop
            for k in range(1, 5):
                t = k/4; pts.append(Vector((e.x*(1+flare*math.sin(math.pi*.5*t)), e.y, e.z-L*t))); rad.append(1-.10*t if k < 4 else tip*1.6)
        else: rad[-1] = tip
        tube(pts, w, m or random.choice(M_hair), rad)
    def cap(off=.10, extra=0):
        b2 = bmesh.new(); bmesh.ops.create_icosphere(b2, subdivisions=5, radius=1); kill = []
        for v in b2.verts:
            d = v.co.normalized(); el = math.degrees(math.asin(max(-1, min(1, d.z)))); az = math.degrees(math.atan2(d.x, -d.y))
            if el < hairline(c, az)+extra: kill.append(v)
            v.co = Sd(d, off)
        bmesh.ops.delete(b2, geom=kill, context='VERTS'); me = bpy.data.meshes.new('cap'); b2.to_mesh(me); b2.free()
        for f in me.polygons: f.use_smooth = True
        add(bpy.data.objects.new('cap', me), M_hair[1])
    st = c['style']; rr = random.uniform
    HL = lambda az, e=0: dirv(az, hairline(c, az)+e)
    if st in ('fringe', 'shortkid', 'short'):
        cap(); crown = dirv(170, 66)
        N = 54 if st == 'fringe' else 46
        for lay_ in range(3):
            for i in range(N):
                az = -180+360*(i+.5*lay_)/N+rr(-2, 2)
                e = {0: 0, 1: 9, 2: 22}[lay_]
                f = abs(az) < 60
                w = (.36 if st == 'fringe' else .33)*(1 if lay_ < 2 else .95)
                d1 = HL(az, e+rr(-3, 3))
                sw = 0
                if st == 'fringe' and f: sw = .10
                if st in ('shortkid', 'short') and f: sw = .22
                lock(crown+Vector((rr(-.06, .06), rr(-.06, .06), 0)), d1, w, .05, (.20 if st == 'fringe' else .12)+.03*lay_, .16+.05*lay_, swirl=sw)
        if st == 'shortkid':
            for k in range(5):
                a = -.5+k*.25; b = Sd(dirv(170, 72), .1)
                tube([b, b+Vector((.10+a*.6, -.15, .95)), b+Vector((.75+a*1.3, -.45, 1.45-.15*abs(k-2)))], .34, M_hair[1+k % 3], [1, .9, .15])
    elif st == 'sideswept':
        cap()
        for lay_ in range(2):
            for i in range(40):
                az = 50+260*i/39
                lock(dirv(-35, 72), HL(az, 10*lay_+rr(-2, 2)), .30, .05, .09, .10)
        for j in range(3):
            for i in range(15):  # kuif, van links naar rechts opzij gekamd
                t = i/14; a0 = -42+88*t
                base = Sd(HL(a0, 2+j*9), .05)
                h = (1.05-.28*j)*(.75+.35*math.sin(math.pi*t))
                tube([base, base+Vector((.10, -.38+.1*j, h*.55)), base+Vector((.75, -.10+.25*j, h*1.0)), base+Vector((1.55, .75+.2*j, h*.75-.45*t))], .33, random.choice(M_hair), [.8, 1.05, 1, .15])
    elif st == 'bob':
        cap(); crown = dirv(175, 74); dz = H.z-.72*R
        for lay_ in range(2):
            for i in range(44):
                az = -180+360*(i+.5*lay_)/44
                if abs(az) < 52: lock(crown, HL(az, 6*lay_+rr(-2, 2)), .34, .05, .26, .20, swirl=.12)
                else: lock(crown, dirv(az, -2), .37, .05, .34+.08*lay_, .16, drop=dz+rr(-.08, .08)+.12*lay_, flare=-.02, tip=.35)
    elif st in ('midpart', 'tucked'):
        cap(); dz = H.z-(1.62 if st == 'midpart' else .58 if c.get('kort') else .95)*R; px = .0 if st == 'midpart' else .16
        for s in (-1, 1):
            for lay_ in range(2):
                for i in range(22):
                    t = i/21; el = 50+t*95  # van voorhoofd over de kruin naar achter
                    d0 = dirv(0, el) if el <= 90 else dirv(180, 180-el); d0 = (d0+Vector((px+s*.03, 0, 0))).normalized()
                    if st == 'midpart':
                        az = s*(60+112*t); lock(d0, dirv(az, -6), .35, .06, .30+.10*lay_, .20, drop=dz+rr(-.15, .1)+.1*lay_, flare=.05, tip=.3)
                    else:
                        az = s*(101+72*t); lock(d0, dirv(az, -4), .34, .06, .16+.08*lay_, .20, drop=dz+rr(-.1, .1), flare=.10, tip=.3)
        if c.get('kort'):  # kort kapsel met een zachte, opzij gekamde froufrou en wat volume bovenaan
            for lay_ in range(2):
                for i in range(15):
                    t = i/14; lock(dirv(26, 66+10*lay_), HL(-64+78*t, -13+9*lay_+rr(-2, 2)), .33, .12, .20, .26+.08*lay_, swirl=-.10)
                for i in range(7): t = i/6; lock(dirv(26, 66+10*lay_), HL(28+40*t, -8+8*lay_+rr(-2, 2)), .31, .12, .18, .20+.08*lay_)
    elif st == 'bunpart':
        cap(); top_ = dirv(180, 78)
        for lay_ in range(2):
            for i in range(84):
                az = -180+360*i/84+rr(-1, 1); s = 1 if az > 0 else -1
                lock(HL(az, -1+5*lay_), top_, .21, .04, .25, .13+.05*lay_, tip=.7)
        if not c.get('zonderknot'):
            b = Sd(top_, .72)
            ball(b, 1.12, M_hair[1])
            for k in range(16):
                a = k*math.pi/8; ax = Vector((math.cos(a), math.sin(a), .35)).normalized(); u = ax.cross(Vector((0, 0, 1))).normalized(); w = ax.cross(u)
                tube([b+(u*math.cos(q)+w*math.sin(q))*1.10+ax*.22*math.sin(q*2) for q in [2*math.pi*j/10 for j in range(10)]], .24, random.choice(M_hair), cyclic=True)
            tube([Sd(top_, .22)+Vector((.72*math.cos(q), .72*math.sin(q), .05)) for q in [2*math.pi*j/12 for j in range(12)]], .14, mat('elastiek', lin(c['color']), .6), cyclic=True)
    elif st == 'pigtails':
        cap()
        for s in (-1, 1):
            for lay_ in range(2):
                for i in range(20):
                    t = i/19; el = 46+t*110; d0 = dirv(0, el) if el <= 90 else dirv(180, 180-el); d0 = (d0+Vector((s*.03, 0, 0))).normalized()
                    lock(d0, dirv(s*98, 14), .33, .06, .16, .16+.05*lay_, tip=.7)
            q = Sd(dirv(s*98, 14), .30)
            tube([q+Vector((.12*s, .34*math.cos(a), .34*math.sin(a))) for a in [2*math.pi*j/10 for j in range(10)]], .17, mat('strik', lin('#ff4fa0'), .4, coat=.4), cyclic=True)
            for k in range(16):
                a = 2*math.pi*k/16; o = Vector((s*.25*math.cos(a), .55*math.sin(a), .25*math.cos(a)))
                tube([q, q+Vector((s*.75, 0, .25))+o, q+Vector((s*1.15, 0, -1.0))+o*1.1, q+Vector((s*.85, 0, -2.25-.15*math.cos(3*a)))+o*.3], .30, random.choice(M_hair), [.7, 1.1, 1.1, .2])
        for i in range(12):
            az = -44+88*i/11; lock(dirv(0, 74), HL(az, -14+rr(-2, 2)), .30, .10, .18, .18, swirl=.08)
    elif st in ('curly', 'tightcurls'):
        cap(.05); big_ = st == 'curly'; n = 190 if big_ else 330; g = math.pi*(3-math.sqrt(5))
        for i in range(n):
            z = 1-2*(i+.5)/n; a = i*g; r = math.sqrt(1-z*z); d = Vector((r*math.cos(a), r*math.sin(a), z))
            el = math.degrees(math.asin(z)); az = math.degrees(math.atan2(d.x, -d.y))
            if el < hairline(c, az)+2: continue
            q = Sd(d, (.42 if big_ else .16)+rr(-.06, .10)); rad = (.40 if big_ else .235)*rr(.88, 1.12)
            # krulletje: een klein spiraaltje
            u = d.cross(Vector((rr(-1, 1), rr(-1, 1), rr(-1, 1)))).normalized(); w = d.cross(u)
            tube([q+(u*math.cos(k*1.05)+w*math.sin(k*1.05))*rad*(1-.055*k)+d*rad*.12*k for k in range(11)], rad*.52, random.choice(M_hair), [.6]+[1]*9+[.5])
            ball(q, rad*.8, M_hair[0], sub=2)

    # ----------------------------------------------------------------- lijf
    top_z = H.z-R*.86
    bw = (2.35 if kid else 2.75)+(.42 if chub else 0)
    if woman and not kid: bw -= .15
    prof = smooth_prof([(bw*.90, 0), (bw*1.0, .35), (bw*1.03, 1.2), (bw*(.98 if chub else .93), top_z*.50), (bw*.80, top_z*.78), (bw*.52, top_z*.97), (1.0, top_z+.25)])
    lathe(prof, M_shirt, 1, .74)
    lathe([(bw*.98, 0.0), (bw*1.03, .10), (bw*1.055, .30), (bw*1.055, .50), (bw*1.02, .62)], M_rib, 1, .76)
    ball(Vector((0, 0, top_z+.25)), 1.12, M_skin, (1, .9, .9))
    tube([Vector((1.28*math.cos(a), 1.05*math.sin(a)-.10, top_z-.02+.16*math.sin(a))) for a in [2*math.pi*j/16 for j in range(16)]], .26, M_rib, cyclic=True)
    sx, sz = bw*.72, top_z*.80
    for s in (-1, 1):
        if mood == 'joy':
            yy = -1.0 if c['style'] == 'midpart' else -.4
            P = [(sx*.7, 0, sz-.25), (sx+1.1, yy*.4, sz-.05), (sx+2.05, yy, sz+1.2), (sx+2.45, yy*1.3, sz+2.75)]
        elif mood == 'dizzy':
            P = [(sx*.7, 0, sz-.1), (sx+.7, -.1, sz-.4), (sx+1.5, -.3, sz-.35), (sx+2.0, -.4, sz+.1)]
        else:
            P = [(sx*.7, 0, sz), (sx+.55, -.1, sz-.45), (sx+.85, -.35, sz-1.5), (sx+.55, -.85, sz-2.35 if not kid else sz-2.1)]
        P = [Vector((s*x, y, z)) for x, y, z in P]
        ar = .62 if kid else .70
        tube([P[0], P[1], P[2], P[2].lerp(P[3], .75)], ar, M_shirt, [1.1, 1.05, .95, .9])
        dd = (P[3]-P[2]).normalized(); e = P[3]
        tube([e-dd*.42, e-dd*.05], ar*.98, M_rib)
        hnd = e+dd*.45; ball(hnd, .60 if kid else .66, M_skin, (.95, .85, 1.0))
        th = Vector((-s*.45, -.12, .28 if mood == 'joy' else -.05)); ball(hnd+th, .26, M_skin, (1, 1, 1.25), (0, -s*.5, 0), 3)

def hairline(c, az):
    """laagste hoogte (graden) waar nog haar zit, rond het hoofd"""
    F, S_, B = {'fringe': (26, -12, -34), 'shortkid': (42, 0, -30), 'short': (46, 4, -30), 'buzz': (48, 8, -28), 'sideswept': (48, 6, -28),
                'bob': (24, -20, -40), 'midpart': (54, -10, -40), 'tucked': (50, 6, -40), 'bunpart': (50, 8, -28), 'pigtails': (44, 0, -34),
                'curly': (38, 4, -12), 'tightcurls': (44, 6, -30)}[c['style']]
    a = abs((az+180) % 360-180)
    if a < 80: return F+(S_-F)*ss(38, 80, a)
    return S_+(B-S_)*ss(98, 135, a)

def scene(samples, px=3.4):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; cy = s.cycles; cy.samples = samples; cy.use_denoising = True; cy.use_adaptive_sampling = True
    cy.max_bounces = 6; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.resolution_x = round(130*px); s.render.resolution_y = round(145*px); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .88, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .52
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = 14.5; cam = bpy.data.objects.new('cam', cd); s.collection.objects.link(cam); s.camera = cam
    # kader: x -15..115, y -20..125 (in vakje van 100 x 120)
    ctr = Vector((0, 0, 6.75)); t = math.radians(5); cam.location = ctr+Vector((0, -40*math.cos(t), 40*math.sin(t))); cam.rotation_euler = (math.radians(90)-t, 0, 0)
    def area(loc, e, size, col):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); s.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 6))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-9, -13, 17), 1950, 7, (1, .93, .82)); area((10, -14, 6), 800, 10, (.92, .94, 1)); area((-2, -15, 1), 330, 8, (1, .92, .85)); area((8, 11, 14), 2600, 5, (1, .90, .78)); area((-11, 9, 9), 1300, 5, (.75, .86, 1))

if __name__ == '__main__':
    out = sys.argv[1]; ids = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'alle' else list(C)
    moods = sys.argv[3].split(',') if len(sys.argv) > 3 else ['happy', 'joy', 'dizzy']; smp = int(sys.argv[4]) if len(sys.argv) > 4 else 64; px = float(sys.argv[5]) if len(sys.argv) > 5 else 3.4
    os.makedirs(out, exist_ok=True)
    for i in ids:
        for m in moods:
            if os.path.exists(f'{out}/{i}-{m}.png'): continue  # al klaar; gooi het bestand weg om opnieuw te maken
            scene(smp, px); build(i, 'happy' if m == 'rug' else m); ROOT.rotation_euler = (0, 0, math.radians(180 if m == 'rug' else 9))
            bpy.context.scene.render.filepath = os.path.abspath(f'{out}/{i}-{m}.png'); bpy.ops.render.render(write_still=True)
