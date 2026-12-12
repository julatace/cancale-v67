# 9 déc. — Vendue ⇒ retirée seule des autres sites, et la feuille « Retirée partout »

Branche `claude/retirer-partout-auto`. Extension **5.592.0** (capacité `retirerdefaut`).

## La décision de Julien (mot pour mot)

> « Oui, si tu es sûr que c'est exactement le même article, tu mets en pause sur le bon coin tout seul, tu enlèves sur
> eBay, ou alors tu mets en pause sur eBay jusqu'à ce qu'on valide. Et après retirer partout, doit être parfaitement fait. »

Puis, par le coordinateur : « On doit vraiment avoir une animation. Quand on voit qu'un article est vendu, tu proposes au
vendeur d'aller retirer lui-même les articles en disant bien lequel il doit retirer. Si l'extension n'est pas allumée, si
l'extension est allumée, tu proposes quelque chose. Fais vraiment quelque chose qui vient accompagner l'utilisateur. »

## Ce qui change

| site | avant | maintenant |
|---|---|---|
| Leboncoin | pause par l'extension si SON réglage était allumé (éteint par défaut) | **allumé par défaut** : seul SON `false` l'éteint (`rpReglageDe`, bloc `<retirer-partout-regle>`) ; mêmes plafonds, compte de l'onglet, geste appris, « Tout arrêter » |
| eBay | fin de l'annonce si `vrm_ebay_retrait_auto === true` (éteint par défaut) | **allumé par défaut** (`retraitEbayAllume` : absent ⇒ allumé, pas su ⇒ 503, « false » ⇒ 403). Option « en rupture de stock » LUE (`GetUserPreferences`) et annonce sans vente ⇒ **quantité 0** (`ReviseInventoryStatus`), notée `mode:'pause'` + `quantiteAvant` ; sinon fin (comme avant). Déjà à 0 ⇒ rien. |
| Vinted | masquée (inchangé) | inchangé ; la suppression reste SON toucher |
| Vestiaire | « à toi » | inchangé, dit dans la feuille avec le pas à pas |

- **Pas sûr ⇒ rien d'automatique.** Une annonce dont la paire est peut-être remise en vente (`aConfirmer`) n'est plus jamais
  dans `items` (que lisent les extensions) : elle est rangée à part dans `pasSurs`, et la feuille dit « Pas sûr que ce soit
  elle » avec le pas à pas.
- **Vente annulée ⇒ tout revient.** Leboncoin : inchangé (réactivé par l'extension, liste complète). eBay : `aRemettreEbay`
  (pause de VRM au journal, liste COMPLÈTE qui ne la porte plus, annonce VUE dans la même lecture) ⇒ route
  `remettreretrait` (revérifie journal + SKU chez eBay, remet `quantiteAvant`, note `remisAt`). Appelé par l'effet de
  publication de Comptabilité, une fois par annonce et par ouverture.
- **Fin définitive ou remise en vente** d'une pause eBay : SON geste (route `retirer` avec `terminer:true`, ou la remise).

## La feuille « Retirée partout » (`src/retrait/`)

- Carte en tête de Ma journée (`CarteRetraits`) : une rangée par vente pas finie (« Vendue sur Vinted », « 1 sur 3 »).
- La notification ouvre la feuille de CETTE vente (`?tab=journee&cible=retirerpartout&num=17`, `src/retrait/titre.js`).
- Feuille (`FeuilleRetrait`) : « Vendue sur X · 58 € », N° en plaque, puis UNE ligne par annonce encore en ligne
  (photo, « Modèle · taille », compte avec avatar et site, prix, état). Progression fixe « 2 sur 3 ».
- Extension qui peut agir (`peutAgir`, porte `porteDe(site,'retirer')`) ⇒ « Retirer pour moi » ⇒ « Retirer de N sites ? »
  ⇒ « Oui » ⇒ « Mise en pause… » ; la **coche n'apparaît que quand c'est relu** (registre de l'extension, masquées Vinted,
  journal eBay) ; la ligne qui DEVIENT cochée s'anime (repli), rien ne bouge au chargement, mouvement réduit respecté.
- Sinon : le pas à pas (« Ouvrir l'annonce » = SON lien, le bouton à toucher dessiné, « C'est fait ») ; « C'est fait » =
  « noté, VRM vérifie », jamais coché ; démenti si une lecture postérieure la voit encore en ligne. « Allumer l'extension »
  à l'ordinateur. Une lecture pas faite ou ratée ⇒ rien ne part d'ici.
- Tout constaté ⇒ « Retirée partout » puis « Imprimer le bordereau ».
- Règle pure partagée app / serveur : `api/_lib/retrait-guide.js` (`guideRetraits`, `etatLigne`, `texteBilan`,
  `bilanPret`, `aRemettreEbay`).

## La notification, une fois par vente

L'extension (`rpBilanTick`, au plus toutes les 5 min, seulement s'il reste un N° pas dit) appelle `/api/push`
`{action:'retraits', bilan:true}` — rien d'autre dans le corps. Le serveur (`notifierRetraitsBilan`) relit tout, projeté,
calcule le même guide, dit la vente quand tout est constaté ou qu'il ne reste que SES gestes (ou 30 min passées), la note
dans `vrm_retraits_bilans` AVANT d'envoyer (jamais deux fois, même depuis deux ordinateurs). Texte : « Vendue sur Vinted ·
N°17 » / « retirée sur Leboncoin, eBay · reste à faire : Vestiaire ». Une lecture ratée ⇒ 503, rien.

## Preuves

- `scripts/audit-retirer-partout-auto.cjs` (nouveau) : 50 paires au même titre, guide, pas sûr hors `items`, eBay pause /
  fin / déjà à 0 / incertain / remise, réglage, `aRemettreEbay`, bilan serveur (une fois, lecture ratée ⇒ 503), VRAI
  `background.js` (défaut allumé, bilan une fois). `--prouve` : 16 mutations rougissent. Sur origin/main : rouge
  (modules absents ; la mutation « Leboncoin éteint par défaut » reproduit le comportement de main et rougit).
- `audit-retirer-partout` (F4b : défaut ALLUMÉ ; F8b/F8c ne comptent plus le bilan), `audit-confiance-publique` G3,
  `audit-ebay-retrait-auto`, `audit-ebay-route` (pause, remise, aucune pause ⇒ rien), `audit-agir-boutons` (porte de
  « Retirer pour moi »), `audit-coherence` (`retirerdefaut`).
- Banc `scripts/bancs/retrait-guide.cjs` : 390 / 1512 / sombre, sans et avec l'extension, mouvement réduit ; vidéo des deux
  parcours (`BANC_VIDEO`).
- Page publique `confiance.html` : le retrait d'un article vendu ailleurs est « allumé au départ ».

## Geste de Julien

Installer l'extension 5.592.0. Rien d'autre : tout est allumé par défaut ; l'éteindre = Paramètres du panneau →
Automatisations → Retirer partout (Leboncoin) et écran eBay (retrait automatique).

## Complément du 11 déc. (lot `ebay-apres-vente`)

Le journal « en pause par VRM » n'est plus cru sur parole : la route `retirer` RELIT la quantité chez eBay avant de répondre
« déjà fait » (pause défaite ⇒ remise à 0), et Ma journée → Ce matin dit « Vendues ailleurs, encore sur eBay » quand la
dernière lecture d'eBay montre achetable une annonce de cette liste (identité seulement ; pas su ⇒ « à vérifier »).
Détail : `2026-12-11-ebay-apres-vente.md`.
