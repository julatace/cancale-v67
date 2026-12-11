# 10 déc. 2026 — « Extension magnifique » (ext. 5.594.0, branche `claude/extension-magnifique`)

Julien (10 déc.) : « Je veux une extension magnifique, vraiment hyper sobre, simple, comme l'application iPhone. Où on comprend
absolument tout, pas d'ambiguïté possible. Dès qu'on l'allume, dès qu'on se connecte dessus, on voit s'il reste des choses à
capter, si tout est bien capté, qu'est-ce que l'extension a capté depuis la dernière fois. On comprend à quoi sert
l'application. On voit quel compte est connecté […] Une connexion entre les deux parfaite. […] Fais des beaux pop-up. Fais des
animations pour voir ce qu'on a capté. » Puis : « un petit robot qui parle et qui dit “oh voilà, bravo, j'ai capté ça” […] des
pop-up classe en noir qui arrivent et qui repartent comme ceux d'iPhone […] pour l'extension, mais pas pour l'application. »

Repris aussi : #1849 (`claude/fix-extension-5565`, notifications et pastilles 55–58) et #1870 (`claude/bilan-lecture`,
« Ajouté à VRM » après chaque lecture), fusionnés tels quels sur main (versions de main gardées) ; leur capacité
`bilanlecture` monte à **5.594.0** (5.584 avait déjà servi un autre contenu sur main).

## 1. Inventaire : avant (images : `scratchpad/captures-10dec/extension/avant/`, 72 images)

Banc `scripts/bancs/extension-inventaire.cjs` : le vrai panneau et la vraie fenêtre sur le vrai fond (vm), 390 Orion et 1512,
sombre et clair — 9 pages du panneau, 5 états du panneau, 4 états de la fenêtre.

Défauts relevés (regardés sur les images) :

| où | défaut |
|---|---|
| Accueil du panneau | un gros bouton « Réparer » en tête, sans une phrase : ni ce qui ne va pas, ni ce qu'il fait |
| Accueil | « Comptes détectés », « Lié à VRM », « VRM 5.594.0 » : jargon ; aucune heure du dernier envoi à VRM, aucun refus dit, rien sur ce qui attend dans le navigateur |
| Accueil | seul le compte de l'onglet ; rien sur Leboncoin, Vestiaire, eBay |
| Accueil | « Capté depuis ta dernière visite » : une liste brute, pas de compte par sorte, pas de date de la visite |
| Accueil | rien sur ce qui RESTE à capter ni sur le geste pour le faire venir |
| Accueil | « Note de santé · 100/100 », « Cadence normale : 50/h », « 0/50 cette heure · 0/144 aujourd'hui » : chiffres internes |
| Fenêtre, pas reliée | « Connecte VRM · Ton compte VRM, pas Vinted » ne dit pas à quoi sert l'extension ; deux gestes concurrents (« Me connecter » plein + « Relier par vrm.center ») |
| Panneau, pas relié | un 3ᵉ parcours (code à 6 chiffres) différent de la fenêtre (mot de passe) : incohérent (laissé, voir §6) |
| Fenêtre, reliée | « Ouvrir le panneau » et « Ouvrir VRM » de même poids ; « Détails » (diagnostic des favoris) obscur |
| Favoris | « Réparer » sans phrase aussi ; « Pourquoi ? » ; titres tronqués « Nike Air Max 90 blanches… » ; segment « Ver… » coupé ; « −10 % » puis « offre 45 € » : la même chose deux fois |
| Barre du bas | « Commandes », « Messagerie », « Articles » ≠ vocabulaire de l'app (« Ventes », « Messages », « Annonces ») — pas changé (§6) |
| Pop-up « VRM a capté » | seulement sur vinted.fr, une ligne de nombres ; rien sur Leboncoin ni Vestiaire |
| Mots (fr, panneau) | « plafond » ×24, « cadence » ×13, « relecture » ×4, « file d'actions » ×3, « garde-fou » ×1 |

## 2. Ce qui est fait (5.594.0)

### a. La page de connexion (fenêtre de l'icône) — `popup.js`, `popup.html`
Logo, « Relie l'extension à VRM », UNE phrase : « L'extension lit tes ventes, achats, messages et annonces sur Vinted,
Leboncoin et Vestiaire, et les envoie à VRM. », les trois logos, UN plein « Se connecter avec VRM » (la liaison par vrm.center,
aucun mot de passe tapé ici) et ce qui va se passer ; « Me connecter ici avec mon e-mail » replié dessous (le formulaire
d'avant, intact : mot de passe, anti-robot, double vérification, Google/Discord). États : en cours (anneau, « Connexion en
cours… »), réussi (coche qui se pose, « C'est relié · L'extension envoie maintenant tes données à VRM »), échec
(« La connexion n'a pas abouti : l'onglet VRM a été fermé ou personne ne s'est connecté. Réessaie. »), session expirée.

### b. L'Accueil en un coup d'œil — `vrm-accueil.js` (un seul dessin pour la fenêtre ET le panneau) + `accueilEtat` (fond)
1. **Le lien avec VRM** : « Connecté à VRM · e-mail · dernier envoi à 14:56 » (le dernier envoi ACCEPTÉ par la base,
   `vrmFlux.*.okAt`) ; un refus plus récent dit (« VRM a refusé le dernier envoi à 14:46 : il repart tout seul. ») ; ce qui
   attend ici (« 1 lecture gardée ici, envoyée dès que VRM répond. Rien n'est perdu. ») ; une action demandée par VRM en cours ;
   hors ligne / expirée / pause : la raison et LE geste (« Réessayer », « Se connecter avec VRM »).
2. **Sur ce navigateur** : Vinted, Leboncoin, Vestiaire — leur logo (les tracés de l'app, en SVG dans la page), « Connecté ·
   pseudo » (cookie / session de l'onglet, jamais deviné ; photo Leboncoin/Vestiaire si déjà lue), « Pas ouvert dans ce
   navigateur — Ouvrir » ; deux comptes Vinted ouverts : dit. eBay : « eBay se relie dans VRM, pas ici » → VRM.
3. **Depuis ta dernière visite** (avec la date de la visite) : le journal `vrmCapteJournal` (une écriture ACCEPTÉE, nouveau
   par identité) compté par sorte — Ventes, Achats, Messages, Annonces, Codes de retrait, Bordereaux, Offres… — chaque tuile
   ouvre l'écran de VRM. La visite d'avant : `vrmAccueilVu` (une nouvelle visite = 30 min sans ouvrir).
4. **Reste à capter** : par site et famille, la dernière lecture RANGÉE (Vinted : projection `meta->>capturedAt` des quatre
   lignes du compte, jamais `select=data` ; Leboncoin, Vestiaire : ce que ce navigateur a noté) — « jamais lues » ou « lues il y
   a 3 j » avec « Ouvrir » sur la bonne page ; tout lu < 24 h ⇒ « Tout est à jour · vérifié à 14:58 » ; une lecture ratée ⇒
   « Pas su : VRM n'a pas répondu. Rien n'est dit « à jour » sans preuve. »
Dans le panneau, ce bloc remplace « Comptes détectés » ; « Aujourd'hui », les retraits, la file, « le détail » restent dessous ;
la note de santé descend sous « Aujourd'hui ». « Réparer » vit maintenant dans une carte qui dit la cause (« Cette page a été
ouverte avant l'extension : elle n'est pas lue. ») et ce que fait le bouton.

### c. L'animation de l'Accueil
Une capture qui arrive pendant que l'écran est ouvert : la tuile glisse d'un cran (320 ms), le chiffre compte jusqu'à sa
valeur (480 ms), une coche se pose ; `transform`/`opacity` seulement ; rien au premier dessin ; mouvement réduit ⇒ fondu.

### d. Le robot et les bandeaux — `vrm-capte.js` (Vinted, Leboncoin, Vestiaire)
**La règle** — le ROBOT dit ce que l'extension a VU ; les BANDEAUX disent ce qu'elle a FAIT :
- robot : bonjour à la 1ʳᵉ page d'un site (4 h) « Je suis allumé sur Vestiaire Collective, compte X. » (pas relié : « … ouvre
  l'extension pour me connecter ») ; ce qui reste à lire sur CE site (« Il me reste tes ventes à lire. » + Ouvrir) ; une capture
  « Bravo, 1 vente captée ! » + la fiche RANGÉE (photo, logo du site, « Vente », titre, prix ; plusieurs : une pile et leur
  nombre), « Je l'envoie à VRM… » — la fiche part en arc vers lui, rétrécit, léger flou de vitesse, il l'avale et sourit —
  « C'est dans VRM. » ✓ ; lecture gardée faute de réseau : « Je la garde ici, je la renvoie dès que VRM répond. », puis « VRM
  répond : c'est reparti, c'est dans VRM. ».
- « C'est dans VRM » ne se dit QUE pour un lot du fond (`capteLot`), qui n'existe qu'après une écriture que la base a acceptée.
- Une phrase à la fois, tapée vite, ~4 s (tenue tant que la souris est dessus), une fois par événement ; hôte
  `pointer-events: none` (seuls la tête et la bulle se touchent), coin bas-gauche (le logo VRM est à droite).
- bandeaux (noirs, du haut, ressort, 3 s, deux au plus, glisser vers le haut) : une action demandée par VRM faite ou refusée
  (`finirDist` → `vrmBandeaux`), avec la raison.
- Paramètres du panneau : « Le robot parle : Tout · Ventes, achats, messages (PAR DÉFAUT, décision de Julien du 10 déc. :
  « ventes, achats, messages et tout ce qu'il capte sur Kops et VToolz ») · Seulement les ventes · Non » (`vrmRobot` ; une
  ancienne valeur « oui » vaut « Tout »). La petite île « VRM a capté » de vinted.fr se tait quand le robot est là.
- **Kops et V-tools** : le robot est enregistré avec les scripts des outils (`vrm-tiers-robot`, mêmes motifs, seulement si
  SON droit d'hôte est accordé). « Je suis allumé sur Kops. », puis, sur le bilan de la 5.584 (envoyé par le fond APRÈS
  l'écriture) : « 12 achats captés ici, je les envoie à VRM. » → « C'est dans VRM. » ; écriture ou lecture ratée : « VRM n'a pas
  répondu : rien n'est encore ajouté. Je relirai. ». La carte détaillée « Ajouté à VRM » de vrm-bilan.js (anomalies, rangées
  surlignées) reste : elle détaille, le robot résume.
- **VToolz, ce qui existe vraiment** (lu dans le code, rien inventé) : l'hôte est `v-tools.com` (`TIERS_OUTILS` t2) ; ses
  pages n'ont JAMAIS été vues (5.578, `vtoolscapte`) : l'extension apprend la FORME de ses réponses (`tiers-forme.js`, chemins
  de clés, jamais une valeur) et lit les achats seulement si une réponse porte une identité Vinted certaine
  (`achatsTiersCertains`) — sans vraie page V-tools, on ne sait pas si un achat y sera jamais reconnu. Pour qu'il le soit :
  une copie de ses pages (comme le copieur Kops du 8 déc., `vrm-kops-copieur/`), puis un lecteur par identité écrit sur cette
  copie et prouvé par un banc ; le robot parlera alors tout seul (il ne fait que dire le bilan).
- Pas dans l'app (sa demande).

### e. Lien parfait — un trou fermé
- **Les conversations, notifications, litiges et envois rangés à la volée n'étaient pas rejoués** après une écriture ratée
  (réseau, base muette) : `RE_FILE_CAPTURE` ne connaissait que dressing, ventes, achats, boîte, profil, porte-monnaie,
  bordereaux, transactions, avis. Ajoutés : `harvest_{uid}_conv_N`, `_notifications`, `_litige_N`, `_ship_N` — mêmes règles
  (rejoué seulement si la base n'a rien de plus frais, une lecture ratée n'écrit rien, au nom du compte VRM qui l'a lue).
- Audité, déjà en place et vérifié par leurs audits (verts sur cette branche) : la file des captures en `chrome.storage`
  (`vrmFileCaptures`, 24 h), la file des gestes (`vrmFileReseau`), les commandes à distance `cmd_dist_*` exécutées une fois
  (`audit-a-distance` F : rejouée ⇒ jamais deux fois ; reprise après redémarrage par `vrmDistVus`), capture partielle jamais
  au-dessus d'une complète (`listePlusRiche`), compte de l'onglet, plafonds, une action à la fois, pause 403/429, arrêt au
  captcha visible — rien n'est assoupli.
- Côté app, « Ton ordinateur · allumé · N comptes / éteint depuis 21:40 · N gestes en attente » existe déjà
  (`src/aDistance/LigneOrdinateur.jsx`) : pas touché (les pop-up de l'app sont le lot d'un autre agent).

## 3. Preuves
- `scripts/bancs/extension-accueil.cjs` (A1–A9) : 36 verts ; rouge sur le code d'avant ; `--prouve` (4 mutations).
- `scripts/bancs/extension-robot.cjs` (R1–R8, dont Kops) : 50 verts ; rouge sur le code d'avant.
- `scripts/audit-lien-parfait.cjs` (L1–L5, treize familles) : 18 verts ; rouge sur le code d'avant (6) ; `--prouve` 1/1.
- `scripts/bancs/popup.cjs` : 89 verts — ses contrôles « les deux chemins à égalité, formulaire d'emblée » (décision du 21 nov.)
  REMPLACÉS par la règle du 10 déc. (la phrase, UN plein « Se connecter avec VRM », l'e-mail replié dessous, rien retiré) ;
  le reste du banc (MFA, anti-robot, une seule connexion, refus dit, attente, pause, expirée, anglais) inchangé et vert.
- `panneau-tout-toucher` (accueil, paramètres, fenêtres) : vert après la largeur des boutons du robot ; `extension-surfaces` :
  153 verts. `connexion-extension` : pas lancé (il lui faut le `dist/` de l'app).
- `audit-coherence`, `audit-extension-v4`, `audit-couleur-panneau`, `audit-traduction`, `audit-quoi-de-neuf`,
  `audit-tout-interface`, `audit-moteur-offres`, `audit-carte-listes`, `audit-commande-etat`, `audit-bilan-lecture`,
  `audit-notifs-extension-5565` : verts après les deux fusions.
- Images après : `scratchpad/captures-10dec/extension/apres/` (accueil/, robot/, et l'inventaire refait).

## 4. Ce qui ne se vérifie pas sans vrai compte
La vraie CSP des trois sites (SVG en ligne, aucune image chargée hors des photos déjà servies par le site) ; la vraie photo
d'une vente Vestiaire (forme `vc_ventes` lue dans le code, pas sur une vraie ligne) ; le placement du robot face aux boutons
réels de Leboncoin et Vestiaire au téléphone (Orion) ; le délai réel entre une lecture et « C'est dans VRM ».

## 5. Gestes de Julien
Installer l'extension **5.594.0** (zip fait à l'intégration). Le robot se règle dans Paramètres du panneau.

## 6. Pas fait dans ce lot (dit)
Favoris en 4 étapes (choisir · message et offre · vérifier · envoyer) ; favoris/intéressés Vestiaire et Leboncoin dans le même
parcours ; les autres pages (Commandes, Annonces, Messages, Automatisations, Republier, Paramètres) et l'écran plein d'action
au même style ; le vocabulaire de la barre (« Ventes », « Messages », « Annonces » : ~15 bancs lisent ces libellés) ;
l'en-tête du panneau à la géométrie v4 (titre 34, gouttière 22) ; la connexion du panneau flouté (code à 6 chiffres) à
aligner sur la fenêtre ; le jargon restant du panneau (« plafond », « cadence »…).

## 7. Suite du 10 déc. (soir) — ce qui a été fait après la première revue
- **Prêt à fusionner** : zips régénérés (`public/VRM-extension.zip`, Orion, Kops ; `extension-version.json` = 5.594.0) ;
  `orion-base-validee.py` connaît `vrm-accueil.js` et `vrm-capte.js` (bloc du panneau, entre vrm-depot.js et vrm-badge.js) ;
  `orion-connexion.cjs` déplie le formulaire replié ; `audit-numeros-nouvelles` lit le titre traduit de l'île (`cp_t_numerote`,
  venu de #1849). La fenêtre montre le lien avec VRM dès le premier dessin (l'état de connexion est déjà connu), et sans
  vrm-accueil.js (vieux banc, paquet partiel) la phrase « Connecté à VRM · compte » d'avant reste visible.
- **« Quelque chose bloque ici »** : une phrase par cause, dite avec le geste (« Cette page était ouverte avant l'extension.
  Réparer la recharge pour moi. »), et « Réparer » est une pilule pleine de 44 px.
- **Favoris** : la barre dit les quatre étapes de Julien — Choisir · Message et offre · Vérifier · Envoyer ; l'offre puis le
  message sont deux écrans de l'étape « Message et offre » (« Étape 2 sur 4 · Message et offre · l'offre ») ; boutons
  « Valider l'offre », « Vérifier », « Envoyer à N favoris » ; rien ne part avant ce dernier toucher (inchangé).
- **Vocabulaire de l'app** dans le panneau : Annonces, Ventes, Messages (au lieu d'Articles, Commandes, Messagerie) ;
  `grand-panneau.cjs` porté. Jargon : « plafond » → « limite », « cadence » → « rythme » dans les 37 phrases françaises du
  panneau (les autres langues disaient déjà « limit », « Rhythmus »…).
- Le réglage du robot dit son explication sous « Pourquoi ? » (le téléphone n'affiche pas plus de 8 mots d'emblée).

## 8. VToolz : ce que Julien doit fournir (rien n'est deviné)
Aujourd'hui l'extension reconnaît l'hôte `v-tools.com` (t2) et n'y apprend que la FORME des réponses (noms de clés, jamais une
valeur) ; un achat n'y est rangé que si une réponse porte une identité Vinted certaine — et aucune page V-tools n'a jamais été
vue. Le robot y parlera seul dès qu'une telle lecture sera rangée. Pour aller plus loin, il faut **une copie enregistrée de
ses pages V-tools**, faite comme celle de Kops le 8 déc. :
1. installer « VRM Kops » (le copieur, `public/VRM-Kops.zip`) en lui ajoutant l'hôte `v-tools.com` (une version « copieur
   V-tools » à préparer, mêmes règles : aucune connexion, aucun clic, jetons et mots de passe retirés avant de quitter la page) ;
2. ouvrir V-tools connecté, visiter : la liste de ses comptes, la liste de ses achats (au moins une page entière), le détail
   d'un achat, la messagerie si elle existe ;
3. « Tout copier » → le fichier `VRM-Vtools-copie-AAAA-MM-JJ.json`, à déposer dans la session (pas dans le dépôt : il est
   public).
Avec ce fichier : un lecteur par identité (n° de transaction Vinted, id d'article) écrit sur cette copie, prouvé par un banc
qui sert la vraie forme, puis le robot et « Ajouté à VRM » parlent de V-tools comme de Kops.

## 9. Toujours pas fait (à reprendre)
- Le parcours unique « Choisir · Message et offre · Vérifier · Envoyer » pour les intéressés **Vestiaire** (aimés) et
  **Leboncoin** (« Leur écrire ») : leurs écrans existent (`aimesVcCarte`, `interessesLbcPanneau`, `ecrireInteressesLbc`)
  mais gardent leur propre dessin ; Leboncoin ne dit pas QUI a mis en favori (dit tel quel).
- L'en-tête du panneau à la géométrie v4 (titre, gouttière 22) : le titre du panneau est borné à 22 px par
  `audit-couleur-panneau` C4 (décision du 1er déc.) ; à trancher avant de le grandir.
- La connexion du panneau flouté (code à 6 chiffres par e-mail) n'a pas encore le dessin de la fenêtre.
- Les autres pages (Annonces, Ventes, Messages, Automatisations, Republier) et l'écran plein : seulement les mots ci-dessus.

## 10. Suite du 10 déc. (soir) — après les captures montrées à Julien
Ses mots : ordinateur « c'est bien » (gardé tel quel, moins de texte) ; iPhone « c'est de la merde », « tu ne peux pas faire
les favoris sur l'extension iPhone », « je veux comme d'hab, juste que tu améliores le design », « à chaque fois on doit voir
ce qu'on est capable de faire », « trop d'écriture ». Puis, sur les nouvelles captures : « ok c'est bien, mets en ligne ».

- **L'iPhone à part** (`VRM_UI.telephone()` : vrai seulement dans le paquet Orion, qui pose `__vrmOrionCompat` avant tout
  script ; sur Mac Orion prend le paquet Chrome). Preuve tirée du code : `manifesteOrion` (scripts/zip-extension.cjs) — fond
  MV2 `persistent: false` (iOS le gèle), ni `scripting`, ni `power`, ni `downloads`. Décidé fonction par fonction :
  · barre d'origine de la 5.592 : Accueil · Favoris · Commandes · Messagerie · Plus (`PAGES_TEL10`) ;
  · Accueil : lien avec VRM, « Ici, je peux », sites, depuis la dernière visite, reste à capter, Aujourd'hui, retraits — rien
    qui lance une série (publier ailleurs, republication à reprendre, file, jauge) ;
  · Favoris Vinted : la liste LUE (photo, N°, titre, qui, quand ; l'état seulement s'il n'est pas « à contacter »), aucune
    case, aucun « Envoyer », aucun envoi automatique ; « L'envoi se fait depuis ton ordinateur » + « Envoyer depuis
    l'ordinateur » = `vrm.center/?tab=favoris` (l'écran de VRM qui dépose `cmd_dist_*` geste `favoris` pour l'ordinateur ;
    l'extension n'écrit pas elle-même la commande : le fond de l'iPhone la prendrait s'il a le même compte ouvert) ;
  · Vestiaire « J'aime » et Leboncoin « Leur écrire » : en lecture, la même ligne, sans bouton (aucun relais pour l'écriture
    Leboncoin ; pas d'écran de VRM prouvé pour les J'aime) ;
  · Articles : ni le choix d'action ni les cases (republier, baisser, masquer… en série).
- **« Ici, je peux »** (`vrm-accueil.js`, `peux`) en tête de l'Accueil, par site et appareil : Vinted lire ✓ répondre ✓
  favoris / republier / imprimer ; Leboncoin lire, répondre, écrire aux intéressés, publier ; Vestiaire lire, répondre, offre
  aux J'aime, publier. À l'ordinateur tout ✓ (une rangée compacte) ; à l'iPhone les séries « — depuis l'ordinateur ». Jamais
  un bouton. Pas montré si l'extension n'est pas reliée.
- **Moins de texte** : connexion, Accueil, bulles du robot (≤ 6 mots), carte « Page à recharger » + « Recharger » (seulement
  quand c'est vrai : le banc sert maintenant le script de page, `canalEtat`), favoris Vestiaire sans les trois paragraphes,
  « Relire » et « Réglages » en pilules (plus pliés dans un rond).
- Preuves : `scripts/bancs/extension-iphone.cjs` — 32 verts (390 iPhone et 1512, sombre et clair ; aucun texte visible de plus
  de 12 mots) ; rouge sur le code d'avant (8 rouges) ; `--prouve` 4/4. Images : `scratchpad/captures-10dec/extension/soir/`.
- Pas vérifiable sans un vrai iPhone : le rendu réel dans Orion (zones sûres, police), la durée réelle avant que iOS gèle le fond.
