// ══════════════════════════════════════════════════════════════════════════════
//  LA PREMIÈRE IMAGE D'UNE CAMÉRA, D'UNE SEULE TAILLE (31 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (iPhone, le scanner) : « ça fait un petit carré, après ça zoome, ça fait un gros carré dégueulasse ». La caméra d'un
// téléphone annonce une première image, puis une AUTRE taille (elle tourne, elle monte en définition) : montrée dès la première,
// la vidéo est redessinée sous les yeux. On ne montre l'image que lorsqu'elle est STABLE : la même taille sur plusieurs images
// de suite et pendant `DUREE_STABLE_MS`. Une image PROVISOIRE (moins de 480 px, ou pas la taille que la piste annonce) attend la vraie,
// `ATTENTE_VRAIE_MS` au plus : une petite caméra finit toujours par se montrer. Si la taille change ensuite, elle est cachée aussitôt (fond noir) jusqu'à la nouvelle
// stabilité. `quand(stable, largeur, hauteur)` n'est appelé qu'au changement d'état.
export const IMAGES_STABLES = 3;
export const DUREE_STABLE_MS = 200;
export const COTE_VRAI = 480;
export const ATTENTE_VRAIE_MS = 1500;
const provisoire = (video, w, h) => {
  if (Math.min(w, h) < COTE_VRAI) return true;
  try { const t = video.srcObject.getVideoTracks()[0], s = t && t.getSettings ? t.getSettings() : null;
    return !!(s && s.width > 0 && s.height > 0 && Math.max(s.width, s.height) !== Math.max(w, h)); } catch (_) { return false; }
};
export function suivreImageStable(video, quand, { images = IMAGES_STABLES, duree = DUREE_STABLE_MS } = {}) {
  if (!video) return () => {};
  let vivant = true, W = 0, H = 0, n = 0, depuis = 0, premiere = 0, stable = false, rappel = 0, minuteur = 0;
  const dire = (s) => { if (stable === s) return; stable = s; quand(s, W, H); };
  const voir = (image) => {
    if (!vivant) return;
    const w = video.videoWidth, h = video.videoHeight, t = performance.now();
    if (!(w > 0 && h > 0) || !video.srcObject) { W = 0; H = 0; n = 0; premiere = 0; dire(false); return; }
    if (!premiere) premiere = t;
    if (w !== W || h !== H) { dire(false); W = w; H = h; n = 0; depuis = t; }
    if (image && video.readyState >= 2) n += 1;
    if (n >= images && t - depuis >= duree && (t - premiere >= ATTENTE_VRAIE_MS || !provisoire(video, w, h))) dire(true);
  };
  const parImage = typeof video.requestVideoFrameCallback === 'function';
  let vueA = -1e9;
  const suite = () => { if (!vivant) return; vueA = performance.now(); voir(true); rappel = video.requestVideoFrameCallback(suite); };
  if (parImage) rappel = video.requestVideoFrameCallback(suite);
  // Sans `requestVideoFrameCallback`, ou quand il ne répond pas (image fixe ; WebKit, à la 2e ouverture de la caméra : la vidéo avance, le
  // rappel ne vient jamais), une montre courte fait foi.
  minuteur = setInterval(() => voir(video.readyState >= 2 && performance.now() - vueA > 150), 60);
  const change = () => voir(false);
  for (const e of ['resize', 'loadedmetadata', 'emptied']) video.addEventListener(e, change);
  return () => { vivant = false; clearInterval(minuteur); try { if (parImage && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(rappel); } catch (_) {}
    for (const e of ['resize', 'loadedmetadata', 'emptied']) video.removeEventListener(e, change); };
}
