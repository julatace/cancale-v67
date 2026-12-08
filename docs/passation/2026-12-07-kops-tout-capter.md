# 7 déc. 2026 — Kops : tout capter, par identité (extension 5.577.0)

Julien (7 déc.) : « est-ce que l'extension capte absolument tout sur Kops … Il faut absolument que tout soit parfait,
irréprochable … intégrer les comptes qui sont connectés à Kops et qui ne le sont pas avec l'extension … dans VRM, leurs
achats, absolument tout » ; « sans être sur Vinted avec l'extension » ; « ça doit tout lire, même visuellement … pas
forcément obligé d'exporter » ; « Tout lire » qui clique partout, sauf ce qui écrit.

Branche `claude/kops-tout-capter`. Capacités `kopscapte` et `kopsparcours` (5.577.0). Preuves :
`scripts/audit-kops-capte.cjs` (fond réel + fausse kops.gg, `--mutations`), `scripts/audit-achats-outil-tiers.cjs`
(phase 1, mise à jour : 6 motifs, 3 scripts, phase 2 par identité), `scripts/audit-kops-etats.cjs` (états),
`scripts/audit-paquet-kops.cjs` (la petite « VRM Kops » et le tour entre les deux).

## Ce que Julien doit faire

1. Installer l'extension **5.577.0** (remplacer le dossier, ⟳ dans CHAQUE Chrome).
2. Ouvrir **kops.gg** une fois : Chrome montre la notification « Autorise VRM à lire tes comptes d'achat » (et le
   panneau VRM un bandeau « Autoriser ») → la toucher → **Autoriser**. C'est le SEUL geste, une fois pour toutes.
3. Ensuite tout est **automatique** (mode « Automatique », réglable dans Paramètres → Achats d'un autre outil →
   Lecture : Automatique · Quand je l'ouvre · Éteint) : à chaque visite de kops.gg, « Tout lire » part seul dans un
   onglet de fond ; sans kops.gg ouvert, VRM relit les Achats toutes les 20 à 40 min (onglet de fond refermé ensuite).
   La pastille VRM en bas à droite de kops.gg montre la lecture en cours avec **Pause** et **Arrêter**.
4. Dans VRM : Réglages → « À distance / comptes » montre le tableau **Kops : N comptes, N achats lus, N à relier**, et
   chaque compte Kops pas connecté à l'extension apparaît comme compte d'ACHAT « via Kops ». Les achats sont dans
   Achats, Colis et Compta (étiquette « via Kops »).
5. En secours (ou en plus) : l'export Kops en **CSV** se lit par Achats → menu → Importer (sans extension).
6. **En plus** (conseillé, « si la petite marche pas, la grande… ») : installer la petite **VRM Kops**
   (`public/VRM-Kops.zip`, lien dans VRM → À distance → Kops → « Installer la petite extension VRM Kops ») : un dossier
   `VRM-Kops` à charger comme l'autre ; se connecter dans SA fenêtre (même e-mail et mot de passe VRM). Aucun clic
   « Autoriser » : elle a le droit sur kops.gg d'office. Les deux se relaient seules.

Aucun onglet vinted.fr n'est nécessaire, aucun compte Vinted connecté à l'extension non plus : le compte de rangement
est son compte VRM, le compte d'achat est celui que Kops nomme.

## Automatique (7 déc., Julien : « ca doit etre automatique »)

- **Mode** `vrmTiersMode` : `auto` par défaut (rien choisi = automatique), `ouverture`, `eteint` (SON choix : retire le
  droit, les scripts, le parcours, le réveil). Panneau : Paramètres → Achats d'un autre outil → Lecture.
- **Le droit reste FACULTATIF** (`optional_host_permissions`) et accordé par SON clic sur tiers.html. Un droit d'hôte
  OBLIGATOIRE ajouté par une mise à jour ferait **désactiver l'extension chez lui** par Chrome (« nouvelles
  autorisations ») jusqu'à son accord, et les boutiques le revoient ; `audit-achats-outil-tiers` §A interdit aussi tout
  droit fixe sur ces domaines. On demande donc UNE fois : `tiersVisite` (tabs.onUpdated) voit un onglet kops.gg sans
  droit ⇒ UNE notification `vrm-tiers-autoriser` (`vrmTiersDemande`, jamais redite) + le bandeau du panneau
  (`tiersBandeauHtml`, tant que le droit manque et que l'outil a été vu, `vrmTiersVu`).
- **Visite** : `tiers-parcours.js` dans SON onglet demande `visite` ; le fond lance « Tout lire » dans un onglet de FOND
  (`active:false`, `fermer:true`, `autoDiscardable:false`), une fois par visite (`visiteTab` = son onglet), reprise au
  point noté ; pas si un parcours tourne (frais < 15 min), pas s'il l'a arrêté pendant cette visite, pas < 10 min après
  un parcours fini. Fini ou arrêté ⇒ l'onglet de fond est refermé.
- **Relecture de fond** : réveil `vrm-tiers-relecture` 20–40 min au hasard (`tiersRelectureTick`) : mode `auto`, droit,
  session VRM, pas déconnecté, aucun parcours vivant, AUCUN onglet kops.gg ouvert (il ne l'utilise pas) ⇒ les Achats
  seuls (tous les onglets de la liste, Annulées comprises) en onglet de fond, refermé à la fin ; un parcours mort
  (15 min sans nouvelle) est refermé. **Pas de blocage la nuit** : Julien a refusé le repos de nuit (5.437).
- **Déconnecté** (page /login, ou un mot de passe visible sans rangée) : aucun clic ; `deconnecte` ⇒ notification
  `vrm-tiers-deco` UNE fois par épisode (`vrmTiersDeco`), parcours arrêté et onglet refermé, relecture en attente ; levé
  par une capture ou une page connectée.
- Chrome freine les minuteries d'un onglet de fond (jusqu'à 1/min après 5 min) : une longue lecture de fond peut être
  lente ; c'est pourquoi un parcours n'est « mort » qu'après 15 min sans avancer. À mesurer chez lui.

## L'e-mail de chaque compte (Julien : « si email pour dire quoi est relier a quoi »)

- L'e-mail DU COMPTE (lu dans l'objet du compte : `email`, `mail`, `account_email`… ; page Comptes : UNE adresse sur la
  rangée) est **gardé** (`comptes[k].email`) ; jamais un jeton, un mot de passe, une carte, ni l'adresse d'un vendeur ou
  d'un acheteur (branches jamais lues). Adresse EXACTE : minuscules, sans espace (`tiersEmail`, `adresseExacte`).
- App (`src/kopsCapte.js`) : `liensAdressesKops` (compte ↔ adresse ; une adresse sur deux comptes, ou deux adresses pour
  un compte ⇒ RIEN, dit), `emailsComptesAvecKops` (pose dans `vinted_account_emails` sur le MÊME identifiant Vinted,
  jamais remplacé, jamais sur conflit), `adressesADeclarer` (déclarée dans SON `vrm_email_owners` comme une adresse qu'il
  a déclarée, `source: 'kops'`, relu-fusionné-réécrit par comparer-échanger ; lecture ratée ⇒ rien). Branché :
  `relierAdressesKops` (App.jsx, `onCloudReady`, une fois par ouverture). Le serveur met en quarantaine une adresse
  déclarée par deux vendeurs : elle ne change jamais de main. Pour un vendeur qui n'est pas le propriétaire de
  l'installation, l'adresse reste à PROUVER (lien de preuve : son geste, rien n'est envoyé seul).
- Écran : Réglages → Kops : « compte ↔ adresse ↔ N achats », « N adresse(s) sur deux comptes : rien relié ».

## États (Julien : « je veux vraiment que achat annuler en cour etc soit capter que tout soit parfait »)

Règle `src/kopsEtats.js` (preuve `scripts/audit-kops-etats.cjs`, 13 mutations). Lu sur un CHAMP MACHINE, dans l'ordre :
code de l'outil (`codeStatut` : colonne « Statut (code) », `status_key`…, un `status` écrit comme un code) → code
Vinted (`statutCode` : « Statut Vinted (code) », `vinted_status_code`… ; seulement 230, 220/≥500, 430, 440, 450, déjà
mesurés dans VRM) → libellé AFFICHÉ exact (badge de la rangée, onglet actif ; table `LIBELLES`, la même dans
tiers-forme.js). Rien de reconnu ⇒ `inconnu` + la valeur (onglet « À vérifier »). L'état le plus FRAIS gagne
(`etatLuLe` ; un fichier : la fin du jour de son nom, jamais après l'import), champs d'état remplacés en bloc.

| état VRM (`_etatKops`) | codes de l'outil (ex.) | code Vinted | libellés exacts (ex.) | écran Achats | onglet |
|---|---|---|---|---|---|
| en_cours | pending, created, processing | — | En cours | En cours | Préparation |
| paye | paid, payment_validated, to_ship | 230 | Payée, Préparation | Payé | Préparation |
| envoye | shipped, dropped_off | — | Expédiée, Envoyée | En route | Livraison |
| transit | in_transit, out_for_delivery | — | En transit, En livraison | En route | Livraison |
| retirer | ready_for_pickup, available_for_pickup | — | Prêt à retirer, À retirer | À retirer | À retirer |
| livre | delivered, picked_up, to_validate | — | Livrée, À valider | Arrivé | À valider |
| termine | completed, finished, closed | 450 | Terminée, Finalisée | Arrivé | Terminées |
| annule | cancelled, payment_failed, expired | 220, ≥ 500 | Annulée, Paiement échoué | Annulé | Annulées |
| rembourse | refunded | — | Remboursée | Remboursé | Annulées |
| retour | return_requested, returning | 440 | Retour en cours | À renvoyer | Litige |
| litige | dispute, suspended | 430 | En litige, Litige en cours | Litige | Litige |
| non_reclame | not_collected, returned_to_sender | — | Non réclamée | Retourné à l'expéditeur | Litige |
| inconnu | tout autre | autre | tout autre | État inconnu (valeur) | À vérifier |

Annulé / remboursé : visibles dans « Annulées » (jamais supprimés), phase « cancelled » (hors dépense, hors « à
recevoir »), jamais « à retirer ». Un achat repassé d'annulé à actif est remis. ⚠️ Les CODES de l'outil n'ont jamais été
vus : la table est celle des codes probables + « ready_for_pickup » (vu dans son export) ; un code nouveau s'affiche
« État inconnu : <code> » — l'ajouter à `CODES_OUTIL` (et rien d'autre).

## Deux paquets, un seul lecteur (Julien : « fait une intermediaire » ; « juste comme ca si la petite marche pas grande on perd pas de temps »)

- **UNE source** : `vinted-sync-extension/`. La **grande** (`public/VRM-extension.zip`) garde tout, dont la lecture de
  Kops (droit FACULTATIF, demandé une fois). La **petite** (`public/VRM-Kops.zip`, dossier `VRM-Kops/`, nom « VRM Kops »,
  numéro `5.577.0.1`, affiché `5.577.0-kops`) est **fabriquée** par `scripts/zip-extension.cjs` →
  `scripts/_paquet-kops.cjs` : son `background.js` = `globalThis.VRM_KOPS_SEUL = true;` + les déclarations de
  `background.js` dont la lecture de Kops et la connexion ont besoin (tri par dépendances sur l'arbre syntaxique, ordre
  de la source, 201 déclarations, ~98 Ko) + `scripts/extension-kops/kops-fond.js` (remplaçants des fonctions Vinted,
  aiguillage des messages, réveils). Les autres fichiers sont ceux de la source octet pour octet (`tiers-*.js`,
  `vrm-ui.js`, `popup.js`), `popup.html` reçoit `paquet-kops.js` devant (la fenêtre sait qu'elle est la petite : même
  connexion e-mail + mot de passe + double vérification, puis la carte « Tes comptes d'achat » : qui lit, le mode,
  « Tout lire » ; ni « Relier par vrm.center », ni Google/Discord, ni panneau Vinted).
- **Droit** : la petite a `kops.gg` en `host_permissions` OBLIGATOIRES (aucun clic) ; aucun hôte Vinted / Leboncoin /
  eBay / Vestiaire, aucun script de contenu fixe, aucun canal externe. Elle n'écrit RIEN chez Vinted.
- **Le tour** (ligne `kops_lecteur`, comparer-échanger, `tiersDecisionTour` pure) : chacune **bat toutes les minutes**
  (`vrm-tiers-battement`). La tenante renouvelle et publie le **point** de sa lecture en cours. Tour sans battement
  depuis **4 min** ⇒ libre : l'autre le prend **seule, sans clic**, relit la ligne des achats avant d'écrire, et
  **reprend la lecture au point noté** (onglet de fond). La **petite a la priorité** : présente et en état de lire, elle
  reprend la main. Éteinte, droit retiré, déconnectée de VRM ou de Kops ⇒ le tour est **rendu tout de suite** (`bat: 0`).
  Juste avant chaque écriture, le tour est **revérifié** (jamais deux lectrices qui s'écrasent). L'autre **se tait** :
  ni capture rangée, ni pastille sur kops.gg, ni notification ; sa fenêtre dit « L'autre extension VRM lit ».
- **L'app** (À distance → Kops) dit qui lit : « Lu par la petite extension VRM Kops » / « Lu par l'extension VRM » /
  « Secours : la petite ne répond plus, la grande a pris le relais » / « Aucune extension ne lit » (dernier signe) ;
  la ligne des achats porte `lecteur`. Lecture projetée (`lireLecteurKops`, jamais `select=data`).
- **Numéros** : la petite porte le numéro de la source + « .1 » ; `audit-extension-zip` vérifie le zip (un dossier,
  fabriqué depuis la source, numéro) et qu'une version déjà servie n'a pas changé `_paquet-kops.cjs` ni `kops-fond.js`.
  `paquets-boutiques` : la petite n'est pas dans les boutiques (rien à changer).
- **Preuves** : `audit-paquet-kops.cjs` (P paquet, V aucune écriture Vinted et aucun identifiant non déclaré, C le vrai
  fond fabriqué se charge et range, T les deux actives ⇒ une seule ; on coupe la petite ⇒ la grande reprend (secours) ;
  la petite revient ⇒ elle reprend ; éteinte ⇒ rendu ; on coupe la grande ⇒ la petite reprend au point ; aucun achat
  perdu ; A l'app) — 15/15 mutations rouges.
- **À mesurer chez lui** : un onglet de fond de Chrome freine ses minuteries (la lecture peut être lente) ; le
  battement d'une minute réveille le service worker (Chrome le permet depuis la version 120).

## Ce qui est capté pour sûr

Deux sources, la même règle (identité Vinted exigée, sinon rien) :

**(1) Les réponses que la page kops.gg reçoit** (fetch, XHR, WebSocket ; n'importe quel hôte appelé par la page — l'API
peut vivre sur un autre domaine) — `tiers-forme.js` §PHASE 2 :
- **Achat** : n° de transaction et/ou id d'article Vinted (obligatoire), titre, prix (centimes ; un nombre entier ou sans
  devise ⇒ `montantIncertain` : montré, jamais posé comme prix d'achat), devise (autre que EUR ⇒ écarté, compté),
  statut et formulation Vinted, dates (commandée, expédiée, disponible, livrée, limite), transporteur, n° de suivi,
  point relais (nom, adresse du POINT seulement), code de retrait, photo, tailles, nombre d'articles, n° de conversation,
  compte d'achat (pseudo + identifiant Vinted). Une VENTE (rôle vendeur) est écartée.
- **Compte** : pseudo, identifiant Vinted (sous un nom Vinted explicite, jamais l'`id` interne de Kops), état (Actif,
  Quarantaine, Inactif). **Jamais** l'e-mail, un jeton, un mot de passe, la carte : les branches `email`, `token(s)`,
  `credentials`, `session`, `auth`, `card(s)`, `payment` ne sont jamais parcourues, un texte avec « @ » n'est jamais lu,
  et le relais puis le fond refont la liste blanche.
- **Conversation** : seulement le lien n° de transaction ⇒ n° de conversation (aucun message).
- Une réponse qui parle d'achats sans rien donner de sûr ⇒ son chemin réduit dans `inconnues` (pour la mesure) ; les hôtes
  d'API d'autres domaines ⇒ leur nom dans `ailleurs`.

**(2) La page affichée** (lecture seule, MutationObserver) — même fichier, §(2) :
- rangée d'achat **avec son identité** (lien `vinted.xx/items/{id}`, lien `…/transactions/{n°}`, ou attribut
  `data-transaction-id` / `data-item-id`…) : photo (img https), titre, prix « 25,63 € » (incertain), transporteur +
  n° de suivi (lien du transporteur), statut (mots connus), « Dépassé », date JJ/MM/AAAA, code « code : … », compte
  (pseudo exact d'un compte déjà lu) ;
- rangée **sans** identité : complète un achat déjà identifié par un n° EXACT (transaction ou suivi) écrit dedans,
  sinon rien et comptée **« à relier »** (« ouvre la commande pour la relier ») ;
- **fenêtre d'une commande** (`[role=dialog]`, `[aria-modal=true]`) : son identité à ELLE ⇒ code de retrait, suivi,
  « Dépassé » ;
- **page Comptes** : lien `vinted.xx/member/{id}-{pseudo}` + l'état écrit dans la rangée (jamais l'e-mail).

Sélecteurs appris : rangées `tr, [role="row"], li, article, [data-row]` ; onglets `[role="tab"]`, `[role="tablist"] a|button` ;
fenêtre `[role="dialog"], [aria-modal="true"]` ; liens Vinted (items, transactions, member) ; liens transporteur
(Mondial Relay, Chronopost, Relais Colis, Vinted Go, Colissimo/La Poste, DPD, InPost, UPS, GLS, BRT, Poste Italiane, Evri).

**Rangement** (`background.js` §PHASE 2) : ligne `harvest_{compte VRM}_achats_tiers_t3`
(`{ achats: { 'tx:N'|'item:N': rec }, comptes: { 'id:N'|'p:pseudo': … }, ecartes, inconnues, ailleurs }`), lire-fusionner-
réécrire : la ligne relue d'abord ; **lecture ratée ⇒ rien écrit** (gardé sur l'appareil, réessayé au paquet suivant).
Un achat = une identité (fusion par n° de transaction puis id d'article ; un statut ne recule pas ; un prix sûr n'est
jamais remplacé par un prix de la page). Un compte = un identifiant (le pseudo seul rejoint l'identifiant). Un complément
ne crée jamais d'achat. Seul l'onglet kops.gg (cadre principal, cette extension, outil allumé) est écouté.

**Côté app** : `src/kopsCapte.js` (pur) revérifie tout, marque « via Kops », réunit fichier importé et page par identité
(`fusionImportesEtCaptes`) ; `lireAchatsImportes` (App.jsx) rend les deux réunis à Achats, Colis, Compta ;
`listeComptes` (src/comptesAjoutes.js) : un compte Kops au même identifiant qu'un compte connecté = la même rangée ;
sinon compte d'ACHAT « via Kops » (jamais relié par le pseudo). Tableau : `src/kops/KopsResume.jsx` (écran À distance).

## « Tout lire » (`tiers-parcours.js`, `tiersParcours` du fond)

SON bouton ⇒ onglet dédié kops.gg ; étapes Comptes (`/accounts`), Achats (`/purchases`), Messages (`/inbox`) ; chaque
onglet, tout défilé, chaque page suivante ; aux Achats chaque commande ouverte (« Suivi du colis », « Détails du
produit »), puis « Fermer »/Échap/retour ; aux Messages aucune conversation ouverte (elle serait marquée lue).
Clics : **liste blanche** (onglet, rangée, ouvrir, page suivante, fermer) ; refusés : acheter, ajouter, supprimer,
actualiser, exporter, envoyer, accepter, refuser, gérer/groupes, paramètres, enregistrer, valider…, toute icône sans nom,
tout lien hors de kops.gg, tout lien de rangée vers une action (`buy`, `auto`, `settings`, `add`, `export`, `delete`…).
1 à 4 s au hasard ; Pause / Reprendre / Arrêter (voile VRM plein écran) ; reprise à l'étape, l'onglet, la page et la
rangée notés (un arrêt ne déplace pas le point) ; une commande Terminée/Annulée déjà complète n'est pas rouverte.

## Import CSV de l'export Kops (secours)

Reconnu : `;`, virgule décimale, signe moins, BOM, dates JJ/MM/AAAA HH:MM **heure de Paris**, fichier
`kops-purchases-<onglet>-AAAA-MM-JJ` ⇒ « via Kops ». Un « Excel » qui est un CSV avec BOM passe ; un vrai `.xlsx` est
refusé avec « Exporte-le en « CSV brut » ». Identité = **ID de transaction** (sinon ligne écartée, raison dite) ; un
lot n'est jamais divisé. **Colonnes à cocher** : ID de transaction, ID des articles, Compte, ID du compte, Rôle,
Article / Titres des articles, Tailles, Prix, Devise, Frais de protection acheteur, Statut, Statut (code),
Statut Vinted (code), Transporteur, Numéro de suivi, Point relais, Adresse du point relais, Commandée le, ID de
conversation. Inutiles (ignorées) : Adressé à, Total hors taxes.

## Ce qui attend la mesure (chez lui, une fois installé)

- L'**hôte et les noms de champs réels** de l'API Kops : la ligne `harvest_…_forme_tiers_t3` (forme seule) et
  `ailleurs` / `inconnues` de `harvest_…_achats_tiers_t3` les diront. Si `inconnues` se remplit, un nom est à ajouter
  (liste K_* de tiers-forme.js) — jamais deviné.
- La **structure de la page** (rangées, attributs, adresse d'une commande) : si « à relier » reste haut, ouvrir une
  commande suffit, ou un attribut à apprendre.
- Si l'export « Excel » de Kops est un CSV ou un vrai `.xlsx`.
- Les montants : tant qu'ils arrivent en nombre entier ou sans devise, ils restent « incertains » (montrés, pas prix
  d'achat) ; le CSV ou une réponse avec `EUR` les rend sûrs.
