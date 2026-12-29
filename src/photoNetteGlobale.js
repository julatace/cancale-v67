// ── TOUTE PHOTO D'ARTICLE NETTE, MÊME DANS UN <img> ORDINAIRE (29 déc., lot photos-nettes-29dec) ─────────────────────────────
// Julien : « les photos des articles que j'ai sont toutes floues ». `PhotoVinted` (App.jsx) et `usePhotoNette` (src/photoNette.js)
// prennent la bonne taille ; mais plus de soixante écrans montrent la photo d'un article dans un <img> ordinaire (le Stock :
// l'étagère, les meubles dessinés, l'article à ranger ; les cartes d'Annonces, eBay, Republier, Publier…), ou réduite d'office
// (`photoAssez`, une case supposée de 76 ou 90 pt qui en mesure 120 à l'ordinateur). Ceux-là gardaient l'adresse reçue, quelle
// que soit la taille de leur case.
// ICI, une fois pour toute la page : à chaque photo Vinted CHARGÉE (écoute `load` en capture sur le document), on mesure ce
// qu'elle occupe vraiment (rognée ou contenue, `besoinAffiche`) × les pixels réels par point de l'écran (`facteurEcran`). Si elle
// n'y suffit pas et que le registre connaît une plus grande taille du MÊME fichier (`photoPour` : une adresse LUE chez Vinted,
// jamais fabriquée), la plus grande est préchargée à côté, puis posée sur l'image — jamais un trou (la petite reste tant que la
// grande n'est pas là ; un échec ⇒ la petite reste). Quand le registre apprend plus tard une plus grande taille, les photos
// encore trop petites la reprennent (`ecouterTailles`).
// Rien ne saute : seule une image dont la case est fixée par la page (sa boîte ≠ sa taille naturelle) est changée — une image
// qui prend sa taille d'elle-même grandirait.
// Laissées à leur composant : les photos de `PhotoVinted` et `usePhotoNette` (`data-photo-geree`), qui font déjà ce travail.
// L'économiseur de données du téléphone : `photoPour` ne rend jamais plus grand (src/economieDonnees.js).
import { photoPour, largeurReelle, besoinAffiche, facteurEcran, ecouterTailles, noterPhotos } from './photoTaille.js';
import { economiseDonnees } from './economieDonnees.js';

const VINTED = /^https:\/\/(?:[a-z0-9-]+\.)*vinted\.net\//i;
// (29 déc.) eBay : la photo d'une annonce arrive en « GalleryURL » (…/s-l140.jpg, 140 px — api/ebay.js `photo`). eBay sert le
// MÊME fichier à des largeurs fixes, nommées dans le chemin (s-l64 … s-l1600), sans signature : la plus petite qui suffit.
const EBAY = /^(https:\/\/i\.ebayimg\.com\/(?:thumbs\/)?images\/g\/[A-Za-z0-9~_-]{4,64}\/s-l)(\d{2,4})(\.(?:jpe?g|png|webp)(?:\?[^#]*)?)$/i;
export const TAILLES_EBAY = Object.freeze([64, 140, 225, 300, 400, 500, 640, 960, 1600]);
export function ebayPour(url, besoin) {
  const m = EBAY.exec(String(url || '')); if (!m) return '';
  if (economiseDonnees()) return url;   // l'économiseur de données : jamais plus grand
  const w0 = Number(m[2]); if (!(besoin > w0)) return url;
  const w = TAILLES_EBAY.find((t) => t >= besoin && t > w0) || (TAILLES_EBAY[TAILLES_EBAY.length - 1] > w0 ? TAILLES_EBAY[TAILLES_EBAY.length - 1] : w0);
  return w === w0 ? url : m[1] + w + m[3];
}
const trop = new Set();          // les <img> encore trop petites pour leur case (reprises quand le registre apprend)
const essayees = new WeakMap();  // <img> → adresses déjà tentées (un échec ne se retente pas)
let pose = false;

function adresseDe(img) {
  const s = img.currentSrc || img.getAttribute('src') || '';
  return VINTED.test(s) || EBAY.test(s) ? s : '';
}

// Le besoin (px réels de large) de CETTE image dans SA case ; 0 = rien à juger (cachée, taille naturelle, pas chargée).
export function besoinImage(img) {
  if (!img || !(img.naturalWidth > 0) || typeof img.getBoundingClientRect !== 'function') return 0;
  const r = img.getBoundingClientRect();
  if (!(r.width >= 24) || !(r.height >= 24)) return 0;
  // Une image qui prend sa taille d'elle-même (boîte = taille naturelle) : la changer la ferait grandir — on n'y touche pas.
  if (Math.abs(r.width - img.naturalWidth) < 1 && Math.abs(r.height - img.naturalHeight) < 1) return 0;
  let fit = 'fill'; try { fit = getComputedStyle(img).objectFit || 'fill'; } catch (_) {}
  return besoinAffiche(r.width, r.height, img.naturalWidth, img.naturalHeight, fit === 'contain' || fit === 'scale-down' ? 'contain' : fit === 'cover' ? 'cover' : 'fill', facteurEcran());
}

export function nettoyer(img) {
  if (!img || img.nodeName !== 'IMG' || img.hasAttribute('data-photo-geree')) return false;
  const u = adresseDe(img); if (!u) return false;
  const ebay = EBAY.test(u);
  if (!ebay) noterPhotos(u);
  const besoin = besoinImage(img);
  if (!(besoin > img.naturalWidth)) { trop.delete(img); return false; }
  const cand = ebay ? ebayPour(u, besoin) : photoPour(u, besoin);
  if (!cand || cand === u) { trop.add(img); return false; }
  let vus = essayees.get(img); if (!vus) { vus = new Set(); essayees.set(img, vus); }
  if (vus.has(cand)) return false;
  vus.add(cand);
  const im = new Image();
  try { im.referrerPolicy = 'no-referrer'; } catch (_) {}
  im.decoding = 'async';
  im.onload = () => {
    if (!(im.naturalWidth > 0) || !img.isConnected) return;
    if ((img.currentSrc || img.getAttribute('src')) !== u) return;   // l'image a changé de photo entre-temps : rien
    if (im.naturalWidth <= img.naturalWidth) { trop.delete(img); return; }   // pas plus grande en vrai (photo d'origine petite) : on garde
    try { img.referrerPolicy = 'no-referrer'; } catch (_) {}
    img.setAttribute('data-photo-nette', String(ebay ? im.naturalWidth : (largeurReelle(cand) || im.naturalWidth)));
    img.src = cand;
  };
  im.src = cand;
  return true;
}

export function poserPhotosNettes(doc = typeof document !== 'undefined' ? document : null) {
  if (pose || !doc || typeof doc.addEventListener !== 'function') return false;
  pose = true;
  doc.addEventListener('load', (e) => { const t = e.target; if (t && t.nodeName === 'IMG') { try { nettoyer(t); } catch (_) {} } }, true);
  ecouterTailles(() => { for (const img of [...trop]) { if (!img.isConnected) { trop.delete(img); continue; } try { nettoyer(img); } catch (_) {} } });
  // Les photos déjà chargées avant la pose (cache) : une fois.
  try { for (const img of doc.querySelectorAll('img')) if (img.complete) nettoyer(img); } catch (_) {}
  return true;
}
