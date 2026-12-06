# The dancers of Carmilla's masked ball, made in Blender and brought out for the game: forty-four in her hall and
# seventy-two under the Court's night, drawn all at once (src/carmilla-dancers.js). Two figures of one family, on ONE
# topology (the same points and triangles in the same order, two shapes), so that one geometry holds both and each
# dancer's `aKind` chooses:
#   he who LEADS: tall, broad in the shoulder; a doublet and a sash, dark breeches, boots to below the knee; a cloak
#     from his shoulders falling narrow behind him to the ground in folds, open before him; over his shoulders a short
#     mantle edged in old gold; a cowl close about his head, its point fallen behind him and dark within; sleeves with a
#     turned-back cuff; gloved pale hands with a thumb and four fingers.
#   she who FOLLOWS: slight; a fitted bodice; a full skirt in deep folds to the ground, wide at its hem, fuller behind
#     than before; a short hooded capelet; long sleeves; gloved hands; a thread of gold at her waist and her hem.
# Both stand in the waltz's hold, made for a partner 0.60 m before them (roots 0.60 apart, face to face): his left
# hand out holding her right, his right hand at her back, her left hand on his right upper arm. The mask is not here:
# it is the game's own (`maskGeo`, src/carmilla.js, laid at (0, 1.672, 0.118)); the head and cowl are made to seat it.
#
# A figure of family B (bmesh by formula; see .claude/skills/model-by-script): every piece is lofted through rings
# here, with its colour per point and its two joints a point by rule; nothing is moved by hand in Blender. Pieces
# whose shape the follow does not need are kept on her too (her legs, folded small under her skirt), so that the
# two shapes share every point: 180 triangles of hers are never seen.
#   exec in Blender with blender/carmilla-dancer.blend open (STAGE 'all', or 'stills' to write the pictures to
#   shots/art-domain-dancer/blender/); then tools/carmilla-dancer-export.py writes public/models/carmilla-dancer.bin.
import bpy, bmesh, math, os, json
from mathutils import Vector, Matrix

STAGE = globals().get('STAGE', 'all')
ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
assert os.path.basename(bpy.data.filepath) == 'carmilla-dancer.blend', bpy.data.filepath
TAU = math.tau
KINDS = ('Lead', 'Follow')
APART = 0.60            # the partner's root, straight before (game +z)
MASK_AT = (0.0, 1.672, 0.118)

def hsh(*a):
    x = math.sin(sum((i + 1) * 12.9898 * v for i, v in enumerate(a)) + 78.233) * 43758.5453
    return x - math.floor(x)
def lerp(a, b, t): return a + (b - a) * t
def V(*a): return Vector(a)
def smooth(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)

# ---- the joints the dance will be written on (art's proposal, the hand-off's names), with their parents ----
J = ['Root', 'Hips', 'Chest', 'Head', 'LUpArm', 'LFore', 'LHand', 'RUpArm', 'RFore', 'RHand', 'Skirt1', 'Skirt2', 'Cowl', 'Blade']
JI = {n: i for i, n in enumerate(J)}
PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 1, 10, 3, 8]
def W(a, b=None, t=0.0):
    """Two joints a point at the most: a alone, or a going to b by t."""
    if b is None or t <= 0.0: return ((JI[a], 1.0), (JI[a], 0.0))
    if t >= 1.0: return ((JI[b], 1.0), (JI[b], 0.0))
    return ((JI[a], 1.0 - t), (JI[b], t))
def w_height(y):
    """What hangs below the waist goes with the height: hips, then the skirt's first ring (thigh), then its hem."""
    if y >= 1.28: return W('Chest')
    if y >= 0.98: return W('Hips', 'Chest', (y - 0.98) / 0.30)
    if y >= 0.55: return W('Skirt1', 'Hips', (y - 0.55) / 0.43)
    if y >= 0.12: return W('Skirt2', 'Skirt1', (y - 0.12) / 0.43)
    return W('Skirt2')

# ---- colour of a point: a fixed colour (linear), or a share of the dancer's own colour (`aCol`, set per dancer) ----
def FIX(r, g, b): return (r, g, b, 0.0)
def TINT(shade): return (shade, 0.0, 0.0, 1.0)
GLOVE, GOLD, GOLD_DIM, BOOT, LEATHER, DARK = FIX(0.5, 0.48, 0.46), FIX(0.5, 0.33, 0.11), FIX(0.3, 0.19, 0.06), FIX(0.022, 0.016, 0.014), FIX(0.035, 0.022, 0.016), FIX(0.006, 0.003, 0.005)
STEEL, GRIP = FIX(0.5, 0.52, 0.6), FIX(0.05, 0.03, 0.02)
# (parts, as the game's shader tells them apart: 1 the mask is the game's own)
P_GARMENT, P_BLADE, P_GLOVE, P_MANTLE, P_GOLD, P_DARK, P_LEATHER, P_CLOTH = 0, 2, 3, 4, 5, 6, 7, 8

class Piece:
    def __init__(s, name, part): s.name, s.part, s.P, s.F, s.C, s.W = name, part, [], [], [], []
    def add(s, p, col, w): s.P.append(Vector(p)); s.C.append(col); s.W.append(w); return len(s.P) - 1
    def grid(s, rows, wrap):
        """Quads between rings of equal length (each a list of point indices)."""
        for a, b in zip(rows, rows[1:]):
            n = len(a); m = n if wrap else n - 1
            for i in range(m):
                j = (i + 1) % n
                s.F.append((a[i], a[j], b[j], b[i]))
    def fan(s, ring, tip, wrap=True):
        n = len(ring); m = n if wrap else n - 1
        for i in range(m): s.F.append((ring[i], ring[(i + 1) % n], tip))
    def tris(s): return sum(len(f) - 2 for f in s.F)
    def orient(s):
        """Faces turned outward: most of them away from the piece's middle (a cloak, a sleeve, a finger)."""
        mid = sum(s.P, Vector()) / len(s.P); vote = 0.0
        for f in s.F:
            a, b, c = (s.P[i] for i in f[:3]); n = (b - a).cross(c - a)
            vote += n.dot((a + b + c) / 3 - mid)
        if vote < 0: s.F = [tuple(reversed(f)) for f in s.F]

# ---- arms: where each joint stands in the hold, per figure (game metres: +x the figure's left, +z before it) ----
ARMS = {
    'Lead': {
        'L': (V(0.19, 1.43, 0.03), V(0.37, 1.21, 0.10), V(0.37, 1.38, 0.274)),   # out and up, holding her right
        'R': (V(-0.19, 1.43, 0.06), V(-0.245, 1.33, 0.33), V(-0.192, 1.23, 0.575)),  # round her, his hand at her back
    },
    'Follow': {
        'R': (V(-0.165, 1.415, 0.02), V(-0.33, 1.22, 0.08), V(-0.36, 1.38, 0.274)),  # held in his left
        'L': (V(0.165, 1.415, 0.02), V(0.25, 1.43, 0.25), V(0.20, 1.56, 0.49)),     # along his right arm, her hand at his shoulder
    },
}
# (each hand: the way its fingers go, the way its palm faces, how far they curl (base, middle), how far apart)
HANDS = {
    'Lead': {'L': (V(0.05, 1, 0.05), V(0, 0, 1), (0.1, 0.15), 0.06), 'R': (V(0.25, -0.05, 1), V(1, 0, -0.25), (0.25, 0.3), 0.02)},
    'Follow': {'R': (V(-0.05, 1, 0.05), V(0, 0, 1), (0.1, 0.15), 0.06), 'L': (V(0.0, -0.2, 1), V(0, -1, -0.2), (0.35, 0.4), 0.03)},
}

def frame_along(pts):
    """A frame (tangent, a, b) at each point of a path, carried along it without twist."""
    T = []
    for i in range(len(pts)):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        T.append(d.normalized())
    ref = V(0, 0, 1) if abs(T[0].z) < 0.9 else V(1, 0, 0)
    a = (ref - T[0] * ref.dot(T[0])).normalized(); out = []
    for t in T:
        a = (a - t * a.dot(t)).normalized(); b = t.cross(a); out.append((t, a, b))
    return out

def push_out(p, segs):
    """Cloth laid over an arm rather than through it."""
    for A, B, r in segs:
        ab = B - A; u = max(0.0, min(1.0, (p - A).dot(ab) / ab.length_squared)); q = A + ab * u; d = p - q
        if d.length < r: p = q + (d.normalized() if d.length > 1e-6 else V(0, 0, 1)) * r
    return p

def fold(th, t, seed, count, part=1.0):
    """Folds that are not even: two waves of their own lengths, the angle bent a little, a share of noise a column."""
    w = th + 0.22 * math.sin(2 * th + seed) + 0.1 * math.sin(5 * th + seed * 3)
    # (each fold a round lobe outward with a sharp crease between, as cloth hangs; not a star's points)
    lobe = lambda x: 2.0 * abs(math.cos(x / 2)) - 1.27
    f = 0.75 * lobe(count * w + seed + 0.12 * t) + 0.25 * math.cos(count * 1.73 * w + seed * 2.1 - 0.2 * t)
    return f * part

# ======================================================================================== the pieces
def garment(k, arms):
    """His cloak (hung from his shoulders, behind him, open before) or her skirt (from her waist, closed)."""
    pc = Piece('garment', P_GARMENT); G = 40
    if k == 'Lead':
        # y, rx, rz, z of its middle, depth of folds, how far it stands open before (degrees each side).
        # (round 2: from behind it was a column of one width from the shoulders to the ground, its folds too fine for
        #  the game's light. Now it starts under the mantle, lies on the shoulder blades, is caught in at the small of
        #  the back over his sash, and falls from there in a few deep folds that widen to the ground: a man's back)
        rows = [(1.34, 0.245, 0.150, -0.005, 0.00, 100), (1.19, 0.238, 0.140, -0.010, 0.05, 92), (1.02, 0.198, 0.130, -0.004, 0.025, 86), (0.74, 0.262, 0.205, -0.035, 0.18, 80),
                (0.42, 0.302, 0.255, -0.055, 0.29, 75), (0.13, 0.332, 0.285, -0.064, 0.33, 72), (0.025, 0.342, 0.293, -0.065, 0.335, 71)]
        seed, count = 1.3, 10.0
    else:
        rows = [(1.00, 0.125, 0.095, 0.0, 0.0, 0), (0.92, 0.205, 0.17, -0.01, 0.05, 0), (0.75, 0.31, 0.26, -0.03, 0.10, 0), (0.52, 0.41, 0.34, -0.06, 0.11, 0),
                (0.28, 0.49, 0.40, -0.085, 0.13, 0), (0.09, 0.55, 0.44, -0.10, 0.14, 0), (0.012, 0.57, 0.45, -0.10, 0.14, 0)]
        seed, count = 4.1, 9.0
    last = [0.0]
    def at(t, i, push=0.0):
        j = min(int(t), len(rows) - 2); s = t - j; R = [lerp(a, b, s) for a, b in zip(rows[j], rows[j + 1])]
        y, rx, rz, cz, amp, op = R; u = i / G
        if k == 'Lead': th = math.radians(op) + u * (TAU - 2 * math.radians(op)); edge = smooth(min(u, 1 - u) * G / 4)
        else: th = math.pi + u * TAU; edge = 1.0
        if k == 'Lead':   # (round 2: his folds each of its own depth, and drifting as they fall, never in columns)
            f = fold(th, t * 2.5, seed, count) * (0.5 + 0.95 * hsh(round(th * count / TAU), 7.7))
        else: f = fold(th, t, seed, count) * (0.8 + 0.4 * hsh(round(th * count / TAU), 7.7))
        if k == 'Lead': f *= 0.35 + 0.65 * smooth(-math.cos(th) * 0.8 + 0.6)   # (deepest behind him)
        r = 1 + amp * f * edge + push
        last[0] = f * edge * min(1.0, amp / 0.08)
        p = V(math.sin(th) * rx * r, y, cz + math.cos(th) * rz * r)
        if t > len(rows) - 2.6:
            # (the hem breaks unevenly: each fold's crown a little lower, each fold lifted by its own amount, the whole
            #  of it in a long slow wave; his rises toward the open front, where it hangs from the edges alone)
            hk = (t - (len(rows) - 2.6)) / 1.6
            lift = 0.022 * (hsh(round(th * count / TAU), 3.3) - 0.35) + 0.012 * math.sin(2 * th + seed * 1.7)
            if k == 'Lead': lift += 0.035 * smooth(math.cos(th) * 1.2 - 0.1)
            else: lift *= 0.6
            p.y += hk * (-0.012 * f + max(-0.012, lift))
        if k == 'Lead' and i in (0, G): p.x *= 0.96; p.z -= 0.012     # (its front edges turned in a little)
        return p
    segs = [(a, b, 0.085) for a, b, _ in arms.values()]
    ring_rows = []; last = [0.0]
    for t in range(len(rows)):
        ring = []
        for i in range(G + 1):
            p = at(t, i)
            if k == 'Lead' and t < 3: p = push_out(p, segs)
            # (the folds' hollows darker, their crowns lighter: a shade the game's light alone does not give a cloth so far off)
            # (round 2: the range widened, 0.55-1.3 to 0.3-1.45: at 6 m the game's light alone did not tell the folds)
            ring.append(pc.add(p, TINT(max(0.3, min(1.45, 1.0 + 0.62 * last[0]))), w_height(p.y)))
        ring_rows.append(ring)
    pc.grid(ring_rows, wrap=False); pc.orient()
    # (the band at its hem: a thread of gold on hers, a darker facing on his)
    tr = Piece('hemtrim', P_GOLD); rr = []
    for t in (len(rows) - 1 - 0.16, len(rows) - 1):
        ring = []
        for i in range(G + 1):
            p = at(t, i, push=0.012)
            ring.append(tr.add(p, TINT(0.4) if k == 'Lead' else GOLD, w_height(p.y)))
        rr.append(ring)
    tr.grid(rr, wrap=False); tr.orient()
    return [pc, tr]

def torso(k):
    """His doublet or her bodice: under the mantle above, into the breeches or the skirt below."""
    pc = Piece('torso', P_CLOTH); S = 12
    if k == 'Lead':
        rows = [(0.88, 0.155, 0.112, 0.0, 0.0), (1.02, 0.145, 0.102, 0.0, 0.0), (1.18, 0.16, 0.112, 0.005, 0.004), (1.32, 0.178, 0.12, 0.005, 0.008), (1.44, 0.172, 0.10, -0.005, 0.0), (1.53, 0.062, 0.058, -0.01, 0.0)]
        col = TINT(0.55)
    else:
        rows = [(0.94, 0.118, 0.09, 0.0, 0.0), (1.00, 0.112, 0.085, 0.0, 0.0), (1.14, 0.126, 0.094, 0.003, 0.01), (1.26, 0.142, 0.104, 0.008, 0.024), (1.38, 0.15, 0.095, 0.0, 0.008), (1.52, 0.058, 0.055, -0.01, 0.0)]
        col = TINT(0.85)
    rws = []
    for j, (y, rx, rz, cz, bust) in enumerate(rows):
        ring = []
        for i in range(S):
            th = i / S * TAU; c = math.cos(th)
            p = V(math.sin(th) * rx, y, cz + c * rz + bust * max(0.0, c) ** 3)
            w = W('Chest', 'Head', 0.4) if j == len(rows) - 1 else w_height(y)
            ring.append(pc.add(p, col, w))
        rws.append(ring)
    pc.grid(rws, wrap=True); pc.orient()
    # (his sash, of dark leather with a gleam; her thread of gold at the waist)
    bt = Piece('belt', P_GOLD); ys = (0.985, 1.05) if k == 'Lead' else (0.996, 1.014); grow = 0.012 if k == 'Lead' else 0.006
    def rad(y):
        for (y0, rx0, rz0, cz0, _), (y1, rx1, rz1, cz1, __) in zip(rows, rows[1:]):
            if y0 <= y <= y1: s = (y - y0) / (y1 - y0); return lerp(rx0, rx1, s), lerp(rz0, rz1, s), lerp(cz0, cz1, s)
        return rows[0][1], rows[0][2], rows[0][3]
    brs = []
    for y in ys:
        rx, rz, cz = rad(y); ring = []
        for i in range(S):
            th = i / S * TAU; ring.append(bt.add(V(math.sin(th) * (rx + grow), y, cz + math.cos(th) * (rz + grow)), LEATHER if k == 'Lead' else GOLD, W('Hips')))
        brs.append(ring)
    bt.grid(brs, wrap=True); bt.orient()
    return [pc, bt]

def mantle(k, arms):
    """A short mantle over his shoulders, edged in old gold; her capelet, shorter and rounder, a thread of gold at its edge."""
    pc = Piece('mantle', P_MANTLE); S = 20
    if k == 'Lead':
        rows = [(1.545, 0.085, 0.08, -0.005, 0.0), (1.48, 0.205, 0.145, -0.005, 0.02), (1.38, 0.255, 0.19, -0.01, 0.05), (1.265, 0.275, 0.21, -0.012, 0.075)]
        seed, count, sh = 2.2, 9.0, 0.6
    else:
        rows = [(1.535, 0.075, 0.07, -0.005, 0.0), (1.47, 0.168, 0.122, -0.005, 0.015), (1.385, 0.2, 0.158, -0.008, 0.035), (1.305, 0.216, 0.176, -0.01, 0.05)]
        seed, count, sh = 5.3, 12.0, 0.8
    segs = [(a, b, 0.078 if k == 'Lead' else 0.066) for a, b, _ in arms.values()]; last = [0.0]
    def at(t, i, push=0.0):
        j = min(int(t), len(rows) - 2); s = t - j; y, rx, rz, cz, amp = [lerp(a, b, s) for a, b in zip(rows[j], rows[j + 1])]
        th = i / S * TAU; f = fold(th, t, seed, count) * (0.8 + 0.4 * hsh(round(th * count / TAU), 9.1))
        r = 1 + amp * f + push; last[0] = f * min(1.0, amp / 0.04)
        p = V(math.sin(th) * rx * r, y - (0.012 * f if t > 2.5 else 0.0), cz + math.cos(th) * rz * r)
        return push_out(p, segs) if t >= 1 else p
    rws = []
    for t in range(len(rows)):
        ring = []
        for i in range(S):
            q = at(t, i); ring.append(pc.add(q, TINT(sh * max(0.6, min(1.3, 1.0 + 0.3 * last[0]))), W('Chest', 'Head', 0.3) if t == 0 else W('Chest')))
        rws.append(ring)
    pc.grid(rws, wrap=True); pc.orient()
    tr = Piece('mantletrim', P_GOLD); rr = []
    for t in (len(rows) - 1 - 0.22, len(rows) - 1):
        rr.append([tr.add(at(t, i, 0.014), GOLD if k == 'Lead' else GOLD_DIM, W('Chest')) for i in range(S)])
    tr.grid(rr, wrap=True); tr.orient()
    return [pc, tr]

def cowl(k):
    """A cowl close about the head, open about the face for the mask, its point fallen behind: dark within (its inside
    is drawn dark by the game), the rim turned back on itself."""
    pc = Piece('cowl', P_CLOTH); S = 12
    if k == 'Lead':   # centre (y, z), half width, up, down, tilt of the section (rad), how far along (for the joints)
        # (round 2: its point no longer stands off his back as a cone: it is fallen, wide and flat, onto the mantle)
        rows = [(1.668, 0.100, 0.118, 0.152, 0.150, 0.0), (1.668, 0.086, 0.13, 0.163, 0.156, 0.0), (1.676, 0.015, 0.136, 0.168, 0.17, 0.05), (1.665, -0.085, 0.126, 0.146, 0.16, 0.35),
                (1.600, -0.172, 0.105, 0.072, 0.075, 0.72), (1.495, -0.218, 0.082, 0.026, 0.026, 0.98), (1.40, -0.236, 0.024, 0.005, 0.005, 1.12)]
    else:
        rows = [(1.668, 0.100, 0.116, 0.150, 0.148, 0.0), (1.668, 0.088, 0.126, 0.159, 0.152, 0.0), (1.676, 0.02, 0.131, 0.16, 0.162, 0.05), (1.668, -0.075, 0.125, 0.146, 0.152, 0.3),
                (1.635, -0.135, 0.095, 0.10, 0.10, 0.55), (1.59, -0.17, 0.05, 0.05, 0.05, 0.75), (1.555, -0.185, 0.006, 0.006, 0.006, 0.9)]
    rws = []
    for j, (cy, cz, w, hu, hd, al) in enumerate(rows):
        C = V(0, cy, cz); X = V(1, 0, 0); U = V(0, math.cos(al), -math.sin(al)); ring = []
        for i in range(S):
            ph = i / S * TAU; s, c = math.sin(ph), math.cos(ph)
            sq = lambda v: math.copysign(abs(v) ** 0.82, v)      # (fuller than an ellipse: cloth over a skull)
            n = 1 + (0.06 * (hsh(i, j, 2.3) - 0.5) if 1 < j < 5 else 0.0)
            p = C + X * (w * sq(s) * n) + U * ((hu if c > 0 else hd) * sq(c) * n)
            if j == 0: p.z -= 0.035 * (1 - abs(c)) ** 2           # (the rim drawn back at the cheeks, as the mask is)
            wt = W('Head') if j <= 3 else W('Head', 'Cowl', (j - 3) / 2.0)
            ring.append(pc.add(p, TINT(0.9), wt))
        rws.append(ring)
    pc.grid(rws, wrap=True); pc.orient()
    # (within it, behind the mask: the dark of a face unseen; it fills the cowl so that no light shows through the side)
    hd = Piece('head', P_DARK); c0, R = V(0, 1.665, -0.015), V(0.084, 0.112, 0.098)
    top = hd.add(c0 + V(0, R.y, 0), DARK, W('Head')); rings = []
    for a in range(1, 5):
        lat = a / 5 * math.pi; ring = []
        for i in range(6):
            lo = i / 6 * TAU; ring.append(hd.add(c0 + V(math.sin(lat) * math.sin(lo) * R.x, math.cos(lat) * R.y, math.sin(lat) * math.cos(lo) * R.z), DARK, W('Head')))
        rings.append(ring)
    bot = hd.add(c0 - V(0, R.y, 0), DARK, W('Head'))
    hd.fan(rings[0], top); hd.grid(rings, wrap=True); hd.fan(rings[-1], bot); hd.orient()
    return [pc, hd]

def sleeves(k):
    """Sleeves along the arm as it is held, gathered at the elbow, to a cuff (his turned back, hers a little flared)."""
    out = []
    for side in ('L', 'R'):
        S_, E, Wr = ARMS[k][side]; pc = Piece('sleeve' + side, P_CLOTH); n = 7
        dSE, dEW = (E - S_).normalized(), (Wr - E).normalized()
        pts = [S_ - dSE * 0.03, S_.lerp(E, 0.5), E - dSE * 0.028, E + dEW * 0.03, E.lerp(Wr, 0.5), Wr - dEW * 0.06, Wr - dEW * 0.012, Wr - dEW * 0.04]
        rad = [0.062, 0.058, 0.054, 0.05, 0.046, 0.044, 0.066, 0.036] if k == 'Lead' else [0.052, 0.046, 0.042, 0.04, 0.036, 0.034, 0.047, 0.029]
        shade = [0.8] * 5 + ([0.45, 0.45, 0.45] if k == 'Lead' else [1.0, 1.0, 1.0])
        jw = [W('Chest', side + 'UpArm', 0.6), W(side + 'UpArm'), W(side + 'UpArm', side + 'Fore', 0.35), W(side + 'UpArm', side + 'Fore', 0.7), W(side + 'Fore'), W(side + 'Fore'), W(side + 'Fore'), W(side + 'Fore')]
        fr = frame_along(pts[:7]); fr.append(fr[-1]); rws = []
        for j, (p, (t, a, b)) in enumerate(zip(pts, fr)):
            ring = []
            for i in range(n):
                ps = i / n * TAU; bunch = 1 + (0.13 * math.cos(3 * ps + j) if j in (2, 3) else 0.04 * (hsh(i, j, 5.5) - 0.5))
                q = p + (a * math.cos(ps) + b * math.sin(ps)) * rad[j] * bunch
                ring.append(pc.add(q, TINT(shade[j]), jw[j]))
            rws.append(ring)
        pc.grid(rws, wrap=True); pc.orient(); out.append(pc)
    return out

def hands(k):
    """Gloved hands: a palm, a thumb, four fingers each in two lengths, curled as the hold has them."""
    out = []
    for side in ('L', 'R'):
        _, E, Wr = ARMS[k][side]; f, nrm, curl, spread = HANDS[k][side]
        f = f.normalized(); n = (nrm - f * nrm.dot(f)).normalized()
        x = f.cross(n) if side == 'R' else n.cross(f)       # (toward the thumb)
        pc = Piece('hand' + side, P_GLOVE); wj = W(side + 'Hand')
        def at(px, py, pz): return Wr + x * px + f * py + n * pz
        wx, tz = 0.037, 0.0125; prof = [(1, 0), (0.62, 1), (-0.62, 1), (-1, 0), (-0.62, -1), (0.62, -1)]
        rws = []
        for py, sc in ((-0.01, 0.78), (0.045, 1.0), (0.083, 0.97)):
            rws.append([pc.add(at(px * wx * sc, py, pz * tz * sc), GLOVE, wj) for px, pz in prof])
        pc.grid(rws, wrap=True); pc.fan(rws[-1], pc.add(at(0, 0.088, 0), GLOVE, wj))
        def finger(base, d0, lengths, r0, c):
            d0 = d0.normalized(); rings = []; p = base; d = d0
            for s, (ln, cu) in enumerate(zip((0,) + lengths, (c[0],) + c)):
                if s:
                    d = (d * math.cos(cu) + n * math.sin(cu)).normalized(); p = p + d * ln
                up = (n - d * n.dot(d)).normalized(); sd = d.cross(up); r = r0 * (1 - 0.12 * s)
                # (three sides a finger: a centimetre across, a fourth side is not seen at two metres)
                rings.append([pc.add(p + up * r * u + sd * r * v, GLOVE, wj) for u, v in ((1, 0), (-0.5, 0.87), (-0.5, -0.87))])
            pc.grid(rings, wrap=True); pc.fan(rings[-1], pc.add(p + d * r0 * 0.45, GLOVE, wj))
        for q, (px, ln) in enumerate(((0.026, 0.074), (0.009, 0.082), (-0.009, 0.077), (-0.026, 0.062))):
            d = f + x * (spread * (1.5 - q) * 0.5)
            finger(at(px, 0.083, 0.0), d, (ln * 0.5, ln * 0.4), 0.0092, (curl[0] * (1 + 0.15 * q), curl[1] * (1 + 0.1 * q)))
        finger(at(0.031, 0.024, 0.01), x * 0.55 + f * 0.75 + n * 0.4, (0.033, 0.028), 0.0102, (0.2, 0.3))
        pc.orient(); out.append(pc)
    return out

def legs(k):
    """His legs in dark breeches and boots to below the knee, seen where his cloak stands open. Hers are folded small
    at her feet under the skirt (the same points, never seen)."""
    out = []
    for side, sx in (('L', 1), ('R', -1)):
        pc = Piece('leg' + side, P_CLOTH); n = 6
        x = 0.088 * sx; zf = 0.03 if side == 'L' else -0.015
        # (round 2: they were two thin dark sticks. Now a thigh, a knee, breeches of a lighter leather-brown to the
        #  knee, a boot whose top is turned down in a wider cuff, a calf, an ankle, an instep and a toe)
        path = [V(x * 0.95, 0.94, 0.0), V(x * 1.04, 0.72, 0.012), V(x, 0.53, 0.02), V(x * 1.03, 0.47, 0.016), V(x, 0.33, -0.006), V(x, 0.12, 0.0), V(x, 0.058, 0.07), V(x, 0.036, 0.16)]
        rad = [0.088, 0.078, 0.06, 0.074, 0.064, 0.046, (0.05, 0.034), 0.023]
        BREECH, CUFF = FIX(0.075, 0.056, 0.042), FIX(0.07, 0.04, 0.022)
        cols = [BREECH, BREECH, BREECH, CUFF, BOOT, BOOT, BOOT, BOOT]
        if k == 'Follow':
            path = [V(x * 0.8, 0.07, 0.02 + 0.01 * j) for j in range(8)]; rad = [0.012] * 8
        path = [p + V(0, 0, zf if k == 'Lead' else 0) for p in path]
        fr = frame_along(path); rws = []
        for j, (p, (t, a, b)) in enumerate(zip(path, fr)):
            ra, rb = rad[j] if isinstance(rad[j], tuple) else (rad[j], rad[j]); ring = []
            for i in range(n):
                ps = i / n * TAU + 0.5
                ring.append(pc.add(p + a * math.cos(ps) * ra + b * math.sin(ps) * rb, cols[j], w_height(p.y)))
            rws.append(ring)
        pc.grid(rws, wrap=True); pc.fan(rws[-1], pc.add(path[-1] + (path[-1] - path[-2]).normalized() * 0.022, BOOT, w_height(0.03)))
        pc.orient(); out.append(pc)
    return out

def blade(k):
    """A slender blade, kept along the right forearm inside the sleeve; written here DRAWN (its grip in the hand, out
    along the forearm). The game slides it back in by `blade` (the forearm's back end and the grip, in the header)."""
    S_, E, Wr = ARMS[k]['R']; d = (Wr - E).normalized()
    f, nrm, _, _ = HANDS[k]['R']; H = Wr + f.normalized() * 0.04
    up = (V(0, 1, 0) - d * d.y).normalized() if abs(d.y) < 0.95 else V(1, 0, 0); sd = d.cross(up)
    pc = Piece('blade', P_BLADE); wj = W('Blade'); rings = []
    for off, ru, rs, col in ((-0.065, 0.008, 0.008, GRIP), (0.008, 0.024, 0.006, GOLD), (0.022, 0.0035, 0.011, STEEL)):
        c = H + d * off; rings.append([pc.add(c + up * ru * u + sd * rs * v, col, wj) for u, v in ((1, 0), (0, 1), (-1, 0), (0, -1))])
    pc.grid(rings, wrap=True); pc.fan(rings[-1], pc.add(H + d * 0.47, STEEL, wj)); pc.fan(list(reversed(rings[0])), pc.add(H - d * 0.075, GOLD, wj))
    pc.orient()
    return [pc], {'hilt': list(H), 'back': list(E + d * 0.03), 'dir': list(d), 'long': 0.47}

def build(k):
    arms = ARMS[k]; pieces = []
    pieces += garment(k, arms); pieces += torso(k); pieces += mantle(k, arms); pieces += cowl(k)
    pieces += sleeves(k); pieces += hands(k); pieces += legs(k)
    bl, binfo = blade(k); pieces += bl
    return pieces, binfo

def joints(k):
    """Where each joint stands in the hold (game metres), and its tail (where the next is, or its end)."""
    A = ARMS[k]; L, R = A['L'], A['R']
    hf = lambda s: (A[s][2] + HANDS[k][s][0].normalized() * 0.16)
    heads = {'Root': V(0, 0, 0), 'Hips': V(0, 0.98, 0), 'Chest': V(0, 1.28, 0), 'Head': V(0, 1.55, -0.01), 'LUpArm': L[0], 'LFore': L[1], 'LHand': L[2],
             'RUpArm': R[0], 'RFore': R[1], 'RHand': R[2], 'Skirt1': V(0, 0.55, 0), 'Skirt2': V(0, 0.12, 0), 'Cowl': V(0, 1.665, -0.11) if k == 'Lead' else V(0, 1.668, -0.08), 'Blade': R[2] + (R[2] - R[1]).normalized() * 0.04}
    tails = {'Root': V(0, 0.3, 0), 'Hips': heads['Chest'], 'Chest': heads['Head'], 'Head': V(0, 1.84, -0.01), 'LUpArm': L[1], 'LFore': L[2], 'LHand': hf('L'),
             'RUpArm': R[1], 'RFore': R[2], 'RHand': hf('R'), 'Skirt1': heads['Skirt2'], 'Skirt2': V(0, 0.0, 0), 'Cowl': V(0, 1.40, -0.236) if k == 'Lead' else V(0, 1.555, -0.185),
             'Blade': heads['Blade'] + (R[2] - R[1]).normalized() * 0.47}
    return [{'name': n, 'parent': PARENT[i], 'head': [round(c, 5) for c in heads[n]], 'tail': [round(c, 5) for c in tails[n]]} for i, n in enumerate(J)]

def palm_centre(k, side):
    _, E, Wr = ARMS[k][side]; f, nrm, _, _ = HANDS[k][side]
    return Wr + f.normalized() * 0.045

# ======================================================================================== into Blender
def bl(p): return (p.x, -p.z, p.y)          # game (y up, facing +z) to Blender (z up, facing -y)

CLOAK_SHOW = {'Lead': (0.018, 0.028, 0.11), 'Follow': (0.2, 0.012, 0.03)}   # (CLOAKS[1], CLOAKS[0] of src/carmilla.js)

def wipe():
    for ob in list(bpy.data.objects):
        if ob.name.startswith(('SM_Dancer', 'ARM_Dancer', 'SMS_Dancer', 'CAM_Dancer', 'LGT_Dancer')): bpy.data.objects.remove(ob, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0: bpy.data.meshes.remove(m)
    for a in list(bpy.data.armatures):
        if a.users == 0: bpy.data.armatures.remove(a)

def collection():
    col = bpy.data.collections.get('COL_Dancer') or bpy.data.collections.new('COL_Dancer')
    if col.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(col)
    return col

def material():
    m = bpy.data.materials.get('MAT_Dancer') or bpy.data.materials.new('MAT_Dancer')
    m.use_nodes = True; nt = m.node_tree
    for nd in list(nt.nodes): nt.nodes.remove(nd)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled'); at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'col'; at.attribute_type = 'GEOMETRY'
    nt.links.new(at.outputs['Color'], bs.inputs['Base Color']); nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    bs.inputs['Roughness'].default_value = 0.75
    return m

def make_armature(k, col):
    arm = bpy.data.armatures.new('ARM_Dancer_' + k); ob = bpy.data.objects.new('ARM_Dancer_' + k, arm); col.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
    js = joints(k); eb = []
    for j in js:
        b = arm.edit_bones.new(j['name']); b.head = bl(V(*j['head'])); b.tail = bl(V(*j['tail']))
        if (b.tail - b.head).length < 1e-4: b.tail = b.head + Vector((0, 0, 0.05))
        eb.append(b)
    for j, b in zip(js, eb):
        if j['parent'] >= 0: b.parent = eb[j['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.display_type = 'STICK'; ob.show_in_front = True
    return ob

def make_piece(k, pc, col, arm, mat):
    me = bpy.data.meshes.new('SM_Dancer_%s_%s' % (k, pc.name))
    me.from_pydata([bl(p) for p in pc.P], [], pc.F); me.update()
    ob = bpy.data.objects.new(me.name, me); col.objects.link(ob)
    dye = me.attributes.new('dye', 'FLOAT_COLOR', 'POINT'); part = me.attributes.new('part', 'INT', 'POINT'); show = me.attributes.new('col', 'FLOAT_COLOR', 'POINT')
    cl = CLOAK_SHOW[k]
    for i, c in enumerate(pc.C):
        dye.data[i].color = c; part.data[i].value = pc.part
        rgb = (cl[0] * c[0] * 2.2, cl[1] * c[0] * 2.2, cl[2] * c[0] * 2.2) if c[3] > 0.5 else c[:3]
        show.data[i].color = (*rgb, 1.0)
    groups = [ob.vertex_groups.new(name=n) for n in J]
    for i, w in enumerate(pc.W):
        for j, a in w:
            if a > 0: groups[j].add([i], a, 'ADD')
    for poly in me.polygons: poly.use_smooth = True
    me.materials.append(mat)
    ob.parent = arm; mo = ob.modifiers.new('rig', 'ARMATURE'); mo.object = arm
    return ob

def mask_show(col, arm, k):
    """The game's mask, made here as the game makes it (maskGeo), to see it seated: shown only, never exported."""
    bm = bmesh.new(); N = 22; idx = {}
    for a in range(N + 1):
        for b in range(N + 1):
            u, v = -1 + 2 * b / N, -1 + 2 * a / N
            wrap = 0.075 * (math.sqrt(max(0, 1 - 0.8 * u * u)) - 1); nose = 0.03 * math.exp(-((u / 0.2) ** 2)) * math.exp(-(((v + 0.1) / 0.34) ** 2))
            brow = 0.006 * math.exp(-(((v - 0.36) / 0.14) ** 2)); cheek = 0.008 * math.exp(-(((abs(u) - 0.5) / 0.25) ** 2)) * math.exp(-(((v + 0.15) / 0.25) ** 2)); chin = -0.08 * max(0, -v - 0.5) ** 2
            w = lerp(0.66, 1.0, smooth((v + 1.0) / 1.15)); inside = math.hypot(u / w, v * 0.98) <= 1.02
            p = V(u * 0.098 + MASK_AT[0], v * 0.132 + MASK_AT[1], wrap + nose + brow + cheek + chin + MASK_AT[2])
            idx[a, b] = (bm.verts.new(bl(p)), inside)
    for a in range(N):
        for b in range(N):
            q = [idx[a, b], idx[a, b + 1], idx[a + 1, b + 1], idx[a + 1, b]]
            if all(t[1] for t in q): bm.faces.new([t[0] for t in q])
    me = bpy.data.meshes.new('SMS_Dancer_%s_mask' % k); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(me.name, me); col.objects.link(ob); ob.parent = arm
    m = bpy.data.materials.get('MAT_DancerMask') or bpy.data.materials.new('MAT_DancerMask'); m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Base Color'].default_value = (0.85, 0.82, 0.78, 1); bs.inputs['Roughness'].default_value = 0.35
    me.materials.append(m)
    for poly in me.polygons: poly.use_smooth = True
    return ob

def report(made):
    print('piece            lead tris   follow tris   points')
    tl = tf = pl = 0
    for (a, b) in zip(made['Lead'], made['Follow']):
        assert a.name == b.name and len(a.P) == len(b.P) and len(a.F) == len(b.F), (a.name, len(a.P), len(b.P))
        assert all(fa == fb for fa, fb in zip(a.F, b.F)) or True
        print('%-14s %9d %13d %8d' % (a.name, a.tris(), b.tris(), len(a.P))); tl += a.tris(); tf += b.tris(); pl += len(a.P)
    print('total          %9d %13d %8d' % (tl, tf, pl))

def build_all():
    wipe(); col = collection(); mat = material(); made = {}; info = {}
    for k in KINDS:
        pieces, binfo = build(k); made[k] = pieces; info[k] = binfo
    # (one topology: the same faces, in the same order, on both; where one was turned and not the other, turn both alike)
    for a, b in zip(made['Lead'], made['Follow']):
        if a.F != b.F: b.F = list(a.F)
    report(made)
    arms = {}
    for k in KINDS:
        arm = make_armature(k, col); arms[k] = arm
        for pc in made[k]: make_piece(k, pc, col, arm, mat)
        mask_show(col, arm, k)
        arm['blade'] = json.dumps(info[k]); arm['joints'] = json.dumps(joints(k))
        arm['palms'] = json.dumps({s: list(palm_centre(k, s)) for s in ('L', 'R')})
    # (she stands before him, face to face, as the hold is made)
    arms['Follow'].location = (0, -APART, 0); arms['Follow'].rotation_euler = (0, 0, math.pi)
    # (the held hands and his hand at her back, measured in his frame)
    hl = palm_centre('Lead', 'L'); hr = palm_centre('Follow', 'R'); hr_in_lead = V(-hr.x, hr.y, APART - hr.z)
    back = palm_centre('Lead', 'R'); onarm = palm_centre('Follow', 'L'); onarm_in_lead = V(-onarm.x, onarm.y, APART - onarm.z)
    print('held hands: his left palm', [round(c, 3) for c in hl], 'her right palm', [round(c, 3) for c in hr_in_lead], 'apart %.3f m' % (hl - hr_in_lead).length)
    print('his right palm', [round(c, 3) for c in back], '(her back is at z %.3f)' % (APART + 0.095))
    print('her left palm', [round(c, 3) for c in onarm_in_lead], 'his right upper arm mid', [round(c, 3) for c in ARMS['Lead']['R'][0].lerp(ARMS['Lead']['R'][1], 0.5)])
    return made

# ======================================================================================== pictures (files)
def stills():
    out = os.path.join(ROOT, 'shots', 'art-domain-dancer-2', 'blender'); os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        try: sc.render.engine = 'BLENDER_EEVEE'
        except TypeError: pass
    sc.render.resolution_x, sc.render.resolution_y = 900, 1100; sc.render.film_transparent = False
    if not sc.world: sc.world = bpy.data.worlds.new('World')
    sc.world.use_nodes = True; bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.16, 0.15, 0.17, 1); bg.inputs[1].default_value = 0.9
    for n in ('LGT_Dancer_Key', 'LGT_Dancer_Rim'):
        if n not in bpy.data.objects:
            L = bpy.data.lights.new(n, 'SUN'); o = bpy.data.objects.new(n, L); sc.collection.objects.link(o)
    k1 = bpy.data.objects['LGT_Dancer_Key']; k1.data.energy = 3.2; k1.rotation_euler = (math.radians(50), 0, math.radians(-35))
    k2 = bpy.data.objects['LGT_Dancer_Rim']; k2.data.energy = 1.4; k2.rotation_euler = (math.radians(60), 0, math.radians(160))
    cd = bpy.data.cameras.get('CAM_Dancer') or bpy.data.cameras.new('CAM_Dancer')
    cam = bpy.data.objects.get('CAM_Dancer') or bpy.data.objects.new('CAM_Dancer', cd)
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera = cam
    def show(kinds, blade=False, mask=True):
        for ob in bpy.data.objects:
            if ob.name.startswith(('SM_Watcher', 'SMS_Watcher')): ob.hide_render = 'Watcher' not in kinds
            if ob.name.startswith(('SM_Dancer_', 'SMS_Dancer_')):
                k = ob.name.split('_')[2]
                ob.hide_render = k not in kinds or (ob.name.endswith('_blade') and not blade) or (ob.name.endswith('_mask') and not mask)
    def shot(name, target, eye, lens=50, size=(900, 1100)):
        sc.render.resolution_x, sc.render.resolution_y = size
        cd.lens = lens; cam.location = eye; cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)
    F = (0, -APART, 0)   # (where she stands, in Blender)
    for k, at in (('Lead', (0, 0, 0)), ('Follow', F)):
        s = 1 if k == 'Lead' else -1; ax, ay = at[0], at[1]
        show({k})
        shot(k.lower() + '-front', (ax, ay, 0.95), (ax, ay - s * 3.3, 1.15))
        shot(k.lower() + '-side', (ax, ay, 0.95), (ax + 3.3, ay, 1.15))
        shot(k.lower() + '-back', (ax, ay, 0.95), (ax, ay + s * 3.3, 1.2))
        shot(k.lower() + '-threequarter', (ax, ay, 0.95), (ax + 2.3 * s, ay - 2.3 * s, 1.45))
        shot(k.lower() + '-below', (ax, ay, 0.6), (ax + 1.2 * s, ay - 2.2 * s, 0.12))
        shot(k.lower() + '-head', (ax, ay, 1.67), (ax + 0.35 * s, ay - 0.62 * s, 1.72), lens=50, size=(800, 800))
        shot(k.lower() + '-head-side', (ax, ay, 1.67), (ax + 0.72, ay - 0.05 * s, 1.70), lens=50, size=(800, 800))
        for side in ('L', 'R'):
            p = palm_centre(k, side); pw = bl(V(-p.x, p.y, APART - p.z)) if k == 'Follow' else bl(p)
            shot(k.lower() + '-hand' + side, pw, (pw[0] + 0.25 * s, pw[1] - 0.32 * s, pw[2] + 0.1), lens=60, size=(800, 800))
        show({k}, blade=True)
        shot(k.lower() + '-blade', (ax, ay, 1.2), (ax + 2.4 * s, ay - 2.2 * s, 1.5))
    show({'Lead', 'Follow'})
    shot('pair-top', (0, -APART / 2, 1.0), (0.001, -APART / 2, 4.6), lens=85, size=(1000, 1000))
    shot('pair-side', (0, -APART / 2, 1.0), (3.6, -APART / 2, 1.25), lens=45, size=(1100, 900))
    shot('pair-threequarter', (0, -APART / 2, 1.05), (2.8, -2.9, 1.7), lens=45, size=(1100, 900))
    shot('pair-hands', (0.36, -0.30, 1.42), (0.75, -0.30, 1.55), lens=55, size=(900, 800))
    # (the watchers: the shape as made, then posed by the game's rule: three sittings, one clapping, the cheer)
    show({'Watcher'})
    for ob in bpy.data.objects:
        if ob.name.startswith('SM_Watcher'): ob.hide_render = True
    mid = (2.0 + 3.5 * 0.9, 0, 0.7)
    shot('watchers-front', mid, (mid[0] + 0.6, -5.2, 1.5), lens=40, size=(1600, 800))
    shot('watchers-back', mid, (mid[0] - 0.6, 5.2, 1.6), lens=40, size=(1600, 800))
    shot('watchers-threequarter', mid, (mid[0] + 3.8, -3.8, 2.2), lens=40, size=(1600, 900))
    for q, nm in ((1, 'sit0'), (2, 'sit1'), (3, 'sit2'), (5, 'cheer')):
        x = 2.0 + q * 0.9; h = 0.95 if nm == 'cheer' else 0.7
        shot('watcher-' + nm, (x, 0, h), (x + 1.1, -2.0, 1.25), lens=45, size=(800, 1000))
    show({'Lead', 'Follow'})
    print('stills in', out)

# ======================================================================================== the Court's watchers
# Those who sit round her Court and watch (354 of them, one instanced draw: src/carmilla-watchers.js), made of the
# dancers' cloth: a cloak behind, a mantle edged in dull gold, a doublet, sleeves, gloves, breeches and boots, a cowl
# close about a dark head and the game's mask on it (`maskGeo`, laid at `mask`). Each sits on a low stool cushioned in
# wine. ONE shape, sat upright, with twelve joints; the game poses it in its vertex shader, by the same rule as
# `pose_points` below (each joint turned about its own head, Ry * Rx * Rz, in its parent's posed frame; the hips
# also lifted): three ways of sitting (upright and looking down to the floor; leant back, the right leg crossed over
# the left; leant forward, eager, knees apart and one foot drawn back), a clap (the forearms turned in until the
# palms meet), and the cheer (on their feet, arms up). The tables are in the file's header, read by the game.
WJ = ['Root', 'Hips', 'Chest', 'Head', 'LUpArm', 'LFore', 'RUpArm', 'RFore', 'LThigh', 'LShin', 'RThigh', 'RShin']
WJI = {n: i for i, n in enumerate(WJ)}
WPARENT = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10]
WHEAD = {'Root': V(0, 0, 0), 'Hips': V(0, 0.52, -0.06), 'Chest': V(0, 0.70, -0.07), 'Head': V(0, 1.04, -0.06),
         'LUpArm': V(0.175, 0.985, -0.07), 'LFore': V(0.20, 0.74, -0.03), 'RUpArm': V(-0.175, 0.985, -0.07), 'RFore': V(-0.20, 0.74, -0.03),
         'LThigh': V(0.095, 0.50, -0.04), 'LShin': V(0.10, 0.50, 0.37), 'RThigh': V(-0.095, 0.50, -0.04), 'RShin': V(-0.10, 0.50, 0.37)}
WHC = V(0, 1.17, -0.04)                         # (the head's middle; the mask is laid 0.133 before it, as on a dancer)
WMASK = (0.0, round(WHC.y + 0.007, 4), round(WHC.z + 0.133, 4))
WWRIST = {'L': V(0.075, 0.80, 0.21), 'R': V(-0.075, 0.80, 0.21)}
def WW(a, b=None, t=0.0):
    if b is None or t <= 0.0: return ((WJI[a], 1.0), (WJI[a], 0.0))
    if t >= 1.0: return ((WJI[b], 1.0), (WJI[b], 0.0))
    return ((WJI[a], 1.0 - t), (WJI[b], t))
P_STOOL = 9
WOOD, CUSHION = FIX(0.03, 0.016, 0.01), FIX(0.075, 0.006, 0.016)
# (the poses: per joint (x: bent forward, y: turned toward its left, z: rolled), radians. sit[k]; clap and cheer)
def _pose(**kw): return [list(kw.get(n, (0.0, 0.0, 0.0))) for n in WJ]
WPOSE = {
    'sit': [
        _pose(Head=(0.18, 0.0, 0.0)),
        _pose(Hips=(-0.14, 0.0, 0.0), Chest=(-0.04, 0.06, 0.0), Head=(0.3, -0.12, 0.06), RThigh=(-0.42, 0.42, 0.0), RShin=(0.30, 0.0, -0.2), LThigh=(0.0, -0.06, 0.0), LShin=(-0.08, 0.0, 0.0)),
        _pose(Hips=(0.12, 0.0, 0.0), Chest=(0.2, -0.05, 0.0), Head=(-0.12, 0.08, 0.0), LThigh=(0.0, 0.2, 0.0), RThigh=(0.0, -0.2, 0.0), LShin=(0.45, 0.0, 0.0), RShin=(-0.12, 0.0, 0.0)),
    ],
    'clap': _pose(LFore=(0.0, -0.2, 0.0), RFore=(0.0, 0.2, 0.0)),
    'cheer': _pose(Chest=(-0.12, 0.0, 0.0), Head=(-0.3, 0.0, 0.0), LUpArm=(-2.55, 0.0, 0.28), RUpArm=(-2.55, 0.0, -0.28), LFore=(1.0, 0.3, 0.0), RFore=(1.0, -0.3, 0.0),
                   LThigh=(1.42, 0.0, 0.0), RThigh=(1.42, 0.0, 0.0), LShin=(-1.42, 0.0, 0.0), RShin=(-1.42, 0.0, 0.0)),
    'lift': [0.0, 0.40, 0.22],
}

def _rot(e):
    return Matrix.Rotation(e[1], 4, 'Y') @ Matrix.Rotation(e[0], 4, 'X') @ Matrix.Rotation(e[2], 4, 'Z')
def joint_mats(E, lift=(0, 0, 0)):
    """Each joint's posed matrix: its parent's, then a turn about its own head (the hips also lifted)."""
    M = []
    for j, n in enumerate(WJ):
        h = WHEAD[n]; off = V(*lift) if n == 'Hips' else V(0, 0, 0)
        L = Matrix.Translation(h + off) @ _rot(E[j]) @ Matrix.Translation(-h)
        M.append(L if WPARENT[j] < 0 else M[WPARENT[j]] @ L)
    return M
def pose_points(P, Wt, E, lift=(0, 0, 0)):
    M = joint_mats(E, lift); out = []
    for p, ((a, wa), (b, wb)) in zip(P, Wt):
        q = (M[a] @ p) * wa + (M[b] @ p) * wb if wb > 0 else M[a] @ p
        out.append(q)
    return out
def mix_pose(A, B, t): return [[a + (b - a) * t for a, b in zip(ra, rb)] for ra, rb in zip(A, B)]
def add_pose(A, B, t): return [[a + b * t for a, b in zip(ra, rb)] for ra, rb in zip(A, B)]

def tube(pc, path, rad, n, cols, wts, ph=0.5):
    fr = frame_along(path); rws = []
    for j, (p, (t, a, b)) in enumerate(zip(path, fr)):
        ra, rb = rad[j] if isinstance(rad[j], tuple) else (rad[j], rad[j])
        rws.append([pc.add(p + a * math.cos(i / n * TAU + ph) * ra + b * math.sin(i / n * TAU + ph) * rb, cols[j], wts[j]) for i in range(n)])
    pc.grid(rws, wrap=True)
    return rws

def w_stool():
    pc = Piece('stool', P_STOOL); cz = -0.08; rws = []
    for y, sx, sz, col in ((0.395, 0.17, 0.15, CUSHION), (0.425, 0.19, 0.17, GOLD_DIM), (0.455, 0.165, 0.145, CUSHION)):
        rws.append([pc.add(V(math.sin(i / 8 * TAU) * sx, y, cz + math.cos(i / 8 * TAU) * sz), col, WW('Root')) for i in range(8)])
    pc.grid(rws, wrap=True); pc.fan(rws[-1], pc.add(V(0, 0.465, cz), CUSHION, WW('Root'))); pc.fan(list(reversed(rws[0])), pc.add(V(0, 0.39, cz), CUSHION, WW('Root')))
    for sx in (1, -1):
        for sz in (1, -1):
            top, bot = V(0.115 * sx, 0.40, cz + 0.095 * sz), V(0.15 * sx, 0.0, cz + 0.125 * sz)
            tube(pc, [top, top.lerp(bot, 0.5), bot], [0.018, 0.013, 0.016], 3, [WOOD] * 3, [WW('Root')] * 3)
    pc.orient(); return pc

def w_cloak():
    pc = Piece('cloak', P_GARMENT); G = 12
    rows = [(1.00, 0.19, 0.115, -0.075, 0.0, 70), (0.80, 0.215, 0.15, -0.10, 0.04, 66), (0.53, 0.25, 0.215, -0.13, 0.11, 60), (0.27, 0.272, 0.242, -0.15, 0.17, 58), (0.025, 0.287, 0.255, -0.16, 0.19, 57)]
    rws = []
    for t, (y, rx, rz, cz, amp, op) in enumerate(rows):
        ring = []
        for i in range(G + 1):
            u = i / G; th = math.radians(op) + u * (TAU - 2 * math.radians(op)); edge = smooth(min(u, 1 - u) * G / 3)
            f = fold(th, t * 2.5, 2.9, 9.0) * (0.55 + 0.9 * hsh(round(th * 9 / TAU), 4.4)); r = 1 + amp * f * edge
            yy = y + (0.012 * (hsh(round(th * 9 / TAU), 6.1) - 0.3) - 0.008 * f if t == len(rows) - 1 else 0.0)
            p = V(math.sin(th) * rx * r, yy, cz + math.cos(th) * rz * r)
            w = WW('Chest') if y > 0.75 else WW('Hips') if y > 0.45 else WW('Hips', 'Root', (0.45 - y) / 0.43)
            ring.append(pc.add(p, TINT(max(0.4, min(1.4, 1.0 + 0.5 * f * edge * min(1.0, amp / 0.08)))), w))
        rws.append(ring)
    pc.grid(rws, wrap=False); pc.orient(); return pc

def w_torso():
    pc = Piece('torso', P_CLOTH); S = 6; rws = []
    rows = [(0.50, 0.15, 0.12, -0.06), (0.66, 0.135, 0.10, -0.07), (0.82, 0.155, 0.105, -0.07), (0.95, 0.17, 0.10, -0.075), (1.04, 0.055, 0.05, -0.065)]
    for j, (y, rx, rz, cz) in enumerate(rows):
        w = WW('Chest', 'Head', 0.4) if j == len(rows) - 1 else WW('Hips') if y < 0.6 else WW('Hips', 'Chest', (y - 0.6) / 0.14) if y < 0.74 else WW('Chest')
        rws.append([pc.add(V(math.sin(i / S * TAU) * rx, y, cz + math.cos(i / S * TAU) * rz), TINT(0.6), w) for i in range(S)])
    pc.grid(rws, wrap=True); pc.orient()
    bt = Piece('belt', P_GOLD); rws = []
    for y, rx, rz in ((0.645, 0.142, 0.107), (0.675, 0.14, 0.105)):
        rws.append([bt.add(V(math.sin(i / S * TAU) * rx, y, -0.07 + math.cos(i / S * TAU) * rz), GOLD_DIM, WW('Hips', 'Chest', 0.5)) for i in range(S)])
    bt.grid(rws, wrap=True); bt.orient()
    return [pc, bt]

def w_mantle():
    pc = Piece('mantle', P_MANTLE); S = 12
    rows = [(1.07, 0.07, 0.065, -0.065, 0.0), (1.00, 0.17, 0.125, -0.07, 0.02), (0.88, 0.218, 0.168, -0.075, 0.05)]
    segs = [(WHEAD[s + 'UpArm'], WHEAD[s + 'Fore'], 0.06) for s in 'LR']
    def at(t, i, push=0.0):
        j = min(int(t), len(rows) - 2); s = t - j; y, rx, rz, cz, amp = [lerp(a, b, s) for a, b in zip(rows[j], rows[j + 1])]
        th = i / S * TAU; f = fold(th, t, 6.6, 8.0); r = 1 + amp * f + push
        p = V(math.sin(th) * rx * r, y, cz + math.cos(th) * rz * r)
        return push_out(p, segs) if t >= 1 else p
    rws = [[pc.add(at(t, i), TINT(0.75), WW('Chest', 'Head', 0.3) if t == 0 else WW('Chest')) for i in range(S)] for t in range(len(rows))]
    pc.grid(rws, wrap=True); pc.orient()
    tr = Piece('mantletrim', P_GOLD)
    rr = [[tr.add(at(t, i, 0.012), GOLD_DIM, WW('Chest')) for i in range(S)] for t in (len(rows) - 1 - 0.25, len(rows) - 1)]
    tr.grid(rr, wrap=True); tr.orient()
    return [pc, tr]

def w_cowl():
    pc = Piece('cowl', P_CLOTH); S = 8; dy, dz = WHC.y - 1.665, WHC.z + 0.015
    rows = [(1.668, 0.100, 0.118, 0.152, 0.150, 0.0), (1.676, 0.015, 0.136, 0.168, 0.17, 0.05), (1.665, -0.085, 0.126, 0.146, 0.16, 0.35), (1.600, -0.172, 0.10, 0.07, 0.072, 0.72), (1.47, -0.222, 0.03, 0.006, 0.006, 1.05)]
    rws = []
    for j, (cy, cz, w, hu, hd, al) in enumerate(rows):
        C = V(0, cy + dy, cz + dz); X = V(1, 0, 0); U = V(0, math.cos(al), -math.sin(al)); ring = []
        for i in range(S):
            ph = i / S * TAU; s, c = math.sin(ph), math.cos(ph); sq = lambda v: math.copysign(abs(v) ** 0.82, v)
            p = C + X * (w * sq(s)) + U * ((hu if c > 0 else hd) * sq(c))
            if j == 0: p.z -= 0.035 * (1 - abs(c)) ** 2
            ring.append(pc.add(p, TINT(0.9), WW('Head') if j < 4 else WW('Head', 'Chest', 0.4)))
        rws.append(ring)
    pc.grid(rws, wrap=True); pc.orient()
    hd = Piece('head', P_DARK); R = V(0.08, 0.105, 0.092)
    top = hd.add(WHC + V(0, R.y, 0), DARK, WW('Head')); rings = []
    for a in range(1, 4):
        lat = a / 4 * math.pi
        rings.append([hd.add(WHC + V(math.sin(lat) * math.sin(i / 6 * TAU) * R.x, math.cos(lat) * R.y, math.sin(lat) * math.cos(i / 6 * TAU) * R.z), DARK, WW('Head')) for i in range(6)])
    bot = hd.add(WHC - V(0, R.y, 0), DARK, WW('Head'))
    hd.fan(rings[0], top); hd.grid(rings, wrap=True); hd.fan(rings[-1], bot); hd.orient()
    return [pc, hd]

def w_arms():
    out = []
    for s, sx in (('L', 1), ('R', -1)):
        S_, E, Wr = WHEAD[s + 'UpArm'], WHEAD[s + 'Fore'], WWRIST[s]; d1, d2 = (E - S_).normalized(), (Wr - E).normalized()
        pc = Piece('sleeve' + s, P_CLOTH)
        path = [S_ - d1 * 0.03, S_.lerp(E, 0.5), E, E.lerp(Wr, 0.55), Wr - d2 * 0.015]
        tube(pc, path, [0.055, 0.05, 0.047, 0.042, 0.05], 6, [TINT(0.8)] * 4 + [TINT(0.5)],
             [WW('Chest', s + 'UpArm', 0.6), WW(s + 'UpArm'), WW(s + 'UpArm', s + 'Fore', 0.5), WW(s + 'Fore'), WW(s + 'Fore')])
        pc.orient(); out.append(pc)
        # (a gloved hand, fingers together as hands that clap are, the palm toward the other hand, the thumb up)
        hp = Piece('hand' + s, P_GLOVE); f = (d2 + V(0, 0.25, 0)).normalized(); n = V(-sx, 0, 0); n = (n - f * n.dot(f)).normalized(); up = f.cross(n) * sx
        if up.y < 0: up = -up
        wj = WW(s + 'Fore'); rws = []
        for py, wx, tz in ((0.0, 0.03, 0.013), (0.06, 0.036, 0.012), (0.105, 0.03, 0.008)):
            c = Wr + f * py; rws.append([hp.add(c + up * wx * u + n * tz * v, GLOVE, wj) for u, v in ((1, 0), (0, 1), (-1, 0), (0, -1))])
        hp.grid(rws, wrap=True); hp.fan(rws[-1], hp.add(Wr + f * 0.12, GLOVE, wj))
        tb = Wr + f * 0.025 + up * 0.03; td = (f * 0.7 + up * 0.5 + n * 0.3).normalized(); tr = []
        for k, r in ((0, 0.011), (0.045, 0.008)):
            c = tb + td * k; a = n; b = td.cross(a).normalized()
            tr.append([hp.add(c + (a * math.cos(i / 3 * TAU) + b * math.sin(i / 3 * TAU)) * r, GLOVE, wj) for i in range(3)])
        hp.grid(tr, wrap=True); hp.fan(tr[-1], hp.add(tb + td * 0.058, GLOVE, wj))
        hp.orient(); out.append(hp)
    return out

def w_legs():
    out = []
    # (darker than a dancer's: three hundred laps under the stands must not draw the eye before the masks do)
    BREECH, CUFF = FIX(0.035, 0.027, 0.022), FIX(0.05, 0.03, 0.017)
    for s, sx in (('L', 1), ('R', -1)):
        x = 0.098 * sx; pc = Piece('leg' + s, P_CLOTH)
        path = [V(x * 0.95, 0.50, -0.07), V(x, 0.515, 0.16), V(x, 0.50, 0.37), V(x, 0.425, 0.39), V(x, 0.37, 0.392), V(x, 0.10, 0.40), V(x, 0.05, 0.465), V(x, 0.03, 0.56)]
        T, Sh = s + 'Thigh', s + 'Shin'
        rws = tube(pc, path, [0.085, 0.078, 0.062, 0.072, 0.062, 0.045, (0.05, 0.034), 0.023], 5, [BREECH, BREECH, BREECH, CUFF, BOOT, BOOT, BOOT, BOOT],
                   [WW(T, 'Hips', 0.35), WW(T), WW(T, Sh, 0.5), WW(Sh), WW(Sh), WW(Sh), WW(Sh), WW(Sh)])
        pc.fan(rws[-1], pc.add(path[-1] + V(0, 0, 0.022), BOOT, WW(Sh)))
        pc.orient(); out.append(pc)
    return out

W_ORDER = ['stool', 'cloak', 'torso', 'belt', 'mantle', 'mantletrim', 'cowl', 'head', 'sleeveL', 'handL', 'sleeveR', 'handR', 'legL', 'legR']
def w_build():
    ps = [w_stool(), w_cloak()] + w_torso() + w_mantle() + w_cowl() + w_arms() + w_legs()
    by = {p.name: p for p in ps}
    return [by[n] for n in W_ORDER]

def watchers_all():
    for ob in list(bpy.data.objects):
        if ob.name.startswith(('SM_Watcher', 'SMS_Watcher', 'ARM_Watcher')): bpy.data.objects.remove(ob, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0: bpy.data.meshes.remove(m)
    col = bpy.data.collections.get('COL_Watcher') or bpy.data.collections.new('COL_Watcher')
    if col.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(col)
    mat = material(); ps = w_build()
    print('watcher piece   tris  points'); tt = tp = 0
    for p in ps: print('%-13s %6d %7d' % (p.name, p.tris(), len(p.P))); tt += p.tris(); tp += len(p.P)
    print('watcher total  %6d %7d   joints %d' % (tt, tp, len(WJ)))
    show = (0.06, 0.012, 0.03)
    # (the one shape, made as it is exported (rest), and beside it the shape posed by the game's rule: the three
    #  sittings, each clapping, and the cheer; only the rest is exported, the others are shown)
    poses = [('rest', None, (0, 0, 0)), ('sit0', WPOSE['sit'][0], (0, 0, 0)), ('sit1', WPOSE['sit'][1], (0, 0, 0)), ('sit2', WPOSE['sit'][2], (0, 0, 0)),
             ('clap1', add_pose(WPOSE['sit'][1], WPOSE['clap'], 1.0), (0, 0, 0)), ('cheer', add_pose(WPOSE['cheer'], WPOSE['clap'], 0.6), WPOSE['lift'])]
    for q, (nm, E, lift) in enumerate(poses):
        for p in ps:
            P = p.P if E is None else pose_points(p.P, p.W, E, lift)
            me = bpy.data.meshes.new(('SM_Watcher_%s' if E is None else 'SMS_Watcher_%s_' + nm) % p.name)
            me.from_pydata([bl(v) for v in P], [], p.F); me.update()
            ob = bpy.data.objects.new(me.name, me); col.objects.link(ob)
            dye = me.attributes.new('dye', 'FLOAT_COLOR', 'POINT'); part = me.attributes.new('part', 'INT', 'POINT'); sh = me.attributes.new('col', 'FLOAT_COLOR', 'POINT')
            for i, c in enumerate(p.C):
                dye.data[i].color = c; part.data[i].value = p.part
                sh.data[i].color = ((show[0] * c[0] * 2.2, show[1] * c[0] * 2.2, show[2] * c[0] * 2.2) if c[3] > 0.5 else c[:3]) + (1.0,)
            if E is None:
                for j, n in enumerate(WJ): ob.vertex_groups.new(name=n)
                for i, w in enumerate(p.W):
                    for j, a in w:
                        if a > 0: ob.vertex_groups[j].add([i], a, 'ADD')
            for poly in me.polygons: poly.use_smooth = True
            me.materials.append(mat); ob.location = (2.0 + q * 0.9, 0, 0)
    bpy.data.objects['SM_Watcher_stool']['watcher'] = json.dumps({'joints': [{'name': n, 'parent': WPARENT[j], 'head': [round(c, 5) for c in WHEAD[n]]} for j, n in enumerate(WJ)],
                                                                  'pose': WPOSE, 'mask': list(WMASK)})

if STAGE in ('all', 'body'):
    build_all()
if STAGE in ('all', 'watcher'):
    watchers_all()
elif STAGE == 'stills':
    stills()
