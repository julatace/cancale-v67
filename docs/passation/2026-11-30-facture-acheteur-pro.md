# 30 nov. 2026 — « Envoyer la facture » sur chaque vente Pro (lot `facture-acheteur-pro-bouton`)

Branche `claude/facture-acheteur-pro-bouton` (depuis `origin/main` 8517f41f), poussée à chaque commit. **Rien dans
`vinted-sync-extension/`**, aucune fonction `api/` de plus (toujours 12), aucune migration, aucune clé payante.

Julien (30 nov.) : « J'ai toujours pas le bouton pour les comptes pro pour envoyer la facture. Donc, fais ça bien. »
Puis, sur sa capture d'Argent → Factures (ordinateur) : « tu crois que ça donne envie, c'est moche donc améliore ça
aussi, c'est atroce, on dirait une liste de courses ».

⚠️ « comptes pro » = SES comptes Vinted **vendeurs** Pro (Vinted Pro : le vendeur doit facturer l'acheteur). VRM ne
connaît pas d'« acheteur professionnel » : Vinted ne le dit nulle part dans ce que VRM lit (profils, transactions,
e-mails). Aucun interrupteur « C'est un pro » n'a été ajouté : le lot factures-acheteur ne le prévoit pas et ce serait
deviner. Ce qui décide reste la règle de `src/facturePro/comptes.js` (Vinted : le profil `business` ou un e-mail de
vente « Vinted Pro » ; Leboncoin/eBay/Vestiaire : SON choix par compte).

## 1. Pourquoi il ne voyait pas le bouton (mesuré dans le code ; la base n'est pas joignable depuis cette session)

Le bouton existait (lots `factures-acheteur` #1510 et `-2` #1517), mais :

1. **Il n'était posé que dans « Terminées »** (rangée du téléphone, colonne « Facture » du tableau à l'ordinateur) et dans
   la fiche ouverte depuis « Terminées ». Une vente Pro qu'il vient de faire est dans **« À envoyer »** : sa fiche
   (`DetailVente`, src/natif/ecrans/Ventes.jsx) n'avait **aucune** facture. Rien non plus dans la **conversation** de
   Messages.
2. **Là où il était posé, il disparaissait dès que l'acheteur n'était pas prouvé** : la cellule rendait un « Pas prouvé »
   gris, sans geste. Or la preuve exigeait la vente dans la LISTE des ventes Vinted (`orders_sold`), et cette liste
   **n'est plus relue depuis le 23 nov. 07:13 sur aucun compte** (mesuré le 29 nov., passation factures-acheteur §1). ⇒
   **toutes** ses ventes Pro depuis le 23 nov. étaient « Pas prouvé » : aucun bouton nulle part.
3. Argent → Factures : « Aucune facture en attente. » (les reçus Vinted, autre chose) dans une grande carte vide en tête ;
   « À envoyer » en liste de texte (titre, puis la même longue phrase « Pas prouvé : la vente n'est pas (encore) lue … —
   ouvre Vinted sur ce compte » sur CHAQUE ligne, §7) ; ni photo, ni prix, ni acheteur, ni geste par ligne.

## 2. Ce qui est fait

### La preuve, avec ce que VRM a déjà (src/facturePro/rattachement.js, app ET serveur)
Quand la liste des ventes ne porte pas la vente, VRM lit, **de Vinted**, la TRANSACTION (`harvest_{uid}_txn_{tx}` :
`user_side`, `buyer.login`, `status`) et la CONVERSATION (`harvest_{uid}_conv_{id}` : `transaction.id`,
`current_user_side`, `opposite_user.login`, `transaction.status`) **de CE n° de transaction**. Prouvé seulement si :
même compte Vinted que l'e-mail Pro (les deux sus) · ce compte est le **vendeur** · transaction payée (état 200–499 ; 1 =
simple conversation, ≥ 500 = annulée) · **le pseudo de l'acheteur de l'e-mail = celui de Vinted** · devise euro.
- L'identité reste le n° de transaction (§5) ; le pseudo remplace le contrôle d'heure (ni la transaction ni la
  conversation ne disent l'heure de la vente). Date facturée = arrivée de l'e-mail de vente (mesuré le 6 nov. : 33 à 118 s
  après la vente). Le montant = l'e-mail Pro ; il n'est **pas** comparé à `offer.price` (sur un compte Pro c'est le prix
  de l'ARTICLE, différent sur 56 ventes sur 77, mesuré le 11 nov., src/vintedPro.js §3 bis).
- Quand la liste porte la vente, SA règle (heure, montant) tient : la transaction ne la contourne pas.
- Chaque refus dit précisément ce qui manque (« Vinted n'a encore rien transmis de cette vente à VRM : ni ta liste de
  ventes, ni sa transaction, ni sa conversation (n° …) ne sont lues » ; « le pseudo de l'acheteur diffère… » ; etc.).
- Serveur : `lirePreuveEtCommandes` (api/_lib/facture-pro.js) lit ces deux projections **seulement** quand la liste ne
  porte pas la vente ; lecture ratée ⇒ « pas su » (503, rien d'émis). L'envoi automatique (`factures-auto.js`) suit la
  MÊME règle (`etatVentePro({ transactions })`) : **une vente Pro en attente (30 jours) prouvée ainsi partira seule** au
  prochain passage, puisque l'envoi automatique est allumé chez lui.
- App : `relireFactures` lit les mêmes projections pour les n° des e-mails Pro, par paquets de 40 (`meta->>id=in.(…)` pour
  les transactions, `data->payload->conversation->transaction->>id=in.(…)` pour les conversations) ; ratée ⇒ `null`
  (« Lecture ratée, réessaie »), jamais « rien transmis ».

### Le bouton (règle `boutonFactureVente`, src/facturePro/envoiAcheteur.js)
Une vente d'un compte Pro a **toujours** « Envoyer la facture » ; dessous, en petit, ce qui manque :
- « Ma facture » incomplète ⇒ « Il manque : ton SIRET, ton régime de TVA » (forme, SIRET, régime, e-mail si VRM envoie…)
  et le toucher ouvre la fiche sur le 1er champ — jamais un envoi ;
- acheteur pas prouvé ⇒ la raison courte ; le toucher ouvre la feuille qui dit pourquoi et le geste (« Ouvrir la
  conversation sur Vinted » / « Ouvrir mes ventes sur Vinted », et « elle partira seule » si l'envoi auto est allumé) ;
- prouvé ⇒ la feuille d'avant : destinataire prouvé, aperçu de la facture, l'e-mail ; « Envoyer la facture » +
  confirmation ⇒ émission puis envoi (chemin inchangé, le serveur refait preuve et fiche) ;
- déjà émise ⇒ son état (« Envoyée le … ») et « Revoir » ; rien ne repart seul (« Renvoyer » demande).

**Posé** : fiche d'une vente « À envoyer » / « En route » (`g.facture`, src/natif/ecrans/Ventes.jsx ←
`factureDeRang`, src/ecrans/Comptabilite.jsx), conversation Vinted de Messages (`data-fil-facture`, côté vendeur
seulement), et comme avant « Terminées », le tableau et la fiche.

### Argent → Factures refait
- « À envoyer » **en tête** (avant les reçus), en rangées natives : photo, titre, prix, pastille d'état (Prête · Émise ·
  Pas prouvée · Avoir à faire · À vérifier), N° (par l'`item_id` de la transaction), badge **Pro**, « compte · acheteur
  · date », **un** geste (Envoyer · Pourquoi · Avoir · Voir).
- Les refus communs dits **une fois** en tête (« 18 ventes : Vinted n'a encore rien transmis. » + « Pourquoi ? »).
- Le geste de série ne compte **que ce qui peut partir** (`resumeAEnvoyer` : prouvé, fiche complète, envoi possible) —
  plus de « Tout envoyer (20) » au-dessus de 20 « pas prouvé ».
- « Aucune facture en attente. » : une ligne calme, plus une grande carte vide.

## 3. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-facture-acheteur-pro-bouton.cjs` (P preuve par transaction/conversation dont 50 ventes identiques, B bouton, R « À envoyer », S le VRAI serveur, U placements) | **31 verts** |
| … `--prouve` (12 mutations : transaction pas consultée, pseudo / côté / compte / état pas jugés, autre n° accepté, serveur qui ne relit pas, lecture ratée ⇒ « pas prouvée », e-mail vendeur pas demandé, « prête » sans preuve, série qui compte les pas prouvées, fiche « À envoyer » sans facture) | voir §3 bis (12/12 ; 96 verts) |
| … sur `origin/main` (git archive) | **rouge** : 21 rouges |
| `scripts/bancs/facture-acheteur-pro-bouton.cjs` (390 tactile / 1512, clair / sombre) | voir §3 bis (12/12 ; 96 verts) |
| `audit-factures-acheteur` 73 · `audit-facture-pro` 102 · `audit-factures-pro-2` 48 · `audit-factures-autres` 53 · `audit-fonctions-api` · `audit-traduction` · `audit-quoi-de-neuf` | verts |

### 3 bis. Résultats
- `audit-facture-acheteur-pro-bouton --prouve` : **12/12 mutations rouges** (le contrôle « côté acheteur » a d'abord laissé
  passer sa mutation : ajouté P5 b, une transaction vendeur + une conversation qui dit acheteur ⇒ refus).
- L'audit a attrapé un vrai défaut avant livraison : dans api/_lib/facture-pro.js, `\d` dans un gabarit de chaîne devient `d`
  (le filtre des transactions ne gardait rien) — corrigé en `\\d`, S1 vert.
- Banc `facture-acheteur-pro-bouton` (1512 et 390 tactile, clair et sombre) : **96 verts, 0 rouge** ; sur le build
  d'`origin/main` (8517f41f) : **22 rouges** (aucune facture dans la fiche « À envoyer » ni dans la conversation, « Pas
  prouvé » muet, « Tout envoyer » sans rangées ni raison commune, « Choisir mon régime de TVA » au lieu du manque exact).
- Captures regardées (avant / après) : Factures 1512 avant = liste de texte, la longue phrase répétée sur chaque ligne ;
  après = rangées natives, raisons en tête. Corrigé au vu des captures : au téléphone la pastille d'état et
  « compte · acheteur · date » écrasaient le titre et le prix (« 5.. ») ⇒ pastille sous le titre, la ligne d'info à part ;
  la facture de la fiche d'une vente sortait de la marge des groupes ⇒ marge de 16 px.
- `npm run build` vert ; `node --test scripts/tests/*.test.mjs` 596 / 0 ; `scripts/tests/*.py` verts ; `audit-coherence`,
  `audit-boutons`, `audit-icones`, `audit-style-vintex`, `audit-xss-facture`, `audit-config-facture`, `audit-facture-siret`,
  `audit-facture-mobile`, `audit-facture-en-tva` verts.

## 4. Ce qui reste / gestes de Julien
- **Rien à remplir de plus pour voir le bouton** ; pour qu'il ENVOIE : « Ma facture » complète (Argent → Factures → … →
  Ma facture : SIRET, forme, régime de TVA, e-mail) — le bouton dit ce qui manque.
- Si une vente reste « Vinted n'a encore rien transmis » : ouvrir SA conversation sur Vinted (l'extension la relit) ; la
  vraie cause (la liste des ventes plus relue depuis le 23 nov.) est côté extension, autre chantier.
- Non mesuré ici (base injoignable depuis cette session) : combien de ses ventes Pro ont une transaction ou une
  conversation captée avec le pseudo de l'acheteur. À regarder au premier passage (journal `vrm_facture_auto`).
