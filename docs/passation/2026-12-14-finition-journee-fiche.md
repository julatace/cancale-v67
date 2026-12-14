# 14 déc. 2026 — Finition d'Aujourd'hui et de la fiche (branche `claude/finition-journee-fiche`)

Julien : « clair, net, précis », « ça fait un peu brouillon » ; garder logos, photos, numéros, pastilles ; retirer les
doublons, les boîtes dans les boîtes ; pas de nouvelle palette. Captures avant/après regardées à 390 (clair, sombre) et
1512 (sombre) sur la base de démonstration inventée (`scripts/bancs/_base-demo-v4.cjs`).

## Ce qui a changé (rien de supprimé, aucune règle métier touchée)

**Aujourd'hui, ordinateur**
- UN seul bord : la une, la carte du graphique et les gestes ronds étaient à 8 px du bord de leur colonne, les groupes, les
  cartes et le bouton « Imprimer N » à 16 (8 px de décalage visible d'une carte à l'autre). Tout est à `--n-marge`
  (`src/natif/ecrans/journee.css`).
- « Chiffres » : Jour · Mois au bout de la ligne du titre (il flottait à 320 px du bord).
- « Modifier · Personnaliser » au bord gauche sous « Toutes les statistiques » (ils flottaient au centre).
- Le disque « Imprimer » ne redit plus le nombre de bordereaux quand LE plein « Imprimer N bordereaux » est là (le nombre
  était écrit trois fois : plein, « Ce matin », disque). Sans plein, le disque le porte comme avant.
- « Ce matin » : la rangée « Retirer les colis » n'a plus de seconde ligne vide (espace insécable) qui la rendait plus
  haute que ses voisines, son titre remonté au-dessus de son nombre.

**Aujourd'hui, téléphone** (`AujourdhuiV4Plus.jsx`)
- « Ventes de la semaine par site » seulement à partir de DEUX sites (un seul site redisait « 13 ventes » écrit en grand en
  haut) — la même règle que `ParSite` à l'ordinateur.
- Bénéfice de la semaine pas su faute de prix d'achat : la valeur reste « — » (§5), la case dit « N prix manquants » et ouvre
  la saisie en série (`onSaisirPrix`, la même porte que les tuiles de l'ordinateur). `data-v4-porte="prix"`.

**Fiche, téléphone** (`Fiche.jsx`, `v4-annonces.css`, `v4.css`)
- La plaque dit « N° 3 » (préfixe petit et gris, centré) : un « 3 » seul dans un carré gris se lisait comme un bouton.
- Case PAS SUE (Prix ou Achat, « — ») : plus une grande case vide, UNE rangée sous la case sue (qui prend TOUTE la largeur,
  `data-v4-seul`, règle DANS la couche `vrm-v3` : hors couche, une `!important` perd contre une `!important` en couche) ; le prix d'achat à saisir dit « Ajouter » et ouvre la saisie (`data-fd-v4-replies`, `data-v4-porte="achat"`).
- « Sur les sites » : le LOGO du site en tête de rangée (le même que le tableau de l'ordinateur), le titre = le compte
  (avant : initiale du compte + lettre grise du site + « Vinted · compte », le site dit deux fois).
- `.n-v4-case-s` (ligne sous une case) est maintenant stylée dans `v4.css` (elle ne l'était que dans l'espace eBay).

**Fiche, ordinateur** (`fiche.css`, règles hors couche à la fin)
- Le groupe « Modèle » (référence, pointure, étiquettes) aligné sur « Informations » / « Sur les sites » (il était rentré de
  16 px, son titre de 8).

## Audit visuel du coordinateur (`audit-visuel/RAPPORT.md`), traité dans la même PR
- **#8 · un même chiffre, deux nombres** (2e passe, demandée par le coordinateur) : sur la même base, le téléphone disait
  « Vendu cette semaine 567 € · 13 ventes » (`stats.semaine`, semaine calendaire) et l'ordinateur « Vendu 7 j 979 € · 30 ventes »
  (`courbe.fenetres[7]`), sous les MÊMES sept jours dessinés. Désormais le grand chiffre du téléphone, le « 7 j » de l'ordinateur et la
  Une lisent tous `courbe.fenetres[7]` sous « Vendu · 7 derniers jours » (`v4.vendu.7j`, 5 langues) ; `uneDuJour({ periode: '7j',
  fenetre })` (fenêtre absente ⇒ « — », jamais la semaine calendaire). `audit-une-frise` U7 : la Une lit la fenêtre, et le téléphone
  et l'ordinateur lisent la même source sous le même libellé (2 mutations). Fixture `outils/natif-aujourdhui` : `FEN7`.
- **#14 · fiche, ordinateur** : « Histoire » ne montre plus les identifiants techniques (« annonce 7000000002 · lu dans le
  dressing » ⇒ « ton annonce · lu dans le dressing ») : `sourceLisible` (Fiche.jsx), l'identifiant reste dans l'infobulle
  (`fd.src.*`, 5 langues). « Ouvrir Vinted » coupé : le bord de la fenêtre de capture, entier au défilement.
- **#19 · cases « — »** : téléphone, Mois/Bénéfice pas sus ⇒ rangées sous la case sue ; porte-monnaie pas lu ⇒ une rangée
  « Porte-monnaie · — » (au lieu de deux cases vides) ; ordinateur, le porte-monnaie pas lu ⇒ un groupe d'UNE rangée
  « Ouvre ton porte-monnaie Vinted · — ». Jamais 0.
- **#27 · bandeau tardif** (`PhotosBloquees`, App.jsx) : il ne s'affiche que si sa phrase est décidée à l'arrivée sur l'écran ;
  décidé plus tard, il attend la prochaine ouverture (il poussait tout de 63 px).
- **#25 · trois vignettes « sans photo »** : UNE (`src/natif/SansPhoto.jsx`, carré surface 2 + silhouette, carton pour qui ne
  vend pas de sneakers) dans `VignetteV4`, `Vignette` (Rangee.jsx, sans icône propre), Achats, annulés/retours, les cartes
  d'annonces, la photo vide de la fiche (`nf-photo-vide`), `EnteteArticle`, `Vignettes` (« Dernières ventes ») et la photo Vinted PERDUE (`PhotoVinted`, App.jsx — celle des rangées de Ventes ; l'attente garde son pictogramme). Les anciennes classes restent posées (bancs) ; `data-n-sans-photo` partout.

- Téléphone, bénéfice pas su : sa rangée dit « — », et les prix d'achat qui manquent ont LEUR rangée (« Prix d'achat manquants · 13 »,
  `data-v4-porte="prix"`, ouvre la saisie) — une seule rangée qui disait les deux se coupait sur deux lignes à 390.
- Fiche, téléphone : la case sue seule prend toute la largeur (la règle `data-v4-seul` était hors couche et perdait).

## Vu et laissé
- « Reçu · déc. » du graphique de l'ordinateur passe parfois de « 1 284 € » à « — » d'une ouverture à l'autre sur la base de
  démonstration, AVANT comme APRÈS ce lot (mesuré 2 × 2) : ordre d'arrivée des publications, pas ce lot.
- « Imprimer les bordereaux 6 » reste dans « Ce matin » (décision du 27 nov. : la liste garde ses lignes).
- La forme des boutons (pilule du plein) : chantier parallèle sur `src/natif/Bouton.jsx`, pas touché ici.
