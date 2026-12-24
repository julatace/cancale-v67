# 23 déc. 2026 — Extension autonome : tout commander depuis le panneau, et « À distance » à 9,99 €

Julien (23 déc.) : « je veux une extension qui marche parfaitement, limite indépendamment de l'application… que depuis
l'extension on puisse tout commander ». Décision ensuite (grille de Julien, par le coordinateur) : **« À distance » est
inclus à 9,99 €, pas au Gratuit.**

## Branches

| branche | quoi | état |
|---|---|---|
| `claude/ext-autonome-23dec` | l'extension **5.792.0** (panneau, fond), migrations 073 et 074, audits, banc du panneau | poussée ; train ext 18 (zips refaits par qui l'assemble) ; `git merge origin/main` à refaire quand le train 17 (5.790) y est |
| `claude/a-distance-serveur-23dec` | « À distance » côté serveur et côté app (part de train-app-7, vrai merge) | poussée, dans la file du train app 7 |

## Ce qui est livré

### Le panneau de l'extension (sans ouvrir l'app)
- **Places des comptes Vinted** (feuille des offres) : la même règle que l'app (`src/abonnement/places.js`), chaque compte,
  sa place gelée ; « Libérer » demande SA confirmation en place, puis `POST /api/compte?mode=liberer-place` au nom de SA
  session, l'offre relue ; « pas su » ⇒ aucun bouton (`<places-panneau-regle>`, `libererPlaceExt`).
- **Prix mini des favoris** : « Fixer » ouvre la feuille « Prix mini » du panneau (plus aucun lien vers l'app) ;
  l'enregistrement passe par `prixMiniCarte` « poser », confirmé.
- **iPhone (Orion)** : « Envoyer depuis l'ordinateur » met les messages aux favoris en file (`favorisOrdiCarte`) : la
  commande `cmd_dist_*` de l'app (geste `favoris`, compte de l'onglet, empreinte de `<a-distance-regle>`), sans ouvrir
  l'app ; l'iPhone ne PREND jamais une série de favoris (`DIST_SERIES_ORDI`), elle attend l'ordinateur.
- Textes en 5 langues (`pl_*`, `mi_*`, `fo_*` dans `vrm-ui.js`), cibles 44 px. « Quoi de neuf » : `panneau-autonome`.

### « À distance » à 9,99 €, pas au Gratuit
- **Serveur** (`api/_lib/lignes-geste.js`) : famille `commande` (`^cmd_dist_[a-z0-9]{8,40}$`), ouverte à l'offre
  Extension seule (`FAMILLES_PLAN`, `api/_lib/gratuits-legers.js`). Chaque commande est revérifiée par la règle commune
  (`adistCommande`, importée de `src/aDistance.js`), au nom du vendeur de la session, neuve, sur un site de son offre, la
  place de son compte jugée ; écrite sans jamais écraser (`ignore-duplicates`). Gratuit : **403** `{ raison: 'offre', phrase }`.
- **Prise et issue** : `POST /api/compte?mode=commande-etat { id, de, data }` (aucune fonction ajoutée) —
  comparer-et-échanger (PATCH filtré sur `owner` ET `data->>etat=eq.{de}`), passages de la file seulement, champs déposés
  figés ; une ligne changée entre-temps ⇒ `ecrit: false`, rien d'écrasé.
- **App** : `deposerCommandeDistance` / `annulerCommandeDistance` se replient sur ces routes quand la base refuse (403) ;
  `src/abonnement/distanceOffre.js` lit la MÊME liste que le serveur ; au Gratuit, l'écran À distance montre la carte de
  l'offre (`ProposerOffre raison="distance"`, cible 9,99 €) et aucun geste ne part ; depuis les autres écrans, la porte
  (`src/agir/porte.js` `refusOffre`) rend le verdict `agir.raison.offre` : la phrase de l'offre, jamais « la base ».
- **Extension** : un 403 de la base sur `cmd_dist_*` ⇒ `commandeEtatParServeur` (prise et issue) ; le dépôt passe par
  les lignes de geste ; au Gratuit le panneau dit l'offre.
- ⚠️ Depuis la 068, l'offre à 9,99 € écrit elle-même en base : le repli serveur ne joue que si la base refuse. Le vrai
  verrou est le Gratuit (refusé par la base, puis par le serveur, dit).

### Migrations (écrites, PAS appliquées)
- **073** `073-tiers-comptes-relies.sql` : les lignes Kops/V-Tools (`harvest_%_tiers_%`) écrites par le navigateur ne
  gardent que les comptes Vinted reliés à CE compte VRM (`vinted_accounts`). Audit `audit-073-tiers-comptes.cjs`.
- **074** `074-plafonds-role-appelant.sql` : en attente de **Julien**. Audit `audit-074-plafonds-role.cjs`.

## Capacités (`EXT_CAPACITES`, 5.792.0)
`placespanneau` → `libererPlaceExt` · `prixminipanneau` → `prixMiniCarte` · `favorisordi` → `favorisOrdiCarte` ·
`distanceserveur` → `commandeEtatParServeur` (FONCTIONS d'`audit-coherence`).

## Preuves
- `scripts/audit-ext-autonome.cjs` (vrai `background.js`) : 34/34, `--prouve` 20/20 mutations rouges, rouge sur train-ext-17.
- `scripts/audit-commande-distance.cjs` (routes EXÉCUTÉES, app, porte) : 37/37, `--prouve` 22/22, rouge sur train-app-7.
- `audit-lignes-geste`, `audit-acces-payeur`, `audit-a-distance` (74/74), `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-actions-app`, `audit-agir-si-connecte` : verts.
- Bancs : `scripts/bancs/panneau-autonome.cjs` (places 1512/390 clair/sombre ; favoris iPhone) et le parcours Gratuit de
  `scripts/bancs/a-distance.cjs` (`UN=gratuit`).

## Pas fait exprès (en attente de Julien)
- Les drapeaux sous 19,99 € (ce que l'extension envoie à VRM à Gratuit / 9,99 €) : non modifiés.
- Le stockage local de l'extension, `captationComplete` et l'écran de rattrapage à 19,99 € : dépendent de ces drapeaux.
- La page Notifications reste dans l'app (notifications du navigateur de l'app).

## Gestes de Julien
- Trancher les drapeaux sous 19,99 € et l'application de la 074 ; appliquer la 073 s'il l'accepte.
- Après le train 18 : installer l'extension 5.792.0.
