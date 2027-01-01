"""Girona, la casa dels avis a Bigues i Riells i el fons del mar. Es construeixen amb GLB=girona (vegeu mon.py).

Front = -Y. The farmhouse comes in pieces like the house of Llivia: masia (floor, back and sides), masia_tapa (roof and
front), masia_porta (door, origin at the hinge), masia_dins.
"""
from kit import *
from neu import eyes
from terres import stone, trencadis, JOIA

H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .4), H('#F7B92E', .25)
RED, PINK, BLUE = H('#D8352F', .45), H('#FF7FB2', .4), H('#3FA7E8', .35)
STEEL, GLOW = H('#C5CCDA', .25), H('#FFCF78', .3)
W1, W2, W3 = H('#B8794A', .7), H('#8E5732', .75), H('#D79A62', .7)
CAL, CAL2 = H('#F3E4C6', .85), H('#E4CFA6', .85)
TILE, TILE2, TILE3 = H('#C4643A', .7), H('#DA8350', .7), H('#A94E2C', .7)
NAMES = ('mur_blanc', 'piscina_avis', 'masia', 'masia_tapa', 'masia_porta', 'masia_dins', 'telescopi', 'pintor', 'pou', 'galliner', 'gallina', 'brot', 'tomaquera', 'carbassera', 'pastanaga',
         'onyar', 'pont_ferro', 'catedral', 'muralla', 'torre_muralla', 'lleona', 'piano_cua', 'ritmes', 'testos',
         'cloissa', 'cloissa_t', 'pop', 'cavall_mar', 'estrella_mar', 'manta', 'peix', 'morena', 'corall', 'corall2', 'posidonia', 'vaixell', 'amfora', 'sub_ulleres', 'sub_ampolla', 'sub_aleta', 'sub_penjador')
LOD = {'mur_blanc': .3, 'piscina_avis': .35, 'masia': .3, 'masia_tapa': .2, 'galliner': .3, 'pou': .3, 'onyar': .22, 'pont_ferro': .4, 'catedral': .2, 'muralla': .4, 'torre_muralla': .35,
       'lleona': .25, 'piano_cua': .25, 'testos': .25, 'corall': .25, 'corall2': .25, 'vaixell': .3, 'posidonia': .4, 'tomaquera': .3, 'carbassera': .3}
FL = .35


def rajoles(m, hw, y0, y1, z_eave, slope, ridge, k=.34):
    """Roof with two slopes whose ridge runs along Y: rows of curved tiles."""
    n = int((y1 - y0) / k)
    for s in (1, -1):
        L = math.hypot(hw, hw * slope)
        a = math.atan(slope)
        m.box((s * hw / 2, (y0 + y1) / 2, ridge - hw * slope / 2 - .07), (L, y1 - y0, .12), TILE3, .02, rot=(0, s * a, 0), seg=1)
        for i in range(n + 1):
            y = y0 + (y1 - y0) * i / n
            c = mix(TILE, TILE2, abs(math.sin(i * 7.1 + s)))
            m.tube([(s * .02, y, ridge), (s * hw, y, ridge - hw * slope)], [.10, .105], c, 7, 3, straight=True)
    m.tube([(0, y0, ridge + .03), (0, y1, ridge + .03)], [.13, .13], TILE, 8, 3, straight=True)


def finestra(m, e, x, y, z, w, h, s, shut, lit=True):
    """Window on a wall that looks to -Y (s=1) or +Y (s=-1)."""
    m.box((x, y - s * .02, z), (w + .18, .10, h + .18), WHITE, 0)
    (e if lit else m).box((x, y - s * .06, z), (w, .06, h), GLOW if lit else H('#5C7C98', .2), 0)
    m.box((x, y - s * .10, z), (.05, .05, h), WHITE, 0)
    if shut:
        for k in (1, -1):
            m.box((x + k * (w / 2 + .20), y - s * .08, z), (.34, .07, h + .10), shut, 0)


def mur(m, a, b, z0, z1, th, col, step=.7, skip=None):
    """Wall from a to b (x, y) in one piece, divided so that its colours can change; skip(t, z) leaves cells out."""
    a, b = Vector((*a, 0)), Vector((*b, 0))
    L = (b - a).length
    d = (b - a) / L
    n = Vector((d.y, -d.x, 0)) * th / 2
    nx, nz = max(1, round(L / step)), max(1, round((z1 - z0) / step))
    vs, fs = [], []
    for s in (1, -1):
        for j in range(nz + 1):
            for i in range(nx + 1):
                vs.append(a + d * L * i / nx + n * s + Vector((0, 0, z0 + (z1 - z0) * j / nz)))
    N = (nx + 1) * (nz + 1)
    at = lambda i, j: j * (nx + 1) + i
    gone = lambda i, j: i < 0 or j < 0 or i >= nx or j >= nz or (skip and skip(L * (i + .5) / nx, z0 + (z1 - z0) * (j + .5) / nz))
    for j in range(nz):
        for i in range(nx):
            if gone(i, j):
                continue
            q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
            fs += [q, [N + k for k in q[::-1]]]
            for e, o in (((0, 1), (i, j - 1)), ((1, 2), (i + 1, j)), ((2, 3), (i, j + 1)), ((3, 0), (i - 1, j))):
                if gone(*o):
                    u, v = q[e[0]], q[e[1]]
                    fs.append([v, u, N + u, N + v])
    return m.add(vs, fs, col)


def disc(m, c, r, h, col, seg=18):
    return m.lathe([(r, 0), (r, h)], col, c, seg)


def models(asset):
    # ================================================================= CASA DELS AVIS
    CALC, CALC2 = H('#FBF8F1', .96), H('#ECE5D8', .96)
    SHUT, SHUT2 = H('#B9482C', .6), H('#9E3B24', .6)
    TEU = [H('#A98468', .96), H('#BD9878', .96), H('#94705A', .96)]
    PED = [H('#8D7866', .96), H('#A89078', .96), H('#75665A', .96), H('#B59C80', .96)]

    def socol(q):
        """Base of rough brown stones."""
        c = Vector((q.x * 3.1, q.y * 3.1, q.z * 4.0))
        return mix(PED[int(abs(math.floor(c.x) * 7 + math.floor(c.z) * 3 + math.floor(c.y) * 5)) % 4], PED[1], .25)

    def wall_col(q):
        return mix(CALC, CALC2, .5 + noise.noise(q * 1.3))

    def pedres(m, a, b, n, z1=1.16, skip=None):
        """Low facing of irregular stones on a wall from a to b that looks to n."""
        a, b = Vector((*a, 0)), Vector((*b, 0))
        L = (b - a).length
        d = (b - a) / L
        rnd = random.Random(int(L * 100))
        z, r = .26, 0
        while z < z1:
            h = rnd.uniform(.20, .30)
            t = -rnd.random() * .2
            while t < L:
                w = rnd.uniform(.26, .55)
                u0, u1 = max(0, t), min(L, t + w)
                if u1 - u0 > .08 and not (skip and skip((u0 + u1) / 2)):
                    p = a + d * (u0 + u1) / 2 + Vector((*n, 0)) * .02
                    s = (u1 - u0 - .02, .10 + rnd.random() * .05) if abs(d.x) > .5 else (.10 + rnd.random() * .05, u1 - u0 - .02)
                    m.box((p.x, p.y, z + h / 2), (*s, h - .02), mix(PED[rnd.randrange(4)], PED[1], rnd.random() * .5), 0)
                t += w
            z += h

    def porticons(m, c, w, h, s, along_y=False):
        """Closed shutters with their panels, on a wall that looks to -Y (or to the side, s)."""
        x, y, z = c
        for k in (1, -1):
            for o, a, b, col in ((0, w / 2 - .02, h, SHUT), (.035, w / 2 - .22, h * .36, SHUT2)):
                for zz in ((0,) if not o else (h * .23, -h * .23)):
                    size = (.06, a, b) if along_y else (a, .06, b)
                    p = (x + s * o, y + k * w / 4, z + zz) if along_y else (x + k * w / 4, y - o, z + zz)
                    m.box(p, size, col, .012, seg=1)

    @asset('masia', .7, .5, angle=45, rays=16)
    def masia():
        m, e = M(), M()
        m.box((0, .2, .12), (9.6, 9.4, .30), lambda q: mix(H('#C98F68', .96), H('#B5764F', .96), .5 + .5 * math.sin(math.floor(q.x * 2.2) * 5 + math.floor(q.y * 2.2) * 3)), .04)
        for i in range(11):  # clay floor
            for j in range(8):
                m.box((-3.70 + i * .74, -1.75 + j * .70, .30), (.73, .69, .10), mix(H('#C26B45', .96), H('#DB8C62', .96), abs(math.sin(i * 5.3 + j * 3.1))), 0)
        for s in (1, -1):
            mur(m, (s * 4.1, -1.85), (s * 4.1, 3.6), .2, 3.56, .30, wall_col, .45)
            pedres(m, (s * 4.25, -2.1), (s * 4.25, 3.6), (s, 0))
        mur(m, (-4.25, 3.45), (4.25, 3.45), .2, 3.56, .30, wall_col, .45)
        for s in (1, -1):
            for y in (-.5, 2.1):
                porticons(m, (s * 4.28, y, 2.25), 1.15, 1.2, s, True)
            e.box((s * 3.93, .8, 2.1), (.02, .9, .9), GLOW, 0)
            m.box((s * 3.91, .8, 2.1), (.03, .06, .9), W2, 0)
        # bench by the door and firewood at the side
        m.box((2.55, -2.62, .62), (1.9, .46, .10), W3, .03, seg=1)
        for x in (1.85, 3.25):
            m.box((x, -2.62, .42), (.12, .38, .34), W2, .02, seg=1)
        for k in range(15):
            r = .13
            m.cap((-4.42 - .02 * (k % 3), .3 + (k % 5) * .29 + .14 * (k // 5 % 2), .42 + (k // 5) * .25), (-4.95, .3 + (k % 5) * .29 + .14 * (k // 5 % 2), .42 + (k // 5) * .25), r, r, (W1, W2, W3)[k % 3], 7)
        # paved way for the car
        m.box((6.5, -.4, .015), (2.9, 9.6, .05), lambda q: mix(H('#CFCCC6', .9), H('#B7B3AC', .9), .5 + noise.noise(q * 1.5)), 0)
        # bougainvillea in the corner of the porch
        rnd = random.Random(5)
        m.tube([(4.75, -4.75, 0), (4.85, -4.7, 1.4), (4.6, -4.65, 2.6)], [.07, .05, .03], W2, 6, 8)
        for k in range(34):
            t = rnd.random()
            p = Vector((4.75 + rnd.uniform(-.55, .75) * (1.1 - .3 * t), -4.75 + rnd.uniform(-.40, .30), .45 + 2.9 * t))
            m.ell(p, (.30, .24, .25), mix(H('#4E8A3E', .85), H('#76AE50', .85), rnd.random()) if k % 3 == 0 else mix(H('#E8263C', .7), H('#FF5A6E', .7), rnd.random()), 7, 5)
        # two columns of cactus, with their ribs, and the trimmed bushes
        for x, y, h in ((-3.1, -6.0, 5.2), (-2.72, -6.25, 4.3)):
            m.lathe([(.02, 0), (.15, .02), (.17, h * .5), (.15, h - .25), (.09, h - .06), (.01, h)], lambda q, x=x, y=y: mix(H('#5E8F5A', .8), H('#9CBB7E', .8), .5 + .5 * math.cos(math.atan2(q.y - y, q.x - x) * 7)), (x, y, 0), 14)
        for x, y, r in ((-4.2, -5.7, .55), (1.2, -5.65, .50), (2.1, -5.75, .36)):
            m.ell((x, y, r * .75), (r, r, r * .85), lambda q: mix(H('#4D8A3A', .9), H('#7DB24E', .9), .5 + noise.noise(q * 4)), 14, 9)
        m.ell((2.1, -5.75, .82), (.24, .24, .22), H('#6FA848', .9), 10, 7)
        for k in range(9):
            a = k * 2.4
            m.ell((-3.3 + math.cos(a) * (.5 + .1 * (k % 3)), -5.95 + math.sin(a) * .42, .08), (.17, .14, .12), PED[k % 4], 7, 5)
        return m, e

    def teulat(m, hx, hy, cy, z0, s):
        """Roof with four slopes: curved tiles from the ridge to the eaves."""
        up = z0 + s * hy
        r = hx - hy
        m.add([(-hx, cy - hy, z0), (hx, cy - hy, z0), (hx, cy + hy, z0), (-hx, cy + hy, z0), (-r, cy, up), (r, cy, up)], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4]], TEU[2])
        for k in range(int(2 * hx / .36) + 1):
            x = -hx + .1 + k * .36
            t = min(hy, hx - abs(x)) * .99
            for f in (1, -1):
                m.tube([(x, cy - f * (hy + .05), z0 + .04), (x, cy - f * (hy - t), z0 + .06 + s * t)], [.125, .115], TEU[(k * 5 + f) % 3], 6, 2, straight=True)
        for k in range(int(2 * hy / .36) + 1):
            y = -hy + .1 + k * .36
            t = min(hx, hy - abs(y)) * .99
            for f in (1, -1):
                m.tube([(f * (hx + .05), cy + y, z0 + .04), (f * (hx - t), cy + y, z0 + .06 + s * t)], [.125, .115], TEU[(k * 5 + f) % 3], 6, 2, straight=True)
        for a in (1, -1):
            for b in (1, -1):
                m.tube([(a * hx, cy + b * hy, z0 + .1), (a * r, cy, up + .1)], [.13, .13], TEU[1], 7, 2, straight=True)
        m.tube([(-r, cy, up + .12), (r, cy, up + .12)], [.14, .14], TEU[1], 7, 2, straight=True)
        for c, q in (((0, cy - hy, z0 - .06), (2 * hx + .1, .10, .14)), ((0, cy + hy, z0 - .06), (2 * hx + .1, .10, .14)), ((hx, cy, z0 - .06), (.10, 2 * hy, .14)), ((-hx, cy, z0 - .06), (.10, 2 * hy, .14))):
            m.box(c, q, H('#7A4A36', .5), 0)
        m.box((0, cy, z0 - .05), (2 * hx - .1, 2 * hy - .1, .06), CALC2, 0)

    @asset('masia_tapa', .7, .5, ground=False, angle=45, rays=16)
    def tapa():
        m, e = M(), M()
        Y = -4.25
        # wall of the porch with the arch of the door, and the big shutters
        mur(m, (-4.25, -2.0), (4.25, -2.0), .2, 3.5, .30, wall_col, .4, lambda t, z: abs(t - 3.70) < .92 and z < 2.75)
        pedres(m, (-4.25, -2.15), (4.25, -2.15), (0, -1), 1.05, lambda t: abs(t - 3.70) < 1.15)
        pedres(m, (.66, Y - .15), (3.89, Y - .15), (0, -1), .84)
        for k in range(11):  # voussoirs
            a = math.pi * k / 10
            m.box((-.55 + math.cos(a) * 1.02, -2.13, 1.72 + math.sin(a) * 1.02), (.34, .22, .30), PED[k % 4], .03, rot=(0, -a, 0), seg=1)
        for s in (1, -1):
            for k in range(4):
                m.box((-.55 + s * 1.02, -2.13, .52 + k * .34), (.32, .22, .32), PED[(k + s) % 4], .03, seg=1)
        porticons(m, (2.55, -2.19, 2.0), 1.9, 1.7, 1)
        porticons(m, (-3.05, -2.19, 2.0), 1.0, 1.3, 1)
        # porch: three square columns and two low arches
        for x in (-4.1, .45, 4.1):
            m.box((x, Y, 1.68), (.42, .42, 2.8), CALC, .02, seg=1)
            m.box((x, Y, .58), (.50, .50, .66), socol, .02, seg=1)
        for x0, x1 in ((-3.89, .24), (.66, 3.89)):
            n = 12
            pts = [(x1, 3.5), (x0, 3.5)] + [(x0 + (x1 - x0) * i / n, 2.52 + .50 * math.sin(math.pi * i / n) ** .8) for i in range(n + 1)]
            vs = [(x, Y + f * .15, z) for f in (-1, 1) for x, z in pts[2:]] + [(x, Y + f * .15, 3.5) for f in (-1, 1) for x, _ in pts[2:]]
            N = n + 1
            fs = []
            for i in range(n):
                fs += [[i, i + 1, 2 * N + i + 1, 2 * N + i], [N + i + 1, N + i, 3 * N + i, 3 * N + i + 1], [i + 1, i, N + i, N + i + 1]]
            m.add(vs, fs, CALC)
        for s in (1, -1):  # sides of the porch
            m.box((s * 4.1, -3.1, 3.2), (.30, 2.1, .6), CALC, .02, seg=1)
        # iron railing over a stone step, and the lantern
        m.box((2.28, Y, .58), (3.25, .30, .62), socol, .02, seg=1)
        for k in range(15):
            m.cap((.80 + k * .212, Y, .88), (.80 + k * .212, Y, 1.55), .014, .014, BLACK, 4)
        m.box((2.28, Y, 1.56), (3.25, .05, .04), BLACK, 0)
        m.cap((-1.8, Y + .3, 3.45), (-1.8, Y + .3, 2.95), .012, .012, BLACK, 4)
        e.lathe([(.05, 0), (.10, .05), (.12, .24), (.04, .30)], H('#FFDFA0', .2), (-1.8, Y + .3, 2.66), 6)
        m.lathe([(.14, 0), (.03, .12), (.01, .13)], BLACK, (-1.8, Y + .3, 2.95), 6)
        teulat(m, 4.85, 4.35, -.35, 3.5, .33)
        # stone chimney, wider at its foot, with a little roof of tiles
        m.lathe([(.62, 3.5), (.56, 4.6), (.42, 5.7), (.42, 5.9)], socol, (-2.7, 2.2, 0), 4, rot=(0, 0, math.pi / 4))
        for k in (1, -1):
            m.box((-2.7 + k * .24, 2.2, 6.02), (.10, .6, .24), PED[0], 0)
        for k in range(4):
            m.cap((-3.06 + k * .24, 1.80, 6.20), (-3.06 + k * .24, 2.60, 6.20), .13, .13, TEU[k % 3], 6)
        m.lathe([(.16, 4.0), (.16, 5.15), (.22, 5.15), (.22, 5.25), (.02, 5.3)], PED[1], (1.6, .6, 0), 10)
        return m, e

    @asset('masia_porta', .3, .4, ground=False, angle=45)
    def porta():
        m = M()
        w, h = 1.50, 2.42
        for k in range(5):
            x = .15 + k * .30
            top = 1.37 + math.sqrt(max(0, 1.05 ** 2 - (x - .75) ** 2))
            m.box((x, 0, top / 2 + .01), (.29, .09, top), (W1, W2)[k % 2], .015, seg=1)
        for z in (.45, 1.30):
            for s in (1, -1):
                m.box((w / 2, s * .055, z), (1.35, .02, .07), BLACK, 0)
        m.torus((w - .28, -.10, 1.12), .075, .016, BLACK, 14, 6, rot=(math.pi / 2, 0, 0))
        return m

    @asset('mur_blanc', .5, .5, angle=60)
    def mur_blanc():
        """Three metres of low white wall with a trimmed hedge on top."""
        m = M()
        rnd = random.Random(9)
        m.box((0, 0, .32), (3.02, .30, .74), lambda q: mix(CALC, CALC2, .5 + 1.2 * noise.noise(q * 5)), .03, seg=1)
        m.box((0, 0, 1.02), (2.98, .46, .72), lambda q: mix(H('#3F7A36', .9), H('#7CB04C', .9), .5 + .9 * noise.noise(q * 6)), .08)
        for k in range(46):
            f = rnd.choice((1, -1))
            m.ell((rnd.uniform(-1.45, 1.45), f * .22, rnd.uniform(.72, 1.34)), (.13, .06, .10), mix(H('#4A863C', .9), H('#86B955', .9), rnd.random()), 6, 4)
        return m

    def ronyo(a, k=0.0):
        x = (2.8 + k) * math.cos(a)
        return x, (1.5 + k) * math.sin(a) + .11 * x * x - .4

    @asset('piscina_avis', .4, .5, angle=45)
    def piscina_avis():
        """Pool in the shape of a bean, with its white edge and clay paving. The water at .36, as in the other one."""
        m, e = M(), M()
        n = 36
        ring = lambda k, z: [(*ronyo(TAU * i / n, k), z) for i in range(n)]
        vs = ring(.95, .0) + ring(.95, .06) + ring(.40, .07)
        quads = lambda a, b: [[a + i, a + (i + 1) % n, b + (i + 1) % n, b + i] for i in range(n)]
        m.add(vs, quads(0, n) + quads(n, 2 * n), lambda q: mix(H('#C98F68', .965), H('#DCA980', .85), .5 + .5 * math.sin(math.floor(q.x * 2.5) * 5 + math.floor(q.y * 2.5) * 3)))
        m.add(ring(.40, .0) + ring(.40, .46) + ring(.36, .48) + ring(.02, .48) + ring(0, .46) + ring(0, .05), [f for j in range(5) for f in quads(j * n, j * n + n)], lambda q: mix(WHITE, H('#E5DFD3', .6), .5 + .5 * math.sin(math.atan2(q.y, q.x) * 18)))
        m.add(ring(0, .06), [list(range(n))], H('#7FD6E8', .3))
        rings = [(0, 0)] + [(*ronyo(TAU * i / n, -1.5 * (1 - r)),) for r in (.34, .67, 1) for i in range(n)]
        fs = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + [f for j in range(2) for f in quads(1 + j * n, 1 + j * n + n)]
        rings[0] = (0, -.4)
        e.add([(x, y, .355 + .01 * math.sin(x * 5 + y * 3)) for x, y in rings], fs, lambda q: mix(H('#2FA9E8', .08), H('#9CE6F5', .08), max(0, noise.noise(Vector((q.x * 1.6, q.y * 1.6, 3))) * 1.6 + .25)))
        for s in (0, .5):  # ladder
            m.tube([(-.25 + s, 1.0, .2), (-.25 + s, 1.05, .95), (-.25 + s, 1.35, .95), (-.25 + s, 1.45, .48)], [.03, .03], STEEL, 6, 12)
        return m, e

    @asset('masia_dins', .6, .5, ground=False, angle=45, rays=18)
    def dins():
        """Sitting room with many framed pictures, the fireplace, the table with a cake and the wooden armchair."""
        m, e = M(), M()
        # fireplace
        m.box((-2.7, 3.02, FL + .22), (1.9, .62, .44), lambda q: stone(q, 1.6), .03, seg=1)
        for s in (1, -1):
            m.box((-2.7 + s * .82, 3.05, FL + .86), (.28, .56, .86), lambda q: stone(q, 1.6), .03, seg=1)
        m.box((-2.7, 3.02, FL + 1.36), (2.1, .70, .16), W2, .03, seg=1)
        m.lathe([(.78, FL + 1.44), (.34, FL + 2.5), (.32, 3.75)], CAL, (-2.7, 3.14, 0), 4, rot=(0, 0, 0))
        m.box((-2.7, 3.26, FL + .84), (1.36, .08, .80), H('#3A302C', .9), 0)
        for k in range(3):
            m.cap((-3.05, 2.92 + k * .09, FL + .50), (-2.35, 2.98 - k * .07, FL + .52 + k * .05), .06, .06, W2, 7)
            e.lathe([(.005, .46), (.07, .22), (.10, .08), (.03, 0)][::-1], H(('#FFB23E', '#FF7A2A', '#FFD873')[k], .3), (-2.92 + k * .22, 2.90, FL + .54), 8)
        for x, c in ((-3.45, BLUE), (-3.2, WHITE), (-2.0, TILE2)):
            m.lathe([(.02, 0), (.09, .0), (.12, .10), (.06, .20), (.07, .24), (.02, .24)], c, (x, 3.0, FL + 1.44), 14)
        # pictures in old frames
        F = (H('#8A6A34', .4), H('#5B3A26', .5), H('#B08A48', .35), H('#6C4A30', .5))
        arts = [(-.55, 2.55, 1.05, .82), (.72, 2.72, .70, .95), (1.72, 2.52, .85, .62), (-.60, 1.62, .62, .50), (.30, 1.72, .75, .52), (1.25, 1.70, .58, .70), (2.55, 2.64, .52, .70)]
        for k, (x, z, w, h) in enumerate(arts):
            z += FL - .25
            m.box((x, 3.25, z), (w, .07, h), F[k % 4], .025, seg=1)
            m.box((x, 3.215, z), (w * .80, .03, h * .78), (H('#8FB6D8', .8), H('#F1ECDF', .8), H('#E9C27C', .8), H('#CFE0C4', .8))[k % 4], 0)
            if k % 4 == 0:  # blue and white china
                m.lathe([(.01, -.11), (.07, -.10), (.09, -.02), (.05, .07), (.06, .11), (.01, .11)], WHITE, (x - w * .12, 3.19, z - .04), 10)
                m.ell((x + w * .16, 3.19, z + .03), (.10, .015, .10), WHITE, 12, 6)
                m.ell((x + w * .16, 3.178, z + .03), (.05, .010, .05), BLUE, 10, 5)
                m.box((x, 3.195, z - h * .30), (w * .78, .02, h * .17), H('#2C58B8', .8), 0)
            elif k % 4 == 1:  # ink village
                for j in range(3):
                    m.box((x - w * .2 + j * w * .2, 3.195, z - h * .1 + .02 * j), (w * .16, .012, h * (.18 + .07 * j)), H('#7B7672', .8), 0)
            elif k % 4 == 2:  # open book and flowers
                m.ell((x - w * .1, 3.195, z - h * .08), (w * .20, .012, h * .10), WHITE, 10, 5)
                m.ell((x + w * .2, 3.195, z + h * .1), (w * .09, .012, h * .15), H('#D84A4A', .7), 8, 5)
            else:  # hills
                m.ell((x, 3.195, z - h * .22), (w * .36, .012, h * .2), H('#6FA15B', .8), 12, 5)
        # table with cloth, cake, glasses and four chairs
        tx, ty = 1.55, .75
        m.box((tx, ty, FL + .71), (1.9, 1.05, .07), W1, .02, seg=1)
        m.box((tx, ty, FL + .75), (1.55, 1.07, .02), H('#F4F1E8', .9), .005, seg=1)
        for k in range(5):
            m.box((tx - .62 + k * .31, ty, FL + .764), (.07, 1.075, .006), H('#D8453F', .9), 0)
        for a in (1, -1):
            for b in (1, -1):
                m.box((tx + a * .84, ty + b * .42, FL + .34), (.10, .10, .68), W2, .015, seg=1)
                cx, cy = tx + a * .48, ty + b * .86
                m.box((cx, cy, FL + .43), (.44, .42, .05), W3, .02, seg=1)
                m.box((cx, cy + b * .20, FL + .78), (.44, .05, .30), W1, .02, seg=1)
                for u in (1, -1):
                    m.box((cx + u * .18, cy + b * .19, FL + .46), (.05, .05, .92), W1, 0)
                    m.box((cx + u * .18, cy - b * .17, FL + .21), (.05, .05, .42), W1, 0)
        m.lathe([(.02, 0), (.30, 0), (.33, .02), (.02, .022)], WHITE, (tx, ty, FL + .765), 24)
        m.ell((tx, ty, FL + .83), (.26, .17, .06), H('#D9983F', .5), 20, 8)
        for k in range(7):
            m.ell((tx - .18 + .06 * k, ty + .05 * math.sin(k * 2.2), FL + .875), (.026, .026, .018), (RED, H('#4F9D4A', .5), H('#FFC94A', .4))[k % 3], 7, 5)
        for x, y in ((tx - .6, ty - .2), (tx + .6, ty + .2)):
            m.lathe([(.02, 0), (.055, 0), (.065, .13), (.055, .13), (.02, .02)], H('#7A4A2C', .4), (x, y, FL + .765), 12)
        # wooden armchair with a wine cushion, by the fire, and a round rug
        for k, (r, c) in enumerate(((1.15, '#8E3B3B'), (.95, '#EFD9AE'), (.66, '#3F6C7C'), (.34, '#EFD9AE'))):
            m.lathe([(.02, 0), (r - .02, 0), (r, .010 + k * .004), (r - .02, .018 + k * .004), (.02, .019 + k * .004)], H(c, .9), (-2.0, .9, FL), 32)
        ax, ay = -3.25, 1.35
        m.box((ax, ay, FL + .40), (.78, .78, .12), W2, .04, seg=1)
        m.box((ax + .02, ay, FL + .52), (.66, .64, .16), H('#7E2F45', .85), .06)
        m.box((ax - .36, ay, FL + .86), (.10, .74, .88), W2, .05, rot=(0, -.12, 0), seg=1)
        m.box((ax - .26, ay, FL + .88), (.14, .60, .62), H('#7E2F45', .85), .06, rot=(0, -.12, 0))
        for s in (1, -1):
            m.box((ax + .02, ay + s * .37, FL + .70), (.74, .10, .09), W1, .04, seg=1)
            for u in (1, -1):
                m.box((ax + u * .33, ay + s * .34, FL + .30), (.08, .08, .66), W2, .02, seg=1)
        # teddy in a red jumper on the armchair
        T = H('#A9692F', .9)
        m.ell((ax + .06, ay, FL + .74), (.13, .14, .15), RED, 12, 9)
        m.ell((ax + .08, ay, FL + .96), (.12, .125, .115), T, 12, 9)
        m.ell((ax + .19, ay, FL + .93), (.045, .055, .04), H('#E0B27C', .9), 8, 6)
        m.ell((ax + .232, ay, FL + .945), .014, BLACK, 6, 4)
        for s in (1, -1):
            m.ell((ax + .06, ay + s * .09, FL + 1.06), .042, T, 8, 6)
            m.ell((ax + .18, ay + s * .045, FL + .985), .012, BLACK, 6, 4)
            m.ell((ax + .18, ay + s * .09, FL + .64), (.10, .05, .05), T, 8, 6)
            m.ell((ax + .12, ay + s * .15, FL + .78), (.07, .045, .045), T, 8, 6)
        # dresser with plates, and a lamp
        m.box((3.62, 2.3, FL + .46), (.55, 1.5, .92), W2, .03, seg=1)
        m.box((3.75, 2.3, FL + 1.55), (.26, 1.5, 1.20), W1, .02, seg=1)
        for z in (1.22, 1.78):
            m.box((3.60, 2.3, FL + z - .18), (.10, 1.44, .04), W3, 0)
            for k in range(4):
                m.lathe([(.01, 0), (.13, 0), (.15, .02), (.01, .022)], (WHITE, H('#9CC3E6', .3))[k % 2], (3.60, 1.78 + k * .35, FL + z), 14, rot=(0, -math.pi / 2, 0))
        for k in range(3):
            m.box((3.335, 1.82 + k * .48, FL + .46), (.02, .42, .74), W3, .01, seg=1)
            m.ell((3.31, 1.96 + k * .48, FL + .50), .024, GOLD, 7, 5)
        m.cap((tx, ty, 4.9), (tx, ty, FL + 2.45), .012, .012, BLACK, 5)
        m.lathe([(.36, 0), (.30, .12), (.10, .24), (.02, .25)], H('#C8503A', .5), (tx, ty, FL + 2.22), 20)
        e.ell((tx, ty, FL + 2.25), .10, H('#FFE3A0', .2), 10, 8)
        for y in (-1.3, .6, 2.5):  # beams
            m.box((0, y, 3.78), (7.9, .22, .22), W2, .03, seg=1)
        return m, e

    @asset('telescopi', .3, .4, angle=50)
    def telescopi():
        """White tube on a tripod, like the one of the eclipse. Points up to -Y."""
        m = M()
        D = Vector((0, -math.cos(.62), math.sin(.62)))
        o = Vector((0, 0, 1.22))
        m.cap(o - D * .48, o + D * .62, .066, .070, WHITE, 18)
        m.cap(o + D * .56, o + D * .84, .088, .090, BLACK, 18)
        for k in (.60, .74):
            m.cap(o + D * k, o + D * (k + .015), .093, .093, WHITE, 18)
        m.cap(o - D * .62, o - D * .48, .028, .046, BLACK, 12)
        up = Vector((0, math.sin(.62), math.cos(.62)))
        m.cap(o - D * .62, o - D * .62 + up * .10, .024, .024, BLACK, 10)
        m.cap(o - D * .40 + up * .11, o - D * .14 + up * .11, .020, .024, BLACK, 10)
        m.ell(o - Vector((0, 0, .09)), (.06, .07, .07), BLACK, 10, 8)
        for k in range(3):
            a = TAU * k / 3 + math.pi / 2
            f = Vector((math.cos(a), math.sin(a), 0))
            m.cap(o + f * .05 - Vector((0, 0, .12)), f * .46 + Vector((0, 0, .02)), .024, .020, H('#D9D6CC', .4), 7)
            m.cap(f * .20 + Vector((0, 0, .66)), Vector((0, 0, .58)), .012, .012, BLACK, 5)
            m.ell(f * .46 + Vector((0, 0, .02)), .028, BLACK, 7, 5)
        return m

    @asset('pintor', .3, .4, angle=50)
    def pintor():
        """Easel with a white canvas, and paints on a stool."""
        m = M()
        for s in (1, -1):
            m.cap((s * .42, -.10, 0), (s * .10, .06, 1.85), .028, .024, W1, 6)
        m.cap((0, .62, 0), (0, .08, 1.70), .026, .022, W1, 6)
        m.box((0, -.06, .74), (1.02, .12, .05), W3, .015, seg=1)
        m.box((0, -.02, 1.24), (1.12, .05, .92), W3, .01, rot=(-.10, 0, 0), seg=1)
        m.box((0, -.05, 1.24), (1.04, .03, .84), WHITE, .005, rot=(-.10, 0, 0), seg=1)
        disc(m, (.95, -.1, .46), .24, .05, W3, 16)
        for k in range(3):
            a = TAU * k / 3
            m.cap((.95 + math.cos(a) * .12, -.1 + math.sin(a) * .12, .46), (.95 + math.cos(a) * .22, -.1 + math.sin(a) * .22, 0), .022, .020, W1, 5)
        for k in range(6):
            a = TAU * k / 6
            disc(m, (.95 + math.cos(a) * .14, -.1 + math.sin(a) * .14, .51), .045, .08, JOIA[k], 9)
        return m

    @asset('pou', .4, .5, angle=45)
    def pou():
        m = M()
        m.lathe([(.78, 0), (.82, .78), (.90, .80), (.90, .92), (.66, .92), (.62, .30), (.02, .30)], lambda q: stone(q, 1.5) if math.hypot(q.x, q.y) > .6 else H('#3C9FC4', .1), seg=26)
        for s in (1, -1):
            m.box((s * .76, 0, 1.45), (.11, .11, 1.2), W2, .02, seg=1)
            m.box((0, s * .36, 2.22), (1.95, .86, .07), TILE, .02, rot=(-s * .55, 0, 0), seg=1)
        m.cap((-.78, 0, 1.78), (.78, 0, 1.78), .05, .05, W1, 8)
        m.cap((0, 0, 1.78), (0, 0, 1.12), .012, .012, W3, 5)
        m.lathe([(.11, .80), (.15, 1.08), (.13, 1.08), (.10, .84), (.02, .84)], W3, seg=14)
        return m

    @asset('galliner', .4, .5, angle=45)
    def galliner():
        m = M()
        m.box((0, 0, .85), (1.7, 1.1, .95), lambda q: (RED if int((q.x + 9) * 5) % 2 else H('#C22E2A', .5)), .02)
        for s in (1, -1):
            m.box((0, s * .34, 1.55), (1.95, .86, .07), W1, .02, rot=(-s * .60, 0, 0), seg=1)
            for t in (1, -1):
                m.box((s * .76, t * .46, .20), (.10, .10, .42), W2, .01, seg=1)
        m.poly([(-.55, 1.32), (.55, 1.32), (0, 1.72)], 1.66, WHITE, rot=(0, 0, math.pi / 2))
        m.poly([(-.20, 0), (.20, 0), (.20, .30), (.1, .44), (-.1, .44), (-.20, .30)], .06, BLACK, (-.35, -.55, .46))
        m.box((-.35, -.98, .22), (.34, 1.0, .05), W3, .01, rot=(.46, 0, 0), seg=1)
        m.poly([(.10 * x, .10 * y) for x, y in ((-1, 0), (-.5, .8), (0, .4), (.5, .8), (1, 0), (0, -1))], .03, WHITE, (.42, -.56, .95))
        return m

    @asset('gallina', .15, .2, angle=70)
    def gallina():
        m, b = M(), M()
        C = H('#D9793A', .75)
        b.ell((0, .04, .24), (.13, .19, .14), C, 16, 12)
        b.tube([(0, -.06, .28), (0, -.14, .40), (0, -.16, .47)], [.085, .06, .058], C, 12, 10)
        b.tube([(0, .16, .28), (0, .26, .40), (0, .27, .46)], [.08, .06, .02], H('#8E4520', .75), 10, 8)
        m.join(fuse(b, .022, 700, 3))
        for s in (1, -1):
            m.ell((s * .12, .06, .25), (.035, .11, .08), H('#B85F2A', .75), 10, 7, rot=(.25, 0, 0))
            m.cap((s * .05, .03, .12), (s * .055, .02, 0), .012, .012, GOLD, 5)
            m.ell((s * .055, -.01, .008), (.025, .045, .01), GOLD, 7, 4)
            m.ell((s * .046, -.195, .485), .012, BLACK, 7, 5)
        m.lathe([(.028, 0), (.004, .07)], GOLD, (0, -.205, .465), 7, rot=(math.pi / 2, 0, 0))
        for k in range(3):
            m.ell((0, -.19 + k * .035, .535 - .005 * k), (.012, .024, .032), RED, 7, 5)
        m.ell((0, -.205, .425), (.012, .014, .028), RED, 7, 5)
        return m

    def fulla(m, p, a, L, w, c, up=.5):
        d = Vector((math.cos(a), math.sin(a), 0))
        m.tube([p, p + d * L * .5 + Vector((0, 0, L * up)), p + d * L + Vector((0, 0, L * up * .6))], [w * .3, w, w * .1], c, 6, 6, flat=.22)

    @asset('brot', .1, .2, angle=60)
    def brot():
        m = M()
        for k in range(4):
            fulla(m, Vector((0, 0, .0)), TAU * k / 4 + .4, .20, .05, H(('#7CC24A', '#9BD862')[k % 2], .7), .9)
        return m

    @asset('tomaquera', .3, .35, angle=60)
    def tomaquera():
        m = M()
        for s in (1, -1):
            m.cap((s * .16, 0, 0), (0, 0, 1.15), .012, .012, W3, 5)
        m.tube([(0, 0, 0), (.04, 0, .5), (0, 0, 1.0)], [.022, .018, .01], H('#5B9440', .8), 6, 8)
        for k in range(13):
            fulla(m, Vector((0, 0, .18 + k * .065)), k * 2.4, .27 - k * .008, .075, mix(H('#4F8F3A', .8), H('#7DB852', .8), (k % 3) / 2), .15)
        for k in range(6):
            a = k * 2.4 + .8
            m.ell((math.cos(a) * .17, math.sin(a) * .17, .30 + k * .11), .062, RED, 10, 8)
        return m

    @asset('carbassera', .3, .35, angle=60)
    def carbassera():
        m = M()
        m.ell((0, -.04, .20), (.27, .27, .20), lambda q: mix(H('#E8741E', .5), H('#FF9F3A', .5), .5 + .5 * math.cos(8 * math.atan2(q.x, q.y + .04))), 32, 12, deform=lambda v: Vector((v.x, v.y, v.z)) * (1 + .05 * math.cos(8 * math.atan2(v.x, v.y)) * (1 - abs(v.z))))
        m.tube([(0, -.04, .37), (.02, -.03, .46), (.08, -.02, .50)], [.03, .022, .026], H('#5B7F35', .7), 7, 6)
        for k in range(6):
            fulla(m, Vector((0, .05, .05)), .3 + k * 1.05, .42, .15, mix(H('#4F8F3A', .8), H('#7DB852', .8), (k % 2)), .28)
        return m

    @asset('pastanaga', .1, .2, angle=60)
    def pastanaga():
        m = M()
        m.lathe([(.004, -.16), (.03, -.08), (.055, .02), (.05, .06), (.015, .07)], H('#FF8A2A', .5), seg=12)
        for k in range(7):
            fulla(m, Vector((0, 0, .05)), TAU * k / 7, .17, .022, H(('#5FA03E', '#82C455')[k % 2], .8), 1.5)
        return m

    # ================================================================= GIRONA
    @asset('onyar', .8, .5, ground=False, angle=45, rays=14)
    def onyar():
        """Four houses over the river, fronts on both sides. They stand on the street (z 0); the wall goes down to the water."""
        m, e = M(), M()
        rnd = random.Random(12)
        mur(m, (-9.4, -.05), (9.4, -.05), -4.4, 0, 5.1, lambda q: stone(q, .9), .8)
        P = ('#E8A04C', '#D9664F', '#F0D9A0', '#C98BA4')
        S = ('#3E7A5E', '#4C6A94', '#7A4A34', '#E9E3D2')
        hs = (8.4, 9.9, 7.6, 9.2)
        for k in range(4):
            x, h, w = -7.05 + k * 4.7, hs[k], 4.7
            wall = H(P[k], .85)
            dark = mix(wall, H('#8E6B55', .9), .35)
            # patches of old plaster
            mur(m, (x - w / 2, 0), (x + w / 2, 0), 0, h, 5.0, lambda q, a=wall, b=dark, k=k: mix(a, b, smooth(-.1, .5, noise.noise(q * .55 + Vector((k * 9, 0, 0))))), 1.1)
            # eaves and tiles
            for s in (1, -1):
                m.box((x, s * 1.35, h + .32), (w + .12, 2.95, .14), TILE3, 0, rot=(-s * .24, 0, 0))
                for i in range(9):
                    xx = x - w / 2 + .26 + i * .52
                    m.tube([(xx, 0, h + .74), (xx, s * 2.78, h + .06)], [.12, .125], mix(TILE, TILE2, rnd.random()), 6, 2, straight=True)
            sh = H(S[k], .75)
            n = int((h - 1.0) / 2.35)
            for s in (1, -1):
                f = -s * 2.5
                for j in range(n + 1):
                    z = 1.25 + j * 2.3
                    if z > h - .8:
                        break
                    for c in (-1.35, 0, 1.35):
                        if s == -1 and j == 0:
                            continue
                        if s == 1 and c == 0 and (j + k) % 2 == 0:  # little gallery hanging over the water
                            m.box((x, f - .42, z - .68), (1.5, .84, .12), W2, 0)
                            m.box((x, f - .42, z + .95), (1.5, .84, .10), TILE, 0)
                            for u in (-.72, 0, .72):
                                m.box((x + u, f - .80, z + .13), (.07, .07, 1.6), sh, 0)
                            m.box((x, f - .80, z - .28), (1.5, .05, .66), sh, 0)
                            e.box((x, f - .04, z + .15), (1.1, .06, 1.4), GLOW, 0)
                            continue
                        finestra(m, e, x + c, f, z, .62, 1.10, s, sh, rnd.random() < .6)
                        if s == 1 and (j + k + int(c)) % 3 == 0:  # washing
                            m.box((x + c, f - .36, z - .72), (1.0, .02, .02), WHITE, 0)
                            for u, cc in ((-.3, PINK), (.02, WHITE), (.3, BLUE)):
                                m.box((x + c + u, f - .36, z - .92), (.24, .03, .36), cc, 0)
                if s == -1:  # doors to the street
                    m.box((x - 1.2, f + .03, 1.15), (1.2, .12, 2.3), W2, 0)
                    m.box((x - 1.2, f + .06, 2.42), (1.5, .16, .22), stone, 0)
                    m.box((x + .8, f + .03, 1.25), (1.7, .10, 1.9), H('#33404C', .25), 0)
                    for i in range(6):
                        m.box((x + .8 - .8 + i * .32, f + .42, 2.45), (.32, .90, .06), (sh, WHITE)[i % 2], 0, rot=(-.35, 0, 0))
        return m, e

    @asset('pont_ferro', .5, .5, ground=False, angle=40, rays=16)
    def pont_ferro():
        """Red iron bridge of crossed bars, 18 m. Its floor is z 0."""
        m = M()
        R0 = H('#C9302C', .45)
        L = 9.0
        for i in range(36):
            m.box((-L + .25 + i * .5, 0, -.05), (.47, 2.7, .10), (W1, W3, W2)[(i * 7) % 3], 0)
        for s in (1, -1):
            y = s * 1.45
            for z, h in ((-.22, .30), (1.52, .16)):
                m.box((0, y, z), (2 * L, .16, h), R0, .02, seg=1)
            for i in range(13):
                m.box((-L + i * 1.5, y, .66), (.13, .15, 1.72), R0, 0)
            for i in range(24):
                x = -L + .75 * i
                for d in (1, -1):
                    m.box((x + .375 + d * 0, y + d * .03, .68), (.07, .03, 1.80), R0, 0, rot=(0, d * .42, 0))
            for x in (-L, L):
                m.box((x, y, .55), (.42, .42, 2.2), stone, .04, seg=1)
                m.ell((x, y, 1.80), .20, STEEL, 10, 8)
        for x in (-4.5, 0, 4.5):
            m.box((x, 0, -.30), (.16, 2.9, .22), R0, 0)
        return m

    @asset('catedral', 1.0, .5, angle=40, rays=14)
    def catedral():
        """Front of the cathedral with its bell tower. Floor at z 0, 12 x 9 m."""
        m, e = M(), M()
        ST, SD = H('#E9D5AE', .9), H('#CDB184', .9)
        st = lambda q: mix(ST, SD, smooth(-.1, .55, noise.noise(q * .7)))
        mur(m, (-5.5, 1.0), (5.5, 1.0), 0, 12.8, 7.6, st, 1.1)
        for j in range(3):
            z = [0.0, 4.6, 9.0][j]
            h = [4.4, 4.2, 3.6][j]
            m.box((0, -2.95, z + h + .10), (11.6, .9, .28), ST, .05, seg=1)
            for s in (1, -1):
                for x in (4.9, 2.55):
                    m.box((s * x, -3.05, z + .25), (.72, .62, .5), SD, .04, seg=1)
                    m.cap((s * x, -3.05, z + .5), (s * x, -3.05, z + h - .25), .26, .22, ST, 12)
                    m.box((s * x, -3.05, z + h - .14), (.66, .58, .26), SD, .04, seg=1)
                # niches with saints
                m.poly([(-.55, 0), (.55, 0), (.55, 1.5), (.38, 1.9), (0, 2.05), (-.38, 1.9), (-.55, 1.5)], .12, SD, (s * 3.72, -2.84, z + .95))
                m.lathe([(.24, 0), (.26, .2), (.17, .8), (.20, 1.05), (.08, 1.15)], ST, (s * 3.72, -3.0, z + .95), 9)
                m.ell((s * 3.72, -3.0, z + 2.25), .13, ST, 8, 7)
        # the door and the rose
        m.poly([(-1.5, 0), (1.5, 0), (1.5, 2.5), (1.1, 3.25), (0, 3.6), (-1.1, 3.25), (-1.5, 2.5)], .30, SD, (0, -2.92, 0))
        m.poly([(-1.15, 0), (1.15, 0), (1.15, 2.35), (.85, 2.95), (0, 3.2), (-.85, 2.95), (-1.15, 2.35)], .36, W2, (0, -2.94, 0))
        for s in (1, -1):
            for z in (.7, 1.4, 2.1):
                m.box((s * .55, -3.14, z), (.8, .03, .48), W1, .01, seg=1)
        m.torus((0, -2.90, 10.4), 1.32, .20, ST, 32, 8, rot=(math.pi / 2, 0, 0))
        for k in range(12):
            a = TAU * k / 12
            e.ell((math.cos(a) * .82, -2.84, 10.4 + math.sin(a) * .82), (.20, .05, .20), JOIA[k % 8], 8, 5)
        e.ell((0, -2.84, 10.4), (.36, .06, .36), GOLD, 12, 6)
        m.poly([(-1.1, 0), (1.1, 0), (1.1, 2.4), (0, 3.0), (-1.1, 2.4)], .22, SD, (0, -2.90, 5.2))
        m.lathe([(.36, 0), (.38, .3), (.24, 1.2), (.28, 1.55), (.10, 1.7)], ST, (0, -3.1, 5.35), 10)
        m.ell((0, -3.1, 7.2), .19, ST, 9, 7)
        # curved top
        pts = [(-5.5, 0), (5.5, 0), (5.3, .5), (3.6, .8), (2.6, 1.7), (1.3, 2.3), (0, 2.5), (-1.3, 2.3), (-2.6, 1.7), (-3.6, .8), (-5.3, .5)]
        m.poly(pts, .8, ST, (0, -2.5, 12.8))
        for x, z in ((0, 15.3), (3.6, 13.6), (-3.6, 13.6)):
            m.lathe([(.22, 0), (.10, .25), (.26, .55), (.05, .95)], SD, (x, -2.5, z), 9)
        for s in (1, -1):
            m.box((s * 2.9, 1.3, 13.6), (6.2, 7.2, .20), TILE, 0, rot=(0, s * .30, 0))
        # bell tower
        tx, ty = -7.6, 1.2
        for j in range(4):
            h = (5.2, 5.0, 4.4, 3.0)[j]
            z = sum((5.2, 5.0, 4.4, 3.0)[:j])
            r = 2.35 - j * .16
            m.lathe([(r, z), (r, z + h - .2), (r + .22, z + h - .12), (r + .22, z + h + .08), (r * .9, z + h + .1)], st, (tx, ty, 0), 8)
            if j > 0:
                for k in range(8):
                    a = TAU * (k + .5) / 8
                    (e if j == 3 else m).box((tx + math.cos(a) * r * .925, ty + math.sin(a) * r * .925, z + h * .5), (.10, .72, h * .52), GLOW if j == 3 else H('#54483C', .8), 0, rot=(0, 0, a))
        m.ell((tx, ty, 17.6), (1.9, 1.9, 1.7), H('#8FAF9E', .5), 16, 9)
        m.cap((tx, ty, 19.1), (tx, ty, 20.4), .07, .03, GOLD, 6)
        m.ell((tx, ty, 20.5), (.26, .05, .30), GOLD, 8, 6)
        return m, e

    @asset('muralla', .5, .5, ground=False, angle=40, rays=14)
    def muralla():
        """Stretch of the old wall, 8 m along X. Its walk is z 0."""
        m = M()
        mur(m, (-4, 0), (4, 0), -5, 0, 2.3, stone, .7)
        m.box((0, 0, .02), (8, 1.9, .08), H('#D9C39A', .9), 0)
        for s in (1, -1):
            m.box((0, s * 1.06, .25), (8, .30, .5), stone, 0)
            for i in range(5):
                m.box((-3.2 + i * 1.6, s * 1.06, .78), (.85, .30, .62), stone, .04, seg=1)
        return m

    @asset('torre_muralla', .5, .5, ground=False, angle=40, rays=14)
    def torre_muralla():
        """Round tower at the end of the wall. Its floor is z 0."""
        m = M()
        m.lathe([(2.6, -6), (2.45, -3), (2.35, -.5), (2.6, -.35), (2.6, 0), (.02, 0)], lambda q: stone(q, .9), seg=28)
        for k in range(10):
            a = TAU * k / 10 + .31
            m.box((math.cos(a) * 2.42, math.sin(a) * 2.42, .42), (.34, .86, .84), stone, .05, rot=(0, 0, a), seg=1)
        return m

    @asset('lleona', .3, .45, angle=60)
    def lleona():
        """The lioness that climbs her column. Who kisses her comes back to Girona."""
        m, b = M(), M()
        S0 = H('#CBB48B', .85)
        sc = lambda q: mix(S0, H('#A78E66', .9), smooth(-.1, .5, noise.noise(q * 5)))
        m.lathe([(.62, 0), (.62, .18), (.50, .24), (.46, .34)], sc, seg=8)
        m.cap((0, 0, .3), (0, 0, 2.75), .27, .25, sc, 18)
        m.lathe([(.27, 2.7), (.40, 2.86), (.44, 3.0), (.44, 3.10), (.02, 3.10)], sc, seg=18)
        b.tube([(0, -.30, .92), (0, -.38, 1.22), (0, -.36, 1.58), (0, -.34, 1.86)], [.15, .19, .18, .13], sc, 14, 14)
        b.ell((0, -.40, 2.06), (.16, .19, .16), sc, 16, 12)
        b.ell((0, -.56, 2.02), (.085, .10, .075), sc, 12, 9)
        for s in (1, -1):
            b.ell((s * .13, -.33, 2.20), (.05, .035, .06), sc, 9, 7)
            b.tube([(s * .13, -.42, 1.72), (s * .30, -.28, 1.86), (s * .30, -.06, 1.94)], [.075, .065, .055], sc, 9, 9)
            b.tube([(s * .12, -.36, 1.0), (s * .32, -.38, 1.02), (s * .30, -.14, .86)], [.11, .09, .06], sc, 9, 9)
        b.tube([(0, -.30, .92), (.10, -.42, .70), (.02, -.40, .50), (-.10, -.34, .58)], [.05, .04, .035, .04], sc, 8, 14)
        m.join(fuse(b, .030, 2200, 2, paint=lambda p, n: sc(p)))
        for s in (1, -1):
            m.ell((s * .065, -.565, 2.10), .018, H('#6B5A40', .8), 7, 5)
        m.ell((0, -.655, 2.045), (.030, .016, .020), H('#8A7350', .5), 7, 5)
        return m

    @asset('piano_cua', .4, .5, angle=45)
    def piano_cua():
        """Concert grand, keys to -Y, lid open. Player sits at (0, -1.35)."""
        m = M()
        K, K2 = H('#17161B', .12), H('#2A282F', .12)
        out = [(-.98, 0), (.98, 0), (.98, .55), (.94, 1.05), (.72, 1.45), (.45, 1.75), (.30, 2.15), (.05, 2.55), (-.35, 2.70), (-.75, 2.60), (-.98, 2.25)]
        # poly() works in XZ: laid flat
        flat = lambda z: Matrix((( 1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, z), (0, 0, 0, 1)))
        m.join(M().poly(out, .34, K, bevel=.03), flat(.92))
        m.join(M().poly([(x * .93, .30 + y * .86) for x, y in out], .02, H('#C9922E', .3)), flat(1.10))
        for k in range(18):  # strings
            x = -.80 + k * .092
            m.box((x, 1.15 - .018 * k, 1.118), (.008, 2.0 - .07 * k, .006), STEEL, 0)
        # lid, hinged on her left side
        lid = M().poly([(x + .98, y) for x, y in out], .035, K, bevel=.01)
        m.join(lid, Matrix.Translation((-.98, 0, 1.12)) @ Matrix.Rotation(-.72, 4, 'Y') @ flat(0))
        m.cap((.62, 1.30, 1.08), (.24, 1.20, 2.10), .018, .018, K2, 6)
        # keyboard
        m.box((0, -.16, .84), (1.96, .36, .10), K, .02, seg=1)
        for s in (1, -1):
            m.box((s * .93, -.16, .97), (.12, .36, .18), K, .03, seg=1)
        for k in range(28):
            m.box((-.834 + k * .0618, -.17, .915), (.058, .28, .04), H('#FFFDF6', .2), .006, seg=1)
        for k in range(27):
            if k % 7 not in (2, 6):
                m.box((-.803 + k * .0618, -.10, .945), (.032, .16, .035), BLACK, .005, seg=1)
        m.box((0, .06, 1.22), (1.15, .03, .30), K2, .01, rot=(-.30, 0, 0), seg=1)
        m.box((-.02, .03, 1.24), (.62, .02, .26), WHITE, .004, rot=(-.30, 0, 0), seg=1)
        for x, y in ((-.78, .30), (.78, .30), (-.30, 2.2)):
            m.cap((x, y, .78), (x, y, .10), .085, .05, K, 10)
            m.ell((x, y, .05), .055, GOLD, 9, 7)
        m.box((0, .35, .30), (.34, .10, .10), K, .02, seg=1)
        for x in (-.10, 0, .10):
            m.cap((x, .30, .26), (x, .10, .20), .016, .022, GOLD, 6)
        for s in (1, -1):
            m.cap((s * .10, .36, .32), (s * .10, .55, .80), .018, .018, K, 6)
        # stool
        m.box((0, -1.35, .50), (.86, .40, .12), H('#8E1F2E', .6), .05)
        for a in (1, -1):
            for b in (1, -1):
                m.cap((a * .34, -1.35 + b * .13, .46), (a * .36, -1.35 + b * .15, 0), .030, .022, K, 6)
        return m

    @asset('ritmes', .4, .5, angle=45)
    def ritmes():
        """Table with a drum, tambourine, xylophone and coloured buttons."""
        m, e = M(), M()
        m.box((0, 0, .82), (2.5, 1.1, .10), W3, .04, seg=1)
        for a in (1, -1):
            for b in (1, -1):
                m.cap((a * 1.08, b * .40, .80), (a * 1.14, b * .44, 0), .05, .04, W1, 8)
        for r in range(4):
            for c in range(8):
                (e if (r * 3 + c * 5) % 7 < 2 else m).box((-.35 + c * .17, -.33 + r * .17, .89), (.13, .13, .06), H(('#FF5A5F', '#FFC93C', '#4FD08A', '#5AA9FF')[r], .35), .02, seg=1)
        disc(m, (-.86, .05, .87), .26, .33, RED, 20)
        disc(m, (-.86, .05, 1.17), .275, .05, WHITE, 20)
        for s in (1, -1):
            m.cap((-.86 + s * .10, -.20, 1.245), (-.86 + s * .02, .22, 1.26), .016, .016, W3, 6)
        for k in range(8):  # xylophone at the back
            m.box((-.20 + k * .15, .42, .93), (.12, .34 - .018 * k, .04), JOIA[k], .01, seg=1)
        return m, e

    @asset('testos', .25, .35, angle=60)
    def testos():
        """Three pots full of flowers."""
        m = M()
        rnd = random.Random(8)
        for x, y, r, c in ((0, 0, .26, 0), (.48, -.12, .20, 1), (-.44, -.08, .22, 2)):
            m.lathe([(r * .66, 0), (r, r * 1.35), (r * 1.1, r * 1.38), (r * 1.1, r * 1.6), (r * .9, r * 1.6), (.01, r * 1.45)], TILE2, (x, y, 0), 14)
            for k in range(6):
                fulla(m, Vector((x, y, r * 1.4)), k * 1.05, r * 1.35, r * .28, mix(H('#4F8F3A', .8), H('#7DB852', .8), (k % 2)), .7)
            for k in range(7):
                a = k * 2.4
                d = r * (.15 + .12 * k)
                m.ell((x + math.cos(a) * d, y + math.sin(a) * d, r * (2.75 - .09 * k)), (r * .28, r * .28, r * .20), mix((PINK, H('#FFD23D', .5), H('#B58BF0', .5))[c], WHITE, rnd.random() * .35), 6, 5)
        return m

    # ================================================================= FONS DEL MAR
    SAND = H('#E9D7A8', .9)

    def shell(top):
        m = M()
        C0, C1 = H('#8E6FD0', .35), H('#E7B6E8', .35)
        n, k = 28, 6
        vs, fs = [], []
        s = 1 if top else -1
        for j in range(k + 1):
            v = j / k
            for i in range(n + 1):
                a = math.pi * i / n
                r = v * (1 + .07 * math.cos(a * 9) * v) * .62
                z = s * (math.sin(v * math.pi * .5 + .0) * 0 + (1 - v * v) * .24 + .05 * abs(math.cos(a * 4.5)) * v)
                vs.append((math.cos(a) * r, .28 - math.sin(a) * r * 1.0 - .0, z))
        o = len(vs)
        vs += [(x, y, z - s * .03) for x, y, z in vs]
        for j in range(k):
            for i in range(n):
                a = j * (n + 1) + i
                q = [a, a + 1, a + n + 2, a + n + 1]
                fs += [q, [o + p for p in q[::-1]]]
        for i in range(n):
            a = k * (n + 1) + i
            fs.append([a, a + 1, o + a + 1, o + a])
        m.add(vs, fs, lambda q: mix(C0, C1, smooth(.1, .6, math.hypot(q.x, q.y - .28)) * .7 + .3 * abs(math.cos(4.5 * math.atan2(.28 - q.y, q.x)))))
        return m

    @asset('cloissa', .2, .3, ground=False, angle=70)
    def cloissa():
        m = shell(False)
        m.ell((0, .02, -.06), (.40, .30, .07), H('#F7A7B8', .4), 16, 7)
        m.v = [v + Vector((0, 0, .26)) for v in m.v]
        return m

    @asset('cloissa_t', .2, .3, ground=False, angle=70)
    def cloissa_t():
        """Lid: the hinge is the origin, at the back."""
        m = shell(True)
        m.v = [v - Vector((0, .28, 0)) for v in m.v]
        return m

    @asset('pop', .2, .3, angle=70)
    def pop():
        m, b = M(), M()
        C, D = H('#E2653F', .5), H('#F5A07A', .5)
        b.ell((0, .10, .56), (.25, .28, .30), C, 20, 14)
        b.ell((0, -.04, .30), (.20, .20, .16), C, 16, 10)
        for k in range(8):
            a = TAU * (k + .5) / 8
            d = Vector((math.sin(a), -math.cos(a), 0))
            t = Vector((d.y, -d.x, 0)) * (1 if k % 2 else -1)
            b.tube([d * .08 + Vector((0, 0, .26)), d * .28 + Vector((0, 0, .11)), d * .52 + t * .06 + Vector((0, 0, .05)), d * .66 + t * .20 + Vector((0, 0, .08)), d * .60 + t * .30 + Vector((0, 0, .15))], [.085, .075, .055, .035, .016], C, 9, 14)
        m.join(fuse(b, .030, 3000, 3, paint=lambda p, n: mix(C, D, smooth(.2, .7, -n.z) + .5 * smooth(.25, .5, noise.noise(p * 7)))))
        eyes(m, (0, -.215, .50), .095, .062)
        m.tube([(-.05, -.235, .375), (0, -.250, .355), (.05, -.235, .375)], [.008, .010, .008], H('#7A2A1A', .5), 5, 8)
        return m

    @asset('cavall_mar', .15, .2, ground=False, angle=70)
    def cavall_mar():
        m, b = M(), M()
        C, D = H('#FFC02E', .45), H('#FF8A3A', .45)
        b.tube([(0, .02, .78), (0, .10, .62), (0, .02, .42), (0, -.04, .24), (0, .04, .08), (0, .14, .10), (0, .12, .18)], [.075, .10, .125, .085, .05, .035, .02], C, 14, 30)
        b.ell((0, -.02, .86), (.085, .11, .085), C, 14, 10)
        b.tube([(0, -.08, .84), (0, -.22, .80)], [.045, .032], C, 10, 6)
        m.join(fuse(b, .016, 1500, 2, paint=lambda p, n: mix(C, D, .5 + .5 * math.sin(p.z * 60))))
        for k in range(5):
            m.ell((0, .06 + .035 * k, .95 - .030 * k), (.014, .022, .045), D, 7, 5)
        m.ell((0, .16, .46), (.014, .10, .09), H('#FFE38A', .5), 9, 6)
        eyes(m, (0, -.075, .885), .062, .026)
        return m

    @asset('estrella_mar', .1, .2, angle=70)
    def estrella_mar():
        m = M()
        pts = [((.34 if i % 2 == 0 else .145) * math.sin(math.pi * i / 5), (.34 if i % 2 == 0 else .145) * math.cos(math.pi * i / 5)) for i in range(10)]
        q = M().poly(pts, .07, H('#FF6A4D', .6), bevel=.03, puff=.05)
        m.join(q, Matrix((( 1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, .05), (0, 0, 0, 1))))
        for k in range(5):
            a = TAU * k / 5
            for r in (.08, .16, .23):
                m.ell((math.sin(a) * r, math.cos(a) * r, .125 - r * .18), .016, H('#FFD9A0', .6), 6, 4)
        return m

    @asset('manta', .2, .2, ground=False, angle=70)
    def manta():
        """Ray with a friendly face below; flat on z 0, 2.4 m across."""
        m = M()
        C, D = H('#3E5C86', .45), H('#EAF1F6', .5)
        n, k = 30, 7
        vs, fs = [], []
        for s in (1, -1):
            for j in range(k + 1):
                v = j / k
                for i in range(n):
                    a = TAU * i / n
                    x = math.sin(a)
                    y = -math.cos(a)
                    w = 1.2 * abs(x) ** 1.25 * (1 if x > 0 else -1)
                    yy = y * .62 * (1 - .42 * abs(x)) + .22 * abs(x) ** 2
                    vs.append((w * v, yy * v, s * .13 * (1 - v * v) ** .8 + .10 * (w * v) ** 2))
        L = (k + 1) * n
        for t in (0, 1):
            for j in range(k):
                for i in range(n):
                    a, b = j * n + i, j * n + (i + 1) % n
                    q = [t * L + p for p in (a, b, b + n, a + n)]
                    fs.append(q if t else q[::-1])
        m.add(vs, fs, lambda q: D if q.z < .10 * q.x * q.x - .004 else mix(C, H('#6F93BE', .45), .5 + noise.noise(q * 4)))
        m.tube([(0, .5, .02), (0, .95, .05), (.06, 1.5, .02)], [.05, .025, .008], C, 7, 12)
        for s in (1, -1):
            m.tube([(s * .20, -.55, 0), (s * .24, -.74, -.02), (s * .17, -.82, -.03)], [.05, .04, .015], C, 7, 7)
            m.ell((s * .26, -.50, .07), (.05, .05, .05), WHITE, 9, 7)
            m.ell((s * .285, -.525, .08), .030, BLACK, 7, 5)
        return m

    @asset('peix', .08, .1, ground=False, angle=70)
    def peix():
        """Small fish, white with grey: each one gets its colour in the game. Swims to -Y."""
        m = M()
        m.ell((0, 0, 0), (.055, .17, .10), lambda q: mix(H('#FFFFFF', .35), H('#C8C8C8', .35), smooth(.0, .07, q.z)), 12, 9)
        m.poly([(-.10, .07), (.02, .0), (-.10, -.07), (-.07, 0)], .014, H('#D8D8D8', .4), (0, .24, 0), rot=(0, 0, -math.pi / 2), puff=.002)
        m.poly([(-.09, 0), (.07, 0), (-.05, .07)], .012, H('#D8D8D8', .4), (0, .0, .085), rot=(0, 0, math.pi / 2))
        for s in (1, -1):
            m.ell((s * .042, -.10, .018), (.014, .024, .024), WHITE, 8, 6)
            m.ell((s * .052, -.105, .018), (.008, .014, .015), BLACK, 7, 5)
        return m

    @asset('morena', .15, .2, ground=False, angle=70)
    def morena():
        """Moray that looks out of its hole; comes along -Y."""
        m = M()
        C = lambda q, u=0, w=0: mix(H('#6A4A2C', .5), H('#F2C14E', .5), smooth(.05, .25, noise.noise(q * 9)))
        m.tube([(0, 1.0, -.1), (0, .55, .02), (.05, .2, .10), (0, -.12, .12), (0, -.34, .12)], [.10, .115, .11, .10, .055], C, 14, 24)
        m.tube([(0, .9, .02), (.03, .3, .22), (0, 0, .24)], [.02, .05, .01], H('#F2C14E', .5), 6, 14, flat=.3)
        eyes(m, (0, -.24, .185), .052, .026)
        return m

    @asset('corall', .2, .3, angle=70)
    def corall():
        m = M()
        rnd = random.Random(4)
        C0, C1 = H('#E23B4E', .6), H('#FF8FA0', .6)

        def branca(p, d, L, r, n):
            q = p + d * L
            m.tube([p, (p + q) / 2 + Vector((rnd.uniform(-.04, .04), rnd.uniform(-.04, .04), 0)), q], [r, r * .85, r * .7], lambda v, u, w: mix(C0, C1, smooth(.2, 1.3, v.z)), 7, 5)
            if n:
                for s in (1, -1):
                    branca(q, (d + Vector((s * .55 + rnd.uniform(-.2, .2), rnd.uniform(-.45, .45), .15))).normalized(), L * .74, r * .7, n - 1)
        for a in (0, 2.1, 4.2):
            branca(Vector((math.cos(a) * .12, math.sin(a) * .12, 0)), Vector((math.cos(a) * .35, math.sin(a) * .35, 1)).normalized(), .36, .065, 3)
        return m

    @asset('corall2', .25, .35, angle=70)
    def corall2():
        """Rock with a brain coral, sponges and anemones."""
        m = M()
        m.ell((0, 0, .20), (.95, .75, .48), lambda q: mix(H('#7D8796', .9), H('#A9A38F', .9), .5 + noise.noise(q * 3)), 18, 12, deform=lambda v: v * (1 + .22 * noise.noise(v * 1.7 + Vector((3, 1, 0)))))
        m.ell((-.35, -.10, .62), (.34, .34, .28), lambda q: mix(H('#F2A33A', .7), H('#FFD98A', .7), .5 + .5 * math.sin(q.x * 40 + 5 * math.sin(q.y * 22))), 26, 14)
        for x, y, h, c in ((.30, .05, .62, '#B06FE0'), (.50, -.12, .46, '#C98CF0'), (.20, -.25, .40, '#9A58CF')):
            m.lathe([(.07, 0), (.11, h * .6), (.13, h), (.09, h), (.06, h * .7), (.01, h * .6)], H(c, .7), (x, y, .45), 11)
        for k in range(12):
            a = TAU * k / 12
            d = Vector((math.cos(a), math.sin(a), 0))
            b = Vector((.05, .40, .55))
            m.tube([b + d * .05, b + d * .12 + Vector((0, 0, .13)), b + d * .16 + Vector((0, 0, .24))], [.03, .024, .028], lambda q, u, w: mix(H('#4FC7B0', .5), PINK, smooth(.5, 1, u)), 6, 6)
        return m

    @asset('posidonia', .2, .3, angle=70)
    def posidonia():
        m = M()
        rnd = random.Random(6)
        for k in range(20):
            a, r = k * 2.4, .05 + .022 * k
            p = Vector((math.cos(a) * r, math.sin(a) * r, 0))
            h = .7 + rnd.random() * .6
            d = Vector((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 0))
            m.tube([p, p + d * .4 + Vector((0, 0, h * .5)), p + d + Vector((0, 0, h))], [.032, .036, .010], lambda q, u, w: mix(H('#1F6B3A', .7), H('#79C25A', .7), u), 4, 5, flat=.25)
        return m

    @asset('vaixell', .8, .5, ground=False, angle=45, rays=14)
    def vaixell():
        """Old ship asleep on the sand: 9 m along Y, with a hole to swim through in its middle."""
        m, e = M(), M()
        wood = lambda q: mix(mix(W2, H('#5A4A3A', .9), .5 + noise.noise(q * 2.2)), H('#6FA87E', .8), smooth(.15, .5, noise.noise(q * 1.1 + Vector((7, 0, 0)))))
        ribs = []
        for i in range(13):
            y = -4.5 + i * .75
            u = (y + .4) / 4.6
            w = 1.55 * max(.10, 1 - abs(u) ** 2.6)
            ribs.append((y, w, .25 * u * u * 2.2))
        for s in (1, -1):
            for j in range(6):
                for i in range(12):
                    (y0, w0, k0), (y1, w1, k1) = ribs[i], ribs[i + 1]
                    if s == 1 and 4 <= i <= 6 and 1 <= j <= 4:
                        continue  # the hole
                    if s == -1 and 5 <= i <= 7 and 2 <= j <= 4:
                        continue
                    a0, a1 = j / 6 * 1.5, (j + 1) / 6 * 1.5
                    f = lambda w, a, k: (s * w * math.sin(a) ** .8, 1.75 * (1 - math.cos(a)) + k)
                    p = [(*f(w0, a0, k0), y0), (*f(w0, a1, k0), y0), (*f(w1, a1, k1), y1), (*f(w1, a0, k1), y1)]
                    vs = [(x, y, z) for x, z, y in p]
                    vs2 = [(x * .94, y, z + .05) for x, y, z in vs]
                    m.add(vs + vs2, [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], wood)
            m.tube([(s * w * 1.02, y, 1.68 + k) for y, w, k in ribs], [.07, .07], W2, 6, 24)
        m.box((0, 2.9, 1.72), (2.0, 2.6, .10), wood, .02, seg=1)
        m.box((0, 3.3, 2.35), (1.9, 1.7, 1.2), wood, .04, seg=1)
        for x in (-.5, .5):
            e.box((x, 2.44, 2.4), (.34, .04, .34), H('#FFD873', .3), .01, seg=1)
        m.cap((0, -.6, .3), (.35, -.9, 4.4), .14, .09, W2, 9)
        m.cap((-1.1, -.85, 3.5), (1.55, -.75, 3.1), .06, .05, W2, 7)
        m.tube([(0, -4.4, 1.9), (0, -5.5, 2.5)], [.10, .05], W2, 8, 4)
        return m, e

    @asset('amfora', .2, .3, angle=60)
    def amfora():
        m = M()
        C = lambda q: mix(H('#C9764A', .8), H('#9FB08A', .9), smooth(.1, .45, noise.noise(q * 4)))
        m.lathe([(.03, 0), (.10, .08), (.24, .42), (.22, .62), (.08, .76), (.075, .90), (.12, .94), (.10, .97), (.05, .95)], C, seg=18)
        for s in (1, -1):
            m.tube([(s * .08, 0, .88), (s * .20, 0, .86), (s * .20, 0, .64)], [.022, .022, .022], C, 6, 9)
        return m

    @asset('sub_ulleres', .1, .2, ground=False, angle=60)
    def sub_ulleres():
        """Diving mask with its tube. Origin in the middle of the head (radius .20)."""
        m = M()
        C, G = H('#FF5A7A', .45), H('#9FE4F5', .08)
        n = 18
        for r0, r1, z, c in ((1.0, .80, 0, C),):
            pts = []
            for i in range(n + 1):
                a = TAU * i / n
                k = (abs(math.cos(a)) ** 4 + abs(math.sin(a)) ** 4) ** -.25
                x, zz = math.cos(a) * k * .125, math.sin(a) * k * .066
                pts.append((x, -.222 + 1.9 * x * x, .012 + zz))
            m.tube(pts, [.016, .016], c, 7, 40, cap=False)
        m.poly([(math.cos(TAU * i / 14) * .060, math.sin(TAU * i / 14) * .062) for i in range(14)], .012, C, (0, -.205, -.045))
        m.torus((0, 0, .012), .207, .013, H('#2A2C36', .6), 30, 6)
        m.tube([(.215, -.06, -.10), (.235, -.02, .05), (.228, .02, .24), (.215, .03, .33)], [.017, .017, .017, .017], C, 8, 14)
        m.cap((.215, .03, .33), (.212, .032, .37), .021, .021, H('#FFE14A', .4), 8)
        m.tube([(.215, -.06, -.10), (.13, -.18, -.115), (.05, -.215, -.10)], [.015, .015, .015], C, 7, 8)
        return m

    @asset('sub_ampolla', .1, .2, ground=False, angle=60)
    def sub_ampolla():
        """Air bottle for the back: its front touches the shoulders at the origin, +Y is behind."""
        m = M()
        m.cap((0, .07, -.14), (0, .07, .12), .060, .060, H('#FFD02E', .3), 16)
        m.cap((0, .07, .15), (0, .07, .20), .022, .022, STEEL, 8)
        m.ell((0, .07, .205), (.045, .018, .014), BLACK, 8, 6)
        for z in (-.08, .06):
            m.torus((0, .07, z), .062, .009, H('#2A2C36', .6), 18, 6)
        return m

    @asset('sub_aleta', .1, .2, ground=False, angle=60)
    def sub_aleta():
        """Fin: the ankle is the origin, toes to -Y."""
        m = M()
        C, D = H('#FF5A7A', .4), H('#FFC1CF', .4)
        m.ell((0, -.03, -.02), (.048, .085, .036), C, 12, 8)
        vs, fs = [], []
        for z in (.010, -.010):
            for j in range(5):
                v = j / 4
                for i in range(7):
                    u = i / 3 - 1
                    vs.append((u * (.040 + .055 * v), -.07 - .24 * v - .02 * math.cos(u * 3), -.032 + z * (1.2 - v) + .006 * math.cos(u * 9)))
        for j in range(4):
            for i in range(6):
                a = j * 7 + i
                q = [a, a + 1, a + 8, a + 7]
                fs += [q, [35 + p for p in q[::-1]]]
        edge = [0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 34, 33, 32, 31, 30, 29, 28, 21, 14, 7]
        for a, b in zip(edge, edge[1:] + edge[:1]):
            fs.append([a, b, 35 + b, 35 + a])
        m.add(vs, fs, lambda q: mix(C, D, smooth(-.10, -.30, q.y)))
        return m

    @asset('sub_penjador', .4, .5, angle=45)
    def sub_penjador():
        """Rack of the diving school: bottles, masks, fins and its flag."""
        m = M()
        for s in (1, -1):
            m.box((s * 1.2, 0, .85), (.12, .12, 1.7), W1, .02, seg=1)
            m.box((s * 1.2, 0, .05), (.16, .9, .10), W2, .02, seg=1)
        for z in (1.62, .78):
            m.box((0, 0, z), (2.6, .12, .12), W3, .02, seg=1)
        for k in range(4):
            x = -.84 + k * .56
            m.cap((x, -.14, .20), (x, -.14, .70), .11, .11, (H('#FFD02E', .3), BLUE, PINK, H('#4FD08A', .3))[k], 14)
            m.cap((x, -.14, .76), (x, -.14, .84), .035, .035, STEEL, 7)
            m.torus((x, -.11, 1.34), .19, .035, (PINK, H('#FFD02E', .3), BLUE, RED)[k], 18, 6, rot=(math.pi / 2, 0, 0), sy=.66)
        m.cap((1.2, 0, 1.7), (1.2, 0, 3.3), .035, .03, WHITE, 7)
        m.box((.72, 0, 2.95), (.92, .03, .62), RED, 0)
        m.box((.72, 0, 2.95), (1.10, .035, .12), WHITE, 0, rot=(0, -.58, 0))
        return m
