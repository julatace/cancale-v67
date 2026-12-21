# 16 déc. 2026 · Compte restreint ou suspendu redit en clair (ext. 5.731.0 ; codée en 5.726, renumérotée à la fusion)

## Le défaut (régression du 12 déc.)
Le 12 déc., « l'Accueil simple » a retiré la page « Santé » du panneau (`MIGRE_ONGLET6 = { sante: 'accueil' }`) : la santé
est devenue UNE ligne de l'Accueil, son détail (`santeHtml`) sous « Pourquoi ? » (un `<details>` fermé). La phrase « Vinted a
restreint ce compte jusqu'au 09/12/2026 » / « Vinted a suspendu ce compte » et « Rien d'automatique jusqu'à la levée ;
répondre reste possible » n'étaient donc plus visibles nulle part. Le banc `compte-restreint-panneau` était rouge (9).

## Ce qui change
- Panneau, Accueil (`vrm-badge.js`, `restrictionsAccueilHtml`) : en tête, une carte par compte RESTREINT, SUSPENDU ou BLOQUÉ
  (la même règle `santeCompte` du fond, lue par `santeCarte`) : « boutique_a · Vinted a restreint ce compte jusqu'au
  09/12/2026. » + « Rien d'automatique jusqu'à la levée ; répondre reste possible. ». Santé pas lue ⇒ rien d'écrit.
  Le détail reste sous « Pourquoi ? ».
- Robot, « Maintenant » (`src/robotJournal.js`, `rjMaintenant`) : « Compte restreint par Vinted jusqu'au jj/mm/aaaa · rien
  d'automatique, répondre reste possible » (même chose pour « suspendu ») ; la fin est une DATE (`rjDate`, lue en UTC), plus
  une heure (« lun. 00:00 »). Le fait du journal `restreint` porte `d` (date) ; une ancienne entrée `h` se dit pareil.
- « Republier N articles … espacés de 3 à 8 min » (accord avec « articles »).

## Preuves
- `compte-restreint-panneau` : 9 rouges avant, 21 verts après (captures 1512 clair, 390 Orion clair et sombre, regardées).
- `robot-journal` R10 (compte restreint ⇒ la phrase avec la date) ; `repub-programmee` (accord accepté) ; audits
  coherence, extension-zip, traduction, français différé, robot-journal, compte-restreint.

## Geste de Julien
Installer l'extension 5.731.0 (remplacer le dossier, ⟳ dans chaque Chrome).
