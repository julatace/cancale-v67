# 3 déc. 2026 — Un geste dans VRM, chaque site à sa façon (lot gestes-partout)

Branche `claude/gestes-partout`. Julien : « un geste dans VRM, et chaque site le fait à sa façon, y compris eBay qui a
d'autres fonctions » + « un filtre par site ».

## 1. La fiche d'un article : la section « Partout »

`src/GestesPartout.jsx`, rendue par `FichePaire` → `natif/ecrans/Fiche.jsx` (bloc `partout`), jamais pour deux paires
sous un N° ni pour un ancien numéro.

- **Les sites de CETTE paire, par identité seulement** : `partoutDuNumero` (`src/gestesSites.js`) reprend les règles
  existantes — `sitesDuNumero` (prix partout : identifiant d'annonce Vinted de SA fiche, SKU `VRM-{n°}` eBay, lien /
  référence Leboncoin, N° Vestiaire) et `annoncesHorsLigneAutresSites` (Leboncoin en pause, Vestiaire hors ligne) — plus
  les annonces Vinted MASQUÉES de sa fiche (une fiche qui dit un autre N° n'est jamais rattachée). Aucun titre lu.
- **Un site pas lu est nommé** (« Pas lu : Leboncoin, Vestiaire »), jamais pris pour « pas sur ce site », aucune case inventée.
- **Quatre groupes** : Prix · Écrire aux intéressés · Retirer ou mettre en pause · Republier. Chaque case (site × geste) est :
  le geste (rangée qui se touche) ; « pas sur {site} » en petit gris au pied du groupe ; ou éteinte avec la raison en une
  ligne (la porte `peutAgir`, ou l'état de l'annonce : déjà masquée, eBay encore en ligne, prix pas lu).

### La table — `src/gestesSites.js` `GESTES_SITES` (chaque entrée nomme un chemin qui EXISTAIT ; aucune route neuve, 12 fonctions `api/`)

| geste | Vinted | Leboncoin | Vestiaire | eBay |
|---|---|---|---|---|
| Prix | feuille « Prix partout » (garde du prix, avant → après, « Appliquer ») ⇒ `baisserPrixVinted` | même feuille ⇒ `baisserPrixLbc` | même feuille ⇒ `baisserPrixVestiaire` | même feuille ⇒ `api/ebay.js` `revise` (prix vu) |
| Écrire | panneau Favoris filtré sur CETTE annonce (`favorisCarte`, SON clic) | panneau « Leur écrire » (`ecrireInteressesLbc`) | panneau « J'aime » (`envoyerVcFav`) | `offre` aux observateurs (remise 10/15/20 %, confirmée : une offre acceptée vend) |
| Retirer | **masquer** (réversible, `masquerCoeur`) — jamais supprimer | pause (`pauseLbcAgir`, réversible) | pas sur Vestiaire | `retirer` (EndFixedPriceItem, confirmé) |
| Republier | atelier (`republierDansApp`, confirmé) | pas sur Leboncoin | pas sur Vestiaire | `relancer`, seulement une annonce TERMINÉE sans vente (sinon éteint « encore en ligne ») |

⚠️ « Écrire » Vinted ne passe PAS par la file « à distance » `distFavoris` : elle écrit à TOUS les favoris du compte, pas
aux intéressés de cette paire. Le panneau, page Favoris, `ids=[l'annonce]` ⇒ `filtreAnnonce` (vrm-badge.js).
⚠️ eBay : rien ici ne touche la livraison ni n'achète d'étiquette (§2.8) ; le prix part par la feuille existante (prix vu).
⚠️ Aujourd'hui (puces de sites) n'est pas touché.

## 2. Le filtre par site — Ventes, Annonces, Achats

Ordre : Tous · Vinted · Leboncoin · Vestiaire · eBay (`ORDRE_FILTRE`, `src/filtrePlateforme.js`). Choix retenu par
écran sur cet appareil (`vrm_filtre_plateformes`, lecture/écriture locale déjà gardée). Nouveau : `optionsPlateformes(n,
{ pasLus })` — un site dont la lecture a RATÉ a son entrée « — pas lu » (`n: null`, `pasLu`), jamais 0, qui ne se choisit
pas ; à l'ordinateur elle reste hors du menu du tableau. Qui le sait :
- Ventes : la coque (`AppCoeur`) pose `poserPasLus('ventes', sitesPasLus({…}, PROFIL_VENDEUR.plateformes))` — `null` raté seulement ;
- Annonces : `lu.manque` (la lecture des annonces), parmi les sites qu'il utilise ;
- Achats : `publierAchatsSite(…, { pasLu })` (Vinted `buys.error`, eBay `rows === null`, Vestiaire `d === null`).

## 3. Preuves

- `node scripts/audit-gestes-sites.cjs` — 31 verts : table ⇔ fonctions réelles (extension, `GESTES_AGIR`, `ADIST_GESTES`,
  routes `api/ebay.js`, exports de l'app), aucune suppression Vinted, aucune étiquette ; 50 paires au même titre ; « pas lu »
  jamais 0 ; chaque case ; branchement. ROUGE sur `origin/main` (la table n'existe pas). `--mutation=toutes` : 14/14 rougissent.
- `scripts/bancs/gestes-partout.cjs` (390 tactile et 1512, clair et sombre) : G la section sur le N°3201 inventé
  (Vinted, Leboncoin, eBay par SKU), R les lectures Leboncoin/Vestiaire ratées (« pas lu », aucune case), L la puce
  « — pas lu » d'Annonces et le choix retenu. ⚠️ Les lectures sont GROUPÉES (`src/magasin/servir.js`) : une route
  `id=eq.vc_listings` ne fait plus rater Vestiaire — router tout ce qui porte la ligne (le banc `fiche-sites` F4 a ce piège).
- `npm run build`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-coherence`, `audit-fonctions-api` verts.

## 4. Geste de Julien

Aucun.
