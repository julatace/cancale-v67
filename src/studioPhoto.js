// ── STUDIO PHOTO : CADRE GUIDE + DÉTOURAGE LOCAL (fonction n°33, 16 octobre) ──
//
// Retenue par Julien le 11 octobre (« studio photo + détourage »), sous la règle
// §2.9 : aucune fonction payante à l'usage sur SA clé pour les autres. Le
// détourage se fait donc D'ABORD sans IA payante, dans le navigateur :
//
//   · MODÈLE : U²-Netp (« u2netp », 4,6 Mo, ONNX), de Xuebin Qin et al.
//     LICENCE : Apache License 2.0 — vérifiée à la source le 16 octobre 2026 :
//     fichier LICENSE du dépôt github.com/xuebinqin/U-2-Net (« Apache License,
//     Version 2.0, January 2004 »). Usage commercial et redistribution permis,
//     avec la notice. La conversion ONNX utilisée est celle publiée par rembg
//     (github.com/danielgatis/rembg, licence MIT, release v0.0.0, sha256
//     309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8).
//     Les deux notices sont dans public/modeles/LICENCES-u2netp.txt.
//     ⚠️ ÉCARTÉS, et pourquoi : @imgly/background-removal (AGPL), RMBG-1.4 de
//     BRIA (licence non commerciale), le paquet npm @rmbg/model-u2netp (même
//     poids, mais AUCUNE licence déclarée sur le paquet : on ne s'y appuie pas).
//   · MOTEUR : onnxruntime-web 1.22.0 (Microsoft, licence MIT, page npm et
//     dépôt github.com/microsoft/onnxruntime), chargé DEPUIS cdn.jsdelivr.net, à
//     la demande — jamais au chargement de l'app. Le modèle est servi par VRM
//     lui-même (public/modeles/), lui aussi seulement au clic.
//
// Rien ne part chez un service : la photo reste dans le navigateur pendant le
// calcul. Aucune route serveur n'est ajoutée (plafond des 12 fonctions).
//
// ⚠️ QUALITÉ NON MESURÉE SUR DE VRAIES CHAUSSURES : u2netp est un modèle de
// « sujet saillant » léger. Sur un fond uni (ce que le cadre demande) il
// détoure correctement ; ses bords restent doux. L'écran le dit et garde
// TOUJOURS la photo d'origine à côté : jamais un remplacement silencieux.

import { modifierLigneCas } from './ligneCas.js';
export const ORT_VERSION = '1.22.0';
export const ORT_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
export const ORT_SCRIPT = `${ORT_BASE}ort.wasm.min.js`;
export const MODELE_URL = '/modeles/u2netp.onnx';
export const MODELE_TAILLE = 320;           // u2netp attend 1 × 3 × 320 × 320
export const RATIO_CADRE = 3 / 4;           // largeur / hauteur — le format portrait des annonces
export const PHOTOS_MAX_PAR_PAIRE = 20;     // LE plafond, le seul : les photos d'UNE ligne studio (§4.4 : une ligne bornée) = la taille d'une page d'un dossier (20 = le plafond de Vinted, 1er déc., rafale-plus) ; le dossier, lui, garde toutes ses photos en pages
export const ID_STUDIO = (cle) => `studio_photos_${cle}`;
// (1er déc., etagere-a-poster — Julien : « un dossier doit garder TOUTES mes photos ») LES PAGES D'UN DOSSIER : la ligne
// `studio_photos_{N°}` garde ses PHOTOS_MAX_PAR_PAIRE premières photos (tous ses lecteurs d'hier inchangés, la ligne reste bornée, §4.4) ; la
// suite va dans `studio_photos_{N°}_s2`, `_s3`… (PHOTOS_MAX_PAR_PAIRE par ligne). Aucune photo n'est jetée ; l'ordre est celui du dossier.
export const ID_PAGE_STUDIO = (cle, k) => (k <= 1 ? ID_STUDIO(cle) : `studio_photos_${cle}_s${k}`);
export const decouperPages = (photos, par = PHOTOS_MAX_PAR_PAIRE) => { const l = Array.isArray(photos) ? photos : []; const out = []; for (let i = 0; i < l.length; i += par) out.push(l.slice(i, i + par)); return out.length ? out : [[]]; };
// TOUTES les photos du dossier (la ligne, puis ses pages dans l'ordre) : { photos, pages } · null (une lecture ratée : pas su).
export const lireStudioTout = async (base, cle) => {
  try {
    // ⚠️ (7 déc., lot reglages-donnees) LA LIGNE EXACTE ET SES PAGES, rien d'autre (comme l'extension, `photosStudioToutes`).
    //    Avant : `like.studio_photos_3*` ramenait aussi les dossiers ENTIERS des N° 30–39 et 300–399 (photos en dataURL,
    //    §4.4), jetés ensuite par la regex. Maintenant : `eq` sur la ligne, `like` sur `…_s*` seulement.
    const id = `studio_photos_${cle}`;
    //    Dans `like`, `_` est un joker : échappé (`\_`) pour ne viser que `…_s` au sens propre.
    const r = await fetch(`${base.url}/rest/v1/app_data?or=(id.eq.${encodeURIComponent(id)},id.like.${encodeURIComponent(`${id}_s`.replace(/_/g, '\\_'))}*)&select=id,data->photos`, { headers: base.auth() });
    if (!r.ok) return null;
    const rows = await r.json(); if (!Array.isArray(rows)) return null;
    const re = new RegExp(`^studio_photos_${String(cle).replace(/[^\w]/g, '')}(?:_s(\\d+))?$`);
    const pages = rows.map((x) => { const m = re.exec(String(x && x.id || '')); return m ? { k: m[1] ? Number(m[1]) : 1, photos: Array.isArray(x.photos) ? x.photos : [] } : null; }).filter(Boolean).sort((a, b) => a.k - b.k);
    // (2 déc., attente-photos) Une photo lue DEUX fois (une réécriture de pages interrompue : src/studioPhoto.js `reecrireDossier`
    // copie d'abord les photos qui changent de page) n'est rendue qu'UNE fois, à sa 1re place : jamais une photo en double.
    const vus = new Set(); const photos = [];
    for (const p of pages.flatMap((x) => x.photos)) { const id = p && p.id != null ? String(p.id) : ''; if (id && vus.has(id)) continue; if (id) vus.add(id); photos.push(p); }
    return { photos, pages: pages.length, kMax: pages.reduce((a, x) => Math.max(a, x.k), 0), parPage: pages.map((x) => ({ k: x.k, ids: x.photos.map((p) => (p && p.id != null ? String(p.id) : '')) })) };
  } catch (_) { return null; }
};
// AJOUTER des photos à un dossier, sans plafond : relit tout, ajoute, redécoupe en pages, réécrit chaque page par
// `modifierStudio` (comparer-et-échanger). Une lecture ratée n'écrit RIEN.
export const ajouterPhotosDossier = async (base, cle, numero, nouvelles) => {
  const lu = await lireStudioTout(base, cle);
  if (!lu) return { ok: false, raison: 'lecture' };
  const pages = decouperPages([...lu.photos, ...(Array.isArray(nouvelles) ? nouvelles : [])]);
  for (let k = 1; k <= pages.length; k++) {
    const r = await modifierStudio(base, k <= 1 ? cle : `${cle}_s${k}`, numero, () => pages[k - 1]);
    if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture', page: k };
  }
  // (rafale-plus) Une page lue en trop après le redécoupage (pages plus grandes qu'avant) est VIDÉE : jamais une photo en double.
  for (let k = pages.length + 1; k <= (lu.pages || 0); k++) {
    const r = await modifierStudio(base, `${cle}_s${k}`, numero, () => []);
    if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture', page: k };
  }
  return { ok: true, n: pages.reduce((a, p) => a + p.length, 0), pages: pages.length };
};

// (2 déc., attente-photos — Julien : « ici je veux pouvoir modifier et ajouter des photos ») RÉÉCRIRE LE DOSSIER dans un
// nouvel ordre (ranger, couverture, retirer, ajouter, retoucher une photo). `changer(lues)` reçoit TOUTES les photos RELUES à
// l'instant (jamais la liste d'un écran : une photo ajoutée ailleurs entre-temps reste) et rend la nouvelle liste, ou null (refus :
// rien n'est écrit). Les gardes :
//   · une lecture ratée n'écrit RIEN ;
//   · chaque page est écrite par comparer-et-échanger ET seulement si elle contient encore ce qui a été lu (sinon `conflit`, on s'arrête) ;
//   · AUCUNE PHOTO PERDUE si l'écriture s'arrête au milieu : les photos qui CHANGENT de page sont d'abord copiées dans des pages de
//     secours (au-delà de la dernière) ; la relecture (`lireStudioTout`) ne rend qu'une fois une photo lue deux fois ; à la fin, les
//     pages de secours et les pages en trop sont vidées. Un dossier d'une seule page (≤ PHOTOS_MAX_PAR_PAIRE) s'écrit en UNE écriture.
// Rend { ok: true, photos } · { ok: false, raison: 'lecture' | 'refus' | 'conflit' | 'ecriture', page }.
export const reecrireDossier = async (base, cle, numero, changer) => {
  const lu = await lireStudioTout(base, cle);
  if (!lu) return { ok: false, raison: 'lecture' };
  let apres = null; try { apres = changer(lu.photos.slice()); } catch (_) { apres = null; }
  if (!Array.isArray(apres)) return { ok: false, raison: 'refus' };
  const idDe = (p) => (p && p.id != null ? String(p.id) : '');
  if (apres.some((p) => !idDe(p)) || new Set(apres.map(idDe)).size !== apres.length) return { ok: false, raison: 'refus' };
  const pages = decouperPages(apres);
  const avantK = new Map((lu.parPage || []).map((x) => [x.k, x.ids]));
  const pageDe = new Map(); for (const x of lu.parPage || []) for (const id of x.ids) if (id && !pageDe.has(id)) pageDe.set(id, x.k);
  const idCle = (k) => (k <= 1 ? cle : `${cle}_s${k}`);
  const memes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // Écrit la page k si elle contient encore `attendu` (les ids lus) ; rend null (fait) ou la raison.
  const ecrire = async (k, attendu, contenu) => {
    let conflit = false;
    const r = await modifierStudio(base, idCle(k), numero, (l) => { if (!memes(l.map(idDe), attendu)) { conflit = true; return false; } return contenu; });
    if (conflit) return 'conflit';
    return r && r.ok ? null : ((r && r.raison) || 'ecriture');
  };
  // 1. Les pages de secours : chaque photo déjà rangée qui change de page.
  const bouge = pages.flatMap((pg, i) => pg.filter((p) => pageDe.has(idDe(p)) && pageDe.get(idDe(p)) !== i + 1));
  const secours = bouge.length ? decouperPages(bouge) : [];
  const k0 = Math.max(lu.kMax || 0, pages.length);
  for (let j = 0; j < secours.length; j++) { const e = await ecrire(k0 + 1 + j, avantK.get(k0 + 1 + j) || [], secours[j]); if (e) return { ok: false, raison: e, page: k0 + 1 + j }; }
  // 2. Les pages, dans l'ordre.
  for (let k = 1; k <= pages.length; k++) {
    const e = await ecrire(k, avantK.get(k) || [], pages[k - 1]);
    if (e) return { ok: false, raison: e, page: k };
  }
  // 3. Les pages en trop (anciennes au-delà de la dernière, et les pages de secours) : vidées.
  const fin = Math.max(lu.kMax || 0, k0 + secours.length);
  for (let k = pages.length + 1; k <= fin; k++) {
    const attendu = k > k0 ? secours[k - k0 - 1].map(idDe) : (avantK.get(k) || []);
    if (!attendu.length) continue;
    const e = await ecrire(k, attendu, []);
    if (e) return { ok: false, raison: e, page: k };
  }
  return { ok: true, photos: apres, pages: pages.length };
};

// La plus grande zone au format du cadre, centrée, dans une image w × h.
// Sert au repli « fichier » (la photo est recadrée au même format que le cadre)
// et à la capture caméra (ce que l'écran montre DANS le cadre, `object-fit:cover`).
export const zoneCadre = (w, h, ratio = RATIO_CADRE) => {
  if (!(w > 0 && h > 0)) return null;
  let cw = w, ch = Math.round(w / ratio);
  if (ch > h) { ch = h; cw = Math.round(h * ratio); }
  return { x: Math.round((w - cw) / 2), y: Math.round((h - ch) / 2), w: cw, h: ch };
};

// Recadre une source dessinable (vidéo, image) au format du cadre et rend un
// JPEG. `null` si rien n'a pu être lu (jamais une image vide présentée comme une photo).
// (12 déc., studio-qualite) 1200 px, JPEG 0,9 (avant 900 px, 0,82 : « grisâtre, moche ») ; canvas sRGB sans alpha.
export const recadrer = (source, sw, sh, { largeur = 1200, qualite = 0.9 } = {}) => {
  const z = zoneCadre(sw, sh); if (!z) return null;
  const w = Math.min(largeur, z.w), h = Math.round(w / RATIO_CADRE);
  try {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    let g = null; try { g = cv.getContext('2d', { alpha: false, colorSpace: 'srgb' }); } catch (_) { g = null; }
    if (!g) g = cv.getContext('2d');
    try { g.imageSmoothingQuality = 'high'; } catch (_) {}
    g.drawImage(source, z.x, z.y, z.w, z.h, 0, 0, w, h);
    const url = cv.toDataURL('image/jpeg', qualite);
    return /^data:image\/jpeg/.test(url) ? url : null;
  } catch (_) { return null; }
};

const chargerImage = (src) => new Promise((ok, ko) => {
  const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('image illisible')); im.src = src;
});

export const recadrerFichier = async (file) => {
  if (!file) return null;
  const url = URL.createObjectURL(file);
  try { const im = await chargerImage(url); return recadrer(im, im.naturalWidth, im.naturalHeight); }
  catch (_) { return null; }
  finally { URL.revokeObjectURL(url); }
};

// ── Lecture / écriture de la ligne de la paire ───────────────────────────────
// `base` = { url, auth(extra), withOwner(row), conflit() } fourni par App.jsx.
// Trois états (« rien lu » ne vaut pas « rien ») : un objet = lu (éventuellement
// vide), `null` = la base n'a pas répondu.
export const lireStudio = async (base, cle) => {
  try {
    const r = await fetch(`${base.url}/rest/v1/app_data?id=eq.${encodeURIComponent(ID_STUDIO(cle))}&select=data`, { headers: base.auth() });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const d = rows[0] && rows[0].data;
    return { photos: (d && Array.isArray(d.photos)) ? d.photos : [], numero: (d && d.numero) || cle };
  } catch (_) { return null; }
};

// Lire-fusionner-réécrire, GARDÉ : une lecture ratée n'écrit rien (sinon la
// ligne repartirait avec la seule photo du moment — la famille §5 qui détruit).
// (12 nov., revue de robustesse, point 40) Par COMPARER-ET-ÉCHANGER sur `data.rev`
// (src/ligneCas.js) : deux photos ajoutées vite à la suite, ou depuis deux appareils,
// restent toutes les deux — la seconde écriture repart de la ligne RELUE, plus de
// la liste lue avant la première. `changer` peut être rejoué (devancé ⇒ relu).
export const modifierStudio = async (base, cle, numero, changer) => {
  let photos = null, rien = false;
  const res = await modifierLigneCas({ base: base.url, id: ID_STUDIO(cle), entetes: (x) => base.auth(x), estampille: (o) => base.withOwner(o),
    modifier: (actuel) => {
      const lues = (actuel && Array.isArray(actuel.photos)) ? actuel.photos : [];
      const p = changer(lues.slice());
      if (p === false) { photos = lues; rien = true; return undefined; }
      photos = p; rien = false;
      return { ...(actuel || {}), numero, cle, photos: p, majAt: new Date().toISOString() };
    } });
  if (!res.ok) return { ok: false, raison: res.raison === 'lecture' ? 'lecture' : 'ecriture', statut: res.statut };
  return rien ? { ok: true, photos, rien: true } : { ok: true, photos };
};

// ── Détourage local ──────────────────────────────────────────────────────────
let _ort = null, _session = null;
const chargerOrt = () => {
  if (_ort) return _ort;
  _ort = new Promise((ok, ko) => {
    if (typeof window !== 'undefined' && window.ort && window.ort.InferenceSession) return ok(window.ort);
    const s = document.createElement('script');
    s.src = ORT_SCRIPT; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = () => (window.ort && window.ort.InferenceSession) ? ok(window.ort) : ko(new Error('moteur illisible'));
    s.onerror = () => ko(new Error('moteur injoignable'));
    document.head.appendChild(s);
  }).then((ort) => {
    ort.env.wasm.wasmPaths = ORT_BASE;
    ort.env.wasm.numThreads = 1;        // pas de SharedArrayBuffer sans isolation d'origine
    ort.env.wasm.proxy = false;
    return ort;
  });
  _ort.catch(() => { _ort = null; });   // un échec n'est pas définitif : le clic suivant réessaie
  return _ort;
};
const chargerSession = () => {
  if (_session) return _session;
  _session = chargerOrt().then(async (ort) => {
    const r = await fetch(MODELE_URL);
    if (!r.ok) throw new Error('modèle injoignable');
    const buf = await r.arrayBuffer();
    return ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
  });
  _session.catch(() => { _session = null; });
  return _session;
};

const MOY = [0.485, 0.456, 0.406], ECT = [0.229, 0.224, 0.225];

// Rend { ok:true, img } (PNG ou WebP AVEC transparence) ou { ok:false, raison }.
export const detourerLocal = async (srcDataUrl, { largeur = 720 } = {}) => {
  let im;
  try { im = await chargerImage(srcDataUrl); } catch (_) { return { ok: false, raison: 'photo illisible' }; }
  let session, ort;
  try { session = await chargerSession(); ort = await chargerOrt(); }
  catch (e) { return { ok: false, raison: (e && e.message) || 'chargement impossible' }; }
  try {
    const T = MODELE_TAILLE;
    const cv = document.createElement('canvas'); cv.width = T; cv.height = T;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(im, 0, 0, T, T);
    const px = cx.getImageData(0, 0, T, T).data;
    let max = 0; for (let i = 0; i < px.length; i += 4) { max = Math.max(max, px[i], px[i + 1], px[i + 2]); }
    if (!max) max = 255;
    const n = T * T, entree = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) entree[c * n + i] = (px[i * 4 + c] / max - MOY[c]) / ECT[c];
    const sortie = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', entree, [1, 3, T, T]) });
    const pred = sortie[session.outputNames[0]].data;
    let mi = Infinity, ma = -Infinity; for (let i = 0; i < n; i++) { const v = pred[i]; if (v < mi) mi = v; if (v > ma) ma = v; }
    const et = (ma - mi) || 1;
    const masque = cx.createImageData(T, T);
    for (let i = 0; i < n; i++) { const a = Math.round(((pred[i] - mi) / et) * 255); masque.data[i * 4] = 255; masque.data[i * 4 + 1] = 255; masque.data[i * 4 + 2] = 255; masque.data[i * 4 + 3] = a; }
    cx.putImageData(masque, 0, 0);
    const w = Math.min(largeur, im.naturalWidth), h = Math.round(w * im.naturalHeight / im.naturalWidth);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const ox = out.getContext('2d', { willReadFrequently: true });
    ox.drawImage(cv, 0, 0, w, h);                    // le masque, agrandi
    const alpha = ox.getImageData(0, 0, w, h).data;
    ox.clearRect(0, 0, w, h); ox.drawImage(im, 0, 0, w, h);
    const img = ox.getImageData(0, 0, w, h);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = alpha[i];
    ox.putImageData(img, 0, 0);
    let url = out.toDataURL('image/webp', 0.9);
    if (!/^data:image\/webp/.test(url)) url = out.toDataURL('image/png');   // Safari ancien : PNG
    return { ok: true, img: url };
  } catch (e) { return { ok: false, raison: 'calcul impossible dans ce navigateur' }; }
};
