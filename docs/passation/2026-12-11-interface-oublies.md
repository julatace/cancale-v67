# 11 déc. — Interface : quatre PR du 7-8 déc. reprises après le design v4 (`claude/interface-oublies-11dec`)

Demande : reprendre #1848, #1871, #1692, #1864 (faites AVANT la v4 du 9-11 déc., jamais fusionnées), sans défaire la v4,
sans un octet de plus au démarrage (budget-vitesse à la limite), sans plafond relevé.

## 1. #1848 `claude/fix-popups-app` — ENTRÉE (vraie fusion)
- Ce qu'elle apporte que main n'avait pas : l'offre jugée comme l'extension (« Confirmer N € » rouvre LA feuille
  Accepter), « Oui, c'est écrit » / « J'ai vérifié » RETENUS sur la fiche à l'impression (la question ne revient plus),
  refus des favoris pilotés DITS sous les boutons, erreurs réseau / pdf-lib lisibles (`src/erreurLisible.js`), panne
  longue dite longue (sa durée, /statut), rappel d'essai et visionneuse dans la langue, « Quoi de neuf » filtré par
  SES sites et traduit, 10 au plus (`nouveautesCarte`, `src/nouveautesLangues.js`) ; `scripts/audit-popups-app.cjs`.
- Main avait « Pop-ups v4 » (10 déc., `V4Dialogue`) : gardé ; la PR ne touche pas ce composant (fusion sans conflit dans
  App.jsx). Conflits : i18n (les deux lots), `PiloteFavoris.jsx` (tableau v4 de main + refus dit de la PR), récits.
- ⚠️ `SITES_DEPUIS` = **2026-12-11** (la PR disait 6 déc.) : la règle « chaque nouveauté dit ses sites et ses quatre
  langues » entre dans main aujourd'hui ; les ~85 lignes écrites du 6 au 10 déc. sans elle ne sont pas réécrites (sans
  `sites` = « tous » ; sans traduction = cachées hors français — jamais du français dans une autre langue). Les trois
  lignes du 7 déc. de la PR (avec leurs sites) remplacent les doublons de main.

## 2. #1871 `claude/nouveautes-surbrillance` — ENTRÉE (vraie fusion)
- Apporte : la FEUILLE « Nouveau » (`FeuilleNouveauApp`) — **refusée par Julien le 8 déc.** et encore sur main — part ;
  une petite île en haut par nouveauté à `cible` ; la toucher ouvre son écran et entoure l'ajout
  (`src/SurbrillanceNouveaute.jsx`, `src/surbrillanceNouveaute.js`).
- Reporté au budget : la PR importait les deux fichiers au démarrage. Ici, rien : `SurbrillanceNouveaute` de la coque est
  un petit relais qui charge le morceau au PREMIER toucher d'une nouveauté à cible ; l'écran de départ est lu au toucher
  (la navigation part avant l'arrivée du morceau : un alias d'écran reste juste).
- Les cibles de la PR existent toujours sur la v4 (`[data-colis-onglet-choix]` sur les cases de Ventes v4,
  `[data-fpm-ouvrir]`, `[data-kops-petite]`).

## 3. #1692 `claude/icones-minimales` — ENTRÉE (vraie fusion)
- Apporte : une famille (grille 24, trait 1,5, tracés Lucide, carte dans NOTICE.md), le mot VRM en vecteur
  (`VrmLogo`/`VrmWord` : plus l'image bleu nuit floue), marques des sites monochromes (plus d'orange).
- Mesuré avant : main n'a changé AUCUN tracé d'`ICON_PATHS` depuis la base de la PR (8 déc.) — les maquettes v4 ne
  dessinent pas d'autres tracés (croquis) : les 76 tracés de la PR entrent, `mailSuivre` (10 déc.) gardé.
- `audit-icones`, `audit-icones-style` verts ; sa mutation I4 « Automatisations sans tuile » reste verte : DÉJÀ le cas sur
  main (la chaîne visée n'existe plus depuis Paramètres v4) — non corrigé ici.

## 4. #1864 `claude/chargement-barre` — EN PARTIE (report à la main, commits 4d8f2ea2da, 33a7225d62)
- Pris : le mot VRM en vecteur (`src/marque/vrmMot.js`, tracé par `scripts/vrm-mot.py`, IoU 0,993 avec le wordmark) à la
  place du PNG `data:` (~8 Ko de moins dans index.html) ; **le pourcentage, en CSS seul** : `--vrm-boot-pc` = la valeur de
  la barre (`--vrm-boot-p`, posée par src/demarrage.js aux VRAIS jalons : 12 · 30 · 60 · 82) × 100, entier enregistré par
  `@property`, écrit par un compteur ; aucune minuterie, jamais 100 (à « prêt », l'écran est retiré), caché sans
  `@property` (jamais « 0 % »). Il glisse avec la barre (.6 s), sans glissé en « réduire les animations ».
- Laissé dehors, et pourquoi : le glissé et la course à 100 % de `src/demarrage.js` (du JS avant l'app) ; le retrait du
  squelette natif (main l'utilise avec l'affichage instantané) ; les images de lancement `vrm3-*` (main a celles du noir
  v4, 95f2689bfd) ; le retard de 300 ms et l'effacement par le compositeur (liés au JS retiré).
- Preuves : `scripts/audit-chargement-barre.cjs --mutation` (7 mutations rouges), `scripts/bancs/chargement-barre.cjs`
  (Chromium, vrai build, 390/1512 × sombre/clair + réduit : jamais devant la barre, ne recule pas, jamais 100, suit les
  jalons à chaque image en mouvement réduit ; `MUTATION=fige|toujours` rougissent). Limite mesurée : l'app prend le fil
  principal dès le jalon « lancée », le chiffre (comme la barre) n'a souvent pas le temps de glisser jusqu'à 30.

## 4 bis. Fusion de main (11 déc., après #1934 eBay) et retouches
- Vraie fusion de `origin/main` : `ICON_PATHS` garde la famille Lucide et ajoute `ongletsBas` (seule icône neuve de main,
  9 déc.) ; §9 et `historique-divers` en union ; la nouveauté `ebay-relie-v4` (11 déc.) reçoit `sites: ['ebay']` et ses
  quatre langues (SITES_DEPUIS = 11 déc.).
- `audit-quoi-de-neuf --prouve` : la mutation « ligne du jour sans sites » visait une ligne d'avant SITES_DEPUIS ; elle
  vise maintenant `ouverture-pourcentage` (rouge). Quatre mutations y sont « introuvables » DÉJÀ sur main (titre 9 mots,
  phrase 13 mots, carte retirée de Ma journée, feuille hors SheetShell : leurs ancres n'existent plus) — non corrigé ici.
- `nouveautesCarte` (de #1848) comptait ses 7 jours en UTC : `audit-dates-paris` rouge en CI ⇒ `jourParis`.

## 5. Geste de Julien
Aucun.
