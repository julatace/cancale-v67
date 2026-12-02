# scripts/mails-neuf/compresser.py — une image d'e-mail sous 150 Ko (JPEG progressif, ou PNG en palette).
import os
import sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
LIMITE = 150 * 1024
im = Image.open(src).convert('RGB')
if dst.endswith('.png'):
    q = im.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q.save(dst, optimize=True)
else:
    for qual in (84, 80, 76, 72, 68, 62, 56):
        im.save(dst, 'JPEG', quality=qual, optimize=True, progressive=True, subsampling='4:2:0')
        if os.path.getsize(dst) <= LIMITE:
            break
taille = os.path.getsize(dst)
print(f"{os.path.basename(dst)} {im.size[0]}x{im.size[1]} {taille // 1024} Ko{'  ⚠️ > 150 Ko' if taille > LIMITE else ''}")
