# 1er janvier 2027 — l'affichage sans défaut (branche `claude/v22-affichage`)

Partie de `claude/v21-b` et `claude/v21-webkit`, réunie avec `claude/v22`. WebKit ne s'installe pas dans ce conteneur : chaque défaut est
reproduit et mesuré sous **Chromium** (390 px, processeur ralenti) ; la CI WebKit tranche. Aucun seuil assoupli, aucune fonction retirée,
la mise en page d'« Aujourd'hui » sur iPhone inchangée, l'extension inchangée.

| point | cause | correction | avant → après |
|---|---|---|---|
| 1 · Argent, première ouverture : tout descend de 16 px | l'écart (« + … % ») passait à la ligne avec une police plus large | il tient sur une ligne quelle que soit la police (`73b5eb0217`) | 16 px → 0 ; CI WebKit verte |
| 2 · Achats, réseau lent : la carte du point se recompose | l'écran se rendait avant sa feuille de style | un morceau attend les feuilles demandées par la copie (`src/feuillesEnRoute.js`, `a3e3c3ed18`) | 27 px → 0 |
| 3 · eBay au retour, puis les bancs rouges | l'en-tête changeait de hauteur ; Litiges (1512), lignes grises d'Annonces | `bbee16ca79`, `1690755e34`, `66a5299ebb`, `54a0be7d8f` ; banc `copie-ecran` : `0dae1ae265` | 7 px → 0 |
| 4 · poids de la première ouverture | les blocs qui ne montrent rien téléchargeaient leur code avant l'écran | `apresPremierEcran` (`src/lecturesEcran.js`) : ils partent après | 2 576 Ko en 329 fichiers → 2 504 Ko en 317 |
| 5 · Ventes visibles en 3,1 s | un ancien bloc caché retenait l'écran jusqu'à l'arrivée de son code | `LectureMuette` (`src/AttenteEcran.jsx`, `d75b989a49`), banc `bloc-cache-ne-retient-pas` | 1 812 ms → 0 |
| 6 · trop de lectures au repos | chaque appel au relais Vinted faisait oublier toutes les lectures ; la cloche relisait sans rythme | `cc0d03fa25` puis `2e794c48af` | 1,4 à 1,7 → 0,8 à 1 par minute |
| 7 · Achats, réseau lent : tuiles et colis | voir ci-dessous (`08bc31ea59`) | | rouge 4 fois sur 6 → vert 8 sur 8 |
| 8 · Favoris sans aucun favori | les cases et la liste d'attente partaient, tout remontait | la place des cases reste ; « Filtres et autres sites » attend la fin de la lecture | `parcours-iphone`, saut mesuré : 0,262 (rouge 3 fois sur 3) → vert |
| 9 · Menu et scanner lents au premier toucher | leur code partait au toucher | prêts au repos après le premier geste (36 Ko) | fichiers de code demandés au toucher : menu 5 → 0, scanner 2 → 0 ; scanner 213 → 114 ms ici, menu sans gain net ici (173 et 237 ms, puis 238 et 144) |

## Point 4 : ce que les mesures disent vraiment
À froid, jusqu'au premier écran utile d'Aujourd'hui (médianes) : **4G 18,9 s avant comme après** (8 passages chacun, alternés), **3G 37,2 puis
36,3 s** (3 passages chacun, l'écart est du même ordre que le bruit). Le poids baisse de 3 %, le temps ne baisse pas de façon sensible.
Le gros reste : le morceau App (41 % utilisé au premier écran), Comptabilite (33 %), les listes communes (37 %). Les découper est un chantier
à part, risqué (elles portent presque tous les écrans) : pas fait ici. Précharger la vitrine d'Achats a été essayé : plus lent, retiré.

## Point 7 : trois causes
1. Un morceau **préchargé** (`lazySur(...).precharger`) se disait prêt sans attendre la feuille de style demandée par la copie. Explication
   probable des trois tuiles (« Aujourd'hui », « Cette semaine », « Ce mois ») passées de deux rangées à une sous WebKit.
   `scripts/audit-feuilles-en-route.cjs` : rouge avant, vert après.
2. Une copie arrivée tard gardait le délai d'un écran **sans** copie (1,8 s au lieu de 6 s) : des blocs gris la remplaçaient.
3. La copie partait dès les colis lus, avant les annulés : tout redevenait gris environ 1 s.

Pas prouvé : le saut exact des tuiles n'a pas été reproduit sous Chromium ; la CI WebKit le dira.

## Les durées du parcours sous WebKit (P10)
Rouges dans la CI : menu 1 997 ms, ventes 1 402, annonce-ouverte 1 328, imprimer 1 317, scanner 1 182, parametres 1 156,
ventes-avant-arriere-plan 1 692, lent-recharge 5 452. Relevé toucher par toucher (`_p10`, temporaire) :
- **menu, scanner** : code téléchargé au toucher → prêt d'avance (point 9). Le gain du menu n'est pas mesurable ici ; il lui reste sa feuille de style (`v4-menu.css`), demandée au toucher. À relire dans la CI.
- **parametres, imprimer** : même cause, pas préchargés (Paramètres pèse 300 Ko). Ici 359 et 467 ms.
- **ventes, ventes-avant-arriere-plan, annonce-ouverte** : plus rien n'est téléchargé, c'est du calcul d'écran (300 à 450 ms ici). Pas corrigé.
- **lent-recharge** : la barre n'est dessinée qu'après une première réponse de la base, retenue 3 s exprès par le banc ; le reste est le
  démarrage de l'app (0,7 s ici, 2,4 s sur la machine de la CI). Pas corrigé.

## Vus, hors de la zone
- `iphone-reprise` **B5** « menu ouvert, toucher E-mails y va et le ferme » : rouge.
- `audit-revue-argent-resume` **R2** : déjà rouge sur `claude/v21-b`.
- Messages est à 1,0 lecture par minute : vert, sans marge.
