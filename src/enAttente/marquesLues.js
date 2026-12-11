// ── LES MARQUES LUES SUR LES PHOTOS DES ANNONCES (29 nov., lot en-attente) ──────────────────────────────────────────
// La page ne peut pas lire les pixels d'une photo de vinted.net (CORS) : c'est l'extension qui les lit (comme les
// empreintes `photo_emprunte_{uid}`). LE CONTRAT ATTENDU (écrit par l'extension depuis la 5.469.0, 30 nov., capacité `marquelue`) :
//   ligne `photo_marque_{uid}` · `data.payload.marques = { [idAnnonce]: '217' }` — seulement un N° LU par
//   `lireFiligraneImage` (src/enAttente/filigrane.js, recopié tel quel : petit côté puis grand côté) avec sa somme juste, sur les 1re à 3e photos
//   (petit côté ramené à 512 : `grisNorme`), jamais deviné ; une annonce sans marque n'y est pas.
// Rend { [idAnnonce]: code } (peut être vide) ou null (lecture ratée : « pas su », rien n'est relié par marque).
import { numeroDeMarque } from '../enAttente.js';
// (1er déc., etagere-a-poster) Un code de marque À CLÉ (« k601572 », src/enAttente/filigraneCle.js) passe tel quel ; sinon le N°.
const codeLu = (c) => { const s = String(c == null ? '' : c).trim(); return /^k\d{1,7}$/.test(s) ? 'k' + Number(s.slice(1)) : numeroDeMarque(s); };
export async function lireMarquesLues() {
  const { lireTout, AUTH } = await import('../App.jsx');
  const o = AUTH.user && AUTH.user.id ? `&owner=eq.${encodeURIComponent(AUTH.user.id)}` : '';
  let rows; try { rows = await lireTout(`id=like.photo_marque_*${o}&select=id,m:data->payload->marques`); } catch (_) { return null; }
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    // (30 nov., marque-lue) Seulement les lignes VINTED `photo_marque_{uid}` : `photo_marque_lbc` / `photo_marque_vc` portent
    // des identifiants d'AUTRES sites (numériques eux aussi) — jamais pris pour une annonce Vinted.
    if (!/^photo_marque_\d+$/.test(String(r && r.id || ''))) continue;
    const m = r && r.m && typeof r.m === 'object' ? r.m : {};
    for (const [id, code] of Object.entries(m)) if (/^\d{3,14}$/.test(id) && codeLu(code)) out[id] = codeLu(code);
  }
  return out;
}

// ── LES MARQUES LUES SUR LEBONCOIN ET VESTIAIRE (30 nov., lot marque-lue, extension 5.469.0) ──────────────────────────
// `photo_marque_lbc` / `photo_marque_vc` · `data.payload.marques = { [idAnnonce]: '217' }` — un N° LU avec sa somme juste.
// Rend { leboncoin: { [adId]: N° } | null, vestiaire: { [productId]: N° } | null } (null = lecture ratée : « pas su »).
// (9 déc., filigrane-v2, extension 5.584 `marquev2`) `photo_marque_ebay` · { [itemId]: 'k…' } ⇒ `ebay`.
export function marquesSitesDe(rows) {
  if (!Array.isArray(rows)) return { leboncoin: null, vestiaire: null, ebay: null };
  const de = (ligne, re) => {
    const r = rows.find((x) => x && x.id === ligne);
    const m = r && r.m && typeof r.m === 'object' ? r.m : {};
    const out = {};
    for (const [id, code] of Object.entries(m)) if (re.test(id) && codeLu(code)) out[id] = codeLu(code);
    return out;
  };
  return { leboncoin: de('photo_marque_lbc', /^\d{5,15}$/), vestiaire: de('photo_marque_vc', /^[\w-]{1,40}$/), ebay: de('photo_marque_ebay', /^\d{6,15}$/) };
}

// ── LES ANNONCES LUES SANS FILIGRANE (11 déc., lot studio-photo-11dec, extension 5.603.0 `marquetoutes`) ─────────────────
// `photo_marque_{uid}` · `data.payload.sans = { [idAnnonce]: at }` — TOUTES les photos de l'annonce lues (jusqu'à 20), aucune
// ne porte SON filigrane : c'est un NOUVEL article (Julien, 11 déc. : « aucune photo filigranée ⇒ un nouveau N° », sauf un N°
// déjà porté par une identité prouvée). `payload.photos = { [idAnnonce]: { [clé photo]: 'k…' | '' } }` : ce que chaque photo
// a dit (l'app nomme chaque photo). Rend un Set d'id (peut être vide) ou null (lecture ratée : « pas su », on attend).
export async function lireAnnoncesSansMarque() {
  const { lireTout, AUTH } = await import('../App.jsx');
  const o = AUTH.user && AUTH.user.id ? `&owner=eq.${encodeURIComponent(AUTH.user.id)}` : '';
  let rows; try { rows = await lireTout(`id=like.photo_marque_*${o}&select=id,s:data->payload->sans,t:data->payload->traces`); } catch (_) { return null; }
  return annoncesSansMarqueDe(rows);
}
export function annoncesSansMarqueDe(rows) {
  if (!Array.isArray(rows)) return null;
  const out = new Set(), traces = new Set();
  for (const r of rows) {
    if (!/^photo_marque_\d+$/.test(String(r && r.id || ''))) continue;
    const s = r && r.s && typeof r.s === 'object' ? r.s : {};
    for (const id of Object.keys(s)) if (/^\d{3,14}$/.test(id)) out.add(id);
    // (5.603) Une TRACE de SA marque sur une photo qui ne se lit pas : jamais « sans filigrane », jamais un N° neuf.
    const t = r && r.t && typeof r.t === 'object' ? r.t : {};
    for (const id of Object.keys(t)) if (/^\d{3,14}$/.test(id)) traces.add(id);
  }
  for (const id of traces) out.delete(id);
  out.traces = traces;
  return out;
}
