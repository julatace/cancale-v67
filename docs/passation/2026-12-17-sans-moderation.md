# 17 déc. 2026 — l'alerte « Vinted a modéré ce compte » retirée (ext. 5.683.0)

**Julien, mot pour mot** : « Arrête la modération ça me soule c'est quoi ça ». L'alerte avait signalé à tort un de ses
comptes et arrêté le robot. Sa décision : la fonction est **éteinte**.

## Ce qui change
- `ALERTE_MODERATION = false` dans le bloc `<moderation-regle>` (`src/moderationVinted.js`), recopié dans
  `vinted-sync-extension/background.js` par `node scripts/audit-alerte-moderation.cjs --recopie` (jamais à la main).
- Extension : `guetterDressing` ne compare plus rien, `noterCompteModeration` ne range aucun événement, `rangerModeration`
  n'envoie ni notification ni arrêt, `poserArret(…, 'moderation')` ne pose rien, `signalerModeration` n'appelle plus
  `/api/push`, la carte de l'Accueil du panneau (`moderationCarte`) est vide, la note du compte ne compte plus de
  « masquée par Vinted ». **Au démarrage**, `leverArretsModeration` lève tout arrêt « moderation » déjà posé (aucun
  « Reprendre » à toucher) ; les arrêts captcha et déconnexion restent.
- Serveur : `notifierModeration` (`api/_lib/moderation-notif.js`, appelé par `/api/push` et le cron) ne lit ni n'envoie rien.
- App : `AlerteModeration` rend `null` sans rien lire ; la santé du compte (`src/santeComptes.js`) ne lit plus la ligne de
  modération (le profil « compte fermé » reste dit).

## Ce qui ne change pas (vérifié)
- Une annonce `is_hidden` reste l'état discret « masquée par Vinted », comptée chez lui (`<masquees-regle>`).
- Captcha, pause 403/429, prudence, garde, frein de 24 h posé par un refus « restricted » ou un compte fermé : inchangés.
- La mécanique de la modération reste dans le code, dormante ; `audit-alerte-moderation`, `audit-ext-5428`, `audit-ext-5438`
  la jugent sur une copie où le drapeau est remis à vrai (`scripts/_moderation-dormante.cjs`).

## Preuves
- `node scripts/audit-sans-moderation.cjs` : 28 contrôles (le vrai `background.js` dans un vm, la vraie route `/api/push`,
  la santé du compte, la règle `<masquees-regle>` exécutée). `--prouve` : drapeau remis à vrai ⇒ rouge (14), levée au
  démarrage retirée ⇒ rouge, `background.js` d'origin/main ⇒ rouge (12). Gardes serveur et santé retirées à la main ⇒ rouge.
- Audits mis à la nouvelle décision : `audit-discretion` (plus d'arrêt « moderation »), `audit-ext-5438` C5,
  `audit-sante-comptes` (un « limité » ne fait plus « à surveiller »).
- Bancs de rendu de la carte (`alerte-moderation`, `moderation-carte`, `disparue-republiee`, `panneau-5428/5438`) : hors CI,
  ils rapportent désormais une carte absente — c'est la décision.

## Avec #2197 (claude/moderation-ventes-17dec)
#2197 change la règle « disparue » (jamais jugée avant la relecture des ventes) dans le même bloc. Les deux se composent :
avec le drapeau faux, aucune « disparue » n'est rangée ; si Julien rallume un jour l'alerte, la règle de #2197 s'appliquera.
À la fusion, garder les deux changements du bloc puis `--recopie`.

## Geste de Julien
Installer l'extension 5.683.0 (remplacer le dossier, ⟳). Rien d'autre.
