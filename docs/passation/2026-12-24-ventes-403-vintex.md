# 24 déc. — « Vinted freine VRM » : le 403 venait de la liste des commandes, que Vintex ne demande jamais (ext. 5.803.0)

Branche `claude/ventes-403-24dec`, refaite sur `claude/train-ext-19-24dec` (5.802.0, b663b1691b ; il contient le train
ext 18). Elle prend **5.803.0**. La lecture « comme Vintex » s'appuie sur les mécanismes du train 19 : la boîte par curseur,
lue par `lireNotion('boite')`, avec l'auto-réparation `reapprendre` et la table de routes signée. Elle n'en crée aucun second.

## Ce que Julien a vu
« Vinted freine VRM — shop_cancale : rien ne part jusqu'à 20:23 » ; « ça me paraît bizarre, on n'a rien fait » ;
puis « tu as pas ce que Vintex fait ».

## Mesuré (base de production, lecture seule, faits transmis)
- Pause `{ d: 18:23, h: 20:23, n: 4 }` : 4e palier (120 min).
- Diag du navigateur (5.790) : `lecture_commandes_essai_sold_403:3`, `lecture_commandes_hote_api:3`,
  `lecture_orders_sold_404:1`, `import_refus_prudence:3`. Le même compte a rangé ses détails de transactions et son
  profil vers 16:19, ses annonces à 17:19 : les lectures sur `www.vinted.fr` passaient.
- Autre compte, autre navigateur : la même liste `401 ×17`, `200 ×4`.

## Les causes, prouvées dans le code
1. **La seule requête refusée est la liste de « Mes commandes » sur `api.vinted.fr`**
   (`GET /escrow-orders/api/v2/current-user/escrow-orders?page=1&per_page=20&type=sold`). Elle part bien de l'onglet
   (série `moisson-de-visite`, `executerMain`, monde MAIN), avec `accept: application/json` et le jeton CSRF ; sans
   `x-anon-id`.
2. **Vintex ne demande jamais cette liste** (Observateur, `2026-12-07-ventes-achats-vintex.md`,
   `2026-12-08-requetes-vintex.md`). Depuis l'onglet, il lit `users/current`, le dressing, la boîte, le porte-monnaie,
   puis le détail de chaque commande (`www.vinted.fr/api/v2/transactions/{n°}`). VRM fait la même chose depuis la 5.570
   (`commandesBoiteTick`). Mais la moisson demandait EN PLUS cette liste (5.583 puis 5.684, « adresse connue d'avance »).
3. **Chaque visite après la fin de la pause renvoyait la même lecture refusée.** Elle se faisait de nouveau refuser et
   montait d'un palier : 15, 30, 60 puis 120 min. Ce n'est pas le nombre d'essais dans une minute : la série s'arrête au
   1er 403 et `poserPauseVinted` ne monte jamais pendant une pause. Ce sont des visites successives, chacune dans les 6 h
   qui suivent la fin de la pause d'avant. Les achats (même adresse) n'étaient pas mis de côté avec les ventes.
4. **La pause et le refus noté disaient « GET www moisson-de-visite »**, sans le corps de la réponse. La cause ne se lisait
   nulle part.

Ce n'est pas une sanction propre au compte : les lectures `www` du même compte passaient le même jour. Le 403 visait
UNE requête que VRM ajoutait et que Vintex ne fait pas. Le code ACCESS_DENIED n'a pas été vu chez lui, car le corps
n'était pas gardé. Il le sera désormais.

## La correction (5.803.0)
- **Comme Vintex** : par défaut (`vrmCmdChemin` absent = `vintex`), la moisson ne demande plus la liste. Les ventes et
  les achats viennent de la boîte, puis du détail (`commandesBoiteTick`, inchangé). La liste que SA page charge quand il
  ouvre « Mes commandes » reste captée en passant, sans aucune requête. L'ancien chemin reste en réserve
  (`vrmCmdChemin = 'liste'`, comme `vrmRepubChemin`). Diag : `lecture_commandes_boite_detail_{sold|purchased}`.
- **En-têtes des lectures de la série** = ceux des lectures « de la page » de VRM (`vintedPage`) :
  `accept: application/json, text/plain, */*`, jeton de la page, `x-anon-id` lu dans SON cookie (Chrome ; par le relais
  d'Orion, la page pose les siens). Aucun `Authorization`.
- **`<frein-de-regle>`** : la série dans la page rend LA requête refusée (hôte court, chemin sans identifiant) et la forme
  de la réponse (en-têtes anti-robot, JSON, début du texte). La pause (`req`) et `refus_vinted_*` les disent, avec
  l'origine `page` et le `Retry-After` s'il y en a un.
- **`<liste-cmd-refusee-regle>`** (réserve « liste ») : la liste refusée 403 n'est plus redemandée pendant 24 h, ni pour
  les ventes ni pour les achats, à aucune de ses adresses. La pause de ce 403 reste entière (§3 « 403 de Vinted »). Une
  liste lue fait tomber la mise de côté.

## Preuves
`scripts/audit-ventes-comme-vintex.cjs` (vrai `background.js`, `_fond-vm.cjs`, valeurs factices) : 17 verts.
- Sur le train 18 (`487d113fe7`) : 8 rouges, dont la reproduction exacte de l'incident : visite suivante ⇒ palier 2 sur
  « www moisson-de-visite ».
- Mutations 5/5 rouges : vintex, refusee, req, pose, accept.
- V5 : un vrai 403 répété dans le temps, sur une autre lecture (le dressing), monte toujours d'un palier.

Audits verts : commandes-nouvelle-liste, commandes-adresse-connue, commandes-absentes, commandes-boite, lecture-incrementale,
lecture-evenement, bilan-lecture, robot-tout, recettes-distance, orion-relais-moderation, frein-vinted, frein-relais-vinted,
extension-zip, coherence, extension-navigateurs. Ces audits jugent la réserve « liste » : `_fond-vm.cjs` la pose sauf
`__cmdVintex`.

## Reste
- Le code exact du 403 chez lui reste inconnu (corps non gardé avant la 5.803). Lire `refus_vinted_*` après l'installation.
- Les ventes passent désormais par la boîte, qui recule de 45 jours au plus, puis seulement les nouvelles conversations.
  L'historique complet d'avant n'est plus relu par la liste : ce qui est déjà rangé reste.

## Geste de Julien
Installer l'extension 5.803.0 quand elle sera servie (remplacer le dossier, ⟳ dans CHAQUE Chrome).
