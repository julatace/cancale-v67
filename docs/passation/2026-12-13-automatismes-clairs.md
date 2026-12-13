# 13 déc. 2026 — Automatismes clairs, précis, simples, traçables · plus aucune animation

## La demande de Julien, mot pour mot
« Tu vas t'occuper de tout ce qui est automatisation avec vrm avec extension pour les favoris eBay etc que tout soit
clair précis simple et traçable je veux que on est plus d'animation et. Tout doit être améliorer »

Lecture retenue (aucune question posée, c'est sa manière) :
1. **Tous les automatismes** (VRM + extension + serveur), tous les sites : favoris Vinted, « j'aime » Vestiaire,
   offres automatiques (Vinted, eBay seuil natif, Leboncoin, Vestiaire), contre-offres, baisse par règle (Vinted,
   eBay, Vestiaire), masquer « vendue ailleurs », automatismes eBay (baisse, offre aux observateurs, contre-offre
   par paliers, remise en vente), relances, brouillons seuls, lot seul, republication programmée, veille /
   « mode ordinateur allumé », retrait eBay automatique, bordereaux… — **l'inventaire exact est la 1re tâche**.
2. **Clair / simple** : UN endroit (l'écran « Automatismes », `src/automatisations/EcranAutomatismes.jsx`, et le
   panneau de l'extension avec les MÊMES noms, le même ordre) ; pour chaque automatisme : allumé/éteint (lu, jamais
   deviné), UNE phrase ≤ 8 mots de ce qu'il fait, ses limites (plancher, cadence) sous « Pourquoi ? ».
3. **Précis / traçable** : chaque geste automatique est NOTÉ (qui = compte, site, quoi, sur quel N°/article,
   avant → après, résultat, raison d'un refus, heure) et visible : « Dernier geste · il y a 12 min · N°45 Offre
   acceptée 52 € » sur la rangée, et le journal « Ce que VRM a fait » filtré sur cet automatisme. Un automatisme
   qui n'a RIEN noté dit « rien fait encore », pas « 0 ». Une lecture ratée dit « — » et pourquoi.
   Journal existant : extension `noterJournal` → lignes `journal_vrm_{uid}_{nav}` ; serveur
   `api/_lib/securite-compte.js` (`evenementsExtension`) ; écran `JournalVrm` (`src/ecrans/Reglages.jsx`).
   Récit : `2026-11-10-jauge-journal.md`, `2026-11-08-confiance.md`. **Pas de second journal** : tout y entre.
4. **Plus d'animation** : app ET panneau/écran plein de l'extension. Aucun mouvement : pas de transition, pas
   d'apparition glissée, pas de compteur qui défile, pas de rebond, pas de spinner qui tourne (un état « en cours »
   s'écrit en texte statique). Récits à défaire : `2026-12-03-animations-voyage.md`, `2026-12-05-animations.md`,
   `src/entreesCalmes.js`, `LigneGlissable.jsx` (le GESTE de glisser reste, seule l'animation part).
   Remplace toute décision antérieure « animations » (SA décision du 13 déc.).

## Découpage (sessions enfants, chacune sa branche, ne fusionne JAMAIS — l'orchestrateur fusionne)
- **N1 — Plus aucune animation** (app + extension). Branche `claude/sans-animation-13dec`.
- **N2 — Automatismes : inventaire + écran unique + traçabilité côté app/serveur** (écran Automatismes, journal,
  eBay serveur `api/_lib/ebay-automatismes.js` noté au journal). Branche `claude/automatismes-clairs-13dec`.
- **N3 — Extension : chaque geste automatique noté au journal, panneau « Automatisations » aux mêmes noms/ordre,
  dernier geste + raison d'arrêt visibles**. Branche `claude/automatismes-ext-13dec`. Contrat partagé avec N2 :
  l'entrée de journal (`entreeJournal`) gagne `auto` (clé de l'automatisme, liste fermée commune `CLES_AUTO`
  définie par N2 dans `src/automatisations/cles.js`, recopiée par script dans l'extension) et `raison` (refus/arrêt).
  N3 attend la PR de N2 pour la liste ; d'ici là travaille sur les points d'écriture.

## Règles rappelées aux enfants
Aucun défaut de réglage changé (cadences, plafonds, éteint par défaut) ; aucun garde-fou retiré ; tr() 5 langues +
ligne `nouveautes.js` ; une phrase visible ≤ 8 mots ; extension : monter la version + zip ; preuve qui échoue sur le
code d'avant + capture regardée ; pousser à chaque commit ; ne pas toucher CLAUDE.md (l'orchestrateur écrit §9).

## Suivi
(l'orchestrateur ajoute une ligne datée à chaque PR fusionnée)
- 13 déc. 21 h 25 UTC : lancées N1 = session_01VW8hYBNTEAzTuJxJy3d2kk (sans animation), N2 = session_01VW8hY89pd45N2DhFBo7iSK
  (écran + serveur, pose `CLES_AUTO`), N3 = session_01VW8hY9K5GpNhSAZs5ekeG9 (extension). Orchestrateur = session_012UsEbcF3XbBnmXpwYyNnbn.
- 13 déc. 21 h 30 UTC : Julien dit oui à tout (« vas-y … fais ça ») : N2 + « Résumé du jour » ; N3 + « Tout arrêter » et « alerte
  automatisme bloqué » ; N4 = session_01VW8hY9f54LEnpnudQxftop « Voir avant d'allumer » + « Annuler un geste » ;
  N5 = rattrapage des 22 PR en conflit (classe chacune, rattrape sur SA branche, ne fusionne pas).
