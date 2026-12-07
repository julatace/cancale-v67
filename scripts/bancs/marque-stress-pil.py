# ════════════════════════════════════════════════════════════════════════════
#  Outil du banc scripts/bancs/marque-stress.cjs : les transformations faites HORS du navigateur (Pillow).
#  Une ligne JSON par demande sur l'entrée : {"in": chemin, "out": chemin, "ops": [[nom, ...args], ...], "meta": {...}}
#  Rend une ligne JSON : {"ok": true, "w": .., "h": .., "octets": ..} ou {"ok": false, "erreur": ".."}.
#  Le fichier `out` est l'image ENCODÉE de la dernière opération d'encodage (jpeg / webp / avif / png).
#  Aucune donnée réelle : les images viennent du générateur du banc.
# ════════════════════════════════════════════════════════════════════════════
import sys, json, io, math, random
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw, ImageOps

def charger(p):
    im = Image.open(p)
    im.load()
    return im.convert('RGB')

def encoder(im, fmt, **kw):
    b = io.BytesIO()
    im.save(b, fmt, **kw)
    data = b.getvalue()
    return Image.open(io.BytesIO(data)).convert('RGB'), data, fmt

def appliquer(im, op, meta, etat):
    n = op[0]
    a = op[1:]
    W, H = im.size
    if n == 'long':          # grand côté → a[0]
        k = a[0] / max(W, H)
        return im.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
    if n == 'court':         # petit côté → a[0]
        k = a[0] / min(W, H)
        return im.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
    if n == 'boite':         # dans un cadre a[0] × a[1] (ratio gardé), comme une vignette
        im = im.copy(); im.thumbnail((a[0], a[1]), Image.LANCZOS); return im
    if n == 'echelle':       # facteur, bilinéaire (copie d'écran)
        return im.resize((max(1, round(W * a[0])), max(1, round(H * a[0]))), Image.BILINEAR)
    if n == 'rogne':         # fractions gauche, haut, droite, bas
        l, t, r, b = a
        return im.crop((round(W * l), round(H * t), W - round(W * r), H - round(H * b)))
    if n == 'carre':         # recadrage carré centré
        c = min(W, H); return im.crop(((W - c) // 2, (H - c) // 2, (W - c) // 2 + c, (H - c) // 2 + c))
    if n == 'cadre_carre':   # bandes blanches pour faire un carré (vignette « contenue »)
        c = max(W, H); out = Image.new('RGB', (c, c), (255, 255, 255)); out.paste(im, ((c - W) // 2, (c - H) // 2)); return out
    if n == 'tourne':        # degrés, coins blancs, puis zoom a[1] pour couvrir si demandé
        out = im.rotate(a[0], resample=Image.BICUBIC, expand=False, fillcolor=(255, 255, 255))
        return out
    if n == 'redresse':      # rotation + recadrage pour retirer les coins (comme « redresser » d'un téléphone)
        ang = math.radians(abs(a[0]))
        out = im.rotate(a[0], resample=Image.BICUBIC, expand=False)
        k = math.cos(ang) + math.sin(ang) * max(W, H) / min(W, H)
        cw, ch = round(W / k), round(H / k)
        return out.crop(((W - cw) // 2, (H - ch) // 2, (W - cw) // 2 + cw, (H - ch) // 2 + ch))
    if n == 'quart':         # quart de tour
        return im.transpose(Image.ROTATE_90)
    if n == 'miroir':
        return ImageOps.mirror(im)
    if n == 'renverse':
        return ImageOps.flip(im)
    if n == 'lumiere':
        return ImageEnhance.Brightness(im).enhance(a[0])
    if n == 'contraste':
        return ImageEnhance.Contrast(im).enhance(a[0])
    if n == 'saturation':
        return ImageEnhance.Color(im).enhance(a[0])
    if n == 'gamma':
        g = a[0]; lut = [min(255, round(255 * (i / 255) ** g)) for i in range(256)]
        return im.point(lut * 3)
    if n == 'chaleur':       # +a sur le rouge, −a sur le bleu
        d = a[0]; r, g, b = im.split()
        return Image.merge('RGB', (r.point(lambda v: min(255, max(0, v + d))), g, b.point(lambda v: min(255, max(0, v - d)))))
    if n == 'nettete':
        return im.filter(ImageFilter.UnsharpMask(radius=a[0], percent=a[1], threshold=0))
    if n == 'flou':
        return im.filter(ImageFilter.GaussianBlur(a[0]))
    if n == 'debruite':
        return im.filter(ImageFilter.MedianFilter(3))
    if n == 'vignette':      # filtre « vif » : assombrit les bords
        out = im.copy(); px = out.load()
        mask = Image.radial_gradient('L').resize((W, H))
        return Image.composite(ImageEnhance.Brightness(im).enhance(0.75), im, mask)
    if n == 'texte':         # un texte et un autocollant (~a[0] de la surface)
        out = im.copy(); d = ImageDraw.Draw(out)
        sw = round(W * math.sqrt(a[0])); sh = round(H * math.sqrt(a[0]) * 0.6)
        d.rounded_rectangle((W - sw - W // 20, H // 20, W - W // 20, H // 20 + sh), radius=sw // 8, fill=(250, 210, 40))
        for i in range(6):
            d.text((W // 20, H // 20 + i * max(12, H // 30)), 'TAILLE 42 - TRES BON ETAT', fill=(20, 20, 20))
        return out
    if n == 'fond':          # fond remplacé hors de l'ellipse de l'objet (meta.objet = [cx, cy, rx, ry] en fractions)
        cx, cy, rx, ry = meta['objet']
        masque = Image.new('L', (W, H), 0); dm = ImageDraw.Draw(masque)
        dm.ellipse((W * (cx - rx), H * (cy - ry), W * (cx + rx), H * (cy + ry)), fill=255)
        masque = masque.filter(ImageFilter.GaussianBlur(4))
        if a[0] == 'uni':
            fond = Image.new('RGB', (W, H), (238, 238, 236))
        else:
            rnd = random.Random(7); fond = Image.effect_noise((W // 4, H // 4), 40).resize((W, H), Image.BICUBIC).convert('RGB')
            fond = ImageEnhance.Brightness(fond).enhance(0.9)
        return Image.composite(im, fond, masque)
    if n == 'srgb':          # conversion de profil approchée (gamma 2,2 → 1,8 et matrice légère), comme une copie d'écran
        lut = [min(255, round(255 * (i / 255) ** (2.2 / 2.4))) for i in range(256)]
        r, g, b = im.point(lut * 3).split()
        return Image.merge('RGB', (r, g.point(lambda v: min(255, round(v * 0.98 + 2))), b))
    if n == 'iphone':        # HEIC → JPEG d'un téléphone : débruitage, netteté, gamma, chroma 4:2:0, qualité a[0]
        out = im.filter(ImageFilter.GaussianBlur(0.6)).filter(ImageFilter.UnsharpMask(radius=1.5, percent=120, threshold=2))
        lut = [min(255, round(255 * (i / 255) ** 0.95)) for i in range(256)]
        out = out.point(lut * 3)
        return encoder(out, 'JPEG', quality=a[0], subsampling=2)
    if n == 'jpeg':
        return encoder(im, 'JPEG', quality=a[0], subsampling=(a[1] if len(a) > 1 else 2))
    if n == 'webp':
        return encoder(im, 'WEBP', quality=a[0], method=4)
    if n == 'avif':
        return encoder(im, 'AVIF', quality=a[0], speed=8)
    if n == 'png':
        return encoder(im, 'PNG')
    raise ValueError('op inconnue ' + n)

def traiter(req):
    im = charger(req['in'])
    data, fmt = None, None
    for op in req['ops']:
        r = appliquer(im, op, req.get('meta') or {}, None)
        if isinstance(r, tuple):
            im, data, fmt = r
        else:
            im, data, fmt = r, None, None
    if data is None:
        im, data, fmt = encoder(im, 'PNG')
    with open(req['out'], 'wb') as f:
        f.write(data)
    return {'ok': True, 'w': im.size[0], 'h': im.size[1], 'octets': len(data), 'format': fmt}

for ligne in sys.stdin:
    ligne = ligne.strip()
    if not ligne:
        continue
    try:
        rep = traiter(json.loads(ligne))
    except Exception as e:
        rep = {'ok': False, 'erreur': str(e)[:200]}
    sys.stdout.write(json.dumps(rep) + '\n')
    sys.stdout.flush()
