# 24 déc. 2026 — Le quota eBay de tout VRM (lot ebay-quota, branche `claude/ebay-quota-24dec`)

eBay ouvre aux clients. Le plafond d'appels d'eBay est celui de L'APPLICATION VRM, commun à tous les vendeurs. Avant ce
lot, seul un frein PAR VENDEUR existait, en mémoire de chaque instance (`api/_lib/ebay-appels.js`, 22 déc.) : personne ne
savait combien tout VRM avait consommé dans la journée.

## Les plafonds

- Table par défaut de la page « API Call Limits » d'eBay (`PLAFONDS_DOC`, `api/_lib/ebay-quota.js`) : Trading 5 000/jour,
  Browse 5 000, Taxonomy 5 000, Inventory 2 000 000, Fulfillment 100 000, Account 25 000, Finances 25 000, Marketing
  10 000… ⚠️ **NON MESURÉ** : developer.ebay.com n'était pas joignable depuis la session. Une API absente de la table vaut
  5 000 (le plus bas : on ne suppose jamais plus).
- **Le plafond réel** : Developer Analytics `getRateLimits` (`/developer/analytics/v1_beta/rate_limit/?api_context=…`,
  contextes `tradingapi`, `sell`, `buy`, `commerce`), jeton d'application, une lecture par heure au plus (cron `ebayauto`).
  Quand eBay répond, sa `limit` / `remaining` PRIME sur la table. Forme de la documentation, non mesurée.
- Le goulot attendu : **Trading** (publication, révision, messages, offres, veille) — 5 000 appels par jour pour TOUT VRM
  tant que l'« Application Growth Check » d'eBay n'est pas fait (geste de Julien chez eBay, s'il faut plus).

## Ce qui est fait

1. **Compteur** : chaque appel eBay qui PART (garde de `fetchAvecDelai`, après le frein du vendeur) est compté par jour UTC
   et par API dans le panier de l'instance ; chaque réponse note l'état de l'API (succès, panne d'affilée, 429). Le panier
   est versé dans **UNE ligne** `ebay_tokens_quota_app` du propriétaire NEUTRE (préfixe `ebay_tokens` : aucun navigateur ne
   la lit ni ne l'écrit — migrations 014/058 déjà en place) par comparer-et-échanger. **Aucune migration, aucune fonction
   `api/` en plus.** Lecture du compteur ratée ⇒ rien n'est écrit, le panier attend le versement suivant.
   Versements : début de chaque requête `api/ebay.js` (au plus toutes les 30 s par instance, 1,5 s d'attente au plus),
   début et fin des passages `ebayauto`, `ebayveille`, `alertes`.
   Les alertes d'achat et la recherche Browse passaient par `globalThis.fetch` : elles passent maintenant par
   `fetchAvecDelai` (comptées).
2. **Ralenti** : `passageAutoPermis` avant la veille eBay et les alertes d'achat. « proche » (≥ 70 % d'une API, analyse de
   capacité : la veille fait 2 appels Trading par compte et par passage, 5 000/jour atteints vers 26 comptes pas « en direct »)
   ⇒ plus de veille à 15 min, la veille horaire seule ; ≥ 80 % ⇒ une heure sur trois (premier quart d'heure des heures UTC
   multiples de 3) ; « épuisé » (≥ 98 %, ou un 429 d'eBay depuis moins
   d'une heure) ⇒ aucune relecture automatique ; « pas su » ⇒ rien n'est freiné. Les gestes du vendeur ne sont jamais
   freinés par ce module. La réponse du cron le dit (`ralenti`, `quota`).
3. **Dit** : `/api/sante` porte `ebay` ({ niveau, panne, pct, api, ralenti, apis }) — des pourcentages, jamais un volume ni
   un vendeur ; `null` = pas su. « Tout va bien ? » a une rangée « eBay : quota et en direct » (épuisé / panne ⇒ à voir,
   pas lu ⇒ « — », proche ⇒ relectures espacées, ok ⇒ « Quota eBay : N % ») avec l'état « en direct » lu dans SA ligne
   `ebay_direct` (aucun appel à eBay) ; le robot (règle `ebay-quota`, facultative) et la ligne de fraîcheur ne disent plus
   « Tout est à jour » au-dessus d'un quota épuisé ou d'une panne d'eBay.

## Rappel « Application Growth Check » (propriétaire seul)

`api/_lib/ebay-growth-check.js`, passage dans le cron `ebayauto` : 20 comptes eBay reliés (registres `ebay_comptes` actifs +
vendeurs au seul jeton) OU quota global ≥ 50 % trois jours d'affilée ⇒ ligne neutre `ebay_tokens_growth_check`, UNE
notification push au propriétaire (mémo `pousseA` écrit avant l'envoi), carte en tête de l'Administration
(`src/admin/RappelGrowthCheck.jsx`, montée pour `proprio === true` seulement) servie par
`/api/compte?mode=pilotage&quoi=growthcheck` (403 à tout autre compte avant toute lecture). Chemin donné :
developer.ebay.com → Application Keys → « Application Growth Check ». « C'est fait » pose `faitA` : plus jamais.
Audit : `node scripts/audit-ebay-growth-check.cjs` (17 verts ; `--prouve` 4/4 mutations rouges).

## Preuves

- `node scripts/audit-ebay-quota.cjs` : 42 verts, EXÉCUTE `fetchAvecDelai`, la garde, le VRAI `modifierDonnee` sur une
  fausse base à la vraie forme ; Q3 = lecture du compteur ratée ⇒ aucun POST/PATCH, panier intact.
  `--prouve` : 7/7 mutations rouges (lecture, compte, ralenti, cumul, tvb, fraicheur, robot) ; rouge sur l'arbre d'avant.
- `scripts/bancs/tout-va-bien-sondes.cjs` : scénario `ebay` (quota épuisé, en direct allumé) à 390 et 1512 px.
- Audits retouchés (documenté dans chacun) : `audit-ebay-route` (le compteur neutre n'est pas une lecture de jetons),
  `audit-sante-publique` (+ `ebay`), `audit-ebay-conseils` (+ la règle facultative).

## Restes

- L'app ouverte relit eBay sans dire si c'est un geste ou une relecture de fond : un drapeau `auto` dans le corps des
  relectures de fond permettrait de les ralentir aussi.
- Jour du compteur = jour UTC ; le jour d'eBay (Pacifique ?) n'est pas mesuré — `getRateLimits` (`reset`) le corrige.
