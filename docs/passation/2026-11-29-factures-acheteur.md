# 29 nov. 2026 — « Envoyer la facture à l'acheteur » (lot `factures-acheteur`)

Branche `claude/factures-acheteur` (depuis `origin/main` 27304adb), poussée à chaque commit. Rien dans
`vinted-sync-extension/`. Aucune fonction `api/` de plus (toujours 12), aucune migration, aucune dépendance.

Julien (29 nov.) : « je veux que tu améliores les envois de facture automatique sur les comptes professionnels et que
tout soit beaucoup mieux fait sur cette partie ; je veux qu'à côté de la vente on puisse appuyer sur « Envoyer la facture
à l'acheteur » ».

## 1. Mesuré sur la vraie base (lecture seule, projections, nombres seulement)

| quoi | mesure |
|---|---|
| fiches « Ma facture » | 1 (nom, SIRET, forme, régime `franchise`, e-mail, `envoiPar: vrm`, `envoiAuto: true` depuis le 16 nov.) |
| e-mails de vente Pro (`email_sale_*`, `pro:true`) | 31 |
| pièces `email_invoice_*` | 31 : **3 émises et envoyées** (FA-2026-0006 à la main le 16 nov., 0007 et 0008 **seules** les 20 et 21 nov.), 28 brouillons d'avant |
| compteur `vrm_invoice_counter` | forme `{ n, journal }` (la bonne) |
| journal de l'envoi automatique | 10 essais : 2 envoyées, **8 « pas prouvée » — « la vente n'est pas (encore) lue dans tes ventes Vinted »** |
| pourquoi ces 8 | **aucune liste de ventes Vinted (`harvest_*_orders_sold`) n'est relue depuis le 23 nov. 07:13, sur AUCUN des 17 comptes** (le compte Pro : 21 nov.), alors que profil, annonces, transactions, messages le sont aujourd'hui. Les 8 ventes Pro du 22 au 29 nov. n'ont ni ligne `orders_sold` ni `txn` : la preuve de l'acheteur (même n° côté Vinted, heure, montant) est impossible ⇒ VRM a eu raison de ne rien envoyer. **À régler côté extension** (autre agent) ; dès que la liste est relue, l'envoi automatique les reprend dans sa fenêtre de 48 h, les plus anciennes restent dans « À envoyer » (son clic). |
| profils `business` lus | 0 en `payload.business` sur les 18 profils (le compte Pro est reconnu par ses e-mails « membre Vinted Pro ») |

## 2. Ce qui était faux ou fragile — corrigé

1. **Le bouton avait disparu.** Depuis l'écran natif de Ventes (19-20 nov.), « Envoyer la facture » n'était plus rendu
   nulle part (le composant de ligne de l'ancien écran n'est plus monté, l'icône « envoyée » non plus). Rétabli : colonne
   « Facture » du tableau (ordinateur), sous la rangée de « Terminées » (téléphone), et dans la fiche de chaque vente
   Vinted (bloc `facture` de `src/natif/ecrans/Fiche.jsx`).
2. **Faux trous au 1er janvier.** Le compteur ne repart jamais à 1 (FA-2026-0040 puis FA-2027-0041) mais le registre
   jugeait les trous PAR PRÉFIXE : le 1er janvier il aurait dit « 40 numéros pris sans pièce ». Jugé maintenant sur la
   suite entière du type (`trousNumerotation`, src/facturePro/registre.js) ; un vrai trou reste dit.
3. **Pas d'avoir pour Leboncoin / eBay / Vestiaire.** Une vente annulée ou retournée après la facture n'avait aucun
   geste. `avoir` (api/_lib/facture-autres.js → `avoirPiece` de api/_lib/facture-pro.js) : la MÊME série d'avoirs que
   Vinted, jamais deux fois, la facture gardée et marquée « annulée par » ; vente annulée facturée ⇒ « Émettre l'avoir »
   proposé (ambre) sur la cellule et dans la feuille.
4. **Régime de TVA absent.** Déjà refusé au serveur ; maintenant dit AVANT : la cellule montre « Choisir mon régime de
   TVA » (ouvre « Ma facture » sur ce champ) au lieu du bouton (`bloqueFacture`, src/facturePro/envoiAcheteur.js).
5. **L'échec était muet.** Le registre écrivait « pas envoyée » pour un envoi refusé : « Échec : la raison » (ambre) +
   « Renvoyer », partout (cellule, registre, feuille).

## 3. Ce qui est fait

- **La règle** `src/facturePro/envoiAcheteur.js` (pure) : chemins d'envoi (e-mail seulement à l'adresse PROUVÉE —
  Vinted Pro ; conversation ; PDF), état affiché (`etatEnvoiFacture` : jamais « envoyée » sans la réponse du serveur
  d'envoi ; « lien ouvert le … » sur l'ouverture notée), couverture du mois, filtres, message prêt.
- **Le lien signé** `api/_lib/facture-lien.js`, servi par `/f/<jeton>` (vercel.json → `/api/compte?mode=facture-lien`) :
  jeton HMAC (clé `FACTURE_LIEN_SECRET`, sinon la clé de service), expirant (90 j), révocable (« Couper le lien »), indexé
  par son empreinte chez le propriétaire neutre et RE-COMPARÉ à la pièce ; sert le PDF de LA pièce émise seulement
  (`noindex`, `no-store`, CSP fermée), lecture PROJETÉE ; chaque ouverture notée dans `vrm_facture_liens` (n, première,
  dernière — jamais d'IP). Actions de session : `lien`, `lien-couper`, `liens-vues` (route `facture-pro`).
- **Dans la conversation** (`src/facturePro/EnvoiConversation.jsx`) : « Copier et ouvrir la conversation » crée le lien,
  copie le message prêt (n° + lien, prénom prouvé) et ouvre la conversation dans le panneau de l'extension
  (`ouvrirPanneau({ page: 'messages', ids: [conversation] })`, la porte `agirMaintenant` comprise). Il colle et envoie.
- **La cellule** `src/FactureAcheteur.jsx` → `FactureCellule` (Vinted, src/FacturePro.jsx) / `FactureAutreCellule`
  (src/FactureAutres.jsx) : compte Pro seulement ; le toucher ouvre LA feuille (rien ne part sans son toucher dedans) ; la
  rangée derrière ne s'ouvre pas. Ventes ne pose la colonne que chez un vendeur avec compte Pro ou SIRET (`etatFacturePro`).
- **Argent → Factures, registre** : couverture « Vinted · novembre 2026 : N sur M ventes Pro facturées · K envoyées · J sur
  les autres sites », segmenté Toutes · Envoyées · À envoyer · Échec · Avoirs (avec leur nombre), l'état de chaque pièce,
  « Renvoyer » / « Envoyer à l'acheteur » sur les pièces Vinted pas parties. Zip et trous inchangés.
- Textes : `src/i18n/langues/{fr,en,es,it,de}/facturesAcheteur.js`. Quoi de neuf : `factures-acheteur` (pour : pro).

## 4. Contrat attendu de l'extension (pas fait ici — `vinted-sync-extension/` est à un autre agent)

Aujourd'hui l'app copie le message et ouvre `?vrm=panneau&page=messages&ids=<conversation>` ; il colle. Pour que ce
soit UN toucher et que « envoyée » soit PROUVÉ :
1. lire `action=facture&piece=<email_invoice_…>` sur le lien du panneau ; demander le texte à
   `/api/compte?mode=facture-pro` `{action:'lien', confirme:true, id}` (session de l'extension) puis pré-remplir la
   réponse de la conversation avec `texteConversation` (même texte que l'app) ;
2. après l'envoi accepté par Vinted / Leboncoin, appeler `{action:'conversation-envoyee', id, conversation, message:<id du
   message rendu par la plateforme>}` — **route à ajouter côté serveur** (écrire `envoi: {etat:'envoyee', via:'conversation',
   at, message}` + le journal), seulement avec l'id du message (la preuve) ;
3. ⚠️ à vérifier par l'extension : Vinted filtre parfois les liens dans les messages ; si le lien est retiré, le dire
   (« lien refusé par Vinted ») et proposer le PDF.
eBay : aucun message par l'API aujourd'hui (Trading API `AddMemberMessageAAQToPartner` non branchée) ⇒ « Créer le lien »
+ copier ; e-mail eBay seulement si une adresse de l'acheteur était PROUVÉE (aucune ne l'est : la commande ne la donne pas).

## 5. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-factures-acheteur.cjs` (règle, numérotation, lien par la VRAIE route, avoir autres, régime absent) | **34 verts** |
| … `--prouve` : 10 mutations (trous par préfixe, régime deviné, régime accepté au serveur, « envoyée » sans preuve, e-mail non prouvé, lien coupé servi, lien expiré servi, brouillon servi, avoir en doublon, ouverture pas notée) | **10/10 rouges** |
| … sur `origin/main` (git archive) | **rouge** : module absent ; avec la seule règle neuve posée dessus, 12 rouges (B1-B3 faux trous au changement d'année / de préfixe, C1-C2 aucun lien, D1-D6 aucun avoir Leboncoin) |
| `audit-facture-pro` 102 · `audit-factures-pro-2` · `audit-factures-autres` · `audit-fonctions-api` (12) · `audit-xss-facture` · `audit-config-facture` · `audit-facture-siret` · `audit-facture-mobile` · `audit-facture-en-tva` · `audit-traduction` | verts |
| `audit-facturx` | « non vérifié » localement (Maven/Saxon : `ci-installer-facturx.sh` en CI) — fichiers Factur-X non touchés |
| `scripts/bancs/factures-acheteur.cjs` (390 tactile, 1512 ; clair, sombre ; base inventée de design-passe) | **70 verts** ; captures regardées (colonne « Facture », rangée de « Terminées », feuille, « Dans la conversation », registre filtré) — corrigés au vu des captures : bouton sans fond, « Statut » écrasé, segmenté à 5 choix illisible à 390, « Renvoyer » pleine largeur |
| `npm run build` | vert |

## 6. Décisions attendues de Julien (rien d'inventé)

1. **Durée du lien** de la facture : 90 jours par défaut (`LIEN_JOURS`) — plus court ? sans fin ?
2. **Le texte du message** dans la conversation (« Bonjour Camille, voici la facture FA-… de votre achat : <lien> ») — le
   garder, ou le rendre réglable dans « Ma facture » ?
3. **Envoi automatique par la conversation** : aujourd'hui l'envoi automatique (allumé chez lui depuis le 16 nov.) ne
   part que par e-mail, à l'acheteur prouvé. Faut-il que l'extension poste aussi le lien seule (geste de plateforme
   automatique ⇒ sa décision, §3) ?
4. **Leboncoin / Vestiaire** : la facture exige le nom et l'adresse de l'acheteur, que ces sites ne donnent pas (il les
   recopie). Garder ainsi, ou émettre au nom « Client Leboncoin » (une facture à un particulier sans son nom — à vérifier
   avec un comptable) ?
5. **eBay** : brancher l'envoi de message eBay (Trading API) pour le lien ?
6. **La liste des ventes Vinted n'est plus relue depuis le 23 nov.** (tous comptes) : à faire regarder par le chantier
   extension — c'est la vraie cause des 8 factures Pro non parties.
