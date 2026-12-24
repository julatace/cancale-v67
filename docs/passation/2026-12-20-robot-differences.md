# Le robot nomme ce qui change — 20 décembre 2026 (`robotdiff`)

Branche `claude/robot-differences-20dec`, partie de `claude/lecture-seule-20dec` (#2322 : la mémoire « même lecture dite une
fois » dans le fond). Version d'extension : **attribuée par l'intendant du train** (pas choisie ici).

## Ce que Julien a demandé (20 déc.)
1. Le robot ne dit plus des nombres (« Lu : 49 annonces ») mais CHAQUE changement en clair : « 1 nouvelle vente : Nike Air
   Max 90, 45 € », « 2 annonces passées en pause : Asics Gel-Kayano 14, Vans Old Skool », « Offre reçue : 38 € sur New
   Balance 550 », « Achat arrivé au point relais : Veste Nike ». Valeurs lues dans la ligne, par identité, « — » quand on ne
   sait pas, groupées quand il y en a beaucoup ; rien quand rien n'a changé (au plus un « Tout est à jour » par visite).
2. N'écrire que ce qui est nouveau ou changé ; une lecture ratée ou partielle n'écrit rien.
3. L'app (« Maintenant », l'île) dit les mêmes phrases.

## Ce qui est fait
- **La règle** : `src/robotChangements.js` (pure, bloc `<robot-changements-regle>`), recopiée dans le fond par
  `scripts/recopier-gardes-extension.cjs` (`rcComparer`, `rcPhrases`, `rcTexte`…). Textes `rj.rc_*` dans les cinq
  `src/i18n/langues/*/robotJournal.js`.
  - par IDENTITÉ seulement (id d'annonce, n° de transaction, conversation@offre) ;
  - « nouveau » = prouvé neuf par la mémoire d'identités déjà en place (`annoncerCapteUn`, née après le point de départ) ;
  - changement d'état = l'état RANGÉ de cette identité (`vrmRobotEtats`, chrome.storage.local) comparé à celui qu'on lit :
    annonces (pause, remise en ligne, réservée, prix changé), ventes (statut), achats (point relais par `AT_RELAY` =
    `isAtRelayStatus`, autre statut) ; une identité ABSENTE n'est jamais « partie » ; 1re lecture = point de départ ;
  - 3 noms au plus puis « et N autres » (« et 1 autre » au singulier, `rj.rc_reste_1`) ; un prix hors euro n'est pas dit ;
  - (revue du 20 déc.) titre inconnu ⇒ ni « : » ni « — » : « 1 annonce réservée » ; ce qui est su sans le titre est dit seul
    (« Offre reçue : 38 € », « 1 nouvelle vente : 45 € », « Prix changé : 40 € → 35 € ») ; un inconnu parmi des connus
    compte dans « et N autres ». `rcSansNoms` retire la liste et ses deux-points de CHAQUE modèle, dans les 5 langues ;
    l'audit le vérifie sur les 195 phrases rendues par le vrai fond (mutation « tiret »).
- **Le fond** (`background.js`) : `itemsCapteVinted` / `itemsOffreVinted` donnent `i` (titre, prix, état, taille) lus dans la
  réponse ; `annoncerCapteUn` calcule les phrases, les donne à `robotLu` (`ch`) et au journal (fait `change`, la seule entrée
  du journal qui porte un titre — jamais un pseudo), et au lot (`ph`, `tx` dans les cinq langues) ; `robotLu` : changements ⇒
  dits ; aucun ⇒ « Tout est à jour » au plus une fois par visite du compte (`*calme`, 30 min sans lecture = nouvelle visite) ;
  une lecture sans `i` garde les nombres (Leboncoin, Vestiaire, bordereaux, codes, messages).
  - Leboncoin / Vestiaire : `capteLbc(…, infoDe)` et `capteVc` (élément avec `i`) — leurs lecteurs (autres chantiers) n'ont
    qu'à donner `i` pour parler pareil. Rien n'a été changé dans leurs lecteurs.
- **Écritures** (`<ecriture-si-change>` dans `supabaseUpsert`) : une ligne de CAPTURE (`SORTES_LIGNES`) dont l'empreinte (la
  ligne entière moins `capturedAt` / `updatedAt` / `majAt`) est celle que la base a ACCEPTÉE il y a moins d'1 h n'est pas
  renvoyée ; au-delà d'1 h elle repart (la date de lecture reste fraîche, « en ligne » se juge à 24 h). Empreinte notée
  seulement après une écriture acceptée, par propriétaire ; mémoire illisible ou pas de session ⇒ on écrit comme avant.
  Les gardes d'avant (`listePlusRiche`, fusions, partiel) ne bougent pas. La version en attente d'une ligne identique sort de
  la file (`apresEcritureReussie`). Pas de relecture de l'app pour une ligne identique.
- **La page** (`vrm-capte.js`) : `tx` dit tel quel (une bulle par phrase), `calme` ⇒ « Tout est à jour » ; un lot ne redit pas
  en nombres une sorte qu'il nomme.
- **L'app** : l'île (`src/capteNotif/CapteNotif.jsx`, `textesLot`, `sansSortesNommees`) dit les phrases du lot ;
  « Maintenant » (`src/robot/RobotMaintenant.jsx`) montre les faits `change` de moins de 30 min (3 au plus, « Changé à HH:MM
  · Vinted ») ; le journal « Ce qu'il a fait » les dit aussi (`rjTexte` → `rcTexte`).

## Mesure (banc, vrai `background.js`)
La même page vinted.fr relue 20 fois (dressing de 6 annonces) : **avant 23 écritures** vers la base (dont 20 de la ligne du
dressing), **après 4** (toutes à la 1re visite, 0 ensuite).

## Preuves
- `scripts/audit-robot-differences.cjs` : 20 verts ; `--prouve` 8/8 mutations rouges ; 15 rouges sur le code d'avant (#2322).
- `scripts/bancs/robot-differences-page.cjs` (robot de la page, 1512 / 390 Orion / 390 sombre / anglais) et
  `scripts/bancs/robot-differences-app.cjs` (« Maintenant » et l'île, 1512 / 390 / 390 sombre) : 20 et 15 verts, captures
  regardées ; tous deux dans la part 3 des bancs (bloquants). D0 attend que le point de départ soit dit ET fini avant les
  5 relectures (sans cette attente, la page parlait encore de « Allumé » et la phrase de départ arrivait dans la fenêtre de D1).
- Balayage des 420 audits : rouges hors de ce chantier seulement — zips non refaits (`audit-extension-zip`,
  `audit-paquets-boutiques`, `audit-web-store` : la version est posée par le train), et `audit-avis-negatif`,
  `audit-favoris-vendeurx_f`, `audit-ordinateur-serveur-route` (R5, l'heure de nuit) rouges aussi sur la base #2322.

## Reste à faire (le train)
- Poser la version de l'extension (après #2322), `EXT_ATTENDUE`, refaire les zips.
- Messages, Leboncoin et Vestiaire restent en nombres tant que leurs captures ne donnent pas `i` (titre, prix) — le helper
  `capteLbc(…, infoDe)` est prêt, leurs lecteurs n'ont pas été touchés (autres chantiers du 20 déc.).
