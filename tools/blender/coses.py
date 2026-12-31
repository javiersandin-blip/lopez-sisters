"""Coses dels jocs nous: mar (taules, rem, boies, aneguets, dofi), castells de sorra, minigolf, raco de lectura i sorpreses amagades. Front = -Y."""
from kit import *
from neu import eyes, heart
import cavalls

H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .4), H('#F7B92E', .3)
RED, BLUE, PINK, TEAL, GREEN = H('#E8434A', .4), H('#2F86E0', .4), H('#FF6FA8', .4), H('#37B8AE', .45), H('#4FAE55', .6)
W1, W2, W3 = H('#B8794A', .7), H('#8E5732', .75), H('#D79A62', .7)
SAND, SAND2, WET = H('#F2D79C', .9), H('#DDB775', .9), H('#C79C5E', .85)
STEEL = H('#C5CCDA', .3)
RAINBOW = [H(c, .55) for c in ('#FF8FB8', '#FFB86B', '#FFE27A', '#8FE0A0', '#7CC8FF', '#C3A2FF')]


# ------------------------------------------------------------------ sea
def taula(c, c2):
    """Paddle board, 3 m long. Origin at the water line; the feet go at z = .10."""
    m = M()
    n = 26
    L, W = 1.5, .39

    def half(u):
        return W * max(0.0, 1 - abs(u) ** 2.7) ** .5 * (1 - .10 * u)
    vs, fs = [], []
    k = 12
    for i in range(n + 1):
        u = -1 + 2 * i / n
        w = max(.004, half(u))
        rise = .16 * max(0, -u - .35) ** 1.7
        for j in range(k):
            a = TAU * j / k
            z = .035 + .062 * (abs(math.sin(a)) ** .55) * (1 if math.sin(a) > 0 else -1)
            vs.append((w * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)), u * L, z + rise))
    for i in range(n):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k
            fs.append([a, a + k, b + k, b])
    fs += [list(range(k))[::-1], [n * k + j for j in range(k)]]  # closed ends, or Blender turns it inside out

    def col(p):
        if p.z < .02:
            return WHITE
        s = abs(p.x) / max(.05, half(p.y / L))
        if s > .80:
            return c2
        if -.55 < p.y < .72 and s < .66:
            return mix(H('#5E6B80', .9), H('#7E8CA3', .9), .5 + .5 * math.sin(p.x * 70))
        if p.y < -.62 and abs(p.y + .82 - abs(p.x) * .9) < .06:
            return WHITE
        return c
    m.add(vs, fs, col)
    m.poly([(0, 0), (.20, 0), (.05, -.20)], .02, BLACK, (0, 1.10, 0), rot=(0, 0, math.pi / 2))
    return m


def rem(c):
    """Paddle, held at the origin, blade down."""
    m = M()
    m.cap((0, 0, -.98), (0, 0, .62), .017, .017, STEEL, 8)
    m.cap((-.07, 0, .63), (.07, 0, .63), .021, .021, c, 8)
    m.ell((0, 0, -1.18), (.105, .020, .24), c, 16, 12)
    m.ell((0, -.012, -1.18), (.030, .020, .19), WHITE, 10, 8)
    return m


def boia(c):
    """Gate buoy with a flag."""
    m = M()
    m.lathe([(.02, -.30), (.26, -.24), (.38, .0), (.33, .16), (.13, .30), (.09, .74), (.02, .76)], lambda p: WHITE if .02 < p.z < .15 or .42 < p.z < .56 else c, seg=22)
    m.torus((0, 0, -.02), .385, .055, H('#F7F2E6', .6), 24, 8)
    m.cap((0, 0, .74), (0, 0, 1.75), .022, .018, STEEL, 8)
    m.poly([(0, 0), (.62, -.20), (0, -.42)], .03, c, (.01, 0, 1.72))
    m.ell((0, 0, 1.78), .045, GOLD, 10, 8)
    return m


def aneguet():
    """Rubber duck."""
    m, b = M(), M()
    Y = H('#FFD02E', .35)
    b.ell((0, .02, .15), (.27, .33, .20), Y, 26, 16)
    b.ell((0, .30, .26), (.13, .14, .11), Y, 16, 10)
    b.ell((0, -.17, .46), (.185, .18, .18), Y, 24, 16)
    b.ell((0, -.12, .28), (.15, .15, .14), Y, 18, 12)
    m.join(fuse(b, .018, 900, 3))
    for s in (1, -1):
        m.ell((s * .245, .06, .20), (.055, .18, .10), H('#F9B91C', .4), 12, 8, rot=(.35, 0, 0))
    eyes(m, (0, -.325, .505), .080, .030)
    m.ell((0, -.36, .425), (.085, .085, .026), H('#FF7A2A', .4), 14, 8)
    m.ell((0, -.345, .395), (.060, .060, .018), H('#E05A1C', .4), 12, 6)
    return m


def dofi():
    """Dolphin, 1.9 m. Origin in the middle of the body, nose to the front."""
    m, b = M(), M()
    A, B = H('#5E93C8', .3), H('#F1F7FB', .35)
    b.tube([(0, -.98, -.03), (0, -.78, .0), (0, -.45, .05), (0, .0, .06), (0, .45, .02), (0, .86, -.04)], [.045, .10, .215, .245, .150, .045], A, 22, 26)
    b.tube([(0, -.02, .26), (0, .13, .42), (0, .27, .47)], [.10, .058, .012], A, 12, 8, flat=.35, up=(0, 1, 0))
    for s in (1, -1):
        b.tube([(s * .17, -.28, -.07), (s * .34, -.13, -.19), (s * .43, .02, -.24)], [.085, .062, .012], A, 12, 8, flat=.35)
        b.tube([(0, .82, -.04), (s * .17, .98, -.03), (s * .30, 1.10, -.02)], [.060, .058, .010], A, 12, 8, flat=.32)
    m.join(fuse(b, .021, 1700, 4, paint=lambda p, n: mix(A, B, smooth(-.02, -.10, p.z - .02 * math.cos(p.y * 3)) * smooth(.75, .45, p.y))))
    for s in (1, -1):
        e = Vector((s * .172, -.60, .045))
        m.ell(e, (.020, .030, .034), H('#14141C', .08), 12, 8)
        m.ell(e + Vector((s * .015, -.012, .014)), (.007, .009, .010), WHITE, 8, 6)
        m.tube([(s * .035, -.955, -.035), (s * .100, -.78, -.045), (s * .150, -.66, -.015)], [.006, .006], H('#38618C', .5), 5, 8)
    return m


# ------------------------------------------------------------------ sand castles
def galleda():
    m = M()
    m.lathe([(.02, .0), (.135, .0), (.175, .27), (.19, .27), (.19, .30), (.165, .30), (.150, .245), (.02, .245)], lambda p: SAND if p.z > .235 and math.hypot(p.x, p.y) < .155 else (WHITE if .10 < p.z < .16 else PINK), seg=24)
    m.tube([(-.175, 0, .28), (-.13, -.04, .42), (0, -.06, .48), (.13, -.04, .42), (.175, 0, .28)], [.013, .013], BLUE, 6, 16)
    return m


def grain(a):
    return lambda p: mix(SAND2, SAND, .55 + .35 * math.sin(p.x * 41 + p.z * 17 + a) * math.sin(p.y * 37 - p.z * 23) + .25 * smooth(0, .8, p.z))


def sorra(kind):
    """Pieces of a sand castle, footprint of about .9 m."""
    m = M()
    if kind == 0:  # tower with battlements
        m.lathe(cuts([(.45, 0), (.40, .55), (.44, .60), (.44, .70), (.30, .70), (.02, .70)], .2, .4), grain(0), seg=26)
        for k in range(7):
            a = TAU * k / 7
            m.box((math.cos(a) * .37, math.sin(a) * .37, .77), (.13, .17, .16), grain(1), .03, rot=(0, 0, a))
        m.box((0, -.42, .20), (.17, .06, .30), WET, .05)
    elif kind == 1:  # turret with a cone
        m.lathe(cuts([(.40, 0), (.34, .52), (.41, .56), (.40, .62), (.20, .92), (.02, 1.20)], .2, .4), grain(2), seg=26)
        for k in range(3):
            m.torus((0, 0, .70 + k * .15), .325 - k * .10, .020, SAND2, 22, 6)
        for s in (1, -1):
            m.ell((s * .16, -.345, .32), (.055, .035, .085), WET, 10, 8)
    else:  # round keep with shells
        m.lathe(cuts([(.46, 0), (.44, .26), (.36, .30), (.35, .52), (.24, .56), (.23, .74), (.12, .80), (.02, .82)], .13), grain(3), seg=26)
        for k in range(8):
            a = TAU * k / 8
            m.ell((math.cos(a) * .455, math.sin(a) * .455, .13), (.055, .055, .050), (PINK, WHITE, H('#FFC38A', .5))[k % 3], 10, 6)
    return m


def banderola():
    m = M()
    m.cap((0, 0, -.1), (0, 0, .62), .016, .012, W2, 6)
    m.poly([(0, 0), (.36, -.12), (0, -.24)], .018, RED, (.008, 0, .61))
    m.poly(heart(.060), .024, WHITE, (.115, 0, .49), bevel=.005)
    return m


# ------------------------------------------------------------------ minigolf
def putter(c):
    """Held at the origin, head down."""
    m = M()
    m.cap((0, 0, -.62), (0, 0, .10), .012, .014, STEEL, 8)
    m.cap((0, 0, .02), (0, 0, .24), .021, .024, c, 10)
    m.box((0, -.055, -.63), (.048, .19, .060), c, .018)
    m.box((0, -.055, -.60), (.012, .19, .012), WHITE, .003, seg=1)
    return m


def golf_bandera():
    m = M()
    m.cap((0, 0, -.12), (0, 0, 1.75), .022, .018, WHITE, 8)
    m.poly([(0, 0), (.62, -.20), (0, -.42)], .03, RED, (.014, 0, 1.72))
    m.ell((0, 0, 1.78), .045, GOLD, 10, 8)
    return m


def moli():
    """Little windmill over the lane: the ball goes through the door along Y, 0.9 m wide."""
    m = M()
    P1, P2 = H('#FFF4DF', .6), H('#F3DDB4', .65)
    for s in (1, -1):
        m.box((s * .78, 0, .55), (.62, 1.30, 1.10), P2, .06)
        m.box((s * .47, -.66, .45), (.08, .06, .90), BLUE, .02)
    m.box((0, 0, 1.02), (1.0, 1.30, .22), P2, .05)
    m.lathe([(.84, 1.08), (.62, 2.45), (.02, 2.46)], P1, seg=20)
    m.lathe([(.80, 2.40), (.86, 2.46), (.02, 3.25)], RED, seg=20)
    m.box((0, -.70, 1.70), (.34, .10, .40), BLUE, .05)
    m.box((0, -.74, 1.70), (.22, .06, .28), H('#BFE8FF', .2), .03)
    m.cap((0, -.50, 2.36), (0, -.92, 2.36), .075, .075, W2, 12)
    return m


def moli_aspes():
    m = M()
    m.ell((0, -.02, 0), .13, GOLD, 14, 10)
    for k in range(4):
        r = Matrix.Rotation(TAU * k / 4, 4, 'Y')
        q = M()
        q.box((0, 0, .70), (.07, .05, 1.35), W2, .015)
        q.box((.17, .01, .86), (.30, .025, .92), WHITE, .012)
        for j in range(4):
            q.box((.17, -.008, .52 + j * .23), (.31, .015, .025), RED, .003, seg=1)
        m.join(fix(q), r)
    return m


# ------------------------------------------------------------------ reading corner and table
def llibre(cover, open_col):
    """Big open book on a stand; the pages look at the reader (front)."""
    m = M()
    m.lathe([(.02, 0), (.24, 0), (.22, .05), (.05, .08), (.045, .66), (.02, .68)], W2, seg=16)
    q = M()
    q.box((0, 0, 0), (.86, .56, .035), cover, .012)
    for s in (1, -1):
        q.lathe([(.02, 0)], WHITE, seg=3)
        q.ell((s * .205, 0, .028), (.200, .250, .045), H('#FFFDF5', .7), 18, 8)
        for k in range(4):
            q.box((s * .205, .12 - k * .075, .074 - abs(k - 1.5) * .004), (.25 - .06 * (k % 2), .018, .006), open_col, .001, seg=1)
    q.box((.05, -.33, .02), (.05, .18, .012), RED, .002, seg=1)
    m.join(fix(q), Matrix.Translation((0, 0, .74)) @ Matrix.Rotation(math.radians(28), 4, 'X'))
    return m


def prestatge():
    """Low bookcase full of coloured books."""
    m = M()
    m.box((0, .13, .55), (1.10, .04, 1.10), W2, .01)
    for x in (-.55, .55):
        m.box((x, 0, .55), (.05, .30, 1.10), W1, .015)
    for z in (.03, .38, .73, 1.10):
        m.box((0, 0, z), (1.14, .32, .045), W3, .015)
    rnd = random.Random(5)
    C = [RED, BLUE, PINK, TEAL, GREEN, GOLD, H('#8D6BE0', .5), H('#FF9A2E', .5), WHITE]
    for z in (.055, .405, .755):
        x = -.49
        while x < .42:
            w, h = rnd.uniform(.045, .085), rnd.uniform(.20, .29)
            m.box((x + w / 2, -.01, z + h / 2), (w * .94, .21, h), C[rnd.randrange(9)], .008, seg=1)
            x += w
    m.ell((.36, 0, 1.24), (.11, .10, .12), H('#C98F5E', .8), 14, 10)
    m.ell((.36, -.02, 1.40), (.085, .080, .080), H('#C98F5E', .8), 14, 10)
    for s in (1, -1):
        m.ell((.36 + s * .065, 0, 1.47), .030, H('#C98F5E', .8), 8, 6)
    eyes(m, (.36, -.095, 1.415), .030, .010)
    return m


def taula_fitxes():
    """Round garden table with number tiles and two stools."""
    m = M()
    m.lathe([(.02, 0), (.34, 0), (.30, .05), (.07, .10), (.06, .66), (.20, .70), (.78, .71), (.80, .74), (.78, .77), (.02, .77)], lambda p: W3 if p.z > .69 else W2, seg=32)
    for s in (1, -1):
        m.lathe([(.02, .38), (.23, .38), (.25, .42), (.22, .47), (.02, .47)], (PINK if s > 0 else BLUE), (s * 1.12, 0, 0), 20)
        for k in range(3):
            a = TAU * k / 3 + .4
            m.cap((s * 1.12 + math.cos(a) * .12, math.sin(a) * .12, .40), (s * 1.12 + math.cos(a) * .20, math.sin(a) * .20, 0), .026, .022, W2, 7)
        m.box((s * .50, 0, .815), (.05, .62, .05), W1, .01, rot=(0, 0, 0))
        for k in range(6):
            m.box((s * .46, -.24 + k * .095, .84), (.022, .080, .115), WHITE, .006, rot=(0, s * .22, 0), seg=1)
    C = [RED, BLUE, H('#F29A1E', .5), BLACK]
    for r in range(3):
        for k in range(4 - r % 2):
            x, y = -.17 + k * .092 + r * .02, -.20 + r * .19
            m.box((x, y, .782), (.080, .115, .024), WHITE, .006, seg=1)
            m.ell((x, y + .015, .796), (.018, .022, .004), C[r if r < 2 else k], 8, 4)
    return m


# ------------------------------------------------------------------ hidden surprises
UNI = dict(h=.62, l=.43, r=.225, g=.125, up=.47, fw=.30, k=.92, c=('#FFFFFF', '#DCD3F2', '#FFF6FB', '#FF4FA0', '#FF4FA0', '#C3A2FF', '#F7B92E'))


def unicorn():
    out = cavalls.bestia(UNI)
    k, hx = UNI['k'], Vector((0, -UNI['fw'], UNI['up']))
    for p in ('cap', 'cua'):
        m = out[p]
        mane = H('#FF4FA0', .65)
        for i, c in enumerate(m.c):
            if abs(c[1] - mane[1]) < .12 and c[0] > .5 and abs(c[2] - mane[2]) < .15:
                t = (m.v[i].z * 7.5 + m.v[i].y * 3.0) % 6
                a = int(t) % 6
                m.c[i] = mix(RAINBOW[a], RAINBOW[(a + 1) % 6], smooth(.55, 1, t - int(t)))
    c = out['cap']
    b = hx + Vector((0, -.055 * k, .150 * k))
    d = Vector((0, -.42, .90)).normalized()
    c.tube([tuple(b - d * .02), tuple(b + d * .15), tuple(b + d * .34)], [.036, .024, .004], GOLD, 12, 16, groove=3, depth=.22, twist=9.0)
    c.torus(b + d * .01, .040, .010, WHITE, 16, 6, rot=d.to_track_quat('Z', 'Y').to_euler())
    return out


def tio():
    """Christmas log with its red cap and blanket."""
    m = M()
    B1, B2 = H('#9A6238', .8), H('#6E4224', .85)
    R = Matrix.Translation((0, 0, .50)) @ Matrix.Rotation(-.16, 4, 'X')
    q = M()
    q.lathe(cuts([(.02, -.78), (.27, -.78), (.300, -.74), (.310, 0), (.300, .68), (.285, .72), (.02, .72)], .15), lambda p: mix(B2, B1, .5 + .5 * math.sin(math.atan2(p.y, p.x) * 9 + p.z * 3)), seg=36, rot=(math.pi / 2, 0, 0), wob=lambda a, z: 1 + .03 * math.cos(a * 9))
    q.lathe([(.02, 0), (.10, .004), (.105, .0), (.19, .004), (.195, .0), (.29, .002)], lambda p: H('#E9BE86', .7) if int(math.hypot(p.x, p.y) / .05) % 2 else H('#D9A468', .7), (0, -.725, 0), 30, rot=(math.pi / 2, 0, 0))
    eyes(q, (0, -.745, .075), .105, .048)
    q.ell((0, -.765, -.015), (.048, .050, .045), H('#E0574A', .5), 14, 10)
    q.tube([(-.13, -.735, -.095), (0, -.750, -.155), (.13, -.735, -.095)], [.014, .014], BLACK, 6, 12)
    for s in (1, -1):
        q.ell((s * .185, -.730, -.040), (.042, .014, .032), H('#FF9FA8', .6), 10, 6)
    # cap
    q.lathe([(.325, 0), (.335, .10), (.31, .12), (.29, .20), (.22, .34), (.02, .42)], lambda p: BLACK if p.z < .115 else RED, (0, -.55, .20), 26, rot=(.10, 0, 0))
    q.tube([(0, -.55, .56), (.16, -.56, .62), (.34, -.60, .50), (.40, -.62, .36)], [.17, .13, .08, .05], RED, 12, 14)
    # blanket
    for r, c, y0, y1 in ((.335, RED, -.10, .70), (.342, WHITE, .04, .09), (.342, WHITE, .24, .29), (.342, WHITE, .44, .49), (.342, GOLD, -.10, -.06), (.342, GOLD, .66, .70)):
        vs, fs, n = [], [], 18
        for y in (y0, y1):
            for i in range(n + 1):
                a = -2.0 + 4.0 * i / n
                vs.append((math.sin(a) * r, y, math.cos(a) * r))
        for i in range(n):
            fs.append([i, i + 1, n + 2 + i, n + 1 + i])
            fs.append([i, n + 1 + i, n + 2 + i, i + 1])
        q.add(vs, fs, c)
    m.join(fix(q), R)
    for s in (1, -1):
        m.cap((s * .15, -.42, .30), (s * .22, -.50, 0), .040, .032, B2, 8)
    return m


def balena():
    """Whale, 7 m, seen from the beach. Origin at the water line."""
    m, b = M(), M()
    A, B = H('#3F6FA8', .35), H('#E9F2F8', .4)
    b.ell((0, -.6, .1), (1.45, 2.3, 1.25), A, 30, 20)
    b.tube([(0, 1.0, .1), (0, 2.6, .2), (0, 3.9, .95), (0, 4.4, 1.6)], [1.10, .60, .28, .14], A, 18, 12)
    for s in (1, -1):
        b.tube([(0, 4.35, 1.55), (s * .60, 4.60, 2.00), (s * 1.15, 4.55, 2.30)], [.20, .26, .04], A, 12, 8, flat=.4)
        b.tube([(s * 1.2, -.9, -.2), (s * 1.95, -.4, -.30), (s * 2.4, .1, -.32)], [.34, .30, .05], A, 12, 8, flat=.35)
    m.join(fuse(b, .10, 1700, 4, paint=lambda p, n: mix(A, B, smooth(-.05, -.35, p.z) * smooth(2.4, .8, p.y))))
    for s in (1, -1):
        e = Vector((s * 1.22, -1.75, .20))
        m.ell(e, (.09, .15, .17), H('#14141C', .08), 14, 10)
        m.ell(e + Vector((s * .07, -.06, .06)), (.035, .045, .05), WHITE, 8, 6)
        m.ell(e + Vector((s * -.10, -.28, -.28)), (.10, .16, .10), H('#FF9FBE', .6), 10, 8)
        m.tube([(0, -2.87, -.08), (s * .75, -2.45, -.12), (s * 1.18, -1.85, -.10)], [.035, .035], H('#274A74', .5), 6, 12)
    return m


def ampolla():
    """Bottle with a letter."""
    m = M()
    G = H('#8FE0C8', .1)
    q = M()
    P = H('#FFF6DE', .8)
    q.lathe(cuts([(.02, 0), (.13, 0), (.15, .03), (.15, .34), (.055, .46), (.052, .58), (.066, .59), (.066, .62), (.02, .62)], .10, .28), lambda p: P if .10 <= p.z <= .28 else G, seg=20)
    q.poly(heart(.055), .02, RED, (0, -.150, .19), bevel=.004)
    q.cap((0, 0, .60), (0, 0, .69), .045, .050, H('#C99358', .8), 10)
    m.join(fix(q), Matrix.Translation((0, 0, .05)) @ Matrix.Rotation(1.15, 4, 'X'))
    return m


def ieti():
    """Shy snow giant who peeps out."""
    m, b = M(), M()
    F, S = H('#F4FAFF', .85), H('#8FC1E8', .6)
    b.ell((0, .02, .95), (.68, .56, .85), F, 26, 18)
    b.ell((0, -.03, 1.85), (.50, .46, .46), F, 24, 16)
    for s in (1, -1):
        b.tube([(s * .55, 0, 1.40), (s * .82, -.05, 1.05), (s * .86, -.14, .62)], [.22, .20, .19], F, 14, 10)
        b.tube([(s * .28, 0, .4), (s * .30, -.02, .06)], [.27, .25], F, 14, 6)
        b.ell((s * .30, -.14, .08), (.25, .34, .12), F, 14, 8)
        b.ell((s * .33, .02, 2.26), (.12, .10, .12), F, 10, 8)
    m.join(fuse(b, .042, 2100, 1))
    m.ell((0, -.30, 1.86), (.36, .24, .32), S, 22, 14)
    eyes(m, (0, -.525, 1.95), .135, .058)
    m.ell((0, -.555, 1.845), (.050, .035, .036), H('#3E6FA0', .4), 10, 8)
    m.tube([(-.14, -.525, 1.745), (0, -.550, 1.690), (.14, -.525, 1.745)], [.016, .016], H('#274A74', .5), 6, 10)
    for s in (1, -1):
        m.ell((s * .062, -.538, 1.690), (.020, .012, .030), WHITE, 8, 6)
        m.ell((s * .235, -.495, 1.80), (.055, .02, .040), H('#FF9FBE', .6), 10, 6)
        m.tube([(s * .22, -.10, 2.24), (s * .33, -.12, 2.42), (s * .30, -.16, 2.56)], [.055, .040, .008], H('#C9B18C', .6), 10, 8)
    m.torus((0, -.03, 1.46), .40, .095, RED, 26, 10)
    m.box((.20, -.50, 1.22), (.19, .08, .44), RED, .03, rot=(.10, 0, 0))
    return m


def models(asset):
    asset('taula_mar', .2, .4, ground=False)(lambda: taula(PINK, H('#FFE27A', .4)))
    asset('taula_mir', .2, .4, ground=False)(lambda: taula(H('#3FA7E8', .4), H('#FFB02E', .4)))
    asset('rem_mar', .1, .3, ground=False)(lambda: rem(PINK))
    asset('rem_mir', .1, .3, ground=False)(lambda: rem(BLUE))
    asset('boia_v', .3, .4, ground=False)(lambda: boia(RED))
    asset('boia_b', .3, .4, ground=False)(lambda: boia(BLUE))
    asset('aneguet', .2, .4, ground=False)(aneguet)
    asset('dofi', .3, .4, ground=False)(dofi)
    asset('galleda', .15, .5)(galleda)
    for k in range(3):
        asset(f'sorra{k}', .25, .6)(lambda k=k: sorra(k))
    asset('banderola', .1, .3, ground=False)(banderola)
    asset('putter_mar', .1, .3, ground=False)(lambda: putter(PINK))
    asset('putter_mir', .1, .3, ground=False)(lambda: putter(BLUE))
    asset('golf_bandera', .2, .3, ground=False)(golf_bandera)
    asset('moli', .5, .6)(moli)
    asset('moli_aspes', .3, .4, ground=False)(moli_aspes)
    asset('llibre_acudits', .25, .5)(lambda: llibre(H('#FF9A2E', .5), H('#E8434A', .6)))
    asset('llibre_busca', .25, .5)(lambda: llibre(H('#2FA79B', .5), H('#2F86E0', .6)))
    asset('prestatge', .25, .6)(prestatge)
    asset('taula_fitxes', .3, .6)(taula_fitxes)
    asset('tio', .3, .6)(tio)
    asset('balena', .9, .4, ground=False)(balena)
    asset('ampolla', .15, .3)(ampolla)
    asset('ieti', .5, .5)(ieti)


def build():
    out = {}
    for p, m in unicorn().items():
        ao(m, .35, .4, 22)
        out[f'uni_{p}'] = (m, None, 60)
    return out
