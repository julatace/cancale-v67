// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN SÉRIE » — LE TRAITEMENT D'UNE PHOTO, DANS LE NAVIGATEUR (21 déc. 2026, publier-serie)
//  Gratuit, local, rien n'est envoyé : la lumière (luminance seule, gardée par la mesure de src/enAttente/autoPhoto.js — la
//  couleur de l'article ne bouge jamais), une netteté et un débruitage légers, le cadrage 3:4 des annonces ;
//  « Fond propre » (s'il l'allume) : le détourage LOCAL du studio (U²-Net, src/studioPhoto.js `masqueLocal`), l'article posé
//  au MÊME gabarit sur toute la série, une ombre de contact douce, sur un fond dessiné ici (Studio, Béton, Lifestyle clair).
//  Les pixels se calculent dans un WORKER (src/serie/pixels.worker.js) : l'écran ne gèle pas ; sans worker, les mêmes calculs
//  sur la page (src/serie/pixels.js). L'ORIGINAL est toujours rendu à côté (`original`) : l'avant/après, et il est gardé.
//  Aucune vue « pliée » ni « portée » générée (refusé : une photo d'un état qui n'existe pas).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { chargerImage } from '../studioDetourage.js';
import { PRESETS, FONDS_SERIE, boiteMasque, placement, pixelsFondSerie } from './serie.js';
import { ameliorer as ameliorerIci, poserSurFond as poserIci } from './pixels.js';

export const SORTIE_L = 900, SORTIE_H = 1200;   // 3:4, le format des annonces

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });

// ── LE WORKER (un seul, réutilisé ; une panne ⇒ les calculs sur la page) ──
let _w, _id = 0; const attentes = new Map();
function worker() {
  if (_w !== undefined) return _w;
  _w = null;
  try {
    if (typeof Worker === 'function' && !(typeof window !== 'undefined' && window.__vrmSerieSansWorker)) {
      _w = new Worker(new URL('./pixels.worker.js', import.meta.url), { type: 'module' });
      _w.onmessage = (e) => { const d = e.data || {}; const f = attentes.get(d.id); if (f) { attentes.delete(d.id); f(d); } };
      _w.onerror = () => { for (const f of attentes.values()) f({ erreur: 'worker' }); attentes.clear(); try { _w.terminate(); } catch (_) {} _w = null; };
    }
  } catch (_) { _w = null; }
  return _w;
}
const auWorker = (msg, transferts) => new Promise((ok) => { const w = worker(); if (!w) { ok(null); return; } const id = ++_id; attentes.set(id, ok); try { w.postMessage({ ...msg, id }, transferts); } catch (_) { attentes.delete(id); ok(null); } });
export const workerActif = () => !!worker();

async function ameliorer(data, w, h) {
  const copie = data.slice();
  const r = await auWorker({ op: 'ameliorer', data: copie.buffer, w, h }, [copie.buffer]);
  if (r && !r.erreur && r.data) return { data: new Uint8ClampedArray(r.data), lumiere: !!r.lumiere };
  return ameliorerIci(data, w, h);
}
async function poserSurFond(src, a0, w, h, o) {
  const copieS = src.slice(), copieA = a0.slice();
  const r = await auWorker({ op: 'fond', src: copieS.buffer, a: copieA.buffer, w, h, o }, [copieS.buffer, copieA.buffer]);
  if (r && !r.erreur && r.data) return new Uint8ClampedArray(r.data);
  return poserIci(src, a0, w, h, o);
}

// La photo recadrée au 3:4 (centre), ≤ SORTIE_L × SORTIE_H.
function cadre34(im) {
  const sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height;
  let cw = sw, ch = Math.round(sw * 4 / 3); if (ch > sh) { ch = sh; cw = Math.round(sh * 3 / 4); }
  const k = Math.min(1, SORTIE_L / cw); const w = Math.max(1, Math.round(cw * k)), h = Math.max(1, Math.round(ch * k));
  const c = canvas(w, h); const x = ctx2d(c); x.imageSmoothingQuality = 'high';
  x.drawImage(im, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  return c;
}

// `reglage` : { fondPropre, preset, fond } (serie.js `reglageSerie`). `masquer` : le détourage (le banc peut le remplacer).
// Rend { ok:true, original, img, lumiere, fond, avertissement? } ou { ok:false, raison, original } (l'original reste).
export async function traiterPhoto(dataUrl, reglage, { masquer = null } = {}) {
  let im; try { im = await chargerImage(dataUrl); } catch (_) { return { ok: false, raison: 'illisible', original: dataUrl }; }
  // 1. Cadrage 3:4, lumière (luminance seule, gardée), netteté + débruitage légers.
  const c = cadre34(im); const x = ctx2d(c);
  const id = x.getImageData(0, 0, c.width, c.height);
  const am = await ameliorer(new Uint8ClampedArray(id.data), c.width, c.height);
  id.data.set(am.data); x.putImageData(id, 0, 0);
  const ameliore = c.toDataURL('image/jpeg', 0.9);
  const sans = (avertissement) => ({ ok: true, original: dataUrl, img: ameliore, lumiere: am.lumiere, fond: null, ...(avertissement ? { avertissement } : {}) });
  if (!reglage || !reglage.fondPropre) return sans('');
  // 2. Fond propre : le masque LOCAL, puis l'article posé au gabarit commun sur le fond du préréglage.
  let m = null;
  try {
    if (!masquer && typeof window !== 'undefined' && typeof window.__vrmSerieMasque === 'function') masquer = window.__vrmSerieMasque;   // le banc (aucun modèle à télécharger)
    if (!masquer) { const sp = await import('../studioPhoto.js'); masquer = sp.masqueLocal; }
    m = await masquer(ameliore, { largeur: c.width });
  } catch (_) { m = null; }
  if (!m || !m.ok) return sans('detourage');
  const w = m.w, h = m.h;
  const pl = placement(boiteMasque(m.masque, w, h), SORTIE_L, SORTIE_H);
  if (!pl) return sans('vide');
  // L'article et son masque transportés dans le cadre de sortie (la même transformation pour les deux).
  const art = canvas(SORTIE_L, SORTIE_H), ax = ctx2d(art); ax.imageSmoothingQuality = 'high';
  ax.setTransform(pl.k, 0, 0, pl.k, pl.x, pl.y); ax.drawImage(c, 0, 0, w, h); ax.setTransform(1, 0, 0, 1, 0, 0);
  const mc = canvas(w, h), mx = ctx2d(mc); const md = mx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = Math.round(m.masque[i] * 255); md.data[i * 4] = v; md.data[i * 4 + 1] = v; md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255; }
  mx.putImageData(md, 0, 0);
  const mo = canvas(SORTIE_L, SORTIE_H), mox = ctx2d(mo); mox.fillStyle = '#000'; mox.fillRect(0, 0, SORTIE_L, SORTIE_H); mox.imageSmoothingQuality = 'high';
  mox.setTransform(pl.k, 0, 0, pl.k, pl.x, pl.y); mox.drawImage(mc, 0, 0, w, h);
  const N = SORTIE_L * SORTIE_H; const mg = mox.getImageData(0, 0, SORTIE_L, SORTIE_H).data; const a0 = new Float32Array(N); for (let i = 0; i < N; i++) a0[i] = mg[i * 4] / 255;
  const preset = PRESETS[reglage.preset] || PRESETS.studio;
  const fond = FONDS_SERIE[reglage.fond] ? reglage.fond : preset.fond;
  const src = ax.getImageData(0, 0, SORTIE_L, SORTIE_H);
  const out = await poserSurFond(new Uint8ClampedArray(src.data), a0, SORTIE_L, SORTIE_H, { fond, vignette: preset.vignette, ombre: preset.ombre });
  src.data.set(out); ax.putImageData(src, 0, 0);
  return { ok: true, original: dataUrl, img: art.toDataURL('image/jpeg', 0.9), lumiere: am.lumiere, fond };
}

// Une vignette légère (la grille de 100 photos ne porte jamais 100 grandes images).
export async function vignette(dataUrl, cote = 240) {
  try { const im = await chargerImage(dataUrl); const k = Math.min(1, cote / Math.max(im.naturalWidth, im.naturalHeight));
    const c = canvas(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k))); const x = ctx2d(c); x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch (_) { return dataUrl; }
}
// Un fichier choisi ⇒ une data URL (≤ 2000 px, JPEG) : la pellicule du téléphone, le disque de l'ordinateur. Illisible ⇒ null.
export async function lireFichier(file, cote = 2000) {
  let url = '';
  try {
    url = URL.createObjectURL(file);
    const im = await chargerImage(url);
    const k = Math.min(1, cote / Math.max(im.naturalWidth, im.naturalHeight));
    const c = canvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k)); const x = ctx2d(c); x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.92);
  } catch (_) { return null; } finally { try { if (url) URL.revokeObjectURL(url); } catch (_) {} }
}
// L'aperçu d'un fond (la case du préréglage) : petit, dessiné une fois.
const APERCUS = new Map();
export function apercuFond(cle, vign = 0) {
  if (APERCUS.has(cle)) return APERCUS.get(cle);
  try { const w = 60, h = 80; const c = canvas(w, h); const x = ctx2d(c); const d = x.createImageData(w, h); d.data.set(pixelsFondSerie(cle, w, h, { vignette: vign })); x.putImageData(d, 0, 0);
    const u = c.toDataURL('image/png'); APERCUS.set(cle, u); return u; } catch (_) { return ''; }
}
