// ── src/ebay/videoEbay.js — LES RÈGLES DE LA VIDÉO D'UNE ANNONCE eBAY (9 déc., lot ebay-retour-video) ──
// Julien : « le meilleur outil pour eBay ». Sa courte vidéo (un fichier à LUI) ajoutée à une annonce par
// l'API Media d'eBay, sur SON toucher. Ce module est PUR : la même règle juge le fichier dans le navigateur
// (avant le moindre envoi) et sur le serveur (api/_lib/ebay-video.js, avant le moindre appel à eBay).
//
// LES LIMITES D'eBAY (sources officielles, relevées le 9 déc.) :
//   · format : « The input source must be an .mp4 file of the type MPEG-4 Part 10 or Advanced Video Coding
//     (MPEG-4 AVC) » — spécification OpenAPI de l'API Media, `uploadVideo` (commerce/media/v1_beta) ;
//   · poids : 150 Mo au plus — aide vendeur d'eBay « Adding a video to your listing » (id 5272), que la
//     spécification renvoie pour les règles de format (erreur 190003 « Maximum size exceeded ») ;
//   · durée : une minute au plus — même page d'aide ;
//   · une annonce à variantes ne prend pas de vidéo (même page) ;
//   · marchés documentés pour la vidéo : EBAY_US, EBAY_GB, EBAY_MOTORS_US (guide « Managing video media »).
//     Ailleurs, VRM ne refuse pas à la place d'eBay : il le DIT avant l'envoi, et c'est la réponse d'eBay
//     au rattachement qui tranche (jamais « fait » sans la relecture de l'annonce).
// Le statut d'une vidéo : PENDING_UPLOAD → PROCESSING → LIVE (prête) · BLOCKED · PROCESSING_FAILED.
// ⚠️ NON MESURÉ sur ses comptes (aucune vidéo envoyée) : l'envoi en MORCEAUX (`Content-Range`, prévu par la
// spécification pour la reprise d'un envoi) est la seule voie, une fonction serverless ne recevant pas plus
// de 4,5 Mo par requête.

export const VIDEO_MAX_OCTETS = 150 * 1024 * 1024;
export const VIDEO_MAX_SECONDES = 60;
export const VIDEO_TYPES = Object.freeze(['video/mp4']);
export const VIDEO_MARCHES_DOCUMENTES = Object.freeze(['EBAY_US', 'EBAY_GB', 'EBAY_MOTORS_US']);
// Un morceau : 2,5 Mio d'octets ⇒ ~3,4 Mo en base64, sous la limite de 4,5 Mo d'une requête Vercel.
export const VIDEO_MORCEAU_OCTETS = Math.floor(2.5 * 1024 * 1024);
export const VIDEO_STATUTS = Object.freeze(['PENDING_UPLOAD', 'PROCESSING', 'LIVE', 'BLOCKED', 'PROCESSING_FAILED']);
export const VIDEO_TERMINAUX = Object.freeze(['LIVE', 'BLOCKED', 'PROCESSING_FAILED']);
export const ID_VIDEO = /^[A-Za-z0-9_-]{6,64}$/;

// Le fichier, jugé AVANT tout envoi. `duree` en secondes (lue par le navigateur dans les métadonnées de la
// vidéo) : absente ou illisible ⇒ « pas su » ⇒ rien ne part (une limite d'eBay qu'on ne peut pas vérifier
// n'est pas tenue pour bonne).
export function jugerVideo({ taille, duree, type, nom = '' } = {}) {
  const t = Number(taille), d = Number(duree);
  const ty = String(type || '').toLowerCase().trim();
  const ext = /\.mp4$/i.test(String(nom || ''));
  if (!(ty === 'video/mp4' || (!ty && ext))) return { ok: false, raison: 'format' };
  if (!Number.isInteger(t) || t <= 0) return { ok: false, raison: 'taille-pas-lue' };
  if (t > VIDEO_MAX_OCTETS) return { ok: false, raison: 'trop-lourde' };
  if (duree == null || duree === '' || !Number.isFinite(d) || d <= 0) return { ok: false, raison: 'duree-pas-lue' };
  if (d > VIDEO_MAX_SECONDES + 0.5) return { ok: false, raison: 'trop-longue' };
  return { ok: true, taille: t, duree: Math.round(d * 10) / 10 };
}

// Les morceaux d'un fichier de `taille` octets : [{ debut, fin }] (bornes incluses, comme `Content-Range`).
export function morceaux(taille, pas = VIDEO_MORCEAU_OCTETS) {
  const t = Number(taille);
  if (!Number.isInteger(t) || t <= 0 || !Number.isInteger(pas) || pas <= 0) return [];
  const l = [];
  for (let d = 0; d < t; d += pas) l.push({ debut: d, fin: Math.min(t, d + pas) - 1 });
  return l;
}

// L'en-tête `Content-Range` d'un morceau, ou null s'il est incohérent.
export function plageOctets(debut, fin, total) {
  const a = Number(debut), b = Number(fin), t = Number(total);
  if (![a, b, t].every(Number.isInteger) || a < 0 || b < a || b >= t || t > VIDEO_MAX_OCTETS) return null;
  if (b - a + 1 > VIDEO_MORCEAU_OCTETS) return null;
  return `bytes ${a}-${b}/${t}`;
}

// Le statut lu chez eBay, en trois états : une valeur connue · 'inconnu' (forme pas lue).
export function statutVideo(v) {
  const s = String(v || '').toUpperCase().trim();
  return VIDEO_STATUTS.includes(s) ? s : 'inconnu';
}

// Le marché du compte : documenté pour la vidéo (oui) · pas documenté (non) · pas su (null).
export function marcheVideoDocumente(marketplace) {
  const m = String(marketplace || '').toUpperCase().trim();
  if (!m) return null;
  return VIDEO_MARCHES_DOCUMENTES.includes(m);
}
