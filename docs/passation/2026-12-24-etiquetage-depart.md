# 24 déc. 2026 — Étiquetage VRM : les N° manquants, le départ, les modèles, le N° au toucher (lot etiquetage-depart)

## Le signalement
Julien : « J'ai la version à 24,99 €, et même à 19,99 € je dois avoir le numéro d'étiquetage pour chaque article : là il
n'y en a pas d'attribué à tous les articles. » Puis : « Tu veux commencer avec l'étiquetage VRM ? Oui / Non » ; « il faut un
numéro dans tous les cas, c'est obligatoire, modifiable en cliquant dessus » ; l'IA d'étiquetage : « on ne fait pas » ; à la
place « une énorme panoplie d'étiquetages différents ». Offre : à partir de 19,99 € (`numerosVrm`), pas à 9,99 € ni au Gratuit.

## Diagnostic (lecture seule, base de production, 24 déc. 15 h 20 UTC)
- `main.vinted_annonce_numeros` : 701 fiches ; dernier N° posé tout seul : **407, le 21 déc. 18 h 32** (journal des N°).
- Articles présents (en ligne, non vendus, hors brouillons) : **65 avec N°, 9 sans** — tous sur le compte 199082413, publiés
  du **21 déc. 16 h 19 au 22 déc. 15 h 36**. (2 brouillons sans N° : normal.)
- La porte d'offre n'y est pour rien : le propriétaire reçoit `illimite` du serveur (api/compte.js), `numerosVrm` vrai ;
  `pro` (19,99 €) et `illimite` (24,99 €) ont `numerosVrm: true` (api/_lib/plan-offres.js). La décision du 11 déc. n'a pas
  coupé l'attribution (audit-numeros-sans-suggestion §D).
- **La cause** : `vrm_repub_main` porte 3 suivis « republier à la main » du compte 199082413, tous « ouverts » pour toujours
  (aucun `nouvelId`) : deux du 15 et 16 déc. jamais republiés, et celui du 20 déc. **déjà repris** (N° 267 remis à
  11279526972 le 21 déc. 21 h 47) mais jamais clos. `attenteRepubMain` (src/republierMain.js) répondait alors « attendre »
  pour CHAQUE nouvelle annonce du compte dont la marque n'était pas lue — et depuis le 22 déc. (filigrane-reconnu) cette
  attente dure **72 h** quand l'extension ne sait pas lire la marque d'une nouvelle annonce. D'où 9 articles sans N° depuis 3 jours.

## Correctif
- `attenteRepubMain` : un suivi dont l'ancienne est déjà REMPLACÉE (`remplacees`, la table de reprise) ne retient plus ; une
  annonce publiée plus de 72 h après que les photos du suivi étaient prêtes n'est pas « sa » nouvelle (photos pas lues) ⇒ son N°
  tout de suite. La marque lue (« k… ») reste une identité ; la reprise tardive reste proposée (`marqueTardive`, SON toucher).
  Chez Julien : au prochain passage de la numérotation, les 9 articles reçoivent leur N° (408 et suivants, du plus ancien au
  plus récent). **Aucune écriture en base n'a été faite depuis la session.**

## Le départ « Commencer avec l'étiquetage VRM ? » (src/etiquetage/modeles.js, AccueilReste.jsx)
- Une fois, dans Aujourd'hui : offre avec `numerosVrm` (plan `null` = tout), aucun N° jamais donné, des articles présents sans
  N°, « VRM numérote ». Avec le choix du modèle (aperçu calculé par la même règle).
- « Oui » ⇒ le modèle s'écrit, la numérotation donne un N° à chaque article déjà là (du plus ancien au plus récent, compte par
  compte). « Plus tard » ⇒ aucun N° pour les articles déjà là, la question ne revient pas ; Paramètres → Stock → Étiquetage →
  « Numéroter mes articles maintenant ». Les articles publiés APRÈS l'arrivée reçoivent leur N° tout seuls.
- Un vendeur qui numérote déjà (Julien) ne voit jamais la question et n'est jamais retenu.

## Les modèles (N° NEUFS seulement)
simple (1, 2, 3) · zéros (001) · quatre chiffres (0001) · lettre (A1) · lettre et zéros (A001) · bac/étagère (BAC1) ·
catégorie (S1 chaussures, V1 vêtements, AC1 accessoires, SA1 sacs, BJ1 bijoux, D1 autres) · compte (CA1, CC1…) · année (Y26-001).
Règles : au-dessus du plus haut de SA série, jamais un trou ni un N° servi, identité `cleNum` (Y26-001 = Y26001), forme
`NUM_OK` (1–3 lettres + 1–6 chiffres), la lettre « B » de l'archive refusée. Lettre et bac écrivent aussi `vrm_num_prefixe`
(Vestiaire, ventes, autres sites suivent la série) ; les autres modèles s'appliquent aux annonces Vinted (le reste garde les
chiffres) — à étendre si Julien le veut.

## L'emplacement N° (Annonces)
Chaque rangée montre le N°, ou « N° — » ; le toucher ouvre la saisie (src/etiquetage/numeroManuelApp.js) : doublon, N° déjà
servi, ancien « B », forme illisible refusés ; l'ancien N° reste brûlé au pool. Offre sans numérotation ⇒ « L'étiquetage VRM
est inclus à 19,99 € » → l'écran des offres. La fiche (Fait N°) et le tableau (ordinateur) : le N° se modifie toujours.
Annonces d'autres sites sans fiche Vinted : « se modifie depuis sa fiche » (pas encore ici).

## Preuves
`node scripts/audit-etiquetage-depart.cjs` (A cause sur la forme de sa base, B modèles × 50 articles identiques, C départ,
D saisie, E branchement, M mutations) ; rouge sur `origin/claude/train-app-7-23dec` (A1 « attendre »).

## Geste de Julien
Aucun : ouvrir VRM (Annonces) suffit pour que les 9 articles reçoivent leur N° une fois le train fusionné.
