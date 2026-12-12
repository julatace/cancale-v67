// ══════════════════════════════════════════════════════════════════════════════
//  LA CAMÉRA DE VRM (12 déc., lot studio-qualite-12dec) — une seule règle pour les trois appareils de l'app
//  (le studio src/atelier/Studio.jsx, l'appareil src/enAttente/Rafale.jsx, l'ancien studio src/StudioPhoto.jsx).
// ══════════════════════════════════════════════════════════════════════════════
// Julien (12 déc., sur son iPhone) : « grisâtre, moche » ; « le voyant ROUGE en haut à gauche » ; « l'aperçu est zoomé mais
// la photo est plus large ». Ce qui était fait, et pourquoi c'était faux :
//   · la photo était une IMAGE DE LA VIDÉO (getUserMedia) à 1920×1440 au mieux, réduite à 2000 px, puis 1200 px JPEG 0,84 et
//     réencodée à la marque : la chaîne vidéo d'iOS n'a ni le HDR ni la fusion d'images de l'appareil photo, et le dessin
//     d'une vidéo dans un canvas sous WebKit peut perdre la plage pleine (noirs relevés : l'image paraît grise) ;
//   · un flux caméra VIVANT dans une app web d'écran d'accueil allume l'indicateur d'enregistrement d'iOS (la pastille
//     rouge en haut à gauche). Une page ne choisit PAS l'indicateur du système ; seule façon de ne pas l'allumer : ne tenir
//     aucun flux. D'où l'appareil photo NATIF (`<input capture>`) par défaut au téléphone ;
//   · l'aperçu remplissait l'écran (`object-fit: cover` sur un écran haut et étroit : le centre seulement, « zoomé »), la
//     photo gardait l'image ENTIÈRE du capteur (plus large). Maintenant la photo = EXACTEMENT la zone montrée.
// Module sans React : exécuté tel quel par les bancs (scripts/bancs/studio-qualite.cjs).

// Ce qu'on demande au navigateur : la caméra arrière, la plus haute définition 4:3 qu'il sait donner, JAMAIS le micro.
export const CONTRAINTES_CAMERA = Object.freeze({
  audio: false,
  video: Object.freeze({ facingMode: { ideal: 'environment' }, width: { ideal: 4032 }, height: { ideal: 3024 }, aspectRatio: { ideal: 4 / 3 } }),
});
export const QUALITE_PRISE = 0.95;          // le JPEG de la prise (la copie du dossier est refaite ensuite, src/enAttente/photos.js)
export const COTE_PRISE_MAX = 4032;         // une prise n'est jamais agrandie ; au-delà de 4032 px de côté elle est réduite
export const RATIO_STUDIO = 3 / 4;          // largeur / hauteur du cadre du studio : le format portrait des annonces

export const cameraDirectPossible = () => { try { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } catch (_) { return false; } };
// Le téléphone (doigt, pas de souris) : l'appareil photo NATIF passe en premier (qualité de l'appareil, aucun voyant tenu par VRM).
export const appareilNatifDabord = () => { try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches; } catch (_) { return false; } };

// Ouvre le flux (vidéo seule), puis monte à la plus haute définition que la caméra annonce (même rapport) si le navigateur
// a donné moins. Rend le flux, ou lève l'erreur du navigateur (NotAllowedError…).
export async function ouvrirFlux() {
  const flux = await navigator.mediaDevices.getUserMedia(CONTRAINTES_CAMERA);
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

// LA PRISE : exactement la zone montrée par le cadre (rapport `ratio` = largeur / hauteur de l'élément vidéo à l'écran), à
// la pleine définition du flux. `ImageCapture.grabFrame()` quand le navigateur l'a (l'image de la caméra, pas celle de
// l'élément), sinon la vidéo elle-même. `takePhoto()` n'est PAS utilisé : son champ peut différer de celui de l'aperçu
// (autre format du capteur) ⇒ la photo ne serait plus ce qu'il voit. Rend { blob, largeur, hauteur, source } ou null.
export async function capturerZone(video, flux, ratio) {
  if (!video) return null;
  let src = null, sw = 0, sh = 0, source = 'video';
  try {
    const t = flux && flux.getVideoTracks ? flux.getVideoTracks()[0] : null;
    if (t && typeof ImageCapture === 'function' && t.readyState === 'live') {
      const b = await new ImageCapture(t).grabFrame();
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
  const blob = await enBlob(cv);
  return blob ? { blob, largeur: W, hauteur: H, source, zone: z, flux: { largeur: sw, hauteur: sh } } : null;
}
