# The Penitent, made in Blender and brought out for the game: Brother Ansel, of the house Sister Lize kept her hours in.
# His own design: a tall gaunt man in what is left of a habit the colour of ash and earth, torn at its hem; a scapular
# over it, before and behind, a rope about his middle, knotted, its ends hanging; his cowl thrown back on his shoulders,
# its point down his back; his eyes bound with linen, wound three times round his head, its two ends loose behind;
# dark hair, uncut, over it; his feet wound in linen. His left sleeve is long and ragged; his right is gone at the
# shoulder, and that arm is bound from wrist to shoulder in briar: black cane, thorned, a rose or two open on it. A
# cane of it comes over his left shoulder and a rose is open over his heart. And out of his back, between his
# shoulders, where the cloth is torn, the root of it: a knot of cane, four stumps standing out of it. (What grows out
# of those in the game is drawn by the game: src/penitent.js.)
#
#   exec in Blender with blender/penitent.blend open. It makes 'SM_Penitent_*' (collection COL_Penitent) as he stands
#   to be skinned, his arms out and down; 'ARM_Penitent', his bones, named as the game names them, with chains of small
#   bones for what swings of itself (the skirt of his habit, the point of his cowl, the ends of his blindfold and of
#   his rope); and writes
#     public/models/penitent.bin     'LIZ1', as Lize is written (src/lize-body.js reads it)
import bpy, bmesh, math, os, random, json, struct
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
MODELS = os.path.join(ROOT, 'public', 'models')
random.seed(7)
lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
# (what he is made of)
HEX = {'Habit': '#51463c', 'HabitDeep': '#2b2520', 'HabitPale': '#6e6154', 'Linen': '#d4cab2', 'LinenDeep': '#9d927b', 'Skin': '#cdb49c', 'SkinDeep': '#987e66', 'Lip': '#a27468',
       'Hair': '#241e1b', 'HairPale': '#3a302a', 'Briar': '#1f1814', 'Thorn': '#59432f', 'Rose': '#b5122b', 'RoseDeep': '#6b0a1b', 'Rope': '#93805e', 'Nail': '#2c201d', 'Dark': '#120e0d',
       'HairGrey': '#5e5850', 'Leaf': '#35522d', 'LeafDeep': '#1d3018', 'Stain': '#3f1613', 'Wood': '#6d4c2e', 'WoodDeep': '#3d2917', 'Leather': '#4b3425', 'Thread': '#bcae8f'}
# (the game's stuffs: 0 skin, 1 cloth, 2 hair, 3 leather, 4 metal)
SKIN, CLOTH, HAIRK, LEATHER, METAL = 0, 1, 2, 3, 4
STUFF = {'Habit': CLOTH, 'HabitDeep': CLOTH, 'HabitPale': CLOTH, 'Linen': CLOTH, 'LinenDeep': CLOTH, 'Skin': SKIN, 'SkinDeep': SKIN, 'Lip': SKIN, 'Hair': HAIRK, 'HairPale': HAIRK,
         'Briar': LEATHER, 'Thorn': LEATHER, 'Rose': CLOTH, 'RoseDeep': CLOTH, 'Rope': CLOTH, 'Nail': SKIN, 'Dark': CLOTH,
         'HairGrey': HAIRK, 'Leaf': CLOTH, 'LeafDeep': CLOTH, 'Stain': CLOTH, 'Wood': LEATHER, 'WoodDeep': LEATHER, 'Leather': LEATHER, 'Thread': CLOTH}
PAL = list(HEX.keys()); LIN = {k: tuple(lin(x) for x in rgb(h)) for k, h in HEX.items()}

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.armatures):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)
col = bpy.data.collections.get('COL_Penitent') or bpy.data.collections.new('COL_Penitent')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1.0, max(0.0, (x - a) / (b - a))))
lerp = lambda a, b, t: a + (b - a) * t
rad = math.radians
TAU = 2 * math.pi


def material(name, rough=0.6):
    """Coloured by what is painted on each point ('col')."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    at = next((n for n in nt.nodes if n.type == 'ATTRIBUTE'), None) or nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'col'; nt.links.new(at.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough
    return m


MAT = {CLOTH: material('MAT_Penitent_Cloth', 0.92), SKIN: material('MAT_Penitent_Skin', 0.55), HAIRK: material('MAT_Penitent_Hair', 0.5), LEATHER: material('MAT_Penitent_Briar', 0.45)}

# =========================================================================================== his bones
A_DIR = Vector((math.sin(rad(42)), 0, -math.cos(rad(42))))
HEADC = Vector((0, -0.008, 1.80))
BONES = [('Hips', (0, 0, 1.06), (0, 0, 1.2), None), ('Spine', (0, 0, 1.2), (0, 0, 1.38), 'Hips'), ('Chest', (0, 0, 1.38), (0, 0, 1.62), 'Spine'), ('Neck', (0, 0, 1.62), (0, 0, 1.71), 'Chest'), ('Head', (0, 0, 1.71), (0, 0, 1.95), 'Neck')]
ARM = {}
for S, sx in (('L', 1), ('R', -1)):
    d = Vector((A_DIR.x * sx, 0, A_DIR.z)); a = Vector((0.2 * sx, 0, 1.56)); f = a + d * 0.32; h = f + d * 0.29
    ARM[S] = (a, d)
    BONES += [(f'{S}Clav', (0.035 * sx, 0, 1.585), tuple(a), 'Chest'), (f'{S}Arm', tuple(a), tuple(f), f'{S}Clav'), (f'{S}Fore', tuple(f), tuple(h), f'{S}Arm'), (f'{S}Hand', tuple(h), tuple(h + d * 0.12), f'{S}Fore'),
              (f'{S}UpLeg', (0.1 * sx, 0, 1.03), (0.1 * sx, -0.005, 0.56), 'Hips'), (f'{S}Leg', (0.1 * sx, -0.005, 0.56), (0.1 * sx, 0.015, 0.105), f'{S}UpLeg'), (f'{S}Foot', (0.1 * sx, 0.015, 0.105), (0.1 * sx, -0.14, 0.02), f'{S}Leg')]
# (his trunk: how wide and deep at each height, and how far forward: a lean man, his shoulders wide for it)
TORSO = [(1.61, 0.085, 0.075, 0), (1.565, 0.172, 0.098, 0), (1.5, 0.19, 0.112, -0.004), (1.42, 0.18, 0.116, -0.008), (1.32, 0.156, 0.104, -0.006), (1.22, 0.142, 0.097, -0.003), (1.12, 0.148, 0.102, 0), (1.03, 0.158, 0.11, 0)]
tz = [r[0] for r in TORSO][::-1]
tor = lambda z, i: float(np.interp(z, tz, [r[i] for r in TORSO][::-1]))
torso_at = lambda a, z, k=1.0: Vector((math.sin(a) * tor(z, 1) * k, tor(z, 3) - math.cos(a) * tor(z, 2) * k, z))
# (the skirt of his habit: all round him, a = 0 before him)
SKIRT = [(1.05, 0.17, 0.122), (0.9, 0.188, 0.144), (0.7, 0.218, 0.178), (0.5, 0.244, 0.204), (0.28, 0.266, 0.226)]
sz = [r[0] for r in SKIRT][::-1]
def skirt_at(a, z, k=1.0):
    rx = float(np.interp(z, sz, [r[1] for r in SKIRT][::-1])) * k; ry = float(np.interp(z, sz, [r[2] for r in SKIRT][::-1])) * k
    return Vector((math.sin(a) * rx, -math.cos(a) * ry, z))
# (over his habit: his trunk above the rope, his skirt below it)
def habit_at(a, z, k=1.0):
    if z >= 1.05: return torso_at(a, z, 1.09 * k)
    t = smooth(z, 0.9, 1.05); p = skirt_at(a, z, k); q = torso_at(a, 1.05, 1.09 * k); q.z = z
    return p.lerp(q, t * 0.6)

NSK, SK_LV = 10, [1.0, 0.76, 0.52, 0.28]
COWL = [Vector((0, 0.15, 1.57)), Vector((0, 0.185, 1.45)), Vector((0, 0.2, 1.33)), Vector((0, 0.208, 1.21))]
BAND = {S: [Vector((0.02 * sx, 0.104, 1.805)), Vector((0.05 * sx, 0.145, 1.71)), Vector((0.07 * sx, 0.165, 1.6)), Vector((0.085 * sx, 0.175, 1.49))] for S, sx in (('L', 1), ('R', -1))}
KNOT = skirt_at(rad(-34), 1.075, 1.12)
ROPE = {i: [KNOT + Vector((dx, -0.012, -0.03)), KNOT + Vector((dx * 1.6, -0.03, -0.2)), KNOT + Vector((dx * 2.0, -0.04, -0.37)), KNOT + Vector((dx * 2.2, -0.045, -0.54))] for i, dx in ((2, -0.016), (3, 0.02))}
SPRING = {}
for i in range(NSK):
    a = TAU * i / NSK
    for j in range(3):
        BONES.append((f'skirt{i}_{j}', tuple(skirt_at(a, SK_LV[j], 0.97)), tuple(skirt_at(a, SK_LV[j + 1], 0.97)), f'skirt{i}_{j - 1}' if j else 'Hips')); SPRING[f'skirt{i}_{j}'] = 'cloth'
for j in range(3):
    BONES.append((f'cape0_{j}', tuple(COWL[j]), tuple(COWL[j + 1]), f'cape0_{j - 1}' if j else 'Chest')); SPRING[f'cape0_{j}'] = 'cloth'
HAIRS = [(BAND['L'], 'Head'), (BAND['R'], 'Head'), (ROPE[2], 'Hips'), (ROPE[3], 'Hips')]
for i, (pts, par) in enumerate(HAIRS):
    for j in range(len(pts) - 1):
        BONES.append((f'hair{i}_{j}', tuple(pts[j]), tuple(pts[j + 1]), f'hair{i}_{j - 1}' if j else par)); SPRING[f'hair{i}_{j}'] = 'hair'
INDEX = {b[0]: i for i, b in enumerate(BONES)}
# (where the briar comes out of him: the root between his shoulders, and the four stumps of it, each where it ends and the way it points)
BROOT = Vector((0, 0.128, 1.475))
STUMPS = [(Vector((sx * 0.085, 0.215, 1.585)), Vector((sx * 0.5, 0.55, 0.67))) for sx in (1, -1)] + [(Vector((sx * 0.115, 0.225, 1.43)), Vector((sx * 0.72, 0.68, -0.14))) for sx in (1, -1)]


def norm(w):
    w = {k: v for k, v in w.items() if v > 1e-4}; s = sum(w.values())
    return {k: v / s for k, v in w.items()}


def by_height(z, levels, names):
    for i in range(len(names) - 1, -1, -1):
        if z >= levels[i] or i == 0:
            k = smooth(z, levels[i], levels[i] + 0.07) if i > 0 else 1.0
            return {names[i]: k, names[i - 1]: 1 - k} if i > 0 and k < 1 else {names[i]: 1.0}


def strip(z, levels, names, prev):
    t = (levels[0] - z) / (levels[0] - levels[1])
    if t <= 0: return {prev: 1.0}
    j = min(len(names) - 1, int(t)); f = t - j
    if f < 0.3 and j == int(t):
        k = 0.5 + f / 0.6
        return norm({names[j]: k, (names[j - 1] if j else prev): 1 - k})
    return {names[j]: 1.0}


def along(p, pts, names, prev):
    best = None
    for j in range(len(pts) - 1):
        ab = pts[j + 1] - pts[j]; f = max(0.0, min(1.0, (p - pts[j]).dot(ab) / ab.length_squared)); d = (p - (pts[j] + ab * f)).length
        if best is None or d < best[0]: best = (d, j, f)
    _, j, f = best
    if f < 0.25:
        return norm({names[j]: 0.5 + f * 2, (names[j - 1] if j else prev): 0.5 - f * 2})
    return {names[j]: 1.0}


# ---- what carries each piece ----
w_trunk = lambda p: by_height(p.z, [1.06, 1.2, 1.38], ['Hips', 'Spine', 'Chest'])
w_head = lambda p: by_height(p.z, [1.38, 1.62, 1.72], ['Chest', 'Neck', 'Head'])
one = lambda name: (lambda p: {name: 1.0})
def w_skirt(p):
    if p.z >= SK_LV[0] + 0.05: return {'Hips': 1.0}
    a = (math.atan2(p.x, -p.y) % TAU) / (TAU / NSK); i0 = int(math.floor(a)) % NSK; f = a - math.floor(a); out = {}
    for i, k in ((i0, 1 - f), ((i0 + 1) % NSK, f)):
        for name, w in strip(p.z, SK_LV, [f'skirt{i}_{j}' for j in range(3)], 'Hips').items(): out[name] = out.get(name, 0) + w * k
    return norm(out)
w_habit = lambda p: w_trunk(p) if p.z >= 1.05 else w_skirt(p)
def w_arm(S):
    a, d = ARM[S]
    def f(p):
        s = (p - a).dot(d)
        if s > 0.57: return {f'{S}Hand': 1.0} if s > 0.63 else norm({f'{S}Fore': (0.63 - s) / 0.06, f'{S}Hand': (s - 0.57) / 0.06})
        k = smooth(s, 0.25, 0.39); k0 = 0.5 * (1 - smooth(s, 0.0, 0.08))
        return norm({f'{S}Clav': k0, f'{S}Arm': (1 - k) * (1 - k0), f'{S}Fore': k})
    return f
def w_leg(S):
    def f(p):
        if p.z < 0.22: k = smooth(p.z, 0.08, 0.16); return norm({f'{S}Foot': 1 - k, f'{S}Leg': k})
        k = smooth(p.z, 0.5, 0.63); k2 = smooth(p.z, 0.95, 1.05)
        return norm({f'{S}Leg': 1 - k, f'{S}UpLeg': k * (1 - k2), 'Hips': k * k2})
    return f
def w_hair(i):
    pts, par = HAIRS[i]
    return lambda p: along(p, pts, [f'hair{i}_{j}' for j in range(len(pts) - 1)], par)
w_cowl = lambda p: along(p, COWL, [f'cape0_{j}' for j in range(3)], 'Chest')
def w_collar(p):
    S = 'L' if p.x > 0 else 'R'; k = 0.3 * smooth(abs(p.x), 0.1, 0.22)
    return norm({'Chest': 0.82 - k, 'Neck': 0.18 * smooth(p.z, 1.58, 1.66), f'{S}Clav': k})

PIECES = []


def nbm():
    bm = bmesh.new(); bm.verts.layers.int.new('tint'); bm.verts.layers.float.new('mixk'); bm.verts.layers.int.new('mixc'); return bm


def paint(bm, verts, name):
    lay = bm.verts.layers.int['tint']
    for v in verts: v[lay] = PAL.index(name) + 1


def obj(name, bm, mat, weigh, smooth_=True, subsurf=0, thick=0.0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lay = bm.verts.layers.int['tint']; tints = [v[lay] for v in bm.verts]; mixes = [(v[bm.verts.layers.float['mixk']], v[bm.verts.layers.int['mixc']]) for v in bm.verts]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for nm in ('tint', 'mixk', 'mixc'):
        if nm in me.attributes: me.attributes.remove(me.attributes[nm])
    ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); data = []
    for t, (mk, mc) in zip(tints, mixes):
        c = LIN[PAL[t - 1] if t else mat]
        if mk > 0: c2 = LIN[PAL[mc]]; c = tuple(lerp(c[i], c2[i], mk) for i in range(3))
        data += [*c, 1.0]
    ca.data.foreach_set('color', data)
    for p in me.polygons:
        p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(MAT[STUFF[mat]])
    if subsurf:
        s = o.modifiers.new('Smooth', 'SUBSURF'); s.levels = subsurf; s.render_levels = subsurf
    if thick:
        s = o.modifiers.new('Thick', 'SOLIDIFY'); s.thickness = thick; s.offset = -1
    if weigh:
        groups = {}
        for v in me.vertices:
            for bone, w in weigh(v.co).items():
                if bone not in groups: groups[bone] = o.vertex_groups.new(name=bone)
                groups[bone].add([v.index], w, 'REPLACE')
    PIECES.append((o, mat))
    return o


def ring(bm, c, ax, ay, rx, ry, n=16, turn=0.0):
    return [bm.verts.new(c + ax * (math.cos(turn + TAU * j / n) * rx) + ay * (math.sin(turn + TAU * j / n) * ry)) for j in range(n)]


def skin(bm, rings, cap0=False, cap1=False, closed=True):
    for a, b in zip(rings, rings[1:]):
        n = len(a)
        for j in range(n if closed else n - 1):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if cap0: bm.faces.new(rings[0][::-1])
    if cap1: bm.faces.new(rings[-1])


def add_tube(bm, path, radii, n=8, caps=(True, True), flat=1.0, side=None, tint=None):
    rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        ax = (side or t.cross(Y if abs(t.y) < 0.9 else X)).normalized(); ay = t.cross(ax).normalized()
        rings.append(ring(bm, p, ax, ay, radii[i] if hasattr(radii, '__len__') else radii, (radii[i] if hasattr(radii, '__len__') else radii) * flat, n))
    skin(bm, rings, *caps)
    if tint: paint(bm, [v for r in rings for v in r], tint)
    return rings


def add_ball(bm, c, r, sc=(1, 1, 1), basis=None, seg=(8, 5), tint=None):
    M = Matrix.Translation(c) @ (basis.to_4x4() if basis else Matrix.Identity(4)) @ Matrix.Diagonal((sc[0], sc[1], sc[2], 1))
    vs = bmesh.ops.create_uvsphere(bm, u_segments=seg[0], v_segments=seg[1], radius=r, matrix=M)['verts']
    if tint: paint(bm, vs, tint)
    return vs


def frame(n):
    n = n.normalized(); ax = n.cross(Z if abs(n.z) < 0.9 else X).normalized(); ay = n.cross(ax).normalized()
    return n, ax, ay


def tube(name, path, radii, mat, weigh, n=10, subsurf=1, caps=(True, True), flat=1.0, side=None, **kw):
    bm = nbm(); add_tube(bm, path, radii, n, caps, flat, side)
    return obj(name, bm, mat, weigh, subsurf=subsurf, **kw)


def spline(pts, n=6):
    """A path drawn smoothly through these places."""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1].copy())
    return out


def add_thorn(bm, p, d, L=0.022, r=0.006):
    d, ax, ay = frame(d)
    base = ring(bm, p, ax, ay, r, r, 5); tip = bm.verts.new(p + d * L)
    for j in range(5): bm.faces.new((base[j], base[(j + 1) % 5], tip))
    paint(bm, [tip], 'Thorn')


def add_leaf(bm, p, d, n, L):
    """A leaf of the briar: pointed, folded a little along its middle."""
    d = d.normalized(); n = n - d * n.dot(d)
    if n.length < 1e-4: n = frame(d)[1]
    n = n.normalized(); s = d.cross(n)
    v = [bm.verts.new(p), bm.verts.new(p + d * L * 0.42 + s * L * 0.27 + n * L * 0.06), bm.verts.new(p + d * L), bm.verts.new(p + d * L * 0.42 - s * L * 0.27 + n * L * 0.06), bm.verts.new(p + d * L * 0.5 - n * L * 0.03)]
    for a_, b_ in ((0, 1), (1, 2), (2, 3), (3, 0)): bm.faces.new((v[a_], v[b_], v[4]))
    paint(bm, v[:4], 'Leaf'); paint(bm, [v[4], v[0]], 'LeafDeep')


def add_briar(bm, path, r, every=0.034, n=6, turn=0.0, thorn=1.0, caps=(True, True), leaves=0):
    """A cane of briar along a path: black, a thorn every so far along it, each turned on from the last; and, if it has them, a pair of leaves every so many thorns."""
    rr = r if hasattr(r, '__len__') else [r] * len(path)
    add_tube(bm, path, rr, n, caps)
    acc, k = every * 0.5, 0
    for i, (a, b) in enumerate(zip(path, path[1:])):
        seg = b - a; L = seg.length
        if L < 1e-6: continue
        t, ax, ay = frame(seg)
        while acc < L:
            ang = turn + k * 2.4; d = ax * math.cos(ang) + ay * math.sin(ang); q = lerp(rr[i], rr[i + 1], acc / L); at = a + t * acc
            add_thorn(bm, at + d * q * 0.6, d + t * 0.4, (0.012 + q * 1.3) * thorn, q * 0.6)
            if leaves and k % leaves == leaves - 1:
                for sg in (1, -1): add_leaf(bm, at - d * q * 0.5, (t * 0.5 - d + t.cross(d) * 0.8 * sg), t.cross(d) * sg + t, 0.032 + q * 1.6)
            acc += every; k += 1
        acc -= L


def add_rose(bm, c, n, r):
    """A rose, open: its heart shut and dark; three petals close about it, five round those, seven more laid back; five green points under it."""
    n, ax, ay = frame(n)
    add_ball(bm, c + n * r * 0.36, r * 0.27, (1, 1, 1.15), Matrix((ax, ay, n)).transposed(), (7, 5), 'RoseDeep')
    for ri, (k, out, lift, tilt, size) in enumerate(((3, 0.2, 0.3, -0.5, 0.34), (5, 0.45, 0.2, 0.12, 0.42), (7, 0.8, 0.03, 0.55, 0.48))):
        for j in range(k):
            a = TAU * (j + 0.37 * ri) / k + 0.3; d = ax * math.cos(a) + ay * math.sin(a)
            pn, px, py = frame(n * (1 - abs(tilt)) + d * tilt)
            vs = add_ball(bm, c + d * r * out + n * r * lift, r * size, (1, 1, 0.26), Matrix((px, py, pn)).transposed(), (7, 5))
            if (j + ri) % 3 == 0: paint(bm, vs, 'RoseDeep')
    for j in range(5):
        a = TAU * j / 5; d = ax * math.cos(a) + ay * math.sin(a); add_leaf(bm, c - n * r * 0.06, d - n * 0.2, n, r * 1.2)


def add_bud(bm, c, n, r):
    n, ax, ay = frame(n)
    add_ball(bm, c + n * r, r, (0.8, 0.8, 1.5), Matrix((ax, ay, n)).transposed(), (6, 5))
    for j in range(4):
        a = TAU * j / 4; d = ax * math.cos(a) + ay * math.sin(a); add_leaf(bm, c + d * r * 0.5, n + d * 0.25, d, r * 2.0)


def add_rope(bm, path, r, twist=1.25, caps=(True, True)):
    """A rope: two strands laid round one another."""
    for ph in (0.0, math.pi):
        pts = []
        for i, p in enumerate(path):
            t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
            if t.length < 1e-6: continue
            _, ax, ay = frame(t); a = ph + i * twist
            pts.append(p + (ax * math.cos(a) + ay * math.sin(a)) * r * 0.5)
        add_tube(bm, pts, r * 0.64, 5, caps)


def stitches(bm, pts, tint='Thread', r=0.0024, lift=None):
    """Sewn along a line: a stitch, a gap, a stitch."""
    for i in range(0, len(pts) - 1, 2):
        a, b = pts[i], pts[i + 1]
        if lift: a = a + lift(a); b = b + lift(b)
        add_tube(bm, [a, b], r, 4, tint=tint)


# (how the skirt of his habit hangs: in folds, deeper the lower)
def fold(a, z):
    if z >= 1.0: return 0.012 * math.exp(-((z - 1.13) / 0.05) ** 2)
    k = smooth(1.0 - z, 0.0, 0.55)
    return 0.026 * k * (0.7 * math.sin(a * 9 + 0.7 * math.sin(a * 3)) + 0.3 * math.sin(a * 23 + 1.0)) + 0.004
def habit_pt(a, z, k=1.0):
    return habit_at(a, z, k) + Vector((math.sin(a), -math.cos(a), 0)) * fold(a, z)


def build():
    g = lambda x, c, w: math.exp(-((x - c) / w) ** 2)
    radial = lambda p: Vector((p.x, p.y, 0)).normalized()
    # ---- his trunk, under the cloth ----
    bm = nbm(); N = 24; rings = [ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N, -math.pi / 2) for z, rx, ry, fwd in TORSO]
    skin(bm, rings, cap0=True, cap1=True); obj('SM_Penitent_Trunk', bm, 'HabitDeep', w_trunk, subsurf=1)

    # ---- his habit: over his trunk, bloused over the rope, and down about his legs in folds to his shins; darker, torn and frayed at its hem ----
    bm = nbm(); rows = []; NH = 72; zs = (1.6, 1.565, 1.5, 1.42, 1.32, 1.22, 1.15, 1.1, 1.06, 1.0, 0.92, 0.82, 0.72, 0.62, 0.53, 0.45, 0.39, 0.34, 0.3)
    torn = {k: 0.05 + 0.1 * random.random() for k in random.sample(range(NH), 13)}
    for i, z in enumerate(zs):
        row = []
        for k in range(NH):
            a = TAU * k / NH; zz = z; last = len(zs) - 1 - i
            if last == 0: zz += 0.05 * random.random() - 0.02 + torn.get(k, 0) + 0.6 * torn.get((k + 1) % NH, 0) * 0.5
            if last == 1: zz += 0.02 * random.random() + 0.5 * torn.get(k, 0)
            if last == 2: zz += 0.2 * torn.get(k, 0)
            v = bm.verts.new(habit_pt(a, zz)); row.append(v)
            if last <= 1 or (last == 2 and k % 3 == 0) or (last == 3 and k % 4 == 1): paint(bm, [v], 'HabitDeep')
            elif last <= 5 and (k * 7 + i * 3) % 11 == 0: paint(bm, [v], 'HabitDeep')
            elif i < 8 and (k * 5 + i * 7) % 13 == 0: paint(bm, [v], 'HabitPale')
        rows.append(row)
    skin(bm, rows)
    obj('SM_Penitent_Habit', bm, 'Habit', w_habit, subsurf=1, thick=0.01)
    # (what is sewn on it: its side seams; three patches, each of another cloth; and threads hanging from its hem)
    bm = nbm()
    for a0 in (math.pi / 2, -math.pi / 2):
        stitches(bm, [habit_pt(a0 + 0.01 * math.sin(j), 1.0 - j * 0.016, 1.012) for j in range(40)])
    for a0, z0, da, dz, tint in ((0.95, 0.83, 0.2, 0.15, 'HabitPale'), (-2.2, 0.66, 0.24, 0.13, 'Linen'), (2.55, 1.32, 0.3, 0.12, 'HabitPale'), (-0.9, 0.56, 0.16, 0.12, 'HabitDeep')):
        grid = [[bm.verts.new(habit_pt(a0 + da * (u / 4 - 0.5), z0 + dz * (v / 4 - 0.5), 1.02) + Vector((0, 0, 0.006 * math.sin(u * 2 + v)))) for u in range(5)] for v in range(5)]
        skin(bm, grid, closed=False); paint(bm, [v for r_ in grid for v in r_], tint if tint != 'Linen' else 'LinenDeep')
        edge = [(u / 12, 0) for u in range(13)] + [(1, v / 8) for v in range(9)] + [(1 - u / 12, 1) for u in range(13)] + [(0, 1 - v / 8) for v in range(9)]
        stitches(bm, [habit_pt(a0 + da * (u - 0.5) * 0.93, z0 + dz * (v - 0.5) * 0.9, 1.03) for u, v in edge], r=0.0026)
    for k in range(26):
        a = TAU * random.random(); z = 0.32 + 0.05 * random.random(); L = 0.04 + 0.09 * random.random()
        add_tube(bm, [habit_pt(a, z), habit_pt(a + 0.02, z - L * 0.6) + Vector((0, 0, 0)), habit_pt(a + 0.035, z - L)], [0.003, 0.002, 0.0008], 4, tint='HabitDeep' if k % 2 else 'HabitPale')
    obj('SM_Penitent_HabitWork', bm, 'Thread', w_habit)

    # ---- his scapular: a length of darker cloth over his habit, before him to his knees and behind him; sewn along its edges; its ends torn; a ring of thorns worked on its breast, worn nearly away ----
    for name, a0, low in (('Front', 0.0, 0.47), ('Back', math.pi, 0.6)):
        bm = nbm(); rows = []; zs = [1.585, 1.52, 1.42, 1.3, 1.2, 1.13, 1.08, 1.02, 0.94, 0.84, 0.74, 0.64, low + 0.07, low]
        for i, z in enumerate(zs):
            row = []
            for k in range(11):
                u = k / 5 - 1; a = a0 + u * (0.6 if z >= 1.05 else 0.5)
                zz = z + ((0.07 * random.random() + (0.06 if k in (3, 7) else 0)) if i == len(zs) - 1 else 0)
                v = bm.verts.new(habit_pt(a, zz, 1.05 if z >= 1.05 else 1.05)); row.append(v)
                if k in (0, 10) or i >= len(zs) - 2: paint(bm, [v], 'Dark')
            rows.append(row)
        skin(bm, rows, closed=False)
        obj(f'SM_Penitent_Scapular{name}', bm, 'HabitDeep', w_habit, subsurf=1, thick=0.008)
        bm = nbm()
        for sg in (1, -1):
            stitches(bm, [habit_pt(a0 + sg * (0.52 if z >= 1.05 else 0.43), z, 1.075) for z in (1.55 - j * 0.02 for j in range(int((1.55 - low - 0.1) / 0.02)))], r=0.0026)
        if name == 'Front':
            # (the ring of thorns: stitches round, and a thorn of thread outward at every third)
            c0 = 1.3
            for j in range(26):
                t0 = TAU * j / 26; t1 = TAU * (j + 0.6) / 26
                if j in (4, 5, 13, 19): continue                                                   # (worn away, here and there)
                pa = habit_pt(0.2 * math.cos(t0) * 0.72, c0 + 0.046 * math.sin(t0), 1.075); pb = habit_pt(0.2 * math.cos(t1) * 0.72, c0 + 0.046 * math.sin(t1), 1.075)
                add_tube(bm, [pa, pb], 0.0028, 4)
                if j % 3 == 0: add_tube(bm, [pa, habit_pt(0.2 * math.cos(t0) * 1.0, c0 + 0.064 * math.sin(t0), 1.075)], [0.0026, 0.0008], 4)
        obj(f'SM_Penitent_ScapularWork{name}', bm, 'Thread', w_habit)

    # ---- the rope about his middle: twice round, knotted at his right; its two ends hanging, one knotted three times, both frayed ----
    bm = nbm()
    for z, k in ((1.088, 1.125), (1.06, 1.13)):
        add_rope(bm, [habit_at(TAU * j / 48, z, k) + Vector((0, 0, 0.006 * math.sin(j * 0.6))) for j in range(49)], 0.0125, 1.1, (False, False))
    add_ball(bm, KNOT, 0.028, (1, 0.8, 1.1), None, (8, 5)); add_ball(bm, KNOT + Vector((0.012, -0.012, -0.02)), 0.02, (1, 1, 1), None, (7, 5))
    add_rope(bm, [KNOT + Vector((0.03 * math.cos(t), -0.012 + 0.012 * math.sin(t * 2), 0.03 * math.sin(t))) for t in (TAU * j / 10 for j in range(11))], 0.009, 1.2, (False, False))
    obj('SM_Penitent_Rope', bm, 'Rope', one('Hips'))
    for i in (2, 3):
        bm = nbm(); pts = spline(ROPE[i], 7); add_rope(bm, pts, 0.0115, 1.2)
        if i == 2:
            for f in (0.42, 0.66, 0.9): add_ball(bm, pts[int(f * (len(pts) - 1))], 0.02, (1, 1, 1.15), None, (8, 5))
        else: add_ball(bm, pts[-1], 0.017, (1, 1, 1.6), None, (7, 5))
        for q in range(7): add_tube(bm, [pts[-1], pts[-1] + Vector((0.014 * math.cos(q * 0.9), 0.014 * math.sin(q * 0.9), -0.03 - 0.03 * random.random()))], [0.0035, 0.0008], 4)
        obj(f'SM_Penitent_RopeEnd{i}', bm, 'Rope', w_hair(i))
    # ---- what hangs at it: a wooden bowl, empty, at his left; a string of wooden beads before that; a small pouch behind his right hip ----
    bm = nbm(); bc = habit_at(rad(100), 0.93, 1.2)
    vs = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=0.062, matrix=Matrix.Translation(bc) @ Matrix.Rotation(rad(90), 4, 'Y') @ Matrix.Diagonal((1, 1, 0.62, 1)))['verts']
    bmesh.ops.delete(bm, geom=[v for v in vs if v.co.x > bc.x + 0.012], context='VERTS')
    for v in bm.verts:
        if v.co.x > bc.x - 0.002: paint(bm, [v], 'WoodDeep')
    add_tube(bm, [habit_at(rad(100), 1.07, 1.14), bc + Vector((0.004, 0, 0.058))], 0.003, 4, tint='Leather')
    beads = [habit_at(rad(40), 1.06, 1.14).lerp(habit_at(rad(74), 1.06, 1.14), u) + Vector((0, -0.012 * math.sin(math.pi * u), -0.3 * math.sin(math.pi * u) ** 0.8)) for u in (j / 30 for j in range(31))]
    for j, p in enumerate(beads):
        p = habit_pt(math.atan2(p.x, -p.y), p.z, 1.1) if p.z < 1.0 else p
        add_ball(bm, p, 0.0125 if j % 6 == 3 else 0.0082, (1, 1, 1), None, (6, 4), 'WoodDeep' if j % 6 == 3 else None); beads[j] = p
    add_tube(bm, [beads[15], beads[15] - Z * 0.035], 0.003, 4, tint='Leather'); add_ball(bm, beads[15] - Z * 0.05, 0.017, (1, 0.5, 1.2), None, (7, 5), 'WoodDeep')
    obj('SM_Penitent_BeltWood', bm, 'Wood', one('Hips'))
    bm = nbm(); pc = habit_at(rad(-125), 0.97, 1.16)
    add_ball(bm, pc, 0.052, (0.9, 0.62, 1.05), Matrix.Rotation(rad(35), 3, 'Z'), (10, 7)); add_ball(bm, pc + Vector((-0.01, 0.012, 0.03)), 0.045, (0.95, 0.6, 0.5), Matrix.Rotation(rad(35), 3, 'Z'), (10, 6), 'WoodDeep')
    add_tube(bm, [pc + Z * 0.05, habit_at(rad(-125), 1.07, 1.14)], 0.006, 5, flat=0.4); add_ball(bm, pc + Vector((-0.03, 0.035, 0.012)), 0.008, (1, 1, 1), None, (6, 4), 'Wood')
    obj('SM_Penitent_Pouch', bm, 'Leather', one('Hips'))

    # ---- his cowl: thrown back; a cape of it on his shoulders, open before him, its edge ragged and sewn; its hood lying open behind his neck, its point down his back ----
    bm = nbm(); N = 44; rings = []
    for ri, (z, rx, ry, drop) in enumerate(((1.68, 0.072, 0.076, 0.0), (1.655, 0.1, 0.098, 0.015), (1.62, 0.142, 0.12, 0.035), (1.585, 0.19, 0.14, 0.065), (1.552, 0.224, 0.152, 0.09), (1.525, 0.238, 0.158, 0.112), (1.5, 0.244, 0.162, 0.13))):
        rings.append([bm.verts.new(Vector((math.sin(a) * rx * (1 + 0.02 * math.sin(j * 1.3) * ri / 6), 0.012 - math.cos(a) * ry * (1.0 if math.cos(a) > 0 else 1.12), z - drop * max(0.0, math.cos(a)) ** 2 + 0.01 * math.sin(j * 1.9) * ri / 6 + (0.03 * random.random() - 0.01 if ri == 6 else 0)))) for j, a in ((j, TAU * j / N) for j in range(N))])
    skin(bm, rings); paint(bm, rings[-1] + rings[0], 'Dark'); paint(bm, [v for j, v in enumerate(rings[-2]) if j % 3 == 0], 'Dark')
    obj('SM_Penitent_Collar', bm, 'HabitDeep', w_collar, subsurf=1, thick=0.012)
    bm = nbm()
    stitches(bm, [Vector((math.sin(a) * 0.236, 0.012 - math.cos(a) * 0.157 * (1.0 if math.cos(a) > 0 else 1.12), 1.536 - 0.105 * max(0.0, math.cos(a)) ** 2)) for a in (TAU * j / 90 for j in range(90))], r=0.0026)
    # (a cord about his neck, and what hangs on it: a little ring of thorn, cut from wood)
    tok = Vector((0, -0.178, 1.455))
    for sx in (1, -1): add_tube(bm, spline([Vector((sx * 0.062, 0.03, 1.668)), Vector((sx * 0.07, -0.06, 1.63)), Vector((sx * 0.045, -0.145, 1.55)), tok + Vector((sx * 0.006, 0.004, 0.028))], 5), 0.0026, 4, tint='Leather')
    obj('SM_Penitent_CollarWork', bm, 'Thread', w_collar)
    bm = nbm(); loop = [tok + Vector((0.024 * math.cos(t), -0.002, 0.024 * math.sin(t))) for t in (TAU * j / 16 for j in range(17))]
    add_briar(bm, loop, 0.0048, every=0.019, n=5, thorn=0.5, caps=(False, False)); paint(bm, list(bm.verts), 'Wood')
    obj('SM_Penitent_Token', bm, 'Wood', w_collar)
    bm = nbm(); hc = Vector((0, 0.132, 1.632)); hn, hx, hy = frame(Vector((0, 0.62, 0.78)))
    add_ball(bm, Vector((0, 0.116, 1.6)), 0.1, (1.2, 0.7, 0.72), None, (14, 9))
    rim = [hc + hx * math.cos(t) * 0.094 + hy * math.sin(t) * 0.07 + hn * 0.012 * math.sin(t * 3) for t in (TAU * j / 28 for j in range(29))]
    add_tube(bm, rim, [0.02 + 0.004 * math.sin(j * 1.7) for j in range(29)], 7, (False, False))
    disc = [bm.verts.new(hc + hx * math.cos(t) * 0.08 + hy * math.sin(t) * 0.058 - hn * 0.012) for t in (TAU * j / 20 for j in range(20))]; cv = bm.verts.new(hc - hn * 0.04)
    for j in range(20): bm.faces.new((disc[j], disc[(j + 1) % 20], cv))
    paint(bm, disc + [cv], 'Dark')
    obj('SM_Penitent_Hood', bm, 'HabitDeep', one('Chest'), subsurf=1)
    bm = nbm(); pts = spline(COWL, 4)
    add_tube(bm, pts, [lerp(0.088, 0.01, (k / (len(pts) - 1)) ** 0.8) for k in range(len(pts))], 10, flat=0.42, side=X)
    obj('SM_Penitent_CowlPoint', bm, 'HabitDeep', w_cowl, subsurf=1)
    # ---- his neck: thin, its cords standing in it ----
    bm = nbm(); add_tube(bm, [Vector((0, 0, 1.56)), Vector((0, -0.004, 1.64)), Vector((0, -0.01, 1.735))], [0.052, 0.042, 0.045], 14, (False, False))
    add_ball(bm, Vector((0, -0.042, 1.672)), 0.011, (1, 0.8, 1.3), None, (7, 5))
    for sx in (1, -1): add_tube(bm, [Vector((sx * 0.038, 0.0, 1.725)), Vector((sx * 0.026, -0.026, 1.665)), Vector((sx * 0.012, -0.04, 1.615))], [0.008, 0.01, 0.008], 6, tint='SkinDeep' if sx < 0 else None)
    obj('SM_Penitent_Neck', bm, 'Skin', w_head, subsurf=1)

    # ---- his head. Made as one skin, its rows close together where his face is: a long face, its brow, the bridge and the end of his nose and its wings, the fall of
    # his cheeks under their bones, his mouth shut and thin, his chin; his lips and the dark between them painted on it ----
    def shaped(q0, paintout=None):
        q = Vector((q0.x * 0.85, q0.y * 1.03, q0.z * 1.17)); dz = q.z; ax_ = abs(q.x)
        if dz < 0: q.x *= 1 - 0.24 * smooth(-dz, 0.03, 0.115); q.y *= 1 - 0.07 * smooth(-dz, 0.07, 0.12)
        if dz < -0.04 and q.y < 0.03: q.x *= 1 + 0.035 * g(dz, -0.07, 0.022) * smooth(ax_, 0.03, 0.07)          # (the corner of his jaw)
        if q.y < 0:
            f = smooth(-q.y, 0.0, 0.045)
            q.y += 0.006 * g(ax_, 0.04, 0.02) * g(dz, 0.008, 0.013) * f                                         # the hollows his eyes lie in
            q.y -= 0.0045 * g(dz, 0.035, 0.012) * (0.5 + 0.5 * g(ax_, 0.04, 0.04)) * f                          # his brow
            ridge = smooth(0.034 - dz, 0.0, 0.062); on = smooth(dz, -0.041, -0.031) * (1 - smooth(dz, 0.03, 0.046))
            q.y -= (0.006 + 0.024 * ridge) * g(ax_, 0, 0.0085 + 0.0045 * ridge) * on * f                         # his nose, from between his brows to its end
            q.y -= 0.0055 * g(ax_, 0, 0.011) * g(dz, -0.027, 0.008) * f                                         # its end
            q.y -= 0.006 * g(ax_, 0.0135, 0.006) * g(dz, -0.0305, 0.0065) * f                                   # its wings
            q.y += 0.003 * g(ax_, 0.0075, 0.0035) * g(dz, -0.0375, 0.003) * f                                   # his nostrils
            q.y -= 0.0058 * g(ax_, 0.055, 0.02) * g(dz, -0.02, 0.016) * f                                       # his cheekbones
            q.y += 0.0105 * g(ax_, 0.043, 0.017) * g(dz, -0.056, 0.022) * f                                      # under them, hollow
            q.y -= 0.0075 * g(ax_, 0, 0.034) * g(dz, -0.06, 0.024) * f; q.y -= 0.007 * smooth(-dz, 0.03, 0.085) * g(ax_, 0, 0.05) * f                                          # about his mouth
            up = g(ax_, 0, 0.02) * g(dz, -0.0545, 0.0048); low = g(ax_, 0, 0.0165) * g(dz, -0.0655, 0.0055); cut = g(dz, -0.0598, 0.0019) * (1 - smooth(ax_, 0.02, 0.027))
            q.y -= (0.0026 * up + 0.0032 * low) * f; q.y += 0.0032 * cut * f                                     # his lips, and the line between them
            q.y += 0.0026 * g(ax_, 0, 0.02) * g(dz, -0.0775, 0.0065) * f                                        # under his lower lip
            q.y += 0.0016 * g(ax_, 0, 0.0045) * g(dz, -0.046, 0.006) * f                                        # the groove under his nose
            q.y -= 0.0075 * g(ax_, 0, 0.022) * g(dz, -0.098, 0.014) * f                                         # his chin, forward and square
            q.y -= 0.004 * g(ax_, 0.02, 0.012) * g(dz, -0.102, 0.01) * f
            if paintout is not None:
                dark = max(cut * 1.2, g(ax_, 0.0075, 0.0033) * g(dz, -0.0378, 0.0026) * 1.3); lipk = min(1.0, max(up, low) * 1.25) * (1 - smooth(ax_, 0.019, 0.026)); shade = 0.55 * g(ax_, 0.043, 0.02) * g(dz, -0.056, 0.024)
                paintout.append(('Dark', min(1.0, dark)) if dark > 0.35 else ('Lip', lipk * 0.8) if lipk > 0.08 else ('SkinDeep', shade) if shade > 0.05 else None)
        elif paintout is not None: paintout.append(None)
        # (his jaw, seen from his side: a line from his chin back and up to its corner under his ear; under that line he is drawn in and up to his neck)
        if dz < -0.058:
            yj = lerp(-0.082, 0.014, smooth(dz, -0.114, -0.06) ** 0.8); k = smooth(q.y - yj, -0.012, 0.034); edge = g(q.y - yj, -0.006, 0.012)
            q.x *= 1 + 0.045 * edge * smooth(ax_, 0.02, 0.05)                                                    # (the bone of it stands a little)
            back = 1 - 0.4 * smooth(q.y, 0.035, 0.09)                                                            # (behind it, the back of his head comes lower)
            q.z += k * (-0.058 - dz) * 0.7 * back; q.x *= 1 - 0.4 * k * back; q.y = lerp(q.y, lerp(q.y, 0.0, 0.3), k * back)
        return q
    sphere_at = lambda t, dz: Vector((math.sin(t) * 0.1 * math.sqrt(max(1e-4, 1 - (dz / 0.117) ** 2)), -math.cos(t) * 0.1 * math.sqrt(max(1e-4, 1 - (dz / 0.117) ** 2)), dz / 1.17))
    dzs = [0.114, 0.106, 0.094, 0.08, 0.066, 0.054] + [0.045 - 0.003 * j for j in range(54)] + [-0.1155]
    NF = 100; ts = [TAU * u - 0.5 * math.sin(TAU * u) for u in (j / NF for j in range(NF))]
    bm = nbm(); rows = []
    for dz in dzs:
        row = []
        for t in ts:
            tag = []; v = bm.verts.new(shaped(sphere_at(t, dz), tag) + HEADC); row.append(v)
            if tag and tag[0]: v[bm.verts.layers.int['mixc']] = PAL.index(tag[0][0]); v[bm.verts.layers.float['mixk']] = tag[0][1]
        rows.append(row)
    skin(bm, rows); top = bm.verts.new(HEADC + Vector((0, 0, 0.117 * 1.0))); bot = bm.verts.new(HEADC - Vector((0, -0.006, 0.075)))
    for j in range(NF): bm.faces.new((rows[0][(j + 1) % NF], rows[0][j], top)); bm.faces.new((rows[-1][j], rows[-1][(j + 1) % NF], bot))
    obj('SM_Penitent_Face', bm, 'Skin', one('Head'))
    # (his ears)
    bm = nbm()
    for sx in (1, -1):
        add_ball(bm, Vector((sx * 0.086, 0.006, 1.79)), 0.025, (0.24, 0.55, 1.0), Matrix.Rotation(rad(-18 * sx), 3, 'Z'), (10, 7))
        add_ball(bm, Vector((sx * 0.0905, 0.002, 1.79)), 0.012, (0.24, 0.6, 1.2), Matrix.Rotation(rad(-18 * sx), 3, 'Z'), (8, 5), 'SkinDeep')
    obj('SM_Penitent_Ears', bm, 'Skin', one('Head'), subsurf=1)

    # ---- the linen over his eyes: wound four times round his head, none quite over the last, one of them aslant; stained dark where his eyes are; knotted behind; its two ends loose and frayed ----
    head_at = lambda t, dz, out=0.005: shaped(sphere_at(t, dz)) + Vector((math.sin(t), -math.cos(t), 0)) * out + HEADC
    bm = nbm()
    for k, (dz, tilt, ph, w, out) in enumerate(((0.031, 0.005, 0.4, 0.0125, 0.0035), (0.0135, 0.007, 2.3, 0.0135, 0.0052), (-0.003, 0.006, 4.0, 0.0125, 0.0042), (0.014, 0.02, 1.25, 0.0105, 0.0066))):
        tsb = [TAU * j / 48 for j in range(49)]
        rr = add_tube(bm, [head_at(t, dz + tilt * math.sin(t + ph), out) for t in tsb], w, 8, (False, False), flat=0.17, side=Z)
        for i, r_ in enumerate(rr):
            eye = min(abs(((tsb[i] + math.pi) % TAU) - math.pi - 0.4), abs(((tsb[i] + math.pi) % TAU) - math.pi + 0.4))
            if eye < 0.2 and k in (1, 2):
                for v in r_: v[bm.verts.layers.int['mixc']] = PAL.index('Stain'); v[bm.verts.layers.float['mixk']] = 0.55 * (1 - eye / 0.2) ** 0.7
            elif (i * 7 + k * 3) % 5 < 2:
                for v in r_: v[bm.verts.layers.int['mixc']] = PAL.index('LinenDeep'); v[bm.verts.layers.float['mixk']] = 0.12 + 0.14 * ((i * 3 + k) % 2)
    for sx in (1, -1):                                                                              # (and what has run down from under it)
        add_tube(bm, [head_at(sx * 0.4, -0.012, 0.004), head_at(sx * 0.42, -0.03, 0.0012), head_at(sx * 0.43, -0.05 - 0.012 * (sx > 0), 0.0006)], [0.002, 0.0013, 0.0004], 5, tint='Stain')
    # (what the thorns have done to his face: a few thin marks, healed dark)
    for (t0, z0), (t1, z1) in (((0.62, -0.03), (0.42, -0.062)), ((0.7, -0.05), (0.55, -0.075)), ((-0.5, -0.07), (-0.3, -0.088)), ((-0.25, -0.094), (-0.05, -0.104))):
        add_tube(bm, [head_at(lerp(t0, t1, u), lerp(z0, z1, u), 0.0004) for u in (0, 0.33, 0.66, 1)], [0.0004, 0.0011, 0.001, 0.0004], 4, tint='Stain')
    add_ball(bm, Vector((0, 0.107, 1.812)), 0.02, (1.2, 0.6, 1), None, (8, 5), 'LinenDeep'); add_ball(bm, Vector((0.012, 0.11, 1.8)), 0.014, (1, 0.7, 1), None, (7, 5))
    obj('SM_Penitent_Blindfold', bm, 'Linen', one('Head'))
    for i, S in ((0, 'L'), (1, 'R')):
        bm = nbm(); pts = spline(BAND[S], 5)
        rr = add_tube(bm, pts, [0.013] * (len(pts) - 1) + [0.01], 6, flat=0.18, side=X)
        paint(bm, rr[-1] + rr[-2], 'LinenDeep')
        for q in range(5): add_tube(bm, [pts[-1] + X * 0.004 * (q - 2), pts[-1] + Vector((0.005 * (q - 2), 0.004, -0.025 - 0.02 * random.random()))], [0.0018, 0.0005], 4, tint='LinenDeep')
        obj(f'SM_Penitent_BandEnd{S}', bm, 'Linen', w_hair(i))

    # ---- his hair: dark, long uncut, grey in it; from its crown down in locks laid one over another: short over his brow, a few fallen across the linen; to his jaw
    # at his sides; to his shoulders behind ----
    def scalp(t, el, lay):
        k = 1.05 + 0.02 * lay; c = math.cos(max(el, 0.0))
        return HEADC + Vector((math.sin(t) * 0.093 * c * k, -math.cos(t) * 0.106 * c * k + 0.004, 0.119 * (math.sin(el) * k if el >= 0 else el * 0.92)))
    bm = nbm(); vs = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=0.1)['verts']
    bmesh.ops.delete(bm, geom=[v for v in vs if v.co.z < 0.03 - 0.075 * smooth(v.co.y, -0.03, 0.07)], context='VERTS')
    for v in bm.verts: q = shaped(v.co); v.co = Vector((q.x * 1.02, q.y * 1.015, q.z * 1.012)) + HEADC
    obj('SM_Penitent_Scalp', bm, 'Hair', one('Head'), subsurf=1)
    bm = nbm(); NL = 230
    for k in range(NL):
        t = TAU * ((k * 0.618034) % 1.0) + 0.05 * random.random(); fr = math.cos(t); lay = k % 4
        if fr > 0.5: el1 = 0.36 + 0.14 * random.random() if k % 6 else -0.02 - 0.2 * random.random()
        elif fr > -0.25: el1 = -0.35 - 0.5 * random.random() - 0.3 * max(0.0, -fr)
        else: el1 = -0.95 - 0.55 * random.random()
        e0 = 1.52 - 0.3 * random.random() - 0.05 * lay; wv = 0.5 + random.random(); w = 0.015 * (0.8 + 0.5 * random.random()) * (0.55 if k % 9 == 0 else 1.0); n_ = 9; path = []; sides = []
        part = 0.22 * (1 if math.sin(t) > 0 else -1) * max(0.0, fr)                                             # (parted over his brow, a little to one side)
        for j in range(n_):
            u = j / (n_ - 1); el = lerp(e0, el1, u ** 0.92); tj = t + part * u + 0.1 * math.sin(j * 1.2 + k) * u * wv
            p = scalp(tj, el, lay + 0.6 * math.sin(k * 1.7))
            if u > 0.8 and fr <= 0.5: p += Vector((math.sin(tj), -math.cos(tj), 0)) * 0.014 * (u - 0.8) / 0.2 * (0.4 + random.random())      # (their ends stand off him)
            path.append(p)
        rr = add_tube(bm, path, [w * (0.45 + 0.75 * math.sin(math.pi * min(1.0, u * 1.25 + 0.12)) ** 0.6) * (1 - smooth(u, 0.72, 1.0) * 0.94) for u in (j / (n_ - 1) for j in range(n_))], 6, flat=0.5, side=Vector((math.cos(t), math.sin(t), 0)))
        if k % 9 == 0: paint(bm, [v for r_ in rr for v in r_], 'HairGrey')
        elif k % 4 == 0: paint(bm, [v for r_ in rr for v in r_], 'HairPale')
    obj('SM_Penitent_Locks', bm, 'Hair', one('Head'))

    # ---- his arms. His left: a long sleeve, wide and ragged at its end, a patch sewn at its elbow, a lean forearm out of it, his hand wound in linen. His right: no
    # sleeve, only what is left of it at the shoulder; bound in briar from wrist to shoulder, thorns standing from his knuckles ----
    ARMR = [0.05, 0.053, 0.05, 0.041, 0.04, 0.039, 0.031, 0.027]; ARMS = [-0.02, 0.06, 0.17, 0.28, 0.34, 0.42, 0.52, 0.6]
    rad_at = lambda s: float(np.interp(s, ARMS, ARMR))
    for S, sx in (('L', 1), ('R', -1)):
        a, d = ARM[S]; W = w_arm(S)
        ax = d.cross(Y).normalized()
        if ax.x * sx < 0: ax = -ax
        P = lambda s, o=0.0, y=0.0: a + d * s + ax * o + Y * y
        bm = nbm(); add_tube(bm, [P(s) for s in ARMS], ARMR, 12)
        add_ball(bm, P(0.3, 0.0, 0.028), 0.03, (0.9, 0.9, 1.1), None, (8, 5))                                    # (his elbow)
        add_ball(bm, P(0.59, 0.02, 0.0), 0.012, (1, 1, 1), None, (6, 4))                                         # (the bone at his wrist)
        for y_, tn in ((0.012, 'SkinDeep'), (-0.012, None)): add_tube(bm, [P(0.36, 0.036, y_), P(0.48, 0.03, y_ * 0.7), P(0.58, 0.022, y_ * 0.4)], [0.004, 0.006, 0.003], 5, tint=tn)   # (the cords of his forearm)
        obj(f'SM_Penitent_Arm{S}', bm, 'Skin', W, subsurf=1)
        bm = nbm(); add_ball(bm, P(0.0), 0.064, (1, 1, 1), None, (10, 6)); obj(f'SM_Penitent_Shoulder{S}', bm, 'Habit', W, subsurf=1)
        bm = nbm(); wk = nbm(); rows = []; NS = 22; ss = [-0.035, 0.03, 0.1, 0.17, 0.24, 0.3, 0.345, 0.375] if S == 'L' else [-0.035, 0.015, 0.05, 0.08, 0.1]
        sleeve_r = lambda s: lerp(0.07, 0.1, smooth(s, 0, 0.37)) if S == 'L' else 0.071
        sleeve_at = lambda s, t, k=1.0: P(s, math.cos(t) * sleeve_r(s) * k * (1 + 0.05 * math.sin(t * 5 + s * 30) * smooth(s, 0.05, 0.3)), math.sin(t) * sleeve_r(s) * 0.94 * k) - Z * ((0.035 * smooth(s, 0.1, 0.37) * (0.6 + 0.4 * math.cos(t))) if S == 'L' else 0)
        for i, s in enumerate(ss):
            row = []
            for k in range(NS):
                t = TAU * k / NS; s2 = s + ((0.06 * random.random() - 0.015 + (0.06 if k % 5 == 2 else 0)) if i == len(ss) - 1 else 0.012 * math.sin(k * 2.1) if i == len(ss) - 2 else 0)
                v = bm.verts.new(sleeve_at(s2, t)); row.append(v)
                if i >= len(ss) - 1 or (i == len(ss) - 2 and k % 2): paint(bm, [v], 'HabitDeep')
            rows.append(row)
        skin(bm, rows); obj(f'SM_Penitent_Sleeve{S}', bm, 'Habit', W, subsurf=1, thick=0.008)
        for k in range(9 if S == 'L' else 14):                                                                  # (threads from its torn end)
            t = TAU * random.random(); s = ss[-1] + 0.02; L = 0.03 + 0.07 * random.random()
            add_tube(wk, [sleeve_at(s, t), sleeve_at(s + L * 0.5, t + 0.1) - Z * L * 0.3, sleeve_at(s + L * 0.7, t + 0.15) - Z * L], [0.003, 0.002, 0.0007], 4, tint='HabitDeep' if k % 2 else 'Habit')
        if S == 'L':
            grid = [[wk.verts.new(sleeve_at(0.2 + 0.11 * v / 4, 1.2 + 1.2 * u / 4, 1.05)) for u in range(5)] for v in range(5)]; skin(wk, grid, closed=False); paint(wk, [v for r_ in grid for v in r_], 'HabitPale')
            edge = [(u / 8, 0) for u in range(9)] + [(1, v / 6) for v in range(7)] + [(1 - u / 8, 1) for u in range(9)] + [(0, 1 - v / 6) for v in range(7)]
            stitches(wk, [sleeve_at(0.2 + 0.11 * (0.04 + 0.92 * v), 1.2 + 1.2 * (0.04 + 0.92 * u), 1.075) for u, v in edge])
            stitches(wk, [sleeve_at(-0.02 + 0.39 * j / 30, -1.5, 1.03) for j in range(30)])
        obj(f'SM_Penitent_SleeveWork{S}', wk, 'Thread', W)
        # (his hand: long, the bones of it showing, its fingers dark at their ends)
        bm = nbm()
        add_tube(bm, [P(0.59), P(0.625), P(0.68), P(0.705)], [0.027, 0.04, 0.04, 0.032], 10, flat=0.42, side=Y)
        for j, (y, L) in enumerate(((-0.027, 0.082), (-0.0095, 0.094), (0.008, 0.088), (0.024, 0.07))):
            rr = add_tube(bm, [P(0.7, 0, y), P(0.7 + L * 0.42, -0.004, y), P(0.7 + L * 0.46, -0.005, y), P(0.7 + L * 0.74, -0.015, y), P(0.7 + L * 0.78, -0.017, y), P(0.7 + L, -0.031, y)], [0.0088, 0.0078, 0.0086, 0.007, 0.0076, 0.0034], 6)
            paint(bm, rr[5] + rr[4], 'Nail'); add_ball(bm, P(0.702, 0.012, y), 0.0098, (1, 1, 1), None, (6, 4))
            add_tube(bm, [P(0.625, 0.016, y * 0.5), P(0.7, 0.014, y)], [0.003, 0.0045], 4, tint='SkinDeep')    # (the bones of the back of his hand)
            if S == 'R': add_thorn(bm, P(0.702, 0.018, y), ax + d * 0.5, 0.03, 0.006)
        rr = add_tube(bm, [P(0.63, -0.004, -0.032), P(0.672, -0.012, -0.054), P(0.712, -0.022, -0.058)], [0.012, 0.0098, 0.0052], 6); paint(bm, rr[2], 'Nail')
        obj(f'SM_Penitent_Hand{S}', bm, 'Skin', W, subsurf=1)
        if S == 'L':
            bm = nbm()
            for k, s in enumerate((0.585, 0.607, 0.632, 0.658)):
                add_tube(bm, [P(s - 0.013), P(s + 0.014)], [0.031 + 0.012 * smooth(s, 0.58, 0.63)] * 2, 10, (False, False), flat=0.5 if s > 0.61 else 0.9, side=Y, tint='LinenDeep' if k % 2 else None)
            add_tube(bm, [P(0.59, 0.03, 0.01), P(0.62, 0.05, 0.03) - Z * 0.03, P(0.63, 0.05, 0.04) - Z * 0.09], [0.008, 0.007, 0.004], 5, flat=0.25)
            obj('SM_Penitent_HandWrap', bm, 'Linen', W)
        # (the briar: on his right arm all the way, two canes of it wound against one another, in leaf; on his left a turn or two at his wrist)
        bm = nbm(); s0, s1, turns = (0.0, 0.61, 6.5) if S == 'R' else (0.44, 0.58, 1.7)
        npt = int(turns * 16)
        for strand, (ph, rr_, dirn) in enumerate(((0.0, 0.0088, 1), (2.6, 0.0064, -1))):
            if S == 'L' and strand: continue
            path = [P(lerp(s0, s1, k / npt), math.cos(ph + dirn * TAU * turns * k / npt) * (rad_at(lerp(s0, s1, k / npt)) + rr_ * 0.7), math.sin(ph + dirn * TAU * turns * k / npt) * (rad_at(lerp(s0, s1, k / npt)) + rr_ * 0.7)) for k in range(npt + 1)]
            add_briar(bm, path, rr_, every=0.026, turn=strand * 1.1, thorn=1.0, leaves=5 if S == 'R' else 0)
        obj(f'SM_Penitent_ArmBriar{S}', bm, 'Briar', W)
        if S == 'R':
            br = nbm()
            for s, t, r_ in ((0.1, 0.5, 0.034), (0.25, -2.0, 0.022), (0.4, 2.6, 0.027), (0.55, -1.2, 0.02)):
                n_ = ax * math.cos(t) + Y * math.sin(t); add_rose(br, P(s) + n_ * (rad_at(s) + 0.014), n_, r_)
            for s, t in ((0.18, 2.4), (0.33, 0.3), (0.47, -2.6)):
                n_ = ax * math.cos(t) + Y * math.sin(t); add_bud(br, P(s) + n_ * (rad_at(s) + 0.008), n_ + d * 0.4, 0.008)
            obj('SM_Penitent_ArmRoses', br, 'Rose', W)

    # ---- his legs: dark hose under the habit; his shins and feet wound in linen, an end of it loose at each ankle, his toes out of it ----
    for S, sx in (('L', 1), ('R', -1)):
        W = w_leg(S); x = 0.1 * sx
        tube(f'SM_Penitent_Leg{S}', [Vector((x, 0, 1.04)), Vector((x, -0.004, 0.8)), Vector((x, -0.008, 0.58)), Vector((x, 0.006, 0.4)), Vector((x, 0.014, 0.2)), Vector((x, 0.015, 0.1))], [0.078, 0.066, 0.05, 0.052, 0.038, 0.036], 'HabitDeep', W, 12, 1)
        bm = nbm()
        for k in range(11):
            z = 0.47 - k * 0.036; tl = 0.012 * (1 if k % 2 else -1)
            add_tube(bm, [Vector((x - tl, 0.012, z + 0.024)), Vector((x + tl, 0.013, z - 0.014))], [float(np.interp(z, [0.1, 0.2, 0.4, 0.5], [0.039, 0.041, 0.055, 0.053]))] * 2, 12, (False, False), tint='LinenDeep' if k % 3 == 1 else None)
        add_tube(bm, [Vector((x + 0.035 * sx, 0.03, 0.15)), Vector((x + 0.06 * sx, 0.05, 0.1)), Vector((x + 0.07 * sx, 0.07, 0.035))], [0.01, 0.009, 0.005], 5, flat=0.25)
        obj(f'SM_Penitent_Shin{S}', bm, 'Linen', W)
        bm = nbm()
        add_ball(bm, Vector((x, -0.04, 0.045)), 0.05, (0.84, 2.1, 0.8), None, (12, 8)); add_ball(bm, Vector((x, 0.03, 0.058)), 0.043, (0.86, 1, 1.25), None, (10, 6))
        for k, (dx, L, r_) in enumerate(((-0.03, 0.036, 0.0125), (-0.011, 0.034, 0.0095), (0.004, 0.031, 0.009), (0.018, 0.027, 0.0085), (0.031, 0.022, 0.008))):
            rr = add_tube(bm, [Vector((x + dx * sx, -0.118 + 0.01 * abs(k - 1), 0.028)), Vector((x + dx * sx, -0.118 - L * 0.6, 0.027)), Vector((x + dx * sx, -0.118 - L, 0.02))], [r_, r_ * 1.05, r_ * 0.6], 6); paint(bm, rr[2], 'Nail')
        obj(f'SM_Penitent_Foot{S}', bm, 'Skin', W, subsurf=1)
        bm = nbm()
        for k, yy in enumerate((-0.09, -0.064, -0.038, -0.012, 0.014)):
            add_tube(bm, [Vector((x, yy - 0.015, 0.047)), Vector((x, yy + 0.015, 0.05))], [0.0468 - 0.004 * (k == 0), 0.0472], 10, (False, False), flat=0.88, side=X, tint='LinenDeep' if k % 2 else None)
        obj(f'SM_Penitent_FootWrap{S}', bm, 'Linen', W)

    # ---- the briar in him. Its root between his shoulders, where the cloth is torn: a knot of cane, in leaf; four stumps standing out of it ----
    bm = nbm()
    for k in range(9):
        a0 = TAU * k / 9; r0 = 0.05 + 0.024 * (k % 2)
        loop = [BROOT + Vector((math.cos(a0 + t) * r0 * (1 + 0.3 * math.sin(t * 2 + k)), 0.012 + 0.034 * abs(math.sin(t * 1.5 + k)), math.sin(a0 + t) * r0 * 1.25)) for t in (TAU * j / 14 for j in range(13))]
        add_briar(bm, loop, [0.0105 + 0.004 * math.sin(j * 0.9) for j in range(len(loop))], every=0.032, turn=k, leaves=4)
    for i, (end, way) in enumerate(STUMPS):
        way = way.normalized(); path = spline([BROOT + Vector((end.x * 0.3, 0.0, (end.z - BROOT.z) * 0.3)), BROOT.lerp(end, 0.55) + Y * 0.02, end - way * 0.02, end], 5)
        add_briar(bm, path, [lerp(0.025, 0.017, j / (len(path) - 1)) for j in range(len(path))], every=0.026, turn=i * 1.7, thorn=1.25)
    # (canes of it under the cloth of his back and out again, down toward the rope)
    for sx, z1 in ((1, 1.2), (-1, 1.14)):
        add_briar(bm, spline([BROOT + Vector((sx * 0.03, 0.0, -0.05)), habit_at(math.pi - sx * 0.35, 1.36, 1.1), habit_at(math.pi - sx * 0.75, 1.27, 1.1), habit_at(math.pi - sx * 1.05, z1, 1.1)], 6), [0.0095, 0.0095] + [0.008] * 15 + [0.004, 0.002], every=0.03, turn=sx, leaves=4)
    for k in range(11):
        a0 = TAU * k / 11 + 0.2; c = BROOT + Vector((math.cos(a0) * 0.088, -0.004, math.sin(a0) * 0.105)); tip = c + Vector((math.cos(a0) * 0.02, 0.04 + 0.03 * random.random(), math.sin(a0) * 0.03))
        side_ = Vector((-math.sin(a0), 0, math.cos(a0))) * 0.028
        vs = [bm.verts.new(c + side_), bm.verts.new(c - side_), bm.verts.new(tip)]; bm.faces.new(vs); paint(bm, vs, 'HabitDeep')
    obj('SM_Penitent_Root', bm, 'Briar', w_trunk)
    # (a cane of it over his left shoulder and down onto his breast, in leaf; and the rose over his heart)
    bm = nbm()
    vine = spline([BROOT + Vector((0.03, 0.02, 0.03)), Vector((0.09, 0.15, 1.6)), Vector((0.142, 0.03, 1.668)), Vector((0.128, -0.1, 1.61)), Vector((0.09, -0.155, 1.53)), Vector((0.07, -0.166, 1.475))], 7)
    add_briar(bm, vine, [lerp(0.013, 0.0075, j / (len(vine) - 1)) for j in range(len(vine))], every=0.027, turn=0.5, leaves=3)
    obj('SM_Penitent_Vine', bm, 'Briar', one('Chest'))
    bm = nbm(); add_rose(bm, Vector((0.066, -0.172, 1.458)), Vector((0.12, -1, 0.1)), 0.042)
    add_rose(bm, Vector((0.14, 0.04, 1.69)), Vector((0.5, 0.1, 1)), 0.024)
    add_rose(bm, BROOT + Vector((-0.055, 0.065, 0.06)), Vector((-0.4, 1, 0.3)), 0.028); add_rose(bm, BROOT + Vector((0.07, 0.06, -0.06)), Vector((0.5, 1, -0.2)), 0.022)
    add_bud(bm, Vector((0.118, -0.12, 1.6)), Vector((0.5, -1, 0.5)), 0.009); add_bud(bm, BROOT + Vector((0.0, 0.07, 0.1)), Vector((0, 1, 0.6)), 0.009)
    obj('SM_Penitent_Roses', bm, 'Rose', one('Chest'))


# =========================================================================================== his bones, in Blender; and out, for the game
conv = lambda v: (v[0], v[2], -v[1])
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)


def gather(pieces):
    pos, nrm, colr, kind, bi, bw, tris = [], [], [], [], [], [], []; base = 0
    for o, mat in pieces:
        off = [m for m in o.modifiers if m.type == 'SOLIDIFY' and m.show_viewport]
        for m in off: m.show_viewport = False
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        eo = o.evaluated_get(dg); me = eo.to_mesh(); me.calc_loop_triangles(); nv = len(me.vertices)
        co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
        cc = np.empty(nv * 4); me.attributes['col'].data.foreach_get('color', cc); cc = np.clip(srgb(cc.reshape(-1, 4)[:, :3]), 0, 1)
        pos.append(np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)); nrm.append(np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1))
        colr.append(np.round(cc * 255)); kind.append(np.full(nv, STUFF[mat]))
        I = np.zeros((nv, 4), dtype=np.int64); Wt = np.zeros((nv, 4)); gname = [g.name for g in o.vertex_groups]
        for v in me.vertices:
            g = sorted(((x.weight, INDEX[gname[x.group]]) for x in v.groups if x.weight > 0), reverse=True)[:4] or [(1.0, INDEX['Chest'])]
            for j, (w_, i_) in enumerate(g): I[v.index, j] = i_; Wt[v.index, j] = w_
        Wt /= Wt.sum(1, keepdims=True); bi.append(I); bw.append(Wt)
        t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t)
        tris.append(t.reshape(-1, 3) + base); base += nv; eo.to_mesh_clear()
        for m in off: m.show_viewport = True
    return [np.concatenate(a) for a in (pos, nrm, colr, kind, bi, bw, tris)]


def write_body():
    ad = bpy.data.armatures.new('ARM_Penitent'); arm = bpy.data.objects.new('ARM_Penitent', ad); col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for name, head, tail, parent in BONES:
        b = ad.edit_bones.new(name); b.head = head; b.tail = tail
        if parent: b.parent = ad.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for name, kind_ in SPRING.items(): ad.bones[name]['spring'] = kind_
    SPRINGS = {'hair': {'stiffness': 0.5, 'drag': 0.35, 'gravity': 0.9, 'radius': 0.014}, 'cloth': {'stiffness': 0.26, 'drag': 0.6, 'gravity': 1.0, 'radius': 0.02}}
    ad['springs'] = json.dumps(SPRINGS); arm.show_in_front = True
    for o, _ in PIECES:
        m = o.modifiers.new('Bones', 'ARMATURE'); m.object = arm
        o.modifiers.move(len(o.modifiers) - 1, 0)
    joints = [{'name': n, 'parent': INDEX[p] if p else -1, 'head': [round(x, 5) for x in conv(h)], 'tail': [round(x, 5) for x in conv(t)], **({'spring': SPRING[n]} if n in SPRING else {})} for n, h, t, p in BONES]
    ad.pose_position = 'REST'; bpy.context.view_layer.update()
    pos, nrm, colr, kind, bi, bw, tris = gather(PIECES)
    ad.pose_position = 'POSE'; bpy.context.view_layer.update()
    N, T = len(pos), len(tris)
    w8 = np.round(bw * 255).astype(np.int64); w8[:, 0] += 255 - w8.sum(1)
    blobs = [pos.astype('<f4').tobytes(),
             np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((N, 1), np.uint8)], 1).tobytes(),
             np.concatenate([colr.astype(np.uint8), kind.astype(np.uint8)[:, None]], 1).tobytes(),
             np.zeros((N, 2), '<u2').tobytes(), bi.astype(np.uint8).tobytes(), w8.astype(np.uint8).tobytes(), tris.astype('<u2' if N < 65536 else '<u4').tobytes()]
    blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
    # (where the briar comes out of him, for the game: each stump's end and the way it points, as the game counts: y up, he faces +z)
    roots = [{'at': [round(x, 4) for x in conv(e)], 'way': [round(x, 4) for x in conv(w.normalized())]} for e, w in STUMPS]
    head = {'verts': N, 'tris': T, 'index': 16 if N < 65536 else 32, 'joints': joints, 'springs': SPRINGS, 'tall': 1.93, 'ankle': 0.105, 'roots': roots,
            'arrays': ['position', 'normal', 'colour', 'uv', 'bones', 'weights', 'index'], 'sizes': [len(b) for b in blobs]}
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    os.makedirs(MODELS, exist_ok=True)
    with open(os.path.join(MODELS, 'penitent.bin'), 'wb') as f:
        f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
    print('penitent.bin', N, 'points', T, 'triangles', len(joints), 'joints', round(os.path.getsize(os.path.join(MODELS, 'penitent.bin')) / 1e3), 'kB')
    print('roots', roots)


build()
write_body()
