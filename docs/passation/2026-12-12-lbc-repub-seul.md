# 12 déc. — Republier sur Leboncoin sans source Vinted (`lbcrepubseul`, extension 5.640.0)

Julien (19 nov.) : « Vinted n'est pas la plateforme principale des autres vendeurs ». Jusqu'ici la republication
Leboncoin (5.539, `lbcrepublier`) rebâtissait l'annonce depuis la fiche VINTED du même N° (`copieRepubLbc` →
`buildLbcData({ repubLbc })`, une seule annonce Vinted en ligne sous ce N°, sinon `pas-sur-vinted` / `sans-numero`).
Un vendeur qui ne vend QUE sur Leboncoin ne pouvait donc jamais republier.

## Ce qui change (vinted-sync-extension/background.js)
- `copieRepubLbc` : si aucune fiche Vinted n'est trouvée, `copieRepubLbcSeule` décide.
  - Son N° (par identité seulement : lien posé à la main, référence VRM / pro — `clesIdentiteLbc`, jamais un « n°… » de
    titre) est-il connu d'une fiche Vinted (`vinted_annonce_numeros`) ? ⇒ `null` : la source Vinted existe, le chemin
    d'avant décide, INCHANGÉ (y compris le refus `pas-sur-vinted` d'un article peut-être vendu sur Vinted).
  - Sinon : pas retiré du stock (`retiree`), pas vendu sur Leboncoin (`venduesSite`, par identifiant ; pas su ⇒ `preuve`),
    aucune autre annonce Leboncoin en vente sous ce N° (`deux-lbc`), puis l'annonce est RELUE sur Leboncoin
    (`lbcLecture(compte, 'annonce', id)` : onglet de CE compte, budget de lecture, pause 403/429, arrêt robot).
  - `copieDepuisAnnonceLbc` (pure) : même `list_id`, propriétaire = le compte, titre, texte ENTIER (la base n'en garde
    que 400 caractères), prix ≥ 1, photos leboncoin.fr, catégorie ; critères de Leboncoin (taille, marque, état, couleur…
    leurs libellés à lui). Un champ manque ⇒ `copie-incomplete (manque : …)`, rien n'est supprimé.
- Même ordre qu'avant : copie rangée puis RELUE, deux places dans l'heure, suppression gardée (`supprimeLbcDepuisApp`),
  pause, puis `remettreCopieSeuleLbc` : la copie est revérifiée (`copieSeuleToujoursLibre`), `deposerCopieLbc` ouvre le
  dépôt avec LA COPIE (`publier: true`, sans booster), commande `repubSeul`. « à remettre » / « Remettre » inchangés.
- `markPosted` : pour une commande `repubSeul`, aucune marque « publiée » Vinted (l'identifiant est celui de l'ancienne
  annonce Leboncoin) ; le N°, s'il existe, suit l'annonce créée dans `lbc_publiees` (par son identifiant).
- lbc-inject.js : lecture `annonce` — adresse bâtie de l'identifiant seul (`/ad/x/{id}`), `__NEXT_DATA__` →
  `pageProps.ad` de CET identifiant, réduite (ni nom ni téléphone) ; sinon la forme (`erreur: 'forme'`).
  lbc-relay.js : `annonce` acceptée avec un identifiant seulement. lbc.js : `refAd` — jamais « VRM- » sans N°.
- ⚠️ La forme de la page d'annonce Leboncoin (`__NEXT_DATA__.props.pageProps.ad`) n'a pas été mesurée sur sa page
  (403 depuis nos outils) : si elle a changé, la lecture rend `forme` et RIEN n'est supprimé (la raison le dit).

## App
- `EXT_CAPACITES.lbcrepubseul = '5.640.0'`. src/ecrans/Leboncoin.jsx : la porte « Republier » propose aussi les annonces
  sans source Vinted (aucun N°, ou N° inconnu de Vinted, pas retiré, aucune autre annonce sous ce N°) quand l'extension
  sait le faire ; sinon comme avant (`sansPaire` / `pasEnLigne`). Le geste reste le panneau sur leboncoin.fr.
- « Quoi de neuf » : `lbc-repub-sans-vinted`.

## Preuve
- `node scripts/audit-lbc-repub-seul.cjs` (vrai background.js, 28 contrôles) — rouge sur origin/main (21 rouges) ;
  `--prouve` : 9 mutations, chacune rougit. `audit-lbc-republier` (chemin Vinted) reste vert.

## Geste de Julien
Installer l'extension 5.640.0 (rien d'autre).
