// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — LIRE UNE PHOTO (23 déc. 2026, photos-en-vrac). Dans le navigateur, rien n'est envoyé :
//   1. 'heure'     : l'heure de prise de vue (EXIF, src/serie/vrac/exif.js), sinon la date du fichier ;
//   2. 'vignette'  : la miniature (240 px) — la photo entière n'est décodée qu'ici et pour la publication ;
//   3. 'empreinte' : l'empreinte locale (couleurs de l'article, forme, intercalaire) ;
//   4. 'marque'    : le N° d'une marque VRM (la règle du scanner), le séparateur.
//  Chaque étape est annoncée par `surEtape` AU MOMENT où son calcul finit : l'animation suit les calculs, jamais l'inverse.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { heureExif, OCTETS_EXIF } from './exif.js';
import { calculerEmpreinte, lireSeparateur } from './calculs.js';

let _w, _n = 0; const attentes = new Map();
function travailleur() {
  if (_w !== undefined) return _w;
  _w = null;
  try {
    if (typeof Worker === 'function' && typeof OffscreenCanvas !== 'undefined' && !(typeof window !== 'undefined' && window.__vrmVracSansWorker)) {
      _w = new Worker(new URL('./vrac.worker.js', import.meta.url), { type: 'module' });
      _w.onmessage = (e) => { const d = e.data || {}; const f = attentes.get(d.n); if (f) { f(d); if (d.fin) attentes.delete(d.n); } };
      _w.onerror = () => { for (const f of attentes.values()) f({ etape: 'erreur', fin: true }); attentes.clear(); try { _w.terminate(); } catch (_) {} _w = null; };
    }
  } catch (_) { _w = null; }
  return _w;
}

async function decoderIci(fichier) {
  let url = '';
  try {
    url = URL.createObjectURL(fichier);
    const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const W = im.naturalWidth, H = im.naturalHeight;
    const octets = (k) => { const w = Math.max(3, Math.round(W * k)), h = Math.max(3, Math.round(H * k)); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); return { c, data: g.getImageData(0, 0, w, h).data, w, h }; };
    return { W, H, octets };
  } finally { try { if (url) URL.revokeObjectURL(url); } catch (_) {} }
}
const rendre = () => new Promise((ok) => setTimeout(ok, 0));

// `fichier` : File/Blob ; `surEtape(etape, valeurs)`. Rend { t, tSource, vignette (Blob|null), emp, sep, w, h } ou { erreur }.
export async function lirePhotoVrac(fichier, surEtape = () => {}) {
  const out = { t: null, tSource: null, vignette: null, emp: null, sep: null };
  // 1. L'heure
  try { const buf = await fichier.slice(0, OCTETS_EXIF).arrayBuffer(); const e = heureExif(buf); if (e) { out.t = e.ms; out.tSource = 'exif'; } } catch (_) {}
  if (out.t == null && Number.isFinite(fichier.lastModified) && fichier.lastModified > 0) { out.t = fichier.lastModified; out.tSource = 'fichier'; }
  surEtape('heure', { t: out.t, tSource: out.tSource });
  // 2–4. Le décodage et les calculs
  const w = travailleur();
  if (w) {
    const fin = await new Promise((ok) => { const n = ++_n; attentes.set(n, (d) => {
      if (d.etape === 'vignette') { out.vignette = d.vignette || null; out.w = d.w; out.h = d.h; surEtape('vignette', { vignette: out.vignette }); }
      else if (d.etape === 'empreinte') { out.emp = d.emp || null; surEtape('empreinte', { emp: out.emp }); }
      else if (d.etape === 'marque') { out.sep = d.sep || null; surEtape('marque', { sep: out.sep }); }
      if (d.fin) ok(d); });
      try { w.postMessage({ n, blob: fichier }); } catch (_) { attentes.delete(n); ok({ etape: 'erreur' }); } });
    if (fin.etape === 'erreur' && !out.vignette) return { ...out, erreur: 'illisible' };
    return out;
  }
  try {
    const d = await decoderIci(fichier);
    const v = d.octets(Math.min(1, 240 / Math.max(d.W, d.H)));
    out.vignette = await new Promise((ok) => v.c.toBlob((b) => ok(b), 'image/jpeg', 0.78)); out.w = d.W; out.h = d.H; surEtape('vignette', { vignette: out.vignette }); await rendre();
    out.emp = calculerEmpreinte(d.octets(Math.min(1, 96 / Math.max(d.W, d.H)))); surEtape('empreinte', { emp: out.emp }); await rendre();
    out.sep = lireSeparateur(d.octets(Math.min(1, 1600 / Math.max(d.W, d.H)))); surEtape('marque', { sep: out.sep });
    return out;
  } catch (_) { return { ...out, erreur: 'illisible' }; }
}
