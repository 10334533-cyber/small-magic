# The editor for clips of the game: a few long shots taken out of films of stills (shots/<film>/f_0000.jpg ..., as the
# film tools make them, 120 stills to the second of the game's time), each run into the next by a short dissolve, slow
# only where it is worth it and eased into and out of (at half speed every still is shown once: nothing is shown twice),
# the song laid so that its last note falls on the last blow, a few words over it. Two pictures: wide, and tall.
#
#   python tools/clip.py look <film> [from] [to] [step]   a sheet of a film's stills, each with when it is: for choosing
#   python tools/clip.py plan <shots.json>                what is shown when, where the beats fall, what is shown twice
#   python tools/clip.py wide|tall|all <shots.json>       the clip itself (montage/), and a sheet of it to look at
#   python tools/clip.py tok <shots.json>                 the tall one laid out for TikTok: its title under the tabs TikTok
#                                                          lays over the top, its words on the foot of the picture, clear of
#                                                          the name, the description and the bar it lays over the bottom
#   python tools/clip.py retok <tall.mp4>                 a tall one already made (its stills gone), laid out again so
#
# shots.json:
#   name    what the files are called: montage/<name>_twitter_16x9.mp4, montage/<name>_insta_9x16.mp4
#   song    { "file", "bpm", "last": when its last note is (s) }; left out: no sound.
#   rate    how many stills each film has to the second of the game's time (120); rates: { film: its own }, where one differs.
#   shots   [{ "film", "in": s into the film, "out": how long it is shown (s), "xf": the dissolve into it (s),
#              "x": where across the picture its doing is, 0 to 1 (0.5: the middle), for the tall ones,
#              "slow": [[from, to, speed], ...] (s into the shot), "rate": its speed all through,
#              "keys": { a name: when in the film } (told where they fall on the beat) }]
#   final   [shot, when in its film]: the moment the song's last note falls on.   tail: how long it goes on after (s),
#           slower and slower: tail_speed [how fast at first, and never slower than] (0.5, 0.25).
#   says    [[from, to, line, line under it], ...] (s; below nought: from the end).
#   tall    { "i": [line, under] }: said otherwise on the tall one.   head: [title, line under it], at the top of the tall one.
import json, os, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT / 'shots', ROOT / 'montage'
FPS, EASE, LIGHT = 60, 0.3, 30 * 1024 * 1024
FB, FR = 'C\\:/Windows/Fonts/palab.ttf', 'C\\:/Windows/Fonts/pala.ttf'
# (for TikTok, of 1920: where the title begins, under its tabs; where the picture begins; where the words are, on its foot)
TOK_HEAD, TOK_PIC, TOK_SAYS = 226, 400, 1262

def sm(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def run(cmd): return subprocess.run([str(c) for c in cmd]).returncode
def esc(p): return str(p).replace('\\', '/').replace(':', '\\:')

stills = {}
def film(name):
    """A film's stills, in order."""
    if name not in stills:
        d = SRC / name
        fs = [f for f in os.listdir(d) if f.startswith('f_') and f.endswith(('.jpg', '.png'))]
        stills[name] = [d / f for f in sorted(fs, key=lambda f: int(f[2:].split('.')[0]))]
        if not stills[name]: sys.exit(f'no stills in {d}')
    return stills[name]

def sheet(src, to, each, w, h, cols):
    """A film made into one picture of small ones, so many to the second: to be looked at before it is sent."""
    n = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(src)], capture_output=True, text=True).stdout or 0)
    rows = max(1, -(-round(n * each) // cols))
    run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'fps={each},scale={w}:{h},tile={cols}x{rows}', '-frames:v', 1, '-q:v', 3, to])
    print(f'look at {to}')

def look(name, t0=0.0, t1=None, step=0.5, rate=120):
    """A film's stills, one every so often, each with when it is written on it (s)."""
    fs = film(name); t1 = min(t1 if t1 is not None else len(fs) / rate, len(fs) / rate)
    ts = []; t = t0
    while t < t1 - 1e-6: ts.append(t); t += step
    work = OUT / '.work' / 'look'; work.mkdir(parents=True, exist_ok=True)
    lst = work / f'{name}.txt'
    lst.write_text(''.join(f"file '{fs[min(len(fs) - 1, round(x * rate))].as_posix()}'\nduration 1\n" for x in ts))
    cols = 8; rows = -(-len(ts) // cols); to = work / f'{name}_{t0:g}-{t1:g}.jpg'
    T = f'(t*{step}+{t0})'
    label = f"drawtext=fontfile='{FB}':text='%{{eif\\:floor({T})\\:d}}.%{{eif\\:mod(floor({T}*100)\\,100)\\:d\\:2}}':fontsize=22:fontcolor=white:borderw=2:bordercolor=black:x=6:y=h-28"
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-r', 1, '-i', lst, '-vf', f'fps=1,scale=384:216,{label},tile={cols}x{rows}', '-frames:v', 1, '-q:v', 3, to])
    print(f'{len(ts)} stills of {name}, {t0:g}..{t1:g} s, one every {step:g} s: look at {to}')

class Clip:
    def __init__(self, path):
        J = json.load(open(path, encoding='utf-8'))
        self.name, self.shots = J.get('name') or Path(path).stem, J['shots']
        self.rate, self.tail, self.says, self.rates = J.get('rate', 120), J.get('tail', 1.5), J.get('says', []), J.get('rates', {})
        self.tall = {int(k): v for k, v in J.get('tall', {}).items()}
        self.ends = J.get('tail_speed', [0.5, 0.25])
        self.head = J.get('head', [self.name.upper(), 'SMALL MAGIC  ·  LINK IN BIO'])
        self.song = J.get('song')
        self.per = 60 / self.song['bpm'] if self.song else 0.5
        self.work = OUT / '.work' / self.name; self.work.mkdir(parents=True, exist_ok=True)
        # (each shot begins so long before the last has ended: its dissolve)
        self.starts, t = [], 0.0
        for k, sh in enumerate(self.shots):
            t -= sh.get('xf', 0) if k else 0
            self.starts.append(t); t += sh['out']
        self.pic = t; self.total = self.pic + self.tail
        # (the song is laid so that its last note falls on the moment named `final`)
        self.final = self.when(*J['final']) if J.get('final') else None
        if J.get('final') and self.final is None: sys.exit('final: that moment is not in that shot (it must be before its last still)')
        self.s0 = (self.song['last'] - self.final if self.final is not None else self.song.get('from', 0)) if self.song else 0
        if self.s0 < 0: sys.exit(f'the clip is longer than the song up to its last note, by {-self.s0:.2f} s')

    def speed(self, sh, o):
        """How fast the film goes, so far into the shot: 1, but for the stretches that are slow (or quick: a speed over 1, through what little happens in), eased into and out of."""
        s = 1.0
        for o0, o1, v in sh.get('slow', []):
            s *= 1 + (v - 1) * sm((o - (o0 - EASE)) / EASE) * (1 - sm((o - o1) / EASE))
        return s * sh.get('rate', 1)
    def times(self, sh):
        """Where in its film each frame of the shot is (s)."""
        t, out = sh['in'], []
        for i in range(round(sh['out'] * FPS)): out.append(t); t += self.speed(sh, i / FPS) / FPS
        return out
    def when(self, k, src):
        """When in the clip a moment of shot k's film is seen (s), or None."""
        fr = self.times(self.shots[k])
        for i in range(len(fr) - 1):
            if fr[i] <= src < fr[i + 1]: return self.starts[k] + i / FPS
        return None

    def plan(self):
        ref = self.final if self.final is not None else 0
        print(f'{self.name}: {len(self.shots)} shots; {self.pic:.2f} s + {self.tail} s = {self.total:.2f} s' + (f'; the last note at {self.final:.2f} s' if self.final is not None else '') + (f'; the song from {self.s0:.2f} s' if self.song else '; no sound'))
        used = {}
        for k, sh in enumerate(self.shots):
            fr = self.times(sh)
            if round(fr[-1] * self.rates.get(sh['film'], self.rate)) >= len(film(sh['film'])): print(f'  (!) shot {k} runs past the end of {sh["film"]}')
            for a, b in used.get(sh['film'], []):
                if fr[0] < b and a < fr[-1]: print(f'  (!) shot {k} shows again what another shot of {sh["film"]} shows ({max(a, fr[0]):.2f}..{min(b, fr[-1]):.2f} s)')
            used.setdefault(sh['film'], []).append((fr[0], fr[-1]))
            keys = ' '.join(f'{n}@{self.when(k, s):.2f}s=beat{(self.when(k, s) - ref) / self.per % 1:.2f}' for n, s in sh.get('keys', {}).items() if self.when(k, s) is not None)
            print(f"{k:2d} {sh['film']:14s} film {fr[0]:6.2f}..{fr[-1]:6.2f}  clip {self.starts[k]:6.2f}..{self.starts[k] + sh['out']:6.2f}  {keys}")

    def lists(self):
        for k, sh in enumerate(self.shots):
            fr, fs = self.times(sh), film(sh['film'])
            if k == len(self.shots) - 1:
                # (after the last note: it goes on, slower and slower, and goes out)
                t, n = fr[-1], round(self.tail * FPS)
                for i in range(n): t += max(self.ends[1], self.ends[0] * (1 - i / n)) * sh.get('rate', 1) / FPS; fr.append(t)
            (self.work / f'shot_{k}.txt').write_text(''.join(f"file '{fs[min(len(fs) - 1, max(0, round(x * self.rates.get(sh['film'], self.rate))))].as_posix()}'\nduration {1 / FPS:.6f}\n" for x in fr))

    def text(self, tag, txt, size, font, colour, x, y, when=''):
        p = self.work / f'{tag}.txt'; p.write_text(txt, encoding='utf-8')
        return f"drawtext=expansion=none:fontfile='{font}':textfile='{esc(p)}':fontsize={size}:fontcolor={colour}:borderw={max(2, size // 14)}:bordercolor=black@0.9:shadowcolor=black@0.6:shadowx=2:shadowy=3:x={x}:y={y}{when}"
    def texts(self, kind, big, small, x, y, gap):
        out = []
        for i, (a, b, line, under) in enumerate(self.says):
            if a < 0: a += self.total
            if b <= 0: b += self.total
            if kind in ('tall', 'tok') and i in self.tall: line, under = self.tall[i]
            when = f":enable='between(t,{a:.3f},{b:.3f})':alpha='if(lt(t,{a + 0.3:.3f}),(t-{a:.3f})/0.3,if(lt(t,{b - 0.3:.3f}),1,({b:.3f}-t)/0.3))'"
            if line: out.append(self.text(f'say_{kind}_{i}_0', line, big, FB, 'white', x, y, when))
            if under: out.append(self.text(f'say_{kind}_{i}_1', under, small, FR, '0xF2D58A', x, f'{y}+{gap}', when))
        return ''.join(',' + t for t in out)

    def render(self, kind):
        self.lists()
        n = len(self.shots); cmd = ['ffmpeg', '-v', os.environ.get('FFV', 'error'), '-y']
        for k in range(n): cmd += ['-f', 'concat', '-safe', '0', '-i', self.work / f'shot_{k}.txt']
        cmd += ['-i', self.song['file']] if self.song else ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
        # (a dissolve wants a steady frame rate and one time base of both its pictures: said again after each)
        # (a shot whose doing is not in the middle of the picture says where it is, `x`, 0 to 1 across: for the tall ones,
        # which keep only the middle, that part of it is brought to the middle first)
        mid = lambda k: '' if kind == 'wide' or self.shots[k].get('x') is None else f",scale=1920:1080,crop=1080:1080:{max(0, min(840, round(self.shots[k]['x'] * 1920 - 540)))}:0,pad=1920:1080:420:0"
        f = [f'[{k}:v]setpts=PTS-STARTPTS,fps={FPS}{mid(k)},format=yuv420p,settb=AVTB[s{k}]' for k in range(n)]
        cur = '[s0]'
        for k in range(1, n):
            d = self.shots[k].get('xf', 0)
            f.append(f'{cur}[s{k}]xfade=transition=fade:duration={max(d, 0.017):.3f}:offset={self.starts[k] - (0 if d > 0 else 0.017):.3f},fps={FPS},settb=AVTB[x{k}]')
            cur = f'[x{k}]'
        fade = f'fade=t=out:st={self.total - 1.0:.3f}:d=1.0'
        if kind == 'wide':
            f.append(f"{cur}scale=1920:1080:flags=lanczos{self.texts('wide', 64, 38, '(w-text_w)/2', 'h*0.72', 76)},{fade}[v]")
            to, q = OUT / f'{self.name}_twitter_16x9.mp4', ['-crf', '19', '-maxrate', '14M', '-bufsize', '28M']
        elif kind == 'tok':
            # (as the tall one, for TikTok: it lays its tabs over the top tenth, its buttons down the right, and a name,
            # a description and a bar over the last fifth. So: the title lower, the picture lower, the words on its foot.)
            f.append(f"{cur}scale=1920:1080,split[a0][b0];[b0]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.22:saturation=0.8[bg];[a0]crop=1080:1080:420:0[fg];[bg][fg]overlay=0:{TOK_PIC},"
                     + self.text('head_0', self.head[0], 84, FB, 'white', '(w-text_w)/2', TOK_HEAD) + ',' + self.text('head_1', self.head[1], 36, FR, '0xF2D58A', '(w-text_w)/2', TOK_HEAD + 100)
                     + f"{self.texts('tok', 60, 40, '(w-text_w)/2-36', str(TOK_SAYS), 88)},{fade}[v]")
            to, q = OUT / f'{self.name}_tiktok_9x16.mp4', ['-crf', '20', '-maxrate', '12M', '-bufsize', '24M']
        else:
            # (the middle of the picture, square, over the whole of it blurred and darkened; a title above, the words below)
            f.append(f"{cur}scale=1920:1080,split[a0][b0];[b0]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.22:saturation=0.8[bg];[a0]crop=1080:1080:420:0[fg];[bg][fg]overlay=0:330,"
                     + self.text('head_0', self.head[0], 92, FB, 'white', '(w-text_w)/2', 128) + ',' + self.text('head_1', self.head[1], 38, FR, '0xF2D58A', '(w-text_w)/2', 236)
                     + f"{self.texts('tall', 66, 42, '(w-text_w)/2', '1476', 96)},{fade}[v]")
            to, q = OUT / f'{self.name}_insta_9x16.mp4', ['-crf', '20', '-maxrate', '12M', '-bufsize', '24M']
        a = f'[{n}:a]atrim=start={self.s0:.4f}:duration={self.total:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st={self.total - 1.0:.3f}:d=1.0,volume=0.95,alimiter=limit=0.94[a]'
        cmd += ['-filter_complex', ';'.join(f + [a]), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', FPS, *q,
                '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', f'{self.total:.3f}', to]
        if run(cmd): sys.exit(f'ffmpeg failed on {to.name} (set FFV=warning to see why)')
        print(f'{to}  {to.stat().st_size / 1048576:.1f} MiB')
        if to.stat().st_size > LIGHT:
            # (a lighter copy too, when it is so heavy: to be sent and seen from afar)
            light = to.with_name(to.stem + '_preview.mp4')
            run(['ffmpeg', '-v', 'error', '-y', '-i', to, '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', light])
            print(f'{light}  {light.stat().st_size / 1048576:.1f} MiB')
        sheet(to, self.work / f'{kind}.jpg', 2 if kind == 'wide' else 1, *((384, 216, 8) if kind == 'wide' else (216, 384, 10)))

def retok(src):
    """A tall clip already made, laid out again for TikTok (see `tok`): its title, its picture and its words are each
    taken from where the tall one has them and set where TikTok leaves them be, over the whole of it blurred."""
    src = Path(src); to = src.with_name(src.name.replace('_insta_9x16', '_tiktok_9x16'))
    if to == src: to = src.with_name(src.stem + '_tiktok.mp4')
    soft = "format=yuva420p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*min(1,min(Y,H-Y)/26)'"
    f = (f"[0:v]split=4[a][b][c][d];[a]boxblur=34:3,eq=brightness=-0.16:saturation=0.8[bg];"
         f"[b]crop=1080:210:0:100,{soft}[hd];[c]crop=1080:1080:0:330,scale=960:960:flags=lanczos[pic];[d]crop=1080:190:0:1450,{soft}[cap];"
         f"[bg][hd]overlay=0:{TOK_HEAD - 38}[t1];[t1][pic]overlay=60:{TOK_PIC}[t2];[t2][cap]overlay=0:{TOK_PIC + 964}[v]")
    if run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', f, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-c:a', 'copy', '-movflags', '+faststart', to]): sys.exit(f'ffmpeg failed on {to.name}')
    print(f'{to}  {to.stat().st_size / 1048576:.1f} MiB')
    (OUT / '.work').mkdir(parents=True, exist_ok=True)
    sheet(to, OUT / '.work' / f'{to.stem}.jpg', 1, 216, 384, 10)

if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) >= 2 and a[0] == 'look': look(a[1], *[float(x) for x in a[2:5]])
    elif len(a) == 2 and a[0] == 'retok': retok(a[1])
    elif len(a) == 2 and a[0] in ('plan', 'wide', 'tall', 'tok', 'all'):
        c = Clip(a[1]); c.plan()
        for kind in {'plan': [], 'all': ['wide', 'tall']}.get(a[0], [a[0]]): c.render(kind)
    else: sys.exit('python tools/clip.py look <film> [from] [to] [step] | plan|wide|tall|tok|all <shots.json> | retok <tall.mp4>')
