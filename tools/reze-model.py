# Reze, modelled anew in Blender: a smooth anime figure, built in code from nothing of the game's.
#
# Her body is a skin of radii laid over a skeleton of points (the Skin modifier), mirrored, subdivided and shaped by
# hand (her breast, her waist, her hips, her calves); her head an egg drawn in at the jaw to a small chin, her face
# painted; her hair locks of curve, flat and tapering; her clothes shells over her, each its own stuff; everything
# lit in two soft tones and drawn round with a dark line, as she is drawn.
#   exec in Blender with SECTION set to how far to build ('body', 'hair', 'clothes', 'devil', 'all').
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

SECTION = globals().get('SECTION', 'all')
ORDER = ['body', 'hair', 'clothes', 'devil', 'all']
upto = lambda s: ORDER.index(SECTION) >= ORDER.index(s)

# ---------------------------------------------------------------- start clean (only what is ours)
for o in list(bpy.data.objects):
    if o.name.startswith(('Reze', 'RZ ', 'SM_Reze', 'ARM_Reze', 'LGT_Reze')) or o.name == 'Cube':
        bpy.data.objects.remove(o, do_unlink=True)
for coll in [bpy.data.meshes, bpy.data.curves, bpy.data.armatures, bpy.data.materials, bpy.data.images]:
    for b in list(coll):
        if b.users == 0:
            coll.remove(b)
COL = bpy.data.collections.get('COL_Reze') or bpy.data.collections.get('Reze') or bpy.data.collections.new('COL_Reze')
COL.name = 'COL_Reze'
if COL.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(COL)


def link(ob):
    COL.objects.link(ob)
    return ob


def apply_all(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return ob


def retopo(ob, faces):
    """Laid out again in clean quads over the same shape (QuadriFlow): few poles, even flow, so many faces."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=faces, use_mesh_symmetry=True, use_preserve_sharp=False, use_preserve_boundary=False, smooth_normals=False, seed=0)
    ob.select_set(False)
    return ob


def smooth_shade(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


# ================================================================== materials: two soft tones, the game's way
def toon(name, lit, shade, spec=0.0, rim=0.12, image=None, uv=None, mask_attr=None, ring=None, ribs=0.0, soft=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); out.location = (1300, 0)
    diff = N('ShaderNodeBsdfDiffuse'); diff.location = (-700, 0)
    s2r = N('ShaderNodeShaderToRGB'); s2r.location = (-500, 0); L(diff.outputs[0], s2r.inputs[0])
    ramp = N('ShaderNodeValToRGB'); ramp.location = (-300, 0)
    ramp.color_ramp.interpolation = 'EASE'
    a, b = ramp.color_ramp.elements
    a.position, b.position = (0.05, 0.3) if soft else (0.16, 0.48)
    a.color, b.color = (*shade, 1), (*lit, 1)
    L(s2r.outputs['Color'], ramp.inputs['Fac'])
    col = ramp.outputs['Color']
    if image is not None:
        # (a picture over it, where its alpha says, on the front only: her face)
        uvn = N('ShaderNodeUVMap'); uvn.uv_map = uv; uvn.location = (-700, 400)
        tex = N('ShaderNodeTexImage'); tex.image = image; tex.extension = 'CLIP'; tex.location = (-500, 400); tex.interpolation = 'Cubic'
        L(uvn.outputs['UV'], tex.inputs['Vector'])
        fac = tex.outputs['Alpha']
        if mask_attr:
            at = N('ShaderNodeAttribute'); at.attribute_name = mask_attr; at.location = (-500, 650)
            mm = N('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.location = (-250, 500)
            L(fac, mm.inputs[0]); L(at.outputs['Fac'], mm.inputs[1]); fac = mm.outputs[0]
        # (the painting is lit too, but only half as much shaded)
        sh = N('ShaderNodeMix'); sh.data_type = 'RGBA'; sh.blend_type = 'MULTIPLY'; sh.location = (-50, 350)
        sh.inputs['Factor'].default_value = 0.5
        L(tex.outputs['Color'], sh.inputs['A']); L(ramp.outputs['Color'], sh.inputs['B'])
        norm = N('ShaderNodeMix'); norm.data_type = 'RGBA'; norm.blend_type = 'DIVIDE'; norm.location = (100, 350)
        norm.inputs['Factor'].default_value = 1; L(sh.outputs['Result'], norm.inputs['A']); norm.inputs['B'].default_value = (*lit, 1)
        mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.location = (300, 200)
        L(fac, mix.inputs['Factor']); L(col, mix.inputs['A']); L(norm.outputs['Result'], mix.inputs['B'])
        col = mix.outputs['Result']
    if ribs > 0:
        tcr = N('ShaderNodeTexCoord'); wv = N('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'; wv.inputs['Scale'].default_value = 140; wv.inputs['Distortion'].default_value = 2
        L(tcr.outputs['Object'], wv.inputs['Vector'])
        rb = N('ShaderNodeMix'); rb.data_type = 'RGBA'; rb.blend_type = 'MULTIPLY'; rb.inputs['Factor'].default_value = ribs
        L(col, rb.inputs['A']); L(wv.outputs['Color'], rb.inputs['B']); col = rb.outputs['Result']
    lw = N('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.3; lw.location = (0, -300)
    rimm = N('ShaderNodeMath'); rimm.operation = 'MULTIPLY'; rimm.inputs[1].default_value = rim; rimm.location = (200, -300)
    L(lw.outputs['Facing'], rimm.inputs[0])
    add = N('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'; add.location = (500, 0)
    L(rimm.outputs[0], add.inputs['Factor']); L(col, add.inputs['A']); add.inputs['B'].default_value = (0.8, 0.8, 0.95, 1)
    col = add.outputs['Result']
    if spec > 0:
        gl = N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.3; gl.location = (0, -550)
        g2 = N('ShaderNodeShaderToRGB'); g2.location = (200, -550); L(gl.outputs[0], g2.inputs[0])
        st = N('ShaderNodeValToRGB'); st.color_ramp.interpolation = 'CONSTANT'; st.color_ramp.elements[1].position = 0.5; st.location = (380, -550)
        L(g2.outputs['Color'], st.inputs['Fac'])
        sm = N('ShaderNodeMath'); sm.operation = 'MULTIPLY'; sm.inputs[1].default_value = spec; sm.location = (650, -550)
        L(st.outputs['Color'], sm.inputs[0])
        hi = N('ShaderNodeMix'); hi.data_type = 'RGBA'; hi.blend_type = 'ADD'; hi.location = (800, 0)
        L(sm.outputs[0], hi.inputs['Factor']); L(col, hi.inputs['A']); hi.inputs['B'].default_value = (1, 1, 1, 1)
        col = hi.outputs['Result']
    if ring is not None:
        # (a ring of light round the head at height `ring`, wavering, where it does not face the eye squarely)
        tc = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sep.inputs[0])
        ang = N('ShaderNodeMath'); ang.operation = 'ARCTAN2'; L(sep.outputs['X'], ang.inputs[0]); L(sep.outputs['Y'], ang.inputs[1])
        a14 = N('ShaderNodeMath'); a14.operation = 'MULTIPLY'; a14.inputs[1].default_value = 30; L(ang.outputs[0], a14.inputs[0])
        sn = N('ShaderNodeMath'); sn.operation = 'SINE'; L(a14.outputs[0], sn.inputs[0])
        wob = N('ShaderNodeMath'); wob.operation = 'MULTIPLY_ADD'; wob.inputs[1].default_value = 0.0018; wob.inputs[2].default_value = ring; L(sn.outputs[0], wob.inputs[0])
        dz = N('ShaderNodeMath'); dz.operation = 'SUBTRACT'; L(sep.outputs['Z'], dz.inputs[0]); L(wob.outputs[0], dz.inputs[1])
        ab = N('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L(dz.outputs[0], ab.inputs[0])
        band = N('ShaderNodeMapRange'); band.inputs['From Min'].default_value = 0.003; band.inputs['From Max'].default_value = 0.008; band.inputs['To Min'].default_value = 0.16; band.inputs['To Max'].default_value = 0.0; band.clamp = True
        L(ab.outputs[0], band.inputs['Value'])
        rg = N('ShaderNodeMix'); rg.data_type = 'RGBA'; rg.blend_type = 'ADD'; L(band.outputs['Result'], rg.inputs['Factor']); L(col, rg.inputs['A']); rg.inputs['B'].default_value = (0.55, 0.5, 0.95, 1)
        col = rg.outputs['Result']
    em = N('ShaderNodeEmission'); em.location = (1050, 0); L(col, em.inputs['Color'])
    L(em.outputs[0], out.inputs['Surface'])
    return m


def outline_mat():
    m = bpy.data.materials.get('RZ outline') or bpy.data.materials.new('RZ outline')
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.05, 0.035, 0.05, 1)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    m.use_backface_culling = True
    return m


def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


C = {k: srgb(v) for k, v in {
    'skin': '#fae6dc', 'skinS': '#e0a9ac', 'white': '#f6f6f8', 'whiteS': '#b9b7cf', 'shorts': '#2b2c35', 'shortsS': '#15151b',
    'stock': '#2a2b32', 'stockS': '#121217', 'hair': '#3b3878', 'hairS': '#1f1c45', 'shoe': '#5a3426', 'shoeS': '#2e1812',
    'black': '#18181c', 'blackS': '#0a0a0c', 'navy': '#262d45', 'navyS': '#12162a', 'iron': '#262c3f', 'ironS': '#11141f',
    'charge': '#5d6774', 'chargeS': '#2e333b', 'metal': '#d8dbe2', 'metalS': '#8a8d98'}.items()}

OUT = outline_mat()


def outline(ob, thick=0.0025):
    ob.data.materials.append(OUT)
    sol = ob.modifiers.new('Outline', 'SOLIDIFY')
    sol.thickness = -thick; sol.use_flip_normals = True; sol.use_rim = False
    sol.material_offset = len(ob.data.materials) - 1
    sol.offset = 1


# ================================================================== the body: volumes melted into one another
# (each a ball or a capsule of a metaball; a ball of radius R has its surface at 0.574 R, so each is given as the
# size it is to be. x: her left, y: behind her, z: up; she faces -y. Made for her left and read across.)
K_MB = 1 / 0.574
SH, EL, WR = Vector((0.152, 0.012, 1.328)), Vector((0.29, 0.02, 1.135)), Vector((0.412, 0.004, 0.952))
HIP, KNEE, ANK = Vector((0.082, 0.0, 0.87)), Vector((0.096, -0.006, 0.48)), Vector((0.1, 0.014, 0.086))


def gauss(d2, s):
    return np.exp(-d2 / (2 * s * s))


def make_body(name, res=0.0034):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    ob = link(bpy.data.objects.new(name + ' mb', mb))

    def put(kind, c, r, size=None, rot=None, stiff=2.0, neg=False):
        for k in ((1, -1) if abs(c[0]) > 1e-6 else (1,)):
            e = mb.elements.new(type=kind)
            e.co = (c[0] * k, c[1], c[2]); e.radius = r * K_MB; e.stiffness = stiff; e.use_negative = neg
            if size: e.size_x, e.size_y, e.size_z = size
            if rot is not None:
                q = rot.copy()
                if k < 0:
                    # (read across: the turn mirrored in x)
                    q = Quaternion((q.w, q.x, -q.y, -q.z))
                e.rotation = q

    def ball(c, r, **o):
        put('BALL', c, r, **o)

    def ell(c, axes, **o):
        r = max(axes)
        put('ELLIPSOID', c, r, size=tuple(a / r for a in axes), **o)

    def cap(a, b, r, **o):
        a, b = Vector(a), Vector(b)
        d = b - a
        q = Vector((1, 0, 0)).rotation_difference(d.normalized())
        put('CAPSULE', (a + b) / 2, r, size=(d.length / 2, 1, 1), rot=q, **o)
    # --- the trunk: pelvis and hips, the bottom; the belly, the waist drawn in; the rib cage; the breast; the shoulders ---
    ell((0, 0.006, 0.93), (0.1, 0.076, 0.084))
    ell((0.07, 0.006, 0.905), (0.052, 0.064, 0.072))
    ell((0.048, 0.04, 0.887), (0.055, 0.05, 0.066))
    ell((0, -0.006, 1.015), (0.08, 0.058, 0.07))
    ell((0, 0.006, 1.085), (0.075, 0.054, 0.06), stiff=1.6)
    ell((0, 0.006, 1.205), (0.094, 0.068, 0.11))
    ell((0.052, -0.04, 1.222), (0.05, 0.042, 0.046), stiff=2.6)
    ell((0, 0.0, 1.3), (0.088, 0.056, 0.045))
    ell((0.062, 0.046, 1.275), (0.048, 0.026, 0.058))
    cap((0.035, 0.014, 1.352), (0.135, 0.014, 1.335), 0.026)
    ell(SH + Vector((0.0, 0, -0.008)), (0.03, 0.032, 0.036))
    # (the neck: long and thin)
    cap((0, 0.012, 1.33), (0, 0.008, 1.475), 0.025, stiff=2.2)
    # (a limb tapering along its length as `prof` says: (t, radius) pairs, in many short pieces so it has no joins)
    def limb(a, b, prof, n=10):
        rad = lambda t: float(np.interp(t, [p_[0] for p_ in prof], [p_[1] for p_ in prof]))
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            cap(a.lerp(b, t0), a.lerp(b, t1), rad((t0 + t1) / 2))
    # --- the arm: the upper arm, the elbow small, the forearm full near the elbow, the wrist thin ---
    limb(SH, EL, [(0, 0.031), (0.3, 0.029), (1, 0.022)])
    limb(EL, WR, [(0, 0.022), (0.22, 0.0235), (1, 0.0158)])
    # --- the hand: the palm in three, four fingers in three joints, a little curled, and the thumb ---
    u = Vector((0.6, -0.04, -0.8)).normalized(); w = Vector((0, -1, 0)); w = (w - u * u.dot(w)).normalized(); n = u.cross(w).normalized()
    if n.x > 0:
        n = -n
    Lp = lambda a, b, c: WR + u * a + w * b + n * c
    for off in (-0.014, 0.0, 0.014):
        cap(Lp(0.004, off * 0.6, 0), Lp(0.07, off * 1.1, 0), 0.0105)
    cap(Lp(0.012, 0.016, 0.004), Lp(0.04, 0.022, 0.006), 0.012)
    knuck = [0.021, 0.007, -0.007, -0.02]
    for i, (s_, fan) in enumerate([(1.0, 0.1), (1.08, 0.03), (1.0, -0.04), (0.8, -0.11)]):
        p = Lp(0.072, knuck[i], 0); d = u.copy()
        d.rotate(Quaternion(n, fan))
        for j, (ln, bend, r) in enumerate([(0.036, 10, 0.0075), (0.022, 22, 0.0068), (0.017, 16, 0.006)]):
            d.rotate(Quaternion(d.cross(n).normalized(), math.radians(bend)))
            q = p + d * ln * s_
            cap(p, q, r); p = q
    p = Lp(0.016, 0.022, 0.005); d = (u * 0.5 + w * 0.75 + n * 0.4).normalized()
    for ln, r in ((0.03, 0.0088), (0.024, 0.0078), (0.019, 0.0068)):
        q = p + d * ln; cap(p, q, r); p = q; d = (d + u * 0.25 + n * 0.15).normalized()
    # --- the leg: the thigh full above, the inner thigh, the knee, the calf, the slim ankle, the foot ---
    limb(HIP, KNEE, [(0, 0.058), (0.3, 0.054), (0.75, 0.044), (1, 0.039)], 14)
    ell((0.058, 0.0, 0.8), (0.03, 0.042, 0.065), stiff=1.5)
    limb(KNEE, ANK, [(0, 0.039), (0.12, 0.038), (0.3, 0.04), (0.6, 0.03), (0.92, 0.022), (1, 0.023)], 14)
    cap((0.1, 0.028, 0.04), (0.1, -0.085, 0.026), 0.026)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    body = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    # (made a little smoother, the cells of it gone)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    # (smoothed, keeping its volume: what is left of the pieces it was made of goes)
    ls = body.modifiers.new('Smooth', 'LAPLACIANSMOOTH'); ls.lambda_factor = 0.6; ls.iterations = 6; ls.use_volume_preserve = True; ls.use_normalized = True
    apply_all(body)
    # (laid out again in even squares, lighter, so that its light falls smooth)
    rm = body.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0052; rm.adaptivity = 0.0
    cs = body.modifiers.new('Settle', 'CORRECTIVE_SMOOTH'); cs.iterations = 6; cs.smooth_type = 'LENGTH_WEIGHTED'; cs.use_only_smooth = True
    apply_all(body)
    retopo(body, 14000)
    smooth_shade(body)
    return body


# ================================================================== the head: a face drawn as hers is, round above, coming to a small chin
HEAD_C = Vector((0, 0.008, 1.548))
HR = (0.08, 0.088, 0.096)


def make_head(name, res=0.0016):
    """Her head in melted volumes: a round skull, fuller behind; the face before it, flat; the cheeks; the jaw in two
    straight lines down to a small chin; a small nose; her ears; laid out again finer and smoothed."""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    ob = link(bpy.data.objects.new(name + ' mb', mb))
    H = HEAD_C

    def el(c, axes, neg=False, stiff=2.0):
        e = mb.elements.new(type='ELLIPSOID'); r = max(axes)
        e.co = H + Vector(c); e.radius = r * K_MB; e.size_x, e.size_y, e.size_z = (x / r for x in axes); e.use_negative = neg; e.stiffness = stiff

    def cap(a_, b_, r, stiff=2.0):
        a_, b_ = H + Vector(a_), H + Vector(b_); d = b_ - a_
        e = mb.elements.new(type='CAPSULE'); e.co = (a_ + b_) / 2; e.radius = r * K_MB; e.size_x = d.length / 2; e.stiffness = stiff
        e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
    # (a compact skull; the face an oval, soft, drawn in to a small round chin with no corner at the jaw)
    el((0, 0.004, 0.016), (0.076, 0.079, 0.08))
    el((0, 0.022, 0.0), (0.064, 0.056, 0.066))
    el((0, -0.022, -0.026), (0.064, 0.056, 0.058), stiff=1.8)
    el((0, -0.034, -0.058), (0.046, 0.044, 0.036), stiff=1.8)
    for k in (1, -1):
        el((0.038 * k, -0.046, -0.04), (0.022, 0.016, 0.02), stiff=1.4)
    el((0, -0.048, -0.082), (0.017, 0.016, 0.012), stiff=1.8)
    el((0, -0.078, -0.03), (0.0055, 0.01, 0.011), stiff=2.8)
    cap((0, 0.01, -0.07), (0, 0.006, -0.13), 0.021)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    out = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    rm = out.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0017
    cs = out.modifiers.new('Settle', 'CORRECTIVE_SMOOTH'); cs.iterations = 8; cs.use_only_smooth = True
    apply_all(out)
    retopo(out, 9000)
    # (her ears: made apart and set on, between the height of her brow and of her nose: a rim, a hollow in it, a lobe)
    bm = bmesh.new(); bm.from_mesh(out.data)
    for k in (1, -1):
        ret = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
        vs = ret['verts']
        for v in vs:
            x, y, z = v.co
            # (flat, long, the top wider than the lobe; a hollow on its outer face; turned back a little)
            w = 0.0145 * (1 - 0.25 * max(0.0, -z))
            px, py, pz = x * 0.0055, y * w, z * 0.023
            if x > 0.2:
                px -= 0.0042 * math.exp(-((y * 1.3) ** 2 + (z - 0.1) ** 2) / 0.18)
            py, pz = py * math.cos(0.25) - pz * math.sin(0.25), py * math.sin(0.25) + pz * math.cos(0.25)
            v.co = Vector((HEAD_C.x + k * (0.0755 + px), HEAD_C.y + 0.012 + py, HEAD_C.z - 0.02 + pz))
        if k < 0:
            bmesh.ops.reverse_faces(bm, faces=list({f for v in vs for f in v.link_faces}))
    bm.to_mesh(out.data); bm.free()
    smooth_shade(out)
    return out


# ================================================================== her face, painted (projected from before her)
FX, FZ0, FS, NPX = 0.085, 1.44, 0.17, 2048


def sm(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def face_image(name='RZ face'):
    img = bpy.data.images.get(name) or bpy.data.images.new(name, NPX, NPX, alpha=True)
    if img.size[0] != NPX:
        img.scale(NPX, NPX)
    u = (np.arange(NPX) + 0.5) / NPX
    X, Z = np.meshgrid(-FX + u * FS, FZ0 + u * FS)
    c = np.zeros(X.shape + (3,)); a = np.zeros(X.shape)

    def over(col, f):
        nonlocal c, a
        f = np.clip(f, 0, 1)
        col = np.asarray(col, dtype=np.float64)
        c = c * (1 - f[..., None]) + (col if col.ndim > 1 else col[None, None, :]) * f[..., None]
        a = np.maximum(a, f)

    line = lambda d, w: 1 - sm(w * 0.45, w, np.abs(d))
    ex, ez = (np.abs(X) - 0.031) / 1.1, (Z - 1.532) / 1.1
    # (the eye drawn smaller than its frame: everything in it scaled about its middle)
    ex0, ez0 = ex, ez
    ex, ez = (ex - 0.0025) / 0.8 + 0.0025, (ez + 0.001) / 0.8 - 0.001
    # --- the eye, as the user drew it: the upper line a low roof, rising from the inner corner to a peak three
    # quarters of the way out and falling short and steep to the outer end; below, a separate straight line; the
    # corners left open; a round iris a little toward the outside, its top under the lid ---
    E0, E1 = -0.0195, 0.0245
    W = E1 - E0
    tt = np.clip((ex - E0) / W, 0, 1)
    PK, ZI, ZP, ZO = 0.76, 0.0034, 0.0111, 0.0022
    rise = np.clip(tt / PK, 0, 1); fall = np.clip((tt - PK) / (1 - PK), 0, 1)
    up = np.where(tt < PK, ZI + (ZP - ZI) * (rise + 0.12 * np.sin(np.pi * rise)), ZP + (ZO - ZP) * (fall ** 0.9))
    lo = -0.0108 - 0.0008 * tt
    # (the ends slanting, as drawn: the lower line starting further in than the upper, softly, the corners open)
    fz = np.clip((ZI - ez) / (ZI - lo), 0, 1); gz = np.clip((ZO - ez) / (ZO - lo), 0, 1)
    span = sm(0.0, 0.0028, ex - (E0 + 0.11 * W * fz)) * sm(0.0, 0.0022, (E1 - 0.08 * W * gz) - ex)
    inside = sm(-0.0004, 0.0004, up - ez) * sm(-0.0004, 0.0004, ez - lo) * span
    over((0.97, 0.96, 0.99), inside)
    over((0.76, 0.72, 0.86), inside * sm(-0.0035, 0.0, ez - up + 0.0035))
    # --- the iris: round, a little toward the outer side, its top cut by the lid; darker under it, light at the
    # bottom; the pupil; two lights ---
    ix, iz = (ex - (E0 + 0.56 * W)) / 0.0088, (ez + 0.0004) / 0.0096
    ir = np.hypot(ix, iz)
    iris = (1 - sm(0.92, 1.0, ir)) * inside
    g = sm(0.6, -0.9, iz)[..., None]
    grad = np.array([0.07, 0.3, 0.19]) * (1 - g) + np.array([0.5, 0.9, 0.62]) * g
    over(grad, iris)
    over((0.04, 0.18, 0.11), iris * np.clip(sm(0.72, 0.98, ir) * 0.8 + sm(-0.004, 0.0, ez - up + 0.004) * 0.8, 0, 1))
    over((0.02, 0.06, 0.04), (1 - sm(0.28, 0.4, np.hypot(ix * 1.15, iz))) * inside)
    over((0.62, 0.95, 0.72), iris * (1 - sm(0.12, 0.3, np.hypot(ix * 0.7, iz + 0.62))) * 0.6)
    over((1, 1, 1), (1 - sm(0.12, 0.2, np.hypot(ix - 0.32, iz - 0.22))) * inside)
    over((1, 1, 1), 0.75 * (1 - sm(0.06, 0.1, np.hypot(ix + 0.35, iz + 0.45))) * inside)
    # --- the upper line: heavy, thickest at the peak, thinning to both ends ---
    w_up = 0.0012 + 0.0017 * (1 - np.abs(tt - PK) / np.where(tt < PK, PK, 1 - PK))
    lid = line(ez - up - w_up * 0.3, w_up) * sm(E0 - 0.001, E0 + 0.0005, ex) * sm(E1 + 0.001, E1 - 0.0005, ex)
    over((0.11, 0.06, 0.1), lid)
    # (the lower line: thin and straight, not reaching either corner; a faint fold over the upper lid)
    over((0.36, 0.2, 0.26), 0.75 * line(ez - lo, 0.0009) * sm(E0 + 0.002, E0 + 0.005, ex) * sm(E1 - 0.001, E1 - 0.004, ex))
    # (the fold over the eye, as drawn: a soft line above the roof from the inner end most of the way out, a short
    # stroke falling from its inner end)
    tc = np.clip(tt / 0.75, 0, 1)
    crease = ZP + 0.0038 - 0.0022 * (1 - tc) ** 2 + 0.0008 * np.sin(np.pi * tc)
    over((0.4, 0.24, 0.3), 0.8 * line(ez - crease, 0.0008) * sm(E0 - 0.001, E0 + 0.001, ex) * sm(0.8, 0.72, tt))
    ax, az = E0 + 0.06 * W, ZP + 0.0016 - 0.0006
    dx, dz = -0.0018, -0.0034
    hs = np.clip(((ex - ax) * dx + (ez - az) * dz) / (dx * dx + dz * dz), 0, 1)
    over((0.4, 0.24, 0.3), 0.75 * line(np.hypot(ex - ax - hs * dx, ez - az - hs * dz), 0.0008 * (1 - 0.5 * hs)))
    ex, ez = ex0, ez0
    # --- the brows: thick and straight, high above the eye, a little lower at the outer end ---
    bt = np.clip((ex + 0.014) / 0.034, 0, 1)
    bz = 0.034 - 0.0015 * bt
    over((0.2, 0.13, 0.26), 0.92 * line(ez - bz, 0.0017 * (1 - 0.25 * bt)) * sm(-0.0155, -0.0135, ex) * sm(0.0205, 0.0185, ex))
    # --- the blush: soft, and hatched across in short strokes ---
    cx, cz = np.abs(X) - 0.043, Z - 1.513
    over((0.96, 0.62, 0.64), 0.4 * (1 - sm(0.0, 0.016, np.hypot(cx, cz * 1.6))))
    hatch = line(((X * np.sign(X) - 0.6 * (Z - 1.513)) % 0.0042) - 0.0021, 0.0007) * (1 - sm(0.006, 0.011, np.hypot(cx, cz * 1.8)))
    over((0.88, 0.42, 0.46), 0.7 * hatch)
    # --- the nose: a small shade under its tip; the mouth: small, a faint smile, the lip below a touch darker ---
    over((0.86, 0.6, 0.6), 0.5 * (1 - sm(0.0008, 0.0022, np.hypot(X + 0.001, (Z - 1.5155) * 1.6))))
    mz = Z - 1.4975 - 3.5 * X * X + 0.0012 * sm(0.004, 0.009, np.abs(X))
    over((0.5, 0.26, 0.3), line(mz, 0.0011) * (np.abs(X) < 0.0095))
    over((0.9, 0.62, 0.62), 0.3 * (1 - sm(0.0, 0.003, np.hypot(X, (Z - 1.4935) * 2.5))))
    img.pixels.foreach_set(np.concatenate([c, a[..., None]], -1).astype(np.float32).ravel())
    img.pack()
    return img


def face_uv(ob):
    me = ob.data
    uv = me.uv_layers.new(name='Face')
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    lv = np.empty(len(me.loops), dtype=np.int64); me.loops.foreach_get('vertex_index', lv)
    uvs = np.stack([(co[lv, 0] + FX) / FS, (co[lv, 2] - FZ0) / FS], 1)
    uv.data.foreach_set('uv', uvs.astype(np.float32).ravel())
    at = me.attributes.new('Front', 'FLOAT', 'POINT')
    at.data.foreach_set('value', (sm(-0.03, -0.06, co[:, 1] - HEAD_C.y) * sm(0.08, 0.07, np.abs(co[:, 0]))).astype(np.float32))


# ================================================================== her hair: many fine locks, laid over her skull
# Each lock is a flat ribbon, lying on the skull and then hanging, pointed at its end: from her crown round her head
# down to her jaw and her neck; in front, a long fringe falling across her eyes, one lock between them; either side
# of her face a long lock down to her neck; at the back, gathered up into a small low knot.
def ell_out(p):
    """How far out of her skull (in skull radii) a point is, and the way out of it there."""
    q = (p - HEAD_C)
    s_ = Vector((q.x / HR[0], q.y / HR[1], q.z / HR[2]))
    n = Vector((q.x / HR[0] ** 2, q.y / HR[1] ** 2, q.z / HR[2] ** 2))
    return s_.length, (n.normalized() if n.length > 1e-9 else Vector((0, 0, 1)))


def on_skull(d, lift):
    d = d.normalized()
    return HEAD_C + Vector((d.x * HR[0], d.y * HR[1], d.z * HR[2])) * lift


def lock_path(root_dir, tip, lift=1.07, n=16, curl=0.0, sag=0.0):
    root_dir = root_dir.normalized()
    tq = tip - HEAD_C
    tip_dir = Vector((tq.x / HR[0], tq.y / HR[1], tq.z / HR[2])).normalized()
    pts = []
    for i in range(n):
        t = i / (n - 1)
        # (over the skull, the way round to where it ends; then straight to its end)
        d = root_dir.slerp(tip_dir, min(1.0, t * 1.15)) if root_dir.dot(tip_dir) > -0.99 else root_dir
        arc = on_skull(d, lift + 0.01 * t)
        straight = on_skull(root_dir, lift).lerp(tip, t)
        p = arc.lerp(straight, sm(0.45, 1.0, t) ** 1.2)
        p.z -= sag * math.sin(math.pi * t) * 0.5
        # (never inside her head)
        s_, nrm = ell_out(p)
        if s_ < lift * (0.98 + 0.03 * t):
            p = HEAD_C + (p - HEAD_C) * (lift * (0.98 + 0.03 * t) / s_)
        pts.append(p)
    # (its end turned in toward her a little)
    if curl:
        for i in range(n):
            t = i / (n - 1)
            if t > 0.75:
                k = (t - 0.75) / 0.25
                axis = Vector((HEAD_C.x, HEAD_C.y, pts[i].z))
                pts[i] = pts[i].lerp(axis, curl * k * k * 0.12)
    return pts


# ================================================================== her hair: a smooth volume, and big locks over it
# The hair as it is drawn on her: smooth over the top of her head and pulled back to a small low knot; and over that
# a few big locks, thick and tapering to a point: a fringe swept from her parting across her brow and over her right
# eye; two or three broad locks either side, before her ears, their points turned in toward her chin.
def hair_base(name):
    mb = bpy.data.metaballs.new(name); mb.resolution = 0.0028; mb.render_resolution = 0.0028; mb.threshold = 0.6
    ob = link(bpy.data.objects.new(name + ' mb', mb))

    def el(c, axes, neg=False, stiff=2.0, rot=None):
        e = mb.elements.new(type='ELLIPSOID'); r = max(axes)
        e.co = c; e.radius = r * K_MB; e.size_x, e.size_y, e.size_z = (a / r for a in axes); e.use_negative = neg; e.stiffness = stiff
        if rot is not None:
            e.rotation = rot

    def ball(c, r, neg=False):
        e = mb.elements.new(type='BALL'); e.co = c; e.radius = r * K_MB; e.use_negative = neg
    H = HEAD_C
    el(H + Vector((0, 0.0, 0.012)), (HR[0] * 1.03, HR[1] * 0.97, HR[2] * 1.02), stiff=2.6)
    el(H + Vector((0, 0.018, -0.028)), (0.062, 0.05, 0.054), stiff=2.6)
    BUN = H + Vector((0, 0.088, -0.05))
    el(H + Vector((0, 0.075, -0.045)), (0.028, 0.024, 0.024), stiff=2.6)
    # (her face, cut out of it: deep, so the cut is inside her head; her ears, and the nape of her neck under the knot)
    el(H + Vector((0, -0.085, -0.03)), (0.074, 0.075, 0.075), neg=True, stiff=3.0)
    el(H + Vector((0, -0.11, 0.025)), (0.06, 0.05, 0.03), neg=True, stiff=3.0)
    for k in (1, -1):
        el(H + Vector((0.09 * k, 0.012, -0.024)), (0.012, 0.014, 0.02), neg=True, stiff=3.0)
    el(H + Vector((0, 0.04, -0.125)), (0.055, 0.05, 0.04), neg=True, stiff=3.0)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    out = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    ls = out.modifiers.new('Smooth', 'LAPLACIANSMOOTH'); ls.lambda_factor = 0.5; ls.iterations = 4; ls.use_volume_preserve = True
    # (laid out evenly, and lighter: it does not bend, being carried whole by her head)
    rm = out.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0042
    dec = out.modifiers.new('Lighter', 'DECIMATE'); dec.ratio = 0.6
    apply_all(out)
    smooth_shade(out)
    return out, BUN


def clump(verts, faces, pts, W, Hh, out_hint=None, ring=10, start=0.0):
    """A lock: thick in the middle, thin at its edges (a lens across), swelling quickly from its root and tapering to a
    point; lying across the way out of her head."""
    n = len(pts); base = len(verts)
    for i, p in enumerate(pts):
        t = i / (n - 1)
        tan = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        _, out = ell_out(p)
        if out_hint is not None:
            out = (out + out_hint * (0.3 + 0.7 * t)).normalized()
        side = tan.cross(out).normalized(); out = side.cross(tan).normalized()
        grow = min(1.0, (t + start) * 5) ** 0.6
        w = W * grow * (1 - t) ** 0.85 + 0.0005
        h = Hh * grow * (1 - t) ** 0.6 + 0.0004
        for j in range(ring):
            a = 2 * math.pi * j / ring
            c, s = math.cos(a), math.sin(a)
            verts.append(tuple(p + side * (c * w / 2) + out * (s * h / 2 * (1.0 if s > 0 else 0.45) * (1 - 0.35 * abs(c)))))
    for i in range(n - 1):
        for j in range(ring):
            a = base + i * ring + j; b = base + i * ring + (j + 1) % ring
            faces.append((a, b, b + ring, a + ring))
    for cap_i, ring_start in ((0, base), (1, base + (n - 1) * ring)):
        c = Vector((0, 0, 0))
        for j in range(ring):
            c += Vector(verts[ring_start + j])
        verts.append(tuple(c / ring)); ci = len(verts) - 1
        for j in range(ring):
            a, b = ring_start + j, ring_start + (j + 1) % ring
            faces.append((b, a, ci) if cap_i == 0 else (a, b, ci))


def bezier(p0, p1, p2, p3, n=20):
    return [p0 * (1 - t) ** 3 + p1 * 3 * (1 - t) ** 2 * t + p2 * 3 * (1 - t) * t * t + p3 * t ** 3 for t in np.linspace(0, 1, n)]


def make_hair(prefix):
    H = HEAD_C
    base, BUN = hair_base(prefix + ' base')
    V_, F_ = [], []
    P = lambda x, y, z: H + Vector((x, y, z))
    rng = np.random.default_rng(11)
    J = lambda v, a: v + Vector((rng.uniform(-a, a), rng.uniform(-a, a) * 0.5, rng.uniform(-a, a)))
    # (the fringe: from her parting, a little to her left, swept over her brow; the biggest over her right eye; some
    # broad, some thin, none the same length; fine strands loose between them)
    for (r0, c1, c2, tip, W, Hh) in [
        (P(0.022, -0.05, 0.096), P(0.0, -0.105, 0.075), P(-0.045, -0.108, 0.02), P(-0.052, -0.088, -0.045), 0.062, 0.015),
        (P(0.03, -0.055, 0.092), P(0.02, -0.108, 0.07), P(-0.006, -0.106, 0.02), P(-0.014, -0.095, -0.028), 0.034, 0.011),
        (P(0.045, -0.045, 0.09), P(0.052, -0.1, 0.068), P(0.046, -0.1, 0.032), P(0.038, -0.09, 0.012), 0.044, 0.012),
        (P(0.0, -0.04, 0.1), P(-0.04, -0.095, 0.08), P(-0.07, -0.085, 0.02), P(-0.078, -0.06, -0.04), 0.05, 0.012),
        (P(0.06, -0.03, 0.085), P(0.08, -0.08, 0.06), P(0.077, -0.075, -0.005), P(0.07, -0.064, -0.045), 0.03, 0.01),
        (P(0.035, -0.06, 0.09), P(0.03, -0.11, 0.06), P(0.018, -0.104, 0.01), P(0.012, -0.096, -0.01), 0.022, 0.008),
    ]:
        clump(V_, F_, bezier(r0, J(c1, 0.006), J(c2, 0.008), J(tip, 0.004)), W * rng.uniform(0.85, 1.15), Hh * rng.uniform(0.8, 1.2), out_hint=Vector((0, -1, 0.2)))
    for (r0, c2, tip, W) in [(P(0.01, -0.07, 0.085), P(-0.012, -0.11, 0.0), P(-0.006, -0.098, -0.05), 0.012), (P(0.05, -0.06, 0.08), P(0.06, -0.1, -0.01), P(0.052, -0.088, -0.035), 0.011),
                            (P(-0.03, -0.06, 0.09), P(-0.06, -0.1, -0.01), P(-0.064, -0.085, -0.06), 0.01), (P(0.065, -0.045, 0.07), P(0.085, -0.075, -0.03), P(0.07, -0.072, -0.075), 0.009)]:
        clump(V_, F_, bezier(r0, J(r0.lerp(c2, 0.4) + Vector((0, -0.02, 0)), 0.004), J(c2, 0.006), tip), W, 0.005, out_hint=Vector((0, -1, 0.2)))
    # (either side: locks before her ears down to her jaw, their points turned in toward her chin; not the same each side)
    for k in (1, -1):
        for (r0, c1, c2, tip, W, Hh) in [
            (P(0.07, -0.02, 0.07), P(0.1, -0.05, 0.02), P(0.088, -0.06, -0.05), P(0.062, -0.058, -0.092), 0.045, 0.012),
            (P(0.08, 0.015, 0.06), P(0.105, -0.01, 0.0), P(0.095, -0.025, -0.06), P(0.075, -0.03, -0.1), 0.05, 0.013),
            (P(0.076, -0.004, 0.066), P(0.1, -0.03, 0.01), P(0.09, -0.042, -0.07), P(0.07, -0.046, -0.112), 0.016, 0.006),
        ]:
            m = lambda v: Vector((v.x * k, v.y, v.z)) + Vector((H.x * (1 - k), 0, 0))
            grow = rng.uniform(-0.012, 0.01)
            clump(V_, F_, bezier(m(r0), J(m(c1), 0.007), J(m(c2), 0.009), m(tip) + Vector((0, 0, grow))), W * rng.uniform(0.75, 1.2), Hh * rng.uniform(0.8, 1.2), out_hint=Vector((0.6 * k, -0.4, 0)))
    # (over the top and back: locks pulled back into the knot, uneven in breadth and in where they start)
    for th in np.linspace(68, 292, 15) + rng.uniform(-6, 6, 15):
        a_ = math.radians(th); el_ = 55 + 25 * math.cos(math.radians(th - 180)) ** 2 + rng.uniform(-8, 8)
        d0 = Vector((math.sin(a_) * math.cos(math.radians(el_)), -math.cos(a_) * math.cos(math.radians(el_)), math.sin(math.radians(el_))))
        pts = lock_path(d0, BUN + Vector((math.sin(a_) * 0.012 + rng.uniform(-0.005, 0.005), -0.012, 0.004 + rng.uniform(-0.006, 0.006))), 1.075 + rng.uniform(-0.01, 0.012), n=22)
        clump(V_, F_, pts, rng.uniform(0.032, 0.062), rng.uniform(0.006, 0.011), start=0.25)
    # (the knot: round, a little flattened, the tie round its root, and two or three ends out of it, hanging)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=28, radius=0.027, location=BUN + Vector((0, 0.022, -0.006)))
    knot = bpy.context.active_object; knot.name = prefix + ' knot'; knot.scale = (1.15, 0.9, 0.95)
    for c in knot.users_collection:
        c.objects.unlink(knot)
    link(knot); smooth_shade(knot)
    for j in range(6):
        a0 = j * math.pi / 3
        pts = [BUN + Vector((0, 0.022, -0.006)) + Vector((math.cos(a0 + t * 2.4) * 0.027 * 1.1, math.sin(a0 + t * 2.4) * 0.02 - 0.004, math.sin(t * math.pi) * 0.006 + (t - 0.5) * 0.02)) for t in np.linspace(0, 1, 12)]
        clump(V_, F_, pts, 0.03, 0.006, out_hint=Vector((0, 1, 0)), start=0.3)
    for k, (dx, ln) in enumerate([(-0.012, 0.07), (0.006, 0.085), (0.02, 0.06)]):
        r0 = BUN + Vector((dx, 0.03, -0.02))
        clump(V_, F_, bezier(r0, r0 + Vector((dx * 0.5, 0.012, -0.03)), r0 + Vector((dx * 1.2, 0.004, -ln * 0.75)), r0 + Vector((dx * 1.6, -0.006, -ln))), 0.02, 0.006, out_hint=Vector((0, 1, 0)))
    me = bpy.data.meshes.new(prefix + ' locks'); me.from_pydata(V_, [], F_); me.update()
    locks = link(bpy.data.objects.new(prefix + ' locks', me))
    sub = locks.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    smooth_shade(locks)
    # (the tie: a dark band round the root of the knot)
    tie = ring_tube(prefix + ' tie', BUN + Vector((0, 0.006, -0.004)), 0.014, 0.014, 0.004)
    tie.rotation_euler = (math.radians(80), 0, 0)
    return [base, locks, knot, tie]


# ================================================================== what she wears: shells over her skin, each its own stuff
def seg_dist(P, a, b):
    a, b = np.array(a), np.array(b)
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t


def arm_mask(P):
    # (how far each point is from the bones of her arms, either side, from the shoulder down)
    d = np.full(len(P), 9.0)
    Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
    for a, b in ((SH, EL), (EL, WR), (WR, WR + (WR - EL) * 0.7)):
        dd, _ = seg_dist(Q, a, b); d = np.minimum(d, dd)
    return d


def shell_of(body, name, keep, offset, thick=0.0018, cuts=()):
    """A piece of cloth: her skin where `keep(P)` says, lifted off it by `offset(P)` along its normal, given a thickness;
    then cut clean along each plane in `cuts` ((a point, the way toward what is cut away)), so that its edges are straight."""
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    Nn = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', Nn); Nn = Nn.reshape(-1, 3)
    k = keep(P)
    new = bpy.data.meshes.new(name)
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    off = offset(P)
    for v in bm.verts:
        v.co = Vector(P[v.index] + Nn[v.index] * off[v.index])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not k[v.index]], context='VERTS')
    for co_, no_ in cuts:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector(co_), plane_no=Vector(no_).normalized(), clear_outer=True)
    bm.to_mesh(new); bm.free()
    ob = link(bpy.data.objects.new(name, new))
    sol = ob.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = 1
    smooth_shade(ob)
    return ob


def ring_tube(name, center, rx, ry, r, z_tilt=0.0, n=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=r, major_segments=n, minor_segments=10, location=center)
    ob = bpy.context.active_object; ob.name = name
    for c in ob.users_collection:
        c.objects.unlink(ob)
    link(ob)
    ob.scale = (rx, ry, 1); ob.rotation_euler = (z_tilt, 0, 0)
    bpy.context.view_layer.update()
    apply_all(ob)
    smooth_shade(ob)
    return ob


def curve_strip(name, pts, width, thick=0.0012, taper=None):
    """A flat ribbon along points (a curve with a thin flat profile)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    for i, bp in enumerate(sp.bezier_points):
        bp.radius = 1.0 if taper is None else taper[i]
    prof = bpy.data.curves.new(name + ' profile', 'CURVE'); prof.dimensions = '2D'
    ps = prof.splines.new('POLY'); ps.points.add(3)
    for p, c in zip(ps.points, [(-width / 2, -thick / 2), (width / 2, -thick / 2), (width / 2, thick / 2), (-width / 2, thick / 2)]):
        p.co = (c[0], c[1], 0, 1)
    ps.use_cyclic_u = True
    pob = bpy.data.objects.new(name + ' profile', prof)
    cu.bevel_mode = 'OBJECT'; cu.bevel_object = pob; cu.use_fill_caps = True; cu.twist_mode = 'Z_UP'
    ob = link(bpy.data.objects.new(name, cu))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    out = link(bpy.data.objects.new(name, me))
    smooth_shade(out)
    return out



def loafers(prefix):
    out = {}
    for k in (1, -1):
        rings = []
        for t in np.linspace(0, 1, 28):
            # (from the heel to the toe: wide at the ball, round at the toe; higher at the instep)
            yy = 0.035 - 0.16 * t
            w = 0.034 + 0.012 * math.sin(math.pi * min(1, t * 1.2)) - 0.012 * max(0, (t - 0.82) / 0.18) ** 2
            h = 0.055 * (1 - 0.55 * t) + 0.012 - 0.02 * max(0, (t - 0.85) / 0.15) ** 2
            ring = []
            for j in range(32):
                a = 2 * math.pi * j / 32
                ring.append((0.1 * k + math.sin(a) * w, yy, 0.012 + (math.cos(a) * 0.5 + 0.5) * h))
            rings.append(ring)
        sh = loft_mesh(f'{prefix} loafer{k}', rings)
        sh.modifiers.new('Sub', 'SUBSURF').levels = 1
        out[f'loafer{k}'] = sh
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.1 * k, -0.045, 0.006))
        so = bpy.context.active_object; so.name = f'{prefix} sole{k}'; so.scale = (0.078, 0.2, 0.012)
        for c in so.users_collection:
            c.objects.unlink(so)
        link(so); b = so.modifiers.new('Bevel', 'BEVEL'); b.width = 0.004; b.segments = 3
        out[f'sole{k}'] = so
        out[f'strap{k}'] = curve_strip(f'{prefix} strap{k}', [(0.1 * k - 0.036, -0.055, 0.055), (0.1 * k, -0.062, 0.062), (0.1 * k + 0.036, -0.055, 0.055)], 0.014, 0.003)
    return out

def dress_girl(body, prefix):
    out = {}
    P_arm = lambda P: arm_mask(P)
    # (the shirt: no sleeves, from under the shorts' waist to the base of her neck)
    def keep_shirt(P):
        z = P[:, 2]
        return (z > 0.9) & (z < 1.45) & (np.abs(P[:, 0]) < 0.3)
    ARMHOLE = [((0.132, 0, 1.3), (0.94, 0, 0.34)), ((-0.132, 0, 1.3), (-0.94, 0, 0.34))]
    out['shirt'] = shell_of(body, prefix + ' shirt', keep_shirt, lambda P: 0.0045 + 0.004 * sm(1.2, 1.1, P[:, 2]) * sm(0.0, -0.04, P[:, 1]), 0.0015,
                            cuts=[((0, 0, 1.045), (0, 0, -1)), ((0, 0, 1.393), (0, 0, 1))] + ARMHOLE)
    # (the shorts: high at the waist, wide at the legs, to the middle of her thighs)
    def keep_shorts(P):
        z = P[:, 2]
        return (z > 0.6) & (z < 1.2) & (P_arm(P) > 0.045)
    SIDES = [((0.235, 0, 0), (1, 0, 0)), ((-0.235, 0, 0), (-1, 0, 0))]
    out['shorts'] = shell_of(body, prefix + ' shorts', keep_shorts, lambda P: 0.0095 + (0.003 + 0.007 * sm(0.04, 0.11, np.abs(P[:, 0]))) * sm(0.88, 0.755, P[:, 2]) - 0.007 * sm(0.07, 0.03, np.abs(P[:, 0])) * sm(0.9, 0.82, P[:, 2]) + 0.002 * sm(1.0, 1.07, P[:, 2]), 0.002,
                             cuts=[((0, 0, 0.755), (0, 0, -1)), ((0, 0, 1.075), (0, 0, 1))] + SIDES)
    # (the waistband, a little proud, and its button)
    out['band'] = shell_of(body, prefix + ' band', lambda P: (P[:, 2] > 1.0) & (P[:, 2] < 1.12) & (P_arm(P) > 0.045), lambda P: 0.0145 + 0 * P[:, 2], 0.002,
                           cuts=[((0, 0, 1.05), (0, 0, -1)), ((0, 0, 1.078), (0, 0, 1))] + SIDES)
    # (the stockings: to the thigh, a band at the top)
    def keep_st(P):
        return (P[:, 2] < 0.7) & (np.abs(P[:, 0]) < 0.25)
    out['stockings'] = shell_of(body, prefix + ' stockings', keep_st, lambda P: 0.0035 + 0.0025 * sm(0.55, 0.59, P[:, 2]), 0.0012, cuts=[((0, 0, 0.6), (0, 0, 1))])
    # (the loafers: low, a rounded toe, a heel)
    out.update(loafers(prefix))
    # (down the front of the shirt: its placket, and small buttons on it)
    sh = out['shirt']; bpy.context.view_layer.update()
    front = []
    for zz in np.linspace(1.355, 1.085, 12):
        hit, loc, nrm, _ = sh.ray_cast(Vector((0, -0.4, zz)), Vector((0, 1, 0)))
        if hit:
            front.append((loc + nrm * 0.0022, nrm))
    if len(front) > 3:
        out['placket'] = curve_strip(prefix + ' placket', [tuple(p) for p, _ in front], 0.016, 0.0012)
        for i, (p, nrm) in enumerate(front[1::3]):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.0042, location=p + nrm * 0.0012)
            b = bpy.context.active_object; b.name = f'{prefix} button{i}'; b.scale = (1, 0.45, 1)
            for c in b.users_collection:
                c.objects.unlink(b)
            link(b); smooth_shade(b); out[f'button{i}'] = b
    # (her collar: a band round the base of her neck, its two points turned down at the front)
    out['collar'] = ring_tube(prefix + ' collar', (0, 0.012, 1.392), 0.041, 0.039, 0.007, z_tilt=-0.18)
    for k in (1, -1):
        out[f'flap{k}'] = curve_strip(f'{prefix} flap{k}', [(0.008 * k, -0.028, 1.392), (0.028 * k, -0.034, 1.372), (0.04 * k, -0.036, 1.352)], 0.026, 0.0016, taper=[1.0, 0.8, 0.25])
    # (the thin black ribbon at her collar: a small bow, its ends down her front)
    for k in (1, -1):
        out[f'bow{k}'] = curve_strip(f'{prefix} bow{k}', [(0.0, -0.036, 1.372), (0.014 * k, -0.04, 1.379), (0.02 * k, -0.04, 1.368), (0.003 * k, -0.037, 1.366)], 0.006, 0.0012)
        out[f'tail{k}'] = curve_strip(f'{prefix} tail{k}', [(0.002 * k, -0.038, 1.366), (0.008 * k, -0.046, 1.32), (0.012 * k, -0.07, 1.27), (0.016 * k, -0.082, 1.23)], 0.0055, 0.0012)
    # (the choker, black, high on her neck; and in it, at her throat a little to her right, a ring and a pin)
    out['choker'] = ring_tube(prefix + ' choker', (0, 0.01, 1.418), 0.029, 0.028, 0.0055, z_tilt=-0.1)
    out['ring'] = ring_tube(prefix + ' pinring', (-0.012, -0.024, 1.408), 0.008, 0.008, 0.0014)
    out['ring'].rotation_euler = (math.radians(90), 0, math.radians(-20))
    return out



# ================================================================== the devil: her head a bomb; gloves, waistcoat, a straight skirt; the charge at her hip
def loft_mesh(name, rings, closed=True):
    n = len(rings[0]); verts = [p for r in rings for p in r]; faces = []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = link(bpy.data.objects.new(name, me)); smooth_shade(ob)
    return ob


def taper_curve(name, pts, r0, r1, bevel=0.004):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        bp.radius = r0 + (r1 - r0) * i / (len(pts) - 1)
    ob = link(bpy.data.objects.new(name, cu))
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    out = link(bpy.data.objects.new(name, me)); smooth_shade(out)
    return out


def make_bomb(name):
    """Her head as a bomb: long, swept back and up; a ridge down it; a jaw like a mask, a grille over the mouth."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1)
    ob = bpy.context.active_object; ob.name = name
    for c in ob.users_collection:
        c.objects.unlink(ob)
    link(ob)
    co = np.array([v.co[:] for v in ob.data.vertices])
    x, y, z = co[:, 0] * 0.084, co[:, 1] * 0.1, co[:, 2] * 0.1
    # (drawn out back and up: the further back and higher, the more)
    back = np.clip((co[:, 1] * 0.75 + co[:, 2] * 0.66), 0, None) ** 2
    y += 0.12 * back; z += 0.1 * back
    x *= 1 - 0.35 * np.clip(back, 0, 1)
    # (the jaw drawn in and forward, as a mask)
    low = np.clip(-co[:, 2], 0, 1)
    x *= 1 - 0.38 * low ** 1.3
    y -= 0.02 * low ** 2 * (co[:, 1] < 0)
    # (a ridge down the middle of it)
    z += 0.006 * gauss(co[:, 0] ** 2, 0.05) * (co[:, 2] > 0)
    for v, p in zip(ob.data.vertices, np.stack([x, y, z], 1) + np.array(HEAD_C) + np.array([0, 0.005, 0.01])):
        v.co = p
    ob.data.update(); smooth_shade(ob)
    sub = ob.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    return ob


def dress_devil(body, prefix):
    out = {}
    ARMHOLE = [((0.132, 0, 1.3), (0.94, 0, 0.34)), ((-0.132, 0, 1.3), (-0.94, 0, 0.34))]
    SIDES = [((0.235, 0, 0), (1, 0, 0)), ((-0.235, 0, 0), (-1, 0, 0))]
    # (the gloves: from above her elbows to her fingertips)
    glove_cuts = []
    for k in (1, -1):
        g0 = SH.lerp(EL, 0.32); d = (SH - EL).normalized()
        glove_cuts.append(((g0.x * k, g0.y, g0.z), (d.x * k, d.y, d.z)))
    for k, cut in zip((1, -1), glove_cuts):
        out[f'glove{k}'] = shell_of(body, f'{prefix} glove{k}', lambda P, k=k: (arm_mask(P) < 0.07) & (P[:, 0] * k > 0.12), lambda P: 0.0025 + 0 * P[:, 0], 0.0015, cuts=[cut])
    # (her throat bound in black, to her jaw)
    out['wrap'] = shell_of(body, prefix + ' wrap', lambda P: (P[:, 2] > 1.33) & (np.abs(P[:, 0]) < 0.07), lambda P: 0.003 + 0 * P[:, 0], 0.0015, cuts=[((0, 0, 1.372), (0, 0, -1))])
    # (the white above the waistcoat, no sleeves; the waistcoat, knitted, navy, from under her breast to her hips)
    out['top'] = shell_of(body, prefix + ' top', lambda P: (P[:, 2] > 1.1) & (P[:, 2] < 1.45) & (np.abs(P[:, 0]) < 0.3), lambda P: 0.004 + 0 * P[:, 0], 0.0015,
                          cuts=[((0, 0, 1.22), (0, 0, -1)), ((0, 0, 1.393), (0, 0, 1))] + ARMHOLE)
    out['vest'] = shell_of(body, prefix + ' vest', lambda P: (P[:, 2] > 0.9) & (P[:, 2] < 1.32) & (arm_mask(P) > 0.045), lambda P: 0.0075 + 0.003 * sm(1.2, 1.25, P[:, 2]), 0.002,
                           cuts=[((0, 0, 0.975), (0, 0, -1)), ((0, 0, 1.262), (0, 0, 1))] + ARMHOLE)
    # (the skirt: straight, from her waist to the middle of her thighs, slit up her right at the front)
    rings = []
    for zz, rx, ry in [(1.005, 0.12, 0.092), (0.96, 0.158, 0.118), (0.9, 0.17, 0.125), (0.82, 0.172, 0.122), (0.735, 0.168, 0.118)]:
        ring = []
        for j in range(64):
            a = 2 * math.pi * j / 64
            ring.append((math.sin(a) * rx, -math.cos(a) * ry + 0.008, zz))
        rings.append(ring)
    sk = loft_mesh(prefix + ' skirt', rings)
    bm = bmesh.new(); bm.from_mesh(sk.data)
    slit = [f for f in bm.faces if f.calc_center_median().z < 0.83 and -0.6 < math.atan2(f.calc_center_median().x, -f.calc_center_median().y) < -0.54]
    bm.to_mesh(sk.data); bm.free(); void_ = slit
    sol = sk.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.003
    out['skirt'] = sk
    # (the stockings and the loafers, as the girl's)
    out['stockings'] = shell_of(body, prefix + ' stockings', lambda P: (P[:, 2] < 0.7) & (np.abs(P[:, 0]) < 0.25), lambda P: 0.0035 + 0.0025 * sm(0.55, 0.59, P[:, 2]), 0.0012, cuts=[((0, 0, 0.6), (0, 0, 1))])
    out.update(loafers(prefix))
    # (the collar, white; the ribbon, black)
    out['collar'] = ring_tube(prefix + ' collar', (0, 0.012, 1.392), 0.041, 0.039, 0.007, z_tilt=-0.18)
    for k in (1, -1):
        out[f'flap{k}'] = curve_strip(f'{prefix} flap{k}', [(0.008 * k, -0.028, 1.392), (0.028 * k, -0.034, 1.372), (0.04 * k, -0.036, 1.352)], 0.026, 0.0016, taper=[1.0, 0.8, 0.25])
        out[f'bow{k}'] = curve_strip(f'{prefix} bow{k}', [(0.0, -0.036, 1.372), (0.014 * k, -0.04, 1.379), (0.02 * k, -0.04, 1.368), (0.003 * k, -0.037, 1.366)], 0.006, 0.0012)
        out[f'tail{k}'] = curve_strip(f'{prefix} tail{k}', [(0.002 * k, -0.038, 1.366), (0.008 * k, -0.046, 1.32), (0.012 * k, -0.07, 1.27), (0.016 * k, -0.082, 1.23)], 0.0055, 0.0012)
    # (the bomb, and the cords out of its crown and down its back, curling, sharp)
    out['bomb'] = make_bomb(prefix + ' bomb')
    for i, (x0, ang, ln) in enumerate([(0.0, 0.0, 0.11), (0.022, 0.35, 0.09), (-0.022, -0.35, 0.09), (0.035, 0.8, 0.07), (-0.035, -0.8, 0.07), (0.012, 0.15, 0.06), (-0.012, -0.15, 0.06)]):
        root = Vector((x0, HEAD_C.y + 0.05 + 0.03 * (i % 3), HEAD_C.z + 0.12 - 0.012 * (i % 3)))
        d = Vector((math.sin(ang) * 0.6, 0.5, 0.75)).normalized()
        pts = [root, root + d * ln * 0.4, root + d * ln * 0.8 + Vector((0, 0.01, -0.005)), root + d * ln + Vector((0, 0.03, -0.03))]
        out[f'spike{i}'] = taper_curve(f'{prefix} spike{i}', [tuple(p) for p in pts], 1.0, 0.05, 0.007)
    # (a grille over her mouth)
    for i in range(7):
        xg = (i - 3) * 0.0085
        bpy.ops.mesh.primitive_cube_add(size=1, location=(xg, HEAD_C.y - 0.083, HEAD_C.z - 0.06))
        bar = bpy.context.active_object; bar.name = f'{prefix} grille{i}'; bar.scale = (0.0035, 0.006, 0.026)
        for c in bar.users_collection:
            c.objects.unlink(bar)
        link(bar); out[f'grille{i}'] = bar
    # (cords out of her gloves, standing off her arms, curling back)
    for k in (1, -1):
        for j, (t, ang) in enumerate([(0.55, 0.6), (0.8, 2.6), (1.25, -0.6), (1.5, 1.8), (1.75, 3.9), (1.92, 0.5)]):
            a, b = (SH, EL) if t <= 1 else (EL, WR)
            tt = t if t <= 1 else t - 1
            axis = (b - a).normalized(); side = axis.cross(Vector((0, 1, 0))).normalized(); up = side.cross(axis).normalized()
            o = side * math.cos(ang) + up * math.sin(ang)
            at = a.lerp(b, tt) + o * 0.028
            ln = 0.035 + 0.015 * (j % 3)
            pts = [at, at + o * ln * 0.5 - axis * ln * 0.15, at + o * ln * 0.8 - axis * ln * 0.55, at + o * ln * 0.6 - axis * ln]
            out[f'cord{k}{j}'] = taper_curve(f'{prefix} cord{k}{j}', [(p.x * k, p.y, p.z) for p in pts], 1.0, 0.1, 0.0045)
    # (the charge: a long flat column, ridged up and down, in bands, from her waist to her ankle, before her left leg)
    rings = []
    for zz in np.linspace(1.0, 0.1, 120):
        seg = (1.0 - zz) / 0.9 * 11
        band = 1 - 0.07 * sm(0.0, 0.08, 0.5 - abs((seg % 1) - 0.5) - 0.38)
        ring = []
        for j in range(72):
            a = 2 * math.pi * j / 72
            rib = 1 + 0.06 * max(0.0, math.sin(a * 20)) ** 0.6
            ring.append((0.115 + math.sin(a) * 0.072 * rib * band, -0.09 - math.cos(a) * 0.05 * rib * band, zz))
        rings.append(ring)
    out['charge'] = loft_mesh(prefix + ' charge', rings)
    return out



# ================================================================== her bones, what each moves, and how she stands
TOE = Vector((0.1, -0.095, 0.022))


def bone_list():
    B = [('pelvis', None, Vector((0, 0.0, 0.93)), Vector((0, 0.0, 1.04))), ('spine', 'pelvis', Vector((0, 0.0, 1.04)), Vector((0, 0.004, 1.19))),
         ('chest', 'spine', Vector((0, 0.004, 1.19)), Vector((0, 0.012, 1.37))), ('neck', 'chest', Vector((0, 0.012, 1.37)), Vector((0, 0.01, 1.45))),
         ('head', 'neck', Vector((0, 0.01, 1.45)), Vector((0, 0.01, 1.66)))]
    for S, k in (('L', 1), ('R', -1)):
        m = lambda v: Vector((v.x * k, v.y, v.z))
        B += [(f'clav{S}', 'chest', m(Vector((0.025, 0.01, 1.355))), m(SH)), (f'arm{S}', f'clav{S}', m(SH), m(EL)), (f'fore{S}', f'arm{S}', m(EL), m(WR)),
              (f'hand{S}', f'fore{S}', m(WR), m(WR + (WR - EL).normalized() * 0.1)),
              (f'thigh{S}', 'pelvis', m(HIP), m(KNEE)), (f'shin{S}', f'thigh{S}', m(KNEE), m(ANK)), (f'foot{S}', f'shin{S}', m(ANK), m(TOE))]
    return B


def make_rig(name, x0):
    ad = bpy.data.armatures.new(name); arm = link(bpy.data.objects.new(name, ad))
    arm.location.x = x0
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.selected_objects:
        o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, par, h, t in bone_list():
        eb = ad.edit_bones.new(n); eb.head = h; eb.tail = t
        if par:
            eb.parent = ad.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT')
    ad.display_type = 'STICK'; arm.show_in_front = True
    return arm


def weigh(ob, arm):
    """Each point of her skin and clothes given to the bones nearest it, within its part of her: legs to the leg, arms to
    the arm and the collarbone, the rest to the trunk; softly, so that the joints bend round."""
    me = ob.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    bl = bone_list(); names = [b[0] for b in bl]
    D = np.stack([seg_dist(P, np.array(h), np.array(t))[0] for _, _, h, t in bl], 1)
    x, z = P[:, 0], P[:, 2]
    side = np.where(x >= 0, 'L', 'R')
    am = arm_mask(P)
    allow = np.zeros_like(D, dtype=bool)
    idx = {n: i for i, n in enumerate(names)}
    trunk = [idx[n] for n in ('pelvis', 'spine', 'chest', 'neck')]
    for i in range(len(P)):
        s_ = side[i]
        if am[i] < 0.11 and abs(x[i]) > 0.11 and z[i] > 0.72 and not (abs(x[i]) < 0.2 and z[i] < 1.0):
            ch = [idx[f'clav{s_}'], idx[f'arm{s_}'], idx[f'fore{s_}'], idx[f'hand{s_}']] + ([idx['chest']] if z[i] > 1.25 else [])
        elif z[i] < 0.88 and abs(x[i]) > 0.012:
            ch = [idx[f'thigh{s_}'], idx[f'shin{s_}'], idx[f'foot{s_}']] + ([idx['pelvis']] if z[i] > 0.8 else [])
        else:
            ch = trunk + ([idx[f'clav{s_}']] if z[i] > 1.3 and abs(x[i]) > 0.06 else []) + ([idx['thighL'], idx['thighR']] if z[i] < 0.95 else []) + ([idx['head']] if z[i] > 1.43 else [])
        allow[i, ch] = True
    W = np.where(allow, 1.0 / (D + 0.012) ** 4, 0.0)
    order = np.argsort(-W, 1)[:, :3]
    top = np.take_along_axis(W, order, 1); top /= top.sum(1, keepdims=True) + 1e-12
    groups = {n: ob.vertex_groups.new(name=n) for n in names}
    for c in range(3):
        for bi in np.unique(order[:, c]):
            sel = np.nonzero((order[:, c] == bi) & (top[:, c] > 0.01))[0]
            q = np.round(top[sel, c] * 200).astype(int)
            for qv in np.unique(q):
                groups[names[bi]].add(sel[q == qv].tolist(), qv / 200, 'REPLACE' if c == 0 else 'ADD')
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    # (the armature before the outline, so that the outline bends with her)
    ob.modifiers.move(len(ob.modifiers) - 1, 0)


def attach(ob, arm, bone=None):
    mw = ob.matrix_world.copy()
    ob.parent = arm
    if bone:
        ob.parent_type = 'BONE'; ob.parent_bone = bone
    bpy.context.view_layer.update()
    ob.matrix_world = mw


def two_bone(S, T, L1, L2, pole):
    d = T - S; dist = min(max(d.length, abs(L1 - L2) + 1e-4), (L1 + L2) * 0.999); d.normalize()
    ca = (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist); sa = math.sqrt(max(0.0, 1 - ca * ca))
    p = pole - d * pole.dot(d); p.normalize()
    return S + d * (L1 * ca) + p * (L1 * sa), S + d * dist


def aim(arm, name, to, roll_up=None):
    """The bone turned (from how it stood) so that it points at `to` (armature space), its head where its parent puts it."""
    pb = arm.pose.bones[name]; bpy.context.view_layer.update()
    rest = pb.bone.matrix_local
    head = (pb.parent.matrix @ pb.parent.bone.matrix_local.inverted() @ rest).to_translation() if pb.parent else rest.to_translation()
    cur_dir = (rest.to_3x3() @ Vector((0, 1, 0))).normalized()
    want = (to - head).normalized()
    q = cur_dir.rotation_difference(want)
    pb.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix(rest.to_3x3()).to_4x4()
    bpy.context.view_layer.update()


def turn(arm, name, ex, ey, ez):
    pb = arm.pose.bones[name]; pb.rotation_mode = 'XYZ'; pb.rotation_euler = (math.radians(ex), math.radians(ey), math.radians(ez))
    bpy.context.view_layer.update()


def pose_girl(arm):
    """As she stands before she pulls the pin: her weight on her left leg, her right a step before it and across; her
    hips a little to her left; her right hand up at her throat, a finger and thumb at the ring, the elbow out; her left
    arm loose at her side, a little out; her head on one side, toward her hand, and down."""
    turn(arm, 'pelvis', 0, 4, -3)
    turn(arm, 'spine', 2, -2, 3)
    turn(arm, 'chest', 3, -4, 3)
    turn(arm, 'neck', 4, 0, -4)
    turn(arm, 'head', 8, -6, -10)
    L_up, L_fo = (EL - SH).length, (WR - EL).length
    # (the right arm: the hand at her throat, the elbow out to her side and forward)
    S = arm.pose.bones['armR'].head.copy()
    e, w = two_bone(S, Vector((-0.085, -0.09, 1.345)), L_up, L_fo, Vector((-1, -0.15, 0.45)))
    aim(arm, 'armR', e); aim(arm, 'foreR', w); aim(arm, 'handR', Vector((-0.02, -0.07, 1.41)))
    # (the left arm: down, a little out from her, the hand turned in)
    S = arm.pose.bones['armL'].head.copy()
    e, w = two_bone(S, Vector((0.33, -0.05, 0.93)), L_up, L_fo, Vector((0.3, 1, 0)))
    aim(arm, 'armL', e); aim(arm, 'foreL', w); aim(arm, 'handL', w + Vector((0.04, -0.02, -0.09)))
    # (the right leg a step forward and in, the knee bent a little; the left straight under her)
    Lt, Ls = (KNEE - HIP).length, (ANK - KNEE).length
    S = arm.pose.bones['thighR'].head.copy()
    k, a = two_bone(S, Vector((-0.03, -0.12, 0.09)), Lt, Ls, Vector((0.2, -1, 0)))
    aim(arm, 'thighR', k); aim(arm, 'shinR', a); aim(arm, 'footR', a + Vector((0.02, -0.12, -0.065)))
    S = arm.pose.bones['thighL'].head.copy()
    k, a = two_bone(S, Vector((0.1, 0.02, 0.085)), Lt, Ls, Vector((0, -1, 0)))
    aim(arm, 'thighL', k); aim(arm, 'shinL', a); aim(arm, 'footL', a + Vector((0.035, -0.12, -0.065)))


def pose_devil(arm):
    """As the drawing of her stands: her weight on her left leg, her right across it; her hips to her left; her left hand
    on the charge; her right arm out and down, the fingers spread; her head down and to her right."""
    turn(arm, 'pelvis', 0, 0, -4)
    turn(arm, 'chest', 2, 4, 5)
    turn(arm, 'neck', 6, 0, 5)
    turn(arm, 'head', 6, -4, 10)
    L_up, L_fo = (EL - SH).length, (WR - EL).length
    S = arm.pose.bones['armR'].head.copy()
    e, w = two_bone(S, Vector((-0.5, -0.08, 0.97)), L_up, L_fo, Vector((-0.2, 0.5, -1)))
    aim(arm, 'armR', e); aim(arm, 'foreR', w); aim(arm, 'handR', w + Vector((-0.07, -0.02, -0.06)))
    S = arm.pose.bones['armL'].head.copy()
    e, w = two_bone(S, Vector((0.15, -0.17, 0.88)), L_up, L_fo, Vector((1, 0.4, 0)))
    aim(arm, 'armL', e); aim(arm, 'foreL', w); aim(arm, 'handL', w + Vector((0.0, -0.03, -0.1)))
    Lt, Ls = (KNEE - HIP).length, (ANK - KNEE).length
    S = arm.pose.bones['thighR'].head.copy()
    k, a = two_bone(S, Vector((0.0, -0.08, 0.088)), Lt, Ls, Vector((0.3, -1, 0)))
    aim(arm, 'thighR', k); aim(arm, 'shinR', a); aim(arm, 'footR', a + Vector((0.03, -0.12, -0.065)))
    S = arm.pose.bones['thighL'].head.copy()
    k, a = two_bone(S, Vector((0.11, 0.01, 0.086)), Lt, Ls, Vector((0, -1, 0)))
    aim(arm, 'thighL', k); aim(arm, 'shinL', a); aim(arm, 'footL', a + Vector((0.05, -0.11, -0.065)))


def rig(objs, prefix, x0, posefn):
    arm = make_rig(prefix + ' rig', x0)
    RIGID = {'head': 'head', 'hair': 'head', 'bomb': 'head', 'spike': 'head', 'grille': 'head', 'choker': 'neck', 'pinring': 'neck', 'charge': 'thighL'}
    for ob in objs:
        if ob.type != 'MESH':
            continue
        b = next((v for k, v in RIGID.items() if k in ob.name.split(' ', 2)[-1]), None)
        if b:
            attach(ob, arm, b)
        else:
            # (deformed with her: its points, as she stands, moved by her bones)
            loc = ob.matrix_world.copy()
            if ob.data.users > 1:
                ob.data = ob.data.copy()
            # (its points in her measure: where they are less where her rig stands)
            ob.data.transform(Matrix.Translation((-x0, 0, 0)) @ loc)
            ob.matrix_world = Matrix.Translation((x0, 0, 0))
            weigh(ob, arm)
            attach(ob, arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    posefn(arm)
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


# ================================================================== build
FACE = face_image()
M = {
    'skin': toon('RZ skin', C['skin'], C['skinS'], rim=0.08, soft=True),
    'face': toon('RZ face', C['skin'], C['skinS'], rim=0.08, image=FACE, uv='Face', mask_attr='Front', soft=True),
}
GIRL_X = 0.38
body = make_body('RZ girl body'); body.data.materials.append(M['skin']); outline(body, 0.003)
headm = make_head('RZ girl head'); face_uv(headm); headm.data.materials.append(M['face']); outline(headm, 0.0025)
GIRL = [body, headm]
if upto('hair'):
    M['hair'] = toon('RZ hair', C['hair'], C['hairS'], rim=0.16, spec=0.05)
    M['hairU'] = toon('RZ hair under', C['hair'], C['hairS'], rim=0.05)
    for h in make_hair('RZ girl hair'):
        h.data.materials.append(M.setdefault('black', toon('RZ black', C['black'], C['blackS'], spec=0.2, rim=0.2)) if h.name.endswith('tie') else M['hair']); outline(h, 0.0009); GIRL.append(h)
if upto('clothes'):
    M.update({
        'white': toon('RZ white', C['white'], C['whiteS'], rim=0.1), 'shorts': toon('RZ shorts', C['shorts'], C['shortsS'], rim=0.16),
        'stock': toon('RZ stockings', C['stock'], C['stockS'], spec=0.18, rim=0.2), 'shoe': toon('RZ loafers', C['shoe'], C['shoeS'], spec=0.3, rim=0.15),
        'black': M.get('black') or toon('RZ black', C['black'], C['blackS'], spec=0.2, rim=0.2), 'metal': toon('RZ metal', C['metal'], C['metalS'], spec=0.6, rim=0.3)})
    WEAR = {'placket': 'white', **{f'button{i}': 'metal' for i in range(8)}, 'shirt': 'white', 'collar': 'white', 'flap1': 'white', 'flap-1': 'white', 'shorts': 'shorts', 'band': 'shorts', 'stockings': 'stock', 'shoes': 'shoe', **{f'{n}{k}': ('shoe' if n != 'sole' else 'black') for n in ('loafer', 'sole', 'strap') for k in (1, -1)},
            'bow1': 'black', 'bow-1': 'black', 'tail1': 'black', 'tail-1': 'black', 'choker': 'black', 'ring': 'metal'}
    for k, ob in dress_girl(body, 'RZ girl').items():
        ob.data.materials.append(M[WEAR[k]])
        if k in ('shirt', 'shorts', 'band', 'stockings', 'collar', 'choker', 'placket') or k.startswith(('loafer', 'sole')):
            outline(ob, 0.002)
        GIRL.append(ob)
# (her head a little larger, as hers is drawn: scaled about the top of her neck)
PIVOT = Matrix.Translation((0, 0.008, 1.432)) @ Matrix.Scale(1.1, 4) @ Matrix.Translation((0, -0.008, -1.462))
for o in GIRL:
    if 'head' in o.name or 'hair' in o.name:
        o.matrix_world = PIVOT @ o.matrix_world
for o in GIRL:
    o.location.x += GIRL_X
if upto('all'):
    rig(GIRL, 'RZ girl', GIRL_X, pose_girl)
if upto('devil'):
    M.update({'glove': toon('RZ gloves', C['black'], C['blackS'], spec=0.12, rim=0.22), 'navy': toon('RZ waistcoat', C['navy'], C['navyS'], rim=0.16, ribs=0.35),
              'iron': toon('RZ bomb', C['iron'], C['ironS'], spec=0.25, rim=0.28), 'charge': toon('RZ charge', C['charge'], C['chargeS'], spec=0.2, rim=0.15)})
    dbody = make_body('RZ devil body'); dbody.data.materials.append(M['skin']); outline(dbody, 0.003)
    DEVIL = [dbody]
    DW = {**{f'{n}{k}': ('shoe' if n != 'sole' else 'black') for n in ('loafer', 'sole', 'strap') for k in (1, -1)}, 'top': 'white', 'collar': 'white', 'flap1': 'white', 'flap-1': 'white', 'vest': 'navy', 'skirt': 'shorts', 'stockings': 'stock', 'shoes': 'shoe', 'wrap': 'glove', 'bomb': 'iron', 'charge': 'charge'}
    for k, ob in dress_devil(dbody, 'RZ devil').items():
        m = DW.get(k) or ('glove' if k.startswith(('glove', 'cord')) else 'black' if k.startswith(('bow', 'tail')) else 'iron' if k.startswith('spike') else 'metal' if k.startswith('grille') else 'white')
        ob.data.materials.append(M[m])
        if not k.startswith(('grille', 'bow', 'tail', 'flap')):
            outline(ob, 0.002 if not k.startswith(('cord', 'spike')) else 0.0012)
        DEVIL.append(ob)
    # (the bomb lower on her neck, as the girl's head is)
    for o in DEVIL:
        if any(w in o.name for w in ('bomb', 'spike', 'grille')):
            o.matrix_world = PIVOT @ o.matrix_world
    for o in DEVIL:
        o.location.x -= GIRL_X
    if upto('all'):
        rig(DEVIL, 'RZ devil', -GIRL_X, pose_devil)

# ---------------------------------------------------------------- light, world, the eye
sc = bpy.context.scene
for e in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]:
    if 'EEVEE' in e:
        sc.render.engine = e; break
sc.view_settings.view_transform = 'Standard'
w = sc.world or bpy.data.worlds.new('World'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get('Background')
if bg:
    bg.inputs['Color'].default_value = (*srgb('#8a7279'), 1); bg.inputs['Strength'].default_value = 1
sun = bpy.data.objects.get('RZ sun') or link(bpy.data.objects.new('RZ sun', bpy.data.lights.new('RZ sun', 'SUN')))
sun.data.energy = 3; sun.rotation_euler = (math.radians(38), 0, math.radians(-50))
for o in bpy.data.objects:
    if o.type == 'LIGHT' and o.name == 'Light':
        o.hide_render = True; o.hide_viewport = True
cam = sc.camera
cam.location = (0, -3.4, 0.86); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.lens = 50
sc.render.resolution_x, sc.render.resolution_y = 1000, 1200
# (every mesh unwrapped, its own UV map, the face keeping its painting's map beside it)
if upto('all'):
    meshes = [o for o in COL.objects if o.type == 'MESH']
    for o in meshes:
        if 'UVMap' not in o.data.uv_layers:
            uvl = o.data.uv_layers.new(name='UVMap')
        o.data.uv_layers.active = o.data.uv_layers['UVMap']
        o.data.uv_layers['UVMap'].active_render = True
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in meshes:
        o.select_set(False)
    # (the names the pack asks for: SM_ meshes, ARM_ rigs, MAT_ materials, LGT_ lights)
    for o in list(COL.objects):
        n = o.name
        if n.startswith('RZ '):
            parts = n[3:].split(' ')
            who = parts[0].capitalize()
            rest = '_'.join(w.capitalize() for w in parts[1:]) or 'Main'
            o.name = ('ARM_Reze_' + who) if o.type == 'ARMATURE' else ('LGT_Reze_' + rest if o.type == 'LIGHT' else f'SM_Reze_{who}_{rest}')
    for m in bpy.data.materials:
        if m.name.startswith('RZ '):
            m.name = 'MAT_Reze_' + '_'.join(w.capitalize() for w in m.name[3:].split(' '))
print('built to', SECTION, len(COL.objects), 'objects')
