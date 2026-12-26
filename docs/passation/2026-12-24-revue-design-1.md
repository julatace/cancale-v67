# Revue design 1 — Aujourd'hui, Annonces, Ventes (24 déc.)

Demande de Julien (24 déc.) : « regarde toute l'application, les défauts de cohérence, les bugs visuels… plus simple et
plus minimaliste… c'est une application que les gens payeront ». Périmètre de cette revue : Aujourd'hui, Annonces, Ventes,
leurs feuilles et leurs détails. Branche `claude/revue-design-1-24dec` (partie de `claude/train-app-7-23dec`).

## Ce qui s'est passé

La machine partagée était saturée (19 `vite build` et 67 Chromium en même temps, OOM du groupe de mémoire : chaque page
Chromium tuée avant son premier rendu, `npm run build` tué trois fois). L'orchestrateur a arrêté builds et Chromium.
**Aucune capture neuve n'a pu être prise** : les corrections livrées ici sont seulement celles qui se prouvent sans capture,
et les propositions s'appuient sur la lecture du code et sur les captures déjà versionnées
(`docs/web-store/images/capture-{1-journee,2-ventes,4-annonces}.png`, données inventées).

Le banc de captures est prêt : `scripts/bancs/revue-design-1.cjs` (rapporte, ne juge pas).

```bash
npm run build
SHOTS=/tmp/revue1 FICHE=1 node scripts/bancs/revue-design-1.cjs           # 3 écrans × 4 états × 2 largeurs × 2 thèmes
SHOTS=/tmp/revue1 ECRANS=ventes ETATS=plein LARGEURS=390 THEMES=sombre node scripts/bancs/revue-design-1.cjs
```

## Corrigé (sans capture, prouvé par les audits node)

- **Pluriels faux à 1** : « 1 comptes sur 3 lus » (porte-monnaie d'Aujourd'hui, `pm.comptes`), « 1 prêts sur 4 » (anneau
  du jeu, `jeu.anneauPrets`, aussi en espagnol et italien), « 1 comptes pas à jour depuis le… » (alerte de Ventes,
  `vn.perime.n`, dans les cinq langues). Chaque clé devient `{ one, other }` dans les cinq langues (D3 d'`audit-traduction`
  exige la même forme partout). Trouvé par un relevé : chaque `tr(clé, { n })` des écrans du périmètre dont le texte
  français met un nom au pluriel après `{n}`.
- **Anneau de focus invisible dans le tableau d'Annonces** (ordinateur, clavier) : la rangée (`.n-eg-tr`) et la cellule
  modifiable (`.n-eg-cellule`) ne montraient qu'un voile de 8 % (`outline: none` sur `:focus-visible`), le champ de saisie
  (`.n-eg-entree`) aucun. Anneau de l'app (2 px, `--n-accent`) posé dans `src/natif/ecrans/annonces.css`, champ par
  `.n-eg-champ:focus-within`.

## À regarder dès que les captures tournent (relevés sur les captures versionnées, à confirmer)

- Ventes, 1512 : l'anneau du délai d'une date estimée écrit « ≈7j » serré dans 36 px, le « ≈ » touche le cercle
  (`capture-2-ventes.png`, rangée Nike Cortez).
- Ventes, 1512 : en-têtes « Prix » et « Transporteur » collés, et un « — » de transporteur collé au prix.
- Ventes et Annonces, 1512 : « À l'instant » flotte seul au milieu de la barre d'outils, loin du bouton ⟳ qu'il qualifie.
- Aujourd'hui, 1512 : « Aucun bordereau à imprimer » est un grand bouton gris éteint, donc un bouton d'état (§7 : aucun
  bouton d'état) ; Ventes, elle, ne pose aucun bouton quand rien n'est à imprimer (banc `ventes-vide-email` V2). Les deux
  écrans devraient dire la même chose de la même façon (proposition : une ligne grise « Rien à imprimer », sans bouton).
- Coque, 1512 : la pastille « ○ 0 » à côté du logo ne dit pas ce qu'elle compte.
- Annonces, 1512 : la ligne de groupe « 8 sur 9 annonces · • Lecture seule » répète la règle sur chaque compte ;
  « Lecture seule » serait une seule phrase dans l'en-tête du tableau (§7 : une même phrase sur chaque ligne est UNE phrase).

## Propositions (refontes plus grandes)

- Ventes : fusionner les deux rangées de filtres (sites + états) en un seul segment « En cours · Terminées · Toutes » et un
  menu « Tous les sites ▾ », comme le choix du compte : aujourd'hui deux rangées de capsules avant la liste.
- Annonces : la carte « En attente de publication » en tête de liste devient une ligne de l'unique « À faire › » (AJOUT 3,
  point 5 : une seule ligne d'alertes).
- Les trois écrans : un état vide illustré commun (une silhouette d'article au trait, une phrase ≤ 8 mots, un geste) au
  lieu de trois vides différents — à vérifier sur les captures `*-vide-*`.
- Les trois écrans : un squelette de chargement qui a la forme finale (les rangées de 56 px, la vignette de 48) — à vérifier
  sur `*-chargement-*` (« ça bouge quand ça charge »).
- Aujourd'hui : la rangée « Créer une annonce » sous le geste du jour double le disque « + » de la coque (un geste global
  vit dans le disque, §7).
