"""La Garrotxa i Barcelona: pont, ermita, basalt, fageda i animals; fira, temple, cases, drac, gegants i castellers.

Front = -Y. Es construeixen amb GLB=terres (vegeu mon.py) i van a terres.glb.
"""
from kit import *
from neu import eyes

H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .4), H('#F7B92E', .25)
RED, PINK, BLUE = H('#E8434A', .4), H('#FF7FB2', .4), H('#3FA7E8', .35)
STEEL = H('#AEBBCB', .35)
W1, W2, W3 = H('#B8794A', .7), H('#8E5732', .75), H('#D79A62', .7)
ST0, ST1, ST2 = H('#A98E6C', .9), H('#D2B78E', .9), H('#EAD6B2', .9)
B0, B1, B2 = H('#4A4850', .85), H('#6D6A72', .85), H('#8F8A8C', .85)
TILE, TILE2 = H('#C4643A', .7), H('#DA8350', .7)
JOIA = [H(c, .25) for c in ('#F0484E', '#FF9A2E', '#FFD83D', '#52C46A', '#3FA7E8', '#8D6BE0', '#FF7FB2', '#49C3DC')]
NAMES = ('pont', 'ermita', 'campana', 'castellfollit', 'columna', 'bufador', 'faig', 'munt_fulles', 'erico', 'vaca', 'senglar', 'colom', 'ocell', 'ales',
         'roda', 'roda_gira', 'cabina', 'carrusel', 'cavallet', 'vagoneta', 'estacio_rus', 'temple', 'casabcn1', 'casabcn2', 'drac', 'banc_trencadis',
         'gegant', 'geganta', 'casteller', 'porteria', 'gronxador', 'seient', 'canut', 'minairo', 'anella_or', 'quiosc', 'ovella', 'conill')
LOD = {'faig': .14, 'pont': .35, 'ermita': .3, 'castellfollit': .3, 'temple': .16, 'casabcn1': .2, 'casabcn2': .2, 'roda': .4, 'vaca': .2,
       'drac': .2, 'gegant': .2, 'geganta': .2, 'gronxador': .5, 'banc_trencadis': .25, 'quiosc': .25, 'munt_fulles': .3, 'estacio_rus': .3}


def stone(q, k=1.0):
    d = noise.voronoi(Vector((q.x * 1.15, q.y * 1.15, q.z * 2.1)) * k)[0]
    return mix(mix(ST1, ST2, .5 + .8 * noise.noise(q * 1.7)), ST0, smooth(.16, .02, d[1] - d[0]) * .8)


def trencadis(q, k=3.4):
    """Broken tiles: each cell a colour, with pale joints."""
    d, p = noise.voronoi(q * k)[:2]
    i = int(abs(math.sin(p[0].x * 12.9 + p[0].y * 78.2 + p[0].z * 37.7)) * 4375.5)
    c = JOIA[i % 8] if i % 3 else H('#FFF6E4', .3)
    return mix(H('#F5EBD8', .6), c, smooth(.05, .14, d[1] - d[0]))


def gable(m, w, d, z0, z1, col, y=0, over=.18, th=.14):
    """Two slopes along Y."""
    a = math.atan2(z1 - z0, w / 2)
    L = math.hypot(w / 2, z1 - z0) + over
    for s in (1, -1):
        m.box((s * (w / 4 + .5 * over * math.cos(a)), y, (z0 + z1) / 2 - .5 * over * math.sin(a) + .05), (L, d, th), col, .03, rot=(0, s * a, 0), seg=1)


def models(asset, crown, leaves):
    # ================================================================= GARROTXA
    @asset('pont', 1.2, .5, angle=35)
    def pont():
        """Medieval bridge with a tower near its west end (a circuit flies over the middle). Ends at z 0, the middle 1.9 higher; the water is 3.6 below."""
        m = M()
        L, w, n = 17.0, 2.3, 60
        top = lambda x: 1.9 * (math.cos(math.pi * x / L) * .5 + .5)
        arcs = [(-12.1, 2.9), (-5.2, 3.3), (2.2, 3.4), (9.4, 3.1)]

        def under(x):
            for c, r in arcs:
                if abs(x - c) < r:
                    return -3.5 + math.sqrt(r * r - (x - c) ** 2) * (1.02 if r > 3 else .95)
            return -9.0
        xs = sorted({-L + 2 * L * i / n for i in range(n + 1)} | {c + s * r * k for c, r in arcs for s in (1, -1) for k in (.9999, 1.0001)})
        xs = [x for x in xs if abs(x) <= L]
        vs, fs = [], []
        for x in xs:
            b, t = min(under(x), top(x) - .7), top(x)
            b = max(b, -4.6)
            rows = [b + (t + .75 - b) * k / 7 for k in range(8)]
            for y, z in [(-w, q) for q in rows] + [(-w + .38, t + .75), (-w + .38, t), (w - .38, t), (w - .38, t + .75)] + [(w, q) for q in rows[::-1]]:
                vs.append((x, y, z))
        N = 20
        for i in range(len(xs) - 1):
            for j in range(N):
                k = (j + 1) % N
                fs.append([i * N + j, i * N + k, (i + 1) * N + k, (i + 1) * N + j])
        fs += [list(range(N)), [(len(xs) - 1) * N + j for j in range(N)][::-1]]
        m.add(vs, fs, stone)
        for x in (-8.7, -1.5, 5.9):  # cutwaters
            for s in (1, -1):
                m.add([(x - .62, s * w, -4.6), (x + .62, s * w, -4.6), (x, s * (w + 1.0), -4.6), (x - .62, s * w, -2.0), (x + .62, s * w, -2.0), (x, s * (w + 1.0), -2.3), (x, s * w, -.9)],
                      [[0, 2, 5, 3], [2, 1, 4, 5], [3, 5, 6], [5, 4, 6], [0, 1, 2], [0, 3, 6, 4, 1]], stone)
        for x in (-16.4, -9, 9, 16.4):  # stones on the parapets
            for s in (1, -1):
                m.box((x, s * (w - .19), top(x) + .86), (.66, .52, .30), stone, .06)
        # tower over the road
        x = -13.3
        t = top(x)
        for s in (1, -1):
            m.box((x, s * 1.98, t + 1.9), (2.6, .98, 4.6), stone, .05, seg=1)
        arch = [(-1.52, 3.2)] + [(-1.5 * math.cos(a), 2.45 + 1.35 * math.sin(a)) for a in [math.pi * i / 12 for i in range(13)]] + [(1.52, 3.2)]
        pts = [(1.52, 4.3), (-1.52, 4.3)] + [(-1.5 * math.cos(a), 1.95 + 1.35 * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]]
        vs = [(x + s * 1.3, p[0], t + p[1]) for s in (-1, 1) for p in pts]
        k = len(pts)
        m.add(vs, [list(range(k)), list(range(k, 2 * k))[::-1]] + [[i, (i + 1) % k, (i + 1) % k + k, i + k] for i in range(k)], stone)
        m.box((x, 0, t + 5.3), (2.6, 4.94, 2.2), stone, .05, seg=1)
        m.box((x, 0, t + 6.45), (2.95, 5.3, .26), ST2, .05)
        for s in (1, -1):
            for j in range(4):
                m.box((x + s * 1.3, -2.1 + j * 1.4, t + 6.9), (.34, .72, .7), stone, .05, seg=1)
            m.box((x, s * 2.48, t + 6.9), (.8, .34, .7), stone, .05, seg=1)
            m.box((x + s * 1.32, 0, t + 5.3), (.06, .36, 1.1), BLACK, .02, seg=1)
        return m

    @asset('ermita', .8, .55, angle=35)
    def ermita():
        """Santa Margarida: small Romanesque chapel, its bell hangs apart."""
        m, e = M(), M()
        m.box((0, .2, 1.35), (3.5, 5.0, 2.9), stone, .06, seg=1)
        m.poly([(-1.75, 2.75), (1.75, 2.75), (0, 4.05)], 4.94, stone, (0, .2, 0))
        gable(m, 3.5, 5.3, 2.75, 4.05, lambda q: mix(TILE, TILE2, .5 + .5 * math.sin(q.y * 17)), .2)
        # apse
        m.lathe([(1.36, -.1), (1.36, 2.1)], stone, (0, 2.7, 0), 20)
        m.lathe([(1.55, 2.05), (1.5, 2.2), (.02, 3.1)], TILE, (0, 2.7, 0), 20)
        # front: arch of three rings, door and round window
        for r, c in ((.98, ST0), (.82, ST2), (.66, W2)):
            m.poly([(-r, 0), (r, 0)] + [(r * math.cos(a), 1.35 + r * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]], .12 + (1 - r) * .18, c, (0, -2.33 - (.98 - r) * .0, .02))
        m.ell((.38, -2.50, 1.05), .05, GOLD, 8, 6)
        e.poly([(.27 * math.cos(a), .27 * math.sin(a)) for a in [TAU * i / 16 for i in range(16)]], .04, H('#FFE3A0', .3), (0, -2.33, 2.95))
        m.torus((0, -2.34, 2.95), .31, .06, ST0, 18, 6, rot=(math.pi / 2, 0, 0))
        # bell gable, open in the middle (the bell is another piece)
        for s in (1, -1):
            m.box((s * .78, -2.05, 4.35), (.46, .56, 1.7), stone, .05, seg=1)
        pts = [(1.0, 5.2)] + [(1.02, 5.9), (0, 6.5), (-1.02, 5.9), (-1.0, 5.2)] + [(-.55 * math.cos(a), 5.15 + .5 * math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]]
        vs = [(p[0], y, p[1]) for y in (-2.33, -1.77) for p in pts]
        k = len(pts)
        m.add(vs, [list(range(k)), list(range(k, 2 * k))[::-1]] + [[i, (i + 1) % k, (i + 1) % k + k, i + k] for i in range(k)], stone)
        m.cap((-.6, -2.05, 5.1), (.6, -2.05, 5.1), .05, .05, W2, 8)
        m.box((0, -2.05, 6.72), (.08, .08, .5), BLACK, .02)
        m.box((0, -2.05, 6.78), (.32, .08, .08), BLACK, .02)
        for s in (1, -1):
            e.box((s * 1.76, .5, 1.7), (.04, .26, .8), H('#FFE3A0', .3), .08)
        return m, e

    @asset('campana', .3, .4, ground=False, angle=50)
    def campana():
        """Hangs from z 0."""
        m = M()
        BR = H('#D9A13B', .22)
        m.lathe([(.02, -.10), (.16, -.12), (.22, -.22), (.25, -.45), (.33, -.62), (.40, -.72), (.40, -.76), (.34, -.74), (.02, -.55)], lambda q: mix(BR, H('#8A5A1E', .3), smooth(-.2, -.1, q.z) * .4), seg=24)
        m.torus((0, 0, -.60), .325, .018, H('#FFD36B', .2), 24, 5)
        m.ell((0, 0, -.78), .085, H('#6B4A24', .4), 10, 7)
        m.torus((0, 0, -.04), .07, .03, BR, 12, 6, rot=(math.pi / 2, 0, 0))
        return m

    @asset('castellfollit', 1.2, .5, angle=32, rays=18)
    def castellfollit():
        """Village on a basalt cliff: 30 x 8 m, its ground at z 12."""
        m, e = M(), M()
        rnd = random.Random(12)
        m.box((0, .2, 5.4), (28.4, 6.6, 12.8), B0, .1, seg=1)
        m.box((0, 0, 11.86), (29.6, 7.8, .28), H('#B9A27E', .9), .1)

        def col(x, y, h, r=.56):
            c = mix(B0, B2, rnd.random() * .9)
            prof = [(r * .98, -1.2)]
            z = .6 + rnd.random() * 1.6
            while z < h - .8:
                prof += [(r, z - .05), (r * .9, z + .03)]
                z += 3.6 + rnd.random() * 2.2
            prof += [(r, h - .12), (r * .88, h)]
            m.lathe(prof, lambda q: mix(c, H('#7E9A55', .9), smooth(h - .5, h, q.z) * .55), (x, y, 0), 6, rot=(0, 0, rnd.random() * .2))
        for k in range(28):
            x = -14.1 + k * 1.045
            col(x, -3.45 + rnd.random() * .25, 11.2 + rnd.random() * .6)
            col(x, 3.55, 11.2 + rnd.random() * .5)
            if rnd.random() < .62 and abs(x + 9) > 2 and abs(x + 2) > 2 and abs(x - 5) > 2:
                col(x + .5, -4.25, 2.0 + rnd.random() * 5.5)
        for k in range(7):
            for s in (1, -1):
                col(s * 14.5, -2.9 + k * .98, 11.3 + rnd.random() * .5)
        # houses along the back, leaving the edge and the east end free
        cs = [H(c, .8) for c in ('#E9C48E', '#D99A6C', '#F0DDB8', '#CF8A5C', '#EBCB98', '#E2A878')]
        x = -14.0
        for i, (w, h) in enumerate(((3.6, 4.3), (3.2, 5.4), (3.9, 4.6), (3.3, 5.9), (3.8, 4.8))):
            c = x + w / 2
            x += w + .02
            m.box((c, 1.65, 12 + h / 2), (w, 3.9, h), (lambda a: lambda q: mix(a, ST1, .35 * noise.noise(q * .9) + .1))(cs[i]), .05, seg=1)
            s = 1 if i % 2 else -1
            m.box((c, 1.65, 12 + h + .16), (w + .25, 4.5, .18), lambda q: mix(TILE, TILE2, .5 + .5 * math.sin(q.x * 15)), .04, rot=(0, s * .11, 0), seg=1)
            m.box((c - w * .2, -.32, 12.95), (.95, .10, 1.9), [W2, H('#3F7D6A', .6), H('#4F76A8', .6)][i % 3], .03)
            for a, b in ((.24, 1.35), (.24, 2.9), (-.22, 2.9)) + (((.0, 4.4),) if h > 5 else ()):
                m.box((c + w * a, -.31, 12 + b), (.84, .06, 1.0), WHITE, .02, seg=1)
                e.box((c + w * a, -.35, 12 + b), (.60, .04, .76), H('#FFE3A0', .3), .02, seg=1)
                for t in (1, -1):
                    m.box((c + w * a + t * .52, -.35, 12 + b), (.28, .05, .98), [H('#3F7D6A', .6), H('#B5523A', .6), H('#4F76A8', .6)][i % 3], .015, seg=1)
                if (i + int(b)) % 2:
                    m.box((c + w * a, -.5, 12 + b - .56), (.9, .28, .16), TILE, .03, seg=1)
                    for t in (-.28, 0, .28):
                        m.ell((c + w * a + t, -.52, 12 + b - .40), (.15, .13, .12), (PINK, RED, GOLD)[int(t * 4) % 3], 7, 5)
        # church tower
        m.box((5.2, 1.7, 15.3), (2.5, 2.9, 6.6), stone, .05, seg=1)
        m.box((5.2, 1.7, 18.7), (2.8, 3.2, .22), ST2, .04)
        m.lathe([(1.75, 18.8), (.03, 21.0)], TILE, (5.2, 1.7, 0), 4, rot=(0, 0, math.pi / 4))
        for s in (1, -1):
            m.box((5.2 + s * .55, .24, 17.3), (.55, .08, 1.2), BLACK, .1)
        e.poly([(.5 * math.cos(a), .5 * math.sin(a)) for a in [TAU * i / 18 for i in range(18)]], .06, H('#FFF6DC', .3), (5.2, .22, 15.6))
        m.box((5.2, .17, 15.78), (.05, .03, .36), BLACK, .005, seg=1)
        m.box((5.33, .17, 15.6), (.26, .03, .05), BLACK, .005, seg=1)
        # low wall at the viewpoint
        for k in range(8):
            m.cap((7.4 + k * .95, 3.45, 12), (7.4 + k * .95, 3.45, 12.9), .05, .05, BLACK, 6)
        m.cap((7.3, 3.45, 12.9), (14.3, 3.45, 12.9), .05, .05, BLACK, 6)
        return m, e

    @asset('columna', .5, .4, angle=30)
    def columna():
        """Step of basalt that sings: its top at z 3, painted by the game."""
        m = M()
        m.lathe([(1.0, 0), (1.0, 1.15), (.95, 1.2), (1.0, 1.25), (1.0, 2.1), (.95, 2.15), (1.0, 2.2), (1.0, 2.9), (.93, 3.0)], lambda q: mix(B1, B2, .5 + .6 * noise.noise(q * 1.3)), seg=6)
        m.lathe([(.80, 2.96), (.80, 3.03), (.74, 3.06)], WHITE, seg=6)
        return m

    @asset('bufador', .5, .6, angle=40)
    def bufador():
        """Hole in the rock where cool air blows out."""
        m = M()
        m.lathe([(1.02, .0), (1.0, .06), (.02, .05)], H('#2C3A3E', .9), seg=18)
        rnd = random.Random(4)
        for i in range(13):
            a = TAU * i / 13
            r = 1.14 + rnd.random() * .1
            m.ell((math.cos(a) * r, math.sin(a) * r, .10), (.27 + rnd.random() * .09, .24, .17 + rnd.random() * .12), mix(B1, B2, rnd.random()), 7, 5, rot=(0, rnd.random(), a))
            if i % 3 == 0:
                m.ell((math.cos(a) * (r + .1), math.sin(a) * (r + .1), .24), (.20, .17, .09), H('#7CCB55', .9), 7, 5)
        return m

    @asset('faig', .9, .5, angle=80)
    def faig():
        """Beech in autumn: tall pale trunk and copper crown."""
        C = [H('#B4531C', .8), H('#E07F22', .8), H('#F2B134', .8), H('#CFD860', .8)]
        blobs = ((0, 0, 5.4, 1.25), (1.0, .2, 4.7, .85), (-1.0, -.1, 4.85, .9), (.1, -.9, 4.6, .8), (-.1, .9, 4.8, .85), (.3, .1, 6.5, .8))

        def paint(p, n):
            t = smooth(3.6, 7.0, p.z) * 1.5 + .5 * max(0, n.z) + .9 * (.5 - noise.voronoi(p / .6)[0][0]) + .4 * noise.noise(p * .9) + .35
            t = max(0, min(2.999, t))
            return mix(C[int(t)], C[int(t) + 1], t % 1)
        top, far = crown(blobs, .09, 1100, 200, paint, .13, .6)
        m, low = M(), M()
        K0, K1 = H('#8C8578', .85), H('#C3BBAA', .85)
        bark = lambda q: mix(K0, K1, .5 + .7 * noise.noise(Vector((q.x * 3, q.y * 3, q.z * .9))))
        m.tube([(0, 0, -.1), (.04, 0, 1.4), (-.05, .03, 3.0), (0, 0, 4.6)], [.30, .19, .17, .12], bark, 10, 8)
        for (x, y, z) in ((.8, .1, 4.3), (-.8, -.1, 4.5), (.1, -.7, 4.2)):
            m.tube([(0, 0, 2.9), (x * .5, y * .5, 3.5), (x, y, z)], [.10, .08, .05], bark, 7, 4)
        m.join(top)
        leaves(m, top, 70, .28, C[1:], 4)
        low.tube([(0, 0, 0), (0, 0, 2.5), (0, 0, 4.6)], [.26, .18, .12], K1, 6, 2, cap=False)
        low.join(far)
        return m, None, low

    @asset('munt_fulles', .5, .5, angle=80)
    def munt_fulles():
        C = [H('#B4531C', .85), H('#E07F22', .85), H('#F2B134', .85), H('#D9532C', .85)]
        b = M()
        b.ell((0, 0, 0), (1.25, 1.15, .72), lambda q: C[int(abs(noise.noise(q * 4)) * 9) % 4], 22, 12, deform=lambda v: v * (1 + .09 * noise.noise(v * 4)))
        fix(b)
        b.n = {i: p.normalized() for i, p in enumerate(b.v)}
        m = M().join(b)
        leaves(m, b, 110, .26, C, 7, .05)
        return m

    @asset('erico', .2, .45, angle=80)
    def erico():
        m, b = M(), M()
        BR, CR = H('#7A4E2C', .8), H('#F3D7AE', .7)
        b.ell((0, .05, .24), (.23, .29, .22), BR, 24, 16)
        b.ell((0, -.20, .18), (.14, .17, .13), CR, 20, 12)
        b.tube([(0, -.26, .19), (0, -.38, .18)], [.07, .03], CR, 10, 4)
        for s in (1, -1):
            b.ell((s * .12, -.10, .30), (.05, .03, .05), CR, 10, 8)
            for y in (-.12, .14):
                b.ell((s * .11, y, .03), (.05, .07, .035), CR, 10, 6)
        m.join(fuse(b, .018, 700, 3))
        for i in range(70):  # spikes
            z = 1 - 1.15 * (i + .5) / 70
            a = i * 2.39996
            q = math.sqrt(max(0, 1 - z * z))
            d = Vector((math.cos(a) * q, math.sin(a) * q + .25, z * .9 + .1)).normalized()
            if d.y < -.55:
                continue
            p = Vector((d.x * .22, .05 + d.y * .28, .24 + d.z * .21))
            u = d.orthogonal().normalized() * .028
            v = d.cross(u)
            m.add([p + u, p - u * .5 + v * .87, p - u * .5 - v * .87, p + d * .13], [[0, 1, 3], [1, 2, 3], [2, 0, 3]], mix(H('#4A2E1A', .7), H('#C99A62', .7), i % 3 / 2))
        m.ell((0, -.40, .185), (.032, .028, .028), BLACK, 8, 6)
        eyes(m, (0, -.315, .245), .066, .030)
        return m

    @asset('vaca', .4, .45, angle=80)
    def vaca():
        m, b = M(), M()
        CR, BR = H('#FFF8EC', .7), H('#8A5532', .8)

        def skin(q):
            return mix(CR, BR, smooth(.06, .16, noise.noise(q * 1.55 + Vector((3, 1, 7)))))
        b.ell((0, .15, .98), (.46, .82, .46), skin, 32, 20)
        b.cap((0, -.50, 1.10), (0, -.86, 1.36), .27, .20, skin, 16)
        b.ell((0, -1.0, 1.44), (.23, .27, .22), skin, 24, 16)
        b.ell((0, -1.22, 1.34), (.19, .17, .145), H('#F5B9A6', .6), 20, 14)
        for s in (1, -1):
            for y in (-.42, .68):
                b.cap((s * .26, y, .80), (s * .27, y, .10), .145, .105, CR, 12)
            b.ell((s * .33, -.92, 1.50), (.15, .05, .08), BR, 12, 8, rot=(0, s * .35, 0))
        m.join(fuse(b, .032, 2100, 3))
        for s in (1, -1):
            for y in (-.42, .68):
                m.lathe([(.13, 0), (.125, .12), (.1, .15)], H('#4A3A36', .5), (s * .27, y, 0), 10)
            m.tube([(s * .13, -.96, 1.62), (s * .24, -.97, 1.72), (s * .22, -.99, 1.84)], [.045, .035, .01], H('#EFE2C6', .4), 8, 5)
            m.ell((s * .07, -1.375, 1.37), (.025, .015, .03), H('#9A5A50', .5), 7, 5)
        m.ell((0, .40, .56), (.17, .20, .12), PINK, 14, 9)
        m.tube([(0, .94, 1.15), (.05, 1.08, .9), (0, 1.06, .50)], [.03, .022, .02], CR, 7, 6)
        m.ell((0, 1.06, .42), (.06, .06, .12), BR, 9, 7)
        eyes(m, (0, -1.155, 1.53), .115, .055)
        m.torus((0, -.66, 1.19), .255, .028, RED, 20, 6, rot=(.95, 0, 0))
        m.lathe([(.02, .12), (.05, .11), (.085, 0), (.02, .01)], GOLD, (0, -.84, .88), 12)
        return m

    @asset('ovella', .3, .45, angle=80)
    def ovella():
        m, b = M(), M()
        W, F = H('#FFFAF0', .95), H('#5B4A48', .7)
        b.ell((0, .08, .62), (.36, .50, .34), W, 30, 20)
        b.ell((0, -.40, .86), (.20, .17, .15), W, 16, 10)
        curls = lambda p, n: p + n * (.055 * (.5 - noise.voronoi(p / .17)[0][0]))
        m.join(fuse(b, .026, 1500, 2, shape=curls))
        h = M()
        h.ell((0, -.53, .76), (.15, .20, .17), F, 20, 14)
        for s in (1, -1):
            h.ell((s * .20, -.44, .80), (.10, .045, .055), F, 10, 7, rot=(0, s * .4, 0))
            for y in (-.18, .34):
                h.cap((s * .18, y, .40), (s * .18, y, .04), .065, .055, F, 9)
        m.join(h)
        eyes(m, (0, -.685, .82), .078, .042)
        return m

    @asset('conill', .2, .4, angle=80)
    def conill():
        m, b = M(), M()
        W = H('#FFFFFF', .8)
        b.ell((0, .07, .17), (.145, .20, .155), W, 24, 16)
        b.ell((0, -.13, .30), (.115, .125, .11), W, 20, 14)
        for s in (1, -1):
            b.tube([(s * .045, -.09, .38), (s * .065, -.06, .50), (s * .07, -.04, .60)], [.035, .042, .018], W, 9, 7)
            b.ell((s * .10, .14, .07), (.05, .11, .06), W, 10, 7)
            b.ell((s * .065, -.13, .04), (.035, .06, .035), W, 9, 6)
        b.ell((0, .27, .20), .065, W, 10, 7)
        m.join(fuse(b, .0125, 900, 3))
        m.ell((0, -.255, .295), (.018, .012, .013), PINK, 7, 5)
        for s in (1, -1):
            m.tube([(s * .047, -.125, .42), (s * .066, -.095, .50), (s * .07, -.06, .57)], [.010, .018, .006], PINK, 6, 4, flat=.5)
        eyes(m, (0, -.205, .335), .062, .030)
        return m

    @asset('senglar', .25, .4, angle=80)
    def senglar():
        m, b = M(), M()
        BR, BR2, SN = H('#6B4630', .85), H('#A4744E', .85), H('#E6A58E', .6)
        b.ell((0, .08, .42), (.30, .38, .30), BR, 30, 20)
        b.ell((0, -.26, .56), (.24, .23, .22), lambda q: mix(BR2, BR, smooth(.48, .62, q.z)), 26, 18)
        b.tube([(0, -.38, .50), (0, -.56, .46)], [.13, .105], BR2, 16, 5)
        for s in (1, -1):
            b.tube([(s * .15, -.20, .72), (s * .21, -.20, .84), (s * .20, -.22, .90)], [.075, .055, .015], BR, 10, 6)
            for y in (-.14, .28):
                b.cap((s * .16, y, .26), (s * .16, y - .01, .05), .085, .07, BR, 10)
        fur = lambda p, n: p + n * (.012 * noise.noise(Vector((p.x * 18, p.y * 7, p.z * 18))) + .05 * smooth(.04, 0, abs(p.x)) * smooth(.55, .7, p.z) * smooth(-.2, 0, p.y))
        m.join(fuse(b, .019, 2000, 3, shape=fur))
        m.ell((0, -.645, .465), (.10, .035, .085), SN, 16, 9)
        for s in (1, -1):
            m.ell((s * .035, -.677, .47), (.016, .01, .024), H('#7A3A30', .5), 7, 5)
            m.tube([(s * .085, -.56, .41), (s * .13, -.61, .44), (s * .12, -.62, .50)], [.024, .018, .004], WHITE, 7, 5)
        m.tube([(0, .44, .48), (.03, .53, .55), (-.02, .55, .50)], [.02, .016, .012], BR, 6, 6)
        eyes(m, (0, -.44, .645), .095, .050)
        return m

    @asset('colom', .2, .35, angle=80)
    def colom():
        m, b = M(), M()
        GR, GR2, NK = H('#9DB0C9', .55), H('#6F86A6', .5), H('#4FB59A', .3)
        b.ell((0, .04, .36), (.20, .28, .20), GR, 28, 18, rot=(.2, 0, 0))
        b.cap((0, -.12, .42), (0, -.18, .62), .155, .115, lambda q: mix(NK, H('#B06BE0', .3), smooth(.5, .6, q.z)), 16)
        b.ell((0, -.20, .68), (.135, .14, .135), GR, 22, 15)
        b.tube([(0, .24, .36), (0, .48, .34)], [.11, .05], GR2, 12, 5, flat=1.5)
        m.join(fuse(b, .019, 1100, 4))
        for s in (1, -1):
            w = M()
            w.ell((s * .185, .08, .40), (.045, .25, .14), WHITE, 20, 12, rot=(.2, 0, 0))
            w.ell((s * .195, .22, .37), (.035, .16, .08), GR2, 16, 10, rot=(.2, 0, 0))
            m.join(w)
            m.cap((s * .07, 0, .20), (s * .07, -.01, .02), .018, .018, H('#F0685E', .5), 7)
            for a in (-.45, 0, .45):
                m.ell((s * .07 + math.sin(a) * .045, -.01 - math.cos(a) * .05, .014), (.016, .05, .013), H('#F0685E', .5), 7, 5, rot=(0, 0, a))
        m.tube([(0, -.32, .665), (0, -.42, .64)], [.034, .008], H('#3A3A46', .4), 9, 4)
        eyes(m, (0, -.305, .725), .066, .040)
        # a letter in its bag: it brings good news
        m.box((0, -.30, .44), (.20, .03, .14), WHITE, .01, rot=(-.25, 0, .1))
        m.ell((0.0, -.325, .445), (.025, .01, .025), RED, 8, 5)
        return m

    @asset('ocell', .2, .3, angle=70)
    def ocell():
        """Small bird without wings, for the flocks; painted by the game."""
        m = M()
        G = H('#F4F4F4', .6)
        m.ell((0, .01, .13), (.085, .14, .09), G, 9, 7)
        m.ell((0, -.11, .22), (.06, .065, .06), G, 8, 6)
        m.tube([(0, .11, .13), (0, .25, .12)], [.05, .02], G, 6, 2, flat=1.7)
        m.tube([(0, -.16, .215), (0, -.22, .205)], [.018, .004], H('#FFB347', .5), 5, 2)
        for s in (1, -1):
            m.ell((s * .035, -.155, .235), .013, BLACK, 5, 4)
        return m

    @asset('ales', .2, .1, ground=False, angle=80)
    def ales():
        """Both wings, raised: scaling z turns them up and down."""
        m = M()
        G = H('#FFFFFF', .6)
        for s in (1, -1):
            m.add([(s * .05, -.07, .15), (s * .05, .08, .15), (s * .24, .10, .30), (s * .22, -.06, .29), (s * .42, .10, .40)], [[0, 1, 2, 3], [3, 2, 4], [3, 2, 1, 0], [4, 2, 3]], G)
        return m

    # ================================================================= LA FIRA
    @asset('roda', .8, .35, angle=45)
    def roda():
        """Legs of the big wheel; its axis at z 11.2."""
        m = M()
        for y in (-1.35, 1.35):
            for s in (1, -1):
                m.cap((s * 4.3, y * 1.9, -.1), (s * .25, y, 11.1), .22, .16, WHITE, 8)
                m.box((s * 4.3, y * 1.9, .15), (1.2, 1.0, .5), H('#3A5FA8', .5), .1)
            m.cap((-2.35, y * 1.5, 4.9), (2.35, y * 1.5, 4.9), .12, .12, WHITE, 8)
            m.lathe([(.62, -.1), (.62, .1), (.3, .18)], GOLD, (0, y * 1.06, 11.2), 16, rot=(math.pi / 2 * (1 if y < 0 else -1), 0, 0))
        m.cap((0, -1.4, 11.2), (0, 1.4, 11.2), .28, .28, H('#3A5FA8', .5), 12)
        # platform to get on, in front
        m.box((0, -.2, .28), (4.4, 2.6, .56), W1, .08)
        for k in range(3):
            m.box((0, -1.75 - k * .42, .42 - k * .15), (2.6, .44, .28), W3, .05)
        return m

    @asset('roda_gira', .5, .2, ground=False, angle=45)
    def roda_gira():
        """The wheel itself around its axis, radius 8.4, with ten places."""
        m, e = M(), M()
        for y in (-.95, .95):
            m.torus((0, y, 0), 8.4, .11, H('#F0484E', .35), 60, 6, rot=(math.pi / 2, 0, 0))
            m.torus((0, y, 0), 5.0, .08, WHITE, 40, 6, rot=(math.pi / 2, 0, 0))
            for i in range(10):
                a = TAU * i / 10
                m.cap((0, y, 0), (math.sin(a) * 8.4, y, math.cos(a) * 8.4), .07, .07, WHITE, 5)
                b = a + TAU / 20
                e.ell((math.sin(b) * 8.4, y * 1.12, math.cos(b) * 8.4), .16, H('#FFE58A', .2), 7, 5)
                m.ell((math.sin(b) * 5.0, y * 1.06, math.cos(b) * 5.0), .15, JOIA[i % 8], 7, 5)
            m.poly([((1.5 if k % 2 else .7) * math.sin(math.pi * k / 8), (1.5 if k % 2 else .7) * math.cos(math.pi * k / 8)) for k in range(16)], .16, GOLD, (0, y * 1.1, 0), bevel=.04)
        for i in range(10):
            a = TAU * i / 10
            m.cap((math.sin(a) * 8.4, -.98, math.cos(a) * 8.4), (math.sin(a) * 8.4, .98, math.cos(a) * 8.4), .07, .07, STEEL, 6)
        return m, e

    @asset('cabina', .5, .4, ground=False, angle=45)
    def cabina():
        """Hangs from z 0, its floor at -2.15. White parts are tinted by the game."""
        m = M()
        W = H('#FFFFFF', .35)
        m.lathe([(.02, -.1), (.35, -.14), (.95, -.42), (1.0, -.5), (.9, -.5)], W, seg=16)
        m.ell((0, 0, -.08), .12, GOLD, 10, 7)
        for i in range(4):
            a = TAU * (i + .5) / 4
            m.cap((math.cos(a) * .82, math.sin(a) * .82, -.48), (math.cos(a) * .82, math.sin(a) * .82, -1.5), .035, .035, GOLD, 6)
        m.lathe([(.02, -2.2), (.55, -2.2), (.82, -2.02), (.92, -1.75), (.94, -1.46), (.99, -1.42), (.99, -1.36), (.90, -1.36), (.86, -1.75), (.5, -2.06), (.02, -2.08)], W, seg=18)
        m.torus((0, 0, -1.62), .95, .035, GOLD, 18, 5)
        return m

    @asset('carrusel', .8, .4, angle=45)
    def carrusel():
        """Turning part: floor at z .5, radius 4.4, eight poles at 3.1."""
        m, e = M(), M()
        m.lathe([(4.5, .12), (4.55, .3), (4.5, .5), (.02, .5)], lambda q: mix(W3, W1, .5 + .5 * math.sin(math.atan2(q.y, q.x) * 24)), seg=48)
        m.lathe([(4.57, .16), (4.60, .30), (4.57, .44)], lambda q: PINK if int(math.atan2(q.y, q.x) / TAU * 24 + 24) % 2 else WHITE, seg=48)
        m.lathe([(1.15, .5), (1.15, .8), (1.0, .9), (1.0, 3.5), (1.2, 3.7)], lambda q: JOIA[int((math.atan2(q.y, q.x) / TAU + .5) * 7.99) * 2 % 8] if .95 < q.z < 3.4 else GOLD, seg=16)
        for i in range(8):
            a = TAU * (i + .5) / 8
            m.box((math.cos(a) * 1.02, math.sin(a) * 1.02, 2.2), (.05, .5, 1.5), H('#CFE9F5', .08), .02, rot=(0, 0, a))
            b = TAU * i / 8
            m.cap((math.cos(b) * 3.1, math.sin(b) * 3.1, .5), (math.cos(b) * 3.1, math.sin(b) * 3.1, 4.0), .045, .045, GOLD, 7)
        m.lathe([(4.7, 3.9), (4.75, 4.1), (3.0, 5.0), (1.2, 5.9), (.3, 6.5), (.02, 6.6)], lambda q: JOIA[6] if int(math.atan2(q.y, q.x) / TAU * 16 + 16.001) % 2 else WHITE, seg=48)
        m.lathe([(4.72, 3.95), (4.6, 3.9), (.5, 3.9)], W3, seg=32)
        for i in range(16):
            a = TAU * (i + .5) / 16
            m.ell((math.cos(a) * 4.72, math.sin(a) * 4.72, 3.86), (.46, .46, .26), GOLD if i % 2 else JOIA[6], 8, 6)
            e.ell((math.cos(a + TAU / 32) * 4.80, math.sin(a + TAU / 32) * 4.80, 4.08), .10, H('#FFF0B8', .2), 7, 5)
        m.ell((0, 0, 6.8), .26, GOLD, 12, 8)
        m.cap((0, 0, 6.9), (0, 0, 7.8), .04, .03, GOLD, 6)
        m.poly([(0, 0), (.9, .22), (0, .46)], .04, RED, (.04, 0, 7.3))
        return m, e

    @asset('cavallet', .35, .45, ground=False, angle=80)
    def cavallet():
        """Merry-go-round horse: the saddle at z 0. White coat, tinted by the game on the saddle cloth only."""
        m, b = M(), M()
        W, MN = H('#FFF8EE', .35), H('#FFC94A', .5)
        b.ell((0, .02, -.26), (.21, .46, .24), W, 24, 16)
        b.tube([(0, -.30, -.16), (0, -.46, .14), (0, -.50, .36)], [.20, .15, .11], W, 14, 8)
        b.tube([(0, -.46, .42), (0, -.66, .30), (0, -.76, .22)], [.125, .10, .07], W, 14, 7)
        for s in (1, -1):
            b.tube([(s * .12, -.26, -.36), (s * .13, -.48, -.52), (s * .13, -.42, -.80)], [.10, .065, .05], W, 9, 7)
            b.tube([(s * .12, .34, -.36), (s * .13, .48, -.58), (s * .13, .66, -.78)], [.11, .065, .05], W, 9, 7)
            b.tube([(s * .06, -.44, .50), (s * .07, -.44, .62)], [.04, .01], W, 7, 3)
        m.join(fuse(b, .024, 1100, 3))
        for s in (1, -1):
            m.ell((s * .13, -.42, -.83), (.06, .08, .05), GOLD, 8, 6)
            m.ell((s * .13, .69, -.81), (.06, .08, .05), GOLD, 8, 6)
            m.ell((s * .115, -.56, .42), (.018, .028, .034), BLACK, 7, 5)
        m.tube([(0, -.42, .60), (0, -.32, .42), (0, -.22, .14), (0, -.20, .0)], [.03, .085, .08, .03], MN, 8, 8, flat=.55)
        m.tube([(0, .46, -.12), (0, .66, -.18), (0, .72, -.50)], [.05, .09, .02], MN, 8, 7)
        m.ell((0, .04, -.06), (.20, .24, .10), RED, 14, 8)
        m.torus((0, -.28, -.16), .215, .025, BLUE, 16, 5, rot=(.9, 0, 0))
        return m

    @asset('vagoneta', .4, .5, angle=45)
    def vagoneta():
        """Car of the roller coaster, 2.1 m long; the seat at z .55."""
        m = M()
        C, D = H('#FFFFFF', .28), H('#2C3550', .5)
        m.box((0, 0, .22), (1.1, 1.95, .22), D, .05)
        for s in (1, -1):
            m.box((s * .52, .05, .62), (.12, 1.8, .66), C, .06)
            m.box((s * .59, .05, .60), (.03, 1.5, .14), GOLD, .01, seg=1)
            for y in (-.62, .66):
                m.lathe([(.02, -.06), (.17, -.06), (.17, .06), (.02, .06)], STEEL, (s * .50, y, .10), 12, rot=(0, math.pi / 2, 0))
        m.ell((0, -.86, .50), (.56, .34, .40), C, 18, 10)
        m.box((0, .92, .78), (1.02, .16, 1.0), C, .07)
        m.box((0, .28, .48), (.92, .9, .16), RED, .06)
        m.box((0, .74, .86), (.90, .18, .74), RED, .07)
        m.cap((-.42, -.30, .98), (.42, -.30, .98), .045, .045, GOLD, 8)
        return m

    @asset('estacio_rus', .8, .4, angle=45)
    def estacio_rus():
        """Roof and platform beside the track; the rails pass at x 0 along Y."""
        m, e = M(), M()
        m.box((2.35, 0, .35), (2.5, 8.0, .7), W1, .06)
        for k in range(3):
            m.box((3.8 + k * .42, 0, .52 - k * .18), (.46, 2.4, .32), W3, .04)
        for x in (-1.7, 3.3):
            for y in (-3.6, 3.6):
                m.cap((x, y, 0), (x, y, 3.9), .12, .12, WHITE, 8)
        cs = (JOIA[0], WHITE)
        for k in range(10):
            y = -4.05 + k * .9
            for s in (1, -1):
                m.box((.8 + s * 1.5, y, 4.45), (3.3, .9, .12), cs[k % 2], .02, rot=(0, s * .35, 0), seg=1)
        for s in (1, -1):
            m.poly([(-2.9, 3.9), (2.9, 3.9), (0, 5.0)], .12, H('#FFD83D', .4), (.8, s * 4.05, 0))
            e.ell((.8, s * 4.15, 4.35), (.3, .08, .3), H('#FFF0B8', .2), 12, 8)
        return m, e

    # ================================================================= BARCELONA
    @asset('temple', 1.4, .5, angle=45, rays=16)
    def temple():
        """Towers that climb to the sky, as in the great temple of the city. 19 m high, 12 wide."""
        m, e = M(), M()
        S0, S1 = H('#B8936A', .85), H('#E8CFA2', .85)

        def torre(x, y, h, r, c):
            prof = [(r * 1.02, 0), (r, h * .35), (r * .88, h * .6), (r * .62, h * .8), (r * .34, h * .92), (r * .16, h * .97)]
            m.lathe(prof, lambda q: mix(S0, S1, .5 + .5 * math.sin(math.atan2(q.y - y, q.x - x) * 8) * .6 + .2 * noise.noise(q)), (x, y, 0), 16)
            for k in range(7):  # tall windows in a spiral
                for j in range(8):
                    a = TAU * j / 8 + .39
                    z = h * (.36 + k * .065)
                    rr = lerp_list([r, r * .88, r * .62], max(0, (z / h - .35) / .45)) * .99
                    m.box((x + math.cos(a) * rr, y + math.sin(a) * rr, z), (.10, .16 * r, h * .038), H('#5C4431', .9), .02, rot=(0, 0, a), seg=1)
            m.ell((x, y, h * .975), r * .26, JOIA[c], 10, 7)
            for a in range(4):
                m.ell((x + math.cos(a * 1.571) * r * .30, y + math.sin(a * 1.571) * r * .30, h * 1.0), r * .11, WHITE, 7, 5)
            m.cap((x, y, h * .97), (x, y, h * 1.045), r * .10, r * .03, GOLD, 6)
        for x, y, h, r, c in ((-4.3, -1.4, 14.5, 1.15, 2), (-1.65, -1.9, 17.8, 1.25, 0), (1.65, -1.9, 17.8, 1.25, 4), (4.3, -1.4, 14.5, 1.15, 3), (0, 3.0, 19.2, 1.7, 5)):
            torre(x, y, h, r, c)
        m.box((0, 2.2, 2.9), (9.6, 7.4, 5.9), lambda q: mix(S0, S1, .5 + .6 * noise.noise(q * .6)), .2)
        for s in (1, -1):
            m.poly([(-4.8, 5.8), (4.8, 5.8), (0, 8.4)], 7.0, S1, (0, 2.2, 0))
            for k in range(3):
                e.poly([(-.42, 0), (.42, 0), (.42, 1.9), (0, 2.6), (-.42, 1.9)], .06, [H('#FF8A4A', .2), H('#FFD34A', .2), H('#4AB8E8', .2)][k], (s * 4.83, .1 + k * 2.1, 2.2), rot=(0, 0, math.pi / 2))
        # three doors with pointed gables
        for x, w, h in ((-3.0, 1.0, 3.4), (0, 1.35, 4.4), (3.0, 1.0, 3.4)):
            m.poly([(-w * 1.25, 0), (w * 1.25, 0), (w * 1.1, h * .9), (0, h * 1.75), (-w * 1.1, h * .9)], .9, S1, (x, -2.9, 0), bevel=.06)
            m.poly([(-w * .8, 0), (w * .8, 0), (w * .72, h * .7), (0, h * 1.12), (-w * .72, h * .7)], .2, H('#4E3626', .8), (x, -3.32, 0))
            e.ell((x, -3.42, h * 1.28), (.26, .06, .26), H('#FFE08A', .2), 10, 7)
        return m, e

    def casa(seed, pal, trim, roof):
        m, e = M(), M()
        W, D, h = 6.4, 5.0, 8.6
        wall = H(pal, .7)
        m.box((0, 0, h / 2), (W, D, h), lambda q: trencadis(q, 2.2) if seed == 1 and q.z > 3.1 and noise.noise(q * .7) > .12 else mix(wall, WHITE, .18 + .25 * noise.noise(q * .8)), .12)
        m.box((0, 0, 2.95), (W + .2, D + .2, .22), H(trim, .6), .06)
        # wavy roof
        for k in range(13):
            x = -3.2 + k * .533
            m.ell((x, 0, h + .18 + .45 * math.sin(k * .52)), (.42, D / 2 + .2, .36), mix(JOIA[roof], JOIA[(roof + 1) % 8], k / 12), 10, 6)
        for s in (1, -1):
            f = s * (D / 2)
            for x in (-2.1, 0, 2.1):
                m.poly([(-.72, 0), (.72, 0), (.72, 1.7), (.45, 2.15), (0, 2.3), (-.45, 2.15), (-.72, 1.7)], .10, H('#5A3B26', .6) if x == 0 else H('#39424F', .2), (x, f, .12))
                for z in (3.7, 6.2):
                    m.poly([(-.66, 0), (.66, 0), (.66, 1.25), (.4, 1.6), (0, 1.7), (-.4, 1.6), (-.66, 1.25)], .12, WHITE, (x, f, z))
                    e.poly([(-.50, .1), (.50, .1), (.50, 1.2), (.3, 1.45), (0, 1.53), (-.3, 1.45), (-.50, 1.2)], .17, H('#FFE3A0', .3), (x, f, z))
                    # bone balcony
                    m.ell((x, f + s * .30, z + .02), (.82, .42, .16), H(trim, .5), 14, 7)
                    m.torus((x, f + s * .28, z + .52), .68, .035, H('#39424F', .4), 14, 5, sy=.62)
                    for a in range(7):
                        t = math.pi * a / 6
                        q = (x + math.cos(t) * .68, f + s * (.28 + math.sin(t) * .42))
                        m.cap((*q, z + .05), (*q, z + .52), .022, .022, H('#39424F', .4), 4)
        m.lathe([(.5, h), (.55, h + 1.2), (.3, h + 1.7), (.5, h + 2.0), (.05, h + 2.7)], lambda q: trencadis(q, 3), (1.9, .6, 0), 12)
        return m, e

    @asset('casabcn1', .7, .5, angle=45, rays=16)
    def casabcn1():
        return casa(1, '#9CC7C4', '#F2E3C0', 4)

    @asset('casabcn2', .7, .5, angle=45, rays=16)
    def casabcn2():
        return casa(2, '#F0B48C', '#FFF3DC', 2)

    @asset('drac', .4, .45, angle=70)
    def drac():
        """Salamander covered with broken tiles, on its fountain. Its mouth at (0, -1.45, .72)."""
        m, b = M(), M()
        b.tube([(0, 1.5, .55), (.25, 1.05, .6), (0, .3, .72), (0, -.4, .80), (0, -.8, .86)], [.12, .26, .40, .36, .25], WHITE, 18, 20)
        b.tube([(0, 1.45, .55), (-.35, 1.85, .5), (-.75, 1.75, .55), (-.72, 1.4, .62)], [.15, .11, .07, .03], WHITE, 12, 12)
        b.ell((0, -1.02, .88), (.33, .40, .24), WHITE, 22, 14)
        for s in (1, -1):
            b.ell((s * .18, -1.0, 1.08), (.10, .11, .10), WHITE, 12, 8)
            for y in (-.45, .45):
                b.tube([(s * .30, y, .72), (s * .64, y - .05, .74), (s * .78, y - .18, .46)], [.15, .12, .09], WHITE, 10, 8)
        m.join(fuse(b, .04, 3400, 3, paint=lambda p, n: trencadis(p, 4.2)))
        for s in (1, -1):
            for y in (-.45, .45):
                for a in (-.5, 0, .5):
                    m.ell((s * .80 + math.sin(a) * .12, y - .26 - math.cos(a) * .10, .42), (.04, .12, .035), JOIA[2], 7, 5, rot=(0, 0, a))
            m.ell((s * .20, -1.08, 1.10), (.055, .05, .06), WHITE, 9, 6)
            m.ell((s * .205, -1.12, 1.10), (.032, .03, .04), BLACK, 8, 6)
        for k in range(8):
            m.ell((0, -.55 + k * .24, 1.20 - .035 * k), (.05, .09, .09), JOIA[k % 8], 8, 6)
        m.ell((0, -1.36, .80), (.10, .07, .045), H('#8A2230', .5), 10, 6)
        # fountain
        m.lathe([(1.5, 0), (1.5, .32), (1.32, .38), (1.25, .26), (.02, .22)], lambda q: trencadis(q, 2.6) if q.z > .05 else WHITE, (0, .1, 0), 30)
        return m

    @asset('banc_trencadis', .4, .45, angle=60)
    def banc():
        """Curved bench, 6 m, open to the front."""
        m = M()
        n = 26
        vs, fs = [], []
        prof = [(0, 0), (.0, .42), (.5, .46), (.62, 1.0), (.78, 1.06), (.86, .98), (.80, 0)]
        for i in range(n + 1):
            u = i / n * 2 - 1
            a = u * 1.1
            r = 2.9 + .22 * math.sin(u * 7)
            c = Vector((math.sin(a), math.cos(a), 0))
            for (d, z) in prof:
                vs.append(c * (r + d) + Vector((0, -2.9, z)))
        k = len(prof)
        for i in range(n):
            for j in range(k - 1):
                fs.append([i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j])
        fs += [list(range(k)), [n * k + j for j in range(k)][::-1]]
        bm = bmesh.new()
        q = [bm.verts.new(v) for v in vs]
        for f in fs:
            bm.faces.new([q[i] for i in f])
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
        return m.bm(bm, lambda p: trencadis(p, 3.0) if p.z > .47 else H('#F7EFDF', .5))

    def gegants(robe, trim, hair, queen):
        m, b = M(), M()
        R, T, SK, HR = H(robe, .6), H(trim, .35), H('#F0B98E', .55), H(hair, .7)
        m.lathe([(1.0, .15), (1.05, .25), (.86, 1.3), (.66, 2.2), (.58, 2.75), (.42, 2.95), (.2, 3.0)], lambda q: T if q.z < .42 else mix(R, mix(R, BLACK, .35), smooth(.3, 1, .5 + .5 * math.sin(math.atan2(q.y, q.x) * 14)) * smooth(2.4, 1.2, q.z)), seg=42, wob=lambda p, z: 1 + .035 * math.cos(14 * p) * smooth(2.6, 1, z))
        m.lathe([(.60, 2.02), (.68, 2.06), (.70, 2.18), (.60, 2.22)], T, seg=28)
        b.ell((0, 0, 3.38), (.36, .36, .42), SK, 28, 20)
        b.cap((0, 0, 2.8), (0, 0, 3.15), .19, .17, SK, 12)
        b.ell((0, -.37, 3.33), (.06, .08, .08), SK, 12, 8)
        m.join(fuse(b, .03, 900, 3))
        for s in (1, -1):
            m.tube([(s * .52, .02, 2.78), (s * .82, -.05, 2.35), (s * .68, -.38, 2.05)], [.19, .16, .12], R, 12, 9)
            m.ell((s * .64, -.45, 2.0), .12, SK, 10, 8)
            m.ell((s * .22, -.315, 3.25), (.07, .03, .05), H('#F08A7A', .5), 9, 6)
            m.tube([(s * .07, -.355, 3.57), (s * .14, -.365, 3.61), (s * .21, -.33, 3.57)], [.015, .022, .012], HR, 6, 5)
        eyes(m, (0, -.325, 3.46), .135, .055)
        m.tube([(-.11, -.345, 3.19), (0, -.365, 3.155), (.11, -.345, 3.19)], [.018, .026, .018], H('#B23A3A', .4), 8, 6)
        if queen:
            m.ell((0, .10, 3.48), (.42, .36, .42), HR, 20, 14, deform=lambda v: Vector((v.x, max(v.y, -.35 if v.z < .55 else -1), v.z)))
            for s in (1, -1):
                m.tube([(s * .36, .05, 3.3), (s * .42, -.02, 2.9), (s * .36, -.16, 2.55)], [.13, .11, .05], HR, 9, 7)
            m.ell((.60, -.52, 2.16), (.16, .16, .14), PINK, 10, 7)
            for k in range(5):
                m.ell((.60 + math.cos(k * 1.257) * .15, -.54 + math.sin(k * 1.257) * .12, 2.24), .075, JOIA[k], 7, 5)
        else:
            m.ell((0, .09, 3.50), (.40, .36, .38), HR, 20, 12, deform=lambda v: Vector((v.x, max(v.y, -.2 if v.z < .5 else -1), v.z)))
            m.ell((0, -.20, 3.06), (.27, .20, .20), HR, 16, 10)
            m.cap((-.62, -.52, 1.75), (-.62, -.52, 2.75), .04, .04, GOLD, 7)
            m.ell((-.62, -.52, 2.82), .11, GOLD, 9, 7)
        m.lathe([(.37, 3.70), (.40, 3.72), (.42, 3.86), (.36, 3.84)], GOLD, seg=20)
        for k in range(8):
            a = TAU * k / 8
            m.cap((math.cos(a) * .40, math.sin(a) * .40, 3.84), (math.cos(a) * .45, math.sin(a) * .45, 4.06), .05, .015, GOLD, 6)
            m.ell((math.cos(a) * .46, math.sin(a) * .46, 4.07), .035, JOIA[k], 6, 5)
        return m

    @asset('gegant', .5, .4, angle=60)
    def gegant():
        return gegants('#3A5FA8', '#F7B92E', '#4A2C1C', False)

    @asset('geganta', .5, .4, angle=60)
    def geganta():
        return gegants('#C93A5B', '#FFE3A0', '#8A4A20', True)

    @asset('casteller', .2, .4, angle=80)
    def casteller():
        """1.12 m to the shoulders of the next one; the shirt is white and the game tints it."""
        m = M()
        T, SK, SH = H('#F2F0EA', .7), H('#EDB88C', .55), H('#FFFFFF', .6)
        for s in (1, -1):
            m.cap((s * .09, 0, .05), (s * .075, 0, .56), .065, .085, T, 8)
            m.ell((s * .09, -.03, .035), (.055, .09, .035), SK, 8, 5)
            m.tube([(s * .17, 0, 1.00), (s * .30, -.03, 1.14), (s * .22, -.10, 1.32)], [.06, .05, .04], SH, 8, 6)
            m.ell((s * .21, -.11, 1.35), .045, SK, 7, 5)
        m.lathe([(.13, .50), (.155, .56), (.15, .70), (.13, .72)], BLACK, seg=12)
        m.lathe([(.14, .70), (.18, .88), (.17, 1.02), (.07, 1.10)], SH, seg=12)
        m.ell((0, 0, 1.24), (.135, .135, .15), SK, 14, 10)
        m.ell((0, .03, 1.30), (.145, .135, .12), H('#4A2C1C', .7), 12, 7)
        m.lathe([(.143, 1.27), (.148, 1.30), (.143, 1.33)], H('#E8434A', .6), seg=14)
        for s in (1, -1):
            m.ell((s * .05, -.125, 1.235), (.018, .012, .024), BLACK, 6, 5)
        return m

    @asset('porteria', .3, .3, angle=45)
    def porteria():
        """Small football goal: 5 m wide and 2.3 high, open to the front."""
        m = M()
        for s in (1, -1):
            m.cap((s * 2.5, 0, 0), (s * 2.5, 0, 2.3), .09, .09, WHITE, 10)
            m.cap((s * 2.5, 0, 2.3), (s * 2.5, 1.5, 0), .05, .05, WHITE, 7)
            m.cap((s * 2.5, 0, .03), (s * 2.5, 1.5, .03), .05, .05, WHITE, 6)
        m.cap((-2.55, 0, 2.3), (2.55, 0, 2.3), .09, .09, WHITE, 10)
        m.cap((-2.5, 1.5, .03), (2.5, 1.5, .03), .05, .05, WHITE, 6)
        N = H('#E8EEF5', .8)
        for k in range(13):
            x = -2.4 + k * .4
            m.tube([(x, .02, 2.28), (x, 1.5, .03)], [.012, .012], N, 3, 1, cap=False, straight=True)
        for k in range(7):
            t = (k + .5) / 7
            m.tube([(-2.5, 1.5 * t, 2.3 * (1 - t)), (2.5, 1.5 * t, 2.3 * (1 - t))], [.012, .012], N, 3, 1, cap=False, straight=True)
        return m

    @asset('gronxador', .4, .4, angle=45)
    def gronxador():
        """Frame of the swing: bar at z 2.9. The seat is another piece."""
        m = M()
        for s in (1, -1):
            for y in (-1, 1):
                m.cap((s * 1.5, y * 1.0, -.05), (s * 1.3, 0, 2.95), .09, .075, JOIA[4] if s > 0 else JOIA[6], 9)
            m.cap((s * 1.43, -.66, 1.0), (s * 1.43, .66, 1.0), .05, .05, WHITE, 7)
        m.cap((-1.5, 0, 2.95), (1.5, 0, 2.95), .09, .09, JOIA[2], 10)
        for s in (1, -1):
            m.ell((s * 1.5, 0, 2.95), .15, RED, 10, 8)
        return m

    @asset('seient', .2, .3, ground=False, angle=45)
    def seient():
        """Hangs from z 0; the board at -2.3."""
        m = M()
        for s in (1, -1):
            m.cap((s * .34, 0, -.05), (s * .34, 0, -2.28), .018, .018, H('#E8DCC0', .8), 5)
        m.box((0, 0, -2.3), (.86, .38, .07), W3, .03)
        return m

    @asset('canut', .2, .45, angle=45)
    def canut():
        """Old needle case where the minairons live, on a stump."""
        m, e = M(), M()
        m.lathe([(.48, 0), (.42, .12), (.38, .5), (.36, .52), (.02, .52)], lambda q: mix(W2, W3, .5 + .5 * math.sin(q.length * 40)) if q.z > .51 else W2, seg=18)
        for k in range(4):
            a = k * 1.57 + .4
            m.tube([(math.cos(a) * .34, math.sin(a) * .34, .25), (math.cos(a) * .62, math.sin(a) * .62, .02)], [.13, .05], W2, 8, 4)
        m.cap((-.24, 0, .68), (.16, 0, .68), .13, .13, H('#E0B36A', .4), 14)
        m.cap((.17, 0, .68), (.27, 0, .68), .145, .145, H('#B23A3A', .4), 14)
        for x in (-.2, -.02):
            m.torus((x, 0, .68), .135, .018, GOLD, 16, 5, rot=(0, math.pi / 2, 0))
        e.ell((-.02, -.13, .72), (.045, .02, .045), H('#FFF0A0', .2), 8, 6)
        return m, e

    @asset('minairo', .1, .35, angle=80)
    def minairo():
        """Tiny helper with a pointed cap, .42 m; the cap and coat are tinted."""
        m = M()
        C, SK = H('#FFFFFF', .6), H('#F2BE93', .55)
        m.lathe([(.10, .05), (.105, .10), (.06, .22)], C, seg=9)
        m.ell((0, -.01, .25), (.062, .06, .058), SK, 9, 7)
        m.lathe([(.07, .275), (.05, .33), (.012, .42)], C, seg=9)
        m.ell((0, -.055, .215), (.045, .03, .045), WHITE, 7, 5)
        for s in (1, -1):
            m.ell((s * .045, -.03, .025), (.03, .05, .025), W2, 6, 5)
            m.ell((s * .024, -.06, .265), .010, BLACK, 5, 4)
        return m

    @asset('anella_or', .2, .1, ground=False, angle=70)
    def anella_or():
        m = M()
        m.torus((0, 0, 0), .34, .07, GOLD, 24, 8, rot=(math.pi / 2, 0, 0))
        m.cap((0, 0, .36), (0, 0, .62), .03, .03, RED, 6)
        return m

    @asset('quiosc', .6, .45, angle=45)
    def quiosc():
        """Sweet stall of the fair."""
        m, e = M(), M()
        m.box((0, 0, .55), (2.6, 1.7, 1.1), WHITE, .06)
        for k in range(7):
            m.box((-1.11 + k * .37, -.86, .55), (.18, .05, .9), JOIA[6], .02, seg=1)
        m.box((0, -.08, 1.14), (2.9, 2.0, .12), W3, .04)
        for x in (-1.2, 1.2):
            for y in (-.75, .75):
                m.cap((x, y, 1.1), (x, y, 2.5), .05, .05, GOLD, 7)
        m.box((0, .78, 1.9), (2.5, .08, 1.3), H('#FFE7B8', .6), .02)
        for k in range(8):
            m.box((-1.31 + k * .375, -.05, 2.72), (.37, 2.5, .10), (JOIA[6], WHITE)[k % 2], .03, rot=(.16, 0, 0), seg=1)
        for k, c in enumerate((PINK, H('#FFF1C9', .8), BLUE)):  # candy floss
            x = -.8 + k * .75
            m.cap((x, -.5, 1.2), (x, -.5, 1.55), .02, .02, WHITE, 5)
            m.ell((x, -.5, 1.78), (.22, .22, .26), c, 12, 9, deform=lambda v: v * (1 + .12 * noise.noise(v * 3)))
        for k in range(5):
            e.ell((-1.1 + k * .55, -1.24, 2.50), .09, H('#FFF0B8', .2), 7, 5)
        return m, e
