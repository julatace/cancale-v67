# 29 déc. 2026 — revue « ext-moteur » : corrections (branche `claude/v18-rv-ext-moteur-29dec`)

Base : `claude/v18-suite-28dec` (extension 5.818.0, version NON montée ; les 3 zips refaits à chaque commit).
33 constats relus dans le code avant d'y toucher. Tout est dans `vinted-sync-extension/background.js`
(plus `inject.js`, `vrm-ui.js`, `src/reglagesFavoris.js` et sa copie).

## Corrigés

**Visuel**
- Favoris : le lien / la cloche à toucher entourés de l'accent vert sapin (#0F6B4C), plus d'orange (background.js + inject.js, 6 copies).
- Onglet de travail : la raison en blanc gras (plus d'ambre) ; « tes tâches » ; une phrase (« Ne ferme pas cet onglet. ») ;
  le titre de l'onglet traduit (`f6_travail_titre`, 5 langues). Banc `onglet-travail-voile` : le texte attendu suit.
- Bandeau de mise à jour Leboncoin : la carte, les boutons (44 px, UN plein) et les 5 langues du bandeau Vinted (`RAPPEL_LBC`).

**Vitesse / données (§4.4, §4.5)**
- Fiche d'annonce ouverte : sa fiche lue par projection d'abord ; identique ⇒ ni lecture entière ni réécriture de `vinted_item_details`.
- Date de mise en ligne déjà connue (lue en scalaire) ⇒ plus de comparer-et-échanger sur `vinted_listing_dates`.
- `archiverLot` : les coffres lus par PROJECTION (plus `select=id,data`) ; seules les lignes qui changent sont relues entières
  (`id=in.(…)`, par 50) et le calcul refait sur elles (`versBrouillon` gardé) ; une ligne existante n'est jamais réécrite sans
  avoir été relue ; relecture ratée ⇒ rien.
- « À finir » : filtre des états EN BASE (en cours · « fait » sans nouvelle), les plus récentes d'abord ; dédoublonné.
- `fichesDepotLues` et `dressingPlus` : paginés (`sbGetTout`), plus tronqués à 1000.
- `buildLbcData` / `buildEbayData` : `main` pas lue ⇒ `lecturesKO` (plus une file vide présentée comme vraie).

**Textes**
- Republication par le formulaire refusée après suppression : la raison de Vinted + « Actions → Brouillons → en ligne » + le geste (comme les requêtes).
- Brouillon en trop : « VRM le supprime pour toi (panneau VRM, sur le brouillon : « Supprimer », confirmé) » au lieu de « à la main dans Vinted ».
- Notifications discrètes : agent arrêté = « À vérifier dans VRM », main rendue par l'IA = « Nouveau message », offre-suite et sans-mini = offre.
  `audit-train-ext-19` L1 : le titre attendu suit le changement voulu (même règle : aucun détail).
- Offre sans prix mini : par `creerNotifBureau` (réglage discret suivi), l'article nommé (N°, sinon titre, et le compte), le toucher ouvre le panneau.
- Outil d'achat (tiers) : ses notifications suivent aussi le réglage discret.
- « L'IA te passe la main » : le toucher ouvre le panneau.
- Baisse bloquée sous le plancher : « Baisse le prix mini de cet article… » (plus « réponds toi-même ») ; un prix PLUS HAUT bloqué = « Prix bloqué ».
- « Autre compte » / « aucun compte lisible » : le compte est nommé, le geste dit. Mutation `garde_credule` (audit-robustesse) suivie, en regex.
- Rythme des favoris : « au hasard (20 à 60 s, ou ta cadence) » (src + copie refaite par `recopier-gardes-extension`).
- Toutes les notifications de bureau dans SA langue VRM (`langueNotif`, mémoire 1 h), Chrome seulement si pas sue.

**Sécurité**
- `tiersRecevoirDetails` / `tiersRecevoirRetourPdf` : les mêmes portes que les achats (outil en service, offre, Kops).
  Le PDF de retour n'est gardé que pour un n° que l'outil a déjà montré (résumé des retours), jamais par-dessus le bordereau
  d'une autre source, et après les détails en cours. `audit-kops-retours` : contrôle S + 2 mutations (23/23 rouges).
- Écritures captées : chemins d'authentification (`/auth/`, oauth, two_factor, token(s), login, session(s)) et corps portant un
  mot de passe / jeton / code à usage unique ⇒ corps retiré, adresse sans sa requête.

**Bugs**
- Réservation de 2–3 places qui ne tiendra jamais sous la cadence appliquée : code `plafond-trop-bas`, phrase claire, 1 h (plus « dans 1 min » ni NaN).
- « Reprendre » : la place de la mise en ligne reste TENUE après la suppression (jeton interne `placeReservee`, rendu s'il ne sert pas).
- Coup d'essai avant la lecture d'une republication : seuil = SA cadence ; son geste de sécurité rendu aussi.
- Canal temps réel : chaque prise garde SON battement (plus de fuite ni de battement coupé par une vieille prise).

## Écartés / restants
- Copie VRM imitée par un script de la page (`VRM_COPIE`) : la preuve entre extensions demanderait d'ouvrir `externally_connectable`
  à toutes les extensions (surface d'attaque) ; le choix écrit en 5.775 (« une annonce imitée ne peut que mettre en retrait : le sens
  sûr ») est gardé. Non fait.
- `archiverLot` lit encore `vinted_item_details` en entier (une ligne) ; `donneesInfosPage` lit encore `vinted_listing_dates` en entier
  (cache 2 min) : la projection par clé demanderait des centaines de clés. Partiel.

## Audits
Verts : ceux qui touchent les fichiers changés (republication, garde-prix, offres, notifications, favoris, Leboncoin, coffre, kops,
robustesse --prouve = mêmes 3 « texte visé n'existe plus » qu'avant), audit-traduction, audit-tdz, audit-variables, audit-extension-zip.
Rouges AVANT ce lot (inchangés) : audit-favoris-discretion D6, audit-reponse-acheteur R1, audit-traduction-restes (PiecesEcrans.jsx).
audit-coherence : coupé à 10 min (lecture de l'historique), aucun rouge avant la coupure.

Geste de Julien : aucun (installer la 5.818.0 quand elle est servie).
