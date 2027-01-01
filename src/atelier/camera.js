// ══════════════════════════════════════════════════════════════════════════════
//  LA CAMÉRA DE VRM (12 déc., lot studio-qualite-12dec) — une seule règle pour les trois appareils de l'app
//  (le studio src/atelier/Studio.jsx, l'appareil src/enAttente/Rafale.jsx, l'ancien studio src/StudioPhoto.jsx).
// ══════════════════════════════════════════════════════════════════════════════
// Julien (12 déc., sur son iPhone) : « grisâtre, moche » ; « le voyant ROUGE en haut à gauche » ; « l'aperçu est zoomé mais
// la photo est plus large ». Ce qui était fait, et pourquoi c'était faux :
//   · la photo était une IMAGE DE LA VIDÉO (getUserMedia) à 1920×1440 au mieux, réduite à 2000 px, puis 1200 px JPEG 0,84 et
//     réencodée à la marque : la chaîne vidéo d'iOS n'a ni le HDR ni la fusion d'images de l'appareil photo, et le dessin
//     d'une vidéo dans un canvas sous WebKit peut perdre la plage pleine (noirs relevés : l'image paraît grise) ;
//   · le voyant : une page ne choisit PAS l'indicateur du système. Caméra seule ⇒ le point VERT d'iOS (celui de son modèle) ;
//     le rouge est celui d'un MICRO ou d'un enregistrement. D'où : `audio: false` partout, aucune API d'enregistrement
//     (MediaRecorder), chaque piste arrêtée à la sortie ou quand l'app passe derrière (scripts/bancs/studio-qualite.cjs) ;
//   · l'aperçu remplissait l'écran (`object-fit: cover` sur un écran haut et étroit : le centre seulement, « zoomé »), la
//     photo gardait l'image ENTIÈRE du capteur (plus large). Maintenant la photo = EXACTEMENT la zone montrée.
// Module sans React : exécuté tel quel par les bancs (scripts/bancs/studio-qualite.cjs).

// Ce qu'on demande au navigateur : la caméra arrière, la plus haute définition 4:3 qu'il sait donner, JAMAIS le micro.
export const CONTRAINTES_CAMERA = Object.freeze({
  audio: false,
  video: Object.freeze({ facingMode: { ideal: 'environment' }, width: { ideal: 4032 }, height: { ideal: 3024 }, aspectRatio: { ideal: 4 / 3 } }),
});
// L'aperçu au téléphone : 1920 × 1440 (4:3). Sa seule image fait déjà 1440 × 1920 en portrait, plus que les 1200 px de la copie que
// VRM envoie aux sites (src/enAttente/photos.js `COTE_MAX`) : même sans la photo du capteur, rien n'est agrandi.
export const CONTRAINTES_TELEPHONE = Object.freeze({
  audio: false,
  video: Object.freeze({ facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 }, aspectRatio: { ideal: 4 / 3 } }),
});
const sachantPhotographier = () => { try { return typeof globalThis.ImageCapture === 'function' && typeof globalThis.ImageCapture.prototype.takePhoto === 'function'; } catch (_) { return false; } };
export const DELAI_PHOTO_MS = 4000;         // la photo du capteur qui ne vient pas : l'image de l'aperçu la remplace, jamais une attente sans fin
const avantDelai = (p, ms) => new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('delai')), ms); Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); ko(e); }); });
export const QUALITE_PRISE = 0.95;          // le JPEG de la prise (la copie du dossier est refaite ensuite, src/enAttente/photos.js)
export const COTE_PRISE_MAX = 4032;         // une prise n'est jamais agrandie ; au-delà de 4032 px de côté elle est réduite
export const RATIO_STUDIO = 3 / 4;          // largeur / hauteur du cadre du studio : le format portrait des annonces

// ⚠️⚠️ (31 déc., Julien, iPhone, écran BLANC : « ça me demande à chaque photo "Utiliser la photo"… j'ai essayé de revenir en arrière,
// ça m'a amené sur un écran blanc ») LA CAMÉRA EST DANS LA PAGE, PARTOUT, téléphone compris : on prend toutes les photos à la suite.
// Remplace la règle du 12 déc. (« jamais de flux au téléphone »). L'appareil photo du téléphone (`<input capture>`) passait la
// page derrière une autre app très lourde, à CHAQUE photo : le système pouvait la vider pendant ce temps, et le retour montrait une
// page morte, blanche. Le témoin d'iOS (le point dans la barre d'état) s'affiche pendant la prise : aucune page ne peut l'ôter ;
// il s'éteint dès qu'on quitte (chaque piste est arrêtée). Caméra refusée ou absente ⇒ la photothèque, plusieurs photos d'un
// coup, dit clairement : jamais l'appareil du téléphone.
// `cameraNative` ne dit plus que « un appareil tactile » (iPhone, iPad, Android) : la définition demandée y est plus légère.
// iPadOS se présente comme un Mac : « Macintosh » + plusieurs points de toucher = un iPad.
export const cameraNative = () => {
  try {
    const n = typeof navigator !== 'undefined' ? navigator : null; if (!n) return false;
    const ua = String(n.userAgent || ''), points = Number(n.maxTouchPoints) || 0;
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && points > 1) return true;
    if (/Android/i.test(ua) && points > 0) return true;
    const mm = typeof window !== 'undefined' && window.matchMedia ? (q) => window.matchMedia(q).matches : null;
    if (mm && points > 0 && mm('(pointer: coarse)') && !mm('(any-pointer: fine)')) return true;
  } catch (_) {}
  return false;
};
export const cameraDirectPossible = () => { try { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } catch (_) { return false; } };

// Ouvre le flux (vidéo seule), puis monte à la plus haute définition que la caméra annonce (même rapport) si le navigateur
// a donné moins. Rend le flux, ou lève l'erreur du navigateur (NotAllowedError…).
// `face` : 'environment' (arrière, par défaut) ou 'user' (avant) — le bouton « changer de caméra » du studio.
export async function ouvrirFlux(face = 'environment') {
  if (!cameraDirectPossible()) { const e = new Error('pas de caméra'); e.name = 'NotFoundError'; throw e; }
  // Au téléphone, si l'appareil sait rendre la vraie photo du capteur (`takePhoto`), l'aperçu reste léger (une image de 12 millions
  // de points trente fois par seconde pèse des centaines de Mo) : la photo, elle, est à la pleine définition.
  const leger = cameraNative() && sachantPhotographier();
  const base = leger ? CONTRAINTES_TELEPHONE : CONTRAINTES_CAMERA;
  const demande = face === 'environment' ? base : { audio: false, video: { ...base.video, facingMode: { ideal: face } } };
  const flux = await navigator.mediaDevices.getUserMedia(demande);
  if (leger) return flux;
  try {
    const t = flux.getVideoTracks()[0];
    const c = t && t.getCapabilities ? t.getCapabilities() : null;
    const s = t && t.getSettings ? t.getSettings() : null;
    if (c && s && c.width && c.height && c.width.max && c.height.max && s.width && s.height && c.width.max * c.height.max > s.width * s.height) {
      const r = s.width / s.height;
      let w = c.width.max, h = Math.round(w / r);
      if (h > c.height.max) { h = c.height.max; w = Math.round(h * r); }
      await t.applyConstraints({ width: { ideal: w }, height: { ideal: h } }).catch(() => {});
    }
  } catch (_) { /* la définition de départ reste */ }
  return flux;
}
// Arrête TOUT (le voyant s'éteint avec la dernière piste). Rend le nombre de pistes arrêtées.
export function arreterFlux(flux) {
  let n = 0;
  try { if (flux) for (const t of flux.getTracks()) { try { t.stop(); n++; } catch (_) {} } } catch (_) {}
  return n;
}

// La zone d'une image (sw × sh) que montre un cadre de rapport `ratio` (largeur / hauteur) en `object-fit: cover`, centrée :
// la plus grande zone de ce rapport, au centre. C'est la MÊME règle que le CSS : l'aperçu et la photo coupent pareil.
export function zoneCover(sw, sh, ratio) {
  if (!(sw > 0 && sh > 0 && ratio > 0)) return null;
  let w = sw, h = Math.round(sw / ratio);
  if (h > sh) { h = sh; w = Math.round(sh * ratio); }
  return { x: Math.round((sw - w) / 2), y: Math.round((sh - h) / 2), w, h };
}

// Un canvas en sRGB, sans transparence : la photo sort sans voile (pas d'alpha prémultiplié sur du noir) et sans profil
// à deviner (un JPEG d'un canvas Display P3 sort SANS son profil sur certains navigateurs : couleurs ternes, grises).
export function canvasPhoto(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  let g = null;
  try { g = cv.getContext('2d', { alpha: false, colorSpace: 'srgb' }); } catch (_) { g = null; }
  if (!g) g = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
  try { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; } catch (_) {}
  return { cv, g };
}
const enBlob = (cv, qualite = QUALITE_PRISE) => new Promise((ok) => { try { cv.toBlob((b) => ok(b || null), 'image/jpeg', qualite); } catch (_) { ok(null); } });

// Ce que la caméra sait de l'éclairage : 'torche' (lampe continue), 'flash' (ImageCapture : auto / allumé), ou null.
export async function eclairageDe(flux) {
  try {
    const t = flux && flux.getVideoTracks ? flux.getVideoTracks()[0] : null; if (!t) return null;
    if (typeof globalThis.ImageCapture === 'function') {
      const pc = await new globalThis.ImageCapture(t).getPhotoCapabilities().catch(() => null);
      const m = pc && Array.isArray(pc.fillLightMode) ? pc.fillLightMode : [];
      if (m.includes('flash') || m.includes('auto')) return { type: 'flash', auto: m.includes('auto') };
    }
    const c = t.getCapabilities ? t.getCapabilities() : null;
    if (c && c.torch) return { type: 'torche', auto: false };
  } catch (_) {}
  return null;
}

// LA PRISE : exactement la zone montrée par le cadre (rapport `ratio` = largeur / hauteur de l'élément vidéo à l'écran), à
// la pleine définition. Dans l'ordre :
//   1. `ImageCapture.takePhoto()` (la vraie photo du capteur, flash compris) — GARDÉE SEULEMENT si son format est celui de
//      l'aperçu (même rapport que la vidéo à 1 % près) : la zone coupée est alors la même, à plus haute définition ;
//      sinon (autre format du capteur) elle serait autre chose que ce qu'il voit ⇒ écartée ;
//   2. `ImageCapture.grabFrame()` (l'image de la caméra, pas celle de l'élément) ;
//   3. la vidéo elle-même (Safari n'a pas ImageCapture).
// `options.brut` : la vidéo seule (le dernier recours d'une prise qui a raté). `options.eclairage` : 'auto' | 'flash' | 'off' (takePhoto seulement). Rend { blob, largeur, hauteur, source } ou null.
export async function capturerZone(video, flux, ratio, options = {}) {
  if (!video) return null;
  let src = null, sw = 0, sh = 0, source = 'video';
  const rVideo = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 0;
  const t0 = flux && flux.getVideoTracks ? flux.getVideoTracks()[0] : null;
  if (options.photo !== false && options.brut !== true && t0 && typeof globalThis.ImageCapture === 'function' && t0.readyState === 'live' && rVideo) {
    try {
      const ic = new globalThis.ImageCapture(t0);
      const reglage = {};
      try { const pc = await avantDelai(ic.getPhotoCapabilities(), 1500); const m = pc && Array.isArray(pc.fillLightMode) ? pc.fillLightMode : [];
        const voulu = options.eclairage === 'flash' ? 'flash' : options.eclairage === 'auto' ? 'auto' : 'off';
        if (m.includes(voulu)) reglage.fillLightMode = voulu;
        if (pc && pc.imageWidth && pc.imageWidth.max) { reglage.imageWidth = pc.imageWidth.max; }
      } catch (_) {}
      const blob = await avantDelai(ic.takePhoto(reglage), DELAI_PHOTO_MS);
      const b = blob && typeof createImageBitmap === 'function' ? await avantDelai(createImageBitmap(blob, { imageOrientation: 'from-image' }), DELAI_PHOTO_MS) : null;
      if (b && b.width && b.height && Math.abs(b.width / b.height - rVideo) <= 0.01 && b.width >= video.videoWidth) { src = b; sw = b.width; sh = b.height; source = 'takePhoto'; }
      else if (b) { try { b.close(); } catch (_) {} }
    } catch (_) { src = null; }
  }
  try {
    const t = t0;
    if (!src && options.brut !== true && t && typeof globalThis.ImageCapture === 'function' && t.readyState === 'live') {
      const b = await avantDelai(new globalThis.ImageCapture(t).grabFrame(), 1500);
      if (b && b.width && b.height) { src = b; sw = b.width; sh = b.height; source = 'grabFrame'; }
    }
  } catch (_) { src = null; }
  if (!src) { sw = video.videoWidth; sh = video.videoHeight; src = video; }
  if (!(sw > 0 && sh > 0)) return null;
  // Le rapport de l'image et celui de la vidéo affichée doivent être le même flux : sinon (rotation du téléphone pendant la
  // prise), on prend la vidéo, dont l'élément suit l'image affichée.
  if (source === 'grabFrame' && video.videoWidth && Math.abs(sw / sh - video.videoWidth / video.videoHeight) > 0.01) { try { src.close(); } catch (_) {} src = video; sw = video.videoWidth; sh = video.videoHeight; source = 'video'; }
  const z = zoneCover(sw, sh, ratio > 0 ? ratio : sw / sh); if (!z) return null;
  const k = Math.min(1, COTE_PRISE_MAX / Math.max(z.w, z.h));
  const W = Math.round(z.w * k), H = Math.round(z.h * k);
  const { cv, g } = canvasPhoto(W, H);
  try { g.drawImage(src, z.x, z.y, z.w, z.h, 0, 0, W, H); } catch (_) { return null; } finally { try { if (src !== video && src.close) src.close(); } catch (_) {} }
  // Un décodage ou un encodage qui ne répond jamais (vu sur iPhone, src/enAttente/photos.js) ne bloque pas la file : la prise est refaite.
  const blob = await avantDelai(enBlob(cv), 2 * DELAI_PHOTO_MS).catch(() => null);
  try { cv.width = 0; cv.height = 0; } catch (_) {}   // Safari garde la mémoire d'un canvas tant qu'il a une taille : 48 Mo par photo
  return blob ? { blob, largeur: W, hauteur: H, source, zone: z, flux: { largeur: sw, hauteur: sh } } : null;
}
