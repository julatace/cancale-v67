# Bancs réparés — 17 déc. 2026

Branche `claude/bancs-reparés-17dec`, partie de `main` à d54d2a71 (avant le train #2226, pas encore fusionné au moment d'écrire).
Règle suivie : pour chaque banc rouge, décider qui a tort. Si c'est l'écran, on corrige l'écran au plus court. Si le banc lit une ancienne forme d'un écran juste, on vérifie la MÊME exigence à sa nouvelle place. On n'affaiblit rien, on ne supprime rien, on ne monte aucun seuil. Un cas qui demande une décision reste rouge et il est nommé ici.
Mesures : `dist/` de la branche, `BANC_DESIGN_V2=defaut`, `NODE_OPTIONS=--require=scripts/bancs/_garde-reseau.cjs` (comme la CI). « Avant » = l'arbre de `main` d54d2a71.

## Réparés

| banc | avant | après | cause | côté corrigé |
|---|---|---|---|---|
| numeros-remise-a-zero | 3 rouges | vert | Décision du 14 déc. « numeros-partout » : toute annonce reçoit un N° neuf, même avant la coupure ou sans date. Le banc attendait encore la règle d'avant. Le segment « lettres » est maintenant un `role="radio"`. | banc (section A réécrite sur la règle du 14 déc. : ordre de mise en ligne, jamais « B30 » redonné, N° distincts, pool brûlé ; section G : clic sur le radio) |
| deux-appareils | plantage (« Ton prénom » introuvable) | A et B verts ; C rouge (6, voir plus bas) | (1) Le prénom vit dans la sous-page « Photo et prénom » (`data-sous-ouvrir="mon-profil"`). (2) **Défaut d'écran** : sur un appareil neuf, le thème venu du nuage (`vinted_dark`, `vrm_apparence`) n'était appliqué qu'au rechargement. | banc (1) ; **écran** (2) : `src/App.jsx` AppCoeur relit les deux clés dans `onCloudReady`, sans écraser un choix déjà posé |
| bugs-iphone-10dec | 3 rouges (B5 ×2, B9 sombre) | vert | B5 : « Photos » (Menu et « + ») ouvre maintenant le studio photo, plus la feuille « Nouvel article ». B9 : **défaut d'écran**, l'état vide « sans compte » perdait son titre et sa ligne, parce que `haut` est un fragment toujours présent même quand rien ne s'y affiche. | banc B5 (même feuille, son plein `data-ea-reserver`, ouverte par « + » → Mes N° en attente → Nouvel article) ; **écran** B9 (`src/natif/ecrans/Aujourdhui.jsx` passe toujours titre et ligne ; `src/natif/v4.css` les cache seulement quand « Bien démarrer » est rendu) |
| ordi-sobre | 2 rouges (H, clair et sombre) | vert | **Défaut d'écran** : dans le tableau des Ventes, le logo de la colonne « Site » était centré dans sa boîte de 24 px, 7 px à droite de l'en-tête. | **écran** : `src/plateformes/marque-site.css`, logo seul aligné au début dans `.n-tt-td[data-tt-col="site"]` |
| visuel-annonces | 4 rouges + plantage | vert (96+) | (1) Le harnais n'avait pas l'ordre des couches CSS de l'app : la pilule active était encre sur encre (1,01:1), une fiction du harnais. (2) Il n'avait pas la source de textes `annoncesV4` : les clés brutes s'affichaient. (3) La rangée v4 porte l'étiquette N° en `.n-ar-etiq[data-inv-n]` et « ♡ n » en `.n-ar-v4-fav`. « Sans N° » est dans la feuille « ⋯ », « Trier par » dans Filtres, et le glisser ajoute « ⋯ » après Baisser et Republier. Le logo est sur chaque rangée depuis le 14 déc. (Julien : « laisse bien les logos »), car la liste v4 n'a plus d'intertitre de compte. | harnais (`outils/visuel-annonces/index.html` et `banc.jsx`) et banc (mêmes exigences aux nouvelles places ; l'étiquette doit aussi AFFICHER le N° de sa fiche, une exigence de plus) |
| argent-graphiques | 16 rouges | 9 rouges | Une partie venait du banc : l'exemption « 0 € n'est pas un nombre redit » ne reconnaissait pas « 0,00 € ». Le reste, ce sont de vrais doublons (voir plus bas). | banc (zéro écrit au centime exempté, le même zéro) |

Preuves « rouge avant » : les journaux de `main` d54d2a71 sont rouges sur chaque contrôle cité. Pour les corrections d'écran, les bancs n'ont pas été touchés (ordi-sobre H, bugs-iphone B9, deux-appareils B : le thème allait dans le mauvais sens avant le correctif `App.jsx` et va dans le bon après, même banc).

## Encore rouges : décision attendue ou travail plus long

- **argent-graphiques (9)** : G4 « aucun montant écrit deux fois ».
  - Mois, 6 vues : « Vendu en décembre 524,80 € » (`venduM`, `src/ecrans/Compta.jsx` vers la l. 4511) est redit par le graphique « Ventes finalisées en décembre 524,80 € » quand rien n'est en attente. Faut-il cacher la ligne « Vendu » quand elle égale le finalisé ? C'est une décision produit.
  - « 205,00 € » apparaît deux fois : les ventes d'un compte et les achats du mois (−205,00 €). Deux notions différentes qui tombent sur le même montant dans les données inventées.
  - « 269,00 € » dans un cas, « 240 000 € » dans le cas six chiffres : même nature.
  - Je n'ai ni changé les données du banc ni affaibli la règle.
- **deux-appareils C (6)** : « ⋯ Outils → Compléter les prix d'achat » / `[data-fillbuy]` n'existe plus dans Annonces v4, remplacé par l'atelier « Compléter » (`ouvrirCompleter`, `src/completer/`). Porter C demande de réécrire le scénario sur l'atelier. Pas fait.
- **argent-parrainage (12)** : la prévision « À ce rythme, … finira vers » (`PrevisionLigne`, `PrevisionMoisCarte`, `src/ArgentPlus.jsx`) n'est rendue que par l'ancienne journée (`Comptabilite.jsx`) et l'ancien Statistiques (`Stats.jsx`). Ni Aujourd'hui v4 ni Argent v4 ne la montrent. La remettre (et où) est une décision produit.
- **argent-a-venir (29)** : le résumé `section.vrm-a-venir` n'existe plus sur Ventes et Ma journée v4. Argent v4 a « À venir » (`AVenirCartes`, `ArgentMois.jsx`). R1 et R6 sur Ventes et Journée demandent une décision. La partie Argent pourrait se porter.
- **iphone-reprise (14)** : `[data-compte-puce-choisi]` est absent d'Achats v4 (R1) ; `[data-colis-section="achats"]` est absent ; O3 lit l'ancienne grille `.sj-journee[data-sj-ordi]` (10). Pas porté.
- **revue-ux (11)** : c'est la forme d'avant la v4 (A7, A9, A13, F11, M, S30). Pas porté.
- **ventes-verre (14)** : ce sont les maquettes « verre » du 15 nov. (segment À expédier · En route · Toutes, cases cochées d'office, « Imprimer les N », place dans le Stock, étapes sur preuve, fiche, code de retrait).
  - `ventes-entete` (branche `claude/ventes-entete-17dec`, pas sur `main`) couvre l'en-tête et les rangées de Ventes. Il ne couvre PAS K, E, P, R, F, A.
  - `note-acheteur-vu` n'existe pas sur `main`.
  - Il n'est donc pas « entièrement couvert ». Je ne l'ai ni porté ni supprimé : le coordinateur décide.
- **vc-favoris-robot (2, W5)** : défaut d'écran dans l'extension. Depuis le 12 déc. (Santé fondue dans Accueil, `MIGRE_ONGLET6`), le diagnostic du dernier refus (`vcFavDiagHtml`) ne s'affiche que dans `noteAccueilHtml` → `santeHtml`. `noteAccueilHtml` rend '' sans compte Vinted, donc sur une page Vestiaire le dernier refus n'est dit nulle part (`vinted-sync-extension/vrm-badge.js` vers les l. 7557–7632). La correction demande une version et un zip. #2229 (favoris, ext. 5.690) touche cette zone, donc à re-mesurer après #2229 (train 2). Pas touché ici.
- **ventes-largeur** : vert sur mon passage (25 ✅). Les rouges vus par le coordinateur sont aléatoires et je ne les ai pas reproduits.
- **sante-comptes** : laissé à l'agent intendant.

## Fichiers touchés

Écran : `src/App.jsx` (thème relu du nuage), `src/natif/ecrans/Aujourdhui.jsx` et `src/natif/v4.css` (état vide), `src/plateformes/marque-site.css` (colonne Site).
Harnais : `outils/visuel-annonces/index.html`, `outils/visuel-annonces/banc.jsx`.
Bancs : `numeros-remise-a-zero`, `deux-appareils`, `bugs-iphone-10dec`, `visuel-annonces`, `argent-graphiques`.
