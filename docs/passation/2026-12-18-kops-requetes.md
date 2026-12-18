# 18 déc. 2026 — Kops et V-Tools lus par REQUÊTES, plus aucun pilotage (ext. 5.702.0, `kopsrequetes`, `kopsmessages`)

Branche `claude/kops-capte-18dec`. Capacités : `kopsrequetes` (`tiersDireTotaux`), `kopsmessages` (`tiersRecevoirDiscussions`).

## Ce que Julien a dit
- « Sur Kops, je n'ai pas le logo de l'extension, même pas le robot […] il n'y a rien qui est capté. »
- « Il faut accepter dans Vinted et pas dans Kops que ça capte les données, c'est vraiment pas ouf. »
- « Ça prend le contrôle de l'ordi […] je préférais que ça fasse des requêtes. Les animations sont bien. »
- Photo : carte « Ajouté à VRM · Kops » (20 nouveaux, 1 mis à jour, 7 comptes, 27 écartés) pendant que le bandeau disait
  « étape 2/3 · 0 commande(s) lue(s) » et que la page Kops changeait d'onglet toute seule.
- « Dans les messages, je veux retrouver la partie Kops avec les différents comptes. » Même chose pour V-Tools.

## Pourquoi rien n'apparaissait (mesuré, base en lecture seule, 18 déc. ~14 h 46 UTC)
- Le droit de lire kops.gg (droit FACULTATIF de Chrome) n'était pas accordé dans ce navigateur (installation neuve,
  5.693). Sans lui, Chrome interdit tout script sur kops.gg : ni robot, ni capture. La demande était une notification
  unique (manquée) et une page cachée (`tiers.html`). Le droit a été donné à 14 h 46 ; aussitôt : 68 achats (tous
  avec n° de transaction), 7 comptes (tous avec identifiant Vinted).
- « 0 commande(s) lue(s) » : le PARCOURS (tiers-parcours.js, qui cliquait les onglets de Kops) comptait ses propres
  lignes d'écran, pas ce que la capture par réponses avait rangé — deux compteurs.
- « 27 écartés sans n° » : 26 venaient des rangées d'ÉCRAN que le parcours relisait alors que la réponse de l'API les
  avait déjà rangées avec leur n° ; 1 « pas un achat ». Corrigé : dès qu'une réponse a porté des achats, l'écran ne
  compte plus d'écartés.
- Statut : la plupart des achats avaient pour « statut » l'ÉTAT de l'article (« Très bon état »…). Corrigé
  (`ETAT_ARTICLE`, jamais un statut) ; codes de Kops ajoutés (`not_sent`, « Étiquette en attente / prête »,
  « Retourné à l'expéditeur »).
- Achats dans VRM : chaque achat porte le PSEUDO de son compte mais pas son identifiant ⇒ tous tombaient sous UN
  compte « import » (`_acc.vinted_user_id = 'import'`). L'identifiant est maintenant repris de la liste des comptes de
  LA MÊME ligne, par pseudo exact, seulement s'il est unique (mesuré : 7/7 reliés).

## Ce qui change
1. **Là où il est** : sur kops.gg / v-tools.com sans le droit, l'icône VRM porte « ! » et son clic ouvre la carte
   « Lire Kops dans VRM ? » (tiers.html refaite, v4) ; « Autoriser » appelle `chrome.permissions.request` dans SON
   geste. Le droit donné, les onglets de l'outil déjà ouverts reçoivent robot et lecture SANS recharger
   (`tiersInjecterOuverts`). La notification unique reste.
2. **Aucun pilotage** : `tiersLancer` refuse tout (`code: 'requetes'`), plus de relecture de fond par onglet, le script
   `vrm-tiers-parcours` n'est plus enregistré (désenregistré chez qui l'avait), un parcours resté « en marche » est
   arrêté et son onglet de fond refermé. Aucun clic, aucune navigation, aucun onglet ouvert.
3. **Lecture par requêtes** (tiers-forme.js, monde de la page) : la page fait ses requêtes ; quand une réponse dit
   `has_more` + `next_cursor`, la page SUIVANTE est demandée par la MÊME requête (GET, mêmes en-têtes que la page,
   domaine de l'outil, liste blanche `orders|inbox|accounts …/scroll`), avec le paramètre de curseur que la page
   utilise (`cursor`, mesuré). Une à la fois, 1,5 à 4 s au hasard, budget 60 par page ouverte, arrêt au premier refus
   (401/403/429) ; rafraîchissement toutes les 8 à 14 min (+20 au budget). Jamais un POST, jamais auth/refresh.
4. **Conversations** (`/api/buying/inbox/scroll`, forme mesurée) : id, compte d'achat, interlocuteur, aperçu (≤ 300,
   sans « @ »), non lu, date, photo, étape ⇒ `harvest_{compte VRM}_messages_tiers_{t3|t2}` (lire-fusionner-réécrire,
   lecture ratée ⇒ rien écrit, la plus fraîche gagne).
5. **Le robot dit les totaux** : « Lu dans Kops : 7 comptes · 60 conversations · 68 achats — dans VRM » (pas su = —),
   + les nouvelles conversations ; animations et carte « Ajouté à VRM » gardées.
6. **App** : Messages → groupe « Kops » (`src/kops/MessagesKops.jsx`, `src/kopsMessages.js`) : une pilule par compte,
   le plus récent d'abord, lecture projetée (`select=id,conversations:data->conversations,…`). Achats : chaque achat
   Kops sous SON compte (filtre « Comptes »).

## Bancs
- `audit-kops-capte` : I (badge + carte sur l'icône, robot injecté sans recharger, AUCUN onglet / navigation / réveil,
  vieux parcours arrêté) ; R (fausse page kops.gg, formes mesurées : pages suivantes par la même requête, curseur,
  budget, 401 arrête, aucun POST, 7 achats sur 3 pages, statut jamais l'état de l'article, 2 comptes de la liste, 4
  conversations par compte, totaux, lecture ratée ⇒ rien). Mutations 30/30.
- `audit-vtools-capte` : E (aucun onglet piloté, tour par outil) ; F (badge V-Tools, robot sans recharger, « Lu dans
  V-Tools » dit). Mutations 12/12.
- `audit-achats-outil-tiers` : 4 scripts, aucun parcours ; mutation « parcours qui clique remis ». 17/17.

## Geste de Julien
Installer l'extension 5.702.0 (remplacer le dossier, ⟳). Ouvrir kops.gg : si l'icône VRM porte « ! », la toucher puis
« Autoriser ». Le robot apparaît aussitôt ; naviguer normalement dans Achats et Messages de Kops suffit.

## Suite du 18 déc. — Kops et V-Tools dans l'APP (Achats, Messages)

Julien : « l'extension ne fait que capter, le robot dit ce qu'elle a capté ; dans les achats, un endroit Kops comme pour les
comptes Vinted, et quand tu sélectionnes Kops, tu choisis ses comptes ». Fait :
- **Achats** : Kops et V-Tools sont des choix de la rangée des sites (`ORDRE_CHOIX`, `src/filtrePlateforme.js`), avec leur
  nombre ; Kops choisi ⇒ la liste ne montre que ses achats (`siteAchatDe`, `src/ecrans/Comptabilite.jsx` ; `MorceauSite aussi`)
  et « Comptes » n'offre que les comptes Kops (`cleCompteAchatV` = `kops:{id}`). Au téléphone : « ⋯ » d'Achats (comme les autres sites).
  La pilule d'un outil dit son NOM (une initiale « V » se confondait avec Vinted).
- **Messages** : un groupe par outil (Kops, V-Tools), « Tous » ou un/plusieurs comptes ; à l'ordinateur sous le titre.
- Banc `scripts/bancs/achats-kops-comptes.cjs` (390 et 1512 sombre, base inventée) : 14/14.
