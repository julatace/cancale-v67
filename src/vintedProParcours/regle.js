// ══════════════════════════════════════════════════════════════════════════════
// LE PARCOURS « VINTED PRO » (30 déc., lancement) — la règle, sans React (banc : scripts/audit-lancement-structure.cjs)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « l'accompagnement pour un Vinted Pro, tout doit être parfait ». Un vendeur qui est (ou devient) Vinted Pro a
// quatre choses à poser dans VRM, chacune à UN toucher de son écran. Rien d'inventé, rien de juridique ajouté : seulement ce
// que VRM sait déjà faire et ce que CLAUDE.md §5 fixe (le régime n'est JAMAIS deviné ; le pays du vendeur ; la facture Pro
// d'Argent → Factures). Une étape que VRM peut vérifier dit « fait » d'elle-même ; une étape qu'il ne peut pas vérifier
// n'a PAS de coche (aucun « c'est fait » à la main) : un chevron seulement.
//   pays     — le pays où il déclare (`vrm_pays` POSÉ ; le pays par défaut deviné ne compte pas) ;
//   statut   — le régime fiscal choisi (`regimeFiscal()` ≠ null ; jamais deviné) ;
//   compte   — le type de compte Vinted (Pro) : LU par VRM sur le profil, dans Comptes et sites ;
//   factures — Ma facture (SIRET, forme, TVA) et les factures Pro : Argent → Factures.
// ══════════════════════════════════════════════════════════════════════════════
export const ETAPES_PRO = Object.freeze(['pays', 'statut', 'compte', 'factures']);
// L'état d'une étape : 'fait' · 'afaire' · 'ouvrir' (VRM ne peut pas le vérifier d'ici : pas de coche).
export function etapesPro({ paysPose = null, regime = null } = {}) {
  return ETAPES_PRO.map((id) => ({
    id,
    etat: id === 'pays' ? (paysPose ? 'fait' : 'afaire') : id === 'statut' ? (regime ? 'fait' : 'afaire') : 'ouvrir',
  }));
}
// Combien d'étapes vérifiables sont faites, sur combien.
export function avancementPro(etapes) {
  const v = (etapes || []).filter((e) => e.etat !== 'ouvrir');
  return { faites: v.filter((e) => e.etat === 'fait').length, sur: v.length };
}
