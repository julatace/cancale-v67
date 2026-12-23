// ── src/ebay/videoDepuisPhotos.js — UNE COURTE VIDÉO FAITE AVEC SES PHOTOS, DANS LE NAVIGATEUR (23 déc., lot idees-dix) ──
// Julien : « vidéo dans l'annonce eBay ». Les photos de l'article (celles de l'annonce, ou celles qu'il choisit) deviennent
// une vidéo .mp4 de quelques secondes : chaque photo entière sur un fond neutre, un léger zoom, un fondu entre deux photos.
// TOUT se fait dans SA page : un <canvas>, `captureStream`, `MediaRecorder`. Aucun service tiers, aucune clé, aucun envoi
// (CLAUDE.md §2.9). La vidéo obtenue passe ensuite par le chemin EXISTANT (src/ebay/VideoAnnonce.jsx : jugée par
// src/ebay/videoEbay.js, puis SON « Envoyer » confirmé) — ce module n'envoie rien.
//
// Les limites d'eBay (videoEbay.js) : .mp4 H.264, 1 minute, 150 Mo. Un navigateur qui ne sait pas enregistrer en .mp4 H.264
// (Firefox, Chromium sans codec) ⇒ `{ ok:false, raison:'navigateur' }`, DIT : jamais un .webm envoyé à la place.
// Les fonctions de calcul sont PURES (exécutées par scripts/audit-video-photos.cjs) ; `fabriquerVideo` touche au navigateur.
import { VIDEO_MAX_SECONDES } from './videoEbay.js';

export const PHOTOS_MIN = 2;
export const PHOTOS_MAX = 12;
export const SECONDES_PAR_PHOTO = 2.5;
export const FONDU_S = 0.5;
export const COTE = 1080;                 // carré : une photo d'article, en hauteur ou en largeur, y tient entière
export const IMAGES_PAR_S = 30;
export const ZOOM_MAX = 1.06;
export const FOND = '#F4F4F5';
// Les types essayés, du plus précis au plus large : H.264 exigé par eBay. Safari enregistre `video/mp4` en H.264.
export const TYPES_MP4 = Object.freeze(['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4;codecs=h264', 'video/mp4']);

// Le type que CE navigateur sait enregistrer (`estSupporte` = MediaRecorder.isTypeSupported), ou null.
export function typeMp4(estSupporte) {
  if (typeof estSupporte !== 'function') return null;
  for (const t of TYPES_MP4) { try { if (estSupporte(t)) return t; } catch (_) { /* suivant */ } }
  return null;
}

// Le plan : combien de photos, combien de temps chacune, la durée totale (toujours sous la minute d'eBay, 2 s de marge).
// Rend { ok, raison, photos, parPhoto, total } ; raisons : 'trop-peu'.
export function planVideo(n, { parPhoto = SECONDES_PAR_PHOTO } = {}) {
  const k = Math.min(PHOTOS_MAX, Math.max(0, Math.floor(Number(n) || 0)));
  if (k < PHOTOS_MIN) return { ok: false, raison: 'trop-peu', photos: k, parPhoto: 0, total: 0 };
  const plafond = VIDEO_MAX_SECONDES - 2;
  const p = Math.min(Number(parPhoto) > 0 ? Number(parPhoto) : SECONDES_PAR_PHOTO, plafond / k);
  return { ok: true, raison: '', photos: k, parPhoto: Math.round(p * 1000) / 1000, total: Math.round(p * k * 1000) / 1000 };
}

// Où dessiner une image de `w`×`h` pour qu'elle tienne ENTIÈRE dans le carré `cote` (jamais rognée), zoomée de `z`.
export function cadre(w, h, cote = COTE, z = 1) {
  const W = Number(w), H = Number(h);
  if (!(W > 0 && H > 0)) return null;
  const e = Math.min(cote / W, cote / H) * z;
  const lw = W * e, lh = H * e;
  return { x: (cote - lw) / 2, y: (cote - lh) / 2, w: lw, h: lh };
}

// Ce qui est à l'écran à l'instant `t` (secondes) : la photo `i`, son zoom, et la suivante en fondu (`alpha` de 0 à 1).
export function instant(t, plan) {
  if (!plan || !plan.ok) return null;
  const tt = Math.max(0, Math.min(Number(t) || 0, plan.total - 1e-6));
  const i = Math.min(plan.photos - 1, Math.floor(tt / plan.parPhoto));
  const local = tt - i * plan.parPhoto;
  const z = 1 + (ZOOM_MAX - 1) * (local / plan.parPhoto);
  const fondu = Math.min(FONDU_S, plan.parPhoto / 3);
  const reste = plan.parPhoto - local;
  const suivante = i < plan.photos - 1 && reste < fondu ? { i: i + 1, alpha: 1 - reste / fondu } : null;
  return { i, z, suivante };
}

// ── Dans le navigateur ──────────────────────────────────────────────────────────────────────────────────────────────
// Une source (URL, Blob ou File) ⇒ une image décodée, ou null. `crossOrigin` : une photo hébergée ailleurs (eBay) n'est
// lisible par le canvas que si son serveur le permet ; sinon le canvas serait « sali » et l'enregistrement refusé.
export function chargerImage(src) {
  return new Promise((ok) => {
    let u = '', a = false;
    try {
      if (typeof src === 'string') u = src; else { u = URL.createObjectURL(src); a = true; }
    } catch (_) { ok(null); return; }
    const img = new Image();
    if (!a) img.crossOrigin = 'anonymous';
    const fin = (v) => { if (a) { try { URL.revokeObjectURL(u); } catch (_) {} } ok(v); };
    const minuterie = setTimeout(() => fin(null), 15000);
    img.onload = () => { clearTimeout(minuterie); fin(img.naturalWidth > 0 ? img : null); };
    img.onerror = () => { clearTimeout(minuterie); fin(null); };
    img.src = u;
  });
}

// Fabrique la vidéo. `sources` : URLs ou fichiers, dans l'ordre. `surAvance(0..100)`. Rend
// { ok:true, fichier (File .mp4), duree, type } · { ok:false, raison } — raisons : 'navigateur' · 'trop-peu' ·
// 'photos-illisibles' (aucune, ou une photo que le canvas ne peut pas lire) · 'echec'.
export async function fabriquerVideo(sources, { surAvance = () => {}, nom = 'video-vrm.mp4', parPhoto } = {}) {
  const MR = typeof window !== 'undefined' ? window.MediaRecorder : undefined;
  const type = MR ? typeMp4((t) => MR.isTypeSupported(t)) : null;
  if (!type) return { ok: false, raison: 'navigateur' };
  const liste = (Array.isArray(sources) ? sources : []).filter(Boolean).slice(0, PHOTOS_MAX);
  const plan0 = planVideo(liste.length, { parPhoto });
  if (!plan0.ok) return { ok: false, raison: 'trop-peu' };
  const images = (await Promise.all(liste.map(chargerImage))).filter(Boolean);
  const plan = planVideo(images.length, { parPhoto });
  if (!plan.ok) return { ok: false, raison: images.length ? 'trop-peu' : 'photos-illisibles' };
  const canvas = document.createElement('canvas');
  canvas.width = COTE; canvas.height = COTE;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') return { ok: false, raison: 'navigateur' };
  const dessiner = (t) => {
    const m = instant(t, plan);
    ctx.globalAlpha = 1; ctx.fillStyle = FOND; ctx.fillRect(0, 0, COTE, COTE);
    const poser = (img, z, alpha) => { const c = cadre(img.naturalWidth, img.naturalHeight, COTE, z); if (!c) return; ctx.globalAlpha = alpha; ctx.drawImage(img, c.x, c.y, c.w, c.h); };
    poser(images[m.i], m.z, 1);
    if (m.suivante) poser(images[m.suivante.i], 1, m.suivante.alpha);
    ctx.globalAlpha = 1;
  };
  dessiner(0);
  // Une photo d'un autre site sans permission « salit » le canvas : on le sait AVANT d'enregistrer.
  try { ctx.getImageData(0, 0, 1, 1); } catch (_) { return { ok: false, raison: 'photos-illisibles' }; }
  let flux, rec;
  try {
    flux = canvas.captureStream(IMAGES_PAR_S);
    rec = new MR(flux, { mimeType: type, videoBitsPerSecond: 4_000_000 });
  } catch (_) { return { ok: false, raison: 'navigateur' }; }
  const morceaux = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) morceaux.push(e.data); };
  const fini = new Promise((ok) => { rec.onstop = ok; rec.onerror = ok; });
  const t0 = performance.now();
  rec.start(1000);
  await new Promise((ok) => {
    const pas = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= plan.total) { dessiner(plan.total); ok(); return; }
      dessiner(t);
      surAvance(Math.min(99, Math.round((t / plan.total) * 100)));
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
  try { rec.stop(); } catch (_) {}
  await fini;
  try { flux.getTracks().forEach((x) => x.stop()); } catch (_) {}
  const blob = new Blob(morceaux, { type: 'video/mp4' });
  if (!blob.size) return { ok: false, raison: 'echec' };
  surAvance(100);
  const fichier = new File([blob], nom, { type: 'video/mp4' });
  return { ok: true, fichier, duree: plan.total, type };
}
