// ═══════════════════════════════════════════════════════════════════════════
// « PARTAGER MON MOIS » — L'IMAGE (17 déc.) : dessinée dans le navigateur (canvas), aucune requête, aucune clé (§2.9).
// Entrée : les nombres de `donneesPartage` (src/partageMois.js) — aucun nom, aucun pseudo, aucun titre. Sortie : un PNG 1080 × 1350.
// Méthode dataviz : la FORME d'abord (le chiffre du mois en héros, une barre de parts, une petite courbe des jours), la couleur en
// dernier — tout en encre neutre, la part de chaque site en gris à quatre pas dans l'ordre FIXE des sites (la couleur suit le site,
// jamais son rang), le nom et le pourcentage ÉCRITS à côté (jamais la couleur seule), 2 px de surface entre deux segments, barres
// fines aux bouts arrondis de 4 px posées sur la ligne de base. Pas d'orange, pas de violet, pas de rouge.
// Chargé À LA DEMANDE (au toucher de « Partager mon mois ») : rien au démarrage.
// ═══════════════════════════════════════════════════════════════════════════
import { MARQUES } from '../plateformes/marques.js';

export const LARGEUR = 1080, HAUTEUR = 1350;
const PALETTES = {
  clair: { fond: '#F4F4F5', carte: '#FFFFFF', encre: '#16181D', encre2: '#5B5F68', trait: '#E4E4E7', pas: ['#16181D', '#4A4E57', '#7D818A', '#AEB1B8', '#CDD0D5'], piste: '#ECEDEF' },
  sombre: { fond: '#0B0B0D', carte: '#17171A', encre: '#F4F4F5', encre2: '#A1A1AA', trait: '#2A2A2F', pas: ['#F4F4F5', '#C4C6CC', '#9497A0', '#6B6E77', '#4B4E56'], piste: '#232328' },
};
const RANG = { vinted: 0, leboncoin: 1, ebay: 2, vestiaire: 3, ailleurs: 4 };
const POLICE = 'system-ui, -apple-system, "Segoe UI", Inter, Roboto, sans-serif';

function rond(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w - k, y); ctx.quadraticCurveTo(x + w, y, x + w, y + k); ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h); ctx.lineTo(x + k, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - k); ctx.lineTo(x, y + k); ctx.quadraticCurveTo(x, y, x + k, y); ctx.closePath();
}
// Une barre au bout arrondi (4 px) du côté du haut seulement, posée sur la ligne de base.
function barreHaut(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h));
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + k); ctx.quadraticCurveTo(x, y, x + k, y); ctx.lineTo(x + w - k, y); ctx.quadraticCurveTo(x + w, y, x + w, y + k); ctx.lineTo(x + w, y + h); ctx.closePath();
}
// Le logo d'un site (la marque unique de VRM, monochrome) dessiné à la hauteur `t`.
function logo(ctx, site, x, y, t, couleur) {
  const m = MARQUES[site]; if (!m || typeof Path2D === 'undefined') return 0;
  const [vx, vy, vw, vh] = m.vb; const s = (t * (m.echelle || 1)) / vh; const w = vw * s;
  ctx.save(); ctx.translate(x, y + (t - vh * s) / 2); ctx.scale(s, s); ctx.translate(-vx, -vy);
  for (const e of m.elements || []) {
    const p = new Path2D(e.d);
    if (e.trait) { ctx.strokeStyle = couleur; ctx.lineWidth = e.trait; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(p); } else { ctx.fillStyle = couleur; ctx.fill(p); }
  }
  ctx.restore(); return w;
}
// (17 déc., retour du coordinateur : « 1124,50 € » sans espace) L'app groupe les milliers par une espace FINE (U+202F,
// src/format.js) : dans le canvas elle ne se voit plus à 64 px. Sur l'image, chaque espace fine devient une espace
// insécable PLEINE (U+00A0) : même texte, même règle, l'espace se voit (« 1 124,50 € », « 56 % »).
export const pourImage = (t) => String(t == null ? '' : t).replace(/[\u202f\u2009]/g, '\u00a0');
function texte(ctx, t, x, y, { taille = 32, poids = 500, couleur, align = 'left', max = 0 } = {}) {
  ctx.font = `${poids} ${taille}px ${POLICE}`; ctx.fillStyle = couleur; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  let s = pourImage(t);
  if (ctx.__vrmTextes) ctx.__vrmTextes.push(s);
  if (max > 0) while (s.length > 1 && ctx.measureText(s).width > max) s = s.slice(0, -2) + '…';
  ctx.fillText(s, x, y); return ctx.measureText(s).width;
}

// D : `donneesPartage` ; T : les textes déjà traduits { titre, vendu, ventes, benefice, marge, connus, parSite, jours, pied, nomSite(site) } ;
// fmt : { euros(c), pct(x) }. Dessine sur `canvas` (rend le canvas) — module sans React, sans lecture.
export function dessinerPartage(canvas, D, T, fmt, { sombre = false } = {}) {
  const P = sombre ? PALETTES.sombre : PALETTES.clair;
  canvas.width = LARGEUR; canvas.height = HAUTEUR;
  const ctx = canvas.getContext('2d');
  ctx.__vrmTextes = [];
  ctx.fillStyle = P.fond; ctx.fillRect(0, 0, LARGEUR, HAUTEUR);
  const M = 72, W = LARGEUR - 2 * M;
  rond(ctx, M - 24, M - 24, W + 48, HAUTEUR - 2 * M + 48, 44); ctx.fillStyle = P.carte; ctx.fill();
  let y = M + 40;
  texte(ctx, T.titre, M + 24, y, { taille: 30, poids: 600, couleur: P.encre2, max: W - 48 });
  y += 64;
  // LE CHIFFRE DU MOIS : le vendu (montants) ou le nombre de ventes (pourcentages : aucun montant sur l'image).
  const montants = D.mode === 'montants';
  texte(ctx, montants ? T.vendu : T.ventesTitre, M + 24, y, { taille: 30, poids: 500, couleur: P.encre2 });
  y += 118;
  const grand = montants ? (D.vendu.c == null ? '—' : fmt.euros(D.vendu.c)) : (D.n == null ? '—' : String(D.n));
  texte(ctx, grand, M + 20, y, { taille: 124, poids: 700, couleur: P.encre, max: W - 40 });
  y += 58;
  const sous = [montants && D.n != null ? T.ventes : '', D.vendu.couverture ? T.partiel : ''].filter(Boolean).join(' · ');
  if (sous) texte(ctx, sous, M + 24, y, { taille: 32, poids: 500, couleur: P.encre2, max: W - 48 });
  y += 70;
  // LE BÉNÉFICE (s'il est connu) : son montant (ou sa marge seule), la couverture DESSOUS — jamais « ≥ ».
  ctx.fillStyle = P.trait; ctx.fillRect(M + 24, y, W - 48, 2); y += 72;
  texte(ctx, T.benefice, M + 24, y, { taille: 30, poids: 500, couleur: P.encre2 });
  const bTxt = !D.benefice ? '—' : montants ? fmt.euros(D.benefice.c) : D.benefice.marge != null ? fmt.pct(D.benefice.marge) : '—';
  texte(ctx, bTxt, LARGEUR - M - 24, y + 6, { taille: 64, poids: 700, couleur: P.encre, align: 'right' });
  y += 46;
  const bSous = [montants && D.benefice && D.benefice.marge != null ? T.marge : '', D.benefice && D.benefice.connus ? T.connus : '', !D.benefice ? T.beneficePasSu : ''].filter(Boolean).join(' · ');
  if (bSous) texte(ctx, bSous, LARGEUR - M - 24, y, { taille: 28, poids: 500, couleur: P.encre2, align: 'right', max: W - 48 });
  y += 64;
  // LA PART DE CHAQUE SITE : une barre empilée (2 px de surface entre les segments), puis une ligne par site (logo, nom, part).
  if (D.sites.length) {
    ctx.fillStyle = P.trait; ctx.fillRect(M + 24, y, W - 48, 2); y += 72;
    texte(ctx, T.parSite, M + 24, y, { taille: 30, poids: 500, couleur: P.encre2 }); y += 34;
    const bx = M + 24, bw = W - 48, bh = 28; let x = bx;
    rond(ctx, bx, y, bw, bh, 8); ctx.save(); ctx.clip();
    D.sites.forEach((s, i) => { const w = Math.max(2, s.part * bw); ctx.fillStyle = P.pas[RANG[s.site] ?? 4]; ctx.fillRect(x, y, w - (i < D.sites.length - 1 ? 2 : 0), bh); x += w; });
    ctx.restore(); y += bh + 54;
    for (const s of D.sites.slice(0, 5)) {
      ctx.fillStyle = P.pas[RANG[s.site] ?? 4]; rond(ctx, M + 24, y - 24, 14, 28, 4); ctx.fill();
      const lw = logo(ctx, s.site, M + 56, y - 26, 30, P.encre);
      texte(ctx, T.nomSite(s.site), M + 56 + (lw ? lw + 14 : 0), y, { taille: 32, poids: 600, couleur: P.encre });
      const droite = montants && s.c != null ? `${fmt.euros(s.c)}  ·  ${fmt.pct(s.part)}` : fmt.pct(s.part);
      texte(ctx, droite, LARGEUR - M - 24, y, { taille: 32, poids: 500, couleur: P.encre2, align: 'right' });
      y += 56;
    }
    y += 8;
  }
  // LES JOURS DU MOIS : des barres fines, à l'encre, sans axe (la forme du mois ; en pourcentages, aucune valeur écrite).
  const J = D.jours || [];
  const basGraphe = HAUTEUR - M - 92;
  if (J.length && basGraphe - y > 140) {
    texte(ctx, T.jours, M + 24, y + 30, { taille: 30, poids: 500, couleur: P.encre2 });
    const top = y + 60, h = basGraphe - top; const mx = Math.max(...J.map((v) => v || 0)) || 1;
    const pas = (W - 48) / J.length, bw = Math.max(4, Math.min(18, pas - 4));
    ctx.fillStyle = P.piste; ctx.fillRect(M + 24, basGraphe, W - 48, 2);
    J.forEach((v, i) => { if (v == null || v <= 0) return; const bh = Math.max(4, (v / mx) * (h - 8)); barreHaut(ctx, M + 24 + i * pas + (pas - bw) / 2, basGraphe - bh, bw, bh, 4); ctx.fillStyle = P.encre; ctx.fill(); });
  }
  // Le pied : le site de VRM, rien d'autre (aucun pseudo, aucun compte).
  texte(ctx, T.pied, LARGEUR / 2, HAUTEUR - M - 16, { taille: 26, poids: 600, couleur: P.encre2, align: 'center' });
  canvas.textesDessines = ctx.__vrmTextes.slice();   // ce qui est ÉCRIT sur l'image (le banc le lit)
  return canvas;
}

export const versBlob = (canvas) => new Promise((ok) => { try { canvas.toBlob((b) => ok(b || null), 'image/png'); } catch (_) { ok(null); } });

// Partager (Web Share API, fichier) sinon TÉLÉCHARGER. Rend 'partage' · 'annule' · 'telecharge' · 'echec'.
export async function partagerOuTelecharger(blob, nom, titre = '') {
  if (!blob) return 'echec';
  try {
    const f = typeof File === 'function' ? new File([blob], nom, { type: 'image/png' }) : null;
    if (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: titre }); return 'partage'; } catch (e) { if (e && e.name === 'AbortError') return 'annule'; }
    }
  } catch (_) {}
  try {
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = nom; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 60000);
    return 'telecharge';
  } catch (_) { return 'echec'; }
}
