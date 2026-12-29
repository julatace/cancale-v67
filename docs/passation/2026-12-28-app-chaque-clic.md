# 28 déc. 2026 · Chaque clic de l'app fait ce qu'il dit, une fois (lot v18-clics-app)

Julien, 28 déc. : « tu dois tester chaque bouton, chaque truc ». Le panneau de l'extension a eu son banc le même jour
(`scripts/bancs/extension-chaque-clic.cjs`, `2026-12-28-chaque-clic.md` : 363 clics perdus). Ici, la même chose pour l'APP.

## Le banc

`scripts/bancs/app-chaque-clic.cjs` — le vrai build, un vendeur INVENTÉ (`_base-volume.cjs`), toute la base et toute l'API servies
par le banc (rien ne sort), mode SOMBRE, **390 tactile** (vrai doigt : `touchscreen.tap`, appui tenu par CDP) et **1512 souris**.
Chaque écran (`?tab=` de chaque écran monté : les 25 racines du robot `chaque-bouton.cjs` + les écrans `tab===` qu'il n'avait pas),
chaque feuille qu'un écran ouvre (un niveau), le Menu, la barre latérale, le disque « + ». Les outils de page (recensement, cible,
effet) sont ceux du robot `chaque-bouton.cjs` (requis, il ne se lance pas). Pour chaque contrôle visible :

| essai | ce qui est fait | défaut |
|---|---|---|
| cible | `elementFromPoint` au centre | `couvert` : une autre couche prend le toucher |
| taille | au doigt (390) | `petit` : < 44 px |
| grisé | — | `grise-sans-raison` : rien ne dit pourquoi |
| **B** | appuyer, faire relire les données (`vrm:ext` de chaque sorte, `focus`, `visibilitychange`, `online`, `vrm:nuage-relu` + `vrm:save` distant), attendre le redessin, relâcher | `perdu` : le bouton a été remplacé ou décalé sous la souris pendant l'appui et l'effet du clic simple n'est pas là |
| **A** | un clic simple (quand B ne suffit pas à dire l'effet) | `mort` : rien ne change, deux fois |
| **C** | double clic (souris) ou deux touchers à 90 ms (doigt) | `double` : écriture doublée (hors écritures de fond), sortie doublée (fenêtre, impression, copie, téléchargement), feuille refermée par le second clic, second clic sur ce qui vient d'apparaître |
| erreur | pendant A, B, C | `erreur` : erreur de page ou de console |

Un geste qui engage (supprimer, envoyer, payer, publier, se déconnecter…) : la confirmation qu'il ouvre est REFERMÉE, jamais
acceptée ; s'il écrit sans confirmation : `sans-confirmation`. Les écritures « de fond » (synchronisation, photos) sont apprises
pendant les silences avant chaque essai et ne comptent jamais comme l'effet d'un clic.

Options : `VUES`, `ECRANS`, `SEUL`, `PROFONDEUR`, `MAX_PAR_ETAT`, `MAX_SEMBLABLES`, `DUREE_MAX`, `SORTIE`, `BANC_DIST`,
`MUTATION=double|rattrape`. Sortie ≠ 0 s'il reste un défaut.

## Ce qui est corrigé

| où | règle | quoi |
|---|---|---|
| `src/clicsSurs.js` (posé par `src/main.jsx` avant l'app) | `<clic-garde-regle>` | souris appuyée sur un contrôle, relâchée sans avoir bougé (≤ 8 px), aucun clic arrivé sur lui (l'écran l'a remplacé ou décalé pendant l'appui) ⇒ le clic est refait UNE fois sur le même contrôle (nœud appuyé encore là, sinon le neuf de même signature sous la souris — `signature` de `src/toucherJuste.js`, jamais une ressemblance) ; grisé, champ, autre signature, souris qui a glissé ⇒ rien ; le doigt n'est pas concerné (le navigateur vise au relâché ; `toucherJuste.js` garde le toucher juste) |
| `src/clicsSurs.js` | `<double-envoi-regle>` | le second clic d'un double clic (souris `detail` ≥ 2 ; doigt ≤ 350 ms et ≤ 24 px) est arrêté en capture avant l'app ; son second APPUI aussi (≤ 500 ms / 6 px souris après un clic sur un contrôle) : un menu fermé « au toucher dehors » ne se referme plus ; libres : champs, cases, étiquettes, listes, `data-repete`, touches du pavé de Compléter, pas « + / − », zooms ; jamais le clavier ni un clic fabriqué |
| `src/clicsSurs.js` | `<double-envoi-regle>` | (reprise) un toucher qui agit AU RELÂCHÉ sans qu'aucun clic ne suive (la poignée d'une feuille la ferme au `pointerup`, la feuille part avec le pointeur capturé) compte comme un toucher : le second toucher, 90 ms après, ne tombe plus sur ce qu'il y avait dessous (il ouvrait « Ma journée », une annonce…) ; le clic d'un toucher ordinaire (même `pointerId` que son relâché) passe |
| `src/mesSites/MesSites.jsx` | — | « Relier » eBay : une demande à la fois (un second toucher reprend la même, pas un second `authurl`) |
| `src/natif/refonte-onglets.css` | — | Stock (390) : les colonnes de taille font vraiment 44 px au doigt — la règle du téléphone (`.v4st`) les remettait à 30 px, la correction d'avant ne prenait pas |
| `src/natif/annonces-v5.css` | — | Annonces (390) : une pastille « Avec / Sans favoris » n'est jamais plus étroite que ses mots (elle tombait à 14 px, l'une sur l'autre) |
| `src/etatExtension/voyant.css` | — | « Ouvre Vinted (compte) » du voyant : 44 px au doigt (22 px) |
| `src/enAttente/FicheGuidee.jsx`, `src/stockV2/StockV4.jsx` | — | grisés qui disent pourquoi : étape pas encore atteinte (« termine les étapes d'avant ») ; « À ranger 0 » (« rien à ranger », ou « pas encore su » pendant la lecture) — 5 langues |
| `src/composants/ChampRecherche.jsx` | — | la bulle « micro refusé » se posait sur ce qui est sous le champ (Paramètres : « Vue générale », le compte) et y restait : elle ne prend plus aucun toucher, part au geste suivant ou après 8 s |

Rien n'est retiré : aucune confirmation, aucun garde-fou. Le double clic en fait MOINS, le rattrapage refait le geste fait.

## La preuve

- `node scripts/audit-clics-surs.cjs` : EXÉCUTE la vraie garde (G1 posée avant l'app ; D1–D4 double clic, doigt, champs et pas
  libres, second appui ; R1–R4 rattrapage, jamais deux fois, glissé, autre signature, grisé, doigt). Mutations, chacune rouge :
  `--mutation=double`, `second`, `rattrape`, `glisse`, `appui`, `instant`, `relache` (D6 : le toucher sans clic), `meme` (D6 : le clic
  d'un toucher ordinaire).
- Le banc : arbre d'avant (`BANC_DIST=<dist d'avant>`) rouge, après vert ; `MUTATION=double` et `MUTATION=rattrape` (la garde
  éteinte dans la page) rouges. Résultats : fin de ce fichier.

## Résultats (29 déc., reprise du lot)

Banc sur le build de la branche après fusion de `claude/v18-suite-28dec`, 4 vues (390 tactile et 1512 souris, sombre et clair),
machine partagée très chargée (charge 20+) : beaucoup d'appuis B au doigt ont duré plus de 500 ms et sont DITS « appui long, pas jugé »
(la barre du bas ouvre alors « Modifier la barre », un vrai appui long). Le parcours de l'ordinateur s'est arrêté à sa durée (2 400 s).

| vue | contrôles recensés | cliqués (A, B, C) | états | doubles arrêtés par la garde |
|---|---|---|---|---|
| 390 clair | 288 | 285 | 37 | 257 |
| 390 sombre | 237 | 231 | 28 | 214 |
| 1512 clair | 134 | 129 | 7 | 112 |
| 1512 sombre | 217 | 204 | 15 | 179 |

Défauts du passage avant les corrections de la reprise (même banc) : poignée de feuille doublée (×6, 390 clair et sombre), pastilles
« Avec / Sans favoris » à 14 px, colonnes de taille à 30 px, « Ouvre Vinted (compte) » à 22 px, « Le prix », « C'est prêt »,
« À ranger 0 » grisés sans raison — tous corrigés (tableau plus haut). Dernier passage : 5 restants, dont 2 déjà corrigés après lui
(« À ranger 0 ») ; les 3 autres, rejoués seuls, font ce qu'il faut — « Imprimer les bordereaux » (la feuille « Ton imprimante » arrive
après la mesure du clic simple), « Réglages Vinted » et une rangée de Ventes au double clic (1512 sombre ; la garde arrête le second clic
dans une page neuve) : à regarder si le banc les redit.

Le banc lui-même (reprise) : double rejugé contre un clic simple REJOUÉ dans le même état ; recherche refermée entre deux essais ;
écritures dites par LIGNE (`app_data@<id>`) ; lignes publiées par un écran (`widget_stats`, `vrm_comptes_relies`…) et `vendudirect`
(lecture) hors gestes ; contrôle du clavier seul (1 × 1 px) pas touché ; navigateur figé remplacé au bout de 2–3 min.
Mutations : `MUTATION=double` rouge (8 doubles sur Aujourd'hui), `MUTATION=rattrape` rouge (3 clics perdus à 1512).
