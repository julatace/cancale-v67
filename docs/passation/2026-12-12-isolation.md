# 12 déc. 2026 — Isolation entre vendeurs (base ET appareil)

Branche `claude/isolation-12dec`. Geste de Julien : aucun.

## 1. La base : `scripts/audit-isolation-base.cjs`

Une matrice adverse GÉNÉRIQUE, sur une base Postgres jetable montée avec TOUTES les migrations (016 posée et pas posée) :
deux vendeurs A et B, `anon`, un membre M de l'équipe de A (avec et sans l'en-tête `x-vrm-equipe`).

- I1 lectures : aucune ligne de A lisible par B, anon ou M hors liste blanche (81 tables) ;
- I2 écritures : insertion au nom de A, modification, suppression, upsert sur la clé de A, changement de propriétaire ;
- I3 fonctions : chaque fonction exécutable est appelée par B avec l'identité de A ; anon n'exécute aucune DEFINER hors liste revue ;
- I4 temps réel, I5 stockage, I6 RLS allumée partout.

Lancé par `lancer-audits.cjs` en CI (bloquant, ~100 s).

### Revue du 12 déc. : trois trous que l'audit laissait passer

1. **Les mutations n'étaient pas des trous.** `app_data` et `vinted_accounts` portent les politiques RESTRICTIVES de la 021
   (`owner = auth.uid()`) : une permissive `true` ajoutée seule n'ouvre RIEN. Les mutations retirent maintenant la restrictive
   puis ajoutent la permissive.
2. **Les tables typées n'étaient pas semées** (contraintes CHECK) : le catalogue lit les CHECK (`pg_get_constraintdef`),
   `valeur()` prend le premier littéral permis. 32 tables semées (29 avant).
3. **« insérer au nom de A » sur `app_data` heurtait la clé de A** (`id = 'main'`) : refusé pour doublon, compté comme
   « refusé ». Un id NEUF (`vrm_pirate_neuf`). Mesuré : avec la restrictive d'insertion retirée, l'audit restait vert.

Deux mutations corrigées par la mesure :
- « insertion au nom d'autrui » portée sur `app_data` : `vinted_accounts` refuse en plus toute insertion par le déclencheur
  `vrm_vinted_preuve` (« un compte Vinted se relie par vrm.center ») — défense en profondeur, mesurée ;
- « fonction exécutable par anon » : une fonction INVOKER qui rend 1 n'a que les droits d'anon, ce n'est pas un trou ;
  la mutation est une DEFINER qui compte `app_data`.

`node scripts/audit-isolation-base.cjs --prouve` : **15/15 mutations rouges** ; le code actuel vert (52).

**Reste non couvert (dit)** : 39 tables ne se laissent pas semer par la règle générique (clés étrangères, CHECK composés :
communauté, accompagnement, formulaires, partenaires, parrainage…). Pour elles, I1/I2 ne mesurent qu'une table vide.
`ISOLATION_DETAIL=1` affiche la raison de chaque semis raté ; `ISOLATION_TRACE=<table>` chaque écriture refusée.

## 2. L'appareil : ce qui restait de A après sa déconnexion

`wipeLocalData` (src/App.jsx) n'effaçait que les clés `vinted_`/`vrm_`/`cancale`. Restaient, au vendeur suivant du même navigateur :

- `reprise_appareil`, `reprise_masquee` (src/reprise.js, sans préfixe) ⇒ `CLES_COMPTE_HORS_PREFIXE` ;
- IndexedDB `vrm-studio` (photos du studio pas encore enregistrées, src/atelier/reprise.js) ;
- IndexedDB `vrm_couleurs_photos` (couleurs, clés = adresses des photos de A, src/indexCouleurs.js).

Les deux bases sont **supprimées** (`indexedDB.deleteDatabase`) dès l'appel, puis les modules vident leur mémoire
(`effacerPrises`, `oublierCouleurs`). La déconnexion recharge la page 300 ms après : une suppression demandée tout de suite
est menée à bout par le navigateur, un `import()` suivi d'une transaction peut être coupé. `indexCouleurs` lâche sa connexion
sur `versionchange` (comme `copieLignes`, `copieEcran`).

Restent exprès : `vrm-gestes` (gestes hors ligne PAS ENCORE ENVOYÉS, rangés par uid : la déconnexion ne les jette pas),
`vrm-session-onglets` (session de l'onglet), les préférences d'affichage (`KEEP_ON_SWITCH`).

### Preuves

- `scripts/audit-cles-appareil.cjs` (statique, en CI) : K1 chaque clé `localStorage` est préfixée, ou dans
  `CLES_COMPTE_HORS_PREFIXE`/`KEEP_ON_SWITCH` ; K2 chaque base IndexedDB a une fonction exportée appelée par `wipeLocalData`
  (exceptions nommées ci-dessus). `--prouve` : rouge sur origin/main (4), « reprise_masquee oubliée », « studio pas vidé »,
  « nouvelle base jamais vidée ».
- Banc `scripts/bancs/cloisonnement-onglet.cjs` (390 sombre, ~6 min, **hors CI** : trop long) : A pose les canaris (reprise,
  studio, couleurs), se déconnecte par le geste (« Me déconnecter quand même » quand des changements attendent : le faux
  serveur n'acquitte pas tout), B se connecte dans le MÊME onglet ; le banc liste tout ce qui reste (localStorage, chaque base
  IndexedDB clé par clé, Cache Storage) et juge : aucun canari, uid ou chaîne de A ; `reprise_*` de A partis ; aucune valeur
  riche de A identique (une valeur courte identique, `[]` ou `false`, est le défaut que B pose lui-même).
  - code d'avant (7e314266) : **rouge** (`reprise_appareil, reprise_masquee` ; `vrm-studio`, `vrm_couleurs_photos`) ;
  - code actuel : vert ; reste après B : IndexedDB `vrm-copies-ecrans`, `vrm_copies` (de B), `vrm-gestes` vide ; cache `vrm-shell-v6` ;
  - mutation « sans `deleteDatabase` » (l'`import()` gardé) : **vert** sur une machine calme — le chemin asynchrone finit
    souvent avant le rechargement ; le premier passage, machine chargée, avait laissé les deux bases. La suppression immédiate
    ferme cette course ; le banc ne sait pas la provoquer à coup sûr (dit, pas maquillé).
