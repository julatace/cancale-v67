# 24 déc. 2026 — « Publier en masse » : 150 photos ⇒ toutes les annonces, tout gardé dans VRM

Branche `claude/publier-masse-24dec` (partie de `origin/claude/train-app-7-23dec`, où `ia-prix-propose`, `ia-offertes-chrome`,
`studio-storage` et `favoris-ia` étaient DÉJÀ fusionnées : les quatre merges demandés sont « Already up to date »).
Pas de PR, rien sur `main`, aucune écriture en base, aucune migration appliquée par cette session.

## Ce qu'a dit Julien (24 déc., mot pour mot)
- « Dans l'extension, et même dans VRM si l'extension est allumée : je mets mes 150 photos prises aujourd'hui. L'IA trie tout,
  regroupe par annonce, fait toutes mes annonces — titre, description, catégorie, tout. Ensuite je dis si je mets en ligne ou en
  brouillon, et elle fait tout. Et si l'extension s'éteint au cours du processus, tout est gardé dans VRM, et VRM dit bien que
  tout est gardé. »
- « Il faut être sûr que l'IA fera bien tout le boulot, de belles descriptions. Je veux qu'on puisse mettre des templates : à quoi
  ressemblent nos descriptions, nos titres, et l'IA se base dessus pour nos prochaines annonces. »
- « Est-ce que tu mets en place le détourage photo pour les articles que je mets en vrac ? Je veux que tu proposes le détourage et
  plein de fonds différents. » ⚠️ Remplace, pour la publication en masse SEULEMENT, la lecture large de la décision du 17 oct.
  (« détourage Vestiaire seul » — elle portait sur la clé Photoroom). Le détourage ici est LOCAL et gratuit (U²-Net dans le
  navigateur, `src/studioPhoto.js masqueLocal`, déjà utilisé par la série depuis le 21 déc.) ; il vit dans la feuille de la série,
  jamais dans Paramètres : le banc `detourage-reglage` (aucune carte « Détourage » ni clé Photoroom dans Réglages) reste tel quel.
- « Que le design soit vraiment parfait, donne envie, simple à comprendre — publier depuis l'extension comme depuis VRM. »
- « Côté eBay, l'IA est implémentée ? » ⇒ le même parcours vers eBay (voir plus bas).

## 1. Ce qui existait déjà (état des lieux, lu dans le code)
| pièce | où | ce qu'elle fait | trou par rapport à la demande |
|---|---|---|---|
| « Photos en vrac » | `src/serie/vrac/*` (23 déc.) | 200 photos, regroupement PROPOSÉ (EXIF, empreinte locale dHash + couleurs, intercalaires, IA de Chrome pour trancher), validation obligatoire, brouillon IndexedDB | gardé sur l'appareil SEULEMENT ; rien dans VRM |
| « Publier en série » | `src/serie/Serie.jsx` (21 déc.) | traitement local des photos (lumière, cadrage, « Fond propre » 3 préréglages), analyse par article (Chrome, IA en ligne, règles), grille, « Tout publier » par la file `vrm_aussi_file`, programmation | ⚠️ une coupure ENTRE la création des fiches et la mise en file ⇒ à la reprise la fiche était RECRÉÉE (2e N°, 2e annonce) ; prix « saisi dans la grille » (le prix de l'IA du 24 déc. n'y était pas) ; ni brouillon ni « plus tard » par article ; 3 fonds |
| file « À publier » | `src/enAttente/fileAussi.js` | une tâche par site et par N° (`faDemande` refuse « deja »), l'extension en prend UNE à la fois, compte de l'onglet, plafonds, « faite » seulement avec l'identifiant rendu, mode `brouillon` | — (réutilisée telle quelle) |
| Nouvel article 8 étapes | `publierfrise` (ext.), `src/enAttente/` | un article à la fois | — |
| Prix par l'IA | `src/publier/prixIA*.js` (24 déc.) | estimation bornée, confirmation « Publier à ce prix ? » | pas branchée dans la série |
| « Rédiger avec l'IA » | ext-ia 24 déc. | dans le panneau | — |
| 10 annonces IA offertes à 9,99 € | `porteIaOffertes.js`, sorte `annonce` comptée | — | la série passe par `moteurIA` : déjà couverte |
| Studio / stockage | `src/studioStockage.js` + migration 078 | seau privé `studio` | ⚠️ à n'utiliser que si l'extension lit `stockage:` (capacité `studiostockage`, train ext 19) |
| Modèles de description | `src/modelesDescription.js`, `src/modelesSite.js` (`vrm_modeles_desc`) | textes à insérer, défaut par site | ni par CATÉGORIE, ni modèle de TITRE, ni suivi par l'IA |
| Exemples vendus | `src/publier/exemplesVendus.js` | ses ventes de la même catégorie, neutralisées, en style | — (gardées en complément) |
| eBay | `preparerEbayEnAttente` (`src/enAttente/sites.js`), `preparerBrouillonPartout`, `publierBrouillonEbayMaintenant` (`src/ecrans/Ebay.jsx`) | brouillon eBay d'une fiche : photos envoyées chez eBay, SKU VRM-{N°}, livraison gérée par eBay, mise en ligne = SA confirmation (frais) | pas branché dans la série |

## 2. Ce qui est fait
### Le parcours (une seule feuille, app ; même données pour le panneau, voir §4)
**Frise en 4 étapes** `Photos → Articles → Annonces → En ligne` (`src/masse/Masse.jsx Frise`, compteurs « 56 », « 5/5 », « 3/18 »),
un seul bouton plein par écran (celui du pied), la garde en une ligne :
- « Tout est gardé dans VRM » (journal écrit ET photos dans le seau ou articles déjà créés) ;
- « Annonces gardées dans VRM » (journal écrit, photos des articles pas encore créés sur cet appareil — DIT, jamais « tout ») ;
- « Tout est gardé sur cet appareil » (écriture pas sue) ; « J'enregistre… » pendant l'écriture. Le bilan suit :
  « 3 publiés · 15 en file » ; « Pourquoi ? » explique la reprise.

1. **Photos** : choix depuis l'ordinateur ou le téléphone (200 au plus, `MAX_PHOTOS_VRAC`), miniatures 240 px, compteur.
2. **Articles** : le regroupement de « Photos en vrac » (inchangé : EXIF, ressemblance locale, intercalaires, IA de Chrome qui
   tranche) — une PROPOSITION ; rien n'est créé ni écrit dans VRM avant SON « Valider » (mesuré par le banc).
3. **Annonces** : chaque article est analysé (Chrome, IA en ligne de l'offre, sinon règles) ; puis **ses modèles d'annonce
   d'abord** (titre et description d'après le modèle de la catégorie — l'IA de Chrome le suit, sinon les règles le remplissent) ;
   puis **le prix proposé par l'IA** (`prixIAIci`, porte de l'offre au serveur). « Pour tous » : **En ligne / Brouillon / Plus tard**,
   **Vinted / eBay / Les deux** (selon l'offre lue : `siteFermeIci`, `sourcesFermeesIci` — 24,99 € = les deux), la **galerie de
   13 fonds** (d'origine, blanc pur, blanc cassé, gris clair, studio sol + mur, dégradé, sauge, brume, sable, poudre, bois clair, lin,
   béton ; ni orange ni violet) appliquée à tous, une photo à la fois, progression « Détourage 12/56 ». Chaque article se change
   dans sa fiche (destination, sites, fond, avec avant / après ; un détourage pas net garde l'original et le dit).
4. **« Publier à ces prix ? »** : la feuille liste chaque article avec SON prix (raison de l'IA), modifiable ; rien n'est créé avant
   « Publier N articles » (ou « Ranger N brouillons »). SON prix tapé ne redemande pas.
5. **En ligne** : chaque fiche (un N° chacune, numérotation habituelle) part dans la file de l'extension (un article à la fois, compte
   de l'onglet, plafonds, pauses au hasard, arrêt au captcha — rien n'est contourné) ; « En ligne » seulement PROUVÉ par
   l'identifiant que Vinted rend (la file relue toutes les 30 s et au signal de l'extension).

### La reprise sans doublon (le cœur)
`src/masse/journal.js` (pur) + `src/masse/garde.js` :
- chaque article a une **identité** (`id`), jamais son titre ;
- dès la création de SA fiche, `ficheId` + `numero` sont écrits (appareil puis VRM) **AVANT** la mise en file ;
- à la reprise : un article qui a sa fiche est **REMIS** en file (même fiche, même N°), jamais recréé ; la file refuse de toute façon
  deux tâches pour un N° ; un article en ligne (identifiant rendu) n'est jamais renvoyé ;
- le journal vit dans la ligne dédiée **`vrm_masse_v1`** (`app_data`, jamais `main`), écrit en comparer-et-échanger et FUSIONNÉ par
  identité (une preuve — fiche, N°, annonce, brouillon, brouillon eBay — ne se perd jamais), projeté `data->journal`, ≤ 450 Ko,
  aucune image ; vidé (pas supprimé) quand tout est en ligne ;
- rouvert sur un **autre appareil** (rien dans IndexedDB) : « Reprendre ma série » depuis VRM — photos relues dans le seau quand
  elles y sont, sinon c'est dit.

### Les modèles d'annonce
`src/masse/modelesAnnonce.js` (pur) + écran `src/masse/ModelesAnnonce.jsx` (« Mes modèles » dans la série) — clé synchronisée
`vrm_modeles_annonce` (ajoutée à `SYNC_KEYS`, ligne `main`, et à la restauration). Par famille (par défaut, chaussures, vêtements, sacs, accessoires) :
titre, description, mentions. Emplacements `{marque} {modèle} {taille} {état} {couleur} {défauts} {matière} {type} {mesures}`,
insérés d'un toucher ; aperçu en direct sur un article INVENTÉ (dit « Exemple inventé ») ; enregistré à chaque frappe.
Garde-fous : un emplacement inconnu fait tomber SA ligne (description) ou SON morceau (titre) ; l'IA reçoit le modèle comme
structure (`[taille]`), sa sortie est refusée s'il reste un « [ », si `problemesDescription` y trouve un fait absent de la fiche,
ou si elle reprend un fait écrit EN DUR dans le modèle (`faitDuModele`) ; SES mentions sont gardées telles quelles sauf prix,
négociation, lien, e-mail, téléphone, et une ligne qui nomme un fait faux pour CET article ; titre < 60, description ≤ 700 et
10 lignes. `ecrireDescriptionIA` (src/publier/annonceVinted.js) prend `modele` (consigne `CONSIGNE_MODELE`, dans ce fichier,
**pas** dans `src/ia/consignesModele.js` : l'empreinte des consignes du serveur ne bouge pas). IA EN LIGNE : ses consignes sont
celles du serveur — avec un modèle, la description est alors remplie par les RÈGLES sur les faits rendus par l'IA en ligne (dit
« d'après ton modèle »).

### eBay
Par article ou pour tous : **Vinted, eBay ou les deux** (offre lue). eBay = la voie existante `preparerEbayEnAttente` : photos de
SA fiche envoyées chez eBay, **brouillon eBay** au prix ACCORDÉ, titre ≤ 80, **SKU VRM-{N°}**, livraison gérée par eBay (§2.8 :
jamais d'étiquette achetée, jamais « livraison gratuite »), un N° n'a jamais deux brouillons. La mise en ligne reste SA confirmation
dans eBay → Brouillons (frais annoncés, règle P12 / `publierBrouillonEbayMaintenant`) ; « En ligne » eBay = l'ItemID rendu.
⚠️ Non fait : la demande de l'estimation à l'IA dans l'écran eBay lui-même (`prixProposeEbay({ estimation })` existe ; la série
utilise le même prix accordé pour les deux sites). ⚠️ Pas de capture eBay : le banc ne sert pas la route eBay (à faire).

### Le panneau de l'extension
Pas écrit (le train ext 19 est en cours) — spécification exacte en §4.

## 3. Preuves
- `node scripts/audit-publier-masse.cjs` : 31 verts (A aucun double, B prix jamais sans accord, C la file seulement, D groupes,
  E garde honnête, F modèles, G eBay) ; `--prouve` : 12 mutations, chacune rougit.
- `node scripts/audit-publier-masse.cjs` H : **banc qualité des modèles** — 10 articles inventés, un modèle donné : 10/10
  conformes (titre, ordre des lignes, défauts seulement s'il y en a, mentions), 0 fait inventé (`problemesDescription`),
  5/5 sorties d'une « IA » qui invente refusées (les règles remplissent) ; mutation `ia-non-controlee` ⇒ rouge.
- `node scripts/bancs/publier-masse.cjs` (vrai Serie.jsx, base inventée) — **1512-clair complet, 198 photos inventées
  (181 photos d'articles + intercalaires), 18 articles** : 18/18 groupes proposés ; rien créé ni écrit avant « Valider » ;
  18 prix de l'IA ; fond « Studio » pour tous (181 photos détourées ici) ; « Publier à ces prix ? » avant toute fiche ;
  **coupure** (18 fiches créées, file refusée, page rechargée) ⇒ « Tout est gardé dans VRM · 18 créés, à remettre en file » ⇒
  « Publier » remet les 18 mêmes fiches (0 fiche de plus, 0 N° de plus, 18 tâches) ; 3 « En ligne » prouvés, 15 en file ;
  rouvert ⇒ rien à republier ; modèles ; **eBay** (24,99 €) : « Vinted · eBay · Les deux », 4 articles ⇒ 4 tâches Vinted +
  4 brouillons eBay (SKU VRM-N°). 390-clair / 390-sombre / 1512-sombre : parcours court (60 photos) verts, Brouillon pour tous ⇒
  tâches `mode: brouillon`. Cibles ≥ 44, débordement, couleurs, clés crues, un seul plein : verts partout.
  ⚠️ Machine partagée très chargée : deux passages ont été coupés par un plantage du navigateur logiciel (« Target crashed »)
  pendant le détourage de 181 photos, et une fois par un toucher sur une feuille encore en animation (banc corrigé). Le
  passage final 1512-clair + eBay est vert (`banc7`). `--prouve` du banc (6 mutations × parcours de 25 min) : PAS lancé ; les
  règles sont prouvées par l'audit (13 mutations).
- `npm run build` : en attente du verrou partagé pendant toute la session (30+ builds en file) ; compilation vérifiée par esbuild
  sur `src/main.jsx` (OK) et par le bundle du banc.
- Audits relancés : `audit-quoi-de-neuf`, `audit-icones`, `audit-boutons`, `audit-couleurs-anciens-ecrans`, `audit-photos-en-vrac`,
  `audit-ia-prix`, `audit-robot-conseiller`, `audit-fonctions-api` verts ; `audit-traduction` : 5 rouges `na.cp.ventes`
  (déjà sur la base 1b6422893d, pas ce lot) ; `audit-style-vintex` : 1 rouge `src/admin/BlocErreursDuJour.jsx` (pas ce lot).
- Captures : `SHOTS=… node scripts/bancs/publier-masse.cjs` (0-photos, 1-analyse, 2-articles, 3-annonces, 4-article-fond,
  5-fonds, 6-prix, 7-reprise/7-en-file, 8-en-ligne, 9-modeles).

## 4. Spécification pour le train extension (aucune ligne écrite dans `vinted-sync-extension/`)
Le panneau doit montrer LA MÊME série que l'app (mêmes données, aucune copie) :
| capacité (EXT_CAPACITES) | fonction | rôle |
|---|---|---|
| `massejournal` | `masseLireJournal()` | lit `app_data?id=eq.vrm_masse_v1&owner=eq.{uid}&select=journal:data->journal` (projection, jamais `select=data`) ; rend le journal ou `null` (pas su) |
| `massepanneau` | `vrm-masse.js` (page du panneau) | la frise 4 étapes, la garde (`ouEstGarde` recopiée par bloc `<masse-journal-regle>` depuis `src/masse/journal.js` — vérifié par un audit d'égalité), le bilan, la liste des articles et leur statut (`statutMasse`) ; « Continuer dans VRM » ouvre `vrm.center/?masse=1` |
| `massedepot` | aucune nouvelle | la publication reste `depotTick` / `publierUnAussi` sur `vrm_aussi_file` (une tâche à la fois, plafonds, pauses, captcha) : AUCUN nouveau chemin d'écriture vers Vinted |
| `massephotos` | `photoStudioStockage` (déjà dans le patch studio-stockage, capacité `studiostockage`) | relire `stockage:studio/{uid}/masse/…` |
| `masseeteinte` | `masseSignal()` | au retour de l'extension, `vrm:ext { quoi: 'aussifile' }` (existe) suffit : l'app relit la file |
Dépôt de photos depuis le panneau : le panneau ouvre la feuille de VRM (même page) — pas de second moteur de regroupement dans
l'extension (une seule règle, un seul propriétaire, CLAUDE.md §5).

## 5. Migration
**Aucune nouvelle migration.** Le journal utilise `app_data` (ligne dédiée, comme `vrm_aussi_file`). Les photos dans VRM utilisent
le seau `studio` de la **078** (appliquée en production le 24 déc. selon le coordinateur) — mais l'app ne l'utilise que si
l'extension de ce navigateur sait relire `stockage:` (`M.stockageExtOk` : `studiostockage` présente dans `EXT_CAPACITES` ET
`extSait` = ok). Sur cette branche `studiostockage` n'est pas encore dans `EXT_CAPACITES` (elle arrive avec le train ext 19) ⇒
photos sur l'appareil, et la garde dit « Annonces gardées dans VRM ». Dès la fusion du train ext 19 : « Tout est gardé dans VRM ».

## 6. Reste / limites
- L'extension éteinte AU DÉBUT : les tâches sont écrites « pour plus tard » (`attendre`, décision du 15 déc.) et attendent SON
  « Publier » au robot ; éteinte EN COURS : les tâches déjà en file repartent seules à son retour.
- Pas de capture eBay ; pas de banc qualité de l'IA réelle (pas d'IA de Chrome dans le conteneur : le banc simule).
- Le banc `photos-en-vrac` : sa mutation `prix-grille-ignore` vise toujours la même ligne (gardée).
