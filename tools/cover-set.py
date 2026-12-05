# A cover made of a still taken large: brought down to the size wanted (so that every edge in it is smooth), and the
# game's name set on it, top left, in two lines of capitals, the first letter of each taller, pale, with a soft dark
# behind them so that they read over whatever is there.
#   python tools/cover-set.py in.png out.jpg <width> <height> [height of the tall letters, as a part of the width: 0.07]
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

src, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
k = float(sys.argv[5]) if len(sys.argv) > 5 else 0.07
im = Image.open(src).convert('RGB')
# (cut to the shape wanted about its middle, then brought down)
w0, h0 = im.size; r = W / H
if w0 / h0 > r: cw = int(h0 * r); im = im.crop(((w0 - cw) // 2, 0, (w0 - cw) // 2 + cw, h0))
else: ch = int(w0 / r); im = im.crop((0, (h0 - ch) // 2, w0, (h0 - ch) // 2 + ch))
im = im.resize((W, H), Image.LANCZOS)

big = int(W * k); small = int(big * 0.78)
FB = ImageFont.truetype('C:/Windows/Fonts/palab.ttf', big); FS = ImageFont.truetype('C:/Windows/Fonts/palab.ttf', small)
lines, x0, y0, lead, track = ['GRIMOIRE', 'SHOWDOWN'], int(W * 0.038), int(W * 0.026), int(big * 0.98), big * 0.03

def draw(layer, fill, dx=0, dy=0):
    d = ImageDraw.Draw(layer)
    for n, line in enumerate(lines):
        x = x0 + dx; base = y0 + dy + n * lead + big
        for i, ch in enumerate(line):
            f = FB if i == 0 else FS
            d.text((x, base), ch, font=f, fill=fill, anchor='ls'); x += d.textlength(ch, font=f) + track

# (a dark held behind the letters, wide and soft; then a nearer one; then a little of their own light; then the letters)
for blur, alpha, dy in ((big * 0.5, 150, big * 0.04), (big * 0.12, 180, big * 0.05)):
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(sh, (8, 2, 8, alpha), 0, int(dy)); sh = sh.filter(ImageFilter.GaussianBlur(blur))
    im = Image.alpha_composite(im.convert('RGBA'), sh).convert('RGB')
glow = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(glow, (255, 120, 120, 80)); glow = glow.filter(ImageFilter.GaussianBlur(big * 0.09))
im = Image.alpha_composite(im.convert('RGBA'), glow)
top = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(top, (246, 236, 228, 255))
im = Image.alpha_composite(im, top).convert('RGB')
if out.endswith('.webp'): im.save(out, quality=92, method=6)
else: im.save(out, quality=95, subsampling=0)
print(out, im.size)
