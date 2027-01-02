# Historique — colis-retraits

> Texte déplacé TEL QUEL depuis `CLAUDE.md` le 31 octobre 2026 (allègement du dossier : 1,36 Mo → moins de 60 Ko).
> Rien n'a été réécrit : les paragraphes gardent leur ordre d'origine. Le classement par thème est automatique (mots du titre) — en cas de doute, chercher par `grep` dans tous les `docs/passation/historique-*.md`.

> ⚠️⚠️ **PASSATION DU 21 OCTOBRE — LIS D'ABORD `docs/passation/2026-10-21.md`** : ce qui est
> en ligne, `claude/lot-21oct` (hors ligne, retours, 5.204, carte OpenFreeMap), les branches
> non déployées (`csp-app`, `app-rapide`, et INACHEVÉE `carte-pro`), les gestes de Julien.
> `journee-widgets` est FINIE le 22 octobre sur `v22-widgets` (non déployée) : § « Ma journée en widgets ».

### Le retrait d'un colis acheté
**Mesuré le 6 septembre, avant de coder** (`scripts/audit-retrait.cjs` porte le
détail) : sur **139 emails de suivi**, 20 portent un code de retrait, 28 un lien
de QR, 128 un n° de suivi — et **0 le titre de l'article**. Un transporteur ne
sait pas ce qu'il y a dans le carton. Sur les **638 emails « non reconnus »,
0 parle de colis** : il n'y a rien à récupérer de plus côté email.
Une commande d'achat Vinted porte `transaction_id`, `conversation_id`, date,
titre, prix, statut — **aucun n° de suivi** (le détail de transaction non plus :
191 objets `shipment`, seulement id/status/status_title/status_updated_at).
⇒ **Il n'existe aucune identité commune entre l'email du transporteur et la
commande Vinted.** Les relier par la date, le relais ou le titre serait le
rapprochement par ressemblance interdit — et se tromper ici, c'est ne pas aller
chercher un colis, donc le perdre. Ne pas réessayer sans une identité nouvelle.
- Ce qui marche : **le code et le QR vivent dans la conversation Vinted**. Chaque
  colis à retirer ouvre la sienne (`conversation_id`). L'extension y lit le code
  et le dépose dans `panel_colis_relais`.
- ⚠️⚠️ **MESURÉ LE 8 SEPTEMBRE : SON EXTENSION NE SAIT PAS ENCORE LE FAIRE.**
  Sur les **42 compteurs** que l'extension tient (`panel_diag_capture.n`),
  **aucun `retrait_*` ni `releve_*`** — alors que `bordereau_genere`,
  `label_envoye` et tous les `ecrit_*` tournaient à la minute sur **sept
  comptes** (captures de 9 à 11 minutes). Or `capterRetraits` écrit son compteur
  dès qu'il s'exécute, **même en échec** (`retrait_conv_refuse_*`,
  `retrait_conv_sans_message`). **Zéro compteur = la fonction n'a jamais
  tourné** : l'extension installée est antérieure à **5.45** — la version qui a
  apporté `capterRetraits`, pas 5.52 (voir « ce que sait faire l'extension »
  plus bas). `panel_colis_relais`
  n'existe même pas en base.
  ⇒ Et le 7 septembre je lui avais dit « passe sur Vinted connecté sur
  `vendeurx_c`, l'extension ira chercher les codes toute seule », et **l'app
  le lui disait aussi**. C'était une promesse que SON extension ne peut pas
  tenir — le défaut le plus coûteux du projet (§ zip), refait à l'identique.
  ⇒ Corrigé : `extSaitLireCodes()` distingue **absente** (téléphone → « ouvre la
  conversation, le code y est ») · **en retard** (→ « mets-la à jour d'abord,
  celle installée ne sait pas encore lire les codes ») · **à jour** (→ la
  promesse). `audit-retrait.cjs` exige qu'aucune promesse « toute seule » ne
  s'affiche sans cette garde.
  ⚠️ **Et le premier jet de cette garde avait le même trou.** Le pont n'annonce
  sa version que **depuis la 5.26** (posé le 17 août) : une extension plus
  ancienne est détectée mais **muette**. Or `extEnRetard` exigeait `!!v` — donc
  **aucun bandeau** — et `extSaitLireCodes` répondait « inconnue », qui
  retombait sur la PROMESSE. **L'extension la plus en retard était la seule à ne
  rien déclencher.** Se taire veut dire « plus vieille que 5.26 » : c'est traité
  comme un retard, et le bandeau s'affiche avec « ? → 5.52.0 ».
  ⇒ C'est le miroir exact de la leçon du panneau de sécurité : **« pas su » ne
  vaut pas « oui »**. À vérifier partout où l'app décide sur une capacité.
  ⚠️ **Autre chose que la mesure a démentie** : les colis à retirer ne sont pas
  tous sur `vendeurx_c`. Il y en a **6**, dont **1 sur `vendeurx_d`** — un
  compte capté il y a 10 minutes. Toutes les conditions y étaient réunies, et
  rien n'a été écrit : c'est ce qui prouve que le problème n'est pas le compte,
  mais la version.
- ⚠️ **L'extension VA CHERCHER les codes toute seule** (à partir de la **5.45**) —
  **et l'app disait le contraire.** `capterRetraits(uid)` (posé le 27 août, dans `background.js`)
  tourne à **chaque visite sur Vinted** : il prend les achats que Vinted dit
  « déposés en point relais », ouvre leur conversation par l'API et en lit le
  code. Bornes : **3 par visite**, pas de nouvel essai avant 6 h, et
  **uniquement pour le compte connecté dans l'onglet** (`garde`). C'est une
  LECTURE sur ses propres achats — la même forme que la récupération du
  bordereau, elle ne décide de rien.
  L'app, elle, lui répétait « ouvre la conversation UNE fois » : elle lui
  réclamait le travail que l'extension fait déjà, et comme rien n'arrivait il
  en concluait que l'app était cassée (« ça ne travaille pas tout seul »).
  Le vrai geste, et le seul : **se connecter sur le bon compte et passer sur
  Vinted**. Mesuré le 7 septembre — ses **5 colis à retirer sont tous sur
  `vendeurx_c`**, dont la dernière capture datait de 4 jours : l'extension
  n'y était jamais passée. D'où le compte **nommé sur chaque ligne** (il en a
  neuf), et `audit-retrait.cjs` qui vérifie désormais que le message de l'app
  et le code de l'extension disent la même chose. Ouvrir la conversation reste
  proposé — c'est le raccourci, plus l'obligation.
- ⚠️ **Le tableau de bord ne voyait qu'un colis sur six.** Le centre de
  notifications RECALCULAIT la règle de son côté, et sa version ne comptait que
  les colis venus d'un **email transporteur** : les colis vus « déposés en point
  relais » côté Vinted n'apparaissaient **nulle part** sur cet écran — 1 annoncé
  contre 5 sur Ma journée, et sur certaines données **aucune ligne du tout**.
  C'est §11 mot pour mot et §5.43 (un colis caché est un colis perdu).
  `pickupUnion` **publie** ses comptes (`vrm_colis_retirer`), le tableau de bord
  **consomme** — même motif que `vinted_nums_physiques` et `vinted_urssaf_mois`.
  ⚠️ Et il ne publie que **complet** : rendu depuis Ma journée seule, les emails
  de suivi n'étaient pas encore chargés et la valeur partielle (« 0 prêt · 5 en
  attente ») partait au tableau de bord. Sans ligne publiée, on retombe sur ce
  qu'on sait — jamais sur zéro. Le banc `retrait.cjs` exige que **les trois
  écrans** annoncent le même nombre.
- Un email « colis retiré » sort déjà le colis d'email de la liste
  (`suivisRetires` par n° de suivi, une identité).
- **Les QR : il n'y en a que 3 dans toute la base**, tous des codes-barres
  Pickup (`/api/barcode/AztecCode|DataMatrix`). Les 25 autres `qrUrl` sont des
  bannières et des pixels de suivi — `URL_PAS_UN_QR` les écarte, ne pas
  l'assouplir. Aucune ligne ne porte de `qrB64`.
- Le bloc **« colis jamais retirés »** (plus de 14 j) n'affichait QUE le code :
  ses 3 QR ne s'affichaient nulle part. Il montre les deux, et dit combien
  peuvent encore être retirés — « réclame à Vinted » est le mauvais geste quand
  on a encore le code. ⚠️ **23 octobre** : les 14 j sont remplacés par la date
  limite LUE dans l'e-mail, sinon 7 j (« colis à vérifier ») — voir « Colis à
  retirer fiables » (23 octobre), en fin de dossier.
- **« Commande non réclamée — retournée à l'expéditeur »** : 3 achats, 84,94 €,
  qui ne sortaient sur aucun onglet (`phaseReception` les range en « annulé »).
  Ils ont leur bloc sur Achats. On dit « à vérifier », **jamais « perdu »** :
  Vinted rembourse souvent tout seul.


### Les codes de retrait, remesurés le 15 septembre — et la photo est IMPOSSIBLE
Demande de Julien : « les codes de retrait Mondial Relay, Chronopost et Vinted
Go… je veux qu'il y ait les QR codes, les codes de retrait à chaque fois. Tu
prends tout ce qu'il y a dans le mail et tu le mets dans l'application. **Si tu
peux**, tu peux mettre la photo à côté si jamais tu as un numéro de suivi. Mais
attention, ne fais pas d'erreur. »

**Remesuré sur ses 150 emails de suivi, transporteur par transporteur** :

| transporteur | emails | code | QR | n° de suivi | lieu | date limite |
|---|---|---|---|---|---|---|
| Mondial Relay | 93 | **18** | 0 | 91 | 13 | 0 |
| Chronopost | 46 | 3 (dont 2 casiers à deux codes) | **3 vrais** | 42 | 2 | 3 |
| Vinted (`shipping@`) | 6 | 0 | 0 | 5 | 0 | 0 |
| Colissimo | 4 | 0 | 0 | 0 | 0 | 0 |
| Shop2Shop | 1 | 0 | 0 | 0 | 0 | 0 |

- **19 colis « arrivés au point de retrait »**, dont **15 avec leur code** et
  **3 avec un vrai code-barres** : c'est déjà ce que l'app affiche. Les
  **28 `qrUrl`** se réduisent bien à **3** (`/api/barcode/AztecCode|DataMatrix`) ;
  les 25 autres sont des mouchards et des bannières — `URL_PAS_UN_QR` fait son
  travail, ne pas l'assouplir.
- **Vinted Go : AUCUN email dans sa base** (2 mentions en tout, aucune de colis).
  Le transporteur est pourtant déjà reconnu (`detecterTransporteur` le teste
  **avant** « vinted », `CARRIERS.vinted` = « Vinted Go ») et `codeRetrait`
  accepte déjà sa forme `C65735`. **Il n'y a rien à écrire de plus tant qu'un
  vrai email n'est pas arrivé** — écrire un analyseur pour un format jamais vu,
  c'est promettre ce qu'on n'a pas mesuré.
- ⚠️ **La ligne `email_track_chronopost_XW476115185SP` porte toujours
  `code: "suivant"`** — un mot capté par un ancien motif trop large. Le serveur
  est corrigé depuis, mais **cette ligne ne sera jamais réécrite** : c'est
  `codeRetrait` qui l'écarte à l'affichage. Ne pas « nettoyer la base » pour ça.
- ⚠️⚠️ **LA PHOTO À CÔTÉ DU CODE : MESURÉE IMPOSSIBLE, ET C'EST DÉFINITIF TANT
  QU'AUCUNE IDENTITÉ N'APPARAÎT.** Sur les **21 emails qui portent un code,
  ZÉRO** se relie à un bordereau, à un achat ou à une commande Vinted :
  `artTitle` **0/150**, et sur **134 n° de suivi distincts**, **0/57** se
  retrouve dans un `email_achat_*` et **1/134** dans les commandes moissonnées.
  (Le pont existe **dans l'autre sens** — **23 des 134** correspondent à un
  bordereau, donc à une **vente** : ce sont les colis qu'il ENVOIE, pas ceux
  qu'il retire.) Mettre une photo à côté d'un code de retrait reviendrait donc à
  rapprocher par la date ou le point relais — le rapprochement par ressemblance
  interdit (§5) — et se tromper ici, c'est aller chercher le mauvais colis.
  **Mieux vaut un blanc qu'un faux.** Ne pas réessayer sans une identité neuve ;
  celle qui viendra est le code lu dans la **conversation Vinted**
  (`panel_colis_relais`, extension ≥ 5.45), qui, elle, porte la commande.


### L'écran Colis se range sur CE QU'IL PEUT FAIRE
**Vu en capture le 7 septembre, sur ses vraies données** : l'en-tête annonçait
« 10 bordereaux prêts à imprimer », et les **quatre premières cartes de l'écran**
disaient toutes « l'extension le récupère à ta prochaine visite ». Le tri par
date limite mettait devant les seuls colis qu'il ne **peut pas** traiter — dix
étiquettes l'attendaient plus bas. La liste se groupe donc en **Prêts à imprimer
/ En attente de leur bordereau / Déjà postés**, l'urgence restant le tri à
l'intérieur de chaque groupe et le texte de chaque carte.
⚠️ **PIÈGE DE BANC, corrigé le 7 septembre** : mes bancs rendaient la ligne
BRUTE (`{id,data}`) pour une requête qui demande une **projection**
(`select=id,filename:data->>filename,…`). L'app lisait donc `r.filename` sur un
objet qui ne l'a pas → **tous les bordereaux tombaient** et l'écran affichait
« 0 bordereau prêt à imprimer ». C'était un artefact du banc, pas un défaut de
l'app. `colis.cjs` applique désormais la projection `select=` pour de vrai
(§6.3) : un banc qui ne sert pas la bonne FORME de réponse mesure une fiction.


### Colis : « prêt à imprimer » n'avait pas de propriétaire
Mesuré le 8 septembre, sur ses vraies données : **Ma journée annonçait « 8
bordereaux prêts à imprimer », Colis « 9 »** — même formule, mêmes données.
La règle « prêt » a deux moitiés : le PDF reçu par email (`b.hasPdf`) **et** le
bordereau capté par l'extension (`labelsCaptes`). Or `labelsCaptes` n'est
rempli **que par l'écran Colis** — mesuré : **18 requêtes `label_*` sur Colis,
zéro sur l'accueil**. Le compte de Ma journée était donc un **minorant**,
présenté comme un total. C'est §11 : deux lecteurs recalculent la même notion.
- `pret` est maintenant **porté par la ligne** (`expeditions()` l'estampille) :
  le tri et le bandeau le LISENT, ils ne peuvent plus diverger.
- Colis **publie** `vrm_colis_prets`, Ma journée **consomme** — comme
  `vrm_colis_retirer`. Charger les `label_*` sur l'accueil coûterait neuf
  lectures de plus à chaque ouverture de l'app.
- ⚠️ **Et sans ligne publiée, on ne présente pas un minorant comme un total** :
  sur un appareil neuf l'accueil dit « **au moins** 8 bordereaux prêts ». Dès
  qu'on est passé par Colis, les deux disent 9.
- ⚠️ **« pas encore lu » n'est pas « aucun »** : `labelsCaptes` part à `{}`, et
  rien ne distinguait « zéro capté » de « jamais demandé ». D'où `labelsPrets`.
  Troisième forme du même piège après le panneau de sécurité et les capacités
  de l'extension.
- ⚠️ **Et `audit-chiffres.cjs` a crié au loup en renommant ce helper** : il
  exigeait la ligne `const pret = (e) =>`. Devenu `estPret`, la règle était
  intacte — mieux respectée qu'avant — et l'audit tombait au rouge. **Troisième
  fois** qu'un contrôle porte sur l'orthographe au lieu de la règle (après
  `audit-identite` et `audit-retrait`). Il vérifie maintenant les deux points
  qui comptent : la ligne PORTE `pret`, et le tri le compare AVANT la date
  limite.


### « Les plus urgents sont en haut de la liste » — faux une fois sur deux
La liste des colis se groupe sur **ce qu'il peut faire** (prêts à imprimer,
puis en attente de bordereau) ; l'urgence n'est que le tri **à l'intérieur** de
chaque groupe. Le bandeau d'urgence affirmait pourtant « les plus urgents sont
en haut de la liste ». Vu en capture le 8 septembre : le seul « à poster
demain » était dans le **second** groupe, dix cartes plus bas — et c'était
justement celui qu'il ne peut pas imprimer. **La structure avait été corrigée
en septembre, la phrase qui la décrit était restée en arrière** — exactement le
défaut de la carte URSSAF, le même jour.
`urgenceColis()` compte donc aussi **où** ils sont (`pressePret` /
`presseAttente`, sur la même source), et `ouSontLesPresses()` écrit les trois
cas réels. Le banc `colis.cjs` déclenche sur la **position** d'un colis pressé,
pas sur la formulation : 4 échecs sur le code d'avant.


### La carte des points relais (Achats)
**Mesuré le 6 septembre** : `vrm_ville` valait déjà « Cancale », `/api/relais`
répond bien 5 points — mais `vrm_ville_points` était **absent** et l'écran ne
cherchait rien. Cause : **un écran lit ses réglages au MONTAGE**
(`useState(() => load(...))`) et le nuage atterrit ~500 ms plus tard. Sur le
**premier écran ouvert**, il lit donc du vide ; on change d'onglet, on revient,
et tout marche. Le mécanisme de rattrapage existait (`onCloudReady`, posé pour
les numéros) : les réglages de la carte n'y étaient pas branchés. **Toute
donnée synchronisée lue au montage doit passer par `onCloudReady`**, et n'y
remplacer que ce qui est resté VIDE (sinon une saisie faite pendant le
chargement est écrasée — pour les numéros ce serait le pire défaut de l'app).
- Le filtre « Casiers & transporteurs », actif par défaut, cachait **4 des
  5 points** de Cancale sans le dire. Il affiche maintenant combien il masque.
- `vrm_points_relais` contient « Juste Ici » — un bout de texte pris dans un
  email, géocodé à **Marseille**, listé comme point relais de Cancale. Un point
  à plus de 30 km de la ville est signalé (« à 819 km ») ; **jamais supprimé
  tout seul**, c'est sa liste.


### ⚠️⚠️ « AMÉLIORE LA RAPIDITÉ » — 99 % DU TEMPS ÉTAIT DE L'ATTENTE
Demande de Julien, 15 septembre : « améliore la rapidité de la capture de
bordereau, de lecture de donnée et de transmission ». **Mesuré avant de coder**,
sur sa vraie base, et les trois chiffres qui comptent :

1. ⚠️⚠️ **`select=data` SUR 704 LIGNES DE TRANSACTION : 19,8 Mo en 5,0 s.** La
   projection `item_id` rend **16 Ko en 0,36 s** — **1 251× moins d'octets,
   14× plus vite**, et **exactement les mêmes 242 ventes prouvées** (0 manquante,
   0 en trop : la preuve qu'un jugement métier n'a pas bougé). Cette lecture
   était écrite **quatre fois** (app, `buildLbcData`, `buildEbayData`,
   `buildPanelData`) : **77 Mo par tour de panneau**. C'est §4.4 mot pour mot —
   et c'est de l'**égress**, celui qu'un `select=data` avait déjà crevé (5,7 Go).
   ⚠️ Le repli `t.item.id` n'existe nulle part chez lui (**704 lignes sur 704**
   portent `item_id`) : mesuré avant de le retirer, pas supposé.
2. **`harvest_*_conv_*` : 939 lignes, 4,3 Mo.** Les huit champs dont le panneau
   se sert tiennent en **994 Ko** — et les messages reviennent **identiques**
   (629 conversations comparées, 0 différence). Les 3,3 Mo de trop, ce sont les
   objets utilisateur, l'article et les photos : rien de ce qu'on lit.
3. ⚠️⚠️ **ET LA VRAIE LENTEUR N'ÉTAIT PAS LÀ.** Mesuré : **26 requêtes,
   6 198 ms, dont 6 153 ms d'attente réseau (99 %) — et jamais plus d'UNE
   requête en vol**. Même une lecture qui rend **0 Ko** coûte **536 ms** : ce qui
   coûte, c'est l'aller-retour, et on en faisait vingt-six à la queue leu leu.
   Les lectures indépendantes partent maintenant **par six**.
   ⚠️ **Ce n'est PAS le garde-fou « une par une » (§3)** : celui-là porte sur les
   requêtes envoyées à **VINTED**, et il ne bouge pas. Ici on lit **notre propre
   base** — Vinted n'est pas dans la boucle. Ne pas resérialiser en croyant
   protéger quelque chose.
   ⚠️ Effet de bord trouvé en mesurant : `isCloisonne()` mémorisait son
   **résultat**, pas sa **promesse** — tant que les lectures partaient une par
   une ça ne se voyait pas ; dès qu'elles partent ensemble, **six sondes
   identiques** partaient avant que la première ne réponde.

**Mesuré après, sur la même base** : `buildPanelData` **21,0 s → 3,8 s**
(5,6× plus vite), **25,6 Mo → 2,6 Mo** ; `buildLbcData` **21× moins d'octets** ;
`buildEbayData` **29×**. **Résultat identique partout** — c'est vérifié en
comparant les files et les `stats` rendues, pas en relisant le code.

⚠️⚠️ **ET LA MESURE A RÉVÉLÉ PIRE QUE LA LENTEUR.** Pendant les essais, la
lecture des transactions a **échoué une fois** (base sous charge) : le `|| []`
l'a transformée en « aucune vente prouvée », et la file Leboncoin est passée de
**40 à 55 paires** — **quinze paires DÉJÀ VENDUES reproposées à la
publication**, sans un mot. C'est la plainte du 13 septembre ressuscitée par un
simple timeout, et la **quinzième forme** de « rien lu ne vaut pas rien ».
⇒ `lireVentesProuvees()` **porte l'échec** (`{echec, vendus}`), les deux files le
rendent (`preuveKO`), et **les trois écrans le disent** — sans cacher la liste,
qui reste utile : « je n'ai pas pu vérifier lesquelles sont déjà vendues ».
**6 échecs** sur le code d'avant.

⚠️ **ET LE PLAFOND DES 1 000 LIGNES ÉTAIT À 61 LIGNES D'ÊTRE FRANCHI.** Mesuré :
`Content-Range: 0-999/4999` — au-delà de mille, Supabase coupe **sans le dire**
(§4.5), et `sbGet` ne paginait pas. `harvest_*_conv_*` est à **939**. Le jour où
il passe, le panneau cesse de voir des offres et des codes de retrait, en
silence. `sbGetTout` pagine, et **rend `null` si une page échoue** — une
demi-liste a l'air d'une réponse, c'est pire qu'une lecture ratée.
⚠️ La pagination est décidée **dans `lire`**, pas dans la liste de
préchargement : une garantie ne doit pas reposer sur le fait de ne rien oublier.

- `scripts/audit-lectures.cjs` porte les trois règles : aucun blob sur une
  famille lourde, toute famille qui balaie est paginée, une seule règle de preuve
  qui porte son échec. **10 échecs** sur le code d'avant.
- ⚠️ **§4.6 PAYÉ CASH, ENCORE** : `balayeFamille` posé **après** le bloc qui s'en
  sert → « Cannot access 'balayeFamille' before initialization », et
  `buildPanelData` mourait. **Aucun audit ne l'a vu** — c'est la comparaison
  avant/après, qui EXÉCUTE la fonction sur la vraie base, qui l'a attrapée.
- ⚠️ **Et `audit-panneau.cjs` MOURAIT au lieu de rapporter** (quatrième fois) :
  l'erreur venait d'une voie de préchargement **non attendue**, donc un rejet non
  traité qui tue le processus — et, dans la vraie extension, le service worker,
  en laissant les requêtes suivantes sans réponse **pour toujours**. Une voie qui
  tombe rend `null` : « je n'ai pas pu lire », que le panneau sait déjà dire.
- ⚠️ **DEUX de mes bancs servaient une FORME que le code ne sait plus lire**
  (§6.3) : `audit-places` et `audit-offres-auto` rendaient la ligne BRUTE pour
  une requête qui demande une projection — donc « aucune vente prouvée » et
  « aucune offre », en se croyant verts. Ils appliquent maintenant le `select=`
  pour de vrai.
- ⚠️ **SEIZIÈME ET DIX-SEPTIÈME fois qu'un de mes contrôles crie au loup** :
  (1) il traitait `harvest_*_conv_${convId}` — la lecture d'**UNE** conversation
  par son identifiant — comme un balayage de famille ; (2) il exigeait le nom
  `sbGetTout` au point d'appel, alors que `lire` pagine lui-même. *Un audit suit
  la RÈGLE, pas son orthographe* : il suit l'expression jusqu'à sa définition.


### La capture de bordereau : on savait quel chemin marche, et on le jetait
Troisième point de sa demande du 15 septembre. Relevé du **13 septembre** :
**`label_url_trouve` 29 contre `label_url_introuvable` 61** — l'URL du PDF est
introuvable **deux fois sur trois**. `recupererLabel` essaie **trois chemins**
Vinted l'un après l'autre (`/label_url`, `/shipments/{id}`, `/label_options`) et
s'arrête au premier qui répond.
⚠️ **Il calculait `via` — le chemin gagnant — et ne l'enregistrait nulle part.**
C'est exactement la mesure qui manque pour aller plus vite : sans elle, retirer
un chemin ou les réordonner serait une **supposition**, et c'est ce que ce projet
s'interdit. Le chemin gagnant est noté (`label_via_*`), et quand aucun ne donne
rien on note **les trois statuts HTTP** (`label_ko_statuts_*`) : « Vinted a
refusé » et « Vinted a répondu sans URL » ne se corrigent pas de la même façon.
Borné par construction : trois chemins, trois statuts.
⚠️ **Et je n'ai pas pu mesurer plus loin aujourd'hui** : `panel_diag_capture` a
été **remise à zéro** (48 compteurs et les deux échantillons le 13, plus rien le
15 — `majAt` du jour). Le code d'écriture est pourtant correct (il refuse
d'écrire sur une lecture ratée et garde `rates`). **Ne pas conclure sans la
cause** : la prochaine session aura les compteurs, et c'est eux qui diront quoi
changer.


### ⚠️⚠️ OUVRIR COLIS RETÉLÉCHARGEAIT 1,6 Mo DE PDF — LE CALLER ÉTAIT RESTÉ
Mesuré le 15 septembre sur sa vraie base, écran par écran : **Colis coûtait
3 594 Ko**, dont **713 · 482 · 268 Ko** pour trois lectures
`harvest_{uid}_label_latest&select=data`. Ses **7 lignes `label_latest` pèsent
1 663 Ko dont 1 658 Ko de `pdfB64` (99,7 %)** — et elles étaient lues **une fois
par compte à chaque ouverture**, uniquement pour répondre à **deux questions** :
« y a-t-il un PDF ? » et « de quand date-t-il ? ».
⚠️ **La version scalaire existait déjà**, avec un commentaire qui interdisait
exactement ça (« les octets du PDF ne partent qu'à l'impression »). C'est le
**CALLER** qui n'avait jamais été retiré : *une suppression « terminée » se
vérifie sur ce qui RESTE* — la leçon du pipeline Factures et du tiroir `Nav`,
refaite sur l'égress.
- `fetchLabelFrais` lit deux scalaires avec le filtre `data->>pdfB64=not.is.null`
  (la **présence** de la ligne vaut « il y a un PDF ») : **1 282 ms / 713 Ko →
  224 ms / 0 Ko** par compte. Les octets ne partent qu'au clic
  (`startBordereau`), qui garde `fetchCapturedLabel`.
- Et les neuf comptes sont interrogés **ensemble** (`Promise.all`). ⚠️ Rien à
  voir avec le garde-fou « une requête à la fois » : celui-là porte sur ce qu'on
  envoie à **Vinted**, jamais sur nos propres lectures Supabase.
- `email_track_*` était lu **3 fois** à l'ouverture de Colis (l'effet de l'écran,
  celui du changement d'onglet, le centre de notifications) : `cachedRow` partage
  la requête **en vol**, les deux appels qui doivent voir un changement passent
  `{force:true}`.
- `harvest_*_billing` était lu **deux fois** sur Ma journée (les soldes, puis les
  boosts) : **4 Ko**, mais **710 ms d'aller-retour × 2**. Ici ce n'est pas
  l'égress qui coûte, c'est le VOYAGE. Même motif, `fetchBillingRows`.
- Mesuré après : **Colis 3 594 → 1 797 Ko**.
⚠️⚠️ **ET LE BANC NE POUVAIT PAS LE VOIR, POUR DEUX RAISONS.** (1) Les fixtures
tronquent `pdfB64` à **quatre caractères** (elles ne montent jamais dans le
dépôt, §6) : servie ainsi, la lecture fautive coûtait 28 octets — **vert sur le
défaut**. C'est la leçon de la projection `select=` (§6.3) appliquée au **POIDS** :
un banc qui ne sert pas le bon **ordre de grandeur** mesure une fiction. Les PDF
sont regonflés à leur taille mesurée (237 Ko). (2) Le banc **ignorait les
filtres** de PostgREST : il rendait des lignes que l'app ne verrait jamais.
⇒ `colis.cjs` compte désormais **les octets de `pdfB64` qui traversent** —
ouvrir Colis doit en rapatrier **zéro** — et honore `data->>X=(not.)is.null`.
**1 185 Ko rapatriés** sur le code d'avant.
⚠️ Et la moitié qui manquerait à un contrôle posé sur les seuls octets : *ne
rien lire du tout est le moyen le plus simple de ne rien télécharger*. Le banc
sert donc **deux** `label_latest` fraîches, une seule avec son PDF, et exige que
le bandeau « tamponner en 1 clic » s'affiche **en nommant le compte dont le PDF
est là**. Prouvé en retirant le filtre : le bandeau nomme `vendeurx_k`, plus
frais de 5 min et **sans PDF** — il enverrait tamponner un bordereau qui
n'existe pas.


### ⚠️⚠️ « ÇA IMPRIME DES FOIS EN RECTO VERSO » — ET LA PAGE PORTE TROIS CHOSES
Demande de Julien, 15 septembre : « quand tu imprimes un bordereau et que tu mets
tout imprimer, ça imprime des fois en recto verso, je veux juste que ça imprime
plusieurs feuilles avec un seul bordereau sur chaque feuille », puis
« **imprimante classique / imprimante thermique** — en thermique c'est simplement
le bordereau **sans la partie fiche destinataire**, et pub pour les Mondial
Relay, avec un **tout petit SKU en bas** ».

**MESURÉ AVANT DE CODER, sur ses 148 bordereaux qui portent un PDF** :
- **tous font UNE seule page A4**, jamais deux — « un bordereau par feuille »
  n'était donc pas cassé par un PDF multipage ;
- **67 en paysage** (842×595, Chronopost) et **81 en portrait** (595×842,
  InPost) — et un lot mélange les deux ;
- et cette page unique porte **l'étiquette ET la fiche destinataire ET la pub du
  transporteur**, séparées par une **ligne de découpe (✂)**. C'est ce qu'il
  décrit mot pour mot, et ça se voit au rendu, pas dans le DOM.

**Ce qui est livré :**
- **`/Duplex /Simplex`** dans tout PDF produit (`posePrefsImpression`). macOS et
  Acrobat lisent cette préférence et décochent le recto-verso. ⚠️ **Rien n'est
  promis pour autant** : un pilote qui force le recto-verso gagne toujours, et
  l'app **n'a aucun moyen de le vérifier** — elle rappelle où est la case, elle
  n'affirme pas que ça n'arrivera plus. (C'est le défaut le plus coûteux du
  projet qui repointait : promettre ce qu'on ne peut pas tenir.)
- **`zoneEtiquette(PL, page)`** isole l'étiquette : **144 des 148 (97 %)**,
  **quatre** mises en page, et la zone est **identique** d'un bordereau à l'autre
  pour une mise en page donnée. Le N° est tamponné **en petit, en bas** —
  103×153 mm sur Mondial Relay, une étiquette thermique fait 100×150.
- **Quand on ne SAIT pas, la page part ENTIÈRE**, et l'écran écrit **combien**
  ont été découpées, combien sont parties entières et **pourquoi**. Une zone
  devinée de travers, c'est un **code-barres coupé**, donc un colis qui ne part
  pas — et ça ne se voit qu'au comptoir. *Le chiffre, jamais la promesse.*
- Le sélecteur vit dans l'onglet Colis, avec **UNE** phrase sous les deux
  pastilles (§7) : c'est la pastille active qui distingue, pas un texte par ligne.
- `vrm_imprimante` est un réglage **synchronisé**, donc rattrapé par
  `onCloudReady` et seulement s'il est resté au défaut (§5.49).

⚠️⚠️ **QUATRE DÉFAUTS TROUVÉS EN REGARDANT LE RENDU, AUCUN DANS LE CODE** (§6.2) :
1. **Sur un bordereau Colissimo, c'était la MAUVAISE MOITIÉ qui était gardée** —
   « Comment utiliser votre étiquette » + « Preuve de dépôt », et l'étiquette
   avec son code-barres partait à la poubelle. *Une liste de mots est une
   ressemblance, et elle peut désigner le mauvais côté.* ⇒ Une **confirmation
   indépendante des mots** est exigée : le plus gros aplat (un code-barres est un
   pavé noir) doit être du côté gardé ; si les deux se contredisent, **on ne
   découpe pas**. Le repli par cadre écarte aussi tout cadre qui **contient** les
   mots de la notice — le plus GRAND cadre n'est pas forcément l'étiquette.
2. **Un chemin PDF porte plusieurs sous-chemins** (`m … l … m … l … S`). Fondus
   en une seule boîte, un trait de l'étiquette et un trait de la colonne d'à côté
   n'en formaient qu'un, large de 346 pt : la bande vide était bouchée et
   **33 bordereaux ressortaient pleine largeur** — donc sans rien retirer.
3. **Un texte n'est pas un point.** En ne notant que son origine, la carte
   d'occupation le croit large de zéro : la coupe pouvait tomber **en plein
   milieu d'une ligne**. Largeur estimée à 0,5 em par caractère, **dans le sens
   du texte** (les étiquettes en portent à la verticale).
4. **Un rectangle ne s'écrit pas toujours `re`** : la plupart des générateurs
   tracent un chemin. Ne lire que `re` rendait la page aveugle à tous ses traits.
⚠️ **Et un nom de pays coupé net n'était PAS un défaut** : vérifié en recadrant
large, le bordereau InPost le tronque lui-même. *Avant de « corriger », regarder
la source.*

- `scripts/audit-impression.cjs` **exécute** le vrai code extrait d'`App.jsx`
  dans un `vm`, sur de **vrais** PDF : **18 contrôles**, dont « une mise en page
  inconnue n'est PAS découpée ». `--prouve` réaffaiblit la règle (on découpe même
  sans savoir) → **3 contrôles au rouge**. « La fonction n'existait pas avant »
  n'est pas une preuve (§6.1).
- ⚠️ **QUATRIÈME FOIS QUE MON BANC SERT UNE FORME QUE LE CODE NE LIT PAS** (§6.3),
  et deux fois dans le même banc : (1) un PDF qu'on vient de construire porte son
  flux **en objet**, celui qui arrive de Vinted est **compressé** — le banc
  passait par `save()` puis `load()` après ça ; (2) pdf-lib écrit son texte en
  **hexadécimal** (`<4669…> Tj`), une forme que `relevePage` ne lisait pas. La
  deuxième a été corrigée **dans l'app** : une chaîne PDF s'écrit des deux façons,
  et n'en lire qu'une laisse la page muette.


### L'imprimante thermique au point, et un réglage « Imprimante » avec un aperçu par type (17 octobre)
Julien : « dans les paramètres, imprimante thermique et normale, tous les types
de bordereau avec une visualisation pour chaque type, et la thermique au point ».
- **Mesuré d'abord sur ses 93 bordereaux avec PDF** (lecture seule, copie locale
  dans `scripts/bancs/fx/bordereaux/`, gitignorée) : Chronopost/Shop2Shop 47
  (paysage 43, debout 4), Mondial Relay · InPost 16, Mondial Relay international
  27 (étiquette partenaire Hermes/An Post), Colissimo 3. `zoneEtiquette` en
  isolait **92** ; le 93ᵉ (international « FPDF ») partait entier : AUCUN mot
  lisible, mais ses DEUX étiquettes sont des images de 100×150 mm exactement.
- **Thermique** : chaque étiquette devient UNE page de **100 × 150 mm**
  exactement (`ETIQ_TH`), tournée si elle est couchée (du côté qui remet le texte
  à l'endroit, lu dans la matrice du texte : `avecSens`), mise à l'échelle ENTIÈRE
  dans une marge de 2,5 mm (jamais rognée, jamais agrandie de plus de 25 %), le N°
  dans une bande réservée SOUS l'étiquette (avant : posé par-dessus, à 4 pt du
  bord, et la page gardait la taille de la zone — le pilote décidait du reste).
- **Deux repères de plus, sans rien deviner** : une page déjà au format étiquette
  part entière ; une image ou un Form XObject au format exact d'une étiquette EST
  une étiquette (deux qui se chevauchent ⇒ page entière). Résultat : **93/93**,
  94 pages (l'international donne ses deux étiquettes — les deux vont sur le colis).
- **Une règle pour les trois chemins d'impression** (une vente, un lot,
  bordereau + facture, et Leboncoin par `annotateAndDownloadBordereau`) :
  `poserBordereau`. Le réglage est lu par `imprimanteChoisie()` (§11, le même
  `vrm_imprimante` que les pastilles de Colis). En thermique isolé, plus de
  « déplacer le N° » (il est dans la bande).
- **Réglages → Impression → « Imprimante et bordereaux »** (`ImprimanteSetting`) :
  le choix, une phrase par mode, et « Voir les aperçus » — au CLIC seulement, au
  plus 24 PDF lus (§4.4), un aperçu normal (zone thermique en pointillés) et
  thermique par type (`typeBordereau` : mots du transporteur, puis créateur
  « MondialRelay », puis étiquette partenaire ; sinon « autre mise en page »),
  fabriqués par `poserBordereau` lui-même, avec un N° d'exemple dit comme tel ;
  les types jamais reçus sont dits « pas encore vus », sans aperçu inventé. Le
  dessin passe par pdf.js 3.11.174 chargé au premier aperçu depuis jsdelivr ;
  injoignable ⇒ « Ouvrir le PDF ».
- Preuves : `audit-impression.cjs` (vrai code, `new Function` — un tableau né
  dans un `vm` n'est pas un `Array` pour pdf-lib) **+ section 7 sur ses vrais PDF
  si présents** : 93 découpés, 0 page hors 100×150, 0 zone hors page ;
  `--prouve` : **8 rouges** (découpe sans savoir · étiquettes qui se chevauchent
  prises · page à la taille de la zone). Banc `imprimante.cjs` (390/1512, trois
  autres états) vert. Sur le code d'avant, les fonctions n'existent pas
  (11 rouges — pas une preuve en soi) ; la mesure de l'ancien rendu : 92/93 et des
  pages à la taille de la zone (152×103 mm couchées, 103×153 mm debout).
- ⚠️ **Non mesuré** : l'impression sur une vraie imprimante thermique (Zebra,
  Rollo, Phomemo…) — le PDF fait 100×150 mm, mais l'échelle « 100 % » et le
  papier se choisissent dans la fenêtre d'impression (l'écran le dit) ; Vinted Go,
  Relais Colis, UPS, DPD seuls jamais vus ; le PDF Leboncoin.


### ⚠️⚠️ « EST-CE QUE MON EXTENSION EST À JOUR ? » — L'APP NE POUVAIT PAS RÉPONDRE
Trois sessions de suite ont dû **DEVINER** la version installée (« aucun
compteur `retrait_*`, donc antérieure à 5.45 ») — et §8 dit noir sur blanc que
**l'une de ces déductions était fausse**. Le dossier en avait tiré la règle
(« ne pas redéduire une version d'un compteur à zéro. Le signal fiable est ce
que le pont annonce, ou une écriture datée »), **sans jamais créer cette
écriture datée**. C'est le même motif que le tiroir `Nav` : la règle était là,
le mécanisme n'existait pas.

**Remesuré le 16 septembre, et c'est ce qui a déclenché la passe** :
`label_url_trouve` **7** contre `label_url_introuvable` **4** — mais **aucun
`label_via_*`**, alors que le code l'écrit à la ligne **suivante**, sur le même
chemin, sans condition. Ce n'est PAS le piège du compteur à zéro : la fonction a
demonstrablement tourné 7 fois sans écrire son voisin. Donc son extension est
plus ancienne que la version qui a posé `label_via_*`. Et le seul moyen de le
savoir était ce raisonnement-là.

⇒ L'extension inscrit désormais **sa propre version** dans sa ligne de
diagnostic à chaque capture (`panel_diag_capture.ver` + `verAt`), dans
`viderTampon` — qui refuse déjà d'écrire sur une lecture ratée et conserve
`rates`.

⚠️⚠️ **C'EST UN CONSTAT, JAMAIS UNE CAPACITÉ — et c'est toute la difficulté.**
Cette version est celle de l'extension qui a capté **EN DERNIER, quelque part**,
pas celle du navigateur qui lit l'app. S'en servir pour décider ce qu'on
**promet** reviendrait à annoncer à son **iPhone** ce qu'un Chrome sait faire :
le défaut le plus coûteux du projet, pour la sixième fois. `extSait()` continue
donc de n'écouter **que le pont**, et `audit-coherence.cjs` l'interdit
explicitement (il relit le corps d'`extSait` et refuse qu'il touche à cette
valeur).

**Ce que ça change pour lui** : depuis son téléphone — l'appareil où il pose la
question — la ligne « Extension Chrome · pas détectée ici » ajoute le fait
mesuré : « **La dernière capture est partie d'une 5.41.0 (il y a 3 h).** C'est
donc l'ancienne qui tourne encore sur ton ordinateur — c'est là qu'il faut la
remplacer par la 5.63.0. » À jour, elle dit « rien à faire ici » et ne réclame
rien. Sur l'ordinateur, le pont répond déjà : la phrase ne s'affiche donc **que**
là où l'information manquait (§7).
- **Trois états**, comme partout : `undefined` en cours · `null` **pas su** ·
  un objet lu. Ligne absente **ou** lecture ratée ⇒ **aucune version inventée**.
- **Aucune entrée d'`EXT_CAPACITES`** : l'app ne promet rien de neuf. Extension
  en **5.63.0**, zip régénéré, `EXT_ATTENDUE` suivie.
- `capacites.cjs` rend l'écran Réglages **sans extension** dans quatre états
  (version à jour · vieille · ligne absente · lecture ratée) et exige les deux
  moitiés : la version est **dite** quand on la connaît, et elle ne devient
  **jamais** une promesse (« pas détectée ici » reste, « branchée sur cette
  page » n'apparaît pas).
- ⚠️⚠️ **ET DEUX DE MES CONTRÔLES ÉTAIENT VERTS PAR ACCIDENT SUR LE CODE
  D'AVANT.** Ils cherchaient le numéro de version dans **TOUTE la page** — or
  « Télécharger l'extension 5.62.0 » y est déjà, et « · à jour » aussi. *Un
  contrôle vert par accident est pire qu'absent* (même famille que le `DIST`
  absolu des quatorze bancs). On découpe la **phrase** qui parle de la dernière
  capture et on juge dedans : **2 → 5 échecs** sur le code d'avant.


### « LA LECTURE DES BORDEREAUX PLUS VITE » — CE QUI SE MESURE SANS SUPPOSER
Même demande, même jour. **Relevé sur sa base le 16 septembre** :
`label_url_trouve` **25** contre `label_url_introuvable` **28** — l'URL manque
**une fois sur deux** — et **AUCUN compteur `label_via_*`** ni
`label_ko_statuts_*`, alors que le code les écrit sur le même chemin, sans
condition. ⇒ **Son extension est antérieure à celle qui les écrit** (confirmé
par `panel_diag_capture.ver` absent, la version que l'extension inscrit
elle-même depuis la 5.63). *On ne sait donc toujours pas quel chemin gagne, et
réordonner serait une supposition — ce que ce projet s'interdit.*
**Ce qui se mesure sans ça** : une vente dont le PDF n'est pas prêt faisait
`4 × (1 transaction + 3 chemins)` = **16 requêtes Vinted**, et reprenait **4 fois
le même échantillon de diagnostic** (12 aller-retours de `chrome.storage.local`).
⇒ La boucle d'insistance transmet ce qu'elle a appris : **13 requêtes** et
**3 écritures** de stockage. Les trois chemins restent essayés à chaque
tentative — c'est le PDF qu'on attend, pas eux.
⚠️⚠️ **ET MON PREMIER JET CASSAIT LE CAS QUI COMPTE** : je mettais la
transaction en cache **dans tous les cas** — or « Vinted n'expose pas encore
l'expédition » est justement celui où il FAUT la redemander (le service
d'expédition est en train de la créer). Les trois essais suivants relisaient la
même réponse vide. **C'est `audit-bordereau-rattrapage.cjs` qui l'a vu**, sur un
contrôle écrit bien avant : « on réessaie le temps que le PDF arrive ». On ne
garde la transaction **que si elle a répondu ce qu'on lui demandait**.
⚠️ **Le garde-fou « une requête à la fois » (§3) ne bouge pas** : ces trois
chemins vont chez **Vinted**. Les paralléliser serait exactement le signal
qu'on refuse depuis le début.
- `scripts/audit-recap-bordereau.cjs` exécute le VRAI `background.js` dans un
  `vm` : **10 contrôles, 5 rouges** sur le code d'avant — dont « deuxième
  passage, MÊMES offres : offres=**2** », la fenêtre qui revenait.
- ⚠️ **ET MON BANC SERVAIT UNE FORME QUE LE CODE NE LIT PAS** (§6.3, dans mon
  propre banc) : `rep(body, status)` appelé sans statut rendait
  `ok: undefined < 400` = **faux**, donc `sbGetTout` rendait `null` et je
  mesurais « aucune offre » sur un code intact.
- Extension en **5.65.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : ce sont des corrections, pas des promesses neuves.


### ⚠️ « UN PETIT ONGLET EN BAS À DROITE » + RETRAIT DE « SHOP CANCALE »
Demande de Julien, 19 sept. : « un petit onglet tant que l'extension a pas tout
capté en bas à droite pour voir ce que j'ai à faire », et « supprime tout ce qui
concerne shop cancale dans l'extension et l'app ».

**L'onglet (`ResteAFaire`, monté sur la COQUE)** : petit bloc fixe en bas à
droite, qui LIT `extSait('_maj')` (le propriétaire de la version, §11 — compare
l'extension de CE navigateur à `EXT_ATTENDUE`) et ne dit QUE le mesurable :
- extension en retard → « à mettre à jour → {EXT_ATTENDUE} » + bouton Réglages ;
- extension absente ici → « pas détectée dans ce navigateur » + bouton Réglages ;
- **à jour → l'onglet DISPARAÎT** (pas de badge permanent qui a fini son travail) ;
- **téléphone** (`useSansSouris`) → muet (l'install est sur l'ordinateur, leçon
  iPhone : on ne harcèle pas un geste impossible) ; **base injoignable** →
  `BaseInjoignable` dit déjà la panne ; **premier jour** → `PremiersPas` dit déjà
  tout. On ne double aucune de ces voix (§7).
- ⚠️ **« Tout capté » n'est pas devinable côté app** (la capture vit dans la base
  de l'extension) : tant qu'elle n'est pas à jour elle ne capte pas tout — c'est
  CE geste-là, mesurable, que l'onglet porte. Le reste se branchera quand un
  signal de capture existera, **jamais avant** (on ne devine pas).
- `capacites.cjs` : onglet **présent** quand l'extension est en retard (nomme
  `EXT_ATTENDUE`), **absent** quand elle est à jour. 4 contrôles.

**Retrait de « shop cancale »** — mesuré d'abord (`grep`), 39 occurrences dont la
quasi-totalité en **commentaires** (le « pourquoi » d'une règle : `leax5723`
bloqué, « il revenait tout le temps ») et en fixtures de test. Le
**fonctionnel/visible** genericisé : tooltip du manifeste (`default_title` →
« VRM - Vinted Sync », le `name` l'était déjà), texte de l'app qui nommait
l'extension, nom du fichier de sauvegarde (`shop-cancale-backup-` → `vrm-backup-`),
titre du README.
- ⚠️ **PAS touché, et c'est VOULU** : `vrm_blocked_accounts` en base garde
  vendeurx_j **hors capture** — la retirer le ferait « revenir tout le temps »
  (l'inverse de ce qu'il veut). Les commentaires d'historique restent (ils
  encodent le POURQUOI de règles de sécurité ; les retirer inviterait la
  régression). Le lien Vercel `<équipe-vercel>` est son **vrai**
  projet de déploiement (le toucher casserait le lien Réglages→env) ; le
  `.gs` Firebase est un script mort non livré. Les deux sont signalés, pas
  modifiés en douce.
- Extension en **5.85.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : rien de neuf n'est promis.


### ⚠️ « CAPTER LE BORDEREAU DU BON COIN COMME SUR VINTED » — LE MOUCHARD DE CHEMINS PASSE À PARITÉ
Julien, 20 sept. (précision) : « oui je parle de capture **comme sur Vinted** ;
continue à améliorer. » Sur Vinted, VRM ne *génère* pas le bordereau : Vinted
l'émet après la vente, l'extension en capte le PDF. Le pendant Leboncoin est
identique — mais **je n'ai encore vu aucune vente ni aucun bordereau LBC**
(403), donc écrire l'analyseur maintenant serait deviner (§4.10/§6.3). *Faire
mesurer par ce qui y a accès* : ce qui débloque, c'est que sa prochaine vente LBC
soit **reconnaissable** dans ce que l'extension remonte.
**Mesuré, et c'était le trou** : le mouchard de chemins de `lbc-inject.js`
(`lbcpaths` → `lbc_recon.paths`) notait le chemin **nu** (`host/path`) — alors
que celui de Vinted (`inject.js`) note **méthode + statut**. Un bordereau est un
**PDF** ; un chemin nu ne se distingue pas d'un JSON de vente, et « 403 » ne se
lit pas comme « 200 ».
⇒ `noteSeen(url, méthode, statut, ctype)` note désormais **`MÉTHODE host/chemin
→ statut [type]`** — `[pdf]`/`[json]`/`[html]`/… — **jamais le corps, jamais la
query**, ids → `{id}` (la promesse de confidentialité ne bouge pas). Porté au
niveau transport (fetch **et** XHR), là où méthode et statut vivent. On garde
**Leboncoin**, plus **tout PDF** (un bordereau peut venir du transporteur) et
**tout échec ≥ 400** ; jamais le bruit publicitaire en 200/json, qui évincerait
les chemins qui servent (leçon du catalogue). Le jour d'une vente, un
`GET …/label… → 200 [pdf]` saute aux yeux, et la passe suivante câble la capture
du PDF, prouvée sur la vraie forme.
- **Aucune entrée d'`EXT_CAPACITES`** : c'est de la MESURE (lecture seule), l'app
  ne promet rien de neuf. Extension en **5.93.0**, zip régénéré, `EXT_ATTENDUE`
  suivie.
- `audit-lbc-catalogue.cjs` sert un `GET → 200 [pdf]` et un `→ 403` et exige
  qu'ils soient distinguables dans les chemins, que la méthode soit portée, que
  le bruit `adnxs` n'y entre pas, et qu'aucun id brut ne fuite. **4 rouges** sur
  le code d'avant (chemin nu, sans type ni statut).
- ⚠️ **Il ne peut toujours pas charger l'extension** : ça n'aide qu'une fois
  installée + une vraie vente LBC faite. L'app le dit déjà (diagnostic de
  version). Rien d'autre n'est promis ; « vendue ici → retire là » et la capture
  du bordereau restent gated sur cette mesure.


### ⚠️⚠️ « C'EST L'APPLICATION QUI CONTRÔLE L'EXTENSION » (2 octobre, 5.129)
Julien : « on ne gère plus dans l'extension mais dans l'application ; il faut
que l'extension soit allumée, sinon floute les boutons ; le bordereau est capté
par l'extension, les mails ne sont qu'une sécurité ; presque instantané dès que
je fais une vente. »
- ⚠️⚠️ **LE CANAL `exec` CONTOURNAIT TOUS LES GARDE-FOUS DU §3** (mesuré) : ni
  origine, ni compte connecté, ni plafond, ni méthode — un `DELETE
  /api/v2/items/{id}` serait parti. Désormais : origine de l'app, **liste
  blanche** (`POST …/conversations/{id}/replies` seulement), **`gardeStricte`**
  (le compte doit être CELUI du cookie Vinted — `garde` laisse passer un cookie
  illisible, une commande de l'app non), plafond 20/h. `audit-exec.cjs` : 6
  rouges sur le code d'avant.
- **Le pont est vivant** : `bridge.js` se tait quand il est orphelin
  (`chrome.runtime.id` absent — il annonçait « ready » pour toujours), l'app
  l'interroge toutes les 20 s (`etat`, **zéro requête Vinted**), trois états
  (`__vmrEtat` : `undefined` on vérifie · `null` muette · objet), et
  l'extension POUSSE (`evt` : étape de commande, bordereau rangé, ventes
  rafraîchies). Après une mise à jour, `reinjecterPont()` recharge bridge.js
  dans les onglets de l'app déjà ouverts.
- **`executerCommande`** (`cmd:'bordereau'`) : garde stricte → idempotence (PDF
  déjà rangé → « fait », 0 requête ; transaction qui a déjà son expédition →
  **pas de PUT**, la course du 28 sept. sortait en 400) → génération → PDF →
  `notifierApp`. L'état vit dans `chrome.storage.local.vrmCmds` (§4.9).
  **`avecVinted`** : une seule file pour TOUTES les actions Vinted (visite,
  commande, panneau, réponses, offres) — rien ne les sérialisait.
  `audit-commande.cjs` : 19 contrôles ; réaffaibli (garde laxiste + file
  retirée) → 5 rouges.
- **`BoutonBordereau`** (Ventes ET Colis, un seul composant) : imprime si le PDF
  est là (extension d'abord, email en secours), sinon commande ; GRISÉ et jamais
  caché, la raison commune dite UNE fois (`RaisonBordereauxGrises`), la raison
  propre à la vente (« Chrome est connecté sur X — bascule sur Y ») sur sa
  ligne. Plus de bouton de bordereau sur une vente expédiée ou finalisée.
  `bancs/pont.cjs` rejoue le vrai dialogue du pont dans 5 situations.
- ⚠️ Le bouton E1 de la veille ne connaissait que les EMAILS : **30 ventes en 30
  jours** avaient un PDF capté par l'extension et aucun email. `labelsCaptes`
  est désormais chargé sur Ventes aussi.
- ⚠️ `startBordereau` prenait `label_latest` (le dernier PDF du COMPTE) sans
  comparer sa transaction : avec deux ventes sur un compte, le N° d'une paire
  sur le bordereau de l'autre. Corrigé (tx exigée quand on la connaît).
- **Fraîcheur** : l'extension pousse « ventes rangées » → l'app relit CE compte ;
  sans extension (téléphone), sonde toutes les 60 s de `capturedAt` (< 1 Ko) ;
  à l'ouverture de Ventes/Colis/Ma journée, `cmd:'ventes'` fait relire ses
  ventes au compte du cookie (lecture, bornée à 90 s). ⚠️ Les ventes des
  comptes NON connectés dans Chrome n'arrivent qu'avec l'email ou quand il s'y
  connecte : mesuré, un seul jeton Vinted est vivant à la fois.


### ⚠️⚠️ « LE CODE DE RETRAIT EST DANS LA CONVERSATION — TU N'AS AUCUNE EXCUSE » (3 octobre, 5.145)
Julien, capture à l'appui : « rends-toi au point relais Phone Cash » (Mondial
Relay) montre le lieu ET le transporteur ; pour les Adidas Vinted Go et la paire
de Nike, « le code de retrait + le QR sont DIRECTEMENT dans la conversation
Vinted », avec un lien « scanne ton code de retrait ». L'app n'en montrait rien.
- **Mesuré dans le code** (le défaut, pas une opinion) : l'affichage était DÉJÀ
  complet — `relaisDe(o)` rend `{lieu, code, qr}` de `panel_colis_relais` et la
  carte montre déjà lieu, code, lien QR, compte. Le trou était **deux gardes trop
  étroites** côté extension, prouvé en exécutant le vrai parseur dans un `vm` :
  1. **`AT_RELAY`** (quelle commande fait ouvrir sa conversation) ne connaissait
     que « déposé en point relais / bureau de poste » → **Vinted Go (casier),
     « prêt à être retiré », « disponible »** étaient INVISIBLES, conversation
     jamais ouverte, code jamais capté. Élargi (casier/consigne/locker/Vinted Go,
     prêt-à-retirer, disponible+lieu), en EXCLUANT livré-domicile/finalisé/annulé/
     remboursé/retour. Lire une conversation de trop est une **lecture bornée sans
     risque** ; en manquer une fait **perdre un colis** — l'asymétrie penche vers
     l'élargissement. **Expression IDENTIQUE à `isAtRelayStatus` (app), §11** :
     `audit-coherence` les compare (0 désaccord), et elles doivent rester
     **mono-ligne** (le regex d'extraction n'avale pas les sauts de ligne).
  2. **`CONV_ARRIVE`** (quel message est une arrivée) n'acceptait que « ton colis
     est arrivé » / « t'attend à l'adresse » → « **rends-toi au point relais …** »
     et « **récupère-le au casier … scanne ton code de retrait** » étaient
     MANQUÉS. Élargi, avec `CONV_SORTANT` qui écarte EN PREMIER un colis qui PART
     (« dépose ton colis dans n'importe quel point relais » = ENVOI). Lieu étendu
     à « rends-toi au … » / « récupère-le au … », consigne « pour récupérer … »
     coupée. **On ne prend PAS « est disponible » seul** (un bordereau disponible
     n'est pas un retrait) : la garde reste l'extraction d'un code/lieu/qr, et le
     code garde `CODE_APRES` (« suivant » reste écarté).
- `audit-retrait-conv.cjs` : 3 cas de plus, **rouges sur le code d'avant**
  (rends-toi Phone Cash, Vinted Go casier, AT_RELAY élargi), verts après ; les
  gardes (envoi, côté vendeur, livré-domicile, « suivant ») tiennent, et le
  **§11 app==ext** est vérifié sur les mêmes statuts.
- **Aucune entrée d'`EXT_CAPACITES`** : l'affichage existait déjà, c'est la
  capture qu'on débloque — l'app ne promet rien de neuf. Extension **5.145.0**,
  zip régénéré, `EXT_ATTENDUE` suivie.
- ⚠️ **Non render-vérifié ici** (pas de fixtures dans ce conteneur) : le
  changement de `isAtRelayStatus` touche plusieurs écrans (Ma journée, Achats,
  tableau de bord). Il n'AJOUTE que des statuts clairement « à retirer » et
  n'en retire aucun ; le risque (un colis montré en trop) est bénin face au
  défaut corrigé (un colis jamais montré). À re-regarder au rendu dès qu'un banc
  a des fixtures.


### ⚠️ L'EMAIL VINTED GO ÉTAIT TAGUÉ « autre », PAS « Vinted Go » (4 octobre)
Julien a envoyé le vrai email Vinted Go (capture). Mesuré en exécutant
`parseCarrierEmail` + `detecterTransporteur` dessus : le **code (C49341), le suivi
(VGS…), le lieu (Consigne Vinted Go, Speed Queen - Vannes) et la date limite
(29/09)** s'extraient bien — mais `detecterTransporteur` rend **`autre`**, pas
`vinted`. Cause : l'email vient d'un `noreply@vinted.com` **nu** (ni `vintedgo.com`
ni `shipping@relay`) ; le narrowing `carrierSrc = mail.from` (posé pour ne pas
classer une VENTE Vinted par son corps) cache « Vinted Go », et l'email retombait
dans le filet `fromVinted` qui écrit `autre`. Conséquence : ligne
`email_track_autre_VGS…`, badge « Transporteur » au lieu de « Vinted Go », et pas
le mode de retrait Vinted Go dans l'app.
⇒ Dans ce filet (déjà gardé par un **sujet de colis**, `colis && !pasColis`), on
nomme `vinted` quand le sujet/corps dit « Vinted Go » **ou** porte un suivi `VGS…`.
Ça ne crée **aucune ligne** (on y était déjà) — ça corrige seulement le
transporteur, §11 (même carrier des deux côtés, sinon l'app n'affiche pas le bon
point de retrait). ⚠️ Ça n'ouvre pas la porte aux ventes : le filet exige un
sujet de colis, et « vente/offre/message/favori/bordereau » restent « pas un
colis » (vérifié au banc).
- `audit-transporteurs.cjs` : 2 cas du **vrai** email (`@vinted.com` nu + « Vinted
  Go » / suivi VGS) → **rouges sur le code d'avant** (`obtenu autre`), verts après ;
  `serveur.cjs` (la route exécutée) reste vert.
- Correction **serveur uniquement** (`api/email-inbound.js`) : pas de changement
  d'extension ni d'app, donc **pas de bump de version ni de zip**. §5 (note stale
  « Vinted Go : aucun email ») est désormais périmée — un vrai email existe et est
  capté. C'est le pendant **email** du fix conversation (5.145) : les deux voies
  surfacent maintenant C49341 + lieu + suivi.


### ⚠️ PURGE DES VIEUX BORDEREAUX — après vente finalisée (4 octobre, 5.146)
Julien : « 117 colis partis… au-delà de 2 semaines / après expédition tu peux
supprimer les bordereaux, ça ferait énormément d'économie. » Tranché par lui :
**« après vente finalisée ».** Un bordereau (PDF 100-200 Ko, le gros du
stockage/égress) sert jusqu'à l'envoi ; une vente **finalisée** (statut 450,
argent versé) est livrée depuis longtemps.
⇒ `purgeBordereaux()` (extension, à la visite Vinted, cooldown 12 h) retire les
**octets** du PDF (`pdfB64`, `pdfTamponneB64`) des `email_bord_{tx}` dont la vente
est finalisée, et **garde toute la métadonnée** (date, N°, suivi, transaction).
L'app liste les bordereaux par `meta->>filename` : vider `filename` sort la ligne
purgée de « à imprimer » — **aucun bouton « Imprimer » cassé, aucun changement
app**.
- ⚠️ **DESTRUCTIF → FAIL-SAFE PAR SENS, on SOUS-purge au moindre doute** :
  lecture ratée (`null`, `sbGetTout`/`sbGet`) ⇒ on ne purge RIEN ; on ne marque
  « purgé » QUE si on a trouvé de VRAIS octets (une forme inconnue ne perd rien
  et ne se dit pas purgée) ; **ceinture** : jamais un bordereau de moins de 7 j,
  même « finalisé ». Borné à 20/run.
- ⚠️ **Statut 450 = le même signal que la date de versement** (`capterDatesVersement`),
  fiable ; finalisé ⇒ livré ⇒ bordereau déjà utilisé. §3 ne s'applique pas (NOS
  lectures/écritures Supabase, pas des requêtes Vinted).
- `scripts/audit-purge-bordereaux.cjs` exécute le vrai `background.js` en `vm` :
  purge la vente finalisée (octets retirés, filename vidé, métadonnée gardée),
  **laisse** la non-finalisée · la trop-récente · la déjà-purgée · la sans-PDF,
  et **ne purge RIEN** sur une lecture ratée (ventes / liste / ligne). **§6.1 : 7
  rouges sur le code d'avant** (la fonction n'existe pas), 0 après.
- **Aucune entrée d'`EXT_CAPACITES`** : c'est du ménage interne, l'app ne promet
  rien de neuf. Extension **5.146.0**, zip régénéré, `EXT_ATTENDUE` suivie.


### ⚠️⚠️ `noterUrlLabel` EFFAÇAIT SA MESURE DE BORDEREAU SUR UNE LECTURE RATÉE (4 octobre, 5.147)
Suite de la passe fiabilité. `audit-fusion.cjs` énumérait les sites
lire-fusionner-réécrire **à la main** — et le dossier posait déjà la règle :
*« un banc qui énumère à la main ne couvre que ce qu'on a pensé à écrire »*. En
balayant TOUT `background.js`, un site manquait : `noterUrlLabel`
(ligne `panel_label_urls`), qui ACCUMULE une observation par chemin Vinted de
bordereau — **la mesure même que le dossier dit « remise à zéro sans cause
trouvée »** (§« capture de bordereau »). Elle lisait
`const cur = (rows && rows[0] && rows[0].data) || {}` **sans** garde `=== null`,
quand tous ses frères (panel_offer_statuts, seen_urls, colis_relais, item_details,
listing_dates, msg_repondus, lbc_recon, ebay_form…) l'ont. Un timeout de lecture,
la base debout, la réécrivait avec **la seule URL du moment** — tous les chemins
appris, effacés. C'est très probablement la cause de la « remise à zéro ».
⇒ Garde posée (`if (rows === null) return;`). `audit-fusion.cjs` porte désormais
`panel_label_urls` dans sa liste de CAS — **§6.1 : rouge sur le code d'avant**
(« la ligne est réécrite depuis une lecture ratée »), vert après, les deux sens
vérifiés. Extension **5.147.0**, zip régénéré, `EXT_ATTENDUE` suivie.
- **Reste constaté, laissé tel quel (pas la même famille)** : `storeReleve` écrit
  une ligne FRAÎCHE complète (pas une fusion de clés accumulées) ; sur lecture
  ratée de sa sonde `nLignes`, il saute seulement la garde « capture plus riche »
  (§4.2) et réécrit — mineur et auto-réparant à la capture suivante, pas une
  perte de données accumulées. Ne pas « durcir » au risque de bloquer une
  écriture légitime.


### PDF de bordereaux — étape 0 : un seul lecteur, trois états, 5.157 (4 octobre)
Préalable au passage des PDF dans le stockage de fichiers (plan complet dans
la cartographie du 4 octobre, résumée ici). **Mesuré sur sa vraie base** :
~38 Mo de PDF dans le JSONB (`email_bord_*` 179 lignes dont 161 portent
`pdfB64` **et** `pdfTamponneB64` ; `harvest_*_label_{tx}` 95 lignes, 19 Mo ;
`label_latest` 8 lignes, toutes des doublons octet pour octet d'un
`label_{tx}`). **108 bordereaux de ventes finalisées sont purgeables et 0 l'a
été : son extension installée est la 5.128** (`panel_diag_capture.ver`), la
purge est arrivée en 5.146. *Le premier geste reste d'installer le zip.*
- **Un seul lecteur d'octets** (`lirePdfLigne`, `octetsBordereau`) pour les sept
  endroits qui impriment : il ne demande que `pdfB64` (la copie tamponnée par
  le serveur, `pdfTamponneB64`, n'est lue par personne — elle doublait l'égress
  de chaque impression d'un PDF venu par email), vérifie `%PDF`, et rend
  **trois états** : octets · absent · `null` (la base n'a pas répondu). Avant,
  « pas su » et « pas de PDF » donnaient le même « PDF illisible », et une page
  HTML rangée par erreur faisait remonter l'erreur brute de pdf-lib.
- Plus aucun `select=data` sur une ligne de bordereau ou de reçu dans l'app
  (`fetchCapturedLabel`, `fetchCapturedReceipt` lisent des scalaires d'abord) ;
  les reçus du bilan annuel ne téléchargent leur PDF qu'au clic, les comptes
  sont lus ensemble, et une lecture ratée ne s'affiche pas « aucun reçu ».
- Un lot imprimé en partie le DIT (« 7 sur 9 imprimés — 2 que la base n'a pas
  rendus »), jamais comme complet (§5).
- **Extension 5.157** : les trois portes de capture (`recupererLabel`,
  `capterTelechargement`, `inject.js`) vérifient les **octets** `%PDF`, plus
  seulement l'en-tête — une page de session expirée servie en
  `application/pdf` passait `_pdf` à vrai, et `labelDejaRange` ne redemandait
  plus jamais le vrai bordereau. `storeLabel`/`storeReceipt` ne disent plus
  « capté » sur une écriture refusée, et `storeLabel` ne lit plus la ligne
  `orders_sold` entière (§4.4).
- Preuves : `ventes-bordereau.cjs` **4 rouges** sur l'avant (copie tamponnée
  rapatriée aux deux tailles, « PDF illisible » sur une panne, erreur pdf-lib
  sur une page HTML) ; `audit-lectures.cjs` **4** ; `audit-bordereau-pdf.cjs`
  **3** ; `audit-recap-bordereau.cjs` **2**.
- ⚠️ Deux audits servaient « un PDF » de **4 octets** (`%PDF`) : le contrôle
  accepte donc ≥ 4 octets — un vrai PDF en a toujours plus.
- **La suite (non faite, chacune sa PR)** : compartiment `bordereaux` privé +
  règle `_pdf` élargie à `pdfPath` (migration 009) ; l'app lit les deux formes ;
  le serveur puis l'extension rangent dans le stockage
  (`{owner}/{famille}/{sha256}.pdf`, objet écrit AVANT la ligne) ; rattrapage
  en deux phases, la seconde (vider la colonne) **sur un oui de Julien**.
  **Tranché par Julien le 4 octobre au soir** (« je te donne toutes les
  autorisations ») : les `harvest_*_label_{tx}` des ventes finalisées sont
  purgés (5.158, ci-dessous) et les tables `sauvegarde.app_data_2026093{0}` /
  `_20261002` (~76 Mo de PDF) peuvent partir — ⚠️ mais un `DROP` exige une
  confirmation HUMAINE dans l'outil SQL : **il reste à faire, avec lui devant
  l'écran**, jamais en tâche de fond.
  ⚠️ Les mesures de l'étape « stockage » (doublon, 400 vs 404, CORS) se font sur
  une branche Supabase ou en local, **jamais en production** (§2.3).


### Purge des bordereaux CAPTÉS par l'extension — ventes finalisées (5 octobre, 5.158)
Suite de la purge des `email_bord_*` (5.146) : les `harvest_{uid}_label_{tx}`
(et le « dernier capté » `label_latest`, une copie) gardaient leur PDF pour
toujours — mesuré : **55 lignes de ventes finalisées, 10,8 Mo**. Autorisé par
Julien le 4 octobre. `purgeBordereaux` les allège dans le même passage, avec les
mêmes ceintures et deux de plus :
- on ne liste que les lignes qui portent **encore** un PDF
  (`meta->>_pdf=eq.true`, posé par la base) — une ligne purgée ne revient jamais ;
- la vente doit être **finalisée** (450) **et** la capture **datée et vieille de
  7 jours** — sans date lisible, on garde ;
- la transaction se lit **dans l'identifiant** de la ligne ; si `meta->>tx` en
  dit une autre, doute → on garde. `label_latest` sans transaction : on garde ;
- on retire `pdfB64` et rien d'autre : `tx`, `item`, `url`, `capturedAt`
  restent — l'app relie toujours la paire (`labelsCaptes[tx].item`) et
  `venteExpediee` voit toujours la preuve ;
- lecture ratée (ventes, liste, ligne) ⇒ rien n'est touché ;
- 20 par passage ; s'il en reste, le passage suivant vient **dans l'heure**
  (sinon 12 h) — l'arriéré se résorbe en une journée de visites.
Côté app rien ne change : une vente finalisée n'est jamais `aExpedier`, elle n'a
donc plus de bouton de bordereau ; et si un PDF purgé était quand même demandé,
`lirePdfLigne` répond « absent » et l'écran le dit (étape 0).
- `audit-purge-bordereaux.cjs` : **29 contrôles** ; **4 rouges** sur la 5.157 ;
  chacune des trois gardes retirée tour à tour le fait repasser au rouge.
- Aucune entrée d'`EXT_CAPACITES` (ménage interne). Extension **5.158.0**, zip
  régénéré, `EXT_ATTENDUE` suivie.


### ⚠️⚠️ « JE NE PEUX PAS APPUYER SUR LE BORDEREAU, ÇA MET QUE L'EXTENSION NE RÉPOND PAS » (5 octobre, 5.160)
Une vente à expédier, l'extension allumée, et le bouton grisé. **Trois causes,
mesurées, et aucune n'était « l'extension est éteinte »** :
1. ⚠️⚠️ **UN PONT ORPHELIN RÉPONDAIT « RIEN » PLUS VITE QUE LE PONT VIVANT.**
   Après une mise à jour (ou un rechargement) de l'extension, l'ancien
   `bridge.js` reste dans la page VRM, sans service worker derrière lui. Il
   répondait `resp: null` **tout de suite** ; `reinjecterPont` remet bien un
   pont neuf dans la page, mais l'app prenait la **première** réponse et
   concluait « muette » pour de bon. Pareil pour `exec`, `photo`, `pdfLbc`,
   `authEtat` (`sendMessage` lève sur un orphelin, le `catch` répondait une
   erreur). ⇒ Deux moitiés : l'**app** n'écoute plus une réponse vide (grâce de
   1,5 s pour qu'un pont vivant réponde — ça protège aussi les extensions déjà
   installées), et le **pont 5.160** orphelin se tait sur TOUT et retire son
   écouteur ; un seul pont vivant par monde isolé (`globalThis.__vrmPontVivant`
   — deux ponts vivants relaieraient une réponse à un acheteur deux fois).
2. **2,5 s pour répondre, et « muette » au premier raté.** Au réveil, le service
   worker sondait la base et renouvelait sa session AVANT de répondre (plusieurs
   secondes quand Supabase traîne). ⇒ L'app attend 6 s, relance à 3 s, et seul
   le **deuxième** raté d'affilée vaut « muette » ; un `ready` relance la
   vérification. L'extension 5.160 répond **sans réseau** (`authEtatRapide`,
   `loginDe` servi périmé et rafraîchi en fond, cloisonnement rangé) — moins de
   300 ms même si tout le réseau pend (`audit-pont-session.cjs`).
3. ⚠️⚠️ **L'APP ET L'EXTENSION PARTAGEAIENT LA MÊME FAMILLE DE JETONS.** L'app
   envoyait SON jeton de renouvellement à chaque changement et à chaque
   `ready`. Avec la rotation de Supabase, celle qui renouvelle en second
   présente un jeton consommé : journaux d'auth de la production le 5 octobre,
   `refresh_token_already_used` puis une rafale de **429** (l'extension
   renouvelait sans « un seul en vol » ni pause). ⇒ L'extension reçoit **SA**
   session : `POST /api/compte?mode=session-extension` fabrique, pour le MÊME
   vendeur, un lien magique côté serveur (aucun email) aussitôt échangé —
   autre `session_id`, autre famille. Prouvé sur un GoTrue v2.197 **local**
   (`audit-session-extension.cjs --local`, jamais la production). L'app ne la
   donne que **quand il faut** (pas de session, session morte, autre compte) ;
   une extension déjà connectée ne reçoit RIEN. L'adresse vient de
   `/auth/v1/user`, jamais de la requête ; identité vérifiée deux fois ;
   `hashed_token`, `email_otp`, `action_link` ne sortent jamais ; frein doux
   6/h par vendeur. ⚠️ Effet de bord mesuré : générer un lien magique invalide
   un lien de réinitialisation de mot de passe encore en attente.
   ⚠️ Le repli d'avant (notre propre session) ne sert plus qu'à **amorcer** une
   extension qui n'a aucune session quand le serveur ne sait pas en fabriquer
   une (404/405/503) — jamais pour remplacer une session morte, c'est
   exactement le cas qui s'entre-tuait.
- Extension 5.160 : renouvellement **un seul en vol** ; refus définitif (400-404
  + code d'auth) ⇒ session marquée `mort`, plus aucune requête tant qu'une
  NOUVELLE session n'arrive ; 429/5xx/réseau ⇒ pause 30 s → 10 min rangée dans
  `chrome.storage.local` (§4.9). `isCloisonne` à **trois états** (il mémorisait
  `false` sur un simple 502 : toutes les captures partaient sans propriétaire
  pour la vie du service worker), même règle que `baseCloisonnee` du serveur.
- ⚠️⚠️ **TROUVÉ AU PASSAGE : « PUBLIER SUR LEBONCOIN » DEPUIS L'APP ÉTAIT REFUSÉ
  DEPUIS LA 5.130.** Le relais des commandes recopiait `cmd, uid, tx, jobId` :
  `id`, `etat`, `limit` et `plan` n'arrivaient **jamais** au service worker
  (« annonce inconnue »). Aucun banc ne passait par le pont — ils parlaient au
  service worker directement. C'est `content.js` (5.80) refait : *un raccord
  qui énumère ne transporte que ce qu'on a pensé à écrire*. Le pont relaie la
  commande entière ; `from`/`action` restent posés par lui. 3 rouges avant.
- Muette ⇒ bouton **« Recharger la page »** ; chaque vente grisée par
  l'extension propose son repli **« sur Vinted ↗ »** (la conversation de la
  vente) — le PDF remonte ensuite par l'email de Vinted. Pas sur une vente
  grisée pour une raison de COMPTE : là le geste est de basculer.
- **L'indicateur demandé par Julien** (« je veux savoir si je peux faire des
  actions ou si c'est de la lecture ») : une pastille dans l'en-tête,
  **« Actions possibles · {compte Vinted} »** / **« Lecture seule »** /
  « Vérification… », et un panneau : extension, compte VRM, compte Vinted
  ouvert dans Chrome, et LE geste qui débloque ; en lecture seule il dit ce qui
  marche quand même (données, colis à retirer, bordereaux déjà reçus). Une
  seule règle (`raisonExtGlobale`) + le cookie Vinted. Elle **remplace** le petit
  onglet « Extension à mettre à jour » (deux voix, §7) ; une extension capable
  de commandes mais pas à jour le dit dans la ligne « Extension ».
  Couleur seulement s'il y a un geste ICI (sur téléphone, la lecture seule est
  normale, le point reste gris).
- Preuves : banc `pont.cjs` **19 rouges** sur le build d'avant (orphelin,
  réponse lente, session, indicateur), tout vert après ;
  `audit-pont-session.cjs` **29 rouges** sur l'extension d'avant, 41 verts ;
  `audit-session-extension.cjs` **29 rouges** sur la route d'avant.
- ⚠️ **VINGT-SEPTIÈME cri au loup** : `audit-bordereau-pdf.cjs` exigeait
  l'orthographe `member/transactions/` près de `genere_sans_pdf` ; le lien passe
  maintenant par une variable. Il suit la variable jusqu'à sa définition — et
  repasse au rouge quand on y retire l'adresse Vinted (prouvé).
- ⚠️ **Le chantier PDF→stockage avait réservé la 5.160** : il passera en **5.165**
  (5.161 = suite de la revue ci-dessous, 5.162 = défauts d'extension mesurés,
  5.163 = la fusion du 8 octobre, 5.164 = « Tout générer » borné, 9 octobre).
- **Revue contradictoire (26 constats, 5 octobre au soir)** — corrigé en 5.161 et
  dans l'app, chacun prouvé rouge sur e50cd28 :
  - ⚠️⚠️ **Une extension < 5.129 passait « muette » au bout de 15 s** (elle ne
    connaît pas « état ») : « recharge la page », éternellement, à quelqu'un qui
    devait METTRE À JOUR. « En retard » passe avant « muette », et un pont trop
    ancien n'est plus questionné (il garde la session d'avant, à défaut).
  - ⚠️⚠️ **La grâce de 1,5 s pouvait faire envoyer une réponse DEUX fois** : une
    erreur d'orphelin rendue pendant que le pont vivant ENVOIE → « échec » →
    il renvoie. Une COMMANDE et un ENVOI attendent l'échéance ; la grâce ne
    vaut que pour une lecture.
  - **Séparation d'avance** d'une extension qui a encore la famille de jetons
    de l'app (une fois par appareil et par compte : `vrm_ext_separee_{uid}` —
    pas une migration de données, au pire une séparation de plus) ; « autre
    compte » tranché par l'onglet au premier plan (deux onglets se la
    renvoyaient) ; rien n'est envoyé si le compte a changé pendant l'attente.
  - **Une paire ne part plus deux fois sur Leboncoin** : avec le relais complet,
    un double clic ouvrait deux dépôts (et Leboncoin publie seul). Verrou par
    paire posé AVANT toute attente + dépôt de moins de 15 min refusé (audit :
    3 dépôts pour 3 clics avant, 1 après).
  - « Pas su » ne vaut plus ✓ (session VRM inconnue, renouvellement en cours,
    cookie Vinted pas lu à temps : `vintedPasSu`, 5.161) ; l'indicateur ne
    promet que les capacités INSTALLÉES ; plus de promesse « le PDF remonte
    avec l'email » (elle dépend de la réception de chaque vendeur).
  - Laissé tel quel, noté : un « Se déconnecter » volontaire dans la fenêtre
    de l'extension est réparé par l'app au battement suivant (c'est la page
    connectée qui décide) — pour la déconnecter, se déconnecter de VRM.



### La route des emails exige sa clé, et le script Gmail ne lit plus la base (4 octobre)
Deux trous mesurés : (1) `EMAIL_INBOUND_SECRET` n'était pas posée — n'importe
qui pouvait envoyer une fausse vente ou un faux bordereau, **rangés comme les
vrais** (prouvé sur le code d'avant : un POST quelconque était écrit en base) ;
(2) le script Gmail lisait la base **directement avec la clé publique** — depuis
le cloisonnement elle ne lit plus rien (RLS rend `[]` sans erreur), donc la date
de départ retombait sur sa valeur de secours et **aucune facture ne pouvait
partir**, en silence.
- `api/email-inbound` a trois modes pour le script, **tous derrière la clé** :
  `?mode=config` (date de départ), `?mode=factures` (factures EN ATTENTE avec un
  email d'acheteur), `?mode=facture-envoyee` (POST, ne vise que
  `email_invoice_*`, relit puis réécrit la ligne ENTIÈRE). Le vendeur est celui
  de l'installation (`VRM_OWNER_UID`). ⚠️ Ces modes rendent des données
  personnelles : **sans clé posée sur le serveur, ils refusent (503)** — jamais
  ouverts par défaut. Lecture ratée ⇒ 503, jamais « aucune facture ».
- La clé se compare en temps constant (`cleValide`). L'arrivée d'un email sans
  clé reste acceptée **tant que la variable n'est pas posée** : sinon les emails
  s'arrêteraient le jour du changement.
- `scripts/gmail-forwarder.gs` ne contient plus aucune clé de base ; `SECRET`
  reste **vide dans le dépôt (public)**, il la colle chez lui.
- **L'ordre des gestes** : il colle le nouveau script avec la clé → la route
  journalise « script Gmail à jour (clé fournie) » → on pose
  `EMAIL_INBOUND_SECRET` sur Vercel et on redéploie. Dans l'autre ordre rien ne
  se perd non plus : un email refusé (401) n'est pas étiqueté, le script le
  renverra.
- `audit-email-cle.cjs` **exécute la route** : 20 contrôles, **18 rouges** sur
  le code d'avant.


### ⚠️⚠️ « TOUT GÉNÉRER » CONTOURNAIT LE PLAFOND PAR VISITE (revue du 9 octobre)
Revue de « Tout générer » (#462), du bordereau de retour (#460) et de l'état de
l'extension (#457) après la fusion du 8 octobre. Chaque défaut REPRODUIT d'abord
(vrai `background.js` dans un `vm`, rendu du build de e6bda5c) :
- ⚠️⚠️ **Un clic « Tout générer (20) » = 20 PUT chez Vinted et les 20 actions de
  l'heure** (jusqu'à 300 requêtes quand les PDF tardent) ; une réponse à un
  acheteur était ensuite refusée une heure. Une visite s'arrête à 6 (§3).
  ⇒ **L'extension juge** : au plus `BORD_MAX_PAR_VISITE` (6) bordereaux commandés
  par l'app par compte et par 5 min (`vrmBordCmds`, refus `lot` avec l'heure de
  la suite), et ces commandes s'arrêtent à 15 actions/h (`RESERVE_GESTES` = 5
  gardées pour répondre/trancher, refus `plafond-bordereaux`). L'admission est
  sérialisée. **L'app** ne lance que ce qu'elle annonce : `BORD_LOT_MAX` = 6 par
  clic (« Générer 6 bordereaux (sur 8) »), égal à la borne de l'extension (§11,
  vérifié). Le total reste 20/h — ne pas le monter.
- **Le refus était jeté** (« 0 lancé · 3 refusés. Chaque colis montre sa
  progression » — rien ne la montrait). Le bilan garde chaque raison, la dit UNE
  fois, s'arrête au premier refus qui vaut pour tout le lot (pause, plafond,
  `lot`, autre compte…), et « chaque ligne suit le sien » n'est écrit que si un
  bordereau est parti.
- **La pause demandée par Vinted se voit avant le clic** : l'état du pont porte
  `pause.jusqua` ; `raisonExtGlobale` rend `pause` (sauf pour publier, qui ne va
  pas chez Vinted) — pastille « Lecture seule », bouton grisé, sans couleur
  (rien à faire). Une extension plus ancienne ne la dit pas : le refus au clic,
  lui, la dit.
- **Base lente ⇒ « refusé » pour un bordereau généré** : la liste des comptes et
  « PDF déjà rangé ? » retenaient l'accusé sans délai. Bornées (4 s / 1,5 s) ;
  comptes illisibles ⇒ refus `lecture` dit (`getStoredAccounts({ouNull:true})`),
  plus « compte introuvable ». Côté app, **pas de réponse ≠ refus** : « je ne
  sais pas, regarde sa ligne », et le bilan passe à « lancé » dès qu'un
  évènement de CE colis arrive (bouton par colis compris).
- **File longue** : un colis en file depuis 120 s était réaccepté (7 actions pour
  4 colis). La file en mémoire fait foi (`BORD_EN_COURS`) ; l'état dit `vivant`
  pour ce qui y est réellement, l'app garde « En file… » tant que c'est vrai
  (`jobEnCours`), et « Tout générer » saute ces colis. Un service worker
  redémarré : plus `vivant`, le clic relance pour de vrai.
- **§7** : la raison d'un « Tout générer » grisé n'est plus écrite sous le bouton
  (le bandeau `RaisonBordereauxGrises` la dit) ; « À mettre à jour en X » n'est
  plus dit là où le pont a mesuré CE navigateur, et ne nomme que ce qui manque à
  la version vue (`capacitesManquantes`, tiré d'`EXT_CAPACITES`) ; « publier sur
  Leboncoin reste possible » seulement si `extSait('publication') === 'ok'`.
- **Achat en litige à renvoyer** (`ACHAT_A_RENVOYER`, une règle) : bloc en tête
  d'Achats sur les onglets du quotidien (lien de retour une fois) et ligne de Ma
  journée qui nomme le compte. Il ne revient pas dans « En route ».
- Preuves : `audit-tout-generer.cjs` (20 contrôles, **11 rouges** sur e6bda5c ;
  la borne app = extension, rouge sous mutation) ; banc `tout-generer.cjs`
  (port 5710, données inventées, deux tailles : **30 rouges** sur le build de
  e6bda5c, 0 après). `audit-statuts.cjs` charge `ACHAT_A_RENVOYER`.
- Extension **5.164.0** (montée à la fusion du 9 octobre), zip régénéré,
  `EXT_ATTENDUE` suivie. Aucune entrée d'`EXT_CAPACITES` : l'app détecte `pause`
  et `vivant` à leur présence, et ne promet rien à une extension qui ne les a pas.


### ⚠️⚠️ REVUE DE LA 5.165 : DIX DÉFAUTS REPRODUITS, DONT UN RELAIS SERVEUR QUE LES SUPPRESSIONS RÉVEILLAIENT (11 octobre, 5.166)
Revue contradictoire de 4a29202 : chaque défaut REPRODUIT d'abord (vrai
`background.js` dans un `vm` à horloge pilotée, app rendue sur données
inventées), corrigé, puis rouge sur 4a29202 et sous mutation.
**Remesuré le 11 octobre** (lecture seule) : `panel_diag_capture.ver` = 5.164.0 ;
**vendeurx_b et vendeurx_e toujours lus le 8 octobre 22:30** (16 annonces « en
ligne ») ; aucune ligne `harvest_*_supprimees` (la 5.165 n'a jamais été
installée) ; `visite_en_pause` 30, `vinted_frein_403` 1, des `ecriture_ratee_*`
qui arrivent pour de vrai (`orders_sold` 18, `inbox` 17, `profile` 12).
1. ⚠️⚠️ **Chaque « maj · annonces » faisait lire Vinted PAR LE SERVEUR.** L'écran
   Annonces et le calcul de la coque relisaient tout à chaque signal (une par
   suppression rangée) ; pour un compte lié SANS ligne moissonnée, ces lectures
   retombaient sur `/api/vinted-proxy` — Vinted lu depuis l'IP de Vercel, au nom
   d'un AUTRE compte : **0 appel avant la 5.165, 24 après 6 suppressions (48
   quand ventes et boîte manquent)**. ⇒ Une relecture sur signal ne lit QUE la
   moisson (`moissonSeule` : pas de ligne ⇒ on garde ce qu'on montrait, jamais
   un faux « 0 »), seulement les comptes signalés ; les signaux se regroupent
   (`regrouperSignaux` : 300 ms pour cueillir une rafale, puis au plus une
   relecture / 5 s, la dernière jamais perdue) ; la coque ne recompte que les
   annonces (ventes et boîte reprises de la dernière lecture complète). Une
   lecture d'ouverture en cours au moment du signal est suivie d'une relecture.
   Banc `signal-annonces.cjs` : **9 rouges** sur 4a29202, 2 mutations rouges.
   ⚠️ Les 7 appels du relais **au chargement** (compte jamais visité) existaient
   avant la 5.165 et restent : seul le signal est corrigé.
2. ⚠️⚠️ **La garde des 5 min était rendue à 60 s sur CHAQUE échec**, durable
   compris : base en panne (522) ou écritures refusées (RLS 403/42501) ⇒ une
   moisson complète par minute de navigation, toutes jetées — **30 moissons
   (240 requêtes Vinted) en 30 min, contre 6 avant la 5.165**. Et l'alarme des
   20 min et le changement de cookie appellent `runActive` SANS la garde.
   ⇒ **Recul de la base** (`vrmReculBase`, `chrome.storage.local`) : une moisson
   ou des ventes dont TOUTES les écritures sont refusées le posent — 1, 5, 10,
   20, 40, 60 min — et il vaut pour `runActive` (toutes les voies) et la visite
   (ventes, moisson, lecteurs). Il tombe dès qu'une ligne de CAPTURE
   (`harvest_{uid}_profile|listings|orders_*|inbox|billing`) est écrite —
   jamais une ligne de diagnostic. Le premier palier (1 min) garde le hoquet.
   ⇒ **Échec passager** (Vinted 401, page qui navigue) : la garde n'est rendue
   qu'UNE fois (`vrmVisiteEchecs`), ensuite les 5 min entières. Mesuré après :
   **0 moisson et 4 requêtes Vinted en 30 min** de panne ou de RLS.
3. ⚠️⚠️ **Le repli par cookie (`activeFetchActiveAccount`) rangeait B sous A** —
   profil, dressing, ventes — s'il changeait de compte en route ; et, B venant
   d'être VIDÉ, le dressing complet et vide de B **effaçait les 61 annonces de
   A** (`dressingCompletFaitFoi`, 5.165), puis la garde passive, trompée par le
   profil de B rangé sous A, refusait le dressing de A. ⇒ Le compte du cookie
   est relu avant CHAQUE rangement (écart ⇒ plus rien, `moisson_compte_change`) ;
   le profil rendu doit être celui qu'on a rangé (`profilIdRange` : connu et
   différent ⇒ rien ; pas su ⇒ `base`, rien) ; même contrôle de profil dans la
   moisson de la page.
4. **§4.2 : un compteur `nItems` illisible valait « on écrit »** — la page 1 du
   dressing (20 sur 61) écrasait la liste complète, avec un `capturedAt`
   rajeuni. `listePlusRiche` a trois états (`null` = pas su ⇒ on n'écrit pas,
   `ignore_partiel_lecture_ratee`) ; la moisson le compte comme un ÉCHEC
   (`lecture-ratee`), pas comme « lu, plus pauvre ».
   ⇒ `audit-moisson-dressing.cjs` : **33 contrôles, 10 rouges** sur 4a29202
   (§9 à §11 : RLS, panne, alarme, 401 répété, trois bascules, compteur
   illisible), et 5 mutations nouvelles rouges (`durable`, `recul`, `cookie`,
   `lecturepassu`, `garde` réécrite). ⚠️ Le banc PILOTE l'horloge du service
   worker (`m.avance(ms)`) : reculer la seule marque de garde ne simulait plus
   le temps dès qu'il existe un recul. §2 juge la MOISSON seule (les ventes
   rapides ont leur propre garde, pré-posée).
5. **§11 : l'écran Annonces datait le dressing par `harvestTs` (repli sur
   `updated_at`, qui ment), les trois autres lecteurs par `capturedAt`** — la
   même ligne rendait deux listes. ⇒ `dateLectureDressing` dans le bloc
   `<supprimees-regle>` des DEUX côtés, utilisée par `fetchHarvestBrut` (filtre
   ET date dite à l'écran), `retirerSupprimeesLignes` (app, extension) et
   `capterPhotosAnnonces`. `audit-supprimees` §7 exécute le VRAI
   `fetchHarvestBrut` et compare la SORTIE des quatre lecteurs sur une ligne
   sans `capturedAt` : 2 rouges sur 4a29202, mutation `datepropre` rouge.
6. **« ✓ Données Vinted à jour » au-dessus de « annonces lues hier »**, sur
   Vinted → Annonces : deux sources, une notion. La coche (âge des VENTES
   captées) dit désormais « Ventes Vinted à jour » et ne s'affiche pas au-dessus
   de la section Annonces ; elle reste sur Ventes (l'autre sens est vérifié).
7. **« a, b, c et 3 autres »** cachait sur quel compte repasser, et 30 min
   nommait ses 7 comptes à chaque ouverture (bruit permanent, §7). ⇒ Tous
   nommés, chacun avec son heure ; seuil **12 h**, ou **vu actif après la
   lecture** (ses ventes rangées plus de 10 min après son dressing : il est
   passé dessus et le dressing n'a pas été relu).
8. **Sur iPhone**, la phrase disait « ouvre vinted.fr … dans Chrome » : sans
   extension ici (`absente` ou `useSansSouris`), elle dit « sur l'ordinateur où
   l'extension VRM est installée ».
9. **« 3 annonces supprimées » pour une carte partie** : les pauses et les
   brouillons supprimés comptaient. `retirerSupprimees` garde les annonces
   retirées (`_vrmRetirees`) ; le compteur ne prend que `isOnlineListing`.
10. **« Une suppression … sort d'ici tout de suite » était fausse** dans un
   onglet Vinted ouvert AVANT la mise à jour (l'ancien `inject.js` y reste :
   mesuré par un relecteur dans Chromium, 0 suppression vue avant le
   rechargement) et à DEUX extensions (l'ancienne patche la page). ⇒ Promise
   seulement si l'extension de ce Chrome le sait ET est seule, avec le geste :
   « recharge d'abord les onglets Vinted ouverts avant la dernière mise à
   jour ». À deux : « tant qu'il en reste deux, une suppression peut ne pas
   être vue ».
   ⇒ Banc `supprimees.cjs` §8 à §13 : **12 rouges** sur le build de 4a29202 ;
   6 mutations (compteur, seuil, promesse, ailleurs, coche, activité).
- `audit-extension-zip` vérifie maintenant le CONTENU : chaque fichier du zip
  octet pour octet celui de la source (le zip de la 5.166 a porté la bonne
  version et un `background.js` périmé entre deux commits — rouge, il le nomme).
- Extension **5.166.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : corrections, rien de neuf n'est promis.
- ⚠️ **Non fait, à savoir** : l'extension ne prévient pas les onglets Vinted
  déjà ouverts à l'installation (réinjecter `inject.js` dans une page qui a
  déjà l'ancien patcherait deux fois) — la phrase de l'app porte le geste.
  **Non mesuré** : la durée réelle d'une panne de RLS chez lui (le recul plafonne
  à 60 min) ; le comportement du recul sur sa vraie base (aucune extension
  ≥ 5.165 n'y a jamais tourné).
- **Geste de Julien** : installer la **5.166** dans UN seul dossier, recharger
  ses onglets Vinted, puis passer une fois sur **vendeurx_b** et **vendeurx_e**.


### ⚠️⚠️ « JE N'AI PLUS LES PHOTOS DE MES PAIRES » — L'AFFICHAGE HORS DE VINTED.FR (11 octobre)
Julien : plus aucune photo dans VRM (Annonces, Ventes, Colis/bordereaux…).
**Mesuré avant de coder** : les données sont intactes (`photo.url` =
`https://images1.vinted.net/t/…/f800/….jpeg?s=…`, captures du jour) et le code
d'affichage n'avait pas changé dans le déploiement. La cause est donc
**extérieure et pas prouvée** : le CDN de Vinted qui refuse l'affichage hors de
son site (CORP, ou anti-hotlink sur le référent), ou un logiciel de protection.
- **Une règle, un composant** (`src/photosVinted.js` + `PhotoVinted`, §11) :
  les **49** `<img>` qui PEUVENT montrer une photo Vinted passent par lui ; toute
  autre adresse reste un `<img>` ordinaire (logos, QR de retrait, carte, photo
  de la pièce). `audit-photos-vinted.cjs` le garde dans le temps : tout `<img>`
  de `src/` est dans `PhotoVinted` ou dans une **liste FERMÉE** de sources qui
  ne peuvent pas être une photo Vinted, chacune avec sa raison — une source
  inconnue est rouge (un `<img src={orderPhoto(o)}>` remis sur Achats le serait).
  Dans l'ordre :
  1. `referrerPolicy="no-referrer"` — une protection par référent s'arrête là
     (banc, scénario D, Chromium en émulation iPhone — pas Safari) ;
  2. si le navigateur refuse quand même, **l'extension** va chercher les octets
     par le pont « photo » (présent depuis très longtemps : **rien à changer
     dans l'extension**). **Mesuré par la relecture avec la vraie extension** :
     la requête de son service worker part sans référent, sans `Origin`, sans
     cookie, et CORP ne s'y applique pas — les octets reviennent → URL objet,
     **uniquement jpeg/png/webp/gif/avif** (un SVG en URL objet ouvert dans un
     onglet s'exécute dans l'origine de l'app : refusé) ;
  3. cache par URL, 300 entrées hors écran (URL objet révoquées à l'éviction),
     **au plus 3 demandes en vol**, la place prise **jusqu'à la vraie réponse**
     (plafond dur 30 s), **aucune demande pour une photo hors écran** ;
  4. sans secours : le pictogramme à la place, **jamais une image cassée**.
     ⚠️ **Plus aucun état n'est « définitif »** (seconde revue, plus bas) :
     `onError()` ne part plus pour une photo Vinted, aucune liste ne la retire
     (`noterImgMorte`) — elle garde sa place avec le pictogramme et revient
     d'elle-même. `onError` ne vaut que pour un `<img>` ordinaire.
- **Un échec n'est pas figé** : un **témoin** (UNE photo perdue à l'écran,
  rechargée sans référent à 20 s puis ×2 jusqu'à 5 min, onglet visible),
  l'événement `online` (tout réessaie, refus de l'extension compris) et une
  photo **remontée plus d'une minute** après son échec. Dès qu'une photo qui
  avait échoué passe, **toutes** réessaient et la cause est remesurée.
- **Délai ≠ refus** (`vmrPhotoIssue`) : `refus` = l'extension a répondu sans
  octets ; `delai` = pas de réponse (« pas su ») → la photo retourne en attente,
  un nouvel essai, jamais « perdue » ; après deux délais on n'insiste plus sans
  signal neuf (remontage, témoin, `online`, retour de l'extension).
  ⚠️ **Un refus n'est pas un verdict non plus** : le pont ne relaie que
  `dataUrl` (un 404, un 503, une coupure arrivent identiques). La photo est
  « perdue » pour l'instant et **redemandée** : par le témoin (à l'extension, une
  photo à l'écran), au remontage après son recul (1, 2, 4 puis 5 min), à
  `online`, au retour de l'extension — et dès qu'une photo refusée revient par
  l'extension, toutes les autres lui sont redemandées.
- **« Pas su » ≠ « non »** : l'extension se manifeste quelques secondes après
  le chargement — pendant 7 s rien n'est déclaré perdu ; quand elle (re)devient
  disponible, ses photos retrouvent leurs essais.
- **UNE phrase, sur la coque** (`PhotosBloquees`), sans couleur d'alerte. QUAND
  parler vit dans `photosVinted.decision()`, jugé sur ce qui est **MONTÉ** (pas
  sur la session) : au moins **3** photos perdues à l'écran · aucune affichée
  **par l'extension** à l'écran (sinon les autres sont des liens morts) · et si
  une photo s'affiche par le navigateur, seulement quand la sonde a mesuré un
  blocage (une photo du cache ne prouve rien) · jamais pendant la mesure.
  `data-photos-bloquees` = la **cause affichée**, qui dit ce qui est mesuré et
  rien de plus : `navigateur` (deux échecs réseau ET l'extension les a
  récupérées : c'est la page qui est refusée, « dans VRM ») · `injoignable`
  (deux échecs réseau, sans plus : « ce navigateur n'arrive pas à les charger
  ici » — une coupure, un filtre ou CORP donnent la même erreur) · `reponse`
  (« peut-être des liens expirés ») · `horsligne` (`navigator.onLine === false`,
  mesuré) · `passu`. `data-photos-geste` : `reseau` (hors ligne : « je réessaie
  dès que le réseau revient », rien d'autre) · `refus` (l'extension a répondu
  sans image : « je lui redemande de temps en temps », jamais « recharge ») ·
  `reponse` (le serveur répond : **aucune promesse que l'extension les
  récupère** — elle rend `{ok:false}` sur un statut d'erreur) · `muette`
  (« recharge cette page ») · `muette-ailleurs` (un bandeau de l'écran dit déjà
  que l'extension ne répond pas : `useVoixExt`, la phrase ne le redit pas, §7) ·
  `telephone` · `chrome`.
  Sur ordinateur, sa boîte réserve la place de l'île d'actions
  (`.vrm-sous-ile`, comme `.vrm-tete-row`) : le geste passait dessous.
- **La mesure, dans SON navigateur** : au premier échec (et après chaque
  reprise), une sonde `fetch(no-cors, no-referrer, sans cookie)`. Réponse
  opaque ⇒ `reponse`. `TypeError` ⇒ **une seconde sonde 8 s plus tard sur une
  AUTRE photo** ; deux `TypeError` ⇒ `bloquee` (= deux échecs réseau espacés).
  Une `TypeError` puis une réponse ⇒ la PREMIÈRE photo est re-sondée : si elle
  répond aussi, **le réseau est revenu** — tout réessaie tout de suite, rien
  n'est conclu (au plus une fois par minute) ; si elle échoue encore, c'est un
  mélange ⇒ `reponse`. Hors ligne ⇒ `horsligne`.
  Remesurer (en changeant d'écran) **ne fait pas disparaître la phrase** : la
  conclusion d'avant reste pendant le premier essai, une erreur de plus après
  `bloquee` (aucune photo revenue depuis, sinon `reprise` l'aurait effacée) la
  confirme sans attendre ; « en cours » (rien affiché) seulement s'il n'y avait
  pas de conclusion, ou si le premier essai la contredit.
  Le bilan attend la conclusion, puis part dans **`app_data.diag_photos`**
  (sa ligne, RLS), au plus toutes les 10 min — **un retour** (une photo qui
  avait échoué s'affiche) le fait réécrire sans attendre, jamais deux fois en
  15 s — en lire-fusionner-réécrire **gardé** (lecture ratée ⇒ rien n'est écrit) :
  `{ at, dernier, parNavigateur: { 'Mac Chrome': {…}, 'iOS Safari': {…} } }`,
  chaque bilan = `{at, ko, ok, secoursOk, secoursKo, retours, delais, temoins,
  redemandes, sonde, sondeVue, enEchec, sansEchec, hote, ext
  (presente|absente|muette), ecran, nav, version}` — des nombres et des mots,
  **jamais une URL, une signature ou un titre**. Une session **sans aucun
  échec** propose un bilan `sansEchec:true`, que l'écriture ne range **que s'il
  remplace un échec rangé par ce navigateur** (sinon aucune écriture : pas une
  ligne de plus à chaque ouverture).
  **Comment le lire** (`select data from app_data where id = 'diag_photos'`) :
  `ok:0, ko>0, sonde:'bloquee', secoursOk>0` ⇒ le navigateur refuse la page (CORP
  de Vinted ou un logiciel de protection) et l'extension contourne ;
  `sonde:'bloquee', secoursOk:0` ⇒ bloqué OU injoignable, indiscernable d'ici ;
  `sonde:'reponse'` ⇒ le serveur répond une erreur (lien périmé, refus) ;
  `retours>0` ⇒ des photos sont revenues après un échec (c'était passager) ;
  `enEchec:0` ⇒ plus rien n'échoue à l'écran au moment du bilan ; `sondeVue` ⇒
  la cause mesurée plus tôt dans la session (une reprise remet `sonde` à zéro) ;
  `sansEchec:true` ⇒ une session où tout s'est affiché a remplacé un échec ;
  `redemandes>0` ⇒ l'extension a été redemandée après un refus ou deux délais ;
  `sonde:'horsligne'` ⇒ l'appareil était hors ligne ;
  `delais>0` ⇒ l'extension a tardé ; `ext:'absente'` sur `iOS …` ⇒ rien ne peut
  aller les chercher sur ce téléphone ; `ok>0` ⇒ elles s'affichent.
- ⚠️⚠️ **UN FAUX CDN SERVI PAR `page.route()` NE PROUVE RIEN** : mesuré, une
  image servie ainsi avec `Cross-Origin-Resource-Policy: same-site` **s'affiche**
  dans le Chromium du banc (l'interception de Playwright passe à côté du contrôle
  CORP). Le banc `photos-vinted.cjs` (ports 5741/5742) sert donc un **vrai
  serveur HTTPS local**, résolu sous `images1.vinted.net`
  (`--host-resolver-rules`), certificat jetable fabriqué à chaque lancement — et
  il VÉRIFIE en tête que CORP bloque.
- `verif_visuel.cjs` et `verif_dark.cjs` coupent désormais `*.vinted.net` en
  entier : leurs fixtures portent de vraies adresses, et la sonde est un `fetch`
  (pas une image) que leur route laissait passer.
- **Non mesuré** : la vraie cause chez lui (c'est `diag_photos` qui la dira) ;
  que SON extension installée réponde au pont « photo » sur sa machine ; le
  poids mémoire réel (300 photos f800 en URL objet : quelques dizaines de Mo au
  pire) ; Safari sur iPhone (aucun secours possible : seul `no-referrer` peut y
  aider, et seulement si la cause est le référent) ; le délai réel d'un service
  worker qui se réveille sur sa machine (le plafond de 30 s est un choix).

#### ⚠️⚠️ Revue du 11 octobre — onze défauts de c02ffcf, reproduits, corrigés
Deux relecteurs adverses, chaque défaut reproduit (vrai CDN HTTPS local, vraie
extension pour la mesure du service worker), puis corrigé :
- ⚠️⚠️ **Un échec PASSAGER devenait définitif pour la session** (réseau qui
  hoquette, PWA qui se réveille) : 36 pictogrammes jusqu'au rechargement, le CDN
  revenu — **219150e réessayait à chaque affichage**. Et la phrase affirmait
  « Ce navigateur **bloque** les photos de Vinted dès qu'elles s'affichent en
  dehors de vinted.fr » sur une connexion coupée, une seule `TypeError` suffisant
  à le dire, gardé dans `diag_photos` pour toute la session. ⇒ témoin, `online`,
  remontage, deux sondes, cause dite telle que mesurée (voir plus haut).
- **Une photo affichée sur Ventes faisait taire la phrase sur Annonces**
  (`okNatif === 0` jugé sur la session). Mesuré dans Chromium : une photo mise
  en cache AVANT que le CDN pose CORP s'affiche encore après — plausible chez lui
  (photos anciennes en cache, annonces republiées les 10-11 octobre non).
- **« Recharge cette page » quand Vinted refuse aussi l'extension** (403 partout) :
  un geste qui ne peut pas marcher, redit après chaque ouverture.
- **Un délai de 8 s valait refus définitif**, et libérait la place côté app
  pendant que le service worker travaillait encore : **6 demandes** chez lui
  (« au plus 3 » ne tenait pas), photos jetées, et « l'extension n'a pas pu les
  récupérer » alors qu'elle les avait rendues.
- **`onError` sur un état réversible** : Ma journée retirait ses photos (6 icônes
  de repli) quand l'extension n'était pas ENCORE là, et ne les rendait pas quand
  elle arrivait (0 demande au pont), alors que Ventes, sur la même page, les
  récupérait.
- **§7 : extension muette, la même cause dite deux fois** sur Ventes (« ne
  répond pas » ×2, « recharge » ×3).
- **Aucun garde-fou contre le retour d'un `<img>` brut** (aucun des 87 audits ne
  regardait les `<img>`, le banc ne rendait que trois écrans).
- **Un seul lien mort, et la phrase disait « l'extension n'a pas pu les
  récupérer non plus : recharge »** à côté de 8 photos qu'elle venait de rendre.
- **La phrase et son geste passaient SOUS l'île d'actions** (1512 px, mesuré mot
  par mot : « VRM est installée : c'est elle qui va les », « recharge cette
  page »).
- **Durcissement** : `evilvinted.net` passait la règle ; un SVG gardait son type
  en URL objet (mesuré : ouvert en onglet, il lit le `localStorage` de l'app).
  Aucune source réelle n'en injecte aujourd'hui. Côté app seulement (l'extension
  n'a pas été touchée : un autre chantier la modifie).
- ⚠️ **Et le premier jet de CETTE correction faisait scintiller la phrase** :
  en changeant d'écran, la cause se remesure sur les photos qui échouent
  maintenant, et la sonde posait « en cours » d'office — la phrase de la coque
  DISPARAISSAIT pendant les 8 s de la seconde sonde, puis revenait identique, à
  chaque écran (vu au banc, scénario U : 0 phrase sur Annonces 5,5 s après le
  changement). Corrigé comme dit plus haut ; mutations `scintille` (audit et
  banc U) et `cause-perimee` (audit : une cause contredite ne reste pas
  affichée pendant qu'on remesure) rouges.
- **Preuves** (méthode §6.1 : le banc et l'audit FINAUX copiés dans l'arbre de
  c02ffcf et lancés depuis lui) : banc `photos-vinted.cjs` — **130 contrôles**
  (A étendu à Ma journée et Achats ; G lien mort isolé ; H CDN injoignable puis
  revenu, aux deux tailles ; M ventes passent/annonces bloquées, aux deux
  tailles ; R tout refusé ; L extension à 9 s ; J extension arrivée après
  l'ouverture ; U extension muette ; S cause remesurée ; K île mesurée EN HAUT de
  page — dans le premier jet le contrôle tombait après le défilement, donc vert
  par vacuité). **24 rouges sur le build de c02ffcf**, et dix mutations du code
  final, chacune rouge sur son scénario (voir le README des bancs).
  `audit-photos-vinted.cjs` (nouveau) : **33 contrôles**, **14 rouges** sur
  c02ffcf, quinze mutations chacune rouge (`--mutation`). ⚠️ Son contrôle « au
  plus 3 demandes » est VERT sur c02ffcf, et c'est normal : le délai de 8 s qui
  libérait la place vivait dans `vmrPhoto` (App.jsx), pas dans la règle — c'est
  le banc L qui le prouve (« max 6 » sur c02ffcf).
  ⚠️ Un premier jet du scénario L ralentissait les photos des annonces 1 à 3 —
  qui ne sont PAS à l'écran (tri par date) : vert sur c02ffcf, par vacuité. Il
  ralentit maintenant les trois PREMIÈRES demandées, et vérifie qu'elles l'ont été.

#### ⚠️⚠️ Seconde revue du 11 octobre — sept constats confirmés, cinq défauts distincts
Trois lentilles (écrans, phrase, charge), chaque constat REPRODUIT (vrai CDN HTTPS
local, extension simulée par un aller-retour HORS page comme son service worker)
puis contre-vérifié par deux sceptiques. Les constats que les sceptiques n'ont
pas retenus ne sont PAS corrigés — dont « la phrase redit *ordinateur* sous le
bandeau des bordereaux » (un premier jet de ce correctif l'avait traité ; retiré,
il n'était pas dans la liste confirmée).
- ⚠️⚠️ **UN REFUS PASSAGER DE L'EXTENSION FIGEAIT LA PHOTO POUR LA SESSION**
  (trois constats, une cause ; gravité haute). Le pont (`bridge.js`) ne relaie
  que `dataUrl` : un 503 ou un 429 du CDN, un réseau qui hoquette dans son
  service worker arrivent EXACTEMENT comme un lien mort. c7efee0 posait
  `refus=true` pour de bon : le remontage, le témoin et le retour de
  l'extension ne la lui redemandaient jamais (seul `online` l'effaçait, et un
  hoquet ne passe pas toujours hors ligne) ; Ma journée RETIRAIT les photos de
  sa liste (`estDefinitive` → `onError` → `noterImgMorte`) ; et la phrase
  disait « rien à régler ici, je réessaie » alors qu'un rechargement les
  rendait toutes (mesuré : 15/15). ⇒ **Un refus n'est plus un verdict** :
  - le **témoin** (20 s, puis ×2 jusqu'à 5 min) redemande à l'extension **au
    plus 3 photos à l'écran par passage, les moins redemandées d'abord** — une
    seule par passage, prise dans l'ordre de la page, faisait passer cinq liens
    morts avant le premier refus passager (10 min de pictogrammes) ;
  - dès qu'une photo refusée **revient**, toutes les autres sont redemandées —
    sauf un lien déjà redemandé dans la même vague, qui attend son **recul**
    (1, 2, 4 puis 5 min) : sans cette borne, quinze retours redemandaient quinze
    fois le même lien mort ;
  - le **remontage** après son recul, `online` et le **retour de l'extension**
    la redemandent aussi ;
  - **plus aucun état n'est définitif** : aucune liste ne retire plus une photo
    Vinted (elle garde sa place avec le pictogramme et revient d'elle-même) ;
  - la phrase dit ce que fait la règle : « je lui redemande de temps en temps,
    elles s'afficheront ici dès qu'elle y arrive » — jamais « rien à régler ».
- **« Le serveur répond » promettait que l'extension « va les chercher »**
  (ordinateur) ou « c'est elle qui les récupère » (téléphone). Or `photoBytes`
  rend `{ok:false}` sur tout statut d'erreur : sur un lien mort elle ne fait pas
  mieux. Geste `reponse` : « je réessaie de temps en temps ; si ce sont des
  liens expirés, ils se renouvellent quand l'extension VRM repasse sur tes
  comptes Vinted » — la cause dit « peut-être des liens de photo expirés ».
- **`diag_photos` gardait « bloquée, 0 affichée, 0 revenue » pour un hoquet de
  20 s** : un retour ne déclenchait aucun bilan, et une session où tout
  s'affiche n'écrivait rien. ⇒ un retour réécrit le bilan sans attendre les
  10 min (jamais deux fois en 15 s) ; une session sans échec propose UN bilan
  `sansEchec`, que l'écriture ne range que pour **remplacer** un échec rangé par
  ce navigateur (sinon aucune écriture). Champs ajoutés : `redemandes`,
  `sondeVue`, `enEchec`, `sansEchec` — des nombres et des mots, jamais d'URL.
- **PWA qui se réveille** : une erreur puis une réponse (le réseau revenu entre
  les deux sondes) faisait dire « le serveur répond, mais ses images ne
  s'affichent pas » pendant ~12 s. ⇒ la PREMIÈRE photo est re-sondée : si elle
  répond aussi, le réseau est revenu — tout réessaie, rien n'est conclu (au
  plus une reprise par minute) ; si elle échoue encore, `reponse`.
- **Hors ligne mesuré disait « je n'ai pas pu mesurer pourquoi » et envoyait sur
  l'ordinateur**. ⇒ cause `horsligne` (`navigator.onLine === false`, maintenant
  ou à la sonde), geste `reseau` : « Pas de connexion internet ici pour
  l'instant… Je réessaie dès que le réseau revient. »
- **PREUVES** (méthode §6.1 : l'audit et le banc FINAUX copiés dans l'arbre de
  c7efee0 et lancés depuis lui) :
  - `audit-photos-vinted.cjs` : **50 contrôles**, **15 rouges sur c7efee0** ;
    onze mutations nouvelles, chacune rouge — `refus-definitif` (2),
    `temoin-navigateur` (4), `retour-seul` (3), `retour-sans-borne` (1 : quinze
    retours redemandent quinze fois le lien mort), `refus-colle` (1),
    `temoin-tout` (2 : tout redemander à chaque passage), `temoin-une` (1 : une
    seule photo, dans l'ordre de la page), `bilan-retour` (2),
    `bilan-sans-echec` (2), `reveil` (2), `horsligne-passu` (1) ; les quinze
    d'avant restent rouges.
  - banc `photos-vinted.cjs` : **166 contrôles, tout vert** ; scénarios
    nouveaux T, T390, X, O, E390, W, N, Y (et E, C étendus) : **15 rouges sur le
    build de c7efee0**, chaque scénario « réel » vert (il reproduit bien le
    défaut) — T ×2, T390 ×3 (dont « rien à régler ici »), X ×2 (Ma journée :
    `retirees:5`), O ×2, E et E390 (promesse), W (« reponse/telephone » à 8 s),
    N (« passu/telephone »), Y ×2 (bilan resté « bloquée, 0 revenue »). Dix
    mutations du code final, chacune rouge sur son scénario : `estDefinitive`
    rétabli (X, O : 4) · témoin sans l'extension (T : 4) · cadre non observé
    (T : 4) · texte « rien à régler » (T390) · réveil (W) · hors ligne « pas
    su » (N) · promesse sur `reponse` (E, E390) · bilan sans retour (Y) ·
    session sans échec muette (Y) · bilan « sans échec » écrit d'office (C).
  - tous les `scripts/audit-*.cjs` à 0 (hors `audit-renum-b`) ; bancs voisins
    verts un par un : annonces-carte, ventes-bordereau, messagerie, premierjour
    (48), statuts-colis, enligne (relancé seul : son premier passage est mort
    sur « browser has been closed », disque de la machine plein).
  ⚠️ **Le disque partagé de la machine s'est rempli pendant les preuves** (656 Mo
  libres) : Chromium mourait au milieu d'un banc (« Target page, context or
  browser has been closed ») et les copies des mutations échouaient. Ces rouges
  ne sont PAS des défauts : chaque scénario touché a été relancé seul.
- ⚠️ **Côté extension, à faire dans un chantier extension (pas ici)** : le pont
  ne dit pas POURQUOI il n'a pas d'octets. `bridge.js` (relais `photo`) devrait
  relayer `error` comme le fait déjà `pdfLbc`, et `photoBytes` le **statut**
  numérique : alors un 404/410 (lien mort) pourrait attendre plus longtemps, et
  un 429/5xx/réseau être redemandé plus tôt. Tant que ce n'est pas fait, l'app
  traite tout refus comme « passager, avec recul » — le sens sûr : une photo
  revient, au prix de quelques redemandes bornées sur des liens vraiment morts.
- **Non mesuré** : le rythme réel des refus passagers chez lui ; ce que le CDN
  répond vraiment à son service worker quand la page est refusée (403, 429 ?).


### Le relais du téléphone : agir depuis l'iPhone par l'extension de l'ordinateur (16 octobre, 5.183)
Julien : « quand je suis sur mon téléphone et que l'extension est allumée [sur
mon ordinateur] je veux pouvoir faire des actions ». Avant, sur le téléphone,
`raisonExtGlobale` rendait `telephone` et tout geste était grisé.
- **Le chemin** : le téléphone écrit UNE ligne par commande, `cmd_relais_{id}`
  (`{cmd, args, pour, demandeLe, expire = +10 min, etat:'attente', par:'telephone',
  confirme?}`, au nom du vendeur — RLS) ; l'extension (alarme `vrm-relais` de
  30 s, le minimum de Chrome, et chaque visite sur Vinted) lit
  `id=like.cmd_relais_*&meta->>etat=eq.attente`, **5 au plus**, la PREND par une
  écriture conditionnelle (`PATCH …&meta->>etat=eq.attente`), l'exécute par
  **les mêmes fonctions** qu'un clic sur l'ordinateur (`executerCommande`,
  `executerPourApp`, `publierDepuisApp` — donc `gardeStricte`, 20 actions/h,
  `avecVinted`, la pause) et écrit le résultat dans la ligne. Un bordereau
  accepté avance dans la ligne (`relaisSuivreJob`, branché sur `majCmd`).
- **L'extension revérifie tout** : liste blanche (`bordereau`, `lbcPublier`,
  `exec` par `EXEC_PERMIS` **sans les lectures** ; « Préparer sur eBay » ne se
  relaie pas — le formulaire s'ouvre sur l'ordinateur) ; forme des arguments ;
  propriétaire de la ligne ET `pour` = le propriétaire de SA session ; échéance
  (10 min au plus : expirée ⇒ refusée, jamais exécutée en retard) ; annulée ⇒
  jamais prise ; **une seule fois** (`vrmRelaisVus` dans `chrome.storage.local`,
  noté AVANT d'agir — un service worker redémarré ne rejoue pas). Accepter une
  offre exige `confirme` dans la ligne (l'entrée `confirmer: true`
  d'`EXEC_PERMIS`) : le téléphone ne l'envoie qu'après sa confirmation (§3).
- **Sans session VRM, la relève ne fait RIEN** — pas même une lecture de notre
  base (le stockage local d'abord).
- **Le signe de vie** `relais_ext` (`atMs, ver, code, vUid, vLogin,
  pauseJusqua`, des scalaires lus par `meta->>`), au plus une écriture par
  minute. Le téléphone le relit toutes les 30 s (visible, sans souris, sans
  extension ici, session ouverte) : **vivant** (< 3 min et version ≥
  `EXT_CAPACITES.relais`) · **éteint** (« pas donné signe de vie depuis X —
  ouvre Chrome ») · **en retard** · **pas su** (lecture ratée : aucune promesse).
  ⚠️ L'âge se compare à l'horloge du TÉLÉPHONE : une horloge d'ordinateur très
  décalée le ferait dire éteint (le sens sûr).
- **Côté app, aucun écran ne change de règle** : `vmrCmd` / `vmrExec` passent
  par le relais quand il est vivant (`relaisCmd`, `relaisExec`) et rendent la
  MÊME forme que le pont ; `raisonExtGlobale(sansSouris)` rend `null` sur relais
  vivant ; `useExtVivante().etat` devient `etatAgissant()` (le compte Vinted
  ouvert sur l'ordinateur) — `BoutonBordereau`, « Tout générer »,
  `BoutonPublier`, la messagerie et la pastille suivent tout seuls (§11). Le
  compte de la vente ≠ celui de l'ordinateur ⇒ grisé AVANT le clic.
- **Jamais « fait » avant l'extension** : `relais-attente` (« Envoyé à ton
  ordinateur… »), `relais-pris` (« En cours sur ton ordinateur… »), puis
  l'étape écrite par elle. Pas prise en 2 min ⇒ annulée par une écriture
  conditionnelle (prise entre-temps ⇒ rien n'est touché) et dit ; prise sans
  résultat après 6 min ⇒ « je ne sais pas si elle est partie ».
- **Une phrase, une fois** (§7) : « via ton ordinateur (compte Vinted ouvert :
  X) » au-dessus de la liste (`LigneRelais`) et dans le fil de la messagerie ;
  sur chaque bouton, en titre. Pastille : « Actions via ton ordinateur ·
  {compte} » (sur le téléphone, l'en-tête n'affiche que l'icône ⓘ : le libellé
  est dans `aria-label`, le panneau le détaille).
- Preuves : `audit-relais.cjs` (le vrai `background.js` dans `_fond-vm`) **27
  contrôles**, **14 rouges** sur b8d11f2 et **7 mutations sur 7** rouges (vus,
  échéance, propriétaire, confirmation, prise conditionnelle, session, liste
  blanche) ; banc `relais-telephone.cjs` (port 4941, 390 px tactile + 1512 px)
  **41 contrôles**, **28 rouges** sur le build de b8d11f2, et rouge sous deux
  mutations de l'app (âge ignoré ⇒ 4 ; « fait » avant l'extension ⇒ 7).
- ⚠️ **Non mesuré** : le `PATCH` conditionnel sur `meta->>etat` contre la vraie
  PostgREST (grammaire documentée, jamais appelé ici, §2.3) ; le délai réel de
  l'alarme de 30 s dans son Chrome ; plusieurs ordinateurs relais à la fois (le
  signe de vie est celui du DERNIER ; la prise conditionnelle empêche une double
  exécution, mais l'autre ordinateur peut refuser « autre compte »).


### L'extension n'écrit jamais la ligne `main`
Elle écrit dans ses **lignes dédiées** (`panel_bords_done`, `panel_buyprices`,
`panel_accounts_off`, `panel_colis_relais`, …) en lecture-fusion-écriture.
L'app les lit en source supplémentaire, jamais l'inverse.


### ⚠️⚠️ ET LE REPLI « UN SEUL VENDEUR » N'EST VRAI QUE TANT QU'IL EST SEUL
`resoudreProprietaire` (api/_lib/proprietaire-email.js) décide dans quelle
boutique atterrit un bordereau. Son étape 3 dit : « installation à un seul
vendeur, tout lui appartient » (`VRM_OWNER_UID`). C'était juste — **tant que
Julien est seul**. Le jour où l'app accueille quelqu'un d'autre, un email arrivé
sur une adresse que le NOUVEAU vendeur n'a pas encore déclarée partirait chez le
propriétaire de l'installation : **son bordereau, son code de retrait, sa vente,
dans la boutique d'un autre** — et ça ne se voit pas, celui qui l'attendait ne
saura jamais qu'il a existé. C'est le fichier lui-même qui l'écrit : « perdre un
email est réparable ; le donner au mauvais vendeur ne l'est pas. »
⇒ Le repli s'éteint **dès que le registre déclare un propriétaire AUTRE que
celui de l'installation** — il y a alors démonstrablement plus d'un vendeur.
⚠️ **Et il ne s'éteint PAS avant** : registre vide, ou ne portant que ses
propres adresses, rien ne change. C'est l'**incident du 16 au 22 août** (593
emails en quarantaine, zéro traité, ses codes de retrait perdus) qu'on ne refait
pas — *une nouveauté ne doit pas éteindre ce qui marchait*.
⚠️ **Le fichier annonçait « fonction PURE, donc testable exhaustivement »… et
RIEN ne l'exécutait.** C'est §4.10 mot pour mot, sur la règle qui répartit les
emails entre vendeurs. `scripts/audit-proprietaire-email.cjs` : **16 contrôles,
2 rouges** sur le code d'avant. Il vérifie aussi ce qui ne doit **jamais**
décider — un email dont l'expéditeur, le sujet ET le corps nomment un autre
vendeur reste chez le bon.


### La cloche retirée, « Sécurité des données » une fois (17 octobre)
- Le panneau « 🔔 Notifications » et `notifOpen` étaient morts (`setNotifOpen(true)` nulle part) : retirés. `notifItems` reste (Ma journée, tableau de bord, Collectif). 26 `tab===` avant et après ; retrait (4 KO identiques sur l'avant, donnée datée), premierjour, journee-premium, demarrage verts.
- Sous-écran « Sécurité des données » (téléphone) : le titre du panneau se tait (`.vrm-titre-panneau`, CSS), le verdict reste. `reglages-premium.cjs` compte le titre de CHAQUE sous-écran (hors bouton : « Fermer mon compte » s'ouvre en deux temps, exprès) : rouge sur l'avant (2 fois), vert après.


### Le bouton « retour » revient à l'écran d'avant, et Orion (18 octobre)
- ⚠️ **Aucun changement d'écran n'entrait dans l'historique** : le geste
  « retour » d'Android, le balayage de bord sur iPhone ou ← sur ordinateur
  QUITTAIENT VRM (mesuré : `about:blank`). Chaque écran ET chaque section d'une
  plateforme devient une entrée (`pushState`, adresse inchangée — `?tab=` reste
  à `goto`), un retour rejoue écran + section sans nouvelle entrée, l'entrée
  d'origine vaut Ma journée, un changement d'onglet = UNE entrée (pose différée
  d'un tour : la section suit l'onglet). `scrollRestoration = 'manual'` : la
  position reste à `MemoireDefilement`. Les deux `replaceState({})` gardent
  désormais l'état. Banc `retour-historique.cjs` (aucune fixture, 390/1512) :
  **10 rouges sur le build d'avant**, 0 après.
- **« Retour » ferme d'abord la feuille ouverte** (`<FermeAuRetour fermer={…}/>`,
  posé dans 33 feuilles : voile + panneau, recherche, photo agrandie, fil de
  conversation, lot de bordereaux…). La feuille ajoute UNE entrée (même écran :
  la coque n'y voit rien) ; fermée autrement (×, voile, Échap), son entrée part
  par `history.back()` — ou est REMPLACÉE par le nouvel écran si la fermeture a
  changé d'écran (sinon le retour défairait la navigation) ; la coque attend ce
  retour avant d'empiler (`__vrmRetourFeuille`). Une feuille qui refuse de se
  fermer (envoi en cours) retrouve son entrée. **Toute nouvelle feuille plein
  écran doit le porter.** Banc `retour-historique.cjs` : 3 rouges sur le build
  d'avant. ⚠️ Un `goto` lancé dans la même milliseconde qu'une fermeture est
  défait par ce retour (vu au banc `revendeurs`, qui attend désormais 400 ms) :
  aucun chemin humain ne le fait.
- **Orion (Kagi, Mac et iPhone)** installe les extensions des boutiques Chrome
  et Firefox — le seul navigateur d'iPhone qui en accepte. Même agent
  utilisateur que Safari : impossible à reconnaître, donc PROPOSÉ là où l'on
  dirait « Safari ne peut pas » (Safari Mac, iPhone), seulement avec une fiche
  publiée (`boutiqueOrion` : Chrome d'abord, Firefox sinon), et « VRM n'y a pas
  encore été essayé ». Aucun paquet à part. `audit-extension-navigateurs.cjs`
  +2 contrôles. ⚠️ Non mesuré dans un vrai Orion.


### La date d'arrivée de chaque colis à retirer (21 octobre)
Julien : « Améliore les colis, je veux que l'on voie la date à laquelle il est arrivé. »
- **Une règle** (`api/_lib/arrivee-colis.js`, importée par l'app ET `api/email-inbound`, §11) ; une ligne `LigneArrivee` sous le titre de chaque carte d'Achats → À retirer (email, colis vu par Vinted, retirés en attente, jamais retirés) : « Arrivé le 18 oct. · il y a 3 j », neutre ; `data-arrive-le="AAAA-MM-JJ"` (ou `inconnue`) et `data-arrive-sur="oui|borne"`. Elle était cachée dans « Détails du colis » et FAUSSE une fois sur cinq.
- ⚠️⚠️ **Mesuré (lecture seule)** : `email_track_*.receivedAt` est la date du DERNIER email — les rappels (« Le temps file… », « Libère de la place dans la consigne… ») réécrivent la ligne : **6 des 30** colis « disponibles » portaient la date d'un rappel. Email d'arrivée (« … est disponible », « … est arrivé en relais ») ⇒ date sûre ; rappel, « TR : », sujet inconnu ⇒ « **Arrivé au plus tard le** » ; le serveur garde désormais `arriveLe` (premier email d'arrivée, relu sur la ligne d'avant) — les lignes déjà rangées n'en ont pas.
- **Colis vu seulement par Vinted** : aucune date d'arrivée en base (la commande porte la date d'ACHAT, la transaction celle du paiement — mesuré sur ses 3 colis ; leurs conversations ne sont pas rangées). `panel_colis_relais.at` = heure de LECTURE par l'extension ⇒ « au plus tard » ; rien ⇒ « Date d'arrivée inconnue ». Jamais l'heure de capture présentée comme l'arrivée.
- Preuves : banc `colis-arrivee.cjs` (390 tactile + 1512, données inventées) **16 rouges sur le build d'avant**, rouge sous la mutation « rappel daté comme l'arrivée » (4) ; `audit-arrivee-colis.cjs` (la vraie route : « disponible » le 16 puis rappel le 20 ⇒ `arriveLe` le 16) 2 rouges sur l'avant, rouge si la ligne d'avant n'est pas passée.
- Non fait : Colis (à expédier) — rien ne date l'arrivée chez l'acheteur ; l'extension pourrait ranger l'heure du MESSAGE d'arrivée de la conversation (`created_at_ts`) — chantier extension.

### Colis au point relais et rappel de la veille au soir (21 octobre)
Julien : « fait tout » — deux notifications.
- **Colis acheté arrivé au point relais** : la notification existait déjà
  (`api/email-inbound.js`, catégorie **`colis`**, activée par défaut, « 📍 Colis
  à retirer ») avec le lieu et le code (`bodyNotifColis` : `codeNotif` écarte
  « suivant » et tout code sans chiffre ; le QR n'entre jamais dans le texte).
  **Aucune préférence nouvelle** : en créer une seconde pour la même chose serait
  deux règles pour une notion (§11). ⚠️⚠️ **Défaut trouvé et corrigé** : toutes
  les étapes d'un colis partageaient la clé anti-doublon `track-{suivi}` ; Julien
  a activé « Suivi du colis » (`suivi: true`, mesuré le 11 oct.), donc le premier
  « en transit » consommait la clé et **« arrivé au point de retrait » ne sonnait
  jamais**. `cleNotifColis` : « à retirer » a sa clé `relais-{suivi}-code|sans`
  (une fois par n° de suivi, et une seconde seulement si un email plus tardif
  apporte le code qui manquait) ; les autres étapes gardent la clé d'avant à
  l'identique. Ouvre `?tab=cat_achats`. ⚠️ Au déploiement, un colis déjà notifié
  « à retirer » peut re-sonner UNE fois sur un rappel du transporteur (l'ancienne
  clé n'est pas reprise en alias : elle aurait gardé le défaut).
- **Rappel de la veille au soir** : second cron `vercel.json`
  `/api/ship-reminders?moment=soir` à **18:00 UTC** (20 h à Paris l'été, 19 h
  l'hiver ; le plan Hobby décale d'au plus une heure). Même route (12 fonctions),
  même garde `CRON_SECRET`, boucle par vendeur, eBay relu d'abord. « Demain : N
  colis à poster — dont X déjà en retard, Y avec la date limite demain ». N =
  **la règle du widget et du bilan** (`txsAExpedier` : résumé de l'extension ou
  `aExpedier`, cochés « posté » et masqués exclus, eBay par `colisEbay`) ; le
  « dont » lit les dates limites des bordereaux de CES ventes et d'eBay (limite
  aujourd'hui ou avant = en retard demain). Préférence nouvelle **`soir`**
  (« 🌙 Colis de demain »), activée par défaut, la même dans `PUSH_CATS` et
  `PUSH_DEFAUT`. Rien ne part : rien à poster, ventes Vinted illisibles, mémo
  `soir_reminder_dedup` illisible / non écrit (écrit AVANT l'envoi, une fois par
  jour de Paris), préférence coupée, abonnement coupé. eBay illisible ⇒ « au
  moins N », eBay nommé. Le passage du soir n'envoie ni le rappel du matin, ni
  l'URSSAF, ni le bilan. « Avant midi » n'est pas dit : aucune heure limite n'est
  captée (les dates limites sont des jours). ⚠️ **FAUX, corrigé le 22 octobre** :
  204 bordereaux sur 205 portent leur heure dans `dateLimite` — voir « Tes
  colis à l'heure » plus bas.
- Preuves : bancs `colis-relais-push.cjs` (vraie route des emails, 14 contrôles ;
  3 rouges sur le code d'avant ; mutation « clé commune » 3 rouges) et
  `rappel-soir.cjs` (vraie route, deux vendeurs, widget comparé, 17 contrôles ;
  10 rouges sur le code d'avant ; mutations « sans mémo du jour » 2 rouges,
  « eBay illisible dit complet » 1 rouge).
- ⚠️ **Non mesuré** : que Vercel accepte un `path` de cron avec `?moment=soir`
  (documenté, jamais vu passer ici) et le second cron sur ce plan — **si le
  déploiement refuse `vercel.json`, retirer ce cron** (un cron refusé bloque tous
  les déploiements) ; l'heure réelle d'exécution ; aucune notification réelle
  envoyée. Le code de retrait lu par l'extension dans une conversation Vinted
  (`panel_colis_relais`) ne déclenche aucune notification (extension non touchée).


### Revue visuelle de tous les écrans (21 octobre)
Rendu de chaque écran et section (390 tactile clair, 1512 sombre, fixtures), captures regardées. Banc `revue-21oct.cjs` (port 8811 ou `BANC_PORT`, `EXPLORE=dossier` pour les captures) : **21 rouges sur le build d'avant, 0 après**. Corrigé :
- Achats → À retirer : le « i » d'un point relais n'était qu'une lettre nue ⇒ cerclé et centré ; sur une carte sans code, « J'ai retiré » restait seul à gauche ⇒ poussé à droite (`data-pickup-sans-code`).
- Colis : la mention d'urgence (« à poster aujourd'hui ») était ROUGE ⇒ ambre (§7 : le rouge, c'est deux paires sous un même N°), `data-colis-urgence`.
- « Mes transactions », « Ta déclaration URSSAF » se coupaient en fin de ligne, loin de leurs guillemets ⇒ espaces insécables.
- eBay : « l'onglet « Compte eBay » » renvoyait à un onglet qui n'existe pas ⇒ « la section « Compte » » ; la section Compte peignait une bande opaque sous la barre de sections, en sombre ⇒ retirée ; « Actualiser » d'À traiter n'avait pas de titre visible ⇒ « Tâches à traiter ».
- Compta : le lien de saisie des prix d'achat était redit sous le bénéfice net ; le segment « Période » laissait un vide à droite (`plein`) ; la liste vide d'abonnements redisait sa phrase.
- Communauté : « Réessayer » collé au paragraphe ; Comptes liés : « Gérer ce compte » décentré ; Annonces : la ligne de fraîcheur collée à la grille.
- **Laissés** : eBay « Réponse eBay incomplète » et les programmées vides (le banc sert `{pret:true}`) ; Compta à 0,00 € (limite des fixtures, déjà noté le 19 oct.) ; le lien en ligne « Statistiques » de 16 px (lien dans une phrase) ; le champ couleur du Garage ; le logo eBay en sombre (choix de design). `ventes-colis-premium` sort 2 rouges (« somme des prix rendus 0 € ») déjà sur le build d'avant.

---


### Retour → stock : « Retours en cours » dans Colis (21 octobre)
Fonction retenue le 11 octobre. **Mesuré (lecture seule)** : une VENTE en retour
a sa transaction à `status` 440 « Retour initié » ; son `ship_status_title` dit
où en est le colis de retour (vide / « Bordereau envoyé au vendeur » = pas
parti · « colis déposé… » = en route · « Commande livrée ! » = ambigu, peut être
la livraison d'origine) ; la liste des ventes passe ensuite à « Remboursement
effectué » (`failed`), la transaction reste figée à 440. 13 ventes 440 en base,
dont 1 en cours (oct.), 1 figée sur une vente finalisée (pas un retour), le
reste remboursé en août-sept. Aucune donnée de retour dans les conversations
n'a été utilisée.
- **Une règle pure** `src/retoursStock.js` (`retoursEnCours`, `remiseEnStock`) :
  la paire par IDENTITÉ (correction de la vente, sinon transaction → annonce →
  fiche N°), **jamais le titre** ; étapes initié · en route · reçu chez toi ·
  remboursé ; « reçu » n'est JAMAIS déduit (même « Vinted dit livrée ») : c'est
  SON clic (`vinted_retours_recus`, existant) ; non réclamée = la paire revient
  aussi ; remboursé de plus de 45 j et pas noté reçu ⇒ replié, jamais caché.
  Trois états (ventes pas lues · pas su · lu), ce qui manque nommé (états des
  transactions, ventes d'un compte, retours eBay).
- **eBay** : les retours Post-Order (`action: 'retours'`, la route existante),
  lus seulement sur Colis, une fois par 10 min, pour les comptes eBay RELIÉS
  (une ligne `ebay_orders`) ; N° par le SKU de la ligne de commande
  (`numLigneEbay`) ; clos sans remboursement ⇒ rien ne revient. Accepter /
  rembourser reste dans eBay → À traiter.
- **Colis → « Retours en cours »** (`RetoursEnCoursBloc`, `data-retours-encours`,
  `data-retour*`) : N°, étape, compte, lien Vinted/eBay ; « Reçu chez moi ? » ;
  « Remise en stock » (seulement reçu ET relié) : garde le N° ; porté par une
  autre paire PRÉSENTE ⇒ la feuille DEMANDE (« Remettre en stock sans N° » ou
  Annuler, jamais deviné) ; ancien N° (013) ⇒ « numéro neuf à la
  republication ». Rangé dans `vinted_retours_remis` (synchronisé, rattrapé par
  `onCloudReady`, rejoué comme geste) ; la ligne passe « à republier » (lien
  `vinted.fr/items/new`) jusqu'à republication (N° en ligne, annonce rouverte ou
  photo exacte). **Rien d'autre ne change** : ni pool, ni fiche, ni numéros
  présents. Le CA n'est pas touché (le remboursement en sort par les règles
  existantes, §11).
- **Une voix (§7)** : la liste « qui te reviennent » d'Annonces → Conseils est
  remplacée par une ligne qui mène à Colis. La carte « litiges » de Statistiques
  reste (elle compte aussi suspendues et pertes).
- Preuves : `audit-retours-stock.cjs` (vraie règle, 31 contrôles, `--prouve`
  **6/6** : relié par titre, livrée = reçu, conflit ignoré, pas su = vide,
  finalisée gardée, correction ignorée) ; banc `bancs/retours-stock.cjs`
  (`BANC_PORT`, `BANC_DIST`, 390 tactile + 1512, ventes inventées) — rouge sur
  le build d'origin/main (**20 rouges**), vert après, **4 rouges** sur un build « relié par titre ».
- **Non mesuré** : un vrai retour eBay (aucune commande eBay en base) ; le lien
  `ebay.fr/rt/ReturnDetails` ; « Commande livrée » sous 440 n'est jamais lu
  comme reçu (le sens sûr).



### Petits correctifs du 22 octobre : code Chronopost, délai d'email, mentions avant paiement, première visite (7, 8, 15, 16)
- **(7) Le code de retrait Chronopost « …suivant au commerçant : »** — mesuré
  (lecture seule) : l'email « Votre colis VINTED est arrivé en relais Pickup »
  écrit « communiquez le code de retrait suivant au commer&ccedil;ant : NNNNNN »
  (entité HTML non décodée) ; 3 emails Chronopost « arrivé » sur 8 portaient
  leur code. Une règle (`api/_lib/code-retrait-email.js`, `codeRetraitTournure`,
  §11) : les 4-10 chiffres qui suivent la tournure SUR LA MÊME LIGNE, rien d'autre
  (un nombre à la ligne suivante, un suivi de 14 chiffres, « suivant » seul ⇒
  rien). Lue par la route à l'arrivée ET par l'app (`reclassifyTrack`) dans
  l'`extraitCode` d'une ligne déjà rangée : **1 ligne en base** (lue en booléen,
  aucun code publié) affiche son code sans réécriture. `audit-transporteurs.cjs`
  (règle, vraie route, app dans un `vm`) : **10 rouges sur l'avant** ;
  mutations `ligne-suivante`, `sans-regle`, `app-sans-relecture` rouges.
- **(8) « réessaie dans N secondes »** — GoTrue répond 429
  « For security purposes, you can only request this after N seconds. »
  (inscription, mot de passe oublié, renvoi, lien, changement d'adresse).
  `delaiDemandeEmail` le lit, la phrase le dit en français, et le bouton est
  GRISÉ avec le décompte (« Réessaie dans N s », `data-auth-attente`) ; taper
  une autre adresse le libère. Le Site URL et l'expéditeur restent des réglages
  de Julien (non simulés). Banc `attente-email.cjs` (faux GoTrue, horloge
  pilotée, 390 et 1512) : vert ; **24 rouges sur le build d'avant** ; mutation
  « décompte toujours à 0 » ⇒ 16 rouges.
- **(15) Pas de paiement sur des CGV vides** — mesuré : les 10 champs de
  `public/legal/editeur.js` valent `null`, `src/contact.js` est vide, et l'art. 5
  des CGV renvoie à une adresse qui n'existe pas. `api/_lib/mentions-legales.js`
  lit CE fichier (le serveur l'importe ; il reste un simple script pour les
  pages) ; `checkout` refuse tant qu'un champ de `VRM_EDITEUR_OBLIGATOIRES` est
  vide ou que le fichier est illisible (« pas su » = fermé) : **503
  `mentions-legales`, même forme que « prix ≠ CGV »** — phrase générique au
  vendeur, détail dans les journaux et sur la carte du propriétaire
  (`mentionsManquantes`, libellés, au propriétaire seul ; `mentionsCompletes`
  null/true/false pour tous). L'app : la porte et la carte « Mon compte »
  ferment le paiement (`data-raison="mentions"`), le propriétaire lit la liste
  (`data-mentions-manquantes`).
  **Tranché** : la seconde case est une **demande d'accès immédiat** (L221-25),
  pas une renonciation au droit de rétractation (L221-28 1° exige un service
  pleinement exécuté sous 14 jours ; l'art. 5 garde ce droit, au prorata).
  Même composant que la case des CGV (`CaseCgv`, `cases={cgv, acces}`),
  « S'abonner » exige les deux, envoyée (`accesImmediat: true`, exigée par le
  serveur : 400 `acces-immediat`) et datée comme les CGV
  (`acces_immediat_demande_le`). Formulaire type (annexe R221-1) :
  `public/legal/retractation.html`, lié depuis l'art. 5 des CGV et la case ;
  CGV mises à jour au 22 octobre (`CGV_VERSION = '2026-10-22'`). Aucune mention
  inventée : « à compléter ». Preuves : `audit-mentions-paiement.cjs`
  (16 contrôles, **14 rouges sur l'avant**, 6 mutations rouges : porte retirée,
  détail au vendeur, pas su ouvert, case ignorée, liste à tous, métadonnée
  absente) ; `audit-abonnement` et `audit-lancement` remplissent les mentions
  (valeurs inventées) et envoient la case ; banc `abonnement.cjs` 100 verts
  (deux cases, porte, mentions vides, propriétaire).
- **(16) Le premier passage d'un nouvel inscrit n'a rien rangé — diagnostic**
  (lecture seule, aucune donnée de ce vendeur dans le dépôt) : son onglet
  Vinted était ouvert AVANT la liaison. La visite est sortie sur
  `visite_sans_session` (sans garde, voulu), la capture passive du profil a été
  refusée (`ecriture_ratee_harvest_profile_sans_session` ×2) et le dressing
  passif ignoré (`ignore_dressing_profil_pas_lu` ×2). Achats et messages sont
  arrivés 2 s après la liaison (capture passive) ; profil et annonces ont
  attendu l'alarme des 20 minutes (`runActive`). 0 vente : pas de
  `orders_sold`, normal. Aucun recul de base ni pause Vinted dans ses
  compteurs ; l'« heure de vide » lue d'abord venait d'`updated_at` (§4.3).
  **Corrigé (extension, version NON montée — à l'intégration)** :
  `visiteApresSession` — une session NEUVE pour la capture (aucune, morte, autre
  compte VRM ; liaison adressée ou mot de passe) relance `visiteVinted` sur
  l'onglet Vinted déjà ouvert, avec TOUS ses garde-fous (compte ignoré, pause,
  recul, garde des 5 min, file, budgets) ; la même session vivante renvoyée,
  ou aucun onglet Vinted ⇒ rien. `audit-liaison-visite.cjs` (vrai
  `background.js`) : 10 contrôles, **5 rouges sur l'avant** ; mutations
  `sans-appel`, `toujours`, `sans-onglet`, `contourne-gardes` rouges.
- **Revue du 23 octobre (nuit) — deux défauts reproduits, corrigés.**
  1. ⚠️ **Mentions ILLISIBLES (« pas su ») : le serveur refusait le paiement (503),
     la porte et la carte « Mon compte » proposaient quand même les deux cases et
     « S'abonner »** (reproduit avec un `editeur.js` rempli à la main d'une
     apostrophe dans une chaîne entre apostrophes : `nom: 'Julien d'Exemple'` ⇒
     le fichier ne se charge plus, `mentionsCompletes: null`). C'est le défaut de
     la revue du 11 octobre refait sur « pas su ». ⇒ L'app traite `null` (et
     absent) comme le serveur : FERMÉ (`mentionsCompletes !== true`, porte et
     carte, `data-raison="mentions"`). ≠ `prixConforme: null` (Stripe muet,
     passager, le serveur relit au clic) : un fichier illisible le reste.
     Le propriétaire lit l'erreur MESURÉE (`mentionsErreur`, à lui seul :
     « Unexpected identifier 'Exemple' ») et la cause la plus courante
     (l'apostrophe, avec le geste : des guillemets droits) ; `lireMentions` rend
     `{erreur}` au lieu de `null` (`mentionsManquantes` rend toujours `null` ⇒
     fermé). Banc `abonnement.cjs` (la forme du serveur : `mentionsCompletes`
     toujours présent dans `base`) : **7 rouges sur le build de 39a9042**, 109
     verts après ; mutation « `=== false` » ⇒ 6 rouges.
     `audit-mentions-paiement.cjs` : + un `editeur.js` à apostrophe dans une
     copie (fermé, vendeur sans l'erreur, propriétaire avec) — 1 rouge sur
     39a9042 (l'erreur au propriétaire est neuve), mutations `erreur-a-tous`,
     `sans-cause`, `passu-ouvert` rouges.
  2. **§7 : le compte à rebours s'écrivait deux fois** (« … dans 57 secondes »
     au-dessus de « Réessaie dans 57 s »). Là où un bouton grisé porte le
     décompte (inscription, mot de passe oublié, « Renvoyer » d'un compte pas
     confirmé, fenêtre « Changer mon email »), la phrase dit la cause SANS chiffre
     (`TEXTE_DELAI_EMAIL_BOUTON`) ; ailleurs (aucun bouton ne le porte) elle
     garde le nombre. Banc `attente-email.cjs` : contrôle qui COMPTE les nombres
     de secondes à l'écran (1, jamais 2) + scénario D « Changer mon email »
     (session de banc, `PUT /user` refusé) ; **12 rouges sur le build de
     39a9042**, vert après ; mutation « phrase avec chiffre » ⇒ 8 rouges.
     ⚠️ Son `pause(ms)` valait 0 ms (`pause(_pg, ms)` appelée à un argument) :
     corrigé ; il charge maintenant `_porte-banc.cjs`.
- **Non mesuré** : la vraie réponse de GoTrue au rendu (le texte vient de son
  code) ; Stripe réel ; la page de rétractation relue par un juriste ; la
  visite relancée dans un vrai Chrome ; que Vercel embarque bien
  `public/legal/editeur.js` dans la fonction (import dynamique au chemin
  littéral : sinon `mentionsErreur` le dira au propriétaire). `audit-extension-zip` est rouge tant que
  la version n'est pas montée et le zip refait (à l'intégration).
- **Gestes de Julien** : remplir `public/legal/editeur.js` (les 10 champs, dont
  le médiateur) ET `src/contact.js` — tant qu'ils sont vides, personne ne peut
  payer ; faire relire CGV et formulaire par un juriste ; régler le Site URL et
  le SMTP dans Supabase (inchangé).

#### Revue du chantier CSP (22 octobre, soir) — cinq défauts reproduits, cinq corrigés
Chacun REPRODUIT d'abord sur cab152a (copie `git archive`, contrôles lancés
depuis elle, §6.1), corrigé à la racine, rouge avant, vert après, rouge sous
mutation. Extension non touchée.
- ⚠️⚠️ **Reçu d'achat : « Imprimer » et « Fermer » ne faisaient plus rien dès que
  l'onglet de VRM s'était rechargé** (régression du chantier : ses gestes étaient
  branchés DEPUIS l'onglet de VRM, et un écouteur meurt avec l'onglet qui l'a
  posé — or l'app se recharge toute seule : version vérifiée chaque minute,
  nouveau service worker après chaque déploiement). ⇒ La fenêtre charge
  `public/recu-boutons.js` (même origine, permis par `script-src 'self'`) qui
  branche les deux gestes et pose `__vrmRecuBoutons` ; les écouteurs posés par
  l'onglet de VRM ne restent qu'en SECOURS (si le fichier n'a pas pu se charger),
  gardés par ce drapeau : jamais deux impressions.
  ⚠️ **Piège de banc mesuré** : l'interception de Playwright (`ctx.route`) laisse
  en suspens la requête d'un script chargé par une fenêtre `about:blank` —
  jamais partie, alors qu'elle part sans interception. Le reçu se juge donc dans
  un contexte SANS route (ouvreur : `/legal/cgv.html`, même politique).
- **Les QR Vinted Go (http, 15 sur 15 dans sa base) faisaient signaler une
  violation à chaque affichage d'Achats** (le critère des 7 jours était
  inatteignable) **et n'entraient JAMAIS dans la réserve hors ligne**
  (`rechaufferQr` et le service worker ne prennent que https — pré-existant,
  déjà sur main). Mesuré (lecture seule) : `qrUrl` http = p.vintedgo.com ×15
  seulement, tous les autres hôtes en https ; aucune adresse
  `https://p.vintedgo.com` nulle part en base. ⇒ **Une règle dans `qrImage`**
  (`qrEnHttps`, §11 : tous les lecteurs du QR passent par elle) : un QR hébergé
  en `http://` est rendu en `https://` — ce que le navigateur fait déjà de
  lui-même sur vrm.center (mesuré par la revue dans Chromium : la demande part
  vers https). ⚠️ **Non mesuré** (aucun appel à Vinted d'ici) : que
  p.vintedgo.com réponde en https — c'est l'adresse que Chrome lui demande déjà.
- **Le journal des violations ne voyait ni le reçu ni la facture**, et ne disait
  pas quel écran avait parlé (`ecran` vide : l'app retire `?tab=` de l'adresse).
  ⇒ `ecouterViolationsCspDans(doc, …)` (src/plantages.js) écoute aussi le
  document des fenêtres que l'app ouvre (`ecouterFenetreCsp`, après
  `w.document.open()` — `open()` efface les écouteurs posés avant — et avant
  d'écrire), `ecran` = `fenetre:recu` / `fenetre:facture` ; l'écran de la page
  se lit dans `history.state.vrmTab` (main.jsx, `ecranCourant`). Les workers,
  le service worker et l'onglet du bordereau PDF restent invisibles d'une page :
  le critère de bascule est réécrit en deux moitiés (ci-dessus).
- **Le service worker rangeait toute adresse ouverte par un lien vers
  `/hl-qr?u=…`** (n'importe quel site, sans limite) dans le stockage de
  vrm.center. ⇒ Une navigation vers `/hl-qr` répond 404 sans rien demander ni
  ranger ; le service worker ne va chercher que pour une image ou pour
  `rechaufferQr` (en-tête `x-vrm-hl-qr: 1`) ; la réserve garde au plus `QR_MAX`
  (60) entrées, les plus anciennes partent d'abord.
- **Preuves** (§6.1, arbre `git archive cab152a`, build refait là, scripts
  copiés dedans) : `audit-csp.cjs` **10 rouges** sur l'avant (section « revue du
  22 oct. »), 0 après ; `csp.cjs` **17 rouges** sur le build de cab152a (aux deux tailles : la violation `img-src ← http://p.vintedgo.com` sur Achats, le QR demandé en http, `ecran` vide, « Imprimer »/« Fermer » muets après rechargement, rien au journal pour le reçu ni la facture ; puis le QR Vinted Go hors de la réserve, 3 pages tierces rangées par 3 navigations, aucune borne), 0 après ; `hors-ligne.cjs` (un colis Vinted Go en http ajouté à ses données) **8 rouges** sur l'avant (le QR gardé vide dans la photo, jamais en réserve, absent hors ligne — aux deux tailles), 0 après.
  Mutations (deux builds mutés, `ECRANS=cat_achats`), chacune rouge sur SON contrôle : script du reçu retiré ⇒ « Imprimer »/« Fermer » muets après rechargement (4) · journal non posé sur le reçu ⇒ rien au journal (2, la facture reste verte) · `qrEnHttps` neutralisé ⇒ violation + QR en http + hors réserve (5) · garde de navigation retirée ⇒ pages tierces rangées (1) · écran lu dans l'adresse ⇒ `ecran` vide (2) · secours non gardé ⇒ « print() appelé 2 fois » (2) · borne retirée ⇒ 67 entrées pour 60 (1).
- Après : `csp.cjs` complet **128 verts, 0 rouge** ; en vigueur
  (`BANC_CSP_EN_VIGUEUR=1`, `ECRANS=journee,cat_achats`) vert — le script du
  reçu passe sous `script-src 'self'` ; `hors-ligne.cjs` vert ; `sw-cache.cjs`
  vert ; les **143 audits** verts.
- **Non mesuré** : un vrai Safari iOS (la fenêtre du reçu et son script, le
  journal dans la fenêtre) ; que p.vintedgo.com réponde en https (voir plus
  haut) ; la vraie production (aucun déploiement d'ici).

**Revue du 23 octobre — quatre défauts reproduits sur 5f6943d, corrigés** (même branche, extension toujours non montée) :
- ⚠️⚠️ **Un message « fiche » se FORGEAIT.** `content.js` relaie tout message
  étiqueté de la page : n'importe quel script de vinted.fr postait `{kind:'fiche',
  itemId: <n'importe laquelle de ses annonces>}` SANS aucune requête chez Vinted,
  le texte remplaçait la description rangée et partait dans les files Leboncoin et
  eBay, publié sous son nom (reproduit : « Paye-moi hors plateforme… » dans la file).
  Le rapport du chantier disait « au pire une de ses annonces jusqu'à sa prochaine
  modification » : c'était sous-estimé. ⇒ `ficheDeLaPage` juge l'ONGLET émetteur
  (`sender`, posé par le navigateur) : une modification n'est rangée que de l'onglet
  qui montre CETTE annonce (`/items/{id}/edit` ou `/items/{id}`) ou qui l'a ouverte
  en édition il y a moins de 30 min (`vrmOngletsAnnonces`, noté par
  `tabs.onUpdated` : la page peut changer d'adresse juste après l'enregistrement) ;
  une publication, que de l'onglet dont la réservation de numéro vient d'être liée
  à CETTE annonce (`vrmOngletsPublications`, posé par `noterPublication`) ; sans
  provenance, rien. ⚠️ **Reste, dit tel quel** : un script de la page peut changer
  l'adresse de SON onglet (`history.pushState`) vers `/items/{X}/edit` puis forger
  la fiche de X — la falsification vaut pour l'annonce que montre l'onglet, plus
  pour toutes ses annonces de n'importe quelle page ; et un tel script peut de toute
  façon modifier l'annonce chez Vinted lui-même, avec sa session.
- **La fiche ignorait « Non, ignorer ce compte »** et les comptes supprimés
  définitivement : `noterFicheVinted` passe maintenant par `compteNonCapte` (la
  porte des cinq autres captures, 5.191) ; cookie illisible ⇒ on capte, comme elles.
- **Vinted lent ⇒ la même annonce partait plusieurs fois d'affilée** (4 tours
  d'alarme pendant qu'une page tarde : `800@0s, 800@240s ×3`). `tickPhotos` est
  SÉRIALISÉ (promesse en vol + verrou daté `vrmPhotosTour` de 3 min dans
  `chrome.storage.local`, qui survit à un redémarrage du service worker) ; le mémo
  de l'annonce est enregistré AVANT la requête (`majMemoPhotos`, clé par clé sur la
  valeur relue) ; l'écart de 45 s se compte depuis la RÉPONSE ; et `vintedGetHtml`
  est borné à 30 s (`AbortController`) — sans ça une page muette tenait la file
  Vinted entière (bordereaux, réponses, ventes derrière elle).
- **« Les photos étaient la SEULE cause des pauses » était faux** (commentaire et
  ce dossier) : 23 des 27 (tous les 429) ; 4 sont des 403 ailleurs. Corrigé.
- **Prouvé** : `audit-fiche-modif.cjs` 35 contrôles — **7 rouges sur 5f6943d**
  (copie `git archive`, audit lancé depuis elle), 0 après, 3 mutations nouvelles
  rouges (onglet ignoré, publication sans réservation, compte refusé ignoré) ;
  `audit-photos-etalees.cjs` 43 contrôles — **7 rouges sur 5f6943d**, 0 après,
  5 mutations nouvelles rouges (tours non sérialisés, verrou retiré, mémo après la
  page, écart depuis le départ, page sans délai). `_fond-vm.cjs` passe le signal
  d'interruption au faux Vinted (non énumérable). Les 70 audits qui exécutent
  l'extension relancés un par un : verts sauf les 2 attendus tant que la version
  n'est pas montée (`audit-extension-zip`, contrôle de version
  d'`audit-preuve-vente`) ; bancs `badge`, `popup`, `session`, `numero-vinted`
  verts. **Non mesuré** : l'adresse exacte de la page de modification de Vinted
  (`/items/{id}/edit` supposée, `/items/edit/{id}` acceptée aussi — jamais vue
  d'ici) et que `sender.tab.url` d'un vrai Chrome la porte au moment du relais
  (une navigation APRÈS l'enregistrement est couverte par `vrmOngletsAnnonces`) :
  une fiche refusée à tort se verra au compteur `fiche_onglet_refuse` de
  `panel_diag_capture` ; la durée réelle d'une page photo chez lui.
  N°18 depuis VRM → Leboncoin → Annonces. La ligne de la N°18 venue de sa marque
  « publiée » part quand sa page profil a été relue APRÈS (sinon elle reste, avec
  le doute dit une fois).


### Colis à retirer fiables : la date limite et le lieu lus, « à vérifier » plutôt qu'« à retirer », un compte inconnu ne cache plus rien (23 octobre)
Julien : « nouveau colis Mondial Relay mais c'est pas mis à jour dans l'app… je veux que ça soit fiable, pour l'instant c'est catastrophique ; il doit prendre en compte si une paire est repartie au vendeur et n'est plus disponible ».
- **Mesuré (lecture seule, copie du 23 oct. dans `scripts/bancs/fx/`, gitignorée)** : le **Mondial Relay du 21 octobre** (TABA'VAP, Vannes) était bien à l'écran — mais dans le DERNIER bloc (~1 729 px à 390), « lieu non indiqué », sans date limite, sans son n° de suivi visible (le seul numéro de l'e-mail et de la notification), sans compte : l'e-mail est arrivé sur l'adresse de vendeurx_i, reliée à VRM seulement le 22. Causes :
  · Mondial Relay écrit « RETRAIT JUSQU'AU 26/10 », **sans l'année** : la route n'en lisait qu'à 4 chiffres — **22 Mondial Relay disponibles sur 22** et 4 Vinted Go sur 4 sans date limite. L'app supposait alors 14 jours ; ce que les transporteurs gardent VRAIMENT, lu dans ses e-mails : Mondial Relay 5 j, Chronopost 4 à 7 j, Vinted Go 6 j. Un colis reparti restait « à retirer » une semaine de plus.
  · « POINT RELAIS® » (le ® en fin de ligne) refusait l'en-tête : lieu vide (TABA'VAP, TERRA CBD) alors que le nom et l'adresse étaient dans les lignes gardées (`extraitLieu`). Sans date ni lieu, son urgence valait l'infini : dernier bloc, toujours.
  · « Information sur votre colis » de Chronopost (« sera disponible dans les prochains jours dans votre Relais Pickup ») était rangé « disponible », avec ce texte pour LIEU, compté et notifié « à retirer » (2 colis pas encore arrivés).
  · Un achat Vinted vu « déposé en point relais » était cru sur une capture de 9 jours (Salomon XT6 de vendeurx_f) ; aucune borne d'âge.
  · Le widget comptait 1 (le résumé de l'extension, sans aucun colis d'e-mail) quand l'app disait 7 ; les rappels du matin et du soir ne parlent pas des colis à retirer ; la cloche est retirée depuis le 17.
  · ⚠️ **PRÉSOMPTION, pas une identité** : ce Mondial Relay et le Chronopost Terra CBD du 22 correspondent sans doute à deux commandes déjà finalisées (même heure, même adresse de réception, même rue). Aucune transaction ne porte ces n° de suivi : VRM ne les relie PAS (§5), ils restent « à retirer » jusqu'à ce qu'il coche.
- **Une règle partagée** `api/_lib/retrait-colis.js` (app, `api/email-inbound`, `api/widget`, §11) : `limiteRetraitDepuisTexte` (avec ou sans année ; sans année : l'année de la réception à Paris, la suivante si la date tombe avant la veille ; acceptée seulement de la veille à +30 j, sinon rien), `lieuDepuisExtrait` (nom · rue qui commence par son numéro · code postal + ville, sinon rien), `etatRetrait` (`a_retirer` · `delai_depasse` : la limite ÉCRITE est passée · `trop_long` : sans limite, plus de `GARDE_MAX_J` = **7 j** au relais — un seuil d'affichage, jamais présenté comme une date), `urgenceTri`, `retirerPublie`. Les entités HTML (« jusqu&rsquo;au ») : `api/_lib/entites-html.js`, une table pour la route et la règle.
- **La route** lit la date limite et le lieu « POINT RELAIS® » ; un « sera disponible » sans code = **en transit** (`annonceArriveeFuture`, plus de notification « à retirer ») ; « retourné à l'expéditeur / repart chez l'expéditeur » = statut **`retour`** (clé `retour-{suivi}` à part, catégorie `colis`, « le transporteur écrit qu'il repart chez l'expéditeur — vérifie le remboursement ») ; la notification dit « à retirer jusqu'au jj/mm » ; aucune adresse de compte reconnue ⇒ l'adresse de réception est gardée (`recuSur`). **Les lignes déjà rangées** : `reclassifyTrack` relit lieu et date dans le texte gardé (`extraitLieu`, `extraitCode`) ; s'il n'y est pas, « Date limite de retrait inconnue — un point relais garde un colis 4 à 7 jours », jamais une date inventée.
- **Achats → À retirer** : ne compte que `a_retirer`. Bloc **« N colis à vérifier — sans doute repartis chez le vendeur »** (délai écrit dépassé, plus de 7 j, ou achat Vinted vu au relais sur une lecture ancienne — son âge dit) : visibles avec code et QR (peut-être encore là), jamais comptés, jamais « perdu », geste « Je l'ai eu ». **« Reparti au vendeur »** seulement par IDENTITÉ : e-mail `retour` du même n° de suivi, ou commande reliée par n° de suivi (`shipment.tracking_code` de la transaction) ou par code de retrait (`panel_colis_relais`) qui dit non réclamée / remboursée / annulée ; finalisée ⇒ le colis sort. Jamais par titre (une commande au même titre ne fait rien — prouvé). **Compte** : celui de la route, sinon l'adresse gardée ↔ e-mail du compte déclaré après coup ; inconnu ⇒ « compte non reconnu » dit UNE fois (et « Relie-la dans Réglages → Comptes liés » quand l'adresse est connue), le colis n'est jamais écarté. **Carte** : n° de suivi, compte, « À retirer jusqu'au 26/10 » ; les blocs se trient sur ce qui reste de la garde (un colis sans date ne passe plus derrière tous). **Fraîcheur** : « Achats relus il y a 9 j sur vendeurx_f et 6 j sur vendeurx_d — … », une fois, neutre (§7).
- **Ma journée** : la tuile « À retirer » = le même nombre qu'Achats (`txSuivisColis` : le même ensemble d'achats relie les e-mails sur les deux écrans — les achats au point relais, plus, seulement s'il y a un colis d'e-mail en attente, ceux achetés depuis trois semaines avant le plus ancien ; une fenêtre fixe de 60 jours faisait lire 455 n° de suivi pour 140 au point relais, banc `vitesse.cjs`), « dernier jour pour retirer », « N colis à vérifier ». **La publication `vrm_colis_retirer`** (désormais synchronisée : le serveur ne la voyait pas) porte `{total, aVerifier, urgents, colis:[[limite, arrivée]], vus, vusTx, at}` ; **le widget** la relit avec la règle (une limite qui passe app fermée sort du compte), ajoute les colis arrivés depuis (e-mail ou achat Vinted relu après `at`, comptes masqués exclus), dit `pickupSource`, `pickupAuMoins`, `pickupAVerifier`, `pickupUrgents` ; sans publication, l'ancien compte (résumé de l'extension), « au moins ».
- **Sur la copie réelle, après** : Achats « 2 colis à retirer · 5 à vérifier » — le Mondial Relay Taba'Vap en tête à 637 px avec son n° et « date limite inconnue » ; Terra CBD « À retirer jusqu'au 29/10 » ; les deux Chronopost « Information » sortis (en transit) ; à vérifier : deux Kusmi Tea (8 et 9 j), la Salomon XT6 (vendeurx_f, « Vinted disait déposé il y a 9 j »), Speed Queen (14 j), un Mondial Relay (15 j) ; « 2 colis : compte non reconnu » ; Ma journée « 2 À retirer » et « 5 colis à vérifier ». Avant : 7 « à retirer ».
- **Preuves** : `audit-retrait-fiable.cjs` (règle, vraie `parseCarrierEmail`, vraie route `email-inbound` qui range limite, lieu et retour, règles de l'app par Babel, vraie route `widget`) **47 contrôles**, **17 rouges sur 634f142** ; `--prouve` **13/13** (limite ignorée, date passée encore « à retirer », année absente, widget sans les nouveaux / qui recompte un rappel / sans Vinted / avec un compte masqué, entités en espace, annonce sans code « à retirer », clé de retour commune, retour sans statut, limite pas relue dans l'extrait, annonce gardée « à retirer » par l'app). Banc `colis-fiables.cjs` (données inventées à la forme mesurée, 390 clair, 390 sombre, 1512, puis l'horloge au 27 oct.) **82 contrôles**, **69 rouges sur le build de 634f142** ; mutations de l'app, chacune rouge : compte vide écarté, rapprochement par titre, date passée encore « à retirer », limite ignorée, Ma journée sans l'index des achats. `audit-retrait.cjs` et `audit-statuts.cjs` suivent la règle (ils lisaient une fenêtre de texte fixe) ; `audit-transporteurs.cjs` donne la règle partagée à `reclassifyTrack` ; `oublies.cjs` lit le bloc « à vérifier » ; `comptes-sans-email.cjs` le trouve par son attribut ; `journee-widgets.cjs` sert un colis au DERNIER jour (compté par l'ancien et le nouveau build : la comparaison « mêmes chiffres qu'avant » reste juste) et juge le délai dépassé à part — section H **6 rouges sur le build de 634f142** ; le faux PostgREST de `widget-colis.cjs` prenait la clé `vinted_accounts_hidden` de `main` pour la table des comptes (§6.3).
- **31 bancs voisins relancés un par un, build d'après contre build de 634f142** (retrait, retrait-lieux, colis-arrivee, colis-relais-push, rappel-soir, a-confirmer, hors-ligne, achats-messages-premium, journee-premium, journee-widgets, statuts-colis, widget-colis, widget-multi, oublies, codes-hors-ligne, retrait-carte, retrait-conv-push, serveur, ship-multi, colis, premierjour, comptes-sans-email, equipe, carte, cartes-vivantes, colis-heure, revue-ecrans, revue-19oct, revue-20oct, revue-21oct, vitesse) : verts, sauf des rouges **identiques sur 634f142** — retrait 12, colis 7, carte 4, revue-19oct 7, revue-20oct 12, revue-21oct 12 (dates des fixtures, écrans hors colis) — et `vitesse` « au plus 13 rendus de Ma journée à 390 px » (médianes 12 à 15 selon la passe, 14 sur 634f142 : le bruit de la machine déjà noté) ; `journee-widgets` est sorti une fois rouge pendant un build concurrent (« OK quitte le mode Modifier »), vert relancé seul (167). Tous les audits verts (151, hors les 5 qui demandent Postgres).
- **Non mesuré** : d'autres formes d'e-mail que celles vues (une date « avant le » d'un autre transporteur sera lue si elle suit le même motif, sinon « inconnue ») ; un relais qui garde plus de 7 j (le colis passe « à vérifier », toujours visible avec son code) ; le script du widget de l'iPhone ne lit pas encore `pickupAVerifier` ; l'extension (`AT_RELAY`) n'est pas touchée — pas de 5.214 ; les rappels du matin et du soir ne parlent toujours pas des colis à retirer (pas demandé).
- **Gestes de Julien** : cocher « J'ai retiré » sur Taba'Vap (Mondial Relay, arrivé le 21) et Terra CBD (Chronopost, arrivé le 22) s'il les a eus — VRM ne peut pas le prouver ; regarder les 5 « à vérifier » (« Je l'ai eu », ou la conversation dit le remboursement) ; repasser sur Vinted connecté sur vendeurx_f et vendeurx_d.

#### Revue du 23 octobre — quinze défauts reproduits, corrigés
Deux relecteurs ont REPRODUIT chaque défaut (vraie route, vraie règle, rendu sur la copie réelle et sur données inventées) ; chacun est corrigé, rouge sur 6b96802 (§6.1, arbre archivé, contrôle lancé depuis lui), vert après, rouge sous mutation.
- ⚠️⚠️ **Un RAPPEL était rangé « reparti »** (régression de 71c6d19) : sans les accents, « ton délai de retrait expire demain » s'écrivait « expiré » ; « Si votre colis n'a pas été retiré dans les délais, il sera retourné » passait la garde (elle ne voyait que « s'il »). Sur la vraie route, un Vinted Go encore à la consigne passait « Reparti chez l'expéditeur », sortait de « à retirer » et faisait sonner « Colis reparti ». ⇒ `api/_lib/etat-colis-email.js` juge le retour PHRASE PAR PHRASE : une phrase qui pose une condition ou une échéance (`CONDITION` : si, s'il, une fois, passé ce délai, au-delà, faute de, sinon, lorsque, dès que…) ne constate rien ; le délai ne compte qu'avec son auxiliaire (« est dépassé », « a expiré ») ; un retour lu dans le SEUL corps d'un e-mail au sujet neutre ne vaut pas si le sujet est un rappel (`SUJET_RAPPEL` : « Rappel », « récupère ton colis », « Libère de la place », « Le temps file ») ou si une phrase dit que le colis attend encore (`ATTEND`). L'autre sens est gardé : « il a été retourné à l'expéditeur », « est en cours de retour » restent des retours.
- **Un e-mail plus ANCIEN traité après un plus récent faisait redescendre un colis disponible** (« Information… sera disponible dans les prochains jours », « en route ») : le script Gmail lit sa boîte du plus récent au plus ancien. ⇒ `conserverRetrait(précédent, nouveau, plusRecent)` : une ligne disponible (code, QR ou vrai lieu) ne redescend jamais en transit / info, un colis reparti ne redevient jamais disponible, SAUF si la date Gmail (`sourceDate` → `emailAt`, gardée sur la ligne, `dateDeLEmail`) PROUVE que l'e-mail est plus récent. L'état gardé garde le sujet qui l'a posé.
- **Sans date limite écrite, la garde est celle du transporteur** (`GARDE_PAR_TRANSPORTEUR`, `gardeDe` : Mondial Relay 5 j, Vinted Go 6 j, Chronopost 4 j — la plus courte mesurée ; autre : 7 j). Le Mondial Relay 38235759 (« RETRAIT JUSQU'AU 26/10 », jamais rangée) restait « à retirer » le 27 et le 28. Au-delà : « à vérifier », toujours visible avec son code.
- **Le jour d'un colis se compte à l'heure de Paris** (`jourDe` par `Intl`, formateur gardé) : sur Vercel (UTC), une arrivée à 00 h 30 à Paris tombait la veille et le widget disait « à vérifier » un jour avant l'app.
- **La date limite parmi plusieurs** : toutes les dates « jusqu'au / avant le » sont relevées ; celle qui suit un mot de retrait l'emporte (« Offre valable jusqu'au 15/11 » au-dessus de « RETRAIT JUSQU'AU 26/10 » donnait le 15/11) ; à défaut, la fenêtre [veille, +30 j] ; deux dates qui se contredisent ⇒ rien. L'année d'avant est essayée (« jusqu'au 31/12 » reçu le 1er janvier).
- ⚠️ **Le widget relit chaque colis de la photo par son IDENTITÉ** (`retirerPublie(pub, …, sorti)`, `sortisDepuisPhoto`) : « e:<n° de suivi> » sort s'il est coché retiré, si une ligne du même n° dit retiré (delivered) ou reparti (retour écrit depuis son arrivée), ou si plus aucune ligne ne le dit disponible ; « v:<compte>:<transaction> » sort si la capture de ce compte, POSTÉRIEURE à la photo, ne le dit plus au point relais. Avant : un colis retiré ou reparti après la dernière ouverture de l'app restait compté jusqu'à sa date limite, présenté comme complet. Ce qu'il n'a pas pu relire (lecture ratée, publication d'avant sans identité) reste compté et le widget dit `pickupPhoto` (« photo du … ») ; `pickupSortis` dit combien sont sortis. Les lignes d'e-mail sont lues UNE fois (`lireSuivisEmail` : disponibles + `in.(delivered,retour)`, scalaires seulement).
- Preuves : `audit-retrait-fiable.cjs` **+5 blocs** — **24 rouges sur 6b96802** ; `--prouve` **29/29** (dont 16 nouvelles : expire au présent, condition ignorée, sujet de rappel ignoré, « attend » ignoré, ordre ignoré, retour ressuscité, date de l'e-mail ignorée, garde unique, jour du processus, première date, année d'avant absente, widget sans identité, retiré ignoré, retour ignoré, relecture Vinted ignorée, photo muette). Le faux PostgREST de l'audit lit `in.(…)`.
- **Côté app (même revue)** :
  - ⚠️⚠️ **Ma journée HORS LIGNE comptait les « à vérifier » dans « à retirer »** et écrivait « hors délai » sur des colis sans date limite (mesuré sur sa copie : en ligne 2, hors ligne 6 « hors délai »). La photo passe en **v2** (`src/journeeHorsLigne.js`) : `retirer` = EXACTEMENT les colis de la tuile en ligne, avec leur date limite LUE ; `aVerifier` à part (ceux qui ont encore un code ou un QR, e-mail OU Vinted), avec leur raison (`delai_depasse` + la date, `trop_long` + la garde du transporteur), `nAVerifier` = tous. Une photo v1 est relue convertie (ses « hors délai » sortent de « à retirer »). Sur sa copie après : 2 et 2.
  - ⚠️ **Les e-mails de suivi illisibles faisaient disparaître les colis en silence** : « À retirer 1 » (les seuls colis Vinted), « aucun email de suivi reçu ». Trois états (`tracking === null` pas lu · `trackingKO` dernière lecture ratée, la liste d'avant gardée) : Achats dit la panne UNE fois avec « Réessayer » (`data-suivis-ko`, 44 px), l'onglet « À retirer » et la tuile de Ma journée disent « — » (titre : pourquoi), la réception des e-mails se tait. Et **pendant la lecture** (défaut 12) : la tuile dit « — » et la ligne « à vérifier » attend — plus de total partiel qui change sous ses yeux ; « Tout est à jour » exige les e-mails lus.
  - **La publication relue par le widget porte l'identité et le transporteur** de chaque colis (`[limite, arrivée, transporteur, e:<suivi> | v:<compte>:<tx> | k:<clé>]`) — jamais un code ni un lieu. Les textes « à vérifier » disent la garde de SON transporteur (« plus de 6 jours » pour Vinted Go), plus « 7 jours » pour tous (Achats, Ma journée, équipe, hors ligne).
  - **Un « disponible » sans code, lieu ni QR lus mais avec son n° de suivi est montré** (il était jeté tant qu'il était récent, sa notification « arrivé » partie) : « Code pas lu — ouvre l'e-mail du transporteur », « Suivi ↗ » (44 px), compté « à retirer » mais pas « prêt » (`sansCodeEmail`).
  - **« N ont encore leur code »** suit la règle des lignes (`aEncoreCode` : e-mail OU conversation Vinted) — il ne comptait que les e-mails. **L'âge de la lecture d'un compte** est dit une fois : un compte nommé par la ligne de fraîcheur (≥ `FRAICHEUR_ACHATS_J` = 2 j, `joursAchatsRelus`) ne se redit plus sous chacun de ses colis.
  - **Ma journée ne décompresse plus les transactions de tous les achats** parce qu'un vieux « disponible » jamais coché (à vérifier) élargissait la fenêtre de `txSuivisColis` : seuls les colis à retirer la fixent. Sur sa copie : 121 → 61 transactions (la fenêtre de 21 jours des 2 colis vraiment à retirer reste, règle du 22 oct.).
  - **Équipe** : les colis d'e-mail « à vérifier » ont leur bloc avec leur raison et leur code (ils étaient filtrés, invisibles pour l'aide).
- Preuves (app) : banc `colis-fiables.cjs` (+ « revue » 390/1512, suivis KO, suivis lents, 27 oct. à la garde Mondial Relay) **29 rouges sur 6b96802**, 0 après (118 contrôles) ; `hors-ligne.cjs` scénario D **8 rouges** ; `equipe.cjs` **2 rouges** ; trois builds réaffaiblis, chacun rouge sur SES contrôles (A : suivi seul jeté, code e-mail seul, âge redit, fenêtre élargie, publication sans identité — 15 rouges ; B : « pas su » lu vide, photo mêlée, équipe filtrée — 5 + 8 + 2 ; C : transporteur ignoré, tuile partielle — 6). `audit-journee-hors-ligne` : v2 et v1 convertie, `--prouve` 5/5 (l'ancre `soir-faux`, périmée depuis le 22 oct., suivie). `revendeurs.cjs` mis à la règle du 23 oct. (une date limite passée ⇒ « à vérifier » ; le n° de suivi est sur la ligne, jamais un code) : vert (210).


### Suppression ciblée : bordereaux et relevés séparés des ventes (26 octobre, PR #738)
Julien : « sépare les bordereaux et relevés des ventes ». La case « Ventes » de la
fenêtre « Supprimer des données… » emportait aussi les bordereaux (PDF) et les
relevés de versement — trois notions sous une case.
- `familiesDeCompte` : `label*` → `scopes.bordereaux`, `releve_*` → `scopes.releves` ;
  « Ventes » ne garde que `orders_sold$|txn_|billing$` (la compta se calcule sur
  eux, pas sur les bordereaux/relevés). Deux cases de plus dans la modale, prises
  dans « Tout supprimer » et dans `rienCoche`/`tout`.
- La **garde de préfixe EXACT** (le `_` joker de PostgREST `like` — le compte 35
  n'efface jamais le 352) et le reste du périmètre ne bougent pas.
- Preuves : `audit-suppr-compte.cjs` (exécute la VRAIE `familiesDeCompte`) étendu.
  §6.1 : **5 rouges** sur le code d'avant (Ventes prenait encore `label`/`releve`,
  les scopes `bordereaux`/`releves` n'existaient pas), 0 après. Build + banc de
  rendu verts.


### Statut chez le transporteur, tour 1 : un colis sorti l'est PARTOUT (29 octobre)
Plainte de Julien : un colis que le transporteur dit retiré, livré ou reparti
restait « à retirer » (Achats, Ma journée, widget, rappels), et un achat Vinted
sans code s'affichait à côté de son propre e-mail. Règles (une, un propriétaire) :
- **Arrivée SÛRE ≠ borne** (`etatColisVinted` : `arriveeSure`, `borneMs`) : la
  capture des achats n'est jamais l'arrivée d'un retour ; `sortiParSuivis(…, {borne})`
  (retour/incident comptent sans arrivée sûre ; un statut inconnu après la borne).
  La publication `vrm_colis_retirer.colis` porte `[limite, arrivée, transporteur,
  clé, sûre 1/0, n° d'un achat Vinted, limiteAt]` + `enVerification` ; le widget
  relit avec la même règle (`issueDesFins` : incident ⇒ « à vérifier », jamais
  « sorti » ; un n° que le transporteur seul dit disponible depuis la photo est
  compté ; `pickupAuMoins` si des achats sont en vérification).
- **Un colis qui sort de « à retirer » atterrit ailleurs** : e-mail resté « en
  transit » ou n° ajouté à la main, que le transporteur dit reparti/incident ⇒
  « repartis » / « à vérifier ». Repartis : 30 jours (`repartiAffichable`), toutes
  sources. **Un n°, une carte** : un achat sans code au n° d'un e-mail connu ne
  s'affiche pas deux fois. Achat sans code NI n° à côté d'un e-mail sans commande
  ⇒ « en cours de vérification » (Achats + une ligne de Ma journée), hors total.
- **Plus de fenêtre de 45 j** chez les lecteurs (app, widget, cron) : une ligne
  finie se lit toujours. **Mondial Relay** : route/prise en charge APRÈS
  « N jours restants » ⇒ `incident/quitte_relais` ; une limite « vers le » passée
  ne lève jamais la garde ; `introuvable` à un code postal saisi non prouvé ⇒
  `cp-inconnu` + `cpRefuse` (corrigé ⇒ relu tout de suite ; un n° fermé ainsi
  sous l'ancienne règle se relit). **Vinted Go** : retour seulement sur les
  valeurs relevées (`return_cancelled` n'est pas un retour), `limiteAt` (l'heure
  d'`expiration_time`) jusqu'à la carte, `etatRetrait` (heure passée ⇒ délai
  dépassé le jour même) et le rappel (« avant 10 h 34 ») ; n° à 12 chiffres lisible.
- **Rappel du matin** : les n° que le transporteur seul dit disponibles (ligne
  synthétique, comme l'app), sauf commande cochée « Je l'ai retiré »
  (`vinted_pickup_done`, reliée par le n°). Plus jamais « sans doute reparti ».
- **« Sans doute reparti » retiré partout** (Achats, Ma journée, notifications) : mesuré
  le 29, les 5 colis ainsi nommés avaient TOUS été retirés ; « à vérifier », et seuls le
  transporteur ou Vinted disent « reparti ».
- Preuves : `audit-statut-transporteurs.cjs` §9 (**23 rouges sur 8f62e6f2**,
  `--prouve` 49/49) ; banc `transporteurs.cjs` §E (390 + 1512, **29 rouges sur le
  build de 8f62e6f2**, constat d compris) ; `node scripts/prouve-banc-transporteurs.cjs`
  (9 mutations de l'app — borne d'arrivée, « nulle part », une carte, en vérification,
  limite sur la carte et dans la publication, 30 jours, fenêtre de 45 j, « sans doute »
  — chacune rouge sur SON contrôle, build et banc lancés dans une copie de l'arbre).
- **À faire côté extension (v29-colis-ext) pour le constat c** : le n° de suivi d'un
  achat au point relais (`journey_summary`, `harvest_{uid}_suivi_{tx}`) doit être lu
  AVANT de relire les achats en route ; tant qu'il manque, l'app range l'achat « en
  cours de vérification » (hors total) — jamais relié par lieu, date ou titre.
- ⚠️ **Non mesuré** : la vraie forme d'un `return_*` Vinted Go autre que ceux
  relevés ; une vraie séquence Mondial Relay « re-livré » ; aucun appel réel aux
  transporteurs n'a été fait pour ces corrections (formes de `mesures.json`).


## 31 octobre — Colis → « À retirer » : par point relais, sur une carte, avec les arrivées estimées (extension 5.295.0)

Demande de Julien : « l'extension peut essayer de capter le nom des points relais où les
colis vont arriver, pour prévoir ; objectif : une carte avec les colis à aller chercher par
point relais, et des prévisions ». (Elle lève, sur sa demande, le choix du 20 sept. « plus
d'adresse, d'itinéraire ni de carte » sur les blocs « Va à » : la carte est un bloc À PART,
replié, les blocs « Va à » ne changent pas.)

**Ce qui existait** : les colis DÉJÀ au point relais ont leur lieu (e-mail du transporteur,
`extraitLieu`/`lieuDepuisExtrait` ; conversation Vinted, `panel_colis_relais` ; lecture du
transporteur, `lieuNom/lieuCp/lieuVille` — seulement à l'arrivée). Pour un achat EN ROUTE,
**aucune source mesurée ne donne la destination** : la transaction Vinted (`shipment: {}`
sur 284 lignes), les e-mails « en transit » (le lieu au futur est refusé : « dans votre
Relais Pickup », sans nom), les transporteurs (le lieu n'arrive qu'avec « disponible »).
La seule voie plausible est le suivi Vinted (`journey_summary`), dont la forme réelle est
dans `panel_formes_suivi` chez lui — pas lisible d'ici.

**Extension 5.295.0** (`<suivi-regle>`, même texte dans inject.js et background.js) :
- `relaisDestination(réponse brute)` : UN objet sous une clé qui dit le point de RETRAIT
  (pickup, relay, relais, pudo, locker, parcel_shop, service_point…), jamais le DÉPÔT ni un
  relais du vendeur ou d'un retour (drop_off, depot, origin, sender, seller, return…) ni une
  personne (contact, recipient…) ; nom exigé ; rue + code postal + ville gardés seulement sous
  cet objet (l'adresse d'un commerce) ; un texte avec e-mail/téléphone n'est pas une adresse ;
  deux points différents ⇒ `null`.
- `arriveeEstimeeSuivi` : une date sous une clé d'ESTIMATION (estimated/expected/eta/
  planned/promised/prévue), jamais une date limite (deadline/expires/until/retrait), jamais
  sous le point de dépôt ; deux dates ⇒ `null`.
- Rangées dans `harvest_{uid}_suivi_{tx}` en scalaires (`relaisNom`, `relaisRue`,
  `relaisCp`, `relaisVille`, `arriveeEstimee`, `lieuLuAt` — lus en `meta`) ; un relais lu
  remplace l'ancien s'il est AUTRE, complète seulement s'il est le même (une lecture plus
  pauvre ne vide pas la rue) ; « pas lu » n'efface rien ; ils suffisent à réécrire la ligne
  (les étapes restent celles d'avant). Voie passive : la page envoie `relais` à côté du
  contenu allégé, le fond le REFAIT par la règle (`nettoyerRelaisSuivi`).
- `audit-suivi-vinted` : le destinataire de la fixture habite désormais Brest (ses mots
  restent des fuites), l'adresse du point relais est gardée exprès ; +2 contrôles.

**App** (`src/relaisColis.js`, règle pure ; `src/CarteRelais.jsx`) : en tête de Achats →
« À retirer », un bloc replié « Par point relais » : N points · arrivés · attendus. Les
arrivés = les listes de `pickupUnion` (le même compte que l'onglet, §11) ; les attendus =
les achats Vinted en route dont le suivi de CETTE transaction donne la destination (par
identité, jamais le titre ni le relais habituel). Des LIEUX regroupés (nom normalisé sans
accents/ponctuation + code postal ; un lieu sans code postal rejoint le SEUL point du même
nom), jamais des colis rapprochés ; un colis compte une fois (son identité). Par point :
« N déjà arrivés (dont sans code) », chaque achat attendu avec « arrivée estimée le … » ou
« date d'arrivée pas encore dite ». Carte : OpenFreeMap + MapLibre (src/fondCarte.js, la
carte de la communauté, rien ne charge avant le clic) ; une épingle par point au nombre de
colis (accent seulement si des colis ATTENDENT) ; le repère vient de la Base Adresse
Nationale (déjà dans la CSP) sur la RUE + le code postal lus, gardé seulement si sûr (adresse,
score ≥ 0,6, même code postal — `repereDepuisBan`) ; sinon « Pas sur la carte : … » ;
cache `vrm_geo_relais_v1` (commodité, échec relancé après 24 h). Les achats en route sans
destination sont comptés à part. Leboncoin, eBay, Vestiaire : aucune destination lisible
aujourd'hui, rien n'est deviné.

Preuves : `scripts/audit-relais-carte.cjs` (24 : la règle de l'extension exécutée depuis le
vrai background.js, et src/relaisColis.js) — sur l'avant 0 ✅ · 2 ❌ ; mutations rouges
(dépôt, date limite, code postal ignoré dans la clé, code postal BAN ignoré). Banc
`scripts/bancs/retrait-relais-carte.cjs` (390/1512 : un point Kusmi Tea e-mail + conversation
+ attendu, un point sans rue « pas sur la carte », une seule recherche d'adresse avec code
postal, une épingle). ⚠️ Le fond de carte réel n'a pas été dessiné au banc (tuiles hors ligne) :
la carte dit alors « indisponible ici », la liste reste.

**Geste de Julien** : installer la 5.295.0, puis sur Vinted toucher « Suivre le colis » d'un
achat en route (ou laisser la relecture active faire) : si `journey_summary` porte le point
de retrait, il apparaît dans « Par point relais ». Sinon, relire `panel_formes_suivi.journey.forme`
(lecture seule) : la règle se règle sur la vraie forme, sans deviner.

## 31 oct. (soir) — Colis en quatre colonnes, la maquette de Julien (« applique ça »)

Julien a choisi la maquette « Colis sur ordinateur » : « Prêts à imprimer » · « En attente »
· « À retirer » · « Partis », côte à côte, un compteur par colonne, des cartes (vignette,
nom complet en gras, une ligne d'état — ambre si le geste est dû —, le N° en pastille mono
à droite), la carte des points relais en bas de « À retirer », le bouton cobalt « Imprimer
les N prêts » à droite du titre, le sous-titre « Rangés sur ce que tu peux faire
maintenant », la recherche en haut à gauche (touche « / ») et les filtres de site à droite.

**Aucune règle de classement neuve.** `src/colisColonnes.js` ne fait que RANGER, par le
groupe que lui donne déjà une règle de l'app (`cartesColis` dans `Comptabilite`) :
- ventes Vinted : `expeditions()` + `pret` (PDF reçu ou capté) ⇒ prêts ; sans PDF ⇒ en
  attente (« bordereau pas encore lu » tant que la lecture n'est pas finie) ; cochée
  `isShipDone` ⇒ partis (« Coché posté · Vinted ne l'a pas encore vu partir ») ;
- eBay (`colisEbay`) : à poster, à vérifier, ne pas poster ⇒ en attente ; Vestiaire
  (`colisVestiaire`, ventes à envoyer) ⇒ en attente ;
- à retirer : `pickupUnion` — e-mails, conversations Vinted, ET `aVerifier`/`aConfirmer`
  (VISIBLES, marqués « à vérifier », §5 « un colis caché est un colis perdu ») ;
- partis : la même sélection que la section « Partis » (`venteStage`, 45 j).
Un groupe inconnu tombe dans « En attente » marqué « à vérifier » — jamais jeté. La même
identité n'est comptée qu'une fois. Ambre = les seuils existants (`dl <= 1` pour poster,
`jours <= 1` pour retirer — la règle `urgents`), plus les retours.
« Pas su » se dit DANS la colonne (ventes, bordereaux, e-mails de suivi, achats, eBay).
Une colonne de plus de 8 cartes se replie derrière « Voir les N autres » (dit, jamais muet).
Le bouton « Imprimer les N prêts » est l'ancien « Tout imprimer » : `ouvrirLot`, compte
`lignesLot()` (= la colonne). Colis lit maintenant aussi les achats (`loadOrders('purchased')`
sur `bordereaux`). Toute la liste d'avant (actions colis par colis, lot, imprimante,
retours, conflits de N°, eBay, Partis repliés) reste DESSOUS, sous « Colis par colis ».
Un clic sur une carte : prête/en attente ⇒ défile jusqu'à sa carte d'actions ; à retirer ⇒
Achats ; eBay ⇒ sa commande ; Vestiaire ⇒ l'espace Vestiaire. `CarteRelaisColis compacte` :
le fond puis une ligne par point (dans la colonne).

**Barre du haut (ordinateur)** : `BarreHaut` dans la coque (recherche existante, « / » hors
d'un champ ; la recherche cherche N°, modèle, marque — pas l'acheteur, la phrase ne le promet
pas) ; la rangée de filtres d'un écran y monte par `DansBarreHaut` (portail ; téléphone :
elle reste en place). Ventes/Annonces/Messages y envoient leur `FiltreSites` ; Colis y pose
son filtre de site s'il y a au moins deux sites avec des colis (filtre visible, « N colis X
sur M · tout voir »). La loupe de l'île se tait sur ordinateur (la barre la remplace).

Preuves : banc `scripts/bancs/colis-colonnes.cjs` (1512 et 390 px, 11 colis inventés) :
4 colonnes dans l'ordre (côte à côte / empilées), chaque colis dans SA colonne et une seule,
somme des compteurs = total = cartes = 11, compteur écrit = cartes, bouton = prêts et ouvre
le lot, ambre du dernier jour, « à vérifier » visible, 44 px au téléphone, « / ».
Sur l'arbre d'avant (origin/main) : 20 rouges. Mutations : `fait → attente` ⇒ rouge ;
`aVerifier` non rangé ⇒ rouge (rien de perdu, colis douteux).
Non vu au banc : les épingles de la mini-carte (géocodage hors ligne).

## 1er nov. — « À retirer » : tous les points relais, sans erreur, plus clair

Julien (31 oct., capture) : « je crois qu'il n'y a pas tous les points relais, il ne doit pas y
avoir d'erreur et ça doit être un peu plus clair ». Au banc comme sur sa capture : des points
« pas sur la carte », des colis sans point ou sous un point mal nommé, et une colonne qui ne
disait pas le même nombre que Ma journée.

**Mesure (lecture seule du code et des formes rangées — la base de VRM n'était pas joignable
d'ici : le seul projet Supabase accessible n'est pas celui de VRM).** Les sources d'un colis à
retirer et ce qu'elles disent du point :
- e-mail **Mondial Relay** : « POINT RELAIS® / nom / rue / CP Ville » (nom, rue, CP, ville) ;
  sinon `extraitLieu` (« NOM | rue | CP Ville », relu par `lieuDepuisExtrait`) ;
- e-mail **Vinted Go** : « Adresse / Consigne Vinted Go / enseigne / rue / CP Ville » — rangé
  « Consigne Vinted Go, Kusmi Tea, 13 Rue Saint-Vincent » : **sans code postal ni ville** ;
- e-mail **Chronopost / Relais Pickup** : « TERRA CBD | 11 RUE HOCHE | 56000 VANNES » (extrait)
  ou une phrase « disponible dans votre Relais Pickup X » (le TYPE devenait le nom) ; parfois
  aucun lieu (seulement un code ou un QR) ;
- **Colissimo / La Poste, Relais Colis** : reconnus comme transporteurs, lieu par les mêmes
  motifs génériques (« chez X », « point relais : X ») — souvent rien ;
- **conversation Vinted** (`panel_colis_relais`) : « Kusmi Tea, 13 Rue Saint-Vincent, 56000
  Vannes » ou « point relais TABAVAP, TABAVAP, 29 RUE HOCHE » ;
- **lecture chez le transporteur** (`lieuTransp`) : « NOM, CP VILLE » — **jamais la rue** ;
- **suivi Vinted** (`relaisDestination`, 5.295) : nom, rue, CP, ville — achats EN ROUTE seulement ;
- **liste des points de Vinted** (`harvest_{uid}_pickup_points`) : nom, adresse, **latitude et
  longitude** — jamais utilisée pour la carte ;
- **eBay, Leboncoin, Vestiaire** : aucun point lisible (inchangé, rien deviné).
Aucune source ne donne un identifiant de relais commun (le `code` de la liste Vinted n'apparaît
nulle part ailleurs) : l'identité d'un point reste nom propre + code postal.

**Causes trouvées** :
1. `groupesRelais` **écartait** tout colis dont le lieu n'avait pas de nom (`if (!cl.nom) continue`)
   — les colis d'e-mail sans lieu n'étaient sous AUCUN point ; les « à vérifier » et « en cours de
   vérification » n'y entraient jamais.
2. **Deux nombres pour la même colonne** : la colonne comptait les « à vérifier » (Ma journée non),
   et un même n° de suivi écrit par Vinted ET par Chronopost (deux lignes « disponible ») comptait
   DEUX fois dans `pickupUnion` (Ma journée) et une fois dans la colonne (même identité).
3. **Colis ne lisait pas les suivis Vinted ni les n° ajoutés à la main** (`suivisVinted`,
   `suivisManuels` : seulement sur Achats et Ma journée) : sur Colis, les achats « en cours de
   vérification » passaient dans le compte, les achats en route n'avaient pas de destination, et
   `vrm_colis_retirer` n'était jamais publié depuis Colis.
4. **Nom mal pris** : le type (« Votre Relais Pickup TERRA CBD », « Consigne Vinted Go »), un
   transporteur (« chez Mondial Relay »), ou la ville (`cleanLieu` nomme le point « Cancale »
   quand l'e-mail ne donne que l'adresse).
5. **Le même relais en deux points** : Vinted Go sans code postal (la 4e ligne « CP Ville » était
   coupée par la limite de 4 lignes, ou par une ligne vide) et « Speed Queen - Vannes » contre
   « Speed Queen ».
6. **Adresse fausse** : « 35990 CANCALE » (lecture transporteur, sans rue) passait pour la RUE
   (`decouperAdresse`) : adresse « 35990 CANCALE, 35990 ».
7. **Géocodage** : une seule requête ; un point de la liste Vinted (position exacte) jamais utilisé.
8. `lieuDepuisExtrait` ne lisait que le PREMIER triplet « NOM | rue | CP Ville » de l'extrait.

**Corrections** :
- `src/relaisColis.js` : `nomRelaisPropre` (sans type, transporteur ni ville) ; clé = nom propre +
  CP, sinon RUE + CP (« adr:… »), sinon **`__inconnu` « Point pas encore connu »** — rien n'est
  écarté ; un lieu sans CP rejoint le seul point du même nom (dans sa ville, à sa rue, ou « A - Ville ») ;
  `decouperAdresse` (« CP Ville » seul) ; `repereDepuisPointsVinted` (même nom propre ET même CP,
  ou même rue sans CP ; plusieurs positions ⇒ rien ; jamais le nom seul) ; `pointsARetirer`
  (numéro par point, raison « pas sur la carte » : rue pas donnée / CP et ville manquants) ;
  `requetesBan` (adresse + CP filtré, puis rue + ville, le CP lu toujours exigé).
- `src/App.jsx` : `pickupUnion` **fond deux lignes au même n° de suivi** (la plus complète, le
  lieu/code/limite de l'autre reportés) ; Colis lit `suivisVinted`/`suivisManuels` et lance le
  rattrapage comme Achats ; les cartes « À retirer » portent leur lieu, code, jours et, sans lieu,
  la raison et le geste (« L'e-mail de Chronopost ne nomme pas le point. Ton code est là… » /
  « Passe sur Vinted connecté sur X ») ; les « à vérifier » et « en cours de vérification » sont
  `horsCompte`. Note de colonne « Je relie encore tes achats à leurs colis » tant que ce n'est pas lu.
- `src/colisColonnes.js` / `ColisColonnes.jsx` : compteur = cartes comptées (= `pickupUnion.total`
  = `vrm_colis_retirer.total` = Ma journée), « + N à vérifier » à côté ; une colonne peut ranger
  ses cartes (`corps`).
- `src/CarteRelais.jsx` : `ColonneRetirer` — la carte (épingle = numéro du point, un clic défile
  jusqu'au point et l'entoure), puis chaque point : numéro, **nom en gras**, adresse courte,
  « N colis · dernier jour demain » (ambre aujourd'hui/demain), « Pas sur la carte : raison » ;
  ses colis (photo, nom + taille, **code en grand, mono**, N°) ; les achats en route sous leur
  point ; « Point pas encore connu » à la fin ; carte injoignable ⇒ une phrase, la liste reste.
- `api/_lib/retrait-colis.js` `lieuDepuisExtrait` : tous les triplets, UN seul point distinct
  (deux points ⇒ rien). `api/email-inbound.js` : l'en-tête lit jusqu'à « CP Ville » (5 lignes,
  une ligne vide franchie seulement si la suivante EST « CP Ville »), et s'arrête là.

**Preuves** : `audit-relais-carte` +17 (C : formes réelles des 5 transporteurs, même relais écrit
deux fois, enseigne dans deux villes, relais sans CP, colis sans point, position Vinted) —
mutations rouges : sans-lieu écarté, nom seul pour la position Vinted, type gardé, transporteur
pris pour un lieu, ville prise pour un nom, « A - Ville », CP ignoré dans la clé, « à vérifier »
compté. `audit-retrait-fiable` +5 (extrait à plusieurs triplets, Vinted Go 4 lignes + ligne vide) :
3 rouges sur l'avant. Bancs `colis-colonnes` (18 colis, 7 points, 1 inconnu ; compteur =
`vrm_colis_retirer`) : 26 rouges sur l'avant ; mutations rouges (fusion par n° retirée ⇒
« colonne 9 · publié 10 » ; « à vérifier » compté ⇒ « colonne 10 · publié 9 »).
`retrait-relais-carte` + section Colis (épingle n° 1 dessinée au banc, clic ⇒ point désigné, une
recherche d'adresse avec CP) : 12 rouges sur l'avant ; mutation « suivis pas lus sur Colis » ⇒ rouge.
Non vu : le fond de carte réel (tuiles hors ligne au banc : « La carte ne s'affiche pas ici »).

**Geste de Julien** : aucun. Ouvrir Colis : chaque colis « À retirer » est sous son point ; un
colis sous « Point pas encore connu » dit quoi faire. Les e-mails Vinted Go DÉJÀ rangés sans code
postal le restent (pas de rejeu) : ils rejoignent le point de la conversation, ou se placent par la
liste de points de Vinted.

## 1er novembre 2026 — Le mode emballage (maquette « journee-mode-emballage » validée)

**Demande** : depuis Colis (colonne « Prêts à imprimer », bouton « Emballer ») et Ma journée, un
écran plein qui passe les colis à poster UN PAR UN : le N° en très grand, la photo, nom + taille,
où est la paire, le transporteur si connu, trois cases (« paire trouvée », « emballée »,
« bordereau collé »), « Suivant », et à la fin « Marquer ces colis comme postés » sur SON clic.

**Ce qui est fait** (aucune règle de classement neuve) :
- `src/emballage.js` (pur) : `etatNumeroColis` — `double` si `conflitsDeNumeros` (la règle de
  l'app, deux paires PRÉSENTES sous le N°) le dit ⇒ rouge + « vérifie le carton » ; `a-verifier`
  si une fiche du N° est `ficheAVerifier` ou `reattribueAEcrire` (les règles de l'impression)
  ⇒ ambre ; `sans` ⇒ gris, « fie-toi à la photo et au titre ». `ordreSeance` : l'ordre de la
  colonne à l'ouverture, un nouveau prêt s'ajoute à la fin. `aMarquerPostes` : trois cases
  cochées ET toujours dans « Prêts ». La séance (cases + ordre) vit dans `localStorage`
  (`vrm_emballage_seance`, JAMAIS synchronisée), 12 h au plus, effacée par le geste final.
- `src/ModeEmballage.jsx` + `src/styles-emballage.css` : portail plein écran (z 9000,
  `FermeAuRetour`, Échap en capture), N° en Geist Mono 88–168 px, cases de 60 px, « Passer » /
  « Colis suivant » (« Emballé · colis suivant » quand les trois cases le sont), récapitulatif
  (N°, nom, « prêt à marquer » ou « 1/3 cases »), Wake Lock si le navigateur l'a (sinon rien),
  lien « Toute l'histoire du N° » (fiche complète).
- `App.jsx` (Comptabilite) : `colisEmballage()` lit la colonne `prets` de `colonnesColis(cartesColis())`
  dans SON ordre (jamais trié par emplacement — refus du 11 oct.) ; emplacement par N°
  (`ouStockNumero` : « Mes meubles » puis la pièce, la règle de « Tout sur le N° », sortie de
  `ToutSurLeNumero` pour être partagée) ; transporteur seulement s'il est écrit sur le bordereau
  (les e-mails de bordereau ne le portent pas : rien n'est inventé). Le geste « ✓ Colis fait »
  devient `marquerColisFait(o, b)` (vente ET bordereau) — le bouton de la carte et le mode
  emballage appellent la même fonction. Bouton « Emballer » au pied de « Prêts à imprimer »
  (`pieds` de `ColisColonnes`) ; Ma journée : tâche « Emballer les colis prêts » (même compte que
  la tuile) qui ouvre Colis par `DEMANDE_EMBALLAGE` (+ événement `vrm:emballer` si Colis est déjà
  monté).

**Preuves** : banc `scripts/bancs/emballage.cjs` (390 tactile + 1512, 56 contrôles) : ordre =
colonne Prêts, N° en Geist Mono, emplacement « Meuble B · rangée 2, colonne 3 » / « Pas rangée »,
N°42 sur deux ventes à poster ⇒ rouge, N°73 numéroté pendant la panne ⇒ ambre, cases gardées après
fermeture, `vinted_ship_done` inchangé après tout le parcours, 2 colis complets sur 4 ⇒ « Marquer
ces 2 colis », écriture identique au bouton « ✓ Colis fait » (`ship_done[tx]` horodaté,
`bords_shipped[tx]=1`), Ma journée ⇒ séance sur Colis, 44 px, aucun débordement. Sur `origin/main` :
rouge (pas de bouton). Mutations rouges : tri par N° (B, H), conflits ignorés (D), geste sans clic
au dernier « Suivant » (F), geste à moitié sans le bordereau (G).

**Geste de Julien** : aucun. Ouvrir Colis → « Emballer » au pied de « Prêts à imprimer ».

## 1er nov. — Une épingle par relais, avec le nombre de colis (et plus fiable)

Julien, sur la tournée plein écran (capture : Tabavap 29 Rue Hoche — 5 colis, Phone Cash 17 Rue
Thiers, Terra Cbd 11 Rue Hoche, un dépôt Chronopost ; 3 épingles) : « ça affiche 5 points de retrait
mais sur la carte il y en a que 3 », puis « il doit y avoir UN point par relais avec le NOMBRE de
colis, ça doit être beaucoup plus fiable ».

**Causes trouvées (pourquoi un point de retrait n'avait pas d'épingle)** — mesurées sur le code et
les formes rangées, pas sur sa base (non joignable d'ici) :
1. **Ma journée ne lisait jamais la liste des points de Vinted** (`dropOffs`, positions exactes) :
   l'effet ne chargeait que sur Colis et Achats. La tournée ne plaçait ses points que par la Base
   Adresse.
2. **Adresse sans code postal** : « 29 Rue Hoche, Vannes » passait ENTIÈRE pour la rue
   (`decouperAdresse` exigeait un code postal) ⇒ « il manque le code postal et la ville », jamais
   cherchée. « TABAVAP 29 RUE HOCHE VANNES » (sans code postal, `cleanLieu` garde tout comme NOM)
   devenait un point « Tabavap 29 Rue Hoche Vannes » sans adresse, à part des autres Tabavap.
3. **Base Adresse : `limit=1`** — le premier résultat était pris même quand deux endroits
   passaient les filtres (faux possible) ; et sans code postal, AUCUN contrôle de ville.
4. **Échec figé** : un « pas trouvé » était noté 24 h dans `vrm_geo_relais_v1` ; une règle
   corrigée ne levait pas l'échec ⇒ cache passé en `vrm_geo_relais_v2` (avec la raison).
5. **Budget de 25 « recherches », cache compris**, puis plus rien (au-delà de 25 points).
6. **Nom Vinted écrit autrement** que dans l'e-mail (« SARL Phone » pour Phone Cash) : la position
   de Vinted n'était prise que sur le nom ⇒ ajout : la MÊME ADRESSE (rue avec son numéro + code
   postal) désigne le même endroit. (Accents/majuscules/apostrophe : déjà normalisés — vérifié.)
7. **Type de lieu en queue ou transporteur en tête** : « Kusmi Tea - Consigne Vinted Go »,
   « Vinted Go Kusmi Tea » ne rejoignaient pas « Kusmi Tea ».
8. Deux points au même endroit partageaient une épingle « 2·5 » (numéros d'arrêt) ; une carte refaite
   après un échec de fond restait masquée (`display:none`) et se cadrait sur une boîte de taille 0.

**Ce qui est fait** :
- `src/relaisColis.js` : `decouperAdresse` lit « rue, Ville » ; l'adresse collée au nom est
  séparée (`ADRESSE_DANS_NOM`) ; `adresseGeocodable` accepte la ville collée à la rue (≥ 4 mots) ;
  `nomRelaisPropre` retire le type en queue, « Vinted Go »/transporteur en tête, la ponctuation,
  remet une majuscule ; `repereDepuisPointsVinted` : par nom + CP, sinon par la même adresse ;
  plusieurs positions ⇒ `{ plusieurs }` (rien, et c'est noté) ; **`jugerBan`** : type
  numéro/rue, score ≥ 0,6 (0,7 sans CP), même CP — ou même ville — ou, mode texte, SA ville termine
  le texte et SON adresse en est tout le début ; deux résultats à plus de 80 m avec des scores
  proches ⇒ `ambigu` ; `requetesBan` porte ce qu'il faut vérifier ; **`nombreEpingle`** (colis à
  retirer = `nComptes`, sinon « à vérifier », sinon « en route ») ; `RAISONS_BAN` en français.
- `src/CarteRelais.jsx` : `FondRelais` — UNE épingle par point, le NOMBRE dessus, deux points au
  même endroit côte à côte (décalés), l'épingle choisie entourée ; la carte repart de « charge » ;
  `useReperes` rend le cache tout de suite, budget de 40 requêtes RÉSEAU, `limit=5` ;
  `raisonPasSurCarte` / `codePasSurCarte` (une phrase pour Colis ET la tournée, code en `data-raison`).
  `ColonneRetirer` : la pastille du point = son épingle (même nombre, même couleur s'il est sur la
  carte), le résumé ne réécrit pas le nombre.
- `src/Tournee.jsx` : une épingle par point de retrait avec `a.n` (= la ligne, = `vrm_colis_retirer`) ;
  toucher l'épingle met l'arrêt en avant et le fait défiler ; pastille d'un retrait = son nombre
  (neutre s'il n'est pas sur la carte), d'un dépôt = une icône (un seul sens pour un nombre).
- `src/App.jsx` : `dropOffs` lu aussi sur Ma journée quand la tournée s'ouvre.

**Preuves** : `audit-relais-carte` +16 (section D) — sur l'avant (`--app` HEAD) 15 rouges ;
mutations rouges : ambiguïté retirée, « rue, Ville » retiré, contrôle du mode texte retiré.
Banc `tournee` + section V (Vannes : Tabavap 3 colis dont un n° de suivi écrit deux fois, Terra Cbd,
Phone Cash sans CP, Le Narval ambigu ; fond minimal servi) : 3 épingles « 3 », « 1 », « 1 », Le Narval
« pas sur la carte » raison `ambigu`, chaque retrait sur la carte OU dit, épingle = ligne, toucher ⇒
ligne choisie, mêmes épingles et pastilles dans Colis, Retirer 6 = `vrm_colis_retirer`. Sur l'avant
(arbre `git archive`) : 20 rouges ; mutation « épingle = numéro d'arrêt » : 8 rouges. Bancs
`retrait-relais-carte`, `colis-colonnes` (attendus mis à jour : l'épingle porte le nombre, raison
jugée sur `data-raison`), `colis-relais-push`, `navigation-tache` : verts.

**Geste de Julien** : aucun. Ouvrir la tournée : chaque relais a une épingle avec son nombre, ou
dit sous lui pourquoi il n'est pas sur la carte.

## 1er nov. — Audit des codes de retrait, de bout en bout (extension 5.297.0)

Julien : « la fiabilité des codes de retrait, c'est super important ». Un code faux ou manquant :
il se déplace au relais pour rien, ou il ne peut pas retirer.

**Les chemins tracés** (un propriétaire par étape, §11) :
- **E-mail** → `api/email-inbound.js` `parseCarrierEmail` (code, `code2` du casier, QR par
  `extractPickupQr`, lieu, limite par `api/_lib/retrait-colis.js`) → ligne `email_track_{transporteur}_{suivi}`
  (fusion avec la ligne d'avant, `conserverRetrait`) → relue partout par `relireLigneSuivi`
  (`api/_lib/suivi-colis.js` : app via `reclassifyTrack`, widget et rappel via `relireLigneMeta`).
- **Conversation Vinted** → extension `retraitDeConversation` → `noterRetrait` → `panel_colis_relais`
  (par n° de transaction) → app `relaisDe` ; notification par `api/push` → `notifRetraitConversation`
  (relit la ligne, ne croit pas l'extension).
- **Suivi Vinted / transporteur** : statut, lieu, limite — jamais de code (vérifié).
- **À la main** : un n° de suivi ajouté (`suivisManuels`) ; aucune saisie ni photo de code.
- **Affichage** : un seul ensemble, `pickupUnion` (App) — Colis → À retirer, détail codes/QR, Tournée,
  Ma journée hors ligne (`journeeHorsLigne`), équipe ; filtre d'affichage `codeRetrait` + `qrImage`.
  Le widget ne montre que des nombres (jamais un code). Leboncoin / eBay / Vestiaire : aucun code de
  retrait lisible (rien à deviner).

**Défauts trouvés et corrigés** (chacun rouge sur `origin/main` 66ad4d36, `scripts/audit-codes-retrait.cjs`
lancé depuis l'arbre `git archive` : 22 rouges ; vert après ; `--prouve` 16/16 mutations rouges) :
1. **Code postal pris pour le code** : « Présentez votre code de retrait » seul sur sa ligne (le code n'est
   que dans l'image du QR), l'adresse dessous ⇒ code « 56000 ». Idem « Code : » puis « 35990 CANCALE ».
   ⇒ `nombreSurSaLigne` (`api/_lib/code-retrait-email.js`) : un nombre pris sur la ligne SUIVANTE doit y
   être seul (case de tableau) ; et `codeImpossible` : un code égal au code postal du lieu n'en est pas un.
2. **Le n° de suivi pris pour le code** (« Votre code de retrait : » puis le n° du colis) ⇒ `codeImpossible`.
3. **« pin » cherché dans les mots** : « Offre Lapin 2026 » au-dessus du vrai code donnait 2026 ⇒ `\bpin\b`.
4. **Deux codes différents dans un e-mail** : le premier était pris sans savoir s'il est celui de CE n°
   ⇒ aucun code (« code pas lu », les lignes gardées dans `extraitCode`).
5. **Identifiant / code d'ouverture de casier tronqués** (9 chiffres ⇒ les 8 premiers) ⇒ `(?!\d)`.
6. **Ordre des e-mails** : le script Gmail lit du plus récent au plus ancien ; le « disponible » du 21
   (relais A, 111111) traité après celui du 23 (colis redirigé, relais B, 222222) réécrivait code, lieu et
   limite ⇒ un e-mail PROUVÉ plus ancien (`sourceDate`) ne fait que combler ce qui manque. Sans date des
   deux côtés : inchangé (on ne sait pas).
7. **Deux lignes du même n° (Vinted + Chronopost) fondues par `pickupUnion`** : le QR (Pickup Pass) et
   l'identifiant du casier de la ligne écartée disparaissaient ; deux codes différents se départageaient au
   « plus complet ». ⇒ `fusionLignesMemeSuivi` (pure, App) : le code va avec son `code2` et son QR ; codes
   différents ⇒ le plus récent (date de l'e-mail) fait foi pour code, lieu, limite, et le QR de l'ancien
   code n'est pas montré à côté du nouveau.
8. **Extension : un rappel sans code effaçait le code** (« Rends-toi au point relais … avant le … ») : le
   DERNIER message d'arrivée seul était lu, et `noterRetrait` réécrivait la ligne sans le code ⇒
   `retraitDeConversation` reprend le code (et son QR) du message d'arrivée le plus récent qui les porte,
   seulement si le lieu est compatible (`lieuxCompatibles` : un colis redirigé vers un autre relais ne
   reprend pas l'ancien code) ; `noterRetrait` ne vide plus un code rangé sur une relecture sans code.
9. (manqué, pas faux) Vinted Go : code tout en chiffres ou à deux lettres après « saisis le code suivant »
   ⇒ lu (même forme que l'extension et l'app).
Les lignes déjà rangées avec le code postal ou le suivi comme code ne sont plus montrées
(`relireLigneSuivi`) : « code pas lu », jamais un faux.

**Laissés, et pourquoi** :
- Codes espacés « 931 207 » / « 931-207 » : non lus (« code pas lu ») — joindre des groupes de chiffres
  peut fabriquer un faux (« 1234 56000 ») ; aucune forme réelle mesurée.
- Une notification « 📍 » ne resonne pas quand un NOUVEAU code arrive pour le même n° (clé
  `relais-{suivi}-code`) : l'écran montre le bon code ; changer la clé touche l'anti-doublon partagé.
- E-mail transféré à la main / réponse citant un ancien e-mail : le premier code cité est pris (règle 4 si
  deux codes différents) ; le pipeline Gmail envoie l'e-mail d'origine, pas un transfert.
- Anglais (« collection code ») : VRM reste sur la France.
- Quoted-printable : décodé en amont par `api/_lib/lire-email.js` (inchangé).

**Preuves** : `scripts/audit-codes-retrait.cjs` (A corpus de 22 e-mails inventés — la vraie
`parseCarrierEmail` ; B `relireLigneSuivi` ; C la vraie route sur une fausse base à état ; D les règles
de l'app par Babel ; E le vrai background.js dans `_fond-vm`). Sur l'avant, D rend « absente » (la fusion
était en ligne dans le composant) : ses trois mutations (QR, identifiant, plus récent) sont rouges.
Audits voisins verts (transporteurs, retrait-fiable, retrait, statuts, retrait-conv, evt-extension,
retrait-confirmer, fusion, suivi-colis, colis-retrait, arrivee-colis, statut-transporteurs, email-formes,
relais-carte, transp-ext, transp-notif, colis-sens, colis-heure, journal-emails, extension-zip, coherence).
Bancs relancés un par un sur le build d'après (`npm run build` vert) : `retrait-relais-carte`,
`colis-colonnes`, `colis-relais-push`, `colis-fiables`, `colis-heure`, `tournee`, `a-confirmer`,
`codes-hors-ligne`, `retrait-conv-push`, `equipe` verts ; `retrait` ne rend rien ici (il lit `fx/`,
absent du conteneur) ; `transporteurs` (12), `statuts-colis` (24), `retrait-carte` (3) rouges, les MÊMES
lignes rouges, mot pour mot, sur le build d'`origin/main` 66ad4d36 (sélecteurs et couleurs d'écrans
changés depuis — rien à voir avec les codes).

**Geste de Julien** : installer l'extension **5.297.0** (remplacer le dossier, ⟳ dans chaque Chrome).
La règle 6 dépend de `sourceDate` (la date Gmail), envoyée par `scripts/gmail-forwarder.gs` : le recoller (geste déjà attendu, §9) la garantit ; sans elle, rien ne change par rapport à avant.
## 1er nov. — Vinted Go : l'adresse de la consigne lue dans le suivi (par le n°)

Julien, sur Colis → À retirer et la tournée : « Kusmi Tea · 13 Rue Saint-Vincent · 4 colis à
retirer · encore 3 jours — Pas sur la carte : le message donne la rue du point mais ni son code
postal ni sa ville » ; « je sais que tu peux avoir les infos en regardant sur Vinted Go ».

**Sources regardées (réseau ouvert depuis le conteneur, lecture seule)** :
1. **La réponse publique du suivi Vinted Go** `carrier.vintedgo.com/public/v3/tracking_events/{n}`
   (déjà lue par le serveur depuis le 29 oct., relayée par l'extension en secours, `vg-v3`) —
   **RETENUE**. Mesurée sur une vraie réponse : `{ tracking_events: [{ id, message, timestamp,
   metadata, banner_message, group_header, group, state }], meta: { banner, expiration_time,
   contextual_faq } }` ; l'évènement `ready_for_pickup` porte `metadata: { address: "24 Rue Hoche,
   Vannes, FR", point_id: 107232 }` — rue, ville, pays, **jamais de code postal** ; tous les autres
   évènements ont `metadata: {}`. L'ancien lecteur ne cherchait qu'un « CP Ville » : il ne lisait
   **rien** (ni rue ni ville), et le message « Le colis est prêt à être retiré en consigne » n'a pas
   de nom entre parenthèses (`lieuNom` vide aussi). C'est le point de CE n° (une identité, §5).
2. **La page de suivi `vintedgo.com/fr/tracking/{n}`** (Next.js, rendue côté serveur) : son
   `pointInfo` porte `{ id, code, point_type, name, address (rue), city, lat, lng, … }` — la
   position EXACTE et le nom, toujours **sans code postal**. Écartée pour l'instant : c'est une page
   HTML de ~66 Ko (pas une API), la forme peut changer sans prévenir, et la rue + la ville de la
   réponse JSON suffisent à la Base Adresse (mode « ville », la ville exigée). L'API qui la nourrit
   n'est pas publique (`/public/v3/points/{id}`, `pickup_points`, `carrier_locations`… : 404).
3. **Le localisateur de points** `vintedgo.com/fr/carrier-locations` : une carte par zone
   (`bounds`), pas de recherche par n° de suivi — un rattachement y serait par NOM : refusé (§5).
4. **Les données Vinted lues par l'extension** (`relaisDestination`, `harvest_{uid}_pickup_points`) :
   déjà branchées (achats en route ; liste de points par nom + CP ou même rue) — elles complètent
   toujours la position quand le nom et la rue concordent.

**Ce qui est fait** :
- `api/_lib/transporteurs.js` : `lieuVintedGo` lit « rue, Ville, FR » (et « rue, CP Ville, FR » si
  un jour il vient) ; `lireReponseVintedGo` rend `lieuRue`, `lieuVille`, `lieuCp`, `pointId` ;
  `ligneApresEssai` les range sur `transp_vinted_{n°}` (gardés si la voie ne lit pas le lieu) ;
  `SELECT_TRANSP_META` / `ligneTranspDeMeta` les relisent par `meta->>` (aucune migration : la
  colonne `meta` prend tous les scalaires, 004). Notifications inchangées (`lieuNorm` = nom + CP).
- `api/_lib/suivi-colis.js` `lieuTransp` : + la rue (Chronopost / Mondial Relay n'en ont pas).
- `src/relaisColis.js` `lieuCompleteParTransporteur(lu, tr)` : le lieu de l'e-mail complété par la
  ligne `transp_` du MÊME n° — seulement « disponible »/« retiré », seulement un transporteur qui
  donne la RUE ; la rue de l'e-mail doit être la même (« St » = « Saint », accents, majuscules),
  sinon `lieuConflit` (rue, CP ou ville différents) ⇒ `pointsARetirer` ne met **rien** sur la carte
  (ni Base Adresse, ni liste Vinted) et dit « deux adresses … aucune n'est choisie »
  (`sansCarteCode: 'deux-adresses'`) ; une consigne Vinted Go encore sans adresse dit « le suivi
  Vinted Go de ce colis ne l'a pas encore donné : VRM le relit tout seul ; sinon ouvre le suivi
  Vinted Go du colis une fois dans Chrome » (`vintedgo-pas-lu` — l'extension lit le suivi quand la
  page est ouverte, `transpVu`). `CarteRelais` `codePasSurCarte` rend ce code.
- `src/App.jsx` (cartes de Colis, donc aussi la tournée) : `lieuDeLigne` pour les e-mails « à
  retirer » et « à vérifier » (`t.transp`, sinon `transpMap` par `suiviDeLigne`).
- Aucune extension neuve : elle relaie déjà la réponse brute, le serveur la lit.

**Preuves** : `audit-vintedgo-adresse` (32 contrôles, la forme réelle anonymisée — n°, ids, horaires
refaits) : lecteur, ligne rangée, relecture scalaire, `lieuTransp`, règle de l'app (Kusmi Tea
complété ⇒ un point « 4 » cherchable, Base Adresse même ville / autre ville refusée, liste Vinted ⇒
CP et position ; pas lu ⇒ raison + geste ; deux rues / deux villes ⇒ rien ; Mondial Relay inchangé),
branchement de Colis — **13 rouges** sur `origin/main`. Banc `tournee` §K (390 tactile + 1512) :
4 e-mails Vinted Go sans CP et leurs lignes `transp_` FABRIQUÉES par le vrai code du serveur sur la
forme réelle : « kusmi » ⇒ UNE épingle « 4 », dans la tournée ET dans Colis ; « kusmi-sans » ⇒
aucune épingle, `vintedgo-pas-lu` ; « kusmi-deux » ⇒ aucune, `deux-adresses` nommant l'autre rue.
Bancs `retrait-relais-carte`, `colis-colonnes`, `colis-relais-push`, audits `relais-carte`,
`carte-relais`, `retrait-fiable`, `statut-transporteurs`, `transp-notif` : verts. `transporteurs` :
les 12 mêmes rouges que sur `origin/main` (antérieurs, pas de ce chantier).
Non vu : une vraie réponse « disponible » (celle mesurée était retirée — la forme de
`ready_for_pickup` y est). Le code postal reste absent chez Vinted Go : la carte passe par rue +
ville (ou la position de la liste Vinted quand nom et rue concordent).

**Geste de Julien** : aucun. Les colis déjà « disponibles » sont relus par le serveur à son prochain
passage ; s'il voit encore « le suivi Vinted Go … ne l'a pas encore donné », ouvrir une fois le suivi
Vinted Go du colis dans Chrome.

**Suite (même jour, sa capture de la colonne « À retirer », 1512 px)** — deux défauts de plus :
- la ligne d'un relais disait « colis à retirer · 2 à vérifier · encore 2 jours » SANS le nombre (il
  n'était que sur la pastille ronde, lue comme un numéro d'ordre) ⇒ `ColonneRetirer` écrit le nombre
  EN CLAIR (« 4 colis à retirer · encore 3 jours », « 2 à vérifier », « 1 en route ») ; la pastille,
  même nombre de la même source (`nombreEpingle`), porte une icône de colis (forme de l'épingle de la
  carte, infobulle « 4 colis à retirer — l'épingle de ce point sur la carte », `data-relais-pastille-sorte`) ;
- une carte de colis sans photo avait un carré GRIS vide ⇒ une petite icône de colis neutre
  (`data-sans-photo`), jamais un carré vide (cartes sous un relais seulement ; les autres colonnes
  n'ont pas changé).
Banc `tournee` §K : la phrase commence par « 4 colis à retirer », pastille « 4 » sorte `aretirer`,
4 cartes sans photo ⇒ 4 icônes, 0 carré vide (390 et 1512) ; sur l'avant, la capture montre « colis à
retirer » sans nombre et les carrés gris (`colonne-AVANT` / `colonne-APRES` regardées).

## 2 novembre — les consignes Vinted Go absentes de la carte

Julien : « Pour les points relais, je n'ai toujours pas les Vinted GO… dans la carte ».
Mesuré en base (lecture seule) : 4 lignes `transp_vinted_…` du point 124054 portaient
`lieuRue` « 13 Rue Saint-Vincent, Vannes » et `lieuVille` « France » — l'adresse du
suivi s'écrivait « <rue>, <Ville>, France » et seul le code pays à deux lettres (« FR »)
était retiré. La rue ne ressemblait plus à celle de l'e-mail ⇒ `lieuConflit` « deux
adresses » ⇒ « pas sur la carte ». Le point 107232 (« …, Vannes, FR ») allait bien.
Correctif : `lieuVintedGo` retire aussi le pays en toutes lettres (`PAYS_FIN_ADRESSE`) ;
côté app `lieuTransporteurRepare` relit les lignes déjà rangées dans cette forme
(pays en ville ET rue finissant par « , <Ville> »), jamais « France » comme ville.
`audit-vintedgo-adresse` : 6 contrôles neufs, rouges sur l'avant, 3 rouges si l'on
retire la réparation (mutation).

## 2 novembre — Colis clair : un sélecteur, chaque colis une fois (branche `claude/colis-clair`)
Julien, au téléphone, mot pour mot : « Il y a des colis dans tous les sens avec des codes de
retrait partout, on ne comprend rien dans l'application. Refais ça bien s'il te plaît. »
**Mesuré avant** (rendu réel à 390 px, banc `colis-colonnes`) : les quatre colonnes (Prêts ·
En attente · À retirer + à vérifier · Partis) avec leurs cartes, puis « Colis par colis » qui
REDISAIT les colis à envoyer, puis « Codes, QR et points relais » qui REDISAIT les colis à
retirer et leurs codes ; « Pas sur la carte : cette adresse n'existe pas dans la Base Adresse
Nationale » et « La carte ne s'affiche pas ici… » dans la liste du téléphone. Chaque colis 2 ou
3 fois ; par le lien « à retirer » (`?tab=retraits`), chaque code de retrait écrit 2 fois.
**Fait (présentation seulement, aucune règle de données changée)** :
- En tête, `Segmente` « À envoyer · N » / « À retirer · N ». N = `vrm_colis_aposter.total`
  et `vrm_colis_retirer.total` (les nombres de Ma journée ; « + » si un site n'a pas été lu).
  Par défaut l'onglet qui a de l'urgent (son nombre en ambre), sinon « À envoyer ». Le choix
  vit dans la coque (`ongletColis`) : un lien « à retirer » (`retraits`, Ma journée,
  `vrm:ancre-retraits`, notification `retrait`) ouvre « À retirer » ; une notification
  `colis` ouvre « À envoyer ». Le filtre de site (`voitSite`) vaut pour les deux.
- **À envoyer** : la carte détaillée de chaque colis (l'ancien « Colis par colis »), groupes
  toujours nommés « Prêts à imprimer » / « En attente du bordereau », « Imprimer les N prêts »
  (même lot) et « Emballer ». Les cochés « postés » ne sont plus dans la liste de travail :
  ils sont dans **« Partis »** (replié) sous deux intertitres (« que Vinted n'a pas vus
  partir — Vérifie que le colis a bien été déposé… » en ambre ; « Vinted ne les a pas encore
  vus partir »), avec « ↺ Pas encore posté ». En tête, une seule ligne ambre
  (`data-poste-sans-depart`) mène à « Partis ».
- **À retirer** : `ColonneRetirer` (src/CarteRelais.jsx) refait — par point (règle
  `pointsARetirer` inchangée) : nom, adresse, « N colis · dernier jour … » ; chaque colis :
  ce que c'est, sa date d'arrivée (`LigneArrivee`), SA date limite exacte (`texteLimiteRetrait`,
  « inconnue » / « vers le … (estimé) » compris), son n° de suivi, son compte (s'il y en a plusieurs),
  la nouvelle de Vinted et le statut du transporteur (seulement quand il a répondu), puis SES gestes (`gestesRetrait`, App) :
  « Code de retrait 123456 » copiable (`CodeRetraitCopiable`), le QR, « Suivre ↗ » court,
  « J'ai retiré » (`markCollected` / `markPickupDone`). « Point pas encore connu » + raison.
  En tête du point : nom, adresse complète, transporteur (s'il est le même pour tous), « N colis ·
  dernier jour … ». « N colis : compte non reconnu » dit une fois. Les « à vérifier » (`horsCompte`) dans un groupe à part en bas « À vérifier · N », raison
  dite une fois quand elle est commune (`raisonVerif` = `raisonAVerifier`). Sous la liste, la
  coque monte les OUTILS de retrait seulement (`retraitsOutils` : « Tout est OK », suivi Vinted,
  n° de suivi à la main, réception des e-mails, colis repartis) — sans redire un colis.
- Au téléphone la carte n'est pas dessinée (et rien n'est géocodé) ; sur ordinateur elle reste,
  ses raisons en mots simples (`RAISONS_BAN.introuvable` = « adresse introuvable sur la
  carte »), jamais « Base Adresse Nationale » à l'écran (attribution : adresse.data.gouv.fr).
- `src/ColisColonnes.jsx` retiré (sa CSS est importée par CarteRelais.jsx) ; `cibleNotif.js`
  vise `data-colis-ident` (identité posée sur chaque ligne de colis : `v:`, `p:`, `e:`, `vc:`, `r:`).
**Preuve** : banc `colis-colonnes` réécrit (« colis clair », options `PLAN=1`, `TRANCHES=1
SHOTS=…`) : chaque colis EXACTEMENT une fois (identité lue sous toutes ses formes, d'avant
comme d'après), chaque code une fois (y compris par `?tab=retraits`), jamais « Base Adresse
Nationale », aucune phrase de carte au téléphone, aucun texte écrasé, compteurs = Ma journée,
à vérifier visible, lot d'impression. Rouge sur 77580c1 (avant), vert après.
**Suite (décisions du coordinateur, 2 nov.)** : un point sans date limite lue est trié sur
ce qui reste de la garde de SON transporteur (`urgenceTri` → `triPoint`, src/relaisColis.js),
jamais rangé derrière tous les autres. « Transporteur pas encore connu » et « en cours de
vérification » sont dits UNE fois, en tête du groupe (point, « Point pas encore connu »,
« À vérifier »), plus sur chaque carte. Une nouvelle de Vinted ne s'écrit sur la carte que si
elle change le geste (au relais / disponible, retiré, retour, annulé, remboursé, incident,
« en cours de livraison » = pas encore au relais) ; sur une carte « à vérifier » elle reste
toujours (elle dit pourquoi). Bancs `transporteurs` F et `suivi-colis` E8 jugent ces faits.
**Dernier passage « simple comme Apple » (2 nov.)** : « J'ai retiré » en toutes lettres au
téléphone (libellé `vrm-rp-retire-label`, que la règle « icône seule » ne cache pas) ; la
ligne des colis arrivés sur une adresse reliée à aucun compte dit le geste (lien Paramètres →
Comptes liés) et se tait quand l'adresse n'est pas connue (les colis restent sur leurs
cartes) ; haut d'« À envoyer » : « Tout générer (N) » sans cadre autour, la raison des
boutons grisés sans redire N, « Tes emails… » et « Où sont ces articles » sous la liste, plus
de phrase permanente « …est dans Partis » (le nombre est sur « Partis », `data-partis-coches`) ;
au téléphone la phrase sous le titre prend toute la largeur. Banc `colis-colonnes` : 9 rouges
sur a80e584d, vert après (a205264e).

## 2 novembre (soir) — Le transporteur à côté du bouton bordereau, ventes ET achats (branche `claude/transporteurs`)
Julien (2 nov., 20 h 41) : « quand je fais une vente, je veux qu'à côté du bouton bordereau, ça soit
marqué Chronopost avec le logo Chronopost ou Mondial Relay avec le logo Mondial Relay. Que ça soit
pour les ventes et les achats… ça peut être dans Colis, mais pas dans les choses à expédier » ; plus
tôt : « dans les colis je veux que tu mettes les transporteurs, après on fera des stats ».
**Mesuré en base (lecture seule)** : `email_bord_*` (214 lignes) n'a AUCUN champ transporteur ; son
`suivi` est rempli 94 fois, toujours à la forme Chronopost stricte (2 lettres + 9 chiffres + 2
lettres), vide 120 fois — `parseBordereauEmail` (api/email-inbound.js) ne capte qu'un n° qui
commence par deux lettres : les n° Mondial Relay (8 chiffres) ne sont jamais lus. Ni la transaction
(`harvest_*_txn_*` : `shipment` = id/statut seulement), ni la liste des ventes, ni le bordereau capté
par l'extension (`harvest_*_label_*` : une URL S3 neutre) ne nomment le transporteur. 30 bordereaux
ont un e-mail de transporteur du MÊME n° (`email_track_*`). Leboncoin écrit `deliveryMethod`
(« mondial_relay », « shop2shop ») ; Vestiaire écrit `transporteur` (« Chronopost »).
**Fait** :
- `src/transporteursVisuels.js` — LE module : `transporteurDuColis({ declare, suivi, transp,
  suivisEmail })` rend `{ cle, nom, source }` (la ligne lue chez le transporteur pour ce n° ⇒ ce que
  la plateforme/l'e-mail écrit, un transporteur nommé battant le « vinted » par défaut d'un e-mail
  shipping@ ⇒ la forme du n° `transporteurDeForme` ; rien ⇒ `cle: null`, « Transporteur pas lu ») ;
  `cleTransporteur(texte)`, `nomDuTransporteur`, `logosDuTransporteur`, `cleStatTransporteur(t)`
  (clé des stats : la clé, « autre », « pas-lu »), `PAS_LU`, `TRANSPORTEURS`.
- `src/PastilleTransporteur.jsx` — `<PastilleTransporteur t C taille seul/>` (logo + nom, ou « pas
  lu » gris sans image ; `data-transporteur`, `data-transporteur-source`) et
  `<LogoTransporteur cle taille repli/>`. Logo = l'icône publiée par le transporteur sur SON domaine
  (`https://www.chronopost.fr/favicon.ico`, mondialrelay.fr, laposte.fr, vintedgo.com, …) dans une
  tuile blanche arrondie (lisible en sombre) ; aucun logo redessiné ; une image qui échoue est
  retirée (retenue pour la page), le nom reste. Shop2Shop : aucune adresse sûre ⇒ nom seul.
  ⚠️ **Non vérifié d'ici** : le réseau de la machine refuse ces domaines, et Playwright n'intercepte
  JAMAIS une adresse en « /favicon.ico » — le banc ne voit que le repli. À regarder sur l'iPhone.
- Colis → À envoyer (carte Vinted) : la pastille juste après le bouton bordereau (téléphone : sa
  ligne sous le bouton ; ordinateur : sous le bouton), `data-transporteur` sur la carte ; « Suivre »
  vise le site du transporteur lu (avant : `b.transporteur`, un champ qui n'existe pas). Mode
  emballage et Tournée lisent la même règle (`transporteurVente`). Récapitulatif d'une vente :
  pastille au-dessus de « Imprimer le bordereau », sinon une ligne « Transporteur » (dite une fois) ;
  Ventes lit maintenant les suivis (`lireSuivis`, lecture partagée) pour la dire.
- Colis → À retirer : chaque carte porte `transp` (même règle) ; le transporteur commun d'un point
  s'écrit UNE fois en tête (logo + nom), sinon sur chaque carte ; les « à vérifier » et « point pas
  encore connu » aussi. `CarrierBadge` (Achats) : logo officiel, repli neutre (plus de couleur de
  marque imitée). Achats en route : pastille au-dessus de la ligne du transporteur. Leboncoin → colis :
  la pastille du `deliveryMethod`.
- **Achats Vestiaire en route** sortis de « À envoyer » (`ColisVestiaireBloc` ne rend plus que les
  ventes) : `AchatsVestiaireEnRoute` sous « À retirer », HORS du compte (en route, pas au relais),
  pas su dit une fois. Banc `vestiaire-colis` mis à la règle.
**Preuve** : banc NOUVEAU `scripts/bancs/transporteurs-logos.cjs` (390 tactile clair, 1512 sombre ;
le nom `transporteurs.cjs` était déjà pris par le banc du STATUT lu chez le transporteur) : 40 rouges
sur origin/main c4f39ac4, vert après ; mutation « deviner Mondial Relay quand rien n'est lu » ⇒ 10
rouges. Verts aussi : `colis-colonnes`, `vestiaire-colis`, `recap-vente` (68), `compact` (30),
`retrait-carte`. Rouges D'AVANT, identiques sur origin/main : `transporteurs` F n° 8 (« Reçus 1,7 k »),
`revendeurs` (« actions quotidiennes en haut à densité 0.65 »).
**Reste** : (1) l'e-mail du bordereau Vinted : lire le n° Mondial Relay (8 chiffres) et le nom du
transporteur (`parseBordereauEmail`, route des e-mails — autre session) ; tant qu'il manque, la moitié
des ventes disent « Transporteur pas lu ». (2) eBay : le transporteur n'est connu qu'après l'étiquette
(rien n'est affiché avant). (3) Les lignes Vestiaire (ventes) : brancher `PastilleTransporteur` +
`transporteurDuColis({ declare: v.transporteur, suivi: v.suivi })` (autre session). (4) Les stats par
transporteur : lire `cleStatTransporteur` (ou `data-transporteur`), jamais une autre règle.


### « Un colis arrivé dans une autre ville, je veux qu'il soit affiché » (2–3 nov., 23 h)
Julien (2 nov., 23 h 04) : « j'ai un colis arrivé à Cancale, je veux qu'il soit affiché même s'il
n'est pas dans la même ville, trouve une solution » ; (23 h 09) « tout doit être parfait, regarde
tous les cas de figure ».
**Mesuré sur sa base (lecture seule)** : sa ville réglée (`vrm_ville`) est Vannes ; ses autres colis
attendent à Vannes. **Aucun filtre par ville, par distance ni par rayon** n'existe dans Colis →
À retirer, Ma journée ou le widget (`vrm_ville` n'est plus lu nulle part pour filtrer) ; le colis
était COMPTÉ (`vrm_colis_retirer.total` = 5, son n° dedans) et listé — mais sous un point « Super U »
SANS adresse, jamais sur la carte (« le message ne donne pas l'adresse du point »), la carte se
cadrant sur les seuls points placés, à Vannes. Cause : **depuis fin octobre, les e-mails Mondial
Relay écrivent une LIGNE VIDE entre chaque ligne** (« POINT RELAIS ® / <nom> / <rue> / <CP Ville> »,
mesuré sur les 4 derniers : le locker de l'autre ville ET les relais de Vannes). La lecture du lieu
sous son en-tête (`api/email-inbound.js`) s'arrêtait à la ligne vide après le nom : le lieu rangé
n'était que le nom (« LOCKER 24/7 <ENSEIGNE> »). Et la rue du locker n'a PAS de numéro
(« Rue de … ») : même lue, elle n'était pas une adresse cherchable (`RUE` exige un numéro).
Le suivi lu chez Mondial Relay ne donne pas le lieu (lieuNom/Rue/Cp/Ville vides).
**Correctif** :
- `lieuSousEnTete` (api/_lib/retrait-colis.js, une règle pour le serveur ET l'app, §11) : sortie
  telle quelle d'`email-inbound`, une ligne vide est franchie tant que la ligne « CP Ville » arrive
  dans les lignes suivantes (5 morceaux au plus, rien du pied d'e-mail avant elle).
- Les lignes DÉJÀ rangées : `src/lieuxRetrait.js` relit, pour un colis au point relais dont le lieu
  n'a pas de code postal, le texte gardé de SON e-mail — par identité : `email_reception_{clé}`
  `resume.s` = son n° de suivi → `email_texte_{clé}` (projection, ≤ 40 colis). Un seul lieu lu, qui
  COMMENCE par le lieu rangé ⇒ il le complète ; sinon rien (lecture ratée ⇒ liste telle quelle).
- `rueCherchable` (src/relaisColis.js) : une voie SANS numéro (« Rue de … », « Avenue … ») est une
  adresse AVEC son code postal seulement (la Base Adresse rend la rue, `jugerBan` exige le même CP).
- La carte se cadrait déjà sur tous les points placés (`fitBounds`) : le cadre est maintenant porté
  en `data-relais-cadre` (et `data-relais-pas-carte` sur chaque point) pour qu'un banc le juge.
**Preuve** : banc NOUVEAU `scripts/bancs/retrait-autre-ville.cjs` (390 tactile, 1512), formes
mesurées, valeurs inventées : ville réglée, AUTRE ville d'un autre département (lieu rangé sans
adresse + e-mail gardé), rue sans numéro, deux relais du même nom dans deux villes, lieu non
géocodable, colis sans lieu, colis retiré, deux comptes ; puis 0 colis et 30 colis dans 30 villes.
Exige chaque code une fois, colonne = `vrm_colis_retirer`, les 5 points à adresse sur la carte, le
cadre = l'étendue de tous. 8 rouges sur origin/main d659423e ; mutations : relecture coupée ⇒ 5,
voie sans numéro refusée ⇒ 7, ligne vide non franchie ⇒ 5.
**Reste / non touché** : (1) le vieil effet d'Achats qui géocode les points par leur NOM seul et les
range dans `vrm_points_relais` (« auto ») pose des positions fausses (un « Taba'Vap » en Savoie) ;
cette liste n'est plus rendue nulle part — à retirer un jour (code mort qui appelle le réseau).
(2) Un lieu SANS code postal rejoint encore le SEUL autre point du même nom (`regrouperRelais`),
même dans une autre ville ; avec l'adresse relue, le cas mesuré n'y passe plus.

## 3 novembre — Le tampon du bordereau toujours posé (N° + titre) : zone libre, sinon bande, sinon fiche colis

Julien, 3 nov. 09 h 59 : « le tamponnage du bordereau ne marche pas car il veut absolument trouver un espace
blanc ; il me dit qu'il n'en trouve pas ».

**Mesuré d'abord** (vraie base, lecture seule ; copies des PDF dans le scratchpad de la session, jamais dans le
dépôt) : 215 `email_bord_*`, 159 `harvest_*_label_*`, 1 `vc_label_*`. Formes : Chronopost iText 842×595 et
595×842, Mondial Relay/InPost PDFsharp 595×842, « Bordereau-Vinted » (flux d'objets, étiquette en Form XObject
425×283 = 150×100 mm couchée, Hermes/An Post), HexaPDF 594×842 (deux images pleine page), FPDF international,
Vestiaire Chronopost TCPDF 841,89×595,28 **/Rotate 270**. Son réglage : imprimante `normale`.
Rejoué sur deux vrais PDF avec le code du 28 oct. : InPost passe (normale et thermique) ; **« Bordereau-Vinted »
en thermique : « aucun espace blanc suffisant »** — l'étiquette mise au 100×150 remplit la page. Causes lues dans
le code d'avant : (1) aucune issue quand il n'y a pas de blanc (refus = erreur, rien d'imprimé dans un lot) ;
(2) tout pixel < 248 était de l'encre (fond gris clair, image scannée ⇒ jamais de blanc) ; (3) sur une page
tournée, le texte était posé couché et la largeur PDF (38 pt) faisait lever « Numéro trop long » ; (4) en
thermique le titre n'était jamais posé ; (5) un caractère hors WinAnsi (emoji) faisait lever pdf-lib.
(Le banc `tampon-bordereau` sur le code d'avant : 11 sorties sur 14 refusées « aucun espace blanc suffisant ».)

**Livré — un seul chemin, `tamponnerBordereau` (App.jsx, bloc « LE TAMPON DU BORDEREAU »)**, appelé par
`poserBordereau` (une vente, un lot, Leboncoin, Vestiaire — `annotateAndDownloadBordereau`), les étiquettes
thermiques, l'aperçu `BordPlacer` et `imprimerBordereauEquipe`. Trois issues, jamais un échec :
1. **Zone libre** sur la page AFFICHÉE (rotation comprise) : encre = luminance < 200, par cellules de 3 px (un
   point isolé n'est pas de l'encre), marges 14 pt à gauche/droite (zone de silence d'un code-barres) et 10 pt
   en haut/bas, trois tailles de cartouche (N° 18/15/12 pt, titre sur 2 lignes, « … »). Le texte est tourné de
   la rotation de la page : il se lit à l'endroit.
2. **Bande** de 40 pt (14 mm) ajoutée SOUS la page affichée, l'original redessiné à 1:1 (Form XObject) —
   seulement si la page agrandie tient sur un A4 (cas d'une étiquette 10×15 imprimée en A4 : aucune réduction).
3. **Fiche colis** 10×15 (N° en très gros, titre, « Fiche colis VRM — pas une étiquette de transport »)
   insérée juste APRÈS la page : A4 déjà pleine, ou **imprimante thermique** (la page doit rester 100×150 ;
   une bande déborderait sur l'étiquette suivante ou forcerait une réduction de l'étiquette, non mesurable
   sans vraie imprimante — donc jamais).
pdf.js injoignable ⇒ bande ou fiche (rien n'est posé à l'aveugle sur la page). Le choix manuel de l'aperçu
reste revérifié (refus dit dans l'aperçu seulement) ; à l'impression un choix refusé retombe sur la recherche.
La modale dit quand une fiche ou une bande a été utilisée (`TamponPose`, `data-tampon-pose`).
⚠️ La passation du 28 oct. écrivait « l'utilisateur a explicitement refusé une bande ajoutée et toute
réduction » : la bande ici n'est ni une réduction ni posée sur l'étiquette, elle n'existe qu'en imprimante
normale quand rien d'autre ne tient ; si Julien la refuse, passer `tientA4` à faux ⇒ fiche partout.

**Preuves** : banc `scripts/bancs/tampon-bordereau.cjs` (7 formes fabriquées × normale/thermique, (a) avec et
(b) sans tampon par le même chemin, jugés sur le rendu pdf.js : texte présent et à l'endroit, pixels changés
hors zones protégées et hors encre, bande = original intact à 1:1 + 40 pt, fiche = page d'origine intacte +
100×150 juste après, thermique sans changement de taille) : **110 verts** ; code d'avant **18 rouges** ;
mutations `marges0` 4, `bandeThermique` 8, `sansRotation` 2, `seuilStrict` 16 rouges. `BANC_REELS=dossier`
pour rejouer des vrais PDF hors dépôt (fait sur les deux copies : InPost zone libre partout, Vinted/Hermes
zone libre en A4, fiche en thermique). Voisins verts : `vestiaire-parite` (68), `ventes-bordereau`,
`audit-impression` (0 rouge ; `--prouve` 4), `tests/bordereau-zone-protegee` réécrit pour la nouvelle règle ;
`tests/bordereau-rendu-blanc` retiré (remplacé par le banc) ; `tests/bordereau-qr-lecture` et
`bordereau-placement-interface` adaptés au nouveau chemin mais NON relancés ici (pdf.js 3.11 et jsqr
introuvables hors réseau) ; `imprimante`, `lbc-bordereau`, `equipe` non lancés pour la même raison ;
`lot-bordereaux` rouge AUSSI sur `main` (clic « Tout imprimer » qui n'aboutit pas, sans rapport).
**Non mesuré** : une vraie impression thermique de la fiche et un scan transporteur.

### « Commande mise à jour » : l'achat qui t'attend au point relais (3 nov.)
Julien (3 nov. matin) : une série d'e-mails Vinted « Commande mise à jour pour <titre> » —
« Ton achat t'attend au point relais MAISON DE LA PRESSE, 40 RUE DU PORT, 35990 CANCALE » —
et AUCUN colis à retirer dans VRM : la famille était classée « connu-sans-action » depuis
le 23 août (« le statut vient de la moisson »).
**Mesuré (lecture seule)** sur 30 jours : 368 e-mails « Commande mise à jour », dont trois
tournures d'ACHETEUR arrivé : « t'attend au point relais » (32), « t'attend ici : … Utilise le
code X » (23, consignes, le code est DANS l'e-mail), « Ton colis a été livré dans le Point Relais
… aller le récupérer » (34) — 58 colis (conversations) distincts. Les 9 du 2-3 nov. sont à
Cancale (2 adresses de réception : sa boîte Gmail et un alias iCloud). Le corps gardé ne porte
pas de n° de transaction ; le lien « Aller sur la conversation » passe par
`links.vinted.com/t/<base64>` qui décode en `vinted.fr/inbox/<UUID>` — **ce UUID est le
`conversation_id` de la commande** (`harvest_*_orders_purchased`) et le `user_msg_thread_id`
de sa transaction (`harvest_*_txn_*`). 47 des 58 conversations sont celles d'une commande
relevée ; **0 des 9 de Cancale** (commandes pas encore relues par l'extension sur ce compte).
Les autres tournures (en route, à confirmer sous 24 h, remboursé, annulé, côté vendeur…)
restent « sans action ».
**Correctif** :
- Règle unique `api/_lib/achat-arrive-relais.js` : `lireArriveeAchat` (sujet + 3 tournures,
  lieu « NOM, RUE, CP VILLE » sans « , France », code seulement si écrit), `conversationVinted`
  (lien direct ou base64 décodé ; deux conversations ⇒ aucune), `cleArrivee`
  (`email_track_autre_conv-{UUID}`, sinon empreinte du Message-ID — jamais le titre),
  `ligneArrivee` (une forme pour le serveur ET l'app ; première arrivée gardée, « retiré » jamais
  redescendu, code/QR/limite déjà sus gardés), `achatParConversation`, `regrouperArrivees`.
- `api/email-inbound.js` (0a, avant les transporteurs) : la ligne de colis à retirer
  (carrier `autre`, `artTitle` = titre du sujet comme LIBELLÉ, `conv`, `source:
  'vinted-commande'`, arrivée = date de l'e-mail, échéance inconnue) ; lecture ratée / écriture
  ratée ⇒ 503 ; notification « 📍 Achat arrivé au point relais ».
- App : `commandeDuColis` relie d'abord par la conversation ; `regrouperArrivees` dans
  `pickupUnion` : deux lignes menant à la MÊME commande = un colis (celle du transporteur
  garde son code, Vinted donne le libellé) ; une ligne Vinted SANS commande au même code postal
  qu'une ligne de transporteur elle aussi sans commande ⇒ « à vérifier » (`doute_meme_relais`,
  visible, jamais comptée deux fois), seule ⇒ à retirer. `colisKey` d'une ligne sans n° = sa
  clé de ligne (deux achats au même titre ont le même sujet). `vrm_colis_retirer`, Ma journée
  et le widget suivent par la publication existante.
- Les e-mails DÉJÀ reçus : `src/arriveesRelues.js` relit (projection, 21 jours, ≤ 120 lignes ;
  mesuré 75 lignes / 150 Ko aujourd'hui, la fenêtre se vide d'elle-même puisque les nouveaux
  sont rangés par le serveur) le corps gardé `email_inconnu_*.brut` (JSON coupé à 2 000, le lien
  y est) avec la MÊME règle ; une ligne déjà rangée par le serveur gagne ; rien n'est écrit.
**Preuve** : `scripts/audit-achat-attend-relais.cjs` EXÉCUTE la route (fausse base, forme
réelle ; e-mails fabriqués JSON et MIME quoted-printable) : 30 verts ; 23 rouges sur origin/main
29433e61 ; mutations : clé par titre ⇒ 7, repli sur le titre dans `achatParConversation` ⇒ 1 (I6),
doute retiré ⇒ 1, deux conversations ⇒ la première ⇒ 1. Voisins verts : `email-formes`,
`retrait`, `identite`, `vestiaire-email`, `fonctions-api`, `coherence` ; `codes-retrait` (D) et
`transporteurs` (1 mal aiguillé) rouges À L'IDENTIQUE sur origin/main (`@babel/parser` absent).
Vérifié sur le corps réel d'une consigne Kusmi Tea (lecture seule, hors dépôt) : lieu, code,
conversation lus.
**Reste** : (1) l'affichage (Colis refait par `claude/journee-photos`) : une ligne `source:
'vinted-commande'` porte `artTitle` (libellé), `conv`, `forme`, `consigne`, `code` éventuel ;
la raison « à vérifier » `doute_meme_relais` est dite par `raisonAVerifier`. (2) Les anciens
colis sans commande relevée et passés la garde ressortent « à vérifier » (jamais comptés) :
c'est voulu (un colis caché est un colis perdu). (3) Le journal des e-mails range ces e-mails
« à vérifier · sans n° de suivi » (règle de `resume-email`, inchangée). (4) Le widget et le
rappel du matin ne voient que les lignes rangées par le serveur (pas la relecture) : ils
reprennent la publication de l'app comme avant.

## 3 novembre (soir) — Scanner pour déposer · Tout imprimer par transporteur · Retour → stock (branche `claude/colis-scan`)

Choix de Julien (3 nov.), dans cet ordre, style Fusion, sans texte explicatif.

### 1. Scanner pour déposer
**Mesuré (lecture seule)** : `email_bord_*` = 215 lignes, `suivi` rempli 94 fois (forme Chronopost
seulement) ; les bordereaux captés par l'extension (`harvest_*_label_*`, 159) ne portent AUCUN n° ; les
transactions non plus (`shipment` = id/statut) ; les lignes de suivi Vinted (`harvest_*_suivi_*`, 20)
sont toutes des ACHATS. Le contenu d'un vrai code-barres, lu par zbar sur les deux bordereaux réels du
scratchpad (hors dépôt) : InPost/Mondial Relay = Code 128 à 26 chiffres « 56 82579787 0101… » (n°
d'expédition imprimé « V2 82579787 » = chiffres 3 à 10) ; Vinted/Hermes = « 55 15193563 0101… » (« V1
15193563 », même place). Chronopost : pas mesuré.
**Fait** :
- `src/scanColis.js` (pur) : `candidatsDuScan` (valeur brute ; 26 chiffres ⇒ chiffres 3-10 ; UN seul n°
  Chronopost posé dans un code plus long), `trouverParScan` (égalité EXACTE sur les n° LUS du colis ;
  0 ⇒ « Pas trouvé », 2 colis ⇒ rien, déjà déposé ⇒ « Déjà déposé »), `filtreRepetition` (2,5 s).
- `src/ScannerColis.jsx` + `src/design/scanner.css` : feuille noire plein écran (portail, `FermeAuRetour`,
  Échap), caméra arrière ouverte UNE fois pour toute la série, `BarcodeDetector` du navigateur s'il sait
  le Code 128, sinon ZXing JavaScript pur (`@zxing/library@0.20.0`, cdn.jsdelivr.net — autorisé par
  `script-src`, l'image est lue DANS la page) ; viseur vert / ambre (secousse) / gris ; `navigator.vibrate`
  là où il existe ; clavier toujours là (« N° de suivi » + OK) ; « Annuler » (5 s) DANS la feuille.
- App : bouton « Scanner » (icône seule au téléphone) dans Colis → À envoyer et Envoyés ;
  `colisScannables` (Vinted : `b.suivi` du bordereau, à envoyer et déjà partis ; Vestiaire : `v.suivi`) ;
  « Déposé » = `marquerColisFait` (Vinted) / « Colis fait » Vestiaire, différé par `useDeposeDiffere`
  (le geste de Ventes) ; un second scan écrit le premier ; écran quitté ⇒ écrit.
⚠️ **Non vérifié d'ici** : le repli ZXing (réseau fermé) et la caméra réelle de l'iPhone (Safari n'a pas
`BarcodeDetector` : c'est le repli qui lira). **Limite mesurée** : un colis dont le n° n'est pas lu
(Mondial Relay : l'e-mail du bordereau ne le donne pas encore, Leboncoin, eBay) répond « Pas trouvé » —
tant que `parseBordereauEmail` ne lit pas les n° à 8 chiffres, le scan trouve surtout les Chronopost.

### 2. « Tout imprimer » par transporteur, toutes plateformes
**Pourquoi `lot-bordereaux` était rouge sur `main`** : depuis la maquette FusionColis (2 nov.), le bouton
`[data-lot-ouvrir]` était CACHÉ par `src/design/fusion.css` tant que « … » n'était pas ouvert — le clic
de Playwright attendait un élément visible (30 s). Le bouton est maintenant toujours visible (« Tout
imprimer », À envoyer).
- `src/lotTransporteurs.js` (pur) : `rangerParTransporteur` (l'ordre de l'écran : le plus pressé d'abord,
  puis les transporteurs dans l'ordre de leur premier colis — l'écran l'utilise désormais),
  `ordreDesGroupes`, `ordonnerLot`.
- App : `colisAEnvoyerBase` / `colisAEnvoyerRanges` (la liste de l'écran, une construction) ;
  `lignesLotTous` = Vinted (`lignesLot`, la règle d'avant) + Vestiaire (bordereau rangé `vc_label_*`) +
  Leboncoin (bordereau existant, extension `lbcpdf`) — jamais eBay (§2.8) — rangées dans l'ordre des
  groupes de l'écran ; l'aperçu porte un en-tête par transporteur ; `batchBordereaux` lit chaque PDF par
  sa voie (Vinted capté puis e-mail, `vc_label` projeté, `vmrPdfLbc`), la fusion existante
  (`mergeAndDownloadBordereaux` : `confirmerNumerosAVerifier`, `poserBordereau` → `tamponnerBordereau`,
  fiche colis si besoin) ; « Imprimé » posé pour Vinted et Vestiaire.

### 3. Retour → stock : « Retour reçu ? »
**Mesuré (lecture seule)** : transactions 440 = 10 (ss vide 4, « Bordereau envoyé au vendeur » 2,
« colis déposé » 2, « Commande livrée ! » 2) ; 430 « non réclamée – retournée » 1. Les formes de
`etapeRetourVinted` tiennent.
- `retourAReceptionner` (src/retoursStock.js) : une carte seulement pour un retour PROUVÉ (440 / retour /
  non réclamée ; eBay Post-Order) dont le colis est REVENU (déposé/en route, « livré » selon la plateforme,
  ou remboursé), avec SON N° (identité), pas déjà reçu/remis/ancien. `numsRemisEnStock` : les N° remis
  (pas un N° retiré pour conflit).
- `CartesRetourRecu` (Colis → **Envoyés**, en tête ; le bloc « Retours » y descend aussi, sans sa phrase
  d'explication ; la vente d'un retour n'est plus redite dans la liste) : photo, « Retour reçu ? »,
  « N°x · titre », UN bouton « Remettre en stock ». Le tap (`remettreDepuisCarte`) écrit `vinted_retours_recus`
  ET `vinted_retours_remis` avec SON N° (`remiseEnStock`), et demande seulement si une autre paire présente
  porte ce N°. Le N° remis entre dans `vinted_nums_physiques` (« chez toi », Stock) jusqu'à la republication ;
  le cycle d'un article le reçoit (`remis`). La vente sort des totaux par `PAS_UNE_VENTE` (rien de neuf).
- **Reste** : une paire remise, republiée PUIS revendue réapparaît « remise — à republier » (la règle
  `republiee` ne regarde que l'annonce en ligne ; existait avant).

**Preuves** : `scripts/audit-colis-trois.cjs` (30 contrôles, `--prouve` 12/12 mutations) ; bancs NOUVEAUX
`colis-scan` (faux `BarcodeDetector` + fausse caméra : n° connu ⇒ Déposé, deux colis au même titre ⇒ seul
le n° scanné, 26 chiffres, Annuler ⇒ rien, déjà déposé, inconnu, titre tapé ⇒ rien, clavier, caméra
ouverte une fois ; 42 verts ; rouge sur origin/main ; mutations « sans forme 26 » 4, « déjà ignoré » 2,
« sans délai » 12, « par titre » 4 rouges) et `tout-imprimer` (PDF relu par pdf.js : 6 bordereaux dont
Vestiaire, ordre des groupes de l'écran, d'un seul tenant, N° « à vérifier » demandé, titre + N° sur
chaque page ou sa fiche ; 24 verts ; rouge sur origin/main ; mutations « sans ordre » 7, « sans Vestiaire »
6) ; `lot-bordereaux` VERT (rouge sur main) — son contrôle « la plus ancienne en bas » devient « l'aperçu
suit l'ordre des colis de l'écran » (choix n° 2) ; `retours-stock` mis à la règle (les retours vivent dans
Envoyés ; 9307 : carte, rien sans tap, N°80 gardé, présent, aucun numéro neuf) : 28 rouges sur origin/main,
vert après.

## 3 novembre (soir) — Les villes des colis à retirer : lues, reconnues, jamais devinées (branche `claude/villes-colis`)

Julien (3 nov., 18 h 59) : « pour les colis ce n'est pas encore parfait, il ne reconnaît pas les
villes, c'est chiant, l'app doit être intelligente ».

**Mesuré sur sa base (lecture seule, 30 jours ; aucune donnée réelle dans le dépôt).**
Les 47 e-mails « disponible » (`email_track_*`, statut `available`) :

| forme du lieu rangé | e-mails | ville avant | cause |
|---|---|---|---|
| consigne **Vinted Go** « Consigne Vinted Go, <enseigne>, 13 Rue … » (19 Kusmi Tea, 3 Speed Queen) | 22 | **aucune** | Vinted Go n'écrit JAMAIS de code postal (e-mail : « … / 13 Rue Saint-Vincent / Vannes, France » ; suivi : « 13 Rue Saint-Vincent, Vannes, FR ») ; `villeDuPoint` ne lisait la ville qu'APRÈS un code postal ⇒ « Vannes » LUE était jetée |
| Mondial Relay **nom seul** (« TABA'VAP » 6, « PHONE CASH » 2, « LOCKER 24/7 SUPER U » 1) | 9 | par la relecture du texte gardé (2 nov.) seulement | ligne vide entre chaque ligne de l'e-mail ; le texte gardé existe pour les 9 |
| code postal + ville (Mondial Relay « …, 35990 CANCALE » 8, Chronopost « …, 56000 VANNES » 4) | 12 | oui | — (casse « CANCALE »/« Cancale » déjà ramenée) |
| aucun lieu (dont « Où vous livrer en cas de point indisponible ? » rangé « arrivé ») | 4 | — | rien à lire : « Lieu à confirmer » (juste) |
| code postal SANS ville | 0 | — | jamais vu chez lui (forme tenue quand même) |

Les 26 conversations (`panel_colis_relais`) et les ~70 e-mails Vinted « t'attend / livré dans le
Point Relais » portent TOUS code postal + ville (« Kusmi Tea, 13 Rue Saint-Vincent, 56000 Vannes,
France ») — ils décrivent les MÊMES points que les e-mails Vinted Go sans code postal.
Les 18 colis comptés ce soir (`vrm_colis_retirer`) : 8 Maison de la Presse (Cancale), 2 consignes
Kusmi Tea, 4 arrivées Vinted (Speed Queen ×2, Kusmi ×2), 1 locker Super U (nom seul), Terra Cbd,
Tabavap (conversation), 1 sans lieu. Les 2 consignes Kusmi n'avaient une ville que par CHANCE (deux
autres colis du même nom avec code postal présents au même moment, `regrouperRelais`) ; sans eux,
« Vannes » disparaissait du sélecteur. Et **choisir une ville CACHAIT** « Lieu à confirmer » et tout
point sans ville. Sur `cleanLieu`, `\b` ignorait les lettres accentuées : « BretonnièRe », « ThÉ ».

**Correctif — une règle, `src/villeRelais.js`** (pure ; le serveur ne range rien par ville : aucune copie) :
- `normVille` : casse, accents, tirets, apostrophes, « St »/« Ste », CEDEX, arrondissements de
  Paris/Lyon/Marseille ; un pays ou un nombre n'est pas une ville. `joliNomVille` : la plus lisible des
  écritures LUES (« Saint-Malo » plutôt que « ST MALO »), jamais un accent ajouté.
- `villeDuPoint` : la ville LUE, avec ou sans code postal ; code postal seul ⇒ la **table officielle**
  (Base Adresse, `type=municipality&postcode=` exact, déjà dans la CSP ; `communesDepuisBan`, rangée
  dans `vrm_cp_communes_v1`) — une commune ⇒ son nom, plusieurs ⇒ **le code postal seul (« 35350 »)** ;
  table pas encore lue ⇒ la ville du géocodage SÛR au même code postal (`jugerBan` rend maintenant
  `ville`/`cp` du résultat ; un repère rangé sans eux est recherché une fois) ; sinon « 29000 ».
- `villesDesPoints` : une ville = un bouton, le nombre = colis COMPTÉS de ses points ; deux homonymes de
  deux départements = deux boutons ; `pointsSansVille` les nomme.
- `registrePointsConnus` + `completerParPointConnu` : un lieu sans code postal reprend l'adresse du
  MÊME point déjà lu (tous les `email_track_*` quel que soit l'état, toutes les conversations, les
  lectures `transp_*`) — même nom propre, même transporteur et même compte quand les deux sont connus
  (« autre » = pas su), même rue / même ville quand le lieu les donne — **seulement si ce nom ne désigne
  qu'UN point connu** ; deux points du même nom ⇒ rien ; un conflit d'adresses (`lieuConflit`) ⇒ rien.
- `lieuLePlusComplet` / `memePoint` : deux sources du MÊME colis (même n° de suivi — `fusionLignesMemeSuivi`
  —, ou la conversation de SON achat relié par identité) qui nomment le même point : l'adresse complète
  gagne ; deux points différents ⇒ rien d'échangé.
- `regrouperRelais` : un lieu sans code postal ne rejoint plus le même nom dans une AUTRE ville ni à une
  AUTRE rue (le « reste (2) » du 2-3 nov.).
- `src/CarteRelais.jsx` : `villeDuPoint`/`villesDesPoints` = la règle + ses deux sources de CE navigateur
  (la carte sombre de Colis et le sélecteur lisent la même) ; `useCommunesCp` ; les repères de TOUS les
  points ; une ville choisie garde « Lieu à confirmer » et met un point sans ville dessous, AVEC son nom
  (les sections disent le nombre de la ville, comme la carte sombre) ; `data-relais-ville` sur chaque point.
- `src/App.jsx` : registre et complétion dans les cartes « À retirer » (e-mails, conversations, à vérifier,
  à confirmer) ; `titleCasePR` sans `\b` (majuscule seulement en début de mot).

**Résultat sur ses formes** : 43 des 47 e-mails du mois ont une ville par la règle (avant : 21, et 0
consigne Vinted Go) ; les 4 restants n'ont aucun lieu écrit ⇒ « Lieu à confirmer ». Ce soir : 17 des 18
colis comptés ont une ville sans dépendre d'un autre colis (Cancale 9 · Vannes 8) ; le 18e est l'e-mail
« Où vous livrer en cas de point indisponible ? » (n° 79566801) rangé « arrivé » à tort — classement à
revoir (hors de ce chantier : le suivi Mondial Relay le dit encore « en route »).

**Preuves** : `scripts/audit-villes-colis.cjs` EXÉCUTE la règle sur des lieux fabriqués de chaque forme
(A clé de ville · B ville d'un point · C sélecteur · D point connu · E deux sources · F bout à bout · G
autre ville · H branchement) : 50 verts ; **32 rouges sur origin/main 300d030c** (`--racine`, ancien
`villeDuPoint` de CarteRelais) ; 7 mutations rouges (CP à plusieurs communes deviné 3 · homonyme pris 3 ·
ville sans CP jetée 4 · transporteur ignoré 1 · « St » ≠ « Saint » 3 · autre ville rejointe 1 · adresse
la moins complète 1). Banc NOUVEAU `scripts/bancs/colis-villes.cjs` (390 tactile + 1512) : 46 verts,
**30 rouges sur le build d'origin/main** (on y voit « Cancale 3 · Saint-Malo 1 · St Malo 1 », ni Vannes
ni Huelgoat ni 35350, « ThÉ Bleu ») ; mutation « point sans ville caché » ⇒ 2 rouges ; captures regardées.
`colis-retirer-propre` : son attendu « pas de Lieu à confirmer quand une ville est choisie » est
INVERSÉ (il doit rester visible) — 117 verts. Verts : `retrait-autre-ville`, `colis-colonnes`,
`journee-photos`, audits `relais-carte`, `vintedgo-adresse` (regex du branchement mises à la nouvelle
signature `lieuDeLigne(t, a)`), `colis-retrait`, `codes-retrait`, `retrait-fiable`, `achat-attend-relais`,
`coherence`, `identite`. `retrait-carte` (3) et `retrait-relais-carte` (6) : rouges À L'IDENTIQUE sur
origin/main (anciens écrans d'avant Colis en onglets), non touchés.

**Geste de Julien** : aucun. Rouvrir Colis → À retirer : un bouton par ville, la consigne Vinted Go
sous Vannes, « Lieu à confirmer » toujours là quand une ville est choisie.
## 3 novembre (soir) — Le tampon LIBRE : le poser où on veut, même sur du texte (branche `claude/tampon-libre`)

Julien, 3 nov. 18 h 59 : « il faut améliorer le positionnement du tampon sur le bordereau : on doit
pouvoir être LIBRE de le mettre où on veut, MÊME SUR DU TEXTE, si l'espace blanc choisi par VRM
n'est pas au bon endroit ».

**Avant** : l'aperçu `BordPlacer` (ouvert APRÈS l'impression, par « Prévisualiser et ajuster le
numéro ») ne prenait qu'un point touché, le revérifiait sur les pixels et le REFUSAIT s'il tombait
sur du texte (`strict`), avec une longue phrase d'explication ; `posForFormat` rendait toujours
`null` (aucune mémoire) ; la taille n'était pas réglable.

**Livré** (App.jsx, bloc « LE TAMPON DU BORDEREAU » + « OÙ POSER LE TAMPON DE CETTE IMPRESSION » +
`PlaceurTampon`) :
- **Choix à la main** = `{ vx, vy, vw, v }` : coin haut-gauche et largeur du cartouche en fractions
  de la page AFFICHÉE (rotation /Rotate comprise : Vestiaire 270), `v` la variante de cartouche.
  `tamponnerBordereau(…, { choix })` le pose TEL QUEL (`placeLibreTampon`, issue `libre`), jamais
  refusé, borné à la page et à la taille lisible (N° ≥ 9 pt, titre ≥ 5 pt), avec un **fond blanc
  opaque** sous le texte (seulement en libre : la zone libre automatique est déjà blanche). `strict`
  est retiré.
- **L'aperçu** (`PlaceurTampon`, feuille en portail, `FermeAuRetour`, z `Z_CONFIRMATION`) s'ouvre AU
  CLIC « Imprimer » quand la forme n'a pas de place gardée : page rendue par pdf.js, cartouche rendu
  par pdf.js (ce qu'on voit est ce qui s'imprime) à la place choisie par VRM (sinon « Fiche colis »,
  cadre fantôme). Glisser (doigt/souris), toucher la page pour l'y poser, poignée 44 px ou pincement
  pour la taille, flèches et + / − au clavier, aimantation à 10 px des bords. Puce ambre « Recouvre le
  code-barres » (`zonesCodesTampon` : cases de 6 pt à 28-80 % d'encre et alternances ≥ 0,25/pt,
  groupes ≥ 24×12 pt — un gros texte gras peut être pris pour un code : ce n'est qu'une puce). Aucun
  texte explicatif ; « Toujours ici » (coché), « Revenir au choix de VRM », Annuler, Imprimer.
- **Forme** (`formeTampon`) = transporteur (`typeBordereau`) · format de la page tamponnée (A4, 10×15,
  A5, sinon mm) · orientation · `r270` si tournée · `th` si étiquette découpée en thermique. Nom lisible
  en tête de feuille (« Mondial Relay A4 », « Chronopost A4 paysage tourné »).
- **Mémoire** `vrm_tampon_positions` (SYNC_KEYS) : `{ [forme]: { vx, vy, vw, v, at } }`. « Toujours ici »
  la range ; « Revenir au choix de VRM » + « Toujours ici » l'efface. `positionTampon(forme)` la rend
  (le lot « Tout imprimer » la lit : `choisirTampon({ apercu: false })` dans `mergeAndDownloadBordereaux`).
- **Chemins** : `poserBordereau(…, { choisir })` et `poserEtiquettesThermiques(…, choisir)` demandent la
  place pour la page À TAMPONNER (la page 1, ou chaque étiquette 100×150 en thermique). Une vente
  (`processBordereau`), bordereau + facture (`printBordAndInvoice`), Leboncoin, Vestiaire, Stock
  (`annotateAndDownloadBordereau`, `apercu` vrai par défaut) ; un lot sans aperçu. eBay : aucun chemin
  d'impression de bordereau dans VRM (étiquettes eBay). Équipe (`imprimerBordereauEquipe`) inchangée.
  « Déplacer le tampon » (modale du résultat, Colis et Leboncoin, aussi en thermique) rouvre l'aperçu
  (`apercu: 'force'`). Annuler ⇒ `TAMPON_ANNULE`, rien imprimé, aucun message d'erreur.
- **Le PDF rangé n'est jamais modifié** (la copie chargée est tamponnée). Fiche colis : dernier recours
  si rien n'est choisi et qu'aucune zone libre n'existe (inchangé).

**Preuves** : `scripts/bancs/tampon-bordereau.cjs` étendu (section « tampon LIBRE », `BANC_SEUL=libre`) :
sur une A4 couverte de texte le N° est à ±2 pt de la place choisie, fond opaque (0 px du texte
d'origine visible dans le cadre, 0 px changé hors du cadre), pages /Rotate 270 et 90 justes, thermique
sans fiche, « Toujours ici » ⇒ même forme sans aperçu + lot à la même place, autre forme ⇒ auto,
« Revenir » oublie, Annuler n'imprime rien, octets reçus intacts, code-barres et QR détectés, adresse
non : **34 verts** ; code d'avant rouge ; mutations `rotationIgnoree` 4, `sansFond` 1,
`memoireIgnoree` 3 rouges. Formes existantes : vertes (le fond blanc en zone automatique effaçait 4 px
de bruit du « scan » : fond réservé au libre). `scripts/bancs/tampon-libre.cjs` (NOUVEAU, app construite,
pdf.js du dépôt servi à la place du CDN, 390 px gestes tactiles CDP + 1512 px souris) : aperçu au clic,
forme nommée, place auto dans un blanc, glissé sur le code-barres ⇒ puce, sur le texte ⇒ y reste,
aimantation, poignée / pincement, mini lisible, PDF imprimé = titre à la place et à la taille choisies
(±2,5 pt), une page, place rangée, second clic sans aperçu au même endroit : **19 + 19 verts** ; code
d'avant rouge (aperçu absent). Voisins adaptés (ils cliquent « Imprimer » dans l'aperçu) :
`ventes-bordereau`, `vestiaire-parite`, `lbc-bordereau`. `scripts/tests/bordereau-placement-interface.cjs`
retiré (il testait `BordPlacer`, supprimé). **Non mesuré** : un vrai iPhone (gestes Safari), une vraie
impression.
**Constaté en passant (non corrigé, autre règle)** : une vente à poster lue AVANT sa transaction reçoit un N°
auto (`autoAssigned`, règle des ventes à poster), remplacé par celui de son annonce quand la transaction
arrive ; et le N° d'une vente Vestiaire n'est donné qu'au passage de son écran. Pendant cette fenêtre, un
lot ouvert porte d'autres N° : le garde-fou `verifierContexte` (empreinte N° comprise) ARRÊTE alors le lot
(« Un article, son numéro ou son état a changé ») — rien n'est imprimé avec un N° faux. Le banc
`tout-imprimer` attend la fin de ces lectures avant d'ouvrir le lot. Après la fusion du tampon libre
(#998), le lot passe par `mergeAndDownloadBordereaux` → `choisirTampon({…, apercu:false})` : chaque
bordereau sort à la place gardée pour SA forme (`vrm_tampon_positions`) — audit `colis-trois` 2g.

## 4 novembre — Le lot de bordereaux : Vestiaire et Leboncoin cochables, le tampon sur une sélection (branche `claude/selection-bordereaux`)

Julien (3 nov., 21 h 08) : « je n'ai pas la possibilité de sélectionner la vente de Vestiaire Co et de Leboncoin quand
je veux imprimer les bordereaux, c'est un pb ; pareil pour le tamponnage, on doit pouvoir le faire quand tous les
bordereaux sont sélectionnés ».

**Mesuré dans le code d'avant** : la seule sélection de bordereaux est l'aperçu de « Tout imprimer » (aucune
sélection dans Ventes). Une vente Vestiaire n'y entrait que si son bordereau était DÉJÀ rangé (`v.bordereau.id`) ;
une vente Leboncoin que si l'extension de CE navigateur savait lire le PDF (`extSait('lbcpdf') === 'ok'`) ET que
le lien était lu — au téléphone, jamais. Sinon : pas de ligne du tout, rien à cocher. eBay : absent. **Mesuré en
base (lecture seule)** : 1 vente Vestiaire à envoyer, bordereau rangé ; les 3 ventes Leboncoin « Paiement
effectué » ont un lien de bordereau mais leur colis est `finished/delivered` (pas à poster aujourd'hui).
**Fait** :
- `src/lotSelection.js` (pur) : `ligneLotAutre` — Vestiaire et Leboncoin ont TOUJOURS leur ligne, cochable ;
  `pdf` dit si le bordereau est là (Vestiaire : rangé ; Leboncoin : lien lu ET extension ici) ; eBay = ligne grisée
  « eBay », jamais cochable (§2.8) ; `cochesParDefaut` (avec bordereau, ni ancienne ni déjà imprimée),
  `selectionImprimable` (jamais eBay), `texteSansBordereau` (« 2 sans bordereau : N°13 Pochette, Golf »).
- Aperçu : « Sans bordereau » en ambre sur la ligne, « eBay » à la place de « Contrôlé », « Tout sélectionner »
  sans eBay. Une ligne cochée sans PDF part au lot et le message la NOMME (jamais un vide).
- Tampon sur une sélection : `choisirTampon` reçoit une mémoire `deja` PARTAGÉE par le lot
  (`mergeAndDownloadBordereauxBrut`) ⇒ la feuille `PlaceurTampon` s'ouvre UNE fois par forme (transporteur +
  format + orientation, `formeTampon`), sur le PREMIER bordereau de cette forme dans l'ordre du lot ; la place
  choisie vaut pour les autres bordereaux de la même forme ; « Toujours ici » la garde (`vrm_tampon_positions`) ;
  une forme gardée ne redemande plus, sauf « Placer le tampon » (bouton de l'aperçu, `apercu: 'force'`).
  « Annuler » arrête TOUT le lot (l'erreur n'est plus avalée comme un PDF raté) : aucun PDF.
**Preuves** : `scripts/audit-selection-bordereaux.cjs` (14, `--prouve` 9/9) ; banc NOUVEAU
`scripts/bancs/selection-bordereaux.cjs` (Vinted Mondial Relay ×2 + Chronopost, Vestiaire avec et sans bordereau,
Leboncoin sans extension, eBay ; 390 tactile, 1512 clair, 1512 sombre ; PDF relu par pdf.js) : 54 verts ; rouge sur
origin/main (11 rouges) ; mutations « place par bordereau » 3, « eBay cochable » 3 rouges. `lot-bordereaux` et
`tout-imprimer` passent désormais par la feuille (un type sans place gardée) ; `lot-bordereaux` lit « 1 sans
bordereau : Paire C… ». `fusion-echelle --verifier` vert.
**Reste** : au téléphone, un bordereau Leboncoin reste « Sans bordereau » (le PDF ne se lit que par l'extension
de l'ordinateur) ; la course des N° (vente lue avant sa transaction) demeure — le banc sème les N° sur l'appareil.


### Litiges, retours et réclamations avec leur délai (3-4 novembre, branche `claude/litiges-recherche`)
Demande : une ligne par litige / retour / réclamation en cours, avec la DATE LIMITE (seulement si elle est lue) et LE geste (un lien vers le site, son clic).
- **Mesuré (lecture seule, 3 nov.)** :
  - e-mails Vinted gardés `email_inconnu_*` (« aucune règle ne le reconnaît ») : « Action requise : problème avec la commande « … » » (5, sept., au VENDEUR, AUCUNE date : « Nous avons suspendu la commande jusqu'à ce que tu le fasses » ; « sous 5 jours ouvrés » est le délai de l'acheteur) ; « L'acheteur souhaite annuler son achat ! » (3, oct., aucune date) ; « Retourne ta commande d'ici le 14 oct. : … » (3, à l'ACHETEUR, date dans le SUJET, sans conversation) ; « Demande de remboursement » (7, `vinted@vinted.fr`, compte bloqué — pas un litige de commande, écarté) ;
  - identité : le lien `links.vinted.com/t/<base64>` → `/inbox/<id>` = `conversation_id` de la commande (= `user_msg_thread_id` de la transaction) : **5/5 litiges et 3/3 annulations retrouvent leur commande** ; les 3 annulations sont aujourd'hui remboursées (closes) ;
  - transactions 440 (10) / 430 (2) : aucune date limite (champs : status, status_title, available_actions, suspending_complaint_id, shipment) ; listes : 1 achat « Transaction suspendue » (18 oct.) ;
  - eBay : **0 commande en base**, aucun retour jamais observé ; Vestiaire : 1 vente `ACTION_NEEDED` (= à expédier), aucun litige observé.
- **Règle pure** `src/litiges.js` (`litigesEnCours`, `litigeDEmail`, `limiteDuJour`, `conversationDuCorps`, `litigeDeVente`) : commande reliée PAR SA CONVERSATION (une seule, sinon personne), jamais le titre ; date seulement LUE (sujet « d'ici le … » — année de réception, ou suivante ; fin de journée Paris — ou eBay `sellerResponseDue.respondByDate`, d'après la doc, non mesuré), sinon « délai non lu » ; clos PROUVÉ par la commande (finalisée, remboursée, annulée ; annulation sur une vente déjà partie) ; e-mail sans commande de plus de 30 j ou date dépassée ⇒ `ancien` (replié, pas sur Ma journée) ; commande + e-mail = une ligne ; trois états, manques nommés. `api/_lib/ebay-apres-vente.js` lit `limite`.
- **Écrans** : Ma journée → « À faire » : une carte par identité (`data-job="litige"`, `data-litige*`), photo de la commande, « Litige · N°12 », « avant le 4 nov. » ou « délai non lu », pilule = LIEN (« Répondre ↗ », « Trancher ↗ », « Renvoyer ↗ », « Suivre ↗ », « Répondre sur eBay ») ; pressée (< 48 h, date lue) = ambre ; la carte ouvre SA vente. Le retour d'achat sans e-mail reste dit par « Renvoyer … (litige) » (pas de redite). Récapitulatif de la vente : `data-recap-litige` + le lien. E-mails lus en projection une fois / 10 min (`requeteEmailsLitiges`, `EMAILS_LITIGES_CACHE`).
- **Preuves** : `audit-litiges.cjs` 46 contrôles (vraie règle + vraie lecture eBay), rouge sur main (règle absente), `--prouve` 10/10 (titre, délai deviné, clos ignoré, pas su tu, année, deux conversations, ancien, dépassée, base64, annulation partie) ; banc `bancs/litiges-recherche.cjs` (390 tactile / 1512, clair / sombre) vert, captures regardées.
- **Reste** : le serveur (`api/email-inbound.js`) ne range ni ne notifie encore « Action requise : problème avec la commande » (relu par l'app depuis `email_inconnu_*`) ; litiges Vestiaire et forme réelle d'un retour eBay jamais observés ; `conversationVinted` de `api/_lib/achat-arrive-relais.js` utilise `Buffer` (absent du navigateur) : la relecture `arriveesRelues` ne décode pas les liens base64 côté app — à vérifier.

## Ligne déplacée telle quelle de CLAUDE.md §9 (17 nov., lot design-v2-argent, pour rester sous 59 000 octets)

- **16 nov. · Scanner un colis d'achat (lot scan-achat)** : le n° de suivi scanné (caméra, douchette, saisie) ⇒ « Dans ce colis » : photo, titre, taille · état, lot en liste (lus dans SA transaction), payé, date, vendeur ; « Ranger » (atelier d'arrivée), « Signaler un problème » (sa conversation Vinted), « Ce n'est pas ça » ; inconnu ⇒ « Colis inconnu · Relier à un achat » (SON toucher, n° gardé comme identité). Mesuré : 43 achats sur 135 (30 j) ont un n°. `2026-11-16-scan-achat.md`. Geste : aucun.


### « 978 216 » deux fois au même point, et le même point en deux cartes (27 nov., branche `claude/retrait-double-code`)
Captures iPhone de Julien (27 nov. 09:02 et 10:20, Achats → À retirer, production) : au point « Joubert Peintures »
(Vinted Go, 10 Rue du Bois Aurant, 35400 Saint-Malo) la paire « Payé 13,36 € » au code 978 216 DEUX fois — « Au point
· 20 nov. » comptée, puis sous « Pas compté dans à retirer » la même, son QR, « Date limite dépassée · à vérifier », « Au
point · 19 nov. » ; et plus bas une 2ᵉ carte « 10 Rue du Bois Aurant · Vinted Go · Saint-Malo » pour la MÊME adresse.
(La capture de 10:20 est la production : la correction de la branche n'y était pas encore.)
- **Cause (1), le colis** — forme mesurée le 23 nov. (passation `2026-11-23-retours-suivi.md`) : l'e-mail Vinted Go
  `email_track_vinted_{n°}` (code écrit « 978 216 », QR, arrivé le 19, limite LUE le 25 ; le rappel du 22 est tombé sur la
  MÊME ligne) + l'e-mail Vinted « Commande mise à jour » de SA conversation (`source: 'vinted-commande'`, `code` VIDE, sans
  limite, le 20). Jusqu'au 25, `regrouperArrivees` les réunissait (même commande). Le 25 passé, l'e-mail Vinted Go sort
  « à vérifier » (`delai_depasse`) AVANT ce regroupement, la moitié Vinted reste seule : comptée, ou (banc) « peut-être en
  double » parce que `sansIdentite` ne regarde que le code ÉCRIT sur sa ligne. La règle du 26 nov.
  (`absorberAVerifierParCode`) ne joignait que `t.code` des deux côtés : `''` ≠ `978216`. Les champs qui différaient :
  `t.code` (« 978 216 » sur l'e-mail, vide sur la moitié Vinted ; le code de la moitié est `panel_colis_relais[tx].code`),
  `suivi` (n° / vide), `arriveLe` (19 / 20), `limite` (25 / null), `source`.
- **Règle** `src/retraitPreuves.js` `reunirParIdentite` (remplace `absorberAVerifierParCode`) : une ligne comptée ou « à
  vérifier » (y compris un « peut-être en double ») et une autre qui partagent UNE identité — le code (écrit, OU lu dans la
  conversation de SA commande), le n° de suivi, la transaction — sont un colis ; refus : deux n° sans la même transaction,
  deux transactions. La ligne du transporteur fait foi (date lue), la limite lue est gardée, le colis réuni est REJUGÉ
  (`leverGarde(etatColisEmail)`) : limite lue et passée ⇒ « à vérifier » avec le badge, sinon compté une fois. Il porte
  `clesMoities` (aussi posé par `fusionLignesMemeSuivi`) : « Retiré » coche toutes ses moitiés (`clesDuColis`), une seule
  ligne grise (`attenteMail` groupé par identité), et sa commande Vinted encore « au point relais » ne revient pas seule
  (`txCoches`). Un incident du transporteur reste à part.
- **Cause (2), le point** : le lieu du SUIVI Vinted Go (« <n° et rue>, <ville> », sans le commerce) arrive coupé en nom =
  la rue, adresse = la ville ⇒ un point « seul » par colis. `src/relaisColis.js` `regrouperRelais` : cette forme devient
  rue + ville ; rue + ville sans code postal est une adresse (plus « pas encore connu ») ; deux points se rejoignent à
  ADRESSE identique (rue numérotée `normRue` + même code postal si les deux l'ont, sinon même ville) quand au plus l'un a
  un vrai nom ; deux vrais noms, une consigne et un comptoir, un autre numéro, une autre ville : deux points.
- **(3) Rappels** : vérifié, ce n'était pas la cause. La route range un rappel sur la ligne de SON n° (`rowId`), un rappel
  sans n° avec code est « info » `sansSuivi` (⇒ « à vérifier » sauf code connu), un rappel seul ne porte ni code ni QR
  (⇒ jamais compté, `emailSansCode`). `audit-rappels-colis.cjs` l'EXÉCUTE pour les 4 formes connues (+ rappel seul, rappel
  puis arrivée lue après) : 48 verts.
- **Preuves** : `audit-retrait-preuves.cjs` A8–A21 (dont 50 paires identiques jamais réunies) et C2–C11, 54 verts,
  `--prouve` 24/24 ; rouge sur origin/main (8). Banc NOUVEAU `scripts/bancs/retrait-double-code.cjs` (vrai `dist/`,
  `design-passe`, forme mesurée, 390/1512 clair/sombre) : 38 verts ; sur le build d'origin/main 21 rouges. Captures
  regardées. Tous les `audit-retrait*`, `audit-retraits-*`, `audit-identite`, `audit-codes-retrait`, audits des points :
  verts.

### 9 déc. — Colissimo déposé, encore « à déposer » (n° relu dans l'e-mail de SON bordereau, ext. 5.584.0)
**Julien** : « J'ai reçu par mail la confirmation que mon colis a été expédié de la Poste (Colissimo) et le colis est
encore marqué comme à déposer […] je l'ai déposé il y a 2 semaines. Tu as dans les mails à chaque fois le numéro de suivi,
donc tu ne dois pas pouvoir te tromper. »

**Mesuré (lecture seule, projections `meta->>`, aucune donnée réelle recopiée ici)** :
- 1 vente Colissimo du 26 nov. (compte principal) : bordereau `email_bord_{tx}` rangé SANS n° (`suivi` et `suiviPdf`
  vides), alors que le texte gardé de SON e-mail (`email_texte_{empreinte}`, résumé `{ t:'bordereau', tx }`) dit
  « *N° de suivi :* 8B… ». Les e-mails La Poste de CE n° étaient tous arrivés et rangés (adresse de réception juste,
  `sens: 'sortant'`) : « Votre colis est déposé ! » le 1er déc., « en route » le 2, « livré » le 3. Aucun ne pouvait
  désigner une vente : le n° n'était porté par aucun bordereau.
- Le maillon cassé, trois fois : (1) la réception d'avant le 29 nov. ne lisait pas l'ID13 Colissimo (le correctif du
  29 nov. ne vaut que pour les e-mails reçus APRÈS) ; (2) l'étiquette relue (`vrm_bord_transporteurs.pdf[tx]`) dit
  « colissimo » sans n° ; (3) la relecture des anciens textes (`passeTransporteursAnciens`) sautait tout bordereau qui a
  déjà un transporteur, et ne cherchait qu'un n° Mondial Relay (`suiviMondialRelayLu`) — et l'app n'acceptait d'elle
  que 8 chiffres (`transporteurRelu`).
- 1 vente Colissimo du 1er déc. : n° bien rangé, e-mail La Poste « déposé » du 8 déc. ⇒ déjà sortie par la règle
  existante (`raisonDepartVente`, type `email`). Aucun changement pour elle.
- Pas de suivi transporteur Colissimo (`DEPART_CARRIERS` = Chronopost, Vinted Go, Mondial Relay ; l'API La Poste veut
  une clé, §2.9). Le détail de transaction rangé (1 483 lignes) ne porte AUCUN `tracking_code` ; aucune conversation
  rangée ne contient ces n° : la conversation n'est pas une source utilisable aujourd'hui.

**Corrigé à la racine (une règle, un propriétaire)** :
- `api/_lib/transporteur-bordereau.js` `suiviBordereauLu` / `suiviBordereauDuTexte` : LA règle du n° écrit dans
  l'e-mail du bordereau (deux lettres en MAJUSCULES, puis ID13 Colissimo, puis 8 chiffres Mondial Relay, gras
  « *…:* » compris ; un code-barres de 26 chiffres n'est pas un n°). `parseBordereauEmail` l'appelle (réception) ;
  `suiviPourTx` aussi (relecture).
- `api/_lib/transporteur-anciens.js` : un bordereau SANS AUCUN n° (ni e-mail, ni étiquette, ni étiquette relue, ni
  n° relu) est candidat même s'il a un transporteur — son transporteur n'est jamais retouché ; « cherché sans rien
  trouver » noté par règle (`suivisVus[tx].g = REGLE_SUIVI_TEXTE`), relu une fois si la règle monte ; deux n°
  différents, texte coupé sur le n° ⇒ rien ; lecture ratée ⇒ rien écrit. `transporteurRelu` (app, widget, rappels,
  lecture transporteurs) accepte toute forme de la règle (`formeSuiviBordereau`), jamais à la place d'un n° rangé.
- Le départ lui-même reste `raisonDepartVente` (api/_lib/depart-vente.js) : l'e-mail du transporteur pour le n° EXACT
  du bordereau de CETTE transaction, jamais un titre ; n° ambigu (deux ventes, ou aussi un achat) ⇒ rien.
- Extension 5.584.0 : le bloc « déposé ⇒ En route » du panneau lit aussi `parTx[tx].s` (même fusion que l'app).

**Après la correction (mesuré en lecture)** : 1 vente de Julien passe de « à déposer » à « partie » (celle du 26 nov.),
au premier passage du cron du matin (20 bordereaux par passage, les plus récents d'abord).

**Preuves** : `scripts/audit-transporteur-anciens.cjs` T10–T12 (vraie route `api/ship-reminders.js` + `api/widget.js`
sur un faux PostgREST à la forme mesurée : 50 ventes Colissimo au même titre, UN e-mail « déposé » ⇒ 49 restent ;
chaque n° relu = celui de SA transaction ; textes illisibles ⇒ rien écrit ; ligne relue illisible ⇒ elle reste ;
bloc du VRAI background.js exécuté) : 54 verts ; sur origin/main 8 rouges (le widget compte 50). `--prouve` : toutes
les mutations rougissent (dont « transporteur rangé ⇒ n° jamais relu », « ID13 non lu », « app 8 chiffres seulement »).
`audit-depart-mondialrelay` : ancre de mutation remise sur la règle partagée (et celle de `ambigu`, périmée).
**Geste de Julien** : installer l'extension 5.584.0 (le panneau) ; l'app et le widget se corrigent seuls après le cron.

## 14 déc. 2026 — Vinted « <titre> a été livré » : le nouvel e-mail du code de retrait (vinted-go-codes)

**Demande de Julien** (capture d'un e-mail Vinted Go) : « Regarde pour les codes de retrait, Vinted Go, j'ai
l'impression qu'ils ont changé de forme. Donc tu dois être capable de t'adapter à tout type de mail… c'est le nouveau. »

**Mesuré (lecture seule, projections, 14 déc.)** : UN e-mail de cette forme dans la base, reçu le 14 déc. de
`no-reply@vinted.fr` (pas de `vintedgo.com`), rangé `email_inconnu_*` « aucune règle ne le reconnaît » (journal :
« ignoré », « à vérifier »). Aucun autre e-mail gardé ne porte « utilise ce code » (0 dans `email_texte_*` à part
lui). Forme :
- sujet « <titre de l'article> a été livré » ;
- corps : préheader « Récupère ton colis à l'adresse suivante : <NOM>, <VILLE>, <CP> » (sans point, suivi de
  caractères zéro-largeur), titre « Ton colis a été livré », l'article et son prix, la même phrase d'adresse (coupée à
  76 colonnes, point final), « Code de retrait » + image QR hébergée (alt « Code de retrait »), puis
  « Ou utilise ce code : », une ligne vide, et le CODE SEUL (forme lettre + 5 chiffres) ; HTML : deux `<p>` ;
- AUCUN n° de suivi en clair : seulement dans le lien « Consulte les informations de suivi du transporteur »
  (`links.vinted.com/e/t/<base64>` ⇒ `vintedgo.com/tracking/<n°>`) ; la conversation dans « Accéder à la
  conversation » (⇒ `vinted.fr/e/conversation?id=<uuid>`, forme nouvelle : l'ancienne était `/inbox/<id>`) ;
- aucune date limite.
Le même colis avait déjà sa ligne par l'e-mail Vinted Go « Libère de la place dans la consigne… #<n°> » reçu
15 min plus tard (code, lieu, date limite) : le colis n'était pas perdu, mais le nouvel e-mail était muet.

**Trois défauts** :
1. `detecterTransporteur` : un e-mail de Vinted (hors `shipping@`) n'est un colis que si son SUJET dit « colis /
   point relais / code de retrait… » — « a été livré » non ⇒ « inconnu ».
2. Rangé colis, il aurait été PIRE : « livré » du sujet ⇒ `delivered` (etat-colis-email.js, le sujet prime) ⇒ « un
   retiré reste retiré » ⇒ le colis sortait de « À retirer », et `finDeLigne` (sujet + étiquette) l'aurait dit fini.
3. Ni le n° (dans le lien), ni le lieu (« à l'adresse suivante : ») n'étaient lus.

**Correction** (`api/_lib/livre-au-point.js`, pure, navigateur et Node) :
- le SUJET d'abord : « … a été livré(e) » et ses sœurs (has been delivered, ha sido entregado, è stato consegnato,
  wurde zugestellt, is bezorgd, foi entregue, został dostarczony), préfixe TR/Fwd/Re toléré ;
- le CORPS doit le constater au point : un code après « utilise ce code » (FR, EN, ES, IT, DE, NL, PT, PL ; même
  ligne ou la prochaine ligne non vide, une ligne faite d'invisibles comptant pour vide ; gras `*…*`, groupes
  « 731 204 » joints ; forme `estFormeCodeRetrait`) OU l'invitation « récupère ton colis » (et sœurs). Ni l'un ni
  l'autre (livré à domicile) ⇒ rien, l'e-mail reste gardé comme avant. Deux codes différents ⇒ aucun ;
- le n° : un seul n° d'un lien de TRANSPORTEUR connu (vintedgo `/tracking/`, mondialrelay, chronopost, laposte),
  décodé des liens de mesure Vinted (`decoder64`, celui de l'arrivée d'un achat) ; ≥ 6 chiffres ; sinon aucun ;
- le lieu : après « à l'adresse suivante : » jusqu'au point final / à la ligne vide / au code postal.
Branchement (`api/email-inbound.js`) : `detecterTransporteur` reconnaît la forme (transporteur = l'hôte du lien,
sinon « autre ») ; `parseCarrierEmail` prend le n° du lien, force « disponible » (toutes langues), lit le code
(`codeApresUtilise`, seulement pour un colis disponible — un « Use this code: SAVE20 » d'une pub n'est jamais lu),
le lieu, et le titre comme LIBELLÉ (`artTitle`). La ligne est `email_track_vinted_<n°>` : LA MÊME que l'e-mail
Vinted Go du colis (un colis, une ligne, par identité), date limite gardée, un retiré ne redescend jamais.
`etat-colis-email.js` : un sujet qui ne dit QUE « a été livré » (sans retiré / récupéré / remis / domicile) cède au
texte quand celui-ci constate l'arrivée (`lire(texte) === 'available'`) — vaut pour l'e-mail ET pour la ligne
rangée relue (sujet + étiquette « Arrivé au point de retrait », `finDeLigne`, `relireLigneSuivi`) ; « Livré /
retiré » reste retiré, « livré à votre domicile » reste livré.

**Preuves** : `scripts/audit-vinted-livre-code.cjs` EXÉCUTE la vraie route contre une fausse base, sur des e-mails
FABRIQUÉS de cette forme (texte ; HTML seul avec deux `<p>`, `&nbsp;`, `&#39;` ; MIME quoted-printable ; majuscules,
même ligne, astérisques ; insécables et zéro-largeur ; EN/ES/IT/DE ; avec l'e-mail Vinted Go dans les deux ordres ;
retiré ; domicile ; deux codes ; sans lien ; pub « SAVE20 » ; ancienne forme Vinted Go ; écriture ratée ⇒ 503) :
30 verts ; sur origin/main (git archive) 21 rouges ; `--prouve` 11/11 mutations rouges.

**Déjà reçu** : un seul e-mail de la forme ; son colis est déjà à retirer par l'e-mail Vinted Go du même n° (code,
lieu, date limite). Rien à rejouer. Si Julien veut le voir rangé lui aussi, le geste existant est de le refaire
passer par le script Gmail (le transfert rejoue la route) — aucune écriture SQL.
**Geste de Julien** : aucun.

### Le point relais et le transporteur de chaque achat dans la Liste (16 déc., branche `claude/relais-photo-achat`)
Demande de Julien (relayée) : voir DANS QUEL point arrive chaque colis acheté, les bons transporteurs, la photo de l'annonce à côté
de chaque colis à retirer.
- **Vérifié, déjà juste** : la photo à côté d'un colis « À retirer » est celle de SA commande, reliée par identité (conversation,
  n° de suivi lu dans l'expédition Vinted depuis la 5.372/5.403, code de retrait — `commandeDuColisRegle`) ; sans identité, pas de
  photo et « Contenu pas encore lu · ouvre vinted.fr sur … » (banc `retirer-nom-paire` 44/44 vert, captures regardées). La « photo du
  CODE » reste impossible (§ ci-dessus) ; la chaîne colis → transaction → photo, elle, existe.
- **Trouvé (sonde sur la forme du banc `achats-suivi-complet`, build de main)** : Achats → Liste (le tableau d'AchatsV3, ordinateur)
  laissait VIDES la case transporteur d'un achat sans n° lu et la case point d'un achat dont seul le TRANSPORTEUR donne le point
  (Mondial Relay « disponible » au Tabac du Banc, sans e-mail) — alors que « Points relais » le comptait à ce point.
  ⇒ `Comptabilite.jsx` : sans lieu d'e-mail, le point de la ligne vient de la ligne du transporteur de SON n°
  (`lieuCompleteParTransporteur`, disponible ou retiré) ; `AchatsV3.jsx` `RangeeTableau` : le point avec son adresse (horaires lus en
  infobulle), « Pas encore dit » + SA raison au survol, « Pas encore connu » pour un achat en route sans point (raison au survol) ;
  téléphone : « Point pas encore connu » gris sur la ligne du transport (jamais pour un achat fini). Rien n'est deviné.
- **Transporteurs** : `cleTransporteur` rangeait « DPD Pickup » chez Chronopost (« pickup » testé avant les marques) ; idem
  `carrierLisible`, `lienPublic` et une copie dans `extractPickupPoints` (qui mettait DPD chez Chronopost en dur, remplacée par la
  règle commune). « Pickup » seul reste Chronopost, testé en dernier ; `carrierKey` (App.jsx) le connaît aussi.
- **Preuves** : `audit-transporteurs-parfaits` P1–P3 (3 rouges sur origin/main, 22 verts) ; banc `achats-suivi-complet` C1/C2 réécrits
  pour la Liste d'AchatsV3 (les anciens sélecteurs `[data-achats-tableau]` ne trouvaient plus rien : 0/12) — verts aux deux tailles ;
  R1/A1 (« Argent à revenir », l'écran a bougé) restent rouges, antérieurs, non traités ici.

## « Pickup » : Chronopost ou DPD, et de vraies statistiques par point relais (16 déc., suite)

Julien : « Les DPD pickup, souvent, c'est Chronopost. Donc fais-le bien. Et fais des vraies statistiques par relais. Et fais
mieux. » Puis : « Juste le plus utilisé » et « Une répartition en camembert ».

**Le réseau Pickup.** « Pickup » est le réseau de relais de Geopost, partagé par Chronopost et DPD : le mot ne prouve aucun des
deux. Mesure : la base de production n'était pas joignable depuis cette session (le seul projet Supabase visible n'est pas celui
de VRM) ; on s'est appuyé sur la mesure déjà faite le 13 nov. (`2026-11-13-lot89-suivi-transporteurs.md`) : DPD et Chronopost
Pickup rangés en **14 chiffres** (aux deux), seule la forme XW/ZW + 9 chiffres + TS/SP est PROPRE à Chronopost (le S10 « …FR »
est aussi Colissimo). Aucune forme nouvelle n'a été ajoutée sans mesure.
- `cleTransporteur('Pickup')` ⇒ `null` (« Chronopost Pickup » ⇒ chronopost, « DPD Pickup » ⇒ dpd : la marque NOMMÉE) ;
  `estPickupAmbigu`, `CLE_PICKUP`, `NOM_PICKUP` (src/transporteursVisuels.js, clé i18n `transp.pickupAmbigu`).
- `transporteurDuColis` sur le réseau Pickup : la réponse de SA page de suivi (ligne `transp_` LUE) → la forme propre du n° →
  l'e-mail du MÊME n° → la marque écrite par la plateforme → sinon `{ cle: null, nom: « Pickup (Chronopost ou DPD) », ambigu:
  'pickup' }` ; `cleStatTransporteur` le range à part (`pickup`), jamais « Chronopost ».
- api/email-inbound.js `transporteurPickupDuMail` : le DOMAINE de l'expéditeur (chronopost.fr / dpd.*), puis le LIEN de suivi
  du corps quand un seul des deux domaines paraît, dans un e-mail dont le sujet parle de colis ; un e-mail Vinted hors adresse de
  suivi ne compte pas. Un e-mail de DPD qui cite Chronopost reste DPD.
- `carrierLisible('Pickup', n)` DEMANDE toujours Chronopost (sa réponse est la preuve) ; `lienPublic` ne donne le lien Chronopost
  à « Pickup » que sur SA forme propre ; `carrierKey` (App.jsx) ne range plus « Pickup » en Chronopost, `carrierName` le dit.
- Contrôle : `audit-transporteurs-parfaits.cjs` bloc « P le réseau Pickup » (P1–P12), 4 mutations attrapées (`--prouve`).

**Achats → Points relais.** src/statsPointsRelais.js : par point, la tendance (colis et part sur 30 j, 90 j, 4 mois, comptés
depuis maintenant ; « en hausse / en baisse » à 5 points d'écart, 3 colis au moins), la courbe (colis par semaine sur 17 semaines,
à la date de SA commande — la date d'arrivée n'est pas toujours lue), les retours (seulement sur les lignes qui portent `ret`,
publié depuis ce lot ; sinon « — »), le dernier colis, ses transporteurs ; `plusUtilise` (seul en tête, sinon rien) ; le donut
(5 points + « Autres » + « point pas encore lu », le cercle = tous les colis : les parts sont celles de la liste). « 4 mois » vaut
maintenant 120 j (c'était « tout »). Le plus rapide / le plus lent : retirés à sa demande. Donut (PointsRelais.jsx) : midi, sens
horaire, écart de la couleur de la carte, crans d'ardoise `--pr-d0..4` (clair et sombre, validés par le skill dataviz : écart
voisin ≥ 15 en vision normale), « Autres » hachuré, légende nom · nombre · % ; toucher une part ou une ligne de légende met le
point en avant dans la liste (ouvert, amené à l'écran). Aucun point lu ⇒ « — » et la raison. Sous la rangée d'Achats, plus de
« Ouvre Achats pour compter tes colis » (on y est) ; le trou de 80 px sous la rangée est retiré (v4.css).
Revue « plus qualitatif » : la légende EST la liste (une rangée par point : pastille, nom, « Le plus utilisé » en petite étiquette,
adresse, nombre, % ; touchée, elle déplie le détail) ; « 13 colis » n'est plus écrit qu'au centre du donut (en-tête et « sur 13 colis »
retirés) ; chaque durée = un seul chiffre nommé (« Acheminement médian 2 j ») et, dessous, « sur 3 · moy. 2 j » ; filtres pleine
largeur au téléphone, dessinés comme le sélecteur de période ; courbe bornée à 320 px.
Banc : `achats-suivi-complet.cjs` P1 « chaque nombre une fois », P3 (donut, légende, plus utilisé seul, tendance, courbe, retours,
dernier, transporteurs, mise en avant). Déjà rouges sur origin/main AVANT ce lot (mesuré sur l'arbre de main, 16 déc.) : R1 ×3 et
A1 (« Argent à revenir », la carte a quitté Achats) à 390 et 1512, et P2 à 390 (la navigation du banc ne trouve pas
« Statistiques » au téléphone) ; banc hors CI.
---

## 19 déc. 2026 — Un point = une carte, même quand ses e-mails l'écrivent autrement (`claude/retrait-meme-point-19dec`)

**Julien** : le même casier Vinted Go en DEUX cartes, sous deux noms (l'enseigne et le lieu-dit), avec les mêmes codes de
retrait ; l'une porte le nom de l'article, l'autre « colis Vinted Go » ; et, à un autre casier, un pull et un colis en deux
cartes alors qu'ils sont au même endroit.

**Mesuré (lecture seule, projections scalaires, aucun code ni n° recopié ici)** :
- **A — un colis Vinted Go, deux e-mails, deux n°.** Vinted Go écrit la consigne (`email_track_vinted_VGS…`, lieu « Consigne Vinted Go, <Enseigne>, <lieu-dit> », code, QR, sans titre) ET Vinted
  (« <article> a été livré », `email_track_vinted_{16 chiffres}`, lieu « <lieu-dit>, <Ville>, <CP> », le MÊME code, le
  titre). Aucune autre ligne (commande, conversation) ne porte l'un des deux n° ni le code. Le suivi Vinted Go de CHACUN des
  deux n° (`transp_vinted_…`) donne le MÊME `pointId`. `fusionnerParCode` refusait (« deux n° : on ne choisit pas ») ⇒ deux
  colis ; `cleanLieu` lisait « <Enseigne> » (sans code postal) et « <lieu-dit> » (avec) ⇒ deux cartes, le même code deux fois.
- **B — deux colis Chronopost du même casier.** L'un : e-mail Vinted « <article> a été livré », lieu « RUE DE …, <VILLE>,
  <CP> » (la rue sans numéro, aucun nom) ; l'autre : « Consigne Pickup <Enseigne>, RUE DE …, <CP> <VILLE> ». Les deux
  `consigne: true`. Le suivi Chronopost de CHACUN dit `lieuNom` « CONSIGNE PICKUP <ENSEIGNE> », même code postal, même
  ville, sans `pointId`. Le premier point se nommait de sa rue ⇒ deux cartes.

**Correctifs (identités seulement)** :
- `src/retraitPreuves.js` `memeColisDeuxNumeros` : même code (vérifié par `fusionnerParCode`) + même transporteur + même
  `pointId` lu chez lui pour CHACUN des deux n° (+ deux comptes connus et différents ⇒ non) ⇒ un colis. `fusionnerParCode`
  prend l'option `numerosDuMemeColis` ; sans elle, rien ne change. Branché dans `pickupUnion` (Comptabilite.jsx, `tpm`).
- `lieuReuni` : les deux moitiés du colis réuni se complètent quand la ligne d'adresse (le lieu-dit) est écrite pareil des
  deux côtés et que le nom suit un type écrit (« Consigne … ») : « Consigne Vinted Go, <Enseigne>, <lieu-dit>, <CP>
  <Ville> ». `fusionLignesMemeSuivi` l'utilise quand `memePoint` échoue, garde `artTitle` de l'autre moitié (le nom de
  l'article sur la ligne) et `suivisAutres`.
- `src/relaisColis.js` `nommeParLeTransporteur` (appelé en tête de `lieuCompleteParTransporteur`) : un e-mail qui n'a pour
  nom QUE sa rue reçoit le nom que le transporteur de CE n° donne, si le code postal est le même des deux côtés, la ville ne
  se contredit pas et le transporteur ne donne pas une autre rue. Le point rejoint alors l'autre colis par la clé
  existante (nom + code postal + rue). Un e-mail qui a déjà un nom n'est jamais renommé.
- `regrouperRelais` : le même point écrit « MARCHE » et « Marché » montre l'écriture accentuée.

**Ce qui reste à part, exprès** : deux n° sans identifiant de point commun (ou un seul côté lu), deux transporteurs, deux
comptes ; deux enseignes de la même rue ; une consigne et le comptoir du même magasin ; un lieu-dit sans code postal
(« <Enseigne>, <lieu-dit> » seul) ne rejoint pas un point du même nom ailleurs (nom seul = ressemblance). Le filet « deux
points qui partagent un code ⇒ une carte » n'est pas posé : une fois le colis réuni, le code n'est qu'à un endroit ; deux
lignes au même code qu'aucune identité ne réunit restent deux colis (on ne choisit pas).

**Suite du même jour — pour TOUS les vendeurs, aucun nom écrit dans la règle** (rien de propre à un magasin, une adresse ou
un transporteur) :
- `regrouperRelais` : deux colis DIFFÉRENTS dont le suivi donne le même `pointId` chez le même transporteur (posé sur la
  carte par l'écran, `pointIdDe`) sont au même point ⇒ une carte. Jamais entre deux transporteurs, jamais entre une
  consigne et un comptoir, jamais un point qui porte deux identifiants du même transporteur. La carte garde le vrai nom ;
  un nom qui n'est que le lieu (rue, ville, lieu-dit) de l'autre cède (`lieuxLus`, interne).
- `TYPE_LIEU` (App.jsx) : « Consigne Mondial Relay, <Enseigne>, … », « Locker InPost … », « Relais Colis, <Enseigne> … »,
  « UPS Access Point … », « Point relais DPD Pickup … » : la MARQUE du transporteur après le type (ou seule en tête) est le
  type, jamais le nom du point (la carte s'appelait « Mondial Relay »). Seulement des marques de transporteur.
- `memeColisDeuxNumeros` : deux vendeurs connus et différents (`owner`) ⇒ jamais le même colis (en plus de la base, qui
  ne donne à chacun que SES lignes).

**La matrice** (section C de l'audit, 99 cas) : 8 transporteurs (Vinted Go, Mondial Relay, Relais Colis, Chronopost/Pickup,
InPost, Colissimo, DPD, UPS) × [deux n° du même colis réunis, titre gardé ; deux `pointId`, deux comptes, deux vendeurs ⇒
deux ; e-mail nommé par sa rue ⇒ le nom du transporteur, autre CP ⇒ deux ; deux colis au même `pointId` écrits
autrement ⇒ une carte au nom de l'enseigne ; consigne/comptoir ⇒ deux ; le libellé du transporteur en tête n'est pas le
nom] ; le même identifiant chez deux transporteurs ⇒ deux ; point ambigu ⇒ rien ; colis SANS code ⇒ jamais réunis par le
code (une carte s'ils sont à la même adresse) ; adresse : casse, accents/apostrophe, « bis » des deux côtés (= un), « 12
bis »/« 12 » (= deux), ponctuation, code postal manquant d'un côté, lieu du suivi « <n° rue>, <ville> » ⇒ un ; même rue
autre numéro, deux enseignes à une adresse, même nom autre ville ⇒ deux ; trois sources (e-mail du transporteur, Vinted,
suivi) au même `pointId` ⇒ une carte.

**Preuves** : `scripts/audit-retrait-meme-point.cjs` (sections A, B, C ; 41 rouges sur l'arbre d'`origin/main`, dont 32 de
la matrice ; `--prouve` : 12/12 mutations rouges) ; avant la suite : 27 contrôles, 9 rouges sur `origin/main`, qui
reproduit « Épicerie Test | Le Hameau » et « Marché Test | Rue des Essais », 6/6 mutations ;
`scripts/bancs/retrait-meme-point.cjs` (Achats → À retirer rendu, 390 sombre/clair + 1512 : une ligne, trois cartes, le
titre, `vrm_colis_retirer.total` = 4). Données inventées.

**Geste de Julien** : aucun (relire l'onglet À retirer après le déploiement).

## 19 déc. — Achats : « Arrive à », le point de chaque achat lu AVEC son n° de suivi (extension 5.714.0, `achatsdest`)

**Demande de Julien** : « sur tous les achats, je veux qu'on puisse voir où ça va aller, la case comme dans Kops » ; « ça capte
le point relais et le numéro de suivi, avec toutes les informations nécessaires » ; « ça me propose des points relais que j'ai
même pas choisi ».

**Mesure de la vraie base (lecture seule, scalaires seulement, 19 déc.)** — pourcentages anonymes :
- 66 lignes de suivi d'achats `harvest_{uid}_suivi_{tx}`, toutes avec leur n° : **0 % portaient le point prévu par Vinted** ;
- sur ces 66 : e-mail d'arrivée avec un lieu, relié par le n° de suivi, 67 % (code 67 %, date limite 59 %) ; ligne de code de la
  conversation (`panel_colis_relais`, par n° de transaction) 52 % ; l'un ou l'autre 77 % — mais seulement APRÈS l'arrivée.
  En route : 0 % ;
- Kops (`achats_tiers_t3`) : 95 achats, 0 % avec un point, 71 % avec un transporteur, 38 % avec un n° de suivi ;
- compteurs de l'extension : `suivi_relais_lu_commande` 0, `suivi_relais_commande_inconnue` 11, `suivi_escrow_pas_le_destinataire` 325.

**Cause** : la lecture du point ne partait qu'APRÈS une relecture du trajet d'un achat déjà expédié ; jamais pour un achat payé
pas encore expédié, jamais pour un achat arrivé sans point, et le modèle d'adresse de l'expédition n'était jamais appris
(la page ne le servait qu'aux VENTES, écartées avant l'apprentissage).

**Ce qui est fait** :
- **Extension 5.714.0** (`lirePointCommande`, background.js) : le point de SA commande (`escrow_orders/{id}/shipment`, l'adresse
  apprise de la page sinon l'ancienne, par la page vinted.fr, dans le budget de LECTURE, `gardeLecture`) est lu dès le paiement,
  pendant le trajet, et une fois pour un achat arrivé sans point ; gardes : la réponse doit nommer CETTE transaction
  (`autreTx`) et CE compte comme destinataire (`pourMoi`), commande inconnue ⇒ aucune requête et rien d'écrit. Rangé sur la
  MÊME ligne que le n° de suivi (`rangerSuiviUn`) : `relaisNom/Rue/Cp/Ville` + `relaisPointId` (jamais `code`, qui peut être le
  code de retrait), `relaisHoraires`, `relaisSorte` (consigne/relais lus d'un texte, jamais d'un nombre), `livraison`
  ('point' | 'domicile' : `to_address_id` sans aucun point), `pointVuAt` (« Vinted ne dit pas » : pas relu avant 3 h). Le
  modèle d'adresse est appris aussi d'une vente (seul le gabarit est gardé). inject.js : `msg.domicile`.
- **Règle** `src/destinationAchat.js` : arrivé (e-mail par SON n°, conversation par SA transaction) > prévu (Vinted, SA commande)
  > outil (Kops, CETTE ligne) ; le MÊME point (nom + CP) complète, un autre est dit « changé » ; domicile ; sinon
  `{ connu:false }`. `gesteDestination` : achat Vinted + extension à jour ⇒ ouvrir SA commande ; extension absente/en retard ⇒
  la mettre à jour (lien du navigateur) ; autre site ou outil ⇒ aucun geste. `itineraireDestination` : Plans/Google Maps,
  jamais vers un domicile.
- **Case** `src/natif/ArriveA.jsx` (+ `arrive-a.css`, `aa.*` en 5 langues) : nom (ou « À ton adresse »), adresse,
  transporteur, sorte, « Itinéraire » ; « Détails » : n° du point, horaires, date limite, code, QR. Trois états
  (en cours, pas su « — », lu). Rendue dans la **fiche d'un achat** (`src/natif/ArriveAFiche.jsx`, par SA clé de ligne, comme
  `MentorRecuFiche`) et dans la feuille **« Suivi du colis »** (`AchatsSuivi.jsx` ; à retirer, le code reste dans sa carte,
  jamais écrit deux fois). Chaque ligne d'achat porte `destination` et `gesteDest` (Comptabilite.jsx `lignesAchats`) : la
  refonte d'Achats (`claude/achats-refonte-19dec`) les reprend telles quelles.
- **Aujourd'hui « à retirer »** : NON doublé — ses cartes « un point = une carte » portent déjà nom, adresse et itinéraire ;
  une case par colis y écrirait deux fois le même point.

**Preuves** : `scripts/audit-achats-destination.cjs` (34 verts ; 11 rouges sur l'arbre d'`origin/main` ; mutations transaction,
arrive, domicile, horaires, code, identite, priorite, geste toutes rouges) ; `audit-suivi-vinted` 135/0 (nouveaux cas 5.714) ;
`scripts/bancs/achats-destination.cjs` (fiche et feuille, 390 sombre/clair + 1512 sombre ; Mondial Relay payé, Chronopost,
Relais Colis, consigne Vinted Go, domicile Colissimo, arrivé par e-mail, aucun point ⇒ « pas encore connu » + geste).
Données inventées.

**Geste de Julien** : installer l'extension 5.714.0 et garder un onglet vinted.fr ouvert (les points se remplissent seuls à la
visite suivante).

## 21 déc. — « Ton colis a été livré » (Vinted) : gardé, jamais une preuve d'arrivée

**Décision de Julien (21 déc., sur une capture d'un e-mail sans code ni n°)** : « tu faisais des erreurs avec ça… ça ne
donne même pas le nom du transporteur. Donc, les articles comme ça, évite de les marquer comme arrivés, parce qu'on a déjà
les vrais mails avec les codes de retrait. » Remplace la règle du 14 déc. (`vinted-go-codes` : cette forme devenait
« À retirer »).

**Mesuré (lecture seule, sa base, 21 déc., projections seulement — aucun texte recopié)** :
- 6 lignes `email_track_*` au sujet « <titre> a été livré » : 4 « disponible » (n° pris dans le lien de suivi, code
  après « utilise ce code »), 2 « info » (`email_track_autre_<empreinte>`, ni n° ni code : la forme de sa capture) ;
  lieu et titre rangés sur les 6 ; **aucune ne garde la conversation** (`conv` absent), aucune clé `…_conv-…`.
- 2 des 4 « disponible » sont des lignes **Chronopost** dont l'arrivée (`arriveLe`), les horaires et le QR précèdent cet
  e-mail : il avait RÉÉCRIT le sujet de la vraie ligne du transporteur (même n°). Aucune autre ligne ne porte le même n°.
- Les e-mails gardés (`email_reception_*`, 11) n'ont que le résumé (ni corps, ni lien) ; le seul corps brut gardé est
  celui du 14 déc. (`email_inconnu_*`), où le lien de la conversation n'est que dans un lien de mesure
  `links.vinted.com/…/t/<base64>` (jamais en clair).

**Fait** : `api/email-inbound.js` — `traiterLivreSansPreuve` (avant le suivi de colis) garde l'e-mail « connu, sans
action » (famille « colis livré (Vinted) — pas une preuve d’arrivée ») et répond 200 ; écriture ratée ⇒ 503.
`detecterTransporteur` ne le prend plus pour un colis ; `parseCarrierEmail` ne le passe plus « disponible » ni ne prend
le n° de son lien. Aucune ligne de suivi, aucun « À retirer », aucun anneau, aucun article relié ; une vraie ligne du
transporteur du même n° n'est plus jamais réécrite. `etatColisDepuisTexte` est inchangé (une ligne déjà rangée au sujet
« … a été livré » + « Arrivé au point de retrait » ne devient pas « retirée »).

**Preuve** : `scripts/audit-vinted-livre-code.cjs` réécrit (54 verts ; sur l'arbre du train 7 : 44 rouges ; `--prouve` :
4/4 mutations attrapées — ancienne règle, garde retirée, transporteur remis, e-mail jeté). Cas : forme de sa capture,
forme du 14 déc., HTML, MIME, 4 langues, deux achats au même titre (rien relié), Vinted Go dans les deux ordres.

**Pas fait (à décider)** : les 4 lignes déjà rangées « disponible » restent telles quelles (aucune écriture en base) —
2 sont de vraies arrivées Chronopost (sujet réécrit), la ligne Vinted Go du 18 déc. n'a pas d'autre preuve ;
l'e-mail « Commande mise à jour pour … — Ton colis a été livré dans le Point Relais … » (`achat-arrive-relais.js`,
relié par la conversation) est une AUTRE forme, toujours une arrivée : à Julien de dire s'il suit la même décision.
### ⚠️⚠️ 22 DÉC. — « ÇA MET RECTO VERSO D'OFFICE » : CE QUE CHROME LIT, LES CHEMINS QUI PERDAIENT `/Duplex /Simplex`, L'AIDE UNE FOIS
Julien : « quand j'imprime, ça met recto verso d'office, et des fois ça imprime recto verso. Je veux pas de recto verso. »
(Chrome, ordinateur et parfois iPhone.) Branche `claude/sans-recto-verso-22dec`.

**Ce que Chrome fait VRAIMENT (lu dans le code de Chromium, branche main, 22 déc.)** :
- `pdf/pdfium/pdfium_engine.cc` `GetDuplexMode` lit `/Duplex` du PDF (FPDF_VIEWERREF_GetDuplex) ;
  `components/printing/renderer/print_render_frame_helper.cc` `SetOptionsFromPdfDocument` l'envoie à l'aperçu au
  premier aperçu d'un PDF ; `chrome/browser/resources/print_preview/ui/app.ts` `onPrintPresetOptions_` fait
  `setSetting('duplex', false, /*noSticky*/ true)` pour `/Simplex` : **la case « Recto verso » est décochée**, par-dessus
  le réglage retenu (« sticky ») de l'imprimante, sans l'écraser.
- Ça vaut pour l'impression DEPUIS la visionneuse PDF de Chrome : un onglet qui affiche le PDF, et
  `iframe.contentWindow.print()` sur un cadre qui l'affiche (`ChromePrintRenderFrameHelperDelegate::OverridePrint` /
  `GetPdfElement` renvoient l'impression au plugin) — donc la visionneuse de VRM (`VisionneusePdf`) en profite.
- Ce que Chrome NE fait PAS : une politique d'entreprise (`setByGlobalPolicy`), une imprimante CHANGÉE dans la fenêtre
  (`model.ts` reprend le défaut de la nouvelle si rien n'a été touché), la fenêtre du système (Ctrl+Maj+P), l'iPhone
  (AirPrint ne lit pas le PDF), un pilote réglé pour forcer le recto-verso, et toute page HTML imprimée (aucune
  préférence possible). `/PickTrayByPDFSize` n'est pas lu par Chrome ; gardé à `false` (Acrobat : une étiquette 10×15
  sur une imprimante A4 ne doit pas faire chercher un bac 10×15).
- Pages blanches intercalées : refusées (feuilles vides sur une imprimante recto seul).

**Mesuré : les chemins qui PERDAIENT la préférence (vrais défauts, corrigés)** — `audit-impression-une-face` ouvre chaque
PDF produit (pdf-lib, dictionnaire du catalogue) ; sur origin/main : 10 rouges.
1. **Le panneau de l'extension** : « Imprimer N bordereaux » (`vrm-pdf.js`) assemblait sans `/Duplex`, et UN bordereau
   partait en PDF brut de Vinted (aucune préférence) — probablement ce qu'il voyait. ⇒ l'assembleur pose la règle (copie
   identique, D3), et un bordereau seul passe aussi par l'assembleur (`bordereauxUnPdf`, `__vrmAssemblerPdfV` 2).
   Commit `[ext]` séparé, **version NON montée** (consigne) : `audit-extension-zip` est rouge tant qu'un train ne monte
   pas la version et ne régénère pas le zip.
2. **L'original Vestiaire** (« original sans tampon ») : octets bruts ⇒ `octetsUneFace` (mêmes pages).
3. **« Imprimer tous » du lien d'aide** (`LienAide.jsx`) : fusion sans la règle.
4. **Le bordereau servi à l'aide** (`api/compte.js` `lienAide`) et **le tampon du serveur** (`api/_lib/stamp.js`).
Déjà bons : un bordereau, le lot (et 4 par page), « il en manque », bordereau + facture, retour, aide de l'équipe.

**La règle unique** : `src/impression/uneFace.js` (`posePrefsImpression`, `duplexDemande`, `octetsUneFace`), importée par
App.jsx (réexportée), le serveur, recopiée à l'identique dans `vrm-pdf.js`.

**L'aide, une seule fois** : `src/impression/aideRecto.js` + `AideRecto.jsx` (montée à côté de `VisionneusePdf`). Au premier
« Imprimer » de l'appareil (visionneuse, « Bordereau prêt », iPhone), la carte s'ouvre AVANT la fenêtre d'impression :
case « Recto verso » dessinée qui se décoche, « Dans la fenêtre d'impression : Plus de paramètres → Recto verso,
décoche-le une fois. Chrome s'en souviendra pour cette imprimante. » (iPhone : options d'impression → Recto verso), un
seul bouton (« Imprimer » continue). Vue dès qu'elle s'ouvre (`vrm_aide_recto_vue`, CET appareil — le réglage de Chrome
l'est aussi). Aucune question oui/non. Revoir : Réglages → Imprimante, « Revoir l'aide » ; la phrase « Recto-verso ? »
dit la vérité (le PDF le demande, Chrome le lit ; sinon le geste). Les autres bancs la marquent vue (`_porte-banc.cjs`,
sauf `vrm_banc_aide_recto`) ; banc `aide-recto-une-fois`.

**En passant** : `audit-impression` rendait « 0 au rouge » SANS rien contrôler (un morceau vide comptait comme absent,
`R` nul) : il exécute de nouveau ses 36 contrôles.

## 28 déc. 2026 · Le tampon de l'extension = celui de l'app, ventes ET retours (lot tampon)
Julien : « l'extension, il n'y a pas de tamponnage de bordereau, je crois. Et même pour les retours, il n'y a pas de tamponnage. Dans l'application, il y a. »
**Ce qui manquait (code d'avant, 5c9c93a777)** : `bordereauxUnPdf` ne tamponnait que si la question « quoi écrire » avait reçu une réponse (`pose = ctx.vu`) — jamais choisi ⇒ le PDF brut ; `bordereauRetour` rendait le PDF tel quel (« aucun N° tamponné ») ; Pro sans N° ⇒ le titre seul (l'app écrit « titre · N° ? ») ; 9,99 € ⇒ jamais SON numéro écrit (`vrm_numero_ecrit`) ; aucune question avant un N° douteux.
**Ce qui est fait** : une règle, recopiée par script (`scripts/recopier-gardes-extension.cjs` : `texteEtiquette`/`texteRetour`, `numerosDouteux`, `numerosParAchat`, `lireNumeroEcrit` ; `scripts/recopier-tampon-extension.cjs` : bloc `<fiche-a-verifier>` d'App.jsx, mots du cartouche et de la question en 5 langues, `--verifie`). `confirmerNumerosAVerifier` (App.jsx) et `buyNumByTxn` (Comptabilité) appellent la même règle (`src/impression/numerosDouteux.js`).
- Vente, offre « numéros de VRM » (Pro) : le N° de L'ANNONCE de cette transaction (jamais le titre ; deux n° d'annonce ⇒ aucun), sinon « titre · N° ? ».
- 9,99 € : ce que SON choix (`vrm_tampons`) donne ; sans choix ⇒ le réglage de l'app : SON numéro marqué dans SON annonce (`lireNumeroEcrit`, comme l'app), sinon le titre.
- Offre pas lue : le titre seul, jamais de N°, « Offre pas lue : titre seul, sans N° » (l'app, elle, traite `plan == null` comme permis — écart signalé, pas changé).
- Retour : cartouche encadré « RETOUR · N° · titre · Achat renvoyé · pas une vente » ; le N° seulement par la fiche reliée à CET achat (`buyFromId`) et seulement en Pro ; sinon sans N°.
- N° douteux (deux articles, ou donné pendant la panne et pas vérifié) ⇒ la question de l'app dans le panneau, « Annuler » n'imprime rien. « J'ai vérifié » vaut pour cette impression (l'extension n'écrit pas `main`, donc pas `cartonVerifie`).
- Rendu : une bande blanche en haut de la page 1, le contenu réduit de 3 à 20 % (jamais un code couvert) — pas le moteur de zones blanches de l'app (pdf.js), trop lourd pour l'extension.
**Preuves** : `audit-tampon-extension.cjs` (le vrai background.js + vrm-pdf.js, PDF inventés ; 30 verts ; 20 rouges sur le code d'avant ; `--mutations` 12/12 rouges ; `--captures <dossier>` rend les PNG). Audits ajustés (même règle, prouvée par mutation) : `audit-bordereau-extension` (« jamais choisi »), `audit-retours-panneau` B1, `audit-impression-une-face` D4b, `audit-impression-carton` (exécute la règle partagée).
## 28 déc. 2026 · Le tampon des bordereaux Leboncoin, Vestiaire et eBay : la règle partagée (lot tampon2)
Suite du lot tampon (qui n'avait passé que Vinted). Inventaire : l'extension n'IMPRIME aucun bordereau Leboncoin, Vestiaire ou eBay (elle lit le PDF Leboncoin pour l'app, range `vc_label_{produit}` et `ebay_label_{commande}` — eBay par GET seul, jamais acheté, §2.8) ; tout passe par `poserBordereau` de l'app.
**Défauts trouvés (code d'avant, 5565456f75)** :
- Écran Colis Leboncoin (`numDe`, impression et « Déplacer le tampon ») ET lot « Tout imprimer » (`numLbc`) : le N° lu dans `vinted_annonce_numeros[id Leboncoin]` — la table des fiches VINTED, interrogée avec un id Leboncoin (la rangée « À envoyer » à côté utilisait déjà `numVenteLbc`).
- Étiquette eBay (rangée et lot) : le N° de la seule 1re ligne de la commande ; une commande à deux annonces ou un SKU `VRM-LOT-…` tamponnait un N° sur deux, sans question « N° à vérifier » pour l'autre.
- Extension : le bordereau d'e-mail servi par `pdfTamponneB64` quand la question n'avait pas de réponse — copie que `api/email-inbound.js` tamponne d'un N° retrouvé par RESSEMBLANCE de titre (`findNumeroByTitle`). Le serveur l'écrit encore (plus aucun lecteur).
- App : offre pas lue (`plan == null`) ⇒ le N° de VRM tamponné (« pas su » valait « oui ») ; l'extension, elle, écrivait déjà le titre seul.
**Ce qui est fait** : Leboncoin par `numeroLbcIdentite` (lien posé à la main, référence « VRM-n », N° publié ; deux valeurs contraires ⇒ rien), écran et lot ; eBay par `src/ebay/tamponEbay.js` (`numeroTamponEbay` : chaque article par SON SKU, « 12 · 15 », « 12 + 1 sans N° » comme un lot Vinted, chaque N° passé à `confirmerNumerosAVerifier`) ; Vestiaire déjà juste (`numVcVente` : lien > référence > N° du produit, jamais le titre) ; extension : le PDF d'origine seulement ; app : `offreLuePourTampon` (plan, « libre » ou propriétaire, sinon pas lue) ⇒ `numeroDuTampon` rend le titre seul et `offrePasLue`, dit par un toast « Offre pas lue : titre seul, sans N° » (mêmes mots que l'extension, 5 langues), aucune question sur un N° qui ne s'imprime pas.
**Preuves** : `scripts/audit-tampon-sites.cjs` (42 verts ; 22 rouges sur le code d'avant ; `--mutations` 10/10 rouges) ; banc `scripts/bancs/tampon-sites.cjs` (le vrai `poserBordereau`, PDF inventés, offre lue / pas lue sur les trois sites, `CAPTURES=` ; mutation `pasSu` rouge).

## 28 déc. · Colis à retirer : l'e-mail de chaque preuve (lot mailpreuve)

Julien : « sur les colis à retirer, je veux bien le lien à chaque fois du mail. Tu vois, quand on clique dessus et qu'on
fait détail, mettre le lien du mail qui a permis de voir que c'était bien ça. Comme ça, si on a un doute, on vérifie. »

**Mesuré dans le code** : une ligne `email_track_*` est réécrite par chaque e-mail du même colis (en route, disponible,
rappels, retiré) ; elle ne gardait que `emailRecu` = l'e-mail qui l'a écrite EN DERNIER (souvent un rappel), et la ligne
Vinted « ton achat t'attend » (`ligneArrivee`) n'en gardait aucun. Le détail (comptoir → « Détails », la feuille `qrView`)
ne montrait aucun e-mail.

**Fait** :
- serveur (`api/_lib/preuves-email-colis.js`, appelé par `api/email-inbound.js` et `ligneArrivee`) : la ligne garde
  l'identité (`email_reception_{empreinte du Message-ID}`) de l'e-mail de CHAQUE preuve — `emailArrivee` (le premier
  « disponible », un rappel ne le remplace pas), `emailCode` (l'e-mail qui écrit le code montré ; un code plus récent ⇒
  SON e-mail), `emailFin` (retiré / renvoyé). Sans Message-ID ou sans réception : rien n'est posé. Des scalaires de premier
  niveau ⇒ portés par `meta` (aucune lecture de l'app ne change, jamais `select=data`) ;
- app (`src/preuvesEmailRetrait.js`) : la feuille du détail a « Preuves », une ligne par e-mail (rôles réunis) et
  « Voir l'e-mail » qui ouvre CET e-mail dans la lecture de la boîte (`LectureEmailPreuve`, src/BoiteEmails.jsx, route
  `lire=` filtrée par SON owner, portail + `FermeAuRetour`, ni geste ni « lu ») ; disparu ⇒ « E-mail introuvable » ;
  ligne d'avant le 28 déc. ⇒ « Dernier e-mail de ce colis » (dit tel quel) ; code lu dans la conversation ⇒ « Lu sur
  Vinted par l'extension » (jamais l'e-mail d'un autre code) ; la ligne réunie (`fusionLignesMemeSuivi`) prend l'e-mail du
  code de la moitié qui donne le code.
- Contrôles : `scripts/audit-mail-preuve.cjs` (exécute la vraie route sur la vie d'un colis), banc
  `scripts/bancs/colis-mail-preuve.cjs` (390/1512, clair/sombre). Les colis rangés AVANT ce lot n'ont que le dernier e-mail.

## 28 déc. 2026 — Litige et état relu : une seule règle (réunion des lots « litige » et « matrice des états »)

- **Ce qui se contredisait** : le lot litige ne gardait une ligne `harvest_*_litige_*` que si son côté était prouvé (`cote: 'seller'`, écrit par l'extension) ; la matrice des états fabriquait ses lignes sans `cote` (forme d'avant), donc 112 à 130 cellules « litige » tombaient. Le serveur avait deux poses : `ventesAvecLitigesLues` (litige seul, widget) et `ventesEtatRelu` (bilan). **Règle gardée** : une seule pose, `ventesEtatRelu` (litige + état relu de la transaction + « la liste garde son état ») ; `ventesAvecLitigesLues` n'en est que l'entrée commune (app, bilan, widget). La matrice sert la vraie forme (`cote: 'seller'`).
- **Conversations déjà rangées** (mesuré en lecture seule, comptes groupés) : 9 conversations portent `/issue_details/`, 2 sans objet transaction (le manteau, une vente ; et un ACHAT en 440). `lireLignesLitiges` (src/litigeFil.js) lit les lignes rangées ET ces conversations (filtre côté base sur le lien, scalaires + messages de ces seules conversations, ~50 ms), passe chacune par `litigeDuFil`, puis PROUVE le côté comme l'extension : `user_side` de SA transaction, sinon la vente dans la liste de CE compte ; rien ⇒ « à vérifier » (`aVerifier`), jamais posé sur une vente. Aucune écriture en base.
- **Achats** : `achatsEtatRelu` (même décision que les ventes) — relu 440 ⇒ « À renvoyer », 430 ⇒ suspendu, ≥ 500 / paiement échoué ⇒ annulé.
- **Reçu** : une vente en litige ou en retour n'est jamais « finalisée » par une date de versement seule (`finaliseeAuVersement`).
- Contrôles : `audit-etats-vinted` (Reçu, achats relus, 4 mutations de plus), `audit-litige-vente` L8 (4 mutations de plus), `--prouve` rouges partout.

## 29 déc. 2026 · « Colis retiré — vu sur … » et les retraits par jour (lot notif-retraits)

Julien : « mets beaucoup plus de notifications […] c'est pareil pour les retraits : que l'application dise "J'ai vu sur le site du
transporteur que le colis a été retiré", ou "J'ai vu sur Vinted que tu as retiré le colis" […] et je veux des statistiques des retraits par jour ».

- **Pourquoi aucun retrait ne sonnait** : la catégorie `suivi` (transit, en route, retiré) est dans `CATEGORIES_RETIREES` depuis le 3 nov.
  Le transporteur et le suivi Vinted posaient leurs clés `retire-*` / `vs-retire-*` mais rien ne partait.
- **Une règle, trois voies** : `api/_lib/retrait-notif.js` (`annoncerRetrait`), catégorie `retire`, famille « Colis retirés » (allumée par
  défaut, Paramètres → Notifications, groupe Colis). Appelée par le transporteur (`transporteurs-notif.js`), le suivi Vinted
  (`suivi-vinted.js`, `finVintedDuTexte` : « récupéré », jamais « livré » seul ni « pas retiré ») et l'e-mail du transporteur rangé
  « retiré » (`email-inbound.js`, achats seulement, pas un rejeu, pas une ligne déjà retirée). Une fois par colis : n° de suivi (avec au
  moins un chiffre) et transaction, vérifiés et posés en UN comparer-et-échanger sur `push_dedup` ; « pas su » n'envoie rien ;
  sans identité, sans date, futur, plus de 72 h ⇒ rien. Texte en 5 langues (`retrait-notif-textes.js`, sorte `retire`) :
  « Colis retiré · <article> » — « Vu sur le site de Mondial Relay / Vu sur Vinted / Vu dans l’e-mail de … · <point> · <compte> ».
  Heures calmes, regroupement, cloche : le pipeline commun (`sendPushToAll`).
- **Retraits par jour** : `src/achats/retraitsParJour.js` (la seule règle : jour de Paris, semaine depuis lundi, 30 jours, par source,
  « dont N sans date de retrait lue ») ; la preuve d'un achat gagne le suivi Vinted daté (`preuveVinted`, `avecPreuveVinted`, hors
  bloc recopié dans l'extension). Affiché en tête de Achats → Retirés (`src/natif/ecrans/RetraitsJours.jsx`, CSS dans la couche `vrm-v3`).
- **Preuves** : `scripts/audit-notif-retraits.cjs` (R1–R7, 37 contrôles, 20 mutations ; rouge sur `origin/main`), banc
  `scripts/bancs/retraits-par-jour.cjs` (390 et 1512, clair et sombre). `audit-transp-notif` N3/N11 et `audit-notifications` D4/F5
  attendent désormais UN « retiré » (au lieu de zéro). Extension : aucun fichier touché.

## 31 déc. 2026 — Le N° de VRM sur le bordereau, offre par offre (branche `claude/v18-tampon-31dec`)

**Retour de Julien (Elite, propriétaire)** : « pour le tamponnage des bordereaux, ce n'est plus pareil qu'avant […] il n'y a même
plus les numéros d'étiquetage […] j'ai l'abonnement premium : pour les abonnements premium il y a les numéros normalement » ;
« pour les abonnements à 9,99, c'est juste le titre de la personne. Si elle a un numéro, ça rentre dans le titre, ou alors le dernier
mot de sa description. Mais ce n'est pas le numéro de VRM. »

**Cause (mesurée, données inventées, vrai `background.js`)** : sa ligne `main` porte `vrm_tampons` tel que la question de l'extension
« Qu'écrire sur le bordereau ? » (26 déc.) le range quand on touche « Le titre » : `a4.num = th.num = false`, `etiquetage.regle =
'titre'`. Dans l'extension **5.818.4 (celle de `main`, servie)** : `texteEtiquette` (src/etiquetage/etiquetteBordereau.js, recopié
dans background.js) lit ce choix tel quel ⇒ `{ choix: 'titre', grand: <titre> }` **même pour le propriétaire / Elite / Pro**, et
`vrm-pdf.js` (son dessin d'alors) écrit le titre seul en bande ; l'app (`poserBordereau`) n'écrivait plus le N° non plus (case
éteinte). Le plan n'était pas en cause : `numerosVrmPermis`, `planTout`, `offreDeReponse`, `etiquetteContexte` et le serveur
(propriétaire ⇒ `illimite`) donnent bien les N° à Pro / Elite / propriétaire / accès offert.
La branche de version (`claude/v18-ext-5819b-29dec`, 5.822.x) le corrige déjà (2ab1669c65 : « Le titre » ou « Rien » ⇒ `vrm` quand
l'offre donne les N° ; le moteur pose `num: true`) — **pas encore servi**. Mesure : `audit-tampon-offres --src <background.js de
main>` = 64 rouges ; sur la branche : 0.

**Ce que ce lot ajoute** :
- « Les derniers mots » (du titre, de la description) avec une offre à N° : l'aperçu du fond (`texteEtiquette`) dit maintenant ce que
  le moteur imprime — « N° 564 » et SES mots à côté (avant : « K7 » seul, alors que le moteur écrivait « N° 41 K7 ») ; la question
  « N° à vérifier » voit donc ce N°. Sans N° sûr : « titre · N° ? ». « Mon numéro » reste à part (l'app peut imprimer SON numéro,
  `vrm_numero_vendeur.imprimer`). À 9,99 € rien ne change.
- `scripts/audit-tampon-offres.cjs` (NOUVEAU, vrai fond) : propriétaire, accès offert, Elite, Pro ⇒ « N° 564 », le N° au moteur, une
  offre qui ouvre les N° ; sans N° ⇒ « titre · N° ? » ; Starter, Gratuit, offre pas lue ⇒ jamais le N° de VRM ni « N° ? », SON choix
  (titre ou « K7 », dernier mot de la description) ; × réglages « Le titre », d'origine, « dernier mot de la description ».
  146 verts ; `--mutations` 6/6 rouges ; 8 rouges sur la branche avant ce lot, 64 sur `main`.
- `scripts/bancs/tampon-lot-numeros.cjs` : + propriétaire et accès offert, + réglage « dernier mot de la description » (Starter :
  « K7 · titre », aucun N° de VRM ; jamais « N° ? »), + la TAILLE du N° (≥ 40 pt : le N° lisible de l'app, 50 pt ≈ 12 mm) et
  extension = app au point près. 146 verts. Mutation (le moteur ne pose plus `num: true`, app et copie) ⇒ rouge.

**Non fait (dit)** : un vrai bordereau de Julien n'a pas été rendu ici (contenu personnel : pas copié hors de la base). Ses places
posées à la main (`formes`, place libre de novembre, cartouche réduit à la largeur posée) gardent leur taille : c'est SON réglage.
**Geste** : installer l'extension de la branche de version quand elle est servie (5.822.x ou suivante) — la 5.818.4 garde le défaut.

## 31 déc. 2026 · La carte « Colis » sans transporteur ni QR (branche `claude/v18-retrait-31dec`)

**Le signalement (Julien, iPhone, Achats → À retirer)** : « j'ai simplement eu le code de retrait mais je n'ai pas eu le détail ;
le transporteur, je ne sais pas si c'était Vinted Go, donc je ne savais pas où aller, et en plus j'ai pas eu le QR code ». La carte :
icône de boutique générique, « Arrivé aujourd'hui », titre « Colis », un prix, le code, le nom du point seul, « 6 j · Dernier jour ».

**Mesuré sur sa base (lecture seule, projections ; aucune donnée recopiée ici)** — UN colis Vinted Go, quatre sources :
1. `email_track_autre_conv-<conv>` (13 h 16 UTC) : l'e-mail Vinted « Commande mise à jour pour <titre> », forme `ici` — code, adresse
   complète (enseigne, rue, CP ville), consigne, `conv` ; **ni n° de suivi, ni transporteur (`autre`), ni QR, ni date limite**.
2. `harvest_<uid>_suivi_<tx>` (capture de l'extension, avant midi) : le n° Vinted Go de CET achat (`VINTEDGO-SHOP-FR`).
3. `transp_vinted_<n°>` : le serveur suit ce n° — « disponible », `limiteAt` sûre (le « Dernier jour » de la carte), ville seule.
4. `email_track_vinted_<n°>` (13 h 30, **14 min après**) : l'e-mail Vinted Go « Libère de la place dans la consigne… #<n°> » —
   le MÊME code, le QR hébergé (`p.vintedgo.com/public/v1/qr_codes/{n°}:{code}:{signature 64 hex}?…`), la date limite.
La chaîne d'identités est entière : conv → achat (`conversation_id`) → n° (extension) → e-mail Vinted Go (n°, code, QR).

**La cause** : entre 13 h 16 et 13 h 30 (et pour tout colis dont l'e-mail du transporteur n'arrive pas), le colis est la réunion
de (1) et de la ligne du transporteur (3), réunies par SA commande (`regrouperArrivees` → `fusionLignesMemeSuivi`). La moitié la plus
« complète » (`scoreLigneRetrait` : code + adresse) est l'e-mail Vinted, qui n'a ni n° ni transporteur : `{ ...m }` les perdait (le n°
partait dans `suivisAutres`, le transporteur restait `autre`). Donc : aucun logo (`transporteurColis('autre', '')`), aucun article (le
titre ne s'écrit que par le MÊME n°, règle du 21 déc.), alors que la date limite du transporteur, elle, passait. Le prix s'affichait
quand même : `aidesRetraitV2.prixDe` prend la commande reliée par la conversation SANS la règle du même n° (incohérence, décision
de Julien ci-dessous). Une fois l'e-mail Vinted Go arrivé, la carte se complète (QR, Vinted Go, article) — banc `complet`.

**La correction** :
- `fusionLignesMemeSuivi` (src/ecrans/Comptabilite.jsx) : le colis réuni garde le n° et le transporteur de la moitié qui les PORTE
  quand la moitié de base n'en a pas ; une moitié qui a les siens les garde. Rien n'est deviné : le n° est celui que Vinted donne à
  CET achat (identité), lu par l'extension, suivi chez le transporteur.
- Carte (src/natif/ecrans/AchatsV3.jsx, `RangeeCode`, téléphone et ordinateur) : transporteur pas prouvé ⇒ « Transporteur pas su »
  (`data-av-transp-pas-su`) ; aucun QR FOURNI ⇒ « Ouvrir dans Vinted » (`data-av-ouvrir-vinted`, 44 px) vers LA conversation de
  CETTE commande (`conv` de l'e-mail Vinted, sinon `conversation_id` de l'achat relié), où Vinted montre son propre QR. Sans
  conversation connue : aucun lien (jamais un lien générique).
- **Jamais un QR fabriqué** : le QR Vinted Go porte une signature de 64 hex que VRM ne sait pas calculer (api/_lib/qr-retrait.js) ;
  le code seul n'est pas prouvé être le contenu du QR.
- « à relier » : le tableau de liaison existant (`demanderRelierColis`, `ecritureRelierColis`) exige un n° de suivi ; une ligne sans
  n° ne peut pas y être reliée. Le bouton « Relier » existant reste (il paraît quand la ligne a un n° et des candidats) ; rien de
  nouveau n'est proposé sans n°.

**Preuve** : banc `scripts/bancs/retrait-vinted-go-ici.cjs` (base inventée minimale, forme réelle : lignes `email_track_*`, `harvest_*`,
`transp_vinted_*`, QR à `&amp;`), trois scénarios `SCENARIOS=complet,avant-vg,seul`, 390 sombre : 22 verts. Sur `origin/main` (arbre
archivé) : `avant-vg` et `seul` rouges (5 rouges : pas de logo, pas d'article, pas de « Ouvrir dans Vinted », pas de « Transporteur pas
su »). Mutations : fusion remise à l'ancienne ⇒ 2 rouges (`avant-vg`) ; carte sans les deux ajouts ⇒ 2 rouges (`seul`). Audits verts :
audit-identite, audit-traduction, les ~60 audits retrait/colis, audit-mail-preuve, audit-retraits-irreprochables, audit-quoi-de-neuf,
audit-vocabulaire-article, audit-article-pas-paire.

**À décider par Julien** : (a) le PRIX d'un colis relié par la conversation seule s'affiche (`prixDe`) alors que le titre ne l'est pas
(règle du 21 déc.) — aligner (cacher le prix) ou permettre la conversation pour le titre de l'e-mail Vinted « ici » (sa conversation
EST celle de l'achat, une identité de Vinted) ; (b) proposition : l'extension lit le QR de la page de commande vinted.fr (lecture pure,
budget de lecture, garde du compte de l'onglet) — non faite.


## 2 janv. 2027 · Retour déjà parti, et « Tout est conforme » qui confirme vraiment

**Julien** : « mon manteau noir là en retour, ça me demande encore d'imprimer le bordereau […] j'ai déjà réexpédié l'article » ; « confirmer sur Vinted, ça confirme vraiment au lieu d'envoyer sur la confirmation ».

- **Retour** : une seule règle, `api/_lib/retour-suivi.js` `etapeDuRetour` (transporteur par le n° EXACT, statut Vinted, SA conversation, ou SON « C'est déjà parti », annulable, synchronisé). Parti ⇒ plus aucune demande d'imprimer (panneau, Achats, feuille, « Tout imprimer », rappels). Le panneau écrit `vrm_retours_deposes_ext` (jamais `main`), l'app la relit. « Retour expédié » passait « En livraison » : c'est un retour (`ACHAT_A_RENVOYER`). `audit-retour-parti`.
- **« Tout est conforme »** : `confirmerAchatVinted` (extension, capacité `confirmerachat` 5.828.0), depuis le panneau et Achats → « À valider ». Une question (article, montant lu), la transaction relue AVANT (acheteur, livré, ni retour ni litige), le vrai bouton de la page touché (`ETAPES.confirmerAchat`), la transaction relue APRÈS : « Confirmé » seulement si elle est finalisée. Registre persistant `vrmConfirmes` : pas sûr ⇒ jamais retouché, seulement relu. Aucune adresse Vinted inventée. `audit-confirmer-achat`.
- ⚠️ **Jamais observé côté acheteur** : le nom exact du bouton et la fenêtre de Vinted. Bouton pas reconnu ⇒ rien touché, et c'est dit. À vérifier au premier vrai achat.
