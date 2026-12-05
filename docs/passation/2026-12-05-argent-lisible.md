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
