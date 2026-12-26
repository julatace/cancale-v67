# 24 déc. 2026 — propositions 101, 102, 103, 104, 108, 109, 110 et 113

Branche `claude/propositions-101-24dec` (partie de `claude/train-app-7-23dec`, `d4755cac0`). Liste d'origine : les
propositions 101 à 150 du 24 déc. (lecture seule) ; Julien a dit « et après tu fais tout » ; cette session a fait celles
qu'on lui a confiées, les autres attendent son choix. Aucune écriture en base, rien dans `vinted-sync-extension/`.

Audit : `node scripts/audit-propositions-101.cjs` (les règles EXÉCUTÉES), `--prouve` (19 mutations, toutes rouges),
`RACINE_AUDIT=<arbre d'avant>` (18 rouges sur `d4755cac0` : rien n'existait).
Banc : `node scripts/bancs/propositions-101.cjs` (base inventée de la vraie forme, 390 tactile et 1512, sombre) — 30 contrôles
verts : jumelle et même acheteur sur la ligne d'envoi, N° inchangé, scanner OUI puis STOP, « Prix à vérifier » et « C'est
voulu ». Captures regardées. Pas au banc (audit seulement) : 104 (le chemin d'impression), 108 et 109 (il faudrait des fils
d'offres Vinted / Vestiaire et une enchère eBay servis). Le banc n'a pas été rejoué sur un build d'avant (file de builds).

## 101 — Le bon colis en deux scans
- Règle : `src/bonColis.js` (`roleScan`, `verdictBonColis`). Deux lectures du scanner universel : un CARTON (un N° :
  la paire de ce N°, ou un N° tapé qu'aucune fiche ne porte) et un ENVOI (UNE vente, par son n° de suivi / sa transaction
  / son étiquette). OUI : le N° de la vente est l'unique clé du carton. DOUTE : « 230 » peut être B230 ou 230 (remise à
  zéro du 11 oct.) — dit, jamais tranché. STOP : N° connus et différents. PAS SU : vente sans N°, bordereau ambigu, deux
  lectures du même genre. Une vente en lot « 124 · 131 » : le carton 131 est dedans.
- Écran : `src/ScannerRetrouver.jsx` — un bouton rond « Vérifier le colis » dans les outils du scanner ; l'étape
  (« Carton 124 lu. Scanne maintenant le bordereau. ») ; le verdict en très grand (`BlocControle`, `data-bon-colis`),
  « Suivant » recommence. OUI en vert (écart positif), STOP à l'encre inversée (pas de rouge : réservé aux deux articles
  sous un N°), doute / pas su à l'ardoise. Rien n'est ouvert ni écrit.
- Pas fait : « avec sa boîte si l'annonce le promet » — aucun champ « boîte promise » n'existe dans les données du scanner
  (c'est la proposition 148, en attente de son choix).
- ⚠️ Aucune invitation à écrire un N° (décision du 11 déc.) : le contrôle LIT le N° qu'il a déjà sur son carton.

## 102 — Une jumelle présente sur la ligne d'un envoi
- Règle : `src/envoiAlertes.js` `jumellesEnvoi` — la vraie `memeModele` (src/dejaEnStock.js : même marque, même modèle
  reconnu ou un mot de modèle commun) ET la taille LUE des deux côtés et égale ET deux N° connus et différents. Taille ou
  N° de la vente inconnus ⇒ rien. Une RESSEMBLANCE qui informe (§5) — jamais une liaison, aucun N° ne change.
- Stock comparé : les annonces Vinted en ligne + masquées sur l'étagère (`stockPourModele`, la même liste que « Tu as déjà
  N paires de ce modèle ») ; annonces pas lues ⇒ aucune jumelle dite.
- Écran : « À envoyer » (`rangsEnvoyerNatif` → `avecAlertesEnvoi`), une ligne discrète sous la vente au téléphone
  (`texteAlerteEnvoi`, `data-envoi-alerte`), la même dans le tableau de l'ordinateur ; la phrase entière (« vérifie le N°
  du carton avant d'emballer ») dans les notes de la fiche.

## 103 — Même acheteur, deux ventes séparées
- Règle : `memeAcheteurEnvois` — même site, même compte vendeur (`compteCle`), même pseudo d'acheteur (identité sur CE
  site), deux transactions ou plus, pas encore déposées. Une transaction en lot = une vente.
- Écran : même ligne que 102 (« Même acheteur : 2 colis séparés ») et la note « un colis par bordereau, jamais tout dans
  un carton ».

## 104 — Relire les ventes cochées juste avant d'imprimer
- Règle : `src/relectureImpression.js`. Au toucher « Imprimer N bordereaux » (`lancerImpression`, src/ecrans/Comptabilite.jsx),
  les ventes Vinted du lot sont relues (4 s au plus) : la transaction (`meta->>status`), la liste des ventes du compte
  (`my_orders`, projetée) et l'e-mail « l'acheteur a annulé » (`vente_annulee_email_{tx}`, la règle du 13 déc. : la liste
  relue APRÈS l'e-mail fait foi). « Revenue » = la règle de l'app (`classifyOrderStatus` / `failed`). Une vente revenue sort
  du PDF : « N°124 a été annulée depuis : retirée du PDF. » Une source pas lue ne retire rien et c'est dit
  (« État des ventes pas relu : vérifie qu'aucune n'est annulée »). Le reste du chemin d'impression est inchangé
  (`lancerImpressionLu` = l'ancienne fonction).
- Pas fait : les ventes Leboncoin / Vestiaire du lot ne sont pas relues (leurs états vivent dans d'autres lignes) ; le
  bordereau d'UNE rangée (« Imprimer » sur la ligne) n'est pas relu (il porte déjà `confirmerSiDejaParti`).

## 108 — Une offre en attente sur deux sites pour le même article
- Règle : `src/offresCroisees.js` `croiserOffres` — par N° seulement (une offre Vestiaire reçoit le N° de SON produit par
  `numerosVcEffectifs`, jamais par le titre), entre sites différents. `enGarde` : l'autre offre acceptée ICI (relue « fait »,
  `poserOffreTranchee`) ⇒ celle-ci est EN GARDE.
- Écran : « Offres sans réponse » dit « Aussi en attente sur Vestiaire pour cet article » ; la carte d'offre Vinted
  (`GestesOffreVinted`) et Vestiaire (`GestesAccepterVc`) aussi ; la confirmation d'acceptation le redit ; en garde ⇒
  « Accepter » éteint avec la raison, refuser / contre-offrir restent SON clic. Une offre Vestiaire acceptée met
  maintenant l'offre Vinted en garde (elle appelle `poserOffreTranchee`).
- Limites : eBay et Leboncoin ne rangent aucune offre en base (déjà dit par `offresSansReponse`) : ils ne sont pas croisés.
  « Acceptée ici » est la mémoire de la PAGE (comme `poserOffreTranchee`) : une acceptation faite sur un autre appareil ou
  dans le panneau de l'extension n'est vue qu'à la vente (la garde « vendue ailleurs » existante prend alors le relais).

## 109 — Enchère eBay avec enchérisseurs : l'acceptation automatique des offres Vinted s'arrête pour cet article
- Fait (app + serveur) : la liste eBay rangée porte `type` (« Chinese » = enchère) et `encheres` (BidCount) —
  `api/_lib/ebay-encheres.js`, appelée par `extraireItem` (api/ebay.js). ⚠️ Forme de GetMyeBaySelling d'après la doc
  d'eBay, PAS mesurée sur son compte (pas d'enchère à lire depuis la session). Pas lu ⇒ `null`, jamais 0.
- La garde des offres (`vinted_offres_garde`, src/offresGarde.js) gagne un champ À PART : `retenues` =
  `{ [id annonce Vinted]: { motif: 'enchere', n, ebay } }` (même N°, par `numEbayLu`). `items` (« vendue ailleurs ») ne
  change PAS : l'extension actuelle ignore `retenues` (rien ne change pour elle).
- L'app le DIT dès maintenant : la carte d'offre Vinted et la confirmation d'acceptation (« En enchère sur eBay
  (3 enchères) : l'accepter ici serait une double vente »). Publiée avec la garde, donc seulement quand le moteur
  d'acceptation automatique est allumé (la garde n'est calculée que dans ce cas).

### Spécification pour l'extension (109) — à faire dans une session « extension »
1. `offreGardeDit(garde, item, maintenant)` (background.js, bloc `<offres-garde-regle>`, comparé à `gardeRefuse` par
   `audit-offres-garde.cjs`) : APRÈS les contrôles existants (absente, périmée, incomplète, vendue ailleurs), si
   `garde.retenues && garde.retenues[String(item)]` ⇒ rendre `'retenue-' + motif` (ici `'retenue-enchere'`). Faire la même
   chose dans `gardeRefuse` (src/offresGarde.js) pour garder les deux copies identiques.
2. `autoAccepterOffresUnPassage` : la raison `retenue-*` bloque `accept` ET `contre` (comme `vendue-ailleurs`), le refus
   sous le seuil reste permis ; dit UNE fois par offre (`vrmOffresGardeDit`, clé `ret:` + oid), journal :
   « ⏸ Offre de X € NON acceptée : l'article est en enchère sur eBay avec N enchères — c'est à toi de décider ».
   Aucun masquage automatique (la proposition l'exclut).
3. Ne jamais traiter `retenues` absent comme « incomplet » (une garde sans le champ = aucune retenue).
4. Monter `CODE_VERSION`, manifeste, `EXT_ATTENDUE`, zip ; capacité `offreretenue` dans `EXT_CAPACITES`.

## 110 — N'accepter une offre que pour un article prouvé chez lui
- Vérifié dans `autoAccepterOffresUnPassage` (background.js, l. ~21470-21530) : c'est DÉJÀ fait pour ce qui se prouve —
  la garde « vendue ailleurs » (5.308, accept ET contre-offre depuis le 14 déc.) et l'annonce PROUVÉE indisponible dans
  le dernier dressing (vendue, réservée, masquée, fermée, supprimée : `annonceIndisponibleLue`, 5.398). Rien n'a été codé.
- « Pas au garage » : dans VRM, le Garage est le RANGEMENT (le plan du stock, `src/pairesGarage.js`) — un article au garage
  est CHEZ LUI. La proposition le prenait pour une absence : ne rien bloquer sur ce critère.
- « Pas mis de côté » : la notion n'existe pas encore (c'est la proposition 126, en attente de son choix). Quand elle
  existera, la passer à l'extension par le même champ `garde.retenues` (motif `'cote'`) — la spécification 109 la couvre.

## 113 — Prix baissé sur Vinted (hors VRM) qui met l'article en danger
- Règle : `src/prixAVerifier.js` — une BAISSE lue dans le journal des prix (`vrm_prix_lus`) entre les deux dernières
  lectures, le dernier point = le prix affiché, de moins de 14 jours, pas faite par VRM (`vinted_prix_historique`), qui
  tombe sous le prix mini, OU dix fois plus bas (×10, la borne `frappe` de la garde du prix), OU sous le prix d'achat.
  ⚠️ Le prix d'achat n'y est qu'une INFORMATION (« à perte ») : il ne sert jamais de plancher (décision du 23 déc.) et rien
  d'automatique ne part.
- Écran : Annonces (l'écran natif, `src/ecrans/AnnoncesEgalite.jsx`), en tête de la liste (créneau `aReglerV2`, posé au téléphone comme à l'ordinateur, quel que soit le filtre) : « Prix à vérifier · N », une rangée par article (N°, « 19 € au lieu de
  190 € », la raison). « Remettre 190 € » : SON toucher, confirmé (le chiffre en grand), par la porte (commande `modifier`,
  `confirmeC` = ce prix — la hausse ne part jamais par la file `prix`, §3) ; extension pas connectée ⇒ éteint avec la
  raison. « C'est voulu » : rangé (`vrm_prix_a_verifier_vus`, synchronisé), la même baisse ne se redit plus.
- Limite : une baisse faite par l'extension seule (baisse par RÈGLE, panneau) n'est pas dans `vinted_prix_historique` ;
  elle ne déclenche que si elle passe sous le mini (impossible : la garde l'interdit), ×10 (impossible) ou sous l'achat
  (possible si SA règle générale le permet) — alors « C'est voulu » la range.

## Gestes attendus de Julien
- Aucun pour l'app. Pour 109 : une session extension (spécification ci-dessus), puis installer l'extension.
