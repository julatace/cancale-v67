# 12 déc. 2026 — Articles dans l'extension : « Nouvel article », « Brouillons », « Publier » (ext. 5.630.0 `articlesext`)

## La demande (Julien, mot pour mot)
« Je veux que dans l'extension, on puisse ajouter un article, publier un article sur les plateformes en prenant les photos de
studio avec le numéro du coup déjà étiqueté. Comme ça, on peut par exemple mettre en brouillon plein d'articles et après on les
publie après. »

## Ce qui existait déjà (réutilisé, rien de dupliqué)
- Le stockage des brouillons : `vrm_fiches_neuves` (ligne `main`, origine `en-attente`, « Pas encore en ligne ») et les photos
  dans `studio_photos_{N°}` (comparer-et-échanger). L'app crée par `creerArticleEnAttente`.
- La réservation des N° côté extension : `panel_num_reserves` (`prochainNumeroDe`, `resaPropre`, `unResaALaFois`) — un N° montré
  n'est jamais redonné (la plus haute réservation de chaque série est toujours gardée).
- La marque à clé du vendeur (`vrm_cle_marque`, `marqueId` de 20 bits par dossier) : la règle de `src/enAttente/filigraneCle.js`,
  recopiée dans le fond (`FILIGRANE_CLE`, qui exporte désormais aussi `poserMarqueCle` et `nouvelId`).
- La file de publication `vrm_aussi_file` (`<file-aussi-regle>`, `aussiFileTickUn`) : Leboncoin/Vestiaire par « Publier aussi »,
  Vinted par le lot de dépôt (`vrmDepotLot`, `depotTick`, formulaire, relu). Toutes les gardes restent (compte de l'onglet,
  plafonds, une requête à la fois, pause 403/429, arrêt au captcha).

## Ce qui est construit
1. **Le studio de l'extension** (`vinted-sync-extension/vrm-studio.html` + `vrm-studio.js`, une page de l'extension — la caméra de
   l'ORDINATEUR, jamais demandée sur la page d'un site) : à l'ouverture le fond **réserve le N°** (`articleNouveau`, refusé en
   « je numérote moi-même », sur base muette, et si la ligne est pleine — AVANT de prendre un N°) ; la plaque du N° est sur le
   viseur ; photos par la caméra (cadre 3:4, 1 200 px, JPEG 0,84) ou importées ; « Enregistrer N photos » : chaque photo reçoit
   la **marque à clé** (`articleMarquer`, réglage « Marquer mes photos » respecté), puis une écriture de la ligne studio du N° et
   de la fiche (`articleEnregistrer`). Seule la page `vrm-studio.html` de l'extension peut appeler ces trois gestes.
2. **La ligne de l'extension** `vrm_articles_ext` `{ articles, modifs }` : l'extension n'écrit jamais `main` (§5). `articles` =
   les fiches créées ici ; `modifs` = SES saisies du panneau (titre, prix, description, catégorie, marque, taille, état, couleur,
   colis — liste blanche, revalidée). Le fond lit la fusion (`avecArticlesExt` : l'app gagne par id ; les photos ajoutées ici
   complètent l'ordre du dépôt si celui de VRM en est le début).
3. **La reprise par VRM** (`src/articlesExtension.js`, `reprendreArticlesExtension` dans App.jsx, à l'ouverture et au signal
   `maj/articles`) : une fiche inconnue entre dans `vrm_fiches_neuves` + son N° au pool ; une fiche déjà là n'est jamais écrasée ;
   les saisies plus récentes que `majExtAt` s'appliquent une fois ; un N° porté par une AUTRE fiche ⇒ rien de repris (`conflits`).
   Le fond élague ce que VRM a repris (fiche créée il y a plus d'une heure).
4. **Le panneau** (`vrm-articles.js`, dans Annonces) : « En ligne | Brouillons · N » ; la liste (app + extension, par N°,
   couverture, photos, prix, « À compléter : … », état de la file par site) ; « + Nouvel article » ; cases + « Tout choisir » ;
   « Publier N » ⇒ la feuille : Vinted / Leboncoin / Vestiaire (eBay : « publie-le dans VRM », lien vers Annonces · eBay, rien
   d'autre — l'extension n'a pas de chemin eBay), « Publier » ou « Brouillon Vinted », les champs qui MANQUENT pour les sites
   choisis (jamais devinés), « Confirmer · N » éteint avec sa raison tant qu'il manque quelque chose. UNE confirmation ⇒ le fond
   relit tout (`articlesPublier` : manque ⇒ rien d'écrit) et pose une demande par article × site (Vinted au nom du compte de
   l'onglet).
5. **La file** : une tâche à la fois, puis **1 à 3 min au hasard** (`DEPOT_ESPACE_S`, `vrmFaRythme`) avant la suivante, tous
   sites confondus ; un refus passager (plafond) n'impose pas d'attente ; une vendue ailleurs s'annule sans attendre.
   « Brouillon Vinted » : `faDepotIssue(fi, 'brouillon')` rend « faite · brouillon » (lien `/items/{id}/edit`), jamais « en ligne ».

## Preuves
- `node scripts/audit-articles-extension.cjs --prouve` : 33 contrôles sur le VRAI fond (N° montant et réservé, porte du studio,
  marque relue par le lecteur de l'app, `main` jamais écrite, liste, publier, file et rythme, reprise) ; 8 mutations, chacune rouge ;
  rouge sur origin/main (`articleNouveau` absent).
- `scripts/bancs/articles-extension.cjs` (CI, part 3) : vrai panneau + vrai fond, sombre 1512 ; vraie page du studio avec la caméra
  simulée de Chromium ; P1–P4 ; rouge sur origin/main et sous mutation (manques ignorés ⇒ 4 rouges).
- `audit-file-aussi`, `audit-atelier-publier`, `audit-ext-aussi-interrompu` verts avec le rythme.

## Suite : la marque relue, jamais une photo sans elle (ext. 5.633.0 `articlesmarque`, session republier-main)
Julien : « quand on fait le studio photo […] je veux que l'application attribue un filigrane […] pour pouvoir reconnaître
[…] l'article ». Avant (5.630.0) : `marquerDataUrl` ne relisait pas la marque et, sans clé / sans toile / marque non posée,
rendait la photo TELLE QUELLE (`marquee: false`) — le studio l'enregistrait sans rien dire de plus que « sans marque ».
- `marquerDataUrl` : fond blanc, marque, JPEG 0,84, **relue** sur le JPEG produit (`idMarqueBlob`) ; sinon `null`.
- `articleMarquer` : « Marquer mes photos » allumé (par défaut) ⇒ marquée et relue, sinon `{ ok: false, code: 'marque' }`
  (« Filigrane non posé : rien n'est enregistré. ») ; SON « éteint » seul ⇒ la photo telle quelle (`raison: 'reglage'`).
- `articleNouveau` : allumé sans clé (`vrm_cle_marque`) ⇒ refusé AVANT de prendre un N° (« Ouvre VRM une fois… ») ; l'app crée
  la clé à la reprise des articles (`reprendreArticlesExtension`, `cleMarqueVendeur`).
- `articleEnregistrer` : relit CHAQUE photo (la marque de CET article) avant d'écrire ; une seule sans elle ⇒ rien n'est rangé.
- L'identifiant arrive dans `vrm_fiches_neuves` par la reprise (src/articlesExtension.js, `marqueId` + `marquees`) — l'extension
  n'écrit jamais `main`.
- Preuves : `audit-articles-extension` 38 verts (3b relue, 3c sans toile, 3d sans clé, 4b enregistrement vérifié, 8b reprise),
  14 mutations rouges, 4 rouges sur le fond 5.630.0 ; banc `articles-extension` 25 verts (S2 : marque effacée ⇒ « Filigrane non
  posé », rien rangé) ; `audit-extension-zip`, `audit-coherence` verts ; zips refaits.

## Questions ouvertes pour Julien
- Le N° « étiqueté » : il est sur le viseur et le dossier ; sur les PIXELS il n'y a que la marque invisible (comme le studio de
  l'app). Veut-il aussi le N° visible imprimé sur la photo ? (Pas fait : une photo publiée porterait son N°.)
- eBay reste dans VRM (l'extension n'a aucun chemin eBay ; jamais de livraison gratuite, jamais d'étiquette).
- Deux réservations simultanées app + extension (même seconde) : même course que le dépôt vinted.fr existant ; la reprise
  refuse alors le doublon (`conflits`) plutôt que deux fiches sous un N°.
