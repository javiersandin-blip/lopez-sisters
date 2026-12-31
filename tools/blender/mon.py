"""Objectes del mon: cabana, furgoneta, far, arbres, animals i peces de joc.

Origin of every asset = centre of its base. Front = -Y (+Z in the game).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
SHOT = ARGS[1] if len(ARGS) > 1 and ARGS[1] else None
A = {}
FAR = {}
# ONLY=gat,lloro builds just those, to look at them while they are being modelled
ONLY = [n for n in os.environ.get('ONLY', '').split(',') if n]
H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .5), H('#F7B92E', .25)
RED, PINK = H('#E8434A', .4), H('#FF7FB2', .4)


def asset(name, ao_dist=.5, ao_pow=.6, ground=True, angle=40, rays=24):
    def deco(fn):
        if ONLY and name not in ONLY:
            return fn
        res = fn()
        m, e, low = (tuple(res) + (None, None))[:3] if isinstance(res, tuple) else (res, None, None)
        ao(m, ao_dist, ao_pow, rays, ground=-.001 if ground else None)
        if low:
            ao(low, ao_dist, ao_pow, rays, ground=-.001 if ground else None)
            FAR[name] = low
        A[name] = (m, e, angle)
        return fn
    return deco


def heart(k, n=28):
    return [(k * (math.sin(u) ** 3), k * .0625 * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u))) for u in [TAU * i / n for i in range(n)]]


def star(r0, r1, n=5):
    return [((r0 if i % 2 == 0 else r1) * math.sin(math.pi * i / n), (r0 if i % 2 == 0 else r1) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def eyes(m, c, dx, r, look=(0, -1, 0), z=0):
    """Pair of friendly eyes on a face looking to -Y."""
    for s in (1, -1):
        p = Vector(c) + Vector((s * dx, 0, 0))
        m.ell(p, (r, r * .6, r * 1.15), WHITE, 12, 9)
        m.ell(p + Vector((-s * r * .1, -r * .42, 0)), (r * .66, r * .36, r * .8), H('#241510', .1), 12, 8)
        m.ell(p + Vector((r * .2, -r * .74, r * .32)), (r * .22, r * .1, r * .22), WHITE, 8, 6)


# =================================================================== CABANA
@asset('cabana', 1.1, .62, rays=30)
def cabana():
    m, e = M(), M()
    rnd = random.Random(2)
    W1, W2, W3 = H('#D9822F', .55), H('#C56E25', .55), H('#E39A45', .55)
    DK, RD = H('#8E4A1E', .6), H('#A5301F', .5)
    ROOF = H('#3E444C', .6)
    # deck
    for i in range(13):
        y = -4.3 + i * .36
        m.box((0, y, .27), (9.4, .335, .12), mix(H('#B98F62', .8), H('#D0AB7E', .8), rnd.random()), .03)
    m.box((0, -2.2, .11), (9.2, 4.4, .20), H('#7D5A3B', .85), .04)
    # log walls (front y=-2.0, back y=3.4, x=+-4.1)
    n = 12
    hh = 2.95 / n
    for i in range(n):
        z = .35 + hh * (i + .5)
        c = [W1, W2, W3][rnd.randrange(3)]
        m.box((0, -2.0, z), (8.7, .26, hh * .97), c, .055)
        c = [W1, W2, W3][rnd.randrange(3)]
        m.box((0, 3.4, z), (8.7, .26, hh * .97), c, .055)
        for s in (1, -1):
            c = [W1, W2, W3][rnd.randrange(3)]
            m.box((s * 4.1, .7, z), (.26, 5.9, hh * .97), c, .055)
    # gables
    for i in range(8):
        z = 3.3 + hh * (i + .5)
        w = 8.7 * (1 - (z - 3.2) / 2.35)
        if w > .3:
            for y in (-2.0, 3.4):
                m.box((0, y, z), (w, .24, hh * .97), [W1, W2, W3][rnd.randrange(3)], .05)
    # roof: ridge along Y
    for s in (1, -1):
        ang = math.atan2(2.35, 4.75)
        L = 5.75
        cx, cz = s * L / 2 * math.cos(ang), 5.72 - L / 2 * math.sin(ang)
        m.box((cx, -.65, cz), (L, 9.3, .16), ROOF, .05, rot=(0, s * ang, 0))
        m.box((cx, -.65, cz - .13), (L - .1, 9.1, .10), DK, .03, rot=(0, s * ang, 0))
        for k in range(9):  # shingle rows
            d = .35 + k * .62
            m.box((s * d * math.cos(ang), -.65, 5.83 - d * math.sin(ang)), (.60, 9.34, .06), mix(H('#4A515A', .6), H('#353A42', .6), (k % 3) / 2), .02, rot=(0, s * (ang - .06), 0))
        for y in (-5.25, 3.95):
            m.box((cx, y, cz + .0), (L + .05, .14, .30), H('#2C3036', .5), .03, rot=(0, s * ang, 0))
        for y in (-4.4, -3.1):  # rafters
            m.box((cx, y, cz - .28), (L - .4, .16, .20), W2, .03, rot=(0, s * ang, 0))
    m.box((0, -.65, 5.80), (.34, 9.36, .16), H('#2C3036', .5), .05)
    # porch posts and stepped beams
    for x in (-4.1, 0.6, 4.1):
        m.box((x, -4.15, 1.75), (.24, .24, 2.85), W2, .04)
        for k in range(4):
            w = .95 - k * .20
            m.box((x, -4.15, 3.02 - k * .19), (w, .30, .185), [W1, W3][k % 2], .04)
    m.box((0, -4.15, 3.20), (9.2, .26, .24), W1, .05)
    m.box((0, -4.15, 4.02), (6.6, .22, .22), W3, .05)
    m.box((0, -4.15, 4.2), (.24, .22, 2.2), W2, .04)
    for x in (-4.1, 4.1):
        for k in range(3):
            m.box((x, -3.1, 3.05 + k * .0), (.24, 2.3, .24), W1, .05)
    # railing on both ends
    for s in (1, -1):
        for k in range(5):
            m.box((s * 4.1, -3.15, .46 + k * .19), (.22, 2.1, .18), [W1, W2, W3][k % 3], .04)
        for k in range(5):
            m.box((s * 3.75, -4.15, .46 + k * .19), (.95, .22, .18), [W2, W3, W1][k % 3], .04)
    # door
    m.box((-.55, -2.16, 1.42), (1.30, .12, 2.24), RD, .03)
    m.box((-.55, -2.20, 1.40), (1.02, .12, 2.06), H('#E0A553', .5), .03)
    m.box((-.55, -2.25, 2.0), (.66, .06, .60), H('#4C2C14', .5), .02)
    for x in (-.69, -.41):
        for z in (1.88, 2.13):
            e.box((x, -2.285, z), (.24, .02, .21), H('#FFD27A', .3), .005)
    m.ell((-.16, -2.29, 1.38), .05, GOLD, 10, 8)
    m.box((-.55, -2.24, .9), (.62, .05, .55), H('#C98A3C', .5), .02)
    heart_ = heart(.12)
    m.poly(heart_, .05, RD, (-.55, -2.28, .92), bevel=.01)
    # windows with white curtains
    for x in (-2.75, 2.2):
        m.box((x, -2.14, 1.92), (1.75, .16, 1.42), RD, .035)
        m.box((x, -2.18, 1.92), (1.44, .14, 1.12), H('#C98A3C', .5), .03)
        e.box((x, -2.245, 1.92), (1.26, .02, .94), H('#FFCF78', .3), .005)
        m.box((x, -2.26, 1.92), (.09, .05, 1.0), H('#C98A3C', .5), .015)
        for s in (1, -1):
            for q in range(4):
                m.ell((x + s * (.17 + q * .13), -2.262, 1.62 + .02 * (q % 2)), (.075, .02, .20), WHITE, 10, 6)
        m.box((x, -2.28, 1.18), (1.95, .24, .09), RD, .02)
        m.box((x, -2.28, 2.68), (2.0, .26, .10), RD, .02)
        for q in range(7):  # flowers on the sill
            m.ell((x - .72 + q * .24, -2.34, 1.32 + .03 * (q % 2)), (.12, .10, .10), H('#4FA045', .7), 8, 6)
            m.ell((x - .72 + q * .24, -2.41, 1.40 + .04 * (q % 2)), .065, [H('#FF5C7A', .5), H('#FFD23D', .5), H('#FFFFFF', .5)][q % 3], 8, 6)
    # side windows
    for s in (1, -1):
        m.box((s * 4.25, .9, 1.92), (.12, 1.5, 1.3), RD, .03)
        e.box((s * 4.33, .9, 1.92), (.02, 1.2, 1.0), H('#FFCF78', .3), .005)
        m.box((s * 4.34, .9, 1.92), (.05, .08, 1.05), H('#C98A3C', .5), .01)
    # chimney
    m.box((2.6, 1.6, 5.2), (.85, .85, 2.0), H('#9C9691', .8), .08)
    m.box((2.6, 1.6, 6.25), (1.05, 1.05, .18), H('#7E7873', .8), .05)
    # porch lamp and stacked logs
    e.ell((.75, -4.35, 2.75), (.12, .12, .15), H('#FFD98A', .3), 12, 9)
    m.lathe([(.02, 0), (.15, .02), (.05, .12), (.02, .2)], H('#3A3A40', .4), (.75, -4.35, 2.88), 12)
    for r_ in range(3):
        for k in range(4 - r_):
            y, z = -2.45 - (k + r_ * .5) * .24, .46 + r_ * .21
            m.lathe([(.02, -.35), (.115, -.35), (.115, .35), (.02, .35)], lambda q: H('#E7C08A', .7) if abs(q.z) > .34 else H('#8A5A34', .8), (3.3, y, z), 10, rot=(0, math.pi / 2, 0))
    return m, e


# =================================================================== FURGONETA
@asset('furgoneta', .8, .6)
def furgoneta():
    m, e = M(), M()
    # body: rounded box shaped with a deform; front = -Y
    P0, P1 = H('#FF8FB8', .28), H('#FFF6EA', .3)
    bands = [H(c, .28) for c in ('#8D6BE0', '#3FA7E8', '#52C46A', '#FFD83D', '#FF9A2E', '#F0484E')]

    def wave(x, y):  # lower edge of the rainbow: it runs along the sides and makes a V at the front
        side = .98 + .16 * math.sin(y * 2.1)
        return side - .34 * (1 - min(1, abs(x) / .74) ** 1.5) * smooth(-1.55, -1.85, y)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=13, use_grid_fill=True)
    for v in bm.verts:
        p = v.co * 2
        n = 5.5
        L = (abs(p.x) ** n + abs(p.y) ** n + abs(p.z) ** n) ** (1 / n)
        p = p / L
        x, y, z = p.x * .86, p.y * 1.95, p.z * .80 + 1.12
        if y < -1.2:  # sloped windscreen
            y += .28 * smooth(1.25, 1.9, z) * smooth(-1.2, -1.95, y)
        x *= 1 - .10 * smooth(1.2, 1.9, z)
        v.co = Vector((x, y, z))
    body = M().bm(bm, lambda q: P1 if q.z > wave(q.x, q.y) + .18 else P0)
    fix(body)
    skin = body.bvh()

    def on(x, y, z, off):
        """Point of the body seen from outside, a little over it."""
        c = Vector((0, max(-1.05, min(1.05, y)), z))
        d = (c - Vector((x, y, z))).normalized()
        hit = skin.ray_cast(Vector((x, y, z)), d)
        return hit[0] - d * off if hit[0] else None
    m.join(body)
    # rainbow: ribbons that lie on the body, sharp at any distance
    ring = []
    n = 72
    for i in range(n):
        a = TAU * i / n
        q = 5.0
        k = (abs(math.cos(a)) ** q + abs(math.sin(a)) ** q) ** (-1 / q)
        ring.append((math.cos(a) * k * 1.5, math.sin(a) * k * 2.6))
    for b, c in enumerate(bands):
        vs, fs = [], []
        for (x, y) in ring:
            hx, hy = max(-.86, min(.86, x)), max(-1.95, min(1.95, y))
            for z in (0, 1):
                h = wave(hx, hy) + .06 * (b + z)
                vs.append(on(x, y, h, .012) or Vector((hx, hy, h)))
        for i in range(n):
            j = (i + 1) % n
            fs.append([i * 2, j * 2, j * 2 + 1, i * 2 + 1])
        m.add(vs, fs, c)
    GL, FR, CH = H('#2B4258', .06), H('#FFF6EA', .35), H('#E8EBF0', .16)
    # windows
    for s in (1, -1):
        m.box((s * .37, -1.80, 1.53), (.62, .06, .42), FR, .05, rot=(-.42, 0, s * -.06), seg=2)
        m.box((s * .37, -1.825, 1.53), (.54, .06, .34), GL, .05, rot=(-.42, 0, s * -.06), seg=2)
        m.poly([(-.17, -.12), (-.09, -.12), (.03, .12), (-.05, .12)], .012, H('#7FA6C4', .1), (s * .37, -1.862, 1.54), rot=(-.42, 0, s * -.06))
        for k, y in enumerate((-1.02, -.30, .42, 1.12)):
            m.box((s * .80, y, 1.55), (.06, .60, .40), FR, .05, rot=(0, s * -.13, 0), seg=2)
            m.box((s * .815, y, 1.55), (.06, .52, .32), GL, .05, rot=(0, s * -.13, 0), seg=2)
            m.poly([(-.17, -.11), (-.10, -.11), (.02, .11), (-.05, .11)], .012, H('#7FA6C4', .1), (s * .852, y, 1.55), rot=(0, s * -.13, math.pi / 2))
        # headlights with a chrome ring, indicators, lights, mirrors, door
        m.torus((s * .56, -1.945, .98), .155, .028, CH, 20, 6, rot=(math.pi / 2, 0, 0))
        e.ell((s * .56, -1.93, .98), (.145, .06, .145), H('#FFF2C4', .1), 16, 10)
        m.ell((s * .56, -1.94, .70), (.07, .035, .05), H('#FF9A2E', .2), 10, 8)
        m.box((s * .60, 1.93, .92), (.16, .06, .30), H('#E8434A', .2), .03)
        m.tube([(s * .84, -1.42, 1.30), (s * .95, -1.46, 1.34), (s * .97, -1.46, 1.42)], [.014, .014], CH, 6, 6)
        m.ell((s * .97, -1.46, 1.46), (.03, .075, .095), FR, 12, 8)
        for y in (-1.36, -.66):
            m.tube([(s * .868, y, .56), (s * .878, y, .95), (s * .862, y, 1.32)], [.006, .006], H('#D9608F', .5), 5, 6, cap=False)
        m.box((s * .885, -.78, 1.22), (.03, .13, .028), CH, .012)
        m.box((s * .885, -.52, 1.22), (.03, .13, .028), CH, .012)
    # wheels
    for s in (1, -1):
        for y in (-1.18, 1.18):
            m.lathe([(.02, -.13), (.30, -.13), (.36, -.09), (.37, 0), (.36, .09), (.30, .13), (.02, .13)], H('#2A2830', .75), (s * .78, y, .37), 22, rot=(0, math.pi / 2, 0))
            m.lathe([(.02, 0), (.24, 0), (.25, .012), (.22, .02), (.20, .045), (.12, .075), (.02, .085)], lambda q: CH if q.z < .03 else FR, (s * .90, y, .37), 22, rot=(0, s * math.pi / 2, 0))
            m.poly(star(.10, .045), .03, H('#FFD83D', .3), (s * .982, y, .37), rot=(0, 0, math.pi / 2), bevel=.01)
            m.tube([(s * .85, y - .49, .40), (s * .89, y - .35, .70), (s * .90, y, .84), (s * .89, y + .35, .70), (s * .85, y + .49, .40)], [.05, .065, .05], P0, 10, 16)
    # bumpers
    for y in (-2.0, 2.0):
        b = M()
        b.tube([(-.88, y * .93, .47), (-.70, y, .47), (0, y * 1.012, .47), (.70, y, .47), (.88, y * .93, .47)], [.075, .08, .075], CH, 12, 18)
        m.join(b)
        for s in (1, -1):
            m.cap((s * .42, y * 1.02, .38), (s * .42, y * 1.02, .60), .045, .045, CH, 10)
    # front heart instead of any badge, daisies and hearts on the sides
    m.poly(heart(.20), .07, H('#FFFFFF', .25), (0, -1.985, 1.02), bevel=.02, puff=.02)
    m.poly(heart(.135), .09, H('#F0484E', .25), (0, -1.995, 1.025), bevel=.02, puff=.02)
    for s in (1, -1):
        for (y, z, k, c) in ((-.55, .72, .13, '#FFFFFF'), (.15, .60, .10, '#FFD83D'), (.62, .74, .12, '#FFFFFF'), (-.16, .82, .08, '#8FE0F2')):
            for i in range(6):
                a = TAU * i / 6
                m.ell((s * .866, y + math.cos(a) * k * .62, z + math.sin(a) * k * .62), (.018, k * .42, k * .42), H(c, .35), 8, 5)
            m.ell((s * .880, y, z), (.02, k * .36, k * .36), H('#FF9A2E', .35), 8, 5)
        m.poly(heart(.12), .04, H('#F0484E', .3), (s * .872, .36, .62), rot=(0, 0, math.pi / 2), bevel=.012)
    # roof rack: suitcase, surfboard, rolled mat
    for y in (-.8, .0, .8):
        m.tube([(-.62, y, 1.88), (-.6, y, 1.99), (.6, y, 1.99), (.62, y, 1.88)], [.022, .022], CH, 8, 12)
    for s in (1, -1):
        m.cap((s * .60, -.95, 1.99), (s * .60, .95, 1.99), .020, .020, CH, 8)
    m.box((-.30, .25, 2.13), (.48, .72, .24), H('#C5793A', .6), .05, seg=2)
    for y in (.08, .42):
        m.box((-.30, y, 2.13), (.50, .05, .26), H('#8A4A20', .6), .02)
    m.tube([(-.30, .18, 2.25), (-.30, .20, 2.30), (-.30, .32, 2.30), (-.30, .34, 2.25)], [.014, .014], H('#8A4A20', .6), 6, 8)
    m.cap((.02, .62, 2.09), (.24, .30, 2.09), .10, .10, H('#49C3DC', .5), 14)
    m.ell((.38, -.05, 2.06), (.21, 1.30, .045), H('#FFD83D', .25), 26, 12)
    m.ell((.38, -.05, 2.064), (.045, 1.22, .047), H('#F0484E', .25), 12, 12)
    return m, e


# =================================================================== FAR
@asset('far', 1.4, .5)
def far():
    m, e = M(), M()

    def body(q):
        return H('#E8434A', .4) if int((q.z - .6) / 2.4) % 2 else H('#FFFAF2', .45)
    prof = [(2.9, 0), (2.9, .6)] + [(2.35 - .85 * (i / 60), .6 + 12.0 * i / 60) for i in range(61)]
    m.lathe(prof, lambda q: H('#A79E95', .8) if q.z < .59 else body(q), seg=40)
    m.lathe([(1.5, 12.5), (2.0, 12.8), (2.55, 13.0), (2.6, 13.08), (2.6, 13.22), (2.5, 13.28), (.05, 13.28)], H('#4A5562', .5), seg=40)
    m.lathe([(1.15, 13.2), (1.15, 13.55), (1.22, 13.6)], H('#FFFAF2', .45), seg=28)
    for i in range(8):
        a = TAU * i / 8
        m.cap((math.cos(a) * 1.12, math.sin(a) * 1.12, 13.5), (math.cos(a) * 1.12, math.sin(a) * 1.12, 15.0), .05, .05, H('#4A5562', .4), 8)
    e.lathe([(.05, 13.6), (.55, 13.65), (.72, 14.0), (.72, 14.5), (.5, 14.85), (.05, 14.95)], H('#FFE08A', .2), seg=20)
    m.lathe([(1.35, 14.95), (1.38, 15.05), (1.1, 15.5), (.55, 15.95), (.12, 16.1), (.10, 16.5), (.02, 16.55)], H('#E8434A', .35), seg=32)
    m.ell((0, 0, 16.6), .17, GOLD, 12, 8)
    # door + windows
    m.box((0, -2.36, 1.55), (1.15, .30, 1.95), H('#2F7FB8', .5), .12, rot=(.07, 0, 0), seg=3)
    m.ell((.36, -2.54, 1.5), .06, GOLD, 10, 8)
    for z, a in ((4.6, .9), (7.6, 2.4), (10.2, 4.4)):
        r = 2.35 - .85 * (z - .6) / 12 + .02
        m.ell((math.sin(a) * r, -math.cos(a) * r, z), (.42, .12, .52), WHITE, 16, 10, rot=(0, 0, a))
        e.ell((math.sin(a) * (r + .05), -math.cos(a) * (r + .05), z), (.30, .10, .40), H('#FFE08A', .2), 14, 10, rot=(0, 0, a))
    return m, e


# =================================================================== VEGETACIO
def leaves(m, on, n, size, cols, seed, low_z=-9):
    """Loose leaves that break the round outline of a treetop. Four triangles each."""
    rnd = random.Random(seed)
    k = 0
    while k < n:
        i = rnd.randrange(len(on.v))
        p, d = on.v[i], on.n[i]
        if d.z < -.55 or p.z < low_z:
            k += .05
            continue
        k += 1
        side = d.cross(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))).normalized()
        out = (d * .75 + side.cross(d) * rnd.uniform(-.7, .7) + Vector((0, 0, .15))).normalized()
        s = size * rnd.uniform(.75, 1.25)
        a = p - d * s * .25
        vs = [a, a + out * s * .55 + side * s * .34, a + out * s * .55 - side * s * .34, a + out * s * 1.25, a + out * s * .5 + d * s * .16]
        c = cols[rnd.randrange(len(cols))]
        o = len(m.v)
        m.add(vs, [[0, 1, 4], [1, 3, 4], [3, 2, 4], [2, 0, 4], [0, 2, 3, 1]], c)
        for j in range(5):
            m.n[o + j] = (d + (vs[j] - p).normalized() * .35).normalized()


def crown(blobs, voxel, tris, far, paint, bump, cell):
    """Treetop: a few balls welded together, with clumps of leaves sculpted on the surface."""
    def shape(p, n):
        d = noise.voronoi(p / cell)[0]
        return p + n * bump * (1 - 2.0 * d[0]) + n * bump * .5 * noise.noise(p * 5)
    out = []
    for t, sh in ((tris, shape), (far, None)):
        b = M()
        for (x, y, z, r) in blobs:
            b.ell((x, y, z), r, WHITE, 28, 18)
        out.append(fuse(b, voxel, t, 5, shape=sh, paint=paint))
    return out


def boulder(seed, r, n=15, bev=.09, c0='#7F7E8A', c1='#B9B4B4', c2='#DDD6CC'):
    """Cut stone: convex hull with wide soft bevels."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    for i in range(n):
        z = 1 - 2 * (i + .5) / n
        a = i * 2.39996 + rnd.uniform(-.35, .35)
        q = math.sqrt(1 - z * z)
        k = rnd.uniform(.84, 1.12)
        bm.verts.new((math.cos(a) * q * r[0] * k, math.sin(a) * q * r[1] * k, r[2] * .38 + z * r[2] * k * (.75 if z > 0 else .62)))
    res = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    bmesh.ops.delete(bm, geom=list({e for e in res['geom_interior'] + res['geom_unused'] if isinstance(e, bmesh.types.BMVert)}), context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts[:], edges=bm.edges[:])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r) * bev, segments=2, profile=.6, affect='EDGES', clamp_overlap=True)
    m = M()
    off = Vector((seed, 0, 0))
    m.bm(bm, lambda q: mix(mix(H(c0, .9), H(c1, .9), smooth(-.05, .5, q.z / r[2])), H(c2, .85), smooth(.45, 1.1, q.z / r[2] + .35 * noise.noise(q * 1.6 + off))))
    return weighted(m)


@asset('roca1', .5, .5, angle=30)
def roca1():
    return boulder(1, (.95, .85, .82))


@asset('roca2', .5, .5, angle=30)
def roca2():
    m = boulder(5, (1.32, 1.02, 1.30), 17)
    m.join(boulder(7, (.62, .52, .50), 12), Matrix.Translation((1.12, -.5, 0)))
    m.join(boulder(11, (.34, .30, .26), 11), Matrix.Translation((-.95, -.72, 0)))
    return m


@asset('palmera', .6, .5, angle=60)
def palmera():
    m = M()
    T0, T1 = H('#94663C', .85), H('#D9AE75', .85)
    pts = [(0, 0, 0), (.12, 0, 1.4), (.40, 0, 2.8), (.85, 0, 4.1), (1.25, 0, 5.0)]
    P = catmull(pts, 12)
    for i in range(12):
        a, b = P[i], P[i + 1]
        r = .27 - .0095 * i
        m.tube([a, a.lerp(b, .5), b + (b - a) * .10], [r * .84, r * .96, r * 1.12], lambda q, u, w: mix(T0, T1, smooth(0, 1, u)), 11, 3, cap=False)
    m.ell(P[0] + Vector((0, 0, .02)), (.36, .36, .14), T0, 14, 6)
    top = Vector(pts[-1]) + Vector((.05, 0, .12))
    G = [H('#1E7F43', .55), H('#45B04E', .55), H('#A6E05C', .55)]
    for k in range(9):
        a = TAU * k / 9 + .2
        L = 2.45 + .3 * (k % 2) - .15 * (k % 3)
        rise = .62 if k % 2 else .22
        fw = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        spine = lambda u: top + fw * L * u * (1 - .10 * u) + Vector((0, 0, rise * math.sin(u * 2.2) * 1.3 - 1.55 * u ** 2.2))
        m.tube([spine(u) for u in (0, .33, .66, .97)], [.045, .034, .022, .008], G[0], 5, 6, cap=False)
        n = 8
        for i in range(n):  # leaflets, folded along the middle
            u = .10 + .88 * i / (n - 1)
            c = spine(u)
            t = (spine(min(1, u + .06)) - spine(u - .04)).normalized()
            w = .66 * math.sin(math.pi * min(1, u * .80 + .17)) ** .8 + .06
            for x in (1, -1):
                out = (side * x * .80 + t * (.55 + .5 * u) + Vector((0, 0, -.28))).normalized()
                mid = c + out * w * .5
                vs = [c - t * .02, mid + t * .15, mid - t * .15, c + out * w * 1.15 + Vector((0, 0, -.12 * w)), mid + Vector((0, 0, -.04))]
                fs = [[0, 1, 3], [0, 3, 2], [1, 0, 4], [3, 1, 4], [2, 3, 4], [0, 2, 4]]
                o = len(m.v)
                m.add(vs, fs if x > 0 else [f[::-1] for f in fs], mix(G[1], G[2], .25 * (i % 2) + .5 * u))
                m.c[o] = G[0]
                m.c[o + 3] = G[2]
    b = M()
    for k in range(4):
        a = TAU * k / 4 + .6
        b.ell(top + Vector((math.cos(a) * .24, math.sin(a) * .24, -.22)), (.17, .17, .19), H('#6E4124', .5), 14, 10)
    m.join(b)
    return m


def cone_tier(m, z0, z1, r, n, cols, seed, seg_n=4, rings=5):
    """Skirt of drooping branches, each one a bit different."""
    rnd = random.Random(int(seed * 10) + n)
    size = [rnd.uniform(.86, 1.12) for _ in range(n)]
    seg = n * seg_n
    vs, fs, cs = [], [], []
    for i in range(rings):
        u = i / (rings - 1)
        for j in range(seg):
            a = TAU * j / seg + seed
            c = .5 + .5 * math.cos(TAU * j / seg_n)  # 1 on the branch, 0 between two
            k = size[((j + seg_n // 2) // seg_n) % n]
            rr = r * (1 - u) ** .85 * (1 + (.30 * c * k - .16) * (1 - u) ** 1.5) + .02
            z = z0 + (z1 - z0) * u - .20 * r * (1 - u) ** 2 * (.5 + c * k)
            vs.append((math.cos(a) * rr, math.sin(a) * rr, z))
            t = smooth(.55, 0, u)
            cs.append(mix(mix(cols[0], cols[1], .30 + .70 * t), cols[2], t * c ** 2 * .75))
    for i in range(rings - 1):
        for j in range(seg):
            k = (j + 1) % seg
            fs.append([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j])
    o = len(vs)
    vs += [(0, 0, z1 + .02), (0, 0, z0 + .10 * r)]
    cs += [cols[1], cols[0]]
    for j in range(seg):
        k = (j + 1) % seg
        fs.append([(rings - 1) * seg + j, (rings - 1) * seg + k, o])
        fs.append([k, j, o + 1])
    at = len(m.v)
    m.add(vs, fs, cols[0])
    m.c[at:] = cs


def conifer(radii, c0, c1, c2, snow=False):
    m, low = M(), M()
    B = H('#8A5A34', .85)
    for q, sn, rg in ((m, 4, 5), (low, 1, 2)):
        q.tube([(0, 0, 0), (0, 0, .5), (0, 0, 1.6)], [.29, .19, .16], B, 10 if q is m else 5, 4 if q is m else 1, cap=False)
        for i, ((z0, z1), r) in enumerate(zip(((.95, 2.7), (1.9, 3.6), (2.85, 4.45), (3.7, 5.40)), radii)):
            if q is m:
                cone_tier(q, z0, z1, r, 9 - i, (c0, c1, c2), i * .5, sn, rg)
            else:
                q.lathe([(.02, z0 + .1), (r * .98, z0 - .14), (.02, z1)], lambda p, z0=z0: mix(mix(c1, c2, .3), c1, smooth(z0, z0 + .6, p.z)), seg=8)
    if snow:
        m.ell((0, 0, 5.36), (.10, .10, .09), c2, 8, 6)
    return m, None, low


@asset('pi', .8, .6, angle=70)
def pi_():
    return conifer((1.55, 1.25, .95, .62), H('#17583F', .8), H('#3C9A5E', .8), H('#8FD07A', .8))


@asset('pineu', .8, .6, angle=70)
def pineu():
    return conifer((1.45, 1.15, .85, .55), H('#2B7560', .75), H('#DDF0F8', .6), H('#FFFFFF', .55), snow=True)


# =================================================================== CASA DE L'ARBRE
@asset('casarbre', 1.0, .6, rays=26)
def casarbre():
    m, e = M(), M()
    rnd = random.Random(5)
    B0, B1 = H('#7A5236', .85), H('#A37650', .85)
    bark = lambda q, u, w: mix(B0, B1, .5 + .5 * math.cos(w * TAU * 7))
    W = [H('#C98A4E', .7), H('#B97A40', .7), H('#D79B5E', .7)]
    DK, ROOF = H('#7D4E2C', .7), [H('#B5623A', .7), H('#C77446', .7), H('#A3532F', .7)]
    # trunk, roots and the branches that hold the crown
    m.tube([(0, 0, -.3), (.05, 0, .7), (-.06, .05, 1.9), (0, .1, 3.2)], [1.05, .80, .66, .78], bark, 28, 12, groove=7, depth=.09, twist=.5)
    for k in range(6):
        a = TAU * k / 6 + .3
        m.tube([(math.cos(a) * .45, math.sin(a) * .45, .75), (math.cos(a) * 1.0, math.sin(a) * 1.0, .24), (math.cos(a) * 1.55, math.sin(a) * 1.55, -.10)], [.30, .22, .07], bark, 10, 7)
    m.tube([(0, .4, 2.6), (.3, 1.7, 3.6), (.4, 1.9, 5.4)], [.5, .38, .26], bark, 14, 10, groove=5, depth=.08)
    for (x, y) in ((-2.0, 1.6), (2.1, 1.5)):
        m.tube([(0, .5, 2.4), (x * .7, y * .8, 3.0), (x * 1.18, y, 4.4)], [.36, .27, .16], bark, 12, 9)
    # deck and braces
    for i in range(12):
        x = -2.48 + i * .451
        m.box((x, -.1, 3.12), (.425, 4.7, .16), mix(W[0], W[2], rnd.random()), .03)
    for y in (-1.7, 1.4):
        m.box((0, y, 2.96), (5.2, .20, .18), DK, .03)
    for (x, y) in ((-1.9, -1.7), (1.9, -1.7), (-1.9, 1.4), (1.9, 1.4)):
        m.cap((x * .28, y * .28, 1.75), (x, y, 2.95), .11, .10, DK, 9)
    # rail, open at the front right where the steps arrive
    posts = [(-2.5, -2.35), (-.8, -2.35), (-2.5, 0), (-2.5, 2.15), (2.5, 2.15), (2.5, 0), (2.5, -1.1)]
    for (x, y) in posts:
        m.cap((x, y, 3.15), (x, y, 4.05), .07, .065, DK, 9)
    for a, b in ((0, 1), (0, 2), (2, 3), (4, 5), (5, 6)):
        for z in (3.62, 3.95):
            m.cap((*posts[a], z), (*posts[b], z), .042, .042, W[1], 7)
    # house
    hx, hy, z0, hh = 1.45, 1.10, 3.20, 1.75
    n = 8
    for i in range(n):
        z = z0 + hh * (i + .5) / n
        for y in (-hy, hy):
            m.box((0, .55 + y, z), (hx * 2 + .16, .16, hh / n * .96), W[rnd.randrange(3)], .03)
        for s in (1, -1):
            m.box((s * hx, .55, z), (.16, hy * 2, hh / n * .96), W[rnd.randrange(3)], .03)
    top = z0 + hh
    for i in range(6):
        w = (hx + .08) * 2 * (1 - (i + .5) / 6.2)
        for y in (-hy, hy):
            m.box((0, .55 + y, top + .19 * (i + .5)), (w, .15, .185), W[rnd.randrange(3)], .025)
    sl = math.atan2(1.24, hx + .42)
    L = math.hypot(1.24, hx + .42)
    for s in (1, -1):
        for i in range(6):
            d = L * (i + .5) / 6
            m.box((s * (hx + .42 - math.cos(sl) * d), .55, top - .10 + math.sin(sl) * d + .05), (L / 6 * 1.18, hy * 2 + .75, .09), ROOF[(i + (s > 0)) % 3], .025, rot=(0, s * (sl - .10), 0))
    m.box((0, .55, top + 1.20), (.22, hy * 2 + .8, .12), DK, .04)
    m.box((.85, 1.0, top + 1.05), (.30, .30, .80), H('#8E8A88', .8), .04)
    m.box((.85, 1.0, top + 1.46), (.40, .40, .10), H('#6B6766', .8), .03)
    # door, round window and side windows
    f = .55 - hy - .09
    m.box((.42, f, z0 + .64), (.78, .08, 1.28), DK, .03)
    m.box((.42, f - .03, z0 + .62), (.64, .08, 1.16), H('#D9434A', .5), .03)
    m.poly(heart(.10), .03, GOLD, (.42, f - .08, z0 + .92), bevel=.006)
    m.ell((.64, f - .09, z0 + .58), .04, GOLD, 10, 8)
    m.torus((0, f - .01, top + .44), .25, .055, DK, 24, 8, rot=(math.pi / 2, 0, 0))
    e.ell((0, f, top + .44), (.23, .03, .23), H('#FFD98A', .3), 20, 10)
    m.box((-.72, f, z0 + .92), (.72, .09, .72), DK, .03)
    e.box((-.72, f - .03, z0 + .92), (.56, .06, .56), H('#FFD98A', .3), .01)
    m.box((-.72, f - .06, z0 + .92), (.05, .05, .58), DK, .01)
    m.box((-.72, f - .06, z0 + .92), (.58, .05, .05), DK, .01)
    m.box((-.72, f - .14, z0 + .50), (.78, .20, .16), DK, .03)
    for i in range(5):
        m.ell((-1.0 + i * .14, f - .15, z0 + .62), .075, H(('#FF7FB2', '#FFD23F', '#F4792B')[i % 3], .5), 8, 6)
    # lantern and a swing under the deck
    m.cap((1.25, f - .02, z0 + 1.42), (1.25, f - .30, z0 + 1.46), .025, .02, DK, 6)
    e.ell((1.25, f - .30, z0 + 1.26), (.09, .09, .12), H('#FFD27A', .3), 12, 8)
    for s in (1, -1):
        m.cap((-1.6 + s * .26, -1.75, 2.95), (-1.6 + s * .26, -1.75, .72), .018, .018, H('#E8D9B8', .8), 6)
    m.box((-1.6, -1.75, .70), (.72, .28, .06), H('#D9434A', .5), .02)
    # crown behind and above the house
    C = [H('#1F7A40', .8), H('#3FA34C', .8), H('#7CCB55', .8), H('#B9E66E', .8)]
    blobs = ((0, 2.0, 6.6, 1.75), (-1.9, 1.7, 5.6, 1.45), (2.0, 1.7, 5.5, 1.40), (-1.0, .9, 7.6, 1.35), (1.2, 1.0, 7.5, 1.30), (0, 3.0, 5.3, 1.35), (-2.7, 1.3, 4.6, .85), (2.8, 1.2, 4.7, .85), (.1, 1.7, 8.4, 1.05))

    def paint(p, n):
        t = smooth(3.8, 9.2, p.z) * 1.7 + .55 * max(0, n.z) + .8 * (.5 - noise.voronoi(p / .95)[0][0]) + .35 * noise.noise(p * .6)
        t = max(0, min(2.999, t + .45))
        return mix(C[int(t)], C[int(t) + 1], t % 1)
    top, _ = crown(blobs, .14, 2400, 200, paint, .20, .95)
    m.join(top)
    leaves(m, top, 110, .42, C[1:], 4)
    return m, e


@asset('arbre', .9, .5, angle=80)
def arbre():
    B0, B1 = H('#7A5238', .85), H('#A67C55', .85)
    C = [H('#C9481F', .8), H('#EE7A22', .8), H('#F9A826', .8), H('#FFD35A', .8)]
    blobs = ((0, 0, 3.30, 1.02), (.88, .15, 2.85, .72), (-.84, -.10, 2.92, .78), (.15, -.70, 2.82, .70), (-.10, .74, 2.92, .74), (.42, .3, 3.86, .60), (-.35, -.2, 3.82, .52))

    def paint(p, n):
        t = smooth(2.1, 4.3, p.z) * 1.6 + .55 * max(0, n.z) + .9 * (.5 - noise.voronoi(p / .52)[0][0]) + .35 * noise.noise(p * 1.1)
        t = max(0, min(2.999, t + .35))
        return mix(C[int(t)], C[int(t) + 1], t % 1)
    top, far = crown(blobs, .075, 1250, 240, paint, .11, .52)
    m, low = M(), M()
    bark = lambda q: mix(B0, B1, .5 + .5 * math.sin(math.atan2(q.y, q.x) * 5 + q.z * 2))
    b = M()
    b.tube([(0, 0, -.05), (.05, 0, .9), (-.05, .05, 1.9), (0, 0, 2.7)], [.27, .17, .15, .12], bark, 16, 12)
    for i in range(5):  # roots
        a = TAU * i / 5 + .3
        b.tube([(math.cos(a) * .10, math.sin(a) * .10, .32), (math.cos(a) * .27, math.sin(a) * .27, .07), (math.cos(a) * .44, math.sin(a) * .44, -.05)], [.10, .09, .035], bark, 10, 8)
    b.tube([(0, 0, 1.4), (.40, .08, 1.95), (.75, .1, 2.6)], [.10, .08, .06], bark, 10, 8)
    b.tube([(0, .02, 1.65), (-.35, -.08, 2.1), (-.65, -.1, 2.6)], [.09, .07, .05], bark, 10, 8)
    m.join(fuse(b, .045, 420, 2))
    m.join(top)
    leaves(m, top, 85, .24, C[1:], 4)
    low.tube([(0, 0, 0), (0, .02, 1.3), (0, 0, 2.6)], [.24, .16, .12], B0, 6, 2, cap=False)
    low.join(far)
    return m, None, low


@asset('arbust', .5, .5, angle=80)
def arbust():
    C = [H('#1F7A40', .8), H('#3FA34C', .8), H('#7CCB55', .8), H('#B9E66E', .8)]
    blobs = ((0, 0, .32, .50), (.44, .05, .24, .36), (-.44, .08, .24, .38), (.05, -.34, .20, .34), (.02, .34, .22, .34))

    def paint(p, n):
        t = smooth(0, .85, p.z) * 1.7 + .5 * max(0, n.z) + .8 * (.5 - noise.voronoi(p / .24)[0][0])
        t = max(0, min(2.999, t + .1))
        return mix(C[int(t)], C[int(t) + 1], t % 1)
    top, far = crown(blobs, .04, 760, 130, paint, .05, .24)
    m = M().join(top)
    leaves(m, top, 36, .13, C[2:], 2, .12)
    for (x, y, z) in ((.24, -.60, .36), (-.36, -.30, .60), (.50, -.22, .54), (0, -.22, .84), (-.62, -.16, .42), (.28, .32, .70)):
        c = Vector((x, y, z))
        d = Vector((x, y, z - .15)).normalized()
        q = d.to_track_quat('Z', 'Y').to_matrix()
        for k in range(5):
            a = TAU * k / 5
            m.ell(c + q @ Vector((math.cos(a) * .045, math.sin(a) * .045, 0)), (.036, .036, .020), H('#FF7FB2', .5), 6, 3)
        m.ell(c + d * .014, .026, H('#FFE27A', .5), 6, 4)
    return m, None, far


@asset('flor', .15, .3, angle=80)
def flor():
    m = M()
    m.tube([(0, 0, 0), (.02, 0, .16), (0, 0, .30)], [.013, .012, .012], H('#4FA045', .7), 6, 5)
    m.ell((.07, 0, .10), (.075, .012, .032), H('#4FA045', .7), 8, 6, rot=(0, -.5, 0))
    for i in range(6):
        a = TAU * i / 6
        m.ell((math.cos(a) * .062, math.sin(a) * .062, .315), (.048, .034, .018), WHITE, 10, 6, rot=(0, -.25, a))
    m.ell((0, 0, .325), (.036, .036, .024), H('#FFC933', .5), 10, 7)
    return m


@asset('herba', .2, .3, ground=True, angle=80)
def herba():
    m = M()
    rnd = random.Random(1)
    for i in range(9):  # wide curved blades
        a = TAU * i / 9 + rnd.random() * .6
        r, h = .03 + .06 * rnd.random(), .20 + .18 * rnd.random()
        d = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-math.sin(a), math.cos(a), 0)) * .026
        b = d * r
        lean = .07 + .09 * rnd.random()
        k = b + d * lean * .35 + Vector((0, 0, h * .55))
        t = b + d * lean * 1.5 + Vector((0, 0, h))
        o = len(m.v)
        m.add([b - s, b + s, k + s * .85, k - s * .85, t], [[0, 1, 2, 3], [3, 2, 4]], lambda q: mix(H('#2F8E44', .85), H('#C6EE74', .85), smooth(0, .34, q.z)))
        for j in range(5):  # lit like the ground they grow on
            m.n[o + j] = (Vector((0, 0, 1)) + d * .35).normalized()
    return m


@asset('bolet', .5, .5, angle=60)
def bolet():
    m = M()
    m.lathe([(.02, 0), (.46, 0), (.44, .18), (.34, .40), (.36, .62), (.02, .64)], H('#FFF1DC', .6), seg=24)
    m.lathe([(.36, .56), (.80, .50), (1.0, .56), (1.05, .68), (.98, .84), (.76, 1.02), (.42, 1.13), (.02, 1.16)], lambda q: H('#F6D9C2', .6) if q.z < .57 else H('#F0484E', .25), seg=36)
    for i in range(7):
        a = TAU * i / 7
        r, z = (.80, .985) if i % 2 else (.95, .84)
        m.ell((math.cos(a) * r, math.sin(a) * r, z - .02), (.13, .13, .08), WHITE, 12, 8, rot=(0, .7, a))
    m.ell((0, 0, 1.15), (.19, .19, .05), WHITE, 14, 8)
    eyes(m, (0, -.375, .36), .11, .055)
    return m


@asset('nuvol', .8, .30, ground=False, angle=80)
def nuvol():
    out = []
    for tris in (1050, 220):
        b = M()
        for (x, y, z, r) in ((0, 0, .22, 1.02), (1.12, .1, .02, .74), (-1.12, .05, .04, .80), (.55, -.55, .0, .62), (-.55, -.52, .02, .66), (1.85, .05, -.12, .46), (-1.92, 0, -.12, .48), (.1, .62, .02, .70), (.62, .05, .62, .56), (-.42, .0, .78, .50)):
            b.ell((x, y, z), (r, r, r * .80), WHITE, 28, 18, deform=lambda v: Vector((v.x, v.y, max(v.z, -.50))))
        out.append(fuse(b, .06, tris, 2, paint=lambda p, n: mix(H('#BFD9F2', .9), H('#FFFFFF', .9), smooth(-.65, .25, n.z + .5 * p.z))))
    return out[0], None, out[1]


@asset('llumflor', .3, .4, angle=80)
def llumflor():
    m, e = M(), M()
    m.tube([(0, 0, 0), (.06, 0, .35), (0, 0, .72)], [.035, .03, .03], H('#3E9A45', .6), 8, 8)
    for s in (1, -1):
        m.ell((s * .17, 0, .14), (.20, .05, .07), H('#4FB04F', .6), 12, 8, rot=(0, -s * .5, 0))
    for i in range(6):
        a = TAU * i / 6
        m.ell((math.cos(a) * .17, math.sin(a) * .17, .78), (.15, .10, .045), H('#B79BE8', .4), 14, 8, rot=(0, -.55, a))
    e.ell((0, 0, .84), .12, H('#FFE27A', .2), 16, 12)
    return m, e


# =================================================================== PLATJA
@asset('barca', .5, .55)
def barca():
    m = M()
    n, k = 22, 9

    def sect(u, inner):
        w = .92 * math.sin(math.pi * min(.98, max(.03, u * .86 + .10))) ** .55
        z0 = -.10 + .42 * abs(u - .5) ** 2.4 * 4
        top = .52 + .46 * abs(u - .45) ** 2 * 3
        out = []
        for j in range(k):
            t = j / (k - 1) * 2 - 1
            x = w * math.copysign(abs(t) ** .7, t)
            z = z0 + (top - z0) * abs(t) ** 2.6
            if inner:
                x *= .86
                z = min(z + .09, top - .001) if abs(t) < .99 else top
            out.append(Vector((x, -2.3 + 4.6 * u, z)))
        return out

    vs, fs = [], []
    for inner in (0, 1):
        for i in range(n):
            vs += sect(i / (n - 1), inner)
    o = n * k
    for i in range(n - 1):
        for j in range(k - 1):
            a = i * k + j
            fs += [[a, a + k, a + k + 1, a + 1], [o + a, o + a + 1, o + a + k + 1, o + a + k]]
        for j in (0, k - 1):
            a = i * k + j
            fs.append([a, o + a, o + a + k, a + k] if j == 0 else [a, a + k, o + a + k, o + a])
    for i in (0, n - 1):
        for j in range(k - 1):
            a = i * k + j
            fs.append([a, a + 1, o + a + 1, o + a] if i == 0 else [a, o + a, o + a + 1, a + 1])
    m.add(vs, fs, lambda q: H('#2F7FD0', .35) if q.z < .16 else (H('#FFFAF2', .35) if q.z < .46 else H('#E8434A', .4)))
    for y in (-.9, .3, 1.35):
        m.box((0, y, .40), (1.5, .28, .06), H('#C98A4B', .6), .02)
    m.cap((0, -.6, .1), (0, -.6, 2.9), .05, .035, H('#C98A4B', .6), 10)
    m.add([(0, -.55, 2.8), (0, -.55, .75), (0, 1.5, .85), (.02, .3, 1.6), (.22, .35, 1.4)], [[0, 1, 4], [1, 2, 4], [2, 0, 4], [0, 2, 1]], H('#FFFAF2', .7))
    m.poly(star(.22, .10), .02, H('#FFB02E', .4), (.12, .05, 1.45), rot=(0, 0, math.pi / 2))
    return m


@asset('parasol', .7, .5, angle=60)
def parasol():
    m = M()
    m.cap((0, 0, 0), (0, 0, 2.35), .035, .035, WHITE, 8)
    seg, rings = 48, 6
    vs, fs = [], []
    for t in (0, -.04):
        for i in range(rings + 1):
            u = i / rings
            for j in range(seg):
                a = TAU * j / seg
                sc = 1 - .05 * abs(math.cos(4 * a)) * u
                vs.append((math.cos(a) * 1.45 * u * sc + 1e-4 * math.cos(a), math.sin(a) * 1.45 * u * sc + 1e-4 * math.sin(a), 2.42 - .62 * u ** 1.8 + t))
    o = (rings + 1) * seg
    for i in range(rings):
        for j in range(seg):
            k = (j + 1) % seg
            fs.append([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k])
            fs.append([o + i * seg + j, o + i * seg + k, o + (i + 1) * seg + k, o + (i + 1) * seg + j])
    for j in range(seg):
        k = (j + 1) % seg
        fs.append([rings * seg + j, o + rings * seg + j, o + rings * seg + k, rings * seg + k])
    m.add(vs, fs, lambda q: [H('#FF6B6B', .5), H('#FFFAF2', .5)][int(((math.atan2(q.y, q.x) + TAU + .01) % TAU) / TAU * 8) % 2])
    m.ell((0, 0, 2.44), .07, GOLD, 10, 8)
    return m


@asset('tovallola', .1, .2)
def tovallola():
    m = M()
    for i in range(9):
        m.box((0, -.9 + i * .22, .03), (1.0, .222, .04), [H('#49C3DC', .8), H('#FFFAF2', .8), H('#FFD83D', .8)][i % 3], .008)
    return m


@asset('pilota', .3, .3, angle=80)
def pilota():
    m = M()
    cs = [H(c, .25) for c in ('#F0484E', '#FFFFFF', '#3FA7E8', '#FFFFFF', '#FFD83D', '#FFFFFF')]
    m.ell((0, 0, .32), .32, lambda q: WHITE if abs(q.z) > .30 else cs[int(((math.atan2(q.y, q.x) + TAU + .01) % TAU) / TAU * 6) % 6], 24, 16)
    return m


@asset('castell', .35, .6)
def castell():
    m = M()
    S = lambda q: mix(H('#D9A85C', .9), H('#F5D592', .9), .5 + .5 * noise.noise(q * 9))
    m.lathe([(1.25, 0), (1.15, .16), (.9, .2), (.02, .2)], S, seg=30)
    for (x, y) in ((.62, .62), (-.62, .62), (.62, -.62), (-.62, -.62)):
        m.lathe([(.29, .1), (.25, .85), (.31, .87), (.31, 1.0), (.02, 1.0)], S, (x, y, 0), 18)
        for k in range(5):
            a = TAU * k / 5
            m.box((x + math.cos(a) * .24, y + math.sin(a) * .24, 1.05), (.12, .12, .12), S, .02, rot=(0, 0, a))
    for (c, s) in (((0, .62, .45), (1.0, .2, .6)), ((.62, 0, .45), (.2, 1.0, .6)), ((-.62, 0, .45), (.2, 1.0, .6)), ((0, -.62, .45), (1.0, .2, .6))):
        m.box(c, s, S, .04)
    m.lathe([(.42, .1), (.36, 1.25), (.44, 1.28), (.44, 1.42), (.02, 1.42)], S, seg=22)
    m.lathe([(.42, 1.42), (.30, 1.62), (.02, 2.1)], S, seg=22)
    m.ell((0, -.73, .38), (.17, .04, .25), H('#8A5A2C', .9), 14, 10)
    m.cap((0, 0, 2.0), (0, 0, 2.65), .018, .018, WHITE, 6)
    m.add([(.02, 0, 2.62), (.02, 0, 2.32), (.42, 0, 2.47), (.18, .02, 2.47)], [[0, 1, 3], [1, 2, 3], [2, 0, 3], [0, 2, 1]], RED)
    for (x, y, c) in ((.35, -.74, '#FF8FB8'), (-.35, -.74, '#FFFFFF'), (.62, -.95, '#FFB37A')):
        m.ell((x, y, .5 if abs(x) < .5 else .3), (.09, .03, .09), H(c, .4), 10, 7)
    return m


@asset('boia', .4, .4, ground=False)
def boia():
    m, e = M(), M()
    m.lathe([(.02, -.35), (.5, -.3), (.72, 0), (.62, .28), (.42, .45), (.26, 1.1), (.20, 1.25), (.02, 1.28)], lambda q: H('#FFFAF2', .35) if .50 < q.z < .85 else H('#F0484E', .35), seg=28)
    m.torus((0, 0, .02), .70, .10, H('#FFFAF2', .4), 28, 10)
    e.ell((0, 0, 1.38), .14, H('#FFE08A', .2), 14, 10)
    return m, e


@asset('estrellamar', .15, .3, angle=80)
def estrellamar():
    m = M()
    for i in range(5):
        a = TAU * i / 5 + math.pi / 2
        m.tube([(0, 0, .05), (math.cos(a) * .16, math.sin(a) * .16, .05), (math.cos(a) * .32, math.sin(a) * .32, .03)], [.095, .07, .03], lambda q: mix(H('#FF8A4C', .6), H('#FFB07A', .6), smooth(.02, .12, q.z)), 10, 7, flat=.7)
    m.ell((0, 0, .06), (.10, .10, .07), H('#FF8A4C', .6), 12, 8)
    return m


@asset('petxina', .15, .4, angle=80)
def petxina():
    m = M()
    m.ell((0, 0, .06), (.20, .17, .10), lambda q: mix(H('#FFB3C7', .35), H('#FFF3EE', .35), .5 + .5 * math.cos(math.atan2(q.x, q.y + .22) * 18)), 26, 12, deform=lambda v: Vector((v.x * (1 + .05 * math.cos(math.atan2(v.x, v.y + 1.3) * 24)), v.y, max(v.z, -.3))))
    return m


# =================================================================== PECES DE JOC
@asset('estrella', .3, .25, ground=False, angle=50)
def estrella():
    m = M()
    Y0, Y1 = H('#FFB40E', .2), H('#FFD640', .16)
    b = M().poly(star(.66, .36), .30, Y1, bevel=.10, puff=.12)
    m.join(fuse(b, .03, 1100, 9, paint=lambda p, n: mix(Y0, Y1, smooth(-.5, .45, p.z + .25 * abs(n.y)))))
    for s in (1, -1):
        m.ell((s * .125, -.228, .06), (.047, .03, .088), H('#3A2210', .1), 12, 8)
        m.ell((s * .125 + .014, -.255, .095), (.017, .01, .023), WHITE, 8, 6)
        m.ell((s * .225, -.180, -.035), (.050, .022, .034), H('#FF9A4A', .4), 10, 6)
    m.tube([(-.08, -.236, -.075), (0, -.252, -.120), (.08, -.236, -.075)], [.012, .017, .012], H('#3A2210', .2), 8, 10)
    return m


@asset('llumeta', .3, .1, ground=False, angle=60)
def llumeta():
    m = M()
    m.lathe([(.02, -.055), (.19, -.055), (.235, -.03), (.235, .03), (.19, .055), (.02, .055)], H('#FFC933', .2), seg=22, rot=(math.pi / 2, 0, 0))
    m.poly(heart(.115), .14, H('#FFF0B0', .2), (0, 0, .01), bevel=.02)
    return m


@asset('totem', .5, .55)
def totem():
    m, e = M(), M()
    m.lathe([(.02, 0), (.78, 0), (.80, .10), (.70, .22), (.02, .22)], H('#8E97A8', .7), seg=32)
    m.box((0, 0, .62), (.86, .70, .86), H('#8D6BE0', .4), .14, seg=4)
    m.box((0, 0, 1.55), (1.16, .74, 1.08), H('#49C3DC', .4), .20, seg=4)
    m.box((0, -.34, 1.57), (.96, .12, .84), H('#23324A', .3), .10, seg=3)
    # owl-like ears and beak on top so that it feels alive
    m.box((0, 0, 2.28), (.92, .62, .46), H('#FFB02E', .4), .16, seg=4)
    eyes(m, (0, -.32, 2.32), .19, .13)
    m.ell((0, -.36, 2.17), (.05, .07, .05), H('#F0484E', .4), 10, 8)
    for s in (1, -1):
        m.lathe([(.13, 0), (.08, .16), (.01, .30)], H('#FFB02E', .4), (s * .32, 0, 2.46), 12, rot=(0, s * .3, 0))
        m.ell((s * .60, 0, 1.55), (.09, .20, .30), H('#FF7FB2', .4), 14, 10)
    # question mark
    e.tube([(-.17, -.415, 1.74), (-.13, -.415, 1.88), (.03, -.415, 1.93), (.17, -.415, 1.82), (.13, -.415, 1.66), (0, -.415, 1.56), (0, -.415, 1.45)], [.045, .045], H('#FFE27A', .2), 10, 26, flat=.7)
    e.ell((0, -.415, 1.29), .055, H('#FFE27A', .2), 12, 9)
    return m, e


@asset('caixa', .4, .6)
def caixa():
    m = M()
    W, D = H('#E0A55C', .6), H('#B5732F', .6)
    m.box((0, 0, .65), (1.18, 1.18, 1.18), W, .05)
    for x in (-1, 1):
        for y in (-1, 1):
            m.box((x * .57, y * .57, .65), (.20, .20, 1.30), D, .05)
        for z in (.10, 1.20):
            m.box((0, x * .57, z), (1.30, .20, .20), D, .05)
            m.box((x * .57, 0, z), (.20, 1.30, .20), D, .05)
    h = heart(.24)
    for a in range(4):
        r = Matrix.Rotation(a * math.pi / 2, 4, 'Z')
        q = M().poly(h, .06, H('#F0484E', .4), (0, -.60, .66), bevel=.015)
        m.join(q, r)
    return m


@asset('engranatge', .5, .5, ground=False, angle=35)
def engranatge():
    """Gear of radius 3 lying flat, top at z=0."""
    m = M()
    n = 12
    pts = []
    for i in range(n):
        a = TAU * i / n
        for (d, r) in ((-.105, 2.62), (-.075, 3.0), (.075, 3.0), (.105, 2.62)):
            pts.append((math.cos(a + d) * r, math.sin(a + d) * r))
    q = M().poly(pts, .6, H('#F2A93B', .3), bevel=.07)
    m.join(q, Matrix.Translation((0, 0, -.3)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    m.lathe([(2.1, -.02), (2.1, .012), (1.75, .012), (1.75, -.02)], H('#D4822A', .4), seg=40)
    m.lathe([(.02, -.62), (.75, -.62), (.75, .02), (.02, .03)], H('#8D6BE0', .35), seg=28)
    for i in range(6):
        a = TAU * i / 6 + .26
        m.lathe([(.02, 0), (.27, 0), (.25, .03), (.02, .035)], H('#FFF0B0', .3), (math.cos(a) * 1.28, math.sin(a) * 1.28, 0), 16)
    return m


@asset('anella', .3, .15, ground=False, angle=80)
def anella():
    m = M()
    return m.torus((0, 0, 0), 1.6, .13, WHITE, 44, 12, rot=(math.pi / 2, 0, 0))


@asset('ganxo', .4, .3, ground=False, angle=60)
def ganxo():
    m, e = M(), M()
    m.torus((0, 0, 0), .42, .09, H('#FF9A2E', .3), 28, 10, rot=(math.pi / 2, 0, 0))
    e.torus((0, 0, 0), .42, .045, H('#FFE27A', .2), 28, 8, rot=(math.pi / 2, 0, 0), sx=.80, sy=.80)
    m.cap((0, 0, .50), (0, 0, .85), .05, .05, H('#C9CED8', .3), 8)
    m.ell((0, 0, .95), (.30, .30, .16), H('#8D6BE0', .4), 16, 10)
    return m, e


@asset('pal', .3, .4)
def pal():
    """Pier post."""
    m = M()
    m.lathe([(.02, -3), (.13, -3), (.13, .62), (.11, .68), (.02, .68)], H('#A9794A', .8), seg=10)
    m.torus((0, 0, .42), .13, .03, WHITE, 12, 6)
    return m


@asset('fanal', .4, .4)
def fanal():
    m, e = M(), M()
    m.cap((0, 0, 0), (0, 0, 2.2), .07, .05, H('#8A5A34', .7), 10)
    m.lathe([(.02, 0), (.20, 0), (.16, .12), (.02, .14)], H('#8E97A8', .7), seg=16)
    m.tube([(0, 0, 2.15), (0, -.12, 2.42), (0, -.42, 2.42), (0, -.48, 2.28)], [.035, .035], H('#4A3A30', .5), 8, 14)
    e.ell((0, -.48, 2.0), (.15, .15, .18), H('#FFD27A', .2), 14, 10)
    m.lathe([(.20, 2.12), (.10, 2.22), (.02, 2.30)], H('#4A3A30', .5), (0, -.48, 0), 14)
    m.lathe([(.02, 1.78), (.10, 1.78), (.12, 1.84), (.02, 1.86)], H('#4A3A30', .5), (0, -.48, 0), 14)
    return m, e


@asset('tanca', .4, .5)
def tanca():
    m = M()
    for i, x in enumerate((-1.0, 0, 1.0)):
        m.box((x, 0, .45), (.16, .14, .92), H('#B98452', .75), .05)
    for z in (.36, .70):
        m.box((0, -.02, z), (2.2, .08, .14), H('#D3A06A', .75), .03, rot=(0, .015, 0))
    return m


@asset('banderola', .4, .3, angle=60)
def banderola():
    m = M()
    m.cap((0, 0, 0), (0, 0, 2.3), .04, .03, WHITE, 8)
    m.ell((0, 0, 2.35), .07, GOLD, 10, 8)
    m.add([(.03, .02, 2.25), (.03, .02, 1.6), (1.05, .02, 1.92), (.03, -.02, 2.25), (.03, -.02, 1.6), (1.05, -.02, 1.92)], [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]], H('#FF7FB2', .5))
    return m


@asset('arc', .7, .4)
def arc():
    """Start arch of a race, 4.4 m wide."""
    m = M()
    cs = [H('#F0484E', .35), H('#FFFAF2', .35)]
    N = 20
    P = [(math.cos(math.pi * i / N) * 2.2, 0, 1.6 + math.sin(math.pi * i / N) * 1.7) for i in range(N + 1)]
    P = [(2.2, 0, 0), (2.2, 0, .55), (2.2, 0, 1.1)] + P + [(-2.2, 0, 1.1), (-2.2, 0, .55), (-2.2, 0, 0)]
    for i in range(len(P) - 1):
        m.tube([P[i], ((P[i][0] + P[i + 1][0]) / 2, 0, (P[i][2] + P[i + 1][2]) / 2), P[i + 1]], [.24, .24], cs[i % 2], 12, 2, cap=False, straight=True)
    for s in (1, -1):
        m.lathe([(.02, 0), (.5, 0), (.48, .18), (.02, .2)], H('#8D6BE0', .4), (s * 2.2, 0, 0), 24)
    m.box((0, -.12, 3.45), (2.1, .30, .75), H('#3FA7E8', .35), .14, seg=4)
    for i in range(3):
        m.poly(star(.22, .10), .08, H('#FFD83D', .25), (-.6 + i * .6, -.29, 3.45), bevel=.02)
    return m


@asset('font', .7, .55)
def font():
    m = M()
    S = lambda q: mix(H('#D8CDBD', .8), H('#F0E7D8', .8), .5 + .5 * noise.noise(q * 2))
    m.lathe([(2.6, 0), (2.6, .5), (2.7, .55), (2.7, .72), (2.3, .72), (2.25, .30), (.02, .30)], S, seg=48)
    m.lathe([(.55, .3), (.32, .55), (.28, 1.3), (.45, 1.5), (1.15, 1.72), (1.2, 1.82), (1.05, 1.84), (.4, 1.70), (.02, 1.70)], S, seg=32)
    m.lathe([(.18, 1.65), (.13, 2.1), (.42, 2.3), (.45, 2.38), (.02, 2.36)], S, seg=24)
    return m


@asset('banc', .4, .5)
def banc():
    m = M()
    for y in (-.18, 0, .18):
        m.box((0, y, .46), (1.7, .16, .07), H('#D3A06A', .7), .02)
    for z in (.70, .90):
        m.box((0, .30, z), (1.7, .06, .15), H('#D3A06A', .7), .02, rot=(-.15, 0, 0))
    for s in (1, -1):
        m.box((s * .68, .02, .22), (.10, .48, .44), H('#4A5562', .5), .03)
        m.box((s * .68, .29, .66), (.08, .06, .60), H('#4A5562', .5), .02, rot=(-.15, 0, 0))
    return m


@asset('cartell', .4, .4)
def cartell():
    m = M()
    m.cap((0, 0, 0), (0, 0, 1.5), .07, .06, H('#8A5A34', .75), 10)
    m.poly([(-.62, 1.0), (.50, 1.0), (.80, 1.24), (.50, 1.48), (-.62, 1.48)], .10, H('#E0A55C', .65), bevel=.03, c=(0, -.08, 0))
    return m


@asset('globus', .9, .4, ground=False, angle=70)
def globus():
    """Hot-air balloon, decoration."""
    m = M()
    cs = [H(c, .4) for c in ('#F0484E', '#FF9A2E', '#FFD83D', '#52C46A', '#3FA7E8', '#8D6BE0', '#FF7FB2', '#FFFAF2')]
    prof = [(.35, 1.6), (.55, 1.9), (1.3, 2.9), (1.95, 4.1), (2.1, 5.0), (1.85, 5.95), (1.2, 6.65), (.5, 6.95), (.02, 7.0)]
    m.lathe(prof, lambda q: cs[int(((math.atan2(q.y, q.x) + TAU + .02) % TAU) / TAU * 16) % 8], seg=48, wob=lambda p, z: 1 + .02 * math.cos(16 * p))
    m.box((0, 0, .45), (.95, .95, .75), H('#C5894A', .8), .12, seg=3)
    m.box((0, 0, .84), (1.05, 1.05, .12), H('#8A4A20', .7), .05)
    for x in (-1, 1):
        for y in (-1, 1):
            m.cap((x * .42, y * .42, .85), (x * .36, y * .36, 1.75), .018, .018, H('#8A5A34', .7), 5)
    return m


# =================================================================== AMICS (animals)
@asset('cranc', .2, .4, angle=80)
def cranc():
    m, b = M(), M()
    R, R2 = H('#FF5F43', .35), H('#FFC09C', .45)
    shell = lambda q: mix(R2, R, smooth(-.09, .01, q.z + .1 * q.y))
    b.ell((0, .02, .27), (.37, .27, .20), shell, 40, 24, deform=lambda v: Vector((v.x, v.y, v.z * (1 if v.z > 0 else .85))))
    for s in (1, -1):
        b.cap((s * .12, -.12, .38), (s * .13, -.17, .55), .040, .032, R, 12)
        for k in range(3):
            y = -.06 + k * .12
            b.tube([(s * .26, y, .22), (s * .45, y * 1.4, .27), (s * .54, y * 1.7, .14), (s * .57, y * 1.8, .02)], [.045, .042, .034, .016], R, 12, 12)
        b.tube([(s * .26, -.12, .28), (s * .44, -.27, .33), (s * .43, -.38, .45)], [.05, .045, .055], R, 12, 10)
        # claw: a palm and two fingers
        b.ell((s * .42, -.42, .55), (.105, .085, .115), R, 24, 16, rot=(0, s * .3, 0))
        b.tube([(s * .47, -.42, .58), (s * .535, -.43, .68), (s * .47, -.44, .77)], [.07, .05, .014], R, 12, 10)
        b.tube([(s * .37, -.42, .60), (s * .345, -.43, .68), (s * .40, -.44, .75)], [.05, .036, .012], R, 12, 10)
    m.join(fuse(b, .016, 2300, 3))
    for s in (1, -1):
        m.ell((s * .20, -.205, .285), (.045, .02, .028), H('#FFA58F', .5), 10, 6)
    eyes(m, (0, -.19, .60), .13, .078)
    m.tube([(-.08, -.250, .285), (0, -.272, .245), (.08, -.250, .285)], [.011, .015, .011], H('#5A1A10', .3), 8, 10)
    return m


@asset('tortuga', .25, .45, angle=80)
def tortuga():
    m, b, c = M(), M(), M()
    G, G2 = H('#5DBB68', .5), H('#A9DE8C', .5)
    S0, S1, S2 = H('#7A4A2A', .4), H('#C08345', .38), H('#E0AE68', .38)
    # plates of the shell: cells around a few centres, with a groove between them
    cs = [Vector((0, 0, 1))] + [Vector((math.cos(a) * .78, math.sin(a) * .78, .62)).normalized() for a in [TAU * (i + .5) / 6 for i in range(6)]]
    cs += [Vector((math.cos(a), math.sin(a), .10)).normalized() for a in [TAU * i / 11 for i in range(11)]]

    def cell(p):
        v = Vector((p.x / .46, (p.y - .05) / .52, max(0, p.z - .16) / .42)).normalized()
        d = sorted((v - q).length for q in cs)
        return d[1] - d[0], d[0]
    c.ell((0, .05, .20), (.46, .52, .40), S1, 48, 30, deform=lambda v: Vector((v.x, v.y, max(v.z, -.10))))
    m.join(fuse(c, .02, 1500, 2, shape=lambda p, n: p + n * (.020 * smooth(.02, .16, cell(p)[0]) if p.z > .22 else 0),
                paint=lambda p, n: mix(S0, mix(S2, S1, smooth(.05, .42, cell(p)[1])), smooth(.03, .13, cell(p)[0]))))
    m.torus((0, .05, .20), .45, .055, H('#F0D9A0', .5), 32, 8, sy=1.13)
    b.ell((0, -.62, .43), (.20, .21, .195), G, 32, 20)
    b.ell((0, -.72, .37), (.14, .12, .10), G, 24, 14)
    b.cap((0, -.34, .24), (0, -.58, .38), .12, .12, G, 16)
    b.ell((0, .05, .14), (.40, .46, .10), G2, 32, 14)
    for (x, y, a) in ((.42, -.28, -.6), (-.42, -.28, .6), (.36, .45, .7), (-.36, .45, -.7)):
        b.ell((x, y, .10), (.12, .20, .085), G2, 24, 14, rot=(0, 0, a))
        for k in (-1, 0, 1):
            q = Vector((x, y, .055)) + Matrix.Rotation(a, 3, 'Z') @ Vector((k * .055, -.17 if y < 0 else .10, 0))
            b.ell(q, .038, G2, 12, 8)
    b.cap((0, .50, .16), (0, .70, .10), .055, .016, G, 10)
    m.join(fuse(b, .02, 1500, 4))
    for s in (1, -1):
        m.ell((s * .155, -.735, .395), (.03, .035, .022), H('#8FD98A', .5), 10, 6, rot=(0, 0, s * .6))
    eyes(m, (0, -.785, .50), .085, .058)
    m.tube([(-.07, -.822, .372), (0, -.846, .345), (.07, -.822, .372)], [.008, .011, .008], H('#1E4A28', .3), 8, 10)
    return m


@asset('gavina', .2, .35, angle=80)
def gavina():
    m, b = M(), M()
    GR, DK, OR = H('#9FB0C2', .5), H('#2A2F3A', .5), H('#FF9A2E', .45)
    b.ell((0, .02, .40), (.20, .31, .21), WHITE, 36, 22, rot=(.25, 0, 0))
    b.ell((0, -.24, .69), (.15, .155, .15), WHITE, 28, 18)
    b.cap((0, -.12, .46), (0, -.22, .64), .15, .115, WHITE, 16)
    b.tube([(0, .20, .42), (0, .36, .40), (0, .50, .42)], [.12, .08, .035], WHITE, 12, 10, flat=1.6)
    m.join(fuse(b, .02, 1000, 5))
    for s in (1, -1):
        w = M()
        w.ell((s * .195, .06, .45), (.045, .26, .15), GR, 28, 16, rot=(.25, 0, s * .06))
        for k in range(3):
            w.tube([(s * .195, .14, .46 - k * .055), (s * .190, .34, .43 - k * .035), (s * .165, .50 - k * .06, .45 - k * .04)], [.05, .042, .012], DK if k == 0 else GR, 10, 10, flat=.5, up=(1, 0, 0))
        m.join(fuse(w, .016, 480, 3))
        m.cap((s * .07, 0, .24), (s * .07, -.01, .02), .017, .017, OR, 8)
        for a in (-.45, 0, .45):
            m.ell((s * .07 + math.sin(a) * .045, -.01 - math.cos(a) * .055, .014), (.017, .055, .013), OR, 8, 6, rot=(0, 0, a))
    m.tube([(0, -.36, .665), (0, -.48, .655), (0, -.555, .605)], [.042, .034, .012], OR, 12, 10)
    m.ell((0, -.505, .618), (.012, .014, .012), H('#E8434A', .4), 8, 6)
    eyes(m, (0, -.355, .74), .068, .042)
    return m


@asset('marmota', .25, .4, angle=80)
def marmota():
    m, b = M(), M()
    B, B2, B3 = H('#A46B39', .8), H('#E8C492', .8), H('#7A4A26', .8)
    b.ell((0, .02, .38), (.29, .26, .38), lambda q: mix(B, B2, smooth(-.06, -.16, q.y) * smooth(.68, .56, q.z)), 44, 30, deform=lambda v: Vector((v.x * (1 - .16 * smooth(0, 1, v.z)), v.y, v.z)))
    b.ell((0, -.05, .86), (.235, .22, .20), B, 36, 22)
    for s in (1, -1):
        b.ell((s * .085, -.19, .79), (.095, .085, .075), B2, 24, 16)
        b.ell((s * .175, .02, 1.02), (.062, .035, .062), B, 18, 12)
        b.tube([(s * .23, -.02, .62), (s * .27, -.15, .50), (s * .14, -.27, .50)], [.075, .065, .05], B, 14, 12)
        b.ell((s * .125, -.285, .505), (.045, .04, .05), B3, 14, 10)
        b.ell((s * .15, -.17, .065), (.095, .17, .065), B3, 22, 14)
    b.tube([(0, .20, .12), (0, .42, .11), (0, .60, .25)], [.10, .10, .045], B3, 14, 12)
    fur = lambda p, n: p + n * .008 * noise.noise(Vector((p.x * 13, p.y * 13, p.z * 6)))
    m.join(fuse(b, .018, 2300, 4, shape=fur))
    m.ell((0, -.285, .845), (.042, .028, .030), H('#2A1810', .15), 12, 8)
    for s in (1, -1):
        m.box((s * .021, -.262, .725), (.038, .022, .065), WHITE, .009)
        m.ell((s * .178, -.008, 1.022), (.036, .02, .038), H('#E09A78', .7), 10, 7)
    eyes(m, (0, -.238, .925), .10, .054)
    return m


@asset('isard', .3, .4, angle=80)
def isard():
    m, b = M(), M()
    B, B2, D = H('#B5743F', .75), H('#F3DFC0', .75), H('#4A2E20', .6)
    b.ell((0, .10, .73), (.23, .40, .24), lambda q: mix(B2, B, smooth(-.16, -.05, q.z)), 40, 26)
    b.ell((0, -.14, .76), (.20, .20, .23), lambda q: mix(B2, B, smooth(-.16, -.05, q.z)), 28, 18)
    b.tube([(0, -.18, .80), (0, -.35, 1.02), (0, -.42, 1.20)], [.18, .125, .12], lambda q: mix(B2, B, smooth(-.44, -.36, q.y - .5 * (q.z - 1.05))), 20, 14)
    b.ell((0, -.46, 1.28), (.145, .17, .145), B, 28, 18)
    b.tube([(0, -.50, 1.25), (0, -.62, 1.20), (0, -.70, 1.19)], [.11, .088, .066], lambda q: mix(B, B2, smooth(-.54, -.62, q.y)), 18, 10)
    for s in (1, -1):
        for y in (-.17, .36):
            b.ell((s * .13, y, .62), (.085, .12, .17), B, 20, 14)
            b.tube([(s * .13, y, .56), (s * .135, y + (.02 if y > 0 else -.01), .34), (s * .13, y, .10)], [.072, .046, .042], B, 14, 12)
        b.tube([(s * .10, -.40, 1.36), (s * .19, -.36, 1.40), (s * .27, -.33, 1.38)], [.045, .055, .014], B, 12, 10, flat=.55, up=(0, 1, 0))
    b.ell((0, .50, .83), (.06, .085, .075), D, 16, 12)
    m.join(fuse(b, .02, 2300, 4))
    m.ell((0, -.755, 1.215), (.040, .024, .028), H('#2A1810', .15), 12, 8)
    for s in (1, -1):
        for y in (-.17, .36):
            m.lathe([(.040, .10), (.048, .095), (.058, .02), (.055, 0), (.004, 0)][::-1], D, (s * .13, y - .006, 0), 12)
        m.tube([(s * .05, -.42, 1.38), (s * .075, -.43, 1.58), (s * .085, -.34, 1.70), (s * .085, -.25, 1.66)], [.028, .023, .016, .005], D, 10, 14)
        m.tube([(s * .122, -.50, 1.33), (s * .108, -.60, 1.265), (s * .073, -.70, 1.21)], [.010, .018, .008], D, 8, 8, flat=.5)
    eyes(m, (0, -.575, 1.345), .092, .050)
    return m


@asset('mussol', .25, .4, angle=80)
def mussol():
    m, b = M(), M()
    B, B1, B2 = H('#8160D8', .65), H('#A78CF0', .65), H('#E6DAFB', .65)

    def chest(p):  # rows of feathers
        r = p.z / .085
        k = math.floor(r)
        x = (p.x / .10 + .5 * (k % 2)) % 1 - .5
        return smooth(.02, .30, (r - k) - 1.3 * x * x)
    b.ell((0, 0, .38), (.32, .29, .37), B, 44, 30)
    b.ell((0, -.02, .74), (.30, .26, .23), B, 40, 26)
    for s in (1, -1):
        b.tube([(s * .15, -.02, .86), (s * .22, -.03, .98), (s * .27, -.02, 1.09)], [.085, .055, .010], B, 14, 10)
        b.ell((s * .115, -.19, .765), (.145, .06, .145), B2, 28, 18)
    front = lambda p: smooth(-.10, -.17, p.y) * smooth(.60, .53, p.z) * smooth(.24, .19, abs(p.x))
    m.join(fuse(b, .018, 2100, 3, shape=lambda p, n: p + n * .010 * (chest(p) - .5) * front(p),
                paint=lambda p, n: mix(B2 if p.y < -.205 and p.z > .62 else mix(B, B1, smooth(.2, .9, n.z)), mix(B1, B2, chest(p)), front(p))))
    for s in (1, -1):
        w = M()
        w.ell((s * .315, .03, .46), (.055, .16, .20), H('#6A49C6', .65), 26, 18)
        for k in range(3):
            w.tube([(s * .315, -.02 + k * .06, .40), (s * .325, -.01 + k * .075, .26 + k * .015), (s * .30, .02 + k * .08, .15 + k * .03)], [.06, .05, .014], H('#5A3BB4', .65), 10, 10, flat=.5, up=(1, 0, 0))
        m.join(fuse(w, .016, 460, 3))
        for a in (-.45, 0, .45):
            m.ell((s * .11 + math.sin(a) * .06, -.19 - math.cos(a) * .045, .032), (.024, .062, .030), H('#FF9A2E', .5), 10, 6, rot=(0, 0, a))
    eyes(m, (0, -.248, .77), .118, .094)
    m.tube([(0, -.255, .72), (0, -.315, .69), (0, -.310, .635)], [.045, .036, .008], H('#FF9A2E', .4), 10, 8)
    return m


@asset('granota', .2, .4, angle=80)
def granota():
    m, b = M(), M()
    G, G1, G2 = H('#4FBF52', .32), H('#7BDD62', .32), H('#EDF8BC', .4)
    top = lambda q: mix(G2, G, smooth(-.06, .03, q.y + .55 * (q.z - .28)))
    b.ell((0, .04, .27), (.30, .30, .25), top, 44, 28)
    b.ell((0, -.10, .46), (.29, .235, .17), lambda q: mix(G2, G, max(smooth(.40, .47, q.z), smooth(-.12, .0, q.y))), 44, 26)
    for s in (1, -1):
        b.ell((s * .15, -.09, .61), (.108, .10, .105), G, 26, 18)
        b.ell((s * .30, .12, .16), (.13, .21, .15), G, 28, 18, rot=(0, 0, s * .4))
        b.tube([(s * .17, -.14, .26), (s * .23, -.24, .15), (s * .20, -.27, .04)], [.06, .046, .04], G, 14, 10)
        for a in (-.5, 0, .5):
            b.tube([(s * .20, -.25, .03), (s * .20 + math.sin(a) * .09, -.25 - math.cos(a) * .09, .025)], [.024, .026], G1, 10, 6)
            b.tube([(s * .36, .0, .03), (s * .36 + math.sin(a + s * .3) * .16, -math.cos(a + s * .3) * .16, .025)], [.028, .030], G1, 10, 8)
    m.join(fuse(b, .017, 2300, 4))
    for s in (1, -1):
        m.ell((s * .215, -.262, .462), (.04, .02, .025), H('#FFB0A0', .5), 10, 6, rot=(0, 0, s * .5))
        m.ell((s * .035, -.330, .505), (.008, .006, .008), H('#1E5A28', .3), 6, 5)
    for (x, y, z, r) in ((.10, .20, .475, .045), (-.12, .23, .44, .055), (.02, .31, .37, .04)):
        m.ell((x, y, z), (r, r, .014), H('#2F9A3E', .4), 12, 6, rot=(-.75, 0, 0))
    eyes(m, (0, -.168, .635), .15, .076)
    m.tube([(-.18, -.272, .455), (-.08, -.332, .420), (.08, -.332, .420), (.18, -.272, .455)], [.007, .012, .012, .007], H('#1E5A28', .3), 8, 14)
    return m


@asset('lloro', .2, .4, angle=80)
def lloro():
    m, b = M(), M()
    R, Y, BL, GN = H('#EF4148', .5), H('#FFD83D', .5), H('#2F9BE4', .5), H('#4CC466', .5)
    b.ell((0, 0, .42), (.21, .215, .32), lambda q: mix(R, Y, smooth(-.06, -.14, q.y) * smooth(.60, .48, q.z)), 40, 28, rot=(-.15, 0, 0))
    b.ell((0, -.05, .82), (.19, .19, .18), R, 34, 22)
    b.cap((0, -.02, .60), (0, -.05, .80), .17, .16, R, 18)
    for k, (h, y) in enumerate(((1.14, .13), (1.10, .05), (1.05, -.03))):
        b.tube([(0, -.03 + k * -.03, .95), (0, y - .02, (h + .95) / 2 + .02), (0, y + .05, h)], [.05, .04, .008], Y, 12, 8)
    m.join(fuse(b, .018, 1500, 4))
    for s in (1, -1):
        w = M()
        w.ell((s * .205, .03, .52), (.055, .15, .17), lambda q: mix(Y, GN, smooth(.44, .50, q.z)), 30, 22, rot=(-.2, 0, 0))
        for k in range(4):
            w.tube([(s * .205, -.05 + k * .055, .45), (s * .215, -.02 + k * .06, .33 + k * .01), (s * .19, .05 + k * .06, .18 + k * .035)], [.05, .042, .012], lambda q: mix(BL, Y, smooth(.37, .43, q.z)), 10, 12, flat=.5, up=(1, 0, 0))
        m.join(fuse(w, .015, 620, 3))
        m.ell((s * .105, -.170, .84), (.085, .05, .09), WHITE, 16, 10)
        for a in (-.4, .4):
            m.ell((s * .07 + math.sin(a) * .035, -.10 - math.cos(a) * .035, .03), (.022, .055, .024), H('#6B6470', .6), 8, 6, rot=(0, 0, a))
        m.cap((s * .07, -.05, .16), (s * .07, -.09, .04), .03, .024, H('#6B6470', .6), 8)
    m.tube([(0, -.205, .82), (0, -.31, .815), (0, -.345, .73), (0, -.315, .67)], [.062, .068, .045, .008], H('#2C2A33', .25), 14, 12)
    for k, (x, c) in enumerate(((-.05, BL), (.05, BL), (0, R))):
        m.tube([(x * .6, .15, .24), (x, .30, .07), (x * 1.5, .48 + .05 * (k == 2), -.05)], [.055, .05, .012], c, 10, 9, flat=.4)
    eyes(m, (0, -.210, .865), .098, .045)
    return m


@asset('gat', .25, .4, angle=80)
def gat():
    m, b = M(), M()
    O, O1, O2 = H('#F5A24B', .7), H('#D9742A', .7), H('#FFF3E0', .7)
    b.ell((0, .06, .31), (.23, .245, .31), O, 40, 28)
    b.ell((0, -.08, .40), (.165, .16, .20), O, 30, 20)
    b.ell((0, -.06, .74), (.275, .23, .215), O, 44, 28)
    for s in (1, -1):
        b.ell((s * .058, -.225, .675), (.082, .065, .062), O, 22, 14)
        b.tube([(s * .15, -.03, .86), (s * .18, -.03, .97), (s * .20, -.02, 1.07)], [.10, .062, .012], O, 16, 12)
        b.tube([(s * .10, -.14, .36), (s * .105, -.20, .20), (s * .10, -.21, .06)], [.075, .058, .055], O, 16, 12)
        b.ell((s * .10, -.235, .045), (.062, .075, .045), O, 20, 12)
        b.ell((s * .19, .06, .15), (.10, .17, .14), O, 26, 16)
        b.ell((s * .18, -.09, .05), (.068, .12, .05), O, 20, 12)
    tail = [(0, .26, .10), (.17, .42, .10), (.33, .36, .28), (.27, .27, .50), (.33, .24, .62)]
    b.tube(tail, [.065, .062, .058, .055, .03], O, 14, 24)

    def coat(p, n):
        stripe = smooth(.35, .75, math.sin(p.z * 34 + 2.2 * abs(p.x)) * .5 + .5)
        t = stripe * (1 if p.y > .02 or p.x > .26 else 0)
        if p.z > .84:  # three marks on the forehead
            t = smooth(.4, .8, math.cos(p.x * 62) * .5 + .5) * smooth(.085, .06, abs(p.x)) * smooth(.84, .88, p.z)
        c = mix(O, O1, t)
        white = max(smooth(.04, -.02, (p.z - .72) + 1.6 * max(0, abs(p.x) - .10)) * smooth(-.20, -.235, p.y) if p.z > .58 else 0,
                    smooth(-.12, -.19, p.y) * smooth(.13, .09, abs(p.x)) if .22 < p.z <= .58 else 0, smooth(.15, .10, p.z) * (p.y < .1), smooth(.55, .59, p.z) if p.x > .2 and p.y > .19 else 0)
        return mix(c, O2, white)
    m.join(fuse(b, .017, 2700, 4, paint=coat))
    m.ell((0, -.293, .712), (.030, .02, .021), H('#FF7FB2', .25), 10, 7)
    m.tube([(-.055, -.283, .665), (-.026, -.292, .650), (0, -.290, .672), (.026, -.292, .650), (.055, -.283, .665)], [.006, .008, .006, .008, .006], H('#7A3A20', .4), 6, 14)
    for s in (1, -1):
        m.ell((s * .180, -.088, .955), (.034, .014, .062), H('#FFB3C7', .5), 12, 8, rot=(.12, s * .22, 0))
        for k in (-1, 0, 1):
            m.tube([(s * .12, -.275, .682 + k * .018), (s * .26, -.29, .69 + k * .05)], [.004, .003], WHITE, 4, 3)
    m.torus((0, -.045, .545), .172, .026, H('#3FA7E8', .4), 26, 8)
    m.ell((0, -.228, .515), .036, GOLD, 12, 9)
    eyes(m, (0, -.262, .80), .108, .062)
    return m


# karts.py: bodies, themes and wheel
if not ONLY or 'karts' in ONLY:
    import karts
    A.update(karts.build())

# mascotes.py: kitten and puppy, in pieces. ONLY=mascotes shows them whole
if not ONLY or 'mascotes' in ONLY:
    import mascotes
    peces, senceres = mascotes.build()
    A.update(senceres if ONLY else peces)


# ------------------------------------------------------------------- EXPORT
LOD = {'casarbre': .14, 'pi': .16, 'pineu': .16, 'arbre': .16, 'arbust': .2, 'palmera': .3, 'roca1': .4, 'roca2': .35, 'nuvol': .15,
       'flor': .16, 'cabana': .12, 'furgoneta': .08, 'far': .2, 'castell': .15, 'parasol': .25, 'barca': .4, 'globus': .3}
reset()
tri = {}
for i, (name, (m, e, ang)) in enumerate(A.items()):
    fix(m)
    p = empty(name)
    to_object(m, name + '__t', p, angle=ang)
    t = sum(len(f) - 2 for f in m.f)
    if e and e.v:
        fix(e)
        to_object(e, name + '__l', p, angle=ang, emissive=True)
        t += sum(len(f) - 2 for f in e.f)
    tri[name] = t
    if name in FAR:
        to_object(FAR[name], name + '__b', p, angle=75).hide_render = True
    elif name in LOD:
        src = bpy.data.objects[name + '__t']
        ob = src.copy()
        ob.data = src.data.copy()
        if 'custom_normal' in ob.data.attributes:
            ob.data.attributes.remove(ob.data.attributes['custom_normal'])
        ob.name = name + '__b'
        bpy.context.scene.collection.objects.link(ob)
        md = ob.modifiers.new('d', 'DECIMATE')
        md.ratio = LOD[name]
        bpy.context.view_layer.update()
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = bpy.data.meshes.new_from_object(ev)
        ob.modifiers.clear()
        ob.data = me
        me.set_sharp_from_angle(angle=math.radians(75))
        ob.hide_render = True
export(OUT)
print('TRI', sum(tri.values()), tri)
if SHOT and ONLY:
    for k, n in enumerate(A):
        for ob in bpy.data.objects:
            if ob.type == 'MESH':
                ob.hide_render = ob.parent.name != n or ob.name.endswith('__b')
        v = [q for q in A[n][0].v]
        top = max(q.z for q in v)
        wide = max(max(abs(q.x), abs(q.y)) for q in v)
        size = max(top, wide * 1.7)
        for j, az in enumerate((28, 150)):
            render(f'{SHOT}/{n}{j}.png', (0, 0, top * .5), size * 3.1, (520, 520), az=az, el=14, lens=85)
elif SHOT:
    big = {'cabana', 'casarbre', 'furgoneta', 'far', 'globus', 'font', 'arc', 'palmera', 'pi', 'pineu', 'arbre', 'barca', 'engranatge', 'anella', 'nuvol'}

    def sheet(names, step, path, dist, cols, el=14):
        for ob in bpy.data.objects:
            if ob.type == 'MESH':
                ob.hide_render = ob.parent.name not in names or ob.name.endswith('__b')
        for i, n in enumerate(names):
            bpy.data.objects[n].location = ((i % cols - (cols - 1) / 2) * step, (i // cols) * step * 1.2, 0)
        rows = (len(names) - 1) // cols
        render(path, (0, rows * step * .6, step * .22), dist, (1400, 850), az=18, el=el, lens=50)
    sheet(['casarbre'], 9.5, SHOT + '/m0.png', 22, 1)
    sheet(['cabana', 'furgoneta', 'far'], 9.5, SHOT + '/m1.png', 36, 3)
    sheet([n for n in A if n in big and n not in ('cabana', 'casarbre', 'furgoneta', 'far')], 5.4, SHOT + '/m2.png', 36, 6, 18)
    sheet([n for n in A if n not in big], 1.9, SHOT + '/m3.png', 20, 8, 28)
    an = ['cranc', 'tortuga', 'gavina', 'marmota', 'isard', 'mussol', 'granota', 'lloro', 'gat', 'totem']
    sheet(an, 1.5, SHOT + '/m4.png', 11, 5, 14)
