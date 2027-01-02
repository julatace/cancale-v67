// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — VRM POUR TOUS LES VENDEURS (lot DJ2, 11 nov., claude/vendeur-generaliste)
//  Julien, 11 nov. : « tout le monde ne vend pas des sneakers : la première question
//  c'est sneakers ou autre chose, fais plein de propositions » ; « ça peut très bien
//  être sur des étagères et pas dans des cartons » ; « "Simple ou complet ?" pas
//  clair » ; « arrête de faire allusion à des chaussures, il y a des personnes qui
//  vendent des lunettes ».
//  Exécute les VRAIES règles :
//   Q  « Tu vends quoi ? » : 1re étape, ≥ 15 propositions dont Lunettes ; un compte
//      installé (Julien compris) la voit UNE fois, seule, rien de pré-coché ; « Plus
//      tard » ⇒ `vu` rangé dans `vrm_je_vends` (rien d'autre) ; jamais pour un compte
//      qui a déjà choisi, ni en exemple, ni « pas su » ;
//   E  les exemples (src/vocabulaireVendeur.js) : Sneakers seules ⇒ les textes d'avant
//      MOT POUR MOT (Julien inchangé) ; Lunettes ⇒ un exemple de lunettes ; aucune autre
//      catégorie, ni le neutre, ne parle de chaussure ; plusieurs catégories ⇒ neutre ;
//   A  « Quel VRM te ressemble ? » : 2 cartes, 3 puces, pour qui, un aperçu, le chemin
//      « Paramètres » ; les puces de Simple disent ce que la règle cache vraiment ;
//   S  relevé STATIQUE de src/ : un texte affiché qui parle de chaussure (chaussure,
//      basket, sneaker, pointure, semelle, lacet) est soit GARDÉ par « sneakers »
//      (même ligne), soit dans la liste ci-dessous avec sa raison ; et aucun texte ne
//      dit que le N° s'écrit « sur le/son/leur carton » (le rangement peut être une
//      étagère, un bac…) ;
//   B  le branchement : la note, la recherche, la phrase d'Annonces/Stock, le Stock,
//      la question une fois, la carte d'emballage passent par la règle.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
// (24 nov., main-vert) App.jsx a été découpé (src/ecrans/*.jsx) : « l'app » se lit RECOLLÉE (_source-app.cjs).
const { sourceApp } = require('./_source-app.cjs');

// Les textes de chaussure PERMIS hors garde « sneakers » (fichier, motif, raison).
const PERMIS = [
  // (2 janv. 2027) Une liste de mots VIDES (« taille », « pointure », « prix »…) que la recherche de catégorie ignore : jamais affichée.
  ['src/publier/categorieSeule.js', /^const VIDES = new Set\('/, 'mots ignorés par la recherche de catégorie, jamais à l’écran', true],
  // (24 déc., publier-masse) « Mes modèles d'annonce » : une famille par sorte d'article (chaussures, vêtements, sacs, accessoires) —
  // « Chaussures » est UNE famille parmi d'autres, et son exemple inventé est une chaussure.
  ['src/i18n/langues/fr/masse.js', /^"pmasse\.mod\.f\.chaussures":/, 'la famille « Chaussures » parmi vêtements, sacs, accessoires (Mes modèles d’annonce)', true],
  ['src/masse/modelesAnnonce.js', /^chaussures: \{ marque: 'Nike'/, 'l’exemple inventé de la famille « Chaussures » (une famille parmi d’autres)', true],
  // (23 déc., ebay-innov) La garantie d'authenticité d'eBay : SES catégories, dites telles qu'eBay les nomme (un fait du site).
  ['src/i18n/langues/fr/ebayEurope.js', /^"ebayAG\.pourquoi":/, 'catégories couvertes par la garantie d’authenticité d’eBay (un fait du site)', true],
  // (23 déc.) les NOMS d'attributs d'eBay lus tels quels (jamais affichés) : la taille d'un article quand eBay l'appelle ainsi.
  ['src/ebay/versVinted.js', /^'(?:taille de chaussures|us shoe size|eu shoe size)'$/, 'nom d’un attribut d’eBay, lu pour retrouver la taille (aucun texte affiché)'],
  ['src/publier/deuxSites.js', /^'pointure eu'$/, 'nom d’un attribut d’eBay, lu pour retrouver la taille (aucun texte affiché)'],
  ['src/reponsesArticle.js', /^'semelle interieure'$/, 'RART_MOTS : un mot RECONNU dans la question d’un acheteur (normalisé, sans accent) pour le sujet « mesures » — jamais affiché (23 déc., ext-accueil 5.783)'],
  ['src/simulationCompte.js', /^'Sneakers · Solo · /, 'nom d’un scénario de la simulation de création de compte (propriétaire seul) : le profil « Sneakers » nommé'],
  ['src/App.jsx', /^'\^\(\?:chaussures|^'\(taille\|pointure/, 'expression de lecture d’un titre (aucun texte affiché)'],
  ['src/App.jsx', /^'Chaussures( enfants)?'$/, 'catégorie Leboncoin (le nom du site), choisie seulement pour un article chaussure'],
  ['src/publierPartout.js', /^'Chaussures( enfants)?'$/, 'LBC_CATEGORIES : les noms EXACTS des catégories Leboncoin (liste du site), proposés parmi les autres catégories (11 nov., publier-partout)'],
  // (22 déc. soir, train eBay) La réponse de la FAQ « quels sites ? » énumère les sortes d'articles (vêtements, chaussures, sacs, objets) : tout article, la chaussure parmi les autres.
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}-accueil.js`, /^"accueil\.faq\.sites\.r1(?:@ebayOuvert)?":/, 'FAQ : la liste des sortes d’articles, chaussure parmi les autres', true]),
  ['src/Accueil.jsx', /seulement pour les baskets \?/, 'la question de l’accueil, dont la réponse est « Non : tout article »'],
  // (11 nov., lot traduction) La même question, déplacée dans les dictionnaires (clé `accueil.faq.baskets.q`).
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}-accueil.js`, /^"accueil\.faq\.baskets\.q"/, 'la question de l’accueil (traduite), dont la réponse est « tout article »', 'ligne']),
  // (9 déc., photos-guidees) le nom de la vue « semelle » : montrée SEULEMENT dans la liste des vues Sneakers (src/photosGuidees.js
  // `VUES_PAR_CATEGORIE.sneakers`) ; les autres vendeurs ont leurs vues, jamais une semelle (audit-photos-guidees C).
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/enAttente.js`, /^"pg\.vue\.semelle"/, 'la vue « semelle » des seules photos guidées Sneakers', 'ligne']),
  // (17 déc., compte-pro-siret) Les libellés OFFICIELS de la nomenclature NAF (INSEE), montrés seulement quand le registre
  // dit que CE code est celui de l'entreprise du vendeur (src/compteProSiret.js `nafEnMots`) : le nom exact, jamais une catégorie.
  // (18 déc., train #2226) les mêmes libellés, passés par la langue (`trOu('naf.c.…', '<libellé officiel>')`) : la ligne du module
  // et la clé de chaque dictionnaire (NACE rév. 2 dans les autres langues) — toujours ces deux codes seulement.
  ['src/compteProSiret.js', /^'47\.72A': \(\) => trOu\('naf\.c\.47\.72A', 'Commerce de détail de la chaussure'\),$|^'46\.42Z': \(\) => trOu\('naf\.c\.46\.42Z', 'Commerce de gros d\\'habillement et de chaussures'\),$/, 'libellés officiels NAF 47.72A et 46.42Z, montrés seulement pour SON code lu au registre', 'ligne'],
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/trainRestes17.js`, /^"naf\.c\.(47\.72A|46\.42Z)"/, 'libellés officiels NAF 47.72A et 46.42Z (traduits), montrés seulement pour SON code lu au registre', 'ligne']),
  ['src/ebayRecherche.jsx', /^(>Pointure<|"Pointure")$/, 'critère de recherche eBay (veille) : la donnée elle-même s’appelle pointure (2 chiffres)'],
  // (23 déc., intégration IA) « Ajoute la semelle. » : le guide photo ne le dit QUE pour une catégorie chaussure
  // (src/publier/guidePhoto.js `vueAttendue`) ; les autres articles reçoivent « le dos ».
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/enAttente.js`, /^"na\.guide\.semelle"/, 'le guide photo, seulement pour une catégorie chaussure (guidePhoto.js `vueAttendue`)', 'ligne']),
  // (23 déc., consignes sorties de i18n) la liste des DÉTAILS que l'IA peut reconnaître (tous types d'articles : cols, manches,
  // coupes, et pour une chaussure lacets, semelle) : une liste de vocabulaire, jamais un exemple montré seul.
  ['src/ia/consignesVocabulaire.js', /^'(à lacets|semelle épaisse)'$/, 'DETAILS_VUS : le vocabulaire des détails de TOUS les types d’articles (une chaussure y a les siens)'],
  // (23 déc.) le mot-clé « pointure » seulement quand la catégorie est une chaussure (motif sur la même ligne), et le vocabulaire
  // permis d'un mot-clé (« taille », « pointure » ne sont jamais montrés seuls).
  ['src/publier/annonceVinted.js', /^' pointure '$|^'taille pointure'$/, 'mot-clé « pointure » d’une catégorie chaussure seulement ; vocabulaire permis des mots-clés'],
  ['src/operations/Operations.jsx', /Pointure/, 'le même critère de veille eBay (Organisation, retirée du menu)'],
  ['src/operations/metier.js', /Pointure attendue/, 'la validation du critère de veille eBay'],
  ['src/i18n/langues/fr/reponsesIA.js', /^"rac\.sujet\.pointure": "la pointure",?$/, 'le sujet « pointure » d’une question d’acheteur : posé seulement quand SA question parle de pointure (raSait, src/reponseAcheteur.js)', 'ligne'],
  ['src/verifAnnonce.js', /Remplis la pointure/, 'jugé seulement pour Sneakers (`champsFacultatifs`)'],
  ['src/vocabulaireVendeur.js', /./, 'la source des exemples : ceux de Sneakers y vivent'],
  ['src/profilVendeur.js', /./, 'la tuile « Sneakers » et la règle du mot'],
  ['src/ecrans/Reglages.jsx', /^'Sneakers'$/, 'Je vends : « Sneakers » est un des choix proposés'],
  ['src/ecrans/Ebay.jsx', /^'baskets mode'$/, 'clé de rapprochement des types d’article eBay (jamais affichée)'],
  ['src/statsCategories.js', /^'Chaussures'$/, 'nom d’une famille de catégories Vinted (Statistiques par catégorie), affichée seulement si le vendeur a des chaussures'],
  // (intégration 11nov-g2, lot vestiaire-plus) les photos que Vestiaire EXIGE pour la catégorie chaussures (src/photosVestiaire.js) :
  // montrées seulement pour un article de cette catégorie, le texte est celui de Vestiaire.
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}.js`, /^"vcPhotos\.vue\.(semelle|pointure)"/, 'photo exigée par Vestiaire pour la catégorie chaussures, montrée pour cette catégorie seulement', 'ligne']),
  ['src/aideFiches.js', /^'(la mauvaise chaussure)'$/, 'côté Sneakers de la table de mots (remplacé par « le mauvais article » hors Sneakers)'],
  // ── (26 nov., zero-rouge-audits) Nommés un par un, chacun lu. ──
  // Les CATALOGUES des sites : libellés EXACTS servis par Leboncoin, Vestiaire, eBay, Vinted (catégories, chemins, critères),
  // modules PURS de correspondance (publier-agent, 19 nov.) — une catégorie « Chaussures » y vit à côté des autres, et n'est
  // proposée que pour un article de cette catégorie. Ce ne sont ni des exemples ni des phrases de VRM.
  ['src/correspondances.js', /./, 'catalogues des sites (LBC_RUBRIQUES, LBC_VALEURS, TABLE_VINTED, requêtes eBay) : libellés exacts des sites'],
  ['src/ebay/arbreVinted.js', /./, 'l’arbre public des catégories de Vinted, mot pour mot (1er janv. 2027)'],
  ['src/publier/tables.js', /./, 'catégories VRM neutres ⇄ catégories des sites (familles chaussures/vêtements/…), données de correspondance'],
  ['src/publier/listes.js', /./, 'listes COMPLÈTES du catalogue de dépôt Vestiaire et des marques Leboncoin (relevées sur le site)'],
  ['src/ebay/europe.js', /^'Pointure EU'$/, '(9 déc., ebay-europe) nom de la caractéristique eBay.fr dans la table de correspondance des sites (`NOMS_ASPECTS`) : une clé du site, jamais affichée'],
  ['src/publier/agent.js', /^'Pointure EU'$/, 'nom du champ LU dans l’annonce eBay (`localizedAspects`) : une clé du site, jamais affichée'],
  ['src/ebay/analyse.js', /^'Pointure( EU)?'$/, 'noms des caractéristiques eBay (Taxonomy) de la famille « taille » que la fiche peut remplir ; données de correspondance, jamais affichées seules (9 déc., lot ebay-analyse)'],
  ['src/publierPartout.js', /^'Pointure'$/, 'nom du champ Leboncoin, seulement quand la catégorie LBC est une catégorie chaussure (`/chaussure/` sur la même ligne)'],
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/publierAgent.js`, /^"agent\.(type\.[\w-]+|champ\.pointure)"/, 'nom d’une catégorie VRM (famille chaussures parmi les autres) et le champ « Pointure » d’un article de cette catégorie (PublierAgent ne le liste hors Sneakers que si l’article en porte une)', 'ligne']),
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/arrivee.js`, /^"arr\.cat\.baskets"/, 'une des catégories proposées à l’arrivée d’un achat (Baskets, Vêtements, Sacs, Accessoires, Autre) : un choix, comme « Sneakers » dans Réglages', 'ligne']),
  // (24 déc., ebay-traduction) l'écran eBay traduit : « Pointure {t} » n'est montré que sous `vendActuel() === 'sneakers'` (sinon
  // « Taille {t} ») ; « Tape le modèle (et la pointure). » est la phrase de la route pour la recherche eBay par modèle (la cote
  // Sneakers, api/_lib/ebay-recherche.js), recopiée mot pour mot par scripts/ebay-textes-serveur.cjs.
  ['src/i18n/langues/fr/ebayTraduction24.js', /^"ebm\.choix\.pointure"/, 'la pointure d’un article, affichée sous la garde vendActuel() === sneakers (Ebay.jsx)', 'ligne'],
  ['src/i18n/langues/fr/ebayServeur.js', /^"ebs\.tapeModelePointure"/, 'phrase de la route eBay pour la recherche par modèle (cote Sneakers), recopiée par scripts/ebay-textes-serveur.cjs', 'ligne'],
  ['src/i18n/langues/fr/avantPublier.js', /^"fa\.champ\.pointure"/, 'nom du champ pointure que le site demande (PublierAussi, liste des champs à choisir), montré seulement quand l’annonce porte ce champ (catégorie chaussure)', 'ligne'],
  ['src/i18n/langues/fr/correspondances.js', /^"corr\.champ\.pointure(EU)?"/, 'nom du champ pointure d’une correspondance, montré seulement quand la fiche porte ce champ (catégorie chaussure)', 'ligne'],
  ['src/i18n/langues/fr/plus.js', /^"plus\.(aide\.manque\.semelle|sujet\.mesures)"/, 'clés appelées par leur nom calculé : AideReponse.jsx écarte la semelle hors Sneakers (`sn`) et dit « mesures ? » (`.neutre`)', 'ligne'],
  ['src/i18n/langues/fr/studioTuto.js', /^"tuto\.(angles\.pourquoi\.chaussures|famille\.chaussures|angle\.semelle)"/, '(18 déc., sans-cle-detourage) tuto du Studio photo : « Chaussures » est UNE famille parmi cinq (vêtements, sacs, bijoux, accessoires), déduite du titre de SON article ou choisie par lui — jamais imposée', 'ligne'],
  ['src/infosPaire.js', /^'Longueur de semelle : \{v\} cm\.'$/, 'phrase de la semelle saisie : le champ n’existe que chez Sneakers (InfosPaire.jsx, `sn`), AideReponse l’écarte sinon'],
  ['src/autreTaille/autreTaille.js', /^'\(\?:taille\|pointure/, 'expression de lecture d’un titre (aucun texte affiché)'],
  ['src/ventes/marqueTaille.js', /^'\(\?:\^\|\[\^a-z0-9\]\)\(\?:taille\|pointure/, 'expression de lecture d’un titre (aucun texte affiché)'],
  ['src/questionsFrequentes.js', /^'semelle interieure'$/, 'mot-clé RECONNU dans la question d’un acheteur (lecture), jamais affiché'],
  ['src/recherchePhrase.js', /^'le la les l de du des d un une /, 'mots vides de la recherche (lecture d’une phrase), jamais affichés'],
  ['src/rechercheReglages.js', /^'vends sneakers vetements categorie'$/, 'mots-clés qui retrouvent le réglage « Je vends » dans la recherche (jamais affichés)'],
  // ── (28 nov., main-vert) Le lot sneakers-cote (src/sneakers/) : un outil de Sneakers, monté SEULEMENT pour un vendeur de
  // Sneakers — chaque entrée est gardée par `vendCourant() === 'sneakers'` (B7 ci-dessous le vérifie, mutations à l'appui).
  // Ses textes vivent derrière ces portes ; ce qui suit n'est jamais affiché ailleurs. Nommés un par un, chacun lu.
  ...['src/App.jsx', 'src/CalculetteAchat.jsx', 'src/FichePaire.jsx', 'src/ecrans/AnnoncesEgalite.jsx', 'src/sneakers/BlocFiche.jsx', 'src/sneakers/CoteAchat.jsx', 'src/sneakers/FeuilleSneakers.jsx', ...['fr', 'en', 'es', 'it', 'de'].map((l) => `src/i18n/langues/${l}.js`)]
    .map((f) => [f, /^'\.\.?\/(?:[\w.-]+\/)*sneakers(?:\/[\w.-]+|\.css|\.js)'$/, 'chemin d’un module ou d’une feuille de style du lot Sneakers (un `import`, jamais affiché)']),
  ...['src/App.jsx', 'src/aideFiches.js', 'src/ecrans/AnnoncesEgalite.jsx', 'src/ecrans/PrixMarche.jsx'].map((f) => [f, /^'vrm:sneakers'$/, 'nom de l’évènement qui ouvre la feuille Sneakers (jamais affiché ; App.jsx ne l’ouvre que pour un vendeur de Sneakers, B7)']),
  ...['fr', 'en', 'es', 'it', 'de'].map((l) => [`src/i18n/langues/${l}/sneakers.js`, /./, 'les textes de la feuille Sneakers, de la fiche « Modèle » et de la cote à l’achat : montrés seulement derrière les portes de B7']),
  ['src/i18n/index.js', /^'\.sneakers'$/, '(11 déc., article-pas-paire) suffixe d’une CLÉ par profil (« nn.notif.sneakers » ⇒ « .autre » pour tous), jamais affiché'],
  ['src/sneakers/reference.js', /./, 'lecture d’une référence fabricant et d’une pointure dans un titre (module pur, aucun texte affiché)'],
  ['src/sneakers/stockage.js', /./, 'rangement de la fiche Sneakers d’un N° (module pur, aucun texte affiché)'],
  ['src/aideFiches.js', /^'Tape la référence et la pointure\.'$/, 'fiche d’aide `seul: \'sneakers\'` (sneakers-cote) : montrée seulement à un vendeur de Sneakers (B7)'],
  ['src/nouveautes.js', /^'Référence, pointure et cote de tes ventes'$/, 'nouveauté `pour: \'sneakers\'` (sneakers-cote) : montrée seulement à un vendeur de Sneakers (`pourSonMot`)'],
  // ── (9 déc., ebay-fiche-texte) Titres eBay, pointures par table de marque, réponses d'une paire (src/ebay/titre*.js, pointures*.js).
  ...['src/ebay/pointuresReponses.js', 'src/ebay/titre.js', 'src/ebay/titreFeuille.jsx', 'src/ecrans/Ebay.jsx'].map((f) => [f, /^'(?:\.\.?\/)(?:ebay\/)?pointures\.js'$/, 'chemin du module des tables de pointures (un `import`, jamais affiché)']),
  ['src/ebay/titreSources.js', /^'\.\.\/sneakers\/(?:stockage|reference)\.js'$/, 'chemin d’un module du lot Sneakers (un `import`, jamais affiché)'],
  ['src/ebay/pointuresReponses.js', /^'Longueur de semelle intérieure : \{cm\} cm\.'$/, 'phrase de la semelle saisie : le champ n’existe que chez Sneakers (InfosPaire.jsx, `sn`) ; ReponsesQuestion.jsx retire « Semelle » hors Sneakers'],
  ['src/i18n/langues/fr/ebayFicheTexte.js', /^"ebft\.rep\.(mesures|manque\.semelle)"/, 'clés appelées par leur nom calculé (`ebft.rep.` + id) : ReponsesQuestion.jsx retire le modèle « mesures » hors Sneakers', 'ligne'],
  ['src/nouveautes.js', /^'eBay : titres au maximum, pointures exactes'$/, 'nouveauté `pour: \'sneakers\'` (ebay-fiche-texte) : montrée seulement à un vendeur de Sneakers (`pourSonMot`)'],
];
const MOTS = /\b(chaussures?|baskets?|sneakers?|pointures?|semelles?|lacets?)\b/i;
// Les exemples de baskets (S3) et les fichiers qui ne contiennent que des LISTES de lecture
// (marques, modèles : reconnaître un titre) ou la démo publique de l'accueil (pour Julien).
// (16 nov.) Bornes en LETTRES Unicode : « añadidas » (es) n'est pas « adidas » (\b de JS ne voit pas « ñ » comme une lettre).
const MARQUES_BASKET = /(?<![\p{L}\d])(nike|adidas|air ?max|spezial|salomon|gel-lyte|p-6000|jordan|new balance|asics|samba|dunk)(?![\p{L}\d])/iu;
// (26 nov.) + src/publier/listes.js : les marques du catalogue Vestiaire et de Leboncoin, relevées sur les sites (listes de lecture).
// (28 nov., main-vert) + les textes de la feuille Sneakers (« table Nike homme » : la table de conversion des pointures, dite), derrière les portes de B7.
const MARQUES_PERMIS_FICHIERS = [...['fr', 'en', 'es', 'it', 'de'].map((l) => `src/i18n/langues/${l}/sneakers.js`), 'src/publier/listes.js', 'src/vocabulaireVendeur.js', 'src/etiquetteNumero.js', 'src/ceQuiRapporte.js', 'src/agentEbay.js', 'src/repereEbay.js', 'src/accueil-demo.js', 'src/exempleDonnees.js', 'src/dejaEnStock.js', 'src/remiseEnLigne.js'];
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const fichiersSrc = (racine) => { const out = []; const w = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) w(p); else if (/\.jsx?$/.test(f.name)) out.push(p); } }; w(path.join(racine, 'src')); return out; };


// (11 nov., traduction) Une phrase déplacée dans un dictionnaire (src/i18n/langues/…) est GARDÉE
// quand CHAQUE ligne de code qui l'appelle (`tr('clé'` / `trj('clé'`) l'est (« sneakers » sur la ligne).
// Une clé jamais appelée n'est pas gardée.
const GARDE_SNEAKERS = /(?:===|!==) ?'sneakers'|'sneakers' ?(?:===|!==)|nom === 'paire'|\b(?:sn|snEx|sneakers) \?/;
const gardesCles = (racine) => { const usages = new Map(); for (const f of fichiersSrc(racine)) { if (/[\\/]i18n[\\/]langues[\\/]/.test(f)) continue; sansCom(fs.readFileSync(f, 'utf8')).split('\n').forEach((l) => { for (const m of l.matchAll(/\btrj?\('([\w.-]+)'/g)) { const u = usages.get(m[1]) || []; u.push(GARDE_SNEAKERS.test(l)); usages.set(m[1], u); } }); } return (cle) => { const u = usages.get(cle); return !!(u && u.length && u.every(Boolean)); }; };
const cleDeLigneDico = (rel, l) => (/^src\/i18n\/langues\//.test(rel) ? ((l.match(/^\s*"([\w.-]+)":/) || [])[1] || null) : null);
async function verifier(racine, { muet = false } = {}) {
  const cleGardee = gardesCles(racine);
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 600) : ''}`); };
  const imp = (p) => import(pathToFileURL(path.join(racine, p)).href + '?v=' + Math.random());
  let PV, G, V, ET;
  try { PV = await imp('src/profilVendeur.js'); G = await imp('src/configurationDepart.js'); V = await imp('src/vocabulaireVendeur.js'); ET = await imp('src/etiquetteNumero.js'); }
  catch (e) { dit(false, 'les modules se chargent', e.message); return ko || 1; }
  const lire = (p) => fs.readFileSync(path.join(racine, p), 'utf8');

  // ── Q : la question ──
  const ids = PV.CATEGORIES_VENDS.map((c) => c.v);
  const voulues = ['sneakers', 'vetements', 'sacs', 'montres', 'lunettes', 'vintage', 'enfants', 'maison', 'livres', 'jeux', 'hightech', 'jouets', 'sport', 'beaute', 'autre'];
  dit(voulues.every((v) => ids.includes(v)), `Q1 « Tu vends quoi ? » propose ${ids.length} tuiles, Lunettes comprise`, voulues.filter((v) => !ids.includes(v)));
  dit(G.ETAPES_CONFIGURATION[0].cle === 'vends' && /Tu vends quoi/.test(G.ETAPES_CONFIGURATION[0].titre) && !V.MOTS_CHAUSSURE.test(G.ETAPES_CONFIGURATION[0].sous), 'Q2 c’est la 1re question, sans parler de chaussures', G.ETAPES_CONFIGURATION[0]);
  const ok = { pret: true, baseKO: false, exemple: false, bienvenue: false, configuration: { etat: 'fait', at: 'x' }, plateformes: { sites: ['vinted'], at: 'x' } };
  dit(G.questionVendsAOuvrir({ ...ok, proprietaire: true, jeVends: null }) === true && G.questionVendsAOuvrir({ ...ok, proprietaire: false, jeVends: { choix: 'auto' } }) === true, 'Q3 un compte installé qui n’a rien choisi (Julien compris) la voit');
  dit(G.questionVendsAOuvrir({ ...ok, proprietaire: true, jeVends: { choix: 'sneakers' } }) === false && G.questionVendsAOuvrir({ ...ok, proprietaire: false, jeVends: { choix: 'autre', categories: ['lunettes'] } }) === false, 'Q4 un compte qui a déjà choisi ne la revoit pas');
  dit(G.questionVendsAOuvrir({ ...ok, proprietaire: true, jeVends: { choix: 'auto', vu: '2026-11-11T08:00:00Z' } }) === false, 'Q5 « Plus tard » une fois ⇒ elle ne revient pas');
  dit(G.questionVendsAOuvrir({ ...ok, proprietaire: null, jeVends: null }) === false && G.questionVendsAOuvrir({ ...ok, exemple: true, proprietaire: true }) === false && G.questionVendsAOuvrir({ ...ok, baseKO: true, proprietaire: true }) === false && G.questionVendsAOuvrir({ ...ok, bienvenue: true, proprietaire: true }) === false, 'Q6 jamais sur un « pas su », en exemple, base injoignable ou pendant Bienvenue');
  dit(G.questionVendsAOuvrir({ pret: true, proprietaire: false, configuration: null, plateformes: null, jeVends: null }) === false, 'Q7 un vendeur NEUF a la configuration complète (elle commence par cette question) : pas deux fois');
  const w = G.ecritureVendsVu({ choix: 'auto', at: 'a' }, 'T');
  dit(w && w.cle === 'vrm_je_vends' && w.valeur.choix === 'auto' && w.valeur.vu === 'T' && !w.valeur.categories && G.ecritureVendsVu({ choix: 'sneakers' }, 'T') === null && G.ecritureVendsVu({ choix: 'auto', vu: 'x' }, 'T') === null, 'Q8 « Plus tard » écrit `vu` seulement (aucun choix posé à sa place) ; déjà choisi ⇒ rien', w);
  const vide = G.choixInitiaux({ jeVends: null });
  dit(vide.vends === null && PV.jeVendsEffectif({ choix: 'auto', vu: 'x' }, { proprietaire: true }).vend === 'sneakers', 'Q9 rien de pré-coché ; tant qu’il n’a pas choisi, le propriétaire garde « paire »');
  dit(PV.reglageJeVendsDe(['lunettes'], '', 'T').choix === 'autre' && PV.motsArticle('autre').nom === 'article', 'Q10 Lunettes ⇒ « article »');

  // ── E : les exemples ──
  const sn = V.exemplesVendeur({ vend: 'sneakers', categories: ['sneakers'] });
  dit(sn.note === 'ex : petite tache semelle gauche' && JSON.stringify(sn.annonce) === JSON.stringify(ET.ANNONCE_EXEMPLE) && sn.essaiNumero === 'Très bon état, pointure 42.\nN° 125', 'E1 Sneakers : les exemples d’avant, mot pour mot (Julien inchangé)', sn);
  dit(V.exemplesVendeur({ vend: 'sneakers', categories: null }) === sn, 'E2 propriétaire sans choix (défaut « sneakers ») : inchangé');
  const lu = V.exemplesVendeur({ vend: 'autre', categories: ['lunettes'] });
  dit(/verre|étui|monture/.test(lu.note) && /lunettes|Ray-Ban/i.test(lu.annonce.titre + lu.achat), 'E3 Lunettes ⇒ un exemple de lunettes', lu);
  const fautifs = [];
  for (const c of V.CATEGORIES_AVEC_EXEMPLES.filter((x) => x !== 'sneakers').concat(['autre', '?'])) {
    const e = V.exemplesVendeur({ vend: 'autre', categories: [c] });
    const t = JSON.stringify(e);
    if (V.MOTS_CHAUSSURE.test(t) || /Nike|Air Max|Adidas/.test(t)) fautifs.push(c);
  }
  dit(!fautifs.length, 'E4 aucune autre catégorie (ni le neutre) ne parle de chaussure', fautifs);
  dit(V.exemplesVendeur({ vend: 'autre', categories: ['sneakers', 'lunettes'] }) === V.EXEMPLES_NEUTRES && V.exemplesVendeur({ vend: 'autre', categories: null }) === V.EXEMPLES_NEUTRES, 'E5 plusieurs catégories, ou rien chez un autre vendeur ⇒ neutre');
  dit(V.motTaille('sneakers') === 'Pointure' && V.motTaille('autre') === 'Taille', 'E6 « Pointure » seulement pour Sneakers');

  // ── A : l'affichage ──
  const A = G.CHOIX_AFFICHAGE;
  dit(A.length === 2 && A.map((x) => x.v).join() === 'simple,complet', 'A1 deux cartes : Simple, Complet', A.map((x) => x.v));
  dit(A.every((x) => Array.isArray(x.puces) && x.puces.length === 3 && x.puces.every((p) => p.ic && p.t && p.t.split(/\s+/).length <= 12) && x.pourQui && x.apercu > 0), 'A2 pour qui, 3 puces courtes à icône, un aperçu, par carte', A);
  const ps = A[0].puces.map((p) => p.t).join(' ');
  dit(/Stock/.test(ps) && /Republier/.test(ps) && /plateformes/.test(ps) && /Prix à baisser/.test(ps) && /débute|peu/.test(A[0].pourQui) && /beaucoup|plusieurs comptes/.test(A[1].pourQui), 'A3 Simple dit ce que la règle cache (Stock, Republier, plateformes, « Prix à baisser »)', ps);
  const etA = G.ETAPES_CONFIGURATION.find((e) => e.cle === 'affichage');
  dit(!/Simple ou complet|à tout moment/.test(etA.titre + etA.sous) && G.CHEMIN_REGLAGE_AFFICHAGE === 'Paramètres → Apparence et langue → Affichage', 'A4 plus de « Simple ou complet ? Tu pourras changer à tout moment » ; le chemin dit « Paramètres »', etA);
  dit(/\{CHEMIN_REGLAGE_AFFICHAGE\}/.test(lire('src/ConfigurationDepart.jsx')) && /Tu pourras changer dans \{CHEMIN_REGLAGE_AFFICHAGE\}/.test(lire('src/ConfigurationDepart.jsx')), 'A5 l’écran dit « Tu pourras changer dans Paramètres → Affichage »');

  // ── S : le relevé statique ──
  const hors = [];
  const cartons = [];
  for (const f of fichiersSrc(racine)) {
    const rel = path.relative(racine, f).split(path.sep).join('/');
    const t = sansCom(fs.readFileSync(f, 'utf8'));
    t.split('\n').forEach((l, i) => {
      // « sur ${pl(n, 'son carton', 'leurs cartons')} » : les morceaux d'un gabarit comptent aussi.
      if (/['"](?:son|leurs?|ton|tes) cartons?['"]/.test(l)) cartons.push(`${rel}:${i + 1} ${l.trim().slice(0, 90)}`);
      const lits = l.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|>[^<>{}\n]+</g) || [];
      for (const s of lits) {
        if ((/(?:sur|à) (?:le|son|leur|leurs|les|ton|tes) cartons?\b(?! (?:fermé|du colis|d’envoi))(?!, l’étagère)/i.test(s) || /^['"`](?:son|leur|leurs|ton|tes) cartons?['"`]$/.test(s)) && !/[Pp]hoto du carton/.test(s)) cartons.push(`${rel}:${i + 1} ${s.slice(0, 90)}`);
        if (!MOTS.test(s)) continue;
        if (/^['"`][a-z-]+['"`]$/.test(s)) continue;                    // une clé (« sneakers », « chaussures »), pas un texte
        if (/^['"`][a-z][\w-]*(?:\.[\w-]+)+['"`]$/.test(s)) continue;     // (11 nov.) une clé de traduction (« accueil.faq.baskets.q »), pas un texte
        if (/(?:===|!==) ?'sneakers'|'sneakers' ?(?:===|!==)/.test(l)) continue;   // gardé par ce qu'il vend
        { const k = cleDeLigneDico(rel, l); if (k && cleGardee(k)) continue; }
        if (PERMIS.some(([fi, re, , parLigne]) => fi === rel && (parLigne ? re.test(l.trim()) : re.test(s)))) continue;
        hors.push(`${rel}:${i + 1} ${s.slice(0, 90)}`);
      }
    });
  }
  dit(!hors.length, 'S1 aucun texte de chaussure hors « Sneakers » (sauf la liste justifiée)', hors);
  // S3 (11 nov., reprise) : les EXEMPLES de baskets (« ex. salomon xt-6 », « Nike Air Max… »)
  // sont gardés par « sneakers » ; les listes de marques et de modèles (lecture d'un titre,
  // jamais affichées comme exemple) sont hors du relevé : un texte, c'est une phrase.
  const marques = [];
  const l0 = (f) => sansCom(fs.readFileSync(f, 'utf8'));
  for (const f of fichiersSrc(racine)) {
    const rel = path.relative(racine, f).split(path.sep).join('/');
    if (MARQUES_PERMIS_FICHIERS.includes(rel)) continue;
    sansCom(fs.readFileSync(f, 'utf8')).split('\n').forEach((l, i) => {
      const lits = l.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|>[^<>{}\n]+</g) || [];
      for (const x of lits) {
        if (!MARQUES_BASKET.test(x) || !/\s/.test(x.trim().slice(1, -1))) continue;   // une phrase, pas un mot-clé
        if (/(?:===|!==) ?'sneakers'|'sneakers' ?(?:===|!==)|nom === 'paire'|\b(?:sn|snEx|sneakers) \?/.test(l)) continue;
        { const k = cleDeLigneDico(rel, l); if (k && cleGardee(k)) continue; }
        if (lits.length >= 4 && !/placeholder|titre=|title=|setErreur/.test(l)) continue;   // une liste de lecture (marques, modèles)
        if (rel === 'src/liaisonAchat.js' && x === "'air jordan'" && /^US_EU\.jordan = US_EU\.nike; US_EU\['air jordan'\] = US_EU\.nike;$/.test(l.trim())) continue;   // (26 nov.) clé de la table des pointures US→EU par marque (lecture d'un titre), pas un exemple
        if (rel === 'src/ebay/titre.js' && x === "'air jordan'" && /^const motsMarque = .*\['air jordan', 'jordan'\]/.test(l.trim())) continue;   // (9 déc.) mots de la marque RETIRÉS d'un titre (lecture), pas un exemple
        if (rel === 'src/FacturePro.jsx' && /^'Nike Air Max 90 — taille 42 \(exemple\)'$/.test(x) && /deps\.vendActuel\(\) !== 'sneakers'/.test(l0(f))) continue;   // remplacé hors Sneakers
        if (rel === 'src/accueil/FilmVente.jsx' && /^const NEUVE = \['nike-air-max-90-blanche', 'Nike Air Max 90 · 39'\];$/.test(l.trim())) continue;   // (1er janv.) la démo PUBLIQUE de l'accueil (comme accueil-demo.js) : le nom est celui de SA photo (audit-exemple-complet H1, b6bfb97409 : une « veste en jean » portait une photo de basket)
        marques.push(`${rel}:${i + 1} ${x.slice(0, 90)}`);
      }
    });
  }
  dit(!marques.length, 'S3 aucun exemple de basket (Nike, Air Max, Spezial…) hors « Sneakers »', marques);
  // S4 : les dessins — la basket des états vides et de « Comment marche le Stock ».
  const ill = sansCom(lire('src/composants/Illustration.jsx'));
  const appIll = (app0) => (app0.match(/<Illustration\b[^>]*>/g) || []);
  const app0 = sansCom(sourceApp(racine));
  const sx = sansCom(lire('src/StockExplication.jsx'));
  const stx = sansCom(lire('src/ecrans/Stock.jsx'));
  dit(/n === 'basket' && vend !== 'sneakers' \? 'etiquette' : n/.test(ill) && /const n = dessinDe\(nom, vend\)/.test(ill)
    && appIll(app0).length > 0 && appIll(app0).every((t) => /vend=\{vendActuel\(\)\}/.test(t) || !/basket|depuisIcone/.test(t)),
    'S4 la basket des états vides n’est dessinée que pour Sneakers', appIll(app0).filter((t) => !/vend=/.test(t)));
  dit(/sneakers \? BASKET : ETIQUETTE/.test(sx) && /sneakers \? 'Air Max 90' : 'Article'/.test(sx)
    && (stx.match(/<StockExplication\b[^>]*>/g) || []).every((t) => /sneakers=\{vendReel\(\) === 'sneakers'\}/.test(t)),
    'S5 « Comment marche le Stock » : basket et « Air Max 90 » seulement pour Sneakers');
  dit(!cartons.length, 'S2 aucun texte ne dit que le N° s’écrit « sur le carton » (étagère, bac…)', cartons);

  // ── B : le branchement ──
  const app = sansCom(sourceApp(racine));
  dit(/placeholder: exemplesActuels\(\)\.note/.test(app) && !/petite tache semelle/.test(app), 'B1 la note d’un article prend l’exemple de ce qu’il vend');
  dit(/aria-label=\{(?:mobile \? '[^'`]*' : )?`Rechercher \$\{motsArticle\(/.test(app) && !/'Rechercher une paire'|"Rechercher une paire"/.test(app), 'B2 la recherche dit « une paire » / « un article » selon ce qu’il vend');
  dit((/phraseEcranPour\(cle, p\.vend \|\| vendActuel\(\)\)/.test(app) || (/phraseEcranLangue\(cle, p\.vend \|\| vendActuel\(\), langueCourante\(\), tr\)/.test(app) && /: phraseEcranPour\(cle, vend\)\);/.test(lire('src/phrasesEcran.js')))) && /garage: 'Où est rangé chaque article/.test(lire('src/phrasesEcran.js')), 'B3 la phrase d’Annonces et de Stock suit ce qu’il vend');
  dit(/questionVendsAOuvrir\(\{/.test(app) && /setConfigSeule\('vends'\)/.test(app), 'B4 la question « Tu vends quoi ? » s’ouvre seule, une fois');
  const st = sansCom(lire('src/ecrans/Stock.jsx'));
  dit((/StatBox label=\{motsStock\.noms/.test(st) || /StatBox label=\{tr\('stock\.articlesTitre'\)\}/.test(st) /* 11 déc. : « article » pour tous */) && /exemple=\{exemplesStock\.emballage\}/.test(st) && !/Boîte à chaussures/.test(sansCom(lire('src/EmballagesCarte.jsx'))), 'B5 Stock : « Paires » / « Articles » et l’emballage proposé suivent ce qu’il vend');
  dit(/^  c\.groupes = c\.groupes\.map\([^\n]*enArticles\(k\.question\)/m.test(sansCom(lire('src/ATrancher.jsx'))) && /titre: 'Annonces', cles: \['supprimes-vinted'/.test(lire('src/aTrancher.js')), 'B6 À trancher : « article » pour tous (11 déc.), le groupe s’appelle « Annonces »');
  // (11 déc., article-pas-paire) le MOT est « article » pour tous ; les portes des FONCTIONS Sneakers lisent le vrai
  // profil par `vendReel()` (`vendCourant()` rend désormais le mot de tous dans l'app).
  // B7 (28 nov., main-vert) : l'outil Sneakers (référence, pointure, cote, « Modèle », en masse) n'est monté que pour un
  // vendeur de Sneakers — la condition des PERMIS du lot sneakers-cote ci-dessus. Une porte retirée ⇒ rouge.
  const portes = [
    ['src/CalculetteAchat.jsx', /\{vendReel\(\) === 'sneakers' \? <CoteAchat\b/],
    ['src/FichePaire.jsx', /modele: vendReel\(\) === 'sneakers' && [^\n]*<BlocFicheSneakers\b/],
    ['src/ecrans/AnnoncesEgalite.jsx', /if \(vendReel\(\) === 'sneakers'\) actions\.push\(\{ cle: 'masse'/],
    ['src/ecrans/PrixMarche.jsx', /\{vendReel\(\) === 'sneakers' \? <Groupe attrs=\{\{ 'data-snk-entree'/],
  ];
  const sansPorte = portes.filter(([f, re]) => !re.test(sansCom(lire(f)))).map(([f]) => f);
  if (!/const ouvrir=\(e\)=>\{ if \(vendReel\(\) !== 'sneakers'\) return; setSnkOuverte\(/.test(app)) sansPorte.push('src/App.jsx (vrm:sneakers)');
  const fichesSnk = ['sneakers-cote', 'sneakers-masse'].filter((id) => !new RegExp(`\\{ id: '${id}', [^\\n]*seul: 'sneakers'`).test(sansCom(lire('src/aideFiches.js'))));
  if (fichesSnk.length) sansPorte.push('src/aideFiches.js ' + fichesSnk.join(', '));
  if (!/\{ id: 'sneakers-cote', [^\n]*pour: 'sneakers'/.test(lire('src/nouveautes.js'))) sansPorte.push('src/nouveautes.js sneakers-cote');
  dit(!sansPorte.length, 'B7 l’outil Sneakers (cote, « Modèle », en masse, sa feuille, son aide, sa nouveauté) n’est montré qu’à un vendeur de Sneakers', sansPorte);
  return ko;
}

(async () => {
  if (!process.argv.includes('--prouve')) {
    const ko = await verifier(RACINE);
    console.log(ko ? `❌ audit-vendeur-generaliste : ${ko} rouge(s)` : '✅ audit-vendeur-generaliste : tout est vert');
    process.exit(ko ? 1 : 0);
  }
  const MUTATIONS = [
    ['src/profilVendeur.js', 'Lunettes retirée des tuiles', "  { v: 'lunettes', titre: 'Lunettes' },", ''],
    ['src/configurationDepart.js', 'question reposée après « Plus tard »', '  return l.choix === \'auto\' && !l.categories && !l.vu;', '  return l.choix === \'auto\' && !l.categories;'],
    ['src/configurationDepart.js', 'question pour un compte qui a choisi', '  return l.choix === \'auto\' && !l.categories && !l.vu;', '  return !l.vu;'],
    ['src/configurationDepart.js', '« Plus tard » pose un choix à sa place', "valeur: { ...brut, choix: 'auto', vu: at } };", "valeur: { ...brut, choix: 'sneakers', vu: at } };"],
    ['src/configurationDepart.js', 'question sur un « pas su »', "  if (typeof proprietaire !== 'boolean') return false;", ''],
    ['src/vocabulaireVendeur.js', 'Julien changé (exemple neutre pour Sneakers)', "  return vend === 'sneakers' ? 'sneakers' : null;", '  return null;'],
    ['src/vocabulaireVendeur.js', 'exemple de chaussure pour les lunettes', "lunettes: { note: 'ex : petite rayure verre gauche'", "lunettes: { note: 'ex : petite tache semelle gauche'"],
    ['src/vocabulaireVendeur.js', 'plusieurs catégories ⇒ la 1re', '  if (cats.length > 1) return null;', '  if (cats.length > 1) return EXEMPLES[cats[0]] ? cats[0] : null;'],
    ['src/configurationDepart.js', 'trois cartes d’affichage', "  { v: 'complet', titre: 'Complet',", "  { v: 'auto', titre: 'Laisser VRM choisir', pourQui: 'x', apercu: 1, puces: [{ ic: 'menu', t: 'a' }, { ic: 'menu', t: 'b' }, { ic: 'menu', t: 'c' }] },\n  { v: 'complet', titre: 'Complet',"],
    ['src/App.jsx', 'note : l’exemple de chaussure remis', 'placeholder: exemplesActuels().note,', "placeholder: 'ex : petite tache semelle gauche',"],
    ['src/App.jsx', 'recherche : « une paire » pour tous', "aria-label={mobile ? 'Rechercher : N°, pseudo, suivi, code, titre' : `Rechercher ${motsArticle(MOT_DE_TOUS).un}`}", "aria-label={mobile ? 'Rechercher : N°, pseudo, suivi, code, titre' : 'Rechercher une paire'}"],
    ['src/ecrans/Comptabilite.jsx', '« Pointure » pour tous',   // (26 nov.) le champ a déménagé avec la découpe d'App.jsx
     "placeholder={motTaille(vendActuel())} inputMode=\"decimal\"", 'placeholder="Pointure" inputMode="decimal"'],
    // (23 déc.) « N° à écrire » a été retiré le 11 déc. : la même phrase vit dans « N° à vérifier » (src/aTrancher.js).
    ['src/aTrancher.js', '« sur leurs cartons » remis', "à vérifier là où ${pl(n, 'l’article est rangé', 'les articles sont rangés')}`", "à vérifier sur ${pl(n, 'son carton', 'leurs cartons')}`"],
    ['src/PreparerColis.jsx', '« vérifie sur son carton » remis', '`Le N°${n} est à vérifier là où l’article est rangé.`', '`Le N°${n} est à vérifier sur son carton.`'],
    ['src/ecrans/Stock.jsx', 'Stock : « Paires » pour tous', "<StatBox label={tr('stock.articlesTitre')} value={counts.all}/>", '<StatBox label="Paires" value={counts.all}/>'],
    ['src/ebayRecherche.jsx', 'eBay : « ex. salomon xt-6 » pour tous', "placeholder={sn ? 'ex. salomon xt-6' : (exemple || 'ex. lampe vintage').replace(/^ex : /, 'ex. ')}", 'placeholder="ex. salomon xt-6"'],
    ['src/ecrans/Compta.jsx', 'facture : « Adidas Spezial » pour tous', "placeholder={vendActuel()==='sneakers' ? tr('compta.exAdidasSpezial') : exemplesActuels().achat}", "placeholder={tr('compta.exAdidasSpezial')}"],
    ['src/composants/Illustration.jsx', 'la basket des états vides pour tous', "return n === 'basket' && vend !== 'sneakers' ? 'etiquette' : n;", 'return n;'],
    ['src/StockExplication.jsx', '« Air Max 90 » pour tous', "{sneakers ? 'Air Max 90' : 'Article'}", "{'Air Max 90'}"],
    ['src/EmballagesCarte.jsx', '« Boîte à chaussures » pour tous', 'placeholder={exemple} data-emb-champ="nom"', 'placeholder="Boîte à chaussures" data-emb-champ="nom"'],
    // (28 nov., main-vert) les portes de l'outil Sneakers (B7)
    ['src/CalculetteAchat.jsx', 'la cote par pointure pour tous', "{vendReel() === 'sneakers' ? <CoteAchat achat={achat} onRevente={setRevente} load={load}/> : null}", '<CoteAchat achat={achat} onRevente={setRevente} load={load}/>'],
    ['src/FichePaire.jsx', 'la fiche « Modèle » (pointure) pour tous', "modele: vendReel() === 'sneakers' && p && ", 'modele: p && '],
    ['src/ecrans/AnnoncesEgalite.jsx', '« Modifier en masse » (feuille Sneakers) pour tous', "if (vendReel() === 'sneakers') actions.push({ cle: 'masse'", "actions.push({ cle: 'masse'"],
    ['src/App.jsx', 'la feuille Sneakers s’ouvre pour tous', "if (vendReel() !== 'sneakers') return; setSnkOuverte(", 'setSnkOuverte('],
    ['src/aideFiches.js', 'l’aide de la cote pour tous', "{ id: 'sneakers-cote', ecran: 'achats', seul: 'sneakers', q:", "{ id: 'sneakers-cote', ecran: 'achats', q:"],
  ];
  let rates = 0;
  for (const [fichier, nom, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-dj2-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true });
    fs.cpSync(path.join(RACINE, 'api'), path.join(d, 'api'), { recursive: true });
    fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
    const p = path.join(d, fichier); const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`KO  mutation introuvable : ${nom}`); rates++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, brut.replace(avant, apres));
    const ko = await verifier(d, { muet: true }).catch(() => 1);
    console.log(`${ko ? 'OK  rouge' : 'KO  VERT'} sous mutation : ${nom}${ko ? ` (${ko})` : ''}`);
    if (!ko) rates++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(rates ? `❌ ${rates} mutation(s) pas attrapée(s)` : `✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations attrapées`);
  process.exit(rates ? 1 : 0);
})();
