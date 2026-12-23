// ── LE DÉTOURAGE DU STUDIO : SON CHOIX, SON FOND, LES BORDS (18 déc., sans-cle-detourage) ──────────────────────────
// Julien (18 déc.) : « si ça demande encore une clé, on l'enlève » — l'ancien détourage par un service payant (avec la
// clé du vendeur) est RETIRÉ ; tout se fait ICI, dans le navigateur (src/studioPhoto.js `detourerLocal`), photo jamais
// envoyée. Puis : « un tuto clair, net et précis quand la personne fait ses photos ; à la fin elle CHOISIT si elle
// veut détourer », « le fond personnalisable : couleurs prêtes, couleur libre, SA propre image », « quelque chose de
// parfait ». Ce module porte :
//   · LE RÉGLAGE (une ligne `vrm_studio_detourage`, à SON nom, comparer-et-échanger) : `choix` 'oui' | 'non' | null
//     (pas encore choisi : le tuto le demande), `fond` ({ type: 'couleur', couleur } | { type: 'image' }), `image` (SON
//     fond importé, redimensionné ICI, ≤ FOND_IMAGE_COTE px, jamais envoyé à un tiers), `ombre`, `tutoVu` ;
//   · LA FAMILLE de l'article (une PROPOSITION tirée du titre, qu'il change d'un toucher) et SES angles conseillés ;
//   · LE RENDU : bords affinés (masque resserré, couleurs du fond d'origine retirées des bords — plus de halo) puis
//     l'article posé sur SON fond, ombre douce au choix, en JPEG. L'original reste TOUJOURS à côté (`img`).
// Aucun appel réseau dans ce module (l'écriture du réglage passe par `base`, celle de l'app).
import { modifierLigneCas } from './ligneCas.js';

export const ID_REGLAGE = 'vrm_studio_detourage';
export const FOND_IMAGE_COTE = 1600;            // le plus grand côté d'un fond importé (JPEG ~ 200 à 400 Ko)
export const FOND_IMAGE_QUALITE = 0.85;
// Les fonds prêts : des neutres (aucun orange, aucun violet — CLAUDE.md §3 Palette). Le blanc d'abord (Vestiaire, eBay).
export const FONDS_PRETS = Object.freeze([
  { cle: 'blanc', couleur: '#FFFFFF' },
  { cle: 'grisClair', couleur: '#EEEFF1' },
  { cle: 'perle', couleur: '#DADCE0' },
  { cle: 'lin', couleur: '#EFEAE2' },
  { cle: 'ardoise', couleur: '#3D4B5B' },
  { cle: 'nuit', couleur: '#17171A' },
]);
export const REGLAGE_DEFAUT = Object.freeze({ choix: null, fond: { type: 'couleur', couleur: '#FFFFFF' }, image: null, ombre: true, tutoVu: null });
const HEX = /^#[0-9a-f]{6}$/i;
const IMG_FOND = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

// Un réglage lu est NETTOYÉ : un champ illisible reprend le défaut (jamais une couleur ou une image inventée).
export function reglageNet(d) {
  const x = d && typeof d === 'object' ? d : {};
  const image = typeof x.image === 'string' && IMG_FOND.test(x.image) ? x.image : null;
  let fond = { ...REGLAGE_DEFAUT.fond };
  if (x.fond && x.fond.type === 'image' && image) fond = { type: 'image' };
  else if (x.fond && x.fond.type === 'couleur' && HEX.test(String(x.fond.couleur || ''))) fond = { type: 'couleur', couleur: String(x.fond.couleur).toUpperCase() };
  return {
    choix: x.choix === 'oui' || x.choix === 'non' ? x.choix : null,
    fond, image,
    ombre: x.ombre !== false,
    tutoVu: typeof x.tutoVu === 'string' ? x.tutoVu : null,
  };
}
// La description rangée avec chaque photo détourée (`detoureFond`) : sans l'image (elle vit dans le réglage).
export const descriptionFond = (r) => (r.fond.type === 'image' ? { type: 'image', ombre: !!r.ombre } : { type: 'couleur', couleur: r.fond.couleur, ombre: !!r.ombre });

// ── Lecture / écriture (trois états : undefined en cours · null pas su · objet lu) ──
export async function lireReglage(base) {
  try {
    const r = await fetch(`${base.url}/rest/v1/app_data?id=eq.${encodeURIComponent(ID_REGLAGE)}&select=data`, { headers: base.auth(), cache: 'no-store' });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    return reglageNet(rows[0] && rows[0].data);
  } catch (_) { return null; }
}
// `changer(reglageLu)` rend le nouveau réglage (partiel accepté). Une lecture ratée n'écrit RIEN (§5).
export async function modifierReglage(base, changer) {
  let apres = null;
  const res = await modifierLigneCas({ base: base.url, id: ID_REGLAGE, entetes: (x) => base.auth(x), estampille: (o) => base.withOwner(o),
    modifier: (actuel) => {
      const lu = reglageNet(actuel);
      const n = reglageNet({ ...lu, ...(changer(lu) || {}) });
      apres = n;
      return { ...(actuel || {}), ...n, majAt: new Date().toISOString() };
    } });
  if (!res || !res.ok) return { ok: false, raison: res && res.raison === 'lecture' ? 'lecture' : 'ecriture' };
  return { ok: true, reglage: apres };
}

// ── La famille de l'article : une PROPOSITION (le titre), qu'il change d'un toucher ──
export const FAMILLES = Object.freeze(['chaussures', 'vetements', 'sacs', 'bijoux', 'accessoires']);
const MOTS_FAMILLE = [
  ['sacs', /\b(sac|sacoche|pochette|cabas|besace|tote|bag|handbag|clutch|portefeuille|wallet|neverfull|speedy|birkin|kelly|cartable|banane)\b/i],
  ['bijoux', /\b(montre|watch|bracelet|collier|bague|boucles?|pendentif|cha[iî]ne|bijou|rolex|omega|cartier)\b/i],
  ['chaussures', /\b(basket|baskets|sneakers?|chaussures?|boots?|bottes?|bottines?|escarpins?|mocassins?|sandales?|derby|jordan|dunk|yeezy|air ?max|air ?force|new ?balance|asics|vans|converse|salomon|claquettes?|tongs?)\b/i],
  ['accessoires', /\b(casquette|bonnet|chapeau|[ée]charpe|foulard|ceinture|lunettes|gants?|cravate|porte-?cl[ée]s)\b/i],
  ['vetements', /\b(t-?shirt|tee|pull|sweat|hoodie|veste|manteau|doudoune|jean|jeans|pantalon|short|robe|jupe|chemise|polo|blouson|parka|gilet|cardigan|top|body|ensemble|survêtement|jogging|blazer|costume)\b/i],
];
export function familleStudio(titre) {
  const t = String(titre || '');
  for (const [f, re] of MOTS_FAMILLE) if (re.test(t)) return f;
  return 'vetements';
}
// Les angles conseillés, par famille (les listes de Vestiaire Collective relues — src/photosVestiaire.js — et les guides
// de vente) : chaque clé a son libellé court et son dessin (`tuto.angle.{cle}`).
export const ANGLES = Object.freeze({
  chaussures: ['profil', 'face', 'dos', 'semelle', 'dessus', 'etiquette', 'defauts'],
  vetements: ['face', 'dos', 'etiquette', 'matiere', 'detail', 'defauts'],
  sacs: ['face', 'dos', 'dessous', 'interieur', 'serie', 'detail', 'defauts'],
  bijoux: ['face', 'dos', 'fermoir', 'poincon', 'serie', 'defauts'],
  accessoires: ['face', 'dos', 'etiquette', 'detail', 'defauts'],
});

// ── Le rendu (canvas) ────────────────────────────────────────────────────────────────────────────
// Flou par boîte, séparable, sur un plan Float32 (sommes glissantes : O(n) quel que soit le rayon).
export function flouBoite(src, w, h, r) {
  if (!(r >= 1)) return Float32Array.from(src);
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let s = 0; const o = y * w;
    for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[o + x] = s / (2 * r + 1);
      s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s / (2 * r + 1);
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}
const flou3 = (p, w, h, r) => flouBoite(flouBoite(flouBoite(p, w, h, r), w, h, r), w, h, r);   // ≈ gaussien

// Le masque resserré : les voiles faibles du fond tombent, le bord reste lissé (pas d'escalier).
export function resserrer(a, bas = 0.1, haut = 0.9) {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const t = Math.min(1, Math.max(0, (a[i] - bas) / (haut - bas)));
    out[i] = t * t * (3 - 2 * t);
  }
  return out;
}

// LES BORDS PROPRES : sur la frange (alpha < 0,98), la couleur est celle de l'ARTICLE voisin, pas celle de l'ancien
// fond (le halo gris ou beige autour d'une chaussure posée sur du carrelage). `rgb` Uint8ClampedArray RGBA, `a` Float32.
export function couleursSansHalo(rgb, a, w, h) {
  const n = w * h, r = Math.max(2, Math.round(Math.max(w, h) / 220));
  const poids = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = a[i] >= 0.98 ? 1 : a[i] > 0.6 ? (a[i] - 0.6) / 0.38 * 0.5 : 0; poids[i] = v; }
  const pf = flou3(poids, w, h, r);
  const out = new Uint8ClampedArray(rgb.length);
  const canal = new Float32Array(n);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) canal[i] = rgb[i * 4 + c] * poids[i];
    const cf = flou3(canal, w, h, r);
    for (let i = 0; i < n; i++) {
      const garde = a[i] >= 0.98 || pf[i] < 1e-3 ? rgb[i * 4 + c] : cf[i] / pf[i];
      out[i * 4 + c] = garde;
    }
  }
  for (let i = 0; i < n; i++) out[i * 4 + 3] = 255;
  return out;
}

// L'ombre douce SOUS l'article : le masque flouté, décalé vers le bas, aplati (un contact, pas un double).
export function ombreDouce(a, w, h) {
  const r = Math.max(3, Math.round(Math.max(w, h) / 70));
  const dy = Math.round(h / 90);
  const dec = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const ys = y - dy; if (ys < 0) continue;
    for (let x = 0; x < w; x++) dec[y * w + x] = a[ys * w + x];
  }
  return flou3(dec, w, h, r);
}

// Pose l'article sur le fond. `fondRgb` : RGBA w×h (couleur unie ou image) ; rend un RGBA.
export function composer(rgbPropre, a, fondRgb, w, h, { ombre = true, forceOmbre = 0.32 } = {}) {
  const out = new Uint8ClampedArray(w * h * 4);
  const om = ombre ? ombreDouce(a, w, h) : null;
  for (let i = 0; i < w * h; i++) {
    const al = a[i];
    const assombri = om ? 1 - forceOmbre * om[i] * (1 - al) : 1;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = rgbPropre[i * 4 + c] * al + fondRgb[i * 4 + c] * assombri * (1 - al);
    out[i * 4 + 3] = 255;
  }
  return out;
}

export const chargerImage = (src) => new Promise((ok, ko) => {
  const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('image illisible')); im.src = src;
});

// Le fond, en RGBA w×h : une couleur, ou SON image posée « en couverture » (recadrée au centre, jamais déformée).
export async function pixelsFond(reglage, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  if (reglage.fond.type === 'image' && reglage.image) {
    const im = await chargerImage(reglage.image);
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    cx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    cx.fillStyle = reglage.fond.type === 'couleur' ? reglage.fond.couleur : '#FFFFFF';
    cx.fillRect(0, 0, w, h);
  }
  return cx.getImageData(0, 0, w, h).data;
}

// SON fond importé : lu ICI, redimensionné (≤ FOND_IMAGE_COTE), rendu en JPEG. Rien ne part ailleurs.
export async function preparerFondImage(file) {
  if (!file || !/^image\//.test(String(file.type || 'image/'))) return null;
  const url = URL.createObjectURL(file);
  try {
    const im = await chargerImage(url);
    const k = Math.min(1, FOND_IMAGE_COTE / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(im, 0, 0, w, h);
    const d = cv.toDataURL('image/jpeg', FOND_IMAGE_QUALITE);
    return IMG_FOND.test(d) ? d : null;
  } catch (_) { return null; } finally { URL.revokeObjectURL(url); }
}

// Le rendu complet, à partir d'une photo d'origine et de son masque (Float32, w×h, 0..1). Rend un JPEG (dataURL).
export async function rendreSurFond(im, masque, w, h, reglage, { qualite = 0.9 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0, w, h);
  const src = cx.getImageData(0, 0, w, h);
  const a = resserrer(masque);
  const propre = couleursSansHalo(src.data, a, w, h);
  const fond = await pixelsFond(reglage, w, h);
  const out = composer(propre, a, fond, w, h, { ombre: reglage.ombre });
  src.data.set(out);
  cx.putImageData(src, 0, 0);
  const d = cv.toDataURL('image/jpeg', qualite);
  return /^data:image\/jpeg/.test(d) ? d : null;
}
