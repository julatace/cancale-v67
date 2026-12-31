# 31 déc. — L'app et l'extension ouvertes ensemble : ce que ça coûte en données

Julien : « il faut bien faire attention que ça ne gaspille pas trop de données, le fait d'avoir à la fois l'extension
et l'application qui affichent les données ». Branche `claude/v18-donnees-31dec`.

## Comment c'est mesuré (données inventées, aucun réseau)

- **Extension** : `node scripts/mesure-charge-extension.cjs --heures 0.5 [--app] [--geste N] [--app-ancienne]` exécute le
  vrai `background.js` (`_fond-vm.cjs`), un vendeur au volume réel (`main` ≈ 200 Ko dont ~130 Ko de fiches), un onglet
  vinted.fr, 30 min d'alarmes. `--app` : l'app vrm.center ouverte à côté = son battement de 20 s (`favorisEtat`, par
  `onMessageExternal`, que `_fond-vm` garde maintenant : `j.externe(msg)`). `MESURE_DETAIL=1` : chaque projection, chaque écriture.
- **App** : `BANC_DIST=<dist> BANC_MESURE=1 BANC_VOLUME=reel node scripts/bancs/charge-navigateur.cjs` (ou `BANC_URL`) compte
  maintenant aussi les OCTETS reçus de la base par phase (ouverture, 10 min visibles, sans geste, caché, retour).
- **Budget** : `node scripts/audit-donnees-ensemble.cjs [--mutations]` (A extension seule, B app posée, C app touchée, D app
  d'avant, E aucune requête Vinted de plus, F écriture identique sautée, G moteur des offres allumé lit ses fiches).
  Rouge sur le code d'avant (`AUDIT_RACINE=<arbre>`) et sur chaque économie réaffaiblie (`--mutations`).

## Ce qui gaspillait, et ce qui a changé

1. **Le moteur des offres éteint lisait toutes les fiches** (`offreAutoReglages` projette `vinted_annonce_numeros`) à chaque
   expiration du cache de lignes (10 min) — 95 % des octets reçus par une extension au repos. Maintenant le passage du
   moteur lit d'abord l'interrupteur (`offreAutoReglages({ siAllume: true })`, même `lireMain`, réglages superposés) ;
   éteint ⇒ aucune fiche lue ; allumé ⇒ exactement comme avant ; pas su ⇒ rien (comme avant).
2. **Le battement de l'app (20 s) tenait l'extension au rythme rapide** même pour un écran posé : chaque message de l'app
   réveillait les relectures (`reveilRelecture('app')`, <recul-relecture-regle>). Le battement dit maintenant depuis quand
   personne n'a touché l'app (`geste`, ms ; 0 au retour sur l'onglet) ; ≥ 2 min ⇒ il ne réveille plus. Un geste dans l'app,
   tout autre message, ou une app d'avant (sans `geste`) : comme avant. Les gestes automatiques gardent `porteFraicheur`
   (réglages relus < 35 s), rien n'est changé là.
3. **Banc** : la fausse base de `charge-navigateur` ne posait pas `updated_at` à l'écriture — la sonde de `main` prenait
   l'écriture de l'onglet pour celle d'un autre appareil et relisait la ligne entière (une fiction, pas un défaut de l'app).

Rien de changé : budgets de lecture Vinted, garde-fous, plafonds, cadence, intervalles d'alarmes, « une lecture ratée
n'écrit rien », trois états. 5.634 (écriture identique sautée) tient toujours (F).

## Chiffres (par heure ; Supabase reçu)

| scénario | avant | après |
|---|---|---|
| extension seule, onglet vinted.fr | 306 req · 1 029 Ko | 306 req · 36 Ko |
| extension + app posée | 574 req · 1 068 Ko | 400 req · 54 Ko |
| extension + app touchée sans arrêt | 574 req · 1 068 Ko | 574 req · 76 Ko |
| app seule, Aujourd'hui, temps réel joint (repos) | ~78 req · ~70 Ko | inchangé (lecture de l'app non modifiée) |
| Vinted (extension) | 4 req | 4 req |

App à l'ouverture (volume réel) : ~165–180 requêtes, ~80–90 Ko ; retour sur l'onglet après 10 min cachée : 45–87 requêtes,
dont les commandes entières sur le banc (la route `commandes-lire` répond 304 par ETag en production, le banc sert le repli).

## Ce qui reste, sans changement (choix à faire, pas un gaspillage évident)

- Moteur des offres ALLUMÉ : ses fiches relues toutes les 10 min (`CACHE_LIGNES_MS`) ; la version de `main` (rev,
  updated_at, at) n'est pas encore fiable seule tant que la migration 056 n'est pas posée — ne pas allonger avant.
- La veille de l'app (temps réel coupé) relit une fenêtre de 10 min à chaque sonde (~3 Ko) : fenêtre gardée contre le
  décalage d'horloge des appareils.
- Battement de l'app : lectures de l'état (jauge des autres navigateurs, comptes bloqués) bornées par leurs caches (1–2 min).

Geste de Julien : aucun (l'extension portant ces changements doit recevoir son numéro de version au moment du train).
