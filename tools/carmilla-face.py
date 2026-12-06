# Carmilla's face, painted: read by tools/carmilla-model.py (which calls face_image), and able to be run alone in
# Blender to paint it again over the image 'CM face' without building her again.
# Her eyes are level and drawn up a little at their outer corners, long and narrow, awake: none of Lize's tiredness
# (her lids fell outward, and there were hollows under them). Thin arched brows, darker than her hair; no flush;
# a mouth the colour of wine, its corners a shade up.
# FACE_ROUND (given by tools/carmilla-model.py, or 0): 0, the painting as it was until 2026-12-06, on Lize's flat head;
# 1, drawn again on her own head, where its form now gives the shade: the eye a long "<" whose upper lid rises from
# the inner corner to its point three quarters of the way out and falls from it to the outer corner, its lashes and
# its wing broad enough to be read at 3 m, its white greyer than her skin so that the almond holds; her brows on the
# bone over them, a little fuller; the shade down the side of her nose gone (the nose is there now), her lips on the
# lips that are modelled, their line darker. Her eyes stay where they were on the painting: `eye:` does not move.
import bpy
import numpy as np

FX, FZ0, FS, NPX = 0.085, 1.44, 0.17, 4096      # (the square of her face that is painted: as Lize's is)
FACE_ROUND = globals().get('FACE_ROUND', 1)


def sm(e0, e1, v):
    t = np.clip((v - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def face_image(name='CM face'):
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
    EYX, EYZ, S, TILT = 0.0338, 1.5455, 1.2, 0.085
    exb, ezb = (np.abs(X) - EYX) / S, (Z - EYZ) / S
    # (the eye is drawn level, in a frame turned so that its outer corner stands higher than its inner)
    ex, ez = exb, ezb - TILT * exb
    E0, E1 = -0.0175, 0.0195
    W = E1 - E0
    tt = np.clip((ex - E0) / W, 0, 1)
    upf = lambda t: 0.0062 * np.sin(np.pi * np.clip(t, 0, 1) ** 0.82) ** 0.78
    if FACE_ROUND:
        # (the "<": rising nearly straight from the inner corner to its point at 0.7, then down to the outer corner)
        # (each side kept at or above nought before its power: past the outer corner the cosine came out a hair below
        # nought, its power was no number, and everything painted beyond 57 mm was lost (taste-critic, round 2))
        upf = lambda t: 0.0064 * np.where(np.clip(t, 0, 1) < 0.7, np.maximum(np.sin(0.5 * np.pi * np.clip(t, 0, 1) / 0.7), 0) ** 0.6, np.maximum(np.cos(0.5 * np.pi * (np.clip(t, 0, 1) - 0.7) / 0.3), 0) ** 0.75)
    up = upf(tt)
    lo = -0.0041 * np.sin(np.pi * tt ** 1.22) ** 0.9
    # --- a shade of wine over the lid, soft, to the fold; nothing under the eye ---
    span0 = sm(E0 - 0.002, E0 + 0.004, ex) * sm(E1 + 0.005, E1 - 0.002, ex)
    over((0.5, 0.2, 0.3) if not FACE_ROUND else (0.42, 0.13, 0.22), (0.34 if not FACE_ROUND else 0.55) * sm(-0.0006, 0.0006, ez - up) * sm(0.0062, 0.0012, ez - up) * span0)
    # --- the eye: a long almond, pointed at both corners ---
    span = sm(E0 - 0.0003, E0 + 0.001, ex) * sm(E1 + 0.0003, E1 - 0.001, ex)
    inside = sm(-0.0003, 0.0003, up - ez) * sm(-0.0003, 0.0003, ez - lo) * span
    over((0.95, 0.93, 0.93) if not FACE_ROUND else (0.78, 0.72, 0.76), inside)
    over((0.7, 0.6, 0.66) if not FACE_ROUND else (0.56, 0.44, 0.5), inside * (sm(-0.0028, 0.0, ez - up + 0.0028) if not FACE_ROUND else sm(-0.0019, 0.0, ez - up + 0.0019)) * 0.9)
    # --- the iris: round, its top just under the lid, its foot on the lower lid; deep red above, bright below ---
    R = 0.0056 if not FACE_ROUND else 0.0048
    ix, iz = (ex - 0.0006) / R, (ez - 0.0011) / R
    ir = np.hypot(ix, iz)
    iris = (1 - sm(0.93, 1.0, ir)) * inside
    g = sm(0.45, -0.85, iz)[..., None]
    over(np.array([0.3, 0.02, 0.05] if not FACE_ROUND else [0.45, 0.03, 0.06]) * (1 - g) + np.array([0.96, 0.2, 0.2] if not FACE_ROUND else [1.0, 0.22, 0.16]) * g, iris)
    over((0.14, 0.0, 0.02), iris * np.clip(sm(0.72, 0.98, ir) * 0.9 + sm(-0.003, 0.0, ez - up + 0.003) * 0.7, 0, 1))
    rays = 0.5 + 0.5 * np.sin(np.arctan2(iz, ix) * 24)
    over((0.6, 0.06, 0.08), iris * sm(0.35, 0.6, ir) * (1 - sm(0.75, 0.9, ir)) * rays * 0.3)
    over((0.05, 0.0, 0.01), (1 - sm(0.27, 0.36, np.hypot(ix * 1.25, iz))) * inside)
    over((1.0, 0.55, 0.5), iris * (1 - sm(0.1, 0.36, np.hypot(ix * 0.7, iz + 0.56))) * 0.55)
    over((1, 1, 1), (1 - sm(0.13, 0.22, np.hypot(ix + 0.3, iz - 0.3))) * inside)
    # --- the upper lash line: dark, thickening outward, and a wing carried up past the corner ---
    w_up = 0.0009 + 0.0011 * sm(0.15, 1.0, tt) if not FACE_ROUND else 0.00025 + 0.0023 * sm(0.0, 0.6, tt) * (1 - 0.6 * sm(0.8, 1.0, tt))   # (thin at the inner corner, and at the outer, where the wing goes on to its point)
    lid = line(ez - up - w_up * 0.3, w_up) * sm(E0 - 0.001, E0 + 0.0004, ex) * (ex < E1 + 0.0004)
    def seg(ax, az, dx, dz, w0, w1):
        h = np.clip(((ex - ax) * dx + (ez - az) * dz) / (dx * dx + dz * dz), 0, 1)
        return line(np.hypot(ex - ax - h * dx, ez - az - h * dz), w0 + (w1 - w0) * h)
    wing = seg(E1 - 0.0012, 0.0006, 0.0052, 0.0015, 0.0017, 0.0003) if not FACE_ROUND else seg(E1 - 0.0010, 0.0006, 0.0092, 0.0027, 0.0015, 0.0003)   # (from the corner, thin, out and up to its point)
    over((0.07, 0.03, 0.05) if not FACE_ROUND else (0.04, 0.012, 0.025), np.maximum(lid, wing))
    # (the inner corner, a point of rose; the lower lid: a fine line under its outer half only; the fold over the lid)
    over((0.9, 0.6, 0.6), 0.6 * (1 - sm(0.0004, 0.0011, np.hypot(ex - (E0 + 0.0011), ez))))
    over((0.3, 0.14, 0.18) if not FACE_ROUND else (0.2, 0.07, 0.1), ((0.75 * sm(0.4, 0.95, tt)) if not FACE_ROUND else 0.9 * sm(0.4, 0.9, tt) * (1 - 0.75 * sm(0.9, 1.0, tt))) * line(ez - lo + 0.0002, 0.0007 if not FACE_ROUND else 0.001) * (ex < E1))
    over((0.5, 0.3, 0.34), 0.45 * line(ez - up - 0.0034 + 0.0008 * tt, 0.0007) * sm(0.1, 0.25, tt) * sm(1.0, 0.8, tt))
    # --- the brows: thin, arched, rising outward to their height and turned down at the tail; a tawny brown ---
    ex, ez = exb, ezb
    bt = np.clip((ex + 0.017) / 0.045, 0, 1)
    bz = 0.0168 + 0.0042 * sm(0.0, 0.66, bt) - 0.0034 * sm(0.66, 1.0, bt)
    if FACE_ROUND:
        bz = 0.0186 + 0.004 * sm(0.0, 0.62, bt) - 0.0036 * sm(0.66, 1.0, bt)       # (the inner end higher, an arch, thin)
    over((0.33, 0.24, 0.17) if not FACE_ROUND else (0.21, 0.14, 0.09), (0.85 if not FACE_ROUND else 0.95) * line(ez - bz, (0.0017 if not FACE_ROUND else 0.0019) * (0.6 + 0.4 * sm(0.0, 0.3, bt)) * (1 - 0.62 * bt)) * sm(-0.0178, -0.0135, ex) * sm(0.0285, 0.0245, ex))
    # --- the nose: a shade down one side, the nostrils small; no flush on it, and hardly any on her cheeks ---
    cx, cz = np.abs(X) - 0.045, Z - 1.492
    over((0.9, 0.6, 0.62), 0.1 * (1 - sm(0.0, 0.022, np.hypot(cx, cz * 1.3))))
    NZ = 1.508
    over((0.76, 0.56, 0.6), (0.2 if not FACE_ROUND else 0.06) * sm(0.0015, 0.0045, X) * sm(0.009, 0.0045, X) * sm(NZ - 0.004, NZ + 0.002, Z) * sm(NZ + 0.03, NZ + 0.02, Z))
    for k in (1, -1):
        over((0.5, 0.27, 0.3), (0.6 if not FACE_ROUND else 0.35) * (1 - sm(0.0005, 0.0012, np.hypot(X - 0.003 * k, (Z - NZ + 0.0042) * 1.6))))
    over((0.72, 0.5, 0.52), 0.2 * line(Z - NZ + 0.0062 + 30 * X * X, 0.0012) * (np.abs(X) < 0.0055))
    # --- the mouth: closed, the colour of wine, the upper lip with a clear bow, its corners a shade up ---
    MZ = 1.4855
    ux = np.clip(X / 0.0232, -1, 1)
    lipline = MZ - 0.0003 + 0.0009 * ux * ux
    top = lipline + 0.0056 * (1 - ux * ux) ** 0.62 - 0.0011 * np.exp(-(X / 0.0021) ** 2) + 0.0006 * np.exp(-((np.abs(X) - 0.0044) / 0.0025) ** 2)
    lx = np.clip(X / 0.021, -1, 1)
    bot = lipline - 0.0072 * (1 - lx * lx) ** 0.68
    upper = sm(-0.0004, 0.0004, top - Z) * sm(-0.0002, 0.0002, Z - lipline) * (np.abs(X) < 0.0232)
    lower = sm(-0.0004, 0.0004, lipline - Z) * sm(-0.0004, 0.0004, Z - bot) * (np.abs(X) < 0.021)
    over((0.47, 0.05, 0.11) if not FACE_ROUND else (0.4, 0.03, 0.08), 0.92 * upper)
    over((0.6, 0.08, 0.14) if not FACE_ROUND else (0.55, 0.05, 0.11), 0.92 * lower)
    over((1.0, 0.62, 0.62), 0.32 * (1 - sm(0.0007, 0.0028, np.hypot(X - 0.003, (Z - lipline + 0.0036) * 1.5))) * lower)
    over((0.2, 0.02, 0.05) if not FACE_ROUND else (0.14, 0.01, 0.03), line(Z - lipline, 0.0009 if not FACE_ROUND else 0.001) * sm(0.0245, 0.021, np.abs(X)))
    over((0.72, 0.5, 0.52) if not FACE_ROUND else (0.6, 0.38, 0.42), (0.18 if not FACE_ROUND else 0.38) * line(Z - bot + (0.0015 if not FACE_ROUND else 0.0022), 0.0015 if not FACE_ROUND else 0.0026) * (np.abs(X) < 0.014 if not FACE_ROUND else sm(0.019, 0.01, np.abs(X))))
    if FACE_ROUND:
        # (the corners of her mouth tucked in, a little up: a small dark point at each end of its line)
        over((0.18, 0.03, 0.05), 0.6 * (1 - sm(0.0004, 0.0011, np.hypot(np.abs(X) - 0.0218, (Z - lipline - 0.0002) * 1.4))))
    img.pixels.foreach_set(np.concatenate([c, a[..., None]], -1).astype(np.float32).ravel())
    img.pack()
    return img


if __name__ == '__main__':
    face_image()
    print('CM face painted')
