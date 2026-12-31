"""Les cases: la de Llivia (es pot entrar), la de l'Ametlla amb el jardi, i el passeig de Calonge.

The house of Llivia comes in pieces, because the game takes the roof and the front off while somebody is inside:
cabana (floor, back and sides), cabana_tapa (roof and front), cabana_porta (door, origin at the hinge), cabana_dins.
"""
from kit import *

H = hexc
WHITE, BLACK, GOLD = H('#FBF8F3', .5), H('#1D1B22', .5), H('#F7B92E', .25)
W1, W2, W3 = H('#D9822F', .55), H('#C56E25', .55), H('#E39A45', .55)
P1, P2, P3 = H('#E2A057', .6), H('#D48E44', .6), H('#EBB06A', .6)
DK, RD = H('#8E4A1E', .6), H('#A5301F', .5)
GLOW, STEEL = H('#FFCF78', .3), H('#C5CCDA', .25)
FL = .35          # floor of the house of Llivia
LOFT = FL + 2.2   # its upper floor
EDGE = 1.25       # front edge of the upper floor (y)
SX = 2.2          # middle of the stairs (x)


def heart(k, n=24):
    return [(k * (math.sin(u) ** 3), k * .0625 * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u))) for u in [TAU * i / n for i in range(n)]]


def roof_z(x):
    return 6.30 - abs(x) * .495


# =================================================================== LLIVIA
def cabana():
    m, e = M(), M()
    rnd = random.Random(2)
    wood = lambda: [W1, W2, W3][rnd.randrange(3)]
    for i in range(13):
        m.box((0, -4.3 + i * .36, .27), (9.4, .335, .12), mix(H('#B98F62', .8), H('#D0AB7E', .8), rnd.random()), .03, seg=1)
    m.box((0, -2.2, .11), (9.2, 4.4, .20), H('#7D5A3B', .85), .04)
    m.box((0, .7, .16), (8.3, 5.6, .30), H('#7D5A3B', .85), .02)
    for i in range(16):  # inside floor
        m.box((-3.72 + i * .496, .7, .30), (.475, 5.3, .10), mix(P1, P3, rnd.random()), .012, seg=1)
    n = 14
    hh = 3.45 / n
    for i in range(n):
        z = FL + hh * (i + .5)
        m.box((0, 3.4, z), (8.7, .26, hh * .97), wood(), .05, seg=1)
        for s in (1, -1):
            m.box((s * 4.1, .7, z), (.26, 5.9, hh * .97), wood(), .05, seg=1)
    for i in range(9):
        z = 3.8 + hh * (i + .5)
        w = 8.7 * (1 - (z - 3.7) / 2.35)
        if w > .3:
            m.box((0, 3.4, z), (w, .24, hh * .97), wood(), .05, seg=1)
    for s in (1, -1):  # railing on both ends of the porch
        for k in range(5):
            m.box((s * 4.1, -3.15, .46 + k * .19), (.22, 2.1, .18), [W1, W2, W3][k % 3], .04, seg=1)
        for k in range(5):
            m.box((s * 3.75, -4.15, .46 + k * .19), (.95, .22, .18), [W2, W3, W1][k % 3], .04, seg=1)
        # side windows, the same from inside
        for f in (1, -1):
            m.box((s * (4.1 + f * .15), .1, 1.92), (.10, 1.5, 1.3), RD, .03)
            e.box((s * (4.1 + f * .205), .1, 1.92), (.02, 1.2, 1.0), GLOW, .005)
            m.box((s * (4.1 + f * .215), .1, 1.92), (.04, .08, 1.05), H('#C98A3C', .5), .01)
            m.box((s * (4.1 + f * .215), .1, 1.92), (.04, 1.25, .06), H('#C98A3C', .5), .01)
    # back window with a view, over the kitchen
    m.box((-2.4, 3.25, 1.98), (1.5, .08, .86), RD, .02)
    e.box((-2.4, 3.205, 1.98), (1.26, .02, .64), H('#BFE6FF', .3), .005)
    m.box((-2.4, 3.19, 1.98), (.06, .03, .68), H('#C98A3C', .5), .01)
    return m, e


def tapa():
    m, e = M(), M()
    rnd = random.Random(5)
    wood = lambda: [W1, W2, W3][rnd.randrange(3)]
    ROOF = H('#3E444C', .6)
    n = 14
    hh = 3.45 / n
    for i in range(n):  # front, with the hole of the door
        z = FL + hh * (i + .5)
        c = wood()
        if z < FL + 2.3:
            m.box((-2.825, -2.0, z), (3.05, .26, hh * .97), c, .05, seg=1)
            m.box((2.275, -2.0, z), (4.15, .26, hh * .97), c, .05, seg=1)
        else:
            m.box((0, -2.0, z), (8.7, .26, hh * .97), c, .05, seg=1)
    for i in range(9):
        z = 3.8 + hh * (i + .5)
        w = 8.7 * (1 - (z - 3.7) / 2.35)
        if w > .3:
            m.box((0, -2.0, z), (w, .24, hh * .97), wood(), .05, seg=1)
    for s in (1, -1):
        ang = math.atan2(2.35, 4.75)
        L = 5.75
        cx, cz = s * L / 2 * math.cos(ang), 6.22 - L / 2 * math.sin(ang)
        m.box((cx, -.65, cz), (L, 9.3, .16), ROOF, .05, rot=(0, s * ang, 0))
        m.box((cx, -.65, cz - .13), (L - .1, 9.1, .10), DK, .03, rot=(0, s * ang, 0))
        for k in range(9):  # shingle rows
            d = .35 + k * .62
            m.box((s * d * math.cos(ang), -.65, 6.33 - d * math.sin(ang)), (.60, 9.34, .06), mix(H('#4A515A', .6), H('#353A42', .6), (k % 3) / 2), .02, rot=(0, s * (ang - .06), 0), seg=1)
        for y in (-5.25, 3.95):
            m.box((cx, y, cz), (L + .05, .14, .30), H('#2C3036', .5), .03, rot=(0, s * ang, 0))
        for y in (-4.4, -3.1):
            m.box((cx, y, cz - .28), (L - .4, .16, .20), W2, .03, rot=(0, s * ang, 0))
    m.box((0, -.65, 6.30), (.34, 9.36, .16), H('#2C3036', .5), .05)
    for x in (-4.1, 0.6, 4.1):
        m.box((x, -4.15, 2.0), (.24, .24, 3.35), W2, .04)
        for k in range(4):
            m.box((x, -4.15, 3.52 - k * .19), (.95 - k * .20, .30, .185), [W1, W3][k % 2], .04, seg=1)
    m.box((0, -4.15, 3.70), (9.2, .26, .24), W1, .05)
    m.box((0, -4.15, 4.52), (6.6, .22, .22), W3, .05)
    m.box((0, -4.15, 4.7), (.24, .22, 2.2), W2, .04)
    for x in (-4.1, 4.1):
        m.box((x, -3.1, 3.55), (.24, 2.3, .24), W1, .05)
    # frame of the door
    for x in (-1.36, .26):
        m.box((x, -2.0, 1.52), (.14, .36, 2.36), RD, .03)
    m.box((-.55, -2.02, 2.74), (1.95, .44, .14), RD, .03)
    for x in (-2.85, 2.25):  # windows with white curtains
        m.box((x, -2.14, 1.92), (1.75, .16, 1.42), RD, .035)
        m.box((x, -2.18, 1.92), (1.44, .14, 1.12), H('#C98A3C', .5), .03)
        e.box((x, -2.245, 1.92), (1.26, .02, .94), GLOW, .005)
        m.box((x, -2.26, 1.92), (.09, .05, 1.0), H('#C98A3C', .5), .015)
        for s in (1, -1):
            for q in range(4):
                m.ell((x + s * (.17 + q * .13), -2.262, 1.62 + .02 * (q % 2)), (.075, .02, .20), WHITE, 10, 6)
        m.box((x, -2.28, 1.18), (1.95, .24, .09), RD, .02)
        m.box((x, -2.28, 2.68), (2.0, .26, .10), RD, .02)
        for q in range(7):
            m.ell((x - .72 + q * .24, -2.34, 1.32 + .03 * (q % 2)), (.12, .10, .10), H('#4FA045', .7), 8, 6)
            m.ell((x - .72 + q * .24, -2.41, 1.40 + .04 * (q % 2)), .065, [H('#FF5C7A', .5), H('#FFD23D', .5), H('#FFFFFF', .5)][q % 3], 8, 6)
    # green chairs on the porch, one on top of the other
    for x in (-3.15, 1.95):
        G = H('#1F4A3C', .45)
        for k in range(2):
            z = .33 + k * .10
            m.box((x, -2.72, z + .42), (.52, .50, .05), G, .02)
            for q in range(5):
                m.box((x - .20 + q * .10, -2.46 + .02 * abs(q - 2) * -1, z + .74), (.05, .04, .58), G, .012, rot=(-.12, 0, 0), seg=1)
            m.tube([(x - .27, -2.92, z + .62), (x - .29, -2.6, z + .66), (x - .24, -2.42, z + 1.03), (x, -2.38, z + 1.08), (x + .24, -2.42, z + 1.03), (x + .29, -2.6, z + .66), (x + .27, -2.92, z + .62)], [.028, .028], G, 6, 18)
            if not k:
                for a in (-1, 1):
                    for b in (-1, 1):
                        m.cap((x + a * .22, -2.72 + b * .20, z + .42), (x + a * .26, -2.72 + b * .26, z), .022, .018, G, 6)
    m.box((2.6, 1.6, 5.7), (.85, .85, 2.0), H('#9C9691', .8), .08)
    m.box((2.6, 1.6, 6.75), (1.05, 1.05, .18), H('#7E7873', .8), .05)
    e.ell((.75, -4.35, 3.1), (.12, .12, .15), H('#FFD98A', .3), 12, 9)
    m.lathe([(.02, 0), (.15, .02), (.05, .12), (.02, .2)], H('#3A3A40', .4), (.75, -4.35, 3.23), 12)
    for r_ in range(3):
        for k in range(4 - r_):
            y, z = -2.45 - (k + r_ * .5) * .24, .46 + r_ * .21
            m.lathe([(.02, -.35), (.115, -.35), (.115, .35), (.02, .35)], lambda q: H('#E7C08A', .7) if abs(q.z) > .34 else H('#8A5A34', .8), (3.55, y, z), 10, rot=(0, math.pi / 2, 0))
    return m, e


def porta():
    """Half glass, half wood. The hinge is the origin and it opens towards the inside."""
    m, e = M(), M()
    D1, D2 = H('#E0A553', .5), H('#C98A3C', .5)
    w, h = 1.46, 2.28
    for x in (.08, w - .08):
        m.box((x, 0, h / 2 + .02), (.16, .10, h), D1, .02)
    for z in (.14, 1.08, h - .08):
        m.box((w / 2, 0, z), (w - .2, .10, .20), D1, .02)
    m.box((w / 2, 0, .60), (w - .2, .06, .80), D2, .02)
    e.box((w / 2, 0, 1.64), (w - .3, .03, 1.0), GLOW, .005)
    m.box((w / 2, 0, 1.64), (.06, .07, 1.0), D1, .01)
    m.box((w / 2, 0, 1.64), (w - .3, .07, .06), D1, .01)
    for s in (1, -1):
        m.poly(heart(.13), .03, RD, (w / 2, s * .045, .62), bevel=.008)
        m.ell((w - .10, s * .085, 1.10), (.045, .035, .045), GOLD, 10, 8)
    return m, e


def dins():
    m, e = M(), M()
    rnd = random.Random(9)
    pine = lambda: mix([P1, P2, P3][rnd.randrange(3)], P2, rnd.random() * .4)
    y1, d = 3.27, 3.27 - EDGE
    # upper floor: planks, beams under it, the big one in front
    for i in range(16):
        m.box((-3.72 + i * .496, EDGE + d / 2, LOFT - .05), (.48, d, .10), pine(), .012, seg=1)
    m.box((0, EDGE + .05, LOFT - .17), (7.95, .20, .30), P3, .03)
    for y in (EDGE + .75, EDGE + 1.45):
        m.box((0, y, LOFT - .17), (7.95, .12, .16), P2, .02, seg=1)
    # posts and white rope, open where the stairs arrive
    posts = (-3.9, -2.6, -1.3, 0, SX - .78, SX + .78, 3.9)
    for x in posts:
        m.box((x, EDGE + .06, LOFT + .48), (.12, .10, .98), P3, .02, seg=1)
    R = H('#F6F1E6', .8)
    for a, b in zip(posts, posts[1:]):
        if a == SX - .78:
            continue
        for z in (LOFT + .42, LOFT + .80):
            m.tube([(a, EDGE - .01, z), ((a + b) / 2, EDGE - .01, z - .05), (b, EDGE - .01, z)], [.021, .021], R, 7, 8, groove=3, depth=.18, twist=26)
        for z in (LOFT + .42, LOFT + .80):
            m.ell((a, EDGE - .01, z), .034, R, 8, 6)
    # the steep pine stairs with their wide sides and the oval holes for the hands
    y0, run, rise = EDGE - 2.3, 2.3, LOFT - FL
    ang = math.atan2(rise, run)
    L = math.hypot(run, rise)
    for k in range(9):
        t = (k + .5) / 9
        m.box((SX, y0 + run * t, FL + rise * t - .045 + .10), (1.06, .27, .055), pine(), .012, seg=1)
    for s in (1, -1):
        x = SX + s * .57
        mid = Vector((x, y0 + run / 2, FL + rise / 2 + .02))
        up = Vector((0, -math.sin(ang), math.cos(ang)))
        along = Vector((0, math.cos(ang), math.sin(ang)))
        m.box(mid, (.07, L + .28, .30), P1, .02, rot=(ang, 0, 0))
        m.box(mid + up * .47, (.075, L + .60, .11), P3, .03, rot=(ang, 0, 0))
        for q in (-1.42, -.48, .48, 1.42):
            m.box(mid + up * .30 + along * q, (.068, .60, .30), P2, .03, rot=(ang, 0, 0))
    # kitchen under the upper floor
    K = H('#F4F3EF', .35)
    for i in range(3):
        x = -3.45 + i * .72
        m.box((x, 2.95, FL + .44), (.70, .60, .86), K, .02)
        m.box((x, 2.64, FL + .74), (.30, .02, .025), STEEL, .008, seg=1)
    m.box((-3.45, 2.63, FL + .40), (.52, .03, .44), H('#2A2C33', .2), .02)  # oven
    e.box((-3.45, 2.61, FL + .40), (.36, .01, .24), H('#FF9A3C', .3), .004)
    m.box((-2.73, 2.95, FL + .89), (2.22, .66, .06), H('#C99A62', .5), .015)
    m.box((-3.45, 2.95, FL + .925), (.46, .44, .015), BLACK, .004, seg=1)
    m.lathe([(.02, 0), (.13, 0), (.15, .03), (.15, .15), (.13, .15), (.12, .03), (.02, .02)], H('#E8434A', .35), (-3.52, 2.95, FL + .935), 18)
    m.tube([(-2.05, 3.10, FL + .92), (-2.05, 3.10, FL + 1.16), (-2.05, 2.98, FL + 1.20), (-2.05, 2.90, FL + 1.12)], [.018, .018], STEEL, 8, 10)
    m.lathe([(.02, 0), (.10, .0), (.16, .07), (.15, .075), (.09, .02), (.02, .02)], H('#7FC8E8', .4), (-2.6, 2.90, FL + .92), 18)
    for k, c in enumerate(('#F0484E', '#FFD23D', '#FF9A2E', '#7CC24A')):
        m.ell((-2.66 + .07 * (k % 2) + .02 * k, 2.86 + .06 * (k // 2), FL + 1.01), .05, H(c, .4), 10, 8)
    # black stove with its fire
    B = H('#23232A', .45)
    m.box((.15, 2.86, FL + .56), (.78, .56, .80), B, .05)
    m.box((.15, 2.86, FL + .10), (.90, .66, .14), H('#8F8A86', .8), .03)
    m.box((.15, 2.57, FL + .60), (.56, .03, .46), H('#3A3A44', .3), .02)
    e.box((.15, 2.55, FL + .58), (.46, .01, .34), H('#FF8A2C', .3), .004)
    for k in range(3):
        e.lathe([(.002, .16), (.05, .06), (.055, .03), (.03, 0)][::-1], H('#FFE08A', .3), (.02 + k * .13, 2.545, FL + .43), 8)
    m.lathe([(.10, FL + .96), (.10, LOFT - .1)], B, (.15, 2.92, 0), 14)
    # table, two chairs, a round rug
    for k, (r_, c) in enumerate(((1.2, '#6FB9D8'), (1.02, '#F7E3C2'), (.74, '#E8707A'), (.46, '#F7E3C2'), (.22, '#FFD35C'))):
        m.lathe([(.02, .0), (r_ - .02, .0), (r_, .010 + k * .004), (r_ - .02, .020 + k * .004), (.02, .021 + k * .004)], H(c, .9), (-.75, -.15, FL), 36)
    tx, ty = -2.75, .0
    m.box((tx, ty, FL + .70), (1.35, .85, .07), P3, .025)
    for a in (1, -1):
        for b in (1, -1):
            m.box((tx + a * .58, ty + b * .34, FL + .34), (.09, .09, .68), P1, .015, seg=1)
    for a in (1, -1):
        cx = tx + a * 1.0 if a > 0 else tx - .98
        m.box((cx, ty, FL + .42), (.42, .42, .05), P2, .02, seg=1)
        m.box((cx + a * .20, ty, FL + .76), (.05, .42, .55), P1, .02, seg=1)
        for u in (1, -1):
            for v in (1, -1):
                m.box((cx + u * .17, ty + v * .17, FL + .20), (.05, .05, .42), P1, .01, seg=1)
    m.lathe([(.02, 0), (.055, 0), (.06, .12), (.05, .12), (.02, .02)], H('#FF7FB2', .4), (tx - .30, ty - .12, FL + .735), 14)
    m.lathe([(.02, 0), (.055, 0), (.06, .12), (.05, .12), (.02, .02)], H('#A78BE8', .4), (tx + .30, ty + .10, FL + .735), 14)
    m.lathe([(.02, 0), (.17, .0), (.19, .02), (.02, .022)], WHITE, (tx, ty, FL + .735), 20)
    m.ell((tx, ty, FL + .79), (.11, .11, .055), H('#B9713A', .6), 16, 8)
    m.ell((tx, ty, FL + .825), (.09, .09, .035), H('#F7D9A8', .5), 14, 8)
    # black cable and bulb
    m.tube([(-.75, EDGE + .02, LOFT - .10), (-.75, EDGE - .16, LOFT - .05), (-.75, EDGE - .22, LOFT - .25), (-.75, EDGE - .22, LOFT - .52)], [.010, .010], BLACK, 6, 12)
    m.cap((-.75, EDGE - .22, LOFT - .52), (-.75, EDGE - .22, LOFT - .64), .034, .034, BLACK, 10)
    e.ell((-.75, EDGE - .22, LOFT - .73), (.075, .075, .09), H('#FFE3A0', .2), 14, 10)
    # sofa under the stairs side
    S0, S1 = H('#5C8FC9', .8), H('#7FACE0', .8)
    m.box((3.35, 2.35, FL + .26), (.95, 1.55, .36), S0, .08)
    m.box((3.72, 2.35, FL + .62), (.24, 1.55, .62), S0, .08)
    for y in (1.60, 3.10):
        m.box((3.35, y, FL + .44), (.95, .20, .50), S0, .07)
    m.box((3.25, 2.0, FL + .49), (.74, .66, .14), S1, .06)
    m.box((3.25, 2.7, FL + .49), (.74, .66, .14), S1, .06)
    m.box((3.46, 2.72, FL + .72), (.16, .40, .38), H('#FFD35C', .8), .06, rot=(0, -.3, 0))
    # pictures drawn by the girls
    for x, c in ((-.95, '#BFE6FF'), (1.15, '#FFE3EE')):
        m.box((x, 3.25, FL + 1.52), (.52, .04, .42), P3, .01, seg=1)
        m.box((x, 3.225, FL + 1.52), (.44, .02, .34), H(c, .6), .004, seg=1)
    m.poly([(-.18, 0), (-.06, .17), (0, .09), (.07, .2), (.2, 0)], .012, H('#5AA85A', .6), (-.95, 3.21, FL + 1.38))
    m.poly(heart(.12), .012, H('#F0484E', .5), (1.15, 3.21, FL + 1.52))
    # upstairs: two beds, pillows, a rug and a garland of lights
    for x, c, c2 in ((-3.15, '#FF9AC4', '#FFFFFF'), (-1.55, '#B79BE8', '#FFFFFF')):
        m.box((x, 2.42, LOFT + .13), (1.02, 1.56, .22), P2, .03)
        m.box((x, 2.42, LOFT + .29), (.94, 1.50, .16), WHITE, .06)
        m.box((x, 2.16, LOFT + .345), (1.0, 1.0, .15), H(c, .8), .06)
        m.box((x, 1.72, LOFT + .36), (1.01, .16, .16), H(c2, .8), .05)
        m.box((x, 2.98, LOFT + .42), (.66, .32, .13), WHITE, .06)
        for k in range(5):
            m.ell((x - .34 + (k % 3) * .33, 1.96 + (k // 3) * .34, LOFT + .415), (.05, .05, .016), H('#FFE27A', .7), 8, 5)
    # teddy on the first bed
    T = H('#B98255', .9)
    m.ell((-3.35, 2.78, LOFT + .50), (.11, .10, .12), T, 12, 9)
    m.ell((-3.35, 2.74, LOFT + .66), .085, T, 12, 9)
    for s in (1, -1):
        m.ell((-3.35 + s * .065, 2.74, LOFT + .735), .032, T, 8, 6)
        m.ell((-3.35 + s * .10, 2.70, LOFT + .52), (.04, .04, .06), T, 8, 6)
        m.ell((-3.35 + s * .03, 2.665, LOFT + .675), .010, BLACK, 6, 4)
    m.lathe([(.02, .0), (.62, .0), (.63, .010), (.62, .02), (.02, .022)], H('#8FD0B8', .9), (.35, 2.25, LOFT), 32)
    m.lathe([(.02, .02), (.40, .02), (.41, .028), (.02, .030)], H('#FFE59A', .9), (.35, 2.25, LOFT), 28)
    pts = [(-3.6 + i * .6, 3.24, LOFT + 1.32 - .10 * (i % 2)) for i in range(13)]
    m.tube(pts, [.008, .008], BLACK, 5, 40)
    for i in range(1, 12):
        e.ell((pts[i][0], 3.21, pts[i][2] - .05), (.034, .034, .045), H(['#FFE3A0', '#FFB0C8', '#A8E0FF'][i % 3], .3), 8, 6)
    # little chest of drawers
    m.box((3.45, 2.85, LOFT + .34), (.80, .55, .66), P1, .03)
    for z in (.20, .48):
        m.box((3.45, 2.565, LOFT + z), (.66, .02, .22), P3, .008, seg=1)
        m.ell((3.45, 2.545, LOFT + z), .024, GOLD, 8, 6)
    return m, e


# =================================================================== L'AMETLLA
def tiles(m, x0, x1, y0, y1, z0, z1, axis_front=True):
    """Sloped roof of curved tiles between two heights, falling to -Y (or +Y)."""
    T = [H('#C8643C', .75), H('#D9794C', .75), H('#B95732', .75)]
    n = max(2, round((x1 - x0) / .34))
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n
        m.tube([(x, y0, z0), (x, y1, z1)], [.115, .115], T[(i * 7 + 3) % 3], 7, 2, flat=.9)


def casa():
    m, e = M(), M()
    W, ST, GL = H('#F7F3EA', .8), H('#D8C3A0', .85), H('#7FA6B8', .12)
    DKF = H('#3A3D44', .45)
    m.box((0, .2, .08), (10.4, 7.6, .16), H('#D9CFC0', .85), .03)   # paved base
    # ground floor and first floor
    m.box((0, .9, 1.55), (9.0, 5.0, 2.8), W, .05)
    m.box((-2.0, 1.1, 4.0), (5.0, 4.4, 2.3), W, .05)
    # stone corner
    rnd = random.Random(8)
    for r in range(8):
        for k in range(5):
            m.box((2.75 + k * .40 + (r % 2) * .12, -1.62, .34 + r * .34), (.40, .10, .32), mix(ST, H('#BFA57F', .9), rnd.random()), .03, seg=1)
    # roofs
    for s in (1, -1):
        y = 1.1 + s * 2.55
        tiles(m, -4.75, .75, y, 1.1, 5.12, 6.05)
    m.tube([(-4.8, 1.1, 6.10), (.8, 1.1, 6.10)], [.13, .13], H('#B95732', .75), 8, 2)
    m.box((-2.0, 1.1, 5.12), (5.3, 4.9, .14), H('#EFE8DA', .8), .03)
    for s in (1, -1):  # gable ends
        x = -2.0 + s * 2.46
        m.add([(x, -1.1, 5.1), (x, 3.3, 5.1), (x, 1.1, 5.95), (x - s * .1, -1.1, 5.1), (x - s * .1, 3.3, 5.1), (x - s * .1, 1.1, 5.95)], [[0, 1, 2], [3, 5, 4], [0, 2, 5, 3], [1, 4, 5, 2], [0, 3, 4, 1]], W)
    m.box((2.55, .9, 3.02), (4.1, 5.2, .16), H('#EFE8DA', .8), .03)      # terrace
    for k in range(12):                                                   # railing
        m.box((.62 + k * .355, -1.55, 3.45), (.04, .04, .72), DKF, .008, seg=1)
    m.box((2.55, -1.55, 3.82), (4.05, .07, .06), DKF, .01, seg=1)
    for k in range(3):
        m.box((4.5, -.6 + k * 1.6, 3.45), (.04, .04, .72), DKF, .008, seg=1)
    m.box((4.5, .9, 3.82), (.07, 4.9, .06), DKF, .01, seg=1)
    # big glass doors: the living room with its black fireplace shines behind
    m.box((-1.9, -1.62, 1.35), (3.9, .10, 2.35), DKF, .02)
    e.box((-1.9, -1.68, 1.35), (3.7, .02, 2.15), H('#FFDFA0', .15), .004)
    for x in (-3.13, -1.9, -.67):
        m.box((x, -1.70, 1.35), (.07, .05, 2.2), DKF, .01, seg=1)
    m.box((-2.5, -1.695, .62), (.90, .02, .60), BLACK, .01, seg=1)
    m.add([(-2.95, -1.70, .92), (-2.05, -1.70, .92), (-2.32, -1.70, 1.55), (-2.68, -1.70, 1.55)], [[0, 1, 2, 3]], BLACK)
    m.box((-2.5, -1.695, 1.98), (.30, .02, .90), BLACK, .01, seg=1)
    e.box((-2.5, -1.715, .62), (.52, .01, .32), H('#FF7A2A', .3), .004)
    for s in (1, -1):
        m.box((-1.9 + s * 1.62, -1.70, 1.35), (.42, .03, 2.1), WHITE, .012, seg=1)
    # front door, wood
    m.box((1.45, -1.62, 1.22), (1.10, .10, 2.10), H('#8A5632', .55), .03)
    for k in range(4):
        m.box((1.45, -1.69, .50 + k * .46), (.90, .03, .38), H('#A56B40', .55), .015, seg=1)
    m.ell((1.86, -1.73, 1.18), .045, GOLD, 10, 8)
    m.box((1.45, -1.95, .10), (1.3, .6, .22), H('#C9BBA6', .85), .03)
    e.ell((2.25, -1.74, 1.9), (.08, .06, .12), H('#FFD98A', .3), 10, 8)
    # windows upstairs with green shutters
    for x in (-3.4, -.7):
        m.box((x, -1.12, 4.0), (1.05, .10, 1.25), WHITE, .02)
        e.box((x, -1.18, 4.0), (.86, .02, 1.05), H('#CFEAF7', .15), .004)
        m.box((x, -1.19, 4.0), (.05, .03, 1.05), WHITE, .008, seg=1)
        for s in (1, -1):
            m.box((x + s * .78, -1.15, 4.0), (.46, .06, 1.25), H('#5F9C86', .55), .015)
            for k in range(6):
                m.box((x + s * .78, -1.19, 3.52 + k * .19), (.38, .02, .10), H('#4E8A74', .55), .005, seg=1)
        m.box((x, -1.24, 3.30), (1.2, .26, .16), H('#C8643C', .7), .03)
        for q in range(5):
            m.ell((x - .46 + q * .23, -1.27, 3.44 + .03 * (q % 2)), (.12, .11, .10), H('#4FA045', .7), 8, 6)
            m.ell((x - .46 + q * .23, -1.35, 3.52 + .03 * (q % 2)), .055, [H('#FF5C7A', .5), H('#FFFFFF', .5)][q % 2], 8, 6)
    for s in (1, -1):
        m.box((s * 4.53, 1.0, 1.7), (.08, 1.3, 1.1), WHITE, .02)
        e.box((s * 4.58, 1.0, 1.7), (.02, 1.1, .9), H('#CFEAF7', .15), .004)
    # pergola and the grey table of the garden
    for x in (-4.1, .25):
        m.box((x, -3.35, 1.32), (.14, .14, 2.4), H('#A9774A', .6), .02)
    m.box((-1.92, -3.35, 2.56), (4.9, .14, .16), H('#A9774A', .6), .02)
    for k in range(9):
        m.box((-4.1 + k * .545, -2.55, 2.70), (.08, 2.1, .10), H('#B98555', .6), .015, seg=1)
    G, G2 = H('#6F747C', .5), H('#8B9199', .5)
    m.box((-2.9, -2.65, .86), (1.7, .85, .06), G2, .02)
    for a in (1, -1):
        for b in (1, -1):
            m.box((-2.9 + a * .75, -2.65 + b * .34, .50), (.07, .07, .70), G, .01, seg=1)
    for a in (1, -1):
        m.box((-2.9 + a * .42, -3.28, .58), (.46, .42, .05), G, .02, seg=1)
        for b in (1, -1):
            m.box((-2.9 + a * .42 + b * .18, -3.28, .36), (.04, .36, .42), G, .01, seg=1)
    m.lathe([(.02, 0), (.10, 0), (.13, .16), (.11, .16), (.02, .03)], H('#7FC8E8', .3), (-2.9, -2.65, .89), 14)
    return m, e


def piscina():
    """Raised pool to paddle in: 5.2 x 3.2 outside, the water at .36."""
    m, e = M(), M()
    D = [H('#C99A66', .7), H('#D7AC7B', .7), H('#BD8C58', .7)]
    for s in (1, -1):
        for k in range(13):
            m.box((-2.4 + k * .4, s * 1.40, .24), (.385, .40, .48), D[(k * 5 + s) % 3], .02, seg=1)
        for k in range(6):
            m.box((s * 2.40, -1.0 + k * .4, .24), (.40, .385, .48), D[(k * 5 + s) % 3], .02, seg=1)
    m.box((0, 0, .02), (4.5, 2.5, .04), H('#8ADCEB', .2), .004, seg=1)
    # water: a grid with small still waves, lighter towards the edge
    nx, ny = 26, 15
    vs, fs = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -2.2 + 4.4 * i / nx, -1.2 + 2.4 * j / ny
            vs.append((x, y, .355 + .010 * math.sin(x * 5 + y * 3) + .008 * math.sin(y * 7 - x * 2)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            fs.append([a, a + 1, a + nx + 2, a + nx + 1])
    e.add(vs, fs, lambda q: mix(H('#36BDE0', .08), H('#A6F0F5', .08), max(0, noise.noise(Vector((q.x * 1.6, q.y * 1.6, 3))) * 1.6 + smooth(.75, 1.2, abs(q.y)) * .5 + smooth(1.6, 2.2, abs(q.x)) * .5)))
    m.torus((1.35, .45, .40), .30, .10, lambda q: H('#FF7FB2', .35) if int((math.atan2(q.y, q.x) + math.pi) / TAU * 8) % 2 else WHITE, 28, 10)
    for s in (1, -1):  # ladder
        m.tube([(-2.72, s * .22 - .5, 0), (-2.66, s * .22 - .5, .86), (-2.45, s * .22 - .5, 1.0), (-2.22, s * .22 - .5, .86), (-2.18, s * .22 - .5, .36)], [.028, .028], STEEL, 8, 18)
    for z in (.16, .34):
        m.box((-2.70, -.5, z), (.12, .44, .04), STEEL, .01, seg=1)
    return m, e


def trampoli():
    m = M()
    m.torus((0, 0, .72), 1.52, .11, H('#3FA7E8', .5), 40, 10)
    m.lathe([(.01, .70), (1.45, .70), (1.45, .74), (1.362, .74), (1.358, .74), (.01, .74)], lambda q: H('#2A2C38', .6) if math.hypot(q.x, q.y) < 1.36 else H('#FFD23D', .6), seg=40)
    m.lathe([(.01, .745), (.42, .745), (.40, .752), (.01, .752)], H('#FF7FB2', .5), seg=24)
    for k in range(6):
        a = TAU * k / 6
        x, y = math.cos(a) * 1.5, math.sin(a) * 1.5
        m.cap((x, y, .70), (x * 1.06, y * 1.06, .0), .04, .04, STEEL, 8)
    return m


def ametller():
    """Almond tree in bloom: the one that gives the village its name."""
    m = M()
    B0, B1 = H('#6E5142', .85), H('#8A6A55', .85)
    bark = lambda q: mix(B0, B1, .5 + .5 * math.sin(q.z * 23 + q.x * 31))
    m.tube([(0, 0, -.1), (.05, 0, .7), (-.06, .04, 1.35)], [.24, .17, .15], bark, 10, 10, groove=5, depth=.12, twist=1)
    tips = []
    for k in range(6):
        a = TAU * k / 6 + .3
        r = .95 + .25 * (k % 2)
        t = Vector((math.cos(a) * r, math.sin(a) * r, 2.45 + .35 * (k % 3)))
        m.tube([(-.06, .04, 1.25), (t.x * .5, t.y * .5, 1.75), t], [.13, .08, .03], bark, 8, 8)
        tips.append(t)
    tips.append(Vector((0, 0, 3.15)))
    rnd = random.Random(6)
    P = [H('#FFF3F6', .75), H('#FFD3E1', .75), H('#F9B6CD', .75)]
    for t in tips:
        q = M()
        q.ell(t, (.74, .74, .58), P[1], 14, 10)
        for _ in range(6):
            d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.5, 1))).normalized()
            q.ell(t + Vector((d.x * .56, d.y * .56, d.z * .42)), rnd.uniform(.24, .36), P[1], 10, 7)
        c = t.copy()
        m.join(fuse(q, .085, 420, 2, paint=lambda p, n, c=c: mix(P[2], P[0], smooth(-.55, .55, p.z - c.z + .25 * noise.noise(p * 6)))))
    for _ in range(70):
        t = tips[rnd.randrange(len(tips))]
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.6, 1))).normalized()
        m.ell(t + Vector((d.x * .76, d.y * .76, d.z * .60)), (.055, .055, .055), [P[0], P[0], H('#F48FB4', .6)][rnd.randrange(3)], 6, 4)
    return m


def bardissa():
    """Three metres of clipped hedge."""
    m = M()
    q = M()
    q.box((0, 0, .60), (3.0, .62, 1.18), H('#4F9440', .85), .16, seg=3)
    rnd = random.Random(3)
    for _ in range(34):
        q.ell((rnd.uniform(-1.4, 1.4), rnd.choice((-.30, .30)), rnd.uniform(.2, 1.1)), rnd.uniform(.10, .17), H('#4F9440', .85), 8, 6)
    m.join(fuse(q, .07, 620, 1, paint=lambda p, n: mix(H('#3B7A34', .85), H('#7DBB55', .85), smooth(.1, 1.25, p.z) * .7 + .5 * max(0, noise.noise(p * 5)))))
    return m


# =================================================================== CALONGE
def poble():
    """Three white houses by the sea, with flat roofs to walk on: 2.5, 3.7 and 4.9 m high."""
    m, e = M(), M()
    BL, GR = H('#3E86C8', .5), H('#5FA08C', .5)
    walls = [H('#FFFDF6', .8), H('#FBE3B8', .8), H('#FFFDF6', .8)]
    TC = H('#C8643C', .75)
    hs = (2.5, 3.7, 4.9)

    def shutter(x, y, z, w, h, c):
        m.box((x, y, z), (w, .08, h), WHITE, .02)
        e.box((x, y - .05, z), (w * .82, .02, h * .84), H('#CFEAF7', .15), .004)
        m.box((x, y - .06, z), (.05, .03, h * .84), WHITE, .006, seg=1)
        for s in (1, -1):
            m.box((x + s * (w * .5 + .19), y - .02, z), (.34, .06, h), c, .015)
            for k in range(5):
                m.box((x + s * (w * .5 + .19), y - .055, z - h * .38 + k * h * .19), (.27, .02, h * .10), mix(c, BLACK, .18), .004, seg=1)

    def pots(x, y, z, n):
        m.box((x, y, z), (n * .22 + .1, .22, .16), TC, .03)
        for q in range(n):
            u = x - (n - 1) * .11 + q * .22
            m.ell((u, y - .02, z + .14 + .03 * (q % 2)), (.12, .11, .10), H('#4FA045', .7), 8, 6)
            m.ell((u, y - .10, z + .22 + .03 * (q % 2)), .055, [H('#E8307A', .5), H('#FF5C7A', .5)][q % 2], 8, 6)

    def awning(x, y, z, w, c):
        n = 8
        for k in range(n):
            m.box((x - w / 2 + w * (k + .5) / n, y - .42, z), (w / n, .92, .05), c if k % 2 else WHITE, .008, rot=(.38, 0, 0), seg=1)
            m.ell((x - w / 2 + w * (k + .5) / n, y - .85, z - .19), (w / n * .5, .03, .08), c if k % 2 else WHITE, 8, 5)
    for i, h in enumerate(hs):
        x = -6 + i * 4
        m.box((x, 0, h / 2 - .1), (3.98, 4.4, h + .2 - .12), walls[i], .04)
        m.box((x, 0, h - .06), (4.0, 4.44, .12), H('#E9B48C', .8), .02)            # tiled terrace
        for s in (1, -1):
            m.box((x, s * 2.20, h - .10), (4.02, .10, .16), H('#D98E62', .75), .02, seg=1)
    # house 1: ice cream
    m.box((-6.0, -2.2, .95), (2.5, .12, 1.5), H('#7A4E33', .6), .03)
    e.box((-6.0, -2.25, 1.10), (2.3, .04, 1.05), H('#FFE7B8', .3), .01)
    m.box((-6.0, -2.42, .52), (2.6, .50, .10), H('#EAD2B0', .6), .03)
    for k, c in enumerate(('#FF9AC4', '#FFF1C9', '#8A5A3C', '#A8E0C0', '#FFB84D')):
        m.ell((-6.9 + k * .45, -2.36, .62), (.17, .15, .13), H(c, .55), 12, 8)
    awning(-6.0, -2.2, 2.05, 2.9, H('#F2708F', .6))
    cone = M()
    cone.lathe([(.01, 0), (.26, .74), (.30, .76), (.30, .82), (.02, .84)], lambda q: mix(H('#E0A458', .7), H('#C4853B', .7), .5 + .5 * math.sin(math.atan2(q.y, q.x) * 8 + q.z * 22) * math.sin(math.atan2(q.y, q.x) * 8 - q.z * 22)), seg=40)
    cone.ell((0, 0, 1.0), (.32, .32, .30), H('#FF9AC4', .5), 20, 14)
    cone.ell((0, 0, 1.36), (.26, .26, .25), H('#FFF1C9', .5), 18, 12)
    cone.ell((.02, 0, 1.62), .07, H('#E8303A', .25), 10, 8)
    m.join(cone, Matrix.Translation((-7.75, -2.75, .0)))
    # house 2: arcade and balcony
    for s in (1, -1):
        ax = -2 + s * .95
        m.box((ax, -2.22, .95), (1.25, .08, 1.7), BL, .02)
        m.lathe([(.01, 0), (.62, 0), (.62, .08), (.01, .08)], BL, (ax, -2.155, 1.78), 24, rot=(math.pi / 2, 0, 0))
        m.box((ax, -2.28, .95), (.04, .02, 1.6), mix(BL, BLACK, .2), .004, seg=1)
        shutter(-2 + s * .95, -2.24, 2.95, .72, 1.0, GR)
        pots(-2 + s * .95, -2.40, 2.30, 5)
    # house 3: door, balcony
    m.box((2.7, -2.22, 1.02), (1.0, .08, 2.0), GR, .02)
    m.ell((2.38, -2.30, 1.0), .04, GOLD, 8, 6)
    shutter(1.0, -2.24, 1.35, .85, 1.05, BL)
    pots(1.0, -2.40, .70, 6)
    m.box((2.0, -2.60, 2.62), (3.0, .85, .10), H('#EFE8DA', .8), .02)
    for k in range(13):
        m.box((.55 + k * .242, -2.98, 2.98), (.03, .03, .62), BLACK, .006, seg=1)
    m.box((2.0, -2.98, 3.30), (3.0, .05, .05), BLACK, .01, seg=1)
    shutter(1.15, -2.24, 3.55, .80, 1.4, BL)
    shutter(2.95, -2.24, 3.55, .80, 1.4, BL)
    # bougainvillea climbing between houses 2 and 3
    b = M()
    rnd = random.Random(12)
    b.tube([(.05, -2.26, 0), (.12, -2.27, .9), (.0, -2.26, 1.8), (.2, -2.27, 2.7)], [.05, .035], H('#8A5A34', .8), 8, 10)
    for k in range(46):
        t = (k / 45) ** .7
        w = .10 + .62 * t * t
        b.ell((.08 + .12 * math.sin(t * 7) + rnd.uniform(-w, w), -2.30 - rnd.uniform(0, .10), .75 + 3.0 * t + rnd.uniform(-.15, .15)), (rnd.uniform(.11, .19), .11, rnd.uniform(.10, .17)), H('#D8389A', .7), 9, 6)
    b = fuse(b, .045, 1500, 1, paint=lambda p, n: mix(H('#4FA045', .75), mix(H('#D8389A', .7), H('#F57FC4', .7), .5 + noise.noise(p * 9)), smooth(-.22, .02, noise.noise(p * 6) + .12)))
    m.join(b)
    # washing line on the roof of house 1 side wall and a lamp
    for k, c in enumerate(('#FF7FB2', '#FFD83D', '#49C3DC')):
        m.box((-7.99 + 3.99 * 0 - .02, -1.0 + k * .8, 1.9), (.03, .5, .55), H(c, .7), .01, seg=1)
    e.ell((-4.0, -2.40, 2.05), (.10, .10, .13), H('#FFD98A', .3), 12, 9)
    m.tube([(-4.0, -2.2, 2.35), (-4.0, -2.4, 2.38), (-4.0, -2.4, 2.18)], [.02, .02], BLACK, 6, 8)
    return m, e


def torre():
    """Round stone watchtower like the ones on this coast: 6.1 m to the top floor."""
    m, e = M(), M()
    A, B, C = H('#D9C19A', .9), H('#C2A57A', .9), H('#E8D6B4', .9)

    def stone(q):
        k = noise.noise(Vector((math.floor(math.atan2(q.y, q.x) * 6 + math.floor(q.z / .42) * .5) * 3.1, math.floor(q.z / .42) * 5.3, 1)))
        return mix(mix(A, B, .5 + k), C, .35 + .4 * noise.noise(q * 3))
    prof = [(1.95 - .16 * min(1, i / 14) , i * .42 - .3) for i in range(16)]
    m.lathe([(.02, -.3)] + prof + [(1.80, 6.0), (1.98, 6.02), (2.0, 6.1), (.02, 6.1)], stone, seg=44)
    for k in range(10):
        a = TAU * k / 10
        m.box((math.cos(a) * 1.86, math.sin(a) * 1.86, 6.36), (.26, .62, .56), stone(Vector((math.cos(a) * 2, math.sin(a) * 2, k * .5))), .04, rot=(0, 0, a), seg=1)
    m.box((0, -1.86, .85), (.95, .20, 1.7), H('#7A4E33', .6), .03)
    for z in (.45, 1.25):
        m.box((0, -1.97, z), (.95, .03, .07), BLACK, .008, seg=1)
    for z, a in ((2.7, -1.57), (4.1, -.6), (4.4, -2.5)):
        m.box((math.cos(a) * 1.80, math.sin(a) * 1.80, z), (.16, .22, .62), BLACK, .02, rot=(0, 0, a), seg=1)
    # flag with four red bars
    m.cap((1.1, .9, 6.1), (1.1, .9, 8.3), .035, .025, WHITE, 8)
    for k in range(9):
        m.box((1.68, .9 + .04 * math.sin(k), 7.42 + k * .085), (1.12, .025, .086), H('#FFD23D', .6) if k % 2 == 0 else H('#E8303A', .6), .004, seg=1)
    return m, e


def build():
    out, far = {}, {}
    for name, fn, d, p, g in (('cabana', cabana, 1.1, .62, 1), ('cabana_tapa', tapa, 1.1, .62, 0), ('cabana_porta', porta, .3, .5, 0), ('cabana_dins', dins, .7, .55, 0),
                              ('casa', casa, 1.0, .6, 1), ('piscina', piscina, .4, .5, 1), ('trampoli', trampoli, .6, .6, 1), ('ametller', ametller, .7, .6, 1), ('bardissa', bardissa, .4, .6, 1),
                              ('poble', poble, .9, .6, 1), ('torre', torre, .8, .6, 1)):
        if os_only and name not in os_only and 'cases' not in os_only:
            continue
        r = fn()
        m, e = r if isinstance(r, tuple) else (r, None)
        ao(m, d, p, 26, ground=-.001 if g else None)
        out[name] = (m, e, 40)
    return out


import os
os_only = [n for n in os.environ.get('ONLY', '').split(',') if n]
