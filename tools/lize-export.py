# Lize, out of Blender for the game: one light mesh (every piece of her joined, each point with its colour, its stuff,
# its bones), her joints as she stands to be skinned, the chains that swing; and her face's painting beside it.
#   exec in Blender with blender/lize.blend open and built (tools/lize-model.py, SECTION='all'):
#   writes public/models/lize.bin and public/models/lize-face.png.
#
# lize.bin: 'LIZ1', the length of a JSON header, the header (padded to 4), then the arrays it names, one after another:
#   position f32 x3 (m, y up, she faces +z, her left +x) · normal i8 x3 and how far the face's painting shows u8 ·
#   colour u8 x3 (sRGB) and stuff u8 (0 skin, 1 cloth, 2 hair, 3 leather, 4 metal, 5 her face) · uv u16 x2 (the
#   painting's) · bones u8 x4 · weights u8 x4 · triangles u16 or u32 x3.
import bpy, json, struct, math, os
import numpy as np

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
OUT, FACE = os.path.join(ROOT, 'public', 'models', 'lize.bin'), os.path.join(ROOT, 'public', 'models', 'lize-face.png')
arm = bpy.data.objects['ARM_Lize']
conv = lambda v: (v[0], v[2], -v[1])
hexc = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
to_srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)

# ---- her joints: the game's names for the ones it moves her by; the rest (what swings) as they are ----
NAMES = {'pelvis': 'Hips', 'spine': 'Spine', 'chest': 'Chest', 'neck': 'Neck', 'head': 'Head'}
for S in 'LR':
    NAMES.update({f'clav{S}': f'{S}Clav', f'arm{S}': f'{S}Arm', f'fore{S}': f'{S}Fore', f'hand{S}': f'{S}Hand', f'thigh{S}': f'{S}UpLeg', f'shin{S}': f'{S}Leg', f'foot{S}': f'{S}Foot'})
order = []
def walk(b):
    order.append(b)
    for c in b.children:
        walk(c)
for b in arm.data.bones:
    if b.parent is None:
        walk(b)
index = {b.name: i for i, b in enumerate(order)}
MW = arm.matrix_world
joints = [{'name': NAMES.get(b.name, b.name), 'parent': index[b.parent.name] if b.parent else -1,
           'head': [round(x, 5) for x in conv(MW @ b.head_local)], 'tail': [round(x, 5) for x in conv(MW @ b.tail_local)],
           **({'spring': b['spring']} if 'spring' in b else {})} for b in order]
assert len(joints) < 256

# ---- what each piece is: how many triangles it may have, its stuff, its colour (None: painted on its points) ----
SKIN, CLOTH, HAIR, LEATHER, METAL, FACEK = range(6)
PIECES = [('head', 9000, FACEK, '#fae6dc'), ('hands', 9000, SKIN, '#fae6dc'), ('body', 1500, SKIN, '#fae6dc'), ('hair_base', 2500, HAIR, '#f3f1f8'), ('hair_locks', 24000, HAIR, None),
          ('top', 8000, CLOTH, '#18171c'), ('skirt', 12000, CLOTH, None), ('hood', 7000, CLOTH, None), ('cape', 8000, CLOTH, None), ('tights', 2500, LEATHER, '#24212a'), ('sash', 500, CLOTH, '#18171c'),
          ('boot', 2600, LEATHER, '#1d1b20'), ('shaft', 1200, LEATHER, '#1d1b20'), ('heel', 400, LEATHER, '#1d1b20'), ('strap', 300, LEATHER, '#1d1b20'), ('cuff', 300, LEATHER, '#1d1b20'),
          ('sole', 400, CLOTH, '#18171c'), ('tip', 100, CLOTH, '#18171c'), ('zip', 200, METAL, '#b9bcc6'), ('buckle', 100, METAL, '#e2b04e'), ('pendant', 200, METAL, '#e2b04e'), ('bail', 150, METAL, '#e2b04e')]
def piece_of(ob):
    key = ob.name[len('SM_Lize_'):].lower()
    return next((p for p in PIECES if key == p[0] or (key.startswith(p[0]) and key[len(p[0]):].lstrip('-').isdigit())), None)

arm.data.pose_position = 'REST'
bpy.context.view_layer.update()
pos, nrm, col, kind, front, uvs, bi, bw, tris = [], [], [], [], [], [], [], [], []
base = 0
report = []
for ob in [o for o in bpy.data.collections['COL_Lize'].objects if o.type == 'MESH']:
    pc = piece_of(ob)
    assert pc, ob.name
    _, budget, kd, colour = pc
    # (as she is made, without what is only for the picture: the dark line round her, the cloth's thickness, the finer faces)
    off = [m for m in ob.modifiers if m.type in ('SOLIDIFY', 'SUBSURF') and m.show_viewport]
    for m in off:
        m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    eo = ob.evaluated_get(dg); me = eo.to_mesh(); me.calc_loop_triangles(); n0 = len(me.loop_triangles); eo.to_mesh_clear()
    dec = None
    if n0 > budget * 1.1:
        dec = ob.modifiers.new('Game', 'DECIMATE'); dec.ratio = budget / n0
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    eo = ob.evaluated_get(dg); me = eo.to_mesh(); me.calc_loop_triangles()
    nv = len(me.vertices)
    M = np.array(eo.matrix_world)
    co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    no = np.empty(nv * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); no /= np.linalg.norm(no, axis=1, keepdims=True) + 1e-12
    pos.append(np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1)); nrm.append(np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1))
    if colour is None:
        c = np.empty(nv * 4, dtype=np.float32); me.color_attributes['Dye'].data.foreach_get('color', c)
        col.append(np.clip(to_srgb(c.reshape(-1, 4)[:, :3]) * 255, 0, 255))
    else:
        col.append(np.tile(np.array(hexc(colour), dtype=np.float64), (nv, 1)))
    kind.append(np.full(nv, kd))
    uv = np.zeros((nv, 2)); fr = np.zeros(nv)
    if kd == FACEK:
        lu = np.empty(len(me.loops) * 2); me.uv_layers['Face'].data.foreach_get('uv', lu)
        lv = np.empty(len(me.loops), dtype=np.int64); me.loops.foreach_get('vertex_index', lv)
        uv[lv] = lu.reshape(-1, 2)
        f_ = np.empty(nv, dtype=np.float32); me.attributes['Front'].data.foreach_get('value', f_); fr = f_.astype(np.float64)
    uvs.append(np.clip(uv, 0, 1)); front.append(np.clip(fr, 0, 1))
    # (its bones: carried whole by one, or each point by the four that move it most)
    I = np.zeros((nv, 4), dtype=np.int64); Wt = np.zeros((nv, 4))
    if ob.parent_type == 'BONE':
        I[:, 0] = index[ob.parent_bone]; Wt[:, 0] = 1
    else:
        gname = [g.name for g in ob.vertex_groups]
        for v in me.vertices:
            g = sorted(((x.weight, index[gname[x.group]]) for x in v.groups if gname[x.group] in index and x.weight > 0), reverse=True)[:4]
            if not g:
                g = [(1.0, index['chest'])]
            for j, (w_, i_) in enumerate(g):
                I[v.index, j] = i_; Wt[v.index, j] = w_
    Wt /= Wt.sum(1, keepdims=True)
    bi.append(I); bw.append(Wt)
    t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t)
    tris.append(t.reshape(-1, 3) + base); base += nv
    report.append((ob.name, n0, len(me.loop_triangles), nv))
    eo.to_mesh_clear()
    if dec:
        ob.modifiers.remove(dec)
    for m in off:
        m.show_viewport = True
arm.data.pose_position = 'POSE'
bpy.context.view_layer.update()

pos, nrm, col, kind, front, uvs, bi, bw, tris = (np.concatenate(a) for a in (pos, nrm, col, kind, front, uvs, bi, bw, tris))
N, T = len(pos), len(tris)
# (the weights as bytes, summing to 255 exactly: what rounding loses goes to the greatest)
w8 = np.round(bw * 255).astype(np.int64); w8[:, 0] += 255 - w8.sum(1)
blobs = [pos.astype('<f4').tobytes(),
         np.concatenate([np.clip(np.round(nrm * 127), -127, 127).astype(np.int8).view(np.uint8), np.round(front * 255).astype(np.uint8)[:, None]], 1).tobytes(),
         np.concatenate([np.round(col).astype(np.uint8), kind.astype(np.uint8)[:, None]], 1).tobytes(),
         np.round(uvs * 65535).astype('<u2').tobytes(), bi.astype(np.uint8).tobytes(), w8.astype(np.uint8).tobytes(),
         tris.astype('<u2' if N < 65536 else '<u4').tobytes()]
blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
head = {'verts': N, 'tris': T, 'index': 16 if N < 65536 else 32, 'joints': joints, 'springs': json.loads(arm.data['springs']),
        'arrays': ['position', 'normal', 'colour', 'uv', 'bones', 'weights', 'index'], 'sizes': [len(b) for b in blobs]}
hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'wb') as f:
    f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
# ---- her face's painting, smaller ----
img = bpy.data.images['LZ face'].copy(); img.scale(2048, 2048); img.filepath_raw = FACE; img.file_format = 'PNG'; img.save(); bpy.data.images.remove(img)
for r in report:
    print(r)
print('lize.bin', N, 'points', T, 'triangles', len(joints), 'joints', round(os.path.getsize(OUT) / 1e6, 2), 'MB; face', round(os.path.getsize(FACE) / 1e3), 'kB')
