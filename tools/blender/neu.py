"""Andorra: refugi, telecadira, esquis, trineu, portes d'eslalom, mur i dianes de neu i les peces del ninot. Front = -Y."""
from kit import *

H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .4), H('#F7B92E', .3)
RED, BLUE, PINK = H('#E8434A', .4), H('#2F86E0', .4), H('#FF6FA8', .4)
SNOW, SHADE = H('#FFFFFF', .55), H('#CFE4F6', .6)
W1, W2, W3 = H('#B8794A', .7), H('#8E5732', .75), H('#D79A62', .7)
STEEL, DARK = H('#AEBBCB', .35), H('#56647A', .4)


def snow(p):
    return mix(SHADE, SNOW, smooth(-.2, .5, p.z))


def eyes(m, c, dx, r):
    for s in (1, -1):
        p = Vector(c) + Vector((s * dx, 0, 0))
        m.ell(p, (r, r * .6, r * 1.15), BLACK, 12, 8)
        m.ell(p + Vector((r * .25, -r * .5, r * .4)), (r * .30, r * .2, r * .30), WHITE, 8, 6)


def refugi():
    """Mountain hut: stone foot, log walls, thick snow on the roof, skis by the door."""
    m, e, low = M(), M(), M()
    hw, hd, zw, zr = 2.6, 2.0, 2.5, 4.35
    m.box((0, 0, .32), (2 * hw + .2, 2 * hd + .2, .84), H('#9A939C', .85), .08)
    rnd = random.Random(4)
    for s in (-1, 1):
        for k in range(9):
            m.ell((-hw + .3 + k * .6, s * (hd + .08), .22 + rnd.random() * .3), (.27, .10, .17), mix(H('#8A8592', .85), H('#C9C1C0', .85), rnd.random()), 8, 6)
    for k in range(7):
        z = .86 + k * .25
        c = (W1, W3, W2)[k % 3]
        for s in (-1, 1):
            m.cap((-hw - .16, s * hd, z), (hw + .16, s * hd, z), .135, .135, c, 8)
            m.cap((s * hw, -hd - .16, z + .02), (s * hw, hd + .16, z + .02), .135, .135, c, 8)
    m.box((0, 0, 1.6), (2 * hw - .06, 2 * hd - .06, 1.9), W2, .02, seg=1)
    # gables, on the front and the back
    for s in (-1, 1):
        m.poly([(-hw, zw), (hw, zw), (0, zr)], .16, W3, (0, s * (hd - .02), 0))
    # roof: planks and a cushion of snow with soft edges
    a = math.atan2(zr - zw, hw)
    L = math.hypot(hw, zr - zw) + .62
    for s in (-1, 1):
        cx, cz = s * (hw / 2 + .22), (zw + zr) / 2 - .13
        m.box((cx, 0, cz), (L, 2 * hd + 1.1, .12), W2, .03, rot=(0, s * a, 0))
        m.box((cx + s * math.sin(a) * .02, 0, cz + .21), (L + .10, 2 * hd + 1.2, .34), snow, .15, rot=(0, s * a, 0), seg=3)
    m.tube([(0, -hd - .62, zr + .22), (0, 0, zr + .30), (0, hd + .62, zr + .22)], [.26, .30, .26], SNOW, 12, 8)
    # chimney
    m.box((1.35, .7, 4.25), (.56, .56, 1.3), H('#A79EA6', .85), .05)
    m.ell((1.35, .7, 4.95), (.40, .40, .16), SNOW, 14, 8)
    # door with a heart window, two lit windows with flower boxes
    y = -hd - .15
    m.box((-.55, y, 1.52), (1.12, .10, 1.72), W3, .04)
    m.box((-.55, y - .05, 1.50), (.92, .08, 1.56), H('#C4483D', .55), .04)
    m.ell((-.22, y - .12, 1.45), .05, GOLD, 10, 7)
    e.box((-.55, y - .10, 1.92), (.30, .03, .30), H('#FFE3A0', .3), .06)
    m.box((1.25, y, 1.72), (1.12, .10, .98), WHITE, .04)
    e.box((1.25, y - .04, 1.72), (.92, .06, .78), H('#FFE3A0', .3), .03)
    m.box((1.25, y - .08, 1.72), (.06, .04, .80), WHITE, .01, seg=1)
    m.box((1.25, y - .08, 1.72), (.94, .04, .06), WHITE, .01, seg=1)
    m.box((1.25, y - .16, 1.14), (1.16, .24, .18), W2, .04)
    m.ell((1.25, y - .16, 1.26), (.56, .13, .10), SNOW, 14, 8)
    # step, skis against the wall and the sign
    m.box((-.55, y - .42, .42), (1.5, .8, .22), H('#B7AFB6', .85), .06)
    for x, c in ((2.08, RED), (2.30, RED), (-1.92, BLUE), (-1.70, BLUE)):
        m.box((x, y - .16, 1.52), (.13, .05, 1.62), c, .02, rot=(-.10, 0, 0))
        m.ell((x, y - .24, 2.33), (.065, .03, .13), c, 10, 8)
    m.box((0, -hd - .36, 3.02), (1.5, .09, .52), W3, .05)
    m.poly(heart(.15), .06, RED, (-.42, -hd - .43, 3.02), bevel=.02)
    for k in range(6):
        t = TAU * k / 6
        m.cap((.30, -hd - .43, 3.02), (.30 + math.cos(t) * .18, -hd - .43, 3.02 + math.sin(t) * .18), .024, .016, WHITE, 6)
    low.box((0, 0, 1.2), (2 * hw + .2, 2 * hd + .2, 2.6), W1, 0)
    low.poly([(-hw, zw), (hw, zw), (0, zr)], 2 * hd, W3)
    for s in (-1, 1):
        low.box((s * (hw / 2 + .22), 0, (zw + zr) / 2), (L, 2 * hd + 1.1, .4), SNOW, 0, rot=(0, s * a, 0))
    return m, e, low


def heart(k, n=20):
    return [(k * (math.sin(u) ** 3), k * .0625 * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u))) for u in [TAU * i / n for i in range(n)]]


def pilona():
    """Pylon of the chairlift, 7 m to the cables. The cables run along Y, 1.5 m to each side."""
    m = M()
    m.lathe([(.62, -1.2), (.62, .18), (.50, .30), (.02, .30)], H('#C9C6CC', .85), seg=14)
    m.lathe([(.27, .2), (.18, 7.0), (.02, 7.05)], lambda p: STEEL if p.z < 6.2 else H('#F0484E', .4), seg=12)
    m.box((0, 0, 7.0), (3.4, .24, .20), H('#F0484E', .4), .05)
    for s in (1, -1):
        m.box((s * 1.5, 0, 6.90), (.12, 1.3, .12), DARK, .03)
        for y in (-.48, -.16, .16, .48):
            m.lathe([(.02, -.05), (.12, -.05), (.12, .05), (.02, .05)], BLACK, (s * 1.5, y, 6.80), 10, rot=(0, math.pi / 2, 0))
    m.ell((0, 0, 7.14), (1.5, .20, .10), SNOW, 14, 6)
    for k in range(6):
        m.box((0, -.23, .9 + k * .85), (.34, .05, .05), DARK, .01, seg=1)
    return m


def estacio():
    """End of the chairlift: a big wheel under a little roof. The chairs go round it."""
    m = M()
    for s in (1, -1):
        m.box((s * .62, 1.0, 1.55), (.26, .30, 3.5), STEEL, .05)
    m.box((0, 1.0, 3.30), (1.7, .5, .34), H('#F0484E', .4), .08)
    m.cap((0, .2, 3.0), (0, .2, 3.5), .16, .16, DARK, 12)
    m.box((0, .6, 3.42), (.30, 1.1, .20), H('#F0484E', .4), .05)
    m.torus((0, .2, 2.98), 1.5, .075, GOLD, 32, 8)
    for k in range(6):
        t = TAU * k / 6
        m.cap((0, .2, 2.98), (math.cos(t) * 1.46, .2 + math.sin(t) * 1.46, 2.98), .045, .035, GOLD, 6)
    for s in (1, -1):
        m.box((s * 1.02, .55, 4.02), (2.2, 3.4, .10), W2, .03, rot=(0, s * .30, 0))
        m.box((s * 1.02, .55, 4.18), (2.3, 3.5, .24), snow, .10, rot=(0, s * .30, 0))
    m.box((0, 1.0, 3.75), (.24, .3, .9), STEEL, .04)
    return m


def cadira():
    """Chair for two. Origin on the cable; the seat hangs 2.2 m below."""
    m = M()
    m.box((0, 0, 0), (.14, .34, .16), DARK, .04)
    m.tube([(0, 0, -.05), (0, .34, -.5), (0, .38, -1.2), (0, .30, -1.62)], [.040, .040], STEEL, 8, 14)
    m.cap((-.62, .30, -1.62), (.62, .30, -1.62), .038, .038, STEEL, 8)
    for s in (1, -1):
        m.tube([(s * .62, .30, -1.62), (s * .64, .30, -2.05), (s * .64, .24, -2.20), (s * .64, -.26, -2.20)], [.034, .034], STEEL, 8, 14)
        m.box((s * .64, -.05, -1.92), (.08, .44, .06), BLACK, .02)
    m.box((0, 0, -2.20), (1.28, .52, .10), H('#2F86E0', .5), .045)
    m.box((0, .27, -1.88), (1.28, .09, .46), H('#2F86E0', .5), .04, rot=(-.12, 0, 0))
    m.cap((-.64, -.34, -1.86), (.64, -.34, -1.86), .032, .032, GOLD, 8)
    for s in (1, -1):
        m.cap((s * .64, .22, -1.70), (s * .64, -.34, -1.86), .026, .026, GOLD, 8)
    return m


def esquis(c, d):
    """Pair of skis under the feet, tips to the front."""
    m = M()
    for s in (1, -1):
        x = s * .125
        m.tube([(x, .52, .030), (x, 0, .022), (x, -.55, .026), (x, -.72, .070), (x, -.80, .145)], [.054, .050, .056, .050, .022], lambda p: d if p.y < -.42 or p.y > .36 else c, 10, 22, flat=1, up=(1, 0, 0))
        m.box((x, .03, .075), (.105, .26, .06), BLACK, .02)
        m.box((x, -.09, .11), (.115, .04, .05), GOLD, .015)
    # a round section squeezed into a board
    for i, p in enumerate(m.v):
        if p.z < .05 and abs(p.y) < .6:
            m.v[i] = Vector((p.x, p.y, .022 + (p.z - .026) * .30))
    return m


def bastons(c):
    """One ski pole: held at the origin, the tip hangs down."""
    m = M()
    m.cap((0, 0, .09), (0, 0, -.05), .024, .022, BLACK, 10)
    m.cap((0, 0, -.04), (0, 0, -.62), .012, .009, c, 8)
    m.torus((0, 0, -.55), .050, .010, BLACK, 14, 6)
    return m


def trineu():
    """Wooden sledge for two, runners to the front."""
    m = M()
    for s in (1, -1):
        m.tube([(s * .36, .84, .05), (s * .36, .2, .04), (s * .36, -.62, .04), (s * .36, -.95, .16), (s * .33, -1.04, .40), (s * .30, -.90, .52)], [.042, .042], RED, 10, 30)
        for y in (-.55, 0, .55):
            m.cap((s * .36, y, .05), (s * .31, y, .30), .032, .032, W2, 8)
    for y in (-.55, 0, .55):
        m.cap((-.34, y, .29), (.34, y, .29), .034, .034, W2, 8)
    for k in range(5):
        m.box(((k - 2) * .148, .04, .345), (.132, 1.66, .045), (W3, W1)[k % 2], .018)
    m.cap((-.30, -.90, .52), (.30, -.90, .52), .036, .036, W1, 10)
    m.tube([(-.26, -.90, .54), (-.16, -.60, .62), (0, -.46, .66), (.16, -.60, .62), (.26, -.90, .54)], [.016, .016], GOLD, 6, 16)
    m.box((0, .36, .41), (.62, .62, .09), PINK, .04)
    m.box((0, -.26, .41), (.62, .52, .09), H('#3FA7E8', .5), .04)
    return m


def porta(c):
    """Slalom gate: one flexible pole with its flag."""
    m = M()
    m.lathe([(.16, -.05), (.14, .07), (.02, .10)], SNOW, seg=12)
    m.cap((0, 0, 0), (0, 0, 1.62), .034, .030, c, 10)
    m.ell((0, 0, 1.66), .055, WHITE, 10, 8)
    m.box((.27, 0, 1.24), (.46, .030, .52), c, .012)
    m.box((.27, 0, 1.24), (.47, .036, .12), WHITE, .012)
    return m


def mur():
    """Wall of snow blocks to hide behind."""
    m = M()
    rnd = random.Random(8)
    for r in range(3):
        for k in range(4 - (r == 2)):
            x = (k - 1.5 + (r % 2) * .22 + (.5 if r == 2 else 0)) * .74
            m.box((x, rnd.uniform(-.03, .03), .20 + r * .36), (.70, .50, .35), lambda p, r=r: mix(SHADE, SNOW, .35 + .25 * r + .3 * smooth(.1, .4, p.z % .36)), .09, rot=(0, rnd.uniform(-.03, .03), rnd.uniform(-.05, .05)))
    m.ell((0, 0, .02), (1.65, .55, .14), SNOW, 18, 6)
    return m


def carrot(m, p, k=1):
    m.tube([p, (p[0], p[1] - .12 * k, p[2] - .005), (p[0], p[1] - .26 * k, p[2] - .02)], [.045 * k, .032 * k, .006], H('#FF8A2A', .5), 10, 8)


def diana(kind):
    """Cheeky target that peeps over the wall. Origin at its foot."""
    m = M()
    if kind == 0:
        m.ell((0, 0, .34), (.38, .36, .36), snow, 20, 14)
        m.ell((0, 0, .86), (.29, .28, .28), SNOW, 20, 14)
        eyes(m, (0, -.262, .93), .105, .036)
        carrot(m, (0, -.27, .86), .8)
        m.tube([(-.10, -.262, .775), (0, -.285, .745), (.10, -.262, .775)], [.014, .014], BLACK, 6, 10)
        m.torus((0, 0, .655), .235, .055, RED, 20, 8)
        m.box((.13, -.25, .52), (.10, .05, .26), RED, .02, rot=(.12, 0, 0))
        m.lathe([(.02, 1.06), (.24, 1.06), (.20, 1.36), (.02, 1.36)], H('#3FA7E8', .35), seg=18)
        m.torus((0, 0, 1.08), .245, .022, H('#2F86E0', .35), 20, 6)
    else:
        N = H('#2C3E63', .5)
        m.ell((0, 0, .52), (.34, .32, .52), lambda p: WHITE if p.y < -.12 and abs(p.x) < .22 and p.z < .74 else N, 26, 20)
        m.ell((0, 0, .98), (.27, .26, .25), lambda p: WHITE if p.y < -.13 and p.z < 1.05 else N, 24, 16)
        eyes(m, (0, -.235, 1.03), .095, .036)
        m.tube([(0, -.24, .95), (0, -.36, .93)], [.060, .012], H('#FF9A2E', .4), 10, 6, flat=.7)
        for s in (1, -1):
            m.ell((s * .37, 0, .60), (.065, .15, .27), N, 12, 10, rot=(0, s * -.35, 0))
            m.ell((s * .13, -.20, .035), (.11, .17, .045), H('#FF9A2E', .4), 12, 6)
        m.ell((0, .02, 1.20), (.25, .24, .15), H('#FFC933', .6), 20, 10)
        m.torus((0, .01, 1.13), .245, .045, PINK, 20, 8)
        m.ell((0, .02, 1.38), .075, PINK, 12, 8)
    return m


def ninot_cara():
    """Face of the big snowman. Origin in the middle of a ball of radius 0.42."""
    m = M()
    eyes(m, (0, -.375, .12), .145, .050)
    carrot(m, (0, -.40, .02), 1.25)
    for k in range(5):
        a = (k - 2) * .30
        m.ell((math.sin(a) * .20, -.385 + abs(k - 2) * .008, -.10 - math.cos(a) * .055), .021, BLACK, 8, 6)
    for s in (1, -1):
        m.ell((s * .235, -.33, .0), (.055, .025, .040), H('#FF9FBE', .6), 10, 7)
    return m


def ninot_cos():
    """Scarf, buttons and stick arms. Origin in the middle of the body ball, radius 0.60."""
    m = M()
    m.torus((0, 0, .50), .40, .085, RED, 28, 10)
    for k, c in enumerate((RED, WHITE, RED, WHITE, RED)):
        m.box((.20 + k * .012, -.46 - k * .034, .40 - k * .10), (.17, .06, .11), c, .02, rot=(.30, .08, 0))
    for k in range(3):
        m.ell((0, -.585 + abs(k - 1) * .035, .20 - k * .20), (.045, .025, .045), BLACK, 12, 8)
    for s in (1, -1):
        m.tube([(s * .54, 0, .12), (s * .82, -.04, .30), (s * 1.06, -.06, .52)], [.034, .026, .018], W2, 8, 10)
        for q in ((.16, .10), (.02, .20)):
            m.cap((s * .96, -.05, .43), (s * (.96 + q[0]), -.08, .43 + q[1]), .017, .010, W2, 6)
    return m


def barret(kind):
    """Hats for the snowman. Origin on top of the head."""
    m = M()
    if kind == 0:
        m.lathe([(.02, -.02), (.40, -.02), (.40, .03), (.27, .05), (.25, .42), (.02, .43)], lambda p: RED if .06 < p.z < .15 else H('#2A2F45', .5), seg=26)
        m.torus((0, 0, .10), .262, .035, RED, 24, 8)
    elif kind == 1:
        S = (PINK, WHITE, H('#3FA7E8', .6))
        m.lathe(cuts([(.30, -.10), (.315, .05), (.27, .20), (.17, .32), (.02, .38)], .10, .20, .28), lambda p: S[int(max(0, p.z) / .10) % 3], seg=26, wob=lambda a, z: 1 + .012 * math.cos(a * 26))
        m.torus((0, 0, -.07), .305, .062, PINK, 26, 9)
        m.ell((0, 0, .43), .105, WHITE, 14, 10, deform=lambda v: v * (1 + .10 * math.sin(v.x * 17) * math.sin(v.y * 15 + v.z * 13)))
    else:
        m.lathe([(.27, -.05), (.29, .05), (.02, .06)], GOLD, seg=20)
        for k in range(7):
            a = TAU * k / 7
            m.cap((math.cos(a) * .27, math.sin(a) * .27, 0), (math.cos(a) * .31, math.sin(a) * .31, .26), .075, .012, GOLD, 8)
            m.ell((math.cos(a) * .312, math.sin(a) * .312, .29), .035, (RED, H('#3FA7E8', .3), PINK)[k % 3], 8, 6)
    return m


def models(asset):
    asset('refugi', .8, .6)(refugi)
    asset('pilona', .5, .5, ground=False)(pilona)
    asset('estacio', .6, .5)(estacio)
    asset('cadira', .3, .5, ground=False)(cadira)
    asset('esquis_mar', .1, .4, ground=False)(lambda: esquis(PINK, WHITE))
    asset('esquis_mir', .1, .4, ground=False)(lambda: esquis(BLUE, GOLD))
    asset('pal_mar', .1, .3, ground=False)(lambda: bastons(PINK))
    asset('pal_mir', .1, .3, ground=False)(lambda: bastons(BLUE))
    asset('trineu', .3, .6)(trineu)
    asset('porta_v', .2, .4)(lambda: porta(RED))
    asset('porta_b', .2, .4)(lambda: porta(BLUE))
    asset('mur_neu', .4, .6)(mur)
    asset('diana_a', .3, .6)(lambda: diana(0))
    asset('diana_b', .3, .6)(lambda: diana(1))
    asset('ninot_cara', .1, .3, ground=False)(ninot_cara)
    asset('ninot_cos', .15, .4, ground=False)(ninot_cos)
    for k in range(3):
        asset(f'barret{k}', .2, .5, ground=False)(lambda k=k: barret(k))
