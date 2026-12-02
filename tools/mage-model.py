# A proposal for the wizard one plays: a wandering sorcerer, plain and worn, for a dark fantasy. Made in Blender by
# this script, piece by piece, to be looked at and argued with before it is made for the game (no skeleton yet).
# A deep pointed hood, nothing seen under it but two pale lights; a wrap drawn up over the mouth, its ends long, one
# down the front and one down the back; a short ragged mantle on the shoulders; a long robe, ragged at its hem, belted,
# a pouch and a book on the belt; wide sleeves, forearms bound in strips; a staff of crooked wood, a shard of pale
# crystal held in its fork.
#   exec in Blender with blender/mage.blend open: makes 'SM_Mage_*' (collection COL_Mage), lights and an eye, and
#   renders shots/mage-proposal-*.png.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
SHOTS = os.path.join(ROOT, 'shots')
random.seed(7)
lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
hexc = lambda h: tuple(lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
# (what he is made of: ink-blue cloth gone grey, a paler mantle, a wrap the colour of old bone, dark leather, strips of
# linen, brass gone dull, and the one cold light he carries)
ROBE, MANTLE, HOOD, WRAP, LEATHER, LINEN, BRASS, WOOD, DARK, LIGHT = hexc('#171a24'), hexc('#20242f'), hexc('#191c27'), hexc('#4d483f'), hexc('#2a1f19'), hexc('#857b66'), hexc('#7d6a3c'), hexc('#241b15'), hexc('#020203'), hexc('#8fd0ff')

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)
col = bpy.data.collections.get('COL_Mage') or bpy.data.collections.new('COL_Mage')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def material(name, colour, rough=0.9, glow=0.0, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (*colour, 1); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if glow:
        bs.inputs['Emission Color'].default_value = (*colour, 1); bs.inputs['Emission Strength'].default_value = glow
    return m


MAT = {k: material('MAT_Mage_' + k, c, r, g, mt) for k, (c, r, g, mt) in {
    'Robe': (ROBE, 0.95, 0, 0), 'Mantle': (MANTLE, 0.95, 0, 0), 'Hood': (HOOD, 0.95, 0, 0), 'Wrap': (WRAP, 0.9, 0, 0), 'Leather': (LEATHER, 0.7, 0, 0),
    'Linen': (LINEN, 0.95, 0, 0), 'Brass': (BRASS, 0.45, 0, 0.8), 'Wood': (WOOD, 0.8, 0, 0), 'Dark': (DARK, 1, 0, 0), 'Light': (LIGHT, 0.3, 3.2, 0)}.items()}


def obj(name, bm, mat, smooth=True, subsurf=0, thick=0.0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(MAT[mat])
    if thick:
        s = o.modifiers.new('Thick', 'SOLIDIFY'); s.thickness = thick; s.offset = -1
    if subsurf:
        s = o.modifiers.new('Smooth', 'SUBSURF'); s.levels = subsurf; s.render_levels = subsurf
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


def tube(name, path, radii, mat, n=10, subsurf=1, caps=(True, True), flat=1.0):
    """A length of something round along a path of points: its thickness given at each."""
    bm = bmesh.new(); rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        ax = t.cross(Y if abs(t.y) < 0.9 else X).normalized(); ay = t.cross(ax).normalized()
        rings.append(ring(bm, p, ax, ay, radii[i], radii[i] * flat, n))
    skin(bm, rings, *caps)
    return obj(name, bm, mat, subsurf=subsurf)


def ragged(j, n, deep=0.09, seed=0.0):
    """How far a hem hangs at one place round it: torn, a few long tongues and a few bites out of it."""
    a = 2 * math.pi * j / n
    return deep * (0.45 * math.sin(a * 3 + seed) + 0.35 * math.sin(a * 7 + seed * 2.3) + 0.5 * (random.random() - 0.5))


# ---- the robe: from the shoulders to a torn hem, belted ----
bm = bmesh.new(); N = 28; rings = []
for z, rx, ry, fwd in ((1.5, 0.095, 0.08, 0), (1.46, 0.185, 0.108, 0), (1.34, 0.18, 0.122, -0.006), (1.2, 0.158, 0.114, -0.004), (1.07, 0.146, 0.108, 0), (0.94, 0.17, 0.128, 0), (0.7, 0.2, 0.16, 0.004), (0.45, 0.235, 0.195, 0.008), (0.26, 0.27, 0.23, 0.012)):
    rings.append(ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N))
hem = [bm.verts.new(v.co * Vector((1.05, 1.05, 1)) + Z * (-0.15 + ragged(j, N, 0.15))) for j, v in enumerate(rings[-1])]
rings.append(hem); skin(bm, rings)
obj('SM_Mage_Robe', bm, 'Robe', subsurf=2, thick=0.012)

# ---- his sleeves: wide, torn at the cuff; the left arm hangs, the right is brought forward to his staff ----
HANDS = {}
ARMS = {'L': [Vector((0.172, 0.0, 1.43)), Vector((0.255, 0.0, 1.3)), Vector((0.285, -0.02, 1.14)), Vector((0.3, -0.07, 0.99))],
        'R': [Vector((-0.172, 0.0, 1.43)), Vector((-0.255, -0.03, 1.31)), Vector((-0.285, -0.13, 1.2)), Vector((-0.27, -0.29, 1.2))]}
for S, pts in ARMS.items():
    bm = bmesh.new(); rings = []; rad = (0.06, 0.068, 0.074, 0.092)
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, 3)] - pts[max(i - 1, 0)]).normalized(); ax = t.cross(Y).normalized(); ay = t.cross(ax).normalized()
        rings.append(ring(bm, p, ax, ay, rad[i], rad[i] * 0.92, 14))
    t = (pts[3] - pts[2]).normalized()
    rings.append([bm.verts.new(v.co + t * (0.06 + ragged(j, 14, 0.05, 2.0))) for j, v in enumerate(rings[-1])])
    skin(bm, rings); obj(f'SM_Mage_Sleeve{S}', bm, 'Robe', subsurf=2, thick=0.01)
    # (the forearm, bound in strips of linen; a glove of dark leather)
    wrist = pts[3] + t * 0.15
    tube(f'SM_Mage_Forearm{S}', [pts[2] + t * 0.05, pts[3], wrist], [0.04, 0.036, 0.03], 'Linen', 10)
    for k in range(4):
        c = pts[3] + t * (0.02 + k * 0.036); ax = t.cross(Y).normalized(); ay = t.cross(ax).normalized()
        b2 = bmesh.new(); r0 = ring(b2, c, ax, ay, 0.039 - k * 0.0015, 0.039 - k * 0.0015, 10); r1 = ring(b2, c + t * 0.022 + ax * 0.004, ax, ay, 0.04 - k * 0.0015, 0.04 - k * 0.0015, 10)
        skin(b2, [r0, r1]); obj(f'SM_Mage_Bind{S}{k}', b2, 'Linen' if k % 2 else 'Wrap', subsurf=1)
    HANDS[S] = wrist + t * 0.045
    if S == 'L': tube(f'SM_Mage_Hand{S}', [wrist - t * 0.01, wrist + t * 0.03, wrist + t * 0.085, wrist + t * 0.13], [0.03, 0.04, 0.038, 0.02], 'Leather', 10, 2, flat=0.62)
    else: tube(f'SM_Mage_Hand{S}', [wrist - t * 0.01, wrist + t * 0.015, wrist + t * 0.07, wrist + t * 0.09], [0.03, 0.043, 0.043, 0.026], 'Leather', 10, 2)

# ---- the mantle on his shoulders: short, paler, torn all round ----
bm = bmesh.new(); N = 28; rings = []
for z, rx, ry in ((1.545, 0.085, 0.078), (1.5, 0.16, 0.112), (1.44, 0.25, 0.146), (1.34, 0.295, 0.176), (1.26, 0.312, 0.19)):
    rings.append(ring(bm, Vector((0, 0.004, z)), X, Y, rx, ry, N))
rings.append([bm.verts.new(v.co * Vector((1.03, 1.04, 1)) + Z * (-0.06 + ragged(j, N, 0.075, 1.3))) for j, v in enumerate(rings[-1])])
skin(bm, rings); obj('SM_Mage_Mantle', bm, 'Mantle', subsurf=2, thick=0.012)

# ---- his hood: deep, its brow drawn forward over what is under it, its point fallen back ----
bm = bmesh.new(); N = 20; rings = []
HEAD = Vector((0, -0.01, 1.655))
for t, back, up, rx, rz in ((0.0, -0.135, 0.0, 0.118, 0.152), (0.12, -0.09, 0.012, 0.14, 0.168), (0.3, -0.01, 0.02, 0.15, 0.172), (0.5, 0.075, 0.012, 0.132, 0.15), (0.68, 0.14, -0.035, 0.1, 0.108), (0.82, 0.178, -0.12, 0.066, 0.066), (0.92, 0.196, -0.215, 0.036, 0.036), (1.0, 0.202, -0.31, 0.008, 0.008)):
    c = HEAD + Y * back + Z * up; tilt = Matrix.Rotation(math.radians(-78 * max(0.0, t - 0.4) / 0.6), 3, 'X')
    r = ring(bm, c, X, tilt @ Z, rx, rz, N, math.pi / 2)
    if t == 0.0:
        # (the rim: its top drawn forward and down into a peak, its sides held back, open under the chin)
        for j, v in enumerate(r):
            a = math.pi / 2 + 2 * math.pi * j / N; s = math.sin(a)
            v.co += Y * (-0.07 * max(0, s) ** 2 + 0.03 * max(0, -s)) + Z * (-0.03 * max(0, s) ** 3)
    rings.append(r)
skin(bm, rings, cap1=True)
obj('SM_Mage_Hood', bm, 'Hood', subsurf=2, thick=0.014)
# (under it: the dark, and two pale lights)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.118)
for v in bm.verts: v.co = v.co * Vector((0.95, 1.0, 1.12)) + HEAD + Y * 0.0
obj('SM_Mage_Dark', bm, 'Dark')
for sx in (1, -1):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.0105)
    for v in bm.verts: v.co = v.co * Vector((1.25, 0.6, 0.8)) + HEAD + Vector((sx * 0.036, -0.112, 0.012))
    obj(f'SM_Mage_Eye{"L" if sx > 0 else "R"}', bm, 'Light')

# ---- the wrap: round his neck and up over his mouth; one end down his front, one long down his back ----
bm = bmesh.new(); N = 18; rings = []
for z, rx, ry, fwd in ((1.49, 0.105, 0.098, -0.004), (1.535, 0.098, 0.1, -0.014), (1.585, 0.086, 0.098, -0.026), (1.625, 0.078, 0.09, -0.03)):
    rings.append(ring(bm, Vector((0, fwd, z)), X, Y, rx, ry, N))
skin(bm, rings); obj('SM_Mage_Wrap', bm, 'Wrap', subsurf=2, thick=0.012)


def ribbon(name, pts, width, mat='Wrap', across=X):
    bm = bmesh.new(); rows = []
    for i, p in enumerate(pts):
        w = width * (1 - 0.25 * i / (len(pts) - 1))
        rows.append([bm.verts.new(p + across * (w * (k / 3 - 0.5)) + Y * (0.006 * math.sin(k * 2.1 + i))) for k in range(4)])
    # (its end torn)
    for k, v in enumerate(rows[-1]): v.co += Z * (0.05 * (random.random() - 0.5))
    for a, b in zip(rows, rows[1:]):
        for k in range(3): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    return obj(name, bm, mat, subsurf=2, thick=0.008)


# (a cloak down his back, from under the mantle to behind his knees: its edge torn to tongues)
bm = bmesh.new(); rows = []; NC = 15
prof = lambda z: (0.2 + 0.11 * (1.4 - z), 0.135 + 0.15 * (1.4 - z))
for i, z in enumerate((1.4, 1.22, 1.02, 0.82, 0.64, 0.5)):
    rx, ry = prof(z); row = []
    for k in range(NC):
        a = math.radians(-78 + 156 * k / (NC - 1)); tear = 0 if i < 5 else -0.16 * abs(math.sin(k * 1.37 + 0.6)) ** 0.7 - 0.1 * (random.random())
        row.append(bm.verts.new(Vector((math.sin(a) * rx, 0.004 + math.cos(a) * ry + 0.012 * math.sin(k * 1.9 + i), z + tear))))
    rows.append(row)
for a, b in zip(rows, rows[1:]):
    for k in range(NC - 1): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
obj('SM_Mage_Cloak', bm, 'Mantle', subsurf=2, thick=0.01)
# (a strap across him, shoulder to hip, that his book hangs from)
bm = bmesh.new(); ax = Vector((1, 0, -1.05)).normalized(); nz = ax.cross(Y).normalized()
skin(bm, [ring(bm, Vector((0, 0.002, 1.25)) + nz * 0.018, ax, Y, 0.262, 0.128, 24), ring(bm, Vector((0, 0.002, 1.25)) - nz * 0.018, ax, Y, 0.262, 0.128, 24)])
obj('SM_Mage_Strap', bm, 'Leather', subsurf=1, thick=-0.01)
ribbon('SM_Mage_WrapBack', [Vector((0.06, 0.1, 1.5)), Vector((0.075, 0.158, 1.41)), Vector((0.09, 0.178, 1.25)), Vector((0.1, 0.208, 1.05)), Vector((0.112, 0.245, 0.86)), Vector((0.12, 0.275, 0.72))], 0.085)

# ---- his belt, its buckle, a pouch, a book hung from it ----
bm = bmesh.new(); N = 24
skin(bm, [ring(bm, Vector((0, 0, 1.092)), X, Y, 0.156, 0.117, N), ring(bm, Vector((0, 0, 1.045)), X, Y, 0.155, 0.116, N)])
obj('SM_Mage_Belt', bm, 'Leather', subsurf=1, thick=-0.014)


def box(name, c, size, mat, turn=0.0, bevel=0.008):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    R = Matrix.Rotation(turn, 3, 'Z')
    for v in bm.verts: v.co = R @ Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + c
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    return obj(name, bm, mat)


box('SM_Mage_Buckle', Vector((0, -0.125, 1.068)), (0.05, 0.014, 0.05), 'Brass')
box('SM_Mage_Pouch', Vector((0.15, -0.062, 0.99)), (0.085, 0.05, 0.1), 'Leather', math.radians(-24), 0.016)
box('SM_Mage_PouchFlap', Vector((0.158, -0.078, 1.025)), (0.09, 0.02, 0.045), 'Leather', math.radians(-24), 0.008)
box('SM_Mage_Book', Vector((-0.158, 0.03, 0.965)), (0.03, 0.105, 0.14), 'Leather', math.radians(12), 0.006)
box('SM_Mage_BookPages', Vector((-0.164, 0.03, 0.965)), (0.022, 0.096, 0.13), 'Linen', math.radians(12), 0.003)
box('SM_Mage_BookClasp', Vector((-0.176, -0.012, 0.965)), (0.008, 0.02, 0.03), 'Brass', math.radians(12), 0.002)
tube('SM_Mage_BookStrap', [Vector((-0.15, 0.03, 1.07)), Vector((-0.165, 0.03, 1.04))], [0.008, 0.008], 'Leather', 6, 0)

# ---- his boots, as much as shows under the hem ----
for sx in (1, -1):
    tube(f'SM_Mage_Boot{"L" if sx > 0 else "R"}', [Vector((sx * 0.085, 0.03, 0.2)), Vector((sx * 0.085, 0.02, 0.07)), Vector((sx * 0.09, -0.06, 0.04)), Vector((sx * 0.095, -0.15, 0.03))], [0.05, 0.052, 0.05, 0.03], 'Leather', 10, 2)

# ---- his staff: crooked wood, forked at its head; in the fork a shard of pale crystal; bound where it is held ----
GRIP = HANDS['R'].copy()
path = [GRIP + Vector((0.012 * math.sin(k * 1.9), 0.012 * math.cos(k * 1.3), (k - 6) * 0.2)) for k in range(0, 10)]
tube('SM_Mage_Staff', path, [0.016, 0.019, 0.021, 0.022, 0.022, 0.023, 0.023, 0.022, 0.021, 0.02], 'Wood', 8, 1)
top = path[-1]
for sx in (1, -1):
    tube(f'SM_Mage_Fork{sx}', [top - Z * 0.02, top + Vector((sx * 0.05, 0, 0.06)), top + Vector((sx * 0.062, 0, 0.15)), top + Vector((sx * 0.03, 0, 0.235))], [0.019, 0.016, 0.013, 0.006], 'Wood', 8, 1)
bm = bmesh.new()
tips = [bm.verts.new(top + Z * 0.235), bm.verts.new(top + Z * 0.045)]
eq = [bm.verts.new(top + Vector((math.cos(a) * 0.034, math.sin(a) * 0.026, 0.13 + 0.012 * math.sin(a * 2)))) for a in (0.3, 1.5, 2.9, 4.0, 5.2)]
for j in range(5):
    bm.faces.new((eq[j], eq[(j + 1) % 5], tips[0])); bm.faces.new((eq[(j + 1) % 5], eq[j], tips[1]))
obj('SM_Mage_Shard', bm, 'Light', smooth=False)
for k in range(5):
    c = GRIP + Z * (-0.07 + k * 0.034); b2 = bmesh.new()
    skin(b2, [ring(b2, c, X, Y, 0.0255, 0.0255, 8), ring(b2, c + Z * 0.026 + X * 0.003, X, Y, 0.026, 0.026, 8)]); obj(f'SM_Mage_StaffBind{k}', b2, 'Linen', subsurf=1)
# (a charm hung under the fork: a ring of brass on a thong)
tube('SM_Mage_Thong', [top + Vector((0.02, 0, -0.03)), top + Vector((0.035, 0, -0.14))], [0.003, 0.003], 'Leather', 5, 0)
bm = bmesh.new(); rr = []
for j in range(12):
    a = 2 * math.pi * j / 12; c = top + Vector((0.035, 0, -0.165)) + Vector((math.cos(a) * 0.024, 0, math.sin(a) * 0.024))
    rr.append(ring(bm, c, Vector((math.cos(a), 0, math.sin(a))), Y, 0.005, 0.005, 6))
skin(bm, rr + [rr[0]]); obj('SM_Mage_Charm', bm, 'Brass')

# ---- a ground to stand on, light, and an eye ----
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6)
m = bpy.data.materials.get('MAT_Mage_Ground') or bpy.data.materials.new('MAT_Mage_Ground'); m.use_nodes = True
next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.02, 0.021, 0.025, 1)
MAT['Ground'] = m; obj('SM_Mage_Ground', bm, 'Ground', smooth=False)
sc = bpy.context.scene
world = bpy.data.worlds.get('World') or bpy.data.worlds.new('World'); sc.world = world; world.use_nodes = True
next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Color'].default_value = (0.03, 0.033, 0.042, 1)
next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 1.0


def light(name, kind, at, energy, colour, size=1.5):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = colour
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new(name, d); col.objects.link(o); o.location = at
    o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    return o


KEY = light('LGT_Mage_Key', 'AREA', (2.2, -3.2, 3.0), 300, (1.0, 0.93, 0.85), 2.5)
FILL = light('LGT_Mage_Fill', 'AREA', (-3.0, -1.5, 1.4), 60, (0.6, 0.7, 1.0), 3)
RIM = light('LGT_Mage_Rim', 'AREA', (-1.6, 3.2, 2.6), 260, (0.55, 0.75, 1.0), 2)
light('LGT_Mage_Shard', 'POINT', tuple(top + Vector((0, -0.08, 0.13))), 6, (0.6, 0.85, 1.0))
cam = bpy.data.objects.new('CAM_Mage', bpy.data.cameras.new('CAM_Mage')); col.objects.link(cam); cam.data.lens = 70; sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y, sc.render.film_transparent = 900, 1350, False
try: sc.render.engine = 'BLENDER_EEVEE'
except TypeError: pass
os.makedirs(SHOTS, exist_ok=True)
for name, at in (('front', (1.9, -5.2, 1.5)), ('back', (-2.2, 5.0, 1.7)), ('side', (5.4, -1.2, 1.4))):
    cam.location = at; cam.rotation_euler = (Vector((0, -0.05, 1.0)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    flat = Vector((at[0], at[1], 0)).normalized()
    for L, turn, far, up in ((KEY, 38, 3.9, 3.0), (FILL, -55, 3.4, 1.4), (RIM, 160, 3.6, 2.6)):
        d = Matrix.Rotation(math.radians(turn), 3, 'Z') @ flat; L.location = (d.x * far, d.y * far, up)
        L.rotation_euler = (Vector((0, 0, 1.2)) - L.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(SHOTS, f'mage-proposal-{name}.png'); bpy.ops.render.render(write_still=True)
print('mage:', len([o for o in bpy.data.objects if o.name.startswith('SM_Mage')]), 'pieces')
