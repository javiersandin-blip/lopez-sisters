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
    """House of l'Ametlla: orange render, brick, a roof that falls to one side, garage with a basket, stairs to the door and a terrace."""
    m, e = M(), M()
    OR, OR2 = H('#FFC08C', .96), H('#FBB07A', .96)
    DK, GR, GR2 = H('#3A3D44', .45), H('#8C8680', .5), H('#75706B', .5)
    PAV, PAV2 = H('#BEB8B0', .9), H('#A9A39B', .9)
    BR = [H('#DDB087', .96), H('#CF9E75', .96), H('#E6BF98', .96)]
    brick = lambda q: mix(BR[0], BR[1], .5 + .8 * noise.noise(q * 1.1))
    render = lambda q: mix(OR, OR2, .5 + .6 * noise.noise(q * .8))
    course = lambda c, s, k: m.box(c, s, BR[1 + k % 2], 0)

    def brickwall(a, b, top, z0=.1):
        """Brick wall from a to b whose top is a function of the place along it."""
        a, b = Vector((*a, 0)), Vector((*b, 0))
        nx, nz = max(2, round((b - a).length / .55)), 14
        vs, fs = [], []
        for j in range(nz + 1):
            for i in range(nx + 1):
                p = a + (b - a) * i / nx
                vs.append((p.x, p.y, z0 + (top(p) - z0) * j / nz))
        for j in range(nz):
            for i in range(nx):
                k = j * (nx + 1) + i
                fs.append([k, k + 1, k + nx + 2, k + nx + 1])
        m.add(vs, fs, brick)

    m.box((0, .0, .08), (10.4, 8.0, .16), lambda q: mix(PAV, PAV2, .5 + noise.noise(q * 2)), .03)
    fall = lambda p: 5.95 - (p.x + 4.5) * .24
    # the part of the back, all in brick, under the big roof
    for a, b in (((-4.5, .4), (4.5, .4)), ((4.5, .4), (4.5, 3.5)), ((4.5, 3.5), (-4.5, 3.5)), ((-4.5, 3.5), (-4.5, .4))):
        brickwall(a, b, fall)
    T = [H('#CF7048', .96), H('#DD8458', .96), H('#C0623C', .96)]
    z = lambda x: 6.06 - (x + 4.5) * .24
    m.add([(-4.75, .05, z(-4.75) - .05), (4.95, .05, z(4.95) - .05), (4.95, 3.85, z(4.95) - .05), (-4.75, 3.85, z(-4.75) - .05)] + [(x, y, z(x) - .17) for x, y in ((-4.75, .05), (4.95, .05), (4.95, 3.85), (-4.75, 3.85))],
          [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], T[2])
    for k in range(12):
        y = .18 + k * .32
        m.tube([(-4.78, y, z(-4.78)), (5.0, y, z(5.0))], [.115, .115], T[(k * 7 + 3) % 3], 7, 2, flat=.9, straight=True)
    # courses of brick in relief, here and there
    rnd = random.Random(4)
    for k in range(46):
        z1 = .5 + rnd.randrange(38) * .125
        y = .7 + rnd.random() * 2.5
        if z1 < fall(Vector((4.5, 0, 0))) - .2:
            course((4.5, y, z1), (.03, .30, .09), k)
        x = rnd.uniform(-4.2, 4.2)
        if z1 < fall(Vector((x, 0, 0))) - .2:
            course((x, 3.5, z1), (.30, .03, .09), k + 1)
        if k < 22 and z1 < 3.3:
            course((4.9, -2.4 + rnd.random() * 2.6, z1), (.03, .30, .09), k)
            course((rnd.choice((1.95, 4.65)) + rnd.uniform(-.1, .1), -2.6, z1), (.28, .03, .09), k)
    # solar panels on the roof
    a = math.atan(.24)
    for i in range(4):
        for j in range(3):
            x, y = -2.9 + i * 1.03, .95 + j * .98
            p = (x, y, z(x) + .19)
            m.box(p, (1.0, .93, .05), H('#B9C3CF', .4), 0, rot=(0, a, 0))
            m.box((x + .006, y, z(x) + .215), (.94, .87, .03), lambda q: mix(H('#1E3A6E', .2), H('#2E5596', .2), .5 + .5 * math.sin(q.x * 3 + q.y * 2)), 0, rot=(0, a, 0))
            for t in (-.16, .16):
                m.box((x + t + .008, y, z(x) + .234 - .24 * t), (.018, .87, .006), H('#7F9CC6', .3), 0, rot=(0, a, 0))
    for x, y in ((1.9, 1.0), (-3.9, 3.2)):  # chimneys of brick
        m.box((x, y, z(x) + .3), (.40, .40, .9), brick, .02, seg=1)
        m.box((x, y, z(x) + .78), (.54, .54, .08), T[0], .01, seg=1)
    # orange side with its windows, as at the back
    m.box((4.52, 2.0, 1.95), (.10, 1.9, 3.6), render, 0)
    for zz in (1.25, 2.95):
        m.box((4.58, 2.0, zz), (.06, 1.1, 1.1 if zz > 2 else 1.9), DK, .01, seg=1)
        e.box((4.62, 2.0, zz), (.02, .94, .94 if zz > 2 else 1.74), H('#CFEAF7', .15), 0)
    m.box((-.5, 3.52, 2.25), (4.2, .10, 4.2), render, 0)
    for x in (-1.6, .6):
        for zz in (1.35, 3.45):
            m.box((x, 3.58, zz), (1.1, .06, 1.1), DK, .01, seg=1)
            e.box((x, 3.62, zz), (.94, .02, .94), H('#CFEAF7', .15), 0)
    # orange front with the terrace on top
    m.box((-1.4, -.6, 2.1), (6.2, 2.05, 3.95), render, .03, seg=1)
    for c, s in (((-1.4, -1.56, 4.22), (6.2, .14, .5)), ((-4.43, -.6, 4.22), (.14, 2.0, .5))):
        m.box(c, s, render, .02, seg=1)
    m.box((-1.4, -1.58, 4.49), (6.3, .24, .06), T[0], .01, seg=1)
    m.box((-1.4, -.55, 4.09), (6.0, 1.9, .03), H('#C9906C', .85), 0)
    # wide window of the terrace
    m.box((-1.7, .35, 4.62), (2.5, .10, .78), DK, .02, seg=1)
    e.box((-1.7, .29, 4.62), (2.3, .02, .62), H('#FFE2AE', .15), 0)
    m.box((-1.7, .27, 4.62), (.05, .03, .62), DK, 0)
    # garage with its basket
    m.box((-2.75, -1.63, 1.22), (3.0, .08, 2.2), GR2, .01, seg=1)
    for k in range(7):
        m.box((-2.75, -1.68, .30 + k * .31), (2.84, .04, .27), GR, .012, seg=1)
    m.box((-2.75, -1.70, 2.56), (.84, .05, .56), WHITE, .02, seg=1)
    for c, s in (((-2.75, -1.735, 2.50), (.34, .015, .03)), ((-2.75, -1.735, 2.72), (.34, .015, .03)), ((-2.93, -1.735, 2.61), (.03, .015, .24)), ((-2.57, -1.735, 2.61), (.03, .015, .24))):
        m.box(c, s, H('#F0484E', .5), 0)
    m.torus((-2.75, -1.95, 2.38), .20, .022, H('#FF7A2A', .4), 18, 6)
    for k in range(8):
        a = TAU * k / 8
        m.cap((-2.75 + math.cos(a) * .20, -1.95 + math.sin(a) * .20, 2.37), (-2.75 + math.cos(a + .5) * .12, -1.95 + math.sin(a + .5) * .12, 2.05), .010, .010, WHITE, 4)
    # two windows with their shutters half down
    for x in (-3.55, -1.75):
        m.box((x, -1.63, 3.32), (1.02, .08, .98), DK, .02, seg=1)
        e.box((x, -1.68, 3.16), (.84, .02, .56), H('#CFEAF7', .15), 0)
        m.box((x, -1.69, 3.16), (.04, .02, .56), DK, 0)
        for k in range(3):
            m.box((x, -1.69, 3.52 + k * .10), (.86, .03, .085), GR2, 0)
    # the front door, up the stairs
    m.box((1.02, -1.63, 2.72), (.98, .08, 2.22), DK, .02, seg=1)
    for k in range(4):
        e.box((1.20, -1.68, 2.02 + k * .42), (.17, .02, .17), H('#FFE2AE', .2), 0)
    m.ell((.70, -1.70, 2.62), .04, STEEL, 8, 6)
    e.ell((.28, -1.72, 3.30), (.07, .06, .11), H('#FFD98A', .3), 10, 8)
    m.box((1.02, -2.08, .85), (1.24, .96, 1.42), render, .02, seg=1)
    m.box((1.02, -2.08, 1.585), (1.30, .98, .06), T[1], .01, seg=1)
    for k in range(4):
        h = 1.25 - k * .32
        m.box((1.02, -2.74 - k * .36, h / 2 + .12), (1.24, .38, h - .04), render, .01, seg=1)
        m.box((1.02, -2.74 - k * .36, h + .12), (1.30, .40, .05), T[1], .01, seg=1)
    for k in range(6):
        y, h = (-1.75 - k * .30, 1.60) if k < 3 else (-2.74 - (k - 3) * .45, 1.37 - (k - 3) * .40)
        m.box((.42, y, h + .42), (.03, .03, .86), DK, 0)
    m.tube([(.42, -1.7, 2.46), (.42, -2.5, 2.44), (.42, -3.9, 1.22)], [.03, .03], DK, 6, 3, straight=True)
    # the wing of the living room, in brick, with its own roof
    for a, b in (((1.7, -2.6), (4.9, -2.6)), ((4.9, -2.6), (4.9, .5)), ((1.7, .5), (1.7, -2.6))):
        brickwall(a, b, lambda p: 3.42)
    m.box((3.3, -2.66, 1.62), (2.1, .10, 2.3), DK, .02, seg=1)
    e.box((3.3, -2.72, 1.62), (1.92, .02, 2.1), H('#FFDFA0', .15), 0)
    m.box((3.3, -2.735, 1.62), (.06, .03, 2.1), DK, 0)
    for s in (1, -1):
        m.box((3.3 + s * .80, -2.735, 1.62), (.26, .02, 2.05), WHITE, 0)
    z0, sl, X, Y0, Y1 = 3.42, .52, 1.95, -2.95, .75
    cx, hy, cy = 3.3, (Y1 - Y0) / 2, (Y0 + Y1) / 2
    up = z0 + sl * hy
    m.add([(cx - X, Y0, z0), (cx + X, Y0, z0), (cx + X, Y1, z0), (cx - X, Y1, z0), (cx - .1, cy, up), (cx + .1, cy, up)], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4], [3, 2, 1, 0]], T[2])
    for k in range(13):
        x = cx - X + .15 + k * .30
        t = min(hy, X - abs(x - cx)) * .98
        m.tube([(x, Y0 - .05, z0 + .03), (x, Y0 + t, z0 + .05 + sl * t)], [.11, .11], T[k % 3], 7, 2, flat=.9, straight=True)
        y = Y0 + .15 + k * .285
        t = min(X, hy - abs(y - cy)) * .98
        for s in (1, -1):
            m.tube([(cx + s * (X + .05), y, z0 + .03), (cx + s * (X - t), y, z0 + .05 + sl * t)], [.11, .11], T[(k + 1) % 3], 7, 2, flat=.9, straight=True)
    m.box((cx + .5, cy + .5, up), (.42, .42, .8), brick, .02, seg=1)
    m.box((cx + .5, cy + .5, up + .44), (.56, .56, .08), T[0], .01, seg=1)
    # aerial, and pots beside the stairs
    m.cap((-4.1, 1.2, 5.8), (-4.1, 1.2, 7.5), .025, .02, STEEL, 6)
    for k in range(5):
        m.box((-4.1, 1.2, 7.1 + k * .09), (.9 - k * .12, .02, .02), STEEL, 0)
    for x, y, r in ((1.95, -3.05, .24), (-.55, -1.95, .26), (-.55, -1.95, 0)):
        if r:
            m.lathe([(.02, 0), (r * .7, 0), (r, .42), (r * .86, .42), (.02, .36)], H('#B85A34', .7), (x, y, .16), 16)
            for k in range(7):
                a = TAU * k / 7
                m.ell((x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, .72 + .08 * (k % 3)), (.16, .16, .15), H(('#4FA045', '#6DB855')[k % 2], .8), 8, 6)
    # cream awning over the white loungers, in front of the living room
    for x in (2.0, 4.6):
        m.box((x, -5.35, 1.22), (.11, .11, 2.44), WHITE, .02, seg=1)
    CR, CR2 = H('#F3E8D3', .9), H('#E2D3B8', .9)
    for k in range(8):
        y = -2.85 - k * .345
        m.box((3.3, y - .16, 2.72 - k * .035), (3.0, .35, .05), (CR, CR2)[k % 2], 0, rot=(.10, 0, 0))
    m.box((3.3, -5.56, 2.34), (3.0, .05, .26), CR, 0)
    for s in (1, -1):
        m.box((3.3 + s * .68, -4.15, .36), (.72, 1.7, .10), WHITE, .03, seg=1)
        m.box((3.3 + s * .68, -3.32, .60), (.72, .09, .62), WHITE, .03, rot=(.5, 0, 0), seg=1)
        m.box((3.3 + s * .68, -4.15, .18), (.60, 1.5, .24), H('#A7ABB2', .6), 0)
        m.ell((3.3 + s * .68, -3.52, .50), (.24, .12, .08), (H('#6FB7C9', .8), H('#F2B544', .8))[s > 0], 10, 6)
    # the blue sail of the side, over the grey table
    bx, by = 6.15, 1.6
    vs = [(4.6, by - 1.5, 2.85), (4.6, by + 1.5, 2.85), (7.5, by + 1.5, 2.25), (7.5, by - 1.5, 2.25), (6.0, by, 2.38)]
    vs += [(x, y, h - .03) for x, y, h in vs]
    m.add(vs, [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0], [5, 6, 9], [6, 7, 9], [7, 8, 9], [8, 5, 9]][::1], H('#7FA3BE', .85))
    for s in (1, -1):
        m.cap((7.5, by + s * 1.5, 0), (7.5, by + s * 1.5, 2.3), .045, .045, STEEL, 7)
    G, G2 = H('#6F747C', .5), H('#8B9199', .5)
    m.box((bx, by, .76), (.85, 1.7, .06), G2, .02, seg=1)
    for a in (1, -1):
        for b in (1, -1):
            m.box((bx + a * .34, by + b * .75, .38), (.07, .07, .74), G, 0)
            m.box((bx + a * .78, by + b * .42, .45), (.42, .46, .05), G, .02, seg=1)
            for u in (1, -1):
                m.box((bx + a * .78, by + b * .42 + u * .18, .22), (.36, .04, .42), G, 0)
    m.lathe([(.02, 0), (.10, 0), (.13, .16), (.11, .16), (.02, .03)], H('#7FC8E8', .3), (bx, by, .79), 14)
    return m, e


def piscina():
    """Raised pool to paddle in: 5.2 x 3.2 outside, the water at .36."""
    m, e = M(), M()
    D = [H('#F6F3EC', .7), H('#ECE7DC', .7), H('#FFFDF8', .7)]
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
        m.cap((x * 1.07, y * 1.07, .70), (x * 1.07, y * 1.07, 2.5), .045, .045, H('#2F7FB5', .6), 7)
    m.torus((0, 0, 2.5), 1.605, .03, H('#2A2C38', .6), 30, 5)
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
