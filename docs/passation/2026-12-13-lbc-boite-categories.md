# 13 déc. 2026 — Leboncoin : la boîte entière dans Messages, la bonne catégorie partout (extension 5.643.0)

Branche `claude/tuto-boite-13dec` (avec le tuto et « publiée sans filigrane »).

## Ce que Julien a demandé

> « Je veux aussi que tu te penches sur les republications Le Bon Coin. Normalement, l'extension est capable de
> publier toute seule sur Le Bon Coin. […] On doit pouvoir passer d'une plateforme à l'autre tranquillement, sans
> avoir de problème. Donc entre les catégories […]. Mais pareil, les messages favoris sur Le Bon Coin, ce serait pas
> mal de tout capter bien sur Le Bon Coin. »

## 1. Les catégories (Vinted → Leboncoin)

**Le défaut** : `categorieLbcDe` ne regardait que la FAMILLE de l'article (chaussures, vêtements, sacs…). Un jouet,
un livre, une lampe, une console publiés depuis Vinted tombaient sur une catégorie fausse ou vide ; et au dépôt,
`choisirCategorie` (lbc.js) cliquait la première catégorie portant le bon NOM, quelle que soit sa rubrique :
« Jeux & Jouets » existe sous « Famille » ET sous « Loisirs », « Électroménager » sous « Maison & Jardin » ET
sous « Électronique ».

**Fait** (bloc partagé `<annonce-lbc-regle>`, identique dans `src/App.jsx` et `background.js`) :
- `LBC_PAR_CHEMIN` : ~75 chemins Vinted MESURÉS (`vinted_catalogue`, 2 et 12 déc.) → la catégorie Leboncoin
  MESURÉE (`lbc_catalogue`, 23 nov.), ou `''` quand aucun équivalent sûr n'existe (le dépôt s'arrête et demande,
  jamais une catégorie au hasard). Les noms ambigus sont QUALIFIÉS par leur rubrique (`Famille > Jeux & Jouets`).
- `categorieLbcParChemin` : le plus long chemin connu gagne (3 niveaux, puis 2) ; inconnu ⇒ la règle par famille
  d'avant, inchangée.
- `familleArticle` : montres ⇒ bijoux ; chapeaux, casquettes et la nouvelle racine Vinted « Accessoires de mode »
  (5496) ⇒ accessoires.
- `choisirCategorie` (lbc.js) : la case cochée doit porter la feuille ET sa rubrique quand elle est donnée ; la
  recherche tape le nom seul puis choisit l'option de la bonne rubrique.
- `LBC_CATEGORIES_FICHE` (fiche de publication) : les 24 catégories nouvellement visées y sont.
- ⚠️ Les critères OBLIGATOIRES des catégories autres que Chaussures (53) ne sont pas mesurés : le dépôt les dit
  (« X : à choisir — fais-le, je continue ») au lieu de les deviner, comme avant. Jamais « Publier » tout seul.

**Preuves** : `scripts/audit-lbc-categories.cjs` (32 ✅) — chemins et cibles vérifiés contre les listes mesurées,
18 cas de chemin, la fiche, le vrai `choisirCategorie` sur un faux DOM. Ancien code : 17 rouges. Mutations :
rubrique ignorée dans lbc.js (3 rouges), nom ambigu non qualifié (rouge), `if (pc)` au lieu de `!== null` (rouge).

## 2. La boîte Leboncoin (« tout capter »)

**Mesuré** : Messages ne montrait que les conversations OUVERTES sur leboncoin.fr (`lbc_fil_*`, une seule en prod) ;
la liste de la messagerie (`api/messaging-items-api/v3/conversations`, forme mesurée) ne servait qu'à la veille de
l'ordinateur allumé. ⚠️ Et elle partait ENTIÈRE en `lbcraw` (ses aperçus passent `AD_HINT` : « subject »,
« owner ») — fermé.

**Fait** :
- `lbc-inject.js` : la LISTE chargée par SA page part en `lbcboite` (champs de `convsLbc` : conversation, date,
  aperçu, non lu, annonce, titre ; jamais un nom ni une photo), au nom du compte de CE document seulement ; plus
  aucune réponse `messaging-items-api` ne part en `lbcraw`.
- `lbc-relay.js` → `background.js` `lbcBoite` : cadre principal leboncoin.fr, compte de l'onglet = compte du
  document ; `storeLbcBoite` → `lbc_boite.conversations` par comparer-et-échanger ; une liste plus courte n'efface
  rien, un aperçu plus ancien n'écrase pas, la conversation d'un autre compte n'est jamais réécrite, rien de neuf ⇒
  aucune écriture, 300 au plus. La veille (ordinateur allumé) range aussi la boîte.
- App (`src/leboncoin/boiteLbc.js`, lu par Messages « Tous » et Messages · Leboncoin, projection
  `select=c:data->conversations`) : les conversations jamais ouvertes apparaissent (titre de l'annonce, aperçu,
  point « non lu ») ; un fil rangé prend le message plus récent de la boîte (« de toi » n'est plus su) ; boîte
  illisible ⇒ les fils seuls. Ouverte, une conversation pas encore lue montre son dernier message et « Ouvrir sur
  Leboncoin » (CE fil) : l'ouvrir une fois fait lire le fil entier par l'extension.
- Capacités `lbcboite`, `lbccatchemin` (5.643.0).

**Les favoris Leboncoin** : Leboncoin ne dit pas QUI a mis en favori (VRM n'écrit à personne, §3). Le NOMBRE de
favoris par annonce n'existe que dans la page Statistiques de chaque annonce (`…/stats/…/history/daily`, déjà lu
quand il la visite, `lbcstatsannonce`) ; la forme de la query de cet appel n'a jamais été mesurée : pas de lecture
automatique construite sur une adresse devinée.

**Preuves** : `scripts/audit-lbc-boite.cjs` (28 ✅ ; ancien code 14 rouges ; mutations : autre compte réécrit,
garde `lbcraw` retirée, compte pas su — chacune rouge). Banc `scripts/bancs/lbc-boite.cjs` (390/1512, clair/sombre,
boîte illisible, « Tous ») vert ; fusion retirée ⇒ 6 rouges. Captures regardées.

## Geste de Julien

Installer l'extension 5.643.0 ; ouvrir une fois « Messages » sur leboncoin.fr avec chaque compte.
