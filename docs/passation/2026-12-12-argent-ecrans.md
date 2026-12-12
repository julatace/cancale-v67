# 12 déc. 2026 — lot « argent-ecrans » : la présentation des écrans d'Argent

Branche `claude/argent-ecrans-12dec`. Lot parallèle à « chiffres alignés » (les RÈGLES), « dates de versement »
et « onglets justes » : ici rien ne change dans un calcul — seulement ce que l'écran montre et comment.

## Constats (base de démonstration v4 inventée, 390 et 1512, sombre)

1. **Feuille « Déclaration » du téléphone mal rangée** (le « styles de cartes incohérents » signalé) : la feuille est un
   portail, HORS de `.vrm-main`. Toutes les règles de Compta sont écrites `.vrm-main[data-ecran="compta"] …` et
   `.vrm-main .vrm-compta-*` (styles-premium.css, premium-ecrans.css, styles-compta-claire.css) : aucune n'y arrivait.
   Mesuré : titres de section collés au bord (x = 0), « DAC7Ce que chaque plateforme… » collés sur une ligne, cartes de
   statut en une colonne étroite, deux fonds de carte. À l'ordinateur (pas de feuille) tout était juste.
2. **DAC7 : la règle légale en paragraphe** (« Au moins 30 ventes ou plus de 2 000 € dans l'année sur une plateforme :
   elle transmet… avant le 31 janvier. Chaque compte est jugé seul. ») — 35 mots en texte courant ; et **tout l'écran
   DAC7 (`src/Dac7Comptes.jsx`) était en dur en français** (verdicts, Ventes/Montant, rapport, blocage, PDF/Tableur).
3. **Jargon dans Statistiques** : « CA depuis le début », « Panier moyen », « CA vendu », un « brut 198 € » seul.
4. **Factures** : « Tant qu'il manque ton nom, la forme (EI, SASU…), ton SIRET, ton adresse, ton code postal, ta ville,
   ton régime de TVA, ton e-mail, rien ne part seul : VRM te demande. » — une phrase de 30 mots.
5. Vérifiés sans défaut : les exports (URSSAF, comptable, registres, DAC7, récap, livre de police, eBay, e-reporting)
   commencent par le BOM UTF-8, séparent par « ; » et écrivent les décimales à la virgule (Excel/Numbers FR) ;
   « J'ai déclaré » n'est écrit que sur son clic (`demanderDeclaration`, bouton éteint quand rien n'est à noter).

## Ce qui change

- `src/ecrans/Compta.jsx` : le corps de la feuille porte la même portée que l'écran (`vrm-main` + `data-ecran="compta"`,
  marge de 16 px). La coque n'est pas touchée (`.vrm-app-shell .vrm-main` ne s'y applique pas : la feuille n'est pas dans
  la coque) ; `document.querySelector('.vrm-main')` trouve toujours la page (la feuille vient après dans le DOM).
- `src/Dac7Comptes.jsx` : tous les textes par `tr()` (clés `d7.*`, `src/i18n/langues/*/dac7Ecran.js`, 5 langues) ; en tête
  « Seuil : 30 ventes ou 2 000 € par an » (7 mots), la règle entière + « une déclaration, pas un impôt » + la source
  (directive européenne DAC7, 2021/514) sous « Pourquoi ? ». Montants par `montant()`, dates par la langue choisie.
- Statistiques : « Vendu depuis le début » (la même source que « Vendu », `ventesFaites`), « Prix moyen d'une vente »,
  « Vendu », « bénéfice brut » au lieu de « brut » seul (fr/en/es/it/de). « Bénéfice brut » reste le nom de la notion
  (`src/beneficeNoms.js`) : il n'est pas renommé.
- Factures (`src/facturePro/ReglageEnvoiComptes.jsx`) : « Fiche incomplète : VRM demande avant d'envoyer », la liste des
  mentions sous « Pourquoi ? ».
- `src/nouveautes.js` : ligne `argent-ecrans` (+ traductions).

## Preuve

Banc `scripts/bancs/argent-ecrans.cjs` (base démo, 390 tactile et 1512, français puis anglais) : A1 titre/résumé de repli
sur deux lignes DANS la feuille ; A2 titres de section ≥ 12 px du bord ; D1 seuil ≤ 8 mots, règle et source repliées ;
D2 DAC7 en anglais sans mot français ; S1 pas de « CA », « Panier moyen », « brut » seul ; F1 ≤ 8 mots + « Pourquoi ? ».
- Sur `origin/main` (git archive, même banc) : **14 rouges**.
- Sur la branche : **tout vert**.
- Mutation (retirer `vrm-main`/`data-ecran` du corps de la feuille, la marge gardée) : A1 rouge (A2 reste vert : il juge la marge, posée sur le même corps).
Captures avant/après (sombre, 390 et 1512, démo) : `docs/captures-revue/argent-ecrans/{avant,apres}/`.
Script de captures : `scripts/bancs/_argent-ecrans-captures.cjs`.

## Suite de la revue (même jour)

Demandé par la session de coordination sur `apres/feuille-declaration-390.png` :
- **Clôturer** (`src/ClotureVue.jsx`) : une raison « pas su » portée par 2 étapes ou plus est dite UNE fois sous le titre
  (« Ouvre Ventes une fois pour tout calculer » + « Ouvrir Ventes », porte `ventes` → `cat_ventes` ; « Choisis ton statut pour
  calculer le reste ») ; ces étapes ne montrent plus ni « Pas su », ni « — », ni la phrase (`data-cloture-tue`, le ton
  `passu` reste pour les audits). L'inventaire « à faire le 31 » n'écrit plus le grand « 31 déc. » à côté de l'étiquette.
- **Une surface** : dans la feuille, `.vrm-mb` prend `--n-v3-surface` (#17171A) au lieu de l'ardoise `--mb-carte` (règle DANS
  `@layer vrm-premium`, sinon un `!important` hors couche perd).
- **Statut** : une option = nom + une ligne ; ce que VRM fait pour chacune sous un seul « Pourquoi ? ».
- **« Déclarer » ×3** : le grand chiffre sans période s'appelle « À déclarer » (`v4a.dec.titreSans`). Restent deux
  navigations (le segment d'Argent et les pilules Mois · Année · Déclarer de la maquette 14 validée) : pas retirées
  ici, plusieurs bancs les utilisent — décision de design à prendre.
- Banc : C1–C5 ajoutés, tout vert. audit-cloture-simple 53 / audit-cloture-annee 54 verts, banc cloture-portes vert.
  Banc cloture-annee : 2 rouges « J 390-clair » (clic qui expire) — IDENTIQUES sur origin/main, pas de ce lot.

## Revue du 12 déc. (captures montrées avant Julien)

- **Les captures d'avant mentaient** : `_garde-reseau.cjs` pose `vrm_banc_dom_ancien='1'` (le DOM d'avant le 17 nov.) sauf
  `vrm_design_v2='1'`. Les deux rangées « Déclarer » (segment Résumé/Statistiques/Déclarer/Factures + pilules Mois/Année/Déclarer)
  n'existaient QUE dans cet échafaudage : au téléphone, le vrai design n'a que les pilules (`ArgentNav` rend `null`). Nouvelle
  section R du banc, sur le vrai design (`ls: { vrm_design_v2: '1' }`) ; les captures `*-reel-*` sont celles à montrer, les
  anciennes `declarer/stats/factures` sont retirées de `docs/captures-revue/argent-ecrans/apres/`. R3 : une seule rangée dit « Déclarer ».
- **L'île « Mis à jour à … »** (`PastilleNeuf`, `src/VeilleTempsReel.jsx`) se posait sur le titre « Argent » et sur le rond
  « retour » de Statistiques : elle se tait quand `#vrm-contenu[data-espace=argent]` (elle ne dit rien d'utile là). R1 la compte.
- **Déclarer « pas su »** : plus de « — » seul en grand ni de « J'ai déclaré » grisé pleine largeur. UNE ligne dit pourquoi, UN
  bouton fait le geste : statut pas choisi ⇒ « Choisis ton statut pour calculer ça. » + « Choisir mon statut » (la feuille) ;
  rythme ⇒ idem ; ligne pas publiée ⇒ « Ouvre Ventes une fois… » + « Ouvrir Ventes ». Les rangées inconnues (à dater, plafond)
  ne se montrent pas sous la raison ; le bandeau générique « pas encore calculé » ne double plus Déclarer au téléphone. R2.
- **« Pas encore calculé » était-il un bug ?** Non, deux choses : (1) la démo n'a pas de statut choisi ⇒ `P.etat='statut'`, vrai
  état ; (2) le serveur des bancs (`design-passe.cjs`) répondait OK aux écritures sans les garder : Ventes PUBLIAIT bien
  `vinted_urssaf_mois` (décembre 1 284 €, mesuré), puis la relecture du nuage l'effaçait (fusion à trois voies : « retirée
  ailleurs »). Option `b.garderEcritures` (ce banc seul) : la ligne `main` garde ce que l'app écrit, comme la vraie base. R4 :
  après Ventes, la ligne reste publiée ; à 1512 Déclarer affiche le CA (au moins 6 174,20 € sur 2026).
- **Bénéfice « — pas encore calculé » de Statistiques** : capture du DOM ancien, Ventes jamais ouvert (`vrm_benefice_jours` pas
  publié). Vrai design : marge 45 %, bénéfice par mois au graphe (1512). Le « — Pour vendre » du téléphone = pas de durée de vente
  mesurable dans la démo.
- **Graphe Bénéfice (Statistiques, 1512)** : « au plus » ne parlait PAS de couverture (5/5) mais des FRAIS pas confirmés
  (`src/vraiBenefice.js`, `etat 'auPlus'` : un boost peut manquer) — une vraie incertitude. Elle n'est plus sur chaque barre :
  UNE ligne sous le graphe (« 47 ventes aux frais pas confirmés : le bénéfice peut être plus bas. », `sg.benef.auPlus`,
  `data-sa-benef-auplus`), et dans la bulle du mois. Étiquettes courtes (« 538 € », « 1,2 k€ ») : plus de chevauchement, Déc
  dans la carte. Banc R5 (rouge sur l'ancienne tête : 2 chevauchements, Déc hors carte, « au plus » sur 6 barres à 5/5…17/17) ;
  `vrai-benefice` V7 mis à la règle (88 verts). `argent-lisible` (hors CI) : 24 rouges à 390, tous « Statistiques s'ouvre sur
  Aperçu » (clic qui expire, vue téléphone différente) — 1512 vert, pas de ce changement.
- `design-v2-argent` (hors CI) : 115 rouges, banc du design v2 périmé — pas de ce lot.

## Pas fait (à reprendre)

- Checks S1/F1 du banc tournent encore sur le DOM ancien (textes absents du vrai design).

- `src/ecrans/Stats.jsx` garde beaucoup de petits textes en dur en français (« ventes pas pu être lues », « je lis tes
  ventes… », « Vendu », « depuis le … ») : un lot de traduction à part.
- Déclarer au téléphone : « Déclarer » apparaît trois fois (segment, pilule, libellé du chiffre quand rien n'est calculé).
- Statistiques : l'écart « +2087 % » contre un mois d'avant presque vide est juste mais peu parlant.
- Le geste de Julien : aucun. Changement VISIBLE ⇒ pas fusionné, captures à regarder.
