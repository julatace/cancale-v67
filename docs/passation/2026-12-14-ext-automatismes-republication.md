# 14 déc. 2026 — Automatismes de l'extension : la republication (7 défauts confirmés)

Branche `claude/ext-fix-republication-14dec`. Tout est dans `vinted-sync-extension/background.js` ; **la version
de l'extension n'est PAS montée** (l'intégration le fera une fois). Aucun garde-fou retiré, aucun défaut de Julien
changé (plafonds, délai de mise en ligne, `PAUSES_REPUB`, ordre coffre → brouillon → suppression → mise en ligne).

Preuve : `scripts/audit-repub-automatismes.cjs` exécute le vrai `background.js` (`_fond-vm.cjs`, faux Vinted, fausse
base, chemin par défaut « requêtes de la page »). Rouge sur `origin/main` (21baf23ce) : **28 rouges sur 36**
(`AUDIT_BG=<ancien background.js>`), vert après ; `--prouve` : **18 mutations, toutes rouges**. Lancé en CI comme tous
les `scripts/audit-*.cjs` (`scripts/lancer-audits.cjs`).

| # | constat | avant | après | preuve |
|---|---|---|---|---|
| C1 | Republier sans « Modifier le prix » remontait le prix au plancher | `recreerVinted` : `if (plancher && prix < pl) prix = pl` sans condition ⇒ annonce à 50 €, prix mini 55 € ⇒ republiée à 55 €, rien dit | le plancher n'arrête QUE sa baisse (−N %), jamais au-dessus du prix de départ ; sans option, prix exact ; un prix donné (`msg.prix`) garde son plancher comme avant | C1 ×5, mutations `c1-plancher-sans-option`, `c1-plancher-au-dessus` |
| C2 | Titre et prix venaient du coffre, plus ancien qu'une baisse récente | base = `sauve.title/price` ; `CHAMPS_DE_L_ATELIER` écarte titre et prix lus ; la garde comparait au même prix ancien ; `baisserPrixVinted` ne réécrivait pas le coffre | base = titre et prix de l'annonce EN LIGNE lus (`apprendreRecetteVinted`), coffre seulement si la lecture n'a rien donné (`repub_prix_du_coffre` noté) ; la garde compare au prix en ligne ; le coffre réécrit garde l'annonce telle qu'elle était (requêtes et formulaire) ; une baisse relue réécrit `price` du coffre (`prixCoffreRelu`, lu-fusionné-réécrit, lecture ratée ⇒ rien) | C2 ×6, mutations `c2-prix-du-coffre`, `c2-titre-du-coffre`, `c2-baisse-sans-coffre` |
| C3 | Mises en ligne planifiées en rafale après une veille | `miseEnLigneTick` enchaînait tous les jobs dus sans écart | une par compte, la suivante 60–180 s au hasard après (`PAUSES_REPUB.enLigne`, dernière gardée dans `vrmRepubDernierEnLigne`) ; place réservée il y a plus de 15 min redatée (rendue puis reprise maintenant) ; heure pleine ⇒ la mise en ligne attend sa place (jamais abandonnée) | C3 ×6, mutations `c3-rafale`, `c3-dernier-oublie`, `c3-place-pas-redatee` |
| C4 | Un empêchement passager effaçait la mise en ligne | autre compte dans l'onglet, onglet absent, pause, tour ⇒ `brouillon-a-refaire`, job supprimé, annonce invisible jusqu'à son « Reprendre » | job gardé et reporté (2–5 min, croissant, place rendue) ; au-delà de 24 h ou 48 essais seulement : arrêt et retour « à reprendre » (une fois, `echecRassurant`, textes existants) ; frein de refus et refus de Vinted restent des arrêts | C4 ×5, mutations `c4-job-efface`, `c4-autre-compte-pas-passager` |
| C5 | L'atelier ne suivait pas la mise en ligne planifiée | paire « Mise en ligne prévue » pour toujours, pas de `dernier` ⇒ la pause « en vérification » (5.437) ne jouait jamais ; un refus n'arrêtait pas la série | `atelierApresMiseEnLigne` (dans `finir`, `_atelierEnVol` tenu) : fait ⇒ paire faite + `dernier` (relue avant la suivante) ; sinon paire arrêtée et série `arretee` ; série finie toute faite ⇒ `reussiteRetour` | C5 ×3, mutations `c5-atelier-ignore`, `c5-sans-dernier`, `c5-refus-continue` |
| C6 | Chemin « requêtes » : rien de noté avant le brouillon et la suppression | fond tué pendant le POST ⇒ « Reprendre » disait « intacte », une relance (après 30 min) refaisait un brouillon | `noterEnvoi('brouillon')` / `('suppression')` avant le geste (pas écrit ⇒ rien ne part), « en vol » effacé sur une réponse lue ; « Reprendre » sur un brouillon parti sans réponse ⇒ « peut-être dans tes brouillons » (phrase existante), jamais « intacte » ; `recreerVinted` respecte aussi le verrou `'r'+id` | C6 ×6, mutations `c6-brouillon-pas-note`, `c6-reprise-intacte`, `c6-suppression-pas-notee` |
| C7 | « Reprendre » refaisait un brouillon perdu toujours par le formulaire | `refaireBrouillon` ⇒ `recreerParFormulaire` quel que soit le chemin | par `recreerParRequetes` (sans suppression, l'ancienne supprimée le reste, pas recomptée au jour) si la paire est « requêtes » ou si c'est le réglage ; formulaire seulement s'il est choisi | C7 ×5, mutations `c7-toujours-formulaire`, `c7-supprime-quand-meme` |

Textes : aucune phrase nouvelle à l'écran — les raisons rendues reprennent des phrases déjà présentes, le retour
final passe par `echecRassurant` (traduit par `vrm-ui.js`).

Audits voisins lancés (même fonctions : `recreerVinted`, `miseEnLigneTick`, `atelierRepubTick`, `reprendreRepub`,
`refaireBrouillon`, `baisserPrixVinted`) : tous verts comme sur `origin/main`, sauf `audit-repub-programme-notif`,
rouge AUSSI sur `origin/main` (paquet `jpeg-js` absent de l'environnement, `api/ship-reminders.js`). Aucun audit adapté.

Geste de Julien : aucun avant l'intégration (qui montera la version et le zip).
