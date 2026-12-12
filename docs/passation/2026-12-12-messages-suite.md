# 12 déc. 2026 — Messages, suite (branche `claude/messages-suite-12dec`)

Suite du lot « messages » (`2026-12-12-messages.md`, PR #2021), demandée par la session de coordination : les restes
qui n'appartiennent à aucun autre lot. Base inventée des bancs, 390 tactile et 1512, clair et sombre.

## Fait

1. **Favoris au téléphone : l'envoi se suit et s'arrête SUR l'écran** (le plus grave). Pendant un envoi (1/4, Vinted en
   pause), l'écran Favoris v4 ne montrait que « Écrire à N personnes » et « À écrire ». Le compteur, l'état, Pause,
   Tout arrêter, Relancer et l'état de chaque favori n'étaient que dans la feuille du « ⋯ ». Le banc `favoris-depuis-vrm`
   le disait depuis le 9 déc. : **24 rouges à 390 sur origin/main**. Maintenant un bloc « Cet envoi » se pose au-dessus
   de « À écrire » dès qu'un lot existe (`p.total > 0`, sa fin comprise) : les pilules d'état (n/N, Vinted · reprise,
   compte à rebours, refus), Pause ou Reprendre · Tout arrêter · Relancer (deux par rangée), et une rangée par favori du
   lot avec sa pastille (✓ Envoyé · heure, En cours, En attente, Pas parti). La feuille ne les répète plus pendant ce
   temps. `src/favorisPilote/pilote.js` : chaque ligne porte `dansLot`. Mêmes commandes, mêmes portes : rien de neuf ne part.
2. **Carte d'offre, extension pas à jour** : Accepter et Refuser étaient gris sans raison sur la carte. Une ligne
   (`PasConnectee`, cadenas + « Extension à mettre à jour ») se pose maintenant sous les boutons dès que la porte dit non
   (`src/agir/Agir.jsx`, `GestesOffreVinted`).
3. **À l'ordinateur, le titre « Messages » touchait la ligne du robot** (0 px) : 12 px d'air
   (`.vrm-rc-ici[data-robot-ici="messages"]`, `src/conseils/conseils.css`).
4. **Bancs** : `messages-justes` mesure maintenant aussi les réponses rapides (un toucher remplit le champ, rien ne part ;
   « Envoyer » dépose UNE commande avec ce texte, au nom du compte), la raison sur la carte d'offre et l'air sous le titre.
   `favoris-depuis-vrm` : au téléphone la rangée se coche en la touchant (maquette v4) et un déjà contacté n'y est pas :
   le contrôle « jamais de case sur un déjà contacté » le juge sous cette forme, sans relâcher la règle (à l'ordinateur,
   inchangé).

## Preuves
- `favoris-depuis-vrm` : 30 rouges sur origin/main (24 au téléphone + 6 du pluriel corrigé dans #2021), **78 verts, 0 rouge** après.
- `messages-justes` : sur l'ancien build, rouges « air sous le titre » (0 px) et « la carte dit pourquoi » (aucune ligne) ;
  **32 verts** après. Mutation : l'événement `vrm:agir-remplir` cassé dans une copie du build ⇒ les deux contrôles des réponses
  rapides rougissent.
- Verts : audit-traduction, audit-traduction-appels, audit-pluriels-croises, audit-messages-parfaits, audit-style-vintex,
  audit-actions-app, audit-boutons, audit-icones, audit-quoi-de-neuf, audit-article-pas-paire, audit-favoris-requetes-vintex.
- Captures : `docs/captures-revue/messages-suite/{avant,apres}/`.

## Laissé (lot « une seule vérité »)
La carte « Tout va bien », la pastille « … en cours de lecture » posée au-dessus de la barre du bas (elle recouvre le bas de
la liste des favoris au téléphone), « Favoris » dans la barre latérale et en pilule.

## Geste de Julien
Aucun. Changement visible ⇒ PR non fusionnée.
