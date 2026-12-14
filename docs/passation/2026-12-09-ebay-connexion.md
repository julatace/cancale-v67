# 9 déc. 2026 — La connexion eBay, belle (lot `ebay-connexion-belle`)

## La demande (Julien, mot pour mot)
« faisait vraiment très très brouillon » ; « un bel onglet de connexion quand on connecte le eBay » ;
plusieurs comptes « bien clair » ; « particulier » / « professionnel » clair ; « un vrai accompagnement
avec des animations, des pop-ups, comme les autres applications mais mieux » ; « que tout soit parfait ».

## Ce qui a été fait
Écran : `?tab=plat_ebay&section=compte` (composant `EbayConnexion` de `src/ecrans/Ebay.jsx`).

| pièce | fichier | quoi |
|---|---|---|
| règles pures | `src/ebay/connexionBelle.js` | type et site LUS (jamais devinés), compte par défaut, compte du retour, état de l'accompagnement, liaison N° par SKU `VRM-{n°}` |
| écrans | `src/ebay/ConnexionEbayBelle.jsx` | `AccueilEbay`, `RetourEbay`, `ComptesEbay` (+ feuille du compte), `GuideEbay` |
| style | `src/ebay/connexion-ebay.css` (chargé avec le morceau, hors CSS de démarrage) | jetons v3 seuls, décalage 12 ms/élément, mouvement réduit respecté |
| textes | `src/i18n/langues/{fr,en,es,it,de}/ebayConnexion.js` | 78 clés `ecx.*`, 5 langues |
| contrôle | `scripts/audit-ebay-connexion.cjs` | 42 contrôles, 13 mutations qui rougissent ; rouge sur origin/main |
| banc | `scripts/bancs/ebay-connexion-belle.cjs` | 390 et 1512 px, clair et sombre, 3 comptes (pro FR, particulier DE, type pas lu), mouvement réduit |

`src/ebay/ConnexionEbayGuidee.jsx` (les trois étapes d'avant) est retiré.

### 1. Pas relié : l'accueil
Logo, titre, une phrase, « VRM pourra » (4 rangées à icône), « VRM ne fera jamais » (acheter une étiquette,
livraison gratuite, accepter sans toi — §2.8 et §3), « Pourquoi ? » pour le reste, UN bouton blanc
« Connecter eBay ». Base injoignable ⇒ le bouton dit « pas su », rien n'est promis.

### 2. Le retour d'eBay
Une feuille : sceau animé (cercle puis coche tracés), « Compte eBay « x » ajouté », « Vérifié chez eBay »,
et le site et le type **tels qu'eBay les a rendus** (`GetUser` : `SellerBusinessType` Commercial ⇒ pro,
Private ⇒ particulier, `User.Site`) ; pas lu ⇒ « — ». Erreur ⇒ la phrase traduite de la raison et
« Réessayer ». Le premier retour réussi propose « Bien démarrer » ; ensuite il ne s'ouvre plus seul.

### 3. Plusieurs comptes
Une liste v4 : initiales, pseudo, « site · particulier/pro » ou « — », « Par défaut » (seulement s'il y a
plusieurs comptes), jeton qui expire bientôt dit. Toucher une rangée ouvre SA feuille : site, statut,
autorisation, « Choisir par défaut » (`vrm_ebay_compte_pub`, la clé qui existait déjà), « Reconnecter »,
« Déconnecter » — qui passe par **la même confirmation qu'avant** (`confirme:true` exigé par la route,
les règles d'offre qui restent chez eBay dites). Les jetons ne sont jamais lus par l'app : le registre
`ebay_comptes` ne porte que pseudo, clé, type, site, dates.

### 4. L'accompagnement (5 feuilles)
annonces (importer = la lecture de toujours) → numéros (combien de SKU `VRM-{n°}` sur combien, jamais
par titre) → politiques (lues chez eBay par `parametres`, « — » si pas lues) → automatismes (tous éteints,
lus par `autolire` ; « Choisir » mène à Paramètres → eBay automatismes, rien n'est allumé ici) → fini.
Chaque étape se passe ; l'état (`vrm_ebay_depart`, clé synchronisée neuve) garde où il en est ; une rangée
« Bien démarrer · n sur 4 » dans la liste des comptes le reprend. Aucune carte qui revient le relancer.

## Preuves
- `node scripts/audit-ebay-connexion.cjs` : 42 verts ; `--mutation` : 13/13 rougissent (type deviné, site
  supposé, défaut non relié, retour au hasard, guide qui revient seul, SKU par titre, deux pleins, « jamais »
  retiré, mouvement non réduit, ambre, déconnexion sans confirmation, phrase longue, mot « paire »).
- Sur origin/main : rouge (les modules n'existent pas).
- Bancs `ebay-complet`, `ebay-comptes`, `ebay-regle-offre` mis à la nouvelle forme (Déconnecter vit dans la
  feuille du compte ; l'accueil dit 4 + 3 rangées).

## Ce qui n'a pas changé
Aucune route serveur, aucun jeton, aucune règle d'offre, aucun automatisme allumé.

## Geste de Julien
Aucun.
