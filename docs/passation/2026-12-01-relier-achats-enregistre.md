# 1er déc. 2026 — Relier un achat : le lien est enregistré pour de bon

Julien : « je veux que quand on relie les achats ça soit bien enregistré ». Branche
`claude/relier-achats-enregistre`.

## Où vit un lien (les chemins de « relier »)

| geste | écran | écriture | comment |
|---|---|---|---|
| « Lier à un achat » (feuille, `LierAchatGrille`), Ventes ⋯ ▸ « Relier en série », Annonces « Sans achat relié » | Ventes, Annonces | `relierAchat` → `confirmerLiaison` → `gesteVrm` (`opsRelierGlisse`) | geste annulable, écrit par `_ecrivainVrm` → `save` |
| « Relier à une vente / annonce » (`LierArticleGrille`), Achats ▸ « N achats arrivés sans vente · Les relier en série » | Achats | `relierDepuisArticle` → `relierAchatVente` / `relierAchatAnnonce` → `confirmerLiaison` | idem |
| « Relier achats et ventes » (glisser) | Achats | `relierGlisse` → `confirmerLiaison` | idem |
| « Valider les N très probables », repli quand le geste n'a rien à écrire | Annonces | `relierAchatAnnonceSerie` / `updatePair`, `setSaleOverride` | sauvegarde ORDINAIRE (carte de l'écran) |
| Proposition « Utiliser », relier une clé, répartition d'un lot, collage | Ventes, Annonces, Achats | `appliquerProposition`, `relierAchatCle`, `poserPatchAchat`, `enregistrerCollage` | sauvegarde ordinaire |
| « Délier », « Changer l'achat », prix tapé à la place | partout | `delierAchatPicker` (`patchDelier`), `ecrirePrixTape`, fiche « Tout sur le N° » (geste) | ordinaire ou geste |

Le lien : `buyFromId` = le n° de transaction de l'ACHAT (identité, §5), avec `buyFrom` (instantané) et
`buyPrice`, sur la fiche de l'annonce (`vinted_annonce_numeros[id]`, par l'identifiant d'annonce) ou sur la
ligne de la vente (`vinted_sale_overrides[tx]`, par le n° de transaction). Les deux clés vivent dans la ligne
`main` (`SYNC_KEYS`), poussée par `cloudPush` (fusion à trois voies, PATCH conditionnel sur `data->>rev`). Lus
par `liensParAchat`, `linkedBuyIds`, `achatDisponible`, `effEntry`. Aucun lien n'est posé par titre ni par
position.

## Mesuré dans la vraie base (lecture seule, scalaires et comptes)

- Ligne `main` de Julien : rev 5082 ; 639 fiches dont **37 portent un achat relié** (1 sans N°, 0 sans prix) ;
  620 lignes de ventes dont **2 portent un achat relié** ; 39 liens en tout, 39 n° d'achat distincts, **39/39
  retrouvés** parmi les 2 691 achats captés (aucun lien vers un achat inconnu).
- Les 23 instantanés quotidiens (`restore_0…22`, 11 → 30 nov.) : 10 → 35 liens, **0 lien perdu et 0 lien changé**
  d'un jour au suivant ; la ligne `main` d'aujourd'hui garde les 35 + 4 posés le 1er déc. Les fiches montent
  564 → 639 sans jamais redescendre : **aucune écriture vide** n'a remplacé une carte.
- Journaux (24 h) : 192 PATCH de `main` par lui, tous 200 ; aucun refus Postgres (`vrm_fiche_perdue`…).

Donc : un lien qui ARRIVE au nuage y reste. Ce qui se perd se perd AVANT : sur l'appareil, entre le geste et
l'envoi. Seuls 2 liens vivent sur des lignes de vente (contre 37 sur des fiches) — c'est la clé qu'aucun autre
écran ne relisait (cause 1).

## Les causes trouvées (et corrigées)

1. **Une carte d'écran périmée réécrite en entier** (`save('vinted_sale_overrides', ovNext)`,
   `setSaleOv(prev => …)`). Plusieurs `Comptabilite` sont montés ensemble (Ventes + sa section « À envoyer »,
   Achats + ses colis + « À retirer », les écrans gardés). Un lien posé dans l'un n'était pas annoncé aux autres
   pour les ventes (`_clesRelues` ne réveillait que les fiches et le pool) ; le prochain geste ordinaire de
   l'autre écran (un prix tapé, la numérotation d'une vente à expédier) écrivait SA carte sans le lien, et la
   fusion de `save` (base = le navigateur au moment de l'appel) la prenait telle quelle. Correction : la garde
   des liens (`src/gardeLiens.js`) — une sauvegarde ordinaire ne retire ni ne change un lien présent dans la
   valeur courante (navigateur, ou sauvegarde en attente qu'elle remplace), sauf sur la ligne qu'elle déclare
   (`lienVoulu`) ; et les ventes / le prix par N° réveillent les autres écrans.
2. **Un geste qui remplace une sauvegarde en attente** : le geste annulable relisait le navigateur, pas la
   valeur en attente (500 ms) de sa clé, et la remplaçait — le geste d'avant (un lien posé par une sauvegarde
   ordinaire) partait. Correction : `_ecrivainVrm.lire` part de la valeur en attente ; le geste écrit `frais`.
3. **`updatePair` effaçait une fiche reliée sans N° ni prix** (un lot relié « prix à saisir », un achat au prix
   illisible, sur une annonce sans N°) : le lien ne comptait pas comme une valeur. Correction : `emptyLien`.

Vérifié et écarté : un lien rangé par titre ou par position (non : n° de transaction / identifiant
d'annonce) ; la capture de l'extension qui réécrirait la ligne d'achat (non : elle n'écrit jamais `main`, le
lien n'est pas sur la ligne `harvest_*`) ; `onCloudReady` qui remplacerait une valeur locale non vide (non :
file d'envoi + fusion au chargement) ; la série qui n'enregistrerait que le premier (non : chaque « Oui » est un
geste, file par clé — le banc en pose 10) ; une lecture ratée qui écrirait du vide (non, mesuré).

## Reçus et « liens sans n° de transaction » (question de la coordination, mesurée)

- Les **9 « liens » dont la valeur n'est pas un n° de transaction** sont des fiches `buyFromId: null, buyFrom: null`
  avec un `buyPrice` : c'est l'écriture d'un PRIX TAPÉ (`src/prixAuNumerotage.js`, `ecriturePrixSaisi`), qui retire
  le lien exprès. Ce ne sont pas des liens (`lienDe` = '' ; `liensParAchat` les ignore). Rien à migrer : aucune
  identité n'y est écrite, et §2.5 interdit de deviner l'achat d'un prix tapé.
- Les **32 lignes `email_invoice_tx…` ne sont pas des reçus d'achat** : ce sont les FACTURES que VRM émet aux
  ACHETEURS (champs `buyerName`, `buyerEmail`, `designation`, `numero`) ; 23/32 portent le n° d'une VENTE, 0 celui
  d'un achat — normal. Les reçus d'achat sont les lignes `email_achat_*` (248), reliées par `transactionDeLaLigne`
  (`api/_lib/recu-achat.js` : champ `transaction`, sinon le n° lu dans le texte du reçu).
- Mesuré : 21 des 39 achats reliés ont une ligne `email_achat_*` au même n° (par le champ `transaction`) ; **11
  liens portent déjà le prix DU REÇU** (`buyFrom.recu = true`, posé à la liaison par `propositionPrixAchat`) ; 0
  article relié n'a de prix vide. `src/prixAchatRecu.js` ne pose un prix que sur un prix VIDE (jamais une saisie
  écrasée) : il n'a rien à poser, ce qui est juste. La source « reçu » est notée dans `buyFrom.recu` (pas dans
  `buyPriceSource`, qui est celle des parts d'un lot).

## Ce que Julien voit

Rien de nouveau à toucher : un achat relié le reste — après rechargement, sur l'autre appareil, après les
captures de l'extension, avec deux onglets. La pilule dit « Achat relié » puis la coche quand le nuage a
accepté ; si la base refuse, « Pas enregistré » + « Réessayer » (jamais la coche) ; « Annuler » reste possible.

## Preuves

- `node scripts/audit-garde-liens.cjs --prouve` : la règle exécutée + 10 mutations rouges.
- `scripts/bancs/relier-enregistre.cjs` (base à état, vraie forme) : S série de 10, X l'extension écrit puis
  l'app relit, A Achats en série puis retour sur Ventes (l'écran monté avant), Y une vente captée numérotée par
  tous les écrans montés, R rechargé, B autre appareil, T deux onglets, F refus de la base. **26/26 vert après.
  ⚠️ Ces parcours à l'écran étaient DÉJÀ verts sur `main`** (S, X, A, Y, R, B, T joués sur le build de `main`) :
  le banc n'a pas reproduit de perte par l'interface. Les trois causes ci-dessus sont trouvées à la LECTURE du code
  (cartes réécrites en entier depuis un état d'écran, remplacement d'une sauvegarde en attente, effacement d'une
  fiche reliée) ; le rouge sur `main` est celui de l'audit (`audit-garde-liens`, module + 10 mutations). Un
  parcours écran qui déclenche à coup sûr l'écriture d'un écran périmé reste à trouver (pistes : prix tapé sur
  une vente dans un 2ᵉ écran monté, numérotation d'une vente captée par la section « À envoyer »).

## 6 déc. — repris sur main (claude/fin-1591, remplace #1591)

Fusion réelle de `origin/claude/relier-achats-enregistre` dans main : un seul conflit (la liste d'`export` d'App.jsx,
celle de main gardée, `lienVoulu` ajouté à part). Ligne « Quoi de neuf » `relier-enregistre`.
Preuves sur main du 6 déc. : `audit-garde-liens` vert, `--prouve` 12/12 mutations rouges ; sur un arbre de main avec
`gardeLiens.js` copié, 8 rouges. Banc `relier-enregistre` : 27 verts après, **27 verts aussi sur le build de main**
(comme le 1er déc. : le défaut est une course entre écrans montés, que le banc à l'écran ne reproduit pas ;
`BANC_MUTATION=garde` reste vert) — la preuve est l'audit, qui exécute la règle.
