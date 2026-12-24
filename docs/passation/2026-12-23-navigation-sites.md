# 23 déc. 2026 — Navigation « comme Boursorama » : les espaces de site

Décision de Julien (23 déc., « Vas-y, c'est incroyable ») : spécification, table des cas et plan en 5 étapes dans
`docs/passation/2026-12-23-vinted-ebay-archi.md` §6 (branche `claude/vinted-ebay-archi-23dec`). Maquettes validées :
`.banc-archi/shots/bourso/` (source `maquettes/bourso.html`, jetons `--page #0B0B0D`, `--carte #17171A`, teal Vinted `#5EC8CF`,
eBay `#8FA8D6`, filet = dégradé 2 px, pastille 10 px).

Branche : `claude/navigation-sites-23dec` (worktree `/home/user/wt/navigation-sites`).

## ⚠️ Base de la branche (écart à la consigne « depuis origin/main »)
Les trois branches à fusionner (`vinted-ebay-archi`, `design-partout`, `messages-complet`) descendent de `claude/train-app-6-23dec`,
qui n'est pas encore dans `main` (extension 5.771 sur main, 5.772 sur le train ; ~40 conflits, dont des zips et un numéro
d'extension à inventer). La branche part donc de `origin/claude/vinted-ebay-archi-23dec` et fusionne les deux autres (vrais
`git merge`, conflits CLAUDE.md / nouveautes résolus par union). Elle porte le train 6 : c'est le train qui amènera `main`.

## Les 5 points « à trancher » (recommandations appliquées, le coordinateur les présente à Julien)
1. Barre personnalisée SÉPARÉMENT au téléphone et à l'ordinateur (`vrm_barres` : `tel` / `ordi`).
2. « + » au niveau 1 et en bas de la colonne ; dans un espace, prérempli sur ce site.
3. Messages au niveau 1 : pas par défaut, ajoutable (`N1_AJOUTABLES`).
4. Leboncoin et Vestiaire : un espace chacun dès qu'ils sont ouverts et prouvés.
5. eBay `#8FA8D6`.

## Les pièces
| fichier | rôle |
|---|---|
| `src/navigation/espaces.js` | règles pures : sites du niveau 1, barres par défaut, onglets et « Plus » de chaque espace, espace de l'écran courant (`espaceCourant`), barres personnalisées (`vrm_barres`, `barreDe`, `poserBarre`), remplacer/empiler l'historique (`entreeEspace`), rond Messages (`ongletMessagesVisible`), dernier onglet (`vrm_espaces_dernier`) |
| `src/navigation/reglagesSites.js` | les réglages PAR SITE (chaque rangée à un seul endroit, aucune clé perdue) + la demande « ouvrir les réglages de ce site » |
| `src/navigation/EspaceUI.jsx` | dessin : bandeau de l'espace (‹, pastille, autre site, ⋯), feuille « Plus », glisser du bord |
| `scripts/audit-reglages-sites.cjs` | R1–R5 + `--prouve` (5 mutations) |
| `src/i18n/langues/*/espaces.js` | textes `esp.*`, 5 langues |

## État
- Étape 1 (règles + réglages par site) : faite. `audit-reglages-sites --prouve` vert (R4 : `Reglages.jsx` filtre les rangées de site
  du général et les rend dans `site-<site>` ; Paramètres → Plateformes porte « Réglages Vinted › / Réglages eBay › »).
- Étape 2 (coque) : faite (à vérifier sur captures).
  - `App.jsx` : `NAV_ESPACE` (gestes partagés : entrer, revenir, Plus), `entreeNiveau1`, `BottomBar` (barre du niveau ou de l'espace :
    `data-barre-n1` / `data-barre-espace`, `data-barre-ids`), `LateraleNative` (tête = SA barre ordi + Messages ; dans un espace
    `data-lat-espace`, « ‹ · pastille · nom », onglets du site, son Plus), `TeteNative enEspace` (ni rond Menu ni grille ni retour
    vers le Menu dans un espace : le « ⋯ » de la tête de l'espace les porte), `AppCoeur` (espace calculé à chaque rendu,
    `poserEspacePage`, barres `useBarres(OUTILS_BARRES)`, page « Plus » collante, dernier écran du niveau 1, glisser du bord,
    `espace_<site>` ⇒ l'espace), historique (`vrmZone`, `vrmEspaceDepuis` : même espace ⇒ remplacer, niveau 1 → espace ⇒ empiler).
  - `ongletMessagesVisible()` d'App est la règle d'espaces.js (le rond Messages se retire dans un espace qui a l'onglet Messages).
  - Messages Vinted : la zone (conversations / favoris) est publiée par l'écran (`window.__vrmMsgZoneEspace`, `vrm:msg-zone`
    detail.espace) et posée par la barre (`vrm:msg-zone-poser`).
  - Liens profonds : rien à recâbler — l'espace se DÉDUIT de l'écran (`?tab=plat_ebay&section=offres` ⇒ eBay · Offres, banc E5).
  - Barre : `nav` + `aria-current` (le contrat de `BarreOnglets`, gardé ; la spec disait `tablist`).
  - CLAUDE.md §3 « Onglets de site » remplacée (l'ancienne ligne, telle quelle, à la fin de `historique-interface-stock.md`) ; la
    rangée « … » de §8 déplacée telle quelle dans `historique-vinted-extension.md` (CLAUDE.md 58,6 Ko).
  - Banc `scripts/bancs/navigation-sites.cjs` (N1, E1–E6, C1, Z ; 5 profils).
  - Rouges trouvés NON dus à ce lot (identiques sur la base f8c9f46) : `audit-onglets-d` C3 (rangée abonnement) ; doublons
    `offres-finales` / `kops-retour-a-faire` dans `src/nouveautesLangues.js` (avertissement du build, venus de la branche archi).
- Retours du coordinateur (23 déc. soir), faits :
  - libellés courts dans la barre (`court`) : « Favoris » (Favoris et offres) et « Retours » (Retours et litiges), le nom entier en
    `aria-label` ; 5 langues ; banc E8 (aucun libellé coupé à 390) ;
  - 1512 : « ‹ • Vinted » et le « + » espacés (`.vrm-esp-lat-tete`, 12 px) ; « Tout l'écran eBay » caché dans l'espace d'un autre site ;
  - dans un espace, le grand titre = l'onglet (`titreOngletEspace`) ; la 2e rangée ne garde que les sections de CET onglet
    (`sectionsSousOnglet`) ; la carte « Litiges et retours » cachée quand « Retours » est dans la barre ; la tête « Offres eBay »
    (logo + phrase) cachée dans l'espace eBay ; banc E7 (titre, rangée, carte, tête, au plus un rond flottant) ;
  - E6 (« Réglages Vinted » ouvrait Paramètres généraux) : `catsSite` dans l'ancien dessin aussi ; tuiles de Paramètres sans mot coupé
    (`hyphens:auto`, plus de `anywhere`) ;
  - les bancs jugent le DESSIN ACTUEL (`BANC_DESIGN_V2=defaut`) ; les bâtons d'Aujourd'hui : rien retiré (consigne annulée).
  - « Extension éteinte · jamais vue ici » : vrai sur la base inventée (aucune présence d'extension servie).
- Bancs de la règle du 19 déc. réécrits sur la nouvelle : `barre-sites-prouves` (S1–S5 ; S4 lit la colonne à l'ordinateur ; le
  contrôle « +59 à confirmer » de l'ancienne page de site est retiré avec la page), `onglets-choix` (K1–K9, N2–N6 ; le Menu se
  referme avant K4 ; « Tous les sites » de N4 retiré avec le filtre d'avant), `messages-partout` (l'onglet Messages d'un espace
  remplace le rond, sa pastille = la même source `nMessagesPastille`), `natif-coque` (N1 par base, la colonne d'un espace).
- Étape 3, faite : filtre « Relié » dans les filtres d'Annonces d'un espace (« Seulement sur <site> » / « Aussi sur <autre> »,
  `src/navigation/relie.js`, « pas su » n'est jamais « seul ») ; la rangée Plateforme cachée dans un espace ; `audit-relie --prouve`.
- Étape 4, faite :
  - « Modifier la barre » (`FeuilleModifierBarre`) refaite sur `ListeOrdonnee` : aperçu, poignée à glisser, − / +, 3 à 5 (barre pleine :
    le dernier cède), « Rétablir » ; ouverte par l'APPUI LONG sur la barre (550 ms, le toucher suivant ne change pas d'onglet), le
    « Plus » de l'espace, le Menu « Onglets de la barre » ; l'ancienne feuille `HoteModifierOnglets` reste montée mais plus ouverte ;
  - « Publier aussi sur <l'autre> » dans la feuille de gestes d'un article (espace Vinted ou eBay, article absent de l'autre) :
    `vrm:publication` {ficheId, sites:[autre], depuis:'publier-aussi', sourceRect} (point d'entrée de l'agent publier-deux-sites, non
    fusionné ici) ; l'arc (`useArcPublication`) part de la vignette vers la pastille de l'autre site à `vrm:publication-lancee` ;
  - le « + » d'un espace prépare l'article pour CE site (`choixDansEspace`, src/atelier/publier.js ; audit-relie R6–R7) ;
  - Menu « Sites » : un site ouvre SON espace (`ouvrirOnglet` passe par `allerEspace`).
- Bancs, 2e et 3e passes (dessin actuel) — trouvé et corrigé :
  - le rond flottant inconnu d'eBay · Offres = « Retrouver un colis » (`data-scan-retrouver-bouton`) + la loupe des colis de Ventes :
    dans l'espace eBay, seulement sur Commandes ;
  - lien profond (`?tab=plat_ebay&section=offres`) : « ‹ » revenait au même espace (l'entrée d'origine passait pour le niveau 1) ;
  - premier chargement sur un appareil (aucun souvenir `vrm_barre_sites`) : la barre et la colonne du niveau 1 tiennent leur place
    sans montrer leurs onglets tant que les sites ne sont pas lus (12 s au plus), la place de la tête d'espace est tenue (inerte,
    invisible) sur un écran d'espace ; `auMoins` (sites déjà prouvés) ouvre l'espace plus tôt ;
  - zone sûre du haut : une fois (la tête de l'espace), drapeau racine `data-vrm-espace` ;
  - Messages posé dans SA barre (`vrm_barres`) : sans rond de retour (`placeDeBarre` lit la barre de la page) ;
  - dans un espace, pas de 2e bandeau « logo · nom · Tous les sites » (`vueSiteIci`).
- 4e passe (fin de soirée) :
  - « Admin » (`administration`) dans SA barre : le PROPRIÉTAIRE seul, décidé par le serveur (`useEstProprietaire`, posé par la coque
    `poserProprietaireBarre`) ; tout autre compte : absent du catalogue, une barre RANGÉE avec « administration » l'ignore (`barreDe`
    ne garde que le catalogue) ; « pas su » = pas propriétaire ; la route reste refusée côté serveur. audit-espaces A9 (5 contrôles)
    + 2 mutations rouges. L'écran et son entrée du Menu : agent parametres-coherence (branche claude/parametres-coherence-23dec) ;
  - l'écran commun (Ventes, Achats…) ouvert dans l'espace d'un site GARDE le filtre de ce site (onglets-choix N4/N5) : seul le bandeau
    « logo · nom » est retiré (`bandeauVueSite`) ;
  - « Relié » lit les autres sites PROUVÉS (la source de la barre), plus ceux d'un filtre d'écran (navigation-sites E11) ;
  - attente des sites sur un écran d'espace : la tête est dessinée comme dans l'espace (`attenteEsp` : `enEspace`, drapeau
    `data-vrm-espace="attente"`, pas de rond Messages) ; la règle de la zone sûre passe dans la couche `vrm-v3` (celle de v4.css).
  - page défilée dans un espace : la tête de l'espace reste collée en haut (opaque, elle porte la zone sûre) et la barre du titre se
    colle juste dessous (`top: zone sûre + 60`) — avant, la barre défilée passait sous l'encoche (onglets-v3 V8 ; V2 adapté : le bloc
    du haut d'un espace = tête + barre) ; Annonces dans un espace : ni rangée ni pilule de site (la plateforme est l'espace, les
    comptes restent ; E11 juge les pilules `data-fsc-site`).
  - Bancs, 4e passe (dist à jour) : navigation-sites 40/40 (vinted1 + vinted-ebay), onglets-choix 48/48, barre-sites-prouves 40/40,
    onglets-v3 Ventes : V2 et V8 verts ; reste V1 = le squelette de Ventes ne tient pas la place du bouton « Imprimer N bordereaux »
    (78 px insérés entre « Coût d'achat » et « À envoyer » à l'arrivée des données) — contenu de l'écran, pas la navigation ;
    l'agent du design (offres-v3) dit que ce n'est pas son lot non plus : à confier.
- 5e passe (24 déc., train 7, branche claude/navigation-catalogue-unique-24dec) — UN SEUL CATALOGUE DE BARRE :
  - src/navigation/espaces.js est LE catalogue : la barre du téléphone, la tête de la colonne de l'ordinateur (`barreColonne`), le
    Menu (« Plus » = les écrans du défaut qu'elle a retirés, `horsBarreNiveau1`), la tête (`tabsBarreN1` ⇐ `idsNiveau1`) et l'entrée
    allumée lisent SA barre du niveau 1, posée par la coque (`poserEspacePage(espace, ids, n1)`) ;
  - « Admin » posé par le PROPRIÉTAIRE au téléphone est aussi en tête de la colonne de l'ordinateur (téléphone et ordinateur restent
    deux barres ; seul l'outil du propriétaire suit d'un appareil à l'autre) ; un autre compte ne l'a jamais (A9, A10) ;
  - src/ongletsChoix.js ne garde que le contexte (sites prouvés, eBay) et le site en cours ; l'ancienne barre du 9 déc.
    (`vrm_onglets_barre`, « Plus », src/onglets/ModifierBarre.jsx, src/onglets/edition.js, `HoteModifierOnglets`) est RETIRÉE — la
    clé reste dans SYNC_KEYS (rien perdu), plus lue ; Réglages → « Onglets de la barre » ouvre « Modifier la barre » des espaces
    (avant : l'ancienne feuille, l'autre catalogue) ;
  - audit-espaces A10 (Admin du téléphone dans la colonne) + A11 (un seul catalogue : aucune exportation ni importation de l'ancien,
    la coque lit espaces.js), 4 mutations rouges ; audit-onglets-choix réécrit sur `vrm_barres` + le site en cours (4 mutations) ;
    audit-onglets-sites P4–P6 et audit-barre-achats B1 rejugés sur la barre du 23 déc. (Ma journée · sites prouvés · Stock · Argent) ;
  - Leboncoin : la couleur de son espace est l'encre secondaire (`--n-encre-2`), monochrome comme le « lbc » des marques — aucun orange
    (audit-style-vintex S6 vert, l'audit n'est pas affaibli) ;
  - le lien `dist` commis par erreur au merge nouveau-partout (08aa462f15) est retiré ; `/dist` ajouté à .gitignore ;
  - reste : la forme d'attente du démarrage (public/, audit-demarrage-titres) lit encore `vrm_onglets_barre` pour dessiner la barre
    grise de la 1re image — à rebrancher sur `vrm_barres` (dessin seulement, aucun geste) ; « Onglets de la barre » n'est pas proposé
    dans les Réglages de l'ordinateur (`!ordiR`, d'avant ce lot). → les deux faits en 6e passe, ci-dessous.
- 6e passe (24 déc., même branche) — LES DEUX RESTES :
  - forme d'attente du démarrage (public/demarrage-titres.js, fabriqué par audit-demarrage-titres `--ecrire`) : elle ne lit plus
    `vrm_onglets_barre` ni `vrm_barre_ebay:*`, et ne dessine plus aucune barre écrite en dur (l'ancienne Aujourd'hui · Annonces · Ventes ·
    Achats · Argent : c'était elle qui clignotait avant la nouvelle). Elle redessine SEULEMENT la copie notée par l'app
    (src/barreDessin.js), désormais v2 et portant `b` = SES barres du téléphone (`vrm_barres`.tel) au moment de la noter : la copie
    ne vaut que si `vrm_barres`.tel est le même (changé ici ou ailleurs, « Rétablir », illisible ⇒ grise) ; une copie v1 (d'avant la
    navigation à deux niveaux) n'est jamais redessinée. Sans copie juste : grise (la barre par défaut dépend des sites prouvés, inconnus
    avant l'app). L'app renote la copie quand `vrm_barres` change sans changer le dessin (BottomBar, `signatureBarres`).
    audit-demarrage-titres : E3 (rien de noté ⇒ grise), E6 réécrit (10 cas + parité de lecture app/forme d'attente sur 8 formes de
    `vrm_barres`), E10 sur une copie v2 ; rouge sur la forme d'attente d'avant (E3, E6, E10) et sur 4 mutations (lecture de `vrm_barres`
    retirée, copie v1 acceptée, version de `vrm_barres` ignorée côté forme d'attente puis côté app). Banc barre-des-la-premiere-image :
    `vrm_barres` posé + une copie v1 à la 1re visite (B1 grise, B2 copie v2 notée, B3 redessinée) ;
  - « Onglets de la barre » proposé aussi dans les Réglages de l'ordinateur (Apparence) : il ouvre « Modifier la barre » de
    l'ORDINATEUR (la tête de la colonne, `appareilBarre`), description « Choisis et range les onglets de la colonne. »
    (`onglets.reglage.descOrdi`, 5 langues) ; la feuille porte `data-esp-modifier-feuille="ordi|tel"`. Banc parametres-propres M
    (1512) rejugé : présent ET ouvre la feuille de l'ordinateur (il exigeait l'absence).
  - banc messages-partout (6 rouges à 390 signalés par l'intendant sur 0bc1eaceca) : défaut du BANC, pas de l'app. Dans l'espace
    Vinted, Messages est un ONGLET de la barre : passer d'un onglet à l'autre REMPLACE l'entrée de l'historique (`entreeEspace`, règle
    des espaces) — le `goBack` du banc quittait donc l'espace. Rejugé : l'entrée est remplacée (`history.length` inchangé) et toucher
    l'onglet d'avant y ramène ; 62/0 (4 formes). Le rond Messages (écrans sans onglet Messages) garde son retour « ‹ » jugé tel quel ;
  - bancs sur le build de la branche : barre-des-la-premiere-image 5/0 (B3 juge l'onglet allumé de l'app : Ventes n'est plus une place
    du niveau 1), parametres-propres M vert aux 2 tailles (rouge restant T « journal-vrm » : titre, fichiers non touchés ici),
    navigation-sites 65/0, onglets-choix 48/0 (K7 rouge une fois en clair, vert au 2e passage : à surveiller), barre-sites-prouves 69/0.
- Rouges d'avant ce lot (identiques sur main, non touchés) : natif-coque K2 (v4.css lit `env()` en direct : la zone sûre simulée du banc
  ne s'applique pas) et K3 (`.n-barre-centre` absent de la tête v4) ; audit-onglets-d C3.
- Étape 5 : bancs E1–E11 de `navigation-sites` (une ligne du tableau chacun) + audits ; à compléter si une ligne manque.

## Bancs d'avant qui jugent la règle du 19 déc. (à adapter, la décision a changé)
`barre-sites-prouves` (S1 « la barre est toujours Aujourd'hui · Annonces · Ventes · Achats · Argent »), `onglets-choix`, `onglets-v3`,
`messages-partout` (le rond sur les 5 écrans de la barre), `barre-onglets` : à relire un par un — ce qui jugeait l'ANCIENNE barre se
réécrit sur la nouvelle règle, jamais supprimé.
