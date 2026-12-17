# 17 déc. 2026 — les bancs et la CI jugent le VRAI design (lot ci-vrai-design)

Branche `claude/ci-vrai-design-17dec` (+ trois branches d'agents fusionnées : `-nav`, `-urssaf`, `-colis`).

## 1. Le problème

`scripts/bancs/_garde-reseau.cjs` posait `vrm_banc_dom_ancien=1` sauf `BANC_DESIGN_V2=defaut` : l'app rendait le DOM
d'avant le 17 nov. (`designV2App=false`), qu'AUCUN vendeur ne voit, et aucun workflow ne passe `BANC_DESIGN_V2`.
Toute la CI des bancs mesurait une fiction : des règles jugées sur des écrans retirés (l'ancienne « Ma journée » et sa
liste « À faire », le tableau d'Achats, la carte URSSAF de Ma journée…), et des défauts du vrai design jamais vus.

## 2. Ce qui change

- **Le défaut s'inverse** (`_garde-reseau.cjs`) : l'app rend SON design. Le DOM d'avant ne se demande plus que par un
  choix EXPLICITE : `BANC_DESIGN_V2=ancien` (toute la course) ou un banc qui pose `vrm_design_v2='0'` (design-v2.cjs le
  fait pour comparer). `BANC_DESIGN_V2=defaut` reste accepté (c'est le défaut).
- `python3 -I scripts/ci-controles.py --diff origin/main` : **identiques** (1 472 contrôles, mêmes réglages, aussi
  bloquants). Rien de retiré, rien de rendu non bloquant, aucune exception ajoutée à `audits-exceptions.json`.
- Deux aides partagées (agents) : `scripts/bancs/_vrai-design.cjs` (`vraiDesign(ctx|page)`) et `_a-regler.cjs`
  (la publication « À régler » et sa rangée) — elles font la même chose pour épingler le design ; à réunir un jour.
  ⚠️ `sessionStorage.banc_defaut_v2` posé par un script d'init du banc N'ÉPINGLE PAS (la garde l'a déjà lu).

## 3. Inventaire (les 98 entrées des 3 parts Chromium de `verifier.yml`, sous `BANC_DESIGN_V2=defaut`)

Lancé comme la CI (`scripts/lancer-bancs.cjs`, 3 à la fois) sur le `dist/` de `origin/main` (c6327206), ce conteneur
(4 cœurs, ~100 min). **29 rouges, 69 verts.** Le point de départ (DOM d'avant) est vert : les PR du 17 déc. passent la
CI (ex. securite-captures, securite-reauth). WebKit (`bancs-webkit`, non bloquant) : **pas lancé** (aucun WebKit dans
ce conteneur) — à jouer en CI sur la PR.

| banc (entrée CI) | cause | état sur la branche |
|---|---|---|
| navigation-tache | sélecteurs du DOM d'avant (ancre « À retirer » vide, tableau d'Achats derrière « ⋯ → Liste détaillée », rangées à l'ordinateur, achats Leboncoin en tuiles) | **réparé** (120/0 DOM d'avant ; vrai design 118/2 = défaut **D1**) ; mutation : sans le geste, sélecteur Leboncoin faussé ⇒ K, L rouges |
| lectures-locales, rendus-coque, rendus-moteur, francais-filet@ECRANS=journee,… | le prédicat « Ma journée affichée » de `vitesse.cjs` ne lisait que `data-vendu-mois` | **réparé** (`vitesse.cjs` : la tête `[data-v2-chiffres]` sortie de « encours ») — 13/0, 12/0, 8/0, 9/0 |
| budget-vitesse@ECRANS=journee,… | même prédicat ; puis le poids | prédicat réparé ; restent 2 rouges de BUDGET (Ma journée +2 % neuf, +8 % 2ᵉ ouverture) — chantier de `claude/demarrage-leger-17dec` |
| tout-va-bien-sondes | au téléphone, la ligne des alertes vit en tête de Messages (rond Messages d'Aujourd'hui) | **réparé** (4 → 0, capture regardée) |
| barre-achats (A9) | le Menu s'ouvre par le rond « grille » `[data-v4-grille-menu]` | **réparé** (8 → 0) |
| registres | PDF/Tableur derrière le « ⋯ » de la rangée | **réparé** à 1512 ; 390 rouge = défaut **D2** |
| iphone-reprise | O3 : colonnes v4 (`_journee-tient.cjs`) ; R1 : compte dans le « ⋯ » d'Achats ; R2 : ancre | **réparé** (O3, R1) ; R2 rouge = défaut **D1** |
| sans-filigrane | la question vit dans Annonces · À régler (19 nov.) ; Aujourd'hui ne publie qu'une fois ses lectures arrivées (le banc ne servait ni ventes, ni achats, ni boîte) | banc **réparé** (vert DOM d'avant) ; vrai design rouge = défauts **D3**, **D4** |
| statut-fiscal | le rappel URSSAF vit dans « À régler » d'Argent ; A et B passaient sans rien juger | **réparé** (+ mutations) |
| declare-urssaf | « C'est déclaré » sur la carte URSSAF d'Argent → Déclarer | **réparé** (9 rouges → 53/53) |
| imprimer-compte-exact (C5) | le bouton d'Aujourd'hui `[data-v2-geste-jour="imprimer"]` | **réparé** ; « · dont 1 retour » rouge = défaut **D5** |
| colis-retirer-propre | le bloc « À retirer » vit dans la vitrine d'Achats | **réparé** (vrai design 39/3 ; DOM d'avant 45/0) ; 3 rouges = défaut **D7** |
| retraits-suivi | lignes lues dans « Liste détaillée » (390) / la vitrine (1512), détail par code → comptoir → « Détails » | **réparé** (DOM d'avant 26/0) ; R7/R8 et 1512 = défaut **D8** |
| achats-annules | les vraies cases (« Annulés », bloc « Remboursements ») | **réparé** (2/10 → 12/0) |
| choix-compte | le choix du compte dans la feuille « ⋯ » (Achats, Stock) | **réparé** (4 rouges → 28/0) |
| defilement-navigation | segments Mois · Année · Déclarer, cartes du vrai Aujourd'hui | **réparé** (15/3 → 39/0) |
| statut-colis | lit l'ancienne section `.vrm-rpf` ; les données réelles sont là (`[data-av-point] [data-av-rangee]`) | **à porter** (3/3 sur un port sûr ; la section « double » semble absente, peut-être D7) |
| accessibilite@BANC_LARGEUR=390, accessibilite@BANC_LARGEUR=1512, accessibilite-clavier | constats axe et clavier du vrai design | chantier de `claude/accessibilite-17dec` (pas dupliqué) |
| journee-coherence | juge l'ANCIENNE Ma journée (`.vrm-fu-journee` : « À faire », cartes, « Modifier », surtitres) que le v4 ne rend plus | **à réécrire** contre le v4 (E0, E7, E12 transposables ; E1-E2, E5-E6, E8-E10 visent un écran refusé par Julien) |
| compta-claire | juge l'ancien écran Argent (`ArgentQuestions`), monté mais caché (`v2-cache-ancienne`) : ses verts lisaient une page cachée | **à porter** sur Argent v4 ; candidat défaut **D6** |
| urssaf | lit le texte de l'ancienne carte (« À PAYER (x %) ») | **à réécrire** sur `data-prevision-*` de la carte Déclarer |
| suivi-urssaf, argent-mois | clics et `selectOption` qui n'aboutissent plus (1512) | **pas regardés** |
| argent-ecrans | rouge à l'inventaire, lignes non relevées | **pas regardé** |

`statut-colis` : son rouge d'inventaire était `ERR_UNSAFE_PORT` (port 10080, un artefact du lot unique de ce conteneur, pas
de la CI qui le lance sur un autre port) — rejoué par l'agent « colis » (§4).

## 4. Méthode des réparations

Chaque réparation : rouge avec l'ancien sélecteur sur le vrai design (inventaire), vert après, et une mutation (la règle
réaffaiblie, ou le geste du vendeur retiré) qui rougit ; le DOM d'avant reste vert (`BANC_DESIGN_V2=ancien`) quand le banc
n'épingle pas le vrai design. Les règles d'un écran que le vrai design n'a plus (sélecteur de ville, ordre des sections de
l'ancien « À retirer », geste « copier ») ne sont pas jugées sur lui : c'est écrit dans chaque banc.

## 5. Défauts du PRODUIT trouvés (vrai design) — ne pas les « réparer » en affaiblissant un banc

- **D1 — Un achat au point relais n'est pas « À retirer » dans la vitrine d'Achats.** Achat 8002, statut « Le colis a été
  déposé au point relais » (`isAtRelayStatus` vrai). « ⋯ → Liste détaillée » le range bien sous « À retirer » (`data-ak-n=1`),
  mais la vitrine (l'écran par défaut, `src/natif/ecrans/AchatsV3.jsx`) le montre « En route » (`data-av-cat="confirmer"`),
  sans bloc « À retirer », pendant qu'un repère caché dit `data-colis-onglet="retirer"` `data-colis-total="4"` ; le lien
  `?tab=retraits` (notifications) arrive donc sur un écran sans rien à retirer. Piste : la condition `lu` de
  `poserRetraitsVitrine` (`src/ecrans/Comptabilite.jsx` ~32365) et le filtre des points de `AchatsVitrine.jsx` (~89).
  Bancs : navigation-tache (K, 390 et 1512), iphone-reprise R2.
- **D2 — Registres, téléphone : le menu « ⋯ » d'export s'ouvre SOUS la feuille « Déclaration ».** Les deux à z-index 2000,
  sans portail : le vendeur ne peut pas exporter (le toucher sur « CSV » tombe sur « Télécharger en PDF » derrière).
  `SheetShell` de `menuReg`, `src/ecrans/Compta.jsx` ~2238. Banc : registres 390.
- **D3 — « Publiée sans filigrane : un N° ? » n'est montrée nulle part.** Aujourd'hui la publie bien vers Annonces
  (`vrm_a_regler_v1:<uid>` porte `sans-filigrane`, onglet `annonces`), mais l'écran Annonces du v4 ne rend aucun
  « À régler » (`[data-v2-regler]` absent ; le rendu d'App.jsx ~36345 n'est pas monté sur cet écran) et Aujourd'hui n'a plus
  de liste. Banc : sans-filigrane S2.
- **D4 — Le N° se pose SEUL sur l'annonce publiée sans filigrane.** Sans aucun oui, `vinted_annonce_numeros[9400]` = 281
  et la plaque « 281 » s'affiche — contraire à la règle du 13 déc. (« VRM propose, SON oui pose »). Sur le DOM d'avant, S1
  est vert. Banc : sans-filigrane S1.
- **D5 — « Imprimer 4 bordereaux » sans « · dont 1 retour ».** Le bouton d'Aujourd'hui ne dit pas qu'un des bordereaux est un
  retour (règle du 17 nov., `src/lotSelection.js`). Banc : imprimer-compte-exact C5 (2 lignes).
- **D7 — Un colis arrivé SANS code disparaît d'Achats.** Deux colis au point relais sans code lu (`90000021` à Phone Cash ;
  « Ton achat t'attend », `cmd01`) ne sont nulle part dans la vitrine ; « À vérifier » dit 3 quand `vrm_colis_retirer.aVerifier`
  en publie 5 — contraire à « un colis caché est un colis perdu ». Piste : la part `verif` des données de `poserRetraitsVitrine`.
  Banc : colis-retirer-propre (390 et 1512).
- **D8 — Le suivi du transporteur n'est plus dit.** À 1512, « Sortis de « à retirer » » est monté mais jamais visible et la note
  « VRM ne lit pas le suivi de Colissimo » manque ; aux deux tailles, la feuille d'un colis ne dit ni l'état Chronopost lu (R7) ni
  « VRM ne le relit plus » (R8). Incohérence : `6A20000000005` est « À retirer » (code 800005) et sa feuille dit « La Poste livre
  à ton adresse : rien à retirer au comptoir ». Banc : retraits-suivi.
- **D6 (candidat) — Argent → Mois, téléphone : le même montant deux fois** (« Vendu en octobre 60,00 € » et « Ventes
  finalisées en octobre 60,00 € », et « 0,00 € » deux fois) — §7 « le même nombre ne s'écrit jamais deux fois ».
- **Risque — « À régler » muet tant qu'une lecture manque.** Aujourd'hui ne publie rien (rappel URSSAF, question sans
  filigrane, tout) tant que ventes, achats, messages ET annonces ne sont pas tous lus (`pret`, `Comptabilite.jsx` ~26591).
  Un vendeur dont la boîte Vinted ne se lit pas (le 404 du 14 déc.) ne reçoit plus aucun de ces rappels. Prouvé par
  mutation (boîte retirée ⇒ rien publié).
- Mineur : au téléphone, toucher la rangée URSSAF dans la feuille « ⋯ » d'Argent mène à Déclarer mais laisse la feuille
  ouverte par-dessus.

## 6. Ce qui reste avant de fusionner le basculement

Le basculement ne peut fusionner que quand chaque banc qu'il rougit est réparé ou que son défaut est corrigé (aucune
exception n'a été posée : les rouges de défauts restent ROUGES). Restent :
1. corriger D1 à D5, D7, D8 (ou décider, avec Julien, qu'une règle a changé — jamais affaiblir le banc seul) ;
2. réécrire journee-coherence, compta-claire, urssaf, statut-colis contre le v4 ; regarder suivi-urssaf, argent-mois, argent-ecrans ;
3. fusionner `claude/accessibilite-17dec` et le budget de `claude/demarrage-leger-17dec` ;
4. jouer les bancs WebKit en CI sur la PR.

## 7. Suite (17 déc., 2ᵉ session) — les défauts corrigés dans l'app, une PR chacun

Les correctifs ne sont PAS dans cette branche : chacun a sa petite PR sur `main`. La bascule devient verte quand elles sont
fusionnées. Preuve : rouge à l'inventaire (§3, §5) ; vert après, banc lancé sur le `dist/` construit AVEC le correctif, harnais
de cette branche. Captures regardées (390 et 1512).

| défaut | correctif | PR | preuve |
|---|---|---|---|
| D1 | `AchatsV3.jsx` : « À vérifier » ouvert par défaut quand rien n'est compté à retirer (SON toucher décide ensuite) | #2205 | navigation-tache 120/0 |
| D2 | `Compta.jsx`, `RegistresVue.jsx` : `Z_REGISTRES = 19100` (au-dessus d'une feuille natif 19000, sous les confirmations 20000) | #2201 | registres 120/0 |
| D3 | `ARegler` dans un créneau à lui (`aReglerV2`, posé aussi sur la page v4 du téléphone) ; la feuille « sans filigrane » rouverte depuis Annonces est retirée (voir D4) | #2202 | S2 vert aux 4 tailles (ancien banc) |
| D4 | **Décision de Julien du 17 déc. : « N° posé tout seul »** — la question « VRM propose le N° » disparaît, l'annonce sans N° reçoit le prochain libre (`sansFiligrane: true`), un N° posé ne change jamais ; banc sans-filigrane réécrit sur la décision (`2026-12-17-sans-filigrane-seul.md`) | #2203 | sans-filigrane 44/0 (avant : 20 KO) |
| D5 | `plein.nRetours` + `libelleImprimer` ; avec un retour, la forme courte « Imprimer 4 · dont 1 retour » (la longue était coupée à 390) | #2204 | imprimer-compte-exact 38/0 |
| D7 | la vitrine dit TOUS les « à vérifier » (avec ou sans code), y compris dans `grouperParPointTransporteur` (`colisDe`) ; le toucher d'un colis sans code ouvre SA fiche | #2205 | colis-retirer-propre 42/0 |
| D8 | PARTIEL : `retraitMode` — Colissimo avec code/QR lus n'est plus « livré à ton adresse » | #2206 (brouillon) | retraits-suivi 31/11 |

Bancs retouchés ici (même règle, sélecteurs du vrai design) : sans-filigrane ouvre « À régler » replié (le toucher du vendeur) ;
navigation-tache à 1512 accepte qu'un achat dont le colis est au point soit rangé PAR SON COLIS (« chaque achat une fois »).

RESTE de D8 : R7/R8 (la fiche « Détails » de la vitrine = `openQrView`, sans le détail `data-rp-detail` de l'ancienne ligne) et,
à 1512, la section « Sortis de « à retirer » » et la note Colissimo (R1-R3, R5) que la vitrine de l'ordinateur ne rend pas.

Pas fait (machine partagée : 1 à 2 h d'attente par passage de banc) : réécrire journee-coherence, compta-claire, urssaf,
statut-colis contre le v4 ; regarder suivi-urssaf, argent-mois, argent-ecrans. #2173 et #2185 ne sont pas encore sur `main` :
rien à fusionner d'eux. WebKit : le job `bancs-webkit` (non bloquant) le joue déjà sur chaque PR ; aucune charge ajoutée.
