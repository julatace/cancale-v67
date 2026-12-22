# 22 déc. 2026 — Grille Vinted → Leboncoin, Vestiaire : ce qui manque pour les ouvrir aux clients

Branche `claude/lbc-vc-niveau-22dec` (sur `claude/vinted-seul-22dec` : la règle `plateformesOuvertes`, Vinted seul pour les
clients, Julien garde les quatre). Julien (22 déc.) : « Leboncoin, Vestiaire Collective, c'est pas encore ouf ». Ils
s'ouvriront aux clients quand ils vaudront Vinted (CLAUDE.md §2.11 : l'objet central est l'ARTICLE, chaque site a les mêmes
informations et les mêmes gestes). L'interrupteur : `PLATEFORMES_POUR_TOUS` dans `api/_lib/plateformes-ouvertes.js`.

Sources : relu dans le code au 22 déc. (`src/`, `vinted-sync-extension/`, `EXT_CAPACITES`), en repartant des deux grilles
précédentes — `parite-plateformes.md` (11 nov., côté app) et `2026-12-19-parite-sites.md` §3 (19 déc., côté extension). Rien
n'a été mesuré sur la vraie base dans cette session (aucune lecture de prod).

**Légende** : **fait** · **partiel** (ce qui manque est dit) · **absent** (faisable, pas fait) · **impossible** (le site ne
donne pas l'information, ou règle §3). ★ = comblé par cette branche. [ext] = demande l'extension.

## 1. Informations

| information | Vinted | Leboncoin | Vestiaire |
|---|---|---|---|
| **Annonces en ligne** (lecture complète qui fait foi, « à confirmer » > 24 h) | fait | fait — `lireLbcAnnonces`, règle `<lbc-en-vente-regle>` ; écran commun `src/ecrans/AnnoncesEgalite.jsx` | fait — toutes les pages sur son toucher (5.711 `vcrelirearticles`) ; sinon la page ouverte seulement ⇒ **partiel** tant qu'il ne relit pas |
| Nombre « en ligne » dans l'onglet du site | fait | fait (`vrm_annonces_enligne`, `src/annoncesEnLignePub.js`) | fait (idem) |
| **Ventes** (liste, montant, « vendue » prouvée) | fait | fait — `isSeller === true` seul (`colisLbcVendeur`, 20 déc.), prix en centimes ÷ 100 | fait — `veilleVentesVc` (5.590), `montantRecuVc` (montant pas sûr ⇒ dit) |
| Frise d'une vente | fait (7 étapes prouvées, `src/FriseVente.jsx`) | ★ **fait** (2e lot ; avant : 4 étapes déduites, `friseVenteLue`) — la frise complète dans le détail de la vente, chaque étape LUE seulement (`preuvesFriseCompleteLbc`, src/friseSites.js) ; Leboncoin n'écrit ni le bordereau ni toujours le dépôt ⇒ « pas lu » | ★ **fait** (2e lot ; avant : 4 étapes) — la frise complète au récapitulatif, avec l'étape contrôle quand Vestiaire l'écrit (`preuvesFriseCompleteVc`) |
| Date de vente / de versement (CA déclaré) | fait (versement 450) | **impossible** (versement) : Leboncoin ne la donne pas ⇒ date de vente, règle §5 ; portefeuille lu mais unité pas sue (`lbc_portefeuille`, 21 déc.) | fait (`dateVersementVc`) |
| **Achats** (liste, suivi) | fait | **partiel** : transactions `isSeller: false` relues (21 déc., `transactionsLbcTick`), pas d'écran Achats dédié à parité ; aucune forme « achat » mesurée au-delà de la transaction | fait (`rangerVcAchats`, 5.239) |
| **Colis à expédier** (nombre partout, Colis, widget) | fait | fait (`colisLbcAPoster`) — **impossible** : date limite (Leboncoin n'en donne pas ⇒ jamais « en retard ») | fait (`colisVcAPoster`, `aExpedierVc`) |
| **Bordereau** + impression tamponnée N° | fait | fait (`pdfBordereauLbc`, 5.136) | fait (5.316, frise 5.590) |
| Suivi transporteur, colis parti | fait | fait (e-mails + suivi) | fait (`api/_lib/vestiaire-expedition.js`, 16 déc.) |
| **Codes de retrait** (achats au relais) | fait | **partiel** : e-mail/SMS du transporteur seulement — la transaction n'a ni point ni code | **partiel** : idem |
| **Messages : non lus** dans l'onglet du site | fait | ★ **fait** (avant : aucune tuile) — `src/nonLusSites.js` `nonLusLeboncoin`, tuile Messages de `src/ecrans/EspaceSite.jsx` | ★ **fait** (avant : aucune tuile) — `nonLusVestiaire` (déplacée d'App.jsx telle quelle) |
| Messages : lire les fils | fait | fait (boîte 5.643, fils `lbc_fil_*`) | fait (5.317, Stream) |
| Messages : textes de l'écran | fait (tr) | ★ **fait** (avant : « N messages non lus », « sur N comptes relevés », « pas encore lu », « Compte Leboncoin », les deux pannes écrits en dur en français) — `src/ecrans/MessagesLeboncoin.jsx` | fait |
| **Offres reçues** (lire, « Offres sans réponse », tuile Offres) | fait | ★ **fait** (avant : **partiel** — captées dans les fils `lbc_fil_*.offres` (5.435) et tranchées dans le panneau, mais l'app ne les comptait pas : `nonLus: ['ebay','leboncoin']`) — `src/offresSansReponse.js` (règle du fil `offreLbcEnAttente`, src/offreLbc.js), lecture dans `src/ecrans/Comptabilite.jsx` ; ★ titre, photo, prix de SON annonce (2e lot, lecture projetée `requeteAnnoncesLbc`, par l'id du fil), tuile Offres de l'onglet | fait (`offresVestiaire`, tuile Offres) |
| **Favoris** : qui | fait | **impossible** : Leboncoin donne le nombre, jamais qui ⇒ remplacé par les intéressés (`interessesBoiteLbc`) | fait (cloche, `lireClocheVcFav`, `AimesVestiaire.jsx`) |
| Achats « à retirer » dans l'onglet du site | fait (tuile Achats) | ★ **fait** (2e lot) — case Achats = `vrm_colis_retirer.parSite.leboncoin`, le nombre d'Achats · Leboncoin (`retirerDesSites`, src/retirerSite.js) ; achats du site pas lus ⇒ « — » | ★ **fait** (idem) |
| Prix d'achat, bénéfice, N° par identité | fait | fait (`autresBenefice`, id `lbc:`, réf. `VRM-{n°}` / lien posé à la main) | fait (id `vestiaire:`, `vrm_vc_numeros`) |
| **Compta** (CA, URSSAF, DAC7, export, comptes écartés) | fait | fait (date de vente) | fait (date de versement) |
| Temps pour vendre, ce qui part vite | fait | fait **depuis le 4 déc.** (`datesMiseAutres`, src/delaisSites.js : la vente rejoint SON annonce par `itemId`, `publieeLe` ; même règle `delaisPar` que Vinted ; Statistiques, carte par site) — ⚠️ la 1re version de cette grille le disait « absent » à tort | fait depuis le 4 déc. (`misEnLigne` exacte seulement, jamais `vueDepuis`) |
| Notification « vendu » | fait | fait (robot : « 1 nouvelle vente Leboncoin », 21 déc.) ; **absent** côté e-mail (aucun e-mail de vente Leboncoin appris) | fait (e-mail de vente + robot) |

## 2. Gestes

| geste | Vinted | Leboncoin | Vestiaire |
|---|---|---|---|
| **Publier** | fait | fait (`publierPrepLbc`, fiche préparée ; `partoutfiche` 5.703) | fait (`publierVestiaire`) |
| **Republier** (atelier sur son clic) | fait (3 modes, 5.705 `repubchoix`) | fait (`republierLbcLot` 5.665, retouches 5.743) — ★ « Republier » dans les gestes de l'onglet du site (2e lot, `src/gestesSite.js`) : le lien EXISTANT du panneau (page annonces, action republier), après la porte `peutAgir` ; porte fermée ⇒ éteint, raison dite | **absent** : forme d'envoi jamais mesurée (Vestiaire recrée l'annonce en modération) ; à mesurer par l'observateur des recettes (5.650) |
| **Modifier** (texte, photos) | fait (requêtes de la page, `ECRITURES_MODIF`) | **partiel** : prix seulement par requête ; texte par le formulaire | **partiel** : idem |
| **Prix** (baisse sur son clic / par règle, prix mini) | fait | fait (`baisserPrixLbc`, `baisselbc` 5.409, plancher `src/reglesAuto.js`) | fait (`baisserPrixVestiaire`, `baissevc` 5.410) |
| Masquer / pause | fait (masquer) | fait (pause) | **impossible** aujourd'hui : aucune pause vendeur mesurée |
| Vendue ailleurs ⇒ retirée | fait | fait (pause, allumé par défaut) | **partiel** : avis seulement |
| Supprimer (sur son clic, confirmé) | fait | fait (5.291) | fait (5.539 `vcsupprime`, geste appris) |
| Répondre à un message | fait | fait **après** une réponse à la main (geste appris, `lbcrepondre`) | fait (`vcrepondre`) |
| Messages aux favoris / intéressés | fait | fait (intéressés, 19 déc.) | fait (J'aime, `vcfavmessages`) — ★ « J'aime » dans les gestes de l'onglet du site (2e lot) : le panneau page favoris, après la porte |
| Accepter / contre-offre / refuser | fait | fait (`lbcaccepteroffre` 5.466, `lbccontreoffre` 5.472) | fait (`vcaccepteroffre` 5.467, `vccontreoffre`) |
| Faire une offre à un intéressé | fait | **absent** : écran « Faire une offre » côté vendeur jamais vu (pas inventé) | fait (offre facultative) |
| Acceptation automatique | fait (éteint par défaut, §3) | **impossible** (§3) | **impossible** (§3) |

## 3. Ce que cette branche corrige (côté APP)

1. **La tuile Messages de l'onglet Leboncoin et de l'onglet Vestiaire** (`src/ecrans/espaceNombres.js` `CASES_SITE`,
   `src/ecrans/EspaceSite.jsx` `useNonLusSites`). Avant : Vinted avait 5 tuiles, Leboncoin 2, Vestiaire 3 ; les non lus de
   ces deux sites, relevés par l'extension depuis la 5.153 / 5.299 et affichés sur leurs écrans Messages, n'avaient « aucun
   propriétaire ». Maintenant UNE règle par site, pure, `src/nonLusSites.js` (Leboncoin : un compte vu sous ses deux
   identifiants `{id}` / `lbc-account:{id}` compte une fois ; Vestiaire : la règle d'App.jsx déplacée telle quelle, App.jsx
   l'importe), lue par Messages · Leboncoin ET l'onglet. Une requête projetée (`id=in.(lbc_messages,vc_messages)`, scalaires,
   jamais `select=data`). Trois états : on lit · « — » (rien relevé, lecture ratée ; sa raison sous « Pourquoi ? » avec le
   geste : ouvrir sa messagerie une fois) · le nombre. Jamais 0 pour « pas su ».
2. **Les offres Leboncoin dans « Offres sans réponse »** (Aujourd'hui, Messages → Offres) et la **tuile Offres** de l'onglet
   Leboncoin : la DERNIÈRE offre de chaque fil, de l'acheteur, en attente, montant lu (`offreLbcEnAttente`, la règle déjà
   partagée avec Messages · Leboncoin et le panneau) ; identité = la conversation + l'offre (50 offres identiques sur la même
   annonce = 50 lignes) ; lecture ratée ⇒ Leboncoin nommé « pas su », jamais 0 ; le toucher ouvre le panneau Leboncoin sur
   « offres » (porte `peutAgir` leboncoin/offre, comme Vestiaire). Rien n'est accepté ni refusé depuis la liste (§3).
3. **Messages · Leboncoin parle la langue choisie** : six textes écrits en dur passent par `tr()` (`msglbc.*`, 5 langues).
4. `src/nouveautesLangues.js` était cassé par la fusion de `claude/vinted-seul-22dec` (une accolade perdue après
   `offres-finales` : « Unexpected token ) » — l'app ne compilait plus). Réparé ici ; **à reporter sur `vinted-seul-22dec`**
   si elle est fusionnée seule.

Preuves : `node scripts/audit-lbc-vc-niveau.cjs` (16 verts ; 9 rouges sur l'arbre d'avant ; `--prouve` 8/8 mutations),
`node scripts/audit-offres-sans-reponse.cjs` (18 verts, 7/7),
`node scripts/audit-espace-carre.cjs` (E19, E31 mis à la nouvelle règle ; `--prouve` 26/26), banc
`scripts/bancs/lbc-vc-niveau.cjs` (onglets Leboncoin et Vestiaire rendus, 390 et 1512, clair et sombre).

## 4. Ce qui reste, par valeur (et qui le fait)

**App seule (sans extension)** — ★ faits au 2e lot (22 déc.) :
- gestes de l'onglet du site (Leboncoin « Republier », Vestiaire « J'aime ») ; titre et photo des offres Leboncoin ;
  frise complète Leboncoin / Vestiaire ; retraits Leboncoin / Vestiaire dans l'onglet du site. Le temps pour vendre
  Leboncoin existait déjà (4 déc.). Preuves : `audit-lbc-vc-niveau` (35 verts ; 10 rouges sur l'arbre d'avant ;
  `--prouve` 16/16), `audit-agir-boutons` (inventaire), banc `lbc-vc-niveau`.
- ★ (reprise du 22 déc. soir) la frise parle la langue choisie, tous les sites d'un coup : noms des étapes, « pas lu »,
  « lu », « à faire » et l'état lu par le lecteur d'écran passent par `tr()` AU RENDU (`src/FriseVente.jsx`, clés
  `ventes.frise.*` en 5 langues) ; la règle `src/friseProuvee.js` (copiée dans l'extension et le serveur) n'a pas bougé.
  Contrôle : `audit-lbc-vc-niveau` (frise traduite) — rouge sans la traduction.
- Reste (comme Vinted, pas un écart) : la case Achats des sites ne se remplit qu'une fois Achats (ou Ma journée) ouvert.

**[ext] — demande l'extension (train extension, aucune version changée ici)** :
- **Republier Vestiaire** et **pause Vestiaire** : forme jamais mesurée — Julien fait UNE fois le geste à la main pendant
  que l'observateur des recettes (5.650) tourne ; rien d'inventé avant.
- **Faire une offre (Leboncoin)** : même chose.
- **Modifier le texte** par requêtes (Leboncoin, Vestiaire) comme Vinted (`ECRITURES_MODIF`) : forme d'écriture à apprendre.
- Aucun commit [ext] dans cette branche : les trois écarts ci-dessus demandent une forme pas encore vue (interdit
  d'inventer une adresse) ou une écriture en base nouvelle côté extension à concevoir avec le train.

**Impossible (le site ne le donne pas)** : qui a mis en favori (Leboncoin) ; date de versement et date limite d'envoi
(Leboncoin) ; acceptation automatique hors Vinted (§3).
