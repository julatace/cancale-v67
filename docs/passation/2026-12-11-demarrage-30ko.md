# 11 décembre 2026 · Démarrage : plus de 30 Ko de moins avant le service worker (branche `claude/demarrage-30ko`)

Demande du coordinateur : « ≥ 30 Ko gz de JS en moins dans ce que compte l'ancienne mesure de budget-vitesse (avant le
service worker) sur Ma journée, Messages et Stock, pour que la CI ne dépende plus du hasard ». Aucun plafond relevé,
aucune mesure changée.

## Ce qui a bougé (le code n'a pas changé, il arrive avec son geste)
- **L'impression** (`generateAchatJustificatif`, `poserBordereau`, `tamponnerBordereau`,
  `composerBordereaux`, `annotateAndDownloadBordereauBrut`, `rendrePremierePage` et ce qu'elles seules utilisent :
  45 instructions, 75 Ko de source) part dans `src/ecrans/Impression.js`, déplacée telle quelle par
  `node scripts/decouper-app.cjs … --async --appliquer` (mode NOUVEAU : chaque racine doit être une fonction `async` ;
  App.jsx garde `const f = async (...a) => (await import('./ecrans/Impression.js')).f(...a);`). Les balises
  `⟦→ ecrans/Impression.js #k⟧` restent : `scripts/_source-app.cjs` recolle le texte pour les audits.
  ⚠️ **`confirmerNumerosAVerifier` RESTE dans App.jsx** : `numerosDemandent` (Comptabilite) l'appelle avec une sonde et lit
  `sonde.demande` dès le retour (une fonction `async` court jusqu'à son premier `await`). Derrière `await import()`, la
  sonde rendait toujours « rien de dû » : la question « N° à vérifier » était sautée et le banc `accessibilite`
  (« confirmation avant impression ») plantait en CI. Corrigé ; garde dans `audit-impression-carton` (rouge sur le code
  d'avant et par `--prouve --prouve-sonde`). **Avant de rendre une fonction « à la demande », chercher ses appels SANS
  `await`** : un appelant synchrone qui lit un effet de bord casse sans erreur.
- **Visuel réseaux** : `src/visuelsReseaux.js` est importé à l'événement `vrm:visuels` (rien ne s'ouvre si le morceau
  ne vient pas : « Pas pu l'ouvrir : vérifie le réseau, puis réessaie. », clé `geste.morceauRate`, 5 langues).
- **La loupe** : `montantCherche` (src/rechercheUnique.js) arrive avec la loupe ; le pilote des e-mails s'arme alors et lit
  le texte déjà tapé (`lancer()` d'abord) — rien de perdu.
- **Coller un tableau** : `verifierAvantEcriture` (src/collerPrixAchat.js) est chargé à l'ouverture de la feuille (qui porte
  le même module) ; pas arrivé ⇒ rien n'est écrit, c'est dit.
- **« Au comptoir » / Mode relais** (`src/ModeRelais.jsx`) : feuille à la demande dans la coque et dans Comptabilite
  (pastille « Ouverture… »). Hors ligne : le morceau est dans `/hors-ligne-assets.json` (rangé par le service worker).
- **Comptabilite n'est plus préchargé** quand l'app s'ouvre sur Stock, Argent ou E-mails (`?tab=garage|compta|emails`),
  ni par `public/demarrage-app.js` (`SANS_COMPTA`) ni par `Comptabilite.precharger()` (`ECRANS_SANS_COMPTA`) : ces écrans ne
  le rendent pas. Il reste préchargé partout ailleurs (Ma journée, Ventes, Annonces, Achats, Messages le rendent).

## Mesures (ancienne mesure : JS+CSS gz servis avant le service worker, 390 px, CPU ×2, `outils/avant-sw.cjs`)
| écran | main `f5b3ac00` | branche | main `846f5cd3` | branche (après fusion, `9da72374`) | écart |
|---|---|---|---|---|---|
| Ma journée | 2039 | 2005 | 2049 | 2015 | −34 |
| Messages | 1956 (1975 au 2ᵉ passage) | 1922 | 1966 (deux passages) | 1932 (deux passages) | −34 |
| Stock | 1956 | 1522 | 1966 | 1531 | −435 |
Mesure bimodale : quand le service worker prend la main tôt, Messages tombe vers 1 530–1 560 sur les deux arbres ;
on compare passage complet à passage complet. ⚠️ Main `846f5cd3` est à 2 049 sur Ma journée, AU-DESSUS du plafond 2 033
de cette mesure ; la branche y est à 2 015.
Morceaux : App 983,7 → 954,7 Ko gz, Comptabilite 272,0 → 270,9 ; `importAchats` (4,2) ne part plus avant le service worker.

## Le français du démarrage
Regardé : la part « démarrage » du dictionnaire (73,7 Ko gz, 4 424 clés) est calculée par `scripts/_francais-differe.cjs`
sur le graphe des imports ; les clés des modules sortis la quittent d'elles-mêmes (5 clés : ils partagent leur vocabulaire
avec Comptabilite). 928 clés (16 Ko gz) n'y sont que par préfixe/suffixe ou par `api/`, `public/`, l'extension — les sortir
demande de suivre chaque clé jusqu'à son geste : PAS fait (risque d'une clé brute à l'écran).

## Preuves
- Banc NEUF `scripts/bancs/gestes-a-la-demande.cjs` (base inventée de vitesse.cjs, 390 tactile et 1512) : V la feuille
  « Visuel réseaux » s'ouvre au geste et son morceau n'est demandé qu'après ; L « dupont » part aux e-mails, « 52,00 € »
  jamais ; C coller « N° ⇥ 37,50 » ⇒ 1 prix écrit sur CE N°, fiche et N°. Impression : `imprimer-compte-exact`,
  `apercu-bordereaux`. Comptoir : `preparer-relais` R1–R6 (hors ligne compris).
- Mutation (un arbre muté, build complet) : visuels sans morceau, loupe sans règle du montant, collage sans vérification,
  ModeRelais sans morceau, `composerBordereaux` qui lève ⇒ les trois bancs ROUGES (voir le rapport de la PR).
- Audits lus sur l'app recollée (`sourceAppCode`) au lieu d'App.jsx brut : `audit-accueil-nouveaux` (C5),
  `audit-tampon-sans-num` (S5, sa mutation vise Impression.js), `audit-vtools-capte` (G). `audit-recherche-universelle` et
  `audit-argent-choix` inchangés (le code garde leurs phrases). Toutes leurs mutations restent rouges.
- Loi 11 : 68 `tab===` (34 distincts) et 112 montages d'écrans, avant comme après. `audit-tdz`, `audit-variables` verts.
- Banc `imprimer-compte-exact` : la coupe du message de Playwright passe de 400 à 3000 caractères (diagnostic seul).

## Bancs trouvés rouges AUSSI sur main (pas touchés)
`visuels-reseaux`, `retrait-parfait`, `argent-choix` : écrans d'avant VRM natif (sélecteurs disparus), rouges sur le build de
main `f5b3ac00` comme sur la branche.

## Pour la suite (non fait)
Visionneuse (≈ 3 Ko, il faut un hôte qui retienne le clic), bloc colis de Comptabilite (≈ 6 Ko, variables réassignées),
écran « Argent à venir » (≈ 2 Ko, séparer la feuille de `resumeEtapes`).
