"""Geometry kit: every piece carries colour (rgb) and roughness (alpha) per vertex.

Blender axes: Z up, front = -Y (exported as +Z in three.js).
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

TAU = math.tau


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexc(h, rough=0.6):
    h = h.lstrip('#')
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (rough,)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(4))


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def catmull(pts, n):
    pts = [Vector(p) for p in pts]
    p = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    seg = len(pts) - 1
    for i in range(n + 1):
        u = i / n * seg
        k = min(int(u), seg - 1)
        t = u - k
        a, b, c, d = p[k], p[k + 1], p[k + 2], p[k + 3]
        out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


def lerp_list(vals, t):
    u = max(0, min(1, t)) * (len(vals) - 1)
    k = min(int(u), len(vals) - 2)
    f = u - k
    f = f * f * (3 - 2 * f)
    return vals[k] + (vals[k + 1] - vals[k]) * f


class M:
    """Mesh accumulator."""

    def __init__(self):
        self.v, self.f, self.c = [], [], []
        self.n = {}  # smooth normals that replace the computed ones: vertex -> normal

    def add(self, verts, faces, color, mat=None):
        o = len(self.v)
        for p in verts:
            p = Vector(p)
            self.c.append(color(p) if callable(color) else color)
            self.v.append(mat @ p if mat else p)
        flip = mat is not None and mat.determinant() < 0
        for f in faces:
            f = [i + o for i in f]
            self.f.append(f[::-1] if flip else f)
        return self

    def bm(self, bm, color, mat=None):
        bm.verts.ensure_lookup_table()
        bm.verts.index_update()
        self.add([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], color, mat)
        bm.free()
        return self

    def join(self, other, mat=None):
        o = len(self.v)
        self.v += [mat @ p if mat else p.copy() for p in other.v]
        self.c += other.c
        rot = mat.to_3x3().inverted().transposed() if mat else None
        for i, n in other.n.items():
            self.n[i + o] = (rot @ n).normalized() if rot else n
        flip = mat is not None and mat.determinant() < 0
        for f in other.f:
            f = [i + o for i in f]
            self.f.append(f[::-1] if flip else f)
        return self

    # ---------- primitives
    def ell(self, c, r, color, seg=20, rings=12, rot=(0, 0, 0), deform=None):
        if not hasattr(r, '__len__'):
            r = (r, r, r)
        vs, fs = [], []
        vs.append(Vector((0, 0, 1)))
        for i in range(1, rings):
            th = math.pi * i / rings
            for j in range(seg):
                ph = TAU * j / seg
                vs.append(Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))))
        vs.append(Vector((0, 0, -1)))
        for j in range(seg):
            fs.append([0, 1 + j, 1 + (j + 1) % seg])
        for i in range(rings - 2):
            a, b = 1 + i * seg, 1 + (i + 1) * seg
            for j in range(seg):
                k = (j + 1) % seg
                fs.append([a + j, b + j, b + k, a + k])
        last = len(vs) - 1
        b = 1 + (rings - 2) * seg
        for j in range(seg):
            fs.append([b + j, last, b + (j + 1) % seg])
        if deform:
            vs = [deform(v) for v in vs]
        vs = [Vector((v.x * r[0], v.y * r[1], v.z * r[2])) for v in vs]
        return self.add(vs, fs, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    def tube(self, pts, radii, color, seg=12, n=None, flat=1.0, cap=True, groove=0, depth=0.0, twist=0.0, up=None, straight=False):
        """Sweep along pts. `radii` interpolated. `flat` squeezes the section on its binormal."""
        n = n or max(4, (len(pts) - 1) * 5)
        P = [Vector(p) for p in pts] if straight else catmull(pts, n)
        n = len(P) - 1
        T = [(P[min(i + 1, n)] - P[max(i - 1, 0)]).normalized() for i in range(n + 1)]
        ref = Vector(up) if up else (Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((0, 1, 0)))
        N = (ref - T[0] * ref.dot(T[0])).normalized()
        rows = []
        for i in range(n + 1):
            N = (N - T[i] * N.dot(T[i])).normalized()
            B = T[i].cross(N)
            rows.append((P[i], N.copy(), B, lerp_list(radii, i / n), T[i], i / n))
        if cap:  # round ends
            a, b = rows[0], rows[-1]
            ext = []
            for k in (1, 2, 3):
                ph = math.pi / 2 * k / 3.4
                ext.append((a[0] - a[4] * a[3] * math.sin(ph), a[1], a[2], a[3] * math.cos(ph), a[4], 0))
            rows = ext[::-1] + rows
            for k in (1, 2, 3):
                ph = math.pi / 2 * k / 3.4
                rows.append((b[0] + b[4] * b[3] * math.sin(ph), b[1], b[2], b[3] * math.cos(ph), b[4], 1))
        vs, cs, fs = [], [], []
        for (p, nn, bb, r, t, u) in rows:
            for j in range(seg):
                ph = TAU * j / seg + twist * u
                rr = r * (1 + depth * math.cos(groove * TAU * j / seg)) if groove else r
                q = p + nn * math.cos(ph) * rr + bb * math.sin(ph) * rr * flat
                vs.append(q)
                if callable(color):
                    try:
                        cs.append(color(q, u, j / seg))
                    except TypeError:
                        cs.append(color(q))
                else:
                    cs.append(color)
        for i in range(len(rows) - 1):
            for j in range(seg):
                k = (j + 1) % seg
                fs.append([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j])
        fs.append(list(range(seg))[::-1])
        fs.append([(len(rows) - 1) * seg + j for j in range(seg)])
        o = len(self.v)
        self.v += vs
        self.c += cs
        self.f += [[i + o for i in f] for f in fs]
        return self

    def cap(self, a, b, r0, r1, color, seg=14, **k):
        return self.tube([a, b], [r0, r1], color, seg=seg, n=4, **k)

    def box(self, c, s, color, bevel=0.03, rot=(0, 0, 0), seg=2):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(s) * 0.49), segments=seg, profile=0.5, affect='EDGES')
        return self.bm(bm, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    def lathe(self, prof, color, c=(0, 0, 0), seg=28, rot=(0, 0, 0), wob=None):
        """prof: list of (radius, z) from bottom to top."""
        vs, fs = [], []
        for (r, z) in prof:
            for j in range(seg):
                ph = TAU * j / seg
                rr = max(r, 1e-4) * (wob(ph, z) if wob else 1)
                vs.append((math.cos(ph) * rr, math.sin(ph) * rr, z))
        for i in range(len(prof) - 1):
            for j in range(seg):
                k = (j + 1) % seg
                fs.append([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j])
        fs.append(list(range(seg))[::-1])
        fs.append([(len(prof) - 1) * seg + j for j in range(seg)])
        return self.add(vs, fs, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    def torus(self, c, R, r, color, seg=28, sec=10, rot=(0, 0, 0), sx=1, sy=1):
        vs, fs = [], []
        for i in range(seg):
            a = TAU * i / seg
            for j in range(sec):
                b = TAU * j / sec
                rr = R + r * math.cos(b)
                vs.append((math.cos(a) * rr * sx, math.sin(a) * rr * sy, r * math.sin(b)))
        for i in range(seg):
            for j in range(sec):
                i2, j2 = (i + 1) % seg, (j + 1) % sec
                fs.append([i * sec + j, i2 * sec + j, i2 * sec + j2, i * sec + j2])
        return self.add(vs, fs, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    def poly(self, pts, th, color, c=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, puff=0.0):
        """Extruded polygon in XZ, thickness along Y. puff inflates the centre."""
        n = len(pts)
        vs, fs = [], []
        b = min(bevel, th * 0.49)
        cx = sum(p[0] for p in pts) / n
        cz = sum(p[1] for p in pts) / n
        layers = [(-th / 2, 1 - (b * 1.0 if b else 0)), (-th / 2 + b, 1), (th / 2 - b, 1), (th / 2, 1 - (b * 1.0 if b else 0))] if b else [(-th / 2, 1), (th / 2, 1)]
        for (y, k) in layers:
            for p in pts:
                d = Vector((p[0] - cx, p[1] - cz))
                L = d.length or 1
                q = d * ((L - (1 - k)) / L) if b else d
                vs.append((cx + q.x, y, cz + q.y))
        m = len(layers)
        for i in range(m - 1):
            for j in range(n):
                k = (j + 1) % n
                fs.append([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j])
        a = len(vs)
        vs.append((cx, -th / 2 - puff, cz))
        vs.append((cx, th / 2 + puff, cz))
        for j in range(n):
            k = (j + 1) % n
            fs.append([a, k, j])
            fs.append([a + 1, (m - 1) * n + j, (m - 1) * n + k])
        area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
        if area < 0:
            fs = [f[::-1] for f in fs]
        return self.add(vs, fs, color, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())

    # ---------- finishing
    def bounds(self):
        return (Vector([min(p[i] for p in self.v) for i in range(3)]), Vector([max(p[i] for p in self.v) for i in range(3)]))

    def bvh(self):
        return BVHTree.FromPolygons([tuple(p) for p in self.v], self.f)


def fix(m):
    """Consistent outward winding for every closed island."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in m.v]
    bm.verts.index_update()
    for f in m.f:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m.f = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return m


def _object(verts, faces):
    me = bpy.data.meshes.new('tmp')
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new('tmp', me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _bake(ob):
    """Applies the modifiers of a temporary object."""
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    old, ob.data = ob.data, me
    bpy.data.meshes.remove(old)
    return me


def _bary(p, a, b, c):
    u, v, w = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = u.dot(u), u.dot(v), v.dot(v), w.dot(u), w.dot(v)
    d = d00 * d11 - d01 * d01
    if abs(d) < 1e-18:
        return (1, 0, 0)
    y, z = (d11 * d20 - d01 * d21) / d, (d00 * d21 - d01 * d20) / d
    y, z = max(0, min(1, y)), max(0, min(1, z))
    return (max(0, 1 - y - z), y, z)


def fuse(m, voxel, tris, smooth=4, shape=None, paint=None):
    """Welds overlapping pieces into one soft skin, like clay.

    Voxel remesh + smoothing gives a dense model; it is then decimated to `tris`, and the light of the dense
    model stays in the normals and its colours in the vertices. `shape(p, n)` sculpts the dense model and
    `paint(p, n)` colours it (without it, every point takes the colour of the piece it came from).
    """
    fix(m)
    fs = [[f[0], f[i], f[i + 1]] for f in m.f for i in range(1, len(f) - 1)]
    src = BVHTree.FromPolygons([tuple(p) for p in m.v], fs)
    ob = _object([tuple(p) for p in m.v], m.f)
    r = ob.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.adaptivity = 'VOXEL', voxel, 0
    if smooth:
        q = ob.modifiers.new('s', 'SMOOTH')
        q.factor, q.iterations = .5, smooth
    me = _bake(ob)
    if shape:
        pts = [shape(v.co.copy(), v.normal.copy()) for v in me.vertices]
        me.vertices.foreach_set('co', [x for p in pts for x in p])
        me.update()
    P = [v.co.copy() for v in me.vertices]
    N = [v.normal.copy() for v in me.vertices]
    if paint:
        C = [paint(p, n) for p, n in zip(P, N)]
    else:
        C = []
        for p in P:
            q, _, i, _ = src.find_nearest(p)
            a, b, c = fs[i]
            k = _bary(q, m.v[a], m.v[b], m.v[c])
            C.append(tuple(m.c[a][j] * k[0] + m.c[b][j] * k[1] + m.c[c][j] * k[2] for j in range(4)))
    me.calc_loop_triangles()
    T = [tuple(t.vertices) for t in me.loop_triangles]
    hi = BVHTree.FromPolygons([tuple(p) for p in P], T)
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio = min(1, tris / len(T))
    low = _bake(ob)
    out = M()
    for v in low.vertices:
        q, _, i, _ = hi.find_nearest(v.co)
        a, b, c = T[i]
        k = _bary(q, P[a], P[b], P[c])
        out.n[len(out.v)] = (N[a] * k[0] + N[b] * k[1] + N[c] * k[2]).normalized()
        out.c.append(tuple(C[a][j] * k[0] + C[b][j] * k[1] + C[c][j] * k[2] for j in range(4)))
        out.v.append(v.co.copy())
    out.f = [list(p.vertices) for p in low.polygons]
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(low)
    return out


def weighted(m):
    """Normals led by the big faces: flat sides with soft bevelled edges, without more triangles."""
    fix(m)
    acc = [Vector() for _ in m.v]
    for f in m.f:
        n = Vector()
        for i in range(1, len(f) - 1):
            n += (m.v[f[i]] - m.v[f[0]]).cross(m.v[f[i + 1]] - m.v[f[0]])
        for i in f:
            acc[i] += n * n.length
    m.n = {i: n.normalized() for i, n in enumerate(acc) if n.length > 1e-14}
    return m


def cull(m, inside):
    """Drops the faces whose corners are all `inside` something else, where nobody can see them."""
    hide = [inside(p) for p in m.v]
    fs = [f for f in m.f if not all(hide[i] for i in f)]
    used = sorted({i for f in fs for i in f})
    at = {i: k for k, i in enumerate(used)}
    out = M()
    out.v, out.c = [m.v[i] for i in used], [m.c[i] for i in used]
    out.n = {at[i]: n for i, n in m.n.items() if i in at}
    out.f = [[at[i] for i in f] for f in fs]
    return out


def cuts(prof, *zs):
    """Doubles the rings of a (radius, z) profile at some heights: the colour changes there with a clean edge."""
    out = []
    for a, b in zip(prof, prof[1:]):
        out.append(a)
        lo, hi = sorted((a[1], b[1]))
        for z in sorted((z for z in zs if lo + .001 < z < hi - .001), reverse=a[1] > b[1]):
            for q in ((z - .0006, z + .0006) if b[1] > a[1] else (z + .0006, z - .0006)):
                t = (q - a[1]) / (b[1] - a[1])
                out.append((a[0] + (b[0] - a[0]) * t, q))
    return out + [prof[-1]]


def ao(m, dist=0.6, power=0.75, rays=28, ground=None, others=None):
    """Multiply per-vertex ambient occlusion into the colours."""
    if not m.v:
        return
    fix(m)
    trees = [m.bvh()] + [o.bvh() for o in (others or []) if o.v]
    nr = [Vector() for _ in m.v]
    for f in m.f:
        a, b, c = m.v[f[0]], m.v[f[1]], m.v[f[2]]
        n = (b - a).cross(c - a)
        for i in f:
            nr[i] += n
    rnd = random.Random(3)
    dirs = []
    while len(dirs) < rays:
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if 0.05 < d.length < 1:
            dirs.append(d.normalized())
    for i, p in enumerate(m.v):
        n = nr[i]
        if n.length < 1e-12:
            continue
        n = n.normalized()
        occ = 0
        o = p + n * 0.004
        for d in dirs:
            w = d + n * 1.02
            if w.length < 1e-3:
                continue
            w.normalize()
            best = dist
            for t in trees:
                hit = t.ray_cast(o, w, dist)
                if hit[0] is not None:
                    best = min(best, hit[3])
            if ground is not None and w.z < -0.01:
                t = (o.z - ground) / -w.z
                if 0 <= t < best:
                    best = t
            occ += 1 - best / dist
        k = 1 - power * (occ / rays)
        c = m.c[i]
        # warm occlusion: keep a little more red so shadows stay friendly
        m.c[i] = (c[0] * k ** 0.85, c[1] * k, c[2] * k ** 0.95, c[3])


def to_object(m, name, parent=None, loc=(0, 0, 0), angle=40, emissive=False, col=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in m.v], [], m.f)
    me.update()
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    flat = [x for c in m.c for x in c]
    at.data.foreach_set('color', flat)
    me.color_attributes.active_color = at
    me.color_attributes.render_color_index = 0
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(angle))
    if m.n:
        own = [c.vector.copy() for c in me.corner_normals]
        me.normals_split_custom_set([m.n.get(l.vertex_index, own[i]) for i, l in enumerate(me.loops)])
    mn = 'llum' if emissive else 'joguina'
    mat = bpy.data.materials.get(mn)
    if not mat:
        mat = bpy.data.materials.new(mn)
        mat.use_nodes = True
        nt = mat.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Color'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(a.outputs['Alpha'], b.inputs['Roughness'])
        if emissive:
            nt.links.new(a.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 1.5
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(ob)
    ob.location = loc
    if parent:
        ob.parent = parent
    return ob


def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.location = loc
    if parent:
        e.parent = parent
    return e


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def export(path):
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_yup=True, export_apply=False,
        export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_texcoords=False, export_animations=False, export_skins=False, export_morph=False)


def render(path, target, dist, size=(900, 900), az=25, el=12, lens=60, sun=3.0):
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.view_settings.view_transform = 'Standard'
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    bg = next((n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg:
        bg.inputs[0].default_value = (0.55, 0.75, 0.95, 1)
        bg.inputs[1].default_value = 0.8
    cam = bpy.data.objects.get('cam')
    if not cam:
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
        sc.collection.objects.link(cam)
        s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
        s.data.energy = sun
        s.data.angle = 0.1
        s.rotation_euler = (math.radians(48), 0, math.radians(-35))
        sc.collection.objects.link(s)
        sc.camera = cam
    cam.data.lens = lens
    a, e = math.radians(az), math.radians(el)
    t = Vector(target)
    cam.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
