# 29 nov. — Aujourd'hui plus léger (lot `aujourdhui-leger`, branche `claude/aujourdhui-leger`)

Deux rouges/limites sur `main` (755ca69) : le banc `aujourdhui-moins-texte` rouge (mots rendus 198/221 pour un budget de
139/157, 390/1512 px) et `budget-vitesse` sans marge (Ma journée 2 007–2 008 / 2 008 Ko, Ventes 1 966 / 1 966 Ko).

## 1. La carte « N° à écrire » repliée en plaques

Mesuré : avant `boutons-donnees` (faff521) la carte valait 12 mots (« 24 N° à écrire · 252, 253, 258, 259 +20 · Voir ·
C'est écrit ») ; la liste par rangées (« Écris N° 252 à sa place · Article sans titre · nouvelle annonce · C'est fait » ×5,
« Voir les 19 autres N° », « Tout est fait ») en valait 77 — la même phrase sur chaque ligne (§7 : c'est UNE phrase).

- Sur Aujourd'hui (`CarteNumerosAEcrire`, src/App.jsx), la carte REPLIÉE montre chaque N° comme sur le carton : une plaque
  (le chiffre seul, le titre dit « N° à écrire »), l'ancien N° barré quand il y en a un, et SON ✓ (« N° 252 écrit » au
  lecteur d'écran, 44 px) ; « +20 » et chaque plaque déplient la liste détaillée d'avant (photo, « Écris N° 252 à sa place »,
  article, raison, « C'est fait », la règle « Barre l'ancien N° ») ; « Tout est fait » reste. Stock garde la liste détaillée.
  Mêmes `data-*` (`data-numero-a-ecrire`, `data-numeros-fait`, `data-numeros-voir`, `data-numeros-ecrits="journee"`).
- La pastille « 5 » posée sur la pile des annonces disparues est retirée : le titre à côté dit déjà « 5 annonces disparues »
  (§7, le même nombre deux fois).
- Banc : 390 px 198 ⇒ 130 mots (≤ 139), 1512 px 221 ⇒ 153 (≤ 157), clair/sombre, style actuel et monochrome : 112 verts.
  Le banc n'est pas modifié.

## 2. Budget de vitesse : de la marge, budgets inchangés

Mesure par la couverture du JS (Chromium, Aujourd'hui et Ventes à 390 px, build avec cartes de source) : dans le morceau
`Comptabilite` (chargé par les deux écrans), `CarteRelais.jsx` pesait 100 Ko minifiés pour 1,5 Ko exécutés.

Sortis du démarrage (chargés quand ils se montrent, `lazySur` / `aLaDemande*` ; leurs feuilles de style étaient déjà
importées par App.jsx, la cascade ne bouge pas) :
- la colonne « À retirer » de Colis (`ColonneRetirer`, src/CarteRelais.jsx) — le sélecteur de villes, lu dans le rendu,
  vit maintenant dans `src/villesRetrait.js` (déplacé tel quel, CarteRelais le réexporte) ;
- le mode dépôt (`ModeDepot`), la feuille de baisse en série (`BaisseSerie`), les réponses rapides d'une conversation
  (`ReponsesRapidesApp`), le dossier de litige (`dossierLitige.js`, importé au geste dans `fabriquerDossierLitige`) ;
- le centre de notifications (`CentreNotifs.jsx` et, par lui, `natif/TableauTravail.jsx`) : la feuille s'ouvre d'un geste.

Résultat (`budget-vitesse`, ECRANS=journee,ventes,annonces,achats) : Ma journée 2 008 ⇒ 1 964 Ko (≤ 2 008), Ventes 1 966 ⇒
1 921 Ko (≤ 1 966), Annonces et Achats 1 885 Ko. `audit-villes-colis` H5 lit la règle là où elle vit désormais
(villesRetrait.js, importée par CarteRelais ET Comptabilite ; une copie locale rougit).
