# 19 déc. 2026 — Clic partout : chaque écran, chaque bouton

Demande de Julien (19 déc.) : « teste en conditions réelles les différents boutons, absolument tout ».
Branche `claude/clic-partout-19dec`. Données INVENTÉES seulement (dépôt public), aucune écriture vers la base
(toutes les écritures sont simulées par le banc).

## Le banc

`scripts/bancs/clic-partout.cjs` ouvre chaque écran, chaque feuille et chaque onglet, puis clique chaque élément
(au plus `MAX_PAR_ECRAN`). Il tourne en 390 px tactile sombre (`390s`), en 390 px clair (`390c`), en 1512 px sombre
(`1512s`) et en 390 px sombre en anglais (`390s-en`). Il enregistre C1/C2 (erreur, écran tombé), C3 (clic mort),
C6 (cible < 44 px), C7 (texte coupé), C8 (français dans une autre langue), C13 (feuille qu'on ne ferme pas), C15
(lien vers un ancien écran). S'y ajoutent les SCÉNARIOS (`MODE=scenarios`) et les PROFILS de vendeur (`MODE=profils`).

| passe | écrans | clics |
|---|---|---|
| 390s | 63 | 449 |
| 1512s | 69 | 482 |
| 390c | 63 | 361 |
| 390s-en | 64 | 361 |
| parties a+b (premier passage) | 64 | 561 |

**Environ 2 200 clics.** Aucun écran tombé (C1/C2), aucun clic mort (C3), aucune feuille qui ne se ferme pas (C13).
Planche de contact (63 écrans, 390 sombre) : faite dans le dossier de travail de la session (pas dans le dépôt).

## Corrigé (chaque correctif a un contrôle rouge sur le code d'avant ET rouge par mutation)

| défaut | où | contrôle |
|---|---|---|
| Statistiques « Où je vends ? » : 0,00 € pour eBay ou Vestiaire alors que le site n'est PAS lu | `src/statsPanorama.js` `eurSiteConnu`, `StatsQuestions.jsx` | `audit-stats-site-pas-su` |
| Bandeau Solo « choisis le compte qui vend » sur chaque écran pour un vendeur Leboncoin seul ou à un seul compte Vinted | `src/abonnement/PlansSoloPro.jsx` `plateformesAChoisir(x, autres, nVinted)` | `audit-solo-bandeau-un-compte` |
| Annonces (téléphone) : titre sur deux lignes qui chevauche la ligne du N° | `src/natif/v3.css` (padding de la grille) | banc `annonces-finition` L3 |
| Studio : « Terminer » à 34 px de haut | `src/atelier/atelier-vente.css` | banc `cibles-clic-partout` T1 |
| Baisser : la pastille « € » à 40 px de large (la règle hors couche perdait contre `min-width:0 !important` de la couche vrm-v3) | `src/agir/agir.css` (dans `@layer vrm-v3`) | banc `cibles-clic-partout` T2 |
| Quoi de neuf « Sans N°, le tampon… » menait à l'ancien écran `sales` (0 vente) | `src/nouveautes.js` (`tab: 'ventes'`) | `audit-quoi-de-neuf` |
| En anglais, les âges de lecture restaient en français (« Read il y a 1 h », « il y a 22 min ») | `src/App.jsx` (`ageCourtVc`, `ilYaCourt`, `depuisFr`, `quandFr`) + `autoT.moinsHeure` en 5 langues | `audit-age-langue` |

## Pas corrigé (reste à faire, par ordre d'importance)

1. **Messages** : `?tab=messages&site=leboncoin` montre les conversations Vinted (l'écran v4 n'a pas de filtre de site).
2. **Base injoignable** : Ventes est vide sauf la pastille « Hors ligne » ; Aujourd'hui garde un « Imprimer les
   bordereaux » actif qui mène à ce Ventes vide.
3. **Anglais (C8)** : textes encore en français — Annonces Leboncoin/eBay (« en ligne », « Depuis ton ordinateur »,
   « Annonce Vinted ↗ », « vendu », « Ouvrir sur Vinted », « Aucun brouillon eBay », « 1 pas encore lue »), la phrase
   promo eBay, le séparateur « Aujourd'hui » de la feuille Messages, les questions de l'aide Communauté, « Compte non
   identifié » (`src/comptesLies.js:124`, `src/dac7Comptes.js:102`), la phrase Organisation, les lignes de la feuille
   e-mail (« Rangé avec le colis n° », « Ajouté aux colis à expédier · vente n° »), « Ouvrir » dans Comptes liés.
4. **Anglais (C6)** : « Translate » et « Clear » sous 44 px.
5. **Textes coupés (C7)** à 390 px : pseudos longs de Comptes liés, « Où sont ces articles dans le stock »,
   « 69 bordereaux déjà traités » ; à 1512 px l'étiquette « bordereau prêt » d'un e-mail.
6. L'ancien écran `?tab=sales` (« Aucune vente / CA 0,00 € ») ne se joint plus que par une adresse tapée.
7. Sans abonnement : « Imprimer 6 bordereaux » a l'air actif ; le geste est bien bloqué et la carte le dit (voulu).

**Achats** : la capture de Julien (19 déc., « pourquoi j'ai ça ») a été reproduite avec des données inventées
(« À régler · 1 » à moitié sous la barre de titre, « Colis à vérifier » en double, le trou de ~120 px, « À vérifier »
sans raison pour les codes `sms_inconnu`/`sans_suivi` que `mentionVerif` ne connaît pas, la silhouette de chaussure
sur un blazer, « Transporteur inconnu », « ≈ 4 j » sans libellé). **Rien n'a été codé ici** : l'écran Achats est
refait par la branche `claude/achats-refonte-19dec`. Piste utile pour elle : `mentionVerif` (`src/retraitsVue.js`)
ne traduit que 5 des 7 états (`delai_depasse`, `trop_long`, `sans_code`, `transporteur`, `doute_meme_relais`) ;
`sms_inconnu` et `sans_suivi` tombent sur « À vérifier » sans raison. Le groupe « À régler » (`src/designV2/aRegler.js`)
porte `retrait-a-verifier` sur l'onglet achats alors qu'AchatsV3 a déjà sa ligne « N colis à vérifier ».

## Jugé légitime ou dû aux données du banc

- Journée « CA 0,00 € » sur l'onglet Jour (aucune vente ce jour-là dans le banc).
- Achats : titres répétés sur 3 comptes, « 120 En cours / 120 Finalisés » (forme du banc).
- « Les abonnements ouvrent bientôt » sur Annonces sans abonnement (paiement fermé, voulu tant qu'editeur.js est vide).

## Matrice des scénarios (attendu / observé)

| fonction | cas | attendu | observé |
|---|---|---|---|
| Republier | extension connectée | atelier, choix des articles, lancer | OK |
| Republier | extension absente | bouton éteint + raison, rien envoyé | OK (juge du banc corrigé) |
| Republier | sans abonnement | extrait, flouté, aucune action | OK |
| Modifier une annonce | extension connectée | feuille, envoi simulé | OK |
| Modifier une annonce | pas connectée | lecture seule + raison | OK |
| Baisser le prix | %, € | pastilles ≥ 44 px, plancher dit | corrigé (€ à 40 px) |
| Messages aux favoris | connectée / pas connectée | file sur clic / bouton éteint | OK |
| Accepter une offre | confirmée | confirmation puis envoi simulé | OK |
| Contre-offre | sous le plancher | refus sauf SA case + confirmation | OK |
| Imprimer les bordereaux | base OK | PDF simulé | OK |
| Imprimer les bordereaux | base injoignable | dire la panne | NON (reste 2) |
| Codes de retrait | comptoir, « Retiré » | annulable | OK |
| Studio | ouvrir, Terminer | Terminer ≥ 44 px | corrigé |
| Stats « Où je vends ? » | site pas lu | « — » | corrigé |
| Stats | site lu à 0 | 0,00 € | OK |
| Quoi de neuf | chaque ligne | mène à un écran vivant | corrigé (`sales` → `ventes`) |
| Langue anglaise | âges, dates, montants | dans SA langue | âges corrigés, reste 3 |
| Messages | `site=leboncoin` | conversations Leboncoin | NON (reste 1) |
| Feuilles | chaque feuille | se ferme (×, retour) | OK |
| Sans abonnement | chaque écran | extrait net, reste flouté, `inert` | OK |
| Essai | chaque écran | tout ouvert, bandeau d'essai | OK |

(35 lignes au total dans le rapport du banc ; toutes OK sauf les trois « NON » ci-dessus.)

## Profils de vendeur

| profil | écrans réservés au propriétaire (pilotage, signalements, demandes d'aide, /admin) | bandeau Solo |
|---|---|---|
| nouvel utilisateur | fermés (→ Paramètres / Aujourd'hui) | non |
| Leboncoin seul | fermés | non (corrigé : il apparaissait) |
| eBay seul | fermés | non |
| un compte Vinted (Solo) | fermés | non (corrigé) |
| plusieurs comptes Vinted (Solo) | fermés | oui, voulu |
| Pro | fermés | non |

`serveur` et `adistance` restent ouverts aux vendeurs : ce sont des fonctions vendeur.

## PR #2277 (questions posées)

- **« 0,00 € Dépensé »** sur Achats : dû au banc (achats lus et vides, colis venus des e-mails seulement), pas un défaut.
- **« Contenu pas encore lu » répété sur chaque carte** : dans le vrai design il n'est pas répété en long ;
  RetraitsPoints dit « Contenu pas encore lu » en court et un « Pourquoi » par rangée. Le regrouper une fois par point
  reste du polissage (les bancs de retrait J6 et Z.pourquoi exigent le « Pourquoi » par rangée). #2277 ne touche pas
  RetraitsPoints.

## Relancer

```
CONFIGS=390s MAX_PAR_ECRAN=10 SHOTS=/tmp/... BANC_PORT=24140 node scripts/bancs/clic-partout.cjs
MODE=scenarios node scripts/bancs/clic-partout.cjs
MODE=profils node scripts/bancs/clic-partout.cjs
node scripts/audit-stats-site-pas-su.cjs --prouve
node scripts/audit-solo-bandeau-un-compte.cjs
node scripts/audit-age-langue.cjs
node scripts/bancs/cibles-clic-partout.cjs
```

## 2e tour (19 déc., demande du coordinateur) — ce qui est fait

Chaque point a un contrôle rouge sur `origin/main` (8ecf8b2f6, archivé et construit à part) ET rouge sous mutation.

| point | correction | preuve |
|---|---|---|
| Messages `?tab=messages&site=X` | `src/messagesSiteLien.js` : le lien pose une demande (60 s), Messages filtre sur CE site sans toucher au choix retenu ; « Seulement Leboncoin · Tout voir » au téléphone ; un toucher sur la rangée des sites ou « Tout voir » la lève (`leverSiteMessages`), un lien vers Messages sans site aussi. ⚠️ La demande n'est PAS consommée à la lecture : l'écran se monte parfois deux fois, `site=vinted` retombait sur tous les sites (vu au banc). Texte vide juste (« Aucune conversation ici » sous « Toutes ») | banc R1a/R1b, audit M1–M10 |
| Base injoignable | Aujourd'hui : « Bordereaux pas lus » éteint (`data-v2-geste-jour=panne`, texte entier à 390 px), le toucher ne mène plus à Ventes vide ; Ventes : la ligne de panne dite UNE fois (`data-ventes-panne`, `CacheSiV2` ne la cache plus) ; toutes les lignes de panne de la coque par `tr('v4.panneLecture')` | banc R2, R3, audit P1–P5, L3 |
| Anglais | Leboncoin (résumé « Finalised · Pending · Read … », montants `monnaieI18n`, « N to publish on Leboncoin », « already found online », « Vinted listing ↗ », « Publish on Leboncoin — From your computer », « items ready to publish »), eBay (état « online · N d / removed from eBay », photos, observateurs, « No eBay drafts », « N not read yet », « Open on Vinted », la phrase des frais de promotion), la ligne de fraîcheur (« checked just now »), le séparateur de jour d'une conversation (« Today », « 1er » en français seulement : « 1 de diciembre »), noms et âges des comptes liés, journal des e-mails (`je.*`), Organisation, la feuille d'aide (131 textes, `src/i18n/aideContenu.js`) | banc R5 ×4, R10, audit L1–L8, C1–C5, J1–J2, O1, `audit-aide-langues` |
| Cibles 44 px | « Translate » (couche `vrm-v3`, mesuré DANS la conversation : 62×40 sur main), « Clear » (`min-width`) | banc R6a/R6b, audit T1–T2 |
| Textes coupés | options du stock de Ventes sur deux lignes (`vv-opt-deux`), geste d'un e-mail à 1512 px (`.n-mail-geste` ne cède plus), pseudo d'une conversation dans Mes comptes et titre d'une annonce eBay (Vendre en Europe) sur deux lignes. « Accounts » (67>62) : mesuré pendant l'animation de la page poussée, 67/67 au repos — pas un défaut | banc R7, R8, R9, audit X1–X3 |
| `?tab=sales` | redirigé vers Ventes (`ECRANS_REDIRIGES`, d'où qu'on vienne) | banc R4, audit S1–S2 |

### `solo-plateformes` et `plans-solo-pro` : dérive des bancs, aucun défaut du produit

Construits sur main avec les bancs mis à jour : **verts sur main comme sur la branche** ; leurs mutations
(`BANC_MUTATION=horsplan`, `=autres`) les rendent rouges (18 rouges chacun). Trois dérives, aucune vérification retirée :
1. l'abonnement ne s'ouvre plus par `localStorage vrm_reglages_vue` (catégories du 15 nov., abonnement dans « Mon compte »
   le 6 déc.) mais par `?tab=settings&vue=abonnement` ;
2. le Bouton natif s'éteint par `aria-disabled`, plus par `disabled` ;
3. Ventes s'ouvre sur « À envoyer » : la liste de toutes les ventes et l'aperçu hors offre (« Passe à Pro ») sont sous
   « Toutes » ; le banc y va (toucher rejoué jusqu'à ce que « Toutes » soit montré) et juge l'aperçu MONTRÉ (l'ancien
   écran en garde une copie cachée sous `CacheSiV2`, qui ne compte plus).
⚠️ Ces deux bancs servent `dist/` de leur propre arbre (pas `BANC_DIST`) : pour main, les copier dans l'arbre archivé.
La vente « à envoyer » d'un compte hors offre reste dans « À envoyer » : voulu (§5, un colis caché est un colis perdu).

### Ce qui reste (pas dans la liste du coordinateur)

- Les FICHES d'aide (`aideFiches`) et les articles HTML de `public/aide/` restent en français.
- D'autres phrases françaises sur les écrans Leboncoin et eBay en anglais (la carte « retirer de Vinted » d'eBay,
  « payée », les tuiles « En cours / Finalisées » des ventes Leboncoin, « Pas encore lues : ouvre « Mes transactions » »).
- « How? » à 43×44 sur les offres eBay (source non trouvée) ; « Pending · 1 » coupé à 390 px dans la bande Leboncoin
  (le français « En attente · 1 » l'est aussi : mise en page de `BandeChiffres`).
- Achats : rien touché (branche `claude/achats-refonte-19dec`), y compris « In progress / Completed / Cancelled » et
  « Purchase receipts by email » coupés.

```
node scripts/bancs/clic-restes.cjs          # 15 contrôles (BANC_DIST=<dist> pour un autre arbre)
node scripts/audit-clic-restes.cjs --prouve
node scripts/audit-aide-langues.cjs --prouve
node scripts/bancs/solo-plateformes.cjs ; BANC_MUTATION=autres node scripts/bancs/solo-plateformes.cjs
node scripts/bancs/plans-solo-pro.cjs ; BANC_MUTATION=horsplan node scripts/bancs/plans-solo-pro.cjs
```

## 3e tour — « Imprimer » sur la rangée (demande de Julien, priorité)

Julien : « je voudrais le bouton imprimer à côté de l'article. Parce que là, je suis obligé de cliquer. Et quand j'appuie sur
imprimer, ça reste sur l'onglet imprimé et les informations et je dois quitter cet onglet-là pour pouvoir voir le truc que je
dois imprimer ».

| quoi | où |
|---|---|
| UNE fonction : `imprimerLigne(cle, ev)` — la ligne du lot de CETTE vente (même identité, mêmes tampons, même papier, même garde des N° §5) ; prêt ⇒ `ouvrirPdfLot` DANS le toucher ; sinon `attendrePuisOuvrir` (visionneuse ouverte au toucher sur ordinateur) ; `{ seule: true }` ⇒ ni « Tout est sorti ? » ni rien d'autre devant ; marqué imprimé à l'ouverture | `src/ecrans/Comptabilite.jsx` (après `reimprimerUn`) |
| Préparation d'avance au téléphone : une fois le lot prêt, les pages des 6 premiers bordereaux en sont extraites (`extraireBordereaux`, aucune lecture de plus) ; `gestes.imprimerPret` | idem, effet sous `imprimerLigne` |
| `gestes.imprimerLigne` (toutes plateformes, ligne de lot avec PDF) ; le `gestes.imprimer` de la fiche Vinted passe par elle (sauf compte pro : bordereau + facture, chemin d'avant) ; une vente déjà partie demande toujours d'abord (`confirmerSiDejaParti`) | `rangsEnvoyerNatif` |
| La touche `.sb-touche` « Imprimer / Imprimé » (44 px), au bout de la rangée (téléphone) et dans la colonne « Bordereau » (ordinateur) ; la petite imprimante « imprimé » et le « Imprimé » de la colonne Statut ne se répètent plus quand elle est là | `src/natif/ecrans/Ventes.jsx` `BoutonImprimerLigne`, `VentesBureau.jsx`, `src/natif/v3.css` |
| Un bordereau qui s'imprime referme la fiche (téléphone) et le volet (ordinateur) : `vrm:vn-imprime` | `Ventes.jsx`, `VentesBureau.jsx` |
| La touche figée au toucher (`data-imprime`) est rendue dès que le PDF est ouvert (plus de roue 30 s) | `montrerApres` |

Le glisser « Imprimer » de la rangée (9 déc.) n'est pas touché : il appelle le même geste.
Banc `scripts/bancs/imprimer-ligne.cjs` (21 contrôles, 390 iPhone et 1512) : vert sur la branche, rouge sur `origin/main`.
Reste : un bordereau déjà imprimé (hors du lot d'office) n'est pas préparé d'avance au téléphone : son toucher passe par
« Ouvrir le PDF » (un toucher de plus) ; la première fois, sans papier choisi, la question du papier passe d'abord.
