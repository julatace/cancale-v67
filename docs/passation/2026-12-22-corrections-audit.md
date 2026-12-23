# 22 déc. 2026 — Corrections de l'audit complet (branche `claude/corrections-audit-22dec`)

Suite de `2026-12-22-audit-complet.md` (branche `claude/audit-complet-22dec`). Julien : « je veux que tu améliores tout ».
Seuls les points de l'audit qu'AUCUN chantier en cours ne prenait (Stripe, offres, Administration, parrainage, IA,
publication, filigrane, bordereaux, retraits, guides, hors ligne, Stock, recherche, accessibilité et parcours d'un
inconnu ont leur branche). Rien n'a été écrit dans la base de production ; aucune migration appliquée.

## 1. Limites ajoutées côté serveur (actives dès la fusion, rien de visible pour un usage normal)

| quoi | où | limite |
|---|---|---|
| Taille d'une ligne `app_data` écrite par le serveur | `api/_lib/fetch-delai.js` (`ligneAppDataTropGrosse`, au seul `fetch` du serveur) | 20 Mo de `data` par ligne (la plus grosse mesurée le 18 déc. : 3,47 Mo). Au-delà : rien n'est envoyé, réponse 413 `PT413` + une phrase en français (la même que celle du brouillon de la base). Un corps sous le plafond n'est jamais relu. |
| Photo d'une annonce relue pour la page (`mode=photo`) | `api/compte.js`, `api/_lib/debit-vendeur.js` (`photo`) | 120 par minute, 1 500 par heure, par vendeur. Une photo refusée est comptée « pas lue » par la recherche par photo. |

Contrôle : `scripts/audit-anti-abus.cjs` (F1-F2, T1-T5) — vert ici, **4 rouges sur `origin/main`**,
`--prouve` : toutes les mutations rouges (débit retiré, débit élargi, plafond retiré, plafond jugé sur le corps entier,
plafond relevé).

## 2. Le brouillon de la base : `supabase/brouillons/071-anti-abus.sql` (ex-062, NON appliqué)

Renuméroté : 062 est pris par une migration appliquée (`062-usage-pilotage.sql`), 064-067 par les trains, 068-070 par
d'autres brouillons. Contenu inchangé (plafond par ligne 20 Mo = celui du serveur, T5 le vérifie). `audit-anti-abus-base`
10/10 sur PostgreSQL jetable. Pas à pas pour Julien : `2026-12-18-anti-abus.md` §5 (remplacer 062 par 071).

## 3. Racine du dépôt propre (audit C4)

`dbg.png` (capture vide) et `.colisprobe.cjs` (essai ponctuel) retirés. `scripts/audit-racine-propre.cjs` : aucune image
ni fichier de travail à la racine (`achat_qr.png` permis, traité à part) — rouge sur `origin/main`, 2/2 mutations.

## 4. `/api/sante` : les e-mails n'ont plus qu'UNE règle

Relevé en production le 22 déc. vers 15 h 30 (lecture seule) : `etat.emails` = « panne » pendant que
`statut.composants.emails` disait encore « ok · reçu récemment ». La base disait : le collecteur passe chaque minute mais
chaque passage finit en échec depuis 15 h 09 (dernier succès 15 h 08, dernier e-mail rangé 15 h 09). **La panne était
vraie** ; `statut` était la sonde de 15 h 23, rangée avant que les échecs n'atteignent 15 min, et `/api/sante` ne relançait
une sonde qu'au-delà de 15 min. Deux règles (collecteur seul d'un côté, clé + collecteur + silence de l'autre) et deux
moments.

- `api/_lib/etat-public.js` : `regleEmails` (clé ⇒ collecteur ⇒ silence ⇒ collecteur qui passe sans échec ⇒ sinon pas su)
  et `emailsUniques` ; `api/_lib/statut-sondes.js` (la sonde) l'applique, sans règle à elle.
- `api/compte.js` (`sante`) : la règle appliquée au collecteur relu à l'instant et au silence de la dernière sonde ; si la
  sonde rangée ne dit plus la même chose, elle est relancée (dès 1 min, au plus une fois par 2 min et par instance) et, en
  attendant, `etat.emails` ET `statut.composants.emails` disent la règle à jour. Le bandeau de l'app (`statut`) et « Tout
  va bien » / la page /etat (`etat`) ne peuvent plus se contredire.
- `scripts/audit-emails-regle-unique.cjs` (U1-U7) : vert ici, **6 rouges sur `origin/main`**, 5/5 mutations.
  `audit-sondes-relance` : sa fausse base servie à la vraie forme (clé de réception posée, e-mails « reçu récemment »).
- La cause des échecs du collecteur : un e-mail sans signature Gmail rejoué chaque minute, réparée par la PR #2399
  (`claude/collecteur-erreur-22dec`, ouverte). **Cette branche a fusionné #2399** (reprise du 22 déc. soir) : les deux
  touchaient `etat-public.js` et `statut-sondes.js`. Résolution : `reessai` (un message rejoué, les autres rangés) entre
  dans LA règle — `regleEmails` le traite comme un collecteur qui passe (le silence juge) et le porte (`reessai: true`),
  la sonde (`sonder`, avec `dernierRange`) et la route (`sonderEtat`, une requête de plus seulement si « panne ») le
  calculent pareil ; `jamais-vu` gardé comme raison de silence. U8 + mutation « reessai vaut panne » dans
  `audit-emails-regle-unique` (9/9, 6/6 mutations). Fusionner #2399 avant ou après cette branche ne change rien.

## 5. Ce qui reste (voir le rapport de la session)

Questions à Julien (B5, B6, B16, B17, C5, C6), numéros de migration des trains (A10, au moment du train), visuels B12-B14
(chantier design en cours), poids de l'app (C1), relecture des 1 300 images de `docs/` (C3).
