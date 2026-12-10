# 10 déc. 2026 — Chargement rapide (« tu cherches seulement les informations qu'on voit »)

Julien (10 déc. après-midi) : « ça doit être beaucoup plus rapide de chargement. Ne cherche pas forcément toutes les pages :
tu cherches seulement les informations qu'on voit, et au fur et à mesure ça doit charger. Beaucoup plus fluide, beaucoup plus
rapide. » Branche `claude/chargement-rapide-10dec`, empilée sur #1926 (`claude/chargement-stable-10dec`).

## Ce qui a été mesuré d'abord (base au volume, 390, banc `lectures-ouverture`)

À l'ouverture de Ventes, **93 lectures** partaient avant que l'écran soit montré (appareil neuf), 109 à la 2ᵉ ouverture —
presque toutes d'un bloc, ~4 s après le lancement, juste après la liste des comptes. Parmi elles, celles que seul un AUTRE
écran montre : le passage « À faire » de la cloche (sa pastille, ses lectures de commandes par compte, eBay programmées…),
la veille des chiffres et les contrôles de nuit (carte d'Aujourd'hui, Fiabilité), les relances (Ventes), le journal de ce
que l'extension a capté (la feuille « Depuis ta dernière visite »), les têtes d'Aujourd'hui (colis Mondial Relay, suivis,
bordereaux reçus par e-mail) parties avec les commandes.

## La règle : `src/lecturesEcran.js`

- `LECTURES_ECRAN` : chaque **lot** de lectures et les écrans (onglets) qui le **montrent dès leur ouverture**.
- `apresEcran(lot)` : ouvert sur un écran qui le montre ⇒ tout de suite. Ailleurs ⇒ attend que l'écran ouvert soit **montré**
  (`AttenteEcran` conclu : `noterEcranPret`), puis un repos du navigateur (`requestIdleCallback`, 1,5 s au plus) ; passer sur
  un écran qui le montre le libère aussitôt ; **au plus 8 s** (`PLAFOND_MS`) quoi qu'il arrive. Avant que la coque dise son
  onglet (le préchargement part avant elle), un lot attend.
- La **porte sur `fetch`** (`installerPorteEcran`, posée la dernière) : les lignes qu'un seul écran montre, lues par des
  appelants dispersés, se déclarent dans `RETENUES` (lot + motif de l'`id`). Une lecture GET d'une de ces lignes (un seul
  filtre `id`, `eq.` ou `like.`) attend `apresEcran(lot)`, puis part **telle quelle** (même adresse, mêmes en-têtes, même
  réponse ; un échec reste un échec). Écriture, route, autre table, `in.(…)`, `or=` : jamais retenus.

Lots posés :

| lot | quoi | montré par |
|---|---|---|
| `cloche` | le passage « À faire » (src/App.jsx) et sa pastille (`push_journal`, `push_journal_lu`) | Aujourd'hui |
| `tetesJournee` | colis Mondial Relay, suivis, bordereaux reçus par e-mail, bordereaux captés (préchargement) | Aujourd'hui, Ventes, Achats, Bordereaux |
| `veille` | `vrm_veille_chiffres`, `vrm_controle_nuit`, `vrm_controle_installation` | Aujourd'hui, Réglages |
| `relances` | `vrm_relances_*` | Ventes |
| `arrivee` | `capte_journal_*` (la feuille « Depuis ta dernière visite ») | Aujourd'hui (sa carte) |

Ce qui n'est **pas** retenu, exprès : tout ce qui décide d'un numéro (dressings, commandes, `main`, numéros, brouillons,
coffre — leur ordre d'arrivée compte, §5) ; les présences et appareils de l'extension (`peutAgir` en décide l'état des boutons :
un bouton qui changerait après « montré » bougerait) ; tout ce qu'une carte du haut de l'écran pourrait montrer.

## Preuves

(à compléter)

## Ce qui reste

(à compléter)
