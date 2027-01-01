// ── LE FOND BLANC SEULEMENT QUAND L'ARTICLE ENTIER EST RECONNU (1er janv. 2027, captures de Julien) ─────────────────────────
// Le détourage local cherche « l'objet » d'une photo. Sur un gros plan (étiquette, mètre, doublure, main), il n'y en a pas : il gardait
// le mètre ou les doigts et effaçait l'article. Ici, le masque est JUGÉ avant de servir ; au moindre doute la photo d'origine reste.
// Module PUR : `masque` Float32 0..1, `w` × `h`. Rend { ok, raison, couverture, dominant, flou }.
export const SEUILS_MASQUE = Object.freeze({ couvertureMin: 0.05, petit: 0.18, petitFlou: 0.12, petitBord: 0.1, petitRect: 0.94, couvertureMax: 0.93, dominant: 0.96, flou: 0.16, bordHaut: 0.25, bords: 2, bordPlein: 0.4 });
// Les morceaux d'un seul tenant au-dessus de `seuil` : { num (1..n par point, 0 = vide), tailles }.
function morceaux(g, w, h, seuil) {
  const num = new Int32Array(w * h), tailles = [];
  for (let i = 0; i < w * h; i++) { if (num[i] || !(g[i] > seuil)) continue; const c = tailles.length + 1; let t = 0; const pile = [i]; num[i] = c;
    while (pile.length) { const j = pile.pop(); t++; const x = j % w; for (const q of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (q >= 0 && q < w * h && !num[q] && g[q] > seuil) { num[q] = c; pile.push(q); } }
    tailles.push(t); }
  return { num, tailles };
}
// Les petites taches isolées (un reste de sol à côté de l'article) s'effacent ; l'article n'est jamais touché. Rend un NOUVEAU masque.
export function sansTaches(masque, w, h) {
  const { num, tailles } = morceaux(masque, w, h, 0.06), max = Math.max(0, ...tailles), out = Float32Array.from(masque);
  for (let i = 0; i < w * h; i++) if (!num[i] || tailles[num[i] - 1] < max * 0.05) out[i] = 0;
  return out;
}
export function jugerMasque(masque, w, h, s = SEUILS_MASQUE) {
  if (!masque || !(w > 7) || !(h > 7) || masque.length < w * h) return { ok: false, raison: 'vide', couverture: 0, dominant: 0, flou: 1 };
  // Sur une grille de 96 au plus : la règle dit la même chose quelle que soit la taille de la photo.
  const k = Math.max(1, Math.max(w, h) / 96), gw = Math.floor(w / k), gh = Math.floor(h / k), n = gw * gh, g = new Float32Array(n);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = masque[Math.floor((y + 0.5) * k) * w + Math.floor((x + 0.5) * k)];
  let plein = 0, flous = 0; for (let i = 0; i < n; i++) { if (g[i] > 0.5) plein++; if (g[i] > 0.12 && g[i] < 0.88) flous++; }
  const couverture = plein / n, flou = plein ? flous / plein : 1;
  // Un article est UN objet — ou DEUX de taille voisine (une chaussure et l'autre) —, pas un mètre et un bout de tissu.
  const tailles = morceaux(g, gw, gh, 0.5).tailles.slice().sort((x, y) => y - x);
  const dominant = plein ? ((tailles[0] || 0) + (tailles[1] >= tailles[0] * 0.4 ? tailles[1] : 0)) / plein : 0;
  const bord = (f, l) => { let c = 0; for (let i = 0; i < l; i++) if (g[f(i)] > 0.5) c++; return c / l; };
  const B = [bord((i) => i, gw), bord((i) => (gh - 1) * gw + i, gw), bord((i) => i * gw, gh), bord((i) => i * gw + gw - 1, gh)];
  const coupe = B.filter((x) => x > s.bordHaut).length;
  // Un PETIT objet (une chaussure avec de la place autour : 8 à 16 % de la photo, mesuré avec le vrai modèle) n'est gardé que net, loin des bords,
  // et pas rectangulaire (une étiquette, une boîte d'étiquette sur le tissu).
  let x0 = gw, x1 = -1, y0 = gh, y1 = -1; for (let i = 0; i < n; i++) if (g[i] > 0.5) { const x = i % gw, y = (i - x) / gw; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const rect = plein ? plein / ((x1 - x0 + 1) * (y1 - y0 + 1)) : 1;
  const petitDouteux = couverture < s.petit && (flou > s.petitFlou || Math.max(...B) > s.petitBord || rect > s.petitRect);
  const raison = couverture < s.couvertureMin || petitDouteux ? 'petit' : couverture > s.couvertureMax ? 'plein' : flou > s.flou ? 'flou' : dominant < s.dominant ? 'morceaux' : coupe >= s.bords || Math.max(...B) > s.bordPlein ? 'coupe' : '';
  return { ok: !raison, raison, couverture, dominant, flou, bords: B, rect };
}
