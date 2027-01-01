// ══════════════════════════════════════════════════════════════════════════
// L'OFFRE, DITE AUX INCONNUS — UNE SEULE PHRASE (18 déc., revue des experts, B4)
// ══════════════════════════════════════════════════════════════════════════
// La page d'accueil se contredisait : « 3 jours gratuits » dans le héros, « Gratuit pour
// l'instant · Ensuite, 3 jours d'essai » plus bas, Solo « +3 €/compte · bientôt » alors que
// Solo = un compte vendeur par plateforme, Pro « bientôt ». Les offres sont fixées par Julien
// (CLAUDE.md §3 « Offres », 22 déc., 19 h 45) : Gratuit ; 9,99 € ; 19,99 € ; 24,99 €
// (il n'y a PAS d'offre à 15 €). Les pages publiques (accueil, /tarifs,
// /declarer) disent donc UNE chose : « 3 jours gratuits sur Tout VRM, sans carte, puis 20,00 €/mois » — ni
// « Gratuit pour l'instant », ni « bientôt », ni supplément par compte.
// Les valeurs : src/accueil-reglages.js (ESSAI_JOURS = le serveur et les CGV, PRIX_MOIS = les CGV,
// SANS_CARTE_BANCAIRE dérivée d'ACCES_OFFERT : « sans carte » disparaît le jour où l'essai passe
// par Stripe). Juges : scripts/audit-offre-publique.cjs, bancs accueil et accueil-nouveaux.
import { PRIX_MOIS, ESSAI_JOURS, SANS_CARTE_BANCAIRE, PRIX_EXTENSION_MOIS, PRIX_PRO_MOIS, PRIX_ILLIMITE_MOIS } from './accueil-reglages.js';
import { paiementOuvertLu } from './abonnement/mentionPro.js';
// (22 déc., nouvelle grille) LES OFFRES PAYANTES montrées par les pages publiques (accueil, /tarifs), dans l'ordre : la clé
// d'`OFFRES` (api/_lib/plan-offres.js) et son montant. UNE liste pour toutes les pages.
export const OFFRES_PUBLIQUES = Object.freeze([['extension', PRIX_EXTENSION_MOIS], ['pro', PRIX_PRO_MOIS], ['illimite', PRIX_ILLIMITE_MOIS]]);

export const CLE_PHRASE_ESSAI = SANS_CARTE_BANCAIRE ? 'accueil.offre.essaiPrixSansCarte' : 'accueil.offre.essaiPrix';

// `tr` : celui de la page (src/i18n) ; `prixTexte` : le montant dans le format de la langue
// (« 20,00 € » en français, « €20.00 » ailleurs) — jamais une autre valeur que PRIX_MOIS.
// (1er janv. 2027) Paiement fermé (ou pas su) ⇒ « à l'ouverture des abonnements » : l'app ne donne pas l'essai avant. Même source
// que l'app : `paiementOuvert` du serveur (src/abonnement/mentionPro.js). La page appelle `useEtatOffres()`.
export const CLE_PHRASE_OUVERTURE = 'accueil.offre.essaiOuverture';
export function phraseEssaiPrix(tr, prixTexte) {
  return tr(paiementOuvertLu() ? CLE_PHRASE_ESSAI : CLE_PHRASE_OUVERTURE, { n: Number(ESSAI_JOURS), prix: prixTexte(PRIX_MOIS) });
}
