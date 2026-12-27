// ════════════════════════════════════════════════════════════════════════════
//  LA COPIE MARQUÉE POUR eBAY (22 déc. 2026, lot ebay-poli) — publication automatique Vinted → eBay
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « l'agent prendrait les photos, il ajouterait le filigrane automatiquement pour pouvoir tout
// reconnaître parfaitement ». La photo Vinted est LUE (jamais modifiée : c'est une COPIE en mémoire), marquée, envoyée à
// eBay (UploadSiteHostedPictures, `televerserPhotoEbay` d'api/_lib/ebay-photo.js) ; l'annonce eBay part avec les
// adresses rendues par eBay, dans l'ordre des photos Vinted.
//
// LA MARQUE (aucune nouvelle : celles de VRM, importées telles quelles) :
//   · SA marque à clé (src/enAttente/filigraneCle.js `poserMarqueCle`, version 2) quand la fiche porte déjà SON
//     identifiant (`marqueId`) et que SA clé est là — le Scanner la relit et retrouve la fiche ;
//   · sinon la marque du N° (src/enAttente/filigrane.js `poserFiligrane`) — le Scanner lit le N° directement ;
//   · ni l'une ni l'autre (N° à lettres, B125…) ⇒ RIEN ne part (`marque-impossible`) : une annonce automatique doit être
//     reconnaissable, c'est la demande.
// Une photo pas lue, pas décodée, pas marquée ou refusée par eBay ⇒ AUCUNE photo de l'article ne part (jamais une
// annonce à moitié marquée, jamais l'adresse Vinted d'origine en repli).
// ════════════════════════════════════════════════════════════════════════════
import jpeg from 'jpeg-js';   // JS pur, déjà utilisé par api/_lib/vente-marque-email.js
import { poserMarqueCle, cleValide, idValide } from '../../src/enAttente/filigraneCle.js';
import { poserFiligrane, numeroPortable } from '../../src/enAttente/filigrane.js';

export const COPIE_OCTETS_MAX = 8 * 1024 * 1024;
export const COPIE_COTE_MAX = 2400;
export const COPIE_PHOTOS_MAX = 24;   // (27 déc.) la limite d'eBay : toutes les photos de l'annonce
export const COPIE_QUALITE = 92;
export const COPIE_DELAI_MS = 6000;
const RE_PHOTO_VINTED = /^https:\/\/images\d*\.vinted\.net\/[^\s"'<>]{8,600}$/i;

// Quelle marque pour cet article ? Rend { sorte: 'cle', cle, id } | { sorte: 'numero', numero } | null.
export function marquePour({ num, cle = null, marqueId = null } = {}) {
  const id = Number(marqueId);
  if (cleValide(cle) && idValide(id)) return { sorte: 'cle', cle, id };
  if (numeroPortable(num) != null) return { sorte: 'numero', numero: String(num) };
  return null;
}

// Marquer UNE image (octets JPEG) : décodée, marquée sur une COPIE, réencodée. Rend un Buffer JPEG, ou null.
export function marquerOctets(octets, marque) {
  try {
    const b = Buffer.isBuffer(octets) ? octets : Buffer.from(octets || []);
    if (!marque || b.length < 4 || b.length > COPIE_OCTETS_MAX || b[0] !== 0xFF || b[1] !== 0xD8) return null;
    const img = jpeg.decode(b, { useTArray: true, formatAsRGBA: true, maxResolutionInMP: 12, maxMemoryUsageInMB: 256 });
    if (!img || !(img.width > 0) || !(img.height > 0) || img.width > COPIE_COTE_MAX * 2 || img.height > COPIE_COTE_MAX * 2) return null;
    const rgba = new Uint8Array(img.data);            // la COPIE : l'original n'est jamais touché
    const ok = marque.sorte === 'cle'
      ? poserMarqueCle(rgba, img.width, img.height, { cle: marque.cle, id: marque.id, version: 2 })
      : poserFiligrane(rgba, img.width, img.height, marque.numero);
    if (ok === false) return null;
    const out = jpeg.encode({ data: rgba, width: img.width, height: img.height }, COPIE_QUALITE);
    return out && out.data ? Buffer.from(out.data) : null;
  } catch (_) { return null; }
}

// Toutes les photos d'un article, dans l'ordre. `televerser(octets)` ⇒ { ok, url }. `lire(url)` ⇒ Buffer | null.
// Rend { ok: true, urls, marque: sorte } ou { ok: false, raison }.
export async function copiesMarqueesEbay({ photos, num, cle = null, marqueId = null, lire, televerser } = {}) {
  const liste = (Array.isArray(photos) ? photos : []).map((u) => String(u || '')).filter((u) => RE_PHOTO_VINTED.test(u)).slice(0, COPIE_PHOTOS_MAX);
  if (!liste.length) return { ok: false, raison: 'sans-photo' };
  const marque = marquePour({ num, cle, marqueId });
  if (!marque) return { ok: false, raison: 'marque-impossible' };
  if (typeof lire !== 'function' || typeof televerser !== 'function') return { ok: false, raison: 'photos-pas-envoyees' };
  const urls = [];
  for (const u of liste) {
    const o = await lire(u);
    if (!o) return { ok: false, raison: 'photo-pas-lue' };
    const m = marquerOctets(o, marque);
    if (!m) return { ok: false, raison: 'photo-pas-marquee' };
    const t = await televerser(m);
    if (!t || !t.ok || !/^https:\/\//.test(String(t.url || ''))) return { ok: false, raison: 'photo-refusee' };
    urls.push(String(t.url));
  }
  return { ok: true, urls, marque: marque.sorte };
}

// La lecture d'une photo Vinted (serveur) : délai court, taille plafonnée, JPEG seulement.
export function lecteurPhotos(fetcher = (...a) => globalThis.fetch(...a)) {
  return async (url) => {
    if (!RE_PHOTO_VINTED.test(String(url || ''))) return null;
    try {
      const r = await fetcher(url, { signal: AbortSignal.timeout(COPIE_DELAI_MS) });
      if (!r || !r.ok) return null;
      const b = Buffer.from(await r.arrayBuffer());
      return b.length > 4 && b.length <= COPIE_OCTETS_MAX ? b : null;
    } catch (_) { return null; }
  };
}
