# 29 nov. 2026 — Extension 5.460.1 : on ne se connecte plus que DANS le panneau

Branche `claude/connexion-panneau` (depuis `origin/main`, qui servait la 5.460.0). Seule la connexion VRM est touchée
(menu de l'icône, `oauthDepart`, `popup.js` en onglet, texte du panneau). Rien de Vinted (favoris, republication…).

## Ce que Julien a dit (29 nov.)
« je veux que tu enlèves cet option de connexion et que lorsque on appuie et que on est pas co sur l'extension ca ouvre le
panneau au lieu d'un petit onglet de merde, directement dans le panneau avec captcha etc ». Sa capture n'est pas arrivée.

## Ce qui ouvrait encore « un petit onglet » (mesuré sur la 5.460.0, vraie extension chargée)
1. **Le menu du clic droit sur l'icône, « Connexion à VRM »** : connecté, il ouvrait `popup.html?mode=onglet` (la fenêtre
   d'avant dans un onglet) ; « État de l'extension » ouvrait le même onglet, formulaire compris, même pas connecté.
2. **« Continuer avec Google / Discord » dans le panneau** : `chrome.windows.create({ type: 'popup', 480×680 })` — une
   petite fenêtre qui ressemble à un onglet (banc `connexion-icone-panneau` sur origin/main : la page Supabase/Google s'ouvre
   dans une page de plus, l'onglet Vinted ne bouge pas).
3. Un onglet `popup.html?mode=onglet` déjà ouvert (ancien lien, menu d'une version d'avant) montrait le formulaire.
Le toucher de l'icône pas connecté ouvrait déjà le panneau depuis la 5.460.0 (inchangé, revérifié).

## Ce qui change
- **« Connexion à VRM » est retirée du menu de l'icône** (`MENU_ICONE` = « État de l'extension » seul ; `removeAll` efface
  l'ancienne entrée à la mise à jour). « État de l'extension », pas connecté ⇒ **le panneau** (`ouvrirPanneauConnexion`),
  connecté ⇒ l'état (comptes, réparation) comme avant.
- **Google / Discord depuis le panneau : plus de petite fenêtre.** Google et Discord refusent d'être affichés dans un cadre
  (le panneau EST un cadre : `X-Frame-Options` / `frame-ancestors` chez eux, et Google bloque les vues intégrées) : il est
  impossible de les faire vivre dans le panneau. Le chemin le plus propre, déjà celui d'Orion (5.330) : **l'onglet du site
  part chez le fournisseur puis REVIENT sur sa page**, où le panneau se rouvre et dit le résultat (`oauthRevenu`), double
  vérification comprise. Aucun onglet, aucune fenêtre de plus. Phrase dite avant le départ : `cx_fourn_onglet` (« Je
  t'emmène chez Google, dans cet onglet. Tu reviendras ici, connecté. »), 5 langues ; `cx_fourn_fenetre` retirée.
  Le prix : la page Vinted d'où il part est quittée (il l'a choisi en touchant Google ; e-mail + mot de passe, le code,
  eux, ne quittent jamais la page).
- **`popup.html?mode=onglet` ouvert pas connecté** (`versLePanneauOuCharger`) : demande au service worker
  `ouvrirPanneauConnexion` (refusé s'il ne vient pas de la page de l'extension elle-même) pour l'onglet `depuis`, puis se
  ferme. Service worker muet ou refus ⇒ la page comme avant (jamais un écran vide). Seulement au premier affichage.
- **Le captcha est dans le panneau** (depuis la 5.460.0, inchangé) : la vraie page `vrm.center/verif-extension.html`
  (Turnstile, clé de site de vrm.center) posée dans le formulaire du panneau, jeton envoyé à Supabase
  (`gotrue_meta_security.captcha_token`). Revérifié avec la vraie extension chargée : le cadre s'affiche dans le panneau.
- **Orion (iPhone, pas de menu, pas de panneau d'extension)** : inchangé — l'icône ouvre la fenêtre de connexion de
  l'extension (`setPopup`), avec sa vérification ; le logo y ouvre la carte dessinée, dont Google part déjà dans le même
  onglet (5.330). Jamais d'écran mort.
- « Relier par vrm.center » et « Mot de passe oublié ? » restent dans le panneau (ils ouvrent vrm.center : ce sont des
  gestes du site, le second au moins ne peut pas vivre ailleurs). « Relier » sert de secours quand un bloqueur empêche la
  vérification anti-robot de se charger.

## Preuves
- **`scripts/audit-connexion-sans-fenetre.cjs`** (vrai background.js, faux GoTrue à captcha) : 12 verts. Sur origin/main
  (`--src`) : 8 rouges (petite fenêtre ouverte, départ sans page de retour, `ouvrirPanneauConnexion` absent, `oauthFenetre`).
- **`scripts/audit-icone-extension.cjs`** mis au contrat : 19 verts ; `SRC=<background d'origin/main>` : 4 rouges
  (menu avec « Connexion à VRM », « État » pas connecté ⇒ onglet popup.html).
- **`scripts/bancs/connexion-icone-panneau.cjs`** (VRAIE extension `--load-extension`, vrai service worker, réseau servi
  par le banc, vraie page de vérification + faux Turnstile) : 26 verts en 1512 et 390 — l'icône pas connectée ouvre le
  panneau dans l'onglet vinted.fr sans le recharger (le champ à moitié rempli reste), aucun onglet ni fenêtre de plus, la
  vérification s'affiche dans le panneau, e-mail + mot de passe présents, plus de « Connexion à VRM » au menu, l'ancien
  onglet se ferme et ouvre le panneau, Google fait partir l'onglet vinted.fr (aucune page de plus). Sur l'extension
  d'origin/main (`BANC_EXT`) : 10 rouges.
- Captures regardées (scratchpad de la session, hors dépôt) : `icone-panneau-1512.png`, `icone-panneau-390.png` (panneau
  flouté, « Connecte VRM », e-mail, mot de passe, vérification « Réussi », Me connecter, Google, Discord, code, Créer,
  Mot de passe oublié, Relier).
- Verts : `panneau-connexion` (banc, 112), `audit-connexion-panneau` (51), `audit-connexion-mfa`, `audit-extension-oauth`,
  `audit-connexions-extension`, `audit-connexion-simple`, `audit-discord-oauth`, `audit-connexions-oauth`,
  `audit-extension-captcha`, `audit-coherence`, `audit-extension-feuille`, `audit-traduction`, `audit-extension-ui`,
  `audit-robustesse-extension`, `audit-pont-session`, `audit-sans-session-envoi`, `audit-extension-navigateurs`,
  `audit-extension-zip`, `audit-paquets-boutiques`, `audit-ext-boutique`, `audit-quoi-de-neuf`.

## Pas vérifié
- Le vrai Google / Discord (le banc sert une fausse page à l'adresse de Supabase) et le vrai Turnstile de Cloudflare.
- Orion sur un iPhone réel.

## Geste de Julien
Installer la **5.460.1** (remplacer le dossier, ⟳ dans CHAQUE Chrome ; Orion : `VRM-Orion-dossier.zip`). Sur vinted.fr,
déconnecté : l'icône ⇒ le panneau ; le clic droit sur l'icône n'a plus « Connexion à VRM ».
