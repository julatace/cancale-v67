// ════════════════════════════════════════════════════════════════════════════
//  LES PUBLICATIONS (27 déc., fluidité — Julien : « ça fait que recharger »)
//
//  Une PUBLICATION est un chiffre qu'un écran calcule et range pour les autres (CLAUDE.md §5, « une seule règle par notion, un seul
//  propriétaire ») : ouvrir Ventes réécrivait « à expédier », « prêts à imprimer », « vendus »… et chacune rendait périmés TOUS les
//  écrans gardés (src/ecransGardes.jsx) : le retour sur Aujourd'hui, Achats ou Annonces repartait de zéro. Mesuré (vraies données) :
//  sept clés par ouverture de Ventes, vingt à l'ouverture d'Aujourd'hui, jamais un geste.
//  Leurs lecteurs les suivent en direct (`useLigneSynchro`, `ecouterSauvegarde`) ou les lisent à chaque rendu : un écran gardé qui
//  revient est montré tout de suite, puis redessiné UNE fois derrière. Vérifié par scripts/audit-v18-fluide.cjs (aucun lecteur figé :
//  une clé d'ici lue une fois au montage, sans écoute, dans un écran gardé ⇒ rouge).
//  ⚠️ Jamais ici une clé que SON geste écrit (fiches, N°, liens, prix, choix) : celles-là remontent l'écran, comme avant.
// ════════════════════════════════════════════════════════════════════════════
export const CLES_PUBLICATIONS = [
  'vrm_colis_aposter', 'vrm_colis_prets', 'vrm_envois_qr', 'vrm_colis_retirer', 'vrm_agenda_envoi', 'vrm_lbc_a_retirer_pub',
  'vrm_stock_vendus', 'vinted_nums_physiques', 'vrm_paires_dorment', 'vrm_stats_stock', 'vrm_republier_proposees', 'vrm_vus_en_ligne',
  'vinted_annonces_email_sold', 'vrm_annonces_achetees', 'vrm_prix_lus', 'vrm_vues_lues',
  'vinted_offres_garde', 'vinted_masquer_ailleurs', 'vrm_retirer_partout',
  'vinted_urssaf_mois', 'vrm_benefice_jours', 'vrm_stats_ventes', 'vrm_stats_transporteurs_ventes_ebay',
  'vrm_achats_jours', 'vrm_achats_stats', 'vrm_achats_releve', 'vrm_geo_cache_v2',
  'vrm_argent_a_revenir', 'vrm_attente_vente', 'vrm_stats_non_retires', 'vrm_atelier_achats', 'vrm_planchers_ebay', 'vrm_sante', 'vrm_pub_retours_litiges',
  // Mémoires de la cloche (ce qui a déjà été annoncé) : lues par la coque seule.
  'vinted_notif_seen_convs', 'vinted_notif_seen_ventes', 'vinted_notif_last_sales', 'vinted_notif_last_invoices',
];
const ENSEMBLE = new Set(CLES_PUBLICATIONS);
// Une publication par site (`vrm_stats_transporteurs_achats`, `…_ventes_vestiaire`…) : la même règle, sans les nommer une à une.
export const estPublication = (k) => ENSEMBLE.has(String(k || '')) || /^vrm_stats_transporteurs(_|$)/.test(String(k || ''));
