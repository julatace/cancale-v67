# Historique — vinted-extension

> Texte déplacé TEL QUEL depuis `CLAUDE.md` le 31 octobre 2026 (allègement du dossier : 1,36 Mo → moins de 60 Ko).
> Rien n'a été réécrit : les paragraphes gardent leur ordre d'origine. Le classement par thème est automatique (mots du titre) — en cas de doute, chercher par `grep` dans tous les `docs/passation/historique-*.md`.

> ⚠️⚠️ **29 octobre — PLAFOND D'ACTIONS PASSÉ DE 20 À 50 PAR HEURE ET PAR COMPTE (5.283), SA DÉCISION :** Julien :
> « augmente la limite à 50 par heure comme vintex » (après la 5.282, qui disait 5 republications/h au plus). Ce chiffre
> n'est pas mesuré chez Vinted : c'est son choix, le risque de blocage lui a été dit. `ACTIONS_MAX_HEURE` = **50** ; la
> réserve des gestes sur clic (`RESERVE_GESTES` = 5) reste ⇒ les commandes de l'app (Republier, bordereaux) s'arrêtent à
> **45** = **15 republications par heure et par compte** (3 actions chacune). Inchangés : compte de l'onglet, une requête à
> la fois, pause Vinted (429/403), `REPUB_PAR_JOUR` 50, budget de LECTURE (20/h). Tests mis au nouveau chiffre :
> `audit-exec`, `audit-relais` §7, `audit-compteurs-concurrents`, `audit-tout-generer`, `audit-recreer` §Q (tous verts).
> Ne PAS le redescendre à 20 sans qu'il le demande.

> ⚠️⚠️ **29 octobre — REPUBLIER « COMME VINTEX » (5.277), après la restriction de 24 h d'vendeurx_k :** Vinted a écrit
> « activité automatisée » après une republication de VRM. Mesuré (extension VRM Observateur, lecture seule, 266 requêtes
> de Vintex sur 2 articles) : Vintex fait TOUT depuis l'onglet vinted.fr (cookies du site, `x-csrf-token` de la page,
> aucun `Authorization`), GET de l'annonce → photos à 1,5–3 s → brouillon → suppression juste après → 1 à 3 min →
> GET du brouillon → completion, sans renvoi ni nouvel essai. VRM partait du service worker (Bearer, `credentials:omit`),
> supprimait AVANT le brouillon, et renvoyait photos/taille en rafale sur un refus. ⇒ `vintedPage` / `vintedPagePhoto`
> (`executeScript` dans le monde MAIN, `credentials:'include'`, FormData rebâti dans la page) pour TOUTE la republication
> (Republier, Refaire, Brouillons → en ligne, Modifier, lecture des recettes) ; sans onglet Vinted ⇒ `code:'onglet-vinted'`,
> RIEN n'est envoyé ; plus de création directe (toujours un brouillon) ; ordre L P… B S (pause 1–3 min) L M ; un refus
> s'arrête et DIT le geste (photos : « rajoute les photos » ; taille : Modifier) — `completionSecoursPhotos`,
> `photosNeuvesBrouillon`, `secoursTaille` RETIRÉS (ne pas les remettre) ; `PAUSES_REPUB` photo 1,5–3 s, brouillon 2–5 s,
> mise en ligne 60–180 s ; **10 paires par jour et par compte** (`REPUB_PAR_JOUR`, `vrmRepubJour`, 24 h glissantes,
> `quota-jour`). États du coffre : brouillon refusé/sans id ⇒ « toujours en ligne », rien supprimé ; suppression floue ⇒
> `incertain`, brouillon `a-publier` mais `supprime:false` (Refaire ne le met jamais en ligne). `EXT_CAPACITES.republierpage`
> = 5.277.0 (le texte « comme Vintex » de Republier n'est dit qu'à elle). Preuve : `audit-recreer.cjs` (135 ; 49 rouges
> sur la 5.276 — dont « toutes les requêtes partent de la page, sans Authorization »). ⚠️ Non mesuré : que ce soit ce qui
> a déclenché la restriction (probable, pas prouvé) ; que Vinted ne restreigne plus. **Geste de Julien** : laisser un
> onglet vinted.fr ouvert sur le bon compte pendant Republier ; ne pas republier sur vendeurx_k avant la fin des 24 h.
> **Suite (5.278), relu requête par requête contre le relevé de Vintex** : photos du brouillon en forme COURTE
> `{id, orientation}` (VRM envoyait la forme longue de la création directe : `ai_detected`, `c2pa_read_error`,
> `digital_source_type`), `feedback_id: null` comme Vintex, et les délais MESURÉS : lecture → 1re photo 1,5–4 s, entre
> deux photos 2–4,5 s, ~1 s avant le brouillon, 0,4–0,8 s avant la suppression, 1 à 3 min avant la mise en ligne. Écarts
> qui RESTENT, dits : en-têtes de Vintex jamais vus (l'Observateur ne les relève pas) ; VRM lit une fois par 24 h la
> grille des tailles (`/item_upload/attributes`, Vintex non) ; VRM renvoie des photos réencodées en JPEG ; Vintex fait les
> brouillons de plusieurs paires puis leurs mises en ligne, VRM une paire après l'autre.
> **Suite (5.279), « fais aussi les brouillons et tout à la suite comme Vintex »** : avec `msg.differer` (l'app l'envoie
> si l'extension sait `republierfile` = 5.279), après brouillon + suppression la mise en ligne est PLANIFIÉE à +1–3 min
> (`planifierMiseEnLigne`, `vrmRepubAttente` dans chrome.storage.local, minuterie + réveil par chaque alarme
> `miseEnLigneTick`) : la file Vinted est libre, la paire suivante passe ; à l'heure, UNE à la fois, `finRepubBrouillon`
> (lecture du brouillon, `completion`, mêmes gardes), job retiré AVANT d'agir (jamais deux mises en ligne), résultat
> envoyé à l'app (`maj · repub · etape:'fin'`, gardé 24 h `vrmRepubFins`). App : ligne « brouillon prêt · mise en ligne
> vers HH:MM » (`planifiee`), la file ne se dit finie qu'après elles, le N° est reporté à la fin. Le verrou 30 min de
> l'annonce est posé dès le brouillon. Preuve : `audit-recreer.cjs` §N (144 ; 5 rouges sur la 5.278). Reste différent :
> l'espacement entre deux paires est celui qu'il règle (Vintex : ~12 s) ; non mesuré : un vrai Chrome qui endort le
> service worker pendant l'attente (le réveil par alarme est au plus 30 s en retard).

> **29 octobre — TOUT ce que Vinted exige est vérifié AVANT la mise en ligne (5.276) :** Julien : « il ne doit pas y avoir
> d'erreur possible », « que toutes les catégories obligatoires soient remplies avant de valider la mise en ligne ».
> `champsManquantsAvant` (une règle pour Mettre en ligne un brouillon, Refaire, Republier par brouillon et direct) : titre, prix,
> photos, catégorie, description ≥ 5, couleur, taille du colis ; l'état si la grille de la catégorie en a un ; la taille (code
> présent dans la grille, sinon celle de la PAIRE au libellé exact, posée) ; tout attribut que la réponse marque obligatoire
> (`required`/`is_required`/`mandatory` — drapeau jamais vu, absent ⇒ rien d'exigé). Il manque quelque chose ⇒ RIEN n'est envoyé
> (Republier : avant photos, suppression et création — l'annonce reste en ligne), le champ est NOMMÉ avec le geste. Grille
> illisible ⇒ les champs connus seuls, et le secours après refus (5.275) reste. Lecture de la grille APRÈS le verrou. Preuve :
> `audit-recreer.cjs` (132 ; 10 rouges sur la 5.275). ⚠️ Vinted peut encore refuser pour une règle qu'il ne publie pas : la
> réponse le dit, rien n'est perdu.

> **29 octobre — Republier : la barre DÉTAILLE chaque étape, et la taille refusée par Vinted (5.272) :** Julien : « tout doit
> être détaillé dans la barre de progression » ; « pas faite · Vinted a refusé la mise en ligne (400 : size (Le champ Taille
> doit être renseigné)) ». Barre : `DetailEtapes` sous chaque barre (`data-etapes-detail`, `data-etape-detail`/`data-etape-etat`
> fait · encours · avenir · echec) — photo n sur N, nombre de photos parties, pause au hasard et son compte à rebours, nouvel
> essai des photos ; une paire qui n'aboutit pas GARDE son détail avec ✗ à l'étape où elle s'est arrêtée. MESURÉ : le brouillon
> de la Spezial 38 (10579996668) porte catalogue 2632 + taille 2033 (acceptés par Vinted le 15 oct.) ; une P-6000 du même
> catalogue passe avec 1197 ⇒ Vinted ne reconnaît plus ce code de taille. VRM ne choisit jamais une taille : `tailleRefusee` /
> `gesteRefus` ajoutent le geste (Mes brouillons → Modifier → taille → Publier) aux quatre refus de mise en ligne et gardent la
> forme (`rates.vinted_refus_taille` : catalogue + codes). `/api/v2/item_upload/attributes` est vu, sa forme jamais. Preuve :
> banc `republier.cjs` (221 ; détail par étape, ✗ sur la paire arrêtée).

> **29 octobre — BROUILLON MIS EN LIGNE À LA MAIN, et les RÉDUCTIONS lisibles (5.271) :** Julien : « elle n'a pas capté
> que j'avais fait passer un brouillon en ligne à la main », « j'ai encore un brouillon qu'elle ne capte pas », « les
> réductions je ne comprends rien ». MESURÉ (lecture seule) : Sacai 10577417715 et Zoom Fly 10576081722 EN LIGNE dans leur
> dressing (relu après) mais `coffre_*.versBrouillon.etat = a-publier` ⇒ toujours « à mettre en ligne » ; l'Air Max
> (brouillon 10576112830) mise en ligne par un AUTRE brouillon de la même ancienne annonce (10576051739, `publie`) ; ses
> requêtes montrent `POST …/drafts/{id}/completion` (mise en ligne à la main), que `inject.js` ignorait. ⇒ App
> (`useBrouillonsARefaire(actif, presentes)`) : une ligne est réglée si son brouillon est PRÉSENT (en ligne, à confirmer,
> masqué) ou si un autre brouillon de la même ancienne annonce est `publie`/présent — par IDENTITÉ, dit une fois
> (`data-refaire-en-ligne`). Extension : `RE_BROUILLON_FIN` → `brouillonPublie` → `noterBrouillonPublie` (2xx, onglet
> Vinted, compte du cookie, ligne d'un autre compte refusée) : `etat: publie`, coffre `fait`. Brouillon jamais vu
> (10563756470 sans titre, 10432342904) : la ligne dit le geste en deux temps (Ouvrir sur Vinted → « Enregistrer le
> brouillon »). Republier → Prix : boutons « Garder le prix · −5 · −10 · −15 · −20 % · Autre… », « Arrondir à l'euro »,
> un EXEMPLE écrit (`data-republier-exemple`) ; **par défaut le prix ne change plus** (avant : −10 % d'office). Preuves :
> banc `republier.cjs` (réductions, brouillons à refaire 9505/9506). ⚠️ Non mesuré : la vraie réponse de `/completion`.

> **28 octobre (nuit, fin) — DESCRIPTION trop courte, et le COMPTE RENDU d'une opération coupée (5.264) :** Julien
> (Air Max 1 Athletic Department, zoom fly 5) : « Vinted a refusé le brouillon (400 : … Le champ Description doit comprendre
> au moins 5 caractères) » ; puis « si l'app recharge ou est éteinte je veux un compte rendu de là où l'opération s'était
> arrêtée ». Cause : la description de la fiche et du coffre était vide — seule la lettre ajoutée partait. `recreerVinted` :
> une description de moins de 5 caractères (lettre retirée, `DESCRIPTION_MIN`) est reprise sur l'annonce Vinted
> (`apprendreRecetteVinted`) AVANT de supprimer ; introuvable ⇒ `description-absente`, RIEN supprimé ni créé.
> `refaireBrouillon` reprend la description de la fiche de l'annonce, la lettre gardée en bas (les deux paires se refont
> par « Brouillons à refaire »). App : la file de Republier écrit son avancée sur l'appareil (`vrm_operation_repub`) ;
> rouverte après un rechargement, Annonces montre `CompteRenduOperation` (faites, en cours = « à vérifier sur Vinted »,
> ratées, pas commencées) avec « Reprendre ». Et une confirmation ouverte juste après en avoir fermé une (« Noir —
> publier » après « Mettre en ligne ») était refermée par le retour d'historique de la première : un retour qui est le NÔTRE
> ne ferme plus rien (`_installerRetourFeuilles`). Preuves : `audit-recreer.cjs` (107 ; 4 rouges sur la 5.263), banc
> `republier.cjs` (journal, compte rendu, Reprendre).

> **28 octobre (nuit) — « pas de réponse » n'est plus « pas fait » (fiabilité) :** Republier, En ligne → brouillon,
> Brouillons → en ligne, Modifier, et « Refaire le brouillon » attendaient l'extension 1 à 3 min puis disaient
> « échec — l'extension n'a pas répondu » et ENCHAÎNAIENT la paire suivante — alors que l'extension (file Vinted
> occupée, photos lentes) a pu supprimer, créer ou publier entre-temps. `vmrCmdSuivi` : trois issues (réponse ·
> `envoye:false` aucune extension ici · `sansReponse` = PAS SU) ⇒ la ligne dit « incertain » (`TEXTE_SANS_REPONSE` :
> regarde sur Vinted avant de relancer), la file S'ARRÊTE (`code:'sans-reponse'`), et ni « Réessayer » (Brouillons à
> refaire) ni un second « Mettre en ligne » ne sont proposés. Banc `republier.cjs` « extension sans réponse »
> (`window.__VRM_ATTENTE_GESTE` raccourcit l'attente). App seule, extension inchangée.

> **28 octobre (nuit) — audit de la recréation avant son premier essai, comparée au marché (5.249) :** Julien :
> « refais des audits avant que je teste, inspire-toi de ce qui existe ». Outils regardés (Relister for Vinted,
> Relisto, VintHelper, GEAR, VintedCRM, Fripio, Vintex, Dotb — pages d'éditeurs, non vérifiées) : republier en
> priorité ce qui DORT, perte des favoris/vues dite, jamais deux annonces vivantes, 2-3 jours entre deux
> recréations d'une même paire. Corrigé : (1) ⚠️ une création sans réponse claire (5xx, coupure, 60 s) était dite
> « refusée — intacte » alors qu'elle a pu être créée ⇒ « incertain », l'ancienne n'est PAS supprimée, et une
> nouvelle tentative sur la MÊME annonce est refusée 30 min (`vrmRecreerEnCours`) ; (2) une suppression sans
> réponse claire dit « peut-être encore en ligne », jamais « refusée » ; (3) un lien de photo périmé prend l'autre
> copie (coffre ↔ fiche) ; (4) ⚠️ une annonce et SA recréation au même N° (suppression ratée, ou dressing pas
> encore relu) faisaient renuméroter une paire toute seule (`doublonsAReattribuer`) ⇒ jamais entre elles
> (`recreeDe`, une identité) ; (5) Republier : tri « plus anciennes / moins vues / moins de favoris », vues,
> favoris et ancienneté par paire, favoris PERDUS comptés avant de lancer (avec « baisser le prix les prévient »),
> « déjà recréée il y a moins de 2 jours » signalé, la file S'ARRÊTE sur une pause Vinted ou le plafond horaire.
> ORDRE DE REMISE EN LIGNE (sa demande, même soir : « je sélectionne P-6000, Spezial, Air Max 1… ça republie
> Spezial, Air Max 1, P-6000 ») : la file suit l'ordre de SA sélection (ordre des clics), « Mélanger » le change
> (mêmes paires), ↑ ↓ le règlent à la main. Chaque paire reste « recréée PUIS supprimée » : c'est l'ordre de
> PASSAGE qui change — supprimer d'abord pour recréer ensuite exposerait à perdre une paire (§3, tranché).
> TEMPS ALÉATOIRE entre deux paires (sa demande, même nuit) : « Fixe » (secondes) ou « Aléatoire » entre SON
> minimum et SON maximum (minutes, 1 à 3 par défaut, 60 au plus), tiré avant chaque paire, la première part tout
> de suite ; compte à rebours affiché (`data-republier-prochaine`), choix retenu (`vrm_republier_esp`, appareil).
> C'est lui qui le règle et qui lance (§3, l'atelier). Banc `republier.cjs` (horloge simulée).
> Preuves : `audit-recreer.cjs` 26 (5 rouges sur la 5.248/main), banc `republier.cjs` (8 rouges sur le build de main).

> **25 octobre — extension 5.226 :** parcours manuel opt-in, onglet Vinted
> unique, rapport local filtré, arrêt conversation/3min/100étapes ; commandes
> Enregistrer/Arrêter/Copier/Effacer dans la fenêtre de l’icône. Aucun message
> ni upload de rapport. Ne pas prétendre le favori réparé : outil d’observation.
> Voir `docs/passation/2026-10-25-favoris-parcours-local.md`.

## 5. Les règles métier intouchables


### L'identité d'une paire
**Jamais par titre, jamais par ressemblance.** Dans l'ordre :
1. **identifiant d'annonce Vinted** — `transaction_id` → détail de transaction →
   `item_id` (`identiteAnnonce`) ;
2. **photo** (`entryKeyByPhoto` : fichier exact, puis dossier **non ambigu**) ;
3. **n° de transaction**, **n° de suivi** — des identités elles aussi.

Mesuré : 22 % des ventes portent un titre en double, et le titre désignait la
**mauvaise** annonce dans 3 cas réels. **Mieux vaut un blanc qu'un faux** — un
numéro faux ne se voit pas, il envoie la mauvaise chaussure.
`scripts/audit-identite.cjs` pose 50 paires rigoureusement identiques et vérifie
qu'aucune règle n'en désigne une.


### Achats : le compte se nomme UNE fois quand c'est le même
Il a **neuf comptes** et l'extension ne travaille que pour celui qui est
connecté dans l'onglet : savoir lequel est **indispensable**, et ça ne se perd
jamais. Mais vu en capture le 8 septembre : « **compte vendeurx_c** » écrit
**cinq fois**, sous cinq titres différents, alors que les cinq colis du groupe
sont sur ce compte-là — et « Ouvrir la conversation **→ le code arrive tout de
suite** » cinq fois aussi, alors que l'en-tête du groupe l'explique déjà.
C'est §7 mot pour mot, sur un groupe **uniforme**.
- Le compte est nommé **dans l'en-tête du groupe** quand il est le même
  (« Ils sont tous sur `vendeurx_c`. »), **sur chaque ligne** quand le groupe
  est mixte — là seulement la ligne distingue.
- Le libellé long ne reste que s'il distingue (groupe mixte, ce colis-ci n'a pas
  son code alors que ses voisins l'ont). Mesuré : **3 098 → 2 875 caractères**.
- Le banc `retrait.cjs` exige **les deux à la fois** : le compte apparaît **au
  moins une fois** (jamais perdu) **et** pas une fois par colis quand ils sont
  tous sur le même. Un contrôle qui n'aurait que la première moitié serait vert
  sur le défaut. Prouvé : « vendeurx_c » ×5 avant, ×1 après.
- ⚠️ **Deux erreurs dans mon propre banc, corrigées** : (1) une commande
  moissonnée **ne porte aucun champ de compte** — c'est l'identifiant de ligne
  (`harvest_{uid}_orders_purchased`) qui le dit ; `o.account || o.uid` valait
  toujours `''`, et un `Set([''])` a une taille de 1, donc le banc annonçait
  « sur 1 compte » **en ne mesurant rien**. (2) Sa fenêtre de texte débordait
  sur le bandeau voisin et y lisait un login sans rapport.
- ⚠️ **Et l'uniformité se juge PAR GROUPE, pas sur l'ensemble** : les 6 colis
  sans code sont sur **2** comptes, mais la liste se groupe par point relais et
  celui « à confirmer » en porte 5, tous sur le même. Poser la condition sur
  l'ensemble ne l'aurait jamais déclenchée.


### ⚠️⚠️ ET UNE LECTURE RATÉE POUVAIT EFFACER UN COMPTE VINTED
Douzième forme du même piège, et la plus coûteuse côté extension.
`captureDomain` efface la ligne `vinted_accounts` d'un compte quand il est dans
la **liste noire** ET qu'il n'a pas été **réautorisé**. Les deux listes se
lisaient en `res.ok ? … : []`, puis le résultat était **mis en cache** (5 min /
60 s) **comme une vraie mesure**. Un 522 devenait donc « liste vide », gardée.
- **Contre-ordre lu vide → la ligne du compte est EFFACÉE.** Un compte qu'il
  vient de réautoriser compte comme encore supprimé : ses jetons partent, il
  doit repasser sur Vinted. C'est mot pour mot « l'extension ne veut pas
  renvoyer mes nouveaux comptes », déclenché par 60 s de lecture ratée.
- **Liste noire lue vide → un compte supprimé se fait re-capter** (le cas
  `vendeurx_j`, « il revenait tout le temps »).
⇒ `null` = « pas su » : on **ne met pas en cache un échec**, on garde la
dernière valeur connue, et `captureDomain` **n'efface que s'il SAIT** (les deux
listes lues). Au pire un compte supprimé est re-capté une fois — ça se répare
d'un clic ; un compte vivant qui perd ses jetons, non.
- ⚠️⚠️ **ET MON PREMIER CONTRÔLE NE REPRODUISAIT PAS LE DÉFAUT.** Il faisait
  échouer les **deux** listes à la fois — le compte n'était alors pas dans la
  liste noire non plus, donc aucun DELETE, donc **vert sur le code fautif**.
  Ce qui supprime est le cas **asymétrique** : liste noire lue, contre-ordre
  pas lu. `audit-comptes-noirs.cjs` le sert exprès. **2 échecs** sur le code
  d'avant, 0 après. *Même famille que « lecture KO, écriture OK » pour
  `push_subs` : la panne totale n'est presque jamais le cas dangereux.*


### ⚠️⚠️ ET UNE LECTURE RATÉE POUVAIT RESSUSCITER TOUS LES COMPTES SUPPRIMÉS
**Seizième forme de « rien lu ne vaut pas rien » — et la première dans l'APP qui
DÉTRUIT.** `vrm_blocked_accounts` est la liste que l'extension lit pour refuser
de recapter un compte supprimé. Le dossier décrivait ce cas comme corrigé : il
l'était **du côté qui lit**. C'est l'**app** qui écrit cette liste
(`deleteVintedAccount`), en **lire-fusionner-réécrire**, et la lecture s'écrivait
`r.ok ? await r.json() : []`.
⇒ Un simple timeout — la base debout par ailleurs, donc **l'écriture passe** —
repartait d'une liste vide et **réécrivait la ligne avec le seul compte du
moment**. Prouvé au banc sur le code d'avant : la ligne part avec `["333"]`,
**`vendeurx_j` et l'autre compte effacés**. Tous les comptes supprimés avant
lui redeviennent capturables, **jetons compris** — c'est mot pour mot « il
revenait tout le temps ».
*La moitié qui écrit n'avait jamais appris la leçon de la moitié qui lit.*
- On ne fusionne **que si on a lu** ; sinon on n'écrit pas.
- Et **on le dit** : la fonction rend `{ok, memo}`, et le message devient
  « supprimé — mais la base n'a pas répondu pour le mémo. S'il réapparaît,
  resupprime-le. » Se taire ici, c'est le défaut d'origine.
- `audit-fusion.cjs` ne s'arrêtait qu'aux onze lire-fusionner-réécrire de
  l'extension. Il **exécute** maintenant la vraie fonction d'`App.jsx` dans un
  `vm`, sur le cas qui détruit (**lecture KO, écriture OK** — la panne totale
  n'est presque jamais le cas dangereux) et dans **l'autre sens**. **3 échecs**
  sur le code d'avant.


### ⚠️⚠️ ET LA CARTE DE BIENVENUE RÉCITAIT QUATRE GESTES SANS REGARDER LESQUELS ÉTAIENT FAITS
Suite immédiate : une liste de quatre étapes dont trois sont déjà faites fait
chercher au **mauvais endroit**. Or l'app SAIT — le pont dit si l'extension
tourne dans **ce** navigateur (`vmrExtPresent`), et `vmrAuthEtat()` sous **quel
compte** elle écrit. L'information existait depuis toujours ; elle n'était lue
que dans le panneau « Sécurité des données », tout au fond de Réglages, sur la
ligne « Extension identifiée · pas connectée » — là où quelqu'un dont l'app
reste vide n'ira jamais.
`etapePont` rend **cinq** états — `absente` · `demande` · `muette` ·
`pasconnectee` · `autrecompte` · `connectee` — et le TITRE de la carte nomme
celui qui bloque ; les étapes faites portent une coche.
- ⚠️⚠️ **LE CAS QUI SÉPARE LES VENDEURS, ET IL ÉTAIT MUET** : l'extension peut
  être connectée sous **une autre adresse** que celle de l'app. Ses captures
  partent alors dans **la boutique de quelqu'un d'autre**, et celle-ci reste
  vide **pour toujours** — sans un mot. C'est exactement ce que Julien craint
  (« que tout ne se mélange pas »), vu du côté de la personne qui y perd. La
  carte **nomme les deux adresses** : sans les deux, on ne sait pas laquelle
  changer. C'est une **identité** (la même adresse), pas une ressemblance.
- ⚠️⚠️ **VU AU RENDU, ET C'ÉTAIT LE PIRE DÉTAIL** (§6.2) : le bouton principal
  disait « **Ouvrir vinted.fr** » dans les trois cas — y compris quand l'étape
  qui bloque était la **connexion** de l'extension. Dans le cas « autre
  compte », y aller aurait capté dans la boutique de l'autre. *Une alerte qui
  ne dit pas quoi faire ne sert à rien ; une alerte qui dit le MAUVAIS geste
  est pire.* Le bouton suit l'étape qui débloque — et quand le geste se passe
  dans Chrome (cliquer l'icône de l'extension), une page web ne peut pas
  l'ouvrir : **aucun** bouton principal plutôt qu'un qui envoie ailleurs.
- ⚠️ **« Pas su » ne vaut ni oui ni non** : une extension présente qui ne répond
  pas ne s'accuse de rien — on dit qu'on n'a **pas pu demander**.
- Le banc rejoue le **vrai dialogue du pont** (`postMessage` `ready` /
  `authEtat`) : c'est la seule façon de rendre les cinq états sans Chrome.
  **36 contrôles** au total, **6 rouges** de plus sur le build d'il y a une heure.


### ⚠️⚠️ ET LA FENÊTRE DE L'EXTENSION NE DISAIT PAS QUEL MOT DE PASSE ELLE VOULAIT
C'est **l'étape qui sépare les vendeurs** : si quelqu'un se trompe de compte,
ses captures partent dans la boutique d'un autre. Or on arrive dans cette
fenêtre **juste après avoir été sur Vinted**, on lit « Email / Mot de passe »…
et on tape son mot de passe **Vinted**. Ça échoue — et on vient de le saisir
dans une fenêtre qui n'en a aucun besoin.
L'app le disait bien dans sa carte des premiers pas (« avec le même email que
sur VRM ») ; **la surface où le geste SE FAIT, elle, se taisait** — §11, sur la
seule étape où une erreur mélange deux boutiques.
⇒ La fenêtre nomme le compte (« ton compte **VRM**, le même que sur
vrm.center »), dit **ce que ce n'est pas** (« pas ton mot de passe Vinted,
l'extension n'en a jamais besoin »), met ça **dans les placeholders** — c'est
eux qu'on lit en tapant, pas le paragraphe — et offre un lien pour créer le
compte si on n'en a pas.
- ⚠️ **`popup.js` n'avait JAMAIS tourné** — §4.10, comme `lbc.js` et `ebay.js`
  avant lui. `scripts/bancs/popup.cjs` la charge dans une vraie page avec un
  faux `chrome.runtime` : **11 contrôles, 3 rouges** sur le code d'avant.
- Il vérifie les **trois états** de la fenêtre : pas connecté · connecté (elle
  **nomme** le compte — c'est ce qui permet de voir qu'on s'est trompé) ·
  **session expirée**, qui n'est pas « pas de compte » et n'appelle pas la même
  consigne.
- Extension en **5.64.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : l'app ne promet rien de neuf.


### ⚠️⚠️ UN COMPTE SUPPRIMÉ DÉFINITIVEMENT ALIMENTAIT ENCORE LES FILES DE PUBLICATION
Mesuré le 19 septembre, en isolant `vendeurx_j` (que Vinted a bloqué, uid
**390000009**). Il y a **TROIS** listes de comptes écartés, pas deux, et elles
ne se recouvrent pas :
- `vinted_accounts_hidden` — masqué à la main dans l'app ;
- `vinted_accounts_blocked` — « refusé par Vinted » (LOCAL à l'appareil, §5.31) ;
- `vrm_blocked_accounts` — **supprimé DÉFINITIVEMENT** (celle que l'extension lit
  pour refuser de recapter, celle où vit `vendeurx_j`).

Les files de cross-posting — `buildLbcData`, `buildEbayData` **et l'écran
Leboncoin de l'app** — ne construisaient leur `off` que des **deux premières**.
Un compte supprimé définitivement n'y était donc **pas**, et ses paires
numérotées en ligne (mesuré : **96** pour `vendeurx_j`) étaient proposées à la
republication sur Leboncoin/eBay — alors que les écrans d'annonces de l'app
l'écartent déjà (plus de ligne `vinted_accounts`, donc absent d'`accountUids`).
C'est la divergence §11 (« l'app annonçait 39, le panneau 40 »), sur la liste
des comptes morts : on ne propose pas de republier ailleurs les paires d'un
compte que Vinted a fermé.
⇒ Les trois lecteurs unionnent désormais `vrm_blocked_accounts` dans `off` —
côté extension via `blockedAccounts()` (dernière valeur connue, `null` sur
échec), côté app via une lecture dédiée. ⚠️ **`null`/échec ⇒ on n'exclut RIEN** :
sur-exclure cacherait les paires d'un compte VIVANT sur un simple hoquet — c'est
le **sens inverse** du cas d'écriture (sous-exclure revient au comportement
existant, sur-exclure fait perdre). `audit-places.cjs` sert un compte dans
`vrm_blocked_accounts` **seul** (ni hidden ni blocked) et exige les deux sens —
**3 rouges** sur le code d'avant (Leboncoin, eBay, app).
- **Aucune entrée d'`EXT_CAPACITES`** : c'est une correction, l'app ne promet
  rien de neuf. Extension en **5.81.0**, zip régénéré, `EXT_ATTENDUE` suivie.


### ⚠️⚠️ « ÇA NE FAIT PAS LA CATÉGORIE TOUT SEUL » — LES MENUS REACT SONT ENFIN REMPLIS (POINTURE + ÉTAT)
Julien, 19 sept., après son dépôt test. **Mesuré : son dépôt (5.89) n'a capté que
l'étape « titre »** — mais un dépôt antérieur avait capté l'étape ATTRIBUTS
entière (`lbc_recon.etapes`), et j'ai enfin sa **vraie forme** : chaque attribut
(Univers, Type, Pointure, Marque, Couleur, État) est un **`[role="combobox"]`**
(`:form-field-_r_XX_`) + une liste **`[role="option"]`** (les `-item-N`) — des
COMPOSANTS React, **zéro `<select>` natif**. C'est pour ça que `choisirListe`
(qui fait `querySelectorAll('select')`) ne remplissait **rien**.
⇒ `choisirComposant(motif, valeurExacte)` (lbc.js) **OUVRE le menu et CLIQUE
l'option** — le geste d'un humain, pas une valeur posée en douce. On trouve le
menu par son **libellé** (les ids `_r_XX_` changent à chaque rendu React), et on
ne clique QUE l'option au texte **EXACTEMENT** égal.
- Rempli automatiquement : **Pointure** (← `ad.taille`, « 40.5 »→« 40,5 ») et
  **État** (← `ad.etat` Vinted, exposé par `buildLbcAd`). ⚠️ **Correspondance
  EXACTE** : « Satisfaisant » (Vinted) ≠ « État satisfaisant » (Leboncoin) → laissé
  VIDE, exprès (mieux vaut un blanc qu'un faux, §5). Un attribut faux sur une
  annonce publiée est le coût le plus élevé (leçon eBay).
- **JAMAIS Univers/Type/Couleur/Marque** : ils ne se devinent pas depuis ses
  données. **JAMAIS le clic « Publier »** : il reste à lui.
- ⚠️ **Ce que je ne peux TOUJOURS pas prouver d'ici (403)** : que le combobox
  RÉEL de Leboncoin réponde au clic synthétique comme mon fixture. Le banc sert la
  vraie FORME mesurée (combobox + option), pas une fiction ; mais l'interaction se
  confirme à son prochain dépôt. Si un menu ne se remplit pas, c'est un no-op
  (VIDE), jamais un faux — il voit et complète.
- `scripts/bancs/leboncoin.cjs` sert un dépôt `etape3` avec la vraie forme
  (combobox React) : **Pointure 40 et État « Très bon état » choisis par clic ;
  une pointure absente et « Satisfaisant » laissés VIDES.** Extension en
  **5.90.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée d'`EXT_CAPACITES`
  (le panneau fait le geste et écrit le chiffre ; l'app ne promet rien de neuf).
- ⚠️ **La CATÉGORIE (l'arbre Mode > Chaussures), elle, n'est pas encore captée**
  (son dépôt 5.89 s'est arrêté au titre) : c'est l'étape en amont qui ouvre les
  attributs. À câbler quand un dépôt l'aura relevée — d'ici là, il choisit la
  catégorie, l'extension remplit le reste qu'elle peut.


### ⚠️⚠️ « CAPTE À QUI APPARTIENT CHAQUE ANNONCE + LE NOM DU COMPTE » — LA MOITIÉ QUE JE PEUX FAIRE
Demande de Julien, 19 sept. : « prépare une extension intelligente qui capte la
plateforme, à quel compte ça appartient et le nom du compte, pour lier toutes les
paires — un écosystème pour un vrai revendeur. »
**Mesuré : l'infra existait (`storeLbcAccount`, message `lbcCapture.account`) mais
`lbc_accounts` était VIDE** — le motif du tiroir `Nav` : le mécanisme est là, la
DÉTECTION manquait. `lbc.js` cherchait le compte dans les données EMBARQUÉES de la
page (`__NEXT_DATA__`/`__next_f`) — il n'y est pas. L'identité du compte connecté
vit dans une **réponse API** que `lbc-inject` relaie déjà, mais que `handleLbcRaw`
ne minait pas.
⇒ `detectLbcAccount(data, url)` (background) lit l'identité du compte connecté dans
n'importe quelle réponse Leboncoin : un objet qui porte un **id + un nom** ET un
**marqueur de « c'est moi »** (email, téléphone, siren, store_id, is_pro). Il rend
`{id, name, type: pro|particulier, platform:'leboncoin'}`.
- ⚠️ **PRUDENCE (§5) : un acheteur a aussi un id + un pseudo.** Sans marqueur
  personnel (ou hors d'une clé `user/account/store/me/pro`), on ne prend RIEN —
  taguer une annonce du **mauvais compte** serait pire que ne rien taguer. Le banc
  sert exprès une réponse de **messagerie** (acheteurs) et exige `null`.
- `handleLbcRaw` tague les annonces de son **tableau de bord** (chemin pro `Ads`)
  du compte connecté (`account`, `accountName`, `accountType`, `platform`), et les
  annonces d'une réponse générique de **leur PROPRE owner** (jamais du compte de
  session — un chalet du flux découverte n'est pas à lui). Le compte est mémorisé
  dans `lbc_accounts`.
- `lbc-inject` laisse désormais passer les réponses `/account`, `/user`, `/me`,
  `/pro`, `dashboard`… (`ACCOUNT_HINT`), pas seulement celles qui parlent
  d'annonces — c'est là que vit l'identité.
- `scripts/audit-lbc-comptes.cjs` EXÉCUTE le vrai `background.js` (HEAD vs arbre) :
  particulier reconnu, pro reconnu, **acheteur non pris**, annonces taguées +
  écrites dans `lbc_accounts`. **§6.1 : sur le code d'avant, 0 annonce taguée.**
- **Aucune entrée d'`EXT_CAPACITES`** : c'est de la COLLECTE (l'app ne promet rien
  de neuf tant que le lien n'est pas rendu). Extension en **5.88.0**, zip
  régénéré, `EXT_ATTENDUE` suivie.
- ⚠️ **CE QUI RESTE, et pourquoi je ne le câble pas encore** : je n'ai pas VU la
  vraie forme de sa réponse « mes annonces » (403). `detectLbcAccount` est
  défensif (plusieurs noms de champs), mais tant que sa vraie réponse n'a pas
  confirmé où vit l'id + le nom, l'app **n'affiche pas** « publiée sur tel
  compte ». La prochaine passe, sur `lbc_accounts` réellement rempli, câble
  l'affichage par paire + le « vendue ici → retire là ». *On collecte, on
  vérifie, PUIS on promet.*


### ⚠️⚠️ ONZE CARTES PARTAGÉES RESTAIENT FROIDES AU PREMIER RENDU D'UN APPAREIL NEUF (4 octobre)
Suite de la passe fiabilité, famille §5.49. **Mesuré dans le code** : le démarrage
(`useEffect` au montage d'`AppCoeur`) fait `cloudLoad`, restaure `localStorage`,
appelle `apply()` sur **une liste précise** d'états racine, puis `markCloudReady`.
Donc une clé **synchronisée** lue au montage (`useState(() => load(k))`) qui n'est
**ni** dans `apply()` **ni** re-lue par un `onCloudReady` reste à sa valeur par
défaut **jusqu'à ce qu'on quitte et revienne sur l'écran** — l'`AppCoeur` monte
AVANT que le nuage soit là (appareil neuf, cache vidé, PWA réinstallée).
⚠️⚠️ **Et ce n'est pas cosmétique** : ces cartes sont éditées au clic/à la saisie,
et leur setter réécrit `localStorage` depuis l'état courant. Un clic pendant la
fenêtre froide part donc d'une carte **vide** et **réécrit le nuage réduit à une
entrée** — la famille destructrice §5 (comme les numéros repartis de 1 au
montage). Croisé `SYNC_KEYS` × lectures-au-montage × couverture : **11 cartes
partagées** manquaient, dont `vinted_sale_overrides` (tes corrections de compta,
achats reliés), `vinted_achat_notes` (texte saisi), les états de bordereau
(`bords_printed/hidden/shipped`, `bord_links`, `bordereau_formats`), les retours
(`retours_recus/dismissed`), `pairs_lost`, `offvinted_buys`.
⇒ Ajoutées au bloc `onCloudReady` **déjà existant** (celui des numéros/points
relais, L19189), au **motif déjà béni** `setX(n => vide(n) ? load(k) : n)` : sûr
par construction — il ne remplit QUE ce qui est resté par défaut, **jamais une
saisie faite pendant le chargement** (sinon ce serait le pire défaut de l'app).
Build + 57 audits verts (`audit-tdz` compris : un callback d'`onCloudReady`
s'exécute après le montage, pas au rendu — pas de TDZ bien que `setOffBuys` soit
déclaré plus bas).
- ⚠️ **Non render-vérifié ici** (pas de fixtures dans ce conteneur) : le motif est
  identique à celui que `comptes.cjs` a validé pour les comptes exclus, et le
  `vide`-guard le rend non destructeur ; à re-regarder au rendu sur un appareil
  neuf dès qu'un banc a des fixtures.
- ✅ **FAIT dans la foulée (même passe)** : les clés dont le setter vit dans un
  autre composant ont reçu leur propre `onCloudReady` local (juste après leur
  `useState`, scope garanti) — `vinted_regime` (base du taux URSSAF),
  `vinted_urssaf_freq`, `vinted_account_labels/emails/phones`, `vinted_inventory`,
  `vinted_entreprise_active`. ⚠️ **Deux gardes selon le type** : carte/liste →
  « remplir si vide » ; **scalaire à défaut non vide** (régime `'micro'`,
  fréquence `'trimestriel'`, entreprise `'ent_1'`) → « remplacer SEULEMENT s'il
  est resté au défaut » — `v => v === DEFAUT ? load(k) : v` — jamais par-dessus un
  choix fait pendant le chargement. Build + 58 audits verts (`audit-tdz` compris).
  Non render-vérifié ici (pas de fixtures) ; sûr par construction (la garde ne
  remplace jamais une saisie). ⚠️ Reste `vinted_account_labels` lu EN LECTURE
  SEULE dans un second composant (`const [accountLabels]=useState(…)`, pas de
  setter) : cosmétique (affichage froid jusqu'au remontage), non destructif —
  laissé tel quel.


### L'extension prévient l'app de ce qui a VRAIMENT eu lieu (4 octobre, 5.155)
Aucune requête Vinted de plus ; tous les garde-fous du §3 inchangés.
- **Achats** : une écriture d'`orders_purchased` qui ABOUTIT (voie passive
  `storeHarvest` et active `storeHarvestRow`) envoie `maj · achats · uid` —
  comme `maj · ventes`. Écriture ratée ⇒ rien.
- **Code de retrait** : `noterRetrait(r, uid)` envoie `maj · retrait · uid · tx`
  uniquement si un code NEUF a été écrit ET accepté. Elle rendait `true` même
  quand l'écriture échouait (le journal disait « code récupéré » sur un code
  rangé nulle part). Un seul endroit pour les trois chemins (conversation
  passive, `capterRetraits`, direct).
- L'app les écoute (`vrm:ext`) : `achats` relit les achats en silence, `retrait`
  relit `panel_colis_relais` — un code lu dans une conversation apparaît sans
  recharger.
- **Capture plus pauvre refusée sur la voie active** : comptée
  (`ignore_partiel_actif_<type>`, même famille que `ignore_partiel_<type>`),
  elle se taisait.
- **« Relis mes ventes »** : `rafraichirVentes` rend `{ok, ecrit, raison}`
  (`compte · lecture · aucune · plus-pauvre · ecriture`) au lieu de `true` sans
  rien écrit. Lecture « ratée » = Vinted n'a rendu AUCUNE page (`pagesLues`), pas
  une liste vide. La commande `ventes` suit la forme de `bordereau` : accusé
  `file` + `jobId = ventes:{uid}`, puis `fait` · `rien` (avec la raison) ·
  `echec` dans `vrmCmds`. La garde des 90 s est **relâchée** sur un échec
  (lecture ou écriture : la demande suivante réessaie), **gardée** sur un succès
  ET sur un refus « plus pauvre » (sinon un refus durable relirait à chaque
  ouverture d'écran). Même règle pour la visite (`prendreGardeVentes` /
  `rendreGardeVentes`, qui ne relâche que SA marque).
  ⚠️ **Relâcher n'est pas effacer (§3)** : la visite tourne à chaque page
  Vinted — une garde effacée sur un échec DURABLE (jeton mort, base en panne)
  relirait `my_orders` à chaque page. Elle est ramenée à **20 s**
  (`VENTES_REESSAI_MS`), et quand c'est **Vinted qui freine (429/403)** elle
  reste entière (`raison: 'vinted-freine'`).
- **`supabaseUpsert`** : toujours un booléen, mais un refus est noté
  `ecriture_ratee_<famille>_<code HTTP|reseau>` — la famille ne garde que les
  mots de l'id (aucun n° de compte, de transaction, de suivi), jamais le corps.
  UN seul nouvel essai après un **401 sur base cloisonnée**, et seulement si
  `refreshSession` rend un jeton (un seul renouvellement en vol) ; jamais sur un
  5xx ni le réseau (l'écriture a pu passer).
  ⚠️ `noterDiag` n'y est **pas** attendu : `viderTampon` écrit par
  `supabaseUpsert` depuis la chaîne du tampon — l'attendre la bloquerait.
- **`viderTampon` vidait le tampon même quand son écriture échouait** (son
  commentaire disait le contraire) : les compteurs d'un tour partaient avec.
  Il ne vide plus que ce qui est arrivé en base.
- `scripts/audit-evt-extension.cjs` exécute le vrai `background.js` (base à
  état, projection `select=` appliquée) : **47 contrôles, 23 rouges sur
  c117b30**, et **14 mutations sur 14** repassent au rouge (un envoi retiré, la
  garde jamais rendue / effacée / rendue sur un 429, le compteur d'écriture
  retiré, un nouvel essai sur un 5xx, la famille qui laisse passer le n° de
  compte…). `--src chemin` lance l'audit sur une copie mutée.
- Extension **5.155.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : rien de neuf n'est promis.


### ⚠️⚠️ REVUE DE LA 5.167 : SEIZE CONSTATS, QUATORZE DÉFAUTS REPRODUITS (11 octobre, 5.170)
Deux relecteurs adverses ont REPRODUIT chaque défaut (vrai `background.js` dans le
`vm`, vrai Chromium, app rendue sur données inventées) avant qu'il soit corrigé.
Extension en **5.170.0** : la 5.168 est en production (`main`, autre contenu) et
la 5.169 est prise par le chantier extension (`wf_4d08d5c8`, session adressée,
code périmé) — deux contenus ne portent jamais le même numéro. ⚠️ À la fusion des
deux chantiers, monter encore : ni l'un ni l'autre ne porte le code de l'autre.
⚠️⚠️ **Et `EXT_CAPACITES.enligne` passe de 5.167 à 5.170** : la 5.168 installée chez
lui (production) ne porte pas `relireAnnoncesAutresComptes` — avec le seuil à 5.167,
l'app lui aurait promis « tes autres comptes seront vérifiés à ta prochaine
visite », le défaut le plus coûteux du projet, refait par une collision de numéros.
- ⚠️⚠️ **UN 403 SUR UN SEUL COMPTE FAISAIT MONTER LA PAUSE VINTED À 4 H.** Après
  un échec, le compte réessayait dans 5 min (moins que la pause de 15 min) et
  restait le plus ancien : la première requête partie après CHAQUE pause était
  celle que Vinted venait de refuser — 15, 30, 60, 120, 240 min : **705 minutes de
  pause sur 738** en douze heures, bordereaux et réponses bloqués. C'est la forme
  exacte du §3. ⇒ un 403/429 sur une lecture publique écarte CE compte **24 h**
  (`vrmEnLigneFreins`) ; un **429**, ou un **second** compte freiné dans les 24 h,
  coupe toute la relecture du jour (c'est le lecteur qui est en cause) ; un
  compte en échec récent passe APRÈS les autres (`vrmEnLigneEchecs`).
- ⚠️⚠️ **L'ONGLET POUVAIT QUITTER VINTED PENDANT LA RELECTURE** : `executeScript`
  injecte dans le document COURANT — la page 2 partait CHEZ LEBONCOIN, avec le
  jeton CSRF de Vinted, et un 403 de Leboncoin posait la pause Vinted (prouvé
  dans Chromium). ⇒ l'onglet est revérifié avant chaque requête (sinon un autre,
  ou le service worker) ; la page injectée vérifie `location.hostname` AVANT tout
  `fetch` et rend son origine ; une réponse qui ne vient pas de Vinted vaut
  « rien lu », jamais une pause.
- ⚠️⚠️ **UNE LECTURE « DÉCHIRÉE » PASSAIT POUR COMPLÈTE** : une suppression entre
  la page 1 et la page 2 décale la liste — une annonce TOUJOURS en ligne n'est
  jamais vue, le total baisse d'autant, « lus = total » passait (et avec une
  suppression + une republication, le total ne bouge même pas). ⇒ chaque page
  doit annoncer le MÊME total que la page 1 (`mouvant`, la lecture s'arrête là),
  et à plusieurs pages la page 1 est RELUE à la fin (mêmes identifiants).
- **Le budget** : la relecture était dans la classe des photos — après une
  republication `tickPhotos` vidait le budget et les autres comptes attendaient
  une heure. ⇒ trois étages, total inchangé (20/h) : argent/colis, puis relecture
  (`gardeLecture(…,'enligne')`), puis photos ; la relecture note ce qui lui reste
  (`noterLecturesDues(uid,'enligne',…)`), « pas su » garde sa réserve (3).
- **Lignes illisibles côté extension** : des dressings illisibles (`|| []`) faisaient
  dire « à retirer de Leboncoin » toutes les paires du compte connecté ⇒ `echec`,
  les files ne calculent rien, le disent (`lecturesKO`), et la publication est
  refusée avec la raison. Des lectures publiques illisibles ⇒ dernière connue,
  sinon « pas su ».
- **La règle (`<enligne-regle>`, app = extension)** : une vendue (pour son vendeur)
  que la vue publique montre ouverte RESTE parmi les fermées (elle disparaissait
  de toutes les sorties, preuve de vente comprise) ; une suppression vue en 2xx
  n'est plus annulée par une lecture PUBLIQUE postérieure (la vue publique n'est
  pas mesurée, Vinted ne réutilise pas un identifiant) — le DRESSING de son
  vendeur, lui, fait toujours foi (5.165, `audit-supprimees` inchangé) ;
  `pub = { passu: true }` : sans les lectures publiques, seul un dressing de moins
  de `ENLIGNE_SUR_MS` (30 min = `ENLIGNE_DELAI_MS` : aucune lecture plus récente
  ne peut exister) décide.
- ⚠️⚠️ **« À CONFIRMER » N'EST PAS « PLUS EN LIGNE » POUR LES NUMÉROS.** Le champ N°
  disait « il était sur …, qui n'est plus en ligne — la même paire revient ? » et
  un « oui » SUPPRIMAIT la fiche d'une paire peut-être encore sur l'étagère (son
  prix d'achat déménageait) ; le bandeau ♻️ proposait la même reprise sur un
  simple titre. ⇒ les paires présentes = en ligne + à confirmer dans
  `porteursNum`, `numeroReprises` (`presentesAnnonceIds`) et
  `vinted_nums_physiques` (comme `numDoublons`, §11) ; le dialogue dit « une paire
  le porte PEUT-ÊTRE encore » (Annuler / numéro neuf). `onlineAnnonceIds` reste
  « en ligne » : relier une vente PROUVÉE à une annonce à confirmer est juste.
- **Les chiffres** : « Annonces en ligne » écrit « ≥ N » (ou « — » à zéro) quand
  des annonces sont à confirmer, et `widget_stats.online` part à `null` (le
  widget affiche un tiret, jamais « 0 » sur l'iPhone) ; la liste dépliée du
  tableau de bord porte les N° (elle écrivait « sans N° ») ; sans `numeros`, un
  blanc plutôt qu'un faux.
- ⚠️ **`harvest_{uid}_enligne` n'est pas une capture de SA session** : comptée
  dans « Comptes liés », elle faisait dire « À jour » à un compte figé depuis
  trois jours (en permanence, dès la 5.167), et la réparation automatique levait
  « Refusé par Vinted ». `ligneDeSaSession` l'écarte des deux balayages.
  ⚠️ **Le même lecteur existe tel quel sur `main` (production)** : `main` n'écrit
  aucune ligne `_enligne` (sa 5.168 ne relit pas les autres comptes), mais une
  extension de CE chantier installée face à l'app de production y produirait le
  même faux « À jour » — ce correctif doit partir AVEC l'extension, jamais après.
- **L'écran Leboncoin** dit combien d'annonces sont « à confirmer » au-dessus de la
  file, et n'affirme plus « tu n'as pas encore d'annonce en ligne » quand toutes
  le sont. **La promesse** « vérifiées à ta prochaine visite » (et « une
  suppression sort d'ici tout de suite ») n'est faite qu'à une extension
  CONNECTÉE à CE compte VRM (`connexionExtensionVrm`) ; sinon le geste.
- **Preuves** (§6.1 sur 18880b6) : `audit-enligne.cjs` **101 contrôles, 31 rouges**
  sur 18880b6, et **30 mutations sur 30** rouges (dont `frein`, `coupure`, `tri`,
  `ongletfige`, `hotepage`, `sansgarde`, `relit`, `pagetotal`, `budget2`,
  `dressingsko`, `pubko`, `vendue2`, `supprpublic`, `passupub`) — `_fond-vm.cjs`
  sert maintenant l'URL COURANTE de l'onglet (`chrome.tabs.get`, `location`, une
  requête hors de Vinted notée dans `j.horsVinted`) ; `audit-budget-lectures`
  §6 (2 rouges sur 18880b6). Banc `enligne.cjs` §8–13 et §5/7b révisés : **19
  rouges** sur le build de 18880b6, et **9 mutations de l'app** rouges
  (`SECTIONS=` pour ne rendre que la section concernée).
- ⚠️ **Non mesuré** : ce que Vinted répond vraiment à une lecture publique refusée
  (403 ou 404 ?) ; l'ordre réel du dressing public (une republication en tête —
  la relecture de la page 1 suppose ça) ; le script iOS du widget (absent du dépôt :
  `online: null` doit y afficher un tiret).


### Revue adverse de l'extension (17 octobre, 5.184) — trois défauts reproduits
Chacun REPRODUIT d'abord en exécutant le vrai `background.js` (`_fond-vm.cjs`,
harnais des audits), rouge sur 1872a1a (§6.1, arbre archivé, audit lancé depuis
lui), vert après.
- ⚠️⚠️ **Le plafond de 20 actions/heure cédait à deux gestes simultanés.**
  `compterAction` (et `compterLecture`) faisaient lire-ajouter-réécrire dans
  `chrome.storage.local` sans file : trois réponses lancées ensemble à 19
  actions partaient TOUTES les trois, et quatre gestes sur un budget vide n'en
  notaient qu'UN (la suite de l'heure dépassait encore). Le relais du téléphone
  rend ce cas réel (un geste du téléphone pendant un clic dans l'app). ⇒ une
  chaîne de promesses (`unCompteurALaFois`) sérialise le compte — ce n'est pas un
  tampon de données (§4.9), l'état reste dans le stockage.
  `audit-compteurs-concurrents.cjs` : 4 rouges sur l'avant.
- ⚠️⚠️ **Une marque Leboncoin ratée publiait la paire deux fois.** `markPosted`
  (après une publication réussie) et « Déjà publiée » (`lbcMarque`, `ebayMarque`)
  jetaient le résultat de l'écriture de `vinted_lbc_posted` : base qui hoquette ⇒
  l'app lisait « fait », la paire restait dans la file, et un nouveau « Publier »
  (le téléphone par le relais ne voit pas l'état des jobs) ouvrait un SECOND
  dépôt qui publie tout seul. ⇒ `writePosted`/`markLbcPosted` rendent le vrai
  résultat ; « Déjà publiée » ratée répond `lecture` ; une publication non notée
  garde `nonMarquee` sur sa commande, et `publierDepuisApp` retente la marque au
  clic suivant sans JAMAIS rouvrir de dépôt (`deja-publiee`, même confirmé).
  `audit-publier-app.cjs` : 4 rouges sur l'avant.
- **Relais : « en cours » écrasait « fait ».** `traiterRelais` inscrivait le
  suivi du bordereau AVANT d'écrire « en-cours » : un job rapide (PDF déjà prêt
  chez Vinted) écrivait « fait » pendant que « en-cours » traînait dans une base
  lente, et l'écrasait en arrivant — le téléphone restait « En cours sur ton
  ordinateur… ». Et « pdf » puis « fait » partaient en parallèle. ⇒ « en-cours »
  d'abord, puis le suivi, puis l'état relu (un job déjà fini est relayé) ;
  `relaisSuivreJob` passe ses étapes une à une. `audit-relais.cjs` §10 : 3 rouges
  sur l'avant.
- Cherché sans rien trouver de confirmé : helpers hors portée (balayage Babel de
  tous les fichiers de l'extension : 0), balayages non paginés (tous bornés par
  compte), lire-fusionner-réécrire sans garde de lecture ratée (tous gardés).
- Extension **5.184.0**, zip régénéré, `EXT_ATTENDUE` suivie. Aucune entrée
  d'`EXT_CAPACITES` : des corrections.


### Ce que sait faire l'extension dépend de SA version — `EXT_CAPACITES`
Le défaut le plus coûteux du projet (l'app promet ce que l'extension installée
ne sait pas faire) s'est reproduit **trois fois**. Il ne se traite pas au cas par
cas : l'app tient **une table**, chaque capacité portant **la version où elle est
arrivée** — vérifiée commit par commit sur `manifest.json`, pas devinée.

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `codes` | `capterRetraits` | **5.45.0** (27 août) | « l'extension va chercher les codes toute seule » |
| `releve` | `capterReleves` | **5.52.0** (5 sept.) | « l'extension récupère le relevé à ta prochaine visite » |
| `places` | `mpChoisi` | **5.54.0** (11 sept.) | « seules les annonces cochées partent sur Leboncoin » |
| `ebay` | `buildEbayData` | **5.55.0** (12 sept.) | « l'extension prépare tes annonces sur eBay » |
| `lbctitre` | `lbcTitre` | **5.55.4** (12 sept.) | « le titre exactement tel qu'il partira sur Leboncoin » |
| `photoslbc` | `photosEnOctets` | **5.58.0** (13 sept.) | « photos attachées au formulaire Leboncoin, rien sur ton ordinateur » |
| `photosebay` | `photosPourEbay` | **5.59.0** (13 sept.) | la même promesse, pour eBay |
| `repond` | `repondreAuxMessages` | **5.77.0** (19 sept.) | « elle répond aux questions posées sur tes annonces » |
| `commande` | `executerCommande` | **5.129.0** (2 oct.) | « Générer le bordereau » depuis l'app : l'app COMMANDE l'extension |
| `publication` | `publierDepuisApp` | **5.130.0** (3 oct.) | « Publier sur Leboncoin » / « Préparer sur eBay » depuis l'app |
| `lbcdate` | `dateVenteLbc` | **5.131.0** (3 oct.) | « ouvre Mes transactions, l'extension relève la date de vente » |
| `versement` | `capterDatesVersement` | **5.133.0** (3 oct.) | « l'extension va chercher la date de versement de tes ventes finalisées » |
| `messagerie` | `executerPourApp` | **5.135.0** (3 oct.) | lire un fil, accepter/refuser/faire une offre depuis l'app |
| `lbcpdf` | `pdfBordereauLbc` | **5.136.0** (3 oct.) | « 🖨 Imprimer le bordereau » Leboncoin, tamponné du titre et du N° |
| `lbcmsg` | `storeLbcMessages` | **5.153.0** (4 oct.) | Leboncoin → Messages : « l'extension relève tes non-lus, compte par compte » |
| `vestiaire` | `storeVcRecon` | **5.154.0** (4 oct.) | Vestiaire : « ouvre Vestiaire dans ce Chrome, l'extension apprend à le lire » |
| `vcmessages` | `rangerVcMessages` | **5.238.0** (27 oct.) | « elle relève le nombre de messages non lus Vestiaire en passant » |
| `vcachats` | `rangerVcAchats` | **5.239.0** (27 oct.) | « elle lit tes achats Vestiaire en passant » |
| ~~`detourage`~~ | `detourerPhotos` | ⛔ retiré de la table le 17 oct. (5.185) | Leboncoin/eBay ne détourent plus ; Vestiaire seul (`photosPourVestiaire`), sans réglage ni promesse |
| `supprimees` | `noterSuppression` | **5.165.0** (11 oct.) | « une suppression faite sur vinted.fr dans ce Chrome sort d'ici tout de suite » |
| `enligne` | `relireAnnoncesAutresComptes` | **5.170.0** (11 oct. — les 5.167/5.168 de production ne la portent pas) | « tes autres comptes sont relus à ta prochaine visite sur Vinted, sur n'importe lequel de tes comptes » — et seulement si l'extension est connectée à CE compte VRM (revue, 5.170) |
| `preuves` | `capterPreuvesVente` | **5.172.0** (11 oct. — ni la 5.167, ni la 5.168, ni la 5.170 publiées ne l'ont ; la 5.169 et la 5.171 sont prises par d'autres chantiers) | « l'extension lit toute seule la transaction des ventes en cours pas encore reliées (anti double vente) » |
| `relais` | `traiterRelais` | **5.183.0** (16 oct. — la 5.182 publiée par main, fiche Leboncoin, ne l'a pas) | « sur le téléphone : actions via ton ordinateur » (le relais lit le signe de vie, pas le pont) |
| `lbcpack` | `noterPackPhoto` | **5.185.0** (17 oct.) | « l'extension voit si tu as un pack photo Leboncoin » (`lbc_pack_photo`) |
| `vcpublier` | `publierVestiaire` | **5.235.0** (27 oct.) | « Préparer sur Vestiaire » depuis l'app |
| `annulee` | `purgeBordereauxAnnules` | **5.185.0** (17 oct.) | « le bordereau d'une vente annulée part tout seul » |
| `liaison` | `demanderLiaison` | **5.171.0** (11 oct. — la 5.170 de production ne la porte pas) | « je connecte l'extension à ton compte VRM — rien à taper » (session adressée) |
| `etatcompte` | `noterEtatCompte` | **5.181.0** (16 oct.) | « compte actif / banni par Vinted » relevé par l'extension (`panel_comptes_etat`) |
| `lbcfiche` | `appliquerAnnonceLbc` | **5.182.0** (16 oct.) | publier sur Leboncoin l'annonce CORRIGÉE dans la fiche de VRM (titre, prix, état, photos, description) |
| `confirmer` | `capterConfirmations` | **5.204.0** (21 oct.) | « relever les colis à confirmer (« Tout est OK ») avant leur date limite » |
| `retraitnotif` | `envoyerNotifsRetrait` | **5.204.0** (21 oct.) | « te prévenir quand elle lit un code de retrait dans une conversation » |
| `suivivinted` | `capterSuivisAchats` | **5.217.0** (24 oct. — ni la 5.214.0, ni la 5.215.0, ni la 5.216.0 publiées par `main` ne l'ont ; la table disait 5.216.0, le code dit 5.217.0) | « l'extension relève le suivi Vinted de tes achats » — seulement connectée à CE compte VRM, seule, au code à jour (revue du 24 oct.) |
| `transp` | `transpTick` | **5.291.0** (30 oct. — aucune version publiée ne l'a ; 5.290 était un numéro de branche) | « l'extension lit le statut chez le transporteur à la place du serveur quand celui-ci est refusé » |
| `lbcsupprime` | `supprimeLbcDepuisApp` | **5.291.0** (30 oct. — 5.288 était un numéro de branche) | « Supprimer de Leboncoin » depuis VRM, sur son clic et confirmé |
| `lbcstats` | `noterStatsAnnonceLbc` | **5.291.0** (30 oct.) | « favoris, vues et messages relevés sur tes annonces Leboncoin » |
| `favorisouvrir` | `ouvrirFavoriNatif` | **5.225.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `favorisliste` | `lirePageFavoris` | **5.218.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `favoris` | `executerMessageFavori` | **5.217.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `offresauto` | `autoAccepterOffres` | **5.234.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `vcauto` | `rangerVcAnnonces` | **5.236.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `vcventes` | `rangerVcVentes` | **5.237.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `republier` | `republierVinted` | **5.240.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `republiermodif` | `corpsAvecPrixBaisse` | **5.247.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `recreer` | `recreerVinted` | **5.248.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `lettre` | `recreerVinted` | **5.250.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `brouillon` | `publierBrouillon` | **5.251.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `versbrouillon` | `recreerVinted` | **5.253.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `republierbrouillon` | `recreerVinted` | **5.254.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `refaire` | `refaireBrouillon` | **5.255.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `republierpage` | `vintedPage` | **5.277.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `republierfile` | `miseEnLigneTick` | **5.279.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |
| `favorisperso` | `erreurVariablesFavori` | **5.281.0** | (ligne ajoutée le 30 oct. : la table ne la portait pas — voir la section du jour de son arrivée, et `audit-coherence`) |

⚠️ **DEUX SEUILS POUR UNE MÊME NOTION, EXPRÈS.** Les photos s'attachent côté
Leboncoin depuis la 5.58 et côté eBay depuis la 5.59 : un seul seuil aurait
menti dans un sens (promettre à une 5.58 que ses annonces eBay partent avec leurs
photos — le défaut le plus coûteux du projet) ou dans l'autre (réclamer une mise
à jour qui ne change rien, ce que le dossier interdit aussi). Et comme
`audit-coherence.cjs` exige qu'une capacité cite une **fonction** de
`background.js`, le pont eBay passe par `photosPourEbay` — une ligne de pont ne
se date pas, une fonction si. `MP_PLACES` porte `capPhotos` place par place.

`extSait(quoi)` rend **trois états** — `absente` (téléphone, autre navigateur) ·
`retard` · `ok` — et **jamais deux**. Une extension **muette** sur sa version est
antérieure à la 5.26 (le pont l'annonce depuis) donc antérieure à tout : elle
compte comme `retard`. **« Pas su » ne vaut pas « oui ».**

⚠️ **Le seuil est la version d'ARRIVÉE, jamais la dernière publiée.** Premier
jet : `EXT_LIT_LES_CODES = '5.52.0'` — or `capterRetraits` date de la 5.45. Une
5.48 installée sait très bien lire les codes, et l'app lui aurait dit « celle
installée ne sait pas encore » : **faux dans l'autre sens**, et il aurait cherché
une mise à jour qui ne change rien. `audit-coherence.cjs` vérifie les deux sens :
la fonction citée existe encore dans l'extension, et le seuil est **atteignable**
(≤ manifeste — un seuil plus haut ne s'afficherait jamais).

⚠️⚠️ **ET `audit-coherence.cjs` NE POUVAIT PAS ÉCHOUER.** Il imprimait des ❌ et
sortait **toujours en 0** : le balayage `for f in scripts/audit-*.cjs` le comptait
vert quoi qu'il arrive. Prouvé en cassant `EXT_ATTENDUE` à 9.99.9 — « ❌ version
d'extension attendue » à l'écran, code de sortie 0. §8 annonçait pourtant « il
vérifie que la constante suit le manifeste » : il le **racontait**. Un contrôle
qui ne peut pas échouer est **pire qu'absent — il rassure**. Il compte
maintenant (`ko`/`dit`) et sort en 1.

⚠️⚠️ **ET LA LIGNE DES PLACES ÉCRIVAIT LA MÊME PHRASE DEUX FOIS.** Vu au rendu
le 13 septembre, sur l'écran Annonces : Leboncoin et eBay portaient chacun
« *Ton choix est enregistré. C'est l'extension, dans ton Chrome, qui prépare
ensuite chaque annonce sur X — ouvre l'app sur l'ordinateur où elle est
installée.* » — **150 caractères écrits deux fois**, dont seul le nom de la place
changeait, et il est déjà dans le titre de la ligne juste au-dessus. C'est §7 mot
pour mot (les 13 × « code pas encore reçu », les 14 × « l'extension le
récupère »), sur l'écran où il coche ses annonces. La phrase commune se dit
**une fois au-dessus des lignes** ; sur la ligne il ne reste que ce qui
distingue.
- ⚠️ **On juge sur la PHRASE RENDUE, pas sur l'état** : deux places « en retard »
  ne réclament pas la même version (5.54 et 5.55), donc leurs phrases
  **distinguent** et restent sur leur ligne. Fusionner sur l'état aurait donné
  une seule consigne, fausse pour l'une des deux. D'où une clé qui porte tout ce
  qui varie.
- Le banc `capacites.cjs` **cherche la répétition**, pas une formule — un
  contrôle posé sur le libellé serait vert le jour où quelqu'un reformule
  (§6.5). Et il exige **les deux moitiés** : aucun doublon **et** les deux places
  toujours nommées — un contrôle qui n'aurait que la première serait vert sur un
  écran qui a perdu eBay.
- ⚠️⚠️ **ET MON PREMIER JET DE CE CONTRÔLE NE POUVAIT PAS ÉCHOUER.** Il exigeait
  deux phrases **identiques** — or les deux lignes différaient d'un mot (« sur
  Leboncoin » / « sur eBay »). **Vert sur le défaut**, donc *pire qu'absent : il
  rassurait* (même famille que le `DIST` absolu des quatorze bancs et
  qu'`audit-coherence.cjs` qui sortait toujours en 0). Ce qui se répète n'est pas
  la phrase exacte mais sa **substance** : on mesure le plus long morceau de
  texte **commun** à deux phrases rendues, et **60 caractères identiques** valent
  une phrase écrite deux fois, quel que soit le mot qui change au milieu.
  **2 échecs** sur le code d'avant, 0 après — et le message cite le morceau
  répété. *Un contrôle se vérifie sur le code d'AVANT, toujours, même quand la
  règle paraît évidente.*

⚠️ **Le bandeau se pose UNE fois, pas sur chaque carte.** Les 43 cartes
d'Annonces portent chacune le champ « Min. accepté » ; la phrase qui dit que
l'extension ne l'appliquera pas vit **au-dessus de la grille**, et seulement si
**au moins un plancher est posé** (mesuré le 8 septembre : **0 sur 329**) — sinon
c'est du bruit permanent. Elle dit **combien**, pour qu'il puisse le vérifier.
Le compte vient de `annStats` (§11 : même base que la grille, un seul
propriétaire), pas d'un second calcul.


### Le zip de l'extension — le défaut le plus coûteux du projet
Pendant des semaines l'app a dit « ton extension est en retard, mets-la à
jour », alors que **le zip de cette version n'existait nulle part** : le
manifeste était en 5.52.0, le seul zip du dépôt datait du 30 août en 4.13.0, et
l'app n'offrait **aucun lien de téléchargement**. Pire, la consigne disait
« clique sur ⟳ dans chrome://extensions » — or ⟳ recharge le **dossier du
disque**, donc la même vieille version. Il ne pouvait pas mettre à jour, quoi
qu'il fasse — et tout ce que l'app lui promettait ensuite (les codes de retrait
lus dans ses conversations) en dépendait.
- Le zip vit dans `public/VRM-extension.zip`, se dézippe en **un seul dossier au
  nom stable** (`VRM-extension`) pour qu'il remplace l'ancien au même endroit.
- `scripts/audit-extension-zip.cjs` vérifie que le zip livré porte la version du
  manifeste, qu'`EXT_ATTENDUE` suit, qu'il tient en un dossier, qu'il contient
  tous les fichiers, que l'app le propose, et qu'aucun zip périmé ne traîne.
- **Après toute modification de `vinted-sync-extension/`, régénérer le zip.**


### L'extension sur tous les navigateurs qui l'acceptent, et sur Android (18 octobre, 5.188)
Julien : « si on doit la publier elle doit marcher sur tous les moteurs de recherche qui acceptent et sur téléphone ».
- **Deux paquets** (`zip-extension.cjs --store … --firefox …`) : Chromium (Chrome, Edge, Opera, Brave — le manifeste de la source tel quel) et Firefox ordinateur + Android (`manifesteFirefox` : page de fond `background.scripts`, `browser_specific_settings.gecko` id `vrm@vrm.center` — DÉFINITIF —, Firefox 128 min, `data_collection_permissions`, `gecko_android`, sans `externally_connectable`). Même code octet pour octet ; `scripts/extension-firefox/compat-firefox.js` en tête de chaque script non-MAIN et de la fenêtre : si `chrome.*` ne rend pas de promesse, un appel sans rappel part sur `browser.*`, un appel avec rappel et les écouteurs restent sur `chrome.*` ; sur Chrome il ne fait rien. `web-ext lint` (le validateur d'AMO) : **0 erreur, 0 avertissement** (les 6 `innerHTML =` passent par `poserHtml`, DOMParser, valeurs toujours par `esc`).
- **La liaison sans canal adressé** : sous Firefox la page n'a pas `chrome.runtime`. `versExtension` passe alors par le pont (`vmrDemandeUn('adresse', {ext, msg})`) ; `bridge.js` ne relaie que si `ext` est SON identifiant ; le fond (`action:'adresse'`) exige l'origine de l'app et appelle les MÊMES `demanderLiaison` / `recevoirSessionAdressee` / `deconnexionAdressee` (nonce 2 min, une fois, compte annoncé). L'ancien message `session` de la page reste refusé. `ID_EXT` accepte les identifiants Chrome et Firefox (aussi pour `?lier-extension=`). Chrome garde son canal, inchangé.
- **Téléphone** : un téléphone dont l'extension répond (Firefox Android) agit ICI (`raisonExtGlobale` : `sansSouris && !vmrExtPresent()` ; le relais s'éteignait déjà dans ce cas). iPhone : toujours le relais. Les bancs « TÉLÉPHONE » de `pont.cjs` servent désormais un iPhone SANS extension (avant : un pont qui répondait sur un téléphone — une forme impossible jusqu'ici).
- **Premiers pas selon le navigateur** (`src/navigateurExtension.js`) : `LIENS_BOUTIQUES` (vides tant que les fiches ne sont pas validées — jamais un lien deviné) ; lien rempli ⇒ « Installer depuis la boutique » ; Firefox sans lien ⇒ « pas encore en ligne, ouvre vrm.center dans Chrome/Edge/Brave/Opera » (le zip est un paquet Chromium, Firefox ne l'installe pas) ; Safari ⇒ pas accepté. Texte « l'extension ne répond pas » : `about:addons` sous Firefox, `edge://extensions` sous Edge.
- Preuves : `audit-extension-navigateurs.cjs` (43 contrôles ; **16 rouges sur 526a6c1** ; mutations « pont qui relaie sans regarder l'identifiant » et « compat absente des scripts de contenu » ⇒ rouges ; le fond SANS la compat dans un Firefox imité ne lit plus son stockage) ; `_fond-vm.cjs` option `firefox` (chrome à rappels seuls + browser à promesses) ; banc `pont.cjs` « FIREFOX » + « FIREFOX POUR ANDROID » : **5 rouges sur le build de 526a6c1**, vert après.
- ⚠️ **Non mesuré** : un vrai Firefox (bloqué d'ici) — le premier essai sera chez Julien ; Edge pour Android (extensions pas ouvertes à tous). Gestes de Julien : `docs/boutiques-extension.md` (comptes Edge/Opera/AMO gratuits, adresse de contact, puis remplir `LIENS_BOUTIQUES`).


### Fiabilité de l'extension, mesurée chez lui (19 octobre, 5.193)
**Mesuré** (lecture seule, `panel_diag_capture`, extension installée **5.188**,
captures du 17-18 oct. sur 7 comptes) : `ecriture_ratee_vinted_accounts_400` ×82,
`ecriture_ratee_harvest_{txn,conv,inbox,seen_urls,profile}_400` (~40),
`forme_inconnue_champ_conversation` ×246 avec `cles=[code,message,message_code]`,
`conversation_lecture_ou_forme_ratee` ×206, `photos_page_refuse_429` ×15,
`label_ko_statuts_200_200_200` ×32 (Vinted répond sans URL : pas un défaut de code).
Quatre défauts, reproduits sur le vrai `background.js` (`audit-fiabilite-fond.cjs`,
22 contrôles, **14 rouges sur la 5.192**, `--prouve` : 5/5 mutations rouges) :
- ⚠️⚠️ **Base cloisonnée, session VRM morte ou en pause ⇒ écriture vouée au 400.**
  `withOwner` sans `owner`, clé publique, cible `id`/`vinted_user_id` (aucun index
  unique) : la capture perdue, une requête pour rien. Et la session était relue
  par ligne puis pour l'en-tête (un renouvellement en route mélangeait `owner` et
  clé publique). `supabaseUpsert` lit la session UNE fois ; cloisonnée sans
  session ⇒ rien ne part, diagnostic `ecriture_ratee_<famille>_sans_session`, et
  le logo dit « ta session VRM n'a pas pu être renouvelée » (plus « ça réessaie
  tout seul »). `null` (pas su) garde le comportement d'avant.
- **Un refus de Vinted (`code ≠ 0` + `message_code`) n'est plus une capture**
  (`estErreurVinted`) : ni fausse alerte « Format d'un site », ni ligne rangée, ni
  recul de la base dans la moisson ; compté `ignore_erreur_vinted_<type>`.
- **`vinted_item_details` : une écriture à la fois** (`unItemDetailsALaFois`) —
  la capture photo réécrivait la ligne depuis sa copie du début de boucle et
  EFFAÇAIT une fiche rangée entre-temps (page ouverte, clic « Publier ») ; deux
  `saveItemDetail` simultanés aussi. Elle relit au moment d'écrire et ne pose que
  ses fiches ; relecture ratée ⇒ rien écrit, les annonces seront relues.
- **Capture photo : un 429/403/401/coupure ne pose plus le mémo de 6 h**
  (`memoApresEchec`, la règle des codes de retrait) et arrête la boucle.
- ⚠️ Onze audits servaient une base « cloisonnée » (sonde de schéma à 200) **sans
  session** — une forme où la production répond 400 (§6.3) : ils fournissent
  maintenant une session (`ctx.authToken`).
- **Geste de Julien** : installer la 5.193 (remplacer le dossier, puis ⟳ dans
  chaque Chrome) ; s'il voit « session VRM n'a pas pu être renouvelée » sur le
  logo, cliquer le logo pour se reconnecter.



### 31 octobre (soir) — « terminer le site », côté Vinted et extension (5.292.0 → servie en 5.293.0 avec le chantier Leboncoin, branche `finir-vinted`)
Recensé les points ouverts : la plupart étaient DÉJÀ réglés (visionneuse du reçu et Échap, e-mails d'action
de Vinted notifiés, `tout-generer`, `audit-politique-hotes`, `audit-preuve-vente` — tous verts ; les lignes
« non corrigé » qui les citent sont périmées).
- **La raison d'un refus de photo voyage** (« à faire côté extension », revue du 11 oct.) : `photoBytes` rend
  `statut` (404/410/429/5xx, 0 = réseau), `bridge.js` relaie `statut` et `error`, `vmrPhotoIssue` rend tout de
  suite (un pont vivant qui dit pourquoi n'attend plus la grâce de 1,5 s des ponts orphelins), et la règle
  (`genreRefus`, `src/photosVinted.js`) ne redemande plus un lien MORT (404/410) avant `RECUL_MORT_MS` = 30 min
  (ni témoin, ni retour de l'extension, ni `online`), fait passer les refus PASSAGERS en tête du témoin. Sans
  statut (extension d'avant, route serveur) : la règle d'avant, inchangée. Un 403 reste « pas su ».
- **Détourage Vestiaire** : `cle-pas-su` (503, clé Photoroom du vendeur illisible chez VRM) arrête la série
  (`DETOURAGE_ARRET` ; 6 photos = 6 appels avant, au plus les 3 en vol après) et se dit en français sur
  Vestiaire (`RAISONS_DETOURAGE`, plus le code brut).
- Preuves : `audit-photo-pont.cjs` (chaîne réelle photoBytes → bridge.js → vmrPhotoIssue, 18 contrôles ;
  13 rouges sur origin/main, mutation « pont sans statut » 10 rouges) ; `audit-photos-vinted.cjs` section
  « raison du pont » (4 rouges sur origin/main ; mutations `statut-ignore` 4, `temoin-sans-genre` 2,
  `mort-online` 2) ; `audit-detourage-ext.cjs` (+ `cle-pas-su`, seuil « 3 photos en vol », contrôle
  « chaque raison d'arrêt a sa phrase » ; 1 rouge sur origin/main, mutation « phrase retirée » rouge).
  `tout-generer.cjs` lit `BANC_PORT`.
- ⚠️ Non mesuré : ce que le CDN de Vinted répond vraiment au service worker pour un lien expiré (404 ? 403 ?).

## 31 octobre (soir) — 5.294.0 : fiabilité des annonces Leboncoin et Vestiaire

La 5.293.0 a été soumise à addons.mozilla.org : son contenu ne change plus. 5.294.0
(manifeste, `CODE_VERSION`, `EXT_ATTENDUE`, `CAPTEUR_VERSION`, `relaisVersion`,
zips régénérés) porte deux corrections de la loi §4.2 — détail dans
`historique-leboncoin.md` et `historique-vestiaire.md` (31 octobre, soir) :
une capture Leboncoin qui ne porte pas un champ (référence VRM, compte, prix) ne
l'efface plus ; une liste Vestiaire filtrée ne passe plus pour la liste entière.
Aucune capacité nouvelle (`EXT_CAPACITES` inchangée : l'app ne promet rien de neuf).
Preuve : `scripts/audit-fiabilite-annonces.cjs` (+ `--prouve`).

## 31 octobre (soir) — 5.294.0 : le rattrapage « quand je reviens sur Vinted »

Julien (iPhone, Orion) : « fais le rattrapage quand je reviens sur Vinted ».
- **Trou** : sans `alarms`, chaque message réveille `rattraperMinuteries()`, mais une
  tâche ne repart que si elle est DUE (`PERIODES` : `cancale-sync` 10 min,
  `cancale-active` 20 min). Revenir sur l'onglet Vinted après 5 à 9 min ne relisait
  rien ; `inject.js` relance bien `activeHarvest` 3 s après, mais sous sa garde de
  page (`ACTIVE_TTL`). Même trou sur Chrome après une veille.
- **Fait** : `content.js` envoie `{from:'vrm-retour', action:'vintedVisible'}` au
  `visibilitychange` visible (vinted.* seulement, 1,5 s après pour laisser passer
  les cookies d'Orion). `retourSurVinted` (background.js) : onglet vinted.* (adresse
  de l'ONGLET, cadre principal) ; au plus une fois par 3 min (`vrmRetourVinted`,
  daté dans `chrome.storage.local` AVANT d'agir) ; seulement si la dernière lecture
  COMPLÈTE du dressing du compte ouvert (`vrmCaptureComplete[uid]`, posée par
  `storeHarvestRow` quand `dressingCompletFaitFoi` ET l'écriture a abouti) date de
  plus de 3 min ; `gardeLecture(uid, …, 'enligne')` (compte connecté = compte lu,
  pause 429/403, budget de LECTURE 20/h avec la réserve argent/colis) — refus ⇒
  rien ne part, noté `retour_vinted_<code>`, la place des 3 min n'est pas prise ;
  puis `captureDomain` + `runActive` une fois (tous leurs garde-fous : session VRM,
  compte supprimé, recul de la base, file Vinted une requête à la fois). Chrome
  aussi (même règle).
- Preuve : `scripts/audit-retour-vinted.cjs` (vrai background.js + vrai
  content.js) : retour après 5 min ⇒ une relecture ; 30 s après ⇒ rien ; trois
  retours simultanés ⇒ une ; lecture complète d'il y a 1 min ⇒ rien ; budget épuisé
  ⇒ rien, noté ; pause ⇒ rien ; autre site ou cadre ⇒ rien ; partielle ne date
  pas, complète date. 9 rouges sur le code d'avant ; `--prouve` : 6 mutations
  rouges. Aucune capacité nouvelle dans `EXT_CAPACITES` (l'app ne promet rien).
- ⚠️ Non mesuré sur un vrai iPhone : qu'Orion livre bien `visibilitychange` au
  script de contenu au retour sur l'onglet (c'est le standard ; à vérifier chez lui).
- ⚠️ Le premier retour après l'installation de la 5.294 relit toujours (aucune
  lecture complète encore datée) : une fois, puis la règle des 3 min.

## 1er novembre — Audit des actions : Republier, plafonds, plusieurs Chrome (extension 5.307.0)

- **X8** : `rendreActions` rend SES places : `compterAction` rend l'horodatage exact de
  la réservation (`at`), `gardeStricte(…, { recu })` le transmet ; on retire d'abord ces
  entrées-là (repli d'avant la 5.307 : les plus ANCIENNES ≥ `depuis`, plus les plus
  récentes, qui étaient celles d'autres gestes). Republier, favoris et Vestiaire.
- **X9** : suppression « sans réponse claire » (republier ET en ligne → brouillon) ⇒
  verrou de 30 min sur l'annonce (`poserVerrouRecreer`) : une relance ne refait plus un
  second brouillon ni une seconde suppression (`audit-recreer` J3, rouge sur l'avant).
  « Brouillons → en ligne » reste ouvert.
- **X6 (en partie)** — plusieurs Chrome sur un compte : (a) le QUOTA DU JOUR se compte
  aussi en base (`coffre_{uid}_*.versBrouillon.supprimeLe`, tous les Chrome ; le plus
  grand des deux compte) ; base muette ⇒ refus (fail-closed), rien n'est touché ;
  (b) le VERROU de republication est aussi en base, sur la ligne de l'annonce
  (`coffre_{uid}_{id}.versBrouillon` : en cours, brouillon flou, suppression ou mise en
  ligne incertaine, < 30 min) — la relance depuis un AUTRE Chrome est refusée sans
  requête. `audit-republier-plusieurs-chrome.cjs` (5 rouges sur l'avant, 4 mutations).
  ⏳ **À FAIRE (décision de Julien)** : le plafond de 50 actions/heure (`vrmActions`)
  reste par navigateur (deux Chrome = 100/h, mesuré et rapporté par l'audit, §E). Le
  passer en base (ligne par compte en comparer-et-échanger, jamais `main`) toucherait
  CHAQUE geste (bordereaux, réponses, offres) : une base injoignable les arrêterait
  tous (fail-closed). Pas fait ici.
- X2/X3 (favoris) : historique favoris-messages ; X4 (Leboncoin) : historique leboncoin.
- Version **5.307.0** (CODE_VERSION, manifeste, EXT_ATTENDUE, CAPTEUR_VERSION,
  relaisVersion), zip et paquets Orion régénérés ; `audit-extension-zip`,
  `audit-coherence`, les 40 audits sur `_fond-vm` verts.

## 2 novembre — Republier qui règle ses problèmes (5.310.0)

Julien : « si il manque une catégorie dans une annonce, ça tape indéfiniment sur le
bouton Publier… il faut qu'elle puisse remplir elle-même ou demander ».
Commencé par un agent (branche `claude/republier-intelligent`, extension seule, arrêté
avant la fin), terminé sur `claude/republier-question` :
- `reglerAvant` (background.js) : réponses de Julien, puis vérification des champs ;
  un champ vide est repris UNE fois des sources d'IDENTITÉ de la paire (coffre de
  l'ancienne annonce, sa recette acceptée par Vinted, sa fiche) — jamais d'une autre
  annonce, jamais du titre. **Deux tours** : une catégorie reprise rend l'état
  obligatoire, repris au second tour (défaut trouvé par l'audit sur le travail de l'agent).
- Il manque encore un champ ⇒ RIEN n'est envoyé, l'extension rend `question`
  { champ, nom, options (valeurs de Vinted déjà connues : grille en cache 24 h,
  couleurs, catégories déjà acceptées), geste }. Aucune requête Vinted pour la poser.
- App : `avecCouleurBrouillon` pose la question (feuille `askChoix`), une fois par
  champ, trois au plus ; dans l'atelier, la file ne s'arrête pas : la ligne porte
  « Choisir la catégorie », la réponse repart pour CETTE paire seulement.
- Un refus de Vinted qui NOMME le champ est retenu (`vrmRefusRepub`, signature du
  corps, 7 j) : le même corps n'est jamais renvoyé. Un refus muet n'est pas retenu.
- P10 : `compterActionUn`/`compterLectureUn` rendaient `ok:true` sur un stockage en
  panne ⇒ désormais fermés (`code:'stockage'`, phrase « Recharge l'extension »).
- P11 : le message joint à un refus d'offre automatique prend sa place dans le plafond.
Preuve : `audit-republier-question` 16 contrôles ; sur la 5.309 de `main` 6 rouges,
sur le travail de l'agent 2 rouges (second tour), mutations (refus muet retenu,
réponse hors liste acceptée) rouges.

## 2 novembre (soir) — extension 5.311.0 : frein après refus, numéros et annonces du seul compte

Julien (15 h 45) : « quand l'extension republie elle oublie de tout prendre en compte, elle
avait oublié la couleur et la taille, et elle insistait, et Vinted a détecté
l'automatisation » ; « quand je suis sur le compte Angèle et que je me promène sur le compte
Arthur, je ne veux pas voir le numéro associé à l'annonce d'Arthur » ; « tant que l'extension
n'a pas capté depuis le compte où l'annonce est, elle ne peut pas ajouter une annonce dans
VRM — c'est ce qui s'est passé avec vendeurx_j ».
Mesuré (diagnostic `panel_diag_capture`, compteurs cumulés) : `brouillon_publier_refuse_400`
11, `vinted_refus_champs_size` 10, `republier_mise_en_ligne_refusee_400` 6,
`refaire_mise_en_ligne_refusee_400` 3, une fois `listing_restricted`.
- **Frein** : tout refus 4xx (hors 401/429) d'un geste de republication (création, brouillon,
  mise en ligne, changement de prix) pose `vrmFreinRepub[uid]` : 30 min, 24 h si la réponse
  parle de restriction. `recreerVinted`, `publierBrouillon`, `refaireBrouillon`,
  `republierVinted` et la mise en ligne planifiée s'arrêtent avant toute requête
  (`code:'frein-refus'`, phrase avec l'heure de reprise) ; l'atelier arrête la file.
  Complète la 5.310 (champ manquant repris ou demandé AVANT l'envoi, refus nommé jamais
  renvoyé tel quel).
- **`<enligne-regle>` (app = extension)** : une annonce vue seulement dans la lecture PUBLIQUE
  d'un autre compte n'est plus ajoutée ; un compte sans capture connectée n'apparaît pas ;
  `relireAnnoncesAutresComptes` ne relit que les comptes déjà captés connectés
  (`lecturesParCompte().propres`). `audit-enligne` : les cas de l'ancienne règle retournés.
- **Numéros sur Vinted** : `numerosPermisDansPage` rend l'uid du compte de l'onglet ;
  `numerosDuCompte` ne rend que les N° dont le compte (`accountId` de la fiche, uid de la
  ligne `harvest_{uid}_txn_*` / `_orders_sold`) est celui-là ; compte inconnu ⇒ rien.
  `audit-numero-vinted` « autre compte » : 3 rouges sur la 5.310.

## 2 novembre (soir) — 5.312.0 : lecture d'abord, plafond par compte

- Julien (16 h 09) : « tout est déjà rempli, l'extension a simplement à lire ». Mesuré dans
  `recreerVinted` : une recette apprise (`vrm_vinted_modele`) servait de BASE, et la lecture
  de la page « Modifier » (`GET item_upload/items/{id}`) n'était faite que si la recette
  manquait ; plus loin une seconde lecture partait, et son contenu était JETÉ. Une recette
  ancienne sans taille partait donc sans taille (le refus `size` ×10 de son diagnostic).
  Désormais : quota du jour, verrou et place dans l'heure d'abord (aucune requête), puis
  UNE lecture de l'annonce, dont les champs (catégorie, attributs, couleur, colis, marque)
  l'emportent sur la recette (`itemPourRecreer({ vivant })`). `audit-recreer` C3b : sur la
  5.310, catégorie 77 de la recette et AUCUNE taille, deux lectures ; après : les valeurs de
  Vinted, une lecture.
- Plafond 50/h par COMPTE (audit X6, son « oui ») : `actions_compte_{uid}_{navigateur}` (un
  écrivain par ligne), `compterActionUn` additionne les autres Chrome ; base muette ⇒ ce
  Chrome seul + `actions_partagees_pas_lues`. `audit-republier-plusieurs-chrome` E : 100
  actions acceptées sur l'avant, 50 après.
- Intègre le chantier d'agent `claude/brouillons-avancee` (brouillons proposables par compte
  et lecture complète, file de Republier figée au lancement, bloc d'avancée fixe).

## 2 novembre (soir) — 5.313.0 : le frein tenu dans la file (revue indépendante de la 5.311-5.312)

Une relecture sans les notes de la session a trouvé cinq trous ; chacun a son contrôle
dans `audit-recreer` (R1-R5), rouge sur la 5.312.0, vert en 5.313.0.
- **R1** Le frein n'était lu qu'à l'ENTRÉE : une paire qui attendait dans la file pendant
  qu'une autre était refusée partait quand même (photos, brouillon, suppression de
  l'ancienne, brouillon laissé hors ligne — mesuré : 4 envois). Il est relu au début de
  chaque tâche de la file (`recreerVinted`, `publierBrouillon`, `refaireBrouillon`,
  `republierVinted`) ; rien ne part, les places réservées sont rendues.
- **R2** `refusRestreint` prenait « limite »/« limité » du message pour une restriction
  (24 h, « Vinted limite les mises en ligne ») : seul le signal (`restrict`, `suspend`)
  compte ; un refus ordinaire freine 30 min.
- **R3** Une lecture vivante refusée (budget, 5xx) sautait la vérification « l'annonce
  existe encore ? » : elle n'est sautée que si l'annonce a été VUE (`codes`, ou `vu` :
  200 de forme inconnue). Et si Vinted ne répond pas à cette vérification non plus,
  rien n'est créé (« VRM ne sait pas si elle existe encore »).
- **R4** Le plafond partagé lisait `like.actions_compte_{uid}_*` : en SQL `_` vaut
  n'importe quel caractère (le compte 1111 comptait pour le 111). Filtré par
  l'identifiant exact. Le faux PostgREST des audits (`_fond-vm.cjs`) traite
  maintenant `_` comme Postgres.
- **R5** Modifier le prix sous frein consommait une action de l'heure : le frein est lu
  avant de compter.

### 3 nov. — Prix partout, dupliquer, histoire, modèles (`claude/annonces-outils`)
Récit : `historique-interface-stock.md` (« LES QUATRE OUTILS DES ANNONCES »). Ici : aucune version neuve : le prix Vinted passe par `republierVinted` (capacité `republiermodif`) ; sans elle « À faire sur le site ».

## 4 novembre — Extension 5.319.0 (`claude/ext-5319`)

- Offres Vestiaire lues et réponse sur son clic (`vcoffres`, `vcoffrerepondre`) : récit dans `historique-vestiaire.md`.
- **Avis Vinted reçus** (`avis`, `capterAvis`, demande du coordinateur) : à la visite, APRÈS l'argent et les colis,
  UNE lecture `GET /api/v2/user_feedbacks?user_id={id de PROFIL}&page=1&per_page=20&by=all` (l'identifiant de profil
  lu en scalaire dans `harvest_{uid}_profile`, comme le dressing et le porte-monnaie ; à défaut l'uid), compte connecté
  seulement (`gardeLecture`, classe « suivi » : sous la réserve de l'argent et des colis, budget de LECTURE 20/h),
  une fois par 24 h et par compte (`vrmAvisFaits`). Rangé dans `harvest_{uid}_feedbacks` :
  `payload.user_feedbacks[] = { id, rating, created_at, created_at_ts, feedback }` (+ `pagination` si donnée) — jamais
  la personne. ⚠️ Forme JAMAIS mesurée : sans tableau `user_feedbacks`, RIEN n'est écrit (diag `avis_forme_inconnue`,
  échantillon des NOMS de clés). Aucun rappel d'évaluation. `scripts/audit-avis-vinted.cjs` (16 contrôles, rouge sur
  main ; mutations garde/forme/personne/24 h tuées à la main).
- Porte-monnaie : AUCUNE requête ajoutée — `/api/v2/users/{pid}/payouts` est déjà lu à chaque visite et la page
  « porte-monnaie » est déjà captée (`harvest_{uid}_billing`, deux formes). Récit : `historique-compta-urssaf-abonnement.md`.
- `audit-vc-messages` M9 jugeait `EXT_CAPACITES.vcfil` = version du manifeste (rouge à chaque montée) : il juge
  désormais la version d'ARRIVÉE (5.317.0).
- Versions : `CODE_VERSION`, manifeste, `CAPTEUR_VERSION`, `relaisVersion`, `EXT_ATTENDUE` = 5.319.0 ; zip régénéré.


## Déplacé de CLAUDE.md §9 le 11 nov. (lot achat-photo), tel quel

## Déplacé de CLAUDE.md §9 le 11 nov. (tel quel)
- **11 nov. · Extension 5.340 (finitions)** : mode vacances au journal (accepté et relu seulement) ; prix de vente Vestiaire (`sellerPrice`) ⇒ facture Pro Vestiaire, sinon refus d'avant ; avis : historique daté par lecture (« +N avis », 90 j, nombres seuls) ; audits : imports recollés dédoublonnés. `docs/passation/2026-11-11-extension-5340.md`. Geste : installer 5.340.0.
## Lignes de CLAUDE.md §9 déplacées telles quelles le 11 nov. (taille du dossier)
- **10 nov. · Mode vacances tous comptes (lot O, ext. 5.338)** : Paramètres → Mes comptes → « Mode vacances » : état LU par compte (`is_on_holiday` du profil, mesuré ; « — » pas su), « Tout mettre en vacances » / « Tout rouvrir » = UN compte par clic, celui de l'onglet ; le geste de Vinted jamais vu ⇒ appris sur SON geste (`noteVacances` → `vinted_vacances_recette`, `/users/{current|son n°}` seulement), relu après ; Leboncoin/eBay/Vestiaire « À faire sur le site ». `docs/passation/2026-11-10-mode-vacances.md`. Geste : installer 5.338.0, puis poser et retirer une fois le mode vacances à la main sur vinted.fr.


## Lignes du tableau §8 de CLAUDE.md déplacées telles quelles le 12 nov. (agent2-favoris-compte, sous 59 000 octets)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `codes` | `capterRetraits` | **5.45.0** (27 août) | « l'extension va chercher les codes toute seule » |
| `releve` | `capterReleves` | **5.52.0** (5 sept.) | « l'extension récupère le relevé à ta prochaine visite » |
| `places` | `mpChoisi` | **5.54.0** (11 sept.) | « seules les annonces cochées partent sur Leboncoin » |
| `ebay` | `buildEbayData` | **5.55.0** (12 sept.) | « l'extension prépare tes annonces sur eBay » |
| `lbctitre` | `lbcTitre` | **5.55.4** (12 sept.) | « le titre exactement tel qu'il partira sur Leboncoin » |
| `photoslbc` | `photosEnOctets` | **5.58.0** (13 sept.) | « photos attachées au formulaire Leboncoin, rien sur ton ordinateur » |
| `photosebay` | `photosPourEbay` | **5.59.0** (13 sept.) | la même promesse, pour eBay |
| ~~`repond`~~ | `repondreAuxMessages` | ⛔ n'existe plus dans l'extension ni dans `EXT_CAPACITES` (constaté le 2 nov.) | aucune promesse |
| `commande` | `executerCommande` | **5.129.0** (2 oct.) | « Générer le bordereau » depuis l'app : l'app COMMANDE l'extension |
| `publication` | `publierDepuisApp` | **5.160.0** (le code fait foi ; arrivée 5.130.0 le 3 oct.) | « Publier sur Leboncoin » / « Préparer sur eBay » depuis l'app |
| `lbcdate` | `dateVenteLbc` | **5.131.0** (3 oct.) | « ouvre Mes transactions, l'extension relève la date de vente » |
| `versement` | `capterDatesVersement` | **5.133.0** (3 oct.) | « l'extension va chercher la date de versement de tes ventes finalisées » |
| `messagerie` | `executerPourApp` | **5.135.0** (3 oct.) | lire un fil, accepter/refuser/faire une offre depuis l'app |
| `lbcpdf` | `pdfBordereauLbc` | **5.136.0** (3 oct.) | « 🖨 Imprimer le bordereau » Leboncoin, tamponné du titre et du N° |
| `lbcmsg` | `storeLbcMessages` | **5.153.0** (4 oct.) | Leboncoin → Messages : « l'extension relève tes non-lus, compte par compte » |
| `vestiaire` | `storeVcRecon` | **5.154.0** (4 oct.) | Vestiaire : « ouvre Vestiaire dans ce Chrome, l'extension apprend à le lire » |
| `vcmessages` | `rangerVcMessages` | **5.238.0** (27 oct.) | « elle relève le nombre de messages non lus Vestiaire en passant » |
| `vcachats` | `rangerVcAchats` | **5.239.0** (27 oct.) | « elle lit tes achats Vestiaire en passant » |
| ~~`detourage`~~ | `detourerPhotos` | ⛔ retiré de la table le 17 oct. (5.185) | Leboncoin/eBay ne détourent plus ; Vestiaire seul (`photosPourVestiaire`), sans réglage ni promesse |
| `supprimees` | `noterSuppression` | **5.165.0** (11 oct.) | « une suppression faite sur vinted.fr dans ce Chrome sort d'ici tout de suite » |
| `enligne` | `relireAnnoncesAutresComptes` | **5.170.0** (11 oct. — les 5.167/5.168 de production ne la portent pas) | « tes autres comptes sont relus à ta prochaine visite sur Vinted, sur n'importe lequel de tes comptes » — et seulement si l'extension est connectée à CE compte VRM (revue, 5.170) |
| `preuves` | `capterPreuvesVente` | **5.172.0** (11 oct. — ni la 5.167, ni la 5.168, ni la 5.170 publiées ne l'ont ; la 5.169 et la 5.171 sont prises par d'autres chantiers) | « l'extension lit toute seule la transaction des ventes en cours pas encore reliées (anti double vente) » |
| `relais` | `traiterRelais` | **5.183.0** (16 oct. — la 5.182 publiée par main, fiche Leboncoin, ne l'a pas) | « sur le téléphone : actions via ton ordinateur » (le relais lit le signe de vie, pas le pont) |
| `lbcpack` | `noterPackPhoto` | **5.185.0** (17 oct.) | « l'extension voit si tu as un pack photo Leboncoin » (`lbc_pack_photo`) |
| `vcpublier` | `publierVestiaire` | **5.235.0** (27 oct.) | « Préparer sur Vestiaire » depuis l'app |
| `annulee` | `purgeBordereauxAnnules` | **5.185.0** (17 oct.) | « le bordereau d'une vente annulée part tout seul » |
| `liaison` | `demanderLiaison` | **5.171.0** (11 oct. — la 5.170 de production ne la porte pas) | « je connecte l'extension à ton compte VRM — rien à taper » (session adressée) |
| `etatcompte` | `noterEtatCompte` | **5.181.0** (16 oct.) | « compte actif / banni par Vinted » relevé par l'extension (`panel_comptes_etat`) |
| `lbcfiche` | `appliquerAnnonceLbc` | **5.182.0** (16 oct.) | publier sur Leboncoin l'annonce CORRIGÉE dans la fiche de VRM (titre, prix, état, photos, description) |

## Lignes du tableau §8 de CLAUDE.md déplacées telles quelles le 13 nov. (lot 47, sous 59 000 octets)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `confirmer` | `capterConfirmations` | **5.206.0** (le code fait foi ; arrivée 5.204.0 le 21 oct.) | « relever les colis à confirmer (« Tout est OK ») avant leur date limite » |
| `retraitnotif` | `envoyerNotifsRetrait` | **5.206.0** (le code fait foi ; arrivée 5.204.0 le 21 oct.) | « te prévenir quand elle lit un code de retrait dans une conversation » |
| `suivivinted` | `capterSuivisAchats` | **5.217.0** (24 oct. — ni la 5.214.0, ni la 5.215.0, ni la 5.216.0 publiées par `main` ne l'ont ; la table disait 5.216.0, le code dit 5.217.0) | « l'extension relève le suivi Vinted de tes achats » — seulement connectée à CE compte VRM, seule, au code à jour (revue du 24 oct.) |
| `transp` | `transpTick` | **5.291.0** (30 oct. — aucune version publiée ne l'a ; 5.290 était un numéro de branche) | « l'extension lit le statut chez le transporteur à la place du serveur quand celui-ci est refusé » |
| `lbcsupprime` | `supprimeLbcDepuisApp` | **5.291.0** (30 oct. — 5.288 était un numéro de branche) | « Supprimer de Leboncoin » depuis VRM, sur son clic et confirmé |
| `lbcstats` | `noterStatsAnnonceLbc` | **5.291.0** (30 oct.) | « favoris, vues et messages relevés sur tes annonces Leboncoin » |
| `favorisouvrir` | `ouvrirFavoriNatif` | **5.225.0** | (ajoutée à la table le 30 oct.) |
| `favorisliste` | `lirePageFavoris` | **5.218.0** | (ajoutée à la table le 30 oct.) |

## Lignes du tableau §8 de CLAUDE.md déplacées telles quelles le 14 nov. (sous 59 000 octets)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `favoris` | `executerMessageFavori` | **5.217.0** | (ajoutée à la table le 30 oct.) |
| `offresauto` | `autoAccepterOffres` | **5.234.0** | (ajoutée à la table le 30 oct.) |
| `vcauto` | `rangerVcAnnonces` | **5.236.0** | (ajoutée à la table le 30 oct.) |
| `vcventes` | `rangerVcVentes` | **5.237.0** | (ajoutée à la table le 30 oct.) |
| `republier` | `republierVinted` | **5.240.0** | (ajoutée à la table le 30 oct.) |
| `republiermodif` | `corpsAvecPrixBaisse` | **5.247.0** | (ajoutée à la table le 30 oct.) |
| `recreer` | `recreerVinted` | **5.248.0** | (ajoutée à la table le 30 oct.) |
| `lettre` | `recreerVinted` | **5.250.0** | (ajoutée à la table le 30 oct.) |
| `brouillon` | `publierBrouillon` | **5.251.0** | (ajoutée à la table le 30 oct.) |
| `versbrouillon` | `recreerVinted` | **5.253.0** | (ajoutée à la table le 30 oct.) |
| `republierbrouillon` | `recreerVinted` | **5.254.0** | (ajoutée à la table le 30 oct.) |
| `refaire` | `refaireBrouillon` | **5.255.0** | (ajoutée à la table le 30 oct.) |
| `republierpage` | `vintedPage` | **5.277.0** | (ajoutée à la table le 30 oct.) |
| `republierfile` | `miseEnLigneTick` | **5.279.0** | (ajoutée à la table le 30 oct.) |
| `favorisperso` | `erreurVariablesFavori` | **5.281.0** | (ajoutée à la table le 30 oct.) |

## Lignes du tableau §8 de CLAUDE.md déplacées telles quelles le 14 nov., version studio (sous 59 000 octets)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `vcsession` | `noterSessionVc` | **5.295.0** (31 oct.) | le compte Vestiaire ouvert dans l'onglet (`vc_session`) — si Vestiaire charge `/users/me` |
| `vcfil` | `rangerVcFil` | **5.317.0** (3 nov. ; la 5.295 ne lisait pas la messagerie Stream) | « lire tes conversations Vestiaire » (messagerie Stream + fil des notifications ; texte, date, « de toi », jamais un nom) |
| `vcrepondre` | `repondreVestiaire` | **5.295.0** | « Envoyer sur Vestiaire » sur son clic — seulement après une recette APPRISE de son propre envoi (`vc_envoi.appris`) |
| `vcfavoris` | `rangerVcAnnonces` | **5.295.0** | le NOMBRE de favoris par annonce Vestiaire (jamais qui) |
| `relaisdest` | `relaisDestination` | **5.295.0** | « le point relais où arrivent tes achats (quand le suivi Vinted le donne) » |
| `vcfiche` | `ficheVcAnnonce` | **5.296.0** (1er nov.) | annonces Vestiaire en fiches (photo, titre, prix, état) et le compte de l'onglet sur annonces/ventes/achats (flou par compte) |
| `favorisauto` | `freinFavoriAuto` | **5.309.0** (2 nov.) | mode auto des favoris |
| `plafondcompte` | `publierActions` | **5.312.0** (2 nov.) | le plafond de 50 actions/heure est celui du COMPTE, tous Chrome confondus |
| `freinrepub` | `poserFreinRepub` | **5.311.0** (2 nov.) | un refus de Vinted freine la republication de CE compte (30 min ; 24 h si restreint) |
| `numeroscompte` | `numerosDuCompte` | **5.311.0** (2 nov.) | sur Vinted, seuls les N° du compte connecté dans l'onglet |
| `republierquestion` | `reglerAvant` | **5.310.0** (2 nov.) | Republier remplit un champ manquant depuis l'annonce elle-même, sinon DEMANDE (valeurs de Vinted) ; un refus nommé n'est jamais renvoyé tel quel |
| `lbcfil` | `rangerLbcFil` | **5.318.0** (3 nov.) | « lire tes conversations Leboncoin » (texte, date, « de toi », jamais un nom ; rangé seulement quand la page et l'onglet disent le même compte privé) |
| `lbcrepondre` | `repondreLeboncoin` | **5.318.0** (3 nov.) | « Envoyer sur Leboncoin » sur son clic, au nom du compte connecté dans l'onglet, dans les 50 actions/h — seulement après une recette APPRISE de son propre envoi (`lbc_envoi.appris`) |
| `vcoffres` | `rangerVcOffres` | **5.319.0** (4 nov.) | « tes offres reçues sur Vestiaire » (article, prix, gestes datés, à toi de répondre ; jamais l'acheteur) |
| `vcoffrerepondre` | `repondreOffreVestiaire` | **5.319.0** (4 nov.) | « Accepter / Refuser / Contre-offre » sur son clic, au nom du compte de l'onglet, dans les 50 actions/h — seulement après une recette APPRISE de son propre geste sur Vestiaire (`vc_offres_recette`) |
| `avis` | `capterAvis` | **5.319.0** (4 nov.) | « tes avis Vinted reçus (note, date) » : la 1re page de `user_feedbacks`, compte connecté seulement, budget de LECTURE 20/h, une fois par 24 h, rangée dans `harvest_{uid}_feedbacks` ; forme pas encore mesurée (une forme inconnue n'écrit rien) ; aucun rappel d'évaluation |

## Déplacé tel quel de CLAUDE.md §9 (14 nov., version studio — fichier sous 59 000 octets)

- **14 nov. · Extension 5.377.0 : « VRM a capté » + carte Favoris · Annonces · Ventes** : bulle près du logo et toast dans l'app quand une écriture RÉUSSIE range du nouveau (par identité, `vrmCapteVu`), « Compte relié · … » à la connexion, réglage partagé carte ↔ Paramètres ; carte : compte de l'onglet d'abord, favoris du plus récent cochés ⇒ « Envoyer le message (N) », autres comptes floutés `inert`, lecture seule. `docs/passation/2026-11-14-popup-capte.md`. Geste : installer la 5.377.0.

<!-- lignes du §8 de CLAUDE.md déplacées telles quelles le 15 nov. 2026 -->
| `ventesfusion` | `fusionnerCommandes` | **5.323.0** (6 nov.) | une lecture partielle des ventes/achats se FUSIONNE par n° de transaction (rien perdu) ; fenêtre inchangée < 1 h ni relue ni réécrite |
| `releveidentite` | `txDeLigneReleve` | **5.323.0** (6 nov.) | relevé du porte-monnaie (`wallet/invoices/current`) rangé sans rien de personnel, `tx` si la ligne porte la vente ; forme inconnue ⇒ `harvest_{uid}_forme_releve` |
| `numeroecrit` | `numeroEcritAllume` | **5.324.0** (7 nov.) | réglage « Je numérote moi-même » allumé : aucun N° réservé ni affiché à côté de « Publier » |
| `lieroauth` | `fournisseursConnexion` | **5.325.0** (8 nov.) | la fenêtre de l'extension propose « Continuer avec Google / Discord » (fournisseur ACTIVÉ chez Supabase seulement) ; l'app nomme ce bouton à un compte créé ainsi |
| `ventesleger` | `commandesParServeur` | **5.326.0** (8 nov.) | ventes/achats envoyés LÉGERS : la fenêtre en abrégé (n° : empreinte) + ce que la base n'a pas, fusionnés chez vrm.center (`api/_lib/commandes-leger.js`, même règle que l'extension) ; chaque envoi < 200 Ko ; route absente ⇒ voie d'avant |
| `appareil` | `publierAppareil` | **5.327.0** (8 nov.) | chaque navigateur publie `ext_appareil_{id}` (nom, version, envois réussis/refusés, comptes lus) : Paramètres → « Tout va bien ? » et l'alerte « compte pas relu » (`api/_lib/garde-capture.js`) |
| `secoursenvoi` | `commandesSecours` | **5.327.0** (8 nov.) | 3 échecs réseau/5xx de suite vers vrm.center ⇒ voie directe bornée (< 256 Ko, fusion par n°) ; trop lourd ⇒ rien écrit, dit sur la carte |
| `connexioncarte` | `sessionDepuis` | **5.328.0** (8 nov.) | la fenêtre et la carte du logo commencent par « Me connecter » (email + mot de passe VRM), sans ouvrir VRM |
| `cartesansonglet` | `prendreVerrouRenouv` | **5.329.0** (8 nov.) | la carte du logo porte elle-même e-mail + mot de passe (shadow root fermée, aucun onglet, plus d'iframe) ; un seul renouvellement de session pour toute l'extension |

<!-- lignes du §8 de CLAUDE.md déplacées telles quelles le 15 nov. 2026 (2) -->
| `comptepush` | `signalerCompteRelie` | **5.331.0** (9 nov.) | « shop_x est relié à VRM » arrive tout de suite : après la 1re écriture d'un compte (Vinted, Leboncoin, Vestiaire), `POST /api/push {action:'comptes'}` avec la session, une fois par compte ; sans session rien ne part |
| `cartecode` | `authCodeVerif` | **5.330.0** (9 nov.) | la carte du logo : « Me connecter avec un code » (e-mail, tout compte, jamais de compte créé), mot de passe replié, Google/Discord dans le MÊME onglet sur Orion (retour sur la page Vinted) |
| `cartecadre` | `cadreVoulu` (vrm-badge.js) | **5.332.0** (9 nov.) | Chrome/Edge/Firefox : le formulaire de la carte dans un iframe de l'extension (`popup.html?mode=carte`, la page n'entend aucune touche) ; Orion ou cadre muet 1,5 s ⇒ la carte dessinée ; jamais d'onglet |
| `numerodescription` | `lectureNumeroDescription` | **5.334.0** (9 nov.) | le N° écrit à la fin de la description lu par l'extension (dressing Vinted, description Leboncoin ENTIÈRE) : seule la lecture (`numEcrit`) est rangée, jamais le texte ; règle recopiée de `src/numeroEcrit.js` (`audit-numero-etiquette --recopie`) |
| `lbcclair` | `resumeCarteLbc` | **5.335.0** (9 nov.) | sur leboncoin.fr : « Compte Leboncoin : pseudo ✓ · Annonces : N lues en entier ✓ · Ventes » et UN geste ; ce que la page a lu avant la connexion à VRM est rejoué ; « à retirer » seulement prouvé (lecture complète < 24 h) |
| `memephotosure` | `verifFineUnTour` | **5.388.0** (15 nov.) | « Même photo · sûr » : pour chaque couple CANDIDAT (empreinte ≤ 12 entre une photo Leboncoin / Vestiaire et une photo Vinted, `couplesAVerifier`), les DEUX images lues dans le même tour (onglet vinted.fr + onglet du compte sur son site, sans cookie, budgets de lecture des deux comptes, 6 couples/h, 45 s), la mesure fine `comparerFine` ⇒ `photo_meme_verif` = { s, r } par couple (jamais l’image) ; eBay jamais (pas d’hôte) — `docs/passation/2026-11-15-meme-photo-sure.md` |


## Capacités 5.336–5.372 déplacées de CLAUDE.md §8 le 19 nov. (telles quelles)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `baisseprix` | `baisserPrixVinted` | **5.336.0** (10 nov.) | « Baisser le prix » en série sur son clic : une commande par annonce, compte de l'onglet seulement, 45/h (réserve 5), prix lu avant (inchangé depuis l'aperçu) et RELU après ; refus ⇒ frein, 429 ⇒ pause |
| `vacances` | `mettreVacancesVinted` | **5.338.0** (10 nov.) | Paramètres → Mode vacances : sur son clic, le compte de l'onglet seulement, 45/h (réserve 5), état `is_on_holiday` LU avant et RELU après ; geste rejoué seulement s'il a été APPRIS sur son propre geste vinted.fr (`vinted_vacances_recette`, par sens) |
| `infosvinted` | `infosDuCompte` | **5.339.0** (11 nov.) | sur SON dressing Vinted : « N°124 · acheté 60 € · en ligne depuis 23 j » sous chaque annonce du compte de l'onglet, par identifiant ; pas su ⇒ rien |
| `achatvinted` | `annonceDUnAutre` | **5.339.0** (11 nov.) | annonce d'un AUTRE vendeur (prouvé) : encart « VRM » replié, calculette (`calculer`) + « peut-être N paires proches » (lot F) ; règles recopiées (`regles-achat-extension.cjs`) |
| `journalvacances` | `journalVacances` | **5.340.0** (11 nov.) | « Mode vacances · posé / · retiré » dans « Ce que VRM a fait », seulement accepté ET relu par Vinted |
| `vcprixvente` | `prixVenteVc` | **5.340.0** (11 nov.) | le prix de vente Vestiaire (`sellerPrice`, en euros) rangé dans `vc_ventes` ⇒ facture Pro Vestiaire à ce prix ; absent ⇒ refus d'avant |
| `versementrapide` | `tickVersements` | **5.341.0** (11 nov.) | « Dates de versement en cours de lecture · N restantes · environ X jours » : 10 détails par passage, 15/h DANS les 20 lectures, passage de fond onglet vinted.fr ouvert, jamais la place des codes/preuves/relevés |
| `avishisto` | `historiqueAvis` | **5.340.0** (11 nov.) | un point daté par lecture des avis (`payload.historique` : total, étoiles, 90 j, aucun texte) ⇒ « Depuis le … : +N avis » |
| `jauge` | `publierJaugeVisite` | **5.337.0** (10 nov.) | « 12/50 cette heure · repart à … » : la ligne `actions_compte_{uid}_{nav}` publiée aussi à la visite (0 compris), somme de tous les Chrome ; pas de ligne ⇒ « — » |
| `journal` | `noterJournal` | **5.337.0** (10 nov.) | gestes ACCEPTÉS par Vinted notés dans `journal_vrm_{uid}_{nav}` (sorte, heure, n°, prix ; jamais texte ni pseudo), lus par « Ce que VRM a fait » |
| `avisnegatif` | `signalerAvisLus` | **5.352.0** (11 nov.) | après une lecture d'avis RÉUSSIE, `/api/push {action:'avis', uid}` (le serveur décide, une fois par avis ≤ seuil) ; `transaction_id` gardé s'il est en chiffres ; aucune requête Vinted de plus |
| `importdepart` | `importerHistorique` | **5.344.0** (11 nov.) | « Ton historique Vinted · 400 sur 1 250 » : tout l'historique (ventes, achats) du compte de l'onglet, 20 lectures/h, reprise ; `import_vinted_{uid}` |
| `moderation` | `guetterDressing` | **5.350.0** (11 nov.) | « Vinted a masqué / fait disparaître / limite » : deux lectures COMPLÈTES comparées, aucune requête de plus ; `moderation_vinted_{uid}` |
| `verifdepot` | `alertesDepotVinted` | **5.353.0** (11 nov.) | sur le formulaire de dépôt vinted.fr : encart discret « N° absent / déjà en ligne / prix sous l'achat », base VRM seulement, jamais une garde |
| `resumemois` | `moisPourCarte` | **5.354.0** (11 nov.) | « Ce mois : … vendus · … ventes · … à expédier » dans la carte du logo : lu dans `widget_stats`, compte de l'onglet prouvé, « — » si pas su, masquable |
| `empreintes` | `tickEmpreintes` | **5.358.0** (11 nov.) | « photos en double entre tes comptes » : une image par tour (45 s), budget de LECTURE, empreinte seule rangée (`photo_emprunte_{uid}`) |
| `importsites` | `importerSite` | **5.365.0** (11 nov.) | « Ton historique Leboncoin / Vestiaire » : pages que le SITE a paginées (modèle vu, jamais deviné), compte de l'onglet, 12 des 20 lectures/h, reprise, fusion par n° ; `import_{site}_{compte}` |
| `formevinted` | `formeDouteuse` | **5.372.0** (12 nov. ; écrite en 5.357 sur une branche, la 5.365 publiée ne l'a pas) | une réponse Vinted d'une forme inattendue sur un champ dont dépend une règle n'est PAS rangée ; sa forme (sans valeur) va dans `harvest_{uid}_forme_inconnue` ⇒ « Vinted a changé sa page des ventes : VRM ne la lit plus, on corrige » (Tout va bien ?, Ma journée une fois) |
| `prudence` | `poserPrudence` | **5.372.0** (12 nov. ; écrite en 5.357 sur une branche, la 5.365 publiée ne l'a pas) | un refus de Vinted (429, 403, captcha) ⇒ ce compte 24 h en prudence : 20 actions/h (le plafond normal reste 50), délais doublés, lectures de fond suspendues sauf codes de retrait ; jauge « Prudence jusqu'à … » |
| `ecriturehumaine` | `attendreEcriture` | **5.372.0** (12 nov.) | avant chaque message automatique (favoris, refus auto) le temps de le taper (≈ 4,5 c/s ±25 %, 5–45 s), 2–6 s sur son clic, puis envoi d'un coup ; dans la file une-à-la-fois ; pause ou autre compte pendant ⇒ rien ne part ; aucune touche simulée |
| `variantes` | `choisirVariante` | **5.372.0** (12 nov.) | ses versions 2 à 5 (favoris : `variantes` ; refus : `vinted_offre_refus_variantes`) : une au hasard, jamais celle du message précédent ; n° de version au journal |
| `discretion` | `porteDiscretion` | **5.370.0** (12 nov.) | plafond du JOUR (200, réglable, tous Chrome), rythme actif/calme, 2–6 min après l'ouverture, un compte à la fois, séries décalées 20–60 min, compte neuf 10→50/h, offres la nuit 30–120 min, baisses programmées, arrêt sur captcha/modération/401 jusqu'à « Reprendre », « Tout arrêter », 15/h favoris et offres, relecture « seulement le nouveau », carnet 7 j (`actions_compte_…` : `jour`, `maxJour`, `captcha`, `arret`, `ev`, `so`, `ta`) ; l'icône ouvre VRM dans un onglet (clic droit : connexion / état) |
| `majdispo` `carte4` `reparer` `rapportext` `fileReseau` `barresfixes` | `etatMiseAJour` · `quatreLignes` · `reparerExtension` · `envoyerRapport` · `mettreEnFileReseau` · `eviterBarres` | **5.371.0** (12 nov.) | nouvelle version, carte en 4 lignes, Réparer, rapport, file réseau, barres fixes |
| `vcprix` | `baisserPrixVestiaire` | **5.368.0** (12 nov.) | « Baisser des prix » Vestiaire sur son clic : recette APPRISE de son propre changement de prix (relu) sur vestiairecollective.com (`vc_prix_recette`), compte de l'annonce = celui de l'onglet, prix lu avant (aperçu) et RELU après, 45/h, pause 429/403 |
| `offresgarde` | `offreGardeDit` | **5.308.0** | (ajoutée à la table le 12 nov.) |
| `offrespage` | `seuilOffreLu` | **5.342.0** | (ajoutée à la table le 12 nov.) |
| `lbcprix` | `baisserPrixLbc` | **5.368.0** (12 nov.) | « Baisser le prix » Leboncoin en série sur son clic : recette APPRISE de son propre changement de prix, prix relu, 45/h, compte de l'onglet ; passe par la sécurité des comptes (12 nov.) |
| `securite` | `secuGeste` | **5.366.0** (11 nov.) | « Sécurité des comptes » : repos de nuit, plafonds jour/type, prudence, arrêt anti-robot, « si tu es là », « Tout arrêter » — Vinted et Vestiaire, avant le 50/h inchangé |
| `creervinted` | `creerVintedFiche` | **5.367.0** (11 nov.) | « Créer sur Vinted » depuis une fiche « À publier » : sur son clic, UN brouillon par fiche depuis l'onglet vinted.fr (compte de l'onglet, 1 action dans les 45/h) ; champ du catalogue pas au libellé exact ⇒ DEMANDÉ (valeurs de Vinted) ; N° lié à l'id rendu ; il publie |
| `repubdepart` | `etatDepartRepub` | **5.368.0** (11 nov.) | « Programmer » Republier : l'état dit l'onglet vinted.fr ouvert et le frein de republication du compte (lecture seule, « pas su » ⇒ rien ne part) |


## Capacités 5.378–5.393 déplacées de CLAUDE.md §8 le 19 nov. (telles quelles)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `memephotosure` `versementsauto` `photovrm` `vcaimes` | `verifFineUnTour` · `ordrePlusRecentes` · `noterPhotosVrm` · `offrirAuxAimesVc` | **5.393.0** (16 nov. ; 5.386–5.392 jamais servies) | « Même photo · sûr » : 2e mesure sur les deux images (empreinte ≤ 10 ET s ≥ 0,85 ET r ≥ 0,998), 6 couples/h dans le budget de lecture, eBay toujours « à vérifier » ; dates de versement lues du plus récent ; photos réglées par Republier reconnues ; Vestiaire : offres aux « aimés » comme Vinted (son clic, compte de l'onglet, 15/h) |
| `memephoto` | `empreintesSitesUnTour` | **5.384.0** (15 nov.) | « Même photo · à relier » : empreinte des photos Leboncoin/Vestiaire (compte de l'onglet, 1 image/45 s, ≤ 8 des 20 lectures/h, empreinte seule) ; proposition seulement à distance ≤ 12 (`SEUIL_MEME_PHOTO`), deux paires possibles ⇒ il choisit ; relier = SON clic |
| `numerotes` | `annoncerNumerotes` | **5.382.0** (15 nov.) | les N° neufs que VRM vient de donner aux annonces publiées hors de VRM (app Vinted) dits une fois : bandeau, notification, et « VRM a numéroté » dans la carte du logo (identités `id:N°`, compte de l'onglet) ; « je numérote moi-même » ⇒ l'app DEMANDE le N° de chaque nouvel article |
| `lbccriteres` | `criteresFicheLbc` | **5.381.0** (15 nov.) | Publier partout : la catégorie, l'univers et le type Leboncoin posés depuis la table `src/correspondances.js` (par `catalog_id` Vinted, jamais le titre) ; pas posé ⇒ rien publié, dit |
| `relevemois` | `apprendreRecetteReleve` | **5.378.0** (15 nov.) | relevé du porte-monnaie d'un mois passé : adresse APPRISE de son propre geste (Porte-monnaie → Historique → un mois), mois listés par Vinted seulement, 2 par visite, budget de lecture ; ne date une vente qu'après ≥ 5 accords avec le détail « Commande finalisée » et 0 désaccord (`src/versementReleve.js`) |


### CLAUDE.md §8 — lignes déplacées telles quelles le 20 nov. (intégration 5.410)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `popupcapte` `cartelistes` `favoriscoches` | `annoncerCapte` · `carteListes` · `listeFavTriee` (vrm-badge.js) | **5.377.0** (14 nov.) | « VRM a capté · 2 nouvelles ventes » près du logo et dans l'app (par identité, une fois, réglage partagé) ; carte Favoris · Annonces · Ventes du compte de l'onglet, autres comptes floutés `inert` ; favoris du plus récent, cochés |
| `remiseprix` | `remisePermise` | **5.376.0** (14 nov.) | « Remettre les prix » d'un solde : la seule hausse des chemins de baisse (Vinted, Leboncoin, Vestiaire), `remise` + `confirme` + prix = l'origine mémorisée, sur son clic |
| `importpasse` | `importerAnnonces` | **5.375.0** (13 nov.) | « Import de ton passé · 340 / ~1 200 ventes » : 12 mois (horizon par date), annonces d'un trait, état noté après chaque page, souci dit ; `import_vinted_{uid}` v 2 |
| `favoriattente` | `attendreOffreMessage` | **5.372.0** (12 nov.) | favoris : après l'offre ACCEPTÉE, 8 à 20 s au hasard (jamais deux fois la même valeur) puis le temps d'écriture ; attente dans `chrome.storage.local` (`vrmFavoriAttente`), reprise par un worker neuf (`reprendreMessagesFavoris`) ; Tout arrêter, captcha, pause, autre compte, onglet fermé ⇒ le message ne part pas, dit |
| `suivinumero` | `suiviDeTransaction` | **5.372.0** (12 nov.) | chaque achat en cours (payé, en attente de livraison, expédié, au point, livré sans n°) reçoit n° de suivi + transporteur + point de destination (détail de la transaction quand le suivi ne les porte pas), 6 lectures/h ; codes de retrait cherchés aussi quand Vinted demande son geste ou que le suivi dit « disponible » |
| `vccategorie` | `categorieVcDemandee` | **5.399.0** (16 nov. ; 5.397 sur sa branche, servie après la 5.398) | « Publier partout » envoie la catégorie Vestiaire ; posée seulement si chaque libellé existe tel quel dans le catalogue capté, sinon dépôt ouvert sans publier |
| `relueoffre` | `relireOffre` | **5.398.0** (16 nov.) | l'offre auto relue depuis l'onglet juste avant le geste ; plus en attente ⇒ rien |
| `salutation` | `texteJamaisRepete` | **5.398.0** (16 nov.) | jamais deux fois de suite le même texte (favoris, refus) : seule la salutation change |

## Lignes du §8 de CLAUDE.md déplacées le 21 nov. (ext. 5.420), telles quelles

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `suivisliste` | `numerosDuTrajet` | **5.403.0** (17 nov. ; 5.401/5.402 réservées par d'autres lots) | TOUS les n° de suivi d'un achat (trajet à deux transporteurs : `carriers[]`, `current_carrier`, `details[].carrier`) rangés en scalaires (`suivisVinted`, `transporteursVinted`, `suiviCourant`, `suivisLusAt`) ; une ligne d'avant (sans `suivisLusAt`) relue EN PREMIER, mêmes bornes ; « liste lue » ⇒ l'app ne propose plus, elle relie par identité |
| `fichepublier` `empreinteebay` | `annoncerFicheAPublier` · `empreintesImagesPourApp` | **5.400.0** (17 nov. ; 5.395 sur sa branche, servie après la 5.399) | « Ouvrir Vinted » d'une fiche (SON clic) ⇒ la 1re page de dépôt (30 min) montre et réserve LE N° DE LA FICHE, lié à l'annonce créée (`items[id].fiche`) ; l'empreinte d'une photo `i.ebayimg.com` (droit d'hôte, sans cookie, 5/demande, 60/h, empreinte seule) pour « même photo » eBay |
| `favorisliste2` | `cochablesApercu` | **5.407.0** (17 nov.) | carte vinted.fr, segment Favoris : la LISTE des favoris du compte de l'onglet (encore en vente, du plus récent), une case 44 px chacun, déjà contactés grisés avec la raison, filtres (annonce, « pas encore contactés »), pages de 100 (« Voir les 100 suivants »), choix gardé par compte, 15 par heure (les autres restent cochés, « Envoyer les 15 suivants à 20:45 ») ; « Envoyer à N favoris » ⇒ récapitulatif ⇒ « Confirmer l'envoi » ; `lancer` n'accepte que les cochables de l'aperçu lu < 30 min |

## Lignes du §8 de CLAUDE.md déplacées le 21 nov. (ext. 5.433, place pour `filevisible`), telles quelles

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `comptebloque` | `pauseCompteBloqueDit` | **5.409.0** (19 nov.) | compte Vinted bloqué PROUVÉ + SON choix « pause » (`vrm_comptes_bloques`) ⇒ gestes automatiques et séries refusés `compte-bloque` (un clic passe), remis quand Vinted débloque ; règle `<compte-bloque-regle>` de `src/compteBloque.js` |
| `suivicolis` | `noterAchatsExpedies` | **5.409.0** (19 nov.) | le n° de suivi d'un achat qui passe « expédié » lu sur le budget des colis ⇒ un colis à retirer dit ce qu'il contient seul (plus de « Relier l'achat ») |
| `publierfiche` | `publierFicheSite` | **5.409.0** (19 nov.) | « Publier sur… » : une fiche de l'agent (n'importe quel site source) vers Leboncoin / Vestiaire ; fiche revérifiée, catégorie sûre exigée, marque Vestiaire cherchée dans SA liste, compte de l'onglet, 50/h, un dépôt à la fois |
| `listesvinted` `lbcformulaire` `vcrelu` | `listesVintedPourApp` · `formulaireLbcDe` · `categorieRelueVc` | **5.409.0** (19 nov.) | couleurs Vinted publiées (`vinted_listes`) ; formulaire Leboncoin appris par catégorie (`lbc_formulaires`) ; catégorie Vestiaire relue dans la réponse du dépôt ; photos i.ebayimg.com par le fond |
| `contreoffres` `repondrecarte` `masquercarte` `baisselbc` | `palierContreOffre` · (réponse du panneau) · `masquerCarte` · `regleBaisseLbcTick` | **5.409.0** (19 nov.) | négociation par paliers (`vinted_offres_paliers`, `src/negociationPaliers.js`, éteinte par défaut, jamais sous le plancher, une par palier et par négociation ; `audit-negociation-paliers`) ; répondre depuis le panneau par le chemin gardé ; Masquer/Afficher sur SON clic confirmé ; baisse par règle aussi sur Leboncoin — `2026-11-19-extension-utile.md` |
| `lbcpubliee` `vcpubliee` | `garderPublieeLbc` · `retenirPublieeVc` | **5.409.0** (19 nov.) | annonce publiée sur Leboncoin / Vestiaire retenue par identifiant (jamais le titre) ⇒ reliée à son article — `2026-11-19-liaison-sites-guidee.md` |
| `captejournal` | `journalCapte` | **5.409.0** (19 nov.) | « Depuis ta dernière visite » : ce que l'extension a capté (ventes, codes, messages) dit dans une feuille à l'arrivée, chacun mène à l'élément |
| `etatici` | `etatIciPourApp` | **5.409.0** (19 nov.) | la page « Extension » : ce navigateur (id), onglets vinted/leboncoin/vestiaire ouverts, comptes ouverts et lus (48 h), verrou « un autre compte vient d'agir », attente après l'ouverture — dits AVANT le geste ; lecture locale seule, rien dans le plafond |
## Lignes du §8 de CLAUDE.md déplacées le 21 nov. (ext. 5.432, place pour `gardeprix`), telles quelles

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `actionplein` `carte5` | `avecActionPlein` · `vrm-ui.js:habiller` | **5.406.0** (17 nov.) | écran plein pendant une action VRM sur vinted.fr (favoris, republier, baisse) : Vinted flouté, clic et clavier retenus, « Tout arrêter » / « Réduire », s'écarte sur un captcha ; carte design v2 et feuille commune `vrm-ui.js` (5 langues) |
| `repubetapes` `repubreprise` | `vbAvecEtapes` · `reprendreRepub` | **5.408.0** (17 nov.) | chaque étape d'une paire datée sur sa preuve (coffre · brouillon · supprimée · en ligne), dite sur l'écran plein ; « Reprendre » sur son clic relit chez Vinted et finit une paire interrompue (jamais deux en ligne) ; mise en ligne interrompue relue, alarme à l'heure ; forme de chaque requête et refus (sans valeurs) dans `repub_trace_{uid}_{nav}` |

### Lignes de la table §8 de CLAUDE.md déplacées telles quelles le 21 nov. (ext. 5.429)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `suivicolis` | `noterAchatsExpedies` | **5.409.0** (19 nov.) | le n° de suivi d'un achat qui passe « expédié » lu sur le budget des colis ⇒ un colis à retirer dit ce qu'il contient seul (plus de « Relier l'achat ») |
| `captejournal` | `journalCapte` | **5.409.0** (19 nov.) | « Depuis ta dernière visite » : ce que l'extension a capté (ventes, codes, messages) dit dans une feuille à l'arrivée, chacun mène à l'élément |
| `etatici` | `etatIciPourApp` | **5.409.0** (19 nov.) | la page « Extension » : ce navigateur (id), onglets vinted/leboncoin/vestiaire ouverts, comptes ouverts et lus (48 h), verrou « un autre compte vient d'agir », attente après l'ouverture — dits AVANT le geste ; lecture locale seule, rien dans le plafond |
### Lignes de la table §8 de CLAUDE.md déplacées telles quelles le 21 nov. (ext. 5.425)

| `suivisliste` | `numerosDuTrajet` | **5.403.0** (17 nov. ; 5.401/5.402 réservées par d'autres lots) | TOUS les n° de suivi d'un achat (trajet à deux transporteurs : `carriers[]`, `current_carrier`, `details[].carrier`) rangés en scalaires (`suivisVinted`, `transporteursVinted`, `suiviCourant`, `suivisLusAt`) ; une ligne d'avant (sans `suivisLusAt`) relue EN PREMIER, mêmes bornes ; « liste lue » ⇒ l'app ne propose plus, elle relie par identité |
| `fichepublier` `empreinteebay` | `annoncerFicheAPublier` · `empreintesImagesPourApp` | **5.400.0** (17 nov. ; 5.395 sur sa branche, servie après la 5.399) | « Ouvrir Vinted » d'une fiche (SON clic) ⇒ la 1re page de dépôt (30 min) montre et réserve LE N° DE LA FICHE, lié à l'annonce créée (`items[id].fiche`) ; l'empreinte d'une photo `i.ebayimg.com` (droit d'hôte, sans cookie, 5/demande, 60/h, empreinte seule) pour « même photo » eBay |
<!-- déplacé tel quel de CLAUDE.md §8 le 21 nov. (ext. 5.428) -->
| `lbcpubliee` `vcpubliee` | `garderPublieeLbc` · `retenirPublieeVc` | **5.409.0** (19 nov.) | annonce publiée sur Leboncoin / Vestiaire retenue par identifiant (jamais le titre) ⇒ reliée à son article — `2026-11-19-liaison-sites-guidee.md` |
## Lignes §8 de CLAUDE.md déplacées telles quelles le 21 nov. (ext. 5.430, place pour `noteacheteur`)

| `actionplein` `carte5` | `avecActionPlein` · `vrm-ui.js:habiller` | **5.406.0** (17 nov.) | écran plein pendant une action VRM sur vinted.fr (favoris, republier, baisse) : Vinted flouté, clic et clavier retenus, « Tout arrêter » / « Réduire », s'écarte sur un captcha ; carte design v2 et feuille commune `vrm-ui.js` (5 langues) |
| `repubetapes` `repubreprise` | `vbAvecEtapes` · `reprendreRepub` | **5.408.0** (17 nov.) | chaque étape d'une paire datée sur sa preuve (coffre · brouillon · supprimée · en ligne), dite sur l'écran plein ; « Reprendre » sur son clic relit chez Vinted et finit une paire interrompue (jamais deux en ligne) ; mise en ligne interrompue relue, alarme à l'heure ; forme de chaque requête et refus (sans valeurs) dans `repub_trace_{uid}_{nav}` |

## Lignes du §8 de CLAUDE.md déplacées le 22 nov. (intégration finale, ext. 5.434), telles quelles

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `panneaucomplet` `lienpanneau` `repubfidele` `repubverif` `messagesmalins` `lbcinteresses` `lbcecrireinteresses` `vcdatemise` `baissevc` | `vrm-badge.js:vxHtml` · `vrm-badge.js:lireLienPanneau` · `recetteFidele` · `verifierRepub` · `texteSurVinted` · `interessesLbcPanneau` · `ecrireInteressesLbc` · `dateMiseVcFiche` · `regleBaisseVcTick` | **5.410.0** (20 nov.) | panneau de l'extension « comme Vintex » (barre latérale, tableaux, Accueil, automatisations à deux volets, Paramètres/cadence par compte) ouvert par l'app (`lienPanneau`, `src/ouvrirPanneau.js`, rien ne part sans son toucher) : TOUT geste de plateforme s'y fait ; republier = copie fidèle du formulaire + contrôle avant (« N à corriger ») ; favoris qui sautent ce qui serait refusé (vendus, sous prix mini, texte refusé), bilan ; intéressés Leboncoin et « Leur écrire » ; date en ligne Vestiaire et baisse par règle Vestiaire — `2026-11-20-panneau-vintex.md`, `-actions-extension.md`, `-repub-messages-malins.md`, `-lbc-vc-interesses.md` |
| `repubformulaire` `favorisbleam` · `apresvente` `stockauto` `cyclevie` `sauvegardeauto` `dressingplus` `negotranches` `favfiltres` | `recreerParFormulaire` · `sequenceFavoriBleam` · moteurs de `2026-11-20-bleam-suite.md` | **5.410.3** · **5.410.4** (20 nov.) | « Comme Bleam » : republication par le formulaire, favoris ouverture→lu→message→offre, après-vente, stock auto, cycle de vie, dressing amélioré, négociation par tranches, filtres favoris — tout éteint par défaut, plancher prix mini / achat + 10 % |
| `prixattente` `baisseregle` `masquerailleurs` | `prixAttenteTick` · `regleBaisseTick` · `masquerAilleursTick` | **5.409.0** (19 nov.) | « Changer le prix » en UN geste : `cmd_prix_{id}` (prix vu, `confirme`, 24 h) exécuté par l'extension ou mis en attente ; baisse par RÈGLE (`vinted_baisse_regle`, éteinte par défaut, plancher prix mini / achat + 10 %) ; vendue ailleurs ⇒ masquée sur Vinted (`vinted_masquer_ailleurs`, geste appris seulement, réversible) — compte de l'onglet, 45/h, journal |
| `panneaureste` `imprimerpanneau` | `panneauEtatCarte` · `bordereauCarte` | **5.410.2** (20 nov.) | le grand panneau reste ouvert (état par onglet en `storage.session`, hôte replacé ; seuls × / Échap) ; « Imprimer le bordereau » d'une vente (PDF rangé, compte de l'onglet, lecture seule) ; `2026-11-20-extension-5412.md` |

(26 nov., déplacée telle quelle de CLAUDE.md §8 pour rester sous 60 Ko)
| `connexionsimple` | `etatConnexion` | **5.415.0** (21 nov.) | fenêtre : UNE source d'état, une phrase, deux chemins (plein « Me connecter » ici ; contour « Relier par vrm.center », retour au site) ; « Se déconnecter » tient ; panne dite + « Réessayer » — `2026-11-21-extension-connexion.md` |

### Lignes de CLAUDE.md §8 déplacées telles quelles (28 nov., vestiaire-favoris, pour rester sous 60 Ko)
| `toutinterface` | `interfaceVinted` | **5.414.0** (21 nov.) | plus AUCUNE écriture Vinted par requête : clic et saisie dans l'onglet de travail, vérifiés à l'écran ; « Directe » retirée — `2026-11-21-extension-interface.md` |
| `panneautelephone` | `vrm-badge.js:barreTelephone6` | **5.413.0** (21 nov.) | le panneau au téléphone / Orion (≤ 760 px), style de ses photos : 5 onglets égaux en bas + « Plus » (feuille), rangées empilées (vignette 48, titre complet, méta prix · date · étiquette), menus en feuille du bas, champs 16 px ; ordinateur inchangé — présentation seule ; `2026-11-21-panneau-telephone.md` |
| `lbcinterface` | `gesteLbcInterface` · `lbc-ecrire.js` | **5.416.0** (21 nov.) | Leboncoin « on ne fait plus les requêtes » : pause, suppression (son clic confirmé), prix, réponses et « Leur écrire » se font PAR LA PAGE (onglet de travail, gestes appris de SON geste à la main, « fait » sur l’envoi VU) — `2026-11-21-lbc-interface.md` |

### Lignes de CLAUDE.md §8 déplacées telles quelles (30 nov., structure-s5, pour rester sous 60 Ko)
| `favorisenvoi9` `commandeslot` | `vrm-badge.js:envTauxHtml` · `bordereauxCommanderCarte` | **5.419.0** (21 nov.) | favoris : envoi dès « Confirmer » (plus d'attente après l'ouverture pour SON toucher), pause 20–60 s au hasard, taux de réduction choisi et gardé par compte, message pré-rempli modifiable ; Commandes : cases, « Commander / Imprimer N bordereaux » (Vinted seulement) — `2026-11-21-ext-5419.md` |
| `favorisperso2` | `choisirMessageFavori` | **5.417.0** (21 nov.) | messages aux favoris personnalisés (versions, lot, variables sues seulement, règles la plus précise puis la plus haute, offre %, aperçu, stats) — `2026-11-21-favoris-perso.md` |

### Lignes de CLAUDE.md §8 déplacées telles quelles (30 nov., verrou-partage, pour rester sous 60 Ko)
| `reponsesrapides` `lotfavoris` `relanceoffres` `agentvrm` | `reponsesRapidesCarte` · `lotsFavorisCarte` · `relancesCarte` · `agentTick` | **5.421.0** (21 nov.) | réponses rapides SANS IA (mots-clés 5 langues, SES modèles `vrm_reponses_rapides`, par identité, Envoyer = son toucher) ; lot aux favoris (receiver_id, ≥ somme des planchers) ; relance des offres ratées (une par acheteur et article) ; Agent VRM éteint, Essai d'abord, « à toi » sinon — `2026-11-21-ext-5421.md` |
| `bordereauxunpdf` `vacancesinterface` `favorisreponses` `santecomptes` `favorisetapes` `ventesfavoris` | `bordereauxUnPdf` · `vacancesCarte` · `noterReponsesFavori` · `santeComptes` · `vrm-badge.js:etapesEnvHtml` · `attribuerVentesFavoris` | **5.420.0** (21 nov.) | « Imprimer N bordereaux » = UN PDF (pdf-lib MIT embarqué, les PDF déjà rangés, une page par bordereau) ; mode vacances par l'interrupteur des réglages Vinted (SA confirmation, preuve à l'écran) ; 1re réponse d'un favori (identité) ⇒ ligne `favoris_reponses_*`, taux de réponse et ventes obtenues (`src/favorisVentes.js`, Pilotage) ; page Santé (Bon · Attention · Pause) ; favoris en 4 étapes (rien avant « Lancer »), l'automatique avec ses réglages enregistrés — `2026-11-21-ext-5420.md` |

### Lignes de la table §8 de CLAUDE.md, déplacées telles quelles (30 nov., panneau-vc-supprimer, pour rester sous 60 Ko)
| `publieraussi` | `publierAussiLancer` | **5.424.0** (21 nov.) | « Publier aussi sur… » LBC / Vestiaire depuis SON annonce Vinted : avant/après, rien ne part s'il reste « à choisir », dépôt par l'interface, relu avant « Publier » — `2026-11-21-ext-5424.md` |
| `modifavantapres` | `preuveModif` | **5.423.0** (21 nov.) | avant / après de chaque modification (prix, republier, masquer) avant de lancer ; frise des étapes cochées sur leur preuve (écran plein, panneau) ; bilan, « Reprendre » — `2026-11-21-ext-5423.md` |
| `pushcapte` `repubprogramme` | `pousserCapte` · `atelierProgrammer` | **5.422.0** (21 nov.) | vente/offre/message captés ⇒ push (identités relues, une fois, 2 min) ; atelier « Programmer à … » (alarme, un par compte, jamais répété) ; `2026-11-21-ext-5422.md` |


## Ligne du §8 de CLAUDE.md déplacée telle quelle le 1er déc. 2026 (taille du fichier)

| `relances` `triconversations` | `relancesAcheteursCarte` · `triConversationsCarte` | **5.425.0** (21 nov.) | Commandes → « À relancer » : livrée pas confirmée (≥ 2 j) / au point relais pas retirée (≥ 3 j, garde estimée par le transporteur LU), statuts PROUVÉS, litige jamais ; message poli prêt (ses versions, 5 langues, langue de la conversation), SON toucher ou lot confirmé ; une relance par commande et par motif (2ᵉ s'il l'autorise), registre `vrm_relances_{uid}` AVANT le geste, rappel relais de l'après-vente sans doublon ; automatique éteint ; Messagerie triée (lecture seule) — `2026-11-21-ext-5425.md` |

## Lignes de la table §8 de CLAUDE.md déplacées le 2 déc. (telles quelles)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `alertemasquee` `courbeannonce` `endirect` | `masquesConnusLocaux` · `noterCourbes` · `etatDirectPourApp` | **5.428.0** (21 nov.) | masquée PAR VINTED seulement (ni par lui — sa requête vue —, ni par VRM — journal), titre, taille, raison si Vinted la donne (jamais vue en base : « ne dit pas pourquoi »), conseil, une alerte, levée ; courbe vues/favoris par annonce et par jour (`courbes_annonces_{uid}_{nav}`, 120 j, jamais interpolée) ; « En direct » (Aujourd'hui, Extension) + « Tout arrêter » — `2026-11-21-ext-5428.md` |
| `retirerpartout` | `retirerPartoutTick` | **5.426.0** (21 nov.) | vendue PROUVÉE sur un site ⇒ ses autres annonces (identité) retirées, réversible : Leboncoin en pause par la page (réglage + confirmation), Vestiaire dit ; annulée ⇒ remise ; sonne à 30 min — `2026-11-21-ext-5426.md` |

### Déplacé tel quel de CLAUDE.md §8 (2 déc., ext. 5.493.0, pour rester sous 60 Ko)

| `retirerpartout` | `retirerPartoutTick` | **5.426.0** (21 nov.) | vendue PROUVÉE sur un site ⇒ ses autres annonces (identité) retirées, réversible : Leboncoin en pause par la page (réglage + confirmation), Vestiaire dit ; annulée ⇒ remise ; sonne à 30 min — `2026-11-21-ext-5426.md` |

## 1er–2 décembre 2026 — Extension 5.493.0 : l'IA des favoris, la date de versement Vestiaire (branche `claude/ext-versement-vc-ia`, PR #1601)

Numérotée 5.481.0 le 1er déc., renumérotée 5.493.0 le 2 déc. après deux fusions de `main` (5.492.0 servie ; 5.479–5.492 prises par d'autres lots).

1. **`favorisia` — le message aux favoris écrit par l'IA du vendeur.** Après le choix habituel (`choixMessageFavori`), `versionFavoriIa` demande à `POST https://vrm.center/api/compte?mode=favoris-ia` (contrat de la PR #1570, `docs/passation/2026-12-01-ia-messages-favoris.md` sur `claude/ia-messages-favoris`) un texte pour CE favori : `{action:'generer', article:{titre, taille, prix}, offrePct?, prixOffre?, langue, devise}` — titre de la conversation, taille lue dans SON dressing (base, pas Vinted), prix de l'annonce, le % réglé et le prix de l'offre qui partira (`choixP.op`, plancher compris), langue du SITE (`langueDomaineVinted` : .de/.at de, .it, .es, .co.uk/.com en, sinon fr), devise. **Jamais le pseudo ni la conversation.** Jeton de la session VRM (`authToken`), délai 8 s (`AbortSignal.timeout`). 200 `{ok:true, message}` (≤ 400 car., sans accolade) ⇒ la version `{cle:'ia'}` remplace le modèle ; elle passe ensuite par les MÊMES règles (`texteSurVinted`, `texteJamaisRepete`, garde du prix, rythme, plafonds, captcha, compte de l'onglet, offre avant message). Tout le reste (ok:false, 400/401/402/503/5xx, réseau, délai, texte vide/à trou/interdit) ⇒ ses modèles, exactement comme avant, sans rien dire (diag `favori_ia_*`). « Pas de clé » / « éteint » ⇒ plus demandé 15 min, « plafond » 60 min, 402 30 min, 401 5 min (variable du worker : perdue au réveil, une demande de plus seulement). Jamais d'IA pour un texte qu'il a écrit (`texteEnvoi`), un message de lot, une reprise après une offre déjà faite. L'appel n'est pas une action Vinted (aucune place du plafond, aucune requête Vinted). Les statistiques par version portent la clé `ia`.
2. **`verseLe` Vestiaire.** `vc-inject.js:noteTimeline` : `steps.sellerPayment.status === 'done'` ⇒ `verseLe = displayDate` tel quel (≤ 40 car.) ; `vc.js` le relaie ; `background.js` (`rangerVcTimeline`) l'écrit à côté de `paiementEstime` et le garde (`verseLeVc(prev.verseLe)`), y compris quand la liste des ventes réécrit la vente ; jamais effacé par un vide. L'app le lit déjà (`dateEcriteVc`, PR #1576).
3. **Le 404 des commandes : RETIRÉ de ce lot.** La 5.481 comptait `lecture_orders_{sold|purchased}_{404|410}` ; `main` (5.485, `docs/passation/2026-12-01-commandes-panne.md`) compte déjà le 404 de la 1re page (`lecture_commandes_absentes_{sold|purchased}`, par les trois chemins) et met ce type en pause 24 h. Le compteur de la 5.481 est retiré, le comportement de `main` gardé. ⚠️ Pour la garde de fraîcheur (PR #1577, `api/_lib/garde-fraicheur.js`) : `RE_DIAG_CASSE` (`_404$`) et `FAM_DE_DIAG` (`orders_sold`) ne reconnaissent PAS `lecture_commandes_absentes_sold` ; et avec la pause de 24 h, le compteur vaut au plus 1 par jour et par navigateur (sous `INDICE_MIN` = 3). À adapter dans #1577 : reconnaître `^lecture_commandes_absentes_(sold|purchased)$` (flux ventes / achats) comme certain dès 1.

Preuves : `scripts/audit-ext-5493.cjs` (vrai `background.js` par `_fond-vm.cjs` et la fausse page Vinted ; vraie page Vestiaire `vc-inject.js` + vrai relais `vc.js` par `_vc-vente-orion.cjs`), rouge sur `main` d'avant, `--prouve` (chaque mutation rouge).
Limites : aucun essai avec une vraie clé d'IA ni sur le vrai Vinted/Vestiaire ; la forme `steps.sellerPayment.displayDate` vient du relevé `vc_recon` (1er déc.), jamais vue avec `status: 'done'` chez lui ; tant que #1570 n'est pas fusionnée, la route répond 404 ⇒ modèles (rien ne change pour lui).

⚠️ **3 déc. (train d'extension, 5.502.0) : la partie 1 (`favorisia`, l'IA des favoris par la clé du vendeur) est RETIRÉE** — CLAUDE.md §2.9 (28 nov. : « je ne veux pas avoir à mettre de clé, ni pour moi ni pour les utilisateurs », ni clé ni IA serveur). Le compteur `lecture_orders_*` (partie 3) est REMIS à côté de `dernierStatut` de main (les deux comportements). Servi : `verseLe` Vestiaire + le compteur. Récit : `docs/passation/2026-12-03-train-extension.md`.

### Ligne de la table §8 de CLAUDE.md déplacée telle quelle le 3 déc. (train d'extension 5.502.0, taille du fichier)

| `depotprepare` `depotpanneau` `ordrephotos` `suiviboost` | `depotTick` · `vrm-depot.js:depotHtml` · `vrm-formulaire.js:nomsFichiers` · `noterSuiviAnnonces` | **5.429.0** (21 nov.) | « Préparer » une fiche dans l'app puis « Déposer N sur Vinted » au panneau (brouillon ou publier, par l'interface, relu, N° lié, jamais deux dépôts, frise) ; couverture en 1re, ordre des photos relu ; relevé journalier pour « boost rentable » ; « Republier maintenant » direct — `2026-11-21-ext-5429.md` |
## Lignes de la table §8 de CLAUDE.md déplacées le 5 déc. (telles quelles, place pour `averifierseul`)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `gardeprix` `prixpartout` | `gardePrixEcriture` · `prixPartoutSites` | **5.432.0** (21 nov.) | toute écriture de prix ou d'offre passe par UNE garde (`src/gardePrix.js` : sous le plancher, > SON seuil 40 % sous le prix, ×10/÷10, ≤ 0) : à la main confirmation du chiffre, auto bloqué + journal ; « prix partout » par identité, un site à la fois — `2026-11-21-ext-5432.md` |
| `retoursuivi` | `capterSuivisRetours` | **5.431.0** (21 nov.) | le colis RETOUR d'une vente de CE compte (440, vendeur) suivi dans les bornes du suivi des achats (6/h, 2 par visite, mémo 3 h) ⇒ `harvest_{uid}_retour_{tx}` ; l'app le montre dans « Retours et litiges », notification « Retour arrivé » une fois — `2026-11-21-retours-suivi.md` |
| `noteacheteur` `traductionlocale` | `noteAcheteurLue` · `vrm-badge.js:tradBulle` | **5.430.0** (21 nov.) | note de l'acheteur (« ★ 4,9 · 132 évaluations », ambre ≤ seuil ou compte neuf) sur offres et conversations, lue (mémo 7 j, conversation rangée, sinon profil dans le budget de LECTURE) ; offres auto, Agent VRM, relance : JAMAIS d'acceptation ni de contre-offre seule ≤ SON seuil (1,5 ★) ni sur une note pas lue (`<note-acheteur-regle>`, `src/noteAcheteur.js`) ; à la main : avertissement ; « Traduire » sur l'appareil (Translator/LanguageDetector de Chrome, aucun service), absent ⇒ dit — `2026-11-21-ext-5430.md` |
| `depotprepare` `depotpanneau` `ordrephotos` `suiviboost` | `depotTick` · `vrm-depot.js:depotHtml` · `vrm-formulaire.js:nomsFichiers` · `noterSuiviAnnonces` | **5.429.0** (21 nov.) | « Préparer » une fiche dans l'app puis « Déposer N sur Vinted » au panneau (brouillon ou publier, par l'interface, relu, N° lié, jamais deux dépôts, frise) ; couverture en 1re, ordre des photos relu ; relevé journalier pour « boost rentable » ; « Republier maintenant » direct — `2026-11-21-ext-5429.md` |

### 5 déc. — Compte RESTREINT / SUSPENDU / BANNI par Vinted : détecté, plus rien d'automatique, levée prouvée (ext. 5.553.0, `compterestreint`)

**La demande.** Julien (5 déc.), avec une capture de l'app Vinted (Profil, compte pro, bandeau ambre « ⚠ Compte restreint
jusqu'au 09 12 2026 — Ton compte est restreint. Tu ne peux pas ajouter de nouveaux articles, ni modifier ou vendre tes
articles existants jusqu'au 09 12 2026. En savoir plus. ») : « l'extension doit être capable de détecter quand un compte
est restreint ou totalement banni ». Puis (relayé le même jour) : levée ⇒ l'automatique repart SEUL s'il était allumé,
aucun interrupteur à rallumer ; banni (définitif) ⇒ aucun geste automatique, jamais.

**Ce qui existait.** `noterEtatCompte` (5.181) range `panel_comptes_etat.comptes[uid] = { etat: 'banni' | 'actif', at,
preuve, depuis, pro }` sur `is_account_banned` du profil `/api/v2/users/current` déjà lu (mesuré le 16 oct. et le 19 nov.).
`comptebloque` (5.409, `pauseCompteBloqueDit`) n'arrêtait l'automatique d'un banni QUE sur son choix « pause ».
`refusRestreint` (5.313/5.342) pose un frein de 24 h quand un refus de Vinted porte « restrict / suspend » ; `santeCompte`
(5.420) dit « Pause · bloqué » ; `precieuxBloque` (5.438) est une autre porte (compte précieux), sans rapport.

**Le signal (aucune requête de plus).**
- BANNI : `is_account_banned === true` (prouvé). Inchangé.
- RESTREINT : **aucun champ du profil n'est prouvé.** Mesuré le 19 nov. : `action_restriction` (null partout),
  `restricted_by_terms`, `soft_restricted_by_terms` (false partout) — jamais vus remplis. Ils ne concluent donc rien :
  une valeur non vide (ou toute clé `*restrict*`, `*suspen*`, `*_until`) est NOTÉE dans `comptes[uid].formeInconnue =
  { sig: 'cle:type;…', at }` (clés et types, jamais les valeurs) et un diagnostic `restriction_forme_inconnue` part — pour
  qu'une session apprenne la forme le jour où elle arrive. La preuve retenue est le **bandeau de la page** que LUI ouvre :
  `vinted-sync-extension/vrm-restriction.js` (nouveau, lecture seule, bloc des infos Vinted après `vrm-dressing.js`) lit
  les éléments d'alerte / bannière (role alert/status, data-testid ou classe banner/alert/notification ; jamais une
  conversation ni une annonce) qui contiennent un mot de compte, et envoie leur texte au fond (`restrictionVue`), qui le
  rattache au compte CONNECTÉ dans l'onglet (`compteConnecte`). La règle (`crBandeau`, cinq langues) reconnaît
  « compte restreint » / « account restricted » / « cuenta restringida » / « account limitato » / « Konto eingeschränkt »,
  et « suspendu / banned / suspendida / sospeso / gesperrt » ; la date suit « jusqu'au / until / hasta / fino al / bis »,
  en chiffres (jour d'abord : 09 12 2026, 09/12/2026, 09.12.2026) ou en lettres (« 9 décembre 2026 ») ; une date
  impossible n'est jamais devinée. ⚠️ Seule la phrase française vient d'une capture réelle (l'app iPhone) ; les quatre
  autres et la présence du bandeau sur vinted.fr (ordinateur) ne sont PAS vérifiées : un texte inconnu ne conclut rien.
- CAPTCHA : inchangé (`secuRobotDit`, `secu-robot`) ; une page de vérification n'est pas une restriction.
- Pas trouvé : aucune forme d'erreur 403 propre à la restriction n'est prouvée (le `refusRestreint` d'avant reste), aucune
  page de suspension par redirection n'est connue.

**L'état rangé** (la ligne que l'app lit déjà ; le tableau de santé des comptes de `claude/sante-comptes` la lit aussi) :
`panel_comptes_etat.comptes[uid].restriction = { sorte: 'restreint' | 'suspendu', jusqua: 'AAAA-MM-JJ' | null, depuis,
vu, preuve, fin? }`. Le même bandeau revu ne réécrit qu'une fois par heure ; une nouvelle date = un nouvel épisode.
`noterEtatCompte` garde `restriction` et `formeInconnue` quand il réécrit la ligne. Lecture ratée ⇒ rien écrit.

**La levée.** Seulement sur une lecture FRAÎCHE : SA page de profil (`/member/{uid}` du compte de l'onglet) rendue sans
bandeau, APRÈS la fin du jour `jusqua` (heure de l'ordinateur) ; sans date, au moins 6 h après le dernier bandeau vu.
Jamais la date seule, jamais une autre page. Levée ⇒ `fin` posée, dite une fois, et RIEN à rallumer : VRM n'a changé
aucun réglage ni posé d'arrêt « à reprendre » (`audit-compte-restreint` E6f–E6h).

**Ce que ça fait.** `restrictionCompteDit(uid, mode, sorte)` (règle `crRefuse`) : restreint, suspendu ou banni ⇒ tout
geste AUTOMATIQUE refusé `code: 'compte-restreint'` avec la phrase — branché dans `pauseCompteBloqueDit` (donc `garde`,
`gardeStricte` en série, `secuGeste` mode ≠ clic, l'agent) APRÈS la pause « compte bloqué » d'avant (son code reste) ;
un CLIC Vinted des sortes `offre`, `favori`, `republication`, `mise_en_ligne`, `baisse`, `publication` est refusé
(`secuGeste` clic) ; répondre passe. ⚠️ Changement assumé (décision du 5 déc.) : un compte banni n'a plus d'automatique
même sans son choix « pause » (`audit-compte-bloque` E1d/E4h mis à jour) ; son choix ne règle plus que les annonces
dans les totaux. Leboncoin, Vestiaire, eBay : rien ne change.

**Notification.** Le changement (nouvel épisode, levée) appelle `/api/push {action:'comptebloque'}` (la marque locale
existante) ; le serveur (`api/_lib/compte-bloque-notif.js`, règle `aNotifierRestrictions`) envoie UNE fois par épisode
(`rs:{uid}:{depuis}`) « ⚠ Compte X restreint · Jusqu'au 9 déc. : plus rien d'automatique dessus. », « ⛔ Compte X
suspendu », et une fois par levée de moins de 3 jours (`rl:`) « ✅ X : restriction levée ». Banni : la notification
« Vinted a bloqué X » d'avant. Le cron du matin et du soir reste le filet.

**Où c'est dit.** Panneau → Santé : « Vinted a restreint ce compte jusqu'au 09/12/2026. » (Pause), « Rien d'automatique
jusqu'à la levée ; répondre reste possible. », ligne « Restriction : Oui ». App : carte de la coque (`CompteBloque.jsx`,
« Vinted a restreint X jusqu'au 9 décembre », OK la range — mémoire `vrm_restriction_vues` de CE navigateur), rangée de
la page Extension (`RestrictionRangee`), et `peutAgir` (faits `restrictions`, posés par `SourceAgir`) : accepter, contre-
offre, publier, baisser, republier, masquer, supprimer, favoris éteints avec la raison `compte-restreint` (date) ;
répondre, bordereau, vacances permis ; banni / suspendu : tout éteint sauf les réglages.

**Preuves.** `scripts/audit-compte-restreint.cjs` (vrai `background.js` dans le vm) : R (règle, 5 langues), C (copie),
E1–E8 (restreint daté, aucun geste auto, clics interdits, banni sans choix, captcha, normal, levée et reprise seule,
forme inconnue jamais conclue, base muette), S (route `/api/push` exécutée) ; `--mutation` : 17 mutations + le
`background.js` d'origin/main, toutes rouges. `audit-agir-si-connecte` (porte de l'app). Bancs `compte-restreint`
(l'app) et `compte-restreint-panneau` (Santé), captures dans `livraison/compte-restreint/` (hors dépôt).

**Geste de Julien.** Installer 5.553.0. La prochaine fois qu'un compte est restreint : ouvrir vinted.fr sur ce compte
(la page qui montre le bandeau), puis regarder si la carte paraît ; si rien ne paraît, le diagnostic
`restriction_forme_inconnue` ou l'absence de bandeau sur l'ordinateur le diront à la session suivante.

## 7 déc. 2026 — Extension 5.564.0 : les 17 défauts de la revue de l'extension

Branche `claude/fix-extension-5564`, partie de `claude/fix-extension-5563` (PR #1825, pas encore fusionnée : `main` servait 5.562.0).
La revue (17 défauts, confirmés sur `origin/main`) est corrigée en une version. Aucun garde-fou retiré (garde, plafonds, une
requête à la fois, pause 429/403, compte de l'onglet), aucun défaut de cadence changé. Données des bancs inventées.

**Republication (`background.js`)**
1. « Refaire » d'une paire dont l'ancienne est DÉJÀ supprimée (déjà comptée au quota du jour) n'est plus bloquée par le quota
   plein : `gardeJourRepub` ne s'applique qu'à une paire pas encore supprimée (sinon elle restait supprimée, rien en ligne).
2. « Reprendre » un `fait` écrit par un ÉCHEC (`sans-id`, `formulaire-ecart`, `suppression-refusee-NNN`, `CAUSES_FAIT_ECHEC`) ne dit
   plus « déjà fait / en ligne ✓ » : code `a-corriger`, « ton annonce est toujours en ligne… supprime le brouillon en trop ».
3. « Refaire » qui met en ligne réserve 2 gestes au plafond (brouillon + « Ajouter »), rendus au prorata de ce qui est parti.
4. Suppression / mise en ligne par la page arrêtées AVANT tout clic (`identite`, `onglet`, `script`, `hors-file` :
   `arretAvantClicFormulaire`) : « rien n'est parti », le brouillon attend (`a-publier` / `brouillon-a-refaire`), verrou levé,
   jamais « peut-être supprimée / peut-être en ligne ».

**Favoris, chemin « requêtes de la page » (`executerMessageFavori`, `api/_lib/favoris-file.js`)**
5. Registre `m` effacé aussi quand rien n'est parti (`rienParti`, pause), pas seulement sur 4xx.
6. Les refus d'après la création de conversation où AUCUN message n'est parti (relecture 429/403, jeton perdu, frein) portent
   `aucunEnvoi: true` ; le serveur les remet en file (`ecrits===0 || aucunEnvoi`), `onglet_vinted` et `pause_vinted` compris.
7. `inquiries` incertaine, 5xx, ou sans uuid ⇒ `refuse` `creation_non_confirmee` + `aucunEnvoi`, relançable
   (`RIEN_PARTI_RELANCABLE`) — avant : `incertain` pour toujours.
8. Jeton de la page absent : la page vinted.fr est rechargée une fois et la requête rejouée (inquiries et reprise au réveil).
   ⚠️ Partiel : la phrase de l'app pour `onglet_vinted` (« Ouvre vinted.fr… ») est inchangée (une raison neuve demandait les
   listes blanches du serveur et les cartes de l'app).

**Panneau (`vrm-badge.js`, `vrm-action.js`, `vrm-ui.js`)**
9. Le plafond des favoris dit SA cadence : la porte (`porteDiscretion`) rend `limite`, transmise par `attenteAvantFavori`,
   l'état publié, la carte (`q_sorte` « {n} par heure maximum ») et l'écran d'action (`fp_t_sorte` « Plafond {n}/h »).
10. Le BILAN d'un envoi fini (ou « onglet fermé ») n'est plus « les messages partent » : `etapeFav` et `favorisOngletCorps`
    testent `fileFavActive`, la liste des favoris reste affichée.
11. `resumeEtat`, `etatQuatre`, `depuis`, `heureCourte`, `heureFin` passent par `TU()` (≈ 40 clés `d_*`, `e_*`, `r_*` en
    cinq langues) ; les heures dans la langue du panneau.
12. Écran d'action : la phrase longue « Vinted est verrouillé… » passe en infobulle (`title`) des boutons ; trois boutons
    (Réduire, Pause, Tout arrêter) = une rangée (`.gestes.trois`), une colonne sous 560 px.

**Ventes et dressing (`background.js`, et `src/App.jsx` pour le bloc partagé)**
13. `<preuve-vente-regle>` : `preuvesParBordereau` ne prouve plus une vente par son bordereau quand la transaction lue est
    revenue (`PAS_UNE_VENTE`) — même texte dans l'app et l'extension.
14. `listePlusRiche` : une page qui se dit partielle (20 sur `total_entries` 23) ne remplace jamais une liste rangée complète
    (`ignore_partiel_sur_complet`) ; elle remplace toujours une liste rangée partielle plus pauvre.
15. Carte « Mes annonces » : `is_closed` sans `item_closing_action === 'sold'` = « Fermée » (`ferme`), plus « Vendue » ; pas de
    bouton Republier dessus.
16. `etatVenteCarte` : `transaction_user_status === 'failed'` ⇒ « annulée ».
17. `carteListes` passe les suppressions de modération (`suppressionsModeration`) à `enLigneDuCompte` (avant : `new Set()`).

**Contrôles** (chacun rouge sur le code d'avant, `git archive` de la base dans le bloc-notes, `AUDIT_BG=` / `--src` / `LISTES_RACINE`) :
`audit-revue-ext-5564` (R1–R9, 37 verts ; 32 rouges sur l'avant), `audit-favoris-requetes-vintex` V61–V64, `audit-favoris-revue`
V13 (serveur), `audit-preuve-vente` §1 ter + mutation `bordereau-sur-revenue`, `audit-carte-listes` §F. Verts aussi :
tous les `audit-favoris-*`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf`, `npm run build`.

**Geste de Julien** : installer 5.564.0 (remplacer le dossier, ⟳ dans CHAQUE Chrome).


### Déplacé tel quel de CLAUDE.md §8 (7 déc., republier comme Vintex, pour rester sous 60 Ko)
## Lignes du §8 de CLAUDE.md déplacées le 7 déc. (telles quelles)
| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `adistance` · `sauvegardereglages` `lbcoffres` `retoursautres` | `distanceTick` · `sauvegardeReglagesCarte` · `lbc-inject.js:offreMsgLbc` · `retourLbcDe` | **5.436.0** (22 nov. ; 5.435 jamais servie seule) | « À distance » : l'app dépose `cmd_dist_{id}` (un geste, un compte, 24 h, une fois), SON ordinateur l'exécute par le chemin du clic (`2026-11-22-a-distance.md`) ; Paramètres du panneau : « Sauvegarder mes réglages » (fichier JSON daté, liste blanche, aucun secret ni personne) et « Restaurer » (avant/après, rien sans SON « Oui », un compte = le même uid ou SON choix) ; offre Leboncoin captée dans le fil (forme apprise) et notifiée une fois ; retours Leboncoin/Vestiaire/eBay par `api/_lib/retour-vente-suivi.js` — `2026-11-22-apres-finale-ext.md` |
| `filevisible` `pauseapres` `reessai` `apprisclic` | `dansFile` · `fileGeste` · `peutReessayer` · `vrm-appris.js:apprendre` | **5.433.0** (21 nov.) | UNE file d'écriture (`vrmFile`) : panneau « File d'actions » (retirer, ↑↓ ce qui n'a pas commencé), « Pause après celle-ci » (panneau, écran plein, « En direct » de l'app) ; étape pas prête réessayée 2 fois (jamais un geste parti) ; bouton absent appris de SON clic, irréversible après « Oui » — `2026-11-21-ext-5433.md` |

### Déplacé tel quel de CLAUDE.md §8 (8 déc., train de mise en ligne, pour rester sous 60 Ko)
| `santenote` `precieux` `relancesansachat` `lotauto` `brouillonsauto` `demasquee` | `noteCompteDe` · `precieuxBloque` · `lrOffreSansAchat` · `lotFavorisAuto` · `brouillonsAutoTick` · `moderationCarte` | **5.438.0** (22 nov. ; contient la 5.437) | note de santé et cadence par palier, compte précieux, relance offre acceptée sans achat, lot seul, brouillons seuls, « à nouveau visible » — `2026-11-22-ext-5438.md` |
| `prixminipublier` `negointelligente` `formulairerythme` `descriptioncoller` `favorisautobilan` `repubverification` `nuitaussi` | voir `EXT_CAPACITES` | **5.437.0** (22 nov.) | prix mini à la publication, négo intelligente, formulaire en ordre variable, pause « en vérification », nuit sans blocage — `2026-11-22-ext-5437.md` |
| `vcmoderation` | `transitionModVc` | **5.439.0** (23 nov.) | Vestiaire : compteurs de modération (`users/me/products/count`, lus au passage) et « validée / refusée / à corriger » noté sur l'annonce ; mot d'une annonce en attente jamais vu — `2026-11-22-annulees-vc.md` |
| `favorislienapp` `favoriscommande` | `lienFavoriProfond` · `identiteParCommande` | **5.440.1** (23 nov. nuit) | favoris : la notification au lien d'application (`vintedfr://messaging?item_id=&user_id=`) reconnue par ses DEUX identités ; conversation sans article ⇒ identité par SA commande (uuid, n°, acheteur, côté vendeur, article), forme inconnue notée (clés/types), sinon rien ne part |
| `reperage` `clocheauto` `messagerieuuid` `fenetrefavoris` | `vrm-trouver.js:trouver` · `pageNotifsConnue` · `retenirRouteConv` · `lignesFavoris` | **5.440.0** (23 nov.) | favoris sans geste, messagerie uuid, fenêtre ligne par ligne |
| `connexionpanneau` | `ouvrirPanneauConnexion` | **5.460.0** (29 nov.) | pas connecté : grand panneau flouté, connexion dedans ; mot de passe et code avec le jeton anti-robot de vrm.center |
| `marquelue` | `marquesUnTour` | **5.469.0** (30 nov.) | marque invisible LUE (pixels dans le worker, `<filigrane-regle>`) sur les photos 1–3 du dressing (vendues comprises), Leboncoin, Vestiaire ⇒ `photo_marque_*` ; budget de LECTURE, jamais relue — `2026-11-29-en-attente.md` (PR 4) |
| `fichevc` `supprimervinted` | `publierFicheCarte` · `supprimerVintedCarte` | **5.471.0** (30 nov.) | panneau : fiche « En attente » publiée sur Vestiaire (agent, ses questions, photos du studio) ; UNE annonce Vinted supprimée, SA confirmation « sans retour », jamais auto — `2026-11-29-en-attente.md` (PR 5) |
| `verroupartage` | `prendreTourPartage` | **5.468.0** (30 nov.) | « un compte à la fois » et « la même série pas partout » tenus entre TOUS les navigateurs du même compte VRM (ligne `discretion_partagee`, comparer-échanger sur `rev`, site par site) ; gestes automatiques seulement, « pas su » ⇒ attend, tour de 10 min qui expire seul — `2026-11-30-ordi-tous-comptes.md` |
| `lbcaccepteroffre` | `repondreOffreLbc` | **5.466.0** (30 nov.) | offre Leboncoin acceptée / refusée par la page (bouton appris), « fait » vu à l'écran |
| `serveur` | `serveurTick` | **5.470.0** (30 nov. ; 5.457, 5.468 et 5.469 jamais servies pour elle) | « Mode ordinateur allumé » : un profil Chrome par compte, veille de la boîte 1 min 30–3 min au hasard (« veille rapide », lecture 40/h pour CE compte ; normale 4–7 min, 20/h), notification avec le TEXTE et le compte, l'e-mail d'après se tait, tour d'écriture entre profils (champ `ecriture` de `discretion_partagee`, la ligne de `verroupartage`), page « Ordinateur serveur » — `2026-11-28-ordinateur-serveur.md` |

## 8 déc. · Ext. 5.579.0 — le panneau libre pendant une tâche, le nouveau en surbrillance, « Arrêter » ferme l'onglet de travail

Julien, 8 déc. 07:49 (capture d'un onglet vinted.fr/inbox pendant une tâche : le voile « Cet onglet exécute vos tâches »
floutait toute la page, la pastille VRM comprise) : « par contre ne bloque pas aussi l'extension, je veux aussi que dans
l'extension les nouvelles infos qu'elle capte elle les mette en surbrillance ». Puis : « quand j'ai fait les messages aux
favoris et que je mets arrêter, l'onglet ne part pas, je veux que ce soit le cas ».

**`panneaulibre`** — le voile de l'onglet de travail (`marquerOngletTravail`, background.js) était à z-index 2147483647,
au-dessus de la pastille / du grand panneau (`vrm-badge`, 2147483646) ; il retenait aussi les gestes faits DANS le panneau.
Maintenant : voile à 2147483645 (sous le panneau et sous l'écran d'action `vrm-action`, au-dessus de Vinted) ; ses écouteurs
laissent passer les gestes dont le chemin traverse `#vrm-badge`, `#vrm-action`, `#vrm-appris` ou `[data-vrm-hote]` ; le voile
de rechargement de content.js (`vrm-action-gel`) aussi à 2147483645 ; le bouclier clavier/molette de l'écran plein
(`vrm-action.js`) laisse le panneau (`dansPanneauVrm`). Vinted reste retenu (clics, clavier, molette). Les gestes du panneau
passent par les mêmes chemins gardés qu'avant (file `vrmFile`, une requête à la fois, compte de l'onglet). L'icône de la
barre ouvre vrm.center dans un onglet (aucun panneau latéral dans le manifeste) : le voile n'y touche pas.

**`nouveauxpanneau`** — vrm-badge.js, `captes8` / `nouveaux8` / `majVu8` / `decorer8`. « Déjà vu » dans
`chrome.storage.local.vrmPanneauVu` (par compte `plateforme:uid`, par liste, ≤ 1 500 ids). Identités : vente = n° de
transaction (+ état), annonce = id (+ statut), conversation = id (+ heure du dernier message), offre = transaction:offre,
favori = id de la notification. La première lecture d'une liste devient le déjà vu (rien de marqué) ; une lecture partielle
n'efface rien ; une signature absente ne vaut pas un changement. Compteur sur l'onglet (« 3 »), puce « 3 nouveaux » dans
la liste ouverte, rangées surlignées (fond teinté de l'accent + diode à gauche) le temps de CE regard ; la liste vue (panneau
ouvert, onglet visible) est marquée vue. Clés `nv8_1`, `nv8_n` (5 langues, vrm-ui.js).

**`arretferme`** — `fermerTravailApresArret`, appelé par `finirActionEnCours('arret')` (voile « Tout arrêter », panneau,
écran plein, arrêt depuis l'app `distFavorisPilote`) : le mémo dit aussitôt « fermé par lui » (`arretParLui`, `fermeAt`,
`perduAt` effacé ⇒ `travailtenu` ne rouvre ni ne recharge) ; la requête en vol n'est pas coupée (attente de
`_favorisCarteEnVol` et de `occupe`, 5 min au plus) ; puis l'onglet OUVERT par VRM est fermé, un onglet À LUI (`adopte`)
seulement déverrouillé (voile retiré, écouteurs inertes : `h.isConnected`). 3 min après son arrêt, aucun moteur
n'ouvre d'onglet de travail (`ongletTravailVinted` ⇒ `travail-ferme`) ; SA série relancée (`serie: false`) en ouvre un.

Preuve : `scripts/bancs/panneau-libre-nouveaux.cjs` (vraie extension ZIPPÉE dans Chromium, 36 contrôles) — rouge sur 5.578
(16 rouges), mutations (z-index remis, crochet d'arrêt retiré, déjà vu non posé, surbrillance retirée) chacune rouge.
| `aussifile` | `aussiFileTick` | **5.472.0** (1er déc. ; 5.469 et 5.471 jamais servies pour elle) | « Autres sites » d’un article En attente : une tâche par site et N° (`vrm_aussi_file`), publiée à l’ouverture du site, jamais deux |
| `contreoffrepage` `lbccontreoffre` `vccontreoffre` | `contreOffreVintedMain` · `lbc-ecrire.js:contrer` · `vc-offre-ui.js:contrer` | **5.472.0** (1er déc.) | contre-offre d'un toucher par la page (Leboncoin, Vestiaire : geste APPRIS de SA contre-offre, sinon éteint) — `2026-11-30-contre-offres-page.md` |
| `codepage` | `noterCodeRetraitPage` | **5.495.0** (2 déc.) | le code de retrait et le QR fourni que la PAGE reçoit en ouvrant SA commande (`parcel_collection_code`, forme mesurée), rangés pour un ACHAT du compte de l'onglet (`panel_colis_relais`) — `2026-12-02-achats-kops.md` |

## 9 déc. — Ext. 5.586.0 : la photo de profil des comptes Leboncoin et Vestiaire (`avatarsites`)

Julien : « la photo de profil de chaque compte partout dans l'app, avec le pseudo ». Vinted l'avait déjà
(`harvest_{uid}_profile`, `payload.user.photo.thumbnails`). Pour les autres sites, rien n'était capté.

**Mesuré en lecture seule (9 déc., projections, noms de clés seulement)** :
- Leboncoin (`lbc_recon.schemas`, 23 nov.) : la page charge `api/profile-picture/v1/users/{uuid}/picture`
  → `default, small_url, medium_url, large_url, extra_large_url` ; la carte `api/user-card/v2/{uuid}/infos`
  porte `profile_picture.{is_default, default, medium_url…}` ; `users/me/linked_accounts` porte des
  `profile_picture.*_url` nuls (non utilisés). Images de Leboncoin sous `img.leboncoin.fr`.
- Vestiaire (`vc_brut_*`) : `users/profile/{id}` → `data.picture.path` = « /profil/… » ; la requête
  `user.user` de `__NEXT_DATA__` porte le même `picture.path` ; le fil des notifications montre l'adresse
  complète `https://images.vestiairecollective.com/profil/…`. « /profil/missing_avatar.gif » = pas de photo
  (c'est le cas du compte mesuré : il aura l'initiale tant qu'il n'a pas posé de photo).
- eBay : Trading `GetUser` (lu par `api/_lib/ebay.js`) ne porte aucune photo, et l'extension ne lit aucune
  page du compte eBay ⇒ rien à capter sans requête nouvelle ; l'app montre l'initiale.

**Ce qui est fait** : `lbc-inject.js` (`avatarLbcDe`, `posterAvatarLbc`) et `vc-inject.js` (`avatarVcDe`,
`posterAvatarVc`, `noteAvatarVc`) lisent la photo sur les réponses que la page charge déjà (et sur la lecture
de santé déjà faite), SEULEMENT pour le compte de ce document ; le relais transmet `lbcAvatar` / `vcAvatar` ;
le fond (`surAvatarSiteVu`, `noterAvatarSite`, bloc `<avatar-site-regle>`) vérifie le compte de l'onglet
(`compteOngletLbc`, `compteVcCapture`), le cadre principal et l'adresse (site, pas de photo par défaut), puis
range par comparer-échanger dans la ligne dédiée **`profils_sites`** =
`{ leboncoin: { [uuid]: { photo: { url, lueLe } } }, vestiaire: { [id]: { photo: { url, lueLe } } } }`.
Une ligne à part (et pas `lbc_accounts` / `vc_session`) : `noterSessionVc` réécrit `vc_session` en entier et
`storeLbcAccount` n'est pas en comparer-échanger — une photo y aurait été perdue ou aurait effacé un compte.
Jamais du vide ni une photo par défaut sur une photo ; même adresse < 24 h ⇒ rien réécrit ; lecture ratée ⇒ rien.
Aucune requête vers les sites, aucun budget d'écriture.

**Preuve** : `scripts/audit-avatars-sites.cjs` (vrai `background.js` dans `_fond-vm.cjs`, lecteurs de page
extraits) — 12 rouges sur le code d'avant (`--src`/`--ext`), rouge par mutation (garde du compte retirée ;
garde de l'adresse retirée). Côté app (branche `claude/v4-avatars-sites`, intégrée avec le design v4) :
`AvatarCompte` lit aussi `profils_sites` (clé `site:id`).
### 7 déc. — Extension 5.566.0 : notifications et pastilles (revue, défauts 55 à 58)

5.565.0 était déjà servie par `main` (train #1675) : ce lot sort en **5.566.0**.

1. **« Offre bloquée » chaque fois pour la même contre-offre.** Un palier automatique sous le seuil de la garde du prix
   (annonce 100 €, prix mini 55 €, seuil 40 %) était refusé, l'offre redevenait « prévue » (replanifiée 3 à 20 min plus
   tard), la garde la refusait de nouveau et recréait la même notification, pendant des jours. Maintenant :
   `gardePrixEcriture` (mode auto) ne dit la MÊME écriture refusée (site, annonce, sorte, prix, raisons) qu'une fois en
   2 jours (registre `vrmGardeNotifDit` : journal, liste du panneau, notification) ; et le moteur des offres classe une
   contre-offre refusée par la garde « à lui » (close dans `vrmOffresFaites`, plus prévue, diag
   `offre_auto_garde_prix_a_toi`). Le palier lui-même n'est pas relevé (aucune décision de prix ajoutée).
2. **Notifications en français, sans compte ni article, clic inerte.** « Offre / Baisse bloquée » et « Agent VRM arrêté »
   passent par `NOTIF_FOND` + `tFond` (langue du navigateur, `langueFond`, 5 langues) ; le titre porte le site et le
   login (`loginDe`), le message le N° (sinon le titre lu dans le dressing rangé, sinon « annonce {id} »), la raison, ce
   qu'il peut régler (prix mini ou « Garde du prix ») ; l'agent dit la raison (vérification, ralentir, bloqué).
   `gardePhrase` (français) reste celle du journal. Un clic sur `vrm-garde-*` / `vrm-agent-*` ouvre le panneau
   (`ouvrirPanneauAccueil`, jamais un onglet qui charge).
3. **Pastille « Vérification faite : VRM reprend » pendant une navigation ordinaire, qui ne partait plus.** La pastille
   (vrm-badge.js, bloc 5.410.5) ne parle que si une action VRM tourne pour l'onglet : `__vrmActionActive` (vrm-action.js)
   ou `vrmActionEnCours` actif, frais de moins de 3 min, compte de l'onglet. « Vérification faite » s'efface après 6 s.
4. **Île « VRM a capté » en français.** Titres, noms, accords (« lues »), « Voir » et nombres passent par les clés `cp_*`
   de vrm-ui.js (5 langues, `cp_numerotes_art` hors Sneakers) et la locale de la langue ; le français est inchangé.

Preuves : `scripts/audit-notifs-extension-5565.cjs` (vrai background.js par `_fond-vm.cjs`, qui gagne `notifications`
et `langue` à la demande ; vrais vrm-badge.js et vrm-ui.js pour l'île) : 20 verts ; sur `origin/main` 14 rouges ;
`--prouve` 7/7 mutations. Banc Chromium `scripts/bancs/verif-sans-action.cjs` : 16 verts, 8 rouges sur le code d'avant,
2/2 mutations. Geste de Julien : installer 5.566.0.

## 11 déc. 2026 · URGENT ventes : statuts en toute langue, liste des ventes ancienne dite (ext. 5.611.0)

Vu par Julien sur iPhone (Ventes) : « Dernières ventes » trompeuses, « À envoyer » passé de 4 à 2.
- **4 → 2 : les données, pas un commit.** Deux colis ont reçu leur e-mail de dépôt du transporteur à 17 h 49–50 :
  déposés ⇒ ils quittent « À envoyer » (règle inchangée). Aucun des merges du jour ne touche ces règles.
- **Les listes de ventes arrivent désormais avec des statuts ANGLAIS** (« Order completed successfully… », « Canceled.
  Refund processed. », « Not sent. Buyer refunded. »…). Les règles écrites sur le français les classaient mal (un
  remboursement compté comme vente, « completed » pas vu finalisé). Corrigé à l'entrée : `src/statutVinted.js`
  (`statutFr`, table FR/EN/ES/IT/DE/NL/PL/PT/CS/LT, le texte lu gardé sur `statut_lu`, rien deviné), même bloc
  `<statut-vinted-regle>` dans `background.js` (`commandeDeLaNouvelleListe`), appliqué dans l'app (`payloadStatutFr`,
  `classifyOrderStatus`, `aExpedier`, `needsBordereau`, `aGenererBordereau`), `api/widget.js`, `api/ship-reminders.js`.
  Audit `audit-statuts-langues` (11 états × 5 langues, même sortie ; mutation rouge ; rouge sur le code d'avant).
- **La liste des ventes du compte principal n'était plus relue depuis le 21 nov.** (diagnostics de l'extension :
  `lecture_commandes_modele_absent_*` ; cause par compte pas prouvée). Ses ventes récentes n'étaient connues que par
  e-mail. Désormais Ventes (téléphone, ordinateur) et « Dernières ventes » disent « Ventes de {compte} lues le {date} ·
  ouvre Mes ventes » quand le retard est PROUVÉ (vente e-mail après la lecture, ou annonces relues > 1 h après) —
  `src/ventes/ventesPasRelues.js`, `NoteVentesPasRelues.jsx`, audit `audit-ventes-pas-relues` (mutations rouges).
- Geste de Julien : installer l'extension 5.611.0 ; sur l'ordinateur, ouvrir Vinted › Mes commandes › Ventes sur le
  compte principal.

### Déplacé tel quel de CLAUDE.md §8 (11 déc., vestiaire-egalite, pour rester sous 60 Ko)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `lirecloche` | `lireClocheParPage` | **5.490.0** (1er déc.) | Favoris → « Lire tous mes favoris » : la page des notifications lue jusqu'à sa dernière page, aucune requête de VRM — `2026-12-01-client-complet.md` |
| `repubmain` `marquecle` `marqueaccord` | `supprimerVintedCoeur` · `cleMarqueVendeurLue` · `accordMarques` | **5.489.0** (2 déc. ; codées en 5.482–5.484, jamais servies) | suppression d'une republication à la main par la file, compte ouvert seulement ; marque à clé lue, accord de 3 photos |
| `favorispage` | `lireConversationPage` | **5.476.0** (1er déc. ; remplace `favorisrequetes` et `favorislisteentiere`, retirées) | favoris PAR LA PAGE seulement : aucune requête de VRM ; cloche, conversation, prix lus par la page ; « envoyé » VU ; « à vérifier » relu par la page |
| `vcfavmessages` | `envoyerVcFav` | **5.562.0** (7 déc.) | Vestiaire · J'aime : cloche lue par la page, message (Stream) et offre bornée minOffer/maxOffer aux personnes qui ont aimé, tableau du panneau, sur SON clic ; Leboncoin « Leur écrire » respecte `vrm_crm_exclus` — `2026-11-28-vestiaire-favoris.md` |

(Déplacées de CLAUDE.md §8 le 14 déc., intégration)
| `averifierseul` | `issueRelectureFavori` | **5.552.0** (5 déc.) | favori « à vérifier » (requêtes de la page) relu SEUL après la pause, même lecture que la relecture d'après l'envoi, budget de lecture : SON texte ⇒ Envoyé ; lue en entier sans lui ⇒ Pas parti + registre `m` effacé ; sinon rien, 5 relectures au plus puis la raison sur la rangée |
| `compterestreint` | `restrictionCompteDit` | **5.553.0** (5 déc.) | compte Vinted RESTREINT (date de fin) ou SUSPENDU lu sur le BANDEAU de la page (`vrm-restriction.js`, compte de l'onglet, 5 langues ; aucun champ du profil prouvé : `formeInconnue` notée, jamais conclue) ou BANNI (profil) ⇒ rien d'automatique, clics interdits par Vinted refusés, `peutAgir` dit pourquoi ; levée = SA page de profil sans bandeau après la date ⇒ tout repart seul ; push une fois — `src/compteRestreint.js`, `historique-vinted-extension.md` |
| `travailtenu` | `ongletTravailBouge` | **5.559.0** (5 déc. ; refait de #1596, 5.479 jamais servie) | l'onglet de travail n'est « fermé » que fermé PAR LUI hors des gestes de VRM : déchargé ⇒ rechargé, parti ⇒ ramené, renuméroté ⇒ suivi, remplacé par VRM ⇒ rien, perdu pendant un geste ⇒ rouvert une fois ; tenu (`autoDiscardable: false`) pendant la série ; fermé par lui ⇒ « Reprendre » — `audit-onglet-travail-tenu` |

## 14 déc. 2026 — Orion lit toutes les annonces (extension 5.648.0, `<dressing-pages>`, branche `claude/orion-annonces`)

Julien : « L'extension sur Orion lit mal les annonces, c'est une catastrophe. » — « Il en manque. »

**Mesuré avant de coder (lecture seule, des comptes seulement, rien copié).**
- Un seul appareil Orion relié (paquet `orion`, `ext_appareil_186323ce…`, 5.647.0, se déclare « mac » : Orion sur
  iPhone/iPad en site ordinateur). Il a lu le compte `390000009` le 14 déc.
- `harvest_390000009_listings` : **90 articles, daté du 5 déc.** (complet ce jour-là, `total_entries` 90). La lecture publique
  du 14 (`harvest_390000009_enligne`, 11:51, complète) voit **59 annonces en ligne, dont 17 absentes de VRM**.
- La lecture d'Orion de 18:20 : boîte et porte-monnaie rangés, **ni profil ni dressing** ; son bilan (`bilan_lecture_…_vinted_390000009`)
  dit `lus 0`, compte sans pseudo (`/users/current` pas lu). À 12:27, la page elle-même avait chargé le profil (rangé) puis
  deux pages du dressing (`seen_urls` : 200) — **aucune rangée** : partielles, plus courtes que les 90 rangés (§4.2).
- Les autres comptes (lus par Chrome) : `nItems` = `total_entries` partout ; les petits nombres (1, 3, 6) sont de vrais petits
  comptes (la lecture publique dit pareil : 1 · 0 · 0 en ligne).

**La cause, en clair.**
1. Sur le téléphone, la page de Vinted charge le dressing **par pages de 20** en défilant. L'extension voit passer chaque
   page, et la refuse une par une : une page de 20 est « plus pauvre » que la liste rangée (règle juste, §4.2) — mais rien
   ne les réunissait, donc **aucune** lecture d'Orion n'arrivait jamais dans VRM. Les annonces mises en ligne depuis la
   dernière lecture complète (faite sur l'ordinateur) manquaient.
2. La lecture active d'Orion passe par le **relais de la page** (pas de monde MAIN). iOS gèle l'onglet passé derrière :
   chaque requête attendait 25 s pour rien, le dressing n'était pas lu, et rien ne le disait (aucun compteur).

**Le correctif (5.648.0).**
- `<dressing-pages>` (background.js) : les pages d'**une même lecture** (même total, même nombre de pages, même taille, même
  ordre, aucune autre clé dans l'adresse) sont gardées dans `chrome.storage.local` (`vrmDressingPages`, 10 min, §4.9). Quand
  **toutes** les pages 1…N sont là, chacune avec exactement le nombre attendu, sans un identifiant en double, et que l'union
  atteint le total annoncé par Vinted, la liste est **complète** et fait foi (comme `dressingCompletFaitFoi`) ; sinon rien
  n'est écrit (la liste rangée reste : une lecture partielle ne cache jamais une annonce). Page relue autrement, doublon,
  total qui change ⇒ on repart de zéro ; adresse filtrée (`status=…`, recherche) ⇒ jamais assemblée. Le compte de l'onglet
  est relu juste avant d'écrire (garde de la capture). Règle pure : `assemblerPagesDressing`.
- `relaisPret` : par le relais, la série ne part que si la page **répond et se voit** (`canalEtat` de content.js dit
  maintenant `visible`) ; muette ⇒ **aucune requête** chez Vinted (`lecture_relais_muet`).
- Une page partielle de SON dressing arrivée par le relais ⇒ relecture demandée (`retourSurVinted` : 3 min, budget de
  lecture, file Vinted, compte de l'onglet). Chrome (monde MAIN) : inchangé.
- Compteurs publiés par appareil (`ext_appareil_{id}.diag`, préfixe `lecture_`) : `lecture_dressing_pages_*`
  (`range`, `ajoute`, `mouvant`, `doublon`, `total`), `lecture_relais_pret|muet|passu`, `lecture_dressing_echec_<statut>[_relais]`,
  `lecture_profil_echec[_relais]`, `lecture_dressing_relecture_demandee` — la prochaine mesure dira ce que fait SON Orion.
- Garde-fous inchangés : une requête à la fois, pause 403/429, budget de lecture, compte de l'onglet, profil = dressing du
  compte (jamais celui d'un autre membre). Aucune capacité nouvelle dans `EXT_CAPACITES` (l'app ne promet rien de plus).

**Preuves.** `scripts/audit-orion-annonces.cjs` (vrai `background.js` en Orion : `__vrmOrionCompat`, ni `scripting` ni
`alarms`) — 95 annonces inventées sur 5 pages de 20 dans le désordre ⇒ les 95 rangées, les 17 neuves comprises, la liste
d'avant entière avant la dernière page ; liste qui bouge, doublon, filtre ⇒ rien ; relais vivant ⇒ 95 rangées sur 2 pages ;
page gelée ou cachée ⇒ 0 requête ; relecture demandée sur Orion, rien sur Chrome. 19 verts ; **11 rouges sur `main` d'avant**
(`--src`) ; `--prouve` : 6/6 mutations rouges. Verts aussi : audit-moisson-dressing, audit-extension-navigateurs,
audit-enligne, audit-bilan-lecture, audit-garde-fous-capture, audit-extension-zip, orion-base-validee, orion-paquet.

**Pas vérifiable d'ici** : un vrai iPhone. Reste ouvert : pourquoi exactement le relais se taisait à 18:20 (gel de l'onglet,
le plus probable) — les compteurs ci-dessus le diront. Un dressing de plus de 3 000 articles ou 60 pages n'est pas assemblé.
**Geste de Julien** : installer 5.648.0 sur Orion (`VRM-Orion-dossier.zip`), ouvrir son dressing et le faire défiler
jusqu'en bas une fois.

## Ligne de la table §8 de CLAUDE.md déplacée le 14 déc. (telle quelle, CLAUDE.md sous 60 Ko)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `favorispilote` | `distFavorisPilote` | **5.560.0** (6 déc.) | Favoris pilotés depuis VRM : commande `favorisPilote` (pause, reprendre, arreter = les gestes de la fenêtre) ; l'envoi publié dans la présence (`favoris`) ; Messages → Favoris — `historique-favoris-messages.md` |

## Lignes de la table §8 de CLAUDE.md déplacées le 16 déc. (telles quelles, place pour `robotjournal`)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| `formetiers` | `tiersRecevoirForme` | **5.565.0** (7 déc., train #1675 ; codée en 5.486, jamais servie) | achats d'un autre outil Vinted : la FORME de ses pages apprise en passant, éteint par défaut, droits facultatifs — `2026-12-03-train-extension.md` |
| `repubrequetes` | `vintedPageRepub` | **5.576.0** (7 déc. ; 5.571 jamais servie) | republier comme Vintex par les requêtes de la page (liste blanche `ECRITURES_REPUB`), formulaire en réserve ; menu : Publier les brouillons, Sauvegarder dans le cloud — `2026-12-07-republier-vintex.md` |
| `modifannonce` | `modifEnPlacePage` | **5.575.0** (7 déc.) | « Éditer les annonces » (Annonces → Modifier les articles) : titre, description, prix, taille (grille servie par Vinted, `vinted_tailles_{cat}`), Champ/Action/« Appliquer à tout » ; une commande `modifier` par annonce, au nom de SON compte — `2026-12-07-modifier-annonce-vintex.md` |

## 16 déc. 2026 — « Valider » refusé ou sans réponse : la paire reste finissable (ext. 5.666)

Défaut trouvé par une vérification indépendante de la 5.664 (`reprendreRepub`, branche « valider ») : quand la suppression de
l'ancienne échouait pendant SA validation, la paire restait coincée — `envoi` jamais effacé au refus (403/429), SA validation
(`publier`) jamais gardée au « peut-être » (5xx, pas de réponse). L'app proposait encore « Valider », l'extension refusait ;
au 5xx l'ancienne pouvait être partie sans que le brouillon parte. Corrigé :
- refus (403/429) : `envoi: null` — l'ancienne est toujours en ligne, le brouillon attend SA prochaine validation ;
- « peut-être » (5xx, rien) : SA validation gardée (`publier: true, attente: false`) ⇒ le geste dit est « Reprendre », qui RELIT
  l'ancienne : partie (404) ⇒ le brouillon en ligne ; toujours là ⇒ retirée d'abord, PUIS le brouillon ; relecture sans
  réponse ⇒ rien ne part, la raison est dite. Jamais deux annonces en ligne pour une paire, jamais zéro.
- l'app (`src/agir/BrouillonsAValider.jsx`) : un geste en vol (`envoi`) n'est plus « à valider » — la même règle que `etatRepub`.
Preuve : `scripts/audit-repub-valider-refus.cjs` (10/10 ; 9 rouges sur `main` à a686f1e073 ; trois mutations attrapées).

## 16 déc. 2026 — Republier à la main : les photos arrivent VRAIMENT dans Photos (iPhone), et le suivi (branche `claude/republier-galerie-16dec`)

Julien : « La republication à la main ne marche pas, ça n'envoie pas les photos dans la galerie […] l'animation, le suivi de la
publication n'est pas top. » Aucune extension touchée (rien à installer).

**Reproduit d'abord** (banc `scripts/bancs/republier-main-galerie.cjs`, WebKit = moteur de Safari, 390 tactile ; le partage
y est servi comme iOS : permis seulement ~1 s après un VRAI toucher et consommé, refusé au-delà de `__iosMax` fichiers,
et « pas enregistrable » quand un titre ou un texte accompagne les images). Sur origin/main : 11 rouges.
1. **La cause principale** : chaque partage portait `title: 'N°127'` avec les fichiers. Sur iPhone, une feuille de partage
   dont les éléments ne sont pas TOUS des images n'offre pas « Enregistrer N images » (comportement d'iOS rapporté de
   longue date ; modélisé dans le banc) ⇒ il touchait « Enregistrer », la feuille s'ouvrait, et rien ne pouvait aller dans
   Photos. Désormais `navigator.share({ files })` seulement (`partagerVersPhotos`) ; le N° est dans le nom de chaque fichier.
2. **L'envoi « tout seul »** (`envoyerAuto`) ne peut presque jamais passer sur iPhone : la préparation (filigrane + relecture)
   dure plus que l'activation du toucher. Hors geste, VRM n'essaie plus un partage voué au refus : la tête du bloc dit
   « 6 photos prêtes · Touche « Enregistrer dans Photos » » (`auto: 'pret'`) — UN toucher, annoncé, jamais un second caché.
3. **Refusé dans SON toucher** (trop de fichiers pour CE téléphone, NotAllowedError sans raison) : avant, au-delà de 10 seulement,
   sinon « touche de nouveau » qui renvoyait le même paquet sans fin. Maintenant `issuePartage(e, dansGeste)` : dans le geste,
   un refus = le paquet ⇒ la moitié au toucher suivant (`lotApresRefus` : 20 → 10 → 5 → 3 → 2 → 1), dit (« Ton téléphone en
   prend 3 à la fois : touche encore »), le bouton dit « Enregistrer les photos 1 à 3 » puis « 4 à 6 ». Refusé même à 1 :
   « Télécharger plutôt ».
4. **Une photo dont le filigrane ne se relit pas** : avant, plein éteint (« Préparer les 6 photos ») et « enregistrement bloqué ».
   Maintenant la tête dit LAQUELLE (« Photo 3 : filigrane pas relu », son numéro sur la miniature), le plein devient
   « Enregistrer sans la photo 3 » (SON toucher, les 5 vérifiées seulement — la ratée n'est jamais enregistrée) et
   « Réessayer » refait tout. Le filigrane reste obligatoire (§3) : aucune photo sans marque relue ne part.
5. **Le suivi** : la tête du bloc Photos dit l'état d'envoi en une ligne (`data-rgm-galerie` : prep · pret · ouvert
   (« Choisis « Enregistrer 6 images » ») · lots · ferme · partage · telecharge · erreur · echec) ; chaque miniature passe à
   « Dans ta galerie » (coche posée l'une après l'autre) ; à l'étape Fini, `SuiviPublication` : Photos → Ancienne annonce →
   Nouvelle annonce → Relue par VRM, chacun sur SA preuve (`suiviPublication`, src/republierGuide.js) — « En attente de
   lecture de ta nouvelle annonce » seulement une fois Vinted ouvert, « Republiée, relue » seulement relue (désignée ≠ relue).
   Encre seulement (pas de vert = hausse, pas d'orange), un seul plein, mouvement réduit respecté.

Preuves : banc WebKit vert clair + sombre (g1 un toucher, g2 refus à 6, g3 photo ratée, G4 suivi) ; mutations sur le build
(titre remis ⇒ G1 rouge ; lot jamais plus petit ⇒ G2 rouge) ; `audit-republier-guide` A11–A12 exécutés + 3 mutations ;
`audit-republier-choix` G4/G7/G8. Ce qu'on ne sait pas : le nombre exact de fichiers qu'un iPhone accepte d'un coup (non
documenté) — d'où la moitié, dite, plutôt qu'un plafond deviné.

- **16 déc. · Republier à la main : photos dans Photos (iPhone)** : partage SANS titre (sinon pas d’« Enregistrer N images »), lots ½ si refus, « sans la photo 3 », suivi en 4 pas · `historique-vinted-extension.md` (fin) · banc WebKit `republier-main-galerie` · geste : aucun.

## 18 déc. — Kops et V-Tools lus par requêtes, plus aucun pilotage (ext. 5.702.0)
Récit : `docs/passation/2026-12-18-kops-requetes.md` (droit absent ⇒ rien sur kops.gg ; carte sur l’icône ; parcours retiré ; pages suivantes par la même requête ; conversations par compte ; achats sous LEUR compte).

## 19 déc. 2026 — « L'extension capte tout » (ext. 5.710.0, `dressingbout`, branche `claude/annonces-toutes-19dec`)

Julien : « Pourquoi est-ce que l'extension ne capte pas toutes mes annonces ? » puis « C'est sur Orion » et « je veux juste
que l'extension capte tout, je sais pas pourquoi tu as limité » (sa décision : un dressing se lit jusqu'au bout).

**Mesuré (lecture seule, scalaires, comptes anonymes)** — 22 lignes `harvest_*_listings` : toutes celles qui existent sont
COMPLÈTES (`nItems` = `total_entries`), mais beaucoup sont vieilles (24 oct., 17-18 nov., 3 déc.). Le compte lu par l'iPhone
(Orion 5.703) : 129 articles (60 ouverts) lus le 17 déc. 12:27 ; le 18 et le 19, la moisson d'Orion tournait (relais prêt
2 fois par jour, profil, messages et transactions rangés le 19 à 08:57-08:58) mais le dressing n'était plus rangé, sans
`lecture_dressing_echec_*` ; le journal du robot d'Orion ne montrait ni « dressing » ni « commandes lues » (la série ne
finissait pas), et « Lecture sautée · annonces · assez lu cette heure » sur les deux navigateurs. L'assemblage passif des
pages de 20 (5.648) n'avait démarré que 2 fois, jamais fini. Une annonce mise en ligne après la dernière lecture connectée
n'entre jamais (la lecture publique n'ajoute rien, `<enligne-regle>`), et après 24 h tout le compte passe « à confirmer ».

**Causes** : (1) par le relais (Orion), le dressing n'était rangé qu'à la FIN de la série entière (ventes, achats jusqu'à
10 pages chacun, boîte, porte-monnaie) — le fond d'Orion (`persistent:false`) ou l'onglet gelé par iOS ne la laisse pas
finir : rien n'était rangé ; (2) la relecture publique des autres comptes demandait le budget de lecture (20/h, sous la
réserve de l'argent et des colis) à CHAQUE page et à la page 1 relue : un dressing de plusieurs pages était coupé au
milieu ; (3) 10 pages au plus (960 articles) dans la moisson et la lecture publique.

**Fait** : `dressingParLaPage` (relais seulement) lit profil + dressing seuls d'abord et les range aussitôt, la série
d'après ne relit pas le dressing ; la lecture publique ne demande le budget qu'avant la 1re page ; 60 pages au plus
(au-delà : pas complète, rien ne fait foi) ; pauses au hasard entre deux pages. Inchangé : une requête à la fois, arrêt
au 403/429 (`frein`, pause), compte de l'onglet relu avant d'écrire, profil rendu = profil connu, 50 actions/h, prudence,
captcha. `audit-enligne` B1 suit la décision (une lecture par dressing).

**Suite (même jour, 5.710.0 ; 5.707 jamais servie)**, après la simulation de l'extension d'une autre session (#2278,
5.709) : (4) le plafond de 960 articles venait aussi de `MAX_PAGES` (moisson, lecture d'abord), `ENLIGNE_MAX_PAGES`,
`fetchAllWardrobe` (10) et l'import (12 pages, puis « partiel ») — tous ôtés : jusqu'à `total_pages`, 1000 pages =
garde-fou seulement, l'import = UNE place pour tout le dressing ; (5) une page vue en passant (défilement, ou nos propres
pages captées par `inject.js`) réécrivait la ligne parce que `listePlusRiche` ne comparait que des NOMBRES (page 7 de 96
contre 90 rangées) et prévenait l'app à chaque page : une page qui se dit partielle ne remplace plus JAMAIS un dressing
rangé (`ignore_partiel_sur_dressing`), et pendant une série lue dans la page rien ne s'écrit ni ne prévient
(`serieDansLaPageEnCours`, variable du module bornée à 15 min : le fond mort, la garde tombe) ; (6) le retour sur Vinted
attendait le budget de 20 lectures/h après un fond tué : `gardeRelectureDressing` (anti-robot, pause 403/429, compte de
l'onglet, prudence ; 3 min entre deux et 4 moissons/h restent). `audit-orion-mini` T5 ôte la seule ligne
`actions_compte_` que le décompte de CETTE lecture écrivait. `audit-dressing-jusqu-au-bout` : 114 contrôles, 10 sections
(passif, pendant, relecture sans budget, import 15 pages, cookie 15 pages), 9/9 mutations rouges. Geste de Julien :
installer 5.710.0 sur Orion (`VRM-Orion-dossier.zip`), ouvrir vinted.fr sur chaque compte une fois.

### Ligne de la table §8 de CLAUDE.md déplacée le 22 déc. (telle quelle, train app 5, taille < 60 000 octets)
| `bilanlecture` | `poserBilanLecture` | **5.584.0** (8 déc.) | « Ajouté à VRM » après chaque lecture (Kops, V-tools, vinted.fr) : chiffres de l'écriture, « pas su » = —, anomalies ; rangées lues animées sur la page — `2026-12-08-bilan-lecture.md` |
### Rangées de §8 (déplacées telles quelles de CLAUDE.md le 22 déc. 2026, train ext 11)
| `bilanlecture` | `poserBilanLecture` | **5.584.0** (8 déc.) | « Ajouté à VRM » après chaque lecture (Kops, V-tools, vinted.fr) : chiffres de l'écriture, « pas su » = —, anomalies ; rangées lues animées sur la page — `2026-12-08-bilan-lecture.md` |
| `vcveille` | `veilleVentesVc` | **5.590.0** (9 déc.) | toute page Vestiaire : ventes relues par les adresses que la page a demandées, puis la frise (bordereau) des ventes en cours ; budget de lecture, 20 min — `2026-12-09-vestiaire-vente.md` |
| `robotlu` `vcfavmessages` | `robotLu` · `envoyerVcFav` | **5.627.0** (12 déc.) | robot « Lu, dans VRM : 12 annonces (+2), 3 j’aime (+—) » après chaque écriture ACCEPTÉE (nombres, « pas su » = —, défaut « tout ») ; favoris Vestiaire : refus 400 dit par étape + geste, pseudos locaux — `2026-12-12-ext-vc-favoris-robot.md` |
| `accueiletat` `captevol` `bilanlecture` | `accueilEtat` · `vrm-capte.js` · `bilanLecture` | **5.594.0** (10 déc.) | Accueil en un coup d'œil + « Ici, je peux » (`vrm-accueil.js`) ; robot des pages ; « Ajouté à VRM » ; iPhone (paquet Orion) en lecture, les séries depuis l'ordinateur — `2026-12-10-extension-magnifique.md` |


## Ligne de la table §8 déplacée le 22 déc.

| `obsrecettes` | `comparerRecettes` | **5.650.0** | « recette conforme ✓ / différente : champ X » sous chaque observation |

### Ligne de la table `EXT_CAPACITES` (CLAUDE.md §8) déplacée telle quelle le 22 déc. soir
| `robotjournal` | `robotEtat` | **5.670.0** (16 déc.) | le robot dit ce qu'il fait (« Maintenant »), « Pourquoi ? » (chiffres, 20 derniers faits avec l'heure), les arrêts dits une fois ; l'app : « Maintenant » en tête de Mes comptes (`data.robot` de la présence) — `2026-12-16-robot-infos.md` |


## Liste des capacités déplacées de §8, 23 déc. (la rangée « … » de CLAUDE.md §8, telle quelle)

| capacité | fonction de l'extension | arrivée en | ce que l'app promet |
|---|---|---|---|
| … | … | … | `robotjournal` (5.670), `obsrecettes` (5.650), `bilanlecture` (5.584), `vcveille` (5.590), `robotlu` `vcfavmessages` (5.627) et `accueiletat` `captevol` (5.594), déplacées le 22 déc., puis `formetiers` (5.565), `repubrequetes` (5.576), `modifannonce` (5.575), déplacées le 16 déc., puis `averifierseul` (5.552), `compterestreint` (5.553) et `travailtenu` (5.559), déplacées le 14 déc., puis `lirecloche` `repubmain` `marquecle` `marqueaccord` `favorispage` (5.476–5.490) `vcfavmessages` (5.562), déplacées le 11 déc., `contreoffrepage` `lbccontreoffre` `vccontreoffre` (5.472), `codepage` (5.495), `aussifile` (5.472), `lbcaccepteroffre` (5.466), `serveur` (5.470), `marquelue` (5.469), `fichevc` `supprimervinted` (5.471), `verroupartage` (5.468), `connexionpanneau` (5.460), `favorislienapp` `favoriscommande` (5.440.1), `reperage` à `fenetrefavoris` (5.440), `vcmoderation` (5.439), `santenote` à `demasquee` (5.438) et `prixminipublier` à `nuitaussi` (5.437), déplacées le 8 déc., puis `adistance` à `retoursautres` (5.436) et `filevisible` à `apprisclic` (5.433), déplacées le 7 déc., puis `gardeprix` à `depotprepare` (5.429–5.432, déplacées le 5 déc.), `relances` `triconversations` (5.425, déplacées le 1er déc.), `publieraussi` `modifavantapres` `pushcapte` `repubprogramme` (déplacées le 30 nov.), puis les capacités de la 5.45 à la `lbcfiche` (12 nov.), puis `confirmer` à `favorisliste` (13 nov.), puis `favoris` à `favorisperso`, `vcsession` à `vcfiche`, `favorisauto` à `republierquestion` et `lbcfil` à `avis` (14 nov.), puis `ventesfusion` à `cartesansonglet` (5.323–5.329), `comptepush`, `cartecode`, `cartecadre`, `numerodescription`, `lbcclair`, puis `baisseprix` à `repubdepart` (5.336–5.372) et `relevemois` à `memephotosure` (5.378–5.393), déplacées le 19 nov., puis `suivinumero` à `popupcapte` (5.372–5.377) et `salutation` à `vccategorie` (5.398–5.399), déplacées le 20 nov., puis `panneautelephone`, `toutinterface` et `lbcinterface` (5.413–5.416), déplacées le 28 nov., puis `fichepublier` `empreinteebay` (5.400), `suivisliste` (5.403), `actionplein` à `repubreprise` (5.406–5.408), `favorisliste2` (5.407), `comptebloque` à `etatici` (5.409), déplacées le 21 nov., puis `prixattente` `baisseregle` `masquerailleurs` (5.409), `panneaucomplet` à `baissevc` (5.410.0), `panneaureste` `imprimerpanneau` (5.410.2), `repubformulaire` à `favfiltres` (5.410.3–5.410.4), déplacées le 22 nov., puis `favorisenvoi9` `commandeslot` (5.419) et `favorisperso2` (5.417), puis `reponsesrapides` à `agentvrm` (5.421) et `bordereauxunpdf` à `ventesfavoris` (5.420), déplacées le 30 nov., puis `retirerpartout` (5.426) et `alertemasquee` `courbeannonce` `endirect` (5.428), déplacées le 2 déc. : déplacées telles quelles dans `docs/passation/historique-vinted-extension.md` — `EXT_CAPACITES` reste la vérité ; `vcecrireui`, `relaisprevu` (23 nov.) |

### §8 de CLAUDE.md déplacé au train app 7 (24 déc.) — tel quel
⚠️⚠️ **5 déc. (Julien : « fais comme Vintex ») : les messages aux favoris repartent par les REQUÊTES DE LA PAGE vinted.fr (5.549.0, le chemin 5.455–5.475 remis par défaut ; liste blanche de 3 écritures `ECRITURES_FAVORI`, jeton de la page sinon rien ne part, « envoyé » seulement relu ; les clics restent en réserve `vrmFavorisChemin='interface'`) — remplace « aucune requête » de `favorispage` pour les favoris seulement ; banc `audit-favoris-requetes-vintex`.**
⚠️⚠️ **7 déc. (Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ») : MODIFIER une annonce part par les REQUÊTES DE LA PAGE vinted.fr comme Vintex** (lu → attributs → relu → PUT en place → relu, délais au hasard ; liste blanche de 2 écritures `ECRITURES_MODIF`, corps bâti sur l'annonce relue, seuls SES champs changés ; formulaire en réserve `vrmModifChemin='interface'`) — remplace `toutinterface` pour ce geste seul ; ni coffre ni question de la garde de prix ; jamais supprimer ni créer ; `audit-modifier-annonce-vintex`.


### Lignes du §9 de CLAUDE.md déplacées telles quelles le 24 déc. (train ext 18)

- **23 déc. · Ext. 5.793 : Leboncoin et Vestiaire en accès FACULTATIFS** (`lbcvcoptionnel`, accès gardé à la mise à jour) · `2026-12-23-lbcvc-optionnel.md` · geste : aucun.
- **23 déc. · Arrêt fantôme (ext. 5.794 `arretvisible`) : « Tout arrêter » d'un vieux navigateur muet bloquait les favoris sans rien dire ⇒ arrêt VU partout (jour, appareil, muet, ancien), jamais levé seul, Reprendre gagne pour tous ; il arrête les gestes, pas les lectures ; boîte `api.vinted.fr/messaging/main/inbox` dans la table ; sonde sans my_orders, nomme l'arrêt** · `2026-12-23-arret-fantome.md` · geste : extension 5.794, puis rallumer « Gestes automatiques ».

Ligne du §8 de CLAUDE.md déplacée telle quelle le 24 déc. :

| `robotjournal` | `robotEtat` | **5.670.0** (16 déc.) | le robot dit ce qu'il fait (« Maintenant »), « Pourquoi ? » (chiffres, 20 derniers faits avec l'heure), les arrêts dits une fois ; l'app : « Maintenant » en tête de Mes comptes (`data.robot` de la présence) — `2026-12-16-robot-infos.md` |
| `accordjetons` | `accordJetons` | **5.706.0** (19 déc.) | aucun jeton Vinted ne part sans SON accord (carte du logo, fenêtre de l'extension) ; « non » ⇒ jetons à null |

### 24 déc. — Extension 5.801.0 : réunion de la 5.799.0 (train app 7) et de la 5.800.0 (train ext 18, main)
Le train app 7 servait la 5.799.0 (lignée 5.791–5.799 : `sansprixmini`, `prixreference`, `fluxlegers`, règle générale de prix au
lieu de « achat + 10 % ») ; main a reçu la 5.800.0 (#2419, construite sur la 5.790). Aucune des deux ne contenait l'autre : la
fusion de main dans le train réunit les deux dossiers par un vrai merge à trois (base 8ea1d7d31b). Seuls conflits : les numéros
de version (`CODE_VERSION`, `CAPTEUR_VERSION`, `relaisVersion`, manifeste) et une ligne de l'atelier (la règle générale de prix
`REGLE_PRIX_CLE` du train app 7 + `atelierDireFin` de la 5.800.0, gardés tous les deux). Version portée à **5.801.0** (deux contenus,
deux numéros) ; `EXT_CAPACITES` : les capacités de la 5.799.0 absentes de la 5.800.0 publiée passent au seuil 5.801.0 ; paquets
refaits par `node scripts/zip-extension.cjs`. Geste de Julien : installer la 5.801.0 (remplacer le dossier, ⟳ dans chaque Chrome).
### Ligne « … » de §8 déplacée telle quelle (24 déc., fusion train app 6 / main)
| … | … | … | `accordjetons` (5.706), `robotjournal` (5.670), `obsrecettes` (5.650), `bilanlecture` (5.584), `vcveille` (5.590), `robotlu` `vcfavmessages` (5.627) et `accueiletat` `captevol` (5.594), déplacées le 22 déc., puis `formetiers` (5.565), `repubrequetes` (5.576), `modifannonce` (5.575), déplacées le 16 déc., puis `averifierseul` (5.552), `compterestreint` (5.553) et `travailtenu` (5.559), déplacées le 14 déc., puis `lirecloche` `repubmain` `marquecle` `marqueaccord` `favorispage` (5.476–5.490) `vcfavmessages` (5.562), déplacées le 11 déc., `contreoffrepage` `lbccontreoffre` `vccontreoffre` (5.472), `codepage` (5.495), `aussifile` (5.472), `lbcaccepteroffre` (5.466), `serveur` (5.470), `marquelue` (5.469), `fichevc` `supprimervinted` (5.471), `verroupartage` (5.468), `connexionpanneau` (5.460), `favorislienapp` `favoriscommande` (5.440.1), `reperage` à `fenetrefavoris` (5.440), `vcmoderation` (5.439), `santenote` à `demasquee` (5.438) et `prixminipublier` à `nuitaussi` (5.437), déplacées le 8 déc., puis `adistance` à `retoursautres` (5.436) et `filevisible` à `apprisclic` (5.433), déplacées le 7 déc., puis `gardeprix` à `depotprepare` (5.429–5.432, déplacées le 5 déc.), `relances` `triconversations` (5.425, déplacées le 1er déc.), `publieraussi` `modifavantapres` `pushcapte` `repubprogramme` (déplacées le 30 nov.), puis les capacités de la 5.45 à la `lbcfiche` (12 nov.), puis `confirmer` à `favorisliste` (13 nov.), puis `favoris` à `favorisperso`, `vcsession` à `vcfiche`, `favorisauto` à `republierquestion` et `lbcfil` à `avis` (14 nov.), puis `ventesfusion` à `cartesansonglet` (5.323–5.329), `comptepush`, `cartecode`, `cartecadre`, `numerodescription`, `lbcclair`, puis `baisseprix` à `repubdepart` (5.336–5.372) et `relevemois` à `memephotosure` (5.378–5.393), déplacées le 19 nov., puis `suivinumero` à `popupcapte` (5.372–5.377) et `salutation` à `vccategorie` (5.398–5.399), déplacées le 20 nov., puis `panneautelephone`, `toutinterface` et `lbcinterface` (5.413–5.416), déplacées le 28 nov., puis `fichepublier` `empreinteebay` (5.400), `suivisliste` (5.403), `actionplein` à `repubreprise` (5.406–5.408), `favorisliste2` (5.407), `comptebloque` à `etatici` (5.409), déplacées le 21 nov., puis `prixattente` `baisseregle` `masquerailleurs` (5.409), `panneaucomplet` à `baissevc` (5.410.0), `panneaureste` `imprimerpanneau` (5.410.2), `repubformulaire` à `favfiltres` (5.410.3–5.410.4), déplacées le 22 nov., puis `favorisenvoi9` `commandeslot` (5.419) et `favorisperso2` (5.417), puis `reponsesrapides` à `agentvrm` (5.421) et `bordereauxunpdf` à `ventesfavoris` (5.420), déplacées le 30 nov., puis `retirerpartout` (5.426) et `alertemasquee` `courbeannonce` `endirect` (5.428), déplacées le 2 déc. : déplacées telles quelles dans `docs/passation/historique-vinted-extension.md` — `EXT_CAPACITES` reste la vérité ; `vcecrireui`, `relaisprevu` (23 nov.) |


## 27 déc. (v18, lot « panneau ») — la lenteur d'abord, puis la vraie raison
Preuves : `scripts/audit-v18-panneau.cjs` (exécuté dans Chromium et dans le vm du fond ; rouge sur le code d'avant, `--prouve`).
- **Dressing** (`vinted-infos.js`, `vrm-dressing.js`) : la grille était relue pour CHAQUE lien, toutes les 1,2 s. Un seul passage maintenant
  (chaque ancêtre porte son annonce, ou « mêlé »). Mesuré ici à 600 annonces : 158 ms par tour avant, 11,5 ms après. Onglet masqué ⇒ rien.
- **N° sur les pages** : seuls les N° inconnus sont redemandés, onglet regardé seulement. Le fond garde l'index vente → annonce 15 min
  (`chrome.storage.session`), une lecture partagée, jeté quand une vente est rangée ici.
- **Panneau** (`vrm-badge.js`) : fermé ⇒ il n'est pas recomposé (`signeCarte`, `carteARefaire`) ; masqué ⇒ ni demande ni dessin ; les captures
  se regroupent (`rafraichirBientot`). Une liste qui ne répond pas se retente dans 8 s (avant : une boucle sans fin, ~60 dessins par seconde).
- **Dit la vraie raison** : plafond de 4 lectures par heure avec l'heure de reprise, 403 sans « celui qui ne paie pas », « demain », recalcul raté.
- **Autre compte VRM dans le même Chrome** : `vrmReglagesExtProprio` ; les réglages du premier ne partent plus chez le second.
- **Pilotage** : `etatMiseAJour` applique `cibleExtension` (recopiée par `recopier-gardes-extension.cjs`) : plus de boucle avec un retour de version.
- **Poids injecté (4 Mo) laissé** : mesuré, ~110 ms par chargement de page dont vrm-badge 47 et vrm-ui 22 ; les modules qu'on peut différer sans
  refonte (Gestion, Mails) ne pèsent que ~10 ms. Le vrai gain = couper vrm-badge en deux (logo / panneau) et une langue par fichier : un chantier à part.
- **Le panneau s'ouvre toujours** (photo de Julien : « Vérification… » sans fin, base saturée). Cause : `etatSite` attendait une dizaine de lectures
  de la base l'une après l'autre, et le toucher attendait la réponse. Maintenant : `panneauGarde` (le dernier état et les dernières listes de CE
  compte, dans `vrmPanneauGarde`, sans réseau), sinon un état minimal local, sinon le grand panneau en squelette ; `etatSite` a 5 s en tout ;
  3 s sans réponse ⇒ « VRM ne répond pas · Relancer ». Une réponse incomplète n'efface pas la dernière connue ; les gestes restent jugés par le fond.
- **« À regarder »** (`vrm-taches.js`) : se pose là où il ne cache aucun bouton, se range en pastille après 8 s, se déplace (`vrmTachesPos`).
  Message prouvé non parti : `vrmMessagesRejeu` garde son texte 24 h, « Réessayer » retire la ligne AVANT d'envoyer (jamais deux fois) ; un
  message « incertain » n'y entre jamais.
- **Robot** : « Rien en cours », « 1 message n'est pas parti · Voir » ; « pas su » ne s'affiche plus dans sa fiche.

## 28 déc. — L'extension ne bouge plus (v18-stable)

Julien : « elle bouge sans cesse, les boutons sont pas fixes » ; « quand j'appuie dessus, ils se déplacent ».
Mesuré sur le panneau réel (banc `scripts/bancs/extension-stable.cjs`, données inventées, 15 écrans, 1512 et 390 px,
clair et sombre) sur le code d'avant : à chaque relecture des données (rien de changé), 875 à 3 108 éléments
RECRÉÉS par écran (`poserHtml` faisait `replaceChildren`) ; chaque appui faisait rétrécir le bouton (`scale(.97)`,
6,3 px) ; Messages au téléphone sautait de 54 px en y arrivant ; un appui tenu pendant une relecture se perdait.
- `poserHtml` (bloc `<rendu-garde-regle>`, vrm-badge.js) RÉCONCILIE l'arbre : un élément reconnu par son identité
  (`id`, `data-annonce`, `data-vente`, `data-conv`, `data-onglet-b`…, liste `CLES_RENDU`) ou par sa place est GARDÉ,
  seuls ses attributs et textes changent ; ses écouteurs posés par le rendu précédent sont retirés avant que `lier`
  les repose (le nombre ne monte pas). Le corps de page porte `data-corps-page` : changer de page le remplace.
  La fenêtre (popup.js) fait de même. Diagnostic : `globalThis.__vrmRenduRemplace = true` revient à l'ancien rendu.
- Appui : plus aucun `transform` sur `:active`/`:hover` (assombri à la place) dans vrm-badge, vrm-ui, vrm-capte, vrm-accueil.
- Places fixes : chiffres à chasse fixe ; « Mis à jour … » à largeur réservée ; barre de défilement réservée
  (`scrollbar-gutter`) ; en-tête du téléphone : « × » toujours en haut à droite, titre et compte sur la 1re ligne ;
  la place de la pastille « • » réservée sur chaque filtre ; une ligne de filtres ne défile que si le choisi est caché ;
  onglets d'Annonces : « — » tant que le nombre n'est pas lu, Cloud à la même marge qu'Annonces.
- Le banc échoue sur le code d'avant et sous `MUTATION=recree` (rendu forcé en remplacement).


## 28 déc. — Republier quand la session de la page Vinted a expiré (`<relecture-annonce-regle>`, extension 5.818)

Julien (5.817, Chrome, onglet vinted.fr, Vintex installé aussi) : six republications finies sur « la republication n'a pas
abouti, le site a refusé », l'écran disant « VRM ne connaît pas la description de cette annonce […] Ouvre-la sur Vinted →
« Modifier » → « Enregistrer » une fois ». Mesures (lecture seule) : aucun coffre ni trace de republication écrits ce soir-là
(l'arrêt est AVANT le coffre, rien n'est parti chez Vinted) ; l'Observateur montre la session de la page renouvelée par Vinted
lui-même à 21:40:17 (`/session-refresh` puis `POST /web/api/auth/refresh` 200), après les essais ; le rapport du 28 déc. au
matin avait 145 renouvellements en 400 (session morte). Vintex relit l'annonce (`GET /api/v2/item_upload/items/{id}`) et
republie avec ce que Vinted rend ; il n'a pas eu de session expirée dans les rapports.
Cause : la copie rangée n'avait pas la description, VRM relisait l'annonce chez Vinted (comme Vintex), la lecture répondait 401
(session de la page expirée, renouvellement raté) et la raison était PERDUE : l'arrêt accusait la description, demandait un
geste à la main (§2.10), et son code (`description-absente`) tombait dans « le site a refusé » (`causeRetour`, défaut).
Correction : `apprendreRecetteVinted` rend SON code (garde, `onglet-vinted`, `session-vinted` sur 401, `lecture-annonce`) ;
`arretRelectureAnnonce` dit la vraie raison (« Session Vinted expirée : … Recharge l'onglet vinted.fr … Rien n'a été touché. ») ;
la description lue reste même si le reste de la forme est inconnu ; `vintedPageRepub` refait UNE fois une écriture en 401 après
le renouvellement par la page (comme les favoris, 5.817) ; resté 401 : attributs/photo/brouillon ⇒ rien supprimé, suppression
⇒ l'ancienne reste en ligne, le brouillon attend, mise en ligne ⇒ « à reprendre » — jamais retenu comme refus de Vinted ;
`causeRetour` : `session-vinted` ⇒ « Session Vinted expirée : recharge vinted.fr, puis relance. », `description-absente` ⇒
« Vinted exige une description (5 caractères au moins). ». Le plafond de l'heure : une favori préparée ne prend pas de place
(réservée au geste, rendue pour ce qui n'est pas parti, `finally` de l'envoi) ; un refus du plafond dit « Limite de l'heure
atteinte » + l'heure de reprise et l'atelier attend seul. Défauts et gardes inchangés.
Banc : `scripts/audit-repub-session-vintex.cjs` (vrai `background.js`) — 19 verts, 9 rouges sur le code d'avant (dont le
message exact vu par Julien), 7 mutations mordent.
## 28 déc. 2026 — « Lu avant d'agir » (`<lu-avant-d-agir-regle>`, lot chasse)

Julien, après 6 republications refusées par « VRM ne connaît pas la description… Ouvre-la sur Vinted, enregistre une fois » :
« des erreurs comme ça, c'est pas possible, on ne peut pas en avoir d'autres ». Règle : ce que la copie de VRM n'a pas se LIT
chez Vinted (une requête, sur son clic, budget de lecture et onglet du compte) juste avant le geste ; la lecture impossible
⇒ rien ne part et la raison est celle de VRM (sa garde) ou de Vinted (sa réponse), jamais un geste à faire à la main.

- `publierBrouillon` : contenu inconnu (`brouillon-inconnu`), absent du dressing gardé (`pas-dans-dressing`), titre/prix/
  description/photos manquants : le brouillon est lu UNE fois (`item_upload/items/{id}`, `lireB`), sa lecture sert partout
  ensuite (aucune seconde lecture comptée) ; `is_draft` et `user_id` lus jugent ; titre et prix lus gagnent (`poserTitrePrixLus`).
  `audit-recreer` §N (8 rouges sur l'avant, 2 sous mutation).
- `creerVintedFiche` : arbre des catégories inconnu ⇒ `lireCatalogueVintedIci` (`GET /api/v2/item_upload/catalogs`, rangé par
  `storeVintedCatalogue`). `audit-catalogue-vinted` E7 (rouge sur l'avant et sous mutation).
- `baisserPrixVinted` : pas de coffre ⇒ sauvegardé depuis l'annonce LUE pour le prix (`archiverAnnonce`) ; non exigé par les
  requêtes de la page (comme « Modifier »), exigé par le formulaire de réserve. `audit-baisse-prix` A7 + mutation
  `coffre_exige_sans_lecture`.
- Laissé au lot `repub` (même classe, son terrain) : `recreerVinted` / `apprendreRecetteVinted` — la description lue est JETÉE
  quand la recette est « incomplète » (pas de `package_size_id`…), et la raison d'une lecture bloquée par la garde de VRM est
  ignorée ; le message dit alors « VRM ne connaît pas… Vinted refuse… ouvre-la sur Vinted ».

## 29 déc. · Republier : « photo 12 (0) », une seule vérité par arrêt (`<photo-repub-regle>`, branche claude/v18-repubphoto-29dec)
- Photo de Julien (20:04, extension 5.818.2) : série de 6, pause « Vinted vérifie » sur N°284 (republiée 19:56, en ligne), reprise, puis N°269 arrêté sur « Vinted n'a pas accepté la photo 12 (0) », « Arrêtée avant de commencer » et le pop-up « Le site n'a pas répondu ».
- Mesuré (lecture seule) : le coffre de N°269 (20:02:04) porte 12 photos, 12 clés distinctes, aucune vide ; l'ancienne relue à 20:04 intacte (12 photos, 200). Le « (0) » est le statut 0 de `vintedPageRepub` : AUCUNE réponse lue de la page (délai de 60 s, page qui change, réseau) — pas un refus. L'arrêt n'avait pas de code : la série l'a rangé `sans-reponse` (pop-up « le site n'a pas répondu ») et le panneau écrivait « avant de commencer » pour une sauvegarde faite.
- Corrigé : une photo sans réponse est renvoyée UNE fois (une photo sans brouillon ne crée rien) ; la photo lue a un second essai et n'est jamais vide ; codes `photo-sans-reponse` / `photo-refusee` / `photo-illisible` (pop-up, phrase et étiquette « Arrêtée à l'envoi des photos » viennent du même arrêt) ; les liens de photos relus chez Vinted (GET) gagnent sur ceux rangés avant une pause (même clé). L'en-tête de la série dit « Republication · 5/6 articles terminés » (la pastille « Tâches » compte les gestes de la file).
- « Dernier envoi refusé : voir ci-dessous » sur N°284 = l'envoi des LECTURES vers la base VRM, jamais la republication : devenu « Lecture pas rangée dans VRM ». La republication de N°284 était réussie (journal `republiee` 10953786883 → 11363188487).
- N°284 reporté sur la nouvelle annonce à 20:22 (`relie.par: reprise`, `poseParServeur`) : la règle de reprise (`repriseNumerosRecreation`) passe AVANT toute attente ; elle attend seulement une lecture complète du dressing qui voit la nouvelle et plus l'ancienne. Le panneau, lui, montre désormais le N° de l'ancienne tout de suite (un nom rangé vide n'efface plus le titre lu, `fusionNom6`).
- Preuves : `scripts/audit-repub-photo-reprise.cjs` (P1-P5, rouge sur main 2/10, `--prouve` 4 mutations), `scripts/bancs/republier-photo-serie.cjs` (S1-S3, 390/1512, rouge sur main 15).

<!-- déplacé tel quel de CLAUDE.md §9 le 30 déc. (lancement), pour tenir sous 60 Ko -->
- **28 déc. · L'extension lit l'annonce (`lireannonce`, 5.818)** : couleur, photos, description relues par la page, jamais « ouvre-la sur Vinted » ; Vinted sans le champ ⇒ « Modifier les articles » · `audit-lire-annonce` · geste : aucun.

### 31 déc. · Republier : relu, durée, intervalle, pastille, en ligne seul, bloqués dits (branche `claude/v18-repub-relu-31dec`)
- **Brouillons relus** (`<repub-relu-regle>`, `relireRepubsAttente`) : à l'ouverture du panneau ou au retour sur l'onglet, chaque brouillon en attente de mise en ligne est relu par SON id (une lecture à la fois, budget de lecture, pause 403/429, compte de l'onglet) : publié à la main ⇒ « Publiée sur Vinted, à la main », rien n'est envoyé ; supprimé ⇒ « Brouillon supprimé sur Vinted » + « Relancer » ; lecture ratée ⇒ inchangé, « pas su ». Audit `audit-repub-relu.cjs`, banc `ext-repub-relu.cjs`.
- **Durée estimée** (`<repub-eta-regle>`, `etaRepub`, `atelierEstimer`) : « ≈ 1 h 20 · fini vers 14:05 · 8 aujourd'hui, 2 demain » (reste × écart + étapes mesurées + délai du dernier seulement, plafond 50/h ⇒ 15 republications/h, plafond du jour ; arrondi 5 min sous 1 h, 10 au-delà). Audit `audit-repub-eta.cjs`.
- **Intervalle en direct** (`<repub-intervalle-regle>`, `atelierIntervalle`) : pour les suivants ; prochain = dernier fini + nouvel écart (passé ⇒ 20–60 s au hasard) ; sous 2 min ⇒ confirmation ; garde-fous inchangés.
- **Délai de mise en ligne par défaut 2 min** (Julien : « 13 minutes c'est énorme ») au lieu de 15, tiré 80–120 % ; un 15 enregistré n'est migré que s'il n'a pas été posé à la main (`m`). Changement de décision : audits du délai mis à jour (ecart-garde E1, requetes-vintex Q4, panneau R5, lancement L2).
- **Pastille d'activité** (`vrm-pilule.js`, à la demande) à côté de la puce du compte : rien au repos ; « Republie 2/6 · ≈ 50 min », « Pause · reprend 12:48 », « Arrêté · 1/6 », favoris et gestes (`vrmActionEnCours`) ; son toucher ouvre un pop-up (l'action et ses étapes, les suivants, Intervalle + durée, Arrêter/Reprendre, « Voir le détail ») ; Échap / toucher dehors ferme. La grande carte de série sort de la liste (les puces par ligne restent). Banc `ext-pilule.cjs`.
- **En ligne seul** (`<repub-en-ligne-regle>`, audit #3) : le panneau n'envoie que les annonces en ligne (réservée, vendue, brouillon, masquée écartées et dites ; « revenue » permise) ; le fond refuse au dernier moment réservée et brouillon (écartée, la série continue) ; vendue/fermée suit `<ancienne-a-retirer-regle>` (aucune suppression). Audit `audit-repub-en-ligne.cjs`.
- **Bloqués dits en haut** (`<atelier-bloque-regle>`, audit #4) : « 2 articles à corriger : N° 43 — la taille » en tête, « Corriger » donne la main à SA question ; le bouton « Republier 1 · 2 à corriger » part sans eux ; plus de menu vide ; à 390 la liste avant les réglages ; pluriels sans « (s) ». Banc `repub-verifier.cjs` B1–B5.

## 31 déc. 2026 — « Limite d'actions de l'heure atteinte » après deux republications (`<limite-dite-regle>`, `<prudence-suppression-regle>`)

Julien (5.822.3, photo de la carte Republier : « Republication 1 sur 7 · Limite d'actions de l'heure atteinte sur ce compte. Reprend tout seul à 14:12 ») : « pas normal, j'ai deux articles qui ont été republiés dans cette heure ».

**Mesuré en base (lecture seule)** :
- le compte de la série a été **relié à VRM le 30 déc. à 19:27 UTC** (`vinted_accounts.created_at`), compte Vinted ancien (725 avis) dont la date de création n'est pas lue ⇒ **montée en douceur** (discrétion, point 7, validée le 12 nov.) : **10 actions/heure la 1re semaine**, réserve de ses clics 5 ⇒ **5 places pour l'automatique** ; une republication réserve 3 places (brouillon, suppression, mise en ligne) ⇒ **une seule republication automatique par heure** ; la 2ᵉ (3 + 3 > 5) attend la sortie de la 1re place de l'heure. La ligne `actions_compte_…` le publiait (`montee: 10`), la carte ne disait que « Limite de l'heure atteinte ». Ce n'est PAS la prudence ni les favoris (aucun favori, `so.favori` vide).
- sur un AUTRE compte, la prudence posée à 10:42 UTC par la 5.821.3 sur un **403 JSON « Accès refusé » (code 106) de `POST /api/v2/items/:n/delete`** (annonce déjà partie), sans défi : 20 actions/heure jusqu'au lendemain 10:42.
- Compté par republication (chemin `vintedPageRepub`) : **3 places** réservées d'un coup avant le 1er geste (attributs, photos, relectures non comptés ; la mise en ligne planifiée reprend sa place si elle a été rendue, jamais une 4ᵉ). Un message à un favori : 2 places (demande + message), 3 avec offre, les places non écrites rendues. Ces comptes sont des écritures réelles : rien changé.

**Fait (aucun plafond, défaut ni garde changé)** :
- `compterActionUn` rend `limite` sur un refus de l'heure : compte / plafond appliqué, places demandées, SON réglage, la réserve, LA cause qui fixe le chiffre (`montee`, `prudence`, `autres`, `sante`, `precieux`, sinon son réglage) et ce qui a pris les places (registre `vrmActionsSortes`, à côté du compteur, qui ne compte rien ; autres navigateurs = « autre navigateur »). Texte, carte (`limite.t`, rendue par le fond dans les 5 langues : rien de plus injecté dans les pages, budget A4) et journal du robot (`rj.e_plafond_lim*`, `rj.lc.*`, `rj.ls.*`, `RJ_RAISONS` `plafond-montee`…) : « Limite de l’heure : 3/5, ce geste en prend 3 (compte neuf pour VRM : 10/h cette semaine, 5 gardées pour tes clics) · 3 republication ».
- Un refus en prudence rend SON heure (`attendreMs`) : la série attend et repart (avant : sans heure, elle ne pouvait pas attendre).
- `prudenceSuppressionAncienne` : une prudence dont la SEULE cause est un 403 sans défi sur la suppression, noté par une version d'avant la relecture (< 5.822.3), jamais prolongée, aucun autre refus depuis, est levée (la jauge republiée). Tout autre cas : elle tient.
- Preuve : `scripts/audit-plafond-dit.cjs` (34 verts ; 18 rouges sur 159c299341 ; `--prouve` 7 mutations rouges).

**À décider par Julien** : la montée en douceur s'applique à un compte ANCIEN qu'il vient de relier à VRM (règle « relié à VRM depuis moins de 4 semaines »). La garder, ou ne l'appliquer qu'aux comptes Vinted récents / avec peu d'avis ? Rien n'est changé sans sa décision.

## 31 déc. 2026 — Les e-mails dans l'app seule (v18-mails-app)

Julien : « Je pense que les mails peuvent être dans l'app pour tout le monde et pas dans l'extension, ça sera plus simple. »
- **Retiré du panneau** : l'onglet « E-mails » (`vrm-mails.js`, `vrm-mails-regles.js`, `scripts/recopier-mails-extension.cjs`,
  banc `ext-mails`) ; `FICHIERS_PANNEAU` et `PRESENTS` (vrm-panneau-charge.js) ne les attendent plus ; un onglet rangé `emails`
  retombe sur l'Accueil (`MIGRE_ONGLET6`). Le fond ne garde que `mailsAdresse` (l'adresse VRM et le dernier e-mail de « Mon compte »).
- **Ce qui mène à l'app** (`https://vrm.center/?tab=emails`, un onglet) : la rangée « E-mails » de la colonne (ordinateur) et de
  « Plus » (téléphone), `data-mails-app="colonne"` ; la rangée E-mails de « Mon compte » ; « Recevoir mes codes de retrait » de
  l'état vide des Achats ; le résultat « E-mails » de Ctrl K.
- **Ajouté dans l'app** : le filtre « Litiges » (le rang « Remboursements et litiges » de l'ancien onglet, `tri=litiges` du serveur) ;
  tout le reste de l'onglet existait déjà dans l'écran E-mails (natures, non lus, compte, recherche, lu/non lu, mise en page, suite,
  relier sa boîte). Corrigé au passage : le chemin « Paramètres → E-mails → Ma boîte e-mail » de `src/relierBoite.js` (l'exception
  d'`audit-liens-ecrans` tombait avec la copie).
- **Offres, inchangées** (décisions de Julien) : E-mails dès 9,99 € (26 déc.) ; Gratuit = l'extrait flouté (§3 « Sans abonnement »,
  8 nov.) ; le N° VRM et le chemin vers l'achat relié dès 19,99 € (`numerosVrm`, `achatsRelies`, 23 déc.).

## Commentaires de `vrm-badge.js` déplacés le 1er janv. 2027 (5.826.0, poids injecté)

Tels quels ; le code n'a pas changé.

```js
// 5.332 (défaut #6, décision de Julien du 9 nov.) : sur Chrome / Edge /
// Firefox, le formulaire de connexion vit dans un IFRAME de l'extension
// (`popup.html?mode=carte`) — l'origine de l'extension, que la page du site ne
// peut ni lire ni écouter (ses écouteurs de clavier, même posés en capture
// AVANT nous, n'entendent rien). Cette page-là charge CE fichier en mode
// « cadre » (`__vrmCadre`, posé par popup.js — une variable que la page d'un
// site ne peut pas écrire dans le monde de l'extension) : le formulaire seul,
// sans logo ni état (la carte du site les montre).

// ══ 5.351 (lot extension-visuel) : UN MESSAGE PRINCIPAL ══
// Julien : « l'extension aussi belle et pratique que l'app ». En tête de la carte,
// une ligne qui dit l'état (« angeled92 · à jour à 14:05 ✓ »), puis les gestes ;
// le détail (comptes, envois, refus) est replié — OUVERT dès qu'il y a un geste
// à faire. Tout vient de l'état que la carte avait déjà (aucune lecture de plus) :
// la ligne ne dit jamais plus que les lignes du détail. `geste` = ambre, `pause` =
// Vinted freine (gris), `ok` (gris, ✓), `attente` (gris, pas su ou rien encore).

// ══ 5.376 (Julien, 14 nov., midi) : LA CARTE OUVRE LE SITE, JAMAIS VRM ══════════
// « Quand tu appuies dessus ça ouvre juste les ventes de ce compte, les messages de
// ce compte, mais pas plus, ça n'ouvre pas VRM. » Les liens viennent du service
// worker (`liensCartePour` : des pages du MÊME site que l'onglet, celles du compte
// connecté) ; la carte ne compose aucune adresse, et n'en garde aucune d'un autre
// site. Pendant que des messages partent depuis cet onglet, un lien s'ouvre dans un
// NOUVEL onglet du même site (l'envoi garde le sien).

// 5.379 (capture « Page not found ») : la carte n'affiche un lien que si son chemin est
// ATTESTÉ — une page que l'app ou l'extension ouvre ou lit déjà, servie par le site :
//   Vinted    `/inbox` (conversations, ouvertes par l'app), `/member/{id}` (Réglages →
//             « Ouvrir ») — l'id du compte de l'onglet, sinon pas de lien ;
//   Leboncoin `/compte/part/mes-annonces`, `/compte/part/mes-transactions` (pages lues par
//             l'extension), `/messages` ;  eBay `/sh/lst/active`, `/sh/ord` (Seller Hub).
// `/my_orders/sold` n'a JAMAIS été vue chez Vinted (404) : elle ne passe plus.

// ══ 5.376 / 5.379 : LES MESSAGES AUX FAVORIS, LANCÉS D'ICI ══
// « Comme ça on peut lancer les messages aux favoris directement quand on est sur le
// compte. » Tout vient du service worker : l'aperçu (calculé par VRM avec les règles
// de l'app), la file en cours (`vrmFavorisCarte`). Rien ne part sans SON clic.
// 5.379 (Julien, 15 nov., capture : « Favoris » n'affichait qu'une phrase) : l'onglet
// Favoris MONTRE la liste dès qu'elle est lue — du plus récent au plus ancien, photo,
// article, qui, quand — et dit ce qui manque pour écrire, avec le geste (« Écris
// d'abord ton message dans VRM › »). Plus d'étape « Voir » : la liste est là.

// ══ 5.407 — LA LISTE DES FAVORIS À COCHER (Julien, 17 nov. : « il faut une liste avec les
// La liste est celle que VRM calcule (`apercu.tous`, api/_lib/favoris-carte.js, les règles de
// l'app : article ENCORE en vente, état de l'envoi par etatFavori, destinataire prouvé) — la carte
// n'en décide rien : elle trie (date du favori, le plus récent en haut), filtre (une annonce,
// « pas encore contactés ») et coche. Seuls les `cochable` ont une case active ; les autres disent
// pourquoi. Au plus `max` (15) par envoi. Le choix survit à un rechargement (chrome.storage.local,
// PAR COMPTE). « Envoyer à N favoris » ouvre un récapitulatif ; seul « Confirmer l'envoi » lance.

// ══ 5.410.7 — LES FAVORIS EN TABLEAU, COMME LES COMMANDES (Julien, 21 nov. : « je veux qu'on ait une liste pour les
//    Le grand panneau : plus de parcours en étapes. Une rangée par favori du compte de l'onglet (`apercu.tous`, la règle
//    du serveur), mêmes pièces que « Commandes » (`table6`, `tr6`, `case5`, `art6`, `cels6`, `et6`, `plaque`) ; l'ÉTAT de
//    chaque rangée vient de l'aperçu, puis, pendant et après un envoi, de la file du serveur (`file.jobs`, copiée par le
//    fond, `jobsDuLot`) — aucune règle nouvelle. Les réglages et la confirmation sont des FEUILLES ; rien ne part sans
//    « Confirmer l'envoi » (le chemin `lancer` d'avant, ses gardes). Un refus du serveur se dit sur les rangées concernées.

// ══ 5.377 — FAVORIS · ANNONCES · VENTES, LE COMPTE DE L'ONGLET D'ABORD ══════════
// Julien : « que l'on puisse voir les favoris du plus récent au plus vieux pour
// envoyer des messages aux favoris, voir les annonces et ventes à chaque fois sur le
// compte connecté ; les autres comptes sont floutés sauf si la personne met tous les
// comptes sélectionnés, mais aucune action n'est possible dessus ».
//   · trois onglets (touches, l'actif enfoncé + diode) : Favoris · Annonces · Ventes ;
//   · « Ce compte · Tous les comptes » : par défaut le compte de l'onglet seul ; « Tous »
//     ajoute les autres comptes FLOUTÉS, `inert`, détails `aria-hidden`, sans aucune
//     commande (« Connecte-toi à ce compte pour agir ») — le fond refuse de toute façon
//     toute commande pour un autre compte que celui de l'onglet ;
//   · une rangée n'a pas de bouton : une annonce s'ouvre en la touchant (sa page sur le
//     site), une vente est une ligne ; les liens du site restent ceux de la carte.
// Tout vient du service worker (`carteListes`, lecture seule) ; pas su ⇒ « — », dit.
// 5.409 (Julien, 19 nov. : « Fais un onglet Messages (très important), Mes annonces / mon dressing, Favoris, et
// Ventes […] Tu peux faire des Paramètres dans l'extension ») : cinq onglets ; « Messages » d'abord.
// 5.473 (Julien, 1er déc. : « non enlève ») : la page « Notifications » est RETIRÉE du panneau (le journal capté et les
// notifications du téléphone restent) ; un onglet rangé, un lien ou un état d'avant qui la nomme retombe sur Accueil.

// ══ 5.410.2 — LE BORDEREAU ET LE LIVREUR DE CHAQUE VENTE (Julien, 20 nov. : « quand j'ai fait une vente, on doit
// Transporteur (SON logo + nom), n° de suivi et date limite LUS (e-mail du bordereau, suivi) — jamais devinés ;
// « Imprimer le bordereau » ouvre le PDF que VRM a déjà rangé (`bordereauCarte` : lecture seule, compte de l'onglet,
// aucune requête vers Vinted, rien d'acheté) ; « Imprimer les N » pour une sélection (un fichier par bordereau).
// Vinted ne l'a pas encore fourni ⇒ « Pas encore de bordereau », dit ; la base muette ⇒ « pas su », dit.

// ══ 5.409 — MESSAGES : les conversations du compte de l'onglet (la boîte rangée), du plus récent ═════════
// Toucher une conversation l'ouvre sur Vinted (la réponse part de Vinted : la carte n'envoie pas encore).
// 5.409 (captures « Conversations » de Vintex envoyées par Julien) : deux volets à l'ordinateur — la liste à gauche
// (filtre « Non lus · N », recherche), la conversation choisie à droite (article, pseudo, dernier message, la
// réponse s'ouvre sur Vinted) ; au téléphone, la liste seule, une conversation dépliée sous sa rangée.

// ══ 5.410 — AUTOMATISATIONS EN DEUX VOLETS (comme Vintex) : à gauche la liste des automatismes avec leur état
//    « Activé / Désactivé » (LU dans les vrais réglages) ; à droite le détail en sections MESSAGES · CIBLAGE · DÉLAIS
//    (négociation : l'aperçu « 100 → 93 → 88 → 85 »), en bas « Modifier dans VRM » et un plein « Démarrer ». Les
//    réglages se changent dans VRM (l'extension n'écrit jamais la ligne `main`) ; « Démarrer » des favoris ouvre le
//    parcours pas à pas de la carte (rien ne part sans SA confirmation).
// 12 déc. : l'enregistrement au fil de l'eau — un réglage touché part ~0,4 s après (un envoi à la fois : s'il y en a un en vol,
//    on attend qu'il revienne). Les boutons de choix qui l'appellent (jamais un interrupteur : il a sa confirmation).

// ══ 5.330 : TROIS FAÇONS, DANS LA CARTE, DANS CET ORDRE ════════
// Julien, 8 nov. : « il n'y a pas la connexion Discord et Google, parce que
// certains ont créé leur compte comme ça » — ces comptes n'ont pas de mot de
// passe. ⇒ 1. l'e-mail et « Me connecter avec un code » (un code reçu par
// e-mail, marche pour TOUS les comptes VRM) ; 2. « J'ai un mot de passe »
// (déplie le champ) ; 3. Google, Discord — dans une petite fenêtre sur
// ordinateur, dans CET onglet sur Orion (il revient ici, connecté).
// `modeCx` : 'code' (l'e-mail) · 'mdp' (e-mail + mot de passe) · 'saisie' (les cases du code).
// 5.460 (Julien, 27 nov. : « je veux pouvoir bien se connecter avec l'adresse mail et le mot de passe ») : là où le mot
//    de passe est permis (le cadre de l'extension), il est le PREMIER moyen ; la carte dessinée (Orion) garde le code.
//    `modeCx` : 'mdp' · 'code' · 'creer' (créer un compte, par code) · 'saisie' (les cases du code).
// 12 déc. : la surface de connexion s'ouvre sur le CHOIX (phrase, état, « Se connecter avec VRM », lien e-mail) ; le formulaire
//    e-mail est derrière le lien. `cxAttente6` : la liaison par vrm.center est demandée (« En attente de VRM… »).
// 5.729 (20 déc., `orioncode`) : sur ORION (iPhone), la carte s'ouvre sur le CODE PAR E-MAIL, pas sur « Se connecter avec
//    VRM » (12 déc.), qui part sur vrm.center : Julien, 8 nov., sur Orion : « que ça n'ouvre AUCUN autre onglet ». La liaison
//    par vrm.center reste en lien sous le formulaire. Ailleurs (Chrome, Edge, Firefox) : le choix, inchangé.

// ══ 5.332 : L'IFRAME DE L'EXTENSION (Chrome, Edge, Firefox) ════════
// Décision de Julien (9 nov., défaut #6 de la revue sécurité) : là où une page
// d'extension s'affiche dans un iframe, le formulaire y vit (`popup.html?
// mode=carte`, origine de l'extension) : la page du site n'entend AUCUNE
// touche, même avec un écouteur posé en capture avant nous. Orion est exclu
// d'office (paquet MV2, `__vrmOrionCompat` : l'iframe ne s'y affichait pas,
// 5.328). Ailleurs, le cadre doit dire « prête » DEPUIS l'origine de
// l'extension en 1,5 s ; sinon (cadre muet) : le formulaire dessiné dans la
// carte (shadow root fermée), comme avant — jamais un onglet. Le cadre reste
// CACHÉ tant qu'il n'a pas dit « prête », et se re-cache à chaque nouveau
// chargement : une page qui ferait naviguer l'iframe vers SA page (une fausse
// connexion) n'est jamais montrée — la carte retombe sur son formulaire.
// 5.460 : 4 s (1,5 s avant). Mesuré au banc : le cadre (popup.html + vrm-ui.js + popup.js + vrm-badge.js) se dit prêt en
//    1,3 à 1,6 s sur une machine chargée — il retombait sur la carte dessinée, qui n'a PAS de mot de passe. Un cadre
//    vraiment muet attend « Connexion… » 4 s, puis la carte dessinée.

// ══ 5.377 — « VRM A CAPTÉ » : LE PETIT MESSAGE PRÈS DU LOGO ════════
// Julien : « on a un petit popup qui dit que l'extension a capté ça ». Le fond
// (background.js `annoncerCapte`) a compté, PAR IDENTITÉ, ce qu'une écriture
// réussie vient de ranger pour le compte de CET onglet ; ici on le dit, une fois :
//   · « VRM a capté · shop_x » puis « 2 nouvelles ventes · 1 bordereau » ; à la
//     connexion « Compte relié · shop_x » puis « 14 annonces · 3 ventes lues » ;
//   · « Voir » ouvre la page du SITE (Mes ventes, Messages, dressing) — jamais VRM ;
//   · il part seul après ~6 s, se ferme d'un toucher (× de 44 px, ou la bulle),
//     ne recouvre JAMAIS un bouton ni un lien du site (mesuré à l'affichage, sinon
//     il attend), jamais par-dessus la carte ouverte ; montré ⇒ noté vu (`capteVu`),
//     il ne revient pas ;
//   · rien de nouveau, lecture ratée, réglage coupé ⇒ rien (jamais « 0 »).
// Aucune requête : le stockage de l'extension seulement (Chrome, Edge, Firefox, Orion).
```


## 2 janv. 2027 · `confirmerachat` (5.828.0) et `retourParti`

Détail : `historique-colis-retraits.md`, fin (« Retour déjà parti, et Tout est conforme »). Étape de page `confirmerAchat` dans `vrm-formulaire.js` (`__vrmFormulaireV` = 8) ; après le premier toucher, aucun réessai ; l'élément `achat-conforme` s'apprend, sa fenêtre non.
## 2 janv. 2027 — Chrome quitté : tout repart seul (`<coupures-regle>`, `audit-coupures-toutes`)
Julien : « Tout doit vraiment être parfait, tu dois pouvoir envisager tous les cas de figure possibles. Qu'un mec qui quitte l'extension, pour que
l'extension se reprenne après. » La republication en série était déjà couverte (`audit-serie-tient`) ; un audit unique juge maintenant le RESTE,
travail × coupure, en exécutant le vrai fond (30 cases ; 14 rouges sur le code d'avant).

| travail | cassé avant | maintenant |
|---|---|---|
| Favoris | quitter Chrome comptait comme « il a fermé l'onglet de travail » ⇒ envoi arrêté ; au retour, l'ancien numéro d'onglet pouvait désigner un AUTRE site, ramené sur Vinted | fenêtre fermée ≠ arrêt : attend un onglet Vinted (dit), repart ; numéro oublié à l'ouverture de Chrome. Fermer l'onglet seul reste un arrêt |
| Republication programmée | à l'heure dite sans onglet / autre compte / série en cours ⇒ « pas partie » tout de suite | attend dans SES 10 min (le panneau dit quoi ouvrir), part une fois ; après : « pas partie » et la vraie raison |
| Publier en série | un fond tué, l'onglet fermé ou la base muette arrêtaient tout le lot | rien parti ⇒ l'article attend (heure dite) et le lot finit ; coupé avant « Sauvegarder » ⇒ repris UNE fois ; pas su ⇒ mis de côté (« regarde tes brouillons »), jamais renvoyé, les autres continuent ; 24 h d'attente au plus. Les lots « sur tes autres sites » et la prudence gardent l'arrêt |
| File des gestes | un geste mort restait « en cours » à l'écran et tenait l'onglet du mode ordinateur | dit au redémarrage : « regarde sur le site » ou « rien n'est parti », jamais refait seul |

Jugés sains, prouvés par l'audit : réponses automatiques (jamais renvoyées, 12 h au plus), bordereaux préparés seuls.
Non prouvable ici : un vrai Chrome quitté, Orion (pas vérifié : s'il ne dit pas `isWindowClosing`, l'envoi aux favoris s'y arrête comme avant), le vrai Vinted.
