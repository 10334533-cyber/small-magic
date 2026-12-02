# Lize, modelled in Blender after the user's own drawing: white hair dyed red in its lengths, red eyes, a straight
# fringe and long waved locks; a robe black and ashen, red at its hem, a black high collar with a small gold charm, and a
# hood over the back of her head. Built in code: a body of melted volumes, a head with a painted face, locks of hair,
# clothes as shells over her and lofted cloth; lit in two soft tones and drawn round with a dark line.
#   exec in Blender with SECTION set to how far to build ('body', 'hair', 'clothes', 'all').
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

SECTION = globals().get('SECTION', 'all')
ORDER = ['body', 'hair', 'clothes', 'all']
upto = lambda s: ORDER.index(SECTION) >= ORDER.index(s)

# ---------------------------------------------------------------- start clean (only what is ours)
for o in list(bpy.data.objects):
    if o.name.startswith(('LZ ', 'SM_Lize', 'ARM_Lize', 'LGT_Lize')) or o.name == 'Cube':
        bpy.data.objects.remove(o, do_unlink=True)
for coll in [bpy.data.meshes, bpy.data.curves, bpy.data.armatures, bpy.data.materials, bpy.data.images]:
    for b in list(coll):
        if b.users == 0:
            coll.remove(b)
COL = bpy.data.collections.get('COL_Lize') or bpy.data.collections.new('COL_Lize')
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
    m = bpy.data.materials.get('LZ outline') or bpy.data.materials.new('LZ outline')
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
    'skin': '#fae6dc', 'skinS': '#e0a9ac', 'hair': '#f3f1f8', 'hairS': '#b3aec6', 'dye': '#c8283a', 'dyeS': '#6e1222',
    'black': '#18171c', 'blackS': '#0a0a0c', 'tights': '#24212a', 'tightsS': '#0f0e12', 'boot': '#1d1b20', 'bootS': '#0b0a0d',
    'gold': '#e2b04e', 'goldS': '#8a5f1c', 'metal': '#b9bcc6', 'metalS': '#555863'}.items()}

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
SH, EL, WR = Vector((0.137, 0.012, 1.31)), Vector((0.275, 0.02, 1.117)), Vector((0.397, 0.004, 0.934))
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
    ell((0.05, -0.037, 1.232), (0.047, 0.037, 0.043), stiff=1.8)
    ell((0, 0.0, 1.298), (0.077, 0.054, 0.044))
    ell((0.055, 0.046, 1.272), (0.044, 0.025, 0.056))
    cap((0.03, 0.014, 1.356), (0.115, 0.014, 1.318), 0.021)
    ell(SH + Vector((0.0, 0, -0.008)), (0.026, 0.029, 0.032))
    # (the neck: long and thin)
    cap((0, 0.012, 1.33), (0, 0.008, 1.475), 0.0235, stiff=2.2)
    # (a limb tapering along its length as `prof` says: (t, radius) pairs, in many short pieces so it has no joins)
    def limb(a, b, prof, n=10):
        rad = lambda t: float(np.interp(t, [p_[0] for p_ in prof], [p_[1] for p_ in prof]))
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n
            cap(a.lerp(b, t0), a.lerp(b, t1), rad((t0 + t1) / 2))
    # --- the arm: the upper arm, the elbow small, the forearm full near the elbow, the wrist thin ---
    limb(SH, EL, [(0, 0.031), (0.3, 0.029), (1, 0.022)])
    limb(EL, WR, [(0, 0.022), (0.22, 0.0235), (1, 0.0158)])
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
    rm = body.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0036; rm.adaptivity = 0.0
    cs = body.modifiers.new('Settle', 'CORRECTIVE_SMOOTH'); cs.iterations = 6; cs.smooth_type = 'LENGTH_WEIGHTED'; cs.use_only_smooth = True
    apply_all(body)
    retopo(body, 32000)
    smooth_shade(body)
    return body


def make_hands(name, res=0.0011):
    """Her hands, made apart and finer than the rest of her: a slim palm, four fingers each in three joints, loosely
    curled and apart from one another, the thumb forward of the palm; the wrist running up inside her sleeve."""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    ob = link(bpy.data.objects.new(name + ' mb', mb))
    # (a stiffer piece falls off faster outside itself, so stiff fingers side by side do not melt into one another)
    Ks = lambda st: 1 / math.sqrt(1 - (0.6 / st) ** (1 / 3))

    def cap(a, b, r, stiff=2.0):
        for k in (1, -1):
            a_, b_ = Vector((a.x * k, a.y, a.z)), Vector((b.x * k, b.y, b.z)); d = b_ - a_
            e = mb.elements.new(type='CAPSULE'); e.co = (a_ + b_) / 2; e.radius = r * Ks(stiff); e.size_x = d.length / 2; e.stiffness = stiff
            e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
    # (along her forearm; across her palm toward her thumb; out of her palm)
    u = (WR - EL).normalized(); w = Vector((0, -1, 0)); w = (w - u * u.dot(w)).normalized(); n = u.cross(w).normalized()
    if n.x > 0:
        n = -n
    Lp = lambda a, b, c: WR + u * a + w * b + n * c
    cap(Lp(-0.04, 0, 0), Lp(0.008, 0, 0), 0.015)
    KN = [0.0245, 0.0085, -0.0075, -0.0225]
    for i, b in enumerate(KN):
        cap(Lp(0.012, b * 0.5, 0), Lp(0.084 - 0.005 * abs(i - 1.2), b, 0), 0.0088)
    cap(Lp(0.012, 0.018, 0.005), Lp(0.044, 0.034, 0.011), 0.0102)
    cap(Lp(0.02, -0.02, 0.003), Lp(0.06, -0.025, 0.003), 0.008)
    for i, (b, L, fan, r_) in enumerate(zip(KN, (0.068, 0.076, 0.07, 0.055), (0.09, 0.02, -0.05, -0.12), (1.0, 1.02, 0.97, 0.86))):
        pt = Lp(0.084 - 0.005 * abs(i - 1.2), b, 0); d = u.copy(); d.rotate(Quaternion(n, fan))
        for frac, bend, r in ((0.46, 12 + 3 * i, 0.0071), (0.3, 20 + 2 * i, 0.0065), (0.24, 12, 0.0058)):
            d.rotate(Quaternion(d.cross(n).normalized(), math.radians(bend)))
            q = pt + d * L * frac
            cap(pt, q, r * r_, stiff=8.0); pt = q
    pt = Lp(0.044, 0.034, 0.011); d = (u * 0.85 + w * 0.4 + n * 0.3).normalized()
    for ln, r in ((0.027, 0.0082), (0.023, 0.0071)):
        q = pt + d * ln; cap(pt, q, r, stiff=8.0); pt = q; d = (d + u * 0.3 + n * 0.12).normalized()
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    out = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    rm = out.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.001
    ls = out.modifiers.new('Smooth', 'LAPLACIANSMOOTH'); ls.lambda_factor = 0.9; ls.iterations = 8; ls.use_volume_preserve = True; ls.use_normalized = True
    dec = out.modifiers.new('Lighter', 'DECIMATE'); dec.ratio = 0.5
    cs = out.modifiers.new('Settle', 'CORRECTIVE_SMOOTH'); cs.iterations = 4; cs.use_only_smooth = True
    apply_all(out)
    smooth_shade(out)
    return out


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
    el((0, -0.035, -0.062), (0.047, 0.044, 0.04), stiff=1.8)
    for k in (1, -1):
        el((0.04 * k, -0.046, -0.046), (0.026, 0.018, 0.026), stiff=1.4)
    el((0, -0.05, -0.089), (0.021, 0.017, 0.013), stiff=1.8)
    el((0, -0.069, -0.0625), (0.02, 0.009, 0.011), stiff=2.4)
    el((0, -0.079, -0.038), (0.006, 0.01, 0.012), stiff=2.8)
    cap((0, -0.076, -0.01), (0, -0.08, -0.034), 0.0042, stiff=2.8)
    cap((0, 0.01, -0.07), (0, 0.006, -0.13), 0.021)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    out = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    rm = out.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0011
    cs = out.modifiers.new('Settle', 'CORRECTIVE_SMOOTH'); cs.iterations = 8; cs.use_only_smooth = True
    apply_all(out)
    retopo(out, 24000)
    # (her ears: made apart and set on, between the height of her brow and of her nose: a rim, a hollow in it, a lobe)
    bm = bmesh.new(); bm.from_mesh(out.data)
    for k in (1, -1):
        ret = bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1.0)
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
FX, FZ0, FS, NPX = 0.085, 1.44, 0.17, 4096


def sm(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def face_image(name='LZ face'):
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
        col = col if col.ndim > 1 else col[None, None, :]
        na = a + f * (1 - a)
        c = (c * (a * (1 - f))[..., None] + col * f[..., None]) / np.maximum(na, 1e-6)[..., None]
        a = na

    line = lambda d, w: 1 - sm(w * 0.45, w, np.abs(d))
    EYX, EYZ = 0.035, 1.545
    ex, ez = (np.abs(X) - EYX) / 1.1, (Z - EYZ) / 1.1
    exb, ezb = ex, ez
    ex, ez = ex / 1.15, ez / 1.15
    # --- round each eye a shade, deepest below it: the drawing's heavy, tired hollows ---
    sock = 1 - sm(0.0, 1.0, np.hypot((ex - 0.001) / 0.027, (ez + 0.003) / 0.017))
    over((0.58, 0.38, 0.43), 0.46 * sock)
    # --- the eye: an almond, its upper lid heavy and low over the iris, the lower lid a deeper curve ---
    E0, E1 = -0.0175, 0.0195
    W = E1 - E0
    tt = np.clip((ex - E0) / W, 0, 1)
    def upf(t):
        rise = np.sin(np.pi / 2 * np.clip(t / 0.32, 0, 1)) ** 0.8
        fall = np.clip((t - 0.32) / 0.68, 0, 1)
        return -0.0002 + 0.0068 * rise - 0.0062 * fall ** 1.2 - 0.0008 * t
    up = upf(tt)
    lo = -0.0002 - 0.0052 * np.sin(np.pi * tt ** 1.4) + 0.0002 * tt
    span = sm(E0 - 0.0004, E0 + 0.0012, ex) * sm(E1 + 0.0004, E1 - 0.0012, ex)
    inside = sm(-0.0003, 0.0003, up - ez) * sm(-0.0003, 0.0003, ez - lo) * span
    over((0.94, 0.91, 0.92), inside)
    over((0.72, 0.62, 0.68), inside * sm(-0.003, 0.0, ez - up + 0.003))
    # --- the iris: large, its top hidden under the lid; deep red to its rim, lighter and glossy below; the pupil; lights ---
    ix, iz = (ex - 0.0008) / 0.0068, (ez + 0.0006) / 0.0072
    ir = np.hypot(ix, iz)
    iris = (1 - sm(0.93, 1.0, ir)) * inside
    g = sm(0.5, -0.9, iz)[..., None]
    grad = np.array([0.32, 0.03, 0.06]) * (1 - g) + np.array([0.95, 0.32, 0.32]) * g
    over(grad, iris)
    over((0.16, 0.01, 0.03), iris * np.clip(sm(0.7, 0.98, ir) * 0.85 + sm(-0.0035, 0.0, ez - up + 0.0035) * 0.75, 0, 1))
    rays = 0.5 + 0.5 * np.sin(np.arctan2(iz, ix) * 22)
    over((0.55, 0.08, 0.1), iris * sm(0.35, 0.6, ir) * (1 - sm(0.75, 0.9, ir)) * rays * 0.35)
    over((0.06, 0.0, 0.01), (1 - sm(0.28, 0.38, np.hypot(ix * 1.1, iz))) * inside)
    over((1.0, 0.6, 0.55), iris * (1 - sm(0.1, 0.34, np.hypot(ix * 0.7, iz + 0.55))) * 0.6)
    over((1, 1, 1), (1 - sm(0.14, 0.24, np.hypot(ix + 0.05, iz - 0.12))) * inside)
    over((1, 1, 1), 0.6 * (1 - sm(0.05, 0.09, np.hypot(ix + 0.35, iz + 0.45))) * inside)
    # --- the upper lash line: dark, thickening outward, a short wing past the corner, a few lashes out from it ---
    w_up = 0.0009 + 0.001 * sm(0.2, 1.0, tt)
    lid = line(ez - up - w_up * 0.35, w_up) * sm(E0 - 0.0008, E0 + 0.0006, ex) * (ex < E1 + 0.0004)
    upE = float(upf(1.0))
    def seg(ax, az, dx, dz, w0, w1):
        h = np.clip(((ex - ax) * dx + (ez - az) * dz) / (dx * dx + dz * dz), 0, 1)
        return line(np.hypot(ex - ax - h * dx, ez - az - h * dz), w0 + (w1 - w0) * h)
    wing = seg(E1 - 0.0006, upE + 0.0003, 0.0038, 0.0012, 0.0015, 0.0004)
    flicks = np.maximum.reduce([seg(E0 + f * W, float(upf(f)) + 0.0008, 0.0012 + 0.0016 * f, 0.0015, 0.0005, 0.0002) for f in (0.62, 0.74, 0.86)])
    over((0.09, 0.05, 0.06), np.maximum.reduce([lid, wing, flicks]))
    over((0.9, 0.58, 0.58), 0.7 * (1 - sm(0.0005, 0.0013, np.hypot(ex - (E0 + 0.0012), ez + 0.0003))))
    # (under the eye: the lid's rim, reddish, and its lashes, brown, darker outward; the fold over the upper lid)
    over((0.78, 0.42, 0.42), 0.5 * line(ez - lo + 0.0008, 0.0009) * sm(E0 + 0.002, E0 + 0.005, ex) * (ex < E1 - 0.001))
    over((0.36, 0.2, 0.22), (0.3 + 0.5 * tt) * line(ez - lo + 0.0002, 0.0006) * sm(E0 + 0.002, E0 + 0.006, ex) * (ex < E1 - 0.0004))
    crease = up + 0.0036 - 0.0006 * tt
    over((0.5, 0.32, 0.34), 0.55 * line(ez - crease, 0.0008) * sm(0.08, 0.2, tt) * sm(0.98, 0.84, tt))
    ex, ez = exb, ezb
    # --- the brows: low, heavy and nearly straight, ash brown, soft at their edges, just under the fringe ---
    bt = np.clip((ex + 0.018) / 0.043, 0, 1)
    bz = 0.0205 + 0.0022 * np.sin(np.pi * bt) - 0.0012 * bt
    over((0.44, 0.35, 0.36), 0.75 * line(ez - bz, 0.0022 * (1 - 0.35 * bt)) * sm(-0.0195, -0.016, ex) * sm(0.0265, 0.022, ex))
    # --- the flush: on her cheeks low, toward the corners of her mouth ---
    cx, cz = np.abs(X) - 0.044, Z - 1.49
    over((0.94, 0.52, 0.48), 0.3 * (1 - sm(0.0, 0.022, np.hypot(cx, cz * 1.3))))
    # --- the nose: longer; a shade down one side of it, its tip flushed red with a point of light, the nostrils ---
    NZ = 1.508
    over((0.8, 0.56, 0.56), 0.18 * sm(0.0015, 0.0045, X) * sm(0.009, 0.0045, X) * sm(NZ - 0.004, NZ + 0.002, Z) * sm(NZ + 0.03, NZ + 0.02, Z))
    over((0.95, 0.5, 0.46), 0.6 * (1 - sm(0.0, 0.0095, np.hypot(X * 1.1, (Z - NZ) * 1.1))))
    over((1, 0.92, 0.9), 0.7 * (1 - sm(0.0004, 0.0009, np.hypot(X, Z - NZ - 0.0014))))
    for k in (1, -1):
        over((0.52, 0.26, 0.27), 0.7 * (1 - sm(0.0006, 0.0013, np.hypot(X - 0.0031 * k, (Z - NZ + 0.0042) * 1.5))))
    over((0.72, 0.46, 0.46), 0.25 * line(Z - NZ + 0.0062 + 30 * X * X, 0.0013) * (np.abs(X) < 0.006))
    # --- the mouth: wide and full, closed; the upper lip with a soft bow, the lower fuller; coral, a light on the lower ---
    MZ = 1.4855
    ux = np.clip(X / 0.0255, -1, 1)
    lipline = MZ + 0.0006 * (1 - ux * ux) - 0.0004
    top = lipline + 0.0062 * (1 - ux * ux) ** 0.6 - 0.0008 * np.exp(-(X / 0.0022) ** 2) + 0.0005 * np.exp(-((np.abs(X) - 0.0045) / 0.0026) ** 2)
    lx = np.clip(X / 0.023, -1, 1)
    bot = lipline - 0.008 * (1 - lx * lx) ** 0.65
    upper = sm(-0.0004, 0.0004, top - Z) * sm(-0.0002, 0.0002, Z - lipline) * (np.abs(X) < 0.0255)
    lower = sm(-0.0004, 0.0004, lipline - Z) * sm(-0.0004, 0.0004, Z - bot) * (np.abs(X) < 0.023)
    over((0.8, 0.42, 0.4), 0.8 * upper)
    over((0.88, 0.5, 0.45), 0.8 * lower)
    over((1.0, 0.78, 0.72), 0.35 * (1 - sm(0.0008, 0.003, np.hypot(X - 0.003, (Z - lipline + 0.0038) * 1.5))) * lower)
    over((0.46, 0.2, 0.22), line(Z - lipline, 0.001) * sm(0.027, 0.023, np.abs(X)))
    over((0.78, 0.54, 0.54), 0.2 * line(Z - bot + 0.0016, 0.0016) * (np.abs(X) < 0.016))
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


def clump(verts, faces, pts, W, Hh, out_hint=None, ring=14, start=0.0, blunt=False):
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
        if blunt == 'cut':
            end, eh = (1 - t ** 12) ** 0.5, (1 - 0.5 * t) * (1 - t ** 12) ** 0.5
        elif blunt == 'soft':
            end, eh = (1 - t ** 2.4) ** 0.8, (1 - t ** 2.4) ** 0.6
        elif blunt:
            end, eh = (1 - t ** 3) ** 0.55, (1 - t ** 3) ** 0.5
        else:
            end, eh = (1 - t) ** 0.85, (1 - t) ** 0.6
        w = W * grow * end + 0.0005
        h = Hh * grow * eh + 0.0004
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



def loft_mesh(name, rings, closed=True):
    n = len(rings[0]); verts = [p for r in rings for p in r]; faces = []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = link(bpy.data.objects.new(name, me)); smooth_shade(ob)
    return ob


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


import json
# (the ground under the heels of her boots: she is built on her bare soles and lifted onto her heels at the end)
FLOOR = -0.045
# (what swings, as it is made: each side lock's first point, its count of points over her skull and below her jaw, its
# points from her jaw down; and the skirt's breadth down its length)
SIDE_LOCKS, SKIRT_PROF, SKIRT_CY = [], [], [0.0]
NSK, SK_LV = 16, [0.93, 0.77, 0.62, 0.46, 0.3]
# (the cape: its chains round her, how far down it each joint is (0 at her neck, 1 at its hem); and its shape, kept)
NCP, CP_LV, CAPE = 12, [0.28, 0.52, 0.76, 1.0], {}
RING = 14


HAIR_L, DYE_L, DYE2_L = np.array(C['hair']), np.array(C['dye']), np.array(C['dyeS'])


def clump_d(verts, faces, cols, pts, W, Hh, dye=None, out_hint=None, ring=14, start=0.0, blunt=False):
    """A lock (as clump), each of its points given its colour: white, and from `dye` of the way along it turning red,
    softly, and deeper red to its end."""
    n = len(pts)
    clump(verts, faces, pts, W, Hh, out_hint=out_hint, ring=ring, start=start, blunt=blunt)

    def col(t):
        if dye is None:
            return (*HAIR_L, 1.0)
        k = float(sm(dye - 0.1, dye + 0.1, t)); deep = 0.5 * float(sm(dye + 0.1, 1.0, t))
        return (*(HAIR_L * (1 - k) + (DYE_L * (1 - deep) + DYE2_L * deep) * k), 1.0)
    for i in range(n):
        cols.extend([col(i / (n - 1))] * ring)
    cols.append(col(0.0)); cols.append(col(1.0))


# ================================================================== her hair: white, its lengths dyed red; a straight fringe, long waved locks either side
def hair_base(name):
    mb = bpy.data.metaballs.new(name); mb.resolution = 0.0028; mb.render_resolution = 0.0028; mb.threshold = 0.6
    ob = link(bpy.data.objects.new(name + ' mb', mb))

    def el(c, axes, neg=False, stiff=2.0):
        e = mb.elements.new(type='ELLIPSOID'); r = max(axes)
        e.co = c; e.radius = r * K_MB; e.size_x, e.size_y, e.size_z = (a / r for a in axes); e.use_negative = neg; e.stiffness = stiff
    H = HEAD_C
    el(H + Vector((0, 0.0, 0.004)), (HR[0] * 1.0, HR[1] * 0.97, HR[2] * 1.0), stiff=2.6)
    el(H + Vector((0, 0.026, -0.032)), (0.062, 0.054, 0.055), stiff=2.6)
    # (her face cut out of it, deep; her ears; the nape of her neck)
    el(H + Vector((0, -0.085, -0.03)), (0.074, 0.075, 0.075), neg=True, stiff=3.0)
    el(H + Vector((0, -0.11, 0.025)), (0.06, 0.05, 0.03), neg=True, stiff=3.0)
    for k in (1, -1):
        el(H + Vector((0.09 * k, 0.012, -0.024)), (0.012, 0.014, 0.02), neg=True, stiff=3.0)
    el(H + Vector((0, 0.04, -0.13)), (0.055, 0.05, 0.04), neg=True, stiff=3.0)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    out = link(bpy.data.objects.new(name, me))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    ls = out.modifiers.new('Smooth', 'LAPLACIANSMOOTH'); ls.lambda_factor = 0.5; ls.iterations = 4; ls.use_volume_preserve = True
    rm = out.modifiers.new('Even', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0028
    apply_all(out)
    smooth_shade(out)
    return out


def make_hair(prefix):
    H = HEAD_C
    base = hair_base(prefix + ' base')
    V_, F_, C_ = [], [], []
    P = lambda x, y, z: H + Vector((x, y, z))
    rng = np.random.default_rng(5)
    # (the fringe: broad locks laid side by side and over one another, straight down from her crown over her brow and
    # cut level above her brows, a little longer toward her temples; a few fine strands in it)
    FZ = 0.031
    for i, x in enumerate(np.linspace(-0.066, 0.066, 13)):
        u = x / 0.08
        ang = math.radians(u * 60)
        d0 = Vector((math.sin(ang) * 0.6, -0.42, 0.72))
        yf = -0.0847 * math.sqrt(max(0.06, 1 - u * u)) - 0.015 - (0.0025 if i % 2 else 0.0)
        tip = P(x * 1.04, yf, FZ + rng.uniform(-0.0015, 0.0015) - 0.006 * u * u)
        clump_d(V_, F_, C_, lock_path(d0, tip, lift=1.09, n=28), 0.034 * rng.uniform(0.92, 1.08), 0.0065, out_hint=Vector((0, -1, 0.1)), blunt='cut')
    for x in (-0.034, 0.012, 0.047):
        d0 = Vector((x * 6, -0.45, 0.75))
        tip = P(x + rng.uniform(-0.004, 0.004), -0.0847 * math.sqrt(max(0.06, 1 - (x / 0.08) ** 2)) - 0.019, FZ + 0.002)
        clump_d(V_, F_, C_, lock_path(d0, tip, lift=1.1, n=28), 0.008, 0.0035, out_hint=Vector((0, -1, 0.1)), blunt='soft')
    # (either side: locks from her temples down before her ears, past her jaw, to lie on her breast: broad ones and
    # fine ones, none the same length, each waved a little its own way, their lengths turning red)
    for k in (1, -1):
        for (az, el_, jx, jy, ex_, ey_, ez_, W, Hh, amp, waves) in [
            (62, 52, 0.078, -0.082, 0.072, -0.114, -0.225, 0.03, 0.011, 0.006, 1.3),
            (72, 44, 0.088, -0.066, 0.092, -0.114, -0.262, 0.036, 0.012, 0.008, 1.5),
            (84, 36, 0.096, -0.048, 0.108, -0.112, -0.285, 0.04, 0.013, 0.009, 1.6),
            (96, 28, 0.1, -0.034, 0.12, -0.1, -0.262, 0.04, 0.013, 0.008, 1.4),
            (104, 24, 0.102, -0.024, 0.127, -0.076, -0.208, 0.034, 0.012, 0.006, 1.2),
            (66, 48, 0.083, -0.076, 0.083, -0.116, -0.2, 0.012, 0.006, 0.005, 1.8),
            (90, 32, 0.099, -0.04, 0.114, -0.114, -0.3, 0.014, 0.006, 0.006, 1.7),
        ]:
            a_, e_ = math.radians(az), math.radians(el_)
            d0 = Vector((k * math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_)))
            jaw = P(k * jx, jy, -0.07)
            top = lock_path(d0, jaw, lift=1.09, n=22)
            end = P(k * ex_ * rng.uniform(0.97, 1.03), ey_, ez_ * rng.uniform(0.94, 1.05))
            ph = rng.uniform(0, 6.28); hang = []
            for i in range(1, 29):
                t = i / 28
                pt = jaw.lerp(end, t)
                pt += Vector((k * amp * math.sin(2 * math.pi * waves * t + ph) * t ** 0.6, 0.6 * amp * math.cos(2 * math.pi * waves * t + ph) * t, 0))
                # (its end turned in a little toward her)
                pt += Vector((-k * 0.012 * max(0.0, t - 0.75) ** 1.5 * 8, 0, 0))
                hang.append(pt)
            v0 = len(V_)
            clump_d(V_, F_, C_, top + hang, W * rng.uniform(0.9, 1.1), Hh, dye=0.66 + rng.uniform(-0.06, 0.06), out_hint=Vector((0.5 * k, -0.6, 0)), start=0.15, blunt='soft', ring=RING)
            SIDE_LOCKS.append((v0, len(top), len(hang), [q.copy() for q in [top[-1]] + hang], k))
    # (over the top and back, under the hood: locks down to the nape)
    for th in np.linspace(110, 250, 9):
        a_ = math.radians(th)
        d0 = Vector((math.sin(a_) * 0.5, -math.cos(a_) * 0.5, 0.8))
        tip = P(math.sin(a_) * 0.06, 0.05 + 0.015 * abs(math.cos(a_)), -0.08)
        clump_d(V_, F_, C_, lock_path(d0, tip, lift=1.09, n=28), 0.05, 0.01)
    me = bpy.data.meshes.new(prefix + ' locks'); me.from_pydata(V_, [], F_); me.update()
    assert len(C_) == len(V_), (len(C_), len(V_))
    at = me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.array(C_, dtype=np.float32).ravel())
    locks = link(bpy.data.objects.new(prefix + ' locks', me))
    sub = locks.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    smooth_shade(locks)
    return [base, locks]


# ================================================================== what she wears: a robe, black and ashen, red at its hem; a hood over the back of her head
def orient_out(ob, center):
    """Its faces turned to face away from `center(face centre)`."""
    me = ob.data
    s = 0.0
    for p in me.polygons:
        s += p.normal.dot(p.center - center(p.center))
    if s < 0:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.update()


def paint(ob, colfn):
    """A colour on each of its points, `colfn(co) -> (r, g, b)` (linear), in the 'Dye' attribute."""
    me = ob.data
    at = me.color_attributes.get('Dye') or me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT')
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    cols = np.array([(*colfn(c), 1.0) for c in co], dtype=np.float32)
    at.data.foreach_set('color', cols.ravel())


def toon_attr(name, attr, shade=(0.45, 0.42, 0.5), spec=0.0, rim=0.12):
    """A toon stuff whose colour is read from the attribute `attr` on its points."""
    m = toon(name, (1, 1, 1), shade, spec=spec, rim=rim)
    nt = m.node_tree
    ramp = next(n for n in nt.nodes if n.type == 'VALTORGB' and n.color_ramp.interpolation == 'EASE')
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = attr
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
    links = [l for l in nt.links if l.from_node == ramp]
    targets = [l.to_socket for l in links]
    for l in links:
        nt.links.remove(l)
    nt.links.new(at.outputs['Color'], mul.inputs['A']); nt.links.new(ramp.outputs['Color'], mul.inputs['B'])
    for ts in targets:
        nt.links.new(mul.outputs['Result'], ts)
    return m


BLACK_L = np.array(srgb('#141217')); ASH_L = np.array(srgb('#6d6772')); ASH2_L = np.array(srgb('#a49eaa')); RED_L = np.array(srgb('#a3162a')); RED2_L = np.array(srgb('#e0353f'))


def robe_colour(s, a, z=0.0):
    """Down the robe (s from 0 at the waist to 1 at the hem, a round it): black, then ash drifting up into it unevenly,
    then red, rising in tongues from the hem."""
    n1 = 0.5 + 0.3 * math.sin(3 * a + 5 * z + 1.0) + 0.2 * math.sin(7 * a - 8 * z + 2.3)
    n2 = 0.5 + 0.5 * math.sin(11 * a + 1.7 * math.sin(4 * a + 9 * z))
    ash_w = float(sm(0.2 + 0.12 * n1, 0.5 + 0.12 * n1, s)) * (0.75 + 0.25 * n2)
    c = BLACK_L * (1 - ash_w) + (ASH_L * (1 - 0.4 * n2) + ASH2_L * 0.4 * n2) * ash_w
    red_w = float(sm(0.6 + 0.14 * (n1 - 0.5), 0.9, s))
    r = RED_L * (1 - float(sm(0.85, 1.0, s))) + RED2_L * float(sm(0.85, 1.0, s))
    return tuple(c * (1 - red_w) + r * red_w)


def make_hood(name):
    """A deep hood: over her crown and the back of her head, drawn forward past her brow, its front drooping to the
    level of her eyes and hiding them; its sides hanging open either side of her face, wide enough for her hair to fall
    out between them; behind, gathered in toward her nape and down onto her cape."""
    H = HEAD_C
    ZB = -0.17
    rows = []
    for v in np.linspace(0, 1, 76):
        sv = math.sin(math.pi * v); y = 0.002 - 0.13 * math.cos(math.pi * v)
        if v < 0.5:
            f, ztop, hz = 1 - 0.1 * (1 - sv), 0.12 - 0.124 * (1 - sv) ** 1.3, 0.108 - 0.045 * (1 - sv)
        else:
            f, ztop, hz = sv, 0.012 + 0.108 * sv, 0.108 * sv
        wx, zc = 0.114 * f, ztop - hz
        # (where its side ends below: a little wider than it is above; behind, drawn in toward her nape)
        bx, by = wx * 1.15, (y * 0.62 if v < 0.5 else 0.006 + (y - 0.006) * (0.62 - 0.34 * float(sm(0.5, 0.8, v))))
        row = []
        for j in range(97):
            t = -1 + 2 * j / 96; sg = 1.0 if t >= 0 else -1.0
            if abs(t) <= 0.55:
                th = t / 0.55 * math.pi / 2
                row.append(tuple(H + Vector((wx * math.sin(th), y, zc + hz * math.cos(th)))))
            else:
                d = (abs(t) - 0.55) / 0.45; e = d * d * (3 - 2 * d)
                bulge = 0.012 * math.sin(math.pi * d) + 0.005 * d * math.sin(17 * sg * (1 - v) * math.pi)
                rad = Vector((sg * wx, y - 0.002, 0)); rad = rad.normalized() if rad.length > 1e-6 else Vector((0, 1, 0))
                row.append(tuple(H + Vector((sg * (wx + (bx - wx) * e), y + (by - y) * e, zc + (ZB - zc) * d)) + rad * bulge))
        rows.append(row)
    ob = loft_mesh(name, rows, closed=False)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(ob.data); bm.free(); ob.data.update()
    orient_out(ob, lambda c: Vector((H.x, H.y + 0.01, min(c.z, H.z))))
    smooth_shade(ob)
    # (black, ashen along its brim and its hem)
    def col(c):
        q = Vector(c) - H
        w = max(float(sm(-0.112, -0.127, q.y)), float(sm(ZB + 0.03, ZB + 0.004, q.z))) * 0.8
        return tuple(BLACK_L * (1 - w) + ASH_L * w)
    paint(ob, col)
    sol = ob.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.0025; sol.offset = 1
    ob.modifiers.new('Sub', 'SUBSURF').levels = 1
    return ob


def make_cape(name, body):
    """A cape, a long veil of the hood's cloth: from the base of her neck over her shoulders and her upper arms, to her
    breast before, above her elbows at her sides, and down her back to her waist; lying on her as she is made, in soft
    folds toward its hem; black, ashen at the hem."""
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    Zt, Zb, cy = 1.398, 1.03, 0.012
    prof, rx, f, b = [], 0.0, 0.0, 0.0
    for z in np.linspace(Zt, Zb, 80):
        sl = P[np.abs(P[:, 2] - z) < 0.01]
        # (over her arms as they hang, not as they are made, out from her)
        rx = min(max(rx, np.abs(sl[:, 0]).max() + 0.014), 0.205 + 0.32 * max(0.0, 1.27 - z)); f = max(f, cy - sl[:, 1].min() + 0.014); b = max(b, sl[:, 1].max() - cy + 0.014)
        prof.append((z, rx, f, b))
    prof = np.array(prof)
    for c_ in range(1, 4):
        prof[:, c_] = np.convolve(np.pad(prof[:, c_], 3, mode='edge'), np.ones(7) / 7, mode='valid')
    zs = prof[::-1, 0]
    at = lambda z: tuple(float(np.interp(z, zs, prof[::-1, c_])) for c_ in (1, 2, 3))
    hem = lambda a: 1.14 + 0.075 * math.cos(a) - 0.015 * math.cos(a) ** 2 - 0.006 * math.sin(5 * a + 1.0)
    def pt(a, s_, fold=1.0, inset=1.0):
        sa, ca = math.sin(a), math.cos(a)
        z = Zt - s_ * (Zt - hem(a))
        rx, f, b = at(z)
        return Vector((math.copysign(abs(sa) ** 0.82, sa) * rx * fold * inset, cy - math.copysign(abs(ca) ** 0.82, ca) * (f if ca > 0 else b) * fold * inset, z))
    CAPE.update(Zt=Zt, cy=cy, hem=hem, pt=lambda a, s_: pt(a, s_, inset=0.97))
    rows = []
    for i in range(64):
        s_ = i / 63; sq = s_ ** 1.5
        row = []
        for j in range(180):
            a = 2 * math.pi * j / 180
            row.append(tuple(pt(a, s_, fold=1 + 0.04 * sq * (0.6 * math.sin(9 * a + 0.7) + 0.4 * math.sin(14 * a + 2.0)))))
        rows.append(row)
    ob = loft_mesh(name, rows)
    orient_out(ob, lambda c: Vector((0, cy, c.z)))
    def col(c):
        a = math.atan2(c[0], cy - c[1]); sq = (Zt - c[2]) / (Zt - hem(a))
        w = float(sm(0.5 + 0.12 * math.sin(5 * a + 1.3), 1.0, sq)) * 0.8
        return tuple(BLACK_L * (1 - w) + ASH_L * w)
    paint(ob, col)
    sol = ob.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.003; sol.offset = 1
    ob.modifiers.new('Sub', 'SUBSURF').levels = 1
    return ob


def boots(prefix, body):
    """Boots to her calf, in black leather: high heeled, the foot arched down to the ball and a pointed toe; a thin sole;
    a slender heel; a zip up the inside; a strap round the ankle with a small gold buckle; a band at the top."""
    out = {}
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    RA = np.linspace(0, 2 * math.pi, 40, endpoint=False)
    for k in (1, -1):
        cx = ANK.x * k
        # (the line of the sole, heel to toe: high under the heel, down through the arch to the ball, nearly flat after)
        def zs(t):
            if t < 0.22:
                return FLOOR + 0.078
            if t < 0.68:
                u = (t - 0.22) / 0.46
                return FLOOR + 0.078 - 0.07 * (u * u * (3 - 2 * u))
            return FLOOR + 0.008 + 0.007 * ((t - 0.68) / 0.32) ** 2
        ys = lambda t: 0.05 - 0.19 * t
        def wd(t):
            w = 0.026 + 0.007 * math.sin(math.pi * min(1.0, t / 0.72)) ** 0.7
            return w * ((1 - ((t - 0.72) / 0.28) ** 1.5) * 0.88 + 0.12 if t > 0.72 else 1.0)
        def ht(t):
            h = 0.074 - 0.028 * min(1.0, t / 0.45) - 0.026 * max(0.0, (t - 0.45) / 0.55) ** 0.8
            return h * (1 - 0.65 * max(0.0, (t - 0.85) / 0.15))
        def ring_at(y, z0, w, h, s=1.0):
            out_r = []
            for a in RA:
                sa, ca = math.sin(a), math.cos(a)
                sx = math.copysign(abs(sa) ** 0.75, sa)
                out_r.append((cx + sx * w * s, y, z0 + h * s * (0.5 - 0.5 * ca) + h * (1 - s) * 0.4))
            return out_r
        rings = [ring_at(ys(0) + d, zs(0), wd(0), ht(0), sc_) for d, sc_ in ((0.016, 0.08), (0.013, 0.55), (0.008, 0.85))]
        rings += [ring_at(ys(t), zs(t), wd(t), ht(t)) for t in np.linspace(0, 1, 48)]
        rings.append(ring_at(ys(1) - 0.003, zs(1) + 0.004, wd(1) * 0.3, ht(1) * 0.3, 0.4))
        foot = loft_mesh(f'{prefix} boot{k}', rings)
        orient_out(foot, lambda c: Vector((cx, c.y, c.z - 0.01)))
        foot.modifiers.new('Sub', 'SUBSURF').levels = 2
        out[f'boot{k}'] = foot
        # (the shaft: round her leg as it is, up to her calf, a little off it)
        leg = P[(P[:, 0] * k > 0.015) & (np.abs(P[:, 0]) < 0.2)]
        prof = []
        for z in np.linspace(0.07, 0.31, 26):
            b = leg[np.abs(leg[:, 2] - z) < 0.01]
            prof.append((z, (b[:, 0].min() + b[:, 0].max()) / 2, (b[:, 1].min() + b[:, 1].max()) / 2, (b[:, 0].max() - b[:, 0].min()) / 2 + 0.006, (b[:, 1].max() - b[:, 1].min()) / 2 + 0.006))
        prof = np.array(prof)
        for c_ in range(1, 5):
            prof[:, c_] = np.convolve(np.pad(prof[:, c_], 2, mode='edge'), np.ones(5) / 5, mode='valid')
        rings = []
        for z, mx_, my_, rx_, ry_ in prof:
            rx_, ry_ = max(rx_, 0.03), max(ry_, 0.034)
            rings.append([(mx_ + math.sin(a) * rx_, my_ + math.cos(a) * ry_, z) for a in RA])
        shaft = loft_mesh(f'{prefix} shaft{k}', rings)
        orient_out(shaft, lambda c: Vector((cx, 0.008, c.z)))
        sol = shaft.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.0025; sol.offset = 1
        shaft.modifiers.new('Sub', 'SUBSURF').levels = 1
        out[f'shaft{k}'] = shaft
        zt, mxt, myt, rxt, ryt = prof[-1]
        out[f'cuff{k}'] = ring_tube(f'{prefix} cuff{k}', (mxt, myt, zt - 0.004), rxt + 0.003, ryt + 0.003, 0.0045)
        # (the zip, up the inner side)
        zp = [(mx_ - k * (rx_ + 0.0035), my_, z) for z, mx_, my_, rx_, ry_ in prof[2:-1]]
        out[f'zip{k}'] = curve_strip(f'{prefix} zip{k}', zp, 0.004, 0.0015)
        # (the strap round the ankle, its buckle on the outer side)
        z_a, mxa, mya, rxa, rya = prof[3]
        out[f'strap{k}'] = ring_tube(f'{prefix} strap{k}', (mxa, mya, z_a), rxa + 0.004, rya + 0.004, 0.0032, z_tilt=-0.25)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(mxa + k * (rxa + 0.007), mya, z_a))
        bk = bpy.context.active_object; bk.name = f'{prefix} buckle{k}'; bk.scale = (0.003, 0.014, 0.011)
        for c in bk.users_collection:
            c.objects.unlink(bk)
        link(bk); bv = bk.modifiers.new('Bevel', 'BEVEL'); bv.width = 0.0012; bv.segments = 2
        out[f'buckle{k}'] = bk
        # (the sole: a thin edge under the foot from the ball to the toe, and under the heel)
        srings = []
        for t in np.linspace(0.5, 1.0, 26):
            w = wd(t) * 1.07 + 0.0015; z0 = zs(t) - 0.003
            srings.append([(cx + math.copysign(abs(math.sin(a)) ** 0.4, math.sin(a)) * w, ys(t) - (0.004 if t > 0.99 else 0), z0 + 0.0035 * math.cos(a)) for a in RA])
        srings.insert(0, [(x, y + 0.002, z) for x, y, z in [(cx + (p[0] - cx) * 0.2, p[1], p[2]) for p in srings[0]]])
        srings.append([(cx + (p[0] - cx) * 0.15, p[1] - 0.002, p[2]) for p in srings[-1]])
        out[f'sole{k}'] = loft_mesh(f'{prefix} sole{k}', srings)
        # (the heel: slender, tapering to a small tip, set under the back of the heel and leaning a little back)
        hr = []
        for t in np.linspace(0, 1, 18):
            hw = 0.0125 * (1 - t) + 0.0042 * t; hd = 0.0145 * (1 - t) + 0.0048 * t
            yc = 0.038 + 0.008 * t - 0.004 * math.sin(math.pi * t); z = (FLOOR + 0.079) * (1 - t) + (FLOOR + 0.008) * t
            hr.append([(cx + math.sin(a) * hw, yc + math.cos(a) * hd, z) for a in RA[::2]])
        hr.append([(cx + (p[0] - cx) * 0.05, p[1], p[2] - 0.0005) for p in hr[-1]])
        heel = loft_mesh(f'{prefix} heel{k}', hr)
        orient_out(heel, lambda c: Vector((cx, 0.044, c.z)))
        out[f'heel{k}'] = heel
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.0055, depth=0.008, location=(cx, 0.046, FLOOR + 0.004))
        tp = bpy.context.active_object; tp.name = f'{prefix} tip{k}'; tp.scale = (0.85, 1.0, 1.0)
        for c in tp.users_collection:
            c.objects.unlink(tp)
        link(tp); out[f'tip{k}'] = tp
    return out


def dress_lize(body, prefix):
    out = {}
    # (the bodice and its sleeves: her skin from the waist up, arms and all, to her wrists; a high collar round her neck)
    cuts = [((0, 0, 1.432), (0, 0, 1))]
    for k in (1, -1):
        d = (WR - EL).normalized(); d = Vector((d.x * k, d.y, d.z))
        w = Vector((WR.x * k, WR.y, WR.z)) - d * 0.012
        cuts.append((tuple(w), tuple(d)))
    out['top'] = shell_of(body, prefix + ' top', lambda P: ((P[:, 2] > 0.99) & (P[:, 2] < 1.5)) | ((np.abs(P[:, 0]) > 0.2) & (P[:, 2] > 0.88)),
                          lambda P: 0.0042 + 0.0035 * sm(1.39, 1.43, P[:, 2]) + 0.004 * sm(1.0, 1.06, P[:, 2]) * sm(1.12, 1.06, P[:, 2]), 0.0016, cuts=cuts)
    lsm = out['top'].modifiers.new('Drape', 'LAPLACIANSMOOTH'); lsm.lambda_factor = 1.2; lsm.iterations = 6; lsm.use_volume_preserve = True; lsm.use_normalized = True; lsm.lambda_border = 0.0
    out['top'].modifiers.remove(out['top'].modifiers['Thick'])
    apply_all(out['top'])
    sol = out['top'].modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.0016; sol.offset = 1
    # (her skin under the robe not drawn: it cannot then show through where she bends)
    vg = body.vertex_groups.new(name='Covered')
    hid = [v.index for v in body.data.vertices if v.co.z < 1.415]
    vg.add(hid, 1.0, 'REPLACE')
    mk = body.modifiers.new('Covered', 'MASK'); mk.vertex_group = 'Covered'; mk.invert_vertex_group = True
    # (the skirt of the robe: from her waist, flaring below her hips, to her calves, folded in long pleats)
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    legs = P[(arm_mask(P) > 0.06) & (np.abs(P[:, 0]) < 0.24)]
    Z0, Z1 = 1.075, 0.3
    rows, rx, ry, cy = [], 0.0, 0.0, None
    for i, z in enumerate(np.linspace(Z0, Z1, 96)):
        b = legs[np.abs(legs[:, 2] - z) < 0.012]
        if len(b):
            ex_ = np.abs(b[:, 0]).max() + 0.014
            ymin, ymax = b[:, 1].min() - 0.014, b[:, 1].max() + 0.014
            if cy is None:
                cy = (ymin + ymax) / 2
            rx = max(rx, ex_); ry = max(ry, ymax - cy, cy - ymin)
        s = (Z0 - z) / (Z0 - Z1)
        fl = 0.0 if z > 0.9 else (0.9 - z) * 0.13 + 0.03 * ((0.9 - z) / 0.6) ** 2
        SKIRT_PROF.append((z, rx + fl, ry + fl * 0.85))
        row = []
        for j in range(360):
            a = 2 * math.pi * j / 360
            pleat = 1 + (0.003 + 0.042 * s ** 1.2) * (0.5 * math.sin(7 * a + 1.3) + 0.3 * math.sin(12 * a + 0.5 + 0.9 * s) + 0.2 * math.sin(19 * a + 2.1 - 0.7 * s))
            row.append((math.sin(a) * (rx + fl) * pleat, cy - math.cos(a) * (ry + fl * 0.85) * pleat, z + 0.008 * s * s * math.sin(5 * a + 0.8)))
        rows.append(row)
    SKIRT_CY[0] = cy
    sk = loft_mesh(prefix + ' skirt', rows)
    orient_out(sk, lambda c: Vector((0, cy, c.z)))
    paint(sk, lambda c: robe_colour((Z0 - c[2]) / (Z0 - Z1), math.atan2(c[0], cy - c[1]), c[2]))
    sol = sk.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.002; sol.offset = 1
    out['skirt'] = sk
    # (a sash at her waist)
    w0 = rows[0]
    out['sash'] = ring_tube(prefix + ' sash', (0, cy, 1.055), max(abs(p[0]) for p in w0) + 0.002, max(abs(p[1] - cy) for p in w0) + 0.002, 0.007)
    # (black tights under it, to her waist)
    out['tights'] = shell_of(body, prefix + ' tights', lambda P: (P[:, 2] < 1.0) & (arm_mask(P) > 0.06) & (np.abs(P[:, 0]) < 0.2), lambda P: 0.0022 + 0 * P[:, 2], 0.001, cuts=[((0, 0, 0.98), (0, 0, 1)), ((0, 0, 0.17), (0, 0, -1))])
    out.update(boots(prefix, body))
    # (at her throat, on the collar: a small gold charm, a cross of two bars, hung from a ring)
    out['cape'] = make_cape(prefix + ' cape', body); bpy.context.view_layer.update()
    hit, loc, nrm, _ = out['cape'].ray_cast(Vector((0, -0.4, 1.368)), Vector((0, 1, 0)))
    c0 = (loc + nrm * 0.006) if hit else Vector((0, -0.07, 1.368))
    for i, sgn in enumerate((1, -1)):
        out[f'pendant{i}'] = curve_strip(f'{prefix} pendant{i}', [tuple(c0 + Vector((-0.007 * sgn, -0.001, 0.009))), tuple(c0 + Vector((0, -0.0015, 0))), tuple(c0 + Vector((0.007 * sgn, -0.001, -0.01)))], 0.0042, 0.0028)
    out['bail'] = ring_tube(prefix + ' bail', tuple(c0 + Vector((0, 0.0, 0.012))), 0.0028, 0.0028, 0.0008)
    out['bail'].rotation_euler = (math.radians(90), 0, 0)
    out['hood'] = make_hood(prefix + ' hood')
    return out


def pose_lize(arm):
    """Standing at ease: her arms loose at her sides, the elbows a little bent and back, the hands forward of her hips,
    not the same either side; her head a little on one side and down, looking out."""
    turn(arm, 'pelvis', 0, 0, -2)
    turn(arm, 'spine', 1, 0, 1)
    turn(arm, 'chest', 2, 0, 2)
    turn(arm, 'neck', 3, 0, -3)
    turn(arm, 'head', 7, -6, -6)
    L_up, L_fo = (EL - SH).length, (WR - EL).length
    for S_, k, tgt in (('L', 1, Vector((0.212, -0.058, 0.882))), ('R', -1, Vector((-0.224, -0.036, 0.875)))):
        S = arm.pose.bones[f'arm{S_}'].head.copy()
        e, w = two_bone(S, tgt, L_up, L_fo, Vector((0.12 * k, 1, 0)))
        aim(arm, f'arm{S_}', e); aim(arm, f'fore{S_}', w); aim(arm, f'hand{S_}', w + Vector((-0.012 * k, -0.02, -0.1)))


def add_springs(arm):
    """Chains of bones for what swings: each long lock of her hair below her jaw, and her skirt in strips round her. Each
    bone is marked with what it is ('hair' or 'cloth'), and the armature carries how each swings, for the game."""
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    made = []
    for li, (v0, nt, nh, pts, k) in enumerate(SIDE_LOCKS):
        P_ = [PIVOT @ p for p in pts]
        idx = [round(j * (len(P_) - 1) / 4) for j in range(5)]
        par = eb['head']
        for j in range(4):
            b = eb.new(f'hair{li}_{j}'); b.head = P_[idx[j]]; b.tail = P_[idx[j + 1]]; b.parent = par; b.use_connect = j > 0
            par = b; made.append((b.name, 'hair'))
    cy = SKIRT_CY[0]
    zz = [r[0] for r in SKIRT_PROF][::-1]; rxs = [r[1] for r in SKIRT_PROF][::-1]; rys = [r[2] for r in SKIRT_PROF][::-1]
    at = lambda a, z: Vector((math.sin(a) * float(np.interp(z, zz, rxs)) * 0.96, cy - math.cos(a) * float(np.interp(z, zz, rys)) * 0.96, z))
    for i in range(NSK):
        a = 2 * math.pi * i / NSK
        par = eb['pelvis']
        for j in range(4):
            b = eb.new(f'skirt{i}_{j}'); b.head = at(a, SK_LV[j]); b.tail = at(a, SK_LV[j + 1]); b.parent = par; b.use_connect = j > 0
            par = b; made.append((b.name, 'cloth'))
    for i in range(NCP):
        a = 2 * math.pi * i / NCP
        par = eb['chest']
        for j in range(3):
            b = eb.new(f'cape{i}_{j}'); b.head = CAPE['pt'](a, CP_LV[j]); b.tail = CAPE['pt'](a, CP_LV[j + 1]); b.parent = par; b.use_connect = j > 0
            par = b; made.append((b.name, 'cloth'))
    bpy.ops.object.mode_set(mode='OBJECT')
    for n, kind in made:
        arm.data.bones[n]['spring'] = kind
    # (hair: light and quick to come back; cloth: heavier, slower, falling more)
    arm.data['springs'] = json.dumps({'hair': {'stiffness': 0.55, 'drag': 0.35, 'gravity': 0.6, 'radius': 0.012},
                                      'cloth': {'stiffness': 0.28, 'drag': 0.6, 'gravity': 1.0, 'radius': 0.02}})


def put_weights(ob, W):
    """`W`: {group: (indices, weights)}, each written in a few batches."""
    for name, (idx, w) in W.items():
        g = ob.vertex_groups.get(name) or ob.vertex_groups.new(name=name)
        idx, w = np.asarray(idx), np.round(np.asarray(w) * 200).astype(int)
        for q in np.unique(w):
            if q > 0:
                g.add(idx[w == q].tolist(), q / 200, 'REPLACE')
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = ob.parent if ob.parent and ob.parent.type == 'ARMATURE' else ARM_[0]
    ob.modifiers.move(len(ob.modifiers) - 1, 0)


def weigh_locks(ob):
    """The locks: all carried by her head, but the long side locks below her jaw by their chains, softly from joint to joint."""
    n_v = len(ob.data.vertices)
    W = {}
    def add(g, i, w):
        W.setdefault(g, ([], []))[0].append(i); W[g][1].append(w)
    owner = {}
    for li, (v0, nt, nh, pts, k) in enumerate(SIDE_LOCKS):
        n = nt + nh
        for i in range(n * RING):
            owner[v0 + i] = (li, i // RING, nt, nh)
        owner[v0 + n * RING] = (li, 0, nt, nh); owner[v0 + n * RING + 1] = (li, n - 1, nt, nh)
    for vi in range(n_v):
        if vi not in owner:
            add('head', vi, 1.0); continue
        li, pi, nt, nh = owner[vi]
        sp = (pi - (nt - 1)) / nh
        if sp <= 0:
            add('head', vi, 1.0); continue
        x = min(sp * 4, 3.999); b = int(x); f = x - b
        if f < 0.35:
            t = 0.5 + f / 0.7
            add(f'hair{li}_{b}', vi, t); add(f'hair{li}_{b - 1}' if b > 0 else 'head', vi, 1 - t)
        else:
            add(f'hair{li}_{b}', vi, 1.0)
    put_weights(ob, W)


def weigh_skirt(ob):
    """The skirt: at the waist carried by her hips; below them by the two chains either side of each point, softly from
    joint to joint down their length."""
    me = ob.data
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    cy = SKIRT_CY[0]
    W = {}
    def add(g, i, w):
        if w > 0.004:
            W.setdefault(g, ([], []))[0].append(i); W[g][1].append(w)
    for vi, (x, y, z) in enumerate(co):
        hip = float(sm(0.885, 0.935, z))
        if hip > 0:
            add('pelvis', vi, hip)
        if hip >= 1:
            continue
        a = math.atan2(x, cy - y) % (2 * math.pi)
        fi = a / (2 * math.pi) * NSK; i0 = int(fi) % NSK; i1 = (i0 + 1) % NSK; fa = fi - int(fi)
        j = 0
        while j < 3 and z < SK_LV[j + 1]:
            j += 1
        f = min(1.0, max(0.0, (SK_LV[j] - z) / (SK_LV[j] - SK_LV[j + 1])))
        along = [(j, 1.0)]
        if f < 0.3 and j > 0:
            t = 0.5 + f / 0.6; along = [(j, t), (j - 1, 1 - t)]
        for ci, wa in ((i0, 1 - fa), (i1, fa)):
            for jj, wj in along:
                add(f'skirt{ci}_{jj}', vi, (1 - hip) * wa * wj)
    put_weights(ob, W)


def weigh_cape(ob):
    """The cape: round her neck and over her shoulders carried by her chest and, toward her shoulders, a little by her
    collarbones; below that by the two chains either side of each point, softly from joint to joint."""
    me = ob.data
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    Zt, cy, hem = CAPE['Zt'], CAPE['cy'], CAPE['hem']
    W = {}
    def add(g, i, w):
        if w > 0.004:
            W.setdefault(g, ([], []))[0].append(i); W[g][1].append(w)
    for vi, (x, y, z) in enumerate(co):
        a = math.atan2(x, cy - y) % (2 * math.pi)
        sv = min(1.0, max(0.0, (Zt - z) / (Zt - hem(a))))
        cw = float(sm(0.24, 0.42, sv)); wc = 0.55 * float(sm(0.07, 0.17, abs(x)))
        add('chest', vi, (1 - cw) * (1 - wc)); add('clavL' if x >= 0 else 'clavR', vi, (1 - cw) * wc)
        if cw <= 0:
            continue
        fi = a / (2 * math.pi) * NCP; i0 = int(fi) % NCP; i1 = (i0 + 1) % NCP; fa = fi - int(fi)
        j = 0
        while j < 2 and sv > CP_LV[j + 1]:
            j += 1
        f = min(1.0, max(0.0, (sv - CP_LV[j]) / (CP_LV[j + 1] - CP_LV[j])))
        along = [(j, 1.0)]
        if f < 0.3 and j > 0:
            t = 0.5 + f / 0.6; along = [(j, t), (j - 1, 1 - t)]
        for ci, wa in ((i0, 1 - fa), (i1, fa)):
            for jj, wj in along:
                add(f'cape{ci}_{jj}', vi, cw * wa * wj)
    put_weights(ob, W)


ARM_ = [None]


def rig(objs, prefix, x0, posefn):
    arm = make_rig(prefix + ' rig', x0); ARM_[0] = arm
    add_springs(arm)
    RIGID = {'head': 'head', 'hair': 'head', 'hood': 'head', 'pendant': 'chest', 'bail': 'chest'}
    for ob in objs:
        if ob.type != 'MESH':
            continue
        nm = ob.name.split(' ', 2)[-1]
        if nm.endswith('locks') or nm in ('skirt', 'cape'):
            loc = ob.matrix_world.copy()
            ob.data.transform(Matrix.Translation((-x0, 0, 0)) @ loc)
            ob.matrix_world = Matrix.Translation((x0, 0, 0))
            (weigh_locks if nm.endswith('locks') else weigh_skirt if nm == 'skirt' else weigh_cape)(ob)
            attach(ob, arm)
            continue
        b = next((v for k, v in RIGID.items() if k in nm), None)
        if b:
            attach(ob, arm, b)
        else:
            loc = ob.matrix_world.copy()
            if ob.data.users > 1:
                ob.data = ob.data.copy()
            ob.data.transform(Matrix.Translation((-x0, 0, 0)) @ loc)
            ob.matrix_world = Matrix.Translation((x0, 0, 0))
            weigh(ob, arm)
            attach(ob, arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    posefn(arm)
    bpy.ops.object.mode_set(mode='OBJECT')
    # (up onto her heels)
    arm.location.z = -FLOOR
    return arm


# ================================================================== build
FACE = face_image()
M = {
    'skin': toon('LZ skin', C['skin'], C['skinS'], rim=0.08, soft=True),
    'face': toon('LZ face', C['skin'], C['skinS'], rim=0.08, image=FACE, uv='Face', mask_attr='Front', soft=True),
}
body = make_body('LZ lize body'); body.data.materials.append(M['skin']); outline(body, 0.003)
headm = make_head('LZ lize head'); face_uv(headm); headm.data.materials.append(M['face']); outline(headm, 0.0025)
hands = make_hands('LZ lize hands'); hands.data.materials.append(M['skin']); outline(hands, 0.0014)
LIZE = [body, headm, hands]
if upto('hair'):
    M['hair'] = toon('LZ hair', C['hair'], C['hairS'], rim=0.12)
    M['hairD'] = toon_attr('LZ hair locks', 'Dye', shade=tuple(np.array(C['hairS']) / np.array(C['hair'])), rim=0.12)
    for h in make_hair('LZ lize hair'):
        h.data.materials.append(M['hairD'] if h.name.endswith('locks') else M['hair'])
        outline(h, 0.0009); LIZE.append(h)
if upto('clothes'):
    M.update({'black': toon('LZ black', C['black'], C['blackS'], rim=0.14), 'robe': toon_attr('LZ robe', 'Dye', rim=0.14),
              'tights': toon('LZ tights', C['tights'], C['tightsS'], spec=0.18, rim=0.2), 'boot': toon('LZ boots', C['boot'], C['bootS'], spec=0.45, rim=0.22),
              'gold': toon('LZ gold', C['gold'], C['goldS'], spec=0.6, rim=0.3), 'metal': toon('LZ metal', C['metal'], C['metalS'], spec=0.5, rim=0.25)})
    for k, ob in dress_lize(body, 'LZ lize').items():
        m = 'robe' if k in ('skirt', 'hood', 'cape') else 'tights' if k == 'tights' else 'gold' if k.startswith(('pendant', 'bail', 'buckle')) else 'metal' if k.startswith('zip') else 'black' if k.startswith(('sole', 'tip')) else 'boot' if k.startswith(('boot', 'shaft', 'heel', 'strap', 'cuff')) else 'black'
        ob.data.materials.append(M[m])
        if not k.startswith(('pendant', 'bail', 'zip', 'buckle', 'tip')):
            outline(ob, 0.002)
        LIZE.append(ob)
# (her head a little larger, as it is drawn: scaled about the top of her neck)
PIVOT = Matrix.Translation((0, 0.008, 1.432)) @ Matrix.Scale(1.1, 4) @ Matrix.Translation((0, -0.008, -1.462))
for o in LIZE:
    if any(w in o.name for w in ('head', 'hair', 'hood')):
        o.matrix_world = PIVOT @ o.matrix_world
if upto('all'):
    rig(LIZE, 'LZ lize', 0.0, pose_lize)

# ---------------------------------------------------------------- light, world, the eye
sc = bpy.context.scene
for e in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]:
    if 'EEVEE' in e:
        sc.render.engine = e; break
sc.view_settings.view_transform = 'Standard'
w = sc.world or bpy.data.worlds.new('World'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get('Background')
if bg:
    bg.inputs['Color'].default_value = (*srgb('#4a4060'), 1); bg.inputs['Strength'].default_value = 1
sun = bpy.data.objects.get('LZ sun') or link(bpy.data.objects.new('LZ sun', bpy.data.lights.new('LZ sun', 'SUN')))
sun.data.energy = 3; sun.rotation_euler = (math.radians(38), 0, math.radians(-50))
cam = sc.camera
if cam is None:
    cam = bpy.data.objects.new('LZ camera', bpy.data.cameras.new('LZ camera')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -3.4, 0.86); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.lens = 50
sc.render.resolution_x, sc.render.resolution_y = 1000, 1200
if upto('all'):
    meshes = [o for o in COL.objects if o.type == 'MESH']
    for o in meshes:
        if 'UVMap' not in o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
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
        if n.startswith('LZ '):
            parts = n[3:].split(' ')
            rest = '_'.join(w.capitalize() for w in parts[1:]) or 'Main'
            o.name = 'ARM_Lize' if o.type == 'ARMATURE' else ('LGT_Lize_' + rest if o.type == 'LIGHT' else f'SM_Lize_{rest}')
    for m in bpy.data.materials:
        if m.name.startswith('LZ '):
            m.name = 'MAT_Lize_' + '_'.join(w.capitalize() for w in m.name[3:].split(' '))
print('built to', SECTION, len(COL.objects), 'objects')
