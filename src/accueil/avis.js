// ── « ILS UTILISENT VRM » — LES AVIS DE LA PAGE PUBLIQUE (1er déc., accueil-public) ──
// ⚠️⚠️ SEULEMENT de VRAIS avis : ceux que sert `GET /api/compte?mode=avis&vue=publics`
// (api/_lib/avis-clients.js, lot avis-clients) — CHOISIS par Julien ET acceptés par leur auteur.
// Rien d'inventé, aucun repli : réponse vide, refusée, mal formée ou injoignable ⇒ `[]` et la
// section n'est PAS rendue (§2.3). Demandés seulement à l'approche de la section (jamais au
// premier affichage) ; aucune session envoyée. Module PUR + une lecture (budget du fichier d'entrée).
export const ADRESSE_AVIS = '/api/compte?mode=avis&vue=publics';
const MAX = 6;

// Ce que la page peut montrer d'une réponse : { prenom, texte, mois } valides, au plus six.
// (La note n'est pas affichée : aucune étoile sur la page publique — banc accueil.)
export function avisMontrables(reponse) {
  if (!reponse || reponse.ok !== true || !Array.isArray(reponse.avis)) return [];
  return reponse.avis
    .filter((a) => a && typeof a.prenom === 'string' && a.prenom.trim() && typeof a.texte === 'string' && a.texte.trim())
    .slice(0, MAX)
    .map((a) => ({ prenom: a.prenom.trim().slice(0, 40), texte: a.texte.trim().slice(0, 600), mois: /^\d{4}-\d{2}$/.test(String(a.mois || '')) ? a.mois : null }));
}

export async function lireAvis(f = typeof fetch === 'function' ? fetch : null) {
  if (!f) return [];
  try {
    const r = await f(ADRESSE_AVIS, { credentials: 'omit' });
    if (!r || !r.ok) return [];
    return avisMontrables(await r.json());
  } catch (_) { return []; }
}
