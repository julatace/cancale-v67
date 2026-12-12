# 11 déc. 2026 — Choisir les bordereaux à imprimer (branche `claude/bordereaux-choix-11dec`)

Julien (iPhone, Ventes, sombre, 18 h 27) : un seul bouton « Imprimer 1 bordereau · Vinted », puis « À envoyer · 4 » —
« Avant demain · 1 » : N° 300 « 2 j de retard » ; « Plus tard · 3 » : N° 297 « avant le 18 déc. », N° 280 « avant le 17 déc. »,
N° 250 « vers le 15 déc. ». « D'ici, je ne peux pas sélectionner mes bordereaux que je n'ai pas imprimés. Je veux pouvoir
sélectionner ce que je vais imprimer. » Puis : « j'ai reçu par e-mail le bordereau d'une vente, mais dans VRM la vente ne se met
pas à jour et je ne peux pas l'imprimer ».

## Mesuré sur la vraie base (lecture seule, scalaires seulement)
Les 4 ventes (deux comptes Vinted) et leurs lignes `email_bord_{tx}` (projection `meta`, longueur des PDF) :

| N° | bordereau e-mail | PDF | date limite (e-mail) | `vinted_bords_printed` | ce que l'écran disait |
|---|---|---|---|---|---|
| 300 | reçu le 2 déc. | oui | 9 déc. 15 h 14 | **imprimé** | « 2 j de retard » |
| 280 | reçu le 10 déc. | oui | 17 déc. | **imprimé** | « avant le 17 déc. » |
| 297 | reçu le 11 déc. 8 h 17 | oui (`pdfLu: plusieurs`, n° pas lu sur l'étiquette) | 18 déc. | non | « avant le 18 déc. » |
| 250 | **reçu le 11 déc. 17 h 20** (heure de Paris) | oui | 15 déc. 21 h 41 | non | « vers le 15 déc. » (estimée) |

- **Pourquoi « 1 » sur 4.** 300 et 280 sont DÉJÀ IMPRIMÉS (marqués dans `vinted_bords_printed`) : la règle du lot ne les coche
  pas d'office (`cochesParDefaut`) — c'est voulu, mais au téléphone aucune case n'était montrée (elles vivaient dans « ⋯ ›
  Bordereaux »), donc impossible de les reprendre d'un toucher. 297 est le seul prêt pas imprimé ⇒ 1. 250 n'avait PAS de
  bordereau à l'écran : c'est le cas de l'e-mail.
- **Le bordereau reçu par e-mail (N° 250).** Chaîne suivie : e-mail rangé (`email_bord_{tx}`, type bordereau, PDF ~70 Ko,
  n° de transaction, date limite lue, compte de réception correct) → n° de transaction = celui de la vente lue dans la liste
  Vinted de ce compte (relue à 18 h 20) → rien ne casse côté serveur. **La casse est dans l'app : l'écran ne relisait pas la
  liste des bordereaux.** Elle n'était relue qu'au montage, sur un signal de la veille (`src/tempsReel.js`, fenêtre des
  10 DERNIÈRES minutes) ou sur une étiquette lue. Le retour au premier plan relisait les ventes, les achats, les annonces,
  les conversations — pas les bordereaux. Une app iPhone gelée plus de 10 min ratait donc tout bordereau arrivé entre-temps :
  la vente revenait relue (« vers le 15 déc. », estimée) mais sans PDF, donc sans « Imprimer », jusqu'à fermer/rouvrir l'app.
  Ni quarantaine, ni PDF manquant, ni n° de transaction non relié, ni autre compte.
- **« 2 j de retard » est juste** : N° 300 porte la date LUE dans l'e-mail du bordereau (9 déc. 15 h 14), dépassée de 2 jours.
  Ce n'est pas une estimation. (Une estimation dépassée reste « à vérifier », jamais « en retard » : inchangé, et vérifié.)

## Ce qui change
- **Relecture au retour** (`src/relireBordereauxRetour.js`, branchée dans `src/ecrans/Comptabilite.jsx`) : revenu sur l'app
  après ≥ 20 s caché, la liste des bordereaux est relue (scalaires, `fetchEmailBordereaux({ force: true })`) ; un écran gardé
  caché relit à son retour ; une lecture ratée ne change rien.
- **Le rond de sélection au téléphone** (`src/ventes/choixBordereaux.js`, `RangeeV3Vente` de `src/natif/ecrans/Ventes.jsx`,
  `debut` de `LigneListe`) : à gauche de chaque vente d'« À envoyer », 44 px. C'est la case du lot de l'ordinateur (une règle,
  `caseDeRangee` / `cochesEffectives` / `basculerCoche`) : prêt et pas imprimé ⇒ coché d'office ; déjà imprimé ⇒ décoché mais
  sélectionnable, une petite imprimante après la plaque (« imprimé » pour le lecteur d'écran) ; sans bordereau ⇒ aucun rond,
  « Sans bordereau » avant la date (la fiche, d'un toucher, porte « Générer » quand il existe) ; eBay sans étiquette ⇒
  « Étiquette sur eBay » (§2.8). Le bouton blanc dit « Imprimer N bordereaux » selon la sélection, un seul PDF (`imprimerLot`).
- **Un bordereau arrivé APRÈS un toucher** suit la règle d'office (coché s'il est prêt et pas imprimé) : le choix ne vaut que
  pour les lignes déjà vues (`choix.vues`, `src/ventesVerre.js`). Sans ça, N° 250 arrivait décoché après un premier toucher.
- Une vente imprimée RESTE dans « À envoyer » (elle ne sort que sur preuve de dépôt) ; aucun geste retiré n'est revenu.
- Aujourd'hui garde son bouton « Imprimer N bordereaux » : la MÊME règle d'office (le lot) ; le choix fin se fait dans Ventes.
  À l'ordinateur, les cases du tableau existaient déjà (même lot) : inchangé.

## Preuves
- `node scripts/audit-bordereaux-choix.cjs --prouve` : 28 verts, 13/13 mutations rougissent (rond pour une vente sans
  bordereau, imprimé coché d'office, estimation « en retard », sélection sans effet sur N, relecture débranchée, etc.).
- `scripts/bancs/bordereaux-choix.cjs` (vrai `dist/`, 390 tactile et 1512, clair et sombre) : l'écran de Julien sur une base
  inventée à la forme réelle — « Imprimer 1 », ronds (297 coché, 300/280 décochés, 250 sans rond), toucher 280 ⇒ 2, retoucher
  ⇒ 1 ; puis l'app passe en arrière-plan, l'e-mail du 250 est rangé, la veille est tenue VIDE, l'app revient ⇒ « Imprimer 2 »,
  250 coché, sa date LUE. 46 verts. Sur le build d'origin/main : voir le rapport de la PR.
- Audits voisins verts : identite, coherence, traduction, quoi-de-neuf, boutons, vocabulaire-article, ventes-modele, ventes-verre.

## Pas fait / limites
- La veille (`src/tempsReel.js`) garde sa fenêtre de 10 min : les autres familles qu'aucune relecture au retour ne couvre
  peuvent rater une écriture faite pendant un long sommeil de l'app (à regarder famille par famille).
- N° 297 a `pdfLu: plusieurs` (n° pas lu sur l'étiquette) : imprimable, mais son départ ne se lit chez le transporteur que par
  le n° de l'e-mail (sujet du train `colis-deduits-11dec`, pas touché ici).

## Gestes de Julien
Aucun.

## Revue des captures (12 déc.)

- **La limite ne se coupe plus à 390 px.** Avant, la limite, le retard et la raison étaient coupés (« 2 j de reta… », « avant le 1… », « Sans bordere… »). On a d'abord essayé de passer à la ligne, mais la rangée faisait alors 76 à 88 px et ça bougeait au chargement : `onglets-v3` V1, V8 (rangée v4 = 76 px) et V11 étaient rouges en CI. Ce qui est livré, une seule ligne : la ligne du dessous s'étend SOUS le prix (grille photo | titre | prix, puis la ligne sous le titre et le prix). La limite passe d'abord et est insécable (`.n-v4-ech`, `data-vn-echeance`). La raison suit, en un mot court : « En attente » (avant : « Sans bordereau », 29 px de trop à 390) ou « Sur eBay ». C'est le titre qui se tronque. Depuis que main ajoute le logo du site avant la plaque (vc-messages-banc), il manque 17 px à 390 : la raison peut se raccourcir (« En att… »), la limite jamais. La place du rond porte alors un signe gris, jamais un rond : une horloge (bordereau attendu) ou une flèche (étiquette sur eBay). Le banc `bordereaux-choix` vérifie, contrôle T, qu'aucune limite n'est coupée : ni dans sa boîte, ni par un parent qui cache ce qui dépasse. Il vérifie aussi, contrôle K, le signe de N°250. Preuve par mutation : sans le bloc CSS, T est rouge. `onglets-v3` : 19 écrans, 0 défaut.
- **« En retard » a son groupe.** Le défaut venait de la RÈGLE, pas de la fixture : le groupe « Avant demain » prenait toute rangée `ambre`, y compris une limite lue et passée. Maintenant, une rangée dont la limite est LUE (`sorte === 'lue'`) et passée (`code === 'retard'`) va sous « En retard · N » (`v4.vn.enRetard`, 5 langues), au-dessus d'« Avant demain ». Une estimée dépassée devient `estimee-depassee` (`echeanceRangee`), jamais « en retard » (§5). Le banc le vérifie, contrôle G : N°300 sous « En retard », aucune autre vente ni sous « En retard » ni sous « Avant demain ». Ce contrôle est rouge sur l'ancien build (`["presses", …]`).
