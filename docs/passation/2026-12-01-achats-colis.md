# 1er déc. 2026 — lot « achats-colis » : le point relais exact, le transporteur, Achats rangé par point ; filtres ; actions de la sélection

Branche `claude/achats-colis` (worktree `/home/user/wt/achats-colis`). **PR ouverte, PAS fusionnée** : Julien valide d'abord la
mesure et les captures (consigne du coordinateur).

## Les demandes (capture du tableau d'Achats à l'ordinateur)

1. « Pour les points relais, ce n'est pas assez précis du tout : il y a 3 Super U, ça ne suffit pas » — l'identité exacte du point
   (nom, adresse, identifiant et horaires s'ils sont connus).
2. « Le transporteur n'est même pas mis. »
3. « Réorganise mieux comment on voit les colis dans Achats, un peu dans le style des Annonces » : à retirer en tête, PAR POINT, puis
   en route, puis l'historique ; les colonnes vides (« — ») ne s'affichent pas.
4. (coordinateur, même capture) « La sélection ne sert à rien » : de vraies actions, « Relier » d'abord et seul bouton plein, les
   achats cochés passés un par un dans « Relier achats et ventes » ; Maj+clic, « Tout sélectionner », compteur.
5. (coordinateur) filtrer ET trier par marque, mots-clés, prix, couleur, taille, compte, statut, transporteur, point, période,
   vendeur ; « Compte » et « Statut » visibles, le reste sous « Filtres » avec un badge ; mémoire par appareil ; module réutilisable.
6. L'étiquette « Retourné à l'expéditeur · r… » coupée.
7. « Mis à jour il y a 20 jours » : pourquoi ?

## 1. Mesure (base de production, LECTURE SEULE, projections scalaires, nombres seulement)

| où | quoi | combien |
|---|---|---|
| `email_track_*` (504 lignes) | e-mails rangés par `api/email-inbound` | — |
| … Mondial Relay « disponible » | `lieu` « NOM, rue, CP VILLE » | 103 / 109 ont un lieu ; 90 avec code postal ; 80 en trois morceaux (nom, rue, CP ville) ; 30 rues avec numéro, 50 voies sans numéro (« Rue de … ») |
| … Vinted Go « disponible » | « Consigne Vinted Go, enseigne, rue » | 30 / 30 ont un lieu ; **0 code postal** ; 4 portent des horaires |
| … Chronopost « disponible » | « NOM, rue, CP VILLE » | 17 / 25 ont un lieu (tous avec CP) ; 11 portent des horaires |
| … e-mail Vinted de SA commande (`carrier: autre`, relié par sa conversation) | lieu complet, **jamais le transporteur ni le n°** | 80 / 80 ont un lieu avec CP |
| **identifiant du point** dans un e-mail | — | **aucun** |
| `transp_vinted_{n°}` (31) | suivi Vinted Go lu par le serveur | `pointId` 16, rue 15, ville ; jamais de CP |
| `transp_chronopost_{n°}` (29) | lecture chez Chronopost | nom + CP 24 ; jamais la rue |
| `transp_mondialrelay_{n°}` (110) | lecture chez Mondial Relay | aucun lieu ; horaires 26 |
| `harvest_{uid}_suivi_{tx}` (52) | n° + transporteur lus par l'extension | transporteur nommé 33 (MONDIAL 21, PRO-CARRIER 7, CHRONOPOST 3…) |
| `my_orders` (achats) | titre, prix, statut, date, conversation, photo | **ni marque, ni taille, ni couleur, ni vendeur** (taille + vendeur : détail de transaction, 35 achats ; couleur : nulle part) |

**Ce qui existait mais n'était pas montré** : l'ADRESSE (le lieu de l'e-mail en a une dans ~90 % des cas « disponible ») — la cellule
du tableau n'écrivait que le nom (« Super U ») et mettait l'adresse en infobulle ; l'identifiant du point Vinted Go (`pointId`) et
les horaires lus. Le transporteur était déjà pris des sources reliées ; il manque vraiment sur les achats reliés seulement par l'e-mail
Vinted (`autre`) — rien n'est deviné : « — » avec sa raison.
**Ce qui n'est capté nulle part** : l'identifiant d'un point Mondial Relay ou Chronopost (aucune source), le code postal d'une consigne
Vinted Go (ni l'e-mail ni le suivi ne le donnent).

**Pas d'extension dans ce lot** : la lecture du détail de transaction / du shipment de l'acheteur par REQUÊTE est contraire à la décision
du 1er déc. (« aucune requête directe à Vinted », `2026-12-01-lecture-par-page.md`) ; elle figure dans l'inventaire de la phase 2 (n° 3,
« ouvrir la conversation de la transaction ») — c'est là qu'il faut la faire, par la page.

### « Mis à jour il y a 20 jours » — la cause, MESURÉE

- La date affichée est la lecture de « Mes commandes » (`harvest_{uid}_orders_purchased.capturedAt`) **la plus ancienne des comptes qui
  ont un achat en cours** (règle du 29 nov.). Chez Julien : un compte lu le **11 nov.** porte 17 achats « en cours » ⇒ 20 jours.
- ⚠️ **Plus grave : AUCUNE liste de commandes (ventes ET achats) n'a été réécrite depuis le 23 nov. 07:13, sur les 18 comptes**, alors
  que le profil, le dressing, la boîte et le porte-monnaie sont réécrits aujourd'hui (1er déc. 18:28) par la même moisson. Ce n'est ni
  `updated_at` (§4.3 : `capturedAt` est bien lu, `harvestTs`), ni une autre ligne : l'écriture des commandes passe par la route
  `/api/compte?mode=commandes` (fusion légère, `commandesParServeur`) et ne range plus rien. Diagnostic impossible d'ici (journaux Vercel
  gardés 1 h, aucun diagnostic d'extension en base) — **à traiter dans un lot extension** : relever les compteurs `noterDiag`
  (`envoi_leger_*`, `fenetre_inchangee_*`, `ecriture_ratee_harvest_orders_*`) dans le panneau de diagnostic de l'extension chez lui.
  NB : `fenetre_inchangee` ne rajeunit jamais `capturedAt` (une lecture sans changement ne dit pas « lu à l'instant ») — c'est voulu
  côté serveur, mais cela fige aussi la date d'un compte calme.
- Dans l'app : la note nomme désormais le compte en cause (« Statuts de X lus il y a 20 jours : ouvre « Mes commandes » sur Vinted, sur
  ce compte »).

## 2. Ce qui change

- `src/achatsColis.js` (pur) : `pointsDesAchats` — l'identité des points de « À retirer » (`regrouperRelais` : nom propre + CP + RUE,
  consigne ≠ comptoir) **plus l'identifiant du point** (deux `pointId` différents = deux points, même nom, même adresse) ; un nom sans
  adresse reste seul ; `transporteurDAchat` — la première source reliée qui NOMME (« autre » n'en est pas un, jamais le nom du point) ;
  `rangerAchats` — À retirer par point (la date limite lue la plus proche en tête, « Point pas encore lu » à la fin), À renvoyer, En
  route, Historique ; `categorieAchat` y est déplacée (AchatsTableau la réexporte).
- `src/filtresArticles.js` (pur, réutilisable par « Relier achats et ventes ») : `filtrerArticles`, `optionsFiltre` (le compteur d'une
  option = la liste qu'elle montrerait, par la même fonction), `nombreChoisis`, `trierArticles` / `valeurTriArticle` (« pas su » en bas),
  mémoire par appareil `vrm_filtres_{id}`. La couleur lue dans le titre ne sert qu'à filtrer (dit « lue dans le titre »).
- `src/natif/ecrans/AchatsTableau.jsx` + `achats-colis.css` : un INTERTITRE PAR POINT (logo du transporteur, nom, adresse entière,
  « Point n° … », horaires lus, « avant le … » en gras et à l’accent de l’app à 2 jours ou moins (ni orange ni ambre), nombre) ; sous lui, la ligne garde son code (le point et la même date
  ne sont pas redits) ; trié autrement, le point entier revient dans la cellule ; colonnes Marque, Taille, Date limite (cachées, triables) ;
  étiquette d'étape courte, le libellé entier en infobulle.
- `src/natif/TableauTravail.jsx` (props facultatives, rien ne change ailleurs) : `menusPlus` (« Filtres · N »), `menuTri` (« Trier »),
  `videVisibles` (colonne vide sur les lignes MONTRÉES ⇒ repliée), Maj+clic sur les cases, « Tout sélectionner (N) », icônes des actions,
  `directesMax`, `directesPossibles` (la 1re action toujours en bouton ; ensuite seulement ce qui est possible ; le reste sous « Plus »,
  éteint avec sa raison).
- `src/ecrans/Comptabilite.jsx` : lignes du tableau avec le point exact (e-mail relié, sinon conversation de SA commande, complété par le
  suivi du transporteur du MÊME n°), horaires, champs de filtre ; « Compte » et « Statut » visibles, Période + 7 critères sous « Filtres » ;
  actions : **Relier** (plein, ouvre « Relier achats et ventes » sur le 1er coché, les suivants un par un après chaque liaison — file
  `fileRelierA`, remontée par `key`, sans toucher `RelierGlisser.jsx` de l'autre lot), Codes (feuille code + QR), Retiré, Prix d'achat
  (éteint : « lu sur Vinted »), Vinted (un seul), Exporter (CSV, + transporteur, point, n° de suivi), Masquer. Téléphone : la sélection
  (appui long, existante) met aussi « Relier » en premier, même file.
- Icônes `trier`, `sortir` ; textes en 5 langues (`src/i18n/langues/*/achatsColis.js`) ; « Quoi de neuf » `achats-colis-points`.

### Correctifs avant validation (coordinateur, 1er déc.)
- Ni orange ni ambre (décision du 23 nov.) : la date qui presse = le gras + l'accent de l'app (`--n-accent`), l'étiquette « À retirer »
  / « À renvoyer » prend le ton `accent` ; plus aucune référence `--n-ambre` dans les styles d'Achats. Banc K8 : aucune teinte chaude.
- La colonne s'appelle « Code de retrait » (chiffres tabulaires) : le point reste dans l'intertitre, le filtre et la colonne « Point
  relais » (cachée par défaut, triable). Ordre visible : Article, Prix payé, Date, Transporteur, N° de suivi, Code de retrait, Statut.
  Vérifié : audit-couleurs-anciens-ecrans 0 rouge, banc contraste-clair 52/0, achats-colis 36/0, achats-suivi 28/0.

## 3. Preuves

- `scripts/audit-achats-colis.cjs` : **27 verts** ; sur origin/main (`--racine`, arbre `git archive`) **1 vert, 26 rouges** (le vert :
  E2, la règle « — avec sa raison » qui existait) ; `--prouve` **10/10 mutations rouges** (« autre » accepté, identifiant ignoré, regroupé
  par nom, rue hors identité, « sans point » mêlé, En route avant, compteur faux, « pas lu » sous une valeur vide, « pas su » en tête,
  marque par début de mot).
- Banc NOUVEAU `scripts/bancs/achats-colis.cjs` (données inventées : 3 « Super U » au même CP, une consigne Vinted Go avec `pointId`) :
  **32 verts** (1512 et 390, clair et sombre). Captures regardées.
- Bancs voisins : `achats-suivi` 14/14 (mis à la règle : recherche, point lu dans l'intertitre), `relier-achats` 68/68,
  `colis-non-retire` 40/40, `annonces-actions` OK ; `app-tableaux` rouge (esbuild, `logo-site.css`) — LE MÊME rouge sur origin/main.
- Audits : tdz, variables, icones, quoi-de-neuf, colis-non-retire, style-vintex, traduction, relais-carte, les 43 audits qui lisent
  TableauTravail / AchatsTableau / Comptabilite : verts.

## ÉTAT À LA REPRISE

- PR ouverte, non fusionnée (attente de Julien). Pour fusionner : vrai `git merge origin/main`, `npm run build`, audits, PR → merge.
- Reste : (a) la panne des commandes depuis le 23 nov. (lot extension, cf. §1) ; (b) l'identifiant des points Mondial Relay / Chronopost
  et le CP des consignes Vinted Go : aucune source ; (c) la lecture du détail de transaction par la page (phase 2 n° 3) donnerait taille,
  vendeur, transporteur ; (d) « Relier achats et ventes » peut prendre `src/filtresArticles.js` (lot `relier-filtres`).
