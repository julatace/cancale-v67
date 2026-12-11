# 9 déc. — La vente Vestiaire, captée, montrée, prête à expédier (ext. 5.590.0)

Ce que Julien a demandé (9 déc., il venait de vendre un sac sur Vestiaire Collective) :
« que ça puisse capter parfaitement Vestiaire Collective… on va voir si elle va être marquée. Je veux que ça s'affiche
en pop-up quand j'ouvre VRM. Pour la première fois, je veux voir l'animation de la captation de la vente. Je veux le
bordereau dans l'application, dans les ventes, et que tout soit parfaitement mis dans Ventes. Absolument parfait,
irréprochable, design minimaliste et sobre ». On dit « article », pas « paire ».

## 1. La mesure (lecture seule, formes seulement)

Rien de réel n'est recopié ici : seulement des noms de clés, des types et des présences.

- `vc_ventes` (`{ forme, ventes: { [productId]: {...} }, lectures, capturedAt }`) contient 3 ventes. La dernière
  lecture date du **28 nov.** (listes `ventes` et `a-expedier`, `complet:false`). **La vente du 9 déc. n'y est pas.**
- Les messages et les « j'aime » de Vestiaire ont été captés jusqu'au 4 déc., mais **les ventes n'ont pas été relues**
  pendant ces visites.
- Aucun e-mail Vestiaire n'est jamais arrivé (la règle de transfert iCloud pour `vestiairecollective` manque).
- Les appareils du jour sont en 5.586 et 5.582, avec `vus: ['vinted']` seulement : Vestiaire n'a pas été ouvert récemment.
- Les clés d'une vente rangée : `ref, date, etat, vuAt, photo, suivi, titre, compte, dateDe, limite,
  montant{valeur,devise,cle}, sources[], etapesAt, etapesVc{…}, statutVc, aExpedier, bordereau{id,at}, etiquette,
  prixVente, productId, premiereVue, transporteur, paiementEstime`. Le bordereau lui-même est dans `vc_label_{productId}`
  (PDF en base64).

**Où la chaîne casse.** Une vente n'était lue que quand la page « Mes ventes » chargeait. Le bordereau n'était lu que
quand la page chargeait la frise vendeur de CETTE vente. Si Julien ouvre Vestiaire ailleurs (messages, annonces),
rien n'est relu. Et comme aucun e-mail n'arrive, il n'existe aucun second chemin.

## 2. Ce qui a changé

### Extension 5.590.0 : la veille des ventes (`vcveille`, `veilleVentesVc`)

- `vc-inject.js` note les adresses EXACTES que la page a demandées : la liste des ventes (`ots/sales…`,
  `users/me/awaiting-shipping-items…`) et la frise vendeur (`contents/timeline/seller?product=…`). Elles sont gardées pour le
  compte de l'onglet, deux listes au plus (`vrmVcVeille`).
- À l'ouverture de n'importe quelle page Vestiaire, une fois la session reconnue (`vcMoi`), le fond attend 4 à 9 s
  au hasard. Il demande alors à la PAGE de relire ces adresses, par son propre `fetch` et ses propres en-têtes : aucune
  adresse n'est inventée, et seul `product` change dans la frise.
- Ensuite, la frise des ventes EN COURS est relue (2 au plus, pas relue avant 6 h), ce qui ramène le bordereau par le
  chemin existant (`rangerVcTimeline` → `vc_label_`).
- Les gardes :
  - le budget de LECTURE (`compterLecture`, par site et compte) ;
  - 20 min entre deux veilles ;
  - compte de l'onglet seulement ;
  - un 401, 403 ou 429 pose la pause Vestiaire ;
  - session VRM exigée ;
  - sans modèle appris de la page, rien ne part et le diagnostic dit `vc_veille_sans_modele`.
- Le style du panneau n'est pas touché (une autre session le refait).

### App

- **Preuve** : `venteVcProuvee` (`api/_lib/vestiaire-regle.js`). Elle exige un `productId` numérique, une source écrite par
  Vestiaire (`ventes`, `a-expedier`, `email`) et une vente qui n'est pas annulée. La frise seule ne prouve rien, et un
  titre n'est jamais une identité.
- **Feuille « Nouvelle vente »** (`src/ecrans/VenteArrivee.jsx`, règles pures dans `src/venteArrivee.js`, chargée à la
  demande) :
  - Elle s'ouvre à l'arrivée dans VRM si une vente prouvée de moins de 7 jours n'a pas encore été montrée.
  - Elle montre la photo, le site, le titre, le N° (par l'identifiant de l'article), « Pour toi » (`montantRecuVc`,
    sinon « — » avec la raison) et la date limite.
  - « Imprimer le bordereau » est le seul bouton plein (éteint, avec la raison, sans bordereau), suivi de « Voir la vente ».
  - Elle attend qu'aucune autre feuille ne soit ouverte, et ne lit le mémo qu'une fois le nuage chargé.
- **Une fois** : le mémo `vrm_ventes_montrees` (`{ 'vestiaire:{id}': ms, _anim: ms }`, 300 entrées au plus) est
  synchronisé comme ses réglages. Il est écrit à l'ouverture de la feuille.
- **Animation, la première fois seulement** (`_anim` absent), environ 1,4 s :
  - la vente entre dans la liste et pousse deux lignes fantômes ;
  - le montant compte jusqu'à sa valeur ;
  - une coche se trace.
  Avec `prefers-reduced-motion`, il n'y a aucune animation.
- **Ventes → Toutes** : la fiche d'une vente Vestiaire montre « Vendue le », « Envoi », « Transporteur » et le bordereau
  imprimable (`BoutonImprimerVc`, N° tamponné). « Imprimer N bordereaux » les comptait déjà.
- Textes par `tr()` en 5 langues (`src/i18n/langues/*/venteArrivee.js`), une ligne dans `src/nouveautes.js`.

⚠️ **Exception voulue à « aucune feuille ne s'ouvre seule »** (banc `sans-feuille-seule`, 4 déc.) : Julien a demandé
CETTE feuille le 9 déc., mot pour mot. Elle ne s'ouvre que pour une vente PROUVÉE, et une seule fois. Ne pas en faire
un modèle pour d'autres feuilles.

## 3. Preuves

- `node scripts/audit-vestiaire-vente-complete.cjs` : 39 verts. Il prend des ventes INVENTÉES à la forme mesurée et le
  vrai `background.js` par `_fond-vm.cjs`.
  - Sur `origin/main` : 8 rouges (`VRM_RACINE=<arbre d'avant>`).
  - `--prouve` : 8 mutations sur 8 de l'app tuées et 6 sur 6 de l'extension tuées. Les mutations sont : identité par le
    titre, vendue sans source, annulée montrée, sans identifiant, montrée deux fois, animation rejouée, mémo pas écrit,
    mémo pas synchronisé, autre hôte de frise, vente finie relue, veille sans 20 min, 429 sans pause, veille sans modèle,
    autre compte.
- Banc `scripts/bancs/vestiaire-vente-arrivee.cjs`, à 390 et 1512 px en sombre :
  - P : première fois animée, montant, N°, bouton plein unique, 44 px, photo, pas de débordement, mouvement réduit ;
  - M : le mémo est écrit ;
  - V : « Voir la vente » ouvre la fiche avec le bordereau ;
  - E : la deuxième fois, il n'y a pas d'animation ;
  - U : une vente déjà montrée ne rouvre rien ;
  - S : une frise seule ne rouvre rien.

## 4. Gestes de Julien

1. Installer l'extension **5.590.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
2. Ouvrir une fois « Mes ventes » sur vestiairecollective.com, puis la vente (sa page de suivi). Cela apprend les deux
   adresses, et le bordereau revient. Ensuite, toute visite de Vestiaire relit seule.
3. iCloud : ajouter la règle de transfert des e-mails `vestiairecollective` vers l'adresse de réception VRM.
   C'est le second chemin, toujours absent.
