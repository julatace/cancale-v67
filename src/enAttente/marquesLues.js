// ── LES MARQUES LUES SUR LES PHOTOS DES ANNONCES (29 nov., lot en-attente) ──────────────────────────────────────────
// La page ne peut pas lire les pixels d'une photo de vinted.net (CORS) : c'est l'extension qui les lit (comme les
// empreintes `photo_emprunte_{uid}`). LE CONTRAT ATTENDU (pas encore écrit par l'extension au 29 nov.) :
//   ligne `photo_marque_{uid}` · `data.payload.marques = { [idAnnonce]: '217' }` — seulement un N° LU par
//   `lireFiligraneImage` (src/enAttente/filigrane.js, recopié tel quel : petit côté puis grand côté) avec sa somme juste, sur les 1re à 3e photos
//   (petit côté ramené à 512 : `grisNorme`), jamais deviné ; une annonce sans marque n'y est pas.
// Rend { [idAnnonce]: code } (peut être vide) ou null (lecture ratée : « pas su », rien n'est relié par marque).
import { numeroDeMarque } from '../enAttente.js';
export async function lireMarquesLues() {
  const { lireTout, AUTH } = await import('../App.jsx');
  const o = AUTH.user && AUTH.user.id ? `&owner=eq.${encodeURIComponent(AUTH.user.id)}` : '';
  let rows; try { rows = await lireTout(`id=like.photo_marque_*${o}&select=id,m:data->payload->marques`); } catch (_) { return null; }
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    const m = r && r.m && typeof r.m === 'object' ? r.m : {};
    for (const [id, code] of Object.entries(m)) if (/^\d{3,14}$/.test(id) && numeroDeMarque(code)) out[id] = numeroDeMarque(code);
  }
  return out;
}
