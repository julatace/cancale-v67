#!/usr/bin/env python3
# ════════════════════════════════════════════════════════════════════════════
#  LA MARQUE DE L'ICÔNE EN SVG (20 déc. 2026, logo-extension-sites — Julien, à
#  l'ordinateur : « c'est quoi ce logo ? Fais le même logo qu'il y a dans
#  l'application »). Le mot VRM des icônes v5 (scripts/export-icones-v5.py) vient
#  de public/vrm-wordmark-v3.png ; ce script le VECTORISE (potrace) en un symbole
#  `#vrm` tracé en currentColor : public/vrm-marque-icone.svg. Les lettres ne
#  sont jamais redessinées : c'est le même fichier source que l'icône.
#    pip install potracer pillow numpy && python3 scripts/marque-icone-svg.py
# ════════════════════════════════════════════════════════════════════════════
import os
import numpy as np
from PIL import Image
import potrace

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(RACINE, 'public', 'vrm-wordmark-v3.png')
OUT = os.path.join(RACINE, 'public', 'vrm-marque-icone.svg')

a = np.array(Image.open(SRC).convert('RGBA').getchannel('A'))
bmp = potrace.Bitmap(a <= 127)  # potracer remplit le False
path = bmp.trace(turdsize=20, alphamax=1.0, opticurve=True, opttolerance=1.0)
H, W = a.shape
ech = 100.0 / H  # hauteur 100 dans le viewBox

def p(pt):
    return f'{pt.x * ech:.1f} {pt.y * ech:.1f}'

d = []
for c in path:
    d.append('M' + p(c.start_point))
    for s in c.segments:
        if s.is_corner:
            d.append('L' + p(s.c) + 'L' + p(s.end_point))
        else:
            d.append('C' + p(s.c1) + ' ' + p(s.c2) + ' ' + p(s.end_point))
    d.append('Z')
vw = W * ech
svg = (f'<svg xmlns="http://www.w3.org/2000/svg"><symbol id="vrm" viewBox="0 0 {vw:.1f} 100">'
       f'<path fill="currentColor" fill-rule="evenodd" d="{"".join(d)}"/></symbol></svg>\n')
open(OUT, 'w').write(svg)
print(OUT, len(svg), 'octets', f'viewBox 0 0 {vw:.1f} 100')
# (30 déc.) Le MÊME tracé en données pour le PDF de la facture (src/facturePro/pdf.js) : src/marque/traceVrm.js.
OUT_JS = os.path.join(RACINE, 'src', 'marque', 'traceVrm.js')
js = ("// src/marque/traceVrm.js — FABRIQUÉ par scripts/marque-icone-svg.py (ne pas modifier à la main).\n"
      "// Le tracé du mot VRM de l'icône (symbole #vrm de public/vrm-marque-icone.svg), en données : le PDF de la facture\n"
      "// (src/facturePro/pdf.js) le dessine en vectoriel. Une seule source : le même tracé que le SVG, octet pour octet\n"
      "// (audit-factures-simples L1 compare les deux).\n"
      f"export const LARGEUR_VRM = {vw:.1f};\nexport const HAUTEUR_VRM = 100;\nexport const TRACE_VRM = '{''.join(d)}';\n")
open(OUT_JS, 'w').write(js)
print(OUT_JS, len(js), 'octets')
