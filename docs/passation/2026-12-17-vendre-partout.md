# « Vendre partout, 1 fiche » — 17 déc. 2026 (lot vendre-partout, extension 5.689.0 `partoutfiche`)

Demande : depuis la fiche d'un article, « Publier aussi sur » Leboncoin / Vestiaire / eBay d'un toucher ; champs remplis
depuis l'article, catégorie dans l'arbre RÉEL de chaque site ; « Il manque » nomme le champ exact, un toucher pour le remplir.
eBay : jamais « livraison gratuite », jamais d'étiquette achetée par VRM, relié par le SKU `VRM-{N°}`, jamais par ressemblance.

## 1. Inventaire — ce qui existait (rien n'a été réécrit)

| pièce | où | ce qu'elle fait | ce qui manquait pour « 1 fiche » |
|---|---|---|---|
| Parcours « Publier ailleurs » | `src/ecrans/Feuilles2.jsx` `HotePublierAilleurs`, `src/PublierAilleurs.jsx`, `src/publierAilleurs.js` | une carte par site ; Leboncoin par `publierLbcDepuisVrm`, Vestiaire par le **panneau** de l'extension, eBay en **naviguant** vers l'écran eBay | trois chemins différents, un site à la fois, aucune catégorie choisie dans l'arbre du site |
| Arbres réels + champs | `src/publier/arbres.js` (`etatSite`, `reponsesSite`, `ebayDepuisFiche`), `src/publier/FicheSites.jsx` (`FeuilleSite`, `useChampsSite`, `phraseEtat`) — 16 déc. | catégorie en crans + recherche, champs obligatoires de SA catégorie, « Il manque : Pointure » | seulement pour un article EN ATTENTE (`vrm_fiches_neuves`, l'atelier) |
| File par site | `src/enAttente/fileAussi.js` (`vrm_aussi_file`, `faDemande`), extension `aussiFileTick` | publie quand un onglet du site est ouvert, compte de l'onglet, une à la fois, vendue ⇒ annulée, plancher | ne lisait que `vrm_fiches_neuves[brouillon]` |
| Brouillon eBay | `src/enAttente/sites.js` `preparerEbayEnAttente` → `src/ecrans/Ebay.jsx` `preparerBrouillonPartout` | photos d'origine par adresse, SKU `VRM-{N°}`, livraison gérée par eBay, un N° = un brouillon (`memePaire`) | — (réutilisé tel quel) |
| Atelier Publier | `src/atelier/Publier.jsx` | la même mécanique pour un article neuf | — |
| Porte | `src/agir/peutAgir.js`, `src/agir/porte.js` | `publierfile` (Leboncoin, Vestiaire), `publier` (eBay) | un geste « publier une fiche partout » distinct (capacité 5.689) |

## 2. Le trou, et pourquoi une rangée À PART

Un article déjà en ligne sur Vinted n'a pas de fiche « en attente ». Le mettre dans `vrm_fiches_neuves` l'aurait rendu
« neuf » dans la fiche (`FichePaire neuve`) et cassé `rangementDuNumero` (deux fiches pour un N°). D'où **`vrm_partout_fiches`**
(synchronisée, une fiche par N°, reprise à la réouverture avec SES choix de catégorie), identifiant `vp…`, `origine: 'partout'`.

## 3. Ce qui a été fait

- **Règle pure** `src/vendrePartout/regle.js` : `fichePartout` (refus nommés : sans N° · sans photo lue · prix pas lu · fiches pas
  lues), `etatsVendre` (deja · en-file · pret · manque · pas-su · lecture ; un N° à lettres ⇒ eBay « Il manque : un N° sans
  lettre »), `sitesPartants` (cochés ET prêts seulement), `demandesVendre` (les réponses de SES champs via `reponsesSite`).
- **Feuille** `src/vendrePartout/VendrePartout.jsx` (chargée à la demande) : une rangée par site (logo, phrase, interrupteur),
  toucher la rangée ouvre `FeuilleSite` (l'arbre du site), UN bouton plein « Publier sur N sites ». Leboncoin/Vestiaire ⇒ la file,
  eBay ⇒ un brouillon. Issue honnête : « En file », « Brouillon prêt sur eBay » — jamais « en ligne » (seulement VU ensuite).
  « Site par site » rouvre l'ancien parcours.
- **Hôte** `HoteVendrePartout` (`src/ecrans/Feuilles2.jsx`) : l'article par identité (`useEbayPaires`, `cleNum`), `sur` par
  `sitesPrixDe` (un site non relu ⇒ `null`, « pas su »), prix VU de CETTE annonce Vinted, achat par `prixAchatDe`.
- **App** : la tuile « Publier » de la fiche (`onPublierAilleurs`) ouvre « Vendre partout » ; `onPublierSur` (un site précis)
  garde l'ancien parcours ; `vrm_partout_fiches` dans les clés synchronisées ; `partoutfiche: '5.689.0'` dans `EXT_CAPACITES`.
- **Porte** : geste `publierpartout` (Leboncoin, Vestiaire) `{ cap: 'partoutfiche', fileSite: true }`. Une extension plus
  ancienne que 5.689 ⇒ « à mettre à jour », rien n'est mis en file (elle ne saurait pas lire la fiche).
- **Extension 5.689.0** : `fichePourFile(main, id)` — `vrm_fiches_neuves[id]`, sinon `vrm_partout_fiches[id]` seulement sous un
  identifiant `vp…`, `origine === 'partout'`, non retirée. Le reste du chemin est inchangé (N° comparé, vendue ⇒ annulée,
  plancher prix mini sinon achat + 10 %, compte de l'onglet, une à la fois, 50/h, pause 403/429). Zips régénérés.

## 4. Preuves

- `node scripts/audit-vendre-partout.cjs` (40 verts) et `--prouve` (9/9 mutations) — D exécute le VRAI `background.js`
  (`scripts/_fond-vm.cjs`) : `fichePourFile`, `faEntree`, `plancherBaisse` sur une fiche partout.
- `node scripts/bancs/vendre-partout.cjs` (V1–V8 : catégorie manquante, arbres, publier 3 sites, sans extension, déjà en
  ligne, pas su, sans photo / N° à lettres, refus de la file au milieu) à 390 et 1512, clair et sombre.
- `audit-traduction`, `audit-quoi-de-neuf`, `audit-file-aussi`, `audit-agir-si-connecte`, `audit-extension-zip`, `audit-coherence`
  (sauf la lecture de l'historique des versions publiées, illisible dans un worktree).

## 5. Geste de Julien

Installer l'extension **5.689.0** ; ouvrir une fiche d'article → « Publier » → choisir la catégorie de chaque site une fois.
