// ══════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE VISIBLE DES PHOTOS D'ANNONCE (30 déc. 2026, lot v18-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (30 déc.) : « mets en place également le filigrane, donc la possibilité d'ajouter un filigrane sur les photos
// dans l'extension ». Un texte (le nom de sa boutique) et/ou SON logo, posé sur les photos qui PARTENT (publication,
// republication, aperçu de l'atelier) — jamais sur la photo rangée : l'original reste tel quel, seul le fichier envoyé
// porte le filigrane.
//
// ⚠️ À NE PAS CONFONDRE avec la marque INVISIBLE de VRM (src/enAttente/filigraneCle.js, « Tout VRM »), qui sert à
//    reconnaître un article. Celui-ci se VOIT, c'est de la présentation ; il ne porte aucune identité.
// ⚠️ CLAUDE.md §3 (« photos anti-doublon » refusées) : le filigrane est le MÊME sur toutes les photos d'un compte —
//    même texte, même logo, même place, même taille, même opacité. AUCUN tirage au hasard, rien qui varie d'une photo,
//    d'une annonce ou d'une republication à l'autre (ce module n'appelle jamais Math.random ; l'audit le vérifie).
// ⚠️ CLAUDE.md §2.9 : tout se fait dans le navigateur (toile 2D) — aucun serveur, aucune IA, aucun service payant.
// ⚠️ Éteint par défaut ; un réglage par compte vendeur (`comptes[uid]`), rangé dans la ligne `vrm_reglages_auto`
//    (synchronisée : l'app et chaque navigateur lisent le même).
// ⚠️ Une republication relit les photos de l'annonce EN LIGNE, qui portent déjà le filigrane posé à la publication
//    d'avant : `fvDejaPose` le reconnaît (corrélation avec le motif attendu, à la même place) et il n'est PAS reposé —
//    jamais deux filigranes l'un sur l'autre.
//
// UNE SEULE RÈGLE : ce fichier est recopié TEL QUEL dans l'extension (background.js pour l'envoi, vrm-filigrane.js pour
// l'aperçu du panneau) par `node scripts/audit-filigrane-visible.cjs --recopie` ; l'audit refuse une copie qui dérive.
// Module PUR pour les calculs ; les fonctions de toile prennent un contexte 2D (OffscreenCanvas ou <canvas>).
// ══════════════════════════════════════════════════════════════════════════════

export const FV_CLE = 'vrm_filigrane_visible';
export const FV_POSITIONS = Object.freeze(['haut-gauche', 'haut-droite', 'centre', 'bas-gauche', 'bas-droite']);
export const FV_COULEURS = Object.freeze({ blanc: '#FFFFFF', noir: '#111111' });
export const FV_BORNES = Object.freeze({ opacite: [20, 100], taille: [4, 30] });
export const FV_TEXTE_MAX = 40;
// Le logo : une image PNG / JPEG / WebP en `data:`, réduite à FV_LOGO_COTE px au plus par le panneau avant d'être rangée. Il vit
// dans la ligne `vrm_reglages_auto` que chaque moteur relit : il reste LÉGER (60 000 caractères au plus, ~45 Ko).
export const FV_LOGO_MAX = 60000;
export const FV_LOGO_COTE = 256;
export const FV_DEFAUT = Object.freeze({ actif: false, texte: '', logo: '', position: 'bas-droite', opacite: 70, taille: 10, couleur: 'blanc' });
// La police : celle du système, en gras (la même dans le panneau et dans le fond : ils tournent dans le même Chrome).
export const FV_POLICE = ['700 {px}px system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'].join(', ');
// Au-dessus de ce seuil de corrélation (passe-haut), le filigrane est déjà sur la photo. Mesuré le 30 déc. (scripts/bancs/
// filigrane-visible.cjs) : 100 photos sans lui ≤ 0,07 ; avec lui, relues puis réduites et réencodées comme Vinted ≥ 0,68.
export const FV_SEUIL_DEJA = 0.4;

const str = (v) => String(v == null ? '' : v);
const RE_LOGO = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const borne = (v, [a, b], d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };

// UN réglage, toujours complet et sûr (un champ illisible prend le défaut ; « actif » n'est vrai que s'il l'a posé).
export function fvNormalise(brut) {
  const o = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {};
  const texte = str(o.texte).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, FV_TEXTE_MAX);
  const logo = typeof o.logo === 'string' && o.logo.length <= FV_LOGO_MAX && RE_LOGO.test(o.logo) ? o.logo : '';
  return {
    actif: o.actif === true,
    texte,
    logo,
    position: FV_POSITIONS.includes(o.position) ? o.position : FV_DEFAUT.position,
    opacite: borne(o.opacite, FV_BORNES.opacite, FV_DEFAUT.opacite),
    taille: borne(o.taille, FV_BORNES.taille, FV_DEFAUT.taille),
    couleur: Object.prototype.hasOwnProperty.call(FV_COULEURS, o.couleur) ? o.couleur : FV_DEFAUT.couleur,
  };
}
// Le réglage d'UN compte vendeur (absent ⇒ le défaut : éteint).
export function fvDe(regle, uid) {
  const c = regle && typeof regle === 'object' && regle.comptes && typeof regle.comptes === 'object' ? regle.comptes[str(uid)] : null;
  return fvNormalise(c);
}
// La règle entière avec le réglage de CE compte remplacé (les autres comptes ne bougent pas).
export function fvPoser(regle, uid, reglage, at = 0) {
  const u = str(uid).trim();
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(u)) return null;
  const comptes = {};
  const avant = regle && typeof regle === 'object' && regle.comptes && typeof regle.comptes === 'object' ? regle.comptes : {};
  for (const k of Object.keys(avant)) if (/^[A-Za-z0-9_-]{1,40}$/.test(k)) comptes[k] = Object.assign(fvNormalise(avant[k]), Number(avant[k] && avant[k].at) > 0 ? { at: Number(avant[k].at) } : {});
  comptes[u] = Object.assign(fvNormalise(reglage), Number(at) > 0 ? { at: Number(at) } : {});
  return { v: 1, comptes };
}
// Posé sur les photos ? Allumé ET quelque chose à poser.
export const fvVisible = (r) => !!(r && r.actif === true && (str(r.texte).trim() || str(r.logo)));
// Ce qui se voit : deux réglages au même rendu ont la même signature (l'aperçu et le mémo s'en servent).
export const fvSignature = (r) => { const n = fvNormalise(r); return fvVisible(n) ? JSON.stringify([n.texte, n.logo.length, n.logo.slice(-48), n.position, n.opacite, n.taille, n.couleur]) : ''; };

// LA PLACE de chaque élément sur une photo W × H — proportionnelle au petit côté, donc la même sur toutes les photos
// (une photo deux fois plus grande a un filigrane deux fois plus grand, au même endroit).
//   `logoW`, `logoH` : les dimensions du logo (0 = pas de logo) ; `texteW100` : la largeur du texte mesurée à 100 px.
export function fvDisposition(W, H, reglage, { logoW = 0, logoH = 0, texteW100 = 0 } = {}) {
  const r = fvNormalise(reglage);
  const w0 = Math.max(1, Math.round(Number(W) || 0)), h0 = Math.max(1, Math.round(Number(H) || 0));
  const court = Math.min(w0, h0);
  const marge = Math.round(court * 0.035);
  let haut = Math.max(8, court * r.taille / 100);
  const avecLogo = !!(r.logo && logoW > 0 && logoH > 0), avecTexte = !!(r.texte && texteW100 > 0);
  if (!avecLogo && !avecTexte) return null;
  const mesure = (h) => {
    const px = h * 0.62, lw = avecLogo ? h * (logoW / logoH) : 0, tw = avecTexte ? texteW100 * px / 100 : 0, gap = avecLogo && avecTexte ? h * 0.28 : 0;
    return { px, lw, tw, gap, w: lw + gap + tw };
  };
  let m = mesure(haut);
  const place = w0 - 2 * marge;
  if (m.w > place) { haut = haut * place / m.w; m = mesure(haut); }
  const bw = m.w, bh = avecLogo ? haut : m.px * 1.25;
  const gauche = /gauche/.test(r.position), droite = /droite/.test(r.position), enHaut = /^haut/.test(r.position);
  const x = gauche ? marge : droite ? w0 - marge - bw : (w0 - bw) / 2;
  const y = r.position === 'centre' ? (h0 - bh) / 2 : enHaut ? marge : h0 - marge - bh;
  const arr = (v) => Math.round(v * 100) / 100;
  return {
    x: arr(x), y: arr(y), w: arr(bw), h: arr(bh), marge,
    logo: avecLogo ? { x: arr(x), y: arr(y + (bh - haut) / 2), w: arr(m.lw), h: arr(haut) } : null,
    texte: avecTexte ? { x: arr(x + m.lw + m.gap), y: arr(y + bh / 2), px: Math.max(6, Math.round(m.px)), w: arr(m.tw) } : null,
    ombre: Math.max(1, Math.round(m.px * 0.1)),
  };
}
// La zone à examiner pour `fvDejaPose` : la boîte et son ombre, bornée à la photo.
export function fvZone(d, W, H) {
  if (!d) return null;
  const p = d.ombre * 4 + 2;   // l'ombre portée (flou + décalage) déborde de la boîte : elle est examinée aussi
  const x0 = Math.max(0, Math.floor(d.x - p)), y0 = Math.max(0, Math.floor(d.y - p));
  const x1 = Math.min(W, Math.ceil(d.x + d.w + p)), y1 = Math.min(H, Math.ceil(d.y + d.h + p));
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

// DESSINER sur un contexte 2D (la photo y est déjà). `logo` : une image prête (ImageBitmap, <img>, toile) ou null.
// Rend la disposition utilisée, ou null (rien à poser). Toujours le même geste : aucun hasard.
export function fvDessiner(ctx, W, H, reglage, { logo = null } = {}) {
  const r = fvNormalise(reglage);
  if (!ctx || !fvVisible(r)) return null;
  const lw = logo && r.logo ? Number(logo.width) || 0 : 0, lh = logo && r.logo ? Number(logo.height) || 0 : 0;
  let tw100 = 0;
  ctx.save();
  if (r.texte) { ctx.font = FV_POLICE.replace('{px}', '100'); tw100 = ctx.measureText(r.texte).width || 0; }
  const d = fvDisposition(W, H, r, { logoW: lw, logoH: lh, texteW100: tw100 });
  if (!d) { ctx.restore(); return null; }
  ctx.globalAlpha = r.opacite / 100;
  try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; } catch (_) {}
  const sombre = r.couleur === 'noir';
  ctx.shadowColor = sombre ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = d.ombre * 2; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = Math.max(0, Math.round(d.ombre / 2));
  if (d.logo) ctx.drawImage(logo, d.logo.x, d.logo.y, d.logo.w, d.logo.h);
  if (d.texte) {
    ctx.font = FV_POLICE.replace('{px}', String(d.texte.px));
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = FV_COULEURS[r.couleur];
    ctx.fillText(r.texte, d.texte.x, d.texte.y);
  }
  ctx.restore();
  return d;
}

// DÉJÀ POSÉ ? La corrélation (Pearson) entre la luminance observée dans la zone et le MOTIF attendu (le filigrane seul,
// dessiné sur un gris moyen). Une photo qui porte déjà CE filigrane, à CETTE place, ressort au-dessus de FV_SEUIL_DEJA ;
// une photo sans lui reste près de 0. `obs`, `motif` : octets RGBA de la zone (mêmes dimensions).
// Avec `w`, `h` (et `rayon`) : les deux luminances passent d'abord par un PASSE-HAUT (moins leur moyenne locale, boîte de
// 2·rayon+1) — le fond de la photo (dégradés, formes) ne dilue plus la mesure ; seuls les traits du filigrane comptent.
const lum = (t, n) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i << 2; o[i] = 0.299 * t[k] + 0.587 * t[k + 1] + 0.114 * t[k + 2]; } return o; };
function passeHaut(v, w, h, r) {
  const W1 = w + 1, I = new Float64Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let ligne = 0; for (let x = 0; x < w; x++) { ligne += v[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + ligne; } }
  const o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const somme = I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0];
      o[y * w + x] = v[y * w + x] - somme / ((y1 - y0) * (x1 - x0));
    }
  }
  return o;
}
export function fvCorrelation(obs, motif, w = 0, h = 0, rayon = 0) {
  const n = Math.min(obs ? obs.length : 0, motif ? motif.length : 0) >> 2;
  if (n < 16) return 0;
  let A = lum(obs, n), B = lum(motif, n);
  if (w > 0 && h > 0 && w * h === n && rayon > 0) { A = passeHaut(A, w, h, rayon); B = passeHaut(B, w, h, rayon); }
  let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (let i = 0; i < n; i++) { const a = A[i], b = B[i]; sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b; }
  const va = saa - sa * sa / n, vb = sbb - sb * sb / n;
  if (!(va > 1e-6) || !(vb > 1e-6)) return 0;
  return (sab - sa * sb / n) / Math.sqrt(va * vb);
}
// Le rayon du passe-haut : un peu plus que l'épaisseur d'un trait du filigrane (proportionnel à sa taille).
export const fvRayon = (d) => (d ? Math.max(2, Math.round((d.texte ? d.texte.px : d.h) * 0.22)) : 2);

// ── Les gestes de toile (OffscreenCanvas : le fond de l'extension, le panneau, le banc) ──────────────────────────────
// PRÉPARER une fois par série : le réglage et son logo décodé. Rend null si rien ne se poserait (éteint, vide, ou logo
// seul illisible) ; un logo illisible à côté d'un texte ⇒ le texte seul (`logoKo: true`, dit par l'appelant).
export async function fvPreparer(reglage) {
  const r = fvNormalise(reglage);
  if (!fvVisible(r)) return null;
  let logo = null, logoKo = false;
  if (r.logo) {
    try { const b = await (await fetch(r.logo)).blob(); logo = await createImageBitmap(b); } catch (_) { logo = null; logoKo = true; }
  }
  const eff = logo ? r : Object.assign({}, r, { logo: '' });
  if (!fvVisible(eff)) return null;
  return { r: eff, logo, logoKo, signature: fvSignature(eff) };
}
// POSER sur le contexte d'une photo W × H déjà dessinée : regarde d'abord si CE filigrane y est déjà (republication) ;
// sinon le dessine. Rend { pose: true, score } · { pose: false, deja: true, score } · { pose: false } (rien à poser).
export function fvPoserSurToile(ctx, W, H, prep, { verifier = true } = {}) {
  if (!ctx || !prep || !fvVisible(prep.r)) return { pose: false };
  let score = null;
  if (verifier && typeof OffscreenCanvas === 'function') {
    try {
      const m = new OffscreenCanvas(W, H), mx = m.getContext('2d');
      mx.fillStyle = 'rgb(128,128,128)'; mx.fillRect(0, 0, W, H);
      const d = fvDessiner(mx, W, H, prep.r, { logo: prep.logo });
      const z = fvZone(d, W, H);
      if (z) {
        score = fvCorrelation(ctx.getImageData(z.x, z.y, z.w, z.h).data, mx.getImageData(z.x, z.y, z.w, z.h).data, z.w, z.h, fvRayon(d));
        if (score >= FV_SEUIL_DEJA) return { pose: false, deja: true, score: Math.round(score * 1000) / 1000 };
      }
    } catch (_) { /* une toile illisible (teintée) : on pose, comme sans vérification */ }
  }
  const d = fvDessiner(ctx, W, H, prep.r, { logo: prep.logo });
  return d ? { pose: true, score: score == null ? null : Math.round(score * 1000) / 1000 } : { pose: false };
}
