# The Vale: a place thirty times the meadow's size and made in its likeness, built in Blender and written out for
# the game (public/maps/vale.bin). The meadow itself lies at its middle as it always did: the stream with its ford
# and its pond, the path, the ring of stones on its rise, the hills about it. Round that the land goes on: the
# stream is a river, west out of a gap in the mountains and east into a lake with an island; a second water comes
# down from the north through a gorge it has cut in the hills; north of the ford a village stands on a shelf above
# the river, its streets, its square, its church, its mills and a keep on the hill over it; a hamlet by the lake,
# farmsteads, keeps on crags; woods of round trees in the low land and of pines up the slopes; a tableland with
# cliffs to the south-east, a massif to the north-west, and mountains all round to close the view.
#
# Run in Blender (exec, with SECTION set first):
#   SECTION = 'all'      the land, what stands on it, and the file           (a new scene: blender/vale.blend)
#   SECTION = 'export'   only the file, from the scene as it is now: the land's mesh as it has been sculpted since,
#                        the buildings where they have been moved to (COL_Buildings: kind, place, quarter turns)
# Measures: Blender (X, Y, Z) is the game's (x, -z, y), which is the physics' own. One water level (the game has one).
import bpy, bmesh, json, math, os, struct
import numpy as np

SECTION = globals().get('SECTION', 'all')
ROOT = globals().get('ROOT', r'C:\Users\User\Documents\small-magic')
SIZE, N = 2048.0, 1025          # metres across; points across (2 m apart)
CELL = SIZE / (N - 1)
WATER = -0.14
HOME = (0.0, -4.0)
EDGE = 740.0                    # how far from home they may go
MASK = 512                      # the masks: points across (4 m apart)

# ---------------------------------------------------------------------------------------------------------- numbers
def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def _hash(ix, iy, seed):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF).astype(np.float32) / np.float32(0x1000000)

def vnoise(x, y, seed=0):
    xi, yi = np.floor(x), np.floor(y)
    fx, fy = (x - xi).astype(np.float32), (y - yi).astype(np.float32)
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    xi, yi = xi.astype(np.int64), yi.astype(np.int64)
    a, b = _hash(xi, yi, seed), _hash(xi + 1, yi, seed)
    c, d = _hash(xi, yi + 1, seed), _hash(xi + 1, yi + 1, seed)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy

def fbm(x, y, octaves=5, seed=0, gain=0.5, lac=2.03):
    s, amp, tot = 0.0, 1.0, 0.0
    for o in range(octaves):
        s = s + amp * vnoise(x, y, seed + 17 * o); tot += amp; amp *= gain; x = x * lac + 3.1; y = y * lac + 7.7
    return s / tot

def ridged(x, y, octaves=5, seed=0):
    s, amp, tot = 0.0, 1.0, 0.0
    for o in range(octaves):
        n = 1.0 - np.abs(2.0 * vnoise(x, y, seed + 31 * o) - 1.0)
        s = s + amp * n * n; tot += amp; amp *= 0.5; x = x * 2.07 + 1.3; y = y * 2.07 + 5.1
    return s / tot

def spline(pts, per=10):
    """A Catmull-Rom curve through the points, `per` steps a span."""
    p = np.array(pts, dtype=np.float64); out = []
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(p[-1])
    return np.array(out)

def near(line, X, Z):
    """How far each place is from a line of points."""
    best = np.full(X.shape, 1e18, dtype=np.float32)
    for a, b in zip(line[:-1], line[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dz * dz
        if l2 < 1e-9: continue
        t = np.clip(((X - a[0]) * dx + (Z - a[1]) * dz) / l2, 0, 1)
        ex, ez = X - a[0] - dx * t, Z - a[1] - dz * t
        np.minimum(best, ex * ex + ez * ez, out=best)
    return np.sqrt(best)

# ------------------------------------------------------------------------------------------------------- what is where
# (the meadow's own, kept: its stream, pond, path, the stones' rise, and all its hills but the one the village road now climbs)
STREAM = [(-1030, 190), (-900, 150), (-790, 196), (-660, 150), (-560, 176), (-440, 90), (-330, 118), (-230, 52), (-140, 22), (-70, 12), (-34, 7), (-14, 2.5), (0, 4.5), (10, 3.5), (19, 5), (34, 1), (60, -8), (140, -24), (230, -66), (330, -30), (420, -74), (500, -52), (560, -70)]
OUTFLOW = [(790, -90), (860, -130), (940, -116), (1030, -160)]
GORGE = [(150, 1030), (120, 900), (170, 780), (96, 660), (150, 540), (210, 430), (186, 330), (232, 240), (200, 150), (150, 80), (100, 30), (60, -8)]
POND = (19, 5, 7.5)
LAKE = (690, -70, 150)
ISLE = (716, -44, 34)
MERE = (-520, -330, 48)
CIRCLE = (5, -31)
WAY = [(0, 36), (-1, 26), (-3, 16), (-1.5, 8), (0, 4.5), (1.5, -2), (0.5, -12), (3, -22), (5, -30)]
HILLS = [(-78, 58, 30, 16), (74, 72, 28, 14), (-82, -48, 32, 18), (64, -62, 30, 20), (0, -98, 26, 12), (-118, 6, 22, 10), (118, 4, 24, 13),
         # (the vale's: further out, wider and higher)
         (0, 318, 62, 30), (-190, 250, 70, 34), (190, 330, 60, 26), (300, 110, 64, 30), (-260, -70, 74, 38), (-170, -230, 80, 44), (60, -250, 66, 30),
         (260, -210, 84, 46), (390, 60, 56, 24), (-360, 250, 86, 50), (-420, -160, 70, 36), (460, 250, 90, 54), (540, -300, 78, 40), (-560, 20, 76, 46),
         (-300, 440, 92, 58), (330, 470, 84, 48), (30, 520, 76, 40), (-110, -470, 88, 52), (200, -520, 70, 34), (-620, -420, 96, 62), (640, 330, 88, 50),
         (-640, 330, 80, 44), (120, -640, 96, 60), (-380, -560, 90, 56), (560, 520, 100, 66), (-90, 640, 86, 50), (420, -640, 92, 54)]
TABLE = (470, -470, 150, 46)     # the tableland: where, how wide, how high
MASSIF = (-640, 640, 360, 84)    # the massif (nothing here is over 125 m: the game keeps heights in half floats)
# (the village, north of the ford: its streets; and the lesser places)
STREETS = {
    'high': [(0, 36), (-3, 60), (2, 86), (0, 112), (0, 160), (2, 214), (0, 262), (0, 296)],
    'cross': [(-128, 170), (-64, 163), (0, 160), (62, 157), (130, 150)],
    'back': [(-98, 216), (-46, 212), (2, 214), (52, 213), (86, 206)],
    'low': [(-86, 114), (-40, 111), (0, 112), (46, 109), (96, 113)],
    'mill': [(-86, 114), (-120, 90), (-146, 62), (-150, 46)],
    'lake': [(130, 150), (230, 120), (330, 96), (430, 70), (500, 44)],
    'shore': [(476, 30), (500, 44), (536, 62), (566, 50)],
    'west': [(-128, 170), (-230, 150), (-330, 176), (-440, 150), (-520, 80)],
    'south': [(5, -30), (10, -80), (-20, -150), (-40, -240), (-56, -300), (-60, -326)],
}
SQUARE = (0, 160, 15)
VILLAGE = (0, 165, 150, 90)      # its shelf: middle, half its length east-west, half its breadth

def make_heights():
    ax = np.linspace(-SIZE / 2, SIZE / 2, N, dtype=np.float32)
    X, Z = np.meshgrid(ax, ax)                                    # [j (z), i (x)]
    r = np.hypot(X - HOME[0], Z - HOME[1])
    stream, out, gorge = spline(STREAM), spline(OUTFLOW), spline(GORGE)
    # ---- water: how far inside its edge each place is (above 0: in it)
    half = 1.7 + 4.3 * sstep(110, 330, r)
    w = half - near(stream, X, Z)
    w = np.maximum(w, 5.5 - near(out, X, Z))
    w = np.maximum(w, 2.2 + 1.6 * sstep(100, 300, Z) - near(gorge, X, Z))
    w = np.maximum(w, POND[2] - np.hypot(X - POND[0], Z - POND[1]) + 1.2 * vnoise(X * 0.3, Z * 0.3, 3))
    lake = LAKE[2] * (0.82 + 0.36 * fbm(X * 0.006 + 9, Z * 0.006, 3, 5)) - np.hypot(X - LAKE[0], (Z - LAKE[1]) * 1.25)
    isle = ISLE[2] * (0.8 + 0.4 * vnoise(X * 0.03, Z * 0.03, 8)) - np.hypot(X - ISLE[0], Z - ISLE[1])
    lake = np.minimum(lake, -isle - 6)
    mere = MERE[2] * (0.8 + 0.4 * vnoise(X * 0.02, Z * 0.02, 12)) - np.hypot(X - MERE[0], Z - MERE[1])
    still = np.maximum(lake, mere)
    w = np.maximum(w, still)
    # ---- the land: low and level by the water, rolling away from it (the meadow's own way of it)
    h = 0.42 + (1.5 * vnoise(X * 0.014 + 2, Z * 0.014, 1) + 0.55 * vnoise(X * 0.045 + 7, Z * 0.045, 2) + 2.1) * sstep(-1, -14, w)
    h += 3.2 * sstep(26, 5, np.hypot(X - CIRCLE[0], Z - CIRCLE[1]))
    h += 3.2 * sstep(-3, -32, w) + sstep(55, 110, r) * 3.5 * (vnoise(X * 0.03 + 21, Z * 0.03 + 4, 4) + 0.6)
    # (and further out it swells: broad downs, the higher the further from any water)
    away = sstep(-12, -150, w)
    h += sstep(130, 420, r) * away * (5 + 13 * fbm(X * 0.0036 + 4, Z * 0.0036, 4, 21))
    # ---- hills: round, each its own; a river that meets one has cut through it
    cut = sstep(-1.5, -26, w)
    for k, (hx, hz, hr, hh) in enumerate(HILLS):
        if k < 7:      # (the meadow's own, as they are there)
            d = np.hypot(X - hx, Z - hz) + 2.5 * vnoise(X * 0.06 + 3 + hx, Z * 0.06 + 9 + hz, 6)
            h += hh * sstep(hr, hr * 0.32, d)
            continue
        # (the vale's: longer one way than the other, each turned its own way, their feet uneven, their sides easier)
        rs = np.random.default_rng(100 + k); ang = rs.random() * math.pi; el = 1.0 + 0.9 * rs.random(); ca, sa = math.cos(ang), math.sin(ang)
        dx, dz = X - hx, Z - hz
        d = np.hypot((dx * ca + dz * sa) / el, -dx * sa + dz * ca) + hr * 0.42 * (fbm(X * 0.011 + hx, Z * 0.011 + hz, 3, 200 + k) - 0.5)
        h += hh * sstep(hr * 1.2, hr * 0.1, d) ** 1.3 * cut
    # ---- the tableland: level on top, cliffs round it, a way up its north side
    td = np.hypot(X - TABLE[0], Z - TABLE[1]) + 34 * (fbm(X * 0.012, Z * 0.012 + 5, 3, 33) - 0.5)
    top = sstep(TABLE[2], TABLE[2] - 16, td)
    ramp = sstep(34, 8, np.abs(X - (TABLE[0] - 30))) * sstep(TABLE[1] + TABLE[2] + 40, TABLE[1] + TABLE[2] - 60, Z) * sstep(TABLE[1], TABLE[1] + 60, Z)
    h += TABLE[3] * np.maximum(top, 0.9 * ramp * sstep(TABLE[2] + 70, TABLE[2] - 10, td)) * cut
    # ---- the massif, and the mountains all round
    md = np.hypot(X - MASSIF[0], Z - MASSIF[1])
    rg = ridged(X * 0.0042 + 1, Z * 0.0042 + 2, 5, 41)
    h += MASSIF[3] * sstep(MASSIF[2], 30, md) ** 1.5 * (0.55 + 0.75 * rg) * cut
    rim = sstep(EDGE - 40, 1010, np.hypot(X, Z) + 60 * (fbm(X * 0.004, Z * 0.004 + 8, 3, 51) - 0.5))
    gap = sstep(-4, -70, w)
    h += rim ** 1.6 * gap * (26 + 74 * ridged(X * 0.0031 + 7, Z * 0.0031, 5, 61))
    # ---- the village's shelf: the land eased toward a gentle rise, to build on
    vd = np.maximum(np.abs(X - VILLAGE[0]) - VILLAGE[2], np.abs(Z - VILLAGE[1]) - VILLAGE[3])
    shelf = 3.4 + 0.022 * (Z - 90) + 0.5 * vnoise(X * 0.02, Z * 0.02, 71)
    h += (shelf - h) * 0.82 * sstep(34, -6, vd) * sstep(-2, -10, w)
    hd = np.maximum(np.abs(X - 520) - 60, np.abs(Z - 46) - 44)
    h += (2.6 + 0.4 * vnoise(X * 0.03, Z * 0.03, 73) - h) * 0.8 * sstep(26, -4, hd) * sstep(-2, -10, w)
    # ---- the small of it: what is under the grass, and rock where it is high or steep
    h += 0.3 * (fbm(X * 0.08, Z * 0.08, 3, 81) - 0.5) * sstep(-1, -9, w)
    rock = sstep(30, 80, h)
    h += rock * 5.0 * (ridged(X * 0.021, Z * 0.021, 4, 91) - 0.4)
    # (nothing over 125 m: the game keeps the ground's height in half floats, which above 128 go by eighths of a metre)
    h = np.where(h > 100, 100 + 24 * (1 - np.exp(-(h - 100) / 24)), h)
    # ---- the beds of the still waters (the lake, the mere). Those of the running ones (the river, the gorge's water,
    # the pond the stream widens to) are not cut here: a stream three metres across cannot be drawn in points two
    # metres apart. The game cuts them itself, from where they run (world.js), as the meadow's stream always was.
    bed = sstep(-1.5, 1.0, still)
    h = h * (1 - bed) - (0.8 + 3.2 * sstep(5, 46, still)) * bed
    return X, Z, h.astype(np.float32), w.astype(np.float32)

def make_masks(X, Z, h, w):
    """What the ground is, coarser: rock, wood, flowers, tilled."""
    gz, gx = np.gradient(h, CELL)
    slope = np.hypot(gx, gz)
    rock = np.clip(sstep(0.62, 1.05, slope) + sstep(60, 104, h) * 0.7, 0, 1)
    wood = sstep(0.46, 0.62, fbm(X * 0.0052 + 30, Z * 0.0052, 4, 101)) * sstep(170, 260, np.hypot(X - 0, Z - 150) * 1.0) * sstep(150, 220, np.hypot(X - HOME[0], Z - HOME[1]))
    wood = np.maximum(wood, 0.8 * sstep(250, 110, np.hypot(X + 640, Z - 640)) )            # the massif's skirts
    wood = np.maximum(wood, 0.9 * sstep(170, 80, np.hypot(X - 300, Z + 330)))             # a wood south-east
    wood = np.maximum(wood, 0.9 * sstep(150, 70, np.hypot(X + 330, Z - 60)))              # and one west
    wood *= (1 - rock) * sstep(-4, -16, w) * sstep(96, 70, h)
    pine = sstep(26, 56, h) + sstep(250, 110, np.hypot(X + 640, Z - 640))
    flowers = (0.07 + 0.62 * sstep(0.12, 0.6, vnoise(X * 0.035 + 50, Z * 0.035, 111) + 0.5 * vnoise(X * 0.11, Z * 0.11 + 9, 112))) * (1 - 0.7 * wood) * (1 - rock)
    # (strips of tilled ground east and west of the village, and by the hamlet)
    till = np.zeros_like(h)
    for cx, cz, hx, hz in [(-218, 170, 62, 70), (222, 196, 60, 62), (430, 136, 50, 40)]:
        inside = np.minimum(hx - np.abs(X - cx), hz - np.abs(Z - cz))
        till = np.maximum(till, sstep(0, 6, inside) * (0.55 + 0.45 * (np.floor((X - cx) / 9) % 2)))
    till *= (1 - rock) * sstep(-3, -10, w)
    return rock, wood, np.clip(pine, 0, 1), flowers, till, slope

# ------------------------------------------------------------------------------------------------ what stands on it
PAD = {'cottage': (9.5, 7.3), 'keep': (6.4, 7.4), 'mill': (3.6, 4.2), 'abbey': (10.6, 5.6)}

def layout(X, Z, h, w, slope, wood, pine):
    rng = np.random.default_rng(7)
    def at(x, z):
        i, j = int(round((x + SIZE / 2) / CELL)), int(round((z + SIZE / 2) / CELL))
        return float(h[min(N - 1, max(0, j)), min(N - 1, max(0, i))]), float(w[min(N - 1, max(0, j)), min(N - 1, max(0, i))]), float(slope[min(N - 1, max(0, j)), min(N - 1, max(0, i))])
    streets = {k: spline(v, 8) for k, v in STREETS.items()}
    def to_street(x, z):
        return min(float(np.min(np.hypot(s[:, 0] - x, s[:, 1] - z))) for s in streets.values())
    built = []
    def room(kind, x, z, rot, gap=1.5):
        hx, hz = PAD[kind]
        if rot % 2: hx, hz = hz, hx
        for b in built:
            bx, bz = PAD[b['kind']]
            if b['rot'] % 2: bx, bz = bz, bx
            if abs(x - b['x']) < hx + bx + gap and abs(z - b['z']) < hz + bz + gap: return False
        return True
    def put(kind, x, z, rot, name=None):
        if not room(kind, x, z, rot): return False
        built.append({'kind': kind, 'x': round(float(x), 2), 'z': round(float(z), 2), 'rot': int(rot) % 4, 'name': name or f'{kind}{len(built)}'})
        return True
    # (first what there is one of: the church off the back lane, the keep on the hill over the village, the mills)
    put('abbey', 66, 232, 0, 'church')
    put('keep', 0, 318, 0, 'keep-hill')
    put('mill', -152, 40, 0, 'mill-river')
    put('mill', 176, 132, 1, 'mill-east')
    put('mill', 548, 76, 0, 'mill-lake')
    put('keep', -560, 20, 1, 'keep-west')
    put('keep', 470, -470, 2, 'keep-table')
    put('keep', ISLE[0], ISLE[1], 3, 'keep-isle')
    put('abbey', -60, -346, 0, 'abbey-south')
    # (cottages down both sides of each street, door to the street. Physics: x east, y north (-z); the door is on local y-.
    # A quarter turn k takes local y- to: 0 south(+z), 1 east, 2 north(-z), 3 west.)
    def along(name, step, back, skip=lambda x, z: False, sides=(1, -1)):
        s = streets[name]; run = 0.0; last = -1e9
        for a, b in zip(s[:-1], s[1:]):
            seg = float(np.hypot(*(b - a))); run += seg
            if run - last < step: continue
            last = run
            d = (b - a) / max(seg, 1e-6); nrm = np.array([-d[1], d[0]])
            for side in sides:
                p = a + nrm * side * back
                x, z = float(p[0]), float(p[1])
                if skip(x, z): continue
                # (the door looks back at the street: -nrm*side)
                fx, fz = -nrm[0] * side, -nrm[1] * side
                rot = (0 if fz > 0 else 2) if abs(fz) >= abs(fx) else (1 if fx > 0 else 3)
                hh, ww, sl = at(x, z)
                if ww > -6 or sl > 0.3: continue
                # (and no nearer another street than its own)
                if min(float(np.min(np.hypot(o[:, 0] - x, o[:, 1] - z))) for k, o in streets.items() if k != name) < back - 1.5: continue
                put('cottage', x, z, rot)
    sq = lambda x, z: math.hypot(x - SQUARE[0], z - SQUARE[1]) < SQUARE[2] + 9
    along('cross', 25, 12.5, sq)
    along('low', 27, 12.5)
    along('back', 27, 12.5)
    along('high', 27, 14.5, lambda x, z: sq(x, z) or z < 66 or z > 250)
    along('shore', 22, 12.5)
    along('lake', 60, 13.5, lambda x, z: x < 380, sides=(1,))
    along('west', 96, 14, lambda x, z: x > -200, sides=(-1,))
    # ---- trees: over a grid, each put a little off its place; thick where the wood is, few in the open
    trees = []
    G = 9.0; n = int(SIZE / G)
    for jj in range(n):
        for ii in range(n):
            x = -SIZE / 2 + (ii + rng.random()) * G; z = -SIZE / 2 + (jj + rng.random()) * G
            if math.hypot(x, z) > EDGE + 150: continue
            i, j = int((x + SIZE / 2) / CELL), int((z + SIZE / 2) / CELL)
            hh, ww, sl, wd, pn = h[j, i], w[j, i], slope[j, i], wood[j, i], pine[j, i]
            if ww > -3 or sl > 0.75 or hh > 100: continue
            open_ = 0.012 if math.hypot(x - HOME[0], z - HOME[1]) > 150 else 0.0     # (the meadow's own trees are set by hand, in the game)
            if rng.random() > max(wd * 0.72, open_): continue
            if to_street(x, z) < 6: continue
            if any(abs(x - b['x']) < 14 and abs(z - b['z']) < 14 for b in built): continue
            if math.hypot(x - SQUARE[0], z - SQUARE[1]) < 22: continue
            kind = 1 if rng.random() < pn else 0
            size = (11 + 9 * rng.random()) if kind else (7 + 5 * rng.random())
            trees.append((x, z, size, kind))
    # ---- boulders: under what is steep, and on the heights
    rocks = []
    for _ in range(26000):
        x, z = (rng.random(2) - 0.5) * SIZE
        if math.hypot(x, z) > EDGE + 120: continue
        i, j = int((x + SIZE / 2) / CELL), int((z + SIZE / 2) / CELL)
        if w[j, i] > -2: continue
        p = 0.02 + 0.9 * min(1.0, max(0.0, (slope[j, i] - 0.35) / 0.5)) + (0.25 if h[j, i] > 60 else 0)
        if rng.random() > p * 0.5: continue
        if to_street(x, z) < 5 or any(abs(x - b['x']) < 13 and abs(z - b['z']) < 13 for b in built): continue
        rocks.append((x, z, 0.6 + 2.4 * rng.random() ** 2))
    return built, trees, rocks

# --------------------------------------------------------------------------------------------------------- Blender
def col(name):
    c = bpy.data.collections.get(name)
    if not c: c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c

def mat(name, rgb, rough=0.9, attr=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1); bsdf.inputs['Roughness'].default_value = rough
    if attr:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = attr
        m.node_tree.links.new(a.outputs['Color'], bsdf.inputs['Base Color'])
    m.diffuse_color = (*rgb, 1)
    return m

def boxes(name, parts, material_of):
    """A mesh of boxes: (x0, y0, z0, x1, y1, z1, material's place) each; or a wedge (a roof) when given 'roof'."""
    bm = bmesh.new()
    for p in parts:
        x0, y0, z0, x1, y1, z1, mi = p[:7]
        if len(p) > 7 and p[7] == 'roof':        # ridge along x
            v = [bm.verts.new(c) for c in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, (y0 + y1) / 2, z1), (x1, (y0 + y1) / 2, z1)]]
            fs = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
        elif len(p) > 7 and p[7] == 'cone':      # a round thing narrowing upward: (cx, cy, z0, r0, r1, z1, mat, 'cone')
            cx, cy, zb, r0, r1, zt = x0, y0, z0, x1, y1, z1; K = 10
            lo = [bm.verts.new((cx + r0 * math.cos(a * 2 * math.pi / K), cy + r0 * math.sin(a * 2 * math.pi / K), zb)) for a in range(K)]
            hi = [bm.verts.new((cx + r1 * math.cos(a * 2 * math.pi / K), cy + r1 * math.sin(a * 2 * math.pi / K), zt)) for a in range(K)]
            for a in range(K):
                f = bm.faces.new((lo[a], lo[(a + 1) % K], hi[(a + 1) % K], hi[a])); f.material_index = mi
            f = bm.faces.new(hi); f.material_index = mi
            continue
        else:
            v = [bm.verts.new(c) for c in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]]
            fs = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)]
        for f in fs:
            face = bm.faces.new([v[k] for k in f]); face.material_index = mi
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in material_of: me.materials.append(m)
    return me

def to_blender(X, Z, h, w, masks, built, trees, rocks):
    rock, wood, pine, flowers, till, slope = masks
    scene = bpy.context.scene
    # ---- the land
    me = bpy.data.meshes.new('SM_Vale_Land')
    co = np.empty((N * N, 3), dtype=np.float32); co[:, 0] = X.ravel(); co[:, 1] = -Z.ravel(); co[:, 2] = h.ravel()
    me.vertices.add(N * N); me.vertices.foreach_set('co', co.ravel())
    ii, jj = np.meshgrid(np.arange(N - 1), np.arange(N - 1))
    a = (jj * N + ii).ravel()
    quads = np.stack([a, a + N, a + N + 1, a + 1], axis=1).astype(np.int32)       # (counter-clockwise seen from above, Y being -z)
    me.loops.add(quads.size); me.loops.foreach_set('vertex_index', quads.ravel())
    me.polygons.add(len(quads)); me.polygons.foreach_set('loop_start', np.arange(0, quads.size, 4, dtype=np.int32))
    try: me.polygons.foreach_set('loop_total', np.full(len(quads), 4, dtype=np.int32))
    except Exception: pass
    me.update(calc_edges=True); me.validate()
    # (painted as it will be: grass, the path's earth, shore sand, tilled ground, wood floor, rock, and snow on the heights)
    streets = [spline(v, 8) for v in STREETS.values()] + [spline(WAY, 8)]
    lane = np.full(X.shape, 1e9, dtype=np.float32)
    for s in streets: lane = np.minimum(lane, near(s, X, Z))
    path = sstep(2.4, 1.0, lane) * sstep(WATER + 0.05, WATER + 0.35, h)
    path = np.maximum(path, sstep(SQUARE[2] + 2, SQUARE[2] - 2, np.hypot(X - SQUARE[0], Z - SQUARE[1])))
    g = np.array([0.20, 0.42, 0.10]) + 0.0 * h[..., None]
    g = g * (0.8 + 0.4 * fbm(X * 0.01, Z * 0.01, 3, 131))[..., None]
    def blend(c, k): return g * (1 - k[..., None]) + np.array(c) * k[..., None]
    g = blend((0.42, 0.44, 0.16), flowers * 0.5); g = blend((0.10, 0.22, 0.08), wood); g = blend((0.52, 0.44, 0.22), till)
    g = blend((0.44, 0.42, 0.40), rock); g = blend((0.92, 0.94, 0.98), sstep(100, 116, h) * (1 - 0.5 * sstep(0.9, 1.4, slope)))
    g = blend((0.62, 0.46, 0.28), path); g = blend((0.72, 0.66, 0.46), sstep(-1.6, -0.2, w)); g = blend((0.16, 0.30, 0.36), sstep(-0.2, 1.5, w))
    rgba = np.concatenate([g.reshape(-1, 3), np.ones((N * N, 1))], axis=1).astype(np.float32)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', rgba.ravel())
    me.materials.append(mat('MAT_Vale_Land', (0.2, 0.4, 0.1), 0.95, 'Col'))
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
    land = bpy.data.objects.new('SM_Vale_Land', me); col('COL_Land').objects.link(land)
    # ---- the water: one level
    wm = bpy.data.meshes.new('SM_Vale_Water'); s2 = SIZE / 2
    wm.from_pydata([(-s2, -s2, WATER), (s2, -s2, WATER), (s2, s2, WATER), (-s2, s2, WATER)], [], [(0, 1, 2, 3)])
    wm.materials.append(mat('MAT_Vale_Water', (0.10, 0.38, 0.50), 0.08))
    col('COL_Land').objects.link(bpy.data.objects.new('SM_Vale_Water', wm))
    # ---- buildings: each kind once, and a thing for each that stands
    PL, RF, ST, TI, WD = mat('MAT_Plaster', (0.86, 0.80, 0.66)), mat('MAT_RoofTile', (0.62, 0.26, 0.16)), mat('MAT_Stone', (0.55, 0.53, 0.5)), mat('MAT_Timber', (0.30, 0.2, 0.12)), mat('MAT_Boards', (0.45, 0.33, 0.2))
    M = [PL, RF, ST, TI, WD]
    kinds = {
        # (the cottage: its low wall of stone, the framed walls, the roof, the chimney at its east gable, the door on y-; the shed west of it, the garden)
        'cottage': boxes('SM_Cottage', [(-3.75, -2.55, 0, 3.75, 2.55, 0.6, 2), (-3.7, -2.5, 0.6, 3.7, 2.5, 3.2, 0), (-4.1, -2.9, 3.2, 4.1, 2.9, 5.6, 1, 'roof'), (3.7, -0.4, 0, 4.4, 0.4, 7.5, 2),
                                         (-0.35, -2.6, 0.6, 0.45, -2.45, 2.4, 4), (-7.9, -1.7, 0, -5.2, 1.7, 2.2, 4), (-8.2, -2.0, 2.2, -4.9, 2.0, 3.3, 1, 'roof'),
                                         (-3.6, 2.5, 3.0, -3.4, 2.7, 3.2, 3), (2.4, -5.2, 0, 7.3, -5.1, 1.0, 3), (2.4, -8.1, 0, 7.3, -8.0, 1.0, 3), (2.4, -8.1, 0, 2.5, -5.1, 1.0, 3), (7.2, -8.1, 0, 7.3, -5.1, 1.0, 3)], M),
        'keep': boxes('SM_Keep', [(-3.2, -3.2, 0, 3.2, 3.2, 12, 2), (-3.6, -3.6, 12, 3.6, 3.6, 12.6, 2)] + [(sx * 3.6 - 0.5, sy * 3.6 - 0.5, 12.6, sx * 3.6 + 0.5, sy * 3.6 + 0.5, 13.6, 2) for sx in (-1, 0, 1) for sy in (-1, 0, 1) if sx or sy]
                      + [(-5.6, -7.2, 0, 5.6, -6.6, 2.4, 2), (-5.6, -7.2, 0, -5.0, -3.2, 2.4, 2), (5.0, -7.2, 0, 5.6, -3.2, 2.4, 2)], M),
        'mill': boxes('SM_Mill', [(0, 0, 0, 2.9, 2.1, 9.5, 0, 'cone'), (0, 0, 9.5, 2.6, 0.2, 12.2, 1, 'cone'), (-0.15, -2.6, 2.6, 0.15, -2.4, 16.6, 3), (-7.0, -2.6, 9.45, 7.0, -2.4, 9.75, 3),
                                   (-0.9, -2.5, 3.0, 0.9, -2.45, 16.2, 4), (-6.6, -2.5, 8.7, 6.6, -2.45, 10.5, 4)], M),
        'abbey': boxes('SM_Abbey', [(-9.6, -4.6, 0, 9.6, -3.8, 7.5, 2), (-9.6, 3.8, 0, 9.6, 4.6, 7.5, 2), (9.0, -4.6, 0, 9.8, 4.6, 11, 2), (-9.8, -4.6, 0, -9.0, 4.6, 9, 2)]
                       + [(x - 0.45, sy * 2.2 - 0.45, 0, x + 0.45, sy * 2.2 + 0.45, 5.2, 2) for x in (-6, -3, 0, 3, 6) for sy in (-1, 1)] + [(-7, sy * 2.2 - 0.5, 5.2, 7, sy * 2.2 + 0.5, 5.9, 2) for sy in (-1, 1)], M),
    }
    cb = col('COL_Buildings')
    for b in built:
        o = bpy.data.objects.new('BLD_' + b['name'], kinds[b['kind']])
        o['kind'] = b['kind']
        i, j = int(round((b['x'] + SIZE / 2) / CELL)), int(round((b['z'] + SIZE / 2) / CELL))
        o.location = (b['x'], -b['z'], float(h[j, i]) + 0.15); o.rotation_euler = (0, 0, b['rot'] * math.pi / 2)
        cb.objects.link(o)
    # ---- trees and boulders: one of each kind and size, set at every point of a mesh of points (cheap to look at)
    LEAF, PINE, BARK, ROCK = mat('MAT_Leaf', (0.24, 0.52, 0.16)), mat('MAT_Pine', (0.08, 0.26, 0.14)), mat('MAT_Bark', (0.36, 0.22, 0.14)), mat('MAT_Rock', (0.5, 0.49, 0.47))
    def crown():
        return boxes('SM_Tree_Round', [(0, 0, 0, 0.035, 0.025, 0.46, 2, 'cone'), (0, 0, 0.36, 0.2, 0.5, 0.62, 0, 'cone'), (0, 0, 0.62, 0.5, 0.36, 0.86, 0, 'cone'), (0, 0, 0.86, 0.36, 0.05, 1.0, 0, 'cone'),
                                        (0.22, 0.1, 0.42, 0.14, 0.3, 0.6, 0, 'cone'), (0.22, 0.1, 0.6, 0.3, 0.04, 0.78, 0, 'cone')], [LEAF, PINE, BARK])
    def fir():
        return boxes('SM_Tree_Pine', [(0, 0, 0, 0.03, 0.02, 0.5, 2, 'cone'), (0, 0, 0.16, 0.26, 0.14, 0.48, 1, 'cone'), (0, 0, 0.42, 0.2, 0.08, 0.74, 1, 'cone'), (0, 0, 0.7, 0.13, 0.0, 1.0, 1, 'cone')], [LEAF, PINE, BARK])
    ct = col('COL_Trees')
    tr = np.array(trees, dtype=np.float32) if trees else np.zeros((0, 4), dtype=np.float32)
    for kind, mk in ((0, crown), (1, fir)):
        for lo, hi in ((0, 9), (9, 13), (13, 99)):
            sel = tr[(tr[:, 3] == kind) & (tr[:, 2] >= lo) & (tr[:, 2] < hi)]
            if not len(sel): continue
            pm = bpy.data.meshes.new(f'PTS_Trees_{kind}_{lo}')
            ii = np.clip(((sel[:, 0] + SIZE / 2) / CELL).astype(int), 0, N - 1); jj = np.clip(((sel[:, 1] + SIZE / 2) / CELL).astype(int), 0, N - 1)
            pts = np.stack([sel[:, 0], -sel[:, 1], h[jj, ii] - 0.2], axis=1)
            pm.vertices.add(len(pts)); pm.vertices.foreach_set('co', pts.astype(np.float32).ravel()); pm.update()
            po = bpy.data.objects.new(pm.name, pm); ct.objects.link(po); po.instance_type = 'VERTS'
            t = bpy.data.objects.new(f'SM_Tree_{kind}_{lo}', mk()); s = float(sel[:, 2].mean()); t.scale = (s, s, s)
            ct.objects.link(t); t.parent = po
    rk = np.array(rocks, dtype=np.float32) if rocks else np.zeros((0, 3), dtype=np.float32)
    for lo, hi in ((0, 1.2), (1.2, 2.0), (2.0, 9)):
        sel = rk[(rk[:, 2] >= lo) & (rk[:, 2] < hi)]
        if not len(sel): continue
        pm = bpy.data.meshes.new(f'PTS_Rocks_{lo}')
        ii = np.clip(((sel[:, 0] + SIZE / 2) / CELL).astype(int), 0, N - 1); jj = np.clip(((sel[:, 1] + SIZE / 2) / CELL).astype(int), 0, N - 1)
        pts = np.stack([sel[:, 0], -sel[:, 1], h[jj, ii] - 0.25], axis=1)
        pm.vertices.add(len(pts)); pm.vertices.foreach_set('co', pts.astype(np.float32).ravel()); pm.update()
        po = bpy.data.objects.new(pm.name, pm); col('COL_Rocks').objects.link(po); po.instance_type = 'VERTS'
        s = float(sel[:, 2].mean())
        r = bpy.data.objects.new(f'SM_Rock_{lo}', boxes('SM_Rock', [(0, 0, 0, 1.0, 0.8, 0.5, 0, 'cone'), (0, 0, 0.5, 0.8, 0.3, 0.95, 0, 'cone')], [ROCK])); r.scale = (s, s * 0.8, s * 0.7)
        col('COL_Rocks').objects.link(r); r.parent = po
    # ---- the ring of stones, and the well in the square
    cs = col('COL_Stones')
    for k in range(9):
        a = k / 9 * 2 * math.pi; x, z = CIRCLE[0] + 9 * math.cos(a), CIRCLE[1] + 9 * math.sin(a)
        i, j = int(round((x + SIZE / 2) / CELL)), int(round((z + SIZE / 2) / CELL))
        o = bpy.data.objects.new(f'SM_Stone_{k}', boxes('SM_Stone', [(-0.6, -0.35, 0, 0.6, 0.35, 3.4, 0)], [ST])); o.location = (x, -z, float(h[j, i]) - 0.3); o.rotation_euler = (0, 0, -a); cs.objects.link(o)
    i, j = int(round((SQUARE[0] + SIZE / 2) / CELL)), int(round((SQUARE[1] + SIZE / 2) / CELL))
    o = bpy.data.objects.new('SM_Well', boxes('SM_Well', [(0, 0, 0, 1.3, 1.3, 0.9, 0, 'cone'), (-1.2, -0.1, 0.9, -1.0, 0.1, 2.6, 1), (1.0, -0.1, 0.9, 1.2, 0.1, 2.6, 1), (-1.5, -0.9, 2.6, 1.5, 0.9, 3.3, 2, 'roof')], [ST, TI, RF]))
    o.location = (SQUARE[0], -SQUARE[1], float(h[j, i])); cs.objects.link(o)
    # ---- the ways, as curves: streets, the path, the waters
    cw = col('COL_Ways')
    for name, pts in list(STREETS.items()) + [('way', WAY), ('river', STREAM), ('outflow', OUTFLOW), ('gorge', GORGE)]:
        cu = bpy.data.curves.new('CRV_' + name, 'CURVE'); cu.dimensions = '3D'
        sp = cu.splines.new('POLY'); s = spline(pts, 6); sp.points.add(len(s) - 1)
        for q, p in zip(sp.points, s):
            i, j = int(np.clip(round((p[0] + SIZE / 2) / CELL), 0, N - 1)), int(np.clip(round((p[1] + SIZE / 2) / CELL), 0, N - 1))
            q.co = (p[0], -p[1], max(float(h[j, i]), WATER) + 0.4, 1)
        cu.bevel_depth = 0.5 if name in ('river', 'outflow', 'gorge') else 0.25
        cw.objects.link(bpy.data.objects.new('CRV_' + name, cu))
    # ---- light to see it by, and an eye over the village
    sun = bpy.data.lights.new('LGT_Sun', 'SUN'); sun.energy = 4.0; so = bpy.data.objects.new('LGT_Sun', sun); so.rotation_euler = (math.radians(52), 0, math.radians(140)); scene.collection.objects.link(so)
    cam = bpy.data.cameras.new('CAM_Vale'); cam.lens = 28; cam.clip_end = 6000; co2 = bpy.data.objects.new('CAM_Vale', cam); co2.location = (-250, -420, 260); co2.rotation_euler = (math.radians(58), 0, math.radians(-28)); scene.collection.objects.link(co2); scene.camera = co2
    return land

# ----------------------------------------------------------------------------------------------------------- the file
def export(h=None, masks=None, trees=None, rocks=None):
    """public/maps/vale.bin: 'VALE1', the length of what is said of it, that (JSON), then the numbers it names, each at a
    place counted from the end of the JSON (padded to 4)."""
    land = bpy.data.objects['SM_Vale_Land']
    co = np.empty(N * N * 3, dtype=np.float32); land.data.vertices.foreach_get('co', co)
    hh = co.reshape(-1, 3)[:, 2].reshape(N, N)
    lo, hi = float(hh.min()), float(hh.max())
    q = np.round((hh - lo) / (hi - lo) * 65535).astype('<u2')
    built = []
    for o in bpy.data.collections['COL_Buildings'].objects:
        rot = int(round(o.rotation_euler.z / (math.pi / 2))) % 4
        built.append({'kind': o.get('kind', 'cottage'), 'name': o.name[4:], 'x': round(o.location.x, 2), 'z': round(-o.location.y, 2), 'rot': rot})
    g = globals()
    masks = masks or g.get('_VALE_MASKS'); trees = trees if trees is not None else g.get('_VALE_TREES', []); rocks = rocks if rocks is not None else g.get('_VALE_ROCKS', [])
    blobs, said = [], {'size': SIZE, 'n': N, 'water': WATER, 'home': HOME, 'edge': EDGE, 'low': lo, 'high': hi, 'circle': CIRCLE, 'square': SQUARE, 'pond': POND,
                       'streets': {k: [[round(float(a), 2), round(float(b), 2)] for a, b in spline(v, 6)] for k, v in STREETS.items()},
                       'way': [[round(float(a), 2), round(float(b), 2)] for a, b in spline(WAY, 8)],
                       'waters': {k: [[round(float(a), 2), round(float(b), 2)] for a, b in spline(v, 6)] for k, v in (('river', STREAM), ('outflow', OUTFLOW), ('gorge', GORGE))},
                       'lake': LAKE, 'isle': ISLE, 'mere': MERE, 'hills': HILLS, 'table': TABLE, 'massif': MASSIF, 'built': built}
    off = 0
    def add(name, arr, **more):
        nonlocal off
        b = arr.tobytes(); pad = (-len(b)) % 4
        said[name] = {'at': off, 'bytes': len(b), **more}; blobs.append(b + b'\0' * pad); off += len(b) + pad
    add('heights', q, type='u16')
    if masks:
        rock, wood, pine, flowers, till, slope = masks
        step = (N - 1) // MASK
        pick = lambda a: np.clip(np.round(a[:-1:step, :-1:step] * 255), 0, 255).astype(np.uint8)
        add('masks', np.stack([pick(rock), pick(wood), pick(flowers), pick(till)], axis=-1), type='u8', n=MASK, channels=['rock', 'wood', 'flowers', 'till'])
    add('trees', np.array(trees, dtype='<f4').reshape(-1, 4), type='f32', each=['x', 'z', 'height', 'kind'], count=len(trees))
    add('rocks', np.array(rocks, dtype='<f4').reshape(-1, 3), type='f32', each=['x', 'z', 'size'], count=len(rocks))
    js = json.dumps(said, separators=(',', ':')).encode('utf-8'); js += b' ' * ((-len(js)) % 4)
    path = os.path.join(ROOT, 'public', 'maps'); os.makedirs(path, exist_ok=True)
    with open(os.path.join(path, 'vale.bin'), 'wb') as f:
        f.write(b'VALE1\0\0\0'); f.write(struct.pack('<I', len(js))); f.write(js)
        for b in blobs: f.write(b)
    print('vale.bin:', os.path.getsize(os.path.join(path, 'vale.bin')), 'bytes;', len(built), 'buildings,', len(trees), 'trees,', len(rocks), 'boulders; heights', round(lo, 1), 'to', round(hi, 1))

if SECTION == 'all':
    bpy.ops.wm.read_homefile(use_empty=True)
    X, Z, h, w = make_heights()
    masks = make_masks(X, Z, h, w)
    built, trees, rocks = layout(X, Z, h, w, masks[5], masks[1], masks[2])
    globals()['_VALE_MASKS'], globals()['_VALE_TREES'], globals()['_VALE_ROCKS'] = masks, trees, rocks
    to_blender(X, Z, h, w, masks, built, trees, rocks)
    os.makedirs(os.path.join(ROOT, 'blender'), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'vale.blend'))
    export(h, masks, trees, rocks)
    print('the Vale:', len(built), 'buildings', {k: sum(1 for b in built if b['kind'] == k) for k in PAD}, '|', len(trees), 'trees |', len(rocks), 'boulders | land', round(float(h.min()), 1), 'to', round(float(h.max()), 1), 'm')
elif SECTION == 'export':
    # (the land as it is now, the buildings where they are now; the rest as it was made)
    X, Z, h, w = make_heights()
    masks = make_masks(X, Z, h, w)
    built, trees, rocks = layout(X, Z, h, w, masks[5], masks[1], masks[2])
    export(None, masks, trees, rocks)
