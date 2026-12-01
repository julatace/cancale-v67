# 30 nov. — La phrase des photos : une voix visible, décidée sur la session ; banc photos-vinted O/N refaits

Branche `claude/photos-phrase`. Suite de `2026-11-30-ci-regles.md` (ce que le banc photos-vinted rapportait). Geste de Julien : aucun.

## 1. « voir son message plus bas » sans message (défaut de l'app, banc U)
Extension muette : la phrase d'Aujourd'hui laissait le geste à « son message plus bas » (`muette-ailleurs`), alors
qu'aucun bandeau n'était à l'écran. `useVoixExt` inscrivait la voix dès que le bandeau était MONTÉ — y compris rendu
`null` (`seulement === 'relais'`), dans un écran gardé monté mais caché, ou dans une liste en `display: none`.
**Correction** : `useVoixExt(code)` rend une ref posée sur le bandeau (`RaisonBordereauxGrises`, `RaisonPublication`) ;
la voix ne s'inscrit que si l'élément a une boîte visible, suivie par `ResizeObserver` (elle part quand un ancêtre se
cache, revient quand il réapparaît). Sans bandeau visible, la phrase porte elle-même le geste (« recharge cette page »).

## 2. La phrase se décidait sur les photos de l'écran qu'on QUITTE (vrai défaut)
Depuis 1ad1e7dbc, la phrase n'apparaît sur Aujourd'hui que si elle est décidée à l'arrivée. Mais `decision()` ne compte
que les photos MONTÉES — à l'arrivée, encore celles de l'écran quitté (celles d'Aujourd'hui s'inscrivent après la
première image). Conséquences : jamais dite en ouvrant l'app sur Aujourd'hui, ni en arrivant de Réglages ou de Ventes
« À envoyer » (2 photos), même avec 9 photos mortes sur Aujourd'hui.
**Correction** : `decision({ session: true })` (src/photosVinted.js) applique la même règle à toutes les photos vues dans
la session. À l'arrivée, la phrase est décidée sur la session ou sur les photos montées ; ensuite elle ne tombe que si
les photos montées ICI s'affichent (`extension`, `liens`) — trop peu de photos ici (`isolees`) ne la fait pas taire. Elle
reste posée dès la première image (rien ne bouge). `audit-photos-vinted` : un cas de plus (arrivée sans photo montée).

## 3. Banc photos-vinted, scénarios O et N
Le banc servait `/assets/` sans en-tête de cache et un navigateur neuf n'avait chargé que l'écran ouvert : hors ligne,
Aujourd'hui (chargé à la demande) tombait sur « Mettre à jour VRM ». Désormais : `/assets/` immuables comme en
production (vercel.json), et `prechargerCode` demande chaque fichier de code AVANT la coupure sans monter aucun écran
(comme l'app installée qui les a déjà) — aucune photo n'est demandée. O : hors ligne, la coque le dit, Aujourd'hui n'a
pas de copie (aucune liste de photos montée), puis au retour les 9 photos reviennent sans recharger. N : jugé sur le
repère (`data-hors-ligne*`), plus sur le libellé (« Hors connexion »). L'astuce « Toutes » sur Ventes est retirée : le
correctif 2 suffit.

## 4. Retouches du banc après le correctif
- Un seul passage par Aujourd'hui (la session décide) ; trois passages espacés de 3 s seulement là où l'écran mesuré
  n'a pas assez de photos mortes et où la cause se remesure (S Ventes, U replié).
- H : les photos se mesurent pendant la coupure SANS passer par Aujourd'hui (le passage durait ~4 s et le témoin, à
  20 s, partait encore dans la coupure puis reculait de 40 s), la phrase se lit juste après le retour du réseau.
- T390 : la phrase est sur Aujourd'hui, dont les photos s'affichent (l'extension ne refuse que celles de Ventes) : elle
  n'a pas à y être dite. Le scénario est réel quand les photos de Ventes attendent ; si la phrase est dite, c'est « refus ».
