# De vijf bewoners van het kasteel: modest, firmin, firmin-huilt, zulma, pitou en gite. Doorzichtige achtergrond, recht van voren.
# Gebruik: python bewoners.py los <map> samples schaal [namen]
import sys, os
_schaal = float(sys.argv[4]); _namen = sys.argv[5].split(',') if len(sys.argv) > 5 else None; sys.argv = sys.argv[:4]
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprook.py')).read().split("if game == 'los': LOS.update")[0]
exec(compile(_s, 'sprook', 'exec'))

# ---------------------------------------------------------------- bouwstenen
def keten(a, b, r0, r1, sc=(1, 1, 1)):
    a, b = V(a), V(b); n = max(2, int((b-a).length/(min(r0, r1)*.35))+1); return [(a.lerp(b, k/(n-1)), r0+(r1-r0)*k/(n-1), sc, (0, 0, 0)) for k in range(n)]
def klei(delen, m, vox=.035, glad=8):
    """bollen die tot een geheel vergroeien, zoals geboetseerd"""
    from mathutils import Matrix, Euler
    b = bmesh.new()
    for d in delen:
        p, r, sc, rot = (*d, (1, 1, 1), (0, 0, 0))[:4] if len(d) == 2 else (*d, (0, 0, 0))[:4]
        bmesh.ops.create_icosphere(b, subdivisions=3, radius=1, matrix=Matrix.LocRotScale(V(p), Euler(rot), V([r*q for q in sc])))
    me = bpy.data.meshes.new('klei'); b.to_mesh(me); b.free(); me.materials.append(m); o = bpy.data.objects.new('klei', me); S.collection.objects.link(o)
    q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = vox; q.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = glad
    bpy.context.view_layer.update(); nm = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = nm; return o
def opp(o, n):
    """n willekeurige punten met hun richting op een oppervlak"""
    me = o.data; k = len(me.polygons); ar = np.empty(k); me.polygons.foreach_get('area', ar); ce = np.empty(k*3); me.polygons.foreach_get('center', ce); no = np.empty(k*3); me.polygons.foreach_get('normal', no); ce, no = ce.reshape(-1, 3), no.reshape(-1, 3)
    i = rng.choice(k, n, p=ar/ar.sum()); return ce[i]+rng.normal(0, 1, (n, 3))*np.sqrt(ar[i])[:, None]*.3, no[i], ar.sum()
def vacht(o, dicht, L, w, kleur, kam=(0, .1, -1), op=.45, ok=None, lok=2.2, tip=1.35):
    """losse haren, in lokken gekamd. kleur(p) geeft de kleur aan de wortel"""
    A = opp(o, 10)[2]; P0, N, _ = opp(o, int(A*dicht))
    if ok is not None: h = np.array([ok(p, q) for p, q in zip(P0, N)]); P0, N = P0[h], N[h]
    n = len(P0); K = np.array([kam(p) for p in P0]) if callable(kam) else np.tile(np.array(kam, float), (n, 1)); K = K-(K*N).sum(1)[:, None]*N; K /= np.linalg.norm(K, axis=1)[:, None]+1e-6
    lk = np.array([tuple(noise.noise_vector(V(p)*lok*2.2)) for p in P0]); d = K+N*op+lk*.55; d /= np.linalg.norm(d, axis=1)[:, None]
    ln = np.array([L(p) for p in P0]) if callable(L) else np.full(n, L); ln = ln*rng.uniform(.6, 1.15, n)
    c = np.array([kleur(p) for p in P0])*np.r_[1, 1, 1, 1]; f = rng.uniform(.8, 1.15, n)[:, None]; c0 = c.copy(); c0[:, :3] *= .55*f; c1 = c.copy(); c1[:, :3] = np.clip(c[:, :3]*tip*f, 0, 1)
    return blades(P0-N*.01, ln, w, c0, c1, 'vacht', .10, d)
def veren(o, afst, L, W, kleur, kam=(0, 0, -1), ok=None, op=.10, tip='#efe0c2', rand=.25):
    """dakpansgewijs geschikte veren"""
    P0, N, A = opp(o, 9000); keuze = []; cel = {}
    for i, p in enumerate(P0):
        if ok is not None and not ok(p, N[i]): continue
        s = afst(p) if callable(afst) else afst; k = tuple((p/.12).astype(int)); buur = [q for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) for q in cel.get((k[0]+a, k[1]+b, k[2]+c), ())]
        if all(((P0[q]-p)**2).sum() > s*s for q in buur): keuze.append(i); cel.setdefault(k, []).append(i)
    vs, fs, cs = [], [], []; T = lin(tip)
    for i in keuze:
        p, n = P0[i], N[i]; g = np.array(kam(p) if callable(kam) else kam, float)+rng.normal(0, .10, 3); g = g-(g@n)*n; g /= np.linalg.norm(g)+1e-6; s = np.cross(n, g); l_ = (L(p) if callable(L) else L)*rng.uniform(.85, 1.12); w_ = (W(p) if callable(W) else W); c = np.array(kleur(p))*np.r_[np.full(3, rng.uniform(.82, 1.15)), 1]
        b = len(vs)
        for j in range(7):
            t = j/6; ww = w_*(math.sin(PI*min(1, .22+t*.60))**.8)*(1 if j < 6 else .30); m = p+g*l_*t+n*(.012+op*l_*t*(1.5-t))
            for q in (-1, 0, 1): vs.append(tuple(m+s*q*ww-n*abs(q)*ww*.35)); e = min(1, max(0, (t-(1-rand))/rand*1.3)) if rand else 0; e = max(e, .0); cc = np.array(mix(c, T, e*.8)); cc[:3] *= (.60 if q == 0 else 1)*(.55+.45*t); cs.append(tuple(np.clip(cc, 0, 1)))
        fs += [(b+j*3+q, b+j*3+q+1, b+j*3+q+4, b+j*3+q+3) for j in range(6) for q in (0, 1)]
    return mesh('veren', vs, fs, mat('veren', rough=.7, attr=True, sheen=.3), cs)
def stof(prof, m, voering=None, gat=0, plooi=9, diep=.06, sx=1, sy=1, dik=.03, zoom_=None, mid=-PI/2, n=200, fase=0):
    """doek rond het lichaam: prof = [(straal, z)] van onder naar boven, gat = halve opening vooraan"""
    pr = smooth_prof(prof, 10); vs, fs = [], []; z0, z1 = pr[0][1], pr[-1][1]
    for r, z in pr:
        t = (z1-z)/(z1-z0)
        for i in range(n):
            a = mid+gat+(2*PI-2*gat)*i/(n-1 if gat else n); g = 1+diep*t*(math.cos(plooi*a+fase)+.45*math.cos(plooi*2.3*a+1+z)); zz = z+(zoom_(a, t) if zoom_ else 0); vs.append((r*g*sx*math.cos(a), r*g*sy*math.sin(a), zz))
    for j in range(len(pr)-1):
        for i in range(n if not gat else n-1): k = (i+1) % n; fs.append((j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i))
    o = mesh('stof', vs, fs, m); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = dik; q.offset = -1
    if voering: o.data.materials.append(voering); q.material_offset = 1; q.material_offset_rim = 0
    return o
def lid(p, r, m, dicht, scheef=0, onder=False):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=r); bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1 if not onder else 1), clear_outer=True)
    me = bpy.data.meshes.new('lid'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.materials.append(m); o = bpy.data.objects.new('lid', me); S.collection.objects.link(o); o.location = p; o.rotation_euler = (dicht if not onder else -dicht, scheef, 0); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = r*.12; q.offset = 1; return o
def kijk(p, r, iris, vel, boven=0, onder=.5, scheef=0, wit='#ece3cf', spleet=False, blik=(0, 0), ir=.66, gloed=.12):
    """oog met oogleden. boven = hoe ver het bovenste lid zakt (0 = half open, negatief = wijder open)"""
    p = V(p); q = V((blik[0]*r, -math.sqrt(max(.1, 1-blik[0]**2-blik[1]**2))*r, blik[1]*r)); n = q.normalized(); rt = (n.to_track_quat('-Y', 'Z')).to_euler()
    vol = ir > .85; ball(p, r, M(iris if vol else wit, .12, coat=1, emit=gloed*.7 if vol else 0), sub=4)
    if not vol: ball(p+n*r*(1.05-ir*.34), r*ir, M(iris, .15, coat=1, emit=gloed), (1, .34, 1), rt, sub=4)
    ball(p+n*r*(.97 if vol else 1.02), r*ir*(.50 if not vol else .46), M('#0b070c', .1, coat=1), (.45 if spleet else 1, .22, 1.3 if spleet else 1), rt, sub=4); ball(p+n*r*(1.05 if vol else 1.11)+V((-r*.24, 0, r*.24)), r*.12, M('#ffffff', emit=3), sub=2)
    lid(p, r*1.10, vel, boven-.42, scheef); None if onder is None else lid(p, r*1.08, vel, onder-.88, -scheef*.4, True)
def hand(p, m, kant=1, r=.05, L=.2, richt=(0, -.3, -1), sp=.35, klauw=None):
    p = V(p); d = V(richt).normalized(); s = V((1, 0, 0)); s = (s-s.dot(d)*d).normalized(); n = d.cross(s); D = keten(p-d*r, p+d*r*1.2, r*1.35, r*1.5)
    for k in range(4):
        a = (k-1.5)*sp*.5; q = p+d*r*1.2+s*(k-1.5)*r*.95; e = (d*math.cos(a)+s*math.sin(a)); l_ = L*(.86, 1, .95, .72)[k if kant > 0 else 3-k]; m1 = q+e*l_*.55; tip = m1+(e*.8+n*kant*.0+V((0, -.35, -.25))).normalized()*l_*.5; D += keten(q, m1, r*.62, r*.52)+keten(m1, tip, r*.52, r*.34)
        if klauw: tube([tip, tip+(tip-m1).normalized()*r*1.1+V((0, 0, -.01))], r*.36, klauw, [1, .1])
    D += keten(p, p+(s*-kant*.9+d*.6).normalized()*L*.55, r*.75, r*.42); return klei(D, m, r*.30, 3)
def draad(pts, r, m, taps=True): return tube(pts, r, m, [1]+[.95]*(len(pts)-2)+[.15] if taps else None)
def koord(pts, r, m, slag=10, n=60):
    """gedraaid koord of vlecht"""
    pts = [V(p) for p in pts]; c = [pts[min(len(pts)-1, int(t*(len(pts)-1)))].lerp(pts[min(len(pts)-1, int(t*(len(pts)-1))+1)], (t*(len(pts)-1)) % 1) for t in [k/n for k in range(n+1)]]
    for q in range(3): tube([(p.x+math.cos(k/n*slag*2*PI/2+q*2*PI/3)*r*.62, p.y+math.sin(k/n*slag*PI+q*2*PI/3)*r*.62, p.z) for k, p in enumerate(c)], r*.68, m)
def spiraal(p, r, m, d=.01, n=2): tube([(p[0]+r*(k/24/n)*math.cos(k*PI/12), p[1], p[2]+r*(k/24/n)*math.sin(k*PI/12)) for k in range(24*n+1)], d, m)

from mathutils import Vector
# lief gezicht voor de mensachtige figuren: hetzelfde soort hoofd als de familie (figuren.py), met eigen haar en ogen
_f = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'figuren.py')).read(); _f = _f[_f.index('def build(cid, mood):'):_f.index('def hairline(')]
_f = _f[:_f.index('    # ----------------------------------------------------------------- lijf')].replace('def build(', 'def build_kop(').replace("mix(lin('#3a2112'), lin('#a5642f')", "mix(lin(c.get('iris', ('#3a2112', '#a5642f'))[0]), lin(c.get('iris', ('#3a2112', '#a5642f'))[1])"); exec(compile(_f, 'kop', 'exec'), F.__dict__)
F.C.update(firminj=dict(kind='kid', hair='#5d6079', style='shortkid', color='#4d5a3c', skin='#f3c3a0', iris=('#5a3208', '#e0952a')), gite=dict(kind='woman', hair='#c9622a', style='tucked', color='#4e6638', skin='#f6cdae', iris=('#1d4a2c', '#58b06a')))
def lief(cid, s, z, mood='happy'):
    """zet het hoofd met de middelpunt op (0, 0, z)"""
    st = random.getstate(); F.tube = haren; F.build_kop(cid, mood); F.tube = tube; e = F.ROOT; F.ROOT = None; random.setstate(st); h = 6.75 if F.C[cid]['kind'] == 'kid' else 7.55; e.scale = (s, s, s); e.location = (0, 0, z-h*s); return e
GOUD, ZILV = M('#b98a3a', .32, coat=.4), M('#9aa0b5', .25, coat=.6)
for _m in (GOUD, ZILV): _m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .85

# ---------------------------------------------------------------- Modest, de graaf
def modest():
    huid, huidk = M('#cfc6d6', .5, sss=.25, bump=.04, bscale=9), M('#9d8aa8', .55, sss=.2); zwart, pruim = M('#1f1b2c', .75, sheen=.5, bump=.12, bscale=60), M('#6d1f3c', .55, sheen=.8, bump=.08, bscale=40)
    vest = M('#4a2746', .5, sheen=.6, bump=.25, bscale=26); jas = M('#2c2a42', .8, sheen=.4, bump=.12, bscale=60); hr = M('#17131f', .35, coat=.5); lin_ = M('#e6dfd2', .8, bump=.1, bscale=30)
    # cape met pruimen voering, mantel eronder
    stof([(1.02, .02), (.90, .5), (.74, 1.3), (.60, 2.1), (.52, 2.7), (.34, 3.10)], zwart, pruim, gat=.62, plooi=11, diep=.085, sy=.78, zoom_=lambda a, t: .10*t*abs(math.sin(a*5.5))*(t > .97))
    stof([(.50, .62), (.44, 1.2), (.375, 1.95), (.385, 2.4), (.40, 2.8), (.30, 3.08)], jas, pruim, gat=.40, plooi=7, diep=.05, sy=.80)
    klei(keten((0, -.03, 1.7), (0, -.05, 2.3), .29, .29, (1, .8, 1))+keten((0, -.05, 2.3), (0, -.04, 2.85), .29, .33, (1, .8, 1)), vest)
    [ball((0, -.315-.012*k, 2.02+k*.17), .026, GOUD, (1, .5, 1)) for k in range(5)]
    for q in (-1, 1): klei(keten((q*.17, 0, 1.75), (q*.19, 0, .12), .165, .105), M('#242234', .8, sheen=.3)); klei(keten((q*.20, .02, .09), (q*.24, -.42, .07), .115, .055, (1, 1, .8)), M('#120f18', .18, coat=1)); ball((q*.215, -.17, .155), .05, GOUD, (1.2, .8, .6)); poly([(q*.03, 3.02), (q*.36, 2.86), (q*.30, 2.55), (q*.22, 2.60), (q*.24, 2.45), (q*.06, 2.10)][::q], jas, .02, -.30, .015)
    tube([(.05, -.33, 2.19), (.16, -.36, 2.08), (.27, -.34, 2.17)], .009, GOUD)
    # hoge kraag
    n, vs, fs = 80, [], []
    for j in range(13):
        t = j/12
        for i in range(n): a = -PI/2+.72+(2*PI-1.44)*i/(n-1); u = abs(2*i/(n-1)-1); r = .25+.40*t**1.2; vs.append((r*math.cos(a)*1.05, r*math.sin(a)*.80+.05, 3.0+t*(.62+.42*u**5-.10*(1-u))))
    fs = [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(12) for i in range(n-1)]; o = mesh('kraag', vs, fs, zwart); o.data.materials.append(pruim); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = .03; q.offset = -1; q.material_offset = 1; q.material_offset_rim = 0
    # jabot en broche
    for k in range(3):
        zt, w, h_ = 2.99-k*.13, .085+.030*k, .24; n = 40; vs = [((.45+.55*b/8)*w*u, -.355-.018*(2-k)-.030*math.cos(u*13+k)*(b/8)-.05*(1-u*u), zt-h_*b/8*(1-.18*u*u)-.012*math.cos(u*13+k)) for b in range(9) for u in [a/(n-1)*2-1 for a in range(n)]]
        o = mesh('jabot', vs, [(b*n+a, b*n+a+1, (b+1)*n+a+1, (b+1)*n+a) for b in range(8) for a in range(n-1)], lin_); d = o.modifiers.new('d', 'SOLIDIFY'); d.thickness = .012
    ball((0, -.42, 3.02), .068, GOUD, (1, .5, 1.2)); ball((0, -.445, 3.02), .048, M('#7c3bd0', .08, coat=1, emit=.35), (1, .6, 1.2))
    def kop():
        klei([((0, .04, .30), .345, (.92, 1, 1.02)), ((0, -.02, .10), .30, (.92, 1, 1))]+keten((0, -.06, .06), (0, -.19, -.31), .235, .085)+[((q*.185, -.165, .055), .085, (1, .9, .8)) for q in (-1, 1)]+[((q*.13, -.265, .245), .085, (1.3, .6, .5)) for q in (-1, 1)]+keten((0, -.29, .20), (0, -.425, .005), .045, .056)+[((q*.045, -.36, .0), .036) for q in (-1, 1)]+keten((0, .04, .0), (0, .04, -.45), .13, .13), huid, .018, 7)
        for q in (-1, 1): kijk((q*.128, -.262, .150), .064, '#a8482f', huidk, .10 if q < 0 else .28, .30, -q*.18, blik=(.22, -.05), gloed=.25); draad([(q*.045, -.36, .235), (q*.13, -.375, .295), (q*.26, -.27, .285)], .023, hr); o = klei(keten((q*.31, .02, .10), (q*.40, .08, .34), .075, .012, (.5, 1, 1)), huid, .012, 3)
        tube([(-.10, -.315, -.115), (-.03, -.335, -.125), (.06, -.33, -.115), (.13, -.285, -.075)], .013, M('#6a2338', .5), [.4, 1, 1, .3]); [cone((x, -.338, -.145), .014, .002, .05, WHT, 10, (PI, 0, 0), 0) for x in (-.055, .055)]; draad([(.13, -.285, -.07), (.165, -.255, -.03)], .007, huidk)
        # strak naar achter gekamd haar met een punt en een zilveren lok
        klei([((0, .10, .36), .355, (.94, 1, 1.0)), ((0, .20, .12), .30, (1, .8, 1.2))], hr, .02, 4)
        for k in range(41):
            u = (k-20)/20; x = u*.315; z = .44-.075*abs(math.sin(u*PI*1.0))*0-.19*max(0, abs(u)-.55)/.45*1.5+.055*math.sin(min(1, abs(u)/.5)*PI) - .10*max(0, 1-abs(u)/.17); y = -.297+.28*u*u; m = M('#b9b6c6', .35, coat=.4) if 9 <= k <= 11 else hr
            tube([(x, y, z), (x*.98, y+.05, z+.09), (x*1.02, y+.20, .69-.12*u*u), (x*1.0, .35, .55), (x*.9, .42, .2)], .023, m, [.08, 1, 1.1, 1, .8])
    group(kop, (0, -.05, 3.42), 1.06).rotation_euler = (.03, -.05, .10)
    # armen: een hand op de cape, de andere met een kandelaar
    klei(keten((-.42, 0, 2.86), (-.70, -.20, 2.28), .155, .12)+keten((-.70, -.20, 2.28), (-.42, -.52, 2.22), .12, .085), jas, .03, 4); klei(keten((-.45, -.50, 2.22), (-.38, -.56, 2.215), .075, .10), lin_, .02, 3); hand((-.31, -.60, 2.23), huid, 1, .040, .21, (.9, -.15, .25), .5)
    klei(keten((.42, 0, 2.86), (.74, -.10, 2.22), .155, .12)+keten((.74, -.10, 2.22), (.88, -.48, 2.42), .12, .085), jas, .03, 4); klei(keten((.87, -.46, 2.41), (.89, -.53, 2.47), .075, .10), lin_, .02, 3)
    x, y, z = .92, -.62, 2.58; klei(keten((x-.01, y+.03, z-.03), (x, y+.02, z+.04), .055, .06)+[d for k in range(4) for d in keten((x-.055, y-.02, z-.06+k*.04), (x+.055, y-.05, z-.055+k*.04), .023, .019)]+keten((x+.03, y, z), (x+.05, y-.03, z+.12), .026, .018), huid, .011, 3)
    lathe(smooth_prof([(.0, -.21), (.11, -.20), (.115, -.17), (.03, -.13), (.022, 0), (.03, .10), (.10, .16), (.125, .19), (.12, .205), (.04, .20)]), GOUD, z=z); [setattr(o, 'location', (x, y, 0)) for o in [S.collection.objects[-1]]]
    cone((x, y, z+.33), .040, .036, .26, M('#efe3c6', .5, sss=.5, emit=.25), 24); draad([(x+.036, y-.01, z+.45), (x+.044, y-.015, z+.38), (x+.042, y-.012, z+.33)], .012, M('#efe3c6', .5, sss=.5, emit=.2)); o = ball((x, y, z+.56), .042, M('#ffb347', emit=9), (1, 1, 2.0)); ball((x, y-.01, z+.535), .024, M('#fff1c0', emit=16), (1, 1, 1.7)); lamp((x-.05, y-.15, z+.62), 10, WARM, .08)

# ---------------------------------------------------------------- Firmin, de wolf
def firmin(huilt):
    def f():
        def kl(p):
            n = noise.noise(V(p)*1.7); c = mix(lin('#505268'), lin('#777a91'), ss(-.4, .5, n)); b = ss(.42, .12, abs(p[0]))*ss(0, -.35, p[1])*ss(1.0, 1.5, p[2]); return mix(c, lin('#b7ab9e'), b*.9)
        basis = M('#3c3d50', .95); klauw = M('#1d1a20', .3, coat=.5); neus = M('#14101a', .25, coat=1, bump=.2, bscale=40); broek, hesje = M('#3a3550', .9, sheen=.4, bump=.25, bscale=45), M('#4d5a3c', .9, sheen=.5, bump=.3, bscale=38)
        lijf = klei(keten((0, .05, 1.55), (0, -.02, 2.45), .46, .62, (1.05, .85, 1))+[((q*.55, .03, 2.68), .38) for q in (-1, 1)]+keten((0, .02, 2.6), (0, -.18, 3.0), .48, .38), basis, .05); vacht(lijf, 5200, lambda p: .17+.12*ss(2.4, 2.9, p[2]), .011, kl, lambda p: (p[0]*.6, -.1, -1), .5)
        for q in (-1, 1):
            H = (q*1.12, -.34, 1.20) if not huilt else (q*1.10, -.30, 1.32); E_ = (q*1.08, .06, 1.98)
            arm = klei(keten((q*.72, .02, 2.68), E_, .31, .20)+keten(E_, H, .20, .155), basis, .045); vacht(arm, 5600, .19, .011, kl, lambda p: (q*.35, -.15, -1), .42)
            h = hand((H[0], H[1]-.05, H[2]-.10), basis, q, .085, .34, (q*-.06, -.30, -1), .55, klauw); vacht(h, 4200, .07, .008, kl, (0, -.2, -1), .3)
            klei(keten((q*.25, .02, 1.42), (q*.42, -.20, .92), .34, .25), broek, .04, 6)  # broekspijp
            been = klei(keten((q*.42, -.16, .95), (q*.45, .14, .42), .19, .12)+keten((q*.45, .14, .42), (q*.46, .02, .14), .12, .13)+keten((q*.46, .0, .13), (q*.49, -.40, .10), .15, .15)+keten((q*.40, -.42, .09), (q*.38, -.54, .08), .085, .07)+keten((q*.50, -.45, .09), (q*.50, -.60, .08), .085, .07)+keten((q*.60, -.40, .09), (q*.62, -.52, .08), .085, .07), basis, .032, 5); vacht(been, 5600, .11, .010, kl, (0, -.1, -1), .35, lambda p, n: p[2] > .04)
            [tube([(q*x, y, .07), (q*(x+.005), y-.12, .035)], .032, klauw, [1, .1]) for x, y in ((.38, -.60), (.50, -.66), (.62, -.58))]
            for k in range(13): a = k*2*PI/13; r = .262; l_ = rr(.10, .24); c = V((q*.43, -.215, .93)); p = c+V((r*math.cos(a), r*math.sin(a)*.95, 0)); o = cone(p-V((0, 0, l_/2-.03)), .078, .008, l_, broek, 4, (PI, 0, a), 0); o.scale = (1, .35, 1); o.rotation_euler = (PI, 0, -a+PI/2)
        klei([((0, .02, 1.42), .47, (1.02, .85, .62))], broek, .04, 5); tube([(.49*math.cos(a), .02+.42*math.sin(a), 1.60) for a in [k*PI/12 for k in range(24)]], .045, M('#3d2417', .6, coat=.2), cyclic=True); ball((0, -.425, 1.60), .085, GOUD, (1.1, .4, .9)); ball((0, -.45, 1.60), .05, broek, (1.1, .3, .9))
        for x, z, a in ((.40, 1.08, .3),): box((x, -.44, z), (.17, .03, .17), M('#7a4a3a', .9, sheen=.4, bump=.3, bscale=40), .01, (.35, a, .1)); [tube([(x+d-.02, -.47, z+e), (x+d+.03, -.475, z+e+.03)], .007, M('#d8c49a')) for d, e in ((-.09, 0), (.06, .08), (.05, -.08), (-.02, .09))]
        stof([(.60, 1.55), (.63, 1.85), (.72, 2.25), (.74, 2.55), (.60, 2.82)], hesje, M('#2a2f22', .9), gat=.55, plooi=5, diep=.03, sy=.90, dik=.04, zoom_=lambda a, t: (t > .985)*.09*math.sin(a*9))
        [ball((.41, -.60+.02*k, 1.78+k*.24), .042, M('#8a6a3a', .4, coat=.4), (1, .5, 1)) for k in range(3)]
        st = keten((.35, .30, 1.45), (.85, .45, 1.05), .13, .17)+keten((.85, .45, 1.05), (1.30, .45, 1.10), .17, .16)+keten((1.30, .45, 1.10), (1.55, .42, 1.45), .15, .05); s_ = klei(st, basis, .04); vacht(s_, 5200, .24, .012, kl, lambda p: (1, 0, .6*(p[0]-.8)), .45)
        def kop():
            nek = [((0, .05, 0), .37, (1, 1, .95))]; snuit = keten((0, -.22, -.10), (0, -.66, -.17), .215, .135, (1, 1, .85)); wang = [((q*.22, -.06, -.12), .20, (1, 1, 1)) for q in (-1, 1)]; br = [((q*.15, -.27, .105), .10, (1.2, .8, .6)) for q in (-1, 1)]
            if huilt: kaak = keten((0, -.10, -.26), (0, -.46, -.48), .15, .085, (1, 1, .7))
            else: kaak = keten((0, -.16, -.24), (0, -.55, -.29), .15, .085, (1, 1, .6))
            k_ = klei(nek+snuit+wang+br+kaak, basis, .024, 6)
            def kk(p): w = ss(-.02, -.16, p[2])*ss(-.0, -.2, p[1]); return mix(mix(lin('#565970'), lin('#7d8098'), ss(-.4, .4, noise.noise(V(p)*3))), lin('#c2b6a8'), w)
            ogen = [V((q*.150, -.300, .035)) for q in (-1, 1)]
            vacht(k_, 17000, lambda p: .035+.20*ss(-.16, .10, p[1]), .0085, kk, lambda p: (p[0]*2.2, 1.0, -.25+.7*p[2]), .30, lambda p, n: all((V(p)-e).length > .085 for e in ogen) and not (p[1] < -.70))
            for q in (-1, 1):
                oor = klei(keten((q*.25, .03, .28), (q*.34, .06, .70 if q < 0 else .66), .135, .022, (1, .55, 1)), basis, .02, 3); vacht(oor, 9000, .06, .007, kk, (q*.1, 0, 1), .25, lambda p, n: n[1] > -.45); o = klei(keten((q*.255, -.035, .30), (q*.33, .01, .60), .085, .014, (1, .45, 1)), M('#5a3540', .8, sss=.2), .014, 2); vacht(o, 2500, .09, .006, lambda p: lin('#8a8494'), (-q*.3, 0, 1), .3)
                kijk(ogen[(q+1)//2], .066, '#e8a22a', M('#3a3646', .8), .06 if not huilt else 1.55, .75, q*.26, wit='#e6cf93', blik=(.05*q, -.02), ir=.74, gloed=.55); klei(keten((q*.07, -.36, .115), (q*.23, -.29, .165), .036, .022), M('#2c2c3a', .9), .012, 2)
            ball((0, -.785, -.115), .078, neus, (1.15, .8, .82)); [ball((q*.035, -.835, -.125), .018, M('#050308')) for q in (-1, 1)]
            if huilt: klei(keten((0, -.20, -.30), (0, -.50, -.385), .10, .07, (1, 1, .55)), M('#4a1822', .5), .015, 3); klei(keten((0, -.25, -.33), (0, -.50, -.41), .06, .045, (1, 1, .4)), M('#b8566a', .35, coat=.4, sss=.3), .012, 3); [cone((q*.085, -.63, -.27), .024, .003, .10, M('#efe6d0', .3, coat=.4), 12, (PI, 0, 0), 0) for q in (-1, 1)]; [cone((q*.06, -.50, -.41), .018, .003, .07, M('#efe6d0', .3, coat=.4), 12, bev=0) for q in (-1, 1)]
            else: [draad([(0, -.735, -.25), (q*.09, -.68, -.262), (q*.17, -.50, -.225)], .012, M('#1a141c', .5)) for q in (-1, 1)]; [cone((q*.082, -.68, -.285), .018, .003, .062, M('#efe6d0', .3, coat=.4), 12, (PI, 0, 0), 0) for q in (-1, 1)]
        e = group(kop, (0, -.42, 3.12) if not huilt else (0, -.22, 3.26), 1.30); e.rotation_euler = (.02, .05, .24) if not huilt else (-.85, 0, .42)
        das = M('#8e2f2a', .85, sheen=.6, bump=.2, bscale=40); tube([(.50*math.cos(a), -.10+.42*math.sin(a), 2.80-.10*math.sin(-a)) for a in [k*PI/12 for k in range(24)]], .085, das, cyclic=True); o = poly([(-.13, 2.68), (.13, 2.68), (.10, 2.38), (-.02, 2.16), (-.09, 2.42)][::-1], das, .03, -.62, .02)
    return f

# ---------------------------------------------------------------- Firmin als gewone jongen: zelfde hesje, sjaal en broek, haar in de kleur van de vacht
def jongen():
    huid, blos = M('#f0bf9c', .5, sss=.35), M('#b5735c', .6, sss=.3); broek, hesje, hemd = M('#3a3550', .9, sheen=.4, bump=.25, bscale=45), M('#4d5a3c', .9, sheen=.5, bump=.3, bscale=38), M('#cfc4ae', .85, sheen=.3, bump=.15, bscale=40); das = M('#8e2f2a', .85, sheen=.6, bump=.2, bscale=40)
    for q in (-1, 1):
        klei(keten((q*.17, .02, 1.30), (q*.33, -.03, .66), .215, .165), broek, .025, 5); klei(keten((q*.32, -.02, .72), (q*.37, .05, .16), .095, .068)+keten((q*.37, .04, .08), (q*.41, -.24, .06), .075, .075, (1, 1, .8))+[((q*(.35+.032*k), -.315+.012*k, .045), .030-.003*k) for k in range(5)], huid, .014, 4)
        for k in range(11): a = k*2*PI/11; l_ = rr(.07, .16); o = cone(V((q*.33+.165*math.cos(a), -.03+.16*math.sin(a), .66-l_/2+.02)), .058, .006, l_, broek, 4, (PI, 0, -a+PI/2), 0); o.scale = (1, .35, 1)
        A, E_, H = V((q*.36, 0, 2.02)), V((q*.55, .02, 1.60)), V((q*.62, -.20, 1.18)); klei(keten(A, E_, .135, .115)+keten(E_, E_.lerp(H, .45), .118, .112), hemd, .022, 4); P_ = E_.lerp(H, .45); tube([(P_.x+.108*math.cos(a), P_.y+.105*math.sin(a), P_.z+.02*math.sin(a)) for a in [k*PI/8 for k in range(16)]], .030, hemd, cyclic=True); klei(keten(P_, H, .066, .052), huid, .013, 3); hand(H+V((0, -.03, -.05)), huid, q, .036, .16, (q*.02, -.25, -1), .30)
    klei([((0, .02, 1.33), .315, (1, .82, .62))], broek, .025, 5); klei(keten((0, .02, 1.45), (0, 0, 2.05), .27, .29, (1.05, .78, 1))+[((q*.27, 0, 2.06), .15) for q in (-1, 1)], hemd, .025, 5)
    tube([(.315*math.cos(a), .02+.255*math.sin(a), 1.44) for a in [k*PI/12 for k in range(24)]], .032, M('#3d2417', .6, coat=.2), cyclic=True); ball((0, -.25, 1.44), .058, GOUD, (1.1, .4, .9)); ball((0, -.268, 1.44), .034, broek, (1.1, .3, .9)); box((.29, -.205, .86), (.12, .02, .12), M('#7a4a3a', .9, sheen=.4, bump=.3, bscale=40), .008, (.10, .3, .1))
    stof([(.40, 1.30), (.395, 1.55), (.40, 1.85), (.385, 2.08), (.27, 2.24)], hesje, M('#2a2f22', .9), gat=.50, plooi=5, diep=.035, sy=.80, dik=.03, zoom_=lambda a, t: 0); [ball((.245, -.300+.010*k, 1.50+k*.17), .028, M('#8a6a3a', .4, coat=.4), (1, .5, 1)) for k in range(3)]
    tube([(.205*math.cos(a), -.03+.19*math.sin(a), 2.25+.05*math.sin(a)) for a in [k*PI/12 for k in range(24)]], .058, das, cyclic=True); poly([(-.09, 2.20), (.09, 2.20), (.07, 1.98), (-.01, 1.82), (-.06, 2.01)][::-1], das, .02, -.325, .014)
    def kop():
        lief('firminj', .084, .07); klei(keten((0, .02, -.10), (0, .02, -.30), .080, .085), huid, .012, 3); kk = lambda p: mix(lin('#4d5068'), lin('#74778e'), rr(0, 1))
        for q in (-1, 1): n = 260; P0 = np.array([q*.150, .03, .33])+rng.normal(0, .028, (n, 3)); D = np.array([q*.45, .10, 1.0])+rng.normal(0, .13, (n, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; blades(P0, rng.uniform(.09, .17, n), .0085, np.array([kk(p) for p in P0])*[.6, .6, .6, 1], np.array([kk(p) for p in P0])*[1.3, 1.3, 1.3, 1], 'pluk', .08, D)
    group(kop, (0, -.03, 2.62), 1.55).rotation_euler = (.02, .05, .16)

# ---------------------------------------------------------------- Zulma, de uil
def zulma():
    romp = klei(keten((0, .06, .38), (0, .0, 1.05), .33, .47, (1, .9, 1))+keten((0, 0, 1.05), (0, -.02, 1.60), .46, .40, (1, .92, 1)), M('#5b4636', .95), .035)
    def kl(p): n = noise.noise(V(p)*2.4); c = mix(lin('#5a4231'), lin('#8a6a4a'), ss(-.4, .5, n)); b = ss(.34, .20, abs(p[0]))*ss(-.05, -.25, p[1])*ss(1.35, 1.15, p[2]); return mix(c, lin('#cbb491'), b)
    veren(romp, .072, .20, .055, kl, lambda p: (p[0]*.25, 0, -1), lambda p, n: p[2] > .15 and not (1.46 < p[2] < 1.80 and p[1] < -.12 and abs(p[0]) < .33))
    for q in (-1, 1):
        v = klei(keten((q*.46, -.02, 1.22), (q*.52, .02, .62), .20, .13, (.55, 1.25, 1))+keten((q*.52, .02, .62), (q*.44, .10, .26), .13, .05, (.5, 1.2, 1)), M('#4a382c', .95), .03); veren(v, .085, lambda p: .22+.22*ss(1.1, .4, p[2]), .062, lambda p: mix(lin('#3f2f28'), lin('#6e5239'), ss(-.4, .4, noise.noise(V(p)*3))), lambda p: (-q*.10, .1, -1), tip='#c9a873', rand=.18)
        [tube([(q*(.17+k*.075), -.16, .13), (q*(.17+k*.085), -.30, .10), (q*(.17+k*.095), -.38, .02)], .036, M('#b58a4a', .5, bump=.3, bscale=40), [1.1, 1, .8]) for k in (-1, 0, 1)]; [tube([(q*(.17+k*.095), -.375, .035), (q*(.17+k*.10), -.44, .0)], .024, M('#1c171b', .3, coat=.5), [1, .1]) for k in (-1, 0, 1)]; klei(keten((q*.17, .0, .36), (q*.17, -.14, .12), .13, .06), M('#a98d68', .95), .025)
    # gezicht: hartvormige schijf met straalveren
    for q in (-1, 1):
        c = V((q*.165, -.36, 1.62)); b_ = ball(c+V((0, .06, 0)), .225, M('#d9c6a5', .9, sheen=.4), (1, .35, 1.08), (.0, 0, q*.28), 4)
        for R, L_, k1, k2 in ((.20, .13, '#8d6844', '#3a2a22'), (.145, .10, '#d3bd98', '#a98458'), (.085, .09, '#efe2c8', '#cfb68c')):
            n = int(R*560); a = np.linspace(0, 2*PI, n, endpoint=False)+rng.uniform(-.05, .05, n); P0 = np.stack([c.x+R*np.cos(a), np.full(n, c.y-.025+R*.22), c.z+R*1.08*np.sin(a)], 1); D = np.stack([np.cos(a), np.full(n, -.18), np.sin(a)], 1); blades(P0, np.full(n, L_), .016, np.tile(lin(k1), (n, 1)), np.tile(lin(k2), (n, 1)), 'straal', .06, D)
        kijk((q*.160, -.400, 1.635), .108, '#e08a1c', M('#7a5b45', .8), .16 if q < 0 else .30, .30, q*.10, wit='#2a1a10', blik=(.10, -.06), ir=.90, gloed=.35)
        # wenkbrauwen die in oorpluimen uitlopen
        n = 420; t = rng.random(n); P0 = np.stack([q*(.03+.30*t), -.50+.20*t, 1.735+.10*t], 1)+rng.normal(0, .018, (n, 3)); D = np.stack([q*(.62+.2*rng.random(n)), .30+.2*rng.random(n), .55+.45*t], 1); D /= np.linalg.norm(D, axis=1)[:, None]
        blades(P0, (.14+.24*t)*rng.uniform(.7, 1.1, n), .011, np.tile(lin('#2c201b'), (n, 1)), np.array([lin(random.choice(('#4a3528', '#8a6848', '#b08c62'))) for _ in range(n)]), 'pluim', .07, D)
        # brilletje
        tube([(q*.160+.150*math.cos(a), -.545, 1.625+.150*math.sin(a)) for a in [k*PI/14 for k in range(28)]], .0125, GOUD, cyclic=True)
    tube([(-.03, -.555, 1.66), (0, -.575, 1.685), (.03, -.555, 1.66)], .011, GOUD); tube([(.31, -.54, 1.62), (.40, -.42, 1.50), (.43, -.38, 1.30), (.36, -.46, 1.16)], .007, GOUD)
    klei(keten((0, -.50, 1.60), (0, -.585, 1.50), .052, .044)+keten((0, -.585, 1.50), (0, -.575, 1.415), .044, .012), M('#3a3238', .3, coat=.7), .012, 3)
    # omslagdoek met franjes
    wol_ = M('#6a2f52', .95, sheen=.25, bump=.45, bscale=60); stof([(.60, .86), (.585, 1.02), (.54, 1.20), (.44, 1.36)], wol_, M('#4a1f3a', .95), gat=.16, plooi=10, diep=.035, sy=.98, dik=.05, zoom_=lambda a, t: -.20*t*math.exp(-((a+PI/2)/.55)**2)-.20*t*math.exp(-((a-3*PI/2)/.55)**2))
    for k in range(64):
        a = -PI/2+.17+(2*PI-.34)*k/63; r = .60; z = .87-.20*(math.exp(-((a+PI/2)/.55)**2)+math.exp(-((a-3*PI/2)/.55)**2)); tube([(r*math.cos(a), r*.98*math.sin(a), z), (r*1.02*math.cos(a), r*math.sin(a), z-rr(.09, .14))], .012, M('#c99a4a', .9))
    ball((0, -.565, 1.20), .070, GOUD, (1, .4, 1)); ball((0, -.590, 1.20), .046, M('#2f8f7a', .1, coat=1, emit=.25), (1, .5, 1))

# ---------------------------------------------------------------- Pitou, de vleermuis
def pitou():
    vk = lambda p: mix(lin('#4a3a4c'), lin('#7d6070'), ss(-.4, .5, noise.noise(V(p)*4))) if not (p[1] < -.10 and abs(p[0]) < .13 and p[2] < .62) else lin('#b79a92')
    vlies, bot = M('#5e2f49', .6, sss=.45, bump=.25, bscale=14), M('#3a2433', .6); kl_ = M('#17121a', .3, coat=.5)
    lijf = klei(keten((0, .02, .26), (0, 0, .58), .17, .20), M('#4a3a4c', .95), .02); vacht(lijf, 15000, .10, .0065, vk, (0, 0, -1), .55)
    for q in (-1, 1):
        [tube([(q*.09+k*.03, -.05, .12), (q*.09+k*.04, -.11, .06), (q*.09+k*.045, -.13, .0)], .016, kl_, [1, .9, .2]) for k in (-1, 0, 1)]
        # vleugel: arm, pols en vingers, met vlies ertussen
        S0, E_, W_ = V((q*.13, .03, .66)), V((q*.50, .06, .50)), V((q*.82, .0, 1.02)); T = [V((q*1.40, .03, .90)), V((q*1.30, .05, .42)), V((q*.98, .06, .18)), V((q*.60, .07, .16)), V((q*.12, .05, .26))]
        tube([S0, S0.lerp(E_, .6), E_], .032, bot, [1.2, 1, .9]); tube([E_, E_.lerp(W_, .5)+V((q*-.02, -.02, .02)), W_], .028, bot, [1, .9, .9]); tube([W_, W_+V((q*-.02, -.05, .08)), W_+V((q*.02, -.09, .13))], .018, kl_, [1, .7, .1])
        def rand_(i, u): return (W_.lerp(T[i], u) if i < 3 else E_.lerp(T[i], u) if i == 3 else S0.lerp(T[4], u))
        bocht = lambda i, u: rand_(i, u)+V((0, -.05*math.sin(PI*u), .05*math.sin(PI*u)*(i < 3)))
        for i in range(3): tube([bocht(i, u/6) for u in range(7)], .015, bot, [1]*4+[.8, .6, .3])
        for i in range(4):
            vs, fs = [], []; nu, nv = 14, 14
            for a in range(nu+1):
                for b in range(nv+1):
                    u, v = a/nu, b/nv; p = bocht(i, u).lerp(bocht(i+1, u), v); m_ = bocht(i, 0).lerp(bocht(i+1, 0), v); p = p.lerp(m_, .24*math.sin(PI*v)*u**3); p.y += .05*math.sin(PI*v)*math.sin(PI*u*.8); vs.append(tuple(p))
            fs = [(a*(nv+1)+b, a*(nv+1)+b+1, (a+1)*(nv+1)+b+1, (a+1)*(nv+1)+b) for a in range(nu) for b in range(nv)]; o = mesh('vlies', vs, fs, vlies); d = o.modifiers.new('d', 'SOLIDIFY'); d.thickness = .008
    def kop():
        k_ = klei([((0, .03, .02), .25, (1.02, .95, .95))]+[((q*.10, -.13, -.09), .115) for q in (-1, 1)]+keten((0, -.17, -.06), (0, -.25, -.08), .095, .06), M('#4a3a4c', .95), .016, 5); ogen = [V((q*.110, -.185, .035)) for q in (-1, 1)]
        kk = lambda p: mix(mix(lin('#4a3a4c'), lin('#7d6070'), ss(-.4, .5, noise.noise(V(p)*5))), lin('#b79a92'), ss(-.02, -.10, p[2])*ss(-.05, -.15, p[1]))
        vacht(k_, 20000, lambda p: .03+.075*ss(-.20, .02, p[1]), .0055, kk, lambda p: (p[0]*3, .8, .3+p[2]*2), .4, lambda p, n: all((V(p)-e).length > .078 for e in ogen) and not (p[1] < -.235 and abs(p[0]) < .05))
        for q in (-1, 1):
            # grote oren met ribbels
            n = 16; vs = []
            for a in range(n+1):
                for b in range(n+1): u, v = a/n, b/n*2-1; w = .155*math.sin(PI*min(1, .16+u*.86))**.75; vs.append((q*(.155+.17*u+v*w), .03-.10*(1-v*v)*0+.085*(1-v*v)*(1-.5*u), .13+.52*u-.05*v*q*0))
            o = mesh('oor', vs, [(a*(n+1)+b, a*(n+1)+b+1, (a+1)*(n+1)+b+1, (a+1)*(n+1)+b)[::q] for a in range(n) for b in range(n)], M('#8a5563', .65, sss=.4, bump=.15, bscale=20)); d = o.modifiers.new('d', 'SOLIDIFY'); d.thickness = .02
            [tube([(q*(.155+.17*u+v*.8*.155*math.sin(PI*min(1, .16+u*.86))**.75), .022+.085*(1-(v*.8)**2)*(1-.5*u), .13+.52*u) for u in (.12, .35, .6, .85)], .007, M('#5e3646', .7), [.6, 1, .9, .2]) for v in (-.5, 0, .5)]
            [tube([(q*(.155+.17*u+s_*.155*math.sin(PI*min(1, .16+u*.86))**.75), .025, .13+.52*u) for u in [k/12 for k in range(13)]], .016, M('#4a3140', .9)) for s_ in (-1, 1)]
            kijk(ogen[(q+1)//2], .070, '#c9641e', M('#33252f', .8), -.02, .16, -q*.22, wit='#2a1712', blik=(-.12, .06), ir=.92, gloed=.3); draad([(q*.055, -.245, .125), (q*.115, -.235, .135), (q*.175, -.19, .105)], .012, M('#241a24', .9))
            cone((q*.028, -.275, -.155), .010, .001, .042, M('#efe6d0', .3, coat=.4), 10, (PI, 0, 0), 0)
        klei([((q*.028, -.300, -.050), .026, (1, .7, 1)) for q in (-1, 1)]+keten((0, -.298, -.035), (0, -.285, .035), .024, .008), M('#6e3f49', .4, coat=.4, sss=.3), .007, 2); [ball((q*.026, -.322, -.055), .008, M('#120a10')) for q in (-1, 1)]; tube([(-.07, -.262, -.125), (0, -.285, -.137), (.075, -.262, -.115)], .007, M('#2a141c', .6), [.3, 1, .3])
    group(kop, (0, -.04, .90)).rotation_euler = (.03, -.10, -.06)
    s1, s2 = M('#31506a', .95, sheen=.7, bump=.4, bscale=50), M('#c9a24a', .95, sheen=.7, bump=.4, bscale=50); c = [(.225*math.cos(a), -.02+.215*math.sin(a), .665+.018*math.sin(3*a)) for a in [k*2*PI/36 for k in range(37)]]
    [tube(c[k*3:k*3+4], .046, (s1, s2)[k % 2]) for k in range(12)]; [tube([(.085+.012*k, -.235-.004*k, .64-.055*k), (.093+.012*k, -.24-.004*k, .612-.055*k), (.097+.012*k, -.242-.004*k, .585-.055*k)], .040, (s1, s2)[k % 2]) for k in range(5)]

# ---------------------------------------------------------------- Gite, de elf
def gite():
    huid, wang = M('#f0c2a2', .5, sss=.35), M('#b97a62', .6, sss=.3); mos, mosd = M('#3f5a3c', .9, sheen=.6, bump=.35, bscale=30), M('#7a4a2c', .85, sheen=.5); bruin = M('#4a2f22', .6, bump=.3, bscale=25); kop_ = M('#a34a1f', .45, sheen=.3, coat=.15); kopl = M('#c96a2e', .45, sheen=.3, coat=.15)
    for q in (-1, 1):
        klei(keten((q*.10, 0, .85), (q*.115, -.01, .30), .085, .060), M('#5d5140', .9, sheen=.4, bump=.3, bscale=50), .016, 3); klei(keten((q*.115, .0, .42), (q*.12, 0, .09), .078, .070)+keten((q*.12, -.01, .07), (q*.135, -.20, .055), .078, .055)+keten((q*.135, -.20, .055), (q*.14, -.27, .12), .045, .015), bruin, .014, 4); tube([(q*.115+.082*math.cos(a), .082*math.sin(a), .42) for a in [k*PI/8 for k in range(16)]], .018, M('#8a6a44', .9, bump=.5, bscale=30), cyclic=True)
    # jurkje van bladeren
    klei(keten((0, 0, .98), (0, 0, 1.36), .150, .165, (1, .78, 1)), M('#6b7a3a', .85, sheen=.4, bump=.3, bscale=24), .02)
    for rij in range(4):
        z, r, n = 1.10-.105*rij, .165+.042*rij, 13+rij
        for k in range(n):
            a = 2*PI*(k+.5*(rij % 2))/n; o = ball((r*math.cos(a), r*.85*math.sin(a), z-.08), 1, M(('#5f7435', '#7f8a3c', '#8a6a2e', '#4e6638')[(k*7+rij*3) % 4], .7, sheen=.3), (.058, .012, .135), (0, 0, 0), 3); o.rotation_euler = (-.32, 0, a+PI/2)
    tube([(.165*math.cos(a), .135*math.sin(a), 1.10) for a in [k*PI/12 for k in range(24)]], .022, bruin, cyclic=True); ball((0, -.142, 1.10), .035, GOUD, (1, .5, 1))
    # mantel met kap
    stof([(.50, .34), (.42, .70), (.30, 1.10), (.235, 1.34), (.145, 1.50)], mos, mosd, gat=.80, plooi=9, diep=.09, sy=.86, dik=.022, zoom_=lambda a, t: -.055*abs(math.sin(a*8))*(t > .985)); tube([(.20*math.cos(a), .03+.19*math.sin(a), 1.475+.05*math.sin(a)) for a in [PI*(-.12)+k*PI*1.24/14 for k in range(15)]], .085, mos, [.5]+[1]*13+[.5]); ball((0, -.165, 1.455), .036, GOUD, (1, .6, 1)); ball((0, -.185, 1.455), .022, M('#d98a2a', .1, coat=1, emit=.4), (1, .6, 1))
    # motvleugels
    for q in (-1, 1):
        for pts, y, c1, c2, oogp in (([(.10, 1.32), (.34, 1.72), (.74, 2.02), (.98, 1.98), (.99, 1.70), (.86, 1.40), (.62, 1.22), (.30, 1.16)], .22, '#46605f', '#b89a62', (.72, 1.68, .085)), ([(.10, 1.22), (.40, 1.18), (.70, 1.08), (.80, .84), (.66, .62), (.46, .58), (.26, .80)], .27, '#3a5054', '#a08050', (.56, .87, .062))):
            pp = smooth_prof([pts[-1]]+pts+[pts[0]], 6)[6:-7]; v = M(c1, .55, sss=.35, sheen=.6, emit=.05, bump=.2, bscale=18); poly([(q*x, z) for x, z in pp][::-q], v, .012, y, .006); m0_ = V((q*.10, 0, pts[0][1])); ce = sum((V((x, 0, z)) for x, z in pp), V())/len(pp)
            tube([(q*(ce.x+(x-ce.x)*.95), y-.02, ce.z+(z-ce.z)*.95) for x, z in pp], .013, M(c2, .7), cyclic=True); [tube([m0_+V((0, y-.02, 0)), V((q*(.1+(x-.1)*.5), y-.03, pts[0][1]+(z-pts[0][1])*.55)), V((q*(ce.x+(x-ce.x)*.93), y-.02, ce.z+(z-ce.z)*.93))], .008, M('#4a4a46', .7), [1, .8, .3]) for x, z in pts[1:-1]]
            [ball((q*oogp[0], y-.025-.004*k, oogp[1]), oogp[2]*s_, M(c_, .6), (1, .12, 1.1)) for k, (s_, c_) in enumerate(((1, c2), (.74, '#2c2a30'), (.42, '#d98a2a'), (.18, '#f3e6c0')))]
    # armen, met een lantaarn
    klei(keten((-.20, -.02, 1.38), (-.33, -.10, 1.10), .062, .048)+keten((-.33, -.10, 1.10), (-.20, -.24, .98), .048, .034), M('#6b7a3a', .85, sheen=.4), .013, 3); hand((-.17, -.265, .975), huid, 1, .020, .095, (.8, -.3, -.25), .4)
    klei(keten((.20, -.02, 1.38), (.37, -.10, 1.14), .062, .048)+keten((.37, -.10, 1.14), (.45, -.28, 1.28), .048, .034), M('#6b7a3a', .85, sheen=.4), .013, 3); klei(keten((.455, -.30, 1.30), (.46, -.32, 1.33), .032, .034)+[d for k in range(4) for d in keten((.43+k*.018, -.345, 1.345), (.43+k*.018, -.355, 1.30), .012, .010)], huid, .006, 2)
    x, y, z = .455, -.35, 1.05; tube([(x-.075, y, z+.10), (x-.05, y, z+.22), (x, y, z+.275), (x+.05, y, z+.22), (x+.075, y, z+.10)], .009, GOUD); cone((x, y, z+.12), .105, .025, .075, GOUD, 6); cone((x, y, z-.125), .095, .105, .035, GOUD, 6); [tube([(x+.082*math.cos(a), y+.082*math.sin(a), z-.11), (x+.082*math.cos(a), y+.082*math.sin(a), z+.09)], .008, GOUD) for a in [k*PI/3 for k in range(6)]]; ball((x, y, z-.02), .046, M('#ffd27a', emit=4), (1, 1, 1.25)); lamp((x-.02, y-.14, z), 2.2, WARM, .06)
    def kop():
        lief('gite', .092, .07); klei(keten((0, .02, -.10), (0, .02, -.30), .058, .062), huid, .011, 3)
        for q in (-1, 1): klei(keten((q*.235, .0, .02), (q*.50, .07, .20), .060, .009, (1, .5, 1)), M('#f6cdae', .5, sss=.35), .010, 3); klei(keten((q*.275, -.028, .045), (q*.42, .030, .145), .028, .006, (1, .5, 1)), wang, .007, 2)
        koord([(.215, .02, -.02), (.255, -.08, -.16), (.215, -.17, -.32), (.19, -.20, -.52)], .040, kopl, 9); tube([(.19, -.20, -.50), (.19, -.205, -.535)], .040, M('#3f5a3c', .9)); [draad([(.19, -.20, -.53), (.19+rr(-.03, .03), -.21, -.60), (.19+rr(-.04, .04), -.21, -.66)], .014, kopl) for _ in range(9)]
        # takjeskroon
        for d in (0, 1.1, 2.3): tube([((.268+.008*math.sin(4*a+d))*math.cos(a), .02+(.262+.008*math.cos(3*a+d))*math.sin(a), .262+.018*math.sin(5*a+d)) for a in [k*PI/15 for k in range(30)]], .0095, bruin, cyclic=True)
        for a, l_ in ((-.35, .13), (-.05, .09), (3.2, .12), (3.55, .10), (-.8, .07), (3.95, .07)): p = V((.275*math.cos(a), .02+.265*math.sin(a), .267)); draad([p, p+V((.03*math.cos(a), 0, l_*.6)), p+V((.055*math.cos(a), 0, l_))], .010, bruin)
        for k, a in enumerate((-2.3, -1.9, -1.2, -.85, -.5, -2.7)): o = ball((.283*math.cos(a), .02+.277*math.sin(a), .277+.02*(k % 2)), 1, M(('#7f8a3c', '#a86a2a', '#5f7435')[k % 3], .7), (.020, .010, .046), (0, (k % 3-1)*.7, 0), 3)
        [ball((.287*math.cos(a), .02+.285*math.sin(a), .262), .017, M('#8e2430', .2, coat=.8)) for a in (-1.55, -1.70, -1.02)]
    group(kop, (0, -.02, 1.80), 1.22).rotation_euler = (.02, .07, -.12)

BEW = {'modest': (modest, (-1.15, 1.15, -.25, 4.5), 900), 'firmin': (firmin(False), (-1.85, 1.95, -.35, 4.6), 900), 'firmin-huilt': (firmin(True), (-1.85, 1.95, -.35, 4.9), 900), 'firmin-jongen': (jongen, (-1.85, 1.95, -.35, 4.6), 900), 'zulma': (zulma, (-.95, .95, -.2, 2.35), 600), 'pitou': (pitou, (-1.6, 1.6, -.15, 1.75), 600), 'gite': (gite, (-1.15, 1.15, -.15, 2.45), 600)}
if __name__ == '__main__':
    # maanlicht van achter, kaarslicht van voor
    bpy.data.objects.remove(bpy.data.objects['zon']); S.world.node_tree.nodes['Background'].inputs[0].default_value = lin('#7d83c4'); S.world.node_tree.nodes['Background'].inputs[1].default_value = .42; S.cycles.max_bounces = 5
    def vlak(p, naar, e, c, s): L = bpy.data.lights.new('v', 'AREA'); L.energy = e; L.color = c; L.size = s; o = bpy.data.objects.new('v', L); S.collection.objects.link(o); o.location = p; o.rotation_euler = (V(naar)-V(p)).to_track_quat('-Z', 'Y').to_euler()
    vlak((-4.5, -7, 6.5), (0, 0, 2), 620, (1, .80, .58), 2.2); vlak((5.5, 4.5, 6), (0, 0, 2), 900, (.50, .58, 1), 2.5); vlak((-5.5, 4.5, 4.5), (0, 0, 2), 520, (.62, .48, 1), 2.5); vlak((4, -8, 2.0), (0, 0, 1.6), 120, (.62, .66, 1), 3)
    os.makedirs(OUT, exist_ok=True); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; cam = S.camera; cam.data.type = 'ORTHO'; cam.data.shift_y = 0; vast = {o.name for o in S.collection.objects}
    for nm in _namen or list(BEW):
        f, (x0, x1, z0, z1), H_ = BEW[nm]; random.seed(5); rng = np.random.default_rng(5); f(); w, h = x1-x0, z1-z0; k = H_*1.12/h*_schaal
        S.render.resolution_x, S.render.resolution_y = round(w*k), round(h*k); cam.data.ortho_scale = max(w, h); hk = math.radians(4); cam.rotation_euler = (PI/2-hk, 0, 0); cam.location = ((x0+x1)/2, -20*math.cos(hk), (z0+z1)/2+20*math.sin(hk))
        S.render.filepath = os.path.abspath(f'{OUT}/{nm}.png'); bpy.ops.render.render(write_still=True)
        for o in [o for o in S.collection.objects if o.name not in vast]: bpy.data.objects.remove(o)
