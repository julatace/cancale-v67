# 30 nov. — Robustesse de l'ouverture : la pilule ratée, le message vrai, le banc WebKit

Suite du « Reste » de `2026-11-29-banc-offres-objectif.md` (service worker `copieSure`). Aucune modification de
l'extension, aucun numéro de version. Trois défauts.

## 1. La pilule « Mettre à jour » et l'aide d'installation faisaient tomber l'app entière

**Le défaut.** `src/main.jsx` chargeait `PiluleMiseAJour` et `AideInstallation` (morceau `AppInstallable-*.js`) par
`lazySur`, dans un `<Suspense>` sans garde-fou à eux. Leur morceau raté (réseau, service worker) remontait au
`DernierFilet`, qui remplaçait l'app ENTIÈRE par « Mettre à jour VRM » plein écran — alors que l'app elle-même était
chargée et que seul un accessoire manquait.

**Le correctif.** `secondaireSur(charger, nom)` dans `src/main.jsx` : chacun des deux a son filet (`FiletSecondaire`)
autour de son `<Suspense>`.
- raté ⇒ il ne rend RIEN ; la raison va dans la console (`console.warn`), un vrai défaut du composant (pas un morceau)
  va au journal des plantages (`origine: 'secondaire'`), sans rien montrer ;
- un nouvel essai, avec un morceau neuf, quand la page REVIENT au premier plan (`visibilitychange`), deux au plus —
  jamais une boucle à l'écran (Chrome garde un module raté pour la page ; Safari et Firefox le relancent) ;
- `lazySur(charger, { raison: 'fond' })` : si le serveur a une NOUVELLE version, la page se relit quand elle est
  CACHÉE (`rechargerQuandCachee`), jamais sous ses yeux pour un accessoire. (`lazySur` accepte maintenant des options,
  passées à `chargerSur`.)

## 2. « Une nouvelle version est en ligne » alors qu'aucune n'était sortie

**Le défaut.** Un morceau raté deux fois finissait toujours sur « Mettre à jour VRM — une nouvelle version de VRM est
en ligne », même quand le serveur servait la MÊME version que la page (le cas du ramasse-miettes du service worker
du 29 nov.). Faux.

**Le correctif.** `src/chargementSur.js` :
- `etatVersions()` compare la version de la page (`versionChargee`, le script `index-*.js`) à celle du serveur
  (`/version-app.json`, sinon `index.html` — la lecture déjà partagée `serveurPartage`) : `'nouvelle'`, `'meme'`,
  `'horsligne'` ou `null` (pas su) ;
- `chargerSur` la pose sur l'erreur marquée (`err.vrmVersion`) ; un rechargement parti ⇒ `'nouvelle'` ;
- `messageMaj(etat, horsLigne)` (pur, exécuté par `audit-ouverture`) choisit les phrases : SEUL `'nouvelle'` dit
  « une nouvelle version est en ligne » ; `'meme'` ⇒ « Cet écran ne s'est pas chargé — Ta version de VRM est à jour.
  Recharge pour l'ouvrir ; tes données ne bougent pas. » + **Recharger** ; pas su ⇒ la même chose sans « à jour » ;
  hors ligne ⇒ la phrase du hors-ligne (inchangée).
- `MettreAJourVRM` (`src/composants/MettreAJourVRM.jsx`) reçoit l'erreur (`GardeEcran`, `DernierFilet`) ; une erreur
  sans `vrmVersion` (un import raté qui n'est pas passé par `chargerSur`) : la version est relue à l'affichage, la
  phrase neutre en attendant. `data-mettre-a-jour-vrm` porte l'état (`nouvelle` · `meme` · `inconnu` · `horsligne`).
- Textes : `maj.ecran.titre`, `maj.ecran.texteMeme`, `maj.ecran.texte`, `maj.ecran.bouton` dans les cinq
  `src/i18n/langues/*-accueil.js` (le dernier filet s'affiche avant le reste des traductions).

Pas de ligne dans `src/nouveautes.js` : ce n'est visible qu'en cas de panne.

## 3. Le banc WebKit `toucher-webkit` rouge sur chaque PR depuis #1520

**Le constat** (job 141884223613) : W2 « /localhost:…/version-app.json?_v=… due to access control checks. »,
« /…supabase.co/rest/v1/app_data?id=eq.email_bord_…&select=b:data->>pdfB64 due to access control checks. », puis
« /localhost:…/?_v=… » (le repli de la vérification de version).

**Mesuré** (WebKit 2311 de Playwright 1.61.1 installé dans le conteneur, `PLAYWRIGHT_BROWSERS_PATH`, banc
instrumenté : chaque toucher, `goto`, navigation, `requestfailed`, `pageerror` horodatés) : reproduit en local
(11 fautes sur journee), puis 4 exécutions sur 4 rouges. **Chaque** « erreur » tombe à la milliseconde où le BANC
relance la page (`goto`), avec « Load request cancelled » sur les mêmes requêtes — jamais ailleurs. Les requêtes même
origine (`/version-app.json`) et celles déjà servies sans souci d'un écran posé y passent aussi : ce n'est pas CORS.

**La cause : le banc, pas l'app.**
- L'app retire `?tab=` de l'adresse dès qu'elle l'a lu (l'écran vit dans `history.state.vrmTab`). Le banc jugeait
  « l'écran a changé » sur l'adresse (`/tab=journee/`) : après CHAQUE toucher il relançait la page ; ce `goto` coupe
  les lectures en vol (vérification de version à `focus`, PDF des bordereaux de Ma journée).
- WebKit écrit un chargement coupé « Fetch API cannot load <url> due to access control checks. » dans sa console
  (source JavaScript, niveau erreur) ; Playwright (WebKit) rend ces lignes comme des `pageerror`, en coupant le texte
  au premier « : » (d'où le message qui commence par « /localhost… »). Côté app, chaque `fetch` coupé est rattrapé
  (`try/catch` de `fingerprint()`, lectures des bordereaux) : aucune exception non rattrapée.
- Distingué de « l'app fait une requête que WebKit refuse » : (a) même origine touchée ; (b) les mêmes requêtes
  passent sur un écran posé ; (c) aucun de ces messages hors d'une relance du banc ; (d) mutation ci-dessous.

**Le correctif du banc** (`scripts/bancs/toucher-webkit.cjs`) :
- l'écran courant se lit où l'app le pose (`history.state.vrmTab|vrmSub`) : la page n'est relancée que si le toucher a
  VRAIMENT changé d'écran (journee : 3 relances au lieu de 14) ;
- un message « … due to access control checks » émis PENDANT un `goto` du banc est compté à part (« chargement coupé
  par elles ») ; le même message hors d'une navigation du banc reste une faute W2.

## Preuves

| contrôle | code d'avant (`git archive origin/main`) | maintenant | mutation |
|---|---|---|---|
| `audit-ouverture` (16 contrôles neufs : `vrmVersion`, `etatVersions`, `messageMaj`, `secondaireSur`) | rouge (5 rouges puis `etatVersions is not a function`) | 53 verts | `messageMaj` qui rend « nouvelle version » pour tout ⇒ 7 rouges ; `PiluleMiseAJour = lazySur(` ⇒ 1 rouge |
| `scripts/bancs/morceau-rate-message.cjs` (neuf, vraie app, 390 tactile et 1512) | 14 rouges : P (app ENTIÈRE remplacée par « Mettre à jour VRM »), M (« une nouvelle version est en ligne », bouton « Mettre à jour ») | 21 verts | `FiletSecondaire` qui relance l'erreur ⇒ P rouge (4) |
| `toucher-webkit` sous WebKit (les 6 écrans) | ancien banc : 11 fautes (local, journee), 4 exécutions instrumentées sur 4 rouges | vert (journee 3 relances au lieu de 14, 0 erreur) ; le NOUVEAU banc sur l'app d'AVANT (`dist` de origin/main) : vert aussi, 10 chargements coupés par ses relances comptés à part — la cause est bien le banc | supabase servie avec un `access-control-allow-origin` étranger sur les PDF (un VRAI refus CORS) ⇒ W2 rouge (6 fautes) |

Captures regardées (390 et 1512) : P — Ma journée entière, aucune carte ; M — « Cet écran ne s'est pas chargé /
Ta version de VRM est à jour… / Recharger » dans la coque (barre d'onglets, menu) ; N — « Mettre à jour VRM / Une
nouvelle version… » avec la pilule « Nouvelle version de VRM » au-dessus (vraie) ; avant — P plein écran
« Mettre à jour VRM » sur fond sombre.

## Ce qui n'a pas pu tourner

Le job CI « Bancs sous WebKit » n'est jugé qu'à l'exécution de la PR. WebKit a été installé dans
`/tmp/claude-0/pwb` (hors du dépôt) pour les mesures locales.
