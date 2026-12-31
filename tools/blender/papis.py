"""El papa i la mama, amb les mateixes articulacions que les nenes. Els munta personatges.py.

Two outfits: e = good weather, m = mountain. No names, no real faces: only hair, beard and clothes.
"""
from __main__ import *

JEANS, JEANS2 = hexc('#41648F', .75), hexc('#5F84AF', .78)
SHOE = hexc('#F5F3EE', .5)
DP = {
    'pap': dict(hip=.735, thigh=.340, shin=.318, torso=.430, headz=.212, R=(.182, .178, .204), sh=.172, up=.225, fo=.205, leg=.063, arm=.044, legx=.078, eye=(.0275, .0345), brow=.0125),
    'mam': dict(hip=.700, thigh=.325, shin=.300, torso=.385, headz=.206, R=(.180, .172, .196), sh=.150, up=.200, fo=.185, leg=.057, arm=.035, legx=.070, eye=(.0305, .0390), brow=.0085),
}
W = {'pap': (.158, .106), 'mam': (.124, .088)}


def cap_mesh(pap, R):
    """Head: longer face than the girls, and for him a short beard painted on the skin."""
    m = M()
    B = hexc('#5B4334', .62)

    def col(v):
        c = SKIN
        for s in (1, -1):
            p, _ = on_face(R, s * 40, -14)
            c = mix(BLUSH, c, smooth(.0, .055, (v - p).length) * .35 + (.72 if pap else .60))
        if pap:
            x, y, z = v.x / R[0], v.y / R[1], v.z / R[2]
            front = smooth(.32, -.05, y)
            jaw = smooth(-.30, -.48, z + .42 * max(0, abs(x) - .45) * -1.3)
            lip = (1 - smooth(.10, .20, abs(z + .45))) * (1 - smooth(.20, .34, abs(x))) * (1 if y < 0 else 0)
            lip *= smooth(-.44, -.40, z)
            c = mix(c, B, front * max(jaw, lip) * .62)
        return c
    m.ell((0, 0, 0), R, col, 72, 52, deform=head_shape(R))
    if pap:  # a firmer jaw
        m.ell((0, -R[1] * .16, -R[2] * .64), (R[0] * .62, R[1] * .60, R[2] * .36), col, 40, 24)
    for s in (1, -1):
        m.ell((s * R[0] * .985, .012, -.012), (.022, .036, .046), SKIN, 20, 14, rot=(0, 0, s * .35))
    p, n = on_face(R, 0, -8)
    k = 1.22 if pap else 1.02
    m.ell(p + Vector((0, .004, 0)), (.0185 * k, .021 * k, .0175 * k), SKIN2, 20, 14)
    m.cap((0, .006, -R[2] * .80), (0, .014, -R[2] * 1.32), .062 if pap else .050, .068 if pap else .054, SKIN2, 20)
    m = fuse(m, .0062, 2500, 5, paint=lambda q, _: SKIN2 if (q - p).length < .022 * k or q.z < -R[2] * 1.0 else col(q))
    for s in (1, -1):
        m.ell((s * R[0] * 1.06, -.004, -.014), (.008, .020, .027), SKIN2, 10, 8, rot=(0, 0, s * .35))
        if not pap:
            m.ell((s * R[0] * 1.06, -.010, -.056), .0085, GOLD, 10, 8)
    return m


def hair_pap(R):
    """Short and dark, a little longer and combed to one side in front."""
    H0, H1 = hexc('#17100D', .45), hexc('#3B2A21', .40)

    def line(v):
        return (v.z - .57 - .06 * smooth(.1, .5, abs(v.x)) + .52 * smooth(-.62, -.22, v.y) + .52 * smooth(.02, .55, v.y)) * 1.3

    def gr(v):
        return math.cos(26 * math.atan2(v.x + .3, -v.y + .6)) * smooth(.2, .6, v.z)
    shell = hair_shell(R, line, H0, H1, gr, thick=.012, back=.004, groove=.004)
    lock = lambda q, u, w: mix(H0, H1, .25 + .35 * math.cos(w * TAU * 3) + .35 * u)
    rnd = random.Random(4)
    for k in range(10):
        x = -.105 + k * .021
        z = R[2] * (.80 - 5.2 * x * x)
        y = -R[1] * (.66 - 6 * x * x)
        L = .040 + rnd.random() * .012
        shell.tube([(x - .010, y + .070, z + .022), (x - .002, y + .012, z + .026), (x + .010, y - .016, z + .012 + L * .3)], [.024, .022, .008], lock, 10, 10, flat=.7)
    return shell


def hair_mam(R, head):
    """Long, parted in the middle, light brown that turns blonde."""
    H0, H1, TIP = hexc('#5E3F27', .42), hexc('#A77A4A', .38), hexc('#E4BE82', .38)

    def line(v):
        hl = .66 - .26 * smooth(0, .75, abs(v.x)) - .72 * smooth(.60, 1.0, abs(v.x))
        return v.z - hl + smooth(-.55, .2, v.y) * 1.9

    def gr(v):
        an = math.atan2(v.x, -v.y + .25)
        return math.cos(18 * an) * smooth(.15, .5, math.hypot(v.x, v.y)) - 1.6 * (1 - smooth(0, .045, abs(v.x))) * smooth(-.4, .2, -v.y)
    shell = hair_shell(R, line, H0, H1, gr, thick=.024)

    def lock(q, u, w):
        return mix(mix(H0, H1, .42 + .45 * math.cos(w * TAU * 4)), TIP, smooth(.18, .9, u) * .95)
    for s in (1, -1):
        shell.tube([(s * .018, -R[1] * .66, R[2] * .80), (s * .120, -R[1] * .74, R[2] * .50), (s * .182, -R[1] * .56, -.01), (s * .180, -R[1] * .48, -.140), (s * .158, -R[1] * .56, -.250)], [.018, .030, .037, .040, .034], lock, 16, 22, flat=.75, groove=4, depth=.12, twist=1.4 * s)
        shell.tube([(s * .158, -R[1] * .56, -.230), (s * .128, -R[1] * .78, -.330), (s * .118, -R[1] * .74, -.430)], [.036, .034, .007], lambda q, u, w: lock(q, .55 + .45 * u, w), 14, 12, flat=.7, groove=4, depth=.12, twist=1.0 * s)
    back = M()
    for k in range(9):
        a = math.radians(-100 + 25 * k)
        sx, cy = math.sin(a), math.cos(a)
        wv = .013 if k % 2 else -.013
        L = -.415 - .045 * math.cos(a) - (.02 if k % 2 else 0)
        pts = [(sx * R[0] * .86, .03 + cy * R[1] * .78, .07), (sx * R[0] * 1.02, .035 + cy * R[1] * .98, -.05), (sx * R[0] * .98 + wv, .035 + cy * R[1] * .95, -.18), (sx * R[0] * .92 - wv, .03 + cy * R[1] * .90, -.30), (sx * R[0] * .80 + wv, .025 + cy * R[1] * .88, L)]
        back.tube([Vector(p) - Vector((0, .05, 0)) for p in pts], [.040, .058, .060, .048, .010], lock, 14, 17, groove=4, depth=.10, twist=1.0)
    back = fuse(back, .0068, 1900, 1)
    ao(back, .10, .6)
    to_object(back, 'mam_melena__c', empty('mam_melena', head, (0, .05, 0)), angle=60)
    return shell


def glasses(R, up):
    """Sunglasses: hers rest on the hair."""
    m = M()
    B, L = hexc('#1B1A1E', .25), hexc('#3A3040', .08)
    for s in (1, -1):
        m.poly([(s * (.050 + .042 * math.cos(a)), .030 * math.sin(a) * (1 if math.sin(a) > 0 else 1.25)) for a in [TAU * i / 18 for i in range(18)]], .013, B, bevel=.004)
        m.poly([(s * (.050 + .034 * math.cos(a)), .023 * math.sin(a) * (1 if math.sin(a) > 0 else 1.25)) for a in [TAU * i / 18 for i in range(18)]], .017, L, bevel=.003)
        m.tube([(s * .090, .002, .006), (s * .135, .055, .004), (s * .146, .130, -.012)], [.0055, .0045], B, 6, 8)
    m.tube([(-.012, -.002, .008), (0, -.004, .012), (.012, -.002, .008)], [.0045, .0045], B, 6, 5)
    out = M()
    out.join(fix(m), Matrix.Translation(up) @ Matrix.Rotation(math.radians(-38), 4, 'X') @ Matrix.Scale(1.18, 4))
    return out


def tors(pap, o, d):
    T = d['torso']
    w, dp = W['pap' if pap else 'mam']
    sy = dp / w
    mt = Matrix.Diagonal((1, sy, 1, 1))
    t = M()
    if pap and o == 'e':  # light grey T-shirt
        c = hexc('#B4B9C1', .75)
        f = lambda z: 1 + .012 * math.sin(z * 90) * smooth(.14, .02, z)
        prof = [(w * .78, -.060), (w * 1.02, -.066), (w * 1.05, -.056)] + [(w * (.95 + .08 * smooth(.10, .34, z) + .08 * smooth(.08, -.02, z)) * f(z), z) for z in [i * .02 for i in range(17)]] + [(w * .99, T - .055), (w * .82, T - .020), (w * .52, T + .008), (w * .42, T + .010), (.02, T)]
        t.join(M().lathe(prof, c, seg=40), mt)
        t.join(M().torus((0, 0, T + .008), w * .455, .010, hexc('#B4B9C0', .72), 26, 8), mt)
    elif pap:  # black puffer jacket, open collar over a grey T-shirt
        A, C = hexc('#22242B', .42), hexc('#B4B9C1', .75)
        n, z0, tot = 6, -.075, T + .075
        prof = [(w * .82, z0)]
        for i in range(n):
            a, b = z0 + tot * i / n, z0 + tot * (i + 1) / n
            k = w * (1.17 + .03 * math.sin(i)) * (1 if i < n - 1 else .97)
            if i == n - 1:
                prof += [(k * .94, a + .006), (k * .97, a + .026), (k * .84, a + .052), (k * .56, b + .004)]
            else:
                prof += [(k * .93, a + .006), (k, a + .022), (k * 1.005, (a + b) / 2), (k, b - .022), (k * .93, b - .006)]
        prof += [(w * .50, T + .030), (w * .54, T + .050), (w * .50, T + .064), (w * .40, T + .050), (.02, T + .016)]
        t.join(M().lathe(prof, A, seg=40), mt)
        t.box((0, -dp * 1.185, T * .40), (.012, .014, T * .86), hexc('#0F1014', .35), .004)
        t.ell((0, -dp * 1.25, T * .80), (.007, .006, .014), hexc('#B9BEC8', .25), 8, 6)
        t.join(panel(w, sy, -20, 20, T - .050, T + .020, 1.13, .60, .012, C, 8))
        for s in (1, -1):
            t.tube([(s * .092, -dp * 1.06, .010), (s * .104, -dp * 1.02, .085)], [.0045, .0045], hexc('#0F1014', .35), 6, 5)
    else:
        c = hexc('#5B4036', .68) if o == 'e' else hexc('#1F2026', .55)
        prof = [(w * .74, -.034), (w * 1.05, -.040), (w * 1.08, -.028), (w * 1.02, .02), (w * .93, .06), (w * .85, .11), (w * .83, .15), (w * .90, .21), (w * 1.0, .262), (w * .98, .295), (w * .90, T - .050), (w * .70, T - .018), (w * .44, T + .002), (.02, T + .004)]
        t.join(M().lathe(prof, c, seg=40), mt)
        if o == 'e':  # round neckline with thin necklaces
            t.join(panel(w, sy, -30, 30, T - .046, T - .002, .93, .60, .006, SKIN, 12))
            for k, z in ((.90, T - .052), (.78, T - .030)):
                t.join(M().tube([(math.sin(a) * w * k * .72, -math.cos(a) * w * k * 1.04, z + .030 * (1 - math.cos(a))) for a in [math.radians(q) for q in range(-60, 61, 15)]], [.0024, .0024], GOLD, 5, 14), mt)
            t.ell((0, -dp * .955 - .006, T - .058), (.006, .004, .008), GOLD, 8, 6)
        else:  # zip and high collar
            t.join(M().lathe([(w * .46, T - .02), (w * .50, T + .012), (w * .48, T + .046), (w * .42, T + .048), (w * .38, T + .01)], c, seg=30), mt)
            t.tube([(0, -dp * 1.0, .0), (0, -dp * .90, .13), (0, -dp * 1.02, .255), (0, -dp * .72, T - .02), (0, -dp * .50, T + .040)], [.0036, .0036], hexc('#8D929C', .3), 6, 18)
            t.ell((0, -dp * .60, T + .016), (.006, .006, .012), hexc('#C9CED8', .2), 8, 6)
    return t, w, dp


def malucs(pap, w, dp):
    hp = M()
    k = .90 if pap else .97
    hp.join(M().lathe([(.02, -.098), (w * .50 * k, -.094), (w * .80 * k, -.066), (w * .96 * k, -.024), (w * 1.0 * k, .015), (w * .90 * k, .050), (w * .78 * k, .066), (.02, .06)], JEANS, seg=36), Matrix.Diagonal((1, dp / w * 1.03, 1, 1)))
    hp.join(M().torus((0, 0, .046), w * .89 * k, .010, hexc('#5A3A26', .5) if pap else JEANS2, 30, 8), Matrix.Diagonal((1, dp / w * 1.03, 1, 1)))
    return fix(hp)


def brac(pap, o, s, d):
    u = M()
    U, L, r = d['up'], d['fo'], d['arm']
    wrist = -U - L * .92
    skin = M()
    skin.tube([(-s * .010, 0, -.040), (0, 0, -U * .35), (0, 0, -U), (0, -.004, -U - L * .40), (0, -.002, wrist - .004)], [r * .95, r * 1.04, r * .92, r * .92, r * .64], SKIN, 22, 30)
    hand(skin, wrist, r * (.98 if pap else 1.0), s, SKIN)
    u.join(fuse(skin, .0056, 950, 3))
    if o == 'e':
        c = hexc('#B4B9C1', .75) if pap else hexc('#5B4036', .68)
        e = U * (.66 if pap else .52)
        u.lathe([(r * .8, -e + .008), (r * 1.26, -e), (r * 1.34, -e + .010), (r * 1.30, -e * .5), (r * 1.20, .010), (r * .74, .034), (.004, .038)], c, seg=22)
        if pap and s > 0:  # watch
            u.torus((0, 0, wrist + .030), r * .80, .008, hexc('#2B2C33', .4), 16, 8)
            u.ell((r * .86, 0, wrist + .030), (.008, .019, .019), hexc('#E9EBEF', .2), 12, 8)
    else:
        end = -U - L * .86
        c = hexc('#22242B', .42) if pap else hexc('#1F2026', .55)
        puff = (lambda z: .12 * abs(math.sin((z - .02) / .072 * math.pi)) ** .6 - .04) if pap else (lambda z: .03 * math.sin(z * 180) * math.exp(-((z + U) / .04) ** 2))
        k = 1.14 if pap else 1.0
        zz = [.006 - (.006 - end) * i / 44 for i in range(45)]
        prof = [(r * k * (1.26 - .26 * smooth(-U * .5, end, z) + puff(z)) * smooth(.034, -.014, z) ** .5, z) for z in zz]
        sl = M().lathe([(r * .7, end + .006)] + prof[::-1] + [(.004, .012)], c, seg=20)
        sl.v = [Vector((v.x - s * .022 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
        u.join(fix(sl))
        u.torus((0, 0, end), r * k * .90, r * .22, c, 18, 8)
    return u


def cama(pap, d):
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    end = -U - L * .90
    fold = lambda z: .045 * math.sin(z * 150) * math.exp(-((z + U) / .040) ** 2) + .04 * math.sin(z * 170) * smooth(end + .07, end, z)
    wide = 1.04 if pap else .98
    prof = [(r * wide * (1.16 - .28 * smooth(0, -U, z) + .05 * smooth(-U - .05, end, z) + fold(z)), z) for z in [.012 + (end - .012) * i / 40 for i in range(41)]]
    u.lathe([(r * .6, end + .004)] + prof[::-1] + [(r * .8, .028), (.004, .034)], lambda q: mix(JEANS2, JEANS, smooth(.0, .035, abs(q.x)) if q.y < 0 else 1), seg=22)
    u.torus((0, 0, end + .004), prof[-1][0] * .98, .006, JEANS2, 20, 6)
    fz = -L - .022
    fl = .112 if pap else .098
    shoe(f, fz, fl, r * .92, SHOE, SHOE, hexc('#DAD6CE', .55), .056)
    sole(f, fz, fl, hexc('#FFFFFF', .5), hexc('#CFCAC0', .6), .052, .028)
    laces(f, fz, hexc('#E6E2DA', .5), ((-.070, fz + .026), (-.050, fz + .034), (-.030, fz + .044)))
    if pap:  # three dark stripes
        for s in (1, -1):
            for k in range(3):
                f.tube([(s * .046, -.036 + k * .017, fz - .012), (s * .041, -.022 + k * .017, fz + .022)], [.0045, .0040], hexc('#24262E', .5), 6, 5, flat=.6)
    return u, f


def build(p):
    d, pap = DP[p], p == 'pap'
    R, T = d['R'], d['torso']
    root = empty(p)
    hips = empty(f'{p}_hips', root, (0, 0, d['hip']))
    torso = empty(f'{p}_torso', hips, (0, 0, .02))
    head = empty(f'{p}_head', torso, (0, 0, T + d['headz'] - .005))
    h = cap_mesh(pap, R)
    shell = soft_hair(hair_pap(R) if pap else hair_mam(R, head), R, 3000 if pap else 4200)
    if not pap:
        shell.join(glasses(R, (0, -R[1] * .72, R[2] * .86)))
    ao(h, .12, .45, others=[shell])
    ao(shell, .10, .45, others=[h])
    to_object(h, f'{p}_head__c', head, angle=80)
    to_object(shell, f'{p}_hair__c', head, angle=80)
    face(p, R, head, d['brow'], d['eye'], '#1F1613' if pap else '#7A5636')
    for o in 'em':
        t, w, dp = tors(pap, o, d)
        fix(t)
        ao(t, .10, .55)
        to_object(t, f'{p}_torso__{o}', torso, angle=60)
    hp = malucs(pap, w, dp)
    ao(hp, .08, .5)
    to_object(hp, f'{p}_hips__c', hips, angle=60)
    for s, tag in ((1, 'L'), (-1, 'R')):
        A = empty(f'{p}_arm{tag}', torso, (s * d['sh'], 0, T - .048))
        empty(f'{p}_fore{tag}', A, (0, 0, -d['up']))
        G = empty(f'{p}_leg{tag}', hips, (s * d['legx'], 0, -.030))
        K = empty(f'{p}_shin{tag}', G, (0, 0, -d['thigh']))
        for o in 'em':
            u = brac(pap, o, s, d)
            ao(u, .06, .3)
            to_object(u, f'{p}_arm{tag}__{o}', A, angle=60)
        u, f = cama(pap, d)
        ao(u, .07, .35), ao(f, .06, .45)
        to_object(u, f'{p}_leg{tag}__c', G, angle=60)
        to_object(f, f'{p}_shin{tag}__c', K, angle=60)
    return root


def shots(folder):
    mine = {'pap': -.32, 'mam': .30}
    for k, x in mine.items():
        bpy.data.objects[k].location.x = x
    others = [ob for ob in bpy.data.objects if ob.type == 'MESH' and ob.name[:3] not in mine]
    for ob in others:
        ob.hide_render = True
    for o in 'em':
        for ob in bpy.data.objects:
            if ob.name[:3] in mine and ob.name[-3:] in ('__e', '__m'):
                ob.hide_render = not ob.name.endswith('__' + o)
        render(f'{folder}/papis_{o}.png', (0, 0, .82), 5.6, (1000, 1100), az=14, el=6, lens=95)
        if o == 'e':
            render(f'{folder}/papis_cara.png', (0, 0, 1.36), 3.0, (1300, 760), az=-10, el=2, lens=95)
        else:
            render(f'{folder}/papis_back.png', (0, 0, .82), 5.6, (900, 1000), az=155, el=10, lens=95)
    for ob in others:
        ob.hide_render = False
    for ob in bpy.data.objects:
        if ob.name[:3] in mine:
            ob.hide_render = True
