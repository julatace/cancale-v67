# 1er déc. 2026 — L'aperçu des bordereaux refait : l'attente qui suit chaque PDF, l'étiquette en grand, le tampon hors de tout texte

Branche `claude/apercu-bordereaux`. **Pas fusionnée** : captures et vidéos d'abord envoyées à Julien pour validation.

## La demande (Julien, capture de Ventes à l'ordinateur, feuille « Aperçu avant impression · 5 bordereaux »)

« je veux que tu fasses une animation le temps que la génération du bordereau soit finie, je veux que tout soit parfait
parce que là je n'aime pas le design, je veux que ce soit beaucoup mieux ». Sur sa capture : la page du haut est celle
des CONSIGNES du transporteur (« 1. On imprime l'étiquette… 4. On emballe… »), l'étiquette plus bas et coupée ; le
tampon « N° 260 + titre » posé PAR-DESSUS le texte des consignes, illisible ; une phrase, une case, un bouton vert.

## Ce qui est livré

### 1. L'attente suit les étapes RÉELLES (`AttenteBordereaux`, `src/impression/ApercuAvantImpression.jsx`)
- La feuille s'ouvre au toucher « Imprimer (N) » sur une pile de feuillets miniatures : un feuillet par bordereau
  (8 montrés, « +k » au-delà). Chaque feuillet passe « en attente » (pointillés) → « lu » (le PDF est récupéré : il
  glisse en place, 240 ms) → « tamponné » (le tampon « N°260 » s'imprime dessus avec un petit impact, 260 ms) ou « ! »
  (raté). Compteur « 3/5 », phase (« Récupération des bordereaux », « Tampon des N° »), barre fine (transform scaleX).
- La progression vient du moteur : `composerLot(…, { suivi })` dit `{ type: 'lu', cle, ok, raison }` après la lecture de
  CHAQUE PDF et `composerBordereaux(…, { etape })` dit `{ type: 'pose', cle, ok, mode }` après le tampon de chacun.
  Rangée par signature (`progresRef`, `suiviPour`) : une préparation d'avance du téléphone a la sienne aussi.
- Dès que le PDF est prêt, l'aperçu s'affiche (aucune attente ajoutée, fondu 180 ms). Mouvement réduit : fondus seuls.
- Un bordereau raté est NOMMÉ avec SA raison (`impr.raison.*`) et « Réessayer » (la même sélection, préparation refaite) —
  pendant l'attente comme dans l'aperçu (« 1 bordereau manque · N°262 New Balance 550 · la base n'a pas répondu »).
- La pilule « En cours… 3/5 » ne double plus la feuille (elle reste pour un échec) ; la feuille porte
  `data-acc-pendant="colis.imprimer"` (le contrat de l'accompagnement).

### 2. La feuille refaite
- Titre « Aperçu avant impression » (le nombre n'est plus écrit deux fois : il est dans le bouton).
- UNE phrase « Vérifie le N° sur chaque étiquette. », le reste sous « Pourquoi ? » (glisser, « Appliquer à tous »,
  « Page entière », rien ne part avant « Imprimer »).
- La scène : chaque bordereau dans une piste horizontale (défilement aimanté, au doigt), **cadré sur son ÉTIQUETTE**
  (`pose.etiquette` : la zone de l'étiquette repérée par `zoneEtiquette`, resserrée sur son encre — `boiteEncreDans`,
  un filet de découpe fin ne compte pas — et agrandie au tampon s'il en déborde). « Étiquette / Page entière » (deux
  touches) montre les consignes. Le PDF imprimé ne perd rien.
- Le ruban : une vignette par bordereau (l'étiquette copiée du rendu de sa diapositive, aucun second rendu du PDF) avec
  son N° ; flèches ‹ › à l'ordinateur, ← → au clavier.
- Sous la scène : le titre de l'article, « N° à sa place d'origine ». Le signal « N° posé dans la marge de l'étiquette »
  ou « N° sur une fiche colis » quand c'est le cas (`data-impr-apercu-signal`).
- Le pied : « Appliquer à tous les bordereaux de ce type » à gauche, UN bouton plein « Imprimer 5 bordereaux » à droite
  (pleine largeur au téléphone).
- `SceneTampons` dessine maintenant dans un canevas à part, recopié seulement s'il est le dernier demandé : un dessin
  plus ancien qui finissait après un plus récent laissait la page décalée sous ses tampons (vu en capture pendant ce lot).

### 3. Le tampon par défaut ne recouvre JAMAIS un texte imprimé (`chercherPlaceTampon`, `tamponnerBordereau`, App.jsx)
Cause mesurée sur des bordereaux de forme réaliste : la recherche d'un blanc ne voyait que l'encre sous la luminance 200 ;
un texte gris clair (0,82 ⇒ 209) ou jaune pâle (≈ 237) — courant dans les consignes — passait pour du papier.
- Chaque texte lu dans le PDF par pdf.js (`rendu.boitesTexte`, jambages compris, + 1,5 pt) compte comme de l'encre,
  quelle que soit sa couleur ;
- passes, la première qui trouve gagne : ① sur l'étiquette (quand aucune place rapide n'est choisie), encre stricte
  (< 235), le blanc le plus proche de SON centre ; ② la page, encre stricte ; ③ la page, encre de toujours (< 200 : un
  fond gris ou un scan ne bloquent pas tout) ; ④ (nouveau) la MARGE de l'étiquette (1,5 mm de blanc), toujours hors
  texte, codes, QR, adresse — `mode: 'marge'`, dit dans l'aperçu ; ⑤ la fiche colis (inchangée).
- Inchangés : la place posée à la main (même sur du texte, fond blanc), « Appliquer à tous » (`vrm_tampons`), les zones
  interdites, la mention au-dessus du QR, la thermique.

### Règles non touchées
Génération et récupération du PDF (§3, autorisé), rien ne part avant SON « Imprimer », aucun achat d'étiquette eBay (§2.8),
le PDF rangé jamais modifié.

## Preuves
- `scripts/bancs/tampon-sans-texte.cjs` (NOUVEAU) — vrai `poserBordereau` dans Chromium + pdf.js, 5 formes inventées
  (`scripts/bancs/_bordereaux-inventes.cjs` : Vinted Go, Mondial Relay, Relais Colis, Chronopost A4 paysage, Colissimo
  10×15 ; consignes gris clair et jaune pâle, adresse inventée, code-barres et QR factices). Juge sur le RENDU de la page
  d'origine : 0 pixel imprimé (min RGB < 245) et 0 boîte de texte sous le tampon, tampon sur l'étiquette quand elle a
  un blanc : **23 verts**. Code d'avant (origin/main) : **11 rouges** (Chronopost 1 321 px de texte sous le tampon,
  Colissimo 1 244 px). Mutations : `sansBoites` 2 rouges, `sansBoites+seuilAncien` rouge, `sansCadre` 3 rouges. L'encre stricte (< 235) ne joue que sur une page qui porte du texte lisible : un scan garde la règle de toujours (banc `tampon-bordereau` : 188 verts).
- `scripts/bancs/apercu-bordereaux.cjs` (NOUVEAU) — l'app construite, 1512 souris et 390 iPhone tactile, clair et
  sombre ; la lecture du 4ᵉ PDF TENUE (requête retenue, §6.5) : 3 lus / 2 en attente / « 3/5 », rien ne bouge tant
  qu'elle est tenue, relâchée ⇒ l'aperçu (5 diapositives, la 1ʳᵉ cadrée sur l'étiquette, ruban de 5 N°, une phrase,
  un plein « Imprimer 5 bordereaux », rien d'ouvert), vignette ⇒ son bordereau, « Page entière », « Imprimer » ⇒ PDF de
  5 pages chacune SON N° ; un PDF en 503 ⇒ 4 en aperçu + « N°262 » nommé, raison, « Réessayer » ⇒ 5.
- Voisins : `tampons-apercu` 48 verts, 8 rouges — les MÊMES 8 (B0–B3, « Imprimer » d'une vente seule) que sur origin/main
  (28 verts, 8 rouges sur l'arbre d'avant) ; P2/P5 portés : le N° par défaut est sur l'étiquette, le glisser vise le blanc
  entre notice et étiquette. `audit-selection-bordereaux` 5e porté (`suivi` dans la signature de `composerLot`).
- Captures (données inventées) : `img/2026-12-01-apercu/` ; vidéos (non versionnées) dans le scratchpad de la session.

| | |
|---|---|
| Attente, 1512 (le 4ᵉ PDF tenu) | ![](img/2026-12-01-apercu/apercu-01-1512-attente.png) |
| Aperçu, 1512 | ![](img/2026-12-01-apercu/apercu-02-1512-apercu.png) |
| Aperçu, 1512 sombre | ![](img/2026-12-01-apercu/apercu-02-1512-apercu-sombre.png) |
| Un bordereau manque, 1512 | ![](img/2026-12-01-apercu/apercu-05-1512-manque.png) |
| Attente, 390 | ![](img/2026-12-01-apercu/apercu-06-390-attente.png) |
| Aperçu, 390 | ![](img/2026-12-01-apercu/apercu-07-390-apercu.png) |
| Tampon AVANT (sur la consigne jaune pâle) | ![](img/2026-12-01-apercu/tampon-chronopost-avant.png) |
| Tampon APRÈS | ![](img/2026-12-01-apercu/tampon-chronopost-apres.png) |
- Portés sur la règle : `audit-tampons` T6 (l'état de l'aperçu porte aussi `reessayer`).

## ÉTAT À LA REPRISE
- PR ouverte, NON fusionnée : attendre la validation de Julien sur les captures et les vidéos.
- Non mesuré : un vrai bordereau de Julien (aucun dans le dépôt). Si un vrai PDF garde le tampon sur un texte, rejouer
  `BANC_REELS` du banc `tampon-bordereau` sur une copie hors dépôt et regarder `rendu.boitesTexte` (un texte dessiné en
  image n'a pas de boîte : seule l'encre stricte le protège).
- Choix à faire valider : le N° va désormais d'abord SUR l'étiquette (le blanc le plus proche de son centre) — visible
  dans l'aperçu et collé au colis ; s'il le préfère sur la partie à jeter, une place rapide (Paramètres → Tampons) le dit.
