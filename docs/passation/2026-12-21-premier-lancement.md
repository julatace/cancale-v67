# 21 déc. 2026 — Premier lancement guidé, et libérer la place d'un compte Vinted

Branche `claude/premier-lancement-21dec` (partie de `claude/offres-finales-21dec`, PR #2388). « Pour le prochain train app » :
PR ouverte, **pas fusionnée**.

## Ce que Julien a dit

« On n'est pas du tout accompagné par l'application » ; « on ne sait pas du tout quand l'IA intervient » ; puis les offres
finales (Gratuit / Extension 10 € / Tout VRM 20 €). Un nouveau client ne doit jamais être perdu, et un abonné à 10 € (5
comptes Vinted) qui change de compte ne doit pas rester bloqué.

## 1. Le premier lancement : « Étape N sur 4 »

Il n'y a PAS de nouvel accueil : c'est « Bien démarrer » (`src/parcoursNouveau/`, le parcours qui s'ouvre seul pour un
compte neuf depuis le 20 nov.) qui passe à quatre étapes. Mesuré avant : `plateformes · extension · comptes · etiquetage`,
aucune étape d'offre, l'étiquetage comptait comme une étape.

| étape | page | ce que VRM voit (jamais un faux succès) |
|---|---|---|
| 1 · Ton compte | « Tu vends où ? » + « Ton compte VRM : e-mail · Créé » | la session (l'e-mail de SA session) ; les sites rangés (`vrm_plateformes_affichees`) |
| 2 · Ton offre | LE composant des offres de l'Abonnement (`ChoixForfait`), Gratuit coché, sans carte | `/api/compte?mode=abonnement` (`etatOffre`, `src/parcoursNouveau/regle.js`) |
| 3 · L'extension | inchangée (navigateur reconnu, « Ajouter l'extension », brancher) | le pont, la page Extension (`etatExtensionDirect`) |
| 4 · Tes comptes | ouvrir vinted.fr ; « Ce qui arrive dans VRM » | la première lecture : annonces / ventes / achats LUS (`donneesArrivees`) |

- **L'offre** : serveur pas lu ⇒ « Pas pu vérifier » (jamais fait, même avec un choix rangé) ; Gratuit choisi par LUI et
  serveur lu ⇒ fait ; Extension ou Tout VRM choisi ⇒ le parcours se ferme **sans être écarté** (`onFermer('pause')`),
  Paramètres → Abonnement s'ouvre avec cette offre présélectionnée (`poserOffreDemandee`, `src/abonnement/ouvrirOffres.js`, le même geste que `ProposerOffre`) — le paiement, les
  CGV et la rétractation se font LÀ, jamais dans le parcours ; tant que le serveur ne montre pas l'abonnement vivant (ou
  l'essai) l'étape est « attente » ; il revient ⇒ fait. SON choix est rangé dans la position (`vrm_parcours_nouveau.offre`,
  synchronisée) : un autre appareil reprend au même point.
- **Les données en direct** : « J'attends ton compte Vinted » → « Lecture en cours… » (point qui respire, rien sous
  mouvement réduit) → « 12 annonces lues », relu toutes les 5 s. Un compteur pas lu reste « — », jamais 0.
- **L'étiquetage** n'est plus compté : une rangée « Quand tu veux » sur « Tout est prêt » (comme le premier import).
- eBay seul : 3 étapes (compte, offre, relier eBay).
- Reprise, « Plus tard » (écarté pour de bon, repris depuis Paramètres), « Passer », fini ⇒ plus jamais montré : inchangés.
- **Pas de tutoriel d'installation** pas à pas : Julien l'a refusé le 12 déc. (« Ne fais pas ces tutos… je vais bientôt la
  mettre dans Google Chrome ») ; le navigateur est reconnu et le bouton est le bon (Web Store dès que `LIENS_BOUTIQUES`
  a la fiche, sinon le zip). Si Julien veut les pas par navigateur, c'est une décision à lui redemander.

Référence de forme (Linear, Revolut, Notion) : une question par page, la progression visible, le choix par défaut
déjà posé (Gratuit), et l'état réel affiché en tête de page plutôt qu'une coche décorative.

**Reprise du 21 déc. soir (revue du coordinateur, décision de Julien : l'écran des offres « à la VTools »)** :
- l'étape 2 ne dessine plus sa propre liste ni la capsule « Ce que VRM voit » : elle REND `ChoixForfait`
  (`src/abonnement/ChoixForfait.jsx`, la même source `offresInclus.js`) — un dessin, une source. Ce que le serveur montre
  devient une marque « Ton offre actuelle » sur SA carte (nouvelle prop `actuelle`, jamais posée sur « pas su ») ;
  « pas su » = une ligne dans le composant. Les gestes du composant sont des contours (« Choisir … ») : le seul plein reste
  celui du bas (« Continuer en Gratuit » / « Choisir Extension »). À l'ordinateur la colonne de l'étape s'élargit (1120 px)
  pour les trois cartes côte à côte ; au téléphone la piste glisse, dans la marge de 16 px.
- l'offre demandée passe par `poserOffreDemandee` (`ouvrirOffres.js`, le geste de `ProposerOffre`) : `offreVoulue.js`
  (le doublon de ce parcours) est retiré.
- **Défaut trouvé en passant** (depuis le 12 déc., 49769ee178) : dans le parcours, « Qui numérote ? » était une rangée-lien
  vers Paramètres → Numéros SANS lien (le parcours n'en passe pas) : rien ne se touchait, l'étape étiquetage ne pouvait
  jamais se faire. `EtiquetageReglage` pose les deux choix sur place quand il n'a pas `onNumeros` (même écriture,
  `ecrituresMethode`) ; Paramètres garde UN seul « Qui numérote ? » (le lien). Le banc `demarrage-parcours` refait sa
  section étiquetage sur ce chemin (et juge le plein de l'extension sur la règle — le lien du paquet — plus sur le mot).

## 2. Libérer la place d'un compte Vinted

- **Base** : migration **065** (`supabase/migrations/065-places-liberer.sql`), **écrite, PAS appliquée** (après la 064) :
  table `comptes_offre_liberations`, fonction `vrm_compte_offre_liberer(owner, plateforme, compte, jours)` (supprime la
  place de CE compte de CE vendeur, note le gel), et `vrm_compte_offre_prendre` remplacée : la plus petite place ni occupée
  ni gelée pour un AUTRE compte (le même compte peut reprendre la sienne). Même verrou que la prise. RLS sans politique,
  `service_role` seul.
- **Anti-rotation** : une place libérée reste gelée `GEL_PLACE_JOURS` = 7 jours (source `api/_lib/plan-offres.js`) pour
  tout autre compte ⇒ au plus un nouveau compte par place et par semaine. C'est dit à l'écran et dans la confirmation.
- **Serveur** : `POST /api/compte?mode=liberer-place { compte }` (aucune nouvelle fonction, 12 au plus), au nom de la
  **session** (le propriétaire n'est jamais lu dans le corps) ; 200 libérée (avec la date) · 404 pas de place · 503 pas su
  (rien n'a changé). L'abonnement rend `comptesVinted.places` / `gelees` (`null` = pas su). Règle pure :
  `api/_lib/places-offre.js`.
- **Écran** : Paramètres → Abonnement, sous « Comptes Vinted 2/5 » : « Comptes qui ont une place » (le nom vient de SES
  comptes), « Libérer cette place » (bouton secondaire) ⇒ confirmation (« L'extension n'agira plus pour ce compte : ni
  republication, ni message aux favoris, ni offre. Ce qui est déjà dans VRM reste. ») ⇒ « Place libérée. Libre pour un
  autre compte le … ». Places pas lues ⇒ « Pas pu lire les places », aucun bouton. `src/abonnement/PlacesComptes.jsx`,
  `src/abonnement/places.js`.

## Preuves

- `node scripts/audit-premier-lancement.cjs` : 71 verts ; **61 rouges sur l'arbre d'avant** (`--arbre=`, `git archive
  origin/claude/offres-finales-21dec`) ; `--prouve` : 15/15 mutations rougissent (dont « l'étape redessine sa liste »,
  « pas su marqué actuelle », « qui numérote sans geste »).
- Banc `scripts/bancs/premier-lancement.cjs` (390 tactile et 1512, clair et sombre) : parties O (offre, données en
  direct) et L (places). `demarrage-parcours.cjs` et `audit-parcours-nouveau.cjs` suivent les 4 étapes.
- Audits relancés verts : parcours-nouveau, offres-finales, traduction, fonctions-api, plans-solo-pro, premiers-pas,
  article-pas-paire, parcours-arrivee, accueil-nouveaux, portee-modules, quoi-de-neuf.

## Gestes de Julien

- Appliquer la **065 après la 064** (Supabase → SQL Editor → coller → Run). Sans elle : la liste des places dit « pas su »
  et aucun bouton ne libère ; rien d'autre ne change.
