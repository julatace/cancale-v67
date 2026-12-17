# 17 déc. 2026 — Argent → Déclarer : un guide pas à pas (lot `urssaf-accompagne`)

Julien : « Il doit y avoir un accompagnement pour la déclaration URSSAF. Ça doit être beau, clair, précis. Actuellement
c'est encore trop flou : des données un peu partout, mal arrangé, mal isolé. Fais quelque chose de sobre, minimaliste. »

Branche `claude/urssaf-accompagne-17dec`. Aucune règle de calcul changée : le guide LIT le propriétaire unique
(`vinted_urssaf_mois` publié par Ventes, `usePrevisionUrssaf`, le registre `vrm_urssaf_declare`).

## 1. Avant (origin/main 0628e1f1e) : ce qui était éparpillé, en double, flou

Écran Argent → Déclarer, dans l'ordre où il se montait :

| bloc | ce qu'il disait | défaut |
|---|---|---|
| `DeclarerV4Compta` (téléphone) | grand chiffre « À déclarer », une raison, rangées estimation / à dater / plafond, bouton « J'ai déclaré » | la case du formulaire URSSAF n'était nommée nulle part ; pas de « Copier » ici ; pas de date limite ni de lien officiel |
| `ClotureAnnee` | la clôture de l'année | sans lien avec la période à déclarer, posé AVANT elle |
| `PrevisionUrssafCarte` (« Déclarer {période} », 3 étapes) | le MÊME montant, « Copier », le MÊME « J'ai déclaré » | **doublon** du bloc du haut (au téléphone, caché dans la feuille « Déclaration ») |
| `MoisBoucle`, `RevisionMoisCompta` | le mois, ses ventes à revoir | encore le montant du mois, une troisième fois |
| `StatutFiscal` (partie déclarer) → `CarteUrssafMois` | « URSSAF du mois » | **quatrième** fois le même nombre (cotisations) |
| `ExportUrssafCarte`, `ExportComptableCarte`, `RegistresCarte`, `DeclarationAnnuelleCarte` | documents | utiles, mais au même niveau que le geste du mois |
| `StatutFiscal` (2ᵉ), `Dac7ComptesCarte`, comptable, `RecapComptableMensuel`, `LivrePoliceCarte`, résultat | réglages, rapports | mélangés au reste |
| ordinateur | TOUT ce qui précède en une colonne | aucune hiérarchie : la période et son montant au milieu d'une douzaine de cartes |

Vu sur les captures (banc, base inventée, sombre) : à 1512, Déclarer s'ouvrait sur « Clôturer 2026 » (7 étapes de l'année) ;
la période à déclarer et son montant n'apparaissaient qu'après la clôture et le chiffre d'affaires de l'année. À 390 : deux rangées
de navigation disaient « Déclarer », « 2 ventes à dater » écrit deux fois, aucune case URSSAF nommée, aucune date limite ni lien.

Flou : le taux et le statut utilisés n'étaient pas dits à côté des cotisations ; la date limite était dans un autre bloc
que le montant ; « ce qui manque » (ventes à dater, eBay dans une autre devise, site pas lu) était dispersé entre une
ligne discrète, la feuille des non comptées et le résumé ; « rythme pas choisi » prenait la forme d'une carte parmi d'autres.

Les entrées extérieures menaient déjà à Déclarer et y mènent toujours (donc au guide) : la ligne URSSAF d'Aujourd'hui
(`job:'urssaf'`, `tab:'argent_declarer'`), la case « À déclarer » du résumé d'Argent (`allerDeclarer`).

## 2. Après : UNE place, cinq étapes (`src/natif/ecrans/DeclarerGuide.jsx`, chargé à la demande)

En tête : la période (mois ou trimestre, selon SON rythme) et sa date limite (« jusqu'au 31 décembre · 14 j »).

1. **Le montant** — un grand chiffre tabulaire, la case nommée exactement « Ventes de marchandises (BIC) »
   (« Prestations de services commerciales ou artisanales (BIC) » s'il a choisi services), « Copier » (le montant tel qu'il
   se tape, `montantARecopier`), le détail par site replié (`sitesDeclarer`, un site pas lu = « — »). Total partiel ⇒ la
   ligne de couverture (« Sans 2 ventes, ci-dessous »).
2. **Ce qui manque** — seulement s'il manque quelque chose : ventes à dater par site (Vinted : « Lecture en cours » quand
   l'extension date, sinon l'estimation À CÔTÉ, jamais dedans), non comptées (autre devise, frais eBay…), site pas lu ;
   chacune sa raison et SON geste. Rien ne manque ⇒ l'étape n'existe pas (les numéros suivent).
3. **Cotisations estimées** — `P.apayer`, le taux (12,4 % par défaut, `tauxUrssaf()`) et le statut nommés.
4. **Où déclarer** — la date limite et le lien autoentrepreneur.urssaf.fr.
5. **« J'ai déclaré »** — ouvre LE formulaire du registre (`demanderDeclaration`), jamais écrit sans son clic ; après :
   « Novembre noté le 3 décembre », puis l'historique de l'année.

Sans calcul possible, une seule question remplace les étapes : statut pas choisi, hors micro, **rythme pas choisi**
(« Chaque mois » / « Chaque trimestre », écrit `vinted_urssaf_freq` sur son toucher — jamais deviné), Ventes jamais ouvert.
Sous le guide, trois rangées « Aussi » : statut et taux, plafond micro, tout le détail (documents, suivi, DAC7, comptable),
qui ouvre la feuille au téléphone et descend au détail à l'ordinateur. Rien n'est supprimé.

Retirés / cachés : `PrevisionUrssafCarte` et `DeclarerV4` supprimés (le guide les remplace) ; `CarteUrssafMois` reste monté
caché (`data-compta-chiffre="urssaf-mois"`, lu par des bancs), le titre du détail devient « Documents et réglages ».
La racine du guide porte la prévision telle quelle (`data-prevision-*`), pour les bancs qui lisaient l'ancienne carte.

Style : v4 sombre, une carte par étape, rond numéroté, une phrase par étape (≤ 8 mots), le reste sous « Pourquoi ? »,
chiffres tabulaires, rien qui bouge ; aucun orange ni violet ; un seul plein (« J'ai déclaré ») ; cibles 44 px.

### Corrections après la première capture (revue du coordinateur, même jour)
- Au téléphone, une seule rangée de navigation. ⚠️ Avec le design que Julien voit (designV2, le défaut), la tête d'Argent se tait
  au téléphone : les pilules « Mois · Année · Déclarer » sont LA navigation et restent. Sans designV2 (le DOM d'avant le 17 nov.,
  que gardent beaucoup de bancs), la tête (Résumé · Statistiques · Déclarer · Factures) est là et les pilules la doublaient :
  elles n'y sont plus rendues (`useDesignV2`). Le banc `declarer-guide` juge le design de Julien (`BANC_DESIGN_V2=defaut`).
- Jamais « au moins » ni « ≥ » sur Déclarer (Julien : « fais pas le inférieur ou égal » ; même règle que #2194) : sous le montant,
  le manque NOMMÉ en une ligne — « 2 ventes pas encore dedans · voir 2 » (« … et 1 site » quand un site n'est pas lu) —, compté
  sur les MÊMES rangées que l'étape 2 (`data-dg-adater`, `data-dg-nc-n`, `data-dg-paslu`), lien de 44 px vers l'étape.
  `audit-onglets-d` B5 relit chaque clé tr() du guide dans les 5 langues ; le banc lit le texte rendu (replié compris).
- Période d'avant déjà notée : la confirmation calme (« ✓ Novembre déclaré le 17 décembre ») monte sous le titre de la période en
  cours, une seule fois.
- « Par site 1 › » : un seul site ⇒ sa ligne tout de suite, « Vinted · 3 ventes » SANS montant (le total, déjà écrit en grand,
  ne s'écrit pas deux fois) ; plusieurs ⇒ replié, leurs logos à la place d'un compte, un montant par site.
- Le logo de chaque site est sur la tuile de « Mes sites » (`MarqueSite forme="tuile"`, encre) : le « V » de Vinted était presque
  invisible en sombre ; le banc mesure le contraste dessin / tuile (≥ 3:1).
- Le guide commence dans la colonne des onglets à l'ordinateur (plus centré).
- Plus aucun « versement » (la date qui compte est celle où l'argent est reçu, décision du 15 déc.), « impôt libératoire ».
- Période en cours sans mois publié : la règle dit « pas su » ; le guide dit « Aucune vente lue pour cette période, pour l'instant »,
  plus « Ouvrir Ventes ».

## 3. Faits officiels

Les sites officiels (urssaf.fr, autoentrepreneur.urssaf.fr, service-public.fr) n'étaient pas joignables depuis la session
(proxy : hôte non autorisé). Rien n'a été inventé : valeurs déjà vérifiées et sourcées dans le dépôt —
case « Ventes de marchandises (BIC) » (`src/exportUrssaf.js`), taux 12,4 % achat-revente (`src/profilFiscal.js`, F36232),
échéances mensuelle (fin du mois suivant) et trimestrielle (30/04, 31/07, 31/10, 31/01) (`src/microEntreprise.js`, vérifiées le 29 oct.).
À revérifier par une session qui a accès à ces sites.

## 4. Preuves

Voir la PR. Banc `scripts/bancs/declarer-guide.cjs` (7 cas × 390/1512 × sombre/clair) ; audits mis à jour :
`audit-onglets-d` §B, `audit-compta-estimation` E7, `audit-combien-declare` A2 (+ mutation).
