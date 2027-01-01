# L'app accompagne (31 déc. 2026, branche `claude/v19-accompagne`)

Exécution de `2026-12-31-revue-critique.md`. Rien n'est en ligne : captures avant / après à montrer à Julien d'abord.

## Fait, par constat
- **1** Installation : zip pris ⇒ les pas s'ouvrent, le premier est coché, « VRM attend l'extension… », « Copier l'adresse ». Fiche de la boutique : même écran, rien à refaire quand `EXTENSION_STORE_URL` existera (`src/parcoursNouveau/Demarrage.jsx`).
- **2, 7** Statistiques et Étiquetage ne renvoient plus ailleurs : l'instance cachée lit et publie ce qui manque ou a plus de six heures (`src/calculs/fond.js`), l'écran dit « VRM calcule… », puis le chiffre ou « Réessayer ».
- **3, 4, 10** Extension : « VRM ne répond pas encore » avec Réessayer ; un seul compte d'automatisations ; un site fermé dit une phrase et ouvre Vinted.
- **5, 21, 22, 24** Notifications (« cet appareil ne reçoit rien »), « Tout va bien ? » (à régler d'abord), Premiers pas (étapes faites repliées), L'IA (ce qu'elle fait, tant qu'il n'y a rien).
- **6** Carte Starter : quatre droits ouverts, le reste sous « Tout voir ».
- **8, 16, 17, 29** Publier : la première étape ne montre que les sources ; en série, « Valider » mène au suivant, un seul avant / après, le compte en premier.
- **9, 32** Compte neuf : le même dessin partout, trois étapes, exemples ; à l'ordinateur aussi ; un vendeur eBay seul n'y voit ni Vinted ni l'extension (`src/premiersPas/etapesVide.js`).
- **12, 13** Automatisations : une rangée quand c'est éteint, « Allumé sur … », combien tournent.
- **15** Stock : « Il te manque N places ».
- **18, 19, 20** Statistiques : une seule période, qui commande les cases ; « Mes achats » et « Mon argent » ; « Ce que tes chiffres disent » (`src/graphes/conclusions.js`, trois au plus, chacune avec sa base et sa preuve) ; une seule année ⇒ plus de « Meilleure année » identique au total.
- **31** Modifier plusieurs annonces : « 12 annonces · 2 comptes · prix 540 € → 480 € » avant d'enregistrer. **36** Aide et e-mails sans « ambre ».

## Constats corrigés
- L'onglet Annonces de l'extension à 390 était bon : l'outil de capture ne chargeait pas `vrm-pages.js` (réparé, `scripts/bancs/outils/vue-ext.cjs`).
- **31** Le compte était déjà sur chaque ligne ; il manquait le résumé. **35** Le bouton dit déjà « Mis à jour il y a… ».
- **28** « Photos en vrac » est le mot de Julien : gardé. **30** Les aperçus de notifications restent (sa demande).

## Reste
- **11** (Mes comptes, un seul endroit), **23** (republication à la main), **34** (fenêtre de l'icône), **14** et **33** (à décider), **25, 26, 27** (mêmes fichiers que `v19-reunion` : après sa fusion).
- Animations : la grille des étapes, la coche d'installation, la liste « À racheter » et « VRM calcule… » sont faites ; le vol vers la case existait déjà ; restent la période, la publication site par site, l'automatisation qui monte et le maintien pour supprimer.

## Contrôles
`scripts/audit-accompagne.cjs --mutation`, `scripts/bancs/ext-revue-31dec.cjs`, `scripts/bancs/coup-doeil-app.cjs`. Les contrôles d'archive sont rouges tant que le zip et la version ne sont pas refaits (à l'intégration).

⚠️ 1er janv. 2027 : plusieurs contrôles écrits avec l'année en dur rougissent depuis minuit (factures « FA-2026-… », date courte « ven. 12 nov. », limite de l'heure), sans rapport avec cette branche.

## 1er janv. 2027 · Les trois questions (« applique tout », réversibles)
1. **L'IA de l'extension** lit, Automatisations règle. Avant → après :
   - « Écrire aux favoris », interrupteur et « Régler » → Automatisations › « Messages auto aux favoris » (même réglage, sa confirmation) ; la page Favoris garde le sien.
   - « Répondre aux messages », interrupteur, essai avant d'allumer → Automatisations › « Réponses de l'IA » (le même interrupteur, le même essai) ; un refus s'y dit aussi.
   - « Répondre aux offres » → Automatisations › « Accepter les offres » et « Négocier par paliers », et la page Offres (règle, IA).
   - Restent dans L'IA : l'état des trois, ce qui part, ce qui t'attend, le journal, les autres comptes, UN « Régler ».
2. **Inscription** : e-mail, mot de passe, 18 ans, conditions. Pays : une carte en tête d'Argent, une fois, comptes créés depuis le 1er janv. 2027 sans réponse (`paysADemander`, `src/pays.js`) ; prérempli, confirmé par lui. Prénom : Parrainage, avis, Paramètres → Mon compte. Parrainage et code créateur : « J'ai un code » ; un lien de parrainage garde sa carte.
3. **Statistiques de l'extension pas publiées** : une phrase et « Calculer », plus six « — » (un chiffre manquant seul garde son « — »).

« Créer une annonce » : l'état et « Marquer mes photos » apparaissent sous les photos dès la première (étape 1). Sans photo, ils n'ont rien à faire.

Rouges expliqués : « Vendu aujourd'hui » et `charge-navigateur` couraient autour de minuit (la vente « il y a une heure » était hier ; le widget se redate une fois par jour) ; contrôles rendus indépendants de l'heure, aucun défaut de l'app. `compte-pro-siret` : l'année, corrigé sur `claude/v19-livraison-3`.
