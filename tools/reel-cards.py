# The made pictures of the reel that says the game's new name (stills for tools/clip.py, 60 to the second):
#   shots/gs-title   the old name, struck through, and the new one come in its place, over the cover put out of focus
#   shots/gs-menu    the way in, the picture behind it going from one of the four to the next (gs-menu-tall: as it is
#                    in a square window, for the tall one, from shots/launch-sq-*.jpg)
#   shots/gs-end     the new name, held
# What matters of each is kept within the middle square of the picture, which is all the tall one shows.
#   python tools/reel-cards.py            (wants shots/logo-old.webp, shots/cover-lize-wide-b.png and shots/launch-*.jpg)
import os, shutil
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 60
PALE, GOLD = (246, 232, 222), (255, 214, 140)
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, x)))

def fresh(name):
    d = os.path.join(R, 'shots', name); shutil.rmtree(d, ignore_errors=True); os.makedirs(d); return d

cover = Image.open(os.path.join(R, 'shots/cover-lize-wide-b.png')).convert('RGB')
def ground(zoom, blur, dark):
    """The cover behind: drawn in a little, out of focus, and darkened."""
    w, h = int(W * zoom), int(H * zoom)
    im = cover.resize((w, h), Image.LANCZOS).crop(((w - W) // 2, (h - H) // 2, (w - W) // 2 + W, (h - H) // 2 + H))
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return ImageEnhance.Brightness(im).enhance(dark)

def lettering(file, width):
    lg = Image.open(os.path.join(R, file)).convert('RGBA')
    return lg.resize((width, int(width * lg.height / lg.width)), Image.LANCZOS)

def put(base, lg, cx, cy, alpha=1.0, scale=1.0, colour=PALE, glow=0.0):
    """Lettering set on a picture, its middle at (cx, cy): a soft dark behind it, a little of its own light, then itself."""
    if alpha <= 0.003: return base
    if abs(scale - 1) > 1e-3: lg = lg.resize((max(2, int(lg.width * scale)), max(2, int(lg.height * scale))), Image.LANCZOS)
    a = lg.split()[3].point(lambda v: int(v * alpha))
    x, y = int(cx - lg.width / 2), int(cy - lg.height / 2)
    out = base.convert('RGBA')
    sh = Image.new('RGBA', base.size, (0, 0, 0, 0)); sh.paste(Image.new('RGBA', lg.size, (8, 2, 6, 210)), (x, y + 5), a)
    out = Image.alpha_composite(out, sh.filter(ImageFilter.GaussianBlur(14)))
    if glow > 0:
        g = Image.new('RGBA', base.size, (0, 0, 0, 0)); g.paste(Image.new('RGBA', lg.size, (255, 190, 120, int(200 * glow))), (x, y), a)
        out = Image.alpha_composite(out, g.filter(ImageFilter.GaussianBlur(22)))
    top = Image.new('RGBA', base.size, (0, 0, 0, 0)); top.paste(Image.new('RGBA', lg.size, colour + (255,)), (x, y), a)
    return Image.alpha_composite(out, top).convert('RGB')

old, new = lettering('shots/logo-old.webp', 860), lettering('public/ui/logo.webp', 940)

# ---- the name changed
d = fresh('gs-title'); T = 4.4
for n in range(int(T * FPS)):
    t = n / FPS
    im = ground(1.0 + 0.012 * t, 9, 0.42)
    # (the old name: there; struck through; gone up and out as the new one comes)
    oa = sm(t / 0.35) * (1 - 0.55 * sm((t - 1.25) / 0.3)) * (1 - sm((t - 1.95) / 0.35))
    oy = 500 - 110 * sm((t - 1.95) / 0.5)
    im = put(im, old, 960, oy, oa)
    k = sm((t - 1.05) / 0.32)
    if k > 0 and oa > 0.01:
        dr = ImageDraw.Draw(im, 'RGBA'); x0 = 960 - 470; x1 = x0 + 940 * k
        dr.line([(x0, oy + 4), (x1, oy - 4)], fill=GOLD + (int(255 * min(1, oa * 2.2)),), width=9)
    na = sm((t - 2.1) / 0.4)
    im = put(im, new, 960, 520, na, 1.07 - 0.07 * sm((t - 2.1) / 0.7), glow=max(0.0, 1 - (t - 2.1) / 1.1) if t >= 2.1 else 0)
    # (a breath of light as it comes)
    fl = max(0.0, 1 - abs(t - 2.2) / 0.16) * 0.5
    if fl > 0: im = Image.blend(im, Image.new('RGB', im.size, (255, 236, 210)), fl)
    im.save(os.path.join(d, f'f_{n:05d}.jpg'), quality=92)
print('gs-title', int(T * FPS))

# ---- the way in, from one of the four to the next
d = fresh('gs-menu'); stills = [Image.open(os.path.join(R, f'shots/launch-{k}.jpg')).convert('RGB').resize((W, H)) for k in ('mahoraga', 'king', 'briar', 'lize')]
each, xf = 1.05, 0.3; T = each * 4 + 0.4
for n in range(int(T * FPS)):
    t = n / FPS; i = min(3, int(t / each)); u = t - i * each
    im = stills[i]
    if i > 0 and u < xf: im = Image.blend(stills[i - 1], im, sm(u / xf))
    im.save(os.path.join(d, f'f_{n:05d}.jpg'), quality=92)
print('gs-menu', int(T * FPS))

# ---- the same for the tall one: the way in as it is in a square window, set in the middle of the picture
if os.path.exists(os.path.join(R, 'shots/launch-sq-mahoraga.jpg')):
    d = fresh('gs-menu-tall'); sq = []
    for k in ('mahoraga', 'king', 'briar', 'lize'):
        fr = Image.new('RGB', (W, H), (0, 0, 0)); fr.paste(Image.open(os.path.join(R, f'shots/launch-sq-{k}.jpg')).convert('RGB').resize((H, H)), ((W - H) // 2, 0)); sq.append(fr)
    for n in range(int(T * FPS)):
        t = n / FPS; i = min(3, int(t / each)); u = t - i * each
        im = sq[i]
        if i > 0 and u < xf: im = Image.blend(sq[i - 1], im, sm(u / xf))
        im.save(os.path.join(d, f'f_{n:05d}.jpg'), quality=92)
    print('gs-menu-tall', int(T * FPS))

# ---- the new name, held
d = fresh('gs-end'); T = 5.0
for n in range(int(T * FPS)):
    t = n / FPS
    im = ground(1.03 + 0.008 * t, 5, 0.5)
    im = put(im, new, 960, 500, sm(t / 0.3), 1.05 - 0.05 * sm(t / 0.6), glow=max(0.0, 1 - t / 1.2))
    fl = max(0.0, 1 - abs(t - 0.12) / 0.14) * 0.45
    if fl > 0: im = Image.blend(im, Image.new('RGB', im.size, (255, 236, 210)), fl)
    im.save(os.path.join(d, f'f_{n:05d}.jpg'), quality=92)
print('gs-end', int(T * FPS))
