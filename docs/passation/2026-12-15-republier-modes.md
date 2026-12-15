# 15 déc. 2026 — « Republier » : à la main, ou automatique (en ligne → brouillon · en ligne → en ligne)

Branche `claude/republier-modes-15dec`. Extension **5.654.0** (capacité `repubmodes`). Geste de Julien : installer 5.654.0.

## La demande (mot pour mot)

« Je veux que dans republier, l'application demande si on veut mettre en brouillon et après on valide à la main, ou alors
qu'elle fait tout. Donc tu as republié à la main, manuellement, et non pas automatiquement, et dans automatiquement tu as
soit de en ligne à brouillon ou de en ligne à en ligne. »

## Ce qui est fait

### 1. Le choix — `src/agir/ChoixRepublier.jsx`
Toujours UN bouton « Republier », puis la feuille (ouverte à chaque fois ; le dernier choix de CE lecteur coché,
`localStorage` `vrm_republier_mode`, rien d'autre ne s'y range) :
- **À la main** — la feuille guidée d'avant (`RepublierALaMain`), inchangée.
- **Automatique** (groupe) :
  - **En ligne → brouillon** — l'extension fait le coffre et le brouillon sur Vinted, puis S'ARRÊTE. L'ancienne annonce
    reste en ligne. Part SANS confirmation (rien d'irréversible). Sous-titre « Tu valides ensuite ».
  - **En ligne → en ligne** — la séquence entière d'avant (coffre → brouillon → suppression → mise en ligne après SON
    délai), avec SA confirmation, exactement comme avant.
- Extension absente, pas connectée à CE compte, en retard… ⇒ les deux voies « Automatique » ÉTEINTES, la raison dite UNE
  fois sous le groupe (cadenas `PasConnectee` + `texteRaison`, la porte `peutAgir`) ; « À la main » reste permise.
  « En ligne → brouillon » demande en plus une extension 5.654.0 (`republierBrouillon` → `repubmodes`) : une extension
  plus ancienne garde « en ligne → en ligne » et éteint la voie brouillon avec SA raison.
- « Pourquoi ? » : trois phrases (une par voie).

### 2. « Brouillons à valider » — `src/agir/BrouillonsAValider.jsx`
Lu dans la base, par identité : les coffres `coffre_*` dont `versBrouillon.attente = true`, état `fait`, brouillon créé
(`draftId`), ancienne PAS supprimée, pas encore publié (`brouillonAValider`). Projection de scalaires seulement, `lireTout`
strict ; relu à chaque « maj » de l'extension. Une rangée par article : photo, N° (par l'identifiant de l'annonce, la
même table que partout), « Brouillon prêt · à valider », prix, et **Valider** (bouton teinte, 44 px).
- Où : Annonces, en tête de « En attente » (ordinateur : au-dessus du tableau ; téléphone v4 : sous la pilule
  « Brouillons », comme le dossier « En attente »).
- **Valider** ⇒ SA confirmation (« l'ancienne annonce sera supprimée, puis le brouillon mis en ligne ») ⇒ UNE commande
  `republier` mode `valider` par la porte (au nom du compte de CETTE annonce).
- Il peut aussi valider sur Vinted (il publie le brouillon lui-même) ou par « Publier les brouillons » de l'extension :
  `publierBrouillon` voit que ce brouillon attend une validation et passe par la MÊME validation (voir 3).

### 3. L'extension (5.654.0) — `vinted-sync-extension/background.js`
- `adistCommande` (copie de `src/aDistance.js`) : `republier` accepte `mode` ∈ {`brouillon`, `valider`}, rien d'autre.
- `commandeRepubMode` : `brouillon` ⇒ `recreerVinted` avec `attendreValidation` ; `valider` ⇒ `reprendreRepub` avec
  `valider: true` ; sans mode ⇒ la séquence entière (inchangée).
- `recreerVinted` + `attendreValidation` : le chemin « vers brouillon » d'avant (`sansSuppression`), le coffre marqué
  `attente: true` ; aucune suppression, aucune mise en ligne planifiée ; budget réservé 1 geste.
  Un brouillon déjà « à valider » pour la même annonce ⇒ refus `brouillon-attend` (jamais deux brouillons).
- `etatRepub` : nouvel état **`a-valider`** (attente, brouillon, pas supprimée, pas publiée).
- `reprendreRepub({ valider: true })` : refuse si l'état n'est pas `a-valider` (`pas-a-valider`) ; sinon l'ordre de
  toujours — l'ancienne RELUE, **supprimée** (par la requête de la page `/api/v2/items/{id}/delete`, liste blanche
  `ECRITURES_REPUB`, envoi noté avant ; formulaire si la republication était passée par le formulaire), relue partie,
  puis le brouillon **mis en ligne** (`publierBrouillon`). Jamais de suppression avant que le brouillon existe : il
  existe déjà, c'est la condition d'entrée.
- `publierBrouillon` d'un brouillon `parVRM` en attente ⇒ redirigé vers cette validation (sinon il refusait : l'ancienne
  est encore en ligne).
- Le N° suit par identité (`repriseNumero`, `num` porté par la commande et le coffre).

## Preuves
- `node scripts/audit-republier-modes.cjs` — 27 contrôles, le VRAI `background.js` en VM (`_fond-vm.cjs`) :
  M1–M2 mode brouillon = séquence lu/attributs/photos/brouillon puis STOP, rien supprimé, rien planifié ;
  M3 valider = relu → supprimé (requête de la page) → mis en ligne, dans cet ordre ; M4 refus (pas « à valider »,
  coffre `a-publier`) ; M5 `publierBrouillon` redirigé ; M6 sans mode = séquence entière + publication planifiée ;
  M7 `adistCommande` / `commandeRepubMode` ; M8–M9 la feuille (3 chemins, porte, raison) et la porte.
  `--prouve` : 10 mutations, toutes rouges. Sur le code d'`origin/main` : 4/27 verts (rouge).
- `scripts/bancs/republier-modes.cjs` — la vraie app construite, 390 tactile et 1512, clair et sombre : sans extension
  (Automatique éteint + geste, un toucher ne lance rien) ; connecté (trois permis ; brouillon = UNE commande mode
  `brouillon` sans confirmation ; choix retenu ; en ligne → en ligne = SA confirmation puis UNE commande sans mode) ;
  « Brouillon prêt · à valider » (N° 132) → Valider → confirmation → UNE commande `valider`. Captures
  `republier-modes-{390|1512}-{clair|sombre}-{1..7}-*.png`.
- Bancs mis à jour : `republier-choix.cjs` (K2/K3 : les deux voies Automatique), `annonces-actions.cjs` (`auto-enligne`).
- Audits verts : republier-choix, agir-boutons, agir-si-connecte, actions-app, annonces-actions, a-distance,
  repub-requetes-vintex, republication-parfaite, republier-sans-risque, repub-automatismes, coherence, extension-zip,
  traduction, quoi-de-neuf, icones, article-pas-paire.

## Ce qui n'a PAS changé
L'ordre coffre → brouillon → suppression → mise en ligne ; « en ligne → en ligne » identique à avant ; aucune
suppression automatique (la validation est SON clic, confirmé) ; plafonds, garde du compte de l'onglet, une requête à la
fois. Rien de retiré n'est revenu (`completionSecoursPhotos`, `photosNeuvesBrouillon`, `secoursTaille`, « Varier »…).
