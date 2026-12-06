# Carmilla of the Crimson Court, made in Blender and brought out for the game. Her own design: a countess of the old
# blood, tall and still. Pale gold hair, long and waved, down her back to her hips and before her shoulders, drawn
# back from her brow under a low crown of black iron thorns with one red stone; red eyes. A suit of midnight leather
# to her wrists and her ankles; over it a black corset laced before with silver; boots to the thigh, heeled; her
# forearms and her hands in crimson, as if gloved in what she has drunk. A skirt open before her, black, lined and
# hemmed in red, to her ankles; and a long white cape from a thick white collar, falling behind her to her calves,
# its hem gone crimson as if it had been dragged through something.
#
# She is made as Sister Lize is, with Lize's own tools (tools/lize-model.py is read for them: the body of melted
# volumes, the head with a painted face, locks of hair laid over the skull, clothes as shells over her skin and as
# lofted cloth, the rig, what swings); only what she wears, her hair and her colours are hers and are here.
#   exec in Blender with blender/carmilla.blend open, STAGE set to how far to build ('body', 'hair', 'clothes', 'all');
#   then tools/carmilla-export.py writes public/models/carmilla.bin and carmilla-face.png.
import bpy, bmesh, math, os, json
import numpy as np
from mathutils import Vector, Matrix

STAGE = globals().get('STAGE', 'all')
ORDER = ['body', 'hair', 'clothes', 'all']
upto = lambda s: ORDER.index(STAGE) >= ORDER.index(s)
ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))

# ---- Lize's tools, under Carmilla's names (everything before her own building of herself) ----
src = open(os.path.join(ROOT, 'tools', 'lize-model.py'), encoding='utf-8').read()
src = src.split('# ================================================================== build')[0]
for a, b in (("('LZ ', 'SM_Lize', 'ARM_Lize', 'LGT_Lize')", "('CM ', 'SM_Carmilla', 'ARM_Carmilla', 'LGT_Carmilla')"), ('COL_Lize', 'COL_Carmilla'), ("'LZ ", "'CM "), ('LZ face', 'CM face')):
    src = src.replace(a, b)
G = {'SECTION': 'all', '__name__': 'carmilla_tools', 'json': json}
exec(compile(src, 'lize-model.py (as Carmilla)', 'exec'), G)
link, toon, toon_attr, outline, srgb, sm = G['link'], G['toon'], G['toon_attr'], G['outline'], G['srgb'], G['sm']
shell_of, loft_mesh, curve_strip, ring_tube, paint, orient_out, apply_all, smooth_shade = (G[k] for k in ('shell_of', 'loft_mesh', 'curve_strip', 'ring_tube', 'paint', 'orient_out', 'apply_all', 'smooth_shade'))
arm_mask, lock_path, clump_d, hair_base, on_skull = G['arm_mask'], G['lock_path'], G['clump_d'], G['hair_base'], G['on_skull']
SH, EL, WR, HEAD_C, HR, COL = G['SH'], G['EL'], G['WR'], G['HEAD_C'], G['HR'], G['COL']
C = G['C']
# (her colours: paler than Lize, her hair pale gold going to a deeper gold at its ends)
C.update({k: srgb(v) for k, v in {'skin': '#f6e6e0', 'skinS': '#d3a3ad', 'hair': '#f3e7c4', 'hairS': '#b99f6e', 'dye': '#e6d29a', 'dyeS': '#c9ad72',
                                  'suit': '#1e2238', 'suitS': '#0a0c16', 'corset': '#0e0e13', 'corsetS': '#040406', 'crimson': '#7d1022', 'crimsonS': '#33060f',
                                  'silver': '#c9ccd8', 'silverS': '#5b5e6c', 'iron': '#1a1a21', 'ironS': '#08080b', 'ruby': '#d21b34', 'rubyS': '#5e0a17', 'white': '#efebe6', 'whiteS': '#aba3ad'}.items()})
G['HAIR_L'], G['DYE_L'], G['DYE2_L'] = np.array(C['hair']), np.array(C['dye']), np.array(C['dyeS'])
PIVOT = Matrix.Translation((0, 0.008, 1.432)) @ Matrix.Scale(1.08, 4) @ Matrix.Translation((0, -0.008, -1.462))
G['PIVOT'] = PIVOT
# (what swings: her skirt in twelve strips to her ankles; her cape as Lize's is, but long)
G['NSK'], G['SK_LV'] = 12, [0.93, 0.73, 0.53, 0.33, 0.13]
NSK = 12
SIDE_LOCKS, SKIRT_PROF, SKIRT_CY, CAPE = G['SIDE_LOCKS'], G['SKIRT_PROF'], G['SKIRT_CY'], G['CAPE']
WHITE_L, RED_L, RED2_L, BLACK_L = np.array(srgb('#efebe6')), np.array(srgb('#9c1428')), np.array(srgb('#5d0b18')), np.array(srgb('#0f0f14'))


# ================================================================== her hair: long, waved, parted, a broad fall behind
def cape_prof(P):
    """How wide her cape is at each height, and how far it stands before and behind her: (z) -> (rx, front, back).
    Her cape is made by it; and her hair, which lies over the cape behind, is laid by it too."""
    Zt, Zb, cy = 1.398, 0.30, 0.012
    prof, rx, f, b = [], 0.0, 0.0, 0.0
    for z in np.linspace(Zt, Zb, 160):
        if z > 1.03:
            sl = P[np.abs(P[:, 2] - z) < 0.01]
            rx = min(max(rx, np.abs(sl[:, 0]).max() + 0.016), 0.21 + 0.32 * max(0.0, 1.27 - z)); f = max(f, cy - sl[:, 1].min() + 0.016); b = max(b, sl[:, 1].max() - cy + 0.03)
            prof.append((z, rx, f, b))
        else:
            # (below her waist it hangs clear of her skirt, and widens)
            d = 1.03 - z
            prof.append((z, rx + 0.16 * d, f, b + 0.085 + 0.2 * d))
    prof = np.array(prof)
    for c_ in range(1, 4):
        prof[:, c_] = np.convolve(np.pad(prof[:, c_], 5, mode='edge'), np.ones(11) / 11, mode='valid')
    zs = prof[::-1, 0]
    return lambda z: tuple(float(np.interp(z, zs, prof[::-1, c_])) for c_ in (1, 2, 3))


def make_hair(prefix, body):
    H = HEAD_C
    base = hair_base(prefix + ' base')
    V_, F_, C_ = [], [], []
    P = lambda x, y, z: H + Vector((x, y, z))
    rng = np.random.default_rng(11)
    RING = G['RING']
    INV = PIVOT.inverted()
    me = body.data
    BP = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', BP); BP = BP.reshape(-1, 3)
    cape_at = cape_prof(BP)

    def clear_y(x, z):
        """How far behind her a lock must be at (x, z) to lie outside her collar and her cape (as she stands, made)."""
        y = -1.0
        e = 1 - (x / 0.128) ** 2
        if e > 0 and z > 1.33:
            y = 0.012 + (0.086 * math.sqrt(e) + 0.027) * float(sm(1.475, 1.44, z))
        if z <= 1.398:
            rx, f, b = cape_at(max(z, 0.31))
            sa = min(1.0, abs(x) / (rx * 1.05)) ** (1 / 0.82)
            y = max(y, 0.012 + max(0.0, 1 - sa * sa) ** 0.41 * b * 1.07 + 0.006)
        return y

    def add_lock(top, hang, k, W, Hh, dye, hint):
        v0 = len(V_)
        clump_d(V_, F_, C_, top + hang, W * rng.uniform(0.94, 1.06), Hh, dye=dye + rng.uniform(-0.05, 0.05), out_hint=hint, start=0.15, blunt='soft', ring=RING)
        SIDE_LOCKS.append((v0, len(top), len(hang), [q.copy() for q in [top[-1]] + hang], k))

    # ---- parted in the middle: from the parting, broad locks swept down either side of her head over her temples,
    # full, each a little over the one behind it; the foremost draw her brow as a curtain drawn open ----
    for k in (1, -1):
        for i, yr in enumerate(np.linspace(-0.62, 0.5, 6)):
            d0 = Vector((k * 0.07, yr, 1.0))
            tip = P(k * (0.079 + 0.01 * min(1.0, i / 2)), -0.058 + 0.026 * i, -0.012 - 0.012 * i + 0.004 * i * i * 0.5)
            clump_d(V_, F_, C_, lock_path(d0, tip, lift=1.13 - 0.008 * i, n=22), 0.046 * rng.uniform(0.94, 1.06), 0.013, out_hint=Vector((0.7 * k, -0.2, 0.5)), blunt='soft')
    # (and over the back of her crown, between them)
    for x in (-0.03, 0.0, 0.03):
        clump_d(V_, F_, C_, lock_path(Vector((x * 4, 0.25, 1.0)), P(x * 1.6, 0.085, 0.0), lift=1.11, n=18), 0.05, 0.012, out_hint=Vector((0, 0.5, 0.6)), blunt='soft')

    # ---- either side of her face: a lock by her cheek to her collarbone; then heavy waved tresses before her
    # shoulders to her waist, and one off each shoulder ----
    for k in (1, -1):
        for (az, el_, jx, jy, ex_, ey_, ez_, W, Hh, amp, waves) in [
            (40, 60, 0.068, -0.092, 0.06, -0.118, -0.25, 0.024, 0.009, 0.006, 1.2),
            (56, 54, 0.078, -0.082, 0.07, -0.126, -0.44, 0.044, 0.014, 0.011, 1.5),
            (72, 46, 0.09, -0.064, 0.098, -0.122, -0.52, 0.05, 0.015, 0.013, 1.6),
            (88, 36, 0.098, -0.042, 0.124, -0.104, -0.47, 0.048, 0.015, 0.012, 1.4),
            (104, 28, 0.101, -0.016, 0.146, -0.07, -0.41, 0.046, 0.014, 0.011, 1.5),
        ]:
            a_, e_ = math.radians(az), math.radians(el_)
            d0 = Vector((k * math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_)))
            jaw = P(k * jx, jy, -0.07)
            top = lock_path(d0, jaw, lift=1.1, n=22)
            end = P(k * ex_ * rng.uniform(0.97, 1.03), ey_, ez_ * rng.uniform(0.95, 1.04))
            ph = rng.uniform(0, 6.28); hang = []
            for q in range(1, 29):
                t = q / 28
                pt = jaw.lerp(end, t)
                pt += Vector((k * amp * math.sin(2 * math.pi * waves * t + ph) * t ** 0.6, -0.5 * amp * (1 + math.cos(2 * math.pi * waves * t + ph)) * t, 0))
                pt += Vector((-k * 0.012 * max(0.0, t - 0.75) ** 1.5 * 8, 0, 0))
                hang.append(pt)
            add_lock(top, hang, k, W, Hh, 0.6, Vector((0.5 * k, -0.6, 0)))

    # ---- behind: a broad fall from the whole back of her head, out over her collar and down her cape, lying on it:
    # long tresses to her hips, and over them shorter ones to her waist; all waved, their ends apart ----
    def back(th, layer, odd=0):
        a_ = math.radians(th); sn, cs = math.sin(a_), -math.cos(a_)          # (cs: 1 straight behind her)
        k = 1 if sn >= 0 else -1
        d0 = Vector((sn * 0.5, cs * 0.5, 0.82))
        out = Vector((sn * 0.93, cs * 0.93, -0.36 + 0.12 * layer))
        leave = on_skull(out, 1.1 + 0.03 * layer + 0.012 * odd)
        top = lock_path(d0, leave, lift=1.1 + 0.03 * layer + 0.012 * odd, n=22)
        L = PIVOT @ leave
        zend = (0.86 + 0.07 * abs(sn)) * rng.uniform(0.97, 1.04) if layer == 0 else (1.04 + 0.06 * abs(sn)) * rng.uniform(0.97, 1.05)
        xend = sn * (0.235 if layer == 0 else 0.2) * rng.uniform(0.94, 1.06)
        W, Hh, amp, waves = (0.07, 0.017, 0.016, 1.7) if layer == 0 else (0.062, 0.016, 0.014, 1.3)
        n = 30; ph = rng.uniform(0, 6.28)
        xs = [L.x + (xend - L.x) * (q / n) ** 0.85 for q in range(1, n + 1)]
        zs_ = [L.z + (zend - L.z) * (q / n) for q in range(1, n + 1)]
        ys = [max(L.y, clear_y(xs[q], zs_[q]) + Hh * 0.5 + 0.004 + 0.016 * layer) for q in range(n)]
        for _ in range(3):
            sm_ = [ys[0]] + [(ys[q - 1] + 2 * ys[q] + ys[q + 1]) / 4 for q in range(1, n - 1)] + [ys[-1]]
            ys = [max(a1, b1) for a1, b1 in zip(sm_, ys)]
        hang = []
        for q in range(n):
            t = (q + 1) / n
            w = 2 * math.pi * waves * t + ph
            pt = Vector((xs[q] + amp * math.sin(w) * t ** 0.6, ys[q] + 0.4 * amp * (1 + math.cos(w)) * t, zs_[q]))
            hang.append(INV @ pt)
        add_lock(top, hang, k, W, Hh, 0.55 if layer == 0 else 0.6, Vector((sn * 0.3, 1, 0)))
    for i, th in enumerate(np.linspace(95, 265, 9)):
        back(th, 0, i % 2)
    for i, th in enumerate(np.linspace(126, 234, 5)):
        back(th, 1, i % 2)
    me = bpy.data.meshes.new(prefix + ' locks'); me.from_pydata(V_, [], F_); me.update()
    assert len(C_) == len(V_), (len(C_), len(V_))
    at = me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.array(C_, dtype=np.float32).ravel())
    locks = link(bpy.data.objects.new(prefix + ' locks', me))
    sub = locks.modifiers.new('Sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    smooth_shade(locks)
    return [base, locks]


def cone_mesh(name, items, n=7):
    """Small spikes: each (a foot, a point, how wide at the foot)."""
    bm = bmesh.new()
    for foot, tip, r in items:
        foot, tip = Vector(foot), Vector(tip); ax = (tip - foot).normalized()
        u = ax.cross(Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))).normalized(); v = ax.cross(u)
        ring = [bm.verts.new(foot + (u * math.cos(2 * math.pi * i / n) + v * math.sin(2 * math.pi * i / n)) * r) for i in range(n)]
        mid = [bm.verts.new(foot.lerp(tip, 0.55) + (u * math.cos(2 * math.pi * i / n) + v * math.sin(2 * math.pi * i / n)) * r * 0.5) for i in range(n)]
        top = bm.verts.new(tip)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((ring[i], ring[j], mid[j], mid[i])); bm.faces.new((mid[i], mid[j], top))
        bm.faces.new(ring[::-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me)); smooth_shade(ob)
    return ob


def make_crown(prefix):
    """A low crown of black iron: a band round her head above her brow, thorns standing out of it, tallest before; one red stone."""
    out = {}
    cz = HEAD_C.z + 0.052; cy = HEAD_C.y + 0.004
    rx, ry = HR[0] * 1.045, HR[1] * 1.04
    band = ring_tube(prefix + ' hairband', (0, cy, cz), rx, ry, 0.0052, z_tilt=math.radians(-9))
    out['hairband'] = band
    tilt = Matrix.Rotation(math.radians(-9), 3, 'X')
    spikes = []
    for i in range(13):
        a = math.radians(-150 + 300 * i / 12); f = math.cos(a * 0.5) ** 2
        foot = Vector((math.sin(a) * rx, -math.cos(a) * ry, 0)); outw = Vector((math.sin(a), -math.cos(a), 0))
        h = 0.02 + 0.045 * f * (1.0 if i % 2 == 0 else 0.62)
        tip = foot + Vector((0, 0, h)) + outw * (0.006 + 0.012 * (1 - f))
        spikes.append((tuple(tilt @ foot + Vector((0, cy, cz))), tuple(tilt @ tip + Vector((0, cy, cz))), 0.0052))
    out['hairthorns'] = cone_mesh(prefix + ' hairthorns', spikes)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0085, segments=14, ring_count=8, location=tuple(tilt @ Vector((0, -ry - 0.003, 0.004)) + Vector((0, cy, cz))))
    gem = bpy.context.active_object; gem.name = prefix + ' hairgem'
    for c in gem.users_collection:
        c.objects.unlink(gem)
    link(gem); gem.scale = (0.85, 0.6, 1.25); bpy.context.view_layer.update(); apply_all(gem); smooth_shade(gem)
    out['hairgem'] = gem
    return out


# ================================================================== what she wears
def make_cape(name, body):
    """Her cape: from the base of her neck over her shoulders, short before her (to her collarbones), and falling
    behind her to her calves, wide, in long folds; white, its hem crimson."""
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    Zt, cy = 1.398, 0.012
    at = cape_prof(P)
    def hem(a):
        back = float(sm(0.3 * math.pi, 0.72 * math.pi, abs(math.atan2(math.sin(a), math.cos(a)))))
        return 1.25 + (0.34 - 1.25) * back ** 1.15 + 0.012 * math.sin(7 * a + 1.0) * back
    def pt(a, s_, fold=1.0, inset=1.0):
        sa, ca = math.sin(a), math.cos(a)
        z = Zt - s_ * (Zt - hem(a))
        rx, f, b = at(z)
        return Vector((math.copysign(abs(sa) ** 0.82, sa) * rx * fold * inset, cy - math.copysign(abs(ca) ** 0.82, ca) * (f if ca > 0 else b) * fold * inset, z))
    CAPE.update(Zt=Zt, cy=cy, hem=hem, pt=lambda a, s_: pt(a, s_, inset=0.97))
    rows = []
    for i in range(96):
        s_ = i / 95; sq = s_ ** 1.4
        rows.append([tuple(pt(2 * math.pi * j / 180, s_, fold=1 + 0.06 * sq * (0.6 * math.sin(9 * 2 * math.pi * j / 180 + 0.7) + 0.4 * math.sin(14 * 2 * math.pi * j / 180 + 2.0)))) for j in range(180)])
    ob = loft_mesh(name, rows)
    orient_out(ob, lambda c: Vector((0, cy, c.z)))
    def col(c):
        a = math.atan2(c[0], cy - c[1]); sq = (Zt - c[2]) / max(1e-4, Zt - hem(a))
        n = 0.5 + 0.5 * math.sin(6 * a + 1.3)
        w = float(sm(0.6 + 0.1 * n, 0.97, sq)) * float(sm(0.9, 0.5, c[2]))
        deep = float(sm(0.85, 1.0, sq))
        return tuple(WHITE_L * (1 - w) + (RED_L * (1 - deep) + RED2_L * deep) * w)
    paint(ob, col)
    sol = ob.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.003; sol.offset = 1
    ob.modifiers.new('Sub', 'SUBSURF').levels = 1
    return ob


def dress(body, prefix):
    out = {}
    me = body.data
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    # (the suit: all of her from her throat to her wrists and her ankles, close)
    cuts = [((0, 0, 1.436), (0, 0, 1)), ((0, 0, 0.1), (0, 0, -1))]
    for k in (1, -1):
        d = (WR - EL).normalized(); d = Vector((d.x * k, d.y, d.z))
        cuts.append((tuple(Vector((WR.x * k, WR.y, WR.z)) - d * 0.012), tuple(d)))
    # (its sleeves end under her elbows: below them her forearms are in crimson, close on her skin)
    elbows = []
    for k in (1, -1):
        d = (WR - EL).normalized(); d = Vector((d.x * k, d.y, d.z)); elbows.append((tuple(Vector((EL.x * k, EL.y, EL.z)) + d * 0.05), tuple(d)))
    # (Cut there by what is past each elbow being left out, and not by a plane: a plane has no end, and the two of them,
    # slanting down from her elbows, took all of the suit under her hips with her forearms: she had no thighs under
    # her skirt, and nothing between her corset and her boots. The edge left at each elbow is under the gauntlet's flare.)
    def past_elbow(P):
        m = np.zeros(len(P), dtype=bool)
        for co_, no_ in elbows: m |= (((P - np.array(co_)) @ np.array(no_)) > 0) & (arm_mask(P) < 0.06) & (P[:, 0] * co_[0] > 0)
        return m
    out['suit'] = shell_of(body, prefix + ' suit', lambda P: (P[:, 2] < 1.5) & ~past_elbow(P), lambda P: 0.0032 + 0.003 * sm(1.4, 1.435, P[:, 2]), 0.0014, cuts=cuts[:2])
    # (the corset: from under her breast to her hips, stiff, a point before and behind)
    trunk = lambda P: (arm_mask(P) > 0.062) & (np.abs(P[:, 0]) < 0.2)
    out['corset'] = shell_of(body, prefix + ' corset', lambda P: trunk(P) & (P[:, 2] > 0.95) & (P[:, 2] < 1.3), lambda P: 0.0078 + 0 * P[:, 2], 0.003,
                             cuts=[((0, 0, 1.262), (0, 0.18, 1)), ((0, 0, 1.262), (0, -0.18, 1)), ((0, 0, 0.99), (0, 0.22, -1)), ((0, 0, 0.99), (0, -0.22, -1))])
    bpy.context.view_layer.update()
    # (its lacing: silver, crossed, down her front; and a silver edge above and below)
    front = lambda x, z: (lambda h: (h[1] + h[2] * 0.0035) if h[0] else Vector((x, -0.1, z)))(out['corset'].ray_cast(Vector((x, -0.5, z)), Vector((0, 1, 0))))
    zs_ = np.linspace(1.035, 1.235, 7)
    for i in range(len(zs_) - 1):
        for j, sg in enumerate((1, -1)):
            a, b_ = front(0.026 * sg, zs_[i]), front(-0.026 * sg, zs_[i + 1])
            out[f'lace{i * 2 + j}'] = curve_strip(f'{prefix} lace{i * 2 + j}', [tuple(a), tuple(a.lerp(b_, 0.5) + Vector((0, -0.002, 0))), tuple(b_)], 0.0042, 0.002)
    for i, (z, rk) in enumerate(((1.258, 1.0), (1.0, 1.0))):
        sl = P[trunk(P) & (np.abs(P[:, 2] - z) < 0.012)]
        cyr = (sl[:, 1].min() + sl[:, 1].max()) / 2
        out[f'trim{i}'] = ring_tube(f'{prefix} trim{i}', (0, cyr, z), np.abs(sl[:, 0]).max() + 0.011, (sl[:, 1].max() - sl[:, 1].min()) / 2 + 0.011, 0.0038)
    # (her forearms in crimson, plated: from below her elbows to her wrists, a flare at the elbow)
    fore = lambda P: (arm_mask(P) < 0.06) & (np.abs(P[:, 0]) > EL.x - 0.012)
    for i, k in enumerate((1, -1)):
        d = (WR - EL).normalized(); d = Vector((d.x * k, d.y, d.z)); e = Vector((EL.x * k, EL.y, EL.z))
        out[f'gauntlet{i}'] = shell_of(body, f'{prefix} gauntlet{i}', lambda P, k=k: fore(P) & (P[:, 0] * k > 0), lambda P: 0.0042 + 0 * P[:, 2], 0.002,
                                       cuts=[cuts[2 + i], (tuple(e + d * 0.03), tuple(-d))])
    # (boots to the thigh, their tops cut on a slant, higher outside)
    legs = lambda P: (P[:, 2] < 0.86) & (arm_mask(P) > 0.06) & (np.abs(P[:, 0]) < 0.2)
    for i, k in enumerate((1, -1)):
        side = lambda P, k=k: legs(P) & (P[:, 0] * k > 0)
        out[f'greave{i}'] = shell_of(body, f'{prefix} greave{i}', side, lambda P: 0.0058 + 0.004 * sm(0.5, 0.44, P[:, 2]) * sm(0.38, 0.44, P[:, 2]), 0.0022, cuts=[((0.09 * k, 0, 0.74), (0.55 * k, 0, 1)), ((0, 0, 0.16), (0, 0, -1))])
        sl = P[side(P) & (np.abs(P[:, 2] - 0.74) < 0.012)]
        out[f'trim{i + 2}'] = ring_tube(f'{prefix} trim{i + 2}', (float(sl[:, 0].mean()), float(sl[:, 1].mean()), 0.742), (sl[:, 0].max() - sl[:, 0].min()) / 2 + 0.008, (sl[:, 1].max() - sl[:, 1].min()) / 2 + 0.008, 0.0034)
        out[f'trim{i + 2}'].rotation_euler = (0, math.radians(-29 * k), 0); bpy.context.view_layer.update(); apply_all(out[f'trim{i + 2}'])
    out.update(G['boots'](prefix, body))
    # (the skirt: from her hips to her ankles, flaring, in long pleats; black, its hem red. Before her it is drawn as a
    # curtain is: its two edges meet under her corset and part as they fall, a little at her thighs and wide at her
    # feet, so that she is covered before as well, in part, and her boots are seen between them)
    Z0, Z1 = 1.01, 0.13
    lg = P[legs(P) | ((P[:, 2] >= 0.86) & trunk(P) & (P[:, 2] < 1.1))]
    rows, rx, ry, cy = [], 0.0, 0.0, None
    A0_of = lambda s: math.radians(2.5 + 33 * float(sm(0.16, 1.0, s)) ** 1.25)
    for i, z in enumerate(np.linspace(Z0, Z1, 110)):
        b = lg[np.abs(lg[:, 2] - z) < 0.012]
        if len(b):
            ymin, ymax = b[:, 1].min() - 0.016, b[:, 1].max() + 0.016
            if cy is None:
                cy = (ymin + ymax) / 2
            rx = max(rx, np.abs(b[:, 0]).max() + 0.016); ry = max(ry, ymax - cy, cy - ymin)
        s = (Z0 - z) / (Z0 - Z1)
        fl = 0.012 + 0.11 * s ** 1.3
        SKIRT_PROF.append((z, rx + fl, ry + fl * 0.9))
        row = []
        A0 = A0_of(s)
        for j in range(241):
            a = A0 + (2 * math.pi - 2 * A0) * j / 240
            pleat = 1 + (0.004 + 0.05 * s ** 1.2) * (0.5 * math.sin(7 * a + 1.3) + 0.3 * math.sin(12 * a + 0.5 + 0.9 * s) + 0.2 * math.sin(19 * a + 2.1 - 0.7 * s))
            # (its two edges before her swept back a little as they fall)
            edge = sm(0.0, 0.5, min(a - A0, 2 * math.pi - A0 - a)); sweep = (1 - edge) * (0.012 + 0.05 * s)
            row.append((math.sin(a) * (rx + fl) * pleat, cy - math.cos(a) * (ry + fl * 0.9) * pleat + sweep, z + 0.01 * s * s * math.sin(5 * a + 0.8)))
        rows.append(row)
    SKIRT_CY[0] = cy
    sk = loft_mesh(prefix + ' skirt', rows, closed=False)
    orient_out(sk, lambda c: Vector((0, cy, c.z)))
    def skirt_col(c):
        s = (Z0 - c[2]) / (Z0 - Z1); a = math.atan2(c[0], cy - c[1])
        n = 0.5 + 0.5 * math.sin(5 * a + 0.6)
        w = float(sm(0.72 + 0.08 * n, 0.98, s)); a0 = A0_of(min(1.0, max(0.0, s))); edge = float(sm(a0 + math.radians(9), a0 + math.radians(1.5), abs(a)))
        w = max(w, edge * 0.85)
        return tuple(BLACK_L * (1 - w) + RED_L * w)
    paint(sk, skirt_col)
    sol = sk.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.002; sol.offset = 1
    out['skirt'] = sk
    out['sash'] = ring_tube(prefix + ' sash', (0, cy, 1.0), max(abs(p[0]) for p in rows[0]) + 0.004, max(abs(p[1] - cy) for p in rows[0]) + 0.004, 0.008)
    # (the cape, and its collar: a thick white roll round her neck and over her shoulders)
    out['cape'] = make_cape(prefix + ' cape', body); bpy.context.view_layer.update()
    out['collar'] = ring_tube(prefix + ' collar', (0, 0.012, 1.378), 0.118, 0.086, 0.021, z_tilt=math.radians(-17))
    # (a clasp of silver at her throat, a red stone in it)
    hit, loc, nrm, _ = out['collar'].ray_cast(Vector((0, -0.4, 1.372)), Vector((0, 1, 0)))
    c0 = (loc + nrm * 0.004) if hit else Vector((0, -0.1, 1.372))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.011, segments=14, ring_count=8, location=tuple(c0))
    st = bpy.context.active_object; st.name = prefix + ' stone'
    for c in st.users_collection:
        c.objects.unlink(st)
    link(st); st.scale = (1, 0.55, 1.3); bpy.context.view_layer.update(); apply_all(st); smooth_shade(st)
    out['stone'] = st
    out['clasp'] = ring_tube(prefix + ' clasp', tuple(c0), 0.0125, 0.0155, 0.0026); out['clasp'].rotation_euler = (math.radians(90), 0, 0); bpy.context.view_layer.update(); apply_all(out['clasp'])
    # (her skin under all of it is not drawn. Marked last: a shell made of her skin after this would carry the mark
    # with it, and the rig would read it as the first of its bones, her hips)
    vg = body.vertex_groups.new(name='Covered')
    vg.add([v.index for v in body.data.vertices if v.co.z < 1.42], 1.0, 'REPLACE')
    mk = body.modifiers.new('Covered', 'MASK'); mk.vertex_group = 'Covered'; mk.invert_vertex_group = True
    return out


def pose(arm):
    """Standing, a countess: upright, her weight a little on one hip, her arms loose, one hand turned out; her chin up."""
    turn = G['turn']; two_bone = G['two_bone']; aim = G['aim']
    turn(arm, 'pelvis', 0, 0, 2)
    turn(arm, 'spine', -1, 0, -1)
    turn(arm, 'chest', -2, 0, -2)
    turn(arm, 'neck', -2, 0, 2)
    turn(arm, 'head', -2, 0, -1)      # (her head level and square to whoever looks at her: her face is read straight)
    L_up, L_fo = (EL - SH).length, (WR - EL).length
    for S_, k, tgt in (('L', 1, Vector((0.235, -0.04, 0.89))), ('R', -1, Vector((-0.218, -0.07, 0.9)))):
        S = arm.pose.bones[f'arm{S_}'].head.copy()
        e, w = two_bone(S, tgt, L_up, L_fo, Vector((0.12 * k, 1, 0)))
        aim(arm, f'arm{S_}', e); aim(arm, f'fore{S_}', w); aim(arm, f'hand{S_}', w + Vector((-0.012 * k, -0.02, -0.1)))


# ================================================================== her wings: a bat's, out of her back
# (WINGS False: she is made as she was before them, byte for byte the carmilla.bin of 8d53df3, and the game draws the
# flat wings of src/carmilla.js; True: these, written to carmilla-winged.bin beside it. "remet" is this one line.)
WINGS = globals().get('WINGS', True)
# (which make of them: 3, the fingers ridges of skin half sunk in it, veins and notches that read, the shoulder
# flattened into her back (taste-critic, round 3); 2, thick at the shoulder, skin down to her flank, deeper scallops and veins (taste-critic,
# 2026-12-05); 1, the first, 95a6070. Their joints are the same in both, to the digit: the game is wired on them.)
WING_ROUND = globals().get('WING_ROUND', 3)
# Each wing: a root sunk in her back between her shoulder blades (under her hair), an arm out of it to an elbow, a
# long forearm to a wrist; from the wrist a thumb with a hooked claw, and four long fingers, each of three bones;
# skin between the fingers and from the last finger back to her arm, thin, scalloped between the fingertips and torn
# here and there; the leading edge a narrow skin before the arm. Made open, as she spreads them, a little cupped
# behind; the left and the right each of their own hand (other lengths, other scallops, other tears), never mirrored.
# Their bones are the game's names (LWingRoot, LWingArm, LWingFore, LWingHand, LWingThumb, LWingF2a ... LWingF5c,
# and R...), all under her Chest, written after all her own joints so that hers keep their places in the file.


def _plen(P):
    d = [0.0]
    for a, b in zip(P[:-1], P[1:]):
        d.append(d[-1] + (b - a).length)
    return d


def _along(P, s, D=None):
    D = D or _plen(P); x = min(max(s, 0.0), 1.0) * D[-1]
    for i in range(1, len(P)):
        if x <= D[i] or i == len(P) - 1:
            f = (x - D[i - 1]) / max(1e-9, D[i] - D[i - 1])
            return P[i - 1].lerp(P[i], min(1.0, max(0.0, f)))


def _tube(V, F, P, R, n=8, tip=None, start_cap=True):
    """Rings round the polyline P, radius R[i]; a point beyond its end (`tip`) or a flat end. Gives each ring's first point."""
    T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
    up = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    u = T[0].cross(up).normalized(); starts = []
    for p, t, r in zip(P, T, R):
        u = (u - t * u.dot(t)).normalized(); v = t.cross(u)
        starts.append(len(V))
        for j in range(n):
            a = 2 * math.pi * j / n; V.append(p + (u * math.cos(a) + v * math.sin(a)) * r)
    for i in range(len(P) - 1):
        a0, b0 = starts[i], starts[i + 1]
        for j in range(n):
            jj = (j + 1) % n; F.append((a0 + j, a0 + jj, b0 + jj, b0 + j))
    if start_cap:
        c = len(V); V.append(P[0] - T[0] * R[0] * 0.6)
        for j in range(n):
            F.append((starts[0] + (j + 1) % n, starts[0] + j, c))
    e = len(V); V.append(tip if tip is not None else P[-1] + T[-1] * R[-1] * 0.6)
    for j in range(n):
        F.append((starts[-1] + j, starts[-1] + (j + 1) % n, e))
    return starts


def _chain_w(bones, fr, s, blend=0.05):
    """Which of a chain's bones carry the point at `s` along it (joints at the fractions `fr`), softly at each joint."""
    i = next((q for q in range(len(bones)) if s <= fr[q + 1]), len(bones) - 1)
    if i > 0 and s - fr[i] < blend:
        w = 0.5 + 0.5 * (s - fr[i]) / blend; return {bones[i]: w, bones[i - 1]: 1 - w}
    if i < len(bones) - 1 and fr[i + 1] - s < blend:
        w = 0.5 + 0.5 * (fr[i + 1] - s) / blend; return {bones[i]: w, bones[i + 1]: 1 - w}
    return {bones[i]: 1.0}


def make_wings_r1(arm, prefix):
    """Round 1 (95a6070), kept as it was: WING_ROUND = 1. Its joints are round 2's, to the digit."""
    BONE_C, BONE2_C = np.array(srgb('#1a0c11')), np.array(srgb('#33141c'))
    SKIN_D, SKIN_M, SKIN_E, VEIN, RIM = (np.array(srgb(h)) for h in ('#360a15', '#561222', '#7e1f31', '#1a0309', '#2c0810'))
    mats = {'skin': toon_attr('CM wing skin', 'Dye', shade=(0.4, 0.3, 0.36), spec=0.12, rim=0.15),
            'bone': toon_attr('CM wing bone', 'Dye', shade=(0.45, 0.4, 0.45), spec=0.15, rim=0.1),
            'claw': toon('CM wing claw', srgb('#2a0d14'), srgb('#0c0306'), spec=0.7, rim=0.35)}
    made_bones, objs = [], []
    for side, k, seed in (('L', 1, 23), ('R', -1, 57)):
        rng = np.random.default_rng(seed)
        jit = lambda a, r=0.035: a * (1 + rng.uniform(-r, r))
        X = lambda v: Vector((v[0] * k, v[1], v[2]))
        nm = lambda b: f'{side}Wing{b}'
        # ---- its skeleton, built as the left one (x out), turned to its side at the end ----
        R0, R = Vector((0.045, 0.07, 1.285)), Vector((0.115, 0.135, 1.318))
        E = R + Vector((0.70, 0.42, 0.58)).normalized() * jit(0.37)
        U = Vector((0.93, 0.22, 0.30)).normalized()
        W = E + U * jit(0.92)
        Dn = Vector((0, 0.38, -1.0)); Dn = (Dn - U * Dn.dot(U)).normalized()
        N = U.cross(Dn).normalized()                      # (out of its back face: behind her)
        H = R.lerp(E, 0.2)                               # (where the skin behind the arm comes home to it)
        fingers = {}
        for dg, th, L, curl, cup in ((2, -4, 1.2, 6, 0.05), (3, 27, 1.62, 10, 0.07), (4, 68, 1.42, 11, 0.08), (5, 114, 1.3, 7, 0.06)):
            th = math.radians(th + rng.uniform(-2.5, 2.5)); L = jit(L); cu = math.radians(curl + rng.uniform(-3, 3))
            P, p = [W.copy()], W.copy()
            for i in range(1, 25):
                s = i / 24; a = th + cu * s
                p = p + (U * math.cos(a) + Dn * math.sin(a)) * (L / 24)
                P.append(p + N * cup * L * s * s)
            fingers[dg] = P
        dth = (U * 0.35 - Dn * 0.85 - N * 0.3).normalized()
        thumb = [W + dth * (0.11 * i / 6) for i in range(7)]
        arm_pts = [R.lerp(E, i / 14) for i in range(15)] + [E.lerp(W, i / 22) for i in range(1, 23)]
        # ---- its bones (head, tail, parent) ----
        bl = [(nm('Root'), R0, R, 'chest'), (nm('Arm'), R, E, nm('Root')), (nm('Fore'), E, W, nm('Arm')),
              (nm('Hand'), W, W + U * 0.08, nm('Fore')), (nm('Thumb'), W, thumb[-1], nm('Hand'))]
        FR = [0, 0.42, 0.72, 1.0]
        for dg, P in fingers.items():
            D = _plen(P); par = nm('Hand')
            for q, c in enumerate('abc'):
                bl.append((nm(f'F{dg}{c}'), _along(P, FR[q], D), _along(P, FR[q + 1], D), par)); par = nm(f'F{dg}{c}')
        made_bones += [(n_, X(h), X(t), p_) for n_, h, t, p_ in bl]
        Lre, Lew, Leh = (E - R).length, (W - E).length, (E - H).length
        sp_arm = (arm_pts, [nm('Arm'), nm('Fore')], [0, Lre / (Lre + Lew), 1])
        back_pts = [W.lerp(E, i / 22) for i in range(23)] + [E.lerp(H, i / 10) for i in range(1, 11)]
        sp_back = (back_pts, [nm('Fore'), nm('Arm')], [0, Lew / (Lew + Leh), 1])
        sp_f = {dg: (P, [nm(f'F{dg}{c}') for c in 'abc'], FR) for dg, P in fingers.items()}

        # ---- its skin: between each pair of spokes a grid, along them (s) and across (t) ----
        V, Fc, Wt, Col = [], [], [], []
        def sector(A, B, nt, scallop=True, lead=None, cam=0.11, ns=26, deep=(0.2, 0.3)):
            PA, PB = A[0], B[0]; DA, DB = _plen(PA), _plen(PB)
            tipA, tipB = PA[-1], PB[-1]; gap = (tipB - tipA).length
            inward = (W - tipA.lerp(tipB, 0.5)); inward = (inward - N * inward.dot(N)).normalized()
            depth = gap * rng.uniform(*deep) if scallop else 0.0
            ph = rng.uniform(0, 6.3)
            tears = [(rng.uniform(0.15, 0.85), rng.uniform(0.03, 0.06), gap * rng.uniform(0.06, 0.12)) for _ in range(int(rng.integers(0, 3)))] if scallop else []
            nv = max(1, nt // 4); veins = [((q + 0.5 + rng.uniform(-0.25, 0.25)) / nv, rng.uniform(0, 6.3), rng.uniform(0.15, 0.3)) for q in range(nv)]
            base = len(V)
            for i in range(ns + 1):
                s = 0.02 + 0.98 * i / ns
                a, b = _along(PA, s, DA), _along(PB, s, DB)
                if lead is not None:
                    b = a + lead(s)
                wa, wb = _chain_w(A[1], A[2], s), _chain_w(B[1], B[2], s)
                for j in range(nt + 1):
                    t = j / nt
                    p = a.lerp(b, t)
                    bow = math.sin(math.pi * t) ** 0.9 * (1 + 0.1 * math.sin(3 * math.pi * t + ph))
                    for t0, w0, d0 in tears:
                        bow += d0 / max(depth, 1e-4) * max(0.0, 1 - abs(t - t0) / w0) if depth > 0 else 0
                    p = p + inward * depth * bow * s ** 2.6
                    loc = (a - b).length
                    vein = 0.0
                    for tv, pv, av in veins:
                        # (each vein out from near the wrist, wandering; past half its length a branch off it, thinner)
                        tc = tv + 0.05 * math.sin(5 * s + pv) + av * 0.15 * s
                        vein = max(vein, max(0.0, 1 - abs(t - tc) * nt / 1.25) * float(sm(0.08, 0.3, s)) * (1 - float(sm(0.86, 0.99, s))))
                        tb = tc + (0.5 if pv > 3.15 else -0.5) * (s - 0.45) * av * 1.6
                        vein = max(vein, 0.7 * max(0.0, 1 - abs(t - tb) * nt / 0.9) * float(sm(0.45, 0.55, s)) * (1 - float(sm(0.8, 0.95, s))))
                    p = p + N * (cam * math.sin(math.pi * t) * min(1.0, s * 1.6) * loc + 0.006 * math.sin(math.pi * t * nt * 0.5 + ph) * s ** 4 - 0.004 * vein)
                    V.append(p)
                    w = {}
                    for d_, f_ in ((wa, 1 - t), (wb, t)):
                        for bn, x in d_.items():
                            w[bn] = w.get(bn, 0) + x * f_
                    Wt.append(w)
                    near = float(sm(0.0, 0.2, min(t, 1 - t)))
                    c = SKIN_D + (SKIN_M - SKIN_D) * (0.35 + 0.65 * near) * min(1.0, s * 1.3)
                    c = c + (SKIN_E - c) * float(sm(0.62, 0.97, s)) * near
                    c = c + (VEIN - c) * vein * 0.95
                    if i == ns:
                        c = RIM
                    Col.append(c)
            for i in range(ns):
                for j in range(nt):
                    q = base + i * (nt + 1) + j
                    Fc.append((q, q + 1, q + nt + 2, q + nt + 1))
        up_lead = lambda s: (-Dn) * (0.09 * math.sin(math.pi * s) ** 0.8)
        sector(sp_arm, sp_arm, 4, scallop=False, lead=up_lead, cam=0.02)
        sector(sp_f[2], sp_f[3], 9)
        sector(sp_f[3], sp_f[4], 14)
        sector(sp_f[4], sp_f[5], 14)
        sector(sp_f[5], sp_back, 20, cam=0.08, deep=(0.1, 0.15))
        skin = (V, Fc, Wt, Col)

        # ---- its bones, thick at the arm, thin to the fingertips; knuckles; the root sunk in her back ----
        V, Fc, Wt, Col = [], [], [], []
        def chain_tube(P, rad, chain, n=8, tip=None, cap=True, col=lambda s: BONE_C):
            D = _plen(P); RR = [rad(D[i] / D[-1]) for i in range(len(P))]
            v0 = len(V); st = _tube(V, Fc, P, RR, n, tip, cap)
            for i in range(len(P)):
                s = D[i] / D[-1]; w = chain(s)
                for _ in range(n):
                    Wt.append(w); Col.append(col(s))
            for _ in range(len(V) - len(Wt)):
                Wt.append(chain(1.0)); Col.append(col(1.0))
            # (the cap at its start: the first point after the rings, given the start's bones)
            if cap:
                Wt[v0 + len(P) * n] = chain(0.0)
        bump = lambda s, at, w, h: h * max(0.0, 1 - abs(s - at) / w) ** 2
        root_pts = [R0.lerp(R, i / 6) for i in range(7)] + [R.lerp(E, 0.04 * i) for i in range(1, 4)]
        chain_tube(root_pts, lambda s: 0.05 - 0.012 * s, lambda s: {nm('Root'): 1.0} if s < 0.6 else {nm('Root'): 0.5, nm('Arm'): 0.5}, n=10)
        fr_e = Lre / (Lre + Lew)
        arm_rad = lambda s: (0.04 - 0.012 * min(s / fr_e, 1) + bump(s, fr_e, 0.08, 0.012) + 0.008 * math.sin(math.pi * min(s / fr_e, 1)) if s < fr_e
                             else 0.028 - 0.008 * (s - fr_e) / (1 - fr_e) + bump(s, fr_e, 0.08, 0.012) + bump(s, 1.0, 0.06, 0.01))
        chain_tube(arm_pts, arm_rad, lambda s: _chain_w(sp_arm[1], sp_arm[2], s), n=10)
        for dg, P in fingers.items():
            r0 = 0.019 if dg == 3 else 0.017
            chain_tube(P, lambda s, r0=r0: r0 * (1 - 0.7 * s) + bump(s, 0.42, 0.06, 0.004) + bump(s, 0.72, 0.05, 0.003) + bump(s, 0.0, 0.05, 0.006),
                       lambda s, dg=dg: _chain_w(sp_f[dg][1], FR, s), n=7, col=lambda s: BONE_C + (BONE2_C - BONE_C) * s)
        chain_tube(thumb, lambda s: 0.016 - 0.004 * s, lambda s: {nm('Thumb'): 1.0}, n=7)
        bones_ = (V, Fc, Wt, Col)

        # ---- its claw: hooked, off the thumb, down toward the leading edge ----
        V, Fc, Wt, Col = [], [], [], []
        hook = [thumb[-1] + dth * (0.05 * math.sin(a)) + (Dn * 0.6 + N * 0.2).normalized() * (0.05 * (1 - math.cos(a))) for a in np.linspace(0, 1.9, 9)]
        _tube(V, Fc, hook, [0.012 * (1 - 0.85 * i / 8) for i in range(9)], 6, tip=hook[-1] + (hook[-1] - hook[-2]) * 0.8)
        for _ in V:
            Wt.append({nm('Thumb'): 1.0}); Col.append(np.array((0, 0, 0)))
        claw = (V, Fc, Wt, Col)

        for key, (V, Fc, Wt, Col), mat in (('skin', skin, 'skin'), ('bone', bones_, 'bone'), ('claw', claw, 'claw')):
            me = bpy.data.meshes.new(f'{prefix} wing {key}{0 if k > 0 else 1}')
            Vx = [X(v) for v in V]
            Fx = Fc if k > 0 else [tuple(reversed(f)) for f in Fc]
            me.from_pydata([tuple(v) for v in Vx], [], Fx); me.update()
            if key != 'claw':
                at = me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT')
                at.data.foreach_set('color', np.array([(*c, 1.0) for c in Col], dtype=np.float32).ravel())
            ob = link(bpy.data.objects.new(me.name, me)); ob.data.materials.append(mats[mat])
            smooth_shade(ob)
            groups = {}
            for vi, w in enumerate(Wt):
                top = sorted(w.items(), key=lambda x: -x[1])[:4]; tot = sum(x for _, x in top) or 1
                for bn, x in top:
                    if x / tot > 0.004:
                        groups.setdefault(bn, []).append((vi, x / tot))
            for bn, lst in groups.items():
                g = ob.vertex_groups.new(name=bn)
                for vi, x in lst:
                    g.add([vi], x, 'REPLACE')
            objs.append(ob)
    # ---- the bones themselves, under her chest ----
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.selected_objects:
        o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    for n_, h, t, p_ in made_bones:
        b = eb.new(n_); b.head = h; b.tail = t; b.parent = eb[p_]
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob in objs:
        ob.parent = arm; ob.matrix_parent_inverse.identity()
        mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
        outline(ob, 0.0016 if 'claw' not in ob.name else 0.001)
    print('wings:', {o.name: (len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in objs})
    return objs


def make_wings_r2(arm, prefix):
    """Round 2 (3e0087c), kept as it was: WING_ROUND = 2. Its joints are round 3's, to the digit."""
    BONE_C, BONE2_C = np.array(srgb('#1a0c11')), np.array(srgb('#33141c'))
    SKIN_D, SKIN_M, SKIN_E, VEIN, RIM = (np.array(srgb(h)) for h in ('#360a15', '#561222', '#7e1f31', '#1a0309', '#2c0810'))
    mats = {'skin': toon_attr('CM wing skin', 'Dye', shade=(0.4, 0.3, 0.36), spec=0.12, rim=0.15),
            'bone': toon_attr('CM wing bone', 'Dye', shade=(0.45, 0.4, 0.45), spec=0.15, rim=0.1),
            'claw': toon('CM wing claw', srgb('#2a0d14'), srgb('#0c0306'), spec=0.7, rim=0.35)}
    made_bones, objs = [], []
    for side, k, seed in (('L', 1, 23), ('R', -1, 57)):
        rng = np.random.default_rng(seed)
        jit = lambda a, r=0.035: a * (1 + rng.uniform(-r, r))
        X = lambda v: Vector((v[0] * k, v[1], v[2]))
        nm = lambda b: f'{side}Wing{b}'
        # ---- its skeleton, built as the left one (x out), turned to its side at the end ----
        R0, R = Vector((0.045, 0.07, 1.285)), Vector((0.115, 0.135, 1.318))
        E = R + Vector((0.70, 0.42, 0.58)).normalized() * jit(0.37)
        U = Vector((0.93, 0.22, 0.30)).normalized()
        W = E + U * jit(0.92)
        Dn = Vector((0, 0.38, -1.0)); Dn = (Dn - U * Dn.dot(U)).normalized()
        N = U.cross(Dn).normalized()                      # (out of its back face: behind her)
        H = R.lerp(E, 0.2)                               # (where the skin behind the arm comes home to it)
        fingers = {}
        for dg, th, L, curl, cup in ((2, -4, 1.2, 6, 0.05), (3, 27, 1.62, 10, 0.07), (4, 68, 1.42, 11, 0.08), (5, 114, 1.3, 7, 0.06)):
            th = math.radians(th + rng.uniform(-2.5, 2.5)); L = jit(L); cu = math.radians(curl + rng.uniform(-3, 3))
            P, p = [W.copy()], W.copy()
            for i in range(1, 25):
                s = i / 24; a = th + cu * s
                p = p + (U * math.cos(a) + Dn * math.sin(a)) * (L / 24)
                P.append(p + N * cup * L * s * s)
            fingers[dg] = P
        dth = (U * 0.35 - Dn * 0.85 - N * 0.3).normalized()
        thumb = [W + dth * (0.11 * i / 6) for i in range(7)]
        arm_pts = [R.lerp(E, i / 14) for i in range(15)] + [E.lerp(W, i / 22) for i in range(1, 23)]
        # ---- its bones (head, tail, parent) ----
        bl = [(nm('Root'), R0, R, 'chest'), (nm('Arm'), R, E, nm('Root')), (nm('Fore'), E, W, nm('Arm')),
              (nm('Hand'), W, W + U * 0.08, nm('Fore')), (nm('Thumb'), W, thumb[-1], nm('Hand'))]
        FR = [0, 0.42, 0.72, 1.0]
        for dg, P in fingers.items():
            D = _plen(P); par = nm('Hand')
            for q, c in enumerate('abc'):
                bl.append((nm(f'F{dg}{c}'), _along(P, FR[q], D), _along(P, FR[q + 1], D), par)); par = nm(f'F{dg}{c}')
        made_bones += [(n_, X(h), X(t), p_) for n_, h, t, p_ in bl]
        Lre, Lew = (E - R).length, (W - E).length
        # (round 2: the skin behind the arm comes down from the elbow to her flank at her waist, not back to the arm; carried
        # there by the wing's root, which stands on her chest and is never turned: so it follows her and goes when they go)
        A, Sh = Vector((0.29, 0.23, 1.05)), Vector((0.17, 0.205, 1.3))
        Les, Lsa = (Sh - E).length, (A - Sh).length
        sp_arm = (arm_pts, [nm('Arm'), nm('Fore')], [0, Lre / (Lre + Lew), 1], 0.05)
        # (and from the elbow over the back of the shoulder, so that where the arm comes out of her is under skin)
        back_pts = [W.lerp(E, i / 22) for i in range(23)] + [E.lerp(Sh, i / 8) for i in range(1, 9)] + [Sh.lerp(A, i / 10) for i in range(1, 11)]
        Lb = Lew + Les + Lsa
        sp_back = (back_pts, [nm('Fore'), nm('Arm'), nm('Root')], [0, Lew / Lb, (Lew + Les) / Lb, 1], 0.08)
        sp_f = {dg: (P, [nm(f'F{dg}{c}') for c in 'abc'], FR, 0.05) for dg, P in fingers.items()}
        flen = {dg: _plen(P)[-1] for dg, P in fingers.items()}
        # (two or three real notches in its trailing edge, in panels of their own choosing: never the same left and right)
        notched = set(rng.choice([1, 2, 3, 4], size=int(rng.integers(2, 4)), replace=False).tolist())

        # ---- its skin: between each pair of spokes a grid, along them (s) and across (t) ----
        V, Fc, Wt, Col = [], [], [], []
        def sector(A_, B_, nt, scallop=True, lead=None, cam=0.085, ns=26, deep=(0.2, 0.25), L0=1.0, notch=False):
            PA, PB = A_[0], B_[0]; DA, DB = _plen(PA), _plen(PB)
            tipA, tipB = PA[-1], PB[-1]
            inward = (W - tipA.lerp(tipB, 0.5)); inward = (inward - N * inward.dot(N)).normalized()
            depth = L0 * rng.uniform(*deep) if scallop else 0.0
            ph = rng.uniform(0, 6.3)
            cut = (rng.uniform(0.3, 0.7), rng.uniform(0.07, 0.11), rng.uniform(0.13, 0.2)) if notch else None
            nv = max(1, nt // 4); veins = [((q + 0.5 + rng.uniform(-0.25, 0.25)) / nv, rng.uniform(0, 6.3), rng.uniform(0.15, 0.3)) for q in range(nv)]
            base = len(V)
            for i in range(ns + 1):
                s = 0.02 + 0.98 * i / ns
                a, b = _along(PA, s, DA), _along(PB, s, DB)
                if lead is not None:
                    b = a + lead(s)
                wa, wb = _chain_w(A_[1], A_[2], s, A_[3]), _chain_w(B_[1], B_[2], s, B_[3])
                loc = (a - b).length
                for j in range(nt + 1):
                    t = j / nt
                    p = a.lerp(b, t)
                    bow = math.sin(math.pi * t) ** 0.85 * (1 + 0.12 * math.sin(3 * math.pi * t + ph))
                    p = p + inward * depth * bow * s ** 2.0
                    if cut:
                        p = p + inward * cut[2] * max(0.0, 1 - abs(t - cut[0]) / cut[1]) * s ** 8
                    vein = 0.0
                    for tv, pv, av in veins:
                        # (each vein out from near the wrist, wandering; past half its length a branch off it)
                        tc = tv + 0.05 * math.sin(5 * s + pv) + av * 0.15 * s
                        vein = max(vein, max(0.0, 1 - abs(t - tc) * nt / 1.7) * float(sm(0.06, 0.25, s)) * (1 - float(sm(0.88, 0.99, s))))
                        tb = tc + (0.5 if pv > 3.15 else -0.5) * (s - 0.45) * av * 1.6
                        vein = max(vein, 0.8 * max(0.0, 1 - abs(t - tb) * nt / 1.3) * float(sm(0.45, 0.55, s)) * (1 - float(sm(0.82, 0.96, s))))
                    # (each panel bellied behind by up to 8 cm, more where it is wide; a ripple toward its edge; the veins
                    # standing out of it as ridges)
                    belly = cam * math.sin(math.pi * t) * float(sm(0.0, 0.35, s)) * min(1.0, loc / 0.45)
                    p = p + N * (belly + 0.006 * math.sin(math.pi * t * nt * 0.5 + ph) * s ** 4 + 0.008 * vein)
                    V.append(p)
                    w = {}
                    for d_, f_ in ((wa, 1 - t), (wb, t)):
                        for bn, x in d_.items():
                            w[bn] = w.get(bn, 0) + x * f_
                    Wt.append(w)
                    near = float(sm(0.0, 0.2, min(t, 1 - t)))
                    c = SKIN_D + (SKIN_M - SKIN_D) * (0.35 + 0.65 * near) * min(1.0, s * 1.3)
                    c = c + (SKIN_E - c) * float(sm(0.62, 0.97, s)) * near
                    c = c + (VEIN - c) * min(1.0, vein * 1.15)
                    if i == ns:
                        c = RIM
                    Col.append(c)
            for i in range(ns):
                for j in range(nt):
                    q = base + i * (nt + 1) + j
                    Fc.append((q, q + 1, q + nt + 2, q + nt + 1))
        # (before the arm, from the shoulder to the wrist, a broad strip of skin)
        up_lead = lambda s: (-Dn) * (0.17 * math.sin(math.pi * s) ** 0.6)
        sector(sp_arm, sp_arm, 6, scallop=False, lead=up_lead, cam=0.03)
        sector(sp_f[2], sp_f[3], 9, L0=(flen[2] + flen[3]) / 2, notch=1 in notched)
        sector(sp_f[3], sp_f[4], 14, L0=(flen[3] + flen[4]) / 2, notch=2 in notched)
        sector(sp_f[4], sp_f[5], 14, L0=(flen[4] + flen[5]) / 2, notch=3 in notched)
        sector(sp_f[5], sp_back, 22, cam=0.1, deep=(0.18, 0.23), L0=flen[5], notch=4 in notched)

        # ---- its arm and shoulder, of the same skin: sunk in her back, a collar of skin where it comes out over her hair
        # and cape, 17 cm across where it leaves her, 7 a quarter metre on, 3 at the wrist; knuckled ----
        def chain_tube(V, Fc, Wt, Col, P, rad, chain, n=8, tip=None, cap=True, col=lambda s: BONE_C):
            D = _plen(P); RR = [rad(D[i] / D[-1], D[i]) for i in range(len(P))]
            v0 = len(V); _tube(V, Fc, P, RR, n, tip, cap)
            for i in range(len(P)):
                s = D[i] / D[-1]; w = chain(s)
                for _ in range(n):
                    Wt.append(w); Col.append(col(s))
            for _ in range(len(V) - len(Wt)):
                Wt.append(chain(1.0)); Col.append(col(1.0))
            if cap:
                Wt[v0 + len(P) * n] = chain(0.0)
        bump = lambda x, at, w, h: h * max(0.0, 1 - abs(x - at) / w) ** 2
        shoulder = [R0.lerp(R, i / 6) for i in range(6)] + arm_pts
        Ls = _plen(shoulder); d_R = Ls[6]; d_E = d_R + Lre; d_W = d_E + Lew
        def arm_r(s, d):
            u = d - d_R                                   # (from where the arm leaves her: below 0, in her back)
            if u < 0:
                return 0.05 + 0.035 * float(sm(-0.1, 0.0, u))
            r = 0.085 + (0.035 - 0.085) * float(sm(0.0, 0.26, u)) + 0.006 * math.sin(math.pi * min(u / Lre, 1))
            if d > d_E:
                r = 0.03 + (0.015 - 0.03) * (d - d_E) / Lew
            return r + bump(d, d_E, 0.07, 0.014) + bump(d, d_W, 0.05, 0.012)
        frs = [0, (d_R + 0.03) / d_W, d_E / d_W, 1]
        flesh = lambda s: (SKIN_D * 0.8 + BONE_C * 0.2) if s * d_W > d_E else SKIN_D * 0.9
        chain_tube(V, Fc, Wt, Col, shoulder, arm_r, lambda s: _chain_w([nm('Root'), nm('Arm'), nm('Fore')], frs, s, 0.03), n=10, col=flesh)
        skin = (V, Fc, Wt, Col)

        # ---- its fingers, black, knuckled, each ending in a point; its thumb ----
        V, Fc, Wt, Col = [], [], [], []
        for dg, P in fingers.items():
            r0 = 0.024 if dg == 3 else 0.021
            T = (P[-1] - P[-2]).normalized()
            chain_tube(V, Fc, Wt, Col, P, lambda s, d, r0=r0: r0 * (1 - 0.72 * s) + bump(s, 0.42, 0.05, 0.008) + bump(s, 0.72, 0.045, 0.006) + bump(s, 0.0, 0.05, 0.01),
                       lambda s, dg=dg: _chain_w(sp_f[dg][1], FR, s), n=6, tip=P[-1] + T * 0.06, col=lambda s: BONE_C + (BONE2_C - BONE_C) * s)
        chain_tube(V, Fc, Wt, Col, thumb, lambda s, d: 0.022 - 0.006 * s, lambda s: {nm('Thumb'): 1.0}, n=6)
        bones_ = (V, Fc, Wt, Col)

        # ---- its claw: hooked, off the thumb, twice the first one ----
        V, Fc, Wt, Col = [], [], [], []
        hook = [thumb[-1] + dth * (0.1 * math.sin(a)) + (Dn * 0.6 + N * 0.2).normalized() * (0.1 * (1 - math.cos(a))) for a in np.linspace(0, 1.9, 9)]
        _tube(V, Fc, hook, [0.024 * (1 - 0.85 * i / 8) for i in range(9)], 6, tip=hook[-1] + (hook[-1] - hook[-2]) * 0.8)
        for _ in V:
            Wt.append({nm('Thumb'): 1.0}); Col.append(np.array((0, 0, 0)))
        claw = (V, Fc, Wt, Col)

        for key, (V, Fc, Wt, Col), mat in (('skin', skin, 'skin'), ('bone', bones_, 'bone'), ('claw', claw, 'claw')):
            me = bpy.data.meshes.new(f'{prefix} wing {key}{0 if k > 0 else 1}')
            Vx = [X(v) for v in V]
            Fx = Fc if k > 0 else [tuple(reversed(f)) for f in Fc]
            me.from_pydata([tuple(v) for v in Vx], [], Fx); me.update()
            if key != 'claw':
                at = me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT')
                at.data.foreach_set('color', np.array([(*c, 1.0) for c in Col], dtype=np.float32).ravel())
            ob = link(bpy.data.objects.new(me.name, me)); ob.data.materials.append(mats[mat])
            smooth_shade(ob)
            groups = {}
            for vi, w in enumerate(Wt):
                top = sorted(w.items(), key=lambda x: -x[1])[:4]; tot = sum(x for _, x in top) or 1
                for bn, x in top:
                    if x / tot > 0.004:
                        groups.setdefault(bn, []).append((vi, x / tot))
            for bn, lst in groups.items():
                g = ob.vertex_groups.new(name=bn)
                for vi, x in lst:
                    g.add([vi], x, 'REPLACE')
            objs.append(ob)
    # ---- the bones themselves, under her chest ----
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.selected_objects:
        o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    for n_, h, t, p_ in made_bones:
        b = eb.new(n_); b.head = h; b.tail = t; b.parent = eb[p_]
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob in objs:
        ob.parent = arm; ob.matrix_parent_inverse.identity()
        mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
        outline(ob, 0.0016 if 'claw' not in ob.name else 0.001)
    print('wings:', {o.name: (len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in objs})
    return objs


def make_wings(arm, prefix):
    BONE_C, BONE2_C = np.array(srgb('#1a0c11')), np.array(srgb('#33141c'))
    SKIN_D, SKIN_M, SKIN_E, VEIN, RIM = (np.array(srgb(h)) for h in ('#360a15', '#561222', '#7e1f31', '#1a0309', '#2c0810'))
    mats = {'skin': toon_attr('CM wing skin', 'Dye', shade=(0.4, 0.3, 0.36), spec=0.12, rim=0.15),
            'bone': toon_attr('CM wing bone', 'Dye', shade=(0.45, 0.4, 0.45), spec=0.15, rim=0.1),
            'claw': toon('CM wing claw', srgb('#2a0d14'), srgb('#0c0306'), spec=0.7, rim=0.35)}
    made_bones, objs = [], []
    for side, k, seed in (('L', 1, 23), ('R', -1, 57)):
        rng = np.random.default_rng(seed)
        jit = lambda a, r=0.035: a * (1 + rng.uniform(-r, r))
        X = lambda v: Vector((v[0] * k, v[1], v[2]))
        nm = lambda b: f'{side}Wing{b}'
        # ---- its skeleton, built as the left one (x out), turned to its side at the end ----
        R0, R = Vector((0.045, 0.07, 1.285)), Vector((0.115, 0.135, 1.318))
        E = R + Vector((0.70, 0.42, 0.58)).normalized() * jit(0.37)
        U = Vector((0.93, 0.22, 0.30)).normalized()
        W = E + U * jit(0.92)
        Dn = Vector((0, 0.38, -1.0)); Dn = (Dn - U * Dn.dot(U)).normalized()
        N = U.cross(Dn).normalized()                      # (out of its back face: behind her)
        H = R.lerp(E, 0.2)                               # (where the skin behind the arm comes home to it)
        fingers = {}
        for dg, th, L, curl, cup in ((2, -4, 1.2, 6, 0.05), (3, 27, 1.62, 10, 0.07), (4, 68, 1.42, 11, 0.08), (5, 114, 1.3, 7, 0.06)):
            th = math.radians(th + rng.uniform(-2.5, 2.5)); L = jit(L); cu = math.radians(curl + rng.uniform(-3, 3))
            P, p = [W.copy()], W.copy()
            for i in range(1, 25):
                s = i / 24; a = th + cu * s
                p = p + (U * math.cos(a) + Dn * math.sin(a)) * (L / 24)
                P.append(p + N * cup * L * s * s)
            fingers[dg] = P
        dth = (U * 0.35 - Dn * 0.85 - N * 0.3).normalized()
        thumb = [W + dth * (0.11 * i / 6) for i in range(7)]
        arm_pts = [R.lerp(E, i / 14) for i in range(15)] + [E.lerp(W, i / 22) for i in range(1, 23)]
        # ---- its bones (head, tail, parent) ----
        bl = [(nm('Root'), R0, R, 'chest'), (nm('Arm'), R, E, nm('Root')), (nm('Fore'), E, W, nm('Arm')),
              (nm('Hand'), W, W + U * 0.08, nm('Fore')), (nm('Thumb'), W, thumb[-1], nm('Hand'))]
        FR = [0, 0.42, 0.72, 1.0]
        for dg, P in fingers.items():
            D = _plen(P); par = nm('Hand')
            for q, c in enumerate('abc'):
                bl.append((nm(f'F{dg}{c}'), _along(P, FR[q], D), _along(P, FR[q + 1], D), par)); par = nm(f'F{dg}{c}')
        made_bones += [(n_, X(h), X(t), p_) for n_, h, t, p_ in bl]
        Lre, Lew = (E - R).length, (W - E).length
        # (the skin behind the arm: from the last finger over the back of the shoulder down to her flank, carried there by
        # the wing's root, which stands on her chest and is never turned)
        A, Sh = Vector((0.29, 0.23, 1.05)), Vector((0.17, 0.205, 1.3))
        Les, Lsa = (Sh - E).length, (A - Sh).length
        sp_arm = (arm_pts, [nm('Arm'), nm('Fore')], [0, Lre / (Lre + Lew), 1], 0.05)
        back_pts = [W.lerp(E, i / 22) for i in range(23)] + [E.lerp(Sh, i / 8) for i in range(1, 9)] + [Sh.lerp(A, i / 10) for i in range(1, 11)]
        Lb = Lew + Les + Lsa
        sp_back = (back_pts, [nm('Fore'), nm('Arm'), nm('Root')], [0, Lew / Lb, (Lew + Les) / Lb, 1], 0.08)
        sp_f = {dg: (P, [nm(f'F{dg}{c}') for c in 'abc'], FR, 0.05) for dg, P in fingers.items()}
        flen = {dg: _plen(P)[-1] for dg, P in fingers.items()}
        # (round 3: two notches a wing, a quarter metre deep or more, in two of its three outer panels: other ones left and right)
        notched = set(rng.choice([1, 2, 3], size=2, replace=False).tolist())

        # ---- its skin: between each pair of spokes a grid, along them (s) and across (t). Across, the points are drawn
        # close where a vein runs (each row its own spacing, never crossing), so that a vein 1 to 3 cm wide is drawn as a
        # line and not lost between two points ----
        V, Fc, Wt, Col = [], [], [], []
        def sector(A_, B_, nt, scallop=True, lead=None, cam=0.085, ns=22, deep=(0.2, 0.25), L0=1.0, notch=False, flank=False):
            PA, PB = A_[0], B_[0]; DA, DB = _plen(PA), _plen(PB)
            tipA, tipB = PA[-1], PB[-1]
            inward = (W - tipA.lerp(tipB, 0.5)); inward = (inward - N * inward.dot(N)).normalized()
            depth = L0 * rng.uniform(*deep) if scallop else 0.0
            ph = rng.uniform(0, 6.3)
            cut = (rng.uniform(0.35, 0.65), rng.uniform(0.09, 0.13), rng.uniform(0.25, 0.3)) if notch else None
            # (three veins a panel: one along it from near the wrist, and two branches off it toward the edge, one each side)
            m0, mph = rng.uniform(0.42, 0.58), rng.uniform(0, 6.3)
            b1s, b1d = rng.uniform(0.25, 0.38), rng.uniform(0.18, 0.28)
            b2s, b2d = rng.uniform(0.5, 0.62), -rng.uniform(0.16, 0.26)
            def veins_at(s):
                tm = m0 + 0.06 * math.sin(4 * s + mph)
                out = [(tm, float(sm(0.04, 0.12, s)) * (1 - float(sm(0.9, 0.98, s))))] if lead is None else []
                for bs, bd in ((b1s, b1d), (b2s, b2d)):
                    if lead is None and s > bs:
                        f = (s - bs) / (1 - bs)
                        out.append((min(0.95, max(0.05, tm + bd * f ** 0.8)), float(sm(bs, bs + 0.05, s)) * (1 - float(sm(0.9, 0.98, s)))))
                return out
            base = len(V)
            for i in range(ns + 1):
                s = 0.02 + 0.98 * i / ns
                a, b = _along(PA, s, DA), _along(PB, s, DB)
                if lead is not None:
                    b = a + lead(s)
                wa, wb = _chain_w(A_[1], A_[2], s, A_[3]), _chain_w(B_[1], B_[2], s, B_[3])
                loc = max((a - b).length, 1e-4)
                hw = 0.014 + (0.005 - 0.014) * s                     # (a vein's half width: 2.8 cm near the wrist to 1 cm)
                vs = veins_at(s)
                # (where the points fall across this row: denser about each vein)
                tt = np.linspace(0, 1, 401); rho = np.ones_like(tt)
                for tc, on in vs:
                    if on > 0.05:
                        rho += 5.0 * np.exp(-((tt - tc) * loc / (hw * 1.6)) ** 2)
                cdf = np.concatenate([[0], np.cumsum((rho[1:] + rho[:-1]) / 2)]); cdf /= cdf[-1]
                ts = np.interp(np.linspace(0, 1, nt + 1), cdf, tt); ts[0], ts[-1] = 0.0, 1.0
                for j in range(nt + 1):
                    t = float(ts[j])
                    p = a.lerp(b, t)
                    bow = math.sin(math.pi * t) ** 0.85 * (1 + 0.12 * math.sin(3 * math.pi * t + ph))
                    p = p + inward * depth * bow * s ** 2.0
                    if cut:
                        # (a notch: its rows drawn in over a length half again its depth, so that none folds over another)
                        reach = min(0.9, cut[2] * 1.6 / L0)
                        p = p + inward * cut[2] * max(0.0, 1 - abs(t - cut[0]) / cut[1]) ** 0.7 * float(sm(1 - reach, 1.0, s))
                    vein = 0.0
                    for tc, on in vs:
                        d = abs(t - tc) * loc
                        vein = max(vein, on * float(sm(hw, hw * 0.55, d)))
                    belly = cam * math.sin(math.pi * t) * float(sm(0.0, 0.35, s)) * min(1.0, loc / 0.45)
                    p = p + N * (belly + 0.006 * math.sin(math.pi * t * nt * 0.5 + ph) * s ** 4 + 0.003 * vein)
                    V.append(p)
                    w = {}
                    for d_, f_ in ((wa, 1 - t), (wb, t)):
                        for bn, x in d_.items():
                            w[bn] = w.get(bn, 0) + x * f_
                    Wt.append(w)
                    near = float(sm(0.0, 0.2, min(t, 1 - t)))
                    c = SKIN_D + (SKIN_M - SKIN_D) * (0.35 + 0.65 * near) * min(1.0, s * 1.3)
                    c = c + (SKIN_E - c) * float(sm(0.62, 0.97, s)) * near
                    if flank:
                        # (thinner toward her flank: a tone lighter there, the light through it)
                        c = c + (SKIN_E - c) * 0.45 * float(sm(0.5, 1.0, s)) * float(sm(0.4, 1.0, t))
                    c = c * (1 - 0.55 * vein)
                    if i == ns:
                        c = RIM
                    Col.append(c)
            for i in range(ns):
                for j in range(nt):
                    q = base + i * (nt + 1) + j
                    Fc.append((q, q + 1, q + nt + 2, q + nt + 1))
        up_lead = lambda s: (-Dn) * (0.17 * math.sin(math.pi * s) ** 0.6)
        sector(sp_arm, sp_arm, 6, scallop=False, lead=up_lead, cam=0.03)
        sector(sp_f[2], sp_f[3], 12, L0=(flen[2] + flen[3]) / 2, notch=1 in notched)
        sector(sp_f[3], sp_f[4], 18, L0=(flen[3] + flen[4]) / 2, notch=2 in notched)
        sector(sp_f[4], sp_f[5], 18, L0=(flen[4] + flen[5]) / 2, notch=3 in notched)
        sector(sp_f[5], sp_back, 24, cam=0.1, deep=(0.18, 0.23), L0=flen[5], flank=True)

        # ---- tubes of an oval section: `R` across, `Rn` along `up` (the thin way) ----
        def etube(V, Fc, P, R_, Rn, up, n=8, tip=None, cap=True):
            T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
            starts = []
            for p, t, r, rn, u0 in zip(P, T, R_, Rn, up):
                v = (u0 - t * u0.dot(t)).normalized(); u = t.cross(v)
                starts.append(len(V))
                for j in range(n):
                    a_ = 2 * math.pi * j / n; V.append(p + u * (math.cos(a_) * r) + v * (math.sin(a_) * rn))
            for i in range(len(P) - 1):
                a0, b0 = starts[i], starts[i + 1]
                for j in range(n):
                    jj = (j + 1) % n; Fc.append((a0 + j, a0 + jj, b0 + jj, b0 + j))
            if cap:
                c = len(V); V.append(P[0] - T[0] * min(R_[0], Rn[0]) * 0.5)
                for j in range(n):
                    Fc.append((starts[0] + (j + 1) % n, starts[0] + j, c))
            e = len(V); V.append(tip if tip is not None else P[-1] + T[-1] * min(R_[-1], Rn[-1]) * 0.5)
            for j in range(n):
                Fc.append((starts[-1] + j, starts[-1] + (j + 1) % n, e))
        def chain_etube(V, Fc, Wt, Col, P, rad, chain, col, n=8, tip=None, cap=True):
            D = _plen(P); R_, Rn, up = [], [], []
            for i in range(len(P)):
                r, rn, u0 = rad(D[i] / D[-1], D[i]); R_.append(r); Rn.append(rn); up.append(u0)
            v0 = len(V); etube(V, Fc, P, R_, Rn, up, n, tip, cap)
            for i in range(len(P)):
                s = D[i] / D[-1]; w = chain(s)
                for _ in range(n):
                    Wt.append(w); Col.append(col(s, D[i]))
            for _ in range(len(V) - len(Wt)):
                Wt.append(chain(1.0)); Col.append(col(1.0, D[-1]))
            if cap:
                Wt[v0 + len(P) * n] = chain(0.0)
        bump = lambda x, at, w, h: h * max(0.0, 1 - abs(x - at) / w) ** 2
        # ---- its arm and shoulder, of its skin. The first quarter metre flat against her back, 17 cm by 8, sunk 6 cm into
        # it, a dark crease where it goes in; then 7 cm across, 3 at the wrist; knuckled ----
        BACKN = Vector((0, 1, 0))
        inside = R0 - (R - R0) * 0.5
        shoulder = [inside.lerp(R0, i / 3) for i in range(3)] + [R0.lerp(R, i / 5) for i in range(5)] + [R.lerp(E, i / 10) for i in range(10)] + [E.lerp(W, i / 12) for i in range(13)]
        Ls = _plen(shoulder); d_R = Ls[3 + 5]; d_E = d_R + Lre; d_W = d_E + Lew
        sink = lambda d: 0.06 * (1 - float(sm(0.0, 0.25, d - d_R)))
        shoulder = [p - BACKN * sink(Ls[i]) for i, p in enumerate(shoulder)]
        def arm_r(s, d):
            u = d - d_R
            flat = 1 - float(sm(0.05, 0.25, u))
            if u < 0.25:
                r = 0.085 * float(sm(-0.12, -0.02, u)) * 0.6 + 0.034 if u < 0 else 0.085 + (0.036 - 0.085) * float(sm(0.0, 0.25, u))
                rn = r * (1 - 0.53 * flat) if u >= 0 else r * 0.47
            else:
                r = (0.036 + 0.004 * math.sin(math.pi * min(u / Lre, 1))) if d <= d_E else 0.03 + (0.015 - 0.03) * (d - d_E) / Lew
                rn = r
            k_ = bump(d, d_E, 0.07, 0.014) + bump(d, d_W, 0.05, 0.012)
            # (the thin way: her back's at the shoulder, turning to the wing's own beyond it)
            up = BACKN.lerp(N, float(sm(0.1, 0.3, u))).normalized()
            return r + k_, rn + k_, up
        frs = [0, (d_R + 0.03) / d_W, d_E / d_W, 1]
        def flesh(s, d):
            u = d - d_R
            c = SKIN_D * 0.9 if d <= d_E else SKIN_D * 0.8 + BONE_C * 0.2
            return c * (1 - 0.65 * max(0.0, 1 - abs(u + 0.01) / 0.035))       # (the crease where it goes into her)
        chain_etube(V, Fc, Wt, Col, shoulder, arm_r, lambda s: _chain_w([nm('Root'), nm('Arm'), nm('Fore')], frs, s, 0.03), flesh, n=8)
        skin = (V, Fc, Wt, Col)

        # ---- its fingers: ridges of the same skin, half sunk in it, flattened into it, 2.4 cm across at the wrist to 0.6
        # at the end, each ending in a point; a palm of skin over where they meet; its thumb short, laid along the edge ----
        V, Fc, Wt, Col = [], [], [], []
        FING_C = lambda s, d: SKIN_D * 0.62
        for dg, P in fingers.items():
            Pr = [P[i] for i in range(0, 25, 3)] + ([P[-1]] if (24 % 3) else [])
            T = (P[-1] - P[-2]).normalized()
            rr = lambda s, d: (0.012 + (0.003 - 0.012) * s + bump(s, 0.42, 0.05, 0.002) + bump(s, 0.72, 0.045, 0.0015),
                               (0.012 + (0.003 - 0.012) * s) * 0.55, N)
            chain_etube(V, Fc, Wt, Col, Pr, rr, lambda s, dg=dg: _chain_w(sp_f[dg][1], FR, s), FING_C, n=6, tip=P[-1] + T * 0.05)
        palm = [W - U * 0.05 + (Dn * 0.4 + U).normalized() * (0.13 * i / 6) for i in range(7)]
        chain_etube(V, Fc, Wt, Col, palm, lambda s, d: (0.018 + 0.04 * math.sin(math.pi * min(1, s * 1.05)) ** 0.7, 0.01 + 0.006 * math.sin(math.pi * s), N),
                    lambda s: {nm('Hand'): 1.0}, FING_C, n=8)
        th_dir = (thumb[-1] - thumb[0]).normalized()
        thumb3 = [W + th_dir * (0.07 * i / 3) for i in range(4)]
        chain_etube(V, Fc, Wt, Col, thumb3, lambda s, d: (0.016 - 0.004 * s, 0.012, N), lambda s: {nm('Thumb'): 1.0}, FING_C, n=6)
        bones_ = (V, Fc, Wt, Col)

        # ---- its claw: laid forward along the leading edge, curving down, twice the first one ----
        V, Fc, Wt, Col = [], [], [], []
        fwd = (U * 0.9 - N * 0.25 - Dn * 0.12).normalized()
        st_ = thumb3[-1]
        hook = [st_ + fwd * (0.12 * a / 1.2) + Dn * (0.025 * (a / 1.2) ** 2) for a in np.linspace(0, 1.2, 9)]
        _tube(V, Fc, hook, [0.02 * (1 - 0.85 * i / 8) for i in range(9)], 6, tip=hook[-1] + (hook[-1] - hook[-2]) * 0.8)
        for _ in V:
            Wt.append({nm('Thumb'): 1.0}); Col.append(np.array((0, 0, 0)))
        claw = (V, Fc, Wt, Col)

        for key, (V, Fc, Wt, Col), mat in (('skin', skin, 'skin'), ('bone', bones_, 'bone'), ('claw', claw, 'claw')):
            me = bpy.data.meshes.new(f'{prefix} wing {key}{0 if k > 0 else 1}')
            Vx = [X(v) for v in V]
            Fx = Fc if k > 0 else [tuple(reversed(f)) for f in Fc]
            me.from_pydata([tuple(v) for v in Vx], [], Fx); me.update()
            if key != 'claw':
                at = me.color_attributes.new('Dye', 'FLOAT_COLOR', 'POINT')
                at.data.foreach_set('color', np.array([(*c, 1.0) for c in Col], dtype=np.float32).ravel())
            ob = link(bpy.data.objects.new(me.name, me)); ob.data.materials.append(mats[mat])
            smooth_shade(ob)
            groups = {}
            for vi, w in enumerate(Wt):
                top = sorted(w.items(), key=lambda x: -x[1])[:4]; tot = sum(x for _, x in top) or 1
                for bn, x in top:
                    if x / tot > 0.004:
                        groups.setdefault(bn, []).append((vi, x / tot))
            for bn, lst in groups.items():
                g = ob.vertex_groups.new(name=bn)
                for vi, x in lst:
                    g.add([vi], x, 'REPLACE')
            objs.append(ob)
    # ---- the bones themselves, under her chest ----
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.selected_objects:
        o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    for n_, h, t, p_ in made_bones:
        b = eb.new(n_); b.head = h; b.tail = t; b.parent = eb[p_]
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob in objs:
        ob.parent = arm; ob.matrix_parent_inverse.identity()
        mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
        outline(ob, 0.0016 if 'claw' not in ob.name else 0.001)
    print('wings:', {o.name: (len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in objs})
    return objs


# ================================================================== her head: her own, a face worked in it
# (FACE_ROUND 0: Sister Lize's head, ten melted volumes with a flat front and every feature painted, as she was
# given to the game until 2026-12-06; 1: her own, below, chosen by him with jaw B (« B », 2026-12-06). "remet" is this
# one line. The painting goes with it: tools/carmilla-face.py reads the same number.)
FACE_ROUND = globals().get('FACE_ROUND', 1)
# Her own head is one skin laid out in rows, as Ansel's is (tools/penitent-model.py), its rows close together where
# her face is (1 to 1.6 mm from her brow to her chin, 1 mm under her nose) and its columns close before her: so the
# same points come out of every build, ready for what may later move on them (her lids, her lips). Behind and above,
# where her hair and her crown lie, it is Lize's skull as before (each point cast onto it, then drawn smooth over its
# neighbours above and below: within a fraction of a millimetre), so that nothing laid on her head moves; before, a face: a brow over the hollows her eyes lie in, the eyes themselves rounded under
# their lids, a fine nose with its bridge, its end and its wings, cheekbones and the fall of the cheek to the mouth,
# lips with the line between them and a groove above, the hollow under the lower lip, a small chin standing forward,
# and the corner of her jaw. Nothing stands proud of the face: her lips lie 7 mm behind the end of her nose. Her
# eyes stay where the painting has them (tools/carmilla-face.py), and so does what the game knows of them (`eye:`).
FACE_ROWS = ([0.096, 0.094, 0.091, 0.087, 0.082, 0.076, 0.069, 0.062, 0.056, 0.050, 0.045, 0.040, 0.036]
             + [0.0345 - 0.0016 * i for i in range(44)]          # (brow, eyes, the bridge of her nose: to -0.0343)
             + [-0.0355 - 0.001 * i for i in range(12)]           # (the end of her nose and under it: to -0.0465)
             + [-0.048 - 0.0014 * i for i in range(23)]           # (her lips: to -0.0788)
             + [-0.081 - 0.002 * i for i in range(10)]            # (her chin: to -0.099)
             + [-0.1005 - 0.0012 * i for i in range(11)]          # (under it: to -0.1125)
             + [-0.117, -0.122, -0.128, -0.135, -0.142])
FACE_COLS = 84
# (how far the light falls on her face as on the smooth head under it rather than on its own form: the game's toon
# light cuts one hard step where a surface turns from the sun, and on a face worked as hers is it cut a hard wedge from
# the inner corner of the eye down beside the nose, a stain more than a nose (art-lead, 2026-12-06: « tête bizarre »).
# Drawn halfway and more toward the smooth head, as faces lit in two tones are made, the step falls softly and late;
# the form still reads in profile and against the light. Written as `SoftN`, which the export takes for her normals.)
FACE_SOFT = 0.62
# (less on her nose's ridge and under her brow, so that one small soft shade falls beside her nose from before: drawn as
# much as her cheeks, the nose was one white tick and nothing (taste-critic, round 2))
FACE_SOFT_NOSE = 0.35
FACE_SOFT_JAW = 0.8
# (how wide her face is, before her ears, from under her cheekbones to her chin: one straight line from her width at
# the cheekbones (y 1.53 in the game, which does not move) to 30 mm at her chin's height (her own frame; x1.08 in the
# game: 32), so some 52 mm at her mouth's, against Lize's 61 and 42 (« trop ronde »). Above y 1.53 nothing moves, nor
# behind her ears above their lobes, so her hair, crown and locks lie as they lay; below her ears the under-plane of her
# jaw and her nape are drawn in toward her neck with it. Her lips and her nose keep their places across (the paint and
# the mask are laid there): what lies near her middle at their heights is not drawn in, the rest by a soft knee, the
# chin as a whole, so that it stays round.)
FACE_JAW = (-0.0373, (-0.0832, 0.0296))
# (which jaw: 'r3' the straight line above (round 3, refused by him: « c'est horrible cette machoire, meme de profil,
# trop angulaire », 2026-12-06); 'A', 'B', 'C' soft ones, shown to him side by side to choose: from her cheekbones to her
# chin one convex curve with no straight run and no corner, the chin's end round, the under-plane of her jaw passing
# into a neck kept inside her collar as Lize's was. Half-widths in the game's millimetres at the game's heights (y):
# 'A' a soft oval, 'B' a soft heart (drawn in more below the lips, the chin smaller), 'C' half-way between today's and A.
# Today's: 75.8 at 1.517, 71.4 at the lips (1.504), 59.8 at 1.488, 52.3 at the chin (1.480), 38.8 at 1.468.)
FACE_JAW_MAKE = globals().get('FACE_JAW_MAKE', 'B')      # (his choice, « B », 2026-12-06)
FACE_JAWS = {'A': ((1.517, 72), (1.504, 64), (1.488, 52), (1.480, 41), (1.468, 24), (1.455, 19)),
             'B': ((1.517, 71), (1.504, 60), (1.488, 46), (1.480, 36), (1.468, 20), (1.455, 17)),
             'C': ((1.517, 74), (1.504, 67), (1.488, 56), (1.480, 46), (1.468, 31), (1.455, 22))}


def pchip(x, xs, ys):
    """A curve through the points that never overshoots them (monotone cubic, Fritsch and Carlson); xs rising."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float); h = np.diff(xs); dl = np.diff(ys) / h
    m = np.zeros_like(ys); m[0], m[-1] = dl[0], dl[-1]
    for k in range(1, len(xs) - 1):
        if dl[k - 1] * dl[k] > 0:
            w1_, w2_ = 2 * h[k] + h[k - 1], h[k] + 2 * h[k - 1]; m[k] = (w1_ + w2_) / (w1_ / dl[k - 1] + w2_ / dl[k])
    x = np.clip(x, xs[0], xs[-1]); k = np.clip(np.searchsorted(xs, x) - 1, 0, len(h) - 1); t = (x - xs[k]) / h[k]
    return (ys[k] * (2 * t ** 3 - 3 * t ** 2 + 1) + h[k] * m[k] * (t ** 3 - 2 * t ** 2 + t) + ys[k + 1] * (-2 * t ** 3 + 3 * t ** 2) + h[k] * m[k + 1] * (t ** 3 - t ** 2))
FACE_XS = np.linspace(0, 0.045, 91)


def face_relief(X, DZ):
    """How far each part of her face stands out of the smooth oval of Lize's head (local y: she looks to -y; minus is
    forward), at each point across (X) and up (DZ, from HEAD_C)."""
    g = lambda v, c, w: np.exp(-((v - c) / w) ** 2)
    sml = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))
    ax = np.abs(X)
    d = np.zeros_like(X)
    d -= 0.0016 * g(DZ, 0.0215, 0.0072) * g(ax, 0.028, 0.018)                               # her brow, over her eyes, soft
    d -= 0.0022 * g(DZ, 0.022, 0.0085) * g(ax, 0, 0.016)                                    # and between them, standing a little
    d += 0.0030 * g(ax, 0, 0.0095) * g(DZ, 0.0075, 0.0058)                                  # the root of her nose, set in under it
    d += 0.0038 * g(ax, 0.0295, 0.0125) * g(DZ, 0.0035, 0.0105)                             # the hollows her eyes lie in
    d += 0.0009 * g(ax, 0.0165, 0.0058) * g(DZ, 0.0045, 0.0075)                             # deepest by the root of her nose
    d -= 0.0028 * g(ax, 0.0338, 0.0115) * g(DZ, -0.0025, 0.0066)                            # her eyes, rounded under their lids
    d -= 0.0007 * g(ax, 0.034, 0.013) * g(DZ, 0.0062, 0.0022)                               # the edge of the upper lid
    ridge = sml(0.002, -0.034, DZ); on = sml(-0.0415, -0.0335, DZ) * (1 - sml(0.0, 0.01, DZ))
    d -= (0.0012 + 0.0058 * ridge) * g(ax, 0, 0.0042 + 0.0028 * ridge) * on                 # her nose, from between her brows to its end
    d -= 0.0032 * g(ax, 0, 0.0064) * g(DZ, -0.0338, 0.0058)                                 # its end
    d -= 0.0026 * g(ax, 0.0102, 0.0042) * g(DZ, -0.0398, 0.0046)                            # its wings
    d += 0.0012 * g(ax, 0.0148, 0.0022) * g(DZ, -0.0385, 0.0055)                            # the fold behind them
    d += 0.0007 * g(ax, 0.0058, 0.0022) * g(DZ, -0.0428, 0.0015)                            # her nostrils
    d -= 0.0030 * g(ax, 0, 0.026) * g(DZ, -0.060, 0.02)                                     # about her mouth
    d += 0.0007 * g(ax, 0, 0.0028) * g(DZ, -0.0512, 0.0042)                                 # the groove under her nose
    d -= 0.0027 * g(ax, 0, 0.0155) * g(DZ, -0.0597 + 0.0012 * (ax / 0.0232) ** 2, 0.0027)  # her upper lip
    d -= 0.0036 * g(ax, 0, 0.013) * g(DZ, -0.0660 + 0.0012 * (ax / 0.0232) ** 2, 0.0035)   # her lower lip, fuller
    d += 0.0008 * g(DZ, -0.0628 + 0.0009 * (ax / 0.0232) ** 2, 0.001) * (1 - sml(0.018, 0.0245, ax))   # the line between them
    d += 0.0010 * g(ax, 0.0235, 0.0028) * g(DZ, -0.0618, 0.0028)                            # the corners of her mouth
    if FACE_JAW_MAKE == 'r3':
        d += 0.0016 * g(ax, 0, 0.016) * g(DZ, -0.0745, 0.0045)                              # the hollow under her lower lip
        d -= 0.0085 * g(ax, 0, 0.0145) * g(DZ, -0.0885, 0.0098)                             # her chin, small, forward
    else:
        # (the soft jaws: the hollow under the lip gentler, the chin broader and rounder and set back, never a wedge)
        d += 0.0011 * g(ax, 0, 0.017) * g(DZ, -0.0748, 0.0055)
        d -= 0.0055 * g(ax, 0, 0.019) * g(DZ, -0.0885, 0.0135)
    d -= 0.0040 * g(ax, 0.052, 0.016) * g(DZ, -0.014, 0.0135)                               # her cheekbones
    d += 0.0024 * g(ax, 0.049, 0.016) * g(DZ, -0.052, 0.016)                                # under them, the cheek falls a little
    return d


def make_face_head(name):
    """Her own head (FACE_ROUND 1): rows round her from her crown to her neck, each point cast out from her head's
    upright onto Lize's skull, made smooth, and her face worked into it before (face_relief); then her ears, set on."""
    keep = G['retopo']; G['retopo'] = lambda ob, n: ob
    try:
        base = G['make_head'](name + ' base')                  # (Lize's skull as it was, before it was laid out again)
    finally:
        G['retopo'] = keep
    bm = bmesh.new(); bm.from_mesh(base.data); bm.verts.ensure_lookup_table()
    # (its ears are islands of their own: the skull is the greatest one)
    part = [-1] * len(bm.verts); n_ = 0
    for v0 in bm.verts:
        if part[v0.index] >= 0:
            continue
        stack = [v0]; part[v0.index] = n_
        while stack:
            v = stack.pop()
            for e in v.link_edges:
                o = e.other_vert(v)
                if part[o.index] < 0:
                    part[o.index] = n_; stack.append(o)
        n_ += 1
    big = max(range(n_), key=part.count)
    from mathutils.bvhtree import BVHTree
    faces = [[v.index for v in f.verts] for f in bm.faces if part[f.verts[0].index] == big]
    bvh = BVHTree.FromPolygons([v.co.copy() for v in bm.verts], faces)
    bm.free(); bpy.data.objects.remove(base)
    # (the columns: close together before her, wide behind; t 0 looks straight out of her face)
    u = np.arange(FACE_COLS) / FACE_COLS
    T = 2 * math.pi * u - 0.62 * np.sin(2 * math.pi * u)
    T = np.where(T > math.pi, T - 2 * math.pi, T)
    DZ = np.array(FACE_ROWS)
    TT, ZZ = np.meshgrid(T, DZ)
    S_, C_ = np.sin(TT), np.cos(TT)
    sml = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))
    R = np.zeros_like(TT)
    for i in range(TT.shape[0]):
        for j in range(TT.shape[1]):
            o = Vector((0, HEAD_C.y, HEAD_C.z + ZZ[i, j])); hit = bvh.ray_cast(o, Vector((S_[i, j], -C_[i, j], 0)), 0.3)
            R[i, j] = (hit[0] - o).length if hit[0] is not None else (R[i - 1, j] if i else 0.002)
    # (each row cast onto the voxels of the skull is a little rough: drawn smooth over its neighbours above and below,
    # by a line fitted through each row and its neighbours, each weighed by how near and how much of the height it
    # stands for: so where the rows close up nothing is drawn toward the closer ones, and no crease is made there)
    def blur(A, z, sig):
        dz_ = np.gradient(z); dd = z[None, :] - z[:, None]
        w = np.exp(-(dd / sig) ** 2) * np.abs(dz_)[None, :]
        s0, s1, s2 = w.sum(1), (w * dd).sum(1), (w * dd * dd).sum(1)
        t0, t1 = w @ A, (w * dd) @ A
        return (s2[:, None] * t0 - s1[:, None] * t1) / (s0 * s2 - s1 * s1)[:, None]
    R = blur(R, DZ, 0.0026)
    P = np.stack([R * S_, HEAD_C.y - R * C_, HEAD_C.z + ZZ], -1)
    # (the small nose Lize's head had, taken out: across her face, row by row, where it stood, the row drawn on as it
    # curves either side of it)
    DN = np.zeros((len(DZ), len(FACE_XS)))
    for i, dz in enumerate(DZ):
        if not -0.064 < dz < 0.006:
            continue
        yt = np.array([bvh.ray_cast(Vector((x, -0.3, HEAD_C.z + dz)), Vector((0, 1, 0)), 0.6)[0].y for x in FACE_XS])
        fit = (FACE_XS > 0.016) & (FACE_XS < 0.034)
        a_, b_ = np.linalg.lstsq(np.stack([np.ones(fit.sum()), FACE_XS[fit] ** 2], 1), yt[fit], rcond=None)[0]
        DN[i] = (a_ + b_ * FACE_XS ** 2 - yt) * (1 - sml(0.012, 0.026, FACE_XS))
    DN = blur(DN, DZ, 0.002)
    # (and her face worked into it, before her only; the head as it was before that kept, for the light: FACE_SOFT)
    fw = sml(0.15, 0.45, C_)
    P0 = P.copy()
    P[..., 1] += fw * (np.stack([np.interp(np.abs(P[i, :, 0]), FACE_XS, DN[i], right=0.0) for i in range(len(DZ))]) + face_relief(P[..., 0], ZZ))
    gq = lambda v, c, w: np.exp(-((v - c) / w) ** 2)
    # (her face drawn in to FACE_JAW: each row's half-width before her ears brought to the line, what is near her middle
    # left, the rest drawn in by a soft knee; the corner of her jaw comes where this meets what is behind her ears)
    z1, (z2, w2) = FACE_JAW
    wy = 1 - sml(0.0, 0.07, P[..., 1]) * (1 - sml(-0.046, -0.062, ZZ))
    XM = np.array([np.abs(P[i, :, 0])[wy[i] > 0.5].max() for i in range(len(DZ))])
    w1 = np.interp(z1, DZ[::-1], XM[::-1])
    if FACE_JAW_MAKE == 'r3':
        WL = np.maximum(w1 + (w1 - w2) / (z1 - z2) * (DZ - z1), 0.022)
    else:
        pts = sorted(((yg + 0.102) / 1.08 - HEAD_C.z, wg / 1080.0) for yg, wg in FACE_JAWS[FACE_JAW_MAKE])
        WL = np.maximum(pchip(DZ, [q[0] for q in pts] + [z1], [q[1] for q in pts] + [w1]), 0.0205)   # (never narrower than her neck)
    X0 = (0.008 + 0.017 * gq(DZ, -0.062, 0.012))[:, None]
    GK = np.where(DZ < z1, np.clip((WL - X0[:, 0]) / np.maximum(XM - X0[:, 0], 1e-6), 0, 1), 1.0)
    GK = 1 - (1 - GK) * sml(z1, z1 - (0.014 if FACE_JAW_MAKE == 'r3' else 0.012), DZ)      # (eased in under the cheekbone, or its start is a crease across her face)
    for Q in ((P, P0) if FACE_JAW_MAKE == 'r3' else (P,)):
        ax_ = np.abs(Q[..., 0]); d_ = np.maximum(ax_ - X0, 0)
        Q[..., 0] = np.sign(Q[..., 0]) * (ax_ - (1 - GK)[:, None] * d_ * sml(0, 0.02, d_) * wy)
    # (her neck under her jaw: Lize's head ended in a stub 2 cm round, hidden behind a wide jaw; with hers drawn in, it
    # showed under her chin as a stem. Below the under-plane of her jaw it is a neck, 34 mm across her, into her collar)
    nk = sml(-0.104, -0.116, ZZ) * (FACE_JAW_MAKE == 'r3')
    for Q in (P, P0):
        cx, cy = Q[..., 0], Q[..., 1] - 0.004
        r_ = np.hypot(cx / 0.034, cy / 0.03) + 1e-9
        k_ = np.where(r_ < 1, nk * (1 / r_ - 1), 0)
        Q[..., 0] += cx * k_; Q[..., 1] += cy * k_
    bm = bmesh.new()
    rows = [[bm.verts.new(Vector(P0[i, j])) for j in range(FACE_COLS)] for i in range(len(DZ))]
    top = bm.verts.new(bvh.ray_cast(Vector((0, HEAD_C.y, HEAD_C.z)), Vector((0, 0, 1)), 0.3)[0])
    bot = bm.verts.new(Vector((0, HEAD_C.y, HEAD_C.z + DZ[-1] - 0.002)))
    for i in range(len(DZ) - 1):
        for j in range(FACE_COLS):
            k = (j + 1) % FACE_COLS
            bm.faces.new((rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]))
    for j in range(FACE_COLS):
        k = (j + 1) % FACE_COLS
        bm.faces.new((top, rows[0][k], rows[0][j])); bm.faces.new((bot, rows[-1][j], rows[-1][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # (the light's normals: the smooth head's and the face's own, mixed by FACE_SOFT where the face is worked)
    bm.normal_update(); N0 = np.array([[v.normal[:] for v in r] for r in rows])
    for i in range(len(DZ)):
        for j in range(FACE_COLS):
            rows[i][j].co = Vector(P[i, j])
    bm.normal_update(); N1 = np.array([[v.normal[:] for v in r] for r in rows])
    axs = np.abs(P[..., 0])
    zone = np.maximum(gq(axs, 0, 0.011) * (1 - sml(0.006, 0.016, ZZ)) * sml(-0.05, -0.042, ZZ), gq(ZZ, 0.012, 0.009) * gq(axs, 0.03, 0.022))
    KS = (FACE_SOFT - (FACE_SOFT - FACE_SOFT_NOSE) * zone) * fw
    if FACE_JAW_MAKE != 'r3':
        # (her jaw and under it lit as the round head under them is, and the outline laid out by those normals: so the
        # drawn-in jaw casts no dark patch on its side and the outline inks no line under it (round 3 did both))
        KS = np.maximum(KS, FACE_SOFT_JAW * sml(-0.04, -0.066, ZZ) * (1 - sml(0.03, 0.075, P[..., 1])))
    NS = N1 + (N0 - N1) * KS[..., None]; NS /= np.linalg.norm(NS, axis=-1, keepdims=True) + 1e-12
    # (her ears, as Lize's were set on, a little coarser: a rim, a hollow in it, a lobe)
    for k in (1, -1):
        vs = bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1.0)['verts']
        for v in vs:
            x, y, z = v.co
            w = 0.0145 * (1 - 0.25 * max(0.0, -z))
            px, py, pz = x * 0.0055, y * w, z * 0.023
            if x > 0.2:
                px -= 0.0042 * math.exp(-((y * 1.3) ** 2 + (z - 0.1) ** 2) / 0.18)
            py, pz = py * math.cos(0.25) - pz * math.sin(0.25), py * math.sin(0.25) + pz * math.cos(0.25)
            v.co = Vector((HEAD_C.x + k * (0.0755 + px), HEAD_C.y + 0.012 + py, HEAD_C.z - 0.02 + pz))
        if k < 0:
            bmesh.ops.reverse_faces(bm, faces=list({f for v in vs for f in v.link_faces}))
    bm.normal_update(); NA = np.array([v.normal[:] for v in bm.verts]); NA[:NS.shape[0] * NS.shape[1]] = NS.reshape(-1, 3)
    # (cut into triangles here, each four-sided face always along the same diagonal: left to the export, a face nearly
    # flat was cut one way or the other by a hair of rounding, and two builds of the same points differed in some 340
    # triangles)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='FIXED', ngon_method='EAR_CLIP')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    sn = me.attributes.new('SoftN', 'FLOAT_VECTOR', 'POINT'); sn.data.foreach_set('vector', NA.astype(np.float32).ravel())
    out = link(bpy.data.objects.new(name, me)); smooth_shade(out)
    out['face_rows'], out['face_cols'] = len(DZ), FACE_COLS
    return out


# ================================================================== build
# (her face is her own painting: tools/carmilla-face.py)
FACEG = {'__name__': 'carmilla_face', 'FACE_ROUND': FACE_ROUND}
exec(compile(open(os.path.join(ROOT, 'tools', 'carmilla-face.py'), encoding='utf-8').read(), 'carmilla-face.py', 'exec'), FACEG)
FACE = FACEG['face_image']()
M = {'skin': toon('CM skin', C['skin'], C['skinS'], rim=0.08, soft=True),
     'face': toon('CM face', C['skin'], C['skinS'], rim=0.08, image=FACE, uv='Face', mask_attr='Front', soft=True),
     'crimson': toon('CM crimson', C['crimson'], C['crimsonS'], spec=0.5, rim=0.25)}
body = G['make_body']('CM carmilla body'); body.data.materials.append(M['skin']); outline(body, 0.003)
headm = make_face_head('CM carmilla head') if FACE_ROUND else G['make_head']('CM carmilla head'); G['face_uv'](headm); headm.data.materials.append(M['face']); outline(headm, 0.0025)
hands = G['make_hands']('CM carmilla hands'); hands.data.materials.append(M['crimson']); outline(hands, 0.0014)
ALL = [body, headm, hands]
if upto('hair'):
    M['hair'] = toon('CM hair', C['hair'], C['hairS'], rim=0.12)
    M['hairD'] = toon_attr('CM hair locks', 'Dye', shade=tuple(np.array(C['hairS']) / np.array(C['hair'])), rim=0.12)
    M['iron'] = toon('CM iron', C['iron'], C['ironS'], spec=0.5, rim=0.3); M['ruby'] = toon('CM ruby', C['ruby'], C['rubyS'], spec=0.8, rim=0.4)
    for h in make_hair('CM carmilla hair', body):
        h.data.materials.append(M['hairD'] if h.name.endswith('locks') else M['hair'])
        outline(h, 0.0009); ALL.append(h)
    for k, ob in make_crown('CM carmilla').items():
        ob.data.materials.append(M['ruby'] if k == 'hairgem' else M['iron']); ALL.append(ob)
if upto('clothes'):
    M.update({'suit': toon('CM suit', C['suit'], C['suitS'], spec=0.25, rim=0.2), 'corset': toon('CM corset', C['corset'], C['corsetS'], spec=0.35, rim=0.22),
              'silver': toon('CM silver', C['silver'], C['silverS'], spec=0.6, rim=0.3), 'white': toon('CM white', C['white'], C['whiteS'], rim=0.1),
              'cloth': toon_attr('CM cloth', 'Dye', rim=0.14), 'boot': toon('CM boots', C['corset'], C['corsetS'], spec=0.45, rim=0.22)})
    for k, ob in dress(body, 'CM carmilla').items():
        m = ('cloth' if k in ('skirt', 'cape') else 'suit' if k == 'suit' else 'crimson' if k.startswith('gauntlet') else 'ruby' if k == 'stone' else 'white' if k == 'collar'
             else 'silver' if k.startswith(('lace', 'trim', 'clasp', 'zip', 'buckle')) else 'corset' if k.startswith(('corset', 'sash', 'sole', 'tip')) else 'boot')
        ob.data.materials.append(M[m])
        if not k.startswith(('lace', 'trim', 'clasp', 'stone', 'zip', 'buckle', 'tip')):
            outline(ob, 0.002)
        ALL.append(ob)
for o in ALL:
    if any(w in o.name for w in ('head', 'hair')):
        o.matrix_world = PIVOT @ o.matrix_world
if upto('all'):
    G['rig'](ALL, 'CM carmilla', 0.0, pose)
    if WINGS:
        {1: make_wings_r1, 2: make_wings_r2}.get(WING_ROUND, make_wings)(G['ARM_'][0], 'CM carmilla')

# ---------------------------------------------------------------- light, world, the eye; and the names the pack asks for
sc = bpy.context.scene
for e in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]:
    if 'EEVEE' in e:
        sc.render.engine = e; break
sc.view_settings.view_transform = 'Standard'
w = sc.world or bpy.data.worlds.new('World'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get('Background')
if bg:
    bg.inputs['Color'].default_value = (*srgb('#3a3448'), 1); bg.inputs['Strength'].default_value = 1
sun = bpy.data.objects.get('CM sun') or link(bpy.data.objects.new('CM sun', bpy.data.lights.new('CM sun', 'SUN')))
sun.data.energy = 3; sun.rotation_euler = (math.radians(38), 0, math.radians(-50))
if upto('all'):
    meshes = [o for o in COL.objects if o.type == 'MESH']
    for o in meshes:
        if 'UVMap' not in o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
    for o in list(COL.objects):
        n = o.name
        if n.startswith('CM '):
            parts = n[3:].split(' ')
            rest = '_'.join(w_.capitalize() for w_ in parts[1:]) or 'Main'
            o.name = 'ARM_Carmilla' if o.type == 'ARMATURE' else ('LGT_Carmilla_' + rest if o.type == 'LIGHT' else f'SM_Carmilla_{rest}')
    for m in bpy.data.materials:
        if m.name.startswith('CM '):
            m.name = 'MAT_Carmilla_' + '_'.join(w_.capitalize() for w_ in m.name[3:].split(' '))
print('Carmilla built to', STAGE, len(COL.objects), 'objects')
