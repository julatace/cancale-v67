// ══════════════════════════════════════════════════════════════════════════
// LES QUESTIONS DE LA PAGE D'ACCUEIL — UNE SEULE LISTE, POUR LA PAGE ET POUR LES MOTEURS (21 déc., landing-seo)
// ══════════════════════════════════════════════════════════════════════════
// Conseils #98, #101, #125 (@matteocourquin) : être cité par Google et par les IA (« GEO ») demande des réponses
// FACTUELLES, complètes en elles-mêmes, et les mêmes dans la page et dans ses données structurées (`FAQPage`).
// La page (src/Accueil.jsx) rend ces réponses ; le build (src/seo/pagesPubliques.js) écrit les MÊMES phrases, en
// français, dans le bloc JSON-LD d'index.html et dans /llms.txt. Une réponse ne promet que ce que le code fait :
//   · les montants et les limites viennent d'api/_lib/plan-offres.js (par src/accueil-reglages.js) ;
//   · « daté au versement », « jamais deviné » : CLAUDE.md §5 (les chiffres) ;
//   · les questions d'avant (blocage, eBay, ordinateur, arrêt) gardent leurs clés et leurs cinq traductions.
// Pur : aucun React, aucune lecture. `t` = tr ; `prix` = le montant dans le format de la langue (« 20,00 € »).
// ══════════════════════════════════════════════════════════════════════════
import { PRIX_EXTENSION_MOIS, PRIX_PRO_MOIS, PRIX_ILLIMITE_MOIS, PRIX_EXTENSION_AN, PRIX_PRO_AN, ESSAI_JOURS } from '../accueil-reglages.js';
import { LIMITES_OFFRES } from '../abonnement/offresInclus.js';

// L'ordre de la page : ce que c'est, ce que ça coûte, ce que fait le gratuit, les sites, le risque, eBay seul,
// l'ordinateur, l'URSSAF, l'arrêt.
// (23 déc., accueil-parcours) + la fin de l'essai et la sécurité des données (ce que Julien veut voir expliqué).
export const FAQ_IDS = Object.freeze(['quoi', 'prix', 'gratuit', 'sites', 'blocage', 'ebay', 'ordinateur', 'finEssai', 'urssaf', 'arret', 'securite']);

// Les phrases de la réponse (texte seul ; la page ajoute ses liens).
export function reponsesFaq(id, t, prix) {
  const G = LIMITES_OFFRES.gratuit, E = LIMITES_OFFRES.extension;
  // Les noms des offres : ceux des cartes (tr('offres.nom.*')), jamais réécrits dans une phrase.
  const noms = { nomGratuit: t('offres.nom.gratuit'), nomExt: t('offres.nom.extension'), nomPro: t('offres.nom.pro') };
  switch (id) {
    case 'quoi': return [t('accueil.faq.quoi.r1'), t('accueil.faq.quoi.r2')];
    case 'prix': return [
      t('accueil.faq.prix.r1', { ...noms, nomIll: t('offres.nom.illimite'), ext: prix(PRIX_EXTENSION_MOIS), extAn: prix(PRIX_EXTENSION_AN), pro: prix(PRIX_PRO_MOIS), proAn: prix(PRIX_PRO_AN), ill: prix(PRIX_ILLIMITE_MOIS) }),   // (23 déc., fusion de main dans le train eBay) les quatre offres vendues ; un seul site ouvert (Vinted, « Bientôt »)
      t('accueil.faq.prix.r2', { ...noms, n: Number(ESSAI_JOURS) }),
    ];
    case 'gratuit': return [
      t('accueil.faq.gratuit.r1', { ...noms, comptes: G.comptesVinted, repub: G.republications, fav: G.favoris, offres: G.offresJour }),
      t('accueil.faq.gratuit.r2', noms),
    ];
    case 'sites': return [t('accueil.faq.sites.r1'), t('accueil.faq.sites.r2', { ...noms, n: E.comptesVinted })];
    case 'blocage': return [t('accueil.faq.blocage.r1'), t('accueil.faq.blocage.r2')];
    case 'ebay': return [t('accueil.faq.ebay.r1'), t('accueil.faq.ebay.r2')];
    case 'ordinateur': return [t('accueil.faq.ordinateur.r')];
    case 'finEssai': return [t('accueil.faq.finEssai.r1', { n: Number(ESSAI_JOURS) }), t('accueil.faq.finEssai.r2')];
    case 'urssaf': return [t('accueil.faq.urssaf.r1', noms), t('accueil.faq.urssaf.r2')];
    case 'securite': return [t('accueil.faq.securite.r1')];
    case 'arret': return [t('accueil.faq.arret.r1'), t('accueil.faq.arret.r2')];
    default: return [];
  }
}
