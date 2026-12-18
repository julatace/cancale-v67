# 17 déc. 2026 — iPhone (Orion) : « — annonces » et « Vinted a modéré ce compte : regarde » (ext. 5.691.0)

Julien, iPhone, Orion, vinted.fr, extension 5.676 : le robot dit « Vinted a modéré ce compte : regarde », le petit
panneau « Mis à jour à 20:49 — annonces · 20 ventes · 0 bordereaux ». Branche `claude/orion-annonces-17dec`, posée sur
le train `claude/train-17dec` (5.684, qui porte déjà `ALERTE_MODERATION = false` et la levée de l'arrêt au démarrage).

## Mesuré avant de coder (lecture seule)

La ligne `ext_appareil_…` de SON iPhone (paquet `orion`, 5.676.0), diagnostic du 17 déc. :

| compteur | valeur | ce que ça dit |
|---|---|---|
| `lecture_relais_pret` | 8 | la page répondait (le relais n'était pas gelé par iOS) |
| `lecture_profil_echec_relais` | 3 | `/users/current` par le relais : rien |
| `lecture_dressing_echec_0_relais` | 3 | le dressing : rien, « statut 0 » |
| `lecture_commandes_essai_sold_0`, `…_nouvelle_ratee_sold_0` | 2, 1 | les commandes : rien, « statut 0 » |

Les 20 ventes venaient de la capture en passant (la page « Mes ventes »). Aucun `moisson_plafond_heure` ce jour-là. La
présence de cet iPhone : journal du robot = « envoyé : 20 ventes » seulement, aucune annonce.

## Causes

1. **Le relais envoyait le jeton du FOND.** Sur Chrome, la fonction injectée (monde MAIN) lit le jeton CSRF que la
   page tient maintenant (5.583, après le 403 ACCESS_DENIED du 8 déc. causé par un jeton d'une session d'avant). Sur
   Orion, la même fonction tourne dans le fond et chaque requête passe par `inject.js` (relais) : `x-csrf-token` était
   celui gardé par le fond (`lastCsrfByDomain`), jamais celui de la page. Pire : la fonction lisait `document`… celui
   de la page de FOND d'Orion.
2. **Un refus de Vinted se lisait « page muette ».** Après un 403/429 (`frein`), la requête suivante remettait
   `dernierStatut` à 0 : le dressing notait `…_echec_0_relais` — on ne pouvait pas voir le refus.
3. **La modération** : le train (5.684) ne pose plus d'arrêt et lève celui d'avant au démarrage, mais les faits
   « moderation » déjà rangés dans le journal du robot (`vrmRobotJournal`, 48 h) restaient relus (liste, « à dire »,
   présence de l'app), et un lecteur de `vrmCaptcha` pouvait voir l'arrêt avant sa levée.
4. **La phrase coupée** : `rj.m_moderation` = « Vinted a modéré ce compte : regarde » — le texte lui-même s'arrêtait
   sur le verbe (aucune coupe CSS : la bulle n'a ni ellipse ni ligne bornée).

## Correctifs (5.691.0)

- `inject.js` `<relais-jeton-regle>` : le relais pose le jeton de la PAGE (meta `csrf-token`, puis sa config
  `CSRF_TOKEN`, puis le dernier que ses requêtes ont envoyé) ; aucun ⇒ celui du fond, comme avant.
- `background.js` `pageActiveFetch` : par le relais, `document` (celui du fond) n'est plus lu ; après un frein, la
  requête suivante dit le statut du frein (`lecture_dressing_echec_403_relais`), jamais 0.
- `lireLocal('vrmCaptcha')` ne rend plus un arrêt « moderation » (modération retirée) ; `lireJournalRobot` filtre les
  faits « moderation » ; `leverArretsModeration` les retire aussi du journal rangé (`journal_moderation_retire`).
- `src/i18n/langues/*/robotJournal.js` `rj.m_moderation` : phrase entière (« … : regarde tes annonces sur vinted.fr »),
  recopiée dans le fond par `scripts/recopier-gardes-extension.cjs`.

« Pas su » reste honnête : si la page n'a aucun jeton et que Vinted refuse, rien n'est rangé et le refus est noté
avec son statut ; le petit panneau garde « — ».

## Preuve

`node scripts/audit-orion-relais-moderation.cjs` — le vrai `background.js` (vm, paquet Orion) ET le vrai `inject.js`
dans un vrai Chromium (page vinted.fr servie au banc ; Vinted refuse 403 tout jeton autre que celui de la page).
`--src <ancien background.js>` (l'`inject.js` voisin est pris) : rouge sur le train d'avant.

## Geste de Julien

Installer 5.691.0 sur l'iPhone (`VRM-Orion-dossier.zip`), puis ouvrir vinted.fr une fois.
