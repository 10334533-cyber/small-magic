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
    if o.name.startswith(('Reze', 'RZ ')) or o.name == 'Cube':
        bpy.data.objects.remove(o, do_unlink=True)
for coll in [bpy.data.meshes, bpy.data.curves, bpy.data.armatures, bpy.data.materials, bpy.data.images]:
    for b in list(coll):
        if b.users == 0:
            coll.remove(b)
COL = bpy.data.collections.get('Reze') or bpy.data.collections.new('Reze')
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
    a.position, b.position = (0.08, 0.16) if soft else (0.3, 0.36)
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
        a14 = N('ShaderNodeMath'); a14.operation = 'MULTIPLY'; a14.inputs[1].default_value = 24; L(ang.outputs[0], a14.inputs[0])
        sn = N('ShaderNodeMath'); sn.operation = 'SINE'; L(a14.outputs[0], sn.inputs[0])
        wob = N('ShaderNodeMath'); wob.operation = 'MULTIPLY_ADD'; wob.inputs[1].default_value = 0.0035; wob.inputs[2].default_value = ring; L(sn.outputs[0], wob.inputs[0])
        dz = N('ShaderNodeMath'); dz.operation = 'SUBTRACT'; L(sep.outputs['Z'], dz.inputs[0]); L(wob.outputs[0], dz.inputs[1])
        ab = N('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L(dz.outputs[0], ab.inputs[0])
        band = N('ShaderNodeMapRange'); band.inputs['From Min'].default_value = 0.003; band.inputs['From Max'].default_value = 0.008; band.inputs['To Min'].default_value = 0.32; band.inputs['To Max'].default_value = 0.0; band.clamp = True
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
    smooth_shade(body)
    return body


# ================================================================== the head: a face drawn as hers is, round above, coming to a small chin
HEAD_C = Vector((0, 0.008, 1.548))
HR = (0.08, 0.088, 0.096)


def make_head(name):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=72, ring_count=54, radius=1, location=(0, 0, 0))
    ob = bpy.context.active_object; ob.name = name
    for c in ob.users_collection:
        c.objects.unlink(ob)
    link(ob)
    co = np.array([v.co[:] for v in ob.data.vertices])
    ux, uy, uz = co[:, 0], co[:, 1], co[:, 2]
    x, y, z = ux * HR[0], uy * HR[1], uz * HR[2]
    low = np.clip(-uz, 0, 1)
    front = np.clip(-uy, 0, 1)
    # (the jaw: straight lines in from the cheeks to a small chin, a little forward)
    x *= 1 - 0.4 * low ** 1.25
    y = y * (1 - 0.3 * low * (uy > 0)) - 0.016 * low ** 2.4 * front
    z += 0.008 * low ** 2
    # (the face flatter than the skull; the cheeks a little full under the eyes)
    y = np.where(uy < 0, y * (0.86 + 0.1 * low), y * 1.04)
    x *= 1 + 0.03 * gauss((uz + 0.25) ** 2, 0.18) * front
    # (a small nose, barely)
    y -= 0.0035 * gauss(ux ** 2 * 4 + (uz + 0.12) ** 2, 0.06) * front ** 4
    # (the back of the skull full and round)
    y += 0.008 * np.clip(uy, 0, 1) ** 2 * np.clip(uz + 0.3, 0, 1)
    co = np.stack([x, y, z], 1) + np.array(HEAD_C)
    for v, p in zip(ob.data.vertices, co):
        v.co = p
    ob.data.update()
    smooth_shade(ob)
    sub = ob.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    return ob


# ================================================================== her face, painted (projected from before her)
FX, FZ0, FS, NPX = 0.07, 1.455, 0.14, 2048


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
    ex, ez = np.abs(X) - 0.0305, Z - 1.533
    # --- the eye: its upper lid low and nearly straight, sloping a little down outward (her sleepy look); below, a curve ---
    up = 0.0098 - 19 * (ex + 0.002) ** 2 - 0.13 * ex
    lo = -0.0108 + 17 * ex * ex + 0.085 * ex
    span = sm(-0.0185, -0.0165, ex) * sm(0.0215, 0.019, ex)
    inside = sm(-0.0006, 0.0006, up - ez) * sm(-0.0006, 0.0006, ez - lo) * span
    over((0.97, 0.96, 0.99), inside)
    over((0.78, 0.74, 0.86), inside * sm(-0.004, 0.0, ez - up + 0.004))
    # --- the iris: tall, green, cut by the lid; dark under it, light at the bottom; a dark rim; the pupil; two lights ---
    ix, iz = (ex + 0.0006) / 0.0108, (ez + 0.0004) / 0.0132
    ir = np.hypot(ix, iz)
    iris = (1 - sm(0.92, 1.0, ir)) * inside
    g = sm(0.6, -0.9, iz)[..., None]
    grad = np.array([0.08, 0.32, 0.2]) * (1 - g) + np.array([0.5, 0.9, 0.6]) * g
    over(grad, iris)
    over((0.05, 0.2, 0.12), iris * np.clip(sm(0.72, 0.98, ir) * 0.8 + sm(-0.0045, 0.0, ez - up + 0.0045) * 0.75, 0, 1))
    over((0.02, 0.06, 0.04), (1 - sm(0.3, 0.42, np.hypot(ix * 1.1, iz))) * inside)
    over((0.62, 0.95, 0.72), iris * (1 - sm(0.12, 0.3, np.hypot(ix * 0.7, iz + 0.62))) * 0.6)
    over((1, 1, 1), (1 - sm(0.12, 0.2, np.hypot(ix - 0.3, iz - 0.25))) * inside)
    over((1, 1, 1), 0.75 * (1 - sm(0.06, 0.1, np.hypot(ix + 0.35, iz + 0.45))) * inside)
    # --- the lashes: a heavy dark line along the upper lid, thickest outward and run on past the corner in a flick ---
    w_up = 0.0013 + 0.0019 * sm(-0.016, 0.016, ex)
    lid = line(ez - up - w_up * 0.3, w_up) * (ex > -0.0195) * (ex < 0.0225)
    # (the lashes run on past the outer corner and down a little, following the lid)
    flick = line(ez - (up + 0.0008) + (ex - 0.02) * 0.35, 0.0018) * (ex > 0.019) * (ex < 0.0265)
    over((0.12, 0.06, 0.1), np.maximum(lid, flick))
    # (the fold above the lid, faint; the lower lid, light and short, outward)
    over((0.52, 0.3, 0.34), 0.5 * line(ez - up - 0.0042, 0.0008) * (ex > -0.008) * (ex < 0.017))
    over((0.4, 0.22, 0.28), 0.65 * line(ez - lo, 0.001) * (ex > 0.004) * (ex < 0.02))
    # --- the brows: thin, high, drawn a little together (a soft, troubled look) ---
    over((0.25, 0.17, 0.3), 0.85 * line(ez - 0.0235 - 0.1 * ex + 10 * ex * ex, 0.0011) * (ex > -0.014) * (ex < 0.018))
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
    at.data.foreach_set('value', sm(-0.02, -0.05, co[:, 1] - HEAD_C.y).astype(np.float32))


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


def ribbon(verts, faces, pts, width, cup=0.25, out_hint=None):
    """A flat lock along `pts`, `width` at its widest, lying across the way out of the skull, its end pointed."""
    n = len(pts); base = len(verts)
    for i, p in enumerate(pts):
        t = i / (n - 1)
        tan = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        _, out = ell_out(p)
        if p.z < HEAD_C.z - HR[2] * 0.4:
            out = Vector((p.x - HEAD_C.x, p.y - HEAD_C.y, 0)).normalized()
        if out_hint is not None:
            out = (out + out_hint).normalized()
        side = tan.cross(out).normalized()
        w = width * (0.8 + 0.2 * math.sin(math.pi * min(1, t * 1.6))) * (1 - 0.82 * sm(0.62, 1.0, t))
        bulge = out * w * cup
        verts += [tuple(p + side * w / 2), tuple(p + bulge), tuple(p - side * w / 2)]
    for i in range(n - 1):
        a = base + i * 3
        faces += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]


def hair_object(name, verts, faces, thick=0.0011):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = link(bpy.data.objects.new(name, me))
    sol = ob.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = thick; sol.offset = -1
    sub = ob.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    smooth_shade(ob)
    return ob


def make_hair(prefix):
    rng = np.random.default_rng(7)
    parts = []
    dirf = lambda th, el: Vector((math.sin(math.radians(th)) * math.cos(math.radians(el)), -math.cos(math.radians(th)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    # (under it all, the crown, in the shade of the hair: no scalp shows between the locks)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1)
    cap = bpy.context.active_object; cap.name = prefix + ' under'
    for c in cap.users_collection:
        c.objects.unlink(cap)
    link(cap)
    bm = bmesh.new(); bm.from_mesh(cap.data)
    for v in bm.verts:
        d = v.co.copy()
        v.co = on_skull(d, 1.018)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.z - HEAD_C.z) < (0.035 if v.co.y - HEAD_C.y < -0.03 else -0.06)], context='VERTS')
    bm.to_mesh(cap.data); bm.free(); smooth_shade(cap)
    parts.append(('under', cap))
    BUN = HEAD_C + Vector((0, HR[1] * 1.12, -0.05))
    for layer, lift, shorten in (('inner', 1.028, 0.014), ('outer', 1.045, 0.0)):
        V_, F_ = [], []
        # (round the sides and the back)
        for th in np.arange(52, 309, 7.5 if layer == 'outer' else 10):
            th = th + rng.uniform(-2.5, 2.5) + (4 if layer == 'inner' else 0)
            el = 83 + rng.uniform(-4, 3)
            side = abs(((th + 180) % 360) - 180)
            if side > 128:
                # (the back: up into the knot)
                tip = BUN + Vector((math.sin(math.radians(th)) * 0.02, -0.005, rng.uniform(-0.01, 0.01)))
                pts = lock_path(dirf(th, el), tip, lift, sag=-0.01)
                w = 0.042 + rng.uniform(-0.006, 0.006)
            else:
                # (the sides: down past her jaw, longest just behind her face)
                drop = 1.468 - 0.026 * sm(100, 62, side) + 0.014 * sm(100, 125, side) + shorten + rng.uniform(-0.014, 0.012)
                r = 0.091 + 0.007 * rng.uniform(-0.6, 1)
                tip = Vector((math.sin(math.radians(th)) * r, HEAD_C.y - math.cos(math.radians(th)) * r * 0.98, drop))
                pts = lock_path(dirf(th, el), tip, lift)
                w = 0.028 + rng.uniform(-0.004, 0.005)
            ribbon(V_, F_, pts, w)
        if layer == 'outer':
            # (the fringe: long, from the front of her crown down across her brow to her eyes and cheeks, swept to her right; one lock between her eyes, longest)
            for th, tx, tz, w in [(-52, -0.07, 1.49, 0.024), (-40, -0.055, 1.505, 0.026), (-28, -0.036, 1.51, 0.027), (-15, -0.012, 1.497, 0.022),
                                  (-3, 0.008, 1.522, 0.026), (9, 0.026, 1.53, 0.026), (21, 0.044, 1.534, 0.025), (33, 0.061, 1.527, 0.024), (45, 0.073, 1.505, 0.022)]:
                ty = HEAD_C.y - math.sqrt(max(0.0, 1 - (tx / (HR[0] * 1.08)) ** 2)) * HR[1] * 1.0 - 0.006
                pts = lock_path(dirf(th * 0.55 + 6, 72), Vector((tx, ty, tz)), 1.05, n=18)
                ribbon(V_, F_, pts, w, out_hint=Vector((0, -0.6, 0)))
            # (a long lock either side of her face, before her ears, down to her neck)
            for k in (1, -1):
                for j, (dx, dz) in enumerate(((0.0, 0.0), (0.008, 0.02))):
                    tip = Vector((k * (0.074 + dx), HEAD_C.y - 0.04 - dx, 1.43 + dz))
                    ribbon(V_, F_, lock_path(dirf(k * (58 + 6 * j), 70), tip, 1.05, n=18), 0.022 - 0.004 * j, out_hint=Vector((0, -0.3, 0)))
        ob = hair_object(f'{prefix} {layer}', V_, F_)
        parts.append((layer, ob))
    # (the knot, low at the back of her head, and the locks wound round it)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.026, location=BUN + Vector((0, 0.012, 0)))
    bun = bpy.context.active_object; bun.name = prefix + ' knot'; bun.scale = (1.1, 0.85, 0.95)
    for c in bun.users_collection:
        c.objects.unlink(bun)
    link(bun); smooth_shade(bun)
    parts.append(('knot', bun))
    # (and two short ends out of it, loose)
    V_, F_ = [], []
    for k in (1, -1):
        pts = [BUN + Vector((0.012 * k + 0.02 * k * s, 0.03 + 0.012 * s, -0.004 - 0.03 * s * s)) for s in np.linspace(0, 1, 10)]
        ribbon(V_, F_, [Vector(p) for p in pts], 0.014, cup=0.3, out_hint=Vector((0, 1, 0)))
    parts.append(('knotlocks', hair_object(prefix + ' knot locks', V_, F_)))
    return [ob for _, ob in parts]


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


# ================================================================== build
FACE = face_image()
M = {
    'skin': toon('RZ skin', C['skin'], C['skinS'], rim=0.1),
    'face': toon('RZ face', C['skin'], C['skinS'], rim=0.08, image=FACE, uv='Face', mask_attr='Front', soft=True),
}
GIRL_X = 0.38
body = make_body('RZ girl body'); body.data.materials.append(M['skin']); outline(body, 0.003)
headm = make_head('RZ girl head'); face_uv(headm); headm.data.materials.append(M['face']); outline(headm, 0.0025)
GIRL = [body, headm]
if upto('hair'):
    M['hair'] = toon('RZ hair', C['hair'], C['hairS'], rim=0.2, spec=0.07)
    M['hairU'] = toon('RZ hair under', C['hair'], C['hairS'], rim=0.05)
    for h in make_hair('RZ girl hair'):
        h.data.materials.append(M['hairU'] if h.name.endswith('under') else M['hair'])
        if not h.name.endswith('under'):
            outline(h, 0.0011)
        GIRL.append(h)
if upto('clothes'):
    M.update({
        'white': toon('RZ white', C['white'], C['whiteS'], rim=0.1), 'shorts': toon('RZ shorts', C['shorts'], C['shortsS'], rim=0.16),
        'stock': toon('RZ stockings', C['stock'], C['stockS'], spec=0.18, rim=0.2), 'shoe': toon('RZ loafers', C['shoe'], C['shoeS'], spec=0.3, rim=0.15),
        'black': toon('RZ black', C['black'], C['blackS'], spec=0.2, rim=0.2), 'metal': toon('RZ metal', C['metal'], C['metalS'], spec=0.6, rim=0.3)})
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
print('built to', SECTION, [o.name for o in COL.objects])
