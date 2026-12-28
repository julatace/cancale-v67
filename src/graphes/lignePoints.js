// ════════════════════════════════════════════════════════════════════════════
//  LA COURBE À POINTS (28 déc. 2026) — module PUR, sans React, partagé par l'app (src/graphes/pieces.jsx, `Points`) et le panneau de
//  l'extension (vinted-sync-extension/vrm-dessins.js, recopié par scripts/recopier-dessins-extension.cjs — jamais modifié à la main).
//  Julien : « des graphiques plus simples, genre des graphiques en points reliés ».
//  Une série = un tableau de centimes, un par pas (jour, mois). `null` = PAS SU (pas encore arrivé, avant la première vente connue,
//  pas lu) : un TROU dans la ligne, jamais un zéro. Un 0 n'est posé que s'il est connu. Aucun calcul de chiffre ici : on dessine
//  ce qu'on reçoit, et la somme des points est celle de la série reçue (`sommePoints`).
// ════════════════════════════════════════════════════════════════════════════

// Une échelle ronde, 3 à 5 traits : 0, p, 2p… jusqu'au-dessus du plus haut point. `max` en euros.
export function echellePoints(max) {
  if (!(max > 0)) return [0, 1];
  const brut = max / 4, e = 10 ** Math.floor(Math.log10(brut));
  const p = [1, 2, 2.5, 5, 10].map((x) => x * e).find((x) => x * 5 >= max) || e * 10;
  const out = []; for (let v = 0; v < max + p * 0.999; v += p) out.push(Math.round(v * 100) / 100);
  return out;
}
// Les morceaux d'une série : des suites d'index consécutifs dont la valeur est connue (un trou coupe la ligne).
export function morceaux(v) {
  const out = []; let m = null;
  for (let i = 0; i < v.length; i += 1) { if (v[i] == null || !Number.isFinite(v[i])) { m = null; continue; } if (!m) { m = []; out.push(m); } m.push(i); }
  return out;
}
export const sommePoints = (v) => (Array.isArray(v) ? v.reduce((t, x) => t + (x == null || !Number.isFinite(x) ? 0 : x), 0) : 0);
export const connus = (v) => (Array.isArray(v) ? v.filter((x) => x != null && Number.isFinite(x)).length : 0);

// La géométrie : `n` pas, `series` [{ v: [centimes | null] }], une boîte l × h et ses marges { g, d, h, b }.
export function geometrie({ n, series, l, h, m = { g: 52, d: 14, h: 14, b: 26 } }) {
  const vals = series.flatMap((s) => s.v).filter((x) => x != null && Number.isFinite(x));
  // Un bénéfice peut être négatif : l'échelle descend alors sous zéro, au même pas (le zéro reste un trait).
  const hi = Math.max(0, ...vals) / 100, lo = Math.min(0, ...vals) / 100, G0 = echellePoints(hi - lo), p = G0.length > 1 ? G0[1] : 1;
  const G = lo < 0 ? (() => { const out = []; for (let v = Math.floor(lo / p) * p; v < hi + p * 0.999; v += p) out.push(Math.round(v * 100) / 100); return out; })() : G0;
  const bas = G[0], top = G[G.length - 1] > bas ? G[G.length - 1] : bas + 1;
  const pas = n > 1 ? (l - m.g - m.d) / (n - 1) : 0;
  const X = (i) => (n > 1 ? m.g + i * pas : m.g + (l - m.g - m.d) / 2), Y = (c) => m.h + (1 - ((c / 100) - bas) / (top - bas)) * (h - m.h - m.b);
  return { n, l, h, m, G, bas, top, pas, X, Y };
}
// Le chemin d'un morceau. Un morceau d'un seul point n'a pas de trait : son point se dessine toujours (sinon il serait invisible).
export const chemin = (idx, v, X, Y) => idx.map((i, k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v[i]).toFixed(1)}`).join('');
// Les libellés du bas : PEU, à pas rond (1, 2, 3, 5, 7, 10…), le premier toujours, le dernier s'il ne touche pas son voisin ; jamais deux
// qui se touchent (`ecart` px au moins), au plus 12 pour douze mois, 8 sinon. Le reste se lit au toucher.
const PAS_X = [1, 2, 3, 4, 5, 6, 7, 10, 12, 14, 15, 20, 24, 25, 30, 50, 60, 100, 200, 500];
export function reperesX(n, X, largeurDe, ecart = 14) {
  if (n <= 0) return [];
  const max = n <= 12 ? 12 : 8, tient = (L) => L.every((i, k) => !k || X(i) - X(L[k - 1]) >= (largeurDe(L[k - 1]) + largeurDe(i)) / 2 + ecart);
  for (const p of PAS_X) {
    const L = []; for (let i = 0; i < n; i += p) L.push(i);
    if (L.length > max || !tient(L)) continue;
    const fin = n - 1; if (L[L.length - 1] !== fin && tient([...L, fin]) && L.length < max) L.push(fin);
    return L;
  }
  return [0];
}
// Les points se voient un par un tant qu'ils ont 7 px entre eux ; plus serrés, seul le bout de chaque morceau (un point isolé est un
// morceau d'un point : il se voit toujours) et le choisi.
export const pointsVisibles = (pas) => pas >= 7;
// L'index sous le doigt.
export const indexSous = (x, geo) => (geo.n <= 1 ? 0 : Math.max(0, Math.min(geo.n - 1, Math.round((x - geo.m.g) / Math.max(1e-9, geo.pas)))));

// ── LE DESSIN EN TEXTE (le panneau de l'extension) : le même dessin que `Points`, en SVG, sans état. ──
// series : [{ k, v, classe ('' | 'avant'), nom }] · libs : [texte] · court(euros) → texte · choisi : index ou -1.
const echap = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function svgPoints({ series, libs, l, h, court, choisi = -1, aria = '', m }) {
  const n = libs.length, geo = geometrie({ n, series, l, h, m }), { X, Y, G } = geo, vis = pointsVisibles(geo.pas), larg = (i) => String(libs[i] || '').length * 7 + 4;
  const axe = G.map((g) => `<line x1="${geo.m.g}" x2="${l - geo.m.d}" y1="${Y(g * 100).toFixed(1)}" y2="${Y(g * 100).toFixed(1)}" class="lp-trait${g === 0 ? ' lp-base' : ''}"/><text x="${geo.m.g - 8}" y="${(Y(g * 100) + 4).toFixed(1)}" text-anchor="end" class="lp-axe">${echap(court(g))}</text>`).join('');
  const bas = reperesX(n, X, larg).map((i) => `<text x="${X(i).toFixed(1)}" y="${h - 7}" text-anchor="${n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'}" class="lp-axe">${echap(libs[i])}</text>`).join('');
  const traits = series.map((s) => morceaux(s.v).map((idx) => (idx.length > 1 ? `<path d="${chemin(idx, s.v, X, Y)}" class="lp-ligne${s.classe ? ' lp-' + s.classe : ''}"/>` : '')).join('')).join('');
  const ronds = series.map((s) => morceaux(s.v).map((idx) => idx.filter((i, k) => vis || k === idx.length - 1).map((i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(s.v[i]).toFixed(1)}" r="${s.classe ? 2.5 : 3.5}" class="lp-point${s.classe ? ' lp-' + s.classe : ''}"/>`).join('')).join('')).join('');
  const sel = choisi >= 0 && choisi < n ? `<line x1="${X(choisi).toFixed(1)}" x2="${X(choisi).toFixed(1)}" y1="${geo.m.h}" y2="${h - geo.m.b}" class="lp-viseur"/>${series.map((s) => (s.v[choisi] == null ? '' : `<circle cx="${X(choisi).toFixed(1)}" cy="${Y(s.v[choisi]).toFixed(1)}" r="5.5" class="lp-point lp-choisi${s.classe ? ' lp-' + s.classe : ''}"/>`)).join('')}` : '';
  return `<svg width="${l}" height="${h}" viewBox="0 0 ${l} ${h}" role="img" aria-label="${echap(aria)}" data-lp-n="${n}" data-lp-series="${echap(series.map((s) => s.v.map((x) => (x == null ? '' : x)).join(',')).join('|'))}">${axe}${bas}${traits}${ronds}${sel}</svg>`;
}

// ── LE CAMEMBERT EN TEXTE (le panneau) : le même anneau que `Anneau` (src/graphes/pieces.jsx) — 5 parts + « autres », des parts qui ferment le
// cercle, un mince écart entre elles ; le total au centre. parts : [{ k, v, couleur, nom }].
export function svgAnneau({ parts, taille = 150, centre = '', sous = '', aria = '' }) {
  const vus = parts.filter((p) => p.v > 0), total = vus.reduce((t, p) => t + p.v, 0), R = 42, T = 2 * Math.PI * R, ecart = vus.length > 1 ? 1.4 : 0;
  let d = 0;
  const arcs = total > 0 ? vus.map((p) => { const l = (p.v / total) * T, a = `<circle cx="50" cy="50" r="${R}" fill="none" stroke-width="12" style="stroke:${echap(p.couleur)}" stroke-dasharray="${Math.max(0.6, l - ecart).toFixed(2)} ${(T - Math.max(0.6, l - ecart)).toFixed(2)}" stroke-dashoffset="${(-d).toFixed(2)}" transform="rotate(-90 50 50)" data-lp-part="${echap(p.k)}:${p.v}"><title>${echap(p.nom || p.k)}</title></circle>`; d += l; return a; }).join('') : '';
  return `<svg width="${taille}" height="${taille}" viewBox="0 0 100 100" role="img" aria-label="${echap(aria)}" data-lp-total="${total}">${arcs}<text x="50" y="${sous ? 50 : 54}" text-anchor="middle" class="lp-centre">${echap(centre)}</text>${sous ? `<text x="50" y="62" text-anchor="middle" class="lp-sous">${echap(sous)}</text>` : ''}</svg>`;
}
