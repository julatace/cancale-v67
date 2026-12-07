# 1er déc. 2026 — « Tous les avis reçus » : une notification à chaque avis laissé par un acheteur

Branche `claude/avis-recus`. Décision de Julien du 1er déc. (lot A) : être prévenu (notification + carte d'événement)
quand un acheteur laisse un avis REÇU — note, date, article par identité, une fois par avis ; réglable dans
Paramètres → Notifications ; aucune nouvelle lecture si possible. (Le refus du 11 oct. vise le rappel des évaluations à
LAISSER ; rien ici ne pousse à évaluer.)

## Ce qui existait (et sert tel quel)

- L'extension lit déjà la 1re page des avis du compte de l'onglet (`capterAvis`, 5.319 ; budget de LECTURE, une fois par
  24 h, `avisPropre` : id, note, date si Vinted la donne, texte, n° de transaction si présent — jamais la personne) et
  prévient le serveur après une écriture réussie (`/api/push { action:'avis', uid }`, 5.352) ; le cron du matin et du soir
  est le filet.
- Le serveur (`api/_lib/avis-negatif.js`) détecte les avis NEUFS par leur identifiant (1re lecture = ligne de base, jamais
  deux fois, comparer-et-échanger sur `vrm_avis_bas`) et sonnait seulement pour un avis ≤ seuil (1★…4★, défaut 3★),
  avec une carte dans Ma journée.

## Ce qui change

- `push_prefs.avisTous` — « Tous les avis reçus », **ALLUMÉ par défaut** (seul `false` l'éteint), rangée sous « Avis
  négatif » dans Paramètres → Notifications (`data-np-avis-tous`, textes `avisRecus.*` en 5 langues).
- Un avis neuf AU-DESSUS du seuil sonne aussi : « Avis 5★ reçu sur shop_x », corps « Laissé le 30 nov. » (seulement si
  Vinted a donné la date de l'avis — `jourDeLAvis`, jamais la date de lecture) puis « Touche pour voir la vente » (seulement
  si l'avis porte son n° de transaction — §5) sinon « Touche pour le lire sur Vinted » (profil des avis). Plusieurs : « 3
  nouveaux avis sur shop_x · Notes : 5★, 5★, 4★ ».
- Aucune carte dans Ma journée pour ces avis (ce n'est pas un geste à faire, §2.10) : l'événement est la notification
  rangée dans la cloche (centre de notifications, `push_journal`). La carte « Avis négatif » (≤ seuil) est inchangée.
- Un compte qui reçoit en même temps un avis bas et un avis haut : UNE notification (celle de l'avis bas, sa carte).
- « Une fois » : les identifiants sont retenus dans la MÊME écriture que la détection (avant l'envoi) ; rejouée par
  l'extension puis le cron, rien ne repart.
- Rien de nouveau n'est lu chez Vinted ; aucun texte d'avis ni pseudo dans la notification ni dans la mémoire.

## Leboncoin, Vestiaire, eBay

VRM ne lit pas régulièrement les avis reçus de ces sites (eBay : `GetFeedback` seulement sur un geste du CRM eBay ;
Leboncoin et Vestiaire : rien). Rien n'est promis pour eux ; les brancher demande une lecture neuve (décision à prendre).

## Preuves

- `scripts/audit-avis-negatif.cjs` étendu : R16–R19 (date lue, texte, allumé par défaut), T1–T11 (serveur sur fausse base :
  un 5★ ⇒ une notification ; sans transaction ⇒ Vinted ; aucune alerte/carte ; aucun texte ; rejouée ⇒ rien ; date et
  vente par identité ; éteint ⇒ rien ; bas + haut ⇒ une ; groupée ; famille coupée ; ligne de base), A7 (Réglages),
  6 mutations neuves rouges. Sur l'arbre d'avant (`git archive origin/main`) : 16 rouges. S10 porté sur la règle du
  seuil (`avisTous: false` dans ses préférences : il teste le seuil seul).
- Banc `scripts/bancs/avis-recus.cjs` (390 px tactile et 1512 px, clair et sombre) : allumé par défaut, 44 px, aucun
  débordement, éteindre écrit `avisTous:false` en gardant le reste de la ligne, rallumer retire le champ.

## ÉTAT À LA REPRISE

Voir la PR. Geste de Julien : aucun (allumé par défaut ; il l'éteint dans Paramètres → Notifications s'il trouve que ça
sonne trop). Ce qui reste supposé : la forme de la date d'un avis (`created_at` / `created_at_ts`) n'a jamais été vue chez
lui — sans elle, la notification ne dit simplement pas de date.
