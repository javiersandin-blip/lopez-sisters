"""L'acampada al bosc de la Garrotxa: tenda, foguera, troncs, fanalets i manta. Es construeix amb GLB=colla (vegeu mon.py).

Front = -Y. What burns or shines goes in the glowing part; the flames themselves are drawn by the game.
"""
from kit import *
from terres import H, WHITE, BLACK, GOLD, RED, PINK, BLUE, STEEL, W1, W2, W3

NAMES = ('tenda', 'foguera', 'tronc', 'farolet', 'garlanda', 'manta_estels', 'branca', 'llenya', 'pal_nuvol', 'nuvolet', 'rotol_acampada')
LOD = {'tenda': .3, 'foguera': .35, 'llenya': .3}


def models(asset):
    TELA, TELA2 = H('#F39A2D', .9), H('#FFC25C', .9)
    DINS, VORA = H('#FBE3B4', .95), H('#2F8F86', .85)
    ROCA = [H('#8C8A88', .95), H('#A6A29C', .95), H('#726F70', .95)]
    ESCORCA = lambda q: mix(W2, H('#5E3A24', .9), .5 + .5 * math.sin(math.atan2(q.y, q.z) * 9 + q.x * 4))

    @asset('tenda', .7, .5, angle=45)
    def tenda():
        """Ridge tent, open to the front: two sloping cloths with a little belly, flaps tied back, two beds."""
        m, e = M(), M()
        hx, L, h = 1.62, 1.45, 2.05
        n, k = 9, 8

        def cloth(off, col):
            vs, fs = [], []
            for s in (1, -1):
                b = len(vs)
                for i in range(n + 1):
                    for j in range(k + 1):
                        u, v = i / n, j / k
                        sag = .07 * math.sin(math.pi * u) * (1 - .3 * math.cos(v * TAU * 2))
                        x = s * (hx * u - sag - off)
                        vs.append((x, -L + 2 * L * v, h * (1 - u) ** .92 - sag * .4 - off * .7 + .02 - .05 * math.sin(math.pi * v) * (1 - u)))
                for i in range(n):
                    for j in range(k):
                        a = b + i * (k + 1) + j
                        q = [a, a + 1, a + k + 2, a + k + 1]
                        fs.append(q if (s < 0) == (off == 0) else q[::-1])
            m.add(vs, fs, col)
        cloth(0, lambda q: mix(TELA, TELA2, smooth(.1, .0, abs(abs(q.y) - .72) - .12)))
        cloth(.035, DINS)
        # back wall and hems
        for y, f in ((L - .01, 1), (L - .05, -1)):
            t = [(-hx + .05, y, .02), (hx - .05, y, .02), (0, y, h - .04)]
            m.add(t, [[0, 1, 2] if f < 0 else [2, 1, 0]], DINS if f < 0 else TELA)
        for s in (1, -1):
            for y in (-L, L):
                m.tube([(s * hx * u, y, h * (1 - u) ** .92 - .07 * .4 * math.sin(math.pi * u) + .01) for u in (0, .25, .5, .75, 1)], [.028, .028], VORA, 6, 10)
            m.cap((s * hx, -L, .02), (s * hx, L, .02), .026, .026, VORA, 6)
            # flaps, rolled and tied to each side
            m.tube([(s * .10, -L - .03, h - .16), (s * .78, -L - .08, .96), (s * 1.44, -L - .03, .10)], [.05, .10, .06], lambda q: mix(TELA2, DINS, .5 + .5 * math.sin(q.z * 40)), 8, 10)
            m.torus((s * .78, -L - .08, .96), .105, .022, VORA, 12, 6, rot=(0, s * .9, 0))
            # ropes and pegs
            for y in (-L, L):
                m.cap((s * hx * .5, y, h * .53), (s * (hx + .62), y * 1.14, .03), .010, .010, WHITE, 4)
                m.cap((s * (hx + .60), y * 1.14, .0), (s * (hx + .68), y * 1.15, .16), .020, .024, GOLD, 6)
            m.cap((0, s * (L + .02), 0), (0, s * (L + .02), h + .12), .032, .028, W3, 8)
            m.cap((0, s * L, h + .03), (0, s * (L + .78), .03), .010, .010, WHITE, 4)
        m.tube([(0, -L - .03, h), (0, 0, h - .05), (0, L + .03, h)], [.032, .032], VORA, 7, 10)
        # floor, two mats with their sleeping bags, and cushions
        m.box((0, 0, .025), (2 * hx - .12, 2 * L - .06, .05), H('#3D7E78', .95), 0)
        for s, c, c2 in ((1, H('#F0479F', .85), H('#FF9CCB', .85)), (-1, H('#8E6BE0', .85), H('#C3ACF4', .85))):
            m.box((s * .60, .06, .11), (.92, 2.45, .12), H('#5FB3E6', .9), .05)
            m.ell((s * .60, .30, .23), (.40, .96, .15), lambda q, c=c, c2=c2: mix(c, c2, .5 + .5 * math.cos(q.y * 17)), 18, 14)
            m.ell((s * .60, -.62, .25), (.36, .12, .10), c2, 14, 8)
            m.box((s * .60, -.94, .24), (.56, .32, .15), WHITE, .06)
        # lantern hanging from the ridge, and bunting
        m.cap((0, -.2, h - .06), (0, -.2, h - .32), .006, .006, BLACK, 4)
        e.ell((0, -.2, h - .42), (.075, .075, .095), H('#FFE2A0', .2), 12, 9)
        for z in (h - .33, h - .52):
            m.lathe([(.02, 0), (.065, .0), (.06, .03), (.02, .04)], VORA, (0, -.2, z - .01), 12)
        return m, e

    @asset('foguera', .4, .5, angle=45)
    def foguera():
        """Ring of stones, ashes and the logs leaning on each other."""
        m, e = M(), M()
        rnd = random.Random(4)
        m.lathe([(.60, 0), (.56, .035), (.30, .05), (.01, .055)], lambda q: mix(H('#4A4340', .95), H('#8F8880', .95), .5 + noise.noise(q * 6)), seg=24)
        for i in range(12):
            a = TAU * i / 12
            r = .125 + rnd.random() * .03
            m.ell((math.cos(a) * .66, math.sin(a) * .66, .075), (r, r * .9, r * .85), ROCA[i % 3], 10, 7, rot=(rnd.random(), rnd.random(), a), deform=lambda v, i=i: v * (1 + .16 * noise.noise(v * 1.7 + Vector((i, 0, 0)))))
        for i in range(7):
            a = TAU * i / 7 + .2
            p, q = Vector((math.cos(a) * .40, math.sin(a) * .40, .06)), Vector((-math.cos(a) * .05, -math.sin(a) * .05, .56))
            m.cap(p, q, .058, .046, lambda v: mix(H('#2B211D', .95), W2, smooth(.40, .10, v.z)), 8)
            m.cap(p - (q - p) * .02, p - (q - p) * .03, .05, .05, W3, 8)
        for i in range(9):
            a = TAU * i / 9
            e.ell((math.cos(a) * .17, math.sin(a) * .17, .07), (.055, .05, .035), H(('#FF7A2A', '#FFB13E', '#E8481E')[i % 3], .4), 7, 5)
        return m, e

    @asset('tronc', .3, .5, angle=45)
    def tronc():
        m = M()
        m.lathe([(.21, -.86), (.24, -.82), (.245, 0), (.235, .82), (.20, .86)], ESCORCA, (0, 0, .24), 18, rot=(0, math.pi / 2, 0))
        for s in (1, -1):
            for k, (r, c) in enumerate(((.185, W3), (.13, W1), (.07, W3))):
                m.lathe([(r, 0), (r, .006)], c, (s * (.861 + k * .005) - .003, 0, .24), 16, rot=(0, math.pi / 2, 0))
            m.cap((s * .55, -.20, .05), (s * .55, .20, .05), .07, .07, W2, 7)
        m.cap((.30, .05, .42), (.36, .10, .62), .05, .035, ESCORCA, 7)
        m.ell((.40, .11, .66), (.09, .06, .035), H('#79B34F', .9), 8, 5)
        for x in (-.4, -.12):
            m.ell((x, .19, .36), (.13, .06, .06), H('#6FA648', .95), 8, 5)
        return m

    @asset('farolet', .2, .4, angle=45)
    def farolet():
        m, e = M(), M()
        m.lathe([(.01, 0), (.105, 0), (.11, .03), (.085, .055), (.02, .06)], RED, seg=16)
        m.lathe([(.085, .25), (.09, .27), (.05, .33), (.03, .36), (.01, .365)], RED, seg=16)
        for i in range(4):
            a = TAU * i / 4 + .78
            m.cap((math.cos(a) * .085, math.sin(a) * .085, .05), (math.cos(a) * .078, math.sin(a) * .078, .26), .008, .008, GOLD, 5)
        m.tube([(-.085, 0, .27), (-.10, 0, .38), (0, 0, .47), (.10, 0, .38), (.085, 0, .27)], [.008, .008], STEEL, 6, 14)
        e.ell((0, 0, .15), (.062, .062, .085), H('#FFDD92', .2), 12, 8)
        return m, e

    @asset('garlanda', .1, .2, angle=45, ground=False)
    def garlanda():
        """Six metres of string with coloured bulbs, hanging between two posts of 2.6 m."""
        m, e = M(), M()
        z = lambda x: 2.05 + .55 * (x / 3) ** 2
        m.tube([(x, 0, z(x)) for x in [-3 + i * .5 for i in range(13)]], [.011, .011], BLACK, 4, 24)
        for s in (1, -1):
            m.cap((s * 3, 0, 0), (s * 3, 0, 2.68), .055, .045, W2, 8)
        cols = ('#FFD45A', '#FF7F9F', '#6FD3F2', '#9BE07A', '#FFB05A')
        for i in range(11):
            x = -2.6 + i * .52
            m.cap((x, 0, z(x)), (x, 0, z(x) - .06), .020, .022, BLACK, 6)
            e.ell((x, 0, z(x) - .115), (.045, .045, .062), H(cols[i % 5], .25), 8, 6)
        return m, e

    @asset('manta_estels', .2, .4, angle=45)
    def manta():
        """Picnic blanket to lie on, with two cushions at its head (+Y)."""
        m = M()
        A, B, C = H('#3E6FB8', .95), H('#F4EBDD', .95), H('#88A9DA', .95)
        n = 14
        vs = [((i / n - .5) * 2.7, (j / n - .5) * 2.3, .022 + .012 * math.sin(i * 1.7) * math.cos(j * 1.3) * (1 if 0 < i < n and 0 < j < n else 0)) for i in range(n + 1) for j in range(n + 1)]

        def col(q):
            i, j = math.floor((q.x / 2.7 + .5) * 7), math.floor((q.y / 2.3 + .5) * 7)
            return A if i % 2 and j % 2 else B if not i % 2 and not j % 2 else C
        m.add([(x, y, 0) for x, y, _ in vs] + vs, [[(n + 1) ** 2 + i * (n + 1) + j, (n + 1) ** 2 + (i + 1) * (n + 1) + j, (n + 1) ** 2 + (i + 1) * (n + 1) + j + 1, (n + 1) ** 2 + i * (n + 1) + j + 1] for i in range(n) for j in range(n)], col)
        for s, c in ((1, PINK), (-1, H('#A78BEA', .7))):
            m.box((s * .55, .86, .10), (.62, .40, .17), c, .075)
        return m

    @asset('branca', .1, .3, angle=45)
    def branca():
        m = M()
        m.tube([(-.42, 0, .05), (-.15, .04, .07), (.14, -.03, .06), (.42, .02, .05)], [.045, .042, .036, .022], ESCORCA, 7, 10)
        m.cap((.08, 0, .065), (.24, -.17, .10), .024, .012, ESCORCA, 6)
        m.cap((-.18, .03, .07), (-.06, .18, .09), .022, .010, ESCORCA, 6)
        m.ell((-.02, .20, .10), (.06, .035, .012), H('#8CBF58', .9), 7, 4, rot=(0, 0, .8))
        m.cap((-.425, 0, .05), (-.432, 0, .05), .036, .036, W3, 7)
        return m

    @asset('llenya', .3, .5, angle=45)
    def llenya():
        m = M()
        for s in (1, -1):
            m.cap((s * .78, 0, 0), (s * .78, 0, .98), .045, .04, W2, 7)
        for r in range(4):
            for c in range(6 - r % 2):
                x = -.60 + c * .24 + (r % 2) * .12
                k = (r * 7 + c * 3) % 3
                m.lathe([(.112, -.33 - .02 * k), (.112, .32)], (W2, H('#7A4B2D', .9), H('#8B5B38', .9))[k], (x, 0, .13 + r * .21), 9, rot=(-math.pi / 2, 0, 0))
                m.lathe([(.088, 0), (.088, .008)], (W3, W1, H('#E7BD84', .8))[k], (x, -.327 - .02 * k, .13 + r * .21), 9, rot=(math.pi / 2, 0, 0))
        return m

    @asset('pal_nuvol', .1, .2, angle=45, ground=False)
    def pal():
        """Long stick to roast with; held at the origin, points to -Y."""
        m = M()
        m.tube([(0, .16, -.03), (.01, -.4, .0), (-.01, -.85, .01), (0, -1.22, .0)], [.017, .015, .012, .006], ESCORCA, 6, 12)
        return m

    @asset('nuvolet', .1, .2, angle=50, ground=False)
    def nuvol():
        m = M()
        m.lathe([(.001, -.060), (.045, -.060), (.058, -.048), (.060, 0), (.058, .048), (.045, .060), (.001, .060)], WHITE, seg=16, rot=(math.pi / 2, 0, 0))
        return m

    @asset('rotol_acampada', .3, .4, angle=45)
    def rotol():
        """Wooden sign with a tent and a moon."""
        m = M()
        for s in (1, -1):
            m.cap((s * .55, .03, 0), (s * .55, .03, 1.45), .055, .05, W2, 8)
        m.box((0, -.03, 1.08), (1.44, .09, .78), W1, .03)
        m.box((0, -.08, 1.08), (1.28, .03, .62), H('#2C3F73', .85), .01)
        m.poly([(-.34, -.22), (.18, -.22), (-.08, .18)], .03, TELA, (0, -.10, 1.06))
        m.poly([(-.16, -.22), (.0, -.22), (-.08, .0)], .03, DINS, (0, -.112, 1.06))
        m.ell((.38, -.10, 1.22), (.10, .012, .10), H('#FFE9A8', .6), 14, 7)
        for x, z in ((-.46, 1.28), (.16, 1.30), (.50, 1.02), (.28, .96)):
            m.ell((x, -.10, z), (.018, .010, .018), WHITE, 6, 4)
        return m
