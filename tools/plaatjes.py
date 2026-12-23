# Maakt de 3D-spelplaatjes en de achtergrond van het startscherm met Blender.
# Gebruik: python plaatjes.py <uitvoermap> [namen, met komma's] [samples] [grootte]
import bpy, math, random, sys, os
from mathutils import Vector as V
import figuren as F
from figuren import mat, lin, ball, tube, lathe, smooth_prof, add
rr = random.uniform
PI = math.pi

def M(h, rough=.55, **k):
    if len(h) == 4: h = '#'+''.join(c*2 for c in h[1:])
    return mat('m', lin(h), rough, **k)
def box(p, s, m, r=.08, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.location = p; o.rotation_euler = rot; b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, min(s)*.45); b.segments = 4
    for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(m); return o
def cone(p, r1, r2, h, m, n=48, rot=(0, 0, 0), bev=.06):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, vertices=n); o = bpy.context.object; o.location = p; o.rotation_euler = rot
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'
    if n > 8:
        for f in o.data.polygons: f.use_smooth = True
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
    o.data.materials.append(m); return o
def poly(pts, m, depth=.1, y=0, bev=.03):
    """vlakke vorm in het xz-vlak, met dikte"""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth/2; cu.bevel_depth = bev; cu.bevel_resolution = 3
    s = cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = True
    for i, (x, z) in enumerate(pts): s.points[i].co = (x, z, 0, 1)
    o = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (PI/2, 0, 0); o.location = (0, y, 0); cu.materials.append(m); return o
def star(p, r, m, d=.18, rot=0):
    o = poly([((r if k % 2 == 0 else r*.52)*math.sin(k*PI/5+rot), (r if k % 2 == 0 else r*.52)*math.cos(k*PI/5+rot)) for k in range(10)], m, d, bev=.07); o.location = p; return o
def cloud(p, s, m):
    for x, z, r in ((-1.1, 0, .62), (-.35, .3, .85), (.5, .22, .75), (1.2, -.02, .52), (0, -.12, .7)): ball(V(p)+V((x*s, 0, z*s)), r*s, m, (1, .7, 1))
def tree(p, s, m1, trunk):
    p = V(p); cone(p+V((0, 0, .5*s)), .16*s, .12*s, 1.0*s, trunk)
    for x, y, z, r in ((0, 0, 1.6, .8), (-.5, .1, 1.3, .55), (.52, 0, 1.35, .55), (.1, -.3, 1.25, .55)): ball(p+V((x, y, z))*s, r*s, m1)
def pine(p, s, g, w, trunk):
    p = V(p); cone(p+V((0, 0, .25*s)), .14*s, .14*s, .5*s, trunk)
    for k in range(3):
        cone(p+V((0, 0, (.85+.62*k)*s)), (.95-.24*k)*s, .10*s, .95*s, g, bev=.1*s); cone(p+V((0, 0, (1.10+.62*k)*s)), (.60-.17*k)*s, .05*s, .55*s, w, bev=.08*s)
def ground(z, m, y0=-30, y1=60): box((0, (y0+y1)/2, z-.5), (120, y1-y0, 1), m, .01)
def balloon(p, s, h):
    p = V(p); ball(p, .8*s, M(h, .18, coat=.8, sss=.2), (1, 1, 1.18)); cone(p-V((0, 0, 1.0*s)), .13*s, .04*s, .16*s, M(h, .3)); tube([p-V((0, 0, 1.05*s)), p+V((.12*s, 0, -1.8*s)), p+V((-.1*s, 0, -2.6*s))], .02*s, M('#ffffff'))
def bunting(a, b, sag, n, cols, s=1, y=0):
    a, b = V(a), V(b); pts = [a.lerp(b, i/24)-V((0, 0, sag*4*(i/24)*(1-i/24))) for i in range(25)]; tube(pts, .035*s, M('#8a5a3c'))
    for i in range(n):
        t = (i+.5)/n; q = a.lerp(b, t)-V((0, 0, sag*4*t*(1-t))); w = .34*s
        o = poly([(-w, 0), (w, 0), (w, -.75*s), (w*.5, -.95*s), (0, -.75*s), (-w*.5, -.95*s), (-w, -.75*s)], cols[i % len(cols)], .03, bev=.015); o.location = q; o.rotation_euler = (PI/2+rr(-.25, .25), 0, rr(-.15, .15))

def setup(sky, smp, w, h, cam=(0, -15, 3.2), look=(0, 0, 2.6), lens=50, sun=3.4, suncol=(1, .90, .74), sunrot=(48, 0, -38), amb=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    F.ROOT = None; s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = smp; c.use_denoising = True; c.max_bounces = 6
    s.view_settings.view_transform = 'Standard'; s.render.resolution_x = w; s.render.resolution_y = h; s.render.image_settings.file_format = 'PNG'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes['Background']
    # verloop in de lucht: alleen zichtbaar voor de camera, het licht zelf is egaal
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(tc.outputs['Window'], sp.inputs[0]); nt.links.new(sp.outputs[1], mr.inputs[0]); mr.inputs[1].default_value = .25; nt.links.new(mr.outputs[0], rp.inputs[0])
    rp.color_ramp.elements[0].color = lin(sky[1]); rp.color_ramp.elements[1].color = lin(sky[0])
    lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader'); b2 = nt.nodes.new('ShaderNodeBackground')
    nt.links.new(rp.outputs[0], b2.inputs[0]); bg.inputs[0].default_value = lin(sky[2] if len(sky) > 2 else '#dfeaff'); bg.inputs[1].default_value = amb*.62
    nt.links.new(lp.outputs[0], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(b2.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['World Output'].inputs[0])
    L = bpy.data.lights.new('zon', 'SUN'); L.energy = sun; L.angle = .25; L.color = suncol; o = bpy.data.objects.new('zon', L); s.collection.objects.link(o); o.rotation_euler = [math.radians(a) for a in sunrot]
    cd = bpy.data.cameras.new('c'); cd.lens = lens; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); s.camera = co; co.location = cam; co.rotation_euler = (V(look)-V(cam)).to_track_quat('-Z', 'Y').to_euler()
    cd.clip_end = 300

PARTY = ['#ff4f9a', '#ffd23f', '#3fd2c7', '#ff8c42', '#9b5de5', '#4cc35b']

def pinata():
    ground(0, M('#ef9a63'))
    for i, h in enumerate(['#ff7eb6', '#3fc9d8', '#ffc83a']):
        x = -4.6+4.5*i; box((x, 7, 1.7), (4.2, 2, 3.6+.5*(i % 2)), M(h, .8), .12); box((x, 6.8, 3.6+.25*(i % 2)), (4.5, 2.3, .3), M('#fff1dc', .8))
        for s in (-1, 1): box((x+s*1.2, 5.98, 2.2), (.85, .12, 1), M('#fff')); box((x+s*1.2, 5.92, 2.2), (.65, .12, .8), M('#7cc9f5', .15))
    g = M('#38b060', .6); d = M('#2c9450', .6)
    for x, s in ((-3.75, .80), (3.75, .75)):
        y = 2.6
        tube([(x, y, 0), (x, y, 1.6*s), (x, y, 3.3*s)], .48*s, g); ball((x, y, 3.3*s), .48*s, g)
        for q in (-1, 1): tube([(x, y, (1.4+.3*q)*s), (x+q*1.0*s, y, (1.35+.3*q)*s), (x+q*1.0*s, y, (2.5+.3*q)*s)], .27*s, g); ball((x+q*1.0*s, y, (2.5+.3*q)*s), .27*s, g)
        for k in range(5): ball((x+math.cos(k*1.257)*.26*s, y-.1, 3.85*s+math.sin(k*1.257)*.26*s), .2*s, M('#ff4f9a'))
        ball((x, y-.25, 3.85*s), .16*s, M('#ffd23f'))
    cols = [M(h, .75, sheen=.3) for h in PARTY]
    P = V((.1, -.6, 3.5))
    # lijf uit ringen franjes
    def rings(a, b, r0, r1, n, k0=0, sq=1):
        a, b = V(a), V(b); ax = (b-a).normalized(); u = ax.cross(V((0, 1, 0))).normalized(); w = ax.cross(u)
        for i in range(n):
            t = i/(n-1); c = a.lerp(b, t); r = (r0+(r1-r0)*t)
            m = cols[(i+k0) % 6]; N = 26
            for j in range(N):
                an = 2*PI*j/N+i*.12; dr = u*math.cos(an)+w*math.sin(an)*sq; st = (b-a).length/n
                tube([c+dr*r, c+dr*(r+.10)-ax*st*.7, c+dr*(r+.13)-ax*st*1.45], r*.155, m, [1, 1, .55])
    rings(P+V((-1.35, 0, 0)), P+V((1.35, 0, 0)), .86, .92, 9); ball(P+V((1.38, 0, 0)), .93, cols[2]); ball(P+V((-1.45, 0, 0)), .9, cols[0])
    for i, (x, y) in enumerate(((-1.1, -.4), (-1.1, .4), (1.1, -.4), (1.1, .4))):
        rings(P+V((x, y, -1.75)), P+V((x, y, -.55)), .27, .32, 5, i); cone(P+V((x, y, -1.98)), .38, .36, .3, M('#6b2d5c'))
    rings(P+V((1.2, 0, .5)), P+V((2.0, 0, 1.65)), .55, .5, 5, 2); hd = P+V((2.25, -.05, 1.95))
    rings(hd+V((-.35, 0, .1)), hd+V((.75, -.1, -.2)), .56, .46, 4, 1); ball(hd+V((-.35, 0, .12)), .6, cols[4]); ball(hd+V((1.0, -.12, -.27)), .52, M('#ffc4dd'), (1.05, 1, .95))
    for s in (-1, 1):
        ball(hd+V((1.35, -.12+s*.2-.1, -.12)), .08, M('#6b2d5c')); tube([hd+V((-.35, s*.3, .5)), hd+V((-.5, s*.42, 1.1)), hd+V((-.45, s*.45, 1.75))], .23, cols[0 if s < 0 else 1], [1, 1.2, .3])
    ball(hd+V((.22, -.58, .24)), .27, M('#fff', .1, coat=1)); ball(hd+V((.29, -.77, .25)), .16, M('#1a1010', .1, coat=1)); ball(hd+V((.25, -.92, .33)), .05, M('#fff', emit=2))
    for k in range(7): tube([P+V((1.15+.15*k, 0, .95+.2*k)), P+V((.95+.15*k, 0, 1.35+.2*k)), P+V((.65+.15*k, 0, 1.4+.2*k))], .13, cols[k % 6], [1, 1, .2])
    for k in range(6): tube([P+V((-2.2, 0, .1)), P+V((-2.8, (k-2.5)*.1, .3-.1*k)), P+V((-2.95-.05*k, (k-2.5)*.14, -.5-.12*k))], .09, cols[k])
    tube([P+V((0, 0, .8)), P+V((-.1, 0, 3)), P+V((-.3, 0, 6))], .07, M('#8b5a2b'))
    F2 = [M(h, .7) for h in PARTY]; bunting((-6, 1, 6.5), (6, 1, 6.9), .55, 13, F2, 1.05)
    for _ in range(26): box((rr(-4, 4), rr(-3, 1), rr(1.8, 6.2)), (.16, .03, .22), random.choice(cols), .01, (rr(0, 3), rr(0, 3), rr(0, 3)))

def fiets():
    ground(0, M('#7ccb4f', .9)); box((0, -3.2, .02), (60, 5.0, .1), M('#6f7480', .9)); [box((x, -3.0, .09), (1.1, .16, .02), M('#fff'), .01) for x in range(-8, 9, 2)]; box((0, -.45, .1), (60, .6, .22), M('#d9d3c7', .9))
    br = M('#b9573f', .85, bump=.3, bscale=3); rf = M('#4d5566', .6); wh = M('#fff4e2', .7); gl = M('#8fd6ff', .12, coat=.5); dr = M('#4a7a4c', .5)
    x = 1.7; box((x, 3.6, 2.8), (1.9, 1.9, 5.6), br, .06); box((x, 3.6, 5.65), (2.15, 2.15, .22), wh); cone((x, 3.6, 6.9), 1.45, .04, 2.4, rf, 4, (0, 0, PI/4), .03); ball((x, 3.6, 8.15), .13, M('#ffcf3a', .2))
    for z in (4.75,): cone((x, 2.6, z), .52, .52, .12, wh, rot=(PI/2, 0, 0)); cone((x, 2.53, z), .42, .42, .1, M('#fffdf5'), rot=(PI/2, 0, 0)); tube([(x, 2.44, z+.3), (x, 2.44, z), (x+.22, 2.44, z)], .035, M('#333'))
    box((x, 2.62, 2.9), (.5, .1, 1.1), gl); box((x, 2.62, .8), (.85, .12, 1.5), M('#7a4a28'))
    for X, h, c, r in ((-3.6, 2.7, '#f0b85a', '#d1492f'), (-1.1, 3.1, '#e9e0cf', '#4d5566'), (4.6, 2.6, '#d9674a', '#d1492f')):
        box((X, 3.4, h/2), (2.35, 2.2, h), M(c, .8), .06); q = poly([(-1.35, 0), (1.35, 0), (0, 1.35)], M(r, .7), 2.5, bev=.04); q.location = (X, 3.4, h)
        for s in (-1, 1): box((X+s*.58, 2.28, h*.68), (.72, .1, .75), wh); box((X+s*.58, 2.23, h*.68), (.55, .1, .58), gl)
        box((X+.45, 2.28, .7), (.62, .1, 1.35), dr); box((X-.55, 2.28, .85), (.8, .1, .7), gl)
    tree((-5.1, 1.0, 0), 1.3, M('#4fb653', .8), M('#8a5a34')); tree((3.4, 1.1, 0), 1.0, M('#65c45a', .8), M('#8a5a34'))
    # fiets
    c = M('#ff3f4f', .25, coat=.8); k = M('#23252b', .7); ch = M('#dfe4ea', .2); o = V((-1.15, -2.6, .85)); R = .78
    for X in (0, 2.3):
        tube([o+V((X+R*math.cos(a), 0, R*math.sin(a))) for a in [2*PI*j/20 for j in range(20)]], .11, k, cyclic=True)
        for j in range(8): a = PI*j/8; tube([o+V((X+R*math.cos(a), 0, R*math.sin(a))), o+V((X-R*math.cos(a), 0, -R*math.sin(a)))], .018, ch)
        ball(o+V((X, 0, 0)), .12, ch)
    A, B, S, T = V((0, 0, 0)), V((.95, 0, -.05)), V((.65, 0, 1.15)), V((1.95, 0, 1.2))
    for a, b in ((A, B), (A, S), (B, S), (B, T), (S, T), (T, V((2.3, 0, 0))), (S, S+V((-.08, 0, .28))), (T, T+V((-.12, 0, .45)))): tube([o+a, o+b], .075, c)
    ball(o+S+V((-.1, 0, .34)), .3, M('#6b3e22', .5), (1.15, .65, .4)); tube([o+T+V((-.12, .5, .5)), o+T+V((.15, .25, .5)), o+T+V((.15, -.25, .5)), o+T+V((-.12, -.5, .5))], .06, ch); ball(o+B, .2, ch, (1, .5, 1))
    box(o+V((2.5, 0, 1.15)), (.6, .7, .45), M('#c98d4b', .8, bump=.6, bscale=8)); [ball(o+V((2.5+a, b, 1.45)), .16, M(h)) for a, b, h in ((-.15, -.2, '#ff5fa2'), (.15, -.15, '#ffd23f'), (0, .15, '#fff'), (.18, .2, '#ff5fa2'))]
    w = M('#fff', 1); cloud((-2.6, 14, 7.6), 1.1, w); cloud((5.0, 14, 6.6), .8, w)

def ski():
    sn = M('#f6fbff', .6, sss=.3); ground(0, sn); ro = M('#7f9cc9', .9); 
    for x, y, h, r in ((-3.4, 11, 7.6, 4.8), (2.6, 13, 9.4, 5.6), (7.5, 12, 6.5, 4.6)):
        cone((x, y, h/2-.3), r, .15, h, ro, 7, (0, 0, x), .1); cone((x, y, h*.80), r*.42, .12, h*.42, sn, 7, (0, 0, x), .15)
    ball((-3.8, 5, -1.8), 4.2, sn, (1.6, 1, .62)); ball((4.4, 4, -2), 4.4, sn, (1.5, 1, .66))
    g, t = M('#2f9e68', .8), M('#7a4a2c')
    for x, y, z, s in ((-3.7, 3.2, .5, 1.25), (-2.2, 5, .8, .9), (3.9, 3.0, .7, 1.35), (2.5, 5.0, .6, .85), (5.4, 1.5, .1, 1.0)): pine((x, y, z), s, g, sn, t)
    # sneeuwman
    p = V((1.75, -.6, 0)); ball(p+V((0, 0, .9)), 1.05, sn); ball(p+V((0, 0, 2.3)), .76, sn); bl = M('#1b1b22', .3, coat=.5)
    for s in (-1, 1): ball(p+V((s*.24, -.68, 2.48)), .095, bl); tube([p+V((s*.7, 0, 1.6)), p+V((s*1.3, -.1, 2.1)), p+V((s*1.6, -.1, 2.5))], .06, t)
    for k in range(5): a = -.5+.25*k; ball(p+V((.62*a, -.72, 2.07+.35*a*a)), .05, bl)
    [ball(p+V((0, -1.0+.05*k, 1.35-.35*k)), .09, bl) for k in range(2)]
    cone(p+V((.05, -1.0, 2.28)), .13, .02, .65, M('#ff7a1a'), rot=(PI/2, 0, .12)); tube([p+V((.66*math.cos(a), .66*math.sin(a), 1.72)) for a in [2*PI*j/16 for j in range(16)]], .17, M('#e8323c', .8), cyclic=True); tube([p+V((.35, -.62, 1.7)), p+V((.45, -.85, 1.3)), p+V((.42, -.98, .95))], .16, M('#e8323c', .8))
    cone(p+V((0, 0, 3.05)), .72, .72, .1, bl); cone(p+V((0, 0, 3.4)), .46, .5, .7, bl); cone(p+V((0, 0, 3.17)), .5, .5, .16, M('#e8323c'))
    # slee
    q = V((-1.7, -1.4, 0)); wd = M('#c98545', .5, coat=.3); rd = M('#e8323c', .3, coat=.6)
    for s in (-1, 1): tube([q+V((-1.3, s*.45, .12)), q+V((.8, s*.45, .12)), q+V((1.45, s*.45, .3)), q+V((1.5, s*.45, .85)), q+V((1.15, s*.45, .95))], .09, rd); [tube([q+V((x, s*.45, .12)), q+V((x, s*.45, .62))], .07, rd) for x in (-.9, .1, .9)]
    for k in range(4): box(q+V((-.05, -.51+.34*k, .70)), (2.5, .28, .13), wd)
    for _ in range(60): ball((rr(-6, 6), rr(-5, 7), rr(.5, 8)), rr(.035, .08), sn, sub=2)

def eend():
    ground(-.6, M('#79cf4f', .9)); wt = mat('water', lin('#33b2ea'), .08, coat=.5, bump=.10, bscale=1.1); box((0, 0, -.45), (60, 13, .9), wt, .02)
    g = M('#57a83c', .7); br = M('#8a5630', .8)
    for x, y, h in ((-3.9, 1.6, 4.6), (-3.4, 2.2, 5.4), (-4.4, 2.0, 3.8), (3.9, 2.0, 5.2), (4.4, 1.4, 4.2), (3.4, 2.6, 4.0)):
        b = rr(-.25, .25); tube([(x, y, 0), (x+b*.4, y, h*.6), (x+b, y, h)], .07, g); tube([(x+b*.85, y, h*.80), (x+b, y, h*.98)], .2, br); ball((x+b*.85, y, h*.80), .2, br); ball((x+b, y, h*.98), .2, br)
        for s in (-1, 1): tube([(x, y, 0), (x+s*.35, y-.1, h*.45), (x+s*1.0, y-.2, h*.62)], .11, g, [1, 1, .1])
    for x, y, r in ((-2.5, -2.2, .85), (3.0, -1.5, .75), (2.2, -3.4, .6)):
        cone((x, y, .05), r, r, .07, M('#3f9d49', .4, coat=.3))
        if r > .7:
            for k in range(9): a = k*2*PI/9; ball((x+.24*math.cos(a), y+.24*math.sin(a), .28), .2, M('#ffa3cf', sss=.3), (.75, .75, 1.3), (0, .5*math.cos(a), 0))
            ball((x, y, .38), .13, M('#ffd23f'))
    ye = M('#ffcf2e', .38, sss=.25, coat=.25); og = M('#ff8a1f', .35, coat=.4); p = V((-.15, -.6, .55))
    ball(p, 1.45, ye, (1.22, .95, .78)); tube([p+V((-1.0, 0, .3)), p+V((-1.7, 0, .75)), p+V((-2.1, 0, 1.35))], .55, ye, [1.2, .9, .2]); ball(p+V((-.25, -1.12, .22)), .8, M('#f8bd18', .4, sss=.2), (1.15, .42, .68), (0, .25, 0))
    h = p+V((1.05, -.05, 1.75)); tube([p+V((.75, 0, .5)), p+V((.95, 0, 1.2)), h], .72, ye); ball(h, 1.02, ye); ball(h+V((.95, -.12, -.12)), .42, og, (1.25, 1.05, .38)); ball(h+V((.85, -.12, -.30)), .36, M('#e86f0c'), (1.1, .95, .32))
    ball(h+V((.45, -.87, .22)), .2, M('#120c0a', .08, coat=1), (.9, .6, 1.2)); ball(h+V((.47, -1.0, .32)), .06, M('#fff', emit=2)); ball(h+V((.15, -.92, -.22)), .2, M('#ff8f5a'), (1, .3, .7))
    for k in range(3): tube([h+V((-.1+.08*k, 0, .95)), h+V((-.2+.12*k, 0, 1.3)), h+V((-.45+.2*k, 0, 1.45))], .11, ye, [1, .9, .2])
    w = M('#fff', 1); cloud((-2.0, 14, 7.2), 1.0, w); cloud((4.2, 14, 7.8), .8, w); ball((0, 22, -1.5), 9, M('#5cbb48', .9), (2.2, 1, .55))

def sprookje():
    ground(0, M('#4a3aa0', .9)); ball((-5, 9, -2), 6, M('#5a46b8', .9), (1.5, 1, .7)); ball((6, 10, -2), 6.5, M('#5140ac', .9), (1.5, 1, .7)); ball((0, 3, -2.3), 3.6, M('#55b56b', .9), (1.7, 1, .9))
    W = M('#ffc3e2', .7, sss=.1); W2 = M('#ffd9ee', .7, sss=.1); rf = M('#ff4f9a', .35, coat=.5); gd = M('#ffcf3a', .25, coat=.5); win = M('#ffe58a', emit=2.2); b = V((0, 2.6, .8))
    box(b+V((0, 0, 1.2)), (3.8, 1.6, 2.6), W, .06); [box(b+V((x, -.6, 2.65)), (.36, .4, .4), W2, .05) for x in (-1.5, -.9, .9, 1.5)]
    for x, h, r in ((-2.1, 3.5, .72), (2.1, 3.5, .72), (0, 5.1, .85), (-1.0, 4.1, .5), (1.0, 4.1, .5)):
        y = .5 if abs(x) in (0, 1.0) else 0
        cone(b+V((x, y, h/2)), r, r*.92, h, W2 if abs(x) != 1 else W); cone(b+V((x, y, h+.05)), r*1.12, r*1.12, .22, W); cone(b+V((x, y, h+.15+r*1.15)), r*1.25, .02, r*2.3, rf); ball(b+V((x, y, h+.2+r*2.35)), .11, gd)
        f = b+V((x+.02, y, h+.2+r*2.35)); poly([(0, 0), (.62, .18), (0, .4)], gd, .04).location = f+V((0, 0, .1)); tube([f, f+V((0, 0, .5))], .03, gd)
        box(b+V((x, y-r*.95, h-.75)), (.27, .12, .5), win, .1)
    box(b+V((0, -.82, .55)), (1.15, .12, 1.4), M('#7a4526', .6), .3); ball(b+V((.3, -.92, .5)), .07, gd)
    [cone((.35*math.sin(k*.9), 1.55-.62*k, 1.06-.03*k-.012*k*k), .50+.05*k, .50+.05*k, .16, M('#e9d3f5', .9)) for k in range(9)]
    ball((-3.1, 12, 8.2), 1.25, M('#fff3b8', emit=.95))
    for x, z, r in ((3.6, 6.6, .42), (-4.2, 4.9, .28), (2.6, 8.2, .24), (-1.7, 8.0, .2), (4.7, 4.6, .24), (-4.6, 7.0, .18)): star((x, 6, z), r, M('#ffdf5a', emit=1.1), rot=rr(-.3, .3))
    for _ in range(50): ball((rr(-9, 9), 14, rr(2, 11)), rr(.02, .055), M('#fff', emit=2), sub=2)
    for x, y, s in ((-3.6, .6, .9), (3.7, .8, 1.0), (-2.9, -1.0, .6), (3.0, -1.2, .6)): tree((x, y, .1), s, M('#3fae7a', .8), M('#6b4030'))

def zee():
    wt = mat('zee', lin('#1f93e2'), .35, bump=.25, bscale=.55); ground(-.1, wt); box((0, 34, -.05), (120, 50, .1), M('#1f86d6', .9), .01); fo = M('#ffffff', .7)
    for y, z, a, h in ((4.0, -.15, .22, '#3ba6ea'), (-2.0, -.45, .16, '#36a3ec'), (-4.6, -.40, .20, '#2390de')):
        n = 60; pts = [(-12+24*i/n, .55+a*math.sin(i*.9+y)) for i in range(n+1)]; q = poly([(-12, -2)]+pts+[(12, -2)][::1], M(h, .2, coat=.4), .5); q.location = (0, y, z)
        tube([(x, y-.05, zz+z+.02) for x, zz in pts], .045, M('#a9dcff', .6))
    # bootje
    p = V((-1.0, 0, .45)); rd = M('#ef3340', .28, coat=.7); wh = M('#fff', .4, coat=.3); wd = M('#b9793f', .6)
    vs, fs = [], []; N = 28; K = 8
    for i in range(N+1):
        t = i/N*2-1; w = 1.0*(1-abs(t)**2.6)**.6+.02; kz = .55*abs(t)**2.4
        for j in range(K+1): a = PI*j/K; vs.append((t*(2.5-.35*math.sin(a)), w*math.cos(a), 1.15+kz-1.25*math.sin(a)**.7*(1-.25*abs(t)**3)))
    for i in range(N):
        for j in range(K): a = i*(K+1)+j; fs.append((a, a+1, a+K+2, a+K+1))
    me = bpy.data.meshes.new('boot'); me.from_pydata(vs, [], fs); [setattr(f, 'use_smooth', True) for f in me.polygons]; o = add(bpy.data.objects.new('boot', me), rd); o.location = p; o.modifiers.new('s', 'SOLIDIFY').thickness = .12
    for j in (0, K): tube([p+V(vs[i*(K+1)+j])+V((0, 0, .03)) for i in range(N+1)], .11, wh)
    box(p+V((-1.2, 0, 1.0)), (.5, 1.5, .1), wd); box(p+V((.9, 0, 1.0)), (.5, 1.5, .1), wd)
    box(p+V((-.3, .1, 1.65)), (1.5, 1.1, 1.3), wh, .15); box(p+V((-.3, .1, 2.38)), (1.8, 1.35, .2), M('#2f8cff', .35, coat=.5), .09); [ball(p+V((x, -.47, 1.8)), .24, M('#7cd0f7', .08, coat=1), (1, .25, 1)) for x in (-.65, .1)]; tube([p+V((-.65, .1, 2.4)), p+V((-.65, .1, 3.0))], .16, rd)
    r0 = p+V((1.5, -.2, 1.2)); r1 = p+V((3.0, -.4, 4.4)); tube([r0, r0.lerp(r1, .55)+V((-.15, 0, .15)), r1], .07, M('#7a4a24'), [1.3, 1, .4]); tube([r1, r1+V((.25, 0, -1.4)), r1+V((.2, -.3, -3.0))], .02, fo); ball(r1+V((.2, -.3, -2.95)), .2, rd)
    # visje dat springt
    f = V((2.75, -2.2, 1.95)); 
    og = M('#ff8a1f', .3, coat=.6); ball(f, .72, og, (1.25, .6, .9), (0, .5, 0)); [tube([f+V((.42*math.cos(a)*.0+x, -.40*math.cos(a), .60*math.sin(a)-x*.5)) for a in [PI*j/8-PI/2 for j in range(9)]], .09, fo) for x in (-.15, .38)]
    poly([(-.1, 0), (-.75, .55), (-.55, 0), (-.75, -.5)], og, .12, bev=.06).location = f+V((-.70, 0, .40)); poly([(-.35, 0), (.3, 0), (-.25, .45)], og, .1, bev=.05).location = f+V((.05, 0, .55))
    ball(f+V((.52, -.36, -.08)), .19, fo); ball(f+V((.58, -.51, -.09)), .11, M('#111', .1, coat=1))
    ball((3.6, 16, 9.3), 1.4, M('#ffdc3a', emit=.95)); w = M('#fff', 1); cloud((-3.2, 14, 7.8), 1.1, w); cloud((1.2, 15, 6.3), .7, w)
    x, y = -4.3, 7.5; ball((x, y, -.6), 1.9, M('#e8cf94', .9), (1.3, 1, .6)); [cone((x, y, .9+.75*k), .72-.07*k, .65-.07*k, .76, rd if k % 2 == 0 else wh, bev=.02) for k in range(5)]; cone((x, y, 4.6), .32, .32, .6, M('#ffe58a', emit=1.4)); cone((x, y, 5.15), .55, .03, .6, rd)

def feest():
    """brede achtergrond voor het startscherm: rustig in het midden, feest aan de randen"""
    gr = [M(h, .95) for h in ('#a5dd6a', '#8fd25c', '#79c750', '#66ba48')]
    for x, y, r, k, sz in ((-14, 34, 16, 0, .55), (13, 36, 17, 0, .52), (0, 26, 15, 1, .42), (-17, 18, 12, 2, .5), (18, 17, 12, 2, .5), (0, 6, 17, 3, .16)): ball((x, y, -2.6), r, gr[k], (1.6, .8, sz), sub=6)
    ground(-.2, gr[3]); tr = M('#8a5a34'); 
    for x, y, z, s in ((-15, 16, 3.0, 1.3), (-12.4, 17, 2.7, 1.0), (14.5, 15, 2.8, 1.4), (11.6, 17, 2.4, 1.0), (-7, 24, 3.2, 1.0), (6.5, 24, 3.2, 1.1), (4.3, 25, 3.3, .8)): tree((x, y, z), s, M(random.choice(['#4fb653', '#5fc35a', '#43a84f']), .85), tr)
    # circustent links, dorp rechts
    p = V((-9.6, 9, .15)); n = 16
    for k in range(n):
        a0, a1 = 2*PI*k/n, 2*PI*(k+1)/n; m = M('#ff4f6d' if k % 2 else '#fff6ea', .7); vs = []
        for r, z in ((2.3, 0), (2.4, 1.7), (2.75, 1.75), (1.2, 2.9), (.05, 4.3)): vs += [(r*math.cos(a), r*math.sin(a), z) for a in (a0, a1)]
        me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(4)]); add(bpy.data.objects.new('t', me), m).location = p
    ball(p+V((0, 0, 4.35)), .16, M('#ffcf3a', .3)); poly([(0, 0), (1.1, .3), (0, .65)], M('#2f8cff'), .05).location = p+V((0, 0, 4.6)); tube([p+V((0, 0, 4.3)), p+V((0, 0, 5.3))], .05, tr)
    for x, y, h, c, r in ((8.0, 12, 1.7, '#ffd98a', '#e0563b'), (10.1, 11.5, 2.0, '#fff1dc', '#5b7fb8'), (12.1, 11, 1.7, '#ff9d86', '#e0563b')):
        box((x, y, .9+h/2), (1.7, 1.6, h), M(c, .85)); q = poly([(-1.05, 0), (1.05, 0), (0, 1.05)], M(r, .7), 1.8); q.location = (x, y, .9+h); [box((x+s*.42, y-.83, 0.9+h*.62), (.42, .08, .48), M('#fff')) for s in (-1, 1)]; box((x, y-.83, 1.3), (.4, .08, .8), M('#7a4a28'))
    w = M('#ffffff', 1, sss=.2)
    for x, z, s in ((-15, 15.5, 1.7), (-5, 17.8, 1.2), (7, 16.4, 1.5), (18, 17.4, 1.8)): cloud((x, 40, z), s*1.25, w)
    for x, z, s, h in ((-9.9, 6.3, .62, '#ff4f9a'), (-9.1, 5.7, .52, '#ffd23f'), (-10.6, 5.5, .5, '#3fbfe8'), (10.1, 6.5, .62, '#9b5de5'), (9.3, 5.8, .52, '#ff8c42'), (10.8, 5.7, .5, '#4cc35b')): balloon((x*.60, -2, z*.78), s*.78, h)
    for _ in range(90):
        x = rr(-9, 9); y = rr(-6, 2); z = 0
        if abs(x) > 3: c = random.choice(['#ff7eb6', '#ffd23f', '#ffffff', '#b98bff']); [ball((x+.07*math.cos(a), y, .62+.07*math.sin(a)), .05, M(c), sub=2) for a in [k*1.257 for k in range(5)]]; ball((x, y-.03, .62), .04, M('#ffb52e'), sub=2)

def goud(): m = mat('goud', lin('#ffbf1f'), .24, coat=.6); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .35; return m
def ster(): star((0, 0, 0), 2.2, goud(), .55).data.bevel_depth = .28
def beker():
    g = goud(); lathe(smooth_prof([(.02, -.3), (.55, -.25), (1.15, .4), (1.4, 1.4), (1.5, 2.2), (1.58, 2.25), (1.42, 2.25), (1.3, 1.5), (.9, .6), (.02, .2)]), g)
    for s in (-1, 1): tube([(s*1.35, 0, 1.9), (s*2.15, 0, 2.0), (s*2.2, 0, 1.0), (s*1.5, 0, .5), (s*.95, 0, .3)], .17, g)
    lathe(smooth_prof([(.28, -.1), (.22, -.7), (.42, -1.1), (.95, -1.25)]), g); cone((0, 0, -1.55), 1.15, 1.05, .6, M('#7a3f22', .4, coat=.6)); star((0, -1.32, 1.35), .55, M('#ff4f9a', .3, coat=.6), .12)
def kroon():
    g = goud(); n = 120; vs, fs = [], []
    for i in range(n):
        a = 2*PI*i/n; h = .55+1.25*abs(1-((i/n*7+.0) % 1)*2)**1.15; vs += [(1.75*math.cos(a), 1.75*math.sin(a), 0), (1.98*math.cos(a), 1.98*math.sin(a), h)]
    for i in range(n): j = (i+1) % n; fs.append((2*i, 2*j, 2*j+1, 2*i+1))
    me = bpy.data.meshes.new('k'); me.from_pydata(vs, [], fs); [setattr(f, 'use_smooth', True) for f in me.polygons]; o = add(bpy.data.objects.new('k', me), g); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .16
    tube([(1.80*math.cos(a), 1.80*math.sin(a), .1) for a in [2*PI*k/24 for k in range(24)]], .19, g, cyclic=True)
    for k in range(7): a = 2*PI*k/7; ball((2.0*math.cos(a), 2.0*math.sin(a), 1.95), .21, M(PARTY[k % 6], .15, coat=1)); b = a+PI/7; ball((1.92*math.cos(b), 1.92*math.sin(b), .42), .17, M(PARTY[(k+2) % 6], .15, coat=1))
def gsm():
    box((0, 0, 0), (2.3, .3, 4.4), M('#2b2f3a', .25, coat=.8), .14); box((0, -.14, 0), (2.08, .08, 4.15), M('#6fd0ff', .3, emit=.55), .04)
    f = M('#fff', .4, emit=.6); star((0, -.24, .35), .72, M('#ffcf2e', .3, emit=.4), .06)
    for k in range(3): ball((-.55+.55*k, -.2, -1.2), .17, M(PARTY[k], .3, emit=.4), (1, .35, 1))
LOS = {'ster': (ster, 5.7, 0, -.10), 'beker': (beker, 5.2, .2, .25), 'kroon': (kroon, 4.9, .95, .30), 'gsm': (gsm, 5.2, 0, .1)}

NIGHT = dict(sun=2.4, suncol=(.80, .78, 1), amb=.9)
S = {'pinata': (pinata, ('#2fb9ea', '#c4f1f4'), {}), 'fiets': (fiets, ('#58b8f7', '#cdefff'), {}), 'ski': (ski, ('#5fb4f5', '#dff3ff'), dict(sun=2.6, amb=.95)),
     'eend': (eend, ('#63c6f7', '#d5f3ff'), {}), 'sprookje': (sprookje, ('#2a1f78', '#9a5fd0', '#a9a2ff'), NIGHT), 'zee': (zee, ('#55b9f7', '#d9f4ff'), {})}
if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'alle' else list(S)+list(LOS)+['feest']; smp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; size = int(sys.argv[4]) if len(sys.argv) > 4 else 480
    os.makedirs(out, exist_ok=True)
    for n in names:
        random.seed(n)
        if n == 'feest': setup(('#57bdf5', '#d6f3ff'), smp, size, size*9//16, cam=(0, -17, 5.0), look=(0, 6, 4.8), lens=34, sun=3.2); feest()
        elif n in LOS:
            f, sc, z, tilt = LOS[n]; setup(('#ffffff', '#ffffff', '#fff3dd'), smp, size, size, cam=(0, -20*math.cos(tilt), z+20*math.sin(tilt)), look=(0, 0, z), sun=3.0, amb=1.3); s = bpy.context.scene
            s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.camera.data.type = 'ORTHO'; s.camera.data.ortho_scale = sc; f()
        else: f, sky, kw = S[n]; setup(sky, smp, size, size, cam=(0, -15.5, 4.3), look=(0, 0, 3.1), lens=56 if n == 'pinata' else 62, **kw); f()
        bpy.context.scene.render.filepath = os.path.abspath(f'{out}/{n}.png'); bpy.ops.render.render(write_still=True)
