# 19 déc. — L'extension en conditions réelles, simulées

Julien, 19 déc. : « fais des simulations partout et teste en conditions réelles, absolument tout » ; puis « quand tu
fais une republication, ça doit marcher […] sauf si tu fais ça » — chaque cas doit finir comme attendu, et chaque
exception doit dire pourquoi et quoi faire. Branche `claude/extension-simulee-19dec`, extension **5.709.0**.

## Ce qui a été fait

1. **Banc neuf `scripts/bancs/extension-simulee.cjs`** : un vrai Chromium, la vraie extension MV3
   (`--load-extension`), le faux monde de `_e2e-monde.cjs` (rien ne sort : DNS redirigé, `--no-proxy-server`).
   Trois comptes Vinted inventés : 301 (3 annonces, 1 vente), 302 (250 annonces, 130 ventes, 4 achats),
   303 (1 500 annonces). Scénarios A à J et Z (tableau plus bas). Ajouté au job NON bloquant
   « App + vraie extension » (`verifier.yml`, `ci-controles.py --diff` : un contrôle ajouté, rien retiré).
2. **`_e2e-monde.cjs`** : le dressing et les commandes sont PAGINÉS comme Vinted (`per_page` plafonné à 96 —
   mesuré —, `page`, total annoncé) ; `forcer` sait mordre après N requêtes (`apres`) et rendre une page HTML
   (le défi DataDome). Les autres bancs (2 à 3 annonces) voient la même chose qu'avant (une page).
3. **Défaut corrigé** (5.709.0) : voir « Défauts ».
4. **Audit neuf `scripts/audit-messages-sans-rejet.cjs`** (bloquant, dans `lancer-audits`).

## Défauts trouvés

### Corrigé — un fond MV3 tué laissait des promesses rejetées sur la page
`chrome.runtime.sendMessage(m)` **sans rappel** rend une promesse ; le `try { } catch` autour ne voit pas son rejet.
Quand Chrome tue le service worker (il le fait à tout moment), la page vinted.fr levait
« Uncaught (in promise) Error: A listener indicated an asynchronous response by returning true, but the message
channel closed before a response was received » — **20 fois** en 5 tueries au banc (G2), sur `content.js` (le
relais de TOUTES les captures d'inject.js). Même forme dans `lbc.js` (recette du formulaire Leboncoin) et
`lbc-relay.js` (5 messages). Correctif : un rappel qui boit `lastError` (7 appels).
Preuves : `audit-messages-sans-rejet` rouge sur origin/main (7 fautes, `--src`), `--prouve` (rappel retiré de
content.js) rouge ; banc G2 rouge sur origin/main (`BANC_EXT` = `git archive`) et sur la mutation, vert après.

### Rapporté, PAS corrigé ici — un dressing de plus de 960 annonces (ordinateur, Chrome)
Le chantier « Orion ne capte pas tout » est tenu par une autre session (`claude/annonces-toutes-19dec`) ; mesuré
ici sur **Chrome ordinateur**, compte 303 (1 500 annonces) :
- la lecture active (`pageActiveFetch`, `MAX_PAGES = 10`, `per_page=100` servi en 96) s'arrête à **960/1 500** ;
  la règle tient (« complet » jamais posé, le robot ne dit pas « dressing lu ») mais 540 annonces ne sont jamais
  vues. Mêmes plafonds dans `fetchAllWardrobe` (10 pages), `ENLIGNE_MAX_PAGES` (10 × 96) et l'import
  (`IMPORT_MAX_HEURE` 12 pages ⇒ `partiel`).
- PENDANT la lecture (~12 s), chaque page lue par l'extension est AUSSI captée en passant (inject.js voit la
  réponse dans la page) : `listePlusRiche` compare des NOMBRES (96 ≥ 96) ⇒ la ligne `harvest_303_listings`
  est réécrite à chaque page, et vaut un moment **la page 7 seule** (articles 577 à 672) jusqu'à ce que la liste
  de 960 arrive. L'app qui lit dans cette fenêtre voit 96 annonces « au hasard » ; `notifierApp('annonces')` part
  à chaque page.

### Rapporté — `audit-vc-accepter-offre` rouge en local
V1/V1b (et parfois V10b) rouges sur origin/main ET sur le train 2 en local (« conv-inconnue » : la conversation
demandée à l'onglet ne revient pas), verts dans la CI de #2266 la veille : le premier cas du banc semble perdre la
course avec la fausse page (classé « instable » par `lancer-audits`, qui le rejoue). Pas de défaut du produit
constaté ; à reprendre par la session des audits.

### Rapporté — erreur sur un onglet `about:blank`
« Failed to read the 'localStorage' property… Access is denied » sur un onglet `about:blank` du banc, depuis un
script anonyme. Aucun script de l'extension ne lit `localStorage` hors de vrm.center (bridge.js, dans un try) ;
pas reproduit sans les parcours du banc. Constat, non jugé.

## La matrice — fonction × cas × attendu × observé

« Banc » = `extension-simulee` (vrai Chromium). Les autres lignes = audits qui EXÉCUTENT le vrai `background.js`
(`_fond-vm.cjs`), lancés sur cette branche ET sur `origin/claude/train2-19dec` (5.706.0) : mêmes résultats sauf
mention.

### Lectures (dressing, ventes, achats)
| cas | attendu | observé |
|---|---|---|
| 3 annonces, 1 vente (301) | tout rangé sous CE vendeur, robot « dressing lu » | ✅ banc B |
| 250 annonces (3 pages), 130 ventes (2 pages), 4 achats (302) | tout, pages suivies jusqu'au bout | ✅ 250/250, 130/130, 4/4 |
| 1 500 annonces (303) | tout | ⚠️ 960/1 500 (plafond de 10 pages) ; jamais « complet » ✅ ; page 7 seule rangée un moment ⚠️ |
| dressing d'un autre membre vu en passant | rien dans SES annonces | ✅ (e2e-extension 2, audit-garde-fous-capture) |
| 429 sur la page 2 | pause posée, liste pas raccourcie, rien relu pendant la pause, robot le dit | ✅ banc E |
| 403 + DataDome | arrêt posé, garde refuse et dit pourquoi, liste entière | ✅ banc F, audit-extension-captcha (12) |
| fond tué en pleine lecture | aucune liste partielle rangée, il redémarre | ✅ banc G ; la relecture suivante attend le budget de lecture (20/h), ⚠️ constat |
| fond tué pendant des captures (×5) | aucune promesse rejetée dans la page | ❌ avant (20 erreurs) → ✅ 5.709 (G2) |
| deux onglets vinted.fr | une requête de l'extension à la fois | ✅ banc H, B (en vol ≤ 1) |
| iPhone (agent Orion, 390 px) | panneau posé, aucune erreur | ✅ banc J ; audit-orion-mini 29, audit-orion-annonces 19, audit-vc-vente-orion 38 |

### Chaque vendeur, pas seulement Julien
| cas | attendu | observé |
|---|---|---|
| vendeur VRM neuf (aucune ligne), deux comptes Vinted, son propre navigateur | tout sous LUI, dressing entier (40/40, 12/12) | ✅ banc K |
| deux vendeurs VRM, deux navigateurs | rien écrit dans les lignes de l'autre, lignes du premier intactes | ✅ banc K (la fausse base applique la RLS par `owner`) |
| identifiants du propriétaire dans l'extension | aucun | ✅ aucun UUID ni n° de compte réel dans `vinted-sync-extension/` (deux UUID nuls d'essai de forme seulement) |
| accord pour la session Vinted (train 2, 5.706) refusé | aucun jeton Vinted dans `vinted_accounts` | ✅ banc B avec `BANC_ACCORD=non` sur la 5.706 (43 verts) |
| vendeur Leboncoin seul / Vestiaire seul | lectures et gestes sans Vinted | ✅ par les audits (lbc-session, lbc-repub-seul « sans Vinted », vc-ventes-lecture) ; le faux monde du banc ne sert pas encore ces sites |
| deux vendeurs VRM sur le MÊME compte Vinted | chacun sa ligne (base cloisonnée `owner,id`) | non joué : la fausse base refuse (403) au lieu de cloisonner — à modéliser |

### Gardes communes
| cas | attendu | observé |
|---|---|---|
| geste pour 301, onglet sur 302 | refusé, raison dite | ✅ banc C (`garde`, `gardeStricte`) ; e2e-extension 5 |
| geste pour le compte de l'onglet | passe | ✅ banc C |
| 50 actions/h | 50 passent, la 51e refusée | ✅ banc D |
| chaque bouton du panneau (80 touchés : Accueil, Favoris, Annonces, Ventes, Messages, Paramètres et leurs sous-boutons) | aucune écriture chez Vinted sans SON « Lancer/Envoyer/Confirmer », aucune erreur | ✅ banc I, Z |
| aucune requête sous un compte inconnu | — | ✅ banc Z |

### Republier (atelier, trois modes du train 2)
| cas | attendu | observé |
|---|---|---|
| en ligne → en ligne | coffre → brouillon → suppression → mise en ligne, N° gardé, photos et prix | ✅ audit-republier-modes M3/M5/M6, audit-republication-parfaite O1–O3, audit-repub-reconnu (38) |
| en ligne → brouillon | brouillon rangé, ancienne NON supprimée, « à valider », N° porté | ✅ M1, M2 (second brouillon refusé) |
| valider un brouillon | ancienne relue, retirée, puis brouillon en ligne | ✅ M5, audit-republier-choix (39 ; train 2 : 40) |
| à la main | la feuille offre les trois chemins | ✅ M8, C2 |
| pas d'onglet vinted.fr | rien n'est envoyé, dit | ✅ audit-repub-requetes-vintex (48), T1 |
| captcha avant brouillon / avant suppression | « intacte » / Reprendre sur le brouillon existant | ✅ C1, C2 |
| 403 / 429 sur la suppression ou la mise en ligne | pause, « à finir », le geste dit (valider) finit | ✅ F1, audit-repub-valider-refus (10) |
| fond tué à chaque étape | Reprendre ne refait jamais un second brouillon ni une seconde suppression | ✅ K1–K5c, A1, E1 |
| deux Chrome | aucun doublon | ✅ audit-republier-plusieurs-chrome (11) |
| programmée | à son heure, notifiée | ✅ audit-repub-programmee (23) |

### Messages aux favoris
| cas | attendu | observé |
|---|---|---|
| envoi par les requêtes de la page | 3 écritures permises, « envoyé » seulement relu | ✅ audit-favoris-requetes-vintex (84), envoi-direct (22) |
| refus de la page / reprise / arrêt | dit par étape, repris sans doublon | ✅ refus-page (31), reprise (10), arret-relance (12) |
| un seul onglet, identité, messages uniques, discrétion | — | ✅ (11, 32, 7, 9) |

### Modifier le prix
| cas | attendu | observé |
|---|---|---|
| PUT en place, seuls SES champs, relu | — | ✅ audit-modifier-annonce-vintex (29), baisse-prix (40) |
| sous le plancher / garde de prix | refusé sans SA confirmation | ✅ audit-garde-prix (56), prix-attente (81), avant-après (13) |

### Offres
| cas | attendu | observé |
|---|---|---|
| accepter / contre-offre / refuser (Vinted) | garde, plafond, une fois | ✅ moteur-offres (26), gardes (49), contre-offre-page (65), mini (20), offres-garde (25), accepter-offre-messages (21), offres-sures (43) |
| Vestiaire accepter | touché et VU | ⚠️ audit-vc-accepter-offre V1/V1b rouges en local (voir plus haut) ; refuser, confirmation, autre compte, plancher, expirée, vendue ailleurs : ✅ |
| Leboncoin accepter | — | ✅ audit-lbc-accepter-offre (40) |

### Vendue ailleurs ⇒ masquée / retirée partout
| ✅ retirer-partout (31), retirer-partout-auto (31), retirer-ailleurs (41), double-vente-ailleurs (27) |
|---|

### Bordereaux
| ✅ bordereau-pdf (18), bordereau-etat (6), bordereau-rattrapage (16), etiquette-ebay-ext |
|---|

### Leboncoin, Vestiaire, eBay
| site | observé |
|---|---|
| Leboncoin | ✅ republier (27), repub-seul (29), supprimer (23), session (30), messages (11), mes-annonces (33) |
| Vestiaire | ✅ publier, prix (35), favoris-messages (89), ventes-lecture (21), capture-pause (17), supprimer (27) ; ⚠️ accepter (ci-dessus) |
| eBay | ✅ publier, gestes, automatismes (75), vendue-ailleurs-serveur (29) |

### Paquets
| ✅ audit-extension-zip (28), audit-extension-navigateurs (124 : Orion, Firefox, boutique), audit-extension-coherente (60) |
|---|

Le train 2 lancé hors du dépôt (copie `git archive`) : `audit-orion-mini` T5 et `audit-extension-zip` ne lisent
pas l'historique de git — artefact de la copie, pas un défaut.

## Suite (19 déc., après-midi) — chaque geste de bout en bout : banc `scripts/bancs/extension-gestes.cjs`

Un vrai Chromium, la vraie extension, un onglet vinted.fr. Le faux monde (`_e2e-monde.cjs`) sert désormais les
ÉCRITURES de Vinted à leur forme réelle (reprise de `audit-repub-requetes-vintex`) par deux crochets du banc :
`vintedPlus` (les adresses `/api/` : lecture de l'annonce, attributs, photos, brouillon, suppression, completion, PUT en
place, conversation, offres, masquer, transaction, commande du bordereau, adresse du PDF) et `pagePlus` (les pages :
conversation avec « Accepter », « Refuser », « Faire une offre » → « Proposer », « Obtenir le bordereau » ; annonce avec
« Masquer » / « Afficher » — c'est la PAGE qui envoie, comme vinted.fr). Aussi : le jeton CSRF de la page (meta), une
vraie photo JPEG, un PDF servi par `images1.vinted.net`, la lecture par jeton (`bearer`, sur demande), le défi
DataDome à sa forme (403, `x-datadome: protected`, l'adresse du défi sous un nom `.invalid`). Chaque geste part par
l'entrée de l'app (`executerCommande`, `commandeRepubMode`, `distanceExecuter`). Jugé sur les requêtes REÇUES.
Résultat : **98 verts, 0 rouge** (5.709.0) ; 100 avec B2 (5.716.0). Mutations (copie de l'extension modifiée, `BANC_EXT`) : pause de
republication fixe ⇒ R4 rouge ; garde anti double-vente ignorée ⇒ O2 rouge ; PDF rangé sous un autre n° ⇒ B rouge.

| geste | cas | attendu | observé |
|---|---|---|---|
| Republier, en ligne → en ligne | normal | coffre AVANT toute écriture ; lecture → attributs → 3 photos → brouillon → suppression ; mise en ligne à SON délai (15 min ± 20 %) ; ancienne partie, nouvelle en ligne ; N° 41 porté ; « fait » relu | ✅ `LAPPPBS…M`, cookie du compte, aucun `Authorization`, titre et prix du brouillon = les siens |
| Republier, en ligne → brouillon | normal | brouillon, AUCUNE suppression, ancienne en ligne, N° porté | ✅ |
| Valider le brouillon | normal | ancienne retirée PUIS brouillon en ligne, aucun second brouillon | ✅ `SM` |
| Pauses | — | tirées au hasard par étape, différentes d'une republication à l'autre, jamais collées | ✅ (relevé `__vrmPausesVues` de l'extension) |
| Brouillon refusé 422 / 429 / 403 | exception | refus dit, rien supprimé ; 429/403 ⇒ pause posée | ✅ |
| Photo refusée | exception | « la photo » dite, ni brouillon ni suppression | ✅ |
| Captcha (DataDome) | exception | « vérification » dite, rien supprimé, tout geste refusé ensuite ; levée seule après une lecture normale ; prudence 24 h | ✅ |
| Autre compte dans l'onglet | exception | refus dit, RIEN chez Vinted | ✅ |
| Onglet parti ailleurs / aucun onglet | exception | ramené par VRM (5.568) sous SON compte / rien ne part, « ouvre vinted.fr », aucun onglet ouvert seul | ✅ |
| Plafond plein | exception | refus dit, rien ne part | ✅ |
| Fond tué après le brouillon | exception | « Reprendre » : ni second brouillon ni suppression à l'aveugle, « regarde tes brouillons » | ✅ |
| Modifier le prix | normal / autre compte | attributs puis UN PUT en place ; prix « 55 » ; photos, catégorie, marque, taille, état inchangés ; relu / rien | ✅ |
| Accepter une offre | normal / relancée | UNE écriture par la page, « fait » ; relancée ⇒ rien | ✅ |
| Accepter — vendue ailleurs | exception | rien ne part, « déjà vendue sur un autre site » | ✅ |
| Refuser une offre | normal | une écriture, bon compte | ✅ |
| Contre-offre | normal / autre compte | SON prix, une fois, « fait » vu dans le fil / rien | ✅ |
| Masquer / afficher | pas appris / normal / autre compte | « fais-le une fois à la main » / une écriture, réversible / rien | ✅ |
| Bordereau | normal / redemandé / autre compte | UNE commande par la page, le PDF EXACT rangé sous CETTE vente et CET article / rien ne repart / rien | ✅ |
| Vendeur Leboncoin seul (compte VRM neuf) | — | ses `lbc_*` chez lui, ses 2 annonces par n°, aucun compte Vinted inventé, rien chez un autre | ✅ |
| Vendeur Vestiaire seul (compte VRM neuf) | — | ses `vc_*` chez lui, 2 annonces + la vente à expédier, rien chez un autre | ✅ |
| Erreurs | — | aucune erreur non rattrapée (fond, pages) | ✅ |

**Constat sur le train 2 (5.706, `claude/train2-19dec`)** : avec le consentement « Non » (jetons Vinted non envoyés),
`getStoredAccounts` relit les comptes dans la base, donc sans `access_token` : toutes les lectures du fond par jeton
(`vintedGet`, 21 appels : transaction, adresse du PDF du bordereau, adresse d'envoi…) partent sans jeton ⇒ 401. Mesuré :
banc B sur la copie du train 2, « Non » ⇒ le bordereau est commandé mais le PDF n'arrive JAMAIS, et la commande dit
« Vinted n'expose pas encore l'expédition de cette vente » (faux) ; « Oui » ⇒ 12/12 verts. À régler sur le train 2
(lire par la page, ou dire « jetons refusés » au lieu d'un faux motif).

**Réglé en 5.716.0 (après fusion de `main`, qui porte le train 2)** : `vintedGet` sans jeton (« Non ») lit par SA page
vinted.fr (`vintedPage` : GET seulement, compte de l'onglet revérifié, une requête à la fois, `travail: false`) —
jamais un jeton inventé ni une autre session ; diag `lecture_sans_jeton_page`. Une adresse ABSOLUE (`absG`) garde son
chemin d'avant. Banc **B2** : jetons effacés des lignes `vinted_accounts` de CE vendeur, ligne du PDF retirée,
bordereau relancé ⇒ « fait », PDF exact rangé, aucune requête avec jeton, toutes au compte de l'onglet. Rouge sur la
5.706 de `main` (`BANC_EXT` = `git archive origin/main`, 401 sur chaque lecture, « l'extension a redémarré… ») et sous
mutation (repli retiré ⇒ 3 rouges). Aussi : les 5 `sendMessage` de `lbc-relay.js` ont leur rappel
`chrome.runtime.lastError` (la correction du premier tour, recopiée après la fusion).

## Ce qui reste
- Le dressing au-delà de 960 annonces et la page captée en passant qui réécrit la ligne (session
  `annonces-toutes-19dec`).
- `audit-vc-accepter-offre` V1 (course du banc).
- Le paquet Orion (MV2) ne se charge pas dans Chromium : le banc J joue l'agent et l'écran d'un iPhone avec la
  version MV3.
- Leboncoin et Vestiaire : lus de bout en bout (banc `extension-gestes` L, C) ; leurs ÉCRITURES (republier, messages,
  « J'aime ») restent tenues par les audits du vrai `background.js` (tableau plus haut), pas par le navigateur.
- Pendant les passages, le mandataire réseau de la session a noté des tentatives vers www.vinted.fr,
  fr.vestiairecollective.com et des hôtes de Chromium, toutes refusées ; l'origine (ce banc ou une autre session du
  conteneur) n'est pas établie — le banc lance Chromium avec `--no-proxy-server` et `MAP * ~NOTFOUND`.

## Geste de Julien
Installer l'extension 5.716.0 (remplacer le dossier, ⟳ dans chaque Chrome) quand ce lot est fusionné.
