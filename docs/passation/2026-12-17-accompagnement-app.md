# 17 déc. 2026 — L'accompagnement dans l'app

Julien : « fais peut-être sur l'accompagnement de l'utilisateur dans l'app », « que tout soit beaucoup plus accompagné »,
« comment les utilisateurs vont savoir qu'il faut se connecter à Leboncoin, eBay, Vestiaire », puis « de beaux interrupteurs,
un bel accompagnement, de bonnes explications, pas trop de texte parce que ça sert à rien, pouvoir tout contrôler soi-même,
intuitif et clair, inspire-toi d'Apple et de l'app actuelle ».

Branche `claude/accompagnement-app-17dec`. Rien de deviné, aucune donnée de production touchée.

## Ce qui est livré

### 1. « Premiers pas » : trois gestes de plus, cochés seuls
`src/premiersPas/regle.js` (`etapesGestes`, `ETAPES_GESTES`), `usePremiersPas.js` (`lireGestesPremiersPas`, `useGestes`),
`PremiersPas.jsx` (groupe « Tes premiers gestes », `data-pp-gestes`).

| geste | « fait » quand (lu, jamais deviné) | sinon | le bouton |
|---|---|---|---|
| Un prix d'achat | au moins un prix dans `vinted_buyprice_by_num` | « attend » sans article · « à faire » avec articles · « pas su » si les articles ne se lisent pas | « Poser un prix » → la saisie en série (`ouvrirCompleter({sujet:'achat'})`) |
| Un premier bordereau | `vinted_bords_printed` / `vrm_vc_imprimes` non vides | « à faire » si `vrm_colis_aposter` > 0 · « attend » sinon | « Mes colis » |
| Ton statut pour l'URSSAF | `vinted_regime` choisi (le régime n'est jamais deviné) | « à faire » | « Choisir mon statut » → Paramètres, régime |

Trois états partout : nuage en cours ⇒ « lecture » ; lecture du nuage ratée (`etatNuageLu()` = `passu`, nouveau, exporté
d'App.jsx) ⇒ les trois gestes « pas su », jamais « à faire » ni « fait ». Relu sur `vrm:save` de ces clés, `onCloudReady`,
`onSyncChange` (anti-rebond 120 ms).

Les étapes « sites » (Vinted, Leboncoin, eBay, Vestiaire, extension…) existaient déjà : elles disent à chacun de se
connecter à chaque site — la question de Julien.

### 2. Le « ? » de chaque onglet du téléphone
Les cinq onglets v4 (Aujourd'hui, Annonces, Ventes, Achats, Argent) n'avaient plus de « ? » (mesuré sur les captures de
l'audit UX d'un compte neuf). `Natif.TetePage v3` prend `aide` (rendu juste après le grand titre, `data-v3-aide`, 44 px,
couleur `--n-encre-2`, sans fond) ; App.jsx lui passe `<AideEcran cle=…/>` (feuille d'aide existante, chargée à la
demande : 3 à 5 étapes, petite animation, questions). Pas de visite guidée, rien à l'ouverture. La maquette validée
permet « deux ronds au plus » dans la barre : le « ? » est à côté du titre, pas dans les ronds.

### 3. L'astuce d'un geste caché (une par écran, une fois)
`src/accueilReste/Astuce.jsx`. Annonces (« Glisse une annonce à gauche : ses gestes »), Ventes à envoyer (« … : imprimer »),
Achats à retirer (« … : retiré »). Un dessin au trait + une phrase ≤ 8 mots + « OK » (44 px, `sb-lien`).
Au doigt seulement, compte neuf seulement (≤ 30 j ; date pas sue ⇒ jamais), quand le nuage est déjà lu, décidée UNE fois au
montage (rien n'arrive après coup, rien ne bouge) ; vue notée tout de suite dans les aides du COMPTE
(`vrm_aides_accueil.astucesVues`, synchronisé) ⇒ jamais revue, même sur un autre appareil. Jamais sur une liste vide.

⚠️ Julien a décidé le 15 nov. (« enlève les écritures ») de retirer les phrases sous les titres. Les astuces ne sont PAS ces
phrases : un geste qu'aucun bouton ne montre, une fois, coupable. S'il ne les veut pas : Paramètres → Aide → « Astuces des
gestes » (ou retirer les trois `<Astuce>`).

### 4. Tout se coupe soi-même : Paramètres → Aide
`ReglagesAidesAccueil` passe à l'interrupteur iOS partagé (`InterrupteurNatif` importé de `src/natif/Rangee.jsx` ; sur la
branche `claude/finitions-interrupteurs-17dec`, Rangee.jsx réexporte `src/natif/Interrupteur.jsx`, même API — l'import
suit sans changement). Deux interrupteurs neufs : « Astuces des gestes » (`off.astuces`) et « Premiers pas »
(`off.premiersPas` ; le rallumer efface aussi le masque `CLE_BIEN_DEMARRER`). Coupé ⇒ la carte d'Aujourd'hui ne se montre
plus (`carteAMontrer(..., coupe)`), la page « Premiers pas » reste joignable.

### 5. Le tuto « VRM sur l'écran d'accueil » (demande ajoutée par Julien le 17 déc.)
« quand la personne crée son compte, un tuto pour mettre l'application sur l'écran d'accueil, c'est souvent sur Safari sur
iPhone ». Bâti sur l'existant (`src/aideInstallation.js`, `src/guideIphone.js`, `beforeinstallprompt` gardé par
`src/main.jsx` dans `window.__vrmInviteInstallation`), sans le remplacer.
- Règle pure `src/installer/tuto.js` : `casInstallation` → `installee` · `iphone-safari` (iPhone, iPod, iPad en « Macintosh »
  tactile) · `iphone-autre` (Chrome/Firefox/Edge sur iPhone, Instagram, Facebook, l'app Google, Gmail…) · `android-invite` ·
  `android` · `null` (ordinateur). `menuSafari` : `Version/26` ⇒ « ⋯ puis Partager » (iOS 26 range Partager sous « ⋯ ») ;
  plus ancien ⇒ Partager en bas ; pas su ⇒ les deux dits.
- Étape `installer` de « Premiers pas » (`etapesInstaller`), en tête des premiers gestes, seulement au téléphone/tablette ;
  `installee` ⇒ « fait », seule (relue sur `appinstalled`, `display-mode` qui change, retour sur la page).
- La feuille `src/installer/TutoInstaller.jsx` (+ `tuto-installer.css`), chargée à la demande par `src/installer/Hote.jsx`
  (React.lazy) au premier toucher, depuis « Premiers pas » ou Paramètres → Aide → « Installer l'app » (à l'ordinateur, une
  ligne : l'icône d'installation de Chrome). iPhone Safari : 3 étapes, chacune un dessin de Safari (SVG, aucun logo ni
  capture) + une ligne ; l'encre seulement sur le bouton du geste, halo qui respire ; flèche « En bas de Safari » ; autre
  navigateur : « Ouvre vrm.center dans Safari » + « Copier le lien » ; Android : « Installer » (l'invite du navigateur) ou
  « ⋮ puis Installer l'application ». Mouvement réduit ⇒ tout posé.
- Preuves : `audit-premiers-pas` §I (I1–I13) + 6 mutations ; banc §T (UA iPhone Safari 18 et 26, Chrome iOS, Android,
  `navigator.standalone`), `BANC_MUTATION=tuto`.

### 6. États vides
Déjà faits (banc `etats-vides.cjs`, « pas su » ≠ « rien » sur Annonces v4, Ventes, Achats). Rien de plus ici.

## Audit UX du 17 déc. (`audits/ux.md`) — ce qui est traité ici

- **n° 2 (S1.2)** : sur iPhone, le parcours (`src/parcoursNouveau/Demarrage.jsx`, page Extension en mode Orion) dit en une ligne
  ce qu'est Orion (`dm.ext.orionQuoi`) et propose « VRM sur l'écran d'accueil » (`data-dm-tuto-installer`) qui ouvre le tuto.
- **n° 3 (S1.3)** : une extension en retard (`etatBrancher` : installer `fait` + raison `maj`) n'est plus jamais « Fait » :
  Premiers pas la remet « à faire » (`pp.s.extension.maj`, `depuisBrancher`, audit A13 + mutation `maj-vaut-fait`) et le pas
  à pas de Brancher l'affiche « À mettre à jour » (`data-br-vue="maj"`, `br.e.maj`).
- **n° 9 (S2)** : la bulle de visite (`visiteAuto`) ne part plus tant qu'une carte de guidage est à l'écran
  (`SEL_GUIDAGE` dans `AccueilReste.jsx`) ; « Relier un site » (GuideDemarrageApp) est une liste de rangées-boutons
  (`data-guide-sites`, `data-guide-site`), plus des chemins en texte.
- **n° 20** : les états vides « Relier un compte » (Annonces, Statistiques ×2, Argent) prennent le motif de Ventes :
  `div.vrm-vide-plein[data-vide-geste="relier"]` + `BoutonBlanc` + `commun.relierCompte` (attributs `data-*` gardés).
- **n° 27** : à ≥ 1024 px le pied du parcours suit le contenu (`.dm-corps { flex: 0 1 auto }`), il ne colle plus au bas de la fenêtre.
- **n° 8/10 (UNE couche, UN compte) : FAIT sur décision du coordinateur.** « Bien démarrer » (3 étapes) est retiré :
  `BienDemarrerApp` ne pose plus que `CartePremiersPas` (src/App.jsx) ; la carte porte « Me guider » (`data-pp-guider`) qui
  ouvre Premiers pas ; l'interrupteur « Premiers pas » (Paramètres → Aide) et le « × » (`CLE_BIEN_DEMARRER`) restent les
  seuls réglages. Les bancs `ux-reglages` §B et `premier-contact` §C et l'audit `demarrage-guide` G8 sont RÉÉCRITS sur la
  règle à une liste (la règle change parce que le produit change) ; le module src/bienDemarrer/ (règle, accompagnement,
  textes) reste vérifié par son audit, il n'est plus rendu.

## Revue du coordinateur (17 déc., soir)

- **Tuto** : marges de 16 px de la feuille ; l'étape 3 montre l'icône de VRM elle-même (`public/vrm-apple-touch-icon-v5-152.png`,
  coins arrondis), plus un « V » qui se lisait comme Vinted.
- **Offert à l'inscription** : `tutoAOffrirInscription` (src/installer/tuto.js, pur) — iPhone/iPad dans Safari, pas installée,
  compte de moins de 2 jours, jamais déjà offert (rangé « vu » dans `vrm_aides_accueil.astucesVues.tuto_installer`, AVANT
  d'ouvrir), astuces pas coupées, ni exemple ni propriétaire (« pas su » ne vaut pas « non »). C'est la coque qui
  l'offre (src/App.jsx, `OffreTutoInscriptionApp`, monté à côté du parcours d'un nouveau) dès que la base est prête et le
  propriétaire SU « non » : au premier écran après l'inscription, quel qu'il soit (le parcours plein écran n'est pas toujours
  ouvert), jamais par-dessus une étape reprise du parcours (`bloque`) ni depuis Paramètres. Un seul hôte ouvre la feuille (le dernier monté, src/installer/Hote.jsx). Audit
  I14–I18 + 4 mutations ; banc partie I (iPhone Safari : s'ouvre une fois, rechargé plus jamais ; Chrome iPhone, Android,
  ordinateur : jamais).
- **Premiers pas** : l'étape « Installer l'extension » a le bouton « Installer » (geste `extension`) et l'icône `puzzle`
  (Lucide, ajoutée à `ICON_PATHS`) ; le texte du robot est posé à plat (plus de boîte grise dans la carte).
- **Les sites** : groupe « Relier tes sites » (`data-pp-sites`, `ETAPES_SITES`), une rangée par site CHOISI, titres = le nom du
  site, chacun son geste (eBay : connexion officielle ; Leboncoin « Mes annonces », Vestiaire, Vinted : ouvrir le site avec
  l'extension). Aide d'Annonces et d'Achats : « Relie tes sites… » (scripts/aide-contenu.cjs, régénéré). Accord avec l'agent
  « Mes sites » : sa rangée « Mes sites » (`data-ms-entree="premierspas"`) devient la DERNIÈRE rangée de `data-pp-sites`, faite
  par la branche qui fusionne en second.
- **Bandeau d'essai** : une phrase (« Essai gratuit jusqu'au 20 décembre », `abo.rappel.court*`), la phrase entière sous
  « Pourquoi ? » (`texteRappelEssai` inchangé) ; le banc `abonnement-propre` lit le texte entier du bandeau et la phrase courte.

- n° 1, 5, 6 : agent « Mes sites » (`claude/brancher-sites-17dec`).

## Mots partagés (avec les agents « brancher les sites » et « robot accompagne »)
« Premiers pas », « Mes sites », « Maintenant », « Fait », « Pas su ». Le nom de l'onglet « Mes sites » n'était pas encore
fusionné : les gestes pointent sur les écrans existants (Colis, Paramètres → régime, saisie des prix).

## Après la 2ᵉ revue (17 déc., fin d'après-midi)
- « Offert » est rangé sous `astucesVues.tuto_installer` : l'ancien nom `tuto-installer` était ÉCARTÉ par le filtre des noms
  d'astuces de `lireAides` (`/^[a-z_]{2,20}$/`), donc effacé au geste d'aide suivant ⇒ le tuto pouvait revenir. Audit I19.
- Étape courante de Premiers pas prise DANS L'ORDRE : une étape d'avant encore en lecture ⇒ aucune (« Je vérifie… ») ; avant,
  le robot montrait « Adresse e-mail » puis sautait en arrière sur « Installer l'extension ». Audit A2c.
- Harnais des bancs (`scripts/bancs/_ux-harnais.cjs`) : un PATCH s'applique à la ligne de son URL (`id=eq.main`), comme
  Supabase ; avant, l'écriture de l'app était « acceptée » sans être gardée, et un rechargement la perdait (B3, I2, A4).

## Après la 3ᵉ revue
- UN « N sur M » : la page Premiers pas et la carte d'Aujourd'hui reçoivent les mêmes comptes écartés (`ecartePremiersPas`,
  src/App.jsx ; `panel_accounts_off` relu par la coque). Audit D4g, banc C4.
- Carte : robot, titre entier, phrase courte (`pp.c.*`, une ligne à 390), chevron ; la carte ENTIÈRE ouvre Premiers pas
  (« Me guider » retiré, il coupait le titre). Sans compte, la carte suit la gouttière de l'écran (22 px), comme le bandeau
  d'essai sur Aujourd'hui (téléphone). Banc C1–C3.
- Bandeau d'essai : UNE rangée (la phrase, la pilule « Gérer », le ×) ; le détail (jours, prix, « sauf si tu résilies ») est
  dans la feuille de « Gérer », avec « Voir mon abonnement ». Banc abonnement-propre suivi.
- Le bouton du robot n'a une flèche (`sortir`) que quand le geste ouvre un autre site. Banc C5.

## Preuves
- `node scripts/audit-premiers-pas.cjs` : vert ; `--prouve` 12/12 (4 mutations neuves : prix sans prix, bordereau à poster,
  URSSAF deviné, nuage KO ⇒ fait).
- `node scripts/audit-accueil-reste.cjs` : §U neuf (astuces : compte neuf, coupables, vues pour de bon ; interrupteur Premiers
  pas ; ≤ 8 mots) ; 2 mutations neuves rouges. ⚠️ La mutation existante « la retenue disparaît » vise `src/App.jsx` alors que
  le code vit dans `src/ecrans/Comptabilite.jsx` : elle passe déjà inaperçue sur origin/main (pas de ce lot).
- `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-boutons-natifs`, `audit-icones`, `audit-has-non-sujet` : verts.
- Banc `scripts/bancs/accompagnement-app.cjs` (390 et 1512, clair et sombre) : N compte neuf rien · P en partie · F tout
  réglé et éteint (rien ne se montre) · X base injoignable ⇒ « pas su » · A l'astuce une fois au doigt, jamais à la souris.
  `BANC_MUTATION=aide|astuce` le rougit ; `BANC_DIST=<build d'origin/main>` le rougit (pas de « ? », pas de gestes).
- Captures : `/tmp/claude-0/s/042132025297/scratchpad/accompagnement/` (hors dépôt).

## Après la 4ᵉ revue
- Bandeau d'essai sur UNE ligne : « Essai jusqu’au 20 déc. » (`abo.rappel.court`, date courte `dateLangueCR`, 5 langues) ;
  le détail (prix, date du prélèvement) dans une feuille ouverte par « Gérer ».
- « Gérer » = `<button class="sb-touche">` nu. Pourquoi l'ancienne règle perdait : un `Natif.Bouton` porte son libellé dans un
  `<span class="n-bouton-libelle">` qui a SA taille (17 px) ; la taille posée sur le bouton n'atteignait jamais le texte. Plus
  aucun `!important`. Banc accompagnement C3d : taille et graisse calculées = celles d'un `.sb-touche` témoin (14 px, 600 —
  la taille réelle de la forme dans studio.css, pas 15).
- « Installer » (le plein de Premiers pas) = `.sb-btn-plein sb-btn-plein--barre`. Ses coins à 8 px viennent de la règle
  « net et plat » (finitions.css, couche vrm-net) qui s'applique à TOUS les pleins hors Aujourd'hui : pas touchée ici.
- L'étape en cours dite UNE fois : le robot la dit, sa rangée n'est plus dans la liste. Pour que rien ne saute (CLS 0),
  la place est tenue aussi pendant sa lecture (`etat.place`, regle.js ; audit A2d) : aucune rangée ne revient le temps d'un
  « Je vérifie… ». Bancs premiers-pas D7, accompagnement C5b ; ux-reglages B10 lit l'étape du robot.
- Prix / bordereau « en attente » (aucun article, aucune vente) mènent quand même à leur écran (banc premiers-pas D9).
- Carte et écran capturés dans la MÊME session (banc accompagnement C-carte puis toucher, C-ecran ; C4 : même « N sur M »).
- Carte d'Aujourd'hui : 30 px au-dessus d'elle, l'écart de la page entre deux blocs (`.n-v4-rep`) — banc premiers-pas S9.
- Le robot suit l'ORDRE DE L'ÉCRAN (« Étapes », puis « Relier tes sites », puis « Tes premiers gestes » : e-mails avant Vinted,
  décision du coordinateur) : l'étape suivante est la rangée d'en dessous, rien ne saute quand l'extension arrive (S7, audit A2e).
- La rangée tue est FIGÉE une fois les lectures finies (`fige`, PremiersPas.jsx) : deux étapes qui se cochent ensemble sous ses
  yeux (l'extension arrive déjà branchée) ne font revenir ni partir aucune rangée ; la nouvelle étape en cours garde sa rangée,
  marquée « Maintenant » (même hauteur), jusqu'à la prochaine ouverture. L'ordre de l'écran seul laissait 0,0075 de CLS.
  Le bloc du robot porte l'état de la rangée tue (`data-pp-tue`, `data-pp-tue-etat`) pour les bancs.
- Aucun contour sur Premiers pas : le robot et les groupes, fond calme seulement (`[data-premiers-pas] .n-groupe-carte`, banc C7).
- « Gérer » finalement en `.sb-lien` (texte seul, centré dans la rangée de 44 px, 8 px de cible de chaque côté) : en `.sb-touche`,
  la règle vrm-net lui donnait hors d'Aujourd'hui un bloc gris collé aux bords du bandeau. Bancs C3d (taille = `.sb-lien`), C8.
- abonnement-propre : les rouges restants (aperçu « extrait net », « aucune action ») sont aussi rouges sur origin/main.

## Gestes de Julien
Aucun. À voir : les captures ; dire s'il garde les astuces (sinon un interrupteur suffit).
