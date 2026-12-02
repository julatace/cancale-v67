# 1er déc. 2026 — « Personne n'a vu cette annonce depuis N jours → baisser à X € ? »

Branche `claude/baisse-notif`. Décision de Julien du 1er déc. (lot B) : une notification avec un bouton « Baisser » ;
X = la règle de baisse existante, JAMAIS sous le plancher (prix mini, sinon achat + 10 % ; ni l'un ni l'autre ⇒ pas de
proposition), la garde du prix, exécutée par l'extension dans ses plafonds après SON toucher, prix relu ; une proposition
au plus par paire et par période ; « Ne plus proposer pour cette paire ».

## La règle — `src/baisseProposee.js` (pure)

- « Personne ne l'a vue depuis N jours » = la règle « Plus vue depuis N j » (`src/plusVue.js`, réglage existant
  `vrm_plus_vue_jours`, défaut 5) sur les relevés quotidiens LUS (`vinted_suivi_{uid}`) : jamais sur un jour non lu.
- Annonce Vinted EN LIGNE (`<enligne-regle>`), compte qui vend (rôle « achats » exclu).
- Compte avec la baisse par règle ALLUMÉE ⇒ aucune proposition (l'extension baisse déjà seule).
- X = `baisseDue` (src/reglesAuto.js, la même arithmétique que l'extension) avec le % de SA règle de compte (5 · 10 · 15 %,
  défaut 5 %) : arrondi à l'euro inférieur, remonté au plancher (`gardePlancher` = prix mini, sinon achat + 10 %) ;
  sans plancher ⇒ rien ; déjà au plancher ⇒ rien. Puis `gardePrixRegle` (mode `auto`) : un prix bloqué n'est jamais proposé.
- Période = les jours de SA règle de compte (7 · 14 · 30, défaut 14). La proposition faite reste montrée (même X) tant que
  le prix n'a pas bougé ; le prix baissé (ou remonté) dans la période ⇒ plus rien jusqu'à la fin de la période.
- « Ne plus proposer » : `vrm_baisse_jamais` { vinted:compte:id: at } ; la période : `vrm_baisse_proposees`
  { cle: { at, prixC, vouluC } } — deux clés de `main` dans SYNC_KEYS (tous ses appareils). Identité = l'annonce (une
  republication crée une nouvelle annonce : elle peut être reproposée).

## L'écran — Annonces

- Carte « N baisses proposées » en tête (slot `enAttente` de la vue, aucune modification de src/natif/ecrans/Annonces.jsx) :
  une rangée par annonce (titre ou N°, « Personne ne l'a vue depuis N jours », `60 € → 57 €`), « Baisser à 57 € » et
  « Ne plus proposer » (`src/natif/ecrans/BaissesProposees.jsx`, textes `baisseProp.*` en 5 langues). 5 rangées au plus,
  « Et N autres ».
- « Baisser » : SA confirmation (avant → après, son plancher) puis `agirOuPanneau` → `envoyerGeste` (`distGeste: 'prix'`,
  la file « À distance » exécutée par l'extension qui a CE compte dans son onglet : compte de l'onglet, 45/h, réserve 5,
  prix relu avant/après, garde revérifiée). Porte fermée ⇒ le panneau de l'extension sur cette annonce (`page: 'prix'`).
  L'issue est dite (`issueTexteAgir`).

## La notification — `api/_lib/baisse-notif.js`, `/api/push` action `baisse`

- L'écran Annonces envoie les propositions NEUVES (identité, prix, X, jours, N°, période — jamais un titre) ; la période
  est ouverte côté app AVANT l'appel.
- Serveur : ALLUMÉE par défaut (seul `push_prefs.baisse === false` l'éteint — Paramètres → Notifications, rangée « Baisse
  proposée »), famille « Rappels » (`FAMILLE_DE.baisse`), mémo `vrm_baisse_dit` (une par annonce et par période, écrit
  AVANT l'envoi ; illisible ou pas écrit ⇒ rien), une notification par jour au plus (groupée), le toucher ouvre
  `?tab=annonces&site=vinted&cible=baisse`.
- ⚠️ Limite connue : les propositions sont calculées quand l'écran Annonces lit ses relevés (comme « S'essouffle ») ; la
  notification part alors (utile d'un appareil à l'autre). Un calcul côté serveur (cron) demanderait de lire relevés,
  dressings et fiches au serveur : pas fait ici.

## Ce qui n'est PAS fait / pas touché

- L'extension n'est PAS modifiée : « Baisser » utilise la file existante (`cmd_dist_*` / `baisserPrixVinted`).
- Leboncoin / Vestiaire : pas de relevés de vues ⇒ rien n'est proposé.

## Preuves

- `scripts/audit-baisse-proposee.cjs` : R1–R19 (règle), S1–S13 (serveur sur fausse base), A1–A7 (branchements),
  12 mutations rouges. Sur l'arbre d'avant : rouge (les fichiers n'existent pas).
- Banc `scripts/bancs/baisse-proposee.cjs` (outils/baisse-proposee, esbuild) : 390 tactile / 1512, clair / sombre — la carte
  montre les propositions de la règle (6 annonces au même titre : 3 proposées), 57 € et 44 € (prix mini), rien sans toucher,
  les deux gestes sur CETTE annonce, cibles 44, contrastes, ni rouge ni orange, aucun débordement.

## ÉTAT À LA REPRISE

Voir la PR. Geste de Julien : aucun (allumée par défaut ; il règle le % et la période par compte dans la règle de baisse
existante, et la durée « plus vue » dans Annonces). À mesurer chez lui : que les relevés `vinted_suivi_{uid}` existent
(extension ≥ 5.429) — sans eux, aucune proposition (jamais devinée).
