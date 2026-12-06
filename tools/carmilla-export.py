# Carmilla, out of Blender for the game: written as Sister Lize is (tools/lize-export.py is read and run under her
# names), her own pieces listed here: what each is made of, its colour, and how many triangles it may have.
#   exec in Blender with blender/carmilla.blend open and built (tools/carmilla-model.py, STAGE='all'):
#   writes public/models/carmilla.bin ('LIZ1') and public/models/carmilla-face.png; or, if she was built with her
#   wings (carmilla-model.py, WINGS), public/models/carmilla-winged.bin: the same body, point for point and joint for
#   joint, her wings' joints after all of hers and their skin, bones and claws after all her pieces.
#   (OUT and FACE may be given, as paths, to write elsewhere: a check that the file comes out as it was.)
#   (FACE_ROUND 1, as the model was built, and HEAD_INTO, pairs of paths: her own head laid into the files as they were,
#   all the rest of her kept byte for byte: see the foot of this file.)
import bpy, os

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
SKIN, CLOTH, HAIR, LEATHER, METAL, FACEK = range(6)
BLACK, NIGHT, SILVER, CRIMSON, RUBY, WHITE, IRON = '#0e0e13', '#1e2238', '#c9ccd8', '#7d1022', '#d21b34', '#efebe6', '#1a1a21'
# (FACE_ROUND 1: her own head, laid out in rows, its points never cut down: what is made ships, as her wings)
FACE_ROUND = globals().get('FACE_ROUND', 1)
# (with her own head and no HEAD_INTO given, her head alone is laid into the game's two files as they stand, all else of
# them kept byte for byte, and this build's whole export goes aside to shots/: her body built again never comes out
# to the byte, and those who pose her pose the body in the files)
SPLICE = FACE_ROUND and not globals().get('HEAD_INTO')
PIECES = [('head', 24000 if FACE_ROUND else 9000, FACEK, '#f6e6e0'), ('hands', 6000, LEATHER, CRIMSON), ('body', 1500, SKIN, '#f6e6e0'), ('hair_base', 2500, HAIR, '#f3e7c4'), ('hair_locks', 30000, HAIR, None),
          ('hairband', 500, METAL, IRON), ('hairthorns', 500, METAL, IRON), ('hairgem', 160, METAL, RUBY),
          ('suit', 14000, LEATHER, NIGHT), ('corset', 3000, LEATHER, BLACK), ('lace', 60, METAL, SILVER), ('trim', 260, METAL, SILVER), ('gauntlet', 2400, METAL, CRIMSON),
          ('greave', 2400, LEATHER, BLACK), ('skirt', 12000, CLOTH, None), ('sash', 500, CLOTH, BLACK), ('cape', 14000, CLOTH, None), ('collar', 1200, CLOTH, WHITE),
          ('stone', 160, METAL, RUBY), ('clasp', 200, METAL, SILVER),
          ('boot', 2600, LEATHER, BLACK), ('shaft', 1200, LEATHER, BLACK), ('heel', 400, LEATHER, BLACK), ('strap', 300, LEATHER, BLACK), ('cuff', 300, LEATHER, BLACK),
          ('sole', 400, CLOTH, BLACK), ('tip', 100, CLOTH, BLACK), ('zip', 200, METAL, SILVER), ('buckle', 100, METAL, SILVER),
          # (her wings: the skin dull as cloth is (leather shone pink on it in the game), dark enough that only its torn
          # edge takes a little of her blood's swell; the fingers too, ridges of the same skin since round 3 (leather's
          # line of light made them pipes); never cut down: what is made ships)
          ('wing_skin', 5000, CLOTH, None), ('wing_bone', 4000, CLOTH, None), ('wing_claw', 200, METAL, '#2a0d14')]
WINGED = any(o.name.startswith('SM_Carmilla_Wing') for o in bpy.data.collections['COL_Carmilla'].objects)
OUT = globals().get('OUT') or (os.path.join(ROOT, 'shots', 'carmilla-full.bin') if SPLICE else os.path.join(ROOT, 'public', 'models', 'carmilla-winged.bin' if WINGED else 'carmilla.bin'))
if SPLICE:
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    HEAD_INTO = [(os.path.join(ROOT, 'public', 'models', n), os.path.join(ROOT, 'public', 'models', n)) for n in ('carmilla.bin', 'carmilla-winged.bin')]
FACE = globals().get('FACE') or os.path.join(ROOT, 'public', 'models', 'carmilla-face.png')

src = open(os.path.join(ROOT, 'tools', 'lize-export.py'), encoding='utf-8').read()
for a, b in (("os.path.join(ROOT, 'public', 'models', 'lize.bin')", repr(OUT)), ("os.path.join(ROOT, 'public', 'models', 'lize-face.png')", repr(FACE)),
             ('ARM_Lize', 'ARM_Carmilla'), ('COL_Lize', 'COL_Carmilla'), ('SM_Lize_', 'SM_Carmilla_'), ('LZ face', 'CM face'), ("print('lize.bin'", "print(os.path.basename(OUT)")):
    assert a in src, a
    src = src.replace(a, b)
# (her wings' joints after all of hers: each of hers keeps its number, and so every point of her its bytes)
a = 'index = {b.name: i for i, b in enumerate(order)}'
assert a in src
src = src.replace(a, "order = [b for b in order if 'Wing' not in b.name] + [b for b in order if 'Wing' in b.name]\n" + a)
i, j = src.index('PIECES = ['), src.index('def piece_of(ob):')
src = src[:i] + 'PIECES = ' + repr(PIECES) + '\n' + src[j:]
# (where a piece carries the normals the light should take (`SoftN`: her own head, tools/carmilla-model.py FACE_SOFT),
# those are written in place of its form's own; no other piece has them, so with FACE_ROUND 0 nothing changes)
a = "me.vertices.foreach_get('normal', no);"
assert a in src
src = src.replace(a, a + " (me.attributes['SoftN'].data.foreach_get('vector', no) if 'SoftN' in me.attributes else None);")
# (her rig's place brought up to date first: run in the same call as the build, the rig's lift onto her heels was not
# yet in its matrix, and every joint came out 4.5 cm low)
bpy.context.view_layer.update()
ns = {'__name__': '__main__', 'OUT': OUT, 'FACE': FACE}
exec(compile(src, 'lize-export.py (as Carmilla)', 'exec'), ns)

# ---- with her wings: her body as it was given to the game, the wings laid onto it ----
# Her body built again does not come out to the byte as it did (QuadriFlow and the cutting down of each piece to its
# triangles do not always fall the same way: 2026-12-05, some 470 points of her head and the weights of her stone
# differed, by as much as 17 cm). Those who pose her pose the body that is in carmilla.bin; so the winged file is that
# file's body, point for point, and only the wings are from this build: their points, their triangles (numbered after
# hers) and their joints, which come after all of hers. Her own joints must be the same in both, or nothing is written.
if WINGED and not (FACE_ROUND and globals().get('HEAD_INTO')):
    import json, struct
    import numpy as np
    BASE = globals().get('BASE') or os.path.join(ROOT, 'public', 'models', 'carmilla.bin')
    def read(f):
        b = open(f, 'rb').read(); hl = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + hl]); at = 8 + hl; arr = {}
        for n, sz in zip(h['arrays'], h['sizes']):
            arr[n] = b[at:at + sz]; at += sz
        return h, arr
    hb, ab = read(BASE); hn, an = read(OUT)
    J0 = len(hb['joints'])
    assert hn['joints'][:J0] == hb['joints'], 'her own joints are not as they were: nothing written'
    assert all('Wing' in j['name'] for j in hn['joints'][J0:])
    wings = [r for r in ns['report'] if 'Wing' in r[0]]
    NW, TW = sum(r[3] for r in wings), sum(r[2] for r in wings)
    nb, tb, nn, tn = hb['verts'], hb['tris'], hn['verts'], hn['tris']
    per = {'position': 12, 'normal': 4, 'colour': 4, 'uv': 4, 'bones': 4, 'weights': 4}
    N, T = nb + NW, tb + TW
    blobs = [ab[k][:nb * w] + an[k][(nn - NW) * w:nn * w] for k, w in per.items()]
    iw = lambda h: '<u2' if h['index'] == 16 else '<u4'
    ib = np.frombuffer(ab['index'], dtype=iw(hb), count=tb * 3).astype(np.int64)
    iwn = np.frombuffer(an['index'], dtype=iw(hn), count=tn * 3).astype(np.int64)[(tn - TW) * 3:] - (nn - NW) + nb
    assert iwn.min() >= nb and iwn.max() < N
    blobs.append(np.concatenate([ib, iwn]).astype('<u2' if N < 65536 else '<u4').tobytes())
    blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
    head = dict(hb, verts=N, tris=T, index=16 if N < 65536 else 32, joints=hn['joints'], sizes=[len(b) for b in blobs])
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    with open(OUT, 'wb') as f:
        f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
    print(os.path.basename(OUT), 'is', os.path.basename(BASE), '(', nb, 'points', tb, 'triangles', J0, 'joints ) and her wings:', NW, 'points', TW, 'triangles', len(hn['joints']) - J0, 'joints;',
          N, 'points', T, 'triangles in all,', round(os.path.getsize(OUT) / 1e6, 2), 'MB')

# ---- her head alone, laid into files as they were (HEAD_INTO: pairs of paths, the file as it was and where to write it) ----
# Her body built again does not come out to the byte (above): so a new head is given to the game by taking every
# point and triangle of the file as it was but those of its head (all of them of the painted face, stuff 5, one run),
# and putting this build's head in their place. Her body, hair, crown, clothes and wings stay byte for byte; the
# triangles after the head are only numbered on by how many more points the head has; the joints are the old file's,
# and this build's must be the same, or nothing is written. With FACE_ROUND 0 the old head is put back as it was, and
# each file comes out the same to the byte.
if globals().get('HEAD_INTO'):
    import json, struct
    import numpy as np
    def read_liz(f):
        b = open(f, 'rb').read(); hl = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + hl]); at = 8 + hl; arr = {}
        for n, sz in zip(h['arrays'], h['sizes']):
            arr[n] = b[at:at + sz]; at += sz
        return h, arr
    PER = {'position': 12, 'normal': 4, 'colour': 4, 'uv': 4, 'bones': 4, 'weights': 4}
    def head_of(h, a):
        N, T = h['verts'], h['tris']
        k = np.frombuffer(a['colour'], np.uint8, N * 4)[3::4]; hv = np.where(k == FACEK)[0]
        assert len(hv) and hv.max() - hv.min() + 1 == len(hv), 'the head is not one run of points'
        idx = np.frombuffer(a['index'], '<u2' if h['index'] == 16 else '<u4', T * 3).astype(np.int64).reshape(-1, 3)
        ht = np.where(((idx >= hv.min()) & (idx <= hv.max())).any(1))[0]
        assert ht.max() - ht.min() + 1 == len(ht) and ((idx[ht] >= hv.min()) & (idx[ht] <= hv.max())).all(), "the head's triangles are not one run"
        return hv.min(), hv.max() + 1, ht.min(), ht.max() + 1, idx
    hn, an = read_liz(OUT)
    v0n, v1n, t0n, t1n, idn = head_of(hn, an)
    for base, out in HEAD_INTO:
        hb, ab = read_liz(base)
        J0 = min(len(hb['joints']), len(hn['joints']))
        assert hn['joints'][:J0] == hb['joints'][:J0], "this build's joints are not those of " + base + ': nothing written'
        v0, v1, t0, t1, idb = head_of(hb, ab)
        if FACE_ROUND:
            NH = v1n - v0n
            blobs = [ab[k][:v0 * w] + an[k][v0n * w:v1n * w] + ab[k][v1 * w:hb['verts'] * w] for k, w in PER.items()]
            newt = idn[t0n:t1n] - v0n + v0
        else:
            NH = v1 - v0
            blobs = [ab[k][:hb['verts'] * w] for k in PER for w in [PER[k]]]
            newt = idb[t0:t1]
        sh = NH - (v1 - v0)
        after = idb[t1:]; after = np.where(after >= v1, after + sh, after)
        tri = np.concatenate([idb[:t0], newt, after]); N = int(hb['verts'] + sh); T = len(tri)
        blobs.append(tri.astype('<u2' if N < 65536 else '<u4').tobytes())
        blobs = [b + b'\0' * (-len(b) % 4) for b in blobs]
        head = dict(hb, verts=N, tris=T, index=16 if N < 65536 else 32, sizes=[len(b) for b in blobs])
        hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
        with open(out, 'wb') as f:
            f.write(b'LIZ1' + struct.pack('<I', len(hj)) + hj + b''.join(blobs))
        print(os.path.basename(out), 'from', os.path.basename(base), ': head', v1 - v0, 'points', t1 - t0, 'triangles ->', NH, 'points', T - (hb['tris'] - (t1 - t0)), 'triangles;',
              N, 'points', T, 'triangles,', len(hb['joints']), 'joints (the same),', round(os.path.getsize(out) / 1e6, 2), 'MB')
