# The game's name as lettering, for the title (public/ui/logo.webp: only its shape is used, as a mask; index.html gives
# it its colour): two lines of capitals set to one width, their edges a little uneven, as if cut with a pen.
#   python tools/logo.py [out.webp] [line one] [line two]
import sys, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

out = sys.argv[1] if len(sys.argv) > 1 else 'public/ui/logo.webp'
lines = [sys.argv[2] if len(sys.argv) > 2 else 'GRIMOIRE', sys.argv[3] if len(sys.argv) > 3 else 'SHOWDOWN']
S = 3                                   # drawn so many times larger, and brought down
W = 1500 * S
font_file = 'C:/Windows/Fonts/palab.ttf'

def line(text, width, track=0.045):
    """One line of capitals, its first letter a little taller, set to `width` exactly."""
    size = 400
    f = ImageFont.truetype(font_file, size)
    tmp = ImageDraw.Draw(Image.new('L', (8, 8)))
    def measure(sz):
        big, small = ImageFont.truetype(font_file, int(sz * 1.16)), ImageFont.truetype(font_file, int(sz))
        x = 0
        for i, ch in enumerate(text):
            fnt = big if i == 0 else small
            x += tmp.textlength(ch, font=fnt) + sz * track
        return x - sz * track
    lo, hi = 50, 1600
    for _ in range(40):
        mid = (lo + hi) / 2
        if measure(mid) > width: hi = mid
        else: lo = mid
    sz = lo
    big, small = ImageFont.truetype(font_file, int(sz * 1.16)), ImageFont.truetype(font_file, int(sz))
    im = Image.new('L', (width + int(sz), int(sz * 2.4)), 0)
    d = ImageDraw.Draw(im)
    x = sz * 0.4
    base = int(sz * 1.8)                  # the line the letters stand on
    for i, ch in enumerate(text):
        fnt = big if i == 0 else small
        top = fnt.getbbox('H')            # (left, top, right, bottom) of a capital
        d.text((x, base - top[3]), ch, font=fnt, fill=255)
        x += d.textlength(ch, font=fnt) + sz * track
    return im.crop(im.getbbox()), sz

a, sa = line(lines[0], W)
b, sb = line(lines[1], W)
gap = int(min(sa, sb) * 0.13)
H = a.height + gap + b.height
M = 10 * S                              # room round it, for its edge's unevenness
W2 = max(a.width, b.width) + 2 * M; H += 2 * M
im = Image.new('L', (W2, H), 0)
im.paste(a, ((W2 - a.width) // 2, M)); im.paste(b, ((W2 - b.width) // 2, M + a.height + gap))
W = W2
# (the pen's unevenness: the edge is moved in and out a little, slowly along it, and the corners are softened)
random.seed(7)
noise = Image.effect_noise((W // 24, H // 24 + 1), 64).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
soft = im.filter(ImageFilter.GaussianBlur(4.2))
mix = ImageChops.add(soft, noise.point(lambda v: int((v - 128) * 0.42 + 128)), scale=1, offset=-128)
cut = mix.point(lambda v: 255 if v > 122 else 0).filter(ImageFilter.GaussianBlur(1.1))
small = cut.resize((W // S, H // S), Image.LANCZOS)
rgba = Image.new('RGBA', small.size, (255, 255, 255, 0)); rgba.putalpha(small)
rgba.save(out, 'WEBP', quality=92, method=6)
print(out, rgba.size)
