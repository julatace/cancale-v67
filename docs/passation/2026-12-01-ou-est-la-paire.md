# 1er déc. 2026 — « Où est la paire ? » (lot `claude/ou-est-la-paire`)

Validé par Julien le 1er déc. : « tout doit être parfait », « pas de frictions », peu de texte, beaux boutons.

## Ce que Julien voit

Une vente arrive. D'**un toucher**, une feuille montre en très grand :

- le **N°** (plaque gravée, 64 à 128 px selon l'écran) ;
- le **meuble**, puis deux grandes tuiles **Rangée** et **Case** (pour une pile : **Colonne** et **Boîte**, comptée depuis le bas) ;
- le **mini-plan** du meuble, SA case seule allumée à l'encre (les autres cases, prises ou vides, se ressemblent — revue du coordinateur : rien de gris à expliquer) ;
- aucune phrase qui redit les tuiles (la phrase « rangée 2 depuis le haut… » est retirée : une phrase par bloc) ;
- **Voir dans le Stock** : l'écran Stock s'ouvre sur ce N° (la surbrillance du Stock, `locate`).

Sans place connue : **Pas rangée**, la raison (pas de case notée, meuble disparu, case hors du meuble, aucun meuble créé) et
**Ranger dans le Stock**. Un N° porté par deux paires : **aucune case** (elle pourrait être celle de l'autre), aucun geste
vers le Stock — « regarde le carton ».

Où se trouve le toucher :

| endroit | geste |
|---|---|
| pop-up d'une vente (N° posé par le serveur) | bouton « Où est-elle ? » (contour, à côté du plein « Voir ») |
| ligne d'une vente à expédier (Ventes, écran natif) | balayage ⇒ « Où est-elle ? » |
| fiche d'une vente (détail) | rangée « Où est-elle ? » en tête des gestes |
| fiche de la paire (N°) | la ligne « Rangement » : rangée ⇒ la feuille ; pas rangée ⇒ le Stock, pour la ranger |
| ancienne liste Colis/Ventes (Comptabilite.jsx) | l'emplacement « Étagère A · r1 c3 » et la fiche se touchent |

## Les règles (rien de neuf)

- La place = `emplacementDe` de « la paire à sortir » (src/paireASortir.js) : la case de CE N° dans `vrm_slots`, par
  `cleNum` (« 007 » = « 7 »), jamais un titre. Module : `src/ouEstLaPaire.js` (pur) ; feuille `src/OuEstLaPaire.jsx`,
  chargée à la demande par `src/OuEstLaPaireHote.jsx` (monté dans `AppCoeur`, écoute `vrm:ou-est`).
- Chaque écran donne un N° trouvé PAR IDENTITÉ (`r.num`, `num`, `e.numero`, `p.num`) — l'audit le vérifie.
- Lecture à l'ouverture : `vrm_slots`, `vrm_meubles`, `vrm_num_doublons` (la même que Ma journée). Rien n'est écrit.

## Preuves

- `node scripts/audit-ou-est-la-paire.cjs --prouve` : 50 paires au MÊME titre ⇒ 50 cases justes ; « pas su » dit
  (6 raisons) ; mini-plan à une case ; appels par identité ; hôte monté ; feuille à la demande. 4 mutations ⇒ rouge.
- Banc `scripts/bancs/ou-est-la-paire.cjs` (390 tactile et 1512, clair et sombre) : pop-up ⇒ feuille du N°12 (rangée 2,
  case 3), N° ≥ 60 px, une case allumée, cibles ≥ 44 px, « Voir dans le Stock », pas rangée, doublon, Échap, ×, rien
  d'écrit, aucune erreur. Rouge sur `main` (le bouton n'existe pas).

## ÉTAT À LA REPRISE

Livré (voir la PR du lot). Geste de Julien : aucun. Idée non faite : un bouton visible sur chaque ligne de vente (au lieu
du balayage) — refusé ici pour ne pas charger la ligne (« peu de texte »).
