# 29 déc. — revue « achats » : les constats corrigés

Branche `claude/v18-rv-achats-29dec` (depuis `claude/v18-suite-28dec`). Extension inchangée (5.818.0).
Aucune donnée réelle dans le dépôt, aucune écriture en base.

## Le prix d'achat posé depuis le reçu (`src/prixAchatRecu.js`, décision « 2 oui »)
- Une saisie n'est plus jamais écrasée, où qu'elle soit : prix de la ligne, prix par N° (`vinted_buyprice_by_num`,
  par `cleNum`), fiche du même N° pour une vente.
- Un lot n'est jamais divisé : un achat dont le nombre d'articles n'est pas su (`nArticlesTx`) ⇒ rien ; « à saisir »
  et « lot » de la fiche respectés ; les articles des fiches neuves et des autres sites comptent dans le lot.
- Un reçu qui n'est pas de Vinted (expéditeur imité, autre site, inconnu — lu par `api/email-inbound.js`, projeté
  `expediteur` dans `SELECT_RECUS_ACHAT`) ne pose aucun prix (`recuDeVinted`).
- La provenance suit le prix : une saisie (vente, numérotage) efface `buyPriceSource`/`buyPriceRecuTx` ; une
  répartition payée les pose (`division`) et son annulation les remet.
- Délier un achat retire aussi le prix venu de SON reçu, et le prix par N° qu'il avait posé (`opPrixParNumDelier`,
  annulable : `avantDelier`) — partout (Achats, fiche, En attente, Avant publier).

## Chiffres
- Un lot relié en partie ne compte plus le total du lot comme achat d'un article (`montantAchat`, option `nombre`).
- Le coût d'achat lu se recalcule quand les fiches changent.
- « Diviser un achat » n'écrit plus deux fois le total.

## Textes et vitesse
- Reçu imprimable, facture jointe, achats en double, articles d'une vente en lot, calculette, achats hors
  plateforme, suivi ajouté à la main, achats Vestiaire en route : par `tr()` (clés `ra29.*`, 5 langues,
  `src/i18n/langues/<l>/revueAchats29.js`). Les valeurs rangées (source d'un achat) ne changent pas.
- La ventilation d'un reçu est lue une fois par ligne (`VENT_PAR_RECU`) ; l'index des annonces des lots est un
  `useMemo` ; les options des filtres d'Achats ne se comptent que quand « Filtres » est ouvert (`RenduDiffere`).

## Pas fait (restants)
- n° 18 et 20 de la revue : les lignes de la vitrine d'Achats (`lignesP`, `moisV`, `aRelierV`, les `Set` passés en
  propriété) se refont à chaque rendu. Ce code vit dans une fonction appelée au rendu, sans hook possible : le sortir
  demande de déplacer le bloc entier dans un composant — à faire avec un banc de rendu d'Achats.

## Audits renforcés (mutations prouvées)
`audit-prix-achat-recu` (24/24 mutations, le banc de mutation copie maintenant les écrans), `audit-achats-lot`,
`audit-chiffres-alignes` (A3b, A9), `audit-relier-fiable` (D4), `audit-prix-numerotage` (E2b),
`audit-garde-liens`, `audit-achats-sourcing` (L13b). `audit-mondialrelay-serveur` rend la promesse du suivi avec
le vrai dictionnaire français.

Geste de Julien : aucun.
