"""L'avi i la iaia, amb les mateixes articulacions que els papis. Els munta personatges.py.

Two outfits: e = good weather, m = at home and mountain. No names, no real faces: only hair, beard, glasses and clothes.
"""
from __main__ import *

SK, SK2 = hexc('#E6A67E', .54), hexc('#D88C6E', .54)
SI, SI2 = hexc('#F0BC98', .54), hexc('#E2A184', .54)
DT = {
    'avi': dict(hip=.750, thigh=.347, shin=.325, torso=.436, headz=.214, R=(.180, .177, .206), sh=.180, up=.227, fo=.207, leg=.063, arm=.046, legx=.082, eye=(.0265, .0315), brow=.0150),
    'iai': dict(hip=.655, thigh=.303, shin=.282, torso=.376, headz=.204, R=(.179, .172, .190), sh=.154, up=.196, fo=.180, leg=.060, arm=.040, legx=.072, eye=(.0285, .0345), brow=.0085),
}
WT = {'avi': (.163, .122), 'iai': (.137, .108)}
SAND, SAND2 = hexc('#DCCBA6', .8), hexc('#C7B48D', .8)
DENIM, DENIM2 = hexc('#4A6585', .8), hexc('#6C87A5', .8)
JEAN, JEAN2 = hexc('#2F5688', .78), hexc('#5179AC', .8)
WHITE, STRIPE = hexc('#F7F8FA', .75), hexc('#6E93C4', .75)
LILA, LILA2, LACE = hexc('#AFBBDD', .78), hexc('#94A2CB', .78), hexc('#FBF7F0', .7)
NEGRE, ROSA = hexc('#1C1B21', .6), hexc('#B98C92', .7)
INK = hexc('#25252B', .7)
FRAME = hexc('#2A2022', .25)


def cap_mesh(el, R):
    """Head with cheeks, ears and nose; she wears pearls."""
    m = M()
    A, B = (SK, SK2) if el else (SI, SI2)

    def col(v):
        c = A
        for s in (1, -1):
            p, _ = on_face(R, s * 40, -14)
            c = mix(BLUSH, c, smooth(.0, .055, (v - p).length) * .36 + (.70 if el else .62))
        if el:  # the chin belongs to the beard
            z = v.z / R[2]
            c = mix(c, hexc('#EDE9E3', .7), smooth(-.60, -.68, z) * smooth(.25, .05, v.y / R[1]))
        return c
    m.ell((0, 0, 0), R, col, 64, 46, deform=head_shape(R))
    m.ell((0, -R[1] * .14, -R[2] * .64), (R[0] * .60, R[1] * .62, R[2] * .38), col, 36, 22)
    e = 1.2 if el else 1.05
    for s in (1, -1):
        m.ell((s * R[0] * .985, .012, -.012), (.023 * e, .036 * e, .047 * e), A, 20, 14, rot=(0, 0, s * .45))
    p, n = on_face(R, 0, -8)
    k = 1.30 if el else 1.08
    m.ell(p + Vector((0, .004, 0)), (.0185 * k, .021 * k, .0175 * k), B, 20, 14)
    m.cap((0, .006, -R[2] * .80), (0, .014, -R[2] * 1.32), .064 if el else .053, .070 if el else .058, B, 20)
    m = fuse(m, .0064, 2400, 5, paint=lambda q, _: B if (q - p).length < .022 * k or q.z < -R[2] * (1.10 if el else 1.02) else col(q))
    for s in (1, -1):
        m.ell((s * R[0] * 1.07, -.006, -.014), (.008, .021, .028), B, 10, 8, rot=(0, 0, s * .45))
        if not el:
            m.ell((s * R[0] * 1.07, -.010, -.060), .0105, hexc('#FFFBF2', .15), 12, 9)
    return m


def beard(R):
    """Short white beard with moustache, darker by the mouth."""
    B0, B1 = hexc('#A39D97', .7), hexc('#F4F1EC', .7)

    def line(v):
        x = abs(v.x)
        jaw = -.27 - .10 * smooth(.22, .46, x) + .62 * smooth(.62, .97, x) - v.z
        hole = (math.hypot(v.x / .30, (v.z + .485) / .125) - 1) * .22
        return min(jaw, hole if v.y < 0 else 9, (.10 - v.y) * .8, (v.z + 1.4) * 1.2)
    gr = lambda v: math.sin(v.x * 46 + 3 * math.sin(v.z * 20)) * math.sin(v.z * 38 + v.x * 9) * .8
    b = hair_shell(R, line, B0, B1, gr, thick=.0115, back=0, seg=96, rings=60, groove=.0035)

    def paint(q, c):
        x, z = abs(q.x) / R[0], q.z / R[2]
        return mix(c, B0, smooth(.42, .18, x) * smooth(-.66, -.50, z) * .75)
    b.c = [mix(paint(v, c), B1, .25) for v, c in zip(b.v, b.c)]
    return b


def hair_avi(R):
    """Grey, short, combed back; the forehead is high."""
    H0, H1, W = hexc('#5F5C5A', .5), hexc('#A8A4A0', .45), hexc('#DEDBD6', .5)

    def line(v):
        x = abs(v.x)
        return (v.z - .66 + .22 * smooth(.30, .0, x) * 0 - .10 * smooth(.12, .40, x) * smooth(.75, .45, x) + .58 * smooth(-.62, -.20, v.y) + .56 * smooth(.02, .55, v.y)) * 1.3
    gr = lambda v: math.cos(30 * math.atan2(v.x + .12, -v.y + 1.1)) * smooth(.2, .6, v.z) + .3 * math.sin(v.y * 30)
    sh = hair_shell(R, line, H0, H1, gr, thick=.013, back=.005, groove=.0045)
    sh.c = [mix(c, W, smooth(.50, .10, v.z / R[2]) * smooth(.58, .86, abs(v.x) / R[0]) * .85) for v, c in zip(sh.v, sh.c)]
    return sh


def glasses(R):
    """Thin dark frames."""
    g = M()
    for s in (1, -1):
        pts = []
        for i in range(17):
            a = TAU * i / 16
            c, n = math.cos(a), math.sin(a)
            k = (abs(c) ** 4 + abs(n) ** 4) ** -.25
            pts.append(on_face(R, s * (24 + 15.5 * c * k), -1 + 10 * n * k, .031 - .006 * abs(c))[0])
        g.tube(pts, [.0036, .0036], FRAME, 6, 34, cap=False)
        a, _ = on_face(R, s * 39, 4, .028)
        g.tube([a, (s * R[0] * 1.02, -R[1] * .45, .020), (s * R[0] * .97, .004, .022)], [.0034, .0034], FRAME, 6, 9)
    g.tube([on_face(R, x, 1.5 + (1 - abs(x) / 9) * 1.5, .034)[0] for x in (-9, 0, 9)], [.0034, .0034], FRAME, 6, 6)
    return g


def gorra(R):
    """Worn denim cap."""
    m = M()
    C, D = hexc('#3F5F84', .85), hexc('#2E4868', .85)

    def sh(v):
        z = max(v.z, 0)
        return Vector((v.x, v.y * 1.02, z))
    m.ell((0, .010, .088), (R[0] * 1.06, R[1] * 1.11, R[2] * .76), lambda q: mix(C, D, smooth(.25, 0, abs(math.sin(3 * math.atan2(q.x, -q.y)))) * .7 + .25 * (noise.noise(q * 30) + .2)), 44, 20, deform=sh)
    m.torus((0, .010, .091), R[0] * 1.045, .0065, D, 44, 6, sy=R[1] * 1.11 / (R[0] * 1.06))
    m.ell((0, .010, .088 + R[2] * .76), (.012, .012, .007), D, 10, 6)
    # the peak, bent down at the sides
    vs, fs, n = [], [], 18
    for t in (0, .008):
        for j in range(5):
            for i in range(n + 1):
                a = (i / n - .5) * 2.05
                r = R[1] * 1.06 + .086 * j / 4 * math.cos(a * .78) ** .6
                x, y = math.sin(a) * (R[0] * 1.03 + .020 * j / 4), -math.cos(a) * r
                vs.append((x, y, .098 - t - .010 * (j / 4) - .7 * x * x * (.3 + j / 4)))
    w = n + 1
    for j in range(4):
        for i in range(n):
            q = [j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i]
            fs += [q, [5 * w + k for k in q[::-1]]]
    for i in range(n):
        fs.append([4 * w + i, 4 * w + i + 1, 9 * w + i + 1, 9 * w + i])
    m.add(vs, fs, D)
    m.ell((0, -R[1] * 1.055, .142), (.034, .007, .017), hexc('#E9EEF2', .8), 18, 8, rot=(-.30, 0, 0))
    return m


def hair_iaia(R):
    """Short, full and combed to one side, copper with golden lights."""
    H0, H1 = hexc('#6E3A20', .42), hexc('#C98B4C', .36)
    part = Vector((.52, -.34, .78)).normalized()

    def line(v):
        x = abs(v.x)
        hl = .56 - .10 * v.x - .10 * smooth(.3, .8, x) - .42 * smooth(.72, .98, x)
        front = v.z - hl + smooth(-.34, .22, v.y) * 1.2
        return min(front, (v.z + .50 + .16 * smooth(0, 1, v.y)) * 1.2)

    def gr(v):
        u = part.cross(Vector((0, 0, 1))).normalized()
        w = part.cross(u)
        q = v - part
        return math.cos(19 * math.atan2(q.dot(w), q.dot(u))) * smooth(.15, .6, q.length)
    sh = hair_shell(R, line, H0, H1, gr, thick=.034, back=.016, groove=.009)
    lock = lambda q, u, w: mix(H0, H1, .30 + .42 * math.cos(w * TAU * 4) + .25 * math.sin(u * 3.1))
    top = Vector((part.x * R[0], part.y * R[1], part.z * R[2])) * 1.16
    # the fringe crosses the forehead to her right
    for k, (x, y, z) in enumerate(((-.020, .93, .66), (-.070, .90, .60), (-.118, .78, .50), (-.158, .56, .36), (-.182, .30, .18))):
        e = Vector((x, -R[1] * y * 1.06, R[2] * z))
        mid = (top + e) / 2
        mid = mid.normalized() * (R[2] * 1.20)
        sh.tube([top, mid + Vector((.012, 0, .004 + .004 * k)), e, e + Vector((-.016, .016, -.030))], [.012, .034, .027, .005], lock, 10, 14, flat=.55, groove=3, depth=.12)
    for k, (x, y, z) in enumerate(((.150, .62, .44), (.182, .36, .20), (.190, .06, .04))):
        e = Vector((x, -R[1] * y * 1.05, R[2] * z))
        sh.tube([top, (top + e) * .56 + Vector((.014, 0, .004)), e, e + Vector((-.004, .018, -.030))], [.012, .028, .024, .005], lock, 10, 12, flat=.55, groove=3, depth=.12)
    # crown, brushed back
    for k in range(7):
        a = -1.0 + k * .33
        e = Vector((math.sin(a) * R[0] * .95, R[1] * (.62 + .3 * math.cos(a)), R[2] * .52))
        sh.tube([top * .98, (top + e).normalized() * R[2] * 1.19, e, e + Vector((0, -.004, -.050))], [.012, .036, .034, .006], lock, 10, 12, flat=.6, groove=3, depth=.12)
    return sh


def paisley(q):
    """Blues, wine and cream in drops, like her summer trousers."""
    d, p = noise.voronoi(Vector((q.x * 10, q.y * 10, q.z * 8)))[:2]
    k = int(abs(math.sin(p[0].x * 12.9 + p[0].y * 78.2 + p[0].z * 37.7)) * 4375.5) % 5
    c = [hexc(h, .8) for h in ('#41619A', '#7C9BC6', '#A85B72', '#E7DCC8', '#54457C')][k]
    return mix(mix(hexc('#F1E9DB', .8), c, smooth(.06, .16, d[1] - d[0])), hexc('#EFE3CF', .8), smooth(.17, .08, d[0]))


def swirl(q, T):
    """White and pink brush strokes on black."""
    a = math.atan2(q.x, -q.y)
    u = q.z / T
    c = NEGRE
    if q.y < .02:
        c = mix(WHITE, c, smooth(.10, .20, abs(a - .15 - 1.1 * math.sin(u * 3.0 - .9)) + .25 * smooth(.9, .2, u) * 0))
        c = mix(ROSA, c, smooth(.13, .24, abs(a + .62 - .22 * math.sin(u * 5))))
    return c


def tors(el, o, d):
    T = d['torso']
    w, dp = WT['avi' if el else 'iai']
    mt = Matrix.Diagonal((1, dp / w, 1, 1))
    t = M()
    if el:
        belly = lambda z: .035 * math.exp(-((z - .09) / .10) ** 2)
        prof = [(w * .78, -.060), (w * 1.02, -.068), (w * 1.06, -.056)] + [(w * (.98 + .08 * smooth(.12, .34, z) + belly(z) + .05 * smooth(.08, -.02, z)), z) for z in [i * .02 for i in range(17)]] + [(w * 1.0, T - .055), (w * .82, T - .020), (w * .52, T + .008), (w * .42, T + .010), (.02, T)]
        if o == 'e':
            t.join(M().lathe(prof, SAND, seg=40), mt)
            t.join(M().torus((0, 0, T + .008), w * .455, .010, SAND2, 26, 8), mt)
            # a dark wood printed on the chest
            n = 22
            pts = [((.050 + .008 * math.sin(i * 2.7)) * math.cos(TAU * i / n), (.066 + .007 * math.sin(i * 3.9)) * math.sin(TAU * i / n)) for i in range(n)]
            m = M().poly(pts, .004, INK)
            m.v = [Vector((v.x, v.y - dp * 1.085 * math.sqrt(max(0, 1 - (v.x / (w * 1.08)) ** 2)), v.z + .200)) for v in m.v]
            t.join(m)
        else:
            def st(q):
                return mix(STRIPE, WHITE, smooth(-.35, .35, math.cos(28 * math.atan2(q.x, -q.y))))
            t.join(M().lathe(prof, st, seg=84), mt)
            t.join(panel(w, dp / w, -4.5, 4.5, -.050, T - .050, 1.06, 1.06, .006, WHITE, 4))
            for k in range(5):
                t.ell((0, -dp * (1.10 + belly(.03 + k * .065)), .03 + k * .065), (.006, .004, .006), hexc('#DFE6EE', .3), 8, 6)
            for s in (1, -1):
                t.tube([(s * .010, -dp * .70, T - .040), (s * .052, -dp * .52, T - .002), (s * .078, .006, T + .022), (0, dp * .56, T + .030)], [.016, .018, .017, .016], st, 8, 14, flat=.42)
    else:
        prof = [(w * .82, -.090), (w * 1.10, -.092), (w * 1.14, -.080), (w * 1.11, -.040), (w * 1.08, .02), (w * 1.04, .08), (w * 1.02, .13), (w * 1.03, .19), (w * 1.09, .245), (w * 1.06, .285), (w * .95, T - .052), (w * .72, T - .020), (w * .46, T - .004), (.02, T - .002)]
        neck = lambda q: q.y < 0 and q.z > T - .100 + abs(q.x) * 1.25

        def col(q):
            if neck(q) or (q.z > T - .022 and math.hypot(q.x, q.y) < w * .60):
                return SI
            if o == 'm':
                return swirl(q, T)
            if q.z > T - .092 and abs(q.x) > w * .50:  # lace on the shoulders
                return LACE if math.sin(q.x * 190) * math.sin(q.z * 210) > -.35 else LILA2
            return mix(LILA, LILA2, .5 + .5 * math.sin(math.atan2(q.x, -q.y) * 30)) if noise.noise(q * 40) > .1 else LILA
        t.join(M().lathe([p for a, b in zip(prof, prof[1:]) for p in (a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))] + [prof[-1]], col, seg=72), mt)
        # neckline and necklace
        t.tube([(s * .070, -dp * (.60 + .30 * k), T - .018 - .078 * k) for s, k in ((1, 0), (.55, .55), (0, 1), (-.55, .55), (-1, 0))], [.0055, .0055], LILA2 if o == 'e' else WHITE, 6, 18)
        t.tube([(s * .062, -dp * (.56 + .28 * k), T - .006 - .052 * k) for s, k in ((1, 0), (.6, .5), (0, 1), (-.6, .5), (-1, 0))], [.0028, .0028], GOLD if o == 'e' else hexc('#5A3A2A', .4), 5, 16)
        if o == 'e':  # sunglasses on their cord
            t.tube([(.062, -dp * .50, T - .010), (.040, -dp * 1.02, T - .110), (.030, -dp * 1.14, T - .165)], [.003, .003], hexc('#7FC4B4', .6), 5, 12)
            for k in (0, 1):
                t.ell((.030, -dp * 1.17, T - .182 - k * .046), (.022, .008, .020), hexc('#1A171B', .1), 14, 8)
    return t, w, dp


def malucs(el, o, w, dp):
    hp = M()
    k = .93 if el else 1.03
    c = (DENIM if o == 'e' else JEAN) if el else (paisley if o == 'e' else JEAN)
    hp.join(M().lathe([(.02, -.100), (w * .50 * k, -.096), (w * .82 * k, -.068), (w * .98 * k, -.026), (w * 1.02 * k, .015), (w * .92 * k, .050), (w * .78 * k, .066), (.02, .06)], c, seg=40), Matrix.Diagonal((1, dp / w * 1.02, 1, 1)))
    return fix(hp)


def brac(el, o, s, d):
    u = M()
    U, L, r = d['up'], d['fo'], d['arm']
    wrist = -U - L * .92
    sk = SK if el else SI
    skin = M()
    skin.tube([(-s * .010, 0, -.040), (0, 0, -U * .35), (0, 0, -U), (0, -.004, -U - L * .40), (0, -.002, wrist - .004)], [r * .95, r * 1.04, r * .92, r * .92, r * .66], sk, 22, 30)
    hand(skin, wrist, r * .98, s, sk)
    u.join(fuse(skin, .0058, 900, 3))
    if o == 'e':
        e = U * (.68 if el else .46)
        c, c2 = (SAND, SAND2) if el else (LILA, LACE)
        col = c if el else (lambda q: LACE if q.z > -U * .22 and math.sin(q.z * 210) * math.sin(math.atan2(q.x, q.y) * 7) > -.35 else LILA)
        u.lathe([(r * .8, -e + .008), (r * 1.28, -e), (r * 1.36, -e + .010), (r * 1.32, -e * .5), (r * 1.22, .010), (r * .76, .034), (.004, .038)], col, seg=26)
        if el and s > 0:  # watch
            u.torus((0, 0, wrist + .030), r * .76, .008, hexc('#B9BDC4', .25), 18, 8)
            u.ell((s * r * .80, 0, wrist + .030), (.008, .020, .020), hexc('#2A3344', .2), 14, 8)
        elif not el:
            u.torus((0, 0, wrist + .028), r * .76, .0075, hexc('#F6F1E8', .4) if s < 0 else hexc('#E0892F', .4), 18, 8)
        return u
    end = -U - L * .88
    k = 1.14 if el else 1.20
    fold = lambda z: .035 * math.sin(z * 170) * math.exp(-((z + U) / .045) ** 2)
    n = 26
    puff = (lambda z: .0) if el else (lambda z: .34 * math.exp(-((z - end - .045) / .040) ** 2))
    zz = [.006 - (.006 - end) * i / n for i in range(n + 1)]
    prof = [(r * k * (1.25 - .24 * smooth(-U * .5, end, z) + fold(z) + puff(z)) * smooth(.034, -.014, z) ** .5, z) for z in zz]
    col = (lambda q: mix(STRIPE, WHITE, smooth(-.35, .35, math.cos(8 * math.atan2(q.x, -q.y))))) if el else NEGRE
    sl = M().lathe([(r * .7, end + .006)] + prof[::-1] + [(.004, .012)], col, seg=32 if el else 20)
    sl.v = [Vector((v.x - s * .022 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
    u.join(fix(sl))
    u.lathe([(r * .74, end - .016), (r * .98, end - .018), (r * 1.0, end + .014), (r * .8, end + .016)], WHITE if el else NEGRE, seg=18)
    return u


def cama(el, o, d):
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    fz = -L - .022
    fl = .112 if el else .098
    if el and o == 'e':  # denim shorts, socks and trainers
        sk = M()
        sk.tube([(0, 0, -U * .5), (0, 0, -U * .75), (0, -.003, -U), (0, .008, -U - L * .40), (0, .001, -U - L * .98)], [r * .98, r * .96, r * .82, r * .88, r * .60], SK, 22, 26)
        u.join(fuse(sk, .0062, 580, 3))
        e = U * .88
        u.lathe(cuts([(r * .7, -e + .01), (r * 1.24, -e), (r * 1.31, -e + .006), (r * 1.29, -e + .024), (r * 1.20, -e * .5), (r * 1.14, .012), (r * .8, .028), (.004, .034)], -e + .026), lambda q: DENIM2 if q.z < -e + .026 else DENIM, seg=22)
        u.lathe([(r * .58, -U - L * .99), (r * .74, -U - L * .97), (r * .76, -U - L * .80), (r * .66, -U - L * .79)], hexc('#39435A', .8), seg=16)
        B, S = hexc('#4A5670', .7), hexc('#C9CED6', .6)
    else:
        end = -U - L * (.86 if not el and o == 'e' else .92)
        fold = lambda z: .04 * math.sin(z * 150) * math.exp(-((z + U) / .040) ** 2) + .04 * math.sin(z * 170) * smooth(end + .06, end, z)
        if not el and o == 'e':  # loose printed trousers
            wide, c = (lambda z: 1.18 + .10 * smooth(0, -U * .7, z) - .16 * smooth(-U * 1.1, end, z)), paisley
        else:
            wide = lambda z: 1.16 - .24 * smooth(0, -U, z) + .03 * smooth(-U - .05, end, z)
            c = lambda q: mix(JEAN, JEAN2, smooth(.05, .0, abs(q.x)) * smooth(0, -.1, q.z) * smooth(-U - .08, -U + .04, q.z) * .8 + .1)
        n = 40 if c is paisley else 26
        prof = [(r * (wide(z) + fold(z)), z) for z in [.012 + (end - .012) * i / n for i in range(n + 1)]]
        u.lathe([(r * .6, end + .004)] + prof[::-1] + [(r * .8, .028), (.004, .034)], c, seg=30 if c is paisley else 22)
        if not el and o == 'e':
            u.tube([(0, .004, end + .02), (0, .001, -U - L * .98)], [r * .64, r * .58], SI, 16, 5)
        B, S = (hexc('#6A4630', .6), hexc('#33261E', .6)) if el else ((hexc('#8C9C90', .75), hexc('#E4E0D4', .6)) if o == 'e' else (NEGRE, hexc('#3A3A40', .6)))
    low = .046 if not el else .060
    shoe(f, fz, fl, r * .95, B, B, B, low)
    sole(f, fz, fl, S, None, .051, .026)
    if el:
        laces(f, fz, hexc('#E6E2DA', .5), ((-.070, fz + .026), (-.050, fz + .034), (-.030, fz + .044)))
    return u, f


def build(p):
    d, el = DT[p], p == 'avi'
    R, T = d['R'], d['torso']
    root = empty(p)
    hips = empty(f'{p}_hips', root, (0, 0, d['hip']))
    torso = empty(f'{p}_torso', hips, (0, 0, .02))
    head = empty(f'{p}_head', torso, (0, 0, T + d['headz'] - .005))
    h = cap_mesh(el, R)
    shell = soft_hair(hair_avi(R) if el else hair_iaia(R), R, 2300 if el else 4000)
    if el:
        shell.join(soft_hair(beard(R), R, 1500, .0056))
    ao(h, .12, .45, others=[shell])
    ao(shell, .10, .45, others=[h])
    if el:
        shell.join(fix(glasses(R)))
        cp = fix(gorra(R))
        ao(cp, .08, .4)
        to_object(cp, f'{p}_gorra__e', head, angle=60)
    to_object(h, f'{p}_head__c', head, angle=80)
    to_object(shell, f'{p}_hair__c', head, angle=80)
    face(p, R, head, d['brow'], d['eye'], '#7D7874' if el else '#6A4227')
    for o in 'em':
        t, w, dp = tors(el, o, d)
        fix(t)
        ao(t, .10, .55)
        to_object(t, f'{p}_torso__{o}', torso, angle=60)
        hp = malucs(el, o, w, dp)
        ao(hp, .08, .5)
        to_object(hp, f'{p}_hips__{o}', hips, angle=60)
    for s, tag in ((1, 'L'), (-1, 'R')):
        A = empty(f'{p}_arm{tag}', torso, (s * d['sh'], 0, T - .048))
        empty(f'{p}_fore{tag}', A, (0, 0, -d['up']))
        G = empty(f'{p}_leg{tag}', hips, (s * d['legx'], 0, -.030))
        K = empty(f'{p}_shin{tag}', G, (0, 0, -d['thigh']))
        for o in 'em':
            u = brac(el, o, s, d)
            ao(u, .06, .3)
            to_object(u, f'{p}_arm{tag}__{o}', A, angle=60)
            u, f = cama(el, o, d)
            ao(u, .07, .35), ao(f, .06, .45)
            to_object(u, f'{p}_leg{tag}__{o}', G, angle=60)
            to_object(f, f'{p}_shin{tag}__{o}', K, angle=60)
    return root
