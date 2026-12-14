#!/usr/bin/env python3
# ════════════════════════════════════════════════════════════════════════════
#  LE MOT « VRM » EN VECTEUR (8 déc. 2026, écran de chargement « barre » — Julien : « on fait une barre de
#  progression », « le logo doit se fondre avec le fond »). UNE SEULE SOURCE : src/marque/vrmMot.js.
#
#  Le dessin n'est PAS redessiné : il est TRACÉ depuis public/vrm-wordmark-v3.png (le mot de toujours, la
#  source des icônes v5 : scripts/export-icones-v5.py) — contour au seuil 50 % de l'alpha (carrés marchants,
#  sous-pixel), simplifié à TOLERANCE px de l'image source (2072 px de large), points entiers.
#  Les grains d'anticrénelage (aires < 150 px²) sont écartés.
#
#    python3 -I scripts/vrm-mot.py            (réécrit src/marque/vrmMot.js)
#
#  Puis index.html (le mot de l'écran de démarrage) et les images de lancement iOS :
#    node scripts/demarrage-images.cjs        — audit : scripts/audit-chargement-barre.cjs (A1–A3).
# ════════════════════════════════════════════════════════════════════════════
import os, sys
import numpy as np
from PIL import Image

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOLERANCE = 1.2

a = np.asarray(Image.open(os.path.join(RACINE, 'public', 'vrm-wordmark-v3.png')).getchannel('A')).astype(float) / 255
H0, W0 = a.shape
a = np.pad(a, 1); t = .5
b = (a > t).astype(int)
case = b[:-1, :-1] * 8 + b[:-1, 1:] * 4 + b[1:, 1:] * 2 + b[1:, :-1] * 1
ys, xs = np.nonzero((case > 0) & (case < 15))

def ip(p, q, vp, vq):
    f = (t - vp) / (vq - vp); return (p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f)

def ept(y, x, e):
    if e == 0: return ('h', y, x), ip((x, y), (x + 1, y), a[y, x], a[y, x + 1])
    if e == 2: return ('h', y + 1, x), ip((x, y + 1), (x + 1, y + 1), a[y + 1, x], a[y + 1, x + 1])
    if e == 3: return ('v', y, x), ip((x, y), (x, y + 1), a[y, x], a[y + 1, x])
    return ('v', y, x + 1), ip((x + 1, y), (x + 1, y + 1), a[y, x + 1], a[y + 1, x + 1])

T = {1: [(3, 2)], 2: [(2, 1)], 3: [(3, 1)], 4: [(0, 1)], 5: [(3, 0), (2, 1)], 6: [(0, 2)], 7: [(3, 0)], 8: [(3, 0)], 9: [(0, 2)],
     10: [(0, 1), (3, 2)], 11: [(0, 1)], 12: [(3, 1)], 13: [(2, 1)], 14: [(3, 2)]}
adj, pos = {}, {}
for y, x in zip(ys, xs):
    for e1, e2 in T[case[y, x]]:
        k1, p1 = ept(y, x, e1); k2, p2 = ept(y, x, e2); pos[k1] = p1; pos[k2] = p2
        adj.setdefault(k1, []).append(k2); adj.setdefault(k2, []).append(k1)
vu, boucles = set(), []
for k in adj:
    if k in vu: continue
    l = [k]; vu.add(k); prev = None; cur = k
    while True:
        nx = [n for n in adj[cur] if n != prev and n not in vu]
        if not nx: break
        prev, cur = cur, nx[0]; vu.add(cur); l.append(cur)
    P = np.array([pos[q] for q in l])
    aire = .5 * abs(np.dot(P[:, 0], np.roll(P[:, 1], 1)) - np.dot(P[:, 1], np.roll(P[:, 0], 1)))
    if len(l) > 8 and aire > 150: boucles.append(P)

sys.setrecursionlimit(100000)
def dp(P, eps):
    def r(i, j):
        if j <= i + 1: return [i]
        s, e = P[i], P[j]; d = e - s; n = np.hypot(*d) or 1
        dist = np.abs(d[0] * (P[i + 1:j, 1] - s[1]) - d[1] * (P[i + 1:j, 0] - s[0])) / n
        m = int(np.argmax(dist))
        if dist[m] > eps: k = i + 1 + m; return r(i, k) + r(k, j)
        return [i]
    return P[r(0, len(P) - 1) + [len(P) - 1]]

morceaux = []
for P in boucles:
    k = int(np.argmax(np.hypot(P[:, 0] - P[0, 0], P[:, 1] - P[0, 1])))
    A = dp(P[:k + 1], TOLERANCE); B = dp(np.vstack([P[k:], P[:1]]), TOLERANCE)
    Q = np.vstack([A[:-1], B])[:-1]
    # (x − 1 + 0,5) : la case (y, x) du tableau bordé est le pixel (y − 1, x − 1) de l'image, mesuré en son centre
    morceaux.append('M' + ' '.join(f'{round(x - .5)} {round(y - .5)}' for x, y in Q) + 'Z')
d = ''.join(morceaux)
src = f"""// ════════════════════════════════════════════════════════════════════════════
//  LE MOT « VRM » EN VECTEUR — FABRIQUÉ par scripts/vrm-mot.py depuis public/vrm-wordmark-v3.png.
//  Ne pas retoucher à la main : relancer le script. L'écran de démarrage d'index.html en porte une
//  copie (aucun script avant lui) que scripts/audit-chargement-barre.cjs compare à celle-ci (A1),
//  et ce tracé est comparé à l'image source (A2).
// ════════════════════════════════════════════════════════════════════════════
export const VRM_MOT = Object.freeze({{
  largeur: {W0},
  hauteur: {H0},
  d: '{d}',
}});
"""
open(os.path.join(RACINE, 'src', 'marque', 'vrmMot.js'), 'w').write(src)
print(f'src/marque/vrmMot.js : {len(boucles)} contours, {len(d)} caractères')
