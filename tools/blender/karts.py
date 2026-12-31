"""Karts. The game joins these pieces: body + colours of the driver + theme.

Written in the axes of the game (x right, y up, z to the front) and turned at the end.
`kart_main` and `kart_accent` are white: the game tints them. Wheels go apart, all in one draw call.
"""
from kit import *

H = hexc
WHITE, DARK, STEEL, GOLD = H('#FFFAF2', .35), H('#33406B', .55), H('#C5CCDA', .22), H('#FFC933', .3)
PLAIN = (1, 1, 1, .3)
TURN = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game -> Blender


def sides(fn):
    for s in (1, -1):
        fn(s)


def main():
    b = M()
    b.box((0, .33, -.02), (.74, .20, 1.70), PLAIN, .09, seg=3)
    b.ell((0, .44, .60), (.31, .17, .50), PLAIN, 32, 20)
    b.ell((0, .40, .92), (.24, .12, .20), PLAIN, 24, 16)
    b.ell((0, .56, .30), (.31, .13, .17), PLAIN, 28, 16)  # dashboard
    for s in (1, -1):  # sides of the cockpit and arms of the wheels
        b.tube([(s * .30, .56, .32), (s * .36, .55, .0), (s * .36, .56, -.35), (s * .30, .60, -.62)], [.06, .07, .07, .06], PLAIN, 14, 14)
        b.tube([(s * .22, .36, .60), (s * .50, .30, .62)], [.055, .05], PLAIN, 10, 5)
        b.tube([(s * .22, .36, -.60), (s * .52, .32, -.60)], [.06, .055], PLAIN, 10, 5)
    return fuse(b, .022, 1300, 5)


def accent(two):
    m = M()
    for s in (1, -1):
        b = M()  # side pod with an air intake
        b.tube([(s * .47, .40, .40), (s * .50, .41, .10), (s * .49, .43, -.25), (s * .43, .44, -.46)], [.085, .13, .14, .07], PLAIN, 18, 16, flat=.95)
        m.join(fuse(b, .02, 300, 3))
        for (x, y, z, r) in ((.55, .27, .62, .31), (.60, .31, -.60, .36)):  # mudguards
            arc = [(s * x, y + math.cos(a) * r, z - math.sin(a) * r) for a in [math.radians(d) for d in (-52, -20, 12, 44, 72)]]
            m.tube(arc, [.10, .115, .10], PLAIN, 8, 8, flat=.28, up=(s, 0, 0))
    b = M()
    if two:
        b.box((0, .42, -.86), (.64, .32, .60), PLAIN, .12, seg=3)
        b.ell((0, .46, -1.08), (.30, .17, .14), PLAIN, 24, 14)
    else:
        b.ell((0, .50, -.78), (.30, .20, .27), PLAIN, 28, 18)
        b.ell((0, .56, -.62), (.20, .20, .16), PLAIN, 24, 14)
    m.join(fuse(b, .022, 420, 4))
    return m


def seat(z, y, w=.30):
    b = M()
    b.tube([(0, y, z + .26), (0, y - .02, z), (0, y + .05, z - .20), (0, y + .34, z - .31), (0, y + .54, z - .35)], [.05, .065, .075, .06, .045], DARK, 20, 18, flat=w / .065 * .92, up=(0, 1, .01))
    for s in (1, -1):
        b.tube([(s * w * .88, y + .03, z + .18), (s * w * .95, y + .07, z - .10), (s * w * .92, y + .32, z - .26), (s * w * .70, y + .52, z - .34)], [.035, .055, .055, .03], DARK, 12, 14)
    return fuse(b, .02, 520, 4)


def core(on):
    m = M()
    m.join(seat(-.20, .44))
    # white stripe that follows the nose, and a badge with a star
    pts = [z for z in [.40 + .60 * i / 12 for i in range(13)]]
    vs = []
    for z in pts:
        for x in (-.10, 0, .10):
            q = on.ray_cast(Vector((x, 2, z)), Vector((0, -1, 0)))[0]
            vs.append((q or Vector((x, .5, z))) + Vector((0, .009, .003)))
    m.add(vs, [[i * 3 + k, i * 3 + k + 3, i * 3 + k + 4, i * 3 + k + 1] for i in range(12) for k in (0, 1)], WHITE)
    # bumpers
    m.tube([(-.47, .29, .90), (-.36, .30, 1.04), (0, .31, 1.09), (.36, .30, 1.04), (.47, .29, .90)], [.05, .068, .05], WHITE, 9, 12)
    m.tube([(-.42, .31, -.96), (-.30, .31, -1.03), (0, .31, -1.05), (.30, .31, -1.03), (.42, .31, -.96)], [.045, .056, .045], WHITE, 8, 10)
    # steering wheel
    m.tube([(0, .60, .36), (0, .82, .15)], [.024, .022], DARK, 8, 2)
    m.torus((0, .82, .14), .145, .026, DARK, 20, 6, rot=(math.pi / 2 - .62 + math.pi, 0, 0))
    n = Vector((0, math.sin(.95), -math.cos(.95)))
    for a in (90, 210, 330):
        d = Vector((math.cos(math.radians(a)), 0, 0)) + n.cross(Vector((1, 0, 0))) * math.sin(math.radians(a))
        m.tube([(0, .82, .14), tuple(Vector((0, .82, .14)) + d * .14)], [.018, .014], STEEL, 6, 2)
    m.ell((0, .825, .135), .036, GOLD, 12, 8)
    for s in (1, -1):
        d = Vector((s * .10, .10, 1)).normalized().to_track_quat('Z', 'Y').to_euler()  # headlights
        m.lathe([(.02, -.12), (.07, -.10), (.105, 0), (.112, .025), (.095, .035), (.088, .015), (.02, .012)], STEEL, (s * .235, .52, .90), 14, rot=d)
        m.ell((s * .240, .523, .925), (.086, .086, .045), H('#FFF3B0', .12), 12, 7)
        m.lathe([(.02, 0), (.052, 0), (.058, .10), (.078, .26), (.092, .30), (.080, .30), (.05, .16), (.02, .14)][::-1], lambda q: DARK if q.z > .13 and math.hypot(q.x, q.y) < .06 else STEEL, (s * .17, .52, -.88), 11, rot=(math.pi - .22, 0, 0))
        m.lathe([(.02, 0), (.062, 0), (.066, .02), (.05, .03), (.02, .03)], STEEL, (s * .505, .42, .47), 12)
        m.box((s * .40, .40, -1.0), (.10, .07, .03), H('#E8434A', .2), .012)
    return m


def second():
    m = seat(-.82, .57, .27)
    return m


def shell():
    """Beach: a scallop on the nose."""
    m = M()
    for i in range(-3, 4):
        a = i * .30
        L = .24 * math.cos(a * .8)
        tip = Vector((math.sin(a) * L, .02, math.cos(a) * L))
        c = Vector((0, .615, .56))
        m.tube([c, c + tip * .55 + Vector((0, .035, 0)), c + tip + Vector((0, -.012, 0))], [.012, .030, .036], H('#FF9CC4' if i % 2 else '#FFD9E6', .4), 8, 6)
    m.ell((0, .612, .55), (.05, .026, .03), H('#FF9CC4', .4), 10, 6)
    return m


def board():
    m = M()
    r = Euler((-.2, 0, 0)).to_matrix()
    c = Vector((.36, 1.02, -.86))
    out = [(math.sin(u) * .19 * (1 - .25 * math.cos(u) ** 3), -math.cos(u) * .74) for u in [TAU * i / 26 for i in range(26)]]
    m.poly(out, .05, H('#FFFAF2', .25), c, rot=(-.2, 0, 0), bevel=.018, puff=.012)
    # drawn standing: x, z of the outline are x, y here
    m.v = [c + Matrix.Rotation(-.2, 3, 'X') @ Vector((q.x, q.z, q.y)) for q in [Matrix.Rotation(.2, 3, 'X') @ (v - c) for v in m.v]]
    p = M()
    for x, k in ((0, '#FF6FA8'), (.055, '#49C3DC'), (-.055, '#FFC933')):
        for s in (1, -1):
            p.box(c + r @ Vector((x, 0, s * .036)), (.026, 1.05 if x == 0 else .86, .012), H(k, .3), .004)
    m.join(p)
    return m


def snow():
    m = M()
    for s in (1, -1):  # skis with a bent tip, and their poles
        m.tube([(s * .47, .62, -.92), (s * .47, .60, .0), (s * .47, .61, .82), (s * .47, .68, 1.02), (s * .47, .80, 1.12)], [.055, .055, .05, .035], GOLD, 8, 18, flat=.26, up=(1, 0, 0))
        for z in (-.28, .26):
            m.box((s * .47, .63, z), (.13, .05, .07), DARK, .015)
        m.tube([(s * .40, .66, -.85), (s * .40, .66, .55)], [.012, .012], STEEL, 6, 2)
        m.lathe([(.01, -.01), (.045, 0), (.01, .01)], DARK, (s * .40, .66, .42), 10)
    m.tube([(-.30, .62, -.80), (-.30, 1.50, -.82)], [.016, .013], DARK, 6, 2)
    n = 9
    vs = []
    for d in (.007, -.007):
        for i in range(n):
            u = i / (n - 1)
            for y in (1.48 - .02 * u, 1.24 + .05 * u):
                vs.append((-.30 + d + .035 * math.sin(u * 6), y, -.82 - .36 * u))
    k = n * 2
    fs = []
    for i in range(n - 1):
        a = i * 2
        fs += [[a, a + 2, a + 3, a + 1], [k + a, k + a + 1, k + a + 3, k + a + 2], [a, k + a, k + a + 2, a + 2], [a + 1, a + 3, k + a + 3, k + a + 1]]
    fs += [[0, 1, k + 1, k], [k - 2, 2 * k - 2, 2 * k - 1, k - 1]]
    m.add(vs, fs, H('#EF4B52', .6))
    b = M()
    b.ell((-.30, 1.54, -.82), .078, WHITE, 18, 12)
    m.join(fuse(b, .02, 160, 0, shape=lambda p, q: p + q * .012 * noise.noise(p * 60)))
    return m


def plane():
    m = M()
    for s in (1, -1):
        b = M()
        b.tube([(s * .52, .52, .02), (s * .84, .57, .0), (s * 1.17, .645, -.04)], [.19, .165, .11], WHITE, 18, 10, flat=.20, up=(0, 0, 1))
        m.join(fuse(b, .018, 280, 3, paint=lambda p, n: mix(WHITE, GOLD, smooth(1.0, 1.03, abs(p.x)))))
        m.ell((s * .84, .60, .06), (.045, .02, .045), H('#49C3DC', .3), 10, 6)
    c = Vector((0, .60, 1.13))  # propeller
    m.ell((0, .46, 1.10), (.055, .055, .075), GOLD, 14, 8)
    for a in (20, 140, 260):
        d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
        m.tube([Vector((0, .46, 1.12)), Vector((0, .46, 1.12)) + d * .11, Vector((0, .46, 1.12)) + d * .20], [.018, .034, .018], WHITE, 8, 6, flat=.3, up=d.cross(Vector((0, 0, 1))))
    return m


def tail():
    b = M()
    b.tube([(0, .62, -.82), (0, .92, -.92), (0, 1.18, -1.02)], [.17, .15, .10], WHITE, 16, 10, flat=.20, up=(0, .2, 1))
    b.tube([(-.36, 1.20, -1.02), (0, 1.20, -1.0), (.36, 1.20, -1.02)], [.085, .115, .085], GOLD, 16, 12, flat=.24, up=(0, 0, 1))
    return fuse(b, .018, 420, 2)


def wheel():
    m = M()
    T, T2 = H('#39415C', .8), H('#4B5474', .8)
    q = (0, math.pi / 2, 0)
    m.lathe([(.15, -.05), (.168, -.115), (.225, -.130), (.272, -.105), (.285, -.05), (.285, .05), (.272, .105), (.225, .130), (.168, .115), (.15, .05)], T, seg=18, rot=q)
    for i in range(9):  # tread
        a = TAU * i / 9
        for s in (1, -1):
            r = Matrix.Rotation(a + s * .14, 4, 'X')
            b = M().box((0, 0, 0), (.085, .028, .075), T2, 0)
            m.join(b, r @ Matrix.Translation((s * .052, .284, 0)) @ Matrix.Rotation(s * .35, 4, 'Y'))
    for s in (1, -1):
        m.lathe([(.02, .055), (.06, .075), (.12, .070), (.150, .095), (.172, .118), (.176, .10), (.168, .08)], WHITE, seg=16, rot=(0, s * math.pi / 2, 0))
        star = [((.115 if i % 2 == 0 else .055) * math.sin(math.pi * i / 5), (.115 if i % 2 == 0 else .055) * math.cos(math.pi * i / 5)) for i in range(10)]
        m.poly(star, .03, GOLD, (s * .080, 0, 0), rot=(0, 0, math.pi / 2), bevel=.008)
        m.ell((s * .098, 0, 0), (.018, .034, .034), WHITE, 8, 5)
    return m


def build():
    body = main()
    fix(body)
    p = {'main': body, 'accent_u': accent(False), 'accent_dos': accent(True), 'nucli': core(body.bvh()), 'dos': second(), 'sorra': shell(), 'sorra_u': board(),
         'neu': snow(), 'illes': plane(), 'illes_u': tail(), 'roda': wheel()}
    near = {'main': ('accent_u', 'nucli'), 'accent_u': ('main', 'nucli'), 'accent_dos': ('main', 'dos'), 'nucli': ('main', 'accent_u'), 'dos': ('accent_dos',)}
    out = {}
    for m in p.values():
        fix(m)
    for k, m in p.items():
        others = [p[q] for q in near.get(k, ())]
        ao(m, .28, .62, 24, others=[M().join(o) for o in others])
    for k, m in p.items():
        t = M().join(m, TURN)
        out['kart_' + k] = (t, None, 38)
    return out
