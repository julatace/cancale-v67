# 14 déc. — Automatismes de l'extension : ce qui reste coincé après une coupure

Constats confirmés de l'audit des automatismes (lot « coupure »), corrigés sur `claude/ext-fix-coupure-14dec`.
La version de l'extension n'est PAS montée ici (une intégration le fera une fois). Le constat « baisse de prix prise
puis coupée » est corrigé par un autre lot.

## 1. « Publier aussi sur… » : tâche coupée pendant le dépôt, « en cours » à vie (haute)

- **Avant** : la ligne `vrm_aussi_file` passait « en cours » avant le dépôt ; seule la même exécution du worker écrivait
  l'issue. Worker tué, Chrome fermé ⇒ « en cours » pour toujours : l'app le disait, `faDemande` refusait toute nouvelle
  demande pour ce site et ce N°. `aussiInterrompus` ne réparait que le stockage local, et seulement s'il restait une
  autre tâche en attente (appelé après `return { rien: true }`).
- **Après** : `aussiInterrompus` tourne avant ce test, puis `faClorePerdues` (background.js) donne son issue à chaque
  tâche « en cours » qu'aucun dépôt de ce worker ne mène : l'issue du dépôt local de CETTE tâche (`file`, pris après sa
  mise en cours : « arrêtée avant Publier » ou « pas su » si la publication était notée), l'issue de SA fiche pour un lot
  Vinted (`aussi`, `faDepotIssue`), sinon, après `FA_PERDUE_MS` (12 pages × 4 min + 10 min, plus long qu'un dépôt entier,
  pour ne pas couper un autre Chrome), « pas su ». Écriture conditionnelle (toujours « en cours », même `maj`), une
  lecture ratée n'écrit rien, aucun clic rejoué. Le volet `depotTick` proposé n'est pas nécessaire : le balayage lit le
  lot fini.
- **Preuve** : `scripts/audit-aussi-file-coupee.cjs` (vrai background.js) — 12 verts ; sur origin/main 5 rouges
  (`--src`) ; `--prouve` : 4 mutations, 4 rouges.

## 2. Mode ordinateur allumé : le 3ᵉ échec de lecture rechargeait l'onglet où VRM travaillait (moyenne)

- **Avant** : `serveurTick`, au 3ᵉ échec de lecture de la boîte, faisait `chrome.tabs.reload(etat.onglet)` sans regarder
  le travail en cours (seul le sas des favoris était gardé). L'onglet de travail est épinglé et souvent adopté : souvent le
  même. L'étape du formulaire cassait (« à vérifier »).
- **Après** : `serveurTravailIci(onglet)` dit si une action de la file tourne (`_fileCourante`, entrée « cours »), si
  l'écran d'action est vivant (`actionVivante`), si un dépôt ou une republication est « cours », si l'onglet de travail est
  occupé sur CET onglet ; une lecture ratée = « pas su » = pas de rechargement. Tant que c'est occupé, `echecs` reste à 3
  et rien n'est rechargé ; libre ⇒ rechargé comme avant. `serveurOnglet` ne prend l'onglet de travail que s'il n'y a pas
  d'autre onglet épinglé.
- **Preuve** : `scripts/audit-veille-recharge-travail.cjs` — 8 verts ; sur origin/main 7 rouges (`AUDIT_BG`) ;
  `--prouve` : 4 mutations, 4 rouges.

## 3. Files `cmd_prix` et `cmd_dist` lues sur les 30 premières lignes seulement (moyenne)

- **Avant** : `prixAttenteTickUn` et `distanceTickUn` lisaient `order=id.asc&limit=30` : 30 commandes plus anciennes qui
  attendaient un autre compte ou un site fermé cachaient une commande jouable ici jusqu'à leur expiration (24 h) ; la
  règle de baisse sautait l'annonce (une baisse « attente » existait) et elle pouvait finir « expirée » sans avoir été lue.
- **Après** : les deux lectures passent par `sbGetTout` (pages `Range`, ordre `id.asc` gardé) : toute la file « attente »
  est triée. Le rythme ne change pas (une commande au plus par passage, espacée). `PRIX_ATT_LOT` et `DIST_LOT` retirés.
  Une commande est une petite ligne (aucun PDF) ; la variante « projection légère puis `data` » n'a pas été nécessaire.
- **Preuve** : un cas P dans `scripts/audit-prix-attente.cjs` (80 contrôles) et dans `scripts/audit-a-distance.cjs`
  (74) : 35 commandes plus anciennes pour un autre compte, la 36ᵉ jouable part. Rouge sur origin/main (`--src`), vert
  après ; mutation « 30 premières seulement » (retour à `limit=30`) rouge dans les deux. Le faux PostgREST d'audit-a-distance
  applique désormais `limit` comme le vrai (avant, il l'ignorait : la mutation n'aurait rien vu). Les mutations
  « introuvables » de ces deux audits (2 et 4) le sont déjà sur origin/main, inchangées.
