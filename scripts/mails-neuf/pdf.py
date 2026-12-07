# scripts/mails-neuf/pdf.py — le PDF « tous les e-mails de VRM » : une page de sommaire, puis chaque e-mail (375 px,
# clair) avec son nom et son sujet au-dessus. Entrée : la liste [[nom, sujet, png], …] écrite par tous.cjs.
import json
import sys
from PIL import Image, ImageDraw, ImageFont

liste, sortie = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2]
def police(t, gras=False):
    for f in (['/usr/share/fonts/opentype/inter/Inter-Bold.otf'] if gras else []) + ['/usr/share/fonts/opentype/inter/Inter-Regular.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()
LARGEUR = 1240
pages = []
som = Image.new('RGB', (LARGEUR, 1754), 'white')
d = ImageDraw.Draw(som)
d.text((80, 80), 'Tous les e-mails de VRM', font=police(54, True), fill='#111111')
d.text((80, 160), f'{len(liste)} e-mails · forme « App » (direction C) · données de démonstration', font=police(24), fill='#555555')
y = 240
for i, (nom, sujet, _) in enumerate(liste, 1):
    if y > 1680:
        pages.append(som); som = Image.new('RGB', (LARGEUR, 1754), 'white'); d = ImageDraw.Draw(som); y = 80
    d.text((80, y), f'{i}. {nom}', font=police(22, True), fill='#111111'); d.text((620, y), sujet[:60], font=police(20), fill='#555555'); y += 34
pages.append(som)
for i, (nom, sujet, png) in enumerate(liste, 1):
    im = Image.open(png).convert('RGB')
    k = 700 / im.width
    im = im.resize((700, int(im.height * k)))
    h = max(1754, im.height + 220)
    p = Image.new('RGB', (LARGEUR, h), '#ECECEC')
    dd = ImageDraw.Draw(p)
    dd.text((80, 60), f'{i}. {nom}', font=police(30, True), fill='#111111')
    dd.text((80, 110), f'Sujet : {sujet}', font=police(22), fill='#555555')
    p.paste(im, ((LARGEUR - 700) // 2, 170))
    pages.append(p)
pages[0].save(sortie, save_all=True, append_images=pages[1:], resolution=150)
print(f'PDF : {sortie} ({len(pages)} pages)')
