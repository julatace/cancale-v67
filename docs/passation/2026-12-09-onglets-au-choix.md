# 9 déc. 2026 — La barre d'onglets au choix (« comme les apps iPhone »)

Demande de Julien, mot pour mot : « on peut laisser le choix un peu comme les apps iPhone de mettre les onglets que on veut ».

## Ce qui est livré
- **Règle** : `src/ongletsChoix.js` (pure + hook `useOngletsChoix`).
  - Rien posé (ou choix abîmé, vide, inconnu) ⇒ **la barre d'aujourd'hui EXACTEMENT** : Aujourd'hui · Annonces · Ventes ·
    Achats · Argent, sans « Plus ». Rien ne change pour qui ne touche à rien.
  - Dès qu'un des cinq onglets d'aujourd'hui sort de la barre ⇒ la dernière place est **« Plus »** (4 écrans choisis + Plus =
    5 places). Les cinq d'aujourd'hui réordonnés ⇒ 5 places, sans Plus (rien n'est retiré).
  - Barre pleine et on ajoute ⇒ le dernier écran laisse sa place (comme iPhone) ; au moins un écran reste dans la barre.
  - Catalogue : les 5 d'aujourd'hui, Stock, Messages, E-mails, **eBay, Leboncoin, Vestiaire, Vinted** (espaces de site),
    Communauté, Extension, Mes comptes. Colis n'y est pas : ce n'est plus un écran (il mène à Ventes / Achats).
  - Un espace de site Leboncoin/Vestiaire/Vinted ouvre la tâche filtrée sur le site (l'ancien chemin `plat_<site>`, rien de
    nouveau monté) et son onglet reste allumé tant que cette tâche est montrée.
  - **eBay** : nouvel écran `espace_ebay` (§4.11 : 28 écrans `{tab===…}` montés avant, 29 après, aucun perdu) — composant à la
    demande `src/onglets/EspaceEbayChoix.jsx` qui charge `src/espaces/EspaceEbay.jsx` (défaut ou `EspaceEbay`) ou l'export
    `EspaceEbay` de `src/ebay/EspaceEbay.jsx` ; ni l'un ni l'autre ⇒ il retombe sur Ventes · eBay (`plat_ebay`). La branche
    `claude/espace-ebay` monte son écran sous `tab==='ebay'` et l'ajoute à `ONGLETS_LIENS` : dès qu'elle est fusionnée,
    l'onglet eBay de la barre mène DIRECTEMENT à cet écran (`entreeOnglet` lit `ONGLETS_LIENS.includes('ebay')`), et
    `espace_ebay` y retombe aussi. Rien à faire de son côté.
- **Réglage du compte** : `vrm_onglets_barre` = `{ v, barre, rev, at }`, dans `SYNC_KEYS`, outils `OUTILS_ONGLETS`
  (load/save/onCloudReady), relu à `onCloudReady`, `vrm:save`, `storage` ; un choix plus ancien (`rev`, puis `at`) n'écrase rien.
- **« Plus »** = l'écran Menu : en tête le groupe « Plus » (les écrans hors barre qu'aucun groupe du Menu ne porte déjà) avec
  « Modifier » ; un écran retiré est donc à **2 touchers** (Plus, sa tuile), Plus reste allumé dessus.
- **« Modifier »** : `src/onglets/ModifierBarre.jsx` (la `ListeOrdonnee` d'Aujourd'hui → Personnaliser) : aperçu de la barre,
  « Dans la barre » (poignée ≡ à glisser, − retirer), « Autres écrans » (+ ajouter), « Barre d'origine ». Ouvert par : Menu →
  « Onglets de la barre » (toujours), le « Modifier » du groupe Plus, Paramètres → Apparence → Écrans → « Onglets de la barre »
  (aussi à l'ordinateur). Événement `vrm:onglets-modifier`, hôte `HoteModifierOnglets` monté dans la coque.
- **Ordinateur** : la même liste ordonne la tête de la barre latérale (`ordreLaterale`), les onglets d'aujourd'hui retirés
  suivent (rien de perdu) ; un écran mis en tête quitte son groupe (pas de doublon).
- Coque : une place choisie n'a pas de « ‹ Menu » (`TeteNative`), et passer d'une place à l'autre remplace l'historique.

## Ce qui n'est PAS fait
- Glisser un écran d'« Autres écrans » directement DANS la barre : c'est le « + » (iOS fait les deux) ; le glisser sert à
  réordonner.

## Preuves
- `node scripts/audit-onglets-choix.cjs` (30 contrôles) et `--mutation` (5 mutations : défaut changé, Plus absent, 6 places,
  retiré injoignable, ancien qui écrase — toutes rouges). Rouge sur le code d'avant (le fichier de règle n'existe pas).
- Banc `scripts/bancs/onglets-choix.cjs` (390 tactile clair/sombre, 1512 clair/sombre) : K1 défaut exact, K2 feuille, K3
  − Argent − Achats + Stock glissé en 2e, K4 5 places égales ≥ 44 libellés ≥ 10 px, K5 Stock sans « ‹ Menu », K6 deux touchers
  par Plus, K7 rechargement, K8 Leboncoin / eBay jamais blanc, K9 colonne de l'ordinateur. `VIDEO=dossier` filme le geste.
  Mesuré le 9 déc. : 32 verts, 0 rouge ; sur le build de claude/design-v4 (`BANC_DIST`) : 7 verts, 27 rouges (K1 reste vert :
  le défaut ne change pas). Captures regardées : un écran ajouté (Stock) avait DEUX titres (la tête v3 + celui de l'écran) —
  corrigé (`ajouteSansTitre` dans `TeteNative`, K5 compte les titres).
- `onglets-menu` (70 verts / 38 rouges) et `barre-onglets` (natif-coque 3 / 2) : les MÊMES rouges sur design-v4 seule (têtes v4).
- Achats affiche « Achats » deux fois (tête + écran) : déjà sur design-v4 seule, pas touché ici.
- `budget-vitesse` : AUCUN plafond relevé (un relevé a été poussé puis annulé le 10 déc. : interdit). Les Ko se reprennent dans
  le code : au démarrage, des identifiants seuls (`src/ongletsChoix.js`) ; ajouter/retirer (`src/onglets/edition.js`), l'aperçu
  (`ModifierBarre.css`) et le nommage des places partent avec la feuille « Modifier ». Mesuré (build de la branche contre sa base
  a2c8fde, gzip) : démarrage 1 538 → 1 540 Ko (`audit-poids-demarrage`) ; App.js +2,6 Ko, App.css +0,03 Ko ; à la demande :
  ModifierBarre 1,3 + 0,4 Ko, EspaceEbayChoix 0,9 Ko, fr-reste 0,2 Ko, chaque langue ≈ 0,3 Ko.
  Les dépassements de `budget-vitesse` en CI (Ventes, Achats, Argent, Ma journée, Stock : 7 à 25 Ko) se voient AUSSI sur des
  branches de main sans ce lot (claude/ebay-heure-delai, claude/v4-ecrans, le 9 déc. au soir) : la mesure est bimodale (≈ 1 570
  ou ≈ 1 980 Ko selon les morceaux chargés dans la fenêtre).

## Geste de Julien
Aucun. Pour essayer : Menu (le « ⋯ ») → « Onglets de la barre ».
