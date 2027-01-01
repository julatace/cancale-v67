// api/_lib/ebay-photo.js
// ────────────────────────────────────────────────────────────────────────────
// (5 nov.) UNE PHOTO PRISE OU CHOISIE SUR LE TÉLÉPHONE, POUR UNE ANNONCE eBAY.
// Julien (demandes du 5 nov.) : « améliorer l'interface et la mise en ligne ;
// prendre en photo l'article ou l'importer depuis la galerie ».
//
// La publication eBay (`itemXml`, AddFixedPriceItem) ne prend que des ADRESSES
// de photos (<PictureURL>). Une photo du téléphone n'a pas d'adresse : on la
// confie à l'hébergement d'images d'eBay lui-même, qui rend son adresse
// `https://i.ebayimg.com/…`. C'est cette adresse, et elle seule, qui part
// ensuite dans l'annonce.
// ⚠️ (1er janv. 2027, v24) `UploadSiteHostedPictures` (Trading) est ARRÊTÉ par eBay
// depuis le 30 septembre 2026 (developer.ebay.com/develop/api-deprecation-status,
// « Decommissioned »). Remplaçant officiel : Media API `createImageFromFile`,
// `POST https://apim.ebay.com/commerce/media/v1_beta/image/create_image_from_file`,
// multipart, partie `image`, droit `sell.inventory` (déjà accordé à VRM) ⇒ 201,
// `{ imageUrl, expirationDate, maxDimensionImageUrl }` et l'en-tête `Location`
// (`…/image/{image_id}`, relu par getImage quand le corps est vide). Ne jamais
// remettre l'ancien appel (scripts/audit-ebay-api-arretees.cjs).
// Pourquoi pas le stockage Supabase (compartiment `detourage`) : il est PRIVÉ
// (la clé de service le lit), eBay ne pourrait pas y lire la photo sans une
// adresse signée qui expire ; et créer un compartiment public toucherait la
// base de production. L'hébergement d'eBay ne crée rien chez nous, et passe par
// la route eBay existante (aucune nouvelle fonction api/, plafond Hobby).
//
// Garde-fous :
//   · des OCTETS D'IMAGE (JPEG, PNG, WebP, HEIC — `estUneImage`,
//     api/_lib/image-octets.js), sinon 400 et rien n'est envoyé à eBay ;
//   · une taille bornée (base64 ≤ PHOTO_MAX_B64, sous les 4,5 Mo d'une requête
//     Vercel ; l'app réduit la photo à 1600 px avant d'envoyer) ;
//   · une adresse rendue qui n'est pas chez eBay (`i.ebayimg.com`) n'est JAMAIS
//     rendue comme un succès (« pas su » ≠ « oui ») ;
//   · rien n'est publié ici : la photo hébergée attend l'annonce, que seul SON
//     clic publie (confirmation, `confirme:true`).
// Non mesuré sur un vrai compte eBay (aucun appel réel depuis ce dépôt) : la
// forme de la réponse suit la spécification OpenAPI d'eBay (`ImageResponse`).
// ────────────────────────────────────────────────────────────────────────────
import { estUneImage } from './image-octets.js';
import { URL_PHOTO_EBAY } from '../../src/photosEbayAjout.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

export const PHOTO_MAX_B64 = 3000000;              // ~2,2 Mo d'octets
export { URL_PHOTO_EBAY };
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;

export const MEDIA_IMAGE = 'https://apim.ebay.com/commerce/media/v1_beta/image';

// Le type dit par les octets eux-mêmes (les mêmes signatures que `estUneImage`).
export function typeImage(b) {
  if (b[0] === 0x89 && b[1] === 0x50) return { mime: 'image/png', ext: 'png' };
  if (b.length > 11 && b.toString('latin1', 0, 4) === 'RIFF') return { mime: 'image/webp', ext: 'webp' };
  if (b.length > 11 && b.toString('latin1', 4, 8) === 'ftyp') return { mime: 'image/heic', ext: 'heic' };
  return { mime: 'image/jpeg', ext: 'jpg' };
}
// Le corps multipart de `createImageFromFile` : UNE partie, `image`, les octets tels quels.
export function corpsPhotoEbay(octets, frontiere) {
  const t = typeImage(octets);
  return Buffer.concat([Buffer.from(`--${frontiere}\r\nContent-Disposition: form-data; name="image"; filename="photo.${t.ext}"\r\nContent-Type: ${t.mime}\r\n\r\n`, 'utf8'),
    octets, Buffer.from(`\r\n--${frontiere}--\r\n`, 'utf8')]);
}

// L'adresse de la photo hébergée, lue dans la réponse (`ImageResponse`) ; '' si elle
// manque ou si elle n'est pas chez eBay.
export function adressePhotoEbay(j) {
  const u = String((j && typeof j === 'object' && j.imageUrl) || '').trim().replace(/^http:/, 'https:');
  return URL_PHOTO_EBAY.test(u) ? u : '';
}
// Le n° de l'image dans l'en-tête `Location` : seulement à l'adresse de la Media API.
export function imageDeLocation(loc) {
  const m = /^https:\/\/apim\.ebay\.com\/commerce\/media\/v1(?:_beta)?\/image\/([A-Za-z0-9_.~%-]{1,300})$/.exec(String(loc || '').trim());
  return m ? m[1] : '';
}

// Les octets d'une image envoyée en base64 par l'app ; `{ err }` sinon.
export function octetsPhoto(b64) {
  const s = typeof b64 === 'string' ? b64.replace(/^data:image\/[a-z+.-]+;base64,/i, '').replace(/\s+/g, '') : '';
  if (!s) return { err: 'Aucune photo reçue — rien n\'a été envoyé.' };
  if (s.length > PHOTO_MAX_B64) return { err: 'Photo trop lourde — rien n\'a été envoyé. Réessaie avec une photo plus petite.' };
  if (!B64.test(s)) return { err: 'Photo illisible — rien n\'a été envoyé.' };
  const buf = Buffer.from(s, 'base64');
  if (!estUneImage(buf)) return { err: 'Ce fichier n\'est pas une photo (JPEG, PNG, WebP, HEIC) — rien n\'a été envoyé.' };
  return { buf };
}

// Le geste complet, avec ses dépendances passées (jeton) pour que la route garde SON
// appel au compte choisi.
export async function televerserPhotoEbay(b, { jeton, fetchImpl = fetchAvecDelai }) {
  const o = octetsPhoto(b && b.image);
  if (o.err) return { status: 400, body: { ok: false, reason: 'photo', error: o.err } };
  const at = await jeton();
  if (!at.ok) return { status: at.status || 502, body: { ok: false, reason: at.reason, error: at.error } };
  const frontiere = 'vrm' + Math.random().toString(16).slice(2) + Date.now().toString(16);
  const lire = async (r) => { try { return JSON.parse(await r.text()); } catch (_) { return null; } };
  const auth = { Authorization: 'Bearer ' + at.token, Accept: 'application/json' };
  let r, j = null, url = '';
  try {
    r = await fetchImpl(`${MEDIA_IMAGE}/create_image_from_file`, {
      method: 'POST', headers: { ...auth, 'Content-Type': `multipart/form-data; boundary=${frontiere}` }, body: corpsPhotoEbay(o.buf, frontiere),
    });
    j = await lire(r);
    url = r.ok ? adressePhotoEbay(j) : '';
    // Le corps sans adresse : la photo est relue par son n° (en-tête `Location`), une fois.
    const id = r.ok && !url && !(j && j.imageUrl) ? imageDeLocation(r.headers && r.headers.get && r.headers.get('location')) : '';
    if (id) { const g = await fetchImpl(`${MEDIA_IMAGE}/${id}`, { headers: auth }); if (g.ok) url = adressePhotoEbay(await lire(g)); }
  } catch (_) { return { status: 504, body: { ok: false, reason: 'reseau', error: 'eBay n\'a pas répondu — la photo n\'est pas ajoutée. Réessaie.' } }; }
  if (!url) {
    if (r.status === 401 || r.status === 403) return { status: 403, body: { ok: false, reason: 'scope', error: 'eBay n\'a pas autorisé VRM à envoyer une photo. Reconnecte ton compte eBay.' } };
    const e = (j && Array.isArray(j.errors) && j.errors[0]) || {};
    const msg = String(e.longMessage || e.message || '').replace(/\s+/g, ' ').trim();
    return { status: r.status >= 400 ? r.status : 422, body: { ok: false, reason: 'photo-refusee', error: msg ? `eBay n'a pas pris la photo : ${msg.slice(0, 200)}` : 'eBay n\'a pas rendu l\'adresse de la photo — elle n\'est pas ajoutée.' } };
  }
  return { status: 200, body: { ok: true, url } };
}
