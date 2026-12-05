# Carmilla's wings, posed and looked at in Blender (after tools/carmilla-model.py, WINGS, STAGE='all'): each of the
# poses below set on her rig and drawn to stills; and the turn of each wing bone in each pose written out for the game
# (the game's axes: x her left, y up, z before her; each turn is of a bone against its parent as the parent stands,
# all bones standing "turned no way" in the file, as loadBody stands them). Nothing here changes the model.
#   exec in Blender with blender/carmilla.blend open and built; globals: SHOW ('open', 'folded', 'his', 'flap', or a
#   list), DIR (a folder for the stills, made if missing), SIL (True: also each as a flat black shape on white).
#   Writes DIR/<pose>-<view>.png, DIR/<pose>-silhouette-<view>.png and DIR/wing-poses.json.
import bpy, math, os, json
from mathutils import Vector, Matrix, Quaternion

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
SHOW = globals().get('SHOW', ['open', 'folded', 'his'])
SHOW = [SHOW] if isinstance(SHOW, str) else SHOW
DIR = globals().get('DIR') or os.path.join(ROOT, 'shots', 'carmilla-wings')
SIL = globals().get('SIL', True)
VIEWS = globals().get('VIEWS', None)
arm = bpy.data.objects['ARM_Carmilla']
A = arm.data
WB = [b for b in A.bones if 'Wing' in b.name]
assert WB, 'built without her wings (WINGS)'
q_ax = lambda ax, deg: Quaternion(Vector(ax).normalized(), math.radians(deg))


BOW = {'b': 8, 'c': 14}
_d = lambda n: (A.bones[n].tail_local - A.bones[n].head_local).normalized()
BOW_AXIS = {S_: _d(f'{S_}WingF2a').cross(_d(f'{S_}WingF5a')).normalized() for S_ in 'LR'}


def wing_quats(spec, side, bow=True):
    """The turn of each bone of one wing against its parent, from `spec` (as the left wing; the right is its mirror):
    {bone tail: [('rot', axis, deg) ... ] or ('aim', direction)}, all in her own frame (Blender's axes, as she stands
    made, her chest unturned). Bones not named are not turned."""
    k = 1 if side == 'L' else -1
    mir = lambda v: Vector((v[0] * k, v[1], v[2]))
    mq = lambda q: q if k > 0 else Quaternion((q.w, q.x, -q.y, -q.z))
    G, out = {}, {}
    for b in [b for b in WB if b.name.startswith(side)]:
        tail = b.name[len(side) + 4:]
        Gp = G.get(b.parent.name, Quaternion()) if b.parent and 'Wing' in b.parent.name else Quaternion()
        s = spec.get(tail)
        if s is None and bow and tail[:1] == 'F' and tail[-1] in 'bc':
            # (each finger bowed toward the trailing edge: its second bone 8 degrees, its third 14 (taste-critic, round 3);
            # about the wing's own face as made, so the same turn bends any finger toward the one behind it)
            ql = Quaternion(BOW_AXIS[side], math.radians(BOW[tail[-1]]))
        elif s is None:
            ql = Quaternion()
        elif s[0] == 'aim':
            d0 = (b.tail_local - b.head_local).normalized()
            cur = Gp @ d0
            Gb = cur.rotation_difference(mir(Vector(s[1])).normalized()) @ Gp
            ql = Gp.inverted() @ Gb
        else:
            ql = Quaternion()
            for _, ax, deg in s:
                ql = mq(q_ax(ax, deg)) @ ql
        G[b.name] = Gp @ ql
        out[b.name] = ql
    return out


# ---- the poses. Raise: about her front-to-back axis (y); sweep back: about up (z); the fingers spread or gather in
# the plane of the wing. Each wing its own: the near one higher in his picture ----
POSES = {
    'open': {},
    'flap': {'Arm': [('rot', (0, 1, 0), 28)], 'Fore': [('rot', (0, 1, 0), 12)], 'F3a': [('rot', (0, 1, 0), 8)], 'F4a': [('rot', (0, 1, 0), 10)], 'F5a': [('rot', (0, 1, 0), 12)]},
    # (gathered behind her back, small: the arm down her back, the forearm up along it, the fingers down along that;
    # the game takes them on to nothing by LWingRoot's scale)
    'folded': {'Arm': ('aim', (0.3, 0.55, -1.0)), 'Fore': ('aim', (0.04, 1.0, 0.4)), 'Hand': ('aim', (0.0, 0.1, -1.0)),
               'F2a': ('aim', (0.03, 0.12, -1.0)), 'F2b': ('aim', (0.02, 0.1, -1.0)), 'F2c': ('aim', (0.02, 0.1, -1.0)),
               'F3a': ('aim', (0.06, 0.16, -1.0)), 'F3b': ('aim', (0.04, 0.14, -1.0)), 'F3c': ('aim', (0.03, 0.12, -1.0)),
               'F4a': ('aim', (0.09, 0.2, -1.0)), 'F4b': ('aim', (0.07, 0.18, -1.0)), 'F4c': ('aim', (0.05, 0.16, -1.0)),
               'F5a': ('aim', (0.12, 0.24, -1.0)), 'F5b': ('aim', (0.1, 0.22, -1.0)), 'F5c': ('aim', (0.08, 0.2, -1.0)),
               'Thumb': ('aim', (0.1, -0.3, 1.0))},
    # (his picture: raised high and wide over her, swept back, the fingers spread up; the near one higher)
    'hisL': {'Arm': ('aim', (0.72, 0.38, 0.58)), 'Fore': ('aim', (0.42, 0.3, 0.86)), 'Thumb': ('aim', (0.1, -0.6, 0.8)),
             'F2a': ('aim', (0.22, 0.32, 0.92)), 'F3a': ('aim', (0.74, 0.34, 0.58)), 'F4a': ('aim', (0.95, 0.3, -0.06)), 'F5a': ('aim', (0.62, 0.42, -0.66))},
    'hisR': {'Arm': ('aim', (0.88, 0.2, 0.42)), 'Fore': ('aim', (0.8, 0.12, 0.58)), 'Thumb': ('aim', (0.2, -0.6, 0.75)),
             'F2a': ('aim', (0.46, 0.1, 0.88)), 'F3a': ('aim', (0.94, 0.12, 0.3)), 'F4a': ('aim', (0.88, 0.16, -0.42)), 'F5a': ('aim', (0.42, 0.24, -0.86))},
}
SCALE = {'folded': 0.42}


def pose_wings(name):
    specL = POSES.get(name + 'L', POSES.get(name, {})); specR = POSES.get(name + 'R', POSES.get(name, {}))
    Q = {**wing_quats(specL, 'L', name != 'folded'), **wing_quats(specR, 'R', name != 'folded')}
    bpy.context.view_layer.update()
    sc = SCALE.get(name, 1.0)
    X = {}
    for b in [b for b in WB]:
        h = b.head_local
        if 'Wing' in b.parent.name:
            Xp = X[b.parent.name]
        else:
            pb = arm.pose.bones[b.parent.name]; Xp = pb.matrix @ b.parent.matrix_local.inverted()
        Xl = Matrix.Translation(h) @ Q[b.name].to_matrix().to_4x4() @ Matrix.Translation(-h)
        if b.name.endswith('WingRoot') and sc != 1.0:
            Xl = Matrix.Translation(h) @ Matrix.Scale(sc, 4) @ Matrix.Translation(-h) @ Xl
        X[b.name] = Xp @ Xl
        arm.pose.bones[b.name].matrix = X[b.name] @ b.matrix_local
        bpy.context.view_layer.update()
    conv = lambda q: [round(q.w, 5), round(q.x, 5), round(q.z, 5), round(-q.y, 5)]
    return {n: conv(q) for n, q in Q.items()}, sc


def lize_fns():
    """two_bone, aim and turn, out of tools/lize-model.py (each function alone, as written there)."""
    G = {'bpy': bpy, 'math': math, 'Vector': Vector, 'Matrix': Matrix}
    lines = open(os.path.join(ROOT, 'tools', 'lize-model.py'), encoding='utf-8').read().split('\n')
    for fn in ('two_bone', 'aim', 'turn'):
        i = next(q for q, l in enumerate(lines) if l.startswith(f'def {fn}('))
        j = next(q for q in range(i + 1, len(lines)) if lines[q] and not lines[q][0].isspace())
        exec('\n'.join(lines[i:j]), G)
    return G


def crouch():
    """His picture's crouch: down on her heels, knees high, her back rounded over them, head bowed and turned to the
    eye; one arm down before her to the ground, the other on her knee."""
    G = lize_fns()
    two_bone, aim, turn = G['two_bone'], G['aim'], G['turn']
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    P = arm.pose.bones['pelvis']; h = P.bone.head_local
    P.matrix = Matrix.Translation((0, 0.1, -0.56)) @ Matrix.Translation(h) @ Matrix.Rotation(math.radians(8), 4, 'X') @ Matrix.Translation(-h) @ P.bone.matrix_local
    bpy.context.view_layer.update()
    turn(arm, 'spine', 14, 0, 0); turn(arm, 'chest', 16, 0, 4); turn(arm, 'neck', 10, 0, 0); turn(arm, 'head', 24, -32, 6)
    for S, k in (('L', 1), ('R', -1)):
        hip = arm.pose.bones[f'thigh{S}'].head.copy()
        ank = Vector((0.13 * k, 0.05, 0.13))
        L1 = (A.bones[f'thigh{S}'].tail_local - A.bones[f'thigh{S}'].head_local).length; L2 = (A.bones[f'shin{S}'].tail_local - A.bones[f'shin{S}'].head_local).length
        kn, an = two_bone(hip, ank, L1, L2, Vector((0.25 * k, -1, 0.5)))
        aim(arm, f'thigh{S}', kn); aim(arm, f'shin{S}', an); aim(arm, f'foot{S}', an + Vector((0.02 * k, -0.11, -0.03)))
    up, fo = (A.bones['armL'].tail_local - A.bones['armL'].head_local).length, (A.bones['foreL'].tail_local - A.bones['foreL'].head_local).length
    for S, k, tgt, pole in (('R', -1, Vector((-0.12, -0.42, 0.12)), Vector((-0.6, 0.2, -0.2))), ('L', 1, Vector((0.17, -0.28, 0.6)), Vector((0.6, 0.3, -0.3)))):
        Sh = arm.pose.bones[f'arm{S}'].head.copy()
        e, w = two_bone(Sh, tgt, up, fo, pole)
        aim(arm, f'arm{S}', e); aim(arm, f'fore{S}', w); aim(arm, f'hand{S}', w + (w - e).normalized() * 0.1)


def stand():
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix()
    s = open(os.path.join(ROOT, 'tools', 'carmilla-model.py'), encoding='utf-8').read()
    i = s.index('def pose(arm):'); j = s.index('\n# ====', i)
    G = lize_fns()
    SH, EL, WR = (arm.data.bones['armL'].head_local, arm.data.bones['foreL'].head_local, arm.data.bones['handL'].head_local)
    G.update({'SH': SH, 'EL': EL, 'WR': WR})
    exec(s[i:j], G)
    G['pose'].__globals__['G'] = G
    G['pose'](arm)


def shoot(path, eye, at, lens=50, sil=False, size=1000):
    sc = bpy.context.scene
    cam = bpy.data.objects.get('LOOK cam') or bpy.data.objects.new('LOOK cam', bpy.data.cameras.new('LOOK cam'))
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    cam.data.lens = lens; cam.location = eye
    cam.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    keep = (sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent)
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.filepath = path
    if sil:
        # (her shape alone: drawn with nothing behind her, then all that is she made black and the rest white)
        import numpy as np
        sc.render.film_transparent = True
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(path, check_existing=False)
        px = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
        on = px[:, 3] > 0.03
        px[:, :3] = np.where(on[:, None], 0.0, 1.0); px[:, 3] = 1.0
        im.pixels.foreach_set(px.ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    else:
        bpy.ops.render.render(write_still=True)
    sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent = keep


os.makedirs(DIR, exist_ok=True)
EYES = {'front': ((0.0, -7.5, 1.6), (0, 0, 1.25)), 'back': ((0.6, 7.5, 1.9), (0, 0.3, 1.3)), 'three': ((-5.0, -5.4, 2.0), (0, 0.2, 1.2)),
        'side': ((7.5, 0.3, 1.4), (0, 0.3, 1.2)), 'his': ((4.6, -6.2, 0.8), (-0.3, 0.3, 1.25)), 'below': ((0.5, 3.0, -0.5), (0, 0.3, 1.2))}
table = {}
for name in SHOW:
    if name in ('his', 'flap_crouch'):
        crouch()
    else:
        stand()
    q, sc = pose_wings('his' if name == 'his' else name)
    table[name] = {'scale': sc, 'turns': q}
    for v in (VIEWS or (['his', 'front', 'back', 'three'] if name == 'his' else ['front', 'back', 'three', 'side'])):
        eye, at = EYES[v]
        shoot(os.path.join(DIR, f'{name}-{v}.png'), eye, at, lens=35 if v == 'his' else 50)
        if SIL and v in ('his', 'front', 'back'):
            shoot(os.path.join(DIR, f'{name}-silhouette-{v}.png'), eye, at, lens=35 if v == 'his' else 50, sil=True)
json.dump(table, open(os.path.join(DIR, 'wing-poses.json'), 'w'), indent=1)
# (back to how the model stands: standing, her wings as made; unless KEEP, to look at the last pose)
if not globals().get('KEEP'):
    stand()
    for b in WB:
        arm.pose.bones[b.name].matrix_basis = Matrix()
cam = bpy.data.objects.get('LOOK cam')
if cam:
    bpy.data.objects.remove(cam, do_unlink=True)
print('posed and drawn:', SHOW, 'to', DIR)
