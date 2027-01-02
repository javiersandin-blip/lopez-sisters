"""L'escola del joc: inventada, no s'assembla a cap de real. Es construeix amb GLB=colla (vegeu mon.py).

Front = -Y. Like the other houses: escola (floor, back and sides), escola_tapa (roof and front), escola_porta (door,
origin at the hinge) and escola_dins (classroom).
"""
import bpy
from kit import *
from terres import H, WHITE, BLACK, GOLD, RED, PINK, BLUE, STEEL, W1, W2, W3
from girona import mur, finestra, FL

NAMES = ('escola', 'escola_tapa', 'escola_porta', 'escola_dins', 'tanca_llapis', 'llapis', 'xarranca', 'cistella', 'pissarra_pati')
LOD = {'escola': .3, 'escola_tapa': .2, 'tanca_llapis': .25, 'llapis': .3, 'cistella': .35, 'pissarra_pati': .4}


def text(m, s, size, color, c, depth=.02, rot=(math.pi / 2, 0, 0)):
    """Letters in relief, centred at c, that look to -Y."""
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.extrude, cu.resolution_u = s, size, depth, 2
    cu.align_x, cu.align_y = 'CENTER', 'CENTER'
    ob = bpy.data.objects.new('t', cu)
    bpy.context.collection.objects.link(ob)
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    vs, fs = [tuple(v.co) for v in me.vertices], [list(p.vertices) for p in me.polygons]
    m.add(vs, fs, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())
    bpy.data.objects.remove(ob)
    return m


def llapis(m, x, y, h, c, r=.085, z0=0):
    """Coloured pencil standing up."""
    FU, MI = H('#F2CF9E', .8), hexc('#%02X%02X%02X' % tuple(int(255 * max(0, min(1, v)) ** (1 / 2.2)) for v in c[:3]), .5)
    m.lathe([(r, z0), (r, z0 + h)], c, (x, y, 0), 6)
    m.lathe([(r * .98, z0 + h), (r * .36, z0 + h + r * 2.0)], FU, (x, y, 0), 6)
    m.lathe([(r * .37, z0 + h + r * 1.98), (.004, z0 + h + r * 2.9)], MI, (x, y, 0), 6)


def models(asset):
    MAO, MAO2 = H('#C9624A', .93), H('#B4503B', .93)
    CREM, CREM2 = H('#FBF0DA', .95), H('#EFDFC0', .95)
    TEU = [H('#D9703F', .85), H('#E88A52', .85), H('#C25F35', .85)]
    COL = [H('#F2B92E', .5), H('#2FA79B', .5), H('#3F86D8', .5), H('#E8555A', .5), H('#8E6BE0', .5), H('#6DBB4C', .5)]
    VERD = H('#2E6B55', .9)

    def paret(q):
        """Brick below, cream above."""
        if q.z > 1.28:
            return mix(CREM, CREM2, .5 + noise.noise(q * 1.2))
        return mix(MAO, MAO2, abs(math.sin(math.floor((q.x + q.y) * 3.1) * 3.7 + math.floor(q.z * 7) * 2.3)))

    def finestral(m, e, x, y, z, w, h, s, c):
        finestra(m, e, x, y, z, w, h, s, None)
        for k in (1, -1):
            m.box((x + k * (w / 2 + .07), y - s * .08, z), (.14, .12, h + .28), c, 0)
            m.box((x, y - s * .08, z + k * (h / 2 + .07)), (w + .28, .12, .14), c, 0)
        m.box((x, y - s * .10, z), (w, .05, .05), WHITE, 0)

    @asset('escola', .7, .5, angle=45, rays=16)
    def escola():
        m, e = M(), M()
        m.box((0, -.6, .12), (11.2, 8.6, .30), lambda q: mix(H('#D9CDB8', .96), H('#C6B89F', .96), .5 + .5 * math.sin(math.floor(q.x * 1.6) * 5 + math.floor(q.y * 1.6) * 3)), .04)
        for i in range(16):
            for j in range(10):
                m.box((-4.65 + i * .62, -2.9 + j * .64, .30), (.615, .635, .10), (H('#F2E4C4', .8), H('#9CCFC4', .8))[(i + j) % 2], 0)
        for s in (1, -1):
            mur(m, (s * 5, -3.3), (s * 5, 3.45), .2, 3.56, .30, paret, .42)
            for k, y in enumerate((-1.7, .2, 2.1)):
                c = COL[(k + (3 if s < 0 else 0)) % 6]
                e.box((s * 5.17, y, 2.28), (.05, 1.05, 1.1), H('#CFEBF7', .2), 0)
                for a, b in (((.11, 1.36, .14), (0, .62)), ((.11, 1.36, .14), (0, -.62)), ((.11, .14, 1.24), (.60, 0)), ((.11, .14, 1.24), (-.60, 0))):
                    m.box((s * 5.19, y + b[0], 2.28 + b[1]), a, c, 0)
                m.box((s * 5.21, y, 2.28), (.05, .05, 1.1), WHITE, 0)
                e.box((s * 4.83, y, 2.28), (.03, 1.0, 1.05), H('#DDF3FB', .2), 0)
                m.box((s * 4.81, y, 2.28), (.03, .05, 1.05), WHITE, 0)
                m.box((s * 4.81, y, 2.28), (.03, 1.05, .05), WHITE, 0)
        mur(m, (-5.15, 3.3), (5.15, 3.3), .2, 3.56, .30, paret, .42)
        for x, c in ((-3, COL[0]), (0, COL[2]), (3, COL[3])):
            finestral(m, e, x, 3.47, 2.28, 1.2, 1.1, -1, c)
        # flower pots by the steps
        for s in (1, -1):
            x = s * 2.35
            m.lathe([(.16, .27), (.24, .62), (.27, .62), (.27, .70), (.02, .70)], COL[1 if s > 0 else 4], (x, -4.55, 0), 14)
            for k in range(9):
                a = k * 2.4
                p = (x + math.cos(a) * .17, -4.55 + math.sin(a) * .17, .80 + .06 * (k % 3))
                m.ell(p, (.085, .085, .075), (RED, GOLD, PINK, H('#5FA548', .9))[k % 4], 7, 5)
        return m, e

    @asset('escola_tapa', .7, .5, ground=False, angle=45, rays=16)
    def tapa():
        m, e = M(), M()
        mur(m, (-5.15, -3.3), (5.15, -3.3), .2, 3.5, .30, paret, .40, lambda t, z: abs(t - 5.15) < .82 and z < 2.75)
        for s in (1, -1):
            for k, x in enumerate((2.05, 3.75)):
                finestral(m, e, s * x, -3.47, 2.20, 1.15, 1.25, 1, COL[(k + (2 if s > 0 else 0)) % 6])
        for s in (1, -1):
            m.box((s * .84, -3.38, 1.55), (.16, .30, 2.5), COL[0], .02, seg=1)
        m.box((0, -3.38, 2.84), (1.84, .30, .16), COL[0], .02, seg=1)
        # porch: two pencils hold a little gable with the clock
        for s, c in ((1, COL[3]), (-1, COL[2])):
            m.lathe([(.20, .27), (.20, 2.75)], c, (s * 1.55, -4.55, 0), 6)
            m.lathe([(.205, 2.75), (.09, 3.10)], H('#F2CF9E', .8), (s * 1.55, -4.55, 0), 6)
            m.lathe([(.24, .27), (.24, .48)], PINK, (s * 1.55, -4.55, 0), 12)
            m.lathe([(.215, .48), (.215, .60)], STEEL, (s * 1.55, -4.55, 0), 12)
        m.poly([(-2.05, 0), (2.05, 0), (2.05, .42), (0, 1.55), (-2.05, .42)], 1.9, CREM, (0, -4.05, 3.05))
        for s in (1, -1):
            a = math.atan2(1.13, 2.05)
            m.box((s * 1.10, -4.15, 4.20), (2.62, 2.35, .12), TEU[2], .02, rot=(0, s * a, 0), seg=1)
            for k in range(8):
                y = -5.24 + k * .31
                m.tube([(0, y, 4.84), (s * 2.28, y, 3.58)], [.085, .09], TEU[k % 3], 6, 2, straight=True)
        m.cap((0, -5.36, 4.90), (0, -3.0, 4.90), .11, .11, TEU[1], 8)
        m.lathe([(.01, 0), (.37, 0), (.37, .07), (.01, .07)], COL[2], (0, -5.00, 4.02), 24, rot=(math.pi / 2, 0, 0))
        m.lathe([(.01, 0), (.30, 0), (.30, .03), (.01, .03)], WHITE, (0, -5.065, 4.02), 24, rot=(math.pi / 2, 0, 0))
        for k in range(12):
            a = TAU * k / 12
            m.ell((math.sin(a) * .245, -5.10, 4.02 + math.cos(a) * .245), (.018, .008, .018), BLACK, 5, 3)
        for a, L in ((TAU * 9 / 12, .14), (0, .21)):  # nine o'clock: time to go in
            m.cap((0, -5.11, 4.02), (math.sin(a) * L, -5.11, 4.02 + math.cos(a) * L), .016, .012, BLACK, 5)
        m.box((0, -5.04, 3.30), (3.1, .08, .50), COL[1], .03, seg=1)
        text(m, 'ESCOLA', .46, WHITE, (0, -5.09, 3.30), .02)
        # roof with four slopes
        hx, hy, z0, sl = 5.65, 3.95, 3.5, .36
        r, up = hx - hy, z0 + sl * hy
        m.add([(-hx, -hy, z0), (hx, -hy, z0), (hx, hy, z0), (-hx, hy, z0), (-r, 0, up), (r, 0, up)], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4]], TEU[2])
        for k in range(int(2 * hx / .42) + 1):
            x = -hx + .1 + k * .42
            t = min(hy, hx - abs(x)) * .99
            for f in (1, -1):
                m.tube([(x, -f * (hy + .05), z0 + .04), (x, -f * (hy - t), z0 + .06 + sl * t)], [.145, .13], TEU[(k * 5 + f) % 3], 6, 2, straight=True)
        for k in range(int(2 * hy / .42) + 1):
            y = -hy + .1 + k * .42
            t = min(hx, hy - abs(y)) * .99
            for f in (1, -1):
                m.tube([(f * (hx + .05), y, z0 + .04), (f * (hx - t), y, z0 + .06 + sl * t)], [.145, .13], TEU[(k * 5 + f) % 3], 6, 2, straight=True)
        for a in (1, -1):
            for b in (1, -1):
                m.tube([(a * hx, b * hy, z0 + .1), (a * r, 0, up + .1)], [.14, .14], TEU[1], 7, 2, straight=True)
        m.cap((-r, 0, up + .12), (r, 0, up + .12), .15, .15, TEU[1], 7)
        m.box((0, 0, z0 - .04), (2 * hx, 2 * hy, .12), WHITE, 0)
        # little tower with the bell
        m.box((0, 0, up + .25), (1.1, .9, .7), CREM, .03, seg=1)
        for s in (1, -1):
            m.box((s * .42, 0, up + 1.05), (.18, .5, 1.0), CREM, .03, seg=1)
        m.poly([(-.72, 0), (.72, 0), (0, .52)], .85, TEU[1], (0, 0, up + 1.55), bevel=.03)
        m.lathe([(.03, .44), (.10, .40), (.14, .18), (.22, .02), (.19, .0), (.02, .03)][::-1], GOLD, (0, 0, up + .82), 18)
        m.ell((0, 0, up + .80), .05, GOLD, 8, 6)
        # bunting between the windows
        for s in (1, -1):
            pts = [(s * (1.2 + i * .62), -3.52, 3.28 - .16 * math.sin(math.pi * i / 6)) for i in range(7)]
            m.tube(pts, [.01, .01], WHITE, 4, 12)
            for i in range(6):
                p = Vector(pts[i]).lerp(Vector(pts[i + 1]), .5)
                m.poly([(-.14, 0), (.14, 0), (0, -.27)], .02, COL[(i + (s > 0)) % 6], p)
        return m, e

    @asset('escola_porta', .3, .4, ground=False, angle=45)
    def porta():
        m, e = M(), M()
        w, h = 1.50, 2.40
        m.box((w / 2, 0, h / 2 + .01), (w, .09, h), COL[2], .02, seg=1)
        for s in (1, -1):
            m.box((w / 2, s * .05, .55), (1.14, .03, .72), H('#6FA9E8', .5), .02, seg=1)
            m.ell((w - .17, s * .10, 1.10), .05, GOLD, 10, 7)
            m.box((w / 2, s * .05, 1.70), (1.14, .03, 1.02), WHITE, .02, seg=1)
            e.box((w / 2, s * .062, 1.70), (1.00, .02, .88), H('#CFEBF7', .2), 0)
            m.box((w / 2, s * .075, 1.70), (.05, .02, .88), WHITE, 0)
        return m, e

    @asset('escola_dins', .6, .5, ground=False, angle=45, rays=18)
    def dins():
        m, e = M(), M()
        # blackboard with the lesson of the day
        m.box((0, 3.10, FL + 1.55), (3.7, .07, 1.50), W1, .03, seg=1)
        m.box((0, 3.055, FL + 1.55), (3.46, .03, 1.28), VERD, 0)
        m.box((0, 2.99, FL + .80), (3.5, .14, .05), W3, .01, seg=1)
        for k, c in enumerate((WHITE, GOLD, PINK, BLUE)):
            m.cap((-.9 + k * .22, 2.97, FL + .84), (-.78 + k * .22, 2.97, FL + .84), .016, .016, c, 6)
        text(m, 'Bon dia!', .40, WHITE, (-.62, 3.03, FL + 1.88), .004)
        text(m, '2 + 3 = 5', .30, H('#FFE07A', .9), (-.72, 3.03, FL + 1.34), .004)
        m.torus((1.12, 3.03, FL + 1.72), .22, .016, H('#FFD84D', .9), 20, 5, rot=(math.pi / 2, 0, 0))
        for k in range(8):
            a = TAU * k / 8
            m.cap((1.12 + math.cos(a) * .28, 3.03, FL + 1.72 + math.sin(a) * .28), (1.12 + math.cos(a) * .37, 3.03, FL + 1.72 + math.sin(a) * .37), .013, .013, H('#FFD84D', .9), 5)
        m.tube([(.72, 3.03, FL + 1.18), (.95, 3.03, FL + 1.27), (1.2, 3.03, FL + 1.16), (1.5, 3.03, FL + 1.28)], [.014, .014], H('#9BE07A', .9), 5, 12)
        # alphabet over it
        for k, s in enumerate('ABCDEFGHIJ'):
            x = -2.43 + k * .54
            m.box((x, 3.12, FL + 2.72), (.46, .04, .46), COL[k % 6], .02, seg=1)
            text(m, s, .36, WHITE, (x, 3.09, FL + 2.72), .006)
        # teacher's table with the globe, an apple and papers
        tx, ty = 3.1, 2.15
        m.box((tx, ty, FL + .74), (1.5, .75, .07), W1, .02, seg=1)
        for a in (1, -1):
            m.box((tx + a * .60, ty, FL + .36), (.22, .62, .70), W2, .02, seg=1)
        m.lathe([(.01, 0), (.14, 0), (.13, .03), (.025, .05), (.025, .13), (.01, .13)], W2, (tx + .42, ty, FL + .775), 14)
        m.ell((tx + .42, ty, FL + 1.10), .20, lambda q: H('#64B54F', .5) if noise.noise(Vector((q.x * 4, q.y * 4, q.z * 4 + 7))) > .05 else H('#3F8FDC', .4), 20, 14)
        m.torus((tx + .42, ty, FL + 1.10), .225, .012, GOLD, 24, 5, rot=(math.pi / 2, 0, .4))
        m.ell((tx - .10, ty - .12, FL + .84), (.075, .075, .068), RED, 12, 8)
        m.cap((tx - .10, ty - .12, FL + .89), (tx - .09, ty - .12, FL + .95), .007, .005, W2, 5)
        for k in range(3):
            m.box((tx - .45, ty + .02, FL + .80 + k * .045), (.34 - .03 * k, .25, .042), COL[k + 2], .006, rot=(0, 0, .1 * k), seg=1)
        # six small tables with their chairs, looking at the blackboard
        for i, x in enumerate((-2.7, -.55, 1.6)):
            for j, y in enumerate((.55, -1.35)):
                c = COL[(i * 2 + j) % 6]
                m.box((x, y, FL + .56), (1.15, .60, .06), H('#F6E6C6', .6), .025, seg=1)
                m.box((x, y, FL + .52), (1.05, .50, .05), c, 0)
                for a in (1, -1):
                    for b in (1, -1):
                        m.cap((x + a * .50, y + b * .23, FL), (x + a * .47, y + b * .21, FL + .52), .022, .022, STEEL, 5)
                m.box((x, y - .58, FL + .34), (.40, .38, .05), c, .02, seg=1)
                m.box((x, y - .78, FL + .58), (.40, .05, .26), c, .02, seg=1)
                for a in (1, -1):
                    m.cap((x + a * .17, y - .78, FL), (x + a * .17, y - .78, FL + .60), .016, .016, STEEL, 5)
                    m.cap((x + a * .17, y - .42, FL), (x + a * .17, y - .42, FL + .34), .016, .016, STEEL, 5)
                m.box((x - .20, y, FL + .597), (.34, .25, .012), WHITE, 0, rot=(0, 0, .12 * (i - 1)))
                m.cap((x + .10, y - .08, FL + .605), (x + .24, y + .06, FL + .605), .012, .012, COL[(i + j * 3 + 1) % 6], 6)
                m.lathe([(.045, 0), (.05, .12), (.01, .12)], COL[(i + j + 3) % 6], (x + .42, y + .14, FL + .59), 8)
                for k in range(3):
                    m.cap((x + .42, y + .14, FL + .66), (x + .40 + .03 * k, y + .13 + .02 * (k % 2), FL + .80), .010, .010, COL[(k * 2 + i) % 6], 5)
        # bookcase, on the left
        m.box((-4.62, 1.75, FL + .75), (.36, 1.9, 1.50), W3, .02, seg=1)
        rnd = random.Random(3)
        for r in range(3):
            m.box((-4.47, 1.75, FL + .30 + r * .46), (.12, 1.78, .38), H('#7A5434', .9), 0)
            y = .92
            while y < 2.55:
                w, h = rnd.uniform(.05, .09), rnd.uniform(.24, .34)
                m.box((-4.45, y + w / 2, FL + .12 + r * .46 + h / 2), (.16, w - .008, h), COL[rnd.randrange(6)], 0)
                y += w
        m.lathe([(.01, 0), (.10, 0), (.13, .16), (.02, .16)], COL[3], (-4.6, 1.2, FL + 1.50), 12)
        for k in range(7):
            a = k * 2.4
            m.tube([(-4.6, 1.2, FL + 1.64), (-4.6 + math.cos(a) * .10, 1.2 + math.sin(a) * .10, FL + 1.84), (-4.6 + math.cos(a) * .22, 1.2 + math.sin(a) * .22, FL + 1.80)], [.022, .030, .004], H('#5FAE4C', .8), 5, 6, flat=.35)
        # pegs with coats and bags, on the right
        m.box((4.80, -.7, FL + 1.30), (.05, 2.5, .12), W1, .01, seg=1)
        for k in range(5):
            y = -1.75 + k * .52
            m.cap((4.78, y, FL + 1.30), (4.68, y, FL + 1.32), .016, .020, GOLD, 6)
            if k % 2:
                m.ell((4.66, y, FL + .98), (.12, .17, .24), COL[(k * 2) % 6], 12, 9)
                m.ell((4.56, y, FL + .90), (.06, .12, .10), COL[(k * 2 + 1) % 6], 10, 7)
            else:
                m.lathe([(.20, 0), (.17, .30), (.07, .52), (.02, .54)], COL[(k + 3) % 6], (4.68, y, FL + .74), 12)
        # drawings of the children on the wall behind the teacher
        for k, (x, z) in enumerate(((3.05, 1.95), (3.75, 2.05), (-3.05, 1.90), (-3.72, 2.05), (3.42, 1.35), (-3.38, 1.28))):
            m.box((x, 3.125, FL + z), (.56, .02, .44), WHITE, 0, rot=(0, .05 * (-1) ** k, 0))
            if k % 3 == 0:  # house
                m.box((x, 3.105, FL + z - .06), (.20, .012, .16), COL[3], 0)
                m.poly([(-.14, 0), (.14, 0), (0, .12)], .012, COL[2], (x, 3.105, FL + z + .02))
            elif k % 3 == 1:  # flower
                m.cap((x, 3.108, FL + z - .17), (x, 3.108, FL + z), .008, .008, COL[5], 4)
                for a in range(5):
                    m.ell((x + math.cos(a * 1.257) * .06, 3.106, FL + z + .04 + math.sin(a * 1.257) * .06), (.038, .006, .038), COL[4], 7, 4)
                m.ell((x, 3.102, FL + z + .04), (.030, .006, .030), COL[0], 7, 4)
            else:  # fish
                m.ell((x - .02, 3.106, FL + z), (.13, .006, .075), COL[1], 10, 5)
                m.poly([(0, 0), (.10, .07), (.10, -.07)], .012, COL[1], (x + .09, 3.106, FL + z))
        # round rug with cushions to read
        for r, c in ((.98, COL[4]), (.72, COL[0]), (.46, COL[1]), (.22, WHITE)):
            m.lathe([(.01, 0), (r, 0), (r - .02, .014 + (1 - r) * .01), (.01, .015 + (1 - r) * .01)], c, (3.35, -.55, FL), 28)
        for k, (x, y) in enumerate(((3.0, -.25), (3.75, -.35), (3.35, -1.05))):
            m.ell((x, y, FL + .11), (.25, .25, .10), COL[(k * 2 + 3) % 6], 14, 8)
        for x in (-2.4, 1.6):  # lamps
            m.cap((x, 0, 3.5), (x, 0, FL + 2.75), .010, .010, BLACK, 4)
            m.lathe([(.30, 0), (.24, .12), (.05, .20), (.02, .21)], COL[1 if x < 0 else 3], (x, 0, FL + 2.56), 16)
            e.ell((x, 0, FL + 2.58), .09, H('#FFF0C4', .2), 8, 6)
        return m, e

    @asset('tanca_llapis', .3, .4, angle=45)
    def tanca():
        """2.4 m of fence made of coloured pencils."""
        m = M()
        for z in (.34, .76):
            m.box((0, .05, z), (2.4, .06, .10), WHITE, .01, seg=1)
        for k in range(8):
            llapis(m, -1.05 + k * .30, -.02, .92 + .07 * math.sin(k * 2.1), COL[k % 6], .10)
        return m

    @asset('llapis', .4, .5, angle=45)
    def gran():
        """Big pencil for the gate."""
        m = M()
        m.lathe([(.27, 0), (.27, .28)], PINK, seg=14)
        m.lathe([(.255, .28), (.255, .44)], STEEL, seg=14)
        llapis(m, 0, 0, 2.3, COL[0], .24, .44)
        return m

    @asset('xarranca', .1, .3, angle=45)
    def xarranca():
        """Hopscotch on tiles, from the first square (the nearest) to the sky. Squares of 0.9 m; the centres are in xarranca.ts."""
        m = M()
        for k, (x, y) in enumerate(((0, 0), (0, .96), (0, 1.92), (-.48, 2.88), (.48, 2.88), (0, 3.84), (-.48, 4.80), (.48, 4.80), (0, 5.76))):
            m.box((x, y, .015), (.92, .92, .05), WHITE, .01, seg=1)
            m.box((x, y, .022), (.80, .80, .05), COL[k % 6], .01, seg=1)
            text(m, str(k + 1), .62, WHITE, (x, y, .048), .004, (0, 0, 0))
        return m

    @asset('cistella', .4, .5, angle=45)
    def cistella():
        m = M()
        m.cap((0, .5, 0), (0, .5, 2.7), .07, .06, COL[2], 8)
        m.cap((0, .5, 2.6), (0, .08, 2.9), .05, .05, COL[2], 7)
        m.box((0, .05, 2.95), (1.35, .07, .95), WHITE, .03, seg=1)
        for a, b in (((.56, .03, .05), (0, .18)), ((.56, .03, .05), (0, -.18)), ((.05, .03, .40), (.26, 0)), ((.05, .03, .40), (-.26, 0))):
            m.box((b[0], .005, 2.86 + b[1]), a, RED, 0)
        m.torus((0, -.29, 2.62), .26, .022, H('#FF7A2A', .4), 22, 6)
        for k in range(10):
            a, b = TAU * k / 10, TAU * (k + .5) / 10
            m.cap((math.cos(a) * .26, -.29 + math.sin(a) * .26, 2.61), (math.cos(b) * .17, -.29 + math.sin(b) * .17, 2.22), .008, .008, WHITE, 3)
        return m

    @asset('pissarra_pati', .4, .5, angle=45)
    def pissarra():
        """Board on two legs at the gate, with the plan of the day."""
        m = M()
        for s in (1, -1):
            m.cap((s * .58, -.18, 0), (s * .50, .02, 1.50), .035, .03, W2, 6)
            m.cap((s * .58, .42, 0), (s * .50, .05, 1.46), .032, .028, W2, 6)
        m.box((0, -.06, 1.02), (1.26, .06, .86), W1, .02, rot=(-.13, 0, 0), seg=1)
        m.box((0, -.095, 1.02), (1.12, .03, .72), VERD, 0, rot=(-.13, 0, 0))
        text(m, 'A jugar!', .25, WHITE, (0, -.125, 1.10), .004, (math.pi / 2 - .13, 0, 0))
        m.tube([(-.34, -.15, .84), (-.10, -.15, .90), (.12, -.15, .82), (.36, -.15, .90)], [.012, .012], H('#FFD84D', .9), 5, 12)
        return m
