# 23 déc. 2026 — Extension 5.781.0 (préparée en 5.779, renumérotée à la fusion de main le 23 déc.) « mesurer et protéger » (branche `claude/ext-mesure-23dec`)

Quatre idées validées par Julien le 23 déc. (« Tout est bien sauf 8 »). Base : `claude/ext-pratique-23dec` (5.775).
Numéros pris par d'autres : 5.776 (train 16, PR #2416), 5.777 (ext-conseils), 5.778 (ext-gestes).

| idée | ce qui est fait | où | contrôle |
|---|---|---|---|
| 1. Bilan de la semaine | « Cette semaine : N republications, M messages aux favoris, V ventes, dont X après un message ou une republication ». Règle unique `<bilan-semaine-regle>` (src/bilanSemaine.js, copiée dans background.js) : semaine du lundi 0 h ; X par IDENTITÉ seulement — même annonce, vendue au membre qui a reçu le message (n° d'acheteur = n° du destinataire), ou nouvelle annonce d'une republication, dans les **14 jours** avant la vente (la fenêtre FV_JOURS de « Quel message marche le mieux ») ; une vente comptée une fois ; acheteur pas lu ⇒ jamais comptée, nommée (`aVerifier`) ; pas su ⇒ « — » ; liste de ventes qui ne remonte pas au lundi ⇒ « au moins ». Calculé par l'extension (lignes `favoris_reponses_{uid}_*` et `journal_vrm_{uid}_*` de TOUS ses navigateurs + ceux de ce Chrome, ventes prouvées par `lireVentesProuvees`, date de la commande, acheteur lu sur SA transaction), au plus toutes les 30 min (`vrm-relais`) ; ligne de l'Accueil du panneau ; ligne `vrm_semaine_{uid}` (des nombres) ; rangée « Cette semaine » dans Mes comptes (comptes sélectionnés, « sur K de N », lignes de cette semaine et de moins de 36 h). Aucune notification. | `bilanSemaineTick`, `vrm-badge.js semaineHtml`, `src/semaine/BilanSemaine.jsx` | `audit-bilan-semaine-ext.cjs` (22 verts, `--prouve` 10/10) |
| 2. Quel message marche le mieux | EXISTAIT (5.472, 30 nov. : versions a1–a5 tirées au hasard par la file, classement par ventes prouvées, test à 95 %, 3 ventes mini). Seul changement : une version n'est classée qu'à partir de **30 envois** (20 avant), les deux copies de la règle. | `src/favorisVentes.js` `FV_MIN_ENVOIS_CLASSEMENT` | `audit-favoris-classement.cjs` K3 (29 ⇒ personne, 30 ⇒ désignée ; rouge sur 20) |
| 4. Exclure un acheteur | Sur SON toucher (« Exclure ce membre » dans la conversation — offres comprises, les conversations de favoris aussi), par le n° de membre Vinted (jamais le pseudo), **sur tous ses comptes ou sur ce compte** ; réversible ; liste « Membres exclus » dans Réglages (et dans les exclus du CRM, portée affichée). Même liste `vrm_crm_exclus` (route `/api/ebay` crmexclure/crmreintegrer, désormais AVANT la vérification des clés eBay, champ `portee`). L'extension relit la liste (`membreExclu`, cache 2 min, au plus 10 min ; pas lue ⇒ RIEN ne part) dans : moteur d'offres (ni acceptation, ni refus, ni paliers), contre-offre automatique, Agent VRM (décision et geste), « Relancer seul », relances aux acheteurs (auto/série ; SON toucher sur une relance reste à lui), réponses automatiques (décision et geste), après-vente automatique, message aux favoris AU GESTE ; la file serveur retire déjà les exclus (désormais par compte). | `<exclusion-membre-regle>` (api/_lib/ebay-crm-regle.js), `src/exclusion/ExclureMembre.jsx` | `audit-exclusion-membre.cjs` (31 verts, `--prouve` 10/10, rouge sur 5.775) |
| 5. Alerte téléphone à l'arrêt | Captcha et déconnexion sonnaient déjà (action `verification`) : inchangés, jamais doublés. Nouveau : action `arret` de `/api/push` (pas de 13e fonction) pour le **frein de Vinted long** (palier ≥ 4 = 2 h ; plus court = se répare seul, jamais dit), la **page changée** (détecteur de forme, depuis ≥ 30 min et vue dans les 2 h) et **« Tout arrêter » resté posé 2 h**. Preuve relue dans SES lignes (`actions_compte_{uid}_*` porte maintenant `frein`), une fois par arrêt (clé réservée dans `vrm_arret_dit`, comparer-et-échanger), la nuit rangée sans sonner, 5 langues, le geste dans le texte. L'extension (`arretsPushTick`, réveil `vrm-relais`) demande une fois par arrêt, réessaie au plus toutes les 15 min un arrêt « pas encore prouvé ». | `api/_lib/arret-extension-notif.js`, `arretsPushTick` | `audit-arret-push.cjs` (23 verts, `--mutations` 12/12) |

Version : 5.781.0 (`CODE_VERSION`, manifeste, `EXT_ATTENDUE`, `EXT_CAPACITES` : `exclumembre`, `bilansemaine`, `arretpush`,
`extension-version.json`, capteur et relais Leboncoin, zips refaits par `node scripts/zip-extension.cjs`).

Banc de rendu : `scripts/bancs/bilan-semaine-app.cjs` (30 verts ; 1512/390, clair/sombre, captures regardées : la phrase entière,
« Au moins » dit une fois, « sur 2 de 3 » sous « Pourquoi ? », « — » sans bilan ; Réglages → Membres exclus, « Réintégrer » visible
renvoie SA portée). Build vert.

Panneau de l'extension (suite, même 5.779) : « Exclure » sur chaque OFFRE (Messages) et chaque FAVORI (Favoris), deux choix
(sur tous mes comptes / sur ce compte) + Annuler ; le panneau n'envoie que la clé de la ligne (offre `tx:oid`, favori `id`) et
SON choix — le fond (`exclureMembrePanneau`) retrouve le membre PAR IDENTITÉ : l'acheteur de la conversation de CETTE offre
encore en attente, ou le `user_id` du lien natif de la notification du favori (`destinataireDeFavori`, la même règle que les
lots) ; pas prouvé ⇒ rien n'est écrit, dit. La liste relue remplace le cache aussitôt. Paramètres → Membres exclus dans le
panneau (lue seulement sur SA page) avec « Réintégrer » (SA portée). Contrôles : `audit-exclusion-membre` E12 (vrai
background.js, 41 verts, `--prouve` 13/13), banc `scripts/bancs/panneau-mesure.cjs` (68 verts, 390/1512 clair/sombre, captures
regardées ; sans le bouton du favori ⇒ 8 rouges).

Limites dites :
- Le bilan ne compte que ce que la base connaît : un forfait Gratuit / Extension dont la base refuse `favoris_reponses_*`
  n'a que les envois de CE navigateur (l'app est floutée pour eux de toute façon).
- Leboncoin / Vestiaire : non concernés (l'exclusion porte sur les membres Vinted ; les exclus eBay existaient).

Gestes de Julien : installer l'extension 5.779.0 quand elle sera servie ; rien d'autre.
