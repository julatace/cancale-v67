# 12 déc. 2026 · Vestiaire dans l'APP, pour un vendeur dont c'est le site principal (branche `claude/vestiaire-12dec`)

Consigne (coordinateur, lot « vestiaire ») : §2.11 — un vendeur dont Vestiaire Collective est la plateforme principale doit
avoir les mêmes informations et les mêmes gestes que sur Vinted. Regardé avec des données INVENTÉES, à 390 px tactile et
1512 px, sombre (puis clair) : Annonces, la fiche d'un article, Ventes (« À envoyer », bordereau), Argent, Achats, Messages
(offres), Aujourd'hui. Aucune modification de l'extension (les favoris Vestiaire sont un autre lot).

## Mesure de la vraie base (lecture seule, valeurs distinctes seulement)

`vc_listings.items[*].statut` : **`published` × 5** (rien d'autre). Le mot lu est donc reconnu partout aujourd'hui ; le défaut
« en ligne » ci-dessous est une règle DOUBLE (deux listes de mots) qui se contredit dès que Vestiaire écrit un autre mot que
la liste courte reconnaît déjà ailleurs (`on_sale`, `online`, `approved`… de `VC_ANNONCE_ETATS`).

## Ce qui était faux (classé), et ce qui est fait

| # | défaut vu | cause | correction |
|---|---|---|---|
| 1 | **Fiche d'un article Vestiaire en modération** (« À corriger », « En attente de validation », « Refusée ») : « Sans titre », pas de photo | la fiche ne prend titre et photo que d'une annonce EN LIGNE ou vendue ; la rangée « hors ligne » de Vestiaire (`annoncesHorsLigneAutresSites`) ne les portait pas — sur Vestiaire chaque dépôt passe par la modération, c'est un état courant | App.jsx (`sitesAutresFiche`) ajoute le titre et la photo LUS de CETTE annonce (par son identifiant, comme `autreSite` des annonces en ligne) ; `articleFiche` (src/ficheProduit.js) les prend quand rien d'autre ne les donne. Aucun titre comparé (`audit-identite` : `ficheSites.js` ne lit toujours aucun titre) |
| 2 | **Le compte Vestiaire affiché par son numéro** (« 70000001 ») dans Annonces (en-tête du groupe, choix du compte) et dans la fiche, alors que Messages dit le pseudo | `annoncesVestiaire` posait `pseudo = compte` ; la fiche ne lisait pas `profils_sites` | `annoncesVestiaire(…, { pseudoDe })` + lecture projetée `profils_sites&select=v:data->vestiaire` dans Annonces et `lireExtraFiche` (`profilsVcDe`, la règle de Messages). Pas lu ⇒ le n° comme avant, jamais un nom deviné |
| 3 | **« En ligne » sur Vestiaire : deux règles** | `sitesDuNumero` (fiche, prix partout, gestes partout), la remise d'un solde et les pastilles de Compta n'acceptaient que `published\|online\|active` ; Annonces, le Stock, la plaque suivent `etatAnnonceVcBrut` (`on_sale`, `approved`…). Un mot différent ⇒ la fiche disait « Publier » sur Vestiaire, « Sans titre », prix « — » d'un article qu'Annonces montrait en ligne | une seule règle : `o.etatVc` (= `etatAnnonceVcBrut(it) === 'en-ligne'`) passé à `sitesDuNumero` ; App.jsx (remise) et Comptabilite.jsx (pastilles) idem. Sans `o.etatVc`, l'ancienne liste reste (appelant ancien) |
| 4 | **Aujourd'hui → case « Messages » : « 0 · Aucun message non lu · + 1 ailleurs »** pour un vendeur dont le message non lu est sur Vestiaire | la case ne comptait que Vinted (+ eBay depuis le 9 déc.) | les non-lus Vestiaire entrent dans le nombre de la case (`tuiles.messages.vestiaire`, `data-vestiaire`), « + N ailleurs » ne les recompte pas (`data-sj-ailleurs`). Vinted pas lu ⇒ la case reste « — » |

Vu et JUSTE (pas touché) : Ventes (« À envoyer » Vestiaire avec photo, N°, bordereau prêt, « Imprimer 1 bordereau », cases En
cours · Terminées · Annulées), Achats Vestiaire (photo, « arrivé »), Messages (« Vestiaire · pseudo », non lu), Argent (vendu,
« à venir » 150 € = ce que Vestiaire verse, `montantRecuVc`). La carte « Ta clé Photoroom » reste sur l'écran Vestiaire (§3).

## Ce qui reste (classé, non fait ici)

1. **Annonces au téléphone, onglet « Brouillons »** : un brouillon Vinted et une annonce Vestiaire « à corriger » / « refusée »
   ont la même rangée (aucun mot d'état, décision du 9 déc. « enlève les textes »). L'état n'est dit que dans la fiche.
   Proposition : remplacer « · 4 j » par « · à corriger » sur la ligne méta (pas de texte en plus) — à faire valider par Julien.
2. **Messages, téléphone** : le titre « Messages » est écrit deux fois et un grand vide les sépare (vu aussi sans Vestiaire : lot
   messages / onglets principaux).
3. **« N annonces à relier · Vestiaire »** sur Aujourd'hui pour un vendeur sans autre site : vu à la première ouverture d'un compte
   neuf (la numérotation passe après le premier calcul de la liaison). Non mesuré sur de vraies données.
4. Inventaire de 2026-12-11-vestiaire-egalite.md §3 inchangé (modifier une annonce, republier, masquer quand vendue ailleurs :
   rien de mesuré chez Vestiaire ; suppression automatique : refusée §3).

## Preuves

- Banc `scripts/bancs/vestiaire-fiche-compte.cjs` (ajouté au lot de la CI, `lancer-bancs.cjs`) : vendeur SANS Vinted, 390 et 1512,
  clair et sombre. **36 verts** après. Sur `origin/main` (git archive + build) : **10 rouges** (« Sans titre », « Publier » pour
  un article `on_sale`, « 70000001 », « Messages · 0 + 1 ailleurs »).
- Mutations (chacune rebâtie, banc rejoué) : pseudo retiré d'`annoncesVestiaire` ⇒ P1 rouge ; titre retiré de la fiche ⇒ P3
  rouge ; ancienne liste remise dans `sitesDuNumero` ⇒ P2 `on_sale` rouge (3) ; pseudo retiré de la fiche ⇒ P2 rouge (2) ;
  non-lus Vestiaire retirés de la case ⇒ P4 rouge (2).
- Audits : quoi-de-neuf, traduction, tdz, variables, identite, article-pas-paire, vocabulaire-article, vestiaire-egalite,
  vestiaire-tout. `audit-coherence` : 1 rouge DÉJÀ sur origin/main (pas de ce lot).
- Captures (données inventées, sombre) : `docs/captures-revue/vestiaire/{avant,apres}/`.

Geste de Julien : aucun (rien à installer ; l'extension ne change pas).
