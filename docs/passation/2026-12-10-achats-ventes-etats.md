# 10 décembre 2026 · Achats et Ventes en quatre cases (PR #1927, branche `claude/achats-trois-etats`)

Julien, le matin : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est pas encore le cas, il y a des achats
annulés dans les achats à retirer ». L'après-midi (complète la demande du matin) : « On doit avoir des achats annulés, en attente,
en retour, des litiges aussi. Des onglets pour chaque cas, absolument tout. Pareil pour les ventes : ventes annulées, en cours,
litige, retour. Du coup, retour va avec litige. »

Le matin (cause, trois cases, case de départ) : `2026-12-10-passation-nuit.md` §6.1. Ce fichier dit l'après-midi.

## Achats : quatre cases
- **En cours** (en route + à retirer, les colis à retirer en premier, « N à vérifier » replié) · **Finalisés** · **Annulés** ·
  **Retours et litiges**. Règle unique : `src/achats/troisEtats.js` `troisCases` (le nom garde « trois » : les imports d'avant).
- Un achat est dans UNE case, la somme des quatre = le total. L'ordre de décision (`caseDeTuile`) : un autre site ⇒ SA case lue
  (`etat3`) ; puis SA ligne (son état lu) : retour, à renvoyer, colis reparti, litige ⇒ Retours ; « Annulé » ⇒ Annulés ; puis les
  n° du bloc « Annulés et retours » (retour d'abord, puis annulé) ; arrivé ⇒ Finalisés ; sinon En cours.
- **Mesuré au banc** : un achat « Canceled. Refund processed. » dont le colis était au point relais devenait « Reparti » (la fin
  de son colis est posée par l'annulation elle-même, preuve 'vinted') et tombait dans Retours. Corrigé dans
  `src/ecrans/Comptabilite.jsx` `repartiDe` : un « reparti » que SEULE l'annulation dit (ni phrase « non réclamée / retournée »,
  ni transporteur, ni e-mail) ne fait pas un retour ⇒ l'achat reste « Annulé ». Un vrai colis non réclamé reste un retour.
- Un litige SEUL dont le colis attend encore au point : montré une fois, par son colis, sous En cours (il faut aller le chercher).
- Un retour remboursé reste dans Retours et litiges (« Reparti · Remboursé »). « X € à revenir » : seulement ce qui n'est pas remboursé.
- Le bloc dans chaque case porte SON titre : « Remboursements » (Annulés), « Repartis chez le vendeur » (Retours) ; son nombre
  n'est jamais redit (il est sur la case). Leboncoin et Vestiaire publient « retours » par la règle des motifs
  (`motifDuMot`, `MOTIFS_RETOUR` de `src/ventesAnnulees.js`).

## Ventes : quatre cases
- **En cours** (à envoyer d'abord avec « Imprimer N », puis « En route · N », puis « Autres en cours · N » : les ventes ni à envoyer
  ni en route, et celles dont le mot dit « annulée » sans la preuve — « à vérifier ») · **Terminées** · **Annulées** · **Retours et
  litiges** (le bloc des retours `RetoursVentes` en tête, mêmes gestes, puis les ventes de la case).
- Règle unique : `src/ventes/quatreCases.js` (sur `categorieVente` et la règle des annulées `ventesAnnulees` : une vente n'est
  « annulée » que PROUVÉE ; un motif retour, non réclamée ou litige ⇒ Retours). La liste « Toutes » (`VentesToutes`, prop
  `caseListe`) publie les quatre nombres et les « autres » (`src/ventes/nombresListeVentes.js`).
- « En cours » compte ce qu'il MONTRE (à envoyer + en route + autres) ; une partie pas sue ⇒ « — ».
- Toutes plateformes, le logo du site sur chaque rangée ; « Toutes les ventes », « À régler », « À relancer », bordereaux, scanner,
  imprimante : dans le « ⋯ » comme avant (rien de retiré). À l'ordinateur : le segmenté des quatre cases, et sous « En cours » le
  choix À envoyer · En route (un tableau à la fois).
- L'argent ne lit PAS ces cases : Vendu, Reçu, URSSAF gardent leur règle (audit B8).

## Commun
- Téléphone : les quatre cases en deux rangées de deux (le nom entier dans les cinq langues), hauteur fixe 76 (`.n-cases4`,
  `src/natif/v4.css`) ; ordinateur : une ligne.
- Case de départ : « En cours », ou SON dernier choix (`vrm_achats_case`, `vrm_ventes_case`) ; retoucher l'onglet ⇒ En cours ;
  aucun nombre ne choisit la case.
- Aujourd'hui et le widget comptent les colis à envoyer et à retirer seulement (pas de cases) : la règle « un annulé n'est jamais à
  retirer » y vaut déjà (matin, `finDeCommandeAchat({ annule })`).

## Preuves
- `node scripts/audit-achats-trois-etats.cjs` (43 verts) · `--prouve` 22/22 mutations rouges.
- `node scripts/audit-ventes-quatre-cases.cjs` (21 verts) · `--prouve` 11/11 mutations rouges ; module absent sur origin/main.
- Bancs `scripts/bancs/achats-trois-etats.cjs` et `scripts/bancs/ventes-quatre-cases.cjs` : 390 tactile et 1512, clair et sombre,
  cas `vide`, `jeu`, `gros` (200 annulés et 200 retours) : 228/0 et 180/0 ; captures regardées (hors dépôt).
- `onglets-v3` (Ventes, Achats) : 0 défaut ; la case de Ventes et d'Achats au rayon 20 (maquette 09). « En cours » d'Achats attend
  les colis lus (au plus 15 s) : avant, « En route » sautait de 369 px (layout-shift 0,19).
- `ventes-annulees-filtres` adapté (« Toutes » dans « ⋯ », « Annulées » est une case) : 51 verts / 17 rouges, tous à 390 ;
  sur origin/main le même banc : 48 / 20, tous à 390 (la barre Plateformes · Comptes rangée dans « ⋯ » depuis la v4).
- Le tableau de Terminées · Annulées · Retours montre d'office la colonne Site (logo) ; « Commandes annulées » n'est plus une
  entrée dans « À régler » (c'est la case).
