# Inventaire VRM → maquettes v4

Source lue : `origin/claude/v3-derniers-ecrans` (202e9857c, 8 déc.), qui contient main + les écrans v3 de Paramètres et Messages.
Fichiers : `src/App.jsx` (écrans montés `tab===…`, `groupesMenu`, `EcranMenu`, `rendreTache`), `src/navigationTache.js`,
`src/ecrans/Reglages.jsx` (`GROUPES_COMPTE`, `GROUPES_REGLAGES`), `src/parametres/categories.js` (9 catégories), libellés français de `src/i18n/langues/fr*`.
Règle suivie : rien ne disparaît. Une fonction sans place à l'écran est rangée derrière « ⋯ » ou une rangée qui ouvre sa page.

## 1. Les écrans joignables

| écran (`tab`) | ce qu'il contient vraiment | dans la maquette |
|---|---|---|
| `journee` Aujourd'hui | vendu de la semaine + courbe, imprimer les bordereaux, en attente / disponible, dernières ventes ; alertes (modération, forme Vinted, connexions, eBay, vérification), versements eBay, note de satisfaction | **01** (validée). Les alertes : la bulle (pastille) et « À faire » ; versements eBay : Argent |
| `annonces` (+ `plat_vinted`, `plat_leboncoin`, `plat_ebay`, `plat_vestiaire`, `vinted_annonces`, `ebay_annonces`, `leboncoin`) | toutes les annonces de tous les sites : recherche, états, filtres site / compte / tri / ancienneté / photo en double, sélection, actions par annonce (prix sur tous les sites, baisser, republier, masquer, supprimer, publier ailleurs), modifier en masse, préparer des photos, prix d'achat à compléter, retirées de Vinted, N° à écrire ; eBay : Trafic, Promotion, Automatismes | **02** liste, **03** filtres, **04** « ⋯ » (dont eBay), **05** fiche d'un article, **24** choix du compte, **47** Republier |
| `ventes` (+ sous-sections eBay : Tableau, À traiter, Offres, Clients, Argent, Santé) | À envoyer / En route / Terminées, imprimer N bordereaux, vente ouverte (envoi, transporteur, acheteur, suivi, bénéfice), retours et litiges, bordereaux, carte de remerciement, export | **06** (validée), **07** vente ouverte, **08** « ⋯ » (Toutes, Retours et litiges, Bordereaux, Imprimante, eBay, Carte, Export), **46** Retours |
| `litiges` | retours et litiges de tous les sites | **46** |
| `achats` | En route / À retirer / Arrivés, codes de retrait par point relais, comptoir ; « ⋯ » : ajouter un achat, retrouver un colis, arrivée d'un colis, points relais, calculette, relier achats et ventes, compte | **09** (validée = À retirer), **10** En route, **11** comptoir, **49** « ⋯ » |
| `compta` Argent (Mois, Année, Déclarer, Factures) | reçu du mois, bénéfice, ventes / achats / frais ; année ; URSSAF à déclarer, « J'ai déclaré », ventes à dater, plafond ; factures émises, « Ma facture » (SIRET, TVA) | **12** (validée), **13**, **14**, **15** |
| `dashboard` Statistiques (+ `prix` Prix du marché), `semaine` Ma semaine | délai de vente, marge, ce qui part vite, compte qui vend le mieux, boost rentable, prix du marché, ma semaine | **16** (Argent → « ⋯ » → Statistiques ; à l'ordinateur, une pilule) |
| `comptabilite` | ancienne compta détaillée (repère du stock, ranger) | Argent (12–15) et Stock (17–18) |
| `garage` Stock (`stockvinted`, `inventory`) | étagères et portants, N° de case, chercher un N°, paires à ranger, ranger une paire, N° à écrire sur les cartons, Organisation | **17a** vue d'ensemble, **17b** une étagère, **17c** un portant, **18** Ranger |
| `messages` (`cat_msg`, `favoris` rangé dedans) | conversations de tous les sites, groupées par compte (onglet d'abord), offres (accepter, contre-offre, refuser), note de l'acheteur, traduire, réponses rapides | **19** liste, **20** conversation (Refuser, Traduire, Réponses rapides dans « ⋯ ») |
| Favoris (panneau de l'extension, page favoris) | lire mes favoris, écrire aux personnes avec une offre, rythme au hasard | **21** |
| `emails` | e-mails reçus (colis, bordereaux, versements, offres), à vérifier, relier sa boîte | **22** |
| `menu` | carte du compte → Paramètres ; Gestion (Préparer photos, Stock, Favoris, E-mails) ; Dans l'extension (Automatismes) ; Aide (Une question, Extension, Agir à distance, État des actions, Communauté, Parrainage) ; cacher les montants, présentation, stream, sombre, langue, déconnexion | **23**. Sombre, langue, déconnexion : Paramètres (40, 41, 26). Parrainage : Mon compte (26). État des actions : Aide (44, « Tout va bien ? ») |
| `settings` Paramètres | 9 catégories (voir §2) | **25** à **45** |
| `extension` | installer / mettre à jour l'extension | **32** |
| `connexions` | navigateurs reliés, version | **32** |
| `adistance`, `vintedaccounts` | Agir à distance / Mes comptes liés | **30**, **31** |
| `serveur` Ordinateur serveur | mode ordinateur allumé | **31** (Agir à distance) |
| `masques` | achats masqués | **38** |
| `organisation` | missions de l'équipe | **35** (Stock → Organisation) |
| `communaute`, `parrainage` | Discord, parrainage | **23** (Communauté), **26** (Parrainage) |
| `automatisations` | redirige vers Paramètres | **33** |
| `trancher` | ouvre « à trancher » sur Aujourd'hui | 01 (À faire) |
| Loupe « Tout sur le N° » | annonce, vente, achat d'un N° | **48** |

## 2. Paramètres : les 9 catégories et leurs rangées

| catégorie (code) | rangées réelles | maquette |
|---|---|---|
| Mon compte | prénom, photo ; abonnement ; connexion : e-mail, mot de passe, Google, double vérification, appareils, code à l'ouverture, connecter un ordinateur (QR) ; équipe, lien pour ton aide ; se déconnecter ; supprimer mon compte | **26**, **27** Connexion, **28** Abonnement |
| Mes plateformes | mes comptes (liés), plateformes affichées, comptes eBay, mon historique ; ce que VRM lit : mon adresse VRM, relier ma boîte e-mail, SMS de colis, import des e-mails | **29**, **30** Mes comptes |
| Extension et automatismes | connexions de l'extension, agir à distance, dire ce qu'elle capte ; automatismes de l'extension, eBay, offres acceptées seules, recherches eBay ; prudence : rythme des comptes, discrétion, mode vacances, santé des comptes (+ cadence du panneau) | **31**, **32** Connexions, **33** Automatismes, **34** Prudence |
| Ventes, colis et stock | imprimante et bordereaux, carte de remerciement ; numéros de rangement, étiquetage, je vends, Organisation ; modèles de description | **35**, **36** Imprimante, **37** Numéros |
| Argent | statut (régime), objectif du mois, compléter les prix d'achat, achats masqués | **38** |
| Notifications | notifications du téléphone (par type), alertes dans l'app, rappels, échéances dans l'agenda, déjà envoyées | **39** |
| Apparence et langue | langue, thème, taille du texte, taille de l'affichage ; affichage, cartes de Ma journée, écran d'atelier ; mode présentation, mode stream, ce que le stream cache ; widget iPhone, Siri, raccourcis clavier | **40**, **41** Langue (« Quand tu filmes » et « Raccourcis » ouvrent leur page) |
| Sécurité des données | panneau technique (vocabulaire assumé) ; sauvegarde complète, restaurer, revenir en arrière, corbeille ; exporter mes données, copie de mes annonces, importer ; confidentialité, journal de VRM, données et conditions | **42**, **43** panneau technique |
| Aide et état | tout va bien ?, vérifier mon installation, état des connexions, santé des données, état de VRM ; résoudre un problème, centre d'aide, support, signaler, mes signalements ; quoi de neuf, mon avis, version ; revoir (configuration, bien démarrer, visite, bilan, premier colis, aides, conseils) ; propriétaire (administration, nouveaux comptes, paiements, signalements, demandes d'aide, avis, simulation, pop-ups, démo) | **44**, **45** Tout va bien ? (« Revoir les guides » et, pour lui seul, « Administration » ouvrent leur page) |

## 3. Ordinateur (1512 px)
Barre latérale : les 5 onglets, puis Stock, Messages, Favoris, E-mails, et Paramètres en bas. Deux colonnes.
**50** Aujourd'hui · **51** Ventes (liste + vente ouverte) · **52** Achats (codes + comptoir) · **53** Argent (5 pilules : Mois, Année, Déclarer, Factures, Statistiques) · **54** Paramètres (catégories + page ouverte).

## 4. Pages sans maquette propre (même gabarit qu'une maquette)
Mes signalements, Revoir les guides, Administration, Quand tu filmes, Raccourcis, Rappels, Agenda, Tampons, Modèles de description, Historique, Comptes eBay, Santé des comptes, Corbeille : liste groupée comme 33 ou 39.
Écrans eBay (Tableau, À traiter, Offres, Clients, Santé, Trafic, Promotion) : liste comme 06, ouverts par « ⋯ » (04, 08).
Connexion, Hors ligne, Guide, Studio photo, Publier (agent) : pas redessinés dans ce lot.
