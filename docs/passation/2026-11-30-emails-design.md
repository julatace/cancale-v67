# 30 nov. 2026 — E-mails et « Depuis ta dernière visite » refaits (lot emails-design)

Julien, deux captures iPhone (sombre, 390 px) : « Améliore ces design c'est de la merde ».
Les captures ne sont PAS dans le dépôt (données réelles). Les preuves utilisent des données inventées.

## Ce qui était faux sur ses captures

**E-mails** (`src/BoiteEmails.jsx`, `src/emails-mail.css`)
- « Relier » cassé en « Reli / er » sur trois rangées (le libellé du bouton natif a `overflow-wrap: anywhere`, le bouton
  serré par la carte) ;
- la carte « 3 comptes n'envoient aucun e-mail à VRM » répétait la même phrase longue sur chaque compte et prenait la
  moitié de l'écran à chaque visite (carte de reproche récurrente, §2.10) ;
- un rond gris au « V » mou pour chaque e-mail Vinted, « Vinted » écrit en titre de chaque rangée, le sujet tronqué,
  la nature (« Message », « Évaluation ») en gris dessous ;
- le « ? » du titre : un grand rond plein (règle `vrm-premium` de `src/design/studio-reste.css`).

**Depuis ta dernière visite** (`src/capteNotif/FeuilleArrivee.jsx`, `src/capteNotif/capte.css`)
- un rond de lettre VIOLET posé sur la photo de l'article : c'est la photo de profil par défaut de Vinted (une image) ;
- « Tout vu » en aplat VERT : le plein de la nuit est `#5BD68F` (`src/natif/jetons.css`, décision du 26 nov.) ;
- une pastille « Nouveau » sur chaque carte, une médaille étoile et un compteur géant « 3 nouveautés » ;
- le message coupé dès la première ligne ; un liseré blanc en haut de la feuille.

## Ce qui a changé

**E-mails**
- La marque du site, comme une icône d'app : tuile 40 px à la couleur du site, dessin de `public/brands/<site>.svg`
  (la même source que `src/natif/logo-site.css`) ; transporteurs : leur tuile existante ; inconnu : monogramme neutre.
- La rangée : titre = l'article LU dans le résumé (`resume.a`), sinon le sujet ; heure à droite ; dessous la nature en
  petite pastille neutre, puis l'essentiel (sans redire l'article), le geste, le compte. Le nom du site n'est plus écrit
  (la marque le dit) ; un expéditeur sans marque garde son nom en tête de la 2e ligne. Point non lu 8 px à l'encre,
  aligné sur le titre (plus l'accent vert la nuit).
- Comptes à relier : UNE rangée de 56 px. Un compte ⇒ son pseudo, un chiffre court, « Relier » (le pas-à-pas d'un
  toucher). Plusieurs ⇒ « 3 comptes à relier › » ouvre une feuille, une rangée par compte (pseudo + « 44 ventes sans
  e-mail »). La preuve entière (`phraseARelier`) reste le nom accessible de chaque rangée. Le libellé « Relier » est
  dans la rangée (jamais un bouton dans un bouton) et ne passe jamais à la ligne.
- Le « ? » du titre d'E-mails : glyphe 20 px gris, sans aplat, cible 44 (même couche `vrm-premium`, un cran plus précis).
- Deux e-mails identiques côte à côte (« Nouveau message à propos de … » à la même minute) : **laissés séparés**. Le résumé
  d'un message n'a que `de` (pseudo) et `a` (titre de l'article) — aucune identité de conversation. Les regrouper serait un
  rapprochement par ressemblance (§5). Les rafales de 3+ (piles) restent comme avant.

**Depuis ta dernière visite**
- En-tête sobre : une ligne « 3 nouveautés » ; plus de médaille, de compteur qui défile, de pastille « Nouveau », de confettis.
- Une liste groupée par sorte (rangées séparées d'un filet), la photo de l'article propre (coins 11, rien dessus) : la
  photo de profil n'est plus dessinée (le pseudo reste écrit). Pastilles d'icône neutres (plus de vert ni de teal).
- Le message se lit sur deux lignes ; une offre en montant (« Offre : 45 € ») en encre. Le montant d'une offre écrite en
  texte (« Bonjour, accepterais-tu de… ») n'existe dans aucune donnée captée (la boîte ne garde que `description`) :
  le message entier est montré.
- « Tout vu » : la touche neutre (`variante="teinte"`, pleine largeur).
- Le liseré blanc : l'anneau de focus `:focus-visible` (couche `vrm-a11y`) posé sur la feuille, qui reçoit le focus PAR LE
  CODE à son ouverture (`tabIndex=-1`). Exception étroite dans `src/design/accessibilite.css` : `.n-feuille[tabindex="-1"]`
  ne dessine pas d'anneau (vaut pour toutes les feuilles natives ; leurs boutons gardent le leur).

Rien de métier ne change : aucune règle, aucune donnée, aucune lecture de plus.

## Preuves
- `scripts/bancs/emails-propre.cjs` (nouveau) : l'app RENDUE, harnais de `nouveau-vendeur`, 4 comptes dont 3 à relier,
  390 tactile et 1512, sombre et clair. M1 aucun libellé de bouton sur deux lignes ; M2 comptes à relier ≤ 64 px, phrase
  longue jamais répétée, feuille une rangée par compte, SON pas-à-pas ; M3 marque à la couleur du site, nom du site pas
  en titre, titre = article, nature en pastille ; M4 « ? » ≤ 30 px dessinés sans aplat ; V1 aucun violet, aucun bouton
  plein vert, aucune pastille « Nouveau », pas de médaille, rien sur la photo, pas de liseré ; V2 message sur deux lignes,
  offre avec montant. **Sur le code d'avant (`BANC_DIST=<dist d'avant>`) : 20 rouges** ; après : vert.
- `scripts/bancs/feuille-retour-jeu.cjs` rejugé sur les règles sobres (G), ses mutants inchangés.
- Audits : traduction, quoi-de-neuf, boite-emails, boite-mail, relier-compte, arrivee-capte, textes-courts, actions-serie.
