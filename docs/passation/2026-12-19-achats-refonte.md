# 19 déc. — Achats refait au téléphone (branche `claude/achats-refonte-19dec`)

Julien, sur son iPhone (mode sombre) : « trop vibe codé… pas compréhensible, trop brouillon… catastrophique », « ça me
propose des points relais que j'ai même pas choisis », puis « le colis Chronopost, je l'ai retiré tout à l'heure, et il
n'est pas du tout dans mon secteur ». Ses captures portent des données réelles : rien n'en est recopié ici. Les bancs
servent une base inventée.

## Mesuré sur la vraie base (lecture seule, projections scalaires)

- **Le colis Chronopost « pas retiré »** : un achat du 16 déc. sur le gros compte. Vinted nommait le point relais choisi ;
  Chronopost l'a gardé dans **son agence** et son e-mail (même n° de suivi) nomme l'agence. La ligne `email_track_` d'un
  n° est réécrite par le dernier e-mail : le point montré vient donc de CE colis, pas d'une ressemblance. Côté
  transporteur, les derniers codes étaient `MD` (« mis à disposition au point de retrait ») puis `I` (« en attente ») :
  aucun des deux n'était connu de `CP_CODES`, l'état restait `inconnu`. Il n'y avait aucune fin à prouver : le colis
  était encore à l'agence. Les deux colis Chronopost qu'il a réellement retirés ce jour-là, à sa consigne, étaient bien
  finis (`D` « Livraison effectuée »).
- **Codes Chronopost relevés** sur toutes les lignes `transp_chronopost_*` : en plus des connus, `EC TP O EI T S IS`
  (trajet), `MD` (disponible), `I` et `FI` (messages ; `FI` est toujours suivi d'un `D`).
- **Statuts « lus il y a 26 jours »** : trois comptes d'achat ne sont plus ouverts dans son navigateur (dernière lecture
  de « Mes commandes » les 11, 22 et 23 nov.). Ce n'est pas un défaut de code : l'extension ne lit que les comptes des
  onglets. Le gros compte avait été lu la veille au soir.
- **Points relais « pas choisis »** : des e-mails réels du transporteur ou de Vinted pour les mêmes colis, sur un compte
  jamais relu depuis octobre-novembre. La règle les mettait déjà « à vérifier » (au point depuis plus que la garde), mais
  l'étiquette de la liste (`etapeAchat`) disait « À retirer » sans consulter cette règle.
- **« 1830 achats sans n° de suivi »** : le compte prenait tout l'historique, finis compris.
- **Points relais « 0 point »** : les lignes Chronopost ne portent qu'un nom, celles de Mondial Relay rien ; le point de
  l'e-mail du colis n'était pas lu.

## Corrigé (par identité seulement)

| règle | où | preuve |
|---|---|---|
| `MD` = disponible (détail `agence` dans une agence Chronopost), `I`/`FI` = messages, `EC TP O EI T S IS` = trajet | `api/_lib/transporteurs.js` | `audit-statut-transporteurs` (rouge sur l'arbre d'avant et par mutation) |
| un achat que la règle des retraits met « à vérifier » (`pickupUnion.txAVerifier`, par SA commande) est « À vérifier » dans la liste | `src/App.jsx` `etapeAchat`, `src/ecrans/Comptabilite.jsx` | `audit-achats-refonte-regles` E1–E6 |
| « sans n° de suivi » : achats en route ou au point seulement | `Comptabilite.jsx` `nSansSuivi` | S1 |
| Points relais : le point écrit dans l'e-mail du n° de CE colis (`lieuDeEmail` + `identitePoint`), une rue sans numéro ne fabrique rien | `src/statsTransporteurs.js`, publication dans `Comptabilite.jsx` | P1–P4 |
| « SMS pas relié » et « e-mail sans n° » disent leur raison | `src/retraitsVue.js` `mentionVerif` | V1–V2 |
| « À régler » ne redit pas « colis à vérifier » sur la vitrine | `src/designV2/ARegler.jsx` (`sans`) | V3 |

## L'écran (téléphone)

- Le choix « tableau » gardé d'avant (rangée de sites, comptes, fraîcheur, recherche, « Choisir une action », Compte,
  Trier, Filtres, onglets soulignés) est remis **une fois** à la vitrine (`vrm_achats_vue_tel_v3`). C'est une préférence
  d'affichage, pas une donnée : le tableau reste joignable par « Liste ». Les bancs qui jugent l'ancien tableau posent
  la marque (leur choix est postérieur à la remise).
- **Au dessin de « Mes chiffres »** (19 déc. au soir, Julien : « c'est ça que je veux pour le site », PR #2282) :
  en haut, la rangée de statuts (les puces `stc-b`, celles de Mes chiffres), puis UNE rangée de puces
  « Filtres ▾ · Chercher » (même dessin que ses « Site ▾ · Compte ▾ ») ; « Filtres ▾ » ouvre la feuille d'Achats (comptes,
  chercher, trier, liste, sites). Puis le **héros « Colis à retirer »** : `GrandChiffre` de `src/natif/v4.jsx` (le même
  composant que Mes chiffres : libellé gris, grand chiffre gras, une ligne grise « N points · Le plus pressé : … · quand »),
  sans carte, et le seul bouton plein, « Codes », qui ouvre le comptoir du plus pressé. Un point nommé « Agence Chronopost » se dit.
- Le « ⋯ » de la tête reste le rond d'origine. Une pilule « Filtres » posée dans la tête cassait la géométrie v4
  (banc `onglets-v3` V8 : chaque rond fait 38) ; elle est passée dans la page.
- Les rangées de codes montrent l'icône d'un colis, plus une silhouette de chaussure.

Bancs : `onglets-v3` (géométrie de la tête, vert) ; `achats-filtres` et `achats-vue` (hors CI) étaient déjà rouges sur `main` du 18 déc. (mêmes 21 et 7 rouges, mesuré avec le build de `main`) : pas touchés. `scripts/bancs/achats-refonte.cjs`, qui pose l'état de Julien (« tableau » choisi avant). Pas encore fait :
l'ordinateur garde sa barre (compteurs, recherche, tri) et « Photos · Liste ». H1 n'y est jugé qu'au téléphone.

## 19 déc. au soir — fait, et ce qui reste (à reprendre par la session suivante)

Fait (branche `claude/achats-refonte-19dec`) :
- Points à la **même adresse** (même code postal + même rue, jamais deux identifiants de point différents) : jamais fusionnés,
  côte à côte, le second dit « même adresse » (`grouperParPointTransporteur` → `serrerMemeAdresse`, src/retraitsVue.js).
  Mesuré : un même magasin écrit de 4 façons par 3 transporteurs, même code postal et même rue, aucun identifiant de point dans les e-mails.
- Au téléphone, un état court par rangée (`retraits.mc.*`, ≤ 26 signes), jamais coupé ; le nom de l'article sur deux lignes ;
  le transporteur « autre » ne s'écrit plus « Transporteur » ; la puce de statut choisie reste entière à l'écran (StatutsChoix).
- Plaque du code au dessin de Mes chiffres ; aucun glisser sur Achats (sa décision) — `onglets-v3` V15 inversé pour Achats.
- **Module des onglets** `src/achats/ongletsAchats.js` + `audit-onglets-achats` (rouge sur l'arbre d'avant et par 2 mutations) :
  À retirer · En route · À confirmer · Terminés · Annulés (· Retours s'il en a) ; `etapeAchat` pose `valide` sur la finalisation lue.
  ⚠️ PAS ENCORE BRANCHÉ à l'écran.
- Chronopost « en agence » : relu à 16:59 UTC, toujours aucun évènement de remise (MD, I, puis 2 SMS de rappel) — rien ne prouve la fin.

Reste (demandes de Julien du 19 déc. au soir, par le coordinateur) :
1. Brancher les onglets dans AchatsV3 (téléphone et ordinateur), « À retirer » d'abord ; mettre à jour les 10 bancs qui cliquent
   `data-av3-tuile` (achats-rembourses, achats-trois-etats, achats-vitrine, argent-fiche-achats, chargement-stable, lots-achetes,
   maquette-v3, onglets-v3, reperes-fixes, retrait-tri-point).
2. eBay hors d'Achats : `EbayAchats` (src/ebayGestion.jsx l. 469) publie ses tuiles dans la grille (`publierTuilesSite('ebay', …)`) ;
   la vitrine doit les écarter (elles restent dans l'onglet eBay) ; aussi le bloc « Annulés et retours » (Comptabilite.jsx ~6610).
3. Rangée complète sans toucher (photo, titre, prix, site/compte, état ; point+ville, code, limite ; transporteur ; depuis quand).
4. Comptes intérieurs de Kops (« via Kops », dédoublonné par n° de transaction seulement) — à mesurer.
5. Nom du point jamais une rue (sinon « Point <transporteur> · <ville> ») ; audit dédié.
6. « Retirés il y a 3 semaines encore à retirer » : mesuré, 136 e-mails « disponible » de plus de 14 jours, dont **130 ont une
   lecture du transporteur `fini=true`** du même n° — la fin existe en base, l'écran ne l'applique pas : chercher pourquoi.
7. Matrice de profils de vendeurs inventés (banc + audit) ; « Mes points relais » (transporteur seulement s'il est prouvé).

## 19 déc., nuit — deuxième session : mesuré, fait, reste

### Mesuré (lecture seule, projections scalaires, chiffres anonymes)
- **« Retirés il y a 3 semaines, encore à retirer »** — l'hypothèse du soir (« 130 colis dont le transporteur dit `fini` restent à
  retirer ») est **fausse à la lecture du code** : 246 e-mails « disponible » de plus de 14 jours ; 155 ont une ligne `transp_` du
  MÊME n° à `retire`/`livre` (meta et data concordent, même propriétaire, lus par `fetchTranspLignes`) et `sortiParSuivis` rend
  `retire` sans condition de date ⇒ ils sortent déjà de « à retirer ». Ce qui restait affiché :
  1. **8 achats que Vinted dit « au point »**, statut lu il y a 20 à 40 jours (comptes plus ouverts), sur 11 : `etapeAchat` disait
     « À retirer » sans regarder l'âge de la lecture ⇒ **corrigé** (ci-dessous) ;
  2. **80 e-mails Vinted « Commande mise à jour pour … »** sans n° de suivi (titre + conversation, 20 à 50 jours) : pas d'identité
     commune avec l'e-mail du transporteur ; la règle de garde les met déjà « à vérifier » (jamais comptés), avec leur raison.
- **Kops** : une ligne `harvest_{VRM}_achats_tiers_t3`, 95 achats, tous par n° de transaction (`tx:`), 7 comptes intérieurs **par
  pseudo** (aucun identifiant numérique) ; 1 pseudo (42 achats) est le login d'un compte connecté, 6 ne le sont pas ; 33 achats
  sont aussi dans les commandes natives (même n° ⇒ déjà fusionnés par `fusionAchatsImportes`).
- **eBay dans Achats** : les tuiles et nombres publiés par `EbayAchats`. Le bloc « Retours en cours » (Comptabilite.jsx ~6592) est
  celui des VENTES dans Colis → envoyés (pas Achats) : laissé tel quel.

### Fait (branche `claude/achats-refonte-19dec`)
- **`src/achats/pointVerifie.js`** (+ `fraicheurColis.js`, sans état de module) — les trois questions de Julien avant d'afficher un
  point : existe-t-il (sources indépendantes du MÊME colis croisées : `sur` · `partiel` · `pas_su`, désaccord dit), nom ou rue
  (`estUneRue` : numéro + voie, type de voie fr/de/es/it/nl/en, code postal, même texte que l'adresse ⇒ repli
  « Point <transporteur> · <ville> », traduit `retraits.point.repli*`), le colis y est-il encore (un `fini` sur n'importe quelle
  identité gagne, retour après l'arrivée ⇒ reparti, « en route »/incident après ⇒ à vérifier, « au point » plus vieux que la garde
  ⇒ `perime` + son âge). Branché : `pointsARetirer({ verifierTitre })` (relaisColis.js reste sans import ; l'écran passe
  `verifierTitreEcran` et les sources du transporteur par SON n°, `sourcesPointDe`) ; `etapeAchat({ luMs })` (la lecture de SON
  compte ou du transporteur de SES n°, `luAuPointDe`). `audit-point-verifie` : 40 verts, rouge sur l'arbre d'avant (32) et par
  4 mutations (rue, fini, garde, source).
- **Les onglets à l'écran** (téléphone : UNE rangée `StatutsChoix` forme « b » ; ordinateur : les compteurs) : À retirer · En route
  · À confirmer · Terminés · Annulés (· Retours s'il y en a), par `partagerOnglets` ; « À retirer » s'ouvre tant que les colis sont
  en lecture, puis la règle choisit (au plus un passage). Le choix vaut pour la visite (plus gardé : il rouvrait un onglet vide
  pendant qu'un colis attendait). i18n `a3.o.*` en 5 langues.
- **eBay hors d'Achats** : `src/achats/sitesAchats.js` (`siteDansAchats`), lu par les tuiles et les nombres ; l'onglet eBay garde
  ses achats. `audit-achats-sans-ebay` (rouge sur l'arbre d'avant et par mutation).
- **Audits mis à jour** (le dessin a changé, la règle non) : `audit-achats-trois-etats` B1 (l'onglet de départ = `ongletOuvert`,
  demande de Julien) et B2 (`partagerOnglets`, onglets dessinés aux deux tailles). `audit-cle-verifier` : la garde passée en
  littéral (7, = `GARDE_MAX_J`) pour que la règle mémorisée n'importe pas l'état de retrait-colis.js.
- **Bancs** (le dessin, pas la règle) : clés `cours` → `retirer`, `finalises` → `termines` dans achats-vitrine, retrait-tri-point,
  argent-fiche-achats, onglets-v3, lots-achetes, achats-trois-etats ; T1 (six onglets, premier jamais coupé, choisi entier — la
  rangée défile comme Mes chiffres, « rien ne déborde à droite » n'a plus de sens), T2 (« À retirer » d'abord, au plus un passage),
  T4/V2 (somme des onglets = total). achats-rembourses, chargement-stable, maquette-v3, reperes-fixes : sélecteurs encore valides.
- **studio-photo** (rouge en CI, une vue sur deux) : `POST /api/ebay` de la veille eBay de fond tombait dans la fenêtre de
  l'import. Mis à part SEULEMENT s'il ne porte rien de l'image (ni `data:image`, ni base64, corps < 4 Ko) ; toute autre requête reste rouge.

### Pas encore fait (à reprendre)
1. Captures faites (banc `achats-refonte`, 14 OK / 0 KO aux trois vues). Lu à l'écran : la puce « À retirer 150 » = 8 colis + 142
   « à vérifier » (montrés sous les points, comme l'ancien « 142 colis à vérifier ») alors que le héros dit « Colis à retirer 8 » —
   juste mais à clarifier (héros « + N à vérifier » ou puce limitée aux colis : décision de dessin).
2. **Rangées** : « À confirmer » ne dit pas encore « retiré il y a N j » (la date de retrait n'est pas portée par la ligne) ; le
   badge site/compte n'apparaît qu'avec plusieurs comptes.
3. **Kops** : regrouper « Kops · <pseudo> » et trier par groupe de compte puis date ; relier un pseudo = login d'un compte connecté
   (décision à demander : la règle actuelle refuse de relier par pseudo).
4. **« Mes points relais »** (colis par point, délai moyen avant retrait, transporteur prouvé) : pas commencé.
5. **Matrice de profils** (banc + audit) : pas commencée.
6. Les sources Vinted (`pickup_point` de l'envoi) ne sont pas encore passées à `sourcesPoint` : la confiance d'un point n'a que
   l'e-mail et le transporteur.

### Après la fusion de #2283 (`claude/achats-destination-19dec`, ext. 5.714.0)
- Fusion vraie (`acf51569fd`), conflits CLAUDE.md / `nouveautes*.js` gardés des deux côtés.
- **Aucun itinéraire** nulle part (Arrive à, fiche, « Suivi du colis », comptoir, cartes de points `RetraitsPoints`) ; gardes I1–I4
  dans `audit-point-verifie` (51 verts ; rouge sur l'arbre d'avant la correction : 11).
- « Suivi du colis » : la carte du transporteur n'existe qu'avec un n° de suivi, jamais une carte « — » seule ; « Arrive à » ne
  répète pas le transporteur (`sansTransporteur`).
- « Arrive à » : nom passé par `nomDuPoint` (une rue ⇒ « Point <transporteur> · <ville> », la rue va dans l'adresse) ; à domicile :
  « À ton adresse », sans geste.
- Plus de groupe « Point relais inconnu » : un point pas encore nommé dit son transporteur (`nomPointInconnu`).
- Planche avant/après (données inventées du banc) : scratchpad de la session, `planche-achats-refonte.html`.
- Reste de l'audit design §7 : rangées de 64 px avec prix et vignettes, grille ordinateur, Scanner, feuille ⋯ (titre, croix),
  états vides Leboncoin, mesure du plantage du banc à 240 achats — pas faits.
