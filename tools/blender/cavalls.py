"""El cavall de la Mireia, el poni de la Martina i la quadra. Front = -Y.

Pieces that the game moves: cos (body and saddle), cap (neck, head and mane), pota (upper leg), canya (lower leg), cua.
`_cos` has its origin on the ground; the others at their joint. Joints repeated in src/entities/cavallview.ts.
"""
from kit import *

H = hexc
WHITE, GOLD, BLACK = H('#FBF8F3', .5), H('#F7B92E', .25), H('#1D1B22', .4)

#            hip   half len  radius  leg gap  neck up/fwd   head  colours: coat, dark, light, mane, mane 2, blanket, saddle
CAVALL = dict(h=.80, l=.52, r=.245, g=.135, up=.56, fw=.36, k=1.0, c=('#A8683A', '#7E4826', '#FFF6E6', '#3A231A', '#5A382A', '#3FA7E8', '#6B3A22'))
PONI = dict(h=.46, l=.37, r=.215, g=.120, up=.38, fw=.24, k=.84, c=('#F3E3CC', '#D9BE9C', '#FFFFFF', '#FF9AC4', '#FFC9DE', '#FF6FA8', '#8A5632'))


def bestia(d):
    hh, l, r, g, k = d['h'], d['l'], d['r'], d['g'], d['k']
    C, D, W, MA, MB, BK, SD = [H(c, .65) for c in d['c']]
    zc = hh + r * .55
    out = {}
    # ---------------------------------------------------------------- body
    cos, b = M(), M()
    b.ell((0, 0, zc), (r * .98, l * .95, r * .98), C, 30, 20)
    b.ell((0, -l * .62, zc + r * .06), (r * .92, r * 1.05, r * 1.05), C, 26, 18)
    b.ell((0, l * .62, zc + r * .08), (r * 1.02, r * 1.10, r * 1.04), C, 26, 18)
    b.tube([(0, -l * .70, zc + r * .3), (0, -l * .98, zc + r * .85)], [r * .72, r * .56], C, 18, 6)
    for s in (1, -1):
        b.ell((s * g, -l * .70, hh), (r * .42, r * .48, r * .55), C, 16, 12)
        b.ell((s * g, l * .72, hh + r * .1), (r * .50, r * .62, r * .70), C, 16, 12)
    cos.join(fuse(b, .019 * k, 1500, 4, paint=lambda p, n: mix(mix(C, D, smooth(zc - r * .4, zc - r * 1.0, p.z) * .7), W, .16 * smooth(zc + r * .5, zc + r, p.z))))
    # blanket, saddle, girth
    top = zc + r * .97
    n = 14
    for (rr, y0, y1, col, a1) in ((1.045, -.34, .30, BK, 1.30), (1.075, -.355, -.315, WHITE, 1.30), (1.075, .275, .315, WHITE, 1.30)):
        vs, fs = [], []
        for j, y in enumerate((y0 * l, (y0 + y1) / 2 * l, y1 * l)):
            for i in range(n + 1):
                a = -a1 + 2 * a1 * i / n
                vs.append((math.sin(a) * r * rr * 1.0, y, zc + math.cos(a) * r * rr))
        m = n + 1
        for j in range(2):
            for i in range(n):
                fs.append([j * m + i, (j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1])
        base = len(vs)
        vs += [(x * .95, y, zc + (z - zc) * .95) for x, y, z in vs]
        fs += [[q + base for q in reversed(f)] for f in list(fs)]
        for i in range(n):
            fs += [[i, i + 1, base + i + 1, base + i], [2 * m + i + 1, 2 * m + i, base + 2 * m + i, base + 2 * m + i + 1]]
        for e in (0, n):
            for j in range(2):
                q = [j * m + e, (j + 1) * m + e, base + (j + 1) * m + e, base + j * m + e]
                fs.append(q if e else q[::-1])
        cos.add(vs, fs, col)
    q = M()
    q.ell((0, 0, top + .012), (r * .62, l * .27, .050 * k), SD, 20, 12)
    q.ell((0, -l * .24, top + .050 * k), (r * .30, l * .06, .060 * k), SD, 14, 10)
    q.ell((0, l * .25, top + .052 * k), (r * .52, l * .07, .065 * k), SD, 16, 10)
    cos.join(fuse(q, .011 * k, 420, 3))
    for s in (1, -1):
        cos.tube([(s * r * .80, -l * .04, zc + r * .72), (s * r * 1.12, -l * .05, zc + r * .1), (s * r * 1.14, -l * .05, zc - r * .28)], [.016 * k, .013 * k], SD, 8, 8, flat=.5)
        cos.torus((s * r * 1.16, -l * .05, zc - r * .48), .050 * k, .011 * k, H('#C5CCDA', .25), 16, 6, rot=(math.pi / 2, 0, 0))
    out['cos'] = cos
    # ---------------------------------------------------------------- neck and head; joint at the base of the neck
    up, fw = d['up'], d['fw']
    cap, b = M(), M()
    hx = Vector((0, -fw, up))
    b.tube([(0, .05 * k, -.06 * k), (0, -fw * .45, up * .42), (0, -fw * .86, up * .92)], [.165 * k, .130 * k, .105 * k], C, 20, 14)
    b.ell(hx + Vector((0, -.015 * k, .035 * k)), (.118 * k, .150 * k, .130 * k), C, 24, 16)
    b.tube([tuple(hx + Vector((0, -.06 * k, .02 * k))), tuple(hx + Vector((0, -.21 * k, -.075 * k))), tuple(hx + Vector((0, -.285 * k, -.125 * k)))], [.108 * k, .084 * k, .082 * k], C, 18, 10)
    for s in (1, -1):
        b.ell(hx + Vector((s * .060 * k, -.03 * k, -.02 * k)), (.060 * k, .09 * k, .075 * k), C, 14, 10)

    def face(p, n):
        q = p - hx
        mz = smooth(-.235 * k, -.275 * k, q.y + q.z * .25)
        blaze = smooth(.034 * k, .020 * k, abs(q.x)) * smooth(-.03 * k, -.08 * k, q.y) * smooth(-.10 * k, .0, q.z + .06 * k)
        return mix(mix(C, D, smooth(.05, -.10, q.z) * .35 * smooth(-.05 * k, -.2 * k, q.y)), W, max(mz * .95, blaze))
    cap.join(fuse(b, .0135 * k, 1500, 4, paint=face))
    for s in (1, -1):
        e = hx + Vector((s * .066 * k, .035 * k, .130 * k))
        cap.tube([tuple(e), tuple(e + Vector((s * .012 * k, -.004, .060 * k))), tuple(e + Vector((s * .010 * k, -.018 * k, .125 * k)))], [.034 * k, .036 * k, .006 * k], C, 12, 8, flat=.55, up=(0, 1, 0))
        cap.tube([tuple(e + Vector((s * .004, -.016 * k, .012 * k))), tuple(e + Vector((s * .013 * k, -.024 * k, .058 * k))), tuple(e + Vector((s * .010 * k, -.026 * k, .10 * k)))], [.018 * k, .020 * k, .004 * k], H('#E8A79A', .6), 8, 6, flat=.4, up=(0, 1, 0))
        # eye
        y = hx + Vector((s * .098 * k, -.075 * k, .055 * k))
        cap.ell(y, (.022 * k, .036 * k, .042 * k), H('#1B1210', .08), 14, 10)
        cap.ell(y + Vector((s * .016 * k, -.014 * k, .016 * k)), (.008 * k, .010 * k, .011 * k), WHITE, 8, 6)
        cap.ell(y + Vector((s * .017 * k, .012 * k, -.014 * k)), (.005 * k, .006 * k, .006 * k), WHITE, 6, 5)
        for q in (-1, 0, 1):
            cap.tube([tuple(y + Vector((s * .012 * k, q * .018 * k, .036 * k))), tuple(y + Vector((s * .030 * k, q * .028 * k, .056 * k)))], [.0035, .002], BLACK, 4, 3)
        cap.ell(hx + Vector((s * .040 * k, -.350 * k, -.105 * k)), (.013 * k, .010 * k, .016 * k), H('#6B4A40', .4), 8, 6)
        # bridle
        cap.tube([tuple(hx + Vector((s * .104 * k, -.005, .085 * k))), tuple(hx + Vector((s * .112 * k, -.075 * k, -.030 * k))), tuple(hx + Vector((s * .092 * k, -.195 * k, -.085 * k)))], [.009 * k, .009 * k], SD, 6, 8)
        cap.tube([tuple(hx + Vector((s * .090 * k, -.215 * k, -.095 * k))), tuple(hx + Vector((s * .17 * k, .02 * k, -.20 * k))), (s * .15 * k, -.02, .10 * k)], [.007 * k, .007 * k], SD, 5, 12)
        cap.torus(hx + Vector((s * .093 * k, -.212 * k, -.093 * k)), .018 * k, .005 * k, GOLD, 12, 5, rot=(0, math.pi / 2, 0))
    cap.torus(hx + Vector((0, -.205 * k, -.070 * k)), .089 * k, .010 * k, SD, 26, 6, rot=(math.pi / 2 - .5, 0, 0))
    cap.tube([tuple(hx + Vector((-.045 * k, -.262 * k, -.185 * k))), tuple(hx + Vector((0, -.300 * k, -.196 * k))), tuple(hx + Vector((.045 * k, -.262 * k, -.185 * k)))], [.004, .005, .004], H('#8A5A50', .4), 6, 8)
    # mane: big soft locks down one side and a fringe
    rnd = random.Random(4)
    q = M()
    for i in range(9):
        t = i / 8
        c = Vector((0, .05 * k, .0)).lerp(hx + Vector((0, .10 * k, .12 * k)), t)
        s = 1 if i % 2 else -1
        w = .20 * k * (1 - .25 * t)
        q.tube([tuple(c + Vector((0, .055 * k, .02 * k))), tuple(c + Vector((s * .085 * k, .085 * k, -.01 * k))), tuple(c + Vector((s * (.13 + .02 * rnd.random()) * k, .075 * k, -w)))], [.050 * k, .048 * k, .010 * k], MA, 10, 8, flat=.62)
    for s in (-1, 0, 1):
        q.tube([tuple(hx + Vector((s * .02 * k, .03 * k, .155 * k))), tuple(hx + Vector((s * .045 * k, -.075 * k, .150 * k))), tuple(hx + Vector((s * .050 * k, -.150 * k, .080 * k)))], [.044 * k, .040 * k, .008 * k], MA, 10, 8, flat=.6)
    cap.join(fuse(q, .0125 * k, 900, 2, paint=lambda p, n: mix(MA, MB, smooth(.35, .75, .5 + .5 * math.sin(p.z * 60 / k + p.y * 22 / k)))))
    if d is PONI:  # a bow for Martina's pony
        c = hx + Vector((.10 * k, .05 * k, .135 * k))
        for s in (1, -1):
            cap.ell(c + Vector((s * .036, 0, .008)), (.036, .016, .026), BK, 12, 8, rot=(0, s * -.4, 0))
        cap.ell(c, .015, WHITE, 8, 6)
    out['cap'] = cap
    # ---------------------------------------------------------------- legs
    a = hh * .50
    q, pota = M(), M()
    q.tube([(0, 0, .04 * k), (0, .004, -a * .5), (0, 0, -a)], [.082 * k, .062 * k, .048 * k], C, 14, 12)
    pota.join(fuse(q, .0125 * k, 260, 3))
    out['pota'] = pota
    q, can = M(), M()
    lo = hh - a
    q.tube([(0, 0, .012), (0, 0, -lo * .5), (0, -.004, -lo + .085 * k)], [.049 * k, .038 * k, .044 * k], C, 14, 10)
    q.ell((0, -.004, -lo + .085 * k), (.054 * k, .058 * k, .040 * k), C, 14, 8)
    can.join(fuse(q, .0115 * k, 240, 3, paint=lambda p, n: mix(C, W, smooth(-lo * .42, -lo * .52, p.z))))
    can.lathe([(.01, -lo), (.066 * k, -lo), (.064 * k, -lo + .012), (.052 * k, -lo + .066 * k), (.01, -lo + .068 * k)], H('#4A3A38', .45), (0, -.010, 0), 18)
    out['canya'] = can
    # ---------------------------------------------------------------- tail
    q, cua = M(), M()
    L = hh * .72
    for s in (-1, 0, 1):
        q.tube([(0, -.02, .0), (s * .02 * k, .10 * k, .015 * k), (s * .045 * k, .165 * k, -L * .45), (s * .035 * k, .13 * k, -L)], [.034 * k, .050 * k, .058 * k, .010 * k], MA, 10, 14)
    cua.join(fuse(q, .0125 * k, 420, 2, paint=lambda p, n: mix(MA, MB, smooth(.35, .75, .5 + .5 * math.sin(p.x * 95 / k + p.z * 12)))))
    out['cua'] = cua
    return out


def quadra():
    """Rail to tie the horses, hay, a bucket of water and a sign with a horseshoe."""
    m = M()
    W1, W2 = H('#B77A45', .7), H('#8E5A30', .7)
    for x in (-1.7, 0, 1.7):
        m.cap((x, 0, -.2), (x, 0, 1.02), .065, .055, W2, 10)
    m.cap((-1.95, 0, .88), (1.95, 0, .88), .050, .050, W1, 10)
    m.cap((-1.95, 0, .48), (1.95, 0, .48), .042, .042, W1, 10)
    ST = H('#E8C465', .85)
    for i, (x, y, z, a) in enumerate(((-1.25, .72, .24, .1), (-.35, .80, .24, -.12), (-.8, .75, .70, .05))):
        m.box((x, y, z), (.82, .50, .44), ST, .07, rot=(0, 0, a))
        for s in (-.2, .2):
            m.box((x + s, y, z), (.045, .515, .455), H('#C2553A', .6), .02, rot=(0, 0, a), seg=1)
    rnd = random.Random(1)
    for _ in range(26):
        x, y = rnd.uniform(-1.8, .4), rnd.uniform(.25, 1.25)
        a = rnd.uniform(0, 3)
        m.cap((x, y, .02), (x + math.cos(a) * .16, y + math.sin(a) * .16, .035), .009, .007, ST, 4)
    m.lathe([(.02, .02), (.20, .02), (.25, .36), (.23, .36), (.19, .30), (.02, .30)], lambda p: H('#8ADCEB', .15) if p.z > .29 and math.hypot(p.x, p.y) < .215 else H('#9AA5B4', .35), (1.05, .62, 0), 22)
    # sign
    m.cap((1.7, 0, 1.0), (1.7, 0, 1.95), .05, .045, W2, 10)
    m.box((1.7, -.06, 1.72), (.78, .07, .58), H('#F1D9A8', .6), .05)
    pts = [(1.7 + math.sin(a) * .155, -.115, 1.72 - math.cos(a) * .185) for a in [.55 + (TAU - 1.1) * i / 14 for i in range(15)]]
    m.tube([(x, y, 3.44 - z) for x, y, z in pts], [.036, .036], H('#7E8AA0', .3), 8, 28, flat=.6)
    return m


def salt():
    """Jump of the contest: two posts with flowers and striped poles."""
    m = M()
    R, Y, G = H('#F0484E', .45), H('#FFC933', .45), H('#4FAE55', .8)
    for s in (1, -1):
        m.box((s * 1.62, 0, .52), (.16, .34, 1.04), WHITE, .04)
        m.ell((s * 1.62, 0, 1.10), .11, Y, 14, 10)
        m.box((s * 1.62, -.24, .13), (.46, .26, .24), H('#C2703D', .7), .05)
        for k, c in enumerate(('#FF7FB2', '#FFD83D', '#FFFFFF')):
            x = s * 1.62 + (k - 1) * .14
            m.ell((x, -.24, .28), (.09, .09, .07), G, 9, 6)
            m.ell((x, -.27, .36), .052, H(c, .6), 9, 7)
    for z, c in ((.80, R), (.52, H('#3FA7E8', .45)), (.24, R)):
        for k in range(8):
            x0 = -1.56 + k * .39
            m.cap((x0, 0, z), (x0 + .39, 0, z), .055, .055, c if k % 2 == 0 else WHITE, 12)
    return m


def build():
    out = {}
    for n, d in (('cavall', CAVALL), ('poni', PONI)):
        for p, m in bestia(d).items():
            ao(m, .35, .5, 22)
            out[f'{n}_{p}'] = (m, None, 60)
    m = quadra()
    ao(m, .5, .6, 24, ground=-.001)
    out['quadra'] = (m, None, 40)
    m = salt()
    ao(m, .5, .5, 20, ground=-.001)
    out['salt'] = (m, None, 40)
    return out
