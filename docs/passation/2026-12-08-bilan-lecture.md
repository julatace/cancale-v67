# 8 déc. 2026 — « Ajouté à VRM » et la lecture vue (ext. 5.584.0, `bilanlecture`)

## Ce que Julien a demandé
- « je veux que on soit accompagné quand on branche l'extension à Kops, à Vinted, on doit voir en pop up les informations
  ajoutées à VRM afin de voir s'il y a des anomalies ».
- « sur l'extension dans Kops on doit voir une animation qui prend toutes les infos de Kops et qui vont dans l'extension ».

## Ce qui est livré
- **Le bilan** (`background.js`, bloc `<bilan-lecture>`) : après CHAQUE écriture d'une passe de lecture, par source et compte
  (`t1`/`t3` Kops, `t2` V-tools, `vinted` + le pseudo du compte de l'onglet) :
  nouveaux (achats, ventes, annonces), mis à jour, comptes trouvés (dont « sans achat »), écartés avec leur raison, anomalies.
  Tout vient du **résultat de l'écriture** :
  - Kops : `tiersAppliquer(o, q, trace)` (par identité : nouveau, mis à jour, identique ; l'empreinte ignore l'ordre des clés et
    les dates de lecture) ; la base muette ou un refus ⇒ nouveaux `null` (« pas su »), jamais 0 ;
  - vinted.fr : `pageActiveFetch` garde ce que chaque `storeHarvestRow` a répondu ; « nouveau » = jamais rangé par CE navigateur
    pour ce compte (`vrmCmdConnus`, et `vrmBilanVus` pour les annonces) ; jamais rangé ici ⇒ « pas su (première lecture ici) ».
  - Anomalies : écartés > 0, lecture plus courte (`plus-pauvre`), 404/403 sur une lecture, forme jamais vue, états « à vérifier »
    (`cmdLecture`), prix vus pas posés (incertains), écriture refusée, base muette.
- **Montré** : la 1re fois par source et compte, puis seulement si quelque chose a changé ou s'il y a une anomalie.
- **La page** (`vrm-bilan.js`, ombre fermée, hôte `pointer-events: none`) : chaque rangée qui porte l'identité lue (lien,
  texte exact, image au même fichier — jamais une ressemblance) reçoit un contour ardoise et une coche, un jeton (la photo, sinon un
  point) glisse vers la pastille VRM en bas à droite, dont le compteur monte ; une rangée écartée reçoit « écarté » (neutre, la
  raison au survol ou au toucher). Puis la carte « Ajouté à VRM » : le compte, les chiffres, une ligne par anomalie, « Voir dans
  VRM » (Achats, Ventes, Comptes, Annonces). Fermée seule (12 s, 20 s avec une anomalie, en pause au survol) ou sur la croix.
  `prefers-reduced-motion` : aucun mouvement, les contours et le compteur seulement. Enregistrée sur l'outil (`vrm-tiers-bilan`,
  4e script) et sur vinted.fr (manifeste).
- **Les écartés de Kops** gardent leurs identités (chiffres et raison seuls : `tiers-forme.js` → `tiers-relais.js` →
  `tiersPaquet().ecartesIds`) pour la marque de la page ; jamais rangés.
- **Le panneau** (popup) : « Ajouté à VRM », le dernier bilan des 4 dernières sources.
- **L'app** : Réglages → Extension, groupe « Ajouté à VRM » (`src/extension/BilansLecture.jsx`), lecture seule de la ligne
  `bilan_lecture_{owner}_{source}_{compte}` (petite : aucune identité, aucun titre).

## Preuves
- `scripts/audit-bilan-lecture.cjs` (le vrai fond) : K Kops (2 nouveaux écrits, 7 comptes dont 6 sans achat, écartés et leur
  raison, prix incertain, lignes = identités ; passe identique ⇒ rien montré ; 1 nouveau + 1 état changé ; base muette ⇒ « pas
  su ») ; V vinted.fr (compte de l'onglet, première lecture ⇒ « pas su », l'élément sans n° de transaction « écarté », état
  jamais vu « à vérifier », ensuite 1 vente neuve). Rouge sur 5.583 (11) ; mutations `touslus`, `zero`, `toujours`, `ecart`,
  `premiere` rouges.
- `scripts/bancs/bilan-lecture.cjs` (vrai `vrm-bilan.js`, vrai `popup.js`) : la page reste cliquable pendant la lecture, 10
  contours + 2 « écarté », compteur à 10, carte (2 anomalies), « Voir dans VRM » → Achats, croix ≥ 44 px, mouvement réduit,
  passe identique sans carte, panneau. Captures 390 et 1512 ; `BILAN_VIDEO=1` : vidéo 10 s (1512, échelle 2) et GIF.

- `scripts/bancs/bilan-lecture-app.cjs` (vrai `dist/`, faux Supabase du banc) : Réglages → Extension, groupe « Ajouté à VRM »
  à 390 et 1512, clair et sombre (2 rangées, anomalies comptées, « pas su » jamais 0, aucune phrase de plus de 8 mots, aucun
  orange), puis la cible de « Voir dans VRM » (Achats). Captures prises sur un build qui contient #1863 (dessin v3 des onglets).
  Mutations `groupe-absent`, `pied-long`, `passu-zero` rouges.
- Dessin v3 (règle de Julien du 8 déc. : rien de l'ancien dessin) : carte ardoise, aucun orange, « Voir dans VRM » = icône + verbe,
  croix 44 px, pied du groupe en 5 mots.

## Pas fait
- « Le compte de Kops diffère du compteur de la page » : aucun compteur de la page de l'outil n'a été mesuré ; pas lu, pas
  deviné.
- vinted.fr : les rangées de « Mes commandes » ne sont marquées que si la page montre le n° de transaction ou la photo exacte (forme
  de la page pas mesurée) ; sinon le compteur et la carte seuls.
