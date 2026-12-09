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
    { id: 'connexion', titre: 'reglages.groupe.connexion', items: ['email', 'motdepasse', 'google', 'double', 'appareils', 'code-local', 'connexion-qr'] },
    { id: 'equipe', titre: 'parametres.g.equipe', items: ['equipe', 'lien-aide'] },
    { id: 'sortir', items: ['deconnexion'], pied: 'sortir' },
    { id: 'supprimer', items: ['fermer'] },
  ] },
  { id: 'plateformes', ic: 'grid', groupes: [
    { id: 'comptes', items: ['liens', 'mes-plateformes', 'ebay', 'historique'] },
    { id: 'lectures', titre: 'parametres.g.lectures', items: ['adresse-vrm', 'adresses', 'sms-colis', 'import'] },
  ] },
  { id: 'extension', ic: 'spark', groupes: [
    { id: 'extension', titre: 'parametres.g.extension', items: ['connexionsext', 'adistance', 'capte'] },
    { id: 'auto', titre: 'parametres.g.auto', items: ['automatisations-ext', 'ebay-automatismes', 'ebay-vente', 'offres-auto-sites', 'ebay-recherches'] },
    { id: 'prudence', titre: 'parametres.g.prudence', items: ['securite-comptes', 'discretion', 'vacances', 'santecomptes'] },
  ] },
  { id: 'ventes', ic: 'truck', groupes: [
    { id: 'colis', titre: 'parametres.g.colis', items: ['imprimante', 'carte-merci'] },
    // « Stock et rangement » : le titre d'avant, et le lien « Organisation » dessous (CLAUDE.md §3).
    { id: 'stock', titre: 'reglages.groupe.stock', items: ['numeros', 'etiquetage', 'je-vends'], pied: 'stock' },
    { id: 'annonces', titre: 'reglages.groupe.annonces-reglages', items: ['modeles'] },
  ] },
  { id: 'argent', ic: 'euro', groupes: [
    { id: 'compta', items: ['regime', 'objectif-mois', 'prixachat', 'masques'] },
  ] },
  { id: 'notifications', ic: 'bell2', groupes: [
    { id: 'notifications', items: ['push', 'alertes', 'rappels', 'agenda'] },
  ] },
  { id: 'apparence', ic: 'palette', groupes: [
    { id: 'langue', items: ['langue', 'apparence', 'sombre', 'taille-texte', 'zoom'] },
    { id: 'ecrans', titre: 'parametres.g.ecrans', items: ['affichage-mode', 'ma-journee', 'atelier'] },
    { id: 'stream', titre: 'parametres.g.stream', items: ['presentation', 'stream-on', 'stream'] },
    { id: 'raccourcis', titre: 'parametres.g.raccourcis', items: ['widget', 'raccourcis-siri', 'raccourcis-clavier'] },
  ] },
  // « Sécurité et données » : le panneau expert (§5, vocabulaire technique assumé) TEL QUEL, et ce qui touche aux données
  // elles-mêmes. (Le rythme et la discrétion des comptes sont passés dans « Extension et automatismes ».)
  { id: 'donnees', ic: 'donnees', expert: true, groupes: [
    { id: 'securite', items: ['securite'] },
    { id: 'sauvegarde', titre: 'parametres.g.sauvegarde', items: ['export', 'restaurer', 'revenir', 'corbeille'], pied: 'sauvegarde' },
    { id: 'fichiers', titre: 'parametres.g.fichiers', items: ['donnees', 'copieannonces', 'importer'] },
    { id: 'confidentialite', titre: 'reglages.groupe.donnees', items: ['tes-donnees', 'journal-vrm', 'conditions'] },
  ] },
  { id: 'aide', ic: 'help', groupes: [
    { id: 'etat', titre: 'parametres.g.etat', items: ['toutvabien', 'verifier', 'connexions', 'sante', 'statut'] },
    { id: 'aide', titre: 'reglages.groupe.aide', items: ['depannage', 'centre-aide', 'support', 'signaler', 'mes-signalements'] },
    { id: 'nouveautes', titre: 'parametres.g.nouveautes', items: ['quoi-de-neuf', 'mon-avis', 'version'] },
    { id: 'revoir', titre: 'parametres.g.revoir', items: ['configuration', 'bien-demarrer', 'visite', 'bilan-minute', 'premier-colis', 'aides-accueil', 'conseils', 'conseils-revoir'] },
    { id: 'proprietaire', titre: 'parametres.g.proprietaire', items: ['pilotage', 'nouveaux-comptes', 'paiements', 'signalements', 'demandes-aide', 'avis-clients', 'simulation-compte', 'galerie-pops', 'demo'] },
  ] },
];

// Le groupe d'AVANT ⇒ sa catégorie (le filet des réglages ajoutés sans être nommés ci-dessus).
export const CATEGORIE_DU_GROUPE = {
  comptes: 'plateformes', 'emails-reglages': 'plateformes', notifications: 'notifications', 'abonnement-lien': 'compte',
  stock: 'ventes', 'annonces-reglages': 'ventes', impression: 'ventes', compta: 'argent', affichage: 'apparence',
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
  'mes-plateformes', 'mes-signalements', 'nouveaux-comptes', 'presentation',
  // `DEMANDE_REGLAGE_SOUS` posé ailleurs (cloche, conseils, ligne de fraîcheur, santé, MFA, sections)
  'sante', 'santecomptes', 'discretion', 'rappels', 'importer', 'demandes-aide', 'fermer', 'signalements', 'ebay', 'securite-comptes', 'historique', 'copieannonces', 'journal-vrm', 'tes-donnees', 'quoi-de-neuf',
];
// Deux noms pour la même rangée : l'ancienne ligne « Mon abonnement » (un renvoi vers l'onglet) et la section.
export const ALIAS_LIENS = { 'abonnement-ouvrir': 'abonnement', notifications: 'push' };
export const rangeeDuLien = (id) => { const k = String(id || ''); return ALIAS_LIENS[k] || SECTIONS_ANCIENNES[k] || k; };

// ── L'ÉTAT DIT À DROITE D'UNE CATÉGORIE ─────────────────────────────────────
// La valeur d'UNE rangée de la catégorie, lue telle qu'elle est déjà dite sur sa ligne (§11 : une
// source). `null` ⇒ rien d'écrit (jamais « — » ni « n/d »).
// (6 déc., Paramètres 3/4) Le premier écran : trois rubriques, dans l'ordre — ce qui sert chaque jour, l'affichage,
// ce qu'on ouvre rarement (« Mon compte » est la carte du haut, hors rubrique). Banc parametres-haut.
export const SECTIONS_PARAMETRES = [
  ['quotidien', ['plateformes', 'extension', 'ventes', 'argent', 'notifications']],
  ['affichage', ['apparence']],
  ['rarement', ['securite-donnees', 'aide']],
];
export const VALEUR_DE_CATEGORIE = { ventes: 'imprimante', extension: 'automatisations-ext', argent: 'regime', apparence: 'langue' };

// ═══════════════════════════════════════════════════════════════════════════
// LA DISPOSITION v4 (9 déc., maquettes 25 à 45 VALIDÉES par Julien : « fais exactement ça »)
// ═══════════════════════════════════════════════════════════════════════════
// Les MÊMES rangées (leurs `id`, leurs `data-*`, leurs panneaux) que `CATEGORIES`, rangées comme les maquettes :
// chaque page = des groupes (un titre court ou aucun) ; « @id » = une SOUS-PAGE (une rangée qui ouvre une liste groupée
// de rangées, comme « Connexion et sécurité » dans « Mon compte »). Une rangée de la catégorie qu'aucune page v4 ne nomme
// n'est JAMAIS perdue : elle part dans un dernier groupe de sa catégorie (`dispositionV4`). Rendu : src/ecrans/Reglages.jsx.
// La catégorie `securite-donnees` est la fusion « Sécurité des données » + données (Reglages.jsx, `catsV2`).
export const ORDRE_V4 = ['plateformes', 'extension', 'ventes', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide'];
// La valeur dite à droite d'une catégorie sur le premier écran v4 (maquette 25) : celle d'UNE rangée, telle qu'elle est dite sur sa ligne.
export const VALEUR_V4 = { extension: 'automatisations-ext', apparence: 'apparence' };
export const PAGES_V4 = {
  compte: [
    { items: ['@mon-profil'] },
    { items: ['abonnement', '@connexion-securite', 'equipe', 'lien-aide', 'parrainage-v4'] },
    { items: ['deconnexion'] },
    { items: ['fermer'] },
  ],
  plateformes: [
    { items: ['liens', 'mes-plateformes', 'historique'] },
    { titre: 'v4.pm.g.lit', items: ['adresse-vrm', 'adresses', 'sms-colis', 'import'] },
    { items: ['ebay'] },
  ],
  extension: [
    { items: ['connexionsext', 'adistance', 'capte'] },
    { titre: 'v4.pm.g.auto', items: ['automatisations-ext', 'ebay-automatismes', 'offres-auto-sites', 'ebay-recherches'] },
    { items: ['@prudence'] },
  ],
  ventes: [
    { titre: 'v4.pm.g.colis', items: ['imprimante', 'carte-merci'] },
    { titre: 'v4.pm.g.stock', items: ['numeros', 'etiquetage', 'je-vends', 'organisation-v4'] },
    { titre: 'v4.pm.g.annonces', items: ['modeles'] },
  ],
  argent: [{ items: ['regime', 'objectif-mois', 'prixachat', 'masques'] }],
  notifications: [{ items: ['push', 'alertes', 'rappels', 'agenda'] }],
  apparence: [
    { items: ['langue', 'taille-texte', 'zoom'] },
    { titre: 'v4.pm.g.ecrans', items: ['affichage-mode', 'ma-journee', 'atelier'] },
    { items: ['@quand-filmes', '@raccourcis'] },
  ],
  'securite-donnees': [
    { items: ['securite'] },
    { titre: 'v4.pm.g.sauvegarde', items: ['export', 'restaurer', 'revenir', 'corbeille'] },
    { titre: 'v4.pm.g.fichiers', items: ['donnees', 'copieannonces', 'importer', 'tes-donnees', 'journal-vrm', 'conditions'] },
  ],
  aide: [
    { items: ['toutvabien'] },
    { items: ['depannage', 'centre-aide', 'support', 'signaler', 'mes-signalements'] },
    { items: ['quoi-de-neuf', 'mon-avis', 'version'] },
    { items: ['@aide-revoir', '@aide-admin'] },
  ],
};
// Rangées du premier écran qui ne sont dans AUCUNE liste v4 : le thème est la rangée de pilules en tête d'« Apparence » (maquette 40),
// et « Mode sombre » y est la pilule « Sombre » (elle porte `data-reglage-sombre`) : pas de rangée en double.
export const HORS_LISTE_V4 = new Set(['apparence', 'sombre']);
// Les sous-pages (« @id ») : leur catégorie, leur icône (ICON_PATHS), leur nom (tr), le titre de leur page et leurs groupes.
export const SOUS_PAGES_V4 = {
  'mon-profil': { cat: 'compte', ic: 'compte', titre: 'v4.pm.l.mon-profil', titrePage: 'v4.pm.t.profil', groupes: [{ items: ['prenom'] }] },
  'connexion-securite': { cat: 'compte', ic: 'lock', titre: 'v4.pm.l.connexion-securite', titrePage: 'v4.pm.t.connexion', groupes: [
    { items: ['email', 'motdepasse', 'google'] }, { items: ['double', 'appareils', 'code-local', 'connexion-qr'] }] },
  prudence: { cat: 'extension', ic: 'shield', titre: 'v4.pm.l.prudence', groupes: [{ items: ['securite-comptes', 'discretion', 'vacances', 'santecomptes'] }] },
  'quand-filmes': { cat: 'apparence', ic: 'stream', titre: 'v4.pm.l.quand-filmes', groupes: [{ items: ['presentation', 'stream-on', 'stream'] }] },
  raccourcis: { cat: 'apparence', ic: 'spark', titre: 'v4.pm.l.raccourcis', groupes: [{ items: ['widget', 'raccourcis-siri', 'raccourcis-clavier'] }] },
  'aide-revoir': { cat: 'aide', ic: 'revoir', titre: 'v4.pm.l.aide-revoir', groupes: [{ items: ['configuration', 'bien-demarrer', 'visite', 'bilan-minute', 'premier-colis', 'aides-accueil', 'conseils', 'conseils-revoir'] }] },
  'aide-admin': { cat: 'aide', ic: 'key', titre: 'v4.pm.l.aide-admin', groupes: [{ items: ['pilotage', 'nouveaux-comptes', 'paiements', 'signalements', 'demandes-aide', 'avis-clients', 'simulation-compte', 'galerie-pops', 'demo'] }] },
};
// Sous un panneau, ses rangées sœurs (maquette 45 : « Tout va bien ? » puis les quatre vérifications).
// « État des actions » (l'ancienne tuile du Menu, son panneau monté dans la coque) les suit.
export const APRES_PANNEAU_V4 = { toutvabien: ['verifier', 'connexions', 'sante', 'statut', 'etat-actions-v4'] };
// La page qui contient une rangée (sous-page ou panneau) : le retour y ramène, pas à la catégorie.
export const PARENT_V4 = (() => {
  const m = {};
  for (const [p, d] of Object.entries(SOUS_PAGES_V4)) for (const g of d.groupes) for (const id of g.items) m[id] = p;
  for (const [p, ids] of Object.entries(APRES_PANNEAU_V4)) for (const id of ids) m[id] = p;
  return m;
})();
// Les noms courts des maquettes (`v4.pm.l.<id>`) ; une rangée dont le nom d'hier est celui de la maquette garde le sien.
export const NOMS_V4 = ['abonnement', 'email', 'motdepasse', 'mes-plateformes', 'adresses', 'connexionsext', 'capte', 'automatisations-ext',
  'ebay-automatismes', 'ebay-recherches', 'imprimante', 'etiquetage', 'modeles', 'prixachat', 'push', 'agenda', 'ma-journee', 'restaurer',
  'tes-donnees', 'version', 'parrainage-v4', 'organisation-v4'];

// Une catégorie au rangement v4 : ses groupes de rangées (les objets de `items`), les sous-pages remplacées par leur
// rangée (`{ id, v4page: true }`), puis le filet (ce que la catégorie contient et qu'aucune page v4 ne nomme).
// `items` : Map id ⇒ rangée (celles qui EXISTENT ici). `ids` : les rangées de la catégorie (`c.ids`).
export function dispositionV4(catId, ids, items) {
  const page = PAGES_V4[catId];
  if (!page) return null;
  const dits = new Set(HORS_LISTE_V4);
  const nommer = (id) => { dits.add(id); const sp = id.startsWith('@') ? SOUS_PAGES_V4[id.slice(1)] : null; if (sp) for (const g of sp.groupes) for (const x of g.items) dits.add(x); if (APRES_PANNEAU_V4[id]) for (const x of APRES_PANNEAU_V4[id]) dits.add(x); };
  for (const g of page) for (const id of g.items) nommer(id);
  const groupes = page.map((g, i) => ({ id: `v4-${catId}-${i}`, titreCle: g.titre || null, items: g.items.map((id) => {
    if (id.startsWith('@')) { const k = id.slice(1), sp = SOUS_PAGES_V4[k]; if (!sp) return null; const n = sp.groupes.reduce((s, x) => s + x.items.filter((y) => items.has(y)).length, 0); return n ? { id: k, v4page: true } : null; }
    return items.get(id) || null;
  }).filter(Boolean) })).filter((g) => g.items.length);
  const reste = (ids || []).filter((id) => !dits.has(id) && items.has(id)).map((id) => items.get(id));
  if (reste.length) groupes.push({ id: `v4-${catId}-reste`, titreCle: null, items: reste });
  return groupes;
}
// Les groupes d'une sous-page v4 (les rangées qui existent ici).
export function groupesSousPageV4(k, items) {
  const sp = SOUS_PAGES_V4[k]; if (!sp) return [];
  return sp.groupes.map((g, i) => ({ id: `v4-sp-${k}-${i}`, titreCle: g.titre || null, items: g.items.map((id) => items.get(id)).filter(Boolean) })).filter((g) => g.items.length);
}
