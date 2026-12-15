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
    (les anciennes retailles de `.n-logo-site` sont neutralisées).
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
- Audits mis à jour : `audit-plateformes-logo` (le dessin vit dans `MarqueSite.jsx`), `audit-coque-parametres`
  (l'entrée de site), banc `emails-propre` M3 (la tuile porte la marque unique, plus sa couleur).

## Pour la suite

- Un site se dessine par `MarqueSite` / `LogoSite`, jamais autrement (l'audit le refuse : tracés importés ailleurs,
  `/brands/…svg`, `url(${logo})`, couleurs de marque, lettres « V », taille hors échelle).
- Exceptions nommées : Vinted Go (le TRANSPORTEUR, bordereaux) et le reçu d'achat imprimé gardent leur couleur.
