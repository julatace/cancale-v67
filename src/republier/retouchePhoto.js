// ═══════════════════════════════════════════════════════════════════════════
// LA RETOUCHE PHOTO PAR PHOTO DE « REPUBLIER » — UNE SEULE RÈGLE DE RENDU (20 déc., repub-photos)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc., choisi par lui dans une question : « Retoucher moi-même ») : « les photos sont d'office modifiées […] on n'a
// pas l'interface où on peut modifier nous-mêmes les photos », « avec les paramètres qu'on veut ». Avant de lancer, il voit
// CHAQUE photo de CHAQUE article ; il peut la tourner (quart de tour, redresser au dixième de degré), la recadrer (Original,
// 4:5, 1:1, 3:4), zoomer, la déplacer dans le cadre, régler lumière / contraste / saturation, changer l'ordre, en retirer une,
// ou la garder telle quelle. RIEN n'est modifié sans qu'il le voie : une photo qu'il n'a pas touchée part INTACTE (les octets
// lus chez Vinted, sans réencodage quand c'est déjà un JPEG).
//
// CE FICHIER EST LA RÈGLE, et la seule :
//   · l'app l'exécute pour l'APERÇU de l'éditeur (src/republier/EditeurRetouche.jsx : le rendu au repos est `rendreRetouche` sur
//     la photo réduite ; pendant le geste, la toile pose la MÊME géométrie par `transformToile`) ;
//   · l'extension l'exécute pour l'ENVOI (copie empaquetée telle quelle dans `<gardes-app>` par
//     scripts/recopier-gardes-extension.cjs — jamais réécrite à la main) : `photoRetouchee` décode la photo, appelle
//     `rendreRetouche` sur ses pixels, encode en JPEG 0,95.
// Le PLAN d'un article (`{ vues, photos }`) voyage dans la commande « republier » (src/aDistance.js) ; l'extension le pose sur
// SA liste de photos par `appliquerPlanPhotos` : une photo qu'il n'a pas vue, ou une photo de son plan qui n'est plus là ⇒ RIEN
// ne part (« les photos ont changé »), jamais un envoi qu'il n'a pas vu.
// Aucune retouche ici ne sert à tromper la détection de doublons de Vinted (CLAUDE.md §3 refuse les photos « anti-doublon ») :
// ce sont SES gestes, visibles, sur SES photos — de la présentation.
import { appliquerCouleursPixels } from '../republierReglages.js';

export const CADRES_RETOUCHE = Object.freeze(['original', '4:5', '1:1', '3:4']);
const RAPPORTS = { '4:5': 4 / 5, '1:1': 1, '3:4': 3 / 4 };
// q : quarts de tour dans le sens des aiguilles (0–3) · rot : redresser, en degrés (±45, au dixième) · zoom 1–4 (1 = le cadre
// couvert au plus juste) · x, y : la place de la photo dans le cadre (−1 … 1 de la marge disponible, 0 = centrée) · cadre ·
// bright / contrast / sat : les couleurs (mêmes bornes et mêmes formules que les réglages de Republier).
export const RETOUCHE_NEUTRE = Object.freeze({ q: 0, rot: 0, zoom: 1, x: 0, y: 0, cadre: 'original', bright: 1, contrast: 1, sat: 1 });
export const BORNES_RETOUCHE = Object.freeze({ rot: [-45, 45, 0.1], zoom: [1, 4, 0.01], x: [-1, 1, 0.001], y: [-1, 1, 0.001], bright: [0.5, 1.5, 0.01], contrast: [0.5, 1.5, 0.01], sat: [0, 2, 0.01] });
export const PHOTOS_REPUB_MAX = 20;

const arrondi = (v, pas) => Math.round(v / pas) * pas;
const borne = (v, [a, b, pas], d) => { const n = Number(v); if (!Number.isFinite(n)) return d; const x = Math.min(b, Math.max(a, n)); return Number(arrondi(x, pas).toFixed(4)); };
export function bornerRetouche(r) {
  const x = r && typeof r === 'object' ? r : {};
  const q = Number.isFinite(Number(x.q)) ? (((Math.round(Number(x.q)) % 4) + 4) % 4) : 0;
  const o = { q };
  for (const k of Object.keys(BORNES_RETOUCHE)) o[k] = borne(x[k], BORNES_RETOUCHE[k], RETOUCHE_NEUTRE[k]);
  o.cadre = CADRES_RETOUCHE.includes(String(x.cadre)) ? String(x.cadre) : 'original';
  for (const k of Object.keys(o)) if (o[k] === 0 && Object.is(o[k], -0)) o[k] = 0;
  return o;
}
export function retoucheNeutre(r) { const x = bornerRetouche(r); return Object.keys(RETOUCHE_NEUTRE).every((k) => x[k] === RETOUCHE_NEUTRE[k]); }
const couleursNeutres = (x) => x.bright === 1 && x.contrast === 1 && x.sat === 1;
// La forme COURTE d'une retouche (ce qui voyage) : seulement ce qui n'est pas neutre ; neutre ⇒ null.
export function retoucheCourte(r) {
  const x = bornerRetouche(r);
  if (retoucheNeutre(x)) return null;
  const o = {};
  for (const k of Object.keys(RETOUCHE_NEUTRE)) if (x[k] !== RETOUCHE_NEUTRE[k]) o[k] = x[k];
  return o;
}

// ── LA GÉOMÉTRIE ─────────────────────────────────────────────────────────────
// La photo W×H, tournée de q quarts de tour (taille Wt×Ht), puis vue à travers un cadre ow×oh de SON rapport (Original = celui
// de la photo tournée : le plus grand cadre qui tient dans la photo, à sa résolution). Redressée de `rot`, la photo est agrandie
// JUSTE ASSEZ pour que le cadre reste entièrement dedans (S0 : aucun coin vide, ni blanc ni noir), puis du zoom choisi ; son
// centre se déplace dans la marge qui reste (x, y), jamais au-delà (aucun bord vide non plus).
// Un point p du cadre (centré) vient du point u = c + R(−rot)·p / S de la photo tournée.
export function geometrieRetouche(r, W, H) {
  const x = bornerRetouche(r);
  const w0 = Math.max(1, Math.round(Number(W) || 1)), h0 = Math.max(1, Math.round(Number(H) || 1));
  const impair = x.q % 2 === 1;
  const Wt = impair ? h0 : w0, Ht = impair ? w0 : h0;
  const A = x.cadre === 'original' ? Wt / Ht : RAPPORTS[x.cadre];
  let ow, oh;
  if (Wt / Ht > A) { oh = Ht; ow = Math.max(1, Math.min(Wt, Math.round(Ht * A))); } else { ow = Wt; oh = Math.max(1, Math.min(Ht, Math.round(Wt / A))); }
  const a = x.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const S0 = Math.max((ow * c + oh * s) / Wt, (ow * s + oh * c) / Ht);
  const S = S0 * x.zoom;
  const vw = ow / S, vh = oh / S;
  const mx = Math.max(0, Wt / 2 - (vw * c + vh * s) / 2), my = Math.max(0, Ht / 2 - (vw * s + vh * c) / 2);
  let cx = Wt / 2 + x.x * mx, cy = Ht / 2 + x.y * my;
  // Sans rotation fine ni zoom : la photo est copiée pixel pour pixel (le coin du cadre sur un pixel entier, aucun lissage).
  const exacte = x.rot === 0 && Math.abs(S - 1) < 1e-9;
  if (exacte) { cx = Math.min(Wt - ow / 2, Math.max(ow / 2, Math.round(cx - ow / 2) + ow / 2)); cy = Math.min(Ht - oh / 2, Math.max(oh / 2, Math.round(cy - oh / 2) + oh / 2)); }
  return { W: w0, H: h0, q: x.q, Wt, Ht, ow, oh, a, S: exacte ? 1 : S, cx, cy, exacte, x };
}
// La même géométrie pour une toile 2D (l'aperçu pendant le geste) : `k` = la taille d'affichage ÷ la taille de sortie.
// translate(ow/2, oh/2) · scale(S) · rotate(rot) · translate(−c) · (le quart de tour) · drawImage(photo, 0, 0, W, H).
export function transformToile(ctx, g, k = 1) {
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.translate(g.ow / 2, g.oh / 2); ctx.scale(g.S, g.S); ctx.rotate(g.a); ctx.translate(-g.cx, -g.cy);
  if (g.q === 1) { ctx.translate(g.H, 0); ctx.rotate(Math.PI / 2); }
  else if (g.q === 2) { ctx.translate(g.W, g.H); ctx.rotate(Math.PI); }
  else if (g.q === 3) { ctx.translate(0, g.W); ctx.rotate(-Math.PI / 2); }
}
// Le point (continu) de la photo d'ORIGINE d'un point (continu) de la photo tournée.
function versOrigine(g, u, v) {
  if (g.q === 1) return [v, g.H - u];
  if (g.q === 2) return [g.W - u, g.H - v];
  if (g.q === 3) return [g.W - v, u];
  return [u, v];
}

let _lut = null;
const LUT_PAS = 1024;
function lut() {
  if (_lut) return _lut;
  const t = new Float32Array(3 * LUT_PAS + 1);
  for (let i = 0; i <= 3 * LUT_PAS; i++) { const v = i / LUT_PAS; t[i] = v === 0 ? 1 : v >= 3 ? 0 : (3 * Math.sin(Math.PI * v) * Math.sin(Math.PI * v / 3)) / (Math.PI * Math.PI * v * v); }
  return (_lut = t);
}
// LE RENDU : `src` RGBA W×H (Uint8ClampedArray ou Uint8Array) → { data, w, h } (Uint8ClampedArray RGBA ow×oh).
// Copie exacte quand la géométrie tombe sur des pixels entiers (quart de tour, recadrage sans zoom) ; sinon filtre de Lanczos
// (a = 3, la règle « nette » de Republier), un point lu hors de la photo prend le pixel du bord (jamais un fond).
// Les couleurs ensuite (`appliquerCouleursPixels`, la formule des réglages de Republier).
export function rendreRetouche(src, W, H, r) {
  const g = geometrieRetouche(r, W, H);
  const { ow, oh } = g, w = g.W, h = g.H;
  const out = new Uint8ClampedArray(ow * oh * 4);
  if (g.exacte) {
    const x0 = Math.round(g.cx - ow / 2), y0 = Math.round(g.cy - oh / 2);
    for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) {
      const [sx, sy] = versOrigine(g, x0 + i + 0.5, y0 + j + 0.5);
      const p = (Math.floor(sy) * w + Math.floor(sx)) * 4, o = (j * ow + i) * 4;
      out[o] = src[p]; out[o + 1] = src[p + 1]; out[o + 2] = src[p + 2]; out[o + 3] = src[p + 3];
    }
  } else {
    const L = lut();
    const ca = Math.cos(g.a) / g.S, sa = Math.sin(g.a) / g.S;
    const wx = new Float32Array(6), wy = new Float32Array(6);
    for (let j = 0; j < oh; j++) {
      const py = j + 0.5 - oh / 2;
      for (let i = 0; i < ow; i++) {
        const px = i + 0.5 - ow / 2;
        const [ux, uy] = versOrigine(g, g.cx + ca * px + sa * py, g.cy - sa * px + ca * py);
        const sx = ux - 0.5, sy = uy - 0.5;
        const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
        let tx = 0, ty = 0;
        for (let k = 0; k < 6; k++) {
          const ex = Math.abs(fx - (k - 2)), ey = Math.abs(fy - (k - 2));
          wx[k] = ex >= 3 ? 0 : L[Math.round(ex * LUT_PAS)]; tx += wx[k];
          wy[k] = ey >= 3 ? 0 : L[Math.round(ey * LUT_PAS)]; ty += wy[k];
        }
        let R = 0, G = 0, B = 0, Aa = 0;
        for (let jj = 0; jj < 6; jj++) {
          const kj = wy[jj] / ty; if (!kj) continue;
          let yy = iy + jj - 2; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy;
          const ligne = yy * w;
          for (let k = 0; k < 6; k++) {
            const kk = (wx[k] / tx) * kj; if (!kk) continue;
            let xx = ix + k - 2; xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx;
            const p = (ligne + xx) * 4;
            R += src[p] * kk; G += src[p + 1] * kk; B += src[p + 2] * kk; Aa += src[p + 3] * kk;
          }
        }
        const o = (j * ow + i) * 4;
        out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = Aa;
      }
    }
  }
  if (!couleursNeutres(g.x)) appliquerCouleursPixels(out, { bright: g.x.bright, contrast: g.x.contrast, sat: g.x.sat });
  return { data: out, w: ow, h: oh };
}

// ── LES PHOTOS D'UN ARTICLE ET LE PLAN ───────────────────────────────────────
// L'identité d'une photo Vinted : le dossier de son fichier (`01_0121e_hsUzFGeDP3Vk`), le même quelle que soit sa taille
// (f800, t/…) — la règle de l'extension (`clePhotoRepub`). Sans ce motif : l'adresse sans sa requête.
export function cleDePhoto(u) {
  const m = /\/(\d\d_[0-9a-f]{3,8}_[A-Za-z0-9]{6,})\//.exec(String(u || ''));
  return m ? m[1] : String(u || '').split('?')[0];
}
const estPhotoVinted = (u) => typeof u === 'string' && /^https:\/\/images\d*\.vinted\.net\//i.test(u);
// La liste que l'extension enverra (les mêmes sources, dans le même ordre : la fiche lue, puis l'annonce enregistrée ; une
// photo par identité, 20 au plus) : [{ k, u }].
export function listePhotosRepub(listes, max = PHOTOS_REPUB_MAX) {
  const vues = new Map(), ordre = [];
  for (const l of Array.isArray(listes) ? listes : []) for (const u of Array.isArray(l) ? l : []) {
    if (!estPhotoVinted(u)) continue;
    const k = cleDePhoto(u);
    if (!vues.has(k)) { vues.set(k, u); ordre.push(k); }
  }
  return ordre.slice(0, max).map((k) => ({ k, u: vues.get(k) }));
}
const cleOk = (k) => typeof k === 'string' && k.length >= 3 && k.length <= 300 && !/[\s"'<>]/.test(k);
// Le plan d'un article : `vues` (TOUTES les photos qu'il a vues, dans l'ordre de l'annonce) et `photos` (celles qu'il garde,
// dans SON ordre, chacune avec SA retouche ou rien). `null` = pas de plan (il n'a rien changé : tout part comme lu, intact).
export function planPhotos(vues, photos) {
  const v = (Array.isArray(vues) ? vues : []).map(String).filter(cleOk);
  if (!v.length || v.length > PHOTOS_REPUB_MAX || new Set(v).size !== v.length) return null;
  const vus = new Set(v), pris = new Set(), p = [];
  for (const x of Array.isArray(photos) ? photos : []) {
    const k = String(x && x.k);
    if (!vus.has(k) || pris.has(k)) return null;
    pris.add(k);
    const r = retoucheCourte(x && x.r);
    p.push(r ? { k, r } : { k });
  }
  if (!p.length) return null;
  const inchange = p.length === v.length && p.every((x, i) => x.k === v[i] && !x.r);
  return inchange ? null : { vues: v, photos: p };
}
// Le plan posé sur la liste de l'EXTENSION (`urls`, `autres` : ses deux formes de chaque photo, même ordre). Rend
// { ok: true, urls, autres, retouches } (retouches[i] = la retouche de la i-ième photo envoyée, ou null = intacte) ou
// { ok: false, code, detail } — jamais un envoi qu'il n'a pas vu. (train 7) La PHRASE est dite par l'extension seule
// (`raisonPlanPhotos`, background.js) : ce module de l'app ne porte aucun texte (audit-traduction-restes). `strict` (défaut) : la liste doit être exactement celle
// qu'il a vue ; sinon (brouillon refait depuis l'annonce enregistrée) : chaque photo gardée doit y être.
export function appliquerPlanPhotos(urls, autres, plan, strict = true) {
  const u0 = Array.isArray(urls) ? urls : [], a0 = Array.isArray(autres) ? autres : [];
  if (!plan) return { ok: true, urls: u0, autres: a0, retouches: null };
  const p = planPhotos(plan.vues, plan.photos);
  if (!p) return { ok: false, code: 'plan-photos', detail: 'illisible' };
  const cles = u0.map(cleDePhoto);
  const ici = new Map(cles.map((k, i) => [k, i]));
  if (strict && (cles.length !== p.vues.length || p.vues.some((k) => !ici.has(k)))) return { ok: false, code: 'photos-changees', detail: 'vues' };
  if (p.photos.some((x) => !ici.has(x.k))) return { ok: false, code: 'photos-changees', detail: 'gardee' };
  const idx = p.photos.map((x) => ici.get(x.k));
  return { ok: true, urls: idx.map((i) => u0[i]), autres: idx.map((i) => a0[i] || null), retouches: p.photos.map((x) => (x.r ? bornerRetouche(x.r) : null)) };
}
