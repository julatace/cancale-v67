# 4 déc. 2026 — Republier sur Leboncoin, supprimer sur Vestiaire (chantier F7, extension 5.525.0)

Branche `claude/repub-lbc-suppr-vc`. Capacités `lbcrepublier` et `vcsupprime` (5.525.0, `EXT_CAPACITES`).

## Republier sur Leboncoin (`lbcrepublier`)

Supprimer une annonce Leboncoin puis la remettre comme neuve, **sur son choix**, depuis le panneau de
l'extension ouvert sur leboncoin.fr (menu « Republier sur Leboncoin », 10 annonces au plus), ou depuis l'app
(Leboncoin → « Choisir les annonces… », fiche → Partout → Republier) qui ouvre ce panneau sur CES annonces.

Chemin (`background.js` : `republierLbcCarte` → `republierLbcLot` → `republierUneLbc` → `remettreRepubLbc`) :
1. **SA confirmation « sans retour »** d'abord (le fond la rend, le panneau l'affiche ; seul « Oui » renvoie `sansRetour`).
2. **La copie** (photos, texte, prix, N°, référence VRM, photos Leboncoin) est rangée dans `vrmLbcRepub` et
   **relue AVANT** la suppression ; une copie incomplète (sans photos, réf. qui ne porte pas le N°) ⇒ rien n'est supprimé.
3. Suppression par le chemin gardé de toujours (`supprimeLbcDepuisApp`, confirmée, marquée `repub`).
4. Remise par le dépôt de toujours (`publierDepuisApp`) **sans booster**, **même N° et même référence** ; une fiche
   qui a changé de N° entre-temps ⇒ rien n'est publié, l'annonce reste « à remettre » avec sa copie.
5. Une à la fois, un lot à la fois, jamais deux fois la même (30 j) ; suppression « pas sûr » ⇒ rien n'est remis
   (ce serait un doublon) ; un refus arrête le lot. « Remettre » (SON toucher) relance le dépôt, jamais une suppression.

Preuve : `node scripts/audit-lbc-republier.cjs` (26 verts, vrai background.js) et `--prouve` (7 mutations, toutes rouges) ;
rouge sur l'arbre de `main` (9 rouges).

## Supprimer une annonce Vestiaire (`vcsupprime`)

Aucune recette n'existait. Le geste **s'apprend de SA suppression à la main** (comme les offres Vestiaire) :
`vc-inject.js` voit la page recevoir de Vestiaire une réponse 2xx qui retire UN produit (`vcsupprimevu`) ;
`vc-suppr-ui.js` retient ses vrais clics des 20 s d'avant (le bouton, la confirmation si une fenêtre s'ouvre) et
l'adresse de la page, le produit remplacé par `{produit}`. Une adresse sans le produit n'apprend rien (dit).
En base : `vc_supprime_ui` = « appris » oui / non, jamais une signature ni une adresse.

Sur SON toucher seulement (panneau sur vestiairecollective.com, ou « À retirer ailleurs » → « Supprimer de
Vestiaire », qui ouvre le panneau sur CETTE annonce ; jamais dans « Tout retirer », jamais seul) :
pas appris ⇒ bouton éteint + le geste à faire ; SA confirmation « sans retour » ; une écriture Vestiaire à la fois ;
10/h + 50 actions/h du compte ; pause 429/403 ; annonce lue (`vc_listings`) et son compte ; onglet et page sur CE
compte ; une tentative par annonce, notée AVANT le clic ; « fait » seulement si la page a reçu la suppression de CE
produit après le clic, sinon « pas sûr » (jamais retouché) ; contrôle anti-robot ⇒ rien, pause posée.

Preuve : `node scripts/audit-vc-supprimer.cjs` (26 verts : vrai background.js ET vrai vc-suppr-ui.js sur une fausse
page) et `--prouve` (9 mutations, toutes rouges) ; rouge sur `main` (12 rouges). Banc `a-retirer-ailleurs`
scénarios `vc` / `vcappris` (T7 : éteint + geste dit ; appris ⇒ panneau `action=supprimer` sur CET identifiant,
aucune commande d'ici, « Tout retirer (2) » sans Vestiaire) — rouge sur le build de `main`.

## Ce qui reste / à savoir

- Julien doit installer la 5.525.0, puis **supprimer UNE annonce Vestiaire à la main** (depuis la page de
  l'annonce) pour que VRM apprenne le geste.
- Banc `a-retirer-ailleurs` : 8 rouges **déjà sur `main`** (contraste mesuré du lien « Ouvrir … ↗ » en sombre,
  commande Leboncoin du scénario `plein`) — hors de ce chantier, pas touchés.
- Republier sur Vestiaire : toujours aucun chemin (on ne l'invente pas).
