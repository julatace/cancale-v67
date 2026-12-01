# 30 nov. — Messages aux favoris classés par ventes (ext. 5.472.0)

Branche `claude/favoris-messages-ventes` (depuis `origin/main` 00a5b4a76). Données des bancs et audits INVENTÉES.

## La demande (amélioration prévue « messages aux favoris classés par ventes »)
Julien écrit plusieurs versions de son message aux favoris (et règle un % d'offre). Lui montrer, par version et par
réduction, ce que ça a vraiment rapporté : envoyés, réponses, ventes — par identité seulement, la couverture dite, et
« pas assez pour conclure » quand c'est trop peu (jamais un faux classement). « Garder la meilleure » d'un toucher, après
SA confirmation, sans jamais changer une règle d'envoi, le rythme ni un plafond.

## Ce que Julien voit
Panneau de l'extension → Favoris → **Statistiques** (là où vivaient déjà les chiffres par version : rien de dupliqué ;
l'ancienne liste « Par version du message », qui numérotait les versions dans l'ordre d'arrivée et mélangeait les comptes,
est remplacée) :
- **« Quel message vend le mieux »** — une phrase : « « Message 1 » vend le mieux » ou « Pas assez pour conclure ». Une
  rangée par version du compte de l'onglet : son nom (Message n, Lot n, Règle r · Message n), le début de son texte, les
  ventes pour 100 messages envoyés (« 25 % ») ou « pas assez », et « 10 ventes sur 40 envoyés ». La meilleure porte
  « Meilleur ». Une version en réserve, un texte modifié pour un envoi ou une version retirée sont montrés sous
  « Autres textes (jamais classés) ».
- **« Garder la meilleure »** (seulement quand il y a un gagnant) ⇒ « Garder « Message 1 » seul ? Les 2 autres passent en
  réserve (rien n'est effacé). » ⇒ « Oui, garder » / « Annuler ».
- **« Quelle réduction vend le mieux »** — « Sans offre », « −10 % »… ; « Offre, % pas noté (avant la 5.472) » montré,
  jamais classé. Pas de bouton : la réduction se règle dans Réglages.
- **« Pourquoi ? »** (fermé) : la raison quand personne ne gagne (« Moins de deux versions ont 20 envois », « L'écart est
  trop petit pour être sûr »…), la règle (identité, 14 jours, même acheteur, 20 envois, 3 ventes, test à 95 %) et la
  couverture (« Sur 88 messages envoyés par ce compte en 30 jours »).
- Favoris → **Réglages** : section **« En réserve »** (les versions mises de côté, « Remettre » ; rien n'est écrit avant
  « Enregistrer »).

## La règle (une seule, pure) — `classerFavoris`, bloc `<favoris-ventes-regle>` de `src/favorisVentes.js`
Recopiée dans background.js par `node scripts/audit-favoris-ventes.cjs --recopie`.
- Les entonnoirs viennent d'`attribuerVentesFavoris` (inchangée : une vente revient à l'envoi le plus récent de LA MÊME
  annonce, ≤ 14 j avant, même acheteur si lu des deux côtés ; jamais un titre). Nouveau : `parOffre` (clé `fvOffreCle` :
  `sans` · le % réglé · `inconnu`).
- Une clé n'est **classée** qu'à partir de **20 envois** ; les autres restent visibles sans rang.
- **La meilleure** n'est dite que si : ≥ 2 clés classées ; la 1re a ≥ **3 ventes** ; elle fait strictement mieux que la 2e
  ET l'écart tient (**test de deux proportions, z ≥ 1,645**, ~95 % unilatéral). Sinon `meilleure = null` et `raison` ∈
  `aucun · une_seule · peu_envois · peu_ventes · egalite · ecart`. Égalité : ordre stable (taux, volume, clé), personne.

## Le fond (background.js)
- `noterChoixFavori` note `p` = le **% réglé** (`pctOffreEnvoi` : `body.offre` en pct, sinon `body.pourcentage`) — SEULEMENT
  pour une offre PARTIE ; offre en € ou à prix fixe ⇒ pas de %. `noterEnvoiFavori` le garde, `entreesReponsesFavoris` le
  publie pour l'app (`favoris_reponses_*`, un scalaire de plus). Aucun autre changement dans la séquence d'envoi.
- `classementFavorisCompte(uid, jours, vu)` : SES envois et SES ventes prouvées (`fpVentesDatees`, la lecture d'avant),
  pour le compte de l'**onglet** seulement (une clé de version n'a de sens que sur SON compte), par groupe comparable
  (« 1 article », « lot », chaque règle ; le reste = `autre`, jamais classé). Ventes pas lues ⇒ `null` (« — ventes pas lues »).
  Rendu dans la réponse `favorisPerso · ventes` (`classement`).
- `favorisPerso · garder` : exige `confirme`, REFAIT le classement (même règle, même période), refuse si la version touchée
  n'est plus la meilleure de son groupe, met les autres du groupe EN RÉSERVE, puis passe par le chemin « Enregistrer » de
  l'éditeur (mêmes contrôles des textes, même copie `vrm_favoris_reglages_{uid}` ; offre et rythme non envoyés ⇒ inchangés).
  Sans versions personnalisées, il part des textes d'avant que le panneau montre (`a1`…`a5`, ids gardés : les
  statistiques suivent).
- `fpReglage` (bloc `<reglages-auto-ligne>`, recopié par `audit-reglages-auto --recopie`) garde `reserve` (16 au plus,
  `{ id, texte, g }`). La règle du choix (`fpGroupes`) ne lit que `un`, `lot`, `regles` : une version en réserve ne part
  JAMAIS.

## Ce qui NE change PAS
Règles d'envoi, pause au hasard 20–60 s, plafonds (15 favoris/h, 50 actions/h, jour), plancher de l'offre, arrêt au
captcha, compte de l'onglet. Aucune bascule automatique : seul SON « Oui, garder » change SES versions.

## Textes
5 langues dans `vrm-ui.js` : `fcl_*` (35 clés). Quoi de neuf : `favoris-messages-ventes`.

## Preuves
- `scripts/audit-favoris-classement.cjs` (nouveau) : **23 verts** — K1 bloc identique ; K2 gagnant net (10/40 contre 1/40) ;
  K3 petits échantillons (19 envois, une seule version, 2 ventes contre 0, aucun envoi) ; K4 égalité, petit écart, ordre
  stable ; K5 identité (50 annonces au même titre, autre acheteur) ; K6 par réduction, « % pas noté » jamais classé ; K7 le
  % noté seulement pour une offre partie et publié ; K8 compte de l'onglet seul, groupes, réserve jamais classée, ventes
  pas lues ⇒ null ; K9 « Garder » : sans « Oui » rien, pas la meilleure rien, la meilleure ⇒ réserve, offre/rythme/règles
  intacts, 200 tirages sans version en réserve. `--prouve` : **10/10 mutations rouges**. Sur `origin/main`
  (`--src` d'un `git archive`) : **rouge** (la règle n'existe pas).
- Banc `scripts/bancs/panneau-favoris-tableau.cjs` : **299 verts** (C1–C7 nouveaux, 390 tactile et 1512, clair et sombre) :
  phrase, rangs, « Meilleur », « pas assez », par réduction, « Pourquoi ? » fermé puis ouvert, une phrase ≤ 8 mots par bloc,
  la question avant tout envoi, « Annuler », UN geste confirmé, « Pas assez pour conclure » sans bouton, la réserve dans
  Réglages (« Remettre », « Enregistrer »). Captures regardées : `scripts/bancs/captures/panneau-favoris-tableau/*-C-*.png`.
- Audits verts : `audit-favoris-*`, `audit-carte-extension`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`,
  `audit-quoi-de-neuf`, `audit-identite`, `audit-reglages-auto` ; `npm run build`.

## Limites
- Les offres parties avant la 5.472 n'ont pas leur % : « % pas noté », montrées, jamais classées — le classement par
  réduction se remplit au fil des nouveaux envois.
- Le classement est celui du compte de l'onglet (les autres comptes : ouvrir leur onglet).
- L'app (Statistiques › Pilotage) garde ses totaux ; elle ne montre pas le classement par version (les textes des versions
  vivent dans l'extension). La règle `classerFavoris` est dans `src/favorisVentes.js` si on veut l'y ajouter.
- Une meilleure version qui porte `{marque}`, `{taille}`, `{prix_offre}` ou `{remise}` ne peut pas rester SEULE (« Enregistrer »
  exige une version sûre) : le refus est dit, rien ne change.

## Geste de Julien
Installer **5.472.0**, puis Favoris → Statistiques.
