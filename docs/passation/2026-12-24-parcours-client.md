# 24 déc. 2026 — Le parcours d'un nouveau client, offre par offre (banc `parcours-client`)

Branche `claude/parcours-client-24dec` (part de `origin/claude/train-app-7-23dec`, 1364e1d30b). Pas de PR (consigne du coordinateur).
Julien, lancement : « tout doit être parfait ».

## Ce qui a été livré
- **`scripts/bancs/parcours-client.cjs`** — un banc chef d'orchestre. Il ne recopie aucun banc ; il compose :
  - la **vraie route `api/compte.js`** contre le faux Stripe à état (`scripts/_monde-paiement.cjs`) complété par
    **`scripts/_monde-offres.cjs`** (063 essai sans carte, 064 places, 065, quotas, changement d'offre) — extrait TEL QUEL
    d'`offre-999-parcours.cjs`, qui le `require` désormais (aucune ligne changée) ;
  - **l'APP parle à la route** : `mode=abonnement`, `essai-sans-carte`, `checkout`, `changer-plan`, `permis` partent de l'écran et
    sont exécutés par la vraie route au nom de la cliente ; la page Stripe (`checkout.stripe.com`) est **interceptée** : la cliente
    « paie 4242 » (`M.payer`), les webhooks signés partent à la route, puis le retour 302 sur `success_url` ;
  - le vrai `dist/` servi par `design-passe.cjs`, les bases inventées (design-passe `base`, le compte neuf de `compte-neuf.cjs`,
    les annonces et commandes d'`ebay-seul.cjs`), les juges d'`abonnement-propre` (aperçu) et d'`essentiel-extension` (île) ;
    la règle des écrans est LUE dans `api/_lib/plan-regle.js` (`porteeApp`), jamais réécrite.
- Offres : `gratuit` · `999-vinted` · `999-ebay` · `1999-vinted` · `1999-ebay` · `2499`.
- Étapes : accueil → tarifs → inscription → écran des offres (sur SON offre, site choisi) → essai (son toucher) → paiement
  (CGV, « S'abonner », Stripe intercepté, webhook) → premier démarrage (compte neuf) → extension (« Installer » télécharge le
  zip) → compte relié (barre) → annonces → Menu (sites floutés) → montée (île / feuille 24,99 €).
  À chaque étape : ni garde-fou, ni écran de connexion, ni écran vide, ni erreur de page ou React ; gestes ≥ 44 px à 390.
- `BANC_OFFRE=999-vinted` · `VUES=390s,390c,1512s,1512c` · `SHOTS=<dossier>` · `SORTIE_JSON` · `JOURNAL=1` · `BANC_DIST`.
  Durée : ≈ 45 min pour tout (6 offres × 4 vues, machine chargée) ; ≈ 8 min pour une vue.
- Rien en base réelle, aucun appel à Stripe réel, aucune donnée réelle (garde réseau chargée par le banc).

## Le tableau (24 déc., 22 h, dist du train 7 + la correction des CGV ; 1 854 verts, 12 rouges)

```
offre       │ accueil  tarifs  inscr  offre  essai  paiement  demarrage  extension  relie  annonces  menu  montee
gratuit     │   ✅      ✅      ✅     ✅     —       —          ✅         ✅        ✅      ✅      ✅     ✅
999-vinted  │   ✅      ⚠️      ✅     ✅     ✅      ✅         ✅         ✅        ✅      ✅      ✅     ✅
999-ebay    │   ✅      ⚠️      ✅     ✅     ✅      ✅         ✅         —         ✅      ✅      ✅     ✅
1999-vinted │   ✅      ⚠️      ✅     ✅     ✅      ✅         ✅         ✅        ✅      ✅      ✅     ✅
1999-ebay   │   ✅      ⚠️      ✅     ✅     ✅      ✅         ❌         —         ✅      ✅      ✅     ✅
2499        │   ✅      ⚠️      ✅     ✅     ✅      ✅         ❌         ✅        ✅      ✅      ✅     ✅
```
— = sans objet (Gratuit : ni essai ni paiement ; eBay seul : pas d'extension). ⚠️ = constat non bloquant (décision à prendre).

## Défauts trouvés

### Corrigé
**C1 · Les cases des CGV faisaient 38 px au doigt** (« J'accepte les conditions de vente », écran des offres, 390 tactile ; geste
obligatoire du paiement). `src/App.jsx` `CaseCgv` : `minHeight: 44` sur chaque ligne de case. Rouge sur le dist d'avant
(`[38,170]`, toutes les offres payantes), vert après (390 clair et sombre).

### Décrits, pas corrigés (décision de produit, ou fichier d'un autre chantier)
**D1 · Compte neuf eBay : « 0,00 € · 0 vente » alors que rien n'est lu** (1999-ebay, 390 et 1512). eBay relié (`ebay_comptes`),
commandes jamais lues (l'en-tête le dit : « vendeur_essai jamais relu »), et Aujourd'hui affiche « Vendu cette semaine 0,00 € ·
0 vente · 0 € aujourd'hui · CA 0,00 € ». §5 : « rien lu » ne vaut pas « rien ». Cause : `src/rienLu.js` `rienLuDe` — un compte sur un
autre site compte comme une lecture (« au moins une lecture rangée ou un compte sur un autre site ⇒ false »). Pas corrigé : la
correction simple (compte eBay sans commandes lues ⇒ « rien lu ») ferait dire à un vendeur eBay seul « L'extension lit tes comptes
Vinted · Brancher l'extension » (faux pour eBay) ; il faut un état « rien lu » propre à eBay (son geste : « Lire mes ventes eBay »
ou attendre la 1re lecture du serveur), et l'écran est celui du chantier semaine-alignee (Vendu cette semaine).
**D2 · Compte neuf Vinted + eBay (24,99 €) : Aujourd'hui complet sur un compte vide** — « 5 choses à revoir », « Imprimer les
bordereaux » en bouton plein sans aucun bordereau, porte-monnaie « En attente / Disponible » vides, « Dernières ventes » vide. Même
cause que D1 (le compte eBay relié éteint l'état « Rien n'est encore lu » de compte-neuf N1).
**D3 · Le choix fait sur /tarifs est perdu à l'inscription (⚠️ constat)**. Chaque geste de `/tarifs` mène à `/?inscription`
(`src/tarifs/Tarifs.jsx` : `lien={() => … '/?inscription'}`), sans l'offre. Après son compte créé, le client qui a touché
« Essayer » sur 19,99 € arrive sur Premiers pas, pas sur SON offre ; il doit retrouver Réglages → Abonnement (où l'écran, lui, sait
s'ouvrir sur une offre : `poserOffreDemandee`, `src/abonnement/ouvrirOffres.js`). Proposition : `/?inscription&offre=<cle>`, posée
par l'app en `vrm_offre_demandee` (et dans les métadonnées d'inscription pour survivre au lien de confirmation ouvert ailleurs),
puis Premiers pas propose « Commencer l'essai de <offre> » (aujourd'hui `PremiersGestes` ouvre toujours `pro`). Décision de Julien.
**D4 · Menu au téléphone : « Automatisatio / ns » coupé en deux lignes** (tuile Outils, 390, toutes les offres, clair et sombre).
Le mot ne tient pas dans la tuile à trois colonnes (§design-passe F : aucun mot coupé). Zone du Menu (chantiers barre-sites /
design-restes) : non touchée ici. Pistes : libellé court « Automatismes », ou `hyphens: manual` + taille de tuile.
**D5 · Écran des offres au téléphone : le prix des deux versions de site tronqué « 9,… »** (pastilles « Choisis ton site » de la
carte, `src/abonnement/VersionsSite.jsx`, 390). Le prix est déjà écrit en grand sur la carte : la pastille pourrait n'afficher que
le site au téléphone.

### Vérifié juste (rien à faire)
- Les 6 offres : la route range l'essai DE l'offre (plan + site), `checkout` ouvre la session au bon prix, le webhook signé (200)
  pose le plan, le retour dit « Abonné · <prix> », le serveur dit `actif` et la portée attendue (`apercu` · `extension` · `ebay` ·
  `complete`).
- 9,99 € Vinted : l'accueil = la carte « Ton VRM est dans l'extension » ; Annonces, Stock, le site ⇒ UNE île « Passer à 19,99 € »
  qui ouvre l'écran des offres ; la page de l'extension (« Brancher VRM ») et le Menu restent ouverts.
- 9,99 € eBay : annonces eBay nettes ; Automatismes ⇒ l'île 19,99 €.
- Gratuit : le détail est net (annonces, prix lisibles) ; Argent : sommes fermées (faux gabarit) + « Voir Tout VRM » ; Stock fermé.
- La barre du bas = Ma journée · les sites de SON offre · Stock · Argent ; à 1512 la colonne porte ses sites et aucun autre.
- Menu : site ouvert hors offre ⇒ « Avec l'offre supérieure » (flouté) ; Leboncoin, Vestiaire ⇒ « Arrive bientôt » ; 19,99 € Vinted :
  toucher eBay ⇒ la feuille propose 24,99 €.
- « Installer » (1512) télécharge `VRM-extension.zip` ; au téléphone « Sur ton ordinateur · Voir comment ».
- « À distance » : présent dans le Menu de 9,99 € Vinted (Aide → À distance), la branche adistance-999 est fusionnée dans le train.

## Preuves que le banc peut échouer
- C1 : rouge sur le dist d'avant (`[38,170]`), vert après la correction.
- Mutation du serveur (24 déc.) : `porteeApp('extension', 'vinted')` ⇒ `complete` dans api/_lib/plan-regle.js ⇒ 6 rouges sur
  `999-vinted` (essai, paiement, démarrage, relié, annonces, montée), restaurée ensuite. Première version du banc : la portée
  attendue était TIRÉE de `porteeApp` et la mutation passait verte (tautologie) — la portée attendue est maintenant la décision,
  écrite dans `OFFRES` ; la barre et les sites floutés attendus aussi.
- D1/D2 rougissent sur le train tel qu'il est.
- Ouverts à 9,99 € vérifiés sans île : À distance, Parrainage, Connexions (Vinted) ; Parrainage, Mes comptes (eBay).

## Captures
`SHOTS=<dossier>` : `public-<vue>-01-accueil/02-tarifs/03-inscription`, puis `<offre>-<vue>-04-offre … 13-montee`. Regardées pour
9,99 € Vinted et 19,99 € Vinted (390 et 1512, clair et sombre). Les captures ne montent pas dans le dépôt.

## Pour la suite
- D1/D2 : un état « rien lu » par site (Vinted : l'extension ; eBay : la 1re lecture du serveur), dans `src/rienLu.js`, avec le
  geste du bon site ; le banc rougit tant que ce n'est pas fait (`1999-ebay` et `2499`, étape demarrage).
- D3 : quand Julien tranche, passer le constat en contrôle bloquant (retirer `{ constat: true }` dans le banc).
- Le banc n'est pas en CI (45 min) : le lancer par `BANC_OFFRE` / `VUES`.
