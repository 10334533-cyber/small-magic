# Sister Lize's bident, modelled in Blender and brought out for the game: her own, made of what she is made of.
# A long shaft of dark iron, banded, wound where it is held; at its foot a small closed censer with an ember in it and
# a spike under that; at its head three beads as of a rosary, a gold cross of two bars on the lowest (the charm she
# wears); and out of them a fork like the head of a pointed window: two arms going up and out and then in, and from
# them two long prongs, iron at their roots and alight toward their points; in the crotch of the fork, a diamond of
# red glass.
#   exec in Blender with blender/lize.blend open: makes 'SMB_Lize_Bident' (collection COL_Lize_Bident), and writes
#   public/models/lize-bident.bin: 'LIZB', the length of a JSON header, the header, then position f32 x3 (m, y up:
#   it lies along y, held at 0, its points up) · normal i8 x3 and a spare byte · colour u8 x3 (sRGB) and stuff u8
#   (1 what is alight, 4 metal) · triangles u16 x3.
import bpy, bmesh, math, json, struct, os
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
OUT = os.path.join(ROOT, 'public', 'models', 'lize-bident.bin')
hexc = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
IRON, IRON2, GOLD, GLASS, EMBER = hexc('#1d1c22'), hexc('#34323b'), hexc('#e2b04e'), hexc('#c8102a'), hexc('#ff6a22')
METAL, ALIGHT = 4, 1

for o in list(bpy.data.objects):
    if o.name.startswith('SMB_Lize_Bident'):
        bpy.data.objects.remove(o, do_unlink=True)
col = bpy.data.collections.get('COL_Lize_Bident') or bpy.data.collections.new('COL_Lize_Bident')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)

bm = bmesh.new()
colour = bm.verts.layers.float_color.new('Col')
kind = bm.verts.layers.int.new('Kind')


def ring(c, x_axis, y_axis, rx, ry, n, tint, k, sharp=1.0):
    """A ring of points about c in the plane of two axes: round (sharp 1) or drawn to four corners (sharp less)."""
    out = []
    for j in range(n):
        a = 2 * math.pi * j / n; ca, sa = math.cos(a), math.sin(a)
        p = c + x_axis * (math.copysign(abs(ca) ** (1 / sharp), ca) * rx) + y_axis * (math.copysign(abs(sa) ** (1 / sharp), sa) * ry)
        v = bm.verts.new(p); v[colour] = (*tint, 1); v[kind] = k; out.append(v)
    return out


def skin(rings, cap0=True, cap1=True):
    for a, b in zip(rings, rings[1:]):
        n = len(a)
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    if cap0: bm.faces.new(rings[0][::-1])
    if cap1: bm.faces.new(rings[-1])


X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
lathe = lambda prof, tint, k=METAL, n=16: skin([ring(Vector((0, 0, z)), X, Y, r, r, n, tint, k) for z, r in prof])

# ---- the shaft: long, a little thicker where it is held; bands on it; wound at the grip ----
lathe([(-0.74, 0.013), (-0.4, 0.0145), (0.0, 0.0155), (0.5, 0.0145), (0.9, 0.0135)], IRON)
for z in (-0.6, -0.36, 0.34, 0.62, 0.84):
    lathe([(z - 0.012, 0.0145), (z - 0.008, 0.02), (z + 0.008, 0.02), (z + 0.012, 0.0145)], IRON2)
for i in range(11):
    z = -0.15 + i * 0.03
    lathe([(z - 0.011, 0.0155), (z - 0.006, 0.0185), (z + 0.006, 0.0185), (z + 0.011, 0.0155)], IRON2 if i % 2 else IRON, n=12)
# ---- its foot: a censer, closed, eight-sided, an ember in it; and a spike under ----
lathe([(-0.74, 0.013), (-0.755, 0.03), (-0.79, 0.042), (-0.825, 0.03), (-0.84, 0.014)], IRON2, n=8)
for j in range(4):
    a = j * math.pi / 2 + math.pi / 4; d = Vector((math.cos(a), math.sin(a), 0))
    skin([ring(Vector((0, 0, -0.79)) + d * 0.0405, Z, d.cross(Z), 0.016, 0.009, 8, EMBER, ALIGHT), ring(Vector((0, 0, -0.79)) + d * 0.043, Z, d.cross(Z), 0.012, 0.006, 8, hexc('#ffb060'), ALIGHT)], cap0=False)
lathe([(-0.84, 0.014), (-0.86, 0.017), (-0.93, 0.0015)], IRON, n=8)
# ---- its head: three beads, as of a rosary, and a gold ring between each; her cross on the lowest, before and behind ----
z = 0.9
for r in (0.031, 0.027, 0.023):
    lathe([(z + r * 1.5 * (0.5 - 0.5 * math.cos(math.pi * t)), max(0.0125, r * math.sin(math.pi * t) ** 0.8)) for t in np.linspace(0.04, 0.96, 9)], IRON2)
    z += r * 1.5
    lathe([(z - 0.004, 0.0165), (z, 0.019), (z + 0.004, 0.0165)], GOLD, n=12)
HEAD = z
for sgn in (1, -1):
    for rot in (math.radians(38), math.radians(-38)):
        M = Matrix.Translation((0, sgn * 0.031, 0.923)) @ Matrix.Rotation(rot, 4, 'Y')
        skin([ring(M @ Vector((0, 0, zz)), (M.to_3x3() @ X), Y, 0.0032, 0.0022, 4, GOLD, METAL, sharp=0.6) for zz in (-0.017, 0.017)])
# ---- the fork: from the beads two arms go up and out, as the head of a pointed window turned over, and come in a
# little; and from them the prongs, long, four-edged, iron at their roots, alight toward their points ----
def bez(p0, p1, p2, p3, t):
    return p0 * (1 - t) ** 3 + p1 * 3 * (1 - t) ** 2 * t + p2 * 3 * (1 - t) * t * t + p3 * t ** 3
TIP = 1.46
ramp = [(0.0, IRON), (0.3, IRON), (0.46, hexc('#5a0d12')), (0.62, hexc('#c8283a')), (0.8, hexc('#ff5a1e')), (1.0, hexc('#ffd9a0'))]
def tint_at(t):
    for (t0, c0), (t1, c1) in zip(ramp, ramp[1:]):
        if t <= t1:
            f = (t - t0) / (t1 - t0); return tuple(c0[i] + (c1[i] - c0[i]) * f for i in range(3))
    return ramp[-1][1]
for s in (1, -1):
    pts = [bez(Vector((s * 0.01, 0, HEAD - 0.005)), Vector((s * 0.085, 0, HEAD + 0.02)), Vector((s * 0.1, 0, HEAD + 0.1)), Vector((s * 0.082, 0, HEAD + 0.2)), t) for t in np.linspace(0, 1, 12)]
    pts += [bez(Vector((s * 0.082, 0, HEAD + 0.2)), Vector((s * 0.068, 0, HEAD + 0.3)), Vector((s * 0.058, 0, TIP - 0.12)), Vector((s * 0.05, 0, TIP)), t) for t in np.linspace(0, 1, 18)[1:]]
    rings = []
    for i, p in enumerate(pts):
        t = i / (len(pts) - 1)
        tan = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); side = tan.cross(Y).normalized()
        w = 0.0185 * (1 - t) ** 0.55 + 0.0006 + 0.006 * math.sin(math.pi * min(1, t / 0.4)) * (t < 0.4)
        rings.append(ring(p, side, Y, w, 0.0085 * (1 - t) ** 0.5 + 0.0004, 8, tint_at(t), ALIGHT if t > 0.36 else METAL, sharp=0.55))
    skin(rings)
    # (a barb out from the root of each prong, short)
    b0 = Vector((s * 0.094, 0, HEAD + 0.13))
    skin([ring(b0 + Vector((s * 0.04 * u, 0, -0.035 * u)), Z, Y, 0.012 * (1 - u) + 0.0005, 0.006 * (1 - u) + 0.0004, 4, IRON2, METAL, sharp=0.6) for u in np.linspace(0, 1, 5)])
# ---- in the crotch of the fork, held by a thin frame: a diamond of red glass ----
gc = Vector((0, 0, HEAD + 0.125)); gw, gh = 0.046, 0.085
quad = [Vector((0, 0, -gh)), Vector((gw, 0, 0)), Vector((0, 0, gh)), Vector((-gw, 0, 0))]
for sgn in (1, -1):
    vs = []
    for q in quad:
        v = bm.verts.new(gc + q * 0.9 + Y * (0.002 * sgn)); v[colour] = (*GLASS, 1); v[kind] = ALIGHT; vs.append(v)
    bm.faces.new(vs if sgn > 0 else vs[::-1])
for i in range(4):
    a, b = gc + quad[i], gc + quad[(i + 1) % 4]; d = (b - a).normalized()
    skin([ring(a.lerp(b, u), d.cross(Y), Y, 0.0035, 0.0045, 4, GOLD, METAL, sharp=0.6) for u in (0, 1)])
skin([ring(Vector((0, 0, zz)), X, Y, 0.004, 0.004, 6, IRON2, METAL) for zz in (HEAD - 0.005, gc.z - gh + 0.004)])

bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.triangulate(bm, faces=bm.faces)
me = bpy.data.meshes.new('SMB_Lize_Bident'); bm.to_mesh(me); bm.free()
for p in me.polygons:
    p.use_smooth = True
ob = bpy.data.objects.new('SMB_Lize_Bident', me); col.objects.link(ob)
ob.location = (0.75, 0, 0.98)
# (to be looked at here: its colours as they are painted on its points)
mat = bpy.data.materials.get('MAT_Lize_Bident') or bpy.data.materials.new('MAT_Lize_Bident')
mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Col'
bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); nt.links.new(at.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 0.6; bs.inputs['Metallic'].default_value = 0.6; bs.inputs['Roughness'].default_value = 0.35
nt.links.new(bs.outputs[0], out.inputs['Surface'])
me.materials.append(mat)

# ---- out, for the game ----
nv = len(me.vertices)
co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
cc = np.empty(nv * 4, dtype=np.float32); me.attributes['Col'].data.foreach_get('color', cc); cc = cc.reshape(-1, 4)[:, :3]
kk = np.empty(nv, dtype=np.int32); me.attributes['Kind'].data.foreach_get('value', kk)
me.calc_loop_triangles()
tr = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', tr)
pos = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); nrm = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
blobs = [pos.astype('<f4').tobytes(),
         np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((nv, 1), np.uint8)], 1).tobytes(),
         np.concatenate([np.clip(np.round(cc * 255), 0, 255).astype(np.uint8), kk.astype(np.uint8)[:, None]], 1).tobytes(),
         tr.astype('<u2').tobytes()]
blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
head = json.dumps({'verts': nv, 'tris': len(tr) // 3, 'tip': TIP, 'foot': -0.93, 'arrays': ['position', 'normal', 'colour', 'index'], 'sizes': [len(b) for b in blobs]}, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(OUT, 'wb') as f:
    f.write(b'LIZB' + struct.pack('<I', len(head)) + head + b''.join(blobs))
print('lize-bident.bin', nv, 'points', len(tr) // 3, 'triangles', round(os.path.getsize(OUT) / 1e3), 'kB')
