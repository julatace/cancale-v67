// ── UN PRIX D'ACHAT SUSPECT : UNE QUESTION, UNE FOIS, AU MOMENT DE LA SAISIE (24 déc. 2026, compta-juste, proposition 161) ──
// Julien a validé : « poser une question avant d'enregistrer un prix d'achat suspect : 100 fois trop haut (virgule oubliée),
// au-dessus de 3 fois le prix de vente lu, ou plus haut que le reçu. Une seule fois, au moment de la saisie. »
// ⚠️ RIEN N'EST CORRIGÉ NI REFUSÉ : VRM demande « c'est bien ça ? » et SON second toucher enregistre le montant TAPÉ, tel quel
//    (§2.5 : le prix d'achat n'est jamais deviné ni écrasé). Sans prix de vente ni reçu LUS ⇒ aucune question (rien à comparer).
// Règle PURE : src/SaisieRapide.jsx l'appelle ; scripts/audit-compta-juste.cjs l'exécute.
export const FOIS_VENTE = 3;      // « au-dessus de 3 fois le prix de vente lu »
export const FOIS_VIRGULE = 100;  // « 100 fois trop haut » : 4 500 tapé pour 45

const nb = (x) => (x != null && x !== '' && Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : null);

// Rend null (rien de suspect, ou rien à comparer) ou { raison: 'virgule' | 'vente' | 'recu', reference }.
// `vente` : le prix de vente LU de cette vente ; `recu` : le montant du reçu de CET achat (par identité), s'il est lu.
export function prixAchatSuspect(montant, { vente = null, recu = null } = {}) {
  const m = nb(montant); if (m == null) return null;
  const v = nb(vente), r = nb(recu);
  if (v != null && m >= v * FOIS_VIRGULE && m / FOIS_VIRGULE <= v * FOIS_VENTE) return { raison: 'virgule', reference: v };
  if (v != null && m > v * FOIS_VENTE) return { raison: 'vente', reference: v };
  if (r != null && Math.round(m * 100) > Math.round(r * 100)) return { raison: 'recu', reference: r };
  return null;
}
