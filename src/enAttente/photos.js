// ── LES PHOTOS D'UN ARTICLE EN ATTENTE (29 nov., lot en-attente) ─────────────────────────────────────────────────────
// Il dépose TOUTES les photos d'un coup (sélection multiple de la pellicule ou du disque). Pour chacune, dans le
// navigateur, sans IA ni serveur (§2.9) :
//   · une copie au plus 1200 px de côté, JPEG 0,84 (la ligne studio de SON N° les garde, 12 au plus) ;
//   · son EMPREINTE perceptuelle (src/photoEmpreinte.js), calculée sur l'image AVANT la marque : la proposition
//     « C'est celle-ci ? » la compare à l'empreinte des photos de l'annonce (jamais une identité) ;
//   · « Marquer mes photos » allumé (son choix, éteint par défaut) : un petit QR « VRM1:<id de la fiche> » posé dans le
//     coin bas-droit du CARRÉ CENTRAL de la photo (la zone qu'un recadrage carré ou 4:5 garde), sur un fond blanc
//     (zone de silence), avec « N°217 » en clair dessous. C'est une RÉFÉRENCE qu'il pose lui-même (comme la référence
//     Leboncoin), PAS un maquillage anti-doublon (refusé, §3) : la même marque sur toutes les photos de la paire.
// La robustesse est MESURÉE par `scripts/bancs/en-attente-marque.cjs` (recompression 60–80 %, 800 / 1200 px, recadrage
// carré et 4:5) : une marque LUE est une identité, une marque pas lue ne dit rien (jamais devinée).
import { empreinteDepuisPixels, COTE_EMPREINTE } from '../photoEmpreinte.js';

export const COTE_MAX = 1200;
export const QUALITE = 0.84;
// Le QR : un module ≥ 1,1 % du petit côté (≥ 3 px après une réduction à 800 px), zone de silence de 2 modules.
export const MODULE_PART = 0.011;
export const MARGE_PART = 0.035;

const chargerImage = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('image')); i.src = src; });
async function sourceDe(fichier) {
  if (typeof fichier === 'string') return chargerImage(fichier);
  if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(fichier); } catch (_) { /* repli Image */ } }
  const url = URL.createObjectURL(fichier);
  try { return await chargerImage(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
}

// L'empreinte d'un dessin (canvas), à la taille commune.
export function empreinteCanvas(cv) {
  try {
    const p = document.createElement('canvas'); p.width = COTE_EMPREINTE; p.height = COTE_EMPREINTE;
    const g = p.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, COTE_EMPREINTE, COTE_EMPREINTE);
    return empreinteDepuisPixels(g.getImageData(0, 0, COTE_EMPREINTE, COTE_EMPREINTE).data, COTE_EMPREINTE, COTE_EMPREINTE);
  } catch (_) { return null; }
}

// Pose la marque sur un canvas déjà dessiné. `qrcode` : la fabrique de qrcode-generator. Rend true si posée.
export function poserMarque(cv, code, numero, qrcode) {
  if (!cv || !code || typeof qrcode !== 'function') return false;
  const g = cv.getContext('2d');
  const w = cv.width, h = cv.height, cote = Math.min(w, h);
  const qr = qrcode(0, 'M'); qr.addData(code); qr.make();
  const n = qr.getModuleCount();
  const m = Math.max(3, Math.round(cote * MODULE_PART));
  const silence = 2 * m, taille = n * m + 2 * silence;
  const texteH = Math.max(12, Math.round(m * 2.6));
  // Le carré central : [x0, x0 + cote] × [y0, y0 + cote] ; la marque dans son coin bas-droit.
  const x0 = (w - cote) / 2, y0 = (h - cote) / 2, marge = Math.round(cote * MARGE_PART);
  const x = Math.round(x0 + cote - marge - taille), y = Math.round(y0 + cote - marge - taille - texteH);
  g.fillStyle = '#fff'; g.fillRect(x, y, taille, taille + texteH);
  g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(x + silence + c * m, y + silence + r * m, m, m);
  g.font = `600 ${Math.round(texteH * 0.72)}px -apple-system, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(numero ? `N°${numero}` : 'VRM', x + taille / 2, y + taille + texteH / 2 - 1);
  return true;
}

// Prépare UNE photo : { img (dataURL JPEG), empreinte } ou null (illisible).
export async function preparerPhoto(fichier, { code = '', numero = '', marquer = false, qrcode = null } = {}) {
  let src; try { src = await sourceDe(fichier); } catch (_) { return null; }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  if (!w0 || !h0) return null;
  const k = Math.min(1, COTE_MAX / Math.max(w0, h0));
  const cv = document.createElement('canvas'); cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height);
  try { if (src.close) src.close(); } catch (_) {}
  const empreinte = empreinteCanvas(cv);
  const marquee = marquer && code ? poserMarque(cv, code, numero, qrcode) : false;
  const img = cv.toDataURL('image/jpeg', QUALITE);
  return /^data:image\/jpeg/.test(img) ? { img, empreinte, marquee } : null;
}

// Pose la marque sur des photos DÉJÀ préparées (le N° n'est connu qu'après la réservation).
export async function marquerPhotos(imgs, { code, numero }) {
  const { default: qrcode } = await import('qrcode-generator');
  const out = [];
  for (const src of imgs) {
    try {
      const im = await chargerImage(src);
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      cv.getContext('2d').drawImage(im, 0, 0);
      poserMarque(cv, code, numero, qrcode);
      out.push(cv.toDataURL('image/jpeg', QUALITE));
    } catch (_) { out.push(src); }
  }
  return out;
}

// LIRE la marque d'une image (dataURL, Blob) : le code « VRM1:… » lu, ou '' (rien lu), ou null (image illisible).
export async function lireMarque(source) {
  try {
    const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source;
    const { lireQrDansCapture } = await import('../lireQrCapture.js');
    const vals = await lireQrDansCapture(blob);
    if (vals == null) return null;
    return (vals.find((v) => /^VRM1:[a-z0-9]{4,40}$/.test(v)) || '');
  } catch (_) { return null; }
}

// « Enregistrer les photos » : la feuille de partage du téléphone (iPhone : « Enregistrer N images »), sinon un
// téléchargement par photo. Rend 'partage' · 'telecharge' · 'annule' · null (rien pu faire).
export async function sortirPhotos(imgs, nom = 'vrm') {
  const fichiers = [];
  for (let i = 0; i < imgs.length; i++) { try { const b = await (await fetch(imgs[i])).blob(); fichiers.push(new File([b], `${nom}-${i + 1}.jpg`, { type: 'image/jpeg' })); } catch (_) {} }
  if (!fichiers.length) return null;
  try {
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: fichiers })) { await navigator.share({ files: fichiers }); return 'partage'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'annule'; }
  try {
    for (const f of fichiers) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    return 'telecharge';
  } catch (_) { return null; }
}
