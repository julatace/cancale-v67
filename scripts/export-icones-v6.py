#!/usr/bin/env python3
# LES ICÔNES v6 (27 déc. 2026) — le logo de verre choisi par Julien. python3 -I scripts/export-icones-v6.py [dossier public] [dossier extension]
#  Source : docs/design/marque/vrm-verre-1254.jpg (son image, jamais redessinée). Des NOMS NEUFS (-v6) : une icône publiée ne change jamais de contenu.
#  Grand (≥ 72 px) : les trois lettres. Petit (≤ 48 px, barre de Chrome, onglet) : le V de SON logo, les trois lettres y seraient illisibles.
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PUB = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'public')
EXT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(R, 'vinted-sync-extension')
IM = Image.open(os.path.join(R, 'docs/design/marque/vrm-verre-1254.jpg')).convert('RGB')
FOND = (0, 0, 4)
def carre(cx, cy, cote):
    f = Image.new('RGB', (cote, cote), FOND); f.paste(IM, (int(cote / 2 - cx), int(cote / 2 - cy))); return f
def mot(taille, part):            # `part` : la largeur des lettres sur celle de l'icône
    return carre(625, 625, int(1100 / part)).resize((taille, taille), Image.LANCZOS)
V = [(70, 448), (205, 392), (282, 398), (308, 470), (400, 408), (492, 414), (474, 446), (411, 474), (411, 552), (332, 720), (280, 763), (174, 757)]
def lettre_v(taille):
    m = Image.new('L', IM.size, 0); ImageDraw.Draw(m).polygon(V, fill=255); m = m.filter(ImageFilter.GaussianBlur(1.2))
    x = Image.composite(IM, Image.new('RGB', IM.size, FOND), m).crop((281 - 225, 578 - 225, 281 + 225, 578 + 225))
    x = ImageEnhance.Contrast(ImageEnhance.Brightness(x).enhance(1.55)).enhance(1.1)
    return x.resize((taille, taille), Image.LANCZOS)
def poser(i, d, nom): i.save(os.path.join(d, nom), optimize=True); print(nom, os.path.getsize(os.path.join(d, nom)))
if __name__ == '__main__':
    for t in (32, 48): poser(lettre_v(t), PUB, f'vrm-icon-v6-{t}.png')
    for t in (72, 96, 144, 192, 256, 384, 512): poser(mot(t, .88), PUB, f'vrm-icon-v6-{t}.png')
    for t in (192, 512): poser(mot(t, .66), PUB, f'vrm-maskable-v6-{t}.png')
    for t, n in ((152, '-152'), (167, '-167'), (180, '')): poser(mot(t, .86), PUB, f'vrm-apple-touch-icon-v6{n}.png')
    for t in (96, 192): poser(mot(t, .92), PUB, f'vrm-logo-v6-{t}.png')
    if os.path.isdir(EXT):
        for t in (16, 32, 48): poser(lettre_v(t), EXT, f'icon-{t}.png')
        poser(mot(128, .92), EXT, 'icon-128.png'); poser(mot(96, .92), EXT, 'logo-vrm-96.png'); poser(mot(192, .92), EXT, 'logo-vrm.png')
