# 21 déc. 2026 — « Nouvel article » guidé pas à pas

Branche `claude/nouvel-article-21dec` · banc `scripts/bancs/nouvel-article.cjs` · pour le prochain train app.

## Ce qu'a dit Julien
« Prix d'achat, c'est débile parce qu'après, on va relier ça avec un achat dans VRM. » — « C'est pas très bien
accompagné. Surtout qu'il manque beaucoup de champs à remplir. » — « Il y a les trois petits points, j'aime pas. » —
« Une petite animation pour quand ça analyse la photo pour pouvoir attribuer un titre, une description. » — puis :
« On ne sait pas du tout quand l'IA intervient. On n'est pas du tout accompagné pour faire des actions. »

## Ce qui a changé
La feuille « Nouvel article » (`Creer`, `src/enAttente/EnAttente.jsx`) est un parcours en **5 étapes**, chacune avec
« Étape N sur 5 · Nom », une frise, **une phrase** (≤ 8 mots) et **un seul bouton plein** (« Continuer », puis
« Créer l'article ») ; « ‹ » revient à l'étape d'avant.

1. **Les photos** — prendre / choisir ; une annonce AVANT l'analyse : « Ensuite, VRM remplit la fiche depuis tes photos »
   (`data-na-annonce`).
2. **Les détails** — la carte d'analyse (`Analyse`, `src/enAttente/FicheGuidee.jsx`) : la couverture avec des coins de
   viseur et un balayage, un titre qui scintille (« VRM lit tes photos… » ; à l'ordinateur avec le modèle : « L'IA de
   Chrome lit tes photos… »), puis les champs trouvés apparaissent un par un (170 ms) ; à la fin, le bilan
   « VRM a rempli 9 champs · 5 à vérifier ». Chaque champ posé porte « Rempli par VRM » ; un champ incertain est
   **souligné « À vérifier »** jusqu'à ce qu'il le touche (une case déjà choisie se confirme d'un toucher sans changer).
   Tous les champs : titre, marque, modèle, catégorie (l'arbre `FeuilleArbre`), taille (la grille de la catégorie
   Vinted, sinon libre), état, couleur, 2ᵉ couleur, matière, description.
3. **Le prix** — prix de vente, taille du colis, et la rangée « Achat · Pas encore relié à un achat » : **plus aucun champ
   prix d'achat** ; il vient du reçu de l'achat relié (`src/prixAchatRecu.js`, §2.5).
4. **Où le publier** — compte / site (`ChoixOu`), « Sur chaque site » (`SectionSites` : ce qui manque pour Vinted,
   Leboncoin, Vestiaire, eBay), « Marquer mes photos ».
5. **C'est prêt** — l'article (N°, photo, ce qui manque encore), « Et maintenant » : Relier à un achat, Enregistrer les
   photos ; pied : « Article suivant » + **Publier** (l'atelier de vente sur la vue publier). Jamais une impasse.

L'entrée « Publier » a quitté le menu « ⋯ » d'Annonces (v4) : un rond « + » dans l'en-tête d'Annonces au téléphone
(`data-v4-rond="nouvel"`, `data-na-entree`), en plus du « + » de la barre.

## L'analyse — sans clé, jamais sur sa clé (§2.9)
- Chrome d'ordinateur avec le modèle du navigateur : `src/atelier/iaFiche.js` (`remplirFiche`) lit la couverture.
- Partout ailleurs (iPhone, pas de modèle, lecture ratée) : **les règles** (`src/enAttente/remplirFiche.js`) — la couleur
  dominante lue sur la photo (fond retiré par les bords), la catégorie et le colis de SES habitudes (≥ 2 fiches
  identiques), le titre bâti de marque + modèle. Une règle n'est **jamais sûre** : tout ce qu'elle pose est « à vérifier ».
- Sur iPhone, **jamais le mot IA** (« VRM a rempli… ») ; à l'ordinateur sans modèle, UNE ligne le dit dès le départ
  (« IA de Chrome absente : VRM remplit sans »).
- Ce qu'il a écrit n'est jamais remplacé ; rien n'est enregistré avant « Créer l'article » (`M.creerArticleEnAttente`
  puis `M.modifierArticleEnAttente` avec tous les champs).
- Mouvement réduit : pas de balayage ni de scintillement, les champs posés d'un coup.

## Preuves
- `node scripts/bancs/nouvel-article.cjs` : 5 passes (390 tactile clair/sombre UA iPhone, 1512 clair avec un modèle
  inventé, 1512 sombre sans modèle, 390 mouvement réduit) — **99 verts, 0 rouge** ; `--prouve` (l'ancien
  `EnAttente.jsx` d'origin/main) : **15 rouges** (indicateur d'étape, annonce, bilan, marques, champs manquants, champ
  prix d'achat présent, « ⋯ »).
- Bancs voisins remis au pas à pas : `preparer-photos` (4 rouges = les 4 d'origin/main, barre du bas), `en-attente`
  140/0, `rafale-plus` (les 7 rouges d'origin/main + **F. CLS 0,0001 à 1512** : un nœud texte retiré dans la ligne
  « Dossier · N° » quand les photos sont déjà prêtes — non trouvé, à regarder), `annonces-nouvel-article` et
  `bugs-iphone-10dec` adaptés (pas relancés : ils demandent un `dist`).
- Audits verts : traduction, article-pas-paire, style-vintex, icônes, cohérence, studio, quoi-de-neuf.
- Captures : `/tmp/…/scratchpad/na/` (hors dépôt).

## Ce qui reste
- Le CLS 0,0001 de `rafale-plus` à 1512 (ci-dessus).
- La pastille « Rempli par VRM » sur le prix : aucun prix n'est jamais proposé (rien ne se devine).
