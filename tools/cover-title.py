# The game's name set on a still, for a cover: top left, in capitals, pale, with a soft dark behind it so it reads over
# whatever is there.   python tools/cover-title.py in.png out.jpg [height of the letters, as a part of the picture's width]
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); W, H = im.size
size = int(W * float(sys.argv[3] if len(sys.argv) > 3 else 0.062))
font = ImageFont.truetype('C:/Windows/Fonts/pala.ttf', size)
text, track, x0, y0 = 'SMALL MAGIC', size * 0.085, int(W * 0.036), int(W * 0.022)
def draw(layer, fill, dx=0, dy=0):
    d = ImageDraw.Draw(layer); x = x0 + dx
    for ch in text:
        d.text((x, y0 + dy), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + track
# (a dark held behind the letters, wide and soft; then a nearer one; then a little of their own light; then the letters)
for blur, alpha, dy in ((size * 0.5, 150, size * 0.04), (size * 0.12, 170, size * 0.05)):
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(sh, (10, 2, 6, alpha), 0, int(dy)); sh = sh.filter(ImageFilter.GaussianBlur(blur))
    im = Image.alpha_composite(im.convert('RGBA'), sh).convert('RGB')
glow = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(glow, (255, 170, 120, 90)); glow = glow.filter(ImageFilter.GaussianBlur(size * 0.09))
im = Image.alpha_composite(im.convert('RGBA'), glow)
top = Image.new('RGBA', im.size, (0, 0, 0, 0)); draw(top, (246, 232, 222, 255))
im = Image.alpha_composite(im, top).convert('RGB')
im.save(out, quality=93); print(out, im.size)
