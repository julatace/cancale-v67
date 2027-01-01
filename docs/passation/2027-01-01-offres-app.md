# 1er janvier 2027 — chaque écran de l'app à la bonne offre (`claude/v21-offres-app`)

Julien : « rien ne doit être laissé au hasard et tout doit être bien classé dans les abonnements ». La règle : `api/_lib/plan-regle.js`, lue par
`src/abonnement/`. Preuves : `scripts/audit-offres-app.cjs` (`--prouve` : mutations), banc `offres-app-ecrans` (390 et 1512).

## Le tableau
✓ ouvert · ◐ limité · 🔒 cadenas ou carte de l'offre · île = « Passer à 19,99 € ». Starter Vinted : l'app ne montre pas ses données (24 déc.).

| fonction | Gratuit | Starter Vinted | Starter eBay | Pro | Elite | où c'est tenu | verdict |
|---|---|---|---|---|---|---|---|
| Aujourd'hui | ◐ détail, sommes 🔒 | carte | ramené à Annonces | ✓ | ✓ | `porteEcranApp`, `useCalculsVite`, `useSommes` | juste |
| Annonces | ◐ | île | ✓ | ✓ | ✓ | `ecranAppOuvert` | juste |
| Annonces : valeur en vente, par groupe, « dorment » | 🔒 Pro | — | 🔒 Pro | ✓ | ✓ | `useSommes` | **corrigé** (910 € lisibles) |
| Ventes, bordereaux | ◐ sommes 🔒 | île | ✓ sommes 🔒 | ✓ | ✓ | `useCalculsEtat` | juste |
| Achats, retraits | ◐ sommes 🔒 | île | île | ✓ | ✓ | `ecranAppOuvert`, `useSommes` | juste |
| Relier un achat | 🔒 Pro | — | — | ✓ | ✓ | `achatsReliesDansOffreApp` | juste |
| Messages | ✓ | île | ✓ | ✓ | ✓ | `ecranAppOuvert` | juste |
| Litiges et retours | ✓ | île | île ; les siens dans Commandes | ✓ | ✓ | `ecranAppOuvert` | à trancher 2 |
| Taux de retour par modèle | 🔒 Pro | — | — | ✓ | ✓ | `useSommesEtat` | **corrigé** (analyse lisible) |
| Stock | aperçu flouté, Pro | île | île | ✓ | ✓ | `stockDansOffreApp` | juste |
| Argent, Statistiques, Ma semaine | 🔒 Pro | île | île | ✓ | ✓ | `calculsDansOffreApp` | juste |
| E-mails | flouté, Starter | ✓ | ✓ | ✓ | ✓ | `offreDeLEcran` | **corrigé** (la carte vendait Pro) |
| Automatisations | ◐ quotas | île | île | ✓ | ✓ | `fermeParOffre` | **corrigé** (« Retirer partout » : Elite, plus Pro) |
| L'IA | flouté, Pro | île | île | ✓ | ✓ | `iaPermise`, portée | juste |
| Mes comptes, D'autres sites | ✓ ; eBay 🔒 Elite | île | ✓ ; Vinted 🔒 Elite | ◐ son site | ✓ | `siteFermeIci`, `passerPorteSite` | **corrigé** |
| Relier eBay (tous les boutons) | 🔒 Elite | 🔒 Elite | ✓ | selon son site | ✓ | `passerPorteSite` | **corrigé** (erreur du serveur) |
| eBay : commandes, messages ouverts par un raccourci | — | — | ✓ | ✓ | ✓ | `ECRAN_DE_PASSAGE` | **corrigé** (proposait Pro) |
| eBay : ventes payées, viré du mois, reçu, par pays, frais du mois | — | — | 🔒 Pro | ✓ | ✓ | `useSommesEtat`, `calculsCoque` | **corrigé** |
| eBay : Clients, fiche acheteur | — | — | 🔒 Pro | ✓ | ✓ | `fonctionFermeeIci('crm')` | **corrigé** (écran « pas su ») |
| eBay : solde, chaque virement, chaque vente | — | — | ✓ | ✓ | ✓ | api/_lib/ebay-gerer.js | juste (23 déc.) |
| Recherche | ✓ | réglages, aide, e-mails | ◐ ni Achats ni Stock | ✓ | ✓ | `indexMontre` | **corrigé** (articles et prix d'achat lisibles) |
| Scanner | ✓ | île | ✓ | ✓ | ✓ | `garderFeuilles` | **corrigé** |
| Studio photo, Publications | ✓ | ✓ | ✓ | ✓ | ✓ | aucune ligne | à trancher 1 |
| À distance | 🔒 Starter | ✓ | île | ✓ | ✓ | `distanceDansOffreApp` | juste |
| Kops dans À distance | 🔒 Pro | — | — | ✓ | ✓ | `fonctionFermeeIci('kops')` | **corrigé** |
| Connexions | ◐ | ✓ | île | ◐ son site | ✓ | `verrouDe` | **corrigé** (liste d'offres d'avant la grille) |
| Premiers pas | ◐ sans N° ni bénéfice | île | île | ✓ | ✓ | `dansOffre` | **corrigé** |
| Démo « Publier sur eBay », « Argent » | pas proposée | — | selon l'offre | selon l'offre | ✓ | src/demos/offrir.js | **corrigé** |
| Parrainage | ✓ | ✓ | ✓ | ✓ | ✓ | `ECRANS_APP_*` | noms **corrigés** |
| Communauté, Mes sites, Masqués, Étiquetage | flouté, Pro | île | île (Mes sites ✓) | ✓ | ✓ | `ecranAppOuvert` | juste |
| Paramètres | ✓ | ◐ | ◐ | ✓ | ✓ | `reglageAppOuvert` | juste |
| Nom de l'offre (menu du compte) | — | Starter | Starter | Pro | **Elite** | `offres.nom.*` | **corrigé** |

Essai : les droits de l'offre essayée. Résilié : ceux de son offre jusqu'à la fin. Impayé : 14 jours, puis aperçu. Fini ou en pause : aperçu flouté, ses
lignes d'avant la fin nettes. Pas su : la dernière offre lue sur l'appareil ; sans elle, aucune somme, aucun cadenas.

## À trancher par Julien
1. **Studio et Publications chez Starter Vinted** : aucune ligne ne les range. Conseil : ouverts, ses 10 annonces IA y passent au téléphone.
2. **« Litiges et retours » chez Starter eBay** : fermé par la liste. Conseil : l'ouvrir (23 déc. : « tu peux voir retours et litiges »).
3. **Annonces Vinted chez Starter eBay** : s'il a aussi des comptes Vinted lus, il les voit. Conseil : ne montrer que son site, garder les colis à envoyer.
4. **Vues et favoris additionnés au Gratuit** (« 662 vues ») : somme ou détail ? Conseil : laisser.
5. **eBay touché par un Gratuit** propose Elite (24 déc.), alors que Starter eBay suffit. Conseil : Starter eBay pour le Gratuit.

## Piège
Un évènement lancé sur `window` appelle ses écouteurs dans l'ordre de pose, même avec `capture` (mesuré) : `garderFeuilles` se pose au chargement.

## Suite : les bancs laissés rouges
Défauts de l'app, corrigés : serveur muet ⇒ un abonné Pro lisait « fermé » (stats, fiche, compta, impayés eBay : `useSommesEtat`, trois états) ;
« Publier un article » d'eBay ne se cliquait pas à l'ordinateur (les ronds du haut prenaient le clic autour d'eux) ; au téléphone, « Retour » rouvrait
le formulaire eBay ; Premiers pas sautait sous le doigt ; le bandeau d'essai passait sous la cloche ; eBay pas relié : deux largeurs.
Bancs périmés, réalignés avec une mutation : `ebay-tableau` N1 N3, `ebay-crm` C3, `espace-ebay` A et J8, `premiers-pas` D S9, `essentiel-extension` E4.
