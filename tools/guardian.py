# The guardian (src/guardian.js), modelled in Blender: a hooded knight of yellow light in white plate, wisps below the
# waist, a broken clock's ring behind its head. Run in Blender (Scripting tab, or the MCP), or headless:
#   blender -b --factory-startup -P tools/guardian.py -- public/models/guardian.glb
# It clears the scene, builds the figure and, given a path, exports it as .glb.
#
# What the game needs from it (src/guardian.js moves these by name; keep the names and where each pivot sits):
#   body, head, halo, hand, hand2, coreRing, sh_L/sh_R, upper_L/R, fore_L/R, fist_L/R, tasset_0..5, gear_0..2,
#   ribbon_0..1. Materials by name: violet (the body of light), plate (ivory), glow, bronze, wisp; the game puts its own
#   in their place. Blender is Z up and the figure faces -Y; exported, that is Y up facing +Z, as three.js wants.
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix

TAU = math.tau

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
        for d in list(coll):
            if d.users == 0: coll.remove(d)

def material(name, rgb, emit=None, strength=0.0, metal=0.0, rough=0.4, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*rgb, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if emit:
        for k in ('Emission Color', 'Emission'):
            if k in p.inputs: p.inputs[k].default_value = (*emit, 1); break
        p.inputs['Emission Strength'].default_value = strength
    p.inputs['Alpha'].default_value = alpha
    m.diffuse_color = (*rgb, alpha)
    return m

M = {}

def pivot(name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.08
    bpy.context.collection.objects.link(e)
    e.parent = parent
    e.location = loc; e.rotation_euler = rot
    return e

def obj(name, bm, mat, parent, loc=(0, 0, 0), rot=(0, 0, 0), sub=0, smooth=True, solid=0.0, bevel=0.0, scale=(1, 1, 1)):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = rot; o.scale = scale
    me.materials.append(M[mat])
    for poly in me.polygons: poly.use_smooth = smooth
    if solid:
        s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = solid; s.offset = 1
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    if smooth and not sub:
        try: o.modifiers.new('smooth', 'SMOOTH_BY_ANGLE')
        except Exception: pass
    return o

def lathe(rings, seg=16, arc=None, cap=True):
    """Rings of (z, rx, ry[, dy]) about Z; angle 0 is the front (-Y). arc=(a0, a1) in radians makes an open shell."""
    bm = bmesh.new()
    full = arc is None
    n = seg if full else seg + 1
    rows = []
    for ring in rings:
        z, rx, ry = ring[:3]; dy = ring[3] if len(ring) > 3 else 0.0
        row = []
        for i in range(n):
            t = (i / seg) * TAU if full else arc[0] + (arc[1] - arc[0]) * i / seg
            row.append(bm.verts.new((rx * math.sin(t), -ry * math.cos(t) + dy, z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n if full else n - 1):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap and full:
        for row, flip in ((rows[0], True), (rows[-1], False)):
            if len(set(v.co.to_tuple(5) for v in row)) > 2:
                bm.faces.new(row[::-1] if flip else row)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def box(sx, sy, sz):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    return bm

def torus(R, r, seg=32, side=8, arc=TAU, plane='XY', flat=1.0):
    """A ring of radius R, tube r; plane 'XY' lies flat, 'XZ' faces the front. arc < TAU leaves it broken."""
    bm = bmesh.new(); full = arc >= TAU - 1e-6
    n = seg if full else seg + 1
    rows = []
    for i in range(n):
        a = arc * i / seg
        c = Vector((math.cos(a), math.sin(a), 0))
        row = []
        for k in range(side):
            b = TAU * k / side
            p = c * (R + r * math.cos(b)) + Vector((0, 0, r * math.sin(b) * flat))
            if plane == 'XZ': p = Vector((p.x, -p.z, p.y))
            row.append(bm.verts.new(p))
        rows.append(row)
    for i in range(n if full else n - 1):
        a, b = rows[i], rows[(i + 1) % n]
        for k in range(side):
            bm.faces.new((a[k], a[(k + 1) % side], b[(k + 1) % side], b[k]))
    if not full:
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def cone(r, h, seg=8, open_=False):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=not open_, cap_tris=False, segments=seg, radius1=r, radius2=0.0, depth=h)
    return bm

def sphere(r, u=16, v=10, cut=1.0):
    """A sphere; cut < 1 keeps only the top part (a dome), down to cut*pi from the pole."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    if cut < 1.0:
        lim = math.cos(cut * math.pi) * r
        bmesh.ops.delete(bm, geom=[vv for vv in bm.verts if vv.co.z < lim - 1e-6], context='VERTS')
    return bm

def gear(R, teeth, w=0.04, h=0.05, d=0.03, tube=0.022):
    bm = torus(R, tube, seg=max(16, teeth * 2), side=6, plane='XZ')
    for t in range(teeth):
        a = TAU * t / teeth
        tb = box(w, d, h)
        bmesh.ops.rotate(tb, verts=tb.verts, matrix=Matrix.Rotation(-a + math.pi / 2, 3, 'Y'))
        bmesh.ops.translate(tb, verts=tb.verts, vec=Vector((math.cos(a) * (R + 0.03), 0, math.sin(a) * (R + 0.03))))
        me = bpy.data.meshes.new('t'); tb.to_mesh(me); tb.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    return bm

def build():
    clear()
    M['violet'] = material('violet', (0.91, 0.76, 0.23), emit=(0.72, 0.56, 0.1), strength=0.6, rough=0.4)
    M['plate'] = material('plate', (0.96, 0.95, 0.92), emit=(0.48, 0.47, 0.43), strength=0.2, rough=0.3, metal=0.15)
    M['glow'] = material('glow', (1.0, 0.95, 0.65), emit=(1.0, 0.92, 0.6), strength=6.0)
    M['bronze'] = material('bronze', (0.79, 0.64, 0.15), metal=0.85, rough=0.3)
    M['wisp'] = material('wisp', (1.0, 0.85, 0.35), emit=(1.0, 0.8, 0.3), strength=2.0, alpha=0.35)
    M['wisp'].blend_method = 'BLEND' if hasattr(M['wisp'], 'blend_method') else None

    root = pivot('guardian')
    body = pivot('body', root)

    # the trunk of light: broad at the chest, drawn in at the waist, a neck
    obj('torso', lathe([(1.02, 0.25, 0.2), (1.2, 0.27, 0.21), (1.42, 0.31, 0.24), (1.66, 0.4, 0.29), (1.9, 0.45, 0.31),
                        (2.04, 0.38, 0.27), (2.12, 0.17, 0.15), (2.3, 0.11, 0.11)], seg=16), 'violet', body, sub=2)
    # the breastplate: a shell over the front, swelling over the chest, then three lames below it with seams of light
    obj('breast', lathe([(1.62, 0.41, 0.3), (1.78, 0.46, 0.33), (1.94, 0.485, 0.335), (2.06, 0.42, 0.3), (2.12, 0.3, 0.22)],
                        seg=16, arc=(-1.9, 1.9)), 'plate', body, sub=1, solid=0.03)
    obj('breast_ridge', lathe([(1.64, 0.03, 0.315, -0.005), (1.8, 0.035, 0.345), (1.96, 0.035, 0.35), (2.08, 0.025, 0.31)],
                              seg=6, arc=(-1.2, 1.2)), 'bronze', body, sub=1, solid=0.015)
    for b in range(3):
        z = 1.6 - b * 0.13; rx = 0.41 - b * 0.035; ry = 0.305 - b * 0.02
        obj(f'lame_{b}', lathe([(z - 0.075, rx * 0.97, ry * 0.97), (z + 0.055, rx * 1.03, ry * 1.04)], seg=16, arc=(-1.75, 1.75)),
            'plate', body, sub=1, solid=0.022)
        obj(f'seam_{b}', lathe([(z - 0.083, rx * 0.99, ry * 0.99), (z - 0.07, rx * 0.99, ry * 0.99)], seg=16, arc=(-1.7, 1.7)),
            'glow', body, solid=0.012)
    # the back plate, plainer
    obj('backplate', lathe([(1.66, 0.405, 0.295), (1.9, 0.46, 0.32), (2.06, 0.39, 0.28)], seg=12, arc=(math.pi - 1.3, math.pi + 1.3)),
        'plate', body, sub=1, solid=0.025)
    # the core: a six-sided stone of light at the heart, in a socket, and a ring of teeth about it that turns
    obj('core', lathe([(0, 0.0, 0.0), (0, 0.1, 0.1), (0.05, 0.1, 0.1), (0.07, 0.06, 0.06), (0.08, 0.0, 0.0)], seg=6),
        'glow', body, loc=(0, -0.345, 1.75), rot=(math.pi / 2, 0, 0), smooth=False)
    obj('core_socket', torus(0.12, 0.025, seg=6, side=6, plane='XZ'), 'bronze', body, loc=(0, -0.35, 1.75), smooth=False)
    ring = pivot('coreRing', body, loc=(0, -0.385, 1.75))
    obj('core_teeth', gear(0.16, 10, tube=0.016), 'bronze', ring, bevel=0.004)
    # the collar: six plates about the neck, leaning out
    for c in range(6):
        a = TAU * c / 6
        obj(f'collar_{c}', box(0.15, 0.035, 0.13), 'plate', body, loc=(math.sin(a) * 0.25, -math.cos(a) * 0.23, 2.12),
            rot=(0.35 * math.cos(a), 0.35 * math.sin(a), -a), sub=1)
        obj(f'collar_rim_{c}', box(0.15, 0.04, 0.018), 'bronze', body, loc=(math.sin(a) * 0.27, -math.cos(a) * 0.25, 2.185),
            rot=(0.35 * math.cos(a), 0.35 * math.sin(a), -a))
    # the belly: ribbed, ivory and light in turn
    for r in range(4):
        z = 1.4 - r * 0.085
        obj(f'rib_{r}', torus(0.285 - r * 0.012, 0.03, seg=24, side=6, flat=1.2), 'plate' if r % 2 == 0 else 'violet', body,
            loc=(0, 0, z), scale=(1, 0.8, 1))
    # the belt, a buckle of light, studs
    obj('belt', torus(0.3, 0.05, seg=24, side=8, flat=0.9), 'bronze', body, loc=(0, 0, 1.08), scale=(1, 0.8, 1))
    obj('buckle', box(0.17, 0.05, 0.13), 'bronze', body, loc=(0, -0.265, 1.08), sub=1, bevel=0.01)
    obj('buckle_light', box(0.11, 0.05, 0.07), 'glow', body, loc=(0, -0.285, 1.08), sub=1)
    for s in range(10):
        a = TAU * (s + 0.5) / 10
        if abs(math.sin(a)) < 0.3 and math.cos(a) > 0: continue
        obj(f'stud_{s}', sphere(0.018, 8, 5), 'glow', body, loc=(math.sin(a) * 0.35, -math.cos(a) * 0.28, 1.08))
    # the tassets: six plates hanging from the belt, a little flared, each with a trim; they sway
    for q in range(6):
        a = TAU * q / 6 + math.pi / 6
        t = pivot(f'tasset_{q}', body, loc=(math.sin(a) * 0.31, -math.cos(a) * 0.25, 1.04), rot=(0, 0, a))
        bm = lathe([(0.0, 0.1, 0.04), (-0.2, 0.11, 0.05), (-0.4, 0.1, 0.05), (-0.44, 0.06, 0.04)], seg=6, arc=(-0.9, 0.9))
        obj(f'tasset_plate_{q}', bm, 'plate', t, loc=(0, 0.02, 0), rot=(-0.18, 0, 0), sub=1, solid=0.02)
        obj(f'tasset_trim_{q}', box(0.17, 0.035, 0.022), 'bronze', t, loc=(0, -0.05, -0.36), rot=(-0.18, 0, 0))
        obj(f'tasset_gem_{q}', sphere(0.02, 8, 5), 'glow', t, loc=(0, -0.045, -0.12))
    # below the waist, no legs: it streams away, fainter as it goes, wound about with ribbons of light
    obj('wisp_0', lathe([(1.05, 0.27, 0.22), (0.8, 0.25, 0.21), (0.5, 0.2, 0.18), (0.2, 0.12, 0.12), (-0.15, 0.04, 0.05, 0.08), (-0.35, 0.0, 0.0, 0.14)],
                        seg=14, cap=False), 'wisp', body, sub=1)
    for w in range(3):
        a = TAU * w / 3
        obj(f'wisp_{w + 1}', lathe([(0.95, 0.12, 0.12), (0.6, 0.1, 0.1, 0.03), (0.25, 0.06, 0.06, 0.08), (-0.1, 0.0, 0.0, 0.16)], seg=8, cap=False),
            'wisp', body, loc=(math.sin(a) * 0.12, -math.cos(a) * 0.1, 0), rot=(0, 0, a + 0.6), sub=1)
    for q in range(2):
        rb = pivot(f'ribbon_{q}', body, loc=(0, 0, 0.72 - q * 0.38))
        obj(f'ribbon_band_{q}', torus(0.22 - q * 0.06, 0.012, seg=36, side=4, arc=TAU * 0.7), 'glow', rb, rot=(0.25, 0, 0))

    # the head: a tall hood drawn to a point and swept back, open at the face; a visor's slit of light in the dark
    head = pivot('head', body, loc=(0, -0.02, 2.25))
    obj('face', sphere(0.19, 16, 10), 'violet', head, loc=(0, -0.02, 0.02), scale=(0.95, 1.0, 1.12))
    obj('hood', lathe([(-0.16, 0.2, 0.2, 0.02), (-0.02, 0.255, 0.26), (0.14, 0.25, 0.26, 0.02), (0.3, 0.19, 0.21, 0.07),
                       (0.46, 0.11, 0.13, 0.14), (0.6, 0.04, 0.05, 0.22), (0.66, 0.0, 0.0, 0.25)], seg=16, arc=(0.75, TAU - 0.75)),
        'plate', head, sub=1, solid=0.02)
    obj('visor', box(0.27, 0.03, 0.03), 'glow', head, loc=(0, -0.205, 0.035), sub=1, scale=(1, 1, 1))
    for dz in (-0.03, 0.03):
        obj(f'visor_rim_{"lo" if dz < 0 else "hi"}', box(0.3, 0.025, 0.014), 'bronze', head, loc=(0, -0.2, 0.035 + dz), sub=1)
    # (a circlet about the brow, open over the face, so it rings the hood and never crosses the eyes)
    obj('brow', torus(0.235, 0.018, seg=28, side=6, arc=TAU - 1.9), 'bronze', head, loc=(0, 0.01, 0.12), rot=(0, 0, -math.pi / 2 + 0.95),
        scale=(1, 1.05, 1))
    obj('crest', lathe([(0.0, 0.012, 0.05), (0.2, 0.012, 0.09), (0.4, 0.01, 0.07), (0.55, 0.006, 0.03)], seg=4),
        'bronze', head, loc=(0, 0.06, 0.18), rot=(0.35, 0, 0), sub=1)
    for sx in (-1, 1):
        obj(f'cheek_{"LR"[sx > 0]}', box(0.035, 0.15, 0.2), 'plate', head, loc=(0.185 * sx, -0.09, -0.07), rot=(0.1, 0, 0.3 * sx), sub=1, bevel=0.008)
    obj('chin', box(0.21, 0.07, 0.08), 'plate', head, loc=(0, -0.18, -0.09), rot=(-0.25, 0, 0), sub=1)
    for q in range(3):
        obj(f'vent_{q}', box(0.012, 0.03, 0.05), 'bronze', head, loc=(-0.05 + q * 0.05, -0.215, -0.09), rot=(-0.25, 0, 0))

    # the ring behind the head: a clock's face, broken (two hours gone), its hours marked, an inner ring, two hands
    halo = pivot('halo', body, loc=(0, 0.42, 2.32))
    obj('halo_ring', torus(0.62, 0.02, seg=60, side=6, arc=TAU * 10 / 12, plane='XZ'), 'glow', halo, rot=(0, -math.pi / 3, 0))
    obj('halo_outer', torus(0.68, 0.008, seg=60, side=4, arc=TAU * 10 / 12, plane='XZ'), 'bronze', halo, rot=(0, -math.pi / 3, 0))
    obj('halo_inner', torus(0.4, 0.01, seg=48, side=4, plane='XZ'), 'bronze', halo)
    for h in range(12):
        if h in (4, 5): continue
        a = h / 12 * TAU
        big = h % 3 == 0
        obj(f'hour_{h}', box(0.035 if big else 0.025, 0.02, 0.14 if big else 0.1), 'bronze', halo,
            loc=(math.cos(a) * 0.52, 0, math.sin(a) * 0.52), rot=(0, -(a + math.pi / 2), 0), bevel=0.004)
    obj('halo_hub', lathe([(0.0, 0.05, 0.05), (0.03, 0.05, 0.05), (0.04, 0.0, 0.0)], seg=12), 'bronze', halo, rot=(math.pi / 2, 0, 0))
    hand = pivot('hand', halo, loc=(0, -0.02, 0))
    obj('hand_bar', lathe([(0.0, 0.02, 0.008), (0.3, 0.014, 0.008), (0.4, 0.0, 0.0)], seg=4), 'glow', hand, smooth=False)
    hand2 = pivot('hand2', halo, loc=(0, -0.03, 0))
    obj('hand2_bar', lathe([(-0.06, 0.008, 0.006), (0.3, 0.006, 0.006), (0.34, 0.0, 0.0)], seg=4), 'plate', hand2, smooth=False)

    # the shoulders: layered pauldrons, a horn, a seam of light; then the arm down to a great gauntlet and fist
    for sx, side in ((-1, 'L'), (1, 'R')):
        sh = pivot(f'sh_{side}', body, loc=(0.52 * sx, 0, 1.95))
        # (the pauldron as one shell, tipped so it falls away over the outside of the arm; its lames and trim go only
        # over the outside, never in across the chest)
        pd = pivot(f'pauldron_{side}', sh, loc=(0.03 * sx, 0, 0.0), rot=(0, 0.32 * sx, 0))
        obj(f'pauldron_top_{side}', sphere(0.26, 16, 10, cut=0.55), 'plate', pd, loc=(0, 0, 0.04), scale=(1.05, 1, 0.85), solid=0.02)
        arc = (math.pi / 2 * sx - 1.35, math.pi / 2 * sx + 1.35)
        for l in range(2):
            r = 0.27 + l * 0.03
            obj(f'pauldron_lame_{side}{l}', lathe([(0.0, r, r * 0.96), (-0.085, r + 0.035, (r + 0.035) * 0.96)], seg=16, arc=arc),
                'plate', pd, loc=(0, 0, -0.01 - l * 0.075), sub=1, solid=0.016)
            obj(f'pauldron_edge_{side}{l}', torus(r + 0.035, 0.011, seg=24, side=5, arc=2.7), 'bronze', pd,
                loc=(0, 0, -0.095 - l * 0.075), rot=(0, 0, (0 if sx > 0 else math.pi) - 1.35), scale=(1, 0.96, 1))
        obj(f'pauldron_trim_{side}', torus(0.268, 0.015, seg=24, side=5, arc=2.7), 'bronze', pd, loc=(0, 0, 0.005),
            rot=(0, 0, (0 if sx > 0 else math.pi) - 1.35))
        obj(f'pauldron_seam_{side}', box(0.035, 0.2, 0.1), 'glow', pd, loc=(0.255 * sx, 0, 0.05), rot=(0, 0.45 * sx, 0), sub=1)
        obj(f'horn_{side}', lathe([(0.0, 0.055, 0.055), (0.12, 0.04, 0.04, 0.0), (0.22, 0.02, 0.02, 0.02), (0.3, 0.0, 0.0, 0.05)], seg=8),
            'bronze', sh, loc=(0.12 * sx, 0, 0.2), rot=(0, 0.55 * sx, 0), sub=1)
        upper = pivot(f'upper_{side}', sh)
        obj(f'arm_{side}', lathe([(-0.02, 0.11, 0.11), (-0.25, 0.1, 0.1), (-0.5, 0.085, 0.085)], seg=10), 'violet', upper, sub=1)
        obj(f'bicep_band_{side}', torus(0.105, 0.015, seg=16, side=5), 'bronze', upper, loc=(0, 0, -0.3))
        obj(f'elbow_{side}', sphere(0.115, 14, 9), 'plate', upper, loc=(0, 0, -0.56), solid=0.0)
        obj(f'elbow_spike_{side}', lathe([(0.0, 0.05, 0.05), (0.15, 0.0, 0.0)], seg=6), 'bronze', upper, loc=(0, 0.09, -0.56), rot=(-math.pi / 2, 0, 0))
        fore = pivot(f'fore_{side}', upper, loc=(0, 0, -0.56))
        obj(f'gauntlet_{side}', lathe([(-0.02, 0.13, 0.13), (-0.12, 0.165, 0.16), (-0.3, 0.17, 0.165), (-0.44, 0.14, 0.13), (-0.48, 0.12, 0.11)], seg=12),
            'plate', fore, sub=1)
        for r in range(3):
            obj(f'bracer_{side}{r}', torus(0.168 - r * 0.004, 0.013, seg=24, side=5), 'bronze', fore, loc=(0, 0, -0.14 - r * 0.11))
        obj(f'gauntlet_light_{side}', box(0.025, 0.02, 0.36), 'glow', fore, loc=(0.12 * sx, -0.11, -0.27), rot=(0, 0, 0.75 * sx), sub=1)
        obj(f'gauntlet_guard_{side}', lathe([(-0.12, 0.18, 0.18), (-0.36, 0.17, 0.17)], seg=10, arc=(-0.8, 0.8)), 'plate', fore, sub=1, solid=0.025)
        fist = pivot(f'fist_{side}', fore, loc=(0, 0, -0.55))
        obj(f'fist_block_{side}', box(0.21, 0.2, 0.17), 'plate', fist, loc=(0, 0.01, 0.0), sub=2, bevel=0.0)
        for q in range(4):
            fx = -0.075 + q * 0.05
            obj(f'finger_{side}{q}', box(0.045, 0.06, 0.09), 'plate', fist, loc=(fx, -0.07, -0.09), rot=(0.25, 0, 0), sub=1)
            obj(f'knuckle_{side}{q}', sphere(0.022, 8, 6), 'bronze', fist, loc=(fx, -0.105, -0.045))
        obj(f'thumb_{side}', box(0.06, 0.07, 0.12), 'plate', fist, loc=(-0.12 * sx, -0.05, -0.03), rot=(0.3, 0, 0.35 * -sx), sub=1)
        obj(f'fist_light_{side}', box(0.22, 0.02, 0.035), 'glow', fist, loc=(0, -0.11, 0.0), sub=1)
        obj(f'wrist_{side}', torus(0.12, 0.02, seg=20, side=5), 'bronze', fist, loc=(0, 0, 0.09))

    # on its back, two blades like folded wings, edged with light
    for sx in (-1, 1):
        f = pivot(f'blade_{"LR"[sx > 0]}', body, loc=(0.18 * sx, 0.3, 1.9), rot=(-0.35, 0.55 * sx, 0.45 * -sx * -1))
        obj(f'blade_body_{"LR"[sx > 0]}', lathe([(0.0, 0.05, 0.015), (0.5, 0.06, 0.016), (0.95, 0.05, 0.014), (1.25, 0.0, 0.004)], seg=4),
            'plate', f, sub=1)
        obj(f'blade_edge_{"LR"[sx > 0]}', box(0.012, 0.03, 1.15), 'glow', f, loc=(0.055, 0, 0.55))
        obj(f'blade_root_{"LR"[sx > 0]}', torus(0.06, 0.015, seg=12, side=4), 'bronze', f, loc=(0, 0, 0.02))

    # about it, gears of brass turning in the air (the game moves them)
    for q in range(3):
        g = pivot(f'gear_{q}', body, loc=(math.cos(q * TAU / 3) * 1.0, 0.2, 1.5 + q * 0.35))
        R = 0.14 + q * 0.06
        obj(f'gear_wheel_{q}', gear(R, 8 + q * 2, tube=0.022), 'bronze', g, bevel=0.004)
        obj(f'gear_spokes_{q}', box(R * 2, 0.012, 0.025), 'bronze', g)
        obj(f'gear_spokes2_{q}', box(0.025, 0.012, R * 2), 'bronze', g)
        obj(f'gear_hub_{q}', lathe([(-0.02, 0.03, 0.03), (0.02, 0.03, 0.03)], seg=8), 'glow', g, rot=(math.pi / 2, 0, 0))
    return root

def export(path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_animations=False, export_cameras=False, export_lights=False)
    print('exported', path)

if __name__ == '__main__':
    build()
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if argv: export(argv[0])
