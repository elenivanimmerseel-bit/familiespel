# Losse beelden en de straat voor de uitleg op de gsm. Gebruik: python uitbeeld.py los <map> samples | python uitbeeld.py veld-straat uit.png samples breedte
import os
_v = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'velden.py')).read().split("if __name__ == '__main__'")[0]
_s = (('#5fbdf0', '#f3f8e6', '#d6e8f2'), 400, 2.6, 4.0, (1, .88, .68), (48, 0, -44), 1.0, .3, '#e2f1ee', 26, 50)
exec(compile(_v.replace(" 'los': (('#ffffff'", " 'straat': _s, 'los': (('#ffffff'"), 'velden', 'exec'))
def veld_straat():
    # berm tot pixelrij 528, weg van 528 tot 780, dan weer gras (in een vierkant van 900 is dat 176 en 260 op 300)
    D = lambda py: CZ*1600/(py-HOR)-16; y0, y1 = D(780), D(528); H = lambda x, y: (.05*noise.noise(V((x*.6, y*.6, 1)))+.10)*(ss(y1, y1+.4, y)+ss(y0, y0-.3, y))+2.0*ss(20, 38, y)
    terrain(H, lambda x, y, h: mix(mix(lin('#4a7f2c'), lin('#7da63c'), ss(-.5, .5, noise.noise(V((x, y, 2))))), lin('#767c88'), 1 if y0 < y < y1 else 0), -24, 24, -11, 44, 480, .25, 5)
    ok = lambda x, y: 0 if y0-.1 < y < y1+.1 else 1; gras(H, ok, (-9, 9, -10, 16), 90000, .12, .26); bloemen(H, ok, (-8, 8, y1+.2, 14), 70, .2)
    for y in (y0, y1): [box((k*.8, y, .06), (.77, .16, .18), M('#d9d4c8', .9, bump=.4), .03) for k in range(-22, 23)]
    for _ in range(70): y = rr(18, 34); x = rr(-22, 22); inst(LEAF[:3], (x, y, H(x, y)-.05), rr(1.2, 2.0))
    wolk(-6, 50, 12, 2.2); wolk(7, 52, 14, 2.0)
def boom_(): group(lambda: inst(LEAF[:2], (0, 0, 0), .32), (0, 0, 0))
def huisje(c, d): return lambda: group(lambda: house(0, 0, 2.4, 1.8, 1.7, brick(c, c, '#e0c8b2', 5) if c.startswith('#c') else M(c, .85, bump=.4), d), (0, 0, 0), .30)
def hand():
    h = M('#ffd3ae', .55, sss=.35); q = M('#ff8c1a', .8, sheen=.4)
    tube([(0, 0, -.06), (0, .02, -.24), (.01, .05, -.42)], .092, h, [.92, 1, 1.05]); ball((0, -.055, -.055), .055, M('#ffe6d6', .3, coat=.6), (.9, .55, 1.1)); ball((.13, .08, -.56), .225, h, (1.12, .62, 1.05))
    ball((0, 0, -.055), .088, h); ball((-.222, -.09, -.375), .066, h); [ball((.02+k*.115, z, -.40-.02*k), .07, h) for k in (1, 2, 3) for z in (-.09,)]; [ball((.02+k*.115, -.13, -.50-.02*k), .07, h) for k in (1, 2, 3)]
    [tube([(.02+k*.115, .04, -.40-.02*k), (.02+k*.115, -.09, -.40-.02*k), (.02+k*.115, -.13, -.50-.02*k)], .07, h) for k in (1, 2, 3)]; tube([(-.02, .02, -.62), (-.17, -.06, -.50), (-.22, -.09, -.38)], .072, h, [1.2, 1, .9]); tube([(.14, .08, -.72), (.15, .08, -.92)], .17, q, [1, 1.1]); tube([(.14, .08, -.74), (.14, .08, -.78)], .19, M('#ffffff', .8))
def toestel(): box((0, 0, 0), (.92, .12, 1.52), M('#2c2f3d', .25, coat=.8), .06); o = box((0, -.05, 0), (.78, .04, 1.32), M('#fff4d6', .6, emit=.35), .015); box((0, -.075, .70), (.20, .02, .03), M('#555a6e'), .01)
def stok(): tube([(0, 0, -.04), (0, 0, 1.04)], .062, M('#a0632c', .8, bump=.5)); [tube([(0, 0, z), (0, 0, z+.07)], .066, M(c, .7)) for z, c in ((.86, '#ff4f9a'), (.70, '#ffd23f'), (.54, '#3fd2c7'), (.38, '#ff8c1a'))]; [ball((0, 0, z), .063, M('#a0632c', .8)) for z in (-.04, 1.04)]
def fiets():
    f = M('#ff7a1a', .3, coat=.8); zw = M('#2b2d38', .5); a, b, c, d, e = (-.44, 0, -.06), (-.20, 0, .34), (.02, 0, -.06), (.28, 0, .34), (.44, 0, -.06)
    [tube([p, q], .032, f) for p, q in ((a, b), (b, c), (a, c), (c, d), (b, d), (d, e))]; tube([b, (-.22, 0, .47)], .025, zw); ball((-.22, 0, .49), .09, zw, (1.5, .8, .45)); tube([d, (.26, 0, .54)], .025, zw); tube([(.26, 0, .54), (.36, -.05, .56), (.42, -.08, .50)], .028, zw)
    [tube([p, (p[0], -.05, p[2]+0)], .05, zw) for p in (a, e)]; tube([(c[0]+.08*math.cos(t), -.04, c[2]+.08*math.sin(t)) for t in [k*PI/8 for k in range(16)]], .016, zw, cyclic=True)
def wiel(): tube([(.24*math.cos(t), 0, .24*math.sin(t)) for t in [k*PI/20 for k in range(40)]], .036, M('#2b2d38', .7), cyclic=True); tube([(.205*math.cos(t), 0, .205*math.sin(t)) for t in [k*PI/20 for k in range(40)]], .012, M('#d8dde6', .2, coat=.8), cyclic=True); [tube([(0, 0, 0), (.21*math.cos(t), 0, .21*math.sin(t))], .008, M('#d8dde6', .3)) for t in [k*PI/4 for k in range(8)]]; ball((0, 0, 0), .035, M('#d8dde6', .2, coat=.8))
def duim(): h = M('#ffd3ae', .55, sss=.35); ball((0, 0, 0), .15, h, (1.05, .8, 1)); [(tube([(-.09, -.10, -.09+.065*k), (.08, -.14, -.09+.065*k)], .036, h), ball((-.09, -.10, -.09+.065*k), .036, h), ball((.08, -.14, -.09+.065*k), .036, h)) for k in range(4)]
UIT = {'uit-hand': (hand, (-.36, .56, -.98, .08)), 'uit-gsm': (toestel, (-.50, .50, -.80, .80)), 'uit-stok': (stok, (-.10, .10, -.14, 1.14)), 'uit-fiets': (fiets, (-.52, .54, -.18, .66)), 'uit-wiel': (wiel, (-.29, .29, -.29, .29)), 'uit-duim': (duim, (-.2, .2, -.2, .2)),
 'uit-boom': (boom_, (-.55, .55, -.05, 1.15)), 'uit-huis1': (huisje('#e07a5f', '#5a5270'), (-.55, .55, -.05, 1.15)), 'uit-huis2': (huisje('#ffd36a', '#d0553a'), (-.55, .55, -.05, 1.15))}
if game == 'los': LOS.update(UIT); los(list(UIT))
else:
    veld_straat(); S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
