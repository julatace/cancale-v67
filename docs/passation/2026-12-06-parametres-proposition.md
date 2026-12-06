# Paramètres : inventaire et proposition (6 déc. 2026)

Demande de Julien (6 déc., par le coordinateur) : « réédite tous les paramètres, améliore le design, absolument tous les paramètres pour que tout soit beaucoup plus clair, réorganise aussi ». **Étapes 1 à 3 seulement : aucun code avant le feu vert.**
Artefact avant/après (captures 390/1512, maquettes) : https://claude.ai/artifact/KHSJGYwFF3rjLf5C6JJb2k

## Inventaire : ce qui a été relevé

- Relevé sur le vrai écran (banc `reglages-inventaire`, 390 tactile et 1512) : 87 à 88 rangées, chacune en 2 touchers ; plus 9 rangées du propriétaire et `prenom`, `google` relevées dans `src/ecrans/Reglages.jsx`. 13 catégories aujourd’hui (`src/parametres/categories.js` ; « Sécurité » et « Données » fusionnées à l’écran).
- **Doublon de nom** : deux rangées « Mes comptes » (`adistance` : agir à distance ; `liens` : quels comptes comptent).
- **Six rangées d’état** éparpillées : `toutvabien`, `sante`, `statut` (Aide) ; `connexions`, `verifier` (Plateformes) ; `santecomptes` (Sécurité).
- **Noms trop proches** : « Sécurité des comptes » (`securite-comptes`, le rythme de l’extension) et « Sécurité des données » (`securite`, panneau expert).
- **Catégories presque vides** : Abonnement (1), E-mails (3), Automatismes et offres (2).
- **Mal rangés** : `offres-auto-sites` (Ventes), `capte` (Notifications), `configuration` (Apparence), `sms-colis` (Ventes).
- **Mort** : `sombre` (interrupteur défini l. ~2422, retiré partout par le filtre l. ~2623 ; « Apparence » le remplace).
- « Sur cet appareil seulement » sous le titre de chaque page, alors que la langue suit tous les appareils.

## Proposition : 8 catégories (par geste, le rare en bas)

Racine : ton compte (e-mail, offre) et « Tout va bien » en tête ; **Au quotidien** : Comptes et plateformes · Extension et automatismes · Ventes, colis et stock · Argent et compta · Notifications ; **Affichage** : Apparence et langue ; **Plus rarement** : Sécurité et données · Aide et état. « Mon compte » s’ouvre par la carte du compte.

| réglage | id | aujourd’hui | proposé | ce qui change |
|---|---|---|---|---|
| Prénom | `prenom` | Mon compte | Mon compte |  |
| Abonnement | `abonnement` | Abonnement | Mon compte | Revient dans Mon compte (catégorie à une seule rangée aujourd’hui) |
| E-mail de connexion | `email` | Mon compte | Mon compte · Connexion |  |
| Mot de passe | `motdepasse` | Mon compte | Mon compte · Connexion |  |
| Double vérification | `double` | Mon compte | Mon compte · Connexion |  |
| Appareils connectés | `appareils` | Mon compte | Mon compte · Connexion |  |
| Code à l’ouverture | `code-local` | Mon compte | Mon compte · Connexion |  |
| Connecter un ordinateur | `connexion-qr` | Mon compte | Mon compte · Connexion | Libellé : « Connexion par QR » ⇒ ce qu’on fait |
| Équipe | `equipe` | Mon compte | Mon compte · Mon aide pour les colis |  |
| Lien pour ton aide | `lien-aide` | Mon compte | Mon compte · Mon aide pour les colis |  |
| Se déconnecter | `deconnexion` | Mon compte | Mon compte |  |
| Supprimer mon compte | `fermer` | Mon compte | Mon compte |  |
| Google, Discord, Apple | `google` | Mon compte | Mon compte · Bientôt | Trois rangées « Bientôt » au milieu de « Connexion » ⇒ une seule, en bas |
| Mes comptes | `liens` | Plateformes et comptes | Comptes et plateformes |  |
| Plateformes affichées | `mes-plateformes` | Plateformes et comptes | Comptes et plateformes |  |
| Comptes eBay | `ebay` | Plateformes et comptes | Comptes et plateformes |  |
| Mon historique | `historique` | Plateformes et comptes | Comptes et plateformes |  |
| Mon adresse VRM | `adresse-vrm` | E-mails | Comptes et plateformes · Ce que VRM lit pour toi | Catégorie « E-mails » (2 rangées) rangée ici |
| Relier ma boîte e-mail | `adresses` | E-mails | Comptes et plateformes · Ce que VRM lit pour toi | Libellé : « E-mails » ⇒ ce qu’on fait |
| SMS de colis | `sms-colis` | Ventes et colis | Comptes et plateformes · Ce que VRM lit pour toi | Venait de « Ventes et colis » : c’est une entrée, comme les e-mails |
| Depuis quand lire | `import` | E-mails | Comptes et plateformes · Ce que VRM lit pour toi |  |
| Connexions de l’extension | `connexionsext` | Plateformes et comptes | Extension et automatismes · L’extension |  |
| Agir à distance | `adistance` | Plateformes et comptes | Extension et automatismes · L’extension | Deux rangées s’appelaient « Mes comptes » : celle-ci prend son vrai nom |
| Dire ce que l’extension capte | `capte` | Notifications | Extension et automatismes · L’extension | Venait de « Notifications » |
| Vinted, Leboncoin, Vestiaire | `automatisations-ext` | Automatismes et offres | Extension et automatismes · Automatismes |  |
| eBay | `ebay-automatismes` | Automatismes et offres | Extension et automatismes · Automatismes |  |
| Offres acceptées seules | `offres-auto-sites` | Ventes et colis | Extension et automatismes · Automatismes | Venait de « Ventes et colis » : c’est un automatisme |
| Recherches et alertes eBay | `ebay-recherches` | Plateformes et comptes | Extension et automatismes · Automatismes |  |
| Rythme des comptes | `securite-comptes` | Sécurité et données | Extension et automatismes · Prudence | Libellé : « Sécurité des comptes » (trop proche de « Sécurité des données ») |
| Discrétion | `discretion` | Sécurité et données | Extension et automatismes · Prudence |  |
| Mode vacances | `vacances` | Sécurité et données | Extension et automatismes · Prudence |  |
| Santé des comptes | `santecomptes` | Sécurité et données | Extension et automatismes · Prudence |  |
| Imprimante et bordereaux | `imprimante` | Ventes et colis | Ventes, colis et stock · Colis |  |
| Carte de remerciement | `carte-merci` | Ventes et colis | Ventes, colis et stock · Colis |  |
| Numéros de rangement | `numeros` | Stock et numéros | Ventes, colis et stock · Stock |  |
| Méthode d’étiquetage | `etiquetage` | Stock et numéros | Ventes, colis et stock · Stock |  |
| Je vends | `je-vends` | Stock et numéros | Ventes, colis et stock · Stock |  |
| Mes modèles de description | `modeles` | Ventes et colis | Ventes, colis et stock · Annonces |  |
| Statut fiscal | `regime` | Argent et compta | Argent et compta | Libellé : « Statut » ⇒ « Statut fiscal » |
| Objectif du mois | `objectif-mois` | Argent et compta | Argent et compta |  |
| Compléter les prix d’achat | `prixachat` | Argent et compta | Argent et compta · Raccourcis |  |
| Achats masqués | `masques` | Argent et compta | Argent et compta · Raccourcis |  |
| Notifications du téléphone | `push` | Notifications | Notifications |  |
| Alertes dans l’app | `alertes` | Notifications | Notifications |  |
| Rappels | `rappels` | Notifications | Notifications |  |
| Échéances dans l’agenda | `agenda` | Notifications | Notifications |  |
| Langue | `langue` | Apparence et langue | Apparence et langue |  |
| Thème | `apparence` | Apparence et langue | Apparence et langue | Libellé : « Apparence » (le nom de la catégorie) ⇒ « Thème » |
| Taille du texte | `taille-texte` | Apparence et langue | Apparence et langue |  |
| Zoom de l’app | `zoom` | Apparence et langue | Apparence et langue |  |
| Affichage | `affichage-mode` | Apparence et langue | Apparence et langue · Mes écrans |  |
| Cartes de Ma journée | `ma-journee` | Apparence et langue | Apparence et langue · Mes écrans | Le réglage seulement : l’écran Ma journée ne change pas |
| Écran d’atelier | `atelier` | Apparence et langue | Apparence et langue · Mes écrans |  |
| Mode présentation | `presentation` | Apparence et langue | Apparence et langue · Quand tu filmes ou montres |  |
| Mode stream | `stream-on` | Apparence et langue | Apparence et langue · Quand tu filmes ou montres |  |
| Ce que le stream cache | `stream` | Apparence et langue | Apparence et langue · Quand tu filmes ou montres |  |
| Widget iPhone | `widget` | Apparence et langue | Apparence et langue · Raccourcis |  |
| Siri et Raccourcis | `raccourcis-siri` | Apparence et langue | Apparence et langue · Raccourcis |  |
| Raccourcis clavier | `raccourcis-clavier` | Apparence et langue | Apparence et langue · Raccourcis |  |
| Sécurité des données | `securite` | Sécurité et données | Sécurité et données | Panneau expert : son vocabulaire technique est gardé tel quel |
| Sauvegarde complète | `export` | Sécurité et données | Sécurité et données · Sauvegarde |  |
| Restaurer une sauvegarde | `restaurer` | Sécurité et données | Sécurité et données · Sauvegarde |  |
| Revenir en arrière | `revenir` | Sécurité et données | Sécurité et données · Sauvegarde |  |
| Corbeille | `corbeille` | Sécurité et données | Sécurité et données · Sauvegarde |  |
| Exporter mes données | `donnees` | Sécurité et données | Sécurité et données · Mes fichiers |  |
| Copie de mes annonces | `copieannonces` | Sécurité et données | Sécurité et données · Mes fichiers |  |
| Importer | `importer` | Sécurité et données | Sécurité et données · Mes fichiers |  |
| Ce que VRM lit et garde | `tes-donnees` | Sécurité et données | Sécurité et données · Confidentialité |  |
| Journal de VRM | `journal-vrm` | Sécurité et données | Sécurité et données · Confidentialité |  |
| Données et conditions | `conditions` | Sécurité et données | Sécurité et données · Confidentialité |  |
| Tout va bien ? | `toutvabien` | Aide | Aide et état · Est-ce que tout va bien ? |  |
| Vérifier mon installation | `verifier` | Plateformes et comptes | Aide et état · Est-ce que tout va bien ? | Venait de « Plateformes » : il vérifie, comme les autres |
| État des connexions | `connexions` | Plateformes et comptes | Aide et état · Est-ce que tout va bien ? | Venait de « Plateformes » |
| Santé de tes données | `sante` | Aide | Aide et état · Est-ce que tout va bien ? |  |
| État de VRM | `statut` | Aide | Aide et état · Est-ce que tout va bien ? |  |
| Résoudre un problème | `depannage` | Aide | Aide et état · De l’aide |  |
| Centre d’aide | `centre-aide` | Aide | Aide et état · De l’aide |  |
| Écrire au support | `support` | Aide | Aide et état · De l’aide |  |
| Signaler un problème | `signaler` | Aide | Aide et état · De l’aide |  |
| Mes signalements | `mes-signalements` | Aide | Aide et état · De l’aide |  |
| Quoi de neuf | `quoi-de-neuf` | Aide | Aide et état · Nouveautés et avis |  |
| Mon avis sur VRM | `mon-avis` | Aide | Aide et état · Nouveautés et avis |  |
| Version de l’app | `version` | Aide | Aide et état · Nouveautés et avis |  |
| Refaire ma configuration | `configuration` | Apparence et langue | Aide et état · Revoir les débuts | Venait d’« Apparence » : c’est le parcours du début |
| Bien démarrer | `bien-demarrer` | Aide | Aide et état · Revoir les débuts |  |
| Revoir la visite | `visite` | Aide | Aide et état · Revoir les débuts |  |
| Revoir mon bilan en une minute | `bilan-minute` | Aide | Aide et état · Revoir les débuts |  |
| Revoir le premier colis | `premier-colis` | Aide | Aide et état · Revoir les débuts |  |
| Aides des premiers jours | `aides-accueil` | Aide | Aide et état · Revoir les débuts |  |
| Conseils | `conseils` | Aide | Aide et état · Revoir les débuts |  |
| Revoir les conseils passés | `conseils-revoir` | Aide | Aide et état · Revoir les débuts |  |
| Pilotage | `pilotage` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Nouveaux comptes | `nouveaux-comptes` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Paiements | `paiements` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Signalements | `signalements` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Demandes d’aide | `demandes-aide` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Avis des clients | `avis-clients` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Simulation de compte | `simulation-compte` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Tous les pop-ups | `galerie-pops` | Aide | Aide et état · Propriétaire (toi seul) |  |
| Espace démo | `demo` | Aide | Aide et état · Propriétaire (toi seul) |  |

## Règles pour le code (après feu vert)

Design de CLAUDE.md §7 et du skill vrm-design (gris #22262B / #2E3339 / #383E45 / #474E56, quatre formes de bouton, ≤ 8 mots par ligne, le reste sous « Pourquoi ? ») ; tout texte par `tr()` en 5 langues ; une ligne dans `src/nouveautes.js` ; aucun réglage supprimé sans le dire ; « Sécurité des données » garde son vocabulaire ; Photoroom reste sur Vestiaire ; Ma journée intouchée ; chaque lien profond (`LIENS_PROFONDS`, `SECTIONS_ANCIENNES`) ouvre la même rangée ; bancs `reglages-inventaire`, `parametres-refonte` et `audit-parametres` adaptés sans être affaiblis.

## Ce qui a été livré (6 déc.) et ce qui ne l'a pas été

| PR | quoi | preuve |
|---|---|---|
| #1801 | 8 catégories + Mon compte, rangées par geste (`src/parametres/categories.js`) | `audit-parametres` (8 catégories, mutations), `reglages-inventaire` I5 |
| #1810 | noms clairs (`pm6.lib.*`), une ligne de 8 mots au plus par réglage (`pm6.d.*`), visible au téléphone | banc `parametres-clairs` : 1/7 sur main → 7/7 |
| #1812 | le haut de page : carte du compte (adresse, offre) et « Tout va bien ? » en tête ; trois rubriques `SECTIONS_PARAMETRES` (Au quotidien · Affichage · Plus rarement) ; « Google · Discord · Apple — Bientôt » en UNE rangée | banc `parametres-haut` : 2/12 sur main → 12/12, deux mutations rouges |

**Pas fait, exprès :**
- **Le réglage `sombre` (l'interrupteur « Mode sombre ») n'est PAS retiré du code.** Il n'est déjà visible par personne : `catsV2` le filtre, et le design v2 est le seul pour les vendeurs (`src/designV2/reglage.js`). Il ne vit plus que dans l'ancien DOM, gardé comme échafaudage de bancs (`vrm_banc_dom_ancien`), où cinq bancs le touchent pour éprouver la synchronisation d'un réglage : `nuage`, `main-heure-base`, `deux-appareils`, `coque-parametres`, `benefice-journee`. Le retirer maintenant n'apportait rien de visible et obligeait à réécrire ces cinq preuves de synchro. **Il part avec la dernière branche `!designV2`**, comme `reglage.js` le prévoit déjà (ces cinq bancs passeront alors par Apparence → Sombre).
- **« Sur cet appareil seulement »** (sous le titre) n'est pas reformulé : il ne s'affiche que sur une base non cloisonnée (`CLOISONNE` faux), donc pas en production chez Julien ; le réécrire sans en connaître exactement la portée risquait de dire faux.

**Rouges connus, mesurés identiques sur main et sur la branche le 6 déc.** (aucun de ces bancs n'est en CI) : `coque-parametres` 40, `reglages-premium` 25, `profil-photo` 19, `connexions-oauth` 5, `bugs-totale` 2 (Aujourd'hui, Achats). À reprendre dans un chantier « bancs rouges » à part.
