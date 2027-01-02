"""La colla de l'escola: cinc amics inventats, amb les mateixes articulacions que les nenes. Els munta personatges.py.

Nobody real: each one is only a silhouette that can be told from far away. One set of clothes (c), lighter than the sisters.
"""
import bpy
from __main__ import *

AM = {
    # curls · freckles · braids · glasses · spikes
    'rin': dict(de='mir', skin=('#9A6242', '#84503A', '#B5634C'), hair=('#1D1411', '#3E2A22'), top='#FFC93C', top2='#FF9A2E', sleeve='curta', legs='llarga', pants='#3E6BA6', shoe='#E8434A'),
    'pig': dict(de='mar', skin=('#F7C6A4', '#EBA98A', '#F0907E'), hair=('#A8431F', '#E07A3A'), top='#52C46A', top2='#FFFFFF', sleeve='curta', legs='faldilla', pants='#2F7F73', shoe='#FFC93C'),
    'tre': dict(de='mir', skin=('#EDB78C', '#DB9A74', '#EA8673'), hair=('#15110F', '#332A28'), top='#FF7FB2', top2='#FFE0EC', sleeve='llarga', legs='llarga', pants='#5B4A8C', shoe='#FFFFFF'),
    'ull': dict(de='mir', skin=('#F4BF98', '#E5A180', '#EE8A78'), hair=('#B98A45', '#E9C677'), top='#3FA7E8', top2='#FFFFFF', sleeve='curta', legs='curta', pants='#8A7A5C', shoe='#2C568F'),
    'pun': dict(de='mar', skin=('#E2A678', '#CC8862', '#DE7C68'), hair=('#2C1B13', '#59392A'), top='#F0484E', top2='#FFD83D', sleeve='llarga', legs='curta', pants='#33507F', shoe='#52C46A'),
}
RATLLES = {'pig', 'pun'}
# five of them are on screen at once: lighter than the sisters
LLEUGER = {'head': .55, 'hair': .5, 'torso': .5, 'hips': .5, 'armL': .55, 'armR': .55, 'legL': .5, 'legR': .5, 'shinL': .45, 'shinR': .45}


def alleugera(k):
    for ob in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(k + '_')]:
        part = ob.name[len(k) + 1:].split('__')[0]
        if k in RATLLES and part in ('torso', 'armL', 'armR'):
            continue  # the stripes need their edges
        q = LLEUGER.get(part, .62)
        if 'custom_normal' in ob.data.attributes:
            ob.data.attributes.remove(ob.data.attributes['custom_normal'])
        md = ob.modifiers.new('d', 'DECIMATE')
        md.ratio = q
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.clear()
        ob.data = me
        me.set_sharp_from_angle(angle=math.radians(70))


def cap(R, a, galta, pigues):
    sk, sk2, bl = (hexc(c, .52) for c in a['skin'])
    m = M()

    def col(v):
        c = sk
        for s in (1, -1):
            p, _ = on_face(R, s * 40, -17)
            c = mix(bl, c, smooth(.0, .062, (v - p).length) * .55 + .45)
        return c
    m.ell((0, 0, 0), R, col, 48, 32, deform=head_shape(R))
    for s in (1, -1):
        p, n = on_face(R, s * 37, -19)
        m.ell(p - n * .036, (.054 * galta, .040 * galta, .046 * galta), lambda q, p=p, n=n: col(q + p - n * .036), 20, 13)
        m.ell((s * R[0] * .985, .012, -.012), (.022, .034, .042), sk, 16, 11, rot=(0, 0, s * .35))
    p, n = on_face(R, 0, -9)
    m.ell(p + Vector((0, .003, 0)), (.0185, .0185, .0160), sk2, 16, 11)
    m.cap((0, .006, -R[2] * .82), (0, .012, -R[2] * 1.30), .054, .060, sk2, 16)
    m = fuse(m, .0072, 1700, 5)
    for s in (1, -1):
        m.ell((s * R[0] * 1.06, -.004, -.014), (.008, .018, .024), sk2, 8, 6, rot=(0, 0, s * .35))
        if pigues:
            for x, z in ((27, -9), (33, -13), (39, -9), (30, -17), (37, -17), (43, -14)):
                q, n = on_face(R, s * x, z, .001)
                m.ell(q, .0052, hexc('#C77A52', .6), 6, 4)
    return m


def cabell(k, R, head, H0, H1):
    """The hair is what tells them apart."""
    def line(front, temple, clatell=-.30):
        def f(v):
            hl = front - .14 * smooth(0, .75, abs(v.x)) - temple * smooth(.55, 1.0, abs(v.x))
            return min(v.z - hl + smooth(-.35, .35, v.y) * 1.3, (v.z - clatell + .1 * smooth(0, 1, v.y)) * 1.2)
        return f
    lock = lambda q, u, w: mix(H0, H1, .25 + .35 * math.cos(w * TAU * 3) + .35 * u)
    rnd = random.Random(k)
    if k == 'rin':
        m = hair_shell(R, line(.50, .20, -.45), H0, H1, lambda v: 0, thick=.03, back=.01, seg=40, rings=26, groove=0)
        n = 74
        for i in range(n):
            z = 1 - 2 * (i + .5) / n
            a = i * 2.39996
            r = math.sqrt(1 - z * z)
            v = Vector((math.cos(a) * r, math.sin(a) * r, z))
            if line(.58, .10, -.42)(v) < 0:
                continue
            b = .046 + rnd.random() * .016
            m.ell(Vector((v.x * R[0], v.y * R[1], v.z * R[2])) * 1.16, b, mix(H0, H1, rnd.random() * .8), 9, 7)
        return fuse(m, .0095, 2600, 1)
    if k == 'pig':
        m = hair_shell(R, line(.52, .95, -.72), H0, H1, lambda v: math.cos(17 * math.atan2(v.x, -v.y + .2)) * smooth(.15, .5, math.hypot(v.x, v.y)), thick=.034, back=.02, seg=54, rings=34)
        for s in (1, -1):
            m.tube([(s * .120, -R[1] * .70, R[2] * .52), (s * .190, -R[1] * .48, .02), (s * .196, -R[1] * .34, -.11), (s * .150, -R[1] * .46, -.19)], [.020, .034, .034, .008], lock, 10, 12, flat=.7)
        for i in range(5):  # fringe
            x = -.096 + i * .048
            m.tube([(x * .7, -R[1] * .62, R[2] * .84), (x, -R[1] * .90, R[2] * .58), (x * 1.08, -R[1] * .93, R[2] * .38)], [.024, .030, .010], lock, 8, 8, flat=.55)
        m.tube([(-.12, -.01, R[2] * 1.02), (0, -.01, R[2] * 1.16), (.12, -.01, R[2] * 1.02)], [.014, .014], hexc('#52C46A', .4), 8, 12)
        return m
    if k == 'tre':
        gr = lambda v: math.cos(20 * v.y) * .8 - 1.5 * (1 - smooth(0, .05, abs(v.x))) * smooth(-.3, .2, v.z)
        m = hair_shell(R, line(.58, .42, -.58), H0, H1, gr, thick=.018, back=.012, seg=54, rings=34, groove=.007)
        for s in (1, -1):
            for i in range(7):  # the knots of the braid, one over the other
                z = -.075 - i * .047
                r = .040 - i * .0032
                m.ell((s * (.186 - i * .006), .035 - .030 * smooth(0, 6, i), z), (r, r * .9, .034), mix(H0, H1, .25 + .5 * (i % 2)), 10, 7, rot=(0, s * (.5 if i % 2 else -.5), 0))
            m.torus((s * .150, .006, -.400), .020, .010, hexc('#FFD83D', .4), 12, 6)
            m.cap((s * .149, .006, -.405), (s * .146, .004, -.462), .018, .006, H1, 8)
        return m
    if k == 'ull':
        gr = lambda v: math.cos(20 * math.atan2(v.x + .5, -v.y + .6)) * smooth(.1, .5, v.z)
        m = hair_shell(R, line(.60, .30, -.46), H0, H1, gr, thick=.018, back=.006, seg=54, rings=34, groove=.008)
        for i in range(6):  # combed to one side
            x = -.100 + i * .040
            m.tube([(x - .030, -R[1] * .50, R[2] * .92), (x + .006, -R[1] * .86, R[2] * .66), (x + .052, -R[1] * .90, R[2] * .50)], [.022, .030, .008], lock, 8, 8, flat=.6)
        F = hexc('#E8434A', .3)
        for s in (1, -1):
            p, n = on_face(R, s * 23, 0, .026)
            m.torus(p, .056, .0075, F, 20, 6, rot=(math.pi / 2, 0, s * .30))
            m.tube([p + Vector((s * .052, .010, .006)), (s * R[0] * 1.06, -.05, .012), (s * R[0] * 1.05, .02, 0)], [.006, .005], F, 5, 8)
        m.cap((-.022, -R[1] * 1.07, .004), (.022, -R[1] * 1.07, .004), .006, .006, F, 6)
        return m
    m = hair_shell(R, line(.58, .28, -.46), H0, H1, lambda v: 0, thick=.018, back=.006, seg=46, rings=28, groove=0)
    for i in range(44):  # spikes
        z = 1 - 1.35 * (i + .5) / 44
        a = i * 2.39996
        r = math.sqrt(1 - z * z)
        v = Vector((math.cos(a) * r, math.sin(a) * r, z))
        if line(.60, .24, -.36)(v) < .03:
            continue
        p = Vector((v.x * R[0], v.y * R[1], v.z * R[2]))
        up = (v + Vector((.12, -.10, .55))).normalized()
        m.tube([p * .98, p * 1.05 + up * .035, p * 1.05 + up * (.085 + rnd.random() * .03)], [.036, .028, .003], lock, 7, 6)
    return m


def roba(k, a, d):
    """Top, hips, and the colours of arms and legs."""
    T, w, dp = d['torso'], d['w'], d['dp']
    c, c2, pc = hexc(a['top'], .68), hexc(a['top2'], .68), hexc(a['pants'], .75)
    mt = Matrix.Diagonal((1, dp / w, 1, 1))
    n = 16
    prof = [(w * .80, -.030), (w * 1.06, -.036), (w * 1.09, -.026)] + [(w * (1.06 - .10 * smooth(0, T, z)), z) for z in [T * .84 * i / n for i in range(n + 1)]] + [(w * .80, T - .016), (w * .52, T + .006), (w * .44, T + .010), (.02, T)]
    f = (lambda q: c2 if int((q.z + .05) / (T / 7)) % 2 else c) if k in RATLLES else c
    t = M().join(M().lathe(cuts(prof, *([T / 7 * i - .05 for i in range(1, 8)] if k in RATLLES else ())), f, seg=28), mt)
    t.join(M().torus((0, 0, T + .006), w * .46, .009, c2, 20, 6), mt)
    y = -dp * 1.04
    if k == 'rin':  # a sun
        t.ell((0, y, T * .55), (.030, .010, .030), c2, 14, 7)
        for i in range(8):
            u = TAU * i / 8
            t.ell((math.cos(u) * .047, y + .006, T * .55 + math.sin(u) * .047), (.008, .006, .008), c2, 6, 4)
    elif k == 'ull':  # a rocket
        t.ell((0, y, T * .56), (.019, .010, .046), c2, 12, 8)
        t.ell((0, y - .006, T * .60), (.009, .007, .009), hexc('#E8434A', .4), 8, 5)
        for s in (1, -1):
            t.ell((s * .018, y + .004, T * .42), (.010, .007, .016), hexc('#E8434A', .4), 8, 5)
    elif k == 'tre':  # a heart
        cor = [(.0021 * 16 * math.sin(u) ** 3, .0021 * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u))) for u in [TAU * i / 24 for i in range(24)]]
        t.poly(cor, .022, c2, (0, y + .004, T * .56), bevel=.004)
    hp = M().join(M().lathe([(.02, -.062), (w * .62, -.060), (w * .95, -.035), (w * 1.02, .01), (w * .92, .050), (.02, .05)], pc, seg=26), mt)
    if a['legs'] == 'faldilla':
        e = d['thigh'] * .62
        hp.join(M().lathe([(w * .9, .040), (w * 1.10, -.02), (w * 1.62, -.03 - e), (w * 1.60, -.045 - e), (w * 1.05, -.02), (.02, .0)], lambda q: mix(pc, WHITE, .16 + .16 * math.cos(math.atan2(q.y, q.x) * 12)), seg=36), mt)
    return fix(t), fix(hp), c, c2, pc


def build(k):
    a = AM[k]
    d = D[a['de']]
    R, T = d['R'], d['torso']
    sk = hexc(a['skin'][0], .52)
    H0, H1 = hexc(a['hair'][0], .42), hexc(a['hair'][1], .38)
    root = empty(k)
    hips = empty(f'{k}_hips', root, (0, 0, d['hip']))
    torso = empty(f'{k}_torso', hips, (0, 0, .02))
    head = empty(f'{k}_head', torso, (0, 0, T + d['headz'] - .02))
    h = cap(R, a, d['galta'], k == 'pig')
    shell = fix(cabell(k, R, head, H0, H1))
    ao(h, .12, .45, others=[shell])
    ao(shell, .10, .45, others=[h])
    to_object(h, f'{k}_head__c', head, angle=80)
    to_object(shell, f'{k}_hair__c', head, angle=80)
    face(k, R, head, d['brow'], d['eye'], a['hair'][0])
    t, hp, c, c2, pc = roba(k, a, d)
    ao(t, .10, .55), ao(hp, .08, .5)
    to_object(t, f'{k}_torso__c', torso, angle=60)
    to_object(hp, f'{k}_hips__c', hips, angle=60)
    U, L, r = d['up'], d['fo'], d['arm']
    UL, LL, rl = d['thigh'], d['shin'], d['leg']
    for s, tag in ((1, 'L'), (-1, 'R')):
        A = empty(f'{k}_arm{tag}', torso, (s * d['sh'], 0, T - .038))
        empty(f'{k}_fore{tag}', A, (0, 0, -U))
        G = empty(f'{k}_leg{tag}', hips, (s * d['legx'], 0, -.025))
        K = empty(f'{k}_shin{tag}', G, (0, 0, -UL))
        u = M()
        wrist = -U - L * .92
        u.tube([(-s * .004, 0, -U * .22), (0, 0, -U * .40), (0, 0, -U), (0, -.003, -U - L * .45), (0, -.002, wrist - .004)], [r * 1.05, r * 1.02, r * .90, r * .86, r * .66], sk, 14, 20)
        hand(u, wrist, r, s, sk)
        u = fuse(u, .0056, 620, 3)
        if a['sleeve'] == 'curta':
            u.lathe([(r * .8, -U * .56), (r * 1.24, -U * .60), (r * 1.34, -U * .57), (r * 1.32, -U * .2), (r * 1.18, .012), (r * .7, .030), (.004, .034)], c, seg=16)
        else:
            end = -U - L * .80
            zz = [.006 - (.006 - end) * i / 24 for i in range(25)]
            sl = M().lathe([(r * .8, end + .006)] + [(r * (1.26 - .18 * smooth(-U * .6, end, z) + .05 * math.sin(z * 210) * math.exp(-((z + U) / .035) ** 2)) * smooth(.030, -.012, z) ** .5, z) for z in zz][::-1] + [(.004, .012)], (lambda q: c2 if int((-q.z + .05) / .052) % 2 else c) if k in RATLLES else c, seg=16)
            sl.v = [Vector((v.x - s * .016 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
            u.join(fix(sl))
            u.torus((0, 0, end), r * 1.02, r * .24, c2, 16, 6)
        ao(u, .06, .3)
        to_object(u, f'{k}_arm{tag}__c', A, angle=60)
        u, f = M(), M()
        u.tube([(0, 0, 0), (0, 0, -UL * .5), (0, -.003, -UL), (0, .007, -UL - LL * .40), (0, .001, -UL - LL * .98)], [rl * 1.06, rl * .99, rl * .84, rl * .87, rl * .60], sk, 14, 18)
        if a['legs'] == 'llarga':
            end = -UL - LL * .84
            u.lathe([(rl * .7, end)] + [(rl * (1.17 - .12 * smooth(0, -UL, z) + .045 * math.sin(z * 180) * math.exp(-((z + UL) / .035) ** 2)), z) for z in [.012 + (end - .012) * i / 22 for i in range(23)]][::-1] + [(rl * .8, .026), (.004, .032)], pc, seg=18)
        elif a['legs'] == 'curta':
            e = UL * .72
            u.lathe([(rl * .7, -e + .01), (rl * 1.20, -e), (rl * 1.28, -e + .008), (rl * 1.20, -e * .5), (rl * 1.08, .02), (.02, .03)], pc, seg=18)
        fz = -LL - .020
        fl = .078 if a['de'] == 'mar' else .088
        sc = hexc(a['shoe'], .55)
        b = M()
        flat = lambda v: Vector((v.x, v.y, max(v.z, -.45)))
        b.ell((0, -.018 - fl * .46, fz - .006), (.0435, fl * .56, .032), sc, 20, 12, deform=flat)
        b.ell((0, -.018 + fl * .42, fz + .002), (.039, fl * .52, .038), sc, 18, 12, deform=flat)
        b.tube([(0, -.020, fz + .004), (0, .006, fz + .028), (0, .010, fz + .054)], [.034, rl * .80, rl * .80], sc, 14, 7)
        f.join(fuse(b, .0062, 420, 3))
        sole(f, fz, fl, WHITE)
        f.lathe([(rl * .5, fz + .045), (rl * .68, fz + .050), (rl * .71, fz + .084), (rl * .55, fz + .088)], c2 if k != 'ull' else WHITE, seg=14, c=(0, .010, 0))
        laces(f, fz, WHITE if a['shoe'] != '#FFFFFF' else hexc('#FF7FB2', .5), ((-.056, fz + .030), (-.030, fz + .042)))
        ao(u, .07, .35), ao(f, .06, .45)
        to_object(u, f'{k}_leg{tag}__c', G, angle=60)
        to_object(f, f'{k}_shin{tag}__c', K, angle=60)
    alleugera(k)
    return root
