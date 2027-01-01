"""El gatet, el gosset i el gos salsitxa que venen de visita. Peces separades (cos, cap, pota, cua) perquè el joc les mogui.

Origin of `_cos` = ground under the belly; the others turn around their joint. Front = -Y.
The joints are repeated in src/entities/mascotaview.ts.
"""
from kit import *

H = hexc
WHITE, GOLD, NOSE = H('#FBF8F3', .5), H('#F7B92E', .25), H('#2A1810', .15)


def look(m, c, dx, r, iris):
    """Big shiny eyes: coloured iris, wide pupil, two sparkles."""
    for s in (1, -1):
        p = Vector(c) + Vector((s * dx, 0, 0))
        m.ell(p, (r, r * .55, r * 1.12), iris, 16, 10)
        m.ell(p + Vector((-s * r * .06, -r * .30, 0)), (r * .74, r * .34, r * .90), H('#1B1210', .08), 14, 9)
        m.ell(p + Vector((r * .26, -r * .60, r * .36)), (r * .25, r * .10, r * .27), WHITE, 8, 6)
        m.ell(p + Vector((-r * .24, -r * .60, -r * .34)), (r * .12, r * .07, r * .13), WHITE, 6, 5)


def collar(m, c, R, col, rot):
    m.torus(c, R, .017, col, 24, 8, rot=(rot, 0, 0))


# =================================================================== GATET
G0, G1, G2 = H('#A9B4C6', .75), H('#6F7D96', .75), H('#FFFDF8', .75)
GP = {'cap': (0, -.17, .345), 'davant': (.07, -.125, .20), 'darrere': (.078, .15, .20), 'cua': (0, .225, .29)}


def gatet():
    cos, b = M(), M()
    b.ell((0, .02, .262), (.122, .20, .118), G0, 30, 20)
    b.ell((0, -.115, .275), (.112, .105, .122), G0, 24, 16)
    b.ell((0, .14, .258), (.126, .112, .122), G0, 24, 16)
    b.ell((0, -.165, .335), (.085, .075, .075), G0, 18, 12)

    def coat(p, n):
        t = smooth(.35, .8, math.sin(p.y * 46) * .5 + .5) * smooth(.24, .32, p.z)
        c = mix(G0, G1, t)
        return mix(c, G2, max(smooth(.21, .17, p.z), smooth(-.17, -.215, p.y) * smooth(.10, .06, abs(p.x))))
    cos.join(fuse(b, .011, 1000, 4, paint=coat))
    collar(cos, (0, -.178, .352), .092, H('#FF6FA8', .4), .55)
    cos.ell((0, -.268, .315), .026, GOLD, 12, 9)

    cap, b = M(), M()
    b.ell((0, -.045, .115), (.172, .148, .138), G0, 34, 24)
    for s in (1, -1):
        b.ell((s * .042, -.158, .072), (.056, .045, .042), G0, 18, 12)
        b.ell((s * .095, -.09, .07), (.072, .075, .06), G0, 18, 12)
        b.tube([(s * .098, -.03, .19), (s * .125, -.03, .27), (s * .142, -.028, .345)], [.072, .045, .008], G0, 14, 10, flat=.7, up=(0, 1, 0))

    def face(p, n):
        t = smooth(.4, .8, math.cos(p.x * 88) * .5 + .5) * smooth(.075, .05, abs(p.x)) * smooth(.175, .20, p.z) * smooth(.05, -.02, p.y)
        side = smooth(.4, .8, math.sin(p.z * 80) * .5 + .5) * smooth(.12, .145, abs(p.x)) * (p.z < .17)
        c = mix(G0, G1, max(t, side * .8))
        return mix(c, G2, smooth(.03, -.02, (p.z - .10) + 1.5 * max(0, abs(p.x) - .05)) * smooth(-.07, -.12, p.y))
    cap.join(fuse(b, .0105, 1500, 4, paint=face))
    cap.ell((0, -.203, .098), (.019, .013, .014), H('#FF7FA0', .25), 10, 7)
    cap.tube([(-.036, -.196, .066), (-.017, -.203, .057), (0, -.201, .072), (.017, -.203, .057), (.036, -.196, .066)], [.004, .005, .004, .005, .004], H('#6B4650', .4), 6, 12)
    for s in (1, -1):
        cap.ell((s * .124, -.062, .262), (.024, .010, .046), H('#FFB3C7', .5), 10, 7, rot=(.12, s * .2, 0))
        for k in (-1, 0, 1):
            cap.tube([(s * .08, -.188, .078 + k * .012), (s * .185, -.195, .084 + k * .034)], [.0028, .002], WHITE, 4, 3)
    look(cap, (0, -.158, .150), .072, .042, H('#7FD6A0', .1))

    pota, b = M(), M()
    b.tube([(0, 0, .015), (0, .004, -.08), (0, 0, -.165)], [.047, .036, .035], G0, 14, 10)
    b.ell((0, -.016, -.176), (.041, .054, .027), G0, 16, 10)
    pota.join(fuse(b, .009, 260, 3, paint=lambda p, n: mix(G0, G2, smooth(-.10, -.125, p.z))))

    cua, b = M(), M()
    b.tube([(0, -.03, -.01), (0, .07, .02), (0, .135, .10), (0, .135, .21), (0, .09, .29)], [.036, .036, .036, .036, .026], G0, 14, 20)
    cua.join(fuse(b, .009, 340, 3, paint=lambda p, n: mix(mix(G0, G1, smooth(.4, .8, math.sin((p.y + p.z) * 52) * .5 + .5)), G2, smooth(.235, .26, p.z))))
    return {'cos': cos, 'cap': cap, 'pota': pota, 'cua': cua}


# =================================================================== GOSSET
C0, C1, C2 = H('#E9A95A', .75), H('#A9622B', .75), H('#FFF6E6', .75)
PP = {'cap': (0, -.205, .43), 'davant': (.082, -.15, .245), 'darrere': (.09, .165, .245), 'cua': (0, .245, .37)}


def gosset():
    cos, b = M(), M()
    b.ell((0, .02, .322), (.140, .22, .132), C0, 32, 22)
    b.ell((0, -.13, .335), (.135, .125, .145), C0, 26, 18)
    b.ell((0, .15, .318), (.142, .125, .135), C0, 26, 18)
    b.ell((0, -.195, .415), (.098, .085, .09), C0, 20, 14)

    def coat(p, n):
        patch = smooth(.135, .115, math.hypot((p.x - .06) * .9, p.y - .09)) * smooth(.30, .34, p.z)
        c = mix(C0, C1, patch)
        return mix(c, C2, max(smooth(.255, .215, p.z), smooth(-.20, -.245, p.y) * smooth(.12, .075, abs(p.x))))
    cos.join(fuse(b, .0125, 1050, 4, paint=coat))
    collar(cos, (0, -.212, .432), .104, H('#E8434A', .4), .5)
    cos.ell((0, -.316, .398), (.026, .012, .028), GOLD, 14, 9)

    cap, b = M(), M()
    b.ell((0, -.045, .125), (.178, .158, .148), C0, 34, 24)
    b.ell((0, -.175, .075), (.092, .10, .070), C0, 24, 16)
    for s in (1, -1):
        b.ell((s * .042, -.215, .055), (.052, .052, .046), C0, 18, 12)

    def face(p, n):
        patch = smooth(.085, .065, math.hypot(p.x - .085, p.z - .165)) * smooth(.0, -.06, p.y)
        c = mix(C0, C1, patch)
        blaze = smooth(.030, .018, abs(p.x) - .02 * smooth(.16, .09, p.z)) * smooth(-.06, -.10, p.y)
        muzzle = smooth(-.155, -.185, p.y) * smooth(.135, .11, p.z)
        return mix(c, C2, max(blaze, muzzle))
    cap.join(fuse(b, .011, 1400, 4, paint=face))
    for s in (1, -1):  # floppy ears
        e = M()
        e.tube([(s * .115, -.03, .235), (s * .185, -.035, .235), (s * .225, -.045, .15), (s * .222, -.055, .045)], [.036, .055, .068, .045], C1, 14, 16, flat=.42, up=(0, 1, 0))
        cap.join(fuse(e, .009, 330, 3))
    cap.ell((0, -.268, .108), (.032, .022, .024), NOSE, 14, 9)
    cap.ell((.009, -.287, .118), (.008, .004, .005), H('#8B7A74', .2), 6, 5)
    cap.tube([(-.055, -.243, .050), (-.026, -.262, .036), (0, -.264, .058), (.026, -.262, .036), (.055, -.243, .050)], [.005, .006, .005, .006, .005], H('#5A2E1C', .4), 6, 12)
    cap.tube([(0, -.235, .030), (0, -.268, .012), (0, -.274, -.030)], [.026, .028, .022], H('#FF7F93', .3), 12, 8, flat=.35, up=(1, 0, 0))
    look(cap, (0, -.176, .172), .074, .042, H('#8A5A34', .1))

    pota, b = M(), M()
    b.tube([(0, 0, .02), (0, .006, -.10), (0, 0, -.205)], [.055, .043, .042], C0, 14, 10)
    b.ell((0, -.020, -.217), (.050, .066, .030), C0, 16, 10)
    pota.join(fuse(b, .010, 280, 3, paint=lambda p, n: mix(C0, C2, smooth(-.10, -.14, p.z))))

    cua, b = M(), M()
    b.tube([(0, -.03, -.01), (0, .06, .035), (0, .115, .12), (0, .10, .20)], [.040, .040, .036, .018], C0, 14, 16)
    cua.join(fuse(b, .009, 260, 3, paint=lambda p, n: mix(C0, C2, smooth(.14, .17, p.z))))
    return {'cos': cos, 'cap': cap, 'pota': pota, 'cua': cua}


# ================================================================== SALSITXA
S0, S1, S2 = H('#4A2A1C', .65), H('#2C1A14', .65), H('#CF8440', .7)
SP = {'cap': (0, -.34, .275), 'davant': (.078, -.25, .115), 'darrere': (.082, .27, .115), 'cua': (0, .37, .235)}


def salsitxa():
    """Dachshund: long body, short legs, long nose, black and tan."""
    cos, b = M(), M()
    b.tube([(0, -.27, .20), (0, -.02, .195), (0, .27, .20)], [.118, .108, .112], S0, 20, 16)
    b.ell((0, -.27, .205), (.122, .125, .125), S0, 24, 16)
    b.ell((0, .28, .20), (.120, .115, .115), S0, 24, 16)
    b.tube([(0, -.30, .22), (0, -.36, .30)], [.095, .075], S0, 16, 8)

    def coat(p, n):
        c = mix(S0, S1, smooth(.22, .30, p.z) * smooth(.09, .03, abs(p.x)))
        # two tan spots on the chest and a tan belly
        chest = smooth(.055, .035, math.hypot(abs(p.x) - .05, (p.z - .20) * .8)) * smooth(-.34, -.37, p.y)
        return mix(c, S2, max(chest, smooth(.115, .095, p.z)))
    cos.join(fuse(b, .0115, 1150, 4, paint=coat))
    collar(cos, (0, -.338, .285), .087, H('#3FA7E8', .4), .75)
    cos.ell((0, -.418, .243), (.024, .012, .026), GOLD, 14, 9)

    cap, b = M(), M()
    b.ell((0, -.03, .10), (.132, .135, .118), S0, 32, 22)
    b.tube([(0, -.10, .082), (0, -.20, .062), (0, -.285, .055)], [.088, .062, .046], S0, 18, 12)

    def face(p, n):
        brow = smooth(.024, .014, math.hypot(abs(p.x) - .052, p.z - .192)) * smooth(-.05, -.08, p.y)
        muzzle = smooth(.066, .046, p.z - .02 * smooth(-.15, -.28, p.y)) * smooth(-.09, -.13, p.y)
        return mix(mix(S0, S1, smooth(.15, .2, p.z)), S2, max(brow, muzzle))
    cap.join(fuse(b, .0095, 1400, 4, paint=face))
    for s in (1, -1):  # long soft ears
        e = M()
        e.tube([(s * .085, -.005, .175), (s * .138, -.015, .165), (s * .165, -.03, .07), (s * .160, -.045, -.045)], [.032, .050, .062, .044], S1, 14, 16, flat=.38, up=(0, 1, 0))
        cap.join(fuse(e, .0085, 330, 3))
    cap.ell((0, -.330, .072), (.026, .020, .021), NOSE, 14, 9)
    cap.ell((.008, -.347, .080), (.007, .004, .005), H('#8B7A74', .2), 6, 5)
    cap.tube([(-.036, -.262, .026), (-.018, -.305, .020), (0, -.318, .034), (.018, -.305, .020), (.036, -.262, .026)], [.004, .005, .004, .005, .004], H('#2A1510', .4), 6, 12)
    look(cap, (0, -.128, .140), .056, .033, H('#8A5A34', .1))

    pota, b = M(), M()
    b.tube([(0, 0, .02), (0, .003, -.035), (0, 0, -.082)], [.050, .042, .040], S0, 14, 8)
    b.ell((0, -.018, -.090), (.045, .062, .026), S0, 16, 10)
    pota.join(fuse(b, .009, 240, 3, paint=lambda p, n: mix(S0, S2, smooth(-.02, -.05, p.z))))

    cua, b = M(), M()
    b.tube([(0, -.03, -.01), (0, .07, .02), (0, .15, .075), (0, .205, .155)], [.034, .032, .025, .011], S0, 14, 16)
    cua.join(fuse(b, .008, 240, 3))
    return {'cos': cos, 'cap': cap, 'pota': pota, 'cua': cua}


# =================================================================== GOLDEN
O0, O1, O2 = H('#EBC07C', .75), H('#D59C50', .75), H('#F9E4BC', .75)
OP = {'cap': (0, -.36, .70), 'davant': (.105, -.245, .40), 'darrere': (.112, .27, .40), 'cua': (0, .40, .58)}


def golden():
    """Golden retriever: big, long soft coat, feathers on chest, belly and tail."""
    cos, b = M(), M()
    b.tube([(0, -.25, .52), (0, 0, .505), (0, .26, .52)], [.185, .168, .172], O0, 22, 16)
    b.ell((0, -.24, .51), (.19, .19, .205), O0, 26, 18)
    b.ell((0, .27, .505), (.185, .175, .18), O0, 26, 18)
    b.tube([(0, -.27, .58), (0, -.37, .72)], [.145, .115], O0, 18, 8)
    # chest and belly feathers
    for k in range(4):
        b.cap((0, -.36 + k * .035, .56 - k * .05), (0, -.42 + k * .07, .44 - k * .06), .10 - k * .01, .03, O0, 10)
    for k in range(5):
        b.cap((0, -.16 + k * .09, .40), (0, -.13 + k * .09, .315), .07, .018, O0, 8)
    for s in (1, -1):
        b.cap((s * .10, .38, .44), (s * .10, .45, .30), .08, .02, O0, 9)

    def coat(p, n):
        w = .5 + .5 * noise.noise(Vector((p.x * 9, p.y * 5, p.z * 16)))
        c = mix(O0, O1, smooth(.5, .68, p.z) * .55 + .25 * w)
        return mix(c, O2, max(smooth(.42, .33, p.z), smooth(-.36, -.42, p.y) * smooth(.66, .56, p.z) * smooth(.13, .07, abs(p.x))))
    cos.join(fuse(b, .017, 1300, 4, paint=coat))
    collar(cos, (0, -.335, .665), .138, H('#2F8F6B', .4), .65)
    cos.ell((0, -.462, .60), (.032, .014, .034), GOLD, 14, 9)

    cap, b = M(), M()
    b.ell((0, -.03, .125), (.165, .165, .145), O0, 34, 24)
    b.tube([(0, -.13, .095), (0, -.24, .072), (0, -.315, .070)], [.105, .084, .068], O0, 20, 12)
    for s in (1, -1):
        b.ell((s * .038, -.27, .048), (.05, .07, .045), O0, 16, 10)

    def face(p, n):
        muzzle = smooth(-.15, -.22, p.y) * smooth(.12, .08, p.z)
        brow = smooth(.045, .025, math.hypot(abs(p.x) - .06, p.z - .22)) * smooth(-.05, -.1, p.y)
        return mix(mix(O0, O1, smooth(.17, .25, p.z) * .5), O2, max(muzzle, brow * .8))
    cap.join(fuse(b, .0125, 1400, 4, paint=face))
    for s in (1, -1):
        e = M()
        e.tube([(s * .105, .0, .215), (s * .168, -.005, .205), (s * .198, -.02, .12), (s * .188, -.03, .01)], [.036, .058, .074, .050], O1, 14, 16, flat=.38, up=(0, 1, 0))
        cap.join(fuse(e, .0095, 330, 3, paint=lambda p, n: mix(O1, H('#BE8038', .75), smooth(.1, .0, p.z))))
    cap.ell((0, -.372, .098), (.036, .024, .027), NOSE, 14, 9)
    cap.ell((.010, -.393, .108), (.009, .004, .006), H('#8B7A74', .2), 6, 5)
    cap.tube([(-.052, -.285, .020), (-.026, -.335, .010), (0, -.352, .040), (.026, -.335, .010), (.052, -.285, .020)], [.005, .006, .005, .006, .005], H('#5A2E1C', .4), 6, 12)
    cap.tube([(0, -.28, .000), (0, -.335, -.020), (0, -.345, -.075)], [.032, .034, .026], H('#FF7F93', .3), 12, 8, flat=.35, up=(1, 0, 0))
    look(cap, (0, -.158, .165), .068, .036, H('#7A4A28', .1))

    pota, b = M(), M()
    b.tube([(0, 0, .04), (0, .010, -.17), (0, 0, -.345)], [.082, .054, .050], O0, 14, 12)
    b.cap((0, .04, -.02), (0, .085, -.16), .05, .014, O0, 8)
    b.ell((0, -.026, -.362), (.060, .082, .038), O0, 16, 10)
    pota.join(fuse(b, .012, 300, 3, paint=lambda p, n: mix(O0, O2, smooth(-.16, -.28, p.z))))

    cua, b = M(), M()
    b.tube([(0, -.04, -.01), (0, .12, .01), (0, .25, .07), (0, .36, .17)], [.045, .042, .036, .016], O0, 14, 16)
    for k in range(6):
        y = .07 + k * .052
        b.cap((0, y, .005 + k * .022), (0, y + .05, -.10 + k * .024), .045, .012, O0, 8)
    cua.join(fuse(b, .0115, 420, 3, paint=lambda p, n: mix(O0, O2, smooth(.03, -.06, p.z - .45 * max(0, p.y - .1)))))
    return {'cos': cos, 'cap': cap, 'pota': pota, 'cua': cua}


def build(qui=('gatet', 'gosset', 'salsitxa')):
    out, whole = {}, {}
    TOTS = {'gatet': (gatet, GP), 'gosset': (gosset, PP), 'salsitxa': (salsitxa, SP), 'golden': (golden, OP)}
    for name in qui:
        fn, at = TOTS[name]
        parts = fn()
        for k, m in parts.items():
            ao(m, .12, .5, 24)
            out[f'{name}_{k}'] = (m, None, 80)
        w = M()
        w.join(parts['cos'])
        w.join(parts['cap'], Matrix.Translation(at['cap']))
        w.join(parts['cua'], Matrix.Translation(at['cua']))
        for k in ('davant', 'darrere'):
            x, y, z = at[k]
            for s in (1, -1):
                w.join(parts['pota'], Matrix.Translation((s * x, y, z)))
        whole[name] = (w, None, 80)
    return out, whole
