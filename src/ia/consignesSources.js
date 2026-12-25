// ════════════════════════════════════════════════════════════════════════════
//  LES SOURCES CITÉES PAR LES RÈGLES (23 déc. 2026, intégration IA)
//  Les pages d'aide de Vinted lues pour écrire une règle (adresse, ce qu'elles disent, date) : une note de preuve.
//  Ce n'est PAS du texte d'interface : rien ici n'est montré au vendeur tel quel. Ce que le vendeur voit passe par tr()
//  (src/i18n/). Les modules `src/ia/consignes*.js` sont hors du contrôle des textes français (audit-traduction-restes,
//  HORS_MODULES) pour cette seule raison — un texte affiché ici serait une faute.
// ════════════════════════════════════════════════════════════════════════════
export const SOURCES_FORMAT = Object.freeze([
  Object.freeze({ url: 'https://www.vinted.fr/help/51', quoi: 'format proposé à la mise en ligne ; limites = celles du transporteur', lu: '2026-12-22', comment: 'extrait du moteur de recherche' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/160', quoi: 'colis plus grand que la taille choisie : frais possibles, changement au dépôt', lu: '2026-12-22', comment: 'extrait du moteur de recherche' }),
]);

export const SOURCES_VERIFIER = Object.freeze([
  Object.freeze({ url: 'https://www.vinted.fr/catalog-rules', quoi: 'articles interdits, annonce masquée ou supprimée', lu: '2026-12-22' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/307', quoi: 'contrefaçon, marque sans rapport, « inspiré par », « semblable à »', lu: '2026-12-22' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/349', quoi: 'informations privées (téléphone, adresse, banque)', lu: '2026-12-22' }),
]);
