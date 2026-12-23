# 23 déc. 2026 — « Je veux que la publication soit parfaite » (ext-publication, extension 5.780.0 `publierrelu`)

Branche `claude/ext-publication-23dec`, partie de `claude/ext-pratique-23dec` (5.775). Aucune PR ouverte par la session.
Numéro donné par la session principale : **5.780.0** (5.777 train 16, 5.778 ext-gestes, 5.779 ext-mesure).

## A. Audit du vrai chemin d'une publication

Chemin Vinted suivi : « Publier » (src/atelier/Publier.jsx) → tâche `vrm_aussi_file` (src/enAttente/fileAussi.js) →
`aussiFileTickUn` → `faVintedTache` → `depotTick` → `creerVintedFiche` (formulaire « Vendre » rempli par l'interface,
brouillon relu, ordre des photos relu, N° lié) → `publierBrouillon` (completion, requêtes de la page comme Vintex) →
`faDepotIssue` / `faApres` → l'app (`etatSite`, « En ligne » seulement vue dans le dressing).
Le panneau « Déposer N », Publier en série et la programmation passent par le même `depotTick`.

| point | état | preuve |
|---|---|---|
| champs justes (titre, description, prix, catégorie, marque, taille, état, couleur, colis) | géré | `audit-publication-parfaite` C2, C3 |
| photos dans SON ordre, couverture en 1re | géré (ordre relu par identité) | C4 ; `audit-ext-5429` D2, O1–O6 |
| N° lié à l'identifiant rendu, jamais réattribué | géré | C5 ; `audit-ext-5429` D4 |
| aucune double publication (relance, deux Chrome, worker tué) | géré (verrou 30 min, base relue, réservation, « incertain ») | C6 ; `audit-ext-5429` ; `audit-aussi-file-coupee` |
| **relecture APRÈS la mise en ligne, champ par champ** | **défaut corrigé** : seul le brouillon était relu ; maintenant l'annonce est relue par son identifiant (`relireEnLigneDepot`), l'écart est écrit sur la tâche (`ecarts`) et l'app dit « vérifier » ; relecture ratée ⇒ « pas encore relue » | R1–R4 ; mutations sans-relecture, ecarts-tus, pas-su-vaut-ok, issue-sans-ecarts, tache-sans-ecarts, app-ecart-tu |
| **prix jamais sous le prix minimum sans SA confirmation** | **défaut corrigé** : seul l'écran Publier le gardait ; série, programmation, panneau publiaient sous le plancher. Le dépôt juge maintenant `prixPublicationOk` (prix mini, sinon achat + 10 %) avant toute requête ; SA confirmation de CE prix est posée sur la fiche (`prixSousPlancherOk`) | P1–P7 ; mutations sans-plancher, confirmation-ignoree |
| refus de Vinted (brouillon 4xx, photo, mise en ligne) | géré ; **photo refusée** : le geste manquait (corrigé, code `photo-refusee`) ; brouillon rangé mais pas publié ⇒ « brouillon rangé, PAS publié » | X1, X4 |
| une fiche arrêtée n'arrête pas les autres | géré ; après un refus de VINTED le frein (garde-fou) arrête le lot et dit l'heure de reprise — gardé | X2, X3 |
| Leboncoin, Vestiaire | gérés : formulaire relu avant « Publier », noté avant le clic, « publiée » sur l'identifiant ; plancher par `prixAussi` | `audit-publier-aussi`, `audit-file-aussi`, `audit-vc-publier` |
| **Leboncoin, Vestiaire relus APRÈS la mise en ligne** | **limite levée** : l'annonce créée est relue par SON identifiant dans ce que l'extension lit déjà (`lbc_listings` de « Mes annonces », `vc_listings` de « Mes articles » ; ligne de la base projetée, aucune requête au site, aucune écriture chez lui). Lecture d'avant le clic jamais crue ; pas vue ⇒ « pas encore relue » + le geste, la tâche garde ce qui devait partir et la file la relit (≤ 4, toutes les 5 min, 7 j) ; écart ⇒ nommé, « à vérifier » ; Vestiaire ne montre que titre et prix ⇒ « relue en partie », le reste nommé. La lecture Leboncoin range maintenant aussi les critères montrés (`attributs` : pointure, état, marque, couleur) | `audit-publication-parfaite` A1–A8, 8 mutations rouges (`aussi-*`, `tache-oublie-relecture`, `lecture-avant-clic-crue`, `partiel-dit-complet`, `app-pas-relue-en-ligne`) |
| eBay : jamais livraison gratuite, jamais d'étiquette | géré | `audit-ebay-publication-complete`, `audit-ebay-publier` |

Limite : Vestiaire, sa liste « Mes articles » ne montre que le titre et le prix — le reste est dit « non montré », jamais
présenté comme relu. Pas mesuré sur la vraie base : la forme `attributes` de Leboncoin (`key_label`/`value_label`) ; une autre
forme ⇒ taille, état, marque, couleur restent « non montrés » (jamais devinés).

## Idées
- **6 · Avant de publier** : `verifierAvantPublier` (src/depot/regles.js, recopiée dans GARDES_APP), liste à l'étape 4 de
  Publier (`data-pv-*`). Bloquant = ce que le dépôt refuserait (champs de `manquesDepot`, N°, plancher non confirmé) ;
  conseils jamais bloquants (moins de 3 photos, titre de moins de 15 caractères) ; photos pas sues ⇒ pas jugées.
- **7 · Préparer plusieurs, publier plus tard** : existait (fiches préparées, panneau « Déposer N » en brouillon Vinted
  natif ou en ligne, une à la fois, 60–180 s au hasard, journal ; Publier en série, programmation). Prouvé ici : une fiche
  arrêtée n'arrête pas les autres (X3). Écart avec la demande : les fiches vivent dans `vrm_fiches_neuves` de `main`
  (choix d'architecture d'avant), pas une ligne dédiée — non changé.
- **3 · Même prix partout** : existait (Argent → Prix « mêmes articles à deux prix », `ecartsPrix` par identité, puis
  « Changer le prix » `PrixPartout`, plancher, son toucher). Rien n'est proposé tout seul juste après un changement :
  l'écart apparaît dans cette liste.

## Gestes de Julien
Installer l'extension 5.780.0 (ou celle du train qui l'embarque).
