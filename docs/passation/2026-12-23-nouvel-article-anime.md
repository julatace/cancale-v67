# 23 déc. 2026 — « Créer une nouvelle annonce » : le robot remplit, trois sources de photos, le Studio d'abord

Branche `claude/nouvel-article-anime-23dec` (partie de `claude/train-app-6-23dec`) · pas de PR : le gardien du train
l'intègre au train app 7 · bancs `scripts/bancs/nouvel-article-anime.cjs` (nouveau), `nouvel-article.cjs`,
`annonces-nouvel-article.cjs`, `preparer-photos.cjs` · audit `scripts/audit-etat-tolerant.cjs` (nouveau).

## Ce qu'a dit Julien
« Une animation avec le robot qui remplit tout, en continuité », « qu'on voie toutes les photos », « qu'on puisse
interrompre et qu'après il reprenne automatiquement », « soit tolérant sur les états : ne dis pas qu'il y a des petits
défauts alors qu'il n'y en a pas » ; puis « ça peut pas être plutôt créer une annonce ? avec des photos de la galerie,
des photos à prendre ou les articles qu'on a déjà pris en photo dans VRM », « je vois pas où est l'endroit pour
publier », « Studio n'apparaît que quand je vais dans Photos et que je fais Annuler ».

## Ce qui a changé
1. **Le nom** : « Créer une nouvelle annonce » partout (titre de la feuille, « + », Annonces, Aujourd'hui, colonne de
   l'ordinateur, Stock) ; « Nouvel article » n'est plus visible (clés `ea.nouveau`, `egalite.publier`, `egm.nouvel`,
   `stock.nouvelArticle`, `atv.nouvelArticle`… dans les 5 langues). `bm.nouvelArticle` (« Nouvel article suivi »)
   est une catégorie d'e-mail de Vinted : gardée exprès.
2. **Trois sources, en tuiles égales** (`SourcesPhotos`, `src/enAttente/SourcesPhotos.jsx`) : « Galerie » (plusieurs),
   « Prendre des photos » (le `Viseur` du Studio, `src/atelier/Studio.jsx` — pas un second appareil ; repli sur
   l'appareil du téléphone sans `getUserMedia`), « Déjà photographiés » = la liste « En préparation » du Studio
   (`articlesEnPreparation` : des FICHES avec un N°, jamais une photo seule, donc ni capture d'écran ni page de cahier).
   Choisir un article reprend SA fiche (titre, marque, taille, état… à lui, jamais réécrits) et ses photos
   (`lireStudioTout` du N°) ; « Créer » MODIFIE cette fiche (`modifierArticleEnAttente`) : même N°, aucune photo
   réécrite, aucun N° neuf. « Plusieurs articles ? » ouvre Photos en vrac
   (`ouvrirSerie({ fichiers })`, lot de l'agent « vrac ») ; au-delà de 12 photos, VRM le PROPOSE (« 15 photos : plusieurs
   articles ? Les trier », `data-na-vrac="propose"`), jamais d'office : une rafale de 15 photos d'UN article reste ici.
3. **Le robot remplit** (étape « Les détails ») : la galerie montre toutes les photos (la principale balayée pendant la
   lecture, toucher une vignette la met en principale) ; la lecture est annoncée (« VRM lit tes photos… » ; « L'IA lit
   tes photos… » seulement à l'ordinateur), puis chaque champ s'écrit l'un après l'autre, au rythme du vrai résultat
   (`robotRemplit.js`, pur). **Toucher un champ arrête le robot sur ce champ** ; « Continuer » reprend au champ
   suivant ; ce qu'il a écrit n'est jamais écrasé ; « Refaire ce champ » rend la main au robot pour CE champ.
   Mouvement réduit : les champs apparaissent sans balayage, un par un. Jetons de mouvement `--n-anim-*`
   (`src/natif/jetons.css`).
4. **Le brouillon survit à la fermeture** (`brouillonNa.js` : `vrm_na_brouillon` + photos en IndexedDB ; l'article
   repris de « Déjà photographiés » est retenu par son id) ; effacé à la création.
5. **État tolérant** (`src/publier/etatTolerant.js`) : par défaut « Très bon état » ; plus bas SEULEMENT sur un défaut
   PROUVÉ (type net, confiance ≥ 0,8) ; jamais « Neuf avec étiquette » s'il ne l'a pas choisi ; aucune phrase de défaut
   dans la description sans preuve. La même règle dans l'IA en ligne (`api/_lib/ia-en-ligne.js`), l'IA de Chrome
   (`src/atelier/iaFiche.js`) et les règles (`annonceVinted.js`, `annonceLecture.js`). Audit `audit-etat-tolerant.cjs`
   (22 contrôles, 8 mutations toutes rouges ; rouge sur le code d'avant).
6. **Le prix n'est jamais rempli par VRM.**
7. **Les entrées en vue** : bouton plein nommé en tête d'Annonces au téléphone (`data-na-creer="annonces"`, le seul
   plein ; le rond « + » sans texte de la tête est retiré), plein de la tête à l'ordinateur, une rangée sur
   Aujourd'hui (`data-na-creer="aujourdhui"`, jamais une carte de reproche), une ligne nommée en tête de la colonne de
   l'ordinateur (`data-na-creer="colonne"`), et la 1re action, principale, du disque « + » (`cle: 'creer'`).
8. **Le Studio d'abord** : le défaut venait de `depart.appareil` (effet de `Atelier`, `src/atelier/Atelier.jsx`) posé par
   la tuile « Photos » du menu (`photosMenuV4`) et l'action « photos » du « + » : l'appareil s'ouvrait seul, le Studio
   n'apparaissait qu'après Annuler. Les deux ouvrent maintenant `ouvrirAtelierVente({})` : l'écran Studio (étape
   « photos », la liste `EnPreparation`), avec en haut « Prendre des photos », « Importer de la galerie » et, dès qu'il
   y a des photos, « Créer une nouvelle annonce » (les photos partent dans la création, la séance est rangée).
   L'option `appareil` reste pour un appelant explicite.

## Pour l'écran eBay (agent eBay)
`SourcesPhotos` se branche tel quel : `<SourcesPhotos M site="ebay" article={fiche|null} onPhotos={(blobs,{source})}
onArticle={(fiche, blobs)} avecVrm/>` ; `photosDeLArticle(M, fiche)` → `Blob[]`. Il ne téléverse rien et n'écrit
rien. Le formulaire eBay (`ChoixPhotosVrm`) doit le prendre à la place de son bloc à lui (l'agent eBay le fait).

## Ce qui N'EST PAS fait (chantier à part)
**Publier sur Vinted ET eBay depuis la même feuille**, avec deux colonnes par étape (titre 80 car. eBay, catégorie et
spécificités eBay requises, correspondance d'état, prix par site au-dessus du plancher, livraison gérée par eBay jamais
gratuite), « appliquer aussi », un aperçu fidèle des deux annonces et « Publier sur 2 sites » indépendants (Vinted en
file si l'extension n'est pas connectée). L'interface eBay à appeler existe (`preparerBrouillonPartout`,
`publierBrouillonEbayMaintenant` dans `src/ecrans/Ebay.jsx`, idempotentes par id/N° et SKU `VRM-{n°}` ; récit de
l'agent eBay : `docs/passation/2026-12-23-vinted-ebay-archi.md`). C'est un lot à lui seul.

## Bancs
`nouvel-article-anime` 131/0 (`--prouve` : code d'avant rouge, mutations pause-ignoree, sans-brouillon, etat-strict, sans-deja,
sans-galerie rouges ; la mutation « écrase » (garde retirée à trois niveaux) est ROUGE, 2 rouges en 390 sans IA : l'analyse par
règles rend « Baskets gris », le titre tapé est réécrit ; passes 0 et 3 : 51/0. SA marque « Adidas » (l'analyse dit « Nike ») est
aussi jugée — en 1512 avec IA, l'analyse garde déjà SA saisie, la mutation n'y change rien ; `MUTER=<nom>` montre une mutation ligne à ligne),
`creer-annonce-entrees` 30/0 (rouge sur
origin/main : l'appareil s'ouvrait seul, `viseur:true`), `annonces-nouvel-article` 18/0, `nouvel-article` 165/0,
`rafale-plus` (l'appareil de la création est le viseur du Studio ; A vert ; M « marque ratée » rouge, même cause que R ci-dessous). `preparer-photos` : B (5 onglets égaux) et R
(« Marquer mes photos » allumé) sont DÉJÀ rouges sur la base du train (5b9d18a798, mesuré) — pas ce lot.

## À savoir
- **Les consignes de l'IA ont changé** (état tolérant) ⇒ l'empreinte `EMPREINTE_CONSIGNES` change ⇒ le verdict
  « PRÊT » de l'IA en ligne est périmé : relancer Administration → « Tester l'IA ».
- Photos en vrac (`serie`) peut faire passer `defautsVus` à `proposerAnnonce` : sans lui, l'état reste « Très bon état ».
- Rien de plus n'est chargé au démarrage : `SourcesPhotos`, le `Viseur` et `EnPreparation` sont chargés à la demande.

## Geste de Julien
Aucun (relancer « Tester l'IA » dans Administration quand il veut l'IA en ligne).
