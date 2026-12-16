# Rendu des sites — une seule marque, partout (15 déc. 2026)

Julien, 15 déc. : « Tu peux faire un meilleur visuel sur le rendu des plateformes, tu peux faire beaucoup mieux partout. »
Il veut zéro défaut, un design sobre et minimaliste.

## Ce qu'on a trouvé (inventaire, origin/main 99bdb9c40b)

`node scripts/audit-marque-site-unique.cjs` lancé sur origin/main : **50 fautes**. Un site se dessinait de **sept façons** :

| où | comment | défaut |
|---|---|---|
| `src/natif/LogoSite.jsx` (rangées natives, filtres, comptes) | masque CSS sur `public/brands/*.svg` | boîte carrée : le mot « ebay » tout petit ; des feuilles le retaillaient à 18, 22, 34, 40, 58 px |
| `src/SelecteurSites.jsx` (sélecteur, `LogoSite` en ligne) | SVG en ligne (`plateformes/Marque.jsx`) à 18 / 24, ou masque | deux dessins pour la même chose |
| `src/plateformes/Marque.jsx` (fiche, Stock, Argent à venir, Où vendre, Démarrage) | SVG à 11, 13, 14, 16, 18, 20, 22, 24 | aucune échelle ; eBay forcé à 11 dans la fiche |
| `src/ecrans/Comptabilite.jsx` `MarquePlateforme` | LETTRE blanche dans une tuile turquoise / orange (« V », « lbc ») | couleurs de marque criardes, pastilles « V 30 » |
| `src/natif/ecrans/AnnoncesV4.jsx` `LettreSite`, `src/ecrans/Loupe.jsx`, `src/natif/CompteV4.jsx` (badge d'avatar), `src/retrait/FeuilleRetrait.jsx` | lettres « V · L · e · VC » | une lettre n'est pas une marque |
| `src/BoiteEmails.jsx` (E-mails) | tuile à la couleur du site, eBay en quatre couleurs | criard |
| `src/App.jsx` `BrandIcon` / `NavigationIcon`, `ChoixPlateformes`, `ConfigurationDepart` | `<img src="/brands/…">`, masques `url(${logo})` | une image chargée par endroit |

États : sur le Stock, un site « pas revu » ou « masqué » était un logo **pâli** (opacité .45) sans mot ; dans la fiche,
l'état était un texte gris sans repère. « Ce qui part » (Publier ailleurs) était une liste `dl` Titre / Prix / Photos.

## Ce qui est fait

- **`src/plateformes/MarqueSite.jsx`** (+ `marque-site.css`), le SEUL endroit qui dessine un site :
  - `MarqueSite` : le tracé de `src/plateformes/marques.js` (inchangé, une source), en SVG en ligne, à la couleur du texte
    (`--n-encre-2`, `ton="encre"`), dans une boîte de **même largeur pour les quatre sites** (1,5 × la hauteur : « ebay »
    s'y lit, une colonne reste alignée), sur **une échelle** 12 (badge d'avatar) · 14 · 16 · 20 · 24 · 32 ; une taille
    hors échelle prend la plus proche. `forme="tuile"` : un carré neutre (icône de rangée). La boîte ne se retouche pas
    (les anciennes retailles de `.n-logo-site` sont neutralisées). `forme="serree"` (pilules de site, pastilles, logo dans
    une ligne de texte : `LogoSite serree`) : la largeur naturelle de la marque, bornée à 1,5 × — sans elle, la rangée
    « Tous · V · L · VC · eBay » d'Annonces à 390 poussait le nombre d'eBay sous le bouton des comptes (vu aux captures).
  - `PastilleSite` : marque 14 + nombre (13/600, chiffres alignés), « 999+ » au-delà ; le sélecteur de sites l'utilise.
  - `EtatSite` : marque + point + MOT (En ligne · Brouillon · En pause · Vendu · Pas publié · À confirmer). Il ne calcule
    rien : `etatVisuelSite` range le mot de la règle (`src/ficheSites.js`, `<enligne-regle>`, `publierAilleurs.js`).
    « Publiée » (créée par VRM, pas encore relue) = **À confirmer**, jamais « En ligne ». Point vert = en ligne, point
    à moitié plein + mot en gras = à confirmer (le geste, `--n-ambre`, sans orange) ; le reste neutre.
  - `ApercuAnnonce` : l'annonce telle qu'elle apparaîtra — Vinted (photo en hauteur, prix d'abord), Leboncoin (photo en
    largeur, titre d'abord), eBay (photo à gauche, texte à droite), Vestiaire (photo carrée, marque d'abord) — dans les
    jetons de VRM ; « — » pour ce qui manque. Posé dans « Ce qui part » de Publier ailleurs (les `data-pa-*` gardés).
- Délèguent à la marque unique : `natif/LogoSite` (classe `n-logo-site` et `data-site` gardées), `SelecteurSites`
  (segments, `LogoSite`), `BrandIcon` / `NavigationIcon` (App.jsx, `PlateformeLogo` mort retiré), Comptabilité
  (`MarquePlateforme` sans couleur), fiche, Stock (état par un mot), E-mails (tuile neutre), cases de site v4, Loupe,
  badges d'avatar de compte et de point de retrait, Choix des plateformes, Configuration de départ, Argent à venir, Où
  vendre, À retirer ailleurs, Démarrage. `plateformes/Marque.jsx` est supprimé.
- CSS mort retiré : `.av-picto*` (accueil) et `.acc-plateformes` colorées (plus rendus nulle part).

## Preuves

- `node scripts/audit-marque-site-unique.cjs` : 0 faute (50 sur origin/main) ; `--mutation` : 7 défauts posés, 7 vus.
- Banc `scripts/bancs/rendu-sites.cjs` (base inventée, quatre sites, 390 tactile / 1512, clair / sombre) : M1 composant
  unique, M2 échelle, M3 monochrome, M4 pastilles, M5 états dits par un mot, M6 débordement. `INVENTAIRE=1` pour
  l'inventaire, `BANC_DIST=` pour le build d'avant (rouge).
- Vu aux captures et corrigé : « À confirmer » avait le même point noir que « Vendu » (l'ambre est noir depuis le 23 nov.)
  ⇒ point à moitié plein + mot en gras ; badge d'avatar fondu dans l'avatar ⇒ pastille de la couleur de la carte ; petit avatar
  (≤ 22) sans photo ⇒ la marque au centre (le badge recouvrait l'initiale) ; aperçus étirés à la hauteur de la grille ;
  fonds en jetons v4 (`--n-v3-surface*`), jamais `--n-carte` seul (#2E3339, interdit, en sombre).
- Banc : sur une machine partagée, un onglet tué faute de mémoire est rejoué une fois (navigateur relancé, 150 s par vue au plus).
  Avant (origin/main) : rouge sur M1 (`n-logo-site` masques, `vrm-logo-site`) ; après : 54/54 vert par combinaison.
- `npm run build` vert ; `audit-coherence`, `icones`, `traduction`, `quoi-de-neuf`, `article-pas-paire`, `style-vintex` verts ;
  `budget-vitesse` vert, aucun plafond relevé. `audit-plateformes-logo --prouve` : 29/36 sur la branche COMME sur origin/main
  (7 motifs de mutation périmés sur main, sans lien avec ce lot).
- Audits mis à jour : `audit-plateformes-logo` (le dessin vit dans `MarqueSite.jsx`), `audit-coque-parametres`
  (l'entrée de site), banc `emails-propre` M3 (la tuile porte la marque unique, plus sa couleur).

## Revue du coordinateur (#2121)

- Nombres de la rangée des sites et des pastilles écrits comme ceux des segments (« 1 025 », espace fine, `toLocaleString('fr-FR')`) ;
  plus de « 999+ ». Banc M7.
- La somme des sites dépasse « Tous » quand un article est en ligne sur plusieurs sites : `compterArticles` compte l'article
  pour chaque site et une fois pour « tous » (règle inchangée). Base du banc : 1 025 + 19 + 24 + 24 = 1 092 pour 1 073 articles,
  l'écart (19) = les articles Leboncoin aussi en ligne sur Vinted. Sous la rangée, seulement dans ce cas : « Un article sur
  deux sites compte pour chacun. » (`site.plusieurs`, aligné sur les pilules). Banc M8.
- Publier ailleurs : « N°3267 · [V] • Vinted » sur UNE ligne (marque serrée + point « en ligne », `EtatSite`), seul le titre
  s'ellipse ; « Avant de publier » aligné à 16 px comme les autres cartes (le Groupe natif ajoutait sa marge). Banc M9.

## Captures

Avant / après (390 tactile, clair, base inventée du banc) : `docs/design/avant-apres/rendu-sites-{fiche,annonces,comptes}-{avant,apres}.png`.
Le banc les refait : `BANC_DIST=<build> SORTIE=<dossier> node scripts/bancs/rendu-sites.cjs` (`INVENTAIRE=1` pour l'avant).

## Pour la suite

- Un site se dessine par `MarqueSite` / `LogoSite`, jamais autrement (l'audit le refuse : tracés importés ailleurs,
  `/brands/…svg`, `url(${logo})`, couleurs de marque, lettres « V », taille hors échelle).
- Exceptions nommées : Vinted Go (le TRANSPORTEUR, bordereaux) et le reçu d'achat imprimé gardent leur couleur.

## CI rouge sur #2121 (16 déc.)

- `audit-stockage-sur` : deux `key={i}` dans `MarqueSite.jsx` (tracés du SVG) → `key={e.d}` (tracés uniques par marque, vérifié).
- Banc `iphone-reprise` O3 (1512×950 zoom 1,25) : dans la ligne « À envoyer » d'Aujourd'hui, la marque était passée de la largeur naturelle (Vinted ≈ 8 px, main) à la largeur commune `seule` (18 px) ; en CI (police de repli) le nom du compte dépassait la colonne de 5 px. La ligne prend `forme="serree"` à 12 : largeur de main, 10 px rendus au nom. En local le banc est vert avant comme après (police différente) : la preuve est l'écart mesuré en CI.
- Banc `rendu-sites` : M0 — un écran qui doit montrer des marques les attend (20 s) puis est rouge s'il n'en a mesuré aucune (un squelette de chargement passait tout sans rien mesurer).
