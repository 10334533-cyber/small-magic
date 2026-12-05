# Carmilla, out of Blender for the game: written as Sister Lize is (tools/lize-export.py is read and run under her
# names), her own pieces listed here: what each is made of, its colour, and how many triangles it may have.
#   exec in Blender with blender/carmilla.blend open and built (tools/carmilla-model.py, STAGE='all'):
#   writes public/models/carmilla.bin ('LIZ1') and public/models/carmilla-face.png.
import bpy, os

ROOT = os.path.dirname(os.path.dirname(bpy.data.filepath))
SKIN, CLOTH, HAIR, LEATHER, METAL, FACEK = range(6)
BLACK, NIGHT, SILVER, CRIMSON, RUBY, WHITE, IRON = '#0e0e13', '#1e2238', '#c9ccd8', '#7d1022', '#d21b34', '#efebe6', '#1a1a21'
PIECES = [('head', 9000, FACEK, '#f6e6e0'), ('hands', 6000, LEATHER, CRIMSON), ('body', 1500, SKIN, '#f6e6e0'), ('hair_base', 2500, HAIR, '#f3e7c4'), ('hair_locks', 30000, HAIR, None),
          ('hairband', 500, METAL, IRON), ('hairthorns', 500, METAL, IRON), ('hairgem', 160, METAL, RUBY),
          ('suit', 14000, LEATHER, NIGHT), ('corset', 3000, LEATHER, BLACK), ('lace', 60, METAL, SILVER), ('trim', 260, METAL, SILVER), ('gauntlet', 2400, METAL, CRIMSON),
          ('greave', 2400, LEATHER, BLACK), ('skirt', 12000, CLOTH, None), ('sash', 500, CLOTH, BLACK), ('cape', 14000, CLOTH, None), ('collar', 1200, CLOTH, WHITE),
          ('stone', 160, METAL, RUBY), ('clasp', 200, METAL, SILVER),
          ('boot', 2600, LEATHER, BLACK), ('shaft', 1200, LEATHER, BLACK), ('heel', 400, LEATHER, BLACK), ('strap', 300, LEATHER, BLACK), ('cuff', 300, LEATHER, BLACK),
          ('sole', 400, CLOTH, BLACK), ('tip', 100, CLOTH, BLACK), ('zip', 200, METAL, SILVER), ('buckle', 100, METAL, SILVER)]

src = open(os.path.join(ROOT, 'tools', 'lize-export.py'), encoding='utf-8').read()
for a, b in (("'lize.bin'", "'carmilla.bin'"), ("'lize-face.png'", "'carmilla-face.png'"), ('ARM_Lize', 'ARM_Carmilla'), ('COL_Lize', 'COL_Carmilla'), ('SM_Lize_', 'SM_Carmilla_'), ('LZ face', 'CM face'), ("print('lize.bin'", "print('carmilla.bin'")):
    src = src.replace(a, b)
i, j = src.index('PIECES = ['), src.index('def piece_of(ob):')
src = src[:i] + 'PIECES = ' + repr(PIECES) + '\n' + src[j:]
exec(compile(src, 'lize-export.py (as Carmilla)', 'exec'), {'__name__': '__main__'})
