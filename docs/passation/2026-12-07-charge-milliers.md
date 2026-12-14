# 7 déc. 2026 — Charge à 2 000 et 5 000 vendeurs (« charge-milliers »)

But : savoir si VRM tient des milliers de vendeurs, chacun GROS, sans toucher la production ;
corriger les goulots ; laisser un banc rejouable qui rougit si une régression revient.

## Méthode

- **Rien en production** : mesures de la vraie base en LECTURE seule (index, `EXPLAIN`, forme du
  marqueur des adresses) ; tout le reste sur une fausse base locale, données INVENTÉES.
- `scripts/charge/_gabarit-milliers.cjs` : un gros vendeur = 3 000 ventes, 2 000 achats,
  3 000 annonces, avec leurs e-mails (vente, bordereau, finalisation, suivi de colis ; états de suivi
  répartis comme la production, agrégat lu le 7 déc.) — ~20 700 lignes, ~60 Mo. Partagé par tous les
  vendeurs (copie à l'écriture).
- `scripts/charge/_faux-postgrest.cjs` : un balayage global (clé de service, sans `owner=eq.`) ne
  matérialise plus N × 20 000 lignes — la page demandée, le total compté, même ordre et mêmes filtres
  (`lireGlobalFenetre`) ; la table `email_adresses` (migration 055) est servie.
- `scripts/charge/_routes.cjs` : `semer(B, { table: true })` remplit la table et pose le marqueur
  EXACTEMENT comme la migration 055 l'écrit (`{ version: 1, depuis }`, aucun `pret`) ; une nouvelle
  base dans le même processus rebranche `fetch` (sinon elle ne reçoit rien et un seuil « au plus »
  passe sur zéro — le banc vérifie aussi que chaque passage a bien été servi).

## Mesures (gros vendeur ; avant = 640285fe6)

| quoi | avant | après |
|---|---|---|
| cron du matin, par vendeur | 506 req · 29,1 Mo | **378 req · 17,7 Mo** (dont ~5,3 Mo de PDF rattrapés une fois) |
| cron du soir, par vendeur | 115 req · 4,9 Mo | inchangé |
| widget, par rafraîchissement | 40 req · 1,8 Mo | **37 req · 1,6 Mo** |
| ranger un e-mail, 2 000 vendeurs | 25 req · 740 Ko | **18 req · 6 Ko** |
| ranger un e-mail, 5 000 vendeurs | 37 req · 1,8 Mo | **18 req · 6 Ko** |
| soir à l'heure / réveil, 5 000 | 4 / 6 req par vendeur, 239 Ko globaux | inchangé (≈ 78 s / 116 s projetés) |
| groupes, colis, factures, alertes, eBay, sondes | ≤ 18 req globales, ~0 Ko | inchangé |

Projection (hypothèses en tête du banc : 30 ms par requête, 8 vendeurs en parallèle, widget 48 fois
par jour, 30 e-mails par jour) : **égress ~172 → ~97 Mo par GROS vendeur et par jour**. Le widget
(48 × 1,6 Mo) en fait les trois quarts, puis le matin. Un vendeur réel est bien plus petit (la base de
Julien : quelques centaines de ventes) ; ces chiffres sont un plafond.

Extension au repos (`scripts/mesure-charge-extension.cjs`) : 232 requêtes Supabase/h, 41,7 Ko/h reçus,
16 écritures POST/h ; 16 appels/h à `vrm.center/api/…favoris` (le pilote des favoris relit toutes les
2–5 min tant que VRM ne répond pas). À 5 000 extensions ≈ 58 M d'invocations par mois : au-dessus du
quota Hobby de Vercel — à traiter (lot suivant, voir « Reste »).

## Corrections

1. **E-mails entrants : le registre indexé n'était JAMAIS lu en production.** La migration 055 écrit
   le marqueur `email_adresses_pret` = `{version: 1, depuis}` ; la route exigeait en plus
   `pret: 'true'`, que rien n'écrit (lu en production le 7 déc. : clés `depuis`, `version`). Chaque
   e-mail relisait donc le registre de TOUS les vendeurs (O(N)). La table, elle, est complète (16/16
   adresses, 0 manquante, lu le 7 déc.). `api/email-inbound.js` accepte le marqueur à la bonne version,
   `pret` absent ou `'true'` ; un `pret` posé et différent garde l'ancienne lecture.
   `scripts/audit-registre-indexe.cjs` servait le `pret: 'true'` fictif : il sert maintenant la vraie
   forme (+ F2c, `pret: false`). Rouge sur 640285fe6 (R2, R3, F3), vert après.
2. **Cron du matin : lectures communes par vendeur.** Plusieurs modules relisaient les mêmes familles
   (`orders_sold`, `email_track`, bordereaux…). `api/_lib/fetch-delai.js` : `lectureCommune` (mémo
   par vendeur, dans `contexteVendeur`, copie rendue) et invalidation par écriture (`app_data` : par
   identifiants écrits ; autre table : ses clés ; RPC en lecture seule ignorées ; RPC de purge des PDF
   par son `p_id` ; inconnu ⇒ tout oublié ; erreurs et `null` jamais gardés). `api/ship-reminders.js`
   passe par elle pour toute lecture `owner=eq.` ; les deux lectures de `orders_sold`
   (`purge-bordereaux`, `prix-achat-demande`) ont la même projection. Mutation (mémo retiré) ⇒ rouge.
3. **Widget : les ventes par e-mail du MOIS seulement** (`reqVentesEmailWidget`, borne au 1er du mois
   − 2 j, dates pas ISO toujours lues) — il n'en compte que le mois courant.

## Index (lecture seule)

`app_data_pkey (owner, id)`, `owner`, `(owner, id text_pattern_ops)`, `id text_pattern_ops`,
`vrm_famille(id)` + `meta->>…`, GIN eBay ; `email_adresses (adresse, owner)` + `owner`. `EXPLAIN` des
lectures par vendeur : index `owner` / `(owner,id)` puis filtre. **Aucun index manquant, aucune
migration.**

## Le banc

`node scripts/charge/banc-milliers.cjs` (≈ 75 s, 3 Go) : A = 6 gros vendeurs (matin, soir, widget) ;
B = 2 000 puis 5 000 vendeurs (balayages + e-mail) ; C = projections. En CI :
`scripts/audit-charge-milliers.cjs` (palier 2 000). Sur 640285fe6 : **7 rouges** (matin Ko et req,
widget Ko, e-mail Ko à 2 000 et 5 000, req à 5 000, stabilité). Après : 108 verts.

## Reste

- **Widget** : relit toute l'histoire des suivis (`email_track` ~820 Ko), des bordereaux (~590 Ko) et
  des finalisations (~155 Ko) pour la PREMIÈRE preuve de départ — la borner exige une preuve
  d'équivalence (règle « la plus ancienne preuve »), pas faite ici.
- **Matin** à 5 000 gros vendeurs : ~11 s de requêtes chacun ⇒ ~1 700 vendeurs par jour au rythme
  actuel (10 passages de 240 s) : au-delà, un vendeur n'est plus vu chaque jour.
- **Pilote des favoris** de l'extension : 16 appels/h à vrm.center même au repos.
- Démarrage de l'app avec beaucoup de données : voir `2026-12-05-echelle-client.md` (pas remesuré).
