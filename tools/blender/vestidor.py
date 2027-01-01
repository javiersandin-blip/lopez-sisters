"""Roba del vestidor: barrets, ulleres, capa, ales. Front = -Y.

Hats and glasses: origin in the middle of Mireia's head (radius .20, hair up to .25). Martina's head is the same size.
Cape and wings: origin between the shoulder blades of Mireia, behind is +Y and the backpack reaches .23.
"""
from kit import *
from neu import heart

H = hexc
WHITE, GOLD, GOLD2 = H('#FBF8F3', .5), H('#F7B92E', .25), H('#FFD66B', .25)
PINK, PINK2, RED, INK = H('#FF6FA8', .5), H('#FFB3CF', .55), H('#E8434A', .45), H('#2B2F42', .6)
LILA, LILA2, GREEN = H('#7C5BD6', .6), H('#A88BF0', .55), H('#5DB548', .7)
RAINBOW = [H(c, .55) for c in ('#FF8FB8', '#FFB86B', '#FFE27A', '#8FE0A0', '#7CC8FF', '#C3A2FF')]


def around(m, prof, color, n=48):
    """Closed ring whose section changes with the angle: prof(u) gives the corners (r, z), u = 0 at the front."""
    vs, fs = [], []
    for i in range(n):
        u = TAU * i / n
        p = prof(u)
        k = len(p)
        vs += [(math.sin(u) * r, -math.cos(u) * r, z) for r, z in p]
    for i in range(n):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k
            c, d = ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j
            fs.append([a, d, c, b])
    return m.add(vs, fs, color)


def band(m, color, r=.244, th=.012):
    """Hair band from ear to ear; the lower half stays inside the hair."""
    return m.torus((0, .0, .0), r, th, color, 32, 6, rot=(math.pi / 2, 0, 0), sx=.97)


def star(r0, r1, n=5):
    return [((r0 if i % 2 == 0 else r1) * math.sin(math.pi * i / n), (r0 if i % 2 == 0 else r1) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def llac():
    m = M()
    band(m, PINK)
    c = Vector((0, -.03, .262))
    for s in (1, -1):
        m.ell(c + Vector((s * .083, 0, .022)), (.080, .036, .060), PINK, 14, 10, rot=(0, -s * .28, 0), deform=lambda v, s=s: Vector((v.x, v.y * (1 - .25 * abs(v.z)), v.z * (.62 + .38 * smooth(-.6, .7, v.x * s)))))
        m.ell(c + Vector((s * .098, -.020, .026)), (.046, .022, .030), PINK2, 10, 7, rot=(0, -s * .28, 0))
    m.ell(c + Vector((0, -.012, .008)), (.030, .036, .034), RED, 14, 10)
    return m


def orelles(kind):
    m = M()
    if kind == 'gata':
        o, i = H('#F2A65A', .75), PINK2
        band(m, H('#C9793A', .7))
        for s in (1, -1):
            pts = [(-.070, 0), (-.050, .070), (-.012, .128), (.012, .128), (.050, .070), (.070, 0)]
            m.poly(pts, .040, o, (s * .135, 0, .190), rot=(-.08, s * .42, 0), bevel=.012, puff=.012)
            m.poly([(x * .58, z * .68 + .012) for x, z in pts], .020, i, (s * .137, -.026, .192), rot=(-.08, s * .42, 0), bevel=.004, puff=.004)
    else:
        o, i = H('#FBF5F7', .8), PINK2
        band(m, PINK2)
        for s in (1, -1):
            a = s * .20
            c = Vector((s * .088, .0, .245))
            d = Vector((math.sin(a), .10, math.cos(a))).normalized()
            m.ell(c + d * .115, (.046, .028, .150), o, 12, 10, rot=(-.10, a, 0))
            m.ell(c + d * .115 + Vector((0, -.021, 0)), (.026, .012, .112), i, 10, 7, rot=(-.10, a, 0))
    return m


def flors():
    m = M()
    tilt = Matrix.Rotation(-.16, 4, 'X') @ Matrix.Translation((0, .006, .135))
    w = M()
    w.torus((0, 0, 0), .228, .016, GREEN, 32, 6)
    for k in range(11):
        u = TAU * (k + .5) / 11
        c = Vector((math.sin(u) * .236, -math.cos(u) * .236, .004))
        out = Vector((math.sin(u), -math.cos(u), .35)).normalized()
        q = out.to_track_quat('Z', 'Y')
        big = 1.0 if k % 2 else .74
        col = RAINBOW[k % 6] if k % 2 else WHITE
        for j in range(5):
            a = TAU * j / 5
            p = c + q @ (Vector((math.cos(a) * .026, math.sin(a) * .026, .010)) * big)
            w.ell(p, (.021 * big, .021 * big, .011 * big), col, 6, 4, rot=q.to_euler())
        w.ell(c + q @ Vector((0, 0, .016 * big)), (.015 * big, .015 * big, .011 * big), GOLD, 6, 4, rot=q.to_euler())
        u2 = TAU * k / 11
        w.ell((math.sin(u2) * .240, -math.cos(u2) * .240, -.004), (.030, .012, .015), H('#7CCB57', .7), 8, 5, rot=(0, 0, u2))
    w.v = [tilt @ v for v in w.v]
    return m.join(w)


def pirata():
    m = M()
    m.lathe([(.238, .088), (.240, .130), (.226, .200), (.180, .262), (.110, .292), (.003, .302)], INK, seg=40)

    def brim(u):
        f = abs(math.cos(u)) ** 1.5         # high at the front and at the back, flat to the sides
        side = abs(math.sin(u)) ** 3
        r1, z1 = .262 + .085 * side - .006 * f, .128 + .190 * f + .020 * side
        return [(.232, .082), (.250 + .03 * side, .084), (r1 + .012, z1), (r1 - .004, z1 + .008), (.232, .100)]
    around(m, brim, lambda q: INK, 44)

    def edge(u):
        p = brim(u)
        r, z = (p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2
        return [(r + math.cos(a) * .0095, z + math.sin(a) * .0095) for a in [TAU * k / 6 for k in range(6)]]
    around(m, edge, GOLD, 44)
    m.poly(heart(.047), .014, WHITE, (0, -.276, .205), rot=(.06, 0, 0), bevel=.004, puff=.008)
    m.ell((-.015, -.290, .212), (.007, .005, .010), INK, 8, 6)
    m.ell((.015, -.290, .212), (.007, .005, .010), INK, 8, 6)
    return m


def maga():
    m = M()
    bend = lambda z: Vector((.55 * max(0, z - .30) ** 1.6, .75 * max(0, z - .26) ** 1.5, 0))
    prof = [(.003, .100), (.236, .098), (.240, .112), (.216, .190), (.165, .300), (.110, .400), (.060, .490), (.022, .552), (.003, .562)]
    w = M()
    w.lathe(cuts(prof, .150, .250, .350, .450, .520), LILA, seg=28)
    w.v = [v + bend(v.z) for v in w.v]
    m.join(w)
    around(m, lambda u: [(.228, .088), (.345, .070 + .020 * math.cos(2 * u)), (.358, .078 + .020 * math.cos(2 * u)), (.345, .088 + .020 * math.cos(2 * u)), (.228, .112)], LILA, 40)
    m.lathe([(.236, .108), (.248, .110), (.240, .150), (.226, .150)], GOLD, seg=40)
    for u, z, r in ((.25, .225, .030), (-.55, .330, .024), (1.4, .290, .027), (-1.7, .215, .030), (2.6, .310, .026), (-2.7, .400, .018), (.1, .425, .018)):
        rr = lerp_z(prof, z) + .004
        p = Vector((math.sin(u) * rr, -math.cos(u) * rr, z)) + bend(z)
        m.poly(star(r, r * .48), .014, GOLD2, p, rot=(-.42, 0, u), bevel=.003, puff=.003)
    tip = Vector((0, 0, .562)) + bend(.562)
    m.ell(tip, (.026, .026, .026), GOLD, 14, 10)
    return m


def lerp_z(prof, z):
    for (r0, z0), (r1, z1) in zip(prof[1:], prof[2:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return prof[-1][0]


def corona():
    m = M()
    z = .170
    peak = lambda u: 1 - abs(((u * 8 / TAU) % 1) * 2 - 1)
    n = 32
    top = lambda u: z + .060 + .078 * (1 - peak(u))
    around(m, lambda u: [(.190, z), (.204, z), (.214, top(u)), (.204, top(u) + .003), (.190, z + .050)], GOLD, n)
    m.torus((0, 0, z + .008), .202, .015, GOLD2, 32, 6)
    m.lathe([(.196, z + .002), (.196, z + .030), (.150, z + .088), (.080, z + .104), (.003, z + .108)], H('#C23A6B', .8), seg=36)
    for k in range(8):
        u = TAU * k / 8
        c = (math.sin(u) * .210, -math.cos(u) * .210, z + .146)
        m.ell(c, (.017, .017, .017), WHITE if k % 2 else PINK, 8, 6)
        g = (math.sin(u) * .212, -math.cos(u) * .212, z + .050)
        m.ell(g, (.016, .010, .020), (RED, H('#3FA7E8', .15), H('#52C46A', .15), H('#A78BE8', .15))[k % 4], 8, 6, rot=(0, 0, u))
    return m


def banya():
    m = M()
    band(m, H('#C3A2FF', .5))
    b = Vector((0, -.110, .222))
    d = Vector((0, -.38, .92)).normalized()
    m.tube([tuple(b - d * .03), tuple(b + d * .10), tuple(b + d * .25)], [.038, .025, .005], lambda q, u, j: mix(GOLD, PINK2, .5 + .5 * math.sin(u * 16)), 14, 20, groove=3, depth=.20, twist=9.0)
    for k, (x, z) in enumerate(((-.070, .226), (-.038, .243), (.038, .243), (.070, .226))):
        c = Vector((x, -.105, z))
        for j in range(5):
            a = TAU * j / 5
            m.ell(c + Vector((math.cos(a) * .018, -.008, math.sin(a) * .018)), (.014, .008, .014), RAINBOW[(k * 2) % 6], 6, 4)
        m.ell(c + Vector((0, -.015, 0)), (.010, .008, .010), GOLD, 8, 6)
    for s in (1, -1):
        m.ell((s * .135, -.01, .235), (.030, .020, .062), WHITE, 10, 7, rot=(0, s * .5, 0))
        m.ell((s * .136, -.026, .236), (.016, .010, .042), PINK2, 12, 8, rot=(0, s * .5, 0))
    return m


def ulleres(shape, frame, lens):
    m = M()
    y = -.208
    for s in (1, -1):
        r = (0, 0, s * .30)
        m.poly([(x * 1.0, z) for x, z in shape(.066)], .014, frame, (s * .079, y, .004), rot=r, bevel=.005)
        m.poly([(x, z) for x, z in shape(.050)], .014, lens, (s * .0795, y - .006, .004), rot=r, bevel=.003, puff=.003)
        # a spark of light on the glass
        m.ell((s * .079 - .018, y - .020, .020), (.010, .003, .006), WHITE, 8, 6, rot=(0, .5, s * .30))
        m.tube([(s * .136, y + .030, .010), (s * .212, -.085, .016), (s * .222, .030, .012)], [.0075, .0065, .006], frame, 8, 12)
    m.tube([(-.030, y - .010, .010), (0, y - .018, .018), (.030, y - .010, .010)], [.007, .007], frame, 8, 6)
    return m


def capa():
    """Flows from the shoulders over the backpack."""
    m = M()
    nx, nz = 16, 11
    vs, fs = [], []
    for side in (0, 1):
        for i in range(nz + 1):
            v = i / nz
            z = .030 - .50 * v
            hump = smooth(0, .16, v)
            w = .105 + .150 * v ** .6
            for j in range(nx + 1):
                u = -1 + 2 * j / nx
                x = u * w
                wrap = (1 - .62 * abs(u) ** 3.2)
                y = (.035 + .215 * hump) * wrap - .030 * v ** 1.6 + .012 * math.sin(u * 9) * v
                vs.append((x, y - .012 * side, z - .020 * v * math.cos(u * 9) * v))
    k = (nz + 1) * (nx + 1)
    for side in (0, 1):
        for i in range(nz):
            for j in range(nx):
                a = side * k + i * (nx + 1) + j
                q = [a, a + 1, a + nx + 2, a + nx + 1]
                fs.append(q if side else q[::-1])
    rim = [i * (nx + 1) for i in range(nz + 1)] + [nz * (nx + 1) + j for j in range(1, nx + 1)] + [i * (nx + 1) + nx for i in range(nz - 1, -1, -1)] + [j for j in range(nx - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        fs.append([a, b, b + k, a + k])
    m.add(vs, fs, lambda q: mix(H('#E8434A', .7), H('#B92A4A', .75), min(1, max(0, -q.z * 1.6))))
    m.poly(star(.078, .038), .014, GOLD2, (0, .258, -.170), rot=(.03, 0, 0), bevel=.004, puff=.006)
    # collar and clasp
    m.tube([(-.100, .030, .026), (-.108, -.030, .040), (-.060, -.086, .010), (0, -.098, -.004), (.060, -.086, .010), (.108, -.030, .040), (.100, .030, .026)], [.014, .012, .012, .014], H('#E8434A', .7), 10, 30)
    m.ell((0, -.106, -.006), (.022, .012, .022), GOLD, 14, 10)
    return m


def ales(kind):
    m = M()
    y = .248

    def wing(pts, c0, c1, edge, s, th=.016, dots=()):
        sh = [(s * x, z) for x, z in pts]
        far = max(math.hypot(x, z) for x, z in pts)
        rot = (0, 0, s * .34)
        m.poly(sh, th, edge, (0, y, 0), rot=rot, bevel=.005)
        inn = []
        gx, gz = sum(p[0] for p in sh) / len(sh), sum(p[1] for p in sh) / len(sh)
        for x, z in sh:
            inn.append((gx + (x - gx) * .84, gz + (z - gz) * .84))
        m.poly(inn, th + .010, lambda q: mix(c0, c1, min(1, max(0, q.length / far * 1.15 - .15))), (0, y, 0), rot=rot, bevel=.003)
        R = Euler(rot).to_matrix()
        for x, z, r, c in dots:
            for d in (1, -1):
                p = R @ Vector((s * x, d * (th / 2 + .006), z)) + Vector((0, y, 0))
                m.ell(p, (r, .004, r), c, 8, 4, rot=rot)

    def smoothed(pts, n=3):
        out = []
        k = len(pts)
        for i in range(k):
            a, b, c, d = (Vector(pts[(i + j - 1) % k]) for j in range(4))
            for t in [q / n for q in range(n)]:
                v = .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
                out.append((v.x, v.y))
        return out
    if kind == 'papallona':
        up = smoothed([(.012, .0), (.060, .130), (.190, .262), (.320, .270), (.350, .170), (.270, .050), (.120, -.010)])
        dn = smoothed([(.012, -.010), (.120, -.030), (.235, -.060), (.250, -.160), (.170, -.235), (.080, -.170)])
        for s in (1, -1):
            wing(up, H('#FFE27A', .5), H('#FF8A2E', .5), INK, s, dots=((.275, .205, .026, WHITE), (.205, .185, .018, PINK), (.285, .130, .016, WHITE)))
            wing(dn, H('#FF9AC6', .5), H('#E8479A', .5), INK, s, th=.015, dots=((.190, -.150, .024, GOLD2), (.140, -.100, .014, WHITE)))
    else:
        c0, c1, e = H('#F2FBFF', .25), H('#A6DCFF', .25), H('#D9C8FF', .3)
        up = smoothed([(.010, .0), (.050, .150), (.130, .290), (.235, .365), (.275, .300), (.220, .150), (.110, .020)])
        dn = smoothed([(.010, -.010), (.110, -.020), (.225, -.055), (.262, -.120), (.190, -.150), (.090, -.105)])
        for s in (1, -1):
            wing(up, c0, c1, e, s, th=.012, dots=((.205, .290, .014, GOLD2), (.170, .200, .011, PINK2), (.115, .150, .009, GOLD2)))
            wing(dn, c0, H('#D5B8FF', .25), e, s, th=.011, dots=((.200, -.105, .012, GOLD2), (.140, -.070, .009, PINK2)))
    m.cap((0, y - .01, -.10), (0, y - .01, .07), .016, .020, INK if kind == 'papallona' else H('#C3A2FF', .4), 12)
    return m


def models(asset):
    def one(n, f, dz=0.0):
        def g():
            m = f()
            m.v = [Vector((v.x, v.y, v.z + dz)) for v in m.v]
            return m
        return asset(n, .10, .4, ground=False, angle=50)(g)
    one('v_llac', llac)
    one('v_gata', lambda: orelles('gata'))
    one('v_conill', lambda: orelles('conill'))
    one('v_flors', flors)
    one('v_pirata', pirata, -.028)
    one('v_maga', maga, -.022)
    one('v_corona', corona)
    one('v_banya', banya)
    one('v_u_cors', lambda: ulleres(lambda k: [(x * 1.02, z + k * .10) for x, z in heart(k)], RED, H('#7A1F3A', .08)))
    one('v_u_estrelles', lambda: ulleres(lambda k: star(k * 1.22, k * .72), GOLD, H('#3A2A6B', .08)))
    one('v_capa', capa)
    one('v_papallona', lambda: ales('papallona'))
    one('v_fada', lambda: ales('fada'))
