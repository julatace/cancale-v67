# 2 déc. 2026 — lot « achats-kops » : Achats « comme Kops » (onglets de statut, code de retrait, délai, frise du colis) · extension 5.495.0

Branche `claude/achats-kops`, partie de `claude/achats-colis` (#1621, pas encore fusionnée à l'ouverture), `origin/main` fusionné
(vrai `git merge`). **PR ouverte, PAS fusionnée** : Julien valide d'abord les captures.

## Les demandes

1. Julien (3 captures de Kops, ordinateur, sombre) : « voici à quoi ressemblent les achats sur Kops, je veux que tu fasses pareil
   pour VRM » — l'organisation et l'ergonomie, pas la marque : en-tête (nombre, « mis à jour il y a », recherche, Exporter,
   Actualiser), ONGLETS DE STATUT à compteurs, tableau (Article · Transporteur · Point relais · Statut + délai · Commandé le ·
   3 gestes), « À retirer » groupé par point, fenêtre « Suivi du colis » avec la frise des événements.
2. (coordinateur) « même les codes de retrait, affiche-les comme ça, à côté de l'article, à côté de la date » : une colonne
   « Code de retrait » (gros, chiffres tabulaires, un toucher copie, le QR seulement s'il est fourni), sur chaque ligne
   « À retirer », « — » quand il n'est pas su ; dans la fenêtre aussi.
3. (coordinateur, décision de Julien « l'extension doit capter tout ça ») : capter côté extension ce qui manque, PAR LA PAGE,
   en apprenant la forme d'abord ; la page du transporteur n'est pas lue sans sa décision.

## 1. Mesure (base de production, LECTURE SEULE, projections scalaires et formes, nombres seulement)

| où | quoi | combien |
|---|---|---|
| `harvest_{uid}_suivi_{tx}` (extension, suivi Vinted d'un achat, `journey_summary` lu par la page) | **historique daté** `etapes` [{ `at` (ISO, heure comprise), `code`, `t` }] + `dernier` | **52** lignes, toutes avec étapes ; 51 ≥ 3 étapes, 47 ≥ 6, jusqu'à **23** ; 541 étapes, toutes datées à l'heure ; codes : in_depot 189, left_depot 81, in_transit 78, shipment_created 52, in_delivery 46, shipped 39, available_for_pickup 37, delivered 9, hand_over 5, artificial_tracking_update 5 ; dernière écriture le 29 nov. |
| `transp_{transporteur}_{n°}` (serveur, lecture chez le transporteur) | `evenements` [{ `at`, `code`, `libelle`, `lieu`, `cp` }] | Mondial Relay 107/110 non vides (jusqu'à 20), Chronopost 25/29 (jusqu'à 20), Vinted Go 31/31 (jusqu'à 14) ; 1 560 événements Mondial Relay, tous datés à l'heure |
| achats (`orders_purchased`) | couverture de la frise Vinted | 3 352 achats ; 59 en cours dont **20** avec frise ; 72 en novembre dont **21** avec frise |
| `panel_formes_suivi` | formes apprises | `journey` reconnue (details[].timestamp/status/message, carriers[].tracking_code/url) ; `escrow` reconnue (carrier.name, pickup_point_name/address) ; **`code`** (`…/shipment/parcel_collection_code`) : `parcel_collection_code.code` texte + `.image_url` texte, **forme seulement — jamais rangé** |

**Conclusion sur la frise** : VRM a DÉJÀ un historique daté par colis (deux témoins : Vinted et le transporteur), pas seulement le
dernier statut. Il manque pour les achats dont la page « Suivre le colis » n'a jamais été ouverte (39 des 59 en cours) et dont le
n° n'est pas lu chez le transporteur. La fenêtre montre ces événements ; sans eux, les étapes connues avec « — » et, sous
« Pourquoi ? », « ouvre la commande sur Vinted ».

**Ce que l'extension ne captait pas et qui était mesuré** : le CODE DE RETRAIT (et l'image du QR fournie) que la page reçoit en
ouvrant SA commande (`parcel_collection_code`) — la forme seule était rangée.

## 2. Ce qui change

### App (ordinateur 1512 et iPhone 390)
- `src/achatsKops.js` (pur) : `ongletAchat` (Préparation · En livraison · À retirer · À valider · Terminées · Litige · Annulées ·
  À vérifier) à partir de la catégorie DÉJÀ calculée (`etapeAchat` → `categorieAchat`) et du statut Vinted lu (finalisé ⇒ Terminées,
  sinon À valider) ; `etapeAchat` marque `inconnu` un statut qu'aucune règle ne reconnaît ⇒ « À vérifier », jamais un autre onglet.
  `compterOnglets` / `lignesDeLOnglet` : le même calcul compte et montre. `delaiRetrait` : date LUE ⇒ jours restants, « Dépassé »
  si passée ; sinon la garde de SON transporteur depuis l'arrivée lue (`limiteEstimee`), « est. », jamais « Dépassé » ;
  `friseSuivi` : les deux sources fusionnées, du plus récent au plus ancien, sans doublon, un événement sans date écarté.
- `src/natif/ecrans/AchatsTableau.jsx` : onglets de statut (rangée défilante au téléphone, flèches au clavier, mémoire par appareil
  `vrm_achats_onglet`) ; colonnes Article (photo, titre, prix, vendeur lu) · Transporteur (logo + n° de suivi : copier, lien vers
  la page PUBLIQUE du transporteur) · Point relais (épingle + nom ; replié sous l'intertitre de son point) · Statut · délai (anneau /
  « est. » / « Dépassé ») · **Code de retrait** (juste avant la date) · Commandé le · gestes (suivi, message au vendeur = sa
  conversation Vinted, détail). « À retirer » et « Toutes » gardent l'intertitre par point (`rangerAchats`, « un point = une carte ») ;
  les autres onglets, une liste simple. « Exporter » (CSV existant) sur l'onglet montré, à l'ordinateur ; au téléphone dans la
  sélection. Au téléphone : une CARTE par achat (mêmes informations, code et n° en bas).
- `src/natif/ecrans/AchatsSuivi.jsx` : la fenêtre « Suivi du colis » (photo, titre, statut ; carte transporteur avec copier et
  « Suivre » ; carte du code avec le délai et le QR fourni ; frise lue à l'ouverture, bouton de relecture).
- `src/natif/ecrans/AchatsPieces.jsx` : `AnneauDelai`, `CopierCode`.
- `src/ecrans/Comptabilite.jsx` : chaque ligne porte `onglet`, `code` (e-mail relié, sinon `panel_colis_relais` du MÊME n° de
  transaction), `qr` (seulement un lien lu et une image vivante), `arriveeMs` (e-mail « disponible »), `uid`, `transpId`, `conv`,
  `vendeur` ; `lireFriseA` (deux lignes projetées : `harvest_{uid}_suivi_{tx}` → `etapes`, `transp_…` → `evenements`). Le tableau
  sert maintenant AUSSI au téléphone (`tableauAchats`), l'ancienne liste et ses étapes segmentées y sont repliées.
- `src/natif/TableauTravail.jsx` (props facultatives) : `apresOutils`, `carteTel`, `menuStatut`.
- Styles dans `achats-colis.css` (aucun fichier neuf), jetons natifs : ni bleu, ni violet, ni orange, ni ambre ; « Dépassé » à l'encre
  cerclée ; rien de rouge. 5 langues (`src/i18n/langues/*/achatsKops.js`), « Quoi de neuf » `achats-onglets-suivi`.

### Extension 5.495.0 (`codepage`)
- inject.js (voie passive, aucune requête) : la réponse `…/transactions/{id}/shipment/parcel_collection_code` que la page reçoit
  donne `codeRetrait` (lettres et chiffres, 3 à 24) et `qrRetrait` (lien https, seulement avec un code).
- background.js `noterCodeRetraitPage` : seulement la forme MESURÉE (`formeCodeMesuree`), un canal SÛR, une transaction qui est un
  ACHAT du compte de l'onglet ; rangé par `noterRetrait` dans `panel_colis_relais` (même ligne que les codes lus dans la
  conversation) ; un code lu par la page garde le lieu, le titre et la conversation déjà rangés (`depuisPage`) ; lecture ratée ⇒
  rien écrit. Le code neuf sonne « Colis à retirer » comme avant.
- Version 5.495.0 (main sert 5.492.0 ; l'agent de fusion renumérote 5.488.x et plus) : `CODE_VERSION`, manifeste, `EXT_ATTENDUE`,
  `EXT_CAPACITES.codepage`, transports Leboncoin, zips refaits.

### Ce qui n'est PAS fait (et pourquoi)
- **« Actualiser »** relit ce que VRM a rangé (la base), comme avant. Une relecture des achats par l'extension « par la page »
  demande d'ouvrir la page « Mes commandes » dans l'onglet de travail ; son adresse n'a jamais été vue chez Vinted (`/my_orders/sold`
  répond 404, 5.379) — pas devinée. À faire quand l'adresse est mesurée chez lui.
- **La page du transporteur** (Mondial Relay, Relais Colis, Vinted Go) n'est pas lue par l'extension : sa décision d'abord. Le
  serveur la lit déjà pour les n° connus (`transp_*`).
- Le « point de nouveauté » sur la bulle de message (Kops) : aucune donnée par achat qui le prouve — pas montré.

## 3. Preuves

- `scripts/audit-achats-kops.cjs` : **10 verts** ; sur l'arbre d'avant (`--racine`, `git archive origin/claude/achats-colis`)
  **0 vert, 10 rouges** ; `--prouve` **9/9** mutations rouges (pas su ailleurs, compteur faux, À valider ⇒ Terminées, estimation
  « Dépassé », date lue jamais dépassée, ordre de la frise, événement sans date, doublon, liste ≠ compteur).
- `scripts/audit-code-retrait-page.cjs` (vrai background.js + vrai bloc d'inject.js) : **14 verts** ; sur l'extension d'avant
  **4 rouges** ; `--prouve` **5/5** (canal, achat, forme, lieu gardé, capture).
- Banc NOUVEAU `scripts/bancs/achats-kops.cjs` (données inventées aux formes mesurées ; 1512 et 390, clair et sombre) : **66 verts,
  0 rouge** (sur le build d'avant : rouge dès O1) — onglets = listes, pas su à part, « Dépassé » sur la seule date lue passée, estimation « est. », code près de la date,
  lien du transporteur, frise à deux sources triée, « — » sans frise, cartes et onglets défilants au téléphone, la fenêtre d'un colis à retirer porte son code et son délai.
- Bancs voisins mis à la nouvelle organisation (« un banc ne meurt pas, il rapporte ») : `achats-colis` **36/0** (K2 : Transporteur, Statut, Code, Commandé le), `achats-suivi` **46/0** (n° dans la cellule du transporteur, prix sous le titre, cartes au téléphone), `relier-achats` **68/0** ; `audit-controle-prod-quotidien` 39/0.
- Captures (données inventées) : `docs/design/avant-apres/achats-kops-{retirer-1512-sombre,retirer-1512-clair,terminees-1512-sombre,suivi-1512-sombre,suivi-retirer-1512-sombre,tel-390-sombre}.png`.
- Audits verts : tdz, variables, style-vintex, couleurs-anciens-ecrans, boutons, boutons-natifs (l'onglet `role="tab"` en
  exception nommée), traduction, coherence, identite, achats-colis, colis-non-retire (T1 suit l'onglet « Litige »), icones,
  quoi-de-neuf, suivi-vinted, suivi-escrow-forme, relais-dest, suivi-multi-transporteurs, extension-zip, fonctions-api.

## Geste de Julien

Installer l'extension **5.495.0** (remplacer le dossier, ⟳ dans chaque Chrome), puis ouvrir sur Vinted une commande « au point
relais » (le code et son QR arrivent dans Achats) et, pour la frise d'un colis, « Suivre le colis ».
