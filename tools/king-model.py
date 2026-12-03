# The golden king, made in Blender and brought out for the game: Gilgamesh, king of Uruk, as the old poem has him.
# His own design: a stern bronze face, heavy-lidded, its brows and its long squared beard of lapis; a tall
# horned crown, three pairs of horns about it and a sun on a stem at its top; hair in waves to his shoulders, two long
# braids before them, two ribbons down his back; a broad collar of gold, lapis and carnelian; a breastplate with a
# sun at its heart over a coat of scales; layered shoulders, each with a rosette; bare arms ringed with gold, bracers,
# gauntlets; a wide belt, a long skirt of tufted wool open before him, a lapis apron hung between; greaves, and boots
# with their toes turned up; and a long mantle of lapis sewn with gold stars, bordered and fringed with gold. And
# three pairs of arms more, out of his back, as his own are made: shown one pair after another as he is hurt.
#
#   exec in Blender with blender/king.blend open (SECTION = 'all', 'body' or 'arms'). It makes 'SM_King_*' (collection
#   COL_King) as he stands to be skinned, his arms out and down; 'ARM_King', his bones, named as the game names them,
#   with chains of small bones for what swings of itself (skirt, apron, mantle, braids, ribbons, beard); and writes
#     public/models/king.bin         'LIZ1', as Lize is written (src/lize-body.js reads it)
#     public/models/king-blade.bin   'LIZB': the sickle-sword he draws; it lies along y, held at 0, its point up
#     public/models/king-arm0..5.bin 'LIZB': what his treasury throws: each lies along y, its point up, 0 at its middle
#     public/models/king-bow.bin, king-shield.bin, king-tablet.bin  'LIZB': what his other hands hold (the shield and
#                                    the tablet face the game's z)
import bpy, bmesh, math, os, random, json, struct
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
MODELS = os.path.join(ROOT, 'public', 'models')
SECTION = globals().get('SECTION', 'all')
random.seed(11)
lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
# (what he is made of)
HEX = {'Gold': '#d8a43c', 'GoldDeep': '#9c6a22', 'GoldPale': '#f3d683', 'Lapis': '#21409a', 'LapisDeep': '#131f52', 'Carnelian': '#b2331c', 'Ivory': '#ece5d2', 'Wool': '#d9cfb6',
       'Skin': '#b27c50', 'SkinDeep': '#8a5a38', 'Lip': '#8f4f3c', 'Hair': '#1a2a6e', 'Dark': '#17131f', 'Light': '#ffe9a8', 'Sole': '#3a2a1a'}
# (the game's stuffs: 0 skin, 1 cloth, 2 hair, 3 leather, 4 metal, 6 what gives light of itself, 7 lit as the game says)
SKIN, CLOTH, HAIRK, LEATHER, METAL, GLOW, CRYSTAL = 0, 1, 2, 3, 4, 6, 7
STUFF = {'Gold': METAL, 'GoldDeep': METAL, 'GoldPale': METAL, 'Lapis': METAL, 'LapisDeep': METAL, 'Carnelian': METAL, 'Ivory': METAL, 'Wool': CLOTH, 'Skin': SKIN, 'SkinDeep': SKIN, 'Lip': SKIN, 'Hair': HAIRK, 'Dark': CLOTH, 'Light': CRYSTAL, 'Sole': LEATHER,
         'Mantle': CLOTH, 'Apron': CLOTH}
HEX['Mantle'] = HEX['Lapis']; HEX['Apron'] = HEX['Lapis']
PAL = list(HEX.keys()); LIN = {k: tuple(lin(x) for x in rgb(h)) for k, h in HEX.items()}

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.armatures):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)
col = bpy.data.collections.get('COL_King') or bpy.data.collections.new('COL_King')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1.0, max(0.0, (x - a) / (b - a))))
lerp = lambda a, b, t: a + (b - a) * t
rad = math.radians


def material(name, rough=0.6, glow=0.0, metal=0.0):
    """Coloured by what is painted on each point ('col')."""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    at = next((n for n in nt.nodes if n.type == 'ATTRIBUTE'), None) or nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'col'; nt.links.new(at.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if glow:
        nt.links.new(at.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = glow
    return m


MAT = {METAL: material('MAT_King_Metal', 0.32, 0, 0.9), CLOTH: material('MAT_King_Cloth', 0.9), SKIN: material('MAT_King_Skin', 0.55), HAIRK: material('MAT_King_Hair', 0.5), LEATHER: material('MAT_King_Leather', 0.7), CRYSTAL: material('MAT_King_Light', 0.4, 4.0)}

# =========================================================================================== his bones
A_DIR = Vector((math.sin(rad(42)), 0, -math.cos(rad(42))))
HEADC = Vector((0, -0.008, 1.80))
BONES = [('Hips', (0, 0, 1.06), (0, 0, 1.2), None), ('Spine', (0, 0, 1.2), (0, 0, 1.38), 'Hips'), ('Chest', (0, 0, 1.38), (0, 0, 1.62), 'Spine'), ('Neck', (0, 0, 1.62), (0, 0, 1.71), 'Chest'), ('Head', (0, 0, 1.71), (0, 0, 1.95), 'Neck')]
ARM = {}
for S, sx in (('L', 1), ('R', -1)):
    d = Vector((A_DIR.x * sx, 0, A_DIR.z)); a = Vector((0.215 * sx, 0, 1.56)); f = a + d * 0.32; h = f + d * 0.29
    ARM[S] = (a, d)
    BONES += [(f'{S}Clav', (0.035 * sx, 0, 1.585), tuple(a), 'Chest'), (f'{S}Arm', tuple(a), tuple(f), f'{S}Clav'), (f'{S}Fore', tuple(f), tuple(h), f'{S}Arm'), (f'{S}Hand', tuple(h), tuple(h + d * 0.12), f'{S}Fore'),
              (f'{S}UpLeg', (0.105 * sx, 0, 1.03), (0.105 * sx, -0.005, 0.56), 'Hips'), (f'{S}Leg', (0.105 * sx, -0.005, 0.56), (0.105 * sx, 0.015, 0.105), f'{S}UpLeg'), (f'{S}Foot', (0.105 * sx, 0.015, 0.105), (0.105 * sx, -0.14, 0.02), f'{S}Leg')]
# (his other arms, three pairs more, out of his back: the first up and out, the second straight out, the third down and out)
XARM = {}
for n, z, y, ang in ((1, 1.61, 0.07, 30), (2, 1.47, 0.085, 92), (3, 1.33, 0.07, 138)):
    for S, sx in (('L', 1), ('R', -1)):
        d = Vector((math.sin(rad(ang)) * sx, 0.1, math.cos(rad(ang)))).normalized(); a = Vector((0.185 * sx, y, z)); f = a + d * 0.32; h = f + d * 0.29
        XARM[f'A{n}{S}'] = (a, d)
        BONES += [(f'A{n}{S}Arm', tuple(a), tuple(f), 'Spine' if n == 3 else 'Chest'), (f'A{n}{S}Fore', tuple(f), tuple(h), f'A{n}{S}Arm'), (f'A{n}{S}Hand', tuple(h), tuple(h + d * 0.12), f'A{n}{S}Fore')]
# (his trunk: how wide and deep at each height, and how far forward)
TORSO = [(1.61, 0.1, 0.085, 0), (1.565, 0.2, 0.115, 0), (1.5, 0.225, 0.135, -0.005), (1.42, 0.215, 0.145, -0.012), (1.32, 0.19, 0.13, -0.008), (1.22, 0.165, 0.115, -0.004), (1.12, 0.168, 0.118, 0), (1.03, 0.182, 0.127, 0)]
tz = [r[0] for r in TORSO][::-1]
tor = lambda z, i: float(np.interp(z, tz, [r[i] for r in TORSO][::-1]))
torso_at = lambda a, z, k=1.0: Vector((math.sin(a) * tor(z, 1) * k, tor(z, 3) - math.cos(a) * tor(z, 2) * k, z))
# (his skirt: round him from A0 to a whole turn less A0, a = 0 before him; it trails behind)
A0 = rad(36)
SKIRT = [(1.05, 0.184, 0.132), (0.9, 0.2, 0.15), (0.7, 0.235, 0.185), (0.45, 0.285, 0.235), (0.16, 0.335, 0.285)]
sz = [r[0] for r in SKIRT][::-1]
def skirt_at(a, z, k=1.0):
    rx = float(np.interp(z, sz, [r[1] for r in SKIRT][::-1])) * k; ry = float(np.interp(z, sz, [r[2] for r in SKIRT][::-1])) * k
    if math.cos(a) < 0: ry *= 1 + 0.2 * (-math.cos(a)) * (1.05 - z) / 0.9
    return Vector((math.sin(a) * rx, -math.cos(a) * ry, z))
# (his mantle: across his back, a = 0 behind him)
def cloak_at(a, z):
    t = (1.56 - z) / 1.42
    return Vector((math.sin(a) * (0.235 + 0.13 * t), 0.012 + math.cos(a) * (0.15 + 0.33 * t), z))
apron_at = lambda z: Vector((0, -(0.142 + 0.07 * (1.03 - z) / 0.6), z))

NSK, SK_LV = 9, [1.0, 0.72, 0.44, 0.16]
SK_ANG = [rad(48 + (312 - 48) * i / (NSK - 1)) for i in range(NSK)]
AP_LV = [1.0, 0.8, 0.6, 0.42]
NCP, CP_LV, CP_ANG = 7, [1.5, 1.24, 0.98, 0.72, 0.46, 0.18], [-66, -44, -22, 0, 22, 44, 66]
BRAID = {S: [Vector((0.085 * sx, -0.05, 1.76)), Vector((0.105 * sx, -0.105, 1.62)), Vector((0.112 * sx, -0.158, 1.5)), Vector((0.106 * sx, -0.168, 1.38)), Vector((0.1 * sx, -0.164, 1.27))] for S, sx in (('L', 1), ('R', -1))}
RIBBON = {S: [Vector((0.04 * sx, 0.118, 1.885)), Vector((0.05 * sx, 0.175, 1.72)), Vector((0.056 * sx, 0.222, 1.52)), Vector((0.062 * sx, 0.262, 1.32)), Vector((0.068 * sx, 0.296, 1.12))] for S, sx in (('L', 1), ('R', -1))}
BEARD = [Vector((0, -0.1, 1.7)), Vector((0, -0.122, 1.6)), Vector((0, -0.13, 1.5))]
SPRING = {}
for i in range(NSK):
    for j in range(3):
        BONES.append((f'skirt{i}_{j}', tuple(skirt_at(SK_ANG[i], SK_LV[j], 0.97)), tuple(skirt_at(SK_ANG[i], SK_LV[j + 1], 0.97)), f'skirt{i}_{j - 1}' if j else 'Hips')); SPRING[f'skirt{i}_{j}'] = 'cloth'
for j in range(3):
    BONES.append((f'skirt{NSK}_{j}', tuple(apron_at(AP_LV[j])), tuple(apron_at(AP_LV[j + 1])), f'skirt{NSK}_{j - 1}' if j else 'Hips')); SPRING[f'skirt{NSK}_{j}'] = 'cloth'
for i in range(NCP):
    for j in range(5):
        a = rad(CP_ANG[i])
        BONES.append((f'cape{i}_{j}', tuple(cloak_at(a, CP_LV[j])), tuple(cloak_at(a, CP_LV[j + 1])), f'cape{i}_{j - 1}' if j else 'Chest')); SPRING[f'cape{i}_{j}'] = 'cloth'
HAIRS = [(BRAID['L'], 'Head'), (BRAID['R'], 'Head'), (RIBBON['L'], 'Head'), (RIBBON['R'], 'Head'), (BEARD, 'Head')]
for i, (pts, par) in enumerate(HAIRS):
    for j in range(len(pts) - 1):
        BONES.append((f'hair{i}_{j}', tuple(pts[j]), tuple(pts[j + 1]), f'hair{i}_{j - 1}' if j else par)); SPRING[f'hair{i}_{j}'] = 'hair'
INDEX = {b[0]: i for i, b in enumerate(BONES)}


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


def two(a, fn, n):
    a = min(n - 1 - 1e-6, max(0.0, a)); i0 = math.floor(a); f = a - i0
    out = {}
    for i, k in ((i0, 1 - f), (min(i0 + 1, n - 1), f)):
        for name, w in fn(i).items(): out[name] = out.get(name, 0) + w * k
    return norm(out)


# ---- what carries each piece ----
w_trunk = lambda p: by_height(p.z, [1.06, 1.2, 1.38], ['Hips', 'Spine', 'Chest'])
w_head = lambda p: by_height(p.z, [1.38, 1.62, 1.72], ['Chest', 'Neck', 'Head'])
one = lambda name: (lambda p: {name: 1.0})
def w_skirt(p):
    if p.z >= SK_LV[0] + 0.05: return {'Hips': 1.0}
    a = math.atan2(p.x, -p.y) % (2 * math.pi)
    return two((a - SK_ANG[0]) / (SK_ANG[1] - SK_ANG[0]), lambda i: strip(p.z, SK_LV, [f'skirt{i}_{j}' for j in range(3)], 'Hips'), NSK)
w_apron = lambda p: strip(p.z, AP_LV, [f'skirt{NSK}_{j}' for j in range(3)], 'Hips')
def w_cloak(p):
    if p.z >= CP_LV[0] + 0.03:
        S = 'L' if p.x > 0 else 'R'; k = 0.3 * smooth(abs(p.x), 0.12, 0.24)
        return norm({'Chest': 1 - k, f'{S}Clav': k})
    return two((math.degrees(math.atan2(p.x, p.y - 0.012)) - CP_ANG[0]) / (CP_ANG[1] - CP_ANG[0]), lambda i: strip(p.z, CP_LV, [f'cape{i}_{j}' for j in range(5)], 'Chest'), NCP)
def w_arm(S):
    a, d = ARM[S]
    def f(p):
        s = (p - a).dot(d)
        if s > 0.57: return {f'{S}Hand': 1.0} if s > 0.63 else norm({f'{S}Fore': (0.63 - s) / 0.06, f'{S}Hand': (s - 0.57) / 0.06})
        k = smooth(s, 0.25, 0.39); k0 = 0.5 * (1 - smooth(s, 0.0, 0.08))
        return norm({f'{S}Clav': k0, f'{S}Arm': (1 - k) * (1 - k0), f'{S}Fore': k})
    return f
def w_xarm(key):
    a, d = XARM[key]
    def f(p):
        s = (p - a).dot(d)
        if s > 0.57: return {key + 'Hand': 1.0} if s > 0.63 else norm({key + 'Fore': (0.63 - s) / 0.06, key + 'Hand': (s - 0.57) / 0.06})
        k = smooth(s, 0.25, 0.39)
        return norm({key + 'Arm': 1 - k, key + 'Fore': k})
    return f
def w_shoulder(S):
    return lambda p: norm({'Chest': 0.3, f'{S}Clav': 0.5, f'{S}Arm': 0.2 * smooth(abs(p.x), 0.2, 0.3)})
def w_leg(S):
    def f(p):
        if p.z < 0.22: k = smooth(p.z, 0.08, 0.16); return norm({f'{S}Foot': 1 - k, f'{S}Leg': k})
        k = smooth(p.z, 0.5, 0.63); k2 = smooth(p.z, 0.95, 1.05)
        return norm({f'{S}Leg': 1 - k, f'{S}UpLeg': k * (1 - k2), 'Hips': k * k2})
    return f
def w_hair(i):
    pts, par = HAIRS[i]
    return lambda p: along(p, pts, [f'hair{i}_{j}' for j in range(len(pts) - 1)], par)

PIECES = []


def nbm():
    bm = bmesh.new(); bm.verts.layers.int.new('tint'); return bm


def paint(bm, verts, name):
    lay = bm.verts.layers.int['tint']
    for v in verts: v[lay] = PAL.index(name) + 1


def obj(name, bm, mat, weigh, smooth_=True, subsurf=0, thick=0.0, keep=PIECES, at=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lay = bm.verts.layers.int['tint']; tints = [v[lay] for v in bm.verts]
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if 'tint' in me.attributes: me.attributes.remove(me.attributes['tint'])
    ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); data = []
    for t in tints: data += [*LIN[PAL[t - 1] if t else mat], 1.0]
    ca.data.foreach_set('color', data)
    for p in me.polygons:
        p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(MAT[STUFF[mat]])
    if at: o.location = at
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
    keep.append((o, mat))
    return o


def ring(bm, c, ax, ay, rx, ry, n=16, turn=0.0):
    return [bm.verts.new(c + ax * (math.cos(turn + 2 * math.pi * j / n) * rx) + ay * (math.sin(turn + 2 * math.pi * j / n) * ry)) for j in range(n)]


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


def add_rosette(bm, c, n, r, petals=8, lift=None, heart='Carnelian', petal='GoldPale'):
    """A flower of eight petals on a disc, a stone at its heart: his sign, wherever gold is fastened on him."""
    n, ax, ay = frame(n); lift = lift or r * 0.16
    rim = ring(bm, c, ax, ay, r, r, 16); top = ring(bm, c + n * lift, ax, ay, r * 0.88, r * 0.88, 16); skin(bm, [rim, top], cap1=True)
    for k in range(petals):
        a = 2 * math.pi * k / petals; d = ax * math.cos(a) + ay * math.sin(a); sd = n.cross(d); pc = c + d * r * 0.55 + n * lift
        v0 = bm.verts.new(c + d * r * 0.22 + n * lift); v1 = bm.verts.new(pc + sd * r * 0.17); v2 = bm.verts.new(c + d * r * 0.86 + n * lift); v3 = bm.verts.new(pc - sd * r * 0.17); vt = bm.verts.new(pc + n * lift * 0.9)
        for p_, q_ in ((v0, v1), (v1, v2), (v2, v3), (v3, v0)): bm.faces.new((p_, q_, vt))
        paint(bm, [v0, v1, v2, v3, vt], petal)
    add_ball(bm, c + n * lift, r * 0.22, (1, 1, 0.6), Matrix((ax, ay, n)).transposed(), (8, 5), heart)


def tube(name, path, radii, mat, weigh, n=10, subsurf=1, caps=(True, True), flat=1.0, side=None, **kw):
    bm = nbm(); add_tube(bm, path, radii, n, caps, flat, side)
    return obj(name, bm, mat, weigh, subsurf=subsurf, **kw)


def arm_pieces(S, a, d, sx, W, socket=False):
    """An arm: bare, ringed with gold above the elbow; a bracer, a line of light along it; a gauntlet."""
    ax = d.cross(Y).normalized()
    if ax.x * sx < 0: ax = -ax
    P = lambda s, o=0.0, y=0.0: a + d * s + ax * o + Y * y
    if socket:
        bm = nbm(); add_ball(bm, P(0.0), 0.078, (1, 1, 1), None, (10, 6)); rr = add_tube(bm, [P(0.02), P(0.06)], [0.074, 0.07], 14); paint(bm, rr[1], 'GoldPale'); obj(f'SM_King_Socket{S}', bm, 'Gold', W)
    tube(f'SM_King_Arm{S}', [P(-0.02), P(0.06), P(0.17), P(0.28), P(0.34), P(0.42)], [0.058, 0.062, 0.064, 0.05, 0.047, 0.045], 'Skin', W, 12, 1)
    bm = nbm()
    for k in range(3):
        add_tube(bm, [P(0.15 + k * 0.022), P(0.168 + k * 0.022)], [0.0665, 0.0655], 14, tint='GoldPale' if k == 1 else None)
    add_ball(bm, P(0.33, 0.0, 0.03), 0.04, (1, 0.8, 1), None, (8, 5))
    rr = add_tube(bm, [P(0.365), P(0.385), P(0.39), P(0.415), P(0.42), P(0.5), P(0.585), P(0.605)], [0.059, 0.058, 0.0575, 0.056, 0.0555, 0.049, 0.043, 0.047], 14)
    paint(bm, rr[0] + rr[1] + rr[-1], 'GoldPale'); paint(bm, rr[2] + rr[3], 'Lapis')
    # (a fin of gold off the bracer, back past the elbow)
    f0 = [bm.verts.new(P(0.38, 0.045, 0.02)), bm.verts.new(P(0.56, 0.04, 0.012)), bm.verts.new(P(0.33, 0.085, 0.07)), bm.verts.new(P(0.38, 0.045, -0.02)), bm.verts.new(P(0.56, 0.04, -0.012))]
    for tri in ((0, 1, 2), (4, 3, 2), (0, 2, 3), (1, 4, 2)): bm.faces.new([f0[i] for i in tri])
    paint(bm, [f0[2]], 'GoldPale')
    obj(f'SM_King_Bracer{S}', bm, 'Gold', W)
    bm = nbm(); add_tube(bm, [P(0.41, 0.052), P(0.5, 0.047), P(0.575, 0.043)], 0.0045, 6); obj(f'SM_King_BracerLine{S}', bm, 'Light', W)
    bm = nbm()
    add_tube(bm, [P(0.6), P(0.635), P(0.685), P(0.705)], [0.035, 0.046, 0.045, 0.036], 10, flat=0.5, side=Y)
    for j, (y, L) in enumerate(((-0.03, 0.078), (-0.011, 0.088), (0.008, 0.082), (0.026, 0.066))):
        add_tube(bm, [P(0.7, 0, y), P(0.7 + L * 0.5, -0.006, y), P(0.7 + L * 0.85, -0.02, y), P(0.7 + L, -0.034, y)], [0.0105, 0.0098, 0.009, 0.006], 6)
        add_ball(bm, P(0.705, 0.012, y), 0.011, seg=(6, 4), tint='GoldPale')
    add_tube(bm, [P(0.635, -0.004, -0.036), P(0.675, -0.012, -0.058), P(0.715, -0.022, -0.062)], [0.014, 0.0115, 0.007], 6)
    obj(f'SM_King_Hand{S}', bm, 'Gold', W)


def build_body():
    # ---- his trunk: what is under the gold; the coat of scales over his belly and ribs; the breastplate over his chest ----
    bm = nbm(); N = 28; rings = [ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N, -math.pi / 2) for z, rx, ry, fwd in TORSO]
    skin(bm, rings, cap0=True, cap1=True); obj('SM_King_Trunk', bm, 'GoldDeep', w_trunk, subsurf=1)
    bm = nbm(); NS = 22
    for r_, z in enumerate([1.385, 1.34, 1.295, 1.25, 1.205, 1.16, 1.115]):
        for j in range(NS):
            a = 2 * math.pi * (j + 0.5 * (r_ % 2)) / NS; da = math.pi / NS
            vs = [bm.verts.new(torso_at(a - da * 0.95, z, 1.035)), bm.verts.new(torso_at(a + da * 0.95, z, 1.035)), bm.verts.new(torso_at(a + da * 0.95, z - 0.04, 1.075)), bm.verts.new(torso_at(a, z - 0.068, 1.07)), bm.verts.new(torso_at(a - da * 0.95, z - 0.04, 1.075))]
            bm.faces.new(vs); paint(bm, vs[:2], 'GoldDeep'); paint(bm, vs[3:4], 'GoldPale' if (j + r_) % 3 else 'Gold')
    obj('SM_King_Scales', bm, 'Gold', w_trunk, smooth_=False, thick=0.005)
    bm = nbm(); rows = []; NB = 21
    for z in (1.585, 1.54, 1.48, 1.42, 1.375):
        row = []
        for k in range(NB):
            a = rad(-118 + 236 * k / (NB - 1)); p = torso_at(a, z, 1.045)
            pec = 0.022 * math.exp(-((abs(p.x) - 0.09) / 0.055) ** 2) * math.exp(-((z - 1.468) / 0.05) ** 2) * max(0.0, math.cos(a))
            p.y -= pec; v = bm.verts.new(p); row.append(v)
            if z < 1.38 or k in (0, NB - 1): paint(bm, [v], 'GoldPale')
        rows.append(row)
    skin(bm, rows, closed=False); obj('SM_King_Breast', bm, 'Gold', w_trunk, subsurf=1, thick=0.008)
    # (the sun at its heart, a light in it; and two lines of light from it up to his shoulders)
    ys = torso_at(0, 1.47, 1.045).y - 0.03
    bm = nbm(); add_rosette(bm, Vector((0, ys, 1.47)), -Y, 0.046, heart='Light'); obj('SM_King_BreastSun', bm, 'Gold', one('Chest'), smooth_=False)
    bm = nbm()
    for sx in (1, -1):
        add_tube(bm, [Vector((sx * 0.045, ys + 0.012, 1.49)), Vector((sx * 0.1, ys + 0.03, 1.525)), Vector((sx * 0.155, ys + 0.062, 1.56))], 0.0045, 6)
        add_tube(bm, [Vector((sx * 0.03, ys + 0.012, 1.43)), Vector((sx * 0.06, ys + 0.02, 1.395))], 0.004, 6)
    obj('SM_King_BreastLines', bm, 'Light', one('Chest'))

    # ---- his collar: broad, gold; a row of lapis; drops of carnelian from its edge ----
    bm = nbm(); N = 30; rings = []
    for z, rx, ry, drop in ((1.612, 0.102, 0.092, 0.0), (1.588, 0.158, 0.122, 0.03), (1.555, 0.214, 0.152, 0.07)):
        rings.append([bm.verts.new(Vector((math.sin(a) * rx, -math.cos(a) * ry * (1.0 if math.cos(a) > 0 else 0.9), z - drop * max(0.0, math.cos(a)) ** 2))) for a in (2 * math.pi * j / N for j in range(N))])
    skin(bm, rings); paint(bm, rings[1], 'GoldPale')
    for j in range(N):
        a = 2 * math.pi * (j + 0.5) / N; c0 = math.cos(a)
        add_ball(bm, Vector((math.sin(a) * 0.186, -c0 * 0.137 * (1.0 if c0 > 0 else 0.9), 1.578 - 0.05 * max(0.0, c0) ** 2)), 0.0125, (1, 1, 0.7), None, (6, 4), 'Lapis')
        if c0 > -0.2:
            p = Vector((math.sin(a) * 0.218, -c0 * 0.156, 1.546 - 0.07 * max(0.0, c0) ** 2))
            add_ball(bm, p - Z * 0.016, 0.0095, (0.8, 0.8, 1.9), None, (6, 4), 'Carnelian' if j % 2 else 'GoldPale')
    obj('SM_King_Collar', bm, 'Gold', lambda p: norm({'Chest': 0.85, 'Neck': 0.15}), thick=0.008)
    tube('SM_King_Neck', [Vector((0, 0, 1.56)), Vector((0, -0.004, 1.64)), Vector((0, -0.008, 1.73))], [0.07, 0.062, 0.064], 'Skin', w_head, 12, 1, (False, False))

    # ---- his face: his own, the colour of his arms, worked as a face is: brow, the hollows of his eyes, cheekbones, the fall of his cheeks to
    # his mouth; brows of lapis, joined, drawn down; his eyes pale, the lapis of them ringed with gold, under heavy lids, a line of kohl
    # round each, a light in each; a line of lapis under each eye; his nose, his nostrils; his lips; curls on his brow
    # under the crown; crescents of gold at his ears ----
    g = lambda x, c, w: math.exp(-((x - c) / w) ** 2)
    bm = nbm(); vs = bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=22, radius=0.1)['verts']
    for v in vs:
        q = Vector((v.co.x * 0.93, v.co.y * 1.03, v.co.z * 1.16)); dz = q.z; ax_ = abs(q.x)
        if dz < 0: q.x *= 1 - 0.3 * smooth(-dz, 0.02, 0.12); q.y *= 1 - 0.1 * smooth(-dz, 0.06, 0.12)
        if q.y < 0.01:
            f = smooth(-q.y, -0.01, 0.04)
            q.y += 0.0085 * g(ax_, 0.04, 0.022) * g(dz, 0.006, 0.014) * f          # the hollows his eyes lie in
            q.y -= 0.0075 * g(dz, 0.036, 0.013) * (0.55 + 0.45 * g(ax_, 0.045, 0.04)) * f   # his brow, over them
            q.y -= 0.007 * g(ax_, 0.058, 0.02) * g(dz, -0.026, 0.017) * f; q.x *= 1 + 0.035 * g(dz, -0.026, 0.02) * f   # his cheekbones
            q.y += 0.004 * g(ax_, 0.05, 0.016) * g(dz, -0.062, 0.02) * f           # under them, his cheeks fall in
            q.y -= 0.0055 * g(ax_, 0.0, 0.03) * g(dz, -0.05, 0.02) * f             # about his mouth
            q.y -= 0.011 * g(ax_, 0.0, 0.03) * g(dz, -0.098, 0.02) * f             # his chin
            q.y += 0.003 * g(ax_, 0.0, 0.012) * g(dz, 0.03, 0.012) * f             # between his brows
        v.co = q + HEADC
    obj('SM_King_Face', bm, 'Skin', one('Head'), subsurf=1)
    bm = nbm(); bh = nbm(); bg = nbm()
    add_tube(bh, [Vector((-0.086, -0.062, 1.836)), Vector((-0.068, -0.086, 1.852)), Vector((-0.044, -0.103, 1.853)), Vector((-0.013, -0.113, 1.83)), Vector((0.013, -0.113, 1.83)), Vector((0.044, -0.103, 1.853)), Vector((0.068, -0.086, 1.852)), Vector((0.086, -0.062, 1.836))], [0.004, 0.009, 0.0115, 0.0105, 0.0105, 0.0115, 0.009, 0.004], 8, tint='Lapis')
    # (his nose: its bridge from between his brows, its end, its wings, the dark of his nostrils)
    add_tube(bm, [Vector((0, -0.108, 1.832)), Vector((0, -0.114, 1.815)), Vector((0, -0.124, 1.795)), Vector((0, -0.135, 1.779))], [0.0085, 0.0085, 0.0105, 0.012], 10)
    add_ball(bm, Vector((0, -0.1375, 1.7755)), 0.0125, (1, 1, 0.9), None, (10, 6))
    for sx in (1, -1):
        add_ball(bm, Vector((sx * 0.0135, -0.123, 1.7725)), 0.0092, (1, 1.1, 0.85), None, (8, 5))
        add_ball(bm, Vector((sx * 0.0075, -0.127, 1.7665)), 0.0042, (1.2, 1, 0.6), None, (6, 4), 'Dark')
        add_tube(bm, [Vector((sx * 0.02, -0.117, 1.772)), Vector((sx * 0.029, -0.108, 1.758)), Vector((sx * 0.031, -0.103, 1.744))], [0.0018, 0.0026, 0.0014], 5, tint='SkinDeep')
        ec = Vector((sx * 0.04, -0.094, 1.806))
        add_ball(bm, ec, 0.031, (1.0, 0.42, 0.5), None, (14, 8), 'Ivory')
        add_ball(bm, ec + Vector((0, -0.0084, -0.001)), 0.0128, (1, 0.5, 1), None, (12, 6), 'Lapis')
        ir = [ec + Vector((0.0128 * math.cos(t), -0.0142, -0.001 + 0.0128 * math.sin(t))) for t in (2 * math.pi * k / 12 for k in range(12))]
        add_tube(bg, ir + [ir[0]], 0.0016, 4, (False, False))
        # (his lids: the upper a shell of gold drawn down over the eye, heavy; the lower a rim)
        lid = add_ball(bm, ec + Vector((0, -0.001, 0.0015)), 0.0335, (1.04, 0.47, 0.56), None, (14, 8))
        bmesh.ops.delete(bm, geom=[v for v in lid if v.co.z < ec.z + 0.0052 - 0.004 * ((v.co.x - ec.x) / 0.033) ** 2 * (1 if (v.co.x - ec.x) * sx < 0 else 2.2)], context='VERTS')
        low = add_ball(bm, ec + Vector((0, -0.0005, -0.001)), 0.0325, (1.03, 0.45, 0.54), None, (14, 8))
        bmesh.ops.delete(bm, geom=[v for v in low if v.co.z > ec.z - 0.0105 + 0.004 * ((v.co.x - ec.x) / 0.033) ** 2], context='VERTS')
        # (the line drawn along each lid, out past its corner; and a line of lapis under the eye, down across the cheek)
        up = [ec + Vector((sx * (-0.034 + 0.076 * u), -0.0155 * math.sin(math.pi * min(1, u / 0.9)) ** 0.7 + 0.004 * max(0, u - 0.9) * 8, 0.0015 + 0.0058 * math.sin(math.pi * min(1, u / 0.9)) + 0.006 * max(0, u - 0.9) * 8)) for u in (k / 10 for k in range(11))]
        add_tube(bm, up, [0.0014] + [0.0034] * 8 + [0.0026, 0.0008], 5, tint='LapisDeep')
        add_tube(bm, [ec + Vector((sx * (-0.03 + 0.062 * u), -0.0135 * math.sin(math.pi * u) ** 0.7, -0.0105 + 0.004 * (2 * u - 1) ** 2)) for u in (k / 8 for k in range(9))], [0.001] + [0.0022] * 7 + [0.001], 5, tint='LapisDeep')
        add_tube(bm, [Vector((sx * 0.03, -0.1045, 1.787)), Vector((sx * 0.046, -0.099, 1.779)), Vector((sx * 0.06, -0.088, 1.766)), Vector((sx * 0.066, -0.079, 1.75))], [0.0012, 0.003, 0.0024, 0.0008], 5, tint='Lapis')
        # (the hair on his upper lip: parted, out and down to either side, its end curled up)
        add_tube(bh, [Vector((sx * 0.006, -0.1265, 1.7625)), Vector((sx * 0.026, -0.1205, 1.759)), Vector((sx * 0.047, -0.106, 1.749)), Vector((sx * 0.062, -0.09, 1.748)), Vector((sx * 0.07, -0.081, 1.758)), Vector((sx * 0.068, -0.08, 1.768))], [0.0062, 0.0086, 0.0074, 0.0052, 0.0036, 0.0016], 7, tint='Hair')
        # (at his ear: a crescent of gold, a drop of lapis hung in it)
        cc = Vector((sx * 0.108, -0.06, 1.742)); arc = [cc + Vector((0.004 * sx * math.cos(t), -0.021 * math.sin(t), -0.021 * math.cos(t))) for t in (rad(-150 + 300 * k / 10) for k in range(11))]
        add_tube(bg, arc, [0.0022 + 0.0062 * math.sin(math.pi * k / 10) for k in range(11)], 6, tint='GoldPale')
        add_tube(bg, [cc + Z * 0.036, cc + Z * 0.018], 0.0022, 4); add_ball(bg, cc - Z * 0.002, 0.0085, (1, 1, 1.5), None, (7, 5), 'Lapis')
    # (his lips: shut, the upper bowed, the lower full)
    add_tube(bm, [Vector((-0.026, -0.108, 1.7485)), Vector((-0.011, -0.1185, 1.7525)), Vector((0, -0.1195, 1.7505)), Vector((0.011, -0.1185, 1.7525)), Vector((0.026, -0.108, 1.7485))], [0.0022, 0.0052, 0.0046, 0.0052, 0.0022], 7, tint='Lip')
    add_tube(bm, [Vector((-0.022, -0.1075, 1.7445)), Vector((-0.009, -0.1175, 1.742)), Vector((0.009, -0.1175, 1.742)), Vector((0.022, -0.1075, 1.7445))], [0.0022, 0.0064, 0.0064, 0.0022], 7, tint='Lip')
    add_tube(bm, [Vector((0, -0.132, 1.7665)), Vector((0, -0.1235, 1.7575))], [0.0028, 0.0022], 5, tint='SkinDeep')
    # (a row of curls on his brow, under the crown; and one stone set over them)
    for k in range(9):
        a = rad(-58 + 116 * k / 8); c = Vector((math.sin(a) * 0.094, -0.006 - math.cos(a) * 0.104, 1.8655 - 0.004 * abs(k - 4) / 4))
        add_ball(bh, c, 0.0125, (1, 0.62, 1), Matrix.Rotation(-a, 3, 'Z'), (8, 5), 'Lapis' if k % 2 else None)
        add_ball(bh, c + Vector((math.sin(a), -math.cos(a), 0)) * 0.0075, 0.0042, (1, 1, 1), None, (5, 3), 'LapisDeep')
    obj('SM_King_Features', bm, 'Skin', one('Head')); obj('SM_King_FaceHair', bh, 'Hair', one('Head')); obj('SM_King_FaceGold', bg, 'Gold', one('Head'))
    bm = nbm()
    for sx in (1, -1): add_ball(bm, Vector((sx * 0.04, -0.1092, 1.805)), 0.0056, (1, 0.5, 1), None, (8, 4))
    obj('SM_King_Eyes', bm, 'Light', one('Head'))

    # ---- his beard: long, squared, in rows of ringlets, bands of gold across it ----
    bm = nbm(); by = lambda x, r_, hw: -(0.107 + 0.0075 * r_) + 0.034 * (x / hw) ** 2
    add_ball(bm, Vector((0, -0.088, 1.6)), 0.1, (0.66, 0.22, 1.16), None, (12, 8), 'LapisDeep')
    for r_ in range(6):
        z = 1.705 - 0.039 * r_; hw = 0.064 - 0.003 * r_; n = 8 if r_ % 2 == 0 else 7
        for k in range(n):
            x = hw * (2 * k / (n - 1) - 1)
            add_ball(bm, Vector((x, by(x, r_, hw), z)), 0.0108, (1, 1, 2.05), None, (7, 5), 'Hair' if (k + r_) % 2 else 'Lapis')
            add_tube(bm, [Vector((x - 0.004, by(x, r_, hw) - 0.0092, z + 0.014)), Vector((x + 0.004, by(x, r_, hw) - 0.0104, z)), Vector((x - 0.004, by(x, r_, hw) - 0.0092, z - 0.014))], 0.0022, 4, tint='LapisDeep')
            if r_ == 5:
                add_ball(bm, Vector((x, by(x, r_, hw) - 0.002, z - 0.026)), 0.0105, (1, 0.8, 1), None, (7, 5), 'Lapis'); add_ball(bm, Vector((x, by(x, r_, hw) - 0.009, z - 0.026)), 0.004, (1, 1, 1), None, (5, 3), 'GoldPale')
        if r_ in (1, 3):
            add_tube(bm, [Vector((hw * u, by(hw * u, r_ + 0.5, hw) - 0.006, z - 0.02)) for u in (-1.05, -0.5, 0, 0.5, 1.05)], 0.0042, 5, tint='GoldPale')
    for sx in (1, -1):
        for x, y, z in ((0.072, -0.068, 1.735), (0.084, -0.046, 1.772), (0.09, -0.03, 1.81)): add_ball(bm, Vector((sx * x, y, z)), 0.0115, (1, 1, 1.9), None, (7, 5), 'Lapis')
    obj('SM_King_Beard', bm, 'Hair', lambda p: {'Head': 1.0} if p.z > 1.668 else along(p, BEARD, ['hair4_0', 'hair4_1'], 'Head'))

    # ---- his hair: in waves from under his crown to his shoulders, a row of curls at its end; two braids before his shoulders; two ribbons down his back ----
    bm = nbm(); rows = []; NH = 19
    for i, (z, r_) in enumerate(((1.905, 0.106), (1.86, 0.118), (1.815, 0.124), (1.77, 0.133), (1.725, 0.136), (1.68, 0.146), (1.635, 0.148), (1.6, 0.156))):
        a0 = rad(78 if i < 2 else 64)
        row = [bm.verts.new(Vector((math.sin(a) * r_ * 0.98, 0.004 - math.cos(a) * r_ * 1.06, z))) for a in (a0 + (2 * math.pi - 2 * a0) * k / (NH - 1) for k in range(NH))]
        if i % 2: paint(bm, row, 'LapisDeep')
        rows.append(row)
    skin(bm, rows, closed=False)
    for k in range(13):
        a = rad(70) + (2 * math.pi - 2 * rad(70)) * k / 12
        add_ball(bm, Vector((math.sin(a) * 0.155, 0.004 - math.cos(a) * 0.165, 1.588)), 0.021, (1, 1, 0.85), None, (7, 5), 'Lapis' if k % 2 else None)
    obj('SM_King_Hair', bm, 'Hair', w_head, subsurf=1, thick=0.012)
    bm = nbm()
    for i, (z, r_) in enumerate(((1.84, 0.123), (1.8, 0.129), (1.76, 0.136), (1.72, 0.14), (1.68, 0.149), (1.64, 0.152))):
        a0 = rad(70)
        add_tube(bm, [Vector((math.sin(a) * r_ * 0.98, 0.004 - math.cos(a) * r_ * 1.06, z + 0.006 * math.sin(k * 1.6))) for k, a in ((k, a0 + (2 * math.pi - 2 * a0) * k / 18) for k in range(19))], 0.0085, 6, tint='GoldPale' if i == 5 else 'Lapis')
    obj('SM_King_HairWaves', bm, 'Hair', w_head, subsurf=1)
    for i, S in enumerate(('L', 'R')):
        pts = BRAID[S]; bm = nbm(); path = []; radii = []
        for j in range(len(pts) - 1):
            for u in (0, 0.25, 0.5, 0.75):
                path.append(pts[j].lerp(pts[j + 1], u)); radii.append((0.0155 if len(path) % 2 else 0.0115) * (1 - 0.15 * (j + u) / 4))
        path.append(pts[-1]); radii.append(0.011)
        add_tube(bm, path, radii, 7)
        add_tube(bm, [pts[-1] + Z * 0.012, pts[-1] - Z * 0.03, pts[-1] - Z * 0.055], [0.0165, 0.0155, 0.005], 8, tint='Gold')
        add_tube(bm, [pts[1] + Z * 0.012, pts[1] - Z * 0.012], 0.019, 8, tint='GoldPale')
        obj(f'SM_King_Braid{S}', bm, 'Hair', w_hair(i))
        pts = RIBBON[S]; bm = nbm(); rows = []
        for j, p in enumerate(pts + [pts[-1] + Vector((0, 0.012, -0.09))]):
            w = 0.03 + 0.005 * j
            rows.append([bm.verts.new(p + X * (w * (k / 2 - 0.5)) + Y * 0.004 * math.sin(k * 2.1 + j)) for k in range(3)])
            if j == len(pts): paint(bm, rows[-1], 'Gold')
            else: paint(bm, [rows[-1][0], rows[-1][2]], 'Gold')
        skin(bm, rows, closed=False)
        obj(f'SM_King_Ribbon{S}', bm, 'Wool', w_hair(2 + i), subsurf=1, thick=0.005)

    # ---- his crown: a band of gold, a dome over it, three pairs of horns about it, a sun on a stem ----
    bm = nbm(); N = 24; cr = lambda z, r_: ring(bm, Vector((0, 0.002, z)), X, Y, r_, r_ * 1.07, N)
    rings = [cr(1.872, 0.113), cr(1.88, 0.121), cr(1.914, 0.122), cr(1.918, 0.116), cr(1.98, 0.113), cr(2.04, 0.106), cr(2.072, 0.1), cr(2.08, 0.108), cr(2.094, 0.108), cr(2.1, 0.06)]
    skin(bm, rings, cap1=True); paint(bm, rings[1] + rings[2] + rings[7] + rings[8], 'GoldPale')
    for j in range(12):
        a = 2 * math.pi * j / 12; d = Vector((math.sin(a), -math.cos(a) * 1.07, 0))
        add_ball(bm, Vector((0, 0.002, 1.886)) + d * 0.1215, 0.0125, (1, 1, 1), None, (7, 4), 'Carnelian' if j % 2 else 'Lapis')
    obj('SM_King_Crown', bm, 'Gold', one('Head'), subsurf=1)
    bm = nbm(); add_rosette(bm, Vector((0, -0.129, 1.897)), -Y, 0.026, heart='Carnelian'); obj('SM_King_Frontlet', bm, 'Gold', one('Head'), smooth_=False)
    # (a crest of leaves of gold stood round its top)
    bm = nbm()
    for j in range(16):
        a = 2 * math.pi * j / 16; d = Vector((math.sin(a), -math.cos(a) * 1.07, 0)); sd = Vector((math.cos(a), math.sin(a) * 1.07, 0)); c = Vector((0, 0.002, 2.09))
        vs = [bm.verts.new(c + d * 0.1 - sd * 0.017), bm.verts.new(c + d * 0.1 + sd * 0.017), bm.verts.new(c + d * 0.118 + sd * 0.021 + Z * 0.05), bm.verts.new(c + d * 0.134 + Z * 0.105), bm.verts.new(c + d * 0.118 - sd * 0.021 + Z * 0.05)]
        vm = bm.verts.new(c + d * 0.124 + Z * 0.05)
        for p_, q_ in zip(vs, vs[1:] + vs[:1]): bm.faces.new((p_, q_, vm))
        paint(bm, vs[3:4], 'GoldPale'); paint(bm, vs[:2], 'GoldDeep')
        if j % 2 == 0: paint(bm, [vm], 'Lapis')
    obj('SM_King_Crest', bm, 'Gold', one('Head'), smooth_=False)
    bm = nbm()
    for k, (zk, rk) in enumerate(((1.9, 0.129), (1.95, 0.126), (2.0, 0.121))):
        for sx in (1, -1):
            path = []; radii = []
            for i in range(10):
                t = i / 9; a = rad(lerp(128, 7 + 3 * k, t)); rr = rk + 0.006 + 0.012 * math.sin(math.pi * t)
                path.append(Vector((sx * math.sin(a) * rr, 0.002 - math.cos(a) * rr * 1.07 - 0.035 * t ** 4, zk + 0.016 * t + 0.085 * t ** 4))); radii.append(lerp(0.021, 0.0035, t ** 1.6))
            add_tube(bm, path, radii, 7)
    obj('SM_King_Horns', bm, 'GoldPale', one('Head'), subsurf=1)
    bm = nbm(); add_tube(bm, [Vector((0, 0.002, 2.095)), Vector((0, 0.002, 2.16))], [0.016, 0.009], 8); add_ball(bm, Vector((0, 0.002, 2.215)), 0.014, seg=(8, 5))
    add_rosette(bm, Vector((0, -0.004, 2.215)), -Y, 0.055, heart='Light'); add_rosette(bm, Vector((0, 0.008, 2.215)), Y, 0.055, heart='Lapis')
    obj('SM_King_CrownSun', bm, 'Gold', one('Head'), smooth_=False)

    # ---- his shoulders: three plates of gold, one over another, a rosette on each; and where his mantle is fastened ----
    for S, sx in (('L', 1), ('R', -1)):
        a, d = ARM[S]; W = w_shoulder(S); C = a + Vector((0.012 * sx, 0, 0.012)); out = Vector((sx, 0, 0))
        for k, (t0, t1, R, sh) in enumerate(((22, 112, 0.118, 0.0), (-14, 34, 0.108, 0.03), (-46, -2, 0.097, 0.058))):
            bm = nbm(); rows = []
            for i in range(6):
                th = rad(lerp(t1, t0, i / 5)); row = []
                for j in range(9):
                    ph = rad(-82 + 164 * j / 8)
                    row.append(bm.verts.new(C + out * (sh * 0.75) - Z * sh * 0.6 + (out * math.cos(th) + Z * math.sin(th)) * (R * math.cos(ph)) + Y * (math.sin(ph) * R * 1.12)))
                rows.append(row)
            skin(bm, rows, closed=False); paint(bm, rows[-1], 'GoldPale'); paint(bm, rows[0], 'GoldDeep')
            obj(f'SM_King_Shoulder{S}{k}', bm, 'Gold', W, subsurf=1, thick=0.008)
        bm = nbm(); n = (out * math.cos(rad(62)) + Z * math.sin(rad(62))); add_rosette(bm, C + n * 0.118, n, 0.042, heart='Lapis')
        add_rosette(bm, Vector((sx * 0.15, -0.118, 1.535)), Vector((sx * 0.3, -1, 0.25)), 0.036, heart='Carnelian')
        obj(f'SM_King_ShoulderSign{S}', bm, 'Gold', W, smooth_=False)

        arm_pieces(S, a, d, sx, w_arm(S))

        # ---- his legs: dark under the gold; a plate on each thigh, a knee with a rosette, a greave, a boot with its toe turned up ----
        lx = 0.105 * sx; W = w_leg(S)
        tube(f'SM_King_Thigh{S}', [Vector((lx, 0, 1.04)), Vector((lx, -0.005, 0.8)), Vector((lx, -0.005, 0.56)), Vector((lx, 0.005, 0.45))], [0.092, 0.084, 0.064, 0.058], 'Dark', W, 10, 1)
        bm = nbm(); rows = []
        for z, r_ in ((0.94, 0.098), (0.8, 0.092), (0.66, 0.078), (0.6, 0.072)):
            rows.append([bm.verts.new(Vector((lx + math.sin(t) * r_, -0.005 - math.cos(t) * r_, z))) for t in (rad(-105 + 210 * k / 8) for k in range(9))])
        skin(bm, rows, closed=False); paint(bm, rows[-1] + rows[0], 'GoldPale')
        add_ball(bm, Vector((lx, -0.03, 0.555)), 0.072, (1, 1, 1.05), None, (10, 6))
        add_rosette(bm, Vector((lx, -0.1, 0.555)), -Y, 0.034, heart='Lapis')
        rr = add_tube(bm, [Vector((lx, 0.0, 0.5)), Vector((lx, 0.012, 0.4)), Vector((lx, 0.016, 0.26)), Vector((lx, 0.014, 0.15)), Vector((lx, 0.014, 0.125))], [0.064, 0.07, 0.058, 0.05, 0.054], 12)
        paint(bm, rr[-1] + rr[0], 'GoldPale')
        add_tube(bm, [Vector((lx, -0.058, 0.49)), Vector((lx, -0.06, 0.38)), Vector((lx, -0.045, 0.25)), Vector((lx, -0.038, 0.15))], [0.011, 0.012, 0.01, 0.008], 6, tint='Lapis')
        add_tube(bm, [Vector((lx, 0.035, 0.15)), Vector((lx, 0.025, 0.1)), Vector((lx * 1.01, -0.06, 0.055)), Vector((lx * 1.02, -0.15, 0.045)), Vector((lx * 1.02, -0.205, 0.075)), Vector((lx * 1.02, -0.212, 0.125))], [0.054, 0.056, 0.052, 0.04, 0.02, 0.006], 10)
        obj(f'SM_King_Leg{S}', bm, 'Gold', W, thick=0.006)
        bm = nbm(); add_tube(bm, [Vector((lx, 0.045, 0.02)), Vector((lx * 1.01, -0.06, 0.016)), Vector((lx * 1.02, -0.16, 0.02))], [0.046, 0.05, 0.036], 10, flat=0.3, side=X)
        obj(f'SM_King_Sole{S}', bm, 'Sole', one(f'{S}Foot'))
        bm = nbm()
        for sd in (1, -1): add_tube(bm, [Vector((lx + sd * 0.052, 0.012, 0.44)), Vector((lx + sd * 0.047, 0.016, 0.3)), Vector((lx + sd * 0.042, 0.014, 0.18))], 0.004, 5)
        obj(f'SM_King_LegLine{S}', bm, 'Light', W)

    # ---- his other arms ----
    for key, (a, d) in XARM.items(): arm_pieces(key, a, d, 1 if key.endswith('L') else -1, w_xarm(key), socket=True)

    # ---- his belt: wide, gold, a rosette at its clasp ----
    bm = nbm(); N = 28
    rings = [ring(bm, Vector((0, 0, z)), X, Y, rx, ry, N) for z, rx, ry in ((1.1, 0.178, 0.127), (1.092, 0.19, 0.138), (1.03, 0.196, 0.143), (1.022, 0.186, 0.134))]
    skin(bm, rings); paint(bm, rings[1], 'GoldPale'); paint(bm, rings[2], 'GoldPale')
    for j in range(14):
        a = 2 * math.pi * (j + 0.5) / 14; add_ball(bm, Vector((math.cos(a) * 0.193, math.sin(a) * 0.1405, 1.061)), 0.013, (1, 1, 1), None, (6, 4), 'Lapis')
    add_rosette(bm, Vector((0, -0.141, 1.061)), -Y, 0.058, heart='Carnelian')
    obj('SM_King_Belt', bm, 'Gold', one('Hips'))

    # ---- his skirt: wool, long, open before him; rows of tufts over it, gold at their points ----
    bm = nbm(); rows = []; NK = 33
    for z in (1.04, 0.92, 0.78, 0.64, 0.5, 0.36, 0.24, 0.15):
        rows.append([bm.verts.new(skirt_at(A0 + (2 * math.pi - 2 * A0) * k / (NK - 1), z) + Vector((0, 0, 0.012 * math.sin(k * 1.7) if z < 0.2 else 0))) for k in range(NK)])
    skin(bm, rows, closed=False); paint(bm, rows[-1], 'Gold'); paint(bm, [r[0] for r in rows] + [r[-1] for r in rows], 'Gold')
    obj('SM_King_Skirt', bm, 'Wool', w_skirt, subsurf=1, thick=0.012)
    bm = nbm(); NT = 20
    for r_, zt in enumerate((1.03, 0.86, 0.69, 0.52, 0.35)):
        for j in range(NT):
            a = A0 + 0.04 + (2 * math.pi - 2 * A0 - 0.08) * (j + 0.5 * (r_ % 2)) / (NT - 0.5); da = (2 * math.pi - 2 * A0) / NT * 0.5
            vs = [bm.verts.new(skirt_at(a - da, zt, 1.02)), bm.verts.new(skirt_at(a + da, zt, 1.02)), bm.verts.new(skirt_at(a + da * 1.05, zt - 0.12, 1.07)), bm.verts.new(skirt_at(a, zt - 0.215, 1.075)), bm.verts.new(skirt_at(a - da * 1.05, zt - 0.12, 1.07))]
            vm = bm.verts.new(skirt_at(a, zt - 0.1, 1.085))
            for p_, q_ in zip(vs, vs[1:] + vs[:1]): bm.faces.new((p_, q_, vm))
            paint(bm, vs[3:4], 'Gold'); paint(bm, vs[:2], 'Wool')
    obj('SM_King_Tufts', bm, 'Ivory', w_skirt, smooth_=False)
    # (the apron hung between: lapis, bordered with gold, three rosettes down it, a fringe)
    bm = nbm(); rows = []
    for z in (1.03, 0.92, 0.8, 0.7, 0.6, 0.5, 0.42, 0.38):
        w = 0.085 - 0.012 * (1.03 - z); c = apron_at(max(z, 0.42)); c.z = z
        rows.append([bm.verts.new(c + X * (w * (k / 4 * 2 - 1)) + Y * 0.012 * abs(k / 2 - 1) ** 2) for k in range(5)])
    skin(bm, rows, closed=False); paint(bm, [r[0] for r in rows] + [r[-1] for r in rows] + rows[-2], 'Gold'); paint(bm, rows[-1], 'GoldPale')
    for z in (0.9, 0.72, 0.55): c = apron_at(z); add_rosette(bm, c - Y * 0.004, -Y + Z * 0.1, 0.03, heart='Carnelian')
    for k in range(7): c = apron_at(0.42); add_ball(bm, Vector((0.066 * (k / 3 - 1), c.y, 0.355)), 0.009, (1, 1, 2.6), None, (6, 4), 'Gold')
    obj('SM_King_Apron', bm, 'Apron', w_apron, thick=0.008)

    # ---- his mantle: lapis sewn with stars of gold, a border and a fringe of gold; from his shoulders to his heels ----
    bm = nbm(); rows = []; NC = 29; zs = (1.585, 1.52, 1.42, 1.3, 1.18, 1.06, 0.94, 0.82, 0.7, 0.58, 0.46, 0.36, 0.29, 0.25, 0.2, 0.14)
    for i, z in enumerate(zs):
        row = []
        for k in range(NC):
            a = rad(-84 + 168 * k / (NC - 1)); p = cloak_at(a, min(z, 1.56)); p.z = z
            if z > 1.56: p.y -= 0.03; p.x *= 0.93
            p += Vector((0, 0.014 * math.sin(k * 1.9 + i * 0.7) * min(1, i / 3), 0))
            v = bm.verts.new(p); row.append(v)
            if k < 2 or k > NC - 3 or i >= len(zs) - 2: paint(bm, [v], 'Gold')
            elif k == 2 or k == NC - 3 or i == len(zs) - 3: paint(bm, [v], 'LapisDeep')
        rows.append(row)
    skin(bm, rows, closed=False)
    obj('SM_King_Mantle', bm, 'Mantle', w_cloak, subsurf=1, thick=0.012)
    # (its stars: of eight points, sewn on)
    bm = nbm()
    for i, z in enumerate((1.4, 1.2, 1.0, 0.8, 0.6, 0.42)):
        nk = 5 + i // 2
        for k in range(nk):
            a = rad(-62 + 124 * (k + 0.5 * (i % 2)) / (nk - 0.5 if i % 2 == 0 else nk)); a = max(rad(-66), min(rad(66), a)); c = cloak_at(a, z)
            n, ax, ay = frame(Vector((math.sin(a), math.cos(a), 0.12))); c = c + n * 0.016; r_ = 0.022 + 0.012 * random.random(); vm = bm.verts.new(c + n * 0.004); vs = []
            for q in range(16):
                t = 2 * math.pi * q / 16; rr = r_ * (1.0 if q % 4 == 0 else 0.62 if q % 2 == 0 else 0.26); vs.append(bm.verts.new(c + (ax * math.cos(t) + ay * math.sin(t)) * rr))
            for p_, q_ in zip(vs, vs[1:] + vs[:1]): bm.faces.new((p_, q_, vm))
            paint(bm, [vm], 'GoldPale')
    obj('SM_King_Stars', bm, 'Gold', w_cloak, smooth_=False)
    bm = nbm()
    for k in range(24):
        a = rad(-82 + 164 * k / 23); p = cloak_at(a, 0.14); add_ball(bm, p - Z * 0.03, 0.011, (1, 1, 2.8), None, (6, 4))
    obj('SM_King_Fringe', bm, 'Gold', w_cloak)


# =========================================================================================== his bones, in Blender; and out, for the game
conv = lambda v: (v[0], v[2], -v[1])
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)


def gather(pieces, weighted):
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
        if weighted:
            I = np.zeros((nv, 4), dtype=np.int64); Wt = np.zeros((nv, 4)); gname = [g.name for g in o.vertex_groups]
            for v in me.vertices:
                g = sorted(((x.weight, INDEX[gname[x.group]]) for x in v.groups if x.weight > 0), reverse=True)[:4] or [(1.0, INDEX['Chest'])]
                for j, (w_, i_) in enumerate(g): I[v.index, j] = i_; Wt[v.index, j] = w_
            Wt /= Wt.sum(1, keepdims=True); bi.append(I); bw.append(Wt)
        t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t)
        tris.append(t.reshape(-1, 3) + base); base += nv; eo.to_mesh_clear()
        for m in off: m.show_viewport = True
    return [np.concatenate(a) if a else None for a in (pos, nrm, colr, kind, bi, bw, tris)]


def write_body():
    ad = bpy.data.armatures.new('ARM_King'); arm = bpy.data.objects.new('ARM_King', ad); col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for name, head, tail, parent in BONES:
        b = ad.edit_bones.new(name); b.head = head; b.tail = tail
        if parent: b.parent = ad.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for name, kind_ in SPRING.items(): ad.bones[name]['spring'] = kind_
    SPRINGS = {'hair': {'stiffness': 0.55, 'drag': 0.35, 'gravity': 0.8, 'radius': 0.016}, 'cloth': {'stiffness': 0.28, 'drag': 0.6, 'gravity': 1.0, 'radius': 0.02}}
    ad['springs'] = json.dumps(SPRINGS); arm.show_in_front = True
    for o, _ in PIECES:
        m = o.modifiers.new('Bones', 'ARMATURE'); m.object = arm
        o.modifiers.move(len(o.modifiers) - 1, 0)
    joints = [{'name': n, 'parent': INDEX[p] if p else -1, 'head': [round(x, 5) for x in conv(h)], 'tail': [round(x, 5) for x in conv(t)], **({'spring': SPRING[n]} if n in SPRING else {})} for n, h, t, p in BONES]
    ad.pose_position = 'REST'; bpy.context.view_layer.update()
    pos, nrm, colr, kind, bi, bw, tris = gather(PIECES, True)
    ad.pose_position = 'POSE'; bpy.context.view_layer.update()
    N, T = len(pos), len(tris)
    w8 = np.round(bw * 255).astype(np.int64); w8[:, 0] += 255 - w8.sum(1)
    blobs = [pos.astype('<f4').tobytes(),
             np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((N, 1), np.uint8)], 1).tobytes(),
             np.concatenate([colr.astype(np.uint8), kind.astype(np.uint8)[:, None]], 1).tobytes(),
             np.zeros((N, 2), '<u2').tobytes(), bi.astype(np.uint8).tobytes(), w8.astype(np.uint8).tobytes(), tris.astype('<u2' if N < 65536 else '<u4').tobytes()]
    blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
    head = {'verts': N, 'tris': T, 'index': 16 if N < 65536 else 32, 'joints': joints, 'springs': SPRINGS, 'tall': 2.27, 'ankle': 0.105,
            'arrays': ['position', 'normal', 'colour', 'uv', 'bones', 'weights', 'index'], 'sizes': [len(b) for b in blobs]}
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    os.makedirs(MODELS, exist_ok=True)
    with open(os.path.join(MODELS, 'king.bin'), 'wb') as f:
        f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
    print('king.bin', N, 'points', T, 'triangles', len(joints), 'joints', round(os.path.getsize(os.path.join(MODELS, 'king.bin')) / 1e3), 'kB')


# =========================================================================================== what he holds, and what his treasury throws
def blade_run(bm, pts, widths, thick, edge='GoldPale', body=None):
    """A blade along a path in the plane of y and z: at each place its edge, its two faces and its back."""
    rows = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); n = Vector((0, t.z, -t.y)); w = widths[i]; th = thick[i] if hasattr(thick, '__len__') else thick
        row = [bm.verts.new(p + n * w * 0.5), bm.verts.new(p + X * th * 0.5), bm.verts.new(p - n * w * 0.5), bm.verts.new(p - X * th * 0.5)]
        paint(bm, [row[0], row[2]], edge)
        if body: paint(bm, [row[1], row[3]], body)
        rows.append(row)
    skin(bm, rows, cap0=True, cap1=True)
    return rows


def write_prop(name, pieces, tip, foot):
    pos, nrm, colr, kind, _, _, tris = gather(pieces, False); N = len(pos)
    cc = np.concatenate([colr.astype(np.uint8), kind.astype(np.uint8)[:, None]], 1)
    blobs = [pos.astype('<f4').tobytes(), np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((N, 1), np.uint8)], 1).tobytes(), cc.tobytes(), tris.astype('<u2').tobytes()]
    blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
    head = json.dumps({'verts': N, 'tris': len(tris), 'tip': round(tip, 4), 'foot': round(foot, 4), 'arrays': ['position', 'normal', 'colour', 'index'], 'sizes': [len(b) for b in blobs]}, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    with open(os.path.join(MODELS, name), 'wb') as f:
        f.write(b'LIZB' + struct.pack('<I', len(head)) + head + b''.join(blobs))
    print(name, N, 'points', len(tris), 'triangles')


def hilt(bm, z0, z1, r=0.019):
    """A grip bound in lapis and gold, a rosette for its pommel."""
    n = 6
    for k in range(n):
        a = lerp(z0, z1, k / n); b = lerp(z0, z1, (k + 1) / n)
        add_tube(bm, [Vector((0, 0, a)), Vector((0, 0, b - 0.004))], [r, r * 1.06], 8, tint='Lapis' if k % 2 else 'GoldDeep')
    add_ball(bm, Vector((0, 0, z0 - 0.02)), 0.03, (1, 0.7, 1), None, (8, 5))
    add_rosette(bm, Vector((0, -0.021, z0 - 0.02)), -Y, 0.026, heart='Carnelian'); add_rosette(bm, Vector((0, 0.021, z0 - 0.02)), Y, 0.026, heart='Carnelian')


def build_arms():
    made = {}
    def piece(key, bm, mat='Gold', smooth_=False, x=0.0):
        keep = made.setdefault(key, [])
        obj(f'SM_King_{key}_{len(keep)}', bm, mat, None, smooth_=smooth_, keep=keep, at=(x, -0.6, 1.0))
    # ---- his own: a great sickle-sword. A long grip for two hands; a straight length of blade; then the sickle, its edge outward, a line of light down each face ----
    x = -1.0; bm = nbm(); hilt(bm, -0.2, 0.2, 0.02)
    for sy in (1, -1): add_tube(bm, [Vector((0, 0, 0.21)), Vector((0, sy * 0.06, 0.235)), Vector((0, sy * 0.1, 0.3)), Vector((0, sy * 0.085, 0.36))], [0.024, 0.02, 0.013, 0.004], 7)
    add_rosette(bm, Vector((-0.02, 0, 0.235)), -X, 0.034, heart='Lapis'); add_rosette(bm, Vector((0.02, 0, 0.235)), X, 0.034, heart='Lapis')
    piece('blade', bm, x=x)
    cl = [Vector((0, 0, 0.24)), Vector((0, 0, 0.5)), Vector((0, -0.012, 0.7)), Vector((0, -0.075, 0.9)), Vector((0, -0.15, 1.1)), Vector((0, -0.185, 1.3)), Vector((0, -0.14, 1.5)), Vector((0, -0.03, 1.66)), Vector((0, 0.09, 1.75))]
    bm = nbm(); blade_run(bm, cl, [0.06, 0.066, 0.078, 0.1, 0.118, 0.12, 0.105, 0.07, 0.006], [0.02, 0.02, 0.02, 0.02, 0.018, 0.016, 0.014, 0.01, 0.003])
    piece('blade', bm, x=x)
    bm = nbm()
    for sx in (1, -1): add_tube(bm, [p + X * sx * 0.0085 for p in cl[1:-1]], 0.0055, 5)
    piece('blade', bm, 'Light', True, x)
    # ---- 0: a sword, straight, leaf-bladed ----
    x = -0.55; bm = nbm(); hilt(bm, -0.62, -0.42, 0.017)
    blade_run(bm, [Vector((0, -0.16, -0.4)), Vector((0, 0, -0.41)), Vector((0, 0.16, -0.4))], [0.035, 0.05, 0.035], 0.03, body='GoldDeep')
    blade_run(bm, [Vector((0, 0, -0.4)), Vector((0, 0, -0.1)), Vector((0, 0, 0.25)), Vector((0, 0, 0.5)), Vector((0, 0, 0.66))], [0.07, 0.085, 0.1, 0.07, 0.004], [0.018, 0.016, 0.013, 0.009, 0.003])
    piece('arm0', bm, x=x)
    bm = nbm()
    for sx in (1, -1): add_tube(bm, [Vector((sx * 0.0075, 0, -0.36)), Vector((sx * 0.0065, 0, 0.3))], 0.0045, 5)
    piece('arm0', bm, 'Light', True, x)
    # ---- 1: a spear: a long shaft, bound; a leaf of a head, a collar of lapis, a tassel ----
    x = -0.2; bm = nbm(); add_tube(bm, [Vector((0, 0, -1.1)), Vector((0, 0, 0.55))], [0.016, 0.018], 8, tint='GoldDeep')
    for k in range(5): add_tube(bm, [Vector((0, 0, -0.9 + k * 0.3)), Vector((0, 0, -0.86 + k * 0.3))], 0.022, 8, tint='Lapis' if k % 2 else 'GoldPale')
    add_tube(bm, [Vector((0, 0, -1.1)), Vector((0, 0, -1.2))], [0.024, 0.004], 8)
    add_ball(bm, Vector((0, 0, 0.56)), 0.034, (1, 1, 0.8), None, (8, 5), 'Lapis')
    blade_run(bm, [Vector((0, 0, 0.58)), Vector((0, 0, 0.72)), Vector((0, 0, 0.95)), Vector((0, 0, 1.2))], [0.05, 0.13, 0.085, 0.004], [0.03, 0.022, 0.014, 0.003])
    for k in range(6): a = k * math.pi / 3; add_ball(bm, Vector((math.cos(a) * 0.028, math.sin(a) * 0.028, 0.48)), 0.011, (1, 1, 3.4), None, (5, 4), 'Carnelian')
    piece('arm1', bm, x=x)
    bm = nbm()
    for sx in (1, -1): add_tube(bm, [Vector((sx * 0.012, 0, 0.66)), Vector((sx * 0.007, 0, 1.02))], 0.0045, 5)
    piece('arm1', bm, 'Light', True, x)
    # ---- 2: an axe: a crescent of a blade held to its shaft at three places ----
    x = 0.2; bm = nbm(); add_tube(bm, [Vector((0, 0, -0.75)), Vector((0, 0, 0.62))], [0.018, 0.02], 8, tint='GoldDeep')
    for z in (-0.72, -0.4, 0.2, 0.42, 0.62): add_tube(bm, [Vector((0, 0, z - 0.02)), Vector((0, 0, z + 0.02))], 0.025, 8, tint='GoldPale')
    arc = [Vector((0, -0.06 - 0.2 * math.sin(math.pi * t), lerp(0.1, 0.72, t))) for t in (k / 8 for k in range(9))]
    blade_run(bm, arc, [0.03 + 0.11 * math.sin(math.pi * k / 8) for k in range(9)], 0.014)
    for z in (0.2, 0.42, 0.62): add_tube(bm, [Vector((0, 0, z)), Vector((0, -0.13, z))], 0.013, 6)
    add_tube(bm, [Vector((0, 0, 0.62)), Vector((0, 0, 0.8))], [0.022, 0.003], 8)
    add_rosette(bm, Vector((-0.02, -0.16, 0.42)), -X, 0.04, heart='Carnelian'); add_rosette(bm, Vector((0.02, -0.16, 0.42)), X, 0.04, heart='Carnelian')
    piece('arm2', bm, x=x)
    # ---- 3: a mace: the oldest of a king's arms: a head of stone, ribbed with gold, studded ----
    x = 0.55; bm = nbm(); add_tube(bm, [Vector((0, 0, -0.6)), Vector((0, 0, 0.42))], [0.019, 0.022], 8, tint='GoldDeep')
    for z in (-0.58, -0.3, 0.0, 0.3): add_tube(bm, [Vector((0, 0, z - 0.02)), Vector((0, 0, z + 0.02))], 0.026, 8, tint='Lapis')
    add_ball(bm, Vector((0, 0, 0.56)), 0.125, (1, 1, 1.15), None, (12, 8), 'Lapis')
    for k in range(8):
        a = k * math.pi / 4; d = Vector((math.cos(a), math.sin(a), 0))
        add_tube(bm, [d * 0.06 + Z * 0.43, d * 0.128 + Z * 0.5, d * 0.134 + Z * 0.56, d * 0.128 + Z * 0.62, d * 0.06 + Z * 0.695], [0.012, 0.016, 0.018, 0.016, 0.012], 5)
        add_tube(bm, [d * 0.13 + Z * 0.56, d * 0.185 + Z * 0.56], [0.016, 0.003], 5, tint='GoldPale')
    add_tube(bm, [Vector((0, 0, 0.68)), Vector((0, 0, 0.82))], [0.03, 0.004], 8); add_ball(bm, Vector((0, 0, -0.63)), 0.034, seg=(8, 5))
    piece('arm3', bm, smooth_=True, x=x)
    # ---- 4: a sickle-sword, the lesser kind ----
    x = 0.9; bm = nbm(); hilt(bm, -0.55, -0.38, 0.016)
    cl = [Vector((0, 0, -0.37)), Vector((0, 0, -0.1)), Vector((0, -0.04, 0.12)), Vector((0, -0.12, 0.32)), Vector((0, -0.14, 0.5)), Vector((0, -0.07, 0.66)), Vector((0, 0.05, 0.76))]
    blade_run(bm, cl, [0.045, 0.05, 0.07, 0.09, 0.09, 0.065, 0.005], [0.016, 0.016, 0.015, 0.013, 0.011, 0.008, 0.003])
    piece('arm4', bm, x=x)
    bm = nbm()
    for sx in (1, -1): add_tube(bm, [p + X * sx * 0.007 for p in cl[1:-1]], 0.0042, 5)
    piece('arm4', bm, 'Light', True, x)
    # ---- 5: a great lance: heavy, barbed, winged below its head ----
    x = 1.25; bm = nbm(); add_tube(bm, [Vector((0, 0, -1.3)), Vector((0, 0, 0.5))], [0.024, 0.028], 8, tint='GoldDeep')
    for k in range(4): add_tube(bm, [Vector((0, 0, -1.05 + k * 0.42)), Vector((0, 0, -0.98 + k * 0.42))], 0.034, 8, tint='GoldPale' if k % 2 else 'Lapis')
    add_tube(bm, [Vector((0, 0, -1.3)), Vector((0, 0, -1.48))], [0.036, 0.004], 8)
    blade_run(bm, [Vector((0, 0, 0.5)), Vector((0, 0, 0.66)), Vector((0, 0, 0.9)), Vector((0, 0, 1.3)), Vector((0, 0, 1.62))], [0.07, 0.26, 0.2, 0.13, 0.005], [0.05, 0.036, 0.026, 0.016, 0.004])
    for sy in (1, -1):
        blade_run(bm, [Vector((0, sy * 0.03, 0.44)), Vector((0, sy * 0.15, 0.36)), Vector((0, sy * 0.25, 0.2))], [0.08, 0.06, 0.004], 0.012)
    add_rosette(bm, Vector((-0.03, 0, 0.6)), -X, 0.05, heart='Carnelian'); add_rosette(bm, Vector((0.03, 0, 0.6)), X, 0.05, heart='Carnelian')
    piece('arm5', bm, x=x)
    bm = nbm()
    for sx in (1, -1): add_tube(bm, [Vector((sx * 0.02, 0, 0.72)), Vector((sx * 0.011, 0, 1.36))], 0.006, 5)
    piece('arm5', bm, 'Light', True, x)
    # ---- his bow: horn and gold, its ends turned back; its string a line of light ----
    x = 1.7; bm = nbm(); pts = []; radii = []
    for k in range(17):
        t = k / 8 - 1; pts.append(Vector((0, -0.2 * (1 - t * t) + 0.16 * abs(t) ** 4, t * 0.8))); radii.append(0.024 * (1 - 0.72 * abs(t) ** 1.5))
    add_tube(bm, pts, radii, 8)
    for z in (-0.1, -0.05, 0.05, 0.1): add_tube(bm, [Vector((0, -0.2, z - 0.016)), Vector((0, -0.2, z + 0.016))], 0.029, 8, tint='Lapis')
    for z in (-0.5, 0.5): add_tube(bm, [Vector((0, pts[2 if z < 0 else 14].y * 0 - 0.2 * (1 - (z / 0.8) ** 2) + 0.16 * abs(z / 0.8) ** 4, z - 0.02)), Vector((0, -0.2 * (1 - (z / 0.8) ** 2) + 0.16 * abs(z / 0.8) ** 4, z + 0.02))], 0.024, 8, tint='GoldPale')
    add_rosette(bm, Vector((-0.026, -0.2, 0)), -X, 0.034, heart='Carnelian'); add_rosette(bm, Vector((0.026, -0.2, 0)), X, 0.034, heart='Carnelian')
    piece('bow', bm, smooth_=True, x=x)
    bm = nbm(); add_tube(bm, [pts[0], pts[-1]], 0.0045, 5); piece('bow', bm, 'Light', True, x)
    # ---- his shield: round, domed, gold; a ring of lapis, his rosette at its heart, studs round its rim ----
    x = 2.2; bm = nbm(); rings = []
    for r_, y in ((0.0, -0.1), (0.1, -0.096), (0.24, -0.078), (0.36, -0.045), (0.43, -0.012), (0.45, 0.0), (0.43, 0.012)):
        rings.append(ring(bm, Vector((0, y, 0)), X, Z, max(r_, 0.001), max(r_, 0.001), 28))
    skin(bm, rings); paint(bm, rings[4] + rings[5] + rings[6], 'GoldPale'); paint(bm, rings[3], 'Lapis')
    add_rosette(bm, Vector((0, -0.1, 0)), -Y, 0.15, heart='Carnelian')
    for k in range(12): a = k * math.pi / 6; add_ball(bm, Vector((math.cos(a) * 0.395, -0.03, math.sin(a) * 0.395)), 0.02, seg=(6, 4), tint='GoldPale')
    piece('shield', bm, smooth_=True, x=x)
    # ---- the tablet: clay gone to gold, framed; rows of wedge-writing on it, alight ----
    x = 2.8; bm = nbm(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * 0.27, v.co.y * 0.036, v.co.z * 0.37))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.01, segments=1, affect='EDGES'); paint(bm, [v for v in bm.verts if abs(v.co.x) > 0.12 or abs(v.co.z) > 0.17], 'GoldPale')
    piece('tablet', bm, x=x)
    bm = nbm()
    for r_ in range(7):
        for k in range(5):
            c = Vector((-0.09 + k * 0.045 + 0.008 * math.sin(r_ * 3.1 + k), -0.021, 0.135 - r_ * 0.045)); w = 0.013
            v0 = bm.verts.new(c + Vector((-w, 0, w))); v1 = bm.verts.new(c + Vector((w, 0, w))); v2 = bm.verts.new(c + Vector((0, 0, -w * 0.6))); bm.faces.new((v0, v1, v2))
            v3 = bm.verts.new(c + Vector((-0.002, 0, -w * 0.5))); v4 = bm.verts.new(c + Vector((0.002, 0, -w * 0.5))); v5 = bm.verts.new(c + Vector((0, 0, -w * 1.9))); bm.faces.new((v3, v4, v5))
    piece('tablet', bm, 'Light', False, x)
    # (out: each lying along the game's y; written where it was made, then stood beside him to be looked at)
    ENDS = {'blade': (1.75, -0.25), 'arm0': (0.66, -0.67), 'arm1': (1.2, -1.2), 'arm2': (0.8, -0.75), 'arm3': (0.82, -0.66), 'arm4': (0.76, -0.6), 'arm5': (1.62, -1.48), 'bow': (0.8, -0.8), 'shield': (0.45, -0.45), 'tablet': (0.185, -0.185)}
    for key, keep in made.items():
        where = [o.location.copy() for o, _ in keep]
        for o, _ in keep: o.location = (0, 0, 0)
        bpy.context.view_layer.update()
        write_prop(f'king-{key}.bin', keep, *ENDS[key])
        for (o, _), w in zip(keep, where): o.location = w


if SECTION in ('all', 'body'):
    build_body(); write_body()
if SECTION in ('all', 'arms'):
    build_arms()
print('king:', len(PIECES), 'pieces,', len(BONES), 'bones')
