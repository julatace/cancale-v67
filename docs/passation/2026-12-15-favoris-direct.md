# 15 déc. 2026 · Favoris auto : le premier message tout de suite, puis 1 à 2 min (ext. 5.653.0)

Branche `claude/favoris-direct-15dec`. Suite de `2026-12-15-favoris-auto-lots.md` (5.651.0).

## La demande (Julien, mot pour mot)

- « Pk 25 mins fait direct » : le robot disait « Le premier part dans 25 min » (l'attente après le favori était
  tirée entre 10 et 60 min, `attenteMin`/`attenteMax`).
- « Fait 1 a 2 mins » : l'écart entre deux messages automatiques passe de 3–12 min à **1 à 2 min**, au hasard,
  jamais deux fois le même.

## Ce qui change

| quoi | avant | maintenant | où |
|---|---|---|---|
| attente avant le 1er message d'un favori | 10 à 60 min (réglages `attenteMin`/`attenteMax`) | **20 à 60 s**, à la seconde, au hasard, déterministe sur le favori, + le temps d'écriture de l'extension | `AUTO_PREMIER_MS`, `attenteFavoriMs` (`src/favorisAuto.js`) |
| écart entre deux messages auto | 3 à 12 min | **1 à 2 min**, à la seconde, au hasard, jamais deux fois de suite le même | `AUTO_ECART_MS`, `ecartAutoMs(graine, precedent)` ; la file garde `g.dernierEcartAuto` (`api/_lib/favoris-file.js`) |
| robot (page, panneau, app) | « Tu as 4 nouveaux favoris. Le premier part dans 25 min, puis un toutes les 3 à 12 min. » | « Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min. » (1 favori : « Je l’envoie maintenant. ») | `rfPhrases(serie, maintenant)` : le premier prévu d'ici un écart (`RF_MAINTENANT_MS`, 2 min) ⇒ `annonce_maintenant` ; plus tard (écart en cours) ⇒ « dans N min » ; pas su ⇒ « — » |
| panneau → Messages aux favoris | « Envoi automatique · 3 à 12 min, au hasard » ; « Pourquoi ? » : « Traiter un favori après : 10 à 60 min » | « Envoi automatique · 1 à 2 min, au hasard » ; « Pourquoi ? » : « Premier message : 20 à 60 s après le favori » | `vrm-badge.js` (`favAgent6.ecart`, `favAgent6.premier` = `RF_ECART_MIN`, `RF_PREMIER_S` recopiés) |
| confirmation d'allumage | « … avec 3 à 12 min au hasard entre deux » | « … : le premier part tout de suite, puis 1 à 2 min au hasard entre deux » | `afv_conf`, 5 langues |

Les réglages `attenteMin`/`attenteMax` déjà posés restent lus et validés (aucune donnée réécrite) ; ils ne décident
plus de rien.

## Ce qui ne change pas (vérifié)

Garde du compte de l'onglet, favoris par heure (réglage, 15 au plus), 50 actions/heure, plafond du jour et montée
progressive, une requête à la fois, pause 403/429, arrêt au captcha, prudence, un message par favori et par personne
(30 jours), « Regrouper en un lot ». Le plafond de l'heure atteint (≈ 15 messages en 15 à 30 min au nouveau rythme),
l'agent attend : le robot dit « Limite de l’heure atteinte. Je reprends seul à HH:MM. » (code `quota`, inchangé).

**Lot et délai court** : deux favoris d'une même personne vus dans la MÊME lecture ⇒ un seul message posé (le serveur
n'en pose qu'un à la fois, `occupe` tant qu'il est en vol) ; l'extension relit les favoris de la personne et propose
le lot (L1) ; après lui, le 2ᵉ favori n'est plus « à venir » (contactée). Un favori de la même personne arrivé APRÈS
le message n'est pas relancé (30 jours) : avec 20 à 60 s, on n'attend plus qu'elle en aime d'autres.

## Preuves

- `scripts/audit-favoris-auto-lots.cjs` : 59 contrôles (S15–S20, R1f–R1h nouveaux), 26 mutations toutes rouges
  (`premier-10-60-min`, `ecart-3-12-min`, `ecart-repete`, `ecart-precedent-ignore`, `ecart-precedent-oublie`,
  `robot-jamais-maintenant`, `serveur-deux-messages-meme-lecture` nouvelles). Sur le code d'avant (273f28d4) :
  10 rouges (S15–S20, R1, R1b, R1f, R1g).
- `scripts/audit-favoris-agent.cjs` : A1 mesure 1 à 2 min sur le vrai `piloteFavorisTick` ; mutation `ecart-3-12`
  nouvelle ; `sans-captcha` et `eteint-ignore` repointées (elles visaient des lignes réécrites en 5.651, introuvables).
- `scripts/bancs/favoris-robot-lots.cjs` : F1 attend la phrase « maintenant » exacte ; P1 « 1 à 2 min » et
  « Premier message : 20 à 60 s après le favori ». Captures 390/1512, clair/sombre.
