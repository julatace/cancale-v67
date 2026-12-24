# 24 déc. 2026 — Étiquetage : le N° se tape en place, sans zoom ; les modèles en grandes cartes ; tous les sites (lot etiquetage-design)

Branche `claude/etiquetage-design-24dec` (partie de `claude/etiquetage-depart-24dec`, train-app-7). Aucune écriture en base.

## Le retour de Julien (mot pour mot)
« tu peux vraiment améliorer tout le design de ce que tu me montres, parce que honnêtement c'est pas exceptionnel pour les numéros,
c'est pas très compréhensible. Et après pareil pour changer les numéros, je pense qu'il faut directement cliquer dessus et tu peux
directement modifier, tu vois, supprimer le numéro et le changer. Pas besoin d'appuyer sur modifier le numéro. Et tu sais,
t'appuies, il faut pas que ça zoome sur le truc, il faut que ça reste bien fixe sur l'iPhone. » Puis (coordinateur) : « tout doit
être parfait » — les modèles pour les autres sites, la saisie en place pour un article sans Vinted, les N° à préfixe partout.

## Le N° en place (src/etiquetage/NumeroEnPlace.jsx)
- Toucher la plaque N° (rangée d'Annonces, tuile/grille, tableau ordinateur — les deux tableaux —, fiche de l'article) la change en
  champ AU MÊME ENDROIT : texte sélectionné (retaper remplace), Entrée ou toucher ailleurs = valider, Échap = annuler. Plus de
  feuille « Modifier le N° » (`askText` retiré d'AnnoncesEgalite), plus de bouton « Modifier ».
- Refus (doublon, N° déjà servi, ancien « B », forme illisible, pas su) : une pastille ≤ 8 mots JUSTE SOUS le champ (`edp.en.*`),
  le champ reste ouvert ; RIEN n'est écrit tant que ce n'est pas valide. Un 2ᵉ « toucher ailleurs » sur la même saisie refusée referme.
- La règle et l'écriture sont celles d'avant (`numeroManuel`, `poserNumeroManuel`) : seule l'interaction change.
- La rangée est un `<button>` : en saisie elle devient un `<div role="group">` (même classe, même place) — un champ n'entre pas dans
  un bouton ; l'état est tenu par `RangeeArticle` (`saisieN`).
- Clavier : chiffres seuls (pavé numérique, `pattern=[0-9]*`) tant que SON modèle et le N° n'ont pas de lettre ; sinon lettres en
  majuscules (`clavierNumeroManuel`).
- Offre sans numérotation (Gratuit, 9,99 €) : le toucher garde « L'étiquetage VRM est inclus à 19,99 € » → l'écran des offres.

## Zéro zoom, aucun saut
- Le champ fait 16 px (17 dans la fiche) ; `natif.css` garantit déjà `max(16px, 1em)` au doigt. Le viewport n'est PAS bridé
  (pas de `maximum-scale`). Les champs de la lettre / du mot (départ, Paramètres) : `max(16px, 1em)`.
- Le focus se prend PENDANT le toucher (`flushSync`, sinon l'iPhone n'ouvre pas le clavier), `preventScroll` ; défilement doux
  seulement si le clavier cache le champ (`visualViewport`).

## La question de départ et Paramètres → Étiquetage (ChoixModele.jsx, AccueilReste.jsx `CarteDepart`)
- Une phrase (« 12 articles attendent leur N°. »), les neuf modèles en GRANDES CARTES montrant trois vrais N° calculés par la règle
  (« 1 · 2 · 3 », « A1 · A2 · A3 », « S1 · V1 · AC1 » avec Chaussures / Vêtements / Accessoires dessous, « CA1 · CC1 · CD1 » avec le nom
  des comptes, « Y26-001 · Y26-002 · Y26-003 ») ; « Simple » conseillé et pré-choisi ; UN bouton plein « Numéroter mes 12 articles »,
  « Plus tard » en lien ; le détail sous « Pourquoi ? ». Deux colonnes au téléphone (catégorie, compte, année sur toute la ligne),
  trois à l'ordinateur. La même grille dans Paramètres → Stock → Étiquetage. Plus d'ambre pour un refus (encre, gras).

## Les autres sites suivent SON modèle (App.jsx `prochainSelonModele`)
- Le N° NEUF de Leboncoin, eBay (SKU `VRM-{clé}`, ex. VRM-Y26001), Vestiaire, des ventes à expédier, d'un doublon réglé et d'un lien
  défait suit le modèle choisi, par la même règle (`numeroNeuf`). Catégorie sans article connu ⇒ la série de toujours (jamais une
  famille devinée) ; lettre de l'archive ⇒ la série de toujours ; « simple » ⇒ `prochainLibre` tel quel. Aucun N° existant renommé.
- Un article SANS annonce Vinted (Leboncoin, eBay) se numérote en place sur SON identité : `vrm_lbc_liens[id]`,
  `vrm_ebay_liens[id] = { numero, propre: true }` (la marque `sku` retirée : le SKU VRM-{N°} suit par `poserSkuEbayNumerotees`, une
  fois, la route de « Relier »), `vrm_articles_sites` ; même règle, N° servis relus, pas su ⇒ rien. Une annonce reliée à une fiche
  Vinted : c'est la fiche qui porte le N°. Vestiaire (fermé, « Bientôt ») : « Se change depuis sa fiche. » — rien écrit.

## Preuves
- `node scripts/audit-etiquetage-depart.cjs` : N (en place), S (prochainSelonModele EXÉCUTÉ, extrait d'App.jsx : S5 · V1 · AC1,
  Y26-001, 004, B refusé ; sites et Vestiaire passent l'article), R (« Tout sur le N° » : a7 ⇒ A7 seule, jamais A70 ; Y26-001 =
  y26001 ; étiquette imprimée ; SKU aller-retour), mutations M8–M11.
- Banc `scripts/bancs/etiquetage-depart.cjs` : N1 champ au même endroit sans feuille · N2 police ≥ 16 px, `visualViewport.scale` 1,
  page immobile · N3 doublon ⇒ refus sous le champ, rien écrit · N4 Échap · N5 écrit une fois · R « Tout sur le N° » A7 · C cartes.
  P Paramètres → Étiquetage (cartes, lettre ≥ 16 px au doigt). `SEUL=N|R|P`, `CLAIR=1`.
  Rouge sur l'avant (dist de 8b75f02, l'emplacement à feuille) : C, N1, N2, N3 ; audit sur l'arbre d'avant : 14 rouges (E5, N1–N5,
  S0, S9–S11, M8–M11).
- ⚠️ D4 (« Oui » ⇒ A1…A12 dans le banc) est rouge AUSSI sur le dist de 8b75f02 reconstruit le 24 déc. au soir (vert à 19 h 40) :
  la numérotation ne passe pas dans ce banc ce soir-là, avant comme après ce lot — à regarder à part (aucune ligne de ce lot n'est
  sur ce chemin ; la retenue du départ et `neufModele` sont inchangées).

## Geste de Julien
Aucun.
