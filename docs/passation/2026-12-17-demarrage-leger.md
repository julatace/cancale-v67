# 17 déc. 2026 — Démarrage léger (suite de l'audit de performance, constat 1)

Branche `claude/demarrage-leger-17dec`. Point de départ : `docs/audits/2026-12-17-performance.md` (branche
`claude/audit-performance-17dec`), constat 1 : App.js 3,2 Mo / 1 036 Ko gz et App.css 2,7 Mo / 384 Ko gz sur le chemin
critique, 35 % du JS et 25 % du CSS servis à l'ouverture. Consigne : alléger ce qui part avant le premier écran,
**sans aucun changement de comportement**.

## Ce qui a été fait (un commit chacun, chacun construit et mesuré)

| commit | quoi | App.js gz | App.css gz |
|---|---|---|---|
| — | `main` au départ (`e5c80b40`) | 1 035 804 | 383 842 |
| 1 | import mort de `Tournee.jsx` retiré (rien ne rendait `CarteTournee` / `TourneePleinEcran`) | 1 035 266 | identique (même empreinte) |
| 2 | `VisiteBulles` (feuille après Bienvenue) et `QuestionChezToi` (fiche) par `aLaDemandeFeuille` / `aLaDemandeDiscret` | 1 031 837 | identique |
| 3 | `decouper-app.cjs --async` : `lireExtraFiche`, `creerArticleEnAttente`, `dupliquerNumero`, `retirerUnSiteRA`, `toutRetirerRA`, `chercherPlaceTampon`, `lireCandidatsPhoto` → `src/ecrans/GestesDifferes.js` (même appel, même promesse ; tous attendus par leurs appelants, aucun au démarrage) | 1 024 210 | identique |
| 4 | trois audits lisent App.jsx **recollé** (`_source-app.cjs`) au lieu du fichier brut : `audit-dossier-photos` P4, `audit-rafale-plus` R1, `audit-reglages-donnees` E ; `audit-agir-boutons` compte l'`ouvrirPanneau` déplacé dans son nouveau fichier | — | — |
| 5 | `natif/ecrans/annonces.css` n'est plus « gardée à sa place » dans App.jsx : elle part avec l'écran Annonces | ≈ | 380 978 |

Mesures : `node scripts/audit-poids-demarrage.cjs` (le même calcul que `budget-vitesse`, sans navigateur) et
`gzip -9`. Après fusion de `main` du 17 déc. (`12851bae`, qui a lui-même allégé les Automatismes) :

| | `main` `12851bae` | branche | écart |
|---|---|---|---|
| App.js (gz) | 1 038 410 o | 1 026 616 o | −11,8 Ko |
| App.css (gz) | 383 777 o | 380 914 o | −2,9 Ko |
| JS + CSS du démarrage (gz, audit-poids-demarrage) | 1 537 Ko | 1 523 Ko | −14 Ko |

## Pourquoi si peu — ce qui bloque le gros du gain (à lire avant de reprendre)

L'audit visait −400 Ko de JS et −250 Ko de CSS. Mesuré ici, ce n'est pas atteignable par des déplacements sûrs :

1. **App.js** (carte de sources, build `VRM_CARTES=1 VRM_SANS_NOMS=1`) : `src/App.jsx` y pèse 1 042 Ko minifiés, dont
   `AppCoeur` 198 Ko (une seule fonction de 5 400 lignes : coque, feuilles, fiche), puis une longue traîne
   (`ICON_PATHS` 25 Ko, `EtatActions` 18 Ko monté caché en permanence, puis des centaines de morceaux de 1 à 10 Ko).
   Le dictionnaire français du démarrage (`vrm-fr-demarrage`) : 5 038 clés, ≈ 87 Ko gz — il ne baisse que si le code
   qui lit ces clés quitte le démarrage.
2. **Ma journée = App + Comptabilite.** La plupart des composants et modules lourds encore dans App sont aussi
   importés par `src/ecrans/Comptabilite.jsx` (l'écran d'ouverture) : les sortir d'App les ferait seulement changer de
   morceau, sans rien gagner pour le premier écran. L'analyse qui le dit : graphe des modules du build (plugin
   `getModuleInfo`), racines `main.jsx` + `App.jsx` + `Comptabilite.jsx`, tailles comptées seulement dans les morceaux
   du démarrage. (Piège rencontré : sommer la taille d'un module sur TOUS les morceaux surestime le gain — `RoomPlan`,
   1 480 lignes d'App.jsx, était déjà retiré par Rollup : le déplacer a alourdi App, annulé.)
3. Les modules restants sont appelés **de façon synchrone** au démarrage ou dans des rendus (`restauration.js` prend
   son instantané tout de suite, `histoireArticle` est calculé dans le rendu de la fiche dans `AppCoeur`,
   `notif-redaction` est tiré par `journalNotifs.js` et `PopEvenements.jsx`) : les rendre paresseux changerait le
   comportement.
4. **App.css est UNE cascade ordonnée** : 243 feuilles, ~22 800 `!important`, l'ordre posé exprès en tête d'App.jsx
   (les imports « gardés à leur place »). Une feuille sortie dans un morceau à la demande est ajoutée **à la fin** du
   `<head>` : elle passe devant toutes les règles qui la suivaient. Mesuré : chaque candidate (facture-pro,
   stock-2d, fiche-paire, retours, scanner) partage 11 à 51 classes avec les grandes feuilles de design
   (`styles-premium`, `fusion`, `v3`…) écrites pour la surcharger. Seule `natif/ecrans/annonces.css` est
   entièrement dans `@layer vrm-natif` ET vue par un banc ; elle seule est déplacée. Découper le CSS par écran,
   c'est réécrire la cascade (couches par écran), un chantier à part.

## Preuves

- `App.css` byte-identique (même empreinte) après les commits 1 à 3 : rien n'a bougé dans la cascade.
- `scripts/bancs/styles-identiques.cjs` (`BANC_DESIGN_V2=defaut`), commit 5 : Annonces, Ma journée, Ventes, 390 et
  1512, clair et sombre — 12 écrans identiques, 30 572 éléments, toutes propriétés calculées. Sonde
  `MUTATION_CSS` sur `[class*=n-ad-],[class*=n-eg-]` ⇒ rouge (69 éléments à 390, 914 à 1512) : la comparaison voit
  bien ces éléments.
- `styles-identiques` sur les 8 écrans par défaut (journee, annonces, ventes, achats, compta, messages, garage,
  settings), 390 et 1512, clair et sombre, build de `main` (`e5c80b40`) contre la branche : 64 547 éléments, toutes
  propriétés calculées identiques ; une seule alerte de pixels (Achats 1512 sombre, 34 à 51 px) qui revient aussi en
  comparant la branche **à elle-même** (1 fois sur 3) : bruit du banc.
- `vitesse.cjs` (`BANC_DESIGN_V2=defaut`) : les 20 « l'écran s'affiche, sans erreur » verts à 390 et 1512 ; ses 60
  rouges (plafonds fixes d'octobre : « au plus 62 lectures »…) sont **exactement les mêmes** sur le build de `main`.
- `budget-vitesse` (sans `BANC_DESIGN_V2` : son prédicat de Ma journée, `[data-vendu-mois]`, vise l'ancien DOM ; avec
  la variable, Ma journée n'est « jamais affichée », sur `main` aussi) : 112 contrôles dans le budget, 0 rouge.
  JS + CSS, appareil neuf : 1 558 → 1 544 Ko sur les 7 autres écrans ; Ma journée 2 070 → 2 059 Ko (plafond 2 060 :
  `main` du 17 déc. le **dépasse**, la branche repasse dessous). La mesure est bimodale (un morceau d'environ 500 Ko
  entre dans la fenêtre de 25 s ou non) : la procédure `BUDGET_RELEVER=1` donne 1 961 à 2 051 Ko au plus haut, donc
  max + 10 % au-dessus des plafonds : **aucun plafond baissé, aucun relevé** (le .json n'est pas touché).
- 4G lente (150 ms, 1,6 Mbit/s), processeur ×4, appareil neuf, 3 passages alternés (`VITESSE_PREMIER=1
  VITESSE_RESEAU=4g`) : premier écran utile `main` 16,0 / 14,0 / 14,0 s, branche 15,2 / 14,3 / 14,2 s — dans le
  bruit (14 Ko ≈ 70 ms à ce débit).
- Les 1 284 audits, branche contre `main` : même ensemble d'échecs (historique git superficiel, validateurs
  Factur-X absents, délais), plus les 4 audits retouchés au commit 4, verts une fois relancés.
- Écrans montés (`tab===`) : 116 dans App.jsx, 122 avec `src/ecrans/` — avant, après, et sur `main` du 17 déc.
- `npm run build` (`NODE_OPTIONS=--max-old-space-size=4096`) vert à chaque commit ; `audit-variables`, `audit-tdz` verts.

## Pour la suite

- Le gros gain passe par : sortir les feuilles d'`AppCoeur` dans des composants à elles (la fiche d'abord : elle
  emporte `histoireArticle`, `fichePaire`, `fournisseurs`…), puis une cascade CSS en couches par écran.
- `decouper-app.cjs --async` reste l'outil sûr pour une fonction async appelée d'un geste : vérifier d'abord, par le
  graphe avec `Comptabilite.jsx` comme racine, que le code quitte VRAIMENT le démarrage.

## Suite du 17 déc. (demandes de la session d'audit) — quatre points

| point | fait | mesure avant → après | contrôle rouge sur `main` |
|---|---|---|---|
| prédicat de Ma journée (`vitesse.cjs`) | le vrai héros `[data-v2-bloc=chiffres]` « lu » / « passu » ; l'histoire du héros lit `data-v4-vendu` | sous `BANC_DESIGN_V2=defaut` : « jamais affiché (30 s) » → l'écran s'affiche, mesuré | budget-vitesse sous `defaut` sur `main` : rouge (jamais affiché) |
| Ma journée relit 593 Ko | les articles des dressings par `lireAvecCopie` (versions d'abord) | 2ᵉ ouverture : 579 → 376 Ko ; lecture des articles 208 600 → 1 081 o | octets 2ᵉ ouverture sous `defaut` : `main` 579 Ko > 539 (rouge), branche 376 (vert) |
| Achats, tâche longue | `lignesAchatsCalc` + clé générée (audit-cle-verifier `--cible=achats`) | calculs 22/22 → 9-10/22 ; plus longue tâche 2 225 / 1 743 / 1 494 → 1 388 / 1 608 / 1 187 ms (×4) | `--prouve` : 20/20 entrées retirées ⇒ rouge |
| budget-vitesse bimodal | **cause trouvée, non corrigée (plafonds)** | voir ci-dessous | — |

**Le double mode du `js`** : à l'ouverture « appareil neuf », le service worker s'installe et réchauffe tous les morceaux
(`rechaufferMorceaux`, `Sec-Fetch-Dest: empty`, non comptés). Selon la course, Comptabilite et ~70 morceaux arrivent à la
page par le service worker (non comptés : 15 fichiers, 1 558 Ko) ou par le serveur (85 fichiers, 2 024 Ko) — même build,
même page (≈ 173 ressources demandées dans les deux cas). Le remède existe déjà : `VITESSE_HONNETE=1` (le script du service
worker retenu pendant la 1re ouverture). Mesuré sous le vrai design, branche : Ma journée 2 438 Ko, Ventes 2 428, Annonces
2 368, Achats 2 334, Stock 2 288, Messages 2 296, Argent 2 056, E-mails 2 214 — **80 à 427 Ko au-dessus des plafonds**.
Compter seulement ce que la page demande AVANT le premier écran utile est stable aussi (2 367–2 371 Ko, 172–174 fichiers,
3 passages) et tout autant au-dessus. Les plafonds d'aujourd'hui ont été posés sur le mode bas, qui est l'artefact.
Rendre la mesure déterministe = la passer en mesure honnête ET de nouveaux plafonds (interdit de les relever sans
décision) ou ≈ 400 Ko de moins au démarrage. Décision demandée à la session d'audit.
