# The dancers of her ball, out of Blender into the file the game reads: public/models/carmilla-dancer.bin.
#   exec in Blender with blender/carmilla-dancer.blend open, after tools/carmilla-dancer-model.py has built them.
#
# It is the game's LIZ1 laid out ('LIZ1'-like: four bytes, u32 header length, a JSON header padded to four, then the
# arrays the header names, each padded to four) under its own name 'LIZD', because a dancer is not a body for
# src/lize-body.js: it is drawn instanced, has 14 joints and no legs to pose (loadBody wants 19 by name and throws),
# and carries TWO shapes on one topology, he who leads and she who follows, chosen per dancer by `aKind`. So:
#   position, normal, colour       his shape  (f32 x3; i8 x3 + a spare byte; u8 x4)
#   position2, normal2, colour2    hers, point for point the same
#   part      u8 a point (padded): 0 cloak or skirt, 2 blade, 3 glove, 4 mantle, 5 gold or a band, 6 dark within the
#             cowl, 7 leather, 8 other cloth (1 is the game's mask, made by the game)
#   bones, weights   u8 x4 each, two used: two joints a point at the most, weights summing to 255 (his)
#   bones2, weights2 the same for her (her skirt hangs from her waist where his cloak hangs from his shoulders)
#   index     u16 x3 a triangle
# colour: when its fourth byte is 0 the three are a fixed colour in sRGB; when 255, the point takes the dancer's own
# colour (`aCol`) and the first byte is how much of it, x2/255 (128 = as it is).
# The header also holds the joints of each (name, parent, head and tail in game metres, the hold as made), where each
# palm is, and the blade's way out of the sleeve (`blade`: the forearm's back end, the grip, the way, its length).
import bpy, json, os, struct, math
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
OUT = os.path.join(ROOT, 'public', 'models', 'carmilla-dancer.bin')
ORDER = ['garment', 'hemtrim', 'torso', 'belt', 'mantle', 'mantletrim', 'cowl', 'head', 'sleeveL', 'sleeveR', 'handL', 'handR', 'legL', 'legR', 'blade']
KINDS = ('Lead', 'Follow')
conv = lambda v: (v[0], v[2], -v[1])

def srgb8(c):
    c = max(0.0, min(1.0, c)); s = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return int(round(s * 255))

def read(k, name, joint_names):
    ob = bpy.data.objects['SM_Dancer_%s_%s' % (k, name)]; me = ob.data
    P = [Vector(conv(v.co)) for v in me.vertices]
    T = []
    for poly in me.polygons:
        vs = list(poly.vertices)
        for i in range(1, len(vs) - 1): T.append((vs[0], vs[i], vs[i + 1]))
    # (normals by the faces about each point; points that lie on one another in a piece (a seam) share theirs)
    N = [Vector() for _ in P]
    for a, b, c in T:
        n = (P[b] - P[a]).cross(P[c] - P[a])
        for i in (a, b, c): N[i] += n
    key = {}
    for i, p in enumerate(P): key.setdefault((round(p.x, 5), round(p.y, 5), round(p.z, 5)), []).append(i)
    for same in key.values():
        if len(same) > 1:
            s = sum((N[i] for i in same), Vector())
            for i in same: N[i] = s.copy()
    N = [n.normalized() if n.length > 1e-12 else Vector((0, 1, 0)) for n in N]
    dye = me.attributes['dye'].data; part = me.attributes['part'].data
    C = [tuple(dye[i].color) for i in range(len(P))]; PT = [part[i].value for i in range(len(P))]
    gi = {g.index: g.name for g in ob.vertex_groups}; BW = []
    for v in me.vertices:
        ws = sorted(((g.weight, joint_names.index(gi[g.group])) for g in v.groups if g.weight > 0), reverse=True)[:2]
        if not ws: ws = [(1.0, joint_names.index('Chest'))]
        BW.append(ws)
    return P, N, C, PT, BW, T

def main():
    arms = {k: bpy.data.objects['ARM_Dancer_' + k] for k in KINDS}
    joints = {k: json.loads(arms[k]['joints']) for k in KINDS}
    names = [j['name'] for j in joints['Lead']]
    assert names == [j['name'] for j in joints['Follow']] and len(names) < 256
    pos, nor, col, part, index = {k: [] for k in KINDS}, {k: [] for k in KINDS}, {k: [] for k in KINDS}, [], []
    bones, weights = {k: [] for k in KINDS}, {k: [] for k in KINDS}
    pieces = []
    for name in ORDER:
        got = {k: read(k, name, names) for k in KINDS}
        L, F = got['Lead'], got['Follow']
        assert len(L[0]) == len(F[0]) and L[5] == F[5], ('not one topology', name)
        assert L[3] == F[3], ('parts differ', name)
        base = len(part)
        for k in KINDS:
            P, N, C, _, _, _ = got[k]; pos[k] += P; nor[k] += N; col[k] += C
        part += L[3]
        for k in KINDS:
            for ws in got[k][4]:
                b = [w[1] for w in ws] + [ws[0][1]] * (2 - len(ws)); w = [w[0] for w in ws] + [0.0] * (2 - len(ws))
                s = sum(w); q = [int(round(255 * x / s)) for x in w]; q[0] += 255 - sum(q)
                bones[k].append(b); weights[k].append(q)
        index += [(a + base, b + base, c + base) for a, b, c in L[5]]
        pieces.append({'name': name, 'part': L[3][0], 'verts': len(L[0]), 'tris': len(L[5])})
    nv, nt = len(part), len(index)
    assert nv < 65536
    def b_pos(P): return b''.join(struct.pack('<3f', *p) for p in P)
    def b_nor(N): return b''.join(struct.pack('<3bB', *[max(-127, min(127, int(round(c * 127)))) for c in n], 0) for n in N)
    def b_col(C):
        out = bytearray()
        for r, g, b, t in C:
            if t > 0.5: out += bytes((max(0, min(255, int(round(r / 2 * 255)))), 0, 0, 255))
            else: out += bytes((srgb8(r), srgb8(g), srgb8(b), 0))
        return bytes(out)
    pad = lambda b: b + b'\0' * (-len(b) % 4)
    arrays = [('position', b_pos(pos['Lead'])), ('normal', b_nor(nor['Lead'])), ('colour', b_col(col['Lead'])),
              ('position2', b_pos(pos['Follow'])), ('normal2', b_nor(nor['Follow'])), ('colour2', b_col(col['Follow'])),
              ('part', bytes(part)), ('bones', b''.join(bytes((b[0], b[1], 0, 0)) for b in bones['Lead'])), ('weights', b''.join(bytes((w[0], w[1], 0, 0)) for w in weights['Lead'])),
              ('bones2', b''.join(bytes((b[0], b[1], 0, 0)) for b in bones['Follow'])), ('weights2', b''.join(bytes((w[0], w[1], 0, 0)) for w in weights['Follow'])),
              ('index', b''.join(struct.pack('<3H', *t) for t in index))]
    arrays = [(n, pad(b)) for n, b in arrays]
    head = {'kind': 'dancer', 'verts': nv, 'tris': nt, 'index': 16, 'shapes': ['lead', 'follow'], 'mask': [0, 1.672, 0.118],
            'joints': {'lead': joints['Lead'], 'follow': joints['Follow']}, 'names': names,
            'palms': {'lead': json.loads(arms['Lead']['palms']), 'follow': json.loads(arms['Follow']['palms'])},
            'blade': {'lead': json.loads(arms['Lead']['blade']), 'follow': json.loads(arms['Follow']['blade'])},
            'apart': 0.60, 'pieces': pieces, 'arrays': [n for n, _ in arrays], 'sizes': [len(b) for _, b in arrays]}
    hj = json.dumps(head, separators=(',', ':')).encode('utf-8'); hj += b' ' * (-len(hj) % 4)
    data = b'LIZD' + struct.pack('<I', len(hj)) + hj + b''.join(b for _, b in arrays)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'wb').write(data)
    print('piece          points  triangles (each figure; the same for both)')
    for p in pieces: print('%-13s %7d %10d' % (p['name'], p['verts'], p['tris']))
    print('total         %7d %10d   joints %d   file %s, %d bytes' % (nv, nt, len(names), OUT, len(data)))

main()

# ---- and the Court's watchers: public/models/carmilla-watcher.bin, 'LIZW', the same layout with ONE shape (sat
# upright, as made): position, normal, colour, part (9: the stool), bones, weights, index. Its header holds the twelve
# joints (name, parent, head), the poses the game's vertex shader turns them by (`pose`: three sittings, the clap, the
# cheer and the hips' lift on their feet), and where the mask is laid. Made by STAGE 'watcher' (or 'all') of the model.
W_OUT = os.path.join(ROOT, 'public', 'models', 'carmilla-watcher.bin')
W_ORDER = ['stool', 'cloak', 'torso', 'belt', 'mantle', 'mantletrim', 'cowl', 'head', 'sleeveL', 'handL', 'sleeveR', 'handR', 'legL', 'legR']

def watchers():
    info = json.loads(bpy.data.objects['SM_Watcher_stool']['watcher']); names = [j['name'] for j in info['joints']]
    pos, nor, col, part, bones, weights, index, pieces = [], [], [], [], [], [], [], []
    for name in W_ORDER:
        ob = bpy.data.objects['SM_Watcher_%s' % name]     # (its points are read as made: where it is shown does not count)
        P, N, C, PT, BW, T = read_ob(ob, names)
        base = len(part); pos += P; nor += N; col += C; part += PT
        for ws in BW:
            b = [w[1] for w in ws] + [ws[0][1]] * (2 - len(ws)); w = [w[0] for w in ws] + [0.0] * (2 - len(ws))
            s = sum(w); q = [int(round(255 * x / s)) for x in w]; q[0] += 255 - sum(q); bones.append(b); weights.append(q)
        index += [(a + base, b + base, c + base) for a, b, c in T]
        pieces.append({'name': name, 'part': PT[0], 'verts': len(P), 'tris': len(T)})
    pad = lambda b: b + b'\0' * (-len(b) % 4)
    arrays = [('position', b''.join(struct.pack('<3f', *p) for p in pos)),
              ('normal', b''.join(struct.pack('<3bB', *[max(-127, min(127, int(round(c * 127)))) for c in n], 0) for n in nor)),
              ('colour', b''.join(bytes((max(0, min(255, int(round(r / 2 * 255)))), 0, 0, 255)) if t > 0.5 else bytes((srgb8(r), srgb8(g), srgb8(b_), 0)) for r, g, b_, t in col)),
              ('part', bytes(part)), ('bones', b''.join(bytes((b[0], b[1], 0, 0)) for b in bones)), ('weights', b''.join(bytes((w[0], w[1], 0, 0)) for w in weights)),
              ('index', b''.join(struct.pack('<3H', *t) for t in index))]
    arrays = [(n, pad(b)) for n, b in arrays]
    head = {'kind': 'watcher', 'verts': len(part), 'tris': len(index), 'index': 16, 'mask': info['mask'], 'joints': info['joints'], 'names': names,
            'pose': info['pose'], 'pieces': pieces, 'arrays': [n for n, _ in arrays], 'sizes': [len(b) for _, b in arrays]}
    hj = json.dumps(head, separators=(',', ':')).encode('utf-8'); hj += b' ' * (-len(hj) % 4)
    data = b'LIZW' + struct.pack('<I', len(hj)) + hj + b''.join(b for _, b in arrays)
    open(W_OUT, 'wb').write(data)
    print('watcher piece  points  triangles')
    for p in pieces: print('%-13s %7d %10d' % (p['name'], p['verts'], p['tris']))
    print('total         %7d %10d   joints %d   file %s, %d bytes' % (len(part), len(index), len(names), W_OUT, len(data)))

def read_ob(ob, joint_names):
    me = ob.data; P = [Vector(conv(v.co)) for v in me.vertices]; T = []
    for poly in me.polygons:
        vs = list(poly.vertices)
        for i in range(1, len(vs) - 1): T.append((vs[0], vs[i], vs[i + 1]))
    N = [Vector() for _ in P]
    for a, b, c in T:
        n = (P[b] - P[a]).cross(P[c] - P[a])
        for i in (a, b, c): N[i] += n
    N = [n.normalized() if n.length > 1e-12 else Vector((0, 1, 0)) for n in N]
    dye = me.attributes['dye'].data; part = me.attributes['part'].data
    gi = {g.index: g.name for g in ob.vertex_groups}; BW = []
    for v in me.vertices:
        ws = sorted(((g.weight, joint_names.index(gi[g.group])) for g in v.groups if g.weight > 0), reverse=True)[:2]
        BW.append(ws or [(1.0, 0)])
    return P, N, [tuple(dye[i].color) for i in range(len(P))], [part[i].value for i in range(len(P))], BW, T

if 'SM_Watcher_stool' in bpy.data.objects: watchers()
