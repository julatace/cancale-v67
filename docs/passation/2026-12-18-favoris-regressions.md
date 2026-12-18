# 18 déc. — Favoris Vinted : « on avait une extension qui marchait parfaitement » (extension 5.694.0)

Julien : « Pour les messages aux favoris sur Vinted, on avait une extension qui marchait parfaitement ; je ne sais pas ce que
tu as modifié mais ça ne marche plus comme avant. » Branche `claude/favoris-regressions-18dec`, partie de
`claude/extension-trio-18dec` (#2238, 5.693.0, pas encore fusionnée).

## La version de référence

Dernier « ça marche » dit par Julien : **5 déc. au soir**, « les envois aux favoris ont marché mais ça met que rien a été
envoyé » (`2026-12-05-reprise-orchestrateur.md` §5) ⇒ **5.549.0 / 5.550.0** (requêtes de la page « comme Vintex »). Puis sa
décision du 7 déc. « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire » ⇒ **5.568.0** (commit `194d3acd75`).
Son Chrome tourne encore en **5.635.0** (mesuré le 18 déc. à 13:28 UTC : `presence_1ce54e03…`).

## Mesuré dans sa base (lecture seule, compteurs)

- `actions_compte_3175765377_e7826bf7…` (5.635) : `arret: "deconnecte"` posé le 17 déc. à 20:31 UTC, **toujours posé le
  18 déc. à 13:28** ; `jour.n = 0` ; la série « 0 sur 4 », finie « arrêt ».
- `panel_diag_capture` (5.635) : `arret_deconnecte` 65, `arret_deconnecte_leve` 60 ; `favori_csrf_entete` 89,
  `favori_csrf_config` 4, `favori_csrf_meta` 0 (la page de Vinted n'a plus de balise meta) ; `favori_req_envoye` 30,
  `favori_offre_ok` 42 ; `favori_req_inquiry_200_existante` 1.

## Le chemin complet comparé (5.568 → 5.693), changement par changement

| changement | quand | voulu ? |
|---|---|---|
| `inquiries` 200 ⇒ « Déjà contacté », rien ne part (201 = neuve) | 5.583, 8 déc. | voulu (« fais comme Vintex », mesuré chez Vintex) |
| requêtes de la page par `XMLHttpRequest` (au lieu de `fetch`) | 5.583 | voulu (Vintex, `ty: xmlhttprequest`) |
| jeton : meta → config → en-tête du fond (avant : meta → en-tête → config) | 5.583 | voulu (403 ACCESS_DENIED du 8 déc.) ; sans effet chez lui (meta absente, en-tête utilisé 89 fois sur 93 dans les deux ordres) |
| corps du message sans `photo_temp_uuids` | 5.583 | voulu (« corps exact » de Vintex) |
| `dejaParCetteSerie` (registre `m` de CETTE série ⇒ « envoyé », pas « déjà contacté ») | 14 déc. | voulu (correctif) |
| « favori » de l'heure rendue quand rien ne part (`rendreSorte`) | 14 déc. | voulu (correctif) |
| lot à la place du message (`lotAuto`, mode auto seulement) | 15 déc. | voulu (sa demande) |
| écart auto 1–2 min, premier tout de suite | 15 déc. | voulu (sa demande) |
| refus passager de la file auto toujours repris | 14 déc. | voulu (correctif) |
| `vrm_attend` au lieu de `vinted_refus`/`vinted_robot` pour l'arrêt « déconnecté » et une porte de VRM | 5.690 | voulu (17 déc.) |
| arrêt `deconnecte` levé par une lecture normale de SA page (`leverArretSurLecture`) | 5.690 | voulu (17 déc., #2238) |

Plafonds (15 favoris/h, 50 actions/h, jour), rythme au hasard 20–60 s, compte de l'onglet, une requête à la fois, pause
403/429, arrêt au captcha, liste blanche `ECRITURES_FAVORI`, file serveur (`VERSION_FAVORIS_MIN` 5.561) : **inchangés**.

**Aucune régression du chemin nominal** : la même série de 5 favoris par les requêtes de la page (vrai `background.js`,
vraie file, faux Vinted de la forme mesurée) part jusqu'au bout, relue « envoyé », sur **5.550, 5.568, 5.635 et 5.693**
(`audit-favoris-serie-page` P1 vert sur les quatre).

## La cause restante (pas une régression : présente depuis 5.398, devenue fréquente)

Un **401** sur la demande (`inquiries`) — le jeton d'accès de la page a expiré pendant qu'elle dormait ; rien n'est créé.
Sur toutes les versions : l'arrêt `deconnecte` est posé ET la personne est rendue « Vinted a refusé » (perdue). Avant le 5.690,
l'arrêt ne tombait jamais (5.550/5.568/5.635 : série bloquée « vérification » pour toujours) ; avec le 5.690 il ne tombe qu'à
la prochaine lecture de SA page plus de 15 s après (s'il recharge) et la 1re personne reste perdue (« 4 envoyés · 1 pas
envoyé »).

**5.694.0** (`executerMessageFavori`) : un 401 sur la demande ⇒ l'onglet de travail rechargé UNE fois (`rechargerPageFavori`,
le même geste que pour un jeton absent depuis 5.459 ; la page de Vinted renouvelle sa session au chargement) et la demande
refaite UNE fois ; réussie ⇒ l'arrêt tombe (`leverDeconnecte`) et la série continue. Toujours 401 ⇒ `vrm_attend` (une attente :
la personne reste à servir), jamais « Vinted a refusé ». Jamais sur un frein (403/429/captcha).

## Preuves

- `scripts/audit-favoris-serie-page.cjs` (nouveau) : P1 série nominale ; P2 401 réparé par le rechargement (5 envoyés, aucun
  arrêt, un rechargement) ; P3 401 persistant (rien ne part, personne perdue, un seul rechargement, « VRM attend »), puis le
  VRAI `inject.js` capte une lecture 2xx de la page 20 s plus tard ⇒ l'arrêt tombe et la MÊME série finit (5 envoyés).
  Rouge sur 5.693 (8), 5.635/5.568/5.550 (11) ; vert sur 5.694 (21) ; `--prouve` : 4 mutations rouges.

## Geste de Julien

1. Installer **5.694.0** dans CHAQUE profil Chrome (son Chrome principal est encore en 5.635) : remplacer le dossier, ⟳.
2. Garder un onglet vinted.fr ouvert, connecté sur le compte qui envoie.
3. Lancer « Envoyer » ; si le robot dit « VRM attend : recharge ta page vinted.fr », recharger l'onglet — la série reprend seule.
