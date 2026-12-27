// ── src/enAttente/lectureCouverture.js — LA NOUVELLE ANNONCE COMPARÉE SANS L'EXTENSION (27 déc. 2026) ─────────────────────────────
// Julien : « pourquoi les numéros ne sont pas réattribués automatiquement quand une nouvelle annonce est captée ? »
// MESURÉ chez lui : deux articles préparés et filigranés, jamais publiés (« En attente »), faisaient attendre 24 h CHAQUE nouvelle annonce : elle
// était peut-être l'un d'eux, et seule l'extension lisait les photos (dernière lecture : cinq jours avant). 14 annonces sans N°.
// ICI, l'app regarde elle-même la photo de couverture (les octets par la route des photos de VRM), deux mesures indépendantes :
//   · la MARQUE lue (somme à clé juste) ⇒ c'est cet article : le code est rendu, la règle existante relie ;
//   · AUCUNE marque ET une photo DIFFÉRENTE de toutes celles de CHAQUE article marqué (distance > SEUIL_ECART_PHOTO, mesurée : même photo ≤ 13,
//     autre photo ≥ 19) ⇒ ce n'est aucun d'eux : le N° neuf part tout de suite ;
//   · l'EMPREINTE de la couverture sert aussi à la question « republiée ? » (src/republieTelephone.js), qui attendait la même lecture (`forcer`) ;
//   · photo illisible, article marqué sans empreinte, photo ressemblante ⇒ « pas su » : on attend, comme avant (24 h au plus).
// Rien n'est choisi par ressemblance (§5) : la ressemblance ne fait qu'ÉCARTER. Aucun N° déjà donné ne change ici.
import { distanceFiche, estEnAttente, SEUIL_ECART_PHOTO, LECTURE_MAX_MS } from '../enAttente.js';
import { codeMarqueCle } from './filigraneCle.js';
import { empreinteValide } from '../photoEmpreinte.js';

export const COUVERTURES_PAR_OUVERTURE = 40;
export const ENTRE_DEUX_MS = 400;
// Les articles qui font attendre : ouverts, filigranés, pas encore reliés à une annonce.
export const fichesQuiFontAttendre = (ouvertes) => (Array.isArray(ouvertes) ? ouvertes : []).filter((f) => estEnAttente(f) && f.marquees && !f.retireeAt);

// `marque` : { etat: 'lu', id } · { etat: 'rien' } · null (illisible) ; `hex` : l'empreinte de la couverture ou null.
export function verdictCouverture({ marque, hex, fiches } = {}) {
  if (marque && marque.etat === 'lu') { const code = codeMarqueCle(Number(marque.id)); return code ? { etat: 'marque', code } : { etat: 'pas-su' }; }
  if (!marque || marque.etat !== 'rien' || !empreinteValide(hex)) return { etat: 'pas-su' };
  const L = fichesQuiFontAttendre(fiches);
  for (const f of L) { const d = distanceFiche(f, [hex]); if (d == null || d <= SEUIL_ECART_PHOTO) return { etat: 'pas-su' }; }
  return { etat: 'autre' };
}
// Les annonces à regarder : sans N°, récentes (au-delà, la règle n'attend plus), avec une photo, pas déjà lues ; la plus ancienne d'abord.
export function couverturesALire({ annonces = [], numeroDe, creeDe, fiches = [], deja = new Set(), forcer = new Set(), maintenant = Date.now(), max = COUVERTURES_PAR_OUVERTURE } = {}) {
  const tous = fichesQuiFontAttendre(fiches).length > 0;
  if (!tous && !forcer.size) return [];
  return (annonces || []).map((it) => ({ id: String((it && it.id) || ''), url: it && (typeof it.photo === 'string' ? it.photo : it.photo && it.photo.url) || '', cree: Number(creeDe && creeDe(it)) || 0, it }))
    .filter((x) => x.id && (tous || forcer.has(x.id)) && /^https:/.test(x.url) && !deja.has(x.id) && !String((numeroDe && numeroDe(x.it)) || '').trim() && x.cree > 0 && maintenant - x.cree <= LECTURE_MAX_MS)
    .sort((a, b) => a.cree - b.cree).slice(0, Math.max(0, max)).map(({ id, url }) => ({ id, url }));
}
// Une photo à la fois. `octets(url)` ⇒ dataURL ou null ; `lireMarque(dataUrl, cle)` ; `empreinte(dataUrl)`. Rend { [id]: verdict }.
export async function lireCouvertures({ liste, fiches, cle, octets, lireMarque, empreinte, continuer = () => true, surUne = null, entreDeux = ENTRE_DEUX_MS }) {
  const out = {};
  for (const x of liste || []) {
    if (!continuer()) break;
    let v = { etat: 'pas-su' };
    try { const d = await octets(x.url); if (d) { const hex = await empreinte(d); v = verdictCouverture({ marque: cle ? await lireMarque(d, cle) : null, hex, fiches }); if (empreinteValide(hex)) v.hex = hex; } } catch (_) { /* pas su : on attend, comme avant */ }
    if (!continuer()) break;
    out[x.id] = v; if (surUne) surUne(x.id, v);
    if (entreDeux) await new Promise((k) => setTimeout(k, entreDeux));
  }
  return out;
}
