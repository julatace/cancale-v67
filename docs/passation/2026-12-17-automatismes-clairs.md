# 17 déc. 2026 — Automatismes clairs et accompagnés (`claude/automatismes-clairs-17dec`)

Julien : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées, parce que là honnêtement on
ne comprend pas forcément. » Puis : « de beaux interrupteurs, un bel accompagnement, de bonnes explications, pas trop de texte,
pouvoir tout contrôler soi-même, intuitif et clair, inspire-toi d'Apple et de l'app actuelle. »

## 1. Ce qui était confus (écran du 12 déc.)

- Quatre lignes « Allumé / Éteint / — » par groupe, aucun interrupteur : on ne savait ni CE QUE faisait un automatisme, ni ce
  qu'il ferait sur SES annonces, ni comment l'allumer (un bouton « Régler dans l'extension », c'est tout).
- Rien ne disait les gardes (plancher, plafonds, délais) ; rien ne disait ce qui avait été fait.

## 2. Ce qui est livré

`?tab=automatisations` (`src/automatisations/EcranAutomatismes.jsx`, chargé à la demande) :

- **Listes groupées comme Réglages d'iOS** : les quatre groupes du panneau de l'extension, mêmes noms, même ordre
  (`auto.g.*` ; `data-auto-type` = leur état, la règle `groupesAutomatismes`), plus « Vendu ailleurs ».
- **Une rangée par automatisme** (`src/automatisations/regle.js`, `AUTOMATISMES`) : son nom, son effet en UN chiffre (articles
  avec prix mini, avec plancher, comptes allumés…), **son interrupteur** (`Rangee interrupteur` : le composant partagé ; une
  fois `claude/finitions-interrupteurs-17dec` fusionné, l'interrupteur iOS 51×31 y apparaît sans rien changer ici).
  - offres auto Vinted, refus sous le seuil (suit l'interrupteur des offres : le moteur n'a pas de réglage à lui),
    négociation par paliers, relance des offres, baisse par règle, pause Leboncoin (retirée partout, allumée par défaut depuis
    le 9 déc.), alerte Vestiaire, offre groupée aux favoris, bordereau seul, message après la vente, demande d'évaluation,
    évaluation de l'acheteur ;
  - **masquer sur Vinted** : fixe (aucun interrupteur — décision du 19 nov., pas de réglage dans le moteur) ;
  - **automatismes eBay** : une rangée qui ouvre leur écran (`vrm:ebay-automatismes`) ;
  - **messages auto aux favoris** : l'état lu dans la file du serveur, compte par compte ; l'éteindre ici = `auto_stop` (le
    geste de « Tout arrêter ») ; l'allumer demande SON message ⇒ le bouton de l'extension (pas d'écriture inventée).
- **Éteindre** : tout de suite, sans question. **Allumer** : la feuille guidée (`FeuilleGuide.jsx`) — ce qu'il fait (une
  phrase), « Si tu l'allumes maintenant » (calculé sur ses données, avec la règle du moteur), ses gardes (2 ou 3 lignes),
  ses réglages (comptes ; −5/−10/−15 % et 7/14/30 j pour la baisse), « Allumer » (le seul bouton plein, le `confirme` que la
  règle exige). Le reste sous « Pourquoi ? ».
- **Aperçu de la baisse** (repris de #2067, sa boucle `baissesPrevues`, SANS toucher l'extension) : le dressing lu par
  l'extension (`fetchVintedListings`, moisson seule), annonce par annonce, `baisseDue` + `plancherBaisse` (la règle recopiée
  dans `background.js`) ⇒ « N baisses dans les J jours · M tout de suite », un exemple réel, **« 0 sous le plancher »**.
- **« Ce qu'ils ont fait »** : le journal du robot de chaque navigateur (`presence_*`, `robot:data->robot`, src/robotJournal.js),
  l'heure, l'automatisme, l'article ; aucun journal publié ⇒ « pas encore lu » (jamais « rien »).
- Toute écriture passe par `ecrireBascule` → `reglageAutoNormalise` (mêmes bornes ; allumer exige `confirme` ; une demande
  refusée n'écrit rien) → `save` → `vrm_reglages_auto` (la ligne que l'extension lit). **Aucun moteur, aucun défaut, aucune
  garde n'a changé.** L'extension n'est pas touchée (pas de nouvelle version).

## 3. #2067 « aperçu des automatismes » (13 déc., ext. 5.645, 17 conflits)

Repris : `baissesPrevues` (l'aperçu ligne par ligne), l'idée « ce qu'il ferait maintenant ». Pas repris : l'aperçu eBay
(demande une lecture serveur `autolire`), le bouton « Annuler » du journal (`annuler.js`) et les changements d'extension —
trop liés à une base vieille de 4 jours ; à refaire sur main si Julien le demande. #2067 est fermée en faveur de celle-ci.

## 4. Preuves

- `node scripts/audit-automatismes-clairs.cjs --mutation` — exécute le VRAI `background.js` : l'aperçu = la décision du moteur
  sur 3 000+ annonces inventées ; aucune baisse prévue sous le plancher, ni sans plancher, ni au-dessus du prix ; allumer sans
  confirmation n'écrit rien ; défauts éteints ; mots dans les 5 langues ; chargé à la demande ; aucun `role="switch"` écrit
  à la main. 9 mutations, chacune rouge. Rouge sur origin/main (le module n'existe pas).
- `scripts/bancs/automatismes-clairs.cjs` (390 tactile, 1512, clair et sombre) et `une-verite.cjs` (SEULS=automatismes).
