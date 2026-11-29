# 29 nov. 2026 — « En attente de publication » (lot `en-attente`, branche `claude/en-attente`)

## La demande (Julien, 29 nov., mot pour mot)
« je veux que tu règles le pb de quand je poste sur mon tel et que je vends avant d'avoir chargé l'extension, je veux que
ça soit mieux fait, je veux que dans l'app on ait un dossier avec les annonces en attente où l'app attribue si on a choisi
un numéro, comme ça quand on poste on dit qu'on a posté et elle est capable de reconnaître l'article, le seul pb c'est que
les sites changent peut-être les photos quand on téléverse dessus ». Puis, au fil de la session : « et si je ne mets pas
de numéro dans la description ? » ; « une marque sur la photo, un filigrane pour la reconnaître » ; « la marque ne doit
pas être visible » ; « si on oublie d'appuyer sur J'ai posté, l'app doit reconnaître les photos et l'enlever de à
publier » ; « tu peux aussi faire Vestiaire et eBay ».

## Mesuré en base AVANT de coder (lecture seule, projections, nombres seulement)
- 3 549 ventes Vinted captées ; **58 sur les 30 derniers jours, 0 sans N°** — mais **13 portent un N° NEUF donné à la
  vente** (`autoShip` : vendue avant que le dressing ait montré l'annonce). C'est exactement le défaut décrit : si la
  paire avait déjà un carton numéroté, ce N° neuf est faux.
- Les commandes rangées (`harvest_*_orders_sold`, `my_orders`) ne portent **pas** l'`item_id` (0 sur 58) : le lien
  vente → annonce vient du détail de transaction (`txnItem`), lu ensuite.
- Aucune des 58 annonces vendues n'était (encore) dans un dressing rangé ⇒ aucune référence lisible aujourd'hui : rien
  n'a jamais été écrit en fin de description (réglage « je numérote moi-même » éteint chez lui).

## Ce qui existait et a été RÉUTILISÉ (rien dupliqué)
- Les fiches « À publier » `vrm_fiches_neuves` (Dupliquer, Rangé à l'arrivée) : l'article en attente EST une fiche
  (`origine: 'en-attente'`), donc son N° est déjà compté « servi » partout (`ajouterNumerosHorsEcran`,
  `numerosServisLus`) ; le N° est réservé comme `dupliquerNumero` (`prochainLibre` sur tous les N° servis, réservés relus,
  pool append-only d'abord).
- La lecture du N° écrit à la fin de la description par l'extension (`numEcrit`, 5.334, `src/numeroEcrit.js`) : la forme
  « Réf. VRM-217 » est lue **déjà aujourd'hui**, annonces en ligne ET fermées « vendue » (`vendusDressing`).
- Les photos de la fiche : la ligne studio du N° (`studio_photos_{N°}`, comparer-et-échanger, `modifierStudio`) — la
  même que « Préparer » (5.429) et que le dépôt par l'extension. Pas de base64 dans `main`. (Supabase Storage côté
  navigateur demanderait un compartiment + des règles : une migration, geste de Julien — non fait.)
- L'empreinte perceptuelle (`src/photoEmpreinte.js`) pour la PROPOSITION ; la cible de partage PWA (`share_target`)
  existante, étendue au lien ; la règle « vendue ailleurs ⇒ masquée » inchangée.

## Les quatre chemins (src/enAttente.js — la règle, JS pur, exécutée par les audits)
1. **Le lien** (identité) : dans l'app Vinted / Leboncoin, Partager → Copier le lien ; dans VRM, « J'ai posté » ⇒
   « Coller le lien copié » (presse-papiers sur SON toucher, sinon champ). Android installé : Partager → VRM
   (`share_target`, le service worker ne garde que l'identifiant). Vinted : `lien.itemId` sur la fiche ⇒ l'annonce de
   CET identifiant et sa vente (transaction → item_id) portent le N°. Leboncoin : `vrm_lbc_liens[adId] = N°` (le lien
   posé à la main, l'identité existante).
2. **La référence** (identité) : « Copier la description avec le N° » colle `Réf. VRM-217` en DERNIÈRE ligne ; lue par
   l'extension (aucune modification de l'extension). Un N° écrit dans deux annonces ⇒ aucune n'est prise.
3. **La marque invisible** (identité si LUE avec sa somme juste) : réglage « Marquer mes photos », éteint par défaut —
   voir plus bas.
4. **Sans rien** : PROPOSITION « C'est celle-ci ? » dans « À confirmer » (compte choisi, heure de « J'ai posté », empreinte
   de photo, marque d'article différente ⇒ écartée) ; plusieurs candidates ⇒ toutes, aucune pré-choisie ; SON toucher relie
   (`vrm_en_attente_reponses`, synchronisée) ; « Aucune de celles-ci » ⇒ la règle normale (N° neuf). **Tant qu'une
   proposition attend, aucun N° neuf n'est donné** à cette annonce / vente. « J'ai posté » oublié : seule une annonce
   apparue après la création de la fiche ET dont la photo ressemble (≤ 16) est proposée — jamais retirée seule.

Branché à deux endroits de `src/ecrans/Comptabilite.jsx` (le seul propriétaire de la numérotation, §11) :
`<en-attente-annonce>` dans la numérotation des annonces (après la vente et le N° réservé, avant la photo et le N° neuf ;
la décision est définie HORS du bloc `<numerotation-passage>` que les audits exécutent) et `<en-attente-vente>` dans
« AUTO-NUMÉRO des ventes orphelines » (juste avant le N° neuf `autoShip`). L'écran dit « reconnu par la référence
N°… / le lien / la marque / relié par toi ». Le dossier : `src/enAttente/EnAttente.jsx`, en tête d'Annonces.

## La marque invisible (src/enAttente/filigrane.js) — mesures
Étalement de spectre classique, sans IA ni clé : tuile 16 × 16 cases (4 px à l'échelle « petit côté = 512 ») répétée,
40 bits = N° (20) + somme de contrôle (20) sur 40 motifs orthonormés + un motif de synchronisation ; amplitude ±2,5
niveaux de gris modulée par le grain. Lecture : petit côté ramené à 512, passe-haut, repli des tuiles, recherche du
décalage. Un N° à lettres n'est pas marqué. C'est une RÉFÉRENCE posée par lui sur SES paires (§3 : aucun maquillage
anti-doublon ; la marque ne varie que parce qu'elle porte le N°).
Banc `scripts/bancs/en-attente-filigrane.cjs` (Chromium réel, 16 photos INVENTÉES, chaînes JPEG 60–85 % × 800/1200/1600,
carré, 4:5, « iPhone », double passage ; `scripts/bancs/en-attente-filigrane.resultat.json`) — **chiffres du 29 nov.** :
- lecture **189 / 192 = 98,4 %** : 100 % sur les 12 chaînes JPEG 60–85 % × 800/1200/1600, le recadrage carré, « iPhone puis
  site » et « site puis site » ; **75 % (9/12) sur le recadrage 4:5 d'une photo PAYSAGE** (le petit côté change : l'échelle
  est perdue) ;
- **faux positifs : 0 sur 192** photos sans marque passées par les mêmes chaînes (score max 0,315 < seuil 0,45, ET somme de
  contrôle de 20 bits) ; mutation (somme retirée) ⇒ faux positifs (le banc sait échouer) ;
- invisibilité : **PSNR ≥ 46,3 dB, SSIM ≥ 0,993** ; regardé : invisible à taille normale ; à 100 % sur un fond studio
  UNI, un très léger grain se devine (captures `docs/design/avant-apres/en-attente-filigrane-{avant,apres}.jpg`). Le JPEG
  marqué pèse plus lourd (≈ ×1,9 sur un fond uni).
- Pas mesuré (pas accessible ici) : la vraie chaîne de Vinted / Leboncoin / Vestiaire / eBay (recompression non publiée)
  et la conversion HEIC de l'iPhone réel. ⇒ **une marque lue est une identité ; non lue, rien n'est deviné** (lien /
  proposition + son toucher). À mesurer sur une vraie annonce de test qu'il publie lui-même, une fois l'extension capable
  de lire.

⚠️ **La page ne peut pas lire les pixels d'une photo vinted.net** (CORS) : c'est l'EXTENSION qui doit la lire. Contrat
attendu (non écrit au 29 nov., `vinted-sync-extension/` pas touché) : ligne `photo_marque_{uid}`,
`data.payload.marques = { [idAnnonce]: '217' }`, rempli par `lireFiligrane(grisNorme(pixels))` (le fichier
`src/enAttente/filigrane.js` recopié tel quel, comme `<empreinte-photo-regle>`) sur les 1re à 3e photos de chaque annonce
du dressing ET de chaque annonce vendue ; seulement un N° LU (somme juste). L'app le lit déjà (`src/enAttente/marquesLues.js`).
Tant que l'extension ne le fait pas : marque posée, pas encore lue — les chemins 1, 2, 4 marchent.

## Ce qui manque côté extension (pour l'agent de l'extension)
1. Lire la marque (contrat ci-dessus). 2. « Publier avec l'extension » ouvre `creerVinted` sur le N° de la fiche (la
fiche porte `depot.photos` = les id des photos de la ligne studio, `studio_photos_{N°}` `data.photos[{id,img}]`) : si le
panneau ne prend pas encore les photos de la ligne studio pour une fiche non « préparée », il faut l'y brancher.
3. Rien d'autre : la référence est déjà lue (`numEcrit`), annonces fermées comprises.

## Pas fait dans ce lot (dit à Julien)
- Vestiaire et eBay dans le dossier (2ᵉ PR demandée) ; « Reprendre ses annonces » d'un compte bloqué (3ᵉ PR) : non commencés.
- Le choix du compte à la création (le filtre existe dans la règle, `fiche.compte`, pas encore de sélecteur).

## Preuves
- `node scripts/audit-identite.cjs` §19 : 50 articles en attente identiques × 50 annonces identiques sans lien / référence /
  marque ⇒ 0 reliée seule, 50 proposées ; oubli de « J'ai posté » + 2 identiques ⇒ les deux proposées ; lien, référence,
  marque, vente ⇒ CELLE-LÀ ; référence en double ⇒ rien ; autre marque ⇒ écartée ; filigrane : 8 photos identiques à 8 N°
  ⇒ chacune SON N°. Mutations : proposition changée en liaison ⇒ 5 rouges ; référence prise même en double ⇒ 1 rouge.
- `node scripts/audit-numeros-nouvelles.cjs` : le bloc exécuté — reconnu ⇒ son N° (pas « neuf ») ; proposition ⇒ aucun
  N° neuf ; sinon la règle normale.
- `BANC_PORT=8947 node scripts/bancs/en-attente.cjs` : 40 verts (390 tactile / 1512, clair / sombre) ; `--prouve` : deux
  mutations ⇒ rouges. Captures (données inventées) : `docs/design/avant-apres/en-attente-*.png`.
