# 24 déc. — « Lecture Vinted en panne » : le propriétaire prévenu, lui seul, vite

Branche `claude/alerte-proprio-24dec`, partie de `claude/fraicheur-403-24dec` (pas de PR ouverte par ce lot).

## Le besoin

Depuis `fraicheur-403` (`2026-12-24-fraicheur-403.md`), une vraie cassure « Vinted a changé une page » ne part plus en
notification chez les vendeurs (§2.7 : ils n'ont rien à faire). Celui qui corrige — le propriétaire de VRM (table de routes
signée de la config distante, nouvelle version de l'extension) — n'en savait rien avant le rapport du lendemain matin
(sonde des captures, matin et soir, une fois par jour).

## La source lue (vérifiée dans le code de l'extension)

`vinted-sync-extension/background.js`, 5.613 `autodiag` : `noterPanneLecture(cle, code, chemin)` compte chaque échec de
lecture ; au 3e en 24 h il entre dans le champ **`pl`** de la fiche du navigateur `ext_appareil_{id}` (publiée aussitôt) :
`{ c: clé, s: code, p: chemin ramené à sa forme (chiffres ⇒ {n}), n, d: 1re fois signalée (ms), at: dernier échec (ms), v }`.
Une lecture revenue retire l'entrée (`panneLectureRevenue` republie). Aucun n° de compte, aucun pseudo. Le vendeur = la
colonne `owner` de la fiche. Clés réelles : `commandes_liste_{sold,purchased}` (route actuelle, `/escrow-orders/…`),
`commandes_{sold,purchased}` (route morte `/api/v2/my_orders`), `boite` (`/api/v2/inbox`, ou code `geste`),
`lecture_{nom}` (couche des routes), `forme_{type}` (code `forme`).

Les compteurs `diag` (`lecture_commandes_nouvelle_ratee_*_404`, `forme_inconnue_*`…) disent la même chose mais par JOUR,
sans heure ni chemin : impossibles à regrouper sur une heure sans faux réveil (un 404 du matin, revenu à 9 h, sonnerait à
15 h). `pl` est leur résumé daté, écrit aux mêmes endroits : c'est lui qui est lu. Les `diag` restent jugés par la garde de
fraîcheur (par vendeur) et la sonde des captures (matin/soir).

## La règle (`api/_lib/lectures-panne.js`)

- Fenêtre d'1 h : seul un échec dont `at` a moins d'1 h compte (une fiche plus publiée vieillit seule).
- Codes retenus : `404`, `410`, `forme`. Écartés : 403/429/401/5xx (freins par compte, décision du 17 déc.), `geste` (un
  geste du vendeur), et la route morte abandonnée `/api/v2/my_orders` (même logique que fraicheur-403).
- Regroupé par clé · code · chemin ; **2 vendeurs différents** (colonne `owner` ; deux navigateurs du même vendeur = 1) ⇒ un incident.
- Une notification par incident : clé réservée dans le mémo `vrm_lectures_panne_dites` **du propriétaire** (comparer-et-échanger
  sur `rev`, `modifierCas`, comme `vrm_arret_dit`) AVANT l'envoi. L'incident reste tant qu'un vendeur au moins le voit ;
  plus personne ⇒ résolu, mémo nettoyé ; revenu ⇒ nouvel incident (`ouvertLe` neuf, nouvelle clé d'envoi).
- Texte (corps ≤ 90, règle de rédaction de `push.js`) : titre « Lecture Vinted en panne », corps
  « Ventes · 404 · 2 vendeurs · depuis 13 h 05 · …/api/v2/current-user/escrow-orders » (chemin raccourci par le début ;
  le chemin entier est dans l'Administration). Jamais un pseudo ni un n° de compte.
- Nuit (22 h – 8 h Paris, horloge `instantNotif`, `estNuitParis`) : `discret` (rangée dans la cloche, ne sonne pas) ; l'incident
  est réservé, il ne resonne pas au matin. Catégorie `signalement` (celle des alertes du propriétaire).
- « Pas su » : fiches illisibles ⇒ rien écrit ni envoyé (le mémo reste tel quel, jamais « résolu ») ; mémo illisible ou pas
  écrit ⇒ rien envoyé. Propriétaire inconnu ⇒ rien.

## Où ça tourne

`api/ship-reminders.js`, `?moment=sondes` (pg_cron `vrm-sondes`, toutes les 10 min ; bail de 4 min) : `alerteLecturesProprio`
après les sondes, sans changer le statut de la réponse (`lectures: { fait, raison, groupes, neufs }` en plus). Lecture
`app_data?id=like.ext_appareil_*&select=owner,id,at:data->>atMs,pl:data->pl` (projection, `fetchPaginated`, toutes les
pages, clé de service, tous les vendeurs). Envoi dans `contexteVendeur.run({ owner: propriétaire })`. Aucune fonction api/ de plus.

## L'Administration (onglet Fiabilité)

`api/_lib/admin-technique.js` : la même lecture (`lireTout`) et la même règle ; chaque lecture en panne chez 2 vendeurs
devient une rangée du bloc « Cassures à corriger (le vendeur n'est pas prévenu) » (`pannesSite`, `pannesLecture`) :
`vinted · commandes_liste_sold · 404 · /escrow-orders/…`, « N vendeurs · depuis le … ». Aucun changement d'écran ni de
texte. Une des deux lectures ratée (fraîcheur ou fiches) ⇒ le bloc entier « pas su ». Banc `admin-technique` : la fixture
porte des fiches `pl` (attendu : 3 rangées) — pas relancé ici (Playwright + build), à relancer au prochain train.

## Preuves

`node scripts/audit-alerte-proprio.cjs` : 32 ✅. Le VRAI passage (`_banc.alerteLecturesProprio` : `fetchPaginated` +
`modifierCas` + `sendPushToAll`) contre une fausse base PostgREST (forme réelle des fiches, projections, `Range`,
comparer-et-échanger), un téléphone par vendeur et un pour le propriétaire : 1 vendeur ⇒ rien ; 2 vendeurs ⇒ 1 push au
propriétaire, 0 aux vendeurs, rien écrit chez eux ; rejoué / 3e vendeur ⇒ pas de second push ; route morte, 403/429/401,
`geste` ⇒ rien ; fiches illisibles ⇒ rien, mémo intact ; mémo illisible / pas écrit ⇒ rien ; résolu ⇒ nettoyé, revenu ⇒
nouveau push ; échec > 1 h ⇒ rien ; deux navigateurs d'un vendeur ⇒ rien ; nuit ⇒ sans sonner ; forme ⇒ push ;
projections seules ; Administration (rangée, « pas su ») ; câblage.

- Arbre d'avant (`git archive origin/claude/fraicheur-403-24dec` + ce banc) : 18 ❌.
- `--prouve` : 14/14 mutations rouges.
- Voisins verts : `audit-garde-fraicheur` (72), `audit-arret-push`, `audit-fonctions-api`, `audit-sans-moderation`,
  `audit-admin-technique`, `audit-fiabilite`, `audit-sonde-captures`, `audit-sondes-relance`.

## Pas fait (exprès)

- 400 n'est pas retenu (la demande disait 404/410/forme) : la couche des routes de l'extension compte aussi un 400 comme
  « adresse changée » (`lecture_{nom}`). À ajouter à `CODES_CASSE` si une cassure en 400 passe un jour inaperçue.
- Aucune « résolution » poussée (« c'est reparti ») : le mémo se nettoie en silence.
