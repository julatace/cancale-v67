// ── TOUTES LES PHOTOS D'UNE ANNONCE VINTED (27 déc. 2026, lot vers-ebay) — RÈGLE PURE ───────────────────────────────
// Julien : « j'ai envie de publier une annonce de Vinted vers eBay, ça a capté qu'une photo sur les 14 de l'annonce ».
// MESURÉ (lecture seule) : la liste du dressing ne garde que la couverture et le NOMBRE (`nPhotos`) ; la fiche lue sur la page
// (`vinted_item_details`) manquait pour 82 de ses 84 annonces en ligne ; mais l'annonce ENREGISTRÉE (`coffre_{compte}_{id}`, écrite
// par l'extension à chaque lecture du dressing, qui porte TOUTES les photos) les avait en entier pour 86 sur 87. « Vendre sur
// eBay » ne la lisait pas : il retombait sur la couverture.
//   · Une photo = son FICHIER (la même règle que l'extension, `fichierPhotoCoffre`), jamais une ressemblance.
//   · L'annonce enregistrée commence par les photos ACTUELLES, dans l'ordre de Vinted ; des anciennes peuvent suivre : on ne
//     garde que les `attendu` premières (le nombre que Vinted annonce).
//   · `complete` : true (toutes) · false (il en manque, `manque`) · null (Vinted n'a pas dit combien : pas su, jamais « prête »).
export const PHOTOS_VINTED_MAX = 24;   // la limite d'eBay ; Vinted en accepte 20
const adresse = (p) => (typeof p === 'string' ? p : (p && (p.full_size_url || p.url)) || '');
export function fichierPhotoAnnonce(url) {
  const raw = String(url || '').split('?')[0].split('#')[0];
  if (!raw) return '';
  const segs = raw.replace(/^https?:\/\/[^/]+/i, '').split('/').filter(Boolean).filter((x) => !/^(f\d{2,4}|\d{2,4}x\d{2,4}|thumbnails?|t|tc)$/i.test(x));
  return segs.length ? segs.slice(-2).join('/').replace(/\.(jpe?g|png|webp|gif|avif)$/i, '').toLowerCase() : raw;
}
const net = (l) => { const vus = new Set(), out = []; for (const p of Array.isArray(l) ? l : []) { const u = adresse(p), k = fichierPhotoAnnonce(u); if (!u || vus.has(k)) continue; vus.add(k); out.push(u); } return out; };

export function photosAnnonce({ page = null, coffre = null, couverture = '', attendu = null } = {}) {
  const n = Number(attendu); const total = attendu != null && attendu !== '' && Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  const P = net(page), C = net(coffre), K = net([couverture]);
  let l;
  if (total != null) l = C.length >= total ? C : P.length >= total ? P : P.length > C.length ? P : C;
  else l = P.length ? P : C;            // nombre inconnu : la fiche de la page d'abord (l'enregistrée peut porter d'anciennes photos)
  // (28 déc., v18-ebay — Julien : « une seule photo téléchargée sur eBay ») …sauf une fiche de page réduite à UNE photo (la couverture
  // relevée seule sur la page) quand l'annonce enregistrée en a plusieurs et commence par la même : l'enregistrée, jamais 1 sur 14.
  if (total == null && P.length === 1 && C.length > 1 && fichierPhotoAnnonce(C[0]) === fichierPhotoAnnonce(P[0])) l = C;
  if (!l.length) l = K;
  const photos = l.slice(0, Math.min(PHOTOS_VINTED_MAX, total != null ? total : PHOTOS_VINTED_MAX));
  const manque = total != null ? Math.max(0, Math.min(total, PHOTOS_VINTED_MAX) - photos.length) : null;
  return { photos, total, manque, complete: total == null ? (P.length > 1 || C.length > 1 ? true : null) : manque === 0 && photos.length > 0 };
}

// Les annonces dont il faut lire l'enregistrée : la fiche de la page n'a pas toutes les photos. Rend [{ id, uid }].
export const aCompleter = (refs, pages) => (Array.isArray(refs) ? refs : []).filter((r) => r && /^\d{4,15}$/.test(String(r.id)) && /^\d{1,20}$/.test(String(r.uid || ''))
  && photosAnnonce({ page: pages && pages[String(r.id)] && pages[String(r.id)].photos, attendu: r.nPhotos }).complete !== true);

// Lit les annonces enregistrées (projection : les photos seules, §4.4), par lots. `lire(requete)` rend un tableau ou null.
// Rend { [id]: [adresses] } ; null si un lot n'a pas répondu (« pas su », jamais « aucune »).
export async function lirePhotosEnregistrees(refs, lire, lot = 60) {
  const cles = [...new Set((Array.isArray(refs) ? refs : []).map((r) => `coffre_${r.uid}_${r.id}`))];
  const out = {};
  for (let i = 0; i < cles.length; i += lot) {
    let rows = null; try { rows = await lire(`app_data?id=in.(${cles.slice(i, i + lot).join(',')})&select=id,ph:data->photos`); } catch (_) { rows = null; }
    if (!Array.isArray(rows)) return null;
    for (const r of rows) { const m = /^coffre_\d+_(\d+)$/.exec(String((r && r.id) || '')); if (!m) continue; let ph = r.ph; if (typeof ph === 'string') { try { ph = JSON.parse(ph); } catch (_) { ph = null; } } if (Array.isArray(ph)) out[m[1]] = ph; }
  }
  return out;
}

// Les fiches de page COMPLÉTÉES : pour chaque `refs` ({ id, uid, nPhotos, couverture }), `photos` = toutes les photos connues.
// Ne change que `photos` ; une fiche absente n'apparaît que si des photos enregistrées existent. `pages` null ⇒ les enregistrées seules.
export async function completerPhotosFiches(pages, refs, lire) {
  const out = { ...(pages && typeof pages === 'object' ? pages : {}) };
  const voulues = aCompleter(refs, out);
  if (!voulues.length) return out;
  const c = await lirePhotosEnregistrees(voulues, lire);
  if (!c) return out;
  for (const r of voulues) {
    const id = String(r.id); if (!c[id]) continue;
    const x = photosAnnonce({ page: out[id] && out[id].photos, coffre: c[id], couverture: r.couverture || '', attendu: r.nPhotos });
    if (x.photos.length) out[id] = { ...(out[id] || {}), photos: x.photos };
  }
  return out;
}

// Un BROUILLON eBay fait avec la seule couverture (ou incomplet et marqué `photosTotal`) alors que son annonce les a toutes : rend
// TOUTES ses photos (celles ajoutées par lui derrière), ou null (rien à réparer). Une sélection à lui (2 photos ou plus sans marque)
// ne change jamais ; parti ou programmé, non plus.
export function photosBrouillonReparees(d, paire, estAjoutee = () => false) {
  if (!d || !paire || paire.photosCompletes !== true || !Array.isArray(paire.photos) || paire.photos.length < 2) return null;
  if (d.etatBrouillon && d.etatBrouillon !== 'brouillon') return null;
  if (Array.isArray(d.lot) && d.lot.length) return null;
  const l = (Array.isArray(d.photos) ? d.photos : []).map(String).filter(Boolean);
  const siennes = l.filter((u) => estAjoutee(u)), v = l.filter((u) => !estAjoutee(u));
  if (v.length >= paire.photos.length || !(Number(d.photosTotal) > v.length || (v.length <= 1 && !siennes.length))) return null;
  if (v.length && !paire.photos.some((u) => fichierPhotoAnnonce(u) === fichierPhotoAnnonce(v[0]))) return null;
  return [...paire.photos, ...siennes].slice(0, PHOTOS_VINTED_MAX);
}
