# A still made ready to be posted: the game's name set top left (as tools/cover-title.py sets it), and at its foot a
# name in spaced capitals between two thin lines, a smaller line under it, over a soft dark so they read.
#   python tools/post-title.py in.png out.jpg "ANSEL" "THE PENITENT" "New boss · coming soon" [width of what is written out, px] [where across the picture the name is set, 0 to 1]
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out, name, sub, line = sys.argv[1:6]
im = Image.open(src).convert('RGB'); W, H = im.size
tall = H > W
PALA, PALAI = 'C:/Windows/Fonts/pala.ttf', 'C:/Windows/Fonts/palai.ttf'


def spaced(layer, text, font, x, y, track, fill):
    d = ImageDraw.Draw(layer)
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + track


def width(text, font, track):
    d = ImageDraw.Draw(Image.new('RGB', (4, 4)))
    return sum(d.textlength(ch, font=font) + track for ch in text) - track


def put(im, draw, size, glow=(255, 150, 150, 90)):
    """What `draw(layer, fill)` writes, laid on the picture: a wide soft dark behind it, a nearer one, a little of its own light, then itself."""
    for blur, alpha, dy in ((size * 0.5, 150, size * 0.04), (size * 0.12, 180, size * 0.05)):
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(sh, (10, 2, 6, alpha), int(dy)); sh = sh.filter(ImageFilter.GaussianBlur(blur))
        im = Image.alpha_composite(im.convert('RGBA'), sh).convert('RGB')
    g = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(g, glow, 0); g = g.filter(ImageFilter.GaussianBlur(size * 0.09))
    im = Image.alpha_composite(im.convert('RGBA'), g)
    top = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(top, (246, 232, 222, 255), 0)
    return Image.alpha_composite(im, top).convert('RGB')


# (the foot of the picture goes dark, so that what is written there reads)
shade = Image.new('L', (1, H), 0)
for y in range(H):
    t = max(0.0, (y / H - (0.62 if tall else 0.56)) / (0.38 if tall else 0.44)); shade.putpixel((0, y), int(215 * t ** 1.5))
im = Image.composite(Image.new('RGB', im.size, (10, 2, 6)), im, shade.resize(im.size))

# ---- the game's name, top left ----
s0 = int(W * (0.07 if tall else 0.046)); f0 = ImageFont.truetype(PALA, s0); x0, y0 = int(W * 0.045), int(W * (0.04 if tall else 0.026))
im = put(im, lambda L, fill, dy: spaced(L, 'SMALL MAGIC', f0, x0, y0 + dy, s0 * 0.085, fill), s0, (255, 170, 120, 90))

# ---- at its foot: the name, large; what he is, under it between two lines; and the line ----
cx = W * float(sys.argv[7]) if len(sys.argv) > 7 else W / 2
s1 = int(W * (0.15 if tall else 0.07)); f1 = ImageFont.truetype(PALA, s1); t1 = s1 * 0.3
s2 = int(W * (0.046 if tall else 0.022)); f2 = ImageFont.truetype(PALA, s2); t2 = s2 * 0.62
s3 = int(W * (0.036 if tall else 0.017)); f3 = ImageFont.truetype(PALAI, s3); t3 = s3 * 0.14
w1, w2, w3 = width(name, f1, t1), width(sub, f2, t2), width(line, f3, t3)
foot = H - int(W * (0.075 if tall else 0.05)); y3 = foot - int(s3 * 1.25); y2 = y3 - int(s2 * 2.0); y1 = y2 - int(s1 * 1.22)
im = put(im, lambda L, fill, dy: spaced(L, name, f1, cx - w1 / 2, y1 + dy, t1, fill), s1)
im = put(im, lambda L, fill, dy: spaced(L, sub, f2, cx - w2 / 2, y2 + dy, t2, fill), s2)
im = put(im, lambda L, fill, dy: spaced(L, line, f3, cx - w3 / 2, y3 + dy, t3, fill), s3)
# (a thin line to either side of what he is: rose, fading outward)
rule = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(rule); yr = y2 + int(s2 * 0.62); gap = int(s2 * 1.1); L0 = int(W * (0.2 if tall else 0.07))
for sg in (1, -1):
    xa = cx + sg * (w2 / 2 + gap)
    for k in range(L0):
        a = int(230 * (1 - k / L0) ** 1.6); d.line([(xa + sg * k, yr), (xa + sg * k, yr + max(1, W // 900))], fill=(214, 46, 70, a))
im = Image.alpha_composite(im.convert('RGBA'), rule).convert('RGB')

if len(sys.argv) > 6 and int(sys.argv[6]) > 0:
    w = int(sys.argv[6]); im = im.resize((w, round(H * w / W)), Image.LANCZOS)
im.save(out, quality=93); print(out, im.size)
