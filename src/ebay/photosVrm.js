// ── src/ebay/photosVrm.js — LES PHOTOS DÉJÀ DANS VRM, pour une annonce eBay (11 déc., Julien : « sur eBay, quand je veux
// ajouter un article, je vais pouvoir prendre les photos […] que j'ai prises dans l'application que j'ai déjà préparée. ») ──
//
// OÙ VIVENT CES PHOTOS (mesuré le 11 déc.) : UNE seule place, le dossier du N° — la ligne `studio_photos_{clé du N°}`
// (et ses pages `_s2`, `_s3`… au-delà de 20 photos, src/studioPhoto.js `lireStudioTout`), `data.photos = [{ id, img: dataURL
// JPEG, at }]`, `data.numero`, `data.majAt`. Y écrivent : le studio photo (src/StudioPhoto.jsx, cadre + détourage local
// U²-Net), le « + » / l'atelier de mise en vente (src/atelier/Atelier.jsx ⇒ App `creerArticleEnAttente` ⇒
// `ajouterPhotosDossier`), le dossier « En attente » (src/enAttente/PhotosArticle.jsx, `reecrireDossier`). Les photos de
// l'annonce Vinted, elles, sont des ADRESSES déjà reprises par le formulaire eBay quand il choisit l'article.
//
// Les règles (§2.4, §2.10, §5) :
//   · l'article est CONNU (son N° choisi dans le formulaire) ⇒ SES photos préparées, lues par SON identité (la clé du N°),
//     sont cochées seules, dans l'ordre du dossier (la 1re = la principale) ;
//   · sinon : les dossiers préparés les plus récents, GROUPÉS par article — aucun n'est coché ni rattaché : c'est SON
//     toucher qui choisit (jamais par ressemblance) ;
//   · la place est celle du formulaire (`placesPhotos` : 12 ajoutées, 24 en tout chez eBay) — un choix au-delà est REFUSÉ et dit ;
//   · une photo qui n'a pas pu être lue est DITE (jamais une annonce avec moins de photos en silence) ; celles qui partent
//     passent par la file du formulaire (hébergement d'images d'eBay, « Pas envoyée » + Réessayer, la publication attend) ;
//   · rien n'est publié ici : l'annonce ne part qu'à « Publier » et sa confirmation.
// PUR sauf les deux lectures (projetées, jamais `select=data` sur toutes les lignes, §4.4). Exécuté par
// scripts/audit-ebay-photos-vrm.cjs.

export const RECENTS_MAX = 12;           // dossiers préparés montrés quand l'article n'est pas connu
export const PREFIXE = 'studio_photos_';
const PAGE = /_s\d+$/;

// Les lignes scalaires `{ id, numero, maj }` ⇒ les dossiers les plus récents (une ligne par N°, les pages `_sN` écartées,
// la clé du N° jamais devinée depuis un titre). `exclure` : la clé de l'article déjà montré en tête.
export function recentsDe(rows, cleNum, n = RECENTS_MAX, exclure = null) {
  if (!Array.isArray(rows)) return null;
  const out = [];
  for (const r of rows) {
    const id = r && typeof r.id === 'string' ? r.id : '';
    if (!id.startsWith(PREFIXE) || PAGE.test(id)) continue;
    const cle = id.slice(PREFIXE.length);
    if (!cle || (exclure != null && cle === exclure)) continue;
    const t = Date.parse(r.maj || '');
    out.push({ cle, numero: r.numero != null && r.numero !== '' ? String(r.numero) : cle, maj: Number.isFinite(t) ? t : 0 });
  }
  out.sort((a, b) => (b.maj - a.maj) || String(a.cle).localeCompare(String(b.cle), 'fr', { numeric: true }));
  return out.slice(0, n);
}

// Le choix de départ : les photos de l'article CONNU, toutes cochées, dans SON ordre ; celles déjà ajoutées au formulaire
// ne sont pas recochées (jamais deux fois la même photo dans l'annonce). Un article inconnu ⇒ rien de coché.
export function choixDepart(photos, dejaIds = []) {
  const deja = new Set((dejaIds || []).map(String));
  return (Array.isArray(photos) ? photos : []).map((p) => (p && p.id != null ? String(p.id) : '')).filter((id) => id && !deja.has(id));
}

// Cocher / décocher, dans la limite des places. Rend { choix, refus } — `refus` = 'plein' quand la place manque.
export function basculer(choix, id, places) {
  const l = Array.isArray(choix) ? choix.slice() : [];
  const i = l.indexOf(String(id));
  if (i >= 0) { l.splice(i, 1); return { choix: l, refus: null }; }
  if (l.length >= Math.max(0, places | 0)) return { choix: l, refus: 'plein' };
  l.push(String(id));
  return { choix: l, refus: null };
}
// Un départ plus long que la place : on garde les premières (la principale d'abord) et on DIT combien restent dehors.
export const borner = (choix, places) => { const p = Math.max(0, places | 0); return { choix: choix.slice(0, p), dehors: Math.max(0, choix.length - p) }; };

// Ranger : la photo d'id `id` d'une place plus tôt (-1) ou plus tard (+1) ; la 1re est la principale.
export function deplacer(choix, id, sens) {
  const l = Array.isArray(choix) ? choix.slice() : [];
  const i = l.indexOf(String(id)), j = i + (sens < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= l.length) return l;
  [l[i], l[j]] = [l[j], l[i]];
  return l;
}

// Une photo du dossier (dataURL JPEG/PNG/WebP) ⇒ un fichier pour la file du formulaire. null si illisible (dite, jamais tue).
export function fichierDe(p) {
  try {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(String((p && p.img) || ''));
    if (!m) return null;
    const bin = atob(m[2].replace(/\s+/g, ''));
    if (!bin.length) return null;
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const ext = m[1] === 'image/png' ? 'png' : m[1] === 'image/webp' ? 'webp' : 'jpg';
    const nom = `vrm-${String(p.id || 'photo').replace(/[^\w-]/g, '')}.${ext}`;
    return typeof File === 'function' ? new File([u], nom, { type: m[1] }) : new Blob([u], { type: m[1] });
  } catch (_) { return null; }
}
// Les fichiers des photos choisies, dans l'ordre choisi ; les illisibles sont comptées à part (dites).
export function fichiersChoisis(photos, choix) {
  const parId = new Map((Array.isArray(photos) ? photos : []).filter((p) => p && p.id != null).map((p) => [String(p.id), p]));
  const fichiers = [], ids = [], illisibles = [];
  for (const id of choix || []) { const p = parId.get(String(id)); const f = p ? fichierDe(p) : null; if (f) { fichiers.push(f); ids.push(String(id)); } else illisibles.push(String(id)); }
  return { fichiers, ids, illisibles };
}

// ── Les deux lectures (base = { url, auth(), owner }) : undefined jamais, null = pas su, [] = rien. ──
const filtreOwner = (base) => (base && base.owner ? `&owner=eq.${encodeURIComponent(base.owner)}` : '');
// Les dossiers : SCALAIRES seulement (id, numero, date) — jamais les images de tous les dossiers (§4.4).
// (24 déc., studio-storage) Une 1re photo rangée dans Storage n'a qu'une référence (`stockage:studio/…`) : on montre sa
// vignette (240 px, dans la ligne). Rien d'autre n'est une image.
const imageCouverture = (x) => (x && typeof x.p === 'string' && /^data:image\//.test(x.p) ? x.p : (x && typeof x.v === 'string' && /^data:image\//.test(x.v) ? x.v : ''));
export async function lireDossiers(base) {
  try {
    const r = await fetch(`${base.url}/rest/v1/app_data?id=like.${encodeURIComponent('studio\\_photos\\_')}*${filtreOwner(base)}&select=id,numero:data->>numero,maj:data->>majAt&order=id.asc&limit=1000`, { headers: base.auth() });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// La 1re photo et le nombre de photos de quelques dossiers (une image par ligne, au plus RECENTS_MAX lignes).
export async function lireCouvertures(base, cles) {
  try {
    const ids = [...new Set((cles || []).map((k) => PREFIXE + k))].slice(0, RECENTS_MAX);
    if (!ids.length) return {};
    const r = await fetch(`${base.url}/rest/v1/app_data?id=in.(${ids.map(encodeURIComponent).join(',')})${filtreOwner(base)}&select=id,p:data->photos->0->>img,v:data->photos->0->>vignette`, { headers: base.auth() });
    if (!r.ok) return null;
    const j = await r.json();
    const out = {};
    for (const x of Array.isArray(j) ? j : []) { const im = imageCouverture(x); if (im) out[String(x.id).slice(PREFIXE.length)] = im; }
    return out;
  } catch (_) { return null; }
}
