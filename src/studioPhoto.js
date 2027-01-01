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
// (18 déc.) QUALITÉ MESURÉE sur un banc de photos libres (docs/passation/2026-12-18-sans-cle-detourage.md) :
// u2netp est un modèle « sujet saillant » léger ; ses bords sont affinés (src/studioDetourage.js). L'écran garde
// TOUJOURS la photo d'origine à côté : jamais un remplacement silencieux.

import { modifierLigneCas } from './ligneCas.js';
import { resoudrePhotos, noterEnLigne, hydrater, versStockage, sonderStockage, televerser, vignetteDe } from './studioStockage.js';
import { rendreSurFond } from './studioDetourage.js';
import { jugerMasque, sansTaches } from './serie/masqueFiable.js';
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
// (24 déc., studio-storage) Les images rangées dans Storage (références `stockage:studio/…`, src/studioStockage.js) sont
// rendues en data-URL ; une qui ne se relit pas ⇒ null (pas su). `{ resoudre: false }` : les références restent (écriture
// qui n'a pas besoin des images, ex. ajouter à la suite).
// (27 déc., vers-ebay) LES ORIGINAUX (`…-orig-0`, rangés à côté des photos retouchées par « Nouvel article » et la série) ne sont JAMAIS
// des photos à publier : chaque vue partait deux fois sur eBay, la version brute comprise. Les lecteurs les écartent ici, à un seul
// endroit ; les écritures du dossier les gardent (`originaux: true`), derrière les autres.
export const estOriginal = (p) => /-orig-\d+$/.test(String((p && p.id != null ? p.id : p) || ''));
export const sansOriginaux = (l) => (Array.isArray(l) ? l : []).filter((p) => !estOriginal(p));
export const lireStudioTout = async (base, cle, { resoudre = true, originaux = false } = {}) => {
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
    noterEnLigne(photos);
    const voulues = originaux ? photos : sansOriginaux(photos);
    const vues = resoudre ? await resoudrePhotos(base, voulues) : voulues;
    if (!vues) return null;
    return { photos: vues, pages: pages.length, kMax: pages.reduce((a, x) => Math.max(a, x.k), 0), parPage: pages.map((x) => ({ k: x.k, ids: x.photos.map((p) => (p && p.id != null ? String(p.id) : '')) })) };
  } catch (_) { return null; }
};
// AJOUTER des photos à un dossier, sans plafond : relit tout, ajoute, redécoupe en pages, réécrit chaque page par
// `modifierStudio` (comparer-et-échanger). Une lecture ratée n'écrit RIEN.
export const ajouterPhotosDossier = async (base, cle, numero, nouvelles) => {
  const lu = await lireStudioTout(base, cle, { resoudre: false, originaux: true });
  if (!lu) return { ok: false, raison: 'lecture' };
  const toutes = [...lu.photos, ...(Array.isArray(nouvelles) ? nouvelles : [])];
  const pages = decouperPages([...sansOriginaux(toutes), ...toutes.filter(estOriginal)]);   // les originaux derrière
  for (let k = pages.length; k >= 1; k--) {   // de la dernière à la 1re : une photo qui change de page n'est jamais absente des deux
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
  const lu = await lireStudioTout(base, cle, { originaux: true });
  if (!lu) return { ok: false, raison: 'lecture' };
  let apres = null; try { apres = changer(sansOriginaux(lu.photos)); } catch (_) { apres = null; }
  if (!Array.isArray(apres)) return { ok: false, raison: 'refus' };
  apres = [...sansOriginaux(apres), ...lu.photos.filter(estOriginal)];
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
  return { ok: true, photos: sansOriginaux(apres), pages: pages.length };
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
    const photos = await resoudrePhotos(base, (d && Array.isArray(d.photos)) ? sansOriginaux(d.photos) : []);
    if (!photos) return null;   // (24 déc.) une image de Storage qui ne se relit pas : pas su
    return { photos, numero: (d && d.numero) || cle };
  } catch (_) { return null; }
};

// Lire-fusionner-réécrire, GARDÉ : une lecture ratée n'écrit rien (sinon la
// ligne repartirait avec la seule photo du moment — la famille §5 qui détruit).
// (12 nov., revue de robustesse, point 40) Par COMPARER-ET-ÉCHANGER sur `data.rev`
// (src/ligneCas.js) : deux photos ajoutées vite à la suite, ou depuis deux appareils,
// restent toutes les deux — la seconde écriture repart de la ligne RELUE, plus de
// la liste lue avant la première. `changer` peut être rejoué (devancé ⇒ relu).
// (24 déc., studio-storage) LES NOUVELLES IMAGES DANS STORAGE (src/studioStockage.js) : `changer` reçoit la ligne relue
// (références déjà relues ⇒ leurs data-URL) ; ce qu'il rend est rangé par `versStockage` — une data-URL relue de Storage
// redevient sa référence, une ancienne (déjà dans la base) y reste, une NOUVELLE manque : l'écriture n'a pas lieu, la
// nouvelle est téléversée, puis tout est rejoué (`changer` peut l'être). Seau absent ou téléversement refusé ⇒ rangée
// dans la base comme avant (`rangement: 'base'`). Rend en plus `rangement` : 'stockage' · 'base' · '' (rien de neuf).
export const modifierStudio = async (base, cle, numero, changer) => {
  const televerses = new Map();
  let enBase = false, neuves = false, pourquoiBase = '';
  for (let tour = 0; tour < 3; tour++) {
    let photos = null, rien = false, manquants = null;
    const res = await modifierLigneCas({ base: base.url, id: ID_STUDIO(cle), entetes: (x) => base.auth(x), estampille: (o) => base.withOwner(o),
      modifier: (actuel) => {
        const brutes = (actuel && Array.isArray(actuel.photos)) ? actuel.photos : [];
        noterEnLigne(brutes);
        const lues = hydrater(brutes);
        const p = changer(lues.slice());
        if (p === false) { photos = lues; rien = true; return undefined; }
        const v = versStockage(p, brutes, { televerses, enBase });
        if (v.manquants.length) { manquants = v.manquants; return undefined; }
        photos = p; rien = false;
        return { ...(actuel || {}), numero, cle, photos: v.photos, majAt: new Date().toISOString() };
      } });
    if (manquants) {
      neuves = true;
      // (24 déc., train app 7 — la 078 est APPLIQUÉE) Une nouvelle photo ne part dans le seau QUE si l'extension de CE
      // navigateur sait relire une référence `stockage:` (capacité `studiostockage`, train d'extension 19) : sinon une
      // publication lancée depuis une extension plus ancienne sauterait la photo. Pas su, pas à jour, pas d'extension ⇒ la
      // base, comme avant, et c'est dit (`pourquoiBase: 'extension'`).
      if (!(typeof base.extLitStockage === 'function' && base.extLitStockage() === true)) { enBase = true; pourquoiBase = 'extension'; continue; }
      const pret = (await sonderStockage(base)) === 'pret';
      if (!pret) { enBase = true; pourquoiBase = 'seau'; continue; }
      for (const m of manquants) {
        if (televerses.has(m.url)) continue;
        const ref = await televerser(base, String(cle).replace(/_s\d+$/, ''), m.id, m.champ, m.url);
        if (!ref) { enBase = true; pourquoiBase = 'televersement'; break; }
        televerses.set(m.url, { ref, vignette: m.champ === 'img' ? await vignetteDe(m.url) : '' });
      }
      continue;
    }
    if (!res.ok) return { ok: false, raison: res.raison === 'lecture' ? 'lecture' : 'ecriture', statut: res.statut };
    const rangement = !neuves && !televerses.size ? '' : (enBase ? 'base' : 'stockage');
    const dit = rangement === 'base' && pourquoiBase ? { pourquoiBase } : {};
    return rien ? { ok: true, photos, rien: true, rangement, ...dit } : { ok: true, photos, rangement, ...dit };
  }
  return { ok: false, raison: 'ecriture' };
};

// ── Détourage local ──────────────────────────────────────────────────────────
// (18 déc., sans-cle-detourage) Le SEUL détourage de VRM (le service tiers à clé est retiré). Deux étages :
//   1. `masqueLocal` : le modèle (ONNX, dans la page) rend un masque 0..1 à la taille de la photo ;
//   2. `detourerSurFond` : bords affinés (src/studioDetourage.js : masque resserré, halo de l'ancien fond retiré)
//      puis l'article posé sur SON fond (couleur ou SON image), ombre douce au choix ⇒ un JPEG. L'original reste.
// Les modèles : `MODELES` (taille d'entrée, normalisation, sortie). `rapide` = u2netp (servi par VRM, 4,6 Mo).
// `precis` n'est utilisé que si `MODELE_PRECIS` le désigne (voir docs/passation/2026-12-18-sans-cle-detourage.md :
// le banc comparatif et ce qu'il faut pour le servir) ; il est alors gardé dans le cache du navigateur après le
// premier téléchargement, et le rapide reste le secours (un échec du précis n'est jamais une photo perdue).
const IMN = [[0.485, 0.456, 0.406], [0.229, 0.224, 0.225]];
export const MODELES = Object.freeze({
  rapide: { url: MODELE_URL, taille: MODELE_TAILLE, norm: IMN, sortie: 'minmax' },
  precis: { url: '/modeles/isnet-general-use-q8.onnx', taille: 1024, norm: [[0.5, 0.5, 0.5], [1, 1, 1]], sortie: 'minmax' },
});
export const MODELE_PRECIS = false;   // ← vrai seulement une fois le modèle précis servi par VRM (décision de Julien)
const CACHE_MODELES = 'vrm-modeles-v1';

let _ort = null;
const _sessions = {};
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
// Les octets d'un modèle : le cache du navigateur d'abord (un gros modèle ne se télécharge qu'UNE fois), sinon VRM.
const octetsModele = async (url, garder) => {
  let cache = null;
  if (garder && typeof caches !== 'undefined') { try { cache = await caches.open(CACHE_MODELES); const r = await cache.match(url); if (r && r.ok) return await r.arrayBuffer(); } catch (_) { cache = null; } }
  const r = await fetch(url);
  if (!r.ok) throw new Error('modèle injoignable');
  if (cache) { try { await cache.put(url, r.clone()); } catch (_) {} }
  return r.arrayBuffer();
};
const chargerSession = (cle) => {
  if (_sessions[cle]) return _sessions[cle];
  const m = MODELES[cle];
  _sessions[cle] = chargerOrt().then(async (ort) => ort.InferenceSession.create(await octetsModele(m.url, cle !== 'rapide'), { executionProviders: ['wasm'] }));
  _sessions[cle].catch(() => { delete _sessions[cle]; });
  return _sessions[cle];
};

const CALCUL_IMPOSSIBLE = 'calcul impossible dans ce navigateur';
// Le masque du modèle `cle`, à la taille T × T (Float32 0..1).
const masqueModele = async (im, cle) => {
  const m = MODELES[cle];
  const [session, ort] = await Promise.all([chargerSession(cle), chargerOrt()]);
  const T = m.taille;
  const cv = document.createElement('canvas'); cv.width = T; cv.height = T;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0, T, T);
  const px = cx.getImageData(0, 0, T, T).data;
  let max = 0; for (let i = 0; i < px.length; i += 4) { max = Math.max(max, px[i], px[i + 1], px[i + 2]); }
  if (!max) max = 255;
  const [MOY, ECT] = m.norm;
  const n = T * T, entree = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) entree[c * n + i] = (px[i * 4 + c] / max - MOY[c]) / ECT[c];
  const sortie = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', entree, [1, 3, T, T]) });
  const pred = sortie[session.outputNames[0]].data;
  const out = new Float32Array(n);
  if (m.sortie === 'sigmoide') { for (let i = 0; i < n; i++) out[i] = 1 / (1 + Math.exp(-pred[i])); return { masque: out, T }; }
  let mi = Infinity, ma = -Infinity; for (let i = 0; i < n; i++) { const v = pred[i]; if (v < mi) mi = v; if (v > ma) ma = v; }
  const et = (ma - mi) || 1;
  for (let i = 0; i < n; i++) out[i] = (pred[i] - mi) / et;
  return { masque: out, T };
};

// Le masque à la taille de sortie (w × h, ≤ `largeur`), agrandi en douceur par le canvas.
// Rend { ok:true, im, masque, w, h, modele } ou { ok:false, raison }.
export const masqueLocal = async (srcDataUrl, { largeur = 1200 } = {}) => {
  let im;
  try { im = await chargerImage(srcDataUrl); } catch (_) { return { ok: false, raison: 'photo illisible' }; }
  let r = null, modele = '';
  for (const cle of (MODELE_PRECIS ? ['precis', 'rapide'] : ['rapide'])) {
    try { r = await masqueModele(im, cle); modele = cle; break; } catch (e) { r = { erreur: (e && e.message) || 'chargement impossible' }; }
  }
  if (!r || r.erreur) return { ok: false, raison: (r && r.erreur) || CALCUL_IMPOSSIBLE };
  try {
    const T = r.T;
    const petit = document.createElement('canvas'); petit.width = T; petit.height = T;
    const pc = petit.getContext('2d', { willReadFrequently: true });
    const md = pc.createImageData(T, T);
    for (let i = 0; i < T * T; i++) { const v = Math.round(r.masque[i] * 255); md.data[i * 4] = v; md.data[i * 4 + 1] = v; md.data[i * 4 + 2] = v; md.data[i * 4 + 3] = 255; }
    pc.putImageData(md, 0, 0);
    const w = Math.min(largeur, im.naturalWidth), h = Math.round(w * im.naturalHeight / im.naturalWidth);
    const grand = document.createElement('canvas'); grand.width = w; grand.height = h;
    const gc = grand.getContext('2d', { willReadFrequently: true });
    gc.imageSmoothingQuality = 'high';
    gc.drawImage(petit, 0, 0, w, h);
    const g = gc.getImageData(0, 0, w, h).data;
    const masque = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) masque[i] = g[i * 4] / 255;
    return { ok: true, im, masque, w, h, modele };
  } catch (_) { return { ok: false, raison: CALCUL_IMPOSSIBLE }; }
};

// LE détourage du studio : la photo posée sur SON fond. Rend { ok:true, img (JPEG), modele } ou { ok:false, raison }.
export const detourerSurFond = async (srcDataUrl, reglage, o = {}) => {
  const m = await masqueLocal(srcDataUrl, o);
  if (!m.ok) return m;
  // (1er janv. 2027) Un gros plan n'a pas d'objet entier : sans ce jugement, l'article s'effaçait autour du mètre ou des doigts.
  if (!o.forcer && !jugerMasque(m.masque, m.w, m.h).ok) return { ok: false, raison: 'gros-plan' };
  m.masque = sansTaches(m.masque, m.w, m.h);
  try {
    const img = await rendreSurFond(m.im, m.masque, m.w, m.h, reglage);
    return img ? { ok: true, img, modele: m.modele } : { ok: false, raison: CALCUL_IMPOSSIBLE };
  } catch (_) { return { ok: false, raison: CALCUL_IMPOSSIBLE }; }
};
