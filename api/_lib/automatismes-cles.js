// LA LISTE FERMÉE des réglages des automatismes que le serveur range pour le Gratuit et l'Extension (21 déc.) —
// sans import, lue par la route (api/_lib/automatismes.js), l'app (src/abonnement/automatismesServeur.js) et recopiée
// dans 063 §6 (`vrm_main_automatismes`) et l'extension (background.js `CLES_AUTOMATISMES_SERVEUR`).
export const CLE_FICHES = 'vinted_annonce_numeros';
export const LIGNE_AUTO = 'vrm_reglages_auto';
// Rangées dans `main` (la même liste que 063 §6).
export const CLES_MAIN = Object.freeze(['vinted_offres_auto', 'vinted_offre_refus_msg', 'vinted_offre_refus_variantes', 'vinted_offre_accepte_msg',
  'vinted_offres_paliers', 'vinted_offres_garde', 'vinted_baisse_regle', 'vinted_bleam', 'vinted_cadence', 'vrm_seuil_prix',
  'vrm_retirer_partout_reglage', CLE_FICHES]);
// Recopiées dans la ligne `vrm_reglages_auto` (celles que l'extension y lit) ; `vrm_prix_mini` (prix mini par N°,
// posé depuis le panneau) n'y vit que là ; `vrm_tampons` (26 déc. : ce qui s'écrit sur le bordereau, choisi dans le panneau) aussi.
export const CLES_LIGNE = Object.freeze(['vinted_offres_auto', 'vinted_offre_refus_msg', 'vinted_offre_refus_variantes', 'vinted_offre_accepte_msg',
  'vinted_offres_paliers', 'vinted_baisse_regle', 'vinted_bleam', 'vinted_cadence', 'vrm_seuil_prix', 'vrm_retirer_partout_reglage', 'vrm_prix_mini', 'vrm_tampons', 'vrm_regle_prix', 'vrm_filigrane_visible']);
export const CLES_AUTOMATISMES = Object.freeze([...new Set([...CLES_MAIN, ...CLES_LIGNE])]);
export const CHAMPS_FICHE = Object.freeze(['min', 'refuse']);
