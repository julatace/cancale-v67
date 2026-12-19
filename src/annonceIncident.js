// ════════════════════════════════════════════════════════════════════════
// LE BANDEAU D'INCIDENT DE JULIEN, CÔTÉ APP (18 déc., idée 3)
// ════════════════════════════════════════════════════════════════════════
// Le serveur (api/_lib/annonce-incident.js, `mode=annonce`) rend { id, texte, at, fin }
// ou null. Ici, la règle d'affichage, pure (l'audit l'exécute) :
//   · une annonce lue, pas finie, pas fermée sur cet appareil ⇒ montrée ;
//   · fermée (la croix) ⇒ son id est noté sur l'appareil : elle ne revient pas,
//     une NOUVELLE annonce (autre id) revient ;
//   · « pas su » (lecture ratée, forme inconnue) ⇒ rien (ni bandeau, ni « tout va bien »).
// ════════════════════════════════════════════════════════════════════════
export const CLE_ANNONCES_FERMEES = 'vrm_annonces_fermees';
export const URL_ANNONCE = '/api/compte?mode=annonce';

export function annonceAMontrer(reponse, fermees = [], maintenant = Date.now()) {
  if (!reponse || reponse.ok !== true) return null;
  const a = reponse.annonce;
  if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !a.id) return null;
  const texte = typeof a.texte === 'string' ? a.texte.trim() : '';
  if (!texte) return null;
  const fin = Date.parse(a.fin);
  if (!Number.isFinite(fin) || fin <= maintenant) return null;
  if (Array.isArray(fermees) && fermees.includes(a.id)) return null;
  return { id: a.id, texte, fin };
}

export function lireFermees() {
  try { const v = JSON.parse(localStorage.getItem(CLE_ANNONCES_FERMEES) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch (_) { return []; }
}
export function noterFermee(id) {
  try { localStorage.setItem(CLE_ANNONCES_FERMEES, JSON.stringify([...lireFermees().filter((x) => x !== id), id].slice(-30))); } catch (_) {}
}
