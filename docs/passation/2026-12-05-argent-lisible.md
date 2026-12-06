# Argent lisible en 3 secondes (5 déc.)

Julien (5 déc., captures iPhone de Argent → Factures et Statistiques) : « dans Factures, Argent en règle générale, toujours
des statistiques de merde et incompréhensibles visuellement… je veux que tu améliores ça ». Aucune règle de calcul ne change :
chaque chiffre vient de la source d'hier ; ce lot range, dessine et dit quoi faire.

## Ce qui change

**Mois (onglet Vendu)** — sous le grand chiffre : « −15 % sur la même période en novembre ». Comparaison au MÊME MOMENT du mois
d'avant (du 1er au même jour, même heure : `memeMomentMoisAvant`, src/argentComparaison.js), par la règle du vendu
(`valeurChiffre('vendu')` sur une plage). Pas comparable (mois d'avant pas su, à 0, partiel, ou historique qui ne le couvre pas)
⇒ rien ; mois en cours partiel ⇒ « au moins ». C'est le même nombre que la vitrine de Statistiques (« par rapport à novembre »),
vérifié par le banc.

**Statistiques** — un 5e segment « Aperçu », ouvert par défaut (`vrm_stats_seg`, src/aujourdhui/pilotage.js `SEGMENTS_STATS`) :
- « Vendu, mois par mois » : six barres (src/natif/Barres.jsx), un mois touché dit son montant ; les MÊMES nombres que
  Argent · Mois · Vendu (`valeurSel('vendu')` mois par mois, la même couverture) ;
- « D'où vient l'argent » : un anneau par site (dès deux sites) et sa légende (montant, %), le modèle `statsFenetre` de la période ;
- « Quel compte vend » : une barre par compte.
- Rien lu ⇒ UNE phrase et « Relier un compte ».
Ailleurs dans Statistiques, plus de murs de « — » :
- Pilotage : journal de l'extension pas lu (ou vide) ⇒ « Le dernier geste », « Ce que VRM fait pour toi », « Messages aux favoris »
  laissent place à UNE carte « L'extension n'a encore rien noté. Installe-la, puis ouvre Vinted. » ;
- Finances · Stock : rien lu ⇒ une phrase ; « Ce que tu vends le mieux » : le tri choisi sans aucune valeur passe au nombre de
  ventes (une phrase le dit) ; classé par marge, les lignes sans prix d'achat sont repliées sous « N autres, sans prix d'achat »
  (elles restent dans la page, le banc rentabilite les recompte) ;
- Leboncoin / Vestiaire (« Temps pour vendre », « Taux de vente », « Ce qui part vite ») : aucun des trois connu ⇒ UNE phrase
  (`pa.rien.*`).
Le chiffre du mois n'est pas redit dans l'Aperçu (§7 : le mois en cours ne montre son montant que si on touche un autre mois).

**Factures · À envoyer** (src/FacturePro.jsx `FacturesAEnvoyer`) — une ligne dit ce que c'est (« Factures pour tes acheteurs
pro, à leur envoyer. » + Pourquoi) ; les ventes sont RANGÉES PAR ÉTAT : « Prêtes à envoyer » (son seul geste « Envoyer les N
prêtes »), « En attente » par raison (la raison dite une fois, ce qui MANQUE, jamais « Pas prouvée »), « Ventes annulées »
(avoir), « À vérifier ». La rangée entière ouvre la facture ; le nom de l'acheteur n'est plus écrit (la feuille le montre).

Textes : `src/i18n/langues/*/argentQuestions.js` (`sa.*`, `pa.rien.*`, `fa.grp.*`, `fa.explique*`, `arq.vsMois*`).

## Preuves
- `scripts/bancs/argent-lisible.cjs` (390/1512, clair/sombre, base `volume` + base où rien n'est lu) : 89 verts (Pilotage ET Finances jugés). Sur `origin/main` :
  12 rouges (pas d'Aperçu, murs de « — » en Finances/Leboncoin/Vestiaire, pas d'écart sur Mois). Mutations : six mois de l'Aperçu
  décalés d'un euro ⇒ C rouge ; journal vide jamais replié ⇒ T rouge.
- `scripts/bancs/facture-acheteur-pro-bouton.cjs` C3/C4 réécrits pour les groupes (rouges sur main) : 30 verts.
- Captures : `scripts/bancs/_argent-captures.cjs` (Mois, Statistiques, Factures).

## Factures acheteurs : une icône facture par ligne (5 déc., 2e retour de Julien)
« On ne comprend pas que c'est les factures, je veux un logo facture à la place de Pourquoi et Envoyer. » Titre « Factures
acheteurs » ; chaque ligne porte UN bouton icône (`receipt`, rond, 44 px, `data-fa-icone-etat`) : prête = disque plein (ouvre
la facture, envoi confirmé comme hier), en attente / à vérifier = disque atténué (la raison, la même feuille), vente annulée =
cerclé (l'avoir, confirmé). La couleur est sur un `span` dans le bouton : des règles globales `!important` rendent transparent
tout bouton d'une rangée. Banc facture-acheteur-pro-bouton C6 (une icône par ligne, son état, aucun bouton texte) et C7 (pleine ≠
atténuée) : rouges sur main, rouges si on remet les boutons texte (mutation). Captures : `docs/design/avant-apres/argent-5dec/`.

## Aperçu, 2e passe (5 déc., retour de la coordination)
UN héros qui suit la période (« Vendu · ces 30 derniers jours », `valeurSel('vendu')` sur la fenêtre = le CA de « Finances ») ;
barres des six mois hautes (96 px téléphone, 140 px ordinateur), montant écrit au-dessus, mois en cours à l'accent ; « D'où vient
l'argent » dès deux sites (un seul site redisait le héros) ; titres espacés et « 30 j » collé aux rubriques à l'ordinateur ; le
panorama du mois (Vendu / Bénéfice / Temps pour vendre…) n'est plus sous l'Aperçu (`sansPanorama`, l'écran d'avant le garde).

## Plus de « Mois ▾ » dans Statistiques (5 déc., 3e passe, coordination)
- Ventes, panier moyen, marge connue : une rangée de 3 tuiles dans l'Aperçu, sous le héros, sur la MÊME fenêtre (`statsFenetre`,
  les nombres de « Finances » ; `data-sa-tuile`, `data-sa-fenetre`).
- L'objectif du mois se règle dans Argent · Mois · Vendu : le bloc complet `ObjectifDuMois` (rythme, 3 derniers mois, bilan) est
  DÉPLACÉ tel quel dans src/ecrans/ObjectifDuMois.jsx ; Statistiques n'en montre plus.
- Plus de sélecteur de période du mois ; « Plus de chiffres » reste replié en bas, sans « En bref ».
- Les cartes restées sous les rubriques (Annulations, Offres, frais par site…) suivent la fenêtre : `bornesPeriode('j7'|'j30'|'j90')`
  (src/statsVentes.js) = les bornes de `fenetre` (pilotage.js), la période d'avant = les n jours juste avant. Aucune somme ne change.
- Bancs : argent-lisible O/P (aucun sélecteur de mois, tuiles = Finances, à 7 j tout suit ; rouges sur main), offres-objectif (le
  réglage dans Mois, Statistiques sans objectif ; rouge sur main), ventes-e2 (Annulations sur la fenêtre de 30 j).

## Les graphiques de l'Aperçu (5 déc., 4e passe — Julien : « les graphiques sont pas ouf », « on peut faire un CA et un bénef »)
src/natif/ecrans/StatsGraphes.jsx (HTML + SVG, aucune bibliothèque) ; les nombres de src/aujourdhui/StatsBranche.jsx.
- **Chiffre d'affaires** : colonnes sur une ligne de base, sans rail. 2 ou 3 repères discrets avec leur valeur sur l'axe. Une
  seule encre pour les mois finis, le mois en cours en contour (« en cours »). 12 mois à l'ordinateur, 6 au téléphone, à partir
  du 1er mois qui a des données. Montant au-dessus de chaque colonne ; toucher ou survoler ouvre une bulle « Nov. 2026 · 3 723 € · 104 ventes ».
  `valeurSel('vendu')` et `valeurSel('ventes')` mois par mois, la couverture d'avant (`data-sa-mois6` = Argent · Mois).
- **Bénéfice** : à côté à l'ordinateur, dessous au téléphone, sur les MÊMES mois. `vraiBenefice` (la règle de Gains et de l'export,
  mois du versement). Sous chaque mois, la couverture « k/n ». Aucun prix d'achat connu ⇒ pas de colonne et « — ». « Au plus »
  quand des frais ne sont pas confirmés : c'est la règle de src/vraiBenefice.js, pas « au moins », parce qu'un boost oublié ne
  peut que baisser le bénéfice. Un négatif passe sous la base, en gris. « Compléter les prix d'achat » ouvre la saisie en série.
- **Rythme du mois** : le cumul jour par jour de ce mois, et en pointillé le mois d'avant aux mêmes jours. Pastille d'écart en bout
  de courbe = `comparerMois` d'Argent · Mois.
- **Quel compte vend** : barres de 8 px à la PART du total, triées, « vendeur_1 · 1 213 € · 33 % · 19 ventes ».
- Contrastes : marques ≥ 3:1, textes ≥ 4,5:1, clair et sombre ; les repères (#474E56 en sombre) restent discrets.
- Bancs : argent-lisible G (pas de rail, hauteur proportionnelle à 1,5 px près, même ligne de base, contour du mois en cours,
  deux séries et leur légende, pastille = Mois, comptes = part, bénéfice = Gains au centime, mêmes mois). Mutation (bénéfice
  deviné à 0, hauteur minimale, rail, comptes à l'échelle du meilleur) ⇒ 6 rouges. vrai-benefice V7 : 54,50 « au plus » 2/4, le
  mois sans prix d'achat connu ⇒ « — ». Captures : docs/design/avant-apres/argent-5dec/graphiques-*.
