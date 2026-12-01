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

## Ce que Julien voit

Rien de nouveau à toucher : un achat relié le reste — après rechargement, sur l'autre appareil, après les
captures de l'extension, avec deux onglets. La pilule dit « Achat relié » puis la coche quand le nuage a
accepté ; si la base refuse, « Pas enregistré » + « Réessayer » (jamais la coche) ; « Annuler » reste possible.

## Preuves

- `node scripts/audit-garde-liens.cjs --prouve` : la règle exécutée + 10 mutations rouges.
- `scripts/bancs/relier-enregistre.cjs` (base à état, vraie forme) : S série de 10, A Achats en série, P prix
  tapé dans l'écran resté monté, X l'extension écrit puis l'app relit, R rechargé, B autre appareil, T deux
  onglets, F refus de la base. Rouge sur `main` (A/P), vert après ; `BANC_MUTATION=garde` (garde éteinte) ⇒ rouge.
