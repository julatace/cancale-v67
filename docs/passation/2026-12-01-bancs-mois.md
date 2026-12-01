# 1er décembre 2026 — les bancs du changement de mois (`bancs-mois`)

À minuit le 1er décembre (Paris = 30 nov. 23:00 UTC), la CI bloquante est passée au rouge sur `main` et sur toutes
les PR. Une autre session avait déjà ouvert #1551 (`claude/bancs-minuit-morceau`, récit complet dans son corps) ;
cette session l'a reprise (branche `claude/bancs-mois-suite` = #1551 + les rouges restants), au lieu d'en refaire une.

## Le verdict, rouge par rouge

| contrôle | banc ou app | cause | correction |
|---|---|---|---|
| `comptes-et-reception` → `audit-routes-revue` D (`salesMonth=0`) | **app** (`api/widget.js`) | `receivedAt.slice(0, 7)` = mois UTC : une vente reçue le 1er avant 1 h (2 h l'été) à Paris tombait le mois d'avant ; idem `widget_stats.updatedAt` | `moisParisDe` (mois de Paris) — #1551 |
| `journee-coherence` E7 « Reçu · mois 0 € » | banc | « versée hier » = le mois d'avant le 1er ; « 0 € » est alors la bonne réponse (dates sues, rien versé ce mois) | versée ce mois de Paris — #1551 |
| `achats-export` B, `compta-export` B | banc | jeu au calendrier de la machine (UTC en CI), app à Paris ; `ceMois` reculait d'1 h dans le mois d'avant | TZ Paris + `timezoneId`, `ceMois` jamais avant minuit du 1er — #1551 |
| `argent-mois` C « ventes 1 face à 0 » | banc | ventes « le 1er à 0 h 30 » = dans le futur entre 0 h et 0 h 30 | posées entre minuit du 1er et maintenant — #1551 |
| `audit-resume-carte`, `registres`, `urssaf`, `dac7-comptes`, `vrai-benefice`, `defilement-navigation` + 8 bancs au même `ceMois` | banc | même famille | #1551 |
| `audit-benefice` « aucune vente aujourd'hui ⇒ — » (−12,5) | banc | la dépense du jeu est datée du 1er : LE 1er c'est une dépense d'aujourd'hui, que la règle déduit (« net du jour », 21 nov.) | dépense d'hier (cette session) |
| `audit-donnees-ecrans` « 128 € · 2 ventes » | banc | vente eBay « il y a 1 h » = mois d'avant le 1er avant 1 h | au plus la moitié du chemin depuis le début du mois (cette session) |
| `audit-carte-chiffres` « bénéfice de novembre » | banc | jeu figé au 18 nov., mais `beneficeDe` de l'app lit l'heure réelle | les règles de l'app tournent dans le vm à l'heure du jeu (cette session) |
| `dac7-comptes` (1er janvier) | banc | `cetteAnnee` reculait d'1 h dans l'année d'AVANT le 1er janvier avant 1 h | entre minuit du 1er janvier et maintenant (cette session) |

Aucun contrôle sauté, assoupli ni mis en quarantaine. Chaque correction de cette session échoue sur l'ancien code à la
date qui le cassait (`audit-benefice` le 1er à midi, `audit-donnees-ecrans` le 1er à 1 h 30, `audit-carte-chiffres` le
1er à midi) et passe aux quatre dates.

## L'outil : `scripts/bancs/_horloge-fausse.cjs` (#1551, retouché)

`FAUSSE_HEURE=… node -r ./scripts/bancs/_horloge-fausse.cjs <banc>` (ou par `NODE_OPTIONS` pour un audit qui relance
node). Retouches : la page reçoit un `Date` décalé (script avant l'app) au lieu de `clock.install` — avec une heure
PASSÉE, les minuteries truquées faisaient rougir `achats-export` et `journee-coherence` sur un jeu juste ; un vm qui
apporte sa propre `Date` (heure du jeu) la garde.

## Vérifié aux quatre dates (CI-like : node en UTC)

15 nov. 12 h · 1er déc. 0 h 15 · 30 nov. 23 h 30 · 1er janv. 0 h 30 (Paris) : `journee-coherence`, `achats-export`,
`compta-export`, `argent-mois`, `registres`, `urssaf`, `dac7-comptes`, `audit-routes-revue`, `audit-resume-carte`,
`audit-benefice`, `audit-donnees-ecrans`, `audit-carte-chiffres`. Deux passages ont crevé faute de ressources
(navigateur fermé, disque à 450 Mo) : relancés seuls, verts.

## Défaut latent noté, PAS corrigé (lot à part)

`nextUrssafDeadline` (App.jsx, miroir `api/_lib/urssaf-regle.js`) calcule l'échéance au calendrier de l'APPAREIL, quand
l'export URSSAF suit Paris (`moisParis`). Sur un appareil hors de l'heure de Paris (Portugal, Royaume-Uni…), entre
minuit et 1 h le 1er, la carte « Prochaine déclaration » dit encore le mois d'avant-avant et l'export le bon mois. Les
dates de période circulent comme des `Date` locales dans une dizaine d'appels (rappel, prévision, serveur) : à refaire
en jours de Paris d'un bloc, avec `--recopie` du miroir. Chez Julien (Paris), aucun écart.

## `accessibilite-clavier` K3 (#1546)

Voir la PR et le §9 : historique des check-runs consulté avant d'accuser un lot.
