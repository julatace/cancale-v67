# 2 déc. 2026 · Chasse aux bugs n°2 — l'extension pagine dans un ordre stable (5.487.0)

**ÉTAT À LA REPRISE** : correctif prêt sur `claude/bug2-sbgettout`, PR ouverte, **pas fusionnée** (consigne de Julien :
attendre que « l'autre session ait fini »). Plusieurs PR d'extension ouvertes réservent 5.481 à 5.486 : au moment de
fusionner, si l'une d'elles passe avant, refaire un vrai `git merge origin/main`, garder 5.487.0 (au-dessus de toutes),
régénérer les paquets (`node scripts/zip-extension.cjs`). Geste de Julien après fusion : installer 5.487.0.

## Le défaut (mesuré le 2 déc., lecture seule)
`sbGetTout` (vinted-sync-extension/background.js), la lecture paginée de l'extension (42 appels), n'avait **ni ordre
stable ni fin « pile »**, deux règles que l'app (`lireTout`) et le serveur (`api/_lib/ordre-stable.js`,
`audit-pagination-ordre.cjs`) tiennent depuis le 7 et le 11 nov. — l'audit ne regardait que `api/` et l'app :
1. **sans `order=`** Postgres rend les lignes dans l'ordre qui l'arrange ; d'une page `Range` à l'autre une ligne peut
   sauter ou revenir (une capture qui met à jour une ligne la déplace pendant la lecture). Chez Julien,
   `harvest_*_txn_*` = **1 454 lignes** et `harvest_*_conv_*` = 1 384 : deux pages. Une transaction sautée dans
   `lireVentesProuvees` = une vente pas « prouvée » (masquer ailleurs, retirer partout, double vente) ; dans la table
   des N° par transaction, un colis sans son N° ;
2. une liste qui tombe **pile** sur 1 000, 2 000 lignes : la base répond 416 à la page suivante (`Content-Range: */2000`)
   ⇒ l'extension rendait `null` (« pas su ») pour toujours tant que le compte restait pile.

## Le correctif
Tri total `order=owner.asc,id.asc` ajouté quand la requête n'a pas le sien (une requête qui l'a le garde) ; 416 dont le
total = ce qui a été lu ⇒ la liste entière (session toujours la même) ; un autre 416 ⇒ `null`. Version 5.487.0
(CODE_VERSION, manifeste, `lbc-inject`/`lbc-relay`, `EXT_ATTENDUE`, `extension-version.json`, paquets refaits). Aucune
capacité nouvelle (rien à promettre de plus dans l'app).

## Preuves
- `scripts/audit-pagination-ext-ordre.cjs` (nouveau) EXÉCUTE le vrai `sbGetTout` (`_fond-vm.cjs`) contre un faux
  PostgREST qui mélange les lignes sans `order=` : **code d'avant** (git archive origin/main) ⇒ 3 rouges (2 500 lignes :
  719 sautées, 637 en double ; 2 000 pile ⇒ null) ; après ⇒ 6/6 verts ; `--prouve` 4/4 mutations attrapées.
- Verts : audit-extension-zip, audit-coherence, audit-pagination-ext, audit-lectures, audit-pagination-ordre,
  audit-version-donnees, audit-quoi-de-neuf, audit-extension-navigateurs.
