# 29 nov. 2026 — Achats plus (`claude/achats-plus`)

Demandes de Julien du 29 nov. : A. « hier le scan n'a pas marché sur un colis Colissimo » + « il faut que le statut se
mette à jour quand même tout seul » ; B. « Messages 49 » et la cloche « 9+ » comptent en partie la même chose ;
C. achats à vérifier avant la date limite ; D. justificatifs d'achat par mois. A et B : première PR ; C et D : après la
fusion de `claude/achats-suivi` (tableau Achats, autre agent), pour ne pas se marcher dessus.

## A. Le scan Colissimo

### La cause, MESURÉE (lecture seule, formes seulement — aucune valeur recopiée)
- Ses deux bordereaux Colissimo (11 et 26 nov., `email_bord_*`, `transporteur = colissimo`) ont `suivi` ET `suiviPdf`
  **vides**, alors que le texte de l'e-mail dit `*N° de suivi :* 9A99999999999` (ID13 Colissimo, en gras Markdown).
  Deux trous : (1) `parseBordereauEmail` (api/email-inbound.js) n'acceptait qu'un n° commençant par **deux lettres**
  et l'astérisque du gras cassait `\s*:?\s*` ; (2) la règle du PDF (api/_lib/transporteur-pdf.js `suiviDuPdf`) n'avait
  **aucune branche Colissimo**. ⇒ aucun enregistrement ne portait le n° : le scan ne pouvait rien trouver, quel que soit
  le code visé. Le 26 nov. n'a ni détail de transaction ni étiquette captée : l'e-mail était la seule source.
- Les anciens e-mails de suivi Colissimo (juillet–octobre) ont `suivi` vide aussi (lus avant le correctif du 11 nov.).
- Le lecteur : le DataMatrix d'une étiquette (champs séparés par GS, espaces, « | ») était rejeté d'emblée
  (`lireCodeColis` refusait tout signe hors lettres/chiffres, sauf « [)> ») ; un ID13 posé dans un code long n'était
  jamais cherché (seul un S10 l'était) ; 11 chiffres (GLS, Colissimo international) pas reconnus ; un code d'une forme
  non nommée (Relais Colis…) n'était jamais comparé aux n° rangés, même ÉGAL.

### Ce qui change
- `src/scanColis.js` : un code long (14–600 signes, séparateurs quelconques) est fouillé champ par champ pour les n° de
  forme DISTINCTIVE (ID13 Colissimo ancré sur SA lettre, S10 à clé juste, UPS 1Z, Vinted Go VGS) : **un seul** ⇒ lui ;
  deux ou plus ⇒ rien (jamais « le premier »). 11 chiffres acceptés (transporteur pas deviné). Le DataMatrix Colissimo
  n'est pas publié : on ne lit que l'ID13 entier s'il y est seul.
- `src/scanUniversel.js` / `src/arriveeAchat.js` : un code non nommé (8 à 40 signes, pas une boîte EAN) **égal en
  entier** à un n° rangé ⇒ ce colis (jamais un début, jamais un morceau).
- `src/ScannerRetrouver.jsx` : dans les étiquettes PDF, on cherche le n° LU (l'ID13 d'un GeoLabel ou d'un DataMatrix),
  plus la chaîne entière du code.
- `src/ecrans/Comptabilite.jsx` : une vente porte aussi le n° lu sur SON étiquette (`vrm_bord_transporteurs`).
- Serveur : `parseBordereauEmail` saute le gras et lit l'ID13 ; `suiviDuPdf` lit l'ID13 imprimé (un seul) ; les
  étiquettes Colissimo décidées SANS n° sous la règle d'avant sont **relues une fois** au passage des étiquettes
  (`REGLE_PDF_COLISSIMO = 3`, marque `g` sur la décision) — le bordereau du 26 nov. retrouvera son n° tout seul.
- Scan réussi d'un achat ⇒ sa fiche (son N°, « Numéroter » / « Ranger », le retrait noté au même geste) : inchangé, déjà
  en place (lots scan-achat, arrivee-scan, scan-ce-matin). Inconnu ⇒ « Inconnu · code » + « Chercher » (caméra) ou la
  feuille « pas reconnu » (saisie), inchangé.

### Preuves
- `node scripts/audit-scan-colissimo.cjs` : **35 verts** (S1–S21 formats inventés au bon format : Colissimo ID13 seul,
  DataMatrix GS, DataMatrix espaces/|, Code 128 long, GeoLabel, La Poste S10 FR, Chronopost, Mondial Relay 26/8, UPS,
  UPS MaxiCode, DPD GeoLabel, GLS 11 chiffres, Vinted Go ; deux n° ⇒ rien ; EAN ⇒ rien ; R 50 achats au même titre ;
  A arrivée ; E la vraie route des e-mails exécutée ; P règle du PDF + relecture unique ; B branchements).
  Sur `origin/main` : **16 rouges**. `--prouve` : **9/9** mutations rougissent.
- Banc `scripts/bancs/scan-colissimo.cjs` (vraie caméra Chromium, codes générés par bwip-js, lus par le lecteur de
  l'app) : F 390 clair DataMatrix ⇒ l'achat n°37 parmi 50 au même titre ; G 1512 sombre Relais Colis égal ⇒ l'achat ;
  H/I : pastilles (voir B). Captures (données inventées) regardées.
- Audits voisins verts : scan-colis 52, scanner-universel 37, scan-retrait 19, arrivee-scan 44, scan-achat-suite 22,
  transporteur-pdf 34, transporteurs-parfaits 19, retour-parfait, logos-bordereaux 90.

### « Le statut doit se mettre à jour tout seul » — MESURÉ, côté EXTENSION
- `harvest_*_orders_purchased` ET `harvest_*_orders_sold` : **aucune** ligne écrite depuis le **23 nov. 07:13** (18
  comptes), alors que la même extension (5.459.1) écrit aujourd'hui profil, dressing, boîte et `harvest_*_suivi_*`
  (12:54). Les e-mails d'achat des 24–28 nov. n'ont donc pas leur achat dans la liste. Diagnostic du jour de l'appareil
  le plus récent : `import_deja_complet`, `suivi_vu_escrow`, `lectures_partagees_pas_lues` — **aucun** compteur
  `ventes_*`, `envoi_leger_*`, `fenetre_inchangee_*`, `commandes_nouveau_seul_*`, `ecriture_ratee_*` : la lecture des
  commandes ne part pas (ou ne range rien) sans le dire. À regarder par l'agent de l'extension :
  `rafraichirVentes` / `prendreGardeVentes` dans la visite, `incCommandes` (5.370, « seulement le nouveau » : un statut
  qui change sur une commande DÉJÀ connue n'est jamais relu tant qu'aucune nouvelle n'arrive), `commandesParServeur`.
- 59 achats des 45 derniers jours ont un statut non final ; 39 n'ont **aucun** n° de suivi connu (ni `harvest_*_suivi_*`,
  ni e-mail) : seule la relecture de la liste par l'extension peut les faire avancer. 12 ont un e-mail du transporteur
  « livré / disponible » plus récent que la liste.
- Rien n'est touché dans `vinted-sync-extension/` (domaine d'un autre agent).

## B. Les pastilles du menu

### MESURÉ (lecture seule, nombres seulement)
- Messages : 51 conversations non lues des 7 derniers jours (358 non lues en tout ; la règle du 16 oct.). Aucune n'a
  son fil capté (l'auteur du dernier message n'est pas su).
- Cloche : 146 non lues depuis le 20 nov. (`push_journal`, jamais « tout lu »), 114 des 7 derniers jours ; parmi elles
  **31 ouvrent Messages** (les offres : la même chose que les conversations non lues), 25 Ventes, 25 Achats (bordereaux,
  colis à retirer, retours — chacun déjà compté par la pastille de son écran).
- La bulle Messages du haut disait la part Vinted seule ; l'onglet, Vinted + eBay.

### Ce qui change
- Messages : UN nombre partout (bulle, onglet, colonne) = celui de l'écran (`pastilleMessages` : non lues de la semaine,
  retirées écartées, + questions eBay sans réponse).
- Cloche : les non lues des **7 derniers jours** qui n'ouvrent **ni Messages, ni Ventes, ni Achats**
  (`nombreNonLuesCloche`, src/journalNotifs.js). Le serveur range un index `[seq, minute, onglet]` à chaque entrée
  (api/_lib/journal-notifs.js `indexJournal`, ~3 Ko) : la cloche lit cet index projeté, jamais la liste. Journal d'avant
  (pas d'index) ⇒ l'ancien compte jusqu'à la prochaine notification. Sur ses chiffres du jour : 146 ⇒ ~33.
- La liste de la cloche ne change pas (tout y reste, « N non lues » dans la feuille).

### Preuves
- `node scripts/audit-pastilles-menu.cjs` : 13 verts ; `origin/main` : 13 rouges ; `--prouve` 6/6.
- Banc `scan-colissimo` H (390 sombre : bulle « 3 », la vieille et la lue écartées) et I (1512 clair, Argent : cloche
  « 2 », sans les 3 offres, ni les colis, ni le bordereau, ni le vieux rappel).

## Gestes de Julien
Aucun. (L'extension : voir « MESURÉ, côté EXTENSION » — à reprendre par l'agent qui la tient.)
