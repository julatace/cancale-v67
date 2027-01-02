// ═══════════════════════════════════════════════════════════════════════════
// « QUOI DE NEUF » — les nouveautés de VRM, versionnées dans le dépôt (11 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « plus beau, simple, surtout PRATIQUE ». Après une mise en ligne, une
// petite carte en haut de Ma journée (« Nouveau · 3 nouveautés »), JAMAIS une
// fenêtre bloquante ; elle s'ouvre en feuille : une ligne par nouveauté, « Voir »
// mène à l'écran, « Tout vu » la range. Aussi dans Paramètres → Aide → « Quoi de neuf ».
//
// ⚠️ RÈGLE POUR LA SUITE (CLAUDE.md §9) : chaque lot VISIBLE ajoute SA ligne en
// tête de `NOUVEAUTES` — `scripts/audit-quoi-de-neuf.cjs` vérifie le format :
//   id      unique, [a-z0-9-], jamais réutilisé (l'état « vu » est rangé par id) ;
//   date    'AAAA-MM-JJ', le jour de la mise en ligne, du plus récent au plus ancien ;
//   titre   8 mots au plus ;  phrase  12 mots au plus ;
//   tab     un écran que `?tab=` sait ouvrir (ONGLETS_LIENS d'App.jsx) ;
//   pour    'tous' · 'sneakers' · 'autre' (pas que des sneakers) · 'pro' (micro, société, marge) ·
//           'proprietaire' (16 nov. : le propriétaire de l'installation SEUL — Julien ; pas su ⇒ caché) ;
//   mode    'tous' · 'complet' (un écran que l'affichage Simple ne montre pas).
//   sites   (7 déc., revue n° 46) OBLIGATOIRE dès le 2026-12-11 (SITES_DEPUIS) : les sites que la nouveauté concerne — ['tous'], ou
//           parmi 'vinted' · 'leboncoin' · 'ebay' · 'vestiaire' · 'extension' (= Vinted, Leboncoin ou Vestiaire) ; un vendeur
//           qui n'a AUCUN de ces sites ne la voit pas (ses plateformes pas sues ⇒ cachée, comme 'pro').
//           Et sa TRADUCTION en/es/it/de (src/nouveautesLangues.js) : hors français, une nouveauté sans traduction ne se
//           montre pas (jamais du français dans une autre langue) — audit-quoi-de-neuf l’exige dès SITES_DEPUIS.
//   cible   (8 déc., facultatif) l'élément AJOUTÉ sur son écran, entouré quand on touche sa petite île en haut (App.jsx
//           `IlesNouveauApp`, src/surbrillanceNouveaute.js) : des sélecteurs d'attributs `[data-…]` seulement, posés dans
//           src/ (audit-quoi-de-neuf). Sans cible ⇒ AUCUNE île (seulement Paramètres → Quoi de neuf). La feuille « Nouveau »
//           et sa carte d'explication sont REFUSÉES (Julien, 8 déc.) : ne jamais les remettre.
//   titreArt, phraseArt  (26 nov.) la version « article » d'un titre / d'une phrase qui dit « paire »,
//           montrée hors Sneakers (`pourSonMot`) — exigée par audit-vocabulaire-article (sauf `pour: 'sneakers'`).
//
// L'état « vu » : `vrm_nouveautes_vues` = { vues: { [id]: iso } }, dans SYNC_KEYS
// (le même sur tous ses appareils, par compte VRM). Règles PURES : aucune lecture.
// ═══════════════════════════════════════════════════════════════════════════

// (20 nov., iphone-rapide) La clé vit dans src/nouveautesCle.js : la coque la lit au démarrage sans emporter la liste.
export { CLE_NOUVEAUTES_VUES } from './nouveautesCle.js';
import { TRADUCTIONS_NOUVEAUTES } from './nouveautesLangues.js';
// (15 déc., revue-parfaite-a) Les règles vivent dans src/nouveautesRegles.js (les îles de l'ouverture s'en servent sans la liste) ;
// ici, la liste complète et les mêmes noms qu'avant, la liste et ses traductions par défaut.
import * as R from './nouveautesRegles.js';
export { POUR, MODES, TITRE_MOTS_MAX, PHRASE_MOTS_MAX, SITES, SITES_DEPUIS, CARTE_JOURS, CARTE_MAX, motsDe, lienDe, jourDe, lireVues, pourLui, concerneSesSites, nouveautesCarte, pourSonMot, marquerVues, libelleNombre, FEUILLE_MAX, feuilleNouveau, feuilleMontree } from './nouveautesRegles.js';


export const NOUVEAUTES = Object.freeze([
  // (2 janv. 2027) docs/passation/historique-interface-stock.md, fin
  // (2 janv. 2027) docs/passation/2027-01-02-tableau-bord.md · -tous-les-cas.md · -verite-planb.md
  { id: 'extension-tableau-bord', date: '2027-01-02', titre: 'L’extension dit ce qu’elle fait, en haut', phrase: 'L’article en cours, la suite, et « Reprendre » si ça s’arrête.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'republications-tiennent', date: '2027-01-02', titre: 'Couper les favoris ne coupe plus les republications', phrase: 'Coupure, veille, Chrome fermé : la série attend puis reprend.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'categorie-seule', date: '2027-01-02', titre: 'La catégorie se choisit toute seule', phrase: 'Brouillons, série, eBay : VRM la trouve, tu vérifies si tu veux.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'achat-confirmer-vrai', date: '2027-01-02', titre: 'Tout est conforme : VRM confirme l’achat', phrase: 'L’extension le fait sur Vinted, puis relit l’achat.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'retour-deja-parti', date: '2027-01-02', titre: 'Retour déjà parti : plus de bordereau demandé', phrase: 'Vu chez le transporteur, ou ton toucher « C’est déjà parti ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'ecran-stable', date: '2027-01-02', titre: 'L’écran ne bouge plus en chargeant', phrase: 'Chaque case garde sa place, seuls les chiffres arrivent.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er janv. 2027, v25-direct) docs/passation/2027-01-01-v25-direct.md
  { id: 'activite-titre', date: '2027-01-01', titre: 'En direct, à côté du titre', phrase: 'Republication, messages, prix : ce qui tourne, et où.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'extension-en-ligne', date: '2027-01-01', titre: 'L’extension dit quand elle revient', phrase: 'Navigateur, ordinateur, en ligne ou hors ligne depuis quand.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'ajout-sans-lien', date: '2027-01-01', titre: 'Ajouter un compte : ouvre-le, c’est tout', phrase: 'Vinted avec l’extension, eBay par sa connexion officielle.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er janv., v20-iphone) Le contenu d'une feuille, liste en haut, se tire vers le bas ; la croix reste là ; la loupe tient sous l'encoche.
  { id: 'annonces-etat-visible', date: '2027-01-01', titre: 'Annonces : masquée, en vérification, vu d’emblée', phrase: 'L’état est sur chaque annonce. « En vérification » a son filtre.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'compte-choisi-photo', date: '2027-01-01', titre: 'Le compte choisi, avec sa photo', phrase: 'Annonces, Ventes, Achats et Stock montrent quel compte tu regardes.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'classement-medailles', date: '2027-01-01', titre: 'Classement : un podium et des médailles', phrase: 'Les trois premiers sur leur marche, la suite en liste.', tab: 'communaute', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'favoris-envoi-auto', date: '2027-01-01', titre: 'Favoris : allume l’envoi automatique ici', phrase: 'Et suis chaque message : en attente, envoyé, répondu, échoué.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-eva-bouton]' },
  { id: 'extension-en-clair', date: '2027-01-01', titre: 'L’extension : tout se voit d’un coup d’œil', phrase: 'Sur quel navigateur, quel compte, et ce que tu peux faire.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'ventes-recu-jour', date: '2027-01-01', titre: 'Terminées : l’argent compté le jour reçu', phrase: 'Une vente ancienne payée ce mois-ci compte enfin ce mois-ci.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'ventes-retours-assembles', date: '2027-01-01', titre: 'Retours et litiges : une seule liste', phrase: 'Ce qui arrive, ce qui est là, ce qui attend.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'ventes-lot-une-ligne', date: '2027-01-01', titre: 'Ventes : un lot tient sur une ligne', phrase: 'Ses photos se superposent, ses articles remplacent le titre.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'ebay-comptes-justes', date: '2027-01-01', titre: 'eBay : frais, taxe et mois corrigés', phrase: 'Une vente pas comptée dans le mois est maintenant dite.', tab: 'argent_declarer', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'lots-favoris-photos', date: '2027-01-01', titre: 'Favoris : les lots avec leurs photos', phrase: 'Une carte par personne : photos, prix, remise et « Envoyer ».', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'scan-bordereaux-tous', date: '2027-01-01', titre: 'Scanner : Chronopost et Colissimo reconnus', phrase: 'Même de travers, même quand le colis est déjà parti.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er janv., v25-deux-sens) Julien : « publier de eBay à Vinted et de Vinted à eBay, dans un sens et dans l'autre ».
  { id: 'ebay-vers-vinted-complet', date: '2027-01-01', titre: 'De eBay à Vinted : toutes tes annonces', phrase: 'Même sans numéro ; la catégorie Vinted est proposée, tu la vérifies.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebay-vers-vinted-entree]' },
  { id: 'vers-ebay-categories', date: '2027-01-01', titre: 'De Vinted à eBay : toutes les catégories', phrase: 'La catégorie eBay est proposée ; tu la confirmes ou la changes.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'annonce-gros-plans', date: '2027-01-01', titre: 'Photos : les gros plans restent intacts', phrase: 'Le fond blanc ne touche que l’article entier.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'inventaire-sans-reseau', date: '2027-01-01', titre: 'Inventaire sans réseau : tout part au retour', phrase: 'Compte au garage ; VRM envoie dès que le réseau revient.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'onglets-colles-tel', date: '2027-01-01', titre: 'iPhone : les onglets restent en haut', phrase: 'Annonces, Ventes et Achats gardent leurs onglets quand tu défiles.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'feuille-tirer-contenu', date: '2027-01-01', titre: 'iPhone : ferme une feuille en la tirant', phrase: 'Tire son contenu vers le bas, où que soit ton doigt.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (31 déc., cotisations 2027 — Julien : « Vinted va prélever automatiquement à la source les cotisations sociales ») Argent → Déclarer : prélevé, reste à déclarer.
  { id: 'cotisations-prelevees-2027', date: '2027-01-01', titre: 'Vinted Pro peut prélever tes cotisations', phrase: 'VRM te dit ce qui est prélevé et ce qui reste.', tab: 'argent_declarer', pour: 'pro', mode: 'tous', sites: ['vinted', 'ebay'], cible: '[data-cot]' },
  // (1er janv., v20-reglages) Un réglage posé suit l'appareil et agit : modèle de N°, format de colis, suggestions par site, prix plancher aux enchères.
  { id: 'reglages-appliques', date: '2027-01-01', titre: 'Un réglage posé est un réglage appliqué', phrase: 'N°, format de colis, suggestions : partout, sur chaque appareil.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'achats-onglets-fixes', date: '2027-01-01', titre: 'Achats : les onglets ne bougent plus', phrase: 'La carte des relais est juste en dessous.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'loupe-bon-numero', date: '2027-01-01', titre: 'La loupe attend le bon N°', phrase: 'Elle ne montre plus l’article du N° tapé juste avant.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stock-doublons-dits', date: '2027-01-01', titre: 'Deux articles sous un N° : dit', phrase: 'Le Stock montre lequel, et « Régler » t’y mène.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stock-doublons]' },
  // (1er janv. 2027, v25-publier) Publier en série : des règles sur des articles cochés ; les photos déjà filigranées reconnues ; filigrane vérifié avant l'envoi.
  { id: 'publier-regles-article', date: '2027-01-01', titre: 'Publier en masse : tes règles, article par article', phrase: 'Coche des articles : prix, heure, compte, fond, filigrane.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'vrac-filigrane-reconnu', date: '2027-01-01', titre: 'Photos en vrac : ton filigrane est reconnu', phrase: 'Un article déjà dans VRM n’est pas publié deux fois.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  // (1er janv. 2027, v20-publier) Créer une annonce : ce qui manque est nommé, un toucher y mène ; un livre a son titre et pas de taille.
  { id: 'creer-ce-qui-manque', date: '2027-01-01', titre: 'Créer une annonce : ce qui manque', phrase: 'Touche « Encore 3 » : VRM mène au champ à remplir.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ebay-champ-nomme', date: '2027-01-01', titre: 'eBay : le champ manquant, nommé', phrase: 'Avant de publier, touche « Choisir » : la question s’ouvre.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (31 déc., v19-ebay — Julien : « vendu sur Vinted ⇒ retiré d'eBay… ou alors une notification urgente ») Le retrait croisé même VRM fermé ;
  // retours et litiges sous Commandes ; statistiques communes, sur eBay seul.
  { id: 'retrait-croise-ferme', date: '2026-12-31', titre: 'Vendu ailleurs : retiré même VRM fermé', phrase: 'Pas sûr ? Une notification te dit quoi retirer.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-commandes-comme-vinted', date: '2026-12-31', titre: 'eBay : commandes et retours comme Vinted', phrase: 'Litiges et retours sont dans Commandes.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (31 déc., v19 — Julien : « dernier message pas encore lu, ça ne me convient pas » ; « enlève le logo avec les messages en haut »)
  { id: 'messages-dernier-mot', date: '2026-12-31', titre: 'Messages : le dernier mot, toujours', phrase: 'Offre, étape ou message : chaque ligne le dit.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fils-tous]' },
  // (31 déc., v19-accompagne, revue n° 18 à 20) Statistiques : trois conclusions en tête, une seule période, deux groupes nommés.
  { id: 'stats-conclusions', date: '2026-12-31', titre: 'Ce que tes chiffres disent', phrase: 'Quoi racheter, ce qui dort, ce qu’il te reste.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-gx-dit]' },
  // (31 déc., v18-retrait — Julien : « juste le code… je ne savais pas où aller, pas de QR ») La carte à retirer : transporteur et article du colis réuni ; sinon « Transporteur pas su » et « Ouvrir dans Vinted ».
  { id: 'favoris-iphone-fil', date: '2026-12-31', titre: 'Favoris sur iPhone : une personne, une ligne', phrase: 'Le dernier en haut, son état, tes offres à trancher.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-vfi-etat]' },
  { id: 'ordinateur-en-photos', date: '2026-12-31', titre: 'À l’ordinateur : tes annonces en photos', phrase: 'Range-les par compte, marque ou taille ; la liste reste là.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'retrait-ouvrir-vinted', date: '2026-12-31', titre: 'Colis à retirer : où aller, le QR', phrase: 'Sans QR reçu, « Ouvrir dans Vinted » mène au tien.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-av-ouvrir-vinted]' },
  // (31 déc., v18-mails-app — Julien : « les mails peuvent être dans l'app pour tout le monde et pas dans l'extension ») L'onglet E-mails
  // du panneau est parti : la colonne ouvre cet écran ; « Litiges » reprend son rang « Remboursements et litiges ».
  { id: 'emails-dans-app', date: '2026-12-31', titre: 'Tes e-mails, tous dans l’app', phrase: 'L’extension t’y mène ; les litiges ont leur filtre.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-mail-filtre-nature="litiges"]' },
  // (31 déc., v19-extfeuille) la feuille « L'extension » : la situation et son geste, une rangée par compte.
  { id: 'feuille-extension', date: '2026-12-31', titre: 'Ton extension, claire en un regard', phrase: 'Touche son rond : l’état, le geste, tes comptes.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-voyant]' },
  // (31 déc., v18-relier-ext) Relier un achat à un article, aussi dans le panneau de l'extension (le compte de l'onglet).
  { id: 'relier-panneau-extension', date: '2026-12-31', titre: 'Relier aussi dans l’extension', phrase: 'Achats à gauche, articles à droite, puis « Oui ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (30 déc., lancement) Paramètres rangés : E-mails a sa catégorie, Argent et factures, le parcours Vinted Pro, la boîte e-mail
  // dans Bien démarrer, le tuto aux libellés exacts (docs/passation/2026-12-30-lancement-structure.md).
  // (31 déc., stats-simples — Julien : « des statistiques simples… tous les comptes, c'est bien global ») La tête de Statistiques.
  { id: 'stats-coup-doeil', date: '2026-12-31', titre: 'Tous tes comptes, en un coup d’œil', phrase: 'Récupéré, à retirer, en route, argent qui arrive, stock.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-cg]' },
  // (31 déc., v19-annonces) les tailles par famille : Annonces, Statistiques, Stock (src/famillesTaille.js).
  { id: 'tailles-familles', date: '2026-12-31', titre: 'Tailles : chaque type d’article à part', phrase: 'Vêtements, enfants, livres : chacun dans son ordre.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ens-detail]' },
  // (31 déc., v19-annonces) la vue d'ensemble d'Annonces, les filtres refaits, le compte sur chaque annonce.
  { id: 'annonces-ensemble', date: '2026-12-31', titre: 'Toutes tes annonces en un coup d’œil', phrase: 'Range-les par marque, taille ou compte, avec leur valeur.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ens-bande]' },
  { id: 'mon-style', date: '2026-12-30', titre: 'Mon style : VRM écrit comme toi', phrase: 'Titre et description d’après tes plus belles annonces.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (30 déc., lot studiofix — Julien : « quand je fais créer une nouvelle annonce, ça me ramène encore sur la dernière fois ») La feuille
  // part toujours vide ; l'annonce commencée est proposée en une ligne (« Reprendre » · « Nouvelle »).
  { id: 'creer-annonce-vide', date: '2026-12-30', titre: 'Nouvelle annonce : toujours une page vide', phrase: 'L’annonce commencée se reprend d’un toucher, si tu veux.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'parametres-emails-lancement', date: '2026-12-30', titre: 'Paramètres : les e-mails ont leur place', phrase: 'Ta boîte, ton adresse VRM, au même endroit.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-categorie-ouvrir="emails"]' },
  { id: 'vinted-pro-parcours', date: '2026-12-30', titre: 'Vinted Pro : quatre étapes guidées', phrase: 'Pays, statut, compte, factures : un toucher chacune.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-reglage-vinted-pro]' },
  // (30 déc., v18-facture — Julien : « pour la facture, c'est top ») Le PDF de la facture au logo VRM : bandeau noir, vendeur
  // émetteur en haut, toutes les mentions, « Facture générée avec VRM ».
  { id: 'facture-logo-vrm', date: '2026-12-30', titre: 'Tes factures, au logo VRM', phrase: 'Plus belles, toutes les mentions gardées, ton nom en émetteur.', tab: 'invoices', pour: 'pro', mode: 'tous', sites: ['tous'] },
  // (30 déc., lot v18-lotapp — Julien : « je veux le détail de mes deux articles dans l'application ») Une vente en lot dit
  // « Lot · 2 articles » et montre CHAQUE article (photo, N°, titre, taille) dans la liste, la fiche, En route et Aujourd'hui.
  { id: 'relier-unique', date: '2026-12-30', titre: 'Relier : un seul tableau', phrase: 'Achats à gauche, ventes et annonces à droite.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-glisser-ouvrir]' },
  { id: 'vente-lot-achats', date: '2026-12-30', titre: 'Un achat pour chaque article du lot', phrase: 'Touche un article pour relier son achat.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fl-colis]' },
  { id: 'vente-lot-partout', date: '2026-12-30', titre: 'Chaque article du lot, partout', phrase: 'Son N°, son titre, sa taille, sans rien ouvrir.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-lot-liste]' },
  // (30 déc., lot v18-filigrane) Le filigrane VISIBLE dans l'extension : SON texte et/ou SON logo sur les photos qui partent
  // (publier, republier), par compte, éteint par défaut ; l'original rangé ne change pas (src/filigraneVisible.js).
  { id: 'filigrane-visible-photos', date: '2026-12-30', titre: 'Ton nom ou ton logo sur tes photos', phrase: 'Dans l’extension : Paramètres, puis Filigrane des photos.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (30 déc., lot colisstats — Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés ») Achats → À retirer →
  // « Arrivés et retirés » : jour, semaine, mois, par point relais, transporteur et compte (Vinted et Kops), un colis une fois.
  { id: 'colis-arrives-retires', date: '2026-12-30', titre: 'Colis arrivés et retirés, jour par jour', phrase: 'Par semaine, par mois, par point relais et transporteur.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-cst-entree]' },
  // (30 déc., lot v18-pret) Tout le dossier légal en anglais, espagnol, italien, allemand (le français fait foi) ; une page 404 en
  // français ; le bouton du paiement dit qu'on paie (« S’abonner et payer », art. L221-14).
  { id: 'achats-une-rangee', date: '2026-12-30', titre: 'Achats : un achat par ligne', phrase: 'Six onglets ; la photo en couleur, le point et le transporteur.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'planche-teal', date: '2026-12-30', titre: 'Boutons et interrupteurs, un seul dessin', phrase: 'Le teal dit ce qui est allumé ou choisi.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (30 déc., meilleure-vente — Julien : « j'ai vendu un article 150 € ») La meilleure vente = la vente faite au plus haut prix,
  // finalisée ou non (le VENDU) ; le classement au bénéfice s'appelle « les plus rentables ».
  { id: 'meilleure-vente-vendu', date: '2026-12-30', titre: 'Ta meilleure vente, même pas finalisée', phrase: 'Le plus haut prix vendu, annulées et retours hors.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (30 déc., Julien : « l'extension doit proposer le numéro … on choisit si on accepte tout le temps ») src/numerosAccord.js.
  { id: 'numeros-proposes', date: '2026-12-30', titre: 'Chaque nouvel article reçoit son N° seul', phrase: 'Même posté avant l’extension. « Me demander à chaque fois » dans Réglages.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (30 déc., lot genbord — Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton ») « Générer »
  // sur la rangée de chaque vente Vinted sans bordereau : par l'extension de CE navigateur ou l'ordinateur allumé ; « Imprimer » au PDF.
  { id: 'generer-bordereau-ligne', date: '2026-12-30', titre: 'Générer le bordereau depuis la vente', phrase: 'Un toucher sur la rangée ; « Imprimer » arrive au PDF.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-vn-generer-ligne]' },
  // (30 déc.) Le panneau de l'extension : le N° de chaque vente d'un article (comme les lots).
  { id: 'ventes-panneau-numeros', date: '2026-12-30', titre: 'Le N° de chaque vente dans l’extension', phrase: 'Les ventes d’un seul article portent aussi leur N°.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'mes-messages', date: '2026-12-30', titre: 'Mes messages : ton ton, tes modèles', phrase: 'Des messages naturels, dans la langue de l’acheteur.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ia-essai-auto', date: '2026-12-30', titre: 'L’IA : d’abord un essai, puis seule', phrase: 'Tu valides ses brouillons, puis « réponds tout seul ».', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'legal-quatre-langues', date: '2026-12-30', titre: 'Tous les documents légaux, dans ta langue', phrase: 'Mentions légales, cookies et rétractation traduits ; le français fait foi.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., revue eBay · Annonces) un brouillon vendu ailleurs, ou aux ventes pas lues, ne part plus vers eBay.
  { id: 'ebay-brouillons-gardes', date: '2026-12-29', titre: 'eBay : un article vendu ne repart plus', phrase: 'Brouillons et programmation vérifient tes ventes avant d’envoyer.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (29 déc., revue messages) La réponse proposée : jamais quand il achète, le texte d'une offre lu en entier, l'IA en ligne sur SON toucher.
  { id: 'reponse-proposee-sure', date: '2026-12-29', titre: 'Messages : une réponse proposée plus sûre', phrase: 'Jamais sur tes achats ; l’IA en ligne sur ton toucher.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (29 déc., revue Aujourd'hui) Chaque chiffre touché ouvre le même chiffre ; « — » dit pourquoi.
  { id: 'aujourdhui-revue-chiffres', date: '2026-12-29', titre: 'Aujourd’hui : chaque chiffre dit pourquoi', phrase: 'Un « — » dit sa raison, le compte en retard est nommé.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., v18-ebay-beau — Julien : « Fait plus beau et en raccord avec VRM pour eBay ») les rangées et les cadres d'Annonces · Vinted.
  { id: 'ebay-comme-vinted', date: '2026-12-29', titre: 'eBay : le même look que Vinted', phrase: 'Mêmes rangées, mêmes coins, un seul groupe sous la liste.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (29 déc., aujourdhui-bugs — capture de Julien « Corrige les bugs comme ça ») Les soldes de plus de 24 h ne sont plus présentés comme ceux du jour.
  { id: 'aujourdhui-soldes-frais', date: '2026-12-29', titre: 'Aujourd’hui : soldes du jour seulement', phrase: 'Un solde ancien est estompé, avec sa date.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (29 déc., coutures-aujourdhui — Julien : « la vente eBay qui renvoyait sur Vinted ») Chaque toucher d'Aujourd'hui ouvre la liste de SON site.
  { id: 'aujourdhui-chaque-site', date: '2026-12-29', titre: 'Aujourd’hui : chaque site ouvre sa liste', phrase: 'Une vente ou « En ligne » ouvre la liste de son site.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., lot vente-lot — Julien : « une vente avec 2 articles … relier à 2 numéros pour bien faire la compta ») La ligne d'un
  // lot montre les photos empilées et se déplie en ses articles : N° par identité, prix affiché, part du lot au prorata.
  { id: 'vente-lot-articles', date: '2026-12-29', titre: 'Un lot se déplie en ses articles', phrase: 'Chaque article : son N°, son prix, sa part du lot.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-lot-voir]' },
  // (29 déc., lot v18-repubvisuel — Julien : « la série a l'air buguée », « le design de la pause pue ») La série Republier du
  // panneau en une carte : la photo, la frise qui se remplit, « 3/6 », la prochaine dans m min s, les Faites avec leur prix.
  { id: 'serie-republier-carte', date: '2026-12-29', titre: 'Republier : la série en une carte', phrase: 'La photo, chaque étape, la prochaine et son compte à rebours.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (29 déc., lot ebay-achats — Julien : « eBay, ça doit être plus beau, en raccord avec VRM » ; « Retours, améliorer un peu le design »)
  { id: 'ebay-plus-beau', date: '2026-12-29', titre: 'L’espace eBay, redessiné', phrase: 'Vignettes, états en couleur douce, tout aligné.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'achats-retours-frise', date: '2026-12-29', titre: 'Retours : où en est chacun', phrase: 'Demandé, renvoyé, reçu, remboursé : en un coup d’œil.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-ru-pas]' },
  // (29 déc., lot kops-achats — Julien : « tout doit être parfait avec Kops ») L'état d'un achat Kops suit SON colis (n° de suivi lu
  // chez le transporteur, retrait prouvé ⇒ « À confirmer ») ; « Achat via Kops · <état> » sur ses e-mails ; sur Kops, le petit logo seul.
  // (29 déc., lot v18-statsdesign — Julien : « tu peux faire mieux en design, améliore tout ») Statistiques et Argent : cartes alignées,
  // grille discrète, bulle de valeur au survol ou au toucher, chargement en squelette ; aucun chiffre ni aucune règle changés.
  { id: 'stats-design-net', date: '2026-12-29', titre: 'Statistiques : des graphiques plus nets', phrase: 'Touche une courbe : la valeur exacte s’affiche au point.', tab: 'stats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'kops-achats-suivis', date: '2026-12-29', titre: 'Achats Kops : l’état suit le colis', phrase: 'Suivi par son numéro, et « via Kops » sur tes e-mails.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (29 déc., lot numero-auto — Julien : « la veste en jean n'a pas eu de numéro », « une vraie animation ») Chaque nouvel article
  // reçoit son N° (une vieille fiche en attente ne retient plus les annonces), et le N° donné tout seul se grave une fois.
  { id: 'numero-auto-frappe', date: '2026-12-29', titre: 'Chaque nouvel article reçoit son N°', phrase: 'Le N° donné par VRM se grave sous tes yeux.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-n-frappe]' },
  // (29 déc., v18-favauto — Julien : « tu envoies et tu appliques une réduction de 5 », « je veux qu'on puisse exclure des personnes ») Favoris automatiques.
  { id: 'favoris-auto-moins5', date: '2026-12-29', titre: 'Favoris : −5 % sans prix mini', phrase: 'Exclus un membre en tapant son pseudo.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (29 déc., lot notif-retraits — Julien : « c'est pareil pour les retraits », « des statistiques des retraits par jour ») Une notification
  // « Colis retiré — vu sur … » par achat retiré, et les retraits par jour en tête de Achats → Retirés.
  { id: 'notif-retraits', date: '2026-12-29', titre: 'Colis retiré : VRM dit où il l’a vu', phrase: 'Une notification par retrait, et les retraits par jour.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-rj]' },
  // (29 déc., revue vinted-annonces) Annonces : chaque site pas lu est nommé en pied ; un bénéfice sans commission connue le dit.
  { id: 'annonces-pas-lu-nomme', date: '2026-12-29', titre: 'Annonces : le site pas lu est nommé', phrase: 'Et un bénéfice eBay dit « avant frais ».', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., v18-stats — Julien : « dans les marques, j'aimerais bien pouvoir choisir ») Statistiques : choisir une marque, chaque carte dit sa période.
  { id: 'stats-dates', date: '2026-12-29', titre: 'Statistiques : choisis tes dates', phrase: 'Raccourcis ou du … au …, chaque carte suit.', tab: 'stats', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'stats-marque-choisie', date: '2026-12-29', titre: 'Statistiques : les chiffres d’une marque', phrase: 'Touche une marque : ventes, prix moyen, bénéfice.', tab: 'stats', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (29 déc., v18-ebay-seul — Julien : « Arrête de faire du lien entre eBay et Vinted ») Les écrans eBay ne montrent plus qu'eBay.
  { id: 'ebay-que-ebay', date: '2026-12-29', titre: 'eBay ne montre plus que eBay', phrase: 'Messages, annonces et ventes : eBay seul.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (29 déc., v18-robot-anim — Julien : « plus d'animation pour qu'on comprenne à toutes les actions ») ; le robot rassure.
  { id: 'actions-animees', date: '2026-12-29', titre: 'Chaque action se voit avancer', phrase: 'Étape, compte qui roule, coche à la fin.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., v18-securite) Connexion par QR : l'iPhone montre le lieu constaté et demande le code de l'ordinateur.
  { id: 'qr-connexion-code', date: '2026-12-29', titre: 'Connexion par QR : un code en plus', phrase: 'L’iPhone montre d’où vient la demande.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 déc., v18-ebay-ui — Julien : « Moche et pas pratique ») Vendre sur eBay : la catégorie en un toucher ; Annonces eBay sans débordement.
  { id: 'favoris-ecrits-vrm', date: '2026-12-29', titre: 'Favoris : trente messages écrits par VRM', phrase: 'Courts, relus, sans IA. Modifiables un par un.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'favoris-par-article-3-semaines', date: '2026-12-29', titre: 'Favoris : rien aux plus anciens', phrase: 'Plus de 3 semaines : jamais d’envoi automatique.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-vfi-etat]' },
  // (29 déc., photos-nettes-29dec) Julien : « les photos des articles que j'ai sont toutes floues » — chaque case prend la taille qu'il lui faut.
  { id: 'photos-nettes-partout', date: '2026-12-29', titre: 'Photos de tes articles nettes partout', phrase: 'Stock, annonces, fiches : la bonne taille pour chaque case.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ebay-categorie-un-toucher', date: '2026-12-29', titre: 'eBay : la catégorie en un toucher', phrase: 'Vendre sur eBay ouvre directement la liste.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'retiree-partout-ebay', date: '2026-12-28', titre: 'Vendu ailleurs : retiré d’eBay aussi', phrase: 'Vinted et eBay, avec l’état réel d’eBay.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'], cible: '[data-auto-carte="retirerEbay"]' },
  { id: 'ia-activite-reponses', date: '2026-12-28', titre: 'L’IA : chaque réponse aux acheteurs, en clair', phrase: 'L’acheteur, l’article, envoyée ou pas, et pourquoi.', tab: 'ia', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'], cible: '[data-ia18="activite"]' },
  { id: 'compta-recu-achats', date: '2026-12-28', titre: 'Comptabilité : des chiffres plus justes', phrase: 'Dates de réception lues seules, achats payés de l’année.', tab: 'argent_declarer', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'favoris-exclus-pseudo', date: '2026-12-28', titre: 'Favoris : exclure quelqu’un par son pseudo', phrase: 'Il ne reçoit plus ni message ni offre.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-exclus-favoris]' },
  { id: 'favoris-telephone-lisible', date: '2026-12-28', titre: 'Favoris sur iPhone : tout se lit', phrase: 'Un nombre par jour touché, l’envoi en attente dit pourquoi.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'lire-annonce-extension', date: '2026-12-28', titre: 'Photos et description relues par l’extension', phrase: 'Plus besoin d’ouvrir l’annonce sur Vinted.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'favoris-auto-continu', date: '2026-12-28', titre: 'Favoris automatiques : ça continue sans toi', phrase: 'Bloqué ? La raison et « en file », jamais « fait ».', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ia-reste-pareil', date: '2026-12-28', titre: 'L’IA : ce qui reste, dit pareil partout', phrase: '« 22 sur 25 restantes », réponses et annonces.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ventes-favoris-meme-acheteur', date: '2026-12-28', titre: 'Ventes par favori : même article, même acheteur', phrase: 'Pas lu ? « À vérifier », jamais compté.', tab: 'stats', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'repondre-aux-messages', date: '2026-12-28', titre: 'Répondre aux messages : un seul bouton', phrase: 'Chaque acheteur qui attend reçoit sa réponse, envoyée et relue.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'favoris-ca-part', date: '2026-12-28', titre: 'Favoris : tu sais si ça part', phrase: 'Prochain message, bilan sur l’iPhone, un message par acheteur.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (28 déc., lot v18-mcp) Brancher Claude sur son compte VRM, en lecture seule (Paramètres → Mon compte).
  { id: 'brancher-claude', date: '2026-12-28', titre: 'Demande tes chiffres à Claude', phrase: 'Branche Claude sur VRM, en lecture seule.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-claude]' },
  { id: 'extension-ne-bouge-plus', date: '2026-12-28', titre: 'Le panneau de l’extension ne bouge plus', phrase: 'Les boutons restent en place, même pendant une mise à jour.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'favoris-dernier-d-abord', date: '2026-12-28', titre: 'Favoris : le dernier arrivé part le premier', phrase: 'Un nouveau favori passe devant les plus anciens.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (28 déc., v18-ebay2) eBay contrôlé avant et après la publication : photos, caractéristiques, brouillons prêts, Vinted ≠ eBay.
  { id: 'ebay-controle-publication', date: '2026-12-28', titre: 'eBay : chaque photo comptée, avant et après', phrase: 'Brouillons prêts en un toucher ; Vinted et eBay comparés.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebay-prets]' },
  // (28 déc., v18-ebay) Vinted vers eBay et l'export ZIP : toutes les photos de l'article, plus la couverture seule.
  { id: 'ebay-toutes-photos', date: '2026-12-28', titre: 'Vers eBay : toutes les photos de l’article', phrase: 'Et l’export ZIP aussi ; le brouillon publié sort de la liste.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ext-tampon-bordereau', date: '2026-12-28', titre: 'L’extension tamponne tes bordereaux, retours compris', phrase: 'Comme l’app : ton N°, sinon le titre.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ventes-sans-bordereau', date: '2026-12-28', titre: 'Ventes : « pas encore de bordereau » dit en clair', phrase: 'Sur la ligne et dans la fiche, sans bouton inutile.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vn-pas-encore-bord]' },
  { id: 'courbes-points', date: '2026-12-28', titre: 'Graphiques plus simples : des points reliés', phrase: 'Vendu et reçu en courbe, les marques en camembert.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'argent-cote', date: '2026-12-28', titre: 'Argent : Vinted, eBay ou les deux', phrase: 'Les mêmes chiffres, pour un site ou les deux.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'], cible: '[data-arg-cote]' },
  { id: 'colis-mail-preuve', date: '2026-12-28', titre: 'Colis à retirer : l’e-mail de chaque preuve', phrase: 'Dans le détail, « Voir l’e-mail » ouvre celui qui le prouve.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., semaine-alignee) La courbe sous « Vendu cette semaine » montrait les 7 derniers jours : elle suit la semaine du chiffre.
  { id: 'chiffres-compte', date: '2026-12-28', titre: 'L’extension dit le compte de chaque chiffre', phrase: '« Ce compte » ou « Tous tes comptes », comme dans l’app.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (28 déc., robot-limites) Julien : « les informations transmises par le robot ne sont vraiment pas claires » — chaque attente dite, au calme.
  { id: 'robot-limites-claires', date: '2026-12-28', titre: 'Le robot dit chaque pause, au calme', phrase: 'Quelle limite, combien, et l’heure exacte de reprise.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'risque-plateformes', date: '2026-12-27', titre: 'Conditions de vente et confidentialité mises à jour', phrase: 'Le risque avec Vinted est dit, et accepté une fois.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'marque-invisible', date: '2026-12-27', titre: 'La marque invisible, montrée sur ta photo', phrase: 'Avant, après, et la preuve qu’elle est relue.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'publications-attente', date: '2026-12-27', titre: 'Publications en attente, compte par compte', phrase: 'Change le compte, l’heure, le prix ; rien ne part ailleurs.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'], cible: '[data-pub-menu]' },
  { id: 'extension-simple', date: '2026-12-27', titre: 'L’extension, plus simple à comprendre', phrase: '« Chercher » trouve tout ; « ? » explique la page.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ia-claire', date: '2026-12-27', titre: 'L’IA : tout ce qu’elle fait, d’un coup d’œil', phrase: 'Ce qui part, ce qui t’attend, ce qui reste ce mois-ci.', tab: 'ia', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'achats-retours-litiges', date: '2026-12-27', titre: 'Retours et litiges : un seul onglet', phrase: 'Une carte par commande, son étape et sa date limite.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'admin-animations', date: '2026-12-27', titre: 'Administration : toutes les animations', phrase: 'Celles du début, dans l’ordre, à rejouer sans rien changer.', tab: 'administration', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  { id: 'favoris-barre', date: '2026-12-27', titre: 'Favoris automatiques : où ça en est', phrase: 'Envoyés, à venir, écartés ; ou pourquoi c’est arrêté.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'achats-outil-notif', date: '2026-12-27', titre: 'Kops : une notification par série d’achats', phrase: 'Et chaque achat capté s’allume jusqu’à ce que tu le voies.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'ext-panneau-leger', date: '2026-12-27', titre: 'Extension : Vinted ne se fige plus', phrase: 'Panneau plus léger, et la vraie raison quand ça s’arrête.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'etat-son-choix', date: '2026-12-27', titre: 'L’état de tes articles : c’est toi qui décides', phrase: 'Normal, critique, ou toujours le même. Avant de lancer l’IA.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'kops-prix-annulees', date: '2026-12-27', titre: 'Kops : les prix et les annulées, lus seuls', phrase: 'Ouvre Kops, n’importe quelle page : tes achats suivent.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'favori-parti-notif', date: '2026-12-27', titre: 'Favoris : une notification à chaque message parti', phrase: 'La personne, l’article et l’offre. Se coupe dans Notifications.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'cases-achats-ventes', date: '2026-12-27', titre: 'Retirés, litiges, annulés : chacun son onglet', phrase: 'Achats et Ventes, dans VRM comme dans l’extension.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'favoris-ton-style', date: '2026-12-27', titre: 'Messages aux favoris : choisis le ton', phrase: 'Tu ou vous, court ou non, avec ou sans offre.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'achats-tous-onglets', date: '2026-12-27', titre: 'Achats : tout, en livraison, à confirmer, annulés', phrase: 'Dans l’application et dans l’extension.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'favoris-automatiques', date: '2026-12-27', titre: 'Favoris automatiques en tête de page', phrase: 'Tu vois chaque message parti, et son texte.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ext-toutes-conversations', date: '2026-12-27', titre: 'Extension : toutes tes conversations', phrase: '100 d’un coup, puis « Voir plus » jusqu’au bout.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ia-messages-extension', date: '2026-12-27', titre: 'L’IA répond : tu l’allumes, tu le vois', phrase: 'Un interrupteur dans Messages, l’heure de sa réponse.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  { id: 'ia-journal', date: '2026-12-27', titre: 'Tu vois tout ce que l’IA fait', phrase: 'Ce qu’elle lit, ce qu’elle écrit, ce qui part.', tab: 'ia', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ext-messages-recents', date: '2026-12-27', titre: 'Extension : tes derniers messages d’abord', phrase: 'Codes de retrait, reçus d’achat et vrais totaux aussi.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'favoris-ia-claire', date: '2026-12-27', titre: 'Favoris : tu vois ce que l’IA écrit', phrase: 'Un exemple avant d’envoyer, rien à écrire toi-même.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'retours-extension', date: '2026-12-27', titre: 'Extension : tes bordereaux de retour', phrase: 'Achats, Retours : date limite, et Imprimer le bordereau.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'retours-onglet', date: '2026-12-27', titre: 'Achats : un onglet pour les retours', phrase: 'Bordereaux à imprimer, et une carte plus claire.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'meuble-dessine', date: '2026-12-27', titre: 'Stock : ton meuble est dessiné', phrase: 'Planches, cases vides, N° ; ses règles juste dessous.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-mv-regles]' },
  { id: 'relier-fige', date: '2026-12-26', titre: 'Relier : un toucher, puis le suivant', phrase: 'Achat, annonce, vente et bénéfice. Figé dans le temps.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'parametres-refaits', date: '2026-12-26', titre: 'Paramètres refaits : l’état d’abord', phrase: 'Vue générale, réglages côte à côte, explications sous « ? ».', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stock-tableau', date: '2026-12-26', titre: 'Stock : articles, places et tailles en graphiques', phrase: 'Touche un nombre : il filtre.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ro-stock]' },
  { id: 'favoris-chiffres', date: '2026-12-26', titre: 'Favoris : par jour et les plus aimés', phrase: 'Au-dessus de la liste, sur les mêmes personnes.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-ro-favoris]' },
  { id: 'telephone-refonte', date: '2026-12-26', titre: 'Annonces et Ventes refaites sur téléphone', phrase: 'Une ligne en haut, une carte par article, plus d’articles visibles.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'communaute-classement-carre', date: '2026-12-26', titre: 'Classement vendeurs et acheteurs, carte refaite', phrase: 'Six catégories, un podium, ton point au hasard dans ta ville.', tab: 'communaute', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (26 déc., robot-parle-vrai) Julien : « il dit beaucoup de la merde, le petit robot » — une porte unique (src/robot/parole.js).
  { id: 'robot-parle-moins', date: '2026-12-26', titre: 'Le robot parle moins, et juste', phrase: 'Une vraie nouvelle ou un geste. Le reste : « Ce que je vois ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-robot-ia-zone]' },
  { id: 'modifier-tiroir', date: '2026-12-26', titre: 'Modifier : tout dans un volet à droite', phrase: 'Photos, titre, prix, taille, couleur. À l’ordinateur.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'panneau-annonces-grille', date: '2026-12-26', titre: 'Panneau : tes annonces en grandes cartes', phrase: 'Photo, vues, favoris, et les actions en bas. Extension 5.805.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'republier-fenetre', date: '2026-12-26', titre: 'Republier : tous les réglages dans une fenêtre', phrase: 'Photo en grand, prix en euros, reprise seule. Extension 5.805.', tab: 'republier', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'messages-vinted-relus', date: '2026-12-26', titre: 'Tes messages Vinted se relisent', phrase: 'Nouvelle messagerie comprise. Extension 5.805 à installer.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'aujourdhui-courbe-semaine', date: '2026-12-24', titre: 'La courbe suit la semaine, lundi à dimanche', phrase: 'Les mêmes jours que « Vendu cette semaine ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v4-courbe-jours]' },
  // (24 déc., aujourdhui-finitions) Capture de Julien : « −59 % » sans repère, « 2 447 € » à côté de « 0,00 € », la courbe muette.
  { id: 'aujourdhui-chiffres-clairs', date: '2026-12-24', titre: 'Aujourd’hui : chaque chiffre dit sa source', phrase: 'Écart vs semaine passée, valeur du jour sur la courbe.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v4-journee]' },
  // (24 déc., propositions-101) bon colis en deux scans, jumelle et même acheteur, ventes relues avant impression, offres sur deux sites, enchère eBay, prix à vérifier.
  { id: 'bon-colis-deux-scans', date: '2026-12-24', titre: 'Le bon colis en deux scans', phrase: 'N° du carton, puis bordereau : OUI ou STOP.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'envoi-jumelle-meme-acheteur', date: '2026-12-24', titre: 'Article identique ou même acheteur, c’est dit', phrase: 'Sur la ligne de l’envoi, avant d’emballer.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-envoi-alerte]' },
  { id: 'impression-relue', date: '2026-12-24', titre: 'Ventes relues juste avant d’imprimer', phrase: 'Une vente annulée entre-temps sort du PDF.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'offres-deux-sites', date: '2026-12-24', titre: 'Une offre sur deux sites : l’autre en garde', phrase: 'Accepter l’une éteint « Accepter » sur l’autre.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted', 'vestiaire'] },
  { id: 'enchere-ebay-offres', date: '2026-12-24', titre: 'Enchère eBay en cours : offre Vinted signalée', phrase: 'Accepter serait une double vente : c’est dit.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'prix-a-verifier', date: '2026-12-24', titre: 'Prix baissé par erreur ? Remets-le', phrase: 'Sous ton mini, ×10 ou à perte : un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-pav]' },
  // (24 déc., etiquetage-design) Le N° se tape là où il est (plus de feuille), sans zoom à l'iPhone.
  { id: 'numero-en-place', date: '2026-12-24', titre: 'Touche un N°, tape le nouveau', phrase: 'Il change sur place, sans fenêtre.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'ebay'], cible: '[data-ar-emplacement]' },
  // (24 déc. soir, design-restes) Achats : un seul choix de compte (la rangée Plateformes · Comptes), comme Ventes et Annonces.
  { id: 'achats-un-choix-compte', date: '2026-12-24', titre: 'Achats : un seul choix de compte', phrase: 'Comptes, en haut, comme dans Ventes.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fsc-ouvrir="comptes"]' },
  // (24 déc., etiquetage-depart) Un N° pour chaque article, neuf modèles au choix, modifiable au toucher (src/etiquetage/modeles.js).
  { id: 'etiquetage-modeles', date: '2026-12-24', titre: 'Un N° pour chaque article, à ton modèle', phrase: 'Neuf modèles ; touche un N° pour le changer.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-ar-emplacement]' },
  // (24 déc., litiges-sites) Julien : « pour les ventes ET les achats, un côté litiges, dans chaque plateforme » ; « sur Kops, les bordereaux des retours ».
  { id: 'litiges-par-site', date: '2026-12-24', titre: 'Retours et litiges dans chaque site', phrase: 'Ventes et Achats : date limite, geste, bordereau.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-lsi]' },
  // (24 déc., barre-sites) Julien : « comme sur iPhone, des pastilles rouges avec un 1 » ; la surbrillance tient le temps de la visite.
  { id: 'pastilles-nouveautes', date: '2026-12-24', titre: 'Pastilles rouges : ce qui est nouveau', phrase: 'Touche l’onglet : tout le nouveau brille.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-nav-nouveaux]' },
  // (24 déc., barre-sites) Julien : « un onglet Vinted en bas ; ça remplace les onglets ; en haut à gauche on revient ». Rien de mélangé.
  { id: 'barre-par-site', date: '2026-12-24', titre: 'Un onglet par site en bas', phrase: 'Touche Vinted : ses onglets à lui. ‹ pour revenir.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-n1-site], [data-lat-pli]' },
  // (24 déc., adistance-999 — Julien : « Ah oui, bien sûr, ouais, on fait ça, hein. ») L'app réduite de 9,99 € Vinted garde « À distance ».
  { id: 'a-distance-999-app', date: '2026-12-24', titre: 'À 9,99 €, pilote depuis ton téléphone', phrase: 'Réponds, tranche une offre, republie, mets en pause.', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., propositions 201-212) « Ne pas toucher » sur la fiche ; réservée / offre en attente jamais cochée ; eBay : pas de baisse pendant une offre.
  // (24 déc., train app 7 pour le train ext 19) Au-delà de 300 conversations par compte : l'archive (src/messages/archiveBoite.js).
  // (24 déc., design-captures) revues 1, 2, 4 et Samsung regardées sur capture : tableau de Ventes qui tient, anneau « ≈ » lisible, cibles de 44 px.
  // (24 déc., ebay-finitions3) Prix mini au premier article, remise en vente à un autre prix (plancher relu au serveur), eBay.be/.nl/.at/.ie.
  { id: 'ebay-prix-mini-europe', date: '2026-12-24', titre: 'eBay : ton prix mini, et 4 pays', phrase: 'Remets en vente à un autre prix, gardé.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'design-captures-nets', date: '2026-12-24', titre: 'Tableau des ventes plus net', phrase: '« Imprimer » se lit en entier, rien ne se touche.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'conversations-anciennes', date: '2026-12-24', titre: 'Tes conversations les plus anciennes aussi', phrase: 'Au-delà de 300 par compte, rien n’est perdu.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'ne-pas-toucher', date: '2026-12-24', titre: '« Ne pas toucher » : article protégé', phrase: 'Aucune baisse, offre auto ni republication sur lui.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., publier-masse) Julien : « je mets mes 150 photos… l'IA fait toutes mes annonces… tout est gardé dans VRM ».
  { id: 'publier-masse', date: '2026-12-24', titre: 'Publier en masse, tout est gardé', phrase: 'Photos, articles, annonces, en ligne : reprends où tu étais.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-n-plus]' },
  { id: 'modeles-annonce', date: '2026-12-24', titre: 'Mes modèles d’annonce pour l’IA', phrase: 'Ton titre, ta description, tes mentions : l’IA les suit.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-n-plus]' },
  // (24 déc., arrivee-client) 78 « Préviens-moi quand Leboncoin / Vestiaire ouvre », 97 la lettre des nouveautés (opt-in), 77 la photo dans la notification de vente.
  { id: 'previens-ouverture-sites', date: '2026-12-24', titre: 'Prévenu le jour où Leboncoin ouvre', phrase: 'Mes sites → Préviens-moi : un seul e-mail, le jour J.', tab: 'messites', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-previens-court]' },
  { id: 'lettre-nouveautes-mois', date: '2026-12-24', titre: 'La lettre des nouveautés, si tu veux', phrase: 'Une fois par mois, à allumer dans Réglages.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-lettre-mois]' },
  { id: 'vente-notif-photo', date: '2026-12-24', titre: 'La photo de l’article dans la notification', phrase: 'Tu vois d’un coup d’œil quel article est parti.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., support-24dec) Propositions 55-59, 75, 100 : src/composants/SupportPlus.jsx, api/_lib/support-plus.js, api/_lib/boite-idees.js.
  { id: 'support-mes-demandes', date: '2026-12-24', titre: 'La réponse du support, dans VRM', phrase: 'Paramètres → Aide → Obtenir de l’aide → Mes demandes, avec le délai annoncé.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-mes-demandes]' },
  { id: 'support-acces-lecture', date: '2026-12-24', titre: 'Ouvre au support 30 min en lecture', phrase: 'Rien n’est modifié, chaque consultation est notée.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-acces-support]' },
  { id: 'boite-idees', date: '2026-12-24', titre: 'Boîte à idées : propose et vote', phrase: 'Les idées les plus votées passent en tête.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-boite-idees]' },
  // (24 déc., lot comptes-confiance) import reconnu par l'annonce, e-mail de connexion, pannes, économiseur de données.
  { id: 'import-annonce-reconnue', date: '2026-12-24', titre: 'Ton tableur complète tes prix d’achat', phrase: 'Reconnu par le lien ou le n° d’annonce.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'changer-email-connexion', date: '2026-12-24', titre: 'Change ton e-mail de connexion', phrase: 'Confirmé par un lien à la nouvelle adresse.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-id="email"]' },
  { id: 'prevenu-des-pannes', date: '2026-12-24', titre: 'Sois prévenu des pannes', phrase: 'Un e-mail au début et à la fin.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-statut-abo]' },
  { id: 'economiseur-donnees', date: '2026-12-24', titre: 'L’économiseur de données respecté', phrase: 'Photos plus légères, rien de chargé d’avance.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., Julien : « Toutes les offres ») l'essai de 3 jours sans carte vaut pour 9,99, 19,99 et 24,99 € (`PLANS_ESSAI`).
  { id: 'essai-toutes-offres', date: '2026-12-24', titre: '3 jours gratuits sur chaque offre', phrase: 'Sans carte, une fois par compte.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-abonnement]' },
  // (24 déc., proposition 98 — Julien : « Oui, fais-le ») Les abonnés du lancement gardent leur prix à vie (api/_lib/prix-garanti.js).
  { id: 'prix-garanti-vie', date: '2026-12-24', titre: 'Ton prix garanti à vie', phrase: 'Tant que tu restes abonné, sans interruption.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., propositions 60, 61, 62, 65, 81, 84 — Julien : « fais tout ») L'offre du dessus essayée 3 jours, une fois ; l'offre du dessous en résiliant ; l'annuel après deux mois ; la mention TVA.
  { id: 'essayer-offre-dessus', date: '2026-12-24', titre: 'Essaie l’offre du dessus 3 jours', phrase: 'Une fois, sans rien payer de plus.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-abonnement]' },
  // (24 déc., Julien : « 2 offres à 10 € et 2 offres à 19,99 €, une pour Vinted et une pour eBay ») les deux versions de chaque prix.
  { id: 'offres-par-site', date: '2026-12-24', titre: 'Chaque offre en version Vinted ou eBay', phrase: 'Ton site se choisit au paiement.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-abonnement]' },
  // (24 déc., essentiel-extension) Julien : « 9,99 € = l'extension seule » ; « eBay garde l'app ». src/abonnement/porteApp.js.
  { id: 'essentiel-extension-seule', date: '2026-12-24', titre: 'À 9,99 €, ton VRM est dans l’extension', phrase: 'Passe à 19,99 € pour l’app complète.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., ia-offertes-chrome) Julien : « l'IA de Chrome, elle peut [l']utiliser pour les 10 annonces gratuites ». 9,99 € : l'IA de
  // Chrome crée les 10 annonces offertes (même compteur que l'IA en ligne) ; sans Chrome, l'IA en ligne. src/abonnement/porteIaOffertes.js.
  { id: 'ia-offertes-chrome', date: '2026-12-24', titre: 'Tes 10 annonces IA offertes, aussi sur Chrome', phrase: 'Starter : l’IA de Chrome écrit tes annonces offertes.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., passage-1999) Julien : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
  { id: 'passage-calculs-robot', date: '2026-12-24', titre: 'Passage à Pro : tout recalculé', phrase: 'Le robot refait tes chiffres, étape par étape.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., fin-essai) La veille ou le jour de la fin de l'essai : SES ventes faites pendant l'essai (src/abonnement/finEssaiIle.js).
  { id: 'fin-essai-ventes', date: '2026-12-24', titre: 'Tes ventes pendant l’essai, avant la fin', phrase: 'La veille ou le jour de la fin, une fois.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., createur-kit) Julien : « que mon pote puisse comprendre absolument tout ». « J'ai un code » au paiement (créateur ou parrain).
  { id: 'code-au-paiement', date: '2026-12-24', titre: 'J’ai un code, aussi au paiement', phrase: 'Code créateur ou de parrainage, vérifié avant de payer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., ia-prix-propose) Julien : « l'IA choisit le prix et après ça demande confirmation, juste avant de publier ».
  { id: 'ia-prix-propose', date: '2026-12-24', titre: 'Le prix choisi pour toi, confirmé', phrase: 'Juste avant de publier : Publier ou Changer le prix.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., favoris-ia) Julien : « à 19,99 l'IA booste les messages aux favoris ; à 9,99 c'est une template ». src/favorisIa.js
  { id: 'favoris-ia', date: '2026-12-24', titre: 'Messages aux favoris écrits par l’IA', phrase: 'Pro : un message pour chaque favori, dans ton ton.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fpm-ia]' },
  // (24 déc., ebay-p0-24dec) Les 18 finitions P0 d'eBay : N° et SKU au premier article, état exigé, pays et langue du site, devise.
  { id: 'ebay-p0-justesse', date: '2026-12-24', titre: 'eBay : chaque annonce juste', phrase: 'Son N°, son état, ton pays, ta devise.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., ebay-finitions2) Julien a validé toutes les finitions eBay : la carte d'offre dit le prix de l'annonce, l'écart, les évaluations ; puces de contre-offre, un mot.
  { id: 'ebay-offres-claires', date: '2026-12-24', titre: 'eBay : des offres plus claires', phrase: 'Prix de l’annonce, écart, contre-offre en un toucher.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., lot ebay-europe-24dec) Julien a validé les propositions 67 à 70 : src/ebay/VigilanceEbay.jsx, GpsrEbay.jsx, fraisHorsVente.js.
  { id: 'ebay-retiree-par-ebay', date: '2026-12-24', titre: 'Prévenu quand eBay retire une annonce', phrase: 'La raison et quoi faire, dans Ma journée.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-journee-ebay-vigilance="retirees"]' },
  { id: 'ebay-avis-repondre', date: '2026-12-24', titre: 'Répondre à une évaluation eBay négative', phrase: 'Signalée dans Ma journée ; ta réponse, sur ton toucher.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-journee-ebay-vigilance="avis"]' },
  { id: 'ebay-gpsr-marque', date: '2026-12-24', titre: 'Sécurité des produits eBay, par marque', phrase: 'Fabricant et responsable UE, tapés une fois.', tab: 'annonces', pour: 'pro', mode: 'tous', sites: ['ebay'], cible: '[data-ebay-gpsr]' },
  { id: 'ebay-frais-hors-vente', date: '2026-12-24', titre: 'Frais eBay hors vente dans le bénéfice', phrase: 'Boutique, insertion, publicité : lus chez eBay.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebc-frais-hors-vente]' },
  // (24 déc., ebay-quota) « Tout va bien ? » dit le quota eBay de tout VRM et « en direct » ; relectures espacées près du plafond.
  { id: 'ebay-quota-tout-va-bien', date: '2026-12-24', titre: 'Le quota eBay dans « Tout va bien ? »', phrase: 'Et l’état « en direct » de tes comptes.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., ebay-litiges) « Répondre » ouvre le retour / le litige DANS VRM ; litige de paiement accepté sans pièce ; « Ventes eBay en
  // direct » proposé à la connexion ; transporteur ajouté et pays exclus dans « Livraison ».
  { id: 'ebay-litiges-dans-vrm', date: '2026-12-24', titre: 'eBay : retours et litiges réglés dans VRM', phrase: 'Accepter, rembourser, contester, sans ouvrir eBay.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-livraison-pays', date: '2026-12-24', titre: 'eBay : ajoute un transporteur, exclus des pays', phrase: 'Réglages de vente → Livraison, l’acheteur paie le port.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., propositions 27 et 29) L'onglet eBay : UNE bande de chiffres en haut, la même dans chaque partie (src/ebay/BandeEbay.jsx).
  { id: 'ebay-bande-chiffres', date: '2026-12-24', titre: 'eBay : tes chiffres en une bande', phrase: 'En ligne, à envoyer, offres, ventes du mois.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebe-bande]' },
  // (24 déc., ebay-traduction) L'écran eBay et les messages de la route eBay dans les cinq langues (src/ecrans/Ebay.jsx, api/_lib/ebay-textes.js).
  { id: 'ebay-dans-ta-langue', date: '2026-12-24', titre: 'eBay entièrement dans ta langue', phrase: 'Écrans et messages d’eBay traduits, partout en Europe.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., proposition 51) Le premier résultat lit aussi eBay : annonces, à expédier, offres, N° (src/premierResultat/regle.js).
  { id: 'premier-resultat-ebay', date: '2026-12-24', titre: 'Ton premier résultat, aussi sur eBay', phrase: 'Annonces, ventes à expédier, offres et N°, dès l’import.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (24 déc., ebay-ouvert) Décision de Julien « Oui, ouvre eBay » : eBay ouvert à tous les clients (PLATEFORMES_POUR_TOUS).
  { id: 'ebay-ouvert-tous', date: '2026-12-24', titre: 'eBay est ouvert : relie ton compte', phrase: 'Annonces, ventes et étiquettes prépayées, à côté de Vinted.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., compta-restes) Restes des lots compta-juste et constats : pertes de l'année, destination au livre de police, argent qui
  // attend, offres refusées puis vendu moins cher (178), ACRE dans Déclarer, abonnements datés dans l'export, affaire perso eBay/Leboncoin.
  { id: 'compta-restes', date: '2026-12-24', titre: 'Pertes, argent qui attend, offres refusées', phrase: 'Et l’ACRE dans Déclarer, abonnements datés à l’export.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-argcd-attente]' },
  // (24 déc., compta-juste-2) Propositions 151, 160, 164 (fiche de l'article), 154, 157, 162, 163, 165 (Argent).
  { id: 'compta-article', date: '2026-12-24', titre: 'Sortie sans vente, douane, historique du prix', phrase: 'Dans la fiche : perte nommée, coût de revient, revenir à l’ancien prix.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-compta-article]' },
  { id: 'compta-juste-2', date: '2026-12-24', titre: 'Charges face aux 71 %, retours en euros', phrase: 'Tarifs datés, ventes personnelles hors CA, porte-monnaie hors relevé.', tab: 'compta', pour: 'pro', mode: 'tous', sites: ['tous'], cible: '[data-abattement]' },
  // (24 déc., compta-juste) Propositions 152, 153, 155, 156, 158 : date de début, ACRE datée, taux par mois, prorata, ventes UE.
  { id: 'acre-datee', date: '2026-12-24', titre: 'ACRE : fin datée, taux qui remonte seul', phrase: 'Ta date de début décide ; les mois passés gardent leur taux.', tab: 'compta', pour: 'pro', mode: 'tous', sites: ['tous'], cible: '[data-micro-debut]' },
  { id: 'seuils-premiere-annee-ue', date: '2026-12-24', titre: 'Seuils de la première année et ventes UE', phrase: 'Plafond au prorata, TVA ramenée à l’année, seuil de 10 000 €.', tab: 'compta', pour: 'pro', mode: 'tous', sites: ['tous'] },
  // (24 déc., constats-decisions) Propositions 168 à 183 validées par Julien : des constats, jamais un conseil. src/argent/ConstatsArgent.jsx
  { id: 'constats-decisions', date: '2026-12-24', titre: 'Argent : quinze constats pour décider', phrase: 'Achats par mois, budget, point mort, baisses, stock par modèle.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-argcd]' },
  // (24 déc., tresorerie-cas-24dec) src/TresorerieCas.jsx : 30 jours en trois lignes, frais par compte, prix mini franchi, espèces, attestation de CA, CFE, stock.
  { id: 'tresorerie-cas-micro', date: '2026-12-24', titre: 'Trésorerie, espèces, attestation de CA', phrase: 'Les 30 jours en trois lignes, CFE et variation du stock.', tab: 'argent_declarer', pour: 'pro', mode: 'tous', sites: ['tous'], cible: '[data-tc-repli]' },
  // (22 déc., accueil-iphone) Gestes à une main : sur la fiche d'un article au téléphone, le geste du moment et « ⋯ » descendent en bas.
  { id: 'ebay-observateurs-pas-vues', date: '2026-12-24', titre: 'eBay : observateurs, jamais comptés en vues', phrase: 'eBay ne donne pas les vues dans sa liste.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'compte-bloque-republier-ailleurs', date: '2026-12-24', titre: 'Compte bloqué : republier sur un autre compte', phrase: 'Mêmes N°, mêmes photos, sur ton autre compte Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'kops-compte-unique', date: '2026-12-24', titre: 'Kops : un compte Vinted, un compte VRM', phrase: 'Un compte relié ailleurs est dit, jamais rangé ici.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-deja-relie]' },
  { id: 'ecran-accueil-installer', date: '2026-12-24', titre: 'VRM sur ton écran d’accueil', phrase: 'iPhone, Android ou ordinateur : le bon geste, dessiné.', tab: 'premierspas', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'republier-stagnantes', date: '2026-12-24', titre: 'Republier en un clic ce qui stagne', phrase: 'Ancienneté, vues et favoris lus ; tu confirmes.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-stagnantes]' },
  { id: 'nouveau-bien-entoure', date: '2026-12-24', titre: 'Ce qui est nouveau, bien entouré', phrase: 'Un contour net et une pastille « Nouveau », partout.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'onglet-actif-capsule', date: '2026-12-24', titre: 'Tu vois où tu es', phrase: 'L’onglet ouvert est posé sur une capsule.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'barre-libelles-11px', date: '2026-12-24', titre: 'Barre du bas plus lisible', phrase: 'Les noms des onglets sont plus grands.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'messages-tous-comptes', date: '2026-12-24', titre: 'Messages : chaque compte, toutes ses conversations', phrase: 'Les plus récentes d’abord, puis « Voir plus ».', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'aide-onglets', date: '2026-12-24', titre: 'Un « ? » à côté du titre', phrase: 'L’aide de l’écran, en un toucher.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v3-aide]' },
  { id: 'stats-courbe-12mois', date: '2026-12-24', titre: 'Statistiques : courbe et « 12 mois »', phrase: 'Le vendu pas à pas, sur 12 mois glissants aussi.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stats-tous-sites', date: '2026-12-24', titre: 'Chiffres de tous tes sites réunis', phrase: 'En ligne, vues, comptes et marques : quatre sites.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] },
  { id: 'declarer-guide', date: '2026-12-24', titre: 'Déclarer : un guide pas à pas', phrase: 'Le montant, ce qui manque, les cotisations, où, « J’ai déclaré ».', tab: 'argent_declarer', pour: 'pro', mode: 'tous', sites: ['tous'], cible: '[data-dg]' },
  { id: 'montant-a-envoyer', date: '2026-12-24', titre: 'Le montant de ce qui reste à envoyer', phrase: 'À envoyer · 18 · 612 € : la somme des articles à expédier.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vq-montant-texte]' },
  { id: 'vitrine-cinq-langues', date: '2026-12-24', titre: 'VRM présenté en cinq langues', phrase: 'vrm.center/en, /es, /it, /de ; CGV et confidentialité traduites.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'combien-je-touche', date: '2026-12-24', titre: 'Combien je touche vraiment ? Une page', phrase: 'Frais officiels cités, sans compte : vrm.center/combien-je-touche.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'vrm-ou-autre-outil', date: '2026-12-24', titre: 'VRM ou un autre outil ? Les faits', phrase: 'Ce que VRM fait et ne fait pas : vrm.center/vrm-ou-autre-outil.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'kit-createur-public', date: '2026-12-24', titre: 'Le kit créateur à télécharger', phrase: 'Logos, images et textes prêts : vrm.center/kit-createur.', tab: 'parrainage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'codes-par-video', date: '2026-12-24', titre: 'Créateurs : un code par vidéo', phrase: 'Sur ta page partenaire, les clics et inscrits de chaque code.', tab: 'parrainage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'bordereau-modele-transporteur', date: '2026-12-24', titre: 'Le bordereau arrive à l’image du transporteur', phrase: 'Mondial Relay, Chronopost, UPS… données masquées.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-arrivee-id]' },
  // (24 déc., ext. 5.802 `stagpanneau` `numtuile` `imagesgardees`) Julien : « un bouton republier en un clic dans l'extension pour
  // remonter les annonces qui stagnent » ; le N° sur chaque tuile ; la grille ne clignote plus quand on la touche.
  { id: 'ext-stagnantes-panneau', date: '2026-12-24', titre: 'Republier tes annonces qui stagnent', phrase: 'Dans l’extension, en un toucher, puis ton « Lancer ».', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., ext. 5.800 `bienvenueinstall` `pagedesinstall`) Chrome Web Store : la connexion s'ouvre seule à l'installation,
  // une page à la désinstallation ; l'accord pour la session Vinted dit ce qui part, où, et rien avant SON accord.
  { id: 'ext-installation-claire', date: '2026-12-24', titre: 'L’extension s’installe et se connecte seule', phrase: 'Ta session Vinted part seulement après ton accord.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (24 déc., ext. 5.800 `voircommeext`) Julien : « un mode gratuit, 9,99, 19,99 et 24,99 […] que sur mon compte administrateur » —
  // le même « Voir comme » que l'app, dans le panneau de l'extension ; le serveur décide.
  { id: 'voir-comme-extension', date: '2026-12-24', titre: 'Voir comme un client, dans l’extension', phrase: 'Gratuit ou payant : le panneau d’un client, sans rien changer.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  { id: 'notifs-menu', date: '2026-12-23', titre: 'Tes notifications non lues, sur le Menu', phrase: 'Le nombre sur la grille, le centre en tête du Menu.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'etiquetage-vendeur', date: '2026-12-23', titre: 'Ton propre N° reconnu et imprimé', phrase: 'Titre, description ou photo. Avec Starter, dans l’extension.', tab: 'etiquetage', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-etq-imprimer-n]' },
  { id: 'ebay-demarrage-3-etapes', date: '2026-12-23', titre: 'eBay : bien démarrer en 3 étapes', phrase: 'Toutes tes annonces importées, même au-delà de 1 000.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-tout-en-direct', date: '2026-12-23', titre: 'eBay : tout arrive en quelques secondes', phrase: 'Messages, offres, retours, litiges, avis.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-video-photos', date: '2026-12-23', titre: 'Une vidéo eBay faite avec tes photos', phrase: 'Annonce eBay → Vidéo → Faire avec les photos.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-questions-frequentes', date: '2026-12-23', titre: 'Questions fréquentes dans l’annonce eBay', phrase: 'Tirées des questions reçues, sur ton toucher.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-soldes-weekend', date: '2026-12-23', titre: 'Soldes eBay ce week-end, sur tout', phrase: 'Ton prix mini n’est jamais franchi.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-enchere-depart-bas', date: '2026-12-23', titre: 'Enchère à départ bas, réserve au prix mini', phrase: 'Jamais vendu sous ton prix mini.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-vers-vinted', date: '2026-12-23', titre: 'Une annonce eBay publiée sur Vinted', phrase: 'Même article, même N° : vendu ici, retiré là.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-publier-ia', date: '2026-12-23', titre: 'eBay : l’IA remplit ton annonce', phrase: 'Catégorie, état, titre, description, caractéristiques ; tu vérifies.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-epia-porte]' },
  { id: 'article-pilote-prix', date: '2026-12-23', titre: 'Le prix : VRM te demande ton accord', phrase: 'Oui ou Changer ; ta saisie n’est jamais réécrite.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-na-creer="annonces"]' },
  { id: 'argent-analyses', date: '2026-12-23', titre: 'Argent : panier moyen, stock et rotation', phrase: 'Une carte par question, avec son graphique.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-argan]' },
  { id: 'ebay-retour-revendre', date: '2026-12-23', titre: 'Un retour eBay remis en vente', phrase: 'Reçu et vérifié : il repart sous son N°.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-bordereaux-suite', date: '2026-12-23', titre: 'Étiquettes eBay ouvertes à la suite', phrase: 'Une par toucher, ou toutes sur eBay.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-vn-ebay-etiquettes]' },
  { id: 'ebay-surveiller', date: '2026-12-23', titre: 'eBay : quoi faire pour ton compte', phrase: 'Chaque mesure d’eBay, son état et le geste.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-delai-envoi', date: '2026-12-23', titre: 'eBay : prévenu avant la date d’envoi', phrase: 'Une notification à 24 h, puis à 4 h.', tab: 'colis', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-prevues-serveur', date: '2026-12-23', titre: 'Annonces eBay prévues, publiées app fermée', phrase: 'Une notification quand elle est en ligne, ou pourquoi pas.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-programmer', date: '2026-12-23', titre: 'Programmer une annonce eBay', phrase: 'Maintenant ou tel jour, telle heure.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-numero-auto', date: '2026-12-23', titre: 'Un N° pour chaque annonce eBay', phrase: 'Repris par le filigrane, sinon un nouveau.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-pays', date: '2026-12-23', titre: 'Tes ventes eBay par pays', phrase: 'Combien de ventes, combien reçu, par pays.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-gerer', date: '2026-12-23', titre: 'eBay : tout gérer au même endroit', phrase: 'Offres, refus au prix mini, suivis, boutique, journal.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-europe-pays', date: '2026-12-23', titre: 'eBay Europe : un prix par pays', phrase: 'Ta règle par pays ; eBay.co.uk en livres.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-hors-ue', date: '2026-12-23', titre: 'Envoi hors Union européenne expliqué', phrase: 'Les papiers, étape par étape, sur la vente.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'proteger-prix', date: '2026-12-23', titre: 'Protège tes prix à ta façon', phrase: 'Une règle générale, ou un prix mini.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-id="proteger-prix"]' },
  { id: 'publier-deux-sites', date: '2026-12-23', titre: 'Publier sur Vinted et eBay ensemble', phrase: 'Deux colonnes ; chaque site part de son côté.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'nouveau-tous-appareils', date: '2026-12-23', titre: 'Le nouveau surligné, sur tous tes appareils', phrase: 'Vu sur le téléphone, éteint sur l’ordinateur.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-nav-nouveaux]' },
  { id: 'changer-offre-soi-meme', date: '2026-12-23', titre: 'Changer d’offre toi-même', phrase: 'Monter tout de suite ; descendre à la fin du mois.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-abonnement]' },
  { id: 'ecrire-vrm-capture', date: '2026-12-23', titre: 'Écrire à VRM, avec une capture', phrase: 'Touche « ? », puis « Écrire à VRM ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'annonces-petites-cartes', date: '2026-12-23', titre: 'Tes annonces en petites cartes séparées', phrase: 'Favoris en filtre ; la sélection dit ce qu’elle laisse.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ad-puce="avecfav"]' },
  { id: 'essentiel-ia-offertes', date: '2026-12-23', titre: '10 annonces IA offertes chaque mois', phrase: 'Dans l’offre Starter, sur Vinted ou eBay.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'regle-numero', date: '2026-12-23', titre: 'Ta règle pour lire ton numéro', phrase: 'Préfixe ou dernier tiret, avec l’aperçu avant.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'robot-remplit-article', date: '2026-12-23', titre: 'Créer une annonce : le robot remplit tout', phrase: 'Touche un champ pour l’arrêter, il reprend ensuite.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'parcours-premiers-gestes', date: '2026-12-23', titre: 'Tes premiers gestes, guidés pas à pas', phrase: 'Chaque geste coché seul, et ce que VRM a fait.', tab: 'premierspas', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-pe-gestes]' },
  { id: 'offres-comparatif', date: '2026-12-23', titre: 'Les offres, comparées ligne par ligne', phrase: 'Chaque automatisation, la compta, l’IA, côte à côte.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'international-seuils-devises', date: '2026-12-23', titre: 'Hors de France : seuils fiscaux, livres et dollars', phrase: 'Argent → Déclarer : seuils officiels du pays ; eBay dans sa devise.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'a-distance-999', date: '2026-12-23', titre: 'À distance, dès l’offre à 9,99 €', phrase: 'Tes gestes depuis le téléphone, faits par ton ordinateur.', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'sites-arrive-bientot', date: '2026-12-23', titre: 'Leboncoin et Vestiaire : arrive bientôt', phrase: 'Leur bouton reste dans le Menu, marqué « Arrive bientôt ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'extension-pilotage', date: '2026-12-23', titre: 'Administration : piloter l’extension des clients', phrase: 'Couper une fonction, choisir la version, voir les pannes.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  // (23 déc., 14 h 27) Julien : « c'est à partir de 19,99 la compta » ; « tu peux voir tes achats et tes ventes, mais pas la somme », « ni les analyses ».
  { id: 'offres-compta-1999', date: '2026-12-23', titre: 'Les offres, dites plus clairement', phrase: 'Totaux, analyses et compta dès 19,99 €.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'pause-abonnement', date: '2026-12-23', titre: 'Une pause d’abonnement, de 1 à 3 mois', phrase: 'En résiliant : rien prélevé, reprise au même prix.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'messages-plus-clairs', date: '2026-12-23', titre: 'Messages plus clairs', phrase: 'Bulles nettes, offre en carte, site sur chaque conversation.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'], cible: '[data-fil-site-pastille]' },
  { id: 'messages-photo-partout', date: '2026-12-23', titre: 'Envoyer une photo, Messages partout', phrase: 'Le « + » du champ ; Messages en haut de chaque écran.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'photos-en-vrac', date: '2026-12-23', titre: 'Photos en vrac : VRM range par article', phrase: 'Cent photos d’un coup, tu valides, tout part.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-n-plus]' },
  { id: 'parrainage-iban-code', date: '2026-12-23', titre: 'Parrainage : ton IBAN, ton code', phrase: 'Virement dès 50 €, un lien par réseau.', tab: 'parrainage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-parrainage-choix]' },
  { id: 'design-partout-23dec', date: '2026-12-23', titre: 'Écrans plus nets : rien de coupé', phrase: 'Argent, Ventes, Statistiques, Aujourd’hui : alignés et lisibles.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'achats-detail-net', date: '2026-12-23', titre: 'Tes achats et ventes, un par un', phrase: 'Les sommes et analyses : dans l’offre Pro.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'retraits-ou-aller', date: '2026-12-23', titre: 'À retirer : où aller, le QR', phrase: 'Itinéraire, suivi, « Afficher le QR », date estimée.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-lieu]' },
  // (23 déc., ext. 5.791) Julien : « quand je fais des envois de messages aux favoris […] je voudrais bien une petite notif » :
  // UNE notification par lot fini (favoris, série de republications), les nombres du bilan serveur.
  { id: 'notif-gestes-auto', date: '2026-12-23', titre: 'Notifié quand VRM agit seul', phrase: 'Offre de 35 € acceptée : tu le sais aussitôt.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'notif-fin-lot', date: '2026-12-23', titre: 'Une notification à la fin de chaque lot', phrase: 'Favoris : 12 messages envoyés, 2 non envoyés et pourquoi.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (23 déc., ext. 5.791 `bilanplus` `bravovente`) Julien : le lundi, « ta semaine avec VRM » dans le panneau (temps gagné, CA de la
  // semaine calculé dans l'extension) ; « Bravo pour ta vente » en bulle façon Dynamic Island.
  { id: 'ext-semaine-bravo', date: '2026-12-23', titre: 'Ta semaine avec VRM, chaque lundi', phrase: 'Temps gagné, ventes, et un bravo à chaque vente.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (23 déc., ext-autonome, ext. 5.792) « tout commander depuis l'extension » : places des comptes, prix mini, favoris depuis l'iPhone.
  { id: 'panneau-autonome', date: '2026-12-23', titre: 'Places et prix mini, depuis le panneau', phrase: 'Libérer un compte, fixer un prix mini, sans ouvrir VRM.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (23 déc., arrêt fantôme, ext. 5.794 `arretvisible`) « Tout arrêter » d'un vieux navigateur bloquait les favoris sans rien dire.
  { id: 'arret-visible', date: '2026-12-23', titre: 'Tu vois d’où vient « Tout arrêter »', phrase: 'Le jour, le navigateur ; les lectures continuent.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-tout-detail]' },
  // (23 déc., ext-design, ext. 5.798) Julien : « améliore le design de l'extension, de beaux boutons, en accord avec VRM ».
  { id: 'extension-design-automatisations', date: '2026-12-23', titre: 'L’extension aux couleurs de VRM', phrase: 'Une carte par automatisation, son état d’un coup d’œil.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'annonce-en-verification', date: '2026-12-23', titre: 'En vérification par Vinted, à part', phrase: 'Ni en ligne ni masquée : Vinted la vérifie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'offres-extension', date: '2026-12-23', titre: 'Choisir et payer ton offre dans l’extension', phrase: 'Compte, offres, paiement et abonnement, sans quitter Vinted.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'installer-pas-a-pas', date: '2026-12-23', titre: 'Installer l’extension, pas à pas', phrase: 'En images, coché dès que VRM la voit.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'lots-favoris', date: '2026-12-23', titre: 'Un lot proposé à qui aime plusieurs articles', phrase: 'Jamais sous tes planchers ; envoyé sur ton toucher.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-lotg]' },
  { id: 'vacances-un-clic', date: '2026-12-23', titre: 'Vacances en un clic dans l’extension', phrase: 'Vinted en vacances, VRM en pause ; le retour en un toucher.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'reponses-article', date: '2026-12-23', titre: 'Tes réponses notées pour chaque article', phrase: 'La réponse automatique les utilise mot pour mot.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'qualite-annonces', date: '2026-12-23', titre: 'Les annonces qui ne plaisent pas', phrase: 'Beaucoup de vues, aucun favori : change la photo.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-froides]' },
  { id: 'exporter-annonces', date: '2026-12-23', titre: 'Exporter mes annonces en zip', phrase: 'Tableau et photos, depuis le panneau de l’extension.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'bilan-semaine', date: '2026-12-23', titre: 'Le bilan de ta semaine', phrase: 'Republications, messages, ventes, et ce qui a fait vendre.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-bilan-semaine]' },
  { id: 'pause-tout', date: '2026-12-23', titre: 'Tout mettre en pause, en un toucher', phrase: 'Rien n’est écrit, sur aucun compte ; VRM continue de lire.', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-pt-app]' },
  { id: 'annuler-geste', date: '2026-12-23', titre: 'Annuler une baisse ou un masquage', phrase: 'Pendant 10 minutes, depuis le panneau de l’extension.', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'programmer-30-jours', date: '2026-12-23', titre: 'Republications programmées jusqu’à 30 jours', phrase: 'Plusieurs créneaux par compte, à décaler ou annuler.', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'venir-autre-outil', date: '2026-12-23', titre: 'Venir d’un autre outil en 2 minutes', phrase: 'Messages types, prix mini et rythme repris.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-reglage-venir-de]' },
  { id: 'aide-extension', date: '2026-12-23', titre: 'L’aide de l’extension, même hors ligne', phrase: 'Arrêts, captcha, plafonds : réponse sous 24 h.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-reglage-aide-extension]' },
  { id: 'publication-relue', date: '2026-12-23', titre: 'Publier : vérifié avant, relu après', phrase: 'Ce qui manque est nommé ; un écart est dit.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-pv-liste]' },
  { id: 'extension-prete', date: '2026-12-23', titre: 'L’extension dit si elle est prête', phrase: 'Encore N actions cette heure, en file, prochaine vers…', tab: 'adistance', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-extp-heure]' },
  { id: 'ext-solide', date: '2026-12-23', titre: 'Extension : chaque raté expliqué', phrase: 'Ce qui est parti, le geste ; Vinted change, elle s’arrête.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'republier-30-jour', date: '2026-12-23', titre: '30 republications par jour, jusqu’à 50', phrase: 'Réglable dans les Paramètres de l’extension.', tab: 'republier', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'navigation-sites', date: '2026-12-23', titre: 'Un espace par site, sa barre', phrase: 'Touche Vinted ou eBay : leurs onglets, ‹ pour revenir.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'fiche-pouce', date: '2026-12-22', titre: 'La fiche se pilote au pouce', phrase: 'Le geste du moment et « ⋯ » en bas.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-fd-pouce]' },
  // (22 déc., accueil-iphone) VRM sur l'écran d'accueil de l'iPhone : trois étapes, aussi depuis Chrome sur iPhone.
  { id: 'installer-trois-etapes', date: '2026-12-22', titre: 'VRM sur l’écran d’accueil en 3 étapes', phrase: 'Safari, Partager, Sur l’écran d’accueil.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 déc., repris de plateformes-visuel-22dec, E1) eBay : les observateurs (WatchCount) ne sont plus montrés comme des vues.
  // (24 déc., compte-bloque-republier) Julien : « quand ton compte est bloqué, propose de republier toutes les annonces sur un autre compte ».
  // (24 déc., compte-unique-tiers) Julien : « un compte Vinted par compte VRM » — aussi pour ce que Kops / Souk donnent à lire.
  // (24 déc., accueil-installation) Bien démarrer : VRM sur l'écran d'accueil, le geste de CET appareil (src/parcoursNouveau/ecranAccueil.js).
  // (24 déc., republier-stagnantes) Julien : « un bouton republier en un clic pour remonter les annonces qui stagnent ».
  // (24 déc., revue-design-3) Julien : « je voudrais une vraie surbrillance », « bien entouré ». src/vu/nouveaute.css : contour 2 px, pastille.
  // (24 déc., onglet-actif) Julien : « la barre des onglets en bas sans distinction ». Capsule derrière l'onglet actif (src/natif/v4.css), aplat net à l'ordinateur.
  // (24 déc., equipe-ecritures-libelles) Julien : libellés de la barre du bas plus grands (10,5 ⇒ 11 px, src/natif/jetons.css, v3.css, v4.css).
  // (24 déc., messages-recents) Julien : « toutes les conversations dans les messages ». Chaque compte montre les siennes, « Voir plus ».
  // (17 déc., accompagnement-app #2158, reporté le 24 déc.) le « ? » à côté du grand titre des onglets, au téléphone.
  // (17 déc., stats-design) la petite courbe sous « Vendu » (src/statsPanorama.js `serieTuile`) et la fenêtre « 12 mois ».
  // (17 déc., stats-tous-sites) docs/passation/2026-12-17-stats-tous-sites.md : en ligne, vues, comptes et marques sur les quatre sites.
  // (17 déc., urssaf-accompagne) docs/passation/2026-12-17-urssaf-accompagne.md : Argent → Déclarer en cinq étapes, une seule place.
  // (17 déc., places-fixes) docs/passation/2026-12-17-places-fixes-icones.md : le montant des articles à envoyer, Ventes et Aujourd'hui.
  // (23 déc., ebay-bases) Julien : « eBay n'était pas utilisable ». src/ebay/Demarrage.jsx : relier, règles, tout importer (au-delà de 1 000).
  // (23 déc., finitions-22dec) « Notifications · N » en tête du Menu, le nombre sur le rond grille.
  // (24 déc., bordereau-modele) Julien : « un modèle par type de bordereau, données floutées ». src/colis/modelesBordereaux.jsx.
  // (23 déc., lot idees-dix) eBay : tout ce qu'eBay annonce arrive en secondes (retours, litiges, avis, fin, contre-offres, messages).
  // (23 déc., lot idees-dix) Vidéo d'annonce eBay faite par VRM à partir des photos, sur l'appareil.
  // (23 déc., lot idees-dix) « Questions fréquentes » ajoutées à la description, à partir des questions reçues.
  // (23 déc., lot idees-dix) Soldes eBay : « Ce week-end » et « Tout cocher ».
  // (23 déc., lot idees-dix) Enchère à départ bas, réserve = SON prix mini.
  // (23 déc., lot idees-dix) eBay → Vinted en un toucher, même N°.
  // (23 déc., ebay-publier-ia) Julien : « l'IA fait tout » sur eBay, à Tout VRM 19,99 (10 annonces offertes à 9,99). src/ebay/publierIa/
  // (23 déc., article-pilote) Julien : « on doit pouvoir intervenir à tout moment », « sauf pour le prix : tu es bien d'accord avec ces prix-là ? ».
  // (23 déc., argent-analyses) Julien : « plus d'analyses poussées : paniers moyens, stocks, rotation… bien encadré ». src/argent/AnalysesArgent.jsx
  // (23 déc., publier-deux-sites) Julien : « publier à la fois en même temps sur eBay et sur Vinted ». src/publier/PublierDeuxSites.jsx
  // (23 déc., finitions-ebay) Les annonces eBay « Prévues » publiées par le serveur à l'heure (app fermée), « En ligne » et
  // « Pas publiée » en notification ; les saisies de Gérer en feuille VRM (docs/passation/2026-12-23-finitions-ebay.md).
  // (23 déc., ebay-innov) Prix par pays et eBay.co.uk en livres ; note de qualité ; envoi hors UE expliqué.
  // (23 déc., sans-achat-10) « achat + 10 % » retiré : prix mini, sinon SA règle générale.
  // (23 déc., nouveau-partout) Julien : « téléphone éteint, ordi 1 h après : toutes les nouvelles choses mises en avant ». Le nombre
  // « Nouveau » du menu suit le nuage (vu sur un appareil ⇒ éteint partout ; capté pendant l'absence ⇒ allumé) ; offres et favoris envoyés aussi.
  // (23 déc., lancement) Julien : « gérer son abonnement, upgrader, descendre » ; la montée tout de suite, la descente à la fin de la période payée.
  // (23 déc., lancement) « Aide » sur chaque écran : « Écrire à VRM » avec une capture, sur ton accord (case visible).
  // (23 déc., offres-v3) Annonces au téléphone : petites cartes séparées, favoris en filtre, sélection qui dit ce qu'elle laisse.
  // (23 déc., nouvel-article-anime) Julien : « le robot qui remplit tout, en continuité », « interrompre et reprendre ».
  // (23 déc., essentiel-leger) Essentiel 9,99 € : 10 annonces IA offertes ; SA règle « où est mon numéro » ; Stock avec Tout VRM.
  // (23 déc., accueil-parcours) Le parcours de démarrage : les premiers gestes de l'essai ajoutés à Premiers pas (src/parcoursEssai/).
  // (23 déc., offres détaillées) Julien : « tu peux pas mettre Kops dans les propositions… un détail énorme… un comparatif ».
  // (23 déc., international-ebay) Julien : « un Allemand pourra utiliser VRM avec la fiscalité allemande, un Américain pareil ? »
  // (23 déc., « À distance est inclus à 9,99 €, pas au Gratuit ») dépôt et annulation par le serveur à 9,99 €.
  // (23 déc., Julien : « il vaut mieux les garder fermés… On laisse le bouton, mais on met Arrive bientôt. »)
  // (23 déc., ext-pilotage) Interrupteurs par fonction, version d'abord pour lui, retour en un clic, pannes anonymes.
  // (23 déc., 14 h 27) Julien : « c'est à partir de 19,99 la compta » ; « tu peux voir tes achats et tes ventes, mais pas la somme », « ni les analyses ».
  // (23 déc., Julien : « Oui, 1 à 3 mois » ; « Oui » au prix gelé) La pause, proposée en résiliant ; le prix gelé dit et tenu.
  // (23 déc., messages-design) Julien : « les messages, c'est pas ouf, il faut un écran plus clair ».
  // (23 déc., photos-en-vrac) Julien : « 100 photos… ça divise le lot en 10… et après ça publie tout ». L'analyse se voit, il valide.
  // (23 déc., achats-retraits-cartes) Julien, capture iPhone : « je sais toujours pas où aller », « QR » en gros, « Date limite pas sue ».
  // (23 déc., achats-sans-kops) Gratuit et 9,99 € : achats et ventes un par un, nets ; sommes et analyses dans Tout VRM ; bots d'achat vers l'offre.
  // (23 déc.) Julien : « mettre vérification si un article est en vérification sur Vinted […] pas la même chose que masqué ».
  // (23 déc., ext-accueil, ext. 5.783) Idées validées par Julien (« vas-y fais tout ») : premiers pas guidés, réponses de chaque
  // article, lots proposés aux favoris, mode vacances en un clic.
  // (23 déc., 16 h 05, ext. 5.783) Julien : « tout doit pouvoir se faire directement depuis l'extension… le paiement, absolument tout ».
  // (23 déc., ext-qualite, ext. 5.782) Idées validées par Julien : les annonces qui ne plaisent pas (vues et favoris lus), les photos
  // sombres, floues ou petites avant de publier, l'article publié deux fois (photo exacte), l'export de ses annonces.
  // (23 déc., ext-mesure, ext. 5.779) Idées validées par Julien : le bilan de la semaine (identité seule), exclure un membre de tout
  // automatisme, l'alerte au téléphone quand l'extension s'arrête et ne repart pas seule.
  // (23 déc., ext-gestes, ext. 5.778) Julien : « Les 8 » — tout mettre en pause en un toucher, annuler un geste 10 min, programmer
  // ses republications jusqu'à 30 jours (plusieurs créneaux), le plafond d'actions dit avant une action groupée.
  // (23 déc., ext-conseils, ext. 5.777) « Les 8 », idées 7 et 8 (l'idée 2, les meilleures heures par compte, retirée le 23 déc.) : venir de
  // Vintex ou Bleam (identifiant seul, aperçu avant d'écrire), l'aide de l'extension hors ligne (app et panneau).
  // (23 déc., ext-pratique, ext. 5.775) Julien : « tout doit être fait parfait » — la fenêtre de l'icône dit « Prête ✓ » ou le geste,
  // l'app dit ce qu'il reste pour l'heure (les nombres du compteur de l'extension).
  // (23 déc., ext-publication) Julien : « je veux que la publication soit parfaite » — « Avant de publier » nomme ce qui manque, l'annonce
  // en ligne est relue champ par champ (un écart est dit), jamais sous le prix minimum sans sa confirmation.
  // (23 déc., ext-solide, ext. 5.774) Julien : « elle doit s'adapter si elle rencontre des problèmes » — Vinted change ⇒ la fonction
  // s'arrête, rien ne part ; chaque raté dit ce qui est parti et le geste ; un bilan de santé par jour, muet si tout va bien.
  // (23 déc., ext-pays-repub) Julien : « 30 par défaut » (republications par jour et par compte).
  // (23 déc., navigation « comme Boursorama ») Julien : « un onglet Ma journée, Vinted, eBay, Stock, Argent […] remplacé par les onglets ».
  // (22 déc., nouveau-fin) un seul point dans l'app : « Nouveau » ; non lu = gras ; achats, litiges, bordereaux branchés ; le menu compte.
  { id: 'un-seul-point', date: '2026-12-22', titre: 'Un seul point : ce qui est nouveau', phrase: 'Non lu s’écrit en gras ; le menu compte le nouveau.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc. soir, ebay-fini) Julien : « tous les articles de ce compte-là, tu les mets sur eBay, et pas les autres ».
  // (22 déc. soir, ebay-fini) L'écran des étiquettes eBay : réglage éteint, adresse de départ, colis, « Acheter et imprimer ».
  { id: 'ebay-etiquettes', date: '2026-12-22', titre: 'eBay : tes étiquettes depuis VRM', phrase: 'À allumer toi-même, payées sur ton compte eBay.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-comptes-sources', date: '2026-12-22', titre: 'Choisis les comptes qui vont sur eBay', phrase: 'Un interrupteur par compte Vinted, tout éteint au départ.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (22 déc., ebay-stats) Julien : « des statistiques de ouf sur eBay », « pareil, mais en mieux ». src/ebay/stats/StatsEbay.jsx
  { id: 'ebay-stats', date: '2026-12-22', titre: 'eBay : toutes tes statistiques', phrase: 'Trafic, ventes, vrai bénéfice, pub, Vinted comparé.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (22 déc., ebay-complet) Julien a validé la liste : gros volumes, seconde chance, colis multiples, plafond de pub, niveau vendeur.
  { id: 'ebay-stock-outils', date: '2026-12-22', titre: 'eBay : stock, masse, seconde chance', phrase: 'Rupture estimée, modifier par CSV, plafond de pub.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebay-complet]' },
  // (22 déc., ebay-plus-22dec) Julien : « c'est un choix du vendeur » — même prix, même net, + X %, ou à chaque fois.
  { id: 'ebay-prix-choix', date: '2026-12-22', titre: 'eBay : choisis ton prix', phrase: 'Même prix, même net que Vinted, ou + X %.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (22 déc., ebay-plus-22dec) Retours eBay : la date limite dite, l'étiquette de retour donnée depuis VRM.
  { id: 'ebay-retour-etiquette', date: '2026-12-22', titre: 'Retours eBay : étiquette et délai', phrase: 'Donne ton étiquette de retour sans quitter VRM.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (22 déc., ebay-plus-22dec) Marge par plateforme : reçu, achat connu et frais par site.
  { id: 'marge-site-detail', date: '2026-12-22', titre: 'Chaque site : reçu, achat, frais', phrase: 'Le détail sous la marge par plateforme.', tab: 'stats', pour: 'tous', mode: 'complet', sites: ['tous'], cible: '[data-mp-detail]' },
  // (22 déc., ebay-niveau) La même vente eBay disait 150 € dans « À envoyer » et 130,50 € dans « Toutes » : un seul montant, le reçu.
  { id: 'ebay-montant-unique', date: '2026-12-22', titre: 'eBay : un seul montant par vente', phrase: 'Ce que tu reçois, sur chaque onglet de Ventes.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (22 déc., extension-etiquetage ; refait le 23 déc. sur la grille du train app 6) Julien : « on met l'étiquetage de la personne » —
  // SON N° (titre, description, photo) reconnu, ses bordereaux à la suite tamponnés de ce N° ; dès l'Extension (9,99 €).
  // (22 déc., saisie-serie-prix) CLAUDE.md §5 : le chiffre faux redevient la porte — « Coût d'achat · N/M » ouvre la saisie en série.
  { id: 'saisie-serie-prix-ventes', date: '2026-12-22', titre: 'Coût d’achat : tout compléter d’un toucher', phrase: 'Depuis Ventes, la fiche, Argent ou Paramètres.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., ticket-achat) Julien (idée validée) : « photo d'un ticket de caisse ⇒ prix d'achat ». Lu sur l'appareil ; chaque
  // ligne est une proposition, SON toucher relie ; un lot jamais divisé, une saisie jamais écrasée, l'écart de total dit.
  { id: 'ticket-prix-achat', date: '2026-12-22', titre: 'Prix d’achat depuis la photo du ticket', phrase: 'Lu sur ton appareil ; tu relies chaque ligne.', tab: 'vinted_annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., achats-plateformes) Julien : « pouvoir relier les achats de chaque plateforme […] avec les filtres et cetera, bien faits ».
  { id: 'achats-filtres-tuiles', date: '2026-12-22', titre: 'Achats : filtres période, montant, relié', phrase: 'Un achat Leboncoin ou Vestiaire se relie d’un toucher.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-achats-filtres-ouvrir], [data-afa-ouvrir]' },
  // (22 déc., filigrane-reconnu) Julien : « elle a attribué d'office un nouveau numéro » — l'attente tient tant que l'extension ne
  // sait pas lire la marque ; une marque lue après un N° neuf ⇒ « Cette annonce est la N° X republiée », son toucher décide.
  { id: 'filigrane-lu-apres', date: '2026-12-22', titre: 'Republiée reconnue, même lue en retard', phrase: 'VRM propose de remettre son N°, tu décides.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (22 déc., stats-automatismes) Julien : « le taux de republication, les messages aux favoris, etc. » — src/statsAutomatismes.js.
  { id: 'mes-automatismes', date: '2026-12-22', titre: 'Mes automatisations : ce qu’elles rapportent', phrase: 'Republication, favoris, offres, baisses : 7, 30 ou 90 jours.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-svd-entree]' },
  // (22 déc., ia-cinq-idees) Julien : « mets tout le temps le plus petit » — un réglage posé une fois, aucune question par annonce.
  { id: 'format-colis-petit', date: '2026-12-22', titre: 'Format de colis : le plus petit qui convient', phrase: 'Un réglage, posé une fois ; ton choix reste.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-reglage-format-colis]' },
  // (22 déc., ia-cinq-idees) Vendu sur un compte Vinted ⇒ masqué sur ses autres comptes Vinted (même photo, jamais le titre).
  { id: 'vendu-autres-comptes', date: '2026-12-22', titre: 'Vendu : masqué sur tes autres comptes Vinted', phrase: 'Seulement si c’est le même article prouvé.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (22 déc., ia-cinq-idees) ⚠️ Les quatre lignes suivantes vont avec LEUR branchement (passation 2026-12-22-ia-cinq-idees.md).
  { id: 'verifier-avant-publier', date: '2026-12-22', titre: 'Annonce vérifiée avant de publier', phrase: 'Mots à risque, autre marque, coordonnées : corrigés d’un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'relancer-annonces', date: '2026-12-22', titre: 'Le robot relance les annonces sans favori', phrase: 'Titre et mots-clés plus clairs, validés d’un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'publie-deux-fois', date: '2026-12-22', titre: 'Article en ligne deux fois : dit', phrase: 'Même photo ou même marque VRM, jamais le titre.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'lot-favoris-robot', date: '2026-12-22', titre: 'Le robot propose un lot', phrase: 'Jamais sous la somme de tes prix minimum.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (22 déc., ia-trois-idees) Julien a validé trois conseils (règles + IA de Chrome, jamais l'IA en ligne) : acheteurs louches,
  // meilleur moment pour republier (retiré le 23 déc., décision de Julien), meilleure photo en premier.
  { id: 'ia-trois-conseils', date: '2026-12-22', titre: 'Acheteur louche, meilleure photo', phrase: 'Deux conseils calculés sur ton appareil, tu décides.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ia3-drapeau]' },
  // (22 déc., lot achats-ia) Julien : « relier les achats, un peu d'IA, que ça me coûte le moins possible » — la date de retrait,
  // les défauts, le prix classent ; à égalité, la photo départage (sur l'appareil, puis l'IA de Chrome si elle est prête). 0 €.
  { id: 'relier-photo-departage', date: '2026-12-22', titre: 'Relier : la photo départage les achats', phrase: 'Date de retrait, défauts, photos proches ; ton toucher relie.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., guides « la première fois ») Julien : un guide par geste, une seule fois, sur le vrai bouton (src/guides/).
  { id: 'guides-premiere-fois', date: '2026-12-22', titre: 'Un guide, la première fois', phrase: 'Sur le vrai bouton, une seule fois. « Revoir » dans Paramètres.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-guides-revoir]' },
  // (22 déc., parcours-inconnu) La première demi-heure refaite comme un inconnu : chaque offre a son bouton, l'IA dite une fois.
  { id: 'parcours-inconnu', date: '2026-12-22', titre: 'Premiers pas plus clairs', phrase: 'Chaque offre a son bouton ; l’IA dit où elle marche.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., grille) Julien : 10 € une plateforme sans IA, 20 € une plateforme avec tout VRM, 25 € Vinted et eBay.
  { id: 'offres-10-20-25', date: '2026-12-22', titre: 'Nouvelles offres : 9,99, 19,99 ou 24,99 €', phrase: 'Starter, Pro, Elite : le détail dans Abonnement.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-offre="illimite"]' },
  // (22 déc.) Julien : « sur eBay, les prélèvements à la source à partir de janvier, pour l'URSSAF ; pour les comptes pro ».
  { id: 'urssaf-precompte-ebay', date: '2026-12-22', titre: 'URSSAF : déjà payé par tes plateformes', phrase: 'Comptes pro eBay et Vinted : déjà payé, reste à déclarer.', tab: 'argent_declarer', pour: 'pro', mode: 'tous', sites: ['ebay', 'vinted'] },
  // (22 déc.) Le badge « Pro » sur l'avatar et les comptes pro reliés à son entreprise (src/vu/MomentPro.jsx).
  { id: 'comptes-pro-relies', date: '2026-12-22', titre: 'Comptes pro reliés à ton entreprise', phrase: 'Un toucher relie chaque compte pro.', tab: 'argent_declarer', pour: 'pro', mode: 'tous', sites: ['vinted', 'ebay'] },
  // (22 déc., international-22dec) src/pays.js, src/PaysVendeur.jsx — le pays à l'inscription et dans Paramètres.
  { id: 'pays-vendeur', date: '2026-12-22', titre: 'Ton pays : tes chiffres, sans URSSAF ailleurs', phrase: 'Paramètres → Pays ; tes numéros d’entreprise du pays.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-pays]' },
  // (22 déc., retraits-cartes) Julien : « <la ville> c'est la ville, donc ça doit mettre la ville et le point relais » ; « Disponible jusq… »
  // coupé. En-tête « Ville · Commerce », le commerce lu chez le transporteur du même n°, « Jusqu'au ven. 26 » avec l'anneau.
  // (22 déc., Julien) Leboncoin, Vestiaire Collective et eBay « Bientôt » pour les clients : la marque, le mot, aucun geste.
  { id: 'plateformes-bientot', date: '2026-12-22', titre: 'Leboncoin, Vestiaire et eBay arrivent bientôt', phrase: 'Pour l’instant, VRM sert Vinted.', tab: 'messites', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'retraits-ville-commerce', date: '2026-12-22', titre: 'À retirer : la ville et le commerce', phrase: 'Et « Jusqu’au ven. 26 », lisible en entier.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-ent]' },
  // (22 déc., recherche-unique) La loupe (⌘K / Ctrl+K, la loupe du téléphone) trouve aussi les écrans et les réglages.
  { id: 'recherche-reglages', date: '2026-12-22', titre: 'La recherche ouvre aussi les réglages', phrase: 'Tape « imprimante » ou « notifications » : ouvert.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'admin-statistiques', date: '2026-12-22', titre: 'Statistiques : dix onglets, coûts et simulateur', phrase: 'Utilisateurs, ventes, entonnoir, place, retours.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  { id: 'question-semaine', date: '2026-12-22', titre: 'Une question après ta première semaine', phrase: 'Ce qui t’aide, ce qui te gêne ; une fois.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., admin-visible) Julien : « plutôt dans les 3 petits points pour moi » — l'Administration en tête des Outils du Menu.
  { id: 'administration-menu', date: '2026-12-22', titre: 'Administration dans le menu ⋯', phrase: 'Pilotage, usage, technique et paiements, en onglets.', tab: 'menu', pour: 'proprietaire', mode: 'tous', sites: ['tous'], cible: '[data-admin-menu]' },
  // (22 déc., lancement-secours) Vinted bloque ou casse l'extension : une pastille, une phrase, lecture claire (src/secours/).
  { id: 'mode-secours', date: '2026-12-22', titre: 'Mode secours si Vinted bloque', phrase: 'Une phrase dit quoi faire ; tout reste lisible.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (22 déc., bilan-vacances) « Mon mois avec VRM » : temps gagné (estimation prudente), ventes, dont favoris — partageable sans pseudo.
  { id: 'mon-mois-partage', date: '2026-12-22', titre: 'Partage ton mois avec VRM', phrase: 'Temps gagné, ventes, favoris : une image, sans pseudo.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., bilan-vacances) Mode vacances « tout en pause » : un interrupteur, une ligne sur chaque écran, reprendre en un toucher.
  { id: 'tout-en-pause', date: '2026-12-22', titre: 'Vacances : tout VRM en pause', phrase: 'Réponse d’absence, puis tes favoris relancés au retour.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., hors-ligne-22dec) Conversation B : sans réseau, chaque écran de lecture reste, le badge dit l'heure des données.
  { id: 'hors-ligne-heure', date: '2026-12-22', titre: 'Hors ligne : l’heure de tes données', phrase: 'Le badge dit de quand datent tes chiffres.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., parrainage-julien) Julien : « le parrain doit aussi avoir des statistiques… une notification quand son filleul
  // paye… suivre l'évolution » : cagnotte, courbe, prochains gains estimés, offres des filleuls, notifications (sans e-mail).
  { id: 'parrainage-stats', date: '2026-12-22', titre: 'Parrainage : ta cagnotte et tes prochains gains', phrase: 'Une notification quand ton filleul paie, sa courbe, ses offres.', tab: 'parrainage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-parrainage-courbe]' },
  // (22 déc., parrainage-julien) Julien : « à la création du compte, il faut mettre un code de parrainage » ; plus d'IBAN,
  // « Retirer mes gains » dès 50 € ; « Payé » jamais deux fois (docs : historique-compta-urssaf-abonnement.md).
  { id: 'parrainage-code-retrait', date: '2026-12-22', titre: 'Parrainage : code à l’inscription, gains retirés', phrase: 'Dès 50 €, « Retirer mes gains » : on te contacte.', tab: 'parrainage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-parrainage-choix]' },
  // (22 déc., stock-rapide) « Stock refait : rapide même avec 1000 articles » — modèle calculé une fois, étagère dessinée près de l'écran.
  { id: 'stock-rapide', date: '2026-12-22', titre: 'Stock rapide, même avec 5 000 articles', phrase: 'Recherche instantanée, photos légères, défilement fluide.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 déc., scanner-introuvable) Julien (iPhone) : « Filigrane lu, article introuvable · Code k604622 » — l'article republié à la
  // main, sans N° ou retiré est trouvé ; la lecture se voit (photo balayée, « Photo 2 sur 3 »).
  // (22 déc., robot-ia) Julien : « le robot devient l'IA du site ». Une question sur ses chiffres, un conseil par jour, le bilan du lundi.
  { id: 'robot-ia', date: '2026-12-22', titre: 'Demande au robot tes chiffres', phrase: 'Un conseil par jour, le bilan le lundi.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-robot-ia-ouvrir]' },
  // (22 déc., ia-reponses-22dec) Julien : acheteurs à éviter (litige, note basse), mesures retenues, ton appris de ses messages.
  { id: 'ia-reponses-prudence', date: '2026-12-22', titre: 'Acheteurs à éviter, ton appris', phrase: 'Aucune offre auto à un acheteur à risque.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-auto-cle="repondreAcheteurs"]' },
  // (22 déc., ia-reponses-22dec) Julien : « l'IA du navigateur doit pouvoir répondre aux acheteurs » — allumée, elle agit.
  { id: 'ia-reponses', date: '2026-12-22', titre: 'L’IA répond aux acheteurs', phrase: 'Elle répond seule et ne te dérange que si elle bloque.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-auto-cle="repondreAcheteurs"]' },
  // (22 déc., annonce autonome) Julien : l'IA fait tout seule et ne demande que quand elle bute ; prix de départ sur ses ventes.
  { id: 'publier-seul', date: '2026-12-22', titre: 'Publier tout seul, prix proposé', phrase: 'Allume-le par compte : VRM publie quand tout est rempli.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-pubr-seul-groupe]' },
  { id: 'annonce-autonome', date: '2026-12-22', titre: 'Annonce prête seule, prix proposé', phrase: 'Une question si VRM doute. Tu peux dicter.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-n-plus]' },
  // (22 déc., annonce-complete) Julien : « description, titre, absolument tout […] doit correspondre parfaitement à une annonce Vinted ».
  { id: 'annonce-complete', date: '2026-12-22', titre: 'Tes photos deviennent une annonce complète', phrase: 'Titre, description, photos redressées : tu valides.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-n-plus]' },
  // (22 déc., ia-categories) Julien : « c'est elle qui doit aussi faire toutes les catégories ». À la publication, la catégorie
  // complète de chaque site (jusqu'à la feuille), puis marque, taille, état, PROPOSÉS ; un toucher les prend.
  { id: 'categorie-proposee', date: '2026-12-22', titre: 'Catégorie proposée sur chaque site', phrase: 'Jusqu’à la sous-catégorie ; un toucher pour valider.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., emails-ia) Julien : « je veux que l'IA aide VRM à bien lire les e-mails » ; jamais seule, toujours « à vérifier ».
  { id: 'emails-ia-secours', date: '2026-12-22', titre: 'Un e-mail mal lu ? L’IA aide', phrase: 'Ce qu’elle relève est marqué « à vérifier ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-rp]' },
  // (22 déc., ia-en-ligne) Julien : l'IA en ligne (téléphone, tout navigateur) à 19,99 € (25 annonces, 500 réponses) et 24,99 € (23 déc. : grille du 22 déc.).
  { id: 'ia-en-ligne', date: '2026-12-22', titre: 'L’IA en ligne, aussi sur téléphone', phrase: 'Bientôt. Pro : 25 annonces par mois. Elite : 300.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ia-en-ligne]' },
  // (22 déc., canal test) Julien : « une version test et une version pour tout le monde ». Le propriétaire seul : Administration → « En test ».
  { id: 'canal-test', date: '2026-12-22', titre: 'Canal test : essayer avant tout le monde', phrase: 'Tes nouveautés en test, puis « Valider pour tous ».', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  // (22 déc.) Julien : « pourquoi ça me met achat à confirmer alors que ça fait 3 mois que j'ai reçu les chaussures ».
  // (22 déc., concurrents-vinted) Julien : « regarde ce que les concurrents proposent de plus que nous » — ce qui manquait.
  { id: 'comparer-periode', date: '2026-12-22', titre: 'Comparé à la période d’avant', phrase: 'Vendu et bénéfice : l’écart avec le mois ou l’année précédente.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['vinted','leboncoin','ebay','vestiaire'], cible: '[data-arg-vendu-vs]' },
  { id: 'vues-favoris-vente', date: '2026-12-22', titre: 'Des vues à la vente, par modèle', phrase: 'Ce qui attire sans vendre, et le geste à faire.', tab: 'stats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-conv]' },
  { id: 'note-annonce', date: '2026-12-22', titre: 'Une note pour chaque annonce', phrase: 'Photos, titre, description : ce qui manque, en une phrase.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-ac-note-moyenne]' },
  { id: 'google-sheets', date: '2026-12-22', titre: 'Ouvrir tes données dans Google Sheets', phrase: 'Un fichier par feuille, prêt à importer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-sheets]' },
  { id: 'retour-remis-en-vente', date: '2026-12-22', titre: 'Un retour remis en vente, un toucher', phrase: 'L’extension republie l’annonce enregistrée, l’ancienne reste intacte.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'supprimer-plusieurs', date: '2026-12-22', titre: 'Supprimer jusqu’à 10 annonces Vinted', phrase: 'Tu choisis, tu confirmes : une à une, arrêt au moindre signal.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'vinted-pays-euro', date: '2026-12-22', titre: 'Les autres pays Vinted en euros', phrase: 'Belgique, Espagne, Pays-Bas… lus comme vinted.fr.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'import-catalogue', date: '2026-12-22', titre: 'Importer le catalogue d’un autre outil', phrase: 'Titre, description, prix de vente, photos : en brouillon.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-imps]' },
  { id: 'titre-reecrit', date: '2026-12-22', titre: 'Réécrire le titre en republiant', phrase: 'Une proposition à vérifier, gardée seulement si tu veux.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-rr-ia]' },
  // (22 déc., sans-recto-verso) Julien : « quand j'imprime, ça met recto verso d'office […] je veux pas de recto verso » — chaque
  // PDF demande une seule face (aussi le panneau de l'extension), et (23 déc.) plus aucune carte « Recto verso » : « Imprimer » imprime.
  { id: 'une-seule-face', date: '2026-12-22', titre: 'Bordereaux imprimés sur une seule face', phrase: 'Le PDF le demande, sans rien te demander.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-aide-recto-revoir]' },
  // (22 déc., ia-reponses-22dec) Julien : « l'IA du navigateur doit pouvoir répondre aux acheteurs » — essai d'abord, rien ne part.
  // (22 déc., cloud-annonces) Julien (conversation B) : « un écran Cloud liste les annonces gardées », « Remettre en ligne marche même
  // après une vente ». Le coffre de l'extension montré ; la remise par l'extension, l'annonce vendue jamais supprimée.
  { id: 'cloud-annonces', date: '2026-12-22', titre: 'Cloud : tes annonces gardées, remises en vente', phrase: 'Une annonce revenue repart en un toucher.', tab: 'cloud', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (21 déc., publier-refonte) Julien : « créer une publication c'est de la merde », « pas guidé », « pas les catégories comme sur
  // Vinted », « pas fait par l'IA ». Publier en 4 étapes, la vraie catégorie Vinted, chaque site suivi en direct jusqu'à « en ligne » relue.
  // (21 déc., publier-serie) Julien, après la vidéo d'Optisell : « je vais pouvoir faire ça sur VRM ». Beaucoup de photos, un article
  // chacune, fond propre au choix, analyse, grille « prêt / à vérifier », « Tout publier » — tout sur son appareil, gratuit.
  // (22 déc., partenaires-createurs) Julien : « le mec doit avoir un suivi hyper détaillé », « voir si c'est rentable ».
  { id: 'partenaires-createurs', date: '2026-12-22', titre: 'Créateurs : suivi détaillé et rentabilité', phrase: 'Abonnés anonymes, commission à 20 %, résultat par créateur.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'], cible: '[data-rentabilite]' },
  // (22 déc., audit-legal) Les « six pièges » d'une app faite avec l'IA : âge à l'inscription, prix et renouvellement avant de payer.
  { id: 'inscription-paiement-clairs', date: '2026-12-22', titre: 'Inscription et paiement plus clairs', phrase: 'Case 18 ans, prix et renouvellement avant de payer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., premier-resultat) Julien applique la règle d'une vidéo : « donner un premier résultat avant de demander quoi que ce soit ».
  { id: 'premier-resultat', date: '2026-12-22', titre: 'Ton premier résultat, avant l’offre', phrase: 'Tes chiffres Vinted d’abord, l’offre ensuite.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'notifs-vinted', date: '2026-12-22', titre: 'Les notifications de Vinted, sur VRM', phrase: 'Favoris, abonnés, évaluations : type par type, à allumer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'article-dort', date: '2026-12-22', titre: 'Notification : un article dort', phrase: 'Le geste conseillé, une fois par article. À allumer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay'] },
  { id: 'glisser-sur-le-site', date: '2026-12-22', titre: 'Glisser une annonce : ouvrir sur Vinted', phrase: 'D’un pouce, vers la gauche, sans quitter la liste.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (22 déc., erreurs-rgpd) L'export « Exporter mes données » porte aussi les PDF en entier (bordereaux, factures, pièces jointes).
  { id: 'export-pdf-entiers', date: '2026-12-22', titre: 'Mes données : les PDF aussi', phrase: 'Bordereaux, factures et pièces jointes, en entier.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 déc., erreurs-rgpd) Administration → « Erreurs récentes » : le propriétaire seul, jamais par e-mail.
  { id: 'erreurs-recentes', date: '2026-12-22', titre: 'Administration : les erreurs récentes', phrase: 'App et extension, sans donnée personnelle.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'], cible: '[data-erreurs-recentes]' },
  // (22 déc., publication-programmee) Julien : « à intervalle de 1 à 2 minutes, toutes les annonces publiées » ; un jour, une plage.
  { id: 'publication-programmee', date: '2026-12-22', titre: 'Publier en série à l’heure choisie', phrase: 'Un jour, une plage, un espacement : l’extension publie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-n-plus]' },
  // (22 déc., detecteur-vinted) « Vinted a changé ? » : en tête de l'Administration, propriétaire seul ; aucun e-mail.
  { id: 'vinted-a-change', date: '2026-12-22', titre: 'Administration : Vinted a changé ?', phrase: 'Un changement de Vinted, vu ici seulement.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  { id: 'ia-chrome-remplit', date: '2026-12-22', titre: 'L’IA de Chrome remplit tout', phrase: 'Catégorie, marque, taille : choisies dans les listes de Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-n-plus]' },
  // (22 déc., retrait-lieu-exact) Julien : « chaque carte doit montrer le lieu exact … avec un bouton Itinéraire ».
  { id: 'retrait-lieu-exact', date: '2026-12-22', titre: 'À retirer : le lieu exact', phrase: 'Adresse, horaires, et Itinéraire.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-lieu]' },
  // (22 déc.) Julien : « pourquoi ça me met achat à confirmer alors que ça fait 3 mois que j'ai reçu les chaussures ».
  { id: 'arrivees-en-mouvement', date: '2026-12-22', titre: 'Les nouvelles lignes arrivent en douceur', phrase: 'Achats, Annonces, Ventes : ce qui arrive glisse à sa place.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vrm-nouveau]' },
  { id: 'achats-sans-confirmer-vieux', date: '2026-12-22', titre: 'Achats : plus de vieux « à confirmer »', phrase: 'Reçus il y a longtemps : sûrement finalisés.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-av4-groupe="probables"]' },
  // (21 déc., emails-signaler) « Signaler un problème » : la vraie capture de l'écran (vue, retirable), l'offre, l'extension ;
  // un e-mail à l'éditeur, une copie dans SES données. Messages : le pseudo de l'acheteur n'est plus coupé.
  { id: 'signaler-capture', date: '2026-12-21', titre: 'Signaler : la capture de ton écran', phrase: 'Tu la vois, tu peux la retirer.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'messages-pseudo-entier', date: '2026-12-21', titre: 'Messages : le pseudo en entier', phrase: 'L’heure passe sous le pseudo.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-fils-tous]' },
  { id: 'offres-mieux', date: '2026-12-21', titre: 'Les offres, plus claires et vivantes', phrase: 'Comparer, questions, et une seule proposition par écran.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-offres-n]' },
  // (21 déc., nouvel-article) Julien : « on n'est pas du tout accompagné », « prix d'achat, c'est débile ». Cinq étapes,
  // l'analyse des photos remplit la fiche (champs « à vérifier » soulignés), le prix d'achat vient de l'achat relié.
  { id: 'nouvel-article-pas-a-pas', date: '2026-12-21', titre: 'Créer une nouvelle annonce : guidé pas à pas', phrase: 'Tes photos remplissent la fiche, tu vérifies, tu publies.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-na-creer="annonces"]' },
  // (21 déc., retraits) Julien : « tu me mets que les trucs où il y a des numéros », « si tu les as plus, tu les dégages »
  // (21 déc.) Julien : « chaque nouvelle chose captée … en surbrillance, tant qu'on voit pas »
  // (21 déc., numeros-achats, refonte d'Achats) Julien : « Kops… ça vient exactement du même endroit », « il faut quand même voir ceux qui viennent de Kops ».
  // (21 déc., numeros-achats) Julien : « les nouveaux achats captés ne sont pas en surbrillance… sinon ça sert à rien ».
  // (21 déc., parametres-clairs) Julien : « dans les paramètres c'est assez brouillon, on comprend pas trop ». Dix groupes nommés
  // simplement, chacun avec sa ligne ; une phrase courte sous chaque réglage ; l'écran des automatismes en tête d'« Automatismes ».
  // (21 déc., premier lancement) Un nouveau n'est jamais perdu : compte, offre, extension, Vinted en direct ; et libérer une place.
  { id: 'places-liberer', date: '2026-12-21', titre: 'Libère la place d’un compte Vinted', phrase: 'Change de compte : la place resservira 7 jours plus tard.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-places]' },
  // (21 déc., automatismes-perso-21dec) Julien : « une règle que la personne peut mettre dans VRM… beaucoup plus personnalisable ».
  { id: 'offre-acceptee-relance', date: '2026-12-21', titre: 'Offre acceptée pas payée : un rappel', phrase: 'Délai, messages et conditions, réglés ici.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-auto-cle="offreAcceptee"]' },
  // (21 déc., ext. 5.753 `soukcapte` `tiersoffre`) docs/passation/2026-12-21-vtools-souk.md — « Souk… ça demande l'autorisation pour lire (abonnement à 20 €) ».
  // (30 déc.) l'id reste (déjà vu par les vendeurs) ; le 2e outil retiré du titre.
  { id: 'vtools-souk', date: '2026-12-21', titre: 'Souk lu comme Kops', phrase: 'Comptes, achats et messages, avec l’offre à 20 €.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (21 déc., publier-refonte) Julien : « créer une publication c'est de la merde », « pas guidé », « pas les catégories comme sur
  // Vinted », « pas fait par l'IA ». Publier en 4 étapes, la vraie catégorie Vinted, chaque site suivi en direct jusqu'à « en ligne » relue.
  // (21 déc., publier-serie) Julien, après la vidéo d'Optisell : « je vais pouvoir faire ça sur VRM ». Beaucoup de photos, un article
  // chacune, fond propre au choix, analyse, grille « prêt / à vérifier », « Tout publier » — tout sur son appareil, gratuit.
  { id: 'publier-en-serie', date: '2026-12-21', titre: 'Publier en série, fond propre', phrase: 'Tes photos deviennent des articles prêts, gratuitement.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-n-plus]' },
  { id: 'publier-guide-direct', date: '2026-12-21', titre: 'Publier : guidé, suivi en direct', phrase: 'Vraies catégories Vinted, chaque étape vue, en ligne relue.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-pg-continuer]' },
  // (21 déc., nouvel-article) Julien : « on n'est pas du tout accompagné », « prix d'achat, c'est débile ». Cinq étapes,
  // l'analyse des photos remplit la fiche (champs « à vérifier » soulignés), le prix d'achat vient de l'achat relié.
  // (21 déc., offres-finales) Julien : « l'offre gratuite… 10 € l'extension avec absolument tout… 20 € absolument tout ».
  // (21 déc., achats-design) Julien : « tu peux faire beaucoup mieux », l'anneau « comme dans Kops ».
  { id: 'achats-cartes-retrait', date: '2026-12-21', titre: 'Retraits : grande photo, code, anneau', phrase: 'Le temps restant dans l’anneau, à côté du code.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-talon]' },
  // (21 déc., kops-retours) captures de Kops : « Retourne la commande avant le 28 déc. », Mondial Relay, « Télécharger ».
  { id: 'kops-retour-a-faire', date: '2026-12-21', titre: 'Kops : retour à faire, sur l’achat', phrase: 'Date limite lue, anneau et bordereau de retour.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-retour-af]' },
  // (21 déc., retraits) Julien : « tu me mets que les trucs où il y a des numéros », « si tu les as plus, tu les dégages »
  { id: 'retraits-numeros', date: '2026-12-21', titre: 'À retirer : seulement les colis à numéro', phrase: 'Retirés ou délai passé : ils sortent seuls.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-rp]' },
  // (21 déc.) Julien : « chaque nouvelle chose captée … en surbrillance, tant qu'on voit pas »
  { id: 'bordereaux-nouveaux', date: '2026-12-21', titre: 'Bordereau capté : il arrive sous tes yeux', phrase: 'De l’e-mail à « À envoyer », en surbrillance.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-arrivee-id]' },
  // (21 déc., numeros-achats, refonte d'Achats) Julien : « Kops… ça vient exactement du même endroit », « il faut quand même voir ceux qui viennent de Kops ».
  { id: 'achats-kops-une-liste', date: '2026-12-21', titre: 'Achats : Kops dans la liste Vinted', phrase: 'Marqués « via Kops », un filtre pour eux seuls.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fsc-site="kops"]' },
  // (21 déc., numeros-achats) Julien : « les nouveaux achats captés ne sont pas en surbrillance… sinon ça sert à rien ».
  { id: 'achats-nouveaux-surbrillance', date: '2026-12-21', titre: 'Achats : les nouveaux en surbrillance', phrase: 'Marqués « Nouveau » jusqu’à ce que tu les voies.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-av-nouveau="1"]' },
  // (21 déc., parametres-clairs) Julien : « dans les paramètres c'est assez brouillon, on comprend pas trop ». Dix groupes nommés
  // simplement, chacun avec sa ligne ; une phrase courte sous chaque réglage ; l'écran des automatismes en tête d'« Automatismes ».
  { id: 'parametres-clairs', date: '2026-12-21', titre: 'Paramètres : dix groupes, plus clairs', phrase: 'Connexions en tête : tout ce qui se branche.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 déc., scanner-introuvable) Julien (iPhone) : « Filigrane lu, article introuvable · Code k604622 » — l'article republié à la
  // main, sans N° ou retiré est trouvé ; la lecture se voit (photo balayée, « Photo 2 sur 3 »).
  { id: 'scanner-trouve-tout', date: '2026-12-21', titre: 'Scanner : chaque article filigrané retrouvé', phrase: 'Même republié à la main, sans N° ou retiré.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-fgs-menu]' },
  // (21 déc., bouton-plein-12) Julien : « les boutons arrondis comme ça, j'aime pas trop » — le bouton plein en rayon 12, partout.
  { id: 'bouton-plein-12', date: '2026-12-21', titre: 'Boutons pleins : coins nets, partout', phrase: 'Un seul rayon, plus de capsule arrondie.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 déc., scanner-colis) Julien : « je vise le code-barres d'un colis, VRM me montre l'article ». Le n° EXACT, même hors ligne.
  { id: 'scanner-colis', date: '2026-12-21', titre: 'Scanner un colis', phrase: 'Son article, son N° et le geste, même hors ligne.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-scc-menu]' },
  // (21 déc., fete-robot) Julien : « on garde la fête du robot […] tourner en rond autour de l'écran. Et après exploser en confetti. »
  { id: 'fete-robot-ventes', date: '2026-12-21', titre: 'Le robot fête chaque vente', phrase: 'Un tour de l’écran, puis des confettis.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted', 'vestiaire'] },
  // (21 déc., aposter-pas-su) La base refusait les ventes : « 0 à envoyer » s'affichait. Rien lu ⇒ « — » ; un compte pas lu ⇒ « au moins ».
  { id: 'a-envoyer-pas-su', date: '2026-12-21', titre: 'À envoyer : jamais 0 sans lecture', phrase: 'Un compte pas lu : « au moins », nommé.', tab: 'espace_vinted', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (21 déc., argent-pas-calcule) Bénéfice pas encore publié : Argent ne parle plus d'un « compte pas lu » d'un compte lu.
  { id: 'argent-pas-calcule', date: '2026-12-21', titre: 'Argent : « Pas encore calculé » ouvre Ma journée', phrase: 'Plus de « compte pas lu » quand le compte est lu.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 déc., vente-achat-kops) Julien : « relier une vente à un achat Kops » — docs/passation/2026-12-21-vente-achat-kops.md
  { id: 'vente-achat-kops', date: '2026-12-21', titre: 'Relier une vente à un achat Kops', phrase: 'Tes achats Kops dans « Relier un achat », marqués Kops.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fr-kops]' },
  // (21 déc., offres-finales) Julien : « l'offre gratuite… 10 € l'extension avec absolument tout… 20 € absolument tout ».
  // (24 déc., train 7) Ligne perdue dans une fusion (09f85f26e1), remise aux prix de la grille Essentiel (9,99 / 19,99).
  { id: 'offres-finales', date: '2026-12-21', titre: 'Trois offres : Gratuit, Starter, Pro', phrase: 'Gratuit, 9,99 € Starter, 19,99 € tout VRM.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-offres-n]' },
  // (21 déc., porte-entete-argent) Julien : « répartition par marque en camembert », « la carte plus haut, un camembert par pays »,
  // « les statistiques d'achat dans Argent » (src/RepartitionsArgent.jsx).
  { id: 'argent-marques-pays', date: '2026-12-21', titre: 'Argent : par marque et par pays', phrase: 'Touche une part pour voir ses ventes.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], cible: '[data-rep-marques]' },
  // (21 déc., kops-tout) Julien : « on capte également les points relais, enfin, on capte absolument tout de Kops ».
  // (21 déc., messages-favoris-21dec) Julien : favoris dans Messages — nouveaux à cocher, envoyés, « la prochaine fois » sauf s'ils écrivent.
  { id: 'messages-favoris', date: '2026-12-21', titre: 'Favoris dans Messages, à cocher', phrase: 'Envoie ou programme, sauf s’ils t’écrivent avant.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-msg-seg="favoris"]' },
  // (21 déc., niveau-revolut) Annonces : un seul « Filtres », les comptes dedans, la feuille Filtrer en tuiles vivantes.
  { id: 'niveau-revolut', date: '2026-12-21', titre: 'Filtres d’Annonces plus nets', phrase: 'Un seul menu Filtres, tailles par système, « À jour » visible.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 déc., nouveautes-21dec) Julien : « chaque nouvelle chose captée […] mise en surbrillance, tant qu'on ne l'a pas vue » (src/vu/).
  { id: 'captes-en-surbrillance', date: '2026-12-21', titre: 'Le nouveau en surbrillance', phrase: 'Ce qui arrive reste allumé jusqu’à ce que tu le voies.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'kops-points-relais', date: '2026-12-21', titre: 'Kops : le point relais de chaque achat', phrase: 'Arrive à montre le point, le code et tout Kops.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-aa-source="outil"]' },
  // (21 déc., lbc-transactions-fond) Julien : « tout doit être capté, sans avoir à naviguer » — ventes, achats et bordereaux
  // Leboncoin relus seuls toutes les 20 à 35 min par SA page ouverte (<lbc-tx-fond-regle> du fond).
  { id: 'lbc-transactions-seules', date: '2026-12-21', titre: 'Leboncoin : ventes captées sans rien ouvrir', phrase: 'Ventes, achats et bordereaux relus seuls, onglet ouvert.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  // (21 déc., repub-lbc-photos, ext. `repubretoucheslbc`) Julien a validé : les retouches de « Republier » valent aussi sur Leboncoin.
  { id: 'repub-photos-leboncoin', date: '2026-12-21', titre: 'Photos retouchées, aussi sur Leboncoin', phrase: 'Tourner, recadrer, retirer, réordonner avant de republier.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  // (21 déc., ext-offres, ext. 5.746) Julien : « les messages dans l'extension… c'est moche » ; « il faut qu'il annonce qu'il capte… pas de répétition ».
  { id: 'ext-messages-robot', date: '2026-12-21', titre: 'Extension : messages en bulles, bordereaux annoncés', phrase: 'Le fil comme sur Vinted ; chaque bordereau capté dit une fois.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (21 déc., orion-connecte, ext. 5.739) Sur iPhone, le tout petit panneau dit « Connecté à VRM ✓ » et l’adresse, une fois.
  { id: 'orion-connecte', date: '2026-12-21', titre: 'iPhone : « Connecté à VRM ✓ »', phrase: 'Dit une fois, avec ton adresse e-mail.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (21 déc., argent-tuiles) Le coordinateur : « trois rangées de choix empilées, allège », « trois capsules arrondies restent ».
  { id: 'stats-choix-calmes', date: '2026-12-21', titre: 'Statistiques : des choix plus calmes', phrase: 'La période rejoint Ventes et Achats.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-st2-ligne-cote]' },
  // (20 déc., argent-stats) Julien : « une partie à gauche sur la vente, une partie à droite sur l'achat », « des graphiques en bâton, mais beaux ».
  { id: 'stats-ventes-achats', date: '2026-12-20', titre: 'Statistiques : ventes et achats côte à côte', phrase: 'Montants, prix moyen, marques, provenance.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-st2-bloc="montants"]' },
  // (20 déc., entreprise-une-fois) Julien : « ça m'a encore proposé de renseigner mon entreprise ». Une invitation, une fois, pour de bon.
  { id: 'entreprise-une-fois', date: '2026-12-20', titre: 'Ton entreprise : demandée une seule fois', phrase: '« Non merci » suffit, tout reste dans Factures.', tab: 'invoices', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., codes-anti-robot) Julien : « empêche le spamming dans l'endroit où on remplit le code ». 8 chiffres, verrou après 5 faux.
  { id: 'codes-anti-robot', date: '2026-12-20', titre: 'Code de connexion mieux protégé', phrase: 'Cinq codes faux : le champ fait une pause.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., vendue-bandeau) Julien : « ça fait que me proposer ça tout en haut […] les annonces ne sont même plus en ligne ».
  { id: 'vendue-retirer-utile', date: '2026-12-20', titre: 'Vendu ailleurs : seulement ce qui reste', phrase: 'Une annonce encore en ligne ailleurs, un bouton.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['leboncoin', 'ebay', 'vestiaire', 'vinted'] },
  // (20 déc., refonte de l'onglet eBay) Julien : « c'est un peu bizarre, c'est mal foutu ». La grille des autres sites, des tuiles.
  { id: 'ebay-onglet-refait', date: '2026-12-20', titre: 'L’onglet eBay refait', phrase: 'Ventes, offres, messages, chiffres : une case chacun.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebe-accueil]' },
  // (20 déc., photo-compte-vinted) Julien : « j'ai pas ma photo de profil sur mon compte Vinted » : la photo captée part sans référent.
  { id: 'photo-compte-vinted', date: '2026-12-20', titre: 'Ta photo de profil Vinted revient', phrase: 'Sur chaque compte Vinted, partout dans VRM.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., relier-clair) Julien : « relier, beaucoup plus simple, beaucoup plus explicatif » ; « un fond gris qui n'est plus raccord ».
  { id: 'relier-cote-a-cote', date: '2026-12-20', titre: 'Relier : les deux côte à côte', phrase: 'La proposition dit pourquoi ; un toucher relie.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-glisser-ouvrir]' },
  // (20 déc., emails-utiles) Julien : « ça fait brouillon, autant aller regarder sa boîte mail ». « Tout » rangé par ce que VRM a compris, chaque ligne vers ce qu'elle concerne.
  { id: 'emails-ranges-par-nature', date: '2026-12-20', titre: 'E-mails rangés par ce que VRM comprend', phrase: 'Chaque e-mail mène à sa vente, son achat, son colis.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-mail-famille]' },
  // (20 déc., etiquetage-parcours-qui) « Bien démarrer » : « Qui numérote ? » se choisit de nouveau à l'étape 4 (la rangée ne menait nulle part).
  { id: 'parcours-qui-numerote', date: '2026-12-20', titre: 'Bien démarrer : qui numérote', phrase: 'Le choix est de retour à l’étape 4.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., autre-site) Nouveau → Publier → « Une annonce déjà en ligne » : SES annonces de chaque site, la recherche.
  { id: 'autre-site-liste', date: '2026-12-20', titre: 'Une annonce déjà en ligne, tous sites', phrase: 'Cherche-la par titre, marque ou N°, la fiche suit.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., lot etiquetage) Julien : « demander s'il veut imprimer le titre, ou le dernier numéro de son annonce… un système de SKU ».
  { id: 'etiquetage-sku', date: '2026-12-20', titre: 'Étiquetage : ta référence sur le bordereau', phrase: 'N° VRM, ta référence, le titre : à toi de choisir.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-etiq-section]' },
  // (20 déc., emails-sans-reclamer) Julien : « le "c'est à moi", c'est plus possible » — l'adresse de transfert attribuée décide.
  { id: 'emails-sans-reclamer', date: '2026-12-20', titre: 'E-mails : ton adresse de transfert décide', phrase: 'Plus de « C’est à moi » : chaque adresse a son vendeur.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., admin-animations) Pilotage : la vue d'ensemble (routes déjà réservées au propriétaire) ; Espace démo : la galerie.
  { id: 'pilotage-ensemble-galerie', date: '2026-12-20', titre: 'Pilotage : vue d’ensemble et galerie', phrase: 'Utilisateurs, usage, revenus ; chaque animation rejouable.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  // (20 déc., premiers-pas-sites) Julien : « la personne ne saura peut-être même pas que VRM propose ces 4 sites ».
  { id: 'robot-quatre-sites', date: '2026-12-20', titre: 'Le robot présente tes 4 sites', phrase: 'Et « Ajouter Leboncoin » dans Mes comptes, en un toucher.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-pps-ajouter]' },
  // (20 déc., demos-anim) Julien : « une souris qui va cliquer, le robot qui va parler, se déplacer ». Huit démos, sur des exemples.
  { id: 'demos-animees', date: '2026-12-20', titre: 'Voir comment ça marche, en 20 s', phrase: 'Une démo animée pour chaque geste, sur des exemples.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-demos]' },
  // (20 déc., offres 10/15/20 — remplace « Solo 20 €, Pro 25 € » du 19 déc.) Julien : « le gratuit c'est bien ; 15 € une
  // plateforme au choix ; 20 € toutes les plateformes » ; l'Extension 10 € sur Vinted ; 3 jours gratuits sans carte.
  { id: 'offres-10-15-20', date: '2026-12-20', titre: 'Gratuit, puis 10, 15 ou 20 €', phrase: 'Essai de 3 jours, sans carte bancaire.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-offres]' },
  // (20 déc., notifications-reglages) Julien : « qu’on voit les messages qu’on va recevoir » — chacune avec son aperçu, son interrupteur.
  { id: 'notifications-apercu', date: '2026-12-20', titre: 'Tes notifications, chacune avec son aperçu', phrase: 'Vois chaque notification, garde celles que tu veux.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-choix-notifs]' },
  // (20 déc., equipe-bientot) Julien : « mets-le arrive bientôt, on le fera plus tard ». Le mode équipe est mis de côté.
  { id: 'equipe-bientot', date: '2026-12-20', titre: 'Mode équipe : bientôt', phrase: 'Inviter un aide arrive plus tard.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc. soir, achats-retrait) Julien : « en route, il y a pas le transporteur ni l'endroit », « la vraie date limite … de vert à rouge ».
  { id: 'achats-ou-va', date: '2026-12-20', titre: 'Où arrive chaque achat en route', phrase: 'Transporteur, point et son type ; la date limite en couleur.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., achats-retrait) Julien : « ça ne met pas le bon endroit ni le bon code de retrait » (colis réacheminé consigne → agence).
  { id: 'retrait-reachemine', date: '2026-12-20', titre: 'Colis réacheminé : le bon point', phrase: 'La carte dit l’ancien point et le bon geste.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., repub-photos, ext. 5.740 `repubreglages`) Julien : le panneau Republier de l'app complet, comme celui de l'extension.
  { id: 'repub-reglages-app', date: '2026-12-20', titre: 'Republier : titre, prix et délai', phrase: 'Les réglages de l’extension, ici, avant de lancer.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-rr]' },
  // (20 déc., repub-photos, ext. 5.740 `repubretouches`) Julien : « retoucher moi-même », « avec les paramètres qu'on veut ».
  { id: 'repub-retoucher-photos', date: '2026-12-20', titre: 'Retouche chaque photo avant de republier', phrase: 'Tourner, recadrer, zoomer, réordonner : rien ne change sans toi.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-rt-articles]' },
  // (20 déc., robot-pourquoi) Julien : « le petit robot dise : je viens d'accepter une offre … parce que tu avais mis un prix plancher ».
  { id: 'robot-pourquoi', date: '2026-12-20', titre: 'Le robot dit pourquoi il agit', phrase: 'Offre, baisse, masquée : ce qu’il a fait, et pourquoi.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., offres-auto-message) Julien : « un prix minimum à accepter ; l'extension accepte toute seule, puis “Bonjour, je viens d'accepter votre offre” ».
  { id: 'offres-auto-message', date: '2026-12-20', titre: 'Offres acceptées seules, puis ton message', phrase: 'Prix mini sur la fiche ; message si conversation pas engagée.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., visite-extension) La fenêtre de l'extension : le robot montre en 5 pas ce qu'elle fait (vrm-visite.js).
  { id: 'visite-extension-robot', date: '2026-12-20', titre: 'Le robot te présente l’extension', phrase: 'Cinq pas : ce qu’elle lit, ses limites, le captcha.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (20 déc., repub-reconnu-20dec, ext. 5.735 `marquesrelevees`) Julien : « ça n'a pas reconnu l'ancienne annonce … ça m'a pas dit de la supprimer ».
  { id: 'repub-reconnu-seul', date: '2026-12-20', titre: 'Republiée : reconnue sans naviguer', phrase: 'Le filigrane lu, son N° repris, l’ancienne signalée.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., repub-description) Julien : « la description, VRM ne me l'a pas donnée » — fiche de sa page, puis coffre ; absente ⇒ dit.
  { id: 'repub-description', date: '2026-12-20', titre: 'Republier à la main : ta description', phrase: 'Un bouton la copie ; inconnue, VRM le dit.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., catalogue-vinted) docs/passation/2026-12-20-catalogue-vinted.md : marques, champs de chaque catégorie, ids pour publier seul.
  { id: 'catalogue-vinted', date: '2026-12-20', titre: 'Les vraies listes de Vinted', phrase: 'Marque, taille, état : les choix de Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-cv-choisir-marque]' },
  // (20 déc., vc-capture) Julien : « ça s'appelle pas des favoris, c'est des personnes intéressées, dans la cloche » ; « l'extension doit s'adapter ».
  { id: 'vc-interesses-cloche', date: '2026-12-20', titre: 'Vestiaire : les personnes intéressées', phrase: 'Lues dans la cloche, même si Vestiaire change.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (20 déc., lbc-ventes-fausses) Julien : « des ventes bizarres… 19 annonces au lieu de 6… mes messages pas lus ».
  { id: 'lbc-ventes-justes', date: '2026-12-20', titre: 'Leboncoin : seules tes vraies ventes', phrase: 'Achats à part, annonces en pause hors ligne, messages relus.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  // (20 déc., remettre-stock-copier) Julien : la place du Stock revient sur « À envoyer », « Copier » au comptoir, et l'aide
  // « Un ordinateur toujours allumé » (Paramètres → Aide).
  { id: 'stock-copier-ordi', date: '2026-12-20', titre: 'Où dans le stock, Copier le code', phrase: 'La place sur « À envoyer », Copier au comptoir.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'aide-ordinateur-allume', date: '2026-12-20', titre: 'Aide : un ordinateur toujours allumé', phrase: 'Cinq étapes, puis ton iPhone pilote le reste.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-ordinateur-allume]' },
  // (20 déc., scanner-filigrane) Julien : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».
  { id: 'scanner-filigrane', date: '2026-12-20', titre: 'Scanner une photo', phrase: 'VRM dit si elle porte ton filigrane, et son N°.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-fgs-menu]' },
  // (20 déc., achats-boutons) Julien : « laisse en liste tout le temps », « le logo cops », « les mêmes boutons », « hors plateforme… mieux accompagné ».
  { id: 'achats-liste-hors', date: '2026-12-20', titre: 'Achats : une liste, un achat hors plateforme guidé', phrase: 'Logo Kops, mêmes boutons, et une feuille en six étapes.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-achat-hors-entree]' },
  // (19 déc., compte-ajoute, ext. 5.724 `compteajoute`) Julien : « une animation dans VRM quand un compte est ajouté ».
  // (20 déc., robot-differences, `robotdiff`) Julien : le robot nomme chaque changement au lieu des nombres.
  { id: 'robot-nomme-changements', date: '2026-12-20', titre: 'Le robot nomme ce qui change', phrase: '« 1 nouvelle vente : veste en jean, 45 € ».', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (20 déc., orion-connexion, ext. 5.729 `orioncode`) La carte de l'extension sur iPhone (Orion) : le code par e-mail d'abord, verrou anti-robot.
  { id: 'orion-code-mail', date: '2026-12-20', titre: 'iPhone : l’extension se connecte par code', phrase: 'Ton e-mail, le code reçu : aucun autre onglet.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (20 déc., relecture-fond, ext. 5.728 `relecturefond`) Julien : « il faut que je navigue sur Vinted pour que ça lise ».
  { id: 'relu-sans-naviguer', date: '2026-12-20', titre: 'Tes annonces relues sans naviguer', phrase: 'Un onglet ouvert suffit : Vinted, Vestiaire, Leboncoin.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 déc., logo-extension-sites) Julien, à l'ordinateur : le logo de l'application en tête de la barre, le voyant de l'extension à côté.
  { id: 'logo-voyant-extension', date: '2026-12-20', titre: 'Le vrai logo, et le voyant de l’extension', phrase: 'À côté du logo : allumée, sur combien de navigateurs.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-ie]' },
  { id: 'compte-ajoute-anim', date: '2026-12-19', titre: 'Un compte ajouté, sa photo en grand', phrase: 'VRM, l’extension, Kops : une animation l’annonce.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., apprentie-publier, ext. 5.722 `gesteappris`) Julien : « que VRM apprenne à publier automatiquement une annonce ».
  { id: 'publier-lbc-appris', date: '2026-12-19', titre: 'Publier sur Leboncoin, appris de ta main', phrase: 'Un toucher, puis chaque étape cochée jusqu’à l’annonce vue.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['leboncoin'], cible: '[data-ea-publier-lbc]' },
  // (19 déc., reauth-renvoyer) Réglages → Changer mon mot de passe : un nouveau code sur SON toucher, après 60 s.
  { id: 'mdp-renvoyer-code', date: '2026-12-19', titre: 'Mot de passe : renvoyer le code', phrase: 'Pas reçu ? Redemande un code après 60 s.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., parite-sites, ext. 5.711 `vcrelirearticles` `lbcinteret`) Julien : « les messages aux favoris sur Leboncoin, Vestiaire […] ça n'a jamais marché ».
  { id: 'favoris-lbc-vc', date: '2026-12-19', titre: 'Message aux intéressés Leboncoin et Vestiaire', phrase: 'Le message est proposé, tu choisis, VRM l’envoie.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['leboncoin', 'vestiaire'] },
  // (19 déc., relances-offres, ext. 5.713 `relancesregles`) Julien : « la relance pour une personne à qui on a fait une offre […] et qui n'a pas acheté ».
  { id: 'relances-regles', date: '2026-12-19', titre: 'Règles de relance prêtes', phrase: 'Offre sans achat, merci, évaluation, « dispo ? ».', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (19 déc., stats-vendeur) Julien : « améliore tout ce qui est statistique chez l'utilisateur » — docs/passation/2026-12-19-stats-vendeur.md.
  { id: 'mes-chiffres', date: '2026-12-19', titre: 'Mes chiffres : tes statistiques, tous sites', phrase: 'Panier, délai, bénéfice, pays, favoris : chaque nombre se touche.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-svd-entree]' },
  // (19 déc., retrait-meme-point) Julien : le même casier en deux cartes, les mêmes codes — docs/passation/historique-colis-retraits.md (fin).
  // (19 déc., achats-refonte) Julien : « trop brouillon… pas compréhensible ». La tête « À retirer », UN bouton « Filtres ».
  { id: 'achats-refonte', date: '2026-12-19', titre: 'Achats plus clair', phrase: 'Ce qui t’attend en tête, un seul bouton Filtres.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., achats-destination, ext. 5.714 `achatsdest`) Julien : « sur tous les achats, voir où ça va aller, comme dans Kops ».
  { id: 'achats-destination', date: '2026-12-19', titre: 'Arrive à : le point de chaque achat', phrase: 'Lu avec son n° de suivi, dès le paiement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'retrait-meme-point', date: '2026-12-19', titre: 'Un point relais, une seule carte', phrase: 'Le même colis vu deux fois ne compte qu’une fois.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., filigrane-net) Julien : « ça enregistre plusieurs fois les photos », « la photo de VRM, une qualité de merde ».
  { id: 'photos-nettes-une-fois', date: '2026-12-19', titre: 'Republier : photos nettes, une seule fois', phrase: 'La pleine taille de chaque photo, jamais deux fois dans ta galerie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (19 déc., stock-a-ranger) Julien : « que les articles qui sont en ligne, ou qui sont en fiche de préparation ».
  { id: 'stock-a-ranger', date: '2026-12-19', titre: 'À ranger : en ligne et fiches à poster', phrase: 'Les quatre sites, avec leur logo, rien de deviné.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., histoire-sans-identifiants, repris de #2080 — audit visuel #14) la frise de la fiche dit sa source en mots.
  { id: 'histoire-sans-identifiants', date: '2026-12-19', titre: 'Histoire : la source en mots', phrase: '« Ton annonce », « ta commande » ; les numéros restent en bulle.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., transporteur-juste) Julien : « j'ai fait une vente sur DHL […] tu appelles ça GLS » ; « on ne peut pas avoir transporteur inconnu ».
  { id: 'transporteur-juste', date: '2026-12-19', titre: 'Le bon transporteur sur chaque vente', phrase: 'Lu sur ton bordereau : DHL, GLS, Vinted Go, Chronopost.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vr-transport]' },
  // (19 déc., sans-doublons) Julien : « c'est ce genre de choses qui sont débiles » (« Créer un groupe » offert deux fois).
  { id: 'sans-doublons', date: '2026-12-19', titre: 'Chaque geste à un seul endroit', phrase: 'Les boutons en double ont disparu des écrans.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., app-intelligente) Julien : « une forme un peu d'intelligence… s'adapter parfaitement à la personne » — docs/passation/2026-12-19-app-intelligente.md.
  { id: 'robot-guide', date: '2026-12-19', titre: 'Le robot t’accompagne', phrase: 'Un conseil adapté à toi, au bon moment.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-robot]' },
  // (19 déc., onglets-sites) Barre fixe pour tous ; plusieurs sites prouvés ⇒ un groupe « Sites » dans Plus, l'essentiel de chacun.
  { id: 'onglets-sites', date: '2026-12-19', titre: 'Tes sites rangés dans Plus', phrase: 'La barre ne change plus. Plusieurs sites : le groupe Sites.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., communaute-separee) « La carte des revendeurs : il y a le groupe et en dessous les statistiques… pas du tout séparé. »
  { id: 'communaute-separee', date: '2026-12-19', titre: 'Communauté : revendeurs et groupes séparés', phrase: 'Un choix en haut. Chaque groupe sur sa page.', tab: 'communaute', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-cm-portee-choix]' },
  // (19 déc., extension-etat-visible) Julien : « on ne voit pas quand l'extension est connectée ». src/etatExtension/.
  { id: 'voyant-extension', date: '2026-12-19', titre: 'Voir si l’extension est connectée', phrase: 'Chaque compte, sa dernière lecture et ce que tu peux faire.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['extension'], cible: '[data-voyant]' },
  // (19 déc., clic-partout, 3e tour) Ventes : la touche « Imprimer » de chaque rangée (src/natif/ecrans/Ventes.jsx `BoutonImprimerLigne`,
  // src/ecrans/Comptabilite.jsx `imprimerLigne`) — le PDF s'ouvre au toucher, rien devant (banc imprimer-ligne).
  { id: 'imprimer-ligne-19dec', date: '2026-12-19', titre: 'Imprimer directement depuis chaque vente', phrase: 'Le bordereau s’ouvre au toucher, sans fiche devant.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vn-imprimer-ligne]' },
  // (19 déc., clic-partout, 2e tour) src/messagesSiteLien.js, src/natif/ecrans/Aujourdhui.jsx (panne), traductions Leboncoin/eBay/aide.
  { id: 'clic-partout-19dec-2', date: '2026-12-19', titre: 'Messages : un lien ouvre son site', phrase: 'Base injoignable : imprimer s’éteint et dit pourquoi.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., clic-partout) src/statsPanorama.js `eurSiteConnu`, src/abonnement/PlansSoloPro.jsx, src/natif/v3.css : corrections vues en cliquant partout.
  { id: 'clic-partout-19dec', date: '2026-12-19', titre: 'Statistiques : un site pas lu dit « — »', phrase: 'Titres sur deux lignes nets ; Solo à un compte, sans bandeau.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 déc., stock-sans-vendus) Julien : « le stock me propose de ranger des articles qui sont vendus, c'est débile ».
  { id: 'stock-sans-vendus', date: '2026-12-19', titre: 'Le Stock ne propose plus les vendus', phrase: 'À expédier avec sa case ; expédié, il sort seul.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stx="aexpedier"]' },
  // (18 déc., republier-choix, ext. 5.705 `repubchoix`) Julien : « demander si elle veut que VRM publie tout de suite ou […] brouillon ».
  { id: 'photos-nettes-ventes', date: '2026-12-19', titre: 'Photos des ventes nettes', phrase: 'La plus grande taille connue, jamais une vignette agrandie.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'republier-choix', date: '2026-12-18', titre: 'Republier : tout de suite ou brouillon', phrase: 'Un toucher : en ligne vite, après ton délai, ou brouillon.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (18 déc., ebay-direct-defaut) Julien : « Active les notifications eBay en temps réel » — allumé par défaut, éteignable.
  { id: 'ebay-direct-defaut', date: '2026-12-18', titre: 'eBay en direct, allumé pour tous', phrase: 'Ventes, offres et questions eBay arrivent tout de suite.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-edirect-choix]' },
  { id: 'ca-prix-de-vente', date: '2026-12-18', titre: 'CA déclaré au prix de vente', phrase: 'eBay et Vestiaire : les frais comptent en charges.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['ebay', 'vestiaire'] },
  { id: 'accueil-une-carte', date: '2026-12-18', titre: 'Un seul accueil pour commencer', phrase: 'Une carte, un geste, l’étape où tu en es.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-guide-rang]' },
  // (18 déc., Julien : « j'aime pas trop la configuration des boutons ») Annonces, Ventes, Achats : un seul choix de statut — docs/passation/2026-12-18-statuts-maquettes.md.
  { id: 'statuts-une-ligne', date: '2026-12-18', titre: 'Statuts sur une ligne, partout pareil', phrase: 'Annonces, Ventes et Achats : chaque statut avec son nombre.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stc]' },
  // (18 déc., ventes-email-annonces) Julien : « dans Annonces, les vendus par e-mail, je ne vois pas cette vente ».
  { id: 'ventes-email-annonces', date: '2026-12-18', titre: 'Ventes reçues par e-mail, aussi dans Annonces', phrase: 'Visibles même sans annonce lue ; un toucher ouvre la vente.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-vm-annonces]' },
  // (18 déc., scanner-colis) src/lecteurCodesOptions.js, src/ScannerRetrouver.jsx : plusieurs codes par étiquette, QR en négatif, cadre sobre.
  { id: 'scanner-colis-net', date: '2026-12-18', titre: 'Le scanner lit chaque code du colis', phrase: 'Code-barres, QR ou code de retrait : la bonne fiche.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (18 déc., relier-achat-suggestions) Julien : « que ça propose des vraies annonces qui ont un rapport » — docs/passation/2026-12-18-relier-achat-suggestions.md.
  { id: 'relier-proches', date: '2026-12-18', titre: 'Relier : les bons articles d’abord', phrase: 'Même marque, même modèle, les plus récents en tête.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (18 déc., vendue-retirer-partout) docs/passation/2026-12-18-vendue-retirer-partout.md : une vente vue par e-mail sonne « à retirer sur les autres ».
  { id: 'vendu-email-retirer', date: '2026-12-18', titre: 'Vendu par e-mail : retire-le ailleurs', phrase: 'Une notification dit le N° et les sites où il reste.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-rpg-raison="email"]' },
  // (18 déc., confort, idée 3) Réglages → Bandeau d'incident : une phrase de Julien vue par tous, fermable.
  { id: 'bandeau-incident', date: '2026-12-18', titre: 'Un bandeau d’incident pour tous', phrase: 'Ta phrase en haut de l’app, chez chaque vendeur.', tab: 'settings', pour: 'proprietaire', mode: 'tous', sites: ['tous'] },
  // (18 déc., pilotage-admin) docs/passation/2026-12-18-pilotage-admin.md : la mesure d'usage, coupable d'un toucher.
  { id: 'aider-ameliorer', date: '2026-12-18', titre: 'Aider à améliorer VRM', phrase: 'Les écrans et boutons utilisés, jamais tes données. Coupable en Réglages.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-usage-aide]' },
  // (18 déc., communaute-discord) Julien : « veux-tu m'ajouter sur Discord ? » remplace les messages entre vendeurs.
  // (18 déc., communaute-suite) Palmarès par critère (ventes, vendu, paniers, achats, dépense), groupe créé animé.
  { id: 'communaute-palmares', date: '2026-12-18', titre: 'Communauté : six palmarès', phrase: 'Ventes, vendu, achats, paniers moyens. Montants si tu partages.', tab: 'communaute', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-pm-criteres]' },
  { id: 'communaute-demande-discord', date: '2026-12-18', titre: 'Communauté : m’ajouter sur Discord ?', phrase: 'Une question, Oui ou Non, puis Discord. Plus de messages.', tab: 'communaute', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-dd-carte]' },
  // (18 déc., stats-comme-journee) Julien : « beaucoup plus Apple, inspire-toi de Ma journée » — Statistiques en questions.
  { id: 'stats-comme-journee', date: '2026-12-18', titre: 'Statistiques claires, comme Ma journée', phrase: 'Une question par carte : vendu, gagné, ce qui part vite.', tab: 'dashboard', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stq="vendu"]' },
  // (18 déc., sans-cle-detourage) docs/passation/2026-12-18-sans-cle-detourage.md : plus aucune clé de détourage ; tuto + choix + fond.
  { id: 'studio-tuto-fond', date: '2026-12-18', titre: 'Studio photo : tuto et fond au choix', phrase: 'Détourer ou non, sur ton fond, sans clé.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (18 déc., ext. 5.700, kops-requetes) Kops lus par requêtes, sans piloter ; leurs conversations par compte.
  // (18 déc., kops-capte) Julien : « dans les achats, un endroit Kops comme pour les comptes Vinted ».
  { id: 'achats-kops-comptes', date: '2026-12-18', titre: 'Kops dans Achats, ses comptes au choix', phrase: 'Touche Kops, puis choisis un ou plusieurs comptes.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-fsc-site="kops"]' },
  { id: 'kops-messages-comptes', date: '2026-12-18', titre: 'Kops dans Messages, compte par compte', phrase: 'Ses conversations lues, sans rien piloter sur Kops.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-messages-kops]' },
  // (18 déc., rangees-articles) docs/passation/2026-12-18-rangees-articles.md : les cases des articles comme Kops.
  { id: 'rangees-articles', date: '2026-12-18', titre: 'Tes articles en rangées nettes', phrase: 'Prix et compte sous le titre, « il y a 4 h ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-tt-meta]' },
  // (18 déc., rangee-kops) Julien : « le même visuel que Kops pour les cases avec les articles » — la rangée d'une conversation.
  { id: 'messages-rangee-kops', date: '2026-12-18', titre: 'Messages : l’article à droite, le compte', phrase: 'Pseudo, compte, « il y a 6 min », l’article en vignette.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-fil-article]' },
  // (18 déc., publier-relier-gestes) audit d'usage n°2, 3, 5, 6, 8 : la fiche relie l'achat sûr en un toucher, « En file » dit.
  { id: 'fiche-achat-sur', date: '2026-12-18', titre: 'Fiche : l’achat sûr en un toucher', phrase: '« C’est le même » relie, « En file » attend.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (18 déc., veille-chiffres-silence) Julien : « encore un truc de débile » — la veille des chiffres et le contrôle de nuit ne sonnent plus.
  { id: 'controles-sans-notification', date: '2026-12-18', titre: 'Plus de « chiffre à vérifier » en notification', phrase: 'Les contrôles internes restent dans « Tout va bien ? ».', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (18 déc., republier-main-propre) Julien : une Puma republiée à la main, VRM lui proposait des Nike. Même compte, apparue après, même marque.
  { id: 'republier-main-propre', date: '2026-12-18', titre: 'Republier à la main, en trois pas', phrase: 'VRM retrouve seul la nouvelle annonce.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (18 déc., connexion-encre) La page de connexion « Encre » : docs/passation/2026-12-18-inscription-connexion.md §5.
  { id: 'connexion-encre', date: '2026-12-18', titre: 'Une page de connexion plus simple', phrase: 'Une colonne, un seul bouton plein, Google à côté.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., securite-serveur, S3-2) Réglages → Widget iPhone : renouveler la clé de l'adresse.
  // (18 déc., identite-sites) src/ecrans/IdentiteSite.jsx : chaque espace de site a son bloc d'identité (proposition, Julien choisit).
  // (18 déc. soir) « cases-photos » retirée le 19 déc. : l'onglet d'un site refait n'a plus de cases à photos (onglets-sites).
  { id: 'identite-sites', date: '2026-12-18', titre: 'Chaque site a son visage', phrase: 'Vinted, Leboncoin, eBay, Vestiaire : on sait où on est.', tab: 'espace_vinted', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], cible: '[data-identite]' },
  // (17 déc., accessibilite-17dec) docs/passation/2026-12-17-accessibilite.md : champs visibles en sombre, annonces au clavier, gris lisibles.
  { id: 'accessibilite-17dec', date: '2026-12-17', titre: 'Plus lisible en sombre, tout au clavier', phrase: 'Champs bien délimités, textes gris lisibles, annonces ouvertes au clavier.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., etats-erreur) docs/audits/2026-12-17-erreurs.md : une panne dite une fois, avec la bonne cause et l'heure de reprise.
  { id: 'etats-erreur', date: '2026-12-17', titre: 'Une panne dite une fois, avec sa cause', phrase: 'Trop de demandes : l’heure où ça reprend. Sinon, « — ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., favoris-marchent, ext. 5.690) Vestiaire : la conversation s'ouvre comme la page l'ouvre ; Vinted reprend seul après une attente.
  { id: 'favoris-marchent', date: '2026-12-17', titre: 'Favoris : Vestiaire repart, Vinted reprend seul', phrase: 'Ouvre un j’aime dans la cloche Vestiaire, puis envoie.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted', 'vestiaire'] },
  // (17 déc., orion-annonces, ext. 5.691) docs/passation/2026-12-17-orion-annonces.md : l'iPhone relit toutes ses annonces.
  { id: 'orion-annonces', date: '2026-12-17', titre: 'iPhone : toutes tes annonces relues', phrase: 'Le robot ne parle plus de modération.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (17 déc., capte-tout) docs/passation/2026-12-17-capte-tout.md : évaluations, abonnés, favoris, restrictions, badges captés (ext. 5.692.0).
  // (17 déc., capte-tout) la note d'un membre ouvert sur vinted.fr, par SON identifiant, dans la fiche d'une vente et le fil.
  { id: 'note-acheteur-vu', date: '2026-12-17', titre: 'La note de l’acheteur dans la vente', phrase: 'Un membre ouvert sur Vinted montre sa note ici.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'capte-tout-vinted', date: '2026-12-17', titre: 'Vinted : évaluations, abonnés, restrictions captés', phrase: 'Ce que tes pages Vinted montrent arrive dans Santé des comptes.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-sc-vu]' },
  { id: 'widget-nouvelle-cle', date: '2026-12-17', titre: 'Widget iPhone : nouvelle clé', phrase: 'L’ancienne adresse cesse, recolle la nouvelle.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., anneau-delai) Julien : « la date limite de retrait comme ça » (capture) — le délai en anneau, à retirer et à envoyer.
  { id: 'anneau-delai', date: '2026-12-17', titre: 'Le délai en un coup d’œil', phrase: 'Un petit anneau et « 4 j » : à retirer, à envoyer.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-anneau], [data-vt-anneau]' },
  // (17 déc., notifications-choix) docs/passation/2026-12-17-notifications-accueil.md : un interrupteur par événement et par site.
  { id: 'notifs-par-site', date: '2026-12-17', titre: 'Notifications au choix, site par site', phrase: 'Vente, offre, colis, bordereau, paiement : allume ce que tu veux.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-notif-sites]' },
  // (17 déc., aujourdhui-reel) Julien prenait les « ••• » de l'œil pour un chargement bloqué : la pastille le dit à côté du grand chiffre.
  { id: 'montants-caches-pastille', date: '2026-12-17', titre: 'Montants cachés : c’est dit à l’écran', phrase: 'Les « ••• » ne sont plus pris pour un chargement ; un toucher les remontre.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-pastille-montants]' },
  // (17 déc., aujourdhui-reel) La carte « Vendue sur » en tête d'Aujourd'hui dit où l'article est encore en ligne (avant : « 0 sur 1 »).
  { id: 'retrait-carte-ou', date: '2026-12-17', titre: 'Vendue : on voit où elle reste', phrase: 'La carte dit le site où l’article est encore en ligne.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-rpg-carte-reste]' },
  // (17 déc., sans-moderation) docs/passation/2026-12-17-sans-moderation.md : l'alerte « Vinted a modéré ce compte » retirée (ext. 5.683.0).
  { id: 'sans-moderation', date: '2026-12-17', titre: 'Plus d’alerte « compte modéré »', phrase: 'Ni message, ni notification, le robot ne s’arrête plus pour ça.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., prod-1449) Le robot dit TOUT ce qu'il capte : chaque envoi, refus, lecture sautée, « rien de neuf » (ext. 5.684.0).
  { id: 'robot-dit-tout-envois', date: '2026-12-17', titre: 'Le robot dit tout ce qu’il envoie', phrase: 'Chaque envoi à VRM, refus ou lecture sautée, avec l’heure.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (17 déc., dernieres-ventes-trois) Aujourd'hui : 3 ventes = 3 vignettes, plus de 4e carré gris vide.
  { id: 'dernieres-ventes-sans-vide', date: '2026-12-17', titre: 'Dernières ventes : plus de carré vide', phrase: 'Une vignette par vente, rien d’autre.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., vestiaire-passu) Argent : un montant versé illisible ne fait plus « 0,00 € · 0 vente » — « — » et la raison.
  { id: 'argent-finalisees-passu', date: '2026-12-17', titre: 'Montant illisible : « — », plus 0 €', phrase: 'Argent ne compte jamais un montant pas lu.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (17 déc., ebay-seul) Aujourd'hui et Argent d'un vendeur sans Vinted : commandes eBay à expédier, marque du site, un nombre une fois.
  { id: 'ebay-seul-journee', date: '2026-12-17', titre: 'Commandes eBay à expédier sur Aujourd’hui', phrase: 'eBay fournit l’étiquette : le bouton ouvre tes commandes.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (17 déc., republier-simple) docs/passation/2026-12-17-republier-simple.md : republier en trois écrans calmes, éditeur de photo comme Photos.
  { id: 'republier-simple', date: '2026-12-17', titre: 'Republier plus simple, photo comme l’iPhone', phrase: 'Choisir, confirmer, suivre chaque article ; retouche en grand.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-choix-republier]' },
  // (17 déc., lots-achetes) docs/passation/2026-12-17-lots-achetes.md : ce qu'un lot acheté a déjà rapporté, sur son prix.
  { id: 'lots-achetes', date: '2026-12-17', titre: 'Suivi de tes lots achetés', phrase: '160 € récupérés sur 300 €, article par article, case par case.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-achat-lot-suivi]' },
  // (17 déc., articles-dorment) src/pairesDorment.js, src/natif/ecrans/PairesDorment.jsx : quatre sites, tri, sélection, « Publier aussi »
  { id: 'articles-dorment', date: '2026-12-17', titre: 'Articles qui dorment : agir en un toucher', phrase: 'Republier, baisser au plancher, publier ailleurs, un ou plusieurs.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] },
  // (17 déc., annonces-filtres) docs/passation/2026-12-17-annonces-filtres.md : Filtrer par marque, taille, couleur, compte, plateforme ; trier par prix.
  { id: 'annonces-filtres', date: '2026-12-17', titre: 'Filtrer par marque, taille et couleur', phrase: 'Annonces → Filtrer ; trier par prix, compte ou plateforme.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-af-filtrer]' },
  // (17 déc., lot-annule) docs/passation/2026-12-17-lot-annule.md : « Vente annulée sur Vinted ? », « Peut-être faux » sous le chiffre.
  { id: 'vente-annulee-vinted', date: '2026-12-17', titre: 'Vente annulée sur Vinted ? Un toucher', phrase: 'Elle sort des envois et du chiffre d’affaires, réversible.', tab: 'cat_ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., tablette) docs/passation/2026-12-17-tablette.md : l'iPad en portrait, écrans et coque d'accord.
  { id: 'tablette-portrait', date: '2026-12-17', titre: 'iPad en portrait : tout tient', phrase: 'Fiche, Paramètres, Messages et Argent à la bonne largeur.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'automatismes-clairs', date: '2026-12-17', titre: 'Automatisations : un interrupteur, une explication', phrase: 'Ce qu’il ferait maintenant, ses gardes, puis Allumer.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], cible: '[data-auto-groupe]' },
  // (17 déc., squelette-entete) docs/passation/2026-12-17-squelette-entete.md : le vrai titre et la barre d'onglets dès la première image.
  { id: 'titre-des-l-ouverture', date: '2026-12-17', titre: 'Le titre et les onglets tout de suite', phrase: 'Pendant le chargement, seules les données restent grises.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., messages-copie) docs/passation/2026-12-17-ouverture-instantanee.md §6 : Messages a enfin sa copie, rien ne bouge.
  { id: 'messages-tout-de-suite', date: '2026-12-17', titre: 'Messages s’ouvre tout de suite', phrase: 'Tes conversations s’affichent aussitôt, sans saut.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., ouverture instantanée) docs/passation/2026-12-17-ouverture-instantanee.md : la dernière copie reste montrée après une mise en ligne.
  { id: 'ouverture-apres-mise-a-jour', date: '2026-12-17', titre: 'Ouverture immédiate, même après une mise à jour', phrase: 'Tes derniers chiffres tout de suite, puis relus sur place.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., finitions) Un total incomplet : la somme connue, et ce qui manque nommé dessous (plus « au moins » ni « pas tout lu »).
  { id: 'manque-nomme', date: '2026-12-17', titre: 'Ce qui manque, dit en clair', phrase: 'La somme connue, et dessous : 3 ventes sans montant.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., partager-mois) src/partageMois.js, src/natif/partageMoisImage.js, src/natif/ecrans/PartagerMois.jsx : l'image du mois
  { id: 'partager-mois', date: '2026-12-17', titre: 'Partager mon mois en une image', phrase: 'Montants ou pourcentages, sans nom ni pseudo.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] },
  // (17 déc., hors-ligne-pareil) Julien : hors ligne, l'app reste EXACTEMENT la même (écrans, photos déjà vues), un badge Wi-Fi barré « Hors ligne » et « Recharger ».
  { id: 'hors-ligne-pareil', date: '2026-12-17', titre: 'Hors ligne, la même app', phrase: 'Tes écrans et photos restent, un badge dit « Hors ligne ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., actions-groupees) docs/passation/2026-12-17-actions-groupees.md : Sélectionner comme Photos, la barre du bas.
  { id: 'actions-groupees', date: '2026-12-17', titre: 'Sélectionner plusieurs articles d’un coup', phrase: 'Baisser, republier, masquer, modifier : jamais sous le plancher.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire'], cible: '[data-ag-selectionner]' },
  // (16 déc., republier-galerie) Republier à la main : un toucher met les photos dans Photos (iPhone), lots si refus, suivi.
  { id: 'achats-comptes-tot', date: '2026-12-17', titre: 'Achats : « Comptes » tout de suite', phrase: 'Le filtre des comptes se touche dès l’ouverture.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., retours-litiges) src/retoursLitigesCas.js, src/natif/ecrans/CasRetours.jsx : un cas par vente, tous sites, « À vérifier » visible
  { id: 'retours-litiges', date: '2026-12-17', titre: 'Retours et litiges : un cas par vente', phrase: 'Le prochain pas, la date limite lue, retour en stock.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vinted', 'ebay', 'leboncoin', 'vestiaire'] },
  // (16 déc., messages-restes) repris de #2031 : la raison sur la carte d'offre, « Toutes · Non lues » partout.
  { id: 'porte-monnaie-entier', date: '2026-12-17', titre: 'Porte-monnaie lisible en entier', phrase: 'La couverture passe sous le libellé : « 1 compte sur 2 ».', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., Julien : « N° posé tout seul ») src/sansFiligrane.js : plus de question, le N° neuf se lit dans la fiche (remplace « sans-filigrane-numero », 13 déc.).
  { id: 'sans-filigrane-seul', date: '2026-12-17', titre: 'Sans filigrane : le N° se pose seul', phrase: 'Plus de question ; tu le changes dans la fiche.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., moderation-ventes) une annonce absente n'est plus « modérée » tant que les ventes du compte ne sont pas relues (ext. 5.677.0).
  { id: 'moderation-ventes', date: '2026-12-17', titre: 'Plus de fausse alerte « compte modéré »', phrase: 'Une annonce absente est peut-être vendue : VRM attend tes ventes.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (17 déc., securite-reauth) docs/passation/2026-12-17-securite.md : un code reçu par e-mail avant de changer de mot de passe.
  { id: 'mdp-code-email', date: '2026-12-17', titre: 'Mot de passe : un code par e-mail', phrase: 'Pour le changer, VRM t’envoie d’abord un code.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., textes-audit) docs/audits/2026-12-17-textes.md : les textes qui disaient « pas su », « lecture », « à dater » parlent clair.
  { id: 'textes-clairs', date: '2026-12-17', titre: 'Des messages plus clairs, plus courts', phrase: 'Pannes, ventes pas à jour, sauvegarde : dit simplement.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., finitions) Le bouton plein : rond, à l'encre du thème, partout (Connexions, Extension, eBay compris).
  { id: 'bouton-plein-unique', date: '2026-12-17', titre: 'Le même bouton principal partout', phrase: 'Rond, à l’encre du thème, sur chaque écran.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., recap-pdf-17dec) docs/passation/2026-12-17-recap-pdf.md : Argent → ⋯ → Récap comptable : un mois, un trimestre, une année, en PDF.
  { id: 'recap-pdf-periode', date: '2026-12-17', titre: 'Ton récap comptable en PDF', phrase: 'Argent, ⋯ : un mois, un trimestre ou une année.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., favoris-centre) docs/passation/2026-12-17-favoris-automatismes.md : tous les favoris dans l'app, choisir et écrire.
  { id: 'favoris-centre', date: '2026-12-17', titre: 'Tous tes favoris, et à qui écrire', phrase: 'Filtre, coche, écris : offre et rythme dits avant l’envoi.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted', 'vestiaire', 'leboncoin', 'ebay'], cible: '[data-fc-ecrire]' },
  // (17 déc., traductions-17dec) docs/audits/2026-12-17-traductions.md : montants, dates et titres dans la langue choisie (l'euro reste l'euro).
  { id: 'traductions-17dec', date: '2026-12-17', titre: 'Montants et dates dans ta langue', phrase: 'En anglais « €183.00 », en allemand « 1.680,50 € ».', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., argent-fiche-achats) Argent : la raison d'un « — » dite, liste du bas groupée ; fiche : « Achat — » ouvre la saisie.
  { id: 'argent-fiche-clair', date: '2026-12-17', titre: 'Argent et fiche plus lisibles', phrase: 'Bénéfice expliqué, liste du bas groupée, prix d’achat en un toucher.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., studio-suite) Julien : « après le filigrane, on ne me propose plus rien » : la suite, et « En préparation ».
  { id: 'studio-suite', date: '2026-12-17', titre: 'Après le filigrane : préparer l’annonce', phrase: 'Ou plus tard : l’article attend « En préparation » au studio.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., sans-bordures-feuilles) La nuit, plus de contour autour des cartes, champs et cases ; les « ⋯ » au même style.
  { id: 'sans-bordures', date: '2026-12-17', titre: 'Plus de contours, des menus pareils', phrase: 'Cartes en aplat ; chaque « ⋯ » a le même style.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., vinted-menu-journee) src/ecrans/EspaceSite.jsx : l'onglet Vinted en tuiles, chacune avec son nombre ; « Plus » nommé « Plus »
  { id: 'espace-vinted-tuiles', date: '2026-12-17', titre: 'L’onglet Vinted, en tuiles', phrase: 'Annonces, ventes, messages : chacun avec son nombre.', tab: 'espace_vinted', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-espace-site-rubriques]' },
  // (17 déc., finitions) Un total incomplet : la somme connue, et ce qui manque nommé dessous (plus « au moins » ni « pas tout lu »).
  { id: 'filtre-statut-libre', date: '2026-12-17', titre: 'Extension : filtre de statut libre', phrase: 'Rien coché d’office : touche « En vente », seules elles restent.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'extension-coherente', date: '2026-12-17', titre: 'Extension : une seule vérité partout', phrase: 'Robot, panneau, fenêtre disent pareil ; l’ordinateur télécharge son paquet.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (17 déc., onglet-vinted-carre) docs/passation/2026-12-17-sites-et-vinted.md : l'onglet d'un site en cases carrées, un nombre vivant chacune.
  { id: 'espace-carre', date: '2026-12-17', titre: 'L’onglet Vinted en cases carrées', phrase: 'À envoyer, non lus, à retirer, en ligne : d’un coup d’œil.', tab: 'espace_vinted', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire'], cible: '[data-espace-site]' },
  // (17 déc., accueil-perso) docs/passation/2026-12-17-notifications-accueil.md : Aujourd'hui met d'abord le site qui vend le plus.
  { id: 'accueil-sites', date: '2026-12-17', titre: 'Ton site qui vend le plus, d’abord', phrase: 'Aujourd’hui range tes sites selon tes ventes ; à la main aussi.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v4-sites]' },
  // (17 déc., partager-mois) src/partageMois.js, src/natif/partageMoisImage.js, src/natif/ecrans/PartagerMois.jsx : l'image du mois
  // (17 déc., boutons-propres) scripts/bancs/boutons-sans-anneau.cjs : aucun contour au doigt, le choisi plein, l'anneau seulement au clavier.
  { id: 'plus-vivant', date: '2026-12-17', titre: 'Chiffres plus forts, le vert pour un gain', phrase: 'Annonces : photos un peu plus grandes, 7 rangées gardées.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'noir-vivant', date: '2026-12-17', titre: 'Le noir, plus vivant', phrase: 'Texte blanc, gris lisibles, logos sur tuile claire.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'boutons-sans-contour', date: '2026-12-17', titre: 'Plus de contour sur les boutons touchés', phrase: 'Le bouton s’enfonce ; le choisi est plein.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., prod-1449) : les montants masqués ensemble (nombre et « € ») ; l'envoi en cours dit en ligne, jamais « au retour du réseau ».
  { id: 'envoi-en-ligne-montants', date: '2026-12-17', titre: 'Montants masqués en entier, envoi bien dit', phrase: 'En ligne : « Envoi en cours », touche pour le détail.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., finitions) src/natif/Interrupteur.jsx : un seul interrupteur, le dessin d'iOS, partout.
  { id: 'interrupteurs-ios', date: '2026-12-17', titre: 'De beaux interrupteurs, les mêmes partout', phrase: 'Le dessin de l’iPhone, qui glisse en douceur.', tab: 'menu', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., brancher-sites) docs/passation/2026-12-17-sites-et-vinted.md : un endroit dit quel site est relié et le geste de chacun.
  { id: 'mes-sites', date: '2026-12-17', titre: 'Mes sites : relier chaque site', phrase: 'Un site, un état, un geste.', tab: 'messites', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 déc., objectif-mois-17dec) docs/passation/2026-12-17-objectif-recap.md : l'anneau de l'objectif du mois sur Aujourd'hui.
  { id: 'objectif-mois-17dec', date: '2026-12-17', titre: 'Ton objectif du mois, en anneau', phrase: 'Vendu sur l’objectif, le pourcentage, les jours qui restent.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-oma]' },
  // (17 déc., vendre-partout) docs/passation/2026-12-17-vendre-partout.md : depuis la fiche, Leboncoin, Vestiaire, eBay d'un toucher (ext. 5.677.0).
  { id: 'vendre-partout', date: '2026-12-17', titre: 'Vendre partout depuis la fiche', phrase: 'Leboncoin, Vestiaire, eBay : ce qui manque, puis un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['leboncoin', 'vestiaire', 'ebay'], cible: '[data-fiche-publier-ailleurs]' },
  // (16 déc., onboarding) Un nouveau compte : code de l'e-mail tapé faux dit comme tel, Annonces et Messages sans compte ne disent plus « rien ne correspond » ni « eBay : pas pu lire ».
  { id: 'sans-compte-pareil', date: '2026-12-17', titre: 'Sans compte : un écran simple partout', phrase: 'Le même mot et le même bouton pour relier.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 déc., onglets-justes-suite) repris de #2034 : Favoris s'ouvre toujours (lecture seule sans extension), « Relancer » dit pourquoi une fois.
  { id: 'favoris-toujours', date: '2026-12-16', titre: 'Favoris s’ouvre toujours, même sans extension', phrase: 'En lecture seule ; « Relancer » dit pourquoi, une fois.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'nouveau-compte-propre', date: '2026-12-16', titre: 'Premiers pas plus clairs', phrase: 'Le code de l’e-mail en six cases, validé tout seul.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'repub-main-galerie', date: '2026-12-16', titre: 'Photos dans ta galerie, en un toucher', phrase: 'Republier à la main : l’iPhone les enregistre, le suivi dit tout.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., relais-photo-achat) historique-colis-retraits.md : le point de chaque achat (Vinted, sinon le transporteur par SON n°), « pas encore connu » écrit.
  // (16 déc.) Achats → Points relais : le donut des colis par point, la tendance 30 j / 90 j / 4 mois, la courbe, les retours.
  { id: 'points-relais-stats', date: '2026-12-16', titre: 'Tes points relais en camembert', phrase: 'Colis par point, tendance, retours, dernier colis.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'achats-point-relais', date: '2026-12-16', titre: 'Le point relais de chaque achat', phrase: 'Nom et adresse lus ; sinon « pas encore connu ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., robot-infos) docs/passation/2026-12-16-robot-infos.md : le robot dit ce qu'il fait, jusqu'à quand, ce qu'il a fait (ext. 5.670.0).
  // (16 déc., compte-pro-siret) docs/passation/2026-12-16-compte-pro-siret.md : compte Vinted Pro ⇒ SIRET ⇒ registre officiel ⇒ Ma facture + URSSAF sur SON « C'est bien moi ».
  { id: 'compte-pro-siret', date: '2026-12-16', titre: 'Compte pro : ta facture remplie par ton SIRET', phrase: 'Registre officiel lu, rien écrit sans ton « C’est bien moi ».', tab: 'invoices', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., robot-infos) docs/passation/2026-12-16-robot-infos.md : le robot dit ce qu'il fait, jusqu'à quand, ce qu'il a fait (ext. 5.670.0).
  // (16 déc., messages-restes) repris de #2031 : la raison sur la carte d'offre, « Toutes · Non lues » partout.
  { id: 'messages-offre-raison', date: '2026-12-16', titre: 'L’offre dit pourquoi elle est grisée', phrase: 'Une ligne sur la carte ; filtres « Toutes · Non lues ».', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., vestiaire-suivi) historique-vestiaire.md : la vente Vestiaire expédiée sort de « À envoyer » (transporteur, bordereau, e-mail ; ext. 5.730).
  { id: 'vestiaire-expediee', date: '2026-12-16', titre: 'Vestiaire : vente expédiée, enfin envoyée', phrase: 'Suivi Chronopost, bordereau ou e-mail de Vestiaire : la vente passe envoyée.', tab: 'cat_ventes', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (16 déc., filigrane-irregulier) docs/passation/2026-12-16-filigrane-irregulier.md : marque v3 sans tuile, lue sur la vignette de l'e-mail, accord des photos (ext. 5.724.0).
  { id: 'filigrane-v3', date: '2026-12-16', titre: 'Filigrane plus sûr et invisible', phrase: 'Reconnu même sur la petite photo des e-mails de vente.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (16 déc., robot-infos) docs/passation/2026-12-16-robot-infos.md : le robot dit ce qu'il fait, jusqu'à quand, ce qu'il a fait (ext. 5.670.0).
  // (16 déc., sante-accueil) docs/passation/2026-12-16-sante-accueil.md : compte restreint ou suspendu dit sur l'Accueil du panneau et par le robot (ext. 5.731.0).
  { id: 'sante-accueil', date: '2026-12-16', titre: 'Compte restreint : dit sur l’Accueil', phrase: 'Jusqu’à quand, et ce que VRM fait pendant.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'robot-infos', date: '2026-12-16', titre: 'Le robot dit ce qu’il fait maintenant', phrase: 'Touche-le : pause et heure, file, ce qu’il a fait.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (16 déc., fiche-sites) docs/passation/2026-12-16-fiche-sites.md : catégories et champs de chaque site se choisissent dans la fiche.
  { id: 'fiche-sites-arbres', date: '2026-12-16', titre: 'Catégories de chaque site à toucher', phrase: 'Catégorie, état, couleur : on choisit dans la liste du site.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] },
  // (16 déc., achats-journee) docs/passation/2026-12-16-achats-journee-litiges.md : les achats dans la forme des indicateurs.
  { id: 'achats-journee', date: '2026-12-16', titre: 'Achats du jour, semaine, mois', phrase: 'Panier moyen, bâtons, marques achetées et vendues, marges.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-aj]' },
  // (16 déc., litiges-cout) un remboursement lu (litige, indemnité) baisse le coût d'achat ; un prix tapé, sur SON toucher.
  { id: 'litiges-cout', date: '2026-12-16', titre: 'Remboursement retiré du coût d’achat', phrase: 'Acheté 20 €, remboursé 5 € : l’achat compte 15 €.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., repub-reconnu) src/reconnu/pourquoi.js : ce qui a relié l'annonce à son N°, sur la page Vinted (robot) et sur la fiche.
  { id: 'repub-relie-par', date: '2026-12-16', titre: 'Le robot dit ce qui relie le N°', phrase: 'Filigrane, photo, annonce, e-mail ou toi : dit sur l’annonce.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., repub-reconnu) src/reconnu/ancienne.js : « N° X reconnu » et l'ancienne encore en ligne, dans l'app et par le robot (ext. 5.667).
  { id: 'repub-reconnu', date: '2026-12-16', titre: 'Republiée : N° reconnu, ancienne signalée', phrase: 'VRM te dit si l’ancienne annonce est encore en ligne.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (16 déc., annonces-suite) docs/passation/2026-12-16-annonces-suite.md : un nombre une fois, ligne d'état entière, « À faire » en carte.
  { id: 'annonces-suite', date: '2026-12-16', titre: 'Annonces des sites : plus rien de coupé', phrase: 'Un nombre une fois ; « À faire » dans sa carte.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., mentor-accompagnement) docs/passation/2026-12-15-mentor.md : le robot dit pourquoi un achat n'a pas de reçu, et le geste.
  { id: 'mentor-recus', date: '2026-12-15', titre: 'Le robot dit où est ton reçu', phrase: 'Achat sans reçu : il dit pourquoi et mène au geste.', tab: 'cat_achats', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-mentor-mention]' },
  // (15 déc., publier-prepare-robot) docs/passation/2026-12-15-publier-prepare-robot.md : préparer à l'avance, le robot demande (ext. 5.666.0).
  { id: 'publier-prepare-robot', date: '2026-12-15', titre: 'Prépare, le robot publie', phrase: 'Article prêt dans VRM ou l’extension : le robot demande, puis publie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'leboncoin', 'vestiaire'] },
  // (15 déc., declare-aide-essai) docs/passation/2026-12-15-declare-aide-essai.md : l'essai passe à 3 jours, l'aide téléphone/ordinateur, la calculette publique.
  { id: 'essai-trois-jours', date: '2026-12-15', titre: 'Essai gratuit : trois jours', phrase: 'Un essai déjà commencé garde sa date de fin.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'telephone-ou-ordinateur', date: '2026-12-15', titre: 'Téléphone ou ordinateur : qui fait quoi', phrase: 'Paramètres, Aide : ce que fait chaque appareil.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-reglage-telephone-ordinateur]' },
  { id: 'combien-je-declare', date: '2026-12-15', titre: 'Combien je déclare ? Une page à partager', phrase: 'Calculette sans compte : vrm.center/combien-je-declare.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., repub-main-photos) docs/passation/2026-12-15-repub-main-photos.md : plus de coins blancs, la file des articles, les retouches montrées, avant / après, photos préparées d'avance, compteur, reprise à chaque étape (ext. 5.664.0).
  { id: 'repub-main-photos', date: '2026-12-15', titre: 'Republier à la main : plusieurs articles', phrase: 'Avant / après, photos prêtes d’avance, compteur ; plus de coins blancs.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (15 déc., dates-argent) docs/passation/2026-12-15-dates-argent.md : « argent reçu » remplace « versement » ; eBay daté à la commande payée.
  { id: 'argent-recu-mots', date: '2026-12-15', titre: 'Vendue le, argent reçu le', phrase: 'Le mois compte les ventes finalisées, jamais les virements.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., republier-modes) docs/passation/2026-12-15-republier-modes.md : à la main, ou automatique (en ligne → brouillon à valider, ou en ligne → en ligne) — ext. 5.663.0.
  { id: 'republier-modes', date: '2026-12-15', titre: 'Republier : brouillon à valider ou tout auto', phrase: 'À la main, ou l’extension : brouillon, puis ton « Valider ».', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (15 déc., revue-parfaite-c) docs/passation/2026-12-15-revue-parfaite-c.md : Messages, E-mails, Argent, Paramètres, Communauté relus.
  { id: 'revue-parfaite-c', date: '2026-12-15', titre: 'E-mails, Favoris, Paramètres : petits défauts corrigés', phrase: 'Textes traduits, bords alignés, jamais « 0 » quand on ne sait pas.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., ventes-iphone, captures iPhone de Julien) docs/passation/2026-12-15-ventes-iphone.md : sites entiers, comptes justes, date d'abord, N° Vinted, Suspendue en litiges.
  { id: 'ventes-iphone', date: '2026-12-15', titre: 'Ventes sur iPhone : N° et comptes justes', phrase: 'Le N° de chaque vente Vinted, la date d’abord, rien de coupé.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., stats-achats-2) docs/passation/2026-12-15-stats-achats.md : le coefficient moyen, estimé après SA confirmation des comptes.
  { id: 'coefficient-moyen', date: '2026-12-15', titre: 'Tes achats dans Ma journée', phrase: 'Coefficient estimé par marque, coût moyen, marques achetées et vendues.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-sa-journee]' },
  { id: 'achats-rythme', date: '2026-12-15', titre: 'Tes achats : rythme et moment', phrase: 'Par jour, semaine, mois ; le jour et l’heure où tu achètes.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'depense-plus', date: '2026-12-15', titre: 'Une dépense depuis le « + »', phrase: 'Montant, date, catégorie : comptée dans le bénéfice du mois.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., rendu-sites) docs/passation/2026-12-15-rendu-sites.md : une seule marque par site, son état dit par un mot, l'aperçu d'annonce.
  { id: 'rendu-sites', date: '2026-12-15', titre: 'Les sites, dessinés pareil partout', phrase: 'Un logo net, l’état en un mot, l’annonce comme sur le site.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., annonces-vc-parfait) docs/passation/2026-12-15-annonces-vc-parfait.md : nombres = rangées, « à confirmer » hors En ligne, rangées lisibles.
  { id: 'annonces-vc-parfait', date: '2026-12-15', titre: 'Annonces : chaque nombre égale sa liste', phrase: 'Les sites comptent ce que le tableau montre ; rangées plus lisibles.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., premier-jour) docs/passation/2026-12-15-premier-jour.md : « Premiers pas », chaque case cochée sur une donnée reçue.
  { id: 'premier-jour', date: '2026-12-15', titre: 'Premiers pas : tout capter, pas à pas', phrase: 'Chaque case se coche seule quand VRM reçoit la donnée.', tab: 'premierspas', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-premiers-pas]' },
  // (15 déc., repub-sites) docs/passation/2026-12-15-repub-sites.md : Leboncoin toutes catégories (critères lus chez Leboncoin), eBay sans frais par défaut (ext. 5.665.0).
  { id: 'repub-sites', date: '2026-12-15', titre: 'Republier sur Leboncoin et eBay, toutes catégories', phrase: 'Critères lus chez Leboncoin, aucune remise eBay payante sans ton choix.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['leboncoin', 'ebay'] },
  // (15 déc., reprise-partout) docs/passation/2026-12-15-reprise-partout.md : rechargée, l'app rouvre la feuille, l'étape, la conversation…
  { id: 'reprise-partout', date: '2026-12-15', titre: 'Rechargée, l’app revient où tu étais', phrase: 'Feuille, étape, conversation, sous-page : tout se rouvre.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., relier-en-vente) docs/passation/2026-12-15-relier-en-vente.md : relier propose d'abord les articles en vente ; les vendus, repliés, disent quoi supprimer.
  { id: 'relier-en-vente', date: '2026-12-15', titre: 'Relier : d’abord les articles en vente', phrase: 'Les vendus sont rangés à part et disent quoi supprimer.', tab: 'leboncoin', pour: 'tous', mode: 'tous', sites: ['leboncoin', 'ebay', 'vestiaire'], cible: '[data-liaison-groupe-ouvrir]' },
  // (15 déc., revue-parfaite-b) docs/passation/2026-12-15-revue-parfaite-b.md : la colonne N° d'Annonces réservée, les prix ne bougent plus.
  { id: 'annonces-prix-immobiles', date: '2026-12-15', titre: 'Annonces : les prix ne bougent plus', phrase: 'La colonne des N° garde sa place pendant la lecture.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., bilan-dimanche) docs/passation/2026-12-15-bilan-dimanche.md : le dimanche soir, vendu, bénéfice brut, ce qui dort, 3 gestes.
  { id: 'bilan-dimanche', date: '2026-12-15', titre: 'Le bilan du dimanche, avec 3 gestes', phrase: 'Vendu, bénéfice brut, ce qui dort, et quoi faire cette semaine.', tab: 'semaine', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ms-gestes]' },
  // (15 déc., boutons-parfaits) docs/passation/2026-12-15-boutons-parfaits.md : chaque bouton répond au toucher, aucune cible sous une autre.
  { id: 'boutons-parfaits', date: '2026-12-15', titre: 'Chaque bouton répond à ton doigt', phrase: 'Cases, pilules, rangées et barres s’enfoncent ; rien ne se chevauche.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 déc., orion-mini-panneau) docs/passation/2026-12-15-orion-mini-panneau.md : un petit panneau sur l'iPhone, le robot dit les bordereaux (ext. 5.655.0).
  { id: 'orion-mini-panneau', date: '2026-12-15', titre: 'iPhone : un tout petit panneau', phrase: 'L’heure de la mise à jour et ce qui est lu.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (15 déc., revue-parfaite-a) docs/passation/2026-12-15-revue-parfaite-a.md : une vente Leboncoin lue se dit lue ; l'île jamais vide.
  { id: 'revue-a-leboncoin-lu', date: '2026-12-15', titre: 'Ventes Leboncoin : lues, et dit clairement', phrase: 'Une vente Leboncoin lue ne dit plus « pas encore lus ».', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  // (15 déc., favoris-direct) docs/passation/2026-12-15-favoris-direct.md : le premier message part tout de suite, puis 1 à 2 min (ext. 5.653.0).
  { id: 'favoris-direct', date: '2026-12-15', titre: 'Favoris : le premier message part tout de suite', phrase: 'Premier message tout de suite, puis toutes les 1 à 2 min.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (15 déc., favoris-auto-lots) docs/passation/2026-12-15-favoris-auto-lots.md : l'agent des favoris propose un lot, le robot dit tout (ext. 5.651.0).
  { id: 'favoris-auto-lots', date: '2026-12-15', titre: 'Favoris : un lot, et le robot prévient', phrase: 'Plusieurs articles aimés : un lot. Le robot dit où il en est.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (14 déc., ordi-sobre) l'ordinateur au langage du téléphone : colonne centrée, boutons du téléphone, Argent en tuiles.
  { id: 'ordi-sobre', date: '2026-12-14', titre: 'L’ordinateur, aussi sobre que l’iPhone', phrase: 'Une colonne au centre, les mêmes boutons que le téléphone.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (14 déc., republier-main-cote, capture de Julien) La retouche en direct, le grand aperçu, toutes les photos d'un coup.
  { id: 'republier-retouche-direct', date: '2026-12-14', titre: 'Retouche en direct, toutes les photos', phrase: 'Le grand aperçu suit ton doigt ; tout part dans ta galerie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (14 déc., republier-main-cote) UN bouton « Republier » partout, puis le choix ; le filigrane qui se pose ; la galerie.
  { id: 'republier-choix-main', date: '2026-12-14', titre: 'Republier : avec l’extension ou à la main', phrase: 'Un bouton, puis ton choix ; photos filigranées dans ta galerie.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (14 déc., reprise-apres-rechargement) Après un rechargement : le même écran, la feuille ouverte, l’action en cours dans l’île.
  { id: 'reprise-rechargement', date: '2026-12-14', titre: 'Après un rechargement, tout revient', phrase: 'Même écran, même feuille, l’action en cours dans l’île.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (14 déc., numeros-partout) Sans N° sûr, le tampon écrit « <titre de la vente> · N° ? » (plus « Attente Vinted »).
  { id: 'tampon-titre-num', date: '2026-12-14', titre: 'Sans N°, le tampon écrit le titre', phrase: 'Le titre de la vente, puis « N° ? » : plus « Attente Vinted ».', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-impr-apercu-etiquette]' },
  // (14 déc., barre-laterale) docs/passation/2026-12-14-barre-laterale.md : la colonne de l'ordinateur regroupée, le menu du compte.
  { id: 'barre-laterale-nette', date: '2026-12-14', titre: 'Ordinateur : la colonne de gauche, plus nette', phrase: 'Comptes, aide et outils nommés dans le menu de ton compte.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (14 déc., publier-article) docs/passation/2026-12-14-publier-un-article.md : « Publier » d'un article pas encore posté, extension éteinte ⇒ enregistré.
  { id: 'publier-un-article', date: '2026-12-14', titre: 'Publier un article, même extension éteinte', phrase: 'Publier, la plateforme, la fiche : enregistré si l’extension dort.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['extension', 'ebay'], cible: '[data-ea-publier]' },
  // (14 déc., orion-annonces) docs/passation/historique-vinted-extension.md « Orion lit toutes les annonces » : extension 5.648.0.
  { id: 'orion-annonces-toutes', date: '2026-12-14', titre: 'iPhone : toutes tes annonces lues', phrase: 'Fais défiler ton dressing sur Orion : tout arrive.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (14 déc., finition-vieux-ecrans) État des actions en feuille, alertes à une source, Catalogue et Stock Vinted au style natif.
  { id: 'finition-vieux-ecrans', date: '2026-12-14', titre: 'Catalogue et Stock Vinted plus clairs', phrase: 'Une liste nette, une fiche par article, rien de coupé.', tab: 'catalog', pour: 'tous', mode: 'complet', sites: ['tous'] },
  // (14 déc., simplifier Stock · Messages · Favoris) PR #2079 : les nombres redits et les rangées empilées retirées, une barre de gestes.
  { id: 'stock-messages-favoris-nets', date: '2026-12-14', titre: 'Stock, Messages et Favoris plus nets', phrase: 'Moins de texte : une seule barre de gestes sur Favoris.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (14 déc., ext-automatismes) docs/passation/2026-12-14-ext-automatismes-*.md : sept lots de corrections des automatismes, extension 5.647.0.
  { id: 'chiffres-coherents', date: '2026-12-14', titre: 'Argent : chaque chiffre dit sa période', phrase: 'Prix manquants datés, seuils micro et DAC7 séparés, Factures stable.', tab: 'argent', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ext-automatismes-fiables', date: '2026-12-14', titre: 'Automatisations de l’extension plus fiables', phrase: 'Favoris, offres, baisses, republication : plus rien de bloqué.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (14 déc., comptes-par-mails) Mes comptes : les comptes Vinted vus seulement dans ses mails, à connecter (extension, Kops).
  { id: 'comptes-par-mails', date: '2026-12-14', titre: 'Tes comptes vus dans tes mails', phrase: 'Connecte-les avec l’extension ou Kops, en un toucher.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-cpm-groupe]' },
  // (14 déc., stock-sortie-auto — N° 213) Vendue ET expédiée prouvée par identité : la case se libère seule (src/sortieExpedition.js).
  { id: 'stock-sortie-auto', date: '2026-12-14', titre: 'Le Stock se vide quand le colis part', phrase: 'Expédiée et prouvée : la case se libère seule. Annuler possible.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stock-sortis-jour]' },
  // (14 déc., stats-baton) Ma journée : Jour · Semaine · Mois, CA, panier, bénéfice, et les bâtons CA + bénéfice.
  { id: 'stats-baton', date: '2026-12-14', titre: 'Tes chiffres en bâtons', phrase: 'Jour, semaine ou mois : CA, panier moyen et bénéfice.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v4-ind]' },
  // (14 déc., filigrane-dossiers) Julien : « un dossier où on peut voir les articles qu'on a publiés » ; et le filigrane dit vrai.
  // (14 déc., filigrane-dossiers) docs/passation/2026-12-14-filigrane-dossiers.md : la marque suit l'article d'un compte à l'autre.
  { id: 'reconnu-par-vrm', date: '2026-12-14', titre: 'Republiée ailleurs : VRM garde le N°', phrase: 'Le filigrane reconnaît l’article sur tout compte, et le dit.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'mes-articles-dossiers', date: '2026-12-14', titre: 'Mes articles : où chaque dossier est publié', phrase: 'Dans le « + » : photo, prix, sites et état. Le filigrane dit vrai.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (13 déc., sortir-parametres) docs/passation/2026-12-13-sortir-parametres.md : la croix du Menu ne ramène plus dans Paramètres.
  { id: 'sortir-parametres', date: '2026-12-13', titre: 'Sortir de Paramètres ramène à l’accueil', phrase: 'Un seul nom partout, plus d’« Enregistrement… » pour rien.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (13 déc., stats-achats) docs/passation/2026-12-13-stats-achats.md : Achats → « ⋯ » et Argent → Statistiques.
  { id: 'stats-achats', date: '2026-12-13', titre: 'Tes achats en chiffres', phrase: 'Par jour, par marque, par site : où part ton argent.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-sa-journee]' },
  // (13 déc., tuto-boite) docs/passation/2026-12-13-tuto-boite.md : le tuto animé et lu à voix haute pour relier sa boîte ; iCloud fait aussi suivre les transporteurs.
  // (13 déc., lbc-boite-categories) docs/passation/2026-12-13-lbc-boite-categories.md : extension 5.643.
  // (13 déc., compta-estimation) docs/passation/2026-12-13-compta-estimation.md : chaque année, la lecture des dates et l'estimation.
  { id: 'compta-par-annee-estimation', date: '2026-12-13', titre: 'Chaque année, même pas encore datée', phrase: 'Pas encore datées : estimées au mois de vente.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-ca-par-annee]' },
  { id: 'automatismes-tableau', date: '2026-12-13', titre: 'Automatisations : tout sur un seul écran', phrase: 'Allumé ou non, son dernier geste, pourquoi il s’arrête.', tab: 'automatisations', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-ecran-automatismes]' },
  // (13 déc., annulation-email) docs/passation/2026-12-13-annulation-email.md : l'e-mail « La transaction a été annulée » met la vente à jour.
  { id: 'annulation-email', date: '2026-12-13', titre: 'Vente annulée : à jour dès l’e-mail', phrase: 'Plus besoin de capter Vinted : l’article revient en stock.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'ile-retour', date: '2026-12-13', titre: 'Les pop-up en île reviennent', phrase: 'Fines, arrondies, aux couleurs de ton thème.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'journee-indicateurs', date: '2026-12-13', titre: 'Tes chiffres : jour, semaine, mois', phrase: 'CA, panier moyen, délai de vente, top marque.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-v4-ind]' },
  // (13 déc., achats-liste-ordi) docs/passation/2026-12-13-gris-achats-ordi.md : Achats en liste à l'ordinateur.
  // (13 déc., ligne-transport) docs/passation/2026-12-13-ligne-transport.md : comme Kops, le transporteur sous chaque colis.
  { id: 'achats-liste-ordi', date: '2026-12-13', titre: 'Achats à l’ordinateur : une liste nette', phrase: 'Une rangée par achat, rien ne colle en haut.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-rangees="liste"]' },
  { id: 'lbc-boite-entiere', date: '2026-12-13', titre: 'Leboncoin : toutes tes conversations', phrase: 'Même celles jamais ouvertes, avec le non-lu.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  { id: 'lbc-categories-chemin', date: '2026-12-13', titre: 'Leboncoin : la bonne catégorie, partout', phrase: 'Jouets, maison, high-tech : rubrique comprise.', tab: 'leboncoin', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  { id: 'tampon-n-inconnu', date: '2026-12-13', titre: 'Bordereau sans N° : « N° ? » et le titre', phrase: 'Le numéro manquant se voit sur le colis.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ligne-transport', date: '2026-12-13', titre: 'Le transporteur sous chaque colis', phrase: 'Et le point relais où arrive ton achat.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-av-transport]' },
  { id: 'tuto-boite-voix', date: '2026-12-13', titre: 'Relier ta boîte mail : un tuto avec voix', phrase: 'Une minute, animée et lue à voix haute, pour ta messagerie.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-tuto-ouvrir]' },
  // (12 déc., lbc-repub-seul) docs/passation/2026-12-12-lbc-repub-seul.md : republier sur Leboncoin sans Vinted (extension 5.640.0).
  { id: 'lbc-repub-sans-vinted', date: '2026-12-12', titre: 'Republier sur Leboncoin, même sans Vinted', phrase: 'La copie vient de ton annonce Leboncoin, relue avant suppression.', tab: 'leboncoin', pour: 'tous', mode: 'tous', sites: ['leboncoin'], cible: '[data-repub-lbc-porte]' },
  // (12 déc., une-verite) docs/passation/2026-12-12-une-verite.md : un nom par écran, un verbe, un nombre partout.
  { id: 'une-verite', date: '2026-12-12', titre: 'Un seul « Mes comptes », un seul nombre', phrase: '« Ajouter un compte » partout ; « Tout va bien ? » compte le reste.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., argent-ecrans) docs/passation/2026-12-12-argent-ecrans.md : la feuille Déclaration rangée, DAC7 court, mots simples.
  { id: 'argent-ecrans', date: '2026-12-12', titre: 'Argent : Déclarer plus clair, DAC7 en bref', phrase: 'Des mots simples, la règle sous « Pourquoi ? ».', tab: 'argent_declarer', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., relier-simple) docs/passation/2026-12-12-relier-simple.md : une seule feuille « Relier », un toucher, « Annuler ».
  { id: 'relier-simple', date: '2026-12-12', titre: 'Relier : une seule feuille, un toucher', phrase: 'Relié, suggestions, recherche ; « Annuler » défait le lien.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., ebay) docs/passation/2026-12-12-ebay.md : l'onglet eBay d'un vendeur pas relié dit ce qu'il apporte.
  { id: 'ebay-pas-relie', date: '2026-12-12', titre: 'eBay : relier ton compte en un geste', phrase: 'Ce qu’eBay apporte ici, puis un seul bouton.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'], cible: '[data-ebe-relier-plein]' },
  // (12 déc., pannes) docs/passation/2026-12-12-pannes.md : la base revient ⇒ VRM aussi, sans recharger ; session expirée dite.
  { id: 'pannes-retour', date: '2026-12-12', titre: 'Après une panne, VRM revient seul', phrase: 'Plus besoin de recharger ; une session expirée se dit.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., stock-suite) docs/passation/2026-12-12-stock-suite.md : Stock plus rapide au téléphone, « 7 » / « B7 », « T37 », case en double.
  { id: 'stock-plus-rapide', date: '2026-12-12', titre: 'Stock plus rapide avec beaucoup d’articles', phrase: 'La case en double s’ouvre d’elle-même ; « 7 » et « B7 » distingués.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., notifs-iphone — Julien : « comme quand je reçois un message ») docs/passation/2026-12-12-notifs-iphone.md : plus de robot.
  { id: 'notifs-iphone', date: '2026-12-12', titre: 'Les pop-up comme les notifications d’iPhone', phrase: 'Icône VRM, un titre, une ligne ; elles partent seules.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., annonces-suite) docs/passation/2026-12-12-annonces-suite.md : à l'ordinateur, les gestes d'un article dans le « ⋯ » de sa ligne.
  { id: 'gestes-ligne-annonce', date: '2026-12-12', titre: 'Les gestes d’un article dans sa ligne', phrase: 'Modifier, baisser, republier : depuis le « ⋯ » de la ligne.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-tt-plus]' },
  // (12 déc., annonces) docs/passation/2026-12-12-annonces.md : « Nouvel article » en tête du « ⋯ », un seul nom, Brouillons vide a son geste.
  { id: 'nouvel-article-un-nom', date: '2026-12-12', titre: '« Créer une nouvelle annonce » en tête du menu', phrase: 'Un seul nom, deux touchers, même depuis Brouillons vide.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-eg-publier]' },
  // (12 déc., messages) docs/passation/2026-12-12-messages.md : tes messages se lisent en clair au téléphone ; mêmes filtres partout.
  { id: 'messages-lisibles-12dec', date: '2026-12-12', titre: 'Messages : tes réponses se lisent', phrase: 'Mêmes filtres au téléphone et à l’ordinateur.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., mode-clair) docs/passation/2026-12-12-mode-clair.md : en apparence Claire, les gris pâles se lisent.
  { id: 'mode-clair-lisible', date: '2026-12-12', titre: 'Apparence Claire : tout se lit', phrase: 'Les aides des champs et les compteurs gris sont plus nets.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., stock) docs/passation/2026-12-12-stock.md : recherche du Stock sans limite cachée, doublon dit, silhouettes selon ce qu'il vend.
  { id: 'stock-recherche-entiere', date: '2026-12-12', titre: 'Stock : chaque résultat de recherche se rejoint', phrase: 'Le nombre est dit, un N° en double se voit.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., leboncoin) docs/passation/2026-12-12-leboncoin.md : un vendeur Leboncoin seul voit sa vente dans Ventes, avec son prix et sa date.
  { id: 'leboncoin-ventes-seul', date: '2026-12-12', titre: 'Leboncoin : tes ventes bien dans Ventes', phrase: 'Prix et date de vente sur chaque ligne.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['leboncoin'] },
  // (12 déc., vestiaire) docs/passation/2026-12-12-vestiaire.md : le compte Vestiaire sous son pseudo, la fiche d'un article en modération complète, ses messages dans la case.
  { id: 'vestiaire-fiche-compte', date: '2026-12-12', titre: 'Vestiaire : ton pseudo, des fiches complètes', phrase: 'Les messages Vestiaire comptent dans Aujourd’hui.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (12 déc., colis) docs/passation/2026-12-12-colis.md : « Choisir ce qui part » dit la date limite juste (estimée = « vers le … »).
  { id: 'lot-date-limite-juste', date: '2026-12-12', titre: 'Bordereaux : la date limite dite juste', phrase: 'Une date estimée se dit « vers le … ».', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., studio-qualite) docs/passation/2026-12-12-studio-qualite.md : un appareil photo d'app (modèle de Julien), la photo = le viseur (« Pas encore en ligne » retiré le 16 déc. : « Mes articles » reste la seule liste).
  { id: 'studio-qualite', date: '2026-12-12', titre: 'Studio : un vrai appareil photo', phrase: 'Ce que tu vois = la photo, en pleine qualité.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-stu-viseur]' },
  // (12 déc., iphone) docs/passation/2026-12-12-iphone.md : à l'ouverture, rien ne saute ; la barre d'état a la couleur de la page.
  { id: 'iphone-ouverture-calme', date: '2026-12-12', titre: 'iPhone : rien ne saute à l’ouverture', phrase: 'La barre d’état prend la couleur de la page.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., dates-versement) docs/passation/2026-12-12-dates-versement.md : « Ventes à dater » dit quand l'extension lit.
  // (12 déc., vc-favoris-comme-vinted) docs/passation/2026-12-12-vc-favoris-comme-vinted.md : Vestiaire comme Vinted, brouillon qui attend.
  { id: 'republier-brouillon-attente', date: '2026-12-12', titre: 'Republier : l’heure de mise en ligne dite', phrase: 'Brouillon prêt : l’écran reste et dit l’heure.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'favoris-vestiaire-fenetre', date: '2026-12-12', titre: 'J’aime Vestiaire : la fenêtre de Vinted', phrase: 'Chaque message se suit en direct, photo comprise.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  { id: 'dates-versement-en-cours', date: '2026-12-12', titre: 'Ventes à dater : la lecture se voit', phrase: 'Déclarer dit « Lecture en cours » quand l’extension date tes ventes.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['vinted'], cible: '[data-dg-en-lecture]' },
  // (12 déc., parametres-propres) docs/passation/2026-12-12-parametres-propres.md : un réglage, une place ; l'aide en une entrée.
  { id: 'parametres-propres', date: '2026-12-12', titre: 'Paramètres : chaque réglage à une place', phrase: 'Un seul format d’impression, un seul « Qui numérote ? », l’aide en une entrée.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., ext. 5.633 `panneausimple`) docs/passation/2026-12-12-panneau-simple.md : 5 onglets, automatisations en 4 groupes, une connexion.
  { id: 'panneau-simple', date: '2026-12-12', titre: 'Extension : un panneau plus simple', phrase: 'Cinq onglets ; les automatisations en quatre groupes dans Paramètres.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (12 déc., republier-clair) docs/passation/2026-12-12-republier-clair.md : le bouton Republier ne reste plus gris, la photo modifiée se voit.
  { id: 'republier-clair', date: '2026-12-12', titre: 'Republier : la photo publiée se voit', phrase: 'Un bouton qui dit pourquoi, une carte claire.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (12 déc., apercu-net) docs/passation/2026-12-12-apercu-net.md : le mode stream se voit au téléphone ; l'aperçu flouté le dit.
  // (12 déc., premier-contact — Julien : « qu'on puisse se comprendre sans m'appeler ») docs/passation/2026-12-12-premier-contact.md.
  { id: 'premier-contact', date: '2026-12-12', titre: 'Un bouton : Ajouter l’extension', phrase: 'Plus de pas à pas ; écrans vides plus clairs.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stream-pastille-apercu', date: '2026-12-12', titre: 'Mode stream : une pastille pour l’arrêter', phrase: 'L’aperçu des bordereaux flouté le dit, « Montrer » le rend net.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (12 déc., studio-ouverture) docs/passation/2026-12-12-studio-ouverture.md : Menu → Photos ouvre le studio (viseur), comme le « + ».
  { id: 'studio-menu-photos', date: '2026-12-12', titre: 'Menu → Photos ouvre le studio', phrase: 'Le viseur en deux touchers, au téléphone aussi.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., vestiaire-finitions) docs/passation/2026-12-11-vestiaire-finitions.md : pilules, sources, bandeau, Annulées.
  { id: 'vestiaire-finitions', date: '2026-12-11', titre: 'Achats et Ventes : plus rien de coupé', phrase: 'Un seul montant par vente, le pied des messages visible.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., ext. 5.619 `kopsbilan`) docs/passation/2026-12-11-robot-relie.md : Kops dit tout ce qu'il capte ; « Kops · achats ».
  { id: 'kops-achats', date: '2026-12-11', titre: 'Kops : tout ce qui est capté', phrase: 'Le robot dit ce qu’il ajoute ; Mes comptes groupe les comptes Kops.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (11 déc., ext. 5.619 `robotrelie`) docs/passation/2026-12-11-robot-relie.md : plus de faux « Pas relié » ; ventes et bordereaux dits avec le N°.
  { id: 'robot-relie', date: '2026-12-11', titre: 'Le robot dit ce qu’il envoie', phrase: '« Vente lue · N° 234 », « Bordereau envoyé à VRM », sur chaque site.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., colis-deduits) « <acheteur> a reçu sa commande » relié à SA vente par identité — docs/passation/2026-12-11-colis-deduits.md
  { id: 'colis-recu-acheteur', date: '2026-12-11', titre: 'Colis reçu par l’acheteur : VRM le sait', phrase: 'L’e-mail de Vinted sort la vente de « À envoyer ».', tab: 'colis', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (11 déc., extension-autonome, ext. 5.613) configuration distante signée ; une lecture en panne répétée est dite une fois.
  { id: 'extension-autonome-11dec', date: '2026-12-11', titre: 'Extension : elle suit Vinted seule', phrase: 'Une adresse changée par Vinted est dite et notée.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (11 déc., urgence-ventes) statuts Vinted lus en toute langue ; une liste des ventes ancienne est dite, jamais montrée à jour.
  { id: 'urgence-ventes-11dec', date: '2026-12-11', titre: 'Ventes : une liste ancienne est dite', phrase: '« compte · ventes lues le … » : touche pour les relire.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vinted', 'extension'] },
  // (11 déc., ext. 5.599 `retourrassurant`) docs/passation/2026-12-11-echecs-rassurants.md : chaque action dit son issue, l'état RÉEL relu.
  { id: 'retour-rassurant', date: '2026-12-11', titre: 'Action ratée : VRM dit ce qui reste', phrase: 'Le robot relit ton annonce et propose Réessayer ou Reprendre.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (11 déc., decisions-expliquees — Julien : « on doit pouvoir comprendre les décisions de l'application ») src/decisions/.
  { id: 'vrm-a-decide', date: '2026-12-11', titre: 'VRM dit ce qu’il a décidé seul', phrase: 'Colis partis, annonces retirées ailleurs, N° changés : une fois, avec la preuve.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., ventes-vide) docs/passation/2026-12-11-ventes-vide.md : un seul vide, pas de bouton gris, « au moins » quand un site manque.
  { id: 'ventes-vide', date: '2026-12-11', titre: 'Ventes : « au moins » quand un site manque', phrase: 'Un seul « Rien à envoyer », plus de bouton gris inutile.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., vestiaire-egalite, ext. 5.610.0) docs/passation/2026-12-11-vestiaire-egalite.md : Vestiaire comme Vinted.
  { id: 'vestiaire-egalite', date: '2026-12-11', titre: 'Vestiaire : le N° et l’acheteur', phrase: 'Plaque N°, N° du filigrane, photo de l’acheteur.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['vestiaire', 'extension'] },
  // (11 déc., vestiaire-tout — Julien : « absolument tout voir ») docs/passation/2026-12-11-vestiaire-tout.md : le compte Vestiaire en entier.
  { id: 'vestiaire-tout', date: '2026-12-11', titre: 'Vestiaire : ton compte en entier', phrase: 'Pseudo, photo, infos, messages, offres, ventes et achats.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (11 déc., choisir-bordereaux — Julien, iPhone) un rond par vente d'« À envoyer » ; bordereaux relus au retour sur l'app.
  { id: 'choisir-bordereaux', date: '2026-12-11', titre: 'Choisis les bordereaux à imprimer', phrase: 'Un rond par vente ; un bordereau reçu apparaît au retour.', tab: 'cat_ventes', pour: 'tous', mode: 'tous', sites: ['tous'], cible: '[data-vn-choix]' },
  // (11 déc., stock-400-v4, reprise de #1866) « imagine une personne qui a 400 articles » — scripts/bancs/stock-400.cjs
  // (11 déc., coherence-donnees — Julien : « on ne doit jamais afficher une donnée fausse ») Garde src/coherence/.
  { id: 'coherence-donnees', date: '2026-12-11', titre: 'Les données douteuses sont dites « à vérifier »', phrase: 'Ventes anglaises « completed » comptées dans le reçu.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stock-400-v4', date: '2026-12-11', titre: 'Stock : un N° en double cerclé de rouge', phrase: 'La loupe dit combien d’articles elle trouve et les montre tous.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., factures-pro-11dec — Julien : « Tout doit être en automatique ») La facture Pro part dès l'e-mail de vente signé.
  // (11 déc., extension-oublies — report de #1666) docs/passation/2026-12-11-extension-oublies.md : la marque de la photo de l'e-mail relie la vente à son N°.
  { id: 'vente-email-marque', date: '2026-12-11', titre: 'Vente par e-mail : le N° retrouvé', phrase: 'La photo marquée de l’e-mail relie la vente à son dossier.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., ebay-apres-vente) docs/passation/2026-12-11-ebay-apres-vente.md : retours, litiges, vendues ailleurs, argent par vente.
  { id: 'ebay-apres-vente', date: '2026-12-11', titre: 'eBay : retours et litiges dans Ce matin', phrase: 'La date lue chez eBay ; vendue ailleurs, retirée d’un toucher.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (11 déc., article-pas-paire — Julien : « Et dit article pas paires. ») un seul mot pour tout ce qu'il vend.
  { id: 'article-pas-paire', date: '2026-12-11', titre: 'VRM dit « article » partout', phrase: 'Un même mot pour tout ce que tu vends, sur chaque écran.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., entete-fixe — Julien : le bandeau « Annonces » ne bouge pas quand on glisse) docs/passation/2026-12-11-entete-fixe.md.
  { id: 'entete-fixe', date: '2026-12-11', titre: 'Le titre reste en place quand tu glisses', phrase: 'Plus d’élastique sous le bandeau du haut, sur chaque écran.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., favoris-envoi-revenu, ext. 5.602.0) Julien : « j'ai plus du tout les messages aux favoris » — la raison et le geste étaient SOUS 176 favoris lus.
  { id: 'favoris-raison-en-haut', date: '2026-12-11', titre: 'Favoris : la raison et le geste en haut', phrase: 'Personne à qui écrire ? Les chiffres et un bouton d’abord.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (11 déc., vestiaire-a-expedier — Julien) docs/passation/2026-12-11-vestiaire-a-expedier.md : la vente « à envoyer » lue sur « Mes ventes ».
  { id: 'vestiaire-a-envoyer', date: '2026-12-11', titre: 'Ventes Vestiaire à envoyer, avec leur bordereau', phrase: 'Photo, N°, prix et bordereau imprimable, comme une vente Vinted.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (11 déc., studio-photo-11dec, ext. 5.603.0 marquetoutes) docs/passation/2026-12-11-studio-photo.md : le studio ne fait que les photos ;
  // « Enregistrer » pose le filigrane (animé) et range UN dossier ; « Publier » part d'un dossier choisi ; chaque photo filigranée = son article.
  { id: 'studio-photo', date: '2026-12-11', titre: 'Nouveau studio photo : viseur, dossier, filigrane', phrase: 'Enregistrer range un dossier ; chaque photo retrouve son article.', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., imprimer-retiree — Julien sur iPhone) l'impression ne passe plus sous la pastille ; « Retirée partout » se lit juste.
  { id: 'numeros-sans-suggestion', date: '2026-12-11', titre: 'Plus de « N° à écrire »', phrase: 'VRM numérote seul ; le N° s’affiche sur l’article.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., confiance-argent) docs/passation/2026-12-11-confiance-argent.md : bénéfice par compte à côté de « Par site ».
  { id: 'benefice-par-compte', date: '2026-12-11', titre: 'Le bénéfice de chaque compte, près des sites', phrase: 'Argent montre ce que rapporte chaque compte Vinted, couverture comprise.', tab: 'compta', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'factures-pro-email', date: '2026-12-11', titre: 'Factures Pro envoyées dès l’e-mail de vente', phrase: 'Automatique ou « Me demander », compte par compte.', tab: 'invoices', pour: 'pro', mode: 'tous', sites: ['tous'] },
  // (11 déc., ebay-incroyable — Julien : « prendre les photos que j'ai prises dans l'application ») le formulaire eBay propose d'abord ses photos VRM.
  // (11 déc. nuit, ebay-incroyable — Julien : « l'onglet eBay est nul et incompréhensible ») docs/passation/2026-12-11-ebay-incroyable.md §8.
  { id: 'ebay-accueil', date: '2026-12-11', titre: 'eBay : tout se comprend d’un coup', phrase: 'Ce qui est en ligne, ce qu’il faut faire, Publier.', tab: 'ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'ebay-photos-vrm', date: '2026-12-11', titre: 'eBay : tes photos VRM d’abord', phrase: 'Les photos préparées de l’article sont déjà choisies.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (11 déc., robot-conseiller — Julien : « fais un robot qui conseille », « Oui sur toute l'app ») docs/passation/2026-12-11-robot-conseiller.md.
  // (11 déc., ebay-publier) docs/passation/2026-12-11-ebay-publier.md : livraison choisie, récapitulatif avant « Publier », publication auto relue.
  { id: 'ebay-publier-recap', date: '2026-12-11', titre: 'eBay : livraison choisie, tout revu avant publier', phrase: 'L’acheteur voit tes modes de livraison ; rien ne part incomplet.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (11 déc., ebay-tout-dans-vrm) docs/passation/2026-12-11-ebay-tout-dans-vrm.md : objet non reçu, retour reçu, annulation.
  { id: 'ebay-tout-dans-vrm', date: '2026-12-11', titre: 'eBay : réclamations et annulations sans ouvrir eBay', phrase: 'Envoie le suivi, rembourse, annule : relu chez eBay.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (11 déc., ebay-apres-vente) docs/passation/2026-12-11-ebay-apres-vente.md : retours, litiges, vendues ailleurs, argent par vente.
  // (11 déc., confiance-argent) docs/passation/2026-12-11-confiance-argent.md : bénéfice par compte à côté de « Par site ».
  // (11 déc., accueil-vendeurs) docs/passation/2026-12-11-accueil-vendeurs.md : importer en copier-coller, parcours écarté pour de bon.
  { id: 'accueil-vendeurs', date: '2026-12-11', titre: 'Importer ton stock en copier-coller', phrase: 'Colle les lignes de ton tableur ; aperçu, puis Annuler en un toucher.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., recherche-historique — Julien : « fais tout ce que tu as dit ») acheteurs dans la loupe, vente Vestiaire dans la frise,
  // gestes en série du Stock, issue par article.
  { id: 'recherche-historique', date: '2026-12-11', titre: 'Cocher plusieurs articles du Stock, un geste', phrase: 'La loupe trouve un acheteur ; chaque article dit son résultat.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'robot-conseiller', date: '2026-12-11', titre: 'Le petit robot te conseille', phrase: 'En tête de chaque écran : le geste qui presse, puis les autres.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., imprimer-retiree — Julien sur iPhone) l'impression ne passe plus sous la pastille ; « Retirée partout » se lit juste.
  { id: 'imprimer-retiree', date: '2026-12-11', titre: 'Imprimer marche, « vendue sur » sans ambiguïté', phrase: 'Le bouton Imprimer se touche ; la feuille dit où c’est vendu.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., interface-oublies — reprise partielle de #1864) L'écran d'ouverture : le mot VRM en vecteur, et le pourcentage
  // de la barre (ses vrais jalons, écrit en CSS : aucun octet de JS). Squelette et copie instantanée inchangés.
  { id: 'ouverture-pourcentage', date: '2026-12-11', titre: 'L’ouverture : le mot VRM et un pourcentage', phrase: 'La barre dit où en est le chargement, sans attendre plus.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (3 déc., lot icones-minimales, #1692 — entré dans main le 11 déc., interface-oublies) Une seule famille d'icônes (grille 24,
  // trait 1,5, tracés Lucide), le mot VRM net en vecteur, marques des sites sobres (une encre, plus d'orange).
  { id: 'icones-minimales', date: '2026-12-11', titre: 'Des icônes plus nettes, partout', phrase: 'Une seule famille au trait fin, et le logo VRM net.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (8 déc., Julien : « quand on clique sur le pop-up ça nous redirige […] sur l'info qu'il dit ; ce qui a été ajouté entouré en
  //  surbrillance ») docs/passation/2026-12-08-nouveautes-surbrillance.md — entré dans main le 11 déc. (interface-oublies, #1871).
  { id: 'nouveautes-surbrillance', date: '2026-12-11', titre: 'Les nouveautés arrivent en haut', phrase: 'Touche-la : son écran s’ouvre, l’ajout entouré.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., favoris-envoi-revenu, ext. 5.602.0) Julien : « j'ai plus du tout les messages aux favoris » — la raison et le geste étaient SOUS 176 favoris lus.
  // (11 déc., vestiaire-a-expedier — Julien) docs/passation/2026-12-11-vestiaire-a-expedier.md : la vente « à envoyer » lue sur « Mes ventes ».
  // (11 déc., bugs-ordi, décisions de Julien) docs/passation/2026-12-10-bugs-ordinateur.md : un seul modèle de haut d'écran.
  { id: 'tete-un-modele', date: '2026-12-11', titre: 'La cloche à côté du titre, partout', phrase: 'Plus de bande vide en haut ; Argent a une seule navigation.', tab: 'journee', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (11 déc., ebay-onglet) eBay relié en v4 : lectures, argent, dernières ventes ; une vente eBay vue à l'instant masque ailleurs.
  // (10 déc., chargement-rapide — Julien : « tu cherches seulement les informations qu'on voit ») src/lecturesEcran.js.
  // (11 déc., studio-photo-11dec, ext. 5.603.0 marquetoutes) docs/passation/2026-12-11-studio-photo.md : le studio ne fait que les photos ;
  // « Enregistrer » pose le filigrane (animé) et range UN dossier ; « Publier » part d'un dossier choisi ; chaque photo filigranée = son article.
  // (11 déc., extension-oublies — report de #1666) docs/passation/2026-12-11-extension-oublies.md : la marque de la photo de l'e-mail relie la vente à son N°.
  // (11 déc., ebay-apres-vente) docs/passation/2026-12-11-ebay-apres-vente.md : retours, litiges, vendues ailleurs, argent par vente.
  // (11 déc., article-pas-paire — Julien : « Et dit article pas paires. ») un seul mot pour tout ce qu'il vend.
  // (11 déc., imprimer-retiree — Julien sur iPhone) l'impression ne passe plus sous la pastille ; « Retirée partout » se lit juste.
  { id: 'ebay-relie-v4', date: '2026-12-11', titre: 'eBay relié : lectures et argent en rangées', phrase: 'Une vente eBay sue à l’instant se retire ailleurs.', tab: 'plat_ebay', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  { id: 'chargement-ecran-dabord', date: '2026-12-10', titre: 'L’écran ouvert se charge en premier', phrase: 'Le reste se lit ensuite, sans ralentir ce que tu regardes.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (10 déc., v4-suite) Stock à l'ordinateur : la case choisie pleine, « Aucun meuble » centré.
  { id: 'stock-ordi-v4', date: '2026-12-10', titre: 'Stock à l’ordinateur plus net', phrase: 'La case choisie se voit, l’écran vide est centré.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (10 déc., chargement-rapide — Julien : « tu cherches seulement les informations qu'on voit ») src/lecturesEcran.js.
  // (10 déc., bugs iPhone — Julien : « fais tout ») chaque vente dans une case, prix à deux décimales, états vides v4.
  { id: 'iphone-finitions-10dec', date: '2026-12-10', titre: 'Ventes : chaque vente comptée, prix au centime', phrase: 'Toutes les ventes en rangées claires ; les prix toujours écrits « 28,00 € ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (10 déc. soir, Julien : « une connexion absolument parfaite dans l'application VRM pour eBay ») Sans extension, minimaliste.
  { id: 'ebay-connexion-minimale', date: '2026-12-10', titre: 'Connecter eBay : un titre, un bouton', phrase: 'Sans extension ; chaque erreur dit quoi faire.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (10 déc., ventes-email-plateformes — Julien : « je veux déjà que tu puisses lire le mail de la vente ») sans gabarit.
  { id: 'ventes-email-plateformes', date: '2026-12-10', titre: 'Ventes lues dans tes e-mails', phrase: 'Vestiaire, Leboncoin ou eBay : la vente apparaît dès son e-mail.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (10 déc., v4-suite-paslu) Organisation pas lue : l'état vide v4 et « Réessayer », plus de phrase longue encadrée.
  { id: 'v4-organisation-paslu', date: '2026-12-10', titre: 'Organisation : un échec dit plus court', phrase: 'Une phrase et « Réessayer » si rien n’est lu.', tab: 'organisation', pour: 'tous', mode: 'tous' },
  // (10 déc., v4-suite-tvb) « Tout va bien ? » : plus de « Pourquoi ? » sur chaque ligne ; la ligne se déplie d'un toucher.
  { id: 'v4-tvb-pourquoi', date: '2026-12-10', titre: 'Tout va bien : moins de « Pourquoi ? »', phrase: 'Touche une ligne pour lire sa raison.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (10 déc., v4-suite-masques) Masqués vide : l'état vide v4, une phrase courte, plus de « 0 achat masqué ».
  { id: 'v4-masques-vide', date: '2026-12-10', titre: 'Masqués : un écran vide plus clair', phrase: 'Une icône et une phrase quand rien n’est masqué.', tab: 'masques', pour: 'tous', mode: 'tous' },
  // (10 déc., favoris-envoi, ext. 5.598.0) Julien : « favori Vestiaire, j'appuie sur Envoyer et ça fait rien » — la confirmation restait sous la liste.
  { id: 'favoris-vestiaire-envoi', date: '2026-12-10', titre: 'J’aime Vestiaire : « Envoyer » confirme à l’écran', phrase: 'La confirmation reste en bas, à portée de doigt.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (10 déc., ext. 5.597.0) Julien : « l'extension lit mal les ventes sur Vestiaire Collective » — liste « à expédier » lue en entier, vente finie, veille.
  { id: 'ext-5597-ventes-vestiaire', date: '2026-12-10', titre: 'Ventes Vestiaire mieux lues', phrase: 'Une vente envoyée ou annulée n’est plus « à envoyer ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (10 déc., Julien : « je veux un achat finalisé, achat en cours et achat annulé ») Achats en trois cases, un annulé jamais à retirer.
  // (10 déc. après-midi — « des onglets pour chaque cas ; retour va avec litige ») la quatrième case, Achats et Ventes.
  { id: 'ventes-quatre-cases', date: '2026-12-10', titre: 'Ventes : en cours, terminées, annulées, retours', phrase: 'Une case par cas ; les retours et les litiges ensemble.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'achats-trois-etats', date: '2026-12-10', titre: 'Achats : en cours, finalisés, annulés, retours', phrase: 'Un achat annulé n’est plus parmi les colis à retirer.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (10 déc., Julien : « Est-ce que tu as aussi mis le design sur l'ordi ? ») la v4 sobre sur l'ordinateur et l'iPad (≥ 760 px).
  { id: 'v4-ordinateur', date: '2026-12-10', titre: 'Le nouveau design aussi sur l’ordinateur', phrase: 'Sombre et sobre sur ordinateur et iPad, boutons faciles à viser.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (10 déc. après-midi, argent-benefice) Julien : « des graphiques dans Argent, hyper simples à comprendre, vraiment hyper minimalistes ».
  { id: 'argent-graphiques', date: '2026-12-10', titre: 'Argent : ton bénéfice et un graphique', phrase: 'Ce que tu vends jour par jour, ta marge, mois au choix.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (10 déc., lot argent-benefice) Julien : « le bénéfice ici, l'argent généré au total et par plateforme ».
  { id: 'argent-par-site', date: '2026-12-10', titre: 'Argent : ventes et bénéfice par site', phrase: 'Vinted, eBay, Leboncoin, Vestiaire, au mois et à l’année.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (10 déc., v4-suite) Communauté, Brancher VRM, Parrainage, Ma semaine… : la tête v4 (rond de retour, un seul titre).
  { id: 'v4-pages-menu', date: '2026-12-10', titre: 'Les autres écrans au même dessin', phrase: 'Un rond pour revenir, un seul grand titre.', tab: 'communaute', pour: 'tous', mode: 'tous' },
  // (10 déc., Julien : « en haut, je n'ai plus l'onglet pour voir tous les onglets ») un rond « grille » en haut de chaque onglet ouvre le Menu.
  { id: 'menu-en-haut', date: '2026-12-10', titre: 'Le Menu revient en haut', phrase: 'Le rond grille en haut à droite ouvre tous les écrans.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (10 déc., lot « Pop-ups v4 » — Julien : « fais un vrai pop-up beau ») la mise à jour de l'extension en dialogue v4.
  { id: 'popups-v4', date: '2026-12-10', titre: 'Mise à jour de l’extension, plus claire', phrase: 'Tes versions dites, un bouton, trois étapes.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (10 déc., extension-magnifique, ext. 5.594.0) Julien : « une extension magnifique […] on voit ce qu'elle a capté » — robot, Accueil d'un coup d'œil.
  { id: 'extension-magnifique', date: '2026-12-10', titre: 'L’extension dit tout d’un coup d’œil', phrase: 'Lien avec VRM, comptes, ce qui est capté et ce qui reste.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (10 déc., Julien : « Fais un meilleur design pour le plus, quand on ajoute des photos ») le « + » et l'atelier photos en v4.
  { id: 'plus-photos-v4', date: '2026-12-10', titre: 'Le « + » et tes photos, plus clairs', phrase: 'Chaque photo dit si elle est prête ; reprendre d’un toucher.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (10 déc., nouveau-vendeur-parfait) docs/passation/2026-12-10-nouveau-vendeur.md : « Bien démarrer » en 4 étapes au plus, 3 pour eBay seul.
  { id: 'bien-demarrer-court', date: '2026-12-10', titre: 'Bien démarrer : seulement les étapes utiles', phrase: 'Quatre étapes au plus ; eBay seul : trois, sans extension.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (10 déc., ebay-onglet — Julien : « tu n'as pas fait un onglet dédié pour eBay ») L'onglet eBay dans la barre, ses parties et ses états.
  { id: 'ebay-onglet', date: '2026-12-10', titre: 'L’onglet eBay dans ta barre', phrase: 'Annonces, ventes par état, messages et chiffres au même endroit.', tab: 'ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-seul) Un vendeur eBay seul (API officielle, sans extension) : plus rien qui suppose Vinted.
  { id: 'ebay-seul', date: '2026-12-09', titre: 'Vendeur eBay seul : tout VRM sans Vinted', phrase: 'Aujourd’hui, Argent, Stock et Messages lisent tes ventes eBay.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-retour-video) Retour eBay contrôlé à l’arrivée ; vidéo ajoutée à une annonce eBay.
  { id: 'ebay-retour-video', date: '2026-12-09', titre: 'eBay : retour contrôlé, vidéo dans l’annonce', phrase: 'Compare la paire revenue à ta fiche ; ajoute ta vidéo.', titreArt: 'eBay : retour contrôlé, vidéo dans l’annonce', phraseArt: 'Compare l’article revenu à ta fiche ; ajoute ta vidéo.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-analyse) Julien : « fais des trucs de ouf pour eBay » — entonnoir, niveau vendeur, caractéristiques (src/ebay/AnalyseEbay.jsx).
  { id: 'ebay-analyse', date: '2026-12-09', titre: 'eBay : pourquoi ça ne vend pas', phrase: 'Un geste par annonce, ton niveau vendeur, caractéristiques complétées.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-plus) docs/passation/2026-12-09-ebay-plus.md : ventes réussies (faits), mode absence, code promo public.
  { id: 'ebay-plus', date: '2026-12-09', titre: 'eBay : ventes réussies, absence, code promo', phrase: 'Des faits sur 90 jours ; un code public, jamais sous ton mini.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-photos-sante) L'ordre des photos d'une annonce eBay et sa santé, faits lus chez eBay.
  { id: 'ebay-photos-sante', date: '2026-12-09', titre: 'eBay : ordre des photos et santé', phrase: 'Chaque annonce a son score ; chaque point faible s’ouvre.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-paiements-fideles) docs/passation/2026-12-09-ebay-paiements-fideles.md.
  { id: 'ebay-paiements-fideles', date: '2026-12-09', titre: 'eBay : argent retenu, acheteurs qui reviennent', phrase: 'Raison et date de libération lues ; prochain versement daté.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-marketing) eBay → Promotion : promotion éteinte par défaut + plafond, « rentable ? », soldes et remise multi-articles au plancher.
  { id: 'ebay-marketing', date: '2026-12-09', titre: 'eBay : promotion rentable, soldes, remise multi-articles', phrase: 'Éteint par défaut, plafond de taux, jamais sous ton prix plancher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-dormantes-groupe) Recréer les annonces eBay qui dorment ; modifier plusieurs annonces eBay d'un coup.
  { id: 'ebay-dormantes-groupe', date: '2026-12-09', titre: 'eBay : recréer ce qui dort, modifier en série', phrase: 'Prix, quantité, délai, texte : aperçu puis ton toucher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-import-reussite) « Importer mes annonces Vinted » en brouillons eBay, publiés sur SON toucher ; la 1re vente eBay fêtée.
  { id: 'ebay-import-reussite', date: '2026-12-09', titre: 'Tes annonces Vinted sur eBay, d’un geste', phrase: 'Coche, VRM crée les brouillons, tu publies d’un toucher.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-variations-quantite) Des brouillons cochés en UNE annonce à variantes (un N° chacune) ; le stock relu.
  { id: 'ebay-variations-quantite', date: '2026-12-09', titre: 'eBay : une annonce, plusieurs variantes', phrase: 'Chaque variante garde son N° ; le stock est relu chez eBay.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-heure-delai) Ses heures de vente eBay (faits comptés), « Programmer à la meilleure heure », délai d'envoi en direct.
  { id: 'ebay-heure-delai', date: '2026-12-09', titre: 'eBay : délai d’envoi en direct', phrase: 'Le temps qui reste pour poster.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., lot vinted-vers-ebay) Julien : « dès qu'on passe sur Vinted, ça poste sur eBay ». eBay › Automatismes.
  { id: 'vinted-vers-ebay', date: '2026-12-09', titre: 'Nouvelle annonce Vinted, publiée aussi sur eBay', phrase: 'Éteint par défaut, jamais deux fois, jamais sous ton prix mini.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-impayes-frais) Ventes + eBay → Argent : annuler un impayé sur SON toucher ; frais détaillés par vente, export CSV.
  { id: 'ebay-impayes-frais', date: '2026-12-09', titre: 'eBay : impayés annulés, frais détaillés', phrase: 'Annule un acheteur qui ne paie pas ; frais exportés en CSV.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (9 déc., lot message-vente-source) Julien : « Vas-y fais tout » — SON message après la vente eBay, éteint et vide par défaut.
  { id: 'message-apres-vente-ebay', date: '2026-12-09', titre: 'Ton message après la vente eBay', phrase: 'Un seul message à l’acheteur payé, ton texte, éteint par défaut.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., lot message-vente-source) Argent : le bénéfice par compte Vinted d'achat, Leboncoin, boutique, autre.
  { id: 'benefice-par-source', date: '2026-12-09', titre: 'Bénéfice par source d’achat', phrase: 'Par compte Vinted, Leboncoin, boutique : la couverture dite.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (9 déc., onglets-au-choix — Julien : « laisser le choix, comme les apps iPhone, de mettre les onglets qu'on veut »).
  { id: 'onglets-au-choix', date: '2026-12-09', titre: 'Choisis les onglets de ta barre', phrase: 'Menu → Onglets de la barre : glisse, retire, ajoute.', tab: 'menu', pour: 'tous', mode: 'tous' },
  // (9 déc., modeles-fiche-photo) Un modèle de description par défaut par site ; la fiche proposée depuis une photo.
  { id: 'modeles-fiche-photo', date: '2026-12-09', titre: 'Un modèle de description par site', phrase: 'Il se remplit avec l’article ; la photo propose marque et titre.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., mode-vacances) Julien : « Mode vacances partout en un geste » — Vinted, Leboncoin, eBay, Vestiaire, puis « Je suis rentré ».
  { id: 'vacances-partout', date: '2026-12-09', titre: 'Mode vacances partout en un geste', phrase: 'Tes dates, tes sites, puis « Je suis rentré » remet tout.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-connexion-belle) Julien : « un bel onglet de connexion quand on connecte le eBay ».
  { id: 'ebay-connexion-belle', date: '2026-12-09', titre: 'Connexion eBay plus claire, plusieurs comptes', phrase: 'Particulier ou pro lu chez eBay, puis un guide pas à pas.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-accompagnement) eBay accompagné : assistant « premier article », aperçu acheteur, bulles, mode simple.
  { id: 'ebay-accompagnement', date: '2026-12-09', titre: 'eBay pas à pas, avec un aperçu', phrase: 'Premier article guidé, aide la première fois, mode simple.', tab: 'ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., espace-ebay) L'onglet eBay : le tableau du jour, puis annonces, offres, commandes, argent, acheteurs, retours, automatismes.
  { id: 'espace-ebay', date: '2026-12-09', titre: 'Un onglet eBay : tout eBay ensemble', phrase: 'Commandes, offres, argent, acheteurs et retours au même endroit.', tab: 'ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-instantane) Vente eBay notifiée ⇒ relue ⇒ la paire part des autres sites ; la pub eBay mesurée.
  { id: 'ebay-instantane', date: '2026-12-09', titre: 'Vente eBay : retirée ailleurs en secondes', phrase: 'Et la pub eBay : ventes amenées, frais, bénéfice.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (9 déc., maquettes v4 02, 03, 04, 24) Annonces au téléphone : une liste, Filtres et « ⋯ » en feuilles.
  { id: 'v4-annonces', date: '2026-12-09', titre: 'Annonces : une liste, filtres en feuille', phrase: 'En ligne, Brouillons, Toutes ; le reste dans Filtres et « ⋯ ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., v4) Stock visuel au téléphone : étagères en cases, portants à crochets, Ranger « Posée en A4 ».
  { id: 'stock-v4-cases', date: '2026-12-09', titre: 'Stock : tes étagères en cases', phrase: 'Chaque paire dans sa case, « Posée en A4 » pour ranger.', titreArt: 'Stock : tes étagères en cases', phraseArt: 'Chaque article dans sa case, « Posé en A4 » pour ranger.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (9 déc., maquettes v4 13-16, 07, 08, 10, 11, 49) Argent Année, Déclarer, Factures, Statistiques ; vente ouverte, comptoir.
  { id: 'v4-argent-ventes-achats', date: '2026-12-09', titre: 'Argent, vente ouverte et comptoir redessinés', phrase: 'Année, Déclarer, Factures, Statistiques ; code de retrait en grand.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (9 déc., Julien : « que tout soit fluide ») docs/passation/2026-12-09-fluide.md : onglets revenus tels quels, tirer pour actualiser, hors ligne propre.
  { id: 'fluide', date: '2026-12-09', titre: 'Plus fluide, comme une vraie app', phrase: 'Tirer pour actualiser, onglet retouché remonte, point gris hors ligne.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (9 déc., retirer-partout-auto — Julien : « si tu es sûr que c'est exactement le même article, tu mets en pause ») feuille guidée.
  { id: 'retirer-partout-auto', date: '2026-12-09', titre: 'Vendue : retirée seule des autres sites', phrase: 'Leboncoin en pause, eBay en pause, Vinted masquée ; pas à pas sinon.', titreArt: 'Vendu : retiré seul des autres sites', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (9 déc., lot extension-v4) le design v4 dans toute l'extension : panneau, fenêtre de l'icône, écran plein, bandeaux.
  { id: 'extension-v4', date: '2026-12-09', titre: 'L’extension prend le nouveau design', phrase: 'Extension 5.591.0 : sombre, sobre, un seul bouton blanc.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (9 déc., lot vestiaire-vente-parfaite) Julien : « je veux que ça s'affiche en pop-up quand j'ouvre VRM », bordereau dans Ventes.
  { id: 'vente-arrivee-vestiaire', date: '2026-12-09', titre: 'Ta vente Vestiaire s’ouvre à l’arrivée', phrase: 'Photo, prix, N° et bordereau à imprimer, en un toucher.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (9 déc., Julien sur Aujourd'hui v4 : « bug visuel, et tu peux ajouter des infos ») ce mois, bénéfice, par site, l'essentiel en liste.
  { id: 'v4-aujourdhui-infos', date: '2026-12-09', titre: 'Aujourd’hui : ce mois, bénéfice, par site', phrase: 'Colis, offres et annonces en ligne d’un coup d’œil.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-lot-boite-defauts) eBay : vendre un lot, boîte et accessoires, défauts en tête — docs/passation/2026-12-09-ebay-lot-boite-defauts.md.
  { id: 'ebay-lot-boite-defauts', date: '2026-12-09', titre: 'eBay : lots, boîte et défauts bien affichés', phrase: 'Plusieurs articles en une annonce ; défauts en tête, photo comprise.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., atelier-publier, ext. 5.589 vintedfile) Julien : « publier sur les 3 sites d'un seul bouton depuis l'atelier ».
  { id: 'atelier-publier', date: '2026-12-09', titre: 'Publier sur plusieurs sites d’un bouton', phrase: 'Depuis l’atelier : « En ligne » seulement quand l’annonce est vue.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., envois-qr — Julien : « Ok pour les envois sans impression ») le QR de dépôt Leboncoin, hors du lot à imprimer.
  { id: 'envois-qr', date: '2026-12-09', titre: 'Envoi au QR : rien à imprimer', phrase: 'Le QR Leboncoin en grand au dépôt, même hors ligne.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (9 déc., litige-assistant) Julien : « la date limite, les preuves, et pas à pas jusqu'à la remise en stock ».
  { id: 'litige-assistant', date: '2026-12-09', titre: 'Litige ou retour : l’assistant pas à pas', phrase: 'Date limite, preuves rassemblées, puis retour en stock sous son N°.', tab: 'litiges', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-chiffres) eBay → Chiffres : où vendre au même prix, ce qui part vite, le relevé du mois.
  { id: 'ebay-chiffres', date: '2026-12-09', titre: 'eBay : où vendre, ce qui part vite', phrase: 'Et le relevé du mois, identique à Argent, en CSV ou PDF.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (9 déc., lot thermique-imprimante — Julien : « fais bien les bordereaux pour les imprimantes thermiques, regarde comment font les autres »)
  { id: 'thermique-imprimante', date: '2026-12-09', titre: 'Imprimante thermique : réglée une fois, page test', phrase: 'Papier, échelle, marges ; 203 ou 300 dpi ; images vers l’app.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., ebay-fiche-texte) Titre eBay au maximum, pointures converties par table de marque, réponses de la paire.
  { id: 'ebay-fiche-texte', date: '2026-12-09', titre: 'eBay : titres au maximum, pointures exactes', phrase: 'Titre complet, US/UK par table de marque, réponses en un toucher.', tab: 'plat_ebay', pour: 'sneakers', mode: 'tous' },
  // (9 déc., ebay-europe) Vendre sur eBay.de/.it/.es (même prix, euros), soldes au plancher, authenticité garantie lue chez eBay.
  { id: 'ebay-europe', date: '2026-12-09', titre: 'eBay : vendre en Europe, soldes, authenticité', phrase: 'Allemagne, Italie, Espagne au même prix ; soldes jamais sous ton plancher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., Julien : « Parfait applique à toute l'app ») le design v4 : sombre, aéré, un seul bouton blanc par écran.
  { id: 'design-v4', date: '2026-12-09', titre: 'Nouveau design, plus sobre et aéré', phrase: 'Un bouton blanc, des graphiques à toucher.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (9 déc., v4) Messages, une conversation, Favoris, E-mails et Retours au dessin des maquettes v4 (téléphone).
  { id: 'v4-messages', date: '2026-12-09', titre: 'Messages, e-mails et retours redessinés', phrase: 'Listes nettes, le reste dans le « ⋯ ».', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (9 déc., maquettes v4 23, 25-45, 54 validées) Le Menu, Paramètres et Mes comptes au dessin v4.
  { id: 'v4-parametres', date: '2026-12-09', titre: 'Paramètres et Menu redessinés', phrase: 'Une liste, huit rubriques, vos comptes avec leur photo.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., lot ebay-reglages-vente) Julien : « fais tout » — retours en un toucher, exigences acheteurs, enchères au plancher.
  { id: 'ebay-reglages-vente', date: '2026-12-09', titre: 'eBay : retours, acheteurs à risque, enchères', phrase: 'Réglés d’un toucher ; une enchère jamais sous ton plancher.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., photo-preuve) « Photo du colis » : 1 ou 2 photos datées, rangées avec la vente, pour un litige.
  // (9 déc., photos-guidees) L'appareil d'un nouvel article montre un cadre par vue attendue et ce qui manque.
  { id: 'photos-guidees', date: '2026-12-09', titre: 'Photos guidées : une vue à la fois', phrase: 'Face, côté, étiquette… VRM dit ce qui manque.', titreArt: 'Photos guidées : une vue à la fois', phraseArt: 'Devant, dos, détail… VRM dit ce qui manque.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'photo-preuve-colis', date: '2026-12-09', titre: 'Photo du colis, preuve en cas de litige', phrase: 'La paire dans son carton, datée, rangée avec sa vente.', titreArt: 'Photo du colis, preuve en cas de litige', phraseArt: 'L’article dans son carton, daté, rangé avec sa vente.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'filigrane-v2', date: '2026-12-09', titre: 'Tes photos reconnues même recadrées ou tournées', phrase: 'La marque invisible tient aussi sur eBay, carré, miroir, recompression.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (9 déc., atelier-vente) Le « + » : photos comme Vinted, appareil natif, tri en paquets, marquage, « Annonce reconnue ».
  { id: 'atelier-vente', date: '2026-12-09', titre: 'Nouvel atelier : photos, marque, galerie', phrase: 'Cent photos triées en articles ; VRM reconnaît l’annonce postée.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (9 déc., ext. 5.586 avatarsites) Julien : « la photo de profil de chaque compte partout ».
  { id: 'ext-5586-avatars', date: '2026-12-09', titre: 'Photo de profil Leboncoin et Vestiaire', phrase: 'Lue au passage sur leurs pages.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., lot resume-soir-20h) Julien : « une seule notification le soir à 20 h : 3 colis à déposer demain · 2 à retirer ».
  { id: 'resume-soir-20h', date: '2026-12-09', titre: 'Le soir à 20 h : demain en bref', phrase: 'Colis à déposer et à retirer, seulement s’il y en a.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (9 déc., ext. 5.584 — Julien : « colis Colissimo déposé, encore marqué à déposer ») n° relu dans l'e-mail de SON bordereau.
  { id: 'colis-depose-colissimo', date: '2026-12-09', titre: 'Colissimo déposé : la vente part seule', phrase: 'Le n° de suivi de son bordereau relie l’e-mail La Poste.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (8 déc., Julien : « Je ne dois avoir aucun ancien design ») Messages, Paramètres, Argent et les codes d'Achats au dessin v3.
  { id: 'v3-derniers-ecrans', date: '2026-12-08', titre: 'Messages et Paramètres au même dessin', phrase: 'Titre dans la barre, pilules, code de retrait net.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (8 déc., ext. 5.583 messageriepage / ecranfin / seriefiable / commandesfrais) Julien : « l'écran qui bloque doit partir », « comme Vintex ».
  { id: 'ext-5583-fiable', date: '2026-12-08', titre: 'Extension : écran libéré, envois plus sûrs', phrase: 'L’écran part à la fin ; reste et heure de fin affichés.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (8 déc., Julien : « mets aussi les annulés avec ceux qui n'ont pas été récupérés ») Un bloc pour l'argent qui revient.
  { id: 'achats-annules-retours', date: '2026-12-08', titre: 'Annulés et retours, un seul bloc', phrase: 'Annulés et colis repartis, avec leur remboursement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (8 déc., Julien : « vas-y applique ça ») Achats : compteurs, colis par point, code en plaque, Argent à revenir en bas.
  { id: 'achats-v3-maquette', date: '2026-12-08', titre: 'Achats : tes colis par point relais', phrase: 'Compteurs en haut, code en plaque, QR à côté.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (8 déc., onglets v3 validés par Julien) Pilules à contour, actif plein d'encre, barre du haut opaque, rien ne bouge.
  { id: 'onglets-v3', date: '2026-12-08', titre: 'Les onglets prennent le dessin validé', phrase: 'Pilules à contour, barre du haut nette, rien ne bouge.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (8 déc., Julien : « le moins de phrases possible », « que des boutons sinon ») Les consignes deviennent des boutons.
  { id: 'moins-de-phrases', date: '2026-12-08', titre: 'Moins de phrases, plus de boutons', phrase: 'Les explications sont sous « Pourquoi ? ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (8 déc., Julien : « j'en peux plus d'avoir une paire marquée à envoyer alors que j'ai reçu l'argent ») `douteEnvoi`.
  { id: 'envoi-a-verifier', date: '2026-12-08', titre: 'Plus de vente payée « à envoyer »', phrase: 'Limite passée sans relecture Vinted : « À vérifier », hors du compte.', tab: 'cat_ventes', pour: 'tous', mode: 'tous' },
  // (8 déc., relier-colonnes — « c'est marqué relié alors que non ») la carte choisie dit l'état de l'ACHAT seul.
  { id: 'relier-etat-achat', date: '2026-12-08', titre: 'Relier : « relié » veut dire achat relié', phrase: 'Sans achat relié, la carte dit « Pas d’achat relié ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (8 déc., relier-colonnes — « faut juste des colonnes plus petites », « avoir les deux c'est bien ») historique-interface-stock.md.
  { id: 'relier-colonnes', date: '2026-12-08', titre: 'Relier : deux colonnes plus petites', phrase: 'Une pilule par colonne, le clavier ne cache plus rien.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (8 déc., capture iPhone de Julien) « Argent à venir » rognée en ovale : la feuille garde sa forme (banc feuille-intacte).
  { id: 'feuille-argent-intacte', date: '2026-12-08', titre: 'Argent à venir : la feuille reste droite', phrase: 'Plus rognée ni décalée : chaque ligne tient dans l’écran.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (8 déc., ext. 5.582 `modelestirage` — Julien : « je veux que les messages soient mieux personnalisables ») Messages → Favoris → Messages.
  { id: 'favoris-modeles', date: '2026-12-08', titre: 'Favoris : plusieurs messages, au hasard', phrase: 'Boutons pour insérer pseudo, article, prix… et aperçu réel.', tab: 'favoris', pour: 'tous', mode: 'tous', cible: '[data-fpm-ouvrir]' },
  // (8 déc., ext. 5.579 panneaulibre / nouveauxpanneau / arretferme) Julien : « ne bloque pas aussi l'extension »,
  //  « les nouvelles infos qu'elle capte en surbrillance », « je mets arrêter, l'onglet ne part pas ».
  { id: 'ext-579-panneau-libre', date: '2026-12-08', titre: 'Extension : le nouveau en surbrillance', phrase: 'Panneau libre pendant une tâche ; Arrêter ferme l’onglet de travail.', tab: 'adistance', pour: 'tous', mode: 'tous' },
  // (8 déc., capture iPhone de Julien : « c'est pas ouf ») Le scanner : caméra plein écran, une fenêtre = la zone lue.
  { id: 'scanner-plein-ecran', date: '2026-12-08', titre: 'Scanner plein écran, plus net', phrase: 'La caméra bord à bord, une fenêtre pour le code.', tab: 'colis', pour: 'tous', mode: 'tous' },
  // (8 déc., « elle doit juste capter tout le site ») docs/passation/2026-12-08-kops-copieur.md
  { id: 'kops-copieur', date: '2026-12-08', titre: 'VRM Kops copie tout Kops', phrase: 'Ouvre tes pages Kops, « Tout copier », puis envoie le fichier.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', cible: '[data-kops-petite]' },
  // (7 déc., capture iPhone de Julien) Ventes « À envoyer » : une vente expédiée (détail relu) sort ; glisser net ; « N° à poser ».
  { id: 'ventes-envoyer-juste', date: '2026-12-07', titre: 'À envoyer : expédiées sorties, glisser net', phrase: 'Une vente partie sort ; sans N°, la rangée le dit.', tab: 'ventes', pour: 'tous', mode: 'tous', cible: '[data-colis-onglet-choix="envoyer"], [data-colis-onglet-choix="envoyes"]' },
  // (7 déc., reprise de #1685, lot photos-parcours) docs/passation/2026-12-03-photos-parcours.md : cinq étapes par article, aperçu.
  { id: 'photos-parcours', date: '2026-12-07', titre: 'Articles en attente : étapes et aperçu', phrase: 'Photos, N°, infos, achat, publier : on voit où on en est.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (7 déc., Julien : « les portants sont mal représentés ») Une tringle, des cintres, chaque article pendu avec SON N°.
  { id: 'stock-portants', date: '2026-12-07', titre: 'Stock : les portants ont leurs cintres', phrase: 'Chaque article pendu avec son N°, les places libres visibles.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., Julien : « Pour les codes de retrait, tri quand même, par point de relais s'il te plaît et par transporteur »).
  { id: 'retraits-tri-point-transporteur', date: '2026-12-07', titre: 'Codes de retrait rangés par point relais', phrase: 'Puis par transporteur ; le point inconnu à la fin.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., tableaux-de-bord) docs/passation/2026-12-07-tableaux-de-bord.md : les favoris en tableau à l'ordinateur, « Choisir une action ».
  { id: 'tableaux-de-bord', date: '2026-12-07', titre: 'Favoris en tableau, à l’ordinateur', phrase: 'Traitée ou non, coche puis « Répondre aux favoris ».', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (7 déc., ext. 5.577 — « ca doit etre automatique », « si email pour dire quoi est relier a quoi », « que tout soit parfait »)
  // (7 déc., « fait une intermediaire ») la petite « VRM Kops » : docs/passation/2026-12-07-kops-tout-capter.md
  { id: 'kops-petite', date: '2026-12-07', titre: 'La petite extension VRM Kops', phrase: 'Elle lit Kops ; si elle s’arrête, l’extension VRM prend le relais.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'kops-automatique', date: '2026-12-07', titre: 'Kops se lit tout seul', phrase: 'États exacts, annulées comprises, et e-mail de chaque compte relié.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., ext. 5.577 kopscapte) docs/passation/2026-12-07-kops-tout-capter.md : comptes et achats lus sur kops.gg, par identité.
  { id: 'kops-tout-capter', date: '2026-12-07', titre: 'Tes achats Kops arrivent dans VRM', phrase: 'Comptes et achats lus sur kops.gg, sans onglet Vinted.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., ext. 5.571, `repubrequetes`) Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ».
  //  docs/passation/2026-12-07-republier-vintex.md
  { id: 'republier-par-la-page', date: '2026-12-07', titre: 'Republier par la page Vinted', phrase: 'Extension 5.576.0 : mêmes étapes, mêmes options, délais au hasard.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (7 déc., ext. 5.569 `modifannonce`) docs/passation/2026-12-07-modifier-annonce-vintex.md : « Éditer les annonces » comme Vintex.
  { id: 'modifier-annonces-sur-place', date: '2026-12-07', titre: 'Éditer tes annonces Vinted depuis VRM', phrase: 'Titre, description, prix et taille de plusieurs articles à la fois.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (7 déc., src/republieeDisparue.js) « Annonces disparues » : la republication proposée, reliée seulement sur SON « Oui ».
  { id: 'disparue-republiee', date: '2026-12-07', titre: 'Annonce disparue : republiée ?', phrase: 'VRM propose la nouvelle annonce ; ton « Oui » garde le N°.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (7 déc., telephone-moins-texte — Julien : « ok bien mais pour le téléphone trop de texte ») une phrase répétée sur chaque ligne
  // dite une fois en tête ; « Relier un achat » en icône ; explications du panneau sous « Pourquoi ? » ; ext. 5.574.0.
  { id: 'telephone-moins-texte', date: '2026-12-07', titre: 'Téléphone : moins de texte', phrase: 'Extension 5.574.0 : une phrase par bloc, le reste sous « Pourquoi ? ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (7 déc., ext. 5.570, `commandesboite`) docs/passation/2026-12-07-ventes-achats-vintex.md : Vinted a retiré sa liste des
  // commandes (404 depuis le 23 nov.) ; l'extension relit tes ventes et tes achats par ta boîte puis le détail de chaque commande.
  { id: 'ventes-achats-boite', date: '2026-12-07', titre: 'Ventes et achats relus à nouveau', phrase: 'Par ta boîte Vinted, sans ouvrir « Mes commandes ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (7 déc., revue textes/boutons) docs/passation/historique-interface-stock.md : l'offre aux J'aime Vestiaire demande d'abord
  // (prix, nombre de personnes) ; feuilles, rappels, synchronisation, Leboncoin, alertes dans la langue affichée.
  { id: 'revue-textes-boutons', date: '2026-12-07', titre: 'Offre aux J’aime : confirmée avant envoi', phrase: 'Le prix et le nombre de personnes, avant que rien ne parte.', tab: 'plat_vestiaire', pour: 'tous', mode: 'tous' },
  // (7 déc., fix-mails-cycle) historique-compta-urssaf-abonnement.md : conseils par e-mail pour tout compte, pages et liens
  // dans ta langue, « sites de vente » plutôt que Vinted seul, factures Pro en pause si l'abonnement est coupé.
  { id: 'mails-cycle-justes', date: '2026-12-07', titre: 'E-mails de VRM : justes et dans ta langue', phrase: 'Conseils réglables par tous, factures et liens plus clairs.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (7 déc., lot notifs-serveur) Rappels colis justes et dans ta langue, pannes à part, paire vendue encore en ligne la nuit.
  { id: 'notifs-serveur-justes', date: '2026-12-07', titre: 'Notifications plus justes, dans ta langue', phrase: 'Colis, retraits et pannes : au bon moment, une seule fois.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (7 déc., accueil-parfait) docs/passation/2026-12-07-accueil-parfait.md : erreurs de connexion jamais en anglais brut, page du
  // nouveau mot de passe dans la langue de l'e-mail, paiement Stripe dans la langue de VRM, accueil à l'ardoise.
  // (7 déc., Administration lot 3, Julien : « je veux absolument tout ») api/_lib/admin-tableau.js + src/composants/AdminActivite.jsx
  // + le résumé et la recherche d'AdminComptes : activité, garde de l'extension, santé, départs, communauté, quotas — propriétaire seul.
  { id: 'admin-tout', date: '2026-12-07', titre: 'Administration : tout ce qui se passe', phrase: 'Ventes, rétention, extensions, captchas, incidents et recherche des comptes.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (7 déc., ext. 5.566.0) docs/passation/historique-vinted-extension.md : notifications d'offre bloquée et d'agent une fois,
  // dans sa langue, au nom du compte ; île « VRM a capté » traduite ; pastille de vérification seulement pendant une action.
  { id: 'extension-notifs-5566', date: '2026-12-07', titre: 'Notifications de l’extension : une fois, plus claires', phrase: 'Le compte, l’article et quoi régler, dans ta langue.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (7 déc., ext. 5.568, Julien 18:34 : « Pause Vinted 403 » au 1er favori, « ça ouvre des onglets ») les favoris partent comme
  // l'outil observé : un seul onglet vinted.fr (le sien, aucun ouvert), la même suite de requêtes, le refus de Vinted noté pour en prouver la cause.
  { id: 'favoris-un-onglet-5568', date: '2026-12-07', titre: 'Favoris : un seul onglet de travail', phrase: 'Extension 5.568.0 : plus d’onglet en trop.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (7 déc., lot fix-popups-app, revue nos 46-61) Les fenêtres et messages : l'offre jugée comme l'extension (« Confirmer N € »
  // si elle refuse), « C'est écrit » retenu à l'impression, refus des favoris pilotés dits, plus d'anglais du navigateur ou de
  // pdf-lib, bandeaux et « Quoi de neuf » dans ta langue, filtrés par tes sites, 10 au plus.
  { id: 'fenetres-claires', date: '2026-12-07', titre: 'Offres et impressions : des fenêtres plus claires', phrase: 'Une offre confirmée part ; « C’est écrit » n’est plus redemandé.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., accueil-parfait) docs/passation/2026-12-07-accueil-parfait.md : erreurs de connexion jamais en anglais brut, page du
  // nouveau mot de passe dans la langue de l'e-mail, paiement Stripe dans la langue de VRM, accueil à l'ardoise.
  { id: 'accueil-parfait', date: '2026-12-07', titre: 'Connexion et mot de passe dans ta langue', phrase: 'Erreurs claires, lien expiré expliqué, paiement traduit.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., compte-tout-supprimer) docs/passation/2026-12-01-compte-tout-supprimer.md : un compte Vinted effacé en entier, N° et compta gardés.
  { id: 'compte-tout-supprimer', date: '2026-12-07', titre: 'Tout supprimer pour un compte Vinted', phrase: 'Deux étapes, une copie avant ; tes N° et ta compta restent.', tab: 'vintedaccounts', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (7 déc., fix-premiere-connexion) La première connexion d'un navigateur ne gardait rien de l'écran de connexion : langue, prénom,
  // code parrain repartaient ; l'e-mail de confirmation suit la langue affichée ; erreurs et écran du code traduits.
  { id: 'premiere-connexion-langue', date: '2026-12-07', titre: 'Inscription : ta langue et ton prénom restent', phrase: 'Le lien parrain aussi ; erreurs de connexion traduites.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., reprise de #1679, lot emails-premium) docs/passation/2026-12-03-emails-premium.md : la sorte en badge, le n° de suivi en évidence.
  { id: 'emails-premium', date: '2026-12-07', titre: 'E-mails : la sorte et le n° visibles', phrase: 'Un badge par sorte, le n° de suivi en évidence.', tab: 'emails', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., ext. 5.564) 17 défauts de la revue : republication (quota, plafond, « fait » sur un échec, arrêt avant le clic),
  // favoris (registre, relance, jeton), ventes (bordereau d'une vente revenue, annonce fermée ≠ vendue), panneau traduit.
  { id: 'extension-revue-5564', date: '2026-12-07', titre: 'Extension 5.564.0 : dix-sept corrections', phrase: 'Republier, favoris et panneau plus sûrs, dans ta langue.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (7 déc., reprise de #1241, lot partage-aidant) docs/passation/2026-11-17-partage-aidant.md
  { id: 'partage-aidant', date: '2026-12-07', titre: 'Partage ton stock avec un aidant', phrase: 'Un lien lecture seule, 24 h ou 7 jours, sans aucun prix.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (7 déc., reprise de #1233, satisfaction-clients) docs/passation/2026-11-16-satisfaction-clients.md
  { id: 'signalement-etats', date: '2026-12-07', titre: 'Tes signalements : reçu, en cours, corrigé', phrase: 'Une notification quand ton problème est corrigé.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'semaine-temps', date: '2026-12-07', titre: 'Ma semaine : argent à venir et temps gagné', phrase: 'Le temps gagné est une estimation sur tes ventes.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (7 déc., reprise de #1231, lot aide-decision) docs/passation/2026-11-16-aide-decision.md
  { id: 'reste-par-modele', date: '2026-12-07', titre: 'Ce qui reste vraiment, par modèle', phrase: 'Après achat et frais, avec les jours en ligne.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  { id: 'argent-dort-meuble', date: '2026-12-07', titre: 'L’argent qui dort, meuble par meuble', phrase: 'Statistiques : ce que tes prix d’achat immobilisent, par meuble.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  // (7 déc., photo de Julien) Ventes au chargement : plus l'ancien instantané à part (chiffres chevauchés, carte qui débordait).
  { id: 'ventes-chargement-propre', date: '2026-12-07', titre: 'Ventes : un chargement propre', phrase: 'Plus de chiffres qui se chevauchent à l’ouverture.', tab: 'ventes', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (7 déc., ext. 5.562, Vestiaire · J'aime) le jeton de la messagerie Vestiaire est un objet : la 5.459 n'acceptait qu'un
  // texte, aucun message aux personnes qui ont aimé n'était jamais parti. Aussi : la connexion lue sur le WebSocket de la page.
  { id: 'vestiaire-aimes-5562', date: '2026-12-07', titre: 'Vestiaire : les messages aux j’aime partent', phrase: 'Extension 5.562.0 : l’envoi aux personnes qui aiment tes articles.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vestiaire'] },
  // (7 déc., train d'extension 5.565.0 #1675 : #1635) docs/passation/2026-12-03-train-extension.md
  { id: 'achats-outil-tiers-forme', date: '2026-12-07', titre: 'Achats d’un autre outil : VRM apprend', phrase: 'Extension 5.565.0 : allume-le au panneau, ouvre ses pages Achats.', tab: 'extension', pour: 'tous', mode: 'tous', sites: ['extension'] },
  // (6 déc., ext. 5.561, `favorissaszero`) pendant un envoi aux favoris, la veille du mode ordinateur allumé ne recharge plus
  // l'onglet vinted.fr et ne lit plus rien ; celle des autres profils de l'ordinateur attend la fin de la série.
  { id: 'favoris-sas-veille-5561', date: '2026-12-06', titre: 'Favoris : rien ne recharge Vinted pendant l’envoi', phrase: 'Extension 5.561.0 : la veille attend la fin des messages.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (6 déc., Paramètres 2/4) Les noms qui disaient mal ce qu'ils font, et une ligne courte sous chaque réglage, au téléphone aussi.
  { id: 'parametres-haut', date: '2026-12-06', titre: 'Paramètres : ton compte en tête', phrase: 'Puis « Tout va bien ? », et trois rubriques claires.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'parametres-noms-clairs', date: '2026-12-06', titre: 'Paramètres : des noms clairs, une ligne chacun', phrase: 'Chaque réglage dit ce qu’il fait, en huit mots au plus.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (6 déc., Julien : « réorganise les paramètres ») Huit catégories par geste au lieu de treize : mêmes réglages, rangés autrement.
  { id: 'parametres-huit-categories', date: '2026-12-06', titre: 'Paramètres rangés en huit catégories', phrase: 'Comptes, extension, ventes, argent : chaque réglage à sa place.', tab: 'settings', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (6 déc., Julien : « je ne peux pas mettre en liste une fois que j'ai mis l'autre option ») « Photos · Liste » en haut d'Achats.
  { id: 'achats-photos-liste', date: '2026-12-06', titre: 'Achats : Photos ou Liste, en haut', phrase: 'Passe d’un affichage à l’autre, et reviens.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (6 déc., ext. 5.557, `favorissas`, Julien : « Vinted a refusé une demande » après 1 favori sur 6) pendant un envoi aux
  // favoris, l'extension ne fait plus rien d'autre chez Vinted, et la demande refusée est nommée sous « Pourquoi ? ».
  { id: 'favoris-sas-5557', date: '2026-12-06', titre: 'Favoris : moins de refus de Vinted', phrase: 'Extension 5.557.0 : rien d’autre chez Vinted pendant l’envoi.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  // (5 déc., fin-1649 — reprend l'ancienne #1649) docs/passation/2026-12-01-ebay-parite.md.
  { id: 'ebay-parite', date: '2026-12-06', titre: 'eBay dans Annonces, comme Vinted', phrase: 'En ligne, retirées et vendues ; Ventes dit « À envoyer ».', tab: 'annonces', pour: 'tous', mode: 'tous', sites: ['ebay'] },
  // (5 déc., fin-1569 — reprend l'ancienne #1569) docs/passation/2026-12-01-agir-connecte-partout.md.
  { id: 'agir-connecte-partout', date: '2026-12-06', titre: 'Un compte pas connecté : boutons éteints', phrase: 'Une ligne courte dit pourquoi ; tout reste visible.', tab: 'messages', pour: 'tous', mode: 'tous', sites: ['extension'] },
  { id: 'achats-points-relais', date: '2026-12-06', titre: 'Achats : points relais et argent à revenir', phrase: 'Chaque achat dit son transporteur ; un colis pas retiré, son remboursement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (5 déc., ext. 5.560 `favorispilote`) Les messages aux favoris pilotés depuis VRM : choisir, envoyer, suivre en direct,
  // Pause / Reprendre, Tout arrêter, Relancer les « Pas parti » — par l'extension de CE compte (src/favorisPilote/).
  { id: 'favoris-depuis-vrm', date: '2026-12-06', titre: 'Favoris : piloter l’envoi depuis VRM', phrase: 'Choisir, envoyer, suivre en direct, mettre en pause, tout arrêter.', tab: 'favoris', pour: 'tous', mode: 'tous', sites: ['vinted'] },
  { id: 'import-achats-csv', date: '2026-12-06', titre: 'Importer les achats d’un autre outil', phrase: 'Achats → menu → Importer : ton fichier CSV, sans doublon.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (5 déc., ligne-plateforme-partout) Le Stock prend la rangée Plateformes · Comptes de Ventes, Annonces et Messages (logos des
  // sites, « Comptes » à droite, plusieurs cochés) ; Colis et Commandes (Ventes) l'avaient déjà (#1755). Banc ligne-plateforme-partout.
  { id: 'stock-sites-comptes', date: '2026-12-05', titre: 'Stock : sites et comptes en haut', phrase: 'Les logos des sites et « Comptes », comme dans Ventes.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (5 déc., ext. 5.553, Julien : « l'extension doit être capable de détecter quand un compte est restreint ou totalement
  // banni ») le bandeau « Compte restreint jusqu'au … » de la page Vinted lu ; plus rien d'automatique jusqu'à la levée.
  { id: 'compte-restreint-5553', date: '2026-12-05', titre: 'Compte restreint par Vinted : détecté', phrase: 'Extension 5.553.0 : plus rien d’automatique jusqu’à la levée, date affichée.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (5 déc., stats sans doublon) « Vendu par semaine » et « Vendu et reçu » retirés : l'Évolution dit tout, une seule fois
  // (vendu « au moins », ventes sans date de versement, écart à la barre d'avant, ventes au tableau).
  { id: 'stats-sans-doublon', date: '2026-12-05', titre: 'Statistiques : chaque chiffre une fois', phrase: 'Vendu et reçu par jour ou semaine : un seul graphique.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  // (5 déc., ext. 5.559.0 `travailtenu`, refait de #1596) un envoi aux favoris ne s'arrête plus sur un onglet de travail « fermé » à tort.
  { id: 'onglet-travail-tenu', date: '2026-12-05', titre: 'Les favoris ne s’arrêtent plus en route', phrase: 'Extension 5.559.0 : l’onglet de travail est rechargé ou rouvert seul.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (5 déc., ext. 5.552, `averifierseul`) un favori « à vérifier » est relu SEUL par l'extension après la pause de Vinted (la même
  // lecture que la relecture d'après l'envoi) : « Envoyé » ou « Pas parti » ; 5 relectures au plus, puis la raison dite sur la rangée.
  { id: 'favoris-a-verifier-seul-5552', date: '2026-12-05', titre: 'Favoris : « à vérifier » se règle seul', phrase: 'Extension 5.552.0 : VRM relit la conversation et tranche lui-même.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (5 déc., ext. 5.554) Favoris : « Déjà contacté » (pastille calme, comptée à part, jamais « Envoyer »), par identité ;
  // la rangée envoyée : « 49 € → 26,60 € · −46 % » à côté du prix, puis UNE ligne « 09:57 · version 2 ».
  { id: 'favoris-deja-contacte-5554', date: '2026-12-05', titre: 'Favoris : « Déjà contacté », plus d’envoi en double', phrase: 'Extension 5.558.0 : l’offre à côté du prix, une ligne par envoi.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (5 déc., lot sante-comptes) src/brancher/TableauComptes.jsx : « État des comptes » dans Brancher VRM — chaque compte (Vinted,
  // Leboncoin, Vestiaire, eBay), branché où, lu quand, pause / vérification / restriction Vinted, envois face aux plafonds, le geste.
  { id: 'etat-des-comptes', date: '2026-12-05', titre: 'L’état de chaque compte, d’un coup d’œil', phrase: 'Branché, lu, pause ou restriction Vinted, envois du jour, le geste.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (5 déc., A2) La même rangée Plateformes · Comptes, tout en haut d'Achats (choix multiples).
  { id: 'achats-rangee-plateformes', date: '2026-12-05', titre: 'Achats : plateformes et comptes en haut', phrase: 'Coche un ou plusieurs sites, un ou plusieurs comptes.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (5 déc., Julien : « passe en ardoise ») en sombre, l'accent vert devient l'ardoise : boutons de confirmation, SES bulles,
  // l'onglet actif ; le vert reste pour un écart positif et « fait » (banc sombre-ardoise).
  { id: 'sombre-accent-ardoise', date: '2026-12-05', titre: 'Mode sombre : accent gris-bleu', phrase: 'Boutons, tes bulles et l’onglet actif passent du vert au gris-bleu.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (5 déc., fin-1577, reprend #1577 du 1er déc.) docs/passation/2026-12-01-garde-fraicheur.md : un flux cassé (le 404 de Vinted du 23 nov.) dit une fois, « données du … » sur l'écran.
  { id: 'garde-fraicheur', date: '2026-12-05', titre: 'Prévenu quand une donnée n’arrive plus', phrase: 'Une notification, et « données du … » sur l’écran touché.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., fin-1567, reprend #1567 du 1er déc.) Julien : « enlève les notifications, ça sert à rien, ça doit être favoris ». L'entrée « Notifications » du menu
  // et de la barre latérale est remplacée par « Favoris » (le panneau de l'extension) ; les réglages restent dans Paramètres → Notifications.
  { id: 'nav-favoris', date: '2026-12-05', titre: '« Favoris » remplace « Notifications » dans le menu', phrase: 'Un toucher ouvre tes favoris ; les réglages restent dans Paramètres.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (5 déc., fin-1591, reprend #1591 du 1er déc.) docs/passation/2026-12-01-relier-achats-enregistre.md : un lien d'achat posé n'est plus
  // effacé par un écran resté ouvert (src/gardeLiens.js) ; une écriture refusée dit « Pas enregistré » + « Réessayer ».
  { id: 'relier-enregistre', date: '2026-12-05', titre: 'Un achat relié reste relié', phrase: 'Le lien tient, même avec plusieurs écrans ouverts.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., fin-1729, reprend #1729 du 4 déc.) src/natif/ChoixCompte.jsx : UN choix de compte partout (E-mails, Ventes, Achats, Messages,
  // Annonces, Stock, eBay) — groupé par site, chaque compte une fois sous son pseudo, adresses non reliées à part.
  { id: 'selecteur-comptes', date: '2026-12-05', titre: 'Choix du compte rangé par site', phrase: 'Chaque compte une fois, sous son pseudo.', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (5 déc., lot extension-affichage, ext. 5.551) L'écran plein pendant une action et la carte « en cours » du panneau : le gris
  // de l'app, la progression en segments, l'état de chaque ligne (en attente, en cours, envoyé, à vérifier), sans bouton noir.
  { id: 'extension-ecran-gris', date: '2026-12-05', titre: 'L’extension au travail, plus lisible', phrase: 'Chaque article et son état, la progression en segments.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (5 déc., ext. 5.550) un message aux favoris parti et relu dans la conversation se dit « envoyé » (relecture tolérante :
  // id rendu par Vinted, texte normalisé, jamais un autre auteur) ; après une offre faite, jamais « rien n'est parti ».
  { id: 'favoris-envoye-relu-5550', date: '2026-12-05', titre: 'Favoris : « envoyé » quand c’est parti', phrase: 'Extension 5.550.0 : le message relu dans la conversation compte comme envoyé.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (5 déc., Administration lot 2) api/_lib/visites-accueil.js + src/accueil/visite.js + la section « Usage » d'AdminComptes :
  // le trafic de l'accueil et les boutons touchés, comptes anonymes en listes fermées (propriétaire seul).
  { id: 'admin-usage', date: '2026-12-05', titre: 'Administration : le trafic et l’usage', phrase: 'Visites de l’accueil, inscriptions et boutons les plus touchés.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (5 déc., ext. 5.549, Julien : « fais comme Vintex ») les messages aux favoris repartent par les requêtes de la page vinted.fr
  // (le chemin 5.455–5.475, liste blanche de 3 écritures) ; jeton de la page, « envoyé » seulement relu (audit-favoris-requetes-vintex).
  { id: 'favoris-envoi-direct-5549', date: '2026-12-05', titre: 'Favoris : envoi direct, sans clic', phrase: 'Extension 5.549.0 : message et offre partent depuis l’onglet vinted.fr.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (5 déc., Administration lot 1) api/_lib/admin-comptes.js + src/composants/AdminComptes.jsx : la liste des comptes et la santé,
  // dans « Administration » (ex-« Ton entreprise »), propriétaire seul (porte serveur).
  { id: 'admin-comptes', date: '2026-12-05', titre: 'Administration : tes comptes et leur santé', phrase: 'Chaque compte, ses sites, son extension, et les e-mails du jour.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (5 déc., lot statut-commandes, ext. 5.547) docs/passation/2026-12-04-statut-commandes.md : Vestiaire / Leboncoin — la preuve
  // du transporteur (son n° exact) passe avant « à expédier » ; « Livrée », « À vérifier · date limite passée » ; prix et photo.
  { id: 'statut-commandes-vc', date: '2026-12-05', titre: 'Commandes Vestiaire : livrée, plus « à expédier »', phrase: 'Le suivi du transporteur fait foi ; prix et photo affichés.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., Julien : « Messages […] mal agencé […] vraiment pas ouf ») À l'ordinateur, Messages devient une messagerie : la
  // liste pleine hauteur à gauche sans carte autour, rangées à filets, la conversation à droite. Banc messages-messagerie.
  // (5 déc., suite de #1720) Messages : la rangée Plateformes · Comptes de Ventes tout en haut (logos, « Comptes » à droite). Banc messages-messagerie P1.
  { id: 'messages-sites-comptes', date: '2026-12-05', titre: 'Messages : sites et comptes en haut', phrase: 'Les logos des sites et « Comptes », comme dans Ventes.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'messages-messagerie', date: '2026-12-05', titre: 'Messages, rangés comme une messagerie', phrase: 'Répondre et faire une offre en bas, comme une messagerie.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (5 déc., lot films-exemple) Les vidéos du « ? » retournées dans l'app d'aujourd'hui, en sombre, avec les seules photos libres
  // de public/exemple et des pseudos inventés (registre et audit : scripts/audit-aide-videos.cjs, audit-accueil-images I6).
  { id: 'videos-aide-actuelles', date: '2026-12-05', titre: 'Les vidéos d’aide montrent l’app actuelle', phrase: 'Touche « ? » puis « Regarder » sur chaque écran.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (5 déc., graphiques) Statistiques · Aperçu : CA et bénéfice mois par mois en colonnes, rythme du mois, part de chaque compte.
  { id: 'stats-graphiques', date: '2026-12-05', titre: 'Statistiques : CA et bénéfice en graphiques', phrase: 'Le rythme du mois et la part de chaque compte.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (5 déc., Argent lisible, 3e passe) Statistiques sans « Mois ▾ » : ventes, panier, marge sur la période choisie ; l'objectif dans Mois.
  { id: 'objectif-dans-mois', date: '2026-12-05', titre: 'L’objectif du mois se règle dans Mois', phrase: 'Statistiques suit une seule période : 7, 30 ou 90 jours.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (5 déc.) Julien : « un logo facture à la place de Pourquoi et Envoyer » — Argent → Factures, chaque ligne.
  { id: 'factures-icone', date: '2026-12-05', titre: 'Factures acheteurs : une icône par vente', phrase: 'Pleine : prête à envoyer. Pâle : touche pour savoir pourquoi.', tab: 'invoices', pour: 'tous', mode: 'tous' },
  // (5 déc., Argent lisible) Statistiques : « Aperçu » en graphiques (mois, sites, comptes) ; Factures rangées par état ; l'écart au mois d'avant.
  { id: 'argent-trois-secondes', date: '2026-12-05', titre: 'Argent : des graphiques, des factures rangées', phrase: 'Mois, sites et comptes en un coup d’œil ; factures par état.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (5 déc., chantier accueil-gris) La page d'accueil publique : la refonte du 1er déc. (#1593) au gris de Ma journée, questions
  // repliées, images refaites depuis l'app actuelle en mode exemple (audit-accueil-images, banc accueil-actuel).
  { id: 'accueil-gris', date: '2026-12-05', titre: 'La page d’accueil montre le VRM actuel', phrase: 'Gris foncé, questions repliées, images de l’app d’aujourd’hui.', tab: 'journee', pour: 'proprietaire', mode: 'tous' },
  // (5 déc.) Le tampon d'un bordereau sans N° dit l'état (« Attente Vinted », « Sans N° »), jamais le titre seul.
  { id: 'tampon-sans-num', date: '2026-12-05', titre: 'Bordereau sans N° : jamais le titre seul', phrase: 'Le tampon dit « Attente Vinted » ou « Sans N° ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., D1) Une vente Leboncoin, Vestiaire ou eBay sans N° ne dit plus « Attente Vinted ».
  { id: 'ventes-sans-num-autres-sites', date: '2026-12-05', titre: 'Ventes : « Sans N° » sur les autres sites', phrase: 'Plus de « Attente Vinted » sur une vente Leboncoin ou eBay.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., Annonces) La même rangée Plateformes · Comptes, tout en haut d'Annonces.
  { id: 'annonces-rangee-plateformes', date: '2026-12-05', titre: 'Annonces : plateformes et comptes en haut', phrase: 'Touche les logos pour choisir un ou plusieurs sites.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (5 déc., Ventes) Le segment « Annulées » et la barre Plateformes · Comptes (choix multiples) sur chaque onglet de Ventes.
  { id: 'ventes-annulees-filtres', date: '2026-12-05', titre: 'Ventes : Annulées, plateformes et comptes', phrase: 'Coche plusieurs plateformes ou comptes ; les commandes annulées ont leur onglet.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., lot style-ile) docs/passation/2026-12-03-style-ile.md §15 : l'écran plein de l'extension sans flou ni bleu (5.542.0).
  { id: 'ecran-plein-net', date: '2026-12-05', titre: 'Écran de l’extension net, sans flou', phrase: 'Pendant une série : un voile sombre, plus de flou.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (5 déc., audit-site-3) Plus de noir avant le gris à l'ouverture : copies et coquille d'une ancienne version refusées.
  { id: 'ouverture-grise', date: '2026-12-05', titre: 'Gris dès l’ouverture, plus de noir', phrase: 'Une ancienne version ne se montre plus avant la nouvelle.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (5 déc., audit-site-3) L'app revenue au premier plan passe seule sur la dernière version ; la version de l'appareil dans Aide.
  { id: 'maj-premier-plan', date: '2026-12-05', titre: 'Toujours la dernière version', phrase: 'En revenant sur VRM, la nouvelle version s’ouvre seule.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (5 déc., lot animations, docs/passation/2026-12-05-animations.md) l'app se révèle, les écrans arrivent en cascade.
  { id: 'animations-ecrans', date: '2026-12-05', titre: 'Des écrans qui arrivent en douceur', phrase: 'Les cartes entrent une à une, les chiffres comptent.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (5 déc., audit-site-3) L'espace démo du propriétaire (Réglages → Aide → Propriétaire) : rejouer animations et pop-ups, données fictives.
  { id: 'espace-demo', date: '2026-12-05', titre: 'Espace démo : rejouer les animations', phrase: 'Chaque pop-up et animation, avec des données fictives.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (5 déc., audit-site-3) La carte des chiffres n'attend que les cases qu'elle montre (réglage du vendeur compris) ; banc attente-levee.
  // (5 déc.) La nuit est gris foncé quel que soit le style choisi (studio, encre… posaient du noir). Banc nuit-gris-styles.
  { id: 'nuit-gris-tous-styles', date: '2026-12-05', titre: 'Plus aucun noir, quel que soit le style', phrase: 'Le mode sombre reste gris foncé partout.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'carte-attend-ce-quelle-montre', date: '2026-12-05', titre: 'Les écrans s’ouvrent sans attente inutile', phrase: 'Chaque carte attend seulement les chiffres qu’elle montre.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., ext. 5.541, F8 recettes-a-distance) L'extension s'adapte sans retéléchargement : recettes de lecture SIGNÉES
  // servies par vrm.center (données seulement, garde-fous dans le code) ; « Mes commandes » déplacée par Vinted ⇒ relue.
  { id: 'recettes-a-distance', date: '2026-12-05', titre: 'L’extension suit Vinted sans réinstaller', phrase: 'Quand Vinted change ses adresses, tes commandes restent lues.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (5 déc., lot a-trancher-visible, docs/passation/2026-12-05-a-trancher-visible.md) « supprimé de Vinted » de nouveau dit.
  { id: 'a-trancher-visible', date: '2026-12-05', titre: 'Supprimée de Vinted : la question revient', phrase: 'Dans « Tout va bien ? », avec ses trois réponses.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (5 déc., audit-site-3) Ventes attendait 1,7 s de trop à l'ouverture sur un nouvel appareil (préparation `vrm_colis_retirer`
  // annoncée sans être publiée ⇒ plafond d'attente) ; banc attente-levee.
  { id: 'ventes-ouverture-rapide', date: '2026-12-05', titre: 'Ventes s’ouvre plus vite', phrase: 'Dès que tes ventes sont lues, sans attente en plus.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., emails-retours) Le sujet d'abord : un e-mail de vente qui annonce l'argent « pour plus tard » reste une vente,
  // jamais un versement ; « Ajoute-le à tes favoris » ne sonne plus « Nouveau favori » (api/_lib/versement-email.js).
  { id: 'emails-sujet-dabord', date: '2026-12-05', titre: 'Ventes et versements lus sans se tromper', phrase: 'Un argent annoncé pour plus tard n’est plus compté reçu.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (5 déc., lot vc-numeros, docs/passation/2026-12-05-vc-numeros.md) la numérotation Vestiaire lancée quel que soit l'écran.
  { id: 'vc-numeros-partout', date: '2026-12-05', titre: 'Vestiaire : chaque annonce a son N°', phrase: 'Même en ouvrant l’app sur le Stock.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (5 déc., lot reprise-ecrans-natif) Ventes et Annonces redessinés retiennent de nouveau, pour le compte : tri et recherche
  // d'Annonces (tableau et téléphone), filtre Statut de Ventes · Toutes (un choix au téléphone), site choisi. Banc reprise-ecrans.
  { id: 'reprise-ecrans-natif', date: '2026-12-05', titre: 'Tes tris et filtres te suivent partout', phrase: 'Annonces et Ventes se rouvrent comme tu les as laissées.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (4 déc., R9 correctifs-restes) docs/passation/2026-12-04-correctifs-restes.md : un `_` de filtre LIKE ne mélange plus les
  // bordereaux de retour avec ceux des ventes ; le petit titre ne passe plus sous les boutons ; un QR illisible n'est plus une image cassée.
  { id: 'correctifs-restes', date: '2026-12-04', titre: 'Bordereaux, titre et codes plus justes', phrase: 'Retours séparés des ventes, titre lisible, QR cassé masqué.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., chantier A4, demande de Julien) Paramètres : Abonnement, E-mails, Automatismes et offres ont leur catégorie, la même
  // au téléphone et à l'ordinateur (src/parametres/categories.js) ; rien n'est retiré, un lien suit sa rangée.
  { id: 'parametres-13-categories', date: '2026-12-04', titre: 'Paramètres mieux rangés', phrase: 'Abonnement, e-mails, automatisations : chacun sa place.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (4 déc., chantier A4, demande de Julien relayée par le coordinateur) Paramètres → « Mon adresse VRM » en UN écran : l'adresse,
  // « Copier », « Faire l'essai », l'état (« Reçu », « En attente », « Pas reçu : quoi faire ») ; pas prête ⇒ LA chose qui manque.
  { id: 'adresse-vrm-un-ecran', date: '2026-12-04', titre: 'Mon adresse VRM, en un écran', phrase: 'Copier, faire l’essai, et voir si c’est reçu.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (4 déc., chantier A4 audit-site-4) Robot « chaque bouton » sur Menu, Paramètres et leurs pages : le scanner refermé sans
  // rien trouver ramène à l'écran d'où il a été ouvert (il laissait sur Ventes) — banc scanner-retour ; Menu → « Langue » : un
  // retour ramène au Menu (il en fallait trois) — banc reglages-lien-retour ; « Marquer mes photos » répond au 1er toucher.
  { id: 'audit-site-4', date: '2026-12-04', titre: 'Menu et Paramètres : chaque bouton revu', phrase: 'Scanner, Langue, « Marquer mes photos » : le bon geste, du premier coup.', tab: 'menu', pour: 'tous', mode: 'tous' },
  // (4 déc., ext. 5.539) Republier sur Leboncoin depuis le panneau (copie gardée avant la suppression, même N°, sans booster) ;
  // « Supprimer de Vestiaire » d'un toucher, appris de SA suppression à la main (éteint tant que pas appris).
  { id: 'repub-lbc-suppr-vc', date: '2026-12-04', titre: 'Republier sur Leboncoin, supprimer sur Vestiaire', phrase: 'Même N°, copie gardée avant ; Vestiaire apprend de ton geste.', tab: 'leboncoin', pour: 'tous', mode: 'tous' },
  // (4 déc. soir, A2) Achats : les achats Leboncoin, eBay et Vestiaire dans la même grille ; feuille des codes au gris.
  { id: 'achats-tous-sites', date: '2026-12-04', titre: 'Achats de tous tes sites, une seule grille', phrase: 'Leboncoin, eBay, Vestiaire avec Vinted ; codes de retrait au gris.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., audit-site-3) Argent → Factures → Nouvelle facture : le N° accepte « B125 », « 12,50 » ne devient plus 1 250 €, la date du
  // jour est pré-remplie (banc facture-numero).
  { id: 'facture-numero', date: '2026-12-04', titre: 'Nouvelle facture : N°, prix, date justes', phrase: 'N° à lettres, prix avec virgule, date du jour remplie.', tab: 'argent', pour: 'pro', mode: 'tous' },
  // (4 déc., audit-site-3) Julien : « Prix accepté · Paiement pas encore confirmé » sur une vente livrée. L'en-tête d'une
  // conversation dit l'état le plus frais de la VENTE (src/suiviMessagerieVinted.js ; banc messages-etat-frais).
  { id: 'messages-etat-frais', date: '2026-12-04', titre: 'Messages : l’état de la vente à jour', phrase: 'Plus de « prix accepté » sur une paire déjà livrée.', phraseArt: 'Plus de « prix accepté » sur un article déjà livré.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (4 déc., audit-site-3) Argent → Déclarer, « Clôturer l'année » : « Impôt sur le revenu » et « Seuils et DAC7 » ne menaient
  // nulle part hors micro-entreprise ; la carte visée n'est plus cachée sous la barre (banc cloture-portes).
  { id: 'cloture-portes', date: '2026-12-04', titre: 'Clôturer l’année : chaque « Voir » répond', phrase: 'Impôt et seuils mènent à la bonne carte.', tab: 'argent_declarer', pour: 'pro', mode: 'tous' },
  // (4 déc., lot audit-site-3) Julien : « J'avais demandé d'arrêter les pop-up de merde comme ça. » La feuille « Depuis ta
  // dernière visite » ne s'ouvre plus seule ; aucune feuille ne s'ouvre à l'arrivée sur un écran (banc sans-feuille-seule).
  { id: 'sans-feuille-seule', date: '2026-12-04', titre: 'Plus aucune fenêtre qui s’ouvre seule', phrase: 'Les nouveautés restent à leur place, dans chaque écran.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (4 déc., lot sortis-remettre, docs/passation/2026-12-04-sortis-remettre.md) « Sortis car partis » dans toutes les vues.
  { id: 'sortis-remettre', date: '2026-12-04', titre: 'Stock : sortis car partis, partout', phrase: 'Remettre en case, jamais un article vendu.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., lot stock-simple, docs/passation/2026-12-04-stock-simple.md) le Stock tout personnalisable et accompagné.
  { id: 'stock-simple', date: '2026-12-04', titre: 'Stock : pièces, portants, tout réglable', phrase: 'Plusieurs articles par case, vendues à sortir, aide pas à pas.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., lot vendue-jamais-a-ranger) Julien : « ne me propose plus comme articles à ranger des articles que j'ai vendus ».
  { id: 'vendue-jamais-a-ranger', date: '2026-12-04', titre: 'Plus de vendues à ranger', phrase: 'Une paire vendue n’est plus proposée à ranger.', phraseArt: 'Un article vendu n’est plus proposé à ranger.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., lot audit-vitesse, docs/passation/2026-12-04-audit-vitesse.md) moins de lectures en double à chaque ouverture
  // (relais du téléphone, compteurs du parcours, lectures « neuves » simultanées) et −10 Ko au démarrage.
  { id: 'audit-vitesse', date: '2026-12-04', titre: 'Ouverture un peu plus légère', phrase: 'Moins de lectures en double, démarrage allégé.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (4 déc., F3 bordereau-ebay, ext. 5.538) Le bordereau eBay DÉJÀ PAYÉ par l'acheteur, récupéré par l'extension sur SON toucher
  // (« Récupérer le bordereau »), part avec les bordereaux Vinted. VRM n'en achète jamais (§2.8).
  { id: 'bordereau-ebay-extension', date: '2026-12-04', titre: 'Bordereau eBay récupéré sans ouvrir eBay', phrase: 'Il s’imprime avec tes bordereaux Vinted, déjà payé par l’acheteur.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (4 déc., lot parite-extension, ext. 5.537) docs/passation/2026-12-04-parite-extension.md : la veille « ordinateur allumé »
  // relit aussi Leboncoin et Vestiaire ; note de l'acheteur Leboncoin lue comme sur Vinted.
  { id: 'parite-extension', date: '2026-12-04', titre: 'Leboncoin et Vestiaire veillés aussi', phrase: 'Ordinateur allumé : leurs nouveaux messages arrivent en notification.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (4 déc., lot correctifs-gardes-ext, ext. 5.536) docs/passation/2026-12-04-gardes-ext-5529.md : une offre n'est plus acceptée
  // sur une paire vendue ailleurs (Leboncoin, Agent VRM) ; le prix mini Vestiaire tient ; un geste pas parti rend sa place.
  { id: 'gardes-ext-5529', date: '2026-12-04', titre: 'Offres : jamais une paire vendue deux fois', titreArt: 'Offres : jamais un article vendu deux fois', phrase: 'Vendue ailleurs : l’offre attend ton choix. Extension 5.536.', tab: 'trancher', pour: 'tous', mode: 'tous' },
  // (4 déc. soir, lot disposition) src/natif/premium-ecrans.css + finitions.css (couche vrm-net) : le gris d'Aujourd'hui sur tous les
  // écrans (plus de noir pur), Messages en deux cartes nettes, tableau des ventes réaligné. Banc une-famille-fond, style-pistes.
  // (4 déc. nuit) Un écran ouvert par une notification ou un lien est retenu sur l'appareil : recharger y revient (banc rechargement-identique).
  { id: 'recharger-meme-ecran', date: '2026-12-04', titre: 'Recharger garde l’écran ouvert', phrase: 'Même ouvert depuis une notification.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'gris-partout-disposition', date: '2026-12-04', titre: 'Le même gris partout, Messages plus lisible', phrase: 'Conversations bien séparées, ventes datées « 29 nov. », menu entier.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (4 déc., audit-site-2) Achats en photos : le mois, les pastilles, les colis à retirer et leurs codes en haut.
  { id: 'achats-vitrine', date: '2026-12-04', titre: 'Achats en photos, codes de retrait en haut', phrase: 'Le mois, les colis à retirer, puis tes paires en grille.', titreArt: 'Achats en photos, codes de retrait en haut', phraseArt: 'Le mois, les colis à retirer, puis tes articles en grille.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc., chantier suivi-mr-acheteur) Mondial Relay se lit avec le code postal de l'ACHETEUR (e-mail de vente, sinon facture) :
  // les ventes parties ne restent plus « à imprimer » (api/_lib/depart-colis.js ; audit audit-mr-cp-acheteur).
  { id: 'mr-cp-acheteur', date: '2026-12-04', titre: 'Colis Mondial Relay suivis sans Vinted', phrase: 'Une vente partie ne reste plus à imprimer.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (4 déc., audit-site-2) Studio photo, fiche d'un article, outils d'Achats : leurs textes étaient restés en français en dur.
  // (4 déc. nuit) E-mails : une enquête (« Partagez votre expérience… »), une réponse au support, un bug signalé ne sont plus un colis (audit-email-hors-colis).
  { id: 'email-hors-colis', date: '2026-12-04', titre: 'Les enquêtes ne sont plus des colis', phrase: 'Plus de faux « à retirer » venus d’un e-mail d’avis.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (4 déc. soir) Achats : « à retirer » en rangées longues (une ligne par colis, code, QR, Retiré) ; plus aucun noir, gris foncé partout.
  { id: 'retraits-rangees-longues', date: '2026-12-04', titre: 'À retirer : une ligne par colis', phrase: 'Code, QR et « Retiré » sur la même ligne.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'gris-fonce-partout', date: '2026-12-04', titre: 'Plus de noir : gris foncé partout', phrase: 'Fiches, île et écrans passent au gris foncé.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'studio-traduit', date: '2026-12-04', titre: 'Studio, fiche et outils d’Achats traduits', phrase: 'Leurs boutons et messages existent maintenant en cinq langues.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'popups-ile-gestes', date: '2026-12-04', titre: 'Gestes et nouveautés dans l’île noire', phrase: 'En cours, fait ou raté : Réessayer, sans fenêtre à part.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (4 déc., lot correctifs-favoris, ext. 5.534) le message envoyé depuis VRM est TAPÉ (l'éditeur de Vinted ne gardait rien) ;
  // rien vu partir ⇒ « pas parti » avec le geste (audit-message-page).
  { id: 'message-vraiment-envoye', date: '2026-12-04', titre: 'Messages depuis VRM : vraiment envoyés', phrase: '« Envoyé » vu dans le fil, sinon « pas parti » et quoi faire.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (4 déc., lot correctifs-favoris, ext. 5.534) la conversation montrée par la page n'est plus « Page Vinted pas reconnue »
  // (garde perdue en 5.501) ; {prix_offre} et {remise} remplis ; une offre qui ne suit pas le message est dite ; « à vérifier » relu.
  { id: 'favoris-demande-correctifs', date: '2026-12-04', titre: 'Favoris : l’offre et le message partent', phrase: 'Extension 5.534.0 : la conversation ouverte ne bloque plus l’envoi.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (4 déc., chasse chiffres R2) docs/lancement/bugs-chiffres.md : URSSAF « au moins » si un site n'est pas lu, « Finalisé » au
  // jour de la vente, couverture du bénéfice par site, « vendu ailleurs » jamais compté deux fois. Rien d'autre ne change.
  { id: 'chiffres-justes-r2', date: '2026-12-04', titre: 'Chiffres d’argent encore plus justes', phrase: 'URSSAF, bénéfice et ventes ailleurs : jamais comptés deux fois.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (4 déc., lot parite-app) « Tout sur le N° » (la loupe) montre aussi les ventes Vestiaire et les annonces Leboncoin et
  // Vestiaire de CE N°, par identité (src/rechercheNumero.js) ; « pas lu » dit, jamais « jamais servi ».
  { id: 'loupe-tous-sites', date: '2026-12-04', titre: 'La loupe montre aussi Leboncoin et Vestiaire', phrase: 'Ventes Vestiaire et annonces des deux sites, par leur N°.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (4 déc., lot parite-app) Leboncoin et Vestiaire comme Vinted : temps pour vendre, taux, « ce qui part vite » dans
  // Stats ; réponses rapides et « Traduire » dans leurs messages ; douchette Vestiaire par identité ; vues de la fiche dites.
  { id: 'parite-leboncoin-vestiaire', date: '2026-12-04', titre: 'Leboncoin et Vestiaire comme Vinted', phrase: 'Temps pour vendre, réponses rapides, douchette et vues sur ces sites.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  // (4 déc., chantier audit-site-1) Aujourd'hui : les choix « 7 j / 30 j » à 44 px au doigt ; le petit titre de la barre ne passe
  // plus sous le scanner (src/natif/graphe.css, src/natif/natif.css ; banc scripts/bancs/aujourdhui-cibles-barre.cjs).
  // (4 déc., chantier audit-site-1) Échap ne ferme plus que la feuille du dessus : la vente ouverte et l'atelier « Relier » restent
  // (src/natif/ecrans/Ventes.jsx, src/RelierGlisser.jsx ; banc scripts/bancs/ventes-echap-couches.cjs).
  { id: 'ventes-echap-couches', date: '2026-12-04', titre: 'Échap ne referme que la feuille ouverte', phrase: 'La vente et l’atelier « Relier » restent ouverts derrière.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'aujourdhui-cibles-barre', date: '2026-12-04', titre: 'Aujourd’hui : boutons plus faciles à toucher', phrase: 'Choix de période plus larges, titre du haut toujours lisible.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (4 déc., R7 correctifs-ebay-abo) Remise en vente automatique eBay : jamais une annonce déjà en ligne (tous comptes, toutes
  // pages, programmées), jamais après une vente apprise depuis, jamais une référence d'avant la remise à zéro des N°.
  { id: 'ebay-relance-sure', date: '2026-12-04', titre: 'eBay : remise en vente auto plus sûre', phrase: 'Jamais en double, jamais après une vente arrivée depuis.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (4 déc., lot ebay-temps-reel) Réglages → eBay → « eBay en direct » : eBay prévient VRM lui-même (notifications signées) ;
  // éteint ou pas prêt : relu toutes les 15 min (au lieu de chaque heure).
  { id: 'ebay-en-direct', date: '2026-12-04', titre: 'eBay en direct', phrase: 'Ventes, offres, questions eBay : prévenu tout de suite.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (4 déc., lot ebay-complet F2) src/ebay/PhotosAnnonce.jsx : les photos d'une annonce eBay en ligne, changées depuis sa fiche.
  // (4 déc., F2) src/natif/ecrans/Annonces.jsx `ecransMenu` : l'écran eBay d'un compte relié, même sans annonce eBay lue.
  { id: 'ebay-ecran-toujours', date: '2026-12-04', titre: 'eBay relié : son écran toujours joignable', phrase: 'Annonces › ⋯ › Avancé › Tout l’écran eBay, même sans annonce.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'ebay-photos-annonce', date: '2026-12-04', titre: 'eBay : changer les photos d’une annonce', phrase: 'Retirer, mettre en premier, ajouter — relu chez eBay.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (4 déc., R6 correctifs-emails) docs/passation/2026-12-04-correctifs-emails.md : boîte collective authentifiée, bordereau
  // illisible gardé entier « à vérifier », un message n'est plus pris pour une vente, compte Vinted par adresse entière.
  { id: 'emails-surs', date: '2026-12-04', titre: 'E-mails : les faux expéditeurs mis de côté', phrase: 'Un bordereau illisible est gardé entier, à vérifier.', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (4 déc., C1 capture-fiable, ext. 5.533) l'extension rejoue la requête EXACTE de sa page « Mes commandes » (jamais
  // devinée) : ventes et achats relus de nouveau ; sans elle, la ligne dit d'ouvrir « Mes commandes » sur Vinted.
  { id: 'commandes-relues', date: '2026-12-04', titre: 'Ventes et achats relus de nouveau', phrase: 'Ouvre « Mes commandes » sur Vinted une fois : VRM reprend seul.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (4 déc., lot correctifs-registres-ext, ext. 5.530) docs/passation/2026-12-04-registres-ext.md : réactivation Leboncoin ratée
  // gardée et réessayée, baisse par règle jamais avant son délai ni règle éteinte, 50 republications par jour (pas 25).
  { id: 'registres-ext-5530', date: '2026-12-04', titre: 'Baisses et retraits automatiques plus sûrs', phrase: 'Jamais avant ton délai ; règle éteinte, rien ne part.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (4 déc., F9 argent-visuel) Argent : un onglet = une question (vendu, gagné, à déclarer, à venir), un grand chiffre, un graphique.
  { id: 'argent-questions', date: '2026-12-04', titre: 'Argent : une question par onglet', phrase: 'Vendu, gagné, à déclarer, à venir : un chiffre, un graphique.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (4 déc., lot audit-premium v2) src/natif/premium-ecrans.css : Ventes, Achats, Argent, Messages et la fiche N° dans le style
  // approuvé pour Aujourd'hui — page noire la nuit, grandes cartes cerclées, rangées en pilules, gros chiffres. Rien d'autre ne change.
  { id: 'offres-acceptees-seules', date: '2026-12-04', titre: 'Offres acceptées seules, site par site', phrase: 'Au-dessus de ton prix mini : Vinted, Leboncoin, Vestiaire, eBay.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'premium-ecrans', date: '2026-12-04', titre: 'Ventes, Achats, Argent : plus soignés', phrase: 'Grandes cartes, rangées en pilules, chiffres plus lisibles.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (4 déc., lot bouton-plus) Julien choisit « A · Île du milieu » : le « + » du téléphone ouvre une île au-dessus de la barre
  // (Photos, Mes photos, Publier, Scanner, Relier, En attente) ; il devient « × ». À l'ordinateur, la feuille reste.
  { id: 'bouton-plus-ile', date: '2026-12-04', titre: 'Le « + » ouvre une île', phrase: 'Six gestes au-dessus de la barre ; « × » referme.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (3 déc., lot gestes-partout) docs/passation/2026-12-03-gestes-partout.md : un geste sur la fiche, chaque site le fait à sa façon.
  { id: 'gestes-partout', date: '2026-12-03', titre: 'Un geste, chaque site à sa façon', phrase: 'Sur la fiche : prix, écrire, retirer, republier, site par site.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (3 déc., lot animations-voyage) docs/passation/2026-12-03-animations-voyage.md : l'île dit « en ligne sur … » (prouvé
  // seulement) ; deux articles reliés : « Reliés · N° » après l'écriture.
  { id: 'animations-voyage', date: '2026-12-03', titre: 'La mise en ligne dans l’île', phrase: '« En ligne sur Leboncoin » : seulement si c’est vrai.', titreArt: 'La mise en ligne dans l’île', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (3 déc., lot favoris-marche, ext. 5.520) docs/passation/2026-12-03-favoris-marche.md : aucun bouton « Reprendre » ;
  // « Envoyer » lève « Tout arrêter », les attentes et la vérification de Vinted repartent seules (Vinted, Vestiaire, Leboncoin).
  { id: 'favoris-marche', date: '2026-12-03', titre: 'Favoris : « Envoyer » part, toujours', phrase: 'Plus de « Reprendre » : les pauses repartent seules.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (3 déc., lot popups-beaux) docs/passation/2026-12-03-popups-beaux.md : chaque pop-up de l'app et de l'extension devient l'île
  // dynamique choisie par Julien (style 2 de la galerie) — une pilule noire en haut, une à la fois.
  { id: 'popups-ile', date: '2026-12-03', titre: 'Les pop-up en île dynamique', phrase: 'Une pilule noire en haut : photo, « Vendu », 80 €.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (3 déc., lot messages-beaux) docs/passation/2026-12-03-messages-beaux.md : chaque envoi et chaque geste d'offre dit son état.
  { id: 'messages-etat-envoi', date: '2026-12-03', titre: 'Messages : envoyé ou pas, ça se voit', phrase: 'Sous ta bulle : en file, envoyé ✓, ou échec et Réessayer.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (3 déc., lot capte-en-direct) docs/passation/2026-12-03-capte-en-direct.md : ce que l'extension capte arrive et se dit en direct.
  { id: 'capte-en-direct', date: '2026-12-03', titre: 'Ce que l’extension capte, en direct', phrase: 'VRM ouvert : la nouveauté s’affiche, sans recharger.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (2 déc., lot attente-photos) docs/passation/2026-12-02-attente-photos.md : les photos d'un article en attente, modifiables dans sa fiche.
  { id: 'attente-photos', date: '2026-12-03', titre: 'Ajoute et range les photos en attente', phrase: 'Jusqu’à 20 ; VRM les prépare sous tes yeux, l’original reste.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (2 déc., lot relier-attente) docs/passation/2026-12-02-relier-attente.md : « Relier à un achat » d'un article en attente ouvre Relier, filtré ; côte à côte au téléphone ; Grille · Liste.
  { id: 'relier-attente', date: '2026-12-02', titre: 'Relier : tout côte à côte, filtré', phrase: 'Un article en attente ouvre Relier sur lui ; liste ou grille.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (2 déc., lot frise-transporteur) docs/passation/2026-12-02-frise-transporteur.md : le même moment dit par Vinted et le transporteur une fois.
  { id: 'frise-deux-temoins', date: '2026-12-02', titre: 'Suivi du colis : chaque étape une fois', phrase: 'Vinted et le transporteur réunis ; « Pourquoi ? » dit la source.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (2 déc., lot achats-kops) docs/passation/2026-12-02-achats-kops.md : onglets de statut, code de retrait, frise du colis.
  { id: 'achats-onglets-suivi', date: '2026-12-02', titre: 'Achats par statut, suivi en frise', phrase: 'Onglets à compteurs, code près de la date, étapes du colis.', titreArt: 'Achats par statut, suivi en frise', phraseArt: 'Onglets à compteurs, code près de la date, étapes du colis.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (2 déc., lot bordereau-format) docs/passation/2026-12-02-bordereau-format.md : en imprimante classique, l'étiquette 10×15 sur une A4, le N° en grand.
  { id: 'bordereau-a4', date: '2026-12-02', titre: 'Bordereaux : la vraie feuille A4', phrase: 'L’aperçu montre la page imprimée, N° en grand.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (2 déc., lot argent-v2) docs/passation/2026-12-02-argent-visuel.md : Factures et Prix qui marche en images (anneaux, graphique, top 3).
  { id: 'argent-visuel', date: '2026-12-02', titre: 'Factures et prix en images', phrase: 'Anneaux, graphique et top 3 : moins de texte.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (2 déc., lot ventes-relier-achat) docs/passation/2026-12-02-ventes-relier-achat.md : « Relier un achat » sur chaque vente ; l'annonce se relie seule.
  { id: 'ventes-relier-achat', date: '2026-12-02', titre: 'Ventes : relier un achat', phrase: 'L’annonce se relie seule ; « Attente Vinted » sinon.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., Julien : « Vestiaire parfait, nickel ») docs/passation/historique-vestiaire.md (« Vestiaire nickel ») : le tout des ventes Vestiaire en tête de la carte.
  { id: 'vestiaire-ventes-tout', date: '2026-12-01', titre: 'Ventes Vestiaire : en cours, finalisées, annulées', phrase: 'Filtre Vestiaire : vendu, bénéfice, à venir en tête.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., lot parrainage-visible) docs/passation/2026-12-01-parrainage-visible.md : la carte « Invite un vendeur ».
  { id: 'parrainage-carte', date: '2026-12-01', titre: 'Invite un vendeur en un toucher', phrase: 'Ton lien, tes invités, tes payants et tes gains, sur Aujourd’hui.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot aide-question) docs/passation/2026-12-01-aide-question.md : « Une question ? », la réponse en un toucher.
  { id: 'une-question', date: '2026-12-01', titre: 'Une question ? La réponse en un toucher', phrase: 'Menu → Une question ? ; sinon « Écrire à VRM ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot avis-clients) docs/passation/2026-12-01-avis-clients.md : la question 0–10 après 30 jours, l'écran du propriétaire.
  { id: 'avis-clients', date: '2026-12-01', titre: 'Ton avis compte : une question, une fois', phrase: 'Après un mois : une note, un mot, ton prénom si tu veux.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot formule-annuelle) docs/passation/2026-12-01-formule-annuelle.md — `proprietaire` tant que les deux prix Stripe
  //   annuels n'existent pas (l'option reste cachée aux vendeurs) : ajouter une ligne 'tous' le jour où ils sont créés.
  { id: 'formule-annuelle-prete', date: '2026-12-01', titre: 'Formule annuelle prête : 2 mois offerts', phrase: 'Crée les prix Stripe vrm_solo_annuel et vrm_pro_annuel pour l’ouvrir.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (1er déc., lot ou-est-la-paire) docs/passation/2026-12-01-ou-est-la-paire.md : le N° et sa place en très grand, d'un toucher.
  { id: 'ou-est-la-paire', date: '2026-12-01', titre: 'Où est l’article ? En très grand', phrase: 'Une vente : un toucher montre le N°, le meuble, la case.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., lot retraits-hors-ligne) docs/passation/2026-12-01-retraits-hors-ligne.md : codes et QR hors ligne, chiffrés par compte.
  { id: 'retraits-hors-ligne', date: '2026-12-01', titre: 'Codes de retrait sans réseau, chiffrés', phrase: 'Au relais en mode avion : codes, QR, « vus à hh:mm ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., recherche vocale parfaite) docs/passation/2026-12-01-recherche-vocale.md : 5 langues, onde, arrêt au silence.
  { id: 'recherche-vocale-parfaite', date: '2026-12-01', titre: 'Chercher à la voix, sans friction', phrase: 'Dis « numéro 124 » ou « vente Nike d’hier » : c’est trouvé.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot sonde-captures) docs/passation/2026-12-01-sonde-captures.md : une lecture pas encore faite ou en panne se dit.
  { id: 'sonde-captures', date: '2026-12-01', titre: 'Une lecture en attente se dit', phrase: 'Ventes et achats : en cours de lecture ou en panne, c’est écrit.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., lot apercu-bordereaux) docs/passation/2026-12-01-apercu-bordereaux.md : l'attente suit chaque PDF, l'étiquette en grand.
  { id: 'apercu-bordereaux-etiquette', date: '2026-12-01', titre: 'Aperçu des bordereaux : l’étiquette en grand', phrase: 'La préparation se voit bordereau par bordereau ; le N° évite le texte.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  // (1er déc., lot achats-colis) Achats : le point exact, le transporteur, par point ; filtres ; actions de la sélection.
  { id: 'achats-colis-points', date: '2026-12-01', titre: 'Achats rangés par point relais exact', phrase: 'Adresse, transporteur et date limite ; filtres ; « Relier » sur la sélection.', titreArt: 'Achats rangés par point relais exact', phraseArt: 'Adresse, transporteur et date limite ; filtres ; « Relier » sur la sélection.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., lot debutant-5) docs/passation/2026-12-01-debutant-5.md : un dessin, deux choix, le reste replié.
  { id: 'numeros-debutant', date: '2026-12-01', titre: 'Les numéros de rangement en un dessin', phrase: 'Carton, annonce, bordereau : le même N°. Puis deux choix clairs.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (1er déc., lot brancher-vrm) docs/passation/2026-12-01-brancher-vrm.md : un parcours, un état juste, « Mes comptes » réunis.
  { id: 'brancher-vrm', date: '2026-12-01', titre: 'Brancher VRM : un état, quatre étapes', phrase: 'Prêt ou à faire d’un coup d’œil, tes comptes réunis.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (1er déc., lot debutant-1) docs/passation/2026-12-01-debutant-1.md : Aujourd'hui commence par le geste du jour ; Annonces → Actions rangé.
  { id: 'debutant-aujourdhui', date: '2026-12-01', titre: 'Aujourd’hui : le geste du jour d’abord', phrase: 'Un seul bouton en tête, des alertes qui disent quoi faire.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'debutant-actions', date: '2026-12-01', titre: 'Annonces : un menu Actions plus simple', phrase: 'Publier, prix, republier ; le reste sous « Avancé ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (1er déc., lot argent-simple) docs/passation/2026-12-01-argent-simple.md : Argent plus simple (chiffre du mois d'abord, un seul choix, prix habituel).
  { id: 'argent-simple', date: '2026-12-01', titre: 'Argent plus simple à lire', phrase: 'Le chiffre du mois d’abord, un seul choix, le détail sous « Pourquoi ? ».', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (1er déc., lot cloture-simple) docs/passation/2026-12-01-cloture-simple.md : « Clôturer l'année » en étapes claires.
  { id: 'cloture-simple', date: '2026-12-01', titre: 'Clôturer l’année, étape par étape', phrase: 'Un anneau, une étiquette par étape et le détail sous « Pourquoi ? ».', tab: 'argent_declarer', pour: 'pro', mode: 'tous' },
  // (1er déc., lien-aide) la page de l'aide guidée et le réglage propre (docs/passation/2026-12-01-lien-aide.md)
  { id: 'lien-aide-guide', date: '2026-12-01', titre: 'Le lien de ton aide, en clair', phrase: 'Photo, N°, bordereau, code au relais : ton aide sait quoi faire.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (1er déc., lot relier-filtres) docs/passation/2026-12-01-relier-filtres.md : Compte, Statut, Afficher, Filtres ; « Relié » en vert.
  { id: 'relier-filtres', date: '2026-12-01', titre: 'Relier : filtre par compte et statut', phrase: 'Annonces, ventes ou en attente ; « Relié » s’affiche en vert.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., lot icônes) docs/passation/2026-12-01-icones.md : un seul style d'icône, une tuile neutre partout.
  { id: 'icones-neutres', date: '2026-12-01', titre: 'Des icônes nettes, d’un seul style', phrase: 'Une tuile grise pour chacune ; plus de couleurs dépareillées.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (1er déc., lot typo-15) docs/passation/2026-12-01-typo-15.md : l'échelle typographique, corps 15.
  { id: 'typo-15', date: '2026-12-01', titre: 'Un texte plus grand, plus net', phrase: 'Corps 15, titres et chiffres sur une échelle régulière.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., republier-main, ext. 5.483.0 `repubmain`) docs/passation/2026-12-01-republier-main.md : sans extension, d'un compte à l'autre, marque vérifiée.
  { id: 'republier-main-sans-extension', date: '2026-12-01', titre: 'Republier à la main, même sans extension', phrase: 'Photos réglées et marquées, puis suppression sur ton toucher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.478.0 `versementspage`) docs/passation/2026-12-01-versements-rattrapage.md : les dates de versement rattrapées par la page, les détails périmés relus d'abord.
  { id: 'versements-rattrapage', date: '2026-12-01', titre: 'Dates de versement : la progression', phrase: 'Extension 5.487.0 : « 400 / 1 825 » et le temps restant.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.478.0) docs/passation/2026-12-01-panneau-refait.md : le panneau refait (gris de l'app, boutons nets, Paramètres sans texte inutile, offre comme Vinted, tous les comptes).
  { id: 'panneau-refait', date: '2026-12-01', titre: 'Le panneau de l’extension, refait', phrase: 'Extension 5.487.0 : plus simple, tous tes comptes, offre comme Vinted.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (1er déc., coque-logo-nom) docs/passation/2026-12-01-coque-logo-nom.md : la marque dessinée (plus de carré), le centre de notifications en panneau à droite, les e-mails triés par nature.
  { id: 'coque-logo-nom', date: '2026-12-01', titre: 'E-mails triés par nature, notifications à droite', phrase: 'Ventes, colis, retraits, offres : un toucher filtre.', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (1er déc., nav-favoris) Julien : « enlève les notifications, ça sert à rien, ça doit être favoris ». L'entrée « Notifications » du menu
  // et de la barre latérale est remplacée par « Favoris » (le panneau de l'extension) ; les réglages restent dans Paramètres → Notifications.
  // (1er déc., lot etagere-plusieurs) docs/passation/2026-12-01-etagere-plusieurs.md : plusieurs articles côte à côte dans une case, chacun SON N°.
  { id: 'etagere-plusieurs', date: '2026-12-01', titre: 'Plusieurs articles dans une même case', phrase: 'Trois pulls et une paire côte à côte, chacun son numéro.', tab: 'garage', pour: 'tous', mode: 'tous', titreArt: 'Plusieurs articles dans une même case', phraseArt: 'Trois pulls et un autre article côte à côte, chacun son numéro.' },
  // (1er déc., lot etagere-a-poster) docs/passation/2026-12-01-etagere-a-poster.md : l'étagère en photos, « À poster » rangé avant publication.
  { id: 'etagere-a-poster', date: '2026-12-01', titre: 'L’étagère en photos, avec « À poster »', phrase: 'Range tes dossiers avant de les publier : ils passent en ligne seuls.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., tout-compter-2) docs/passation/2026-12-01-tout-compter-2.md : achats eBay rangés, halo « vendue » sur chaque site.
  { id: 'tout-compter-2', date: '2026-12-01', titre: 'Achats eBay comptés, ventes partout au Stock', phrase: 'Tes achats eBay entrent aux registres ; une vente prouvée s’allume au Stock.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (1er déc., tout-compter) docs/passation/2026-12-01-tout-compter.md : Leboncoin, eBay, Vestiaire comptés partout.
  { id: 'tout-compter', date: '2026-12-01', titre: 'Toutes tes ventes et achats comptés', phrase: 'Leboncoin, eBay, Vestiaire et hors plateforme entrent aux registres.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (1er déc., achetes-pas-en-ligne) docs/passation/2026-12-01-achetes-pas-en-ligne.md : un nombre vrai, un manque en une ligne.
  { id: 'achetes-pas-en-ligne-vrai', date: '2026-12-01', titre: 'Achetés, pas en ligne : un nombre vrai', phrase: 'Les achats déjà vendus ne comptent plus ; un manque, une ligne.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (1er déc., lot factures-belles) docs/passation/2026-12-01-factures-belles.md : langue par la destination, facture plus belle.
  { id: 'factures-belles', date: '2026-12-01', titre: 'Factures traduites selon l’acheteur', phrase: 'Langue choisie par la destination, facture plus belle.', tab: 'compta', pour: 'pro', mode: 'tous' },
  // (1er déc., lot baisse-notif) docs/passation/2026-12-01-baisse-notif.md : « Personne n'a vu cette annonce depuis N jours → baisser à X € ? ».
  { id: 'baisse-proposee', date: '2026-12-01', titre: 'Baisse proposée aux annonces jamais vues', phrase: 'Jamais sous ton plancher ; Baisser ou Ne plus proposer.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (1er déc., lot avis-recus) docs/passation/2026-12-01-avis-recus.md : une notification à chaque avis reçu sur Vinted (Paramètres → Notifications).
  // (1er déc., ext. 5.486.0 `lirecloche`) docs/passation/2026-12-01-client-complet.md : la liste des favoris lue par la page ; Argent sans ventes lues.
  { id: 'lire-tous-favoris', date: '2026-12-01', titre: 'Tous tes favoris, lus par l’extension', phrase: 'Extension 5.490.0 : « Lire tous mes favoris ».', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'argent-attente-vinted', date: '2026-12-01', titre: 'Argent : l’attente lue chez Vinted', phrase: 'Même sans ventes lues, ton porte-monnaie s’affiche.', tab: 'argent', pour: 'tous', mode: 'tous' },
  { id: 'avis-recus', date: '2026-12-01', titre: 'Prévenu à chaque avis reçu', phrase: 'Note, date et la vente si Vinted la dit.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (1er déc., lot nouveautes-publique) docs/passation/2026-12-01-nouveautes-publique.md : la page publique, refaite à chaque mise en ligne.
  { id: 'nouveautes-publique', date: '2026-12-01', titre: 'Les nouveautés, aussi sur vrm.center/nouveautes', phrase: 'Semaine par semaine, à montrer à qui hésite encore.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot tableau-entreprise) docs/passation/2026-12-01-tableau-entreprise.md : le tableau du propriétaire complété.
  { id: 'tableau-entreprise', date: '2026-12-01', titre: 'Ton entreprise : passages en payant et départs', phrase: 'Inscrits du jour, conversion des essais, revenu récurrent même sans Stripe.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (1er déc., lot import-autre-outil-2) docs/passation/2026-12-01-import-autre-outil.md : ses annonces d'un autre outil, par identité.
  { id: 'import-autre-outil-2', date: '2026-12-01', titre: 'Importer ses annonces d’un autre outil', phrase: 'Marque, taille, lien : jamais deux fois la même annonce.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (1er déc., lot installer-iphone) docs/passation/2026-12-01-installer-iphone.md : le geste dessiné, puis les notifications en un toucher.
  // (1er déc., lot debutant-2) docs/passation/2026-12-01-debutant-2.md : une ligne d'état, « À faire » replié, trois chiffres.
  { id: 'debutant-messages-stock', date: '2026-12-01', titre: 'Messages et Stock, plus simples', phrase: 'Une ligne d’état discrète ; les N° à écrire rangés dans « À faire ».', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'installer-iphone', date: '2026-12-01', titre: 'VRM sur l’écran d’accueil, puis les notifications', phrase: 'Le geste montré en dessin ; ensuite, un toucher active les notifications.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., lot partenaires-2) docs/passation/2026-12-01-partenaires.md : récompense réglable (vide = fermé), clics suivis.
  { id: 'partenaires-recompense-clics', date: '2026-12-01', titre: 'Partenaires : ta récompense, leurs clics', phrase: 'Pose le montant (vide = fermé) ; chaque lien compte ses clics.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  // (1er déc., lot demarrage-visible) docs/passation/2026-12-01-demarrage-visible.md : trois étapes cochées sur preuve.
  { id: 'demarrage-trois-etapes', date: '2026-12-01', titre: 'Bien démarrer en trois étapes', phrase: 'Extension connectée, compte relié, premiers chiffres : chacune se coche seule.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., chargement sans écran vide) docs/passation/2026-12-01-chargement-sans-vide.md : la forme de l'app au lieu du logo, « Vu à hh:mm ».
  { id: 'chargement-sans-vide', date: '2026-12-01', titre: 'L’app s’ouvre sur sa forme, jamais vide', phrase: 'Squelettes à la place du logo ; la dernière copie dit « Vu à ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (1er déc., bug-litige-email) Un litige ouvert par l'acheteur sonne (api/_lib/litige-email.js).
  { id: 'une-du-jour', date: '2026-12-01', titre: 'Aujourd’hui : un seul grand chiffre en haut', phrase: 'Ce qui presse d’abord, sinon ce que tu as vendu aujourd’hui.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'fiche-frise', date: '2026-12-01', titre: 'La fiche raconte la paire, du plus récent', titreArt: 'La fiche raconte l’article, du plus récent', phrase: 'Achat, mise en ligne, prix, vente, colis, versement : daté et prouvé.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'litige-notifie', date: '2026-12-01', titre: 'Litige ouvert : une notification tout de suite', phrase: 'Vinted suspend la vente : l’échéance et la conversation, au toucher.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.482.0 `marquecle`) docs/passation/2026-12-01-marque-cle-extension.md : l'extension lit la marque À CLÉ des photos d'un dossier.
  { id: 'marque-cle-extension', date: '2026-12-01', titre: 'Dossiers reconnus une fois publiés', phrase: 'Extension 5.489.0 : ta marque invisible relie l’annonce à son dossier.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.476.0 `favorispage`) docs/passation/historique-favoris-messages.md (« Favoris par la page ») : aucune requête directe à Vinted.
  { id: 'favoris-par-page', date: '2026-12-01', titre: 'Favoris envoyés par la page Vinted', phrase: 'Extension 5.476.0 : clics et frappe, aucune requête directe.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.475.0) docs/passation/historique-favoris-messages.md (« 1er déc. ») : la pause des favoris en clair, le panneau aux couleurs de l'app.
  // (1er déc., lot mails-cycle) docs/passation/2026-12-01-mails-cycle.md : « Ta semaine » chaque lundi par e-mail (Réglages → Notifications) ; e-mails d'abonnement sobres, un bouton vers Stripe.
  { id: 'mails-cycle', date: '2026-12-01', titre: '« Ta semaine » par e-mail, le lundi', phrase: 'Ventes, bénéfice et colis ; à couper dans Notifications.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'favoris-pause-claire', date: '2026-12-01', titre: 'La pause des favoris, dite en clair', phrase: 'Extension 5.475.0 : cause, heure de reprise ; panneau aux couleurs de VRM.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.477.0 `ventesdetail`) docs/passation/2026-12-01-ventes-expediees.md : la liste des ventes Vinted répond 404, chaque vente à envoyer est relue une par une.
  { id: 'ventes-expediees', date: '2026-12-01', titre: 'Vente expédiée : Vinted le dit', phrase: 'Extension 5.487.0 : chaque vente à envoyer est relue chez Vinted.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., ext. 5.474.0 `offreacheteur` · `offrespanneau`) docs/passation/historique-favoris-messages.md (« Offres partout ») : « Faire une offre » à l'acheteur (Vinted) dans VRM et le panneau ; offres Vestiaire et contre-offre Leboncoin dans le panneau.
  // (1er déc., rafale-plus) l'appareil de VRM en rafale (15 photos d'affilée, rangées au doigt) ; le « + » réunit tout.
  { id: 'rafale-plus', date: '2026-12-01', titre: 'Photos en rafale, un seul « + »', phrase: 'Plusieurs photos d’affilée, rangées au doigt. Tout dans le « + ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (1er déc., lot fiabilite-julien) docs/passation/2026-12-01-fiabilite-julien.md : litige payé, N° des ventes, compte Vestiaire.
  { id: 'fiabilite-1dec', date: '2026-12-01', titre: 'Plus de litige sur une vente payée', phrase: 'Et chaque vente sans N° le dit.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (1er déc., lot communaute-pro) docs/passation/2026-12-01-communaute-pro.md : migration 051 appliquée.
  { id: 'groupes-pro', date: '2026-12-01', titre: 'Groupes : création pro, podium, marques', phrase: 'Rôles, règles, milliers de membres, courbes et analyses par modèle.', tab: 'communaute', pour: 'tous', mode: 'tous' },
  { id: 'offres-partout', date: '2026-12-01', titre: 'Faire une offre à l’acheteur', phrase: 'Dans VRM et le panneau : l’extension tape ton prix.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (1er déc., Julien : « fais de meilleures stats, plus visuel ») docs/passation/historique-interface-stock.md (« Statistiques plus visuelles »).
  { id: 'stats-visuelles', date: '2026-12-01', titre: 'Statistiques : évolution, écarts et répartition', phrase: 'Vendu, reçu et bénéfice par jour, semaine ou mois.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.471.0 `fichevc` `supprimervinted`) docs/passation/2026-11-29-en-attente.md (PR 5).
  { id: 'panneau-vc-supprimer', date: '2026-11-30', titre: 'Vestiaire depuis En attente, supprimer sur Vinted', phrase: 'Extension 5.471.0 : publier un dossier sur Vestiaire, supprimer une annonce Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (30 nov., lot facture-acheteur-pro-bouton) docs/passation/2026-11-30-facture-acheteur-pro.md : le bouton partout, la preuve par la transaction.
  { id: 'facture-acheteur-pro', date: '2026-11-30', titre: '« Envoyer la facture » sur chaque vente Pro', phrase: 'Aussi dans la fiche de la vente et la conversation.', tab: 'ventes', pour: 'pro', mode: 'tous' },
  // (30 nov., lot ventes-a-imprimer-juste) docs/passation/2026-11-30-ventes-a-imprimer-juste.md : le n° de l'étiquette lu chez le transporteur.
  { id: 'ventes-depot-transporteur', date: '2026-11-30', titre: 'Colis déposé : le transporteur le dit', phrase: 'Un colis vu chez le transporteur quitte « à envoyer », partout.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (30 nov., coque-ordi-boutons) docs/passation/2026-11-30-coque-ordi-boutons.md : la barre latérale de l'ordinateur refaite.
  { id: 'coque-ordi-boutons', date: '2026-11-30', titre: 'Ordinateur : une barre latérale plus nette', phrase: 'Ton nom une fois, outils nommés, tout tient à l’écran.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (30 nov., lot chargements-aujourdhui) docs/passation/2026-11-30-chargements-aujourdhui.md : « Gestes automatiques » en interrupteur, chargements à la forme des écrans.
  { id: 'gestes-auto-interrupteur', date: '2026-11-30', titre: 'Gestes automatiques : un interrupteur clair', phrase: 'Un toucher relance tout ; les chargements ont la forme de l’écran.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (30 nov., lot vestiaire-design) docs/passation/2026-11-30-vestiaire-design.md : les annonces Vestiaire redessinées.
  { id: 'vestiaire-design', date: '2026-11-30', titre: 'Annonces Vestiaire plus belles et lisibles', phrase: 'Photo d’abord, état en étiquette, un seul geste par annonce.', tab: 'plat_vestiaire', pour: 'tous', mode: 'tous' },
  // (30 nov., lot ebay-publication-complete) docs/passation/2026-11-30-ebay-publication-complete.md : caractéristiques de toute
  // catégorie vérifiées avant l'envoi, livraison dite (l'acheteur paie), « Bordereau eBay », vendue ailleurs ⇒ retirée d'eBay app fermée.
  { id: 'ebay-publication-complete', date: '2026-11-30', titre: 'eBay : toute catégorie, vérifiée avant l’envoi', phrase: 'Vendue sur Vinted : retirée d’eBay même VRM fermé.', titreArt: 'eBay : toute catégorie, vérifiée avant l’envoi', phraseArt: 'Vendu sur Vinted : retiré d’eBay même VRM fermé.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  // (30 nov., lot ebay-complet-lecture) docs/passation/2026-11-30-ebay-complet-lecture.md : toutes les commandes eBay lues, la connexion dite, messages / offres / retours notifiés.
  { id: 'ebay-complet-lecture', date: '2026-11-30', titre: 'eBay : toutes tes ventes, sans aller sur eBay', phrase: 'Messages, offres et retours eBay sonnent sur ton téléphone.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (30 nov., lot colis-non-retire) docs/passation/2026-11-30-colis-non-retire.md : un colis pas retiré n'est plus « disponible ».
  { id: 'colis-non-retire', date: '2026-11-30', titre: 'Colis pas retiré : retourné, puis remboursé', phrase: 'Plus jamais « à retirer » quand le colis est reparti.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (30 nov., copie fraîche — décision de Julien « ok fais tout ») docs/passation/2026-11-30-copie-fraiche.md : à l'ouverture, l'écran de la dernière fois tout de suite, daté, puis relu en place.
  { id: 'copie-fraiche', date: '2026-11-30', titre: 'Ouverture : ton écran tout de suite', phrase: 'Les valeurs de la dernière fois, datées, puis relues en place.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.472.0 `aussifile`) docs/passation/2026-11-30-publier-achat-prixmini.md : avant de publier (achat, prix mini), « Autres sites » en file.
  { id: 'avant-publier-achat-mini', date: '2026-11-30', titre: 'Avant de publier : achat et prix mini', phrase: 'Relie l’achat, dis le prix le plus bas accepté.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'publier-aussi-file', date: '2026-11-30', titre: 'Leboncoin et Vestiaire, mis en file', phrase: 'L’extension publie dès que tu ouvres le site.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (28-30 nov., ext. 5.470.0 `serveur`, « Mode ordinateur allumé ») docs/passation/2026-11-28-ordinateur-serveur.md
  { id: 'ordinateur-serveur', date: '2026-11-30', titre: 'Ordinateur allumé : chaque message, tout de suite', phrase: 'Sa vraie question et le compte, en quelques minutes.', tab: 'serveur', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.469.0 `marquelue`) docs/passation/2026-11-29-en-attente.md (PR 4) : le « + » de la barre ouvre « Préparer mes photos » ; l'extension lit la marque invisible.
  { id: 'preparer-photos', date: '2026-11-30', titre: 'Le « + » : préparer mes photos', phrase: 'Un N° par dossier, photos marquées et reconnues partout.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (30 nov., apparition fluide) docs/passation/2026-11-30-apparition-fluide.md : photos gardées, entrées en un fondu court, onglets qui reviennent tels quels ; alertes d'Aujourd'hui en une ligne (décision de Julien).
  { id: 'apparition-fluide', date: '2026-11-30', titre: 'Écrans plus calmes, alertes en une ligne', phrase: 'Photos gardées, blocs ensemble ; les alertes d’Aujourd’hui dans « À régler ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.468.0 `verroupartage`) docs/passation/2026-11-30-ordi-tous-comptes.md : un ordinateur, un profil Chrome par compte — un seul compte agit seul à la fois.
  { id: 'verrou-partage', date: '2026-11-30', titre: 'Plusieurs profils : un compte agit à la fois', phrase: 'Extension 5.468.0 : les profils Chrome d’un même VRM se relaient.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.472.0) docs/passation/2026-11-30-favoris-messages-ventes.md : Favoris → Statistiques, quel message et quelle réduction vendent le mieux (par identité), « Garder la meilleure » après son « Oui ».
  { id: 'favoris-messages-ventes', date: '2026-11-30', titre: 'Favoris : quel message vend le mieux', phrase: 'Ventes par message envoyé ; garde la meilleure d’un toucher.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.472.0 `contreoffrepage` · `lbccontreoffre` · `vccontreoffre`) docs/passation/2026-11-30-contre-offres-page.md : la contre-offre d'un toucher, l'extension tape le prix et la vérifie, sur Vinted, Leboncoin et Vestiaire.
  { id: 'contre-offres-page', date: '2026-11-30', titre: 'Contre-offre d’un toucher, trois sites', phrase: 'L’extension tape ton prix, l’envoie et vérifie.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.467.0 `vcaccepteroffre`) docs/passation/2026-11-30-vc-accepter-offre.md : accepter / refuser une offre Vestiaire, l'extension touche le bouton de la page et le vérifie.
  { id: 'vc-accepter-offre', date: '2026-11-30', titre: 'Vestiaire : accepter une offre d’un toucher', phrase: 'L’extension touche « Accepter » sur Vestiaire et le vérifie.', tab: 'plat_vestiaire', pour: 'tous', mode: 'tous' },
  // (30 nov., lot emails-design) docs/passation/2026-11-30-emails-design.md : E-mails et « Depuis ta dernière visite » refaits.
  { id: 'emails-design', date: '2026-11-30', titre: 'E-mails plus nets, logos des sites', phrase: 'Comptes à relier sur une ligne, nouveautés plus sobres.', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (30 nov., ext. 5.466.0 `lbcaccepteroffre` — Julien : « fait pareil pour leboncoin ») docs/passation/2026-11-30-lbc-accepter-offre.md
  { id: 'lbc-accepter-offre', date: '2026-11-30', titre: 'Accepter une offre Leboncoin depuis VRM', phrase: 'Un toucher : l’extension accepte sur Leboncoin et le vérifie.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (29 nov., lot factures-acheteur-2) docs/passation/2026-11-29-factures-acheteur.md « Suite ».
  { id: 'factures-acheteur-2', date: '2026-11-29', titre: 'Ton texte de facture, et eBay', phrase: 'Message réglable en 5 langues, lien par message eBay.', tab: 'compta', pour: 'pro', mode: 'tous' },
  // (29 nov., ext. 5.465.0) docs/passation/2026-11-29-favoris-visuel.md : une action par favori, l'offre en %, envoyés aujourd'hui, qui reçoit quoi.
  { id: 'favoris-visuel', date: '2026-11-29', titre: 'Favoris : une liste claire, un bouton', phrase: 'Offre en %, « Envoyés aujourd’hui », et la confirmation dit qui reçoit quoi.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (29 nov., ext. 5.464.0 — Julien : « je veux pouvoir republier sans risque fait ca bien ») docs/passation/2026-11-29-republier-sans-risque.md
  { id: 'republier-sans-risque', date: '2026-11-29', titre: 'Republier : interrompue, elle se reprend', phrase: 'Extension 5.464.0 : rien perdu, rien en double.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (29 nov., ext. 5.463.0 `accepteroffre`) docs/passation/2026-11-29-messages-accepter-offre.md : Accepter depuis les messages, l'extension touche « Accepter » de Vinted et le vérifie.
  { id: 'messages-accepter-offre', date: '2026-11-29', titre: 'Accepter une offre depuis les messages', phrase: 'Un toucher : l’extension accepte sur Vinted et le vérifie.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'factures-acheteur', date: '2026-11-29', titre: 'Envoyer la facture à côté de la vente', phrase: 'E-mail à l’acheteur prouvé, ou lien dans la conversation.', tab: 'ventes', pour: 'pro', mode: 'tous' },
  // (29 nov., en-attente-design, Julien : « l'affichage est moche et c'est pas clair ») docs/passation/2026-11-29-en-attente.md « Design 2 ».
  { id: 'en-attente-design', date: '2026-11-29', titre: 'En attente : plus clair, d’un coup d’œil', phrase: 'Photo, N°, état par site et le prochain geste en évidence.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (29 nov., finitions-29) docs/passation/2026-11-29-finitions.md : « Préparer sur eBay » ouvre le formulaire ; ventes d'autres sites ouvrent leur fiche.
  { id: 'finitions-29', date: '2026-11-29', titre: 'Chaque vente s’ouvre, eBay se prépare', phrase: 'Toucher une vente eBay, Leboncoin ou Vestiaire ouvre sa fiche.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (29 nov., en-attente-3) Compte Vinted bloqué : reprendre ses annonces (N° inchangé, photos d'origine), annonces en double.
  { id: 'en-attente-reprise', date: '2026-11-29', titre: 'Compte bloqué : reprendre ses annonces', phrase: 'Même N°, mêmes photos : tu choisis où les republier.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (29 nov., vitesse-3) docs/passation/2026-11-29-vitesse-3.md : les `:has()` non-sujet en drapeaux (un écran ne se restyle plus en entier).
  { id: 'vitesse-3', date: '2026-11-29', titre: 'Cocher et taper plus vite', phrase: 'Achats, Ventes et Annonces répondent sans attendre à chaque geste.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 nov., ext. 5.459.3) background.js : « Envoyer » lève un « Tout arrêter » posé avant ; touché pendant ⇒ la file s'arrête.
  { id: 'favoris-sans-reprendre', date: '2026-11-29', titre: 'Favoris : « Envoyer » part, sans « Reprendre »', phrase: 'Ton envoi n’attend plus un ancien « Tout arrêter ».', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (29 nov., idees-29) docs/passation/2026-11-29-idees.md — calculette du prix mini, Stock par taille, « sans photo » dans Compléter.
  { id: 'prix-mini-calculette', date: '2026-11-29', titre: 'Prix mini : ton coût plus ta marge', phrase: 'Sur la fiche : payé, frais, ta marge ; un toucher le pose.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'stock-par-taille', date: '2026-11-29', titre: 'Stock par taille', phrase: 'Articles : une puce par taille, son nombre ; un toucher filtre.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'completer-photo', date: '2026-11-29', titre: 'À compléter : aussi les photos', phrase: 'N°, prix d’achat, photo manquants, remplis à la suite.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 nov., achats-plus C) Livré : 48 h pour signaler un problème, la date en tête d'Achats.
  { id: 'achats-a-verifier', date: '2026-11-29', titre: 'Achats à vérifier avant la date limite', phrase: 'Livré : la date limite pour signaler un problème, et le lien.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 nov., achats-plus D) Un PDF par mois : un reçu par achat, le manque nommé.
  { id: 'justificatifs-mois', date: '2026-11-29', titre: 'Justificatifs d’achat du mois en PDF', phrase: 'Argent, Pour mon comptable : un reçu par achat, le manque nommé.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (29 nov., en-attente-2) En attente : où le publier, l'état sur chaque site, Vestiaire et le brouillon eBay.
  { id: 'en-attente-sites', date: '2026-11-29', titre: 'En attente : Vestiaire, eBay et chaque site', phrase: 'Choisis où publier ; l’article dit son état sur chaque site.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (29 nov., affiliation-29b, décisions de Julien) docs/passation/2026-11-29-affiliation.md
  { id: 'parrainage-virement-50', date: '2026-11-29', titre: 'Parrainage : virement dès 50 €', phrase: 'Ce qui est crédité ou versé reste à toi ; sans abonnement, virement.', tab: 'parrainage', pour: 'tous', mode: 'tous' },
  // (29 nov., achats-suivi) Achats : transporteur, n° de suivi, point et code de chaque achat, par identité ; colis à retirer plus lisibles.
  { id: 'achats-transporteur-point', date: '2026-11-29', titre: 'Achats : transporteur, suivi et point', phrase: 'Chaque achat dit son transporteur, son suivi, son point et son code.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 nov., en-attente) Le dossier « En attente de publication » : N° réservé, photos, « J'ai posté », reconnaissance.
  { id: 'en-attente', date: '2026-11-29', titre: 'Articles en attente de publication', phrase: 'Crée l’article, poste depuis ton téléphone : VRM le reconnaît.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (29 nov., achats-plus) Le scan d'un colis Colissimo : DataMatrix et n° du bordereau enfin lus (docs/passation/2026-11-29-achats-plus.md).
  { id: 'scan-colissimo', date: '2026-11-29', titre: 'Le scan reconnaît les colis Colissimo', phrase: 'Code 2D de l’étiquette et n° du bordereau lus, par identité.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (29 nov., achats-plus) Une pastille par endroit : Messages = l'écran ; la cloche ne recompte ni offres, ni colis.
  { id: 'pastilles-sans-double', date: '2026-11-29', titre: 'Messages et cloche ne comptent plus deux fois', phrase: 'La cloche ne redit plus les offres ni les colis.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (29 nov., parcours-recherche) Coller un code dans la loupe ouvre SON objet (égalité exacte) ; le parcours de la paire plus complet ;
  // retours et litiges par compte dans Statistiques.
  { id: 'parcours-recherche', date: '2026-11-29', titre: 'Coller un code ouvre son article', phrase: 'Suivi, code de retrait, transaction, SKU : il s’ouvre tout seul.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'parcours-paire-complet', date: '2026-11-29', titre: 'Le parcours de la paire, plus complet', titreArt: 'Le parcours de l’article, plus complet', phrase: 'Dépôt prouvé, baisses, republications et messages aux favoris, datés.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'retours-par-compte', date: '2026-11-29', titre: 'Retours et litiges par compte', phrase: 'Dans Statistiques : combien par compte, la raison, chaque cas.', tab: 'dashboard', pour: 'tous', mode: 'complet' },
  // (29 nov., affiliation-29) docs/passation/2026-11-29-affiliation.md
  { id: 'parrainage-049-garde', date: '2026-11-29', titre: 'Parrainage : aucun gain perdu sans la 049', phrase: 'La facture d’un filleul attend chez Stripe ; le geste est dit.', tab: 'parrainage', pour: 'proprietaire', mode: 'tous' },
  // (29 nov., ext. 5.459.2) « Tout arrêter » posé : « Reprendre et envoyer » sur la rangée du favori (vrm-badge.js, data-fav6-reprendre).
  { id: 'favoris-reprendre', date: '2026-11-29', titre: 'Favoris : « Reprendre et envoyer »', phrase: 'Tout était en pause : un toucher reprend et envoie.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (29 nov., aujourdhui-leger) La carte des N° à écrire repliée en plaques : ✓ par N°, toucher une plaque déplie le détail.
  { id: 'aujourdhui-leger', date: '2026-11-29', titre: 'N° à écrire en plaques', phrase: 'Touche ✓ quand c’est écrit ; touche un N° pour le détail.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (29 nov., boutons-donnees-2) Chaque bouton passé au banc (taille, contour, retour au toucher) ; fenêtres au clavier.
  { id: 'boutons-donnees-2', date: '2026-11-29', titre: 'Boutons plus nets, fenêtres au clavier', phrase: 'Textes à la même échelle, numéros plus lisibles, Échap ferme chaque fenêtre.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (29 nov., vitesse-2) docs/passation/2026-11-28-vitesse-2.md : ventes de la coque posées sans attendre dressings et boîtes.
  { id: 'vitesse-2', date: '2026-11-29', titre: 'Aujourd’hui s’ouvre plus vite au retour', phrase: 'Les ventes n’attendent plus les annonces ; chaque lettre tapée s’affiche aussitôt.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (28 nov., boutons-donnees) Ventes tient dans la largeur ; Aujourd'hui = bouton Imprimer ; cartons à (re)numéroter rangée par rangée.
  { id: 'boutons-donnees', date: '2026-11-28', titre: 'Cartons à numéroter, un par un', phrase: 'Écris le N° montré, touche « C’est fait » : la carte se vide.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (28 nov., relier-annonces-bug) « Relier un achat » du ⋯ d'Annonces : une feuille, sur CETTE annonce, et retour à Annonces.
  { id: 'relier-annonces-bug', date: '2026-11-28', titre: 'Relier un achat depuis Annonces réparé', phrase: 'La feuille s’ouvre sur cette annonce, Leboncoin compris, puis revient.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (28 nov., ext. 5.459.1 — « un envoi ne peut pas échouer », « un vrai agent autonome ») docs/passation/2026-11-28-favoris-urgent.md
  { id: 'favoris-envoi-direct', date: '2026-11-28', titre: 'Favoris : Envoyer part, toujours', phrase: 'Extension 5.459.1 : refus dit sur la rangée, la liste reste.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'favoris-agent', date: '2026-11-28', titre: 'Favoris : l’agent qui envoie seul', phrase: 'Un interrupteur par compte, ligne en direct et journal.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (28 nov., republier-essouffle) src/essoufflement.js, src/republierPriorite.js : courbe plate ⇒ en tête, gain estimé.
  { id: 'republier-essouffle', date: '2026-11-28', titre: 'Annonces essoufflées en tête de « Republier »', phrase: 'Plus de vues depuis des jours : le gain estimé, toi qui lances.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (28 nov., cote-entonnoir-prix) src/sneakers/ventesSites.js : la cote avec Leboncoin et Vestiaire, l'entonnoir des quatre sites.
  { id: 'cote-entonnoir-prix', date: '2026-11-28', titre: 'Cote et entonnoir sur tous tes sites', phrase: 'Leboncoin et Vestiaire comptés ; +x % eBay proposé partout.', tab: 'annonces', pour: 'sneakers', mode: 'tous' },
  // (28 nov., sites-soignes) src/sites/SiteSoigne.jsx : la recette de la connexion eBay sur eBay, Leboncoin, Vestiaire.
  { id: 'sites-soignes', date: '2026-11-28', titre: 'eBay, Leboncoin, Vestiaire : pages plus soignées', phrase: 'Comptes, retours et promotion eBay en liste ; chaque état avec ses étapes.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (28 nov., banque-factures) src/banque/ (relevé CSV/OFX/QIF/CAMT.053, rapprochement au clic), src/facturx/ (Factur-X PDF/A-3, factures reçues).
  { id: 'banque-factures', date: '2026-11-28', titre: 'Relevé bancaire et factures électroniques', phrase: 'Dépose ton relevé : chaque virement proposé, relié par ton clic.', tab: 'invoices', pour: 'tous', mode: 'tous' },
  // (28 nov., ia-sans-cle) src/iaNavigateur.js : l'IA intégrée au navigateur (rangement, « ✦ Proposer »), sinon l'assistant guidé.
  { id: 'ia-sans-cle', date: '2026-11-28', titre: 'L’IA sans aucune clé', phrase: 'Celle de ton navigateur, sur l’appareil ; sinon l’assistant guidé.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (28 nov., vitesse-fluide) src/composants/saisieDifferee.jsx, molette sous <main>, Annonces : nombres et liste gardés.
  // (28 nov., ext. 5.459.0) docs/passation/2026-11-28-vestiaire-favoris.md
  { id: 'vestiaire-jaime-messages', date: '2026-11-28', titre: 'Vestiaire : écrire à ceux qui aiment', phrase: 'Extension 5.459 : message et offre, comme les favoris Vinted.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'vitesse-fluide', date: '2026-11-28', titre: 'Recherche et défilement plus fluides', phrase: 'La lettre tapée s’affiche tout de suite, la molette ne fige plus.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (28 nov., messages-parfaits) src/ecrans/FilsTous.jsx, src/messages/ : photo de profil, filtre Site + Compte, statut daté.
  { id: 'messages-parfaits', date: '2026-11-28', titre: 'Messages : photos de profil, statut vrai', phrase: 'Filtre Site et Compte, fil tout de suite, contre-offre à ton prix.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (28 nov., sneakers-cote) src/sneakers/ : référence fabricant, pointure, cote VRM (SES ventes), étiquettes, en masse.
  { id: 'sneakers-cote', date: '2026-11-28', titre: 'Référence, pointure et cote de tes ventes', phrase: 'Valeur du stock, étiquettes et modification en masse, sans aucune clé.', tab: 'annonces', pour: 'sneakers', mode: 'tous' },
  // (28 nov., ebay-livraison) api/_lib/ebay-livraison.js : limite eBay, étiquette, suivi lu chez eBay, colis par défaut.
  { id: 'ebay-livraison', date: '2026-11-28', titre: 'eBay : colis, étiquette et suivi dans Ventes', phrase: 'Date limite eBay, étiquette prépayée par l’acheteur, En route puis Livrée.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'ebay-crm', date: '2026-11-28', titre: 'eBay : fiche acheteur et messages automatiques', phrase: 'Ses achats, ses messages, ses litiges ; merci et évaluation, éteints par défaut.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  { id: 'ebay-automatismes', date: '2026-11-28', titre: 'eBay : baisse, offres et remise en vente automatiques', phrase: 'Chacun éteint par défaut, jamais sous ton prix mini, tout au journal.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (28 nov., agent-rangement) src/rangement/ : l'entretien (IA du navigateur ou assistant guidé, aucune clé), le plan, rien avant ton toucher.
  { id: 'assistant-rangement', date: '2026-11-28', titre: 'Un assistant qui organise ton rangement', phrase: 'Il pose des questions, propose pièces, meubles et étages, puis tu valides.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (28 nov., compta-finitions — « fais tout le reste parfaitement ») src/natif/ecrans/DepensesMois.jsx, ArgentMois.jsx, src/ecrans/Compta.jsx
  { id: 'compta-finitions', date: '2026-11-28', titre: 'Argent : avant tes dépenses, rapport comptable', phrase: 'Un seul « J’ai déclaré », chaque montant une fois, plus d’orange.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (28 nov., expedie-sans-extension) api/_lib/depart-vente.js : n° de transaction des e-mails, vente finalisée ; Colis.
  { id: 'expedie-sans-extension', date: '2026-11-28', titre: 'Colis parti : vu même sans l’extension', phrase: 'E-mail ou transporteur : il sort d’« à envoyer », réimprimer demande.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (27 nov., lot vrai-benefice) src/vraiBenefice.js, Statistiques › Gains « Par mois » et « Par compte »
  { id: 'vrai-benefice', date: '2026-11-27', titre: 'Ton vrai bénéfice, mois par mois', phrase: 'Et le compte qui vend le mieux : le même chiffre que l’export.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (27 nov., tout-va-bien) src/SondesToutVaBien.jsx, src/toutVaBienSondes.js : une rangée par morceau.
  { id: 'tout-va-bien-morceaux', date: '2026-11-27', titre: 'Tout va bien ? : chaque morceau vérifié', phrase: 'Extension, sites, e-mails, capture, favoris, serveur : vert ou le geste.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (27 nov., paires-qui-dorment — choix de Julien) src/pairesDorment.js, src/natif/ecrans/PairesDorment.jsx
  { id: 'paires-qui-dorment', date: '2026-11-27', titre: 'Paires qui dorment : l’argent immobilisé', phrase: 'Plus de 21 jours en ligne, par prix d’achat, un geste chacune.', tab: 'annonces', pour: 'tous', mode: 'tous',
    titreArt: 'Articles qui dorment : l’argent immobilisé' },
  // (27 nov., ameliorations-27nov — Julien : « Vas-y fais tout ») src/ecrans/Comptabilite.jsx fusionLignesMemeSuivi,
  // src/aujourdhui/modele.js prixManquants, src/aujourdhui/LigneLectureAncienne.jsx, src/aDistance/LigneOrdinateur.jsx
  { id: 'retrait-contenu-code', date: '2026-11-27', titre: 'À retirer : la photo de l’achat', phrase: 'Relié par le code de retrait de sa commande.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'benefice-prix-manquants', date: '2026-11-27', titre: 'Bénéfice : « N prix manquants »', phrase: 'Touche-le pour saisir les prix d’achat qui manquent.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'lecture-ancienne', date: '2026-11-27', titre: 'Un site pas lu depuis longtemps : dit', phrase: 'Une ligne, le geste, « Compris » la range.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'ordinateur-eteint-pourquoi', date: '2026-11-27', titre: 'Ordinateur éteint : ce qui attend', phrase: 'Ce qui ne marche pas, et quoi faire, sous « Pourquoi ? ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (27 nov., compta-export — Julien : « Fait la compta », « l'export comptable pour l'URSSAF ») src/exportComptable.js, src/exportUrssaf.js
  { id: 'export-urssaf', date: '2026-11-27', titre: 'L’URSSAF : ta déclaration prête à recopier', phrase: 'Le montant, la ligne, le taux et les ventes, en PDF.', tab: 'compta', pour: 'pro', mode: 'tous' },
  { id: 'export-comptable-detail', date: '2026-11-27', titre: 'Export comptable : bénéfice vente par vente', phrase: 'Prix, achat, port, bénéfice ; un fichier pour Pennylane, Tiime, Indy.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (27 nov., lot scan-ce-matin — choix de Julien) src/aujourdhui/ceMatin.js, src/arriveeAchat.js `achatDuRetraitScan`
  { id: 'ce-matin', date: '2026-11-27', titre: '« Ce matin » en tête d’Aujourd’hui', phrase: 'Acheteurs, bordereaux, colis, offres, comptes : dans l’ordre.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'scan-point-relais', date: '2026-11-27', titre: 'Scanne au point relais : la paire en stock', phrase: 'Le code de retrait suffit : retiré, numéroté, « Écris N° ».', tab: 'achats', pour: 'tous', mode: 'tous',
    titreArt: 'Scanne au point relais : l’article en stock' },
  // (27 nov., retour-fonctions — Julien : trois fonctions d'avant les écrans natifs) src/filtrePlateforme.js, src/ecrans/Stats.jsx, src/filUnique.js
  { id: 'ventes-compte-telephone', date: '2026-11-27', titre: 'Ventes : « Toutes », et filtre par compte', phrase: '« Toutes » liste chaque vente ; un compte au choix, retenu.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'annulations-compte-alerte', date: '2026-11-27', titre: 'Un compte annule plus : VRM le dit', phrase: 'Dans Statistiques, au-dessus des taux d’annulation par compte.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'ebay-questions-dabord', date: '2026-11-27', titre: 'Questions eBay sans réponse en premier', phrase: 'Dans Messages, la plus ancienne en tête, « À répondre ».', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (27 nov. 23 h, ext. 5.460.0 — Julien : « le gros panneau directement […] avec les données floutées […] Et on se connecte ici ») docs/passation/2026-11-27-connexion-panneau.md
  { id: 'connexion-panneau', date: '2026-11-27', titre: 'Extension : on se connecte dans le panneau', phrase: 'Panneau flouté, mot de passe et code qui marchent.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov. 23 h, ext. 5.455.7) docs/passation/2026-11-27-favoris-panneau-uniques.md
  { id: 'favoris-envoyer-un', date: '2026-11-27', titre: 'Favoris : Envoyer sur chaque favori', phrase: 'Extension 5.455.7 : six états clairs, messages uniques.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov. 22:42, ext. 5.455.6 — vendeurx_f : « acheteur pas encore confirmé » ×5) docs/passation/2026-11-27-favoris-vendeurx_f.md
  { id: 'favoris-acheteur-lu', date: '2026-11-27', titre: 'Favoris : chaque acheteur reconnu', phrase: 'Extension 5.455.6 : plus d’« acheteur pas confirmé ».', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov. nuit, ext. 5.455.5) docs/passation/2026-11-27-favoris-suite.md
  { id: 'favoris-bail', date: '2026-11-27', titre: 'Favoris : un envoi long tient', phrase: 'Extension 5.455.5 : jamais « à vérifier » à tort.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov. 18:42, ext. 5.455.4 — Julien : « autre article dans la conversation », « le chronomètre ne marche pas ») docs/passation/2026-11-27-favoris-tous-les-cas.md
  { id: 'favoris-conversation-rendue', date: '2026-11-27', titre: 'Favoris : envoyés comme les concurrents', phrase: 'Extension 5.455.4 : le compte à rebours avance.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov. 17:40, ext. 5.455.3 — Julien : « tu dois faire comme les concurrents ») docs/passation/2026-11-27-favoris-identite.md
  { id: 'favoris-comme-concurrents', date: '2026-11-27', titre: 'Favoris : les messages repartent', phrase: 'Extension 5.455.3 : un favori douteux est sauté, la file continue.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (27 nov., Julien sur « ● En pause · Reprendre » : « je ne comprends pas à quoi ça sert ») src/Discretion.jsx ToutArreter
  { id: 'tout-arrete-clair', date: '2026-11-27', titre: 'Gestes automatiques arrêtés : dit clairement', phrase: 'Ce qui ne part plus, depuis quand, « Tout relancer ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (26 nov., fiabilite-vc-lbc — Julien : « les données doivent être fiables, pense à Vestiaire Co et Leboncoin ») src/enLigneVc.js
  { id: 'favoris-requetes', date: '2026-11-26', titre: 'Favoris envoyés sans clic', phrase: 'Extension 5.455.0 : plus fiable.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'observation-fichier', date: '2026-11-26', titre: 'Observer Vinted : enregistrer un fichier', phrase: 'Extension 5.454.1 : la frise en fichier.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'fiabilite-vc-lbc', date: '2026-11-26', titre: 'Vestiaire : en ligne et vendue, plus justes', phrase: 'Vente annulée : la paire reste. Lecture ancienne : à confirmer.', phraseArt: 'Vente annulée : l’article reste. Lecture ancienne : à confirmer.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (26 nov., couleurs-14-15 — Julien : « j'aime bien le 14 et 15 » → « 14 en sombre, 15 en clair ») src/natif/jetons.css
  // (26 nov., loupe-retour — Julien : « la recherche se met automatiquement ») src/rechercheEcran.js loupeAFermerAuRetour
  { id: 'loupe-retour', date: '2026-11-26', titre: 'Tout sur le N° : plus clair', phrase: 'La paire en tête, les actions en tuiles.', phraseArt: 'L’article en tête, les actions en tuiles.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'couleurs-14-15', date: '2026-11-26', titre: 'Nouvelles couleurs : blanc et graphite', phrase: 'Clair : noir et blanc. Sombre : graphite et vert.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (26 nov., classement-propre — capture de Julien : « c'est de la merde ») src/communaute/Communaute.jsx · communaute.css
  { id: 'classement-propre', date: '2026-11-26', titre: 'Classement plus net', phrase: 'Vrais boutons, pas de podium quand tu es seul.', tab: 'communaute', pour: 'tous', mode: 'tous' },
  // (26 nov., achats-rangee-compacte — capture de Julien sur iPhone : « ici c'est pas beau ») src/styles-achats-photos.css (fin)
  { id: 'achats-rangee-compacte', date: '2026-11-26', titre: 'Achats : des rangées plus nettes', phrase: 'L’état s’écrit à côté de la date.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (26 nov., loupe-fondue — captures de Julien : « les couleurs sont moches, c'est mal fondu ») src/styles-recherche.css (fin)
  { id: 'loupe-fondue', date: '2026-11-26', titre: 'La recherche par N°, plus douce', phrase: 'Cartes arrondies, icônes légères, champ fin.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (26 nov., journee-fondue — capture de Julien d'Aujourd'hui : « ça rend pas hyper bien ») src/natif/natif.css · src/natif/jeu.css
  { id: 'journee-fondue', date: '2026-11-26', titre: 'Cartes sans halo sur le gris', phrase: 'Dernières ventes : la 1re photo ne touche plus le bord.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (26 nov., emails-plus-beau — Julien : « fais en sorte que ça soit plus beau ») src/emails-mail.css · src/BoiteEmails.jsx
  { id: 'emails-plus-beau', date: '2026-11-26', titre: 'E-mails : comptes à relier plus clairs', phrase: 'Une rangée par compte, un bouton « Relier ».', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (26 nov., feuille-retour-jeu — Julien : « change l'affichage du pop up message, ça doit faire mieux, jeu vidéo ») src/capteNotif/FeuilleArrivee.jsx
  { id: 'retour-comme-un-jeu', date: '2026-11-26', titre: 'Ton retour sur l’app, comme un jeu', phrase: 'Qui écrit, la photo, le message ; « Tout vu » en un toucher.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (25 nov., favoris-gestes-humains — Julien : « tu dois faire tous les gestes que je fais », « ça doit être humain ») ext. 5.453
  { id: 'favoris-gestes-humains', date: '2026-11-25', titre: 'Favoris : l’extension écrit comme toi', phrase: 'Elle lit, tape lettre à lettre, puis touche Envoyer.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  { id: 'extension-connexion-claire', date: '2026-11-25', titre: 'Connexion de l’extension plus claire', phrase: 'Deux champs, l’œil du mot de passe, un bouton.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (25 nov. soir, filtre-plateformes — Julien : « un filtre avec toutes les plateformes et par plateforme dans les onglets ») docs/passation/2026-11-25-filtre-plateformes.md
  { id: 'filtre-plateformes', date: '2026-11-25', titre: 'Filtre par plateforme dans chaque onglet', phrase: 'Toutes, ou un seul site : Annonces, Ventes, Achats.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (25 nov., sombre-par-defaut — Julien : « La deuxième couleur est pas mal, mets en mode sombre ») docs/passation/historique-interface-stock.md (fin)
  { id: 'sombre-par-defaut', date: '2026-11-25', titre: 'VRM s’ouvre en sombre', phrase: 'Le clair reste au choix : Paramètres → Apparence.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (25 nov., ventes-rangee — Julien : « c'est atroce, la mise en page est catastrophique ») docs/passation/2026-11-25-ventes-rangee.md
  { id: 'ventes-rangee-compacte', date: '2026-11-25', titre: 'Ventes : des lignes compactes avec photo', phrase: 'Photo, prix, un seul état, le transporteur entier : sept ventes par écran.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (25 nov., aujourdhui-moins-texte — Julien : « C'est pas mal mais trop de texte, améliore. ») docs/passation/2026-11-25-aujourdhui-moins-texte.md
  { id: 'aujourdhui-moins-texte', date: '2026-11-25', titre: 'Aujourd’hui : deux fois moins de texte', phrase: 'Un titre court, un chiffre ; le détail derrière ›.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (25 nov., achats-retours-design — Julien : « tu peux améliorer ce design ») docs/passation/2026-11-25-achats-retours-design.md
  { id: 'retours-cartes-compactes', date: '2026-11-25', titre: 'Tes retours tiennent en un coup d’œil', phrase: 'Un état, un bouton ; les retours remboursés se replient.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (25 nov., logo-vinted-pp — Julien : « le logo de Vinted, mais pour le compte la pp du compte Vinted ») docs/passation/2026-11-25-logo-vinted-pp.md
  { id: 'logo-vinted-pp', date: '2026-11-25', titre: 'Chaque compte avec sa photo de profil', phrase: 'Le V Vinted en couleur, puis la photo du compte.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (25 nov., gris-moyen — Julien : « fais entre les deux, la couleur », puis « gris moyen c'est d'accord ») docs/passation/2026-11-25-gris-moyen.md
  { id: 'clair-gris-moyen', date: '2026-11-25', titre: 'Le clair passe au gris moyen', phrase: 'Entre le clair et le sombre : cartes claires, texte bien noir.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (25 nov., parrainage-20 — Julien : « le parrain touche 20 % … tant que son filleul paye ») docs/passation/2026-11-25-parrainage-20.md
  //   `proprietaire` tant que le programme est éteint (vrm_reglages.parrainage) : passer à 'tous' en l'ouvrant.
  { id: 'parrainage-20', date: '2026-11-25', titre: 'Parrainage : 20 % chaque mois', phrase: 'Ton filleul a −10 %, toi 20 % de chaque mois payé.', tab: 'parrainage', pour: 'tous', mode: 'tous' },
  // (25 nov., style-c3 — Julien : « fait un mélange c3 vintex », « le gris de fond un peu foncé ») docs/passation/2026-11-25-style-c3.md
  { id: 'style-c3-doux', date: '2026-11-25', titre: 'Un douzième style : C3', phrase: 'Gris un peu foncé, cartes blanches, boutons nets : à essayer.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (25 nov., chargement-propre — Julien : « je dois fermer l'app et la rouvrir pour avoir les nouvelles infos ») docs/passation/2026-11-25-chargement-propre.md
  { id: 'maj-sans-relancer', date: '2026-11-25', titre: 'Les nouvelles infos arrivent seules', phrase: 'Vente, e-mail, retour sur l’app : à jour sans la rouvrir.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (25 nov., chargement-propre — Julien : « quand les données s'affichent c'est moche, long et déstructuré ») même récit
  { id: 'chargement-propre', date: '2026-11-25', titre: 'Les écrans se remplissent sans sauter', phrase: 'Un chiffre pas encore lu se dessine, rien ne bouge.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (25 nov., envoi-messages-offres, ext. 5.452 — Julien : « ça envoie pas bien les messages et les offres ») docs/passation/2026-11-25-envoi-messages-offres.md
  { id: 'envoi-confirme', date: '2026-11-25', titre: 'Envoyé seulement quand Vinted confirme', phrase: 'Sinon la raison, et l’heure où ça repart.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (24 nov., textes-restes) docs/passation/2026-11-24-textes-restes.md
  { id: 'aide-chemins', date: '2026-11-24', titre: 'L’aide mène aux bons écrans', phrase: 'Chaque chemin de l’aide suit la barre du bas.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (23 nov., lot demarrage-guide) docs/passation/2026-11-23-demarrage-guide.md
  { id: 'demarrage-accompagne', date: '2026-11-24', titre: 'Bien démarrer : guidé pas à pas', phrase: 'Une courte animation par étape, et la reprise où tu t’es arrêté.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., lot scanner-universel — Julien : « un bouton scanner, je vise n'importe quoi ») docs/passation/2026-11-24-scanner-universel.md
  { id: 'scanner-universel', date: '2026-11-24', titre: 'Un scanner pour tout', phrase: 'Colis, vente, achat ou carton N° : VRM ouvre la bonne fiche.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (23 nov., lot litiges-retours) docs/passation/2026-11-23-litiges-retours.md
  { id: 'litiges-retours-tous', date: '2026-11-24', titre: 'Litiges et retours : ventes et achats ensemble', phrase: 'Chaque litige ou retour, sa date limite lue et le lien.', tab: 'litiges', pour: 'tous', mode: 'tous' },
  // (24 nov., lot gains-reels — choisi par Julien) docs/passation/2026-11-24-gains-reels.md
  { id: 'gains-reels', date: '2026-11-24', titre: 'Ce que tu gagnes vraiment', phrase: 'Par paire, modèle, source et compte, avec le délai de vente.', phraseArt: 'Par article, modèle, source et compte, avec le délai de vente.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (23 nov., lot export-comptable) docs/passation/2026-11-23-export-comptable.md
  { id: 'export-depenses-sites', date: '2026-11-24', titre: 'Export comptable : dépenses et reçu par site', phrase: 'Tes frais notés et l’argent reçu par plateforme, dans le tableur.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (23 nov., lot achats-hors-vinted) docs/passation/2026-11-23-achats-hors-vinted.md
  { id: 'ticket-plusieurs-articles', date: '2026-11-24', titre: 'Un ticket, plusieurs articles', phrase: 'Vide-grenier ou magasin : chaque article lu devient un achat.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov., captures iPhone de Julien : « ça doit être beaucoup mieux, plus pratique ») docs/passation/2026-11-23-republier-main-feuille.md
  { id: 'republier-main-refait', date: '2026-11-24', titre: 'Republier à la main, plus simple', phrase: 'Une étape à la fois, toutes les photos, à ranger au doigt.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (24 nov., messages-pro — Julien : « ça fait encore beaucoup trop vieux ») docs/passation/2026-11-24-messages-pro.md
  { id: 'messages-pro', date: '2026-11-24', titre: 'Conversations : une offre claire, un champ moderne', phrase: 'L’offre dans le fil, ta marge, et « Lecture seule » dit une fois.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (24 nov., agir-tout, ext. 5.450) docs/passation/2026-11-24-agir-tout.md
  { id: 'agir-tout', date: '2026-11-24', titre: 'Favoris, vacances, prix : tout depuis VRM', phrase: 'Leboncoin et Vestiaire aussi, si l’extension a le compte ouvert.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (24 nov., agir-si-connecte) Julien : « faire absolument tout si l'extension est connectée ». docs/passation/2026-11-24-agir-si-connecte.md
  { id: 'agir-si-connecte', date: '2026-11-24', titre: 'Répondre et republier depuis VRM', phrase: 'Si l’extension a ce compte ouvert ; sinon, lecture seule.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (24 nov., connexions-extension) Paramètres → Connexions de l'extension.
  { id: 'connexions-extension', date: '2026-11-24', titre: 'Chaque navigateur et chaque compte, en clair', phrase: 'Version, vu quand, ce qu’il lit, et quoi faire.', tab: 'connexions', pour: 'tous', mode: 'tous' },
  // (24 nov., suivi-ventes — Julien : « retrait des articles vendus, fais un vrai suivi ») docs/passation/2026-11-24-suivi-ventes.md
  { id: 'suivi-envois', date: '2026-11-24', titre: 'Tes colis vendus, du dépôt au versement', phrase: 'Au point, retiré, argent versé : chaque étape lue, datée.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (24 nov., lot retrait-parfait — Julien : « pour le retrait tu dois vraiment faire quelque chose de parfait ») docs/passation/2026-11-24-retrait-parfait.md
  { id: 'retrait-comptoir', date: '2026-11-24', titre: 'Au comptoir : tous les codes du point', phrase: 'Code en grand, QR, Retiré d’un geste, même hors ligne.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 nov., parcours-iphone — Julien : « elle bug trop encore ») docs/passation/2026-11-24-parcours-iphone.md
  { id: 'comptoir-retour', date: '2026-11-24', titre: 'Code au comptoir : le retour le ferme', phrase: 'Sur iPhone, le geste retour ne quitte plus VRM.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (24 nov., visuel-annonces — Julien : « toute l'application visuelle », « sans latence ») docs/passation/2026-11-24-visuel-annonces.md
  { id: 'visuel-annonces', date: '2026-11-24', titre: 'Annonces en grandes photos, comme un inventaire', phrase: 'Le N°, le compte, les vues et favoris sur chaque photo.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (24 nov., visuel-argent — Julien : « toute l'application visuelle », « sans latence ») docs/passation/2026-11-24-visuel-argent.md
  { id: 'visuel-argent', date: '2026-11-24', titre: 'Argent en un coup d’œil', phrase: 'Anneau de l’objectif, seuils en jauges, à venir en cartes.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (24 nov., livrable-2) docs/passation/2026-11-24-livrable.md (Suite)
  { id: 'aujourdhui-sans-saut', date: '2026-11-24', titre: 'Aujourd’hui ne bouge plus au chargement', phrase: 'Chaque carte tient sa place avant ses chiffres.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., visuel-jeu — Julien : « c'est pas visuel, hésite pas à faire des designs comme jeu vidéo ») docs/passation/2026-11-24-visuel-jeu.md
  { id: 'visuel-jeu', date: '2026-11-24', titre: 'Pop-ups et ventes en grandes photos', phrase: 'La paire en grand, son N°, une petite fête par vente.', phraseArt: 'L’article en grand, son N°, une petite fête par vente.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., livrable — Julien : « écran de chargement etc., tout doit être parfait ») docs/passation/2026-11-24-livrable.md
  { id: 'chargement-squelette', date: '2026-11-24', titre: 'Ouverture plus calme, sans tirets', phrase: 'Les chiffres en lecture se dessinent à leur place.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., wcag-aa — Julien : plugin fairmind-design, accessibilité) docs/passation/2026-11-24-wcag-aa.md
  { id: 'wcag-aa-24nov', date: '2026-11-24', titre: 'Plus lisible, aussi avec un lecteur d’écran', phrase: 'Le bilan se lit la nuit ; feuilles et messages sont bien annoncés.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., moderation-carte réconciliée avec la revue UX — Julien : « c'est moche ») src/AlerteModeration.jsx
  { id: 'annonces-disparues-groupees', date: '2026-11-24', titre: 'Annonces disparues : leurs photos et un geste', phrase: 'Une ligne par compte ; touche-la : photos, N°, quoi faire.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (24 nov., ext. 5.440.3 — Julien : « capte absolument tout ce que fait Bleam ») docs/passation/2026-11-24-observation-vinted.md
  { id: 'observer-vinted', date: '2026-11-24', titre: 'Observer Vinted pendant un envoi', phrase: 'Le chemin de la page Vinted noté 10 min, sans tes données.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (24 nov., vente-mail-annonce — Julien : « la vente a été détectée par les mails […] l'annonce n'a pas encore été supprimée ») docs/passation/2026-11-24-vente-mail-annonce.md
  { id: 'vente-mail-annonce', date: '2026-11-24', titre: 'Vendue par e-mail : l’annonce quitte « en ligne »', phrase: 'La vente prend le N° de son annonce, par la photo exacte.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (24 nov., ext. 5.440.2 — Julien : « Sauté · Favori trop ancien » pour des favoris de la veille) docs/passation/2026-11-24-favoris-ancien.md
  { id: 'favoris-ancien', date: '2026-11-24', titre: 'Favoris : plus de « trop ancien » à tort', phrase: 'Les notifications sont lues jusqu’au bout avant de sauter un favori.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (24 nov., style-graphite — Julien : « un peu plus foncé en gris […] améliore tous les boutons […] change de style pour l'iPhone ») docs/passation/2026-11-24-style-graphite.md
  { id: 'styles-a-essayer', date: '2026-11-24', titre: 'Onze styles à essayer, dont Monochrome', phrase: 'Paramètres → Apparence → Style : touche, c’est appliqué.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (24 nov., ext. 5.447) docs/passation/2026-11-24-republication-reperage.md
  { id: 'repub-reperage', date: '2026-11-24', titre: 'Republier : VRM retrouve seul chaque bouton', phrase: 'Un bouton en double ou introuvable : rien ne part, c’est dit.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (24 nov., ext-anciens-lots — repris de #1219, Julien : « VRM la reconnaît parce que la photo utilisée est exactement la même »)
  // docs/passation/2026-11-24-ext-anciens-lots.md
  { id: 'photo-origine', date: '2026-11-24', titre: 'Même photo d’origine : déjà reliée', phrase: 'Envoyée depuis ton ordinateur sur Leboncoin : elle prend le N° Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (24 nov., ext. 5.448 — Julien : « elle doit pouvoir marcher sur tous les sites, s'adapter ») docs/passation/2026-11-24-ext-adaptatif.md
  { id: 'extension-sante-sites', date: '2026-11-24', titre: 'Santé de chaque site dans l’extension', phrase: '« Tout marche », ou ce qui ne marche plus et le geste.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'extension-adaptative', date: '2026-11-24', titre: 'L’extension s’adapte quand un site change', phrase: 'Vinted, Leboncoin, Vestiaire, eBay : bouton retrouvé, sinon arrêt expliqué.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (24 nov., quatre-sites — Julien : « 1 paire → 4 sites ») docs/passation/2026-11-24-quatre-sites.md
  { id: 'mettre-aussi-sur', date: '2026-11-24', titre: 'Une annonce Vinted sur trois autres sites', phrase: 'Fiche d’une paire → Ailleurs : Leboncoin, Vestiaire et eBay en un geste.', phraseArt: 'Fiche d’un article → Ailleurs : Leboncoin, Vestiaire et eBay en un geste.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (24 nov., lbc-numero-ecrit — Julien : « Oui, relie par le N° ») docs/passation/2026-11-24-lbc-numero-ecrit.md
  { id: 'lbc-numero-ecrit', date: '2026-11-24', titre: 'Leboncoin : relié par le N° écrit', phrase: 'Finis la description par « N°132 » : l’annonce rejoint la paire 132.', phraseArt: 'Finis la description par « N°132 » : l’annonce rejoint l’article 132.', tab: 'leboncoin', pour: 'tous', mode: 'tous' },
  // (23 nov., extension 5.444 — Julien : « le panneau de l'extension n'affiche rien ») docs/passation/2026-11-23-vestiaire-complet.md
  { id: 'vestiaire-complet', date: '2026-11-24', titre: 'Vestiaire : litiges, achats et panneau réparés', phrase: 'Ventes à l’état juste, frise datée, achats et favoris dans l’extension.', tab: 'plat_vestiaire', pour: 'tous', mode: 'tous' },
  // (23 nov., ext. 5.445 — Julien : « pareil pour Leboncoin ») docs/passation/2026-11-23-leboncoin-complet.md
  { id: 'lbc-panneau', date: '2026-11-24', titre: 'Leboncoin : le panneau montre tout', phrase: 'Annonces, ventes, achats, colis, messages, porte-monnaie, sur leboncoin.fr.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (23 nov., lot objectif-mois) docs/passation/2026-11-23-objectif-mois.md
  { id: 'objectif-reste-ventes', date: '2026-11-24', titre: 'Objectif du mois : ce qu’il reste', phrase: 'En euros et en ventes moyennes ; vendu ou bénéfice, ton choix.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (23 nov., plateformes-repub-favoris) docs/passation/2026-11-23-plateformes-repub-favoris.md
  { id: 'ebay-en-serie', date: '2026-11-23', titre: 'eBay : offres et remises en vente en série', phrase: 'Coche les annonces, une confirmation, VRM les envoie une à une.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (23 nov., lot historique-paire) docs/passation/2026-11-23-historique-paire.md
  { id: 'historique-rangee', date: '2026-11-23', titre: 'Quand ta paire a été rangée', phrase: 'La case du Stock entre dans l’histoire de la paire.', titreArt: 'Quand ton article a été rangé', phraseArt: 'La case du Stock entre dans l’histoire de l’article.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov., lot photos-un-geste) docs/passation/2026-11-23-photos-un-geste.md
  { id: 'photos-un-geste', date: '2026-11-23', titre: 'Tes photos améliorées en un geste', phrase: 'Lumière, cadrage et fond uni sur toutes les photos, original gardé.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  // (23 nov., lot rentabilite-source) docs/passation/2026-11-23-rentabilite-source.md
  { id: 'rentabilite-source', date: '2026-11-23', titre: 'Rentabilité par source d’achat', phrase: 'Bénéfice moyen, taux de revente et délai, par lieu d’achat.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (23 nov., lot appareils-connectes) docs/passation/2026-11-23-appareils-connectes.md
  { id: 'appareils-extension', date: '2026-11-23', titre: 'Appareils connectés : tes navigateurs avec l’extension', phrase: 'Chaque navigateur, sa version, sa dernière lecture ; déconnexion partout.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (23 nov., lot scan-achat — Julien : « fais tout parfaitement ») docs/passation/2026-11-23-scan-achat.md
  { id: 'scan-achat-numero', date: '2026-11-23', titre: 'Colis d’achat scanné : son N°, le geste', phrase: 'Rangé, à ranger dans telle case, à numéroter, ou déjà vendu.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (23 nov., colis-danger — Julien : « te prévient avant qu'il reparte ») docs/passation/2026-11-23-colis-danger.md
  { id: 'colis-en-danger', date: '2026-11-23', titre: 'Colis pas retiré : VRM te prévient', phrase: 'Vinted Go : la veille et le jour où il repart.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (23 nov., revue UX) docs/passation/2026-11-23-revue-ux.md
  { id: 'revue-ux-23nov', date: '2026-11-23', titre: 'Achats et fiches plus clairs', phrase: 'La liste d’abord, le prix d’achat dans la fiche, photos des disparues.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov. soir, ext. 5.440.1 — Julien : « 0 envoyé · 1 sauté », phrase coupée) docs/passation/2026-11-23-favoris-identite.md
  { id: 'favoris-identite', date: '2026-11-23', titre: 'Messages aux favoris : le nouveau lien de Vinted', phrase: 'Un favori pas confirmé est dit et sauté, la file continue.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (23 nov., bugs-totale — Julien : « une vente reçue par mail […] pas actualisée dans l'application ») docs/passation/2026-11-22-bugs-totale.md
  { id: 'vente-email-partout', date: '2026-11-23', titre: 'Une vente reçue par e-mail se voit partout', phrase: 'Ventes, Ma journée et Colis, avant même le passage de l’extension.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (23 nov. au soir, lot retours-suivi — Julien : « le transporteur inconnu, le logo mal mis ») docs/passation/2026-11-23-retours-suivi.md
  { id: 'retraits-point-clair', date: '2026-11-23', titre: 'Points relais nommés, plus clairs, sans orange', phrase: 'Le nom du point Vinted Go, son logo, sa date limite.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov., lot retours-suivi — Julien : « fais le suivi des colis retournés ») docs/passation/2026-11-23-retours-suivi.md
  { id: 'retours-achat-suivi', date: '2026-11-23', titre: 'Tes retours suivis jusqu’au remboursement', phrase: 'Chaque étape cochée, mise à jour toute seule, boutons clairs.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov., photos-nettes — Julien : « toutes les photos sont floues ») docs/passation/2026-11-23-photos-nettes.md
  { id: 'photos-nettes', date: '2026-11-23', titre: 'Photos plus nettes, surtout en grand', phrase: 'La plus grande taille connue s’affiche dès qu’elle est chargée.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (23 nov., lot calendrier-semaine) docs/passation/2026-11-23-calendrier-semaine.md
  { id: 'calendrier-semaine', date: '2026-11-23', titre: 'Les 7 prochains jours de tes colis', phrase: 'Envois et retraits jour par jour, dates limites lues ou estimées.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (23 nov., ext. 5.440 — Julien : « l'app doit s'adapter toute seule au bouton favoris ») docs/passation/2026-11-23-favoris-auto.md
  { id: 'favoris-sans-geste', date: '2026-11-23', titre: 'Messages aux favoris : plus aucun geste demandé', phrase: 'VRM trouve seul la cloche de Vinted et montre chaque envoi.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (23 nov., audit « chaque bouton marche ») docs/passation/2026-11-23-audit-boutons.md
  { id: 'mode-presentation', date: '2026-11-23', titre: 'Mode présentation', phrase: 'Chiffres et pseudos cachés à l’écran : Paramètres → Apparence et langue.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'boutons-reveilles', date: '2026-11-23', titre: 'Les boutons qui ne faisaient rien, réparés', phrase: 'Poignée des feuilles, retour au téléphone, Échap, menu des achats.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot alerte-soir-colis) docs/passation/2026-11-16-alerte-soir-colis.md
  { id: 'soir-une-fois', date: '2026-11-23', titre: 'Le rappel du soir nomme tes N°', phrase: 'Un colis déjà rappelé ne revient pas, sauf limite le lendemain.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (22 nov., latence-totale — Julien : « l'app bug beaucoup trop ») docs/passation/2026-11-22-latence.md
  { id: 'onglets-plus-rapides', date: '2026-11-23', titre: 'Achats et Ventes s’ouvrent plus vite', phrase: 'Les longues listes de colis arrivent au fil du défilement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 nov., Julien : « les ventes annulées pour chaque plateforme doivent être comptabilisées » ; « sur Vestiaire, voir quand une annonce est en attente de validation ») docs/passation/2026-11-22-annulees-vc.md
  { id: 'annulees-partout', date: '2026-11-22', titre: 'Ventes annulées : comptées sur chaque site', phrase: 'Nombre, montant et taux d’annulation par site, par compte, par mois.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'vc-validation', date: '2026-11-22', titre: 'Vestiaire : en attente de validation', phrase: 'En attente, à corriger ou refusée : écrit sur l’annonce.', tab: 'plat_vestiaire', pour: 'tous', mode: 'tous' },
  // (22 nov., lot achats-lot — Julien : « l'app comprend que c'est un lot, divise l'achat ») docs/passation/2026-11-22-achats-lot.md
  { id: 'achats-lot-diviser', date: '2026-11-22', titre: 'Diviser un achat en plusieurs paires', phrase: 'Lot ou achat simple : chaque paire, son N° et son prix.', titreArt: 'Diviser un achat en plusieurs articles', phraseArt: 'Lot ou achat simple : chaque article, son N° et son prix.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (22 nov., ext. 5.438) note de santé, compte précieux, relances, lots et brouillons seuls.
  { id: 'sante-note', date: '2026-11-22', titre: 'Une note de santé par compte', phrase: 'Elle baisse ? La cadence ralentit seule, puis remonte.', tab: 'adistance', pour: 'tous', mode: 'tous' },
  { id: 'compte-precieux', date: '2026-11-22', titre: 'Compte précieux : tout à la main', phrase: 'Cadence divisée par deux, rien en série ni d’automatique.', tab: 'adistance', pour: 'tous', mode: 'tous' },
  { id: 'relances-lots-seuls', date: '2026-11-22', titre: 'Relances, lots et brouillons qui partent seuls', phrase: 'Éteints par défaut, réglés dans le panneau de l’extension.', tab: 'adistance', pour: 'tous', mode: 'tous' },
  // (22 nov., ext. 5.437) docs/passation/2026-11-22-ext-5437.md
  { id: 'prix-mini-publier', date: '2026-11-22', titre: 'Le prix minimum demandé à la publication', phrase: 'Rangé à côté du N°, la négociation descend vers lui, jamais dessous.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'nuit-aussi', date: '2026-11-22', titre: 'Tes automatisations tournent aussi la nuit', phrase: 'Mêmes plafonds et même rythme que le jour, ordinateur gardé éveillé.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (22 nov., ext. 5.436, Julien : « mes comptes à distance, comme Bleam Cloud mais sans risque de ban ») docs/passation/2026-11-22-a-distance.md
  { id: 'a-distance', date: '2026-11-22', titre: 'Tes comptes à distance, par ton ordinateur', phrase: 'Réponds, tranche une offre, relis un compte depuis ton iPhone.', tab: 'adistance', pour: 'tous', mode: 'tous' },
  // (22 nov., Julien : « un mélange de 2 et 1 », « j'aime bien en noir ») docs/passation/2026-11-22-style-clarte.md
  { id: 'style-encre', date: '2026-11-22', titre: 'Aujourd’hui en tableau de bord, en noir', phrase: 'Le bénéfice du mois en grand, le graphique, les gestes en disques.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (22 nov., choix 1, 23 et 27 de Julien) docs/passation/2026-11-22-apres-finale-app.md
  { id: 'reprise-appareil', date: '2026-11-22', titre: 'Reprendre sur l’autre appareil', phrase: 'La fiche ouverte sur l’iPhone, en haut d’Aujourd’hui sur l’ordinateur.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'plus-vue', date: '2026-11-22', titre: 'Annonces qui ne sont plus vues', phrase: '« Plus vue depuis 6 j » et « Republier » pour cette paire.', phraseArt: '« Plus vue depuis 6 j » et « Republier » pour cet article.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (22 nov., chasse aux bugs P1-4) docs/passation/2026-11-22-chasse-bugs.md
  { id: 'mois-a-dater', date: '2026-11-22', titre: 'Argent : chaque mois dit ses ventes à dater', phrase: 'Un mois incomplet dit « au moins » et combien manquent.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (22 nov., ext. 5.435, choix 22 et 2 de Julien) docs/passation/2026-11-22-apres-finale-ext.md
  { id: 'sauvegarde-reglages', date: '2026-11-22', titre: 'Sauvegarde et restauration de tes réglages', phrase: 'Dans l’extension : un fichier, sans secret ; restaurer demande « Oui ».', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'sites-egalite', date: '2026-11-22', titre: 'Leboncoin et Vestiaire comme Vinted', phrase: 'En pause, hors ligne, offres, retours et messages dans la recherche.', tab: 'cat_msg', pour: 'tous', mode: 'tous' },
  // (22 nov., choix n° 33, 35 et 36 de Julien) docs/passation/2026-11-22-offres-photos-resume.md
  { id: 'offres-sans-reponse', date: '2026-11-22', titre: 'Les offres restées sans réponse', phrase: 'La plus ancienne d’abord, avec le prix et ton plancher.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'photo-en-double', date: '2026-11-22', titre: 'Même photo sur deux annonces', phrase: 'Annonces → « Photo en double » : la même paire en ligne deux fois ?', phraseArt: 'Annonces → « Photo en double » : le même article en ligne deux fois ?', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'resume-mois-email', date: '2026-11-22', titre: 'Le résumé du mois par e-mail', phrase: 'Le 1er : ventes, reçu, bénéfice, colis non retirés, URSSAF.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (22 nov., Julien : « j'ai fait 3 ventes mais pas que sur Leboncoin ») docs/passation/2026-11-22-integration-finale.md
  { id: 'annonces-vendues', date: '2026-11-22', titre: 'Annonces : toutes tes ventes, tous sites', phrase: 'Vendue montre aussi Vinted et eBay ; un filtre Site juste.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  // (21 nov., ux-reglages — Julien : Paramètres en liste, écrans vides, « Nouveau », « Bien démarrer ») docs/passation/2026-11-21-ux-reglages.md
  { id: 'ux-reglages', date: '2026-11-21', titre: 'Paramètres en liste, écrans vides plus clairs', phrase: 'Une seule apparence, des écrans vides qui disent quoi faire.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (21 nov., Julien : style « comme Vintex — 2e jet » pour toute l'app) docs/passation/2026-11-21-style-vintex.md
  { id: 'style-sobre', date: '2026-11-21', titre: 'Une app plus claire, plus dense', phrase: 'Textes plus petits, cartes fines, étiquettes de couleur, accent vert sapin.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (21 nov., choix 5 et 7 de Julien) docs/passation/2026-11-21-fiche-sites.md
  { id: 'fiche-sites', date: '2026-11-21', titre: 'La fiche dit où la paire est publiée', phrase: 'Une rangée par site, et « Publier » là où elle manque.', titreArt: 'La fiche dit où l’article est publié', phraseArt: 'Une rangée par site, et « Publier » là où il manque.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'serie-achats', date: '2026-11-21', titre: 'Relier tes achats arrivés, un par un', phrase: 'Dans Achats : la vente proposée, « Relier » ou « Passer ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 nov., Julien : « ça me propose des paires que je n'ai pas retirées », « ne compte pas quand je suis remboursé ») docs/passation/2026-11-21-relier-retires.md
  { id: 'relier-retires', date: '2026-11-21', titre: 'Relier : seulement les paires déjà chez toi', phrase: 'Au point relais : « Je l’ai retiré » d’abord. Remboursé : hors dépenses.', titreArt: 'Relier : seulement les articles déjà chez toi', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'non-retires', date: '2026-11-21', titre: 'Statistiques des colis non retirés', phrase: 'Combien, quel argent, quel transporteur, quel point.', tab: 'dashboard', pour: 'tous', mode: 'tous' },
  // (21 nov., Julien : « rends relier les achats à la vente / à l'annonce plus facile ») docs/passation/2026-11-21-relier-code.md
  { id: 'retrait-billet', date: '2026-11-21', titre: 'Le code de retrait, en billet compact', phrase: 'Photo de la paire, code en gros, QR à côté.', phraseArt: 'Photo de l’article, code en gros, QR à côté.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'relier-facile', date: '2026-11-21', titre: 'Relier : la meilleure proposition en tête', phrase: 'Un toucher puis « Oui » ; ou en série, vente après vente.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (21 nov., lot transp-depenses) docs/passation/2026-11-21-transp-depenses.md
  { id: 'depense-rapide', date: '2026-11-21', titre: '« + Dépense » en deux touchers', phrase: 'Montant, catégorie : c’est noté et déduit de ton bénéfice net.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'transporteurs-sites', date: '2026-11-21', titre: 'Transporteurs : Leboncoin, eBay et Vestiaire aussi', phrase: 'Les mêmes délais pour chaque site, le site de chaque colis.', tab: 'stats', pour: 'tous', mode: 'tous' },
  // (21 nov., choix n° 36 et 41 de Julien) docs/passation/2026-11-21-rentabilite.md
  { id: 'vends-mieux', date: '2026-11-21', titre: 'Ce que tu vends le mieux', phrase: 'Par modèle, marque, taille : marge, vitesse, et quoi racheter.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'cout-reel-vente', date: '2026-11-21', titre: 'Le coût réel de chaque vente', phrase: 'Commission, boost, emballage, port, achat : le net de la paire.', phraseArt: 'Commission, boost, emballage, port, achat : le net de l’article.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (21 nov., choix n° 12 et 15 de Julien) docs/passation/2026-11-21-prio-recherche.md
  { id: 'republier-priorite', date: '2026-11-21', titre: 'Les paires à republier en priorité, chaque jour', phrase: 'Classées avec leur raison ; coche, et l’atelier s’ouvre dans l’extension.', titreArt: 'Les articles à republier en priorité, chaque jour', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'recherche-partout', date: '2026-11-21', titre: 'La recherche tolère les fautes de frappe', phrase: 'Logo du site sur chaque résultat ; un N° reste exact.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (21 nov., choix 77 de Julien : « Suivi des retours ») docs/passation/2026-11-21-retours-suivi.md
  { id: 'retours-suivi', date: '2026-11-21', titre: 'Retours : le colis qui revient, suivi', phrase: 'Son n°, ses étapes, le code au point ; arrivé, remets-le en ligne.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.429, Julien : brouillons préparés, photos dans l'ordre, descriptions types, boost rentable, republier à la main) docs/passation/2026-11-21-ext-5429.md
  { id: 'brouillons-prepares', date: '2026-11-21', titre: 'Prépare tes fiches, dépose-les demain', phrase: '« Préparer » dans À publier, puis « Déposer N sur Vinted » dans l’extension.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'boost-rentable', date: '2026-11-21', titre: 'Le boost a-t-il servi ?', phrase: 'Vues pendant le boost contre la même durée avant, sur ta fiche.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'republier-maintenant', date: '2026-11-21', titre: 'Republier une annonce en un geste', phrase: '« Republier » sur l’annonce : l’avant / après, puis « Republier maintenant ».', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., Julien : « refonds toute l'application dans le style de Vintex ») docs/passation/2026-11-21-argent-vintex.md
  { id: 'argent-rangees', date: '2026-11-21', titre: 'Argent du mois, chaque montant en entier', phrase: 'Des rangées fines, les six mois chiffrés, un seul compteur de prix.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (21 nov., Julien sur ses captures iPhone de Ventes : vignettes trop petites, nom coupé, prix d'achat derrière « ⋯ ») docs/passation/2026-11-21-ventes-lisibles.md
  { id: 'ventes-lisibles', date: '2026-11-21', titre: 'Ventes : grandes photos, prix d’achat direct', phrase: 'Le nom entier ; « Relier » et le prix d’achat sur chaque vente.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.433, Julien, choix n° 97, 99, 101, 102 : « une seule file visible », « pause après celle-ci », réessayer intelligemment, apprendre les boutons) docs/passation/2026-11-21-ext-5433.md
  { id: 'ext-5433', date: '2026-11-21', titre: 'Une seule file d’actions, et la pause', phrase: 'Tout passe dans l’ordre ; réordonne, retire, ou mets en pause.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.430, Julien : traduire les messages étrangers ; « tu n'acceptes pas les comptes 1 étoile ») docs/passation/2026-11-21-ext-5430.md
  { id: 'ext-5430', date: '2026-11-21', titre: 'Traduction sur l’appareil, note des acheteurs', phrase: 'Messages étrangers traduits ; jamais d’offre acceptée seule d’un acheteur 1 étoile.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.421, Julien : réponses rapides sans IA, offre lot, relance des offres, « un agent autonome qui négocie par paliers ») docs/passation/2026-11-21-ext-5421.md
  { id: 'ext-5421', date: '2026-11-21', titre: 'Agent VRM, réponses rapides, lots, relances', phrase: 'Réponses prêtes, lots aux favoris, offres relancées, agent en essai.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.422, Julien : « des notifications sur mon téléphone », « programmer la republication ») docs/passation/2026-11-21-ext-5422.md
  { id: 'push-capte', date: '2026-11-21', titre: 'Ventes et offres sur ton téléphone', phrase: 'Dès que l’extension les capte, une fois, avec le geste à faire.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'repub-programmee', date: '2026-11-21', titre: 'Republier à l’heure que tu choisis', phrase: 'Dans l’atelier : « Programmer à … », annulable, jamais répété.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.423, Julien : « pour la modification qui est en place dans l'extension, tu peux faire l'avant / après et un meilleur processus visuel ») docs/passation/2026-11-21-ext-5423.md
  { id: 'ext-5423', date: '2026-11-21', titre: 'Avant / après de chaque modification', phrase: 'Relis ce qui change, suis chaque étape prouvée, puis le bilan.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.427, Julien : « le visuel doit être mieux que ça ») docs/passation/2026-11-21-ext-visuel.md
  { id: 'ext-5427-visuel', date: '2026-11-21', titre: 'Le panneau de l’extension, plus net', phrase: 'Textes plus petits, contours fins, N° discret, étapes lisibles au téléphone.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.432, Julien : choix A « changer le prix partout en un geste » et B « garde-fou sur le prix ») docs/passation/2026-11-21-ext-5432.md
  { id: 'ext-5432', date: '2026-11-21', titre: 'Le prix partout, et une garde', phrase: 'Un prix change sur chaque site ; un prix suspect demande ton oui.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.424, Julien, choix n° 45 : « il faut que ce soit parfait et irréprochable ») docs/passation/2026-11-21-ext-5424.md
  { id: 'ext-5424', date: '2026-11-21', titre: 'Publier aussi sur Leboncoin et Vestiaire', phrase: 'Depuis ton annonce Vinted : chaque champ vérifié, puis publié en un geste.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.425, Julien : « acheteurs qui ne finalisent pas, ou ne vont pas chercher le colis » ; tri des conversations) docs/passation/2026-11-21-ext-5425.md
  { id: 'ext-5425', date: '2026-11-21', titre: 'Relancer les acheteurs, trier les messages', phrase: 'Livré non confirmé, colis au relais : un message poli prêt.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.426, choix 49 de Julien : « c'est la force de l'app ») docs/passation/2026-11-21-ext-5426.md
  { id: 'retirer-partout', date: '2026-11-21', titre: 'Vendue sur un site, retirée partout', phrase: 'Masquée, mise en pause ou signalée sur les autres sites, réversible.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.419, Julien : « je veux un message pré-rempli », « les trois minutes d'attente », « sélectionner les commandes ») docs/passation/2026-11-21-ext-5419.md
  // (21 nov., ext. 5.428, choix 57-58-59 de Julien) docs/passation/2026-11-21-ext-5428.md
  { id: 'ext-5428', date: '2026-11-21', titre: 'En direct, courbe des annonces, masquées', phrase: 'Ce que fait l’extension, vues jour par jour, annonces masquées.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'ext-5420', date: '2026-11-21', titre: 'Favoris en 4 étapes, santé des comptes', phrase: 'Sélection, réduction, message, puis Lancer ; un seul PDF pour tes bordereaux.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'ext-5419', date: '2026-11-21', titre: 'Favoris : taux, message prêt, envoi immédiat', phrase: 'Choisis la réduction, relis le message ; Commandes : imprime la sélection.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., Julien : « les annonces sont moches » ; « quand un compte est ban je veux quand même voir ses annonces ») docs/passation/2026-11-21-annonces-dressing.md
  { id: 'annonces-dressing', date: '2026-11-21', titre: 'Annonces en grille photo, comme un dressing', phrase: 'Grille ou liste, au choix ; vues, favoris et jours sur chaque carte.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'annonces-compte-bloque', date: '2026-11-21', titre: 'Un compte bloqué garde ses annonces visibles', phrase: 'Segment « Bloqués » : ses dernières annonces connues, datées, hors des totaux.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (21 nov., onglets-menu, Julien : « réorganise les onglets » puis « garde les onglets ») docs/passation/2026-11-21-onglets-menu.md
  { id: 'onglets-menu', date: '2026-11-21', titre: 'Un Menu en tuiles sous ta photo', phrase: 'Stock, E-mails, l’extension, le thème et la langue en un toucher.', tab: 'menu', pour: 'tous', mode: 'tous' },
  // (21 nov., fluidité — Julien : « des écrans qui se superposent », vignettes grises au téléphone) docs/passation/2026-11-21-fluidite.md
  { id: 'photos-fluidite', date: '2026-11-21', titre: 'Photos partout et écrans sans saut', phrase: 'Annonces, Ventes, Achats montrent leurs photos au téléphone ; plus d’écran vide.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.417, Julien : « on n'a pas la possibilité de personnaliser, améliore ça ») docs/passation/2026-11-21-favoris-perso.md
  { id: 'favoris-perso', date: '2026-11-21', titre: 'Tes messages aux favoris, personnalisés', phrase: 'Versions, prénom, marque, taille, règles par heure ou prix, aperçu réel.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.416.0, Julien : « on ne fait plus les requêtes », « pour tous les sites ») docs/passation/2026-11-21-lbc-interface.md
  { id: 'lbc-interface', date: '2026-11-21', titre: 'Leboncoin : VRM agit par la page', phrase: 'Pause, suppression, prix, réponses : appris de ton geste, refait par la page.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.415.0, Julien : « au moment de la connexion ça doit s'améliorer ») docs/passation/2026-11-21-extension-connexion.md
  { id: 'connexion-extension', date: '2026-11-21', titre: 'Connecter l’extension : deux chemins clairs', phrase: 'Mot de passe dans l’extension, ou liaison par vrm.center.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.414, Julien : « elle ne doit pas se tromper […] on ne fait plus les requêtes ») docs/passation/2026-11-21-extension-interface.md
  { id: 'extension-interface', date: '2026-11-21', titre: 'L’extension clique et tape : plus aucune requête', phrase: 'Messages, offres, republication : tout passe par la page Vinted, vérifié.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.413.0, Julien : « je veux que ce soit dans ce style-là, surtout sur le téléphone ») docs/passation/2026-11-21-panneau-telephone.md
  { id: 'panneau-telephone', date: '2026-11-21', titre: 'Le panneau de l’extension sur iPhone', phrase: 'Cinq onglets en bas, rangées lisibles, titres complets, menus en feuille.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.412.0, Julien : « au moins lire les messages et écrire aux personnes ») docs/passation/2026-11-21-vestiaire-messages.md
  { id: 'vestiaire-ecrire', date: '2026-11-21', titre: 'Vestiaire : lire et répondre depuis l’extension', phrase: 'Le fil dans le panneau ; ton message tapé sur la page.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.411, Julien : « prévoir les colis à aller chercher pour chaque point relais ») docs/passation/2026-11-21-relais-prevision.md
  { id: 'relais-prevision', date: '2026-11-21', titre: 'À retirer : chaque point relais, ce qui arrive', phrase: 'Les colis arrivés et en route, rangés par point, avec leur date.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (21 nov., ext. 5.410.8, Julien : « je ne peux pas sélectionner les favoris », « l'onglet doit être bloqué », « pas d'offre en plus ») docs/passation/2026-11-21-favoris-corrections.md
  // (21 nov., lot journee-stats, Julien : « bénéfice dans Ma journée, brut et net » ; « beaucoup plus de statistiques ») docs/passation/2026-11-21-journee-stats.md
  // (21 nov., lot journee-stats, Julien : « fais les stats par transporteur, achat et vente »)
  { id: 'stats-transporteurs', date: '2026-11-21', titre: 'Statistiques par transporteur, ventes et achats', phrase: 'Délais de dépôt, de livraison et de retrait, sur dates lues.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'journee-stats', date: '2026-11-21', titre: 'Ma journée courte, bénéfice brut et net', phrase: 'Colis et chiffres en haut, le détail dans Statistiques.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'favoris-corriges', date: '2026-11-21', titre: 'Favoris : cases, offre et onglet bloqué', phrase: 'Une file annulée se renvoie ; l’offre part toujours ; l’onglet VRM est voilé.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (21 nov., ext. 5.410.7, Julien : « une liste pour les favoris comme pour les ventes » ; « ouvre un autre onglet pour travailler ») docs/passation/2026-11-21-favoris-tableau.md
  { id: 'favoris-tableau', date: '2026-11-21', titre: 'Les favoris en tableau, comme les commandes', phrase: 'Dans l’extension, page Favoris : cocher, envoyer, suivre chaque rangée.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (20 nov. soir, capture de Julien 22:29) docs/passation/2026-11-20-captcha-visible.md — ext. 5.410.5
  // (21 nov., ext. 5.410.6) fausse alerte « vérification » : les cadres reCAPTCHA invisibles de vinted.fr ne comptent plus
  { id: 'verif-visible', date: '2026-11-21', titre: 'Plus de fausse alerte de vérification', phrase: 'VRM ne parle de vérification que si Vinted l’affiche.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'verification-visible', date: '2026-11-20', titre: 'Envois par la page, vérification jamais cachée', phrase: 'Un onglet de travail VRM ; le panneau s’écarte devant une vérification.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (20 nov., « tout comme Bleam », la suite) docs/passation/2026-11-20-bleam-suite.md — ext. 5.410.4
  { id: 'bleam-apres-vente', date: '2026-11-20', titre: 'Après-vente, cycle de vie et stock auto', phrase: 'Dans l’extension, onglet Automatisations ; tout est éteint au départ.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'compte-personnel', date: '2026-11-20', titre: 'Un compte Vinted personnel, hors URSSAF', phrase: 'Comptes liés › Gérer : vente, achats ou personnel.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « 4 litiges avec 2 écritures différentes » ; « fais un beau logo pour relier ») src/natif/ecrans/RetoursVentes.jsx, celluleAchat.jsx
  { id: 'ventes-retours', date: '2026-11-20', titre: 'Retours rangés, relier en un toucher', phrase: 'Un groupe « Retours et litiges » ; les maillons relient la vente.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (20 nov. soir, Julien : « tu vas aussi enlever les onglets par plateforme, ça ne marche pas du tout ») docs/passation/2026-11-20-sans-selecteur.md
  { id: 'sans-selecteur', date: '2026-11-20', titre: 'Tous tes sites ensemble, sans onglets', phrase: 'Chaque ligne porte le logo de son site.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « trop long à charger », « les écrans de chargement sont atroces ») docs/passation/2026-11-20-instantane.md
  { id: 'affichage-instantane', date: '2026-11-20', titre: 'Chaque écran s’ouvre tout de suite', phrase: 'Ta dernière liste d’abord, datée, puis la mise à jour en place.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (20 nov. au soir, décision de Julien : « on fait absolument tout comme Bleam », ext. 5.410.3) docs/passation/2026-11-20-comme-bleam.md
  { id: 'repub-formulaire', date: '2026-11-20', titre: 'Republier par le formulaire de Vinted', phrase: 'Champ par champ, dans un onglet nommé.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'favoris-bleam', date: '2026-11-20', titre: 'Favoris : le message, puis l’offre', phrase: 'Message « lot » si on aime plusieurs articles ; offre jamais sous ton plancher.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien sur sa capture : « fais comme Vintex et comme l'extension avec les transporteurs ») src/natif/ecrans/Ventes.jsx (VentesBureau)
  // (20 nov., Julien : « trie du plus récent, des filtres, jamais un achat pas encore livré, il manque des paires ») docs/passation/2026-11-20-relier-achats.md
  { id: 'relier-achats', date: '2026-11-20', titre: 'Relier : toutes tes paires, plus récentes d’abord', phrase: 'Filtres plateforme, marque, taille ; seuls les achats reçus.', titreArt: 'Relier : tous tes articles, plus récents d’abord', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'achats-suivi', date: '2026-11-20', titre: 'Achats : n° de suivi en colonne', phrase: 'À l’ordinateur : touche pour copier, ↗ pour suivre.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ventes-tableau', date: '2026-11-20', titre: 'Ventes en tableau, transporteur en logo', phrase: 'À l’ordinateur : tri, statut, imprimer ; la vente s’ouvre à droite.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « tout le site doit être comme la fiche Paramètres, simple et minimaliste » ; « les mêmes dispositions sur toutes les plateformes ») docs/passation/2026-11-20-minimaliste.md
  { id: 'minimaliste', date: '2026-11-20', titre: 'Tout l’écran simple, comme Paramètres', phrase: 'Des groupes sobres ; Ventes pareil sur chaque site.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « Améliore le visuel, tu n'as pas respecté ce qu'on avait dit ») docs/passation/2026-11-20-argent-natif.md
  { id: 'argent-natif', date: '2026-11-20', titre: 'Argent plus clair, en cartes sobres', phrase: 'Le mois, ta déclaration et tes statistiques, sans rien de chargé.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (20 nov., ext. 5.410.2) docs/passation/2026-11-20-extension-5412.md — panneau qui reste ouvert, bordereau et livreur.
  { id: 'panneau-bordereau', date: '2026-11-20', titre: 'Imprime le bordereau depuis l’extension', phrase: 'Chaque vente dit son livreur, son suivi et sa date limite.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'panneau-reste-ouvert', date: '2026-11-20', titre: 'Le panneau de l’extension reste ouvert', phrase: 'Même page après une navigation : seul ton × le ferme.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « pour l'extension, tu fais pareil que Vintex ») docs/passation/2026-11-20-panneau-vintex.md
  { id: 'panneau-extension', date: '2026-11-20', titre: 'Le panneau de l’extension, en vrai tableau', phrase: 'Barre à gauche, articles et commandes en colonnes, automatisations côte à côte.', tab: 'extension', pour: 'tous', mode: 'tous' },
  // (20 nov., décision de Julien : « toute action doit être faite dans l'extension ») docs/passation/2026-11-20-actions-extension.md.
  { id: 'gestes-extension', date: '2026-11-20', titre: 'Tes gestes se font dans l’extension', phrase: 'Baisser, republier, répondre : VRM ouvre le panneau sur le site.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (20 nov., ext. 5.410) Republier copie l'annonce telle quelle et vérifie avant ; messages qui sautent ce qui serait refusé — docs/passation/2026-11-20-repub-messages-malins.md
  { id: 'repub-verifie-avant', date: '2026-11-20', titre: 'Republier vérifie chaque annonce avant de lancer', phrase: 'Copie exacte de l’annonce, taille corrigée seule, le reste demandé.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'favoris-sautes-dits', date: '2026-11-20', titre: 'Favoris : ce qui serait refusé est sauté', phrase: 'Vendus, sous ton prix mini, texte refusé : sautés, et dit au bilan.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « on reçoit quand une personne est intéressée sur Leboncoin ; pour Vestiaire trouve une solution ») docs/passation/2026-11-20-lbc-vc-interesses.md
  { id: 'lbc-interesses', date: '2026-11-20', titre: 'Leboncoin : qui t’a écrit, par annonce', phrase: 'Leur écrire depuis le panneau VRM, une personne à la fois.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'vc-date-baisse', date: '2026-11-20', titre: 'Vestiaire : date en ligne, baisse par règle', phrase: 'Lue chez Vestiaire, sinon « au moins » ; éteinte par défaut.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « on ne peut pas relier des annonces comme ça, on est obligé d'appuyer dessus ») src/natif/ecrans/PropositionLiaison.jsx
  { id: 'relier-depuis-liste', date: '2026-11-20', titre: 'Relie une annonce depuis la liste', phrase: 'Sa paire proposée sur la rangée : un toucher, annulable 10 s.', phraseArt: 'Son article proposé sur la rangée : un toucher, annulable 10 s.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (20 nov., Julien : « des boutons pas très beaux, pas fiables, améliore ça ») docs/passation/2026-11-20-boutons-natifs.md
  { id: 'boutons-natifs', date: '2026-11-20', titre: 'Des boutons nets et fiables partout', phrase: 'Un double toucher ne fait qu’un geste ; un bouton grisé dit pourquoi.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (20 nov., chantier « ce qui manque ») vues et favoris, stock au prix affiché, compte bloqué, Stock personnaliser.
  { id: 'vues-favoris', date: '2026-11-20', titre: 'Tes vues et favoris, chaque jour', phrase: 'Le total de tes annonces en ligne, et le gain du jour.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'stock-prix-affiche', date: '2026-11-20', titre: 'Ton stock au prix affiché', phrase: 'Une paire comptée une fois, même publiée sur plusieurs sites.', phraseArt: 'Un article compté une fois, même publié sur plusieurs sites.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'meuble-personnaliser', date: '2026-11-20', titre: 'Personnalise tes meubles, range la pièce', phrase: 'Style, couleur, cases, nom ; à la souris, glisse une paire.', phraseArt: 'Style, couleur, cases, nom ; à la souris, glisse un article.', tab: 'garage', pour: 'tous', mode: 'complet' },
  // (20 nov., Julien : « l'app lui donne son N°, te dit dans quelle case la ranger ») docs/passation/2026-11-20-arrivee-scan.md
  { id: 'arrivee-scan', date: '2026-11-20', titre: 'Un colis arrive : son N°, sa case', phrase: '« J’ai retiré » ou le scan : range-le en un toucher.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (20 nov., Julien : « un parcours de 5 minutes […] une démo […] Tout va bien ? qui dit exactement quoi faire ») docs/passation/2026-11-20-demarrage-store.md
  { id: 'bien-demarrer', date: '2026-11-20', titre: 'Bien démarrer en 5 minutes', phrase: 'Sites, extension, comptes, étiquetage, import : rouvrable depuis Paramètres.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'tout-va-bien-points', date: '2026-11-20', titre: 'Tout va bien ? dit quoi faire', phrase: 'Chaque point a son geste, le plus important d’abord.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « qu'il occupe toute la largeur de l'écran […] une animation quand je range ») docs/passation/2026-11-19-stock-etiquetage.md
  // (20 nov.) Colis à retirer : contenu d'abord, trajet, QR à droite, code gardé jusqu'à la fin prouvée — docs/passation/2026-11-20-retraits-visuel.md.
  { id: 'retraits-visuel', date: '2026-11-20', titre: 'Colis à retirer : contenu, trajet et QR', phrase: 'La paire en grand, son trajet daté, le QR à droite.', phraseArt: 'L’article en grand, son trajet daté, le QR à droite.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'stock-meubles', date: '2026-11-19', titre: 'Tes meubles dessinés, sur toute la largeur', phrase: '« Ranger » sur chaque article : il vole dans sa case.', tab: 'garage', pour: 'tous', mode: 'complet' },
  { id: 'methode-etiquetage', date: '2026-11-19', titre: 'Choisis ta méthode d’étiquetage', phrase: 'Qui numérote, lettre ou chiffres, étiquette écrite ou imprimée.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (19 nov., fiche directe) Un toucher ouvre la fiche, qui montre tout : faits, sites, gestes — docs/passation/2026-11-19-fiche-directe.md.
  { id: 'fiche-directe', date: '2026-11-19', titre: 'La fiche montre tout, d’un seul toucher', phrase: 'Prix, achat, bénéfice, sites, gestes : touche une valeur pour la changer.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « la liaison des articles entre les différentes applications […] irréprochable ») docs/passation/2026-11-19-liaison-sites-guidee.md
  { id: 'liaison-sites-guidee', date: '2026-11-19', titre: 'Relie tes annonces, photo contre photo', phrase: 'Leboncoin, eBay, Vestiaire : touche le bon article, annulable 10 s.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (19 nov. soir, NATIF.md §2 bis) docs/passation/2026-11-19-app-tableaux.md
  { id: 'app-tableaux', date: '2026-11-19', titre: 'Annonces, ventes, achats en tableaux de travail', phrase: 'Statut à compteurs, colonnes, tri, sélection ; et l’écran Automatisations.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « un agent 100 % autonome, sans IA » ; « c'est l'extension qui va publier ») docs/passation/2026-11-19-publier-agent.md
  { id: 'publier-agent', date: '2026-11-19', titre: 'Publier sur… : VRM remplit chaque site', phrase: 'Catégorie, marque, taille posées seules ; une question s’il doute.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « l'onglet e-mails est absolument catastrophique » ; « relier la boîte : beaucoup plus accompagné ») docs/passation/2026-11-19-emails-mail.md
  { id: 'emails-mail', date: '2026-11-19', titre: 'E-mails comme Mail, plein écran', phrase: 'Segments en haut, la liste en grand, l’e-mail lisible à côté.', tab: 'emails', pour: 'tous', mode: 'tous' },
  { id: 'relier-boite-guide', date: '2026-11-19', titre: 'Relier ta boîte, pas à pas', phrase: 'Gmail, Outlook, iCloud : une étape par écran, essai vérifié en direct.', tab: 'emails', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « reconnaître absolument tous les types de code de retrait », « je dois voir quand un nouveau QR ou colis est détecté ») docs/passation/2026-11-19-retraits-parfaits.md
  { id: 'retraits-parfaits', date: '2026-11-19', titre: 'Nouveau code de retrait : VRM te prévient', phrase: 'Consigne ou comptoir dit, colis retirés relus, codes de casier lus.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ventes-natif', date: '2026-11-19', titre: 'Ventes redessinées, tes colis cochés d’office', phrase: 'À envoyer, en route, terminées ; sur ordinateur, la vente s’ouvre à droite.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (19 nov., ext. 5.409) docs/passation/2026-11-19-extension-utile.md
  { id: 'negociation-paliers', date: '2026-11-19', titre: 'Contre-offres par paliers, jamais sous le plancher', phrase: 'Une offre trop basse reçoit une contre-offre, palier par palier.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'panneau-vinted', date: '2026-11-19', titre: 'Un grand panneau VRM sur Vinted', phrase: 'Messages, annonces, favoris, ventes : tout dans l’onglet Vinted.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'arrivee-capte', date: '2026-11-19', titre: 'Ce que l’extension a capté, à ton arrivée', phrase: 'Ventes, codes, messages : une feuille les dit, chacun mène à l’élément.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « je veux que ça demande pour mettre en suspens les annonces et que ça les remette ») docs/passation/2026-11-19-compte-bloque.md
  { id: 'compte-bloque', date: '2026-11-19', titre: 'Compte bloqué par Vinted : VRM te demande', phrase: 'Ses annonces en pause, remises seules quand Vinted le débloque.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « ça doit être rangé dans les onglets dédiés […] d'autres choses plus intéressantes pour cet onglet »)
  // src/aujourdhui/modele.js, src/designV2/aRegler.js — docs/passation/2026-11-19-aujourdhui-propre.md
  { id: 'aujourdhui-chiffres', date: '2026-11-19', titre: 'Aujourd’hui : tes chiffres d’abord', phrase: 'CA, bénéfice, ventes, panier : jour, semaine, mois. Le reste dans ses onglets.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (19 nov., photo du Mac de Julien : « Extension à installer » alors qu'elle vit dans un autre Chrome) docs/passation/2026-11-19-vite-et-sans-bug.md
  { id: 'page-extension', date: '2026-11-19', titre: 'Une page pour l’extension et tes comptes', phrase: 'Compte ouvert, ce que VRM peut faire, et pourquoi : en clair.', tab: 'extension', pour: 'tous', mode: 'tous' },
  { id: 'extension-ou-elle-est', date: '2026-11-19', titre: 'VRM dit où est ton extension', phrase: 'Installée ici mais muette, ou vivante dans un autre navigateur : dit.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « ça doit être automatique […] on ne doit pas avoir le bouton relier un achat ») docs/passation/2026-11-19-colis-achat-auto.md
  // (19 nov., capture iPhone : « À retirer · 15 » sous Leboncoin, aucun colis) src/retirerSite.js
  { id: 'retirer-filtre-site', date: '2026-11-19', titre: 'À retirer suit le site choisi', phrase: 'Sous Leboncoin, eBay ou Vestiaire : ses colis et ses nombres seulement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'colis-achat-auto', date: '2026-11-19', titre: 'Colis à retirer : ce qu’il y a dedans', phrase: 'L’achat s’affiche tout seul ; plus de « Relier l’achat ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 nov., Julien : « 2 oui ») src/prixAchatRecu.js — le montant du reçu d'un achat relié, jamais un lot, jamais sur une saisie.
  { id: 'prix-achat-recu', date: '2026-11-19', titre: 'Prix d’achat repris du reçu', phrase: 'Achat relié, reçu lu : le prix se pose seul (pas les lots).', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (19 nov., Julien : « trouve autre chose pour relier les achats, mettre les prix plancher […] pratique, pas chiant ») docs/passation/2026-11-19-completer-infos.md
  { id: 'completer-infos', date: '2026-11-19', titre: 'Compléter : une question à la fois', phrase: 'Prix d’achat, prix mini, N° : un toucher par réponse.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « c'est à l'extension de baisser les prix, c'est pas à moi ») src/PrixPartout.jsx, src/prixAttente.js, extension 5.409.
  // (19 nov., décisions de Julien « 1 oui, 3 oui ») src/reglesAuto.js, background.js regleBaisseTick / masquerAilleursTick, extension 5.409.
  { id: 'regles-auto', date: '2026-11-19', titre: 'Baisse automatique, et vendue ailleurs masquée', phrase: 'Changer le prix → « Baisser seul ». Vendue ailleurs : masquée sur Vinted.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'prix-sans-manuel', date: '2026-11-19', titre: 'Changer un prix : un seul geste', phrase: 'Tape le prix, « Appliquer » : l’extension baisse, ou ça part dès que possible.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « quelque chose de drastique, nouveau, totalement différent ») docs/passation/2026-11-19-natif-fondation.md
  { id: 'annonces-egalite', date: '2026-11-19', titre: 'Toutes tes annonces, tous sites, à égalité', phrase: 'Prix mini, acheté, N° pour Leboncoin, eBay et Vestiaire aussi.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'coque-native', date: '2026-11-19', titre: 'Une nouvelle barre, comme sur iPhone', phrase: 'Cinq onglets en bas ; le reste derrière ta photo.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (19 nov., Julien : « quelque chose de drastique, nouveau, totalement différent ») docs/design/NATIF.md, docs/passation/2026-11-19-lisible-partout.md
  //  — les entrées « VRM adopte le design de l’aperçu » et « Essaie le style Apple » (18 nov.) sont retirées : ces habillages et le réglage « Style » n'existent plus.
  { id: 'un-seul-design', date: '2026-11-19', titre: 'Un seul design, clair et lisible', phrase: 'Plus de réglage Style ni Ancien design : tout se lit.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « tout doit être parfait […] de annonce à brouillon et de brouillon à en ligne ») docs/passation/2026-11-17-republication-parfaite.md
  { id: 'republication-parfaite', date: '2026-11-17', titre: 'Republier : chaque étape visible, tout se reprend', phrase: 'Coffre, brouillon, supprimée, en ligne ; « Reprendre » finit une paire arrêtée.', phraseArt: 'Coffre, brouillon, supprimée, en ligne ; « Reprendre » finit un article arrêté.', tab: 'republier', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « il faut une liste avec les favoris pour pouvoir les sélectionner etc ») docs/passation/2026-11-17-extension-favoris-liste.md
  { id: 'extension-favoris-liste', date: '2026-11-17', titre: 'Tes favoris en liste, à cocher, sur Vinted', phrase: 'Installe la 5.407 : coche, relis le récapitulatif, puis confirme.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « pas échanger des messages dans mon app, mais sur Discord ») docs/passation/2026-11-17-carte-coucou.md
  { id: 'carte-coucou', date: '2026-11-17', titre: 'Sur la carte aussi, un coucou', phrase: 'Plus de messages dans VRM : on s’écrit sur Discord.', tab: 'communaute', pour: 'tous', mode: 'tous' },
  // (17 nov., chasse-bugs — Julien : « il y a 4 bordereaux de sélectionné ») docs/passation/2026-11-17-chasse-bugs.md
  { id: 'ventes-ligne-propre', date: '2026-11-17', titre: 'Les lignes de ventes ne se chevauchent plus', phrase: '« Prix d’achat ? » sur sa ligne, pseudo et état entiers.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'imprimer-compte-exact', date: '2026-11-17', titre: 'Imprimer compte ce qui est coché', phrase: 'Les retours cochés comptent ; les colis absents sont nommés.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'ecrans-en-haut', date: '2026-11-17', titre: 'Chaque écran s’ouvre en haut', phrase: 'Après « J’ai déclaré » ou un segment d’Argent, plus au milieu.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (17 nov., lot stock-rangement) docs/passation/2026-11-17-stock-rangement.md — dans le nouveau design (essai)
  { id: 'stock-ranger-seance', date: '2026-11-17', titre: 'Ranger le stock, un article à la fois', phrase: 'Nouveau design : la case proposée, un toucher, la suivante arrive.', tab: 'garage', pour: 'sneakers', mode: 'tous' },
  // (17 nov., Julien : « que les personnes puissent se faire coucou […] sur Discord ») docs/passation/2026-11-17-groupes-coucou.md
  { id: 'groupes-coucou', date: '2026-11-17', titre: 'Groupes en trois étapes, et le coucou', phrase: 'Photo, QR code, Discord ; un coucou, puis on s’écrit sur Discord.', tab: 'communaute', pour: 'tous', mode: 'tous' },
  // (17 nov., lot design-v2 — Julien : « Le + dégueulasse ») plus de disque dans la barre ; ses gestes à leur place
  { id: 'plus-de-disque', date: '2026-11-17', titre: 'Plus de « + » dans la barre', phrase: 'Scanner dans la recherche, Publier sur Annonces, Imprimer sur ta journée.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (17 nov., lot design-v2-argent) docs/passation/2026-11-17-design-v2-argent.md — dans l'essai du nouveau design
  { id: 'design-v2-argent', date: '2026-11-17', titre: 'Argent revu dans le nouveau design', phrase: 'Le reçu du mois en grand, six mois, chaque versement numéroté.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (17 nov., lot design-v2-ventes) docs/passation/2026-11-17-design-v2-ventes.md — Ventes dans le nouveau design (essai)
  { id: 'design-v2-ventes', date: '2026-11-17', titre: 'Ventes revue dans le nouveau design', phrase: 'Imprimer en haut, colis rangés par date limite, recherche avec scanner.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (17 nov., lot design-v2) docs/passation/2026-11-17-design-v2.md — l'essai, éteint par défaut
  { id: 'design-v2-essai', date: '2026-11-17', titre: 'Essaie le nouveau design', phrase: 'Paramètres → Apparence : Aujourd’hui, passes de retrait, un menu par plateforme.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (17 nov., lot design-v2-messages) docs/passation/2026-11-17-design-v2-messages.md — le nouveau design
  { id: 'design-v2-messages', date: '2026-11-17', titre: 'Messages et e-mails, nouveau design', phrase: 'Un compte par groupe, À traiter · Colis · Ventes · Achats.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (17 nov., lot tampon-qr) docs/passation/2026-11-17-tampon-qr.md
  { id: 'mention-juste-au-dessus', date: '2026-11-17', titre: '« Créé par vrm.center » collé au QR', phrase: 'Juste au-dessus du code, dans le sens de l’étiquette, chaque transporteur.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « Améliore les emails aussi ») docs/passation/2026-11-17-emails-beaux.md
  { id: 'emails-cinq-langues', date: '2026-11-17', titre: 'Les e-mails de VRM dans ta langue', phrase: 'Bilan, essai, sécurité : dans la langue choisie, partout lisibles.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « il faut être très très proche… je veux que ce soit instantané ») docs/passation/2026-11-17-scan-instantane.md
  { id: 'scan-instantane', date: '2026-11-17', titre: 'Le scanner lit de plus loin, aussitôt', phrase: 'Zoom 2×, lecture sans figer ; la fiche de la vente s’ouvre aussitôt.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « l'extension c'est de la merde… je veux que quand on fait une action sur vinted l'extension prenne tout le site ») docs/passation/2026-11-17-extension-carte-v2.md
  { id: 'extension-carte-v2', date: '2026-11-17', titre: 'L’extension refaite : claire, et plein écran pendant', phrase: 'Installe la 5.406 : messages aux favoris sans 10 min d’attente.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (17 nov., audit d'accessibilité WCAG 2.1 AA) docs/passation/2026-11-17-accessibilite.md
  { id: 'accessibilite-clavier', date: '2026-11-17', titre: 'Plus lisible, et tout au clavier', phrase: 'Focus visible partout, textes sur le bleu éclaircis, « Aller au contenu ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : un colis arrivé, deux lignes — envoi à deux transporteurs) docs/passation/2026-11-17-suivi-multi-transporteurs.md
  { id: 'colis-deux-transporteurs', date: '2026-11-17', titre: 'Un colis à deux transporteurs, une ligne', phrase: 'Les deux n° de suivi relient le colis à ton achat.', tab: 'retraits', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « on me laisse choisir autre chose que les articles achetés choisis par VRM ») docs/passation/2026-11-17-relier-tout-achat.md
  { id: 'relier-glisser-iphone', date: '2026-11-17', titre: 'Relier achats et ventes : défilement réparé', phrase: 'Une liste à la fois ; touche l’achat, puis la vente.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'relier-tout-achat', date: '2026-11-17', titre: 'Relier : choisis parmi tous tes achats', phrase: 'Un achat relié n’est plus proposé ; un lot, article par article.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 nov., Julien : « je veux qu'il y ait la taille […] à côté des articles achetés pour pouvoir relier ») docs/passation/2026-11-17-relier-taille.md
  { id: 'relier-taille', date: '2026-11-17', titre: 'La taille à côté de chaque achat', phrase: 'Pour relier : taille, état, vendeur ; « ✓ » si c’est la même.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (17 nov., lot scan-bordereau-vente) docs/passation/2026-11-17-scan-bordereau-vente.md
  { id: 'scan-bordereau-vente', date: '2026-11-17', titre: 'Scanne n’importe quel code du bordereau', phrase: 'Le grand code aussi : VRM ouvre la vente de cette étiquette.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (17 nov., Julien : « je dois rester appuyé sur l'achat […] on ne voit pas ce que j'ai sélectionné ») docs/passation/2026-11-17-relier-toucher.md
  { id: 'relier-toucher', date: '2026-11-17', titre: 'Relier un achat en deux touchers', phrase: 'Touche l’achat, puis la vente : le choix reste affiché en haut.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot scan-achat) docs/passation/2026-11-16-scan-achat.md
  { id: 'scan-achat', date: '2026-11-16', titre: 'Scanne un colis reçu : vois ce qu’il contient', phrase: 'Articles, prix payé, vendeur ; « Ranger » ou « Relier à un achat ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot tampons-parametres) docs/passation/2026-11-16-tampons-parametres.md
  { id: 'tampons-apercu', date: '2026-11-16', titre: 'Place ton N° avant d’imprimer', phrase: 'Chaque bordereau en vignette : glisse le tampon, puis Imprimer.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  { id: 'tampons-mention-qr', date: '2026-11-16', titre: '« Créé par vrm.center » au-dessus du QR', phrase: 'Visible même sous le scotch ; réglable dans Paramètres → Imprimante.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (16 nov., lot argent-mieux) docs/passation/2026-11-16-argent-mieux.md
  { id: 'argent-lisible', date: '2026-11-16', titre: 'Argent : tout se lit, clair ou sombre', phrase: 'Les ventes pas comptées tiennent en une ligne par raison.', tab: 'argent', pour: 'tous', mode: 'tous' },
  // (16 nov.) docs/passation/2026-11-16-design-restes.md
  { id: 'paire-monte-sites', date: '2026-11-16', titre: 'Leboncoin, eBay, Vestiaire : la paire monte', phrase: 'Touche une annonce : prix, jours, favoris et prix d’achat sur place.', titreArt: 'Leboncoin, eBay, Vestiaire : l’article monte', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (16 nov., lot extension-restes, extension 5.395) docs/passation/2026-11-16-extension-restes.md
  { id: 'fiche-numero-publier', date: '2026-11-16', titre: 'Son N° à côté de « Publier »', phrase: 'Ouvre Vinted depuis la fiche : l’annonce prend son N°.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (16 nov., lot serveur-robuste) docs/passation/2026-11-16-serveur-robuste.md — la page « nouveau mot de passe ».
  { id: 'mot-de-passe-lien-sur', date: '2026-11-16', titre: 'Mot de passe : un lien piégé n’ouvre rien', phrase: 'Un lien pas demandé ici demande d’abord l’adresse du compte.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'creer-vinted-studio', date: '2026-11-16', titre: 'Créer sur Vinted reprend tes photos du studio', phrase: 'Une fiche sans photo prend celles de son N°.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (16 nov., lot compta-donnees) docs/passation/2026-11-16-compta-donnees.md
  { id: 'partenaires-prorata', date: '2026-11-16', titre: 'Partenaires : remboursement partiel, commission au prorata', phrase: '1 € rendu sur 16,99 € : il reste 2,82 € dus.', tab: 'settings', pour: 'proprietaire', mode: 'tous' },
  { id: 'serie-facture-vrm', date: '2026-11-16', titre: 'Factures en série : envoyer avec VRM', phrase: 'Ta boîte pas connectée ? VRM les envoie, toi en copie.', tab: 'compta', pour: 'pro', mode: 'tous' },
  // (16 nov., lot stock-mieux) docs/passation/2026-11-16-stock-mieux.md
  { id: 'stock-plan-lisible', date: '2026-11-16', titre: 'Stock : le N° en grand sur chaque case', phrase: 'Les cases vides se taisent ; cherche un N°, sa case s’allume.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot transporteurs-suivi) docs/passation/2026-11-16-transporteurs-suivi.md
  { id: 'mondial-relay-ventes', date: '2026-11-16', titre: 'Tes colis Mondial Relay vendus sont suivis', phrase: 'Le code postal du point est lu sur ton étiquette.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., lot impression-retours) docs/passation/2026-11-16-impression-retours.md
  { id: 'impression-retours', date: '2026-11-16', titre: 'Tes retours s’impriment avec tes envois', phrase: 'Tamponnés RETOUR en grand, comptés à part des ventes.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., lot vitesse-lectures) docs/passation/2026-11-16-vitesse-lectures.md
  { id: 'veille-sites', date: '2026-11-16', titre: 'Leboncoin, Vestiaire, messages : à jour tout seuls', phrase: 'Ce que l’extension lit arrive sans recharger, même sur iPhone.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (16 nov., Julien : « Reprendre là où j'étais ») docs/passation/2026-11-16-reprendre-ou-jetais.md
  { id: 'reprendre-12h', date: '2026-11-16', titre: 'VRM rouvre là où tu étais', phrase: 'Même écran, même filtre, même position, jusqu’à 12 h après.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., lot ecrans-restes) docs/passation/2026-11-16-ecrans-restes.md
  { id: 'stock-importe-visible', date: '2026-11-16', titre: 'Ton stock importé se voit au Stock', phrase: 'Sous son N°, avec l’emplacement de ton fichier ; la loupe le trouve.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'fiche-date-limite', date: '2026-11-16', titre: 'La fiche dit avant quand poster', phrase: 'La date limite du bordereau, sinon l’estimation, comme Colis.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., lot abonnement-clair) docs/passation/2026-11-16-abonnement-clair.md
  { id: 'abonnement-rappel', date: '2026-11-16', titre: 'Un rappel 3 jours avant chaque prélèvement', phrase: 'Date et montant lus chez Stripe ; Gérer ou Résilier en un toucher.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (16 nov., ebay-a-traiter) docs/passation/2026-11-16-ebay-a-traiter.md
  { id: 'ebay-a-traiter', date: '2026-11-16', titre: 'eBay À traiter : tâches et retours relus', phrase: 'Aucun retour s’écrit « aucun » ; un refus mène à la reconnexion.', tab: 'ebay_agent', pour: 'tous', mode: 'tous' },
  // (16 nov., Julien : « irréprochable, on ne peut pas se faire bloquer ») docs/passation/2026-11-16-favoris-offres-irreprochable.md
  { id: 'favoris-irreprochable', date: '2026-11-16', titre: 'Favoris et offres : encore plus prudents', phrase: 'Offre relue juste avant ; jamais deux fois le même texte.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  // (16 nov., captures iPhone de Julien) docs/passation/2026-11-16-ventes-clair.md
  // (16 nov., Julien : « comme quand on reste appuyé sur une app sur iPhone ») docs/passation/2026-11-16-relier-glisser.md
  { id: 'relier-glisser', date: '2026-11-16', titre: 'Relier un achat en le glissant', phrase: 'Reste appuyé sur l’achat, pose-le sur la vente ou l’annonce.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ventes-clair', date: '2026-11-16', titre: 'Ventes plus clair : la liste tout de suite', phrase: 'Les infos sont rangées dans « À regarder » ; une vente, trois lignes.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., confiance-clients) docs/passation/2026-11-16-confiance-clients.md
  { id: 'calendrier-fiscal', date: '2026-11-16', titre: 'Tes échéances fiscales de l’année', phrase: 'URSSAF, CFE, déclaration de revenus : rappel la veille.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (16 nov., Julien : « La personnalisation doit être plus simple. ») docs/passation/2026-11-16-personnalisation-simple.md
  { id: 'personnalisation-simple', date: '2026-11-16', titre: '« Modifier ma journée » plus simple', phrase: 'Un interrupteur pour cacher, ↑ ↓ ou glisser pour ranger.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (16 nov., lot retirer-case-compact) docs/passation/2026-11-16-retirer-case-compact.md
  { id: 'stock-case-allumee', date: '2026-11-16', titre: 'Stock : la case vendue reste allumée', phrase: 'Touche-la quand l’article est sorti ; « Annuler » la remet.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., bancs-rouges-a) docs/passation/2026-11-16-bancs-rouges-a.md
  // (16 nov., Julien : « la liaison pour relier l'achat beaucoup plus fiable ») docs/passation/2026-11-16-relier-fiable.md
  { id: 'fiche-delier-recu', date: '2026-11-16', titre: 'Fiche : délier un achat, ouvrir son reçu', phrase: 'À côté de « Achetée » : « Reçu » et « Délier », confirmé.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'relier-fiable', date: '2026-11-16', titre: 'Relier un achat : seulement les propositions sûres', phrase: 'Même taille, même couleur, un seul achat ; le reste dans « Autres pistes ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot vente-email-absente) docs/passation/2026-11-16-vente-email-absente.md
  { id: 'vente-email-particulier', date: '2026-11-16', titre: 'Une vente vue par e-mail est dans Ventes', phrase: 'Même sur un compte particulier, avant que l’extension la lise.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'fiche-porte-achat', date: '2026-11-16', titre: 'Le « ? » d’« Achetée » ouvre la saisie', phrase: 'Et « Déplacer » est sous ⋯, sans « Tout voir ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (16 nov., lot achats-qr) docs/passation/2026-11-16-achats-qr.md
  { id: 'achats-qr', date: '2026-11-16', titre: 'À retirer : le QR en un toucher', phrase: 'Bouton QR visible, jours justes, achat relié par ton clic.', tab: 'retraits', pour: 'tous', mode: 'tous' },
  // (16 nov., Julien : « j'ai demandé un retour […] ne me la propose pas ») docs/passation/2026-11-16-achats-retour.md
  { id: 'relier-sans-retour', date: '2026-11-16', titre: 'Un achat renvoyé n’est plus proposé', phrase: 'Retour, litige ou remboursement : il reste dans Retours, pas dans « Relier ».', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot barre-achats — Julien : « ajoute les Achats dans la barre » ; « je ne veux pas qu'on puisse glisser
  // entre les onglets ») docs/passation/2026-11-16-barre-achats.md
  { id: 'barre-achats', date: '2026-11-16', titre: 'Achats a son onglet dans la barre', phrase: 'Et glisser du doigt ne change plus d’onglet.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (16 nov., lot doublons-meme-compte) docs/passation/2026-11-16-doublons-meme-compte.md
  { id: 'doublons-meme-compte', date: '2026-11-16', titre: 'Deux annonces d’un compte, un article', phrase: 'Même photo sur un compte : dit avant la double vente.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (16 nov., lot ventes-selection) docs/passation/2026-11-16-ventes-selection.md
  { id: 'selection-visible', date: '2026-11-16', titre: 'Sélection : seulement les lignes affichées', phrase: '« Tout sélectionner » prend ce que tu vois, rien de caché.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (16 nov., stabilite-iphone — « l'app bug un peu » sur iPhone) docs/passation/2026-11-16-stabilite-iphone.md
  { id: 'iphone-fluide', date: '2026-11-16', titre: 'Ventes plus fluide sur iPhone', phrase: 'La barre du bas se lit ; eBay « À traiter » aussi.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'captures-16nov', date: '2026-11-16', titre: 'Ma journée : chaque doute une fois', phrase: '« Colis à vérifier » dit quoi faire ; la fiche d’un colis sans doublon.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., maquettes validées : « tout est parfait ») docs/passation/2026-11-15-refonte-ventes.md
  // (16 nov., lot plateformes-restes) docs/passation/2026-11-16-plateformes-restes.md
  { id: 'douchette-ebay-lbc', date: '2026-11-16', titre: 'La douchette reconnaît eBay et Leboncoin', phrase: 'N° de commande, SKU VRM ou bordereau Mondial Relay : la vente s’ouvre.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // l'article, l'écart écrit à côté) docs/passation/2026-11-16-argent-mieux.md
  { id: 'deux-prix-comptees', date: '2026-11-16', titre: 'Ventes Pro à deux prix : comptées', phrase: 'Au prix de l’article ; l’écart est écrit à côté.', tab: 'argent', pour: 'pro', mode: 'tous' },
  { id: 'relier-achats-sites', date: '2026-11-16', titre: 'Relie un achat Leboncoin ou Vestiaire', phrase: 'Ils sont dans la feuille « Relier un achat », avec les achats Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'facture-ebay-lot', date: '2026-11-16', titre: 'Facture d’une commande eBay à plusieurs articles', phrase: 'Une facture, une ligne par article.', tab: 'compta', pour: 'pro', mode: 'tous' },
  { id: 'ventes-verre', date: '2026-11-15', titre: 'Ventes : colis cochés, place dans le stock', phrase: 'Chaque colis dit où est le carton ; imprime les cochés.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'achats-code-comptoir', date: '2026-11-15', titre: 'Le code de retrait en grand au comptoir', phrase: 'Un chiffre par case, « Je l’ai retiré » juste dessous.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 nov., Julien choisit la direction D « fiche produit ») docs/passation/2026-11-15-fiche-d.md
  { id: 'fiche-d', date: '2026-11-15', titre: 'La fiche d’un article tient en un écran', phrase: 'La photo, son état, la seule chose à faire ; le reste derrière ⋯.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., maquettes validées : « tout est parfait sauf étagères ») docs/passation/2026-11-15-ecrans-verre-2.md
  { id: 'ecrans-verre-2', date: '2026-11-15', titre: 'Argent, Messages, Paramètres : le verre aussi', phrase: 'Le mois en trois chiffres, tes messages par compte, des tuiles.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (15 nov., refonte-journee) docs/passation/2026-11-15-refonte-journee.md — la maquette validée par Julien.
  { id: 'paire-a-sortir', date: '2026-11-15', titre: 'Une vente tombe : VRM montre le carton', phrase: 'Le meuble, la case allumée, puis « Je l’ai sortie ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'journee-verre', date: '2026-11-15', titre: 'Ma journée refaite comme la maquette', phrase: 'Le mois en un verre, les colis avec N°, codes, messages.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'annonces-verre', date: '2026-11-15', titre: 'Annonces : la liste d’abord, chaque rangée claire', phrase: 'Photo, N°, sites et compte, prix ; celles à baisser en ambre.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « Le transporteur inconnu n'est pas possible ») docs/passation/2026-11-15-transporteur-connu.md
  { id: 'transporteur-connu', date: '2026-11-15', titre: 'À envoyer : chaque colis a son transporteur', phrase: 'Lu sur l’étiquette ; sinon VRM dit quel compte ouvrir.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « Enlève ça, on range une ANNONCE, pas un achat ») docs/passation/2026-11-15-pas-ranger-achat.md
  { id: 'pas-ranger-achat', date: '2026-11-15', titre: 'Plus de rangement proposé sur un achat', phrase: 'Tu ranges l’article au Stock : une case à lui, jamais la même.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 nov., Julien : « vas-y fais tout ») docs/passation/2026-11-15-atelier-arrivee.md — quatre lots.
  { id: 'atelier-arrivee', date: '2026-11-15', titre: 'Achat retiré : de la boîte à en ligne', phrase: 'N°, case, photos, prix payé, fiche, publication : une étape après l’autre.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'historique-complet', date: '2026-11-15', titre: 'Toute l’histoire d’un article, datée', phrase: 'Achat, baisses, offres, masquages, vente, retour : sur sa fiche.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'note-conversation', date: '2026-11-15', titre: 'Ta note, à côté de la conversation', phrase: 'Écrite ou dictée, elle suit l’article jusqu’au message de l’acheteur.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'taille-texte', date: '2026-11-15', titre: 'Taille du texte réglable', phrase: 'Quatre tailles dans Paramètres, toute l’app suit.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., lot fiabilite-auto) docs/passation/2026-11-15-fiabilite-auto.md — VRM se vérifie chaque nuit.
  { id: 'fiabilite-auto', date: '2026-11-15', titre: 'VRM se vérifie seul chaque nuit', phrase: 'Un écart ? Il est dans Tout va bien, avec le geste.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., vendre plus) docs/passation/2026-11-15-vendre-plus.md — baisse conseillée, relance des favoris, loupe.
  { id: 'baisses-conseillees', date: '2026-11-15', titre: 'Baisses conseillées pour les annonces qui dorment', phrase: 'Baisser ou garder, la raison, ton plancher ; tu appliques.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'relance-favoris', date: '2026-11-15', titre: 'Relancer les favoris au bon moment', phrase: 'Des gens l’aiment, rien depuis 7 jours : une offre, ton clic.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'loupe-stock-retours', date: '2026-11-15', titre: 'La loupe trouve le stock et les retours', phrase: 'Un lieu de rangement, un suivi de retour : tout se trouve.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., lot argent-plus) docs/passation/2026-11-15-argent-plus.md — bilan de fin de mois, seuils, bénéfice, sauvegarde.
  { id: 'bilan-fin-mois', date: '2026-11-15', titre: 'Ton bilan du mois, le 1er', phrase: 'Vendu, reçu, URSSAF, qui dorment : en notification, PDF et tableur.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'alertes-seuils', date: '2026-11-15', titre: 'Prévenu à 80 % de tes seuils', phrase: 'Plafond micro, TVA, DAC7 : une alerte, une phrase sourcée.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'benefice-article', date: '2026-11-15', titre: 'Le vrai bénéfice de chaque article', phrase: 'Frais du site et frais notés déduits, le manque nommé.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'sauvegarde-toutes-donnees', date: '2026-11-15', titre: 'Télécharger toutes tes données en un zip', phrase: 'Tableaux, données par catégorie et bordereaux, faits dans ton navigateur.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « Je veux que ce soit parfait et irréprochable ») docs/passation/2026-11-15-retour-parfait.md
  { id: 'retour-parfait', date: '2026-11-15', titre: 'Retours : chaque étape jusqu’au remboursement', phrase: 'Imprime depuis l’iPhone ; VRM te rappelle la veille de la date.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 nov., Julien : « vas-y fais tout ») docs/passation/2026-11-15-securite-ventes.md — trois lignes, trois écrans.
  { id: 'alerte-arnaque-langues', date: '2026-11-15', titre: 'Alerte arnaque dans tes messages, cinq langues', phrase: 'Une phrase dit le risque et quoi faire, rien n’est envoyé.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'ou-vendre-fiche', date: '2026-11-15', titre: 'Où vendre ? Ce que tu touches par site', phrase: 'Sur la fiche, frais déduits, le meilleur mis en avant.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'objectif-anneau', date: '2026-11-15', titre: 'Ton objectif du mois en anneau', phrase: 'Ma journée dit ce qui reste et le rythme par jour.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « Améliore le parcours », « un onglet admin », « Signaler un problème qui t'arrive vraiment ») docs/passation/2026-11-15-parcours-nouveau.md
  { id: 'parcours-nouveau', date: '2026-11-15', titre: 'Signaler un problème : la réponse arrive ici', phrase: 'Reçu, puis la réponse dans Paramètres → Mes signalements.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « pratique et compréhensible ») docs/passation/2026-11-15-parametres.md
  { id: 'parametres-categories', date: '2026-11-15', titre: 'Paramètres rangés en dix catégories', phrase: 'Cherche « papier » ou « URSSAF » : le bon réglage s’ouvre.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., eBay complet 3) docs/passation/2026-11-15-ebay-complet.md — les gestes (2e tour).
  { id: 'ebay-gestes', date: '2026-11-15', titre: 'eBay : compléter une annonce en un toucher', phrase: 'Pourquoi elle ne se voit pas, et le geste qui corrige.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (15 nov., eBay complet 2) docs/passation/2026-11-15-ebay-complet.md — Tableau, Argent, Trafic, Santé.
  { id: 'ebay-tableau', date: '2026-11-15', titre: 'eBay : tableau, versements, trafic et santé', phrase: 'Frais réels, annonces qui ne se voient pas, litiges : tout ici.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « J'aime la 9 ») docs/passation/2026-11-15-verre-extension-site.md — carte, fenêtre, site.
  { id: 'verre-extension-site', date: '2026-11-15', titre: 'Extension et site en verre dépoli', phrase: 'La carte du logo et vrm.center : bleu profond, plaques de verre.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.388, Julien : « que ça soit parfaitement fiable ») docs/passation/2026-11-15-meme-photo-sure.md
  { id: 'meme-photo-sure', date: '2026-11-15', titre: 'Même photo : « sûr » ou « à vérifier »', phrase: 'Deux mesures différentes doivent dire la même photo pour « sûr ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.390) Julien : « Enlève les 1741 ventes à dater » — l'extension les récupère, aucun geste.
  { id: 'versements-auto', date: '2026-11-15', titre: 'Dates de versement : l’extension s’en occupe', phrase: 'Plus rien à dater toi-même : une ligne dit où elle en est.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « tu scannes le code-barres d'un colis… VRM ouvre directement la bonne vente ») docs/passation/2026-11-15-scanner-colis.md
  { id: 'scanner-retrouver', date: '2026-11-15', titre: 'Scanne un colis : VRM ouvre sa vente', phrase: 'Code-barres du colis ou du bordereau : la bonne vente, le bon achat.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « J'aime la 9 ») docs/passation/2026-11-15-verre-depoli.md — le thème « Verre dépoli ».
  { id: 'verre-depoli', date: '2026-11-15', titre: 'Nouveau thème : verre dépoli sur bleu profond', phrase: 'Le chiffre du jour en blanc, tout se lit sur le verre.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., lot deux-comptes) docs/passation/2026-11-15-deux-comptes-favoris.md — la même paire sur deux comptes Vinted.
  { id: 'deux-comptes', date: '2026-11-15', titre: 'Une paire en vente sur deux comptes', phrase: 'VRM la montre côte à côte : tu retires l’une sur Vinted.', titreArt: 'Un article en vente sur deux comptes', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., lot favoris-sites, extension 5.392) — une offre aux personnes qui ont aimé, sur Vestiaire.
  { id: 'vestiaire-aimes', date: '2026-11-15', titre: 'Vestiaire : une offre à ceux qui aiment', phrase: 'Messages → Vestiaire : une offre par personne, sur ton toucher.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « imagine que la personne publie sur l'app Vinted… ») docs/passation/2026-11-15-numeros-masquees.md
  { id: 'republiee-telephone', date: '2026-11-15', titre: 'Republiée dans l’app Vinted ? Ton N° suit', phrase: 'Même photo : VRM te demande avant de donner un N°.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien) docs/passation/2026-11-15-numeros-nouvelles.md — les annonces publiées hors de VRM.
  { id: 'numeros-nouvelles-annonces', date: '2026-11-15', titre: 'Tes nouvelles annonces reçoivent leur N°', phrase: 'VRM numérote et te le dit, ou te demande le N°.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « améliore la liaison entre les achats et les articles ») docs/passation/2026-11-15-achats-liaison.md
  { id: 'achats-liaison', date: '2026-11-15', titre: 'Achat et article côte à côte, vendus compris', phrase: 'Pourquoi, taille, couleur, retrait ; valide les très probables d’un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « l'app bug quand je l'ouvre, améliore l'onglet de chargement ») docs/passation/2026-11-15-ouverture.md
  { id: 'ouverture-verre', date: '2026-11-15', titre: 'Ouverture en verre, sans écran d’erreur', phrase: 'Après une mise à jour, la nouvelle version s’ouvre directement.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « tu supprimes les bordereaux lorsque la vente est finalisée et que on a reçu l'argent ») docs/passation/2026-11-15-purge-bordereaux.md
  { id: 'bordereaux-apres-versement', date: '2026-11-15', titre: 'Bordereaux allégés après le versement', phrase: 'Vente finalisée, argent reçu, aucun retour : le PDF part, l’historique reste.', tab: 'colis', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « c'est moche et il y a des bugs ») docs/passation/2026-11-15-annonces-achats.md
  { id: 'annonces-achats-cartes', date: '2026-11-15', titre: 'Prix d’achat : cartes nettes, recherche lisible', phrase: 'Une suggestion, Relier en un toucher ; la recherche ne se mélange plus.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « tout doit être beaucoup mieux, accompagné, même la publication tout court ») docs/passation/2026-11-15-republier-main.md
  { id: 'republier-main-guide', date: '2026-11-15', titre: 'Republier à la main, pas à pas', phrase: 'Photos dans ta galerie d’un toucher, puis Vinted guidé étape par étape.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « tout doit être parfait », « enlève les écritures ») docs/passation/2026-11-15-finition-ecrans.md
  { id: 'finition-ecrans', date: '2026-11-15', titre: 'Chaque écran repassé : rien ne déborde', phrase: 'Moins de phrases, plus rien de coupé, des cibles au doigt.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « le retrait sur Leboncoin… hyper intuitif, accompagné ») docs/passation/2026-11-15-retrait-ailleurs.md
  { id: 'retrait-ailleurs', date: '2026-11-15', titre: 'Vendue ? Retire-la ailleurs en un toucher', phrase: 'En tête de Ma journée : un bouton par site, VRM suit tout.', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov.) docs/passation/2026-11-15-argent-attente.md — l'écran « Argent à venir ».
  { id: 'argent-a-venir-etapes', date: '2026-11-15', titre: 'L’argent à venir, étape par étape', phrase: 'Touche « À venir » : par étape, par site, par compte.', tab: 'cat_ventes', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « le nombre de cases que l'on veut, des couleurs, la règle des piles ») docs/passation/2026-11-15-stock-etageres.md
  { id: 'stock-etageres', date: '2026-11-15', titre: 'Ton stock en étagères colorées et piles', phrase: 'Autant de cases que tu veux ; une pile se tasse toute seule.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 nov., extension 5.383) Ventes Vestiaire : l'état le plus frais gagne, l'état en mots, le prix de vente.
  { id: 'vestiaire-ventes-justes', date: '2026-11-15', titre: 'Ventes Vestiaire : le vrai état, le vrai prix', phrase: 'Expédiée, en livraison, payée : plus de code ni de faux retard.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.384, Julien : « vraiment exactement la même photo ») docs/passation/2026-11-15-meme-photo.md
  { id: 'meme-photo', date: '2026-11-15', titre: 'Même photo qu’une paire Vinted : relier', phrase: 'Leboncoin, eBay, Vestiaire : la même photo est reconnue, tu relies.', titreArt: 'Même photo qu’un article Vinted : relier', tab: 'journee', pour: 'tous', mode: 'tous' },
  // (15 nov., lot retours) docs/passation/2026-11-15-retours.md — « À renvoyer » : une carte par retour d'achat.
  { id: 'retours-a-renvoyer', date: '2026-11-15', titre: 'Retours : bordereau, date et heure, une carte', phrase: 'En tête de Ma journée : imprime, dépose, suis le remboursement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  // (15 nov., Julien : « fais de plus belles notifications ») docs/passation/2026-11-15-notifications-belles.md
  { id: 'notifications-belles', date: '2026-11-15', titre: 'Des notifications courtes, la paire nommée', phrase: 'Dates en clair, sans pseudo d’acheteur, le toucher ouvre le bon écran.', titreArt: 'Des notifications courtes, l’article nommé', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.381) docs/passation/2026-11-15-publier-partout-categories.md — src/correspondances.js
  { id: 'publier-partout-categories', date: '2026-11-15', titre: 'Publier partout : la bonne catégorie sur chaque site', phrase: 'Catégorie Vinted traduite pour Leboncoin, Vestiaire, eBay ; sinon VRM demande.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.380, captures de Julien) La carte du logo sur vinted.fr : docs/passation/2026-11-15-carte-extension.md
  { id: 'carte-extension-studio', date: '2026-11-15', titre: 'La carte VRM sur Vinted, refaite', phrase: 'Favoris en liste, ventes sans tiret, liens qui marchent, bleu clair.', tab: 'messages', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.379, Julien sur Orion iPhone : « Leboncoin marche pas ») docs/passation/2026-11-15-lbc-orion.md
  { id: 'lbc-orion-de-cote', date: '2026-11-15', titre: 'Leboncoin vide sur iPhone : VRM s’écarte', phrase: 'Page vide ? VRM se met de côté et le dit.', tab: 'settings', pour: 'tous', mode: 'tous' },
  // (15 nov., extension 5.378) Dates de versement : relevé vérifié avant de dater, délai en heures de Vinted ouvert.
  { id: 'versements-releve-verifie', date: '2026-11-15', titre: 'Dates de versement : relevé vérifié, délai honnête', phrase: 'Le relevé ne date rien avant cinq accords ; délai en heures.', tab: 'compta', pour: 'tous', mode: 'tous' },
  // (15 nov., Julien : « horriblement moche », « ne mets pas paires, tu mets annonces ») docs/passation/2026-11-15-annonces-propre.md
  { id: 'annonces-propre', date: '2026-11-15', titre: 'Annonces : logos nets, nombre par site', phrase: '« Paires » devient « Annonces » ; Relier à Vinted tient dans la ligne.', phraseArt: '« Articles » devient « Annonces » ; Relier à Vinted tient dans la ligne.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (14 nov., décision de Julien) Studio bleu clair : la fondation (coque, barre, disque, quatre formes de bouton).
  { id: 'studio-bleu-clair', date: '2026-11-14', titre: 'VRM en bleu clair, un disque en bas', phrase: 'Touche le « + » : chercher, scanner, publier, imprimer.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'studio-paires', date: '2026-11-14', titre: 'Tes paires : touche-en une, elle monte', phrase: 'Liste en rangées, prix, acheté, jours, favoris ; Baisser ou Republier.', titreArt: 'Tes articles : touche-en un, il monte', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'studio-ventes', date: '2026-11-14', titre: 'À expédier : un chiffre, un bouton Imprimer', phrase: 'Tuiles pour filtrer, À retirer en tête d’Achats avec ses codes.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'studio-argent-messages-reglages', date: '2026-11-14', titre: 'Argent, Messages et Paramètres en bleu clair', phrase: 'Grands chiffres posés, quatre formes de bouton, rien n’a disparu.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'imprimer-un-toucher', date: '2026-11-14', titre: 'Imprimer en un toucher', phrase: 'Le PDF tamponné s’ouvre tout de suite ; le tampon se corrige après.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  // (14 nov., 160) src/ideesArgent/ — la vente en main propre
  { id: 'vente-main-propre', date: '2026-11-14', titre: 'Vente en main propre en deux touchers', phrase: 'Le N°, le prix : sortie du stock, comptée dans ton CA.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  // (14 nov., soir — « je n'ai plus les retraits d'achat ») « À retirer » ouvert en tête d'Achats dès qu'un colis attend.
  { id: 'retraits-achats-en-tete', date: '2026-11-14', titre: 'Tes colis à retirer, en tête d’Achats', phrase: 'Ouverts dès qu’un colis attend, avec ses codes.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'studio-journee', date: '2026-11-14', titre: 'Ma journée en tuiles, sous la lumière', phrase: 'Chaque tuile porte son geste ; touche-la, elle se déplie.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'accompagnement', date: '2026-11-14', titre: 'Chaque geste dit ce qu’il fait', phrase: 'Avant, pendant, après ; et si ça bloque, pourquoi et quoi faire.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  // (14 nov., idées 154, 157, 158) docs/passation/2026-11-14-idees-paires.md
  { id: 'ligne-de-temps-paire', date: '2026-11-14', titre: 'L’histoire d’une paire, dans l’ordre', phrase: 'Achetée, publiée, baissée, vendue, livrée : chaque date avec sa preuve.', titreArt: 'L’histoire d’un article, dans l’ordre', phraseArt: 'Acheté, publié, baissé, vendu, livré : chaque date avec sa preuve.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'dupliquer-autre-taille', date: '2026-11-14', titre: 'Dupliquer une annonce dans une autre taille', phrase: 'Mêmes textes, nouvelle taille, N° neuf ; puis Créer sur Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (14 nov., extension 5.377) « L'extension a capté » et la carte du logo en trois onglets.
  { id: 'extension-capte', date: '2026-11-14', titre: 'L’extension dit ce qu’elle vient de capter', phrase: 'Un petit message près du logo VRM : ventes, bordereaux, messages captés.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'carte-favoris-annonces-ventes', date: '2026-11-14', titre: 'Favoris, annonces, ventes dans la carte VRM', phrase: 'Le compte connecté d’abord ; les autres floutés, sans action possible.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  { id: 'exemple-impossible-a-confondre', date: '2026-11-14', titre: 'Exemple avec photos, impossible à confondre', phrase: 'Vraies photos de paires, bandeau et cadre « Exemple » partout.', phraseArt: 'Vraies photos d’articles, bandeau et cadre « Exemple » partout.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'refonte-listes', date: '2026-11-14', titre: 'Annonces et Ventes : la liste d’abord', phrase: 'Chiffres en une bande, compte en menu, alertes dans « À faire ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  // (14 nov., lot colis-plus : propositions 96 à 101, puis l'impression guidée)
  { id: 'impression-guidee', date: '2026-11-14', titre: 'Tout imprimer, guidé pas à pas', phrase: 'Ton imprimante, le tampon de chaque bordereau, puis « Tout est sorti ? ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'colis-format-modele', date: '2026-11-14', titre: 'Le bon carton proposé pour chaque modèle', phrase: 'Ton dernier choix pour ce modèle revient ; tu le prends d’un toucher.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'colis-fournitures', date: '2026-11-14', titre: 'Scotch et cartons décomptés à chaque colis', phrase: 'Alerte au seuil que tu choisis, avant d’en manquer.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'bordereaux-4-par-page', date: '2026-11-14', titre: '4 bordereaux par feuille A4', phrase: 'Sans imprimante thermique : dans l’ordre, avec un trait de coupe.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'douchette-ordinateur', date: '2026-11-14', titre: 'Bipe un bordereau, la vente s’ouvre', phrase: 'Une douchette USB ou Bluetooth sur ordinateur suffit.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'mains-libres-emballage', date: '2026-11-14', titre: 'Emballe sans toucher l’écran', phrase: '« Suivant », « imprimer », « fait » à la voix dans Préparer mes colis.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'temps-par-colis', date: '2026-11-14', titre: 'Ton temps par colis et ton gain', phrase: 'Mesuré dans Préparer mes colis : au moins, jamais deviné.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'ouverture-instantanee', date: '2026-11-14', titre: 'VRM s’ouvre tout de suite, même sans réseau', phrase: 'Tes derniers chiffres de Ma journée, datés, puis tout se relit.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'infos-paire-reponse', date: '2026-11-14', titre: 'Taille réelle et défauts dans ta réponse', phrase: 'Un toucher les met dans le message ; tu envoies.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'questions-frequentes', date: '2026-11-14', titre: '« Dispo ? » repéré, réponse proposée', phrase: 'Cinq langues, sans IA ; ton clic envoie.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'catalogue-prive', date: '2026-11-14', titre: 'Catalogue privé en un lien', phrase: 'Photos, tailles, prix ; jamais ton prix d’achat. Expire seul.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'liste-recherche', date: '2026-11-14', titre: 'Ta liste de recherche sur Vinted', phrase: 'L’encart VRM te dit quand l’annonce ouverte correspond.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'carnet-vendeurs', date: '2026-11-14', titre: 'Carnet des vendeurs chez qui tu achètes', phrase: 'Ce que leurs paires ont rapporté, délais, soucis.', phraseArt: 'Ce que leurs articles ont rapporté, délais, soucis.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'achat-meme-annonce', date: '2026-11-14', titre: 'Annonce déjà achetée signalée', phrase: 'Par son identifiant Vinted, dans Achats et sur Vinted.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'carte-logo-favoris', date: '2026-11-14', titre: 'Messages aux favoris lancés depuis Vinted', phrase: 'Sur vinted.fr, le logo VRM montre à qui écrire et lance l’envoi.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  { id: 'carte-logo-site', date: '2026-11-14', titre: 'Le logo ouvre tes pages Vinted', phrase: 'Ventes, messages, dressing du compte ouvert, sans quitter Vinted.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'creer-vinted-guide', date: '2026-11-14', titre: 'Créer sur Vinted, étape par étape', phrase: 'Ce qui va se passer avant, le brouillon ou la raison après.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'extension-capture', date: '2026-11-14', titre: 'Bordereaux Vinted récupérés, même un peu tard', phrase: 'L’extension relance seule et renvoie ce qui n’était pas parti.', tab: 'colis', pour: 'tous', mode: 'tous' },
  { id: 'dates-versement-conversation', date: '2026-11-14', titre: 'Dates de versement lues dans la conversation', phrase: 'Les ventes sans date se datent par leur conversation Vinted.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'accueil-cartons-numeros', date: '2026-11-14', titre: 'Tes N° de cartons repris tels quels', phrase: 'VRM lit les N° de tes descriptions et te demande avant.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'accueil-trouve-chez-toi', date: '2026-11-14', titre: 'Ce que VRM a trouvé chez toi', phrase: 'Après l’import, une liste des choses à régler, avec le geste.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'accueil-visite-ecrans', date: '2026-11-14', titre: 'Une visite guidée de quatre écrans', phrase: 'Des bulles sur les bons boutons ; le « ? » la rejoue.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'accueil-mots-conseil', date: '2026-11-14', titre: 'Mots expliqués et conseil du jour', phrase: 'Touche un mot souligné ; un conseil par jour, 30 jours.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'accueil-essai-bilan', date: '2026-11-14', titre: 'Ce que VRM a fait pendant ton essai', phrase: 'Colis suivis, bordereaux imprimés, temps estimé, jours restants.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'refonte-coque', date: '2026-11-14', titre: 'Quatre onglets et un menu en haut', phrase: 'Paires réunit Annonces, Stock, Achats ; le reste sous ☰.', phraseArt: 'Articles réunit Annonces, Stock, Achats ; le reste sous ☰.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'ergonomie-gestes', date: '2026-11-14', titre: 'Republier ou publier partout depuis la loupe', phrase: 'Tape le N° : « Republier à la main » ou « Publier partout ».', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'refonte-achats', date: '2026-11-14', titre: 'Achats plus dense, plus net', phrase: 'Huit achats par écran, tes sources en chiffres, recherche par N°.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'refonte-messages-stock', date: '2026-11-14', titre: 'Messages, E-mails et Stock : la liste d’abord', phrase: 'Rangées denses, recherche en haut, fil comme sur iPhone.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'photo-floue', date: '2026-11-14', titre: 'Photo floue ou sombre signalée', phrase: 'Mesuré sur ton téléphone, avant la mise en ligne. Jamais bloquant.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'seance-photo', date: '2026-11-14', titre: 'Séance photo, dans l’ordre des N°', phrase: 'Les paires sans photo ou à reprendre, cochées une à une.', phraseArt: 'Les articles sans photo ou à reprendre, cochés un à un.', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'recherche-couleur', date: '2026-11-14', titre: 'Chercher tes paires par couleur', phrase: 'Tape « bleu » dans la loupe : la couleur vient de tes photos.', titreArt: 'Chercher tes articles par couleur', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'note-dictee', date: '2026-11-14', titre: 'Dicter une note sur une paire', phrase: 'Ton téléphone écrit ce que tu dis dans sa note.', titreArt: 'Dicter une note sur un article', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'certificat-paire', date: '2026-11-14', titre: 'Le certificat d’authenticité rangé avec la paire', phrase: 'PDF ou photo, dans sa fiche, prêt à envoyer à un acheteur.', titreArt: 'Le certificat d’authenticité rangé avec l’article', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'fusion-fiches', date: '2026-11-14', titre: 'Fusionner deux fiches de la même paire', phrase: 'Sur ton clic, avec un aperçu ; aucun N° perdu, réversible 30 jours.', titreArt: 'Fusionner deux fiches du même article', tab: 'cat_annonces', pour: 'tous', mode: 'tous' },
  { id: 'journee-selon-heure', date: '2026-11-14', titre: 'Ma journée change selon l’heure', phrase: 'Les colis le matin, le bilan le soir. Ton ordre reste prioritaire.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'ecran-atelier', date: '2026-11-14', titre: 'Écran d’atelier toujours allumé', phrase: 'Colis du jour et chiffre du jour, mis à jour tout seuls.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'connexion-qr', date: '2026-11-14', titre: 'Connexion à l’ordinateur avec ton iPhone', phrase: 'Un QR, ton clic sur l’iPhone, sans retaper ton mot de passe.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'lien-aide', date: '2026-11-14', titre: 'Un lien de 24 h pour ton aide', phrase: 'Colis, codes et bordereaux seulement, aucun montant, coupable à tout moment.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'dossier-litige-echanges', date: '2026-11-14', titre: 'Dossier de litige avec les échanges', phrase: 'Photos, suivi, messages et dates de la vente dans un PDF.', tab: 'litiges', pour: 'tous', mode: 'tous' },
  { id: 'code-ouverture', date: '2026-11-14', titre: 'Code à 4 chiffres à l’ouverture', phrase: 'Gardé sur ton téléphone uniquement, redemandé après quelques minutes.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'apercu-annonce', date: '2026-11-14', titre: 'Aperçu de l’annonce avant Créer sur Vinted', phrase: 'Telle que l’acheteur la verra, dessinée ici, rien envoyé.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'inventaire-tournant', date: '2026-11-14', titre: 'Chaque jour, 10 N° à vérifier', phrase: 'Vu ou pas trouvé : aucun numéro changé, rien supprimé.', tab: 'garage', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'carte-merci', date: '2026-11-14', titre: 'Carte de remerciement à glisser dans le colis', phrase: 'À ton nom, quatre par page, sans rien de l’acheteur.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'fiche-partout', date: '2026-11-14', titre: 'Une seule fiche pour chaque paire', phrase: 'Touche une vente, un colis, une annonce : sa fiche s’ouvre.', titreArt: 'Une seule fiche pour chaque article', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'frais-carte-ventes', date: '2026-11-14', titre: 'Frais de l’année et carte de tes ventes', phrase: 'Ce que chaque site t’a coûté, et où partent tes paires.', phraseArt: 'Ce que chaque site t’a coûté, et où partent tes articles.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'accueil-nouveaux-tarifs', date: '2026-11-14', titre: 'Une page des tarifs claire', phrase: 'Solo et Pro côte à côte, l’essai, la suite : vrm.center/tarifs.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'accueil-nouveaux-premier-colis', date: '2026-11-14', titre: 'Ton premier colis, accompagné', phrase: 'Imprimer, coller, déposer, suivre : rejouable dans Paramètres → Aide.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'accueil-nouveaux-bilan', date: '2026-11-14', titre: 'Ton bilan en une minute', phrase: 'Ventes de l’année, colis, paires en ligne : rejouable dans Paramètres → Aide.', phraseArt: 'Ventes de l’année, colis, articles en ligne : rejouable dans Paramètres → Aide.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'accueil-nouveaux-plateformes', date: '2026-11-14', titre: 'Un démarrage pour Leboncoin, Vestiaire, eBay', phrase: 'Sans Vinted, les étapes de tes plateformes, chacune prouvée.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'argent-prix-offres', date: '2026-11-14', titre: 'Offres acceptées et payées, compte par compte', phrase: 'Le taux d’acceptation et de paiement, avec sa couverture.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'argent-prix-voulu', date: '2026-11-14', titre: 'Le prix à afficher pour toucher ton montant', phrase: 'Frais de chaque site compris, et la même paire à deux prix.', phraseArt: 'Frais de chaque site compris, et le même article à deux prix.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'argent-prix-soldes', date: '2026-11-14', titre: 'Soldes jusqu’à une date, prix remis ensuite', phrase: 'Baisser le prix → « Jusqu’au… » ; Ma journée propose de remettre.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'argent-prix-comptable', date: '2026-11-14', titre: 'Un lien lecture seule pour ton comptable', phrase: 'La compta seule, expirant, révocable ; et la révision du mois.', tab: 'compta', pour: 'tous', mode: 'tous' },
  { id: 'refonte-sites-reglages', date: '2026-11-14', titre: 'Sites et Paramètres : la liste d’abord', phrase: 'Leboncoin, eBay, Vestiaire : « À faire » en une ligne, rangées denses.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'argent-choix', date: '2026-11-14', titre: 'Coller tes prix, quoi racheter, déclaration prête', phrase: 'Un tableau « N° ; prix » collé, le bénéfice par modèle et taille.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'recherche-phrase', date: '2026-11-14', titre: 'Chercher en phrase : « nike 42 pas vendue »', phrase: 'Ta phrase devient des filtres que tu changes d’un toucher.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'glisser-selection', date: '2026-11-14', titre: 'Cocher plusieurs annonces en glissant le doigt', phrase: 'Dans Sélectionner, glisse depuis une case, comme dans Photos.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'epingles', date: '2026-11-14', titre: 'Épingle tes paires en haut', phrase: 'Jusqu’à 20, les mêmes sur tous tes appareils.', titreArt: 'Épingle tes articles en haut', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'comparer-paires', date: '2026-11-14', titre: 'Comparer deux paires côte à côte', phrase: 'Achat, prix, marge, en ligne depuis, état : aligné.', titreArt: 'Comparer deux articles côte à côte', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'design-passe-reglages', date: '2026-11-14', titre: 'Paramètres et Notifications plus simples', phrase: 'Choix en un toucher, cartes sans cadre, plus de barre vide.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'design-passe-autres-ecrans', date: '2026-11-14', titre: 'E-mails, Achats et Leboncoin plus nets', phrase: 'Mêmes cartes, mêmes boutons, un seul N° par ligne de recherche.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'design-passe-ecrans', date: '2026-11-14', titre: 'Fiche du N° et écrans plus nets', phrase: 'Tailles, graisses et gris unifiés, boutons à bonne hauteur, textes plus contrastés.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'design-systeme', date: '2026-11-13', titre: 'Un VRM plus calme et plus net', phrase: 'Mêmes écrans, mêmes gestes : formes, boutons et titres harmonisés.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'traduction-ecrans', date: '2026-11-11', titre: 'VRM en anglais, espagnol, italien, allemand', phrase: 'Ma journée, ventes, achats, stock, argent : dans ta langue.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'publier-partout', date: '2026-11-11', titre: 'Publier partout depuis ton annonce Vinted', phrase: 'Leboncoin, Vestiaire, eBay : chaque réglage, par défaut ou par annonce.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'import-historique-sites', date: '2026-11-11', titre: 'Ton historique Leboncoin, Vestiaire et eBay aussi', phrase: 'Anciennes ventes et achats récupérés, site par site.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'favoris-clair', date: '2026-11-11', titre: 'Messages aux favoris : qui, quoi, quand', phrase: 'Choisis tes annonces, vois l’aperçu et l’offre, puis envoie.', tab: 'favoris', pour: 'tous', mode: 'tous' },
  { id: 'lbc-baisse-prix', date: '2026-11-11', titre: 'Baisser tes prix Leboncoin en série', phrase: 'VRM propose les annonces sans favori ; tu choisis et lances.', tab: 'leboncoin', pour: 'tous', mode: 'tous' },
  { id: 'lbc-remise-main-propre', date: '2026-11-11', titre: 'Remise en main propre organisée', phrase: 'Jour, heure, lieu, rappel une heure avant, puis « Remis ».', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'lbc-republier-atelier', date: '2026-11-11', titre: 'Republier sur Leboncoin comme sur Vinted', phrase: 'Ton ordre, ton rythme, par l’extension ou à la main.', tab: 'leboncoin', pour: 'tous', mode: 'tous' },
  { id: 'vestiaire-parcours', date: '2026-11-11', titre: 'Vestiaire : ta vente étape par étape', phrase: 'Envoyé, arrivé, authentifié, payé : chaque étape lue chez Vestiaire.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'vestiaire-baisse-prix', date: '2026-11-11', titre: 'Baisse tes prix Vestiaire en série', phrase: 'Fais-le une fois à la main : VRM apprend ton geste.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'vestiaire-offres-journee', date: '2026-11-11', titre: 'Tes offres Vestiaire dans Ma journée', phrase: 'Celle qui expire le plus tôt d’abord, avec « Répondre ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'creer-vinted', date: '2026-11-11', titre: 'Créer sur Vinted depuis une fiche', phrase: 'Un brouillon prêt sur Vinted ; c’est toi qui publies.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'republier-programme', date: '2026-11-11', titre: 'Republier à l’heure que tu choisis', phrase: 'Prépare ta sélection, fixe l’heure : VRM part à ce moment-là.', tab: 'annonces', pour: 'tous', mode: 'complet' },
  { id: 'suivi-travail', date: '2026-11-11', titre: 'Pendant que VRM travaille, tu vois tout', phrase: 'Une barre, chaque étape, pause ou arrêt quand tu veux.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'sante-comptes', date: '2026-11-11', titre: 'La santé de chaque compte Vinted', phrase: 'Note, envois, annulations : « En forme » ou « À surveiller ».', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'photos-comptes', date: '2026-11-11', titre: 'La même photo sur deux comptes', phrase: 'VRM te montre les photos en double entre tes comptes Vinted.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'tva-marge', date: '2026-11-11', titre: 'TVA sur marge : ta déclaration prête', phrase: 'Vente par vente, avec les ventes à compléter. Export CSV et PDF.', tab: 'invoices', pour: 'pro', mode: 'tous' },
  { id: 'achats-email-sites', date: '2026-11-11', titre: 'Achats Leboncoin, eBay, Vestiaire lus par e-mail', phrase: 'Tes confirmations d’achat arrivent : un toucher les ajoute.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'vinted-pro-comptes', date: '2026-11-11', titre: 'Tes comptes Vinted Pro reconnus', phrase: 'Pro seulement si Vinted le dit, et leur argent compté juste.', tab: 'vintedaccounts', pour: 'pro', mode: 'tous' },
  { id: 'ebay-tous-reglages', date: '2026-11-11', titre: 'eBay : tous les réglages de publication', phrase: 'Enchères, offres, retours, politiques : VRM demande ce qui manque.', tab: 'ebay_annonces', pour: 'tous', mode: 'tous' },
  { id: 'visuels-reseaux', date: '2026-11-11', titre: 'Un visuel pour tes réseaux', phrase: 'Carré ou story, depuis une annonce : partage ou télécharge.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'retours-bordereaux', date: '2026-11-11', titre: 'Tes bordereaux de retour, prêts à imprimer', phrase: 'Tamponnés « RETOUR », avec la date limite et le remboursement.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'retour-pas-a-pas', date: '2026-11-11', titre: 'Un retour, pas à pas', phrase: 'Délais, preuves, dossier PDF, puis le retour au stock.', tab: 'litiges', pour: 'tous', mode: 'tous' },
  { id: 'colis-a-leur-place', date: '2026-11-11', titre: 'Tes colis rangés dans Ventes et Achats', phrase: 'À expédier en tête de Ventes, à retirer en tête d’Achats.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'retirer-lisible', date: '2026-11-11', titre: 'À retirer : le code sur chaque ligne', phrase: 'Code, n° de suivi et itinéraire, sans carte.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'ventes-logo-transporteur', date: '2026-11-11', titre: 'Le logo du transporteur sur chaque vente', phrase: 'Au même endroit, dès que son transporteur est connu.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'impression-thermique', date: '2026-11-11', titre: 'Bordereaux pour ton imprimante thermique', phrase: '10 × 15, Dymo, Brother ou ta taille : choisis le tampon.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'toute-app-hors-ligne', date: '2026-11-11', titre: 'Toute l’app marche sans réseau', phrase: 'Tes gestes attendent et partent au retour du réseau.', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'gros-lot-achat', date: '2026-11-11', titre: 'Un lot de N articles, une saisie', phrase: 'Le coût réparti au centime, les fiches et N° en série.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'rangement-guide', date: '2026-11-11', titre: 'Un achat retiré, rangé en un geste', phrase: 'N° et case libre proposés, la fiche déjà remplie.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'livre-registre', date: '2026-11-11', titre: 'Livre des recettes et registre des achats complets', phrase: 'Client, règlement, pièce : par mois, en PDF, CSV ou Excel.', tab: 'compta', pour: 'pro', mode: 'tous' },
  { id: 'alerte-arnaque', date: '2026-11-11', titre: 'Arnaque possible ? VRM te prévient', phrase: 'WhatsApp, faux lien, code SMS : une alerte sur la conversation.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'prix-mini-manquants', date: '2026-11-11', titre: 'Prix mini manquants, saisis en série', phrase: 'Tape le mini de chaque annonce : le bénéfice s’affiche aussitôt.', tab: 'cat_msg', pour: 'tous', mode: 'tous' },
  { id: 'quoi-republier', date: '2026-11-11', titre: 'Quelles annonces republier ?', phrase: 'Anciennes et peu vues, triées : un toucher les coche, tu lances.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'achetes-pas-en-ligne', date: '2026-11-11', titre: 'Achetés, mais pas encore en ligne', phrase: 'Ce qui dort chez toi depuis plus de 14 jours, prouvé.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'alertes-ebay', date: '2026-11-11', titre: 'Alertes d’achat sur tes recherches eBay', phrase: 'Une nouvelle annonce ? VRM te prévient, avec la marge possible.', tab: 'plat_ebay', pour: 'tous', mode: 'tous' },
  { id: 'securite-comptes', date: '2026-11-11', titre: 'Tes comptes protégés, comme par toi', phrase: 'Pas la nuit, pas en rafale, arrêt au premier refus.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'import-depart', date: '2026-11-11', titre: 'Tout ton historique Vinted, relu', phrase: 'Laisse vinted.fr ouvert : ventes et achats arrivent peu à peu.', tab: 'ventes', pour: 'tous', mode: 'tous' },
  { id: 'stats-categories', date: '2026-11-11', titre: 'Tes statistiques par catégorie', phrase: 'Ventes, vendu et bénéfice, catégorie par catégorie.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'achat-photo-ticket', date: '2026-11-11', titre: 'Un achat en photo du ticket', phrase: 'VRM lit le ticket, tu valides le montant.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'partage-fiche', date: '2026-11-11', titre: 'Partage la fiche d’un article', phrase: 'Un lien avec photos et prix, jamais ton prix d’achat.', tab: 'annonces', pour: 'tous', mode: 'tous' },
  { id: 'objectif-mois-v2', date: '2026-11-11', titre: 'Ton objectif du mois, en clair', phrase: 'Ce qu’il reste par jour, et si tu es en avance.', tab: 'stats', pour: 'tous', mode: 'tous' },
  { id: 'pour-mon-comptable', date: '2026-11-11', titre: 'Pour ton comptable, en un clic', phrase: 'Un dossier zip : récap PDF, tableur et factures du mois.', tab: 'compta', pour: 'pro', mode: 'tous' },
  { id: 'aide-integree', date: '2026-11-11', titre: 'Le « ? » de chaque écran montre comment', phrase: 'Une petite animation, puis des fiches « M’y emmener ».', tab: 'journee', pour: 'tous', mode: 'tous' },
  { id: 'app-installable', date: '2026-11-11', titre: 'Installe VRM sur ton téléphone', phrase: 'Elle s’ouvre aussitôt, comme une vraie app.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'facture-siret', date: '2026-11-11', titre: 'Facture Pro : ton entreprise retrouvée', phrase: 'Tape ton SIRET : VRM retrouve ton entreprise, tu confirmes.', tab: 'invoices', pour: 'pro', mode: 'tous' },
  { id: 'tu-vends-quoi', date: '2026-11-11', titre: 'VRM parle de ce que tu vends', phrase: 'Vêtements, livres, lunettes : les mots et exemples suivent tes articles.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'ebay-sans-pointure', date: '2026-11-11', titre: 'eBay : moins de champs', phrase: 'Seuls les champs utiles à tes articles sont demandés.', tab: 'ebay_annonces', pour: 'autre', mode: 'tous' },
  { id: 'profil-photo', date: '2026-11-11', titre: 'Ta photo ouvre ton menu', phrase: 'Touche ta photo : Paramètres et ton compte sont là.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'offres-auto-sures', date: '2026-11-11', titre: 'Offres auto plus sûres', phrase: 'Une jauge, un arrêt en deux gestes, réponses depuis l’onglet Vinted.', tab: 'favoris', pour: 'tous', mode: 'complet' },
  { id: 'republier-main', date: '2026-11-11', titre: 'Republier à la main, en trois gestes', phrase: '« Vinted ↗ » copie aussi la description.', tab: 'republier', pour: 'tous', mode: 'complet' },
  { id: 'cree-par-vrm', date: '2026-11-11', titre: 'Une petite mention sur tes bordereaux', phrase: '« Créé par vrm.center », seulement là où il reste de la place.', tab: 'cat_bord', pour: 'tous', mode: 'tous' },
  { id: 'dates-versement', date: '2026-11-11', titre: 'Les dates de versement arrivent plus vite', phrase: 'Laisse vinted.fr ouvert : l’extension les relève en quelques jours.', tab: 'argent_declarer', pour: 'pro', mode: 'tous' },
  { id: 'messages-tous', date: '2026-11-11', titre: 'Messages s’ouvre sur toutes tes conversations', phrase: 'Vinted, Leboncoin et Vestiaire ensemble, dès l’ouverture.', tab: 'messages', pour: 'tous', mode: 'tous' },
  { id: 'resume-soir-heure', date: '2026-11-11', titre: 'Choisis l’heure du résumé du soir', phrase: 'Entre 18 h et 22 h, dans Paramètres → Notifications.', tab: 'settings', pour: 'tous', mode: 'tous' },
  { id: 'import-tableur', date: '2026-11-10', titre: 'Importe tes achats depuis un tableur', phrase: 'Un fichier .csv ou .xlsx : tu vois tout avant d’importer.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'partage-photo', date: '2026-11-10', titre: 'Partage une photo vers VRM', phrase: 'Photos → Partager → VRM ouvre un nouvel achat avec elle.', tab: 'achats', pour: 'tous', mode: 'tous', sites: ['tous'] },
  { id: 'chercher-photo', date: '2026-11-09', titre: 'Retrouve un article par sa photo', phrase: 'Dans le Stock, l’appareil photo retrouve l’article et son N°.', tab: 'garage', pour: 'tous', mode: 'complet' },
]);

export function dansSaLangue(n, langue, traductions = TRADUCTIONS_NOUVEAUTES) { return R.dansSaLangue(n, langue, traductions); }
// (30 déc., lancement) le filtre des plateformes cachées vit dans src/nouveautesRegles.js (`visibleALancement`) : la liste complète
// ET la liste récente des îles (src/nouveautesRecentes*.js) passent par lui.
export const visibleALancement = R.visibleALancement;
export function nouveautesDuCompte(ctx = {}, liste = NOUVEAUTES) { return R.nouveautesDuCompte(ctx, liste, TRADUCTIONS_NOUVEAUTES); }
export function nouveautesAVoir(ctx = {}, vuesBrut = null, liste = NOUVEAUTES) { return R.nouveautesAVoir(ctx, vuesBrut, liste, TRADUCTIONS_NOUVEAUTES); }
