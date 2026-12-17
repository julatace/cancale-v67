# 17 déc. 2026 — « Mes sites », suite (branche `claude/sites-suite-17dec`, empilée sur `claude/brancher-sites-17dec`)

Julien : « parfait, simple comme l'iPhone et l'onglet Ma journée, peu de mots » ; sa plus grande question : « comment les
utilisateurs vont savoir qu'il faut se connecter à Leboncoin, eBay, Vestiaire ». La branche `brancher-sites` a posé
« Mes sites » (un site, son état, un geste). Celle-ci fait les points de l'audit UX que l'autre avait laissés.

## Ce qui change

| point | avant | maintenant | où |
|---|---|---|---|
| **S1.5 Mes comptes** | « Vinted · dans les totaux » d'abord, « Autres sites » en vrac ; Leboncoin nommé « Moi » ; l'interrupteur sans mot | UN groupe par site, ordre fixe Vinted · Leboncoin · eBay · Vestiaire ; chaque compte : son pseudo LU, son état (« Lu il y a 2 h », « Lu par la connexion eBay », étiquette À ouvrir/Délié), l'interrupteur avec son mot « Dans les totaux » (sous l'interrupteur, dans la cible) ; un site choisi sans compte garde sa place : « Pas relié · Relier » → Mes sites ; la raison de l'interrupteur UNE fois sous « Pourquoi ? » | `src/aDistance/comptesParSite.js` (règle pure), `EcranADistance.jsx` `groupesComptesV4`, `Rangee` `interrupteur.etiquette` |
| « Moi » | le libellé du menu de Leboncoin pris pour un pseudo | un libellé de menu (« Moi », « Mon compte », « Profil »… 5 langues) n'est JAMAIS un nom : le compte retombe sur son numéro (rien deviné) | `src/comptesLies.js` `nomLu` (dans `comptesLbcLies` et `nomCompteLie`) |
| **S1.6 espaces Leboncoin et Vestiaire** | une liste de trois rubriques | comme l'espace eBay : un en-tête (le compte, Relié/À rouvrir, lu quand, « Ouvrir ↗ »), QUATRE cases (en ligne · à envoyer · ventes du mois · messages), puis les gestes | `src/ecrans/EspaceSite.jsx`, `src/mesSites/espace.js` |
| **S2 un seul nom** | « Brancher VRM », « Extension », « Connexions de l'extension », « Plateformes » pour le même endroit | **Mes sites** = l'endroit (la catégorie de Paramètres aussi, et tous les chemins « Paramètres → Mes sites → … ») ; **Extension** = l'extension (menu, titre de sa page, premiers pas « Relier l'extension ») ; **Navigateurs** = la page des navigateurs où elle tourne | i18n fr/en/es/it/de (script : clés + chemins) |
| barre latérale | « Mon compte · 3 comptes Vinted » | « 5 comptes · 3 sites » : le total publié par Mes comptes (son propriétaire, `vrm_comptes_total`, + `sites`) ; pas encore publié sur cet appareil ⇒ « 3 comptes Vinted », dit comme tel | `src/aDistance/comptesTotal.js` `phraseComptesLaterale` |
| Connexions | « Aucun navigateur » sous « Tu as la 5.500 » ; « 5.375.0 → 5.647.0 » ; « Lecture seule » sur chaque compte | l'extension de CE navigateur répond sans installation publiée ⇒ « Ce navigateur : l'extension est là… » ; « À jour » / « À mettre à jour » (les numéros au survol) ; un cadenas par compte (sa raison au survol et au lecteur d'écran) et la raison commune UNE fois ; « Une nouvelle version est prête » (MajExtension) | `src/connexions/EcranConnexions.jsx` |

## Ajouter un compte, par site (audit des textes n° 20, demandé ensuite)

- Mes comptes : dans le groupe de CHAQUE site, une rangée « Ajouter un compte » (eBay ⇒ la connexion officielle `relierEbay({ ajout: true })` ;
  Vinted, Leboncoin, Vestiaire ⇒ la feuille d'ajout, partie de ce site : `FeuilleAjout` `siteInitial`). Un site choisi sans compte : la même
  rangée, « Pas relié » dessous.
- Stock, import sans compte Vinted : « Aucun compte Vinted. » + « Ajouter un compte » (→ Mes comptes).
- Tranché le 17 déc. (relecture) : la rangée par site suffit, le grand bouton « Ajouter un compte » du bas est RETIRÉ (§7, aucun
  doublon). Sans aucun compte et sans « Où vends-tu ? », les quatre groupes s'affichent, chacun avec sa rangée. `audit-ajout-compte`
  (G), `une-verite` (1) et `ajout-compte` exigent désormais UNE entrée « Ajouter » dans le groupe de CHAQUE site (même « Pas relié ») et
  aucune ailleurs ; mutations : rangée qui manque, attribut qui manque, grand bouton qui revient ⇒ rouge.

## Relecture des captures (17 déc.)

- « Dans les totaux » dit UNE fois, sur la ligne du titre du premier groupe, au-dessus des interrupteurs ; chaque interrupteur garde
  « Dans les totaux : pseudo » comme nom.
- Jamais un identifiant à l'écran : un compte sans pseudo lu est « Compte Leboncoin 1, 2… » (rang stable par identifiant,
  `rangsSansPseudo`) — Mes comptes, l'en-tête de l'espace, Navigateurs.
- Avatars : la photo de profil si elle est lue, sinon le logo du site seul (`AvatarCompte sansInitiale`) — plus de lettre.
- 1512 : 16 px sous le titre (Mes comptes, espaces), comme au téléphone ; la colonne est celle de Réglages (438 → 1318).
- « En ligne » Leboncoin : « Mes annonces » jamais lue (ligne absente) ⇒ « — », plus 0 (`enLigneAutres`, src/delaisSites.js, la
  règle de Statistiques aussi) ; lue en entier et vide ⇒ 0. Banc : scénario `lbcjamais`.

## Les nombres des cases (aucune règle neuve)

- **En ligne** : `lireAutresSitesStats().enLigne` (src/lectureAutresSites.js — la règle de Statistiques, `enLigneAutres`).
- **À envoyer** : `valeurChiffre('aposter')` sur CE site (la publication `vrm_colis_aposter` de Ventes ; absente ou > 12 h ⇒ « — »).
- **Ventes du mois** : `valeurChiffre('ventes')` sur CE site (carte des chiffres, date de vente).
- **Messages** : les fils « à répondre » de chaque compte, `filsLbcDe` / `filsVcDe` (src/aDistance/miroir.js, la règle de Mes comptes).
- Trois états partout : squelette pendant la lecture (place gardée), « — » quand on ne sait pas (jamais 0), le nombre.

## Preuves

- `node scripts/audit-mes-comptes-sites.cjs` : 42 verts ; `--prouve` : 14/14 mutations attrapées ; sur l'arbre de la base
  (`git archive origin/claude/brancher-sites-17dec`) : 22 rouges.
- Banc `scripts/bancs/mes-comptes-sites.cjs` (BANC_DESIGN_V2=defaut) : C (Mes comptes), E (espaces), N (Connexions), L (barre) à
  390 et 1512, clair et sombre ; captures regardées.
- Audits voisins verts : traduction, quoi-de-neuf, mes-sites, boutons, icônes, article-pas-paire, couleurs, a-distance,
  ajout-compte, brancher-vrm, comptes-*, connexions-extension, espace-ebay, onglets-choix, textes-courts. Rouges déjà rouges
  sur la base : audit-coherence (historique git superficiel), audit-premiers-pas D4b.

## Geste de Julien

Aucun.
