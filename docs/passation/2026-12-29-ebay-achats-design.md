# 29 déc. 2026 · Espace eBay redessiné + Achats → Retours en frise (lot ebay-achats, design seul)

Julien : « trop vibe code, j'aime pas eBay, ça doit être plus beau », « plus beau et en raccord avec VRM » ; « Retours, améliorer un peu le design ».
Aucune règle, aucun chiffre, aucune identité ne change : hiérarchie, alignement, vignettes, étiquettes, mouvement.

## Espace eBay (`src/ebay/espace-ebay.css`, bloc final dans `@layer vrm-ordi`)
- `@layer vrm-ordi` est la PREMIÈRE couche nommée (index.html) : son `!important` gagne sur celui de toutes les couches suivantes
  (la feuille eBay était une guerre de `:root:root…` dans `vrm-v3` / `vrm-finition`). Les nouvelles règles y vivent, préfixées `.vrm-ebe`.
- Enseigne compacte (plus de filigrane « ebay » géant ni de halo) ; cases de l'accueil alignées, pastille d'icône teal ; bande des
  quatre chiffres en colonnes à filet ; parties et sous-choix en UN segment (actif enfoncé + trait teal) — la diode posée sur le
  premier mot a disparu ; listes (Commandes, Annonces) dans UNE carte, rangées à vignette 56, plus de cadre par annonce au téléphone ;
  étiquettes d'état pastel (encre = geste, teal = en route via `data-ton="teal"` posé par `Ebay.jsx` sur « Envoyée », gris = fini) ;
  états vides en carte pointillée ; Chiffres · Le mois en carte, le reçu en chiffre d'affiche ; colonne de 1 040 px à l'ordinateur.
- Mouvement : les 12 premières rangées et les cases montent en fondu (24 ms de décalage) ; `prefers-reduced-motion` = rien.
- Teal = `--vrm-vif` (la couleur active de l'app) : `--n-teal` est neutralisé en sombre par `premium-ecrans.css`.

## Achats → Retours (`src/natif/ecrans/RetoursUnis.jsx`, `achats-v3.css`)
- `FriseRetour` : Retour demandé → Renvoyé → Reçu par le vendeur → Remboursé, rangée sur l'étape DÉJÀ posée par `etapeRetour`
  (`pasRetour`) ; litige, annulation, avis sans nouvelles : pas de frise. « Revient vers toi » reste au pas Renvoyé.
- Dessous : transporteur (logo), SON n° de suivi (jamais un n° partagé), montant LU (remboursé, sinon payé quand la tuile n'a pas de prix).
- Tête compacte (vignette 56, titre 15/600). « À retirer » inchangé.

## Preuves
- `audit-ebay-sans-vinted` 67/0 (dist du lot) ; `espace-ebay` à 1512 (`BANC_SEUL=1512-tous`) 100/0 ; à 390 les mêmes rouges
  qu'avant (clics qui expirent dans J/S/V/N/O/A/R, J8, P4 — présents sur le code d'avant).
- `v18-achats-iphone` vert avant/après (cartes de retour).
- `achats-kops-etat` : ROUGE avant ET après (« la liste arrive » : attend `[data-av3-tuile]` sur un écran Achats qui ne s'ouvre pas
  dans ce banc) — pas causé par ce lot.
- `audit-ebay-chiffres` (1 rouge « Vinted : les MÊMES lignes que Statistiques ») et `audit-style-vintex` (S4 `graphes.css`) : rouges
  identiques sur le code d'avant.

## À voir
- Annonces eBay garde « Vinted pas lu · réessaie plus tard » (`ebe.passu.vinted`, `Ebay.jsx`) quand le vendeur a des comptes Vinted :
  une mention de Vinted dans l'espace eBay. C'est une règle (« pas su »), pas du dessin : laissée telle quelle, à trancher.
