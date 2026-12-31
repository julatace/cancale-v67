# Revue de structure — VRM, veille du lancement (30 déc. 2026)

Base : `claude/v18-ext-5819b-29dec` (ed44975869). Branche : `claude/v18-lancement-30dec`.
Méthode : lecture du rangement réel (`src/parametres/categories.js`, `src/parametres/categoriesV4.js`,
`src/ecrans/Reglages.jsx`), calcul des rangées qui tombent dans le « filet » sans titre (script
`/dev/shm/tmp-me/lanc/reste.mjs`), puis rendu à 390 tactile et 1512 (captures `lancement-*.png`).
Leboncoin et Vestiaire sont supposés cachés (branche `v18-bientot`) : non jugés ici.

## A. Le premier écran de Paramètres

Aujourd'hui : carte du compte, puis 10 catégories en 3 rubriques.

| rubrique | catégories |
|---|---|
| Au quotidien | Comptes et sites · Automatisations · Prix et offres · Colis et bordereaux · Stock et numéros · Argent et compta · Notifications |
| Affichage | Apparence et langue |
| Plus rarement | Données et sécurité · Aide |

Incohérences :

1. **Les e-mails n'ont pas de catégorie.** « Ma boîte e-mail », « Mon adresse VRM », « Recevoir tes
   ventes par e-mail » et « Colis annoncés par SMS » sont un groupe « Ce que VRM lit » DANS
   « Comptes et sites ». Pour un nouveau, relier sa boîte est la 3e étape du démarrage : il faut la
   trouver d'un coup d'œil.
2. **Trois portes pour une seule chose (la boîte e-mail).** « Ma boîte e-mail » (écran E-mails →
   Relier), « Mon adresse VRM » (feuille) et « Recevoir tes ventes par e-mail » (feuille) mènent
   toutes trois au même transfert. Deux noms différents pour la même adresse (« adresse VRM »,
   « adresse de réception »).
3. **« Prix et offres » est une catégorie de deux rangées** (« Comment protéger tes prix ? »,
   « Offres acceptées seules »). Ce sont des réglages d'automatismes (le plancher que respectent
   les baisses et les offres automatiques) : à leur place dans « Automatisations ».
4. **« Argent et compta » ne mène pas aux factures.** Le geste attendu de Julien (« compléter
   Ma facture ») et la facture Pro vivent dans Argent → Factures ; aucune rangée de Paramètres n'y
   mène. Le nom dit « compta », l'écran dit « Argent » et « Factures ».
5. **Le pays fiscal (« Pays ») tombe dans le filet** sous le statut, sans titre : c'est pourtant la
   première question d'un statut fiscal.

## B. Rangées qui tombent dans un groupe sans titre (le « filet »)

Calculé sur le code (rangées nommées dans `CATEGORIES` mais pas dans `PAGES_V4`) :

| catégorie | rangées au bas, sans titre |
|---|---|
| Comptes et sites | `messites` (Mes sites), `ebay-compte-ebay` |
| Colis et bordereaux | `ebay-etiquettes` |
| Argent | `pays` |
| Notifications | `choix-notifs` (Tes notifications), `statut-abo` |
| Apparence | `ordre-sites` |
| Données et sécurité | `sheets`, `usage-aide` |
| Aide | `robot-guide`, `mes-demandes`, `boite-idees`, `premiers-pas-anim`, `demos` (+ 4 rangées propriétaire) |

« Tes notifications » (l'écran qui montre chaque notification) arrive EN BAS, après les
interrupteurs qu'il explique. « Mes demandes » et « Boîte à idées » sont hors de « Obtenir de l'aide ».

## C. Le même réglage, ou presque, à deux endroits

| quoi | où | constat |
|---|---|---|
| Sites et comptes | « Mes sites » (`messites`), « Mes comptes » (`liens`), « Sites affichés » (`mes-plateformes`), « Réglages Vinted » | quatre rangées voisines ; « Mes sites » tombe en bas, sans titre |
| Revoir l'aide des débuts | « Configure VRM », « Bien démarrer », « Revoir les guides », « Bilan d'une minute », « Premier colis », « Aides de l'accueil », « Conseils », « Revoir les premiers pas », « Démos » | 9 rangées pour revoir des guides ; deux (premiers pas, démos) hors de la sous-page « Revoir les guides » |
| Nom du démarrage | carte d'Aujourd'hui « Bien démarrer · 3/3 » ET parcours plein écran « Bien démarrer » (9 pages) | deux choses différentes, un seul nom |
| E-mail d'essai | feuille « Mon adresse VRM » ET étape « Vérifie que ça marche » du parcours | le même essai (même clé `vrm_essai_adresse_reception`) |

## D. Noms différents pour la même chose

| app | ailleurs | |
|---|---|---|
| E-mails, téléphone : « Tout · Colis · À vérifier » | E-mails, ordinateur : « Tout · À traiter · Non lus · Ventes · Colis · Codes de retrait · Offres · Achats » | le même filtre s'appelle « À vérifier » au téléphone et « À traiter » à l'ordinateur ; « Non lus » est caché sous « ⋯ » au téléphone |
| E-mails de l'app : rubriques `RUBRIQUES_BOITE` | Onglet E-mails de l'extension : « À retirer · Ventes · Bordereaux · Colis en route · Offres et messages · Remboursements et litiges · Autres » (`RANGS_TRI`) | deux classements pour la même boîte ; la route sait déjà filtrer par rang (`tri=`) |
| Catégorie « Compte et abonnement » | carte « Mon compte » de la barre latérale | |
| « Argent et compta » | onglet « Argent », page « Factures » | |
| « Mon adresse VRM » | « adresse de réception » (messages d'erreur du serveur, « Réglages → Mes adresses de réception ») | le chemin cité par le serveur n'existe plus |

## E. Écrans joignables seulement par un chemin caché

- **Organisation** : seulement Paramètres → Stock et numéros → Organisation (voulu, CLAUDE.md §3). OK.
- **Automatismes (`?tab=automatisations`)** : rangée « Automatismes » de Paramètres et barre de l'ordinateur. OK.
- **Facture Pro / « Ma facture »** : seulement Argent → Factures. Aucun lien depuis Paramètres, ni
  depuis la feuille « Bravo, ton compte Vinted est pro » une fois fermée (« Tout reste dans Argent → Factures »).
- **Le statut fiscal pour un vendeur Vinted Pro** : aucun parcours ne relie « compte Pro lu » →
  SIRET → statut → taux URSSAF → factures. Les pièces existent (`vintedPro.js`, `CompteProSiret.jsx`,
  `regime`, `FacturePro.jsx`) mais rien ne les met dans l'ordre.

## F. Le démarrage d'un nouveau

- Carte « Bien démarrer » d'Aujourd'hui : 3 étapes prouvées (extension connectée, compte relié,
  premiers chiffres). **Les e-mails n'y sont pas**, alors que sans eux : date limite estimée,
  aucune alerte téléphone (texte de l'app, PiecesEcrans).
- Le parcours plein écran (9 pages) ne demande pas non plus la boîte e-mail.

## G. Le tuto e-mail

- Chaque étape porte une **fenêtre dessinée** (« Gmail · exemple dessiné ») et un tuto animé
  (souris dessinée, voix) : Julien les a refusés (« nul », il veut de VRAIES images de Gmail).
- Les libellés des étapes sont ceux des pages d'aide officielles relevées le 6 nov.
  (`docs/passation/2026-11-06-onglets-c.md`) ; support.google.com n'est pas joignable depuis cette
  session (réseau) : relecture du jour impossible, à refaire quand l'hôte est permis.
- L'étape « Vérifie que ça marche » prouve que l'ADRESSE reçoit (e-mail d'essai écrit droit à
  VRM), pas le TRANSFERT : la preuve du transfert (`etatFiltre`) n'est dite qu'après, en petit.

## H. Profondeur

- Au téléphone, le plus profond : Paramètres → Aide → Obtenir de l'aide → Mes signalements (3 niveaux
  sous Paramètres). Acceptable ; aucune page à 4 niveaux.

## Corrections décidées (étape 1)

1. Nouvelle catégorie **E-mails** (id `emails`) : Ma boîte e-mail, Mon adresse VRM, Ventes par
   e-mail, Colis par SMS (+ import propriétaire). Sortie de « Comptes et sites ».
2. **Prix et offres** devient un groupe titré d'**Automatisations** (mêmes rangées, mêmes liens).
3. **Argent et factures** : le titre, + une rangée « Mes factures » (Argent → Factures), le pays en tête.
4. Plus aucun groupe sans titre là où une rangée a un sens : « Mes sites » en tête de Comptes,
   « Tes notifications » en tête de Notifications, « Mes demandes » et « Boîte à idées » dans
   « Obtenir de l'aide », « Revoir les premiers pas » et « Démos » dans « Revoir les guides »,
   `sheets` dans « Mes fichiers », `ordre-sites` dans « Écrans ».
5. Catégories du premier écran (11 → 10 + la carte) : Comptes vendeurs · E-mails · Automatisations ·
   Colis et bordereaux · Stock et numéros · Argent et factures · Notifications · Apparence et langue ·
   Données et sécurité · Aide.
6. E-mails : un seul jeu de noms (téléphone = ordinateur), « Non lus » visible partout.

---

## Ce qui a été fait (30 déc., branche `claude/v18-lancement-30dec`, non fusionnée)

### Paramètres, la structure livrée (11 catégories, aucune rangée supprimée)
Mon compte · Comptes et sites · **E-mails** · Automatisations · Colis et bordereaux · Stock et numéros · **Argent et factures** ·
Notifications · Apparence et langue · Données et sécurité · Aide.

| rangée | avant | après |
|---|---|---|
| Ma boîte e-mail, Mon adresse VRM, ventes par e-mail, SMS, import | Comptes et sites › « Ce que VRM lit » | **E-mails** (sa catégorie) |
| Comment protéger tes prix ?, Offres acceptées seules | catégorie « Prix et offres » (2 rangées) | Automatisations › groupe titré « Prix et offres » |
| Mes factures (nouvelle rangée, ouvre Argent → Factures) | rien (Factures joignable seulement par Argent) | Argent et factures |
| Vinted Pro (nouvelle rangée, ouvre le parcours) | rien | Argent et factures |
| Pays | filet sans titre | Argent et factures, en tête |
| Mes sites, eBay compte, étiquettes eBay, choix des notifs, statut d'abonnement, ordre des sites, Sheets, usage de l'aide, robot, demandes, boîte à idées, premiers pas, démos, 4 rangées du propriétaire | filet sans titre en bas de leur catégorie | chacune dans sa page (`PAGES_V4` / sous-pages) |

Chemins « Paramètres → … » réécrits (aide, centre d'aide, textes d'audit, protection des prix, support, route serveur
`api/email-rattacher.js`). ⚠️ `src/relierBoite.js` garde « Comptes et sites → Ma boîte e-mail » : il est recopié dans
l'extension (`vrm-mails-regles.js`) ; à changer avec la prochaine version de l'extension, puis
`node scripts/recopier-mails-extension.cjs --recopie` (l'exception est dite par `audit-liens-ecrans`).

### E-mails
- Tuto : les fenêtres DESSINÉES sont retirées (Julien : « nul »). Chaque étape montre le libellé EXACT à toucher (pastilles) et
  garde l'emplacement de sa vraie capture (`src/tutoCaptures.js`, clé = la clé de l'étape sans « relier. », fichier dans
  `public/tuto/captures/`). Le tuto animé ne paraît que quand le vrai film de la messagerie existe (`src/tutoVideo.js`).
- ⚠️ Libellés Gmail non revérifiés aujourd'hui : support.google.com n'est pas joignable depuis la session (réseau). Les libellés
  viennent du relevé du 6 nov. (`2026-11-06-onglets-c.md`). À vérifier en priorité : « Ne pas afficher dans la boîte de réception »
  (`relier.sc.boiteEviter`), que Gmail en français nomme peut-être « Ignorer la boîte de réception (Archiver) ».
- « Tester » : l'étape d'essai existante (e-mail d'essai, VRM guette son arrivée côté serveur) ; l'écran « Reçu » dit aussi si
  le transfert depuis la messagerie est vérifié (`etatFiltre`).
- Écran E-mails au téléphone : « Tout · Non lus · Colis · À traiter », les mêmes mots qu'à l'ordinateur (avant : « À vérifier »
  d'un côté, « À traiter » de l'autre, et « Non lus » caché dans « ⋯ »). Aucun e-mail caché ni retiré.

### Vinted Pro
Feuille « Vinted Pro » (Paramètres → Argent et factures) : 1. Ton pays · 2. Ton statut · 3. Ton compte Pro · 4. Tes factures.
Pays et statut sont vérifiés par VRM (pays POSÉ, `regimeFiscal()` ≠ null — jamais deviné) ; compte et factures n'ont pas de
coche (VRM ne peut pas les vérifier d'ici) : un chevron vers l'écran. Rien de juridique ajouté. Règle : `src/vintedProParcours/regle.js`.

### Bien démarrer
Quatre étapes : extension · compte · **boîte e-mail** · premiers chiffres. La boîte est prouvée par le SERVEUR (un e-mail reçu à
l'adresse VRM, `dernier` de `/api/email-rattacher?mode=adresse-unique`), lue seulement pour un compte neuf ; muette ⇒ pas su.

### Preuves
`node scripts/audit-lancement-structure.cjs` (11 règles, toutes rouges sur `ed44975869`, `--prouve` : 10 mutations) ;
`scripts/bancs/lancement.cjs` (P1–P6, 390/1512, clair/sombre). Audits suivis : parametres, liens-ecrans, ux-reglages,
demarrage-guide (`--prouve` 14/14), offres-un-ecran, ia-cinq-idees ; bancs mis à jour : parametres-coherence,
reglages-inventaire, premier-contact, ux-reglages, emails-mail, tuto-boite, ticket-prix-achat, saisie-serie-prix.
