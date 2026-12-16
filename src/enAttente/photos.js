// ── LES PHOTOS D'UN ARTICLE EN ATTENTE (29 nov., lot en-attente) ─────────────────────────────────────────────────────
// Il dépose TOUTES les photos d'un coup (sélection multiple de la pellicule ou du disque). Pour chacune, dans le
// navigateur, sans IA ni serveur (§2.9) :
//   · une copie au plus 1200 px de côté, JPEG 0,84 (la ligne studio de SON N° les garde, 12 au plus) ;
//   · son EMPREINTE perceptuelle (src/photoEmpreinte.js), calculée sur l'image AVANT la marque : la proposition
//     « C'est celle-ci ? » la compare à l'empreinte des photos de l'annonce (jamais une identité) ;
//   · « Marquer mes photos » allumé (son choix, éteint par défaut) : un filigrane INVISIBLE qui porte le N° et sa somme
//     de contrôle (src/enAttente/filigrane.js). C'est une RÉFÉRENCE qu'il pose lui-même sur SES paires (comme la
//     référence Leboncoin), PAS un maquillage anti-doublon (refusé, §3) : la même marque sur toutes les photos de la
//     paire, différente d'une paire à l'autre seulement parce qu'elle porte son N°.
// La robustesse est MESURÉE par `scripts/bancs/en-attente-filigrane.cjs` (recompression 60–80 %, 800 / 1200 px, recadrage
// carré et 4:5) : une marque LUE est une identité, une marque pas lue ne dit rien (jamais devinée).
import { empreinteDepuisPixels, COTE_EMPREINTE } from '../photoEmpreinte.js';
import { poserFiligrane, lireFiligrane, grisNorme, numeroPortable } from './filigrane.js';
import { poserMarqueCle, lireMarqueCle, cleValide, idValide } from './filigraneCle.js';
import { preparerAuto } from './autoPhoto.js';   // (2 déc., attente-photos) la préparation automatique prudente   // (1er déc.) la marque À CLÉ du vendeur

export const COTE_MAX = 1200;
export const QUALITE = 0.84;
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

// La marque : le filigrane INVISIBLE de src/enAttente/filigrane.js (le N° + sa somme de contrôle), posé sur les pixels.
export function poserMarque(cv, numero) {
  try {
    const g = cv.getContext('2d', { willReadFrequently: true });
    const d = g.getImageData(0, 0, cv.width, cv.height);
    if (!poserFiligrane(d.data, cv.width, cv.height, numero)) return false;
    g.putImageData(d, 0, 0);
    return true;
  } catch (_) { return false; }
}

// Prépare UNE photo : { img (dataURL JPEG), empreinte } ou null (illisible).
export async function preparerPhoto(fichier, { numero = '', marquer = false, auto: auto0 = false } = {}) {
  let src; try { src = await sourceDe(fichier); } catch (_) { return null; }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  if (!w0 || !h0) return null;
  const k = Math.min(1, COTE_MAX / Math.max(w0, h0));
  const cv = document.createElement('canvas'); cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height);
  try { if (src.close) src.close(); } catch (_) {}
  const empreinte = empreinteCanvas(cv);
  // (2 déc., attente-photos) `auto` : la préparation automatique PRUDENTE (src/enAttente/autoPhoto.js : la lumière, gardée par ses
  // mesures) ; rend alors `original` (la photo mise au format, sans retouche) quand elle a changé quelque chose.
  let preparee = null, auto = null;
  if (auto0) {
    try {
      const g = cv.getContext('2d', { willReadFrequently: true });
      const r = preparerAuto(g.getImageData(0, 0, cv.width, cv.height));
      auto = { raison: r.raison, ...(r.mesure ? { ssim: Math.round(r.mesure.ssim * 1000) / 1000, clip: r.mesure.clipNeuf } : {}), ...(r.gain ? { gain: Math.round(r.gain * 100) / 100 } : {}) };
      if (r.change) { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; c2.getContext('2d').putImageData(new ImageData(r.image.data, cv.width, cv.height), 0, 0); preparee = c2; }
    } catch (_) { preparee = null; auto = { raison: 'navigateur' }; }
  }
  const marquee = marquer && numero ? poserMarque(cv, numero) : false;
  const img = cv.toDataURL('image/jpeg', QUALITE);
  if (!/^data:image\/jpeg/.test(img)) return null;
  if (preparee) { const ip = preparee.toDataURL('image/jpeg', QUALITE); if (/^data:image\/jpeg/.test(ip)) return { img: ip, original: img, empreinte, marquee, auto }; }
  return { img, empreinte, marquee, ...(auto ? { auto } : {}) };
}

// Pose la marque sur des photos DÉJÀ préparées (le N° n'est connu qu'après la réservation). Une photo qui ne peut
// pas être marquée (N° à lettres, image illisible) reste telle quelle : `marquees` n'est alors pas posé.
export async function marquerPhotos(imgs, { numero }) {
  if (numeroPortable(numero) == null) return null;
  const out = [];
  for (const src of imgs) {
    const im = await chargerImage(src);
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    cv.getContext('2d').drawImage(im, 0, 0);
    if (!poserMarque(cv, numero)) return null;
    out.push(cv.toDataURL('image/jpeg', QUALITE));
  }
  return out;
}

// (1er déc., etagere-a-poster) Pose la marque À CLÉ (src/enAttente/filigraneCle.js) : la clé du vendeur, l'identifiant opaque
// du dossier. Rend les nouvelles photos (JPEG du même encodeur, même qualité que les photos non marquées) ou null.
// (16 déc., filigrane-irregulier) La pose (version 3, ~0,2 s par photo, ~1 s sur un téléphone lent) part dans un Web Worker
// (src/republierMainTravail.js, son geste 'marquer', inchangé) : l'écran ne gèle jamais ; sans Worker, la même règle ici,
// entre deux photos (l'écran respire).
let _travailCle = null; let _travailCleN = 0; const _attentesCle = new Map();
function travailCle() {
  if (_travailCle !== null) return _travailCle;
  try {
    if (typeof Worker !== 'function' || typeof OffscreenCanvas === 'undefined') { _travailCle = false; return _travailCle; }
    _travailCle = new Worker(new URL('../republierMainTravail.js', import.meta.url), { type: 'module' });
    _travailCle.onmessage = (e) => { const r = e.data || {}; const f = _attentesCle.get(r.n); if (f) { _attentesCle.delete(r.n); f(r); } };
    _travailCle.onerror = () => { for (const f of _attentesCle.values()) f({ ok: false, erreur: 'worker' }); _attentesCle.clear(); _travailCle = false; };
  } catch (_) { _travailCle = false; }
  return _travailCle;
}
async function poserCleHorsEcran(data, w, h, cle, id) {
  const t = travailCle();
  if (t) {
    const r = await new Promise((ok) => { const n = ++_travailCleN; _attentesCle.set(n, ok);
      try { t.postMessage({ op: 'marquer', rgba: data.buffer.slice(0), w, h, cle, id, n }); } catch (_) { _attentesCle.delete(n); ok(null); } });
    if (r && r.ok && r.rgba) { data.set(new Uint8ClampedArray(r.rgba)); return true; }
    if (r && r.ok === false && r.erreur !== 'worker') return false;
  }
  await new Promise((r) => setTimeout(r, 0));
  return poserMarqueCle(data, w, h, { cle, id });
}
export async function marquerPhotosCle(imgs, { cle, id }) {
  if (!cleValide(cle) || !idValide(Number(id))) return null;
  const out = [];
  for (const src of imgs) {
    const im = await chargerImage(src);
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height);
    if (!await poserCleHorsEcran(d.data, cv.width, cv.height, cle, Number(id))) return null;
    g.putImageData(d, 0, 0);
    out.push(cv.toDataURL('image/jpeg', QUALITE));
  }
  return out;
}
// LIRE la marque à clé d'une image : { etat: 'lu', id } · { etat: 'rien' } · null (illisible).
export async function lireMarqueCleImage(source, cle) {
  try {
    const im = typeof source === 'string' ? await chargerImage(source) : await sourceDe(source);
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0);
    return lireMarqueCle(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, w, h, cle);
  } catch (_) { return null; }
}

// LIRE la marque d'une image (dataURL, Blob, canvas) : { etat: 'lu', numero } · { etat: 'rien' } · null (illisible).
export async function lireMarque(source) {
  try {
    const im = typeof source === 'string' ? await chargerImage(source) : source && source.getContext ? source : await sourceDe(source);
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const cv = im.getContext ? im : (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0); return c; })();
    const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
    const n = grisNorme(d.data, w, h);
    return lireFiligrane(n.gris, n.w, n.h);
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

// (11 déc., lot studio-photo-11dec) LE REGISTRE des photos d'un dossier (src/atelier/reconnaissance.js) : pour chaque photo
// FINALE (celle écrite dans le dossier, filigranée), le SHA-256 de ses octets exacts et son empreinte perceptuelle. Rien d'autre
// (ni l'image, ni un pixel). Une photo illisible garde ce qu'on a pu calculer ; aucune n'est inventée.
export async function registrePhotos(imgs, ids) {
  const { entreeRegistre } = await import('../atelier/reconnaissance.js');
  const out = [];
  for (let i = 0; i < (imgs || []).length; i++) {
    let octets = '', empreinte = '';
    try {
      const b = await (await fetch(imgs[i])).arrayBuffer();
      const h = await crypto.subtle.digest('SHA-256', b);
      octets = Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, '0')).join('');
    } catch (_) { octets = ''; }
    try { const im = await chargerImage(imgs[i]); const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); empreinte = empreinteCanvas(cv) || ''; } catch (_) { empreinte = ''; }
    const e = entreeRegistre({ id: ids && ids[i] ? ids[i] : String(i), octets, empreinte });
    if (e) out.push(e);
  }
  return out;
}
