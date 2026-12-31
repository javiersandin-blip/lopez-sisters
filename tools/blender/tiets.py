"""El tiet i la tieta, amb les mateixes articulacions que els papis. Els munta personatges.py.

Two outfits: e = good weather, m = mountain. No names, no real faces: only hair, beard and clothes.
"""
from __main__ import *

SK, SK2 = hexc('#E9A97E', .52), hexc('#DB9270', .52)
DT = {
    'tio': dict(hip=.745, thigh=.345, shin=.322, torso=.432, headz=.214, R=(.180, .177, .208), sh=.176, up=.227, fo=.207, leg=.064, arm=.046, legx=.080, eye=(.0275, .0335), brow=.0150),
    'tia': dict(hip=.690, thigh=.320, shin=.296, torso=.380, headz=.204, R=(.178, .171, .194), sh=.148, up=.198, fo=.183, leg=.056, arm=.035, legx=.069, eye=(.0300, .0375), brow=.0090),
}
WT = {'tio': (.160, .108), 'tia': (.122, .087)}
GREY, STONE = hexc('#74736B', .75), hexc('#83827A', .75)
RUST, RUST2 = hexc('#B5472A', .72), hexc('#963720', .72)
RED, RED2 = hexc('#D8262B', .68), hexc('#B71D24', .68)
WOOL, WNAVY, WWINE, WRUST = hexc('#F1EDE4', .8), hexc('#2B3450', .8), hexc('#5B2438', .8), hexc('#B0532B', .8)
LIGHT, LIGHT2 = hexc('#A9CBE8', .78), hexc('#CFE2F2', .8)
DARK, DARK2 = hexc('#2C3444', .75), hexc('#434E63', .78)
BLACK = hexc('#1C1C21', .6)


def cap_mesh(el, R):
    """Head. His beard is short, dark by the mouth and white on the chin and the cheeks."""
    m = M()
    B0, B1 = hexc('#3B322E', .62), hexc('#A9A5A1', .62)

    def col(v):
        c = SK if el else SKIN
        for s in (1, -1):
            p, _ = on_face(R, s * 40, -14)
            c = mix(BLUSH, c, smooth(.0, .055, (v - p).length) * .35 + (.74 if el else .60))
        if el:
            x, y, z = v.x / R[0], v.y / R[1], v.z / R[2]
            front = smooth(.22, .02, y)
            jaw = smooth(-.34, -.44, z + .46 * max(0, abs(x) - .42) * -1.4)
            lip = (1 - smooth(.10, .20, abs(z + .45))) * (1 - smooth(.22, .36, abs(x))) * (1 if y < 0 else 0)
            lip *= smooth(-.46, -.40, z)
            white = smooth(-.50, -.74, z) * .80 + smooth(.42, .70, abs(x)) * .45 + .10 * math.sin(x * 60) * math.sin(z * 50)
            c = mix(c, mix(B0, B1, max(0, min(1, white))), front * max(jaw, lip) * .84)
        return c
    skin2 = SK2 if el else SKIN2
    m.ell((0, 0, 0), R, col, 72, 52, deform=head_shape(R))
    if el:
        m.ell((0, -R[1] * .16, -R[2] * .66), (R[0] * .58, R[1] * .62, R[2] * .37), col, 40, 24)
    e = 1.16 if el else 1
    for s in (1, -1):
        m.ell((s * R[0] * .985, .012, -.012), (.023 * e, .036 * e, .046 * e), SK if el else SKIN, 20, 14, rot=(0, 0, s * .45))
    p, n = on_face(R, 0, -8)
    k = 1.26 if el else 1.06
    m.ell(p + Vector((0, .004, 0)), (.0185 * k, .021 * k, .0175 * k), skin2, 20, 14)
    m.cap((0, .006, -R[2] * .80), (0, .014, -R[2] * 1.32), .063 if el else .049, .069 if el else .053, skin2, 20)
    m = fuse(m, .0062, 2600, 5, paint=lambda q, _: skin2 if (q - p).length < .022 * k or q.z < -R[2] * 1.02 else col(q))
    for s in (1, -1):
        m.ell((s * R[0] * 1.07, -.006, -.014), (.008, .021, .028), skin2, 10, 8, rot=(0, 0, s * .45))
        if not el:
            m.torus((s * R[0] * 1.06, -.010, -.066), .013, .0035, GOLD, 16, 6, rot=(0, math.pi / 2, 0))
    return m


def hair_tio(R):
    """Very dark, short and grey on the sides, longer on top and combed up."""
    H0, H1, G = hexc('#15100F', .42), hexc('#3A2E29', .38), hexc('#8D8A88', .5)

    def line(v):
        return (v.z - .56 - .08 * smooth(.1, .5, abs(v.x)) + .50 * smooth(-.62, -.22, v.y) + .54 * smooth(.02, .55, v.y)) * 1.3

    def gr(v):
        return math.cos(24 * math.atan2(v.x + .2, -v.y + .6)) * smooth(.2, .6, v.z)
    shell = hair_shell(R, line, H0, H1, gr, thick=.012, back=.004, groove=.004)

    def side(q, c):
        z = q.z / R[2]
        return mix(c, G, smooth(.52, .18, z) * smooth(.62, .86, abs(q.x) / R[0]) * .80)
    shell.c = [side(v, c) for v, c in zip(shell.v, shell.c)]
    lock = lambda q, u, w: mix(H0, H1, .20 + .35 * math.cos(w * TAU * 3) + .45 * u)
    rnd = random.Random(9)
    for k in range(11):
        x = -.110 + k * .022
        z = R[2] * (.78 - 4.6 * x * x)
        y = -R[1] * (.66 - 6 * x * x)
        L = .050 + rnd.random() * .014
        shell.tube([(x - .014, y + .130, z + .020), (x - .008, y + .060, z + .028), (x + .002, y + .006, z + .008), (x + .012, y - .012, z - .004 + L * .55), (x + .024, y + .004, z + .004 + L * .8)], [.022, .030, .029, .021, .006], lock, 10, 12, flat=.75)
    return shell


def hair_tia(R, head):
    """Brown with a few grey threads: up in a loose bun, with two long locks by the face."""
    H0, H1, G = hexc('#33241C', .42), hexc('#6B4D3A', .38), hexc('#9A8576', .4)

    def line(v):
        hl = .60 - .16 * smooth(0, .75, abs(v.x)) - .42 * smooth(.55, 1.0, abs(v.x))
        side = v.z - hl + smooth(-.35, .35, v.y) * 1.35
        return min(side, (v.z + .58 + .1 * smooth(0, 1, v.y)) * 1.2)
    top = Vector((0, .52, .86)).normalized()

    def gr(v):
        u = top.cross(Vector((1, 0, 0))).normalized()
        w = top.cross(u)
        q = v - top
        return math.cos(17 * math.atan2(q.dot(w), q.dot(u))) * smooth(.2, .7, q.length) - 1.3 * (1 - smooth(0, .045, abs(v.x + .10))) * smooth(-.2, .3, -v.y)
    shell = hair_shell(R, line, H0, H1, gr, thick=.020, back=.010, groove=.007)

    def lock(q, u, w):
        return mix(mix(H0, H1, .40 + .42 * math.cos(w * TAU * 4)), G, .22 * (1 if math.cos(w * TAU * 7) > .8 else 0))
    for s, k in ((1, 1.0), (-1, 1.0)):
        x0 = s * .030 - .018
        shell.tube([(x0, -R[1] * .70, R[2] * .80), (s * .105 - .008, -R[1] * .83, R[2] * .56), (s * .172, -R[1] * .66, .020), (s * .184, -R[1] * .50, -.080), (s * .166, -R[1] * .58, -.165)], [.016, .029, .029, .021, .005], lock, 14, 22, flat=.62, groove=4, depth=.12, twist=1.0 * s)
    c = Vector((0, R[1] * .56, R[2] * 1.02))
    shell.ell(c, (.066, .062, .058), lambda q: lock(q, 0, math.atan2(q.x, q.y) / TAU), 24, 16)
    rnd = random.Random(3)
    for k in range(11):
        a = TAU * k / 11 + .2
        q = Vector((math.cos(a), math.sin(a) * .9, 0))
        r = .066 + rnd.random() * .012
        h = .012 + rnd.random() * .050
        up = Vector((0, 0, 1))
        shell.tube([c + q * r * .5 - up * .030, c + q * r * 1.12 - up * .006, c + q * r * .95 + up * h, c + Vector((-q.y, q.x, 0)) * .055 + up * (h + .020 + rnd.random() * .022)], [.014, .021, .016, .004], lock, 9, 12, flat=.7)
    shell.torus(c - Vector((0, .006, .040)), .052, .010, hexc('#C8372D', .5), 20, 8, rot=(-.45, 0, 0))
    return shell


def yoke(z, a, T):
    """The bands of his jumper, by height and angle."""
    k = (T - z) / T
    w = a * 9
    if .10 < k < .17:
        return WNAVY if math.sin(w * 2) > .1 else WOOL
    if .20 < k < .30:
        return WRUST if abs(math.sin(w)) < (1 - abs(k - .25) / .05) * .85 else WOOL
    if .33 < k < .36 or .50 < k < .53:
        return WNAVY
    if .38 < k < .48:
        return WWINE if abs(math.sin(w * 1.5)) > .55 else WOOL
    return WOOL


def tors(el, o, d):
    T = d['torso']
    w, dp = WT['tio' if el else 'tia']
    sy = dp / w
    mt = Matrix.Diagonal((1, sy, 1, 1))
    t = M()
    if el and o == 'e':
        f = lambda z: 1 + .012 * math.sin(z * 90) * smooth(.14, .02, z)
        prof = [(w * .78, -.060), (w * 1.02, -.066), (w * 1.05, -.056)] + [(w * (.96 + .08 * smooth(.10, .34, z) + .09 * smooth(.10, -.02, z)) * f(z), z) for z in [i * .02 for i in range(17)]] + [(w * .99, T - .055), (w * .82, T - .020), (w * .52, T + .008), (w * .42, T + .010), (.02, T)]
        t.join(M().lathe(prof, GREY, seg=40), mt)
        t.join(M().torus((0, 0, T + .008), w * .455, .010, STONE, 26, 8), mt)
    elif el:  # white wool jumper with coloured bands
        n = 30
        body = lambda z: w * (1.08 + .07 * smooth(.10, .34, z) + .05 * smooth(.08, -.02, z))
        zz = [-.050 + (T - .060 + .050) * i / n for i in range(n + 1)]
        prof = [(w * .82, -.074), (w * 1.06, -.076), (w * 1.09, -.066), (w * 1.08, -.054)] + [(body(z), z) for z in zz] + [(w * .98, T - .036), (w * .80, T - .010), (w * .56, T + .010), (w * .50, T + .030), (w * .43, T + .034), (.02, T + .010)]
        t.join(M().lathe(prof, lambda q: yoke(q.z, math.atan2(q.x, -q.y), T), seg=52), mt)
        t.join(M().torus((0, 0, T + .022), w * .49, .015, WOOL, 28, 10), mt)
    elif o == 'e':  # black top under rust dungarees
        prof = [(w * .74, -.034), (w * 1.02, -.030), (w * .98, .02), (w * .92, .06), (w * .86, .11), (w * .84, .15), (w * .90, .21), (w * .99, .262), (w * .97, .295), (w * .86, T - .050), (w * .62, T - .020), (w * .42, T - .004), (.02, T - .002)]
        t.join(M().lathe(prof, lambda q: SKIN if q.z > T - .036 - .035 * smooth(0, -.05, q.y) and abs(q.x) < w * .62 else BLACK, seg=48), mt)
        t.join(M().lathe([(w * .90, -.050), (w * 1.12, -.046), (w * 1.11, .03), (w * 1.04, .08), (w * 1.0, .13), (w * 1.0, .180), (w * .96, .186), (w * .90, .180)], RUST, seg=44), mt)
        t.join(panel(w, sy, -50, 50, .150, T - .088, 1.03, 1.03, .013, RUST, 18))
        t.join(panel(w, sy, -47, 47, T - .104, T - .086, 1.05, 1.03, .013, RUST2, 18))
        for s in (1, -1):
            t.tube([(s * .068, -dp * 1.02, T - .100), (s * .072, -dp * .74, T - .046), (s * .072, -.004, T - .020), (s * .068, dp * .78, T - .050), (s * .050, dp * 1.05, .180)], [.0105, .0105], RUST, 8, 22, flat=.5)
    else:  # red polo-neck
        prof = [(w * .78, -.066), (w * 1.08, -.070), (w * 1.12, -.058), (w * 1.05, -.040), (w * 1.02, .02), (w * .96, .06), (w * .92, .11), (w * .90, .15), (w * .96, .21), (w * 1.05, .262), (w * 1.03, .295), (w * .93, T - .048), (w * .72, T - .016), (w * .50, T + .004), (.02, T + .006)]
        t.join(M().lathe(prof, lambda q: RED2 if q.z < -.040 else RED, seg=44), mt)
        t.join(M().lathe([(w * .44, T - .02), (w * .52, T + .002), (w * .53, T + .024), (w * .52, T + .046), (w * .46, T + .058), (w * .40, T + .050), (w * .38, T + .01)], RED, seg=30), mt)
    if not el:  # small bag across the chest
        st, bg = (hexc('#F0E3D2', .6), hexc('#C22A30', .55)) if o == 'e' else (BLACK, BLACK)
        k = 1.10 if o == 'e' else 1.13
        pts = [(-w * .50, 0, T - .020), (-w * .42, -dp * .86, T - .066), (-w * .06, -dp * (k + .05), T * .62), (w * .52, -dp * (k - .02), T * .34), (w * 1.06, -dp * .50, .050)]
        t.tube(pts, [.0085, .0085], st, 8, 26, flat=.45)
        t.tube([(-w * .50, 0, T - .020), (-w * .30, dp * .92, T - .080), (w * .35, dp * 1.14, T * .50), (w * 1.02, dp * .55, .060)], [.0085, .0085], st, 8, 22, flat=.45)
        t.box((w * 1.24, .006, .010), (.036, .100, .078), bg, .012)
        t.ell((w * 1.24 + .019, .006, .020), (.004, .010, .010), GOLD, 10, 6)
    return t, w, dp


def malucs(el, o, w, dp):
    hp = M()
    k = .92 if el else (1.06 if o == 'e' else .98)
    c = LIGHT if el and o == 'e' else RUST if o == 'e' else DARK
    hp.join(M().lathe([(.02, -.098), (w * .50 * k, -.094), (w * .80 * k, -.066), (w * .96 * k, -.024), (w * 1.0 * k, .015), (w * .90 * k, .050), (w * .78 * k, .066), (.02, .06)], c, seg=36), Matrix.Diagonal((1, dp / w * 1.03, 1, 1)))
    return fix(hp)


def brac(el, o, s, d):
    u = M()
    U, L, r = d['up'], d['fo'], d['arm']
    wrist = -U - L * .92
    sk = SK if el else SKIN
    skin = M()
    skin.tube([(-s * .010, 0, -.040), (0, 0, -U * .35), (0, 0, -U), (0, -.004, -U - L * .40), (0, -.002, wrist - .004)], [r * .95, r * 1.04, r * .92, r * .92, r * .64], sk, 22, 30)
    if not el and o == 'e':  # bare shoulder
        skin.ell((-s * .008, 0, -.008), (r * 1.08, r * 1.02, r * 1.05), sk, 18, 12)
    hand(skin, wrist, r * (.98 if el else 1.0), s, sk)
    u.join(fuse(skin, .0056, 950, 3))
    if o == 'e':
        if el:
            e = U * .66
            u.lathe([(r * .8, -e + .008), (r * 1.26, -e), (r * 1.34, -e + .010), (r * 1.30, -e * .5), (r * 1.20, .010), (r * .74, .034), (.004, .038)], GREY, seg=22)
        elif s > 0:  # bracelet
            u.torus((0, 0, wrist + .026), r * .78, .006, hexc('#7C4C2B', .5), 16, 8)
    else:
        end = -U - L * .88
        k = 1.12 if el else 1.04
        fold = lambda z: .035 * math.sin(z * 170) * math.exp(-((z + U) / .045) ** 2)
        zz = [.006 - (.006 - end) * i / 44 for i in range(45)]
        prof = [(r * k * (1.27 - .24 * smooth(-U * .5, end, z) + fold(z)) * smooth(.034, -.014, z) ** .5, z) for z in zz]

        def c(q):
            if not el:
                return RED2 if q.z < end + .030 else RED
            a = math.atan2(q.x, -q.y)
            if -.105 < q.z < -.092 or -.030 < q.z < -.018:
                return WNAVY
            if -.080 < q.z < -.042:
                return WWINE if math.sin(a * 5) > .2 else WOOL
            return WOOL
        sl = M().lathe([(r * .7, end + .006)] + prof[::-1] + [(.004, .012)], c, seg=22 if el else 20)
        sl.v = [Vector((v.x - s * .022 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
        u.join(fix(sl))
        u.torus((0, 0, end + .004), r * k * .92, r * .22, WOOL if el else RED2, 18, 8)
    return u


def flipflop(f, fz, fl, r, sk, strap):
    b = M()
    b.ell((0, -.030, fz - .006), (.038, fl * .82, .025), sk, 26, 16)
    b.tube([(0, .014, fz - .002), (0, .010, fz + .046)], [.034, r * .62], sk, 16, 8)
    for x, y, q in ((-.024, -.100, .0145), (-.008, -.106, .0110), (.006, -.103, .0100), (.018, -.096, .0094), (.028, -.087, .0088)):
        b.ell((x, y * fl / .098, fz - .010), (q, q * 1.3, q * .95), sk, 12, 8)
    f.join(fuse(b, .0052, 620, 3))
    sole(f, fz, fl, strap, None, .044, .020)
    for s in (1, -1):
        f.tube([(-.010, -.080 * fl / .098, fz + .008), (s * .024, -.050, fz + .022), (s * .042, -.008, fz - .006)], [.0058, .0066, .0058], strap, 8, 10, flat=.6)


def cama(el, o, d):
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    fz = -L - .022
    fl = .112 if el else .098
    if el and o == 'e':  # light denim shorts
        sk = M()
        sk.tube([(0, 0, -U * .5), (0, 0, -U * .75), (0, -.003, -U), (0, .008, -U - L * .40), (0, .001, -U - L * .98)], [r * .98, r * .96, r * .82, r * .88, r * .60], SK, 22, 26)
        u.join(fuse(sk, .0060, 620, 3))
        e = U * .90
        u.lathe(cuts([(r * .7, -e + .01), (r * 1.20, -e), (r * 1.27, -e + .006), (r * 1.25, -e + .026), (r * 1.18, -e * .5), (r * 1.14, .012), (r * .8, .028), (.004, .034)], -e + .028), lambda q: LIGHT2 if q.z < -e + .028 else LIGHT, seg=22)
        flipflop(f, fz, fl, r, SK, hexc('#4B4A4D', .6))
        return u, f
    end = -U - L * (.78 if o == 'e' else .90)
    c, c2 = (RUST, RUST2) if o == 'e' else (DARK, DARK2)
    fold = lambda z: .045 * math.sin(z * 150) * math.exp(-((z + U) / .040) ** 2) + .04 * math.sin(z * 170) * smooth(end + .07, end, z)
    if o == 'e':  # wide linen, narrow at the ankle
        wide = lambda z: 1.24 + .16 * smooth(0, -U * .8, z) - .50 * smooth(-U * 1.1, end, z)
    else:
        wide = lambda z: (1.04 if el else .98) * (1.16 - .28 * smooth(0, -U, z) + .05 * smooth(-U - .05, end, z))
    prof = [(r * (wide(z) + fold(z)), z) for z in [.012 + (end - .012) * i / 30 for i in range(31)]]
    u.lathe([(r * .6, end + .004)] + prof[::-1] + [(r * .8, .028), (.004, .034)], lambda q: mix(c2, c, smooth(.0, .035, abs(q.x)) if q.y < 0 and o == 'm' else 1), seg=22)
    if o == 'e':
        u.tube([(0, .004, end + .02), (0, .001, -U - L * .98)], [r * .64, r * .58], SKIN, 16, 5)
        flipflop(f, fz, fl, r, SKIN, hexc('#2B2422', .6))
        return u, f
    u.torus((0, 0, end + .004), prof[-1][0] * .98, .006, c2, 20, 6)
    B, S = (hexc('#7A4F32', .6), hexc('#3A2A20', .6)) if el else (hexc('#2A2B31', .55), hexc('#E9E5DC', .55))
    shoe(f, fz, fl, r * .95, B, B, S, .066)
    sole(f, fz, fl, S, B, .052, .028)
    laces(f, fz, hexc('#E6E2DA', .5), ((-.070, fz + .026), (-.050, fz + .034), (-.030, fz + .044)))
    return u, f


def build(p):
    d, el = DT[p], p == 'tio'
    R, T = d['R'], d['torso']
    root = empty(p)
    hips = empty(f'{p}_hips', root, (0, 0, d['hip']))
    torso = empty(f'{p}_torso', hips, (0, 0, .02))
    head = empty(f'{p}_head', torso, (0, 0, T + d['headz'] - .005))
    h = cap_mesh(el, R)
    shell = soft_hair(hair_tio(R) if el else hair_tia(R, head), R, 3000 if el else 4200)
    ao(h, .12, .45, others=[shell])
    ao(shell, .10, .45, others=[h])
    to_object(h, f'{p}_head__c', head, angle=80)
    to_object(shell, f'{p}_hair__c', head, angle=80)
    face(p, R, head, d['brow'], d['eye'], '#17110F' if el else '#3A281F')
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
