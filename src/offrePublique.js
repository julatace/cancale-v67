// ══════════════════════════════════════════════════════════════════════════
// L'OFFRE, DITE AUX INCONNUS — UNE SEULE PHRASE (18 déc., revue des experts, B4)
// ══════════════════════════════════════════════════════════════════════════
// La page d'accueil se contredisait : « 3 jours gratuits » dans le héros, « Gratuit pour
// l'instant · Ensuite, 3 jours d'essai » plus bas, Solo « +3 €/compte · bientôt » alors que
// Solo = un compte vendeur par plateforme, Pro « bientôt ». Les offres sont fixées par Julien
// (CLAUDE.md §3 « Offres ») : Solo 16,99 € = 1 compte vendeur par plateforme + comptes d'achat
// illimités ; Pro 19,99 € = comptes vendeurs illimités. Les pages publiques (accueil, /tarifs,
// /declarer) disent donc UNE chose : « 3 jours gratuits, sans carte, puis 16,99 €/mois » — ni
// « Gratuit pour l'instant », ni « bientôt », ni supplément par compte.
// Les valeurs : src/accueil-reglages.js (ESSAI_JOURS = le serveur et les CGV, PRIX_MOIS = les CGV,
// SANS_CARTE_BANCAIRE dérivée d'ACCES_OFFERT : « sans carte » disparaît le jour où l'essai passe
// par Stripe). Juges : scripts/audit-offre-publique.cjs, bancs accueil et accueil-nouveaux.
import { PRIX_MOIS, ESSAI_JOURS, SANS_CARTE_BANCAIRE } from './accueil-reglages.js';

export const CLE_PHRASE_ESSAI = SANS_CARTE_BANCAIRE ? 'accueil.offre.essaiPrixSansCarte' : 'accueil.offre.essaiPrix';

// `tr` : celui de la page (src/i18n) ; `prixTexte` : le montant dans le format de la langue
// (« 16,99 € » en français, « €16.99 » ailleurs) — jamais une autre valeur que PRIX_MOIS.
export function phraseEssaiPrix(tr, prixTexte) {
  return tr(CLE_PHRASE_ESSAI, { n: Number(ESSAI_JOURS), prix: prixTexte(PRIX_MOIS) });
}
