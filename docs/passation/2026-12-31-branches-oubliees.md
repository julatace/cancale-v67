# 31 déc. 2026 — Les branches du 29 et du 30 décembre jamais fusionnées

Mesuré le 31 déc. sur `claude/v19-pub` : 63 branches portaient des lignes absentes de la version à sortir. `2026-12-31-passation-generale.md`
marque pourtant ces demandes « VERSION » et montre des captures (07, 09, 10, 20, 24) qui venaient de ces branches-là. Elle nomme aussi la
PR #2436 « Records » ; c'est en fait « studiofix » (déjà dans v19-pub). Tout est réuni dans `claude/v19-reunion`, par de vrais `git merge`.

**Comment lire** : « avant » = lignes ajoutées par la branche et absentes de v19-pub ; « après » = les mêmes, absentes de la réunion.
Ce qui reste absent a été réécrit par une décision plus récente ou fondu dans une ligne commune ; les cas qui comptent sont nommés plus bas.

## 1. Le tableau

### Reprises par `v18-revue-integ-30dec` (fusion d0c5ee70c9)

| branche | avant | après | sort |
|---|---|---|---|
| revue-integ-30dec | 16042/16643 | 500/17600 | fusionnée |
| revue-emails | 2053/2074 | 97/2191 | fusionnée ; 84 lignes : `vrm-mails-regles.js`, e-mails sortis de l'extension le 31 déc. |
| revue-coque | 758/768 | 6/798 | fusionnée |
| revue-colis | 836/850 | 0/947 | fusionnée |
| revue-vinted-ventes | 959/980 | 9/1003 | fusionnée |
| revue-argent-declarer | 444/454 | 1/497 | fusionnée |
| revue-vinted-annonces | 517/529 | 1/542 | fusionnée |
| revue-ebay-commandes | 1384/1421 | 2/1461 | fusionnée |
| revue-automatisations | 1176/1208 | 11/1251 | fusionnée |
| revue-ebay-annonces | 656/675 | 3/714 | fusionnée |
| revue-parametres | 923/955 | 5/1018 | fusionnée |
| revue-favoris | 451/467 | 1/489 | fusionnée |
| revue-argent-resume | 378/392 | 23/419 | fusionnée ; la règle « estimé » est portée dans `src/argentAVenirPart.js` |
| revue-messages | 744/773 | 9/807 | fusionnée |
| revue-onboarding | 748/778 | 4/816 | fusionnée |
| revue-stock | 633/664 | 0/681 | fusionnée |
| revue-abonnement | 861/904 | 10/951 | fusionnée |
| revue-menu | 341/362 | 3/392 | fusionnée |
| revue-vinted-achats | 503/554 | 2/572 | fusionnée |
| revue-api-securite | 518/576 | 3/619 | fusionnée |
| revue-aujourdhui | 929/1039 | 14/1139 | fusionnée ; la rangée « articles à republier » garde la forme du 31 déc. |
| coutures-aujourdhui | 387/435 | 9/484 | fusionnée |
| semaine-site | 153/177 | 8/192 | fusionnée |

### Reprises par `v18-vague2-29dec` (PR #2431, fusion bd2f1249c0)

| branche | avant | après | sort |
|---|---|---|---|
| vague2 | 6369/9470 | 3595/11122 | fusionnée, sauf le moteur de bordereaux ci-dessous |
| bordereaux-pareil | 745/2813 | 3473/3499 | **remplacée** par le bordereau tamponné du 30-31 déc. ; sa garde « abonnement fini ⇒ rien ne s'imprime » est gardée |
| ext-logo-carte | 532/564 | 41/616 | fusionnée ; le lanceur « au trait » est **remplacé** par le logo carré validé le 30 déc. à 21 h 48 |
| favoris-liste | 405/499 | 30/545 | fusionnée ; le réglage « plus de 3 semaines » existait déjà dans v19-pub, la garde du serveur est gardée |
| coutures-sites-bientot | 227/247 | 16/265 | fusionnée ; son retrait des totaux est **remplacé** (voir 2) |
| ebay-beau | 90/90 | 0/105 | fusionnée, sous le dessin eBay plus récent |
| extension-store | 708/767 | 13/923 | fusionnée |
| securite | 944/1050 | 15/1372 | fusionnée |
| robot-anim | 454/484 | 3/530 | fusionnée |
| resume-nuit | 123/135 | 0/143 | fusionnée |
| vitesse | 92/106 | 2/114 | fusionnée |
| aujourdhui-bugs | 580/674 | 13/755 | fusionnée |
| photos-nettes | 390/456 | 0/495 | fusionnée |
| reglages-vinted | 125/173 | 2/188 | fusionnée |
| coutures-vinted-ventes | 220/243 | 0/258 | fusionnée |
| coutures-coque | 267/305 | 2/338 | fusionnée |
| coutures-vinted-annonces | 264/303 | 0/338 | fusionnée |
| coutures-stock-argent | 175/215 | 1/243 | fusionnée |
| coutures-compte-parametres | 237/302 | 9/345 | fusionnée |
| coutures-ebay | 227/390 | 1/435 | fusionnée |

### Fusionnées une par une

| branche | avant | après | fusion | sort |
|---|---|---|---|---|
| progressif | 30/31 | 0/44 | 1c94f24467 | fusionnée ; l'outil seul, appliqué à aucune fonction |
| cles-ci | 175/189 | 0/241 | fefb2a5608 | fusionnée |
| dependances | 129/147 | 0/232 | 5a40740c8f | fusionnée |
| journal-securite | 70/82 | 5/90 | 85e3b24d0c | fusionnée |
| interrupteur | 27/34 | 0/37 | 966497e675 | fusionnée |
| ext-crash, ext-crash2 | 1/107, 0/147 | 1/121, 0/165 | 19c6cb39f1, cb09a84691 | correction déjà arrivée (5.818.1) ; le banc plus complet est gardé |
| creation (Mon style, ISBN) | 769/845 | 2/913 | db438c05c3 | fusionnée |
| filigrane | 941/1039 | 6/1236 | 79e23f5d85 | fusionnée |
| purge | 850/946 | 16/1075 | 8c08c71af4 | fusionnée ; rien ne s'efface tant que `ACCES_OFFERT = true` |
| mails | 1801/1872 | 1744/1968 | 3bb3cd8256 | seul « eBay proposé au démarrage s'il est coché » est repris ; le guide dessiné est **refusé** (Julien, 30 déc. 21 h 28 : « pour les tutos, j'aime pas du tout », de vraies images de Gmail) |
| meilleure (Mes records) | 438/596 | 2/660 | ec618399e2 | fusionnée |
| colisstats | 1018/1116 | 14/1308 | 9fc1f79570 | fusionnée ; l'entrée est en bas de « À retirer » (l'onglet « Retirés » n'existe plus) |
| numauto | 822/902 | 12/975 | 071ac376f6 | fusionnée |
| genbord (« Générer ») | 628/900 | 5/989 | a8d9292238 | fusionnée ; voir les questions |
| achtransp | 255/312 | 2/323 | 21b3362331 | fusionnée |
| activite (Mes messages) | 2328/2474 | 23/2649 | 17f341b474 | fusionnée |
| file | 375/383 | 385/395 | aucune | **remplacée** par le panneau validé le 30 déc. 23 h 34 ; portés à la main (e16ef2d40d) : garde de l'état de l'IA, dernières réponses touchables, photo et prix de secours |

## 2. Corrigé en réunissant

- **Totaux** : le portillon du 29 déc. sortait Leboncoin et Vestiaire de tous les totaux. Ajouté au masquage du 30 déc. (propriétaire
  compris), il aurait effacé les ventes de Julien de l'Argent et de la compta. Décision du 30 déc. appliquée : cachés, jamais nommés, toujours
  comptés (`horsTotauxPour`). Ses ventes Leboncoin LUES par l'extension restent aussi dans « À expédier » et « Toutes », comme dans v19-pub :
  un colis caché est un colis perdu.
- **Bilans** : un colis « à vérifier » prouve encore des ventes ; sinon un bilan « Vendu : — » n'était plus retenu ni signalé.
- « Tout télécharger » et sa restauration n'étaient rangés dans aucune catégorie de Paramètres : invisibles.
- « Mes messages » changeait en silence la langue des réponses de l'IA ; seul un choix enregistré la change (décision du 22 déc.).
- Changer le forfait d'emballage ne refaisait pas les calculs gardés en mémoire.
- Deux pseudos réels retirés des contrôles et commentaires repris.

## 3. Boutons et fonctions

Comparés sur le code (attributs `data-*`, fonctions, clés de texte, commandes), v19-pub contre la réunion : aucun bouton perdu. Les 11 attributs
partis sont 3 renommages, des états qui n'étaient pas des boutons (« Gratuit », « Bientôt ») et des notes. Le nom saisi pour la connexion par QR
et le faux choix « Abonnement » des Factures sont retirés exprès par les revues.

## 4. Décidé et mesuré ensuite

1. « Générer » dans Ventes **reste** (coordination, 31 déc.) : aucun bouton retiré.
2. **Prix posé seul et reçu signé** (décision du 19 nov. : le reçu relié se pose seul). Mesuré sur la copie du 27 déc. :
   - e-mails de **vente** reçus depuis que le verdict est rangé (12 déc.) : **46 sur 46 « authentifie »** ; même fonction, même route et même
     compte que 87 des 88 reçus d'achat de décembre. Les prochains reçus passent donc ; la signature reste une protection ;
   - reçus d'achat déjà rangés : **336, dont 336 sans verdict** (la ligne date d'avant le champ), 219 avec un n° de transaction. Ceux-là sont
     proposés, plus posés seuls ;
   - effet aujourd'hui : **0 prix perdu** (43 articles reliés à un achat, 42 ont déjà leur prix, le dernier n'a pas de reçu).
   - Décidé (coordination, 1er janv.) : un reçu d'avant le verdict se pose seul quand son n° est celui d'un achat de SA liste Vinted **et** que
     le montant est le même au centime (`recuPoseSeul`) : 210 des 219. Les autres restent proposés.
3. **Sans les migrations** (aucune appliquée), écran par écran :

| migration | sans elle | preuve |
|---|---|---|
| 083 charge | l'app demande `vrm_maj_par_la_base_prete`, pas de réponse ⇒ la lecture d'avant (plus lourde), aucun message | `requeteVeille` exécutée sans, non, avec ; `audit-083-charge-sql` |
| 085 espace par compte | aucun plafond de volume ; aucun écran n'en dépend | aucune mention dans `src/` ni l'extension ; `audit-085` 9/9 |
| 086 jetons illisibles | rien ne change. ⚠️ **Ne pas l'appliquer maintenant** : l'extension lit encore `vinted_accounts?select=*` (background.js), elle ne verrait plus ses comptes | lecture du code |
| 087 plafond Studio | pas de plafond par dossier ; le Studio range comme avant | `audit-087` 7/7, `audit-studio-stockage` 13/13 |
| 088 propriétaire en double vérification | rien ne change. ⚠️ Seulement après que Julien a relié son application d'authentification | `audit-088` 6/6 |
| 089 candidatures effaçables | la purge du matin répond « droit », rien n'est effacé ni dit fait ; aucun écran | `audit-candidatures-bornees` 5/5 |

## 5. Reste à faire

- Version, zips, `public/versions` et le texte « 5.820.0 » de `scripts/soumettre-web-store.cjs`.
- `CLAUDE.md`, lignes que les branches ajoutaient : §3 « Sans abonnement » (aperçu 6 mois, puis données effacées, e-mail 30 jours avant) ;
  §9 filigrane visible, purge des inactifs, Mes records, statistiques des colis.

## 6. Lots du 31 décembre et du 1er janvier réunis ici

- v19 : livraison-3 (avec étiquettes), relier, extfeuille, cotis2027, favoris, annonces, ventes, ebay, messages, menu, blanc (sans ses
  essais WebKit temporaires), accompagne, horsligne, onglets, achats (graphique en ligne simple), vitesse-1, bancs.
- v20 : stock, reglages, serveur, publier, nouveau-client, iphone, argent, extension, conformite, boutique, audits-dates, bancs-1 à 3.
- Choix faits en fusionnant : les clés de calcul gardent `cloudReady` et `ebayJamais` ; dans le paquet de la boutique, le résumé de l'IA
  ne montre ni favoris ni réponses automatiques (`sansAuto9`) et les interrupteurs vivent dans Automatisations seulement ; les statuts
  Vinted de l'exemple sont écrits une fois (`src/exempleDonnees.js`), ses messages sont traduits.
- Dehors : v20-serveur-livraison, v20-reglages-b1 et -b2, v19-mesures*, v19-revue (jamais confirmés prêts).
