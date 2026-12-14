# 9 déc. · « Assistant litige et retour » (`claude/litige-assistant`)

Julien (validé) : « quand un acheteur ouvre un litige ou un retour, VRM montre la DATE LIMITE pour répondre, rassemble les
preuves déjà connues (photos de l'annonce, suivi du colis et ses étapes, messages de la conversation, poids/bordereau), et
guide pas à pas jusqu'à la fin : réponse, retour du colis suivi, puis remise en stock de la paire avec SON numéro ».

## Ce qui existait (prolongé, rien dupliqué)
- Litiges et retours (`?tab=litiges`) : `src/LitigesEnCours.jsx`, `src/litigesEcran.js`, `src/litiges.js`,
  `src/litigesTousSites.js` — une carte par vente PROUVÉE en litige/retour, « Pas à pas », « Dossier PDF ».
- La feuille « Pas à pas » (`PasAPasRetour`, `src/RetoursLitiges.jsx` ; règle `src/retourPasAPas.js`) : délais avec leur
  source, étapes en texte, carton/bordereau, « Paire revenue · N° » (`remettreDepuisCarte`, SON N°).
- Le colis RETOUR d'une vente (`harvest_{uid}_retour_{tx}`, capacité `retoursuivi`, règle `api/_lib/retour-vente-suivi.js`)
  posé sur la ligne de `retoursEnCours` (`suiviRetour`) ; arrivée PROUVÉE ⇒ remise en stock automatique sous SON N°.

## Mesuré le 9 déc. (lecture seule, projections scalaires, jamais `select=data` sur une ligne lourde)
- Transactions vendeur : 440 « Retour initié » 6, 430 1 (+ côté acheteur 440 1, 430 2). Clés de `transaction` : AUCUN champ
  de date limite (`status_updated_at`, `debit_processed_at`, `suspending_complaint_id` seulement) — comme le 10 nov.
- `transaction.order.package_size` présent sur les 9 : `{ code, title: "Moyen", name: "Moyen (1 kg maximum)",
  weight_description: "1 kg", … }` — le FORMAT choisi et son poids MAXIMUM ; aucun poids pesé nulle part (ni dans les
  bordereaux `email_bord_*`, 272 lignes, aucune clé de poids).
- Première ligne `harvest_{uid}_retour_{tx}` vue en base (9 déc.) : `{ v, n, tx, sens: 'retour', suivi, suiviCourant,
  suivisVinted, transporteur: 'CHRONOPOST', etapes: [{ t, at, code }], dernier, relais* }`.
- Leboncoin (`lbc_ventes`) 16 ventes : done / validation / cancelled ; Vestiaire (`vc_ventes`) 3 ventes : aucun statut de
  litige ni de retour ; eBay (`ebay_orders`) 0 commande. ⇒ aucune forme de litige/retour vue sur ces sites : l'écran garde
  « jamais vu — regarde sur le site » (src/litigesEcran.js), l'assistant ne s'ouvre que sur une carte PROUVÉE (Vinted, eBay).

## Ce qui est livré
1. **Règle pure `src/assistantLitige.js`** (assemble, ne redécide rien) :
   - **date limite** à trois états : LUE (e-mail Vinted / eBay, `c.limiteTexte`) · ESTIMÉE (arrivée du colis retour
     PROUVÉE ET datée + 2 jours, la règle écrite par Vinted ; toujours dite « estimation ») · « — » avec SA raison (non
     écrite ; colis pas encore arrivé ; arrivée sans date). Une remise en stock AUTOMATIQUE laisse la fenêtre ouverte
     jusqu'à l'échéance estimée ; une remise d'avant sans arrivée datée ne fabrique jamais de date (`remis.at` peut être le
     début du retour) ;
   - **étapes** : Répondre → Le colis retour revient → Vérifier à l'ouverture → Remettre en stock avec son N° ; une seule
     « là » (vérifier + stock ensemble à l'arrivée) ; gestes seulement là où ils servent : SA conversation (lien),
     « Suivre le colis ↗ » (page publique attestée du transporteur), « Pas la bonne paire / abîmée ↗ », « Paire revenue ·
     N°21 » (éteint et dit sans N° relié par identité) ;
   - **preuves** (trois états partout) : photo de l'annonce, messages de SA conversation (nombre, dernier), colis envoyé (SON
     n° et les étapes FAITES de la frise prouvée), colis retour (SON n°, transporteur, étapes ; une ligne qui montre encore
     l'aller ⇒ « suivi pas encore lu »), format du colis (« Moyen · 1 kg max »), bordereau, carton.
2. **La feuille** (`PasAPasRetour` prolongée, titre « Litige et retour ») : trois blocs, une phrase visible chacun, les
   sources sous « Pourquoi ? » ; repères d'avant gardés (`data-pap-*`). Aucune couleur ajoutée (encre et gris ; l'estimation
   est dite en mot). CSS dans `src/styles-retours.css` (aucun fichier neuf).
3. **Lecture à l'ouverture** (`src/ecrans/Comptabilite.jsx`, `papExtras`) : la conversation par `transaction->>id=eq.{tx}`
   (projection, la lecture du dossier PDF) et `package_size` de `harvest_{uid}_txn_{tx}` (deux scalaires projetés). Rien
   vers Vinted : lignes déjà rangées par l'extension ; aucune action Vinted (gestes = liens + écriture VRM), donc rien à
   faire passer par `peutAgir`.
4. Textes `asl.*` en 5 langues (`src/i18n/langues/*/assistantLitige.js`, variantes `.art` hors sneakers) ; « Quoi de neuf »
   `litige-assistant`.

## Design
La pièce v4 (`src/natif/v4.jsx`) n'est pas encore sur `main` (PR #1877 `claude/design-v4` ouverte) : la feuille suit ses
mesures sans l'importer (libellé 13 gris, LE chiffre 28/700, une phrase, filets fins, icônes au trait 1,6). Quand la v4
sera fusionnée, `Lab`/`ListeChiffres` peuvent remplacer `vrm-asl-lab`/`vrm-asl-preuves` sans changer la règle.

## Preuves
- `node scripts/audit-assistant-litige.cjs` : vert ; `--prouve` 12/12 mutations rougissent (estimation dite lue, date
  inventée, arrivée sans preuve, date calculée sur rien, remise sans N°, pas lu = aucun, colis pas su = absent, deux étapes
  là, n° de l'aller pris, étapes non faites de l'aller, remise auto ferme la fenêtre, date sur `remis.at`). Sur l'arbre
  d'avant (origin/main) : rouge (module absent).
- Banc `scripts/bancs/litige-assistant.cjs` (390 tactile clair/sombre, 1512 clair ; trois ventes AU MÊME TITRE : retour en
  transit, retour arrivé, transaction suspendue) : **81 verts, 0 rouge** ; captures regardées (dates des étapes
  qui se coupaient à 390 px corrigées : `white-space: nowrap`, valeur des preuves à sa largeur).
- `scripts/bancs/retours-litiges.cjs` : le « Pas à pas » d’avant reste vert (carte, « Paire revenue · N°21 », 44 px) ;
  5 rouges (9502 « Remboursé 45,90 € » dans Achats, « Tout imprimer » des Ventes) **identiques sur origin/main**
  (même banc lancé depuis `git archive origin/main`) : pas de ce lot.
- CI : tout vert sauf « Vitesse d’ouverture (Ventes, non bloquant) », rouge sur toutes les branches du jour.
- Audits verts : traduction, quoi-de-neuf, retours-litiges, litiges-ecran, litiges-tous-sites, vocabulaire-article,
  boutons, style-vintex, icones.

## Geste de Julien
Aucun.
