# 19 déc. 2026 — Orion : les ventes et achats finis se lisent une fois (ext. 5.719.0, `lecturenouveau`)

Branche `claude/orion-lecture-nouveau-19dec`, posée sur `claude/annonces-toutes-19dec` (#2276, 5.710 : le dressing lu
d'abord et jusqu'au bout). Versions 5.709 à 5.718 réservées par d'autres branches.

Julien (Orion, voix) : « le robot relit absolument toutes mes ventes à chaque fois… les ventes finalisées ça ne bouge pas…
les annonces bougent, les ventes en cours aussi, il faut les lire à chaque fois. Mais les achats finalisés et les ventes
finalisées peuvent être lus une seule fois. Et j'ai l'impression que les annonces ne sont pas captées non plus. »

## Mesuré (lecture seule, scalaires et agrégats, comptes anonymes)

- Son grand compte (celui de l'iPhone, Orion 5.703.0) : `orders_sold` **2 065** ventes rangées (2 025 finies : 1 820
  `completed`, 205 `failed`), les **40 en cours** toutes dans les **45 premières** (3 pages de 20) ; `orders_purchased`
  **2 083** achats (2 025 finis), les **58 en cours** dans les **135 premiers** (7 pages). Les deux lignes réécrites le
  19 déc. à 18:16 et 18:18 (`rev` 61 et 28), alors que `listings` date du **17 déc. 12:27** (129 articles).
- Le diagnostic de l'appareil Orion le 19 déc. : `lecture_relais_pret` ×5, `lecture_commandes_forme_vue` ×5, aucun
  `lecture_dressing_*` ni `lecture_commandes_essai_*` — la série de la visite ne finissait pas ; 5 écritures
  `harvest_orders_purchased` refusées 409 en 0,3 s (pages vues en passant pendant la série).
- La liste lue sur Orion est celle de « Mes commandes » (`escrow-orders`, 20 par page, `total_pages`/`total_entries`
  présents) : `my_orders` répond 404 depuis le 23 nov.

## Cause

La règle « seulement le nouveau » (5.370, `assezLuCommandes`) ne s'applique qu'à un type **complet** (lu une fois jusqu'à
la dernière page, ou import fini). La liste de « Mes commandes » ne posait jamais la fin (`fin[type]` restait
`absente`), et plafonnait à 25 pages : 2 065 ventes = 104 pages, jamais atteintes. Chaque visite relisait donc 25 pages de
ventes + 25 d'achats (`NOUV_MAX_REQ` = 50 requêtes), 1 000 transactions dont 98 % finies. Sur Orion cette longue série
était aussi ce qui retenait le dressing (rangé à la fin) : réglé côté dressing par la 5.710 (#2276, lu d'abord), et la
série est désormais courte.

## Fait (`<lecture-nouveau-regle>`, background.js)

1. **La tête** : page 1, 2… jusqu'à une page qui porte une transaction connue dans le même état, une fois revue chaque
   vente EN COURS connue — ou la dernière page.
2. **Le rattrapage**, seulement s'il est dû : depuis la page de reprise, 10 pages au plus par visite
   (`NOUV_RATTRAPAGE`). Dû = pas complet ET la base a moins que `total_entries` (lu en scalaire `data->>nItems`), ou
   dernier tour complet de plus de 30 jours (`CMD_TOUR_MS`, la relecture rare de sûreté). Seulement pour une adresse
   sans filtre de statut.
3. **Rien ne s'efface** : la lecture se fusionne par n° (vrm.center, 5.326) ; une lecture ratée n'apprend rien (mémoire
   `vrmCmdConnus` changée seulement sur un rangement réussi). Mémoire portée à 3 000 (une vente en cours n'en sort
   jamais ; les finies les plus anciennes d'abord ; la tête rangée en dernier).
4. **Le drapeau** pour les autres lecteurs (notifications, état du robot) : `chrome.storage.local.vrmLectureCommandes`
   = `{ v: 1, c: { "<uid>_orders_sold" | "<uid>_orders_purchased": { mode: 'rattrapage' | 'nouveau', at, pages } } }`,
   posé APRÈS la lecture et AVANT le rangement ; lu par `lectureCommandesDe(uid)` et rendu par
   `robotEtat(...).lectureCommandes` = `{ ventes: {mode, at, pages} | null, achats: … }`. `rattrapage` = 1re lecture ici
   ou pages anciennes relues ; `nouveau` = la tête seule. Diag : `lecture_commandes_rattrapage_sold` / `_nouveau_…`.
5. Inchangé : le dressing relu en entier à chaque visite, une requête à la fois, frein 403/429, compte de l'onglet,
   prudence, plafonds. Capacité `lecturenouveau` (5.719.0) dans `EXT_CAPACITES`.

Pour son iPhone : 1re visite en 5.719 = la tête (25 pages, dite « rattrapage ») ; dès la 2e, la base ayant déjà tout
(2 065 ≥ `total_entries`), environ 3 pages de ventes et 7 d'achats, plus aucun rattrapage avant 30 jours.

## Preuve

`node scripts/audit-lecture-incrementale.cjs` — le vrai `background.js`, paquet Orion, la vraie porte du relais
d'`inject.js`, 700 ventes / 100 achats inventés : 26 contrôles verts. Sur le code d'avant (`--src` de
`origin/claude/annonces-toutes-19dec`) : 15 rouges (25 pages relues à chaque visite, 503/703 rangées). `--prouve` :
9/9 mutations rouges. Verts aussi : `audit-commandes-adresse-connue`, `audit-commandes-nouvelle-liste`,
`audit-commandes-absentes`, `audit-commandes-boite`, `audit-dressing-jusqu-au-bout` (114), `audit-coherence`,
`audit-robot-tout`, `audit-orion-relais-moderation`, `audit-bilan-lecture`, `audit-config-distante`,
`audit-recettes-distance`, `audit-ventes-expediees`.

## Geste de Julien

Installer 5.719.0 sur Orion (`VRM-Orion-dossier.zip`), ouvrir vinted.fr : la 1re visite lit encore la tête, les
suivantes seulement le nouveau.
