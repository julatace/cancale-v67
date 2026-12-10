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
