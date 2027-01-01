"""El parc d'atraccions clàssic, les bicis de la Garrotxa i les pedres del volcà. Front = -Y. Es construeix dins de terres.glb."""
from kit import *
from terres import H, WHITE, BLACK, GOLD, RED, PINK, BLUE, STEEL, W1, W2, W3, B0, B1, B2, ST0, ST1, ST2, JOIA

LLUM = H('#FFF0B8', .2)
CREMA = H('#FFF1DC', .45)
GR, GR2 = H('#9C2F26', .35), H('#D9483B', .35)
NAMES = ('portalada', 'avio', 'helix', 'torre_avio', 'cotxe_xoc', 'pista_xoc', 'mirall', 'automat', 'bici', 'bici_roda', 'bici_petita', 'aparcabicis', 'bomba', 'greda', 'colada', 'panell', 'plataforma', 'pal_tir', 'corriola', 'pont_corda', 'arc_av')
LOD = {'portalada': .3, 'pista_xoc': .4, 'mirall': .3, 'automat': .3, 'torre_avio': .4, 'colada': .4, 'plataforma': .4, 'arc_av': .3}


def scroll(m, c, r, s, col, w=.05):
    """Wrought iron curl on the plane of the front."""
    pts = [(c[0] + s * r * (1 - t) * math.cos(t * 7.5), c[1], c[2] + r * (1 - t) * math.sin(t * 7.5)) for t in [i / 9 for i in range(9)]]
    m.tube(pts, [w] * 8 + [w * .7], col, 6, 18)


def models(asset):
    @asset('portalada', .9, .45, angle=45)
    def portalada():
        """Old gate of the park: two little towers and an arch with bulbs. The way through is 5 m wide."""
        m, e = M(), M()
        for s in (1, -1):
            x = s * 3.4
            m.box((x, 0, .35), (1.7, 1.7, .7), ST0, .06)
            m.box((x, 0, 2.3), (1.36, 1.36, 3.3), CREMA, .05)
            for k in range(3):
                m.box((x, 0, 1.1 + k * 1.05), (1.42, 1.42, .09), GR2, .02, seg=1)
            m.box((x, -.70, 2.15), (.62, .06, 1.3), BLUE, .03)
            m.box((x, 0, 4.05), (1.72, 1.72, .22), GOLD, .05)
            m.lathe([(.80, 4.15), (.78, 4.5), (.55, 4.95), (.22, 5.35), (.10, 5.7), (.02, 6.1)], lambda q: (GR2, CREMA)[int((math.atan2(q.y, q.x) / TAU + .5) * 11.99) % 2], (x, 0, 0), 24)
            m.ell((x, 0, 6.12), .13, GOLD, 10, 8)
            for k in range(5):
                e.ell((x + (k - 2) * .34, -.9, 4.05), .07, LLUM, 7, 5)
            scroll(m, (s * 2.15, 0, 3.55), .5, -s, GR)
        n = 20
        for r, z, col, w in ((2.75, 3.25, GR, .13), (2.35, 3.25, GOLD, .07)):
            m.tube([(-r * math.cos(math.pi * i / n), 0, z + .62 * r * math.sin(math.pi * i / n)) for i in range(n + 1)], [w] * (n + 1), col, 8, 30)
        for i in range(13):
            a = math.pi * (i + .5) / 13
            e.ell((-2.56 * math.cos(a), -.16, 3.25 + .62 * 2.56 * math.sin(a)), .085, LLUM, 7, 5)
        # round sign with a star
        m.lathe([(.02, -.10), (.72, -.10), (.80, 0), (.72, .10), (.02, .10)], BLUE, (0, 0, 5.15), 28, rot=(math.pi / 2, 0, 0))
        m.torus((0, 0, 5.15), .78, .07, GOLD, 28, 7, rot=(math.pi / 2, 0, 0))
        st = [((.5 if i % 2 == 0 else .22) * math.sin(math.pi * i / 5), (.5 if i % 2 == 0 else .22) * math.cos(math.pi * i / 5)) for i in range(10)]
        m.poly(st, .08, H('#FFD83D', .3), (0, -.14, 5.15))
        return m, e

    @asset('avio', .5, .45, ground=False, angle=55)
    def avio():
        """Little red plane with two seats; the seat at z 0, 2.9 m long."""
        m, b = M(), M()
        b.ell((0, -.2, -.10), (.50, 1.05, .46), GR2, 26, 18)
        b.tube([(0, .5, -.06), (0, 1.15, .02), (0, 1.62, .10)], [.36, .22, .10], GR2, 16, 8)
        m.join(fuse(b, .03, 1300, 3, paint=lambda p, n: mix(GR2, CREMA, smooth(.05, .09, .12 - abs(p.z + .10)) * smooth(-.9, -.6, p.y))))
        m.lathe([(.02, -.05), (.44, -.05), (.48, .10), (.40, .22)], GOLD, (0, -1.16, -.10), 20, rot=(math.pi / 2, 0, 0))
        for s in (1, -1):
            m.box((s * 1.02, -.28, -.18), (1.5, .62, .08), GR2, .04, rot=(0, -s * .06, 0))
            m.box((s * 1.66, -.28, -.215), (.22, .64, .09), CREMA, .04, rot=(0, -s * .06, 0))
            m.box((s * .36, 1.46, .10), (.62, .34, .05), GR2, .03)
            m.cap((s * .28, -.45, -.40), (s * .42, -.45, -.66), .035, .035, STEEL, 6)
            m.lathe([(.02, -.05), (.15, -.05), (.15, .05), (.02, .05)], BLACK, (s * .44, -.45, -.68), 12, rot=(0, math.pi / 2, 0))
        m.poly([(1.28, .08), (1.72, .08), (1.74, .62), (1.56, .62)], .05, GR2, (0, 0, 0), rot=(0, 0, math.pi / 2))
        m.ell((0, -.02, .20), (.36, .62, .09), BLACK, 18, 8)
        m.torus((0, -.02, .25), .37, .045, W2, 22, 6, sy=1.68)
        m.box((0, -.56, .40), (.5, .03, .22), H('#CFE9F5', .08), .02, rot=(.4, 0, 0))
        return m

    @asset('helix', .2, .1, ground=False, angle=50)
    def helix():
        m = M()
        m.ell((0, 0, 0), (.11, .14, .11), GOLD, 12, 8)
        for s in (1, -1):
            m.box((0, -.02, s * .40), (.14, .03, .72), W1, .012, rot=(0, 0, s * .35))
        return m

    @asset('torre_avio', .8, .45, angle=45)
    def torre_avio():
        """Tower that holds the arm of the plane: the arm turns at z 4.2."""
        m, e = M(), M()
        m.lathe([(1.5, 0), (1.5, .35), (1.3, .5), (.02, .5)], ST1, seg=28)
        m.lathe([(.85, .5), (.62, 1.2), (.52, 2.6), (.52, 3.9), (.75, 4.0)], lambda q: (CREMA, GR2)[int((math.atan2(q.y, q.x) / TAU + .5 + q.z * .18) * 8) % 2], seg=32)
        m.lathe([(.78, 4.45), (.84, 4.55), (.6, 4.85), (.24, 5.1), (.02, 5.15)], GR, seg=24)
        m.cap((0, 0, 5.1), (0, 0, 5.8), .03, .02, GOLD, 6)
        m.ell((0, 0, 5.85), .12, GOLD, 10, 7)
        for k in range(10):
            a = TAU * k / 10
            e.ell((math.cos(a) * 1.44, math.sin(a) * 1.44, .48), .075, LLUM, 7, 5)
        return m, e

    @asset('cotxe_xoc', .35, .5, angle=50)
    def cotxe_xoc():
        """Bumper car, 1.9 m long; seat at z .42. White parts are tinted."""
        m, b = M(), M()
        W = H('#FFFFFF', .22)
        b.ell((0, -.05, .32), (.66, .88, .26), W, 26, 14)
        b.ell((0, -.50, .44), (.48, .42, .22), W, 20, 12)
        b.ell((0, .60, .58), (.50, .22, .34), W, 20, 12)
        m.join(fuse(b, .032, 1000, 3))
        m.torus((0, 0, .21), .78, .13, H('#2C2F3A', .7), 32, 9, sy=1.22)
        m.torus((0, 0, .21), .855, .045, GOLD, 32, 6, sy=1.2)
        m.box((0, .22, .48), (.78, .62, .14), RED, .06)
        m.box((0, .50, .74), (.76, .14, .46), RED, .06)
        m.cap((0, -.26, .55), (0, -.10, .76), .025, .025, STEEL, 6)
        m.torus((0, -.10, .77), .15, .024, BLACK, 16, 6, rot=(.75, 0, 0))
        for s in (1, -1):
            m.ell((s * .30, -.84, .48), (.10, .06, .10), LLUM, 10, 7)
        m.cap((0, .74, .7), (0, .74, 2.55), .022, .018, STEEL, 6)
        m.ell((0, .74, 2.58), .06, GOLD, 8, 6)
        return m

    @asset('pista_xoc', 1.0, .4, angle=45, rays=16)
    def pista_xoc():
        """Rink 12 by 8 m: floor at z .2, inside free 11.4 by 7.4."""
        m, e = M(), M()
        for i in range(8):
            for j in range(5):
                m.box((-5.25 + i * 1.5, -3.2 + j * 1.6, .10), (1.5, 1.6, .2), (H('#B9C6D6', .25), H('#93A5BC', .25))[(i + j) % 2], .005, seg=1)
        for s in (1, -1):
            m.box((0, s * 4.0, .42), (12.4, .28, .5), GR2, .06)
            m.box((s * 6.05, 0, .42), (.28, 8.2, .5), GR2, .06)
            m.box((0, s * 4.0, .70), (12.5, .34, .08), GOLD, .03)
            m.box((s * 6.05, 0, .70), (.34, 8.3, .08), GOLD, .03)
        for x in (-6.05, 0, 6.05):
            # none in the middle of the front, where the camera looks from
            for y in ((4.0,) if x == 0 else (-4.0, 4.0)):
                m.cap((x, y, 0), (x, y, 3.9), .11, .11, CREMA, 8)
                m.ell((x, y, .75), .17, GOLD, 10, 6)
        # strings of bulbs from post to post, open to the sky
        for x in (-6.05, 0, 6.05):
            if x:
                m.ell((x, -4.0, 3.95), (.18, .18, .18), GOLD, 10, 7)
            m.ell((x, 4.0, 3.95), (.18, .18, .18), GOLD, 10, 7)
        L = [((x0, 4.0), (x0 + 6.05, 4.0)) for x0 in (-6.05, 0)] + [((s * 6.05, -4.0), (s * 6.05, 4.0)) for s in (1, -1)]
        for i, (p, q) in enumerate(L):
            pts = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 3.85 - .55 * 4 * t * (1 - t)) for t in [k / 6 for k in range(7)]]
            m.tube(pts, [.02] * 7, BLACK, 4, 10)
            for k, c in enumerate(pts[1:-1]):
                e.ell((c[0], c[1], c[2] - .09), .1, (LLUM, JOIA[2], JOIA[6], JOIA[4])[(i + k) % 4], 7, 5)
        return m, e

    @asset('mirall', .4, .4, angle=45)
    def mirall():
        """Mirror of the laughs: golden frame, wavy glass, 2.5 m high. The glass takes the tint."""
        m, e = M(), M()
        m.box((0, .08, .2), (1.9, .7, .4), GR2, .06)
        v, f = [], []
        N, K = 12, 22
        for j in range(K + 1):
            for i in range(N + 1):
                u, t = i / N * 2 - 1, j / K
                w = .62 + .14 * math.sin(t * 9)
                v.append((u * w, -.02 - .05 * math.sin(t * 9 + 1) * (1 - u * u), .45 + t * 2.0))
        for j in range(K):
            for i in range(N):
                a = j * (N + 1) + i
                f.append([a, a + 1, a + N + 2, a + N + 1])
        # closed at the back, or Blender does not know which side is the front
        vora = [i for i in range(N)] + [j * (N + 1) + N for j in range(K)] + [K * (N + 1) + i for i in range(N, 0, -1)] + [j * (N + 1) for j in range(K, 0, -1)]
        o, n = len(v), len(vora)
        v += [(v[i][0], .06, v[i][2]) for i in vora] + [(0, .06, 1.45)]
        for i in range(n):
            q = (i + 1) % n
            f += [[vora[q], vora[i], o + i, o + q], [o + q, o + i, o + n]]
        m.add(v, f, lambda q: mix(H('#BFE3F2', .06), H('#F4FBFF', .06), smooth(.1, .5, math.sin(q.x * 3 + q.z * 2.4) * .5 + .5)))
        m.box((0, .10, 1.45), (1.5, .12, 2.1), W2, .03)
        for s in (1, -1):
            m.tube([(s * (.66 + .14 * math.sin(t * 9)), -.03, .45 + t * 2.0) for t in [i / 14 for i in range(15)]], [.07] * 15, GOLD, 8, 26)
        m.cap((-.72, -.03, .45), (.72, -.03, .45), .07, .07, GOLD, 8)
        m.cap((-.68, -.03, 2.45), (.68, -.03, 2.45), .07, .07, GOLD, 8)
        scroll(m, (.32, -.03, 2.72), .30, 1, GOLD, .045)
        scroll(m, (-.32, -.03, 2.72), .30, -1, GOLD, .045)
        m.ell((0, -.04, 2.72), .16, GR2, 12, 8)
        for s in (1, -1):
            e.ell((s * .82, -.12, .45), .07, LLUM, 7, 5)
        return m, e

    @asset('automat', .5, .45, angle=45)
    def automat():
        """Old cabinet with a little stage: floor of the stage at z 1.0, 1.1 wide. The doll is put inside by the game."""
        m, e = M(), M()
        m.box((0, 0, .5), (1.5, 1.1, 1.0), W2, .05)
        m.box((0, -.56, .5), (1.15, .05, .66), W1, .03)
        m.ell((.45, -.60, .55), (.10, .05, .10), GOLD, 10, 7)
        m.box((-.30, -.60, .55), (.26, .04, .10), BLACK, .02)
        m.box((0, 0, 1.03), (1.6, 1.2, .08), GOLD, .03)
        m.box((0, .48, 1.75), (1.4, .08, 1.4), GR, .03)
        for s in (1, -1):
            for y in (-.50, .48):
                m.cap((s * .70, y, 1.05), (s * .70, y, 2.45), .05, .05, GOLD, 8)
            m.tube([(s * .62, -.46, 2.40), (s * .60, -.48, 1.9), (s * .68, -.47, 1.4)], [.10, .13, .05], GR2, 8, 8, flat=.5, up=(0, 1, 0))
        m.box((0, 0, 2.50), (1.66, 1.26, .12), W2, .04)
        m.poly([(-.8, 0), (.8, 0), (.55, .34), (0, .52), (-.55, .34)], .12, GR2, (0, -.55, 2.56))
        m.ell((0, -.63, 2.78), (.14, .05, .14), GOLD, 10, 7)
        for k in range(6):
            e.ell((-.65 + k * .26, -.66, 2.50), .05, LLUM, 7, 5)
        return m, e

    # ---------------------------------------------------------------- bikes
    def quadre(m, k, big):
        """Frame for wheels of radius .36 * k on y -.56 k and .52 k; the handlebar with its basket."""
        W = H('#FFFFFF', .25)
        r = .36 * k
        a, b = (0, -.56 * k, r), (0, .52 * k, r)
        ped = (0, .06 * k, .32 * k)
        sel = (0, .24 * k, .80 * k)
        cap = (0, -.38 * k, .86 * k)
        t = .030 * k ** .5
        for p, q in ((ped, sel), (ped, (0, -.42 * k, .66 * k)), (sel, cap) if big else (ped, (0, -.40 * k, .78 * k)), (b, sel), (b, ped)):
            m.cap(p, q, t, t, W, 8)
        for s in (1, -1):
            m.cap((s * .06 * k, a[1], a[2]), (s * .04 * k, -.41 * k, .74 * k), .018, .02, STEEL, 6)
        m.cap((0, -.41 * k, .72 * k), (0, -.36 * k, .98 * k), .024, .022, STEEL, 7)
        m.tube([(-.27 * k, -.16 * k, .97 * k), (-.20 * k, -.34 * k, 1.00 * k), (0, -.37 * k, .98 * k), (.20 * k, -.34 * k, 1.00 * k), (.27 * k, -.16 * k, .97 * k)], [.018] * 5, STEEL, 7, 16)
        for s in (1, -1):
            m.cap((s * .255 * k, -.20 * k, .975 * k), (s * .278 * k, -.10 * k, .965 * k), .027, .027, BLACK, 7)
        m.ell((0, .26 * k, .86 * k), (.095 * k, .15 * k, .045 * k), W2, 14, 8)
        # mudguards
        for c in (a, b):
            m.tube([(0, c[1] + (r + .035) * math.sin(u), c[2] + (r + .035) * math.cos(u)) for u in [-1.1 + i * .28 for i in range(9)]], [.04 * k] * 9, W, 7, 14, flat=.35, up=(1, 0, 0))
        m.lathe([(.02, -.02), (.10 * k, -.02), (.10 * k, .02), (.02, .02)], STEEL, (.05, ped[1], ped[2]), 14, rot=(0, math.pi / 2, 0))
        # basket with flowers
        m.lathe([(.10 * k, .74 * k), (.14 * k, .96 * k), (.125 * k, .96 * k), (.09 * k, .76 * k), (.01, .76 * k)], W3, (0, -.60 * k, 0), 14)
        for i, c in enumerate((PINK, H('#FFD83D', .5), WHITE)):
            u = TAU * i / 3
            m.ell((math.cos(u) * .06 * k, -.60 * k + math.sin(u) * .06 * k, 1.0 * k), .05 * k, c, 8, 6)
        m.ell((0, -.52 * k, .62 * k), (.045, .05, .045), LLUM, 8, 6)

    @asset('bici', .3, .45, angle=50)
    def bici():
        """Mireia's bicycle without wheels. The frame is tinted."""
        m = M()
        quadre(m, 1.0, True)
        return m

    @asset('bici_petita', .25, .45, angle=50)
    def bici_petita():
        """Martina's, with two little wheels at the back."""
        m = M()
        quadre(m, .74, False)
        for s in (1, -1):
            m.cap((s * .03, .385, .266), (s * .20, .43, .10), .014, .014, STEEL, 6)
            m.lathe([(.02, -.022), (.095, -.022), (.095, .022), (.02, .022)], PINK, (s * .215, .43, .097), 14, rot=(0, math.pi / 2, 0))
        return m

    @asset('bici_roda', .15, .3, ground=False, angle=60)
    def bici_roda():
        """Radius .36, turns around X."""
        m = M()
        m.torus((0, 0, 0), .330, .032, BLACK, 28, 8, rot=(0, math.pi / 2, 0))
        m.torus((0, 0, 0), .292, .012, STEEL, 28, 5, rot=(0, math.pi / 2, 0))
        m.cap((-.045, 0, 0), (.045, 0, 0), .03, .03, STEEL, 8)
        for i in range(10):
            a = TAU * i / 10
            m.cap((0, 0, 0), (0, math.cos(a) * .292, math.sin(a) * .292), .005, .005, STEEL, 4)
        return m

    @asset('aparcabicis', .5, .5, angle=45)
    def aparcabicis():
        """Wooden rail with a sign of a bicycle wheel."""
        m = M()
        for s in (1, -1):
            m.cap((s * 1.5, 0, 0), (s * 1.5, 0, .72), .07, .06, W2, 8)
        m.cap((-1.65, 0, .66), (1.65, 0, .66), .06, .06, W1, 8)
        m.cap((1.95, 0, 0), (1.95, 0, 2.0), .06, .05, W2, 8)
        m.box((1.95, -.07, 2.05), (.86, .07, .86), BLUE, .06)
        for s in (1, -1):
            m.torus((1.95 + s * .19, -.12, 1.96), .135, .024, WHITE, 18, 6, rot=(math.pi / 2, 0, 0))
        for p, q in (((1.76, 1.96), (1.88, 2.17)), ((1.88, 2.17), (2.08, 2.17)), ((2.14, 1.96), (2.06, 2.25)), ((1.76, 1.96), (1.95, 1.96)), ((1.95, 1.96), (2.08, 2.17)), ((1.95, 1.96), (1.87, 2.24))):
            m.cap((p[0], -.12, p[1]), (q[0], -.12, q[1]), .018, .018, WHITE, 5)
        return m

    # ---------------------------------------------------------------- the volcano, to be explored
    def roca(c, r, k, seed):
        def d(v):
            n = noise.noise(v * k + Vector((seed, 0, 0)))
            return v * (1 + .28 * n)
        return d

    @asset('bomba', .4, .5, angle=60)
    def bomba():
        """Volcanic bomb: a spindle of lava with its crust."""
        m = M()
        m.ell((0, 0, .36), (.62, .40, .38), lambda q: mix(B0, H('#7A4A3A', .9), smooth(-.1, .5, noise.noise(q * 4))), 26, 16, deform=roca(0, 0, 2.4, 3))
        m.cap((.5, 0, .36), (.85, .05, .44), .16, .03, B0, 9)
        m.cap((-.5, 0, .36), (-.82, -.05, .28), .15, .03, B0, 9)
        return m

    @asset('greda', .4, .5, angle=60)
    def greda():
        """Heap of red and black lapilli."""
        m = M()
        m.lathe([(1.15, 0), (.8, .26), (.4, .56), (.02, .72)], lambda q: mix(H('#7C2F24', .95), B0, smooth(-.15, .25, noise.noise(q * 5))), seg=22, wob=lambda a, z: 1 + .1 * math.sin(a * 3 + z * 4))
        for i in range(26):
            a, r = i * 2.4, .35 + .034 * i
            z = max(.03, .72 * (1 - r / 1.15))
            m.ell((math.cos(a) * r, math.sin(a) * r, z + .02), (.07, .06, .05), (H('#A5402F', .9), B1, H('#5A211B', .9))[i % 3], 6, 4)
        return m

    @asset('colada', .5, .5, angle=60)
    def colada():
        """Tongue of old lava, hard and wrinkled, with moss."""
        m = M()
        for i in range(6):
            y = -1.1 + i * .44
            m.ell((math.sin(i * 1.7) * .2, y, .10 + i * .035), (.85 - abs(i - 2.5) * .08, .42, .30 + i * .03), lambda q: mix(mix(B0, B1, smooth(-.3, .4, noise.noise(q * 5))), H('#5E8F4A', .9), smooth(.34, .44, q.z) * smooth(-.1, .3, noise.noise(q * 2.2))), 18, 10, deform=roca(0, 0, 2.0, i))
        return m

    @asset('panell', .35, .4, angle=45)
    def panell():
        """Small sign of the explorers, with a magnifying glass."""
        m = M()
        m.cap((0, 0, 0), (0, 0, .9), .05, .045, W2, 8)
        m.box((0, -.06, 1.08), (.82, .07, .58), W3, .05, rot=(-.35, 0, 0))
        m.box((0, -.10, 1.09), (.68, .04, .45), CREMA, .03, rot=(-.35, 0, 0))
        m.torus((-.05, -.14, 1.12), .10, .022, GR2, 16, 6, rot=(math.pi / 2 - .35, 0, 0))
        m.cap((.03, -.135, 1.05), (.14, -.10, .95), .022, .022, GR2, 6)
        return m

    # ---------------------------------------------------------------- the adventure park in the trees
    CORDA = H('#E3C58C', .8)

    @asset('plataforma', .8, .45, ground=False, angle=45)
    def plataforma():
        """Deck 3.2 by 3.2 m with its top at z 0; the posts go 7 m down, so that it stands on any slope."""
        m = M()
        for k in range(8):
            m.box((-1.4 + k * .4, 0, -.07), (.38, 3.2, .14), (W1, W3)[k % 2], .025)
        for y in (-1.2, 1.2):
            m.box((0, y, -.24), (3.1, .2, .2), W2, .03, seg=1)
        for s in (1, -1):
            for t in (1, -1):
                m.cap((s * 1.42, t * 1.42, -7), (s * 1.42, t * 1.42, 1.15), .13, .11, W2, 9)
                m.ell((s * 1.42, t * 1.42, 1.18), (.15, .15, .09), RED, 9, 6)
                m.torus((s * 1.42, t * 1.42, -.32), .15, .035, CORDA, 10, 5)
            m.cap((s * 1.42, -1.42, -3.6), (s * 1.42, 1.42, -.5), .05, .05, W2, 6)
        return m

    @asset('pal_tir', .5, .4, angle=50)
    def pal_tir():
        """Mast of a zip line: the cable is tied at z 3.1, over the deck."""
        m = M()
        m.cap((0, 0, 0), (0, 0, 3.5), .14, .11, W2, 10)
        m.cap((-.7, 0, 2.2), (0, 0, 3.0), .05, .05, W2, 6)
        m.cap((.7, 0, 2.2), (0, 0, 3.0), .05, .05, W2, 6)
        m.cap((-.8, 0, 2.2), (.8, 0, 2.2), .06, .06, W1, 7)
        for k in range(3):
            m.torus((0, 0, 3.02 + k * .07), .14, .035, CORDA, 12, 5)
        m.poly([(0, 0), (.75, .17), (0, .36)], .03, H('#FF9A2E', .5), (.1, 0, 3.15), rot=(0, 0, 0))
        return m

    @asset('corriola', .2, .3, ground=False, angle=55)
    def corriola():
        """Trolley: the cable passes at z 0; the bar for the hands is at z -.55."""
        m = M()
        for s in (1, -1):
            m.lathe([(.02, -.03), (.09, -.03), (.065, 0), (.09, .03), (.02, .03)], GOLD, (0, s * .15, .07), 14, rot=(0, math.pi / 2, 0))
            m.box((s * .05, 0, .02), (.03, .5, .2), RED, .015)
            m.cap((s * .05, 0, -.05), (s * .26, 0, -.52), .018, .018, STEEL, 6)
        m.cap((-.36, 0, -.55), (.36, 0, -.55), .034, .034, BLACK, 9)
        return m

    @asset('pont_corda', .4, .4, ground=False, angle=50)
    def pont_corda():
        """Hanging bridge 4 m long between decks, top at z 0 (it sags a bit)."""
        m = M()
        sag = lambda y: -.16 * (1 - (y / 2) ** 2)
        for k in range(9):
            y = -1.8 + k * .45
            m.box((0, y, sag(y) - .05), (1.5, .33, .09), (W1, W3)[k % 2], .025, rot=(0, .03 * math.sin(k * 2.1), 0))
        for s in (1, -1):
            for z, r in ((-.06, .035), (.95, .035)):
                m.tube([(s * .78, y, sag(y) + z - (.12 * (1 - (y / 2) ** 2) if z > 0 else 0)) for y in (-2, -1, 0, 1, 2)], [r] * 5, CORDA, 6, 12)
            for k in range(6):
                y = -1.6 + k * .64
                m.cap((s * .78, y, sag(y) - .05), (s * .78, y, sag(y) * 1.7 + .94), .018, .018, CORDA, 5)
        return m

    @asset('arc_av', .8, .45, angle=45)
    def arc_av():
        """Gate of the adventure park: logs, a rope and a climbing squirrel sign. 3.6 m wide inside."""
        m = M()
        for s in (1, -1):
            m.cap((s * 2.1, 0, 0), (s * 1.95, 0, 4.1), .2, .16, W2, 10)
            m.cap((s * 2.1, -.0, 1.0), (s * 2.1, 0, 1.0), .2, .2, W2, 6)
            for z in (.6, 3.3):
                m.torus((s * (2.1 - z * .036), 0, z), .21, .05, CORDA, 14, 5)
        m.cap((-2.6, 0, 3.75), (2.6, 0, 3.75), .15, .15, W1, 10)
        m.box((0, -.18, 3.05), (2.5, .12, .9), W3, .08)
        for s in (1, -1):
            m.cap((s * .95, -.1, 3.5), (s * .95, -.05, 3.8), .025, .025, CORDA, 5)
        m.cap((-.95, -.26, 3.28), (.95, -.26, 2.98), .022, .022, BLACK, 6)
        m.ell((.05, -.27, 3.10), (.05, .03, .05), GOLD, 8, 6)
        m.cap((.05, -.27, 3.07), (.05, -.27, 2.95), .012, .012, STEEL, 5)
        m.ell((.05, -.28, 2.90), (.075, .04, .08), RED, 10, 7)
        m.cap((.05, -.28, 2.85), (-.06, -.28, 2.72), .03, .025, BLUE, 6)
        for s in (1, -1):
            m.ell((s * 2.1, -.05, 4.15), (.55, .5, .32), H('#5FA84C', .8), 14, 9, deform=lambda v: v * (1 + .2 * noise.noise(v * 3.2)))
        return m
