# 15 déc. 2026 — iPhone : un tout petit panneau ; le robot dit les bordereaux (extension 5.655.0)

Branche `claude/orion-mini-panneau-15dec`. Capacité `minitel` (fonction `miniEtat`), arrivée en **5.655.0**.

## Ce que Julien a demandé (15 déc., mot pour mot)

1. « je veux que tu enlèves le panneau sur l'extension pour les iPhone pas ordi avec les articles les favoris je veux juste
   que un tout petit panneau s'affiche avec la dernière mise à jour et les dernières infos captées prend en compte les
   bordereaux »
2. « Et le robot doit aussi dire que il capte les bordereaux sur ordi »
3. « Tout doit être parfait, elle doit tout bien envoyer, tout bien faire. »
4. « Tout doit respecter le design sobre et minimaliste du site. »

## Ce qui est fait

### L'iPhone (paquet Orion, `VRM_UI.telephone()`) : plus de grand panneau
- `vrm-badge.js`, bloc `<mini-iphone-regle>` : sur l'iPhone, extension connectée, sur Vinted / Leboncoin / Vestiaire,
  le grand panneau (Accueil, Articles, Favoris, Commandes…) n'est plus rendu. À sa place, une pastille à côté du logo :
  - ligne 1 : « Mis à jour à 16:23 » (heure de la DERNIÈRE écriture ACCEPTÉE par la base pour CE compte, sur CE site ;
    autre jour : « Mis à jour le 14 déc., 16:23 » ; rien de su : « Mis à jour : — ») ;
  - ligne 2 : « 10 annonces · 5 ventes · 1 bordereau » (Vestiaire : + j'aime ; Leboncoin : annonces, ventes) ; un nombre
    pas su s'écrit « — », jamais 0 ; rien de lu du tout ⇒ la ligne 2 n'est pas écrite (texte minimal).
  - Jetons du panneau seulement (`--carte`, `--texte`, `--pale`, `--bord`, `--plan-ombre`) : aucune couleur nouvelle.
  - Elle ne prend aucun toucher (`pointer-events: none`) : la page reste à lui. Le logo (44 px) la replie / la déplie
    (`vrmMini10Replie`), il n'ouvre plus rien.
  - Pas connecté, changement de compte, formulaire demandé, cadre de vrm.center : l'ancien chemin (il faut pouvoir se
    connecter).
- Rien n'est retiré de la capture : les lectures (annonces, ventes, bordereaux, suivis, favoris, profil) tournent
  comme avant ; seul l'affichage change. Les listes (Articles, Favoris) ne sont plus demandées au fond sur l'iPhone.
- Textes : clés `mi_*` de `vrm-ui.js`, en fr/en/es/it/de.

### La trace « dernier lu » (`background.js`, bloc `<derniers-lus-regle>`)
- `annoncerCapteUn` (appelé APRÈS une écriture acceptée) note `vrmDerniersLus` : par `site:compte`, l'heure, les
  nombres lus par sorte, et les bordereaux (id, heure ; 48 h, 200 au plus ; 40 comptes au plus). Noté même quand le robot
  est coupé (la trace n'est pas le robot). Une écriture REFUSÉE ne note rien.
- `miniEtat(url, tabId)` (message `miniEtat` du badge) : le compte de l'ONGLET (`compteOngletCapte`), jamais un autre ;
  bordereaux = ceux des dernières 24 h.

### L'ordinateur : le robot dit les bordereaux
- `vrm-capte.js`, `lireBords()` : à l'ouverture d'une page (et au retour sur l'onglet), les bordereaux rangés depuis la
  dernière annonce (marque `vrmRobotBordsDits`, posée AVANT de parler) sont dits une fois : « Lu, dans VRM : 1 bordereau
  (+1) ». Un PDF de bordereau se range souvent dans un onglet de fond : avant, le robot ne le disait jamais. La page
  d'après ne le redit pas. Robot coupé / « non » : rien.

### Deux pertes de capture trouvées sur Orion et corrigées (« tout bien envoyer »)
1. **Le coffre des annonces ne gardait que la dernière page.** Sur Orion, le dressing arrive par pages de 20 et
   `assemblerDressingPage` (5.648) assemble la liste écrite ; mais `archiverLot`, `noterSuiviAnnonces` et `noterCourbes`
   recevaient seulement les 20 articles BRUTS de la dernière page. Désormais les bruts compacts (`brutCompact` :
   article maigre + `user_id` + photos pleine taille) sont gardés avec les pages (10 min) et le coffre reçoit les 95.
   `user_id` gardé : la garde « courbes du propriétaire seulement » reste.
2. **Le robot annonçait 15 annonces au lieu de 95** (la dernière page) : `capteVinted` reçoit la liste assemblée.

## Les preuves
- `scripts/audit-orion-mini.cjs` (vrai `background.js`, `_fond-vm.cjs`) : 28 verts. Une visite Orion (5 pages de 20,
  2 ventes, 1 bordereau PDF) ; trace, compte de l'onglet, bordereau refusé ⇒ rien, robot coupé ⇒ trace quand même,
  coffre à 95 avec photos ; **T5 : les écritures envoyées à la base, avant (`origin/main`) et après, sur les mêmes pages,
  Orion ET Chrome, sont identiques** (horodatages normalisés ; le coffre d'après contient celui d'avant) et les requêtes
  à Vinted sont les mêmes. `--prouve` : 6/6 mutations rouges ; sur le fond d'avant (`--src`) : 15 rouges.
- `scripts/bancs/orion-mini-panneau.cjs` (390 px tactile clair/sombre, 1512 px) : 40 verts ; `--prouve` 3/3 ; sur
  l'arbre d'avant (`BANC_EXT`) : 26 rouges. Captures regardées.
- `scripts/bancs/extension-iphone.cjs` : la moitié iPhone (I1–I3) suit la décision (plus de grand panneau) ; ses deux
  rouges « I4 Ici, je peux à 1512 » existaient déjà sur `main` avant ce chantier (le panneau sobre 5.646 ne le montre
  plus à l'ordinateur) — pas touchés ici.
- Verts : build, coherence, traduction, quoi-de-neuf, extension-zip, extension-navigateurs, familles-extension,
  garde-fous-capture, orion-annonces, arrivee-capte, bordereau-pdf, fusion, popup-capte, push-capte-fond, recreer,
  robot-relie, vc-favoris-messages, vestiaire-tout, achats-outil-tiers ; bancs extension-robot, robot-relie,
  panneau-simple.

## Geste de Julien
Installer **5.655.0** : `VRM-extension.zip` à l'ordinateur ; sur l'iPhone, `VRM-Orion-dossier.zip` (ou `VRM-Orion.xpi`).
