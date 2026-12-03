# 3 déc. 2026 — lot « import-achats-csv » : importer les achats d'un autre outil (fichier CSV)

Branche `claude/import-achats-csv` (partie d'`origin/main` du 3 déc.). **PR ouverte, PAS fusionnée.**
Phase 2 de `2026-12-02-reste-a-faire.md` §3, par une autre voie que la lecture des pages : l'outil multi-comptes
de ses comptes d'ACHAT sait « Exporter les commandes » en CSV ; VRM importe ce fichier. Aucun nom d'outil tiers
dans un texte visible (règle du 1er déc.) : l'écran dit « Importer les achats d'un autre outil (fichier CSV) ».

## Ce qui reste à confirmer
**Le vrai fichier n'est pas encore arrivé.** Les en-têtes sont reconnus par une TABLE (libellés FR vus dans le dialogue
d'export le 3 déc. + clés anglaises probables). À la réception du fichier : lancer l'aperçu (Achats → menu → Importer),
lire « Colonnes absentes », et compléter `COLONNES` dans `src/importAchatsCsv.js` (une ligne par libellé), puis
`node scripts/audit-import-achats-csv.cjs` (E1/E2 reprennent les libellés). Points incertains : nom exact de la colonne
du TOTAL payé (« Total » supposé ; sans elle, « Prix » sert de reçu), valeurs de « Rôle » (acheteur/vendeur, buyer/seller
reconnus), séparateur des listes « ID des articles » (`|`, `;` ou `,` reconnus), format des dates (ISO, JJ/MM/AAAA).

## La table de correspondance (normalisation : minuscules, sans accents, sans ponctuation, camelCase coupé)
| champ | FR | EN |
|---|---|---|
| transaction | ID de transaction | transaction_id, transaction |
| itemIds | ID des articles | item_ids, item_id |
| conversation | ID de conversation | conversation_id |
| role | Rôle | role, side |
| compte / compteId | Compte / ID du compte | account, account_name, login / account_id, user_id |
| article / titres / tailles / nbArticles | Article / Titres des articles / Tailles / Nombre d'articles | item, title / item_titles / sizes / item_count, quantity |
| photo | URL de la photo | photo_url, image_url |
| prix / total / devise | Prix / Total / Devise | price, amount / total, total_paid, amount_paid / currency |
| protection / port | Frais de protection acheteur / Frais de port | buyer_protection_fee / shipping_fee |
| statut / groupe / etape / formulation | Statut / Groupe de statut / Étape / Formulation de Vinted | status / status_group / step / vinted_wording, status_title |
| expediee / disponible / livree / commandee / limite | Expédiée le / Disponible le / Livrée le / Commandée le / Date limite | shipped_at / available_at / delivered_at / ordered_at, created_at / deadline |
| transporteur / suivi / point / adressePoint / codeRetrait | Transporteur / Numéro de suivi / Point relais / Adresse du point relais / Code de retrait | carrier / tracking_number / pickup_point / pickup_point_address / pickup_code |
| **jamais lus** | Adressé à, Pays du compte, État du compte, Vendeur, Total hors taxes, Livraison estimée, Expédié depuis | addressed_to, account_country, seller… |

## Les règles appliquées (`src/importAchatsCsv.js`, pur)
- Ligne gardée seulement avec le **n° de transaction et/ou l'id d'article** ; sinon écartée et comptée.
- **EUR seulement** : autre devise ⇒ écartée et DITE (« Autre devise (GBP) ») ; devise ni dite ni « € » ⇒ écartée (« pas su »).
- **Rôle = vendeur** ⇒ une VENTE : écartée, comptée à part (« Ventes, pas des achats »).
- **Identité** : `tx:{n°}` puis `item:{id}` ; **jamais le titre** (deux articles au même titre = deux achats) ; deux lignes du
  même achat = un ; un article connu par son id puis par sa transaction = un.
- **Réimport** : aucun doublon, la ligne n'est pas réécrite si rien ne change ; une case vide ne vide rien ; un statut ne recule pas.
- **Déjà capté par l'extension** (même transaction ou même article) : il garde TOUT ; l'import complète seulement son suivi
  (`_suiviImporte`, jamais un suivi déjà là). Un achat masqué ou un transfert entre ses comptes n'est jamais remis.
- **Prix d'achat** : le reçu de CET achat = « Total » du fichier (sinon « Prix »), servi à la règle `src/prixAchatRecu.js`
  (`ventilationImport`) ; un **lot** (Nombre d'articles > 1) porte `_nbArticles`/`lot` ⇒ jamais divisé ; une saisie n'est jamais
  écrasée (`champsSiVide`) ; sans n° de transaction, aucun prix posé seul.
- **Données d'autrui** : « Adressé à », vendeur, pays/état du compte jamais lus ; le pseudo et l'id du COMPTE D'ACHAT gardés.
- Statut : « Formulation de Vinted » d'abord (les mots de Vinted, lus par `etapeAchat`) ; sinon le groupe traduit vers une phrase
  que la règle d'Achats range dans le même onglet ; « Litige » vers rien d'inventé (⇒ « À vérifier »).

## Où ça vit
- Ligne `vrm_achats_importes` = `{ v, achats: { [tx:…|item:…]: rec }, rev, dernierImport }` ; écrite par `ecrireAchatsImportes`
  (App.jsx : `modifierLigneCas`, `withOwner`, lire-fusionner-réécrire, une lecture ratée n'écrit rien) ; lue PROJETÉE
  (`select=achats:data->achats`) par `lireAchatsImportes` (60 s, `null` = pas su ⇒ aucun importé montré).
- Branché : la liste des achats (`loadOrdersLecture`, Comptabilite.jsx) ⇒ Achats (onglets, transporteur, point, « à retirer »,
  code et date limite si le fichier les donne), Ma journée/Colis, « Achetés, pas en ligne » ; « Relier un achat »
  (`chargerAchats`) ; registre et export (`lireAchatsLies`) ; fiche (`lireAchatsFiche`) ; suivi (`trackForBuy` ⇒
  `_suiviImporte`) ; reçu (`ventilationDeTx` ⇒ `ventilationImport`).
- Écran : Achats → menu (•••) → « Importer » ⇒ feuille `src/composants/ImportAchatsCsv.jsx` (choisir ou glisser ; aperçu
  « nouveaux · déjà connus · écartés », raisons, colonnes absentes ; « Importer (N) ») ; la ligne d'un importé dit « importé ».
  « Déjà connus » : la feuille RELIT les achats captés à son ouverture (moisson seule, `harvestOnly`) — la liste de l'écran peut
  être vide ou en cours ; un compte pas lu ⇒ « pas su », la liste de l'écran sert. Le compte n'est qu'un aperçu : à l'écriture,
  l'achat capté gagne toujours (`fusionAchatsImportes`), jamais de doublon.
  Styles dans `import-achats.css` (jetons natifs ; le chiffre des nouveaux à l'accent, vert la nuit). 5 langues
  (`src/i18n/langues/*/importAchatsCsv.js`). « Quoi de neuf » `import-achats-csv`.

## Preuves
- `node scripts/audit-import-achats-csv.cjs` : **57 verts** (E en-têtes FR/EN, L lignes, D doublons, C captés, P prix avec
  `prixAchatRecu.js` et `lotDe` exécutés, S étape d'`etapeAchat` extraite d'App.jsx, W écriture avec faux réseau + branchement).
  Sur `origin/main` : rouge (le module n'existe pas). `--prouve` : **19/19** mutations rouges.
- Banc `scripts/bancs/import-achats-csv.cjs` (1512/390, sombre/clair ; ligne d'import tenue par le banc avec `rev`) : 19 contrôles
  par vue (I1 ouverture, I2 aperçu 5 nouveaux · 1 déjà connu · 3 écartés + 1 vente, I3 écriture, I4 Achats/« à retirer »/même titre,
  I5 réimport sans écriture, I6 textes/couleurs). Captures regardées.
- `npm run build` vert ; audits verts : identite, traduction, coherence, quoi-de-neuf, boutons, boutons-natifs, icones,
  couleurs-anciens-ecrans, achats-kops, tdz, variables, style-vintex, import-autre-outil, fonctions-api.

## Geste de Julien
Exporter les commandes de l'autre outil (CSV), puis VRM → Achats → ••• → Importer. Envoyer le fichier (ou ses seuls en-têtes)
à la session suivante si « Colonnes absentes » nomme une colonne qu'il voit pourtant dans le fichier.
