# 23 déc. — compta allégée : Stock et E-mails ne téléchargent plus Comptabilite

Branche `claude/compta-allegee-23dec` (partie de main dfefe47). Mesure juste (`VITESSE_HONNETE=1`, service worker retenu
pendant la 1re ouverture), appareil neuf, 390 px, vrai design (`BANC_DESIGN_V2=defaut`), JS + CSS compressés :

| écran | avant (main) | après | Comptabilite |
|---|---|---|---|
| Stock | 2 461 Ko | 2 027 Ko (−434) | plus téléchargé |
| E-mails | 2 387 Ko | 1 938 Ko (−449) | plus téléchargé |
| Argent | 2 191 Ko | 2 191 Ko | déjà absent sur main |
| Messages | 2 490 Ko | 2 490 Ko | toujours là : Messages EST rendu par Comptabilite (`rendreTache('messages')` ⇒ `<Comptabilite only="messages">`) |
| Ma journée, Ventes, Annonces, Achats | 2 535 à 2 636 Ko | inchangé | le montrent |

## Le diagnostic, corrigé
- On croyait qu'une trentaine de morceaux importaient Comptabilite en statique pour du « code partagé qui vit dedans ».
  Mesuré sur le graphe de la build (`chunk.modules`) : **aucun fichier de src/ n'importe Comptabilite.jsx en statique**
  (seul App, par `import()`). Le morceau Comptabilite contient Comptabilite.jsx (66 %) et 95 modules partagés
  (achatDivise, retraitPreuves, relierGlisser…, 34 %) que Rollup y range parce que les ~20 morceaux qui les lisent
  (CarteRelais, AchatsPlus, Completer, regles, Branche…) ne s'ouvrent QUE depuis Comptabilite : il est déjà en mémoire.
  Aucun de ces morceaux n'est atteignable sans lui : rien à déplacer, rien n'a été déplacé.
- La vraie cause pour Stock et E-mails : un lien `?tab=garage` montait Ma journée ~200 ms avant l'écran demandé, et
  Ma journée tirait Comptabilite. Correctif (commit b5cbcaba4e de la session budget-stable, repris ici) : `ongletLienSimple`
  accepte aussi `ECRANS_SANS_COMPTA`.

## La garde : `scripts/audit-compta-a-part.cjs` (dist requis, `--prouve`)
A1 aucun import statique de Comptabilite.jsx dans src/ ; A2 un lien vers Stock / Argent / E-mails ouvre cet écran
d'emblée (rouge sur main) ; B1 aucun morceau atteignable sans Comptabilite (depuis index.html et `data-js`) ne l'importe en
statique ; B2 le graphe se lit. `--prouve` : 4/4 mutations rouges. Mutation RÉELLE : Stock.jsx qui importe
`prechargerTetes` de Comptabilite.jsx, rebâti ⇒ B1 rouge (`Stock-*.js`).

## Pistes (non faites, chiffrées sur la build)
- Comptabilite (292 Ko) : ses 95 modules partagés ≈ 34 % du morceau, ≈ 100 Ko compressés, souvent des outils de feuille
  (retraitQr, relierGlisser, villeRelais, achatDivise) : à charger à la demande, écran par écran (change le moment du
  chargement : banc à l'appui).
- Messages sans Comptabilite : sortir l'écran Messages de Comptabilite (gros chantier), ≈ −500 Ko sur Messages.
- Coque App (1 042 Ko) : App.jsx ≈ 28 % (≈ 300 Ko), copies `api/_lib` ≈ 8 % (≈ 80 Ko : notif-redaction, suivi-colis,
  vestiaire-regle, retrait-colis, transporteurs), français du démarrage ≈ 3 % (≈ 30 Ko), importAchatsCsv, aDistance, Agir
  (≈ 6-8 Ko chacun) qui ne servent pas au premier écran.
