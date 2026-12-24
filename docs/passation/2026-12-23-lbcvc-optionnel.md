# 23 déc. — Leboncoin et Vestiaire, accès FACULTATIFS de l'extension (train ext 18, 5.793 `lbcvcoptionnel`)

Branche `claude/ext-lbcvc-optionnel-23dec` (base `claude/train-ext-17-23dec`), pas de PR : c'est le train qui fusionne.

## Ce qui change
- **Paquet Chrome / Web Store** : `leboncoin.fr` et `vestiairecollective.com` passent de `host_permissions` à
  `optional_host_permissions`. À l'installation, l'extension ne demande plus que Vinted, ses hôtes techniques et
  vrm.center (Leboncoin et Vestiaire sont « Bientôt » pour les clients). Même méthode qu'eBay en 5.783 (`ebayoptionnel`).
- **Scripts de page** : les 9 blocs Leboncoin / Vestiaire du manifeste (lbc-inject MAIN, relais, écrire, page, vc-inject
  MAIN, vc.js, page, et le panneau sur chaque site) vivent dans `SCRIPTS_SITES` (background.js, bloc
  `<sites-facultatifs-regle>`). `sitesAccorder` les enregistre par `chrome.scripting.registerContentScripts`
  (persistants) quand l'accès est donné, les retire quand il est repris, et recommence à chaque réveil du worker, à
  l'installation, à la mise à jour, au démarrage, sur `permissions.onAdded` / `onRemoved`. « Pas su » ne retire rien.
- **Sans l'accès** : chaque commande de l'app `lbc*` / `vc*` (et `importSiteTout` / `publierFiche` de ces sites)
  répond `{ accepte:false, rienParti:true, code:'autorisation-leboncoin'|'autorisation-vestiaire', raison }` ; les
  tâches de fond d'un site (`SITE_DE_TACHE` : relève, notes, vacances, après-vente, boîte, transactions, baisse par
  règle, intéressés, j'aime) sont sautées et notées (`sans_autorisation_<site>`) ; aucune lecture par la page, aucun
  compte « ouvert », « Mes annonces » jamais ouverte en arrière-plan, pas de rappel de mise à jour Leboncoin.
- **Autoriser** : `autoriser.html?site=sites|leboncoin|vestiaire` (la carte d'eBay, devenue une table `CARTES` dans
  `autoriser.js`) ; Chrome n'accepte la demande que sur le toucher de l'utilisateur dans cette page. On l'ouvre depuis
  l'app (commande `autoriserSites`), l'Accueil de l'extension (ligne « Pas autorisé · rien n'est lu » + « Autoriser »)
  ou le badge.
- **App** : `EXT_CAPACITES.lbcvcoptionnel = '5.793.0'`, `src/autorisationSites.jsx` (trois états, bouton
  `data-autoriser-site`), `raisonExtGlobale` rend `autorisation-leboncoin` pour `publication`, `autorisation-vestiaire`
  pour `vcpublier` / `vestiaire` ; Leboncoin (« Publier ») et Vestiaire (« Préparer ») montrent la raison et
  « Autoriser … ». Textes `siteAut.*` en 5 langues. Une extension d'avant 5.793 compte « ok » (elle a les sites au manifeste).

## Julien ne perd rien à la mise à jour — la preuve
`developer.chrome.com` n'est pas joignable depuis le conteneur (liste d'hôtes) : la règle a été lue dans la **source de
Chromium** (`extensions/browser/permissions_manager.cc`, `GetBoundedExtensionDesiredPermissions`, et
`PermissionsUpdater::InitializePermissions`). À l'installation, Chrome range les droits « voulus » (= les obligatoires
de la version installée) ; à chaque chargement, les droits actifs = obligatoires ∪ (voulus ∩ (obligatoires ∪
facultatifs)). Un hôte déjà accordé qui passe d'obligatoire à facultatif est donc **gardé**. Il ne serait perdu que s'il
quittait les deux listes. `audit-lbcvc-optionnel` E1 recopie la règle sur le manifeste d'avant et celui-ci (avec la
contre-épreuve), E2 joue le premier réveil de la 5.793 (accès gardé ⇒ les 9 scripts reviennent, aucune carte).
**Filet** (réinstallation, profil copié…) : `carteSitesApresMaj` ouvre la carte « Autoriser Leboncoin et Vestiaire »
UNE fois, seulement à une mise à jour, seulement si l'accès manque ET qu'il se servait du site (cartes rangées par les
scripts : compte Leboncoin, onglets Vestiaire, captures) ; le drapeau est écrit avant d'ouvrir (`vrmSitesCarteMaj`).

## Les autres navigateurs
Orion (MV2, ni `permissions` ni `scripting` facultatifs fiables), Firefox et Safari gardent les blocs **déclarés** :
`scripts/_sites-facultatifs.cjs` (`manifesteComplet`, `manifesteAvecSites`) remet `SCRIPTS_SITES` et les hôtes à leur
place d'avant ; `zip-extension.cjs` `manifesteDeclare` sert Orion, Firefox (aussi `paquets-boutiques.cjs`) et Safari ;
`scripts/tests/orion-base-validee.py` compare au manifeste complet. Dans background.js, `sitesDeclares()` voit les
blocs au manifeste : rien n'est enregistré en double, rien n'est refusé ; sans API `permissions`, `siteAutorise` = oui.
`pays-vinted.cjs` ne touche que les blocs qui portent vinted.fr : le bloc du panneau Vinted reste en dur, celui de
Leboncoin / Vestiaire à la demande (`audit-pays-repub` P3).

## Preuves
- `node scripts/audit-lbcvc-optionnel.cjs` (exécute le vrai background.js, `_fond-vm.cjs` option `scriptsDynamiques`,
  `manifeste`) : A manifeste, B sans l'accès, C avec l'accès, D un site puis retiré, E mise à jour, F Orion/Firefox/
  Safari, G Accueil. `--src <ancien background.js>` : rouge ; `--prouve` : 16 mutations, toutes rouges.
- `audit-ext-paiement --prouve` : mutation `ebay-carte-injectee` réécrite sur le bloc du panneau Vinted seul.
- **Banc `scripts/bancs/lbcvc-mise-a-jour.cjs` (vrai Chromium)** : la version d'avant (même code, manifeste qui déclare
  Leboncoin et Vestiaire, version 5.786.0) est installée puis remplacée par la 5.793 dans le même dossier ⇒ accès gardés,
  9 scripts réenregistrés seuls, une page leboncoin.fr reçoit son capteur, aucune carte ; installation neuve ⇒ aucun accès,
  aucun script, la page ne reçoit rien. `extension-leboncoin-installee` passe désormais par cette mise à jour ;
  `sim-extension` (L1, V1) et `extension-gestes` (L, C) jugent la capture sur le manifeste « accès donné » (verts).
  ⚠️ Piège : une copie dont le manifeste n'a pas la version de `CODE_VERSION` se recharge (`rechargerSiCodePerime`) et
  Chromium sans écran la désactive (`unsupportedDeveloperExtension`) — la version d'avant porte donc SA version de code.
- Constaté dans un vrai Chromium (installation neuve) : le clic « Autoriser » de `autoriser.html` ouvre la demande de
  Chrome (sans écran, elle n'est jamais acceptée : rien n'est accordé, rien n'est enregistré).
- Réparés en passant (hérités de la base) : `audit-transp-ext` (un 2e écouteur `permissions.onAdded` posé par eBay en 5.783 :
  sa trace passe dans l'écouteur unique), `audit-pays-repub` P3 (`node scripts/pays-vinted.cjs` a recopié la liste des pays
  dans le filtre des photos en message, 5.784).
- Rouges hérités de la base (pas de ce chantier) : `extension-leboncoin-installee` (après la mise à jour le capteur est bien
  posé — `injected: true` — mais « la chaîne native n'a pas enregistré le compte » : même échec sur le code de la base aux
  versions alignées), `audit-preuve-vente` (`carteListes`), `orion-base-validee.py` /
  `orion-garde-regression.py` (le bloc `ebay.js` de la référence Orion disparaît depuis eBay facultatif en 5.783 — à
  trancher par le train : redéclarer eBay pour Orion ou accepter la nouvelle forme).
- Fiches Web Store (5 langues) et `LISEZMOI` : Leboncoin, Vestiaire (et eBay) marqués facultatifs, demandés seulement
  sur « Autoriser ».

## Geste de Julien
Aucun : à la mise à jour, il garde l'accès (et, au pire, une carte « Autoriser » une seule fois).
