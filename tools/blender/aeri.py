"""L'aeròdrom: avioneta, helicòpter, ala delta i tot el que hi ha al voltant. Front = -Y. Es construeix dins de girona.glb."""
from kit import *
from terres import H, WHITE, BLACK, GOLD, RED, PINK, BLUE, STEEL, W1, W2, W3

CREMA = H('#FFF1DC', .4)
GROC, GROC2 = H('#FFC42E', .3), H('#F2A21C', .35)
VERM, TURQ, FOSC = H('#E8402F', .3), H('#2FB6B0', .3), H('#3A3F4C', .6)
GOMA = H('#22242B', .75)
NAMES = ('avioneta', 'helicopter', 'rotor', 'ala_delta', 'hangar', 'manega', 'pista_vol', 'heliport', 'diana', 'paquet', 'paracaigudes', 'rampa')
LOD = {'avioneta': .3, 'helicopter': .3, 'ala_delta': .5, 'hangar': .35, 'manega': .5, 'rampa': .4}
ARC = ['#F0484E', '#FF9A2E', '#FFD83D', '#52C46A', '#3FA7E8', '#8D6BE0']


def ala(m, hx, y, z, corda, gruix, col, punta, up=.06):
    """Wing in one piece: round front, thin back, tips of another colour."""
    nx, prof = 18, [(-.5, 0), (-.42, .55), (-.2, .95), (.1, .8), (.5, .08), (.5, -.08), (.1, -.35), (-.2, -.45), (-.42, -.35)]
    vs, fs = [], []
    for i in range(nx + 1):
        u = 2 * i / nx - 1
        k = (1 - abs(u) ** 6) ** .5 * .72 + .28 if abs(u) < 1 else .28
        for a, b in prof:
            vs.append((u * hx, y + a * corda * k, z + b * gruix * k + abs(u) * up))
    n = len(prof)
    for i in range(nx):
        for j in range(n):
            q = (j + 1) % n
            fs.append([i * n + j, (i + 1) * n + j, (i + 1) * n + q, i * n + q][::-1])
    fs += [list(range(n)), [nx * n + j for j in range(n)][::-1]]
    m.add(vs, fs, lambda q: punta if abs(q.x) > hx * .8 else col)


def roda(m, x, y, z, r):
    m.torus((x, y, z), r * .68, r * .36, GOMA, 20, 9, rot=(0, math.pi / 2, 0))
    m.lathe([(.01, -.05), (r * .5, -.045), (r * .5, .045), (.01, .05)], GOLD, (x, y, z), 14, rot=(0, math.pi / 2, 0))


def models(asset):
    @asset('avioneta', .6, .5, ground=False, angle=55)
    def avioneta():
        """Biplane with two seats, one behind the other. Wheels at z -.95; seats at y -.12 and .86, z 0. The propeller goes at y -2.02."""
        m, b = M(), M()
        b.ell((0, -.95, .02), (.56, .92, .54), GROC, 26, 18)
        b.ell((0, .25, -.02), (.55, 1.25, .50), GROC, 26, 18)
        b.tube([(0, .9, -.02), (0, 1.8, .10), (0, 2.55, .22)], [.44, .26, .11], GROC, 18, 9)
        panxa = lambda p, n: mix(GROC, CREMA, smooth(-.16, -.24, p.z + .05 * p.y)) if p.y > -1.25 else VERM
        m.join(fuse(b, .034, 2200, 3, paint=panxa))
        # engine with its cylinders, and the hub
        m.lathe([(.02, -.10), (.43, -.10), (.50, .04), (.48, .24), (.40, .30)], VERM, (0, -1.70, .02), 26, rot=(math.pi / 2, 0, 0))
        for k in range(7):
            a = TAU * k / 7
            m.cap((math.cos(a) * .18, -1.83, .02 + math.sin(a) * .18), (math.cos(a) * .36, -1.83, .02 + math.sin(a) * .36), .055, .065, STEEL, 7)
        ala(m, 2.75, -.62, 1.36, 1.02, .085, VERM, CREMA, .10)
        ala(m, 2.45, -.40, -.34, .94, .080, VERM, CREMA, .16)
        for s in (1, -1):
            for y0, y1 in ((-.92, -.68), (-.34, -.10)):
                m.cap((s * 1.85, y1, -.20), (s * 1.95, y0, 1.42), .028, .028, W3, 7)
                m.cap((s * .34, y1 - .12, .34), (s * .52, y0, 1.38), .026, .026, W3, 7)
            m.cap((s * .5, -.66, -.30), (s * 1.9, -.66, 1.38), .010, .010, STEEL, 4)
            m.cap((s * .5, -.66, 1.34), (s * 1.85, -.66, -.18), .010, .010, STEEL, 4)
            # wheels with their struts
            m.cap((s * .26, -.72, -.36), (s * .62, -.82, -.68), .04, .04, CREMA, 7)
            m.cap((s * .26, -.36, -.36), (s * .62, -.80, -.68), .034, .034, CREMA, 7)
            roda(m, s * .70, -.82, -.68, .27)
        m.cap((-.66, -.82, -.68), (.66, -.82, -.68), .028, .028, STEEL, 7)
        # tail
        ala(m, .98, 2.34, .24, .62, .05, VERM, CREMA, .02)
        m.poly([(2.06, .20), (2.66, .20), (2.78, .72), (2.62, 1.02), (2.36, .94)], .06, VERM, (0, 0, 0), rot=(0, 0, math.pi / 2), bevel=.02)
        m.cap((0, 2.45, .10), (0, 2.66, -.14), .03, .03, STEEL, 6)
        roda(m, 0, 2.68, -.18, .09)
        # the two cockpits: dark hole, leather edge and windscreen
        for y in (-.12, .86):
            m.ell((0, y, .40), (.34, .38, .06), BLACK, 18, 7)
            m.torus((0, y, .43), .345, .048, W2, 22, 7, sy=1.12)
            m.box((0, y - .44, .60), (.54, .03, .26), H('#CFE9F5', .08), .02, rot=(.45, 0, 0))
        m.poly(star5(.26, .11), .03, GOLD, (.585, .28, .02), rot=(0, 0, math.pi / 2 + .05))
        m.poly(star5(.26, .11), .03, GOLD, (-.585, .28, .02), rot=(0, 0, math.pi / 2 - .05))
        return m

    @asset('helicopter', .6, .5, ground=False, angle=55)
    def helicopter():
        """Open cabin with two seats side by side: x +-.42, y -.25, z 0. Skids at z -1.0; main rotor at z 2.02, tail rotor at (.24, 3.35, .98)."""
        m, b = M(), M()
        b.ell((0, -.35, -.22), (.98, 1.20, .50), TURQ, 30, 18)
        b.ell((0, .85, .30), (.72, .80, .78), TURQ, 26, 18)
        b.tube([(0, 1.3, .45), (0, 2.3, .66), (0, 3.35, .90)], [.42, .20, .12], TURQ, 16, 9)
        m.join(fuse(b, .038, 2400, 3, paint=lambda p, n: mix(TURQ, CREMA, smooth(-.20, -.30, p.z)) if p.y < 1.4 else (GROC if p.y > 3.05 else TURQ)))
        # inside of the cabin: floor, two seats and the panel
        m.ell((0, -.38, .16), (.84, .92, .10), FOSC, 24, 8)
        for s in (1, -1):
            m.box((s * .42, -.18, .22), (.60, .56, .16), VERM, .06)
            m.box((s * .42, .16, .58), (.60, .16, .74), VERM, .07, rot=(-.12, 0, 0))
        m.box((0, -1.02, .34), (.92, .22, .34), FOSC, .07, rot=(-.35, 0, 0))
        for k in range(3):
            m.lathe([(.01, 0), (.085, 0), (.085, .02), (.01, .02)], WHITE, (-.26 + k * .26, -.93, .44), 12, rot=(-.9 + math.pi, 0, 0))
        # frame of the bubble and the roof
        for s in (1, -1):
            m.tube([(s * .66, -1.10, .05), (s * .74, -1.02, .85), (s * .56, -.55, 1.56), (s * .42, .2, 1.70)], [.042, .042, .042, .05], CREMA, 8, 14)
            m.tube([(s * .84, .28, .1), (s * .76, .36, 1.0), (s * .46, .42, 1.66)], [.05, .05, .05], CREMA, 8, 9)
            m.cap((s * .66, -1.02, .62), (s * .80, .30, .62), .028, .028, CREMA, 7)
        m.cap((-.74, -1.03, .80), (.74, -1.03, .80), .032, .032, CREMA, 7)
        m.ell((0, .10, 1.72), (.74, .98, .17), TURQ, 26, 10)
        m.lathe([(.26, 1.80), (.20, 1.92), (.07, 1.98), (.06, 2.05)], STEEL, (0, .10, 0), 16)
        # tail: fin, small wing and guard of the rotor
        m.poly([(3.0, .86), (3.5, .92), (3.78, 1.62), (3.50, 1.66)], .07, GROC, (0, 0, 0), rot=(0, 0, math.pi / 2), bevel=.02)
        ala(m, .62, 2.72, .78, .36, .045, GROC, GROC, 0)
        m.cap((0, 3.35, .98), (.22, 3.35, .98), .04, .04, STEEL, 8)
        # skids
        for s in (1, -1):
            m.tube([(s * .86, -1.55, -.76), (s * .86, -1.30, -.97), (s * .86, 0, -1.0), (s * .86, 1.15, -1.0)], [.055, .055, .055, .055], STEEL, 9, 16)
            for y in (-.80, .50):
                m.cap((s * .50, y, -.46), (s * .86, y, -.96), .042, .042, STEEL, 8)
        # the box of the parcels, behind
        m.box((0, 1.02, 1.10), (.62, .50, .20), GROC2, .05)
        m.ell((0, -1.50, -.20), (.13, .07, .13), H('#FFF0B8', .15), 12, 8)
        return m

    @asset('rotor', .2, .1, ground=False, angle=50)
    def rotor():
        m = M()
        m.lathe([(.02, -.05), (.17, -.05), (.17, .04), (.08, .09), (.01, .10)], STEEL, seg=14)
        for a in (0, TAU / 3, 2 * TAU / 3):
            R = Matrix.Rotation(a, 4, 'Z')
            p = M()
            p.box((1.55, 0, .02), (2.7, .20, .035), lambda q: GROC if q.x > 1.0 else FOSC, .012, rot=(.10, 0, 0))
            m.join(p, R)
        return m

    @asset('ala_delta', .5, .3, ground=False, angle=60)
    def ala_delta():
        """Hang glider. The origin is the middle of who hangs from it; the cloth is at z 1.2."""
        m = M()
        nx, ny = 24, 5
        vs, fs = [], []
        for z in (0, -.02):
            for j in range(ny + 1):
                v = j / ny
                for i in range(nx + 1):
                    u = 2 * i / nx - 1
                    front = -1.35 + 1.75 * abs(u) ** 1.06
                    back = .95 + .10 * abs(u) - .28 * math.cos(u * math.pi * 3) * (1 - abs(u))
                    back = front + (back - front) * max(.05, 1 - abs(u) ** 5)
                    vs.append((u * 3.05, front + (back - front) * v, 1.22 + z + .17 * math.sin(math.pi * min(1, v * 1.25)) * (1 - u * u) ** .5 * (.55 + .45 * abs(math.sin(u * math.pi * 1.5))) + .10 * abs(u)))
        N = (nx + 1) * (ny + 1)
        for j in range(ny):
            for i in range(nx):
                q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i]
                fs += [q, [N + k for k in q[::-1]]]
        m.add(vs, fs, lambda q: CREMA if abs(q.x) < .26 else H(ARC[min(5, int((abs(q.x) - .26) / .47))], .45))
        for s in (1, -1):
            m.tube([(0, -1.37, 1.22), (s * 1.5, -.52, 1.28), (s * 3.02, .38, 1.33)], [.045, .042, .03], STEEL, 8, 12)
            m.cap((0, -.15, 1.16), (s * .56, -.52, .02), .024, .024, STEEL, 7)
            m.cap((s * .56, -.52, .02), (s * 1.7, -.30, 1.24), .008, .008, FOSC, 4)
        m.cap((0, -1.38, 1.18), (0, 1.02, 1.18), .034, .03, STEEL, 8)
        m.cap((-.56, -.52, .02), (.56, -.52, .02), .028, .028, GOMA, 9)
        m.cap((-1.75, -.28, 1.22), (1.75, -.28, 1.22), .026, .026, STEEL, 7)
        for s in (1, -1):
            m.cap((s * .10, .10, 1.14), (s * .10, .16, .16), .010, .010, VERM, 5)
        return m

    @asset('hangar', .9, .5, angle=45)
    def hangar():
        """Round roof, 7.4 m wide and 6 m deep, open in front."""
        m, e = M(), M()
        R, D = 3.5, 6.0
        n = 22
        def volta(r, k):
            return [(-r * math.cos(math.pi * i / n), (r * .86) * math.sin(math.pi * i / n) ** .86 + .9) for i in range(n + 1)]
        ext, inn = volta(R + .16, 1), volta(R, 1)
        vs, fs = [], []
        for y in (-D / 2, D / 2):
            for l in (ext, inn):
                vs += [(x, y, z) for x, z in l]
        k = n + 1
        for i in range(n):
            fs += [[i, i + 1, 2 * k + i + 1, 2 * k + i], [k + i + 1, k + i, 3 * k + i, 3 * k + i + 1], [i + 1, i, k + i, k + i + 1], [2 * k + i, 2 * k + i + 1, 3 * k + i + 1, 3 * k + i]]
        m.add(vs, fs, lambda q: TURQ)
        for i in range(0, n, 2):  # ribs of the sheet
            a, b = ext[i], ext[i + 1]
            x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            m.cap((x, -D / 2, z), (x, D / 2, z), .05, .05, mix(TURQ, WHITE, .35), 6)
        for s in (1, -1):
            m.box((s * (R + .04), 0, .50), (.26, D, 1.0), CREMA, .03, seg=1)
        # the back, with its window
        pts = [(x, z) for x, z in inn] + [(R, 0), (-R, 0)]
        m.poly(pts, .16, CREMA, (0, D / 2 - .12, 0))
        e.box((0, D / 2 - .24, 2.5), (1.6, .05, .8), H('#CFF1FF', .2), 0)
        for s in (-.4, 0, .4):
            m.box((s * 1, D / 2 - .27, 2.5), (.05, .05, .8), WHITE, 0)
        m.box((0, 0, .03), (2 * R, D, .06), H('#B9B4AC', .9), 0)
        # round sign over the door, tools and oil drums inside
        m.tube([(x * 1.02, -D / 2, z) for x, z in ext[::2]], [.13, .13], GROC, 8, 24)
        m.lathe([(.02, -.07), (.78, -.07), (.86, 0), (.78, .07), (.02, .07)], BLUE, (0, -D / 2 - .22, 4.25), 26, rot=(math.pi / 2, 0, 0))
        m.poly(star5(.56, .25), .08, GROC, (0, -D / 2 - .34, 4.25))
        for s in (1, -1):
            e.ell((s * 1.5, -D / 2 - .20, 3.72), .10, H('#FFF0B8', .2), 9, 6)
        for x, y, c in ((2.7, 1.7, VERM), (2.5, .9, BLUE), (2.75, 2.35, GROC)):
            m.lathe([(.02, .06), (.32, .06), (.34, .32), (.32, .58), (.34, .84), (.32, 1.0), (.02, 1.0)], c, (x, y, 0), 16)
        m.box((-2.5, 1.5, .55), (.9, 2.2, .98), W2, .03, seg=1)
        m.box((-2.5, 1.5, 1.08), (1.05, 2.35, .10), W3, .02, seg=1)
        m.box((-2.5, 1.0, 1.26), (.34, .5, .26), VERM, .03)
        return m, e

    @asset('manega', .4, .4, angle=55)
    def manega():
        """Windsock on its pole."""
        m = M()
        m.lathe([(.40, 0), (.40, .16), (.12, .24), (.06, .30)], CREMA, seg=16)
        m.cap((0, 0, .2), (0, 0, 4.1), .055, .045, WHITE, 9)
        m.ell((0, 0, 4.16), .09, GOLD, 10, 7)
        m.torus((.38, 0, 3.86), .30, .025, STEEL, 18, 6, rot=(0, math.pi / 2 + .1, 0))
        m.cap((0, 0, 4.02), (.36, 0, 4.14), .018, .018, STEEL, 5)
        m.cap((0, 0, 3.70), (.36, 0, 3.58), .018, .018, STEEL, 5)
        m.tube([(.38, 0, 3.86), (1.0, 0, 3.82), (1.6, .05, 3.66), (2.1, .08, 3.42)], [.30, .25, .20, .14], lambda q: VERM if int((q.x - .38) / .35) % 2 == 0 else WHITE, 14, 15, cap=False)
        return m

    @asset('pista_vol', .2, .2, angle=30)
    def pista_vol():
        """Runway: 6 m wide and 36 m long, its top at z 0."""
        m = M()
        m.box((0, 0, -.14), (6, 36, .28), H('#7C8492', .92), .06, seg=1)
        for s in (1, -1):
            m.box((s * 2.75, 0, .004), (.16, 35, .012), WHITE, 0)
        for k in range(7):
            m.box((0, -12 + k * 4, .004), (.28, 2.2, .012), WHITE, 0)
        for s in (1, -1):
            for k in range(6):
                m.box((-1.9 + k * .76, s * 16.3, .004), (.36, 1.9, .012), WHITE, 0)
        return m

    @asset('heliport', .2, .2, angle=30)
    def heliport():
        m = M()
        m.lathe([(3.5, -.25), (3.5, -.04), (3.42, 0), (.02, 0)], H('#7C8492', .92), seg=36)
        m.lathe([(3.14, .002), (3.14, .012), (2.84, .012), (2.84, .002)], GROC, seg=36)
        for s in (1, -1):
            m.box((s * .78, 0, .006), (.42, 2.6, .012), WHITE, 0)
        m.box((0, 0, .006), (1.3, .42, .012), WHITE, 0)
        return m

    @asset('diana', .1, .1, angle=30)
    def diana():
        """Target on the ground, radius 1: it is scaled."""
        m = M()
        for r0, r1, c in ((0, .2, VERM), (.2, .42, WHITE), (.42, .62, VERM), (.62, .82, WHITE), (.82, 1, VERM)):
            m.lathe([(max(r0, .001), 0), (max(r0, .001), .03), (r1, .03), (r1, 0)], c, seg=32)
        return m

    @asset('paquet', .3, .4, angle=45)
    def paquet():
        m = M()
        m.box((0, 0, .36), (.86, .72, .72), H('#D9A566', .8), .05)
        m.box((0, 0, .37), (.90, .16, .745), VERM, .02, seg=1)
        m.box((0, 0, .37), (.16, .76, .745), VERM, .02, seg=1)
        for s in (1, -1):
            m.torus((s * .15, 0, .84), .13, .045, VERM, 14, 7, rot=(math.pi / 2, 0, 0))
        return m

    @asset('paracaigudes', .3, .3, ground=False, angle=70)
    def paracaigudes():
        """The ropes meet at the origin."""
        m = M()
        n = 12
        vs, fs = [], []
        for z in (0, -.04):
            for j in range(6):
                a = math.pi / 2 * j / 5
                for i in range(n * 2):
                    ph = TAU * i / (n * 2)
                    k = 1 + (.05 if i % 2 == 0 else 0) * (j / 5)
                    vs.append((math.sin(a) * 1.35 * k * math.cos(ph), math.sin(a) * 1.35 * k * math.sin(ph), 1.55 + .85 * math.cos(a) + z))
        N = 12 * n
        for j in range(5):
            for i in range(n * 2):
                q = [j * 2 * n + i, (j + 1) * 2 * n + i, (j + 1) * 2 * n + (i + 1) % (2 * n), j * 2 * n + (i + 1) % (2 * n)]
                fs += [q, [N + k for k in q[::-1]]]
        m.add(vs, fs, lambda q: H(ARC[int((math.atan2(q.y, q.x) / TAU + .5) * 11.999) % 6], .45))
        for i in range(8):
            a = TAU * i / 8
            m.cap((0, 0, 0), (1.33 * math.cos(a), 1.33 * math.sin(a), 1.55), .010, .010, WHITE, 4)
        return m

    @asset('rampa', .5, .5, angle=45)
    def rampa():
        """Wooden platform to jump from with the wing: 3.4 m wide, 4 m long, top at z .30."""
        m = M()
        for k in range(11):
            m.box((0, -1.82 + k * .364, .24), (3.4, .34, .12), W3 if k % 2 else W1, .015, seg=1)
        for s in (1, -1):
            m.box((s * 1.3, 0, .06), (.2, 4, .30), W2, .02, seg=1)
            m.cap((s * 1.62, -1.85, .2), (s * 1.62, -1.85, 2.3), .05, .04, WHITE, 8)
            m.poly([(0, 0), (s * .9, -.24), (0, -.5)], .03, VERM if s > 0 else GROC, (s * 1.62, -1.85, 2.24))
        return m


def star5(a, b):
    return [((a if i % 2 == 0 else b) * math.sin(math.pi * i / 5), (a if i % 2 == 0 else b) * math.cos(math.pi * i / 5)) for i in range(10)]
