// ═══════════════════════════════════════════════════════════════════════════
// PARAMÈTRES RANGÉS PAR CE QUE LE VENDEUR VEUT FAIRE (15 nov. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « je veux que les paramètres soient améliorés », « quelque chose de
// pratique et de compréhensible », « un meilleur visuel » — il va ouvrir VRM à
// d'autres vendeurs. Mesuré avant (docs/passation/2026-11-15-parametres.md) :
// 73 rangées sur six écrans d'iPhone dans l'onglet « Réglages », 11 dans « Mon
// compte », l'abonnement dans un troisième onglet ; la recherche ne cherchait que
// dans le premier.
//
// Ici, la RÈGLE seule (aucun React) : dix catégories, chacune ses groupes, et la
// table des liens profonds. Le rendu est `src/ecrans/Reglages.jsx` ; les rangées
// (leurs `id`, leurs `data-*`, leurs panneaux) n'y changent pas : elles sont
// RANGÉES ailleurs, rien d'autre.
//
// ⚠️ Un réglage ajouté plus tard dans un groupe d'avant (`GROUPES_REGLAGES` /
// `GROUPES_COMPTE`) sans être nommé ici n'est JAMAIS perdu : il part dans la
// catégorie de son ancien groupe (`CATEGORIE_DU_GROUPE`), à la fin, sous le titre
// de ce groupe. (« Qui numérote ? » posé dans le groupe `stock`, par exemple,
// arrive dans « Stock et numéros ».) Un groupe inconnu va dans « Aide ».
// Vérifié par `scripts/audit-parametres.cjs` et le banc `parametres-refonte`.
// ═══════════════════════════════════════════════════════════════════════════

// Chaque catégorie : son id (stable : liens, bancs), son icône (ICON_PATHS), sa clé de
// titre et de phrase (tr), et ses groupes — un groupe = un titre (ou aucun) et ses
// rangées, dans l'ordre. `pied` : l'id d'un groupe d'avant dont la note de bas se garde.
// (6 déc., Julien : « réorganise, que tout soit beaucoup plus clair » — proposition validée, « fais les deux ») HUIT
// catégories par geste, au lieu de treize : l'abonnement rentre dans « Mon compte », les e-mails et les SMS dans « Comptes
// et plateformes » (ce que VRM lit pour toi), tout ce que fait l'extension dans « Extension et automatismes » (connexion,
// automatismes, prudence), le stock dans « Ventes, colis et stock », les vérifications d'état ensemble dans « Aide et
// état ». Les MÊMES rangées, les mêmes panneaux, les mêmes liens profonds — rien n'est retiré.
// Inventaire et proposition : docs/passation/2026-12-06-parametres-proposition.md.
export const CATEGORIES = [
  { id: 'compte', ic: 'compte', groupes: [
    { id: 'profil', items: ['prenom'], pied: 'profil' },
    // (6 déc.) L'abonnement dans son groupe : la note du prénom (« Pour te dire bonjour… ») reste sous le prénom.
    { id: 'abonnement', items: ['abonnement', 'abonnement-ouvrir'] },
    { id: 'connexion', titre: 'reglages.groupe.connexion', items: ['email', 'motdepasse', 'google', 'double', 'appareils', 'code-local', 'connexion-qr', 'claude'] },   // (28 déc.) + brancher Claude
    { id: 'equipe', titre: 'parametres.g.equipe', items: ['equipe', 'lien-aide', 'aidant'] },   // (12 déc., parametres-propres) l'aidant rejoint l'équipe
    { id: 'communaute', items: ['communaute-visible'] },   // (26 déc.) la carte et le classement
    { id: 'sortir', items: ['deconnexion'], pied: 'sortir' },
    { id: 'supprimer', items: ['fermer'] },
  ] },
  { id: 'plateformes', ic: 'grid', groupes: [
    // (23 déc., navigation « comme Boursorama ») + un lien par site vers SES réglages (« Réglages Vinted › ») ; les rangées de site
    // (eBay, ses automatismes…) restent nommées ici mais ne sont rendues que dans les réglages de leur site (src/navigation/reglagesSites.js).
    { id: 'comptes', items: ['messites', 'reglages-vinted', 'reglages-ebay', 'reglages-leboncoin', 'reglages-vestiaire', 'liens', 'mes-plateformes', 'ebay', 'ebay-compte-ebay', 'historique'] },   // (17 déc.) « Mes sites » en tête
  ] },
  // (30 déc., lancement — Julien : « bien ranger les e-mails ») LES E-MAILS ONT LEUR CATÉGORIE : relier sa boîte est la 3e marche du
  // démarrage, elle se trouve d'un coup d'œil (avant : un groupe « Ce que VRM lit » au fond de « Comptes et sites »). Les mêmes rangées.
  { id: 'emails', ic: 'mail', groupes: [
    { id: 'lectures', items: ['adresses', 'adresse-vrm', 'ventes-email', 'sms-colis', 'import'] },
  ] },
  { id: 'extension', ic: 'spark', groupes: [
    { id: 'extension', titre: 'parametres.g.extension', items: ['connexionsext', 'adistance', 'capte', 'venir-de'] },   // (23 déc.) venir de Vintex ou Bleam
    { id: 'auto', titre: 'parametres.g.auto', items: ['automatismes-ecran', 'automatisations-ext', 'ebay-automatismes', 'ebay-vente', 'ebay-recherches'] },
    // (23 déc., parametres-coherence) « Prix et offres » : ce qui décide d'un PRIX de vente (« Comment protéger tes prix ? », les offres
    // acceptées seules), rangé ensemble. (30 déc., lancement) Une catégorie de deux rangées devient un GROUPE titré des Automatisations :
    // c'est le plancher que respectent les baisses et les offres automatiques. Les mêmes rangées, les mêmes liens.
    { id: 'prix', titre: 'v4.pm.cat.prix', items: ['proteger-prix', 'offres-auto-sites'] },
    { id: 'prudence', titre: 'parametres.g.prudence', items: ['securite-comptes', 'discretion', 'membresexclus', 'vacances', 'santecomptes'] },
  ] },
  // (21 déc., parametres-clairs — Julien : « dans les paramètres c'est assez brouillon, on comprend pas trop ») « Ventes et colis »
  // mélangeait l'imprimante, les numéros et la mise en ligne : DEUX catégories, « Colis et bordereaux » (id `ventes` gardé : liens,
  // bancs) et « Stock et numéros » (`rangement`). Les mêmes rangées, les mêmes panneaux — rien n'est retiré.
  { id: 'ventes', ic: 'truck', groupes: [
    { id: 'colis', titre: 'parametres.g.colis', items: ['imprimante', 'format-colis', 'carte-merci', 'ebay-etiquettes'] },
  ] },
  { id: 'rangement', ic: 'box', groupes: [
    // « Stock et rangement » : le titre d'avant, et le lien « Organisation » dessous (CLAUDE.md §3).
    { id: 'stock', titre: 'reglages.groupe.stock', items: ['numeros', 'etiquetage', 'je-vends'], pied: 'stock' },
    { id: 'annonces', titre: 'reglages.groupe.annonces-reglages', items: ['publier-reglages', 'modeles'] },
  ] },
  { id: 'argent', ic: 'euro', groupes: [
    { id: 'compta', items: ['pays', 'regime', 'objectif-mois', 'prixachat', 'masques'] },
  ] },
  { id: 'notifications', ic: 'bell2', groupes: [
    { id: 'notifications', items: ['choix-notifs', 'push', 'decisions', 'alertes', 'centre-notifs', 'rappels', 'agenda', 'statut-abo'] },
  ] },
  { id: 'apparence', ic: 'palette', groupes: [
    { id: 'langue', items: ['langue', 'apparence', 'sombre', 'taille-texte', 'zoom', 'onglets-par-site'] },
    { id: 'ecrans', titre: 'parametres.g.ecrans', items: ['affichage-mode', 'onglets-barre', 'ma-journee', 'ordre-sites', 'atelier'] },
    { id: 'stream', titre: 'parametres.g.stream', items: ['fete-ventes', 'presentation', 'stream-on', 'stream'] },   // (21 déc.) la fête du robot, à côté de la présentation
    { id: 'raccourcis', titre: 'parametres.g.raccourcis', items: ['widget', 'raccourcis-siri', 'raccourcis-clavier'] },
  ] },
  // « Sécurité et données » : le panneau expert (§5, vocabulaire technique assumé) TEL QUEL, et ce qui touche aux données
  // elles-mêmes. (Le rythme et la discrétion des comptes sont passés dans « Extension et automatismes ».)
  { id: 'donnees', ic: 'donnees', expert: true, groupes: [
    { id: 'securite', items: ['securite'] },
    { id: 'sauvegarde', titre: 'parametres.g.sauvegarde', items: ['export', 'tout-telecharger', 'restaurer', 'restaurer-tout', 'revenir', 'corbeille'], pied: 'sauvegarde' },
    { id: 'fichiers', titre: 'parametres.g.fichiers', items: ['donnees', 'sheets', 'copieannonces', 'importer'] },
    { id: 'confidentialite', titre: 'reglages.groupe.donnees', items: ['tes-donnees', 'journal-vrm', 'mesure-demarrage', 'usage-aide', 'conditions'] },
  ] },
  { id: 'aide', ic: 'help', groupes: [
    { id: 'etat', titre: 'parametres.g.etat', items: ['toutvabien', 'verifier', 'connexions', 'sante', 'statut'] },
    { id: 'aide', titre: 'reglages.groupe.aide', items: ['aide-extension', 'depannage', 'telephone-ordinateur', 'ordinateur-allume', 'centre-aide', 'robot-guide', 'support', 'mes-demandes', 'boite-idees', 'signaler', 'mes-signalements'] },
    { id: 'nouveautes', titre: 'parametres.g.nouveautes', items: ['quoi-de-neuf', 'mon-avis', 'version', 'canal-testeur'] },
    { id: 'revoir', titre: 'parametres.g.revoir', items: ['configuration', 'bien-demarrer', 'premiers-pas-anim', 'demos', 'visite', 'bilan-minute', 'guides-revoir', 'premier-colis', 'aides-accueil', 'conseils', 'conseils-revoir'] },
    { id: 'proprietaire', titre: 'parametres.g.proprietaire', items: ['pilotage', 'canal-en-test', 'pilotage-usage', 'admin-technique', 'admin-stats', 'nouveaux-comptes', 'paiements', 'annonce-incident', 'signalements', 'demandes-aide', 'avis-clients', 'simulation-compte', 'voir-comme', 'galerie-pops', 'demo'] },
  ] },
];

// Le groupe d'AVANT ⇒ sa catégorie (le filet des réglages ajoutés sans être nommés ci-dessus).
export const CATEGORIE_DU_GROUPE = {
  comptes: 'plateformes', 'emails-reglages': 'emails', notifications: 'notifications', 'abonnement-lien': 'compte',
  stock: 'rangement', 'annonces-reglages': 'rangement', impression: 'ventes', compta: 'argent', affichage: 'apparence',
  sauvegarde: 'donnees', confort: 'compte', aide: 'aide',
  profil: 'compte', 'connexions-rapides': 'compte', boutique: 'compte', connexion: 'compte', sortir: 'compte', supprimer: 'compte', donnees: 'donnees',
  abonnement: 'compte',
};
export const CATEGORIE_PAR_DEFAUT = 'aide';

const ITEM_CAT = (() => { const m = {}; for (const c of CATEGORIES) for (const g of c.groupes) for (const id of g.items) m[id] = c.id; return m; })();

// La catégorie d'un réglage (son id de rangée). `groupeAvant` : le groupe d'avant, pour le filet.
export function categorieDe(id, groupeAvant) {
  const k = String(id || '');
  if (ITEM_CAT[k]) return ITEM_CAT[k];
  if (groupeAvant && CATEGORIE_DU_GROUPE[groupeAvant]) return CATEGORIE_DU_GROUPE[groupeAvant];
  return null;
}

// Ranger : `groupes` = les groupes d'avant (rangées déjà filtrées : seules celles qui EXISTENT ici,
// propriétaire, session…). Rend, par catégorie, ses groupes non vides — chaque rangée UNE fois.
// Une rangée qu'aucune catégorie ne nomme part dans celle de son groupe d'avant, sous son titre.
export function rangerParCategorie(groupes) {
  const parId = new Map(), groupeDe = new Map(), pieds = {}, titres = {};
  for (const g of groupes || []) {
    if (!g) continue;
    if (g.pied != null) pieds[g.id] = g.pied;
    titres[g.id] = g.titre || null;
    for (const it of g.items || []) { if (!it || parId.has(it.id)) continue; parId.set(it.id, it); groupeDe.set(it.id, g.id); }
  }
  const pris = new Set();
  const sortie = CATEGORIES.map((c) => ({ id: c.id, ic: c.ic, expert: !!c.expert, groupes: c.groupes.map((g) => {
    const items = g.items.map((id) => parId.get(id)).filter(Boolean);
    for (const it of items) pris.add(it.id);
    return { id: `${c.id}-${g.id}`, titreCle: g.titre || null, items, pied: g.pied != null ? pieds[g.pied] : undefined };
  }) }));
  // Le filet : ce qui n'est nommé nulle part, rangé sous le titre de son groupe d'avant.
  for (const [id, it] of parId) {
    if (pris.has(id)) continue;
    const ga = groupeDe.get(id);
    const cat = sortie.find((c) => c.id === (CATEGORIE_DU_GROUPE[ga] || CATEGORIE_PAR_DEFAUT));
    let g = cat.groupes.find((x) => x.id === `${cat.id}-autre-${ga}`);
    if (!g) { g = { id: `${cat.id}-autre-${ga}`, titre: titres[ga] || null, items: [] }; cat.groupes.push(g); }
    g.items.push(it); pris.add(id);
  }
  for (const c of sortie) { c.groupes = c.groupes.filter((g) => g.items.length); c.ids = c.groupes.flatMap((g) => g.items.map((it) => it.id)); }
  return sortie.filter((c) => c.groupes.length);
}

// ── LES LIENS PROFONDS ──────────────────────────────────────────────────────
// Chaque lien qui ouvrait un réglage avant le 15 nov. (`?tab=settings&reglage=X`, `&section=Y`,
// `DEMANDE_REGLAGE_SOUS.id = Z`, les conseils `reglages:Z`) ⇒ la rangée qu'il ouvre. La catégorie
// se déduit de la rangée (`categorieDe`). Relevée dans le code le 15 nov. (`grep -rn "reglage="`).
export const SECTIONS_ANCIENNES = { notifications: 'push', supprimer: 'fermer', demandesaide: 'demandes-aide', rappels: 'rappels', appareils: 'appareils', importer: 'importer', toutvabien: 'toutvabien', sante: 'sante', santecomptes: 'santecomptes', discretion: 'discretion' };
export const LIENS_PROFONDS = [
  // `?tab=settings&reglage=…` (src/aideFiches.js `REGLAGES_AIDE`, et les liens écrits dans l'app)
  'push', 'agenda', 'vacances', 'etiquetage', 'numeros', 'modeles', 'imprimante', 'regime', 'apparence', 'stream', 'zoom', 'corbeille',
  'verifier', 'toutvabien', 'connexions', 'depannage', 'appareils', 'double', 'equipe', 'abonnement', 'widget',
  'mes-plateformes', 'mes-signalements', 'nouveaux-comptes', 'presentation', 'onglets-par-site', 'telephone-ordinateur', 'ordinateur-allume',
  // (15 déc., publier-prepare-robot) Réglages → Mise en ligne (brouillon d'abord, sites par défaut, description type).
  'publier-reglages',
  // (23 déc., parametres-coherence) « Comment protéger tes prix ? » (lot sans-achat-10).
  'proteger-prix', 'offres-auto-sites',
  // (23 déc., ext-conseils) « Aide de l'extension » et « Venir de Vintex ou Bleam ».
  'aide-extension', 'venir-de',
  // `DEMANDE_REGLAGE_SOUS` posé ailleurs (cloche, conseils, ligne de fraîcheur, santé, MFA, sections)
  'sante', 'santecomptes', 'discretion', 'membresexclus', 'rappels', 'importer', 'demandes-aide', 'fermer', 'signalements', 'ebay', 'securite-comptes', 'historique', 'copieannonces', 'journal-vrm', 'tes-donnees', 'quoi-de-neuf',
  // (13 déc., fix-liens-13dec) les « Voir » du contrôle de nuit (src/controleNuit.js) : Sécurité des données, Pilotage.
  'securite', 'pilotage',
  // (22 déc., canal test) Administration → « En test » (propriétaire) et « Canal test » (testeurs) : docs/passation/2026-12-22-canal-test.md.
  'canal-en-test', 'canal-testeur',
];
// Deux noms pour la même rangée : l'ancienne ligne « Mon abonnement » (un renvoi vers l'onglet) et la section.
export const ALIAS_LIENS = { 'abonnement-ouvrir': 'abonnement', notifications: 'push' };
export const rangeeDuLien = (id) => { const k = String(id || ''); return ALIAS_LIENS[k] || SECTIONS_ANCIENNES[k] || k; };
// (13 déc., fix-liens-13dec) `?tab=settings&section=X` ⇒ la rangée à ouvrir, ou `null` (section inconnue). UNE règle pour
// toutes les sections : avant, chaque section avait sa ligne dans la coque, et `securite` / `pilotage` (le contrôle de nuit)
// n'en avaient pas — « Voir » ouvrait Paramètres à la racine (scripts/audit-liens-ecrans.cjs).
export const rangeeDeSection = (section) => { const k = String(section || ''); if (!k) return null; if (SECTIONS_ANCIENNES[k]) return SECTIONS_ANCIENNES[k]; if (ALIAS_LIENS[k]) return ALIAS_LIENS[k]; return LIENS_PROFONDS.includes(k) ? k : null; };

// (1er janv. 2027, v20-reglages) `?tab=settings&reglage=X` ouvre TOUTE rangée nommée ci-dessus. Avant, une liste à part (LIENS_PROFONDS)
// décidait : 27 rangées sur 42 essayées (pays, langue, notifications…) laissaient le lien à la racine de Paramètres, sans rien dire.
export const lienReglageConnu = (id) => { const k = rangeeDuLien(id); return !!ITEM_CAT[k] || LIENS_PROFONDS.includes(k); };

// ── L'ÉTAT DIT À DROITE D'UNE CATÉGORIE ─────────────────────────────────────
// La valeur d'UNE rangée de la catégorie, lue telle qu'elle est déjà dite sur sa ligne (§11 : une
// source). `null` ⇒ rien d'écrit (jamais « — » ni « n/d »).
// (6 déc., Paramètres 3/4) Le premier écran : trois rubriques, dans l'ordre — ce qui sert chaque jour, l'affichage,
// ce qu'on ouvre rarement (« Mon compte » est la carte du haut, hors rubrique). Banc parametres-haut.
export const SECTIONS_PARAMETRES = [
  ['quotidien', ['plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications']],
  ['affichage', ['apparence']],
  ['rarement', ['securite-donnees', 'aide']],
];
export const VALEUR_DE_CATEGORIE = { ventes: 'imprimante', extension: 'automatismes-ecran', argent: 'regime', apparence: 'langue' };   // (29 déc., revue-parametres #12)
// La disposition v4 (9 déc.) est dans src/parametres/categoriesV4.js : ce fichier part au démarrage (App lit LIENS_PROFONDS),
// elle ne sert qu'à Réglages, chargé à la demande (10 déc., budget de vitesse).
