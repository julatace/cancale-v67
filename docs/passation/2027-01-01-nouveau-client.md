# Nouveau client (1er janvier 2027) — branche `claude/v20-nouveau-client`

Base : `claude/v19-reunion`. Aucune PR, aucune fusion, aucun déploiement, aucune requête à la base de production, aucun
paiement ouvert, aucune migration. Données des bancs et des captures : inventées.
Détail des deux sous-chantiers : `2027-01-01-nouveau-client-exemple.md` (app remplie d'exemple, photos de l'accueil) et
`2027-01-01-abonnement.md` (Gratuit, essai, expiré, impayé, tarifs).

⚠️ **L'EXTENSION CHANGE** : `vinted-sync-extension/background.js` (le Gratuit imprime ses bordereaux, comme les pages publiques le
promettent). Version NON montée, zip NON refait : à faire par qui assemble.

## Notes par écran (sur 10, avant → après)

| écran | avant | après | ce qui reste pour mieux |
|---|---|---|---|
| Accueil public | 6 | 8 | 338 Ko compressés avant de défiler, 3,2 s en 4G (inchangé) ; captures à refaire après les refontes des autres sessions |
| Tarifs | 8,5 | 8,5 | la page annonce « 3 jours gratuits, sans carte », l'app ne le propose pas tant que le paiement est fermé : question plus bas |
| Inscription | 7,5 | 9 | — |
| Connexion | 8,5 | 9 | — |
| Mot de passe oublié | 7 | 9 | — |
| Premiers pas (4 étapes), installation de l'extension | 7,5 | 9 | l'installation par dossier reste longue (4 pas) tant que la fiche du Chrome Web Store n'existe pas |
| Liaison du premier compte Vinted | 7 | 9 | — |
| Première ouverture | 5 | 8,5 | deux invitations se suivent encore (jamais l'une sur l'autre) |
| Écrans vides | 7 | 8,5 | Annonces à l'ordinateur : le geste est dans la barre, pas au centre |
| Exemple : Aujourd'hui | 3 | 9 | |
| Exemple : Ventes | 4 | 9 | |
| Exemple : Achats | 5 | 8 | |
| Exemple : Stock | 4 | 8 | ouvert directement, « Doublons de N° pas vérifiés » |
| Exemple : Statistiques | 1 | 9 | « Pays de l'acheteur : pas encore lu » |
| Exemple : Argent | 1 | 9 | |
| Exemple : eBay | 2 | 6 | « Bien démarrer » reste à 2 sur 3 |
| Exemple : Messages | 5 | 7 | « À vérifier » en tête, pas de photo à droite |
| Gratuit : Aujourd'hui | 4 | 8 | |
| Gratuit : Ventes | 8 | 8,5 | |
| Offres dans Paramètres, à l'ordinateur | 6,5 | 9 | |
| Paiement fermé | 6 | 9 | |
| Essai (1er jour, 3e jour, dernier jour) | 8,5 | 8,5 | |
| Essai fini | 7 | 8,5 | |
| Abonnement terminé | 8,5 | 8,5 | |
| Prélèvement refusé, pause | 9 | 9 | |
| Serveur en panne | 3 | 7,5 | la pastille dit « données de hh:mm » même sans donnée à l'écran ; sans offre gardée, un abonné voit des cadenas dans la carte du mois |

**Sous 9 et pas repris** : la plupart touchent des écrans que d'autres sessions refont (Achats, Stock, eBay, Messages), je les
note sans les corriger.

## Défauts trouvés et corrigés (à la cause)

- **Pages publiques** : promesses fausses ou vieilles retirées (prix, langues, limites du Gratuit, bouton d'installation qui donnait
  un zip nu). Deux audits neufs : `audit-promesses-publiques`, `audit-bordereau-gratuit`.
- **Gratuit et Starter** : des sommes réelles se lisaient dans Aujourd'hui et Ventes ⇒ cadenas. Si le serveur ne répond pas, la
  dernière offre lue est gardée.
- **Essai fini** : VRM disait « Ton abonnement a pris fin » à quelqu'un qui n'en a jamais eu ⇒ « Ton essai est terminé ».
- **Première ouverture** : accueil, guide, bulle « Nouveau » et « compte relié » s'empilaient ⇒ un à la fois ; « compte relié » attend
  aussi 3 s après un toucher et revérifie juste avant de paraître.
- **Guide d'Argent** : il visait des blocs disparus et ne partait plus. Guide de l'extension : pareil.
- **« Clôturer l'année »** proposé à un compte sans aucune vente cette année-là ⇒ plus proposé.
- **Installation** : « Pas encore là » au-dessus de « pas encore branchée » ⇒ « À brancher ».
- **Exemple** : écrans vides ou à « — » remplis ; Favoris répondait par un refus ; bandeau « Exemple — do… » coupé au téléphone.
- **Ventes vide à l'ordinateur** : aucun geste ⇒ « Voir mes annonces », comme au téléphone.
- **Serveur en panne, rien de gardé sur l'appareil** : Aujourd'hui était un écran vide ⇒ « Ta journée n'a pas pu être lue ».
- **Chemins écrits dans l'aide et l'app** : « Comptes et sites → Comptes eBay », « Ma configuration », « Sur le téléphone » n'existent plus sous ce nom ⇒ les vrais noms, dans les 5 langues et l'aide publique.
- Connexion : un seul titre, touches de 44 px, QR caché sur iPhone, e-mail incomplet dit.

## Bancs remis sur l'app d'aujourd'hui (jamais affaiblis)

`parcours-nouveau` (ancien parcours en 8 étapes), `demos`, `guides-premiere-fois`, `premieres-minutes`, `compte-relie`, `mode-exemple`,
`chemins-aide` (menu renommé), `premier-contact`, `demarrage-parcours`, `inscription-parcours`. `etats-client` et `accueil-demo` lisaient
une autre compilation que celle demandée. `_porte-banc.cjs` : un banc qui ne répond rien à la question de l'offre joue un abonné dont
le serveur se tait (la dernière offre lue) ; sinon les sommes restent cachées, ce qui est voulu dans l'app.

## Résultats des contrôles

La version finale se compile. **Verts sur la compilation juste avant les derniers textes d'aide** : `parcours-inconnu`, `compte-relie`, `demos`, `mode-exemple`, `premieres-minutes`.
**Verts sur une compilation de la même nuit, avant les deux ou trois dernières corrections** : `premier-contact`, `inscription-parcours`,
`demarrage-parcours`, `premier-lancement`, `compte-ajoute`, `recuperation-auth`, `connexion-claire`, `parcours-essai`, `tarifs-prix`,
`accueil-demo`, `accueil-installation`, `apercu-net`, `guides-premiere-fois`.
`etats-client` : 271 verts, aucun rouge, mais coupé à 15 minutes avant la fin. `parcours-nouveau` : deux parties sur l'ensemble, à 390 clair.

**Rouges, nombre identique ou voisin sur la compilation d'avant** (attentes anciennes, non réécrites) : `accueil-design` 13,
`tarifs-versions` 11, `hors-ligne-ecrans` 9 (dont le geste « Retiré » hors ligne introuvable : à regarder par qui tient Colis),
`site-public` 20 (21 avant), `rentabilite` 13.
**Rouges non comparés** (ces bancs lisent toujours `dist/`, ou pas rejoués avant) : `carte-stats` 12, `journee-v2` 13, `panne` 48 (il cherche
l'ancienne grande carte ; une panne courte se dit par la pastille depuis le 17 déc. ; aucun écran n'affirme une chose fausse),
`offres-detail` 16 (IA « Bientôt » et Elite ouverte), `abonnement-pause` 4, `offres-un-ecran` 2, `offres-partout` 2, `studio-journee` 4,
`accueil` (ancien site). `abonnement` et `abonnement-propre` : environ 45 chacun, coupés avant la fin.
`ventes-e2` : pas terminé (arrêté).

## À trancher par Julien

1. **Essai de 3 jours pendant que le paiement est fermé** : le serveur l'accepterait, l'app ne le propose pas. L'ouvrir ?
   La page des tarifs, elle, l'annonce déjà : il faut l'ouvrir ou l'enlever de la page.
2. **CGV, non modifiées** : art. 2 (Gratuit « extrait flouté », plus vrai) ; art. 4 (impression refusée à un compte expiré ; chemin de
   suppression du compte, 30 jours) ; art. 9 (« éteints par défaut ») ; chemins « Paramètres → Abonnement » et export.
   « Mon compte » reste écrit dans `cgu.html` et `confidentialite.html`.
3. **Suppression après inactivité** : 6 mois dans le code (`JOURS_GARDE`), 12 mois dans la page de confidentialité. Lequel est le bon ?

## Chemins de l'aide : ce qui reste

Annonces, Ventes, Achats, Messages sont maintenant SOUS l'onglet du site : l'aide écrit « Achats → À retirer », il faut lire
« Vinted → Achats → À retirer ». Non réécrit (des dizaines de textes, 5 langues, et d'autres sessions refont ces écrans).
« Étiquettes » et les chemins « eBay → … » n'existent qu'une fois eBay relié. « Annonces → Republier » : pas prouvé (le banc n'a aucune annonce).
« Argent → Déclarer → Registres » et « → Pour mon comptable » : pas trouvés sous ces noms (écran d'une autre session).
Derniers relevés : chemins « Paramètres » 49 verts, 9 rouges (Windows, Gmail, extension, ou eBay à relier) ; « Argent » 9 verts, 2 rouges.
Le banc entier n'a pas été rejoué jusqu'au bout sur la version finale. Ses requêtes vers la vraie base ont été refusées dans le navigateur
par la garde : rien n'est sorti ; il quitte maintenant la page avant de la fermer (pas rejoué depuis).
`chemins-aide` ouvre maintenant une page neuve par chemin, et y entre par l'onglet du site.

## Vu hors de ma zone, non corrigé

- Aujourd'hui : une vente qui arrive pendant que l'app est ouverte ne paraît pas sans recharger (`vendu-aujourdhui-relu`, rouge aussi
  sur une compilation d'avant les cadenas).
- Achats et Ventes n'ont pas la même couleur de bouton que le reste. Achats en cours : le prix de l'article seul.
- `abonnement-propre`, `parcours-client`, des parties de `site-public` et `tarifs-versions` attendent d'anciennes offres.
- `audit-web-store` : 2 rouges, les mêmes sur la base. `audit-coherence` : rouge ici faute d'historique de `main` (copie partielle).

## Pas prouvé

- Aucun essai sur un vrai iPhone ni un vrai Chrome avec l'extension : navigateur de banc seulement.
- Aucun paiement, aucun e-mail réel (confirmation, mot de passe oublié).
- Hors ligne à la première ouverture ; états d'abonnement en sombre à 390 et en clair à 1512 : vus en partie.

## Deuxième passage, sur la réunion (1er janvier, 3 h – 4 h UTC) — branche `claude/v20-nouveau-client-2`

Partie de `54143a0e24`. Contient les chemins de l'aide (les 2 derniers commits de la 1re branche).

- **Fuite corrigée** : au Gratuit, Achats montrait « dépensé aujourd'hui / cette semaine / ce mois » en clair ⇒ cadenas (`DepensesBande.jsx`). Aucun banc ne
  cherchait ces trois totaux : `voir-comme` les apprend maintenant, et juge aussi **hors ligne** et **un vrai changement d'offre**.
- Premier résultat au Gratuit : « Vendu ce mois-ci » et « Argent en attente » sous cadenas (`premier-resultat` : 141 verts, montants en Pro, cadenas au Gratuit).
- Premiers pas : plus de « Commence ton essai gratuit » quand le serveur dit toutes les offres fermées (vu à l'écran, `premiers-pas` partie F, rouge sur l'ancien code).
- Parcours d'un inconnu, 390 et 1512 : vert. Voir comme, 12 écrans à 390 et 1440 : Gratuit et Starter sans aucune somme ; Pro et Elite parcourus, ils voient leurs sommes.
- **Reste** : à la 1re ouverture après une baisse vers Gratuit, l'ancien montant peut paraître un instant, avant la réponse du serveur (la dernière offre lue fait foi).
- Déjà rouges sur la réunion sans ces corrections : `premier-resultat` parties K (« Ma configuration » dans Aujourd'hui) et E (eBay seul). `demarrage-parcours` : 1 rouge, non comparé.
- Vu en Pro sur Vinted : ouvrir l'écran eBay directement propose « Relier mon compte eBay », alors que le menu le range dans « Avec l'offre supérieure ». À vérifier avec le vrai serveur.

### Suite, 3 h 35 – 4 h 10 UTC (sur `claude/v20-correctifs`)

- **Essai** : `mode=places-lancement` rend `paiementOuvert` (la règle de `offres.*.ouvert`) ; l'accueil, /tarifs et la calculette ne disent « 3 jours gratuits » et
  « Essayer … » que s'il vaut `true`, sinon « à l'ouverture des abonnements » et « Choisir … ». Pages fixes (aide, FAQ, llms.txt, comparatif, kit créateur,
  parrainage) : une phrase vraie dans les deux cas. Banc `essai-selon-paiement` (5 langues, 390 et 1440).
- **Deuxième fuite corrigée** : la fiche d'un article montrait son bénéfice au Gratuit (`FichePaire.jsx`, `useSommes`) ; `rentabilite` V6 le garde.
- **CGV** : `2027-01-01-cgv-a-valider.md`, rien de modifié dans la page.
- **Bancs** : `tarifs-versions` et `rentabilite` remis à jour, verts. `site-public`, `accueil-design`, `accueil` décrivent surtout une ancienne page d'accueil : non
  réécrits, pas tout départagé. À regarder : 1,5 Mo avant de défiler au téléphone (limite du banc 520 Ko), fichier d'entrée 98 Ko compressés (limite 26) ; déjà ainsi avant.
- Encore rouges, sans rapport avec ces textes : `premiers-pas` D (déjà rouge avant), `parrainage-ecran` (4), `parrainage-lot54` (2) ; `compte-neuf` coupé par le temps.
