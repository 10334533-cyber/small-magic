# tools/wizard.py for Erebus's heavy body (MISSING_ASSETS.md, Erebus): the same moves on another figure, with no
# pictures on him since he is drawn black, and nine moves that are only his (--beast=<their folder>).
#   blender -b --factory-startup -P tools/brute.py -- <raw folder> <out folder> <figure.fbx> [--beast=<folder>]
# What follows is tools/wizard.py's own account of itself, which holds here too but for the names of the files made
# (brute.glb, brute.json).
# Turns the wizard and his recorded moves (mixamo/raw: one figure standing with his arms out, and one file a move)
# into the one file the game loads: mixamo/wizard.glb, with wizard.json saying what is in it.
#   blender -b --factory-startup -P tools/wizard.py -- <raw folder> <out folder> [--all]
# Only the moves the game plays (MOVES in src/wizard.js, the same names as KEEP below) go into the file: every player
# downloads it. --all puts in every move found in the raw folder, for looking through them (tools/wizard-strip.mjs).
# The figure and the moves may ship inside the game but never be passed on as files, so mixamo/ stays out of the
# repository (MISSING_ASSETS.md).
import bpy, sys, os, json
args = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = args[0], args[1]
ALL = '--all' in args
KEEP = ['standing idle'] + ['standing %s %s' % (g, w) for g in ('walk', 'run') for w in ('forward', 'back', 'left', 'right')] + [
    'standing sprint forward', 'standing jump running', 'standing 1h magic attack 01', 'standing 2h magic attack 01',
    'standing block idle', 'standing react small from front', 'standing react death backward']
FIGURE = args[2]; OWN = 'Ch39_nonPBR.fbx'
# (2026-12-08, blendi: "like im fighting a beast". The moves of a beast, from the library of recorded moves, under the
# names the game asks for; --beast=<the library's folder>. He is moved over the ground by the game, so where any of
# them carries his hips sideways or forward, that is taken out; how high his hips are is kept.)
LIB = next((a[8:] for a in args if a.startswith('--beast=')), None)
BEAST = {'beast crawl': 'Scary Zombie Pack/running crawl (in place).fbx', 'beast creep': 'Scary Zombie Pack/zombie crawl (in place).fbx',
         'beast run': 'Creature Pack/mutant run (in place).fbx', 'beast leap': 'Creature Pack/mutant jump attack.fbx',
         'beast swipe': 'Creature Pack/mutant swiping.fbx', 'beast punch': 'Creature Pack/mutant punch.fbx',
         'beast roar': 'Creature Pack/mutant roaring.fbx', 'beast scream': 'Scary Zombie Pack/zombie scream.fbx',
         'beast idle': 'Creature Pack/mutant breathing idle.fbx'}
MAXPX = 2048
def log(*a): print('WIZ', *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30

bpy.ops.import_scene.fbx(filepath=FIGURE, automatic_bone_orientation=False)
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
meshes = [o for o in scene.objects if o.type == 'MESH']
bpy.context.view_layer.update()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)      # (the figure's own file holds a still pose)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
top = max((rig.matrix_world @ b.head_local).z for b in rig.data.bones)
log('figure', [(o.name, len(o.data.polygons)) for o in meshes], 'tris', tris, 'bones', len(rig.data.bones), 'scale', tuple(round(s, 4) for s in rig.scale), 'crown', round(top, 3))
log('bones', [b.name for b in rig.data.bones][:8], '...')
log('materials', [(m.name, [n.image.name for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]) for m in bpy.data.materials if m.node_tree])
for im in bpy.data.images:
    if im.size[0] == 0: continue
    log('image', im.name, tuple(im.size), im.file_format, 'packed' if im.packed_file else im.filepath)
    if max(im.size) > MAXPX:
        k = MAXPX / max(im.size); im.scale(int(im.size[0] * k), int(im.size[1] * k)); log('  made', tuple(im.size))

for o in meshes:
    o.data.materials.clear()
for im in list(bpy.data.images): bpy.data.images.remove(im)
info = {'clips': {}, 'crown': round(top, 3), 'tris': tris}
tracks = []
for f in sorted(os.listdir(RAW), key=str.lower):
    if not f.lower().endswith('.fbx') or f == OWN: continue
    if not ALL and f[:-4].lower() not in KEEP: continue
    before, acts = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=os.path.join(RAW, f), automatic_bone_orientation=False)
    act = next(a for a in bpy.data.actions if a not in acts)
    for o in [o for o in bpy.data.objects if o not in before]: bpy.data.objects.remove(o, do_unlink=True)
    key = f[:-4].lower()
    act.name = key
    info['clips'][key] = {'frames': int(act.frame_range[1] - act.frame_range[0]), 'seconds': round((act.frame_range[1] - act.frame_range[0]) / 30, 3)}
    tracks.append((key, act))
def stay(act):
    from mathutils import Vector
    cs = [c for c in act.fcurves if c.data_path.endswith('Hips"].location')]
    cs.sort(key=lambda c: c.array_index)
    if len(cs) != 3 or len({len(c.keyframe_points) for c in cs}) != 1: log('  hips not held still:', act.name, [len(c.keyframe_points) for c in cs]); return
    hb = next(b for b in rig.data.bones if b.name.endswith('Hips'))
    M = rig.matrix_world.to_3x3() @ hb.matrix_local.to_3x3(); Mi = M.inverted()
    n = len(cs[0].keyframe_points); w0 = M @ Vector([c.keyframe_points[0].co[1] for c in cs]); far = 0
    for i in range(n):
        w = M @ Vector([c.keyframe_points[i].co[1] for c in cs]); far = max(far, ((w.x - w0.x) ** 2 + (w.y - w0.y) ** 2) ** 0.5)
        w.x = w0.x; w.y = w0.y; v = Mi @ w
        for k, c in enumerate(cs):
            kp = c.keyframe_points[i]; kp.co[1] = v[k]; kp.interpolation = 'LINEAR'; kp.handle_left[1] = v[k]; kp.handle_right[1] = v[k]
    for c in cs: c.update()
    log('  hips held still:', act.name, 'they went', round(far, 2), 'm')
if LIB:
    for key, rel in BEAST.items():
        before, acts = set(bpy.data.objects), set(bpy.data.actions)
        bpy.ops.import_scene.fbx(filepath=os.path.join(LIB, rel), automatic_bone_orientation=False)
        act = next(a for a in bpy.data.actions if a not in acts)
        for o in [o for o in bpy.data.objects if o not in before]: bpy.data.objects.remove(o, do_unlink=True)
        act.name = key; stay(act)
        info['clips'][key] = {'frames': int(act.frame_range[1] - act.frame_range[0]), 'seconds': round((act.frame_range[1] - act.frame_range[0]) / 30, 3)}
        tracks.append((key, act))
log('clips', len(tracks))
missing = [k for k in KEEP if k not in info['clips']]
if missing: log('MISSING moves the game plays:', missing)

rig.animation_data_create()
rig.animation_data.action = None
for key, act in tracks:
    t = rig.animation_data.nla_tracks.new(); t.name = key
    st = t.strips.new(key, int(act.frame_range[0]), act)
    if hasattr(st, 'action_slot') and act.slots: st.action_slot = act.slots[0]
    t.mute = True

os.makedirs(OUT, exist_ok=True)
for o in scene.objects: o.select_set(o.type in ('MESH', 'ARMATURE'))
path = os.path.join(OUT, 'brute.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True,
                          export_skins=True, export_all_influences=False, export_image_format='WEBP', export_image_quality=88,
                          export_cameras=False, export_lights=False)
json.dump(info, open(os.path.join(OUT, 'brute.json'), 'w'), indent=1)
log('wrote', path, round(os.path.getsize(path) / 1048576, 1), 'MB')
