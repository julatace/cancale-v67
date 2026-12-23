// ════════════════════════════════════════════════════════════════════════════
//  « SANS PHOTO » POUR L'ATELIER COMPLÉTER (29 nov. 2026, lot idees-29)
// ════════════════════════════════════════════════════════════════════════════
// Une fiche « À publier » (`vrm_fiches_neuves`) est SANS PHOTO seulement quand c'est SU : aucune photo dans la fiche
// (`photos`, `depot.photos`, `photo`) ET aucune dans le studio de SON N° (`studio_photos_{N°}`, lu en UNE requête projetée :
// l'identifiant de la 1re photo, jamais l'image — §4.4). Lecture ratée ⇒ `null` (pas su) : aucune carte « photo ».
// Module PUR (la lecture reçoit son `fetch`), exécuté par scripts/audit-idees29.cjs.
// ════════════════════════════════════════════════════════════════════════════
export const ficheAPhoto = (f) => !!(f && ((Array.isArray(f.photos) && f.photos.length) || (f.depot && Array.isArray(f.depot.photos) && f.depot.photos.length) || (typeof f.photo === 'string' && f.photo)));
const ID_STUDIO = (cle) => `studio_photos_${cle}`;
const CLE_OK = /^[A-Z0-9]{1,12}$/;

// cles : les N° (déjà en `cleNum`) ⇒ Set des N° dont le studio a au moins une photo · null (pas lu).
export async function lireStudiosAvecPhoto({ url, entetes, owner, cles, fetch: f = (typeof fetch !== 'undefined' ? fetch : null) } = {}) {
  const ks = [...new Set((Array.isArray(cles) ? cles : []).map(String).filter((k) => CLE_OK.test(k)))].slice(0, 300);
  if (!ks.length) return new Set();
  if (!f || !url || !owner) return null;
  try {
    const q = `${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=in.(${ks.map(ID_STUDIO).join(',')})&select=id,p:data->photos->0->>id`;
    const r = await f(q, { headers: entetes ? entetes() : {}, cache: 'no-store' });
    if (!r || !r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const out = new Set();
    for (const row of rows) { const id = String((row && row.id) || ''); if (id.startsWith('studio_photos_') && row.p != null && String(row.p) !== '') out.add(id.slice('studio_photos_'.length)); }
    return out;
  } catch (_) { return null; }
}
// La fiche marquée pour la file : `sansPhoto` vrai (SU sans), faux (une photo), undefined (pas su).
export function avecSansPhoto(fiches, studios, cleNum) {
  return (Array.isArray(fiches) ? fiches : []).map((f) => {
    if (!f) return f;
    if (ficheAPhoto(f)) return { ...f, sansPhoto: false };
    if (!(studios instanceof Set)) return { ...f, sansPhoto: undefined };
    const k = f.numero ? cleNum(f.numero) : '';
    return { ...f, sansPhoto: k ? !studios.has(k) : undefined };
  });
}
