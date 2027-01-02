"""Martina i Mireia: ninots articulats amb peces rigides (estil joguina).

Five outfits: a = adventure (concept art), e = summer, m = mountain (both from the family photos), n = snow suit, b = swimsuit and life jacket.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
SHOT = ARGS[1] if len(ARGS) > 1 else None

SKIN = hexc('#F2B68C', .52)
SKIN2 = hexc('#E79E7C', .52)
BLUSH = hexc('#EE8576', .5)
WHITE = hexc('#FBF8F3', .5)
GOLD = hexc('#F2B83A', .25)
IRIS = hexc('#6E3B1D', .12)
PUP = hexc('#120A08', .08)
EYEW = hexc('#FFFFFF', .15)


YELLOW, TEAL = hexc('#FFC93C', .65), hexc('#2FA79B', .6)
DENIM, DENIM2 = hexc('#4C7FB8', .75), hexc('#83ADD9', .8)
ORANGE, NAVY = hexc('#F4792B', .5), hexc('#2C568F', .55)
LEATHER, LEATHER2, LEATHER3 = hexc('#B47C48', .65), hexc('#7C4C2B', .6), hexc('#CC9A64', .65)


def panel(w, sy, a0, a1, z0, z1, r0, r1, th, color, n=12):
    """Closed curved plate in front of the chest; angles in degrees from the front."""
    vs, fs = [], []
    for r in (0, th):
        for k, (z, rr) in enumerate(((z0, r0), ((z0 + z1) / 2, (r0 + r1) / 2), (z1, r1))):
            for i in range(n + 1):
                a = math.radians(a0 + (a1 - a0) * i / n)
                vs.append((math.sin(a) * (w * rr + r), -math.cos(a) * (w * rr + r) * sy, z))
    m = n + 1
    for i in range(n):
        for k in (0, 1):
            fs.append([k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i])
            fs.append([3 * m + q for q in (k * m + i, (k + 1) * m + i, (k + 1) * m + i + 1, k * m + i + 1)])
        fs.append([i, 3 * m + i, 3 * m + i + 1, i + 1])
        fs.append([2 * m + i, 2 * m + i + 1, 5 * m + i + 1, 5 * m + i])
    for k in (0, 1):
        for i in (0, n):
            fs.append([k * m + i, (k + 1) * m + i, 3 * m + (k + 1) * m + i, 3 * m + k * m + i])
    return M().add(vs, fs, color)


def head_shape(R):
    def d(v):
        x, y, z = v
        k = 1.0
        if z < 0:  # full cheeks, small chin
            k = 1 - 0.13 * smooth(0, 1, -z) ** 1.3
            x *= 1 + 0.06 * math.sin(math.pi * min(1, -z * 1.3))
        y2 = y * (1 - 0.06 * smooth(.1, 1, -y))
        return Vector((x * k, y2 * k, z * (0.97 if z < 0 else 1)))
    return d


def on_face(R, ax, az, off=0.0):
    """Point on the face for horizontal/vertical angles (deg) and its normal."""
    a, e = math.radians(ax), math.radians(az)
    v = head_shape(R)(Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))))
    p = Vector((v.x * R[0], v.y * R[1], v.z * R[2]))
    n = Vector((v.x / R[0], v.y / R[1], v.z / R[2])).normalized()
    return p + n * off, n


def turn(ob, q):
    for v in ob.data.vertices:
        v.co = q @ v.co


def face(sis, R, parent, brow, eye, tint=None):
    """Eyes, brows and mouth are separate nodes so the game can blink and smile."""
    for s, tag in ((1, 'L'), (-1, 'R')):
        p, n = on_face(R, s * 23, 0)
        n = (n + Vector((0, -.8, 0))).normalized()
        rot = n.to_track_quat('-Y', 'Z').to_matrix()
        e = M()
        w, h = eye
        e.ell((0, 0, 0), (w, 0.021, h), EYEW, 20, 14)
        e.ell((-s * .004, -.0115, -.002), (w * .80, 0.0145, h * .84), IRIS, 20, 12)
        e.ell((-s * .004, -.0185, -.002), (w * .50, 0.0095, h * .56), PUP, 16, 10)
        e.ell((.26 * w, -.0245, h * .34), (w * .25, 0.006, h * .23), EYEW, 12, 8)
        e.ell((-.28 * w, -.0232, -h * .36), (w * .12, 0.005, h * .10), EYEW, 10, 6)
        lash = [(math.cos(a) * w * 1.03, -.012 - .006 * math.sin(a), math.sin(a) * h * 1.03) for a in [math.radians(d) for d in (12, 45, 90, 135, 168)]]
        e.tube(lash, [.0018, .0040, .0050, .0040, .0018], PUP, 8, 14)
        fix(e)
        n0 = empty(f'{sis}_eye{tag}', parent, p)
        turn(to_object(e, f'{sis}_eye{tag}__c', n0), rot)
        b = M()
        pts = [on_face(R, s * ax, az, .006)[0] for ax, az in ((13, 24.2), (23, 25.6), (34, 20.8))]
        b.tube([q - pts[1] for q in pts], [brow * .55, brow * .85, brow * .40], hexc(tint or ('#4A2E20' if sis == 'mar' else '#5A3A26'), .7), 8, 10)
        fix(b)
        bn = empty(f'{sis}_brow{tag}', parent, pts[1])
        to_object(b, f'{sis}_brow{tag}__c', bn)
    p, n = on_face(R, 0, -27)
    W, H = (.050, .034) if sis == 'mar' else (.055, .032)
    top = [(W * x, .015 * x * x) for x in (-1, -.66, -.33, 0, .33, .66, 1)]
    bot = [(W * math.cos(a), -H * math.sin(a)) for a in [math.pi * k / 10 for k in range(1, 10)]]
    m = M()
    m.poly(top + bot, .016, hexc('#7A1F2B', .5), bevel=.003)
    m.ell((0, -.0035, -H * .72), (W * .55, .0075, H * .33), hexc('#EE6E78', .35), 14, 8)
    teeth = [(W * .80 * x, .0096 * x * x - .0022) for x in (-1, -.75, -.5, -.25, 0, .25, .5, .75, 1)] + [(W * .74 * x, -H * (.36 - .22 * x * x)) for x in (1, .66, .33, 0, -.33, -.66, -1)]
    m.poly(teeth, .0195, hexc('#FFFDF8', .2), bevel=.002)
    m.v = [Vector((v.x, v.y + (v.x / W) ** 2 * W * .32, v.z)) for v in m.v]
    fix(m)
    mn = empty(f'{sis}_mouth', parent, p + n * (.010 if sis in ('pap', 'tio', 'avi') else .001))
    turn(to_object(m, f'{sis}_mouth__c', mn), n.to_track_quat('-Y', 'Z').to_matrix())


def head_mesh(R, galta=1):
    m = M()

    def col(v):
        c = SKIN
        for s in (1, -1):
            p, _ = on_face(R, s * 40, -17)
            c = mix(BLUSH, c, smooth(.0, .062, (v - p).length) * .55 + .45)
        return c
    m.ell((0, 0, 0), R, col, 60, 40, deform=head_shape(R))
    for s in (1, -1):
        p, n = on_face(R, s * 37, -19)
        m.ell(p - n * .036, (.056 * galta, .040 * galta, .046 * galta), lambda q, p=p, n=n: col(q + p - n * .036), 24, 16)
        m.ell((s * R[0] * .985, .012, -.012), (.022, .034, .042), SKIN, 20, 14, rot=(0, 0, s * .35))
    p, n = on_face(R, 0, -9)
    m.ell(p + Vector((0, .003, 0)), (.0185, .0185, .0160), SKIN2, 20, 14)
    m.cap((0, .006, -R[2] * .82), (0, .012, -R[2] * 1.30), .056, .062, SKIN2, 20)
    m = fuse(m, .0065, 2300, 6)
    for s in (1, -1):
        m.ell((s * R[0] * 1.06, -.004, -.014), (.008, .018, .024), SKIN2, 10, 8, rot=(0, 0, s * .35))
        m.ell((s * R[0] * 1.065, -.010, -.050), .0085, GOLD, 10, 8)
    return m


def soft_hair(m, R, tris, voxel=.0062):
    """Welds the locks to the hair they come from, and drops what stays under the skin."""
    return cull(fuse(m, voxel, tris, 1), lambda p: (p.x / R[0]) ** 2 + (p.y / R[1]) ** 2 + (p.z / R[2]) ** 2 < (.90 if p.z > 0 else .78) ** 2)


def hair_shell(R, line, c0, c1, groove_fn, thick=.028, back=.02, seg=84, rings=52, groove=.009):
    """Full shell; where the face is, the radius sinks below the skin."""
    base = head_shape(R)

    def d(v):
        t = smooth(-.10, .13, line(v))
        g = groove_fn(v)
        k = 1 + (thick / R[0]) * t + (groove / R[0]) * g * t * smooth(.08, .4, line(v)) - (1 - t) * .09
        q = base(v) * k
        q.y += back * smooth(-.1, .9, v.y) * t
        return q

    def col(p):
        v = Vector((p.x / R[0], p.y / R[1], p.z / R[2]))
        return mix(c0, c1, .32 + .38 * groove_fn(v.normalized()) + .25 * smooth(.2, 1, v.z))
    return M().ell((0, 0, 0), R, col, seg, rings, deform=d)


D = {
    'mar': dict(hip=.375, thigh=.170, shin=.155, torso=.268, headz=.222, R=(.203, .197, .212), sh=.108, up=.126, fo=.116, leg=.0425, arm=.0320, legx=.054, w=.102, dp=.076, galta=.80, eye=(.0385, .0475), brow=.0095),
    'mir': dict(hip=.590, thigh=.272, shin=.253, torso=.362, headz=.222, R=(.198, .190, .208), sh=.142, up=.184, fo=.171, leg=.051, arm=.0365, legx=.066, w=.124, dp=.084, galta=1, eye=(.0350, .0430), brow=.0100),
}


def martina_hair(R, head):
    H0, H1 = hexc('#3A2218', .42), hexc('#6B4330', .38)
    anch = [Vector((s * .80, .30, .62)).normalized() for s in (1, -1)]

    def line(v):
        hl = .60 - .14 * smooth(0, .75, abs(v.x)) - .30 * smooth(.55, 1.0, abs(v.x))
        side = v.z - hl + smooth(-.30, .40, v.y) * 1.25
        return min(side, (v.z + .62 + .1 * smooth(0, 1, v.y)) * 1.2)

    def gr(v):
        a = anch[0] if v.x > 0 else anch[1]
        u = a.cross(Vector((0, 0, 1))).normalized()
        w = a.cross(u)
        q = v - a
        an = math.atan2(q.dot(w), q.dot(u))
        return math.cos(15 * an) * smooth(.25, .7, q.length) - 1.5 * (1 - smooth(0, .055, abs(v.x)))
    shell = hair_shell(R, line, H0, H1, gr, thick=.020, back=.012, groove=.007)
    for i, s in enumerate((1, -1)):
        t = M()
        A = anch[i]
        base = Vector((A.x * R[0], A.y * R[1], A.z * R[2])) * 1.09
        pts = [(0, 0, 0), (s * .050, .012, .020), (s * .098, .026, -.045), (s * .100, .034, -.140), (s * .070, .024, -.225)]
        t.tube(pts, [.028, .056, .068, .052, .010], lambda q, u, w: mix(H0, H1, .30 + .35 * math.cos(w * TAU * 6) + .35 * u), 24, 20, groove=6, depth=.10, twist=1.2 * s)
        t.torus((s * .006, .002, .004), .031, .0135, hexc('#FF7FB2', .4), 22, 10, rot=Vector((s * .9, .15, .42)).to_track_quat('Z', 'Y').to_euler())
        ao(t, .10, .55)
        tag = 'L' if s > 0 else 'R'
        to_object(t, f'mar_tail{tag}__c', empty(f'mar_tail{tag}', head, base), angle=60)
    return shell


def mireia_hair(R, head):
    H0, H1 = hexc('#54331F', .42), hexc('#8A5C3C', .38)
    TIP = hexc('#C08C58', .38)

    def line(v):
        hl = .56 - .10 * smooth(0, .7, abs(v.x)) - .75 * smooth(.60, 1.0, abs(v.x))
        return v.z - hl + smooth(-.55, .2, v.y) * 1.9

    def gr(v):
        an = math.atan2(v.x, -v.y + .25)
        return math.cos(19 * an) * smooth(.15, .5, math.hypot(v.x, v.y)) - 1.4 * (1 - smooth(0, .05, abs(v.x - .12))) * smooth(-.3, .2, -v.y)
    shell = hair_shell(R, line, H0, H1, gr)

    def lock(q, u, w):
        return mix(mix(H0, H1, .38 + .4 * math.cos(w * TAU * 4)), TIP, smooth(.35, 1, u) * .97)
    for s in (1, -1):
        pts = [(s * .115, -R[1] * .62, R[2] * .66), (s * .196, -R[1] * .55, R[2] * .10), (s * .205, -R[1] * .42, -.13), (s * .178, -R[1] * .50, -.245), (s * .192, -R[1] * .40, -.335)]
        shell.tube(pts, [.020, .036, .040, .034, .008], lock, 16, 20, flat=.75, groove=4, depth=.12, twist=1.5 * s)
    back = M()
    for k in range(9):
        a = math.radians(-100 + 25 * k)
        sx, cy = math.sin(a), math.cos(a)
        wv = .014 if k % 2 else -.014
        L = -.315 - .035 * math.cos(a) - (.02 if k % 2 else 0)
        pts = [(sx * R[0] * .86, .03 + cy * R[1] * .78, .07), (sx * R[0] * 1.02, .035 + cy * R[1] * .98, -.05), (sx * R[0] * .98 + wv, .035 + cy * R[1] * .95, -.16), (sx * R[0] * .92 - wv, .03 + cy * R[1] * .86, -.25), (sx * R[0] * .84 + wv, .025 + cy * R[1] * .84, L)]
        back.tube([Vector(p) - Vector((0, .05, 0)) for p in pts], [.040, .058, .060, .046, .010], lock, 14, 15, groove=4, depth=.10, twist=1.0)
    back = fuse(back, .0068, 1900, 1)
    ao(back, .10, .6)
    to_object(back, 'mir_hairB__c', empty('mir_hairB', head, (0, .05, 0)), angle=60)

    # straw hat, also her glider
    hat = M()
    S0, S1 = hexc('#E9CC8C', .8), hexc('#C79F55', .85)

    def straw(q):
        a, r = math.atan2(q.y, q.x), math.hypot(q.x, q.y)
        return mix(S0, S1, (.5 + .5 * math.sin(a * 44) * math.sin((r + q.z) * 230)) * .75)
    prof = [(.150, -.004), (.215, -.012), (.275, -.004), (.300, .016), (.304, .024), (.297, .028), (.268, .012), (.225, .004), (.214, .012), (.208, .050), (.200, .095), (.186, .138), (.166, .168), (.135, .184), (.09, .186), (.03, .178), (0, .176)]
    fine = []
    for (a, b) in zip(prof, prof[1:]):
        k = max(1, int(math.dist(a, b) / .022))
        fine += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]
    fine.append(prof[-1])
    hat.lathe(fine, straw, seg=64, wob=lambda p, z: 1 + (.02 * math.cos(2 * p) if z < .03 else 0))
    rb = hexc('#29A9E8', .4)
    hat.lathe([(.205, .016), (.2185, .014), (.2175, .034), (.2145, .058), (.200, .060)], rb, seg=56)
    hat.ell((.208, .03, .037), (.018, .034, .030), rb, 14, 10)
    hat.ell((.212, .085, .045), (.012, .036, .024), rb, 12, 8, rot=(.3, 0, 0))
    hat.ell((.212, .075, .015), (.012, .036, .020), rb, 12, 8, rot=(-.5, 0, 0))
    ao(hat, .12, .5)
    hn = empty('mir_hat', head, (0, .022, R[2] * .53))
    to_object(hat, 'mir_hat__c', hn)
    hn.rotation_euler = (math.radians(-9), math.radians(3), 0)
    return shell


def martina_hair_a(R, head):
    """Loose bob with coloured clips."""
    H0, H1 = hexc('#3F261A', .42), hexc('#7A4E35', .38)

    def line(v):
        hl = .52 - .16 * smooth(0, .7, abs(v.x + .18)) - .70 * smooth(.62, 1.0, abs(v.x))
        return v.z - hl + smooth(-.55, .2, v.y) * 1.9

    def gr(v):
        an = math.atan2(v.x + .18, -v.y + .25)
        return math.cos(17 * an) * smooth(.15, .5, math.hypot(v.x, v.y)) - 1.3 * (1 - smooth(0, .05, abs(v.x + .18))) * smooth(-.3, .2, -v.y)
    shell = hair_shell(R, line, H0, H1, gr, thick=.026)
    lock = lambda q, u, w: mix(H0, H1, .30 + .4 * math.cos(w * TAU * 4) + .35 * u)
    for s in (1, -1):
        shell.tube([(s * .100, -R[1] * .56, R[2] * .66), (s * .182, -R[1] * .55, R[2] * .14), (s * .196, -R[1] * .46, -.10), (s * .173, -R[1] * .55, -.200)], [.020, .034, .037, .009], lock, 14, 16, flat=.75, groove=4, depth=.12, twist=1.0 * s)
    shell.tube([(-.045, -R[1] * .62, R[2] * .78), (.040, -R[1] * .90, R[2] * .64), (.130, -R[1] * .80, R[2] * .46)], [.018, .034, .010], lock, 12, 12, flat=.55, groove=3, depth=.10)
    extra = M()
    for s, z, c in ((1, .50, '#FF6FA8'), (1, .34, '#3CC7B0'), (-1, .46, '#8E6BE8')):
        a = math.radians(s * 58)
        k = R[0] * 1.13 * math.cos(math.asin(z))
        p = Vector((math.sin(a) * k, -math.cos(a) * k * .96, z * R[2] * 1.12))
        q = p + Vector((-s * .012, -.012, .040))
        extra.cap(p + Vector((s * .010, -.002, -.020)), q + Vector((s * .004, -.002, .004)), .0105, .0085, hexc(c, .3), 10)
    back = M()
    for k in range(9):
        a = math.radians(-100 + 25 * k)
        sx, cy = math.sin(a), math.cos(a)
        wv = .010 if k % 2 else -.010
        pts = [(sx * R[0] * .86, cy * R[1] * .78 - .02, .07), (sx * R[0] * 1.03, cy * R[1] * .99 - .015, -.05), (sx * R[0] * 1.03 + wv, cy * R[1] * 1.0 - .015, -.13), (sx * R[0] * .92, cy * R[1] * .90 - .015, -.215 - (.015 if k % 2 else 0))]
        back.tube(pts, [.040, .053, .052, .011], lock, 14, 12, groove=4, depth=.10, twist=.8)
    back = fuse(back, .0068, 1900, 1)
    ao(back, .10, .6)
    to_object(back, 'mar_melena__a', empty('mar_melena', head, (0, .05, 0)), angle=60)
    return shell, extra


def mireia_hair_a(R, head):
    """High ponytail."""
    H0, H1, TIP = hexc('#4A2C1B', .42), hexc('#855636', .38), hexc('#A8734A', .38)
    T = Vector((0, .66, .75)).normalized()

    def line(v):
        hl = .58 - .10 * smooth(0, .7, abs(v.x - .1)) - .55 * smooth(.62, 1.0, abs(v.x))
        side = v.z - hl + smooth(-.42, .30, v.y) * 1.5
        return min(side, (v.z + .66 + .1 * smooth(0, 1, v.y)) * 1.2)

    def gr(v):
        u = T.cross(Vector((1, 0, 0))).normalized()
        q = v - T
        return math.cos(20 * math.atan2(q.dot(Vector((1, 0, 0))), q.dot(u))) * smooth(.2, .7, q.length)
    shell = hair_shell(R, line, H0, H1, gr, thick=.022, back=.012, groove=.007)
    lock = lambda q, u, w: mix(mix(H0, H1, .36 + .4 * math.cos(w * TAU * 5)), TIP, smooth(.4, 1, u) * .8)
    shell.tube([(.050, -R[1] * .62, R[2] * .78), (-.045, -R[1] * .95, R[2] * .56), (-.132, -R[1] * .86, R[2] * .26), (-.168, -R[1] * .70, R[2] * .02)], [.016, .032, .026, .006], lock, 12, 14, flat=.55, groove=3, depth=.10)
    for s in (1, -1):
        shell.tube([(s * .150, -R[1] * .48, R[2] * .46), (s * .196, -R[1] * .52, -.02), (s * .186, -R[1] * .60, -.150)], [.016, .021, .005], lock, 10, 12, flat=.7)
    base = Vector((0, T.y * R[1], T.z * R[2])) * 1.10
    t = M()
    t.tube([(0, 0, 0), (0, .055, .040), (.012, .125, .005), (.020, .150, -.110), (.008, .118, -.235), (.026, .128, -.325)], [.030, .050, .068, .068, .050, .008], lock, 20, 26, groove=6, depth=.10, twist=1.4)
    t.torus((0, .012, .010), .034, .015, ORANGE, 22, 10, rot=Vector((0, .8, .6)).to_track_quat('Z', 'Y').to_euler())
    ao(t, .10, .5)
    to_object(t, 'mir_cua__a', empty('mir_cua', head, base), angle=60)
    return shell


def torso_a(mar, d, w, dp, mt, sy):
    """Dungarees with patches for one, open jacket and binoculars for the other."""
    T = d['torso']
    t = M()
    if mar:
        t.join(M().lathe([(w * .80, -.030), (w * 1.02, .02), (w * 1.02, .09), (w * .99, .16), (w * .94, T - .045), (w * .79, T - .015), (w * .52, T + .004), (.02, T + .006)], YELLOW, seg=36), mt)
        t.join(M().torus((0, 0, T + .002), w * .56, .010, TEAL, 24, 8), mt)
        t.join(M().lathe([(w * .80, -.045), (w * 1.13, -.040), (w * 1.16, .0), (w * 1.12, .06), (w * 1.09, .098), (w * 1.12, .102), (w * 1.12, .114), (w * 1.0, .116)], lambda q: DENIM2 if q.z > .1 else DENIM, seg=36), mt)
        t.join(panel(w, sy, -46, 46, .10, .196, 1.04, 1.015, .010, DENIM))
        t.join(panel(w, sy, -46, 46, .188, .200, 1.03, 1.025, .013, DENIM2))
        t.join(panel(w, sy, -22, 22, .118, .162, 1.05, 1.04, .015, DENIM2, 8))
        t.ell((0, -dp * 1.04 - .016, .140), (.013, .005, .013), hexc('#FF7FB2', .5), 12, 8)
        t.box((.66 * w, -dp * .90, .026), (.036, .012, .034), hexc('#FF9A2E', .6), .005, rot=(0, .3, .72))
        for s in (1, -1):
            t.tube([(s * .48 * w, -dp * 1.0, .188), (s * .46 * w, -dp * .76, T - .030), (s * .49 * w, -.01, T + .016), (s * .42 * w, dp * .8, T - .04), (s * .25 * w, dp * 1.05, .11)], [.0135, .0135], DENIM, 10, 18, flat=.45, up=(s, 0, 0))
            t.ell((s * .48 * w, -dp * 1.0 - .010, .186), (.0115, .006, .0115), GOLD, 12, 8)
        return t
    t.join(M().lathe([(w * .84, -.02), (w * .90, .05), (w * .92, .16), (w * .90, T - .045), (w * .70, T - .016), (w * .48, T + .002), (.02, T + .006)], WHITE, seg=32), mt)
    # jacket: open at the front, so the profile is swept only around the back and the sides
    n, prof = 34, cuts([(.90, .012), (1.12, .004), (1.17, .016), (1.18, .06), (1.15, .15), (1.14, .22), (1.08, T - .060), (.96, T - .026), (.78, T - .004), (.60, T + .012)], .028)
    for r in (0, 1):
        vs, fs = [], []
        for (k, z) in prof:
            for i in range(n + 1):
                a = math.radians(16 + 328 * i / n)
                q = w * k - r * .012
                vs.append((math.sin(a) * q, -math.cos(a) * q * sy, z))
        for j in range(len(prof) - 1):
            for i in range(n):
                f = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i]
                fs.append(f if r == 0 else f[::-1])
        t.add(vs, fs, lambda q: NAVY if q.z < .028 else ORANGE)
    for s in (1, -1):
        a = math.radians(16)
        t.tube([(s * math.sin(a) * w * k, -math.cos(a) * w * k * sy, z) for (k, z) in prof[1:]], [.009, .009], NAVY, 8, 24)
        t.tube([(s * .070, -dp * 1.10, .115), (s * .100, -dp * .86, .070)], [.0045, .0045], NAVY, 6, 5)
    t.tube([(-.078, -dp * .62, T + .012), (-.092, 0, T + .026), (-.062, dp * .86, T + .030), (0, dp * 1.12, T + .024), (.062, dp * .86, T + .030), (.092, 0, T + .026), (.078, -dp * .62, T + .012)], [.016, .026, .038, .044, .038, .026, .016], NAVY, 12, 24)
    # binoculars
    B0, B1 = hexc('#2A2C33', .4), hexc('#6B7A4E', .5)
    bz, by = T * .47, -dp * 1.20 - .024
    for s in (1, -1):
        t.cap((s * .026, by, bz + .034), (s * .026, by, bz - .004), .014, .018, B0, 14)
        t.cap((s * .028, by, bz - .004), (s * .030, by, bz - .040), .021, .024, B1, 14)
        t.ell((s * .030, by, bz - .062), (.018, .018, .006), hexc('#7FD0F0', .1), 12, 8)
        t.tube([(s * .030, by, bz + .030), (s * .058, -dp * 1.20, T * .74), (s * .070, -dp * .72, T + .008), (s * .062, .02, T + .040)], [.0052, .0052], LEATHER2, 8, 16)
    t.box((0, by, bz + .008), (.030, .020, .030), B0, .006)
    return t


def torso_mesh(mar, o, d):
    T = d['torso']
    w, dp = d['w'], d['dp']
    sy = dp / w
    mt = Matrix.Diagonal((1, sy, 1, 1))
    t = M()
    if o == 'a':
        return torso_a(mar, d, w, dp, mt, sy), mt, w, dp
    if o == 'e':
        c = hexc('#FBB9C8', .65) if mar else hexc('#FFFAF2', .65)
        if mar:
            prof = [(w * .80, -.030), (w * 1.12, -.036), (w * 1.17, -.026), (w * 1.12, .02), (w * 1.02, .09), (w * .97, .16), (w * .93, T - .045), (w * .78, T - .015), (w * .50, T + .004), (.02, T + .006)]
        else:
            prof = [(w * .72, .035), (w * .96, .030), (w * .985, .040), (w * .95, .09), (w * .93, .16), (w * .97, .235), (w * .90, T - .045), (w * .70, T - .018), (w * .46, T - .004), (.02, T)]
        t.join(M().lathe(prof, c, seg=36), mt)
        t.join(M().lathe([(w * .84, -.05), (w * .87, .0), (w * .84, .06), (w * .86, T - .05), (w * .74, T - .008), (w * .46, T + .010), (.02, T + .018)], SKIN, seg=30), mt)
        for s in (1, -1):
            t.tube([(s * .066, -dp * .74, T - .040), (s * .070, -.02, T + .013), (s * .066, dp * .66, T - .03)], [.0125, .0135, .0125], c, 10, 10, flat=.6)
        if mar:  # rainbow print
            for i, cc in enumerate(('#F0484E', '#FF9A2E', '#FFD83D', '#52C46A', '#3FA7E8')):
                r = .058 - i * .0088
                pts = [(math.cos(a) * r, -dp * 1.075 - .002 + (math.cos(a) * r) ** 2 * 4.6, .085 + math.sin(a) * r) for a in [math.pi * j / 8 for j in range(9)]]
                t.tube(pts, [.0052, .0052], hexc(cc, .5), 6, 16)
            for s in (1, -1):
                for q in (0, .014):
                    t.ell((s * (.042 + q), -dp * 1.075 + .006, .082), (.013, .008, .010), WHITE, 10, 8)
        else:  # cherries
            for (cx, cz) in ((-.062, .20), (.012, .225), (.066, .185), (-.026, .145), (.045, .115), (-.076, .095), (-.004, .07), (.082, .065)):
                yy = -dp * .985 * math.sqrt(max(.05, 1 - (cx / (w * .99)) ** 2))
                for s in (1, -1):
                    t.ell((cx + s * .0075, yy, cz), (.0068, .005, .0068), hexc('#F2567C', .35), 8, 6)
                t.tube([(cx - .0075, yy, cz + .005), (cx, yy - .002, cz + .017), (cx + .0075, yy, cz + .005)], [.0016, .0016], hexc('#4E9E4A', .6), 5, 6)
        return t, mt, w, dp
    if mar:
        a, b, c2 = hexc('#E8288E', .45), hexc('#F0479F', .45), hexc('#B81670', .5)
    else:
        a, b, c2 = hexc('#B79BE8', .45), hexc('#FF7F62', .45), hexc('#FFFFFF', .5)
    prof = [(w * .8, -.045)]
    zz, tot = -.045, T + .057
    for i in range(4):
        z0, z1 = zz + tot * i / 4, zz + tot * (i + 1) / 4
        bu = w * (1.20 - .05 * i)
        if i == 3:
            prof += [(bu * .93, z0 + .006), (bu * .98, z0 + .022), (bu * .90, z0 + .042), (bu * .62, z1 - .004)]
        else:
            prof += [(bu * .93, z0 + .006), (bu, (z0 + z1) / 2), (bu * .93, z1 - .006)]
    prof += [(.075, T + .018), (.082, T + .034), (.080, T + .052), (.064, T + .056), (.05, T + .03), (.02, T + .02)]

    def cf(q):
        if mar:
            return a if q.z < T + .012 else b
        return b if q.z < tot * .40 - .045 else (c2 if q.z < tot * .60 - .045 else a)
    t.join(M().lathe(cuts(prof, *((T + .012,) if mar else (tot * .40 - .045, tot * .60 - .045))), cf, seg=36), mt)
    t.box((0, -dp * 1.17, T * .44), (.012, .016, T * .92), WHITE if mar else hexc('#7E5FC4', .4), .004)
    t.ell((0, -dp * 1.24, T * .86), (.008, .006, .014), GOLD, 8, 6)
    return t, mt, w, dp


def hips_mesh(mar, o, w, dp):
    sy = dp / w
    hp = M()
    if o == 'e':
        sc = hexc('#6FB2F0', .7) if mar else hexc('#3E6BA6', .75)
        hem = hexc('#8CC4F6', .7) if mar else hexc('#86A9D2', .8)
    elif o == 'a':
        sc = hem = DENIM if mar else hexc('#33507F', .75)
    else:
        sc = hem = hexc('#26232C', .75)
    hp.join(M().lathe([(.02, -.062), (w * .62, -.060), (w * .95, -.035), (w * 1.02, .01), (w * .96, .042 if mar else .052), (w * .86, .050 if mar else .062), (.02, .05)], sc, seg=32), Matrix.Diagonal((1, sy * 1.02, 1, 1)))
    if o == 'e' and not mar:
        hp.ell((0, -dp * 1.0, .040), (.008, .006, .008), GOLD, 10, 8)
        hp.tube([(0, -dp * 1.03, .03), (0, -dp * 1.0, -.03)], [.0022, .0022], hem, 5, 5)
        for s in (1, -1):
            hp.tube([(s * .040, -dp * .97, .038), (s * .052, -dp * .94, .010), (s * .092, -dp * .72, .004)], [.0026, .0026], hem, 5, 8)
            for (x, z) in ((s * .070, -.018), (s * .030, -.030)):
                y = -dp * 1.02 * math.sqrt(max(.05, 1 - (x / (w * 1.02)) ** 2))
                hp.ell((x, y, z), (.0085, .004, .0085), WHITE, 8, 6)
                hp.ell((x, y - .003, z), (.0038, .003, .0038), GOLD, 6, 5)
    return fix(hp)


def backpack(mar, o, T, dp):
    bk = M()
    if mar:
        p0, p1, p2 = hexc('#49C3DC', .5), hexc('#FF8FB8', .45), hexc('#BDEBF4', .5)
    else:
        p0, p1, p2 = hexc('#A98BE0', .5), hexc('#F3A6D6', .45), hexc('#E2D3FA', .5)
    if o == 'a':
        p0, p1, p2 = LEATHER, LEATHER2, LEATHER3
    by = dp * (1.0 if o == 'e' else 1.18)
    bh = T * .80
    bk.box((0, by + .048, T * .50), (.185, .098, bh), p0, .042, seg=4)
    bk.box((0, by + .098, T * .34), (.140, .045, bh * .46), p2, .02, seg=3)
    bk.tube([(-.055, by + .122, T * .50), (0, by + .125, T * .515), (.055, by + .122, T * .50)], [.005, .005], p1, 6, 8)
    bk.tube([(-.082, by + .05, T * .60), (-.06, by + .055, T * .885), (0, by + .058, T * .915), (.06, by + .055, T * .885), (.082, by + .05, T * .60)], [.006, .006], p1, 6, 18)
    bk.torus((0, by + .03, T * .94), .020, .006, p1, 14, 6, rot=(math.pi / 2, 0, 0))
    heart = [(.026 * (math.sin(u) ** 3), .00187 * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u))) for u in [TAU * i / 24 for i in range(24)]]
    bk.poly(heart, .008, p1, (0, by + .122, T * .33), bevel=.002)
    if o == 'a':
        bk.box((0, by + .058, T * .80), (.178, .108, .050), p1, .020, seg=3)
        for s in (1, -1):
            bk.box((s * .046, by + .116, T * .68), (.018, .012, T * .22), p1, .004)
            bk.box((s * .046, by + .124, T * .62), (.024, .008, .020), GOLD, .003)
        if mar:  # a tiny tree house hangs from it
            x, y, z = .128, by + .030, T * .34
            bk.tube([(.088, by + .04, T * .62), (.118, y, T * .60), (x, y, z + .050)], [.003, .003], LEATHER2, 6, 8)
            bk.cap((x, y, z - .052), (x, y, z + .004), .011, .008, LEATHER2, 8)
            bk.ell((x + .012, y + .008, z + .040), (.030, .028, .024), hexc('#5DB548', .7), 12, 8)
            bk.ell((x - .010, y - .010, z + .030), (.022, .022, .018), hexc('#7CCB57', .7), 10, 7)
            bk.box((x, y - .004, z + .006), (.034, .032, .024), hexc('#E0A55C', .6), .003)
            bk.poly([(-.024, 0), (.024, 0), (0, .020)], .040, hexc('#D9552B', .6), (x, y - .004, z + .018))
        else:  # shell charm
            x, y, z = -.100, by + .050, T * .24
            bk.tube([(-.090, by + .05, T * .46), (x, y, z + .030)], [.003, .003], LEATHER2, 6, 5)
            for i in range(5):
                a = math.radians(-50 + 25 * i)
                bk.cap((x, y, z + .026), (x, y + math.sin(a) * .030, z + .026 - math.cos(a) * .042), .004, .0095, hexc('#FFD9CF', .35), 8)
    f = 1.03 if o == 'e' else 1.24 if o == 'm' else 1.09 if mar else 1.36
    for s in (1, -1):
        bk.tube([(s * .072, by + .01, T * .86), (s * .074, 0, T + (.016 if o == 'e' else .010)), (s * .078, -dp * f * .86, T * .72), (s * .086, -dp * f * .70, T * .42), (s * .100, 0, T * .22), (s * .085, by, T * .20)], [.015, .016, .016, .013, .008, .008], p1, 10, 26, flat=.42, up=(s, 0, 0))
    if mar:  # narrower back, narrower backpack
        bk.v = [Vector((v.x * .88, v.y, v.z)) for v in bk.v]
    return fix(bk)


def limb(parts, tris, voxel=.0055, smooth=3):
    m = M()
    for pts, radii, color in parts:
        m.tube(pts, radii, color, 22, 26)
    return fuse(m, voxel, tris, smooth)


def hand(m, z, r, s, color):
    """Small hand with the fingers a little bent, hanging from a wrist at height z."""
    m.ell((0, -.001, z - r * .55), (r * .60, r * .92, r * .85), color, 24, 16)
    for y, L in ((-.62, 1.75), (-.21, 1.95), (.21, 1.90), (.60, 1.65)):
        m.tube([(0, y * r, z - r * .8), (-s * r * .05, y * r * 1.04, z - r * (L - .35)), (-s * r * .40, y * r, z - r * L)], [r * .30, r * .29, r * .25], color, 12, 8)
    m.tube([(0, -r * .60, z - r * .30), (-s * r * .12, -r * 1.18, z - r * .72), (-s * r * .30, -r * 1.22, z - r * 1.18)], [r * .33, r * .32, r * .27], color, 12, 8)


def arm_mesh(mar, o, s, d):
    """The whole arm hangs from the shoulder and bends softly in the game; `f` only holds what goes on the wrist."""
    u, f = M(), M()
    U, L, r = d['up'], d['fo'], d['arm']
    wrist = -U - L * .92
    bare = (o == 'a' and mar) or o == 'e'
    skin = M()
    if bare:
        skin.tube([(-s * .012, 0, .004), (0, 0, -U * .30), (0, 0, -U), (0, -.003, -U - L * .45), (0, -.002, wrist - .004)], [r * 1.08, r * 1.04, r * .90, r * .86, r * .66], SKIN, 22, 30)
    else:
        skin.tube([(0, 0, wrist + L * .25), (0, 0, wrist - .004)], [r * .66, r * .66], SKIN, 16, 6)
    hand(skin, wrist, r, s, SKIN)
    u.join(fuse(skin, .0046, 1050 if bare else 620, 3))
    if o == 'a' and mar:
        u.lathe(cuts([(r * .8, -U * .56), (r * 1.22, -U * .60), (r * 1.34, -U * .58), (r * 1.36, -U * .48), (r * 1.32, -U * .2), (r * 1.16, .012), (r * .7, .030), (.004, .034)], -U * .47), lambda q: TEAL if q.z < -U * .47 else YELLOW, seg=20)
    elif not bare:
        if o == 'a':
            ca = cb = ORANGE
            cc, k = NAVY, 1.0
        elif mar:
            ca = cb = hexc('#E8288E', .45)
            cc, k = hexc('#B81670', .5), 1.12
        else:
            ca, cb, cc, k = hexc('#B79BE8', .45), hexc('#FF7F62', .45), hexc('#FFFFFF', .5), 1.12
        end = -U - L * .82
        zz = [.006 - (.006 - end) * i / 40 for i in range(41)]
        puff = (lambda z: .11 * abs(math.sin((z - .02) / .062 * math.pi)) ** .6 - .06) if o == 'm' else (lambda z: .045 * math.sin(z * 210) * math.exp(-((z + U) / .035) ** 2) + .03 * math.sin(z * 260) * smooth(end + .04, end, z))
        prof = [(r * k * (1.24 - .20 * smooth(-U * .6, end, z) + puff(z)) * smooth(.030, -.012, z) ** .5, z) for z in zz if z < .022]
        sl = M().lathe(cuts([(r * .8, end + .006)] + prof[::-1] + [(.004, .012)], -U * .96), lambda q: ca if q.z > -U * .96 else cb, seg=20)
        # shoulders lean into the body
        sl.v = [Vector((v.x - s * .020 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
        u.join(fix(sl))
        u.torus((0, 0, end - .002), r * k * .94, r * .27, cc, 20, 8)
        if o == 'a':
            u.ell((s * r * 1.06, 0, -U * .46), (r * .30, r * .58, r * .58), NAVY, 14, 8)
    hz = -L * .95 - r * .75
    if o == 'a' and mar and s < 0:  # bubble wand
        V = hexc('#A45BE0', .3)
        f.cap((.006, .030, hz - .002), (.006, -.125, hz + .012), .0085, .0075, V, 10)
        f.torus((.006, -.163, hz + .016), .036, .0075, V, 22, 8, rot=(0, math.pi / 2, 0))
        f.ell((.006, -.163, hz + .016), (.003, .031, .031), hexc('#BFEFFF', .08), 14, 8)
    if o == 'e':
        wz = -L * .78
        if mar and s < 0:  # bead bracelets
            cols = ['#F0484E', '#FFFFFF', '#3FA7E8', '#FFD83D', '#FF8FB8', '#FFFFFF', '#52C46A', '#FF9A2E']
            for q, zz in enumerate((wz, wz + .019)):
                for i in range(14):
                    a = TAU * i / 14
                    f.ell((math.cos(a) * r * .84, math.sin(a) * r * .84, zz), .0066, hexc(cols[(i * 3 + q * 2) % 8], .3), 7, 5)
        if not mar and s > 0:  # watch
            f.torus((0, 0, wz), r * .78, .006, hexc('#C9CED8', .25), 16, 8)
            f.ell((r * .82, 0, wz), (.007, .015, .015), hexc('#C9CED8', .2), 12, 8)
            f.ell((r * .98, 0, wz), (.004, .011, .011), hexc('#FFFFFF', .15), 10, 6)
    return u, f


def sole(f, fz, fl, color, line=None, w=.047, th=.026):
    """Footprint outline, wider at the toes."""
    pts = []
    for i in range(26):
        a = TAU * i / 26
        y = -math.cos(a) * fl * 1.08  # front is -y
        k = abs(math.sin(a)) ** .72 * (1 if math.sin(a) > 0 else -1)
        pts.append((k * w * (1.04 if y < 0 else .88 + .06 * math.cos(a * 2)), -y))
    m = M().poly(pts, th, color, bevel=.007)
    f.join(m, Matrix.Translation((0, -.018, fz - .040 + th / 2)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    if line:
        m = M().poly([(x * 1.012, y * 1.008) for x, y in pts], .0055, line)
        f.join(m, Matrix.Translation((0, -.018, fz - .040 + th * .55)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))


def shoe(f, fz, fl, r, body, cap, collar, height):
    b = M()
    flat = lambda v: Vector((v.x, v.y, max(v.z, -.45)))
    b.ell((0, -.018 - fl * .46, fz - .006), (.0435, fl * .56, .032), body, 28, 18, deform=flat)
    b.ell((0, -.018 + fl * .42, fz + .002), (.039, fl * .52, .038), body, 26, 18, deform=flat)
    b.tube([(0, -.020, fz + .004), (0, .006, fz + .028), (0, .010, fz + height)], [.034, r * .80, r * .80], body, 20, 10)

    def paint(p, n):
        if p.y < -.018 - fl * .74 - .5 * max(0, p.z - fz):
            return cap
        return body
    f.join(fuse(b, .0052, 620, 3, paint=paint))
    f.lathe([(r * .60, fz + height - .020), (r * .845, fz + height - .018), (r * .86, fz + height - .004), (r * .78, fz + height + .004), (r * .6, fz + height)], collar, seg=18, c=(0, .010, 0))


def laces(f, fz, color, rows):
    for y, z in rows:
        f.tube([(-.030, y + .006, z - .016), (-.012, y, z), (.012, y, z), (.030, y + .006, z - .016)], [.0055, .0062, .0062, .0055], color, 6, 8, flat=.7)


def leg_mesh(mar, o, d, s=1):
    """Same idea as the arm: the leg is one piece from hip to ankle, `f` is the shoe."""
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    calf = lambda c, k=1.0, end=.98: ([(0, 0, 0), (0, 0, -U * .5), (0, -.003, -U), (0, .007, -U - L * .40), (0, .001, -U - L * end)], [r * 1.08 * k, r * .99 * k, r * .84 * k, r * .87 * k, r * .60 * k], c)
    if o == 'e':
        u.join(limb([calf(SKIN)], 560))
        sc = hexc('#6FB2F0', .7) if mar else hexc('#3E6BA6', .75)
        hem = hexc('#8CC4F6', .7) if mar else hexc('#A9C3E2', .85)
        e = U * (.60 if mar else .34)
        u.lathe(cuts([(r * .7, -e + .01), (r * 1.17, -e), (r * 1.25, -e + .006), (r * 1.23, -e + .016), (r * 1.18, -e * .5), (r * 1.06, .02), (.02, .03)], -e + .013), lambda q: hem if q.z < -e + .013 else sc, seg=22)
    elif o == 'a' and mar:  # long dungarees, rolled at the ankle
        end = -U - L * .78
        fold = lambda z: .050 * math.sin(z * 190) * math.exp(-((z + U) / .030) ** 2) + .035 * math.sin(z * 230) * smooth(end + .05, end, z)
        prof = [(r * (1.17 - .10 * smooth(0, -U, z) + fold(z)), z) for z in [.012 + (end - .012) * i / 36 for i in range(37)]]
        u.lathe([(r * .7, end)] + prof[::-1] + [(r * .8, .026), (.004, .032)], DENIM, seg=20)
        u.box((s * .010, -r * 1.06, -U * .78), (.038, .016, .036), hexc('#FF8FB8' if s > 0 else '#FFD23F', .6), .005, rot=(0, .25 * s, 0))
        u.lathe([(r * .7, -U - L * .70), (r * 1.16, -U - L * .68), (r * 1.22, -U - L * .71), (r * 1.21, -U - L * .84), (r * .7, -U - L * .85)], DENIM2, seg=20)
        u.tube([(0, 0, -U - L * .7), (0, 0, -U - L * .98)], [r * .66, r * .60], SKIN, 14, 4)
    elif o == 'a':
        u.join(limb([calf(SKIN)], 560))
        e = U * .46
        nb, nh = hexc('#33507F', .75), hexc('#5F82B8', .8)
        u.lathe(cuts([(r * .7, -e + .01), (r * 1.17, -e), (r * 1.27, -e + .006), (r * 1.25, -e + .024), (r * 1.18, -e * .5), (r * 1.06, .02), (.02, .03)], -e + .025), lambda q: nh if q.z < -e + .025 else nb, seg=22)
    else:
        u.join(limb([calf(hexc('#26232C', .75), 1.03)], 480))
    fz = -L - .020
    fl = .078 if mar else .088
    if o == 'a' or mar == (o == 'e'):  # trainers
        P, P2 = hexc('#F47CA6', .55), hexc('#E0407F', .55)
        if o == 'a':
            P, P2 = (hexc('#EC4B45', .55), hexc('#C22F33', .55)) if mar else (ORANGE, NAVY)
        shoe(f, fz, fl, r, P, WHITE, P2, .054)
        sole(f, fz, fl, WHITE, P2)
        f.lathe([(r * .5, fz + .045), (r * .66, fz + .050), (r * .69, fz + .074), (r * .55, fz + .078)], WHITE, seg=16, c=(0, .010, 0))
        laces(f, fz, WHITE, ((-.058, fz + .029), (-.040, fz + .036), (-.022, fz + .045)))
    elif not mar:  # sandals
        b = M()
        b.ell((0, -.030, fz - .008), (.032, fl * .80, .022), SKIN, 26, 16)
        b.tube([(0, .012, fz - .004), (0, .010, fz + .040)], [.030, r * .60], SKIN, 16, 8)
        for i, (x, y, q) in enumerate(((-.021, -.088, .0125), (-.007, -.094, .0095), (.005, -.091, .0088), (.016, -.085, .0082), (.025, -.077, .0078))):
            b.cap((x * -s, y + .020, fz - .016), (x * -s, y, fz - .017), q, q, SKIN, 10)
        f.join(fuse(b, .005, 560, 2))
        sole(f, fz, fl, hexc('#F4EEE4', .6), hexc('#C9A06A', .7), th=.018)
        for q, hh in ((-.066, .014), (-.044, .022), (.030, .034)):
            f.tube([(-.038, q, fz - .022), (-.031, q, fz + hh * .45), (0, q, fz + hh), (.031, q, fz + hh * .45), (.038, q, fz - .022)], [.008, .008], WHITE, 8, 14, flat=.5)
    else:  # boots
        B, B2 = hexc('#3B3440', .6), hexc('#E8288E', .5)
        shoe(f, fz, fl, r * 1.16, B, hexc('#211D26', .5), B, .078)
        sole(f, fz, fl, hexc('#211D26', .7), B2, .050)
        f.torus((0, .010, fz + .080), r * .92, .011, B2, 18, 8)
        laces(f, fz, B2, ((-.056, fz + .030), (-.038, fz + .040), (-.022, fz + .052)))
    return u, f


def colors_neu(mar):
    """Snow suit: main, second, trim, trousers, gloves."""
    if mar:
        return hexc('#FF5FA2', .5), hexc('#FFF6FA', .55), hexc('#37C4C9', .45), hexc('#8E5BD0', .55), hexc('#37C4C9', .5)
    return hexc('#2FA3E6', .5), hexc('#FFFFFF', .55), hexc('#FF8A3C', .45), hexc('#27406E', .6), hexc('#FF8A3C', .5)


def torso_neu(mar, d):
    """Padded ski jacket with a furry collar and a hood that rests on the back."""
    T, w, dp = d['torso'], d['w'], d['dp']
    mt = Matrix.Diagonal((1, dp / w, 1, 1))
    c, c2, tr, _, _ = colors_neu(mar)
    t = M()
    H0 = -.055
    prof = [(w * .8, H0 + .004), (w * 1.22, H0), (w * 1.30, H0 + .016)]
    for i in range(1, 15):
        z = H0 + .016 + (T - H0 - .05) * i / 14
        k = 1.28 - .16 * (i / 14) ** 2 - .055 * (abs(math.cos(i / 14 * math.pi * 3)) ** 6)
        prof.append((w * k, z))
    prof += [(w * .92, T - .014), (w * .66, T + .006), (.07, T + .018), (.02, T + .018)]
    band = (T * .52, T * .70)
    t.join(M().lathe(cuts(prof, *band), lambda q: c2 if band[0] < q.z < band[1] else c, seg=36), mt)
    t.join(M().lathe([(w * 1.0, H0 - .012), (w * 1.24, H0 - .010), (w * 1.25, H0 + .012), (w * 1.0, H0 + .014)], tr, seg=30), mt)
    q = M()
    for i in range(16):
        a = TAU * i / 16
        q.ell((math.sin(a) * w * .74, -math.cos(a) * dp * .82, T + .020 + .006 * math.sin(i * 2.4)), (.034, .032, .030), WHITE, 10, 7)
    t.join(fuse(q, .0085, 700, 3))
    t.ell((0, dp * 1.12, T - .012), (w * .82, .050, .062), c, 20, 12)
    t.ell((0, dp * 1.12 + .012, T + .016), (w * .62, .036, .036), c2, 16, 8)
    y = -dp * 1.27
    t.box((0, y + .004, T * .40), (.012, .016, T * .84), tr, .004)
    t.ell((0, y - .006, T * .80), (.009, .007, .016), GOLD, 8, 6)
    for s in (1, -1):  # pockets
        t.box((s * w * .56, y * .885, T * .24), (.055, .012, .012), tr, .004, rot=(0, s * .5, s * .32))
    # ski pass hanging from the pocket
    t.box((w * .62, y * .90, T * .10), (.034, .006, .046), hexc('#FFD83D', .4), .003, rot=(0, .1, .32))
    return fix(t)


def gorra_neu(mar, R):
    """Knitted hat with a pompom and the ski goggles on it. Origin in the middle of the head."""
    c, c2, tr, _, _ = colors_neu(mar)
    a, b = (c, c2) if mar else (hexc('#FF8A3C', .6), c2)
    m = M()
    k = 1.17 if mar else 1.21
    RX, RY, RZ = R
    R = RX
    z0 = R * .36
    e = k * .955  # the band hugs the hair
    prof = [(R * .9, z0 - .004), (R * e * .985, z0 - .012), (R * e * 1.02, z0 + .012), (R * e * 1.02, z0 + .044), (R * e * .985, z0 + .054)]
    a0 = math.asin((z0 + .054) / (R * k * 1.05))
    for i in range(1, 12):
        u = a0 + (math.pi / 2 - a0) * i / 11
        prof.append((max(.003, math.cos(u) * R * k * 1.02), math.sin(u) * R * k * 1.05))
    st = (z0 + .054, z0 + .075, z0 + .096)
    m.lathe(cuts(prof, *st), lambda q: b if (q.z < st[0] or st[1] < q.z < st[2]) else a, seg=44, wob=lambda u, z: 1 + .010 * math.cos(u * 30))
    m.ell((0, 0, R * k * 1.05 + .030), (.050, .050, .047), b, 16, 12, deform=lambda v: v * (1 + .10 * math.sin(v.x * 19) * math.sin(v.y * 17 + v.z * 15)))
    # goggles: strap, frame and mirror lens
    zz = z0 + .036
    m.torus((0, 0, zz), R * e * 1.035, .012, hexc('#2B2F42', .5), 40, 7)
    for (w2, h2, th, col, off) in ((R * .72, .043, .024, WHITE, .0), (R * .64, .033, .030, tr, .010)):
        vs, fs, n = [], [], 18
        for i in range(n + 1):
            u = -1 + 2 * i / n
            ang = u * w2 / (R * e)
            hh = h2 * max(.0, 1 - abs(u) ** 5) ** .5 * (1 - .28 * math.exp(-(u / .16) ** 2)) + .001
            for (rr, zc) in ((R * e * 1.02, -hh), (R * e * 1.02 + th + off, -hh * .8), (R * e * 1.02 + th + off, hh * .8), (R * e * 1.02, hh)):
                vs.append((math.sin(ang) * rr, -math.cos(ang) * rr, zz + .004 + zc))
        for i in range(n):
            for j in range(3):
                p = i * 4 + j
                fs.append([p, p + 4, p + 5, p + 1])
        m.add(vs, fs, col)
    m.v = [Vector((v.x, v.y * RY / RX, v.z * RZ / RX)) for v in m.v]
    return fix(m)


def arm_neu(mar, s, d):
    u, f = M(), M()
    U, L, r = d['up'], d['fo'], d['arm']
    c, c2, tr, _, gl = colors_neu(mar)
    end = -U - L * .80
    zz = [.006 - (.006 - end) * i / 36 for i in range(37)]
    prof = [(r * (1.52 - .22 * smooth(-U * .5, end, z) - .10 * abs(math.cos((z - .02) / .075 * math.pi)) ** 5) * smooth(.030, -.012, z) ** .5, z) for z in zz if z < .022]
    b0, b1 = -U * .80, -U * .45
    sl = M().lathe(cuts([(r * .8, end + .006)] + prof[::-1] + [(.004, .012)], b0, b1), lambda q: c2 if b0 < q.z < b1 else c, seg=20)
    sl.v = [Vector((v.x - s * .020 * smooth(-.045, .012, v.z), v.y, v.z)) for v in sl.v]
    u.join(fix(sl))
    # gloves with a cuff
    wrist = -U - L * .92
    q = M()
    q.ell((0, -.002, wrist - r * .95), (r * .84, r * 1.12, r * 1.22), gl, 16, 12)
    q.tube([(0, -r * .60, wrist - r * .30), (-s * r * .12, -r * 1.32, wrist - r * .80), (-s * r * .25, -r * 1.36, wrist - r * 1.30)], [r * .50, r * .48, r * .40], gl, 10, 6)
    u.join(fuse(q, .0085, 300, 2))
    u.lathe([(r * .8, end - .016), (r * 1.20, end - .014), (r * 1.26, end + .010), (r * .9, end + .012)], tr, seg=18)
    return u, f


def leg_neu(mar, d, s):
    """Padded trousers and ski boots."""
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    c, c2, tr, pt, _ = colors_neu(mar)
    end = -U - L * .72
    prof = [(r * (1.36 - .10 * smooth(0, -U, z) + .14 * smooth(-U - L * .3, end, z) + .035 * math.sin(z * 120)), z) for z in [.012 + (end - .012) * i / 26 for i in range(27)]]
    u.lathe([(r * .8, end)] + prof[::-1] + [(r * .9, .026), (.004, .032)], pt, seg=20)
    for sg in (s,):
        u.tube([(sg * r * 1.30, 0, -U * .12), (sg * r * 1.31, 0, -U * .6), (sg * r * 1.30, 0, -U * .95)], [.008, .008], c, 6, 8, flat=.4, up=(sg, 0, 0))
    fz, fl = -L - .020, .078 if mar else .088
    B = c if mar else hexc('#F4F7FA', .4)
    shoe(f, fz, fl * 1.04, r * 1.42, B, tr, tr, .098)
    sole(f, fz, fl * 1.06, hexc('#2B2F42', .6), tr, .052, .034)
    for y, z in ((-.062, fz + .032), (-.036, fz + .050)):
        f.tube([(-.040, y + .012, z - .020), (0, y - .002, z), (.040, y + .012, z - .020)], [.0075, .0075], tr, 6, 8, flat=.6)
    return u, f


def torso_mar(mar, d):
    """Swimsuit under a life jacket."""
    T, w, dp = d['torso'], d['w'], d['dp']
    mt = Matrix.Diagonal((1, dp / w, 1, 1))
    t = M()
    suit = hexc('#37C4C9', .5) if mar else hexc('#7C5BD6', .5)
    v0, v1, v2 = (hexc('#FFD02E', .5), hexc('#FF8A3C', .5), hexc('#FFFFFF', .4)) if mar else (hexc('#FF6B4A', .5), hexc('#FFD02E', .5), hexc('#FFFFFF', .4))
    t.join(M().lathe([(w * .84, -.05), (w * .90, .0), (w * .88, .06), (w * .88, T - .05), (w * .74, T - .010), (w * .60, T - .002)], suit, seg=30), mt)
    t.join(M().lathe([(w * .62, T - .006), (w * .46, T + .010), (.02, T + .018)], SKIN, seg=24), mt)
    # jacket in three padded rings, open at the neck
    z0, z1 = .012, T * .86
    prof = [(w * .86, z0)]
    for i in range(3):
        a, b = z0 + (z1 - z0) * i / 3, z0 + (z1 - z0) * (i + 1) / 3
        prof += [(w * 1.13, a + .006), (w * 1.26, (a + b) / 2), (w * 1.13, b - .006)]
    prof += [(w * .84, z1 + .002)]
    cz = z0 + (z1 - z0) * 2 / 3
    t.join(M().lathe(cuts(prof, cz), lambda q: v0 if q.z > cz else v1, seg=34), mt)
    for s in (1, -1):  # shoulders
        t.tube([(s * .064, -dp * 1.05, T * .80), (s * .072, -dp * .55, T + .012), (s * .074, 0, T + .030), (s * .070, dp * .62, T + .006), (s * .062, dp * 1.05, T * .78)], [.026, .024, .023, .024, .026], v0, 12, 14, flat=.75)
    y = -dp * 1.25
    t.box((0, y + .006, (z0 + z1) / 2), (.010, .016, z1 - z0 - .010), hexc('#2B2F42', .5), .003)
    for z in (z0 + (z1 - z0) / 3, cz):
        t.join(M().torus((0, 0, z), w * 1.145, .0085, hexc('#2B2F42', .5), 34, 6), mt)
        t.box((0, y - .002, z), (.044, .016, .026), v2, .005)
        t.box((0, y - .010, z), (.020, .006, .012), hexc('#2B2F42', .5), .002)
    # whistle
    t.cap((.060, y * .93, T * .60), (.078, y * .89, T * .60), .008, .008, hexc('#E8434A', .3), 8)
    return fix(t)


def leg_mar(mar, d, s):
    """Bare legs and bare feet."""
    u, f = M(), M()
    U, L, r = d['thigh'], d['shin'], d['leg']
    u.join(limb([([(0, 0, .004), (0, 0, -U * .5), (0, -.003, -U), (0, .007, -U - L * .40), (0, .001, -U - L * .98)], [r * 1.10, r * 1.0, r * .84, r * .87, r * .60], SKIN)], 480))
    fz, fl = -L - .020, .078 if mar else .088
    b = M()
    b.ell((0, -.030, fz - .014), (.032, fl * .80, .024), SKIN, 22, 14)
    b.tube([(0, .012, fz - .008), (0, .010, fz + .040)], [.030, r * .60], SKIN, 14, 8)
    for x, y, q in ((-.021, -.088, .0125), (-.007, -.094, .0095), (.005, -.091, .0088), (.016, -.085, .0082), (.025, -.077, .0078)):
        b.cap((x * -s, y + .020, fz - .024), (x * -s, y * (.92 if mar else 1), fz - .025), q, q, SKIN, 8)
    f.join(fuse(b, .0055, 420, 2))
    return u, f


def build(sis):
    d = D[sis]
    R, T, mar = d['R'], d['torso'], sis == 'mar'
    root = empty(sis)
    hips = empty(f'{sis}_hips', root, (0, 0, d['hip']))
    torso = empty(f'{sis}_torso', hips, (0, 0, .02))
    head = empty(f'{sis}_head', torso, (0, 0, T + d['headz'] - .02))
    h = head_mesh(R, d['galta'])
    shell = soft_hair((martina_hair if mar else mireia_hair)(R, head), R, 4300)
    ao(h, .12, .45, others=[shell])
    ao(shell, .10, .45, others=[h])
    to_object(h, f'{sis}_head__c', head, angle=80)
    to_object(shell, f'{sis}_hair__c', head, angle=80)
    alt = (martina_hair_a if mar else mireia_hair_a)(R, head)
    alt, extra = alt if mar else (alt, M())
    alt = soft_hair(alt, R, 4300).join(extra)
    ao(alt, .10, .45, others=[h])
    to_object(alt, f'{sis}_hair__a', head, angle=80)
    face(sis, R, head, d['brow'], d['eye'])
    for o in 'aem':
        t, mt, w, dp = torso_mesh(mar, o, d)
        fix(t)
        hp = hips_mesh(mar, o, w, dp)
        bk = backpack(mar, o, T, dp)
        t0 = M().join(t)
        ao(t, .10, .55, others=[bk])
        ao(bk, .10, .5, others=[t0])
        ao(hp, .08, .5)
        t.join(bk)
        to_object(t, f'{sis}_torso__{o}', torso, angle=60)
        to_object(hp, f'{sis}_hips__{o}', hips, angle=60)
    # n: snow suit for Andorra. b: swimsuit and life jacket for the sea
    w, dp = d['w'], d['dp']
    sy = dp / w
    for o, t, col, k in (('n', torso_neu(mar, d), colors_neu(mar)[3], 1.16), ('b', torso_mar(mar, d), hexc('#37C4C9', .5) if mar else hexc('#7C5BD6', .5), 1.0)):
        ao(t, .10, .55)
        hp = fix(M().lathe([(.02, -.062 * k), (w * .62 * k, -.060 * k), (w * .95 * k, -.035), (w * 1.02 * k, .01), (w * .92 * k, .050), (.02, .05)], col, seg=30))
        hp.v = [Vector((v.x, v.y * sy * 1.02, v.z)) for v in hp.v]
        ao(hp, .08, .5)
        to_object(t, f'{sis}_torso__{o}', torso, angle=60)
        to_object(hp, f'{sis}_hips__{o}', hips, angle=60)
    g = gorra_neu(mar, R)
    ao(g, .08, .45)
    to_object(g, f'{sis}_gorra__n', head, angle=70)
    for s, tag in ((1, 'L'), (-1, 'R')):
        A = empty(f'{sis}_arm{tag}', torso, (s * d['sh'], 0, T - .038))
        F = empty(f'{sis}_fore{tag}', A, (0, 0, -d['up']))
        G = empty(f'{sis}_leg{tag}', hips, (s * d['legx'], 0, -.025))
        K = empty(f'{sis}_shin{tag}', G, (0, 0, -d['thigh']))
        for o in 'aemnb':
            if o != 'b':  # with the life jacket, the bare arms of the summer clothes
                u, f = arm_neu(mar, s, d) if o == 'n' else arm_mesh(mar, o, s, d)
                w2 = 'eb' if o == 'e' else o
                ao(u, .06, .3), ao(f, .05, .35)
                to_object(u, f'{sis}_arm{tag}__{w2}', A, angle=60)
                if f.v:
                    to_object(f, f'{sis}_fore{tag}__{w2}', F, angle=60)
            u, f = leg_neu(mar, d, s) if o == 'n' else leg_mar(mar, d, s) if o == 'b' else leg_mesh(mar, o, d, s)
            ao(u, .07, .35), ao(f, .06, .45)
            to_object(u, f'{sis}_leg{tag}__{o}', G, angle=60)
            to_object(f, f'{sis}_shin{tag}__{o}', K, angle=60)
    return root


reset()
# ONLY=papis, ONLY=tiets, ONLY=avis, ONLY=amics or ONLY=nenes builds just those, to look at them while they are being modelled
SOLS = os.environ.get('ONLY') if os.environ.get('ONLY') in ('papis', 'tiets', 'avis', 'amics', 'nenes') else None
import papis, tiets, avis, amics
if SOLS in (None, 'nenes'):
    a = build('mar')
    b = build('mir')
if SOLS in (None, 'papis'):
    papis.build('pap')
    papis.build('mam')
if SOLS in (None, 'tiets'):
    tiets.build('tio')
    tiets.build('tia')
if SOLS in (None, 'avis'):
    avis.build('avi')
    avis.build('iai')
if SOLS in (None, 'amics'):
    for k in amics.AM:
        amics.build(k)
export(OUT)
tri = {}
for ob in bpy.data.objects:
    if ob.type == 'MESH':
        k = ob.name[:3] + ob.name[-3:]
        tri[k] = tri.get(k, 0) + sum(len(p.vertices) - 2 for p in ob.data.polygons)
print('TRI', tri)
if SHOT:
    if SOLS == 'amics':
        for i, k in enumerate(amics.AM):
            bpy.data.objects[k].location.x = (i - 2) * .62
        render(SHOT + '/amics.png', (0, 0, .72), 7.4, (1600, 900), az=10, el=6, lens=95)
        render(SHOT + '/amics_back.png', (0, 0, .72), 7.4, (1600, 900), az=165, el=10, lens=95)
    if SOLS in (None, 'papis'):
        papis.shots(SHOT, 'papis', {'pap': -.32, 'mam': .30})
    if SOLS in (None, 'tiets'):
        papis.shots(SHOT, 'tiets', {'tio': -.32, 'tia': .30})
    if SOLS in (None, 'avis'):
        papis.shots(SHOT, 'avis', {'avi': -.32, 'iai': .30})
if SHOT and SOLS in (None, 'nenes'):
    for ob in bpy.data.objects:  # the grown-ups stand on the same spot
        if ob.type == 'MESH' and ob.name[:3] in ('pap', 'mam', 'tio', 'tia', 'avi', 'iai', *amics.AM):
            ob.hide_render = True
            ob.name = ob.name.replace('__', '_')
    a.location.x = -.34
    b.location.x = .30

    def outfit(o):
        for ob in bpy.data.objects:
            tag = ob.name.split('__')[-1]
            if ob.type == 'MESH' and tag != 'c' and '__' in ob.name:
                ob.hide_render = o not in tag
            if ob.name in ('mar_hair__c', 'mir_hair__c', 'mar_tailL__c', 'mar_tailR__c', 'mir_hairB__c', 'mir_hat__c'):
                ob.hide_render = o == 'a'
    outfit('a')
    render(SHOT + '/pers_a.png', (0, 0, .74), 5.2, (1000, 1000), az=14, el=7, lens=95)
    render(SHOT + '/pers_a_cara.png', (-.02, 0, 1.0), 3.0, (1300, 800), az=-12, el=2, lens=95)
    render(SHOT + '/pers_a_back.png', (0, 0, .74), 5.2, (1000, 1000), az=155, el=12, lens=95)
    outfit('e')
    render(SHOT + '/pers_e.png', (0, 0, .74), 5.2, (1100, 1100), az=14, el=7, lens=95)
    render(SHOT + '/pers_cara.png', (-.02, 0, 1.0), 3.0, (1300, 800), az=8, el=2, lens=95)
    render(SHOT + '/pers_back.png', (0, 0, .74), 5.2, (900, 900), az=160, el=12, lens=95)
    outfit('m')
    render(SHOT + '/pers_m.png', (0, 0, .74), 5.2, (900, 900), az=-24, el=7, lens=95)
    for o in 'nb':
        outfit(o)
        if o == 'n':
            for ob in bpy.data.objects:
                if ob.name == 'mir_hat__c':
                    ob.hide_render = True
        render(SHOT + f'/pers_{o}.png', (0, 0, .74), 5.2, (900, 900), az=14, el=7, lens=95)
        render(SHOT + f'/pers_{o}2.png', (0, 0, .74), 5.2, (900, 900), az=150, el=10, lens=95)
