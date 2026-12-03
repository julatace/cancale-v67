# 3 déc. 2026 — Achats lus sur un autre outil Vinted (ext. 5.515.0, `achatsautreoutil`)

Branche `claude/achats-autre-outil-capture`. Suite de la phase 1 (#1635, `2026-12-01-achats-outil-tiers.md`, ext.
5.486.0, **pas encore fusionnée** : son code est repris ici, avec le même nommage et les mêmes garanties).

## La demande de Julien (3 déc.)

« Capter l'achat visuellement » sur ses deux outils d'achat multi-comptes (t1 : `kops.gg/purchases?tab=…`, ancien
`getkops.com` ; t2 : `dashboard.v-tools.com`, `custom.v-tools.com`) : photo, titre, prix, compte d'achat, transporteur,
n° de suivi, point relais et son adresse, statut, date limite ou « Dépassé », date de commande, code de retrait. Ces
achats rejoignent Achats et se relient aux articles. Même forme de ligne que l'import CSV (`claude/import-achats-csv`),
dédoublonnée par n° de transaction.

## Ce qui est fait

**Extension 5.515.0**
- `tiers-forme.js` (monde MAIN, posé seulement sur les hôtes accordés, après « Allumer ») enveloppe `fetch`, XHR **et
  WebSocket** (socket.io `42[...]` compris) ; il ne lit que les réponses JSON que la page charge elle-même, de son
  propre outil (`FAMILLES`). Aucune requête vers l'outil, aucun cookie ni en-tête lu, rien écrit chez lui.
- Toujours : la **forme** (clés + types, jamais de valeurs) ⇒ `harvest_{owner}_forme_tiers_t1|t2` (`phase: 2`, plus
  les NOMS d'hôtes d'API d'autres domaines, `ailleurs`, pour savoir où chercher si rien ne vient).
- Un achat n'est **rangé que s'il est sûr** (`achatDe`) : n° de transaction sous un nom EXPLICITE (`transactionId`,
  `vintedTransactionId`, `vintedTxId` : 5 à 20 chiffres) ET un montant en **EUR** (devise lue). Sinon il est seulement
  compté parmi les écartés (`vente`, `pas-un-achat`, `sans-montant`, `autre-devise`, `devise-inconnue`). Le contexte
  « achat » est exigé (clé ancêtre, chemin de l'API ou page `purchas|achat|bought`, ou rôle acheteur).
- Branches jamais parcourues (`INTERDIT`) : vendeur, utilisateurs, destinataire, adresses (livraison, facturation),
  messages, conversations. Le compte d'achat (le sien) n'est lu que dans sa branche `account`.
- Le relais (`tiers-relais.js`) refiltre en liste blanche (`CHAMPS`), le fond (`tiersAchatNet`) une troisième fois.
- Le fond écrit `harvest_{owner}_achats_tiers_{t1|t2}` = `{ type:'achats_tiers', outil, v:1, capturedAt, version, n,
  achats: { 'tx:N': rec }, ecartes }` — `rec` a **la forme de l'import CSV** (`src/importAchatsCsv.js`). Lire avant
  d'écrire (projection `data->achats,ecartes`) ; **lecture ratée ⇒ rien écrit** (gardé en local, réessayé).
- Complément lu à l'ÉCRAN : seulement sur une rangée (`tr`, `[role=row]`, `li`, `article`) qui porte **un seul** n°
  déjà rangé ; il ne pose que « Dépassé » et un code de retrait, jamais un achat neuf.
- Droit facultatif : 8 motifs (`getkops.com`, `*.getkops.com`, `kops.gg`, `*.kops.gg`, `v-tools.com`,
  `*.v-tools.com`, `dashboard.v-tools.com`, `custom.v-tools.com`). Orion : le zip retire le droit facultatif, la
  section dit « ce navigateur ne sait pas le faire » (inchangé depuis #1635).
- Panneau : « Achats d’un autre outil » — « Tes achats lus à l’ouverture de ses pages. » ; état « N achat(s) lu(s) ».

**App**
- `src/achatsAutreOutil.js` : lit la famille `harvest_*_achats_tiers_*` (RLS, projetée, 60 s), ne garde que les ids
  `harvest_{uuid}_achats_tiers_t1|t2` et les clés `tx:`, fusionne deux outils par identité, puis passe par
  `fusionAchatsImportes` (copié tel quel de `claude/import-achats-csv`) : un achat déjà capté par l'extension Vinted
  reste LA ligne (complété par le suivi, jamais remplacé) ; transferts entre ses comptes et achats masqués exclus.
- Achats : pastille discrète « Autre outil » (`data-achat-autre-outil`, au tableau et à la carte du téléphone) ;
  « Relier » est le chemin commun ; le prix du reçu (`ventilationAutreOutil`) ne se pose que sur le TOTAL payé lu, un
  lot n'est jamais divisé (`prixAPoser` refuse le lot).
- Aucun nom d'outil dans un texte visible (« un autre outil »).

## Ce qui attend la vraie forme

Les noms de clés sont une **liste d'hypothèses** (`K_*` dans `tiers-forme.js`). Si l'outil nomme le n° de transaction
autrement (ex. `orderId` seul, ou `id`), RIEN n'est rangé — exprès (« jamais deviné »). La forme relevée (sans valeurs)
le dira : ajouter le nom exact dans `K_TX` (et les autres `K_*`), avec un test dans `audit-achats-autre-outil.cjs`.
Idem si les données arrivent en rendu serveur (HTML) : seule la ligne `ailleurs` / l'absence de forme le dira.

## Geste de Julien

1. Installer l'extension **5.515.0** (remplacer le dossier, ⟳).
2. Sur vinted.fr, panneau VRM → **Paramètres** → « Achats d’un autre outil » → **Allumer** → **Autoriser**.
3. Dans le même Chrome, ouvrir l'outil → **Achats**, parcourir chaque onglet (à retirer, en livraison, livrées…).
4. Dans VRM → Achats : les achats lus apparaissent avec « Autre outil ». S'il n'y en a aucun : dire à la session
   suivante « la forme est relevée » ; elle lit, en lecture seule, `app_data?id=like.harvest_*_forme_tiers_*&select=id,data`
   (des clés et des types, aucune valeur) et ajoute les noms exacts.

## Preuves

- `node scripts/audit-achats-autre-outil.cjs` : vrai `background.js` (`_fond-vm.cjs`), vrai `tiers-forme.js` dans une
  fausse page `kops.gg/purchases` (fetch, XHR, WebSocket, rangées), vrai `tiers-relais.js`, règles de l'app ; A–H verts ;
  **rouge sur `origin/main` et sur #1635** ; **13/13 mutations rouges**.
- `node scripts/audit-achats-outil-tiers.cjs --mutations` (#1635, mis à jour : 8 motifs, la forme seule jugée) : 15/15.
- `scripts/bancs/achats-autre-outil.cjs` (après build) : 390 tactile et 1512, clair et sombre + lecture KO : 26 verts ;
  captures regardées (pastille au tableau et à la carte, doublon une fois, jumelles deux fois). Rouge (390) avant
  l'ajout de la marque sur la carte du téléphone.
- `scripts/bancs/achats-outil-tiers.cjs` : 40 verts. audit-coherence, audit-extension-zip, audit-extension-feuille,
  audit-extension-navigateurs, audit-familles-extension, audit-robustesse-extension, audit-paquets-boutiques,
  audit-identite, audit-traduction, audit-quoi-de-neuf : verts. `npm run build` : vert.

## Conflits attendus à la fusion

- #1635 : mêmes fichiers (`tiers-*.js`, `background.js`, audits, bancs) — cette PR la contient ; fusionner l'une OU
  reprendre celle-ci.
- `claude/import-achats-csv` : `src/importAchatsCsv.js` identique ; `trackForBuy` (même ligne), `ventilationDeTx`,
  `loadOrdersLecture` / `fillBuyAchats` dans `src/ecrans/Comptabilite.jsx`.
- Versions et zips (#1675 en 5.502.0) : garder la plus haute, régénérer (`node scripts/zip-extension.cjs`).
