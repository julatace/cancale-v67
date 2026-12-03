# 1er déc. 2026 — La page d'accueil publique refaite (`claude/accueil-public`)

Julien : « commence à faire l'écran d'accueil ». La page publique de vrm.center (src/Accueil.jsx) montrait
encore l'ancienne « Ma journée » bleu nuit (captures du 15 nov.), un film de 45 s de la même époque, et une
image de partage bleue. Ajouts validés par Julien en cours de lot (via la coordination) : « aucune friction »,
« Voir en exemple » = la vraie app en mode exemple, un emplacement « Ils utilisent VRM » pour de VRAIS avis
seulement, une ligne parrainage, pas de code promo.

## Ce qui est fait
1. **Identité EN SERVICE** (src/natif/jetons.css, décision du 26 nov. « 14 en sombre, 15 en clair ») recopiée
   dans `src/accueil/accueil.css` (réécrite) : clair = monochrome (blanc, cartes #F3F3F3, encre #000,
   secondaire #555, plein à l'encre) ; sombre = graphite #22262B, cartes #2E3339, plein vert #5BD68F. Plus
   aucun bleu, ni violet, ni rouge, ni capitales. Inter (déjà chargée par la page).
2. **Premier écran** : pour qui (pictos des 4 sites), la phrase (h1 inchangé : le banc la lit), ce qu'elle
   couvre, UN plein « Essayer gratuitement · 7 jours » (`accueil.cta.essayerJours`, pluriel), « Voir en exemple »
   (`/?exemple`, la vraie app sur données inventées ; le bandeau de l'app propose déjà « Créer mon compte »
   quand on y entre sans compte — `exempleSansCompte`), le prix des CGV, l'essai, le prérequis ; à droite
   l'ordinateur (fenêtre) + l'iPhone devant + trois étiquettes animées en CSS (bordereau, code de retrait,
   N° de rangement : chacune une fonction réelle). « Voir VRM en 45 s » gardé.
3. **Six bénéfices** (grille de tuiles, texte d'une phrase + l'app qui dépasse) : numéros (écran **Stock**,
   « À ranger » et les plaques N°), bordereaux (Ventes · À envoyer), codes de retrait (Achats · À retirer),
   **ton vrai bénéfice** (un schéma vente / achat / bénéfice SANS AUCUN CHIFFRE, « prix manquant : au moins »),
   compta et URSSAF (Argent), plusieurs comptes (Annonces : Toutes · Vinted · Leboncoin). Les textes
   `accueil.moment.*.texte` raccourcis à une phrase (5 langues) ; les anciens `point1/point2` ne sont plus
   affichés et vivent maintenant avec l'app (`src/i18n/langues/<l>/accueilPoints.js`, hors du fichier
   d'entrée ; audit-traduction C3 les exige toujours).
4. **Trois étapes** (Crée ton compte · Ajoute l'extension · **Vois tes chiffres**), trait qui se dessine ;
   le calculateur du temps gagné (estimation) ; la confiance resserrée (4 phrases, les 2 automatismes) ;
   les offres Solo 16,99 € / Pro 19,99 € (montants des CGV, phrases d'OFFRES) ; FAQ ; plaque de fin ; pied légal.
5. **Aucune friction** : sur iPhone, `data-cta-collant` = le plein en bas d'écran dès que celui du haut est
   sorti, effacé quand celui de la fin arrive (jamais deux pleins à l'écran) ; sur ordinateur, la barre du
   haut le propose (inchangé). L'inscription était déjà en UN écran (prénom facultatif, e-mail, mot de passe,
   Google/Discord si activés), sans carte bancaire (`ACCES_OFFERT`, mesuré : `abonnement_obligatoire` = '0').
6. **Parrainage** : « Invité par un vendeur ? Avec son lien, −10 % sur ton premier mois payé. » — la règle
   d'`api/_lib/parrainage-regle.js` (`REMISE_FILLEUL_POURCENT`). Montrée tant que `PARRAINAGE_PUBLIC` (nouveau,
   src/accueil-reglages.js) vaut `true` : programme MESURÉ ouvert le 1er déc. (`vrm_reglages.parrainage` = '1',
   lecture seule). Le jour où il ferme : `false`.
7. **Avis** : seulement ceux de `GET /api/compte?mode=avis&vue=publics` (PR #1589, lot avis-clients : choisis
   par Julien ET acceptés par leur auteur), lus par `src/accueil/avis.js` à l'approche des offres, jamais au
   premier affichage, sans session ; vide, refus, mal formé ⇒ la section n'existe pas. Prénom + texte + mois,
   jamais d'étoile. Tant que #1589 n'est pas en ligne, la route répond autre chose ⇒ rien n'est montré.
8. **Formule annuelle** : absente du code au 1er déc. (aucune `annuel` dans `api/_lib/plan-offres.js`) ⇒ pas
   de Mensuel/Annuel. À ajouter quand le lot de la formule annuelle sera sur main (cartes `data-offre`).
9. **Captures refaites** (`scripts/accueil-captures.cjs`, mode exemple, réseau coupé) avec une **horloge fixe**
   (`HORLOGE_DEFAUT` 26 nov. 10:30 : le 1er du mois laissait Argent vide ; `HORLOGE=non` pour l'heure réelle).
   `messages` retirée (l'encart « Extension pas joignable » de l'exemple), `numeros` = Stock, `comptes` =
   Annonces. **Image de partage** (`scripts/accueil-og.cjs`) au blanc/encre. **Film de 45 s** retourné dans
   l'app actuelle (cibles reprises de la PR #1320 : `[data-vn-plus]`, `[data-eg-article="vinted#7103"]` ;
   scène des films au blanc dans `scripts/films/_commun.cjs`) — 39,6 s, 1,23 Mo, sous-titres 5 langues.

## PR #1320 (`claude/tutos-design`)
Pas fusionnée dans ce lot : elle refait aussi les e-mails, le centre d'aide et 5 tutos sur l'apparence « gris
clair » du 24 nov., remplacée depuis par le monochrome du 26 nov. ; ses images seraient à refaire. Repris
d'elle : les cibles du film de 45 s. `audit-captures-a-jour` n'existe que sur elle (pas sur main).

## Preuves
- Banc `scripts/bancs/accueil.cjs` (390/1512, clair/sombre) : voir « ÉTAT À LA REPRISE » pour les chiffres.
  Nouveaux blocs : `avis` (seuls les avis complets de l'API, aucune étoile, rien sur 503 ni sur liste vide, rien
  demandé avant le défilement) et `collant` (un seul plein en haut, au milieu, à la fin ; collant ≥ 44 px). La
  règle « la page ne lit rien en base » est portée : UNE lecture permise, les avis publics, une fois au plus.
- Poids (mesuré sur le même arbre, fichiers de main remis le temps d'une construction) : main = entrée 34,0 Ko
  gzip, 430 Ko avant défilement (4G lente), LCP 4G 2 592 ms — déjà rouges sur main (budgets 26 Ko / 400 Ko).
  Ce lot : voir ci-dessous (jamais pire que main).
- Audits verts : traduction, confiance-publique, accueil-navigateurs, vendeur-generaliste, plans-solo-pro,
  comptes-sup, temps-gagne, textes-courts, vocabulaire-article, chrome-en-dur, style-vintex, accueil-nouveaux,
  accueil-demo, lancement, stockage-sur. `audit-coherence` rouge sur main aussi (capacités d'extension, sans lien).

## Touchers de l'accueil à « Aujourd'hui » (compte neuf, iPhone 390, base inventée, inscription sans confirmation d'e-mail)
5 touchers, ~17 s : « Essayer gratuitement · 7 jours » → champ e-mail → champ mot de passe → « Créer mon compte »
→ « Plus tard » (le parcours « Bien démarrer » s'ouvre seul sur Aujourd'hui, décision du 20 nov.). Avant : 5 aussi
(même chemin) ; ce qui change : depuis le milieu de la page, le bouton est sous le pouce (collant), au lieu de
la barre du haut. Pour descendre à 4 : ne plus ouvrir « Bien démarrer » d'office (le proposer en carte) — décision
de Julien à prendre. Si la confirmation d'e-mail obligatoire est activée chez Supabase (geste attendu de Julien),
il faut en plus ouvrir l'e-mail et toucher le lien : c'est le seul aller-retour qui reste.
Script : scratchpad `outils/touchers.cjs` (faux service d'inscription, aucune requête hors de la machine).

## ÉTAT À LA REPRISE
- Branche `claude/accueil-public`, PR ouverte, **NON fusionnée** : attendre la validation de Julien sur les
  captures (consigne de la coordination).
- Banc accueil après fusion de main : **203 verts, 3 rouges**, les trois déjà rouges sur main et sans lien
  (entrée 34,5 Ko > 26 ; 426 Ko avant défilement > 400, main 430 ; « film fonction pure du temps »). LCP 4G
  lente 1 960 ms (main 2 592 ms). Aucun débordement 390/1512, contraste 4,5:1, aucun texte < 12 px, 44 px au doigt.
- ⚠️ Disque de la machine plein à 99–100 % pendant le lot (autres agents) : un second arbre pour main n'a pas
  pu être créé ; les mesures « avant » ont été faites dans le même arbre.

## REPRISE DU 1er DÉC. APRÈS-MIDI — corrections, puis « un accueil incroyable » (Julien)
1. **Corrections validées** (avant le changement de cap) : UNE ligne sous les boutons, « 7 jours gratuits, puis
   16,99 €/mois · sans engagement » (`accueil.prix.ligneCourte`, plurielle) ; le prérequis (l'extension sur
   l'ordinateur) descendu dans les étapes (`data-prerequis` gardé, en bloc) ; les étiquettes ne cachent plus aucun
   écran (posées sous la scène ; une seule sur iPhone). Banc et audit-accueil-navigateurs portés sur cette décision.
2. **Changement de cap — NE PAS FUSIONNER** : « vraiment incroyable, irréprochable, parfait », vidéo à voix plus tard.
   - **Titre** (≤ 6 mots), trois propositions : « Vends plus. Range sans erreur. » (écarté : « vends plus » est une
     promesse que l'app ne prouve pas) · « Ta revente, sans jamais te tromper. » · **« Toute ta revente, enfin
     rangée. »** (gardé : vrai, court, double sens « rangée » = en ordre / dans son carton). Clé `accueil.hero.titre`
     (même clé : banc `traduction`), 5 langues ; la phrase dessous nomme les quatre plateformes et ce que VRM couvre.
     Le banc juge désormais « h1 ≤ 6 mots » et « Vinted, Leboncoin, colis, compta » dans la phrase du premier écran.
   - **Direction** (references-design) : produit en musée et une idée par section (Apple), page = prolongement de
     l'app à filets fins (Raycast), titres serrés à forte échelle (Linear), profondeur douce (Stripe) — couleurs de
     l'app seulement. Héros centré (h1 jusqu'à 104 px, −0,055 em, `text-wrap: balance`), scène ordinateur + iPhone avec
     halo, ombre au sol et reflet sur le verre ; apparitions 8 px ; parallaxe discrète liée au défilement
     (`animation-timeline: view()`, CSS seul, rien sans elle) ; micro-interactions (survol −1 px + ombre, appui 0,97).
   - **Trois idées en grand** (numéros, bordereaux, compta : une ligne chacune, une grande image), puis trois tuiles
     (retraits, vrai bénéfice, plusieurs comptes).
   - **Section vidéo** sous le héros (`src/accueil/AccueilVideo.jsx`, morceau à part) : affiche (image du film), gros
     rond lecture, durée, fenêtre `<dialog>`, `playsInline`, `preload="none"`, WebM puis MP4, 5 pistes WebVTT (UNE
     montrée : celle de la page), transcription (texte des sous-titres) sous un repli. **Une constante**
     `src/accueil/video.js` ; en attendant : le film de 45 s (40 s, sans voix), dit « Voir VRM en 40 s ». WebM fabriqué
     (`film-45s.webm`, VP9, 1,25 Mo), affiche `film-45s-affiche.webp`. `audit-accueil-video.cjs` (+ `--mutation`,
     7 mutations rouges ; rouge sur main : la constante n'existe pas) ; `audit-aide-videos` porté sur la constante.
   - **docs/video/** : `script-voix-off.md` (~270 mots, 9 blocs), `decoupage.md` (plans + liste de tournage),
     `README.md` (deux chemins, musique, pipeline). ⚠️ Julien n'a aimé AUCUNE voix de synthèse (échantillons
     retirés) : (a) une vraie voix humaine — la sienne au téléphone, ou un comédien voix off payé une fois (brief
     prêt : ton, durée, script, WAV 48 kHz, droits web) — ou (b) sans voix, musique et grands textes à l'écran. La
     constante distingue `son` (piste audio : voix ou musique, lue avec le son) et `voix` ; l'audit le vérifie.
3. **Preuves** : banc accueil **212 verts, 2 rouges** — les deux déjà rouges sur main (fichier d'entrée 34,1 Ko > 26 ;
   main ~34,0 · « film fonction pure du temps ») ; 4G lente : 388 Ko avant défilement (main 430), LCP 2,2–2,6 s
   (main 2,59 s). Nouveaux contrôles : `video` (rouge avant la correction des pistes : `fr,en` montrées), `collant`,
   `avis`. Audits verts : traduction, accueil-video (+ mutations), aide-videos, accueil-navigateurs,
   confiance-publique, vendeur-generaliste, plans-solo-pro, comptes-sup, temps-gagne, textes-courts,
   vocabulaire-article, chrome-en-dur, style-vintex, accueil-nouveaux, accueil-demo, stockage-sur, ia-sans-cle,
   fonctions-api. Captures 390/1512 clair et sombre regardées (pleine page assemblée écran par écran : la capture
   « fullPage » de Chromium répète le haut de la page sur cette longueur).
4. **ÉTAT** : PR #1593 ouverte, **non fusionnée** (attente de Julien : page et titre). Le jour J : remplir
   `src/accueil/video.js` et suivre `docs/video/README.md`.

## PASSE CONVERSION (1er déc. soir — Julien : « elle doit être mieux pour plus convertir »)
Tout reste vrai (§2.3) : aucun chiffre, avis ni logo de client inventé.
1. **Héros sur la douleur et le résultat** — trois couples proposés à Julien :
   - **A (gardé)** « **Plus jamais le mauvais colis.** » — « Vinted, Leboncoin, eBay et Vestiaire au même endroit :
     chaque article a son numéro, chaque colis son bordereau, et ta compta est prête. » (la douleur n° 1 :
     envoyer le mauvais article ; vrai : numéro par article, bordereau tamponné du N°.)
   - B « Fini les tableurs et les oublis. » — « Tes colis à envoyer, tes codes de retrait et ta compta, prêts chaque
     matin — Vinted, Leboncoin, eBay et Vestiaire réunis. »
   - C « Ta compta Vinted, enfin sans tableur. » — « Ce que tu as vendu, ce que tu as reçu, ce que tu déclares :
     VRM le calcule, et range tes colis au passage. »
   Bouton : « Essayer gratuitement ». Clé `accueil.hero.titre` (même clé : banc `traduction`), 5 langues.
2. **Risque levé sous le bouton** : « ✓ Sans carte bancaire · ✓ 7 jours gratuits · ✓ Résiliable depuis l'app », puis
   « puis 16,99 €/mois, sans engagement ». « Résiliable **depuis l'app** » et pas « en un toucher » : Paramètres →
   Mon abonnement → « Résilier » demande une confirmation (deux touchers, mesuré dans `Reglages.jsx`).
   `SANS_CARTE_BANCAIRE` (src/accueil-reglages.js) = **dérivée d'`ACCES_OFFERT`** ; `scripts/audit-sans-carte.cjs`
   (+ `--mutation`, 4 mutations rouges) la relie à la règle de la base (`vrm_acces` : sans réglage, pas exigé) et à
   Stripe Checkout (carte demandée dès que l'abonnement est exigé) : le jour où `abonnement_obligatoire` = '1',
   `ACCES_OFFERT = false` fait disparaître la phrase.
3. **Trois peurs** juste après le héros (icônes, titre + une ligne) — formulées JUSTE : « Ton compte reste à toi —
   aucune suppression sans ton accord, 50 actions par heure au plus » (pas « VRM ne fait rien sans toi » : la lecture
   est automatique, et « vendue ailleurs ⇒ masquée sur Vinted » agit seule, réversible, sur une vente PROUVÉE) ;
   « Tes données restent privées — aucun autre vendeur ne les voit, VRM ne vend rien » (politique publiée) ;
   « Sur iPhone et ordinateur — l'extension s'installe une fois sur l'ordinateur, tout se consulte sur iPhone ».
4. **Avant / Avec VRM** : à gauche le bazar DESSINÉ (tableur, notes « Bordereau imprimé ? », « N° 23 ou 32 ? »,
   captures d'écran, « Mauvais article envoyé » barré — aucun vrai document), à droite Aujourd'hui (mode exemple).
5. **« Créé par un revendeur, pour les revendeurs. »** — « VRM est né chez un revendeur sur Vinted, fatigué des
   tableurs et des colis à vérifier. Il s'en sert chaque jour. » (sans nom ni photo ; « baskets » retiré :
   audit-vendeur-generaliste refuse un texte de chaussure sur la page publique.) Avec l'**appel répété** : le plein
   « Essayer gratuitement » et « Voir en exemple ». Un seul plein à l'écran : celui de la barre (ordinateur) ou le
   collant (iPhone) s'efface quand le bouton du milieu ou celui de la fin est visible.
6. **FAQ dans l'ordre des objections** : blocage Vinted (réponse honnête + garde-fous), données, « Faut-il un
   ordinateur ? » (nouvelle), résiliation, plusieurs comptes, « Combien ça coûte ? » (nouvelle, montants des
   réglages = CGV), puis extension, tout article, autre question.
7. **Prix** : Solo « Recommandé », contour à l'encre, « inclus » en 4 lignes ; « sans engagement » dessous.
   **Formule annuelle : absente** du code (aucune « annuel » dans `api/_lib/plan-offres.js` ni `api/compte.js` sur
   main au 1er déc.) ⇒ rien d'affiché.
8. **Mesure (aucune donnée personnelle, aucun traceur ajouté)** : **Vercel Web Analytics n'est PAS activé** sur le
   projet (`web_analytics_not_enabled`, interrogé le 1er déc.) ; l'app n'embarque aucun script d'analyse. Les
   **inscriptions** sont comptées sans identité dans l'onglet admin « Nouveaux comptes » (api/_lib/parcours-comptes.js,
   nombres seulement). **Pour lire le taux visite → inscription** il manque le nombre de visites ; deux chemins, au
   choix de Julien : (a) activer Vercel Web Analytics dans le tableau de bord Vercel (sans cookie, sans bandeau,
   mesure servie par vrm.center lui-même — demande d'ajouter son petit script à `index.html`, pas fait ici) ; puis
   taux = inscriptions du jour (« Nouveaux comptes ») ÷ visites de « / » du même jour ; (b) sans script : compter
   les ouvertures de `/?inscription` contre les visites de `/` dans les journaux Vercel (gardés peu de temps sur le
   plan gratuit). Rien n'a été ajouté.

## TITRE CHOISI ET STATISTIQUES (1er déc. soir)
- **Titre choisi par Julien** : « **Vends. VRM s'occupe du reste.** » (en « Sell. VRM handles the rest. », es « Vende. VRM
  se encarga del resto. », it « Vendi. Al resto pensa VRM. », de « Verkaufe. VRM erledigt den Rest. ») ; phrase : « Vinted,
  Leboncoin, eBay et Vestiaire au même endroit : tes colis, tes numéros et ta compta sont prêts chaque matin. » Le titre
  A n'était ni dans `<title>` ni dans l'Open Graph (ils gardent la phrase avec les quatre plateformes, utile au
  référencement) ; l'image de partage (`scripts/accueil-og.cjs`) porte le nouveau titre.
- **Statistiques (Vercel Web Analytics, sans cookie)** — décision de Julien « active les stats » :
  - code : `public/stats.js` (demandé par `src/main.jsx` SEULEMENT sur vrm.center — ni les bancs ni les copies ne le chargent —, même origine — la CSP `script-src 'self'` /
    `connect-src 'self'` le couvre déjà, aucun hôte ajouté) ; **seulement sur vrm.center** ; avant tout envoi,
    l'adresse est nettoyée (`beforeSend`) : jamais la requête (`?tab=`, `?exemple`, code, jeton) ni l'ancre, tout morceau
    de chemin portant un chiffre ou long ⇒ `:x`, `/r/<code>` ⇒ `/r/:x` ; aucun événement personnalisé ; aucun cookie ;
  - politique : `public/legal/cookies.html` (section « Mesure d'audience (sans cookie) », l'encadré ne dit plus « aucun
    outil de mesure d'audience ») et `public/legal/confidentialite.html` (sous-traitant « Vercel Inc. (Web Analytics) ») ;
  - côté Vercel : **l'API ne permet pas d'activer Web Analytics** (aucun champ dans la mise à jour du projet). **Geste de
    Julien** : vercel.com → équipe → projet **cancale-v67** → onglet **Analytics** → **Enable** (Web Analytics, plan
    gratuit). Tant que ce n'est pas fait, `/_vercel/insights/script.js` répond 404 et rien n'est compté (la page n'en est
    pas gênée) ;
  - **lire le taux visite → inscription** : Vercel → cancale-v67 → Analytics → pages vues de « / » sur une période,
    comparées au nombre de nouveaux comptes de la même période (onglet admin « Nouveaux comptes » de l'app).

## DIRECTION 1, THÈME GRIS, MOTION ET SIMULATIONS (1er déc. nuit — choix de Julien)
- **Choix** : NON à la direction 5 (la basket : « un visiteur ne sait pas encore ce qu'est l'étiquetage ») ; base
  direction 1 (graphite #22262B, vert #5BD68F rare, iPhone en perspective), idées de 3 (tuiles) et 6 (avant/après).
- **Graphite = la base** de la page, quel que soit le réglage du système (`.av` porte les valeurs sombres des jetons).
  Les captures dans les écrans suivent toujours le thème du système (le banc l'exige).
- **12 sections** : héros · trois peurs · avant/avec (curseur `<input type="range">`, invitation qui glisse une fois) ·
  vidéo · quatre simulations · « L'app, telle qu'elle est » (tuiles, 5 captures) · trois étapes + appel répété ·
  avis (API, caché sinon) · offres + estimation repliée (`<details id="temps">`, chargée à l'ouverture, clavier compris) ·
  FAQ (la confiance — automatismes éteints — vit dans « Vinted peut-il bloquer… ? », `data-confiance`) · fin
  (« Créé par un revendeur », boutons) · pied (mention des marques).
- **Héros** : titre mot par mot (spans, `opacity .02 → 1` pour ne pas retarder le LCP), « VRM » en vert, phrase,
  boutons, coches, prix, « Marche avec » (UNE règle : monochromes gris, même hauteur ; Vinted = V Simple Icons CC0 +
  nom, eBay = mot Simple Icons CC0, Leboncoin et Vestiaire Collective écrits — aucun logo officiel propre disponible ;
  masques `public/marques/*.svg` cadrés serrés depuis `src/plateformes/marques.js`) ; iPhone 3× (ffmpeg/libwebp
  qualité 25 : 40 Ko, comme l'ancienne 2×) incliné devant l'ordinateur, flotte (7 s) et pivote au défilement
  (`animation-timeline: scroll()`, rien sans elle) ; menu sur la grille (le bouton de la barre ne prend aucune place
  tant qu'il est caché).
- **Simulations** (`src/accueil/Simulations.jsx` + `simulations.css` + `simulationsTextes.js`, un morceau à part
  demandé à l'approche) : bordereau (vente → bordereau qui sort → TAMPON N° 10 avec rebond → pile « À envoyer » 2→3),
  reliage (vente ↔ annonce ↔ achat par n° de transaction et même photo, N° posé, 60 − 35 − 2,50 = 22,50 € qui
  défilent), compta (45 € vendue en octobre glisse dans novembre, mois du versement ; total 272 € et URSSAF 12,4 % =
  33,73 €), retrait (le colis roule jusqu'au point, code 582 913 et un QR fabriqué). Transform/opacity seulement ;
  rejoue à chaque retour ; « Réduire les animations » ⇒ état final. Données INVENTÉES, cohérentes avec « Voir en
  exemple » ; code-barres, n° de colis et QR fabriqués (graine fixe), ne décodent rien ; aucun nom, aucune adresse
  réelle ; la base n'a PAS été lue pour le format (mise en page de bordereau générique).
- **Bancs portés** (sans affaiblir) : `traduction` (titre comparé espaces ramenés), `accueil-temps` (le calculateur
  arrive à l'OUVERTURE du repli, au clavier) ; `audit-temps-gagne` et `audit-confiance-publique` inchangés et verts.
- **Preuves** : banc accueil **212 verts, 2 rouges** (les deux de main : fichier d'entrée 35,3 Ko > 26 ; « film
  fonction pure du temps ») ; 4G lente 395 Ko avant défilement, LCP ≈ 2,6 s (main 2,59 s) ; banc `accueil-temps`
  48/0 ; audits verts (traduction, temps-gagne, confiance-publique, accueil-navigateurs, stockage-sur,
  vendeur-generaliste, sans-carte, accueil-video, aide-videos, style-vintex). Clavier seul : tout s'atteint (menu,
  boutons, curseur avant/après, vidéo, repli du temps gagné, FAQ, pied), contour visible. Pages regardées en 390, 820,
  1512, mouvement réduit. Films des 4 simulations à 390 (série de captures 2× → MP4, scratchpad, pas dans le dépôt).

## SANS VIDÉO, SANS SIMULATIONS, SANS MOUVEMENT (1er déc., soir)

Julien : « les vidéos, c'est nul, on les fera plus tard » puis « les motion design, c'est nul, on les fera plus tard ;
en attendant, continue à améliorer l'accueil ». Rien n'est supprimé : trois interrupteurs ÉTEINTS dans
`src/accueil-reglages.js`.

| interrupteur | éteint (aujourd'hui) | pour rallumer |
|---|---|---|
| `VIDEO_ACCUEIL` | ni la section, ni le morceau `AccueilVideo-*.js`, ni l'affiche, ni un `.mp4`/`.webm`/`.vtt` | `true`, puis banc `SEUL=video` (les anciens contrôles du lecteur reviennent d'eux-mêmes) |
| `SIMULATIONS_ACCUEIL` | ni le morceau `Simulations-*` (JS + CSS), ni l'observateur d'approche ; à la place, **les trois grandes idées** en captures fixes | `true` : les simulations reviennent et les cinq tuiles « L'app, telle qu'elle est » aussi (les idées s'effacent) |
| `MOUVEMENT_ACCUEIL` | `data-mouvement="non"` sur la page : aucune animation ni apparition, titre posé d'emblée, iPhone immobile (pas de flottement ni de pivot au défilement), curseur avant/après sans glissement (toujours manipulable : doigt, souris, flèches), bouton de la barre et bouton collant sans entrée, défilement direct vers les ancres | `true`, puis banc `SEUL=immobile` (il se tait) et `SEUL=reduit` |

Restent quand tout est éteint : survol/appui des boutons (≤ 200 ms), ouverture du repli « Le temps que VRM te fait gagner ».

**Les trois grandes idées** (section `#fonctions`) : une plaque par idée, titre + une phrase (les clés
`accueil.moment.expedier|numeros|compta.*`, déjà traduites), le téléphone ENTIER à côté (le geste clé « Imprimer 1
bordereau » est en bas de l'écran), l'ordre alterne à l'ordinateur et à la tablette, empilé au téléphone. Captures
`expedier`, `numeros`, `compta` refaites en **3×** (ffmpeg/libwebp q28, 25–49 Ko, registre à jour). Le chapeau dit
« L'app réelle, sur des données d'exemple. » (`accueil.idees.chapo`, 5 langues). Les tuiles gardent retraits et comptes.
Écarté : une capture « fiche de vente » (`vente`) — en mode exemple, elle dit « Pas d'article relié à cette ligne » :
le contraire de l'idée ; non générée dans `public/`. Limite connue : la capture Argent montre « Reçu en novembre : dates
en lecture » (l'app en mode exemple) — à refaire le jour où le mode exemple date les versements.

**Contrôles**
- `scripts/audit-accueil-video.cjs` V8 (+ 6 mutations, toutes vues) : trois booléens ; vidéo rendue seulement sous
  `{VIDEO_ACCUEIL && …}` ; simulations seulement sous `SIMULATIONS_ACCUEIL ? … : …` (observateur compris) ;
  `data-mouvement` + `moinsSysteme || !MOUVEMENT_ACCUEIL` ; la règle CSS qui coupe toute animation ; le curseur.
- Banc `accueil`, bloc `video` (éteint) : 390 et 1512, page entière descendue — aucune section ni lecteur, aucune
  simulation, aucun morceau ni fichier du film demandé ; trois idées dans l'ordre, chacune SA capture chargée en ≥ 1 000 px,
  titre à ≥ 20 px du bord, alternance à 1512 ; aucune tuile vide à l'arrivée (les captures sont demandées dès l'approche
  des idées, marge 60 %).
- Banc `accueil`, bloc `immobile` (nouveau) : sans « Réduire les animations », aucune animation en cours ni texte
  transparent ni `.av-reveil` (en haut puis toute la page), transform de l'iPhone identique à 0 et 420 px, le curseur
  ne prend AUCUNE autre position que 50 % pendant 2,6 s (relevé par MutationObserver : l'ancienne invitation revenait à
  50 % au bout de 1,9 s, un relevé final ne la voyait pas), puis suit les flèches.
- Preuve par mutation (code rebâti) : vidéo sans interrupteur ⇒ 4 rouges ; mouvement non coupé ⇒ 6 rouges ; invitation
  du curseur remise ⇒ 2 rouges (« 50 %, 72 %, 34 % »).
- Banc complet : 227+ verts ; restent les 2 rouges DÉJÀ sur `main` (fichier d'entrée 35,3 Ko > 26 ; film « fonction pure
  du temps »). `accueil-temps` 48/0. Audits accueil, traduction, sans-carte, aide-videos, navigateurs, rouge, style : verts.
  Banc `traduction` : 25 KO, tous dans la navigation et les Paramètres DE L'APP (rien sur l'accueil), hors de ce lot.

**Revue web (390 / 820 / 1512) — corrigé**
- à corriger absolument : téléphones des idées rognés à mi-écran (le bouton « Imprimer » invisible, un écran vide) ⇒
  téléphone entier ; bazar « avant » coupé par le bord et par la moitié « avec » au téléphone et à 820 ⇒ il tient dans sa
  moitié, texte ≥ 12 px.
- à corriger : offre Pro étirée en un grand vide ⇒ hauteur naturelle ; « Recommandé » décalé ⇒ aligné au-dessus du nom ;
  idées sur une colonne à 820 (texte loin de l'image) ⇒ deux colonnes dès 760 px ; note « Le téléphone consulte… » qui
  redisait la note du dessus et la FAQ ⇒ retirée (les contrats `data-prerequis`, `data-ordinateur-necessaire` restent).
- noté, pas fait : les notes sous les étapes redisent encore deux fois l'ordinateur (contrats d'audits) ; la capture Argent
  (« dates en lecture »).

### L'image de la compta refaite (1er déc., Julien : « oui, mets en ligne, et refais l'image de la compta »)
- Capture `compta` = Argent → **Déclarer**, la carte « Déclarer novembre 2026 » : chiffre d'affaires **148 €** daté au
  versement, cotisations **18,35 €** (12,4 %), « Ce qui manque : Rien ». Horloge de CETTE capture au 3 décembre
  (novembre = le mois à déclarer), carte posée au bas de l'écran (`versBas`, scripts/accueil-captures.cjs).
- Données d'exemple complétées (mode démo seulement, en mémoire, src/exempleDonnees.js) : statut `micro` + rythme
  `mensuel` dans `main` ; le DÉTAIL des deux ventes finalisées (`harvest_{uid}_txn_{tx}`, statut 450 = la date de
  versement, `item_id`) ; les fiches de ces deux paires vendues (N° 12 et 13, prix d'achat inventés ≈ 45 %). Plus de
  « dates en lecture », plus de « prix d'achat à saisir » dans Déclarer.
- Écartés : Déclarer à la date du 26 nov. (période d'octobre, vide), Statistiques (« journal de l'extension pas encore
  lu »), la carte « Mois bouclé » (« Comptes à relire … » : la ligne de fraîcheur attend l'extension, coupée en exemple).
- Vu dans la capture, côté app (pas corrigé ici) : à ce défilement, le titre compact « Argent » de la barre touche
  l'icône du scanner.

## POLICE ET MISE EN LIGNE (3 déc.)

**Police : la police du SYSTÈME (choix par défaut, faute de réponse de Julien).** SF Pro sur iPhone et Mac,
Segoe UI sous Windows, Roboto sous Android. Aucun fichier téléchargé, aucun coût de vitesse, rien à ajouter à la CSP.
La page publique ne charge plus Inter (`src/Accueil.jsx` n'importe plus `./design/studio-polices.css` ;
`--police` de `src/accueil/accueil.css` commence par `-apple-system`). L'app, elle, garde Inter (inchangé).

**Pour changer d'avis (Inter)** : dans `src/accueil/accueil.css`, remettre `'Inter VRM',` en tête de `--police`,
et dans `src/Accueil.jsx` remettre `import './design/studio-polices.css';` avant `./accueil/accueil.css`.
Coût : un fichier de 48 Ko (woff2, `font-display: swap`, jamais bloquant). Relancer `scripts/bancs/accueil.cjs`
et `scripts/bancs/budget-vitesse.cjs`.

Vidéo, simulations, mouvement : toujours éteints (`VIDEO_ACCUEIL`, `SIMULATIONS_ACCUEIL`, `MOUVEMENT_ACCUEIL` = `false`).
