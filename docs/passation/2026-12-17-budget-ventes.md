# 17 déc. 2026 — budget-vitesse « Ventes (appareil neuf) » repassé sous 2001

## Le rouge
CI (PR #2183, #2187) : `Ventes (appareil neuf) js ≤ 2001 — 2016`. Rouge aussi sur `origin/main`
(mesure locale du même ensemble de 85 fichiers : 2025 ; la machine locale lit ~9 de plus que la CI).
Le plafond n'a PAS été relevé (scripts/budget-vitesse.json inchangé).

## La cause : +20 étalés sur ~41 fusions depuis le 15 déc. (40062c26a4, 2005 en local)
- morceau App +8,9 : `src/publier/pretRobot.js` (publier-prepare-robot #2107), croissance de
  `src/achats/statsAchats.js` (stats-achats, #2132), `src/securiteCompte.js` (securite-connexion #2136),
  `src/journalVrmPlus.js` (automatismes-clairs #2066), `coutAchatNet` amené par fichePaire.js (litiges-cout) ;
- App.css +2,6 ; Comptabilite +4,5 (repub : reconnu/ancienne.js, republierCompteur.js, republierMain.js) ;
- Fiabilite +3,1 : `api/_lib/garde-capture.js` entier y était tiré pour 4 fonctions de version.

## La correction (comportement identique, rien retiré)
Modules coupés en deux (l'ancien fichier RÉ-EXPORTE tout, ses autres importeurs ne changent pas) :
- `api/_lib/version-extension.js` ← garde-capture.js (versions) ; `src/fiabilite/regles.js` l'importe seul ;
- `src/securiteSession.js` ← securiteCompte.js (`fermerCetteSession`) ;
- `src/achats/statsAchatsLigne.js` ← statsAchats.js (clés, événements, `ligneStatsAchat`) ;
- `api/_lib/semaine-paris.js` ← bilan-semaine.js ; `api/_lib/transporteur-relu.js` ← transporteur-anciens.js ;
- `src/argentAVenirResume.js` ← ArgentAVenirEcran.jsx (la carte) ; l'écran ArgentAVenir chargé à l'ouverture.
Chargés à la demande (`.catch(() => null)` ⇒ « pas lu », jamais une erreur) : `journalVrmPlus.js`,
`moderationVinted.js`, `favorisVinted.js` (lecteur de Ma journée), `PrevisionLigne` (ArgentPlus.jsx, Ma journée).
Garde : `scripts/audit-morceau-app.cjs` (A_LA_DEMANDE + 3 mutations, `--prouve` 9/9 rouges).

## Mesures (ensemble « gros » de 85 fichiers, local)
main 2025 → branche 2007 (App 1019,9 → 1007,9 ; Fiabilite 8,3 → 5,3). CI attendue ≈ 1998 ≤ 2001.
Marge mince : le prochain lot qui ajoute du code au démarrage de Ventes doit le charger à la demande.
