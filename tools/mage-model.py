# The wizard one plays, made in Blender and brought out for the game: a wandering sorcerer for a dark fantasy, plain
# and worn. A deep pointed hood, nothing seen under it but two pale lights, its point fallen down his back; a wrap
# drawn up over his mouth, its end long down his back; a short torn mantle on his shoulders; a cloak down his back,
# torn to tongues; a long robe, torn at its hem, belted, a strap across him, a pouch and a book; wide sleeves, his
# forearms bound in strips; and, beside him, his staff: crooked wood, forked, a shard of pale crystal in the fork.
#
#   exec in Blender with blender/mage.blend open. It makes 'SM_Mage_*' (collection COL_Mage) as he stands to be
#   skinned, his arms out and down; 'ARM_Mage', his bones, named as the game names them, with chains of small bones for
#   what swings of itself (his robe below the belt, his cloak, the end of his wrap, the point of his hood: each marked
#   'cloth' or 'hair'); every piece weighted to them; and writes
#     public/models/mage.bin        'LIZ1', as Lize is written (tools/lize-export.py; src/lize-body.js reads both)
#     public/models/mage-staff.bin  'LIZB', as her bident is: it lies along y, held at 0, its crystal up
#     shots/mage-model-*.png        pictures of him
import bpy, bmesh, math, os, random, json, struct
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
SHOTS, MODELS = os.path.join(ROOT, 'shots'), os.path.join(ROOT, 'public', 'models')
random.seed(7)
lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
# (what he is made of: ink-blue cloth gone grey, a paler mantle, a wrap of dull linen, dark leather, strips of linen,
# brass gone dull, dark wood, the dark under his hood, and the one cold light he carries)
HEX = {'Robe': '#171a24', 'Mantle': '#20242f', 'Hood': '#191c27', 'Wrap': '#4d483f', 'Leather': '#2a1f19', 'Linen': '#857b66', 'Brass': '#7d6a3c', 'Wood': '#241b15', 'Dark': '#020203', 'Light': '#8fd0ff', 'Legs': '#111319'}
# (the game's stuffs: 1 cloth, 3 leather, 4 metal, 6 what gives light of itself, 7 the crystal, lit with the spell in hand)
CLOTH, LEATHER, METAL, GLOW, CRYSTAL = 1, 3, 4, 6, 7
STUFF = {'Robe': CLOTH, 'Mantle': CLOTH, 'Hood': CLOTH, 'Wrap': CLOTH, 'Leather': LEATHER, 'Linen': CLOTH, 'Brass': METAL, 'Wood': LEATHER, 'Dark': CLOTH, 'Light': GLOW, 'Legs': CLOTH}

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.armatures):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)
col = bpy.data.collections.get('COL_Mage') or bpy.data.collections.new('COL_Mage')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1.0, max(0.0, (x - a) / (b - a))))


def material(name, colour, rough=0.9, glow=0.0, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    c = tuple(lin(x) for x in colour)
    bs.inputs['Base Color'].default_value = (*c, 1); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if glow:
        bs.inputs['Emission Color'].default_value = (*c, 1); bs.inputs['Emission Strength'].default_value = glow
    return m


MAT = {k: material('MAT_Mage_' + k, rgb(h), 0.45 if k == 'Brass' else 0.75 if k in ('Leather', 'Wood') else 0.95, 3.2 if k == 'Light' else 0, 0.8 if k == 'Brass' else 0) for k, h in HEX.items()}

# =========================================================================================== his bones
A_DIR = Vector((math.sin(math.radians(40)), 0, -math.cos(math.radians(40))))
HEAD = Vector((0, -0.01, 1.655))
BONES = [('Hips', (0, 0, 1.0), (0, 0, 1.12), None), ('Spine', (0, 0, 1.12), (0, 0, 1.28), 'Hips'), ('Chest', (0, 0, 1.28), (0, 0, 1.5), 'Spine'), ('Neck', (0, 0, 1.5), (0, 0, 1.58), 'Chest'), ('Head', (0, 0, 1.58), (0, 0, 1.82), 'Neck')]
ARM = {}
for S, sx in (('L', 1), ('R', -1)):
    d = Vector((A_DIR.x * sx, 0, A_DIR.z)); a = Vector((0.172 * sx, 0, 1.43)); f = a + d * 0.29; h = f + d * 0.27
    ARM[S] = (a, d)
    BONES += [(f'{S}Clav', (0.03 * sx, 0, 1.46), tuple(a), 'Chest'), (f'{S}Arm', tuple(a), tuple(f), f'{S}Clav'), (f'{S}Fore', tuple(f), tuple(h), f'{S}Arm'), (f'{S}Hand', tuple(h), tuple(h + d * 0.11), f'{S}Fore'),
              (f'{S}UpLeg', (0.085 * sx, 0, 0.96), (0.085 * sx, -0.005, 0.52), 'Hips'), (f'{S}Leg', (0.085 * sx, -0.005, 0.52), (0.085 * sx, 0.015, 0.09), f'{S}UpLeg'), (f'{S}Foot', (0.085 * sx, 0.015, 0.09), (0.085 * sx, -0.13, 0.02), f'{S}Leg')]
# (the robe from the shoulders down: how wide and deep it is at each height, and how far forward)
ROBE = [(1.5, 0.095, 0.08, 0), (1.46, 0.185, 0.108, 0), (1.34, 0.18, 0.122, -0.006), (1.2, 0.158, 0.114, -0.004), (1.07, 0.146, 0.108, 0), (0.94, 0.17, 0.128, 0), (0.7, 0.2, 0.16, 0.004), (0.45, 0.235, 0.195, 0.008), (0.26, 0.27, 0.23, 0.012), (0.1, 0.285, 0.243, 0.012)]
rz = [r[0] for r in ROBE][::-1]
robe_at = lambda a, z, k=1.0: Vector((math.sin(a) * float(np.interp(z, rz, [r[1] for r in ROBE][::-1])) * k, float(np.interp(z, rz, [r[3] for r in ROBE][::-1])) - math.cos(a) * float(np.interp(z, rz, [r[2] for r in ROBE][::-1])) * k, z))
cloak_r = lambda z: (0.2 + 0.11 * (1.4 - z), 0.135 + 0.15 * (1.4 - z))
cloak_at = lambda a, z: Vector((math.sin(a) * cloak_r(z)[0], 0.004 + math.cos(a) * cloak_r(z)[1], z))
# ---- what swings: the robe below the belt in strips round him; the cloak in strips across his back; the end of his wrap; the point of his hood ----
NSK, SK_LV = 10, [0.9, 0.66, 0.42, 0.18]
NCP, CP_LV, CP_ANG = 5, [1.38, 1.16, 0.94, 0.72, 0.5], [-56, -28, 0, 28, 56]
WRAP_PTS = [Vector((0.06, 0.1, 1.5)), Vector((0.075, 0.158, 1.41)), Vector((0.09, 0.178, 1.25)), Vector((0.1, 0.208, 1.05)), Vector((0.115, 0.255, 0.78))]
TIP_PTS = [HEAD + Vector((0, 0.14, -0.035)), HEAD + Vector((0, 0.178, -0.12)), HEAD + Vector((0, 0.196, -0.215)), HEAD + Vector((0, 0.202, -0.31))]
SPRING = {}
for i in range(NSK):
    for j in range(3):
        a = 2 * math.pi * i / NSK
        BONES.append((f'skirt{i}_{j}', tuple(robe_at(a, SK_LV[j], 0.96)), tuple(robe_at(a, SK_LV[j + 1], 0.96)), f'skirt{i}_{j - 1}' if j else 'Hips')); SPRING[f'skirt{i}_{j}'] = 'cloth'
for i in range(NCP):
    for j in range(4):
        a = math.radians(CP_ANG[i])
        BONES.append((f'cape{i}_{j}', tuple(cloak_at(a, CP_LV[j])), tuple(cloak_at(a, CP_LV[j + 1])), f'cape{i}_{j - 1}' if j else 'Chest')); SPRING[f'cape{i}_{j}'] = 'cloth'
for j in range(4):
    BONES.append((f'hair0_{j}', tuple(WRAP_PTS[j]), tuple(WRAP_PTS[j + 1]), f'hair0_{j - 1}' if j else 'Neck')); SPRING[f'hair0_{j}'] = 'hair'
for j in range(3):
    BONES.append((f'hair1_{j}', tuple(TIP_PTS[j]), tuple(TIP_PTS[j + 1]), f'hair1_{j - 1}' if j else 'Head')); SPRING[f'hair1_{j}'] = 'hair'
INDEX = {b[0]: i for i, b in enumerate(BONES)}


def norm(w):
    w = {k: v for k, v in w.items() if v > 1e-4}; s = sum(w.values())
    return {k: v / s for k, v in w.items()}


def by_height(z, levels, names):
    """Carried by the bones of a spine, each from its height to the next: blended across each joint."""
    for i in range(len(names) - 1, -1, -1):
        if z >= levels[i] or i == 0:
            k = smooth(z, levels[i], levels[i] + 0.07) if i > 0 else 1.0
            return {names[i]: k, names[i - 1]: 1 - k} if i > 0 and k < 1 else {names[i]: 1.0}


def strip(z, levels, names, prev):
    """Down a strip that swings: which of its bones, blended with the one above (or what it hangs from) near each joint."""
    t = (levels[0] - z) / (levels[0] - levels[1])
    if t <= 0: return {prev: 1.0}
    j = min(len(names) - 1, int(t)); f = t - j
    if f < 0.3 and j == int(t):
        k = 0.5 + f / 0.6
        return norm({names[j]: k, (names[j - 1] if j else prev): 1 - k})
    return {names[j]: 1.0}


def along(p, pts, names, prev):
    """Along a chain of points: carried by the nearest length of it, blended with the one before near its start."""
    best = None
    for j in range(len(pts) - 1):
        ab = pts[j + 1] - pts[j]; f = max(0.0, min(1.0, (p - pts[j]).dot(ab) / ab.length_squared)); d = (p - (pts[j] + ab * f)).length
        if best is None or d < best[0]: best = (d, j, f)
    _, j, f = best
    if f < 0.25:
        return norm({names[j]: 0.5 + f * 2, (names[j - 1] if j else prev): 0.5 - f * 2})
    return {names[j]: 1.0}


def two(a, fn):
    """Between the two strips nearest a place round him (a: how far round, in strips)."""
    i0 = math.floor(a); f = a - i0
    out = {}
    for i, k in ((i0, 1 - f), (i0 + 1, f)):
        for name, w in fn(i).items(): out[name] = out.get(name, 0) + w * k
    return norm(out)


# ---- what carries each piece ----
def w_robe(p):
    if p.z >= SK_LV[0] + 0.06: return by_height(p.z, [1.0, 1.12, 1.28], ['Hips', 'Spine', 'Chest'])
    a = (math.atan2(p.x, -(p.y - 0.008)) / (2 * math.pi) * NSK) % NSK
    return two(a, lambda i: strip(p.z, SK_LV, [f'skirt{i % NSK}_{j}' for j in range(3)], 'Hips'))
def w_cloak(p):
    a = min(NCP - 1 - 1e-6, max(0.0, (math.degrees(math.atan2(p.x, p.y - 0.004)) - CP_ANG[0]) / (CP_ANG[1] - CP_ANG[0])))
    return two(a, lambda i: strip(p.z, CP_LV, [f'cape{min(i, NCP - 1)}_{j}' for j in range(4)], 'Chest'))
def w_mantle(p):
    S = 'L' if p.x > 0 else 'R'; ax = abs(p.x)
    k = 0.35 * smooth(ax, 0.12, 0.3); ka = 0.4 * smooth(ax, 0.2, 0.31) * smooth(-p.z, -1.46, -1.3)
    return norm({'Chest': 1 - k - ka, f'{S}Clav': k, f'{S}Arm': ka})
def w_arm(S):
    a, d = ARM[S]
    def f(p):
        s = (p - a).dot(d)
        if s > 0.52: return {f'{S}Hand': 1.0} if s > 0.58 else norm({f'{S}Fore': (0.58 - s) / 0.06, f'{S}Hand': (s - 0.52) / 0.06})
        k = smooth(s, 0.22, 0.36); k0 = 0.5 * (1 - smooth(s, 0.0, 0.07))
        return norm({f'{S}Clav': k0, f'{S}Arm': (1 - k) * (1 - k0), f'{S}Fore': k})
    return f
def w_hood(p):
    if p.y > TIP_PTS[0].y - 0.02 and (p - TIP_PTS[0]).dot(TIP_PTS[1] - TIP_PTS[0]) > -0.004: return along(p, TIP_PTS, [f'hair1_{j}' for j in range(3)], 'Head')
    return {'Head': 1.0}
def w_wrap(p):
    return by_height(p.z, [1.3, 1.5, 1.58], ['Chest', 'Neck', 'Head'])
def w_leg(S):
    def f(p):
        if p.z < 0.2: k = smooth(p.z, 0.07, 0.14); return norm({f'{S}Foot': 1 - k, f'{S}Leg': k})
        k = smooth(p.z, 0.46, 0.6); k2 = smooth(p.z, 0.9, 1.0)
        return norm({f'{S}Leg': 1 - k, f'{S}UpLeg': k * (1 - k2), 'Hips': k * k2})
    return f
one = lambda name: (lambda p: {name: 1.0})
w_trunk = lambda p: by_height(p.z, [1.0, 1.12, 1.28], ['Hips', 'Spine', 'Chest'])

PIECES = []   # (object, what it is made of)


def obj(name, bm, mat, weigh, smooth_=True, subsurf=0, thick=0.0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(MAT[mat])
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
    return [bm.verts.new(c + ax * (math.cos(turn + 2 * math.pi * j / n) * rx) + ay * (math.sin(turn + 2 * math.pi * j / n) * ry)) for j in range(n)]


def skin(bm, rings, cap0=False, cap1=False):
    for a, b in zip(rings, rings[1:]):
        n = len(a)
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if cap0: bm.faces.new(rings[0][::-1])
    if cap1: bm.faces.new(rings[-1])


def tube(name, path, radii, mat, weigh, n=10, subsurf=1, caps=(True, True), flat=1.0, side=None):
    """A length of something round along a path of points: its thickness given at each."""
    bm = bmesh.new(); rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        ax = (side or t.cross(Y if abs(t.y) < 0.9 else X)).normalized(); ay = t.cross(ax).normalized()
        rings.append(ring(bm, p, ax, ay, radii[i], radii[i] * flat, n))
    skin(bm, rings, *caps)
    return obj(name, bm, mat, weigh, subsurf=subsurf)


def ragged(j, n, deep=0.09, seed=0.0):
    """How far a hem hangs at one place round it: torn, a few long tongues and a few bites out of it."""
    a = 2 * math.pi * j / n
    return deep * (0.45 * math.sin(a * 3 + seed) + 0.35 * math.sin(a * 7 + seed * 2.3) + 0.5 * (random.random() - 0.5))


def box(name, c, size, mat, weigh, turn=0.0, bevel=0.008):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    R = Matrix.Rotation(turn, 3, 'Z')
    for v in bm.verts: v.co = R @ Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + c
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES')
    return obj(name, bm, mat, weigh)


# =========================================================================================== his pieces, as he stands to be skinned
# ---- the robe: from the shoulders to a torn hem, belted ----
bm = bmesh.new(); N = 30; rings = []
for z, rx, ry, fwd in ROBE[:-1]:
    rings.append(ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N, -math.pi / 2))
rings.append([bm.verts.new(v.co * Vector((1.05, 1.05, 1)) + Z * (-0.15 + ragged(j, N, 0.15))) for j, v in enumerate(rings[-1])])
skin(bm, rings); obj('SM_Mage_Robe', bm, 'Robe', w_robe, subsurf=1, thick=0.012)
# (what is under it: his legs, dark; and his boots)
for S, sx in (('L', 1), ('R', -1)):
    tube(f'SM_Mage_Leg{S}', [Vector((sx * 0.085, 0, 0.98)), Vector((sx * 0.085, -0.005, 0.52)), Vector((sx * 0.085, 0.01, 0.2))], [0.075, 0.058, 0.05], 'Legs', w_leg(S), 8, 0)
    tube(f'SM_Mage_Boot{S}', [Vector((sx * 0.085, 0.03, 0.26)), Vector((sx * 0.085, 0.025, 0.1)), Vector((sx * 0.086, -0.045, 0.045)), Vector((sx * 0.088, -0.15, 0.034))], [0.056, 0.055, 0.05, 0.032], 'Leather', w_leg(S), 10, 1)

# ---- his arms, out and down: wide sleeves torn at the cuff; forearms bound in strips of linen; gloves of dark leather ----
for S, sx in (('L', 1), ('R', -1)):
    a, d = ARM[S]; ax = d.cross(Y).normalized(); ay = d.cross(ax).normalized(); W = w_arm(S)
    bm = bmesh.new(); rings = []
    for s, r in ((-0.01, 0.058), (0.14, 0.068), (0.3, 0.074), (0.44, 0.092)):
        rings.append(ring(bm, a + d * s, ax, ay, r, r * 0.92, 14))
    rings.append([bm.verts.new(v.co + d * (0.06 + ragged(j, 14, 0.05, 2.0 + sx))) for j, v in enumerate(rings[-1])])
    skin(bm, rings); obj(f'SM_Mage_Sleeve{S}', bm, 'Robe', W, subsurf=1, thick=0.01)
    tube(f'SM_Mage_Forearm{S}', [a + d * 0.3, a + d * 0.44, a + d * 0.565], [0.042, 0.037, 0.03], 'Linen', W, 10, 0)
    for k in range(4):
        b2 = bmesh.new(); r = 0.04 - k * 0.0018
        skin(b2, [ring(b2, a + d * (0.44 + k * 0.03), ax, ay, r, r, 10), ring(b2, a + d * (0.462 + k * 0.03) + ax * 0.004, ax, ay, r + 0.001, r + 0.001, 10)])
        obj(f'SM_Mage_Bind{S}{k}', b2, 'Linen' if k % 2 else 'Wrap', W)
    # (the hand: a glove, flat, a thumb; turned as a hand hangs, its palm in toward him)
    tube(f'SM_Mage_Hand{S}', [a + d * 0.55, a + d * 0.585, a + d * 0.65, a + d * 0.7], [0.03, 0.042, 0.04, 0.02], 'Leather', W, 10, 1, flat=0.55, side=Y)
    tube(f'SM_Mage_Thumb{S}', [a + d * 0.585 - Y * 0.02, a + d * 0.625 - Y * 0.052, a + d * 0.665 - Y * 0.058], [0.016, 0.014, 0.008], 'Leather', W, 6, 1)

# ---- the mantle on his shoulders: short, paler, torn all round ----
bm = bmesh.new(); N = 28; rings = []
for z, rx, ry in ((1.545, 0.085, 0.078), (1.5, 0.16, 0.112), (1.44, 0.25, 0.146), (1.34, 0.295, 0.176), (1.26, 0.312, 0.19)):
    rings.append(ring(bm, Vector((0, 0.004, z)), X, Y, rx, ry, N))
rings.append([bm.verts.new(v.co * Vector((1.03, 1.04, 1)) + Z * (-0.06 + ragged(j, N, 0.075, 1.3))) for j, v in enumerate(rings[-1])])
skin(bm, rings); obj('SM_Mage_Mantle', bm, 'Mantle', w_mantle, subsurf=1, thick=0.012)

# ---- a cloak down his back, from under the mantle to behind his knees: its edge torn to tongues ----
bm = bmesh.new(); rows = []; NC = 15
for i, z in enumerate((1.4, 1.22, 1.02, 0.82, 0.64, 0.5)):
    row = []
    for k in range(NC):
        a = math.radians(-78 + 156 * k / (NC - 1)); tear = 0 if i < 5 else -0.16 * abs(math.sin(k * 1.37 + 0.6)) ** 0.7 - 0.1 * random.random()
        row.append(bm.verts.new(cloak_at(a, z) + Vector((0, 0.012 * math.sin(k * 1.9 + i), tear))))
    rows.append(row)
for a, b in zip(rows, rows[1:]):
    for k in range(NC - 1): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
obj('SM_Mage_Cloak', bm, 'Mantle', w_cloak, subsurf=1, thick=0.01)

# ---- his hood: deep, its brow drawn forward over what is under it, its point fallen down his back ----
bm = bmesh.new(); N = 20; rings = []
for t, back, up, rx, rz_ in ((0.0, -0.135, 0.0, 0.118, 0.152), (0.12, -0.09, 0.012, 0.14, 0.168), (0.3, -0.01, 0.02, 0.15, 0.172), (0.5, 0.075, 0.012, 0.132, 0.15), (0.68, 0.14, -0.035, 0.1, 0.108), (0.82, 0.178, -0.12, 0.066, 0.066), (0.92, 0.196, -0.215, 0.036, 0.036), (1.0, 0.202, -0.31, 0.008, 0.008)):
    c = HEAD + Y * back + Z * up; tilt = Matrix.Rotation(math.radians(-78 * max(0.0, t - 0.4) / 0.6), 3, 'X')
    r = ring(bm, c, X, tilt @ Z, rx, rz_, N, math.pi / 2)
    if t == 0.0:
        # (the rim: its top drawn forward and down into a peak, its sides held back, open under the chin)
        for j, v in enumerate(r):
            s = math.sin(math.pi / 2 + 2 * math.pi * j / N)
            v.co += Y * (-0.07 * max(0, s) ** 2 + 0.03 * max(0, -s)) + Z * (-0.03 * max(0, s) ** 3)
    rings.append(r)
skin(bm, rings, cap1=True)
obj('SM_Mage_Hood', bm, 'Hood', w_hood, subsurf=1, thick=0.014)
# (under it: the dark, and two pale lights)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=0.118)
for v in bm.verts: v.co = v.co * Vector((0.95, 1.0, 1.12)) + HEAD
obj('SM_Mage_Dark', bm, 'Dark', one('Head'))
for S, sx in (('L', 1), ('R', -1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=0.0105)
    for v in bm.verts: v.co = v.co * Vector((1.25, 0.6, 0.8)) + HEAD + Vector((sx * 0.036, -0.112, 0.012))
    obj(f'SM_Mage_Eye{S}', bm, 'Light', one('Head'))

# ---- the wrap: round his neck and up over his mouth; its end long down his back ----
bm = bmesh.new(); N = 18; rings = []
for z, rx, ry, fwd in ((1.49, 0.105, 0.098, -0.004), (1.535, 0.098, 0.1, -0.014), (1.585, 0.086, 0.098, -0.026), (1.625, 0.078, 0.09, -0.03)):
    rings.append(ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N))
skin(bm, rings); obj('SM_Mage_Wrap', bm, 'Wrap', w_wrap, subsurf=1, thick=0.012)
bm = bmesh.new(); rows = []
for i, p in enumerate(WRAP_PTS + [WRAP_PTS[-1] + Vector((0.004, 0.012, -0.07))]):
    w = 0.09 * (1 - 0.2 * i / 5)
    rows.append([bm.verts.new(p + X * (w * (k / 3 - 0.5)) + Y * (0.006 * math.sin(k * 2.1 + i)) + (Z * 0.05 * (random.random() - 0.5) if i == 5 else Vector())) for k in range(4)])
for a, b in zip(rows, rows[1:]):
    for k in range(3): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
obj('SM_Mage_WrapEnd', bm, 'Wrap', lambda p: along(p, WRAP_PTS, [f'hair0_{j}' for j in range(4)], 'Neck'), subsurf=1, thick=0.008)

# ---- his belt, its buckle, a strap across him, a pouch, a book hung from the belt ----
bm = bmesh.new(); N = 24
skin(bm, [ring(bm, Vector((0, 0, 1.092)), X, Y, 0.158, 0.119, N), ring(bm, Vector((0, 0, 1.045)), X, Y, 0.157, 0.118, N)])
obj('SM_Mage_Belt', bm, 'Leather', w_trunk, thick=-0.014)
bm = bmesh.new(); ax = Vector((1, 0, -1.05)).normalized(); nz = ax.cross(Y).normalized()
skin(bm, [ring(bm, Vector((0, 0.002, 1.25)) + nz * 0.018, ax, Y, 0.262, 0.128, 24), ring(bm, Vector((0, 0.002, 1.25)) - nz * 0.018, ax, Y, 0.262, 0.128, 24)])
obj('SM_Mage_Strap', bm, 'Leather', w_trunk, thick=-0.01)
box('SM_Mage_Buckle', Vector((0, -0.127, 1.068)), (0.05, 0.014, 0.05), 'Brass', one('Hips'))
box('SM_Mage_Pouch', Vector((0.152, -0.064, 0.99)), (0.085, 0.05, 0.1), 'Leather', one('Hips'), math.radians(-24), 0.016)
box('SM_Mage_PouchFlap', Vector((0.16, -0.08, 1.025)), (0.09, 0.02, 0.045), 'Leather', one('Hips'), math.radians(-24), 0.008)
box('SM_Mage_Book', Vector((-0.162, 0.03, 0.965)), (0.03, 0.105, 0.14), 'Leather', one('Hips'), math.radians(12), 0.006)
box('SM_Mage_BookPages', Vector((-0.168, 0.03, 0.965)), (0.022, 0.096, 0.13), 'Linen', one('Hips'), math.radians(12), 0.003)
box('SM_Mage_BookClasp', Vector((-0.18, -0.012, 0.965)), (0.008, 0.02, 0.03), 'Brass', one('Hips'), math.radians(12), 0.002)

# =========================================================================================== his bones, in Blender
ad = bpy.data.armatures.new('ARM_Mage'); arm = bpy.data.objects.new('ARM_Mage', ad); col.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for name, head, tail, parent in BONES:
    b = ad.edit_bones.new(name); b.head = head; b.tail = tail
    if parent: b.parent = ad.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
for name, kind in SPRING.items(): ad.bones[name]['spring'] = kind
SPRINGS = {'hair': {'stiffness': 0.5, 'drag': 0.35, 'gravity': 0.7, 'radius': 0.014}, 'cloth': {'stiffness': 0.28, 'drag': 0.6, 'gravity': 1.0, 'radius': 0.02}}
ad['springs'] = json.dumps(SPRINGS); arm.show_in_front = True
for o, _ in PIECES:
    m = o.modifiers.new('Bones', 'ARMATURE'); m.object = arm
    o.modifiers.move(len(o.modifiers) - 1, 0)

# =========================================================================================== out, for the game
conv = lambda v: (v[0], v[2], -v[1])
joints = [{'name': n, 'parent': INDEX[p] if p else -1, 'head': [round(x, 5) for x in conv(h)], 'tail': [round(x, 5) for x in conv(t)], **({'spring': SPRING[n]} if n in SPRING else {})} for n, h, t, p in BONES]
ad.pose_position = 'REST'; bpy.context.view_layer.update()
pos, nrm, colr, kind, bi, bw, tris = [], [], [], [], [], [], []; base = 0
for o, mat in PIECES:
    off = [m for m in o.modifiers if m.type == 'SOLIDIFY' and m.show_viewport]
    for m in off: m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    eo = o.evaluated_get(dg); me = eo.to_mesh(); me.calc_loop_triangles(); nv = len(me.vertices)
    co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    pos.append(np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)); nrm.append(np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1))
    colr.append(np.tile(np.array([round(c * 255) for c in rgb(HEX[mat])], dtype=np.float64), (nv, 1))); kind.append(np.full(nv, STUFF[mat]))
    I = np.zeros((nv, 4), dtype=np.int64); Wt = np.zeros((nv, 4)); gname = [g.name for g in o.vertex_groups]
    for v in me.vertices:
        g = sorted(((x.weight, INDEX[gname[x.group]]) for x in v.groups if x.weight > 0), reverse=True)[:4] or [(1.0, INDEX['Chest'])]
        for j, (w_, i_) in enumerate(g): I[v.index, j] = i_; Wt[v.index, j] = w_
    Wt /= Wt.sum(1, keepdims=True); bi.append(I); bw.append(Wt)
    t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t)
    tris.append(t.reshape(-1, 3) + base); base += nv; eo.to_mesh_clear()
    for m in off: m.show_viewport = True
ad.pose_position = 'POSE'; bpy.context.view_layer.update()
pos, nrm, colr, kind, bi, bw, tris = (np.concatenate(a) for a in (pos, nrm, colr, kind, bi, bw, tris))
N, T = len(pos), len(tris)
w8 = np.round(bw * 255).astype(np.int64); w8[:, 0] += 255 - w8.sum(1)
blobs = [pos.astype('<f4').tobytes(),
         np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((N, 1), np.uint8)], 1).tobytes(),
         np.concatenate([np.round(colr).astype(np.uint8), kind.astype(np.uint8)[:, None]], 1).tobytes(),
         np.zeros((N, 2), '<u2').tobytes(), bi.astype(np.uint8).tobytes(), w8.astype(np.uint8).tobytes(), tris.astype('<u2' if N < 65536 else '<u4').tobytes()]
blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
head = {'verts': N, 'tris': T, 'index': 16 if N < 65536 else 32, 'joints': joints, 'springs': SPRINGS, 'tall': 1.83, 'ankle': 0.09,
        'arrays': ['position', 'normal', 'colour', 'uv', 'bones', 'weights', 'index'], 'sizes': [len(b) for b in blobs]}
hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
os.makedirs(MODELS, exist_ok=True)
with open(os.path.join(MODELS, 'mage.bin'), 'wb') as f:
    f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
print('mage.bin', N, 'points', T, 'triangles', len(joints), 'joints', round(os.path.getsize(os.path.join(MODELS, 'mage.bin')) / 1e3), 'kB')

# =========================================================================================== his staff: stood beside him here; in the game, in his hand
# (made standing, held at 0: crooked wood, bound where it is held, forked at its head; in the fork a shard of crystal)
STAFF = []
def sobj(name, bm, mat, smooth_=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(MAT[mat]); o.location = (-0.75, -0.1, 1.2); STAFF.append((o, mat)); return o
def stube(name, path, radii, mat, n=8):
    bm = bmesh.new(); rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized(); ax = t.cross(Y if abs(t.y) < 0.9 else X).normalized(); ay = t.cross(ax).normalized()
        rings.append(ring(bm, p, ax, ay, radii[i], radii[i], n))
    skin(bm, rings, True, True); return sobj(name, bm, mat)
path = [Vector((0.012 * math.sin(k * 1.9), 0.012 * math.cos(k * 1.3) - 0.012, (k - 6) * 0.2)) for k in range(0, 10)]
stube('SM_Mage_Staff', path, [0.014, 0.019, 0.021, 0.022, 0.022, 0.023, 0.023, 0.022, 0.021, 0.02], 'Wood')
top = path[-1]
for sx in (1, -1):
    stube(f'SM_Mage_StaffFork{"L" if sx > 0 else "R"}', [top - Z * 0.02, top + Vector((sx * 0.05, 0, 0.06)), top + Vector((sx * 0.062, 0, 0.15)), top + Vector((sx * 0.03, 0, 0.235))], [0.019, 0.016, 0.013, 0.006], 'Wood')
bm = bmesh.new(); tips = [bm.verts.new(top + Z * 0.235), bm.verts.new(top + Z * 0.045)]
eq = [bm.verts.new(top + Vector((math.cos(a) * 0.034, math.sin(a) * 0.026, 0.13 + 0.012 * math.sin(a * 2)))) for a in (0.3, 1.5, 2.9, 4.0, 5.2)]
for j in range(5):
    bm.faces.new((eq[j], eq[(j + 1) % 5], tips[0])); bm.faces.new((eq[(j + 1) % 5], eq[j], tips[1]))
sobj('SM_Mage_StaffShard', bm, 'Light', False)
for k in range(5):
    b2 = bmesh.new(); c = Z * (-0.07 + k * 0.034)
    skin(b2, [ring(b2, c, X, Y, 0.0255, 0.0255, 8), ring(b2, c + Z * 0.026 + X * 0.003, X, Y, 0.0265, 0.0265, 8)]); sobj(f'SM_Mage_StaffBind{k}', b2, 'Linen')
stube('SM_Mage_StaffThong', [top + Vector((0.02, 0, -0.03)), top + Vector((0.035, 0, -0.14))], [0.003, 0.003], 'Leather', 5)
bm = bmesh.new(); rr = []
for j in range(10):
    a = 2 * math.pi * j / 10; c = top + Vector((0.035, 0, -0.165)) + Vector((math.cos(a) * 0.024, 0, math.sin(a) * 0.024))
    rr.append(ring(bm, c, Vector((math.cos(a), 0, math.sin(a))), Y, 0.005, 0.005, 5))
skin(bm, rr + [rr[0]]); sobj('SM_Mage_StaffCharm', bm, 'Brass')
pos, nrm, cc, tris = [], [], [], []; base = 0
for o, mat in STAFF:
    me = o.data; nv = len(me.vertices); me.calc_loop_triangles()
    co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    pos.append(np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)); nrm.append(np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1))
    k = CRYSTAL if mat == 'Light' else STUFF[mat]
    cc.append(np.tile(np.array([*[round(c * 255) for c in rgb(HEX[mat])], k], dtype=np.uint8), (nv, 1)))
    t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t); tris.append(t + base); base += nv
pos, nrm, cc, tris = (np.concatenate(a) for a in (pos, nrm, cc, tris))
blobs = [pos.astype('<f4').tobytes(), np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((base, 1), np.uint8)], 1).tobytes(), cc.tobytes(), tris.astype('<u2').tobytes()]
blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
head = json.dumps({'verts': base, 'tris': len(tris) // 3, 'tip': round(top.z + 0.13, 4), 'foot': round(path[0].z, 4), 'arrays': ['position', 'normal', 'colour', 'index'], 'sizes': [len(b) for b in blobs]}, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(os.path.join(MODELS, 'mage-staff.bin'), 'wb') as f:
    f.write(b'LIZB' + struct.pack('<I', len(head)) + head + b''.join(blobs))
print('mage-staff.bin', base, 'points', len(tris) // 3, 'triangles')

# =========================================================================================== a ground to stand on, light, an eye, pictures
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6)
m = bpy.data.materials.get('MAT_Mage_Ground') or bpy.data.materials.new('MAT_Mage_Ground'); m.use_nodes = True
next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.02, 0.021, 0.025, 1)
MAT['Ground'] = m; obj('SM_Mage_Ground', bm, 'Ground', None, smooth_=False)
sc = bpy.context.scene
world = bpy.data.worlds.get('World') or bpy.data.worlds.new('World'); sc.world = world; world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs['Color'].default_value = (0.03, 0.033, 0.042, 1); bg.inputs['Strength'].default_value = 1.0


def light(name, kind_, at, energy, colour, size=1.5):
    d = bpy.data.lights.new(name, kind_); d.energy = energy; d.color = colour
    if kind_ == 'AREA': d.size = size
    o = bpy.data.objects.new(name, d); col.objects.link(o); o.location = at
    return o


KEY = light('LGT_Mage_Key', 'AREA', (2.2, -3.2, 3.0), 300, (1.0, 0.93, 0.85), 2.5)
FILL = light('LGT_Mage_Fill', 'AREA', (-3.0, -1.5, 1.4), 60, (0.6, 0.7, 1.0), 3)
RIM = light('LGT_Mage_Rim', 'AREA', (-1.6, 3.2, 2.6), 260, (0.55, 0.75, 1.0), 2)
cam = bpy.data.objects.new('CAM_Mage', bpy.data.cameras.new('CAM_Mage')); col.objects.link(cam); cam.data.lens = 60; sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y = 900, 1100
try: sc.render.engine = 'BLENDER_EEVEE'
except TypeError: pass
arm.hide_render = True
os.makedirs(SHOTS, exist_ok=True)
for name, at in (('front', (1.6, -5.6, 1.5)), ('back', (-2.0, 5.6, 1.7))):
    cam.location = at; cam.rotation_euler = (Vector((-0.1, -0.05, 0.98)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    flat = Vector((at[0], at[1], 0)).normalized()
    for L_, turn, far, up in ((KEY, 38, 3.9, 3.0), (FILL, -55, 3.4, 1.4), (RIM, 160, 3.6, 2.6)):
        d = Matrix.Rotation(math.radians(turn), 3, 'Z') @ flat; L_.location = (d.x * far, d.y * far, up)
        L_.rotation_euler = (Vector((0, 0, 1.2)) - L_.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(SHOTS, f'mage-model-{name}.png'); bpy.ops.render.render(write_still=True)
print('mage:', len(PIECES), 'pieces,', len(BONES), 'bones')
