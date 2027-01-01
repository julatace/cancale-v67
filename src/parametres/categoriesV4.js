// ── src/parametres/categoriesV4.js — la disposition v4 des Réglages (9 déc.), venue de src/parametres/categories.js ──
// (10 déc., budget de vitesse) categories.js est importé par App au démarrage (LIENS_PROFONDS) : ces rangements ne servent
// qu'à Réglages (chargé à la demande) et partent maintenant avec lui. Contenu déplacé tel quel.
// ═══════════════════════════════════════════════════════════════════════════
// LA DISPOSITION v4 (9 déc., maquettes 25 à 45 VALIDÉES par Julien : « fais exactement ça »)
// ═══════════════════════════════════════════════════════════════════════════
// Les MÊMES rangées (leurs `id`, leurs `data-*`, leurs panneaux) que `CATEGORIES`, rangées comme les maquettes :
// chaque page = des groupes (un titre court ou aucun) ; « @id » = une SOUS-PAGE (une rangée qui ouvre une liste groupée
// de rangées, comme « Connexion et sécurité » dans « Mon compte »). Une rangée de la catégorie qu'aucune page v4 ne nomme
// n'est JAMAIS perdue : elle part dans un dernier groupe de sa catégorie (`dispositionV4`). Rendu : src/ecrans/Reglages.jsx.
// La catégorie `securite-donnees` est la fusion « Sécurité des données » + données (Reglages.jsx, `catsV2`).
export const ORDRE_V4 = ['plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide'];
// (26 déc., refonte) LA PAGE D'ACCUEIL (ordinateur) : sous chaque catégorie, ses réglages les plus utilisés — les mêmes rangées que sur sa page.
// Une rangée qui n'existe pas ici (offre, appareil) est sautée, la suivante prend sa place (`ACCUEIL_LIGNES` au plus).
export const ACCUEIL_LIGNES = 3;
export const APERCU_V4 = {
  plateformes: ['messites', 'liens', 'mes-plateformes', 'historique'],
  emails: ['adresses', 'adresse-vrm', 'ventes-email', 'sms-colis'],
  extension: ['automatismes-ecran', 'proteger-prix', 'adistance', 'connexionsext'],
  ventes: ['imprimante', 'format-colis', 'carte-merci'],
  rangement: ['numeros', 'etiquetage', 'modeles', 'publier-reglages'],
  argent: ['regime', 'factures-v4', 'vinted-pro-v4', 'objectif-mois'],
  notifications: ['choix-notifs', 'push', 'alertes', 'decisions'],
  apparence: ['taille-texte', 'zoom', 'affichage-mode', 'langue'],
  'securite-donnees': ['export', 'corbeille', 'securite'],
  aide: ['toutvabien', 'aide-extension', 'quoi-de-neuf', 'version'],
};
// La valeur dite à droite d'une catégorie sur le premier écran v4 (maquette 25) : celle d'UNE rangée, telle qu'elle est dite sur sa ligne.
export const VALEUR_V4 = { extension: 'automatismes-ecran', apparence: 'apparence' };   // (29 déc., revue-parametres #12) une rangée qui existe dans le général
// (14 déc., simplifier-reglages — Julien : « vraiment tout le nécessaire ») Plus de rangée SEULE dans sa carte en bas de page
// (« Comptes eBay », « Recevoir tes ventes par e-mail », « Réglages de vente », « Partager le stock avec un aidant », « Onglets de la
// barre », « Me dire ce que VRM décide », « Mesure du démarrage ») : chacune est nommée dans le groupe de ce qu'elle fait.
export const PAGES_V4 = {
  compte: [
    { items: ['@mon-profil'] },
    // (12 déc., parametres-propres) L'aide d'un assistant était en trois endroits (Équipe · Lien pour ton aide · Partager le stock
    // avec un aidant, ce dernier dans Ventes) : UNE entrée, « Équipe et aidants », qui ouvre les trois.
    // (28 déc., lot v18-mcp) « Brancher Claude » nommé dans « Mon compte » (rangé dans le groupe Connexion de CATEGORIES).
    { items: ['abonnement', '@connexion-securite', '@equipe-aide', 'claude', 'communaute-visible', 'parrainage-v4'] },
    { items: ['deconnexion'] },
    { items: ['fermer'] },
  ],
  // (30 déc., lancement) « Mes sites » en tête (avant : en bas, sans titre) ; les e-mails ont leur page (`emails`).
  plateformes: [
    { items: ['messites', 'liens', 'mes-plateformes', 'historique'] },
    { titre: 'v4.pm.g.reglagesSites', items: ['reglages-vinted', 'reglages-ebay', 'reglages-leboncoin', 'reglages-vestiaire', 'ebay', 'ebay-compte-ebay'] },
  ],
  // (30 déc., lancement — Julien : « bien ranger les e-mails ») UNE page : relier sa boîte d'abord, puis ce qui en dépend.
  emails: [
    { items: ['adresses', 'adresse-vrm'] },
    { titre: 'v4.pm.g.emailsSites', items: ['ventes-email', 'sms-colis', 'import'] },
  ],
  // (21 déc., parametres-clairs) « Automatismes » d'abord (l'écran des automatismes en tête), puis l'extension qui les fait, puis la prudence.
  extension: [
    { items: ['automatismes-ecran', 'automatisations-ext', 'ebay-automatismes', 'ebay-vente', 'ebay-recherches'] },
    { titre: 'v4.pm.cat.prix', items: ['proteger-prix', 'offres-auto-sites'] },   // (30 déc.) l'ancienne catégorie « Prix et offres »
    { titre: 'pmc.g.extension', items: ['connexionsext', 'adistance', 'capte', 'venir-de'] },   // (23 déc.) venir de Vintex ou Bleam
    { items: ['@prudence'] },
  ],
  // (21 déc., parametres-clairs) « Ventes et colis » coupé en deux pages : « Colis et bordereaux » et « Stock et numéros ».
  ventes: [
    { items: ['imprimante', 'format-colis', 'carte-merci', 'ebay-etiquettes'] },
  ],
  rangement: [
    { titre: 'v4.pm.g.stock', items: ['numeros', 'etiquetage', 'je-vends', 'organisation-v4'] },
    { titre: 'v4.pm.g.annonces', items: ['publier-reglages', 'modeles'] },
  ],
  // (30 déc., lancement) « Argent et factures » : le statut (pays, régime), les factures et le parcours Vinted Pro, puis le reste.
  argent: [
    { items: ['pays', 'regime', 'factures-v4', 'vinted-pro-v4'] },
    { items: ['objectif-mois', 'prixachat', 'masques'] },
  ],
  // (30 déc.) « Tes notifications » (chaque notification, son aperçu) EN TÊTE : avant, en bas, après les interrupteurs qu'il explique.
  notifications: [{ items: ['choix-notifs', 'push', 'alertes', 'decisions', 'centre-notifs', 'rappels', 'agenda', 'statut-abo'] }],
  apparence: [
    { items: ['langue', 'taille-texte', 'zoom'] },
    { titre: 'v4.pm.g.ecrans', items: ['onglets-par-site', 'affichage-mode', 'onglets-barre', 'ma-journee', 'ordre-sites', 'atelier'] },
    { items: ['@quand-filmes', '@raccourcis'] },
  ],
  'securite-donnees': [
    { items: ['securite'] },
    { titre: 'v4.pm.g.sauvegarde', items: ['export', 'tout-telecharger', 'restaurer', 'restaurer-tout', 'revenir', 'corbeille'] },
    { titre: 'v4.pm.g.fichiers', items: ['donnees', 'sheets', 'copieannonces', 'importer', 'tes-donnees', 'journal-vrm', 'mesure-demarrage', 'usage-aide', 'conditions'] },
  ],
  aide: [
    { items: ['toutvabien'] },
    { items: ['aide-extension', '@obtenir-aide'] },   // (23 déc., ext-conseils) l'aide de l'extension, hors ligne
    { items: ['quoi-de-neuf', 'mon-avis', 'version', 'canal-testeur'] },
    { items: ['@aide-revoir', '@aide-admin'] },
  ],
};
// Rangées du premier écran qui ne sont dans AUCUNE liste v4 : le thème est la rangée de pilules en tête d'« Apparence » (maquette 40),
// et « Mode sombre » y est la pilule « Sombre » (elle porte `data-reglage-sombre`) : pas de rangée en double.
// (12 déc., parametres-propres) « Revoir la visite » et « Revoir les conseils » : doublons (voir 'aide-revoir') ; « Mesure du démarrage »
// vit DANS « Tes données » (Reglages.jsx) ; « Onglets de la barre » n'est montré qu'au téléphone (l'ordinateur n'a pas de barre du bas).
export const HORS_LISTE_V4 = new Set(['apparence', 'sombre', 'visite', 'conseils-revoir', 'mesure-demarrage']);
// Les sous-pages (« @id ») : leur catégorie, leur icône (ICON_PATHS), leur nom (tr), le titre de leur page et leurs groupes.
export const SOUS_PAGES_V4 = {
  'mon-profil': { cat: 'compte', ic: 'compte', titre: 'v4.pm.l.mon-profil', titrePage: 'v4.pm.t.profil', groupes: [{ items: ['prenom'] }] },
  'connexion-securite': { cat: 'compte', ic: 'lock', titre: 'v4.pm.l.connexion-securite', titrePage: 'v4.pm.t.connexion', groupes: [
    { items: ['email', 'motdepasse', 'google'] }, { items: ['double', 'appareils', 'code-local', 'connexion-qr'] }] },
  prudence: { cat: 'extension', ic: 'shield', titre: 'v4.pm.l.prudence', groupes: [{ items: ['securite-comptes', 'discretion', 'membresexclus', 'vacances', 'santecomptes'] }] },
  'quand-filmes': { cat: 'apparence', ic: 'stream', titre: 'v4.pm.l.quand-filmes', groupes: [{ items: ['fete-ventes', 'presentation', 'stream-on', 'stream'] }] },
  raccourcis: { cat: 'apparence', ic: 'spark', titre: 'v4.pm.l.raccourcis', groupes: [{ items: ['widget', 'raccourcis-siri', 'raccourcis-clavier'] }] },
  // (12 déc., parametres-propres) « Revoir la visite » doublait « Revoir les visites » (dans « Aides des débuts ») et « Revoir les
  // conseils » l'interrupteur « Conseils » (le rallumer les fait revenir) : rangées retirées de la liste (HORS_LISTE_V4).
  'aide-revoir': { cat: 'aide', ic: 'revoir', titre: 'v4.pm.l.aide-revoir', groupes: [{ items: ['configuration', 'bien-demarrer', 'premiers-pas-anim', 'guides-revoir', 'bilan-minute', 'premier-colis', 'aides-accueil', 'conseils', 'robot-guide', 'demos'] }] },
  'equipe-aide': { cat: 'compte', ic: 'users', titre: 'pp.l.equipe-aide', groupes: [{ items: ['equipe', 'lien-aide', 'aidant'] }] },
  'obtenir-aide': { cat: 'aide', ic: 'chat', titre: 'pp.l.obtenir-aide', groupes: [{ items: ['depannage', 'telephone-ordinateur', 'ordinateur-allume', 'centre-aide', 'support', 'mes-demandes', 'signaler', 'mes-signalements', 'boite-idees'] }] },
  'aide-admin': { cat: 'aide', ic: 'key', titre: 'v4.pm.l.aide-admin', groupes: [{ items: ['pilotage', 'pilotage-usage', 'admin-technique', 'admin-stats', 'annonce-incident', 'canal-en-test', 'nouveaux-comptes', 'paiements', 'signalements', 'demandes-aide', 'avis-clients', 'simulation-compte', 'voir-comme', 'galerie-pops', 'demo'] }] },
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
  'ebay-automatismes', 'ebay-vente', 'ebay-recherches', 'imprimante', 'etiquetage', 'modeles', 'prixachat', 'push', 'agenda', 'ma-journee', 'restaurer',
  'tes-donnees', 'version', 'parrainage-v4', 'organisation-v4', 'factures-v4', 'vinted-pro-v4'];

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
