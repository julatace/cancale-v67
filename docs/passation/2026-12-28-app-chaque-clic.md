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
| `src/composants/ChampRecherche.jsx` | — | la bulle « micro refusé » se posait sur ce qui est sous le champ (Paramètres : « Vue générale », le compte) et y restait : elle ne prend plus aucun toucher, part au geste suivant ou après 8 s |

Rien n'est retiré : aucune confirmation, aucun garde-fou. Le double clic en fait MOINS, le rattrapage refait le geste fait.

## La preuve

- `node scripts/audit-clics-surs.cjs` : EXÉCUTE la vraie garde (G1 posée avant l'app ; D1–D4 double clic, doigt, champs et pas
  libres, second appui ; R1–R4 rattrapage, jamais deux fois, glissé, autre signature, grisé, doigt). Mutations, chacune rouge :
  `--mutation=double`, `second`, `rattrape`, `glisse`, `appui`.
- Le banc : arbre d'avant (`BANC_DIST=<dist d'avant>`) rouge, après vert ; `MUTATION=double` et `MUTATION=rattrape` (la garde
  éteinte dans la page) rouges. Résultats : fin de ce fichier.
