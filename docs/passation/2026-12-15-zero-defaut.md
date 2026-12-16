# 15 déc. 2026 — Zéro défaut (branche `claude/zero-defaut-15dec`)

Julien : « Ça doit être absolument parfait, irréprochable. Je veux aucun bug visuel, textuel, que tout soit parfait. »

## Méthode

- Tous les écrans et sous-écrans ouverts par le banc `lisible-partout` (base légère fabriquée, aucune donnée réelle)
  à 390 px tactile et 1512 px, clair et sombre, plus chaque sous-page de Paramètres ouverte une à une.
  Chaque capture regardée ; textes visibles relevés et passés au crible (clés brutes, `undefined`, `NaN`, `null`,
  `[object Object]`, « n/d », « paire », « encaissé », « ... », apostrophes, guillemets, tirets en tête).
- Géométrie (coupé, débordant, défilement horizontal à 390) : rien de rouge sur les états capturés.
- Dictionnaires : aucune fuite de français en en/es/it/de, aucune valeur identique au français.

## Corrigé

| écran | défaut | correction |
|---|---|---|
| Ventes › Retours, « Ce que VRM lit » | « un litige Vestiaire ne se lit pas encore : regarde sur Vestiaire » : coupé, en français dans toutes les langues, redit le site | raisons par `tr()` (`rt.lit.*`, 5 langues), courtes, sans le nom du site (`src/litigesEcran.js`) |
| Compta (recherche, saisie) | « Numéro... puis Entrée » (trois points) en 5 langues ; « ex: 1280 » | « … » ; « ex. 1280 » |
| Statistiques | « avant encaissement » (§5 : jamais « encaissé ») | « avant versement » |
| Paramètres › Version | code court « Df66Axq- » finissant par un tiret | tirets de fin retirés (`texteVersionApp`) |
| Paramètres › Accès d'un aidant, Lien d'aide | « — · Pas pu joindre VRM… » | la phrase seule |
| Paramètres › Cartes d'Aujourd'hui | une carte dans une carte : noms coupés sur 4 lignes (colonne de 91 px) | sous-page en panneau (`nu:false`) |
| Paramètres › Offres acceptées seules | « Leboncoin » répété (titre du groupe = titre de la rangée) ; « Tous tes comptes Vi… » tronqué par une double marge | la rangée dit son état ; marge du groupe à zéro dans la sous-page |
| Paramètres › Données et conditions | « Supprimer mon compte » / « » coupé avant le guillemet fermant | espaces insécables dans les « » |
| Grands titres de page | « Import des e-/mails Vinted » coupé au trait d'union | `motsInsecables` sur le titre (`src/natif/Page.jsx`) |
| Code de retrait (feuille, 1512 sombre) | fond ardoise bleutée #2E3339/#383E45 (ancien dessin) | surfaces v4 #17171A / #202024 (`src/natif/guichet.css`) |
| Inscription (1512) | « Ton espace de revendeur. » passait sous la maquette du téléphone | largeur du titre bornée (`src/design/studio-reste.css`) |
| Organisation (rien de lu) | surtitre « Paramètres » orphelin au-dessus du titre caché ; « Actualiser » en double de « Réessayer » | surtitre caché avec le titre ; « Actualiser » seulement quand quelque chose est lu |
| Textes visibles | apostrophes droites et courbes mélangées dans une même phrase, ou droites seules (agir, compta, confort, messages, stock, achats, annonces, Paramètres › Alertes) | apostrophe typographique ’ |

## Garde

`scripts/audit-zero-defaut-textes.cjs` (lancé par `lancer-audits`) : D1–D5 (dictionnaires), L0–L2 (exécute
`litigesEcran.js` en français et en anglais), S1–S3. Rouge sur origin/main d'avant le lot (git archive) ;
`--prouve` : 10 mutations, toutes vues. `audit-litiges-ecran` relie aussi `./i18n/index.js` dans sa copie.

## Pas corrigé (et pourquoi)

- **Typographie française globale** : ~4 700 espaces normales avant « : », ~780 apostrophes droites, « » à espaces
  normales dans les dictionnaires. Des centaines de bancs et d'audits reconnaissent ces phrases au caractère près
  (ex. « n'a pas pu s'afficher » reconnaît un écran tombé, une quarantaine de bancs) : la conversion en masse
  demande un lot à part qui convertit bancs et textes ensemble. Ici : seulement les phrases VUES et non citées par
  un banc. Clés vues et laissées pour cette raison : `annonces.prixAchat`, `compta.commentCalcule`,
  `confort.atelier.*`, `confort.code.lib`, `confort.qr.ouvrir`, `egalite.saisie.buyPrice`, `etag.rienChange`,
  `popups.panne.rienPerdu`, `stats.periodeChiffreAffaires`, `vt.prixAchatChamp`, `erreur.garde.ecran.texte`.
- « ex : 25 » (12 textes) : l'espace avant « : » existe ; plusieurs bancs le cherchent tel quel.
- Tout va bien : « À régler · 1 » à côté de « 2 choses à régler » — deux règles différentes (alertes / gestes) ;
  les fondre touche la règle de l'écran, pas son texte.
- Boutons (formes, tailles, segment « S/L » de l'imprimante) : lot `claude/boutons-parfaits-15dec`.
- Annonces 1512 (décalage du titre) : zone de la PR #2078.
- Dates/heures des champs `type=time|date` au format du navigateur (en-US dans le banc) : réglage du navigateur.
- Textes de plus de 8 mots (Bien démarrer, Abonnement) : réécriture éditoriale à faire avec Julien.
