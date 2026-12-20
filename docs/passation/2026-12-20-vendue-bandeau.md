# 20 déc. — « Vendue sur X » en tête de Ma journée : seulement ce qui reste à faire

Branche `claude/vendu-bandeau-20dec`. Aucune extension touchée (aucune version montée).

## Le bug de Julien (à l'ordinateur, mot pour mot)

> « Pourquoi vendu sur Vinted, Adidas Spezial vert 39,5, vendu sur Vinted, pareil les Shox […] ça fait que me proposer ça tout
> en haut là en défilé. C'est assez chiant, du coup, faut que je mette fait, mais je sais pas, ça me propose même d'imprimer le
> bordereau […] alors que la vente a été expédiée depuis très longtemps. Là, si j'ouvre Le Bon Coin, ça va rien me faire […]
> alors que les annonces ne sont même plus en ligne. […] Je veux que tu améliores ça. »

## La cause (mesurée dans le code)

- La liste `vrm_retirer_partout` garde une annonce tant que la vente est engagée (exprès : l'extension remet ce qu'elle a mis en
  pause si la vente est annulée). La rangée de Ma journée (`CarteRetraits`, src/retrait/FeuilleRetrait.jsx) montrait CHAQUE vente
  de cette liste.
- `chargerRetraitsMulti` (Comptabilite.jsx) disait une annonce Leboncoin « active » d'après son DERNIER état capté
  (`etatAnnonceLeboncoin` appelé sans `sortieDe` ni `aConfirmerDe`) : une annonce vue en septembre et absente de la dernière
  lecture complète de « Mes annonces » restait « encore en ligne » ⇒ carte « Encore sur Leboncoin », « Ouvrir Leboncoin » vers
  une annonce morte. La règle « en ligne » de Leboncoin (`etatEnLigneLbc`, src/enLigneLbc.js) existait mais n'était pas lue ici.
- Une vente retirée partout restait en carte « Fait » jusqu'à SON toucher (mémoire par appareil `vrm_retrait_fini_vu`), et sa
  feuille proposait « Imprimer le bordereau » sans regarder si le colis était parti.

## La règle (src/retrait/aMontrer.js, pure)

1. **Preuve « en ligne » par site** (`preuveLbc`, `preuveEbay`, `preuveVinted`, `preuveVestiaire`) : true / false / null, sur la
   lecture COMPLÈTE la plus récente (< 24 h) de SON compte, par identité. Posée sur chaque annonce par `chargerRetraitsMulti`,
   portée par la liste (`prouve`), puis par le guide.
2. **`prouve === false`** (absente de la dernière lecture complète, fermée, masquée) = retrait CONSTATÉ
   (api/_lib/retrait-guide.js `etatLigne`) : la vente devient « retirée partout » seule.
3. **La rangée** (`ventesAMontrer`) : seulement une vente pas finie avec une ligne `prouve === true` encore à retirer, vente sûre
   (pas « pas sûr »), pas déjà « C'est fait ». Jamais lue, vieille, partielle ⇒ rien dans la rangée (la feuille de l'article et
   la notification le disent toujours). Plus de « Fait », plus de « Retraits à jour » : rien à faire ⇒ rien.
4. **Une ligne et UN bouton** : « Retirer de Leboncoin » / « Masquer sur Vinted » ; extension connectée (`peutAgir`) ⇒ le geste
   (pause, masquage ; « Mise en pause… », la carte part quand le registre relu le dit) ; sinon le bouton ouvre CETTE annonce.
   eBay (une fin n'est pas toujours réversible) passe par la feuille, qui demande.
5. **« Imprimer le bordereau »** seulement si CE N° est dans les colis À EXPÉDIER publiés par Ventes (`vrm_colis_aposter.liste`,
   règle `aExpedier`, moins de 12 h) — `impressionProposee`.
6. **La place** en tête de Ma journée n'est réservée que pour une annonce prouvée en ligne (`listeAProposer`) ; vide ⇒ repliée
   (`.rpg-place:empty`).

Inchangé : ce que l'extension fait seule (`rpPlan` lit SES propres états, pas `prouve`), la notification « double vente », le
bilan serveur, la feuille et son pas à pas.

## Preuves

- `scripts/audit-vendue-bandeau.cjs` : SES cas inventés (Adidas Spezial, Shox, vente fraîche lue, vente jamais lue), lecture
  vieille, eBay complète / partielle / vieille, Vinted ouverte / masquée, « C'est fait », pas sûr, pause par l'extension,
  impression, place, câblage. `--prouve` : 9 mutations rougissent (dont « la rangée oublie prouvée en ligne »). Sur origin/main
  avec le seul module ajouté : 11 rouges (V1-V5, V8, V9).
- Banc `scripts/bancs/vendue-bandeau.cjs` (1512 sombre, 390 clair et sombre, sans et avec extension) : une carte (la fraîche),
  « Retirer de Leboncoin », lien exact ou geste, disparition seule après la pause, feuille de l'Adidas sans « Imprimer », rien
  quand il n'y a rien.
- Bancs suivant la règle : `retrait-guide` (annonces prouvées, N°17 à expédier), `imprimer-compte-exact` C10 (feuille ouverte
  par la notification, N°40 à expédier), `vendu-retirer-capture` C2 (vente vue par e-mail : pas de carte), `aujourdhui-reel` R1.

## Geste de Julien

Aucun.
