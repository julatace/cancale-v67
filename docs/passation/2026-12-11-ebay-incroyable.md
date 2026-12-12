# 11 déc. 2026 — eBay « incroyable » (branche `claude/ebay-incroyable`, PR en brouillon)

Julien : « pour eBay, vraiment, tout doit être incroyable. On va pouvoir choper des utilisateurs. Juste pour eBay. »
« une connexion absolument parfaite… de beau design, minimaliste, en accord avec l'application ».
Puis, sur sa capture `ebay-direct-390-sombre-page.png` (écran « Compte eBay relié ») : neuf défauts à refaire en priorité ;
puis « fais un robot qui conseille » ; puis (décision du 11 déc.) « dis article, pas paires ».

Partie de `origin/claude/ebay-onglet-integration` (#1934, fusionnée dans `main` depuis). Fusions faites par de VRAIS `git merge` :
#1893 `claude/ebay-fiche-texte`, #1890 `claude/ebay-europe`, `claude/robot-conseiller-11dec` (le robot et le moteur), puis `main`.

## 1. La revue (phase 1) — les défauts, du pire au moindre

Captures « avant » : bancs `ebay-direct`, `ebay-connexion-belle`, `espace-ebay`, `ebay-seul-parcours` sur le dist d'avant
(scratchpad de la session, `captures-11dec/ebay-incroyable/avant/`, et celles du 10 déc. `captures-10dec/ebay/`).

| # | défaut | où | état |
|---|---|---|---|
| 1 | Le build TOMBAIT après la fusion de #1893 : `lazySur` importé deux fois dans `src/ebayGestion.jsx` (esbuild : « already declared ») | fusion | corrigé |
| 2 | « Aucune vente eBay encore » affiché à côté d'une vente directe de 95 € : « rien lu » disait « rien » (§5) | Compte eBay relié, Argent | corrigé : « Aucune vente » seulement quand les commandes de CHAQUE compte sont lues en entier (`complet`), sinon « Ventes pas encore lues · — » |
| 3 | L'en-tête collant passait à moitié sur le contenu au défilement (capture de Julien) | Compte eBay relié | corrigé : il ne colle plus (la barre de titre fixe est l'affaire de la coque, `claude/entete-fixe-11dec`) |
| 4 | « Lecture indisponible · Pas relu… » sec, et contradictoire avec « En direct · Allumé » | Lectures | corrigé : l'état vrai, l'heure de la dernière lecture réussie, le geste (relire CE compte) |
| 5 | Deux « Actualiser » (texte en tête + rangée), en-tête lourd (logo, titre, phrase de 2 lignes, bouton texte) | Compte eBay relié | corrigé : titre court « eBay relié » / « N comptes eBay », UN rond v4 (icône `sync`) qui tourne pendant la lecture |
| 6 | Hiérarchie à l'envers : l'état technique d'abord, l'argent ensuite | Compte eBay relié | corrigé : le robot, l'Argent, les comptes, la publication ; Lectures et « En direct » en bas |
| 7 | « masquée sur Vinted (1) · retirée de Leboncoin (1) » : jargon et parenthèses | En direct | corrigé : « masquée sur Vinted, retirée de Leboncoin » ; le nombre seulement s'il dépasse 1 |
| 8 | Paragraphe en pied + « Allumé : eBay prévient VRM tout de suite » répété | En direct | corrigé : une ligne (« Ventes, offres et questions dès qu'elles arrivent » / « Éteint · relu toutes les 15 min ») |
| 9 | Titres de section qui répètent « eBay » sur l'écran eBay | Compte eBay relié | corrigé : « Argent », « Lectures », « En direct » |
| 10 | Messages de synchronisation en français en dur (`setRetour('…')`) | Compte eBay relié | corrigé : `tr('ecx.sync.*')` en 5 langues ; un succès ne dit rien (le chiffre change) |
| 11 | Deux remises « au plancher » concurrentes après la fusion de #1890 (Soldes, Europe) et du marketing (Promotion) sur la même action `poserremise` | api/_lib/ebay-remises.js | réconcilié : `strict:true` (Soldes : tout ou rien, plancher relu en direct, 409 `exclues`) sinon le chemin marketing (écartés dits, le reste posé). Les DEUX écrans restent : décision pour Julien (§4) |
| 12 | `ConnexionEbayGuidee` importé par #1890 alors que le fichier n'existe plus | src/ecrans/Ebay.jsx | import retiré |
| 13 | Le crayon « Titres eBay » (#1893) en bouton carré dans la barre d'onglets v4 | onglet eBay | rangé en rangée dans « Réglages eBay » quand l'écran est un onglet |
| 14 | Aucun conseil : l'espace montre des chiffres mais ne dit jamais quoi faire d'abord | espace eBay | fait : le robot qui conseille (§2) |

Ce qui reste vu mais pas touché (hors de ce lot ou décision à prendre) :
- Espace eBay, case « Versé · rien lu » à « — » : vraie règle §5 (pas su = —), mais une carte au « — » contredit la direction
  « une carte sans valeur n'est pas montrée » (skill vrm-design, AJOUT 3). À trancher avec Julien.
- Messages → Offres : bouton texte « Actualiser » et « pages chargées uniquement » (même motif que le n° 5, autre écran) ;
  « Accepter » plein ×2 sur un écran (un seul plein par écran).
- « Pour bien réussir » liste « Questions · 3 sans réponse » : écran existant d'un autre lot ; le robot, lui, n'en parle JAMAIS
  (refus du 11 oct. : rappel des messages sans réponse).

## 2. Le robot qui conseille, côté eBay

- Règles PURES dans `src/ebay/conseils.js` (aucune IA, aucune clé, aucune requête — §2.9) : `JUGES_EBAY`, dans l'ordre
  presse → vend → entretien : ventes à envoyer (avec la date limite LUE), offres en attente, accès eBay qui expire,
  aucune annonce en ligne, politique de retour / d'envoi manquante, annonces « à corriger » selon eBay, titres de moins de
  40 caractères sur 80, niveau vendeur sous le standard. Chaque conseil a SA preuve (`n`, l'écran qui montre ces n éléments)
  et SON geste (un toucher mène à l'écran du geste).
- « Pas su » ⇒ le robot se tait ; « Rien à faire, tout est à jour » seulement quand TOUT est lu (`toutLu`).
- « Pas maintenant » : caché tant que le fait n'a pas changé (empreinte `id:n`), et jamais remontré le jour même.
- Refusés (§3, 11 oct.) et absents : prix conseillé, bonne affaire, saisonnalité, acheteurs fidèles, rappel des messages
  sans réponse, rappel des évaluations, argent bloqué, achat jamais arrivé. (Le moteur commun les refuse aussi : `INTERDITS`.)
- Deux lignes, UNE source de vérité :
  · l'espace eBay (`src/ebay/ConseilEbay.jsx`, en tête, et sur « eBay relié » pour l'accès qui expire) ;
  · Ma journée, par le moteur commun (`src/conseils/LigneConseil.jsx` charge `REGLES_EBAY` + `donneesEbay` par
    `import.meta.glob`) : l'espace PUBLIE ses conseils jugés (`publierChiffre('ebay.conseils', { at, conseils })`), Ma journée
    les relit 30 min au plus (un fait vieux ne se redit pas comme frais), les phrases nomment eBay (`econ.j.*`), chaque geste
    ouvre l'onglet eBay ET sa partie (`clic` sur `data-ebe-partie-choix`, ou le bouton `data-econ-ouvrir` de la ligne de l'espace).
    `requis:false`, `ecrans:[]` : jamais un « encours » qui empêche « Tout est à jour » ailleurs.
- Pluriels `{ one, other }` (contrat du moteur) en 5 langues ; « article », jamais « paire ».
- Preuve : `node scripts/audit-ebay-conseils.cjs` (55 verts, exécute aussi `src/conseils/moteur.js`) ;
  `--mutation` : 11/11 rougissent (pas su compté 0, offres en panne, ordre, « tout à jour » sans tout lu, écarté le jour même,
  titre pas lu, jeton ok, fait vieux, pas su publié, `requis`, geste sans partie).

### 2 bis. Une seule voie (11 déc. soir, coordination robot)

Le robot eBay avait d'abord SA ligne (`ConseilEbay`, en tête de l'espace) : deux robots possibles sur un écran. Refait :
- `origin/claude/robot-conseiller-11dec` fusionné (vrai merge) ; la ligne est celle du moteur (`src/conseils/LigneConseil.jsx`),
  posée par la coque sous le titre (`src/robot/ici.jsx`). `ebay` (l'onglet eBay, `tab==='ebay'`) ajouté à `ECRANS_ROBOT` (App.jsx ET moteur) ;
  l'espace pose `<PlaceRobot ecran="ebay"/>` sous SON titre (ordinateur).
- `REGLES_EBAY` : `ecrans:['ebay']` ⇒ Ma journée voit tout, l'espace eBay voit SES conseils et seulement eux, Ventes aucun.
- `src/ebay/ConseilEbay.jsx` n'est plus qu'une ENVELOPPE sans rien dessiner : elle publie (`ebay.conseils` pour l'espace,
  `ebay.conseils.compte` pour « eBay relié ») et tient des PORTES `hidden` (`PORTES_EBAY` : autorisation, politiques, première
  annonce, à corriger, niveau) que le geste du moteur touche (`clic: [data-econ-ouvrir="<id>"]`) quand aucune partie de l'espace
  ne correspond. Le style `.econ` est retiré.
- Ce qui ne tenait pas dans le contrat : (1) l'espace eBay n'était pas un écran du moteur (`ebay` ajouté) ; (2) les gestes
  sans partie (reconnecter, régler, publier, corriger, niveau) n'ont pas de `tab`/`clic` naturel : d'où les portes ;
  (3) l'autorisation (jetons) n'est connue que de « eBay relié » : sa source à part, et `ecrans:[]` (Ma journée seulement :
  sur l'espace, une source jamais publiée laisserait la ligne « en cours »).
- Gardes : `audit-ebay-conseils` (62 verts, 15 mutations rouges : `ecran-ebay`, `porte-manquante`, `source-compte`,
  `compte-sur-espace`…) ; banc `espace-ebay` C0 (UNE ligne, aucune ligne eBay à part), C1-C3 sur `[data-robot-*]`.

## 3. Ce qui ne peut pas être vérifié sans un vrai compte eBay

- Le parcours OAuth réel (consentement eBay, retour `?ebay=connecte`) : bancs sur réponses inventées seulement.
- Les vraies commandes : le champ `complet` de `ebay_orders` vient de `api/_lib/ebay-commandes-pages.js` (pagination) ; le banc
  sert cette forme, pas une réponse eBay réelle.
- Les notifications « En direct » réelles (clé de signature eBay côté serveur) et les remises `strict` / marketing chez eBay.
- Le niveau vendeur `BELOW_STANDARD` et la liste « à corriger » : formes lues dans le code de la route, jamais vues sur un compte réel.

## 4. Décisions pour Julien

1. Soldes (#1890, tout ou rien) et Promotion (marketing, les écartés dits) posent tous deux une remise au plancher : garder
   les deux écrans, ou un seul ?
2. La case « Versé · rien lu — » de l'espace eBay : la garder (règle « pas su = — ») ou la cacher tant que rien n'est lu ?
3. Le robot sur Ventes / Annonces / Messages pour les conseils eBay (aujourd'hui : Ma journée et l'espace eBay seulement) —
   il faudrait que ces écrans attendent la lecture eBay, ou acceptent de ne rien dire d'eBay tant qu'elle n'est pas faite.

## 5. Bancs touchés

- `scripts/bancs/ebay-direct.cjs` : la vente directe de 95 € est AUSSI dans `ebay_orders` (`complet:true`, vraie forme) ; contrôles
  ajoutés (jamais « Aucune vente » à côté d'une vente ; l'en-tête ne colle pas ; UN Actualiser ; aucun « (1) » ; l'argent avant
  « En direct ») et le cas « pas encore lues ».
- `scripts/bancs/ebay-connexion-belle.cjs` : le contrôle « l'en-tête reste collé » (11 déc. matin) est INVERSÉ (refusé par Julien
  sur sa capture) : il ne colle pas, rien par-dessus, le nombre de comptes écrit une fois.

## 6. « Mes photos VRM » dans le formulaire eBay (demande du 11 déc.)

Julien : « sur eBay, quand je veux ajouter un article, je vais pouvoir prendre les photos […] que j'ai prises dans l'application
que j'ai déjà préparée. »

**Où vivent ces photos (mesuré)** : UNE seule place, le dossier du N° — la ligne `app_data` `studio_photos_{clé du N°}` (pages
`_s2`, `_s3`… au-delà de 20 photos), `data.photos = [{ id, img: dataURL JPEG/PNG, at }]`, `data.numero`, `data.majAt`.
Y écrivent : le studio photo (`src/StudioPhoto.jsx`, cadre + détourage local U²-Net, `modifierStudio`), le « + » / l'atelier de
mise en vente (`src/atelier/Atelier.jsx` ⇒ App `creerArticleEnAttente` ⇒ `ajouterPhotosDossier`), le dossier « En attente »
(`src/enAttente/PhotosArticle.jsx`, `reecrireDossier`). Les photos de l'annonce Vinted sont des ADRESSES que le formulaire reprend
déjà quand il choisit l'article (inchangé).

**Ce qui est fait** (`src/ebay/photosVrm.js` pur, `src/ebay/ChoixPhotosVrm.jsx`, branché en tête du bloc « Photos » de
`EbayPublier`, `src/ecrans/Ebay.jsx`) :
- article CONNU (son N° choisi dans le formulaire) ⇒ SES photos du dossier, lues par SON identité, cochées seules, dans l'ordre
  du dossier, la 1re = « Principale », ‹ › range ;
- article sans dossier ou pas choisi ⇒ les 12 dossiers les plus récents, groupés par article (une vignette + « N°x ») ; ouvrir un
  dossier ne coche rien : SON toucher choisit (jamais par ressemblance : le module ne lit ni titre, ni marque, ni taille) ;
- la limite est celle du formulaire (`placesPhotos` : 12 ajoutées, 24 en tout chez eBay) : un choix au-delà est refusé et dit,
  un départ trop long garde les premières et dit combien restent dehors ;
- « Ajouter N photos » confie les fichiers à la file du formulaire (celle de l'appareil : hébergement d'images d'eBay, vignette
  « Pas envoyée » + Réessayer, la publication ATTEND tant qu'une photo manque) ; une photo illisible est dite ; une photo
  ajoutée n'est plus reproposée ; RIEN n'est publié avant « Publier » et sa confirmation. ⚠️ Comme pour l'appareil depuis le
  5 nov., « Ajouter » HÉBERGE déjà les photos chez eBay (aucune annonce, rien de visible) : c'est ce qui permet de dire « Pas
  envoyée » avant « Publier ». Si Julien veut qu'aucun octet ne parte avant « Publier », c'est une décision (§4, n° 4).
- lectures projetées (§4.4) : les dossiers en scalaires (`id, numero, majAt`), puis UNE image par dossier montré.
- Preuves : `node scripts/audit-ebay-photos-vrm.cjs` (28 verts ; `--mutation` 7/7 rouges) ; banc
  `scripts/bancs/ebay-photos-vrm.cjs` (article connu, article neuf, aucune photo ; 390 clair/sombre, 1512).

**La même grille ailleurs (§2.11)** : le composant ne dépend que du dossier du N°, d'un nombre de places et d'un
`onAjouter(fichiers)` — il peut servir TEL QUEL à un formulaire qui prend des fichiers (Leboncoin, Vestiaire) ; Vinted, lui, reprend
déjà les photos du dossier par l'extension (`src/annonceVinted.js`). NON étendu sans son accord.

4. (décision) Héberger chez eBay au moment d'« Ajouter » (comme l'appareil aujourd'hui) ou seulement à « Publier » ?

## 7. L'onglet eBay entier (11 déc. soir — Julien : « L'onglet eBay est vraiment pas ouf » ; « l'allure, trop de texte, l'organisation »)

Captures 390 clair/sombre, AVANT (dist d'avant la branche) et APRÈS, banc `espace-ebay` (`BANC_SEUL=390-tous`), dossier de
captures de la session `captures-11dec/ebay-incroyable/onglet/{avant,apres}/`. Fixtures du banc : 3 annonces, 4 ventes,
2 offres, 3 messages (pas encore 40 / 6 / 3 : à faire pour la 2e série).

| écran | 3 plus gros défauts (avant) | 1re passe |
|---|---|---|
| Accueil | 1. « Reçois tes ventes eBay par … » tronqué EN TÊTE + un « Plus tard » seul sur sa ligne (compte RELIÉ : l'API lit déjà les ventes) · 2. Les mêmes nombres dits trois fois (cases, « Pour bien réussir » Envois/Offres/Questions, robot) · 3. Ordre : « En ligne » d'abord, ce qu'il y a à FAIRE et ce qu'il a GAGNÉ après | 1. proposition retirée du tableau eBay (`App.jsx`) · 2. « Pour bien réussir » ne liste plus que les étapes de DÉPART (relier, politiques, 1re annonce, conformes) · 3. cases : À envoyer · Offres et messages · Versé ce mois · En ligne |
| Toutes les parties | L'accueil entier (≈ 1,5 écran) est répété au-dessus de chaque partie : la liste arrive sous le pli | à faire (2e série) : bande de chiffres compacte ou parties en écrans propres |
| Offres | 1. Bouton texte « Actualiser » seul sur sa ligne · 2. Deux « Accepter » PLEINS bleu-gris (un plein par écran au plus, pas de bleu) · 3. « pages chargées uniquement » dit même quand tout est lu ; « Trier par » en libellé | 1. rond ⟳ (`ss.cx.actualiser`) · 2. Accepter en touche, aucun plein · 3. dit seulement s'il reste des pages ; libellé retiré (nom accessible gardé) |
| Messages | 1. « Actualiser » texte · 2. Segment Questions/Tout + panne + pied « 90 derniers jours » : trois lignes pour rien lu · 3. composant d'avant v4 (`ebayGestion.jsx`, français en dur) | 1. rond ⟳ ; 2-3 à refaire avec `Groupe`/`Rangee` (2e série) |
| Annonces | « À faire · 1 », « Vinted pas lu · réessaie plus tard » au-dessus de la liste ; « Relier » en bouton sur chaque rangée ; « Réglages eBay » sous la liste | 2e série |
| Chiffres | Correct (un héros 170,80 €, le graphique, trois nombres) ; « 2 ventes à part » sans geste | 2e série |

Place des fonctions que construit `claude/ebay-tout-dans-vrm` (messages acheteurs, expédition/suivi, retours et litiges,
annulation, évaluation, règles d'expédition) : Ventes → « En cours » (expédier, suivi, annuler), « Retours · litiges »
(répondre), « Terminées » (évaluer) ; Messages → « Messages » (acheteurs) ; « ⋯ » → Réglages (règles d'expédition).
Aucun renvoi « sur eBay » mis en avant.

## 8. L'accueil de l'onglet eBay (11 déc. nuit — Julien : « l'onglet eBay est nul et incompréhensible »)

Critère : à l'ouverture, comprendre en 3 secondes (1) ce qui est en ligne, (2) ce qu'il y a à faire, (3) comment publier.

- **La vue par défaut est l'ACCUEIL** (`useChoixSession('vrm_ebe_partie', 'accueil', VUES)`, `src/ecrans/EspaceEbay.jsx`) :
  titre · ligne du robot · les 4 cases (À envoyer · Offres et messages · Versé ce mois · En ligne) · **UN bouton plein
  « Publier un article »** · des rangées Annonces · Ventes · Offres et messages · Chiffres · Réglages (la feuille du « ⋯ »).
  Chaque rangée porte `data-ebe-partie-choix` : les gestes du robot y mènent toujours en un toucher.
- **Une partie s'ouvre SEULE** (plus le tableau répété au-dessus, qui poussait le contenu à 1,5 écran) : « ‹ eBay » ramène à
  l'accueil, la capsule des parties reste pour passer de l'une à l'autre.
- **Sans jargon** (5 langues, valeurs seulement, clés inchangées) : « SKU » ⇒ « référence » (recherche, retour sans fiche,
  « eBay relié »), « politique » ⇒ « règle (de vente, de retours, de livraison) » (robot, réglages de vente, « eBay relié »).
  Restent ailleurs (hors onglet) : `ebayEurope.*`, `ea.*`, `eauto.*`, `compta.*`, `ap.ec.*`, `rech.code.aucun` — à reprendre.
- **Robot** : à urgence égale, une vente à envoyer passe avant les offres (`poids` de `REGLES_EBAY`) ; avant, le moteur
  départageait par le nombre de la preuve (2 offres devant 1 colis dont le délai court). Audit `poids` + mutation.
- Contrôles : `audit-espace-ebay` V3c (+ mutation `accueil`), banc `espace-ebay` J3 (accueil d'abord), J6 (UN plein, aucune
  partie dessous), J7 (une partie seule avec « ‹ eBay »), S4 sans compter les boutons de la ligne du robot.
- Encore à trancher : « Pour bien réussir » reste sous les cases tant qu'un point se lit (il est sans redite depuis la
  1re passe) — le garder, ou le laisser au robot seul ?

## 9. L'accueil, 2e tour (11 déc. nuit — Julien : « c'est mieux, tu peux faire encore mieux mais c'est pas mal »)

- **Chaque nombre une fois (§7)**. Ce qui attend s'écrit au bout de SA rangée : Annonces « 3 en ligne », Ventes
  « **1 à envoyer** » (gras), Offres et messages « 2 offres » (ou les messages s'il n'y a pas d'offre). Les cases ne
  portent que ce qu'aucune rangée ne dit : **À venir** (le solde LU chez eBay, « gardé par eBay »), **Versé ce mois**
  (lu), **Observateurs**, et seulement ce qui est su et non nul, deux au plus. Plus de « — Versé · rien lu ».
  Plus de petite courbe.
- **Le geste du moment** : une vente à envoyer ⇒ la rangée « Envoyer cette vente » (son titre) en tête. Elle ouvre
  CETTE commande dans Ventes (par son n° et son compte, `opts.cible` de `rendre('ventes')`), avec « ‹ Toutes les
  ventes » pour revenir. Plusieurs ventes ⇒ « Envoyer tes ventes ». « Publier un article » reste le seul plein.
- **Robot** : `ebay-envoyer`, `ebay-offres` et `ebay-premiere-annonce` ont `ecrans: []`. Ils ne parlent plus que sur
  Ma journée, car l'accueil les montre déjà. Sur l'onglet, le robot garde les autres conseils (titres courts, règles de
  vente, santé…). Audit : mutation `redit-envoyer`.
- **Vendeur neuf** (aucune annonce, rien à envoyer) : « Vends ton premier article sur eBay », une phrase, puis le
  plein. Ni cases, ni « Pour bien réussir », ni valeurs inventées au bout des rangées. Banc `BANC_SEUL=neuf`.
- Fusionné : la dernière tête de `claude/ebay-publier-11dec` (5a86dd8b0f).
- Pas fait : « Imprimer le bordereau » au lieu de « Envoyer cette vente ». VRM n'imprime pas lui-même l'étiquette
  eBay ; la vente ouverte porte ses gestes. À trancher.
