# Sister Lize's chains, modelled in Blender and brought out for the game: one link of forged iron, to be set one after
# another along a chain, each turned a quarter from the last; and what a chain ends in: a collar, and out of it a long
# barb of four faces with two flukes swept back, iron at its root and alight toward its point.
#   exec in Blender with blender/lize.blend open: makes 'SMB_Lize_Chain_Link', 'SMB_Lize_Chain_Barb' and a length of
#   chain to be looked at ('SMB_Lize_Chain_Look*', collection COL_Lize_Chain), and writes
#   public/models/lize-chain.bin: 'LIZC', the length of a JSON header, the header (its parts: where each one's
#   triangles begin and how many; `pitch`: from one link's middle to the next, m), then position f32 x3 (m, y up in
#   the game; each part lies along y, a link about 0, the barb from 0 to its point) · normal i8 x3 and a spare byte ·
#   colour u8 x3 (sRGB) and stuff u8 (1 what is alight, 4 metal) · triangles u16 x3.
import bpy, bmesh, math, json, struct, os
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
OUT = os.path.join(ROOT, 'public', 'models', 'lize-chain.bin')
hexc = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
IRON, IRON2, WORN, EMBER, HOT = hexc('#19181d'), hexc('#2d2b33'), hexc('#4a4650'), hexc('#ff6a22'), hexc('#ffb45a')
METAL, ALIGHT = 4, 1
# (a link: the straight of each side, the round of each end (to the middle of the iron), how thick the iron is)
STRAIGHT, ROUND, THICK = 0.105, 0.058, 0.026
PITCH = STRAIGHT + 2 * ROUND - 2 * THICK
BARB = 0.42

for o in list(bpy.data.objects):
    if o.name.startswith('SMB_Lize_Chain'):
        bpy.data.objects.remove(o, do_unlink=True)
col = bpy.data.collections.get('COL_Lize_Chain') or bpy.data.collections.new('COL_Lize_Chain')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
mix = lambda a, b, k: tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def build(name, make):
    bm = bmesh.new(); colour = bm.verts.layers.float_color.new('Col'); kind = bm.verts.layers.int.new('Kind')
    def vert(p, tint, k=METAL):
        v = bm.verts.new(p); v[colour] = (*tint, 1); v[kind] = k; return v
    make(bm, vert)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    return ob


def link(bm, vert):
    # (the way round it: up one side, round the far end, down the other, round the near end)
    path, N_END = [], 6
    for sgn in (1, -1):
        for j in range(N_END + 1):
            a = math.pi * j / N_END
            c = Vector((0, sgn * STRAIGHT / 2, 0)); out = Vector((sgn * math.cos(a), sgn * math.sin(a), 0))
            path.append((c + out * ROUND, out))
    rings = []
    for i, (p, out) in enumerate(path):
        # (forged, not drawn: a little thicker at its ends than along its sides, and six-sided)
        fat = 1 + 0.16 * abs(out.y)
        ring = []
        for j in range(6):
            a = 2 * math.pi * (j + 0.5) / 6; ca, sa = math.cos(a), math.sin(a)
            tint = WORN if ca > 0.6 else IRON2 if ca > -0.2 else IRON
            ring.append(vert(p + (out * ca + Z * sa * 0.92) * THICK * fat, tint))
        rings.append(ring)
    for a, b in zip(rings, rings[1:] + rings[:1]):
        for j in range(6):
            bm.faces.new((a[j], a[(j + 1) % 6], b[(j + 1) % 6], b[j]))


def barb(bm, vert):
    # (a collar the last link is through; a neck; then four faces drawn out to a point, alight toward it)
    def ring4(y, r, tint, k=METAL, turn=math.pi / 4, n=4):
        return [vert(Vector((math.cos(turn + 2 * math.pi * j / n) * r, y, math.sin(turn + 2 * math.pi * j / n) * r)), tint, k) for j in range(n)]
    prof = [(-0.035, 0.02, IRON, 8), (-0.03, 0.036, IRON2, 8), (0.012, 0.036, WORN, 8), (0.02, 0.022, IRON, 8), (0.07, 0.02, IRON2, 8)]
    rings = [ring4(y, r, t, METAL, 0, n) for y, r, t, n in prof]
    for a, b in zip(rings, rings[1:]):
        for j in range(8):
            bm.faces.new((a[j], a[(j + 1) % 8], b[(j + 1) % 8], b[j]))
    bm.faces.new(rings[0][::-1])
    head = [(0.07, 0.02, IRON2, METAL), (0.12, 0.05, IRON2, METAL), (0.2, 0.04, mix(IRON2, EMBER, 0.35), METAL), (0.31, 0.022, EMBER, ALIGHT)]
    hr = [ring4(y, r, t, k) for y, r, t, k in head]
    # (the neck's eight to the head's four)
    for j in range(4):
        bm.faces.new((rings[-1][2 * j], rings[-1][(2 * j + 1) % 8], hr[0][j])); bm.faces.new((rings[-1][(2 * j + 1) % 8], rings[-1][(2 * j + 2) % 8], hr[0][(j + 1) % 4], hr[0][j]))
    for a, b in zip(hr, hr[1:]):
        for j in range(4):
            bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    tip = vert(Vector((0, BARB, 0)), HOT, ALIGHT)
    for j in range(4):
        bm.faces.new((hr[-1][j], hr[-1][(j + 1) % 4], tip))
    # (two flukes, swept back from the widest of it, thin, their edges worn bright)
    for sgn in (1, -1):
        root0, root1 = Vector((sgn * 0.034, 0.105, 0)), Vector((sgn * 0.03, 0.21, 0)); end = Vector((sgn * 0.125, 0.03, 0))
        for zs in (1, -1):
            a = vert(root0 + Z * 0.012 * zs, IRON2); b = vert(root1 + Z * 0.012 * zs, mix(IRON2, EMBER, 0.3)); c = vert(end, WORN)
            bm.faces.new((a, b, c) if zs * sgn > 0 else (c, b, a))
        a0, a1 = vert(root0 + Z * 0.012, IRON), vert(root0 - Z * 0.012, IRON); c = vert(end, WORN)
        bm.faces.new((a0, a1, c) if sgn < 0 else (c, a1, a0))


L = build('SMB_Lize_Chain_Link', link)
B = build('SMB_Lize_Chain_Barb', barb)
L.location, B.location = (1.5, 0, 1.0), (1.8, 0, 1.0)
mat = bpy.data.materials.get('MAT_Lize_Chain') or bpy.data.materials.new('MAT_Lize_Chain')
mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Col'
bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); nt.links.new(at.outputs['Color'], bs.inputs['Emission Color'])
bs.inputs['Emission Strength'].default_value = 0.5; bs.inputs['Metallic'].default_value = 0.7; bs.inputs['Roughness'].default_value = 0.55
nt.links.new(bs.outputs[0], out.inputs['Surface'])
for o in (L, B):
    o.data.materials.append(mat)
# (a length of it to be looked at: up out of the ground in a curve, each link a quarter turned from the last, the barb at its end)
at_, way = Vector((2.3, 0, 0.0)), Vector((0, 0.25, 1)).normalized()
for i in range(14):
    way = (way + Vector((0, 0.035, -0.012))).normalized()
    o = bpy.data.objects.new(f'SMB_Lize_Chain_Look{i:02d}', B.data if i == 13 else L.data); col.objects.link(o)
    o.location = at_ if i < 13 else at_ - way * (PITCH / 2 - 0.03)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = way.to_track_quat('Y', 'Z') @ Matrix.Rotation(math.pi / 2 * (i % 2), 4, 'Y').to_quaternion()
    at_ = at_ + way * PITCH

# ---- out, for the game ----
blob = {'position': [], 'normal': [], 'colour': [], 'index': []}; parts = {}; base = 0; tris = 0
for name, ob in (('link', L), ('barb', B)):
    me = ob.data; nv = len(me.vertices)
    co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    cc = np.empty(nv * 4, dtype=np.float32); me.attributes['Col'].data.foreach_get('color', cc); cc = cc.reshape(-1, 4)[:, :3]
    kk = np.empty(nv, dtype=np.int32); me.attributes['Kind'].data.foreach_get('value', kk)
    me.calc_loop_triangles()
    tr = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', tr)
    # (as it lies in Blender, along y; in the game y is up, so: along y still, Blender's z to the game's z, x to x)
    blob['position'].append(co.astype('<f4'))
    blob['normal'].append(np.concatenate([np.clip(np.round(no * 127), -127, 127).astype(np.int8).view(np.uint8), np.zeros((nv, 1), np.uint8)], 1))
    blob['colour'].append(np.concatenate([np.clip(np.round(cc * 255), 0, 255).astype(np.uint8), kk.astype(np.uint8)[:, None]], 1))
    blob['index'].append((tr + base).astype('<u2'))
    parts[name] = [tris * 3, len(tr)]; base += nv; tris += len(tr) // 3
blobs = [np.concatenate(blob[k]).tobytes() for k in ('position', 'normal', 'colour', 'index')]
blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
head = json.dumps({'verts': base, 'tris': tris, 'parts': parts, 'pitch': round(PITCH, 4), 'barb': BARB, 'arrays': ['position', 'normal', 'colour', 'index'], 'sizes': [len(b) for b in blobs]}, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(OUT, 'wb') as f:
    f.write(b'LIZC' + struct.pack('<I', len(head)) + head + b''.join(blobs))
print('lize-chain.bin', base, 'points', tris, 'triangles', parts, 'pitch', round(PITCH, 4), round(os.path.getsize(OUT) / 1e3, 1), 'kB')
