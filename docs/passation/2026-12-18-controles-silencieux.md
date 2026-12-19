# 18 déc. 2026 — Les contrôles internes ne sonnent plus (veille des chiffres, contrôle de nuit)

## Ce qui s'est passé
Le 18 déc. à 10 h 27, l'iPhone de Julien affiche une notification de VRM :
« Ton CA de juin 2026 est pas[sé de … à …] · Un mois passé ne devrait plus baisser : vérifie. Et 2 autres
chiffres à vérifier. » Julien : « encore un truc de débile, je viens de recevoir mon récap de mon chiffre
d'affaires de juin ».

## La chaîne qui envoyait la notification
1. La coque de l'app (`src/App.jsx`, relevé de la veille) appelle `noterReleveVeille` (`src/veilleLigne.js`)
   avec le CA publié par mois (`vinted_urssaf_mois`, la ligne que publie l'écran Ventes de CET appareil).
2. `src/veilleChiffres.js` compare au relevé du jour d'avant (`alertesDe`) : un mois passé qui perd ≥ 1 €
   ou ≥ 1 vente ⇒ une alerte rangée dans `vrm_veille_chiffres`.
3. Alerte neuve ⇒ l'app appelait `/api/push` action `veille` ⇒ `api/_lib/veille-chiffres.js`
   `notifierAlertesChiffres` ⇒ `sendPushToAll({ cat: 'veille' })` (famille « Rappels », allumée par défaut).
4. Filet : le cron du matin (`api/ship-reminders.js`) rappelait `notifierAlertesChiffres`, et aussi
   `notifierControle` (`api/_lib/controle-nuit.js`, « Tout va bien ? · à voir », même famille `veille`).
5. Et une carte ambre par alerte dans Ma journée (`src/VeilleJournee.jsx`, rendue par `src/ecrans/Comptabilite.jsx`).

Le « from VRM » sous le titre n'est PAS dans la charge de VRM : iOS l'écrit lui-même (en anglais) sous
toute notification d'une app web de l'écran d'accueil, avec le nom du manifeste (`public/manifest.json`
→ « VRM »). Déjà noté dans `public/sw.js` (15 nov.). Rien à corriger côté code.

## Pourquoi juin « baissait » (lecture seule de la vraie base, aucun chiffre ici : dépôt public)
Pas une perte de données. Le relevé du 18 déc. au matin venait d'un appareil dont l'écran Ventes n'avait
pas encore lu les prix des ventes du compte **Pro** (`src/vintedPro.js` `appliquerPrixPro`, `txns` pas lu) :
toutes les ventes de ce compte étaient « mises à part » avec la raison « ventes Pro pas lues (réessaie) »
(`nonComptees`), et la ligne publiée ne comptait plus que les autres comptes. La veille a comparé ce
total partiel au total complet de la veille au soir. Les ventes du compte Pro sont toujours en base
(lecture complète de la veille au soir). Le même aller-retour (total complet ↔ total sans le compte Pro)
se voit plusieurs fois dans l'historique des relevés (fin nov., 11 déc.) : la veille confondait
« pas encore lu » et « baissé ». Dès que l'écran relit les prix Pro, le total revient.

## Ce qui change
- `api/_lib/push.js` : `CATS_SILENCIEUSES = new Set(['veille'])` — `sendPushToAll` rend
  `coupe: 'controle-interne'` avant toute lecture (ni appareil, ni cloche) ; `pushCategorieActive('veille')` = faux ;
  `PUSH_DEFAUT.veille` = faux.
- `api/_lib/veille-chiffres.js` : `notifierAlertesChiffres` et la route `/api/push` action `veille` sont muettes
  (200, rien lu, rien écrit, rien envoyé — les anciennes apps l'appellent encore).
- `api/_lib/controle-nuit.js` : `notifierControle` muette. Le contrôle de nuit range toujours `vrm_controle_nuit`.
- `api/ship-reminders.js` : n'appelle plus aucun des deux notificateurs.
- `src/veilleLigne.js` : l'alerte est rangée, plus d'appel à `/api/push`.
- Ma journée ne rend plus `VeilleJournee` ; elle reste dans Réglages → « Tout va bien ? » (silencieuse).
- La DÉTECTION ne change pas (`src/veilleChiffres.js` intact, `audit-veille` vert).

## Preuves
- `scripts/audit-controles-silencieux.cjs` (exécute les vrais modules) : rouge sur l'arbre d'avant (9 rouges),
  vert après (13), `--prouve` 7/7 mutations qui rebranchent une notification attrapées.
- `audit-veille`, `audit-fiabilite-auto`, `audit-notifs-serveur-lot` alignés (« aucune notification »).
- Banc `scripts/bancs/veille.cjs` : A0/E0 (rien dans Ma journée), la carte jouée dans « Tout va bien ? ».

## Piste laissée (pas faite)
La veille pourrait ignorer un mois dont le nombre de ventes « mises à part » (`nonComptees`) a changé entre
les deux relevés : c'est exactement le faux positif de juin. Elle ne sonne plus, donc ce n'est plus urgent.
