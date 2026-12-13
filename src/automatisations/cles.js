// ── src/automatisations/cles.js — LA LISTE FERMÉE DES AUTOMATISMES (13 déc., automatismes-clairs) ─────────────────────
// Julien (13 déc.) : « tout ce qui est automatisation […] que tout soit clair, précis, simple et traçable ».
// UNE liste, partagée par :
//   · l'écran « Automatismes » de l'app (src/automatisations/EcranAutomatismes.jsx) : un groupe par famille, une rangée par clé ;
//   · le journal « Ce que VRM a fait » : chaque geste automatique porte `auto: '<cle>'` (serveur : api/_lib/securite-compte.js) ;
//   · l'extension (session N3) : la liste est RECOPIÉE telle quelle (même clés, même ordre, mêmes groupes) — ce fichier
//     reste SANS import et en données pures pour être recopié par script.
// (13 déc., après l'inventaire docs/passation/2026-12-13-automatismes-inventaire.md) Retirés avant tout usage : `favoris_filtres`,
// `dressing` (des réglages, aucun geste), `favoris_vestiaire` (une série sur SON clic confirmé, pas un automatisme). Ajoutés :
// `offres_sites`, `repub_programme`, `av_relances`, `ebay_retrait` ; `retirer_partout` = Leboncoin seul ; `masquer_ailleurs`
// n'a pas d'interrupteur (toujours actif, `lit.toujours`).
// Une clé ne se renomme jamais (elle est écrite dans des journaux en base) ; une clé neuve s'AJOUTE en fin de son groupe.
// Les textes visibles sont des CLÉS tr() (src/i18n/langues/*/automatismes.js) : `autoCle.<cle>` (nom) et `autoCle.<cle>.p`
// (une phrase ≤ 8 mots). Rien ici ne change un réglage ni un défaut : tout reste éteint par défaut.
//
// Champs :
//   cle      identifiant écrit au journal (`auto`) — [a-z0-9_]{2,24}
//   groupe   la famille (GROUPES_AUTO) ; même ordre dans l'app et le panneau de l'extension
//   sites    où il agit : vinted · leboncoin · vestiaire · ebay
//   regler   où il se RÈGLE (jamais déplacé) : { ou: 'extension', page: 'automatisations', id: <id de la rangée du panneau> }
//            ou { ou: 'app', tab: <onglet>, ancre?: <section> }
//   lit      où l'app LIT allumé/éteint (null = pas lisible par l'app ⇒ « — », jamais deviné) :
//            { bleam: <section vinted_bleam> } · { cle: <clé load>, chemin: 'comptes.*.actif' | 'actif' | true }
//            · { cle, chemin: 'leboncoin' (absent ⇒ allumé, seul `false` éteint) | 'pasFaux' (seul `false` éteint) }
//            · { toujours: true } (aucun interrupteur) · { ebay: <moteur> } (route /api/ebay?action=autolire) · { serveur: 'favoris' }
//   sortes   les sortes du journal de l'extension (`noterJournal`) / types serveur qui sont des gestes de CET automatisme

export const GROUPES_AUTO = Object.freeze(['favoris', 'offres', 'prix', 'apresvente', 'partout', 'ebay']);

export const CLES_AUTO = Object.freeze([
  // ── Favoris ──
  { cle: 'favoris_messages', groupe: 'favoris', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'favoris' }, lit: { serveur: 'favoris' }, sortes: ['favori', 'favori_auto_saute'] },
  { cle: 'favoris_lot', groupe: 'favoris', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'lot' }, lit: { bleam: 'lotFavoris' }, sortes: ['favori'] },
  // ── Offres ──
  { cle: 'offres_accepter', groupe: 'offres', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'offres' }, lit: { cle: 'vinted_offres_auto', chemin: true }, sortes: ['offre_acceptee', 'offre_refusee'] },
  { cle: 'offres_paliers', groupe: 'offres', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'paliers' }, lit: { cle: 'vinted_offres_paliers', chemin: 'actif' }, sortes: ['contre_offre'] },
  { cle: 'offres_agent', groupe: 'offres', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'agent' }, lit: { bleam: 'agent' }, sortes: ['agent', 'offre_acceptee', 'offre_refusee', 'contre_offre', 'reponse'] },
  { cle: 'offres_relance', groupe: 'offres', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'relance' }, lit: { bleam: 'relanceOffres' }, sortes: ['relance_offre'] },
  { cle: 'offres_sites', groupe: 'offres', sites: ['leboncoin', 'vestiaire'], regler: { ou: 'app', tab: 'parametres', ancre: 'offres-auto-sites' }, lit: null, sortes: [] },
  // ── Prix et annonces ──
  { cle: 'prix_baisse', groupe: 'prix', sites: ['vinted', 'leboncoin', 'vestiaire'], regler: { ou: 'extension', page: 'automatisations', id: 'baisse' }, lit: { cle: 'vinted_baisse_regle', chemin: 'comptes.*.actif' }, sortes: ['baisse_prix'] },
  { cle: 'repub_cycle', groupe: 'prix', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'cycle' }, lit: { bleam: 'cycle' }, sortes: ['baisse_prix', 'republiee', 'brouillon', 'mise_en_ligne', 'repub_pause_verif'] },
  { cle: 'repub_programme', groupe: 'prix', sites: ['vinted'], regler: { ou: 'app', tab: 'annonces', ancre: 'republier' }, lit: null, sortes: ['republiee', 'mise_en_ligne', 'repub_pause_verif'] },
  { cle: 'brouillons_auto', groupe: 'prix', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'brouillons' }, lit: { bleam: 'brouillonsAuto' }, sortes: ['brouillon'] },
  { cle: 'sauvegarde', groupe: 'prix', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'sauvegarde' }, lit: { bleam: 'sauvegarde' }, sortes: ['reglage_auto'] },
  // ── Après la vente ──
  { cle: 'av_bordereau', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-bordereau' }, lit: { bleam: 'bordereau' }, sortes: ['bordereau'] },
  { cle: 'av_msg_vente', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-msgVente' }, lit: { bleam: 'msgVente' }, sortes: ['message_acheteur'] },
  { cle: 'av_msg_finalise', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-msgFinalise' }, lit: { bleam: 'msgFinalise' }, sortes: ['message_acheteur'] },
  { cle: 'av_msg_relais', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-msgRelais' }, lit: { bleam: 'msgRelais' }, sortes: ['message_acheteur'] },
  { cle: 'av_msg_evaluation', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-msgEvaluation' }, lit: { bleam: 'msgEvaluation' }, sortes: ['message_acheteur'] },
  { cle: 'av_eval5', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'av-eval5' }, lit: { bleam: 'eval5' }, sortes: ['evaluation'] },
  { cle: 'av_relances', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'relances', id: 'relances' }, lit: { bleam: 'relances' }, sortes: ['message_acheteur'] },
  { cle: 'stock_auto', groupe: 'apresvente', sites: ['vinted'], regler: { ou: 'extension', page: 'automatisations', id: 'stockauto' }, lit: { bleam: 'stockAuto' }, sortes: ['stock_auto'] },
  // ── Vendue ailleurs ──
  { cle: 'masquer_ailleurs', groupe: 'partout', sites: ['vinted'], regler: null, lit: { toujours: true }, sortes: ['masquee', 'demasquee'] },
  { cle: 'retirer_partout', groupe: 'partout', sites: ['leboncoin'], regler: { ou: 'extension', page: 'automatisations', id: 'retirer' }, lit: { cle: 'vrm_retirer_partout_reglage', chemin: 'leboncoin' }, sortes: [] },
  { cle: 'ebay_retrait', groupe: 'partout', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay' }, lit: { cle: 'vrm_ebay_retrait_auto', chemin: 'pasFaux' }, sortes: [] },
  // ── eBay (serveur, api/_lib/ebay-automatismes.js) ──
  { cle: 'ebay_baisse', groupe: 'ebay', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'baisse' }, sortes: ['baisse'] },
  { cle: 'ebay_offres', groupe: 'ebay', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'offres' }, sortes: ['offres'] },
  { cle: 'ebay_paliers', groupe: 'ebay', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'paliers' }, sortes: ['paliers'] },
  { cle: 'ebay_relance', groupe: 'ebay', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'relance' }, sortes: ['relance'] },
  { cle: 'ebay_seuil', groupe: 'ebay', sites: ['ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'seuil' }, sortes: ['seuil', 'seuilretire'] },
  { cle: 'ebay_vinted', groupe: 'ebay', sites: ['vinted', 'ebay'], regler: { ou: 'app', tab: 'parametres', ancre: 'ebay-automatismes' }, lit: { ebay: 'vinted' }, sortes: ['vinted'] },
]);

// Les RAISONS d'un arrêt ou d'un geste sauté, en codes (jamais un texte libre, jamais un nom) : l'extension et le serveur
// écrivent `raison: '<code>'` (un code inconnu se dit « autre raison », jamais inventé). Texte : `autoRaison.<code>`.
export const RAISONS_AUTO = Object.freeze([
  'captcha', 'prudence', 'plafond_heure', 'plafond_jour', 'pause_403', 'pause_429', 'compte_restreint', 'compte_suspendu',
  'abonnement', 'onglet_absent', 'extension_ancienne', 'sans_plancher', 'sous_plancher', 'sans_identite', 'prix_change',
  'pas_relue', 'refus_site', 'sans_reponse', 'jeton', 'scope', 'deja_en_ligne', 'pas_prouvee', 'frais', 'exclu', 'eteint',
  'article_vendu', 'tout_arrete', 'pas_appris', 'compte_precieux', 'heure_passee', 'compte_banni', 'compte_bloque', 'autre',   // `autre` : un code que la source ne range pas ici — dit « autre raison », jamais inventé
]);

const PAR_CLE = new Map(CLES_AUTO.map((a) => [a.cle, a]));
export const cleAutoValide = (k) => (typeof k === 'string' && PAR_CLE.has(k) ? k : null);
// `'*'` : un arrêt qui vaut pour TOUS les automatismes de l'extension sur ce compte (captcha, « Tout arrêter », abonnement…).
export const TOUS_AUTO = '*';
export const automatisme = (k) => PAR_CLE.get(k) || null;
export const raisonAutoValide = (r) => (typeof r === 'string' && RAISONS_AUTO.includes(r) ? r : null);
// Le moteur eBay (journal `ebay_tokens_automatismes.journal[].moteur`) ⇒ sa clé.
export const CLE_MOTEUR_EBAY = Object.freeze({ baisse: 'ebay_baisse', offres: 'ebay_offres', paliers: 'ebay_paliers', relance: 'ebay_relance', seuil: 'ebay_seuil', seuilretire: 'ebay_seuil', vinted: 'ebay_vinted' });
